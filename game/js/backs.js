/* My Lucky Card — what stands behind the dealer in the voxel view. The Wild West keeps the wooden cabinet that scene3d.js builds; the other six are described here.
   The wall is cut into bays, 28 cubes wide. x = cubes from the prize (bay 0), u = cubes from the middle of a bay, y = cubes above the prize's shelf (the counter is at -16).
   Two bays in five have no shelves: they are a view of that world.
     wall(x, y, u, k)   colour [r, g, b] of the wall between the shelves        view(u, y, k)   the same for the open bays
     post(add, x, k)    one pillar between two bays                             shelf           colours of a shelf: [top, front edge], glow = the edge shines
     extra(add, glow, x, k, open)   what hangs or stands in a bay; `glow` cubes shine by themselves
     lamp, flame, light   the lamp on the counter and the colour of its light */
(function (root) {
  'use strict';
  var V = root.MLC.Voxels, B = V.BACKS = {}, P = V.paint, rand = P.rand, mix = P.mix, lit = P.lit, soft = P.soft, stones = P.stones, hex = P.hex;
  V.BAY = 28;
  V.openBay = function (k) { return ((k % 5) + 5) % 5 > 2; };
  function pick(list, r) { return list[Math.floor(r * list.length) % list.length]; }
  function ground(y, h) { return y < h; }
  /* A shape drawn with letters, centred on u = 0, its top row at `top`, `s` cubes to a letter. */
  function drawn(art, u, y, top, s) { var r = Math.floor((top - y) / s), c = Math.floor(u / s + art[0].length / 2); return r >= 0 && r < art.length && c >= 0 && c < art[0].length ? art[r][c] : ' '; }

  /* ---- 2 · the Aztec Empire: a temple hall; pyramids and jungle through the doorways ---- */
  var FRET = ['#.......', '##..###.', '###.#.#.', '######..', '########'], LEAF = ['#3f8f3a', '#2f7432', '#58ad45', '#256029'];
  B[2] = {
    shelf: ['#a8946c', '#3fae98'], light: '#ff9a3c',
    wall: function (x, y) {
      var row = Math.floor(y / 9), bx = x + (row & 1 ? 8 : 0), i = Math.floor(bx / 16), v = y - row * 9, h = bx - i * 16, r = rand(i, row + 40), c = lit([150, 128, 90], 0.62 + r * 0.4 + rand(Math.floor(x * 2), Math.floor(y * 2)) * 0.08);
      if (v < 0.6 || h < 0.6) return [40, 38, 24];
      if (row % 3 === 0 && v > 2 && v < 7) return FRET[Math.min(4, Math.floor(7 - v))][((Math.floor(x) % 8) + 8) % 8] === '#' ? lit([54, 170, 146], 0.8 + r * 0.2) : lit([150, 54, 36], 0.8 + r * 0.2);
      if (r > 0.8) { var g = Math.max(Math.abs(h - 8.5), Math.abs(v - 5)); if (g > 2 && g < 3 || g < 1) return lit(c, 0.55); }        // a carved glyph
      return soft(x, y, 11) > 0.68 ? mix(c, [70, 118, 46], 0.75) : c;
    },
    view: function (u, y) {
      var c = mix([255, 158, 66], [120, 58, 110], Math.max(0, Math.min(1, (y + 4) / 40))), d = Math.hypot(u + 5, y - 13), t = Math.floor((y + 12) / 4), half = 12 - t * 1.9;
      if (d < 4.5) c = [255, 236, 160]; else if (d < 7) c = mix(c, [255, 220, 130], 0.5);
      if (y > -12 && t < 5 && Math.abs(u) < half) c = Math.abs(u) < 1.8 ? (Math.floor(y * 2) & 1 ? [214, 170, 112] : [160, 116, 76]) : lit([150, 104, 72], u < 0 ? 0.95 : 0.68);
      if (y >= 8 && y < 13 && Math.abs(u) < 3) c = Math.abs(u) < 1 && y < 11.5 ? [44, 24, 24] : [176, 70, 44];
      if (ground(y, -9 + soft(u + 40, 3, 4) * 6)) c = lit([52, 104, 44], 0.6 + rand(Math.floor(u * 2), Math.floor(y * 2)) * 0.5);
      return c;
    },
    post: function (add, x, k) {
      for (var y = -20, n = 0; y < 60; y += 8, n++) {
        var c = hex(lit([176, 152, 108], 0.7 + rand(k, n) * 0.35)); add('b', x - 3, y, -3, 6, 7, 6, c); add('b', x - 3, y + 7, -3, 6, 1, 5, '#4a4a2c');
        if (n % 3 === 2) { add('b', x - 2, y + 1, 3, 4, 5, 1, '#3fae98'); add('m2', x, y + 4, 4, 1, 1, 1, '#ffe27a'); add('b', x - 1, y + 2, 4, 2, 1, 1, '#b3402c'); }       // a mask
        else if (rand(n, k + 9) > 0.55) add('b', x - 3, y + 3, 3, 3, 3, 1, pick(LEAF, rand(k, y)));
      }
    },
    extra: function (add, glow, x, k, open) {
      var i, j, n;
      if (open) { add('b', x - 14, 27, -3, 28, 5, 6, '#a48c62'); add('e', x, 30, 3, 6, 6, 1.6, '#e9b44c'); add('e', x, 30, 4, 3, 3, 1.6, '#3fae98'); for (i = 0; i < 8; i++) add('b', x + Math.round(Math.cos(i * 0.785) * 7) - 1, 29 + Math.round(Math.sin(i * 0.785) * 7), 3, 2, 2, 1, '#e9b44c'); }
      for (i = -12; i < 13; i += 3) for (n = 0; n < 3; n++) if (rand(i + x, n) > (open ? 0.35 : 0.72)) { var len = 3 + Math.floor(rand(n, i + x) * (open ? 9 : 5)), top = open ? 26 : [-2, 12, 27][n]; if (open && n) continue; for (j = 0; j < len; j++) add('b', x + i + (j % 3 === 1 ? 1 : 0), top - j, 3, j === len - 1 ? 1 : 2, 1, 1, pick(LEAF, rand(j, i))); }
    },
    lamp: [['b', -4, 0, -4, 8, 2, 8, '#8c7850'], ['b', -2, 2, -2, 4, 3, 4, '#a8946c'], ['b', -5, 5, -5, 10, 2, 10, '#3fae98'], ['b', -5, 7, -5, 10, 1, 10, '#c79a3a'], ['b', -4, 7, -4, 8, 1, 8, '#2a1408']],
    flame: [['b', -3, 8, -3, 6, 2, 6, '#ff7a1e'], ['b', -2, 10, -2, 4, 3, 4, '#ffb03a'], ['b', -1, 13, -1, 2, 3, 2, '#ffe9a0']]
  };

  /* ---- 3 · Area 51: a laboratory; the open bays are tanks with somebody in them ---- */
  var VISITOR = ['..####..', '.######.', '########', '#oo##oo#', '#ooo#oo#', '.#o##o#.', '..####..', '...##...', '..####..', '.######.', '#.####.#', '#.####.#', '..#..#..', '..#..#..', '..#..#..'];
  B[3] = {
    shelf: ['#5b6875', '#6dff8a'], glow: true, light: '#7dffa0',
    wall: function (x, y, u, k) {
      var px = Math.floor(x / 14), py = Math.floor((y + 3) / 14.5), h = x - px * 14, v = y + 3 - py * 14.5, r = rand(px, py + 20), c = lit([98, 114, 130], 0.6 + r * 0.3);
      if (h < 0.6 || v < 0.6) return [22, 28, 34];
      if (r < 0.3 && h > 2 && h < 12 && v > 4 && v < 11) {                                // a screen with a pulse on it
        if (h < 2.6 || h > 11.4 || v < 4.6 || v > 10.4) return [30, 36, 42];
        return Math.abs(v - 7.5 - 2 * Math.sin(h * 1.3 + r * 40) * Math.sin(h * 0.5)) < 0.5 ? [150, 255, 170] : [10, 46, 26];
      }
      if (r > 0.8 && h > 3 && h < 11 && v > 4 && v < 11) return Math.floor(v * 2) & 1 ? [24, 30, 36] : lit(c, 1.15);        // an air vent
      if (r > 0.55 && r < 0.62 && v > 3 && v < 6) return Math.floor((h + v) / 1.5) & 1 ? [214, 172, 38] : [28, 28, 30];
      if ((h < 2.1 && h > 1.4 || h > 12.6 && h < 13.3) && (v > 1.4 && v < 2.1 || v > 12.7 && v < 13.4)) return lit(c, 1.5);
      return c;
    },
    view: function (u, y) {
      var c = lit(mix([26, 140, 74], [90, 255, 140], Math.max(0, 1 - Math.abs(u) / 13)), 0.55 + 0.3 * Math.max(0, 1 - Math.abs(y - 6) / 26)), s = drawn(VISITOR, u, y, 21, 2);
      if (s === '#') c = lit([70, 104, 84], 0.9 + rand(Math.floor(u), Math.floor(y)) * 0.12); else if (s === 'o') c = [8, 14, 12];
      if (s === ' ' || s === '.') { var b = rand(Math.floor(u), Math.floor(y / 1.5)); if (b > 0.955) c = [200, 255, 214]; }
      return Math.abs(u) > 11.4 ? [180, 255, 200] : c;
    },
    post: function (add, x, k) {
      add('b', x - 2, -20, -3, 4, 80, 5, '#6b7884'); add('b', x - 3, -20, -3, 1, 80, 4, '#3a444e'); add('b', x + 2, -20, -3, 1, 80, 4, '#3a444e');
      for (var y = -18; y < 58; y += 6) { add('b', x - 2, y, 2, 4, 1, 1, (y / 6 & 3) === 1 ? '#d6ac26' : '#8d99a6'); }
      if (k % 2) for (y = 2; y < 8; y++) add('b', x - 2, y, 2, 4, 1, 1, y & 1 ? '#1c1c1e' : '#d6ac26');
    },
    extra: function (add, glow, x, k, open) {
      if (open) { add('b', x - 14, -16, -3, 28, 4, 7, '#46525e'); add('b', x - 14, 25, -3, 28, 4, 7, '#46525e'); glow('b', x - 11, -12, 2, 22, 1, 2, '#6dff8a'); glow('b', x - 11, 24, 2, 22, 1, 2, '#6dff8a'); for (var i = -9; i < 10; i += 6) glow('b', x + i, -14, 4, 2, 1, 1, i > 0 ? '#ff5a4a' : '#ffd23e'); }
      else { add('b', x - 14, 10, -14, 28, 1, 2, '#8d99a6'); if (k & 1) glow('b', x - 9, 11, 3, 18, 1, 1, '#d8fff0'); }
    },
    lamp: [['b', -4, 0, -4, 8, 2, 8, '#46525e'], ['b', -3, 2, -3, 6, 1, 6, '#8d99a6'], ['b', -3, 13, -3, 6, 1, 6, '#8d99a6'], ['b', -2, 14, -2, 4, 1, 4, '#46525e']],
    flame: [['b', -2, 3, -2, 4, 10, 4, '#6dff8a'], ['b', -1, 5, -1, 2, 3, 4, '#e6ffec'], ['b', -2, 10, -1, 2, 1, 4, '#e6ffec']]
  };

  /* ---- 4 · Dracula's castle: gothic stone, red curtains, and the moon through tall windows ---- */
  B[4] = {
    shelf: ['#4a3040', '#a8283c'], light: '#ff9a4a',
    wall: function (x, y, u) {
      var arch = Math.hypot(u, Math.max(0, y - 12) * 0.62), row = Math.floor(y / 6), bx = x + (row & 1 ? 5 : 0), i = Math.floor(bx / 10), c = lit([112, 98, 124], 0.55 + rand(i, row + 30) * 0.35);
      if (y - row * 6 < 0.6 || bx - i * 10 < 0.6) c = [30, 24, 38];
      if (arch > 10.5 && arch < 12) return lit([146, 130, 156], 0.75);
      if (arch <= 10.5) { var fold = Math.sin(u * 1.5 + Math.sin(y * 0.12)); c = lit([138, 22, 40], 0.55 + fold * 0.24); if (Math.floor(y / 5 + Math.floor((u + 40) / 4)) % 2 === 0 && Math.hypot(((u + 40) % 4) - 2, ((y + 50) % 5) - 2.5) < 0.9) c = lit([214, 150, 60], 0.75); }
      return c;
    },
    view: function (u, y) {
      var a = Math.abs(u), top = 24 - a * a * 0.11, c = mix([52, 54, 112], [16, 14, 40], Math.max(0, Math.min(1, (y + 10) / 36))), d = Math.hypot(u - 3, y - 10);
      if (d < 6.5) c = rand(Math.floor(u), Math.floor(y)) > 0.8 ? [214, 214, 190] : [242, 240, 214]; else if (d < 9) c = mix(c, [190, 190, 210], 0.35); else if (rand(Math.floor(u * 2), Math.floor(y * 2)) > 0.988) c = [235, 235, 255];
      if (ground(y, -6 + Math.max(0, 6 - Math.abs(u + 6) * 0.9) + soft(u + 9, 1, 3) * 3)) c = [16, 12, 26];                       // hills, and a tower
      if (u > -8 && u < -5 && y < 5 || u > -9 && u < -4 && y >= 5 && y < 6.5) c = [16, 12, 26]; if (u > -7 && u < -6 && y > 1 && y < 3) c = [255, 190, 80];
      var bat = drawn(['#...#', '##.##', '#####', '.#.#.'], u - 5, y, 15, 1); if (bat === '#') c = [14, 10, 20];
      if (y > top || a > 12) return [70, 58, 84];
      if (y > top - 2.4) return pick([[190, 40, 56], [214, 160, 60], [80, 70, 170]], rand(Math.floor(u / 2), 5));                  // coloured glass under the arch
      return a < 0.5 || Math.abs(((y + 40) % 11) - 0.5) < 0.5 ? [38, 30, 46] : c;
    },
    post: function (add, x, k) {
      [-2, 0, 1].forEach(function (i, n) { add('b', x + i, -20, -3, n === 1 ? 1 : 2, 80, n === 1 ? 6 : 5, ['#6a5c78', '#8a7c98', '#54485f'][n]); });
      [-20, 6, 33].forEach(function (y) { add('b', x - 4, y, -3, 8, 2, 7, '#94869f'); add('b', x - 3, y + 2, -3, 6, 1, 6, '#6a5c78'); });
      if (k % 2) { add('b', x - 2, 9, 4, 4, 4, 3, '#54485f'); add('m2', x, 11, 7, 1, 1, 1, '#ff4a4a'); add('m2', x, 13, 5, 2, 2, 1, '#54485f'); add('b', x - 5, 9, 4, 10, 2, 1, '#43394d'); }         // a gargoyle
    },
    extra: function (add, glow, x, k, open) {
      if (open) { [-1, 1].forEach(function (s) { for (var i = 0; i < 4; i++) add('b', x + (s < 0 ? -14 + i : 13 - i), -16, 2, 1, 46 - i * 2, 2 + (i & 1), i & 1 ? '#8c1426' : '#6a0e1e'); add('b', x + (s < 0 ? -14 : 10), -2, 4, 4, 2, 2, '#d69a3c'); }); add('b', x - 14, 28, 2, 28, 3, 4, '#8c1426'); return; }
      [0, 1].forEach(function (n) { if (rand(k, n + 3) < 0.45) return; var y = Math.round(n * 14.5), at = x + (rand(n, k) < 0.5 ? -9 : 8); [0, 2, 4].forEach(function (i) { var h = 3 + (i * 3 + k + 30) % 4; add('b', at + i - 2, y, 2, 1, h, 1, '#f0e4cc'); glow('b', at + i - 2, y + h, 2, 1, 2, 1, '#ffc04a'); }); });
    },
    lamp: [['b', -3, 0, -3, 6, 1, 6, '#54485f'], ['b', -1, 1, -1, 2, 8, 2, '#94869f'], ['b', -6, 6, -1, 12, 1, 2, '#94869f'], ['m', -6, 7, -1, 2, 4, 2, '#f0e4cc'], ['b', -1, 9, -1, 2, 5, 2, '#f0e4cc']],
    flame: [['m', -6, 11, -1, 2, 3, 2, '#ffb03a'], ['b', -1, 14, -1, 2, 3, 2, '#ffb03a'], ['b', 0, 15, 0, 1, 3, 1, '#fff0b0']]
  };

  /* ---- 5 · Atlantis: a sunken hall of coral, with the open sea in the great shell windows ---- */
  B[5] = {
    shelf: ['#d8c8a0', '#5fe3d0'], light: '#8af0ff',
    wall: function (x, y) {
      var s = stones(x + 400, y + 100, 9), c = lit(mix([44, 122, 132], [96, 164, 150], s.id), 0.6 + s.id * 0.3), wave = Math.sin(x * 0.42 + Math.sin(y * 0.3) * 2) + Math.sin(y * 0.55 + Math.sin(x * 0.21) * 2);
      if (s.gap < 0.9) c = [16, 58, 70]; else if (s.id > 0.86) c = mix(c, [255, 122, 106], 0.55);
      return Math.abs(wave) < 0.14 ? mix(c, [190, 255, 240], 0.45) : c;                          // light that the water throws on the wall
    },
    view: function (u, y) {
      var c = mix([10, 58, 104], [64, 190, 206], Math.max(0, Math.min(1, (y + 14) / 42))), ray = Math.sin((u + y * 0.45) * 0.75);
      if (ray > 0.72) c = mix(c, [190, 255, 246], 0.22 * Math.max(0, Math.min(1, (y + 14) / 30)));
      [['##....###..', '###.######.', '.########o#', '###.######.', '##....###..', -3, 14, 1, [255, 176, 64]], ['#...##.', '##.###o', '#...##.', 5, 3, 1, [255, 122, 140]], ['#...##.', '##.###o', '#...##.', -5, -2, 1, [240, 226, 110]]].forEach(function (f) {
        var n = f.length - 4, s = drawn(f.slice(0, n), u - f[n], y, f[n + 1], f[n + 2]); if (s === '#') c = f[n + 3]; else if (s === 'o') c = [12, 24, 40];
      });
      var weed = Math.abs(((u + 30) % 5) - 2.5 - Math.sin(y * 0.6 + u)) < 0.7 && y < -4 + rand(Math.floor((u + 30) / 5), 2) * 9; if (weed) c = [40, 150, 96];
      if (ground(y, -10 + soft(u + 20, 2, 5) * 3)) c = lit([214, 196, 140], 0.7 + rand(Math.floor(u * 2), Math.floor(y * 2)) * 0.2);
      return c;
    },
    post: function (add, x, k) {
      add('b', x - 2, -20, -3, 5, 80, 5, '#b9c8b4'); for (var y = -20; y < 60; y++) if (y % 2) add('b', x - 2 + ((y >> 1) % 5 + 5) % 5, y, 2, 1, 2, 1, '#8ea894');               // a twisted column
      [-19, 24].forEach(function (y) { add('b', x - 4, y, -3, 9, 3, 7, '#e4dcc0'); });
      for (var i = 0; i < 5; i++) { var cy = -14 + i * 12 + Math.floor(rand(k, i) * 6), s = rand(i, k) < 0.5 ? -1 : 1, c = pick(['#ff7a6a', '#ff9a80', '#c86ad8', '#ffc24a'], rand(k + 5, i)); add('b', x, cy, 3, 1, 4, 1, c); add('b', x + s, cy + 2, 3, 1, 4, 1, c); add('b', x + s * 2, cy + 4, 3, 1, 3, 1, c); add('b', x - s, cy + 3, 3, 1, 2, 1, c); }
    },
    extra: function (add, glow, x, k, open) {
      var i;
      if (open) for (i = 0; i <= 12; i++) { var a = i / 12 * 3.1416, X = Math.round(Math.cos(a) * 12), Y = 16 + Math.round(Math.sin(a) * 11); add('b', x + X - 2, Y, -2, 4, 4, 6, i & 1 ? '#ffd9c0' : '#ff9a80'); glow('b', x + X, Y + 1, 4, 1, 1, 1, '#fff6ea'); }
      else for (i = 0; i < 3; i++) if (rand(k, i + 7) > 0.5) glow('b', x - 8 + Math.floor(rand(i, k) * 16), Math.round(i * 14.5) + 9, 2, 1, 1, 1, '#d8fffa');         // bubbles
    },
    lamp: [['b', -4, 0, -3, 8, 1, 6, '#ff9a80'], ['b', -5, 1, -4, 10, 2, 8, '#ffd9c0'], ['b', -5, 3, -4, 10, 5, 2, '#ff9a80'], ['b', -4, 8, -4, 8, 3, 1, '#ffd9c0'], ['b', -2, 11, -4, 4, 1, 1, '#ff9a80']],
    flame: [['e', 0, 6, 1, 3.2, 3.2, 3.2, '#c8fff8'], ['b', -1, 7, 3, 1, 1, 1, '#ffffff']]
  };

  /* ---- 6 · the Underworld: a black cave with skulls in the rock; the Styx and its ferryman in the openings ---- */
  var SKULL = ['.#####.', '#######', '#oo#oo#', '#oo#oo#', '###o###', '.#####.', '.#o#o#.'], BOAT = ['....#......', '...###..o..', '...###..#..', '...####.#..', '...######..', '...###..#..', '#..###..#.#', '###########', '.#########.'];
  B[6] = {
    shelf: ['#3a3c54', '#54d6ff'], glow: true, light: '#5cc8ff',
    wall: function (x, y, u, k) {
      var s = stones(x + 500, y + 90, 11), c = lit([74, 72, 104], 0.45 + s.id * 0.5), n = Math.floor((y + 1) / 14.5), sk = drawn(SKULL, u + (rand(k, n) < 0.5 ? 6 : -6), y, n * 14.5 + 11, 1);
      if (s.gap < 1) c = rand(Math.floor(x / 30), 3) > 0.55 ? [40, 120, 160] : [12, 12, 24];              // the river shines through some of the cracks
      if (rand(n, k + 4) > 0.4) { if (sk === '#') return lit([206, 200, 184], 0.72); if (sk === 'o') return [40, 150, 196]; }
      return c;
    },
    view: function (u, y) {
      var c = mix([22, 70, 104], [10, 10, 30], Math.max(0, Math.min(1, (y + 8) / 30))), roof = 22 - soft(u + 70, 1, 3) * 13, b = drawn(BOAT, u, y, 6.5, 1.6);
      if (y > roof) return lit([40, 38, 62], 0.7 + rand(Math.floor(u), Math.floor(y)) * 0.3);
      if (Math.hypot(u - 7, y - 12) < 1.2 || Math.hypot(u + 9, y - 9) < 0.9) c = [150, 236, 255];       // souls
      if (y < -4) c = Math.sin(u * 1.1 + Math.floor(y) * 2.1) > 0.6 ? [140, 236, 255] : mix([20, 104, 150], [8, 40, 74], (-4 - y) / 12);
      if (b === '#') c = y < -4 ? [74, 50, 40] : [28, 24, 40]; else if (b === 'o') c = [255, 214, 120];
      return c;
    },
    post: function (add, x, k) {
      for (var y = -20; y < 60; y++) { var w = 2 + Math.round(1.6 * Math.abs(Math.sin((y + k * 7) * 0.13))), c = hex(lit([84, 82, 116], 0.6 + rand(k, y) * 0.35)); add('b', x - w, y, -3, w * 2, 1, 3 + w, c); }     // rock that dripped into pillars
      add('b', x - 1, -20, 2, 2, 80, 2, '#565878');
    },
    extra: function (add, glow, x, k, open) {
      var i, n;
      for (i = -13; i < 14; i += 2) { var len = 2 + Math.floor(rand(i + x, 8) * (open ? 9 : 5)); if (open || rand(x, i) > 0.5) for (n = 0; n < len; n++) add('b', x + i, (open ? 27 : 12) - n, 1, n < len / 2 ? 2 : 1, 1, 2, n < len / 2 ? '#4a4a68' : '#6a6a90'); }
      if (open) add('b', x - 14, 28, -3, 28, 4, 6, '#4a4a68');
      else if (rand(k, 2) > 0.4) { i = x + (k & 1 ? 9 : -10); add('b', i - 1, 0, 2, 3, 2, 1, '#cfc8b6'); glow('b', i - 1, 2, 2, 3, 2, 1, '#3aa8ff'); glow('b', i, 4, 2, 1, 2, 1, '#bff4ff'); }
    },
    lamp: [['b', -4, 0, -3, 8, 2, 6, '#8e887a'], ['b', -4, 2, -4, 8, 5, 8, '#d8d0bc'], ['b', -3, 7, -3, 6, 1, 6, '#d8d0bc'], ['m', -3, 3, 3, 2, 3, 1, '#14141f'], ['b', -1, 2, 3, 2, 1, 1, '#14141f']],
    flame: [['b', -3, 8, -3, 6, 2, 6, '#2f8cff'], ['b', -2, 10, -2, 4, 3, 4, '#54d6ff'], ['b', -1, 13, -1, 2, 3, 2, '#e4fbff']]
  };

  /* ---- 7 · Olympus: a white colonnade above the clouds ---- */
  function cloud(x, y) { return soft(x + 300, y * 2.4 + 90, 13) * 0.65 + soft(x + 90, y * 2.4 + 40, 5) * 0.35; }
  B[7] = {
    shelf: ['#efe8d8', '#e9b44c'], light: '#ffe2a0',
    wall: function (x, y) {
      var c = mix([214, 226, 244], [84, 134, 214], Math.max(0, Math.min(1, (y + 14) / 50))), f = cloud(x, y) + (y < -2 ? 0.16 : 0);
      if (f > 0.58) c = mix(c, f > 0.7 ? [255, 250, 236] : [236, 226, 232], 0.9);
      return c;
    },
    view: function (u, y, k) {
      var c = mix([255, 220, 160], [104, 152, 224], Math.max(0, Math.min(1, (y + 6) / 34))), a = Math.abs(u), d = Math.hypot(u, y - 7);
      if (Math.sin(Math.atan2(y - 7, u) * 9) > 0.5 && d > 9) c = mix(c, [255, 246, 200], 0.4);
      if (y > -3 && y < 6 && a < 9) c = Math.floor(a / 1.5) & 1 ? [150, 130, 150] : [255, 248, 232];                              // a temple on its cloud
      if (y >= 6 && y < 7.5 && a < 10) c = [233, 190, 96]; if (y >= 7.5 && a < 10 - (y - 7.5) * 1.8) c = [255, 248, 232]; if (y >= -5 && y <= -3 && a < 11) c = [240, 228, 206];
      return y < -5 + soft(u + 60, k, 4) * 5 && y < -3 || y < -7 ? lit([255, 248, 240], 0.86 + soft(u + 10, y, 3) * 0.14) : c;
    },
    post: function (add, x) {
      for (var i = -3; i < 3; i++) add('b', x + i, -20, -3, 1, 44, i & 1 ? 6 : 5, i & 1 ? '#fbf6ea' : '#cfc8bc');           // fluted marble
      add('b', x - 4, -20, -3, 8, 4, 8, '#efe8d8'); add('b', x - 4, 24, -3, 8, 2, 8, '#e9b44c'); add('b', x - 5, 26, -3, 10, 2, 8, '#fbf6ea'); add('m2', x, 23, 4, 3, 2, 2, '#e9b44c'); add('m2', x, 22, 4, 2, 1, 2, '#c08a2c');
    },
    extra: function (add, glow, x, k, open) {
      add('b', x - 14, 28, -4, 28, 4, 8, '#efe8d8'); add('b', x - 14, 32, -4, 28, 1, 9, '#e9b44c'); for (var i = -12; i < 13; i += 5) add('b', x + i, 29, 4, 3, 2, 1, '#e9b44c');
      if (open) for (i = -10; i <= 10; i++) add('b', x + i, 25 - Math.round((1 - i * i / 100) * 4), 2, 1, 2, 2, i % 3 ? '#5f9a48' : '#e9b44c');       // a garland
    },
    lamp: [['b', -3, 0, -3, 6, 1, 6, '#efe8d8'], ['b', -1, 1, -1, 2, 5, 2, '#e9b44c'], ['b', -4, 6, -4, 8, 2, 8, '#e9b44c'], ['b', -5, 8, -5, 10, 1, 10, '#ffe28a'], ['b', -4, 8, -4, 8, 1, 8, '#7a4a14']],
    flame: [['b', -3, 9, -3, 6, 2, 6, '#ffc24a'], ['b', -2, 11, -2, 4, 3, 4, '#ffe28a'], ['b', -1, 14, -1, 2, 2, 2, '#ffffff']]
  };

  /* Everything scene3d.js needs for one world: { shelves, frame, shine: lists of cubes, dots: function that paints the wall }. */
  V.back = function (w) {
    var b = B[w], frame = [], shine = [], shelf = [], k;
    function into(list) {
      return function (t) {
        var p = Array.prototype.slice.call(arguments, 1);
        if (t === 'm2') { list.push(['b', p[0] - 1 - p[3]].concat(p.slice(1)), ['b', p[0] + 1].concat(p.slice(1))); return; }        // two of them, left and right of x
        list.push([t].concat(p));
      };
    }
    for (k = -5; k <= 6; k++) {
      var x = k * V.BAY, open = V.openBay(k); b.post(into(frame), x + 14, k); if (b.extra) b.extra(into(frame), into(shine), x, k, open);
      if (!open) shelf.push(['b', x - 14, -2, -17, 28, 2, 20, b.shelf[0]]);
    }
    frame.push(['b', -154, -36, -17, 336, 22, 1, hex(lit(V.tableRgb(b.shelf[0]), 0.55))]);           // the foot of the wall, down behind the counter
    return {
      frame: frame, shine: shine, shelf: shelf, edge: shelf.map(function (s) { return ['b', s[1], -2, 3, 28, 1, 1, b.shelf[1]]; }),
      /* The wall behind it all, two dots to a cube; darker away from each compartment's light. */
      wall: function (canvas, x0, y0) {
        var W = canvas.width, H = canvas.height, c = canvas.getContext('2d'), im = c.createImageData(W, H), i, j, n = 0;
        for (j = 0; j < H; j++) for (i = 0; i < W; i++) {
          var x = x0 + (i + 0.5) / 2, y = y0 + (H - j - 0.5) / 2, k = Math.round(x / V.BAY), u = x - k * V.BAY, open = V.openBay(k), v = ((y + 1) % 14.5 + 14.5) % 14.5;
          var p = open ? b.view(k % 2 ? u : -u, y, k) : b.wall(x, y, u, k), f = open ? 1.25 : Math.max(0.3, 1.2 - Math.hypot(u / 15, (v - 3) / 15) * 0.85);
          im.data[n++] = p[0] * f; im.data[n++] = p[1] * f; im.data[n++] = p[2] * f; im.data[n++] = 255;
        }
        c.putImageData(im, 0, 0);
      }
    };
  };
})(window);
