# My Lucky Card: complete game reference

Every rule, number and ability in the game as built. The numbers come directly from the code (`js/data.js` and `js/engine.js`), so this document matches what the game actually does.

## Summary

My Lucky Card is a single-player poker roguelike. You play an unnamed time traveller, a broke, drunk gambler chasing THE BOTTLE, the legendary drink of the gods. Your only friend is **Dicky, your pet goldfish**, who you carry with you to every world. You travel through 7 worlds (the Wild West, the Aztec Empire, Area 51, Dracula's castle, Atlantis, the Underworld and Olympus), each with 7 bars. You beat a bar by reaching its chip target within a limited number of hands.

Each hand you are dealt 6 cards in 3 pairs. You throw one pair away at the flop and another at the turn, then show down with the last pair against the dealer, Texas Hold'em style. Your score is **Pot × Proof**. Drinks raise Proof a lot, but they blind, scramble or sabotage your cards and push you toward passing out.

Between bars you spend your winnings on clothes with powers (passive perks) and hand upgrades. Every dealer has a gimmick that twists the rules, and every world has a pressure that gets worse the longer you stay. Each world ends with a boss. Beating a boss wins a Seven of Hearts (an active power) and a wish (a permanent boon). Beating Zeus wins THE BOTTLE. After that there is an endless mode.

Systems added on top of the core game:
- A map for choosing and replaying bars.
- Collectible bottles filled by how well you played, with limited editions.
- A pairing clock.
- The Big Bet ability.
- 47 achievements.
- Hangovers: a 7-step difficulty ladder unlocked by beating the campaign (section 19).

---

## 1. How a hand plays

1. **Order.** Before the deal you may order drinks: up to 2 per hand, 3 with the Hollow Leg wish.
2. **Deal.** You get 6 cards, arranged as 3 pairs. The dealer gets 2 hole cards; some dealers get more (see Dealers).
3. **Arrange.** You may swap cards between your pairs. Locked or frozen cards cannot move. From world 2 on this step is timed by the pairing clock. When the clock runs out, the flop is turned automatically.
   - **Big Bet (optional, if unlocked).** At this step you may instead keep one pair and throw the other two pairs away at once.
4. **Flop.** 3 community cards are dealt. You discard one of your pairs.
5. **Turn.** 1 more community card. You discard another pair.
6. **River.** The 5th community card.
   - **All In (optional).** Before the showdown you may go all in.
7. **Showdown.** Your last pair plus the 5 community cards (best 5 of 7) is compared against the dealer's best hand.

Discarded pairs go to the **muck**. They lie **face-down**, so you have to remember what you threw away. The muck still adds its card values to your Pot.

### Results

| Result | What you get |
| --- | --- |
| Win | Pot × Proof in chips |
| Tie | Half of Pot × Proof (all of it with Tin Star) |
| Loss | Nothing |

- Every hand uses up 1 of the bar's hands. A loss costs 2 hands against Ares and Zeus.
- **Bar won:** your chips reach the target.
- **Bar lost:** you run out of hands ("last call"), or you pass out from a drink.

### Losing a bar

| Mode | Consequence |
| --- | --- |
| Campaign | You lose the chips on the table. Your pocket is safe, unless you passed out: then half of it is gone. You sober up fully. You stay at the same bar and can try it again at once. |
| Endless | The run is over. |

---

## 2. Scoring: Pot × Proof

### Pot (added together)

- **Hand value.** The hand's base value plus its per-level increase × (level − 1).
- **Hole card values.** The chip value of your 2 showdown cards: Ace = 11, J/Q/K = 10, other cards = their number.
- **Muck value.** The chip value of every card you discarded this hand.
- **Raises.** Ares adds +30 per street.
- **Bonuses from what you wear.** See Clothes with powers.

### Proof

Proof starts at 1. Additive bonuses are added first (clothes with powers, wishes). Then everything is multiplied:

- each drink's multiplier
- Rocket Pack ×1.5
- All In ×2
- The Big Bet ×3
- Broke ×0.5

### Hand values

| Hand | Base Pot | + per level |
| --- | --- | --- |
| High Card | 10 | 6 |
| Pair | 25 | 12 |
| Two Pair | 50 | 20 |
| Three of a Kind | 80 | 30 |
| Straight | 110 | 35 |
| Flush | 130 | 40 |
| Full House | 180 | 50 |
| Four of a Kind | 320 | 80 |
| Straight Flush | 500 | 120 |
| Royal Flush | 800 | 200 |

All hands start at level 1. You level them up by buying "tips" in the shop, or with the Card Shark wish (+2 levels to every hand).

---

## 3. Money, drunkenness and passing out

### Money

One money: a coin is a chip. Small things are priced in the world's **small change** (`UNIT` in `data.js`):

| World | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Coin | dollar | cacao bean | credit | florin | pearl | obol | drachma |
| Small change | 10 | 25 | 45 | 60 | 70 | 90 | 120 |

In this document, "units" means that many small changes. For example, 3 units is $30 in the Wild West and 75 cacao beans in the Aztec Empire.

- **Start:** 12 units ($120) in the campaign, 20 units ($200) in endless.
- **Buying chips:** before the first deal you buy at least 5% of the bottle's price, and at most 25% of it in one bar.
- **Winning a bar:** when your chips reach the bottle's price, the price comes off and the rest goes in your pocket, plus:
  - 1 unit per unused hand (2 with Dancing Boots).
  - 8 units if you drank no alcohol in that bar.
  - The boss's purse on a first clear: 8 units of the *next* world's money (Zeus: 4 units). In endless, 8 units.
- **Loan:** if you cannot buy the smallest stack and two units more, the barkeeper fills your pocket to 24 units. The debt is paid back from your next winnings.
- **The safe in the room:** keeps money you have won, outlives the journey, and nothing can touch it. A loan or the starting money cannot be put in. You can take out until your pocket holds 30 units.
- **Broke:** if you can't pay a charge (bar tab, toll, Charon's Toll), your pocket drops to 0 and that hand's Proof is halved.

