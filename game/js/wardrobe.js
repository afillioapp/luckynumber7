/* My Lucky Card — the player's clothes: what there is, who owns it, and how it looks in voxels.
   Clothes are looks only; they never change a rule. You start in your underpants: every piece is won from a world's boss or bought with your own money.
   Shapes use the notation of voxels.js. Hats stand on the head at y = 0; everything else is placed on the whole figure. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data.js') : root.MLC.Data;
  var Wd = {}, GOLD = '#e9b44c', GOLD2 = '#a8741c', SKIN = '#eab38c', SKIN2 = '#cf9068', HAIR = '#7a4a26', HAIR2 = '#5f371a', WHITE = '#fffaf0', DARK = '#20120c';

  function brim(c, w, d) { return ['b', -w, 0, -d, w * 2, 1, d * 2, c]; }
  function star(y, z) { return [['b', -1, y, z, 2, 3, 1, GOLD], ['b', -2, y + 1, z, 4, 1, 1, GOLD]]; }
  Wd.SLOTS = [['hat', 'Hats'], ['jacket', 'Jackets'], ['legs', 'Trousers'], ['face', 'Face'], ['boots', 'Boots']];
  Wd.ITEMS = {
    hat: {
      bowler: { name: 'Old Bowler', cost: 30, ops: [brim('#3a2a1e', 7, 6), ['b', -5, 1, -4, 10, 4, 9, '#4a3626'], ['b', -4, 5, -3, 8, 1, 7, '#4a3626'], ['b', -5, 1, -4, 10, 1, 9, '#9a2626']] },
      none: { name: 'No Hat', ops: [] },
      cap: { name: 'Newsboy Cap', cost: 50, ops: [['b', -6, 0, -5, 12, 2, 10, '#6a7a86'], ['b', -5, 2, -4, 10, 1, 8, '#7d8d99'], ['b', -5, 0, 5, 10, 1, 3, '#53616b'], ['b', -1, 3, -1, 2, 1, 2, '#53616b']] },
      stetson: { name: 'Dusty Stetson', cost: 80, ops: [brim('#b07a42', 10, 7), ['m', -11, 1, -5, 2, 1, 10, '#b07a42'], ['b', -5, 1, -4, 10, 5, 9, '#c08a50'], ['b', -5, 1, -4, 10, 1, 9, DARK], ['b', -1, 5, -4, 2, 1, 9, null]] },
      top: { name: 'Silk Top Hat', cost: 150, ops: [brim('#1c1a22', 7, 6), ['b', -5, 1, -4, 10, 9, 9, '#2a2732'], ['b', -5, 1, -4, 10, 2, 9, '#b3202a']] },
      sheriff: { name: 'Sheriff\u2019s Hat', world: 1, ops: [brim('#2a2430', 10, 7), ['m', -11, 1, -5, 2, 1, 10, '#2a2430'], ['b', -5, 1, -4, 10, 6, 9, '#3a3440'], ['b', -5, 1, -4, 10, 1, 9, GOLD]].concat(star(2, 5)) },
      feathers: { name: 'Feather Crown', world: 2, ops: [['b', -6, 0, -5, 12, 2, 10, GOLD], ['m', -5, 2, 2, 2, 7, 1, '#1fa36b'], ['b', -1, 2, 2, 2, 10, 1, '#d4343f'], ['m', -3, 2, 2, 2, 9, 1, '#2f8fd0'], ['m', -7, 1, 2, 2, 5, 1, '#f2c14e'], ['b', -1, 0, 5, 2, 2, 1, '#2fd39a']] },
      foil: { name: 'Foil Hat', world: 3, ops: [['b', -6, 0, -5, 12, 2, 10, '#c4ced6'], ['b', -5, 2, -4, 10, 2, 8, '#e2eaf0'], ['b', -3, 4, -2, 6, 2, 5, '#c4ced6'], ['b', -1, 6, 0, 1, 4, 1, '#8b97a2'], ['b', -2, 10, -1, 3, 3, 3, '#6dff8a']] },
      bat: { name: 'Bat Hat', world: 4, ops: [['b', -6, 0, -5, 12, 3, 10, '#2a1622'], ['b', -4, 3, -3, 8, 1, 7, '#2a1622'], ['m', -6, 3, 0, 3, 3, 1, '#2a1622'], ['m', -6, 6, 0, 1, 2, 1, '#2a1622'], ['m', -11, 1, 0, 5, 3, 1, '#4a1e34'], ['m', -13, 3, 0, 3, 3, 1, '#4a1e34'], ['m', -3, 1, 5, 1, 1, 1, '#ff4a5a']] },
      coral: { name: 'Coral Crown', world: 5, ops: [['b', -6, 0, -5, 12, 2, 10, '#ff7a6a'], ['m', -6, 2, 3, 2, 4, 2, '#ff9a80'], ['m', -3, 2, 3, 1, 3, 2, '#ff7a6a'], ['b', -1, 2, 3, 2, 6, 2, '#ff9a80'], ['m', -8, 4, 3, 2, 1, 2, '#ff9a80'], ['b', -1, 0, 5, 2, 2, 1, '#eafffb']] },
      hood: { name: 'Ferryman\u2019s Hood', world: 6, ops: [['b', -6, -9, -6, 12, 11, 3, '#2c3048'], ['m', -6, -9, -4, 1, 11, 9, '#2c3048'], ['b', -6, 0, -5, 12, 2, 11, '#363b58'], ['b', -4, 2, -4, 8, 1, 8, '#2c3048']] },
      laurel: { name: 'Golden Laurel', world: 7, ops: [['m', -6, -2, -4, 1, 2, 8, GOLD], ['m', -6, -1, 4, 3, 2, 1, GOLD], ['m', -7, 0, -2, 1, 1, 2, '#ffe28a'], ['m', -7, 0, 2, 1, 1, 2, '#ffe28a'], ['m', -4, 1, 4, 1, 1, 1, '#ffe28a'], ['b', -5, -2, -5, 10, 2, 1, GOLD]] }
    },
    jacket: {
      none: { name: 'Bare Chest', cloth: SKIN },
      coat: { name: 'Worn Brown Coat', cost: 40, cloth: '#6b4a30', trim: '#4a3220', tie: '#b3261c' },
      denim: { name: 'Denim Jacket', cost: 60, cloth: '#3f6a9a', trim: '#e0a24a', tie: '#e9dcc0' },
      vest: { name: 'Red Waistcoat', cost: 90, cloth: '#a3242c', trim: GOLD, sleeve: '#efe6d2', tie: DARK },
      dinner: { name: 'White Dinner Jacket', cost: 180, cloth: '#f4efe4', trim: '#c9bfa8', tie: DARK, more: [['b', -4, 15, 3, 2, 2, 1, '#d4343f']] },
      sheriff: { name: 'Sheriff\u2019s Vest', world: 1, cloth: '#3a3440', trim: GOLD, sleeve: '#d8c8a0', tie: DARK, more: [['b', -5, 14, 3, 3, 1, 1, GOLD], ['b', -4, 13, 3, 1, 3, 1, GOLD]] },
      sun: { name: 'Sun Priest\u2019s Cloak', world: 2, cloth: '#0f7a5a', trim: '#f2c14e', shirt: '#d4343f', tie: GOLD, cape: '#d4343f', more: [['m', -8, 17, -3, 4, 2, 6, GOLD]] },
      flight: { name: 'Area 51 Flight Suit', world: 3, cloth: '#5d7a52', trim: '#c4ced6', shirt: '#5d7a52', tie: '#3a4c34', legs: '#5d7a52', more: [['b', -4, 14, 3, 2, 2, 1, '#6dff8a'], ['b', 2, 14, 3, 2, 1, 1, '#ff8a3a']] },
      count: { name: 'The Count\u2019s Cape', world: 4, cloth: '#241820', trim: '#c0283c', tie: '#c0283c', cape: '#8d1127', more: [['m', -6, 18, -4, 2, 4, 5, '#241820']] },
      diver: { name: 'Diving Suit', world: 5, cloth: '#c98a3a', trim: '#8f5a1e', shirt: '#c98a3a', tie: '#d9dfe6', legs: '#c98a3a', more: [['b', -6, 17, -4, 12, 2, 8, GOLD], ['b', -2, 12, 3, 4, 3, 1, '#d9dfe6']] },
      robe: { name: 'Ferryman\u2019s Robe', world: 6, cloth: '#2c3048', trim: '#54d6ff', shirt: '#1d2033', tie: '#54d6ff', robe: '#2c3048' },
      toga: { name: 'Toga of Olympus', world: 7, cloth: '#fbf6e6', trim: GOLD, sleeve: SKIN, shirt: '#fbf6e6', tie: '#fbf6e6', robe: '#fbf6e6', more: [['b', -5, 16, 3, 3, 2, 1, GOLD], ['b', -3, 14, 3, 3, 2, 1, GOLD], ['b', -1, 12, 3, 3, 2, 1, GOLD], ['b', 1, 10, 3, 3, 2, 1, GOLD]] }
    },
    legs: {
      none: { name: 'Lucky Underpants' },
      grey: { name: 'Patched Trousers', cost: 30, cloth: '#4a4438' },
      denim: { name: 'Blue Jeans', cost: 60, cloth: '#35557f' },
      red: { name: 'Red Long Johns', cost: 80, cloth: '#b3262e' },
      gold: { name: 'Golden Trousers', cost: 200, cloth: GOLD }
    },
    face: {
      none: { name: 'Bare Face', ops: [] },
      moustache: { name: 'Fine Moustache', cost: 30, ops: [['b', -3, 21, 5, 6, 1, 1, HAIR], ['m', -4, 20, 5, 2, 1, 1, HAIR]] },
      glasses: { name: 'Round Glasses', cost: 40, ops: [['m', -4, 22, 5, 3, 4, 1, GOLD], ['m', -3, 23, 5, 2, 2, 1, null], ['b', -1, 24, 5, 2, 1, 1, GOLD]] },
      patch: { name: 'Eye Patch', cost: 50, ops: [['b', 1, 22, 5, 3, 3, 1, DARK], ['b', -5, 25, 5, 10, 1, 1, DARK]] },
      shades: { name: 'Dark Shades', cost: 70, ops: [['m', -4, 23, 5, 3, 2, 1, '#14121a'], ['b', -5, 25, 5, 10, 1, 1, '#14121a'], ['m', -4, 24, 5, 1, 1, 1, '#6a7a9a']] },
      bandana: { name: 'Red Bandana', cost: 70, ops: [['b', -5, 19, 5, 10, 3, 1, '#c1272d'], ['m', -6, 19, -4, 1, 3, 9, '#c1272d'], ['b', -3, 18, 5, 6, 1, 1, '#c1272d'], ['m', -4, 20, 5, 1, 1, 1, WHITE], ['b', 0, 20, 5, 1, 1, 1, WHITE]] }
    },
    boots: {
      none: { name: 'Bare Feet' },
      brown: { name: 'Muddy Boots', cost: 30, cloth: '#5a3a20', sole: '#2e1c0e' },
      black: { name: 'Riding Boots', cost: 50, cloth: '#2a2630', sole: '#c9c2b4' },
      red: { name: 'Red Cowboy Boots', cost: 90, cloth: '#b3262e', sole: '#e9b44c' },
      gold: { name: 'Golden Boots', cost: 250, cloth: '#e9b44c', sole: '#a8741c' }
    }
  };
  /* The wearables with a power (D.TRINKETS), worn over the clothes. body = on the grown figure (chest at z 4, arms x 7-11), head = in the notation of headOps,
     pic = the picture where the worn piece is too small or too spread out to read. What sits on his right arm (x 7-11) stays flush, because the room cuts that arm loose. */
  var RED = '#c1272d', STEEL = '#aab6c0', STEEL2 = '#7d8a96', LEATHER = '#7a4a22', LEATHER2 = '#4e2d14', INK = '#1a161c';
  Wd.POWERS = {
    rabbit: { body: [['m', -5, 26, 4, 1, 2, 1, GOLD], ['m', -4, 23, 4, 1, 3, 1, GOLD], ['m', -3, 21, 4, 1, 2, 1, GOLD], ['m', -2, 20, 4, 2, 1, 1, GOLD], ['b', -1, 19, 4, 2, 1, 2, GOLD], ['b', -1, 16, 4, 2, 3, 2, '#f1e7da'], ['b', -1, 15, 4, 2, 1, 2, '#e29a9a']] },
    clover: { body: [['b', 4, 20, 4, 1, 2, 1, '#2c7a37'], ['b', 3, 22, 4, 4, 4, 1, '#3fae4a'], ['b', 4, 23, 5, 2, 2, 1, '#bff0a0']],
      pic: [['b', 3, 0, 0, 1, 4, 1, '#2c7a37'], ['m', -5, 3, 0, 4, 4, 2, '#3fae4a'], ['m', -5, 8, 0, 4, 4, 2, '#3fae4a'], ['b', -1, 5, 0, 2, 5, 1, '#2c7a37'], ['b', -3, 7, 0, 6, 1, 1, '#2c7a37'], ['m', -4, 4, 2, 2, 2, 1, '#86dc7e'], ['m', -4, 9, 2, 2, 2, 1, '#86dc7e']] },
    cravat: { body: [['b', -4, 26, 3, 8, 3, 3, '#7a3fb0'], ['b', -2, 25, 5, 4, 3, 1, '#9a5cd0'], ['b', -3, 20, 4, 3, 5, 1, '#9a5cd0'], ['b', 0, 21, 4, 3, 4, 1, '#7a3fb0'], ['b', -2, 22, 4, 1, 1, 1, GOLD], ['b', 1, 23, 4, 1, 1, 1, GOLD]] },
    rockets: { body: [['m', -11, 14, -10, 4, 15, 4, '#dfe6ec'], ['m', -11, 24, -10, 4, 2, 4, RED], ['m', -10, 29, -9, 2, 3, 2, RED], ['m', -10, 12, -9, 2, 2, 2, STEEL2], ['m', -10, 8, -9, 2, 4, 2, '#ff9a2e'], ['b', -7, 18, -7, 14, 3, 2, STEEL2], ['m', -6, 14, 4, 1, 14, 1, LEATHER], ['m', -6, 27, -5, 1, 2, 10, LEATHER]],
      pic: [['m', -6, 4, 0, 4, 9, 4, '#dfe6ec'], ['m', -6, 9, 0, 4, 2, 4, RED], ['m', -5, 13, 1, 2, 3, 2, RED], ['m', -5, 0, 1, 2, 4, 2, '#ff9a2e'], ['b', -2, 6, 1, 4, 3, 2, STEEL2]] },
    flask: { body: [['b', 2, 13, 4, 4, 1, 1, LEATHER], ['b', 2, 7, 3, 4, 5, 2, STEEL], ['b', 3, 8, 5, 2, 3, 1, LEATHER], ['b', 3, 12, 3, 2, 1, 2, GOLD]] },
    star: { body: [['b', -6, 24, 4, 5, 1, 1, GOLD], ['b', -5, 22, 4, 3, 3, 1, GOLD], ['b', -4, 22, 4, 1, 5, 1, GOLD], ['b', -4, 23, 5, 1, 1, 1, '#fff0b8']],
      pic: [['b', -5, 5, 0, 11, 2, 1, GOLD], ['b', -1, 7, 0, 3, 4, 1, GOLD], ['b', -3, 2, 0, 7, 4, 1, GOLD], ['b', -4, 0, 0, 3, 3, 1, GOLD], ['b', 2, 0, 0, 3, 3, 1, GOLD], ['b', 0, 4, 1, 1, 3, 1, '#fff0b8']] },
    tooth: { head: [['b', -1, 19, 5, 2, 2, 1, GOLD], ['b', -1, 20, 5, 1, 1, 1, '#fff3b0']],
      pic: [['b', -4, 3, 0, 8, 5, 4, GOLD], ['m', -4, 8, 0, 3, 1, 4, GOLD], ['m', -4, 1, 0, 3, 2, 4, GOLD], ['m', -3, 0, 1, 1, 1, 2, GOLD], ['b', -3, 5, 4, 2, 2, 1, '#fff3b0']] },
    coin: { body: [['b', -12, 22, -4, 5, 4, 8, INK], ['b', -11, 23, 4, 3, 2, 1, '#8d6fc0']], pic: [['b', -4, 0, -4, 8, 6, 8, INK], ['b', -1, 1, 4, 2, 4, 1, '#8d6fc0'], ['b', -2, 3, 4, 4, 1, 1, '#8d6fc0'], ['b', -4, 0, -4, 8, 1, 8, '#5a4a78']] },
    liver: { body: [['b', -6, 15, 3, 12, 5, 2, STEEL], ['b', -6, 15, 3, 12, 1, 2, STEEL2], ['b', -4, 17, 5, 8, 2, 1, '#c6d0d8'], ['m', -6, 19, 5, 1, 1, 1, GOLD], ['m', -6, 15, 5, 1, 1, 1, GOLD]] },
    hands: { body: [['m', -11, 11, -3, 4, 6, 6, '#d08a3e'], ['m', -11, 16, -3, 4, 1, 6, LEATHER], ['m', -10, 13, 2, 1, 2, 1, LEATHER]],
      pic: [['m', -8, 3, 0, 6, 6, 3, '#d08a3e'], ['m', -8, 0, 0, 6, 3, 3, LEATHER], ['m', -8, 9, 0, 1, 3, 2, '#d08a3e'], ['m', -6, 9, 0, 1, 4, 2, '#d08a3e'], ['m', -4, 9, 0, 1, 3, 2, '#d08a3e'], ['m', -2, 5, 0, 1, 3, 2, '#d08a3e']] },
    watch: { body: [['b', -12, 17, -4, 5, 2, 8, LEATHER2], ['b', -11, 16, 4, 4, 4, 1, GOLD], ['b', -10, 17, 4, 2, 2, 1, WHITE]],
      pic: [['b', -2, 0, 0, 4, 14, 1, LEATHER2], ['b', -4, 3, 1, 8, 8, 1, GOLD], ['b', -3, 4, 2, 6, 6, 1, WHITE], ['b', 0, 6, 3, 1, 3, 1, INK], ['b', 0, 6, 3, 2, 1, 1, RED]] },
    hat: { hat: [brim('#2a1838', 8, 7), ['b', -6, 1, -5, 12, 10, 11, '#4a2868'], ['b', -6, 1, -5, 12, 2, 11, GOLD], ['b', 2, 3, 6, 3, 4, 1, WHITE], ['b', 3, 4, 6, 1, 2, 1, RED]] },
    ace: { body: [['b', 7, 22, -3, 4, 2, 6, RED], ['b', 8, 21, 2, 3, 5, 1, WHITE], ['b', 9, 23, 2, 1, 1, 1, INK]],
      pic: [['b', -4, 0, 0, 8, 11, 1, WHITE], ['b', -1, 4, 1, 2, 4, 1, INK], ['b', -2, 4, 1, 4, 2, 1, INK], ['b', -3, 9, 1, 1, 1, 1, RED], ['b', -5, 2, -2, 10, 2, 5, RED]] },
    ledger: { body: [['b', -7, 13, -5, 14, 2, 10, LEATHER], ['m', -6, 13, 4, 1, 1, 1, '#f2d28a'], ['m', -4, 13, 4, 1, 1, 1, '#f2d28a'], ['b', -2, 12, 4, 4, 4, 2, GOLD], ['b', -1, 13, 5, 2, 2, 1, LEATHER2]] },
    still: { body: [['b', 7, 17, -3, 4, 2, 6, '#d9ab6c'], ['b', 8, 17, 2, 1, 2, 1, '#8f5a2a'], ['b', 10, 17, 2, 1, 2, 1, '#8f5a2a']],
      pic: [['b', -6, 0, -3, 3, 3, 3, '#d9ab6c'], ['b', -3, 0, 0, 2, 3, 3, '#a8743a'], ['b', -1, 0, 0, 3, 3, 3, '#d9ab6c'], ['b', 2, 0, 0, 2, 3, 3, '#a8743a'], ['b', 4, 0, -3, 3, 3, 3, '#d9ab6c'], ['b', -5, 0, -7, 11, 3, 3, '#a8743a'], ['m', -7, 0, -6, 2, 3, 4, '#d9ab6c']] },
    poster: { head: [['b', -6, 25, -6, 12, 3, 12, RED], ['m', -5, 26, 5, 1, 1, 1, WHITE], ['m', -3, 25, 5, 1, 1, 1, WHITE], ['m', -2, 27, 5, 1, 1, 1, WHITE], ['b', 6, 23, -4, 1, 4, 2, RED], ['b', 6, 25, -4, 2, 2, 2, '#e0484e']] },
    deed: { body: [['b', -11, 12, 3, 4, 2, 1, GOLD], ['b', -10, 12, 4, 2, 2, 1, '#2fc07a']], pic: [['b', -4, 0, 0, 8, 8, 2, GOLD], ['b', -2, 2, 0, 4, 4, 2, null], ['b', -2, 7, 0, 4, 3, 3, '#2fc07a'], ['b', -1, 9, 2, 1, 1, 1, '#d2ffe6']] },
    mirror: { body: [['b', -3, 11, 4, 6, 5, 2, STEEL2], ['b', -2, 12, 6, 4, 3, 1, '#bfe8ff'], ['b', -2, 14, 6, 1, 1, 1, WHITE]] },
    wind: { body: [['b', -10, 6, -6, 20, 22, 1, '#3a86c8'], ['m', -10, 6, -6, 2, 22, 1, '#bfe4ff'], ['b', -10, 6, -6, 20, 2, 1, '#bfe4ff'], ['m', -9, 27, -5, 4, 2, 8, '#3a86c8'], ['m', -6, 27, 3, 2, 1, 2, GOLD]] },
    dice: { head: [['m', -7, 21, 0, 1, 1, 1, GOLD], ['m', -8, 18, 0, 2, 3, 3, WHITE], ['m', -8, 19, 2, 1, 1, 1, RED]],
      pic: [['m', -5, 6, 1, 1, 3, 1, GOLD], ['m', -7, 0, 0, 5, 6, 4, WHITE], ['m', -6, 1, 3, 1, 1, 1, RED], ['m', -4, 4, 3, 1, 1, 1, RED], ['m', -5, 3, 3, 1, 1, 1, RED]] },
    boots: { body: [['m', -7, 0, -3, 6, 2, 10, GOLD], ['m', -7, 2, -3, 6, 3, 10, '#1f7a8c'], ['m', -7, 5, -3, 6, 5, 6, '#1f7a8c'], ['m', -7, 9, -3, 6, 1, 6, GOLD], ['m', -5, 6, 2, 2, 2, 1, GOLD]] },
    canteen: { body: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (i) { return ['b', 5 - i, 27 - i, 4, 2, 1, 1, LEATHER]; }).concat([['b', -7, 11, 4, 2, 6, 1, LEATHER], ['b', -8, 7, 3, 6, 5, 2, '#5f7a4a'], ['b', -6, 8, 5, 2, 3, 1, '#8fae74'], ['b', -6, 12, 3, 2, 1, 2, STEEL]]),
      pic: [['b', -4, 0, 0, 8, 8, 3, '#5f7a4a'], ['b', -2, 2, 3, 4, 4, 1, '#8fae74'], ['b', -1, 8, 0, 2, 2, 2, STEEL], ['m', -5, 4, 1, 1, 8, 1, LEATHER], ['b', -4, 12, 1, 8, 1, 1, LEATHER]] },
    glasses: { head: [['m', -5, 21, 6, 4, 4, 1, '#3a6ea8'], ['m', -4, 22, 6, 2, 2, 1, '#dff4ff'], ['b', -1, 23, 6, 2, 1, 1, '#3a6ea8'], ['m', -6, 23, 1, 1, 1, 6, '#3a6ea8']] },
    sevens: { socks: [['m', -6, 3, -3, 5, 9, 6, WHITE], ['m', -6, 10, -3, 5, 1, 6, RED], ['m', -6, 7, -3, 5, 1, 6, RED]],
      pic: [['m', -7, 0, -1, 6, 3, 8, WHITE], ['m', -7, 3, -1, 6, 8, 4, WHITE], ['m', -7, 9, -1, 6, 1, 4, RED], ['m', -6, 7, 2, 4, 1, 1, RED], ['b', 4, 4, 2, 1, 3, 1, RED], ['b', -4, 4, 2, 1, 3, 1, RED]] }
  };
  Wd.powerPic = function (id) { var p = Wd.POWERS[id]; return p.pic || p.hat || p.head || p.body; };
  function worn(look, part) { return (look.powers || []).reduce(function (o, id) { return o.concat(Wd.POWERS[id] && Wd.POWERS[id][part] || []); }, []); }

  var START = { hat: 'none', jacket: 'none', legs: 'none', face: 'none', boots: 'none' };
  /* A save from before the underpants keeps the clothes it started in. */
  Wd.keepOld = function (profile) {
    var had = { hat: 'bowler', jacket: 'coat', legs: 'grey', boots: 'brown' }, k;
    profile.wardrobe = profile.wardrobe || {}; profile.wears = profile.wears || {};
    for (k in had) { profile.wardrobe[k + '-' + had[k]] = true; if (!profile.wears[k]) profile.wears[k] = had[k]; }
  };

  Wd.has = function (profile, slot, id) {
    var it = Object.prototype.hasOwnProperty.call(Wd.ITEMS[slot] || {}, id) && Wd.ITEMS[slot][id];
    if (!it) return false;
    if (it.world) { var s = profile.sevens && profile.sevens[D.SEVEN_ORDER[it.world - 1]]; return !!(s && s.owned); }
    return !it.cost || !!(profile.wardrobe && profile.wardrobe[slot + '-' + id]);
  };
  /* What the player wears, with this journey's powers on top if a run is given; anything unknown or not owned falls back to the starting clothes. */
  Wd.look = function (profile, run) {
    var on = {}, k, w = profile.wears || {};
    for (k in START) on[k] = Wd.has(profile, k, w[k]) ? w[k] : START[k];
    if (run && run.trinkets.length) on.powers = run.trinkets.map(function (t) { return t.id; });
    return on;
  };
  Wd.wear = function (profile, slot, id) {
    if (!Wd.has(profile, slot, id)) return false;
    profile.wears = Wd.look(profile); profile.wears[slot] = id;
    return true;
  };
  /* Paid from the pocket first, then from the stash; the piece is kept forever. */
  Wd.buy = function (profile, run, slot, id) {
    var it = Wd.ITEMS[slot] && Wd.ITEMS[slot][id];
    if (!it || !it.cost || Wd.has(profile, slot, id)) return { ok: false, why: 'That is not for sale.' };
    var pocket = run && !run.over ? run.cash : 0, stash = profile.stash || 0, now = Math.min(pocket, it.cost);
    if (pocket + stash < it.cost) return { ok: false, why: 'You need ' + D.dollars(it.cost) + '. You have ' + D.dollars(pocket + stash) + '.' };
    if (now) run.cash -= now;
    profile.stash = stash - (it.cost - now);
    profile.wardrobe = profile.wardrobe || {}; profile.wardrobe[slot + '-' + id] = true;
    Wd.wear(profile, slot, id);
    return { ok: true };
  };

  Wd.lift = function (ops, dy) { return ops.map(function (p) { p = p.slice(); p[2] += dy; return p; }); };
  Wd.legOps = function (id) {
    var c = Wd.ITEMS.legs[id].cloth;
    if (c) return [['b', -4, 6, -2, 8, 3, 4, c], ['m', -4, 3, -2, 3, 4, 4, c]];
    return [['m', -4, 2, -2, 3, 5, 4, SKIN], ['b', -4, 6, -2, 8, 3, 4, WHITE], ['m', -4, 5, -2, 3, 1, 4, WHITE], ['b', -4, 8, -2, 8, 1, 4, '#c1272d'], ['m', -3, 6, 1, 1, 1, 1, '#e0485a'], ['m', -4, 7, -2, 1, 1, 1, '#e0485a']];   // white, with little red hearts
  };
  Wd.bootOps = function (id) { var b = Wd.ITEMS.boots[id]; if (!b.cloth) return [['m', -4, 0, -2, 3, 2, 6, SKIN], ['m', -4, 0, 3, 3, 1, 1, SKIN2], ['m', -4, 2, -2, 3, 2, 4, SKIN]]; return [['m', -5, 0, -2, 4, 1, 7, b.sole], ['m', -5, 1, -2, 4, 2, 7, b.cloth], ['m', -5, 3, -2, 4, 3, 4, b.cloth], ['m', -5, 5, -2, 4, 1, 4, b.sole]]; };
  Wd.jacketOps = function (id) {
    var j = Wd.ITEMS.jacket[id], sl = j.sleeve || j.cloth, o = [];
    if (id === 'none') return [['b', -5, 9, -3, 10, 9, 6, SKIN], ['b', -4, 14, 2, 8, 1, 1, SKIN2], ['b', 0, 11, 2, 1, 1, 1, SKIN2], ['m', -8, 10, -2, 3, 8, 4, SKIN]];
    if (j.cape) o.push(['b', -8, 3, -5, 16, 15, 1, j.cloth], ['b', -7, 3, -4, 14, 15, 1, j.cape]);
    o.push(['b', -5, 9, -3, 10, 9, 6, j.cloth], ['b', -2, 9, 2, 4, 9, 1, j.shirt || '#e9dcc0'], ['m', -3, 9, 2, 1, 9, 1, j.trim], ['b', -5, 9, -3, 10, 1, 6, j.trim], ['b', -1, 13, 3, 2, 4, 1, j.tie], ['m', -2, 16, 3, 1, 1, 1, j.tie],
      ['m', -8, 10, -2, 3, 8, 4, sl], ['m', -8, 10, -2, 3, 1, 4, j.trim]);
    if (j.robe) o.push(['b', -5, 2, -3, 10, 7, 6, j.robe], ['b', -5, 2, -3, 10, 1, 6, j.trim]);
    return o.concat(j.more || []);
  };
  /* Head only, or the whole figure. level = how drunk, 0-4. */
  Wd.headOps = function (look, level) {
    // a real face, but the eyes stay a secret: shaggy hair hangs over them. Below it a big nose, stubble and a crooked smile.
    var STUB = '#c08c68', o = [['b', -5, 21, -4, 10, 7, 9, SKIN], ['b', -4, 19, -3, 8, 1, 8, STUB], ['b', -5, 20, -4, 10, 2, 9, STUB], ['b', -3, 21, 4, 6, 1, 1, SKIN],
      ['b', -5, 23, 4, 10, 2, 1, SKIN2], ['b', -1, 22, 5, 2, 2, 1, '#f2c09a'], ['b', -1, 24, 5, 2, 1, 1, SKIN], ['b', -2, 20, 4, 3, 1, 1, '#7e3f30'], ['b', 1, 21, 4, 1, 1, 1, '#7e3f30'],
      ['b', -5, 21, -5, 10, 7, 3, HAIR], ['b', -5, 27, -4, 10, 1, 9, HAIR], ['m', -6, 23, -4, 1, 5, 4, HAIR], ['m', -6, 25, 0, 1, 3, 4, HAIR], ['m', -6, 22, 0, 1, 3, 2, SKIN2], ['m', -5, 22, 3, 1, 4, 2, HAIR2],
      ['b', -5, 25, 4, 10, 3, 1, HAIR], ['b', -4, 23, 4, 3, 2, 1, HAIR], ['b', 1, 23, 4, 3, 2, 1, HAIR], ['b', -4, 22, 4, 1, 1, 1, HAIR], ['b', 2, 22, 4, 1, 1, 1, HAIR], ['b', -3, 23, 4, 1, 3, 1, HAIR2], ['b', 0, 25, 4, 1, 2, 1, HAIR2], ['b', 3, 23, 4, 1, 3, 1, HAIR2],
      ['b', -5, 26, 5, 6, 2, 1, HAIR], ['b', 2, 26, 5, 3, 2, 1, HAIR]];
    if (level) o.push(['m', -4, 22, 4, 2, 1, 1, level > 2 ? '#e0604a' : '#e08a6c']);
    if (level > 1) o.push(['b', -1, 22, 5, 2, 1 + (level > 2), 1, level > 3 ? '#ff4a34' : '#d8553e']);
    var tall = worn(look, 'hat');
    return o.concat(Wd.ITEMS.face[look.face].ops, worn(look, 'head'), Wd.lift(tall.length ? tall : Wd.ITEMS.hat[look.hat].ops, 28));
  };
  /* The body is drawn larger than the head, so the head does not outgrow it: every edge moves out to the next whole voxel. */
  var GROW = [1.4, 1.55, 1.25];
  function edge(v, k) { return Math.sign(v) * Math.round(Math.abs(v) * k); }
  function grow(ops) {
    return ops.map(function (p) {
      p = p.slice();
      for (var i = 0; i < 3; i++) { var a = edge(p[1 + i], GROW[i]); p[4 + i] = edge(p[1 + i] + p[4 + i], GROW[i]) - a; p[1 + i] = a; }
      return p;
    });
  }
  Wd.SIZE = 0.066;                                             // one voxel of the figure in the room and on the main menu
  Wd.figure = function (look, level) {
    var suit = Wd.ITEMS.jacket[look.jacket].legs, legs = suit ? [['b', -4, 6, -2, 8, 3, 4, suit], ['m', -4, 3, -2, 3, 4, 4, suit]] : Wd.legOps(look.legs);
    var feet = grow(Wd.bootOps(look.boots)), socks = worn(look, 'socks');                // socks go into the boots, but over bare feet
    return grow(legs).concat(look.boots === 'none' ? feet.concat(socks) : socks.concat(feet), grow([['m', -8, 8, -2, 3, 2, 4, SKIN], ['b', -2, 18, -2, 4, 1, 4, SKIN2]].concat(Wd.jacketOps(look.jacket))), worn(look, 'body'), Wd.lift(Wd.headOps(look, level || 0), edge(19, GROW[1]) - 19));
  };
  if (isNode) module.exports = Wd; else root.MLC.Wardrobe = Wd;
})(typeof window !== 'undefined' ? window : globalThis);
