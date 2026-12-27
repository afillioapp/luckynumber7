/* My Lucky Card — pixel-art cards for the voxel world. Drawn on 50 x 70 canvases,
   one canvas pixel per art pixel. Takes the same face keys as Art.cardCanvas. */
(function (root) {
  'use strict';
  var X = root.MLC.Pixel = {};
  var W = X.W = 50, H = X.H = 70;
  var A = root.MLC.Art, INK = '#1b1214', GOLD = '#d9992b', EDGE = '#cdb98f';
  var CLASSIC = { red: '#d3141c', black: INK, paper: '#fffdf6', back: '#7c2320', back2: GOLD }, RED, PAPER, BLACK, BACK, BACK2, deckWorld, deck;

  /* 7 x 10 letters with thick strokes, one string per row: readable on a card 40 pixels wide */
  var GLYPH = {
    '0': '.#####. ####### ##...## ##...## ##...## ##...## ##...## ##...## ####### .#####.',
    '1': '..## .### #### ..## ..## ..## ..## ..## ..## ..##',
    '2': '.#####. ####### ##...## .....## ....### ..####. .####.. ###.... ####### #######',
    '3': '######. ####### .....## .....## ..####. ..##### .....## .....## ####### ######.',
    '4': '##..##. ##..##. ##..##. ##..##. ##..##. ####### ####### ....##. ....##. ....##.',
    '5': '####### ####### ##..... ######. ####### .....## .....## ##...## ####### .#####.',
    '6': '.#####. ####### ##..... ##..... ######. ####### ##...## ##...## ####### .#####.',
    '7': '####### ####### .....## ....##. ....##. ...##.. ...##.. ..##... ..##... ..##...',
    '8': '.#####. ####### ##...## ##...## .#####. .#####. ##...## ##...## ####### .#####.',
    '9': '.#####. ####### ##...## ##...## ####### .###### .....## .....## ####### .#####.',
    A: '..###.. .#####. ###.### ##...## ##...## ####### ####### ##...## ##...## ##...##',
    J: '..##### ..##### ....##. ....##. ....##. ....##. ##..##. ##..##. ######. .####..',
    Q: '.#####. ####### ##...## ##...## ##...## ##...## ##.#.## ##.#### ######. .###.##',
    K: '##...## ##..### ##.###. #####.. ####... ####... #####.. ##.###. ##..### ##...##',
    '?': '.#####. ####### ##...## .....## ....### ...###. ...##.. ....... ...##.. ...##..'
  };
  /* in poker.js order: spades, hearts, diamonds, clubs */
  var SUIT = [
    '......#...... .....###..... ....#####.... ...#######... ..#########.. .###########. ############# ############# ############# .####.#.####. ..##..#..##.. .....###..... ....#####....',
    '..###...###.. .#####.#####. ############# ############# ############# ############# ############# .###########. ..#########.. ...#######... ....#####.... .....###..... ......#......',
    '......#...... .....###..... ....#####.... ...#######... ..#########.. .###########. ############# .###########. ..#########.. ...#######... ....#####.... .....###..... ......#......',
    '....#####.... ...#######... ...#######... ...#######... ....#####.... .####.#.####. ############# ############# ############# .####.#.####. ......#...... .....###..... ....#####....'
  ];
  /* The small suit beside a portrait */
  var SUIT_S = [
    '....#.... ...###... ..#####.. .#######. ######### ######### .##.#.##. ....#.... ...###...',
    '.##...##. ####.#### ######### ######### ######### .#######. ..#####.. ...###... ....#....',
    '....#.... ...###... ..#####.. .#######. ######### .#######. ..#####.. ...###... ....#....',
    '...###... ..#####.. ..#####.. ...###... ###.#.### ######### ###.#.### ....#.... ...###...'
  ];
  /* Western portraits, 46 x 31, as [x from the middle, y, w, h, colour]; an extra 1 mirrors the shape. 'S' = the suit's colour. */
  var SK = '#f0bd94', SK2 = '#d1946a';
  var PORTRAIT = {
    11: [ // the young cowboy
      [-15, 24, 30, 7, '#4a78a8'], [-17, 27, 34, 4, '#4a78a8'], [-3, 24, 6, 7, '#e9dcc0'], [-8, 9, 16, 9, '#e0a63c'], [-7, 10, 14, 12, SK], [-6, 22, 12, 1, SK], [-7, 10, 14, 2, '#c98a2c'],
      [-4, 14, 2, 3, INK, 1], [-5, 12, 4, 1, '#8a5a1c', 1], [-1, 16, 2, 2, SK2], [-3, 20, 5, 1, '#a34a3a'], [2, 19, 1, 1, '#a34a3a'], [-7, 18, 1, 1, SK2, 1], [-5, 18, 1, 1, SK2, 1],
      [-8, 23, 16, 3, 'S'], [-5, 26, 10, 2, 'S'], [-2, 28, 4, 2, 'S'],
      [-16, 7, 32, 2, '#a8682c'], [-18, 6, 4, 2, '#a8682c', 1], [-8, 1, 16, 6, '#c07f3a'], [-6, 0, 4, 1, '#c07f3a', 1], [-8, 5, 16, 2, 'S']],
    12: [ // the cowgirl
      [-14, 25, 28, 6, '#8a2f4a'], [-3, 22, 6, 5, SK], [-10, 8, 20, 9, '#a8401c'], [-12, 14, 5, 14, '#a8401c', 1], [-12, 18, 5, 1, '#7a2a10', 1], [-12, 22, 5, 1, '#7a2a10', 1], [-12, 26, 5, 2, 'S', 1],
      [-7, 10, 14, 12, SK], [-5, 22, 10, 1, SK], [-7, 10, 5, 2, '#a8401c', 1], [-5, 14, 3, 3, INK, 1], [-6, 14, 1, 1, INK, 1], [-4, 14, 1, 1, '#ffffff', 1], [-1, 17, 2, 1, SK2], [-2, 19, 4, 2, '#d3141c'], [-6, 18, 2, 1, '#e8917a', 1], [-8, 19, 1, 2, GOLD, 1],
      [-4, 25, 8, 1, GOLD], [-1, 26, 2, 2, GOLD],
      [-15, 7, 30, 2, '#e8d6b0'], [-17, 6, 4, 2, '#e8d6b0', 1], [-7, 1, 14, 6, '#f6e8c8'], [-5, 0, 4, 1, '#f6e8c8', 1], [-7, 5, 14, 2, 'S'], [4, 2, 2, 4, GOLD]],
    13: [ // the old sheriff
      [-18, 25, 36, 6, '#3a3440'], [-15, 23, 30, 3, '#3a3440'], [-3, 24, 6, 7, '#e9dcc0'], [-1, 25, 2, 6, 'S'], [-8, 9, 16, 9, '#b8b2aa'], [-7, 10, 14, 10, SK2],
      [-4, 13, 2, 3, INK, 1], [-6, 11, 5, 2, '#dcd6cc', 1], [-1, 14, 2, 4, '#b87a52'], [-8, 18, 16, 6, '#dcd6cc'], [-6, 24, 12, 2, '#dcd6cc'], [-3, 26, 6, 1, '#b8b2aa'], [-7, 17, 6, 2, '#f4f0e8', 1], [-2, 20, 4, 1, '#8a4a3a'],
      [10, 26, 5, 3, GOLD], [12, 25, 1, 5, GOLD], [9, 27, 7, 1, GOLD],
      [-17, 7, 34, 2, '#241f28'], [-19, 6, 4, 2, '#241f28', 1], [-8, 0, 16, 7, '#352e3a'], [-8, 5, 16, 2, GOLD], [-2, 1, 4, 3, GOLD], [-3, 2, 6, 1, GOLD]]
  };
  var LOCK = '..###.. .#...#. .#...#. ####### ###.### ###.### #######';

  function px(ctx, art, x, y, k, color) {
    ctx.fillStyle = color;
    art.split(' ').forEach(function (row, j) {
      for (var i = 0; i < row.length; i++) if (row.charAt(i) === '#') ctx.fillRect(x + i * k, y + j * k, k, k);
    });
  }
  function rankText(r) { return r === 14 ? 'A' : r === 13 ? 'K' : r === 12 ? 'Q' : r === 11 ? 'J' : String(r); }
  function text(ctx, s, x, y, k, color) {
    for (var i = 0; i < s.length; i++) { var g = GLYPH[s.charAt(i)]; px(ctx, g, x, y, k, color); x += (g.indexOf(' ') + 1) * k; }
  }
  function blank(ctx, paper, edge) {
    ctx.fillStyle = INK; ctx.fillRect(1, 0, W - 2, H); ctx.fillRect(0, 1, W, H - 2);
    ctx.fillStyle = paper; ctx.fillRect(1, 1, W - 2, H - 2);
    ctx.fillStyle = edge; ctx.fillRect(1, H - 3, W - 2, 2); ctx.fillRect(W - 2, 1, 1, H - 2);
  }
  function isRed(s) { return s === 1 || s === 2; }

  /* Every card reads the same way: a big rank on top, a big suit (or what is hidden) under it. */
  function rank(ctx, r, color) { text(ctx, r === '?' ? r : rankText(r), 5, 4, 3, color); }
  function face(ctx, r, s) {
    var col = isRed(s) ? RED : BLACK, pic = deck !== CLASSIC && !(deckWorld === 1 && PORTRAIT[r] && deck[rankText(r)] === A.worldDeck(1)[rankText(r)]) && A.deckPic(deckWorld, r, deck);   // the West's own three are drawn below
    blank(ctx, PAPER, EDGE); rank(ctx, r, col);
    if (pic) {                                                // the world deck's own picture, as pixels
      px(ctx, SUIT_S[s], 28, 9, 2, col);
      var pw = pic.naturalWidth || pic.width, ph = pic.naturalHeight || pic.height, k = Math.max((W - 5) / pw, 31 / ph), sh = 31 / k, sw = (W - 5) / k;
      ctx.drawImage(X.pixelate(pic, W - 5, 31, [(pw - sw) / 2, Math.max(0, (ph - sh) * 0.55), sw, sh]), 2, 36);
      return;
    }
    if (!PORTRAIT[r]) { px(ctx, SUIT[s], 12, 38, 2, col); return; }
    px(ctx, SUIT_S[s], 28, 9, 2, col);
    ctx.fillStyle = isRed(s) ? '#f8dcc4' : '#d9dfe6'; ctx.fillRect(2, 36, W - 5, 31);
    ctx.save(); ctx.beginPath(); ctx.rect(2, 36, W - 5, 31); ctx.clip();
    PORTRAIT[r].forEach(function (q) {
      ctx.fillStyle = q[4] === 'S' ? (isRed(s) ? RED : '#2c3550') : q[4];
      ctx.fillRect(25 + q[0], 36 + q[1], q[2], q[3]);
      if (q[5]) ctx.fillRect(25 - q[0] - q[2], 36 + q[1], q[2], q[3]);
    });
    ctx.restore();
  }
  function back(ctx, hidden) {
    blank(ctx, BACK, '#4f1312');
    ctx.fillStyle = BACK2;
    ctx.fillRect(4, 4, W - 8, 1); ctx.fillRect(4, H - 6, W - 8, 1); ctx.fillRect(4, 4, 1, H - 9); ctx.fillRect(W - 5, 4, 1, H - 9);
    if (hidden) { text(ctx, '?', 11, 14, 4, BACK2 === GOLD ? '#ffe9b8' : BACK2); return; }
    for (var y = 10; y < H - 11; y += 6) for (var x = 10; x < W - 10; x += 6) { ctx.fillRect(x, y, 2, 2); ctx.fillRect(x + 3, y + 3, 1, 1); }
    ctx.fillStyle = INK; ctx.fillRect(14, 22, 22, 26); ctx.fillStyle = BACK2; ctx.fillRect(15, 23, 20, 24); ctx.fillStyle = BACK; ctx.fillRect(16, 24, 18, 22);
    if (deckWorld > 1) {                                       // the world's own emblem
      var e = document.createElement('canvas'), q = e.getContext('2d'); e.width = 72; e.height = 88; q.fillStyle = q.strokeStyle = BACK2;
      A.EMBLEMS[deckWorld](q, 36, 44, 28); ctx.drawImage(X.pixelate(e, 18, 22), 16, 24);
    } else text(ctx, '7', 18, 25, 2, BACK2 === GOLD ? '#ffe9b8' : BACK2);
  }

  /* Any drawing as pixel art: w x h big pixels with hard edges and few shades. `crop` = [x, y, w, h] of the source. */
  X.pixelate = function (src, w, h, crop) {
    var c = document.createElement('canvas'), x = c.getContext('2d'), i, k; c.width = w; c.height = h;
    crop = crop || [0, 0, src.width, src.height];
    x.imageSmoothingQuality = 'high'; x.drawImage(src, crop[0], crop[1], crop[2], crop[3], 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h), p = d.data;
    for (i = 0; i < p.length; i += 4) { p[i + 3] = p[i + 3] > 110 ? 255 : 0; for (k = 0; k < 3; k++) p[i + k] = Math.min(255, Math.round(p[i + k] / 20) * 20); }
    x.putImageData(d, 0, 0);
    return c;
  };
  X.icon = function (text) {
    var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 80;
    x.font = '60px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f6ead2'; x.fillText(text, 40, 44);
    return X.pixelate(c, 20, 20);
  };

  /* Every world has its own cards. Once its deck is unlocked, the player's changes to it show too. */
  X.cardCanvas = function (key, world) {
    var dk = deck = world && A.deckUnlocked(world) ? A.deckFor(world) : world > 1 ? Object.assign({ imgs: {} }, A.worldDeck(world)) : CLASSIC;
    RED = dk.red; PAPER = dk.paper; BLACK = dk.black; BACK = dk.back; BACK2 = dk.back2; deckWorld = world;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d'), p = key.replace('+L', '').split(':'), col, i;
    if (p[0] === 'F') face(ctx, +p[1], +p[2]);
    else if (p[0] === 'C') {                                  // suit hidden: rank and colour only
      col = p[2] === 'r' ? RED : BLACK;
      blank(ctx, PAPER, EDGE); rank(ctx, +p[1], col);
      ctx.fillStyle = col; ctx.fillRect(12, 38, 26, 26);
      text(ctx, '?', 18, 41, 2, PAPER);
    } else if (p[0] === 'S') {                                // rank hidden: suit only
      col = isRed(+p[1]) ? RED : BLACK;
      blank(ctx, PAPER, EDGE); rank(ctx, '?', '#b3a27e'); px(ctx, SUIT[+p[1]], 12, 38, 2, col);
    } else if (p[0] === 'G') {                                // no suit, no colour
      blank(ctx, '#f3cf6a', '#a8701c'); rank(ctx, +p[1], '#4a2806'); text(ctx, '?', 18, 41, 2, '#a8701c');
    } else if (p[0] === 'X') {                                // classified
      blank(ctx, PAPER, EDGE); ctx.fillStyle = INK;
      for (i = 0; i < 8; i++) ctx.fillRect(6, 7 + i * 7, 37 - (i % 3) * 6, 5);
      ctx.fillStyle = RED; ctx.fillRect(3, 23, 44, 24); ctx.fillStyle = PAPER; ctx.fillRect(5, 25, 40, 20); text(ctx, '?', 18, 25, 2, RED);
    } else if (p[0] === 'A' || p[0] === 'D') {                // abducted | dead
      col = p[0] === 'A' ? '#6dff8a' : '#8b8790';
      blank(ctx, '#26232c', '#121016'); ctx.fillStyle = col;
      for (i = 0; i < 26; i += 2) { ctx.fillRect(11 + i, 21 + i, 3, 3); ctx.fillRect(36 - i, 21 + i, 3, 3); }
    } else if (p[0] === 'L') {                                // the title screen's Seven of Hearts
      blank(ctx, '#2a1210', '#140706'); rank(ctx, 7, '#ffd97a'); px(ctx, SUIT[1], 12, 38, 2, RED);
    } else back(ctx, p[0] !== 'B');
    if (key.indexOf('+L') >= 0) { ctx.fillStyle = INK; ctx.fillRect(36, 55, 12, 12); px(ctx, LOCK, 38, 58, 1, '#ffd97a'); }
    return c;
  };
})(window);
