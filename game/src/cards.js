// Emberfall's card pool. Every card is plain data: the engine reads the
// effect fields, the renderer reads the name, art glyph and text. `up` holds
// the upgraded numbers a rest site's smithing swaps in; `text(up)` renders
// the rules line for either version so the two never drift apart.
//
// Effect fields the engine understands:
//   dmg       damage to the chosen enemy (per hit, `hits` times)
//   dmgAll    damage to every enemy
//   block     block for the player
//   draw      cards drawn
//   energy    energy gained now
//   heal      hit points restored
//   strength  strength for the rest of the combat
//   vulnerable / weak / poison   stacks applied to the chosen enemy
//   weakAll   weak applied to every enemy
//   exhaust   the card leaves the combat after one play

export const CARDS = {
  strike: {
    name: 'Strike', cost: 1, type: 'attack', rarity: 'starter', glyph: '🗡️',
    dmg: 6, up: { dmg: 9 },
    text: (u) => `Deal ${u ? 9 : 6} damage.`,
  },
  guard: {
    name: 'Guard', cost: 1, type: 'skill', rarity: 'starter', glyph: '🛡️',
    block: 5, up: { block: 8 },
    text: (u) => `Gain ${u ? 8 : 5} Block.`,
  },
  jab: {
    name: 'Ember Jab', cost: 0, type: 'attack', rarity: 'starter', glyph: '👊',
    dmg: 3, draw: 1, up: { dmg: 5 },
    text: (u) => `Deal ${u ? 5 : 3} damage. Draw 1 card.`,
  },
  heavy: {
    name: 'Heavy Blow', cost: 2, type: 'attack', rarity: 'common', glyph: '🔨',
    dmg: 14, up: { dmg: 18 },
    text: (u) => `Deal ${u ? 18 : 14} damage.`,
  },
  cleave: {
    name: 'Cleave', cost: 1, type: 'attack', rarity: 'common', glyph: '🪓',
    dmgAll: 5, up: { dmgAll: 7 },
    text: (u) => `Deal ${u ? 7 : 5} damage to ALL enemies.`,
  },
  twin: {
    name: 'Twin Fangs', cost: 1, type: 'attack', rarity: 'common', glyph: '🐍',
    dmg: 4, hits: 2, up: { dmg: 5 },
    text: (u) => `Deal ${u ? 5 : 4} damage twice.`,
  },
  venom: {
    name: 'Venom Dart', cost: 1, type: 'attack', rarity: 'common', glyph: '🎯',
    dmg: 3, poison: 4, up: { poison: 6 },
    text: (u) => `Deal 3 damage. Apply ${u ? 6 : 4} Poison.`,
  },
  shrug: {
    name: 'Shrug It Off', cost: 1, type: 'skill', rarity: 'common', glyph: '🧥',
    block: 8, draw: 1, up: { block: 11 },
    text: (u) => `Gain ${u ? 11 : 8} Block. Draw 1 card.`,
  },
  ironwall: {
    name: 'Iron Wall', cost: 2, type: 'skill', rarity: 'common', glyph: '🧱',
    block: 14, up: { block: 18 },
    text: (u) => `Gain ${u ? 18 : 14} Block.`,
  },
  uppercut: {
    name: 'Uppercut', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '🥊',
    dmg: 9, vulnerable: 2, weak: 1, up: { dmg: 12, vulnerable: 3 },
    text: (u) => `Deal ${u ? 12 : 9} damage. Apply ${u ? 3 : 2} Vulnerable and 1 Weak.`,
  },
  trip: {
    name: 'Tripwire', cost: 0, type: 'skill', rarity: 'uncommon', glyph: '🪢',
    weak: 2, up: { weak: 3 },
    text: (u) => `Apply ${u ? 3 : 2} Weak.`,
  },
  trance: {
    name: 'Battle Trance', cost: 0, type: 'skill', rarity: 'uncommon', glyph: '🌀',
    draw: 3, up: { draw: 4 },
    text: (u) => `Draw ${u ? 4 : 3} cards.`,
  },
  flex: {
    name: 'Flex', cost: 0, type: 'skill', rarity: 'uncommon', glyph: '💪',
    strength: 2, up: { strength: 3 },
    text: (u) => `Gain ${u ? 3 : 2} Strength.`,
  },
  flamewave: {
    name: 'Flame Wave', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '🔥',
    dmgAll: 9, up: { dmgAll: 12 },
    text: (u) => `Deal ${u ? 12 : 9} damage to ALL enemies.`,
  },
  surge: {
    name: 'Second Wind', cost: 0, type: 'skill', rarity: 'uncommon', glyph: '🌬️',
    energy: 2, exhaust: true, up: { energy: 3 },
    text: (u) => `Gain ${u ? 3 : 2} Energy. Exhaust.`,
  },
  mend: {
    name: 'Field Mend', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🩹',
    heal: 6, exhaust: true, up: { heal: 9 },
    text: (u) => `Heal ${u ? 9 : 6} HP. Exhaust.`,
  },
  executioner: {
    name: 'Executioner', cost: 3, type: 'attack', rarity: 'rare', glyph: '⚔️',
    dmg: 26, up: { dmg: 32 },
    text: (u) => `Deal ${u ? 32 : 26} damage.`,
  },
  aegis: {
    name: 'Aegis of Dawn', cost: 2, type: 'skill', rarity: 'rare', glyph: '🌅',
    block: 10, strength: 1, draw: 1, up: { block: 14, strength: 2 },
    text: (u) => `Gain ${u ? 14 : 10} Block, ${u ? 2 : 1} Strength. Draw 1 card.`,
  },
  plague: {
    name: 'Plague Cloud', cost: 2, type: 'skill', rarity: 'rare', glyph: '☁️',
    poisonAll: 6, weakAll: 1, up: { poisonAll: 8 },
    text: (u) => `Apply ${u ? 8 : 6} Poison and 1 Weak to ALL enemies.`,
  },
  whirlwind: {
    name: 'Whirlwind', cost: 1, type: 'attack', rarity: 'rare', glyph: '🌪️',
    dmgAll: 6, hitsAll: 2, up: { dmgAll: 8 },
    text: (u) => `Deal ${u ? 8 : 6} damage to ALL enemies twice.`,
  },
};

export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard', 'guard', 'jab',
];

// Cards a reward or shop can offer, by rarity weight.
export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
export const RARITY_WEIGHT = { common: 55, uncommon: 33, rare: 12 };
export const SHOP_PRICE = { common: 45, uncommon: 70, rare: 130 };

let nextInstance = 1;
/** A physical card in a deck: which card, and whether the smith upgraded it. */
export function makeCard(id, upgraded = false) {
  return { uid: nextInstance++, id, upgraded };
}

/** The numbers a card instance actually plays with. */
export function cardStats(inst) {
  const def = CARDS[inst.id];
  return inst.upgraded && def.up ? { ...def, ...def.up } : def;
}

export function cardNeedsTarget(inst) {
  const s = cardStats(inst);
  return Boolean(s.dmg || s.vulnerable || s.weak || s.poison);
}
