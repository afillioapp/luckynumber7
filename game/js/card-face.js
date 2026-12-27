/* My Lucky Card — the redesigned playing cards: 160 x 224 pixel art, a full deck for every world. A deck the player has changed keeps the cards of art-pixel.js.
   The pictures come from card-sprites.js (made by tools/build-cards.py); the paper, frame, ranks, suits and pips are laid out here,
   so a picture can be replaced without touching a rank or a suit, and a hidden card never shows one. */
(function (root) {
  'use strict';
  var M = root.MLC, A = M.Art, X = M.Pixel, S = M.CardSprites, W = 160, H = 224, img = {}, left = 0;
  var SUITS = ['spades', 'hearts', 'diamonds', 'clubs'], WORLDS = ['', 'west', 'aztec', 'area51', 'castle', 'atlantis', 'underworld', 'olympus'];
  var RED = '#b81f2b', BLACK = '#1d2333', INK = '#1a0d0b', COURT = { 11: 'jack', 12: 'queen', 13: 'king' };
  var CLOTH = [['#5b74a6', '#34487a', '#1d2747'], ['#d8493a', '#a3211f', '#5c0f16'], ['#e8913a', '#b85a1c', '#6b2c10'], ['#5f9a55', '#35693a', '#183a24']];
  var C = M.CardFace = { W: W, H: H, ready: null };
  C.ready = Promise.all(Object.keys(S).map(function (k) { var i = img[k] = new Image(); i.src = S[k]; return i.decode(); }));

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  /* Cream paper with a faint grain, a thin double frame, and a flourish in the two corners without a rank. */
  function paper(x, plain) {
    x.fillStyle = '#5a3d22'; x.fillRect(3, 0, W - 6, H); x.fillRect(0, 3, W, H - 6); x.fillRect(1, 1, W - 2, H - 2);
    x.fillStyle = '#f4e8cb'; x.fillRect(3, 1, W - 6, H - 2); x.fillRect(1, 3, W - 2, H - 6); x.fillRect(2, 2, W - 4, H - 4);
    var n = 7, i, a, b;
    for (i = 0; i < 620; i++) { n = n * 16807 % 2147483647; a = 3 + n % (W - 8); b = 3 + (n >> 9) % (H - 6); x.fillStyle = i % 3 ? '#eedfbd' : '#f9f0da'; x.fillRect(a, b, 1 + (n >> 5) % 3, 1); }
    x.fillStyle = '#e3d0a6'; x.fillRect(W - 3, 4, 1, H - 8); x.fillRect(4, H - 3, W - 8, 1);
    x.strokeStyle = '#a9803f'; x.strokeRect(5.5, 5.5, W - 11, H - 11);
    x.strokeStyle = '#d9c08a'; x.strokeRect(7.5, 7.5, W - 15, H - 15);
    if (plain) return;
    both(x, function () {
      x.fillStyle = '#f4e8cb'; x.fillRect(W - 19, 4, 15, 15);
      [[5, 19, '#a9803f'], [7, 17, '#d9c08a']].forEach(function (l) {        // the frame steps in around the corner, the same along both sides
        var d = l[0], e = l[1], q = e - d; x.fillStyle = l[2];
        x.fillRect(W - e - 1, d, 1, q + 1); x.fillRect(W - e - 1, e, q + 1, 1);
      });
      [1, 3, 5, 7, 5, 3, 1].forEach(function (n, k) { x.fillStyle = '#a9803f'; x.fillRect(W - 10 - (n >> 1), 6 + k, n, 1); if (n > 2) { x.fillStyle = '#e8bb58'; x.fillRect(W - 9 - (n >> 1), 6 + k, n - 2, 1); } });
    });
  }
  function both(x, draw) { draw(); x.save(); x.translate(W, H); x.rotate(Math.PI); draw(); x.restore(); }
  function glyph(x, r, cx, y, color, k) {
    var i = '2 3 4 5 6 7 8 9 10 11 12 13 14 ?'.split(' ').indexOf(String(r)), g = canvas(26, 26), q = g.getContext('2d'); k = k || 1;
    q.drawImage(img['shared/glyphs'], i % 6 * 26, Math.floor(i / 6) * 26, 26, 26, 0, 0, 26, 26);
    q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, 26, 26);
    x.imageSmoothingEnabled = false; x.drawImage(g, cx - 13 * k, y, 26 * k, 26 * k);
  }
  function index(x, r, s, color) { both(x, function () { glyph(x, r, 20, 8, color); if (s >= 0) x.drawImage(img['shared/pips-' + SUITS[s]], 40, 0, 16, 16, 12, 35, 16, 16); }); }

  /* pips as printers place them: [column, row], row 0 = top, 1 = bottom; those below the middle hang upside down */
  var PIPS = {
    2: [[1, 0], [1, 1]], 3: [[1, 0], [1, 0.5], [1, 1]], 4: [[0, 0], [2, 0], [0, 1], [2, 1]], 5: [[0, 0], [2, 0], [1, 0.5], [0, 1], [2, 1]],
    6: [[0, 0], [2, 0], [0, 0.5], [2, 0.5], [0, 1], [2, 1]], 7: [[0, 0], [2, 0], [1, 0.25], [0, 0.5], [2, 0.5], [0, 1], [2, 1]],
    8: [[0, 0], [2, 0], [1, 0.25], [0, 0.5], [2, 0.5], [1, 0.75], [0, 1], [2, 1]],
    9: [[0, 0], [2, 0], [0, 1 / 3], [2, 1 / 3], [1, 0.5], [0, 2 / 3], [2, 2 / 3], [0, 1], [2, 1]],
    10: [[0, 0], [2, 0], [1, 1 / 6], [0, 1 / 3], [2, 1 / 3], [0, 2 / 3], [2, 2 / 3], [1, 5 / 6], [0, 1], [2, 1]]
  };
  /* the brand burnt into the paper of every number card, one for each world: a sheriff's star, the sun, a visitor, a bat, a trident, a skull, lightning */
  var MARKS = [,
    'M0 -20L5 -7L19 -6L9 3L12 16L0 9L-12 16L-9 3L-19 -6L-5 -7Z',
    'M0 -10A10 10 0 1 1 0 10A10 10 0 1 1 0 -10M0 -13L3 -20H-3ZM0 13L3 20H-3ZM13 0L20 3V-3ZM-13 0L-20 3V-3ZM9 -9L16 -12L12 -16ZM-9 -9L-16 -12L-12 -16ZM9 9L16 12L12 16ZM-9 9L-16 12L-12 16Z',
    'M0 -20C-16 -20 -18 -4 -12 6C-8 14 -4 19 0 19C4 19 8 14 12 6C18 -4 16 -20 0 -20ZM-12 -5C-7 -5 -3 -1 -3 5C-8 5 -12 1 -12 -5ZM12 -5C7 -5 3 -1 3 5C8 5 12 1 12 -5Z',
    'M0 -5L-3 -9L-4 -3C-10 -11 -18 -10 -22 -5C-18 -5 -16 0 -16 4C-12 1 -9 3 -8 7C-5 4 -2 5 0 11C2 5 5 4 8 7C9 3 12 1 16 4C16 0 18 -5 22 -5C18 -10 10 -11 4 -3L3 -9Z',
    'M-2 20V4C-12 4 -16 -4 -14 -14L-10 -19L-7 -12C-9 -7 -7 -3 -2 -2V-14L0 -21L2 -14V-2C7 -3 9 -7 7 -12L10 -19L14 -14C16 -4 12 4 2 4V20Z',
    'M-16 -3C-16 -22 16 -22 16 -3C16 5 12 9 10 11V19H-10V11C-12 9 -16 5 -16 -3ZM-6 -5A4 4 0 1 0 -6 3A4 4 0 1 0 -6 -5M6 -5A4 4 0 1 0 6 3A4 4 0 1 0 6 -5M0 4L-2 9H2ZM-4 19V14M0 19V14M4 19V14',
    'M5 -21L-11 4H-2L-6 21L12 -5H2L8 -21Z'
  ];
  function pips(x, r, s, w) {
    if (PIPS[r].every(function (p) { return p[0] !== 1 || p[1] !== 0.5; })) {
      x.save(); x.translate(80.5, 112.5); x.strokeStyle = 'rgba(169,128,63,0.32)'; x.lineWidth = 1; x.stroke(new Path2D(MARKS[w])); x.restore();
    }
    PIPS[r].forEach(function (p) {
      x.save(); x.translate(80 + (p[0] - 1) * 32, 112 + Math.round((p[1] - 0.5) * 144)); if (p[1] > 0.5) x.rotate(Math.PI);
      x.drawImage(img['shared/pips-' + SUITS[s]], 0, 0, 26, 28, -13, -14, 26, 28); x.restore();
    });
  }
  function seam(px) { return Math.round(112 + (80 - px) * 0.16); }
  function court(x, pic, s) {
    var half = canvas(W, H), q = half.getContext('2d'), i, col = CLOTH[s];
    q.drawImage(pic, 4, 0); for (i = 0; i < W; i++) q.clearRect(i, seam(i + 0.5), 1, H);
    both(x, function () { x.drawImage(half, 0, 0); });
    // the sash where the two halves meet
    for (i = 8; i < W - 8; i++) {
      var y = seam(i + 0.5) - 5, st = i % 8;
      [[0, 1, INK], [1, 1, '#f3cf6b'], [2, 1, '#a8702a'], [3, 5, col[1]], [3, 1, col[0]], [7, 1, col[2]], [8, 1, '#f3cf6b'], [9, 1, '#a8702a'], [10, 1, INK]].forEach(function (b) { x.fillStyle = b[2]; x.fillRect(i, y + b[0], 1, b[1]); });
      if (st < 2) { x.fillStyle = '#f3cf6b'; x.fillRect(i, y + 5, 1, 1); }
    }
    disc(x, 80, 112, 10, INK); disc(x, 80, 112, 9, '#c98a2a'); disc(x, 79, 111, 7, '#f3cf6b'); disc(x, 80, 112, 6, col[1]);
    x.save(); x.translate(80, 112); x.drawImage(img['shared/pips-' + SUITS[s]], 40, 0, 16, 16, -5, -5, 10, 10); x.restore();
  }
  function disc(x, cx, cy, r, c) { x.fillStyle = c; for (var y = -r; y < r; y++) { var w = Math.round(Math.sqrt(r * r - (y + 0.5) * (y + 0.5))); x.fillRect(cx - w, cy + y, w * 2, 1); } }

  /* -> a card, or null while the pictures are loading (the caller then draws the old one) */
  C.canvas = function (key, world) {
    var p = key.replace('+L', '').split(':'), t = p[0], w = WORLDS[world || 1], c = canvas(W, H), x = c.getContext('2d'), s, col, i;
    if (!img[w + '/king-hearts'] || !img[w + '/king-hearts'].complete || 'LAD'.indexOf(t) >= 0) return null;
    if (t === 'B' || t === 'H') {
      x.drawImage(img[w + '/back'], 0, 0);
      if (t === 'H') { disc(x, 80, 112, 36, INK); disc(x, 80, 112, 34, '#d39a34'); disc(x, 80, 112, 31, '#3f0c11'); glyph(x, '?', 80, 86, '#ffe49a', 2); }
      [[0, 0], [W - 3, 0], [0, H - 3], [W - 3, H - 3]].forEach(function (q) { x.clearRect(q[0], q[1], 3, 3); });
      return c;
    }
    paper(x, t !== 'F');
    if (t === 'F') {
      s = +p[2]; col = s === 1 || s === 2 ? RED : BLACK;
      if (COURT[p[1]]) court(x, img[w + '/' + COURT[p[1]] + '-' + SUITS[s]], s);
      else if (+p[1] === 14) x.drawImage(img[w + '/ace-' + SUITS[s]], 0, 0);
      else pips(x, +p[1], s, world || 1);
      index(x, p[1], s, col);
    } else if (t === 'C') { col = p[2] === 'r' ? RED : BLACK; index(x, p[1], -1, col); disc(x, 80, 112, 34, col); glyph(x, '?', 80, 86, '#f4e8cb', 2); }
    else if (t === 'S') { index(x, '?', +p[1], '#a58a5a'); x.drawImage(img['shared/pips-' + SUITS[+p[1]]], 0, 0, 26, 28, 41, 70, 78, 84); }
    else if (t === 'G') { x.fillStyle = 'rgba(224,170,60,0.45)'; x.fillRect(2, 2, W - 4, H - 4); index(x, p[1], -1, '#4a2806'); disc(x, 80, 112, 34, '#a8701c'); glyph(x, '?', 80, 86, '#f4e8cb', 2); }
    else { x.fillStyle = INK; for (i = 0; i < 9; i++) x.fillRect(16, 20 + i * 21, 126 - i % 3 * 18, 12); x.fillStyle = RED; x.fillRect(8, 82, 144, 60); x.fillStyle = '#f4e8cb'; x.fillRect(12, 86, 136, 52); glyph(x, '?', 80, 88, RED, 2); }
    if (key.indexOf('+L') >= 0) { x.fillStyle = INK; x.fillRect(116, 178, 34, 34); x.fillStyle = '#ffd97a'; x.fillRect(123, 193, 20, 14); x.fillRect(126, 184, 3, 9); x.fillRect(137, 184, 3, 9); x.fillRect(128, 182, 10, 3); x.fillStyle = INK; x.fillRect(132, 197, 2, 6); }
    return c;
  };
  var old = X.cardCanvas, seen = A.deckVersion;
  X.cardCanvas = function (key, world) { return !A.deckOwn(world || 1) && C.canvas(key, world) || old(key, world); };      // a deck the player has made their own stays as it is
  C.ready.then(function () { A.deckVersion = function () { return seen() + '+'; }; if (A.onDeckChange) A.onDeckChange(); });      // the pictures are in: draw every card again
}(window));
