// Emberfall's renderer: turns engine state into HTML. One render per state
// change, event delegation in main.js via data-action attributes. Cards,
// intents and the map are DOM (crisp text at any size); creatures are the
// inline SVG from art.js; floating damage numbers are absolutely positioned
// spans the stylesheet animates.

import { CARDS, cardStats } from './cards.js';
import { intentLabel } from './enemies.js';
import { RELICS, POTIONS } from './content.js';
import { creatureArt, ROOM_ICONS, ROOM_NAMES } from './art.js';
import { reachableRooms, MAP_ROWS } from './engine.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export function cardHtml(inst, opts = {}) {
  const def = CARDS[inst.id];
  const s = cardStats(inst);
  const classes = ['card', `type-${def.type}`, `rarity-${def.rarity}`];
  if (opts.playable) classes.push('playable');
  if (opts.selected) classes.push('selected');
  if (opts.disabled) classes.push('disabled');
  if (opts.small) classes.push('small');
  const attrs = opts.action ? `data-action="${opts.action}" data-index="${opts.index}"` : '';
  return `<button type="button" class="${classes.join(' ')}" ${attrs} ${opts.disabled ? 'disabled' : ''}
      style="${opts.style || ''}" title="${esc(def.name)}">
    <span class="card-cost">${s.cost}</span>
    <span class="card-name">${esc(def.name)}${inst.upgraded ? '+' : ''}</span>
    <span class="card-art">${def.glyph}</span>
    <span class="card-type">${def.type}</span>
    <span class="card-text">${esc(def.text(inst.upgraded))}</span>
  </button>`;
}

function topBar(run, ui) {
  const p = run.player;
  const floor = run.at ? run.at.row + 1 : 0;
  const relics = p.relics.map((id) =>
    `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].glyph}</span>`).join('');
  const potions = p.potions.map((id, i) =>
    `<button type="button" class="potion" data-action="potion" data-index="${i}"
       title="${esc(POTIONS[id].name)} — ${esc(POTIONS[id].text)}">${POTIONS[id].glyph}</button>`).join('');
  return `<header class="topbar">
    <div class="brand">🔥 EMBERFALL</div>
    <div class="stat hp-stat" title="Hit points">❤️ ${p.hp}/${p.maxHp}
      <span class="hpbar"><span style="width:${Math.max(0, (p.hp / p.maxHp) * 100)}%"></span></span></div>
    <div class="stat" title="Gold">🪙 ${p.gold}</div>
    <div class="stat" title="Cards in deck">🂠 ${p.deck.length}</div>
    <div class="stat" title="Floor">🏔️ Floor ${floor}/${MAP_ROWS + 1}</div>
    <div class="relics">${relics}</div>
    <div class="potions">${potions}</div>
    <button type="button" class="icon-btn" data-action="mute" title="Mute (M)">${ui.muted ? '🔇' : '🔊'}</button>
    <button type="button" class="icon-btn" data-action="help" title="How to play (H)">❔</button>
  </header>`;
}