### Drunkenness

- Every drink adds drunk points. Water removes 3.
- **Drunk limit:** 6, plus 3 for each Iron Stomach wish.
- **Pass-out risk:** after each drink, if you are over the limit, there is a 20% chance per point over that you pass out (100% at 5 or more over). Passing out loses the bar.
- **Sobering up:**
  - −2 after any hand where you drank no alcohol.
  - −1 extra per hand with the Canteen Sling.
  - −3 when you clear a bar.
  - The shop's coffee (2 units) makes you fully sober.
- Your portrait on the HUD looks visibly drunker as the meter rises, and Dicky's mood follows it: calm, dancing, giddy, in tears, belly up.

### Drink rules

- Up to 2 drinks per hand.
- Legendary drinks (tier 4) can be ordered once per bar.
- **Drink price:** in units: water 1, tier 1 3, tier 2 5, tier 3 9, legendary 8. You cannot order a drink that leaves you too poor to buy chips.
  - Doubled at "Dress code" bars.
  - −2 units per Silver Tongue wish, never below 1 unit.
  - Hip Flask makes your first drink in each bar free.

---

## 4. Drinks

Each world has its own menu of 4 drinks, plus a Glass of Water everywhere. Higher tiers give a bigger Proof multiplier but worse side effects.

| Tier | Multiplier | Drunk points | Side effect |
| --- | --- | --- | --- |
| 1 | ×1.5 | +2 | Mild: hides or confuses suits |
| 2 | ×3 | +3 | Medium: hides ranks or messes with a card |
| 3 | ×6 | +4 | Severe: hides several cards or kills a pair |
| 4 (legendary) | ×2 | +3 | Comes with a *helpful* power. Once per bar. |

Exception: Dionysus' Unmixed Wine is ×7 and +5 drunk.

### Everywhere

| Drink | Price | Mult | Drunk | Effect |
| --- | --- | --- | --- | --- |
| Glass of Water | 1 unit | none | −3 | Sobers you up. |

### World 1: The Wild West

| Drink | Tier | Price | Mult | Drunk | Effect |
| --- | --- | --- | --- | --- | --- |
| Beer | 1 | 3 units | ×1.5 | +2 | Suits are hidden; you only see red or black. |
| Bourbon | 2 | 5 units | ×3 | +3 | Ranks are hidden; you only see suits. |
| Flaming Tequila Shot | 3 | 9 units | ×6 | +4 | 2 of your 6 cards are dealt face-down. |
| Snake Oil | 4 | 8 units | ×2–×10 | +3 | Mystery multiplier, revealed at showdown. Odds: ×2 30%, ×3 25%, ×4 18%, ×6 12%, ×8 9%, ×10 6%. |

### World 2: The Aztec Empire

| Drink | Tier | Price | Mult | Drunk | Effect |
| --- | --- | --- | --- | --- | --- |
| Pulque | 1 | 3 units | ×1.5 | +2 | Suits are hidden; colours only. |
| Xocolatl | 2 | 5 units | ×3 | +3 | Your ranks blur the moment the flop lands, so memorise them. |
| Teonanácatl Brew | 3 | 9 units | ×6 | +4 | 2 of your 6 cards are hidden. |
| Blood of Quetzalcoatl | 4 | 8 units | ×2 | +3 | Sacrifice one of your cards and summon a card of any rank you name. |

### World 3: Area 51

| Drink | Tier | Price | Mult | Drunk | Effect |
| --- | --- | --- | --- | --- | --- |
| Rocket Fuel | 1 | 3 units | ×1.5 | +2 | Your suit symbols are scrambled. |
| Little Green Shot | 2 | 5 units | ×3 | +3 | One random card is beamed away until the river. |
| Antimatter Martini | 3 | 9 units | ×6 | +4 | 2 cards are hidden, and one card drifts between your pairs each street. |
| Roswell '47 Reserve | 4 | 8 units | ×2 | +3 | You see the dealer's hand until the turn. |

### World 4: The Count's Castle

