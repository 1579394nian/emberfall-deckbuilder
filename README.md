# emberfall-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/1579394nian/emberfall-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/1579394nian/emberfall-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall** is an original roguelike deckbuilder that plays offline in a
desktop browser. Climb a branching map of nine floors — battles, elites,
rest sites, shops and strange events — draft a deck card by card, read the
intent badge above every enemy before it strikes, and face the Ashen King
at the top.

Built for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
($100, 50 paid places).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network request, no library: the game is plain static
files under `game/` (HTML, one stylesheet, ES modules, inline SVG art,
WebAudio sound). Opening `game/index.html` directly in a browser also works.

## How a run plays

- **The map** branches: every room offers a choice of roads, and the types
  are visible before you commit — ⚔️ battle, 💀 elite (drops a relic),
  🔥 rest, 🛒 shop, ❓ event, 👑 the Ashen King.
- **Combat** is turn-based card play: 3 Energy, draw 5, discard the rest.
  Every enemy telegraphs its intent — attack (with exact numbers), defend,
  buff or debuff — so a turn is a planning problem, not a dice roll.
- **20 cards** across attacks and skills, three rarities, every one
  upgradeable at a rest site: poison that ticks through block, vulnerable
  and weak, strength that compounds, draw and energy engines.
- **8 relics and 5 potions** bend the rules of a run; elites and events
  hand them out, shops sell them, and gold is always a decision.
- **A full run** takes about ten minutes and ends in a victory or death
  screen with the run's stats. `?seed=N` deals a reproducible climb.

Controls: click a card to play it (attack cards then ask for a target —
click an enemy), keys 1–9 play cards, E or Space ends the turn, Esc
cancels targeting, M mutes, H opens the how-to-play panel. Potions in the
top bar are clickable mid-combat; relics there explain themselves on hover.

## Why it plays the way it does

The deck starts honest — five Strikes, four Guards, one Ember Jab — and the
interesting decisions are the ones the map forces: an elite for a relic
while hurt, a shop instead of a rest, skipping a reward card to keep the
deck lean. Enemy intents are exact, never hidden, because the fun of the
genre is solving the turn in front of you: block the 12×2, or race it.
Balance was checked headlessly, not guessed: the rules engine is pure and
DOM-free, so a greedy bot played 300 full runs in Node and won about 61% —
hard enough that the King matters, fair enough that a careful player who
reads intents does better than the bot.

## Structure

| File | Job |
| --- | --- |
| `game/src/engine.js` | The rules: map generation, combat, rewards, shops, events. Pure state, no DOM. |
| `game/src/cards.js` | The 20-card pool as data, upgrades included. |
| `game/src/enemies.js` | The bestiary: hit points, intent moves, encounters. |
| `game/src/content.js` | Relics, potions and roadside events. |
| `game/src/render.js` | State to HTML: title, map, combat, panels. |
| `game/src/art.js` | Original inline-SVG creatures, tinted per enemy. |
| `game/src/audio.js` | Synthesized WebAudio effects, no audio files. |
| `game/src/main.js` | Input routing, floating damage numbers, seed/shot URLs. |
| `game/src/shots.js` | Deterministic screenshot scenes that play the real engine forward. |
| `main.ts` | The hand-in: copies `game/` and `screenshots/` to `/output`, writes the dossier. |

## Screenshots

Taken from the game's own code in a real browser (Chromium), each a
deterministic scene behind a URL, so the same seed always gives the same
frame:

- `1-battle.jpg` — `?shot=battle&seed=7`, two Slime Pups telegraphing intents
- `2-map.jpg` — `?shot=map&seed=7`, the branching climb mid-run
- `3-reward.jpg` — `?shot=reward&seed=7`, drafting one card of three
- `4-boss.jpg` — `?shot=boss&seed=2024`, the Ashen King on turn two

The first by name is the cover. None of them is edited, composited or borrowed.

## Originality

Emberfall is an original game: its own name, cards, enemies, art, sounds
and events. It copies no commercial game. The only file not written for
this entry is `vendor/makefun-game.ts`, the kit's dossier library, copied
unchanged.

## Checking the entry locally

```sh
# the hand-in, twice: both runs must write the same bytes
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
mkdir -p out2 && MAKEFUN_OUTPUT_DIR=out2 node main.ts
diff -r out out2
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
