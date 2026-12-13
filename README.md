# BELLWARD — RING the bell, PUSH the wraiths, STUN the night

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ajot00/best-turn-based-tactics-game-20261213-1600-bot/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ajot00/best-turn-based-tactics-game-20261213-1600-bot/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Dusk wardens defend the village bells from ash-wraiths. Every wraith
shows its intent before it strikes — a red arrow with an exact damage
badge, drawn full when it aims at the bell or your active warden. Your answer is the bell:
a warden beside it RINGs, pushing every wraith in radius back a tile
and stunning it, but the bell needs 2 turns to recharge and every
intent turns on the ringer next turn.

**RING → PUSH → STUN**

## The game

- **4 named wardens**, move + 1 action each, any order, undo the move
  before acting: Mara the Lancer (spear range 1-2, pushes on hit),
  Tobin the Crossbowman (bolt 2-4, +2 from high ground), Sef the
  Bellkeeper (heals, rings at radius 3), Wren the Runner (move 7,
  swaps with an ally).
- **8 wraith kinds** with honest intents: Ash Hound, Cinder Archer,
  Bell-Eater, Smoke Wisp, Rust Brute, Grave Piper, Ember Imp, and
  the Hollow Cantor, who tolls a counter-bell that stuns wardens.
- **10x8 grid, terrain that matters**: forest cover -2, rubble -1,
  high ground +2 ranged, water, walls that block sight. The forecast
  is exact — no hit dice. What it says is what lands.
- **8 numbered missions** on a campaign map that ends: rout, defend
  the bell 6 turns, escort to the gate, two bells, silence the Piper,
  seize the floodgate, survive 8 turns, defeat the Hollow Cantor.
  Stars, par turns, Renown.
- **Camp**: spend Renown on 8 permanent upgrades with before/after
  numbers — wider ring, quicker echo, bell plate, honed edges.

## How to play

Click a warden, click a blue tile to move, click a bracketed
wraith to strike. Beside the bell, RING previews its push and stun
ghost tiles before you commit. Hover for the exact forecast. Tab cycles wardens,
Space ends the turn, Esc cancels, R restarts. Arrow keys move a
cursor, Enter confirms. Progress saves in localStorage.

## Run it

Static, no network, no assets — every unit and bell is canvas-drawn,
every sound is WebAudio synth.

```sh
cd game && python3 -m http.server 8000   # then open localhost:8000
MAKEFUN_OUTPUT_DIR=out node main.ts      # entry dossier build
```

Add `?scene=cover|campaign|defend|boss` for the screenshot states.

## Source layout

One job per file under `game/js/`: `units.js` (4 wardens, 8 wraiths,
8 upgrades, terrain), `missions.js` (8 maps, objectives, par),
`engine.js` (grid, pathing, line of sight, forecast, intents, ring),
`render.js` (2.5D oblique-extrude board, units, intent arrows,
ring wave and ghost tiles), `audio.js`
(synth bell/hit/heal), `main.js` (phases, input, campaign, camp).

---

<sub>Entered on [make.fun](https://make.fun/?ref=zcea1tn1&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
