// Emberfall's rules engine: pure state and transitions, no DOM, no timers.
// The browser renderer, the screenshot scenes and the Node balance simulator
// all drive the same functions, so what is tested is what is played.
//
// A run is a climb up a branching map of rooms — battles, elites, rests,
// shops and events — ending at the Ashen King. Combat is turn-based card
// play: 3 energy, draw 5, enemies telegraph intents, block resets each turn.

import { makeRng } from './random.js';
import { CARDS, STARTER_DECK, REWARD_POOL, RARITY_WEIGHT, SHOP_PRICE, makeCard, cardStats } from './cards.js';
import { ENEMIES, ENCOUNTERS, ELITES, BOSS } from './enemies.js';
import { RELICS, POTIONS, MAX_POTIONS, EVENTS } from './content.js';

export const MAP_ROWS = 8; // rows 0..7 of rooms, then the boss row
export const PLAYER_MAX_HP = 72;
export const BASE_ENERGY = 3;
export const HAND_SIZE = 5;

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    screen: 'title', // title | map | combat | reward | rest | shop | event | win | dead
    player: {
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      gold: 60,
      deck: STARTER_DECK.map((id) => makeCard(id)),
      relics: [],
      potions: ['healing'],
    },
    map: generateMap(rng),
    at: null, // { row, col } of the room the player stands in
    combat: null,
    reward: null,
    shop: null,
    event: null,
    stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, turns: 0 },
    message: '',
  };
  return run;
}

// ---------------------------------------------------------------- the map

function generateMap(rng) {
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row += 1) {
    const width = row === 0 ? 3 : rng.int(3, 4);
    const nodes = [];
    for (let col = 0; col < width; col += 1) {
      nodes.push({ row, col, type: roomType(rng, row), next: [], visited: false });
    }
    rows.push(nodes);
  }
  // The last row before the boss is a breather: rests and a shop.
  rows[MAP_ROWS - 1].forEach((node, i) => { node.type = i % 2 === 0 ? 'rest' : 'shop'; });
  const boss = { row: MAP_ROWS, col: 0, type: 'boss', next: [], visited: false };
  rows.push([boss]);

  // Wire each room to one or two rooms in the row above, keeping columns
  // roughly aligned so paths read as roads rather than a spiderweb, and
  // make sure every room above has at least one road into it.
  for (let row = 0; row < MAP_ROWS; row += 1) {
    const here = rows[row];
    const above = rows[row + 1];
    for (const node of here) {
      const centre = above.length === 1 ? 0 : Math.round((node.col / Math.max(1, here.length - 1)) * (above.length - 1));
      const targets = new Set([centre]);
      if (above.length > 1 && rng.chance(0.55)) {
        targets.add(Math.max(0, Math.min(above.length - 1, centre + (rng.chance(0.5) ? -1 : 1))));
      }
      node.next = [...targets].sort((a, b) => a - b);
    }
    for (let col = 0; col < above.length; col += 1) {
      if (!here.some((node) => node.next.includes(col))) {
        const nearest = here.reduce((best, node) =>
          Math.abs(node.col - col) < Math.abs(best.col - col) ? node : best, here[0]);
        nearest.next = [...new Set([...nearest.next, col])].sort((a, b) => a - b);
      }
    }
  }
  return rows;
}

function roomType(rng, row) {
  if (row === 0) return 'battle';
  if (row === 1) return rng.weighted([['battle', 7], ['event', 2], ['shop', 1]]);
  return rng.weighted([
    ['battle', 46], ['elite', 13], ['event', 15], ['rest', 12], ['shop', 14],
  ]);
}

/** Rooms the player may enter next: row 0 at the start, else the roads up. */
export function reachableRooms(run) {
  if (!run.at) return run.map[0];
  const here = run.map[run.at.row][run.at.col];
  return here.next.map((col) => run.map[run.at.row + 1][col]);
}

export function startRun(run) {
  run.screen = 'map';
  run.message = 'Choose your road. The Ashen King waits at the top.';
  return run;
}