| Drink | Tier | Price | Mult | Drunk | Effect |
| --- | --- | --- | --- | --- | --- |
| Țuică | 1 | 3 units | ×1.5 | +2 | Suits are hidden; colours only. |
| Mulled Blood-Wine | 2 | 5 units | ×3 | +3 | One of your cards is an illusion and shows the wrong card. |
| Nosferatu Absinthe | 3 | 9 units | ×6 | +4 | All your cards turn face-down when the flop lands. |
| Vampire's Kiss | 4 | 8 units | ×2 | +3 | Swap your lowest card for the dealer's highest. |

### World 5: Atlantis

| Drink | Tier | Price | Mult | Drunk | Effect |
| --- | --- | --- | --- | --- | --- |
| Kelp Grog | 1 | 3 units | ×1.5 | +2 | The flop's ranks stay blurred until the turn. |
| Siren's Mead | 2 | 5 units | ×3 | +3 | Each street, one card drifts between your pairs. |
| Abyssal Rum | 3 | 9 units | ×6 | +4 | Your whole hand starts face-down; cards are revealed only as you discard them. |
| Poseidon's Trident | 4 | 8 units | ×2 | +3 | Redraw the entire flop once this hand. |

### World 6: The Underworld

| Drink | Tier | Price | Mult | Drunk | Effect |
| --- | --- | --- | --- | --- | --- |
| Pomegranate Wine | 1 | 3 units | ×1.5 | +2 | One of your cards is locked in place. |
| Charon's Toll | 2 | 5 units | ×3 | +3 | Costs 2 units more at the flop, the turn and the river. |
| Styx Shot | 3 | 9 units | ×6 | +4 | At the flop, one of your pairs dies at random. |
| Water of Lethe | 4 | 8 units | ×2 | +3 | The dealer forgets: their gimmick is switched off and they play one card short. |

### World 7: The House of Gods

| Drink | Tier | Price | Mult | Drunk | Effect |
| --- | --- | --- | --- | --- | --- |
| Ambrosia | 1 | 3 units | ×1.5 | +2 | Every card shines gold: no suits, no colours. |
| Nectar of the Gods | 2 | 5 units | ×3 | +3 | You must announce your showdown pair before the flop, and you can't discard it. |
| Dionysus' Unmixed Wine | 3 | 9 units | ×7 | +5 | All 6 cards are hidden and shuffled; you can't rearrange them. |
| Zeus' Own Thunder | 4 | 8 units | ×2 | +3 | Destroys the dealer's best hole card at the showdown. |

---

## 5. The Sevens of Hearts (active powers)

You win one Seven by beating each world's boss. Owned Sevens appear beside the table and are played by clicking them.

- **Uses per bar = the Seven's level.** A Seven reaches level 2 after 4 total uses and level 3 after 10.
- In endless mode, all 7 Sevens are available.

| Seven | Won from | Power | When it can be played | What it does |
| --- | --- | --- | --- | --- |
| The Cowgirl Seven | World 1 boss (the Sheriff) | Take Back | After the turn or the river, once you have thrown a pair away | Take back one discarded pair; a pair from your hand goes to the muck in its place. Not for an announced pair, and not after the Big Bet. |
| The Jade Princess Seven | World 2 boss (High Priest) | Sacrifice | While arranging | Sacrifice one of your cards and draw a card of any rank you name. |
| Agent Stella Seven | World 3 boss (the Visitor) | Abduct | Arrange, flop, turn or river | Removes the dealer's best hole card for this hand. |
| The Countess Seven | World 4 boss (Dracula) | Night Vision | Arrange, flop, turn or river | Cancels every hidden-information effect for one street. |
| The Siren Seven | World 5 boss (the Kraken) | Command the Tide | At the flop | Redraws the entire flop. |
| The Oracle Seven | World 6 boss (Hades) | Cheat Death | At the river | Brings one discarded card back into your showdown pair. Your face-down muck is turned face-up while you choose. |
| The Muse Seven | World 7 boss (Zeus) | Ascend | Arrange, flop, turn or river | Raises one of your cards by one rank for this hand. An Ace stays an Ace. |

---

## 6. Special abilities and bets

| Ability | How you get it | When | Effect | Risk | Limit |
| --- | --- | --- | --- | --- | --- |
| **All In** | Always available | At the showdown, before revealing | Proof ×2 | A loss costs half your chips in this bar | Once per bar; not in the same hand as the Big Bet |
| **The Big Bet** | Unlocked at 10 achievements; always on in endless | While arranging, before the flop | Keep one pair, throw the other four cards away, and go straight to the flop. Proof ×3. | A loss costs half your chips in this bar | Once per bar |

---

## 7. Clothes with powers (passive perks)

- Bought in the shop between bars, worn for the rest of the journey, and drawn on the Drunkinator wherever you see him. They go over his own clothes, which are looks only.
- You can wear 5 at a time, in any mix; the Extra Layer wish adds up to 2 more.
- Costs and amounts of money below are in units (see Money).
- Sell one for half what you paid.
- The ones that say "Grows" get permanently stronger over the run.

