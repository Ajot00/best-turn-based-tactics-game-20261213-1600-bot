# TOPPLE — domino tactics: SPLIT x9, then the boss TOPPLES BACK

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ajot00/best-turn-based-tactics-game-20261213-1600-bot/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ajot00/best-turn-based-tactics-game-20261213-1600-bot/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Your army is a line of standing dominoes. Tip the first and the chain
falls domino by domino. Hit a DOUBLE (4|4) and the chain SPLITS: one
branch burns the boss, the other erases a guard and its intent. Then
the boss TOPPLES BACK along your own fallen chain at your King — stand
a hero in the path to BLOCK it, or spend move AP to dodge. The guard
whose intent you erased cannot counter: that is what the split is for.

**MAIN 6 + BRANCH 3 = SPLIT x9: BOSS -24 (HP 52->28) + GUARD -12
INTENT 5->0, THEN BOSS TOPPLES BACK: ROOK BLOCKS -12 (HP 20->8),
KING SAFE**

## The game

- **384 domino forms**: 16 castes x 3 heights x 4 inks x 2 finishes, each with its
  own HP, move range, chain reach and topple art.
- **96 halls** in 8 wings, **480 chain trials**, par turns per hall.
- **96 topple arts** (36 split arts: Fork / Mirror / Echo), **96 double forms** split the chain, **72 foe kinds** (advance / guard / leap),
  **16 bosses** from The First Fall to the Emperor of the Felt.
- Grid tactics: select a domino, move inside its highlighted range,
  enemy intent is shown before you commit, turn order rail on the left.
- Enemy counter-topple: surviving intent falls back along your chain,
  4 dmg per fall until a standing hero blocks it. Numbers reconcile
  everywhere and are derived in code (`chainMath()` from the placed
  chain arrays): main falls 1-6 + branch falls 7-9 = split x9, boss
  6 x 4 = -24 (HP 52 -> 28), guard 3 x 4 = -12 intent 5 -> 0, counter
  3 falls (boss x8 -> Rook x5) x 4 = Rook -12 (HP 20 -> 8), King -0.
  Move AP 3 per turn: moves cost Manhattan AP, Shift-click lays a
  domino for 1 AP and extends the main chain by one fall (+4 boss
  damage). Forecast card shows every number before you commit.

## Run

Open `game/index.html` in a browser. Click a domino, click a highlighted
tile to move (AP-costed), Shift-click an empty tile to lay a domino,
press TOPPLE to drop the chain, END TURN for enemy phase. Keys: T topple,
Space end turn, C campaign (96 halls), F forms (384), B battle forecast.

## Screenshots

![cover](screenshots/01-cover-topple-chain.jpg)
![campaign](screenshots/02-campaign-96-halls.jpg)
![battle](screenshots/03-battle-forecast.jpg)
![forms](screenshots/04-384-forms.jpg)

MIT license.
