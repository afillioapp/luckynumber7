/* My Lucky Card — the WebGL table: camera, card sprites, lighting, particles, post-processing.
   The scene never decides anything: it lays cards out from the engine's snapshots. */
(function (root) {
  'use strict';
  var G = root.MLC.GLX, M = G.M, A = root.MLC.Art, D = root.MLC.Data;
  var S = root.MLC.Scene = {};

  var gl, canvas, W = 1, H = 1, cssW = 1, cssH = 1;
  var progs = {}, tex = {}, cardTex = {}, fbo = {};
  var view = M.create(), proj = M.create(), vp = M.create(), tmp = M.create(), ortho = M.create();
  var pitch = 52 * Math.PI / 180, fov = 34 * Math.PI / 180, camDist = 12, eye = [0, 8, 8];
  var theme = null, time = 0;
  var cards = {}, extras = [], particles = [], pbuf = null, pvao = null, pdata = new Float32Array(900 * 9);
  var st = { drunk: 0, drunkT: 0, fade: 1, fadeT: 0, fadeRate: 2, flash: [0, 0, 0], shake: 0, mode: 'title', dealerShow: 0, dealerShowT: 0, dealerPulse: 0 };
  var inter = { mode: 'none', selSlot: -1, selPair: -1, pairColor: [1, 0.25, 0.2], hoverUid: null, targets: null, locked: -1 };
  var highlight = null, layout = null, ambientAcc = 0;

  var CARD_W = 0.96, CARD_H = CARD_W * 420 / 300;
  var TABLE = { hx: 5.75, hz: 3.5, r: 1.7 };
  var PLAYER_Z = 1.72, BOARD_Z = -0.3, DEALER_Z = -2.15;
  var DECK = { x: 4.5, z: -1.75 };
  S.TABLE = TABLE;

  S.init = function (cv) {
    canvas = cv;
    gl = G.init(cv);
    if (!gl) return false;
    // Browsers (Safari especially) can take the GPU away from a page: in background tabs, after sleep,
    // or under memory pressure. Keep the page alive and rebuild everything when the GPU comes back.
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); st.lost = true; });
    cv.addEventListener('webglcontextrestored', function () { st.lost = false; restoreGL(); });
    buildGL();
    return true;
  };
  function wipe(o) { for (var k in o) delete o[k]; }
  function restoreGL() {
    gl = G.init(canvas);
    if (!gl) return;
    [progs, tex, cardTex, backdropTex, dealerTex, decalTex, drinkTex, chipTex, homeTexs, fishTexs].forEach(wipe);
    fbo = {};
    buildGL();
    if (theme) {
      theme.backdrop = backdropFor(theme.world);
      if (!decalTex[theme.worldId]) decalTex[theme.worldId] = G.tex(A.feltDecalCanvas(theme.worldId));
      theme.decal = decalTex[theme.worldId];
      if (theme.kind) theme.dealer = dealerFor(theme.kind, theme.mood || 'neutral', theme.boss);
    }
    extras.forEach(function (e) {
      if (e.kind === 'drink') { drinkTex[e.id] = drinkTex[e.id] || G.tex(A.drinkCanvas(D.DRINKS[e.id].icon, 2)); e.tex = drinkTex[e.id]; }
      else if (e.n !== undefined) e.tex = chipStack(e.n, e.color).tex;
    });
  }
  function buildGL() {
    progs.sprite = G.program(G.SH.spriteVS, G.SH.spriteFS, 'sprite');
    progs.table = G.program(G.SH.spriteVS, G.SH.tableFS, 'table');
    progs.backdrop = G.program(G.SH.screenVS, G.SH.backdropFS, 'backdrop');
    progs.particle = G.program(G.SH.particleVS, G.SH.particleFS, 'particle');
    progs.bright = G.program(G.SH.screenVS, G.SH.brightFS, 'bright');
    progs.blur = G.program(G.SH.screenVS, G.SH.blurFS, 'blur');
    progs.final = G.program(G.SH.screenVS, G.SH.finalFS, 'final');
    tex.shadow = G.tex(A.shadowCanvas());
    tex.glow = G.tex(A.glowCanvas());
    pvao = gl.createVertexArray();
    gl.bindVertexArray(pvao);
    pbuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
    gl.bufferData(gl.ARRAY_BUFFER, pdata.byteLength, gl.DYNAMIC_DRAW);
    var stride = 9 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 16);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 32);
    gl.bindVertexArray(null);
    S.resize();
  }

  S.resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssW = canvas.clientWidth || window.innerWidth;
    cssH = canvas.clientHeight || window.innerHeight;
    W = Math.max(2, Math.round(cssW * dpr));
    H = Math.max(2, Math.round(cssH * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    G.freeFbo(fbo.scene); G.freeFbo(fbo.a); G.freeFbo(fbo.b);
    fbo.scene = G.fbo(W, H);
    var bw = Math.max(2, W >> 2), bh = Math.max(2, H >> 2);
    fbo.a = G.fbo(bw, bh);
    fbo.b = G.fbo(bw, bh);
    fitCamera();
  };

  function setCamera(d, shift) {
    eye = [0, d * Math.sin(pitch), d * Math.cos(pitch) + 0.0];
    M.lookAt(view, eye, [0, 0, 0], [0, 1, 0]);
    M.persp(proj, fov, W / H, 0.1, 200);
    proj[9] = -shift;
    M.mul(vp, proj, view);
  }
  function ndc(x, y, z) {
    var p = M.xf(vp, x, y, z);
    return [p[0] / p[3], p[1] / p[3]];
  }
  /* Pull the camera back until the table fits the window, then slide the picture down
     so the top of the screen is left for the room and the dealer. */
  function fitCamera() {
    var lo = 3, hi = 80, i, d;
    for (i = 0; i < 26; i++) {
      d = (lo + hi) / 2;
      setCamera(d, 0);
      var ax = Math.abs(ndc(5.6, 0, 0.9)[0]);
      var span = ndc(0, 0, -TABLE.hz)[1] - ndc(0, 0, PLAYER_Z + 0.72)[1];
      if (ax <= 0.985 && span <= 1.10) hi = d; else lo = d;
    }
    camDist = hi;
    setCamera(camDist, 0);
    var fy = ndc(0, 0, -TABLE.hz)[1];
    var shift = 0.38 - fy;
    var ny = ndc(0, 0, PLAYER_Z + 0.72)[1] + shift;
    if (ny < -0.72) shift += (-0.72 - ny);
    setCamera(camDist, shift);
    M.ortho(ortho, 0, W, 0, H);
  }

  /* World point -> CSS pixels from the top-left. */
  S.project = function (x, y, z) {
    var p = ndc(x, y, z);
    return { x: (p[0] * 0.5 + 0.5) * cssW, y: (1 - (p[1] * 0.5 + 0.5)) * cssH };
  };
  S.pairAnchor = function (p) { return S.project((p - 1) * 2.7, 0, PLAYER_Z + 0.86); };
  S.prizeSpot = function () { var p = S.project(-2.3, 1.5, -3.2); return { x: p.x, y: p.y, size: p.y - S.project(-2.3, 2.7, -3.2).y }; };
  /* Where the five shared cards lie, on screen. */
  S.boardBox = function () { var w = 2.65, a = S.project(-w, 0, BOARD_Z - CARD_H / 2), b = S.project(w, 0, BOARD_Z + CARD_H / 2), c = S.project(-w, 0, BOARD_Z + CARD_H / 2); return { left: c.x, top: a.y, width: b.x - c.x, height: b.y - a.y }; };
  S.slotBox = function (slot) { var x = playerPos(slot).x, a = S.project(x - CARD_W / 2, 0, PLAYER_Z - CARD_H / 2), b = S.project(x + CARD_W / 2, 0, PLAYER_Z + CARD_H / 2); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: b.x - a.x, h: b.y - a.y }; };
  S.pairBox = function (p) { var x = (p - 1) * 2.7, a = S.project(x, 0, PLAYER_Z - CARD_H / 2), b = S.project(x, 0, PLAYER_Z + CARD_H / 2); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, size: b.y - a.y }; };
  S.anchor = function (name) {
    if (name === 'dicky') return S.project(DICKY.x, 1.2, DICKY.z);
    if (name === 'muck') return S.project(-4.55, 0, 0.82);
    if (name === 'deck') return S.project(DECK.x, 0, DECK.z + 0.9);
    if (name === 'dealer') return S.project(0, 0, DEALER_Z - 0.95);
    if (name === 'board') return S.project(0, 0.3, BOARD_Z);
    if (name === 'far') return S.project(0, 0, -TABLE.hz);
    return S.project(0, 0, 0);
  };

  /* ---------- theme ---------- */
  var backdropTex = {}, dealerTex = {};
  S.setTheme = function (world, info) {
    var key = world.key, pal = world.pal;
    theme = {
      world: world, worldId: world.id, key: key, pal: pal, fx: A.BACKDROP_FX[key], backdrop: backdropFor(world),
      felt: A.rgb(pal.felt), felt2: A.rgb(pal.felt2), rail: A.rgb(pal.rail), rail2: A.rgb(pal.rail2),
      accent: A.rgb(pal.accent), light: A.rgb(pal.light), glow: A.rgb(pal.glow), dealer: null,
      leather: A.rgb(pal.leather || pal.rail2), metal: A.rgb(pal.metal || pal.accent)
    };
    if (!decalTex[world.id]) decalTex[world.id] = G.tex(A.feltDecalCanvas(world.id));
    theme.decal = decalTex[world.id];
    if (info) {
      theme.kind = A.dealerKind(info);
      theme.boss = info.boss;
      theme.mood = 'neutral';
      theme.dealer = dealerFor(theme.kind, 'neutral', info.boss);
      st.dealerShowT = 1;
    } else st.dealerShowT = 0;
  };
  var decalTex = {};
  /* Lays a saloon's colour over a painting: fully below `from`, not at all above `to` (0 = top, 1 = bottom). */
  function tinted(src, color, amount, from, to) {
    var cv = document.createElement('canvas'), c = cv.getContext('2d'), w = cv.width = src.width, h = cv.height = src.height, g = c.createLinearGradient(0, h * to, 0, h * from), rgb = A.rgb(color).map(function (v) { return Math.round(v * 255); }).join(',');
    g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(1, 'rgba(' + rgb + ',' + amount + ')');
    c.drawImage(src, 0, 0); c.globalCompositeOperation = 'color'; c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in'; c.drawImage(src, 0, 0);
    return cv;
  }
  function backdropFor(world) {
    var look = world.look, key = look ? 'saloon' : world.key, src;
    if (look && backdropTex.saloonId !== look.id) { if (backdropTex.saloon) gl.deleteTexture(backdropTex.saloon); backdropTex.saloon = null; backdropTex.saloonId = look.id; }
    if (!backdropTex[key]) { src = A.backdropCanvas(world.key); backdropTex[key] = G.tex(look ? tinted(src, look.wall, 0.42, 0.01, 0) : src, { mip: false }); }
    return backdropTex[key];
  }
  function dealerFor(kind, mood, boss) {
    var look = theme.world.look, dk = kind + '@' + mood + (boss ? '!' : '') + (look ? look.id : '');
    if (!dealerTex[dk]) { var who = A.personCanvas(kind, mood, { boss: boss }); dealerTex[dk] = G.tex(look ? tinted(who, look.cloth, 0.85, 0.86, 0.72) : who); }
    return dealerTex[dk];
  }
  /* neutral | smug (he won) | mad (you won) | shock (a big hit) */
  S.setDealerMood = function (mood) {
    if (!theme || !theme.kind || theme.mood === mood) return;
    theme.mood = mood;
    theme.dealer = dealerFor(theme.kind, mood, theme.boss);
    st.dealerPulse = Math.max(st.dealerPulse, 0.6);
  };
  var dealerRect = null;   /* where the dealer was drawn, in CSS pixels, for the speech bubble */
  S.dealerRect = function () { return dealerRect; };
  S.setMode = function (m) { st.mode = m; };
  S.setDrunk = function (v) { st.drunkT = Math.max(0, Math.min(1, v)); };
  S.flash = function (r, g, b) { st.flash = [r, g, b]; };
  S.shake = function (a) { st.shake = Math.max(st.shake, a); };
  S.dealerPulse = function () { st.dealerPulse = 1; };
  S.fadeTo = function (v, dur) {
    st.fadeT = v;
    st.fadeRate = 1 / Math.max(0.05, dur || 0.4);
    return new Promise(function (res) { setTimeout(res, ((dur || 0.4) * 1000 + 30) / S.timeScale); });
  };
  S.wait = function (sec) { return new Promise(function (res) { setTimeout(res, sec * 1000 / S.timeScale); }); };

  /* ---------- card sprites ---------- */
  /* Every world has its own (customizable) deck, so faces and backs are keyed by world; a deck edit frees them all. */
  var cardVer = 0;
  function texFor(key) {
    if (cardVer !== A.deckVersion()) {
      for (var k in cardTex) G.freeTex(cardTex[k]);
      wipe(cardTex);
      cardVer = A.deckVersion();
    }
    var w = theme ? theme.worldId : 1, ck = key + '@' + w;
    if (!cardTex[ck]) cardTex[ck] = G.tex(A.cardCanvas(key, w));
    return cardTex[ck];
  }
  function isBackKey(k) { var c = k.charAt(0); return c === 'B' || c === 'H'; }
  function spawn(uid, from) {
    var c = {
      uid: uid, x: from.x, y: 0.1, z: from.z, tx: from.x, ty: 0, tz: from.z, ry: 0, tRy: 0, rx: 0, tRx: 0,
      s: 0.85, ts: 1, flip: 1, tflip: 1, sq: 1, sqT: 1, key: null, face: null, pending: null, back: 'B',
      glow: [1, 1, 1], glowA: 0, tGlowA: 0, dim: 0, tDim: 0, alpha: 1, delay: 0, scramble: null, scrT: 0,
      lift: 0, tLift: 0, zone: 'deck', idx: 0, dying: false, m: M.create(), sheen: 0
    };
    cards[uid] = c;
    return c;
  }
  function setKey(c, key) {
    if (!key || c.key === key) return;
    var old = c.key;
    c.key = key;
    c.scramble = null;
    if (isBackKey(key)) { c.back = key; c.tflip = 1; return; }
    var front = key;
    if (key.charAt(0) === 'Z') {
      c.scramble = +key.replace('+L', '').split(':')[1];
      front = 'F:' + c.scramble + ':' + Math.floor(Math.random() * 4);
    }
    if (old && !isBackKey(old) && c.flip < 0.5 && c.face && c.face !== front && !c.scramble) { c.pending = front; c.sqT = 0; }
    else c.face = front;
    c.tflip = 0;
  }

  function playerPos(slot) {
    var p = slot >> 1, side = slot & 1;
    return { x: (p - 1) * 2.7 + (side ? 0.5 : -0.5), z: PLAYER_Z, s: 1, ry: side ? -0.035 : 0.035 };
  }
  function boardPos(j) { return { x: (j - 2) * 1.06, z: BOARD_Z, s: 0.96, ry: 0 }; }
  function dealerPos(groups, gi, ci, pairs) {
    var total = 0, i;
    for (i = 0; i < groups.length; i++) total += groups[i].length;
    var sc = total > 4 ? 0.7 : 0.9, step = CARD_W * sc * 1.04, gap = pairs ? step * 0.42 : 0;
    var width = total * step + (groups.length - 1) * gap, x = -width / 2 + step / 2;
    for (i = 0; i < gi; i++) x += groups[i].length * step + gap;
    x += ci * step;
    return { x: x, z: DEALER_Z, s: sc, ry: 0 };
  }
  function muckPos(m, ci) { return { x: -4.55 + (ci ? 0.34 : -0.34), z: -0.95 + m * 1.0, s: 0.6, ry: (m ? 0.06 : -0.05) + (ci ? 0.03 : -0.03) }; }

  /* Lay the table out from an engine snapshot. New cards fly in from the deck. */
  S.sync = function (snap, opts) {
    opts = opts || {};
    if (!snap || !snap.player) return;
    layout = snap;
    var seen = {}, n = 0, step = opts.stagger || 0;
    function place(uid, pos, zone, idx) {
      if (uid === null || uid === undefined) return;
      var c = cards[uid];
      if (!c) { c = spawn(uid, opts.from || DECK); c.delay = n * step + (opts.delay || 0); n++; }
      else if (opts.staggerAll) { c.delay = n * step; n++; }
      c.dying = false;
      c.tx = pos.x; c.tz = pos.z; c.ts = pos.s; c.tRy = pos.ry; c.ty = 0;
      c.zone = zone; c.idx = idx;
      setKey(c, snap.faces[uid]);
      seen[uid] = true;
    }
    var i, j;
    for (i = 0; i < 6; i++) place(snap.player[i], playerPos(i), 'player', i);
    for (i = 0; i < snap.dealer.length; i++) for (j = 0; j < snap.dealer[i].length; j++) place(snap.dealer[i][j], dealerPos(snap.dealer, i, j, snap.dealerPairs), 'dealer', i * 10 + j);
    for (i = 0; i < snap.board.length; i++) place(snap.board[i], boardPos(i), 'board', i);
    for (i = 0; i < snap.muck.length; i++) for (j = 0; j < snap.muck[i].length; j++) place(snap.muck[i][j], muckPos(i, j), 'muck', i * 2 + j);
    for (var uid in cards) {
      if (!seen[uid] && !cards[uid].dying && !cards[uid].deco) {
        var c = cards[uid];
        c.dying = true; c.tx = DECK.x; c.tz = DECK.z; c.ts = 0.8; c.tflip = 1; c.tGlowA = 0;
      }
    }
  };
  /* Sweep everything back to the deck. */
  S.clearTable = function () {
    var n = 0;
    for (var uid in cards) {
      var c = cards[uid];
      if (c.deco) continue;
      c.dying = true; c.tx = DECK.x; c.tz = DECK.z; c.ts = 0.8; c.tflip = 1; c.tGlowA = 0; c.tDim = 0; c.delay = n * 0.025; n++;
    }
    highlight = null; layout = null;
    inter.locked = -1;
    return S.wait(0.45 + n * 0.025);
  };
  S.hasCards = function () { for (var k in cards) if (!cards[k].deco) return true; return false; };

  /* Decorative fan for the title screen: a heart straight flush around the lucky seven. */
  S.titleCards = function (on) {
    var k, i;
    for (k in cards) if (cards[k].deco) delete cards[k];
    if (!on) return;
    var ranks = [5, 6, 7, 8, 9];
    for (i = 0; i < 5; i++) {
      var c = spawn('deco' + i, { x: 0, z: 0.4 });
      c.deco = true; c.delay = 0.35 + i * 0.09;
      var a = (i - 2) * 0.2;
      c.tx = Math.sin(a) * 3.1; c.tz = 0.72 - Math.cos(a) * 1.5; c.tRy = -a * 0.9;
      c.ts = i === 2 ? 1.36 : 1.12; c.ty = i === 2 ? 0.5 : 0.05 + (2 - Math.abs(i - 2)) * 0.06;
      c.tRx = 0.32;
      if (i === 2) { c.tGlowA = 0.55; c.glow = [1, 0.62, 0.22]; c.sheen = 0.6; }
      setKey(c, i === 2 ? 'L:7' : 'F:' + ranks[i] + ':1');
    }
  };

  S.setInteract = function (o) { for (var k in o) inter[k] = o[k]; };
  S.setHighlight = function (uids, color) { highlight = uids ? { uids: uids, color: color || [1, 0.8, 0.3] } : null; };
  S.cardPos = function (uid) { var c = cards[uid]; return c ? { x: c.x, y: c.y + 0.2, z: c.z } : null; };
  S.slotPos = function (slot) { var p = playerPos(slot); return { x: p.x, y: 0.2, z: p.z }; };
  S.kick = function (uid, amt) { var c = cards[uid]; if (c) { c.y += amt || 0.5; } };

  /* ---------- extras: drinks standing on the table ---------- */
  var drinkTex = {};
  S.setDrinks = function (ids) {
    extras = extras.filter(function (e) { return e.kind !== 'drink'; });
    ids.forEach(function (id, i) {
      var d = D.DRINKS[id];
      if (!drinkTex[id]) drinkTex[id] = G.tex(A.drinkCanvas(d.icon, 2));
      extras.push({ kind: 'drink', id: id, tex: drinkTex[id], x: 3.55 + i * 0.66, z: 0.55 - i * 0.12, w: 0.72, h: 0.96, s: 0, born: time });
    });
  };
  /* Chips on the felt: your winnings grow toward the target, the house keeps a bank. */
  var chipTex = {};
  var CHIP_COLORS = ['#c1272d', '#1f5fbf', '#2f8f3a', '#1b1a22', '#e9b44c'];
  function chipStack(n, color) {
    var k = n + color;
    if (!chipTex[k]) { var cv = A.chipStack(n, color); chipTex[k] = { tex: G.tex(cv), aspect: cv.height / cv.width }; }
    return chipTex[k];
  }
  function stackExtra(kind, x, z, n, color) {
    var t = chipStack(n, color);
    var w = kind === 'bank' ? 0.46 : 0.56;
    return { kind: kind, tex: t.tex, n: n, color: color, x: x, z: z, w: w, h: w * t.aspect, s: 0, born: time };
  }
  S.setChips = function (ratio) {
    extras = extras.filter(function (e) { return e.kind !== 'mine' && e.kind !== 'bank' && (ratio >= 0 || e.kind !== 'pot'); });
    if (st.mode !== 'table' || ratio < 0) return;
    var stacks = Math.max(0, Math.min(5, Math.ceil(ratio * 5)));
    for (var i = 0; i < stacks; i++) {
      var full = Math.min(1, ratio * 5 - i);
      extras.push(stackExtra('mine', 3.4 + (i % 3) * 0.5, -0.4 + Math.floor(i / 3) * 0.42 - (i % 2) * 0.06, Math.max(2, Math.round(3 + full * 7)), CHIP_COLORS[i]));
    }
    [[2.55, -2.45, 9, 3], [3.05, -2.4, 6, 0], [2.8, -2.05, 4, 4]].forEach(function (b) { extras.push(stackExtra('bank', b[0], b[1], b[2], CHIP_COLORS[b[3]])); });
    extras.forEach(function (e) { if (e.kind === 'mine' || e.kind === 'bank') e.s = 1; });
  };
  /* The pot appears at showdown, then slides to whoever won it. */
  S.potShow = function (size) {
    extras = extras.filter(function (e) { return e.kind !== 'pot'; });
    var n = Math.max(1, Math.min(4, Math.round(size)));
    for (var i = 0; i < n; i++) extras.push(stackExtra('pot', 2.95 + (i % 2) * 0.42, -0.85 + Math.floor(i / 2) * 0.32, 4 + ((i * 3) % 5), CHIP_COLORS[(i + 2) % 5]));
  };
  S.potTo = function (who) {
    extras.forEach(function (e) {
      if (e.kind !== 'pot') return;
      if (who === 'player') { e.tx = 3.5 + Math.random() * 0.6; e.tz = -0.2 + Math.random() * 0.2; }
      else if (who === 'dealer') { e.tx = 2.8 + Math.random() * 0.4; e.tz = -2.3; }
      e.dying = true;
    });
  };

  S.drinkPos = function (i) { return { x: 3.55 + i * 0.66, y: 0.7, z: 0.55 - i * 0.12 }; };

  /* ---------- Dicky: the player's goldfish, in this world's container, beside the hand ---------- */
  var DICKY = { x: 4.55, z: 1.95, w: 1.36 };
  var homeTexs = {}, fishTexs = {};
  var fish = { world: 0, u: 0.5, v: 0.6, tu: 0.5, tv: 0.6, dir: 1, face: 1, mood: 'neutral', moodT: 0, next: null, jump: 0, sink: 0, wait: 0, bubbleT: 1, show: 0 };
  function homeTex(worldId) {
    if (!homeTexs[worldId]) homeTexs[worldId] = { back: G.tex(A.dickyHomeCanvas(worldId, 'back')), front: G.tex(A.dickyHomeCanvas(worldId, 'front')), home: A.DICKY_HOMES[worldId] };
    return homeTexs[worldId];
  }
  function fishTex(mood) {
    if (!fishTexs[mood]) fishTexs[mood] = G.tex(A.fishCanvas(mood));
    return fishTexs[mood];
  }
  /* win | big | lose | shock | happy */
  /* His lasting mood: 'happy', 'sad' or 'neutral', set by how much you drank; tipsy = how drunk you are, 0-4. */
  S.setDickyMood = function (mood, tipsy) { fish.base = mood; fish.tipsy = tipsy; };
  S.dickyReact = function (kind) {
    if (kind === 'win') { fish.mood = 'happy'; fish.moodT = 2.6; fish.jump = 1; fish.next = null; }
    else if (kind === 'big') { fish.mood = 'shock'; fish.moodT = 0.9; fish.jump = 1; fish.next = 'happy'; }
    else if (kind === 'lose') { fish.mood = 'sad'; fish.moodT = 2.8; fish.sink = 1; fish.next = null; }
    else if (kind === 'shock') { fish.mood = 'shock'; fish.moodT = 1.4; fish.next = null; }
    else if (kind === 'happy') { fish.mood = 'happy'; fish.moodT = 2; fish.next = null; }
  };
  function updateFish(dt) {
    if (!theme) return;
    var sw = homeTex(theme.worldId).home.swim;
    fish.show = ease(fish.show, st.mode === 'table' ? 1 : 0, 4, dt);
    if (fish.world !== theme.worldId) {
      fish.world = theme.worldId;
      fish.u = fish.tu = (sw[0] + sw[2]) / 2; fish.v = fish.tv = (sw[1] + sw[3]) / 2; fish.wait = 0.5;
    }
    fish.wait -= dt;
    if (fish.wait <= 0) {
      fish.tu = sw[0] + Math.random() * (sw[2] - sw[0]);
      fish.tv = sw[1] + Math.random() * (sw[3] - sw[1]);
      fish.wait = 1.2 + Math.random() * 2.4;
    }
    if (fish.sink > 0) { fish.tv = sw[3]; fish.sink = Math.max(0, fish.sink - dt * 0.45); }
    var du = fish.tu - fish.u;
    if (Math.abs(du) > 0.012) fish.dir = du > 0 ? 1 : -1;
    fish.u = ease(fish.u, fish.tu, 1.3, dt);
    fish.v = ease(fish.v, fish.tv, 1.3, dt);
    fish.face = ease(fish.face, fish.dir, 7, dt);
    if (fish.jump > 0) fish.jump = Math.max(0, fish.jump - dt * 1.5);
    if (fish.moodT > 0) {
      fish.moodT -= dt;
      if (fish.moodT <= 0) { if (fish.next) { fish.mood = fish.next; fish.next = null; fish.moodT = 2; } else fish.mood = 'neutral'; }
    }
    fish.bubbleT -= dt;
    if (fish.bubbleT <= 0 && fish.show > 0.6 && fish.mouth) {
      fish.bubbleT = 1.4 + Math.random() * 2.2;
      var m = fish.mouth;
      for (var b = 0; b < (fish.mood === 'happy' ? 3 : 1); b++) {
        emit({ x: m[0], y: m[1] + b * 0.06, z: m[2], vx: 0, vy: rnd(0.18, 0.3), vz: 0, life: 0, max: rnd(0.8, 1.2), size: rnd(0.035, 0.06), r: 0.85, g: 0.96, b: 1, a: 0.75, shape: 1, grav: 0, sway: 0.08 });
      }
    }
  }
  function drawDicky() {
    if (!theme || fish.show < 0.02) return;
    var t = homeTex(theme.worldId), h = t.home;
    var w = DICKY.w * fish.show, hh = w * 640 / 512, lean = -pitch * 0.5;
    drawSprite(tex.shadow, flatMatrix(DICKY.x + 0.1, 0.004, DICKY.z + 0.06, 0, 1.25 * fish.show, 0.55 * fish.show), { tint: [0.5, 0.5, 0.5, 0.5] });
    function base() { M.ident(mm); M.translate(mm, DICKY.x, 0, DICKY.z); M.rotX(mm, lean); return mm; }
    base(); M.translate(mm, 0, hh * 0.5, 0); M.scale(mm, w, hh, 1);
    drawSprite(t.back, mm, { lit: false });
    // the fish, between the two layers
    var face = fish.face, jumpV = Math.sin(fish.jump * Math.PI) * 0.09;
    var u = fish.u + Math.sin(time * 0.9) * 0.005, v = fish.v + Math.sin(time * 2.3) * 0.01 - jumpV;
    var fw = h.fish * w, fh = fw * 0.75;
    var lx = (u - 0.5) * w, ly = hh * (1 - v);
    var tilt = Math.max(-0.35, Math.min(0.35, -(fish.tv - fish.v) * 2.2)) + (fish.jump > 0 ? Math.cos(fish.jump * Math.PI) * -0.5 : 0);
    var mood = fish.moodT > 0 ? fish.mood : (fish.tipsy >= 2 ? 'drunk' : fish.base || 'neutral');
    if (fish.tipsy >= 2) tilt += Math.sin(time * 1.7) * 0.22 * (fish.tipsy - 1);
    base(); M.translate(mm, lx, ly, 0.002); M.rotZ(mm, tilt * (face < 0 ? -1 : 1));
    M.scale(mm, fw * Math.max(0.12, Math.abs(face)) * (1 + Math.sin(time * 9) * 0.025), fh, 1);
    drawSprite(fishTex(mood), mm, { lit: false, mirror: face < 0 });
    var mlx = lx + (face < 0 ? -1 : 1) * fw * 0.4, mly = ly + fh * 0.05;
    fish.mouth = [DICKY.x + mlx, mly * Math.cos(lean), DICKY.z + mly * Math.sin(lean)];
    base(); M.translate(mm, 0, hh * 0.5, 0.004); M.scale(mm, w, hh, 1);
    drawSprite(t.front, mm, { lit: false });
  }

  /* ---------- picking ---------- */
  function cornersPx(c) {
    var out = [], pts = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    M.mul(tmp, vp, c.m);
    for (var i = 0; i < 4; i++) {
      var p = M.xf(tmp, pts[i][0] * 0.93, pts[i][1] * 0.95, 0);
      out.push([(p[0] / p[3] * 0.5 + 0.5) * cssW, (1 - (p[1] / p[3] * 0.5 + 0.5)) * cssH]);
    }
    return out;
  }
  function inQuad(q, x, y) {
    var sign = 0;
    for (var i = 0; i < 4; i++) {
      var a = q[i], b = q[(i + 1) % 4];
      var cr = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      if (cr !== 0) { if (sign === 0) sign = cr > 0 ? 1 : -1; else if ((cr > 0 ? 1 : -1) !== sign) return false; }
    }
    return true;
  }
  S.pick = function (x, y) {
    var best = null;
    for (var uid in cards) {
      var c = cards[uid];
      if (c.dying || c.deco) continue;
      if (inQuad(cornersPx(c), x, y)) { if (!best || c.y + c.lift > best.y + best.lift || c.z > best.z) best = c; }
    }
    return best ? { uid: best.uid, zone: best.zone, idx: best.idx } : null;
  };

  /* ---------- particles ---------- */
  function emit(p) { if (particles.length < 880) particles.push(p); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var AMBIENT = {
    west: function () { emit({ x: rnd(-7, 7), y: rnd(0.4, 4), z: rnd(-5, 3), vx: rnd(-0.08, 0.08), vy: rnd(-0.02, 0.05), vz: rnd(-0.04, 0.04), life: 0, max: rnd(5, 9), size: rnd(0.05, 0.13), r: 1, g: 0.82, b: 0.55, a: 0.22, shape: 0, grav: 0, sway: 0.1 }); },
    aztec: function () { var side = Math.random() < 0.5 ? -1 : 1; emit({ x: side * rnd(5.2, 7), y: rnd(0.5, 2.5), z: rnd(-5, -2), vx: rnd(-0.2, 0.2), vy: rnd(0.4, 1.0), vz: rnd(-0.1, 0.1), life: 0, max: rnd(2.5, 5), size: rnd(0.05, 0.12), r: 1, g: 0.5, b: 0.15, a: 0.7, shape: 0, grav: 0, sway: 0.5 }); },
    area51: function () { emit({ x: rnd(-7, 7), y: rnd(0.3, 4), z: rnd(-5, 3), vx: rnd(-0.05, 0.05), vy: rnd(0.0, 0.12), vz: 0, life: 0, max: rnd(3, 6), size: rnd(0.04, 0.09), r: 0.45, g: 1, b: 0.55, a: 0.4, shape: 0, grav: 0, sway: 0.05 }); },
    castle: function () { emit({ x: rnd(-7, 7), y: rnd(0.4, 4.5), z: rnd(-5, 3), vx: rnd(-0.1, 0.1), vy: rnd(-0.06, 0.02), vz: rnd(-0.03, 0.03), life: 0, max: rnd(5, 9), size: rnd(0.04, 0.1), r: 0.8, g: 0.78, b: 1, a: 0.2, shape: 0, grav: 0, sway: 0.12 }); },
    atlantis: function () { emit({ x: rnd(-7, 7), y: rnd(0, 0.6), z: rnd(-5, 3), vx: 0, vy: rnd(0.3, 0.8), vz: 0, life: 0, max: rnd(4, 8), size: rnd(0.07, 0.2), r: 0.7, g: 1, b: 1, a: 0.5, shape: 1, grav: 0, sway: 0.35 }); },
    underworld: function () { emit({ x: rnd(-7, 7), y: rnd(0.2, 2), z: rnd(-5, 3), vx: rnd(-0.05, 0.05), vy: rnd(0.1, 0.35), vz: 0, life: 0, max: rnd(4, 8), size: rnd(0.14, 0.34), r: 0.35, g: 0.8, b: 1, a: 0.22, shape: 0, grav: 0, sway: 0.3 }); },
    olympus: function () { emit({ x: rnd(-7, 7), y: rnd(0.4, 4.5), z: rnd(-5, 3), vx: rnd(-0.04, 0.04), vy: rnd(-0.05, 0.08), vz: 0, life: 0, max: rnd(4, 8), size: rnd(0.05, 0.13), r: 1, g: 0.86, b: 0.45, a: 0.45, shape: 0, grav: 0, sway: 0.08 }); }
  };
  var AMBIENT_RATE = { west: 7, aztec: 9, area51: 7, castle: 6, atlantis: 7, underworld: 6, olympus: 9 };
  S.burst = function (kind, pos, opts) {
    opts = opts || {};
    var x = pos ? pos.x : 0, y = pos ? pos.y : 0.3, z = pos ? pos.z : 0, i, n, a, sp;
    var col = opts.color || [1, 0.85, 0.4];
    if (kind === 'win' || kind === 'bigwin') {
      n = kind === 'bigwin' ? 120 : 55;
      for (i = 0; i < n; i++) {
        a = Math.random() * Math.PI * 2; sp = rnd(1.2, 4.2);
        emit({ x: x + rnd(-1.6, 1.6), y: y, z: z + rnd(-0.3, 0.3), vx: Math.cos(a) * sp * 0.7, vy: rnd(3, 7.5), vz: Math.sin(a) * sp * 0.6, life: 0, max: rnd(1.1, 2.0), size: rnd(0.1, 0.19), r: 1, g: rnd(0.7, 0.9), b: 0.25, a: 1, shape: 3, grav: 9, sway: 0 });
      }
      for (i = 0; i < n * 0.6; i++) {
        a = Math.random() * Math.PI * 2; sp = rnd(1, 5);
        emit({ x: x, y: y + 0.2, z: z, vx: Math.cos(a) * sp, vy: rnd(1, 5), vz: Math.sin(a) * sp, life: 0, max: rnd(0.5, 1.2), size: rnd(0.12, 0.3), r: col[0], g: col[1], b: col[2], a: 0.9, shape: 0, grav: 2, sway: 0 });
      }
      if (kind === 'bigwin') for (i = 0; i < 90; i++) {
        emit({ x: rnd(-6, 6), y: rnd(4, 7), z: rnd(-3, 2), vx: rnd(-0.6, 0.6), vy: rnd(-1.5, -0.4), vz: 0, life: 0, max: rnd(2, 3.5), size: rnd(0.09, 0.15), r: rnd(0.5, 1), g: rnd(0.3, 1), b: rnd(0.3, 1), a: 1, shape: 2, grav: 0.6, sway: 0.9 });
      }
    } else if (kind === 'puff') {
      for (i = 0; i < 14; i++) { a = Math.random() * Math.PI * 2; emit({ x: x, y: y, z: z, vx: Math.cos(a) * rnd(0.3, 1.2), vy: rnd(0.2, 0.9), vz: Math.sin(a) * rnd(0.3, 1.2), life: 0, max: rnd(0.5, 1.0), size: rnd(0.2, 0.45), r: col[0], g: col[1], b: col[2], a: 0.3, shape: 0, grav: 0, sway: 0 }); }
    } else if (kind === 'spark') {
      n = opts.n || 30;
      for (i = 0; i < n; i++) { a = Math.random() * Math.PI * 2; sp = rnd(0.6, 3.4); emit({ x: x, y: y, z: z, vx: Math.cos(a) * sp, vy: rnd(0.5, 3.5), vz: Math.sin(a) * sp, life: 0, max: rnd(0.4, 1.0), size: rnd(0.08, 0.22), r: col[0], g: col[1], b: col[2], a: 1, shape: 0, grav: 4, sway: 0 }); }
    } else if (kind === 'fizz') {
      for (i = 0; i < 16; i++) emit({ x: x + rnd(-0.12, 0.12), y: y, z: z, vx: rnd(-0.2, 0.2), vy: rnd(0.6, 1.8), vz: rnd(-0.1, 0.1), life: 0, max: rnd(0.5, 1.2), size: rnd(0.05, 0.1), r: col[0], g: col[1], b: col[2], a: 0.9, shape: 1, grav: 0, sway: 0.4 });
    } else if (kind === 'beam') {
      for (i = 0; i < 40; i++) emit({ x: x + rnd(-0.3, 0.3), y: y + rnd(0, 0.3), z: z + rnd(-0.3, 0.3), vx: 0, vy: rnd(2, 6), vz: 0, life: 0, max: rnd(0.5, 1.1), size: rnd(0.1, 0.24), r: col[0], g: col[1], b: col[2], a: 0.9, shape: 0, grav: -2, sway: 0 });
    }
  };

  /* ---------- per-frame update ---------- */
  function ease(cur, target, rate, dt) { return cur + (target - cur) * (1 - Math.exp(-rate * dt)); }
  function update(dt) {
    time += dt;
    st.drunk = ease(st.drunk, st.drunkT, 1.5, dt);
    if (st.fade < st.fadeT) st.fade = Math.min(st.fadeT, st.fade + dt * st.fadeRate);
    else if (st.fade > st.fadeT) st.fade = Math.max(st.fadeT, st.fade - dt * st.fadeRate);
    st.flash[0] *= Math.exp(-6 * dt); st.flash[1] *= Math.exp(-6 * dt); st.flash[2] *= Math.exp(-6 * dt);
    st.shake *= Math.exp(-7 * dt);
    st.dealerShow = ease(st.dealerShow, st.dealerShowT, 3, dt);
    st.dealerPulse *= Math.exp(-3 * dt);
    var uid, c, hl = highlight ? {} : null;
    if (hl) highlight.uids.forEach(function (u) { hl[u] = true; });
    var tset = inter.targets ? {} : null;
    if (tset) inter.targets.forEach(function (u) { tset[u] = true; });
    var hoverPair = -1;
    if (inter.hoverUid !== null && cards[inter.hoverUid] && cards[inter.hoverUid].zone === 'player') hoverPair = cards[inter.hoverUid].idx >> 1;
    for (uid in cards) {
      c = cards[uid];
      if (c.delay > 0) { c.delay -= dt; continue; }
      // interaction state -> lift and glow
      var lift = c.deco ? 0 : 0, ga = c.deco ? c.tGlowA : 0, gc = c.deco ? c.glow : [1, 1, 1], rx = c.deco ? c.tRx : 0, dim = 0;
      if (!c.dying && !c.deco) {
        var pair = c.zone === 'player' ? c.idx >> 1 : -1;
        if (hl) {
          if (hl[uid]) { lift = 0.16; ga = 1; gc = highlight.color; } else dim = 0.5;
        } else {
          if (c.zone === 'player' && inter.locked === pair) { ga = 0.75; gc = [1, 0.82, 0.3]; }
          if (inter.mode === 'swap' && c.zone === 'player') {
            if (inter.selSlot === c.idx) { lift = 0.34; ga = 1; gc = theme ? theme.accent : [1, 1, 1]; rx = 0.1; }
            else if (inter.hoverUid === c.uid) { lift = 0.12; ga = 0.45; }
          } else if (inter.mode === 'pair' && c.zone === 'player') {
            if (inter.selPair === pair) { lift = 0.3; ga = 1; gc = inter.pairColor; rx = 0.12; }
            else if (hoverPair === pair) { lift = 0.12; ga = 0.45; }
          } else if (inter.mode === 'target' && tset) {
            if (tset[uid]) { ga = 0.55 + 0.35 * Math.sin(time * 6); gc = theme ? theme.accent : [1, 1, 1]; if (inter.hoverUid === c.uid) lift = 0.2; if (inter.selUid === c.uid) { lift = 0.3; ga = 1; } }
            else dim = 0.35;
          }
        }
      }
      c.tLift = lift; c.tGlowA = ga; if (ga > 0.01) c.glow = gc; c.tRx = rx; c.tDim = dim;
      c.x = ease(c.x, c.tx, 11, dt); c.z = ease(c.z, c.tz, 11, dt);
      c.y = ease(c.y, c.ty, 9, dt);
      c.s = ease(c.s, c.ts, 10, dt); c.ry = ease(c.ry, c.tRy, 10, dt); c.rx = ease(c.rx, c.tRx, 10, dt);
      c.lift = ease(c.lift, c.tLift, 14, dt);
      c.glowA = ease(c.glowA, c.tGlowA, 10, dt); c.dim = ease(c.dim, c.tDim, 8, dt);
      var far = Math.hypot(c.tx - c.x, c.tz - c.z);
      var flipWait = c.tflip < 0.5 && far > 0.9 && !c.deco;   // turn face-up only when nearly home
      if (!flipWait) c.flip = ease(c.flip, c.tflip, 9, dt);
      if (c.sqT < 1) {
        c.sqT = Math.min(1, c.sqT + dt * 5);
        if (c.sqT >= 0.5 && c.pending) { c.face = c.pending; c.pending = null; }
        c.sq = Math.abs(Math.cos(c.sqT * Math.PI));
      } else c.sq = 1;
      if (c.scramble) {
        c.scrT -= dt;
        if (c.scrT <= 0) { c.scrT = 0.14 + Math.random() * 0.1; c.face = 'F:' + c.scramble + ':' + Math.floor(Math.random() * 4); }
      }
      if (c.dying && far < 0.25) { delete cards[uid]; }
    }
    // extras
    extras.forEach(function (e) {
      e.s = ease(e.s, e.dying ? 0 : 1, 9, dt);
      if (e.tx !== undefined) { e.x = ease(e.x, e.tx, 5, dt); e.z = ease(e.z, e.tz, 5, dt); }
    });
    extras = extras.filter(function (e) { return !(e.dying && e.s < 0.03); });
    updateFish(dt);
    // particles
    if (theme && AMBIENT[theme.key]) {
      ambientAcc += dt * AMBIENT_RATE[theme.key];
      while (ambientAcc > 1) { ambientAcc -= 1; AMBIENT[theme.key](); }
    }
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt;
      if (p.life >= p.max) { particles[i] = particles[particles.length - 1]; particles.pop(); continue; }
      p.vy -= p.grav * dt;
      p.x += (p.vx + (p.sway ? Math.sin(time * 1.3 + p.max * 9) * p.sway : 0)) * dt;
      p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.shape === 3 && p.y < 0.05 && p.vy < 0) { p.y = 0.05; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; }
    }
  }

  /* ---------- drawing ---------- */
  function useSprite(p) {
    gl.useProgram(p.p);
    gl.uniform1i(p.u.uTex, 0);
    gl.uniform3f(p.u.uLightPos, 0, 4, -0.2);
    gl.uniform3fv(p.u.uLightCol, theme.light);
    gl.uniform1f(p.u.uAmbient, 0.5);
    gl.uniform1f(p.u.uTime, time);
  }
  function drawSprite(texture, model, o) {
    var p = progs.sprite;
    G.bindTex(0, texture);
    M.mul(tmp, o.screen ? ortho : vp, model);
    gl.uniformMatrix4fv(p.u.uMVP, false, tmp);
    gl.uniformMatrix4fv(p.u.uModel, false, model);
    if (o.mirror) gl.uniform4f(p.u.uUV, 1, 0, 0, 1); else gl.uniform4f(p.u.uUV, 0, 0, 1, 1);
    var t = o.tint || [1, 1, 1, 1];
    gl.uniform4f(p.u.uTint, t[0], t[1], t[2], t[3]);
    gl.uniform1f(p.u.uLit, o.lit ? 1 : 0);
    gl.uniform1f(p.u.uSheen, o.sheen || 0);
    gl.uniform1f(p.u.uDim, o.dim || 0);
    gl.uniform1f(p.u.uAdd, o.add ? 1 : 0);
    G.drawQuad();
  }
  var mm = M.create();
  function flatMatrix(x, y, z, ry, w, h) {
    M.ident(mm); M.translate(mm, x, y, z); M.rotY(mm, ry); M.rotX(mm, -Math.PI / 2); M.scale(mm, w, h, 1);
    return mm;
  }
  function drawCard(c) {
    var ang = c.flip * Math.PI, cosA = Math.cos(ang), front = cosA > 0;
    var y = c.y + c.lift + Math.abs(Math.sin(ang)) * CARD_W * 0.5 * c.s + Math.min(0.7, Math.hypot(c.tx - c.x, c.tz - c.z) * 0.16);
    var hgt = Math.max(0, y);
    // shadow
    var sa = 0.5 * Math.max(0.15, 1 - hgt * 0.9) * (c.dying ? 0.5 : 1);
    drawSprite(tex.shadow, flatMatrix(c.x + 0.05 + hgt * 0.22, 0.004, c.z + 0.07 + hgt * 0.3, c.ry, 1.56 * c.s * (1 + hgt * 0.25) * Math.max(0.25, Math.abs(cosA) * c.sq), 1.84 * c.s * (1 + hgt * 0.25)), { tint: [sa, sa, sa, sa] });
    if (c.glowA > 0.02) {
      var g = c.glow, ga = c.glowA;
      drawSprite(tex.glow, flatMatrix(c.x, y - 0.01, c.z, c.ry, 1.52 * c.s, 1.84 * c.s), { tint: [g[0] * ga, g[1] * ga, g[2] * ga, ga], add: true });
    }
    M.ident(c.m);
    M.translate(c.m, c.x, y, c.z);
    M.rotY(c.m, c.ry);
    M.rotX(c.m, -Math.PI / 2 + c.rx);
    M.rotY(c.m, ang);
    M.scale(c.m, CARD_W * c.s * c.sq, CARD_H * c.s, 1);
    var key = front ? c.face : c.back;
    if (!key) key = 'B';
    drawSprite(texFor(key), c.m, { lit: true, mirror: !front, dim: c.dim, sheen: c.sheen });
  }

  function render() {
    if (!theme) return;
    G.target(fbo.scene);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // backdrop
    var far = ndc(0, 0, -TABLE.hz);
    var farY = far[1] * 0.5 + 0.5;
    var p = progs.backdrop, fx = theme.fx;
    gl.useProgram(p.p);
    G.bindTex(0, theme.backdrop);
    gl.uniform1i(p.u.uTex, 0);
    var bandBottom = farY - 0.20, bandH = 1 - bandBottom;
    var texAspect = 1600 / 640, bandAspect = (W / H) / bandH;
    var rw = 1, rx = 0;
    if (bandAspect < texAspect) { rw = texAspect / bandAspect; rx = (1 - rw) / 2; }
    gl.uniform4f(p.u.uRect, rx, bandBottom, rw, bandH);
    gl.uniform1f(p.u.uTime, time);
    gl.uniform3fv(p.u.uFog, A.rgb(fx.fog));
    gl.uniform1f(p.u.uFogAmt, fx.fogAmt);
    gl.uniform1f(p.u.uFlicker, fx.flicker);
    gl.uniform1f(p.u.uCaustic, fx.caustic);
    gl.uniform1f(p.u.uScan, fx.scan);
    gl.uniform1f(p.u.uRays, fx.rays);
    gl.uniform3fv(p.u.uGlow, theme.glow);
    gl.uniform3fv(p.u.uFloor, A.rgb(fx.floor));
    gl.uniform1f(p.u.uAspect, W / H);
    G.drawQuad();

    useSprite(progs.sprite);
    // dealer silhouette, standing behind the far rail
    if (theme.dealer && st.dealerShow > 0.01) {
      var fpx = (far[0] * 0.5 + 0.5) * W, fpy = farY * H;
      var dh = Math.min(H * 0.33, (H - fpy) * 1.12) * (theme.boss ? 1.12 : 1), dw = dh;
      var bob = Math.sin(time * 1.1) * dh * 0.008, pulse = 1 + st.dealerPulse * 0.06;
      M.ident(mm); M.translate(mm, fpx, fpy + dh * 0.5 * pulse - dh * 0.10 + bob - (1 - st.dealerShow) * dh * 0.5, 0); M.scale(mm, dw * pulse, dh * pulse, 1);
      var da = st.dealerShow;
      drawSprite(theme.dealer, mm, { screen: true, tint: [da, da, da, da] });
      var dpr = W / Math.max(1, cssW), cyGL = fpy + dh * 0.5 * pulse - dh * 0.10 + bob;
      dealerRect = { x: fpx / dpr, w: dw * pulse / dpr, top: (H - (cyGL + dh * pulse / 2)) / dpr, h: dh * pulse / dpr };
    } else dealerRect = null;
    // table
    p = progs.table;
    gl.useProgram(p.p);
    M.ident(mm); M.rotX(mm, -Math.PI / 2); M.scale(mm, (TABLE.hx + 2) * 2, (TABLE.hz + 2) * 2, 1);
    M.mul(tmp, vp, mm);
    gl.uniformMatrix4fv(p.u.uMVP, false, tmp);
    gl.uniformMatrix4fv(p.u.uModel, false, mm);
    gl.uniform4f(p.u.uUV, 0, 0, 1, 1);
    gl.uniform3fv(p.u.uFelt, theme.felt); gl.uniform3fv(p.u.uFelt2, theme.felt2);
    gl.uniform3fv(p.u.uRail, theme.rail); gl.uniform3fv(p.u.uRail2, theme.rail2);
    gl.uniform3fv(p.u.uAccent, theme.accent);
    gl.uniform3fv(p.u.uLeather, theme.leather); gl.uniform3fv(p.u.uMetal, theme.metal); gl.uniform3fv(p.u.uGlow, theme.glow);
    gl.uniform3f(p.u.uLightPos, 0, 4, -0.2);
    gl.uniform3fv(p.u.uLightCol, theme.light);
    gl.uniform2f(p.u.uHalf, TABLE.hx, TABLE.hz);
    gl.uniform1f(p.u.uRadius, TABLE.r);
    gl.uniform1f(p.u.uTime, time);
    gl.uniform1f(p.u.uAmbient, 0.34);
    G.drawQuad();

    useSprite(progs.sprite);
    if (theme.decal && st.mode === 'table') {
      var la = 0.2;
      drawSprite(theme.decal, flatMatrix(0, 0.003, -0.35, 0, 6.2, 3.1), { lit: true, tint: [la, la, la, la] });
    }
    // deck
    if (st.mode === 'table') {
      drawSprite(tex.shadow, flatMatrix(DECK.x + 0.1, 0.004, DECK.z + 0.12, 0.1, 1.6, 1.9), { tint: [0.55, 0.55, 0.55, 0.55] });
      for (var d = 0; d < 5; d++) drawSprite(texFor('B'), flatMatrix(DECK.x + d * 0.006, 0.02 + d * 0.022, DECK.z - d * 0.006, 0.1, CARD_W * 0.9, CARD_H * 0.9), { lit: true, mirror: true });
    }
    // cards, far to near, low to high
    var list = [];
    for (var uid in cards) if (cards[uid].delay <= 0 || cards[uid].zone !== 'deck') list.push(cards[uid]);
    list.sort(function (a, b) { return (a.lift + a.y * 0.5 + a.z * 0.02) - (b.lift + b.y * 0.5 + b.z * 0.02) || (a.x - b.x); });
    for (var i = 0; i < list.length; i++) drawCard(list[i]);
    // drinks
    var ex = extras.slice().sort(function (a, b) { return a.z - b.z; });
    for (i = 0; i < ex.length; i++) {
      var e = ex[i];
      drawSprite(tex.shadow, flatMatrix(e.x + 0.12, 0.004, e.z + 0.05, 0, 0.9 * e.s, 0.5 * e.s), { tint: [0.5, 0.5, 0.5, 0.5] });
      M.ident(mm); M.translate(mm, e.x, 0, e.z); M.rotX(mm, -pitch * 0.5); M.translate(mm, 0, e.h * 0.5 * e.s, 0); M.scale(mm, e.w * e.s, e.h * e.s, 1);
      drawSprite(e.tex, mm, { lit: false });
    }
    drawDicky();
    // particles
    var n = Math.min(particles.length, 880), o = 0;
    for (i = 0; i < n; i++) {
      var q = particles[i], k = q.life / q.max, env = Math.min(1, k * 6) * Math.min(1, (1 - k) * 3);
      pdata[o++] = q.x; pdata[o++] = q.y; pdata[o++] = q.z; pdata[o++] = q.size;
      pdata[o++] = q.r; pdata[o++] = q.g; pdata[o++] = q.b; pdata[o++] = q.a * env; pdata[o++] = q.shape;
    }
    if (n) {
      p = progs.particle;
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u.uVP, false, vp);
      gl.uniform1f(p.u.uPx, H * proj[5] * 0.5);
      gl.bindVertexArray(pvao);
      gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pdata.subarray(0, n * 9));
      gl.drawArrays(gl.POINTS, 0, n);
      gl.bindVertexArray(null);
    }

    // bloom
    gl.disable(gl.BLEND);
    G.target(fbo.a);
    p = progs.bright; gl.useProgram(p.p); G.bindTex(0, fbo.scene.tex); gl.uniform1i(p.u.uTex, 0); gl.uniform1f(p.u.uThresh, 0.8); G.drawQuad();
    p = progs.blur; gl.useProgram(p.p); gl.uniform1i(p.u.uTex, 0);
    for (var pass = 0; pass < 2; pass++) {
      G.target(fbo.b); G.bindTex(0, fbo.a.tex); gl.uniform2f(p.u.uDir, (1 + pass) / fbo.a.w, 0); G.drawQuad();
      G.target(fbo.a); G.bindTex(0, fbo.b.tex); gl.uniform2f(p.u.uDir, 0, (1 + pass) / fbo.a.h); G.drawQuad();
    }
    // final composite
    G.target(null, W, H);
    p = progs.final; gl.useProgram(p.p);
    G.bindTex(0, fbo.scene.tex); G.bindTex(1, fbo.a.tex);
    gl.uniform1i(p.u.uTex, 0); gl.uniform1i(p.u.uBloom, 1);
    gl.uniform1f(p.u.uTime, time);
    gl.uniform1f(p.u.uDrunk, st.drunk);
    gl.uniform1f(p.u.uBloomAmt, 0.34);
    gl.uniform3f(p.u.uFlash, st.flash[0], st.flash[1], st.flash[2]);
    gl.uniform1f(p.u.uFade, st.fade);
    gl.uniform2f(p.u.uShake, Math.sin(time * 71) * st.shake * 0.012, Math.cos(time * 59) * st.shake * 0.012);
    gl.uniform1f(p.u.uAspect, W / H);
    gl.uniform3f(p.u.uGrade, 1, 1, 1);
    G.drawQuad();
    gl.enable(gl.BLEND);
  }

  S.timeScale = 1;
  S.frame = function (dt) {
    var steps = Math.max(1, Math.round(S.timeScale));
    for (var i = 0; i < steps; i++) update(Math.min(dt, 0.1));
    if (st.lost || gl.isContextLost()) return;   // wait for the browser to hand the GPU back
    render();
  };
  S.time = function () { return time; };
  S.debugCards = function () { return Object.keys(cards).map(function (k) { var c = cards[k]; return { k: k, x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), s: +c.s.toFixed(2), flip: +c.flip.toFixed(2), delay: +c.delay.toFixed(2), face: c.face, deco: !!c.deco, dying: c.dying }; }); };
})(window);