export function enterRoom(run, node) {
  if (!reachableRooms(run).includes(node)) return false;
  node.visited = true;
  run.at = { row: node.row, col: node.col };
  run.message = '';
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    beginCombat(run, node);
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'shop') {
    run.shop = stockShop(run);
    run.screen = 'shop';
  } else if (node.type === 'event') {
    run.event = { def: run.rng.pick(EVENTS), resolved: null };
    run.screen = 'event';
  }
  return true;
}

// ---------------------------------------------------------------- combat

function spawnEnemy(run, id, row) {
  const def = ENEMIES[id];
  const scale = def.boss ? 1 : 1 + row * 0.045;
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * scale);
  const enemy = {
    id, name: def.name, art: def.art, hue: def.hue,
    hp, maxHp: hp, block: 0, strength: 0,
    vulnerable: 0, weak: 0, poison: 0,
    intent: null, lastMoves: [], elite: Boolean(def.elite), boss: Boolean(def.boss),
  };
  rollIntent(run, enemy, true);
  return enemy;
}

function rollIntent(run, enemy, first = false) {
  const def = ENEMIES[enemy.id];
  let moves = def.moves;
  if (first) {
    const opener = moves.find((m) => m.first);
    if (opener) { enemy.intent = opener; return; }
  }
  // Never the same move three turns running, and no opening buff twice.
  const last = enemy.lastMoves;
  if (last.length >= 2 && last[last.length - 1] === last[last.length - 2]) {
    const filtered = moves.filter((m) => m !== last[last.length - 1]);
    if (filtered.length) moves = filtered;
  }
  enemy.intent = run.rng.weighted(moves.map((m) => [m, m.weight]));
}

function beginCombat(run, node) {
  const row = Math.min(node.row, ENCOUNTERS.length - 1);
  const group = node.type === 'boss' ? BOSS
    : node.type === 'elite' ? run.rng.pick(ELITES)
    : run.rng.pick(ENCOUNTERS[row]);
  const relics = run.player.relics;
  run.combat = {
    kind: node.type,
    row: node.row,
    enemies: group.map((id) => spawnEnemy(run, id, node.row)),
    drawPile: run.rng.shuffle(run.player.deck),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 0,
    maxEnergy: BASE_ENERGY + (relics.includes('energyCrystal') ? 1 : 0),
    playerBlock: relics.includes('ironPlating') ? 8 : 0,
    playerStrength: relics.includes('warDrum') ? 1 : 0,
    playerWeak: 0,
    playerVulnerable: 0,
    turn: 0,
    over: false,
    fx: [], // floating numbers / shakes the renderer drains
  };
  run.screen = 'combat';
  startPlayerTurn(run, true);
}

function drawCards(run, count) {
  const c = run.combat;
  for (let i = 0; i < count; i += 1) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = run.rng.shuffle(c.discardPile);
      c.discardPile = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

function startPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn += 1;
  run.stats.turns += 1;
  if (!first) c.playerBlock = 0;
  c.energy = c.maxEnergy;
  const bonus = first && run.player.relics.includes('swiftBoots') ? 2 : 0;
  drawCards(run, HAND_SIZE + bonus);
}

function damageEnemy(run, enemy, amount, source = 'card') {
  if (enemy.hp <= 0) return 0;
  let dmg = amount;
  if (source === 'card') {
    dmg += run.combat.playerStrength;
    if (run.combat.playerWeak > 0) dmg = Math.floor(dmg * 0.75);
  }
  if (enemy.vulnerable > 0 && source !== 'poison') dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const through = dmg - blocked;
  enemy.hp -= through;
  run.stats.damageDealt += through;
  run.combat.fx.push({ target: enemy, text: through > 0 ? `-${through}` : 'Blocked', tone: through > 0 ? 'hurt' : 'block' });
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    run.combat.fx.push({ target: enemy, text: '💀', tone: 'death' });
  }
  return through;
}