| What you wear | Cost | Effect |
| --- | --- | --- |
| Rabbit's Foot Necklace | 6 units | +0.4 Proof on every hand. |
| Four-Leaf Clover Pin | 5 units | Pair and Two Pair hands: +30 Pot. |
| Silk Cravat | 5 units | Showdown pair of the same suit: +50 Pot. |
| Rocket Pack | 8 units | Showdown pair of the same rank: Proof ×1.5. |
| Hip Flask | 6 units | Your first drink in every bar is free. |
| Tin Star | 5 units | Ties pay full chips instead of half. They still don't count as wins. |
| Gold Tooth | 6 units | +2 units every time you win a hand. |
| Mourning Armband | 6 units | Every pair you throw away adds +25 Pot to your next winning hand in this bar. |
| Iron Belly Plate | 9 units | Every drink multiplier is +0.5 stronger. |
| Steady Gloves | 8 units | Drinks that hide cards hide one fewer. |
| Wristwatch | 9 units | +1 hand in every bar. |
| High Roller's Hat | 6 units | Each J, Q or K in your showdown pair: +25 Pot. |
| Ace Sleeve Garter | 7 units | Each Ace in your showdown pair: +0.5 Proof. |
| Notched Belt | 7 units | Grows: +0.1 Proof for good each time you win a hand with a drink in you. |
| Cork Bracelet | 7 units | Grows: +4 Pot for good for every drink you order. |
| Bounty Hunter's Bandana | 6 units | Against bosses: +0.5 Proof, and their purses are 50% bigger. |
| Landlord's Ring | 7 units | When you clear a bar: +1 unit for every 5 units you hold (max +5 units). |
| Mirror Buckle | 10 units | See one of the dealer's hole cards every hand. |
| Second Wind Cape | 11 units | The first hand you lose in each bar doesn't use up a hand. |
| Loaded Dice Earrings | 7 units | Straights and Flushes: +1 Proof. |
| Dancing Boots | 5 units | Unused hands pay 2 units each instead of 1 unit. |
| Canteen Sling | 5 units | Sober up 1 extra point after every hand. |
| Reading Glasses | 12 units | The cheapest drink on the menu has no side effect on you. |
| Lucky Seven Socks | 7 units | Each 7 in your showdown pair: +0.7 Proof. |

---

## 8. Wishes (permanent boons)

After beating each world boss (worlds 1–6), you make a wish: you pick 1 of 3 random boons. Each one lasts the rest of the run.

| Wish | Effect | Limit |
| --- | --- | --- |
| Extra Layer | Wear one more item with a power | Max 2 |
| A Longer Night | +1 hand in every bar | |
| Hollow Leg | +1 drink per hand | Max 1 |
| Iron Stomach | Drunk limit +3 | |
| Silver Tongue | Every drink costs 2 units less | |
| Born Lucky | +0.5 Proof on every hand | |
| Card Shark | Every hand type gains 2 levels | |
| Fat Purse | +30 units of the next world's money right now | |

After Zeus you make a **final wish** that ends the story:

| Final wish | What happens next |
| --- | --- |
| "One more drink." | Leads into endless mode |
| "Take me home." | Back to the title screen |
| "I wish I could remember all of it." | Back to the title screen |

---

## 9. The shop (between bars)

| Item | Price | What it does |
| --- | --- | --- |
| Clothes with powers | See section 7 | 3 random ones you don't already own |
| Tips | 4 + 2 × (current level − 1) units | 2 random hand-level upgrades. Pair and Two Pair come up most often; Royal Flush is rarest. |
| Coffee | 2 units | Makes you fully sober |
| Reroll | 2 units, then +1 unit each time | New clothes and tips |
| Selling | Half of what you paid | Sells one of the things you wear |

Each world names its shop differently (General Store, Market Stall, Black-Market Locker and so on). In endless mode it is "The Back Room".

---

## 10. World pressures

Each world has one pressure that applies at every bar and grows the longer you stay.

| World | Pressure | Effect |
| --- | --- | --- |
| 1 Wild West | Last Call | The hands count down to closing time, with a bell on the last one. Each hand also costs money: 1 unit at bars 1–3, 2 at bars 4–6, 3 at the boss. |
| 2 Aztec Empire | The Setting Sun | Every bar has only 4 hands instead of 5. |
| 3 Area 51 | The Security Sweep | From hand 2, some of your cards are dealt face-down ("classified"): 1 card at hands 2–3, 2 cards from hand 4. |
| 4 Count's Castle | Blood Debt | Every hand you lose costs money: 1 unit, then 2, then 3 and so on. Winning a hand resets the debt to 1. |
| 5 Atlantis | The Shrinking Air Dome | From hand 2 you lose cards each hand: 1 dead card at hand 2, 2 at hand 3, 3 from hand 4 on. |
| 6 Underworld | Charon's Rising Toll | The fee doubles every hand: 1, 2, 4, 8, 16… units |
| 7 House of Gods | THE BOTTLE | Every dealer is a god. At the last table Zeus drinks the prize: every hand you lose costs an extra hand. |

