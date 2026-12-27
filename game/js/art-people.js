/* My Lucky Card — cartoon people: the dealers (with moods), the player (a drunk gambler), the felt logo and map medallions.
   Everything is painted in code with thick ink outlines for a storybook look. */
(function (root) {
  'use strict';
  var A = root.MLC.Art, D = root.MLC.Data;
  var canvas = A.canvas, shade = A.shade;
  var INK = '#1d120b';

  function ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); }
  function ink(ctx, w) { ctx.lineWidth = w || 5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  function paint(ctx, color, w) { ctx.fillStyle = color; ctx.fill(); ink(ctx, w); }
  function shaded(ctx, x, y, r, color) {
    var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, shade(color, 0.22)); g.addColorStop(0.7, color); g.addColorStop(1, shade(color, -0.22));
    return g;
  }
  function glowDot(ctx, x, y, r, color) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }

  var SPECS = {
    cowboy: { skin: '#eab38c', hair: '#6b4226', hairStyle: 'short', iris: '#3b6ea8', outfit: '#8c4a24', shirt: '#e8d9b5', facial: 'mustache', gear: 'stetson', gearColor: '#7a4a22', band: '#c1272d', tie: 'bandana', tieColor: '#c1272d' },
    sheriff: { skin: '#d9a27a', hair: '#3a2a1e', hairStyle: 'short', iris: '#2f4a2a', outfit: '#2b2b33', shirt: '#cfc6b0', facial: 'handlebar', gear: 'stetson', gearColor: '#24201d', band: '#e9b44c', badge: 'star', tie: 'string' },
    feather: { skin: '#b97a4e', hair: '#151012', hairStyle: 'bowl', iris: '#3a2416', outfit: '#0f6b4f', shirt: '#f2c14e', gear: 'feathers', gearColor: '#2fd39a', paint: '#c1272d', earrings: '#f2c14e', collar: '#f2c14e' },
    priest: { skin: '#a86a42', hair: '#151012', hairStyle: 'long', iris: '#2a1a10', outfit: '#3a1d2b', shirt: '#f2c14e', gear: 'headdress', gearColor: '#2fd39a', paintBand: '#141014', collar: '#f2c14e', pendant: '#2fd39a' },
    cap: { skin: '#e2b48e', hair: '#2a2a2a', hairStyle: 'buzz', iris: '#4a3a2a', outfit: '#4b5a3a', shirt: '#3e4a30', gear: 'milcap', gearColor: '#3e4a30', shades: true, badge: 'bars' },
    alien: { special: 'alien', skin: '#a7b4b0', outfit: '#1d2b2a', shirt: '#6dff8a' },
    tophat: { skin: '#ead9cc', hair: '#2a1c1c', hairStyle: 'side', iris: '#3a2a4a', outfit: '#2a1a2a', shirt: '#f4efe6', facial: 'goatee', gear: 'tophat', gearColor: '#1b141b', band: '#c0283c', tie: 'cravat', tieColor: '#c0283c', monocle: true },
    dracula: { skin: '#ece4ee', hair: '#0d0b0f', hairStyle: 'widow', iris: '#c4102a', outfit: '#121014', shirt: '#f4efe6', cape: '#c0283c', fangs: true, medallion: true },
    fins: { skin: '#5fb5a6', hairStyle: 'none', iris: '#ffd84a', outfit: '#c56f58', shirt: '#e9a58f', gear: 'fin', gearColor: '#2f8f86', finEars: true, gills: true },
    kraken: { special: 'kraken', skin: '#8a4aa0', outfit: '#3a1f4a' },
    hood: { special: 'hood', skin: '#2a2a3a', outfit: '#1b1830' },
    hades: { skin: '#8fa2c8', hair: '#54d6ff', hairStyle: 'flame', iris: '#54d6ff', outfit: '#141420', shirt: '#2d2d3a', facial: 'beard', facialColor: '#1a1a26', collar: '#d8d2c0' },
    hermes: { skin: '#f0c49a', hair: '#d9a441', hairStyle: 'curly', iris: '#3a6ea8', outfit: '#e9e4d6', shirt: '#d9b24a', gear: 'wingedhelm', gearColor: '#d9b24a', toga: true },
    dionysus: { skin: '#f0b48a', hair: '#4a2a1a', hairStyle: 'curly', iris: '#5a2a7a', outfit: '#7b1fa2', shirt: '#f0e2c0', gear: 'grapes', facial: 'stubble', blush: 0.7, toga: true },
    aphrodite: { female: true, skin: '#f6d2bc', hair: '#f3c27a', hairStyle: 'longf', iris: '#3a8a6a', outfit: '#ff8fb0', shirt: '#ffd0e0', gear: 'roses', lips: '#d81b4f', blush: 0.5 },
    ares: { skin: '#c98d62', hair: '#3a2216', hairStyle: 'short', iris: '#5a1a10', outfit: '#8a6a2a', shirt: '#b3202a', gear: 'warhelm', gearColor: '#b08a3a', facial: 'beard', facialColor: '#3a2216', scar: true },
    apollo: { skin: '#f2c69a', hair: '#f2c14e', hairStyle: 'curly', iris: '#3a7ab8', outfit: '#fbf6e6', shirt: '#d9b24a', gear: 'sunrays', toga: true },
    athena: { female: true, skin: '#e8c4a4', hair: '#3a2a1e', hairStyle: 'longf', iris: '#7a8ab8', outfit: '#3a5aa0', shirt: '#d9b24a', gear: 'athenahelm', gearColor: '#c9981f', lips: '#a8323e', spear: true },
    zeus: { skin: '#f0c8a0', hair: '#f4f4f4', hairStyle: 'long', iris: '#7fd0ff', outfit: '#2a3e8c', shirt: '#ffd76a', facial: 'bigbeard', facialColor: '#f4f4f4', gear: 'crown', gearColor: '#ffd76a', bolts: true, toga: true },
    laurel: { skin: '#e6b98e', hair: '#5a3a22', hairStyle: 'curly', iris: '#4a5a8a', outfit: '#e9e4d6', shirt: '#c9981f', gear: 'laurel', toga: true },
    gambler: { unseen: true, skin: '#eab38c', hair: '#7a4a26', hairStyle: 'messy', iris: '#5a8a3a', outfit: '#5a4a3a', shirt: '#e9dcc0', facial: 'stubble', gear: 'bowler', gearColor: '#3a2a1e', band: '#7a1e1e', tie: 'loose', tieColor: '#b3261c' }
  };
  A.PEOPLE = SPECS;

  /* ---- face parts ---- */
  var MOOD = {
    neutral: { brow: [[0, 3], [0, 3]], lid: 0.12, mouth: 'flat' },
    smug: { brow: [[-8, -16], [8, 0]], lid: 0.42, mouth: 'smirk', look: 0.3 },
    mad: { brow: [[18, -8], [18, -8]], lid: 0.3, slant: true, mouth: 'grit' },
    shock: { brow: [[-18, -14], [-18, -14]], lid: 0, big: 1.25, mouth: 'O', small: true },
    happy: { brow: [[-6, -2], [-6, -2]], lid: 0.08, mouth: 'grin' },
    tipsy: { brow: [[-10, 8], [-10, 8]], lid: 0.5, mouth: 'grin', blush: 0.45 },
    drunk: { brow: [[-12, 10], [6, -4]], lid: 0.62, closeRight: true, mouth: 'wobble', blush: 0.7 },
    wasted: { brow: [[-14, 12], [-14, 12]], spiral: true, mouth: 'wobble', blush: 0.8, green: true }
  };

  function eye(ctx, x, y, w, h, s, m, side) {
    var big = m.big || 1;
    w *= big; h *= big;
    if (m.closeRight && side === 1) {
      ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + h * 0.9, x + w, y); ink(ctx, 5); return;
    }
    ell(ctx, x, y, w, h); ctx.fillStyle = '#fffdf6'; ctx.fill();
    ctx.save(); ell(ctx, x, y, w, h); ctx.clip();
    if (m.spiral) {
      ctx.strokeStyle = '#3a6a2a'; ctx.lineWidth = 3; ctx.beginPath();
      for (var a = 0; a < 18; a += 0.3) { var r = a * h * 0.05; ctx.lineTo(x + Math.cos(a * side) * r, y + Math.sin(a * side) * r); }
      ctx.stroke();
    } else {
      var pr = h * (m.small ? 0.5 : 0.74), px = x + (m.look ? side * w * m.look : 0), py = y + h * 0.08;
      ctx.fillStyle = s.iris; ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill();
      ctx.fillStyle = '#120a06'; ctx.beginPath(); ctx.arc(px, py, pr * 0.52, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - pr * 0.32, py - pr * 0.34, pr * 0.26, 0, 7); ctx.fill();
    }
    if (m.lid) {
      ctx.fillStyle = shade(s.skin, -0.12);
      ctx.beginPath();
      if (m.slant) {
        var inner = x - side * w, outer = x + side * w;
        ctx.moveTo(outer, y - h * 1.2); ctx.lineTo(outer, y - h * (1 - 2 * m.lid * 0.4));
        ctx.lineTo(inner, y - h * (1 - 2 * m.lid * 1.6)); ctx.lineTo(inner, y - h * 1.2);
      } else ctx.rect(x - w * 1.2, y - h * 1.2, w * 2.4, h * (0.2 + 2 * m.lid));
      ctx.fill();
    }
    ctx.restore();
    ell(ctx, x, y, w, h); ink(ctx, 4);
  }

  function brows(ctx, cx, ey, dx, w, h, color, m) {
    [-1, 1].forEach(function (side, i) {
      var ex = cx + side * dx, base = ey - h * 1.75 * (m.big || 1);
      var b = m.brow[i];
      var ix = ex - side * w * 0.95, ox = ex + side * w * 1.05;
      ctx.beginPath();
      ctx.moveTo(ix, base + b[0]);
      ctx.quadraticCurveTo(ex, base - 9 + (b[0] + b[1]) / 2, ox, base + b[1]);
      ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke();
      ctx.lineWidth = 8; ctx.strokeStyle = color; ctx.stroke();
    });
  }

  function mouth(ctx, cx, my, kind, s, wide) {
    var w = 34 * (wide || 1);
    ctx.save();
    if (kind === 'flat') {
      ctx.beginPath(); ctx.moveTo(cx - w * 0.8, my); ctx.quadraticCurveTo(cx, my + 8, cx + w * 0.8, my - 3); ink(ctx, 5);
    } else if (kind === 'smirk') {
      ctx.beginPath(); ctx.moveTo(cx - w, my - 2); ctx.quadraticCurveTo(cx, my + 24, cx + w * 1.15, my - 16);
      ctx.quadraticCurveTo(cx + 6, my + 6, cx - w, my - 2); ctx.closePath();
      ctx.fillStyle = '#5a1a14'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#fffdf2'; ctx.fillRect(cx - w, my - 20, w * 2.4, 14); ctx.restore();
      ink(ctx, 5);
    } else if (kind === 'grit') {
      A.rr(ctx, cx - w, my - 8, w * 2, 22, 8); ctx.fillStyle = '#fffdf2'; ctx.fill();
      ctx.save(); A.rr(ctx, cx - w, my - 8, w * 2, 22, 8); ctx.clip();
      ctx.strokeStyle = 'rgba(40,20,10,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - w, my + 3); ctx.lineTo(cx + w, my + 3);
      for (var t = -2; t <= 2; t++) { ctx.moveTo(cx + t * w * 0.38, my - 8); ctx.lineTo(cx + t * w * 0.38, my + 14); }
      ctx.stroke(); ctx.restore();
      A.rr(ctx, cx - w, my - 8, w * 2, 22, 8); ink(ctx, 5);
    } else if (kind === 'O') {
      ell(ctx, cx, my + 6, 17, 22); ctx.fillStyle = '#3a0e0a'; ctx.fill();
      ctx.save(); ell(ctx, cx, my + 6, 17, 22); ctx.clip(); ctx.fillStyle = '#d0505a'; ell(ctx, cx, my + 26, 14, 10); ctx.fill(); ctx.restore();
      ell(ctx, cx, my + 6, 17, 22); ink(ctx, 5);
    } else if (kind === 'grin') {
      ctx.beginPath(); ctx.moveTo(cx - w * 1.15, my - 6); ctx.quadraticCurveTo(cx, my + 44, cx + w * 1.15, my - 6); ctx.closePath();
      ctx.fillStyle = '#4a120e'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#fffdf2'; ctx.fillRect(cx - w * 1.2, my - 8, w * 2.4, 12);
      ctx.fillStyle = '#d0505a'; ell(ctx, cx, my + 26, 18, 10); ctx.fill(); ctx.restore();
      ink(ctx, 5);
    } else if (kind === 'wobble') {
      ctx.beginPath(); ctx.moveTo(cx - w, my + 2);
      ctx.bezierCurveTo(cx - w * 0.4, my + 16, cx - w * 0.1, my - 6, cx + w * 0.3, my + 10);
      ctx.quadraticCurveTo(cx + w * 0.8, my + 18, cx + w * 1.1, my - 8); ink(ctx, 5);
    }
    ctx.restore();
  }

  function facialHair(ctx, cx, cy, rx, ry, kind, color) {
    if (!kind) return;
    var my = cy + ry * 0.5;
    if (kind === 'stubble') {
      ctx.save(); ell(ctx, cx, cy + ry * 0.45, rx * 0.95, ry * 0.55); ctx.clip();
      ctx.fillStyle = 'rgba(40,25,15,0.22)'; ctx.fillRect(cx - rx, cy + ry * 0.12, rx * 2, ry);
      ctx.fillStyle = 'rgba(40,25,15,0.35)';
      for (var i = 0; i < 160; i++) { var a = (i * 2.399) % 6.283, r = (i * 0.618 % 1); ctx.fillRect(cx + Math.cos(a) * rx * 0.9 * r, cy + ry * 0.42 + Math.sin(a) * ry * 0.5 * r, 2, 2); }
      ctx.restore();
    } else if (kind === 'beard' || kind === 'bigbeard') {
      var big = kind === 'bigbeard';
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.98, cy + ry * 0.05);
      ctx.bezierCurveTo(cx - rx * (big ? 1.25 : 1.0), cy + ry * (big ? 1.4 : 0.95), cx - rx * 0.4, cy + ry * (big ? 2.1 : 1.32), cx, cy + ry * (big ? 2.25 : 1.36));
      ctx.bezierCurveTo(cx + rx * 0.4, cy + ry * (big ? 2.1 : 1.32), cx + rx * (big ? 1.25 : 1.0), cy + ry * (big ? 1.4 : 0.95), cx + rx * 0.98, cy + ry * 0.05);
      ctx.quadraticCurveTo(cx + rx * 0.6, cy + ry * 0.75, cx, my - 18);
      ctx.quadraticCurveTo(cx - rx * 0.6, cy + ry * 0.75, cx - rx * 0.98, cy + ry * 0.05);
      ctx.fillStyle = color; ctx.fill(); ink(ctx, 5);
      ctx.strokeStyle = shade(color, -0.25); ctx.lineWidth = 3;
      for (var k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(cx + k * rx * 0.2, cy + ry * 0.95); ctx.quadraticCurveTo(cx + k * rx * 0.26, cy + ry * (big ? 1.6 : 1.15), cx + k * rx * 0.16, cy + ry * (big ? 1.95 : 1.25)); ctx.stroke(); }
    } else if (kind === 'goatee') {
      ctx.beginPath(); ctx.moveTo(cx - 20, my + 22); ctx.quadraticCurveTo(cx, my + 70, cx + 20, my + 22); ctx.closePath(); paint(ctx, color, 4);
    }
  }
  function mustache(ctx, cx, y, kind, color) {
    if (kind !== 'mustache' && kind !== 'handlebar' && kind !== 'bigbeard' && kind !== 'beard') return;
    var w = kind === 'handlebar' ? 62 : 46;
    ctx.beginPath();
    ctx.moveTo(cx, y - 6);
    ctx.bezierCurveTo(cx - 20, y - 18, cx - w * 0.8, y - 10, cx - w, y + 4);
    if (kind === 'handlebar') ctx.quadraticCurveTo(cx - w - 14, y - 12, cx - w - 6, y - 22);
    ctx.bezierCurveTo(cx - w * 0.7, y + 8, cx - 20, y + 10, cx, y + 2);
    ctx.bezierCurveTo(cx + 20, y + 10, cx + w * 0.7, y + 8, kind === 'handlebar' ? cx + w + 6 : cx + w, kind === 'handlebar' ? y - 22 : y + 4);
    if (kind === 'handlebar') ctx.quadraticCurveTo(cx + w + 14, y - 12, cx + w, y + 4);
    ctx.bezierCurveTo(cx + w * 0.8, y - 10, cx + 20, y - 18, cx, y - 6);
    ctx.closePath(); paint(ctx, color, 4);
  }

  /* ---- hair ---- */
  function hairBack(ctx, cx, cy, rx, ry, s) {
    var st = s.hairStyle, c = s.hair;
    if (!c) return;
    if (st === 'long' || st === 'longf') {
      ctx.beginPath();
      ctx.moveTo(cx - rx * 1.05, cy - ry * 0.3);
      ctx.bezierCurveTo(cx - rx * 1.5, cy + ry * 0.8, cx - rx * 1.2, cy + ry * 1.5, cx - rx * (st === 'longf' ? 1.55 : 1.3), cy + ry * 2.2);
      ctx.lineTo(cx + rx * (st === 'longf' ? 1.55 : 1.3), cy + ry * 2.2);
      ctx.bezierCurveTo(cx + rx * 1.2, cy + ry * 1.5, cx + rx * 1.5, cy + ry * 0.8, cx + rx * 1.05, cy - ry * 0.3);
      ctx.closePath(); paint(ctx, shade(c, -0.08), 5);
    } else if (st === 'curly') {
      for (var i = 0; i < 9; i++) { var a = Math.PI * (0.9 + i * 0.15); ell(ctx, cx + Math.cos(a) * rx * 1.05, cy - ry * 0.05 + Math.sin(a) * ry * 0.95, 30, 30); paint(ctx, shade(c, -0.06), 4); }
    } else if (st === 'flame') {
      for (var f = -4; f <= 4; f++) {
        var fx = cx + f * rx * 0.26, top = cy - ry * (1.5 + (4 - Math.abs(f)) * 0.14);
        ctx.beginPath(); ctx.moveTo(fx - 26, cy - ry * 0.6); ctx.quadraticCurveTo(fx - 18, top + 40, fx, top); ctx.quadraticCurveTo(fx + 18, top + 40, fx + 26, cy - ry * 0.6); ctx.closePath();
        ctx.fillStyle = f % 2 ? '#2fb6ff' : '#8fe6ff'; ctx.fill();
      }
      glowDot(ctx, cx, cy - ry * 1.2, rx * 1.8, 'rgba(84,214,255,0.5)');
    } else if (st === 'messy') {
      for (var m = 0; m < 7; m++) { var ma = Math.PI * (0.95 + m * 0.18); ctx.beginPath(); ctx.moveTo(cx + Math.cos(ma) * rx * 0.8, cy + Math.sin(ma) * ry * 0.8); ctx.lineTo(cx + Math.cos(ma) * rx * 1.25, cy + Math.sin(ma) * ry * 1.05 + 10); ctx.lineTo(cx + Math.cos(ma + 0.2) * rx * 0.9, cy + Math.sin(ma + 0.2) * ry * 0.9); ctx.closePath(); paint(ctx, c, 4); }
    }
  }
  function hairFront(ctx, cx, cy, rx, ry, s) {
    var st = s.hairStyle, c = s.hair, i;
    if (!c || st === 'none' || st === 'flame') return;
    ctx.save();
    ell(ctx, cx, cy, rx * 1.06, ry * 1.04); ctx.clip();
    ctx.beginPath();
    var hl = cy - ry * 0.5;
    if (st === 'buzz') { ctx.rect(cx - rx * 1.2, cy - ry * 1.3, rx * 2.4, ry * 0.68); }
    else if (st === 'bowl') { ctx.rect(cx - rx * 1.2, cy - ry * 1.3, rx * 2.4, ry * 0.95); }
    else if (st === 'widow') {
      ctx.moveTo(cx - rx * 1.2, cy - ry * 1.3); ctx.lineTo(cx + rx * 1.2, cy - ry * 1.3); ctx.lineTo(cx + rx * 1.2, hl + 6);
      ctx.quadraticCurveTo(cx + rx * 0.4, hl - 30, cx, hl + 22); ctx.quadraticCurveTo(cx - rx * 0.4, hl - 30, cx - rx * 1.2, hl + 6); ctx.closePath();
    } else if (st === 'side') {
      ctx.moveTo(cx - rx * 1.2, cy - ry * 1.3); ctx.lineTo(cx + rx * 1.2, cy - ry * 1.3); ctx.lineTo(cx + rx * 1.2, hl - 4);
      ctx.quadraticCurveTo(cx - rx * 0.1, hl - 40, cx - rx * 0.5, hl + 14); ctx.quadraticCurveTo(cx - rx * 0.8, hl - 10, cx - rx * 1.2, hl + 30); ctx.closePath();
    } else if (st === 'curly' || st === 'messy') {
      ctx.rect(cx - rx * 1.2, cy - ry * 1.3, rx * 2.4, ry * 0.7);
      for (i = -3; i <= 3; i++) { ctx.moveTo(cx + i * rx * 0.3 + 26, hl); ctx.arc(cx + i * rx * 0.3, hl, 26, 0, Math.PI * 2); }
    } else if (st === 'longf') {
      ctx.moveTo(cx - rx * 1.2, cy - ry * 1.3); ctx.lineTo(cx + rx * 1.2, cy - ry * 1.3); ctx.lineTo(cx + rx * 1.2, cy + ry * 0.2);
      ctx.quadraticCurveTo(cx + rx * 0.7, hl - 20, cx, hl - 18); ctx.quadraticCurveTo(cx - rx * 0.7, hl - 20, cx - rx * 1.2, cy + ry * 0.2); ctx.closePath();
    } else {
      ctx.moveTo(cx - rx * 1.2, cy - ry * 1.3); ctx.lineTo(cx + rx * 1.2, cy - ry * 1.3); ctx.lineTo(cx + rx * 1.2, hl);
      for (i = 6; i >= -6; i--) ctx.lineTo(cx + i * rx * 0.19, hl + (i % 2 ? 16 : -2));
      ctx.lineTo(cx - rx * 1.2, hl); ctx.closePath();
    }
    ctx.fillStyle = shaded(ctx, cx, cy - ry, rx * 1.2, c); ctx.fill();
    ink(ctx, 4);
    ctx.restore();
  }

  /* ---- outfits ---- */
  function body(ctx, cx, s, female) {
    var sy = 372, sw = female ? 176 : 214;
    if (s.cape) {
      ctx.beginPath(); ctx.moveTo(cx - 230, 530); ctx.lineTo(cx - 160, 230); ctx.lineTo(cx - 60, 350); ctx.lineTo(cx + 60, 350); ctx.lineTo(cx + 160, 230); ctx.lineTo(cx + 230, 530); ctx.closePath();
      paint(ctx, s.cape, 5);
      ctx.beginPath(); ctx.moveTo(cx - 142, 262); ctx.lineTo(cx - 62, 352); ctx.lineTo(cx - 150, 450); ctx.closePath(); paint(ctx, '#1a0c10', 4);
      ctx.beginPath(); ctx.moveTo(cx + 142, 262); ctx.lineTo(cx + 62, 352); ctx.lineTo(cx + 150, 450); ctx.closePath(); paint(ctx, '#1a0c10', 4);
    }
    ctx.beginPath();
    ctx.moveTo(cx - sw, 530);
    ctx.bezierCurveTo(cx - sw, sy + 30, cx - sw * 0.6, sy - 6, cx - 46, sy - 20);
    ctx.lineTo(cx + 46, sy - 20);
    ctx.bezierCurveTo(cx + sw * 0.6, sy - 6, cx + sw, sy + 30, cx + sw, 530);
    ctx.closePath();
    var g = ctx.createLinearGradient(cx - sw, 0, cx + sw, 0);
    g.addColorStop(0, shade(s.outfit, -0.3)); g.addColorStop(0.45, shade(s.outfit, 0.12)); g.addColorStop(1, shade(s.outfit, -0.35));
    ctx.fillStyle = g; ctx.fill(); ink(ctx, 5);
    ctx.beginPath(); ctx.moveTo(cx - 48, sy - 20); ctx.lineTo(cx, sy + 70); ctx.lineTo(cx + 48, sy - 20); ctx.closePath(); paint(ctx, s.shirt, 4);
    if (s.toga) {
      ctx.beginPath(); ctx.moveTo(cx - sw * 0.7, sy + 6); ctx.quadraticCurveTo(cx, sy + 90, cx + sw * 0.55, 530); ctx.lineTo(cx + sw * 0.25, 530); ctx.quadraticCurveTo(cx - 10, sy + 120, cx - sw * 0.75, sy + 40); ctx.closePath();
      paint(ctx, s.shirt, 4);
    }
    if (s.collar) { ctx.beginPath(); ctx.ellipse(cx, sy - 8, 96, 34, 0, 0, Math.PI); ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 10; ctx.strokeStyle = s.collar; ctx.stroke(); }
    if (s.pendant) { ell(ctx, cx, sy + 44, 18, 22); paint(ctx, s.pendant, 4); glowDot(ctx, cx, sy + 44, 50, 'rgba(47,211,154,0.5)'); }
    if (s.medallion) { ctx.beginPath(); ctx.arc(cx, sy + 40, 20, 0, 7); paint(ctx, '#c0283c', 4); ctx.beginPath(); ctx.arc(cx, sy + 40, 9, 0, 7); paint(ctx, '#ffd76a', 3); }
    if (s.tie === 'bandana') { ctx.beginPath(); ctx.moveTo(cx - 54, sy - 22); ctx.lineTo(cx + 54, sy - 22); ctx.lineTo(cx, sy + 40); ctx.closePath(); paint(ctx, s.tieColor, 4); }
    if (s.tie === 'string') { ctx.beginPath(); ctx.moveTo(cx - 6, sy - 10); ctx.lineTo(cx - 14, sy + 60); ctx.moveTo(cx + 6, sy - 10); ctx.lineTo(cx + 14, sy + 60); ink(ctx, 4); ell(ctx, cx, sy - 6, 12, 9); paint(ctx, '#e9b44c', 3); }
    if (s.tie === 'cravat') { ell(ctx, cx, sy, 26, 18); paint(ctx, s.tieColor, 4); ctx.beginPath(); ctx.moveTo(cx - 14, sy + 10); ctx.lineTo(cx, sy + 60); ctx.lineTo(cx + 14, sy + 10); ctx.closePath(); paint(ctx, s.tieColor, 4); }
    if (s.tie === 'loose') {
      ctx.beginPath(); ctx.moveTo(cx - 12, sy + 6); ctx.lineTo(cx + 14, sy + 6); ctx.lineTo(cx + 30, sy + 110); ctx.lineTo(cx + 12, sy + 124); ctx.lineTo(cx - 2, sy + 108); ctx.closePath(); paint(ctx, s.tieColor, 4);
    }
    if (s.badge === 'star') {
      ctx.beginPath();
      for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 14 : 34; ctx.lineTo(cx + 110 + Math.cos(a) * r, sy + 80 + Math.sin(a) * r); }
      ctx.closePath(); paint(ctx, '#f2c14e', 4);
      glowDot(ctx, cx + 110, sy + 80, 60, 'rgba(255,210,90,0.4)');
    }
    if (s.badge === 'bars') { [0, 1].forEach(function (k) { ctx.beginPath(); ctx.rect(cx + 96, sy + 60 + k * 16, 46, 10); paint(ctx, '#e9c95a', 3); }); }
    if (s.gills) { ctx.strokeStyle = shade(s.skin, -0.35); ctx.lineWidth = 4; for (var gl = 0; gl < 3; gl++) { ctx.beginPath(); ctx.moveTo(cx - 40, sy - 70 + gl * 12); ctx.lineTo(cx - 22, sy - 74 + gl * 12); ctx.moveTo(cx + 40, sy - 70 + gl * 12); ctx.lineTo(cx + 22, sy - 74 + gl * 12); ctx.stroke(); } }
  }

  /* ---- headgear ---- */
  function gear(ctx, cx, cy, rx, ry, s, back) {
    var g = s.gear, c = s.gearColor, i, a;
    if (!g) return;
    var top = cy - ry * 0.62;
    if (back) {
      if (g === 'headdress') {
        for (i = 0; i < 13; i++) {
          a = -Math.PI / 2 + (i - 6) * 0.2;
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - 0.09) * 70, top + Math.sin(a - 0.09) * 70);
          ctx.quadraticCurveTo(cx + Math.cos(a) * 250, top + Math.sin(a) * 250, cx + Math.cos(a + 0.09) * 70, top + Math.sin(a + 0.09) * 70);
          paint(ctx, i % 3 === 0 ? '#c1272d' : (i % 2 ? c : '#17a37a'), 4);
        }
      }
      if (g === 'sunrays') {
        for (i = 0; i < 18; i++) {
          a = -Math.PI + i * Math.PI / 17;
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - 0.06) * 100, cy - 20 + Math.sin(a - 0.06) * 100); ctx.lineTo(cx + Math.cos(a) * (i % 2 ? 170 : 215), cy - 20 + Math.sin(a) * (i % 2 ? 170 : 215)); ctx.lineTo(cx + Math.cos(a + 0.06) * 100, cy - 20 + Math.sin(a + 0.06) * 100); ctx.closePath();
          paint(ctx, i % 2 ? '#ffd76a' : '#ffb347', 3);
        }
        glowDot(ctx, cx, cy - 30, 230, 'rgba(255,220,120,0.4)');
      }
      return;
    }
    if (g === 'stetson' || g === 'bowler') {
      var bw = g === 'stetson' ? rx * 2.15 : rx * 1.45;
      ell(ctx, cx, top + 6, bw, g === 'stetson' ? 28 : 16); paint(ctx, shade(c, -0.1), 5);
      ctx.beginPath();
      if (g === 'stetson') { ctx.moveTo(cx - rx * 0.95, top + 4); ctx.quadraticCurveTo(cx - rx * 0.9, top - 120, cx - 16, top - 98); ctx.quadraticCurveTo(cx, top - 80, cx + 16, top - 98); ctx.quadraticCurveTo(cx + rx * 0.9, top - 120, cx + rx * 0.95, top + 4); }
      else { ctx.moveTo(cx - rx * 0.92, top + 6); ctx.bezierCurveTo(cx - rx * 0.95, top - 110, cx + rx * 0.95, top - 110, cx + rx * 0.92, top + 6); }
      ctx.closePath(); ctx.fillStyle = shaded(ctx, cx, top - 50, rx, c); ctx.fill(); ink(ctx, 5);
      ctx.beginPath(); ctx.rect(cx - rx * 0.93, top - 20, rx * 1.86, 16); paint(ctx, s.band || '#222', 3);
      if (g === 'bowler') { ctx.beginPath(); ctx.moveTo(cx + 30, top - 66); ctx.lineTo(cx + 54, top - 50); ink(ctx, 3); }
    } else if (g === 'tophat') {
      ell(ctx, cx, top + 6, rx * 1.4, 18); paint(ctx, c, 5);
      ctx.beginPath(); ctx.rect(cx - rx * 0.78, top - 160, rx * 1.56, 166); ctx.fillStyle = shaded(ctx, cx, top - 90, rx, c); ctx.fill(); ink(ctx, 5);
      ell(ctx, cx, top - 160, rx * 0.78, 14); paint(ctx, shade(c, 0.12), 4);
      ctx.beginPath(); ctx.rect(cx - rx * 0.78, top - 30, rx * 1.56, 20); paint(ctx, s.band, 3);
    } else if (g === 'milcap') {
      ctx.beginPath(); ctx.moveTo(cx - rx * 1.0, top + 10); ctx.bezierCurveTo(cx - rx * 1.05, top - 90, cx + rx * 1.05, top - 90, cx + rx * 1.0, top + 10); ctx.closePath(); paint(ctx, c, 5);
      ctx.beginPath(); ctx.moveTo(cx - rx * 0.95, top + 8); ctx.quadraticCurveTo(cx, top + 50, cx + rx * 0.95, top + 8); ctx.closePath(); paint(ctx, shade(c, -0.35), 4);
      ctx.beginPath(); ctx.arc(cx, top - 34, 14, 0, 7); paint(ctx, '#e9c95a', 3);
    } else if (g === 'feathers') {
      for (i = -2; i <= 2; i++) {
        a = -Math.PI / 2 + i * 0.32;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - 0.1) * 60, top + Math.sin(a - 0.1) * 60); ctx.quadraticCurveTo(cx + Math.cos(a) * 190, top + Math.sin(a) * 190, cx + Math.cos(a + 0.1) * 60, top + Math.sin(a + 0.1) * 60);
        paint(ctx, i % 2 ? '#c1272d' : c, 4);
      }
      ctx.beginPath(); ctx.rect(cx - rx * 1.0, top - 8, rx * 2, 22); paint(ctx, '#f2c14e', 4);
    } else if (g === 'headdress') {
      ctx.beginPath(); ctx.rect(cx - rx * 1.05, top - 10, rx * 2.1, 28); paint(ctx, '#f2c14e', 4);
      ctx.beginPath(); ctx.arc(cx, top - 4, 24, 0, 7); paint(ctx, c, 4);
      ctx.beginPath(); ctx.arc(cx, top - 4, 10, 0, 7); paint(ctx, '#141014', 3);
    } else if (g === 'fin') {
      ctx.beginPath(); ctx.moveTo(cx - 60, top + 10);
      for (i = 0; i <= 6; i++) ctx.lineTo(cx - 60 + i * 20, top - (i % 2 ? 40 : 90) + Math.abs(i - 3) * 14);
      ctx.lineTo(cx + 60, top + 10); ctx.closePath(); paint(ctx, c, 4);
    } else if (g === 'wingedhelm') {
      [-1, 1].forEach(function (sd) {
        for (var f = 0; f < 3; f++) { ctx.beginPath(); ctx.moveTo(cx + sd * rx * 0.85, top + 10 + f * 12); ctx.quadraticCurveTo(cx + sd * (rx * 1.6 - f * 10), top - 80 + f * 30, cx + sd * (rx * 2.0 - f * 26), top - 30 + f * 26); ctx.quadraticCurveTo(cx + sd * rx * 1.3, top + 10 + f * 16, cx + sd * rx * 0.85, top + 30 + f * 12); ctx.closePath(); paint(ctx, '#f4efe6', 4); }
      });
      ctx.beginPath(); ctx.moveTo(cx - rx * 1.0, top + 22); ctx.bezierCurveTo(cx - rx * 1.05, top - 90, cx + rx * 1.05, top - 90, cx + rx * 1.0, top + 22); ctx.closePath(); ctx.fillStyle = shaded(ctx, cx, top - 40, rx, c); ctx.fill(); ink(ctx, 5);
    } else if (g === 'grapes' || g === 'laurel') {
      for (i = -5; i <= 5; i++) { ell(ctx, cx + i * rx * 0.19, top + 8 + Math.abs(i) * 5, 20, 11, i * 0.35); paint(ctx, i % 2 ? '#3f8f3a' : '#2f6b2a', 3); }
      if (g === 'grapes') [-1, 1].forEach(function (sd) {
        [[0, 0], [16, 4], [-6, 16], [10, 20], [2, 34]].forEach(function (p) { ctx.beginPath(); ctx.arc(cx + sd * (rx * 1.0 + p[0]), cy - ry * 0.25 + p[1], 13, 0, 7); paint(ctx, '#7b1fa2', 3); });
      });
    } else if (g === 'roses') {
      [[-rx * 0.85, top + 20], [-rx * 0.55, top - 8], [-rx * 1.05, top + 52]].forEach(function (p, k) {
        ctx.beginPath(); ctx.arc(cx + p[0], p[1], 22 - k * 3, 0, 7); paint(ctx, k === 1 ? '#ff5a8a' : '#d81b4f', 4);
        ctx.beginPath(); ctx.arc(cx + p[0], p[1], 9, 0.5, 5.5); ink(ctx, 3);
      });
    } else if (g === 'warhelm') {
      ctx.beginPath(); ctx.moveTo(cx - 20, top - 20); ctx.quadraticCurveTo(cx - 10, top - 200, cx + 120, top - 70); ctx.quadraticCurveTo(cx + 40, top - 100, cx + 30, top - 20); ctx.closePath(); paint(ctx, '#b3202a', 4);
      ctx.beginPath(); ctx.moveTo(cx - rx * 1.1, cy + ry * 0.4); ctx.lineTo(cx - rx * 1.1, top + 10); ctx.bezierCurveTo(cx - rx * 1.1, top - 110, cx + rx * 1.1, top - 110, cx + rx * 1.1, top + 10); ctx.lineTo(cx + rx * 1.1, cy + ry * 0.4); ctx.lineTo(cx + rx * 0.72, cy + ry * 0.4); ctx.lineTo(cx + rx * 0.72, top + 34); ctx.lineTo(cx - rx * 0.72, top + 34); ctx.lineTo(cx - rx * 0.72, cy + ry * 0.4); ctx.closePath();
      ctx.fillStyle = shaded(ctx, cx, top - 40, rx * 1.2, c); ctx.fill(); ink(ctx, 5);
    } else if (g === 'athenahelm') {
      ctx.beginPath(); ctx.moveTo(cx - 10, top - 50); ctx.quadraticCurveTo(cx, top - 210, cx + 120, top - 120); ctx.quadraticCurveTo(cx + 40, top - 130, cx + 34, top - 50); ctx.closePath(); paint(ctx, '#3a5aa0', 4);
      ctx.beginPath(); ctx.moveTo(cx - rx * 1.0, top - 10); ctx.bezierCurveTo(cx - rx * 1.0, top - 130, cx + rx * 1.0, top - 130, cx + rx * 1.0, top - 10); ctx.lineTo(cx + rx * 1.15, top + 6); ctx.lineTo(cx - rx * 1.0, top + 6); ctx.closePath();
      ctx.fillStyle = shaded(ctx, cx, top - 60, rx, c); ctx.fill(); ink(ctx, 5);
    } else if (g === 'crown') {
      ctx.beginPath(); ctx.moveTo(cx - rx * 0.92, top + 8);
      for (i = 0; i <= 8; i++) ctx.lineTo(cx - rx * 0.92 + i * rx * 0.23, top - (i % 2 ? 30 : 84));
      ctx.lineTo(cx + rx * 0.92, top + 8); ctx.closePath(); ctx.fillStyle = shaded(ctx, cx, top - 40, rx, c); ctx.fill(); ink(ctx, 5);
      [-2, 0, 2].forEach(function (k) { ctx.beginPath(); ctx.arc(cx + k * rx * 0.3, top - 14, 9, 0, 7); paint(ctx, '#c0283c', 3); });
    }
  }

  /* ---- specials ---- */
  function alien(ctx, cx, s, m) {
    var cy = 200;
    body(ctx, cx, { outfit: s.outfit, shirt: s.shirt }, true);
    ctx.beginPath(); ctx.rect(cx - 22, 300, 44, 80); paint(ctx, s.skin, 4);
    ctx.beginPath(); ctx.moveTo(cx, cy + 150);
    ctx.bezierCurveTo(cx - 70, cy + 140, cx - 130, cy + 20, cx - 128, cy - 60);
    ctx.bezierCurveTo(cx - 126, cy - 160, cx + 126, cy - 160, cx + 128, cy - 60);
    ctx.bezierCurveTo(cx + 130, cy + 20, cx + 70, cy + 140, cx, cy + 150);
    ctx.fillStyle = shaded(ctx, cx, cy - 30, 140, s.skin); ctx.fill(); ink(ctx, 6);
    var tilt = m.mouth === 'grit' ? 0.75 : (m.mouth === 'O' ? 0.3 : 0.55), h = m.mouth === 'O' ? 40 : (m.lid > 0.3 ? 22 : 32);
    [-1, 1].forEach(function (sd) {
      ell(ctx, cx + sd * 54, cy + 10, 50, h, sd * tilt); ctx.fillStyle = '#05070a'; ctx.fill(); ink(ctx, 4);
      ell(ctx, cx + sd * 54 - 14, cy - 4, 12, 7, sd * tilt); ctx.fillStyle = 'rgba(160,255,200,0.75)'; ctx.fill();
    });
    if (m.mouth === 'O') { ell(ctx, cx, cy + 108, 9, 12); paint(ctx, '#2a1a1a', 3); }
    else { ctx.beginPath(); ctx.moveTo(cx - 18, cy + 108); ctx.quadraticCurveTo(cx, cy + 108 + (m.mouth === 'smirk' ? 12 : (m.mouth === 'grit' ? -8 : 2)), cx + 18, cy + 106); ink(ctx, 4); }
  }
  function kraken(ctx, cx, s, m) {
    var cy = 200, i;
    ctx.lineCap = 'round';
    for (i = 0; i < 6; i++) {
      var sd = i % 2 ? 1 : -1, k = Math.floor(i / 2);
      ctx.beginPath(); ctx.moveTo(cx + sd * (60 + k * 30), 520);
      ctx.bezierCurveTo(cx + sd * (240 + k * 10), 420 - k * 40, cx + sd * (150 + k * 40), 250 - k * 40, cx + sd * (220 - k * 10), 140 - k * 30);
      ctx.lineWidth = 52 - k * 10; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = 42 - k * 10; ctx.strokeStyle = shade(s.skin, -0.1 + k * 0.08); ctx.stroke();
      for (var c = 0; c < 4; c++) { var t = 0.3 + c * 0.17; ell(ctx, cx + sd * (80 + k * 30 + t * 120), 480 - t * 300, 6, 5); ctx.fillStyle = '#e8b8f0'; ctx.fill(); }
    }
    ctx.beginPath(); ctx.moveTo(cx - 140, 520); ctx.bezierCurveTo(cx - 150, 330, cx - 160, cy + 40, cx - 150, cy - 40);
    ctx.bezierCurveTo(cx - 130, cy - 220, cx + 130, cy - 220, cx + 150, cy - 40); ctx.bezierCurveTo(cx + 160, cy + 40, cx + 150, 330, cx + 140, 520); ctx.closePath();
    ctx.fillStyle = shaded(ctx, cx, cy - 60, 180, s.skin); ctx.fill(); ink(ctx, 6);
    for (i = 0; i < 9; i++) { ell(ctx, cx - 90 + (i * 47 % 180), cy - 120 + (i * 31 % 90), 8 + i % 3 * 3, 6 + i % 2 * 3); ctx.fillStyle = shade(s.skin, 0.25); ctx.fill(); }
    [-1, 1].forEach(function (sd) {
      var ex = cx + sd * 72, ey = cy + 40, b = m.brow[sd < 0 ? 0 : 1];
      ell(ctx, ex, ey, 40, 34 * (m.big || 1)); paint(ctx, '#ffd84a', 5);
      ctx.fillStyle = '#120a06'; ctx.beginPath(); ctx.rect(ex - 22, ey - 6, 44, 12); ctx.fill();
      ctx.beginPath(); ctx.moveTo(ex - sd * 46, ey - 44 + b[0] * 0.8); ctx.quadraticCurveTo(ex, ey - 64 + (b[0] + b[1]) / 2, ex + sd * 44, ey - 44 + b[1] * 0.8);
      ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = shade(s.skin, -0.35); ctx.stroke();
    });
    mouth(ctx, cx, cy + 128, m.mouth, s, 1.1);
  }
  function hood(ctx, cx, s, m) {
    var cy = 210;
    ctx.beginPath(); ctx.moveTo(cx, cy - 170); ctx.bezierCurveTo(cx - 150, cy - 140, cx - 140, cy + 100, cx - 230, 530); ctx.lineTo(cx + 230, 530);
    ctx.bezierCurveTo(cx + 140, cy + 100, cx + 150, cy - 140, cx, cy - 170); ctx.closePath();
    var g = ctx.createLinearGradient(0, cy - 170, 0, 530); g.addColorStop(0, '#3a3a52'); g.addColorStop(1, '#14121f');
    ctx.fillStyle = g; ctx.fill(); ink(ctx, 6);
    ell(ctx, cx, cy + 10, 78, 96); ctx.fillStyle = '#05040a'; ctx.fill(); ink(ctx, 4);
    [-1, 1].forEach(function (sd) {
      var h = m.mouth === 'O' ? 14 : (m.lid > 0.3 ? 5 : 9);
      ctx.save(); ctx.translate(cx + sd * 30, cy); ctx.rotate(m.slant ? sd * -0.4 : 0);
      ell(ctx, 0, 0, 16, h); ctx.fillStyle = '#9ff0ff'; ctx.fill(); ctx.restore();
      glowDot(ctx, cx + sd * 30, cy, 46, 'rgba(84,214,255,0.7)');
    });
    if (m.mouth === 'smirk' || m.mouth === 'grit') { ctx.beginPath(); ctx.moveTo(cx - 24, cy + 56); ctx.quadraticCurveTo(cx, cy + 56 + (m.mouth === 'smirk' ? 14 : -10), cx + 24, cy + 52); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(159,240,255,0.7)'; ctx.stroke(); }
  }

  /* A dealer (or the player) as a cartoon bust on a transparent 512 x 512 canvas. */
  A.personCanvas = function (kind, mood, opts) {
    opts = opts || {};
    var c = canvas(512, 512), ctx = c.getContext('2d'), s = SPECS[kind] || SPECS.cowboy, m = MOOD[mood] || MOOD.neutral;
    var cx = 256;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (opts.boss) glowDot(ctx, cx, 230, 260, 'rgba(255,120,60,0.28)');
    if (s.special === 'alien') { alien(ctx, cx, s, m); return c; }
    if (s.special === 'kraken') { kraken(ctx, cx, s, m); return c; }
    if (s.special === 'hood') { hood(ctx, cx, s, m); return c; }
    var female = !!s.female, cy = 222, rx = female ? 76 : 84, ry = female ? 92 : 98;
    if (s.bolts) [-1, 1].forEach(function (sd) { ctx.fillStyle = '#fff3a6'; glowDot(ctx, cx + sd * 196, 250, 110, 'rgba(255,230,120,0.6)'); A.EMBLEMS[7](ctx, cx + sd * 196, 250, 70); });
    if (s.spear) { ctx.beginPath(); ctx.moveTo(cx + 196, 520); ctx.lineTo(cx + 180, 70); ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = '#8a6a2a'; ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + 180, 20); ctx.lineTo(cx + 160, 86); ctx.lineTo(cx + 198, 86); ctx.closePath(); paint(ctx, '#d9d9e0', 4); }
    gear(ctx, cx, cy, rx, ry, s, true);
    hairBack(ctx, cx, cy, rx, ry, s);
    body(ctx, cx, s, female);
    ctx.beginPath(); ctx.rect(cx - 36, cy + 50, 72, 110); ctx.fillStyle = shade(s.skin, -0.18); ctx.fill(); ink(ctx, 5);
    ctx.fillStyle = shade(s.skin, -0.3); ctx.beginPath(); ctx.ellipse(cx, cy + 96, 34, 14, 0, 0, Math.PI); ctx.fill();
    [-1, 1].forEach(function (sd) {
      if (s.finEars) { ctx.beginPath(); ctx.moveTo(cx + sd * rx * 0.9, cy - 20); ctx.lineTo(cx + sd * (rx + 60), cy - 50); ctx.lineTo(cx + sd * (rx + 40), cy + 10); ctx.lineTo(cx + sd * (rx + 56), cy + 40); ctx.lineTo(cx + sd * rx * 0.9, cy + 30); ctx.closePath(); paint(ctx, s.gearColor || s.skin, 4); }
      else { ell(ctx, cx + sd * rx * 0.98, cy + 4, 18, 28); paint(ctx, shade(s.skin, -0.05), 5); }
      if (s.earrings) { ctx.beginPath(); ctx.arc(cx + sd * rx * 0.98, cy + 40, 10, 0, 7); paint(ctx, s.earrings, 3); }
    });
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.bezierCurveTo(cx + rx * 1.1, cy - ry, cx + rx * 1.06, cy + ry * 0.4, cx + rx * (female ? 0.62 : 0.78), cy + ry * 0.82);
    ctx.quadraticCurveTo(cx, cy + ry * (female ? 1.12 : 1.1), cx - rx * (female ? 0.62 : 0.78), cy + ry * 0.82);
    ctx.bezierCurveTo(cx - rx * 1.06, cy + ry * 0.4, cx - rx * 1.1, cy - ry, cx, cy - ry);
    ctx.closePath();
    ctx.fillStyle = shaded(ctx, cx, cy - 10, rx * 1.15, s.skin); ctx.fill();
    if (m.green) { ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(110,200,90,0.28)'; ctx.fillRect(cx - rx * 1.2, cy - ry * 0.2, rx * 2.4, ry * 1.4); ctx.restore(); }
    ink(ctx, 6);
    if (s.unseen) {                                           // the traveller: a face in the shadow of the hat, left to the imagination
      var dark = ctx.createLinearGradient(0, cy - ry * 0.5, 0, cy + ry * 1.05); dark.addColorStop(0, '#1c1114'); dark.addColorStop(0.62, '#3a2724'); dark.addColorStop(1, shade(s.skin, -0.3));
      ctx.fillStyle = dark; ctx.fill(); ink(ctx, 6);
      if (opts.redNose) { glowDot(ctx, cx, cy + ry * 0.22, 26 + 14 * opts.redNose, 'rgba(255,70,50,' + (0.25 + 0.5 * opts.redNose) + ')'); [-1, 1].forEach(function (sd) { glowDot(ctx, cx + sd * rx * 0.52, cy + ry * 0.36, 26, 'rgba(255,90,80,' + (opts.blush || 0) * 0.6 + ')'); }); }
      hairFront(ctx, cx, cy, rx, ry, s); gear(ctx, cx, cy, rx, ry, s, false);
      return c;
    }
    if (s.paint) { ctx.fillStyle = s.paint; [-1, 1].forEach(function (sd) { for (var k = 0; k < 2; k++) { ctx.beginPath(); ctx.rect(cx + sd * rx * 0.48 - 14, cy + 30 + k * 16, 28, 7); ctx.fill(); } }); }
    if (s.paintBand) { ctx.save(); ell(ctx, cx, cy, rx * 1.05, ry); ctx.clip(); ctx.fillStyle = s.paintBand; ctx.fillRect(cx - rx * 1.2, cy - 44, rx * 2.4, 50); ctx.restore(); }
    var blush = Math.max(s.blush || 0, m.blush || 0, opts.blush || 0);
    if (blush) [-1, 1].forEach(function (sd) { ctx.save(); ctx.globalAlpha = blush; ell(ctx, cx + sd * rx * 0.55, cy + ry * 0.3, 24, 14); ctx.fillStyle = '#ff6a6a'; ctx.fill(); ctx.restore(); });
    if (s.scar) { ctx.beginPath(); ctx.moveTo(cx + rx * 0.35, cy - ry * 0.35); ctx.lineTo(cx + rx * 0.62, cy + ry * 0.2); ctx.lineWidth = 4; ctx.strokeStyle = '#8a3a2a'; ctx.stroke(); }
    facialHair(ctx, cx, cy, rx, ry, s.facial, s.facialColor || s.hair);
    var ey = cy - ry * 0.02, dx = rx * 0.4, ew = rx * 0.25, eh = ry * 0.17;
    if (s.shades) {
      [-1, 1].forEach(function (sd) { A.rr(ctx, cx + sd * dx - ew * 1.25, ey - eh * 1.1, ew * 2.5, eh * 2.2, 10); paint(ctx, '#0b0b0e', 4); });
      ctx.beginPath(); ctx.moveTo(cx - dx + ew * 1.2, ey - eh * 0.4); ctx.lineTo(cx + dx - ew * 1.2, ey - eh * 0.4); ink(ctx, 5);
      [-1, 1].forEach(function (sd) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(cx + sd * dx - ew * 0.9, ey - eh * 0.7, ew * 0.5, eh * 0.4); });
    } else {
      eye(ctx, cx - dx, ey, ew, eh, s, m, -1);
      eye(ctx, cx + dx, ey, ew, eh, s, m, 1);
    }
    if (female) [-1, 1].forEach(function (sd) { for (var l = 0; l < 3; l++) { ctx.beginPath(); ctx.moveTo(cx + sd * (dx + ew * (0.3 + l * 0.3)), ey - eh * 0.95); ctx.lineTo(cx + sd * (dx + ew * (0.5 + l * 0.38)), ey - eh * 1.45); ink(ctx, 3); } });
    brows(ctx, cx, ey, dx, ew, eh, shade(s.facial === 'bigbeard' ? s.facialColor : (s.hair || '#2a1a10'), -0.1), m);
    if (s.monocle) { ctx.beginPath(); ctx.arc(cx + dx, ey, ew * 1.35, 0, 7); ctx.lineWidth = 5; ctx.strokeStyle = '#d9b24a'; ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + dx + ew * 1.3, ey + 10); ctx.quadraticCurveTo(cx + dx + ew * 2, ey + 90, cx + dx + ew * 1.4, ey + 160); ctx.lineWidth = 2; ctx.stroke(); }
    var ny = cy + ry * 0.26;
    if (opts.redNose) { ctx.beginPath(); ctx.arc(cx, ny, 16 + opts.redNose * 8, 0, 7); ctx.fillStyle = shaded(ctx, cx, ny, 22, opts.redNose > 0.5 ? '#e0453a' : '#e88a70'); ctx.fill(); ink(ctx, 4); }
    else { ctx.beginPath(); ctx.moveTo(cx - 4, cy + ry * 0.02); ctx.quadraticCurveTo(cx - 20, ny + 4, cx - 4, ny + 10); ctx.quadraticCurveTo(cx + 10, ny + 14, cx + 16, ny + 2); ink(ctx, 4); }
    var my = cy + ry * 0.55;
    if (s.lips && (m.mouth === 'flat' || m.mouth === 'smirk')) {
      ctx.beginPath(); ctx.moveTo(cx - 24, my); ctx.quadraticCurveTo(cx - 10, my - 10, cx, my - 4); ctx.quadraticCurveTo(cx + 10, my - 10, cx + 24, my + (m.mouth === 'smirk' ? -6 : 0)); ctx.quadraticCurveTo(cx, my + 16, cx - 24, my); ctx.closePath(); paint(ctx, s.lips, 3);
    } else mouth(ctx, cx, my, m.mouth, s, female ? 0.8 : 1);
    if (s.fangs) [-1, 1].forEach(function (sd) { ctx.beginPath(); ctx.moveTo(cx + sd * 12, my + 2); ctx.lineTo(cx + sd * 18, my + 22); ctx.lineTo(cx + sd * 24, my + 2); ctx.closePath(); paint(ctx, '#fffdf2', 2.5); });
    mustache(ctx, cx, cy + ry * 0.42, s.facial, s.facialColor || s.hair);
    hairFront(ctx, cx, cy, rx, ry, s);
    gear(ctx, cx, cy, rx, ry, s, false);
    return c;
  };

  /* The player, by how drunk they are: 0 sober, 1 buzzed, 2 tipsy, 3 drunk, 4 hammered. */
  A.playerCanvas = function (level) {
    var moods = ['neutral', 'happy', 'tipsy', 'drunk', 'wasted'];
    return A.personCanvas('gambler', moods[level] || 'neutral', { redNose: [0, 0.2, 0.5, 0.8, 1][level] || 0, blush: [0, 0.2, 0.45, 0.65, 0.8][level] });
  };

  /* The logo printed on the felt. */
  A.feltDecalCanvas = function (worldId) {
    var w = D.WORLDS[worldId - 1], c = canvas(1024, 512), ctx = c.getContext('2d');
    var cx = 512, cy = 256, col = w.pal.accent;
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.lineWidth = 10; ell(ctx, cx, cy, 470, 220); ctx.stroke();
    ctx.lineWidth = 4; ell(ctx, cx, cy, 440, 198); ctx.stroke();
    A.EMBLEMS[worldId](ctx, cx, cy, 78);
    ctx.font = '700 64px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    function arc(text, radius, top) {
      var chars = text.split(''), spread = 0.052, start = -((chars.length - 1) * spread) / 2;
      chars.forEach(function (ch, i) {
        var a = start + i * spread;
        ctx.save();
        if (top) { ctx.translate(cx + Math.sin(a) * radius * 2.1, cy - Math.cos(a) * radius); ctx.rotate(a); }
        else { ctx.translate(cx - Math.sin(a) * radius * 2.1, cy + Math.cos(a) * radius); ctx.rotate(-a); }
        ctx.fillText(ch, 0, 0); ctx.restore();
      });
    }
    void arc;
    ctx.font = '700 58px Georgia, serif';
    ctx.fillText('M Y   L U C K Y   C A R D', cx, cy - 128);
    ctx.font = '700 34px Georgia, serif';
    ctx.fillText(w.name.toUpperCase().split('').join(' '), cx, cy + 136);
    return c;
  };

  /* A round world medallion for the map. */
  A.medallionCanvas = function (worldId, locked) {
    var w = D.WORLDS[worldId - 1], c = canvas(160, 160), ctx = c.getContext('2d');
    ctx.beginPath(); ctx.arc(80, 80, 70, 0, 7);
    ctx.fillStyle = shaded(ctx, 80, 80, 70, locked ? '#3a3330' : w.pal.back); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = locked ? '#5a5350' : w.pal.accent; ctx.stroke(); ink(ctx, 4);
    ctx.fillStyle = locked ? '#7a7370' : w.pal.back2; ctx.strokeStyle = ctx.fillStyle;
    if (locked) {
      ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(80, 70, 18, Math.PI, 0); ctx.stroke();
      A.rr(ctx, 56, 68, 48, 38, 6); ctx.fill();
    } else A.EMBLEMS[worldId](ctx, 80, 80, 38);
    return c;
  };
})(window);
