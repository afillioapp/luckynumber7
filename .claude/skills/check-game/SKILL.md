---
name: check-game
description: Use when anything in game/ changed (screens, room, table, cards, rules, prices, saves), before saying a change works and before every push, or when the user asks to check, test or verify the game.
---

# Check the game

Run from `game/`, the last one alongside the first two:

```sh
node tests/poker.test.js
node tests/engine.test.js
node tests/screens.mjs after      # about 75 seconds, needs Google Chrome
```

`screens.mjs` uses throwaway browser profiles on desktop, upright phone and sideways phone. It clicks every object in the room, opens every
screen, plays to the flop, visits all 49 bars through `?dev`, loads the saves in `tests/old-saves.json`, and opens `?flat`.

1. **Look at the pictures** in `tests/shots/after/` for every screen you changed, on all three sizes. A pass means nothing is broken or
   covered; it does not mean it looks right. Check overlapping signs, text cut off, and things hidden behind the menu.
2. To compare a visual change, run `node tests/screens.mjs before` first, while the old code is still in place.
3. **New screen, room object or button?** Add it to `tests/screens.mjs` in the same change (the room check counts the objects).
4. **What is saved changed?** Do not edit the saves already in `old-saves.json`: they stand for real players. Make the game read them, and
   add one written by the version before your change.
5. **Prices, targets, drinks or powers changed?** Run `node tests/sim.js 200` before and after, and report both.

Report what failed with its output, and what you did not check.