---

## 11. Dealers and their gimmicks

### Regular gimmicks (bars 1–6)

| Gimmick | Effect |
| --- | --- |
| A straight game | No tricks. |
| Rocking table | At the flop, two of your cards trade places between pairs. |
| Frostbite | One of your cards is frozen in place every hand. |
| Raid risk | Each hand, a 20% chance the law takes your drinks (removes their multipliers) before the showdown. |
| Smoke screen | One flop card stays face-down until the turn. |
| Dress code | Drinks cost double. |
| Marked deck | The dealer holds 3 cards and plays the best two. |
| Stingy house | High Card and Pair hands pay half. |
| Dark turn | The turn card stays face-down until the river. |
| Short deck | No 2s, 3s, 4s or 5s in the deck. |
| Sticky fingers | Lose 2 units every time you lose a hand. |
| Watered-down drinks | Every drink multiplier loses half its bonus (×3 becomes ×2). |
| Early closing | One hand fewer than usual. |
| Crosscurrent | At the flop, the lowest community card is swept away and a new one is dealt face-up. |
| Undertow | At the turn, your lowest card is pulled away and replaced from the deck. |
| The Ferryman's Cut | When you win a hand, lose 1 unit for every pair you threw away. |
| Alien Interference | At the turn, one community card is replaced with a face-down card, revealed at the river. |
| Jealousy | Win with a pair and pay 2 units. Two Pair 4 units, Three of a Kind 6 units, Full House or Four of a Kind 8 units. |
| Royal Decree | Each hand a suit is named: your cards of that suit count one rank lower at the showdown. |
| Three Heads | Each hand one suit is guarded: if one of your own cards of that suit plays in your winning five, Proof ×0.5. |

### Every bar

Some bars show the gimmick under a themed name, given in brackets.

**World 1: The Wild West** (Texas, 1870s)

| Bar | Dealer | Gimmick | Bottle won |
| --- | --- | --- | --- |
| 1 Texas Saloon | Old Pete | A straight game | Lone Star Lager |
| 2 New Orleans Riverboat | Captain Beaumont | Rocking table ("The boat rocks") | Bayou Bitters |
| 3 Klondike Gold-Rush Camp | Frostbite Annie | Frostbite | Klondike Hooch |
| 4 Chicago Speakeasy | Fingers Malone | Raid risk | Bathtub Gin |
| 5 Havana Casino | Don Rafael | Smoke screen ("Cigar smoke") | Havana Gold Rum |
| 6 Monte Carlo Grand Salon | Baron Lucien | Dress code | Monaco Brut |
| 7 **BOSS** Las Vegas | Sheriff Cole Iron-Hand | **Iron Hand:** every pair you discard costs you 3 units. | The Sheriff's Reserve |

**World 2: The Aztec Empire** (Tenochtitlan at dusk)

| Bar | Dealer | Gimmick | Bottle won |
| --- | --- | --- | --- |
| 1 Tlaxcala Frontier Cantina | Old Coyotl | A straight game | Frontier Pulque Jar |
| 2 Cholula, City of the Great Pyramid | Ixtli the Pyramid Keeper | Stingy house | Pyramid Honey Wine |
| 3 Xochimilco Canal Gardens | Citlali of the Canoes | Crosscurrent | Floating Garden Cup |
| 4 Texcoco Lakeside Court | Yaotl, the Poet-King's Steward | Marked deck | Lakeside Cacao Gourd |
| 5 Tlatelolco Grand Market | Tochtli the Trader | Dress code ("Market prices") | Market Chili Brew |
| 6 Teotihuacan, City of the Gods | Xoco, Ghost of the Old City | Dark turn | Vessel of the Old Gods |
| 7 **BOSS** Tenochtitlan Great Temple | High Priest Tezcan | **Divine Tax:** at the flop he demands your highest card. Pay 3 units to keep it, or give it up. | The High Priest's Chalice |

**World 3: Area 51** (beneath the Nevada desert)

| Bar | Dealer | Gimmick | Bottle won |
| --- | --- | --- | --- |
| 1 Extraterrestrial Highway Motel Bar | Trucker Earl | A straight game | Motel Mini-Bar Whiskey |
| 2 Checkpoint Canteen | Sergeant Briggs | Sticky fingers ("Confiscation") | Mess-Hall Moonshine |
| 3 Hangar 18 | Dr. Voss | Smoke screen ("Classified flop") | Hangar 18 Coolant |
| 4 The Lab Lounge | Nina, Lab Tech No. 7 | Short deck ("Irradiated deck") | Specimen Jar No. 7 |
| 5 The Cryo Vault | Walt the Thawed Man | Frostbite ("Cryo-lock") | Cryo-Vodka |
| 6 The Saucer Deck | Co-pilot Zzyx | Alien Interference | Saucer Fuel Flask |
| 7 **BOSS** Sub-Level 7 | Oolu the Visitor | **Telepathy:** while you are sober, he reads your mind and redraws his worst card when he is losing. Drinking scrambles him. | Oolu the Visitor's Vial |

