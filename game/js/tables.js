/* My Lucky Card — the seven tables (and the dealers' weapons) of the voxel view. Every world has its own surface, its own rail and its own living things around it.
   The Wild West keeps the classic saloon table that scene3d.js builds; the others are described here:
     surface(p)   colour [r, g, b] of one pixel of the table top
     rail(a, e, y)   colour of one cube of the rail, null = no cube. a = cubes along the rim from the dealer's seat, e = cubes out from the edge, y = height
     things       what stands on the rail: { at: [side, corner, degrees], ops, move } — see scene3d.js, which places and moves them */
(function (root) {
  'use strict';
  var V = root.MLC.Voxels, TABLES = V.TABLES = {};

  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function lit(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function rand(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  /* Soft clouds, 0 to 1. */
  function soft(x, y, s) {
    x /= s; y /= s; var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
    return (rand(i, j) * (1 - u) + rand(i + 1, j) * u) * (1 - v) + (rand(i, j + 1) * (1 - u) + rand(i + 1, j + 1) * u) * v;
  }
  /* Broken stone: which piece this point belongs to, and how far it is from the crack. */
  function stones(x, y, s) {
    var i = Math.floor(x / s), j = Math.floor(y / s), a = 1e9, b = 1e9, id = 0;
    for (var p = i - 1; p <= i + 1; p++) for (var q = j - 1; q <= j + 1; q++) {
      var d = Math.hypot((p + 0.15 + 0.7 * rand(p, q)) * s - x, (q + 0.15 + 0.7 * rand(q, p + 9)) * s - y);
      if (d < a) { b = a; a = d; id = rand(p + 3, q + 5); } else if (d < b) b = d;
    }
    return { id: id, gap: b - a };
  }
  /* A repeating ornament around the rim, two pixels to a dot. Returns true, false, or null outside the band. */
  function band(p, from, art) {
    var r = Math.floor((p.i - from) / 2), w = art[0].length, n = Math.max(1, Math.round(p.half / (w * 2)));
    return r < 0 || r >= art.length ? null : art[r][Math.floor(Math.abs(p.a) / p.half * n * w) % w] === '#';
  }
  var hex = function (c) { return '#' + c.map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); };

  /* ---- 2 · the Aztec Empire: a temple stone the jungle is taking back ---- */
  var STEPS = ['#.........', '##....###.', '###...#.#.', '####....#.', '#####...#.', '##########'];
  var LEAF = ['#3f8f3a', '#2f7432', '#58ad45', '#256029'];
  /* Leaves that rise from the middle and bend over: n of them, `len` long, `fat` wide, turned by `turn`. */
  function leaves(n, len, up, fat, colors, turn) {
    var ops = [];
    for (var k = 0; k < n; k++) for (var t = 0; t <= len; t++) {
      var a = (k + (turn || 0)) / n * 6.283, f = t / len, wide = Math.max(0, Math.round(fat * Math.sin(Math.min(1, f + 0.12) * 3.1))), y = Math.round(up * Math.sin(f * 2.3) * (k % 2 ? 1 : 0.78));
      for (var s = -wide; s <= wide; s++) ops.push(['b', Math.round(Math.cos(a) * t - Math.sin(a) * s), y, Math.round(Math.sin(a) * t + Math.cos(a) * s), 1, 1, 1, s === 0 && fat ? '#8fd05f' : colors[(k + (t > len * 0.6 ? 2 : 0)) % colors.length]]);
    }
    return ops;
  }
  function flower(c, c2) { return leaves(5, 5, 3, 1, LEAF).concat([['b', 0, 0, 0, 1, 8, 1, '#3f8f3a'], ['b', -2, 8, -1, 5, 1, 3, c], ['b', -1, 8, -2, 3, 1, 5, c], ['b', -1, 9, -1, 3, 1, 3, c2], ['m', -3, 9, 0, 1, 1, 1, c], ['b', 0, 9, -3, 1, 1, 1, c], ['b', 0, 9, 3, 1, 1, 1, c]]); }
  TABLES[2] = {
    line: '#3fd6b0', edge: '#46dcc0', skirt: '#4c4438', air: { c: [0.8, 1, 0.35], up: 0.05 },
    surface: function (p) {
      var s = stones(p.x, p.y, 34), c = lit(mix(p.felt, [146, 152, 116], 0.8), 0.8 + s.id * 0.3 + rand(p.x, p.y) * 0.08), moss = soft(p.x, p.y, 26) + (p.i < 30 ? 0.16 : 0), b = band(p, 10, STEPS);
      if (p.i < 25) { c = lit(mix(p.felt, [120, 122, 92], 0.72), 0.62 + rand(p.x, p.y) * 0.07); if (b) c = lit(mix(p.felt, [214, 184, 126], 0.6), 0.9); }
      else if (s.gap < 2.4) c = moss > 0.5 ? [52, 88, 36] : lit(c, 0.45);
      if (moss > 0.74 && rand(p.x >> 1, p.y >> 1) < (moss - 0.7) * 5) c = mix(c, rand(p.x >> 1, p.y) < 0.5 ? [70, 122, 44] : [92, 146, 56], 0.8);
      return c;
    },
    rail: function (a, e, y) {
      var block = Math.floor(a / 9), into = ((a % 9) + 9) % 9, r = rand(block, 4), vine = Math.abs(e - 3.6 - 1.7 * Math.sin(a * 0.32) - 0.6 * Math.sin(a * 0.11));
      if (y >= 2) {                                             // a vine creeps over the blocks, with a flower here and there
        var on = y === 2 ? r > 0.45 && into > 0 && e > 2 && e < 6 : false, top = r > 0.45 && e > 2 && e < 6 ? 3 : 2;
        if (y === top && vine < 0.75) return (Math.floor(a) % 13 === 0) ? '#ff7ab0' : LEAF[Math.floor(a) & 1 ? 0 : 2];
        return on ? stone(a, e, y, r) : null;
      }
      return into < 1 ? '#3c4a26' : stone(a, e, y, r);
    },
    things: [
      { at: [-1, 'b', 66], size: 0.062, ops: leaves(7, 11, 9, 1, LEAF), move: 'sway' }, { at: [-1, 'b', 30], size: 0.07, ops: leaves(6, 9, 8, 2, ['#2f7432', '#3f8f3a'], 0.4), move: 'sway' }, { at: [-1, 'b', 48], size: 0.06, ops: flower('#ff5d8f', '#ffd24a'), move: 'sway' },
      { at: [1, 'b', 58], size: 0.058, ops: flower('#ff9a3c', '#fff0a0'), move: 'sway' }, { at: [1, 'b', 34], size: 0.065, ops: leaves(8, 11, 10, 1, LEAF, 0.5), move: 'sway' }, { at: [1, 'b', 12], size: 0.06, ops: flower('#b478ff', '#ffe27a'), move: 'sway' },
      { at: [-1, 'b', 6], size: 0.06, ops: leaves(6, 8, 6, 2, LEAF, 0.2), move: 'sway' }, { at: [1, 'f', 14], size: 0.066, ops: leaves(7, 9, 7, 1, LEAF, 0.7), move: 'sway' }, { at: [-1, 'f', 20], size: 0.066, ops: leaves(7, 10, 7, 2, LEAF, 0.3), move: 'sway' },
      { at: [-1, 'b', 40], size: 0.045, wings: '#3fa9ff', move: 'fly' }, { at: [1, 'b', 40], size: 0.04, wings: '#ffb02e', move: 'fly' }
    ]
  };
  function stone(a, e, y, r) { var m = soft(a * 1.3, e * 2 + y * 3, 5); return m > 0.66 ? (rand(a, e) < 0.5 ? '#5d8a3c' : '#4a7432') : hex(lit([158, 140, 108], 0.72 + r * 0.38)); }

  /* ---- 3 · Area 51: a steel laboratory bench ---- */
  TABLES[3] = {
    line: '#6dff8a', edge: '#6dff8a', skirt: '#2b3138', air: { c: [0.45, 1, 0.6], up: 0.02 },
    surface: function (p) {
      var S = 44, x = p.x + (Math.floor(p.y / S) & 1 ? 22 : 0), u = x % S, v = p.y % S, id = rand(Math.floor(x / S), Math.floor(p.y / S)), c = lit(mix(p.felt, [104, 116, 130], 0.55), 0.78 + id * 0.22 + rand(3, p.y) * 0.1);
      if (p.i < 25) return p.i > 9 && p.i < 19 ? ((Math.floor(p.a + p.i) % 18 + 18) % 18 < 9 ? [196, 156, 30] : [30, 32, 36]) : lit(mix(p.felt, [70, 78, 90], 0.6), 0.7);
      if (!u || !v) return id > 0.55 ? [70, 210, 110] : lit(c, 0.4);                                             // light runs in some of the seams
      if ((u === 4 || u === S - 4) && (v === 4 || v === S - 4)) return lit(c, 1.6);
      if (id < 0.25 && u > 12 && u < 32 && v > 12 && v < 32 && v % 4 < 2) return lit(c, 0.45);                      // an air vent
      return c;
    },
    rail: function (a, e, y) {
      if (y >= 2) return y === 2 && e > 2 && e < 5 && ((a % 14) + 14) % 14 > 3 ? '#8d99a6' : null;
      if (e > 1.4 && e < 2.6 && y === 1) return '#59e07c';
      return ((a % 14) + 14) % 14 < 1 ? '#22272d' : y === 1 ? '#6b7682' : '#525c67';
    },
    things: [[-1, 'b', 62], [1, 'b', 40]].map(function (at, k) {                                                   // jars with something in them
      return { at: at, size: 0.06, move: 'glow', glow: k ? '#b06dff' : '#6dff8a', core: [['e', 0, 6, 0, 2.6, 3.4, 2.6, '#ffffff'], ['b', -3, 2, 1, 1, 4, 1, '#ffffff'], ['b', 2, 3, -1, 1, 3, 1, '#ffffff'], ['b', 0, 1, 2, 1, 3, 1, '#ffffff']], ops: [['b', -4, 0, -4, 8, 1, 8, '#39424c'], ['b', -4, 12, -4, 8, 1, 8, '#39424c'], ['b', -2, 13, -2, 4, 1, 4, '#c8d2dc'], ['m', -4, 1, -4, 1, 11, 1, '#9fb0be'], ['m', -4, 1, 3, 1, 11, 1, '#9fb0be']] };
    }).concat([[-1, 'b', 30], [1, 'b', 66], [1, 'b', 10], [-1, 'f', 12], [1, 'f', 20]].map(function (at, k) {
      return { at: at, size: 0.06, move: 'blink', glow: k & 1 ? '#ff5a4a' : '#6dff8a', core: [['b', -1, 3, -1, 2, 2, 2, '#ffffff']], ops: [['b', -2, 0, -2, 4, 3, 4, '#39424c'], ['b', 3, 0, 0, 1, 11, 1, '#9fb0be']] };
    }))
  };

  /* ---- 4 · the Count's Castle: velvet, black oak and candles ---- */
  var DAMASK = ['.......#.......', '......###......', '.....#.#.#.....', '....##.#.##....', '...#.#####.#...', '..##..###..##..', '.#.##..#..##.#.', '#...##.#.##...#', '.#.##..#..##.#.', '..##..###..##..', '...#.#####.#...', '....##.#.##....', '.....#.#.#.....', '......###......', '.......#.......', '...............'];
  var ARCH = ['##########', '#...##...#', '..#....#..', '.##.##.##.', '.##.##.##.', '.##.##.##.'];
  function candle(h, lean) {
    return { ops: [['b', -3, 0, -3, 6, 1, 6, '#c9973a'], ['b', -2, 1, -2, 4, h, 4, '#efe3c4'], ['b', -3, 1, 0, 1, h - 3, 2, '#dccda6'], ['b', 2, 1, -2, 1, h - 5, 1, '#dccda6'], ['b', lean || 0, h - 2, 2, 1, 3, 1, '#dccda6'], ['b', 0, h + 1, 0, 1, 1, 1, '#2a1a10']], core: [['b', -1, h + 2, -1, 2, 3, 2, '#ffffff'], ['b', 0, h + 5, 0, 1, 2, 1, '#ffffff']], glow: '#ffb84a', move: 'flame', size: 0.055 };
  }
  function put(at, thing) { thing.at = at; return thing; }
  TABLES[4] = {
    line: '#d9a441', edge: '#c01f38', skirt: '#1c1210', air: { c: [1, 0.55, 0.3], up: 0.04 },
    surface: function (p) {
      var c = lit(p.felt, 0.92 + soft(p.x, p.y, 22) * 0.28 + rand(p.x, p.y) * 0.05), b = band(p, 10, ARCH);
      if (p.i < 25) return b ? [120, 84, 40] : lit(p.felt, 0.42);
      var row = Math.floor(p.y / 32), x = Math.floor((p.x + (row & 1 ? 15 : 0)) / 2) % 15;
      return DAMASK[Math.floor(p.y / 2) % 16][x] === '#' ? lit(c, 1.32) : c;
    },
    rail: function (a, e, y) {
      var s = ((a % 12) + 12) % 12;
      if (y >= 2) return y === 2 ? (e > 2 && e < 5 ? (s < 1 ? '#c9973a' : '#6d1024') : null) : y === 3 && e > 5 && s > 4 && s < 8 ? '#2c1c16' : null;         // a velvet cushion, and battlements behind it
      return e < 2.4 && y === 1 ? '#c9973a' : s < 1 ? '#1a100c' : (Math.floor(a) + Math.floor(e)) % 5 === 0 ? '#463024' : '#39261d';
    },
    things: [put([-1, 'b', 68], candle(11)), put([-1, 'b', 56], candle(7, -1)), put([-1, 'b', 26], candle(9)), put([1, 'b', 62], candle(8, -1)), put([1, 'b', 30], candle(12)), put([1, 'b', 18], candle(6)), put([-1, 'f', 16], candle(8)),
      { at: [1, 'b', 46], size: 0.05, wings: '#3a2a34', bat: true, move: 'fly' }]
  };

  /* ---- 5 · Atlantis: the sea floor ---- */
  var SCALE = ['..####..', '.#....#.', '#......#', '#..##..#', '#.#..#.#', '##....##'];
  function weed(c, n) { var ops = []; for (var k = 0; k < n; k++) for (var y = 0; y < 13 - k * 2; y++) ops.push(['b', k * 3 - n + Math.round(Math.sin(y * 0.7 + k * 2)), y, (k * 5) % 4 - 1, y > 9 ? 1 : 2, 1, 1, c[(y + k) % 2]]); return ops; }
  function coral(c, c2) { return [['b', -1, 0, -1, 2, 5, 2, c], ['m', -4, 3, 0, 3, 1, 1, c], ['m', -5, 3, 0, 1, 5, 1, c], ['b', -3, 5, -1, 6, 1, 1, c], ['b', -3, 5, -1, 1, 5, 1, c], ['b', 2, 5, -1, 1, 6, 1, c], ['b', 0, 5, 0, 1, 7, 1, c], ['m', -5, 8, 0, 1, 1, 1, c2], ['b', -3, 10, -1, 1, 1, 1, c2], ['b', 2, 11, -1, 1, 1, 1, c2], ['b', 0, 12, 0, 1, 1, 1, c2], ['b', 0, 2, 1, 1, 1, 3, c], ['b', 0, 2, 3, 1, 4, 1, c2]]; }
  TABLES[5] = {
    line: '#ffe9b0', edge: '#8ff0e4', skirt: '#4a4a4c', air: { c: [0.75, 1, 1], up: 0.35 },
    surface: function (p) {
      var wave = Math.sin(p.y * 0.42 + Math.sin(p.x * 0.045) * 3 + soft(p.x, p.y, 40) * 7), c = lit(mix(p.felt, [206, 178, 122], 0.5), 0.88 + wave * 0.08 + rand(p.x, p.y) * 0.1), light = stones(p.x + 11 * Math.sin(p.y * 0.05), p.y, 40), b = band(p, 10, SCALE);
      if (p.i < 25) return b ? [224, 206, 160] : lit(mix(p.felt, [30, 130, 140], 0.6), 0.75 + 0.3 * rand(Math.floor(p.a / 4), p.i >> 2));
      if (light.gap < 2.2) c = mix(c, [190, 250, 240], 0.42);                                                     // sunlight through the waves
      var gx = Math.floor(p.x / 30), gy = Math.floor(p.y / 30), k = rand(gx + 2, gy + 6), dx = p.x % 30 - 15, dy = p.y % 30 - 15, d = Math.hypot(dx, dy);
      if (k < 0.12 && d < 3.2 + 3.4 * Math.max(0, Math.cos(Math.atan2(dy, dx) * 5))) return d < 2 ? [255, 190, 120] : [226, 104, 66];      // a starfish
      if (k > 0.9 && d < 5 && dy < 3) return (Math.floor(Math.atan2(dy - 4, dx) * 5) & 1) ? [250, 226, 214] : [226, 160, 158];                 // a shell
      return c;
    },
    rail: function (a, e, y) {
      var lump = soft(a, e * 1.4, 4.5), c = soft(a + 40, 9, 11);
      if (y >= 2) return e > 1.6 && e < 6.4 && lump > (y === 2 ? 0.46 : 0.7) ? (c > 0.62 ? (rand(a, e) < 0.5 ? '#ff8f7a' : '#f2705f') : c < 0.34 ? '#b77bd8' : '#6fa39a') : null;
      return rand(a, e + y) < 0.12 ? '#e8d8a8' : hex(lit([112, 138, 134], 0.7 + lump * 0.5));
    },
    things: [
      { at: [-1, 'b', 66], size: 0.062, ops: weed(['#2f9a5a', '#49b96c'], 4), move: 'sway' }, { at: [-1, 'b', 44], size: 0.062, ops: coral('#ff6f61', '#ffc0a8') }, { at: [-1, 'b', 22], size: 0.062, ops: weed(['#a04fb8', '#c77fd8'], 3), move: 'sway' },
      { at: [1, 'b', 62], size: 0.055, ops: coral('#b77bd8', '#ecc8ff') }, { at: [1, 'b', 34], size: 0.065, ops: weed(['#2f9a5a', '#7ccf5a'], 5), move: 'sway' }, { at: [1, 'b', 12], size: 0.06, ops: coral('#ffa23c', '#ffe08a') }, { at: [-1, 'f', 16], size: 0.06, ops: weed(['#2f9a5a', '#49b96c'], 4), move: 'sway' }, { at: [1, 'f', 18], size: 0.06, ops: coral('#ff6f61', '#ffc0a8') },
      { at: [-1, 'b', 50], size: 0.045, fish: '#ffd24a', move: 'swim' }, { at: [1, 'b', 48], size: 0.045, fish: '#5fe3ff', move: 'swim' }
    ]
  };

  /* ---- 6 · the Underworld: black rock over blue fire ---- */
  var SKULLS = ['..#####...', '.#######..', '.#..#..#..', '.###.###..', '..#####...', '..#.#.#...'];
  var SKULL = [['b', -4, 2, -4, 8, 6, 8, '#d9d0b8'], ['b', -3, 0, -3, 6, 2, 7, '#c4b99c'], ['b', -3, 8, -3, 6, 1, 6, '#d9d0b8'], ['m', -3, 4, 3, 2, 2, 1, null], ['m', -3, 4, 2, 2, 2, 1, '#120c18'], ['b', 0, 3, 3, 1, 1, 1, '#120c18'], ['b', -2, 0, 4, 1, 1, 1, null], ['b', 0, 0, 4, 1, 1, 1, null], ['b', -3, 1, 3, 6, 1, 1, '#efe7d0']];
  var FIRE = [['b', -3, 0, -2, 6, 3, 4, '#ffffff'], ['b', -2, 3, -2, 4, 3, 3, '#ffffff'], ['b', -1, 6, -1, 2, 3, 2, '#ffffff'], ['b', 2, 3, 0, 1, 3, 1, '#ffffff'], ['b', -3, 3, 0, 1, 2, 1, '#ffffff'], ['b', 0, 9, 0, 1, 2, 1, '#ffffff']];
  function fire(at, s) { return { at: at, size: s, core: FIRE, glow: '#54c8ff', move: 'flame', ops: [['b', -4, 0, -3, 8, 1, 7, '#2a2430'], ['m', -5, 0, -1, 2, 2, 3, '#1c1822']] }; }
  TABLES[6] = {
    line: '#54d6ff', edge: '#54d6ff', skirt: '#15111c', air: { c: [0.35, 0.8, 1], up: 0.22 },
    surface: function (p) {
      var s = stones(p.x, p.y, 38), hot = soft(p.x + 90, p.y, 60), c = lit(mix(p.felt, [58, 52, 70], 0.45), 0.72 + s.id * 0.4 + rand(p.x, p.y) * 0.12), b = band(p, 10, SKULLS);
      if (p.i < 25) return b ? [150, 142, 128] : lit(mix(p.felt, [24, 20, 32], 0.6), 0.7);
      if (s.gap < 1.6 + hot * 2) return mix([40, 90, 190], [150, 240, 255], Math.max(0, hot * 1.5 - 0.4));
      return s.gap < 5 + hot * 3 ? mix(c, [50, 110, 200], 0.3) : c;
    },
    rail: function (a, e, y) {
      var r = stones(a, e * 1.5, 7), up = rand(Math.floor(a / 3), Math.floor(e / 2));
      if (y >= 2) return up > (y === 2 ? 0.5 : 0.84) && e > 2 ? hex(lit([74, 66, 88], 0.8 + r.id * 0.5)) : null;
      return r.gap < 1 && y === 1 ? '#3f9fe8' : hex(lit([62, 56, 74], 0.7 + r.id * 0.6));
    },
    things: [fire([-1, 'b', 68], 0.058), { at: [-1, 'b', 50], size: 0.058, ops: SKULL }, fire([-1, 'b', 26], 0.066), { at: [1, 'b', 64], size: 0.05, ops: SKULL }, fire([1, 'b', 36], 0.064), { at: [1, 'b', 18], size: 0.062, ops: SKULL }, fire([-1, 'f', 14], 0.06), fire([1, 'f', 20], 0.06)]
  };

  /* ---- 7 · the House of Gods: marble, gold and laurel ---- */
  var KEY = ['##########', '#.........', '#.#######.', '#.#.....#.', '#.#.###.#.', '#...#...#.', '#####...##'];
  var CLOUD = [['e', 0, 2, 0, 5, 3, 3.4, '#ffffff'], ['e', 5, 1.6, 0.5, 4, 2.2, 2.8, '#f4f6ff'], ['e', -5, 1.4, 0, 3.6, 2, 2.6, '#f4f6ff'], ['e', 1.5, 4, 0, 3, 2.4, 2.4, '#ffffff']];
  function laurel() { var ops = [['b', -4, 0, -4, 8, 1, 8, '#e8c25a'], ['b', -3, 1, -3, 6, 4, 6, '#f2ecdd'], ['b', -4, 5, -4, 8, 1, 8, '#e8c25a']]; return ops.concat(leaves(8, 7, 7, 1, ['#6f9a4a', '#5a8540'], 0.3).map(function (o) { o = o.slice(); o[2] += 6; return o; })); }
  TABLES[7] = {
    line: '#e2b23c', edge: '#ffd76a', skirt: '#b9ad92', air: { c: [1, 0.9, 0.55], up: 0.06 },
    surface: function (p) {
      var v = Math.abs(Math.sin((p.x + p.y * 0.7) * 0.022 + soft(p.x, p.y, 34) * 5.5)), c = lit(mix(p.felt, [226, 228, 236], 0.9), 0.6 + soft(p.x, p.y, 18) * 0.12), b = band(p, 9, KEY);
      if (p.i < 25) return b ? [214, 168, 62] : lit(mix(p.felt, [58, 74, 128], 0.75), 0.75);
      return v < 0.035 ? [212, 166, 70] : v < 0.12 ? mix(c, [140, 128, 118], 0.4) : c;
    },
    rail: function (a, e, y) {
      var s = ((a % 10) + 10) % 10;
      if (y >= 2) return y === 2 && e > 2 && e < 5 ? '#c4beb0' : null;
      if (y === 1) return e < 2.5 || e > 5 ? '#c79a34' : '#b9b3a6';
      return s < 2 ? '#847c6a' : '#b4ac9a';                                                                      // fluted like a column
    },
    things: [{ at: [-1, 'b', 64], size: 0.058, ops: laurel(), move: 'sway' }, { at: [1, 'b', 36], size: 0.062, ops: laurel(), move: 'sway' }, { at: [-1, 'f', 16], size: 0.06, ops: laurel(), move: 'sway' }]
      .concat([[-1, 'b', 36], [1, 'b', 62], [-1, 'b', 8], [1, 'b', 10], [1, 'f', 16]].map(function (at) { return { at: at, size: 0.075, ops: CLOUD, move: 'drift' }; }))
  };

  /* ---- what the dealer pulls when you ask for one shuffle too many ---- pointing along z, held at 0, 0, 0 */
  function arc(c) { var ops = []; for (var y = -15; y <= 15; y++) { var z = 7 - Math.round(y * y / 26); ops.push(['b', 0, y, z, 2, 1, 2, c[Math.abs(y) % 5 === 4 ? 1 : 0]]); } return ops; }
  function scythe() {
    var ops = [['b', 0, -14, 0, 2, 34, 2, '#4a3a2c'], ['b', 0, -5, 0, 2, 2, 2, '#d9d0b8'], ['b', 0, 4, 0, 2, 2, 2, '#d9d0b8'], ['b', -1, 17, -1, 4, 4, 4, '#d9d0b8'], ['m', -1, 18, 3, 1, 1, 1, '#120c18']];
    for (var k = 0; k < 19; k++) { var y = 20 - Math.round(k * k / 26), t = Math.max(1, 5 - Math.floor(k / 4)); ops.push(['b', -1 - k, y - t, 0, 1, t, 1, '#8794a8'], ['b', -1 - k, y - t, 0, 1, 1, 1, '#7fe0ff']); }
    return ops;
  }
  var BOLT = [['b', 1, 9, 0, 4, 5, 2, '#ffffff'], ['b', -1, 5, 0, 4, 5, 2, '#ffffff'], ['b', -3, 1, 0, 9, 4, 2, '#ffffff'], ['b', 2, -3, 0, 4, 4, 2, '#ffffff'], ['b', 0, -7, 0, 4, 4, 2, '#ffffff'], ['b', -1, -10, 0, 3, 3, 2, '#ffffff'], ['b', -2, -13, 0, 2, 3, 2, '#ffffff']];
  V.WEAPONS = {
    1: { size: 1.15, near: 1.75, ops: [['b', -1, -6, -3, 3, 7, 3, '#6b3f22'], ['b', -1, 0, -3, 3, 3, 9, '#9aa3ad'], ['b', -3, -1, 0, 7, 5, 5, '#59616b'], ['b', -1, 1, 5, 3, 3, 9, '#9aa3ad'],
      ['b', -2, 0, 13, 5, 5, 3, '#59616b'], ['b', -1, 1, 15, 3, 3, 1, '#050505'], ['b', 0, 5, 13, 1, 1, 2, '#e9b44c'], ['b', 0, 3, -4, 1, 3, 2, '#e9b44c'], ['b', 0, -2, 0, 1, 2, 3, '#e9b44c']] },
    2: { size: 0.95, near: 1.35, both: true, draw: 7, turn: [0, 0.75, 0.3], ops: arc(['#8a5a2c', '#2fb08a']).concat([['b', 0, -2, 6, 2, 4, 3, '#c23b2a'], ['b', -1, 13, -2, 1, 4, 1, '#ff5a3c'], ['b', 2, 13, -2, 1, 3, 1, '#ffd24a'], ['b', -1, -17, -2, 1, 3, 1, '#3fd6b0']]),
      live: [['b', 0, 0, -1, 1, 1, 19, '#d9b27a'], ['b', -1, -1, 18, 3, 3, 1, '#2a2a34'], ['b', 0, -1, 19, 1, 3, 1, '#2a2a34'], ['b', -1, 0, 19, 3, 1, 1, '#2a2a34'], ['b', 0, 0, 20, 1, 1, 2, '#8fa0b8'], ['b', -1, 0, -1, 3, 1, 4, '#ff5a3c'], ['b', 0, -1, -1, 1, 3, 4, '#3fd6b0'], ['b', 0, -14, -1, 1, 28, 1, '#f2e8d0']] },
    3: { size: 1.1, near: 1.7, glow: '#6dff8a', ops: [['b', -1, -6, -3, 3, 7, 3, '#2b3440'], ['b', -2, 0, -4, 5, 4, 9, '#dfe8f2'], ['b', -1, 4, -3, 3, 2, 5, '#8d99a6'], ['b', 0, 1, 5, 1, 2, 9, '#8d99a6'], ['b', -4, -2, 5, 9, 8, 1, '#c84a3c'], ['b', -3, -1, 7, 7, 6, 1, '#dfe8f2'], ['b', -2, 0, 9, 5, 4, 1, '#c84a3c'], ['b', -2, 0, 11, 5, 4, 2, '#2b3440'], ['b', 0, 6, -4, 1, 2, 3, '#ff5a4a']],
      live: [['b', -1, 1, 13, 3, 2, 1, '#ffffff'], ['b', 0, 0, 13, 1, 4, 1, '#ffffff'], ['b', -1, 4, -4, 3, 1, 1, '#ffffff'], ['b', -3, 1, 2, 1, 2, 2, '#ffffff'], ['b', 3, 1, 2, 1, 2, 2, '#ffffff']] },
    4: { size: 0.95, near: 1.45, swing: 0.12, turn: [-0.5, 0, 0], ops: [['b', 0, 0, -5, 1, 1, 8, '#3a1420'], ['b', -1, -1, -7, 3, 3, 2, '#c9973a'], ['b', -4, 0, 3, 9, 1, 2, '#c9973a'], ['b', 0, -4, 3, 1, 9, 2, '#c9973a'], ['b', -1, -1, 3, 3, 3, 2, '#c01f38'], ['b', 0, 0, 5, 1, 1, 27, '#e4e8f2'], ['b', 0, 1, 5, 1, 1, 22, '#aab2c4'], ['b', 0, 0, 27, 1, 1, 5, '#c01f38']] },
    5: { size: 1, near: 1.45, turn: [-0.45, 0, 0], ops: [['b', 0, 0, -12, 1, 1, 26, '#c08a4a'], ['b', -1, -1, 2, 3, 3, 1, '#5fe3d0'], ['b', -1, -1, 12, 3, 3, 3, '#ffd76a'], ['b', -6, 0, 14, 13, 1, 2, '#ffd76a'], ['m', -6, 0, 16, 1, 1, 8, '#ffe9a0'], ['b', 6, 0, 16, 1, 1, 8, '#ffe9a0'], ['b', 0, 0, 14, 1, 1, 13, '#ffe9a0'], ['b', -5, 0, 21, 1, 1, 1, '#ffd76a'], ['b', 5, 0, 21, 1, 1, 1, '#ffd76a'], ['b', -1, 0, 23, 3, 1, 1, '#ffd76a']] },
    6: { size: 0.9, near: 1.2, swing: 0.16, turn: [0, 0, 0.2], ops: scythe() },
    7: { size: 1.1, near: 1.35, swing: 0.1, glow: '#ffe27a', turn: [0, 0, -0.35], ops: [['b', -1, -1, -2, 3, 3, 2, '#d9a52e']], live: BOLT }
  };

  /* The rim of a table with round ends: how far a point is outside the edge (inside is negative), and how far along the rim it lies from the
     middle of the dealer's side, positive to the right. x from the middle, z from the dealer's edge; w = half the width, d = depth, R = radius of the ends. */
  V.rim = function (x, z, w, d, R) {
    var ax = Math.abs(x), flat = w - R, q = R * Math.PI / 2, side = d - 2 * R, half = 2 * flat + 2 * q + side, e, s;
    if (ax > flat && (z < R || z > d - R)) {
      var dz = z < R ? R - z : z - d + R, t = Math.atan2(dz, ax - flat); e = Math.hypot(dz, ax - flat) - R;
      s = z < R ? flat + q - t * R : flat + q + side + t * R;
    } else {
      var m = Math.min(w - ax, z, d - z); e = -m;
      s = m === w - ax ? flat + q + Math.max(0, Math.min(side, z - R)) : m === z ? Math.min(flat, ax) : half - Math.min(flat, ax);
    }
    return { e: e, a: x < 0 ? -s : s, half: half };
  };
  V.tableRgb = rgb; V.paint = { rand: rand, mix: mix, lit: lit, soft: soft, stones: stones, hex: hex };
})(window);
