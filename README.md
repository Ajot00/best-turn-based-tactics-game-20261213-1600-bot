# LONGSHADOW — a living painting: tilt the sun, wait, cut with your shadow: 144 unit forms, 96 techniques, 48 missions, 36 foes, 12 bosses

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ajot00/best-turn-based-tactics-game-20261213-1600-bot/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ajot00/best-turn-based-tactics-game-20261213-1600-bot/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A living painting at dusk: brush-stroke tiles, sun rays,
recoiling foes, sparks along a wide shadow blade. The sun is going down on the cliff and the night is walking up it.
Your squad cannot out-club the dark, so Mira does the oldest trick
on the plateau: she waits. Every WAIT lengthens her shadow —
x1, x2, x3. TILT THE SUN turns every shadow on the board at once.
Then one STRIKE cuts every foe standing in the shadow line.

**Mira waited twice: base 6 x shadow x3 = 18 damage.
Night Revenant HP 24 - 18 = 6, Eclipse Acolyte HP 20 - 18 = 2.
The Sundial stands at 18/24. Tomas can strike now for 5 x 2 = 10,
or WAIT for x3 and 15 — but the Gloam Hound moves first.**

## The game

- **144 unit forms** (12 classes x 12 sun-signs), **96 techniques**
  (8 per class), **48 numbered missions in 8 chapters**, **36 foes**
  (12 kinds x Dusk/Night/Eclipse tiers), **12 bosses** ending with
  She Who Tilts the Sky. Every count is generated and counted from
  the arrays in `game/js/data.js` — no headline numbers.
- Grid tactics on a 10x7 sunset plateau: rocks break shadow lines,
  the Sundial must stand, move fields and shadow ranges are drawn,
  turn order rail and exact enemy intent chips (target + damage)
  show before you commit. Exact forecast, no dice: the card is a
  promise and the engine keeps it.
- Campaign map with stars and par, a codex of every class, foe and
  boss, synthesized drum/whoosh/chime sound, mouse and keyboard.

## Run

Open `game/index.html` in a browser. Click a hero, click a blue tile
to move. Keys: Tab next hero, Q/E tilt the sun, W wait (shadow
x1 to x2 to x3), S strike the shadow line, Enter end turn,
C campaign, X codex.

## Screenshots

![cover](screenshots/01-cover-shadow-blade.jpg)
![campaign](screenshots/02-campaign-48-missions.jpg)
![boss](screenshots/03-she-who-tilts-the-sky.jpg)
![codex](screenshots/04-codex-144-forms.jpg)

MIT license.