**World 4: The Count's Castle** (Transylvania, midnight)

| Bar | Dealer | Gimmick | Bottle won |
| --- | --- | --- | --- |
| 1 The Village Inn | Innkeeper Bogdan | A straight game | Village Plum Brandy |
| 2 Mountain-Pass Tavern | Costin the Coachman | Early closing | Coachman's Flask |
| 3 The Castle Gatehouse | Grigore the Gatekeeper | Dark turn | Gatehouse Red |
| 4 The Servants' Hall | Anton the Butler | Watered-down drinks | Cellar Port |
| 5 The Brides' Parlor | Ilona, Vera and Mirela | Jealousy | Bridal Vintage |
| 6 The Crypt | Radu the Gravedigger | Stingy house | Crypt-Aged Brandy |
| 7 **BOSS** The Count's Great Hall | Count Dracula | **The Drain:** at the flop and the turn he takes your highest card and gives you his lowest. | The Count's Private Stock |

**World 5: Atlantis** (seven fathoms down)

| Bar | Dealer | Gimmick | Bottle won |
| --- | --- | --- | --- |
| 1 Harbor Reef Shanty | Old Barnacle | A straight game | Reef Shanty Rum |
| 2 Kelp-Forest Tavern | Morwen the Kelp Witch | Smoke screen ("Murky water") | Kelp Liqueur |
| 3 The Pearl Market | Nerio the Pearl Merchant | Dress code ("Pearl prices") | Pearl Wine |
| 4 The Shipwreck Den | Drowned Captain Marlow | Undertow | Shipwreck Brandy |
| 5 The Trench Bar | Lumen the Anglerfish | Dark turn ("Lights out") | Trench Black Ale |
| 6 The Palace Antechamber | Thalos the Triton Guard | Royal Decree | Palace Amphora |
| 7 **BOSS** The Throne Dome | The Kraken | **Eight Arms:** holds 4 separate pairs and plays the best one. | The Kraken's Ink |

**World 6: The Underworld** (the far bank of the Styx)

| Bar | Dealer | Gimmick | Bottle won |
| --- | --- | --- | --- |
| 1 The Styx Shore | Elpenor the Shade | A straight game | Shoreline Ash Wine |
| 2 Charon's Ferry | Charon | The Ferryman's Cut | Ferryman's Flask |
| 3 The Gates | Menoetes, Keeper of Cerberus | Three Heads | Three-Headed Stout |
| 4 Asphodel Fields Flophouse | Lethon the Forgotten | Stingy house | Asphodel Mead |
| 5 The Elysium Lounge | Lucky Lou, Dead Legend | Short deck ("Legends' deck") | Elysian Reserve |
| 6 The Tartarus Pit | Vex the Pit Boss | Sticky fingers ("The pit takes its cut") | Tartarus Firewater |
| 7 **BOSS** Hades' Obsidian Den | Hades | **Dead Man's Hand:** at the showdown your remaining pair is swapped for the FIRST pair you discarded. | The Urn of Hades |

**World 7: The House of Gods** (Olympus). Every table here is a boss.

| Bar | Dealer | Gimmick | Bottle won |
| --- | --- | --- | --- |
| 1 Hermes' Table | Hermes | **Sleight of Hand:** at the flop and the turn, one of your cards is swapped with a card from the deck. | Messenger's Cup |
| 2 Dionysus' Feast | Dionysus | **The Eternal Party:** drink multipliers are halved, and drinks hit twice as hard (double drunk points, and hiding/locking effects are doubled). | Chalice of the Vine |
| 3 Aphrodite's Bower | Aphrodite | **Seduction:** one of your cards defects to her hand every round. | Chalice of Roses |
| 4 Ares' War Tent | Ares | **Bloodlust:** every street raises the pot by +30, but a lost hand costs you two hands. | Chalice of Iron |
| 5 Apollo's Sun Court | Apollo | **Foresight:** holds 2 separate pairs and plays the better one. | Chalice of the Sun |
| 6 Athena's Library | Athena | **Strategic Omniscience:** at the turn she names your strongest pair. Pay 3 units to keep both cards, or choose one to give up. | Chalice of the Owl |
| 7 **FINAL BOSS** The Throne of Olympus | Zeus | **King of Olympus:** you get 10 hands. Every hand you lose costs an extra hand. A thunderbolt burns one of your cards at the flop. Each hand he also announces and borrows one of these boss powers at random: Sheriff, High Priest, Visitor, Dracula, Kraken or Hades. | THE BOTTLE |

Dealers are cartoon characters who change expression as the game goes (neutral, smug, angry, shocked, happy) and talk in speech bubbles. Bosses have their own opening lines.

---

## 12. Bar targets, hands, rewards and the pairing clock