function damagePlayer(run, amount, attacker = null) {
  const c = run.combat;
  let dmg = amount;
  if (attacker) {
    dmg += attacker.strength;
    if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  }
  if (c.playerVulnerable > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(c.playerBlock, dmg);
  c.playerBlock -= blocked;
  const through = dmg - blocked;
  run.player.hp -= through;
  c.fx.push({ target: 'player', text: through > 0 ? `-${through}` : 'Blocked', tone: through > 0 ? 'hurt' : 'block' });
  if (through > 0 && attacker && run.player.relics.includes('bronzeScales')) {
    damageEnemy(run, attacker, 3, 'thorns');
  }
  if (run.player.hp <= 0) {
    run.player.hp = 0;
    c.over = true;
    run.screen = 'dead';
  }
  return through;
}

export function livingEnemies(run) {
  return run.combat ? run.combat.enemies.filter((e) => e.hp > 0) : [];
}

export function playCard(run, handIndex, target = null) {
  const c = run.combat;
  if (!c || c.over || run.screen !== 'combat') return false;
  const inst = c.hand[handIndex];
  if (!inst) return false;
  const s = cardStats(inst);
  if (s.cost > c.energy) return false;
  const living = livingEnemies(run);
  if ((s.dmg || s.vulnerable || s.weak || s.poison) && (!target || target.hp <= 0)) {
    if (living.length === 1) target = living[0];
    else return false;
  }
  c.energy -= s.cost;
  c.hand.splice(handIndex, 1);
  run.stats.cardsPlayed += 1;

  if (s.dmg) for (let i = 0; i < (s.hits || 1); i += 1) damageEnemy(run, target, s.dmg);
  if (s.dmgAll) {
    for (let i = 0; i < (s.hitsAll || 1); i += 1) {
      for (const enemy of livingEnemies(run)) damageEnemy(run, enemy, s.dmgAll);
    }
  }
  if (s.block) {
    c.playerBlock += s.block;
    c.fx.push({ target: 'player', text: `+${s.block} 🛡️`, tone: 'block' });
  }
  if (s.strength) c.playerStrength += s.strength;
  if (s.energy) c.energy += s.energy;
  if (s.heal) healPlayer(run, s.heal);
  if (target && target.hp > 0) {
    if (s.vulnerable) target.vulnerable += s.vulnerable;
    if (s.weak) target.weak += s.weak;
    if (s.poison) target.poison += s.poison;
  }
  if (s.poisonAll) for (const e of livingEnemies(run)) e.poison += s.poisonAll;
  if (s.weakAll) for (const e of livingEnemies(run)) e.weak += s.weakAll;
  if (s.draw) drawCards(run, s.draw);

  (s.exhaust ? c.exhaustPile : c.discardPile).push(inst);
  checkCombatEnd(run);
  return true;
}

export function usePotion(run, index) {
  const c = run.combat;
  const id = run.player.potions[index];
  if (!id || run.screen !== 'combat' || !c || c.over) return false;
  run.player.potions.splice(index, 1);
  if (id === 'healing') healPlayer(run, 18);
  else if (id === 'fire') for (const e of livingEnemies(run)) damageEnemy(run, e, 14, 'potion');
  else if (id === 'block') c.playerBlock += 14;
  else if (id === 'strength') c.playerStrength += 2;
  else if (id === 'swift') { drawCards(run, 3); c.energy += 1; }
  checkCombatEnd(run);
  return true;
}

export function healPlayer(run, amount) {
  const before = run.player.hp;
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + amount);
  const healed = run.player.hp - before;
  if (healed > 0 && run.combat) {
    run.combat.fx.push({ target: 'player', text: `+${healed} ❤️`, tone: 'heal' });
  }
  return healed;
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over || run.screen !== 'combat') return false;
  c.discardPile.push(...c.hand);
  c.hand = [];
  // Poison ticks before the enemy acts, and ignores block.
  for (const enemy of livingEnemies(run)) {
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      run.stats.damageDealt += enemy.poison;
      c.fx.push({ target: enemy, text: `☠️ -${enemy.poison}`, tone: 'poison' });
      enemy.poison -= 1;
      if (enemy.hp <= 0) { enemy.hp = 0; c.fx.push({ target: enemy, text: '💀', tone: 'death' }); }
    }
  }
  if (checkCombatEnd(run)) return true;

  for (const enemy of livingEnemies(run)) {
    enemy.block = 0;
    const move = enemy.intent;
    enemy.lastMoves.push(move);
    if (move.kind === 'attack' || move.kind === 'attackDebuff') {
      const hits = move.hits || 1;
      for (let i = 0; i < hits && run.player.hp > 0; i += 1) damagePlayer(run, move.dmg, enemy);
      if (move.weak) c.playerWeak += move.weak;
    } else if (move.kind === 'defend') {
      enemy.block += move.block;
    } else if (move.kind === 'buff') {
      enemy.strength += move.strength;
      c.fx.push({ target: enemy, text: `+${move.strength} Str`, tone: 'buff' });
    } else if (move.kind === 'debuff') {
      if (move.vulnerable) c.playerVulnerable += move.vulnerable;
      if (move.weak) c.playerWeak += move.weak;
      c.fx.push({ target: 'player', text: '☠️ Debuffed', tone: 'poison' });
    }
    if (run.screen === 'dead') return true;
    if (checkCombatEnd(run)) return true;
    // Statuses fade at the end of the enemy's turn.
    if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
    rollIntent(run, enemy);
  }
  if (c.playerWeak > 0) c.playerWeak -= 1;
  if (c.playerVulnerable > 0) c.playerVulnerable -= 1;
  startPlayerTurn(run);
  return true;
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return Boolean(c && c.over);
  if (livingEnemies(run).length > 0) return false;
  c.over = true;
  run.stats.battles += 1;
  if (c.kind === 'elite') run.stats.elites += 1;
  if (run.player.relics.includes('bloodVial')) healPlayer(run, 3);
  if (c.kind === 'boss') {
    run.screen = 'win';
    return true;
  }
  const base = c.kind === 'elite' ? run.rng.int(45, 65) : run.rng.int(18, 32);
  const gold = Math.round(base * (run.player.relics.includes('luckyCoin') ? 1.25 : 1));
  run.player.gold += gold;
  run.stats.goldEarned += gold;
  run.reward = {
    gold,
    cards: [rollRewardCard(run), rollRewardCard(run), rollRewardCard(run)],
    relic: c.kind === 'elite' ? rollRelic(run) : null,
    potion: run.rng.chance(0.4) && run.player.potions.length < MAX_POTIONS ? run.rng.pick(Object.keys(POTIONS)) : null,
  };
  if (run.reward.relic) gainRelic(run, run.reward.relic);
  if (run.reward.potion) run.player.potions.push(run.reward.potion);
  run.screen = 'reward';
  return true;
}

