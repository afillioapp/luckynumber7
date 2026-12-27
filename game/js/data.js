/* My Lucky Card — game content: worlds, bars, dealers, drinks, trinkets, wishes, Sevens.
   Everything here comes from the design documents; numbers marked "tuned" were
   balanced by simulation (tests/sim.js). */
(function (root) {
  'use strict';

  /* Pot value of each poker hand at level 1, and what one level adds. */
  var HANDS = [
    { name: 'High Card', base: 10, inc: 6 },
    { name: 'Pair', base: 25, inc: 12 },
    { name: 'Two Pair', base: 50, inc: 20 },
    { name: 'Three of a Kind', base: 80, inc: 30 },
    { name: 'Straight', base: 110, inc: 35 },
    { name: 'Flush', base: 130, inc: 40 },
    { name: 'Full House', base: 180, inc: 50 },
    { name: 'Four of a Kind', base: 320, inc: 80 },
    { name: 'Straight Flush', base: 500, inc: 120 },
    { name: 'Royal Flush', base: 800, inc: 200 }
  ];

  /* Dealer gimmicks. Regular ones are small twists; boss ones attack a pillar of your game. */
  var GIMMICKS = {
    none: { name: 'A straight game', text: 'No tricks. Just cards.' },
    rock: { name: 'Rocking table', text: 'At the flop, two of your cards trade places between pairs.' },
    cold: { name: 'Frostbite', text: 'One of your cards is frozen in place every hand.' },
    raid: { name: 'Raid risk', text: 'Each hand, 1 chance in 5 the law seizes your drinks before the showdown.' },
    smoke: { name: 'Smoke screen', text: 'One flop card stays face-down until the turn.' },
    pricey: { name: 'Dress code', text: 'Drinks cost double here.' },
    three: { name: 'Marked deck', text: 'The dealer holds 3 cards and plays the best two.' },
    stingy: { name: 'Stingy house', text: 'High Card and Pair hands pay half.' },
    darkturn: { name: 'Dark turn', text: 'The turn card is dealt face-down until the river.' },
    stripped: { name: 'Short deck', text: 'No 2s, 3s, 4s or 5s in the deck.' },
    thief: { name: 'Sticky fingers', text: 'Lose {2} every time you lose a hand.' },
    watered: { name: 'Watered-down drinks', text: 'Every drink multiplier loses half its bonus.' },
    short: { name: 'Early closing', text: 'One hand fewer than usual.' },
    current: { name: 'Crosscurrent', text: 'At the flop, the lowest community card is swept away and a new one is dealt face-up.' },
    undertow: { name: 'Undertow', text: 'At the turn, the lowest of your cards is pulled away and replaced from the deck.' },
    ferry: { name: "The Ferryman's Cut", text: 'When you win a hand, Charon takes {1} for every pair you threw away.' },
    interference: { name: 'Alien Interference', text: 'At the turn, one community card is replaced with a face-down card, revealed at the river.' },
    jealousy: { name: 'Jealousy', text: 'Win with a pair and the brides take {2}. Two Pair: {4}. Three of a Kind: {6}. Full House or Four of a Kind: {8}.' },
    decree: { name: 'Royal Decree', text: 'Each hand the Triton names a suit: your cards of that suit count one rank lower at the showdown.' },
    cerberus: { name: 'Three Heads', text: 'Each hand one suit is guarded: win using one of your own cards of that suit and the hand pays half.' },

    sheriff: { boss: true, name: 'Iron Hand', text: 'Every pair you discard costs you {3}.' },
    priest: { boss: true, name: 'Divine Tax', text: 'At the flop he demands your highest card. Pay {3} to keep it, or give it up.' },
    visitor: { boss: true, name: 'Telepathy', text: 'While you are sober he reads your mind and redraws his worst card when he is losing. Drinking scrambles him.' },
    dracula: { boss: true, name: 'The Drain', text: 'At the flop and the turn he takes your highest card and hands you his lowest.' },
    kraken: { boss: true, name: 'Eight Arms', text: 'It holds 4 pairs and plays the best one.' },
    hades: { boss: true, name: "Dead Man's Hand", text: 'At showdown your surviving pair is swapped for the FIRST pair you discarded.' },
    hermes: { boss: true, name: 'Sleight of Hand', text: 'At the flop and the turn, one of your cards is swapped with the deck.' },
    dionysus: { boss: true, name: 'The Eternal Party', text: 'Drink multipliers are halved, and drinks hit twice as hard.' },
    aphrodite: { boss: true, name: 'Seduction', text: 'One of your cards defects to her hand every round.' },
    ares: { boss: true, name: 'Bloodlust', text: 'Every street raises the pot by 30, but a lost hand costs you two.' },
    apollo: { boss: true, name: 'Foresight', text: 'He holds 2 pairs and, knowing the river, plays the better one.' },
    athena: { boss: true, name: 'Strategic Omniscience', text: 'At the turn she names your strongest pair and demands one of its cards. Pay {3} to keep both, or choose one to give up.' },
    zeus: { boss: true, name: 'King of Olympus', text: 'He drinks THE BOTTLE: every hand you lose costs an extra hand. A thunderbolt burns one of your cards at the flop. Before each hand he announces which other boss’s power he borrows.' }
  };
  var ZEUS_BORROWS = ['sheriff', 'priest', 'visitor', 'dracula', 'kraken', 'hades'];

  /* Drinks. fx keys are read by the engine. Tier 4 = legendary (one serving per bar). */
  var DRINKS = {
    water: { tier: 0, name: 'Glass of Water', mult: 1, drunk: -3, text: 'No multiplier. Sobers you up.', icon: { shape: 'glass', color: '#bfe6ff' } },

    beer: { tier: 1, name: 'Beer', mult: 1.5, drunk: 2, fx: { noSuit: true }, text: 'Suits hidden: you only see red or black.', icon: { shape: 'mug', color: '#e2a52c' } },
    bourbon: { tier: 2, name: 'Bourbon', mult: 3, drunk: 3, fx: { noRank: true }, text: 'Ranks hidden: you only see suits.', icon: { shape: 'tumbler', color: '#b5651d' } },
    tequila: { tier: 3, name: 'Flaming Tequila Shot', mult: 6, drunk: 4, fx: { hide: 2 }, text: '2 of your 6 cards are dealt face-down.', icon: { shape: 'shot', color: '#f3d36b', flame: true } },
    snakeoil: { tier: 4, name: 'Snake Oil', mult: 2, drunk: 3, fx: { randomMult: true }, text: 'Mystery tonic: multiplier is anywhere from ×2 to ×10, revealed at showdown.', icon: { shape: 'tonic', color: '#7fd66b' } },

    pulque: { tier: 1, name: 'Pulque', mult: 1.5, drunk: 2, fx: { noSuit: true }, text: 'Obsidian haze: suits hidden, colors only.', icon: { shape: 'bowl', color: '#efe9d2' } },
    xocolatl: { tier: 2, name: 'Xocolatl', mult: 3, drunk: 3, fx: { noRankFromFlop: true }, text: 'Racing heart: your ranks blur the moment the flop lands. Memorize them.', icon: { shape: 'cup', color: '#6b3a21' } },
    teonanacatl: { tier: 3, name: 'Teonanácatl Brew', mult: 6, drunk: 4, fx: { hide: 2 }, text: 'The Smoking Mirror: 2 of your 6 cards are hidden.', icon: { shape: 'gourd', color: '#8e5bd1' } },
    quetzal: { tier: 4, name: 'Blood of Quetzalcoatl', mult: 2, drunk: 3, fx: { summon: true }, text: 'Sacrifice one of your cards and summon any rank you name.', icon: { shape: 'chalice', color: '#d4343f' } },

    rocketfuel: { tier: 1, name: 'Rocket Fuel', mult: 1.5, drunk: 2, fx: { scramble: true }, text: 'Static: your suit symbols scramble.', icon: { shape: 'flask', color: '#9fe7ff' } },
    greenshot: { tier: 2, name: 'Little Green Shot', mult: 3, drunk: 3, fx: { abduct: 1 }, text: 'Abduction: one random card is beamed away until the river.', icon: { shape: 'shot', color: '#5dff7a' } },
    antimatter: { tier: 3, name: 'Antimatter Martini', mult: 6, drunk: 4, fx: { hide: 2, drift: true }, text: 'Zero gravity: 2 cards hidden, and your cards drift between pairs each street.', icon: { shape: 'martini', color: '#c08bff' } },
    roswell: { tier: 4, name: "Roswell '47 Reserve", mult: 2, drunk: 3, fx: { telepathy: true }, text: "Telepathy: see the dealer's hand until the turn.", icon: { shape: 'jar', color: '#b6ffd0' } },

    tuica: { tier: 1, name: 'Țuică', mult: 1.5, drunk: 2, fx: { noSuit: true }, text: 'Carpathian fog: suits hidden, colors only.', icon: { shape: 'bottle', color: '#e9dcae' } },
    bloodwine: { tier: 2, name: 'Mulled Blood-Wine', mult: 3, drunk: 3, fx: { illusion: 1 }, text: "Hypnosis: one of your cards is the Count's illusion and shows a lie.", icon: { shape: 'goblet', color: '#8d1127' } },
    absinthe: { tier: 3, name: 'Nosferatu Absinthe', mult: 6, drunk: 4, fx: { hideFromFlop: true }, text: 'No reflection: all your cards turn face-down when the flop lands.', icon: { shape: 'coupe', color: '#8ee07a' } },
    kiss: { tier: 4, name: "Vampire's Kiss", mult: 2, drunk: 3, fx: { stealHigh: true }, text: "Drain: swap your lowest card for the dealer's highest.", icon: { shape: 'goblet', color: '#ff2f55' } },

    grog: { tier: 1, name: 'Kelp Grog', mult: 1.5, drunk: 2, fx: { flopBlur: true }, text: 'Salt spray: the flop ranks stay blurred until the turn.', icon: { shape: 'mug', color: '#5fb58f' } },
    mead: { tier: 2, name: "Siren's Mead", mult: 3, drunk: 3, fx: { drift: true }, text: 'The song: each street, one card drifts between your pairs.', icon: { shape: 'horn', color: '#f2c95c' } },
    rum: { tier: 3, name: 'Abyssal Rum', mult: 6, drunk: 4, fx: { hide: 6, revealOnDiscard: true }, text: 'The pressure: your whole hand starts hidden and surfaces only as you discard it.', icon: { shape: 'bottle', color: '#143a5e' } },
    trident: { tier: 4, name: "Poseidon's Trident", mult: 2, drunk: 3, fx: { redrawFlop: true }, text: 'Tidal command: redraw the entire flop once this hand.', icon: { shape: 'chalice', color: '#43d6e8' } },

    pomegranate: { tier: 1, name: 'Pomegranate Wine', mult: 1.5, drunk: 2, fx: { lock: 1 }, text: 'Six seeds: one of your cards is locked in place.', icon: { shape: 'goblet', color: '#b0123a' } },
    toll: { tier: 2, name: "Charon's Toll", mult: 3, drunk: 3, fx: { streetCost: 2 }, text: 'Pay silver: costs {2} more at the flop, the turn and the river.', icon: { shape: 'tumbler', color: '#b9c0c9' } },
    styx: { tier: 3, name: 'Styx Shot', mult: 6, drunk: 4, fx: { randomKill: true }, text: 'Touch of death: at the flop, one of your pairs dies at random.', icon: { shape: 'shot', color: '#3fe0c5' } },
    lethe: { tier: 4, name: 'Water of Lethe', mult: 2, drunk: 3, fx: { forget: true }, text: 'The dealer forgets: gimmick off, and he plays one card short.', icon: { shape: 'urn', color: '#9fb4ff' } },

    ambrosia: { tier: 1, name: 'Ambrosia', mult: 1.5, drunk: 2, fx: { gold: true }, text: 'Divine glow: every card shines gold. No suits, no colors.', icon: { shape: 'bowl', color: '#ffd76a' } },
    nectar: { tier: 2, name: 'Nectar of the Gods', mult: 3, drunk: 3, fx: { lockPair: true }, text: 'Hubris: you must announce your showdown pair before the flop.', icon: { shape: 'chalice', color: '#ffb347' } },
    unmixed: { tier: 3, name: "Dionysus' Unmixed Wine", mult: 7, drunk: 5, fx: { hide: 6, shuffle: true }, text: 'Divine madness: all 6 cards hidden and shuffled.', icon: { shape: 'amphora', color: '#7b1fa2' } },
    thunder: { tier: 4, name: "Zeus' Own Thunder", mult: 2, drunk: 3, fx: { smite: true }, text: "Smite: destroy the dealer's best hole card at showdown.", icon: { shape: 'chalice', color: '#fff3a6', bolt: true } }
  };
  var DRINK_BASE_COST = [1, 3, 5, 9, 8];
  var SNAKE_OIL_TABLE = [[2, 30], [3, 25], [4, 18], [6, 12], [8, 9], [10, 6]];

  /* Wearables with a power: 5 at a time, for one journey. (The code and the saves still call them trinkets.) How they look is in wardrobe.js. */
  var TRINKETS = {
    rabbit: { name: "Rabbit's Foot Necklace", icon: '📿', cost: 6, text: '+0.4 Proof on every hand you win.' },
    clover: { name: 'Four-Leaf Clover Pin', icon: '🍀', cost: 5, text: 'Pair and Two Pair hands gain +30 Pot.' },
    cravat: { name: 'Silk Cravat', icon: '🧣', cost: 5, text: 'Win with a suited pair: +50 Pot.' },
    rockets: { name: 'Rocket Pack', icon: '🚀', cost: 8, text: 'Win with a pocket pair: ×1.5 Proof.' },
    flask: { name: 'Hip Flask', icon: '🍶', cost: 6, text: 'Your first drink in every bar is free.' },
    star: { name: 'Tin Star', icon: '⭐', cost: 5, text: 'Ties pay full chips instead of half (they still are not wins).' },
    tooth: { name: 'Gold Tooth', icon: '🦷', cost: 6, text: '+{2} every time you win a hand.' },
    coin: { name: 'Mourning Armband', icon: '🖤', cost: 6, text: 'Every pair you throw away adds +25 Pot to your next winning hand.' },
    liver: { name: 'Iron Belly Plate', icon: '🛡️', cost: 9, text: 'Every drink multiplier is +0.5× stronger.' },
    hands: { name: 'Steady Gloves', icon: '🧤', cost: 8, text: 'Drinks that hide cards hide one fewer.' },
    watch: { name: 'Wristwatch', icon: '⌚', cost: 9, text: '+1 hand in every bar.' },
    hat: { name: "High Roller's Hat", icon: '🎩', cost: 6, text: 'Each Jack, Queen or King in your showdown pair: +25 Pot.' },
    ace: { name: 'Ace Sleeve Garter', icon: '🃏', cost: 7, text: 'Each Ace in your showdown pair: +0.5 Proof.' },
    ledger: { name: 'Notched Belt', icon: '🪢', cost: 7, text: 'Grows: +0.1 Proof forever each time you win a hand with a drink in you.', scaling: true },
    still: { name: 'Cork Bracelet', icon: '🪵', cost: 7, text: 'Grows: +4 Pot forever for every drink you order.', scaling: true },
    poster: { name: "Bounty Hunter's Bandana", icon: '🤠', cost: 6, text: 'Against bosses: +0.5 Proof, and their purses are 50% fatter.' },
    deed: { name: "Landlord's Ring", icon: '💍', cost: 7, text: 'When you clear a bar: +{1} for every {5} in your pocket (up to {5}).' },
    mirror: { name: 'Mirror Buckle', icon: '🪞', cost: 10, text: "See one of the dealer's hole cards every hand." },
    wind: { name: 'Second Wind Cape', icon: '🌬️', cost: 11, text: 'The first hand you lose in each bar does not use up a hand.' },
    dice: { name: 'Loaded Dice Earrings', icon: '🎲', cost: 7, text: 'Straights and Flushes: +1 Proof.' },
    boots: { name: 'Dancing Boots', icon: '👢', cost: 5, text: 'Unused hands pay {2} each instead of {1}.' },
    canteen: { name: 'Canteen Sling', icon: '💧', cost: 5, text: 'Sober up 1 extra point after every hand.' },
    glasses: { name: 'Reading Glasses', icon: '👓', cost: 12, text: 'The cheapest drink on the menu has no side effect on you.' },
    sevens: { name: 'Lucky Seven Socks', icon: '🧦', cost: 7, text: 'Each 7 in your showdown pair: +0.7 Proof.' }
  };
  var POCKETS = 5;

  /* Wishes: after each world boss you make a wish and keep one boon. */
  var BOONS = {
    pockets: { name: 'Extra Layer', icon: '🧥', text: 'Wear one more item with a power.' },
    night: { name: 'A Longer Night', icon: '🌙', text: '+1 hand in every bar.' },
    leg: { name: 'Hollow Leg', icon: '🦵', text: '+1 drink per hand.' },
    stomach: { name: 'Iron Stomach', icon: '🛡️', text: 'You can hold 3 more points of drunk before risking a pass-out.' },
    tongue: { name: 'Silver Tongue', icon: '🗣️', text: 'Every drink costs {2} less.' },
    lucky: { name: 'Born Lucky', icon: '✨', text: '+0.5 Proof on every hand you win.' },
    shark: { name: 'Card Shark', icon: '🦈', text: 'Every hand type gains 2 levels.' },
    purse: { name: 'Fat Purse', icon: '💰', text: '+{30} right now.' }
  };

  /* The Sevens of Hearts: one per world, won from its boss. Uses per bar = level. */
  var SEVENS = {
    cowgirl: { world: 1, name: 'The Cowgirl Seven', power: 'Take Back', when: ['turn', 'river'], text: 'Take back one pair you threw away. A pair from your hand goes to the muck in its place.' },
    jade: { world: 2, name: 'The Jade Princess Seven', power: 'Sacrifice', when: ['arrange'], text: 'Sacrifice one of your cards and draw a card of any rank you name.' },
    stella: { world: 3, name: 'Agent Stella Seven', power: 'Abduct', when: ['arrange', 'flop', 'turn', 'river'], text: "Abduct the dealer's best hole card for this hand." },
    countess: { world: 4, name: 'The Countess Seven', power: 'Night Vision', when: ['arrange', 'flop', 'turn', 'river'], text: 'Cancel every hidden-information effect for one street.' },
    siren: { world: 5, name: 'The Siren Seven', power: 'Command the Tide', when: ['flop'], text: 'Redraw the entire flop.' },
    oracle: { world: 6, name: 'The Oracle Seven', power: 'Cheat Death', when: ['river'], text: 'Resurrect one discarded card into your showdown pair.' },
    muse: { world: 7, name: 'The Muse Seven', power: 'Ascend', when: ['arrange', 'flop', 'turn', 'river'], text: 'Raise one of your cards by one rank for this hand (an Ace stays an Ace).' }
  };
  var SEVEN_ORDER = ['cowgirl', 'jade', 'stella', 'countess', 'siren', 'oracle', 'muse'];
  var SEVEN_XP = [0, 4, 10]; // uses needed for level 1, 2, 3

  function bar(name, dealer, gim, bottle, extra) {
    var b = { name: name, dealer: dealer, gim: gim, bottle: bottle };
    if (extra) for (var k in extra) b[k] = extra[k];
    return b;
  }

  var WORLDS = [
    {
      id: 1, key: 'west', icons: ['🍺', '🚢', '⛏️', '🎷', '🌴', '🎰', '⭐'], name: 'The Wild West', sub: 'Texas, 1870s',
      tagline: 'Home turf. You are broke, thirsty, and the saloon lights are on. Dicky sloshes in his plastic bag beside you.',
      pressure: { id: 'tab', name: 'Last Call', text: 'The saloon is closing. Win the price of the bottle before the last hand is played or you are thrown out, and every hand you sit there goes on your tab.' },
      hands: 5, shop: 'The General Store', seven: 'cowgirl',
      drinks: ['beer', 'bourbon', 'tequila', 'snakeoil'],
      passout: 'Face-down in the desert outside town.',
      wish: 'You raise the Sheriff’s bottle and wish for “a drink no living man has ever tasted.” The world spins. You wake on the steps of a stone temple, centuries away, and Dicky’s plastic bag has become a painted vase.',
      pal: { felt: '#1d6d3e', felt2: '#0e361f', rail: '#7a4521', rail2: '#2e170a', leather: '#3d1c0e', metal: '#c99a4a', accent: '#e9b44c', light: '#ffd9a0', glow: '#ffb347', ui: '#3a2313', back: '#7b1e1e', back2: '#e9b44c' },
      bars: [
        bar('Texas Saloon', 'Old Pete', 'none', 'Lone Star Lager'),
        bar('New Orleans Riverboat', 'Captain Beaumont', 'rock', 'Bayou Bitters', { gimName: 'The boat rocks' }),
        bar('Klondike Gold-Rush Camp', 'Frostbite Annie', 'cold', 'Klondike Hooch'),
        bar('Chicago Speakeasy', 'Fingers Malone', 'raid', 'Bathtub Gin'),
        bar('Havana Casino', 'Don Rafael', 'smoke', 'Havana Gold Rum', { gimName: 'Cigar smoke' }),
        bar('Monte Carlo Grand Salon', "Baron Lucien", 'pricey', 'Monaco Brut'),
        bar('Las Vegas', "Sheriff Cole Iron-Hand", 'sheriff', "The Sheriff's Reserve")
      ]
    },
    {
      id: 2, key: 'aztec', icons: ['🌵', '🔺', '🛶', '🪶', '🧺', '🌙', '☀️'], name: 'The Aztec Empire', sub: 'Tenochtitlan at dusk',
      tagline: 'They gamble in the shadow of the great temple, and the drinks here are sacred. Or forbidden.',
      pressure: { id: 'sun', name: 'The Setting Sun', text: 'You get fewer hands in every bar. At sundown the sacrifice begins, and you are the guest of honor.' },
      hands: 4, shop: 'The Market Stall', seven: 'jade',
      drinks: ['pulque', 'xocolatl', 'teonanacatl', 'quetzal'],
      passout: 'You wake on the altar steps. They were REALLY not joking about the sacrifice.',
      wish: 'Drunk on victory pulque, you wish “to see something truly out of this world.” Careful what you wish for: you wake in a hangar in the Nevada desert. Dicky is in a specimen jar, and someone has labelled him CLASSIFIED.',
      pal: { felt: '#813218', felt2: '#40190c', rail: '#4a3326', rail2: '#160e0b', leather: '#2a1410', metal: '#e2b04a', accent: '#2fd39a', light: '#ffb060', glow: '#ff7a2f', ui: '#2b1a12', back: '#0f6b4f', back2: '#f2c14e' },
      bars: [
        bar('Tlaxcala Frontier Cantina', 'Old Coyotl', 'none', 'Frontier Pulque Jar'),
        bar('Cholula, City of the Great Pyramid', "Ixtli the Pyramid Keeper", 'stingy', 'Pyramid Honey Wine'),
        bar('Xochimilco Canal Gardens', "Citlali of the Canoes", 'current', 'Floating Garden Cup'),
        bar('Texcoco Lakeside Court', "Yaotl, the Poet-King's Steward", 'three', 'Lakeside Cacao Gourd'),
        bar('Tlatelolco Grand Market', "Tochtli the Trader", 'pricey', 'Market Chili Brew', { gimName: 'Market prices' }),
        bar('Teotihuacan, City of the Gods', "Xoco, Ghost of the Old City", 'darkturn', 'Vessel of the Old Gods'),
        bar('Tenochtitlan Great Temple', "High Priest Tezcan", 'priest', "The High Priest's Chalice")
      ]
    },
    {
      id: 3, key: 'area51', icons: ['🛣️', '🚧', '✈️', '🧪', '🧊', '🛸', '👽'], name: 'Area 51', sub: 'Beneath the Nevada desert',
      tagline: 'An underground lounge the government swears does not exist. The bartender has too many fingers.',
      pressure: { id: 'sweep', name: 'The Security Sweep', text: 'The alarm rises every hand you linger: more and more of your cards arrive CLASSIFIED.' },
      hands: 5, shop: 'The Black-Market Locker', seven: 'stella',
      drinks: ['rocketfuel', 'greenshot', 'antimatter', 'roswell'],
      passout: 'Memory wiped. You wake in a desert motel with a suspicious headache.',
      wish: 'Unimpressed, you wish for “a game against REAL monsters, not little green men.” Thunder rolls over a Carpathian castle. Dicky swims in a crystal goblet. Nobody here drinks water.',
      pal: { felt: '#484e60', felt2: '#242730', rail: '#4a525c', rail2: '#15191d', leather: '#121518', metal: '#a9bcc8', accent: '#6dff8a', light: '#c8ffd8', glow: '#3dff7a', ui: '#0f1f20', back: '#0e3b3a', back2: '#6dff8a' },
      bars: [
        bar('Extraterrestrial Highway Motel Bar', 'Trucker Earl', 'none', 'Motel Mini-Bar Whiskey'),
        bar('Checkpoint Canteen', 'Sergeant Briggs', 'thief', 'Mess-Hall Moonshine', { gimName: 'Confiscation' }),
        bar('Hangar 18', 'Dr. Voss', 'smoke', 'Hangar 18 Coolant', { gimName: 'Classified flop' }),
        bar('The Lab Lounge', "Nina, Lab Tech No. 7", 'stripped', 'Specimen Jar No. 7', { gimName: 'Irradiated deck' }),
        bar('The Cryo Vault', "Walt the Thawed Man", 'cold', 'Cryo-Vodka', { gimName: 'Cryo-lock' }),
        bar('The Saucer Deck', 'Co-pilot Zzyx', 'interference', 'Saucer Fuel Flask'),
        bar('Sub-Level 7', "Oolu the Visitor", 'visitor', "The Visitor's Vial")
      ]
    },
    {
      id: 4, key: 'castle', icons: ['🏠', '🏔️', '🚪', '🕯️', '👰', '⚰️', '🧛'], name: "The Count's Castle", sub: 'Transylvania, midnight',
      tagline: 'The guests do not age, the wine is not wine, and the house has been undefeated for 400 years.',
      pressure: { id: 'blood', name: 'Blood Debt', text: 'Every hand you lose costs money: {1}, then {2}, then {3} and so on. Winning a hand resets the debt to {1}.' },
      hands: 5, shop: "The Peddler's Wagon", seven: 'countess',
      drinks: ['tuica', 'bloodwine', 'absinthe', 'kiss'],
      passout: 'You wake in a coffin. It was polite of them, honestly.',
      wish: 'You wish “to drink somewhere no monster can ever find me.” The floor turns to water. Far below, a lost city glows. Dicky rides down in an old brass diving helmet, the happiest fish in the sea.',
      pal: { felt: '#5f1636', felt2: '#300b1b', rail: '#3a2219', rail2: '#0e0807', leather: '#1a0a0e', metal: '#b89a62', accent: '#e0354b', light: '#c9d4ff', glow: '#ffb070', ui: '#1a0c12', back: '#2a0a14', back2: '#c0283c' },
      bars: [
        bar('The Village Inn', 'Innkeeper Bogdan', 'none', 'Village Plum Brandy'),
        bar('Mountain-Pass Tavern', "Costin the Coachman", 'short', "Coachman's Flask"),
        bar('The Castle Gatehouse', "Grigore the Gatekeeper", 'darkturn', 'Gatehouse Red'),
        bar("The Servants' Hall", "Anton the Butler", 'watered', 'Cellar Port'),
        bar("The Brides' Parlor", "Ilona, Vera and Mirela", 'jealousy', 'Bridal Vintage'),
        bar('The Crypt', "Radu the Gravedigger", 'stingy', 'Crypt-Aged Brandy'),
        bar("The Count's Great Hall", 'Count Dracula', 'dracula', "The Count's Private Stock")
      ]
    },
    {
      id: 5, key: 'atlantis', icons: ['⚓', '🌿', '🦪', '🚢', '🐟', '🏛️', '🐙'], name: 'Atlantis', sub: 'Seven fathoms down',
      tagline: 'The lost city never sank. It just went private. The myths are the regulars.',
      pressure: { id: 'air', name: 'The Shrinking Air Dome', text: 'Your air bubble leaks: every hand you are dealt one card fewer.' },
      hands: 5, shop: 'The Flotsam Trader', seven: 'siren',
      drinks: ['grog', 'mead', 'rum', 'trident'],
      passout: 'You wash ashore, pockets full of seaweed.',
      wish: 'Deep in abyssal rum, you wish “to play the greatest gamblers who ever lived.” Problem: they are all dead. The ferry is waiting. Dicky glows in a ghost-fire lantern. He is fine. Probably.',
      pal: { felt: '#115e79', felt2: '#082f3c', rail: '#b0614c', rail2: '#4a2219', leather: '#0b1f27', metal: '#dfe9ea', accent: '#5fe3d0', light: '#a0f0ff', glow: '#4fd8ff', ui: '#07232e', back: '#0b3c66', back2: '#5fe3d0' },
      bars: [
        bar('Harbor Reef Shanty', 'Old Barnacle', 'none', 'Reef Shanty Rum'),
        bar('Kelp-Forest Tavern', "Morwen the Kelp Witch", 'smoke', 'Kelp Liqueur', { gimName: 'Murky water' }),
        bar('The Pearl Market', "Nerio the Pearl Merchant", 'pricey', 'Pearl Wine', { gimName: 'Pearl prices' }),
        bar('The Shipwreck Den', "Drowned Captain Marlow", 'undertow', 'Shipwreck Brandy'),
        bar('The Trench Bar', "Lumen the Anglerfish", 'darkturn', 'Trench Black Ale', { gimName: 'Lights out' }),
        bar('The Palace Antechamber', "Thalos the Triton Guard", 'decree', 'Palace Amphora'),
        bar('The Throne Dome', 'The Kraken', 'kraken', "The Kraken's Ink")
      ]
    },
    {
      id: 6, key: 'underworld', icons: ['🌊', '🛶', '🐕', '🌾', '🎭', '🔥', '💀'], name: 'The Underworld', sub: 'The far bank of the Styx',
      tagline: 'Hades runs the only casino where everyone eventually pays their tab.',
      pressure: { id: 'toll', name: "Charon's Rising Toll", text: "The ferryman's fee doubles every hand you stay: {1}, {2}, {4}, {8}, {16}…" },
      hands: 5, shop: "Charon's Kiosk", seven: 'oracle',
      drinks: ['pomegranate', 'toll', 'styx', 'lethe'],
      passout: 'Charon dumps you on the wrong bank. No refunds.',
      wish: 'Feeling immortal, you make the biggest wish of your life: “I want to drink with the gods themselves.” Lightning. Marble. A very long table. Dicky floats beside you in an orb of water on a little cloud.',
      pal: { felt: '#34285d', felt2: '#1a142e', rail: '#2a2230', rail2: '#0a080d', leather: '#140d12', metal: '#a2703e', accent: '#54d6ff', light: '#9fd0ff', glow: '#3fd0ff', ui: '#0c0c16', back: '#16162a', back2: '#54d6ff' },
      bars: [
        bar('The Styx Shore', "Elpenor the Shade", 'none', 'Shoreline Ash Wine'),
        bar("Charon's Ferry", 'Charon', 'ferry', "Ferryman's Flask"),
        bar('The Gates', "Menoetes, Keeper of Cerberus", 'cerberus', 'Three-Headed Stout'),
        bar('Asphodel Fields Flophouse', "Lethon the Forgotten", 'stingy', 'Asphodel Mead'),
        bar('The Elysium Lounge', "Lucky Lou, Dead Legend", 'stripped', 'Elysian Reserve', { gimName: "Legends' deck" }),
        bar('The Tartarus Pit', "Vex the Pit Boss", 'thief', 'Tartarus Firewater', { gimName: 'The pit takes its cut' }),
        bar("Hades' Obsidian Den", 'Hades', 'hades', 'The Urn of Hades')
      ]
    },
    {
      id: 7, key: 'olympus', icons: ['🕊️', '🍇', '🌹', '⚔️', '🌞', '🦉', '⚡'], name: 'The House of Gods', sub: 'Olympus, above the clouds',
      tagline: 'The final table. Immortals who invented gambling to pass eternity. Zeus deals last.',
      pressure: { id: 'bottle', name: 'THE BOTTLE', text: 'Every table here is a god. At the last one Zeus drinks the prize itself while you play: finish fast, keep more of the legend.' },
      hands: 5, shop: "Hephaestus' Forge", seven: 'muse',
      drinks: ['ambrosia', 'nectar', 'unmixed', 'thunder'],
      passout: 'Hurled off Olympus. You land in the clouds, smoking slightly.',
      wish: 'Zeus slides THE BOTTLE across the marble. Dicky blows a bubble. You have one wish left.',
      pal: { felt: '#885f16', felt2: '#44300b', rail: '#e8e0cc', rail2: '#8f8670', leather: '#c9bb9c', metal: '#ffd76a', accent: '#ffd76a', light: '#fff1c2', glow: '#ffe08a', ui: '#141a3a', back: '#f3ecd8', back2: '#c9981f' },
      bars: [
        bar("Hermes' Table", 'Hermes', 'hermes', "Messenger's Cup"),
        bar("Dionysus' Feast", 'Dionysus', 'dionysus', 'Chalice of the Vine'),
        bar("Aphrodite's Bower", 'Aphrodite', 'aphrodite', 'Chalice of Roses'),
        bar("Ares' War Tent", 'Ares', 'ares', 'Chalice of Iron'),
        bar("Apollo's Sun Court", 'Apollo', 'apollo', 'Chalice of the Sun'),
        bar("Athena's Library", 'Athena', 'athena', 'Chalice of the Owl'),
        bar('The Throne of Olympus', 'Zeus', 'zeus', 'THE BOTTLE', { hands: 10 })
      ]
    }
  ];

  /* ---- money: $1 is one chip ----
     A bar's target is the price of its bottle. Everything small (a glass of water, a tab, a trinket) is counted in the world's small change, UNIT,
     so it keeps pace with the bottles. In the texts {3} means three of it. */
  var UNIT = [0, 10, 25, 45, 60, 70, 90, 120];
  var MONEY = {
    start: 12,            // units in your pocket when a journey begins
    endless: 20,          // the same for an endless night
    tableMin: 0.05, tableMax: 0.25,      // chips you can buy at one bar, as a share of the bottle's price
    purse: 8, godPurse: 4,              // units a boss pays you; a world's boss pays in the next world's money
    sober: 8,             // units for not touching a drop
    loan: 24,             // units you have after the barkeeper lends you enough for one table
    pocket: 30            // units you can carry when you take money out of the stash
  };
  function cash(text, unit) { return text.replace(/\{(\d+)\}/g, function (m, n) { return dollars(n * unit); }); }
  /* Every world has its own money. One coin is always one chip, so nothing but the name and the sign changes. The endless night takes dollars. */
  var COINS = [null, { sign: '$', one: 'dollar', many: 'dollars' }, { sign: '\u2b2e', one: 'cacao bean', many: 'cacao beans' }, { sign: '\u00a4', one: 'credit', many: 'credits' }, { sign: '\u0192', one: 'florin', many: 'florins' },
    { sign: '\u25c9', one: 'pearl', many: 'pearls' }, { sign: '\u2299', one: 'obol', many: 'obols' }, { sign: '\u20af', one: 'drachma', many: 'drachmas' }];
  function coin() { return COINS[api.moneyWorld()] || COINS[1]; }
  function dollars(n) { return (n < 0 ? '\u2212' : '') + coin().sign + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, ','); }

  /* Price of each bar's bottle, in chips (tuned). Bar index 1..7 within world 1..7. */
  var WORLD_TARGETS = [null,
    { base: 150, growth: 0.20, boss: 1.2 },
    { base: 600, growth: 0.15, boss: 1.2 },
    { base: 1150, growth: 0.11, boss: 1.2 },
    { base: 1700, growth: 0.11, boss: 1.2 },
    { base: 1800, growth: 0.08, boss: 1.2 },
    { base: 2300, growth: 0.085, boss: 1.2 },
    { base: 3300, growth: 0.115, boss: 1.0 }
  ];
  function barTarget(world, barNo) {
    var w = WORLD_TARGETS[world];
    var t = w.base * (1 + w.growth * (barNo - 1));
    if (barNo === 7) t *= w.boss;
    return Math.round(t / 10) * 10;
  }
  /* Endless mode: bar n (1-based) grows forever. */
  function endlessTarget(n) {
    return Math.round(150 * Math.pow(1.32, n - 1) / 10) * 10;
  }
  function endlessUnit(n) { return Math.max(10, Math.round(endlessTarget(n) / 150) * 10); }
  function tabCost(barNo) { return barNo >= 7 ? 3 : (barNo >= 4 ? 2 : 1); }

  /* Seconds allowed to arrange your pairs, from world 2 (or the third endless bar) on. 0 = no limit. */
  var ARRANGE_SECONDS = 10;
  function arrangeSeconds(info) {
    return (info.mode === 'endless' ? info.endlessN < 3 : info.worldId < 2) ? 0 : ARRANGE_SECONDS;
  }

  /* The Big Bet: an ability earned through achievements. */
  var BIG_BET = { mult: 3, unlockAt: 10 };

  /* The difficulty ladder (Balatro's stakes). Hangover k includes every rule of 1..k.
     Bringing THE BOTTLE home on Hangover k unlocks Hangover k+1. Campaign only. */
  var HANGOVERS = [
    { name: 'Sober', text: 'The journey as it was meant to be.' },
    { name: 'Pounding Head', text: 'Bosses ask 25% more for their bottles.' },
    { name: 'Empty Pockets', text: 'You start the journey with $60 instead of $120.' },
    { name: 'Dry Bars', text: 'Every drink costs more: $10 in the Wild West, and it grows from there.' },
    { name: 'Shaky Hands', text: 'One fewer hand at every bar.' },
    { name: 'Price Gouging', text: 'Wearables and tips cost more: $10 in the Wild West, and it grows from there.' },
    { name: 'Weak Stomach', text: 'Your drunk limit is 2 lower.' },
    { name: 'The Morning After', text: 'Every bottle costs 25% more.' }
  ];

  function A(id, icon, name, text, group) { return { id: id, icon: icon, name: name, text: text, group: group }; }
  var ACHIEVEMENTS = [
    A('first_win', '\ud83e\udd20', 'First Blood', 'Win your first hand.', 'Hands'),
    A('flush', '\ud83d\udca7', 'Flushed', 'Win a hand with a Flush.', 'Hands'),
    A('fullhouse', '\ud83c\udfe0', 'Full House, Full Glass', 'Win a hand with a Full House.', 'Hands'),
    A('quads', '\ud83d\udc0e', 'Four Horsemen', 'Win a hand with Four of a Kind.', 'Hands'),
    A('royal', '\ud83d\udc51', 'Royal Treatment', 'Win a hand with a Royal Flush.', 'Hands'),
    A('lucky7', '\u2665\ufe0f', 'My Lucky Card', 'Win a showdown holding the 7 of Hearts.', 'Hands'),
    A('pocket_aces', '\ud83d\ude80', 'Rockets', 'Win a hand with a pair of Aces in your hand.', 'Hands'),
    A('highcard', '\ud83c\udf2c\ufe0f', 'Thin Air', 'Win a hand with nothing but a High Card.', 'Hands'),
    A('muck40', '\u267b\ufe0f', 'Trash to Treasure', 'Win a hand with a muck worth 40 or more.', 'Hands'),
    A('big1000', '\ud83d\udcb5', 'Four Figures', 'Score 1,000 chips or more in one hand.', 'Hands'),
    A('big10000', '\ud83d\udcb0', 'Five Figures', 'Score 10,000 chips or more in one hand.', 'Hands'),
    A('sf_1', '\ud83c\udf35', 'Straight Flush in the West', 'Win with a Straight Flush in the Wild West.', 'Straight flushes'),
    A('sf_2', '\ud83d\udd3a', 'Straight Flush in the Empire', 'Win with a Straight Flush in the Aztec Empire.', 'Straight flushes'),
    A('sf_3', '\ud83d\udc7d', 'Straight Flush in Area 51', 'Win with a Straight Flush in Area 51.', 'Straight flushes'),
    A('sf_4', '\ud83e\udddb', 'Straight Flush in the Castle', "Win with a Straight Flush in the Count's Castle.", 'Straight flushes'),
    A('sf_5', '\ud83d\udc19', 'Straight Flush in Atlantis', 'Win with a Straight Flush in Atlantis.', 'Straight flushes'),
    A('sf_6', '\ud83d\udc80', 'Straight Flush in the Underworld', 'Win with a Straight Flush in the Underworld.', 'Straight flushes'),
    A('sf_7', '\u26a1', 'Straight Flush on Olympus', 'Win with a Straight Flush in the House of Gods.', 'Straight flushes'),
    A('first_drink', '\ud83c\udf7a', 'Bottoms Up', 'Order your first drink.', 'Drinks'),
    A('double', '\ud83c\udf7b', 'Double Fisted', 'Win a hand with two drinks in you.', 'Drinks'),
    A('legend', '\u2728', 'Top Shelf', 'Drink a legendary drink.', 'Drinks'),
    A('blind_win', '\ud83d\ude48', 'Blind Drunk', 'Win a hand you never saw: all six cards hidden.', 'Drinks'),
    A('connoisseur', '\ud83c\udf77', 'Connoisseur', 'Taste every drink on all seven menus.', 'Drinks'),
    A('wobble', '\ud83e\udd74', 'Still Standing', 'Stay on your feet through a pass-out risk of 60% or more.', 'Drinks'),
    A('passout', '\ud83d\udca4', 'Lights Out', 'Pass out.', 'Drinks'),
    A('sober_bar', '\ud83d\ude87', 'Designated Driver', 'Clear a bar without a single drink.', 'Drinks'),
    A('onehand', '\ud83c\udfaf', 'One and Done', 'Clear a bar in a single hand.', 'Bars'),
    A('comeback', '\u23f0', 'Last Call Hero', 'Clear a bar on your very last hand.', 'Bars'),
    A('allin', '\ud83d\udd25', 'All In', 'Win a hand after going all in.', 'Bars'),
    A('bigbet', '\ud83c\udfb2', 'High Roller', 'Win The Big Bet.', 'Bars'),
    A('seven_use', '\ud83d\udc83', 'Lady Luck', 'Play a Seven of Hearts.', 'Bars'),
    A('rich', '\ud83e\udd11', 'Fat Stacks', 'Have 1,000 in your pocket at once.', 'Bars'),
    A('packrat', '\ud83e\udde5', 'Dressed to Kill', 'Wear as many items with powers as you can.', 'Bars'),
    A('w1', '\u2b50', 'There Goes the Sheriff', 'Beat the Iron-Hand Sheriff.', 'The road'),
    A('w2', '\u2600\ufe0f', 'Not Today, Priest', 'Beat High Priest Tezcan.', 'The road'),
    A('w3', '\ud83d\udef8', 'Take Me to Your Dealer', 'Beat the Visitor.', 'The road'),
    A('w4', '\ud83e\udd87', 'Stake Through the House', 'Beat Count Dracula.', 'The road'),
    A('w5', '\ud83d\udd31', 'Calamari', 'Beat the Kraken.', 'The road'),
    A('w6', '\ud83d\udd6f\ufe0f', 'Cheated Death', 'Beat Hades.', 'The road'),
    A('w7', '\ud83c\udf7e', 'The Bottle', 'Beat Zeus and win THE BOTTLE.', 'The road'),
    A('brimming', '\ud83e\uddc9', 'To the Brim', 'Fill any bottle to 100%.', 'The shelf'),
    A('limited1', '\ud83c\udf96\ufe0f', 'Limited Edition', 'Own your first limited-edition bottle.', 'The shelf'),
    A('limited7', '\ud83c\udfc5', 'Private Collection', 'Own 7 limited-edition bottles.', 'The shelf'),
    A('fullshelf', '\ud83c\udfc6', 'The Full Shelf', 'Collect all 49 bottles.', 'The shelf'),
    A('sevensevens', '\ud83d\udc96', 'Seven Sevens', 'Collect all seven Sevens of Hearts.', 'The shelf'),
    A('endless10', '\ud83e\udd89', 'Night Owl', 'Reach bar 10 of an endless night.', 'The shelf'),
    A('endless20', '\ud83c\udf03', 'Insomniac', 'Reach bar 20 of an endless night.', 'The shelf')
  ];

  /* What the dealers say. Bosses have their own lines; everyone else draws from the pool. */
  var QUIPS = {
    start: {
      none: 'Sit down, stranger. Cards are honest here.', sheriff: 'In my town, every discard has a price.',
      priest: 'The gods are hungry. I will choose what you give them.', visitor: 'Your thoughts are\u2026 loud. And sober.',
      dracula: 'Your best card looks delicious.', kraken: 'Eight arms. Four hands. Good luck.',
      hades: 'What you kill comes back. Remember that.', hermes: 'Now you see it\u2026', dionysus: 'Drink up! Everything counts double here. Almost everything.',
      aphrodite: 'One of your cards already likes me better.', ares: 'RAISE. Always raise.', apollo: 'I already know how this ends.',
      athena: 'I can see your hand from here.', zeus: 'Mortal. That is MY bottle you are looking at.'
    },
    win: ['Read \u2019em and weep.', 'House wins.', 'Better luck next hand.', 'That one is mine.', 'Too slow, friend.', 'The house thanks you.'],
    lose: ['Hmph.', 'Beginner\u2019s luck.', 'Deal again.', 'You got lucky.', 'I am watching you.', 'Not bad. Not bad at all.'],
    tie: ['We split it. For now.', 'A push. Bah.'],
    beaten: ['Pay for the bottle and go.', 'The bar is yours. Tonight.', 'Well played, drunk.'],
    out: ['Last call. Out you go.', 'Come back when you can pay.', 'Somebody carry him out.']
  };
  /* Dicky, financial advisor and intellectual: the best-read mind in the room, and he knows it. Dry, precise, sarcastic. He talks after every lost hand and
     every lost bar: a learned jab first, then tough love. {bet} is the chips just lost.
     He only talks about what everybody has already seen: never a hint about hidden cards. */
  var DICKY = {
    /* his answer to what the dealer just said (one for each line in QUIPS.win) */
    back: {
      'Read \u2019em and weep.': 'I read Dostoevsky. This was shorter, and worse written.',
      'House wins.': 'So does entropy, given time. Nobody applauds it. Deal.',
      'Better luck next hand.': 'Luck is what people call mathematics they did not do.',
      'That one is mine.': 'Ownership is a social construct. We will be repossessing it.',
      'Too slow, friend.': 'So was Darwin. He took twenty years, and he was right.',
      'The house thanks you.': 'How gracious. Nero was also charming at parties.'
    },
    bet: [
      'You staked {bet} chips on that. Pascal made a better wager, and his was about God.',
      '{bet} chips. Economists call it a sunk cost. I live in water, so I know sunk.',
      'Minus {bet}. In science a failed experiment is still data. Try learning from it.',
      '{bet} chips, gone. Fortune favours the bold. It said nothing about the unprepared.'
    ],
    high: [
      'High card. Technically a hand, the way a puddle is technically a sea.',
      'Aristotle said nature abhors a vacuum. He had not seen your cards.',
      'You bluffed with nothing. Philosophers call that nihilism. I call it Tuesday.'
    ],
    close: [
      'Lost by a kicker. History is mostly kickers. Ask Napoleon about the weather.',
      'A narrow defeat. Statistically, that is a victory with poor manners. Again.'
    ],
    strong: [
      'Right decision, wrong result. Only fools judge one by the other. Do it again.',
      'That was correct play. Probability owes you an apology. It never writes.'
    ],
    drunk: [
      'Socrates knew that he knew nothing. You have achieved it with alcohol.',
      'In vino veritas. In your case, in vino: bankruptcy. Drink some water.',
      'Your judgement is now a rounding error. Sit up and let the sober fish think.'
    ],
    last: [
      'One hand left. Pressure makes diamonds. It also makes flat fish. Choose.',
      'Final hand. Seneca said luck is preparation meeting opportunity. Prepare. Quickly.'
    ],
    any: [
      'We can travel through time, and you still did not see that coming.',
      'They say a goldfish forgets in three seconds. A myth. I remember every hand.',
      'I have read all of Kant. That hand was harder to follow.',
      'Occam\u2019s razor: the simplest explanation is that you played it badly.',
      'I would call it a tragedy, but tragedy requires a hero. Audition again.',
      'Fascinating. You found the one losing line, and with such conviction.',
      'Einstein never defined insanity that way, but do stop doing the same thing.',
      'My brain weighs less than a gram, and it saw that coming.',
      'You are brighter than that hand. I have a hypothesis. Kindly prove it.',
      'Marcus Aurelius lost sleep, sons and wars. You lost a hand. Stand up.',
      'The unexamined hand is not worth playing. Examine it. Then win the next one.'
    ],
    out: [
      'All of time at our disposal, and you ran out of hands. Remarkable. Again.',
      'Thrown out. So was Galileo, in a manner of speaking. He was right. Be right.',
      'Rome was not built in a day, but you lost it in five hands. Rebuild.',
      'Failure is only tuition. At these prices, you should have a doctorate. Back in.',
      'Sisyphus also had to start again. He complained less. Pick up the rock.',
      'I have run the numbers. We go back in. Quitting has the worst expected value.'
    ],
    passout: [
      'Newton found gravity with an apple. You used your face.',
      'You were unconscious for an hour. It was your best decision of the evening.',
      'Descartes: I think, therefore I am. By that logic, you were gone for a while.'
    ]
  };
  /* Your toast, every time you drink (never with water): glass against Dicky's bowl, then down it goes. */
  var TOASTS = {
    any: [
      'To Dicky: the only one at this table who drinks more than I do.', 'To my financial advisor. May he never learn to count.', 'To good friends, bad cards and worse ideas!',
      'To my liver. You were a good soldier.', 'To the last sensible decision I made. Whenever that was.', 'To Dicky, who has never once asked for his money back.',
      'To luck! She has my address, she just never visits.', 'To poker: cheaper than therapy. So far.', 'To us, Dicky. One of us is pickled, the other lives in a bowl.',
      'To my ex-wallet. Gone, but not forgotten.', 'May our glasses be full and our dealers be blind!', 'To Plan A. There was never a Plan B.',
      'To the fish who believed in me. He had no choice, but still.', 'To tomorrow\u2019s headache. Let us earn it.', 'Here is to swimming with sharks. No offence, Dicky.',
      'To seven bottles, seven worlds and zero regrets. Fine, nine regrets.', 'Bottoms up, Dicky! Not you. You stay the right way up.', 'To honest dealers! Ha. Good one. Drink.'
    ],
    beer: ['To beer: bread for people in a hurry.', 'To suits! I will miss being able to see them.'],
    bourbon: ['To bourbon. It has read more books than I have.', 'To numbers! Who needs them?'],
    tequila: ['It is on fire, Dicky. That is how you know it is fresh.', 'To my eyebrows. It has been an honour.'],
    snakeoil: ['To medicine! Do not read the label.', 'If I turn green, Dicky, you are driving.']
  };
  var said = [];
  function pickFresh(list, rnd) {
    var l = list.filter(function (x) { return said.indexOf(x) < 0; }), t;
    if (!l.length) l = list;
    t = l[Math.floor((rnd || Math.random)() * l.length)];
    said.push(t); if (said.length > 12) said.shift();
    return t;
  }
  function toastLine(drink, rnd) { return pickFresh(TOASTS[drink] && (rnd || Math.random)() < 0.4 ? TOASTS[drink] : TOASTS.any, rnd); }
  /* s: { over: 'hands'|'passout' } for a lost bar, or { dealer, bet, high, close, strong, drunk, last } for a lost hand. */
  /* What he says when you pet him. The second list is for people who do not stop. */
  var PETS = [
    'In the film they send a killing machine from the future. We got a man in underpants.',
    'I have a doctorate in thermodynamics, and you are scratching my chin. Left a bit.',
    'This is beneath my dignity. Continue.',
    'Pavlov rang a bell. You just use your thumb.',
    'You are petting a plastic bag. I am merely inside it. But thank you.',
    'Affection! How very mammalian of you.',
    'Studies show petting a fish lowers stress. Yours. Mine is a constant.',
    'I am not purring. That is the filter. There is no filter. Say nothing.',
    'Descartes said animals feel nothing. Descartes never found that spot.',
    'Careful. This bag is all that stands between me and an open bar.',
    'As your financial advisor, I note that this service is free. Nothing else you do is.',
    'Your hand smells of bourbon and poor decisions. It is oddly comforting.',
    'Fine. You may be my human. There will be paperwork.'
  ], PETS_ENOUGH = [
    'Freud would have questions about this.',
    'I am a goldfish, not a lucky lamp. No wish will come out.',
    'My memory is three seconds long, and even I remember you just did that.',
    'Any more of this and one of us must buy the other dinner.',
    'The dealer is staring. For once, not at your chips.'
  ];
  function dickyLine(s, rnd) {
    rnd = rnd || Math.random;
    var pool, t;
    if (s.over) pool = s.over === 'passout' ? DICKY.passout : DICKY.out;
    else {
      pool = s.bet > 0 ? DICKY.bet.slice() : [];
      ['high', 'close', 'strong', 'drunk', 'last'].forEach(function (k) { if (s[k]) pool = pool.concat(DICKY[k]); });
      t = DICKY.back[s.dealer];
      if (t && rnd() < 0.4) pool = [t];
      else if (!pool.length || rnd() < 0.3) pool = DICKY.any;
    }
    return pickFresh(pool, rnd).replace('{bet}', s.bet);
  }

  /* The traveller: a wink at a certain film about a man who also arrives through time without his clothes. */
  var HERO = { name: 'The Drunkinator', exit: ['“I’ll be back. I left my trousers.”', '“I’ll be back. Keep the stool warm.”', '“I’ll be back. Put it on the tab.”'], bare: ['I need your boots, your coat and your whiskey? Get in line, pal.', 'Another one from the future with no trousers.', 'No shirt, no shoes, no credit, Drunkinator.'] };

  var STORY = {
    /* One page at a time. art: a picture key for UI.url. burp: the line that is a burp, heard as it appears. */
    intro: [
      { lines: ['This is a story.', 'A love story.'] },
      { lines: ['Of a legend…', 'and his love.'] },
      { lines: ['A divine love.', '*BUUUURP*'], burp: 1 },
      { art: 'hero', lines: ['“In my galaxy we say: those who have luck in gambling and cards have no luck in relationships and love…”'] },
      { art: 'drink:beer', lines: ['“To love…”'] },
      { art: 'hero', lines: ['“I am THE DRUNKINATOR. I come from the future. I have never paid a tab.”', 'That is you. Time travel burns off your clothes. The lucky underpants survived.'] },
      { lines: ['“It was love that carried me here. Not love for a face. Love for a glass with the last of the evening sun in it.”', '“Others cross the centuries by machine. I take one sip, make one wish, and wake where the night is still young.”'] },
      { art: 'dicky', lines: ['And this is DICKY: goldfish, intellectual, financial advisor, only friend.', 'Whatever century you land in, he lands with you. He has already read about it.'] },
      { art: 'bottle:7:7:1:1:0', lines: ['Somewhere out there is THE BOTTLE, the drink of the gods.', 'They say whoever opens it may ask heaven for anything. Even love.'] },
      { lines: ['Every bar you beat is one step closer. Every drink you take is a bet.', 'So. Are you feeling lucky?'] }
    ],
    finalWishes: [
      { id: 'again', title: '“One more drink.”', text: 'Of course it is. Zeus laughs so hard the clouds shake. The Bottle refills itself. So does the night.', then: 'endless' },
      { id: 'home', title: '“Take me home.”', text: 'Texas. Dust. The same swinging doors. Old Pete looks up: “You look like you’ve seen a god.” You set The Bottle on the shelf, and Dicky’s bag beside it. “Seven of them.”', then: 'title' },
      { id: 'sober', title: '“I wish I could remember all of it.”', text: 'For the first time in seven worlds, your head is perfectly clear. You look at The Bottle a long while. Dicky looks at you. Then you deal the cards.', then: 'title' }
    ]
  };

  /* Each world has one colour: [felt hue, saturation, lightness, light hue]. Its seven saloons are shades of it, the boss's the deepest and richest. */
  var PALETTES = [[148, 58, 27, 36], [16, 68, 30, 24], [225, 14, 33, 104], [334, 62, 23, 338], [198, 76, 27, 190], [262, 40, 26, 254], [40, 72, 31, 48]];
  var SHADES = [[0, 0, 0], [9, -4, 4], [-8, 6, -3], [5, 8, 3], [-5, -8, 6], [12, 4, -4], [-2, 16, -5]];
  function hsl(h, s, l) { s /= 100; l /= 100; var a = s * Math.min(l, 1 - l); return '#' + [0, 8, 4].map(function (n) { var k = (n + h / 30 + 12) % 12; return ('0' + Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16)).slice(-2); }).join(''); }
  /* The dealers' clothes and their trim, in bar order. */
  var CLOTHES = [
    ['3d2417 b3202a', '23406e f0d9a0', '7a4a2a e8eef4', '2a2a33 c9a24a', 'd8cba4 e2543a', '1c1c26 d9b45a', '4a1f7a ffd23f'],
    ['2f6b4a f2c14e', '1f5f7a ff9a3c', 'a8481f f4e04d', '6a2a6a 2fd39a', '9c2430 2fd3c0', '4d5a66 9fe8ff', '1a1a20 e2b04a'],
    ['2f4f8a e0503a', '4a5a2a d8c890', 'dfe6ea 3f9fd8', 'e6f2ee ff7ab0', '7a90a8 eaffff', '8a94a8 6dff8a', '1f2a2a b6ff3a'],
    ['5a6a2a e8d6a8', '2a2f4a c98a3a', '5a2020 a8b0b8', '16161c f2f2f2', 'd8d0e0 e0354b', '4a3a2a 8fa86a', '121018 c0142c'],
    ['2a5a7a f0e0b0', '2a4a1f b06ad0', 'e6dce8 ffb7d5', '1f2f4f c9a24a', '2f1f3a ffe45a', 'b8863a 5fe3d0', '7a1f3f 5fd0ff'],
    ['5a626a 9fd0ff', '2a2018 7fe0c0', '3a3a40 ff7a2f', '7a7460 b8b8a0', 'e8e0c8 ffd76a', '1f1414 ffa02f', '16121f 54d6ff'],
    ['f0ead8 5ab0ff', '6a1f7a 8fd06a', 'ffd8e4 ff6fa0', '7a2018 e8c060', 'fff0c0 ff9a2f', 'e6e6da 8a9a4a', 'f4f0ff ffd76a']
  ];
  /* A saloon's colours: felt, light, clothes, trim. */
  function saloonLook(w, b) {
    var p = PALETTES[w - 1], q = SHADES[b - 1];
    return [hsl(p[0] + q[0], p[1] + q[1], p[2] + q[2]), hsl(p[3] + q[0] * 1.4, 96, 79 - Math.abs(q[0]) * 0.5 - (b === 7 ? 5 : 0))].concat(CLOTHES[w - 1][b - 1].split(' ').map(function (h) { return '#' + h; }));
  }
  function dim(hex, k) { return '#' + [1, 3, 5].map(function (i) { return ('0' + Math.round(Math.min(255, parseInt(hex.substr(i, 2), 16) * k)).toString(16)).slice(-2); }).join(''); }
  /* The world as this saloon colours it (info = null: the world's own colours). */
  function saloonWorld(world, info) {
    var n = info ? world.bars.findIndex(function (b) { return b.name === info.name; }) : -1;
    if (n < 0) return world;
    var c = saloonLook(world.id, n + 1);
    var look = { id: world.id + '-' + (n + 1), wall: c[1], cloth: c[2], trim: c[3] };
    return Object.assign({}, world, { look: look, pal: Object.assign({}, world.pal, { felt: c[0], felt2: dim(c[0], 0.5), light: c[1] }) });
  }

  /* The drink that opens the endless night: one bottle from every world ('world-bar'), each sealed at least this full. */
  var COCKTAIL = { name: 'The Last Call', need: 0.75, bottles: ['1-5', '2-3', '3-5', '4-3', '5-3', '6-4', '7-5'] };

  /* Chip tricks. You know the shuffle; each world's boss teaches one, and each world's store sells one. For show only. */
  var TRICKS = [
    { key: 'shuffle', name: 'The Shuffle' }, { key: 'waterfall', name: 'The Waterfall', boss: 1 }, { key: 'steps', name: 'Temple Steps', boss: 2 }, { key: 'hover', name: 'Zero Gravity', boss: 3 },
    { key: 'bats', name: 'Bat Swarm', boss: 4 }, { key: 'wave', name: 'The Tide', boss: 5 }, { key: 'coins', name: 'Coins for the Ferryman', boss: 6 }, { key: 'halo', name: 'Halo of Olympus', boss: 7 },
    { key: 'lasso', name: 'The Lasso', shop: 1, text: 'Your chips spin in a loop, like a rope over a cowboy\u2019s head.' }, { key: 'serpent', name: 'The Feathered Serpent', shop: 2, text: 'Your chips leave the table and slither through the air.' },
    { key: 'abduction', name: 'The Abduction', shop: 3, text: 'Something lifts your chips, one by one. Then it changes its mind.' }, { key: 'cape', name: 'The Count\u2019s Cape', shop: 4, text: 'Every stack opens like a cape and closes again.' },
    { key: 'whirlpool', name: 'The Whirlpool', shop: 5, text: 'Your stacks turn into funnels.' }, { key: 'souls', name: 'The Restless Souls', shop: 6, text: 'Chip after chip leaves its stack, looks around and comes back.' },
    { key: 'thunder', name: 'The Thunderbolt', shop: 7, text: 'Lightning made of money. It lands with a bang.' }
  ], TRICK_COST = 6;

  /* What a dealer says with a weapon in hand, and what Dicky calls it. */
  var WEAPONS = [null,
    { name: 'a firearm', you: 'Six bullets. One question left.' }, { name: 'an arrow', you: 'My arm is getting tired, stranger. Choose quickly.' }, { name: 'a ray gun', you: 'This is classified. So is what happens next.' },
    { name: 'a sword', you: 'Four hundred years of fencing lessons. Ask again.' }, { name: 'a trident', you: 'Three points. You have none.' }, { name: 'a scythe', you: 'You are early. I can fix that.' }, { name: 'a thunderbolt', you: 'I have thrown this for less.' }
  ];

  /* What each world prints on its drinks menu. */
  var MENUS = [null,
    { title: 'Drinks', foot: 'Please drink responsibly. Nobody here does.', sections: ['To sober up', 'House pours', 'Strong spirits', 'From the cellar'] },
    { title: 'Offerings', foot: 'We take cacao beans. We used to take hearts.', sections: ['Rain water', 'From the market', 'For the priests', 'For the gods'] },
    { title: 'Classified Liquids', foot: 'You were never here. Neither was this menu.', sections: ['Decontamination', 'Cleared for staff', 'Restricted', 'Do not open'] },
    { title: 'Vintages', foot: 'The house drinks last. The house drinks everything.', sections: ['For the living', 'For guests', 'For the brave', 'From the crypt'] },
    { title: 'On the Tide', foot: 'All drinks are served wet.', sections: ['Fresh water', 'From the shallows', 'From the deep', 'From the abyss'] },
    { title: 'Last Orders', foot: 'No refunds. No returns. Look around you.', sections: ['To remember', 'For the newly dead', 'For the restless', 'For the damned'] },
    { title: 'Nectars', foot: 'Mortals drink at their own risk. Gods, at yours.', sections: ['For mortals', 'Poured by nymphs', 'Poured by heroes', 'Poured by the gods'] }
  ];

  var api = {
    COINS: COINS, coin: coin, moneyWorld: function () { return 1; }, MENUS: MENUS,
    TRICKS: TRICKS, TRICK_COST: TRICK_COST, WEAPONS: WEAPONS,
    COCKTAIL: COCKTAIL, HERO: HERO,
    saloonWorld: saloonWorld, saloonLook: saloonLook,
    HANDS: HANDS, GIMMICKS: GIMMICKS, ZEUS_BORROWS: ZEUS_BORROWS, DRINKS: DRINKS, DRINK_BASE_COST: DRINK_BASE_COST,
    SNAKE_OIL_TABLE: SNAKE_OIL_TABLE, TRINKETS: TRINKETS, POCKETS: POCKETS, BOONS: BOONS, SEVENS: SEVENS,
    SEVEN_ORDER: SEVEN_ORDER, SEVEN_XP: SEVEN_XP, WORLDS: WORLDS, STORY: STORY,
    barTarget: barTarget, endlessTarget: endlessTarget, UNIT: UNIT, MONEY: MONEY, cash: cash, dollars: dollars, endlessUnit: endlessUnit, tabCost: tabCost,
    arrangeSeconds: arrangeSeconds, BIG_BET: BIG_BET, HANGOVERS: HANGOVERS, ACHIEVEMENTS: ACHIEVEMENTS, QUIPS: QUIPS, DICKY: DICKY, dickyLine: dickyLine, PETS: PETS, PETS_ENOUGH: PETS_ENOUGH, TOASTS: TOASTS, toastLine: toastLine
  };
  root.MLC = root.MLC || {};
  root.MLC.Data = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
