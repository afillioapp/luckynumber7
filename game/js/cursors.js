/* My Lucky Card — a pixel-art mouse cursor for every world. The player can change its shape, colour and size per world. */
(function (root) {
  'use strict';
  var C = root.MLC.Cursors = {};
  var N = 18, INK = '#160d0a';

  /* Each shape points at `hot`. Strokes are [x0, y0, x1, y1, thickness, colour]; 'main' is the colour the player picks,
     'light' a paler version of it. The dark outline is added by code. */
  C.SHAPES = {
    glove: { name: 'Leather glove', hot: [5, 1], art: [
      [5, 1, 5, 9, 2, 'main'], [8, 5, 8, 9, 2, 'main'], [11, 6, 11, 9, 2, 'main'], [14, 7, 14, 11, 1, 'main'], [5, 9, 13, 9, 1, 'main'], [5, 10, 13, 10, 3, 'main'], [6, 12, 12, 12, 2, 'main'],
      [1, 8, 4, 11, 2, 'main'], [7, 5, 7, 8, 1, INK], [10, 6, 10, 8, 1, INK], [13, 7, 13, 8, 1, INK], [5, 1, 5, 7, 1, 'light'], [6, 14, 13, 14, 1, '#e9dcc0'], [6, 15, 13, 15, 1, '#c1272d']] },
    dagger: { name: 'Obsidian dagger', hot: [1, 1], art: [[1, 1, 9, 9, 2, 'main'], [1, 1, 8, 8, 1, 'light'], [12, 7, 7, 12, 1, '#f2c14e'], [11, 11, 15, 15, 2, '#7a3d22']] },
    saucer: { name: 'Flying saucer', hot: [8, 1], art: [
      [8, 1, 9, 1, 1, 'light'], [7, 2, 10, 2, 1, 'light'], [6, 3, 11, 3, 1, 'main'], [6, 4, 11, 4, 1, 'main'], [3, 5, 14, 5, 1, '#c3d2dc'], [1, 6, 15, 6, 2, '#8fa3b2'], [3, 8, 14, 8, 1, '#5f7382'],
      [3, 7, 3, 7, 1, 'light'], [8, 7, 9, 7, 1, 'light'], [14, 7, 14, 7, 1, 'light'], [7, 10, 5, 15, 1, 'main'], [8, 10, 8, 15, 2, 'light'], [10, 10, 12, 15, 1, 'main']] },
    stake: { name: 'Vampire stake', hot: [1, 1], art: [[3, 3, 7, 7, 2, 'main'], [6, 6, 13, 13, 3, 'main'], [4, 4, 13, 13, 1, 'light'], [1, 1, 4, 4, 1, '#ff3b45'], [2, 3, 3, 4, 1, '#ff3b45'], [12, 9, 9, 12, 1, '#e8edf4']] },
    trident: { name: 'Trident', hot: [1, 1], art: [[1, 1, 15, 15, 1, 'main'], [6, 1, 9, 4, 1, 'main'], [1, 6, 4, 9, 1, 'main'], [9, 4, 4, 9, 1, 'light'], [10, 10, 16, 16, 1, '#c9981f'], [1, 1, 3, 3, 1, 'light']] },
    torch: { name: 'Soul torch', hot: [1, 1], art: [[1, 1, 6, 6, 2, 'main'], [4, 3, 7, 6, 2, 'main'], [3, 4, 6, 7, 2, 'main'], [4, 4, 6, 6, 2, 'light'], [10, 6, 6, 10, 1, '#d8d2c0'], [9, 9, 15, 15, 2, '#5b4638']] },
    bolt: { name: 'Lightning bolt', hot: [1, 1], art: [[1, 1, 5, 8, 2, 'main'], [5, 8, 9, 7, 2, 'main'], [9, 7, 15, 15, 2, 'main'], [1, 1, 5, 8, 1, 'light'], [9, 7, 13, 12, 1, 'light']] },
    system: { name: 'Normal mouse' }
  };
  C.WORLD = [null, { shape: 'glove', color: '#b5763a' }, { shape: 'dagger', color: '#25a87a' }, { shape: 'saucer', color: '#4fe06f' }, { shape: 'stake', color: '#a9743f' },
    { shape: 'trident', color: '#3fcfbb' }, { shape: 'torch', color: '#38bdf0' }, { shape: 'bolt', color: '#ffc93c' }];
  C.SIZES = { normal: 2, large: 3 };

  C.valid = function (field, value) {
    return field === 'shape' ? Object.prototype.hasOwnProperty.call(C.SHAPES, value) : field === 'size' ? Object.prototype.hasOwnProperty.call(C.SIZES, value) : field === 'color' && /^#[0-9a-f]{6}$/i.test(value);
  };
  /* The world's own cursor, with whatever the player changed. */
  C.config = function (saved, w) {
    var own = (saved && saved[w]) || {}, cf = { shape: C.WORLD[w].shape, color: C.WORLD[w].color, size: 'normal' };
    for (var k in cf) if (C.valid(k, own[k])) cf[k] = own[k];
    return cf;
  };

  function lighter(hex) { return '#' + [1, 3, 5].map(function (i) { var v = parseInt(hex.substr(i, 2), 16); return ('0' + Math.round(v + (255 - v) * 0.5).toString(16)).slice(-2); }).join(''); }
  C.canvas = function (cf, scale, outline) {
    var g = {}, c = document.createElement('canvas'), x = c.getContext('2d'), light = lighter(cf.color);
    c.width = c.height = N * scale;
    (C.SHAPES[cf.shape].art || []).forEach(function (s) {
      var n = Math.max(Math.abs(s[2] - s[0]), Math.abs(s[3] - s[1])), ink = s[5] === 'main' ? cf.color : s[5] === 'light' ? light : s[5];
      for (var i = 0; i <= n; i++) for (var a = 0; a < s[4]; a++) for (var b = 0; b < s[4]; b++) g[(Math.round(s[0] + (s[2] - s[0]) * (n ? i / n : 0)) + a) + ',' + (Math.round(s[1] + (s[3] - s[1]) * (n ? i / n : 0)) + b)] = ink;
    });
    function dot(px, py, color) { x.fillStyle = color; x.fillRect(px * scale, py * scale, scale, scale); }
    for (var y = 0; y < N; y++) for (var q = 0; q < N; q++) {
      if (g[q + ',' + y]) dot(q, y, g[q + ',' + y]);
      else if (g[(q - 1) + ',' + y] || g[(q + 1) + ',' + y] || g[q + ',' + (y - 1)] || g[q + ',' + (y + 1)]) dot(q, y, outline || INK);
    }
    return c;
  };
  /* The page's rules use --cur for the plain cursor and --cur-hand over anything that can be clicked (same shape, bright outline). */
  C.apply = function (cf) {
    var st = document.documentElement.style, sh = C.SHAPES[cf.shape], k = C.SIZES[cf.size];
    if (!sh.art) { st.removeProperty('--cur'); st.removeProperty('--cur-hand'); return; }
    function css(outline, fallback) { return 'url(' + C.canvas(cf, k, outline).toDataURL() + ') ' + sh.hot[0] * k + ' ' + sh.hot[1] * k + ', ' + fallback; }
    st.setProperty('--cur', css(INK, 'default')); st.setProperty('--cur-hand', css('#ffffff', 'pointer'));
  };
})(window);
