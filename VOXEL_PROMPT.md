# Voxel saloon: one playable bar

Read `game/README.md` and `game/GAME_REFERENCE.md` first. Then read `game/js/scene.js` and every use of `S.` in `game/js/main.js` and `game/js/ui.js`.

## Goal

Build a second renderer that shows the game as a voxel 3D saloon with flat pixel-art cards, seen from the player's seat, facing the dealer.

This is a trial of **one bar: World 1, bar 1, Texas Saloon, dealer Old Pete**. It must be fully playable from the first deal to winning or losing the bar. We decide whether to convert the rest of the game after playing it on a phone.

Style: the room, dealer, table, chips and props are built from small cubes. Cards are flat pixel art. The light is warm and moody, and the background is soft. All art is original and made in code. Do not copy any existing game's art.

## How it plugs in

- The game reaches its renderer only through `MLC.Scene`, defined in `js/scene.js`. Write `js/scene3d.js`, which defines the same `MLC.Scene` functions with the same arguments and return values. `main.js` and `ui.js` should then need few changes or none.
- `index.html?voxel` loads the new renderer. Plain `index.html` keeps the current one, unchanged. `ui.js` and `main.js` read `MLC.Scene` once at load, so choose the renderer before those scripts run.
- The renderer draws engine snapshots. It never changes game state and never decides a rule.
- Positions passed to `S.burst`, and returned by `S.slotPos` and `S.drinkPos`, are table coordinates. `main.js` also passes some fixed ones, so keep the current axes and scale or convert inside `scene3d.js`.
- HTML labels follow the scene through `S.pairAnchor`, `S.anchor` and `S.dealerRect`. These must return correct screen positions for the new camera.
- Keep the current recovery when the browser takes the GPU away (`webglcontextlost` and `webglcontextrestored`).

## Do not change

- `js/engine.js`, `js/poker.js`, `js/data.js`: no edits.
- The language and structure: plain JavaScript, no TypeScript, no framework.
- Opening `index.html` by double-clicking must still work offline, with and without `?voxel`.
- All existing tests must pass (`node tests/poker.test.js`, `node tests/engine.test.js`).
- Saves, custom decks and uploaded pictures. The voxel view may ignore custom decks, but must not alter them.

## Tech

- Use Three.js, the only new dependency. Bundle it once into a classic script that sets a global `THREE`, and commit the result as `js/vendor/three.js`. A module import will not work from a double-clicked file. Put the bundling step in `tools/`, and record the version and licence in the README.
- Voxel models are small data arrays in `js/voxels.js`. Merge each model into one mesh, removing hidden faces. Use instancing for chips.
- Pixel cards are drawn on small canvases in `js/art-pixel.js` and shown with nearest-neighbour filtering.

## The scene

- **Camera:** seated, looking slightly down at the table, with a small idle sway.
- **Dealer:** Old Pete as a voxel figure across the table. He blinks, moves a little when idle, and shows the four moods `S.setDealerMood` uses: neutral, smug, mad, shock.
- **Table:** felt with a wooden rail. The community cards lie in the middle and the dealer's cards in front of him. The deck and the face-down muck are visible.
- **Your hand:** 6 cards in 3 pairs, large, at the bottom of the screen. Support everything `S.setInteract` does today: swapping cards between pairs, choosing a pair to discard, targeting a card, locked pairs and hover.
- **Chips:** your stacks grow toward the target, the house has its bank, and the pot slides to the winner (`S.setChips`, `S.potShow`, `S.potTo`).
- **Props:** an oil lamp as the main light, bottles on a back shelf (decoration only), and the drinks you ordered.
- **Dicky:** your goldfish, in his **plastic bag of water** beside your hand. He swims and reacts through `S.dickyReact`. He must not hint at hidden cards.
- **Background:** the saloon wall, blurred once in advance. Do not use real-time depth of field.

Every other bar and world must also run without errors under `?voxel`, using this same saloon and dealer as placeholders. Take the lights, felt and rail colours from `world.pal` in `data.js`.

## Cards

- Normal cards: white face, pixel border, large clear rank and suit. J, Q and K get original western pixel portraits.
- Draw every face key that `A.cardCanvas` in `js/art-cards.js` handles, including the `+L` locked suffix. Examples: suit hidden with red or black shown, rank hidden, both hidden, scrambled suit, face-down.
- Rank, suit and hidden states must be readable at phone size. Never blur, tint or distort cards.

## Drunkenness

- `S.setDrunk` gives a value from 0 to 1. Camera sway and darkening at the screen edges grow with it.
- At high values, add double vision to the background only.
- If the system asks for reduced motion, turn off sway, shake and double vision.

## HUD

Keep the current HTML HUD, its information and its fonts. Change only the CSS needed to fit the new camera, scoped so the current game looks the same.

## Phone layout

Design this first, because it is the hardest part. At 390 x 844 portrait, all of these must be visible without overlapping: 6 readable cards, 5 community cards, the dealer, Dicky, the HUD and the main button. Check 844 x 390 landscape and 1440 x 900 desktop too.

## Performance

- Aim for 60 fps on a recent phone and a mid-range laptop.
- If the frame rate stays low, switch automatically to a low-quality mode: no shadows and a lower resolution.

## Order of work

1. **Plan.** List the files, the `MLC.Scene` functions, the models and the camera settings for each screen size. Point out anything here that conflicts with the code. Then stop and wait for my approval.
2. **Grey-box.** Plain blocks for everything, with real cards and working input. Show me phone and desktop screenshots, then stop and wait for my approval.
3. **Art.** Models, light, cards, Dicky, dealer moods, drunkenness.
4. **Check.** Run the tests. Play the bar to a win and to a loss in a browser. Open one bar in each other world. Confirm there are no console errors, and that plain `index.html` still looks and plays the same.

`MLC.Game.jump(world, bar)` jumps straight to a bar but overwrites the saved run. Only use it in a separate browser profile, never on my real save.

## When you finish

- Add `?voxel` and the new files to `game/README.md`.
- Show 4 screenshots: a normal hand on desktop, the same on a phone, a hand with tequila (2 cards face-down), and a very drunk hand.
- Report the measured frame rate and the device it was measured on. Say plainly what you could not test, such as a real phone.
- Stop there. Do not convert other bars.

## Left out on purpose

- Voxel dealers and rooms for the other 48 bars.
- Pixel versions of the seven world decks and custom decks.
- Dicky as a tell. It gives the player information, so it is a rules change that needs balancing.
- A combo meter, a blackout meter and the Ultimate Gamble. The game already has drunkenness, All In and the Big Bet.
- "The Undertaker" and the "Phase 2" theme. Neither exists in this game.
- A pixel font for the HUD. Decide after seeing the trial.