// ---------------------------------------------------------------- rewards

function rollRewardCard(run, forcedRarity = null) {
  let rarity = forcedRarity;
  if (!rarity) {
    rarity = run.rng.weighted(Object.entries(RARITY_WEIGHT));
    // Elites and late rows skew rarer.
    if (run.combat && (run.combat.kind === 'elite' || run.combat.row >= 5) && rarity === 'common' && run.rng.chance(0.35)) {
      rarity = 'uncommon';
    }
  }
  const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity);
  return makeCard(run.rng.pick(pool));
}

function rollRelic(run) {
  const owned = new Set(run.player.relics);
  const pool = Object.keys(RELICS).filter((id) => !owned.has(id));
  return pool.length ? run.rng.pick(pool) : null;
}

export function gainRelic(run, id) {
  if (!id || run.player.relics.includes(id)) return false;
  run.player.relics.push(id);
  if (id === 'emberHeart') {
    run.player.maxHp += 12;
    healPlayer(run, 12);
  }
  return true;
}

export function pickRewardCard(run, index) {
  if (run.screen !== 'reward' || !run.reward) return false;
  const card = run.reward.cards[index];
  if (card) run.player.deck.push(card);
  leaveReward(run);
  return true;
}

export function skipReward(run) {
  if (run.screen !== 'reward') return false;
  leaveReward(run);
  return true;
}

function leaveReward(run) {
  run.reward = null;
  run.combat = null;
  run.screen = 'map';
  run.message = 'The road climbs on.';
}

// ---------------------------------------------------------------- rest/shop/event

