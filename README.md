# SWARMWARD — pollinate, then swarm: 6 bee classes, 12 abilities, 8 wasp kinds, 12 meadow missions

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ajot00/best-turn-based-tactics-game-20261213-1600-bot/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ajot00/best-turn-based-tactics-game-20261213-1600-bot/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Wasps are raiding the meadow for the queen cell. Your bees cannot out-sting
a hornet, so they do something smarter: they POLLINATE. Every flower visit
adds 3 pollen. At 8 pollen the whole hive SWARMS: 8 exact damage and a stun
on the wasp whose intent hurts most, so its sting never lands. Then the
charge is spent and the decision starts again: pollinate for the next swarm,
or sting now and eat the intent.

**POLLEN 5 + 3 = 8, SWARM SPENT 8: HORNET HP 12 − 8 = 4, STUNNED,
INTENT 6 → 0, QUEEN CELL SAFE AT 20/24**

## The game

- **6 bee classes** (Scout, Lancer, Carrier, Guard, Singer, Elder), each with
  **2 abilities — 12 in all**; **8 wasp kinds** from Darter to the Matriarch;
  **12 numbered missions** that each end, from First Clover to Matriarch of
  the Raid. Every count is counted from the game data in `game/js/data.js`.
- Grid tactics on a 10×8 meadow: clover and sunflowers charge the swarm,
  stones block wings, wasps will not cross the pond, and the queen cell
  must stand.
- Exact forecast, no dice: the card shows pollen before/after, sting
  HP before/after, and every wasp's intent (target and damage) before you
  commit. The engine then does exactly what the card said.
- Turn order rail, enemy intent chips, campaign map, hive codex, synthesized
  sound, keyboard and mouse.

## Run

Open `game/index.html` in a browser. Click a bee, click a blue tile to move,
click a wasp to sting. Keys: Tab next bee, P pollinate, S swarm, E end turn,
C campaign, X codex.

## Screenshots

![cover](screenshots/01-cover-swarm-landed.jpg)
![campaign](screenshots/02-campaign-12-missions.jpg)
![boss](screenshots/03-matriarch-boss.jpg)
![codex](screenshots/04-hive-codex.jpg)

MIT license.