function statusChips(unit, isPlayer = false) {
  const chips = [];
  const add = (icon, label, n, tone) => { if (n > 0) chips.push(`<span class="chip ${tone}">${icon} ${label} ${n}</span>`); };
  if (isPlayer) {
    add('💪', 'Str', unit.playerStrength, 'good');
    add('🥀', 'Weak', unit.playerWeak, 'bad');
    add('🎯', 'Vuln', unit.playerVulnerable, 'bad');
  } else {
    add('💪', 'Str', unit.strength, 'good');
    add('🎯', 'Vuln', unit.vulnerable, 'bad');
    add('🥀', 'Weak', unit.weak, 'bad');
    add('☠️', 'Poison', unit.poison, 'poison');
  }
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

function enemyHtml(enemy, index, ui) {
  const intent = enemy.hp > 0 ? intentLabel(enemy.intent, enemy.strength) : null;
  const dead = enemy.hp <= 0;
  return `<div class="enemy ${dead ? 'dead' : ''} ${ui.targeting ? 'targetable' : ''}"
      data-action="enemy" data-index="${index}" title="${esc(enemy.name)}">
    ${intent ? `<div class="intent tone-${intent.tone}" title="Intent: what it will do next turn">${intent.icon} ${intent.text}</div>` : '<div class="intent-spacer"></div>'}
    <div class="enemy-art">${creatureArt(enemy.art, enemy.hue)}</div>
    <div class="enemy-name">${esc(enemy.name)}</div>
    <div class="enemy-hpbar"><span style="width:${(enemy.hp / enemy.maxHp) * 100}%"></span>
      <em>${enemy.hp}/${enemy.maxHp}</em></div>
    ${enemy.block > 0 ? `<div class="block-badge">🛡️ ${enemy.block}</div>` : ''}
    ${statusChips(enemy)}
  </div>`;
}

function combatHtml(run, ui) {
  const c = run.combat;
  const p = run.player;
  const hand = c.hand.map((inst, i) => {
    const s = cardStats(inst);
    const angle = (i - (c.hand.length - 1) / 2) * 4;
    const lift = Math.abs(i - (c.hand.length - 1) / 2) * 6;
    return cardHtml(inst, {
      action: 'card', index: i,
      playable: s.cost <= c.energy,
      disabled: s.cost > c.energy,
      selected: ui.selectedCard === i,
      style: `transform: rotate(${angle}deg) translateY(${lift}px); z-index:${i + 1}`,
    });
  }).join('');
  const title = c.kind === 'boss' ? '👑 The Ashen King' : c.kind === 'elite' ? '💀 Elite Battle' : '⚔️ Battle';
  return `<section class="combat">
    <div class="combat-title">${title} · Turn ${c.turn}</div>
    <div class="arena">
      <div class="hero" id="hero">
        <div class="enemy-art">${creatureArt('hero', 28)}</div>
        <div class="enemy-name">You, the Ember Knight</div>
        <div class="enemy-hpbar hero-hp"><span style="width:${(p.hp / p.maxHp) * 100}%"></span>
          <em>${p.hp}/${p.maxHp}</em></div>
        ${c.playerBlock > 0 ? `<div class="block-badge">🛡️ ${c.playerBlock}</div>` : ''}
        ${statusChips(c, true)}
      </div>
      <div class="enemies">${c.enemies.map((e, i) => enemyHtml(e, i, ui)).join('')}</div>
    </div>
    <div class="combat-bar">
      <div class="pile" title="Draw pile">🂠<span>${c.drawPile.length}</span></div>
      <div class="energy" title="Energy: spend it to play cards">
        <span class="energy-orb">${c.energy}/${c.maxEnergy}</span><label>Energy</label></div>
      <div class="hand">${hand || '<div class="empty-hand">No cards in hand</div>'}</div>
      <div class="pile" title="Discard pile">♻️<span>${c.discardPile.length}</span></div>
      <button type="button" class="end-turn" data-action="end-turn">End Turn ⏭️</button>
    </div>
    ${ui.targeting ? '<div class="target-hint">Choose a target for your card — or press Esc to cancel</div>' : ''}
  </section>`;
}

function mapHtml(run) {
  const rows = run.map;
  const reachable = new Set(reachableRooms(run));
  const W = 980; const H = 560;
  const pos = (node) => {
    const rowCount = rows[node.row].length;
    const x = rowCount === 1 ? W / 2 : 130 + (node.col / (rowCount - 1)) * (W - 260);
    const y = H - 44 - node.row * ((H - 96) / MAP_ROWS);
    return { x, y };
  };
  let lines = '';
  for (const row of rows) for (const node of row) {
    for (const col of node.next) {
      const a = pos(node); const b = pos(rows[node.row + 1][col]);
      const lit = run.at && node.row === run.at.row && node.col === run.at.col;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="road ${lit ? 'lit' : ''}"/>`;
    }
  }
  let nodes = '';
  for (const row of rows) for (const node of row) {
    const { x, y } = pos(node);
    const here = run.at && node.row === run.at.row && node.col === run.at.col;
    const open = reachable.has(node);
    nodes += `<button type="button" class="map-node type-${node.type} ${open ? 'open' : ''} ${here ? 'here' : ''} ${node.visited && !here ? 'visited' : ''}"
      style="left:${x}px;top:${y}px" ${open ? `data-action="room" data-row="${node.row}" data-col="${node.col}"` : 'disabled'}
      title="${ROOM_NAMES[node.type]}">${ROOM_ICONS[node.type]}<small>${ROOM_NAMES[node.type]}</small></button>`;
  }
  return `<section class="map-screen">
    <h2>🗺️ The Climb to the Ashen King</h2>
    <p class="map-msg">${esc(run.message || 'Pick a glowing room to enter.')}</p>
    <div class="map" style="width:${W}px;height:${H}px">
      <svg class="roads" width="${W}" height="${H}">${lines}</svg>${nodes}
    </div>
    <div class="map-legend">⚔️ Battle · 💀 Elite (relic!) · 🔥 Rest · 🛒 Shop · ❓ Event · 👑 Boss</div>
  </section>`;
}

function rewardHtml(run) {
  const r = run.reward;
  const extras = [
    r.relic ? `<div class="reward-extra">Relic found: ${RELICS[r.relic].glyph} <b>${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].text)}</div>` : '',
    r.potion ? `<div class="reward-extra">Potion: ${POTIONS[r.potion].glyph} <b>${esc(POTIONS[r.potion].name)}</b> — ${esc(POTIONS[r.potion].text)}</div>` : '',
  ].join('');
  return `<section class="panel-screen">
    <h2>🏆 Victory!</h2>
    <p class="panel-sub">You loot <b>🪙 ${r.gold} gold</b>. Add a card to your deck, or skip to keep it lean.</p>
    ${extras}
    <div class="card-row">${r.cards.map((inst, i) => cardHtml(inst, { action: 'reward-card', index: i, playable: true })).join('')}</div>
    <button type="button" class="big-btn ghost" data-action="reward-skip">Skip card</button>
  </section>`;
}

function deckGrid(run, action, filter = () => true) {
  return `<div class="deck-grid">${run.player.deck.map((inst, i) =>
    filter(inst) ? cardHtml(inst, { action, index: i, small: true, playable: true }) : '').join('')}</div>`;
}

function restHtml(run) {
  const heal = Math.floor(run.player.maxHp * 0.3);
  return `<section class="panel-screen">
    <h2>🔥 Rest Site</h2>
    <p class="panel-sub">The fire is warm and the road is quiet. Rest, or hone one card forever.</p>
    <div class="choice-row">
      <button type="button" class="choice-card" data-action="rest-heal">
        <span class="choice-icon">🛌</span><b>Rest</b><span>Heal ${heal} HP (30% of max)</span></button>
      <button type="button" class="choice-card" data-action="rest-smith">
        <span class="choice-icon">⚒️</span><b>Smith</b><span>Upgrade a card below</span></button>
    </div>
    <h3>Choose a card to upgrade</h3>
    ${deckGrid(run, 'rest-upgrade', (inst) => !inst.upgraded)}
  </section>`;
}

function shopHtml(run) {
  const shop = run.shop;
  const gold = run.player.gold;
  const cards = shop.cards.map((item, i) => `
    <div class="shop-item">${cardHtml(item.card, { small: true })}
      <button type="button" class="buy-btn" data-action="shop-card" data-index="${i}"
        ${item.sold || gold < item.price ? 'disabled' : ''}>${item.sold ? 'Sold' : `🪙 ${item.price}`}</button></div>`).join('');
  const relic = shop.relic ? `<div class="shop-item wide">
      <div class="shop-relic">${RELICS[shop.relic.id].glyph} <b>${esc(RELICS[shop.relic.id].name)}</b>
      <span>${esc(RELICS[shop.relic.id].text)}</span></div>
      <button type="button" class="buy-btn" data-action="shop-relic"
        ${shop.relic.sold || gold < shop.relic.price ? 'disabled' : ''}>${shop.relic.sold ? 'Sold' : `🪙 ${shop.relic.price}`}</button></div>` : '';
  const potion = `<div class="shop-item wide">
      <div class="shop-relic">${POTIONS[shop.potion.id].glyph} <b>${esc(POTIONS[shop.potion.id].name)}</b>
      <span>${esc(POTIONS[shop.potion.id].text)}</span></div>
      <button type="button" class="buy-btn" data-action="shop-potion"
        ${shop.potion.sold || gold < POTIONS[shop.potion.id].price ? 'disabled' : ''}>${shop.potion.sold ? 'Sold' : `🪙 ${POTIONS[shop.potion.id].price}`}</button></div>`;
  return `<section class="panel-screen shop-screen">
    <h2>🛒 The Ember Market</h2>
    <p class="panel-sub">“Coin first, questions never.” You carry 🪙 ${gold}.</p>
    <div class="card-row">${cards}</div>
    <div class="shop-extras">${relic}${potion}</div>
    <h3>Remove a card from your deck — 🪙 ${shop.removePrice}${shop.removed ? ' (done)' : ''}</h3>
    ${shop.removed ? '' : deckGrid(run, 'shop-remove')}
    <button type="button" class="big-btn" data-action="shop-leave">Leave shop</button>
  </section>`;
}

function eventHtml(run) {
  const ev = run.event;
  if (ev.resolved) {
    return `<section class="panel-screen event-screen">
      <h2>❓ ${esc(ev.def.title)}</h2>
      <p class="event-body">${esc(ev.def.body)}</p>
      <p class="event-result">${esc(ev.resolved)}</p>
      <button type="button" class="big-btn" data-action="event-leave">Continue</button>
    </section>`;
  }
  const choices = ev.def.choices.map((choice, i) => {
    const locked = choice.needs && choice.needs.gold && run.player.gold < choice.needs.gold;
    return `<button type="button" class="choice-card wide-choice" data-action="event-choice" data-index="${i}" ${locked ? 'disabled' : ''}>
      <b>${esc(choice.label)}</b>${locked ? '<span>Not enough gold</span>' : ''}</button>`;
  }).join('');
  return `<section class="panel-screen event-screen">
    <h2>❓ ${esc(ev.def.title)}</h2>
    <p class="event-body">${esc(ev.def.body)}</p>
    <div class="choice-col">${choices}</div>
  </section>`;
}

function titleHtml(run, ui) {
  return `<section class="title-screen">
    <div class="title-flames">🔥 ⚔️ 🂠</div>
    <h1>EMBERFALL</h1>
    <p class="tagline">A roguelike deckbuilder. Climb nine floors of battles, elites, shops and
      strange events, build a deck that sings, and face the Ashen King.</p>
    <div class="title-cards">
      ${cardHtml({ id: 'executioner', upgraded: false }, {})}
      ${cardHtml({ id: 'aegis', upgraded: false }, {})}
      ${cardHtml({ id: 'whirlwind', upgraded: false }, {})}
    </div>
    <button type="button" class="big-btn start-btn" data-action="start">▶ Start the Climb</button>
    <p class="title-help">Click a card to play it · enemies show their intent above their heads ·
      block resets each turn · seed ${run.seed}${ui.best ? ` · best: ${esc(ui.best)}` : ''}</p>
  </section>`;
}

function endHtml(run, won) {
  const s = run.stats;
  return `<section class="panel-screen end-screen">
    <div class="end-icon">${won ? '👑' : '💀'}</div>
    <h2>${won ? 'The Ashen King Falls!' : 'The Climb Ends'}</h2>
    <p class="panel-sub">${won
      ? 'Emberfall is free, and your deck is legend. The road down is quiet.'
      : `You fell on floor ${run.at ? run.at.row + 1 : 1}. The embers remember you.`}</p>
    <div class="stats-grid">
      <div><b>${s.battles}</b><span>battles won</span></div>
      <div><b>${s.elites}</b><span>elites slain</span></div>
      <div><b>${s.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${s.damageDealt}</b><span>damage dealt</span></div>
      <div><b>${run.player.deck.length}</b><span>cards in deck</span></div>
      <div><b>${run.player.relics.length}</b><span>relics held</span></div>
    </div>
    <button type="button" class="big-btn start-btn" data-action="restart">↻ New Run</button>
  </section>`;
}

function helpHtml() {
  return `<div class="help-overlay" data-action="help-close">
    <div class="help-box">
      <h2>How to play Emberfall</h2>
      <ul>
        <li><b>Map:</b> click a glowing room to climb. Elites drop relics; the crown is the boss.</li>
        <li><b>Combat:</b> you have 3 Energy and draw 5 cards each turn. Click a card to play it;
          attack cards then ask for a target — click an enemy.</li>
        <li><b>Intents:</b> the badge above an enemy is exactly what it will do next turn.
          ⚔️ attack, 🛡️ defend, ✨ buff, ☠️ debuff. Plan your block around it.</li>
        <li><b>Block</b> absorbs damage and resets at the start of your turn.</li>
        <li><b>Vulnerable</b> takes 50% more damage. <b>Weak</b> deals 25% less.
          <b>Poison</b> ticks down through block. <b>Strength</b> adds to every hit.</li>
        <li><b>After battle:</b> take a card or skip — a lean deck draws its best cards more often.</li>
        <li><b>Keys:</b> 1–9 play a card, E ends the turn, Esc cancels targeting, M mutes.</li>
      </ul>
      <button type="button" class="big-btn" data-action="help-close">Got it</button>
    </div>
  </div>`;
}

/** Render the whole stage for the run's current screen. */
export function render(run, ui) {
  let body = '';
  switch (run.screen) {
    case 'title': body = titleHtml(run, ui); break;
    case 'map': body = mapHtml(run); break;
    case 'combat': body = combatHtml(run, ui); break;
    case 'reward': body = rewardHtml(run); break;
    case 'rest': body = restHtml(run); break;
    case 'shop': body = shopHtml(run); break;
    case 'event': body = eventHtml(run); break;
    case 'win': body = endHtml(run, true); break;
    case 'dead': body = endHtml(run, false); break;
    default: body = titleHtml(run, ui);
  }
  const bar = run.screen === 'title' ? '' : topBar(run, ui);
  return `${bar}<main class="stage">${body}</main>${ui.help ? helpHtml() : ''}<div class="fx-layer"></div>`;
}
