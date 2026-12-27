# My Lucky Card

A poker roguelike: you are a time traveller and a drunk gambler chasing THE BOTTLE across seven worlds, carrying your only friend, Dicky the goldfish, everywhere you go.
Built from the design documents in the parent folder.

## Play

Double-click `index.html`. It runs in any current browser (Chrome, Edge, Safari, Firefox) with
no install and no internet connection. Progress saves automatically in the browser.

Controls: mouse or touch. To throw a pair away, click it once: the pair that will go turns red.
Every saloon has its own colours (`LOOKS` in `js/data.js`: table, background light, the dealer's clothes and their trim) and a named dealer.

Every hand needs a blind: slide in at least 2% of the bar's target before the deal, or more if you dare (won: that many more, lost: gone). The poker hands are a strip along the bottom that fills up to the best hand you can see; click it for the full list.

**Money.** There is one money: a coin is a chip. You buy chips from your pocket before the first deal (5% to 25% of the bottle's price), and the bar is won when your chips can pay for the prize bottle on the top shelf. The bill then takes the price off and the rest goes back in your pocket, with a little extra for spare hands, for staying sober and for beating a boss. Lose, and you lose the chips on the table but keep your pocket (passing out costs half of it). If you are too poor to sit down, the barkeeper lends you enough for one table. The safe in your room keeps money you have won, and nothing can touch it. All the numbers are in `UNIT` and `MONEY` in `js/data.js`.

Every world has its own coins (`COINS`): dollars, cacao beans, credits, florins, pearls, obols and drachmas. Only the name and the sign change.

Order a drink, then click the glass to drink it: until then it costs nothing and has no effect. Once you drink it, the screen takes on a little of its colour. Every world prints its own menu, with its own paper, lettering and currency (`MENUS` in `js/data.js`, `js/menus.js`). Getting drunk has five stages (sober, buzzed, tipsy, drunk, hammered), and each changes what you see and hear.

Click your chips to shuffle them. Each world's boss teaches you one more chip trick, the stores sell one more per world, and every click plays the next trick you know.

At the table, the pictures at the top left are home, map, achievements, music and more (on a phone only "more", with the others inside it).
Every world has its own mouse cursor, which you can change under "Mouse cursors" (title screen, map or pause menu).
`Space`/`Enter` presses the main button, `1` `2` `3` pick a pair,
`Esc` opens the menu.

## The voxel world

The whole game is voxel art with pixel-art cards and its own pixel lettering (`css/pixel-font.css`, built by `tools/build-font.py`).
The first version's drawn table is still there: add `?flat` to the address. Both use the same save. If the frame rate stays low,
the game switches to a lighter mode by itself.

**The main menu** is the player's room (`js/room.js`): there is no list of buttons, every object in it opens its part of the game. The map
starts or continues the journey, the packed suitcase starts a new one, the jukebox opens the settings and the picture of the portal plays the
introduction again (it never touches the saved journey). The traveller is drinking somewhere else each time (`haunts`).
The room also shows everything you have won. Your bottles stand in the cabinet, the seven ladies' portraits hang on the wall,
the decks, rule book and mouse are on the desk beside Dicky's bowl, your clothes are on the
hanger with your boots under it, trophies mark 1, 10, 25 and 47 achievements, and the door leads to the endless night.
A **time portal** glows in the corner behind a sheet that is too small to hide it: click it to step into any world you have reached. After you have won, it leads back into your finished journey.
The **endless night** is locked until you mix The Last Call: one named bottle from every world, each at least 75% full. Click the door for the recipe. The bottles are not used up, and anyone who already played an endless night keeps it.

**Clothes** (`js/wardrobe.js`): hats, jackets, trousers, face and boots. You are The Drunkinator (`HERO` in `js/data.js`) and start in your lucky underpants. Each world's boss gives a hat and a
jacket, and the rest are bought with the money in your pocket and kept forever. They are looks only and never change a rule.
What the stores between bars sell is different: 24 things to wear that each have a **power** (a hat, a bandana, gloves, boots, a rocket pack). You wear up to five, for one journey.

**At the table:** click the menu card to read and order drinks. Pull the slider above Deal to bet: chips move from your pile to the
middle. Click the deck before the deal and the dealer shuffles it, twice per bar. Each world's dealers shuffle in their own way. The third time they point a weapon at you (a revolver in the West, a bow in the Aztec Empire, and so on), the fourth time at Dicky, and then the deck is closed. A pair you are about to throw away turns red. At the river your last
pair turns green: click it to show it.

Every world has one colour (`PALETTES` in `js/data.js`) and its seven saloons are shades of it. A boss's table has a medallion in the middle; beat the boss
and you can change its picture, next to that world's deck. Every drink has its own burp (`BURPS` in `js/audio.js`).
Every world also has its own table (`js/tables.js`): stone and leaves for the Aztecs, for example. The Wild West keeps the classic one.
The wall behind the dealer (`js/backs.js`) changes with the world too: a temple, a laboratory, a castle, the sea floor, a cave, the clouds. The Wild West keeps its wooden cabinet.
Every world has its own dealers (`CAST` in `js/voxels.js`, one for each of the 49 bars) and its own cards. Beating a world's boss lets you
change its deck's colours and pictures; the pixel cards keep their own lettering.

## Features added in the second round

- **Face-down muck.** Discarded pairs lie face-down; remember what you threw away. The Oracle Seven turns them up while you choose one, and Abyssal Rum surfaces them by design.
- **Bottle fill and limited editions.** Each bottle is poured as full as the clear was good (fewer hands used, bigger overshoot of the target). Clearing a bar in one hand pours a gold-ribboned limited edition. A replay can only top a bottle up, never empty it.
- **The maps.** Every world has a real map with its seven bars on it: the Wild West, the Valley of Mexico with its lost lake, the Nevada desert and what is under it, the Borgo Pass and the castle, the Atlantic sea floor, the five rivers of the Underworld (invented), and Mount Olympus. Pick any beaten bar to replay it (for money, and a chance at a fuller bottle) or the next unbeaten one to push on.
- **The time portal.** Click the portal in the room to see the Earth, with the seven ages on a timeline below it, oldest first. Choose one and the Earth turns, backwards into the past and forwards into the future, and lands on that place. Dates and places are in `AGES` in `js/globe.js`.
- **The look.** Cartoon dealers for every bar and boss, who smirk, scowl and gasp as hands go, plus a speech bubble for their lines. Your portrait gets visibly drunker. Chip stacks and a printed logo sit on the felt. Buttons and panels are chunkier.
- **The pairing clock.** From world 2 on you have 10 seconds to arrange your pairs. When it runs out the dealer turns the flop.
- **The Big Bet.** Unlocked after 10 achievements, and always available in the endless night. Before the flop, keep one pair and muck the other four. Proof ×3, a loss costs half your chips, once per bar.
- **Achievements.** 47 achievements, including a straight flush in each of the seven worlds.
- **Hangovers.** A 7-step difficulty ladder. Bringing THE BOTTLE home unlocks the next hangover, and each one stacks a new rule: tougher bosses, less starting money, pricier drinks, fewer hands, pricier shops, a weaker stomach, and finally tougher bars everywhere.
- **Deck customiser.** Turn each court card and ace through that world's pictures with the arrows, for all four suits at once or suit by suit, or use your own picture. Colours, the card back and the boss's table can change too.
- **The traveller** keeps his eyes a secret: shaggy hair hangs over them. The rest is a big nose, stubble and a crooked smile, and drink turns the nose and cheeks red.
- **World decks.** Every world has its own dedicated deck, unlocked by completing that world (beating its boss). It has the world's lettering and colours and its own characters on the Jack, Queen, King and Ace: the Cowboy, the Cowgirl Seven and the Sheriff in the West, Dracula and the Countess in the castle, Zeus and the Muse on Olympus, and so on. Until then the world plays with the classic deck. An unlocked deck can be customized under "Card decks" (title screen, map or pause menu): font, colours, which of that world's pictures goes on each card, or your own uploaded picture. Uploaded pictures are shrunk to card size and stay in this browser's save.
- **The theme song.** One slow, relaxed tune (8 bars) that every world re-arranges in its own style: soft fiddle and guitar in the West, clay flute and log drums in the Aztec Empire, a theremin over humming machines in Area 51 (where the band never plays the shared tune's main theme, only its own), harpsichord and organ in Dracula's castle, marimba and bubbles in Atlantis, bells and a low choir in the Underworld, horns and harp on Olympus. A new world opens with a short tune of its own, then the band alone for a while. Every second round a quiet harmony joins in. Drink changes the band: each drink bends the tune, then sets a new key, speed and mood for that hand, and the drunker you are, the slower and sloppier they play.
- **Dicky.** Your goldfish sits on the table beside your hand, in a different container in every world (a plastic bag in the West, a painted vase in the Aztec Empire, and so on), and his mood follows how drunk you are: calm when you are sober, dancing when you are tipsy, giddy when you are drunk, in tears when you are close to passing out, belly up beyond that. A won or lost hand passes over his face for a moment. He calls himself your financial advisor: he sits by your chips, and after every lost hand or lost bar he has a sarcastic comeback (`DICKY` in `js/data.js`). Every time you drink you toast him (`TOASTS`) and clink your glass on his bowl; water just goes straight down.

For every rule, drink, Seven, dealer, wearable and number in the game, see [GAME_REFERENCE.md](GAME_REFERENCE.md).

## What is in the folder

| Path | What it is |
| --- | --- |
| `index.html`, `css/style.css` | The page, the HUD and the menus |
| `js/poker.js` | Cards and the poker hand evaluator |
| `js/data.js` | All content: worlds, bars, dealers, drinks, clothes with powers (`TRINKETS`), wishes, Sevens, targets |
| `js/engine.js` | The rules of a hand, a bar, the shop and the journey (no graphics) |
| `js/gl.js`, `js/scene.js` | The first version's renderer (`?flat`): table, cards, lighting, particles, drunk effects |
| `js/scene3d.js`, `js/voxels.js`, `js/art-pixel.js` | The voxel table: its renderer, which has the same functions as `scene.js`; its voxel models; its pixel-art cards |
| `js/vendor/three.js` | Three.js 0.188.0 (MIT licence), used by the voxel world. Generated: run `node tools/build-three.js` (needs npm and a connection) to change it |
| `js/map-west.js`, `js/art-maps.js` | The real map of the Wild West, and its roads and labels. `map-west.js` is generated by `tools/build-map.py` from real coastlines and rivers ([Natural Earth](https://www.naturalearthdata.com), public domain) and real heights ([Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)); the drawing is ours |
| `js/map-worlds.js`, `js/globe.js` | The maps of worlds 2 to 7 with the picture of the Earth, and the turning Earth in the portal. `map-worlds.js` is generated by `tools/build-worlds.py` from the same public data |
| `js/art-cards.js`, `js/art-world.js`, `js/art-people.js`, `js/art-dicky.js` | All artwork, drawn in code (there are no image files): cards, rooms, bottles, the cartoon dealers, the player, and Dicky the goldfish in his seven containers |
| `js/deck-art.js` | The seven world decks (card backs and 2–10 faces) from `../Decks/lucky_number_seven_deck_asset_pack`, embedded as SVG strings. Generated: run `node tools/build-decks.js` after changing the pack. Court cards are still drawn in code, on the pack's frame |
| `js/lesson.js` | How to play: two practice hands with stacked cards. Its steps are the list `STEPS`: what Dicky says, what the spotlight shows, which click works. It runs on a copy of the profile, so saves, money and achievements stay as they are, and a bar you were in comes back as it was. `ROOM` in the same file is Dicky's tour of the room: it comes once by itself, and again from Settings |
| `js/room.js`, `js/wardrobe.js` | The player's room, and their clothes |
| `js/tables.js` | The tables of worlds 2 to 7 and every world's weapon |
| `js/backs.js` | What stands behind the dealer in worlds 2 to 7: wall, shelves, pillars, views and the lamp |
| `js/menus.js` | The drawing on each world's drinks menu |
| `css/menu-fonts.css` | The menus' lettering, embedded. Generated by `tools/build-menu-fonts.py`; licences and credits in `css/OFL.txt` |
| `js/cursors.js` | The mouse cursors, one per world, and their options |
| `js/achievements.js` | Which achievements a hand, drink or bar earns |
| `js/audio.js` | Sound effects, music and each bar's own background noise (a crowd of murmuring customers per world, glasses, chairs, footsteps; only inside the bars), synthesized in code (there are no audio files) |
| `js/ui.js`, `js/main.js` | Screens and the game flow |
| `tests/` | Automated tests and the balance simulation |

To change numbers (chip targets, drink prices, `TRINKETS` costs) edit `js/data.js`.

## Tests

Needs Node.js. From this folder:

```sh
node tests/poker.test.js     # hand evaluator
node tests/engine.test.js    # rules, bosses, drinks, Sevens, plus random play through every bar
node tests/screens.mjs       # opens the game in Chrome on three screen sizes, clicks through it, loads old saves; pictures in tests/shots/
node tests/sim.js 200        # a bot plays 200 full journeys and reports how hard each bar is
node tests/sim.js 200 smart 7   # the same on Hangover 7
```

`index.html?gallery` shows the generated cards and rooms; `index.html?gallery&people` shows every dealer in every mood, the player's five drunk states, Dicky in every mood and every container, the felt logos and the bottles.

## Developer access

Open `index.html?dev` (or add `?dev` to the web address). A DEV button appears beside the menu: go straight to any of the 49 bars or deep into the endless night, with money that never runs out, or win the bar you are in. It keeps a save of its own (`mlc.dev.v1`), so the real one is never touched. Drop `?dev` to play normally.

## The dealers get prettier as you drink

`V.dealer(world, bar, cloth, trim, glow)` and `V.figure` in `js/voxels.js` build each dealer for the five drunk stages (0 = double chin and a big gut, 3 and 4 = a beauty). `S.setGlow` in `js/scene3d.js` swaps them. It is only a look: no rule changes, and it wears off with water. The flat first version does not have it.

## Redesigned cards

Every world plays with these. The twelve court cards of a deck are twelve different people. A deck the player has changed keeps its own look (the older pixel cards), and "Reset to the world's deck" brings the new cards back. The people and the aces are drawn by `tools/card_cast.py` (who is on each card) with the parts in `tools/card_kit.py`; the card backs and the first three people of the West are files in `tools/card-art/<world>/`. A painted `king-hearts.png` there is used instead of a drawing. Then run `python3 tools/build-cards.py`, which writes `js/card-sprites.js`. Ranks, suits, pips and frames are drawn by `js/card-face.js`.
