/* My Lucky Card — the player's own voxel room, which is the main menu. Everything you have won or bought stands in it, and every
   object opens its part of the game. ui.js lays a real button over each object (Room.spots), so keys and screen readers work too. */
(function (root) {
  'use strict';
  var T = root.THREE, D = root.MLC.Data, A = root.MLC.Art, V = root.MLC.Voxels, X = root.MLC.Pixel, S = root.MLC.Scene, Wd = root.MLC.Wardrobe, K = S.kit;
  var R = root.MLC.Room = {}, scene, camera, o = {}, L = null, built = null, state = null, dirty = true, time = 0, zoom = 0, hot = null, hop = 0, mx = 0, W = 1, H = 1, spots = [], calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var WOOD = '#7a4a28', WOOD2 = '#5a3319', WOOD3 = '#9a6438', GOLD = '#e9b44c', DARK = '#1a1014';

  var MUG = ['mug', '#e9a83a'], WINE = ['chalice', '#a3202c'], RUM = ['bottle', '#c8742a'], haunt = 0;
  /* Where things are, [x, y, z]; the back wall is z = 0 and the floor y = 0. `see` = the part of the wall that must fit the screen.
     `haunts` = where he can be found with a glass: the place, which way he faces, what he drinks. */
  var LAYOUTS = {
    wide: { see: [17.4, 10.2], eye: 5.6, look: 3.75, wall: 8.6, logo: [0, 7.1, 0.1, 0.1], shelf: [-6.75, 0], ladies: [-1.9, 5.65], map: [-3.45, 3.65], cups: [4.85, 5.6], desk: [1.95, 0, 1.0], rack: [4.85, 0], door: [6.5, 0], me: [0.6, 0, 3], portal: [7.95, 0.1, 0.35, 0.78, 1.7], rug: [0.6, 3.4],
      safe: [-4.7, 0, 2.55], juke: [-0.75, 0, 0.55], story: [-0.75, 3.75], bag: [-1.3, 0, 3.0], bed: [-3.5, 1.25], pane: [1.95, 3.45],
      haunts: [{ at: [-3.2, 0, 3.4], turn: 0.25, drink: MUG }, { at: [-5.8, 0, 3], turn: 0.5, drink: WINE }, { at: [4.35, 0, 2.8], turn: -0.5, drink: MUG }, { at: [5.5, 0, 2.9], turn: 0.55, drink: RUM }, { at: [-4.05, 1.0, 1.3], bed: true, drink: RUM }] },
    tall: { see: [6.9, 14.4], eye: 8, look: 4.2, wall: 12.6, logo: [0, 10.0, 0.1, 0.062], shelf: [-1.8, 0], ladies: [0, 9.2], map: [-1.05, 7.35], cups: [2.05, 7.0], desk: [-0.72, 0, 3.6], rack: [1.0, 0], door: [2.65, 0], me: [2.0, 0, 3.2], rug: [0.6, 3.4], portal: [2.62, 4.25, 0.3, 0.72, 1.12],
      safe: [-2.4, 5.7, 0.35], juke: [-1.5, 0, 5.3], story: [1.05, 5.4], bag: [-0.1, 0, 5.4],
      haunts: [{ at: [1.65, 0, 4.8], turn: -0.3, drink: MUG }, { at: [2.0, 0, 3.4], turn: -0.6, drink: WINE }, { at: [1.4, 0, 5.6], turn: 0.3, drink: RUM }] }
  };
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
  /* One clickable thing: its own group (so it can hop when pointed at) and the box its button covers. */
  function thing(act, label, x, y, z, w, h, data) {
    var g = new T.Group(); g.position.set(x, y, z); o.things.add(g);
    spots.push({ act: act, label: label, g: g, w: w, h: h, data: data || '' });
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
    o.signMat = o.signMat || new T.MeshBasicMaterial({ vertexColors: true }); empty(o.things); empty(o.fixed); spots = []; dirty = false; built = L;
    var f = o.fixed, i, g, run = state.run && !state.run.over ? state.run : null, look = Wd.look(state, run);
    flat(f, planks(400, 200, '#6b3f3a', '#472724', true), 40, 20, 0, 10, 0);
    var fl = flat(f, planks(400, 160, '#8a5a34', '#5a3519'), 40, 16, 0, 0, 8); fl.rotation.x = -Math.PI / 2;
    add(f, 'skirting', [['b', -160, 0, 0, 320, 3, 1, WOOD2], ['b', -160, 3, 0, 320, 1, 1, WOOD3]], 0.12, 0, 0, 0);
    add(f, 'rail', [['b', -160, 0, 0, 320, 2, 2, WOOD2]], 0.12, 0, L.wall, 0);
    // rug
    add(f, 'rug', [['b', -28, 0, -11, 56, 1, 22, '#8d2230'], ['b', -26, 0, -9, 52, 1, 18, GOLD], ['b', -25, 0, -8, 50, 1, 16, '#6b1a2c'], ['b', -6, 0, -3, 12, 1, 6, GOLD], ['b', -5, 0, -2, 10, 1, 4, '#8d2230'], ['m', -16, 0, -2, 4, 1, 4, GOLD]], L === LAYOUTS.tall ? 0.075 : 0.1, L.rug[0], -0.05, L.rug[1]);
    // the sign
    var ops, word = R.lettering('MY LUCKY CARD', '#fff0b0', '#f2bd4a', '#d08a2a');
    var sign = add(f, 'sign', word.ops, L.logo[3] * 1.0, 0, L.logo[1], L.logo[2]); sign.position.x = -word.w * L.logo[3] / 2; sign.material = o.signMat = o.signMat || new T.MeshBasicMaterial({ vertexColors: true }); sign.castShadow = true;

    if (L.bed) add(f, 'bed', [['b', -27, 0, -8, 54, 4, 17, WOOD2], ['b', -28, 0, -9, 2, 15, 19, WOOD3], ['b', 26, 0, -9, 2, 9, 19, WOOD3], ['b', -26, 4, -8, 52, 3, 17, '#e9dcc0'], ['b', -8, 5, -9, 34, 3, 19, '#2f5f8a'], ['b', -8, 5, -9, 3, 3, 19, '#e9dcc0'], ['b', -24, 7, -5, 9, 2, 11, '#fffaf0']], 0.0775, L.bed[0], 0, L.bed[1]);
    if (L.pane) {                               // the sunset outside
      add(f, 'pane', [['b', -10, -8, 0, 20, 16, 2, WOOD3], ['b', -11, -9, 0, 22, 1, 4, WOOD3]], 0.12, L.pane[0], L.pane[1], 0.02);
      add(f, 'dusk', [['b', -9, -7, 0, 18, 14, 1, '#7d2e62'], ['b', -9, -7, 0, 18, 10, 1, '#cf5a49'], ['b', -9, -7, 0, 18, 7, 1, '#fbab55'], ['b', 1, -5, 0, 5, 5, 1, '#fff3c0'], ['b', -9, -7, 0, 18, 2, 1, '#6b2f2c'], ['b', -6, -6, 0, 1, 5, 1, '#6b2f2c'], ['b', -8, -4, 0, 2, 1, 1, '#6b2f2c'], ['b', -5, -3, 0, 2, 1, 1, '#6b2f2c'], ['b', -1, -7, 1, 1, 14, 1, WOOD2], ['b', -9, 0, 1, 18, 1, 1, WOOD2]], 0.12, L.pane[0], L.pane[1], 0.18).material = o.signMat;
      var dusk = new T.PointLight(0xff9a50, 7, 6, 1.5); dusk.position.set(L.pane[0], L.pane[1], 1.2); f.add(dusk);
    }
    // the jukebox: settings. The picture of the portal: the story. The packed bag: a new journey.
    g = thing('settings', 'Settings', L.juke[0], L.juke[1], L.juke[2], 1.2, 2.2);
    add(g, 'juke', [['b', -7, 0, -4, 14, 22, 8, '#5a1f2a'], ['b', -6, 22, -4, 12, 2, 8, '#5a1f2a'], ['b', -4, 24, -4, 8, 1, 8, '#5a1f2a'], ['b', -6, 1, 4, 12, 9, 1, '#2a1018'], ['m', -5, 2, 5, 1, 7, 1, GOLD], ['m', -3, 2, 5, 1, 7, 1, GOLD], ['b', -5, 10, 4, 10, 2, 2, '#d8d2c4'], ['m', -4, 11, 6, 1, 1, 1, '#c1272d'], ['m', -2, 11, 6, 1, 1, 1, '#2f8fd0'], ['b', -5, 13, 4, 10, 8, 1, '#14101c'], ['b', -3, 14, 5, 6, 1, 1, '#c1272d'], ['b', -2, 15, 5, 4, 1, 1, '#1a1a22']], 0.085, 0, 0, 0);
    add(g, 'jukelight', [['m', -7, 1, 4, 1, 21, 1, '#ffb84a'], ['m', -6, 22, 4, 2, 1, 1, '#ff7ab0'], ['b', -4, 23, 4, 8, 1, 1, '#7fe8ff'], ['b', -4, 19, 5, 8, 1, 1, '#ffe9a0']], 0.085, 0, 0, 0.01).material = o.signMat;
    var tune = new T.PointLight(0xffa050, 5, 4, 1.6); tune.position.set(0, 1.3, 1.1); g.add(tune);
    g = thing('story', 'Introduction', L.story[0], L.story[1], 0.02, 1.0, 1.25);
    frame(g, 0.9, 1.15, GOLD); flat(g, swirl(0), 0.9, 1.15, 0, 0, 0.05);
    if (run) {
      g = thing('new', 'New game', L.bag[0], L.bag[1], L.bag[2], 1.15, 1.0);
      add(g, 'suitcase', [['b', -8, 0, -3, 16, 11, 6, '#8a5527'], ['b', -8, 5, -3, 16, 1, 7, '#4c240f'], ['m', -6, 0, 3, 2, 11, 1, '#4c240f'], ['m', -6, 6, 4, 2, 2, 1, GOLD], ['m', -3, 11, -1, 1, 2, 2, '#4c240f'], ['b', -3, 13, -1, 6, 1, 2, '#4c240f'], ['b', 0, 2, 3, 4, 3, 1, '#c1272d'], ['b', -3, 7, 3, 3, 3, 1, '#2fd39a']], 0.07, 0, 0, 0, 0.2);
    }

    // the stash: a little safe. Under the bed, or on top of the cabinet where there is no bed
    var rich = state.stash || 0;
    g = thing('stash', 'Stash' + (rich ? ' ' + D.dollars(rich) : ''), L.safe[0], L.safe[1], L.safe[2], 1.1, 0.85);
    add(g, 'strongbox', [['b', -8, 0, -5, 16, 12, 10, '#4a5560'], ['b', -7, 1, 5, 14, 10, 1, '#6a7884'], ['b', -6, 2, 6, 12, 8, 1, '#3a444e'], ['b', -3, 4, 7, 4, 4, 1, GOLD], ['b', -2, 5, 8, 2, 2, 1, '#7a5a1c'], ['b', 3, 4, 7, 1, 4, 1, '#c9c9d2'], ['m', -8, 12, -5, 2, 1, 10, '#36404a']], 0.065, 0, 0, 0);
    if (rich) add(g, 'loot' + Math.min(4, String(rich).length), [['b', -5, 12, -3, 5, Math.min(4, String(rich).length), 3, '#5f9a5a'], ['b', -5, 12 + Math.min(4, String(rich).length) - 1, -2, 5, 1, 1, '#d9e8c4'], ['b', 2, 12, 0, 3, Math.min(4, String(rich).length), 3, GOLD]], 0.065, 0, 0, 0);

    // the cabinet: one shelf for each world, one place for each bottle
    g = thing('shelf', 'Bottles', L.shelf[0], 0, 0, 2.75, 5.5);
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
    var dx = L.desk[0], dz = L.desk[2], top = 1.36; g = new T.Group(); g.position.set(dx, 0, dz); f.add(g);
    add(g, 'desk', [['b', -26, 15, -7, 52, 2, 14, WOOD3], ['m', -25, 0, -6, 3, 15, 3, WOOD2], ['m', -25, 0, 3, 3, 15, 3, WOOD2], ['b', -22, 11, 4, 44, 4, 1, WOOD], ['m', -13, 12, 5, 2, 1, 1, GOLD]], 0.08, 0, 0, 0);
    g = thing('decks', 'Card decks', dx - 1.35, top, dz + 0.05, 1.05, 0.55);
    for (i = 0; i < 7; i++) {
      var open = A.deckUnlocked(i + 1), dk = open ? A.deckFor(i + 1) : A.worldDeck(i + 1), c = dk.back, c2 = dk.back2;
      add(g, 'deck' + c + c2, [['b', -3, 0, -4, 6, 3, 8, '#e9dcc0'], ['b', -3, 3, -4, 6, 1, 8, c], ['b', -1, 3, -2, 2, 1, 4, c2]], 0.05, (i % 4 - 1.5) * 0.36 + (i > 3 ? 0.16 : 0), i > 3 ? 0.2 : 0, 0, Math.sin(i * 7) * 0.2);
    }
    g = thing('help', 'How to play', dx - 0.35, top, dz + 0.1, 0.75, 0.4);
    add(g, 'book', [['b', -6, 0, -4, 12, 1, 9, '#2f5f8a'], ['b', -5, 1, -3, 5, 1, 7, '#f6ecd6'], ['b', 0, 1, -3, 5, 1, 7, '#fffaf0'], ['b', -4, 2, -2, 3, 0, 1, DARK], ['m', -4, 1, -1, 3, 1, 1, '#a89878'], ['m', -4, 1, 1, 3, 1, 1, '#a89878']], 0.055, 0, 0, 0, 0.12);
    g = thing('cursors', 'Mouse cursors', dx + 0.42, top, dz + 0.12, 0.6, 0.4);
    add(g, 'mouse', [['b', -2, 0, -4, 5, 2, 7, '#d8d2c4'], ['b', -1, 2, -3, 3, 1, 5, '#e9e4d8'], ['b', 0, 2, -4, 1, 1, 3, '#8a3a2a'], ['b', 0, 0, -8, 1, 1, 4, DARK]], 0.055, 0, 0, 0, -0.3);
    // Dicky's bowl
    g = thing('dicky', 'Dicky', dx + 1.35, top, dz, 1.1, 1.0); o.bowl = g;
    o.fish = new T.Group(); o.fish.position.y = 0.42; g.add(o.fish);
    var lit = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color('#ff5a00'), emissiveIntensity: 0.4 });
    K.model(o.fish, 'fish', 0.035, lit); o.tail = new T.Group(); o.tail.position.x = -0.18; o.fish.add(o.tail); K.model(o.tail, 'tail', 0.035, lit);
    add(o.fish, 'fisheye', [['b', 0, 0, 0, 2, 2, 1, '#ffffff'], ['b', 1, 0, 0, 1, 1, 1, DARK]], 0.04, 0.1, 0.02, 0.1);
    add(g, 'gravel', [['b', -6, 0, -5, 12, 1, 10, '#c9a35a'], ['b', -4, 1, -3, 1, 4, 1, '#3f9a4a'], ['b', -5, 1, -2, 1, 3, 1, '#57b85f'], ['b', 4, 1, -3, 1, 5, 1, '#3f9a4a']], 0.06, 0, 0, 0);
    K.model(g, 'bowlWater', 0.06, K.clear('#5cc4ff', 0.25), 0, 0, 0, [['b', -7, 1, -6, 14, 10, 12, '#7fd0ff']]);
    K.model(g, 'bowlGlass', 0.06, K.clear('#f2fbff', 0.16), 0, 0, 0, [['b', -8, 0, -7, 16, 13, 14, '#e6f6ff']]);

    // the hanger, with everything you own on it; the boots under it
    g = thing('player', 'Clothes', L.rack[0], 0, 0.5, 1.9, 4.1, 'jacket');
    add(g, 'rack', [['m', -13, 0, -4, 2, 1, 8, WOOD2], ['m', -13, 0, -1, 2, 40, 2, WOOD], ['b', -13, 38, -1, 26, 2, 2, WOOD3], ['b', -14, 47, -5, 28, 1, 8, WOOD3], ['m', -13, 40, -5, 1, 7, 1, WOOD2]], 0.075, 0, 0, 0);
    var mine = Object.keys(Wd.ITEMS.jacket).filter(function (id) { return id !== 'none' && Wd.has(state, 'jacket', id) && id !== look.jacket; }), hats = Object.keys(Wd.ITEMS.hat).filter(function (id) { return id !== 'none' && Wd.has(state, 'hat', id) && id !== look.hat; });
    mine.slice(-6).forEach(function (id, k, all) { add(g, 'hung' + id, Wd.lift(Wd.jacketOps(id), -18).concat([['b', 0, 0, 0, 1, 2, 1, GOLD]]), 0.075, (k - (all.length - 1) / 2) * 0.27, 2.75, 0, all.length > 1 ? 1.05 : 0.25); });
    if (!mine.length) add(g, 'hook', [['b', 0, -2, 0, 1, 3, 1, GOLD], ['b', -5, -3, 0, 11, 1, 1, WOOD3]], 0.075, 0, 2.85, 0);
    hats.slice(-3).forEach(function (id, k, all) { add(g, 'hat' + id, Wd.ITEMS.hat[id].ops, 0.05, (k - (all.length - 1) / 2) * 0.66, 3.6, 0); });
    g = thing('player', 'Boots', L.rack[0], 0, 1.35, 1.7, 0.55, 'boots');
    var boots = Object.keys(Wd.ITEMS.boots).filter(function (id) { return id !== 'none' && Wd.has(state, 'boots', id) && id !== look.boots; });
    if (!boots.length) add(g, 'mat', [['b', -9, 0, -3, 18, 1, 6, '#4a5a48']], 0.07, 0, -0.03, 0);
    boots.forEach(function (id, k) { add(g, 'boots' + id, Wd.bootOps(id), 0.055, (k - (boots.length - 1) / 2) * 0.62, 0, 0, 0.3); });

    // the door to the endless night
    var shut = !root.MLC.Engine.endlessOpen(state);
    g = thing('endless', shut ? 'Endless (locked)' : 'Endless night', L.door[0], 0, 0, 1.5, 3.7);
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
    var leak = new T.PointLight(0x6a8cff, 6, 5, 1.6); leak.position.set(-rx * 1.5, ry * 0.5, 0.35); g.add(leak);
    if (L === LAYOUTS.wide) { var side = flat(f, planks(200, 200, '#5c3531', '#3d211e', true), 20, 20, 9.0, 10, 10); side.rotation.y = -Math.PI / 2; }      // the wall that makes it a corner
    o.sparks = []; for (i = 0; i < 14; i++) { var sp = add(f, 'spark' + i % 2, [['b', 0, 0, 0, 1, 1, 1, i % 2 ? '#9fe8ff' : '#c9a4ff']], 0.09, 0, 0, 0); sp.material = o.signMat; sp.castShadow = false; o.sparks.push(sp); }

    // you
    var at = o.focus ? null : L.haunts[haunt % L.haunts.length], p0 = at ? at.at : L.me, lying = !!(at && at.bed);
    g = thing('player', D.HERO.name, p0[0], p0[1], p0[2], lying ? 3.3 : 1.5, lying ? 1 : 3.3); o.me = new T.Group(); g.add(o.me); o.arm = null; o.at = at;
    var body = Wd.figure(look, at ? 2 : 0), z = Wd.SIZE, me = 'me' + JSON.stringify(look);
    if (!at) add(o.me, me, body, z, 0, 0, 0);
    else {                                      // his right arm is cut loose at the shoulder, so that he can lift the glass
      add(o.me, me + 'armless', body.concat([['b', 7, 12, -3, 4, 16, 6, null]]), z, 0, 0, 0);
      o.arm = new T.Group(); o.arm.rotation.order = 'ZXY'; o.arm.position.set(9 * z, 26 * z, 0); o.me.add(o.arm);
      add(o.arm, me + 'arm', body.concat([['b', -40, -9, -30, 47, 90, 60, null], ['b', 7, -9, -30, 40, 21, 60, null], ['b', 7, 28, -30, 40, 60, 60, null], ['b', 7, 12, -30, 40, 16, 27, null], ['b', 7, 12, 3, 40, 16, 40, null], ['b', 11, 12, -3, 40, 16, 6, null]]), z, -9 * z, -26 * z, 0);
      o.glass = new T.Group(); o.glass.position.set(0, -14 * z, 0.1); o.arm.add(o.glass); add(o.glass, 'sip' + at.drink, V.vessel(at.drink[0], at.drink[1], 0.8), 0.055, 0, -0.16, 0.06);
      if (lying) { o.me.rotation.order = 'YXZ'; o.me.position.x = 1.6; }
    }

    o.sun.position.set(L.look > 3.5 ? 1 : 1.5, L.wall + 1, 9); o.sun.target.position.set(0, L.look * 0.7, 0); o.sun.target.updateMatrixWorld();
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
  /* true = move close to the player, for trying clothes on */
  R.focus = function (on) { if (!!o.focus !== !!on) dirty = true; o.focus = on; };
  /* Somewhere else than last time (n = a given place, for tests). */
  R.visit = function (n) { var k = (L || LAYOUTS.wide).haunts.length; haunt = n === undefined ? (haunt % k + 1 + Math.floor(Math.random() * (k - 1))) % k : n; dirty = true; return haunt; };
  R.hot = function (i) { hot = i; };
  R.hop = function () { hop = 1; };
  R.spots = function () {
    var v = new T.Vector3();
    return spots.map(function (s) {
      var p = s.g.position; if (!camera) return null;
      function at(dx, dy) { v.set(p.x + dx, p.y + dy, p.z).project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
      var mid = s.act === 'ladies' || s.act === 'continue' || (s.act === 'new' && s.w > 2) || s.act === 'achievements' || s.act === 'story', a = at(-s.w / 2, mid ? s.h / 2 : s.h), b = at(s.w / 2, mid ? -s.h / 2 : 0);
      return { act: s.act, label: s.label, data: s.data, x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1], z: Math.max(0, Math.round(p.z * 10)) };      // z: what stands nearer takes the click
    });
  };
  R.frame = function (renderer, dt, w, h) {
    if (!state) return;
    if (!scene) init();
    var tall = w / h < 0.8, next = tall ? LAYOUTS.tall : LAYOUTS.wide;
    W = w; H = h; L = next; time += dt;
    if (dirty || built !== L) build();
    zoom += ((o.focus ? 1 : 0) - zoom) * (1 - Math.exp(-5 * dt)); if (calm.matches) zoom = o.focus ? 1 : 0;
    // far view: fit the room. Near view: the player, beside (or above) the open wardrobe
    var dist = 16, fit = Math.max(L.see[1], L.see[0] * h / w), near = tall ? 8.4 : 5.2, view = fit + (near - fit) * zoom, me = L.me, nx = me[0] - (tall ? 0 : near * w / h * 0.27), ny = tall ? -0.6 : 1.6, sway = calm.matches ? 0 : mx * 0.5 * (1 - zoom);
    camera.fov = 2 * Math.atan(view / 2 / dist) * 180 / Math.PI; camera.aspect = w / h; camera.near = 1; camera.far = 60; camera.updateProjectionMatrix();
    var cx = nx * zoom, cy = L.look + (ny - L.look) * zoom;
    camera.position.set(cx + sway, L.eye + (ny + 1.6 - L.eye) * zoom, dist + me[2] * zoom); camera.lookAt(cx, cy, me[2] * zoom); camera.updateMatrixWorld();
    var idle = calm.matches ? 0 : 1;
    spots.forEach(function (s, i) { var up = hot === i && !o.focus ? 1.05 + Math.sin(time * 6) * 0.012 * idle : 1, k = s.g.scale.x + (up - s.g.scale.x) * Math.min(1, dt * 14); s.g.scale.setScalar(k); });
    o.me.rotation.y = o.focus ? (idle ? Math.sin(time * 0.7) * 0.75 : 0.3) : -0.25 + mx * 0.4 * idle; o.me.position.y = Math.abs(Math.sin(time * 1.4)) * 0.03 * idle;
    if (o.arm) {                                // a sip every few seconds
      var beat = (time * idle) % 6.5, lift = Math.max(0, Math.min(1, (beat - 3.6) * 2.2, (6 - beat) * 2.2)), an = -0.95 - lift * 1.2;
      o.arm.rotation.set(an, 0, -0.12 + lift * 0.72); o.glass.rotation.x = -an - lift * 0.75;
      if (o.at.bed) { o.me.rotation.set(-Math.PI / 2, Math.PI / 2, 0); o.me.position.y = 0.05; } else o.me.rotation.set(-lift * 0.08, o.at.turn + mx * 0.3 * idle, Math.sin(time * 0.9) * 0.035 * idle);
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
