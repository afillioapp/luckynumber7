/* My Lucky Card — procedural card art (drawn on 2D canvases, uploaded as WebGL textures).
   No image files: every card face, back, shadow and Seven of Hearts is painted here. */
(function (root) {
  'use strict';
  var P = root.MLC.Poker, D = root.MLC.Data;
  var A = root.MLC.Art = root.MLC.Art || {};

  var CW = 300, CH = 420, PAD = 10;          // canvas size and transparent margin
  var BX = PAD, BY = PAD, BW = CW - 2 * PAD, BH = CH - 2 * PAD, RAD = 22;
  var RED = '#c1272d', BLACK = '#1b1a22', GOLD = '#a8740a';
  var SERIF = 'Georgia, "Times New Roman", serif';
  A.CARD = { w: CW, h: CH, pad: PAD };

  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  A.canvas = canvas;
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  A.rr = rr;

  /* Suit shapes, centered on (cx, cy), overall height = size. */
  function suitPath(ctx, s, cx, cy, size) {
    var w = size * 0.96, h = size;
    ctx.beginPath();
    if (s === 1) { // heart
      ctx.moveTo(cx, cy - 0.20 * h);
      ctx.bezierCurveTo(cx - 0.10 * w, cy - 0.50 * h, cx - 0.56 * w, cy - 0.50 * h, cx - 0.50 * w, cy - 0.12 * h);
      ctx.bezierCurveTo(cx - 0.46 * w, cy + 0.14 * h, cx - 0.14 * w, cy + 0.28 * h, cx, cy + 0.48 * h);
      ctx.bezierCurveTo(cx + 0.14 * w, cy + 0.28 * h, cx + 0.46 * w, cy + 0.14 * h, cx + 0.50 * w, cy - 0.12 * h);
      ctx.bezierCurveTo(cx + 0.56 * w, cy - 0.50 * h, cx + 0.10 * w, cy - 0.50 * h, cx, cy - 0.20 * h);
    } else if (s === 2) { // diamond
      ctx.moveTo(cx, cy - 0.5 * h);
      ctx.quadraticCurveTo(cx + 0.14 * w, cy - 0.16 * h, cx + 0.40 * w, cy);
      ctx.quadraticCurveTo(cx + 0.14 * w, cy + 0.16 * h, cx, cy + 0.5 * h);
      ctx.quadraticCurveTo(cx - 0.14 * w, cy + 0.16 * h, cx - 0.40 * w, cy);
      ctx.quadraticCurveTo(cx - 0.14 * w, cy - 0.16 * h, cx, cy - 0.5 * h);
    } else if (s === 0) { // spade
      ctx.moveTo(cx, cy - 0.5 * h);
      ctx.bezierCurveTo(cx - 0.12 * w, cy - 0.28 * h, cx - 0.54 * w, cy - 0.06 * h, cx - 0.50 * w, cy + 0.16 * h);
      ctx.bezierCurveTo(cx - 0.48 * w, cy + 0.42 * h, cx - 0.14 * w, cy + 0.40 * h, cx - 0.05 * w, cy + 0.20 * h);
      ctx.quadraticCurveTo(cx - 0.05 * w, cy + 0.40 * h, cx - 0.22 * w, cy + 0.5 * h);
      ctx.lineTo(cx + 0.22 * w, cy + 0.5 * h);
      ctx.quadraticCurveTo(cx + 0.05 * w, cy + 0.40 * h, cx + 0.05 * w, cy + 0.20 * h);
      ctx.bezierCurveTo(cx + 0.14 * w, cy + 0.40 * h, cx + 0.48 * w, cy + 0.42 * h, cx + 0.50 * w, cy + 0.16 * h);
      ctx.bezierCurveTo(cx + 0.54 * w, cy - 0.06 * h, cx + 0.12 * w, cy - 0.28 * h, cx, cy - 0.5 * h);
    } else { // club
      var r = 0.235 * h;
      ctx.arc(cx, cy - 0.25 * h, r, 0, Math.PI * 2);
      ctx.moveTo(cx - 0.25 * w + r, cy + 0.08 * h);
      ctx.arc(cx - 0.25 * w, cy + 0.08 * h, r, 0, Math.PI * 2);
      ctx.moveTo(cx + 0.25 * w + r, cy + 0.08 * h);
      ctx.arc(cx + 0.25 * w, cy + 0.08 * h, r, 0, Math.PI * 2);
      ctx.moveTo(cx + 0.13 * h, cy);
      ctx.arc(cx, cy, 0.13 * h, 0, Math.PI * 2);
      ctx.moveTo(cx - 0.04 * w, cy + 0.10 * h);
      ctx.quadraticCurveTo(cx - 0.05 * w, cy + 0.40 * h, cx - 0.20 * w, cy + 0.5 * h);
      ctx.lineTo(cx + 0.20 * w, cy + 0.5 * h);
      ctx.quadraticCurveTo(cx + 0.05 * w, cy + 0.40 * h, cx + 0.04 * w, cy + 0.10 * h);
    }
    ctx.closePath();
  }
  A.suitPath = suitPath;
  function suit(ctx, s, cx, cy, size, color, flip) {
    ctx.save();
    if (flip) { ctx.translate(cx, cy); ctx.rotate(Math.PI); ctx.translate(-cx, -cy); }
    suitPath(ctx, s, cx, cy, size);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }
  function blob(ctx, cx, cy, size, color) {
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.62);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, size * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function paper(ctx, top, bottom, edge) {
    rr(ctx, BX, BY, BW, BH, RAD);
    var g = ctx.createLinearGradient(0, BY, 0, BY + BH);
    g.addColorStop(0, top || '#fffbf2');
    g.addColorStop(1, bottom || '#f0e6cf');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = edge || '#c9b68c';
    ctx.stroke();
    rr(ctx, BX + 7, BY + 7, BW - 14, BH - 14, RAD - 6);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(120,95,50,0.22)';
    ctx.stroke();
  }

  var PIPS = {
    2: [[0.5, 0.22], [0.5, 0.78, 1]],
    3: [[0.5, 0.22], [0.5, 0.5], [0.5, 0.78, 1]],
    4: [[0.3, 0.22], [0.7, 0.22], [0.3, 0.78, 1], [0.7, 0.78, 1]],
    5: [[0.3, 0.22], [0.7, 0.22], [0.5, 0.5], [0.3, 0.78, 1], [0.7, 0.78, 1]],
    6: [[0.3, 0.22], [0.7, 0.22], [0.3, 0.5], [0.7, 0.5], [0.3, 0.78, 1], [0.7, 0.78, 1]],
    7: [[0.3, 0.22], [0.7, 0.22], [0.5, 0.36], [0.3, 0.5], [0.7, 0.5], [0.3, 0.78, 1], [0.7, 0.78, 1]],
    8: [[0.3, 0.22], [0.7, 0.22], [0.5, 0.36], [0.3, 0.5], [0.7, 0.5], [0.5, 0.64, 1], [0.3, 0.78, 1], [0.7, 0.78, 1]],
    9: [[0.3, 0.2], [0.7, 0.2], [0.3, 0.4], [0.7, 0.4], [0.5, 0.5], [0.3, 0.6, 1], [0.7, 0.6, 1], [0.3, 0.8, 1], [0.7, 0.8, 1]],
    10: [[0.3, 0.2], [0.7, 0.2], [0.5, 0.3], [0.3, 0.4], [0.7, 0.4], [0.3, 0.6, 1], [0.7, 0.6, 1], [0.5, 0.7, 1], [0.3, 0.8, 1], [0.7, 0.8, 1]]
  };

  function index(ctx, text, color, mark, corners, font, pack) {
    // corner index, top-left and (rotated) bottom-right; mark(ctx, x, y, size) draws the small suit.
    // pack: the smaller index of the Decks asset pack, so court cards match its number cards.
    for (var k = 0; k < (corners || 2); k++) {
      ctx.save();
      if (k === 1) { ctx.translate(CW / 2, CH / 2); ctx.rotate(Math.PI); ctx.translate(-CW / 2, -CH / 2); }
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = pack ? '700 35px Georgia, "Times New Roman", serif' : '700 62px ' + (font || SERIF);
      var x = BX + (pack ? 35 : 40), y = BY + (pack ? 52 : 66);
      if (text.length > 1) { ctx.save(); ctx.translate(x, y); ctx.scale(0.74, 1); ctx.fillText(text, 0, 0); ctx.restore(); }
      else ctx.fillText(text, x, y);
      if (mark) mark(ctx, x, y + (pack ? 16 : 34), pack ? 21 : 30);
      ctx.restore();
    }
  }

  function crown(ctx, cx, cy, w, kind, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    var h = w * 0.5, x0 = cx - w / 2, y0 = cy + h / 2;
    if (kind === 13) {
      ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 - h * 0.8); ctx.lineTo(x0 + w * 0.25, y0 - h * 0.35);
      ctx.lineTo(cx, y0 - h); ctx.lineTo(x0 + w * 0.75, y0 - h * 0.35); ctx.lineTo(x0 + w, y0 - h * 0.8); ctx.lineTo(x0 + w, y0);
    } else if (kind === 12) {
      ctx.moveTo(x0, y0);
      for (var i = 0; i <= 4; i++) {
        var px = x0 + w * i / 4;
        ctx.lineTo(px, y0 - h * (i % 2 === 0 ? 0.85 : 0.4));
      }
      ctx.lineTo(x0 + w, y0);
    } else {
      ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, y0 - h * 1.5, x0 + w, y0);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x0, y0, w, h * 0.22);
    if (kind === 12) for (var j = 0; j <= 4; j += 2) { ctx.beginPath(); ctx.arc(x0 + w * j / 4, y0 - h * 0.95, w * 0.045, 0, 7); ctx.fill(); }
    if (kind === 11) { ctx.beginPath(); ctx.arc(cx + w * 0.3, y0 - h * 0.9, w * 0.07, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  /* mode: 'F' full, 'C' color only, 'G' gold, 'S' suit only (rank hidden) */
  function drawFace(ctx, mode, r, s, colorHint, dk, worldId) {
    dk = dk || A.deckFor(worldId || 1);
    var color, top = dk.paper, bottom = shade(dk.paper, -0.07), edge = shade(dk.paper, -0.3), font = fontOf(dk);
    if (mode === 'G') { color = GOLD; top = '#fff6cf'; bottom = '#f1cf6e'; edge = '#c9981f'; }
    else if (mode === 'C') color = colorHint === 'r' ? dk.red : dk.black;
    else color = P.isRed(s) ? dk.red : dk.black;
    // plain face-up cards use the world's asset-pack art: 2–10 whole, J/Q/K/A drawn on its blank frame
    var art = mode === 'F' ? packImg(worldId || 1, r <= 10 ? r + ':' + s : 'blank', dk, r <= 10 ? color : null) : null;
    if (art && r <= 10) { ctx.drawImage(art, BX, BY, BW, BH); return; }
    if (art) ctx.drawImage(art, BX, BY, BW, BH); else paper(ctx, top, bottom, edge);
    var fuzzy = mode === 'C' || mode === 'G';
    var pip = function (x, y, size, flip) {
      if (fuzzy) blob(ctx, x, y, size, color);
      else suit(ctx, s, x, y, size, color, flip);
    };
    if (mode === 'S') {
      index(ctx, '?', color, function (c, x, y) { suit(c, s, x, y, 30, color); }, 2, font);
      suit(ctx, s, CW / 2, CH / 2, 170, color);
      ctx.fillStyle = '#fff8e8';
      ctx.font = '700 96px ' + font;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', CW / 2, CH / 2 + (s === 1 ? -8 : (s === 2 ? 4 : 18)));
      return;
    }
    var label = P.RANK_CHARS[r];
    index(ctx, label, color, function (c, x, y, sz) { if (fuzzy) blob(c, x, y, sz, color); else suit(c, s, x, y, sz, color); }, 2, font, !!art);
    var pic = r > 10 ? A.deckPic(worldId || 1, r, dk, s) : null;
    if (pic) { picturePanel(ctx, pic, color, mode === 'G' ? '#fff6cf' : dk.paper, pip); return; }
    if (r <= 10) {
      PIPS[r].forEach(function (p) { pip(BX + BW * p[0], BY + BH * p[1], 58, !!p[2]); });
    } else if (r === 14) {
      pip(CW / 2, CH / 2, 176, false);
      ctx.strokeStyle = color; ctx.globalAlpha = 0.25; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(CW / 2, CH / 2, 118, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      // court card: framed panel, crown, big letter
      var fx = BX + BW * 0.21, fy = BY + BH * 0.15, fw = BW * 0.58, fh = BH * 0.70;
      rr(ctx, fx, fy, fw, fh, 10);
      ctx.fillStyle = mode === 'G' ? 'rgba(168,116,10,0.14)' : (color === RED ? 'rgba(193,39,45,0.10)' : 'rgba(27,26,34,0.09)');
      ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.stroke();
      rr(ctx, fx + 7, fy + 7, fw - 14, fh - 14, 6);
      ctx.lineWidth = 1; ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1;
      crown(ctx, CW / 2, fy + 46, 74, r, color);
      ctx.fillStyle = color;
      ctx.font = '700 128px ' + font;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, CW / 2, CH / 2 + 4, fw - 20);
      pip(CW / 2, fy + fh - 32, 34, false);
    }
  }

  function lockBadge(ctx) {
    var x = BX + BW - 38, y = BY + 38;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,24,40,0.92)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#9fd8ff'; ctx.stroke();
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y - 5, 8, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#e8f6ff';
    rr(ctx, x - 12, y - 5, 24, 18, 4); ctx.fill();
    ctx.restore();
  }

  var EMBLEMS = {
    1: function (ctx, cx, cy, r) { // star
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.42 : r;
        ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill();
    },
    2: function (ctx, cx, cy, r) { // sun stone
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - 0.22) * r * 0.55, cy + Math.sin(a - 0.22) * r * 0.55);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(a + 0.22) * r * 0.55, cy + Math.sin(a + 0.22) * r * 0.55);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.48, 0, 7); ctx.fill();
    },
    3: function (ctx, cx, cy, r) { // visitor
      ctx.beginPath();
      ctx.moveTo(cx, cy + r);
      ctx.bezierCurveTo(cx - r * 1.1, cy + r * 0.1, cx - r * 0.9, cy - r, cx, cy - r);
      ctx.bezierCurveTo(cx + r * 0.9, cy - r, cx + r * 1.1, cy + r * 0.1, cx, cy + r);
      ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.ellipse(cx - r * 0.36, cy - r * 0.05, r * 0.3, r * 0.16, 0.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + r * 0.36, cy - r * 0.05, r * 0.3, r * 0.16, -0.5, 0, 7); ctx.fill();
      ctx.restore();
    },
    4: function (ctx, cx, cy, r) { // bat
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.35);
      ctx.lineTo(cx + r * 0.14, cy - r * 0.6); ctx.lineTo(cx + r * 0.2, cy - r * 0.3);
      ctx.quadraticCurveTo(cx + r * 0.7, cy - r * 0.75, cx + r * 1.15, cy - r * 0.15);
      ctx.quadraticCurveTo(cx + r * 0.85, cy - r * 0.1, cx + r * 0.8, cy + r * 0.3);
      ctx.quadraticCurveTo(cx + r * 0.5, cy + r * 0.05, cx + r * 0.35, cy + r * 0.4);
      ctx.quadraticCurveTo(cx + r * 0.15, cy + r * 0.2, cx, cy + r * 0.65);
      ctx.quadraticCurveTo(cx - r * 0.15, cy + r * 0.2, cx - r * 0.35, cy + r * 0.4);
      ctx.quadraticCurveTo(cx - r * 0.5, cy + r * 0.05, cx - r * 0.8, cy + r * 0.3);
      ctx.quadraticCurveTo(cx - r * 0.85, cy - r * 0.1, cx - r * 1.15, cy - r * 0.15);
      ctx.quadraticCurveTo(cx - r * 0.7, cy - r * 0.75, cx - r * 0.2, cy - r * 0.3);
      ctx.lineTo(cx - r * 0.14, cy - r * 0.6);
      ctx.closePath(); ctx.fill();
    },
    5: function (ctx, cx, cy, r) { // trident
      ctx.lineWidth = r * 0.16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + r); ctx.lineTo(cx, cy - r);
      ctx.moveTo(cx - r * 0.6, cy - r * 0.85); ctx.lineTo(cx - r * 0.6, cy - r * 0.2);
      ctx.quadraticCurveTo(cx - r * 0.6, cy + r * 0.15, cx, cy + r * 0.15);
      ctx.quadraticCurveTo(cx + r * 0.6, cy + r * 0.15, cx + r * 0.6, cy - r * 0.2);
      ctx.lineTo(cx + r * 0.6, cy - r * 0.85);
      ctx.stroke();
    },
    6: function (ctx, cx, cy, r) { // flame
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.bezierCurveTo(cx + r * 0.2, cy - r * 0.4, cx + r * 0.85, cy - r * 0.1, cx + r * 0.6, cy + r * 0.55);
      ctx.bezierCurveTo(cx + r * 0.45, cy + r, cx - r * 0.45, cy + r, cx - r * 0.6, cy + r * 0.55);
      ctx.bezierCurveTo(cx - r * 0.85, cy + r * 0.05, cx - r * 0.3, cy - r * 0.1, cx - r * 0.25, cy - r * 0.45);
      ctx.bezierCurveTo(cx - r * 0.1, cy - r * 0.3, cx - r * 0.05, cy - r * 0.6, cx, cy - r);
      ctx.fill();
    },
    7: function (ctx, cx, cy, r) { // bolt
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.25, cy - r); ctx.lineTo(cx - r * 0.55, cy + r * 0.12); ctx.lineTo(cx - r * 0.05, cy + r * 0.12);
      ctx.lineTo(cx - r * 0.3, cy + r); ctx.lineTo(cx + r * 0.55, cy - r * 0.2); ctx.lineTo(cx + r * 0.05, cy - r * 0.2);
      ctx.closePath(); ctx.fill();
    }
  };
  A.EMBLEMS = EMBLEMS;

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var m = function (v) { return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); };
    return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')';
  }
  A.shade = shade;
  A.rgb = function (hex) { var n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

  /* ---------- every world has its own dedicated deck, unlocked by completing that world ----------
     Until a world's boss is beaten it plays with the classic deck. Once unlocked, the world's themed deck
     (WORLD_DECKS: its font, colours and its own characters on J/Q/K/A) is used and can be customized.
     The player's changes live in the save (profile.decks[worldId]); main.js hands them over with A.setDecks. */
  var DECK_FONTS = [
    { id: 'classic', name: 'Classic', stack: SERIF },
    { id: 'western', name: 'Wanted poster', stack: 'Rockwell, "Rockwell Extra Bold", "Courier New", serif' },
    { id: 'ancient', name: 'Ancient scroll', stack: 'Papyrus, Herculanum, fantasy' },
    { id: 'future', name: 'Space age', stack: 'Futura, "Avenir Next", "Trebuchet MS", sans-serif' },
    { id: 'elegant', name: 'Elegant', stack: 'Didot, "Bodoni 72", "Bodoni MT", "Times New Roman", serif' },
    { id: 'hand', name: 'Handwritten', stack: '"Chalkboard SE", "Bradley Hand", "Comic Sans MS", cursive' },
    { id: 'gothic', name: 'Gothic', stack: 'Luminari, "Blackadder ITC", "Old English Text MT", fantasy' },
    { id: 'roman', name: 'Roman', stack: 'Optima, Palatino, "Palatino Linotype", "Book Antiqua", serif' },
    { id: 'typewriter', name: 'Typewriter', stack: '"American Typewriter", "Courier New", monospace' },
    { id: 'bold', name: 'Bold', stack: 'Impact, Haettenschweiler, "Arial Black", sans-serif' }
  ];
  var RANK_KEYS = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  var PEOPLE = {
    cowboy: 'Cowboy', sheriff: 'The Sheriff', feather: 'Feathered dealer', priest: 'High Priest', cap: 'Army officer', alien: 'The Visitor',
    tophat: 'Top-hat count', dracula: 'Dracula', fins: 'Merfolk dealer', kraken: 'The Kraken', hood: 'Hooded shade', hades: 'Hades',
    hermes: 'Hermes', dionysus: 'Dionysus', aphrodite: 'Aphrodite', ares: 'Ares', apollo: 'Apollo', athena: 'Athena', zeus: 'Zeus',
    laurel: 'Laurel poet', gambler: 'You'
  };
  var WORLD_PEOPLE = { 1: ['cowboy', 'sheriff'], 2: ['feather', 'priest'], 3: ['cap', 'alien'], 4: ['tophat', 'dracula'], 5: ['fins', 'kraken'], 6: ['hood', 'hades'], 7: ['hermes', 'dionysus', 'aphrodite', 'ares', 'apollo', 'athena', 'zeus', 'laurel'] };
  var WORLD_DECKS = {
    1: { font: 'western', red: '#c4161c', black: '#17100c', paper: '#fdf6e6', back: '#7b1e1e', back2: '#e9b44c', J: 'p:cowboy', Q: 'lady:cowgirl', K: 'p:sheriff', A: 'emblem' },
    2: { font: 'ancient', red: '#a62200', black: '#053326', paper: '#f8e8bf', back: '#0f6b4f', back2: '#f2c14e', J: 'p:feather', Q: 'lady:jade', K: 'p:priest', A: 'emblem' },
    3: { font: 'future', red: '#c4005a', black: '#08302a', paper: '#eefbf0', back: '#0e3b3a', back2: '#6dff8a', J: 'p:cap', Q: 'lady:stella', K: 'p:alien', A: 'emblem' },
    4: { font: 'elegant', red: '#a80022', black: '#190a22', paper: '#f5ece8', back: '#2a0a14', back2: '#c0283c', J: 'p:tophat', Q: 'lady:countess', K: 'p:dracula', A: 'emblem' },
    5: { font: 'hand', red: '#c42a12', black: '#052c5e', paper: '#f0fbfa', back: '#0b3c66', back2: '#5fe3d0', J: 'p:fins', Q: 'lady:siren', K: 'p:kraken', A: 'dicky' },
    6: { font: 'gothic', red: '#b83200', black: '#17123a', paper: '#ecedfa', back: '#16162a', back2: '#54d6ff', J: 'p:hood', Q: 'lady:oracle', K: 'p:hades', A: 'emblem' },
    7: { font: 'roman', red: '#a80f3c', black: '#0f2a8c', paper: '#fffaee', back: '#f3ecd8', back2: '#c9981f', J: 'p:hermes', Q: 'lady:muse', K: 'p:zeus', A: 'emblem' }
  };
  var decks = {}, unlockedDecks = {}, deckVersion = 1, imgCache = {}, picCache = {};
  function fontOf(dk) { for (var i = 0; i < DECK_FONTS.length; i++) if (DECK_FONTS[i].id === dk.font) return DECK_FONTS[i].stack; return SERIF; }
  A.DECK_FONTS = DECK_FONTS;
  A.deckVersion = function () { return deckVersion; };
  A.setDecks = function (d, unlocked) { decks = d || {}; unlockedDecks = unlocked || {}; deckVersion++; picCache = {}; };
  A.deckUnlocked = function (w) { return !!unlockedDecks[w]; };
  /* Has the player changed this deck's cards? (The boss's table and choices set back to the world's own do not count.) */
  A.deckOwn = function (w) {
    var o = decks[w] || {}, base = WORLD_DECKS[w] || {};
    return !!unlockedDecks[w] && Object.keys(o).some(function (k) { return !/^(T|imgs|font)$/.test(k) && o[k] !== base[k.replace(/[0-3]$/, '')]; });
  };
  A.deckFor = function (w) {
    var pal = D.WORLDS[(w || 1) - 1].pal, o = decks[w] || {};
    // packBack / paperSet: the asset-pack back and paper are used unless the player recoloured them in the editor
    var dk = { font: 'classic', red: RED, black: BLACK, paper: '#fffbf2', back: pal.back, back2: pal.back2, J: 'classic', Q: 'classic', K: 'classic', A: 'classic', T: 'emblem', imgs: {}, packBack: true, paperSet: false };
    if (!unlockedDecks[w]) return dk; // still locked: the classic deck
    var base = WORLD_DECKS[w] || {}, ids = A.deckPictures(w).map(function (p) { return p.id; }), k;
    for (k in base) dk[k] = base[k];
    for (k in dk) {
      if (typeof o[k] !== 'string' || !A.deckValid(k, o[k])) continue;
      if (/^[JQKAT]$/.test(k) && ids.indexOf(o[k]) < 0) continue; // only this world's pictures
      dk[k] = o[k];
      if (k === 'paper') dk.paperSet = true;
      if (k === 'back' || k === 'back2') dk.packBack = false;
    }
    for (k in o) if (/^[JQKA][0-3]$/.test(k) && A.deckValid(k, o[k]) && ids.indexOf(o[k]) >= 0) dk[k] = o[k];   // one suit's own picture
    dk.imgs = o.imgs || {};
    return dk;
  };

  /* The world deck asset pack (js/deck-art.js, built from ../Decks by tools/build-decks.js), as loaded images.
     Number-card pips are re-inked with the deck's red/black so red and black suits stay apart (the pack draws
     all four suits in one colour). Returns null until loaded, or if the art is missing or would taint the canvas:
     callers then draw the procedural card. */
  var packCache = {}, packOK = !!root.MLC.DeckArt, packPending = 0;
  function packImg(w, key, dk, ink) {
    var W = packOK && root.MLC.DeckArt[w];
    var svg = W && (key === 'back' ? W.back : key === 'blank' ? W.blank : W.faces[key]);
    if (!svg) return null;
    if (ink) svg = svg.split('fill="' + W.main + '"').join('fill="' + ink + '"');
    if (dk.paperSet && key !== 'back') svg = svg.replace('#FFFCF1', dk.paper).replace('#F4EBD8', shade(dk.paper, -0.04)).replace('#E9DCC3', shade(dk.paper, -0.09));
    var ck = w + '|' + key + '|' + (ink || '') + '|' + (dk.paperSet ? dk.paper : '');
    var im = packCache[ck];
    if (!im) {
      im = packCache[ck] = new Image();
      packPending++;
      im.onload = im.onerror = function (e) {
        if (e.type === 'load') {
          try { // a browser that taints canvases with SVG would break WebGL uploads: fall back for good
            var t = canvas(1, 1).getContext('2d'); t.drawImage(im, 0, 0, 1, 1); t.getImageData(0, 0, 1, 1);
            im.ok = true;
          } catch (err) { packOK = false; }
        }
        if (--packPending === 0) { deckVersion++; if (A.onDeckChange) A.onDeckChange(); } // one redraw per burst
      };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    return packOK && im.ok ? im : null;
  }
  /* Pictures on offer for a world: only its own characters, its Seven, its emblem and Dicky in that world's home. */
  A.deckPictures = function (w) {
    var list = [{ id: 'emblem', name: 'World emblem', group: 'This world' }, { id: 'dicky', name: 'Dicky the goldfish', group: 'This world' }];
    var own = WORLD_PEOPLE[w] || [];
    own.forEach(function (k) { list.push({ id: 'p:' + k, name: PEOPLE[k], group: 'This world' }); });
    list.push({ id: 'lady:' + D.SEVEN_ORDER[w - 1], name: D.SEVENS[D.SEVEN_ORDER[w - 1]].name, group: 'This world' });
    list.push({ id: 'classic', name: 'Classic (crown and letter)', group: 'Other' }, { id: 'custom', name: 'Your own picture\u2026', group: 'Other' });
    return list;
  };
  /* Whitelist for anything read from the save or the editor. */
  A.deckValid = function (field, v) {
    if (typeof v !== 'string') return false;
    if (field === 'font') return DECK_FONTS.some(function (f) { return f.id === v; });
    if (field === 'red' || field === 'black' || field === 'paper' || field === 'back' || field === 'back2') return /^#[0-9a-f]{6}$/i.test(v);
    if (/^([JQKA][0-3]?|T)$/.test(field)) {
      if (v === 'classic' || v === 'emblem' || v === 'dicky' || v === 'custom') return true;
      if (v.indexOf('p:') === 0) return PEOPLE.hasOwnProperty(v.slice(2));
      if (v.indexOf('lady:') === 0) return D.SEVEN_ORDER.indexOf(v.slice(5)) >= 0;
      return false;
    }
    if (field === 'img') return /^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(v) && v.length < 400000;
    return false;
  };
  /* The image for a J/Q/K/A picture, or null for the classic design (or a custom picture still loading). */
  function picSource(id, w, dk, rk) {
    if (!id || id === 'classic') return null;
    if (id === 'custom') {
      var url = dk.imgs[rk];
      if (!url || !A.deckValid('img', url)) return null;
      var im = imgCache[url];
      if (!im) {
        im = imgCache[url] = new Image();
        im.onload = function () { deckVersion++; if (A.onDeckChange) A.onDeckChange(); };
        im.src = url;
      }
      return im.complete && im.naturalWidth ? im : null;
    }
    var ck = id + '|' + w + '|' + dk.back + dk.back2;
    if (picCache[ck]) return picCache[ck];
    var W = BW, H = BH, c = canvas(W, H), ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, shade(dk.back, 0.35)); g.addColorStop(1, shade(dk.back, -0.3));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (id === 'emblem') { ctx.fillStyle = dk.back2; ctx.strokeStyle = dk.back2; EMBLEMS[w](ctx, W / 2, H / 2, 80); }
    else if (id.indexOf('lady:') === 0) lady(ctx, id.slice(5), 0, 0, W, H);
    else if (id === 'dicky' && A.dickyPortraitCanvas) {
      var dc = A.dickyPortraitCanvas(w, 'happy'), sc = Math.min(W / dc.width, H / dc.height) * 1.1;
      ctx.drawImage(dc, (W - dc.width * sc) / 2, (H - dc.height * sc) / 2, dc.width * sc, dc.height * sc);
    } else if (id.indexOf('p:') === 0 && A.personCanvas) {
      var sz = W * 1.3; // a bust, bottom-aligned in the frame
      ctx.drawImage(A.personCanvas(id.slice(2), 'neutral'), (W - sz) / 2, H - sz, sz, sz);
    }
    return (picCache[ck] = c);
  }
  A.worldDeck = function (w) { return WORLD_DECKS[w]; };
  /* The picture in the middle of a boss's table (null = the plain golden 7). The player can change it once the boss is beaten. */
  A.tablePic = function (w) { var dk = unlockedDecks[w] ? A.deckFor(w) : Object.assign({ T: 'emblem', imgs: {} }, WORLD_DECKS[w]); return picSource(dk.T, w, dk, 'T'); };
  /* Which picture a court card or ace shows: its suit's own, or the one for all four suits. */
  A.deckPick = function (dk, rank, s) { var rk = RANK_KEYS[rank]; return dk[rk + s] || dk[rk]; };
  A.deckPic = function (w, rank, dk, s) { var rk = RANK_KEYS[rank]; return rk ? picSource(A.deckPick(dk, rank, s), w, dk, dk[rk + s] ? rk + s : rk) : null; };
  /* A court card or ace drawn as a framed picture, with the suit on a badge at the bottom. */
  function picturePanel(ctx, src, color, paperColor, pip) {
    var fx = BX + BW * 0.21, fy = BY + BH * 0.14, fw = BW * 0.58, fh = BH * 0.70; // same frame as the classic court cards, clear of the corner index
    var sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height, sc = Math.max(fw / sw, fh / sh);
    ctx.save();
    rr(ctx, fx, fy, fw, fh, 10); ctx.clip();
    ctx.drawImage(src, fx + (fw - sw * sc) / 2, fy + (fh - sh * sc) / 2, sw * sc, sh * sc);
    ctx.restore();
    rr(ctx, fx, fy, fw, fh, 10); ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.stroke();
    ctx.beginPath(); ctx.arc(CW / 2, fy + fh, 25, 0, Math.PI * 2);
    ctx.fillStyle = paperColor; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    pip(CW / 2, fy + fh, 30, false);
  }

  function drawBack(ctx, worldId, hidden, dk) {
    dk = dk || A.deckFor(worldId);
    var c1 = dk.back, c2 = dk.back2, art = dk.packBack && packImg(worldId, 'back', dk);
    if (art) {
      ctx.drawImage(art, BX, BY, BW, BH);
      if (!hidden) return; // the pack back carries its own emblem; a hidden card still gets the '?' disc
    } else backPattern(ctx, c1, c2);
    ctx.beginPath(); ctx.arc(CW / 2, CH / 2, 70, 0, Math.PI * 2);
    ctx.fillStyle = art ? 'rgba(12,6,8,0.72)' : shade(c1, -0.3); ctx.fill(); // pack backs vary in brightness: a dark disc reads on all
    ctx.lineWidth = 4; ctx.strokeStyle = c2; ctx.stroke();
    ctx.fillStyle = c2; ctx.strokeStyle = c2;
    if (hidden) {
      ctx.font = '700 104px ' + fontOf(dk); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', CW / 2, CH / 2 + 6);
      var fog = ctx.createRadialGradient(CW / 2, CH / 2, 40, CW / 2, CH / 2, 230);
      fog.addColorStop(0, 'rgba(255,255,255,0)'); fog.addColorStop(1, 'rgba(255,255,255,0.20)');
      rr(ctx, BX, BY, BW, BH, RAD); ctx.fillStyle = fog; ctx.fill();
    } else EMBLEMS[worldId](ctx, CW / 2, CH / 2, 40);
  }
  function backPattern(ctx, c1, c2) {
    rr(ctx, BX, BY, BW, BH, RAD);
    var g = ctx.createLinearGradient(BX, BY, BX + BW, BY + BH);
    g.addColorStop(0, shade(c1, 0.12)); g.addColorStop(1, shade(c1, -0.35));
    ctx.fillStyle = g; ctx.fill();
    ctx.save();
    rr(ctx, BX + 14, BY + 14, BW - 28, BH - 28, RAD - 10);
    ctx.clip();
    ctx.strokeStyle = c2; ctx.globalAlpha = 0.22; ctx.lineWidth = 1.5;
    for (var i = -CH; i < CW + CH; i += 26) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + CH, CH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i + CH, 0); ctx.lineTo(i, CH); ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    rr(ctx, BX + 14, BY + 14, BW - 28, BH - 28, RAD - 10);
    ctx.lineWidth = 3; ctx.strokeStyle = c2; ctx.stroke();
    rr(ctx, BX, BY, BW, BH, RAD);
    ctx.lineWidth = 2.5; ctx.strokeStyle = shade(c1, -0.55); ctx.stroke();
  }

  function ghost(ctx, kind) {
    var styles = {
      burned: { fill: 'rgba(24,14,10,0.92)', edge: '#ff7a2f', text: 'BURNED', tc: '#ffb070' },
      drowned: { fill: 'rgba(20,70,110,0.45)', edge: '#7fe3ff', text: 'DROWNED', tc: '#bff2ff' },
      defected: { fill: 'rgba(120,20,70,0.40)', edge: '#ff8fc0', text: 'DEFECTED', tc: '#ffd0e4' },
      abducted: { fill: 'rgba(20,90,50,0.35)', edge: '#6dff8a', text: 'ABDUCTED', tc: '#c9ffd6' },
      taxed: { fill: 'rgba(90,70,10,0.45)', edge: '#f2c14e', text: 'TAXED', tc: '#ffe7a3' }
    };
    var st = styles[kind] || styles.burned;
    rr(ctx, BX, BY, BW, BH, RAD);
    ctx.fillStyle = st.fill; ctx.fill();
    ctx.setLineDash([14, 10]); ctx.lineWidth = 4; ctx.strokeStyle = st.edge; ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = st.edge; ctx.strokeStyle = st.edge;
    var cx = CW / 2, cy = CH / 2 - 20;
    if (kind === 'burned') {
      EMBLEMS[7](ctx, cx, cy, 70);
      ctx.globalAlpha = 0.5;
      for (var i = 0; i < 26; i++) {
        var a = i * 2.4, rad = 110 + (i * 37 % 60);
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rad * 0.75, cy + 20 + Math.sin(a) * rad, 2 + (i % 3), 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (kind === 'drowned') {
      ctx.lineWidth = 4;
      [[0, 0, 44], [-70, 60, 22], [62, 70, 28], [-40, -90, 16], [50, -70, 20]].forEach(function (b) {
        ctx.beginPath(); ctx.arc(cx + b[0], cy + b[1], b[2], 0, 7); ctx.stroke();
      });
    } else if (kind === 'defected') {
      suit(ctx, 1, cx, cy, 130, st.edge);
    } else if (kind === 'taxed') {
      ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, 92, 0, 7); ctx.stroke();
      ctx.font = '700 140px ' + SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', cx, cy + 6);
    } else {
      var beam = ctx.createLinearGradient(0, cy - 110, 0, cy + 150);
      beam.addColorStop(0, 'rgba(109,255,138,0.55)'); beam.addColorStop(1, 'rgba(109,255,138,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(cx - 26, cy - 100); ctx.lineTo(cx + 26, cy - 100); ctx.lineTo(cx + 110, cy + 150); ctx.lineTo(cx - 110, cy + 150); ctx.closePath(); ctx.fill();
      ctx.fillStyle = st.edge;
      ctx.beginPath(); ctx.ellipse(cx, cy - 104, 78, 20, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, cy - 118, 36, 22, 0, Math.PI, 0); ctx.fill();
    }
    ctx.fillStyle = st.tc;
    ctx.font = '700 30px ' + SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(st.text, CW / 2, BY + BH - 46);
  }

  function classified(ctx) {
    paper(ctx, '#f4efe2', '#e2dac6', '#9a9382');
    ctx.fillStyle = '#16161a';
    var ys = [58, 100, 142, 196, 238, 292, 334];
    ys.forEach(function (y, i) { ctx.fillRect(BX + 30, BY + y, BW - 60 - (i % 3) * 34, 24); });
    ctx.save();
    ctx.translate(CW / 2, CH / 2); ctx.rotate(-0.32);
    ctx.strokeStyle = '#c1272d'; ctx.fillStyle = '#c1272d'; ctx.lineWidth = 5;
    rr(ctx, -128, -34, 256, 68, 8); ctx.stroke();
    ctx.font = '700 38px ' + SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.92;
    ctx.fillText('CLASSIFIED', 0, 3);
    ctx.restore();
  }

  /* The title screen's lucky Seven of Hearts: gold-framed, one great glossy heart with a gold 7. */
  function luckySeven(ctx, dk) {
    var red = dk.red || RED, font = fontOf(dk);
    paper(ctx, '#fffaf0', '#f1e4c4', '#8f5a17');
    var gold = ctx.createLinearGradient(0, BY, 0, BY + BH);
    [[0, '#fff1c0'], [0.3, '#d9a441'], [0.52, '#8f5a17'], [0.7, '#e6b454'], [1, '#9a6a1c']].forEach(function (g) { gold.addColorStop(g[0], g[1]); });
    ctx.lineWidth = 5; ctx.strokeStyle = gold; rr(ctx, BX + 12, BY + 12, BW - 24, BH - 24, RAD - 8); ctx.stroke();
    ctx.lineWidth = 1.5; rr(ctx, BX + 20, BY + 20, BW - 40, BH - 40, RAD - 12); ctx.stroke();
    index(ctx, '7', red, function (c, x, y) { suit(c, 1, x, y, 30, red); }, 2, font);
    var cx = CW / 2, cy = CH / 2 + 6;
    ctx.save();
    ctx.shadowColor = 'rgba(90,0,10,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    suitPath(ctx, 1, cx, cy, 210);
    var hg = ctx.createRadialGradient(cx - 34, cy - 46, 8, cx, cy, 150);
    hg.addColorStop(0, '#ff6a6a'); hg.addColorStop(0.45, red); hg.addColorStop(1, '#5a0710');
    ctx.fillStyle = hg; ctx.fill();
    ctx.restore();
    ctx.save(); suitPath(ctx, 1, cx, cy, 210); ctx.clip();               // glossy highlight
    var gl2 = ctx.createLinearGradient(0, cy - 100, 0, cy);
    gl2.addColorStop(0, 'rgba(255,255,255,0.45)'); gl2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl2; ctx.beginPath(); ctx.ellipse(cx - 30, cy - 62, 62, 34, -0.5, 0, 7); ctx.fill();
    ctx.restore();
    ctx.font = '700 132px ' + font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = '#3a0508'; ctx.strokeText('7', cx, cy - 6);
    var g7 = ctx.createLinearGradient(0, cy - 66, 0, cy + 54);
    [[0, '#fff6d0'], [0.35, '#f2c862'], [0.55, '#b07a22'], [0.75, '#f0c463'], [1, '#8f5a17']].forEach(function (g) { g7.addColorStop(g[0], g[1]); });
    ctx.fillStyle = g7; ctx.fillText('7', cx, cy - 6);
  }

  /* Draw any face key onto a fresh canvas. worldId picks the card back. */
  A.cardCanvas = function (key, worldId) {
    var c = canvas(CW, CH), ctx = c.getContext('2d'), w = worldId || 1, dk = A.deckFor(w);
    var lock = key.indexOf('+L') >= 0;
    var k = key.replace('+L', ''), p = k.split(':');
    if (p[0] === 'B') drawBack(ctx, w, false, dk);
    else if (p[0] === 'H') drawBack(ctx, w, true, dk);
    else if (p[0] === 'X') classified(ctx);
    else if (p[0] === 'L') luckySeven(ctx, dk);
    else if (p[0] === 'A') ghost(ctx, 'abducted');
    else if (p[0] === 'D') ghost(ctx, p[1]);
    else if (p[0] === 'F') drawFace(ctx, 'F', +p[1], +p[2], null, dk, w);
    else if (p[0] === 'C') drawFace(ctx, 'C', +p[1], 0, p[2], dk, w);
    else if (p[0] === 'G') drawFace(ctx, 'G', +p[1], 0, null, dk, w);
    else if (p[0] === 'S') drawFace(ctx, 'S', 0, +p[1], null, dk, w);
    else drawBack(ctx, w, true, dk);
    if (lock) lockBadge(ctx);
    return c;
  };

  A.shadowCanvas = function () {
    var c = canvas(160, 224), ctx = c.getContext('2d');
    ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 22; ctx.shadowOffsetX = 400;
    ctx.fillStyle = '#000';
    rr(ctx, 34 - 400, 34, 92, 156, 14); ctx.fill();
    return c;
  };
  A.glowCanvas = function () {
    var c = canvas(200, 280), ctx = c.getContext('2d');
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 30; ctx.shadowOffsetX = 500;
    ctx.fillStyle = '#fff';
    rr(ctx, 40 - 500, 40, 120, 200, 14); ctx.fill();
    ctx.shadowBlur = 14;
    rr(ctx, 40 - 500, 40, 120, 200, 14); ctx.fill();
    return c;
  };
  A.dotCanvas = function () {
    var c = canvas(64, 64), ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    return c;
  };

  /* A stack of poker chips, n high. */
  A.chipStack = function (n, color) {
    var w = 72, ch = 9, h = 34 + n * ch, c = canvas(w, h), ctx = c.getContext('2d');
    for (var i = 0; i < n; i++) {
      var y = h - 20 - i * ch;
      ctx.fillStyle = shade(color, -0.45);
      ctx.beginPath(); ctx.ellipse(w / 2, y + ch, 30, 12, 0, 0, Math.PI); ctx.lineTo(w / 2 - 30, y); ctx.ellipse(w / 2, y, 30, 12, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
      ctx.fillStyle = i % 2 ? shade(color, 0.1) : color;
      ctx.beginPath(); ctx.ellipse(w / 2, y, 30, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([7, 9]);
      ctx.beginPath(); ctx.ellipse(w / 2, y, 23, 8.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    return c;
  };

  /* ---- The Sevens of Hearts ---- */
  var LADIES = {
    cowgirl: { bg: ['#f6c56b', '#b5562a'], hair: '#f2cf6b', skin: '#f3c9a5', dress: '#8c2f1d', accent: '#5a3218' },
    jade: { bg: ['#1c7a5c', '#0b3327'], hair: '#191417', skin: '#c98d62', dress: '#0f6b4f', accent: '#f2c14e' },
    stella: { bg: ['#1d3b3a', '#07100f'], hair: '#141418', skin: '#f0cdb4', dress: '#17171d', accent: '#6dff8a' },
    countess: { bg: ['#5a1024', '#12050a'], hair: '#0d0b0f', skin: '#efe6ea', dress: '#7a0f24', accent: '#e0354b' },
    siren: { bg: ['#17788f', '#062a38'], hair: '#3fd6c4', skin: '#f1d0b8', dress: '#0f5d6f', accent: '#f6f2e6' },
    oracle: { bg: ['#34305c', '#0c0b18'], hair: '#2a2533', skin: '#e3cfc6', dress: '#3b3566', accent: '#54d6ff' },
    muse: { bg: ['#f7e7b0', '#c9981f'], hair: '#d9a441', skin: '#f6d6bb', dress: '#fbf6e6', accent: '#b8860b' }
  };
  function lady(ctx, id, x, y, w, h) {
    var L = LADIES[id], cx = x + w / 2;
    ctx.save();
    rr(ctx, x, y, w, h, 12); ctx.clip();
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, L.bg[0]); g.addColorStop(1, L.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    // a soft halo
    var halo = ctx.createRadialGradient(cx, y + h * 0.36, 10, cx, y + h * 0.36, w * 0.7);
    halo.addColorStop(0, 'rgba(255,255,255,0.28)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo; ctx.fillRect(x, y, w, h);
    var hy = y + h * 0.38, hr = w * 0.19;
    // hair behind
    ctx.fillStyle = L.hair;
    if (id === 'cowgirl' || id === 'siren') {
      ctx.beginPath();
      ctx.moveTo(cx - hr * 1.25, hy - hr * 0.4);
      ctx.bezierCurveTo(cx - hr * 2.0, hy + hr * 1.4, cx - hr * 1.3, hy + hr * 3.0, cx - hr * 1.9, hy + hr * 4.4);
      ctx.lineTo(cx + hr * 1.9, hy + hr * 4.4);
      ctx.bezierCurveTo(cx + hr * 1.3, hy + hr * 3.0, cx + hr * 2.0, hy + hr * 1.4, cx + hr * 1.25, hy - hr * 0.4);
      ctx.closePath(); ctx.fill();
    } else if (id === 'jade' || id === 'stella') {
      ctx.beginPath(); ctx.ellipse(cx, hy + hr * 0.25, hr * 1.4, hr * 1.55, 0, 0, 7); ctx.fill();
    } else if (id === 'countess') {
      ctx.beginPath(); ctx.ellipse(cx, hy - hr * 0.9, hr * 1.05, hr * 1.0, 0, 0, 7); ctx.fill();
      ctx.fillStyle = L.accent; // high collar
      ctx.beginPath(); ctx.moveTo(cx - hr * 2.3, hy + hr * 3.2); ctx.lineTo(cx - hr * 1.7, hy - hr * 0.6); ctx.lineTo(cx - hr * 0.5, hy + hr * 2.2);
      ctx.lineTo(cx + hr * 0.5, hy + hr * 2.2); ctx.lineTo(cx + hr * 1.7, hy - hr * 0.6); ctx.lineTo(cx + hr * 2.3, hy + hr * 3.2); ctx.closePath(); ctx.fill();
    } else if (id === 'muse') {
      ctx.beginPath(); ctx.ellipse(cx, hy - hr * 1.05, hr * 0.7, hr * 0.6, 0, 0, 7); ctx.fill();
    }
    // shoulders / dress
    ctx.fillStyle = L.dress;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + h + 10);
    ctx.bezierCurveTo(x + w * 0.02, hy + hr * 2.6, cx - hr * 1.0, hy + hr * 2.2, cx - hr * 0.42, hy + hr * 1.75);
    ctx.lineTo(cx + hr * 0.42, hy + hr * 1.75);
    ctx.bezierCurveTo(cx + hr * 1.0, hy + hr * 2.2, x + w * 0.98, hy + hr * 2.6, x + w + 10, y + h + 10);
    ctx.closePath(); ctx.fill();
    // neck and face
    ctx.fillStyle = L.skin;
    ctx.fillRect(cx - hr * 0.36, hy + hr * 0.6, hr * 0.72, hr * 1.35);
    ctx.beginPath(); ctx.moveTo(cx - hr * 0.42, hy + hr * 1.75); ctx.quadraticCurveTo(cx, hy + hr * 2.5, cx + hr * 0.42, hy + hr * 1.75); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, hy, hr * 0.92, hr * 1.12, 0, 0, 7); ctx.fill();
    // hair in front, headpieces
    ctx.fillStyle = L.hair;
    ctx.beginPath(); ctx.ellipse(cx, hy - hr * 0.62, hr * 1.0, hr * 0.62, 0, Math.PI, 0); ctx.fill();
    if (id !== 'countess' && id !== 'muse') {
      ctx.beginPath(); ctx.moveTo(cx - hr * 1.0, hy - hr * 0.62); ctx.quadraticCurveTo(cx - hr * 1.05, hy + hr * 0.5, cx - hr * 0.78, hy + hr * 0.9);
      ctx.quadraticCurveTo(cx - hr * 0.8, hy, cx - hr * 0.5, hy - hr * 0.62); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + hr * 1.0, hy - hr * 0.62); ctx.quadraticCurveTo(cx + hr * 1.05, hy + hr * 0.5, cx + hr * 0.78, hy + hr * 0.9);
      ctx.quadraticCurveTo(cx + hr * 0.8, hy, cx + hr * 0.5, hy - hr * 0.62); ctx.closePath(); ctx.fill();
    }
    // features: lashes and lips
    ctx.strokeStyle = 'rgba(40,20,20,0.85)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    if (id === 'stella') {
      ctx.fillStyle = '#0b0b0e';
      rr(ctx, cx - hr * 0.86, hy - hr * 0.22, hr * 0.8, hr * 0.42, 6); ctx.fill();
      rr(ctx, cx + hr * 0.06, hy - hr * 0.22, hr * 0.8, hr * 0.42, 6); ctx.fill();
      ctx.fillRect(cx - hr * 0.1, hy - hr * 0.1, hr * 0.2, 4);
    } else {
      ctx.beginPath(); ctx.arc(cx - hr * 0.4, hy - hr * 0.02, hr * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + hr * 0.4, hy - hr * 0.02, hr * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
    ctx.fillStyle = id === 'jade' ? '#9b2f2f' : '#c1272d';
    ctx.beginPath(); ctx.ellipse(cx, hy + hr * 0.6, hr * 0.24, hr * 0.1, 0, 0, 7); ctx.fill();
    // world-specific headpiece
    if (id === 'cowgirl') {
      ctx.fillStyle = L.accent;
      ctx.beginPath(); ctx.ellipse(cx, hy - hr * 0.78, hr * 2.1, hr * 0.36, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - hr * 0.95, hy - hr * 0.8); ctx.quadraticCurveTo(cx - hr * 0.8, hy - hr * 2.1, cx, hy - hr * 1.8);
      ctx.quadraticCurveTo(cx + hr * 0.8, hy - hr * 2.1, cx + hr * 0.95, hy - hr * 0.8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c1272d'; ctx.fillRect(cx - hr * 0.92, hy - hr * 1.02, hr * 1.84, hr * 0.2);
      ctx.beginPath(); ctx.moveTo(cx - hr * 0.5, hy + hr * 1.5); ctx.lineTo(cx + hr * 0.5, hy + hr * 1.5); ctx.lineTo(cx, hy + hr * 2.3); ctx.closePath(); ctx.fill();
    } else if (id === 'jade') {
      for (var i = -4; i <= 4; i++) {
        var a = -Math.PI / 2 + i * 0.26;
        ctx.fillStyle = i % 2 ? '#2fd39a' : '#17a37a';
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - 0.1) * hr * 1.0, hy - hr * 0.5 + Math.sin(a - 0.1) * hr * 0.9);
        ctx.quadraticCurveTo(cx + Math.cos(a) * hr * 2.9, hy - hr * 0.5 + Math.sin(a) * hr * 2.7, cx + Math.cos(a + 0.1) * hr * 1.0, hy - hr * 0.5 + Math.sin(a + 0.1) * hr * 0.9);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = L.accent; ctx.fillRect(cx - hr * 1.02, hy - hr * 0.86, hr * 2.04, hr * 0.24);
      ctx.beginPath(); ctx.arc(cx - hr * 0.98, hy + hr * 0.3, hr * 0.16, 0, 7); ctx.arc(cx + hr * 0.98, hy + hr * 0.3, hr * 0.16, 0, 7); ctx.fill();
    } else if (id === 'siren') {
      ctx.fillStyle = L.accent;
      for (var j = -2; j <= 2; j++) { ctx.beginPath(); ctx.arc(cx + j * hr * 0.42, hy - hr * 1.12 - (2 - Math.abs(j)) * hr * 0.1, hr * 0.15, 0, 7); ctx.fill(); }
    } else if (id === 'oracle') {
      ctx.fillStyle = 'rgba(160,150,230,0.42)';
      ctx.beginPath(); ctx.moveTo(cx, hy - hr * 1.5);
      ctx.bezierCurveTo(cx - hr * 2.0, hy - hr * 1.2, cx - hr * 1.7, hy + hr * 2.0, cx - hr * 2.2, hy + hr * 4);
      ctx.lineTo(cx + hr * 2.2, hy + hr * 4);
      ctx.bezierCurveTo(cx + hr * 1.7, hy + hr * 2.0, cx + hr * 2.0, hy - hr * 1.2, cx, hy - hr * 1.5); ctx.fill();
      ctx.strokeStyle = L.accent; ctx.lineWidth = 3;
      for (var q = -3; q <= 3; q++) { ctx.beginPath(); ctx.ellipse(cx + q * hr * 0.3, hy - hr * 0.95 + Math.abs(q) * hr * 0.06, hr * 0.16, hr * 0.08, q * 0.4, 0, 7); ctx.stroke(); }
    } else if (id === 'muse') {
      ctx.strokeStyle = '#3f8f3a'; ctx.lineWidth = 3;
      for (var m = -4; m <= 4; m++) { ctx.beginPath(); ctx.ellipse(cx + m * hr * 0.25, hy - hr * 0.86 + Math.abs(m) * hr * 0.07, hr * 0.17, hr * 0.08, m * 0.35, 0, 7); ctx.stroke(); }
      // lyre
      ctx.strokeStyle = L.accent; ctx.lineWidth = 5;
      var ly = hy + hr * 3.1;
      ctx.beginPath(); ctx.moveTo(cx - hr * 0.7, ly - hr * 1.0); ctx.quadraticCurveTo(cx - hr * 1.2, ly + hr * 0.6, cx, ly + hr * 0.7);
      ctx.quadraticCurveTo(cx + hr * 1.2, ly + hr * 0.6, cx + hr * 0.7, ly - hr * 1.0); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - hr * 0.75, ly - hr * 0.8); ctx.lineTo(cx + hr * 0.75, ly - hr * 0.8); ctx.stroke();
      ctx.lineWidth = 1.5;
      for (var n = -2; n <= 2; n++) { ctx.beginPath(); ctx.moveTo(cx + n * hr * 0.22, ly - hr * 0.8); ctx.lineTo(cx + n * hr * 0.16, ly + hr * 0.6); ctx.stroke(); }
    } else if (id === 'countess') {
      ctx.fillStyle = L.hair;
      ctx.beginPath(); ctx.moveTo(cx - hr * 0.3, hy - hr * 0.9); ctx.lineTo(cx, hy - hr * 0.45); ctx.lineTo(cx + hr * 0.3, hy - hr * 0.9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = L.accent; ctx.beginPath(); ctx.arc(cx, hy + hr * 1.8, hr * 0.16, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  A.sevenCanvas = function (id, level, locked) {
    var c = canvas(CW, CH), ctx = c.getContext('2d');
    paper(ctx, '#fff7f2', '#f6dcd6', '#c98b8b');
    index(ctx, '7', RED, function (cc, x, y) { suit(cc, 1, x, y, 30, RED); }, 1);
    suit(ctx, 1, BX + BW - 34, BY + BH - 36, 30, RED, true);
    var px = BX + 62, py = BY + 46, pw = BW - 124, ph = BH - 118;
    if (locked) {
      rr(ctx, px, py, pw, ph, 12); ctx.fillStyle = '#2a1c22'; ctx.fill();
      suit(ctx, 1, CW / 2, py + ph / 2, 110, 'rgba(193,39,45,0.35)');
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = '700 64px ' + SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', CW / 2, py + ph / 2);
    } else {
      lady(ctx, id, px, py, pw, ph);
      rr(ctx, px, py, pw, ph, 12); ctx.lineWidth = 3; ctx.strokeStyle = RED; ctx.stroke();
    }
    var def = D.SEVENS[id];
    ctx.fillStyle = RED; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 21px ' + SERIF;
    ctx.fillText(locked ? '? ? ?' : def.power.toUpperCase(), CW / 2, BY + BH - 52, BW - 84);
    if (!locked) {
      ctx.font = '22px ' + SERIF;
      var stars = '';
      for (var i = 0; i < 3; i++) stars += i < (level || 1) ? '★' : '☆';
      ctx.fillText(stars, CW / 2, BY + BH - 26);
    }
    return c;
  };
})(window);