export function restHeal(run) {
  if (run.screen !== 'rest') return false;
  const amount = Math.floor(run.player.maxHp * 0.3);
  healPlayer(run, amount);
  run.screen = 'map';
  run.message = `You rest and recover ${amount} HP.`;
  return true;
}

export function restUpgrade(run, deckIndex) {
  if (run.screen !== 'rest') return false;
  const card = run.player.deck[deckIndex];
  if (!card || card.upgraded) return false;
  card.upgraded = true;
  run.screen = 'map';
  run.message = `${CARDS[card.id].name} is honed to ${CARDS[card.id].name}+.`;
  return true;
}

function stockShop(run) {
  const cards = [0, 1, 2, 3].map(() => {
    const card = rollRewardCard(run);
    return { card, price: SHOP_PRICE[CARDS[card.id].rarity] + run.rng.int(-5, 10), sold: false };
  });
  const relicId = rollRelic(run);
  return {
    cards,
    relic: relicId ? { id: relicId, price: 150, sold: false } : null,
    potion: { id: run.rng.pick(Object.keys(POTIONS)), price: 0, sold: false },
    removePrice: 75,
    removed: false,
  };
}

export function shopBuyCard(run, index) {
  const item = run.shop && run.shop.cards[index];
  if (!item || item.sold || run.player.gold < item.price) return false;
  run.player.gold -= item.price;
  item.sold = true;
  run.player.deck.push(item.card);
  return true;
}

export function shopBuyRelic(run) {
  const item = run.shop && run.shop.relic;
  if (!item || item.sold || run.player.gold < item.price) return false;
  run.player.gold -= item.price;
  item.sold = true;
  gainRelic(run, item.id);
  return true;
}

export function shopBuyPotion(run) {
  const item = run.shop && run.shop.potion;
  if (!item || item.sold || run.player.potions.length >= MAX_POTIONS) return false;
  const price = POTIONS[item.id].price;
  if (run.player.gold < price) return false;
  run.player.gold -= price;
  item.sold = true;
  run.player.potions.push(item.id);
  return true;
}

export function shopRemoveCard(run, deckIndex) {
  if (!run.shop || run.shop.removed || run.player.gold < run.shop.removePrice) return false;
  if (!run.player.deck[deckIndex] || run.player.deck.length <= 5) return false;
  run.player.gold -= run.shop.removePrice;
  run.shop.removed = true;
  run.player.deck.splice(deckIndex, 1);
  return true;
}

export function leaveShop(run) {
  if (run.screen !== 'shop') return false;
  run.shop = null;
  run.screen = 'map';
  return true;
}

export function chooseEvent(run, index) {
  if (run.screen !== 'event' || !run.event || run.event.resolved) return false;
  const choice = run.event.def.choices[index];
  if (!choice) return false;
  if (choice.needs && choice.needs.gold && run.player.gold < choice.needs.gold) return false;
  for (const effect of choice.effects) applyEventEffect(run, effect);
  run.event.resolved = choice.result;
  return true;
}

function applyEventEffect(run, effect) {
  const p = run.player;
  if (effect.gold) { p.gold = Math.max(0, p.gold + effect.gold); if (effect.gold > 0) run.stats.goldEarned += effect.gold; }
  if (effect.heal) healPlayer(run, effect.heal);
  if (effect.hurt) p.hp = Math.max(1, p.hp - effect.hurt);
  if (effect.maxHp) { p.maxHp += effect.maxHp; }
  if (effect.relic) gainRelic(run, rollRelic(run));
  if (effect.potion && p.potions.length < MAX_POTIONS) p.potions.push(run.rng.pick(Object.keys(POTIONS)));
  if (effect.upgradeRandom) {
    const plain = p.deck.filter((c) => !c.upgraded);
    if (plain.length) run.rng.pick(plain).upgraded = true;
  }
  if (effect.removeRandom && p.deck.length > 5) {
    p.deck.splice(run.rng.int(0, p.deck.length - 1), 1);
  }
  if (effect.card) p.deck.push(rollRewardCard(run, effect.card));
}

export function leaveEvent(run) {
  if (run.screen !== 'event') return false;
  run.event = null;
  run.screen = 'map';
  return true;
}
