/* My Lucky Card — the drinks menus. Every world prints its own: Menus.paint draws the page behind the text, one canvas pixel = one art pixel.
   The lettering and the colours of the text are in style.css (#drink-menu[data-w]), the words in data.js (MENUS). */
(function (root) {
  'use strict';
  var Menus = root.MLC.Menus = {};
  function rand(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function art(c, x, y, rows, colors, flip) {
    rows.forEach(function (r, j) { for (var i = 0; i < r.length; i++) if (colors[r[i]]) { c.fillStyle = colors[r[i]]; c.fillRect(x + (flip ? r.length - 1 - i : i), y + j, 1, 1); } });
  }
  function frame(c, W, H, d, color, t) { t = t || 1; c.fillStyle = color; c.fillRect(d, d, W - 2 * d, t); c.fillRect(d, H - d - t, W - 2 * d, t); c.fillRect(d, d, t, H - 2 * d); c.fillRect(W - d - t, d, t, H - 2 * d); }
  function grain(c, W, H, dark, light, share) { for (var i = 0; i < W * H * share; i++) { c.fillStyle = i % 2 ? dark : light; c.fillRect(Math.floor(rand(i, 1) * W), Math.floor(rand(i, 2) * H), 1 + (i % 3 === 0), 1); } }
  function corners(c, W, H, d, rows, colors) { var w = rows[0].length, h = rows.length, up = rows.slice().reverse(); art(c, d, d, rows, colors); art(c, W - d - w, d, rows, colors, true); art(c, d, H - d - h, up, colors); art(c, W - d - w, H - d - h, up, colors, true); }
  /* An ornament that runs all the way round, always whole, `d` pixels from the edge. */
  function border(c, W, H, d, rows, color) {
    var w = rows[0].length, h = rows.length;
    [[W, H, 0], [W, H, 1], [H, W, 2], [H, W, 3]].forEach(function (s) {
      var len = s[0] - 2 * (d + h), n = Math.max(1, Math.floor(len / w)), from = d + h + Math.floor((len - n * w) / 2);
      c.fillStyle = color;
      for (var k = 0; k < n; k++) rows.forEach(function (r, j) { for (var i = 0; i < w; i++) if (r[i] === '#') { var a = from + k * w + i, b = d + j; if (s[2] === 0) c.fillRect(a, b, 1, 1); else if (s[2] === 1) c.fillRect(a, H - 1 - b, 1, 1); else if (s[2] === 2) c.fillRect(b, a, 1, 1); else c.fillRect(W - 1 - b, a, 1, 1); } });
    });
  }
  function leaf(c, x, y, a, len, fat, color, vein) {
    for (var t = 0; t <= len; t += 0.5) { var r = Math.sin(Math.min(1, t / len + 0.06) * 3.1) * fat; for (var s = -r; s <= r; s += 0.5) { c.fillStyle = Math.abs(s) < 0.5 ? vein : color; c.fillRect(Math.round(x + Math.cos(a) * t - Math.sin(a) * s), Math.round(y + Math.sin(a) * t + Math.cos(a) * s), 1, 1); } }
  }
  /* Calls fn(x, y, angle inward, number) about every `step` pixels along the edge. */
  function around(W, H, step, fn) {
    var n = 0, i;
    for (i = 0; i <= W; i += step) { fn(i, 0, Math.PI / 2, n++); fn(i, H, -Math.PI / 2, n++); }
    for (i = step; i < H; i += step) { fn(0, i, 0, n++); fn(W, i, Math.PI, n++); }
  }

  var STAR = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'];
  var SKULL = ['..#####..', '.#######.', '#########', '#..###..#', '#..###..#', '####.####', '.#######.', '..#.#.#..'];
  var BAT = ['#.....#.#.....#', '##...#####...##', '###############', '.#############.', '...#.#####.#...', '......###......', '.......#.......'];
  var SHELL = ['...###...', '.##.#.##.', '#..#.#..#', '#.#.#.#.#', '#.#.#.#.#', '.#.#.#.#.', '..#####..', '...###...'];
  var SAUCER = ['.....###.....', '....#ooo#....', '..#########..', '#############', '.#y##y#y##y#.', '...#######...'];
  var WEB = ['############', '#.#...#...#.', '##..#...#...', '#.#...#.....', '#..##.......', '#.#..#......', '##...#......', '#...#.......', '#.##........', '##..........', '#...........'];

  var PAGES = {
    1: function (c, W, H, small) {                               // a wanted poster, nailed to the wall
      c.fillStyle = '#e2c48c'; c.fillRect(0, 0, W, H); grain(c, W, H, 'rgba(120,74,30,0.2)', 'rgba(255,240,200,0.35)', 0.12);
      for (var k = 0; k < (small ? 0 : 3); k++) { var x = W * (0.15 + 0.35 * k), y = H * rand(k, 7), r = 9 + k * 3; for (var a = 0; a < 6.28; a += 0.06) if (rand(k, Math.floor(a * 4)) > 0.2) { c.fillStyle = 'rgba(110,60,20,0.22)'; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1); } }      // rings left by glasses
      frame(c, W, H, small ? 3 : 6, '#5a3216'); frame(c, W, H, small ? 5 : 8, '#5a3216');
      around(W, H, 1, function (x, y, a) { var q = x === 0 || x === W ? y : x + 500, d = Math.floor(rand(q >> 1, x > y ? 3 : 4) * 3.4) - (small ? 1 : 0); c.fillStyle = '#6b4020'; c.fillRect(x - (x === W ? 1 : 0) - (x === W ? d : 0), y - (y === H ? 1 : 0) - (y === H ? d : 0), a === 0 || a === Math.PI ? d + 1 : 1, a === 0 || a === Math.PI ? 1 : d + 1); });      // burnt edges
      if (!small) corners(c, W, H, 9, STAR, { '#': '#8a2a1a' });
    },
    2: function (c, W, H, small) {                               // written on a leaf-covered temple wall
      c.fillStyle = '#1d4a2c'; c.fillRect(0, 0, W, H); grain(c, W, H, 'rgba(6,30,14,0.35)', 'rgba(120,190,100,0.12)', 0.16);
      for (var y = 26, r = 0; !small && y < H; y += 26, r++) { c.fillStyle = 'rgba(8,34,18,0.4)'; c.fillRect(0, y, W, 1); for (var x = r % 2 ? 20 : 42; x < W; x += 44) c.fillRect(x, y - 26, 1, 26); }
      border(c, W, H, small ? 3 : 8, small ? ['##.', '#..'] : ['######..', '#.......', '#.####..', '#.#..#..', '...#####'], '#d9a63a');
      var G = ['#2f7a35', '#48993f', '#225f2c', '#6bb84c'];
      around(W, H, small ? 5 : 6, function (x, y, a, n) { leaf(c, x, y, a + (rand(n, 1) - 0.5) * 2, small ? 3 + rand(n, 2) * 3 : 7 + rand(n, 2) * 6, small ? 1 : 2 + rand(n, 3) * 1.2, G[n % 4], '#a6d86a'); });
      if (!small) around(W, H, 37, function (x, y, a, n) { var fx = Math.round(x + Math.cos(a) * 4), fy = Math.round(y + Math.sin(a) * 4), p = ['#ff6aa0', '#ffa63c', '#c884ff'][n % 3]; c.fillStyle = p; c.fillRect(fx - 2, fy - 1, 5, 3); c.fillRect(fx - 1, fy - 2, 3, 5); c.fillStyle = '#ffe680'; c.fillRect(fx, fy, 1, 1); });
    },
    3: function (c, W, H, small) {                               // a screen in a locked laboratory
      c.fillStyle = '#071a14'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(70,255,140,0.06)';
      for (var i = 0; i < W; i += 10) c.fillRect(i, 0, 1, H); for (i = 0; i < H; i += 10) c.fillRect(0, i, W, 1);
      c.fillStyle = 'rgba(0,0,0,0.25)'; for (i = 0; i < H; i += 2) c.fillRect(0, i, W, 1);
      var b = small ? 2 : 5; for (i = -b; i < W + b; i++) for (var j = 0; j < b; j++) { c.fillStyle = ((i + j + 100) % (b * 2)) < b ? '#e8bf2c' : '#15181a'; c.fillRect(i, j, 1, 1); c.fillRect(i, H - 1 - j, 1, 1); }
      c.fillStyle = '#58f090'; var d = small ? 3 : 8, l = small ? 4 : 11; [[d, d, 1, 1], [W - d - 1, d, -1, 1], [d, H - d - 1, 1, -1], [W - d - 1, H - d - 1, -1, -1]].forEach(function (q) { for (i = 0; i < l; i++) { c.fillRect(q[0] + i * q[2], q[1], 1, 1); c.fillRect(q[0], q[1] + i * q[3], 1, 1); } });
      if (small) return;
      for (i = 0; i < 16; i++) { c.fillStyle = 'rgba(110,255,160,' + (0.035 + 0.002 * i) + ')'; c.fillRect(W - 20 - i, 14 + i * 2, 13 + i * 2 - 7, 2); }                    // the beam of a saucer
      art(c, W - 23, 9, SAUCER, { '#': '#9fb4c0', o: '#6dff8a', y: '#ffe45c' });
      for (i = 12; i < H - 12; i += 4) { c.fillStyle = 'rgba(88,240,144,0.5)'; c.fillRect(3, i, 1 + Math.floor(rand(i, 3) * 4), 1); c.fillRect(W - 4 - Math.floor(rand(i, 5) * 4), i, 1 + Math.floor(rand(i, 5) * 4), 1); }
    },
    4: function (c, W, H, small) {                               // velvet, bats and cobwebs
      c.fillStyle = '#3a0716'; c.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var u = Math.abs(x % 16 - 8), v = Math.abs((y + (Math.floor(x / 16) % 2 ? 11 : 0)) % 22 - 11); if (u * 1.4 + v < 5 || Math.abs(u * 1.4 + v - 9) < 1) { c.fillStyle = 'rgba(150,20,50,0.2)'; c.fillRect(x, y, 1, 1); } }
      frame(c, W, H, 0, '#140309', small ? 2 : 4); frame(c, W, H, small ? 3 : 6, '#c89a3c'); if (small) return;
      border(c, W, H, 7, ['#.......', '##.....#', '.##...##', '..#####.', '....#...'], '#7d2036');
      corners(c, W, H, 4, WEB, { '#': 'rgba(230,220,230,0.5)' });
      art(c, 17, 11, BAT, { '#': '#12040a' }); art(c, W - 32, 15, BAT, { '#': '#12040a' });
      for (x = 5; x < W - 5; x++) { var d = Math.floor(Math.max(0, rand(Math.floor(x / 3), 9) - 0.55) * 22); c.fillStyle = '#9c1230'; c.fillRect(x, 0, 1, 3 + d); }                                      // something drips from the top edge
      c.fillRect(0, 0, W, 3);
    },
    5: function (c, W, H, small) {                               // the sea floor, seen through a porthole
      for (var y = 0; y < H; y++) { var t = y / H; c.fillStyle = 'rgb(' + Math.round(20 - 10 * t) + ',' + Math.round(116 - 62 * t) + ',' + Math.round(138 - 50 * t) + ')'; c.fillRect(0, y, W, 1); }
      for (var k = 0; k < (small ? 2 : 5); k++) for (y = 0; y < H * 0.7; y++) { c.fillStyle = 'rgba(190,255,245,' + (0.09 * (1 - y / H / 0.7)) + ')'; c.fillRect(Math.round(W * (0.1 + k * 0.22) - y * 0.12), y, 5 + (k % 3) * 3, 1); }      // sunbeams
      frame(c, W, H, small ? 3 : 8, 'rgba(255,233,176,0.85)');
      border(c, W, H, small ? 0 : 1, ['..##....', '.#..#...', '#....#.#', '......#.'], '#9ff0e4'); if (small) return;
      for (k = 0; k < 26; k++) { var bx = Math.floor(rand(k, 1) * W), by = Math.floor(rand(k, 2) * H), r = 1 + (k % 3); c.fillStyle = 'rgba(200,255,250,0.4)'; for (var a = 0; a < 6.28; a += 0.4) c.fillRect(Math.round(bx + Math.cos(a) * r), Math.round(by + Math.sin(a) * r), 1, 1); }
      for (var x = 0; x < W; x++) { var h = 5 + Math.round(2 * Math.sin(x * 0.11) + 1.5 * Math.sin(x * 0.27)); c.fillStyle = '#d8b878'; c.fillRect(x, H - h, 1, h); if (rand(x, 4) < 0.3) { c.fillStyle = '#b8935a'; c.fillRect(x, H - 1 - Math.floor(rand(x, 5) * h), 1, 1); } }
      [[3, 34, '#2fa062'], [8, 22, '#4cc07a'], [W - 5, 40, '#a558c0'], [W - 10, 25, '#ff7a68'], [W - 15, 15, '#ffa04a'], [13, 14, '#ff7a68']].forEach(function (q, i) { for (y = 0; y < q[1]; y++) { c.fillStyle = q[2]; c.fillRect(q[0] + Math.round(Math.sin(y * 0.35 + i) * 1.6), H - 5 - y, 2, 1); if (y % 6 === 4) c.fillRect(q[0] + Math.round(Math.sin(y * 0.35 + i) * 1.6) + (y % 12 > 6 ? 2 : -2), H - 6 - y, 2, 2); } });
      corners(c, W, H, 9, SHELL, { '#': '#ffd9c0' });
    },
    6: function (c, W, H, small) {                               // charred stone over blue fire
      c.fillStyle = '#17131f'; c.fillRect(0, 0, W, H); grain(c, W, H, 'rgba(0,0,0,0.4)', 'rgba(120,110,160,0.12)', 0.2);
      for (var k = 0; k < (small ? 2 : 7); k++) { var x = rand(k, 3) * W, y = rand(k, 4) * H, a = rand(k, 5) * 6.28; for (var s = 0; s < (small ? 14 : 44); s++) { a += (rand(k * 50 + s, 6) - 0.5) * 1.1; x += Math.cos(a); y += Math.sin(a); c.fillStyle = s % 5 ? '#24407a' : '#3f86d8'; c.fillRect(Math.round(x), Math.round(y), 1, 1); } }
      for (x = 0; x < W; x++) { var h = (small ? 5 : 15) * (0.45 + 0.35 * Math.abs(Math.sin(x * 0.21)) + 0.3 * rand(x >> 1, 8)); [['#1c4fae', 1], ['#3f9fe8', 0.62], ['#b8f0ff', 0.28]].forEach(function (f) { var q = Math.round(h * f[1]); c.fillStyle = f[0]; c.fillRect(x, H - q, 1, q); }); }
      frame(c, W, H, small ? 2 : 5, '#6c6484'); if (small) return;
      border(c, W, H, 1, ['.##.', '#..#'], '#4a4460'); corners(c, W, H, 7, SKULL, { '#': '#d9d0b8' });
    },
    7: function (c, W, H, small) {                               // marble, gold and laurel
      c.fillStyle = '#f2efe8'; c.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var v = Math.abs(Math.sin(x * 0.05 + y * 0.03 + 1.3 * Math.sin(y * 0.045) + 0.5 * Math.sin(y * 0.13))); if (v < 0.02) { c.fillStyle = '#e3cd98'; c.fillRect(x, y, 1, 1); } else if (v < 0.13) { c.fillStyle = 'rgba(130,126,140,0.13)'; c.fillRect(x, y, 1, 1); } }
      frame(c, W, H, 0, '#c9982c', small ? 1 : 2); if (small) { frame(c, W, H, 3, '#c9982c'); return; }
      border(c, W, H, 3, ['######..', '#....#..', '#.##.#..', '#..#.#..', '####.###'], '#c9982c'); frame(c, W, H, 9, '#c9982c');
      [[10, 10, 1, 1], [W - 11, 10, -1, 1], [10, H - 11, 1, -1], [W - 11, H - 11, -1, -1]].forEach(function (q) { for (var k = 0; k < 4; k++) { leaf(c, q[0] + q[2] * k * 4, q[1], q[2] > 0 ? q[3] * 0.7 : Math.PI - q[3] * 0.7, 5, 1.2, '#5f9150', '#3f6b38'); if (k) leaf(c, q[0], q[1] + q[3] * k * 4, q[2] > 0 ? q[3] * 0.8 : Math.PI - q[3] * 0.8, 5, 1.2, '#5f9150', '#3f6b38'); } });      // laurel in the corners
    }
  };
  /* Fills `cv` (its size in art pixels) for world w; small = the cover. */
  Menus.paint = function (w, cv, small) { PAGES[w](cv.getContext('2d'), cv.width, cv.height, small); };
})(window);
