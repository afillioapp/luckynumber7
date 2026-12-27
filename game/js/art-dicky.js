/* My Lucky Card — Dicky, the player's goldfish and only friend, and the seven homes he is carried in.
   The player takes him to every world; each world gives him a new container on the table:
   a plastic bag in the West, a painted vase in the Aztec Empire, a specimen jar in Area 51,
   a crystal goblet in the Count's castle, a diving helmet in Atlantis, a ghost-fire lantern
   in the Underworld and a floating water orb on Olympus.
   Each container is painted as two layers (back = inside and water, front = glass, rim and
   decoration) so the scene can draw the swimming fish between them. */
(function (root) {
  'use strict';
  var A = root.MLC.Art;
  var canvas = A.canvas;
  var INK = '#1d120b';
  var CW = 512, CH = 640;

  function ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); }
  function ink(ctx, w) { ctx.lineWidth = w || 6; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  function paint(ctx, color, w) { ctx.fillStyle = color; ctx.fill(); ink(ctx, w); }
  function lin(ctx, x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  function shine(ctx, x, y, w, h, a) {
    ctx.save(); ctx.globalAlpha = a || 0.55; ctx.fillStyle = '#ffffff';
    ell(ctx, x, y, w, h, -0.25); ctx.fill(); ctx.restore();
  }
  function glow(ctx, x, y, r, color) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }
  function bubbles(ctx, list) {
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
    list.forEach(function (b) { ell(ctx, b[0], b[1], b[2], b[2]); ctx.stroke(); });
    ctx.restore();
  }

  /* ---------- the fish ---------- */

  /* Dicky facing right on a 256 x 192 canvas. Moods: neutral, happy, sad, shock, worried. */
  A.fishCanvas = function (mood) {
    var c = canvas(256, 192), ctx = c.getContext('2d');
    var bx = 138, by = 100;
    // tail
    ctx.beginPath();
    ctx.moveTo(78, 100);
    ctx.bezierCurveTo(46, 60, 18, 40, 12, 58);
    ctx.bezierCurveTo(26, 82, 30, 92, 40, 100);
    ctx.bezierCurveTo(30, 108, 26, 120, 12, 144);
    ctx.bezierCurveTo(20, 160, 50, 140, 78, 104);
    ctx.closePath();
    paint(ctx, lin(ctx, 12, 0, 80, 0, [[0, '#ffd27a'], [0.5, '#ff9a2e'], [1, '#f06a12']]), 5);
    ctx.save(); ctx.strokeStyle = 'rgba(160,60,0,0.45)'; ctx.lineWidth = 2.5;
    [[66, 92, 26, 62], [66, 100, 22, 100], [66, 108, 26, 138]].forEach(function (l) { ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]); ctx.stroke(); });
    ctx.restore();
    // dorsal fin
    ctx.beginPath(); ctx.moveTo(104, 56); ctx.bezierCurveTo(118, 18, 158, 22, 172, 50); ctx.closePath();
    paint(ctx, '#ff8a22', 5);
    // lower fin
    ctx.beginPath(); ctx.moveTo(118, 146); ctx.bezierCurveTo(112, 172, 136, 176, 150, 150); ctx.closePath();
    paint(ctx, '#ff8a22', 5);
    // body
    ell(ctx, bx, by, 82, 56);
    var g = ctx.createRadialGradient(bx + 10, by - 26, 8, bx, by, 92);
    g.addColorStop(0, '#ffc15a'); g.addColorStop(0.55, '#ff8a1f'); g.addColorStop(1, '#de560a');
    paint(ctx, g, 6);
    // belly
    ctx.save(); ell(ctx, bx, by, 82, 56); ctx.clip();
    ctx.fillStyle = 'rgba(255,236,190,0.75)'; ell(ctx, bx + 8, by + 38, 62, 22); ctx.fill();
    // scales
    ctx.strokeStyle = 'rgba(170,70,0,0.4)'; ctx.lineWidth = 2.5;
    for (var sx = 0; sx < 3; sx++) for (var sy = 0; sy < 2; sy++) {
      ctx.beginPath(); ctx.arc(104 + sx * 24 + sy * 12, 84 + sy * 22, 11, -1.2, 1.2); ctx.stroke();
    }
    ctx.restore();
    // side fin
    ctx.beginPath(); ctx.moveTo(150, 112); ctx.bezierCurveTo(140, 132, 158, 140, 168, 122); ctx.closePath();
    paint(ctx, '#ffb04a', 4);
    // cheek
    ctx.save(); ctx.globalAlpha = mood === 'sad' ? 0.15 : mood === 'drunk' ? 0.9 : 0.45; ctx.fillStyle = '#ff5a6a'; ell(ctx, 196, 112, 12, 7); ctx.fill(); ctx.restore();
    // eye
    var ex = 186, ey = 82;
    if (mood === 'drunk') {                                     // a dizzy spiral
      ell(ctx, ex, ey, 22, 22); paint(ctx, '#ffffff', 5);
      ctx.beginPath(); for (var q = 0; q < 40; q++) ctx.lineTo(ex + Math.cos(q * 0.36) * q * 0.45, ey + Math.sin(q * 0.36) * q * 0.45); ink(ctx, 4);
    } else if (mood === 'happy') {
      ctx.beginPath(); ctx.arc(ex, ey + 6, 15, Math.PI * 1.1, Math.PI * 1.9); ink(ctx, 6);
    } else {
      var er = mood === 'shock' ? 24 : 21;
      ell(ctx, ex, ey, er, er); paint(ctx, '#ffffff', 5);
      var pr = mood === 'shock' ? 7 : 11;
      var px = ex + (mood === 'worried' ? -4 : 5), py = ey + (mood === 'sad' ? 6 : 2);
      ell(ctx, px, py, pr, pr); ctx.fillStyle = INK; ctx.fill();
      ell(ctx, px + pr * 0.35, py - pr * 0.4, pr * 0.32, pr * 0.32); ctx.fillStyle = '#fff'; ctx.fill();
      if (mood === 'sad') {
        ctx.beginPath(); ctx.moveTo(ex - er - 2, ey - 4); ctx.quadraticCurveTo(ex, ey - er - 6, ex + er + 2, ey - 10);
        ctx.lineTo(ex + er + 2, ey - er - 4); ctx.lineTo(ex - er - 2, ey - er - 4); ctx.closePath();
        ctx.fillStyle = '#ef7a1a'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(ex - er - 2, ey - 4); ctx.quadraticCurveTo(ex, ey - er - 6, ex + er + 2, ey - 10); ink(ctx, 5);
      }
      if (mood === 'worried') { ctx.beginPath(); ctx.moveTo(ex - 18, ey - 30); ctx.lineTo(ex + 14, ey - 38); ink(ctx, 5); }
      if (mood === 'shock') { ctx.beginPath(); ctx.moveTo(ex - 16, ey - 38); ctx.quadraticCurveTo(ex, ey - 48, ex + 16, ey - 38); ink(ctx, 5); }
    }
    // mouth
    var mx = 214, my = 110;
    ctx.beginPath();
    if (mood === 'happy') { ctx.arc(mx - 6, my - 4, 12, 0.2, 1.7); ink(ctx, 5); }
    else if (mood === 'sad') { ctx.arc(mx - 6, my + 12, 10, 3.6, 5.6); ink(ctx, 5); }
    else if (mood === 'shock') { ell(ctx, mx, my, 8, 10); paint(ctx, '#7a1e1e', 4); }
    else if (mood === 'worried' || mood === 'drunk') { ctx.moveTo(mx - 14, my); ctx.quadraticCurveTo(mx - 7, my - 5, mx, my); ctx.quadraticCurveTo(mx + 5, my + 4, mx + 8, my - 1); ink(ctx, 4.5); }
    else { ell(ctx, mx + 2, my, 6, 5); paint(ctx, '#b33a1e', 4); }
    // shine
    shine(ctx, 120, 70, 22, 9, 0.5);
    return c;
  };

  /* ---------- the seven homes ---------- */

  /* swim = [u0, v0, u1, v1]: the box (as fractions of the canvas, v from the top) where the
     fish's centre may wander. fish = the fish's width as a fraction of the container's width. */
  var HOMES = {
    /* World 1. A fairground goldfish bag, knotted with a red twist. */
    1: {
      name: 'a plastic bag of water', swim: [0.37, 0.52, 0.63, 0.79], fish: 0.38,
      back: function (ctx) {
        bagPath(ctx);
        ctx.fillStyle = 'rgba(220,240,255,0.18)'; ctx.fill();
        ctx.save(); bagPath(ctx); ctx.clip();
        ctx.fillStyle = lin(ctx, 0, 250, 0, 620, [[0, 'rgba(150,215,255,0.55)'], [1, 'rgba(60,140,220,0.75)']]);
        ctx.fillRect(0, 250, CW, 400);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ell(ctx, 256, 252, 140, 12); ctx.fill();
        ctx.restore();
      },
      front: function (ctx) {
        ctx.save(); bagPath(ctx); ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
        ell(ctx, 256, 252, 140, 12); ctx.stroke();
        bubbles(ctx, [[300, 330, 7], [318, 300, 5], [210, 560, 6]]);
        ctx.restore();
        bagPath(ctx); ink(ctx, 6);
        shine(ctx, 170, 380, 16, 70, 0.45);
        shine(ctx, 340, 470, 8, 34, 0.35);
        // crinkles above the water
        ctx.save(); ctx.strokeStyle = 'rgba(29,18,11,0.55)'; ctx.lineWidth = 3;
        [[236, 150, 222, 210], [276, 150, 292, 214], [256, 160, 256, 220]].forEach(function (l) { ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]); ctx.stroke(); });
        ctx.restore();
        // knot and red twist tie
        ctx.beginPath(); ctx.moveTo(234, 118); ctx.quadraticCurveTo(256, 96, 278, 118); ctx.lineTo(268, 140); ctx.lineTo(244, 140); ctx.closePath();
        paint(ctx, 'rgba(230,245,255,0.85)', 5);
        ctx.beginPath(); ctx.moveTo(232, 140); ctx.lineTo(196, 120); ctx.moveTo(280, 140); ctx.lineTo(318, 118);
        ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 7; ctx.strokeStyle = '#d62a2a'; ctx.stroke();
        A.rr(ctx, 230, 132, 52, 16, 6); paint(ctx, '#d62a2a', 4);
      }
    },
    /* World 2. A fancy painted vase: terracotta, turquoise and gold, a jade sun. He peeks out of the top. */
    2: {
      name: 'a painted Aztec vase', swim: [0.42, 0.17, 0.58, 0.22], fish: 0.36,
      back: function (ctx) {
        ell(ctx, 256, 170, 150, 36); paint(ctx, '#3a1a0c', 6);
        ell(ctx, 256, 178, 132, 26); ctx.fillStyle = lin(ctx, 0, 160, 0, 200, [[0, '#7fe0d0'], [1, '#2a9c8c']]); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ell(ctx, 226, 172, 46, 6); ctx.fill();
      },
      front: function (ctx) {
        // body, from the front lip down
        vaseBody(ctx);
        var body = ctx.createRadialGradient(210, 330, 30, 256, 400, 260);
        body.addColorStop(0, '#e98a4e'); body.addColorStop(0.6, '#c2582b'); body.addColorStop(1, '#7e3216');
        ctx.fillStyle = body; ctx.fill();
        ctx.save(); ctx.clip();
        // turquoise band with gold step-frets
        ctx.fillStyle = '#1aa59a'; ctx.fillRect(0, 262, CW, 52);
        ctx.fillStyle = '#f2c14e';
        for (var i = 0; i < 9; i++) {
          var x = 40 + i * 52;
          ctx.fillRect(x, 270, 30, 8); ctx.fillRect(x + 22, 270, 8, 22); ctx.fillRect(x + 8, 284, 22, 8); ctx.fillRect(x + 8, 284, 8, 22);
        }
        ctx.fillStyle = INK; ctx.fillRect(0, 258, CW, 5); ctx.fillRect(0, 313, CW, 5);
        // cream zigzag band
        ctx.fillStyle = '#f3e3c0'; ctx.fillRect(0, 470, CW, 40);
        ctx.beginPath(); ctx.moveTo(0, 470);
        for (var z = 0; z <= 20; z++) ctx.lineTo(z * 28, z % 2 ? 508 : 472);
        ctx.lineWidth = 6; ctx.strokeStyle = '#7a1e1e'; ctx.stroke();
        ctx.fillStyle = INK; ctx.fillRect(0, 466, CW, 5); ctx.fillRect(0, 509, CW, 5);
        ctx.restore();
        vaseBody(ctx); ink(ctx, 7);
        // jade sun disc
        ctx.save(); ctx.translate(256, 392);
        for (var r = 0; r < 12; r++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(-10, 40); ctx.lineTo(0, 62); ctx.lineTo(10, 40); ctx.closePath(); paint(ctx, '#f2c14e', 3.5); }
        ctx.restore();
        ell(ctx, 256, 392, 42, 42); paint(ctx, lin(ctx, 220, 360, 290, 430, [[0, '#7ff0c2'], [1, '#1d8a5c']]), 5);
        ell(ctx, 256, 392, 20, 20); ctx.lineWidth = 4; ctx.strokeStyle = '#f2c14e'; ctx.stroke();
        // front lip of the rim
        ctx.beginPath(); ctx.ellipse(256, 170, 150, 36, 0, 0, Math.PI); ctx.lineWidth = 16; ctx.strokeStyle = '#d06a36'; ctx.stroke(); ink(ctx, 6);
        shine(ctx, 150, 360, 14, 60, 0.3);
        // splash drops
        ctx.fillStyle = 'rgba(160,240,230,0.9)';
        [[150, 150, 6], [372, 140, 5], [330, 120, 4]].forEach(function (d) { ell(ctx, d[0], d[1], d[2], d[2] * 1.3); ctx.fill(); ink(ctx, 2.5); });
      }
    },
    /* World 3. A government specimen jar with green glowing liquid. */
    3: {
      name: 'a classified specimen jar', swim: [0.38, 0.38, 0.62, 0.66], fish: 0.32,
      back: function (ctx) {
        glow(ctx, 256, 380, 260, 'rgba(90,255,140,0.35)');
        A.rr(ctx, 128, 160, 256, 430, 30);
        ctx.fillStyle = 'rgba(200,255,220,0.12)'; ctx.fill();
        ctx.save(); A.rr(ctx, 128, 160, 256, 430, 30); ctx.clip();
        ctx.fillStyle = lin(ctx, 0, 200, 0, 600, [[0, 'rgba(120,255,150,0.5)'], [1, 'rgba(30,170,80,0.75)']]);
        ctx.fillRect(0, 205, CW, 420);
        ctx.restore();
      },
      front: function (ctx) {
        ctx.save(); A.rr(ctx, 128, 160, 256, 430, 30); ctx.clip();
        ctx.strokeStyle = 'rgba(220,255,230,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(128, 205); ctx.lineTo(384, 205); ctx.stroke();
        bubbles(ctx, [[180, 300, 6], [330, 260, 8], [300, 230, 4], [200, 420, 5]]);
        ctx.restore();
        A.rr(ctx, 128, 160, 256, 430, 30); ink(ctx, 6);
        shine(ctx, 160, 340, 10, 120, 0.4);
        shine(ctx, 362, 300, 5, 60, 0.3);
        // lid with bolts
        A.rr(ctx, 112, 104, 288, 66, 12); paint(ctx, lin(ctx, 0, 104, 0, 170, [[0, '#c9d1d8'], [0.5, '#8a96a2'], [1, '#56606b']]), 6);
        for (var b = 0; b < 5; b++) { ell(ctx, 146 + b * 55, 137, 9, 9); paint(ctx, '#e4e9ee', 3.5); }
        A.rr(ctx, 120, 560, 272, 42, 10); paint(ctx, lin(ctx, 0, 560, 0, 602, [[0, '#8a96a2'], [1, '#444c55']]), 6);
        // label
        ctx.save(); ctx.translate(256, 506); ctx.rotate(-0.05);
        A.rr(ctx, -96, -34, 192, 64, 6); paint(ctx, '#f4efd8', 4.5);
        ctx.fillStyle = '#b3261c'; ctx.fillRect(-96, -34, 192, 16);
        ctx.fillStyle = INK; ctx.font = '700 26px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('SPECIMEN 7', 0, 4);
        ctx.font = '700 13px Georgia, serif'; ctx.fillText('DO NOT OPEN', 0, 22);
        ctx.fillStyle = '#fff'; ctx.font = '700 11px Georgia, serif'; ctx.fillText('CLASSIFIED', 0, -26);
        ctx.restore();
      }
    },
    /* World 4. A cut-crystal goblet on a silver stem, lit by candles. */
    4: {
      name: 'a crystal goblet', swim: [0.36, 0.36, 0.64, 0.56], fish: 0.32,
      back: function (ctx) {
        glow(ctx, 256, 280, 220, 'rgba(255,190,120,0.25)');
        gobletBowl(ctx); ctx.fillStyle = 'rgba(220,225,255,0.16)'; ctx.fill();
        ctx.save(); gobletBowl(ctx); ctx.clip();
        ctx.fillStyle = lin(ctx, 0, 190, 0, 440, [[0, 'rgba(150,160,255,0.5)'], [1, 'rgba(70,40,140,0.75)']]);
        ctx.fillRect(0, 190, CW, 300);
        ctx.restore();
      },
      front: function (ctx) {
        ctx.save(); gobletBowl(ctx); ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ell(ctx, 256, 190, 144, 14); ctx.stroke();
        // facets
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
        for (var f = 0; f < 7; f++) { ctx.beginPath(); ctx.moveTo(120 + f * 45, 150); ctx.lineTo(176 + f * 26, 440); ctx.stroke(); }
        bubbles(ctx, [[320, 240, 6], [200, 400, 5]]);
        ctx.restore();
        gobletBowl(ctx); ink(ctx, 6);
        ell(ctx, 256, 132, 158, 22); ctx.lineWidth = 8; ctx.strokeStyle = '#d9dde6'; ctx.stroke(); ink(ctx, 4);
        shine(ctx, 150, 260, 12, 70, 0.45);
        // silver stem with a knot and a bat-wing foot
        var silver = lin(ctx, 200, 0, 312, 0, [[0, '#6b717c'], [0.45, '#eef1f6'], [1, '#5b616b']]);
        ctx.beginPath(); ctx.moveTo(236, 440); ctx.lineTo(276, 440); ctx.lineTo(266, 560); ctx.lineTo(246, 560); ctx.closePath(); paint(ctx, silver, 5);
        ell(ctx, 256, 492, 26, 16); paint(ctx, silver, 5);
        ctx.beginPath(); ctx.moveTo(256, 556);
        ctx.bezierCurveTo(200, 556, 150, 570, 120, 600); ctx.lineTo(160, 592); ctx.lineTo(190, 608); ctx.lineTo(222, 596); ctx.lineTo(256, 610);
        ctx.lineTo(290, 596); ctx.lineTo(322, 608); ctx.lineTo(352, 592); ctx.lineTo(392, 600);
        ctx.bezierCurveTo(362, 570, 312, 556, 256, 556); ctx.closePath(); paint(ctx, silver, 5);
        ell(ctx, 256, 512, 8, 8); paint(ctx, '#c0283c', 3);
      }
    },
    /* World 5. An old brass diving helmet, its porthole full of sea water. */
    5: {
      name: 'a brass diving helmet', swim: [0.45, 0.46, 0.55, 0.52], fish: 0.3,
      back: function (ctx) {
        // collar
        ctx.beginPath(); ctx.moveTo(96, 470); ctx.lineTo(416, 470); ctx.lineTo(456, 600); ctx.lineTo(56, 600); ctx.closePath();
        paint(ctx, lin(ctx, 56, 0, 456, 0, [[0, '#7a4a1c'], [0.45, '#e0a64a'], [1, '#6a3c14']]), 6);
        for (var b = 0; b < 6; b++) { ell(ctx, 100 + b * 62, 572, 9, 9); paint(ctx, '#f2d08a', 3.5); }
        // dome
        ell(ctx, 256, 300, 205, 200);
        var dome = ctx.createRadialGradient(190, 210, 20, 256, 300, 230);
        dome.addColorStop(0, '#ffe0a0'); dome.addColorStop(0.45, '#d4922e'); dome.addColorStop(1, '#6e3c12');
        paint(ctx, dome, 7);
        // side portholes (dark)
        [[86, 300], [426, 300]].forEach(function (p) { ell(ctx, p[0], p[1], 30, 40); paint(ctx, '#2a4a5a', 5); });
        // front porthole water
        ell(ctx, 256, 310, 118, 118);
        ctx.fillStyle = lin(ctx, 0, 200, 0, 430, [[0, 'rgba(110,220,240,0.95)'], [1, 'rgba(20,90,130,0.95)']]); ctx.fill();
        ctx.save(); ell(ctx, 256, 310, 118, 118); ctx.clip();
        ctx.strokeStyle = 'rgba(200,255,255,0.35)'; ctx.lineWidth = 6;
        for (var w = 0; w < 4; w++) { ctx.beginPath(); ctx.moveTo(130, 220 + w * 50); ctx.quadraticCurveTo(256, 200 + w * 50, 382, 230 + w * 50); ctx.stroke(); }
        ctx.restore();
      },
      front: function (ctx) {
        ell(ctx, 256, 310, 118, 118);
        ctx.lineWidth = 34; ctx.strokeStyle = lin(ctx, 140, 200, 370, 420, [[0, '#ffe2a0'], [0.5, '#c88a2c'], [1, '#7a4a1c']]); ctx.stroke();
        ell(ctx, 256, 310, 136, 136); ink(ctx, 6);
        ell(ctx, 256, 310, 101, 101); ink(ctx, 5);
        for (var b = 0; b < 8; b++) {
          var a = b * Math.PI / 4;
          ell(ctx, 256 + Math.cos(a) * 118, 310 + Math.sin(a) * 118, 8, 8); paint(ctx, '#f6dc9c', 3);
        }
        bubbles(ctx, [[300, 250, 6], [318, 226, 4]]);
        shine(ctx, 210, 254, 30, 12, 0.55);
        shine(ctx, 150, 170, 26, 12, 0.5);
        // top valve
        A.rr(ctx, 226, 86, 60, 30, 8); paint(ctx, '#c88a2c', 5);
      }
    },
    /* World 6. An iron lantern of the dead, glowing with Styx-blue ghost fire. */
    6: {
      name: 'a ghost-fire lantern', swim: [0.37, 0.46, 0.63, 0.74], fish: 0.32,
      back: function (ctx) {
        glow(ctx, 256, 380, 270, 'rgba(70,220,255,0.4)');
        ctx.fillStyle = 'rgba(160,240,255,0.14)'; ctx.fillRect(138, 196, 236, 346);
        ctx.fillStyle = lin(ctx, 0, 240, 0, 540, [[0, 'rgba(80,230,210,0.5)'], [1, 'rgba(10,120,140,0.8)']]);
        ctx.fillRect(138, 240, 236, 302);
        // ghost-fire wisps
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,255,240,0.35)';
        [[190, 520, 18], [320, 510, 14], [256, 530, 22]].forEach(function (w) {
          ctx.beginPath(); ctx.moveTo(w[0] - w[2], w[1]); ctx.quadraticCurveTo(w[0], w[1] - w[2] * 4, w[0] + w[2], w[1]); ctx.fill();
        });
        ctx.restore();
      },
      front: function (ctx) {
        ctx.strokeStyle = 'rgba(220,255,255,0.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(138, 240); ctx.lineTo(374, 240); ctx.stroke();
        bubbles(ctx, [[300, 300, 6], [210, 340, 4]]);
        var iron = '#2b2d36';
        // frame
        ctx.beginPath(); ctx.rect(138, 196, 236, 346); ink(ctx, 6);
        [[126, 196, 26, 346], [360, 196, 26, 346]].forEach(function (r) { A.rr(ctx, r[0], r[1], r[2], r[3], 6); paint(ctx, iron, 5); });
        // cap and ring
        ctx.beginPath(); ctx.moveTo(110, 200); ctx.lineTo(256, 120); ctx.lineTo(402, 200); ctx.closePath(); paint(ctx, iron, 6);
        ctx.beginPath(); ctx.arc(256, 96, 30, 0, Math.PI * 2); ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = '#4a4d5c'; ctx.stroke();
        // base
        A.rr(ctx, 104, 536, 304, 40, 8); paint(ctx, iron, 6);
        A.rr(ctx, 136, 572, 240, 34, 8); paint(ctx, '#3a3d4a', 6);
        // little skull on the base
        ell(ctx, 256, 556, 16, 14); paint(ctx, '#e6e2d2', 3);
        ell(ctx, 250, 554, 4, 4); ctx.fillStyle = INK; ctx.fill(); ell(ctx, 262, 554, 4, 4); ctx.fill();
        shine(ctx, 166, 330, 8, 80, 0.35);
      }
    },
    /* World 7. A floating orb of water, ringed with a golden laurel and resting on a cloud. */
    7: {
      name: 'a floating orb on a cloud', swim: [0.36, 0.38, 0.64, 0.56], fish: 0.34,
      back: function (ctx) {
        glow(ctx, 256, 300, 280, 'rgba(255,220,120,0.4)');
        ell(ctx, 256, 300, 172, 172);
        var orb = ctx.createRadialGradient(210, 240, 20, 256, 300, 180);
        orb.addColorStop(0, 'rgba(220,245,255,0.55)'); orb.addColorStop(0.7, 'rgba(110,190,255,0.55)'); orb.addColorStop(1, 'rgba(40,110,220,0.75)');
        ctx.fillStyle = orb; ctx.fill();
      },
      front: function (ctx) {
        ctx.save(); ell(ctx, 256, 300, 172, 172); ctx.clip();
        ctx.fillStyle = 'rgba(255,240,180,0.5)';
        [[180, 220, 3], [320, 200, 2.5], [350, 350, 3], [200, 380, 2]].forEach(function (s) { ell(ctx, s[0], s[1], s[2], s[2]); ctx.fill(); });
        bubbles(ctx, [[310, 250, 7], [330, 220, 4]]);
        ctx.restore();
        ell(ctx, 256, 300, 172, 172); ink(ctx, 6);
        shine(ctx, 186, 196, 46, 18, 0.55);
        // laurel ring
        ctx.beginPath(); ctx.ellipse(256, 340, 186, 46, 0, 0.05, Math.PI - 0.05); ctx.lineWidth = 9; ctx.strokeStyle = '#a8740a'; ctx.stroke();
        for (var i = 0; i < 14; i++) {
          var a = 0.15 + i * (Math.PI - 0.3) / 13, lx = 256 + Math.cos(a) * 186, ly = 340 + Math.sin(a) * 46;
          ell(ctx, lx, ly - 12, 9, 20, Math.cos(a) * 0.9); paint(ctx, lin(ctx, lx, ly - 30, lx, ly, [[0, '#fff1a6'], [1, '#d9a52a']]), 3);
        }
        // cloud
        ctx.beginPath();
        [[150, 540, 70], [236, 520, 84], [330, 530, 76], [400, 560, 52], [100, 570, 50], [256, 580, 80]].forEach(function (p) { ctx.moveTo(p[0] + p[2], p[1]); ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2); });
        ctx.fillStyle = lin(ctx, 0, 450, 0, 640, [[0, '#ffffff'], [1, '#c9d6f2']]); ctx.fill();
        ctx.save(); ctx.globalCompositeOperation = 'destination-over'; ink(ctx, 10); ctx.restore();
      }
    }
  };
  function bagPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(240, 136);
    ctx.bezierCurveTo(200, 190, 96, 300, 104, 430);
    ctx.bezierCurveTo(112, 560, 200, 610, 256, 610);
    ctx.bezierCurveTo(312, 610, 400, 560, 408, 430);
    ctx.bezierCurveTo(416, 300, 312, 190, 272, 136);
    ctx.closePath();
  }
  function vaseBody(ctx) {
    ctx.beginPath();
    ctx.moveTo(106, 170);
    ctx.ellipse(256, 170, 150, 36, 0, Math.PI, 0, true);
    ctx.bezierCurveTo(400, 200, 372, 236, 372, 250);
    ctx.bezierCurveTo(470, 320, 470, 500, 372, 568);
    ctx.lineTo(372, 600); ctx.lineTo(140, 600); ctx.lineTo(140, 568);
    ctx.bezierCurveTo(42, 500, 42, 320, 140, 250);
    ctx.bezierCurveTo(140, 236, 112, 200, 106, 170);
    ctx.closePath();
  }
  function gobletBowl(ctx) {
    ctx.beginPath();
    ctx.moveTo(98, 132);
    ctx.bezierCurveTo(92, 300, 150, 440, 256, 444);
    ctx.bezierCurveTo(362, 440, 420, 300, 414, 132);
    ctx.closePath();
  }

  A.DICKY_HOMES = HOMES;
  /* One layer of Dicky's home in a world: 'back' or 'front'. 512 x 640, the bottom edge sits on the table. */
  A.dickyHomeCanvas = function (worldId, layer) {
    var h = HOMES[worldId] || HOMES[1], c = canvas(CW, CH), ctx = c.getContext('2d');
    h[layer === 'front' ? 'front' : 'back'](ctx);
    return c;
  };
  /* The whole picture (both layers and the fish), for menus and the gallery. */
  A.dickyPortraitCanvas = function (worldId, mood) {
    var h = HOMES[worldId] || HOMES[1], c = canvas(CW, CH), ctx = c.getContext('2d');
    h.back(ctx);
    var fw = h.fish * CW, fh = fw * 0.75;
    var u = (h.swim[0] + h.swim[2]) / 2, v = (h.swim[1] + h.swim[3]) / 2;
    ctx.drawImage(A.fishCanvas(mood || 'happy'), u * CW - fw / 2, v * CH - fh / 2, fw, fh);
    h.front(ctx);
    return c;
  };
})(window);
