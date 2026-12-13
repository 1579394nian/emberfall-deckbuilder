// Relics, potions and roadside events: the run-shaping extras around the
// card combat. All original names and numbers, all plain data the engine
// interprets in one place.

export const RELICS = {
  emberHeart: {
    name: 'Ember Heart', glyph: '❤️‍🔥',
    text: 'Raise max HP by 12 and heal 12.',
  },
  warDrum: {
    name: 'War Drum', glyph: '🥁',
    text: 'Start each combat with 1 Strength.',
  },
  bronzeScales: {
    name: 'Bronze Scales', glyph: '🐲',
    text: 'Attackers take 3 damage when they hit you.',
  },
  luckyCoin: {
    name: 'Lucky Coin', glyph: '🪙',
    text: 'Gain 25% more gold from battles.',
  },
  swiftBoots: {
    name: 'Swift Boots', glyph: '🥾',
    text: 'Draw 2 extra cards on the first turn of each combat.',
  },
  bloodVial: {
    name: 'Blood Vial', glyph: '🧪',
    text: 'Heal 3 HP after each battle.',
  },
  energyCrystal: {
    name: 'Energy Crystal', glyph: '🔮',
    text: 'Gain 1 extra Energy every turn.',
  },
  ironPlating: {
    name: 'Iron Plating', glyph: '⚙️',
    text: 'Start each combat with 8 Block.',
  },
};

export const POTIONS = {
  healing: { name: 'Healing Draught', glyph: '🍷', text: 'Heal 18 HP.', price: 40 },
  fire: { name: 'Fire Flask', glyph: '🧨', text: 'Deal 14 damage to ALL enemies.', price: 45 },
  block: { name: 'Stonebrew', glyph: '🍺', text: 'Gain 14 Block.', price: 35 },
  strength: { name: 'Ogre Tonic', glyph: '🍶', text: 'Gain 2 Strength this combat.', price: 45 },
  swift: { name: 'Swift Elixir', glyph: '⚗️', text: 'Draw 3 cards and gain 1 Energy.', price: 45 },
};

export const MAX_POTIONS = 3;

// Events are a title, a paragraph and two or three choices. Each choice is
// a list of effects the engine applies, plus the line it reports back.
// Effects: { gold: n } { heal: n } { hurt: n } { maxHp: n } { relic: true }
//          { potion: true } { upgradeRandom: true } { removeRandom: true }
//          { card: 'rare'|'uncommon'|'common' }
export const EVENTS = [
  {
    id: 'shrine',
    title: 'A Shrine of Cinders',
    body: 'Ash drifts around a stone altar. Someone left an offering bowl, still warm. The carved face above it seems to be waiting to see what you do.',
    choices: [
      { label: 'Offer 40 gold', needs: { gold: 40 }, effects: [{ gold: -40 }, { relic: true }],
        result: 'The ash flares gold. A relic rests in the bowl where your coins were.' },
      { label: 'Pray for strength', effects: [{ heal: 12 }],
        result: 'Warmth spreads through your limbs. You feel mended.' },
      { label: 'Walk away', effects: [], result: 'The face watches you go. Nothing happens.' },
    ],
  },
  {
    id: 'fountain',
    title: 'The Drowned Fountain',
    body: 'Black water fills a cracked fountain. Coins glint at the bottom, far more than anyone would throw away on purpose.',
    choices: [
      { label: 'Drink deep', effects: [{ heal: 20 }],
        result: 'It tastes of rain and iron. Your wounds close.' },
      { label: 'Fish for coins', effects: [{ gold: 70 }, { hurt: 6 }],
        result: 'Something with teeth objects, but you come up richer.' },
      { label: 'Leave it be', effects: [], result: 'Some water is best left still.' },
    ],
  },
  {
    id: 'smith',
    title: 'The Travelling Smith',
    body: 'A smith with soot-black hands has set up under a tarp. "One job, traveller. I work fast and I do not haggle."',
    choices: [
      { label: 'Hone a card (free)', effects: [{ upgradeRandom: true }],
        result: 'Sparks fly. One of your cards comes back sharper.' },
      { label: 'Sell scrap for 55 gold', effects: [{ gold: 55 }, { removeRandom: true }],
        result: 'She weighs a card from your deck, nods, and pays.' },
      { label: 'Move on', effects: [], result: '"Suit yourself," she says, already turning away.' },
    ],
  },
  {
    id: 'cache',
    title: 'A Sealed Cache',
    body: 'A supply crate, nailed shut and stencilled with a warning you cannot read. It rattles when you kick it — bottles, by the sound.',
    choices: [
      { label: 'Pry it open', effects: [{ potion: true }, { potion: true }],
        result: 'Two stoppered bottles, packed in straw. Still good.' },
      { label: 'Smash it for salvage', effects: [{ gold: 45 }],
        result: 'Broken glass, bent nails, and a purse of coins.' },
      { label: 'Leave the warning alone', effects: [], result: 'Curiosity is how the last traveller ended up a cautionary tale.' },
    ],
  },
  {
    id: 'duelist',
    title: 'The Patient Duelist',
    body: 'A fencer waits at the crossroads, blade resting on one shoulder. "A lesson, for a price. Or a scar, for free. Choose."',
    choices: [
      { label: 'Pay 60 gold for the lesson', needs: { gold: 60 }, effects: [{ gold: -60 }, { card: 'rare' }],
        result: 'An hour of footwork later, a new technique is yours.' },
      { label: 'Spar with her', effects: [{ hurt: 8 }, { card: 'uncommon' }],
        result: 'You lose, bleed a little, and learn more than the lesson would have taught.' },
      { label: 'Decline politely', effects: [], result: 'She bows and lets you pass.' },
    ],
  },
  {
    id: 'roots',
    title: 'Roots of the Old Tree',
    body: 'A tree older than the road has split the stones. Its roots pulse faintly, like a slow heartbeat, and the air smells of sap and rain.',
    choices: [
      { label: 'Rest in the roots', effects: [{ maxHp: 8 }, { heal: 8 }],
        result: 'You wake stronger than you lay down.' },
      { label: 'Carve out heartwood', effects: [{ gold: 60 }, { hurt: 5 }],
        result: 'The heartwood will sell. The tree will remember.' },
      { label: 'Just pass by', effects: [], result: 'The heartbeat fades behind you.' },
    ],
  },
];