| World | Hands per bar | Chip targets = bottle prices (bars 1→7) | Pairing clock |
| --- | --- | --- | --- |
| 1 Wild West | 5 | 150, 180, 210, 240, 270, 300, **400** | none |
| 2 Aztec Empire | 4 | 600, 690, 780, 870, 960, 1050, **1370** | 10s |
| 3 Area 51 | 5 | 1150, 1280, 1400, 1530, 1660, 1780, **2290** | 10s |
| 4 Count's Castle | 5 | 1700, 1890, 2070, 2260, 2450, 2640, **3390** | 10s |
| 5 Atlantis | 5 | 1800, 1940, 2090, 2230, 2380, 2520, **3200** | 10s |
| 6 Underworld | 5 | 2300, 2500, 2690, 2890, 3080, 3280, **4170** | 10s |
| 7 House of Gods | 5 (Zeus: 10) | 3300, 3680, 4060, 4440, 4820, 5200, **5580** | 10s |

Notes:
- **Chips:** you start with none and buy them from your pocket (see Money). They count towards the target.
- **The blind:** no deal without a bet of at least 2% of the target (3 chips in the first saloon). With fewer chips you put in what you have; with none the hand is free.
- Hands per bar are changed by: Wristwatch +1, A Longer Night +1 each, and the Early closing gimmick −1.
- **Pairing clock:** a countdown while you arrange your pairs. When it runs out, your pairs are kept as they are and the flop is turned.

---

## 13. The map and travel

- Every world has a map with its seven bars on it, with tabs to switch between the worlds you have reached. The land is real where the place is real; the Underworld is invented.
- **The time portal** in the room shows the Earth and a timeline: Atlantis 9600 BC, the Underworld 1200 BC, the House of Gods 776 BC, the Aztec Empire 1500, the Wild West 1870s, the Count's Castle 1893, Area 51 1955. Choose an age, then step through. Worlds you have not reached stay locked.
- You can **walk into the next unbeaten bar**, or **replay any bar you've beaten**.
- A replay costs another bottle's price and pays no boss purse. It doesn't move you forward, but it can earn a fuller bottle.
- Losing never moves you back: you stay at the bar you lost.

---

## 14. Bottles (collectibles)

- Every bar you clear gives you its bottle: 49 in all, one per bar, shown on the Bottle Shelf. Its price is the bar's target, and the bill takes it from your chips.
- **Fill level** shows how well you did. It runs from 35% to 100%:

  `fill = 0.35 + 0.45 × speed + 0.20 × overshoot`, rounded to the nearest 5%

  - **speed** = 1 if you cleared it on the first hand, falling to 0 if you used every hand.
  - **overshoot** = how far past the target you finished, capped when you double it.

- A replay keeps whichever fill is higher; it never lowers it.
- **Limited edition:** clearing a bar in a single hand pours a gold-ribboned "LIMITED" version of that bottle.

---

## 15. Achievements (47)

Reaching **10 achievements unlocks the Big Bet**.

| Group | Achievements |
| --- | --- |
| **Hands** | First Blood (win your first hand) · Flushed (win with a Flush) · Full House, Full Glass (win with a Full House) · Four Horsemen (win with Four of a Kind) · Royal Treatment (win with a Royal Flush) · My Lucky Card (win a showdown holding the 7 of Hearts) · Rockets (win with a pair of Aces in your hand) · Thin Air (win with only a High Card) · Trash to Treasure (win with a muck worth 40+) · Four Figures (1,000+ chips in one hand) · Five Figures (10,000+ chips in one hand) |
| **Straight flushes** | One for winning with a Straight Flush in each of the 7 worlds |
| **Drinks** | Bottoms Up (first drink) · Double Fisted (win with two drinks in you) · Top Shelf (drink a legendary) · Blind Drunk (win with all six cards hidden) · Connoisseur (taste every drink on all seven menus) · Still Standing (survive a pass-out risk of 60%+) · Lights Out (pass out) · Designated Driver (clear a bar without drinking) |
| **Bars** | One and Done (clear a bar in one hand) · Last Call Hero (clear a bar on your last hand) · All In (win after going all in) · High Roller (win the Big Bet) · Lady Luck (play a Seven of Hearts) · Fat Stacks (have 1,000 in your pocket at once) · Dressed to Kill (wear as many items with powers as you can) |
| **The road** | Beat each of the 7 world bosses (Sheriff, High Priest, Visitor, Dracula, Kraken, Hades, Zeus) |
| **The shelf** | To the Brim (fill any bottle to 100%) · Limited Edition (first limited bottle) · Private Collection (7 limited bottles) · The Full Shelf (all 49 bottles) · Seven Sevens (all 7 Sevens of Hearts) · Night Owl (reach endless bar 10) · Insomniac (reach endless bar 20) |

---

## 16. Endless mode ("The Endless Night")

