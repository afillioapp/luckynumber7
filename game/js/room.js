/* My Lucky Card — the player's own voxel room, one click from the main menu. Everything you have won or bought stands in it, and every
   object opens its part of the game. ui.js lays a real button over each object (Room.spots), so keys and screen readers work too. */
(function (root) {
  'use strict';
  var T = root.THREE, D = root.MLC.Data, A = root.MLC.Art, V = root.MLC.Voxels, X = root.MLC.Pixel, S = root.MLC.Scene, Wd = root.MLC.Wardrobe, K = S.kit;
  var R = root.MLC.Room = {}, scene, camera, o = {}, L = null, built = null, state = null, dirty = true, time = 0, zoom = 0, hot = null, hop = 0, mx = 0, W = 1, H = 1, spots = [], calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var WOOD = '#7a4a28', WOOD2 = '#5a3319', WOOD3 = '#9a6438', GOLD = '#e9b44c', DARK = '#1a1014';

  /* Where things are, [x, y, z]; the back wall is z = 0 and the floor y = 0. `see` = the part of the wall that must fit the screen. */
  var LAYOUTS = {
    wide: { see: [13.6, 8.7], eye: 5.2, look: 3.05, wall: 7.7, logo: [0, 6.35, 0.1, 0.1], shelf: [-5.25, 0], ladies: [0, 4.75], map: [-0.95, 3.05], cups: [4.75, 5.15], desk: [-1.35, 0, 1.0], rack: [2.75, 0], door: [4.45, 0], me: [1.3, 0, 2.6], portal: [5.88, 0.1, 0.35, 0.78, 1.7], rug: [1.2, 2.6] },
    tall: { see: [6.9, 14.4], eye: 8, look: 4.2, wall: 12.6, logo: [0, 10.3, 0.1, 0.062], shelf: [-1.8, 0], ladies: [0, 9.35], map: [-1.05, 7.35], cups: [2.05, 7.0], desk: [-0.72, 0, 3.6], rack: [1.0, 0], door: [2.65, 0], me: [2.0, 0, 3.2], rug: [0.6, 3.4], portal: [2.62, 4.25, 0.3, 0.72, 1.12] }
  };
  /* The main menu: the same things in a house cut open from the cellar to the roof. BASE, 0 and UP are its floors. */
  var BASE = -4.9, UP = 6.15, TOP = 10.8, DEEP = 4.8;
  LAYOUTS.house = { house: true, see: [21.4, 22.4], eye: 4.8, look: 4.25, wall: 7.7, small: 1.35, shelf: [-6.2, 0], ladies: [-2.95, UP + 3.35], map: [-1.7, 3.75], cups: [2.05, 3.55], desk: [2.7, 0, 2.1], desk2: [2.5, UP, 1.0], rack: [5.75, UP], door: [4.1, BASE], me: [0, 0, 0],
    portal: [-3.2, BASE + 0.1, 0.35, 1.25, 1.85], on: { decks: [1.75, 1.36, 2.1], help: [3.6, 1.36, 2.15], cursors: [1.75, UP + 1.36, 1.1], dicky: [3.15, UP + 1.36, 1.0] } };
  /* Where he can be found with a glass: [x, y, z], which way he faces, and what he drinks. */
  var HAUNTS = [
    { at: [-0.35, BASE, 2.6], turn: -0.55, drink: ['mug', '#e9a83a'] },            // telling the portal about his day
    { at: [-3.1, 0.55, 0.95], turn: 0.15, drink: ['glass', '#c8742a'] },              // behind his own bar
    { at: [0.15, 0, 2.9], turn: -0.5, drink: ['mug', '#e9a83a'] },                 // at the bar
    { at: [5.2, 0, 2.2], turn: -0.6, drink: ['chalice', '#a3202c'] },              // at the card table, against nobody
    { at: [0.35, UP, 2.7], turn: 0.3, drink: ['bottle', '#4f9a4a'] },              // in the bedroom, in front of the ladies
    { at: [-3.1, UP + 1.02, 1.75], bed: true, drink: ['bottle', '#c8742a'] }       // in bed, still not asleep
  ];
  var haunt = -1;
  var LETTER = { M: '#...# ##.## #.#.# #.#.# #...# #...# #...#', Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', L: '#.... #.... #.... #.... #.... #.... #####', U: '#...# #...# #...# #...# #...# #...# .###.',
    C: '.#### #.... #.... #.... #.... #.... .####', K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#', A: '.###. #...# #...# ##### #...# #...# #...#', R: '####. #...# #...# ####. #.#.. #..#. #...#', D: '####. #...# #...# #...# #...# #...# ####.', S: '.#### #.... #.... .###. ....# ....# ####.', O: '.###. #...# #...# #...# #...# #...# .###.', N: '#...# ##..# #.#.# #..## #...# #...# #...#' };
  /* Words built from cubes: { ops, w } */
  R.lettering = function (text, a, b, c) {
    var ops = [], x = 0;
    text.split('').forEach(function (l) {
      if (l === ' ') { x += 4; return; }
      LETTER[l].split(' ').forEach(function (r, y) { for (var k = 0; k < 5; k++) if (r.charAt(k) === '#') ops.push(['b', x + k, 6 - y, 0, 1, 1, 3, y < 2 ? a : y < 5 ? b : c]); });
      x += 6;
    });
    return { ops: ops, w: x - 1 };
  };

  function owned(w) { var s = state.sevens && state.sevens[D.SEVEN_ORDER[w - 1]]; return !!(s && s.owned); }
  function add(g, name, ops, size, x, y, z, ry) { var m = K.model(g, name, size, o.mat, x, y, z, ops); if (ry) m.rotation.y = ry; return m; }
  function flat(g, cv, w, h, x, y, z) {
    var m = new T.Mesh(o.quad, new T.MeshLambertMaterial({ map: K.canvasTex(cv, true) }));
    m.scale.set(w, h, 1); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m;
  }
  var SMALL = /^(decks|help|cursors|dicky|achievements)$/;
  /* One clickable thing: its own group (so it can hop when pointed at) and the box its button covers. */
  function thing(act, label, x, y, z, w, h, data) {
    var g = new T.Group(), k = L.small && SMALL.test(act) ? L.small : 1; g.position.set(x, y, z); g.scale.setScalar(k); o.things.add(g);
    spots.push({ act: act, label: label, g: g, w: w * k, h: h * k, k: k, data: data || '' });
    return g;
  }
  function frame(g, w, h, c) { var q = 0.07, a = Math.round(w / q / 2), b = Math.round(h / q / 2); add(g, 'frame' + a + b + c, [['b', -a - 1, -b - 1, 0, 2 * a + 2, 1, 2, c], ['b', -a - 1, b, 0, 2 * a + 2, 1, 2, c], ['b', -a - 1, -b, 0, 1, 2 * b, 2, c], ['b', a, -b, 0, 1, 2 * b, 2, c]], q, 0, 0, 0); }

  function planks(w, h, a, b, upright) {
    var c = K.smallCanvas(w, h), x = c.getContext('2d'), i, j, col = new T.Color();
    for (i = 0; i < (upright ? w : h); i++) for (j = 0; j < (upright ? h : w); j++) {
      var board = Math.floor(i / 8), seam = i % 8 === 0 || (j + board * 23) % 60 === 0, n = Math.sin(board * 91.7) * 0.09 + (Math.random() - 0.5) * 0.09;
      col.set(seam ? b : a).multiplyScalar(1 + n); x.fillStyle = '#' + col.getHexString();
      if (upright) x.fillRect(i, j, 1, 1); else x.fillRect(j, i, 1, 1);
    }
    return c;
  }

  function init() {
    scene = new T.Scene(); camera = new T.PerspectiveCamera(); o.mat = K.vox(); o.quad = new T.PlaneGeometry(1, 1);
    scene.add(new T.HemisphereLight(0xffe2bf, 0x4a3050, 1.7));
    var s = o.sun = new T.SpotLight(0xffc987, 3.4, 0, 0.9, 0.7, 0); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.002; scene.add(s, s.target);
    o.moon = new T.DirectionalLight(0x7f9cff, 0.5); o.moon.position.set(-6, 6, 8); scene.add(o.moon);
    o.fixed = new T.Group(); o.things = new T.Group(); scene.add(o.fixed, o.things);
    root.addEventListener('pointermove', function (e) { mx = e.clientX / root.innerWidth * 2 - 1; });
  }

  function empty(g) { while (g.children.length) { var m = g.children[0]; g.remove(m); if (m.children.length) empty(m); if (m.material && m.material !== o.mat && m.material !== o.signMat) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } } }

  function build() {
    empty(o.things); empty(o.fixed); spots = []; dirty = false; built = L;
    var f = o.fixed, ops, i, g, look = Wd.look(state), run = state.run && !state.run.over ? state.run : null;
    if (L.house) shell(f); else {
    flat(f, planks(400, 200, '#6b3f3a', '#472724', true), 40, 20, 0, 10, 0);
    var fl = flat(f, planks(400, 160, '#8a5a34', '#5a3519'), 40, 16, 0, 0, 8); fl.rotation.x = -Math.PI / 2;
    add(f, 'skirting', [['b', -160, 0, 0, 320, 3, 1, WOOD2], ['b', -160, 3, 0, 320, 1, 1, WOOD3]], 0.12, 0, 0, 0);
    add(f, 'rail', [['b', -160, 0, 0, 320, 2, 2, WOOD2]], 0.12, 0, L.wall, 0);
    // rug
    add(f, 'rug', [['b', -28, 0, -11, 56, 1, 22, '#8d2230'], ['b', -26, 0, -9, 52, 1, 18, GOLD], ['b', -25, 0, -8, 50, 1, 16, '#6b1a2c'], ['b', -6, 0, -3, 12, 1, 6, GOLD], ['b', -5, 0, -2, 10, 1, 4, '#8d2230'], ['m', -16, 0, -2, 4, 1, 4, GOLD]], L === LAYOUTS.tall ? 0.075 : 0.1, L.rug[0], -0.05, L.rug[1]);
    // the sign
    var word = R.lettering('MY LUCKY CARD', '#fff0b0', '#f2bd4a', '#d08a2a');
    var sign = add(f, 'sign', word.ops, L.logo[3] * 1.0, 0, L.logo[1], L.logo[2]); sign.position.x = -word.w * L.logo[3] / 2; sign.material = o.signMat = o.signMat || new T.MeshBasicMaterial({ vertexColors: true }); sign.castShadow = true;
    }

    // the cabinet: one shelf for each world, one place for each bottle
    g = thing('shelf', 'Bottles', L.shelf[0], L.shelf[1], 0, 2.75, 5.5);
    ops = [['b', -20, 0, 0, 40, 78, 1, WOOD2], ['m', -21, 0, 0, 2, 80, 9, WOOD], ['b', -22, 78, 0, 44, 2, 10, WOOD3]];
    for (i = 0; i <= 7; i++) ops.push(['b', -20, i * 11, 0, 40, 1, 9, WOOD3]);
    add(g, 'cabinet', ops, 0.07, 0, 0, 0);
    D.WORLDS.forEach(function (w, r) {
      w.bars.forEach(function (b, k) {
        var v = state.bottles && state.bottles[w.id + '-' + (k + 1)], sh = A.SHELF[w.id], bx = (k - 3) * 0.375, by = (6 - r) * 0.77 + 0.07;
        if (v) add(g, 'v' + w.id + k + Math.round((v.fill || 0.5) * 9) + !!v.ltd, V.vessel(sh.shapes[k], sh.colors[k], v.fill || 0.5, v.ltd), 0.045, bx, by, 0.34);
        else add(g, 'ring', [['b', -2, 0, -2, 4, 1, 4, '#4a2a16']], 0.045, bx, by, 0.34);
      });
    });

    // the seven ladies
    g = thing('ladies', 'The Sevens', L.ladies[0], L.ladies[1], 0.02, 6.3, 1.3);
    D.SEVEN_ORDER.forEach(function (id, k) {
      var p = new T.Group(); p.position.x = (k - 3) * 0.9; p.rotation.z = Math.sin(k * 5) * 0.025; g.add(p);
      frame(p, 0.7, 1.05, owned(k + 1) ? GOLD : '#4a3a34');
      flat(p, R.seven(id, state.sevens && state.sevens[id]), 0.7, 1.05, 0, 0, 0.05);
    });

    // the map: worlds you can reach are lit
    var reach = run ? run.reachW : 1; D.WORLDS.forEach(function (w) { if (owned(w.id)) reach = Math.max(reach, w.id + 1); });
    g = thing(run ? 'continue' : 'new', run ? 'Continue the journey' : 'Start the journey', L.map[0], L.map[1], 0.02, 3.3, 1.75);
    frame(g, 3.3, 1.7, WOOD3); flat(g, worldMap(reach, run ? run.world : 0), 3.3, 1.7, 0, 0, 0.05);

    // trophies: one for every six achievements
    g = thing('achievements', 'Achievements', L.cups[0], L.cups[1], 0, 1.75, 1.1);
    add(g, 'ledge', [['b', -12, -1, 0, 24, 1, 7, WOOD3], ['m', -10, -3, 0, 1, 2, 5, WOOD2]], 0.07, 0, -0.35, 0);
    var got = Object.keys(state.ach || {}).length;
    for (i = 0; i < 4; i++) { var on = got >= [1, 10, 25, 47][i]; add(g, 'cup' + on, [['b', -2, 0, -2, 4, 1, 4, DARK], ['b', -1, 1, -1, 2, 2, 2, on ? GOLD : '#3a2a26'], ['b', -2, 3, -2, 4, 4, 4, on ? '#ffd76a' : '#46342e'], ['m', -3, 4, -1, 1, 2, 2, on ? GOLD : '#3a2a26']], i === 3 ? 0.085 : 0.065, (i - 1.5) * 0.42, -0.35, 0.25); }

    // the desk
    var dx = L.desk[0], dz = L.desk[2], top = 1.36, on2 = L.on || { decks: [dx - 1.35, top, dz + 0.05], help: [dx - 0.35, top, dz + 0.1], cursors: [dx + 0.42, top, dz + 0.12], dicky: [dx + 1.35, top, dz] };
    function put(act, label, w, h) { var p = on2[act]; return thing(act, label, p[0], p[1], p[2], w, h); }
    [L.desk, L.desk2].forEach(function (d) { if (!d) return; g = new T.Group(); g.position.set(d[0], d[1], d[2]); f.add(g);
    add(g, 'desk', [['b', -26, 15, -7, 52, 2, 14, WOOD3], ['m', -25, 0, -6, 3, 15, 3, WOOD2], ['m', -25, 0, 3, 3, 15, 3, WOOD2], ['b', -22, 11, 4, 44, 4, 1, WOOD], ['m', -13, 12, 5, 2, 1, 1, GOLD]], 0.08, 0, 0, 0); });
    g = put('decks', 'Card decks', 1.05, 0.55);
    for (i = 0; i < 7; i++) {
      var open = A.deckUnlocked(i + 1), dk = open ? A.deckFor(i + 1) : A.worldDeck(i + 1), c = dk.back, c2 = dk.back2;
      add(g, 'deck' + c + c2, [['b', -3, 0, -4, 6, 3, 8, '#e9dcc0'], ['b', -3, 3, -4, 6, 1, 8, c], ['b', -1, 3, -2, 2, 1, 4, c2]], 0.05, (i % 4 - 1.5) * 0.36 + (i > 3 ? 0.16 : 0), i > 3 ? 0.2 : 0, 0, Math.sin(i * 7) * 0.2);
    }
    g = put('help', 'How to play', 0.75, 0.4);
    add(g, 'book', [['b', -6, 0, -4, 12, 1, 9, '#2f5f8a'], ['b', -5, 1, -3, 5, 1, 7, '#f6ecd6'], ['b', 0, 1, -3, 5, 1, 7, '#fffaf0'], ['b', -4, 2, -2, 3, 0, 1, DARK], ['m', -4, 1, -1, 3, 1, 1, '#a89878'], ['m', -4, 1, 1, 3, 1, 1, '#a89878']], 0.055, 0, 0, 0, 0.12);
    g = put('cursors', L.house ? 'Cursors' : 'Mouse cursors', 0.6, 0.4);
    add(g, 'mouse', [['b', -2, 0, -4, 5, 2, 7, '#d8d2c4'], ['b', -1, 2, -3, 3, 1, 5, '#e9e4d8'], ['b', 0, 2, -4, 1, 1, 3, '#8a3a2a'], ['b', 0, 0, -8, 1, 1, 4, DARK]], 0.055, 0, 0, 0, -0.3);
    // Dicky's bowl
    g = put('dicky', 'Dicky', 1.1, 1.0); o.bowl = g;
    o.fish = new T.Group(); o.fish.position.y = 0.42; g.add(o.fish);
    var lit = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color('#ff5a00'), emissiveIntensity: 0.4 });
    K.model(o.fish, 'fish', 0.035, lit); o.tail = new T.Group(); o.tail.position.x = -0.18; o.fish.add(o.tail); K.model(o.tail, 'tail', 0.035, lit);
    add(o.fish, 'fisheye', [['b', 0, 0, 0, 2, 2, 1, '#ffffff'], ['b', 1, 0, 0, 1, 1, 1, DARK]], 0.04, 0.1, 0.02, 0.1);
    add(g, 'gravel', [['b', -6, 0, -5, 12, 1, 10, '#c9a35a'], ['b', -4, 1, -3, 1, 4, 1, '#3f9a4a'], ['b', -5, 1, -2, 1, 3, 1, '#57b85f'], ['b', 4, 1, -3, 1, 5, 1, '#3f9a4a']], 0.06, 0, 0, 0);
    K.model(g, 'bowlWater', 0.06, K.clear('#5cc4ff', 0.25), 0, 0, 0, [['b', -7, 1, -6, 14, 10, 12, '#7fd0ff']]);
    K.model(g, 'bowlGlass', 0.06, K.clear('#f2fbff', 0.16), 0, 0, 0, [['b', -8, 0, -7, 16, 13, 14, '#e6f6ff']]);

    // the hanger, with everything you own on it; the boots under it
    g = thing('player', 'Clothes', L.rack[0], L.rack[1], 0.5, 1.9, 4.1, 'jacket');
    add(g, 'rack', [['m', -13, 0, -4, 2, 1, 8, WOOD2], ['m', -13, 0, -1, 2, 40, 2, WOOD], ['b', -13, 38, -1, 26, 2, 2, WOOD3], ['b', -14, 47, -5, 28, 1, 8, WOOD3], ['m', -13, 40, -5, 1, 7, 1, WOOD2]], 0.075, 0, 0, 0);
    var mine = Object.keys(Wd.ITEMS.jacket).filter(function (id) { return id !== 'none' && Wd.has(state, 'jacket', id) && id !== look.jacket; }), hats = Object.keys(Wd.ITEMS.hat).filter(function (id) { return id !== 'none' && Wd.has(state, 'hat', id) && id !== look.hat; });
    mine.slice(-6).forEach(function (id, k, all) { add(g, 'hung' + id, Wd.lift(Wd.jacketOps(id), -18).concat([['b', 0, 0, 0, 1, 2, 1, GOLD]]), 0.075, (k - (all.length - 1) / 2) * 0.27, 2.75, 0, all.length > 1 ? 1.05 : 0.25); });
    if (!mine.length) add(g, 'hook', [['b', 0, -2, 0, 1, 3, 1, GOLD], ['b', -5, -3, 0, 11, 1, 1, WOOD3]], 0.075, 0, 2.85, 0);
    hats.slice(-3).forEach(function (id, k, all) { add(g, 'hat' + id, Wd.ITEMS.hat[id].ops, 0.05, (k - (all.length - 1) / 2) * 0.66, 3.6, 0); });
    g = thing('player', 'Boots', L.rack[0], L.rack[1], 1.35, 1.7, 0.55, 'boots');
    var boots = Object.keys(Wd.ITEMS.boots).filter(function (id) { return id !== 'none' && Wd.has(state, 'boots', id) && id !== look.boots; });
    if (!boots.length) add(g, 'mat', [['b', -9, 0, -3, 18, 1, 6, '#4a5a48']], 0.07, 0, -0.03, 0);
    boots.forEach(function (id, k) { add(g, 'boots' + id, Wd.bootOps(id), 0.055, (k - (boots.length - 1) / 2) * 0.62, 0, 0, 0.3); });

    // the door to the endless night
    var shut = !root.MLC.Engine.endlessOpen(state);
    g = thing('endless', shut ? 'Endless (locked)' : 'Endless night', L.door[0], L.door[1], 0, 1.5, 3.7);
    add(g, 'door', [['b', -10, 0, 0, 20, 47, 1, WOOD2], ['b', -8, 0, 1, 16, 45, 1, '#3f5a6a'], ['b', -6, 24, 2, 12, 17, 1, '#2f4450'], ['b', -5, 25, 2, 10, 15, 1, '#141a3a'], ['b', -6, 4, 2, 12, 15, 1, '#36505e'], ['b', 5, 21, 2, 2, 2, 2, GOLD],
      ['b', 0, 34, 3, 3, 3, 1, '#fff0b0'], ['b', -4, 37, 3, 1, 1, 1, '#ffffff'], ['b', -2, 29, 3, 1, 1, 1, '#ffffff'], ['b', 3, 27, 3, 1, 1, 1, '#ffffff'], ['b', -1, 25, 3, 1, 15, 1, '#2f4450']], 0.075, 0, 0, 0);

    if (shut) add(g, 'lock', [['b', -9, 19, 3, 18, 2, 1, '#8a8a92'], ['b', -3, 14, 3, 6, 7, 3, GOLD], ['b', -2, 21, 4, 1, 3, 1, '#c9c9d2'], ['b', 1, 21, 4, 1, 3, 1, '#c9c9d2'], ['b', -2, 24, 4, 4, 1, 1, '#c9c9d2'], ['b', -1, 16, 6, 1, 3, 1, DARK]], 0.075, 0, 0, 0);

    // the portal, tucked in the corner behind a sheet that very nearly hides it (about a tenth shows): a ring, two swirls turning against each other, and sparks that get out
    var pt = L.portal, rx = pt[3], ry = pt[4], q = 0.09, ring = [], seen = {};
    g = thing('portal', 'Time portal', pt[0], pt[1], pt[2], rx * 2, ry * 2);
    for (i = 0; i < 240; i++) {
      var an = i / 240 * Math.PI * 2, ex = Math.round(Math.cos(an) * rx / q), ey = Math.round((Math.sin(an) * ry + ry) / q), id = ex + ',' + ey;
      if (!seen[id]) { seen[id] = 1; ring.push(['b', ex - 1, ey - 1, 0, 2, 2, 3, ['#7a5cff', '#54d6ff', '#c9a4ff', '#3a2a9a'][(ex * 7 + ey * 3 & 1023) % 4]]); }
    }
    add(g, 'portal' + rx, ring, q, 0, 0, 0).material = o.signMat;
    o.swirl = [0, 1].map(function (n) {
      var hold = new T.Group(), m = new T.Mesh(o.quad, new T.MeshBasicMaterial({ map: K.canvasTex(swirl(n), true), transparent: true, depthWrite: false }));
      hold.position.set(0, ry, 0.05 + n * 0.06); hold.scale.set(rx * 2, ry * 2, 1); hold.add(m); g.add(hold); return m;
    });
    var hung = [], cols = Math.round(rx * 2.15 / 0.07), long = Math.round(ry * 1.92 / 0.07), x0 = -Math.round(cols * 0.5);
    for (i = 0; i < cols; i++) {                               // folds, a torn hem, and patches where it has burned through before
      var fold2 = [0, 1, 1, 0, -1][i % 5], end = long - [0, 2, 1, 3, 0, 4, 2][i % 7] - Math.round(i * 0.12), tone = ['#8f7f6a', '#a8977e', '#bbaa90', '#a8977e', '#7d6e5c'][i % 5];
      hung.push(['b', x0 + i, -end, 1 + fold2, 1, end, 1, tone], ['b', x0 + i, -end, 1 + fold2, 1, 1, 1, '#6b5c4c']);
      if (i > 2 && i < 8) hung.push(['b', x0 + i, -12, 1 + fold2, 1, 6, 1, i % 2 ? '#8d2230' : '#a3323e']);
      if (i > cols - 8 && i < cols - 3) hung.push(['b', x0 + i, -long + 9, 1 + fold2, 1, 5, 1, i % 2 ? '#3f6a7a' : '#4f7d8d']);
    }
    hung.push(['b', x0 - 1, -1, 0, 2, 2, 4, GOLD], ['b', x0 + cols - 2, -1, 0, 2, 2, 4, GOLD]);
    o.cloth = new T.Group(); o.cloth.position.set(0, ry * 2 + 0.12, 0.28); o.cloth.rotation.z = -0.07; g.add(o.cloth); add(o.cloth, 'cloth' + rx, hung, 0.07, 0, 0, 0);
    var leak = new T.PointLight(0x6a8cff, L.house ? 26 : 6, L.house ? 9 : 5, 1.6); leak.position.set(L.house ? 0 : -rx * 1.5, ry * (L.house ? 1.2 : 0.5), L.house ? 1.6 : 0.35); g.add(leak);
    if (L === LAYOUTS.wide) { var side = flat(f, planks(200, 200, '#5c3531', '#3d211e', true), 20, 20, 7.0, 10, 10); side.rotation.y = -Math.PI / 2; }      // the wall that makes it a corner
    o.sparks = []; for (i = 0; i < 14; i++) { var sp = add(f, 'spark' + i % 2, [['b', 0, 0, 0, 1, 1, 1, i % 2 ? '#9fe8ff' : '#c9a4ff']], 0.09, 0, 0, 0); sp.material = o.signMat; sp.castShadow = false; o.sparks.push(sp); }

    // you
    var at = L.house && HAUNTS[haunt]; if (at) L.me = at.at;
    g = thing('player', D.HERO.name, L.me[0], L.me[1], L.me[2], at && at.bed ? 3.3 : 1.5, at && at.bed ? 1 : 3.3); o.me = new T.Group(); g.add(o.me); o.arm = null;
    var body = Wd.figure(look, at ? 2 : 0), z = Wd.SIZE, me = 'me' + JSON.stringify(look);
    if (!at) add(o.me, me, body, z, 0, 0, 0);
    else {                                      // his right arm is cut loose at the shoulder, so that he can lift the glass
      add(o.me, me + 'armless', body.concat([['b', 7, 12, -3, 4, 16, 6, null]]), z, 0, 0, 0);
      o.arm = new T.Group(); o.arm.rotation.order = 'ZXY'; o.arm.position.set(9 * z, 26 * z, 0); o.me.add(o.arm);
      add(o.arm, me + 'arm', body.concat([['b', -40, -9, -30, 47, 90, 60, null], ['b', 7, -9, -30, 40, 21, 60, null], ['b', 7, 28, -30, 40, 60, 60, null], ['b', 7, 12, -30, 40, 16, 27, null], ['b', 7, 12, 3, 40, 16, 40, null], ['b', 11, 12, -3, 40, 16, 6, null]]), z, -9 * z, -26 * z, 0);
      o.glass = new T.Group(); o.glass.position.set(0, -14 * z, 0.1); o.arm.add(o.glass); add(o.glass, 'sip' + at.drink, V.vessel(at.drink[0], at.drink[1], 0.8), 0.055, 0, -0.16, 0.06);
      if (at.bed) { o.me.rotation.order = 'YXZ'; g.children[0].position.x = 1.6; }
    }

    if (L.house) { o.sun.position.set(3, 7, 30); o.sun.target.position.set(0, L.look, 0); } else { o.sun.position.set(L.look > 3.5 ? 1 : 1.5, L.wall + 1, 9); o.sun.target.position.set(0, L.look * 0.7, 0); }
    o.sun.angle = L.house ? 0.55 : 0.9; o.sun.intensity = L.house ? 1.9 : 3.4; o.sun.target.updateMatrixWorld();
  }
  /* ---- the house itself ---- */
  function sky() {                                                        // sunset, in bands
    var c = K.smallCanvas(256, 144), x = c.getContext('2d'), B = ['#1a1240', '#26164e', '#3a1c5c', '#582464', '#7d2e62', '#a63f58', '#cf5a49', '#ec8044', '#fbab55', '#ffd27a'], i, n, y;
    B.forEach(function (b, k) { x.fillStyle = b; x.fillRect(0, Math.round(k * k * 0.55 + k * 6), 256, 144); });
    for (n = 1; n < B.length; n++) { y = Math.round(n * n * 0.55 + n * 6); x.fillStyle = B[n]; for (i = 0; i < 256; i += 2) { x.fillRect(i, y - 1, 1, 1); if (i % 4) x.fillRect(i + 1, y - 2, 1, 1); } }
    x.fillStyle = '#fff4d8'; for (i = 0; i < 70; i++) x.fillRect((i * 67) % 256, (i * i * 13) % 42, 1, 1);
    [[196, 78, 13, '#ffe08a'], [196, 78, 10, '#fff3c0']].forEach(function (s) { x.fillStyle = s[3]; for (y = -s[2]; y <= s[2]; y++) { var w = Math.round(Math.sqrt(s[2] * s[2] - y * y)); x.fillRect(s[0] - w, s[1] + y, w * 2, 1); } });
    x.fillStyle = '#ec8044'; [[30, 62, 46], [178, 72, 40], [190, 82, 44]].forEach(function (q) { x.fillRect(q[0], q[1], q[2], 1); x.fillRect(q[0] + 6, q[1] + 1, q[2] - 14, 1); });
    return c;
  }
  function dirt(w, h, stones) {
    var c = K.smallCanvas(w, h), x = c.getContext('2d'), i, a, b, s; x.fillStyle = '#4a2a24'; x.fillRect(0, 0, w, h);
    for (i = 0; i < w * h / 9; i++) { x.fillStyle = i % 3 ? 'rgba(20,8,14,0.25)' : 'rgba(190,110,70,0.16)'; x.fillRect(Math.random() * w | 0, Math.random() * h | 0, 2, 1); }
    for (i = 0; i < stones; i++) { a = i * 71 % w; b = 6 + i * i * 13 % h; s = 2 + i % 3; x.fillStyle = '#6d4a42'; x.fillRect(a, b, s + 2, s); x.fillStyle = '#8a6458'; x.fillRect(a, b, s + 1, 1); }
    return c;
  }
  function bricks(w, h) {
    var c = K.smallCanvas(w, h), x = c.getContext('2d'), r, k, col = new T.Color(); x.fillStyle = '#221c2c'; x.fillRect(0, 0, w, h);
    for (r = 0; r * 7 < h; r++) for (k = -1; k * 14 < w; k++) { col.set('#4a4258').multiplyScalar(0.85 + Math.abs(Math.sin(r * 12.9 + k * 78.2)) * 0.35); x.fillStyle = '#' + col.getHexString(); x.fillRect(k * 14 + (r % 2) * 7, r * 7, 13, 6); }
    return c;
  }
  function shell(f) {
    var q = 0.2, d = DEEP / q, i, g, t, w = 16.6;
    var back = new T.Mesh(o.quad, new T.MeshBasicMaterial({ map: K.canvasTex(sky(), true) })); back.position.set(0, 14, -34); back.scale.set(150, 84, 1); f.add(back);
    var land = flat(f, dirt(300, 90, 0), 150, 34, 0, 0, -17); land.rotation.x = -Math.PI / 2; land.position.y = -0.02; land.material.color.set('#ffb98a').multiplyScalar(2.4);
    [-1, 1].forEach(function (s) {                                         // the ground beside the house, cut open like the house
      flat(f, dirt(200, 90, 34), 40, 18, s * (w / 2 + 20.2), -9, DEEP); t = flat(f, dirt(200, 24, 0), 40, DEEP, s * (w / 2 + 20.2), -0.01, DEEP / 2); t.rotation.x = -Math.PI / 2; t.material.color.set('#ffb98a').multiplyScalar(2.4);
    });
    flat(f, dirt(110, 60, 20), w + 1, 12, 0, BASE - 6.3, DEEP);
    // three rooms: stone, green and wine red
    flat(f, bricks(162, 49), w, -BASE, 0, BASE / 2, 0); flat(f, planks(162, 60, '#4c5a44', '#334031', true), w, UP, 0, UP / 2, 0.001); flat(f, planks(162, 48, '#6b3f4a', '#4a2733', true), w, TOP - UP, 0, (UP + TOP) / 2, 0.002);
    [[BASE, '#5a5264', '#3a3444'], [0, '#8a5a34', '#5a3519'], [UP, '#9a6438', '#643c1e']].forEach(function (r) { t = flat(f, planks(162, 48, r[1], r[2]), w, DEEP, 0, r[0] + 0.02, DEEP / 2); t.rotation.x = -Math.PI / 2; });
    var slab = function (y, c, c2) { add(f, 'slab' + c, [['b', -42, -2, 0, 84, 2, d, c], ['b', -42, -2, d, 84, 1, 1, c2], ['b', -42, -1, d, 84, 1, 1, WOOD3]], q, 0, y, 0); };
    slab(0, WOOD, WOOD2); slab(UP, WOOD, WOOD2); slab(TOP + 0.3, WOOD, WOOD2); add(f, 'footing', [['b', -43, -2, 0, 86, 2, d + 1, '#5a5264']], q, 0, BASE, 0);
    var up = Math.round((TOP + 0.3) / q), down = Math.round(-BASE / q);
    add(f, 'walls', [['m', -43, 0, 0, 2, up, d + 1, WOOD], ['m', -43, -down, 0, 2, down, d + 1, '#5a5264']].concat([4, 12, 20, 28, 36, 44, 52].map(function (y) { return ['m', -43, y, 0, 2, 1, d + 1, WOOD2]; })), q, 0, 0, 0);
    var tiles = []; for (i = 0; i < 12; i++) tiles.push(['b', -46 + i * 4, i, -1, 92 - i * 8, 1, d + 3, i % 2 ? '#8a2f2a' : '#a63f34'], ['m', -46 + i * 4, i, d + 1, 3, 1, 2, '#c9584a']);
    add(f, 'roof', tiles, q, 0, TOP + 0.3, 0); add(f, 'chimney', [['b', -3, 0, -3, 6, 16, 6, '#7a4a42'], ['b', -4, 14, -4, 8, 2, 8, '#94605a']], q, 5.3, TOP + 0.5, 2.2);
    g = new T.Group(); g.position.set(0, TOP + 1.35, DEEP + 0.4); f.add(g); add(g, 'attic', [['b', -5, -4, 0, 10, 8, 1, WOOD2], ['b', -4, -3, 1, 8, 6, 1, '#ffcf6a'], ['b', -4, 0, 2, 8, 1, 1, WOOD2], ['b', -1, -3, 2, 1, 6, 1, WOOD2]], 0.14, 0, 0, 0).material = o.signMat = o.signMat || new T.MeshBasicMaterial({ vertexColors: true });
    // cellar: barrels, crates and the ladder out
    var barrel = [['b', -3, 0, -3, 6, 9, 6, WOOD], ['b', -4, 1, -2, 8, 7, 4, WOOD], ['b', -2, 1, -4, 4, 7, 8, WOOD], ['b', -4, 2, -3, 8, 1, 6, '#3a3a44'], ['b', -4, 6, -3, 8, 1, 6, '#3a3a44']];
    [[1.3, 0, 0.8], [2.45, 0, 0.75], [1.85, 1.3, 0.75], [-7.2, 0, 1.2], [-6.9, 0, 3.6]].forEach(function (p) { add(f, 'barrel', barrel, 0.14, p[0], BASE + p[1], p[2]); });
    var rungs = [['m', -4, 0, 0, 1, 34, 1, WOOD3]]; for (i = 2; i < 34; i += 3) rungs.push(['b', -3, i, 0, 6, 1, 1, WOOD2]); add(f, 'ladder', rungs, 0.14, 6.9, BASE, 0.3);
    // ground floor: the bar and its stools, the front door, a lamp over the cards
    add(f, 'bar', [['b', -16, 0, -4, 32, 10, 8, WOOD2], ['b', -18, 10, -5, 36, 1, 10, WOOD3], ['m', -14, 2, 4, 12, 6, 1, WOOD], ['b', -16, 1, 5, 32, 1, 1, GOLD]], 0.13, -2.5, 0, 2.2);
    [['mug', '#e9a83a', -4.1], ['glass', '#c8742a', -3.3], ['bottle', '#4f9a4a', -1.5]].forEach(function (p) { add(f, 'bar' + p[0], V.vessel(p[0], p[1], 0.7), 0.06, p[2], 1.43, 2.3); });
    [-3.9, -2.5, -1.1].forEach(function (x) { add(f, 'stool', [['b', -3, 6, -3, 6, 1, 6, '#8d2230'], ['b', -1, 0, -1, 2, 6, 2, WOOD2], ['b', -2, 0, -2, 4, 1, 4, WOOD2]], 0.13, x, 0, 3.6); });
    add(f, 'front', [['m', -8, 0, 0, 1, 30, 2, WOOD3], ['b', -8, 30, 0, 16, 1, 2, WOOD3], ['b', -7, 0, 0, 14, 30, 1, '#ec8044'], ['b', -7, 0, 1, 14, 6, 1, '#7a3560'], ['m', -7, 8, 1, 6, 13, 1, WOOD3], ['m', -6, 10, 2, 4, 9, 1, WOOD]], 0.12, 6.7, 0, 0.02);
    var lamp = function (x, y) { K.model(f, 'lamp', 0.09, o.mat, x, y - 1.5, 2.2); K.model(f, 'lampGlass', 0.09, o.signMat, x, y - 1.5, 2.2); add(f, 'cord', [['b', 0, 0, 0, 1, 4, 1, DARK]], 0.09, x, y - 0.4, 2.2); };
    lamp(0.45, UP - 0.4); lamp(4.6, UP - 0.4); lamp(0.6, TOP - 0.1);
    // upstairs: the bed, and the sunset in the window
    add(f, 'bed', [['b', -27, 0, -8, 54, 4, 17, WOOD2], ['b', -28, 0, -9, 2, 15, 19, WOOD3], ['b', 26, 0, -9, 2, 9, 19, WOOD3], ['b', -26, 4, -8, 52, 3, 17, '#e9dcc0'], ['b', -8, 5, -9, 34, 3, 19, '#2f5f8a'], ['b', -8, 5, -9, 3, 3, 19, '#e9dcc0'], ['b', -24, 7, -5, 9, 2, 11, '#fffaf0']], 0.0775, -3.4, UP, 1.7);
    add(f, 'pane', [['b', -9, -7, 0, 18, 14, 1, WOOD3], ['b', -8, -6, 1, 16, 12, 1, '#7d2e62'], ['b', -8, -6, 1, 16, 7, 1, '#cf5a49'], ['b', -8, -6, 1, 16, 4, 1, '#fbab55'], ['b', -1, -6, 2, 1, 12, 1, WOOD3], ['b', -8, 0, 2, 16, 1, 1, WOOD3]], 0.12, 2.5, UP + 3.05, 0.02);
    // outside: a cactus on each side
    var cactus = [['b', -2, 0, -2, 4, 17, 4, '#3f7a45'], ['b', -1, 17, -1, 2, 1, 2, '#5a9a52'], ['b', -7, 6, -1, 5, 2, 2, '#3f7a45'], ['b', -7, 8, -1, 2, 6, 2, '#3f7a45'], ['b', 2, 9, -1, 5, 2, 2, '#3f7a45'], ['b', 5, 11, -1, 2, 5, 2, '#3f7a45'], ['b', -1, 0, 2, 1, 17, 1, '#5a9a52'], ['b', 5, 16, -1, 2, 1, 2, '#ff8ab0']];
    [[10.4, 1.6, 0.17], [-10.2, -1, 0.14], [14.5, -7, 0.16], [-15, -9, 0.17]].forEach(function (p) { add(f, 'cactus', cactus, p[2], p[0], 0, p[1]); });
    [[0, UP - 1.4, 3.2, 0xffb060, 26], [3, TOP - 1.2, 3.2, 0xffc080, 16], [-4, TOP - 1.4, 3, 0xffb0a0, 12], [2.5, BASE + 3.2, 3, 0xffa060, 12]].forEach(function (p) { var l = new T.PointLight(p[3], p[4], 12, 1.5); l.position.set(p[0], p[1], p[2]); f.add(l); });
  }
  /* One layer of the portal: 0 = the deep night with its arms, 1 = loose light on top. */
  function swirl(layer) {
    var n = 48, c = K.smallCanvas(n, n), x = c.getContext('2d'), i, j, C = ['#0c0a2e', '#1f1a66', '#4a34c8', '#54b8ff', '#d9f4ff'];
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      var dx = i - n / 2 + 0.5, dy = j - n / 2 + 0.5, r = Math.sqrt(dx * dx + dy * dy) / (n / 2), v = Math.sin(Math.atan2(dy, dx) * (layer ? 2 : 3) + r * (layer ? 9 : 7)) * 0.5 + 0.5;
      if (r > 1 || (layer && (v < 0.88 || r < 0.15))) continue;
      x.fillStyle = layer ? C[3] : C[Math.max(0, Math.min(4, Math.floor(v * 3 + (r < 0.22 ? 2.2 : 0))))]; x.fillRect(i, j, 1, 1);
    }
    return c;
  }
  function worldMap(reach, here) {
    var c = K.smallCanvas(132, 68), x = c.getContext('2d'), P = [[14, 48], [32, 22], [50, 47], [66, 20], [84, 46], [101, 22], [117, 44]], i, k;
    x.fillStyle = '#d9bf86'; x.fillRect(0, 0, 132, 68);
    for (i = 0; i < 900; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(110,70,20,0.12)' : 'rgba(255,245,210,0.14)'; x.fillRect(Math.floor(Math.random() * 132), Math.floor(Math.random() * 68), 1, 1); }
    x.fillStyle = '#8a5a28'; x.fillRect(2, 2, 128, 1); x.fillRect(2, 65, 128, 1); x.fillRect(2, 2, 1, 64); x.fillRect(129, 2, 1, 64);
    P.forEach(function (p, n) {
      if (n) for (k = 0; k < 12; k++) { if (k % 2) continue; var q = P[n - 1], t = k / 12; x.fillStyle = n < reach ? '#a3271f' : '#a88a58'; x.fillRect(Math.round(q[0] + (p[0] - q[0]) * t), Math.round(q[1] + (p[1] - q[1]) * t), 2, 2); }
    });
    P.forEach(function (p, n) { x.drawImage(X.pixelate(A.medallionCanvas(n + 1, n >= reach), 20, 20), p[0] - 10, p[1] - 10); });
    if (here) { x.fillStyle = '#1a1014'; x.fillRect(P[here - 1][0] - 2, P[here - 1][1] - 17, 5, 5); x.fillStyle = '#ff3a3a'; x.fillRect(P[here - 1][0] - 1, P[here - 1][1] - 16, 3, 3); x.fillRect(P[here - 1][0], P[here - 1][1] - 13, 1, 4); }
    return c;
  }
  /* A lady's portrait as pixels, or a dark frame while she is still to be won. */
  R.seven = function (id, s) {
    var on = !!(s && s.owned), src = A.sevenCanvas(id, 1, !on);
    return X.pixelate(src, 56, 84, [src.width * 0.21, src.height * 0.13, src.width * 0.58, src.height * 0.66]);
  };

  /* Hand over the profile again whenever something in the room may have changed. */
  R.show = function (profile) { state = profile; dirty = true; };
  /* The main menu: the house, with him somewhere new. `area` = the part of the screen the house may fill. */
  R.visit = function () { var n = Math.floor(Math.random() * (HAUNTS.length - 1)); haunt = n >= haunt && haunt >= 0 ? n + 1 : n; dirty = true; };
  R.HAUNTS = HAUNTS.length; R.haunt = function (n) { if (n !== undefined) { haunt = n; dirty = true; } return haunt; };
  R.house = false; R.area = null;
  /* true = move close to the player, for trying clothes on */
  R.focus = function (on) { o.focus = on; };
  R.hot = function (i) { hot = i; };
  R.hop = function () { hop = 1; };
  R.spots = function () {
    var v = new T.Vector3();
    return spots.map(function (s) {
      var p = s.g.position; if (!camera) return null;
      function at(dx, dy) { v.set(p.x + dx, p.y + dy, p.z).project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
      var mid = s.act === 'ladies' || s.act === 'continue' || s.act === 'new' || s.act === 'achievements', a = at(-s.w / 2, mid ? s.h / 2 : s.h), b = at(s.w / 2, mid ? -s.h / 2 : 0);
      var r = { act: s.act, label: s.label, data: s.data, x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }, k = 34;
      if (L.house) { if (r.w < k) { r.x -= (k - r.w) / 2; r.w = k; } if (r.h < k) { r.y -= (k - r.h) / 2; r.h = k; } }      // big enough for a finger
      return r;
    });
  };
  R.frame = function (renderer, dt, w, h) {
    if (!state) return;
    if (!scene) init();
    var tall = w / h < 0.8, next = R.house && !o.focus ? LAYOUTS.house : tall ? LAYOUTS.tall : LAYOUTS.wide;
    W = w; H = h; L = next; time += dt;
    if (dirty || built !== L) build();
    zoom += ((o.focus ? 1 : 0) - zoom) * (1 - Math.exp(-5 * dt)); if (calm.matches || L.house) zoom = o.focus ? 1 : 0;
    // far view: fit the room. Near view: the player, beside (or above) the open wardrobe
    var box = L.house && R.area || { x: 0, y: 0, w: w, h: h }, dist = L.house ? 34 : 16, fit = Math.max(L.see[1] / box.h, L.see[0] / box.w) * h, near = tall ? 8.4 : 5.2, view = fit + (near - fit) * zoom, me = L.me, nx = me[0] - (tall ? 0 : near * w / h * 0.27), ny = tall ? -0.6 : 1.6, sway = calm.matches ? 0 : mx * (L.house ? 1.6 : 0.5) * (1 - zoom);
    camera.fov = 2 * Math.atan(view / 2 / dist) * 180 / Math.PI; camera.aspect = w / h; camera.near = 1; camera.far = L.house ? 110 : 60;
    if (L.house) camera.setViewOffset(w, h, w / 2 - box.x - box.w / 2, h / 2 - box.y - box.h / 2, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    var cx = nx * zoom, cy = L.look + (ny - L.look) * zoom;
    camera.position.set(cx + sway, L.eye + (ny + 1.6 - L.eye) * zoom, dist + me[2] * zoom); camera.lookAt(cx, cy, me[2] * zoom); camera.updateMatrixWorld();
    var idle = calm.matches ? 0 : 1;
    spots.forEach(function (s, i) { var up = s.k * (hot === i && !o.focus ? 1.05 + Math.sin(time * 6) * 0.012 * idle : 1), k = s.g.scale.x + (up - s.g.scale.x) * Math.min(1, dt * 14); s.g.scale.setScalar(k); });
    o.me.rotation.y = o.focus ? (idle ? Math.sin(time * 0.7) * 0.75 : 0.3) : -0.25 + mx * 0.4 * idle; o.me.position.y = Math.abs(Math.sin(time * 1.4)) * 0.03 * idle;
    if (o.arm) {                                // a sip every few seconds
      var at = HAUNTS[haunt], beat = (time * idle) % 6.5, lift = Math.max(0, Math.min(1, (beat - 3.6) * 2.2, (6 - beat) * 2.2)), a = -0.95 - lift * 1.2;
      o.arm.rotation.set(a, 0, -0.12 + lift * 0.72); o.glass.rotation.x = -a - lift * 0.75;
      if (at.bed) { o.me.rotation.set(-Math.PI / 2, Math.PI / 2, 0); o.me.position.y = 0.05; } else { o.me.rotation.y = at.turn + mx * 0.2 * idle; o.me.rotation.x = -lift * 0.08; o.me.rotation.z = Math.sin(time * 0.9) * 0.035 * idle; }
    }
    var near2 = spots[hot] && spots[hot].act === 'portal' ? 3 : 1; o.swirl[0].rotation.z -= dt * 0.5 * near2 * idle; o.swirl[1].rotation.z -= dt * 1.1 * near2 * idle;
    o.cloth.rotation.x = -(0.05 + Math.sin(time * 1.3) * 0.03 + (near2 > 1 ? 0.45 + Math.sin(time * 9) * 0.04 : 0)) * idle; o.cloth.rotation.y = Math.sin(time * 0.9) * 0.05 * idle;      // it breathes; point at it and it blows open
    var pt = L.portal; o.sparks.forEach(function (m, i) {
      var k = (i / o.sparks.length + time * 0.16 * near2 * idle) % 1, a = Math.PI * (0.62 + (i * 0.37 % 1) * 0.85), far = 0.9 + k * 0.55;
      m.position.set(pt[0] + Math.cos(a) * pt[3] * far, pt[1] + pt[4] + Math.sin(a) * pt[4] * far + k * 0.35, pt[2] + 0.35 + k * 0.5); m.scale.setScalar(o.focus ? 0 : Math.sin(k * Math.PI) * 0.8 + 0.02);
    });
    hop = Math.max(0, hop - dt * 1.2);
    o.fish.position.set(Math.sin(time * 0.8) * 0.16 * idle, 0.42 + Math.sin(time * 1.7) * 0.04 * idle + Math.sin(hop * Math.PI) * 0.75, 0); o.fish.rotation.set(0, Math.cos(time * 0.8) > 0 || !idle ? 0 : Math.PI, hop > 0 ? Math.sin(hop * 6.28) * 0.8 : 0); o.tail.rotation.y = Math.sin(time * 8) * 0.4 * idle;
    renderer.setClearColor(0x140a0c); renderer.render(scene, camera); renderer.setClearColor(0x0a0504);
  };
})(window);
