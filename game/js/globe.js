/* My Lucky Card — the Earth in the time portal. The picture of the Earth comes from tools/build-worlds.py (js/map-worlds.js); it is turned and shaded here, pixel by pixel. */
(function (root) {
  'use strict';
  var N = 176, R = 78, C = N / 2, calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  /* Where and when each world is, by world number. `y` is the year, for the order on the timeline; `c` is the colour of the age. */
  var AGES = [null,
    { lon: -103, lat: 31, y: 1870, when: '1870s', where: 'Texas', c: '#a8481f' },
    { lon: -99, lat: 19.5, y: 1500, when: '1500', where: 'The Valley of Mexico', c: '#2f8a3f' },
    { lon: -115.8, lat: 37.2, y: 1955, when: '1955', where: 'Groom Lake, Nevada', c: '#8fae1f' },
    { lon: 25, lat: 47.2, y: 1893, when: '1893', where: 'The Borgo Pass, Transylvania', c: '#a01838' },
    { lon: -24, lat: 35, y: -9600, when: '9600 BC', where: 'Beyond the Pillars of Hercules', c: '#1f86b0' },
    { lon: 22.5, lat: 36.4, y: -1200, when: '1200 BC', where: 'Under Cape Tainaron, Greece', c: '#6a3fc0' },
    { lon: 22.4, lat: 40.1, y: -776, when: '776 BC', where: 'Mount Olympus, Greece', c: '#d0a02a' }];
  var ORDER = [1, 2, 3, 4, 5, 6, 7].sort(function (a, b) { return AGES[a].y - AGES[b].y; });
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var tex = null, view = null, rad = Math.PI / 180;

  function load(done) {
    if (tex) { done(); return; }
    var im = new Image();
    im.onload = function () {
      var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = im.width; c.height = im.height; x.drawImage(im, 0, 0);
      tex = { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; done();
    };
    im.src = root.MLC.MapArt.globe;
  }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }

  /* The Earth seen from above (lon, lat), lit from the upper left, with a breath of the age's colour. */
  function paint(v) {
    var out = v.img.data, t = tex.d, sl = Math.sin(v.lat * rad), cl = Math.cos(v.lat * rad), x, y, p = 0;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++, p += 4) {
      var a = (x + 0.5 - C) / R, b = (C - y - 0.5) / R, q = a * a + b * b;
      if (q > 1) {                                                                             // the air around it
        var far = (Math.sqrt(q) - 1) * R, al = far < 2 ? 190 : far < 4 ? 100 : far < 7 && (x + y) % 2 ? 55 : 0;
        out[p] = v.rgb[0] * 0.6 + 90; out[p + 1] = v.rgb[1] * 0.6 + 90; out[p + 2] = v.rgb[2] * 0.6 + 90; out[p + 3] = al; continue;
      }
      var z = Math.sqrt(1 - q), lat = Math.asin(Math.max(-1, Math.min(1, b * cl + z * sl))), lon = v.lon * rad + Math.atan2(a, z * cl - b * sl);
      var u = Math.floor(((lon / (2 * Math.PI) + 0.5) % 1 + 1) % 1 * tex.w), w = Math.min(tex.h - 1, Math.floor((0.5 - lat / Math.PI) * tex.h)), i = (w * tex.w + u) * 4;
      var lit = -0.45 * a + 0.5 * b + 0.74 * z, k = [0.34, 0.55, 0.78, 1, 1.14][Math.max(0, Math.min(4, Math.floor(lit * 3.6 + 0.9 + BAYER[(y % 4) * 4 + x % 4] / 16)))];
      out[p] = (t[i] * 0.84 + v.rgb[0] * 0.16) * k; out[p + 1] = (t[i + 1] * 0.84 + v.rgb[1] * 0.16) * k; out[p + 2] = (t[i + 2] * 0.84 + v.rgb[2] * 0.16) * k; out[p + 3] = 255;
    }
  }
  function pin(x, drop, time) {
    var y = Math.round(C - drop), i, r = 4 + time * 9 % 12;
    if (!drop && !calm.matches) { x.strokeStyle = 'rgba(255, 243, 208, ' + (1 - (r - 4) / 12).toFixed(2) + ')'; x.beginPath(); x.ellipse(C, C, r, r * 0.6, 0, 0, 7); x.stroke(); }
    [['#1a0c08', 5, 0], ['#1a0c08', 5, 1], ['#e03a2a', 4, 0]].forEach(function (s, n) { for (i = -s[1]; i <= s[1]; i++) { var h = Math.round(Math.sqrt(s[1] * s[1] - i * i)); x.fillStyle = s[0]; if (n !== 1) x.fillRect(C + i, y - 13 - h, 1, h * 2 + 1); } });
    for (i = 0; i < 9; i++) { x.fillStyle = '#1a0c08'; x.fillRect(C - Math.ceil((9 - i) / 3), y - 9 + i, Math.ceil((9 - i) / 3) * 2 + 1, 1); if (i < 6) { x.fillStyle = '#e03a2a'; x.fillRect(C - Math.ceil((6 - i) / 3), y - 9 + i, Math.ceil((6 - i) / 3) * 2 + 1, 1); } }
    x.fillStyle = '#fff3d0'; x.fillRect(C - 1, y - 14, 3, 3);
  }
  function frame(now) {
    var v = view; if (!v || !v.canvas.isConnected) { view = null; return; }                    // the screen was closed
    var k = v.ms ? Math.min(1, (now - v.t0) / v.ms) : 1, e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2, was = v.lon + '/' + v.lat;
    v.lon = v.from[0] + (v.to[0] - v.from[0]) * e; v.lat = v.from[1] + (v.to[1] - v.from[1]) * e;
    if (was !== v.lon + '/' + v.lat || !v.drawn) { paint(v); v.drawn = true; }
    v.x.putImageData(v.img, 0, 0);
    if (k === 1) { var s = Math.max(0, (now - v.t0 - v.ms) / 1000); pin(v.x, calm.matches || s > 0.28 ? 0 : (0.28 - s) * 220, s); v.canvas.dataset.at = v.world; }
    root.requestAnimationFrame(frame);
  }

  root.MLC.Globe = {
    AGES: AGES, ORDER: ORDER,
    /* Shows the Earth on this canvas, already over world w. */
    show: function (canvas, w) {
      canvas.width = canvas.height = N; var x = canvas.getContext('2d'), g = AGES[w];
      load(function () {
        view = { canvas: canvas, x: x, img: x.createImageData(N, N), world: w, rgb: rgb(g.c), lon: g.lon, lat: g.lat, from: [g.lon, g.lat], to: [g.lon, g.lat], t0: performance.now(), ms: 0 };
        root.requestAnimationFrame(frame);
      });
    },
    /* Turns once around and stops over world w: backwards into the past, forwards into the future. */
    turn: function (w) {
      var v = view, g = AGES[w]; if (!v || v.world === w) return;
      var past = g.y < AGES[v.world].y, d = ((g.lon - v.lon) % 360 + 360) % 360;               // how far east it is
      v.from = [v.lon, v.lat]; v.to = [v.lon + (past ? d + (d < 180 ? 360 : 0) : d - 360 - (d > 180 ? 360 : 0)), g.lat];
      v.world = w; v.rgb = rgb(g.c); v.drawn = false; v.t0 = performance.now(); v.ms = calm.matches ? 0 : 1900; delete v.canvas.dataset.at;
    }
  };
})(window);