- **Locked behind a cocktail, "The Last Call"** (`COCKTAIL` in `data.js`): Havana Gold Rum (1-5), Floating Garden Cup (2-3), Cryo-Vodka (3-5), Gatehouse Red (4-3), Pearl Wine (5-3), Asphodel Mead (6-4) and Chalice of the Sun (7-5), each at least 75% full. Mixing keeps the bottles and opens the night for good. A save that already has an endless night or an endless best stays open.
- The "One more drink" final wish leads to the door, which shows the recipe while it is locked. The time portal in the room lets a winner go back for fuller bottles.
- Starts with 20 units ($200). All 7 Sevens of Hearts and the Big Bet are available from the start.
- Each bar is set in a random world with a random regular gimmick. **Every 5th bar** is a random boss gimmick (any of the 13 bosses, Zeus included).
- **Target for bar n:** 150 × 1.32^(n−1), rounded to the nearest 10. Examples: bar 1 = 150, bar 5 = 460, bar 10 = 1,820, bar 15 = 7,310, bar 20 = 29,310.
- **Pairing clock:** none for bars 1–2, then 10 seconds.
- Losing a bar ends the run. Your best bar reached is saved.

---

## 17. Dicky, your goldfish

Dicky is your pet goldfish and your only friend. You carry him to every world, and he sits on the table beside your hand. He sits beside your chips, because he considers himself your financial advisor. He is an intellectual: well read, dry, and sarcastic. After every lost hand and every lost bar he answers with a learned jab and tough love, often straight back at the dealer's gloat. He never hints at hidden cards. Every time you drink, you raise a funny toast and clink your glass on his container first (water goes straight down, with no toast). His mood follows how drunk you are.

Each world gives him a new container:

| World | Dicky's container |
| --- | --- |
| 1 Wild West | A plastic bag of water, knotted with a red twist |
| 2 Aztec Empire | A fancy painted Aztec vase (terracotta, turquoise and gold, a jade sun). He peeks out of the top. |
| 3 Area 51 | A government specimen jar of glowing green liquid, labelled "SPECIMEN 7, DO NOT OPEN" |
| 4 Count's Castle | A cut-crystal goblet on a silver stem |
| 5 Atlantis | An old brass diving helmet; he swims behind the front porthole |
| 6 Underworld | An iron lantern full of glowing Styx-blue ghost fire |
| 7 House of Gods | A floating orb of water ringed with a golden laurel, resting on a cloud |

He swims around his container and blows bubbles. He reacts to the game:
- **You win a hand:** he jumps for joy.
- **A big win or clearing a bar:** he gasps, then cheers.
- **You lose a hand or a bar:** he sulks and sinks to the bottom.
- **A risky drink or a pass-out:** he looks shocked.
- **You are very drunk:** he looks worried.

He has no effect on the rules yet; he is a companion.

## 18. Story beats

- **Intro:** (nine short pages, one at a time, can be skipped) A legend, about a divine love. They say that if the cards adore you, your heart will always lose; the cards adored our hero. The hero introduces themself: "I am a traveller. A time traveller." It was love that carried them here: not for a face, but for a glass with the last of the evening sun in it. Others cross the centuries by machine; one sip, one wish, and the hero wakes where the night is still young. You are broke, thirsty, and never once on time. You have one friend in the world: Dicky, a goldfish in a plastic bag. Wherever you go, he goes. Somewhere out there is THE BOTTLE.
- **Moving between worlds:** after each boss, a drunken wish carries you (and Dicky) to the next world:
  - Wild West → Aztec Empire: "a drink no living man has ever tasted"
  - → Area 51: "something truly out of this world"
  - → the Count's Castle: "REAL monsters"
  - → Atlantis: "somewhere no monster can ever find me"
  - → the Underworld: "the greatest gamblers who ever lived", who are all dead
  - → Olympus: "drink with the gods themselves"
- **Passing out** in each world has its own funny wake-up line, for example "You wake in a coffin. It was polite of them, honestly."
- **The end:** Zeus slides THE BOTTLE across the table, Dicky blows a bubble, and you make one final wish (see Wishes).

---

## 19. Hangovers (difficulty ladder)

The equivalent of Balatro's stakes. Campaign only; endless mode has its own ramp.

- Bringing THE BOTTLE home on Hangover *k* unlocks Hangover *k*+1. Once any hangover is unlocked, "New journey" lets you pick a level.
- Each hangover keeps every rule of the ones below it. The bar card on the map lists the rules in force.

| Level | Name | Rule added |
| --- | --- | --- |
| 0 | Sober | None: the journey as designed |
| 1 | Pounding Head | Bosses (bar 7 and every boss gimmick) want 25% more chips |
| 2 | Empty Pockets | Start with 6 units ($60) instead of 12 |
| 3 | Dry Bars | Every drink except water costs 1 unit more (applied before the Hip Flask's free drink) |
| 4 | Shaky Hands | One fewer hand at every bar (never below 2) |
| 5 | Price Gouging | Clothes with powers and tips in the shop cost 1 unit more |
| 6 | Weak Stomach | Drunk limit is 2 lower |
| 7 | The Morning After | Every bar wants 25% more chips (stacks with level 1: bosses want about 56% more) |

Targets are rounded to the nearest 10. Balance check (`node tests/sim.js 200 smart <level>`): the bot finishes 196 of 200 campaigns at level 0 in about 72 bar attempts, and 151 of 200 at level 7 in about 95.
