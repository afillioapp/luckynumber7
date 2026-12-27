# My Lucky Card

A poker roguelike: you are a time traveller and a drunk gambler chasing THE BOTTLE across seven worlds, carrying your only friend, Dicky the goldfish, everywhere you go.
Built from the design documents in the parent folder.

## Play

Double-click `index.html`. It runs in any current browser (Chrome, Edge, Safari, Firefox) with
no install and no internet connection. Progress saves automatically in the browser.

Controls: mouse or touch. To throw a pair away, click it once: the pair that will go turns red.
Every saloon has its own colours (`LOOKS` in `js/data.js`: table, background light, the dealer's clothes and their trim) and a named dealer.

Every hand needs a blind: slide in at least 2% of the bar's target before the deal, or more if you dare (won: that many more, lost: gone). The poker hands are a strip along the bottom that fills up to the best hand you can see; click it for the full list.

The bar's prize bottle stands on the top shelf behind the dealer. Win the bar, then click the bottle to buy it with your winnings ($6 in the first world, $24 in the last, `bottlePrice` in `js/data.js`). If you leave it or cannot pay, the bar keeps it and sells it to you from the map. Bosses hand theirs over, and topping up a bottle you own is free.

Order a drink, then click the glass to drink it: until then it costs nothing and has no effect. There are five stages (sober, buzzed, tipsy, drunk, hammered), and each changes what you see and hear.

Click your chips to shuffle them. Each world's boss teaches you one more chip trick, and every click plays the next trick you know.

At the table, the pictures at the top left are home, map, achievements, music and more (on a phone only "more", with the others inside it).
Every world has its own mouse cursor, which you can change under "Mouse cursors" (title screen, map or pause menu).
`Space`/`Enter` presses the main button, `1` `2` `3` pick a pair,
`Esc` opens the menu.

## The voxel world

The whole game is voxel art with pixel-art cards and its own pixel lettering (`css/pixel-font.css`, built by `tools/build-font.py`).
The first version's drawn table is still there: add `?flat` to the address. Both use the same save. If the frame rate stays low,
the game switches to a lighter mode by itself.

**The main menu** is a house cut open from cellar to roof (`LAYOUTS.house` and `shell` in `js/room.js`): the portal and the door to the endless night in the cellar, the bottles, bar, map and cards on the ground floor, the bed, clothes, Sevens and Dicky upstairs. Everything is a button, the plain list stands beside it, and the traveller is drinking in a new place each time (`HAUNTS`).

**Your room** (`js/room.js`) shows everything you have won. Your bottles stand in the cabinet, the seven ladies' portraits hang on the wall, the
world map starts or continues the journey, the decks, rule book and mouse are on the desk beside Dicky's bowl, your clothes are on the
hanger with your boots under it, trophies mark 1, 10, 25 and 47 achievements, and the door leads to the endless night.
A **time portal** glows in the corner behind a sheet that is too small to hide it: click it to step into any world you have reached. After you have won, it leads back into your finished journey.
The **endless night** is locked until you mix The Last Call: one named bottle from every world, each at least 75% full. Click the door for the recipe. The bottles are not used up, and anyone who already played an endless night keeps it.

The main menu can play the introduction again ("Introduction"); it never touches the saved journey.

**Clothes** (`js/wardrobe.js`): hats, jackets, trousers, face and boots. You are The Drunkinator (`HERO` in `js/data.js`) and start in your lucky underpants. Each world's boss gives a hat and a
jacket, and the rest are bought with the journey's cash and kept forever. They are looks only and never change a rule.

**At the table:** click the menu card to read and order drinks. Pull the slider above Deal to bet: chips move from your pile to the
middle. Click the deck before the deal and the dealer shuffles it, twice per bar. The third time they pull a gun on you, the fourth time on Dicky, and then the deck is closed. A pair you are about to throw away turns red. At the river your last
pair turns green: click it to show it.

Every world has one colour (`PALETTES` in `js/data.js`) and its seven saloons are shades of it. A boss's table has a medallion in the middle; beat the boss
and you can change its picture, next to that world's deck. Every drink has its own burp (`BURPS` in `js/audio.js`).
Every world has its own dealers (`CAST` in `js/voxels.js`, one for each of the 49 bars) and its own cards. Beating a world's boss lets you
change its deck's colours and pictures; the pixel cards keep their own lettering.

## Features added in the second round

- **Face-down muck.** Discarded pairs lie face-down; remember what you threw away. The Oracle Seven turns them up while you choose one, and Abyssal Rum surfaces them by design.
- **Bottle fill and limited editions.** Each bottle is poured as full as the clear was good (fewer hands used, bigger overshoot of the target). Clearing a bar in one hand pours a gold-ribboned limited edition. A replay can only top a bottle up, never empty it.
- **The map.** An illustrated road through each world's seven stops, with world tabs for every world reached. Pick any beaten bar to replay it (half cash, a chance at a fuller bottle) or the next unbeaten one to push on.
- **The look.** Cartoon dealers for every bar and boss, who smirk, scowl and gasp as hands go, plus a speech bubble for their lines. Your portrait gets visibly drunker. Chip stacks and a printed logo sit on the felt. Buttons and panels are chunkier.
- **The pairing clock.** From world 2 on you have a limited time to arrange your pairs: 45 seconds, falling to 20 on Olympus, a little less at bosses. When it runs out the dealer turns the flop.
- **The Big Bet.** Unlocked after 10 achievements, and always available in the endless night. Before the flop, keep one pair and muck the other four. Proof ×3, a loss costs half your chips, once per bar.
- **Achievements.** 47 achievements, including a straight flush in each of the seven worlds.
- **Hangovers.** A 7-step difficulty ladder. Bringing THE BOTTLE home unlocks the next hangover, and each one stacks a new rule: tougher bosses, less starting cash, pricier drinks, fewer hands, pricier shops, a weaker stomach, and finally tougher bars everywhere.
- **Deck customiser.** Turn each court card and ace through that world's pictures with the arrows, for all four suits at once or suit by suit, or use your own picture. Colours, the card back and the boss's table can change too.
- **The traveller** keeps his eyes a secret: shaggy hair hangs over them. The rest is a big nose, stubble and a crooked smile, and drink turns the nose and cheeks red.
- **World decks.** Every world has its own dedicated deck, unlocked by completing that world (beating its boss). It has the world's lettering and colours and its own characters on the Jack, Queen, King and Ace: the Cowboy, the Cowgirl Seven and the Sheriff in the West, Dracula and the Countess in the castle, Zeus and the Muse on Olympus, and so on. Until then the world plays with the classic deck. An unlocked deck can be customized under "Card decks" (title screen, map or pause menu): font, colours, which of that world's pictures goes on each card, or your own uploaded picture. Uploaded pictures are shrunk to card size and stay in this browser's save.
- **The theme song.** One slow, relaxed tune (8 bars) that every world re-arranges in its own style: soft fiddle and guitar in the West, clay flute and log drums in the Aztec Empire, a theremin in Area 51, harpsichord and organ in Dracula's castle, marimba and bubbles in Atlantis, bells and a low choir in the Underworld, horns and harp on Olympus. Then comes a short tune of the world's own, then the band alone for a while. Every second round a quiet harmony joins in. Drink changes the band: each drink bends the tune, then sets a new key, speed and mood for that hand, and the drunker you are, the slower and sloppier they play.
- **Dicky.** Your goldfish sits on the table beside your hand, in a different container in every world (a plastic bag in the West, a painted vase in the Aztec Empire, and so on), and his mood follows how drunk you are: calm when you are sober, dancing when you are tipsy, giddy when you are drunk, in tears when you are close to passing out, belly up beyond that. A won or lost hand passes over his face for a moment. He calls himself your financial advisor: he sits by your chips, and after every lost hand or lost bar he has a sarcastic comeback (`DICKY` in `js/data.js`). Every time you drink you toast him (`TOASTS`) and clink your glass on his bowl; water just goes straight down.

For every rule, drink, Seven, dealer, trinket and number in the game, see [GAME_REFERENCE.md](GAME_REFERENCE.md).

## What is in the folder

| Path | What it is |
| --- | --- |
| `index.html`, `css/style.css` | The page, the HUD and the menus |
| `js/poker.js` | Cards and the poker hand evaluator |
| `js/data.js` | All content: worlds, bars, dealers, drinks, trinkets, wishes, Sevens, targets |
| `js/engine.js` | The rules of a hand, a bar, the shop and the journey (no graphics) |
| `js/gl.js`, `js/scene.js` | The first version's renderer (`?flat`): table, cards, lighting, particles, drunk effects |
| `js/scene3d.js`, `js/voxels.js`, `js/art-pixel.js` | The voxel table: its renderer, which has the same functions as `scene.js`; its voxel models; its pixel-art cards |
| `js/vendor/three.js` | Three.js 0.188.0 (MIT licence), used by the voxel world. Generated: run `node tools/build-three.js` (needs npm and a connection) to change it |
| `js/map-west.js`, `js/art-maps.js` | The real map of the Wild West, and its roads and labels. `map-west.js` is generated by `tools/build-map.py` from real coastlines and rivers ([Natural Earth](https://www.naturalearthdata.com), public domain) and real heights ([Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)); the drawing is ours |
| `js/art-cards.js`, `js/art-world.js`, `js/art-people.js`, `js/art-dicky.js` | All artwork, drawn in code (there are no image files): cards, rooms, bottles, the cartoon dealers, the player, and Dicky the goldfish in his seven containers |
| `js/deck-art.js` | The seven world decks (card backs and 2–10 faces) from `../Decks/lucky_number_seven_deck_asset_pack`, embedded as SVG strings. Generated: run `node tools/build-decks.js` after changing the pack. Court cards are still drawn in code, on the pack's frame |
| `js/room.js`, `js/wardrobe.js` | The player's room, and their clothes |
| `js/cursors.js` | The mouse cursors, one per world, and their options |
| `js/achievements.js` | Which achievements a hand, drink or bar earns |
| `js/audio.js` | Sound effects, music and each bar's own background noise (a crowd of murmuring customers per world, glasses, chairs, footsteps; only inside the bars), synthesized in code (there are no audio files) |
| `js/ui.js`, `js/main.js` | Screens and the game flow |
| `tests/` | Automated tests and the balance simulation |

To change numbers (chip targets, drink prices, trinket costs) edit `js/data.js`.

## Tests

Needs Node.js. From this folder:

```sh
node tests/poker.test.js     # hand evaluator
node tests/engine.test.js    # rules, bosses, drinks, Sevens, plus random play through every bar
node tests/sim.js 200        # a bot plays 200 full journeys and reports how hard each bar is
node tests/sim.js 200 smart 7   # the same on Hangover 7
```

`index.html?gallery` shows the generated cards and rooms; `index.html?gallery&people` shows every dealer in every mood, the player's five drunk states, Dicky in every mood and every container, the felt logos and the bottles.

## Developer access

Open `index.html?dev` (or add `?dev` to the web address). A DEV button appears beside the menu: go straight to any of the 49 bars or deep into the endless night, with money that never runs out, or win the bar you are in. It keeps a save of its own (`mlc.dev.v1`), so the real one is never touched. Drop `?dev` to play normally.

## The dealers get prettier as you drink

`V.dealer(world, bar, cloth, trim, glow)` and `V.figure` in `js/voxels.js` build each dealer for the five drunk stages (0 = double chin and a big gut, 3 and 4 = a beauty). `S.setGlow` in `js/scene3d.js` swaps them. It is only a look: no rule changes, and it wears off with water. The flat first version does not have it.

## Redesigned cards (the Wild West so far)

The Wild West plays with these; the other six worlds keep the older pixel cards. A West deck the player has changed keeps its own look, and "Reset to the world's deck" brings the new cards back. The pictures are in `tools/card-art/<world>/`, one file each; put a painted `king.png` (or `king-hearts.png`) beside `king.svg` and it is used instead. Then run `python3 tools/build-cards.py`, which writes `js/card-sprites.js`. Ranks, suits, pips and frames are drawn by `js/card-face.js`.
