// Emberfall's bestiary. Each enemy is data: hit points, the moves it can
// telegraph as intents, and how the engine should pick between them.
// A move is one of:
//   { kind: 'attack', dmg, hits }        strike the player
//   { kind: 'defend', block }            gain block
//   { kind: 'buff', strength }           grow stronger
//   { kind: 'debuff', weak/vulnerable }  weaken the player
//   { kind: 'attackDebuff', dmg, weak } both at once
// `weight` steers the random pick; `first` forces the opening move;
// `noRepeat` stops the same move three turns running.

export const ENEMIES = {
  slime: {
    name: 'Slime Pup', hp: [24, 30], art: 'slime', hue: 130,
    moves: [
      { kind: 'attack', dmg: 6, weight: 3 },
      { kind: 'attack', dmg: 4, hits: 2, weight: 2 },
      { kind: 'defend', block: 6, weight: 1 },
    ],
  },
  bat: {
    name: 'Cave Bat', hp: [18, 24], art: 'bat', hue: 265,
    moves: [
      { kind: 'attack', dmg: 5, weight: 3 },
      { kind: 'attackDebuff', dmg: 3, weak: 1, weight: 2 },
    ],
  },
  sprite: {
    name: 'Thorn Sprite', hp: [22, 28], art: 'sprite', hue: 95,
    moves: [
      { kind: 'attack', dmg: 7, weight: 3 },
      { kind: 'buff', strength: 2, weight: 1 },
      { kind: 'defend', block: 8, weight: 1 },
    ],
  },
  acolyte: {
    name: 'Hex Acolyte', hp: [26, 34], art: 'acolyte', hue: 285,
    moves: [
      { kind: 'debuff', vulnerable: 2, weight: 2, first: true },
      { kind: 'attack', dmg: 8, weight: 3 },
      { kind: 'attack', dmg: 5, hits: 2, weight: 2 },
    ],
  },
  golem: {
    name: 'Rust Golem', hp: [44, 54], art: 'golem', hue: 25,
    moves: [
      { kind: 'attack', dmg: 11, weight: 3 },
      { kind: 'defend', block: 12, weight: 2 },
      { kind: 'attack', dmg: 7, hits: 2, weight: 1 },
    ],
  },
  brute: {
    name: 'Pit Brute', hp: [40, 50], art: 'brute', hue: 350,
    moves: [
      { kind: 'buff', strength: 3, weight: 1, first: true },
      { kind: 'attack', dmg: 12, weight: 3 },
      { kind: 'attack', dmg: 8, weight: 2 },
    ],
  },
  warden: {
    name: 'Twin Warden', hp: [58, 66], art: 'warden', hue: 210, elite: true,
    moves: [
      { kind: 'attack', dmg: 10, hits: 2, weight: 3 },
      { kind: 'defend', block: 14, weight: 2 },
      { kind: 'buff', strength: 2, weight: 1 },
    ],
  },
  chef: {
    name: 'Ogre Chef', hp: [72, 82], art: 'chef', hue: 45, elite: true,
    moves: [
      { kind: 'attack', dmg: 14, weight: 3 },
      { kind: 'attackDebuff', dmg: 8, weak: 2, weight: 2 },
      { kind: 'buff', strength: 3, weight: 1 },
    ],
  },
  king: {
    name: 'The Ashen King', hp: [152, 152], art: 'king', hue: 15, boss: true,
    moves: [
      { kind: 'attack', dmg: 12, hits: 2, weight: 3 },
      { kind: 'attack', dmg: 20, weight: 2 },
      { kind: 'debuff', vulnerable: 2, weak: 1, weight: 1 },
      { kind: 'buff', strength: 3, weight: 1 },
      { kind: 'defend', block: 18, weight: 1 },
    ],
  },
};

// Which fights a map row can deal. Early rows teach one enemy at a time;
// later rows pair them up and the numbers grow with the row.
export const ENCOUNTERS = [
  [['slime'], ['bat'], ['sprite']],
  [['slime'], ['bat', 'bat'], ['acolyte'], ['sprite']],
  [['golem'], ['bat', 'sprite'], ['acolyte'], ['slime', 'slime']],
  [['brute'], ['golem'], ['acolyte', 'bat'], ['sprite', 'sprite']],
  [['golem', 'bat'], ['brute'], ['acolyte', 'sprite'], ['slime', 'golem']],
  [['brute', 'bat'], ['golem', 'sprite'], ['acolyte', 'acolyte']],
  [['brute', 'sprite'], ['golem', 'acolyte'], ['brute', 'bat']],
];

export const ELITES = [['warden'], ['chef'], ['warden', 'bat']];
export const BOSS = ['king'];

/** The label and icon an intent shows above the enemy's head. */
export function intentLabel(move, strength = 0) {
  switch (move.kind) {
    case 'attack': {
      const per = move.dmg + strength;
      return { icon: '⚔️', text: move.hits > 1 ? `${per}×${move.hits}` : `${per}`, tone: 'attack' };
    }
    case 'attackDebuff':
      return { icon: '⚔️', text: `${move.dmg + strength} + Weak`, tone: 'attack' };
    case 'defend':
      return { icon: '🛡️', text: `${move.block}`, tone: 'defend' };
    case 'buff':
      return { icon: '✨', text: `+${move.strength} Str`, tone: 'buff' };
    case 'debuff': {
      const parts = [];
      if (move.vulnerable) parts.push(`${move.vulnerable} Vuln`);
      if (move.weak) parts.push(`${move.weak} Weak`);
      return { icon: '☠️', text: parts.join(' '), tone: 'debuff' };
    }
    default:
      return { icon: '?', text: '', tone: 'buff' };
  }
}
