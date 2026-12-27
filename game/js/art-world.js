/* My Lucky Card — procedural world art: backdrops, dealer silhouettes, drinks and bottles. */
(function (root) {
  'use strict';
  var P = root.MLC.Poker, D = root.MLC.Data;
  var A = root.MLC.Art;
  var canvas = A.canvas, rr = A.rr, shade = A.shade;
  var SERIF = 'Georgia, "Times New Roman", serif';

  function vgrad(ctx, y0, y1, stops) {
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  function glow(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }
  function flame(ctx, x, y, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.bezierCurveTo(x + h * 0.15, y - h * 0.5, x + h * 0.42, y - h * 0.3, x + h * 0.26, y);
    ctx.bezierCurveTo(x + h * 0.1, y + h * 0.12, x - h * 0.1, y + h * 0.12, x - h * 0.26, y);
    ctx.bezierCurveTo(x - h * 0.42, y - h * 0.3, x - h * 0.12, y - h * 0.45, x, y - h);
    ctx.fill();
  }

  /* ---------------- backdrops (1600 x 640) ---------------- */
  var BW = 1600, BH = 640;
  var PAINT = {};

  function bottle(ctx, x, base, w, h, col, rng) {
    ctx.fillStyle = col;
    rr(ctx, x, base - h * 0.66, w, h * 0.66, 5); ctx.fill();
    ctx.fillRect(x + w * 0.34, base - h, w * 0.32, h * 0.36);
    ctx.fillStyle = 'rgba(255,240,210,0.38)'; ctx.fillRect(x + 3, base - h * 0.6, 3, h * 0.48);   // glass highlight
    ctx.fillStyle = 'rgba(240,225,190,' + (0.55 + rng() * 0.25) + ')'; ctx.fillRect(x + 2, base - h * 0.42, w - 4, h * 0.15);
  }

  PAINT.west = function (ctx, rng) {
    // plank wall with grain
    ctx.fillStyle = vgrad(ctx, 0, BH, [[0, '#1a0d06'], [0.45, '#3a1f0f'], [1, '#170b05']]);
    ctx.fillRect(0, 0, BW, BH);
    for (var x = 0; x < BW; x += 64) {
      ctx.fillStyle = 'rgba(' + (rng() < 0.5 ? '0,0,0' : '255,190,120') + ',' + (0.03 + rng() * 0.05) + ')'; ctx.fillRect(x, 0, 64, BH);
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
      for (var gl = 0; gl < 4; gl++) { var gx = x + 8 + rng() * 48; ctx.beginPath(); ctx.moveTo(gx, 0); ctx.bezierCurveTo(gx + 6, BH * 0.3, gx - 6, BH * 0.6, gx + 3, BH); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x, 0, 3, BH);
      ctx.fillStyle = 'rgba(255,200,140,0.06)'; ctx.fillRect(x + 3, 0, 2, BH);
    }
    // wainscot and chair rail
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, BH * 0.74, BW, BH * 0.26);
    ctx.fillStyle = '#2a140a'; ctx.fillRect(0, BH * 0.74 - 10, BW, 14);
    ctx.fillStyle = 'rgba(255,190,120,0.18)'; ctx.fillRect(0, BH * 0.74 - 10, BW, 2);
    // the back bar: carved frame, arched mirror, two shelves of bottles lit from behind
    var cx = BW / 2, bx = BW * 0.25, bw = BW * 0.5, top = 30, bot = BH * 0.74;
    ctx.fillStyle = '#140904';
    ctx.beginPath(); ctx.moveTo(bx - 30, bot); ctx.lineTo(bx - 30, top + 90); ctx.quadraticCurveTo(cx, top - 70, bx + bw + 30, top + 90); ctx.lineTo(bx + bw + 30, bot); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.moveTo(bx, bot); ctx.lineTo(bx, top + 100); ctx.quadraticCurveTo(cx, top - 40, bx + bw, top + 100); ctx.lineTo(bx + bw, bot); ctx.closePath();
    ctx.strokeStyle = '#c99a4a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.clip();
    ctx.fillStyle = vgrad(ctx, top, bot, [[0, '#120a07'], [0.55, '#3a2412'], [1, '#6a4320']]); ctx.fillRect(bx, top - 60, bw, bot);
    glow(ctx, cx, BH * 0.6, 520, 'rgba(255,170,80,0.55)');
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (var d = 0; d < 4; d++) { ctx.beginPath(); ctx.moveTo(bx + 60 + d * 220, top); ctx.lineTo(bx + 110 + d * 220, top); ctx.lineTo(bx - 120 + d * 220, bot); ctx.lineTo(bx - 170 + d * 220, bot); ctx.fill(); }
    var cols = ['rgba(150,70,20,0.9)', 'rgba(60,110,50,0.9)', 'rgba(120,20,30,0.9)', 'rgba(200,150,40,0.9)', 'rgba(40,70,110,0.9)', 'rgba(170,90,40,0.9)'];
    [BH * 0.6].forEach(function (sy) {
      for (var px = bx + 30; px < bx + bw - 40; px += 30 + rng() * 22) bottle(ctx, px, sy, 18 + rng() * 10, 62 + rng() * 54, rng.pick(cols), rng);
      var sg = ctx.createLinearGradient(0, sy, 0, sy + 14);
      sg.addColorStop(0, '#8a5a2a'); sg.addColorStop(1, '#2a140a');
      ctx.fillStyle = sg; ctx.fillRect(bx, sy, bw, 14);
      glow(ctx, cx, sy - 10, 360, 'rgba(255,190,110,0.35)');
    });
    ctx.restore();
    // brass oil lanterns
    [BW * 0.15, BW * 0.85].forEach(function (lx) {
      ctx.strokeStyle = '#120804'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 168); ctx.stroke();
      glow(ctx, lx, 210, 360, 'rgba(255,170,80,0.5)');
      var bg = ctx.createLinearGradient(lx - 26, 0, lx + 26, 0);
      bg.addColorStop(0, '#6e4512'); bg.addColorStop(0.45, '#f0c463'); bg.addColorStop(1, '#5a3509');
      ctx.fillStyle = bg; rr(ctx, lx - 24, 168, 48, 10, 4); ctx.fill(); rr(ctx, lx - 28, 240, 56, 12, 4); ctx.fill();
      var cg = ctx.createRadialGradient(lx, 212, 4, lx, 212, 30);
      cg.addColorStop(0, '#fff7d6'); cg.addColorStop(0.5, '#ffc66a'); cg.addColorStop(1, 'rgba(255,150,60,0.4)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(lx, 210, 20, 32, 0, 0, 7); ctx.fill();
      flame(ctx, lx, 222, 22, '#fffbe8');
    });
    // wanted posters, curling at the corners
    [[BW * 0.055, 300, -0.05], [BW * 0.945, 320, 0.06]].forEach(function (w) {
      ctx.save(); ctx.translate(w[0], w[1]); ctx.rotate(w[2]);
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(-58, -72, 124, 158);
      ctx.fillStyle = vgrad(ctx, -78, 80, [[0, '#d9c49a'], [1, '#a88a5c']]); ctx.fillRect(-62, -78, 124, 158);
      ctx.fillStyle = '#3a2010'; ctx.font = '700 22px ' + SERIF; ctx.textAlign = 'center'; ctx.fillText('WANTED', 0, -48);
      ctx.fillStyle = 'rgba(58,32,16,0.75)'; ctx.fillRect(-34, -34, 68, 62);
      ctx.font = '700 16px ' + SERIF; ctx.fillStyle = '#3a2010'; ctx.fillText('$500', 0, 54);
      ctx.restore();
    });
  };

  /* A layered fire: red skirt, orange body, white-hot core. */
  function fire(ctx, x, y, h) {
    glow(ctx, x, y - h * 0.5, h * 2.6, 'rgba(255,120,40,0.55)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [[1, 'rgba(214,52,18,0.9)'], [0.78, 'rgba(255,140,40,0.85)'], [0.5, 'rgba(255,214,120,0.9)'], [0.26, 'rgba(255,250,230,0.95)']].forEach(function (l) {
      flame(ctx, x, y, h * l[0], l[1]);
    });
    flame(ctx, x - h * 0.22, y + 2, h * 0.55, 'rgba(255,110,30,0.6)');
    flame(ctx, x + h * 0.2, y + 2, h * 0.62, 'rgba(255,110,30,0.6)');
    ctx.restore();
  }
  A.fire = fire;

  PAINT.aztec = function (ctx, rng) {
    // a burning sunset sky
    ctx.fillStyle = vgrad(ctx, 0, BH, [[0, '#0d0624'], [0.28, '#2c0f3e'], [0.5, '#6a1f4a'], [0.68, '#c5432e'], [0.82, '#f08a36'], [1, '#ffc35a']]);
    ctx.fillRect(0, 0, BW, BH);
    for (var i = 0; i < 160; i++) { ctx.fillStyle = 'rgba(255,240,230,' + (0.15 + rng() * 0.7) + ')'; ctx.fillRect(rng() * BW, rng() * BH * 0.4, 1.6, 1.6); }
    // long streaks of cloud lit from below
    for (var c = 0; c < 9; c++) {
      var cy = BH * (0.36 + rng() * 0.26), cw = 220 + rng() * 380, cx0 = rng() * BW;
      ctx.fillStyle = 'rgba(255,' + (90 + Math.floor(rng() * 80)) + ',80,' + (0.10 + rng() * 0.14) + ')';
      ctx.beginPath(); ctx.ellipse(cx0, cy, cw, 7 + rng() * 9, 0, 0, 7); ctx.fill();
    }
    var cx = BW / 2, base = BH;
    // the sun sinking behind the temple
    var sunY = BH * 0.56;
    glow(ctx, cx, sunY, 620, 'rgba(255,140,50,0.8)');
    glow(ctx, cx, sunY, 260, 'rgba(255,225,140,0.95)');
    var sg = ctx.createRadialGradient(cx, sunY - 20, 10, cx, sunY, 150);
    sg.addColorStop(0, '#fffbe6'); sg.addColorStop(0.6, '#ffd98a'); sg.addColorStop(1, '#ff9a40');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, sunY, 150, 0, 7); ctx.fill();
    // distant volcanoes in the haze, one smoking
    [[BW * 0.2, 250, 330, '#4a1a3c'], [BW * 0.82, 210, 300, '#56203f']].forEach(function (v, k) {
      ctx.fillStyle = v[3];
      ctx.beginPath(); ctx.moveTo(v[0] - v[2], BH * 0.86); ctx.quadraticCurveTo(v[0] - 60, BH * 0.86 - v[1] * 0.8, v[0] - 34, BH * 0.86 - v[1]);
      ctx.lineTo(v[0] + 34, BH * 0.86 - v[1]); ctx.quadraticCurveTo(v[0] + 60, BH * 0.86 - v[1] * 0.8, v[0] + v[2], BH * 0.86); ctx.fill();
      if (!k) for (var sm = 0; sm < 7; sm++) { ctx.fillStyle = 'rgba(120,70,100,' + (0.16 - sm * 0.018) + ')'; ctx.beginPath(); ctx.arc(v[0] + sm * 26, BH * 0.86 - v[1] - 30 - sm * 34, 30 + sm * 12, 0, 7); ctx.fill(); }
    });
    // jungle line at the horizon
    ctx.fillStyle = '#2a0f22';
    ctx.beginPath(); ctx.moveTo(0, BH);
    for (var jx = 0; jx <= BW; jx += 26) ctx.lineTo(jx, BH * 0.86 - 10 - rng() * 26);
    ctx.lineTo(BW, BH); ctx.fill();
    // the stepped temple: faces in shadow, every top edge caught by the sun
    var tiers = 5, th = 49, tw0 = 860;
    for (var t = 0; t < tiers; t++) {
      var w = tw0 - t * 128, y = base - (t + 1) * th;
      ctx.fillStyle = vgrad(ctx, y, y + th, [[0, shade('#3a1830', t * 0.03)], [1, '#1c0a18']]);
      ctx.fillRect(cx - w / 2, y, w, th);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;            // carved step-fret band
      for (var fx = cx - w / 2 + 14; fx < cx + w / 2 - 40; fx += 44) {
        ctx.beginPath(); ctx.moveTo(fx, y + th - 12); ctx.lineTo(fx, y + 16); ctx.lineTo(fx + 26, y + 16); ctx.lineTo(fx + 26, y + 28); ctx.lineTo(fx + 12, y + 28); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,170,90,0.75)'; ctx.fillRect(cx - w / 2, y, w, 3);
      ctx.fillStyle = 'rgba(255,140,70,0.35)'; ctx.fillRect(cx - w / 2, y, 4, th); ctx.fillRect(cx + w / 2 - 4, y, 4, th);
    }
    // the great stair, lit up the middle
    var top = base - tiers * th;
    ctx.fillStyle = vgrad(ctx, top, base, [[0, '#5a2236'], [1, '#2a0f1f']]);
    ctx.beginPath(); ctx.moveTo(cx - 96, base); ctx.lineTo(cx - 52, top); ctx.lineTo(cx + 52, top); ctx.lineTo(cx + 96, base); ctx.fill();
    for (var st = top + 8; st < base; st += 9) {
      var k2 = (st - top) / (base - top), hw = 52 + 44 * k2;
      ctx.fillStyle = 'rgba(255,190,120,' + (0.10 + 0.12 * (1 - k2)) + ')'; ctx.fillRect(cx - hw, st, hw * 2, 2);
    }
    ctx.fillStyle = '#16070f'; [-1, 1].forEach(function (sd) {
      ctx.beginPath(); ctx.moveTo(cx + sd * 96, base); ctx.lineTo(cx + sd * 52, top); ctx.lineTo(cx + sd * 64, top); ctx.lineTo(cx + sd * 112, base); ctx.fill();
    });
    // twin shrines on the summit, firelight in their doors
    [-1, 1].forEach(function (sd) {
      var sx = cx + sd * 92, sw = 120, sh = 74, sy = top - sh;
      ctx.fillStyle = vgrad(ctx, sy, top, [[0, '#2c1022'], [1, '#170812']]); ctx.fillRect(sx - sw / 2, sy, sw, sh);
      ctx.fillStyle = sd < 0 ? '#1e4e6a' : '#7a1a1e';                    // rain god blue, war god red
      ctx.fillRect(sx - sw / 2 - 6, sy - 26, sw + 12, 26);
      ctx.fillStyle = 'rgba(255,200,120,0.6)'; ctx.fillRect(sx - sw / 2 - 6, sy - 26, sw + 12, 3);
      for (var m = -2; m <= 2; m++) { ctx.fillStyle = '#170812'; ctx.fillRect(sx + m * 24 - 7, sy - 44, 14, 18); }
      var dg = ctx.createLinearGradient(0, sy + 20, 0, top);
      dg.addColorStop(0, '#ffb04a'); dg.addColorStop(1, '#a8301a');
      ctx.fillStyle = dg; ctx.fillRect(sx - 18, sy + 22, 36, sh - 22);
      glow(ctx, sx, top - 20, 120, 'rgba(255,150,60,0.7)');
      fire(ctx, sx + sd * 74, top - 2, 34);
    });
    // carved stone pillars with jade and gold, braziers on top
    [BW * 0.075, BW * 0.925].forEach(function (px) {
      var pg = ctx.createLinearGradient(px - 64, 0, px + 64, 0);
      pg.addColorStop(0, '#120710'); pg.addColorStop(0.35, '#3c1d2a'); pg.addColorStop(0.6, '#2a1220'); pg.addColorStop(1, '#0c0409');
      ctx.fillStyle = pg; ctx.fillRect(px - 62, 170, 124, BH);
      for (var r = 0; r < 6; r++) {
        var ry = 210 + r * 82;
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4; ctx.strokeRect(px - 42, ry, 84, 60);
        ctx.strokeStyle = 'rgba(255,170,100,0.18)'; ctx.lineWidth = 2; ctx.strokeRect(px - 40, ry + 2, 80, 56);
        var jg = ctx.createRadialGradient(px - 4, ry + 26, 2, px, ry + 30, 16);
        jg.addColorStop(0, '#9ff2c8'); jg.addColorStop(0.5, '#1f9a6c'); jg.addColorStop(1, '#0a3a2a');
        ctx.fillStyle = jg; ctx.beginPath(); ctx.arc(px, ry + 30, 14, 0, 7); ctx.fill();
        ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      var gg = ctx.createLinearGradient(0, 148, 0, 182);
      gg.addColorStop(0, '#ffe39a'); gg.addColorStop(0.5, '#c8902b'); gg.addColorStop(1, '#6e4512');
      ctx.fillStyle = gg; ctx.fillRect(px - 80, 150, 160, 24);
      ctx.fillStyle = '#1a0a12'; ctx.beginPath(); ctx.moveTo(px - 70, 150); ctx.lineTo(px + 70, 150); ctx.lineTo(px + 52, 128); ctx.lineTo(px - 52, 128); ctx.fill();
      fire(ctx, px, 132, 92);
    });
    // warm haze where the land meets the sky
    ctx.fillStyle = vgrad(ctx, BH * 0.7, BH, [[0, 'rgba(255,140,60,0)'], [1, 'rgba(255,140,60,0.22)']]);
    ctx.fillRect(0, BH * 0.7, BW, BH * 0.3);
  };

  PAINT.area51 = function (ctx, rng) {
    ctx.fillStyle = vgrad(ctx, 0, BH, [[0, '#051314'], [0.5, '#0e2e2c'], [1, '#040d0d']]);
    ctx.fillRect(0, 0, BW, BH);
    ctx.strokeStyle = 'rgba(109,255,138,0.08)'; ctx.lineWidth = 10;
    for (var i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(BW / 2, BH * 1.05, 380 + i * 170, 300 + i * 110, 0, Math.PI, 0); ctx.stroke(); }
    var cx = BW / 2, cy = BH * 0.52;
    var cone = ctx.createLinearGradient(0, cy, 0, BH);
    cone.addColorStop(0, 'rgba(109,255,138,0.20)'); cone.addColorStop(1, 'rgba(109,255,138,0)');
    ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(cx - 90, cy); ctx.lineTo(cx + 90, cy); ctx.lineTo(cx + 330, BH); ctx.lineTo(cx - 330, BH); ctx.fill();
    ctx.fillStyle = '#26403f'; ctx.beginPath(); ctx.ellipse(cx, cy - 26, 130, 84, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(160,255,200,0.16)'; ctx.beginPath(); ctx.ellipse(cx - 30, cy - 62, 54, 26, -0.3, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#182b2b'; ctx.beginPath(); ctx.ellipse(cx, cy, 340, 50, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3f6563'; ctx.beginPath(); ctx.ellipse(cx, cy - 8, 340, 40, 0, Math.PI, 0); ctx.fill();
    for (var l = -3; l <= 3; l++) {
      ctx.fillStyle = '#b6ffd0'; ctx.beginPath(); ctx.arc(cx + l * 92, cy + 18 - Math.abs(l) * 5, 9, 0, 7); ctx.fill();
      glow(ctx, cx + l * 92, cy + 18 - Math.abs(l) * 5, 60, 'rgba(90,255,130,0.7)');
    }
    [BH * 0.1, BH * 0.84].forEach(function (y) {
      ctx.save(); ctx.shadowColor = '#6dff8a'; ctx.shadowBlur = 26; ctx.fillStyle = '#9dffb4'; ctx.fillRect(BW * 0.05, y, BW * 0.9, 5); ctx.restore();
    });
    [0, 1].forEach(function (side) {
      var px = side ? BW - 250 : 40;
      ctx.fillStyle = '#0a1a1a'; rr(ctx, px, 130, 210, 330, 8); ctx.fill();
      ctx.strokeStyle = '#1f3b3a'; ctx.lineWidth = 3; ctx.stroke();
      for (var r = 0; r < 9; r++) for (var c = 0; c < 6; c++) {
        var col = rng() < 0.6 ? '#3dff7a' : (rng() < 0.5 ? '#ffb347' : '#ff4f4f');
        ctx.fillStyle = rng() < 0.7 ? col : '#102322';
        ctx.fillRect(px + 20 + c * 30, 152 + r * 33, 18, 12);
      }
    });
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.font = '700 56px "Courier New", monospace'; ctx.textAlign = 'left';
    ctx.fillText('AREA 51', 300, 86);
    ctx.font = '700 20px "Courier New", monospace'; ctx.fillText('AUTHORIZED PERSONNEL ONLY', 302, 114);
    ctx.save(); ctx.beginPath(); ctx.rect(0, BH * 0.9, BW, BH * 0.1); ctx.clip();
    for (var hx = -80; hx < BW + 80; hx += 80) {
      ctx.fillStyle = 'rgba(210,170,30,0.5)';
      ctx.beginPath(); ctx.moveTo(hx, BH); ctx.lineTo(hx + 40, BH); ctx.lineTo(hx + 104, BH * 0.9); ctx.lineTo(hx + 64, BH * 0.9); ctx.fill();
    }
    ctx.restore();
  };

  PAINT.castle = function (ctx, rng) {
    ctx.fillStyle = vgrad(ctx, 0, BH, [[0, '#191624'], [1, '#0a090f']]);
    ctx.fillRect(0, 0, BW, BH);
    ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 2;
    for (var row = 0; row < 11; row++) for (var col = -1; col < 14; col++) ctx.strokeRect(col * 124 + (row % 2) * 62, row * 60, 124, 60);
    [[BW * 0.26, 150, 0], [BW * 0.5, 200, 1], [BW * 0.74, 150, 2]].forEach(function (w) {
      var x = w[0], ww = w[1], top = 60, h = 430;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x - ww / 2, top + h); ctx.lineTo(x - ww / 2, top + ww * 0.7);
      ctx.quadraticCurveTo(x - ww / 2, top + ww * 0.1, x, top);
      ctx.quadraticCurveTo(x + ww / 2, top + ww * 0.1, x + ww / 2, top + ww * 0.7);
      ctx.lineTo(x + ww / 2, top + h); ctx.closePath();
      ctx.fillStyle = '#07060b'; ctx.lineWidth = 16; ctx.strokeStyle = '#07060b'; ctx.stroke();
      ctx.clip();
      ctx.fillStyle = vgrad(ctx, top, top + h, [[0, '#20153f'], [0.55, '#553066'], [1, '#1a1230']]);
      ctx.fillRect(x - ww, top, ww * 2, h);
      if (w[2] === 1) {
        glow(ctx, x + 10, top + 150, 190, 'rgba(240,235,200,0.55)');
        ctx.fillStyle = '#f4f0d8'; ctx.beginPath(); ctx.arc(x + 10, top + 150, 48, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(180,170,140,0.5)'; ctx.beginPath(); ctx.arc(x - 4, top + 138, 10, 0, 7); ctx.arc(x + 26, top + 166, 7, 0, 7); ctx.fill();
      } else if (w[2] === 0) {
        ctx.strokeStyle = '#d5dcff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x - 20, top + 60); ctx.lineTo(x + 6, top + 150); ctx.lineTo(x - 14, top + 170); ctx.lineTo(x + 22, top + 290); ctx.stroke();
      }
      for (var c = 0; c < 5; c++) { ctx.fillStyle = 'rgba(10,8,18,0.5)'; ctx.beginPath(); ctx.ellipse(x - ww / 2 + rng() * ww, top + 240 + rng() * 150, 70 + rng() * 40, 18 + rng() * 10, 0, 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#07060b'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + h); ctx.moveTo(x - ww / 2, top + h * 0.45); ctx.lineTo(x + ww / 2, top + h * 0.45); ctx.stroke();
      ctx.restore();
    });
    [BW * 0.38, BW * 0.62].forEach(function (px) {
      ctx.fillStyle = '#6b5320'; rr(ctx, px - 46, 190, 92, 124, 6); ctx.fill();
      ctx.fillStyle = '#0c0a10'; ctx.beginPath(); ctx.ellipse(px, 252, 34, 50, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff3b4f'; ctx.beginPath(); ctx.arc(px - 11, 240, 3.2, 0, 7); ctx.arc(px + 11, 240, 3.2, 0, 7); ctx.fill();
      glow(ctx, px, 240, 30, 'rgba(255,40,60,0.5)');
    });
    [BW * 0.1, BW * 0.9].forEach(function (px) {
      ctx.strokeStyle = '#2a2330'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, BH); ctx.lineTo(px, 250); ctx.moveTo(px - 70, 230); ctx.quadraticCurveTo(px - 70, 290, px, 300); ctx.quadraticCurveTo(px + 70, 290, px + 70, 230); ctx.stroke();
      [-70, 0, 70].forEach(function (dx) {
        var fy = dx ? 222 : 242;
        ctx.fillStyle = '#e9e2d0'; ctx.fillRect(px + dx - 6, fy - 44, 12, 50);
        glow(ctx, px + dx, fy - 62, 150, 'rgba(255,170,90,0.6)');
        flame(ctx, px + dx, fy - 44, 34, '#ffb060'); flame(ctx, px + dx, fy - 44, 20, '#fff2c0');
      });
    });
    [0, 1].forEach(function (side) {
      ctx.fillStyle = vgrad(ctx, 0, BH, [[0, '#5a0f20'], [1, '#22060d']]);
      ctx.beginPath();
      if (side) { ctx.moveTo(BW, 0); ctx.lineTo(BW - 90, 0); ctx.quadraticCurveTo(BW - 30, 300, BW - 110, BH); ctx.lineTo(BW, BH); }
      else { ctx.moveTo(0, 0); ctx.lineTo(90, 0); ctx.quadraticCurveTo(30, 300, 110, BH); ctx.lineTo(0, BH); }
      ctx.fill();
    });
  };

  PAINT.atlantis = function (ctx, rng) {
    ctx.fillStyle = vgrad(ctx, 0, BH, [[0, '#031d2c'], [0.55, '#0a4c60'], [1, '#0d6f76']]);
    ctx.fillRect(0, 0, BW, BH);
    ctx.fillStyle = 'rgba(8,50,68,0.9)';
    for (var i = 0; i < 9; i++) {
      var x = 190 + i * 150 + rng() * 40, h = 150 + rng() * 170;
      ctx.fillRect(x, BH - h, 34, h); ctx.fillRect(x - 10, BH - h - 12, 54, 14);
      if (i % 3 === 0) { ctx.beginPath(); ctx.moveTo(x - 20, BH - h - 12); ctx.lineTo(x + 100, BH - h - 70); ctx.lineTo(x + 220, BH - h - 12); ctx.fill(); }
    }
    ctx.strokeStyle = 'rgba(160,240,255,0.11)'; ctx.lineWidth = 5;
    for (var r = -5; r <= 5; r++) { ctx.beginPath(); ctx.moveTo(BW / 2, -40); ctx.quadraticCurveTo(BW / 2 + r * 150, BH * 0.4, BW / 2 + r * 190, BH + 40); ctx.stroke(); }
    for (var a = 1; a <= 3; a++) { ctx.beginPath(); ctx.ellipse(BW / 2, -40, a * 290, a * 190, 0, 0, Math.PI); ctx.stroke(); }
    [BW * 0.07, BW * 0.93].forEach(function (px) {
      var g = ctx.createLinearGradient(px - 70, 0, px + 70, 0);
      g.addColorStop(0, '#7a3a30'); g.addColorStop(0.45, '#d98670'); g.addColorStop(1, '#6e3527');
      ctx.fillStyle = g; ctx.fillRect(px - 62, 60, 124, BH);
      ctx.fillStyle = '#e9a58f'; rr(ctx, px - 84, 34, 168, 40, 12); ctx.fill();
      for (var b = 0; b < 60; b++) { ctx.fillStyle = 'rgba(255,220,200,' + (0.1 + rng() * 0.25) + ')'; ctx.beginPath(); ctx.arc(px - 56 + rng() * 112, 80 + rng() * (BH - 80), 3 + rng() * 9, 0, 7); ctx.fill(); }
    });
    for (var j = 0; j < 6; j++) {
      var jx = 250 + rng() * 1100, jy = 90 + rng() * 300, js = 26 + rng() * 30, col = rng() < 0.5 ? '120,235,255' : '255,150,220';
      glow(ctx, jx, jy, js * 3.4, 'rgba(' + col + ',0.5)');
      ctx.fillStyle = 'rgba(' + col + ',0.75)'; ctx.beginPath(); ctx.ellipse(jx, jy, js, js * 0.8, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(' + col + ',0.55)'; ctx.lineWidth = 2.5;
      for (var tn = -2; tn <= 2; tn++) { ctx.beginPath(); ctx.moveTo(jx + tn * js * 0.35, jy); ctx.bezierCurveTo(jx + tn * js * 0.35 + 8, jy + js, jx + tn * js * 0.35 - 8, jy + js * 1.6, jx + tn * js * 0.4, jy + js * 2.3); ctx.stroke(); }
    }
    ctx.lineCap = 'round';
    for (var s = 0; s < 40; s++) {
      var sx = rng() * BW, sh = 60 + rng() * 150;
      ctx.strokeStyle = 'rgba(31,' + (110 + Math.floor(rng() * 60)) + ',90,0.8)'; ctx.lineWidth = 6 + rng() * 6;
      ctx.beginPath(); ctx.moveTo(sx, BH); ctx.bezierCurveTo(sx - 26, BH - sh * 0.4, sx + 26, BH - sh * 0.7, sx - 8, BH - sh); ctx.stroke();
    }
  };

  PAINT.underworld = function (ctx, rng) {
    ctx.fillStyle = vgrad(ctx, 0, BH, [[0, '#040309'], [0.5, '#171130'], [1, '#070611']]);
    ctx.fillRect(0, 0, BW, BH);
    ctx.fillStyle = '#120e24';
    ctx.beginPath(); ctx.moveTo(0, BH * 0.62);
    for (var x = 0; x <= BW; x += 80) ctx.lineTo(x, BH * 0.62 - 40 - rng() * 150);
    ctx.lineTo(BW, BH * 0.62); ctx.fill();
    ctx.fillStyle = '#0a0814';
    for (var sx = 0; sx < BW; sx += 40 + rng() * 60) { var sh = 50 + rng() * 170, sw = 22 + rng() * 34; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + sw, 0); ctx.lineTo(sx + sw / 2, sh); ctx.fill(); }
    ctx.fillStyle = vgrad(ctx, BH * 0.6, BH * 0.84, [[0, '#19a3b0'], [0.4, '#0d6474'], [1, '#062635']]);
    ctx.fillRect(0, BH * 0.6, BW, BH * 0.24);
    glow(ctx, BW / 2, BH * 0.62, 620, 'rgba(60,220,230,0.22)');
    ctx.strokeStyle = 'rgba(190,255,255,0.28)'; ctx.lineWidth = 2;
    for (var rp = 0; rp < 46; rp++) { var rx = rng() * BW, ry = BH * 0.62 + rng() * BH * 0.2, rl = 30 + rng() * 90; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + rl, ry); ctx.stroke(); }
    var fx = BW * 0.62, fy = BH * 0.66;
    ctx.fillStyle = '#05040a';
    ctx.beginPath(); ctx.moveTo(fx - 150, fy - 14); ctx.quadraticCurveTo(fx, fy + 52, fx + 170, fy - 30); ctx.quadraticCurveTo(fx + 20, fy + 14, fx - 150, fy - 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(fx - 30, fy + 6); ctx.lineTo(fx - 14, fy - 92); ctx.quadraticCurveTo(fx, fy - 116, fx + 14, fy - 92); ctx.lineTo(fx + 30, fy + 6); ctx.fill();
    ctx.strokeStyle = '#05040a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(fx + 44, fy - 120); ctx.lineTo(fx + 76, fy + 60); ctx.stroke();
    glow(ctx, fx + 140, fy - 62, 110, 'rgba(160,255,240,0.8)');
    ctx.fillStyle = '#d8fff6'; ctx.beginPath(); ctx.arc(fx + 140, fy - 62, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#08070f'; ctx.fillRect(0, BH * 0.84, BW, BH * 0.16);
    [BW * 0.1, BW * 0.9].forEach(function (px) {
      ctx.strokeStyle = '#1b1830'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px - 46, BH); ctx.lineTo(px, 330); ctx.lineTo(px + 46, BH); ctx.stroke();
      ctx.fillStyle = '#1b1830'; ctx.beginPath(); ctx.ellipse(px, 322, 78, 26, 0, 0, Math.PI); ctx.fill(); ctx.fillRect(px - 78, 310, 156, 14);
      glow(ctx, px, 250, 300, 'rgba(70,200,255,0.6)');
      flame(ctx, px - 26, 312, 96, '#2fb6ff'); flame(ctx, px + 24, 312, 122, '#54d6ff'); flame(ctx, px, 312, 78, '#d6f6ff');
    });
    for (var w = 0; w < 14; w++) glow(ctx, rng() * BW, 120 + rng() * 260, 20 + rng() * 26, 'rgba(120,220,255,0.35)');
  };

  PAINT.olympus = function (ctx, rng) {
    ctx.fillStyle = vgrad(ctx, 0, BH, [[0, '#090f3c'], [0.5, '#2c429c'], [0.82, '#f0c488'], [1, '#fff3cf']]);
    ctx.fillRect(0, 0, BW, BH);
    var pts = [];
    for (var i = 0; i < 170; i++) {
      var sx = rng() * BW, sy = rng() * BH * 0.5;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + rng() * 0.75) + ')'; ctx.fillRect(sx, sy, 1.8, 1.8);
      if (i % 9 === 0) pts.push([sx, sy]);
    }
    ctx.strokeStyle = 'rgba(255,240,190,0.28)'; ctx.lineWidth = 1.2;
    for (var p = 0; p + 2 < pts.length; p += 3) { ctx.beginPath(); ctx.moveTo(pts[p][0], pts[p][1]); ctx.lineTo(pts[p + 1][0], pts[p + 1][1]); ctx.lineTo(pts[p + 2][0], pts[p + 2][1]); ctx.stroke(); }
    pts.forEach(function (q) { ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(q[0], q[1], 2.6, 0, 7); ctx.fill(); });
    glow(ctx, BW / 2, BH * 0.84, 560, 'rgba(255,240,190,0.85)');
    var tx = BW / 2, ty = BH * 0.5;
    ctx.fillStyle = 'rgba(244,236,214,0.85)';
    ctx.beginPath(); ctx.moveTo(tx - 250, ty); ctx.lineTo(tx, ty - 96); ctx.lineTo(tx + 250, ty); ctx.fill();
    ctx.fillRect(tx - 250, ty, 500, 18);
    for (var c = 0; c < 7; c++) ctx.fillRect(tx - 228 + c * 72, ty + 18, 26, 190);
    ctx.fillRect(tx - 260, ty + 206, 520, 16);
    [BW * 0.07, BW * 0.93].forEach(function (px) {
      var g = ctx.createLinearGradient(px - 70, 0, px + 70, 0);
      g.addColorStop(0, '#c9c0a8'); g.addColorStop(0.4, '#fffaf0'); g.addColorStop(1, '#b9b098');
      ctx.fillStyle = g; ctx.fillRect(px - 62, 70, 124, BH);
      ctx.strokeStyle = 'rgba(120,110,90,0.35)'; ctx.lineWidth = 3;
      for (var f = -2; f <= 2; f++) { ctx.beginPath(); ctx.moveTo(px + f * 22, 80); ctx.lineTo(px + f * 22, BH); ctx.stroke(); }
      ctx.fillStyle = '#d9b24a'; rr(ctx, px - 90, 26, 180, 30, 8); ctx.fill(); rr(ctx, px - 76, 52, 152, 24, 6); ctx.fill();
      ctx.beginPath(); ctx.arc(px - 78, 44, 20, 0, 7); ctx.arc(px + 78, 44, 20, 0, 7); ctx.fill();
    });
    for (var k = 0; k < 46; k++) {
      var cx = rng() * BW, cy = BH * (0.74 + rng() * 0.3), cr = 70 + rng() * 120;
      ctx.fillStyle = 'rgba(255,252,244,' + (0.18 + rng() * 0.3) + ')';
      ctx.beginPath(); ctx.ellipse(cx, cy, cr, cr * 0.42, 0, 0, 7); ctx.fill();
    }
  };

  A.backdropCanvas = function (key) {
    var c = canvas(BW, BH), ctx = c.getContext('2d');
    var seeds = { west: 11, aztec: 22, area51: 33, castle: 44, atlantis: 55, underworld: 66, olympus: 77 };
    (PAINT[key] || PAINT.west)(ctx, P.makeRng(seeds[key] || 1));
    return c;
  };
  /* Shader settings that animate each backdrop. */
  A.BACKDROP_FX = {
    west: { fog: '#c08a50', fogAmt: 0.22, flicker: 1.0, caustic: 0, scan: 0, rays: 0.5, floor: '#0b0503' },
    aztec: { fog: '#ff9a50', fogAmt: 0.18, flicker: 1.0, caustic: 0, scan: 0, rays: 0.7, floor: '#0c0504' },
    area51: { fog: '#3dff7a', fogAmt: 0.10, flicker: 0.35, caustic: 0, scan: 1.0, rays: 0, floor: '#020808' },
    castle: { fog: '#8a7ac0', fogAmt: 0.20, flicker: 1.2, caustic: 0, scan: 0, rays: 0, floor: '#050408' },
    atlantis: { fog: '#5fe3d0', fogAmt: 0.22, flicker: 0, caustic: 1.0, scan: 0, rays: 1.0, floor: '#021016' },
    underworld: { fog: '#54d6ff', fogAmt: 0.24, flicker: 0.9, caustic: 0.35, scan: 0, rays: 0, floor: '#030308' },
    olympus: { fog: '#fff1c2', fogAmt: 0.20, flicker: 0, caustic: 0, scan: 0, rays: 1.0, floor: '#0a0f2a' }
  };

  /* ---------------- dealer silhouettes (512 x 512) ---------------- */
  function bust(ctx, o) {
    var cx = 256;
    ctx.beginPath();
    ctx.moveTo(cx - o.sw, 530);
    ctx.bezierCurveTo(cx - o.sw, o.sy + 30, cx - o.sw * 0.55, o.sy, cx - o.nw, o.sy - 14);
    ctx.lineTo(cx - o.nw, o.hy + o.hry * 0.6);
    ctx.lineTo(cx + o.nw, o.hy + o.hry * 0.6);
    ctx.lineTo(cx + o.nw, o.sy - 14);
    ctx.bezierCurveTo(cx + o.sw * 0.55, o.sy, cx + o.sw, o.sy + 30, cx + o.sw, 530);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, o.hy, o.hrx, o.hry, 0, 0, 7); ctx.fill();
  }
  var DEALER_KIND = {
    sheriff: 'sheriff', priest: 'priest', visitor: 'alien', dracula: 'dracula', kraken: 'kraken', hades: 'hades',
    hermes: 'hermes', dionysus: 'dionysus', aphrodite: 'aphrodite', ares: 'ares', apollo: 'apollo', athena: 'athena', zeus: 'zeus'
  };
  var WORLD_KIND = [null, 'cowboy', 'feather', 'alien', 'tophat', 'fins', 'hood', 'laurel'];
  A.dealerKind = function (info) { return DEALER_KIND[info.gim] || WORLD_KIND[info.worldId]; };

  A.dealerCanvas = function (kind, pal, boss) {
    var c = canvas(512, 512), ctx = c.getContext('2d'), cx = 256;
    var dark = '#0b0809', acc = pal.accent, eye = boss ? '#ff5a3c' : pal.glow;
    var o = { sw: 196, sy: 366, nw: 36, hy: 226, hrx: 72, hry: 90 };
    if (kind === 'alien') { o = { sw: 120, sy: 400, nw: 18, hy: 220, hrx: 104, hry: 118 }; eye = '#7dffa0'; }
    if (kind === 'kraken') { o = { sw: 230, sy: 380, nw: 110, hy: 210, hrx: 128, hry: 150 }; eye = '#ffd84a'; }
    if (kind === 'zeus') o = { sw: 236, sy: 372, nw: 44, hy: 220, hrx: 80, hry: 98 };
    if (kind === 'dracula') eye = '#ff2f45';
    if (kind === 'hades') eye = '#54d6ff';
    if (kind === 'apollo' || kind === 'zeus' || kind === 'athena' || kind === 'hermes') eye = '#fff3b0';
    if (kind === 'aphrodite') eye = '#ff9ccc';
    if (kind === 'dionysus') eye = '#d58cff';
    glow(ctx, cx, 250, 250, boss ? 'rgba(255,90,60,0.20)' : 'rgba(255,255,255,0.08)');
    ctx.fillStyle = dark; ctx.strokeStyle = dark; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var i, a;
    // things behind the head
    if (kind === 'apollo') {
      ctx.fillStyle = 'rgba(255,220,120,0.9)';
      for (i = 0; i < 18; i++) { a = -Math.PI + i * Math.PI / 17; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - 0.05) * 96, o.hy + Math.sin(a - 0.05) * 96); ctx.lineTo(cx + Math.cos(a) * (i % 2 ? 150 : 190), o.hy + Math.sin(a) * (i % 2 ? 150 : 190)); ctx.lineTo(cx + Math.cos(a + 0.05) * 96, o.hy + Math.sin(a + 0.05) * 96); ctx.fill(); }
      ctx.fillStyle = dark;
    }
    if (kind === 'dracula') {
      ctx.beginPath(); ctx.moveTo(cx - 210, 530); ctx.lineTo(cx - 150, 150); ctx.lineTo(cx - 40, 330); ctx.lineTo(cx + 40, 330); ctx.lineTo(cx + 150, 150); ctx.lineTo(cx + 210, 530); ctx.fill();
      ctx.fillStyle = '#5a0f1d'; ctx.beginPath(); ctx.moveTo(cx - 140, 200); ctx.lineTo(cx - 50, 334); ctx.lineTo(cx - 150, 420); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 140, 200); ctx.lineTo(cx + 50, 334); ctx.lineTo(cx + 150, 420); ctx.fill();
      ctx.fillStyle = dark;
    }
    if (kind === 'kraken') {
      ctx.lineWidth = 40;
      [-1, 1].forEach(function (sd) {
        for (var t = 0; t < 3; t++) {
          ctx.lineWidth = 40 - t * 8;
          ctx.beginPath(); ctx.moveTo(cx + sd * (120 + t * 30), 520);
          ctx.bezierCurveTo(cx + sd * (250 + t * 20), 400 - t * 40, cx + sd * (150 + t * 50), 230 - t * 50, cx + sd * (236 + t * 8), 120 - t * 26);
          ctx.stroke();
        }
      });
    }
    if (kind === 'feather' || kind === 'priest') {
      var n = kind === 'priest' ? 13 : 9, len = kind === 'priest' ? 210 : 160;
      for (i = 0; i < n; i++) {
        a = -Math.PI / 2 + (i - (n - 1) / 2) * (kind === 'priest' ? 0.2 : 0.24);
        ctx.fillStyle = i % 2 ? shade(acc, -0.25) : acc;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - 0.09) * 70, o.hy - 20 + Math.sin(a - 0.09) * 70);
        ctx.quadraticCurveTo(cx + Math.cos(a) * len, o.hy - 20 + Math.sin(a) * len, cx + Math.cos(a + 0.09) * 70, o.hy - 20 + Math.sin(a + 0.09) * 70);
        ctx.fill();
      }
      ctx.fillStyle = dark;
    }
    if (kind === 'hermes') {
      ctx.fillStyle = '#e9dfc4';
      [-1, 1].forEach(function (sd) { for (var f = 0; f < 4; f++) { ctx.beginPath(); ctx.moveTo(cx + sd * 60, o.hy - 60 + f * 10); ctx.quadraticCurveTo(cx + sd * (150 - f * 8), o.hy - 150 + f * 26, cx + sd * (176 - f * 22), o.hy - 96 + f * 22); ctx.quadraticCurveTo(cx + sd * 110, o.hy - 70 + f * 16, cx + sd * 60, o.hy - 44 + f * 10); ctx.fill(); } });
      ctx.fillStyle = dark;
    }
    if (kind === 'aphrodite') {
      ctx.beginPath(); ctx.moveTo(cx - 84, o.hy - 50);
      ctx.bezierCurveTo(cx - 150, o.hy + 60, cx - 96, o.hy + 170, cx - 170, 530); ctx.lineTo(cx + 170, 530);
      ctx.bezierCurveTo(cx + 96, o.hy + 170, cx + 150, o.hy + 60, cx + 84, o.hy - 50); ctx.fill();
    }
    if (kind === 'hood' || kind === 'hades') {
      ctx.beginPath(); ctx.moveTo(cx, o.hy - 150);
      ctx.bezierCurveTo(cx - 130, o.hy - 120, cx - 120, o.hy + 80, cx - 210, 530); ctx.lineTo(cx + 210, 530);
      ctx.bezierCurveTo(cx + 120, o.hy + 80, cx + 130, o.hy - 120, cx, o.hy - 150); ctx.fill();
    }
    bust(ctx, o);
    // headgear
    if (kind === 'cowboy' || kind === 'sheriff') {
      ctx.beginPath(); ctx.ellipse(cx, o.hy - 62, 168, 26, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 78, o.hy - 62); ctx.quadraticCurveTo(cx - 70, o.hy - 176, cx - 14, o.hy - 150); ctx.quadraticCurveTo(cx, o.hy - 132, cx + 14, o.hy - 150); ctx.quadraticCurveTo(cx + 70, o.hy - 176, cx + 78, o.hy - 62); ctx.fill();
      ctx.fillStyle = acc; ctx.fillRect(cx - 76, o.hy - 86, 152, 10);
      if (kind === 'sheriff') { ctx.fillStyle = '#e9b44c'; A.EMBLEMS[1](ctx, cx + 86, 430, 34); glow(ctx, cx + 86, 430, 70, 'rgba(255,200,90,0.5)'); }
    } else if (kind === 'cap') {
      ctx.beginPath(); ctx.ellipse(cx, o.hy - 70, 82, 44, 0, Math.PI, 0); ctx.fill();
      ctx.fillRect(cx - 82, o.hy - 72, 164, 16);
      ctx.beginPath(); ctx.ellipse(cx, o.hy - 54, 96, 14, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(cx, o.hy - 88, 9, 0, 7); ctx.fill();
    } else if (kind === 'tophat') {
      ctx.fillRect(cx - 62, o.hy - 196, 124, 134);
      ctx.beginPath(); ctx.ellipse(cx, o.hy - 62, 112, 16, 0, 0, 7); ctx.fill();
      ctx.fillStyle = acc; ctx.fillRect(cx - 62, o.hy - 92, 124, 14);
    } else if (kind === 'dracula') {
      ctx.beginPath(); ctx.ellipse(cx, o.hy - 40, 76, 62, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#d9d2d6'; ctx.beginPath(); ctx.ellipse(cx, o.hy + 6, 58, 76, 0, 0, 7); ctx.fill();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(cx - 60, o.hy - 34); ctx.lineTo(cx, o.hy - 4); ctx.lineTo(cx + 60, o.hy - 34); ctx.lineTo(cx + 70, o.hy - 70); ctx.lineTo(cx - 70, o.hy - 70); ctx.fill();
    } else if (kind === 'fins') {
      for (i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 20 - 14, o.hy - 70); ctx.lineTo(cx + i * 24, o.hy - 150 + Math.abs(i) * 18); ctx.lineTo(cx + i * 20 + 14, o.hy - 70); ctx.fill(); }
      ctx.strokeStyle = acc; ctx.lineWidth = 4;
      [-1, 1].forEach(function (sd) { for (var g = 0; g < 3; g++) { ctx.beginPath(); ctx.moveTo(cx + sd * 52, o.hy + 20 + g * 14); ctx.lineTo(cx + sd * 70, o.hy + 14 + g * 14); ctx.stroke(); } });
    } else if (kind === 'priest') {
      ctx.fillStyle = '#101018'; ctx.beginPath(); ctx.arc(cx, 440, 46, 0, 7); ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = acc; ctx.stroke();
      glow(ctx, cx, 440, 90, 'rgba(47,211,154,0.45)');
      ctx.fillStyle = acc; ctx.fillRect(cx - 80, o.hy - 62, 160, 16);
    } else if (kind === 'hades') {
      ctx.fillStyle = dark;
      for (i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 30 - 14, o.hy - 74); ctx.lineTo(cx + i * 30, o.hy - 150); ctx.lineTo(cx + i * 30 + 14, o.hy - 74); ctx.fill(); }
      for (i = -2; i <= 2; i++) { glow(ctx, cx + i * 30, o.hy - 160, 46, 'rgba(84,214,255,0.8)'); flame(ctx, cx + i * 30, o.hy - 142, 44, '#8fe6ff'); }
      ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(cx - 60, o.hy + 40); ctx.quadraticCurveTo(cx, o.hy + 190, cx + 60, o.hy + 40); ctx.fill();
    } else if (kind === 'dionysus') {
      ctx.fillStyle = '#2f6b2a';
      for (i = -4; i <= 4; i++) { ctx.beginPath(); ctx.ellipse(cx + i * 20, o.hy - 70 + Math.abs(i) * 5, 18, 10, i * 0.35, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#7b1fa2';
      [[-74, -40], [-88, -22], [-70, -18], [-80, -2], [74, -40], [88, -22], [70, -18], [80, -2]].forEach(function (g) { ctx.beginPath(); ctx.arc(cx + g[0], o.hy + g[1], 11, 0, 7); ctx.fill(); });
    } else if (kind === 'aphrodite') {
      ctx.fillStyle = '#ffd0e0';
      for (i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(cx + i * 24, o.hy - 88 + Math.abs(i) * 6, 8, 0, 7); ctx.fill(); }
    } else if (kind === 'ares') {
      ctx.fillStyle = '#b3202a';
      ctx.beginPath(); ctx.moveTo(cx - 30, o.hy - 80); ctx.quadraticCurveTo(cx, o.hy - 230, cx + 96, o.hy - 110); ctx.quadraticCurveTo(cx + 30, o.hy - 150, cx + 26, o.hy - 80); ctx.fill();
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(cx, o.hy - 14, 84, 96, 0, Math.PI, 0); ctx.fill();
      ctx.fillRect(cx - 84, o.hy - 16, 40, 96); ctx.fillRect(cx + 44, o.hy - 16, 40, 96); ctx.fillRect(cx - 10, o.hy - 16, 20, 70);
    } else if (kind === 'athena') {
      ctx.fillStyle = '#c9981f';
      ctx.beginPath(); ctx.moveTo(cx - 20, o.hy - 100); ctx.quadraticCurveTo(cx - 10, o.hy - 220, cx + 90, o.hy - 170); ctx.quadraticCurveTo(cx + 20, o.hy - 160, cx + 24, o.hy - 96); ctx.fill();
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(cx, o.hy - 40, 82, 70, 0, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 82, o.hy - 44); ctx.lineTo(cx + 104, o.hy - 44); ctx.lineTo(cx + 82, o.hy - 26); ctx.lineTo(cx - 82, o.hy - 26); ctx.fill();
      ctx.strokeStyle = '#c9981f'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx + 190, 520); ctx.lineTo(cx + 176, 90); ctx.stroke();
      ctx.fillStyle = '#c9981f'; ctx.beginPath(); ctx.moveTo(cx + 176, 50); ctx.lineTo(cx + 162, 100); ctx.lineTo(cx + 190, 100); ctx.fill();
    } else if (kind === 'apollo' || kind === 'laurel' || kind === 'hermes') {
      if (kind === 'hermes') { ctx.beginPath(); ctx.ellipse(cx, o.hy - 46, 78, 60, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - 86, o.hy - 50, 172, 10); }
      else {
        ctx.strokeStyle = '#c9981f'; ctx.lineWidth = 5;
        for (i = -4; i <= 4; i++) { ctx.beginPath(); ctx.ellipse(cx + i * 19, o.hy - 72 + Math.abs(i) * 6, 14, 7, i * 0.4, 0, 7); ctx.stroke(); }
      }
    } else if (kind === 'zeus') {
      ctx.fillStyle = '#e9e4d6';
      ctx.beginPath(); ctx.moveTo(cx - 84, o.hy - 20); ctx.bezierCurveTo(cx - 130, o.hy - 150, cx + 130, o.hy - 150, cx + 84, o.hy - 20);
      ctx.bezierCurveTo(cx + 120, o.hy + 70, cx + 60, o.hy + 210, cx, o.hy + 220); ctx.bezierCurveTo(cx - 60, o.hy + 210, cx - 120, o.hy + 70, cx - 84, o.hy - 20); ctx.fill();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(cx, o.hy - 4, 56, 62, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd76a';
      for (i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 30 - 13, o.hy - 96); ctx.lineTo(cx + i * 30, o.hy - 150 + Math.abs(i) * 12); ctx.lineTo(cx + i * 30 + 13, o.hy - 96); ctx.fill(); }
      ctx.fillRect(cx - 76, o.hy - 100, 152, 14);
      [-1, 1].forEach(function (sd) { A.EMBLEMS[7](ctx, cx + sd * 190, 250, 70); glow(ctx, cx + sd * 190, 250, 120, 'rgba(255,230,120,0.55)'); });
    }
    // eyes
    ctx.save();
    ctx.shadowColor = eye; ctx.shadowBlur = 22; ctx.fillStyle = eye;
    if (kind === 'alien') {
      ctx.fillStyle = '#020403';
      ctx.beginPath(); ctx.ellipse(cx - 44, o.hy + 10, 34, 20, 0.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 44, o.hy + 10, 34, 20, -0.5, 0, 7); ctx.fill();
      ctx.fillStyle = eye;
      ctx.beginPath(); ctx.ellipse(cx - 50, o.hy + 4, 8, 4, 0.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 38, o.hy + 4, 8, 4, -0.5, 0, 7); ctx.fill();
    } else if (kind === 'kraken') {
      ctx.beginPath(); ctx.ellipse(cx - 56, o.hy + 30, 20, 12, 0.2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 56, o.hy + 30, 20, 12, -0.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#100'; ctx.fillRect(cx - 60, o.hy + 22, 7, 16); ctx.fillRect(cx + 53, o.hy + 22, 7, 16);
    } else {
      ctx.beginPath(); ctx.ellipse(cx - 27, o.hy - 4, 9, 4.5, 0.12, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 27, o.hy - 4, 9, 4.5, -0.12, 0, 7); ctx.fill();
    }
    ctx.restore();
    // rim light from above
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    var g = ctx.createLinearGradient(0, 40, 0, 440);
    g.addColorStop(0, 'rgba(255,255,255,0.20)'); g.addColorStop(0.5, 'rgba(255,255,255,0.03)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
    ctx.restore();
    return c;
  };

  /* ---------------- vessels: drinks and bottles ---------------- */
  var PROFILES = {
    mug: [[0.2, 0.30], [0.95, 0.30]],
    tumbler: [[0.42, 0.31], [0.95, 0.26]],
    shot: [[0.56, 0.21], [0.95, 0.15]],
    glass: [[0.30, 0.25], [0.95, 0.20]],
    martini: [[0.20, 0.44], [0.50, 0.035], [0.90, 0.035], [0.93, 0.24], [0.96, 0.24]],
    goblet: [[0.15, 0.26], [0.30, 0.30], [0.48, 0.20], [0.56, 0.04], [0.88, 0.04], [0.93, 0.21], [0.96, 0.21]],
    coupe: [[0.30, 0.42], [0.42, 0.34], [0.50, 0.04], [0.90, 0.04], [0.93, 0.21], [0.96, 0.21]],
    chalice: [[0.14, 0.31], [0.22, 0.33], [0.46, 0.20], [0.54, 0.06], [0.60, 0.10], [0.66, 0.06], [0.88, 0.08], [0.93, 0.25], [0.97, 0.25]],
    bottle: [[0.05, 0.075], [0.30, 0.075], [0.44, 0.25], [0.95, 0.25]],
    tonic: [[0.08, 0.095], [0.20, 0.095], [0.30, 0.27], [0.95, 0.27]],
    flask: [[0.08, 0.08], [0.38, 0.08], [0.90, 0.37], [0.96, 0.35]],
    jar: [[0.16, 0.27], [0.22, 0.27], [0.25, 0.31], [0.95, 0.31]],
    bowl: [[0.52, 0.44], [0.70, 0.40], [0.90, 0.19], [0.95, 0.17]],
    cup: [[0.32, 0.29], [0.90, 0.21], [0.95, 0.21]],
    gourd: [[0.12, 0.08], [0.30, 0.10], [0.42, 0.21], [0.56, 0.35], [0.75, 0.39], [0.90, 0.29], [0.96, 0.17]],
    urn: [[0.12, 0.17], [0.20, 0.13], [0.30, 0.21], [0.50, 0.37], [0.72, 0.35], [0.90, 0.15], [0.96, 0.19]],
    amphora: [[0.06, 0.13], [0.14, 0.10], [0.26, 0.15], [0.45, 0.31], [0.65, 0.29], [0.90, 0.08], [0.97, 0.13]],
    horn: [[0.25, 0.30], [0.60, 0.20], [0.95, 0.05]]
  };
  var MATERIAL = { bowl: 'clay', cup: 'clay', gourd: 'clay', amphora: 'clay', urn: 'dark', chalice: 'metal', horn: 'bone' };
  var LIQUID_TOP = { mug: 0.26, tumbler: 0.6, shot: 0.62, glass: 0.42, martini: 0.25, goblet: 0.26, coupe: 0.34, bottle: 0.36, tonic: 0.36, flask: 0.5, jar: 0.4 };

  function vesselPath(ctx, prof, W, H) {
    var pts = prof.map(function (p) { return [p[1] * W, p[0] * H]; });
    ctx.beginPath();
    ctx.moveTo(W / 2 - pts[0][0], pts[0][1]);
    var i;
    for (i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(W / 2 - pts[i][0], pts[i][1], W / 2 - mx, my);
    }
    var last = pts[pts.length - 1];
    ctx.lineTo(W / 2 - last[0], last[1]);
    ctx.lineTo(W / 2 + last[0], last[1]);
    for (i = pts.length - 2; i >= 1; i--) {
      var mx2 = (pts[i][0] + pts[i + 1][0]) / 2, my2 = (pts[i][1] + pts[i + 1][1]) / 2;
      if (i === pts.length - 2) ctx.lineTo(W / 2 + mx2, my2);
      ctx.quadraticCurveTo(W / 2 + pts[i][0], pts[i][1], W / 2 + (pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2);
    }
    ctx.lineTo(W / 2 + pts[0][0], pts[0][1]);
    ctx.closePath();
  }

  /* opts: { flame, bolt, label, dusty, fill (0..1 liquid level override), glowing } */
  A.drawVessel = function (ctx, shape, color, W, H, opts) {
    opts = opts || {};
    var prof = PROFILES[shape] || PROFILES.bottle, mat = MATERIAL[shape] || 'glass';
    var topY = prof[0][0] * H, topW = prof[0][1] * W, cx = W / 2;
    ctx.save();
    ctx.lineJoin = 'round';
    if (opts.glowing) glow(ctx, cx, H * 0.55, W * 0.9, 'rgba(255,220,120,0.55)');
    if (shape === 'urn' || shape === 'amphora') {
      ctx.strokeStyle = mat === 'dark' ? '#1c1c26' : shade('#b5673f', -0.2); ctx.lineWidth = W * 0.06;
      [-1, 1].forEach(function (sd) { ctx.beginPath(); ctx.moveTo(cx + sd * W * 0.13, H * 0.2); ctx.quadraticCurveTo(cx + sd * W * 0.46, H * 0.22, cx + sd * W * 0.3, H * 0.46); ctx.stroke(); });
    }
    if (shape === 'mug') {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = W * 0.07;
      ctx.beginPath(); ctx.moveTo(cx + W * 0.3, H * 0.36); ctx.quadraticCurveTo(cx + W * 0.52, H * 0.4, cx + W * 0.48, H * 0.6); ctx.quadraticCurveTo(cx + W * 0.44, H * 0.76, cx + W * 0.3, H * 0.78); ctx.stroke();
    }
    vesselPath(ctx, prof, W, H);
    if (mat === 'glass') {
      ctx.save(); ctx.clip();
      var lt = (opts.fill !== undefined ? (0.95 - opts.fill * (0.95 - (LIQUID_TOP[shape] || 0.4))) : (LIQUID_TOP[shape] || 0.4)) * H;
      var bodyGlass = shape === 'bottle' || shape === 'tonic';
      if (bodyGlass) { ctx.fillStyle = shade(color, -0.45); ctx.globalAlpha = 0.55; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      else { ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(0, 0, W, H); }
      var lg = ctx.createLinearGradient(0, lt, 0, H);
      lg.addColorStop(0, shade(color, 0.18)); lg.addColorStop(1, shade(color, -0.3));
      ctx.fillStyle = lg; ctx.globalAlpha = 0.92;
      var clipBottom = (shape === 'martini' || shape === 'goblet' || shape === 'coupe') ? H * 0.52 : H;
      ctx.fillRect(0, lt, W, clipBottom - lt); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.30)'; ctx.fillRect(cx - topW * 0.62, topY, W * 0.05, H);
      if (opts.dusty) { ctx.fillStyle = 'rgba(200,190,170,0.28)'; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
      ctx.lineWidth = Math.max(1.5, W * 0.022); ctx.strokeStyle = 'rgba(255,255,255,0.80)'; ctx.stroke();
      if (shape === 'mug') {
        ctx.fillStyle = '#fff8e6';
        for (var f = -2; f <= 2; f++) { ctx.beginPath(); ctx.arc(cx + f * W * 0.13, H * 0.21, W * 0.11, 0, 7); ctx.fill(); }
      }
      if (shape === 'bottle' || shape === 'tonic') {
        ctx.fillStyle = '#b08a52'; ctx.fillRect(cx - topW * 0.8, topY - H * 0.045, topW * 1.6, H * 0.05);
        ctx.fillStyle = 'rgba(245,232,200,0.92)'; rr(ctx, cx - W * 0.2, H * 0.56, W * 0.4, H * 0.22, 3); ctx.fill();
        ctx.fillStyle = shade(color, -0.5); ctx.font = '700 ' + Math.round(H * 0.13) + 'px ' + SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(opts.label || (shape === 'tonic' ? 'S' : '★'), cx, H * 0.675);
      }
      if (shape === 'jar') { ctx.fillStyle = '#8f9aa6'; rr(ctx, cx - W * 0.3, H * 0.1, W * 0.6, H * 0.07, 3); ctx.fill(); }
      if (shape === 'flask' && opts.label) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '700 ' + Math.round(H * 0.1) + 'px ' + SERIF; ctx.textAlign = 'center'; ctx.fillText(opts.label, cx, H * 0.8); }
    } else {
      var base = mat === 'clay' ? '#b5673f' : (mat === 'metal' ? '#d9b24a' : (mat === 'bone' ? '#e9dfc4' : '#1c1c26'));
      var g = ctx.createLinearGradient(cx - W * 0.4, 0, cx + W * 0.4, 0);
      g.addColorStop(0, shade(base, -0.35)); g.addColorStop(0.4, shade(base, 0.22)); g.addColorStop(1, shade(base, -0.45));
      ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = color; ctx.globalAlpha = mat === 'metal' ? 0.0 : 0.85;
      ctx.fillRect(0, H * 0.52, W, H * 0.07);
      ctx.globalAlpha = 0.5;
      for (var z = 0; z < 8; z++) { ctx.beginPath(); ctx.moveTo(z * W / 7, H * 0.62); ctx.lineTo(z * W / 7 + W / 14, H * 0.69); ctx.lineTo(z * W / 7 + W / 7, H * 0.62); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke(); }
      if (opts.dusty) { ctx.globalAlpha = 1; for (var b = 0; b < 22; b++) { ctx.fillStyle = 'rgba(240,220,200,0.5)'; ctx.beginPath(); ctx.arc((b * 37 % 100) / 100 * W, (b * 53 % 100) / 100 * H, W * 0.02 + (b % 3) * W * 0.012, 0, 7); ctx.fill(); } }
      ctx.restore();
      ctx.fillStyle = shade(color, mat === 'metal' ? 0 : 0.1);
      ctx.beginPath(); ctx.ellipse(cx, topY + H * 0.012, topW * 0.9, Math.max(2, H * 0.03), 0, 0, 7); ctx.fill();
      ctx.lineWidth = Math.max(1, W * 0.015); ctx.strokeStyle = shade(base, -0.55);
      vesselPath(ctx, prof, W, H); ctx.stroke();
    }
    if (opts.flame) { glow(ctx, cx, topY - H * 0.1, W * 0.5, 'rgba(255,150,50,0.8)'); flame(ctx, cx, topY + H * 0.03, H * 0.36, '#ff9a30'); flame(ctx, cx, topY + H * 0.03, H * 0.22, '#fff0b0'); }
    if (opts.bolt) { ctx.fillStyle = '#fff7b0'; ctx.strokeStyle = '#fff7b0'; glow(ctx, cx, topY - H * 0.06, W * 0.5, 'rgba(255,240,150,0.8)'); A.EMBLEMS[7](ctx, cx, topY - H * 0.04, H * 0.14); }
    ctx.restore();
  };

  A.drinkCanvas = function (icon, size) {
    var W = Math.round(96 * (size || 1)), H = Math.round(128 * (size || 1));
    var c = canvas(W, H), ctx = c.getContext('2d');
    A.drawVessel(ctx, icon.shape, icon.color, W, H, { flame: icon.flame, bolt: icon.bolt });
    return c;
  };

  var SHELF = [null,
    { shapes: ['bottle', 'bottle', 'tonic', 'bottle', 'bottle', 'bottle', 'bottle'], colors: ['#c98a2b', '#3f7a3a', '#9fc7d6', '#d9d2b0', '#a34a1f', '#e6d79a', '#e9b44c'] },
    { shapes: ['bowl', 'gourd', 'cup', 'gourd', 'cup', 'amphora', 'chalice'], colors: ['#efe9d2', '#e2a52c', '#2fd39a', '#6b3a21', '#d4343f', '#8e5bd1', '#2fd39a'] },
    { shapes: ['bottle', 'flask', 'flask', 'jar', 'bottle', 'flask', 'jar'], colors: ['#b5651d', '#d9d2b0', '#5ad1ff', '#7fd66b', '#cfe9ff', '#c08bff', '#5dff7a'] },
    { shapes: ['bottle', 'flask', 'bottle', 'bottle', 'goblet', 'bottle', 'bottle'], colors: ['#8a5aa0', '#b5651d', '#8d1127', '#5a1f1f', '#e9b0c0', '#4a3a2a', '#c0283c'] },
    { shapes: ['bottle', 'flask', 'goblet', 'bottle', 'bottle', 'amphora', 'urn'], colors: ['#c98a2b', '#5fb58f', '#f6f2e6', '#7a4a1a', '#1c2a3a', '#5fe3d0', '#6a4cc0'] },
    { shapes: ['urn', 'flask', 'urn', 'gourd', 'chalice', 'urn', 'urn'], colors: ['#9aa0b0', '#54d6ff', '#c98a2b', '#e9d27a', '#bfe9ff', '#ff6a3c', '#54d6ff'] },
    { shapes: ['chalice', 'chalice', 'chalice', 'chalice', 'chalice', 'chalice', 'bottle'], colors: ['#bfe9ff', '#7b1fa2', '#ff8fc0', '#b3202a', '#ffd76a', '#9fb4ff', '#ffd76a'] }
  ];
  /* The collectible for bar (worldId, barNo). got=false draws a dark silhouette. fill = THE BOTTLE's level. */
  /* fill (0..1) is how full you brought it home; ltd marks a limited edition (cleared in one hand). */
  A.SHELF = SHELF;
  A.bottleCanvas = function (worldId, barNo, got, fill, ltd) {
    var W = 96, H = 128, c = canvas(W, H), ctx = c.getContext('2d');
    var s = SHELF[worldId], shape = s.shapes[barNo - 1], color = s.colors[barNo - 1];
    var the = worldId === 7 && barNo === 7;
    if (got && ltd) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var gg = ctx.createRadialGradient(W / 2, H * 0.55, 4, W / 2, H * 0.55, W * 0.62);
      gg.addColorStop(0, 'rgba(255,215,106,0.75)'); gg.addColorStop(1, 'rgba(255,215,106,0)');
      ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    A.drawVessel(ctx, shape, color, W, H, {
      label: the ? '7' : String(barNo), dusty: worldId === 4 || worldId === 5,
      glowing: the && got, fill: got ? (fill === undefined ? 1 : Math.max(0.05, fill)) : 1
    });
    if (got && ltd) {
      ctx.save();
      ctx.translate(W / 2, H * 0.84); ctx.rotate(-0.12);
      ctx.fillStyle = '#b8860b'; ctx.strokeStyle = '#1d120b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-46, -9); ctx.lineTo(46, -9); ctx.lineTo(40, 0); ctx.lineTo(46, 9); ctx.lineTo(-46, 9); ctx.lineTo(-40, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff3c0'; ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('LIMITED', 0, 1);
      ctx.restore();
      ctx.fillStyle = '#fff6c8';
      [[14, 18], [W - 14, 30], [W - 20, 70]].forEach(function (p) {
        ctx.beginPath();
        for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, r = i % 2 ? 2 : 7; ctx.lineTo(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r); }
        ctx.closePath(); ctx.fill();
      });
    }
    if (!got) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(8,6,6,0.86)'; ctx.fillRect(0, 0, W, H);
    }
    return c;
  };
})(window);
