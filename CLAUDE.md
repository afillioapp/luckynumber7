# My Lucky Card

A voxel poker roguelike in plain JavaScript. The game is in `game/`; how it works and which file does what is in `game/README.md`.

## Facts the design documents get wrong
- The game is called **My Lucky Card** ("Lucky Number Seven" is the old name).
- **Dicky is the player's goldfish**, not the gambler. He is sarcastic, and must never hint at hidden cards.
- The player is **The Drunkinator**, a time traveller with his eyes hidden under his hair, who starts in his underpants.

## Rules
- No build step and no server: `game/index.html` must open offline with a double-click. The flat version (`?flat`) must keep working too.
- Never break or change an existing save or a customised deck. The save key is `mlc.save.v1`.
- `MLC.Game.jump()` overwrites the saved journey: use it only in a throwaway browser profile. To try any bar, open `index.html?dev`.
- Do not edit generated files by hand (`js/deck-art.js`, `js/card-sprites.js`, `js/vendor/three.js`, `js/map-west.js`, `js/map-worlds.js`, `css/menu-fonts.css`); run their script in `game/tools/`.
- All art is original. No copied characters, logos or cards.
- Keep existing features, and do not change the rules of play, unless the user approved it.
- All seven decks have the approved card style. Every king, queen and jack is a different person in each suit (`game/tools/card_cast.py`).
- 3D models are cached by name, so every shape passed to `K.model` or `add` needs a name of its own.

## Working
- After any change in `game/`, use the `check-game` skill. Every screen must work on a computer, an upright phone and a sideways phone.
- Commit and push only when the user asks. The repository is public: stage `game` (and these notes) only, never `Brainstorming/`.
- Pushing to `main` puts the game live on Vercel at https://luckynumber7-xi.vercel.app.
