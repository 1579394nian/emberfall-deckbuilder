// Emberfall's browser entry: owns the run, routes clicks and keys into the
// engine, re-renders after every action, and turns the engine's fx queue
// into floating numbers and shakes. Also honours ?seed= and ?shot= so a
// run can be shared or a screenshot scene staged deterministically.

import {
  newRun, startRun, enterRoom, playCard, endTurn, usePotion, livingEnemies,
  pickRewardCard, skipReward, restHeal, restUpgrade,
  shopBuyCard, shopBuyRelic, shopBuyPotion, shopRemoveCard, leaveShop,
  chooseEvent, leaveEvent,
} from './engine.js';
import { cardStats, cardNeedsTarget } from './cards.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
let seed = Number.isInteger(seedParam) && seedParam > 0
  ? seedParam
  : Math.floor(Math.random() * 900000) + 100000;

let run = newRun(seed);
const ui = { selectedCard: null, targeting: false, help: false, muted: false, best: readBest() };

const shot = params.get('shot');
if (shot) stageShot(run, shot);

function readBest() {
  try { return localStorage.getItem('emberfall-best') || ''; } catch { return ''; }
}

function recordBest() {
  const label = run.screen === 'win'
    ? `won with ${run.player.hp} HP left`
    : `reached floor ${run.at ? run.at.row + 1 : 1}`;
  try {
    const prev = localStorage.getItem('emberfall-best') || '';
    if (run.screen === 'win' || !prev.startsWith('won')) {
      localStorage.setItem('emberfall-best', label);
      ui.best = label;
    }
  } catch { /* storage unavailable: the run still counts */ }
}

function draw() {
  app.innerHTML = render(run, ui);
  drainFx();
}

// Floating numbers land over the creature they belong to; the engine queues
// them with a reference to the enemy object (or 'player').
function drainFx() {
  if (!run.combat) return;
  const layer = app.querySelector('.fx-layer');
  const fx = run.combat.fx.splice(0);
  fx.forEach((item, i) => {
    let anchor = null;
    if (item.target === 'player') anchor = app.querySelector('.hero');
    else {
      const idx = run.combat.enemies.indexOf(item.target);
      anchor = app.querySelectorAll('.enemy')[idx];
    }
    if (!anchor || !layer) return;
    const rect = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = `fx-num ${item.tone}`;
    el.textContent = item.text;
    el.style.left = `${rect.left + rect.width / 2 + (i % 3 - 1) * 26}px`;
    el.style.top = `${rect.top + rect.height * 0.34 - Math.floor(i / 3) * 30}px`;
    el.style.animationDelay = `${i * 90}ms`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1400 + i * 90);
    if (item.tone === 'hurt') {
      anchor.classList.remove('shake');
      void anchor.offsetWidth;
      anchor.classList.add('shake');
    }
  });
}

function afterAction(sound) {
  if (sound) sfx[sound]();
  if (run.screen === 'win') { sfx.win(); recordBest(); }
  if (run.screen === 'dead') { sfx.lose(); recordBest(); }
  draw();
}

function tryPlayCard(index) {
  const c = run.combat;
  if (!c || run.screen !== 'combat') return;
  const inst = c.hand[index];
  if (!inst) return;
  const stats = cardStats(inst);
  if (stats.cost > c.energy) return;
  if (cardNeedsTarget(inst) && livingEnemies(run).length > 1) {
    ui.selectedCard = ui.selectedCard === index ? null : index;
    ui.targeting = ui.selectedCard !== null;
    sfx.click();
    draw();
    return;
  }
  ui.selectedCard = null;
  ui.targeting = false;
  if (playCard(run, index, livingEnemies(run)[0])) afterAction(stats.dmg || stats.dmgAll ? 'hit' : 'card');
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const index = Number(el.dataset.index);
  switch (action) {
    case 'start': startRun(run); afterAction('click'); break;
    case 'restart':
      seed = Math.floor(Math.random() * 900000) + 100000;
      run = newRun(seed);
      ui.selectedCard = null; ui.targeting = false;
      startRun(run);
      afterAction('click');
      break;
    case 'mute': ui.muted = sfx.toggleMute(); draw(); break;
    case 'help': ui.help = true; draw(); break;
    case 'help-close': ui.help = false; draw(); break;
    case 'room': {
      const node = run.map[Number(el.dataset.row)][Number(el.dataset.col)];
      if (enterRoom(run, node)) afterAction(run.screen === 'combat' ? 'hit' : 'click');
      break;
    }
    case 'card': tryPlayCard(index); break;
    case 'enemy': {
      if (ui.targeting && ui.selectedCard !== null) {
        const enemy = run.combat.enemies[index];
        const cardIndex = ui.selectedCard;
        ui.selectedCard = null; ui.targeting = false;
        if (playCard(run, cardIndex, enemy)) afterAction('hit');
        else draw();
      }
      break;
    }
    case 'end-turn':
      ui.selectedCard = null; ui.targeting = false;
      if (endTurn(run)) afterAction(run.screen === 'combat' ? 'draw' : 'gold');
      break;
    case 'potion': if (usePotion(run, index)) afterAction('heal'); break;
    case 'reward-card': if (pickRewardCard(run, index)) afterAction('gold'); break;
    case 'reward-skip': if (skipReward(run)) afterAction('click'); break;
    case 'rest-heal': if (restHeal(run)) afterAction('heal'); break;
    case 'rest-smith': sfx.click(); break; // the deck below is the smith's bench
    case 'rest-upgrade': if (restUpgrade(run, index)) afterAction('gold'); break;
    case 'shop-card': if (shopBuyCard(run, index)) afterAction('gold'); break;
    case 'shop-relic': if (shopBuyRelic(run)) afterAction('gold'); break;
    case 'shop-potion': if (shopBuyPotion(run)) afterAction('gold'); break;
    case 'shop-remove': if (shopRemoveCard(run, index)) afterAction('card'); break;
    case 'shop-leave': if (leaveShop(run)) afterAction('click'); break;
    case 'event-choice': if (chooseEvent(run, index)) afterAction('click'); break;
    case 'event-leave': if (leaveEvent(run)) afterAction('click'); break;
    default: break;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    ui.selectedCard = null; ui.targeting = false; ui.help = false; draw();
  } else if (event.key === 'm' || event.key === 'M') {
    ui.muted = sfx.toggleMute(); draw();
  } else if (event.key === 'h' || event.key === 'H') {
    ui.help = !ui.help; draw();
  } else if ((event.key === 'e' || event.key === 'E' || event.key === ' ') && run.screen === 'combat') {
    event.preventDefault();
    ui.selectedCard = null; ui.targeting = false;
    if (endTurn(run)) afterAction('draw');
  } else if (/^[1-9]$/.test(event.key) && run.screen === 'combat') {
    tryPlayCard(Number(event.key) - 1);
  } else if (event.key === 'Enter' && run.screen === 'title') {
    startRun(run); afterAction('click');
  }
});

draw();
