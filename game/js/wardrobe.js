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
  /* What the player wears; anything unknown or not owned falls back to the starting clothes. */
  Wd.look = function (profile) {
    var on = {}, k, w = profile.wears || {};
    for (k in START) on[k] = Wd.has(profile, k, w[k]) ? w[k] : START[k];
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
    return o.concat(Wd.ITEMS.face[look.face].ops, Wd.lift(Wd.ITEMS.hat[look.hat].ops, 28));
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
    return grow(legs.concat(Wd.bootOps(look.boots), [['m', -8, 8, -2, 3, 2, 4, SKIN], ['b', -2, 18, -2, 4, 1, 4, SKIN2]], Wd.jacketOps(look.jacket))).concat(Wd.lift(Wd.headOps(look, level || 0), edge(19, GROW[1]) - 19));
  };
  if (isNode) module.exports = Wd; else root.MLC.Wardrobe = Wd;
})(typeof window !== 'undefined' ? window : globalThis);
