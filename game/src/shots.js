// Screenshot scenes behind ?shot=map|battle|reward|boss. Each one plays the
// real engine forward with a simple greedy pilot from a fixed seed, so the
// frame is a moment a player could actually reach, and the same seed always
// gives the same frame. Nothing here fakes state the rules cannot produce.

import {
  startRun, enterRoom, reachableRooms, playCard, endTurn, livingEnemies,
  pickRewardCard, restHeal, leaveShop, chooseEvent, leaveEvent,
} from './engine.js';
import { cardStats } from './cards.js';

function pilotCombatTurn(run) {
  let guard = 0;
  while (run.screen === 'combat' && guard < 24) {
    guard += 1;
    const c = run.combat;
    const playable = c.hand
      .map((inst, i) => ({ inst, i, s: cardStats(inst) }))
      .filter(({ s }) => s.cost <= c.energy)
      .sort((a, b) => ((b.s.dmg || 0) + (b.s.block || 0)) - ((a.s.dmg || 0) + (a.s.block || 0)));
    if (!playable.length) break;
    const target = livingEnemies(run).sort((a, b) => a.hp - b.hp)[0];
    if (!playCard(run, playable[0].i, target)) break;
  }
}

function pilotCombat(run) {
  let guard = 0;
  while (run.screen === 'combat' && guard < 60) {
    guard += 1;
    pilotCombatTurn(run);
    if (run.screen === 'combat') endTurn(run);
  }
}

function clearRoom(run) {
  if (run.screen === 'combat') pilotCombat(run);
  if (run.screen === 'reward') pickRewardCard(run, 0);
  else if (run.screen === 'rest') restHeal(run);
  else if (run.screen === 'shop') leaveShop(run);
  else if (run.screen === 'event') { chooseEvent(run, run.event.def.choices.length - 1); leaveEvent(run); }
}

function climb(run, rooms) {
  for (let i = 0; i < rooms && run.screen === 'map'; i += 1) {
    const options = reachableRooms(run);
    const pick = options.find((n) => n.type === 'battle') || options[0];
    enterRoom(run, pick);
    clearRoom(run);
  }
}

/** Stage `run` into the named scene. Returns true when the scene is ready. */
export function stageShot(run, name) {
  if (name === 'title') return true;
  startRun(run);
  if (name === 'map') {
    climb(run, 3);
    return run.screen === 'map';
  }
  if (name === 'battle') {
    climb(run, 2);
    const options = reachableRooms(run);
    const battle = options.find((n) => n.type === 'battle' || n.type === 'elite') || options[0];
    enterRoom(run, battle);
    if (run.screen === 'combat') {
      // Play one cheap card so block/damage state shows, keep a full hand.
      const c = run.combat;
      const idx = c.hand.findIndex((inst) => cardStats(inst).block);
      if (idx >= 0) playCard(run, idx, livingEnemies(run)[0]);
    }
    return run.screen === 'combat';
  }
  if (name === 'reward') {
    climb(run, 1);
    const options = reachableRooms(run);
    enterRoom(run, options.find((n) => n.type === 'battle') || options[0]);
    pilotCombat(run);
    return run.screen === 'reward';
  }
  if (name === 'boss') {
    climb(run, 8);
    if (run.screen === 'map') {
      const boss = reachableRooms(run).find((n) => n.type === 'boss');
      if (boss) enterRoom(run, boss);
    }
    if (run.screen === 'combat') {
      pilotCombatTurn(run);
      if (run.screen === 'combat') endTurn(run);
      if (run.screen === 'combat') {
        const c = run.combat;
        const idx = c.hand.findIndex((inst) => cardStats(inst).block);
        if (idx >= 0) playCard(run, idx, livingEnemies(run)[0]);
      }
    }
    return run.screen === 'combat';
  }
  return false;
}
