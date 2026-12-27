/* My Lucky Card — the voxel view (the default): the same MLC.Scene functions as scene.js, drawn with
   Three.js from the player's seat. It never decides anything: it lays out the engine's snapshots. */
(function (root) {
  'use strict';
  var T = root.THREE, A = root.MLC.Art, D = root.MLC.Data, X = root.MLC.Pixel, V = root.MLC.Voxels;
  var S = root.MLC.Scene = {};

  /* ---------- layouts ----------
     Sizes in CSS pixels at the reference screen, positions [x, z] in table units with the community cards at 0, 0.
     ppu = pixels per table unit at that point; boardY = its height on screen; board = where the community cards stand, their
     size and how far they lean back up toward the player (they are propped up so that they read like the hand does). */
  var LAYOUTS = {
    portrait: { ref: [390, 844], pitch: 38, ppu: 62, boardY: 312, hand: { w: 60, gap: 2, pairGap: 8, up: 250 }, board: { z: 1.0, s: 1.02, tilt: 0.62 }, dealer: { z: -1.35, s: 0.95, tilt: 0.45 },
      deck: [2.15, -1.2], muck: [-1.65, 2.75], mine: [0.4, 2.8], bank: [-2.0, -1.3], pot: [-0.55, 2.3], drinks: [-1.2, 3.3], dicky: [1.38, 3.1], lamp: 1.85, hx: 3.6, front: 4.9 },
    landscape: { ref: [844, 390], pitch: 30, ppu: 40, boardY: 170, hand: { w: 62, gap: 3, pairGap: 20, up: 116 }, board: { z: 1.3, s: 1.25, tilt: 0.7 }, dealer: { z: -1.45, s: 1.0, tilt: 0.7 },
      deck: [4.3, -1.2], muck: [-6.3, 1.0], mine: [4.7, 2.6], bank: [-4.5, -1.4], pot: [4.1, -0.1], drinks: [4.0, 3.55], dicky: [5.85, 2.5], lamp: 3.2, hx: 7.7, front: 4.3 },
    desktop: { ref: [1440, 900], pitch: 32, ppu: 88, boardY: 420.0, hand: { w: 130, gap: 6, pairGap: 40, up: 204 }, board: { z: 1.6, s: 1.25, tilt: 0.65 }, dealer: { z: -1.4, s: 1.08, tilt: 0.6 },
      deck: [4.2, -1.15], muck: [-4.5, 1.0], mine: [3.6, 2.45], bank: [-4.0, -1.5], pot: [3.75, -0.2], drinks: [2.85, 3.8], dicky: [4.05, 3.05], lamp: 2.7, hx: 5.75, front: 4.15 }
  };
  var CAM = 8, HAND_D = 2.5, FAR_D = 40, CARD_W = 0.96, RATIO = X.H / X.W, TABLE_BACK = -2.35, PX = 0.07, SHELF_UP = 1.16;
  var L = LAYOUTS.desktop, focal = 700, W = 1, H = 1, hand = null;

  var renderer, scene, camera, canvas, ray = null, theme = null, time = 0, low = false, slowFor = 0, warm = 0;
  var cards = {}, extras = [], particles = [], tex = {}, o = {};
  var st = { drunk: 0, drunkT: 0, fade: 1, fadeT: 0, fadeRate: 2, flash: [0, 0, 0], shake: 0, mode: 'title', dealerShow: 0, dealerShowT: 0, dealerPulse: 0, blink: 2, lost: false };
  var inter = { mode: 'none', selSlot: -1, selPair: -1, pairColor: [1, 0.25, 0.2], hoverUid: null, targets: null, locked: -1 };
  var touch = root.matchMedia ? root.matchMedia('(hover: none)') : { matches: false };
  var highlight = null, geo = {}, walls = {}, dealerRect = null, ambientAcc = 0;
  var calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var v1 = null, v2 = null, v3 = null, q1 = null, q2 = null, eu = null, m1 = null, col = null;

  function ease(cur, target, rate, dt) { return cur + (target - cur) * (1 - Math.exp(-rate * dt)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- building blocks ---------- */
  function mat(color, extra) { var m = new T.MeshLambertMaterial({ color: color }); for (var k in extra) m[k] = extra[k]; return m; }
  function box(parent, w, h, d, x, y, z, m) {
    var b = new T.Mesh(o.cube, m);
    b.scale.set(w, h, d); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true;
    parent.add(b);
    return b;
  }
  /* A voxel model as one mesh. Geometry is built once per model and cube size. */
  function toGeometry(ops, opts) {
    var d = V.mesh(ops, opts), g = new T.BufferGeometry();
    ['position', 'normal', 'color'].forEach(function (k) { g.setAttribute(k, new T.Float32BufferAttribute(d[k], 3)); });
    g.setIndex(d.index);
    return g;
  }
  function model(parent, name, size, m, x, y, z, ops) {
    var key = name + size, b = new T.Mesh(geo[key] || (geo[key] = toGeometry(ops || V.MODELS[name], { size: size, flat: !!m.transparent, grain: m.transparent ? 0 : undefined })), m);
    b.position.set(x || 0, y || 0, z || 0);
    b.castShadow = b.receiveShadow = !m.transparent; if (m.transparent) b.renderOrder = 10;
    parent.add(b);
    return b;
  }
  function vox(extra) { return mat('#ffffff', Object.assign({ vertexColors: true }, extra)); }
  function glassy(color, opacity) { return mat(color, { transparent: true, opacity: opacity, depthWrite: false, vertexColors: true }); }
  function clear(color, opacity) { return new T.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false, vertexColors: true }); }
  /* A quad fixed to the camera, covering the whole screen. */
  function overlay(order, params) {
    params.transparent = true; params.depthTest = false; params.depthWrite = false; params.opacity = 0;
    var m = new T.Mesh(o.quad, new T.MeshBasicMaterial(params));
    m.renderOrder = order; m.frustumCulled = false;
    camera.add(m);
    return m;
  }
  function canvasTex(c, sharp) {
    var t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    if (sharp) { t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; }
    return t;
  }
  function smallCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  S.init = function (cv) {
    canvas = cv;
    try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { console.error(e); return false; }
    // Three.js re-uploads everything itself when the browser hands the GPU back
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); st.lost = true; });
    cv.addEventListener('webglcontextrestored', function () { st.lost = false; });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
    renderer.setClearColor(0x0a0504);
    v1 = new T.Vector3(); v2 = new T.Vector3(); v3 = new T.Vector3(); q1 = new T.Quaternion(); q2 = new T.Quaternion(); eu = new T.Euler(); m1 = new T.Matrix4(); col = new T.Color();
    ray = new T.Raycaster();
    root.addEventListener('pointermove', look); root.addEventListener('pointerdown', look);
    scene = new T.Scene(); camera = new T.PerspectiveCamera(); scene.add(camera);
    o.cube = new T.BoxGeometry(1, 1, 1); o.quad = new T.PlaneGeometry(1, 1);
    build();
    S.resize();
    return true;
  };

  function build() {
    o.sky = new T.HemisphereLight(0xffffff, 0x4a2a1c, 1.25); scene.add(o.sky);
    o.lampLight = new T.SpotLight(0xffc070, 3.2, 0, 1.0, 0.6, 0);
    o.lampLight.position.set(0.6, 6.5, 1.2); o.lampLight.castShadow = true;
    o.lampLight.shadow.mapSize.set(1024, 1024); o.lampLight.shadow.bias = -0.002;
    o.lampLight.target.position.set(0, 0, -0.6);
    scene.add(o.lampLight, o.lampLight.target);

    o.rim = new T.DirectionalLight(0x7fa0ff, 0.7); o.rim.position.set(-5, 4, -6); scene.add(o.rim);          // cool edge from behind
    o.glowLight = new T.PointLight(0xffa850, 7, 7, 1.6); scene.add(o.glowLight);                             // the oil lamp itself

    o.wall = new T.Mesh(o.quad, new T.MeshBasicMaterial()); camera.add(o.wall);
    o.ghost = new T.Mesh(o.quad, new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); camera.add(o.ghost);

    var vg = smallCanvas(128, 128), c = vg.getContext('2d'), g = c.createRadialGradient(64, 64, 34, 64, 64, 90);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    o.vignette = overlay(50, { map: canvasTex(vg) });            // under the cards: they never get darker
    o.flash = overlay(900, { color: 0xffffff, blending: T.AdditiveBlending });
    o.fade = overlay(1000, { color: 0x000000 });

    // table
    o.felt = new T.MeshLambertMaterial({ alphaTest: 0.5 }); o.wood = vox(); o.rail2 = vox();
    o.feltTop = new T.Mesh(o.quad, o.felt); o.feltTop.rotation.x = -Math.PI / 2; o.feltTop.receiveShadow = true; scene.add(o.feltTop);
    o.rails = new T.Group(); scene.add(o.rails); o.stone = vox(); o.edge = new T.MeshBasicMaterial({ vertexColors: true }); o.alive = [];
    o.rack = new T.Group(); scene.add(o.rack);

    // back bar with bottles; a second, see-through copy is the double vision of a drunk
    o.bar = new T.Group(); o.bar.position.set(0, 0, -5); scene.add(o.bar);
    model(o.bar, 'counter', 0.16, o.rail2, 0, -0.1, 0, [['b', -95, -7, -3, 190, 6, 6, '#c8c8c8'], ['b', -95, -1, -4, 190, 1, 8, '#ffffff'], ['b', -95, -4, 3, 190, 1, 1, '#8a8a8a']]);
    var dim = vox(); dim.color.setScalar(0.5);                 // the stock stays in the shade: the light belongs to the prize
    o.rows = [new T.Mesh(o.cube, dim)]; o.rows[0].position.set(0, -0.1, 0.1); o.bar.add(o.rows[0]);
    o.barGhost = o.bar.clone(); o.barGhost.position.z -= 0.05; scene.add(o.barGhost); o.ghostMats = [];
    o.barGhost.children.forEach(function (m) { m.material = m.material.clone(); m.material.transparent = true; m.material.depthWrite = false; m.castShadow = m.receiveShadow = false; m.renderOrder = 5; o.ghostMats.push(m.material); });
    o.ghostMats[0].color = o.rail2.color;

    o.shelf = new T.Group(); scene.add(o.shelf); o.cabinet = new T.Group(); o.shelf.add(o.cabinet); o.back = new T.Group(); o.shelf.add(o.back);
    o.backMat = vox(); o.backMat.color.setScalar(0.62); o.shineMat = new T.MeshBasicMaterial({ vertexColors: true }); o.shineMat.color.setScalar(0.85);
    for (var i = 0; i < 4; i++) {                              // four shelves; the prize stands in the gap on the first
      model(o.cabinet, 'topShelf', 0.08, o.rail2, 0, i * SHELF_UP, 0, [['b', -160, -2, -17, 320, 2, 20, '#ffffff'], ['b', -160, -2, 3, 320, 1, 1, '#e9b44c']]);
      var row = new T.Mesh(o.cube, dim); row.position.y = i * SHELF_UP; row.receiveShadow = true; o.shelf.add(row); o.rows.push(row);
    }
    var posts = []; for (i = -6; i <= 6; i++) posts.push(['b', i * 28 + 13, -20, -17, 2, 76, 18, '#b8b8b8']);
    model(o.cabinet, 'shelfPosts', 0.08, o.rail2, 0, 0, -0.1, posts);

    // the back of the cabinet, a warm light in every compartment that fades into the corners
    var nook = smallCanvas(56, 29), nc = nook.getContext('2d'), ng = nc.createRadialGradient(28, 26, 2, 28, 22, 30);
    ng.addColorStop(0, '#c98a4c'); ng.addColorStop(0.45, '#6e4022'); ng.addColorStop(1, '#170b06'); nc.fillStyle = ng; nc.fillRect(0, 0, 56, 29);
    var nt = o.nookWest = canvasTex(nook, true); nt.wrapS = nt.wrapT = T.RepeatWrapping; nt.repeat.set(13, 6);
    o.nook = new T.Mesh(o.quad, new T.MeshBasicMaterial({ map: nt })); o.nook.scale.set(13 * 2.24, 6 * SHELF_UP, 1); o.nook.position.set(0, 2 * SHELF_UP, -1.34); o.shelf.add(o.nook);

    o.plate = new T.Mesh(o.quad, new T.MeshBasicMaterial({ color: 0xffffff })); o.plate.scale.set(1.5, 0.258, 1); o.plate.position.set(0, 0.13, TABLE_BACK + 0.72); o.plate.rotation.x = -0.75; scene.add(o.plate);

    o.lamp = new T.Group(); scene.add(o.lamp);
    o.lampBody = model(o.lamp, 'lamp', 0.075, vox());
    o.flame = model(o.lamp, 'lampGlass', 0.075, new T.MeshBasicMaterial({ vertexColors: true })); o.flame.castShadow = false;
    var gc = smallCanvas(64, 64), g2 = gc.getContext('2d'), rg = g2.createRadialGradient(32, 32, 2, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,190,100,0.85)'); rg.addColorStop(0.35, 'rgba(255,150,60,0.28)'); rg.addColorStop(1, 'rgba(255,120,40,0)'); g2.fillStyle = rg; g2.fillRect(0, 0, 64, 64);
    o.glow = new T.Mesh(o.quad, new T.MeshBasicMaterial({ map: o.glowWest = canvasTex(gc), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); o.glow.position.set(0, 0.62, 0.1); o.glow.renderOrder = 11; o.lamp.add(o.glow);
    o.halo = new T.Mesh(o.quad, o.glow.material.clone()); o.halo.scale.set(3.6, 3, 1); o.halo.position.set(0, 0.5, -0.9); o.shelf.add(o.halo);      // behind the prize

    buildDealer();
    buildDicky();

    // deck
    o.deck = new T.Group(); scene.add(o.deck);
    o.slabs = []; for (i = 0; i < 12; i++) o.slabs.push(box(o.deck, CARD_W * 0.86, 0.02, CARD_W * 0.86 * RATIO, 0, i * 0.02 + 0.01, 0, mat(i % 2 ? '#f3e8d0' : '#a8936a')));
    var backs = new T.MeshBasicMaterial({ map: texFor('B') });    // every slab shows a card back
    o.slabs.forEach(function (b) { o.deckTop = new T.Mesh(o.quad, backs); o.deckTop.rotation.x = -Math.PI / 2; o.deckTop.position.y = 0.6; b.add(o.deckTop); });
    o.deck.rotation.y = -0.12;

    o.chips = new T.InstancedMesh(toGeometry(V.MODELS.chip, { size: 0.05, grain: 0.03 }), new T.MeshLambertMaterial({ vertexColors: true }), 600);
    o.chips.castShadow = o.chips.receiveShadow = true; o.chips.frustumCulled = false; o.chips.count = 0; scene.add(o.chips);
    o.dust = new T.InstancedMesh(o.cube, new T.MeshBasicMaterial(), 420);
    o.dust.frustumCulled = false; o.dust.count = 0; scene.add(o.dust);
  }

  /* ---------- the dealer ---------- */
  function buildDealer() {
    var d = o.dealer = new T.Group(), m = vox(), dark = mat('#20120c'), white = mat('#fffaf0'); scene.add(d);
    o.body = new T.Group(); d.add(o.body);
    o.torso = model(o.body, 'body', PX, m, 0, 0.12, 0);
    o.arms = [-1, 1].map(function (s) { var a = new T.Group(); a.position.set(s * 0.84 - 0.035, 0.76, 0); a.rotation.y = -s * 0.14; model(a, 'arm', PX, m); o.body.add(a); return a; });
    var h = o.head = new T.Group(); h.position.y = 1.08; o.body.add(h);
    o.eyeWhite = mat('#fffaf0'); o.pupil = dark; o.browMat = mat('#5a3419');
    o.skull = model(h, 'head', PX, m);
    o.hat = model(h, 'hat', PX, m, 0, 11 * PX, 0);
    o.eyes = [-1, 1].map(function (s) { var e = new T.Group(); e.position.set(s * 0.21, 8 * PX, 0.355); h.add(e); box(e, 0.2, 0.17, 0.03, 0, 0, 0, o.eyeWhite); var p = e.pupil = new T.Group(); e.add(p); box(p, 0.09, 0.115, 0.03, 0, 0, 0.02, dark); box(p, 0.032, 0.032, 0.02, 0.022, 0.03, 0.035, white); var l = e.lash = new T.Group(); e.add(l); box(l, 0.23, 0.028, 0.05, s * 0.01, 0.09, 0.02, dark); box(l, 0.05, 0.05, 0.05, s * 0.135, 0.11, 0.02, dark); return e; });
    o.brows = [-1, 1].map(function (s) { return box(h, 0.27, 0.07, 0.08, s * 0.21, 0.7, 0.38, o.browMat); });
    o.mouth = box(h, 0.26, 0.05, 0.05, 0, 0.1, 0.36, o.lips = mat('#7a2a20'));
    o.teeth = box(h, 0.2, 0.04, 0.05, 0, 0.12, 0.37, white);
  }
  /* brows: height, tilt, extra lift of one side; mouth: size; lean: back (-) or forward (+); eye: how open; hat and arms: how high */
  var MOODS = {
    neutral: { up: 0, tilt: 0, one: 0, mw: 0.24, mh: 0.045, lean: 0, eye: 1, hat: 0, arm: 0, turn: 0, teeth: 0 },
    smug: { up: -0.01, tilt: -0.1, one: 0.07, mw: 0.36, mh: 0.075, lean: 0.05, eye: 0.62, hat: 0, arm: 0, turn: 0.2, teeth: 1 },
    mad: { up: -0.055, tilt: 0.5, one: 0, mw: 0.3, mh: 0.085, lean: 0.13, eye: 0.8, hat: -0.02, arm: 0.1, turn: 0, teeth: 1 },
    shock: { up: 0.08, tilt: -0.3, one: 0, mw: 0.16, mh: 0.17, lean: -0.14, eye: 1.45, hat: 0.2, arm: 0.75, turn: 0, teeth: 0 }
  };
  var face = Object.assign({}, MOODS.neutral);
  /* The dealer watches the mouse (or the last tap), and looks away again when it rests for a while. */
  var gaze = { x: 0, y: 0, mx: 0, my: 0, at: -99 };
  function look(ev) { gaze.mx = ev.clientX; gaze.my = ev.clientY; gaze.at = time; }
  function updateGaze(dt) {
    var on = dealerRect && time - gaze.at < 8, dx = 0, dy = 0;
    if (gun) { on = true; dx = gun.at === 'dicky' ? 1 : 0; dy = gun.at === 'dicky' ? 0.8 : 0.3; }
    else if (on) { dx = (gaze.mx - dealerRect.x) / (W * 0.3); dy = (gaze.my - dealerRect.top - dealerRect.h * 0.4) / (H * 0.35); }
    gaze.x = ease(gaze.x, Math.max(-1, Math.min(1, dx)), 12, dt); gaze.y = ease(gaze.y, Math.max(-1, Math.min(1, dy)), 12, dt);
    o.eyes.forEach(function (e) { e.pupil.position.set(gaze.x * 0.054, -gaze.y * 0.026, 0); });
    return on;
  }
  /* The dealer's weapon, for players who ask for one shuffle too many: each world has its own (V.WEAPONS). It points along z.
     `live` is the part that moves or glows; `both` = the other hand helps. */
  var gun = null, gunAim = new T.Vector3(), gunQ = new T.Quaternion(), GUN_TIME = 3.2;
  S.pullGun = function (at) {                                      // at: 'you' or 'dicky'
    if (gun) return Promise.resolve();
    var w = o.dealerWorld || 1, k = V.WEAPONS[w], g = new T.Group(), live = null;
    g.position.set(0, -7 * PX, 15 * PX);
    model(g, 'weapon' + w, PX * k.size, vox(), 0, 0, 0, k.ops);
    if (k.live) live = model(g, 'weaponLive' + w, PX * k.size, k.glow ? new T.MeshBasicMaterial({ vertexColors: true }) : vox(), 0, 0, 0, k.live);
    if (k.turn) g.rotation.set(k.turn[0], k.turn[1], k.turn[2]);
    g.scale.setScalar(at === 'you' ? k.near : k.near * 0.63);
    o.arms[1].add(g); gun = { g: g, at: at, start: time, kind: k, live: live, z: g.rotation.z };
    return S.wait(GUN_TIME);
  };
  function aimGun() {
    if (!gun) return;
    var t = (time - gun.start) / GUN_TIME, k = smooth(t / 0.1) * (1 - smooth((t - 0.88) / 0.12)), a = o.arms[1];
    if (t >= 1) { a.remove(gun.g); gun.g.children.forEach(function (m) { m.material.dispose(); }); gun = null; return; }
    var still = calm.matches ? 0 : 1, draw = smooth((t - 0.14) / 0.3);
    if (gun.at === 'dicky') gunAim.set(L.dicky[0], 0.9 * L.propS, L.dicky[1]); else { gunAim.copy(camera.position); gunAim.x -= 2.2; gunAim.y -= 1; }      // a touch off centre, so you see the whole gun and not just the hole
    gunQ.copy(a.quaternion); a.lookAt(gunAim); a.quaternion.slerpQuaternions(gunQ, a.quaternion.clone(), k);
    a.position.z = 0.25 * k; gun.g.visible = k > 0.15;
    if (gun.kind.both) { gunQ.copy(o.arms[0].quaternion); o.arms[0].lookAt(gunAim); o.arms[0].quaternion.slerpQuaternions(gunQ, o.arms[0].quaternion.clone(), k * 0.8); }
    if (gun.kind.draw) gun.live.position.z = -gun.kind.draw * draw * PX + 0.012 * draw * Math.sin(time * 40) * still;                     // the string is pulled back and trembles
    if (gun.kind.glow) gun.live.material.color.set(gun.kind.glow).multiplyScalar(0.7 + 0.6 * draw * (0.6 + 0.4 * Math.sin(time * 23) * still));
    if (gun.kind.swing) gun.g.rotation.z = gun.z + gun.kind.swing * Math.sin(time * 2.4) * still;
  }
  function updateDealer(dt) {
    var m = MOODS[(theme && theme.mood) || 'neutral'] || MOODS.neutral, k, idle = calm.matches ? 0 : 1, mad = m === MOODS.mad ? idle : 0, hands = placeDeck(), watching = updateGaze(dt);
    for (k in face) face[k] = ease(face[k], m[k], 9, dt);
    st.blink -= dt;
    if (st.blink < -0.12) st.blink = rnd(2, 5);
    o.eyes.forEach(function (e) { e.scale.y = (st.blink < 0 ? 0.12 : face.eye) * (o.belle ? 1.2 : 1); });
    o.brows.forEach(function (b, i) { b.position.y = 0.7 + face.up + (i ? face.one : 0) + (o.belle ? 0.035 : 0); b.rotation.z = (i ? 1 : -1) * (face.tilt - (o.belle ? 0.16 : 0)); });
    o.mouth.scale.set(face.mw * (o.belle ? 0.8 : 1), face.mh * (o.belle ? 1.5 : 1), 0.05); o.mouth.position.y = 0.13 - face.mh / 2;
    o.teeth.visible = face.teeth > 0.5; o.teeth.scale.x = face.mw * 0.82; o.teeth.position.y = 0.12 - face.mh * 0.3;
    o.body.rotation.x = face.lean; o.body.position.y = Math.sin(time * 1.1) * 0.012 * idle;
    o.head.rotation.set(gaze.y * 0.12 * idle, (watching ? 0 : Math.sin(time * 0.37) * 0.1) * idle + face.turn * (watching ? 0.3 : 1) + gaze.x * 0.32 * idle, Math.sin(time * 0.53) * 0.02 * idle);
    o.hat.position.y = 11 * PX + face.hat;
    o.arms.forEach(function (a, i) { a.rotation.x = -face.arm - (i ? 0 : Math.max(0, Math.sin(time * 9)) * 0.16 * mad) - face.lean - hands * 0.12; a.position.z = hands * 0.42; a.rotation.y = (i ? -1 : 1) * (0.14 + hands * 0.2 + (hands > 0.9 ? Math.sin(time * 5.5) * 0.09 * idle : 0)); });   // when mad he drums a fist on the table
    var s = L.dealerS * (theme && theme.boss ? 1.1 : 1) * (1 + st.dealerPulse * 0.05);
    o.dealer.visible = st.dealerShow > 0.02;
    o.dealer.scale.setScalar(s);
    o.dealer.position.set(0, -(1 - st.dealerShow) * 2.6, TABLE_BACK - 1.2);       // clear of the rail
    aimGun();
  }
  S.setDealerMood = function (mood) {
    if (!theme || !theme.dealer || theme.mood === mood) return;
    theme.mood = mood;
    st.dealerPulse = Math.max(st.dealerPulse, 0.6);
  };
  S.dealerRect = function () { return dealerRect; };

  /* ---------- Dicky, in his plastic bag ---------- */
  var fish = { x: 0, y: 0.45, tx: 0, ty: 0.45, dir: 1, face: 1, wait: 0, jump: 0, sink: 0, shock: 0, show: 0 };
  function buildDicky() {
    var d = o.dicky = new T.Group(), f = o.fish = new T.Group(), lit = vox({ emissive: new T.Color('#ff5a00'), emissiveIntensity: 0.55 }), u = 0.07; scene.add(d);
    var lean = new T.Group(); lean.position.y = 0.42; lean.rotation.x = -0.75; f.scale.setScalar(1.12); d.add(lean); lean.add(f);   // tipped back, so you see his face from above
    model(f, 'fish', 0.04, lit); o.tail = new T.Group(); o.tail.position.x = -0.2; f.add(o.tail); model(o.tail, 'tail', 0.04, lit);
    o.fins = [-1, 1].map(function (s) { return box(f, 0.13, 0.05, 0.1, -0.02, -0.05, s * 0.16, mat('#ef5f12')); });
    o.fishEyes = [-1, 1].map(function (s) { var e = box(f, 0.1, 0.1, 0.03, 0.15, 0.05, s * 0.14, new T.MeshBasicMaterial({ color: 0xffffff })); box(e, 0.55, 0.55, 1, 0.12, 0, s * 0.6, new T.MeshBasicMaterial({ color: 0x140a08 })); return e; });
    var lid = new T.MeshBasicMaterial({ color: 0xef6a1a }), dark = new T.MeshBasicMaterial({ color: 0x3a0d06 }), pink = new T.MeshBasicMaterial({ color: 0xff5a6a }), drop = new T.MeshBasicMaterial({ color: 0x7fd0ff }), air = new T.MeshBasicMaterial({ color: 0xe8fbff });
    function pair(make) { return [-1, 1].map(make); }
    o.fishSkin = lit;
    o.face = {
      pupils: o.fishEyes.map(function (e) { return e.children[0]; }),
      mouth: [0.12, 0.165, 0.21].map(function (x) { return box(f, 0.05, 0.034, 0.27 - (x - 0.12) * 0.7, x, -0.075, 0, dark); }),
      brows: pair(function (s) { return box(f, 0.13, 0.028, 0.04, 0.15, 0.17, s * 0.14, dark); }),
      lids: pair(function (s) { return box(f, 0.17, 0.06, 0.05, 0.15, 0.1, s * 0.15, lid); }),
      cheeks: pair(function (s) { return box(f, 0.06, 0.04, 0.03, 0.07, -0.05, s * 0.128, pink); }),
      tears: pair(function (s) { return box(f, 0.05, 0.05, 0.05, 0.13, 0, s * 0.19, drop); }),
      hics: [0, 1, 2, 3].map(function () { return box(f, 0.04, 0.04, 0.04, 0.27, 0, 0, air); })
    };
    Object.keys(o.face).forEach(function (k) { o.face[k].forEach(function (b) { b.castShadow = b.receiveShadow = false; }); });
    var shadow = new T.Mesh(o.quad, new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(0.06, 0.004, 0.03); shadow.scale.set(0.8, 0.6, 1); d.add(shadow);
    model(d, 'water', u, clear('#5cc4ff', 0.2)); o.surface = box(d, 11 * u, 0.02, 7 * u, 0, 9 * u, 0, mat('#c8efff', { transparent: true, opacity: 0.16, depthWrite: false })); o.surface.castShadow = o.surface.receiveShadow = false; o.surface.renderOrder = 10;
    model(d, 'bag', u, clear('#f2fbff', 0.13)).renderOrder = 12;
    var sh = model(d, 'shine', u, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false })); sh.renderOrder = 13;
    model(d, 'tie', u, vox());
    d.traverse(function (m) { m.castShadow = m.receiveShadow = false; });                   // he stays bright; the soft patch under the bag is his shadow
  }
  /* win | big | lose | shock | happy */
  /* His lasting mood: 'happy', 'sad' or 'neutral', set by how much you drank; tipsy = how drunk you are, 0-4. */
  S.setDickyMood = function (mood, tipsy) { fish.base = mood; fish.tipsy = tipsy; };
  var SKINS = { happy: '#fff0c0', sad: '#8fa6d8', shock: '#ffffff', neutral: '#ffffff', drunk: '#ff9fb4' };
  function dickyFace(dt) {
    var mood = fish.shock > 0 ? 'shock' : fish.sink > 0 ? 'sad' : fish.jump > 0 ? 'happy' : fish.base || 'neutral', tipsy = fish.tipsy || 0, dizzy = tipsy >= 2, still = calm.matches;
    var bend = mood === 'happy' ? 0.05 : mood === 'sad' ? -0.05 : 0, F = o.face;
    F.mouth.forEach(function (b, i) {
      b.visible = mood !== 'shock' || i === 1;
      b.scale.y = mood === 'shock' ? 0.09 : 0.034;
      b.position.y = -0.085 + (i === 1 ? -bend / 2 : bend / 2) + (dizzy && mood !== 'shock' ? (i - 1) * 0.02 + (still ? 0 : Math.sin(time * 4 + i * 2) * 0.012) : 0);
    });
    F.brows.forEach(function (b) { b.visible = mood !== 'neutral' && !dizzy; b.position.y = mood === 'sad' ? 0.145 : 0.17; b.rotation.z = mood === 'sad' ? -0.5 : 0.12; });
    F.lids.forEach(function (b) { b.visible = dizzy; b.scale.y = 0.03 + tipsy * 0.014; b.position.y = 0.135 - b.scale.y / 2; });
    F.cheeks.forEach(function (b) { b.visible = tipsy > 0 || mood === 'happy'; });
    F.pupils.forEach(function (b, i) {
      var a = still ? 0.8 : time * 5 * (i ? 1 : -1);
      b.position.x = dizzy ? Math.cos(a) * 0.22 : 0.12; b.position.y = dizzy ? Math.sin(a) * 0.22 - 0.1 : mood === 'sad' ? -0.2 : mood === 'happy' ? 0.1 : 0;
      b.scale.x = b.scale.y = mood === 'shock' ? 0.35 : mood === 'happy' ? 0.7 : 0.55;
    });
    F.tears.forEach(function (b, i) { var t = still ? 0.4 : (time * 0.7 + i * 0.5) % 1; b.visible = mood === 'sad'; b.position.y = 0 - t * 0.24; b.scale.setScalar(0.075 * (1 - t * 0.4)); });
    F.hics.forEach(function (b, i) { var t = still ? 0.3 + i * 0.2 : (time * 0.55 + i / 3) % 1; b.visible = tipsy > 0 && i < tipsy; b.position.set(0.27 + Math.sin(t * 9 + i) * 0.04, -0.02 + t * 0.32, 0); b.scale.setScalar(0.03 + t * 0.035); });
    var tint = col.set(dizzy ? SKINS.drunk : SKINS[mood]); o.fishSkin.color.lerp(tint, Math.min(1, dt * 4)); o.fishSkin.emissiveIntensity = ease(o.fishSkin.emissiveIntensity, mood === 'sad' && !dizzy ? 0.12 : 0.55, 4, dt);
    if (still) return;
    if (dizzy) {                                                 // sways, then rolls; hammered = belly up
      o.fish.rotation.z += Math.sin(time * 1.6) * 0.2 * tipsy; o.fish.rotation.x = tipsy >= 4 ? Math.PI * 0.85 + Math.sin(time) * 0.3 : Math.sin(time * 1.1) * 0.22 * tipsy;
      o.fish.position.x += Math.sin(time * 1.3) * 0.02 * tipsy;
    } else if (mood === 'happy') {                               // dances
      o.fish.rotation.z += Math.sin(time * 7) * 0.16; o.fish.position.y += Math.abs(Math.sin(time * 3.5)) * 0.045;
    } else if (mood === 'sad') { o.fish.rotation.z = -0.22; o.fish.position.y -= 0.05; }
  }
  S.dickyReact = function (kind) {
    if (kind === 'win' || kind === 'big' || kind === 'happy') fish.jump = kind === 'big' ? 2 : 1;
    if (kind === 'lose') fish.sink = 2.6;
    if (kind === 'big' || kind === 'shock') fish.shock = 1.2;
  };
  function updateDicky(dt) {
    fish.show = ease(fish.show, st.mode === 'table' ? 1 : 0, 4, dt);
    fish.wait -= dt;
    if (fish.wait <= 0) { fish.tx = rnd(-0.03, 0.05); fish.ty = rnd(0.32, 0.46); fish.wait = rnd(1.2, 3.6); }
    if (fish.sink > 0) { fish.ty = 0.22; fish.sink -= dt; }
    if (Math.abs(fish.tx - fish.x) > 0.02) fish.dir = fish.tx > fish.x ? 1 : -1;
    fish.x = ease(fish.x, fish.tx, 1.4, dt); fish.y = ease(fish.y, fish.ty, 1.6, dt); fish.face = ease(fish.face, fish.dir, 7, dt);
    fish.jump = Math.max(0, fish.jump - dt * 1.5); fish.shock = Math.max(0, fish.shock - dt);
    o.fish.position.set(fish.x, fish.y - 0.42 + Math.abs(Math.sin(fish.jump * Math.PI)) * 0.14 + Math.sin(time * 2.3) * 0.012, 0);
    o.fish.rotation.set(0, (1 - fish.face) * Math.PI / 2, fish.sink > 0 ? -0.25 : 0);
    var es = 0.15 * (fish.shock > 0 ? 1.4 : 1), wag = calm.matches ? 0 : Math.sin(time * (fish.jump > 0 ? 16 : 6));
    o.fishEyes.forEach(function (e) { e.scale.set(es, es, 0.03); });
    o.tail.rotation.y = wag * 0.35; o.fins.forEach(function (b, i) { b.rotation.z = (i ? 1 : -1) * wag * 0.3 - 0.3; });
    dickyFace(dt);
    o.dicky.visible = fish.show > 0.02;
    o.dicky.scale.setScalar(Math.max(0.01, fish.show) * L.propS);
    o.dicky.position.set(L.dicky[0], 0, L.dicky[1]);
    o.deck.visible = o.dicky.visible;
  }

  /* ---------- screen, camera ---------- */
  /* Pixel on the screen -> point in front of the camera, `d` away. */
  function camPoint(out, x, y, d) { return out.set((x - W / 2) * d / focal, (L.cy - y) * d / focal, -d); }
  function coverScreen(m, d) { camPoint(v1, W / 2, H / 2, d); m.position.copy(v1); m.scale.set(W * d / focal * 1.02, H * d / focal * 1.02, 1); }

  S.resize = function () {
    W = canvas.clientWidth || root.innerWidth; H = canvas.clientHeight || root.innerHeight;
    var name = W / H < 0.8 ? 'portrait' : H < 520 ? 'landscape' : 'desktop', src = LAYOUTS[name], k = Math.min(W / src.ref[0], H / src.ref[1]);
    L = Object.assign({ name: name }, src);
    L.dealerS = name === 'landscape' ? 0.95 : 1; L.drinkS = name === 'landscape' ? 1 : name === 'desktop' ? 0.78 : 0.95; L.propS = name === 'landscape' ? 1.3 : name === 'desktop' ? 1 : 0.95;
    L.cy = src.boardY * (name === 'desktop' ? k : H / src.ref[1]);
    focal = src.ppu * k * CAM;
    // your hand: as wide as the screen allows; the buttons under it have a fixed height on phones
    var h = src.hand, hk = name === 'desktop' ? k : Math.min(W / src.ref[0], H / (src.ref[1] * 0.75));
    hand = { w: h.w * hk, gap: h.gap * hk, pairGap: h.pairGap * hk, y: H - h.up * (name === 'desktop' ? k : 1), k: hk };

    var dpr = Math.min(root.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(low ? Math.max(1, dpr * 0.6) : dpr);
    renderer.setSize(W, H, false);
    var n = 0.5, f = 90, s = n / focal;
    camera.projectionMatrix.makePerspective(-W / 2 * s, W / 2 * s, L.cy * s, -(H - L.cy) * s, n, f);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    aim(0, 0, 0);

    [o.vignette, o.flash, o.fade].forEach(function (m) { coverScreen(m, 1); });
    var wh = L.cy * 1.05, aspect = W / wh, img = 1600 / 640;     // the wall fills the screen above the table
    [o.wall, o.ghost].forEach(function (m, i) {
      var d = FAR_D - i; camPoint(v1, W / 2, wh / 2, d); m.position.copy(v1); m.scale.set(W * d / focal * 1.06, wh * d / focal * 1.06, 1);
    });
    o.wallFit = aspect < img ? [aspect / img, 1] : [1, img / aspect];
    fitWall();
    buildTable();
    placeDeck();
    o.shelf.position.set(L.name === 'portrait' ? -1.75 : -3, L.name === 'portrait' ? 1.02 : 1.3, L.name === 'portrait' ? -4.65 : -5);
    o.lamp.position.set(L.lamp, 0, TABLE_BACK - 0.75); o.glowLight.position.set(L.lamp - 0.3, 1.0, TABLE_BACK - 0.35);
    o.glow.scale.setScalar(3.4);
    for (var uid in cards) if (cards[uid].home) cards[uid].home();   // slide the cards to the new layout
    extras.forEach(function (e) { if (e.home) { var p = e.home(); e.x = e.tx = p[0]; e.z = e.tz = p[1]; } });
  };
  /* Bottles for one shelf as a single mesh: small groups with air between them, two rows deep, half of them this world's own drinks. */
  function stock(w, n) {
    var key = 'stock' + w + '-' + n; if (geo[key]) return geo[key];
    var ops = [], own = A.SHELF[w];
    for (var back = 1; back >= 0; back--) for (var i = -16; i <= 16; i++) {
      var r = (i * 7 + n * 11 + back * 5 + w * 3 + 700) % 14, sh = r < 7 ? own : A.SHELF[(r + i + n + 70) % 7 + 1], k = (r * 3 + i + n + 140) % 7, x = i * 10 + (back % 2) * 5, post = ((x / 38.62 - 0.5) % 1 + 1) % 1;
      if (V.BACKS[w] && V.openBay(Math.round((x * 0.725 + (n ? 0 : 37)) / V.BAY))) continue;         // nothing in front of the view
      if (n && Math.min(post, 1 - post) < 0.14) continue;          // room for the uprights
      if (Math.abs(x) < (n < 2 ? 15 : 0) || (i + n * 2 + 32) % 5 < 2) continue;
      V.vessel(sh.shapes[k], sh.colors[k], 1).forEach(function (q) { q = q.slice(); q[1] += x; q[3] -= back * 8; if (back && q[7] && q[7][0] === '#') q[7] = '#' + col.set(q[7]).multiplyScalar(0.62).getHexString(); if (q[0] === 'm') { ops.push(['b', q[1], q[2], q[3], q[4], q[5], q[6], q[7]], ['b', 2 * x - q[1] - q[4], q[2], q[3], q[4], q[5], q[6], q[7]]); } else ops.push(q); });
    }
    return (geo[key] = toGeometry(ops, { size: 0.058, grain: 0.05 }));
  }
  /* What stands behind the dealer: the wooden cabinet of the Wild West, or that world's own wall (backs.js), built the first time you come there. */
  function dressBack(w) {
    if (o.backFor === w) return; o.backFor = w;
    var own = V.BACKS[w], key = 'back' + w, b;
    o.cabinet.visible = !own; o.back.clear();
    if (own && !walls[key]) {
      b = V.back(w); var c = smallCanvas(26 * V.BAY, 174); b.wall(c, -6.5 * V.BAY, 2 * SHELF_UP / 0.08 - 43.5); walls[key] = canvasTex(c, true);
      ['frame', 'shine', 'shelf', 'edge'].forEach(function (n) { geo[key + n] = toGeometry(b[n], { size: 0.08 }); });
    }
    if (own) {
      var put = function (n, y, m) { var g = new T.Mesh(geo[key + n], m); g.position.y = y; g.receiveShadow = m === o.backMat; o.back.add(g); };
      put('frame', 0, o.backMat); put('shine', 0, o.shineMat);
      for (var i = 0; i < 4; i++) { put('shelf', i * SHELF_UP, o.backMat); put('edge', i * SHELF_UP, own.glow ? o.shineMat : o.backMat); }
    }
    o.nook.material.map = own ? walls[key] : o.nookWest; o.nook.scale.x = (own ? 13 * V.BAY * 0.08 : 13 * 2.24);
    o.lampBody.geometry = geo['lamp' + w] || (geo['lamp' + w] = toGeometry(own ? own.lamp : V.MODELS.lamp, { size: 0.075 }));
    o.flame.geometry = geo['flame' + w] || (geo['flame' + w] = toGeometry(own ? own.flame : V.MODELS.lampGlass, { size: 0.075 }));
    o.glowLight.color.set(own ? own.light : 0xffa850);
    if (own && !o.glowWhite) { var gc = smallCanvas(64, 64), g2 = gc.getContext('2d'), rg = g2.createRadialGradient(32, 32, 2, 32, 32, 32); rg.addColorStop(0, 'rgba(255,255,255,0.8)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.24)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = rg; g2.fillRect(0, 0, 64, 64); o.glowWhite = canvasTex(gc); }
    [o.glow, o.halo].forEach(function (g) { g.material.map = own ? o.glowWhite : o.glowWest; g.material.color.set(own ? own.light : '#ffffff'); });
  }
  /* The padded rail and the ledge the community cards lean on, sized for this layout. */
  function buildTable() {
    if (!L.name) return;
    var world = theme ? theme.worldId : 1, own = V.TABLES[world];
    if (o.builtFor === L.name + world) return;
    var u = 0.12, w = Math.round(L.hx / u), d = Math.round((L.front - TABLE_BACK) / u), R = Math.round(d * 0.42), r = L.board, n = Math.round(5 * r.s * 1.05 * CARD_W / 2 / 0.08) + 1, ops = [], z;
    o.builtFor = L.name + world; o.alive = [];
    [o.rails, o.rack].forEach(function (g) { while (g.children.length) { g.children[0].traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); g.remove(g.children[0]); } });
    function add(group, ops, size, x, y, z, m) { var b = new T.Mesh(toGeometry(ops, { size: size, grain: m === o.edge ? 0 : 0.1 }), m || o.wood); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; group.add(b); }
    /* half the table's width at row z, `off` cubes outside the felt; -1 = the row is past the end */
    function half(z, off) {
      var a = z + 0.5 < R ? R - z - 0.5 : z + 0.5 > d - R ? z + 0.5 - d + R : 0, q = R + off;
      return a >= q ? -1 : Math.round(w - R + Math.sqrt(q * q - a * a));
    }
    function ring(from, to, y, h, c) {
      for (z = -to; z < d + to; z++) {
        var out = half(z, to), inn = half(z, from); if (out < 0) continue;
        if (inn < 0) ops.push(['b', -out, y, z, out * 2, h, 1, c]); else ops.push(['m', -out, y, z, out - inn, h, 1, c]);
      }
    }
    if (own) { dressTable(own, u, w, d, R, half, ring, ops, add); ops = []; }
    else {
    ring(0, 1, -2, 2, '#ffdf9a');                              // brass edge, a fat padded leather rail, and the wooden skirt
    ring(1, 7, -4, 5, '#9a8074'); ring(2, 6, 1, 1, '#b0958a'); ring(3, 5, 2, 1, '#c2a89c');
    ring(3, 6, -14, 10, '#6a5a50');
    [[-0.62, d + 4], [0.62, d + 4], [-1, d * 0.5], [1, d * 0.5]].forEach(function (q) {   // cup holders
      var x = Math.abs(q[0]) === 1 ? q[0] * (w + 4) : Math.round(q[0] * (w - R * 0.4)), y = Math.round(q[1]);
      if (Math.abs(q[0]) !== 1 && Math.abs(x) > w - R) return;
      ops.push(['b', x - 2, 1, y - 3, 4, 2, 6, '#ffe2a0'], ['b', x - 3, 1, y - 2, 6, 2, 4, '#ffe2a0'], ['b', x - 2, 2, y - 2, 4, 1, 4, '#120c0c']);
    });
    add(o.rails, ops, u, 0, 0, TABLE_BACK);
    }
    add(o.rack, [['b', -n, 0, 0, n * 2, 1, 1, '#ffffff'], ['m', -n, 0, -3, 2, 1, 3, '#ffffff'], ['m', -n, 1, 0, 1, 1, 1, '#ffffff']], 0.08, 0, 0, r.z + Math.cos(r.tilt) * CARD_W * r.s * RATIO / 2 + 0.01);
    o.feltTop.scale.set(L.hx * 2, L.front - TABLE_BACK, 1); o.feltTop.position.set(0, 0, (L.front + TABLE_BACK) / 2);
    drawFelt();
  }
  /* A table from tables.js: its rail cube by cube, a glowing edge, and what lives on it. */
  function dressTable(own, u, w, d, R, half, ring, ops, add) {
    var x, y, z, k, c, edge = [];
    ring(3, 6, -14, 10, own.skirt);
    for (z = -7; z < d + 7; z++) {
      var out = half(z, 7), inn = Math.max(0, half(z, 0)); if (out < 0) continue;
      for (x = inn; x < out; x++) for (k = -1; k < 2; k += 2) {
        var r = V.rim(k * (x + 0.5), z + 0.5, w, d, R), at = k > 0 ? x : -x - 1;
        if (x < half(z, 1)) { edge.push(['b', at, -2, z, 1, 2, 1, own.edge]); continue; }
        ops.push(['b', at, -4, z, 1, 4, 1, own.rail(r.a, r.e, 0)]);
        for (y = 0; y < 4; y++) if ((c = own.rail(r.a, r.e, y))) ops.push(['b', at, y, z, 1, 1, 1, c]);
      }
    }
    add(o.rails, ops, u, 0, 0, TABLE_BACK, o.stone); add(o.rails, edge, u, 0, 0, TABLE_BACK, o.edge);
    own.things.forEach(function (t, i) {
      var g = new T.Group(), a = t.at[2] * Math.PI / 180, q = R * u, cx = L.hx - q + Math.cos(a) * (q + 0.5), cz = Math.sin(a) * (q + 0.5);
      g.position.set(t.at[0] * cx, 0.3, t.at[1] === 'b' ? TABLE_BACK + q - cz : L.front - q + cz); o.rails.add(g);
      function part(ops, m, px) { var b = new T.Mesh(toGeometry(ops, { size: t.size }), m); b.position.x = px || 0; b.castShadow = m === o.stone; g.add(b); return b; }
      var e = { g: g, move: t.move, n: i * 1.7, x: g.position.x, y: 0.3, z: g.position.z };
      if (t.ops) part(t.ops, o.stone);
      if (t.core) e.core = part(t.core, new T.MeshBasicMaterial({ vertexColors: true, color: t.glow })), e.glow = new T.Color(t.glow);
      if (t.fish) e.tail = part([['b', -6, -2, 0, 2, 1, 1, t.fish], ['b', -6, 1, 0, 2, 1, 1, t.fish], ['b', -4, -1, 0, 2, 2, 1, t.fish]], o.stone), part([['e', 1, 0, 0.5, 3.6, 2.6, 1.6, t.fish], ['b', 0, -2, -1, 1, 5, 3, '#ffffff'], ['b', 3, 0, 1, 1, 1, 1, '#14141c'], ['b', 3, 0, -1, 1, 1, 1, '#14141c']], o.stone);
      if (t.wings) {
        part([['b', 0, 0, -2, 1, 1, t.bat ? 4 : 5, '#1c1418']], o.stone);
        e.wings = [-1, 1].map(function (s) { var x0 = s < 0 ? -5 : 1; return part([['b', x0, 0, -3, 5, 1, 3, t.wings], ['b', x0 + (s < 0 ? 1 : 0), 0, 0, 4, 1, t.bat ? 1 : 3, t.wings]].concat(t.bat ? [] : [['b', s < 0 ? -5 : 5, 0, -3, 1, 1, 1, '#14141c'], ['b', s < 0 ? -3 : 3, 0, -2, 1, 1, 1, '#ffffff']]), o.stone); });
      }
      if (t.move) o.alive.push(e);
    });
  }
  /* Leaves sway, flames lick, lamps blink, butterflies and fish go round. */
  function updateTable() {
    var own = theme && V.TABLES[theme.worldId]; if (!own) return;
    var t = calm.matches ? 0 : time;
    o.edge.color.setScalar(0.85 + 0.2 * Math.sin(t * 1.3));
    o.alive.forEach(function (e) {
      var g = e.g, n = e.n, k;
      if (e.move === 'sway') { g.rotation.z = 0.07 * Math.sin(t * 1.1 + n) + 0.03 * Math.sin(t * 2.7 + n); g.rotation.x = 0.05 * Math.sin(t * 0.9 + n * 2); }
      else if (e.move === 'flame') { e.core.scale.set(1 - 0.08 * Math.sin(t * 13 + n), 1 + 0.05 * Math.sin(t * 9 + n * 3) + 0.03 * Math.sin(t * 17), 1); e.core.material.color.copy(e.glow).multiplyScalar(1.05 + 0.15 * Math.sin(t * 11 + n)); }
      else if (e.move === 'glow') { e.core.position.y = 0.05 * Math.sin(t * 0.9 + n); e.core.rotation.y = t * 0.4; e.core.material.color.copy(e.glow).multiplyScalar(0.85 + 0.25 * Math.sin(t * 1.7 + n)); }
      else if (e.move === 'blink') e.core.material.color.copy(e.glow).multiplyScalar(Math.sin(t * 2.6 + n) > 0 ? 1.2 : 0.3);
      else if (e.move === 'drift') { g.position.x = e.x + 0.16 * Math.sin(t * 0.35 + n); g.position.y = e.y + 0.03 * Math.sin(t * 0.8 + n); }
      else { k = t * (e.move === 'fly' ? 0.55 : 0.4) + n; g.position.set(e.x + 0.7 * Math.sin(k), e.y + 0.75 + 0.16 * Math.sin(k * 3.1), e.z + 0.3 * Math.sin(k * 2)); g.rotation.y = Math.atan2(-0.6 * Math.cos(k * 2), 0.7 * Math.cos(k)) - (e.wings ? Math.PI / 2 : 0); }
      if (e.wings) { k = 0.25 + 0.8 * Math.abs(Math.sin(t * 9 + n)); e.wings[0].rotation.z = -k; e.wings[1].rotation.z = k; }
      if (e.tail) e.tail.rotation.y = 0.4 * Math.sin(t * 7 + n);
    });
  }
  /* What is printed in the middle: every bar shows its world's emblem in thread; a boss's table has a big medallion, which the player can change. */
  function centre(w, size, boss) {
    var cv = smallCanvas(size, size), c = cv.getContext('2d'), m = size / 2, pic = boss && A.tablePic(w), pal = A.worldDeck(w), k;
    function disc(r, color) { c.fillStyle = color; c.beginPath(); c.arc(m, m, r, 0, 7); c.fill(); }
    if (!boss) { c.fillStyle = c.strokeStyle = 'rgb(255,226,150)'; A.EMBLEMS[w](c, m, m, size * 0.34); return X.pixelate(cv, size, size); }
    disc(m - 1, '#1a0e0a'); disc(m - 2, '#f2c14e'); disc(m * 0.9, '#8a5a18'); disc(m * 0.86, pal.back);
    for (k = 0; k < 28; k++) { c.fillStyle = k % 7 ? '#f2c14e' : '#fff2c0'; c.fillRect(m + Math.cos(k * Math.PI / 14) * m * 0.79 - 1, m + Math.sin(k * Math.PI / 14) * m * 0.79 - 1, 2, 2); }
    disc(m * 0.72, '#f2c14e'); disc(m * 0.68, pal.back);
    c.save(); c.beginPath(); c.arc(m, m, m * 0.68, 0, 7); c.clip();
    if (pic) { var pw = pic.naturalWidth || pic.width, ph = pic.naturalHeight || pic.height, f = m * 1.36 / Math.min(pw, ph); c.drawImage(pic, m - pw * f / 2, m - ph * f / 2, pw * f, ph * f); }
    else { c.fillStyle = '#f2c14e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + Math.round(m) + 'px Georgia, serif'; c.fillText('7', m, m * 1.04); }
    c.restore();
    return X.pixelate(cv, size, size);
  }
  /* The cloth, cut to the table's round ends: a darker racetrack where the chips lie, a golden betting line, and the print in the middle. */
  function drawFelt() {
    if (!theme || !L.name) return;
    var q = 0.035, w = Math.round(L.hx * 2 / q), h = Math.round((L.front - TABLE_BACK) / q), cv = smallCanvas(w, h), c = cv.getContext('2d'), R = h * 0.42, i, x, y;
    function oval(e, r) { c.beginPath(); c.moveTo(e + r, e); c.arcTo(w - e, e, w - e, h - e, r); c.arcTo(w - e, h - e, e, h - e, r); c.arcTo(e, h - e, e, e, r); c.arcTo(e, e, w - e, e, r); c.closePath(); }
    theme.printed = A.deckVersion();
    c.fillStyle = theme.felt; oval(0, R); c.fill(); c.save(); c.clip();
    var own = V.TABLES[theme.worldId], line = own ? own.line : '#ffd678';
    if (own) {
      var img = c.getImageData(0, 0, w, h), felt = V.tableRgb(theme.felt), p, r, v;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) { r = V.rim(x + 0.5 - w / 2, y + 0.5, w / 2, h, R); if (r.e > 1) continue; v = own.surface({ x: x, y: y, i: -r.e, a: r.a, half: r.half, felt: felt }); p = (y * w + x) * 4; img.data[p] = v[0]; img.data[p + 1] = v[1]; img.data[p + 2] = v[2]; }
      c.putImageData(img, 0, 0);
    } else {
    c.fillStyle = 'rgba(0,0,0,0.26)'; c.fillRect(0, 0, w, h);
    c.fillStyle = theme.felt; oval(26, R - 26); c.fill();
    c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,0.045)';   // small diamonds woven into the cloth
    for (y = 6; y < h; y += 12) for (x = 6 + (y % 24 ? 6 : 0); x < w; x += 12) { c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); }
    c.restore();
    }
    c.globalAlpha = 0.75;
    c.strokeStyle = line; c.lineWidth = 2; oval(26, R - 26); c.stroke();
    c.globalAlpha = 0.3; c.lineWidth = 1; oval(31, R - 31); c.stroke(); c.globalAlpha = 1;
    for (i = 0; i < w * h * 0.12; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.035)'; c.fillRect(Math.floor(Math.random() * w / 2) * 2, Math.floor(Math.random() * h / 2) * 2, 2, 2); }
    var s = Math.round((theme.boss ? 2.9 : 2.2) / q); c.imageSmoothingEnabled = false; c.globalAlpha = theme.boss ? 1 : 0.4;
    c.drawImage(centre(theme.worldId, s, theme.boss), Math.round(w / 2 - s / 2), Math.round((0.45 - TABLE_BACK) / q - s / 2));
    c.restore();
    if (o.felt.map) o.felt.map.dispose();
    o.felt.map = canvasTex(cv); o.felt.map.anisotropy = renderer.capabilities.getMaxAnisotropy(); o.felt.needsUpdate = true;
  }
  function fitWall() {
    var t = o.wall.material.map;
    if (!t || !o.wallFit) return;
    t.repeat.set(o.wallFit[0], o.wallFit[1]); t.offset.set((1 - o.wallFit[0]) / 2, (1 - o.wallFit[1]) / 2);
  }
  function aim(swayX, swayY, roll) {
    var p = L.pitch * Math.PI / 180;
    camera.position.set(swayX, CAM * Math.sin(p) + swayY, CAM * Math.cos(p));
    camera.rotation.set(-p, 0, roll);
    camera.updateMatrixWorld();
  }
  function project(x, y, z) {
    v1.set(x, y, z).project(camera);
    return { x: (v1.x * 0.5 + 0.5) * W, y: (0.5 - v1.y * 0.5) * H };
  }
  S.project = function (x, y, z) { return project(x, y, z); };

  var aside = false;
  /* After the showdown your cards leave the middle, where the button is. */
  S.setAside = function (on) { if (on === aside) return; aside = on; for (var uid in cards) if (cards[uid].home) cards[uid].home(); };
  function slotX(slot) {
    var pair = aside && slot >> 1 === 1 ? 2 : slot >> 1, pw = hand.w * 2 + hand.gap;
    return W / 2 + (pair - 1) * (pw + hand.pairGap) + ((slot & 1) - 0.5) * (hand.w + hand.gap);
  }
  S.pairAnchor = function (p) { return { x: (slotX(p * 2) + slotX(p * 2 + 1)) / 2, y: hand.y + hand.w * RATIO / 2 + 5 }; };
  /* Where this bar's prize bottle stands: on the top shelf, above the back bar. */
  S.prizeSpot = function () { var q = o.shelf.position, p = project(q.x, q.y, q.z); return { x: p.x, y: p.y + 1, size: p.y - project(q.x, q.y + (L.name === 'desktop' ? 1.05 : 0.8), q.z).y }; };
  /* Where the five shared cards lie, on screen. */
  S.boardBox = function () { var r = L.board, w = CARD_W * r.s * 1.05 * 2.5, h = CARD_W * RATIO * r.s, a = S.project(-w, h * Math.sin(r.tilt), r.z - h / 2 * Math.cos(r.tilt)), b = S.project(w, 0, r.z + h / 2 * Math.cos(r.tilt)), c = S.project(-w, 0, r.z + h / 2 * Math.cos(r.tilt)); return { left: c.x, top: a.y, width: b.x - c.x, height: b.y - a.y }; };
  S.slotBox = function (slot) { return { x: slotX(slot), y: hand.y, w: hand.w, h: hand.w * RATIO }; };
  S.pairBox = function (p) { return { x: (slotX(p * 2) + slotX(p * 2 + 1)) / 2, y: hand.y, size: hand.w * RATIO }; };
  S.anchor = function (name) {
    if (name === 'dicky') return project(L.dicky[0], 1.15 * L.propS, L.dicky[1]);
    if (name === 'muck') return project(L.muck[0], 0, L.muck[1] + 0.75);
    if (name === 'deck') return project(L.deck[0], 0, L.deck[1] + 0.7);
    if (name === 'dealer') return project(0, 0, L.dealer.z - 0.8);
    if (name === 'far') return project(0, 0, TABLE_BACK);
    return project(0, 0, 0);
  };

  /* main.js speaks in the flat table's coordinates. Every point it uses is one of these spots. */
  function flatSlot(slot) { return { x: ((slot >> 1) - 1) * 2.7 + (slot & 1 ? 0.5 : -0.5), y: 0.2, z: 1.72 }; }
  S.slotPos = flatSlot;
  S.drinkPos = function (i) { return { x: 3.55 + i * 0.66, y: 0.7, z: 0.55 - i * 0.12 }; };
  function spots() {
    var list = [[0, -0.3, [0, L.board.z]], [0, -2.15, [0, L.dealer.z]], [-4.55, -0.5, L.muck], [4.6, 0.9, L.dicky]], i, p;
    for (i = 0; i < 3; i++) { p = S.drinkPos(i); list.push([p.x, p.z, drinkHome(i)]); }
    for (i = 0; i < 6; i++) { p = flatSlot(i); list.push([p.x, p.z, null, i]); }
    return list;
  }
  /* -> { at: world position, k: size } ; the hand is much closer to the camera, so its effects are smaller */
  function resolve(pos) {
    var x = pos ? pos.x : 0, z = pos ? pos.z : -0.3, best = null, bd = 1e9;
    spots().forEach(function (s) { var d = Math.hypot(s[0] - x, s[1] - z); if (d < bd) { bd = d; best = s; } });
    if (best[2]) return { at: new T.Vector3(best[2][0], pos ? pos.y : 0.3, best[2][1]), k: 1 };
    return { at: camera.localToWorld(camPoint(new T.Vector3(), slotX(best[3]), hand.y, HAND_D - 0.15)), k: 0.32 };
  }

  /* ---------- theme ---------- */
  function blurredWall(key) {
    if (walls['far' + key]) return walls['far' + key];
    var src = A.backdropCanvas(key), a = smallCanvas(120, 48), b = smallCanvas(640, 256);
    a.getContext('2d').drawImage(src, 0, 0, 120, 48);
    var c = b.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(a, 0, 0, 640, 256);
    return (walls['far' + key] = canvasTex(b));
  }
  function dressDealer(look) {
    var n = look.id.split('-'), glow = st.glow || 0; o.dealerWorld = +n[0]; o.dealerLook = look; var who = V.dealer(+n[0], +n[1], look.cloth, look.trim, glow);
    [[o.torso, 'body'], [o.hat, 'hat'], [o.skull, 'head'], [o.arms[0].children[0], 'arm'], [o.arms[1].children[0], 'arm']].forEach(function (p) {
      var key = p[1] + look.id + (p[1] === 'hat' ? '' : ':' + glow);
      p[0].geometry = geo[key] || (geo[key] = toGeometry(p[1] === 'head' ? who.head : p[1] === 'hat' && who.hat ? who.hat : p[1] === 'hat' ? V.dress('hat', look.cloth, look.trim, who.skin, 2) : V.dress(p[1], look.cloth, look.trim, who.skin, glow), { size: PX }));
    });
    o.hat.visible = !who.hat || who.hat.length > 0;
    o.eyeWhite.color.set(who.white); o.pupil.color.set(who.pupil); o.browMat.color.set(who.brow); o.brows.forEach(function (b) { b.visible = !who.big; b.scale.y = who.belle ? 0.028 : glow > 1 ? 0.045 : 0.07; b.scale.x = who.belle ? 0.2 : 0.27; });
    o.belle = who.belle; o.lips.color.set(who.belle ? '#d3183f' : glow > 1 ? '#b5444a' : '#7a2a20'); o.eyes.forEach(function (e) { e.lash.visible = who.belle; });
    o.arms.forEach(function (a, i) { a.position.x = (i ? 1 : -1) * (who.belle ? 0.68 : glow ? 0.84 : 0.98) - 0.035; a.scale.x = who.belle ? 0.8 : 1; });
    namePlate(who.belle ? '\u2665 ' + o.dealerName + ' \u2665' : o.dealerName);
  }
  /* The more you drink, the better the dealer looks (0-4). It wears off as you sober up. */
  S.setGlow = function (n) {
    if (n === (st.glow || 0)) return;
    st.glow = n;
    if (!theme || !theme.dealer || !o.dealerLook) return;
    dressDealer(o.dealerLook); st.dealerPulse = 1;
  };
  /* A brass plate with the dealer's name, on the table in front of them. */
  function namePlate(name) {
    var cv = smallCanvas(512, 88), c = cv.getContext('2d'), px = 50;
    c.fillStyle = '#5a3a12'; c.fillRect(0, 0, 512, 88); c.fillStyle = '#e2b657'; c.fillRect(6, 6, 500, 76); c.fillStyle = '#f6dc92'; c.fillRect(6, 6, 500, 8);
    c.fillStyle = '#2a1606'; c.textAlign = 'center'; c.textBaseline = 'middle';
    do { c.font = '700 ' + px + 'px Georgia, serif'; px -= 2; } while (c.measureText(name).width > 470);
    c.fillText(name, 256, 49);
    if (o.plate.material.map) o.plate.material.map.dispose();
    o.plate.material.map = canvasTex(cv); o.plate.material.needsUpdate = true;
  }
  S.setTheme = function (world, info) {
    var pal = world.pal;
    var far = blurredWall(world.key); if (o.wall.material.map !== far) { o.wall.material.map = o.ghost.material.map = far; o.wall.material.needsUpdate = o.ghost.material.needsUpdate = true; fitWall(); }
    dressBack(world.id);
    theme = { worldId: world.id, key: world.key, accent: A.rgb(pal.accent), mood: 'neutral', boss: !!(info && info.boss), dealer: !!info };
    theme.felt = pal.felt; if (o.builtFor === L.name + world.id) drawFelt(); else buildTable(); o.wood.color.set(pal.rail).multiplyScalar(1.5); o.rail2.color.set(pal.rail2).multiplyScalar(1.3);
    o.lampLight.color.set(pal.light); o.sky.color.set(pal.light);
    var look = world.look;
    o.wall.material.color.set(look ? look.wall : '#ffffff'); o.ghost.material.color.copy(o.wall.material.color); o.nook.material.color.copy(o.wall.material.color).lerp(col.set('#ffffff'), V.BACKS[world.id] ? 0.7 : 0.35).multiplyScalar(V.BACKS[world.id] ? 0.6 : 0.5);
    o.halo.visible = !!(info && info.bottleKey);
    if (look) {
      o.dealerName = info.dealer; dressDealer(look);
      o.rail2.color.lerp(col.set(pal.felt), 0.45); o.wood.color.lerp(col.set(pal.felt).multiplyScalar(1.6), 0.25);
    }
    o.rows.forEach(function (m, n) { m.geometry = stock(world.id, n); }); o.barGhost.children[1].geometry = o.rows[0].geometry;
    st.dealerShowT = info ? 1 : 0;
  };
  S.setMode = function (m) { st.mode = m; };
  /* Show the player's room behind a menu even while a journey is on. */
  S.setHome = function (on) { st.home = on; };
  S.tableCentre = function (w) { return centre(w, 96, true); };
  S.kit = { model: model, vox: vox, clear: clear, canvasTex: canvasTex, smallCanvas: smallCanvas };
  S.setDrunk = function (v) { st.drunkT = Math.max(0, Math.min(1, v)); };
  S.flash = function (r, g, b) { st.flash = [r, g, b]; };
  S.shake = function (a) { st.shake = Math.max(st.shake, a); };
  S.dealerPulse = function () { st.dealerPulse = 1; };
  S.wait = function (sec) { return new Promise(function (res) { setTimeout(res, sec * 1000 / S.timeScale); }); };
  S.fadeTo = function (v, dur) {
    st.fadeT = v; st.fadeRate = 1 / Math.max(0.05, dur || 0.4);
    return new Promise(function (res) { setTimeout(res, ((dur || 0.4) * 1000 + 30) / S.timeScale); });
  };

  /* ---------- cards ----------
     A card has a place on the table (x, z) and a place on the screen (px, py); `h` slides it from 0 = table to 1 = hand. */
  var texDecks = '';
  function texFor(key) {
    key = key || 'B';
    var world = theme ? theme.worldId : 1, sig = world + '/' + A.deckVersion();
    if (sig !== texDecks) { texDecks = sig; for (var old in tex) tex[old].dispose(); tex = {}; }   // another world, or the player changed a deck
    if (!tex[key]) {
      // enlarged with hard edges first, then shrunk smoothly: no uneven or broken pixels at any size or angle
      var small = X.cardCanvas(key, world), n = small.width > 100 ? 3 : 6, big = smallCanvas(small.width * n, small.height * n), c = big.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, big.width, big.height);
      tex[key] = canvasTex(big); tex[key].anisotropy = renderer.capabilities.getMaxAnisotropy();
    }
    return tex[key];
  }
  function isBackKey(k) { var c = k.charAt(0); return c === 'B' || c === 'H'; }
  function cardPlane(order, params) {
    params.transparent = true; params.toneMapped = false;
    var m = new T.Mesh(o.quad, new T.MeshBasicMaterial(params));
    m.renderOrder = order; m.frustumCulled = false;
    return m;
  }
  function spawn(uid, x, z) {
    var g = new T.Group(), flip = new T.Group();
    var c = {
      uid: uid, g: g, flipper: flip, x: x, z: z, y: 0.1, tx: x, tz: z, px: 0, py: 0, tpx: 0, tpy: 0, h: 0, th: 0, s: 0.85, ts: 1, ry: 0, tRy: 0,
      tilt: 0, tTilt: 0, flip: 1, tflip: 1, sq: 1, sqT: 1, key: null, face: null, pending: null, back: 'B', glow: [1, 1, 1], glowA: 0, dim: 0, green: 0, red: 0, delay: 0,
      scramble: null, scrT: 0, lift: 0, zone: 'deck', idx: 0, dying: false, deco: false, home: null
    };
    c.front = cardPlane(101, { map: texFor('B') }); c.rear = cardPlane(101, { map: texFor('B') }); c.rear.rotation.y = Math.PI;
    c.halo = cardPlane(100, { opacity: 0, depthWrite: false }); c.halo.position.z = -0.012; c.halo.scale.set(1.12, 1.09, 1);
    flip.add(c.front, c.rear); g.add(c.halo, flip); scene.add(g);
    c.front.userData.uid = c.rear.userData.uid = uid;
    cards[uid] = c;
    return c;
  }
  function drop(uid) {
    var c = cards[uid];
    [c.front, c.rear, c.halo].forEach(function (m) { m.material.dispose(); });
    scene.remove(c.g); delete cards[uid];
  }
  function setKey(c, key) {
    if (!key || c.key === key) return;
    var old = c.key, front = key;
    c.key = key; c.scramble = null;
    if (isBackKey(key)) { c.back = key; c.tflip = 1; return; }
    if (key.charAt(0) === 'Z') {
      c.scramble = +key.split(':')[1].replace('+L', '');
      front = 'F:' + c.scramble + ':' + Math.floor(Math.random() * 4);
    }
    if (old && !isBackKey(old) && c.flip < 0.5 && c.face && c.face !== front && !c.scramble) { c.pending = front; c.sqT = 0; }
    else c.face = front;
    c.tflip = 0;
  }
  function toHand(c, slot) { c.home = function () { c.th = 1; c.tpx = slotX(slot); c.tpy = hand.y; c.ts = 1; c.tRy = 0; }; c.home(); }
  function toTable(c, at) { c.home = function () { var p = at(); c.th = 0; c.tx = p.x; c.tz = p.z; c.ts = p.s; c.tRy = p.ry || 0; c.tTilt = p.tilt || 0; }; c.home(); }
  function dealerAt(groups, gi, ci, pairs) {
    var total = 0, i; groups.forEach(function (g) { total += g.length; });
    var sc = L.dealer.s * (total > 4 ? 0.77 : 1), step = CARD_W * sc * 1.05, gap = pairs ? step * 0.35 : 0, x = -(total * step + (groups.length - 1) * gap) / 2 + step / 2;
    for (i = 0; i < gi; i++) x += groups[i].length * step + gap;
    return { x: x + ci * step, z: L.dealer.z, s: sc, tilt: L.dealer.tilt };
  }

  /* How each boss puts down the flop, the turn and the river. Looks only: the cards are already drawn, and they turn over as they land.
     secs = one card's flight, gap = between cards, fly(q, p, i, e) = how far off its place card i still is (q runs 1 to 0, p = 1 - q),
     land = burst, colour, shake, sound. */
  var DEALS = {
    sheriff: { secs: 0.28, gap: 0.34, fly: function (q, p, i, e) { e.z = -2.4 * q; e.y = 0.35 * q; e.turn = 9 * q; }, land: ['puff', [0.75, 0.72, 0.66], 0.35, 'shot'] },                       // shot across the table
    priest: { secs: 1, gap: 0.1, fly: function (q, p, i, e) { e.y = 2.8 * q * q; }, land: ['beam', [1, 0.8, 0.25], 0, 'offer'] },                                                            // lowered like an offering
    visitor: { secs: 1.1, gap: 0.2, fly: function (q, p, i, e) { e.y = 2.1 * q + 0.25 * Math.sin(p * 9) * q; e.turn = 6.283 * q; e.x = Math.sin(p * 11) * 0.3 * q; }, land: ['beam', [0.3, 1, 0.5], 0, 'magic'] },   // tractor beam
    dracula: { secs: 1, gap: 0.16, fly: function (q, p, i, e) { e.x = (i % 2 ? 4.5 : -4.5) * q; e.y = 1.1 * Math.sin(p * Math.PI) + 0.35 * Math.abs(Math.sin(p * 22)) * q; e.roll = Math.sin(p * 26) * 0.9 * q; }, land: ['puff', [0.7, 0.05, 0.12], 0, 'whoosh'] },   // bats
    kraken: { secs: 0.95, gap: 0.2, fly: function (q, p, i, e) { e.x = -5.5 * q; e.y = Math.abs(Math.sin(p * 9.42)) * 1.1 * q; e.turn = Math.sin(p * 9.42) * 0.5 * q; }, land: ['spark', [0.3, 0.75, 1], 0.15, 'whoosh'] },          // washed in by waves
    hades: { secs: 1, gap: 0.24, fly: function (q, p, i, e) { e.y = -1.5 * q; e.tip = 1.1 * Math.min(1, q * 2); }, land: ['beam', [0.55, 0.35, 1], 0, 'offer'] },                             // up through the table
    hermes: { secs: 0.22, gap: 0.11, fly: function (q, p, i, e) { e.x = 6 * q; e.y = 0.25 * q; e.turn = -6 * q; }, land: ['puff', [1, 0.9, 0.5], 0, 'card'] },                                // faster than you can see
    dionysus: { secs: 1.2, gap: 0.22, fly: function (q, p, i, e) { e.z = -2.4 * q; e.x = Math.sin(p * 10 + i) * 0.8 * q; e.y = 0.3 * q; e.turn = Math.sin(p * 13) * 0.8 * q; }, land: ['fizz', [0.6, 0.2, 0.75], 0, 'glass'] },      // staggering
    aphrodite: { secs: 1.3, gap: 0.2, fly: function (q, p, i, e) { e.y = 2.4 * q; e.x = Math.sin(p * 9 + i) * 0.7 * q; e.turn = Math.sin(p * 7) * 0.9 * q; e.roll = Math.sin(p * 9 + i) * 0.5 * q; }, land: ['puff', [1, 0.55, 0.72], 0, 'pet'] },   // falling petals
    ares: { secs: 0.34, gap: 0.4, fly: function (q, p, i, e) { e.y = 3.4 * q; e.tip = 1.1 * Math.min(1, q * 3); }, land: ['spark', [1, 0.3, 0.15], 0.7, 'shot'] },                              // thrown down like spears
    apollo: { secs: 1.05, gap: 0.2, fly: function (q, p, i, e) { e.x = -4.5 * q; e.y = 2 * Math.sin(p * Math.PI); e.turn = 3.1416 * q; }, land: ['spark', [1, 0.85, 0.3], 0, 'magic'] },       // the sun's arc
    athena: { secs: 0.7, gap: 0.3, fly: function (q, p, i, e) { e.z = -1.6 * Math.min(1, q * 2); e.x = 3 * Math.max(0, q * 2 - 1); e.y = 0.3 * Math.min(1, q * 4); }, land: ['puff', [0.8, 0.85, 0.9], 0, 'card'] },                     // straight lines, exact
    zeus: { secs: 0.24, gap: 0.45, fly: function (q, p, i, e) { e.y = 4.5 * q; }, land: ['spark', [0.95, 0.95, 1], 0.9, 'thunder'], flash: 0.25 }                                          // lightning
  };
  S.dealStyle = function (id) { return calm.matches ? null : DEALS[id] || null; };
  function fly(c, dt) {
    var a = c.deal, l = a.how.land;
    a.p += dt / a.how.secs;
    c.x = c.tx; c.z = c.tz; c.s = c.ts; c.tilt = c.tTilt; c.ry = c.tRy;
    if (a.p < 1) return;
    c.deal = null;
    S.burst(l[0], null, { at: new T.Vector3(c.x, 0.25, c.z), color: l[1], n: 16 });
    if (l[2]) S.shake(l[2]);
    if (a.how.flash) S.flash(a.how.flash, a.how.flash, a.how.flash);
  }

  S.sync = function (snap, opts) {
    opts = opts || {};
    if (!snap || !snap.player) return;
    var seen = {}, n = 0, step = opts.stagger || 0;
    function place(uid, zone, idx, put) {
      if (uid === null || uid === undefined) return;
      var c = cards[uid];
      if (!c) { c = spawn(uid, L.deck[0], L.deck[1]); c.delay = n * step + (opts.delay || 0); n++; if (opts.deal && zone === 'board') c.deal = { how: opts.deal, p: 0 }; }
      else if (opts.staggerAll) { c.delay = n * step; n++; }
      c.dying = false; c.zone = zone; c.idx = idx;
      put(c);
      if (c.th && c.h < 0.02) { c.px = c.tpx; c.py = c.tpy; }
      setKey(c, snap.faces[uid]);
      seen[uid] = true;
    }
    snap.player.forEach(function (uid, i) { place(uid, 'player', i, function (c) { toHand(c, i); }); });
    snap.dealer.forEach(function (g, i) { g.forEach(function (uid, j) { place(uid, 'dealer', i * 10 + j, function (c) { toTable(c, function () { return dealerAt(snap.dealer, i, j, snap.dealerPairs); }); }); }); });
    snap.board.forEach(function (uid, i) { place(uid, 'board', i, function (c) { toTable(c, function () { return { x: (i - 2) * CARD_W * L.board.s * 1.05, z: L.board.z, s: L.board.s, tilt: L.board.tilt }; }); }); });
    snap.muck.forEach(function (m, i) { m.forEach(function (uid, j) { place(uid, 'muck', i * 2 + j, function (c) { toTable(c, function () { return { x: L.muck[0] + (j ? 0.33 : -0.33), z: L.muck[1] + (i - 0.5) * 0.8, s: 0.62, ry: j ? -0.05 : 0.05 }; }); }); }); });
    for (var uid in cards) if (!seen[uid] && !cards[uid].dying && !cards[uid].deco) dismiss(cards[uid]);
  };
  function dismiss(c) { toTable(c, function () { return { x: L.deck[0], z: L.deck[1], s: 0.8 }; }); c.deal = null; c.dying = true; c.tflip = 1; }
  S.clearTable = function () {
    var n = 0;
    for (var uid in cards) if (!cards[uid].deco) { dismiss(cards[uid]); cards[uid].delay = n * 0.025; n++; }
    highlight = null; inter.locked = -1;
    return S.wait(0.45 + n * 0.025);
  };
  S.hasCards = function () { for (var k in cards) if (!cards[k].deco) return true; return false; };
  /* A fan around the lucky seven for the title screen. */
  S.titleCards = function (on) {
    for (var k in cards) if (cards[k].deco) drop(k);
    if (!on) return;
    [5, 6, 7, 8, 9].forEach(function (r, i) {
      var c = spawn('deco' + i, 0, 0), a = (i - 2) * 0.2;
      c.deco = true; c.delay = 0.35 + i * 0.09; c.h = 1; c.idx = i;
      c.home = function () { var u = Math.min(W * 0.17, H * 0.13); c.th = 1; c.tpx = W / 2 + Math.sin(a) * u * 4.2; c.tpy = H * 0.52 + (1 - Math.cos(a)) * u * 4.2 - (i === 2 ? u * 0.16 : 0); c.ts = u * (i === 2 ? 1.16 : 1) / hand.w; c.tRy = -a; };
      c.home(); c.px = W / 2; c.py = H * 1.2;
      setKey(c, i === 2 ? 'L:7' : 'F:' + r + ':1');
    });
  };

  S.setInteract = function (v) { for (var k in v) inter[k] = v[k]; };
  S.setHighlight = function (uids, color) { highlight = uids ? { uids: uids, color: color || [1, 0.8, 0.3] } : null; };
  S.cardPos = function (uid) { var c = cards[uid]; return !c ? null : c.zone === 'player' ? flatSlot(c.idx) : { x: c.x, y: 0.2, z: c.z }; };
  S.kick = function (uid, amt) { if (cards[uid]) cards[uid].lift += amt || 0.5; };

  function cardLook(c, hl, hoverPair) {
    var lift = 0, ga = 0, gc = c.glow, dim = 0, green = 0, red = 0, pair = c.zone === 'player' ? c.idx >> 1 : -1, hover = inter.hoverUid === c.uid, accent = theme ? theme.accent : [1, 1, 1];
    if (c.deco) { if (c.idx === 2) { ga = 0.8; gc = [1, 0.7, 0.25]; } }
    else if (c.dying) { /* plain */ }
    else if (hl) { if (hl[c.uid]) { lift = 0.16; ga = 1; gc = highlight.color; } else dim = 0.5; }
    else {
      if (pair >= 0 && inter.locked === pair) { ga = 0.75; gc = [1, 0.82, 0.3]; }
      if (inter.mode === 'swap' && pair >= 0) {
        if (inter.selSlot === c.idx) { lift = 0.34; ga = 1; gc = accent; } else if (hover) { lift = 0.12; ga = 0.5; }
      } else if (inter.mode === 'pair' && pair >= 0) {
        if (inter.selPair === pair || inter.foldPair === pair) { lift = 0.2; ga = 0.9; gc = inter.pairColor; red = 1; } else if (touch.matches && inter.locked !== pair) red = 0.3;
      } else if (inter.mode === 'ready' && pair >= 0) { lift = hoverPair === pair ? 0.3 : 0.1; ga = 0.8 + 0.2 * Math.sin(time * 4); gc = [0.25, 1, 0.35]; green = 1;
      } else if (inter.mode === 'target' && inter.targets) {
        if (inter.targets.indexOf(c.uid) >= 0) { ga = 0.55 + 0.35 * Math.sin(time * 6); gc = accent; if (hover) lift = 0.2; if (inter.selUid === c.uid) { lift = 0.3; ga = 1; } } else dim = 0.35;
      }
    }
    return { lift: lift, ga: ga, gc: gc, dim: dim, green: green, red: red };
  }
  function updateCards(dt) {
    var hl = null, hc = cards[inter.hoverUid], hoverPair = hc && hc.zone === 'player' ? hc.idx >> 1 : -1;
    if (highlight) { hl = {}; highlight.uids.forEach(function (u) { hl[u] = true; }); }
    for (var uid in cards) {
      var c = cards[uid];
      if (c.delay > 0) { c.delay -= dt; continue; }
      var k = cardLook(c, hl, hoverPair);
      if (k.ga > 0.01) c.glow = k.gc;
      c.lift = ease(c.lift, k.lift, 14, dt); c.glowA = ease(c.glowA, k.ga, 10, dt); c.dim = ease(c.dim, k.dim, 8, dt); c.green = ease(c.green, k.green, 8, dt); c.red = ease(c.red, k.red, 16, dt);
      c.x = ease(c.x, c.tx, 11, dt); c.z = ease(c.z, c.tz, 11, dt); c.px = ease(c.px, c.tpx, 12, dt); c.py = ease(c.py, c.tpy, 12, dt);
      c.h = ease(c.h, c.th, 8, dt); c.s = ease(c.s, c.ts, 10, dt); c.ry = ease(c.ry, c.tRy, 10, dt); c.tilt = ease(c.tilt, c.tTilt, 9, dt);
      if (c.deal) fly(c, dt);
      if (Math.abs(c.th - c.h) < 0.002) c.h = c.th;
      var far = Math.hypot(c.tx - c.x, c.tz - c.z) * (1 - c.th) + Math.abs(c.th - c.h) * 3;
      if (!(c.tflip < 0.5 && (c.deal || far > 0.9) && !c.deco)) c.flip = ease(c.flip, c.tflip, 9, dt);   // turn face-up only when nearly home
      c.sq = 1;
      if (c.sqT < 1) {
        c.sqT = Math.min(1, c.sqT + dt * 5);
        if (c.sqT >= 0.5 && c.pending) { c.face = c.pending; c.pending = null; }
        c.sq = Math.max(0.02, Math.abs(Math.cos(c.sqT * Math.PI)));
      }
      if (c.scramble) { c.scrT -= dt; if (c.scrT <= 0) { c.scrT = rnd(0.14, 0.24); c.face = 'F:' + c.scramble + ':' + Math.floor(Math.random() * 4); } }
      if (c.dying && far < 0.25) drop(uid);
    }
  }
  var away = {};
  function drawCards() {
    for (var uid in cards) {
      var c = cards[uid], size = CARD_W * c.s;
      c.g.visible = c.delay <= 0;
      if (!c.g.visible) continue;
      // on the table
      v1.set(c.x, 0.015 + (c.idx % 10) * 0.004 + c.lift * (1 - c.h) + Math.min(0.7, Math.hypot(c.tx - c.x, c.tz - c.z) * 0.16) + Math.sin(c.flip * Math.PI) * size * 0.5 + Math.sin(c.tilt) * size * RATIO / 2, c.z);
      var off = away; off.x = off.y = off.z = off.turn = off.tip = off.roll = 0;
      if (c.deal) c.deal.how.fly(1 - c.deal.p, c.deal.p, c.idx, off);
      v1.x += off.x; v1.y += off.y; v1.z += off.z;
      eu.set(-Math.PI / 2 + c.tilt + off.tip, off.roll, c.ry + off.turn); q1.setFromEuler(eu);
      if (c.h > 0) {                                           // held up to the screen
        camPoint(v2, c.px, c.py - c.lift * hand.w * 0.55, HAND_D - c.idx * 0.004); camera.localToWorld(v2);
        eu.set(0, 0, c.ry); q2.setFromEuler(eu).premultiply(camera.quaternion);
        v1.lerp(v2, c.h); q1.slerp(q2, c.h);
        size += (hand.w * c.s * HAND_D / focal - size) * c.h;
      }
      c.g.position.copy(v1); c.g.quaternion.copy(q1); c.g.scale.set(size, size * RATIO, size);
      c.flipper.rotation.y = c.flip * Math.PI; c.flipper.scale.x = c.sq;
      setMap(c.front, texFor(c.face)); setMap(c.rear, texFor(c.back));
      var b = 1 - c.dim * 0.6; c.front.material.color.setRGB(b * (1 - c.green * 0.5), b * (1 - c.red * 0.72), b * (1 - c.green * 0.45) * (1 - c.red * 0.72)); c.rear.material.color.setRGB(b, b, b);
      c.halo.visible = c.glowA > 0.02; c.halo.material.opacity = c.glowA; c.halo.material.color.setRGB(c.glow[0], c.glow[1], c.glow[2]);
      c.front.castShadow = c.rear.castShadow = c.h < 0.5;
    }
  }
  function setMap(m, t) { if (m.material.map !== t) m.material.map = t; }

  S.pick = function (x, y) {
    var list = [], uid;
    for (uid in cards) if (!cards[uid].dying && !cards[uid].deco && cards[uid].g.visible) list.push(cards[uid].front, cards[uid].rear);
    ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera);
    var hit = ray.intersectObjects(list, false)[0], c = hit && cards[hit.object.userData.uid];
    return c ? { uid: c.uid, zone: c.zone, idx: c.idx } : null;
  };

  /* One round of each world's shuffle: t runs 0-1, slab i of n (f = i / n) moves from the pile and back. p and r start at rest. */
  function inOut(t, a, b) { return smooth(t / a) * (1 - smooth((t - b) / (1 - b))); }
  var SHUFFLES = {
    1: function (t, i, n, f, p, r) {                             // the saloon riffle: apart and up, then card by card back into one pile
      var half = i % 2 ? 1 : -1, w = smooth(t / 0.3) * (1 - smooth((t - 0.42 - f * 0.3) / 0.2)), y = Math.floor(i / 2) * w + i * (1 - w);
      r.z = half * 0.42 * w; p.set(half * 0.5 * w, y * 0.02 + 0.01 + w * 0.3, 0);
    },
    2: function (t, i, n, f, p, r) {                             // the sun stone: a wheel of cards turns on the table
      var w = inOut(t, 0.3, 0.7), a = f * 6.283 + smooth(t) * 6.283;
      p.x = Math.sin(a) * 0.85 * w; p.z = Math.cos(a) * 0.62 * w; p.y += 0.12 * w; r.y = a * w; if (w < 0.02) r.y = 0;
    },
    3: function (t, i, n, f, p, r) {                             // no hands: the deck floats up in a twisting column
      var w = inOut(t, 0.35, 0.72); p.y += w * (0.15 + i * 0.105); r.y = w * (f * 3.2 + t * 3); p.x = Math.sin(t * 9 + i * 0.6) * 0.06 * w;
    },
    4: function (t, i, n, f, p, r) {                             // the cape: one tall fan opens, and snaps shut
      var w = smooth(t / 0.4) * (1 - smooth((t - 0.78) / 0.14)), a = (0.5 - f) * 2.5 * w, x = 1.05 * w, d = 0.75 * w;
      r.set(x, a, 0); p.set(-Math.sin(a) * d, i * 0.02 + 0.01 + Math.cos(a) * d * Math.sin(x), -Math.cos(a) * d * Math.cos(x) + i * 0.012 * w);
    },
    5: function (t, i, n, f, p, r) {                             // the tide: a ribbon of cards with a wave running through it
      var w = inOut(t, 0.3, 0.7), s = t * 13 - i * 0.75; p.x = (f - 0.46) * 2.5 * w; p.y += w * (0.32 + 0.24 * Math.sin(s)); r.z = -0.45 * Math.cos(s) * w;
    },
    6: function (t, i, n, f, p, r) {                             // the ferry: card after card goes over to the other side and comes back
      var a = smooth((t - 0.5 * (1 - f - 1 / n)) / 0.48) * 6.283; p.x = -Math.sin(a) * 0.85; p.y += (1 - Math.cos(a)) * 0.42; r.z = a;
    },
    7: function (t, i, n, f, p, r) {                             // the thunder spring: they leap in a high arc from hand to hand
      var u = smooth((t - 0.18 - 0.34 * (1 - f)) / 0.24), home = smooth(t / 0.16) * (1 - smooth((t - 0.84) / 0.16));
      p.x = (-0.95 + 1.9 * u) * home; p.y += Math.sin(u * Math.PI) * 1.15 + 0.1 * home; r.z = -u * 6.283;
    }
  };
  /* Ask for a shuffle: the dealer pulls the deck over, shuffles it three times in their own way, and puts it back. */
  var riffle = -1, RIFFLE = 3.4;
  function placeDeck() {
    var p = riffle < 0 ? 0 : (time - riffle) / RIFFLE, over = smooth(p / 0.13) * (1 - smooth((p - 0.87) / 0.13)), n = o.slabs.length;
    if (p >= 1) riffle = -1;
    o.deck.position.set(L.deck[0] * (1 - over), Math.sin(over * Math.PI) * 0.2 + over * 0.12, L.deck[1] + (TABLE_BACK + 0.98 - L.deck[1]) * over); o.deck.rotation.y = -0.12 * (1 - over); o.deck.scale.setScalar(1 + over * 0.25);
    var turn = p > 0.15 && p < 0.86 ? ((p - 0.15) / 0.71 * 3) % 1 : 0;      // three rounds of this dealer's own shuffle
    var way = SHUFFLES[o.dealerWorld] || SHUFFLES[1];
    o.slabs.forEach(function (b, i) {
      b.position.set(0, i * 0.02 + 0.01, 0); b.rotation.set(0, 0, 0);
      if (turn) way(turn, i, n, i / n, b.position, b.rotation);
    });
    setMap(o.deckTop, texFor('B'));
    return over;
  }
  S.shuffleDeck = function () { riffle = time; return S.wait(RIFFLE); };
  S.overDicky = function (x, y) {
    if (st.mode !== 'table' || !o.dicky.visible) return false;
    var p = project(L.dicky[0], 0.5 * L.propS, L.dicky[1]), q = project(L.dicky[0] + 0.8 * L.propS, 0.5 * L.propS, L.dicky[1]);
    return Math.hypot(p.x - x, p.y - y) < Math.abs(q.x - p.x);
  };
  S.overDeck = function (x, y) {
    if (st.mode !== 'table') return false;
    ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera);
    return ray.ray.distanceSqToPoint(v1.set(L.deck[0], 0.12, L.deck[1])) < 0.3;
  };

  /* ---------- drinks and chips ---------- */
  var CHIP_COLORS = ['#c1272d', '#1f5fbf', '#2f8f3a', '#3a3850', '#e9b44c'];
  function dropExtras(keep) {
    extras = extras.filter(function (e) { if (keep(e)) return true; if (e.g) { scene.remove(e.g); e.g.children.forEach(function (m) { m.material.dispose(); }); } return false; });
  }
  function addExtra(kind, home, more) {
    var p = home(), e = { kind: kind, home: home, x: p[0], z: p[1], tx: p[0], tz: p[1], s: 0, dying: false };
    for (var k in more) e[k] = more[k];
    extras.push(e);
  }
  function drinkHome(i) { return [L.drinks[0] + i * 0.62 * L.drinkS, L.drinks[1] - i * 0.1]; }
  /* `full` = the place of the glass you have not drunk yet; the others stand empty. */
  S.setDrinks = function (ids, full) {
    dropExtras(function (e) { return e.kind !== 'drink'; });
    ids.forEach(function (id, i) {
      var g = new T.Group(); g.rotation.y = 2.75;                // turns a mug's handle toward the player
      var icon = D.DRINKS[id].icon, parts = V.drink(icon.shape), name = 'drink-' + icon.shape + '-';
      if (parts.fill && i === full) g.userData.fill = model(g, name + 'fill', 0.055, mat(icon.color, { vertexColors: true, emissive: new T.Color(icon.color), emissiveIntensity: 0.3 }), 0, 0.01, 0, parts.fill);
      if (parts.solid) model(g, name + 'solid', 0.055, vox(), 0, 0.01, 0, parts.solid);
      if (parts.foam && i === full) g.userData.foam = model(g, name + 'foam', 0.055, vox(), 0, 0.01, 0, parts.foam);
      if (parts.glass) model(g, name + 'glass', 0.055, glassy('#e8f6ff', 0.2), 0, 0.01, 0, parts.glass);
      if (icon.flame && i === full) [[0.2, 0.14, '#ff7a1e'], [0.14, 0.18, '#ffb52e'], [0.07, 0.14, '#fff0a8']].forEach(function (f, j) { var b = box(g, f[0], f[1], f[0], 0, 0.56 + j * 0.1, 0, new T.MeshBasicMaterial({ color: f[2] })); b.castShadow = b.receiveShadow = false; b.userData.flame = j + 1; });
      scene.add(g);
      addExtra('drink', function () { return drinkHome(i); }, { g: g, full: i === full, s: i === full ? 0 : 1 });
    });
  };
  function fullGlass() { return extras.filter(function (e) { return e.full; })[0]; }
  S.overDrink = function (x, y) {
    var e = fullGlass();
    if (!e || sip) return false;
    ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera);
    return ray.ray.distanceSqToPoint(v1.set(e.x, 0.35 * L.drinkS, e.z)) < 0.16 * L.drinkS * L.drinkS;
  };
  /* Your hand reaches in, lifts the full glass, clinks it on Dicky's bag, takes it to your mouth, tips it, and puts it back empty. Resolves when the hand has gone. */
  var sip = null, sleeve = '#6b3f22';
  S.setSleeve = function (color) { sleeve = color; };
  /* plain: no toast and no clink, straight down. */
  S.drinkUp = function (plain) {
    var e = fullGlass();
    if (!e || sip) return Promise.resolve();
    var arm = new T.Group(); model(arm, 'grip' + sleeve, 0.055, vox(), 0, 0, 0, V.MODELS.grip.map(function (q) { q = q.slice(); if (q[7] === '#6b3f22') q[7] = sleeve; return q; })); scene.add(arm);
    return new Promise(function (done) { sip = { e: e, arm: arm, start: time, done: done, plain: plain }; });
  };
  function drawSip() {
    var e = sip.e, raw = time - sip.start, t = raw - (sip.plain ? 0 : 1.5), reach = smooth(raw / 0.5), cheers = sip.plain ? 0 : smooth((raw - 0.5) / 0.55) * (1 - smooth((raw - 1.8) / 0.6)), knock = sip.plain ? 0 : Math.max(0, 1 - Math.abs(raw - 1.1) / 0.14), up = smooth((t - 0.6) / 0.7) * (1 - smooth((t - 2.3) / 0.6)), tip = smooth((t - 1.15) / 0.4) * (1 - smooth((t - 2.15) / 0.35)), away = smooth((t - 3) / 0.45);
    var k = L.drinkS, far = Math.max(1.6, 0.7 * k * focal / (H * 0.42));                 // close enough to fill about 40% of the screen height
    v1.set(e.x, 0, e.z); camPoint(v2, W / 2, H * 0.72, far); camera.localToWorld(v2);
    v3.set(L.dicky[0] - (0.8 - knock * 0.12) * L.propS, 0.3 * L.propS + 0.1, L.dicky[1] + 0.15);
    v1.lerp(v3, cheers); v1.y += Math.sin(cheers * Math.PI) * 0.35;
    o.dicky.position.x = L.dicky[0] + (raw > 1.1 && !sip.plain ? Math.sin((raw - 1.1) * 22) * 0.07 * Math.max(0, 1 - (raw - 1.1) / 0.7) : 0);
    v1.lerp(v2, up); v1.y += Math.sin(up * Math.PI) * 0.25;
    eu.set(0.25 * up + 0.95 * tip, 0, -0.3 * cheers); q1.setFromEuler(eu);
    eu.set(0, 2.75, 0); q2.setFromEuler(eu).premultiply(q1);
    e.g.position.copy(v1); e.g.quaternion.copy(q2);
    v2.set((1 - reach + away) * 0.5, (1 - reach + away) * 0.3, (1 - reach + away) * 3.2).add(v1);
    sip.arm.position.copy(v2); sip.arm.quaternion.copy(q1); sip.arm.scale.setScalar(k);
    e.g.children.forEach(function (m) { if (m.userData.flame) m.visible = t < 0.75; });   // blown out on the way up
    if (e.g.userData.fill) { var left = 1 - smooth((t - 1.35) / 0.8); e.g.userData.fill.scale.y = Math.max(0.01, left); e.g.userData.fill.visible = left > 0.02; if (e.g.userData.foam && left < 0.9) e.g.userData.foam.visible = false; }
    if (t > 3.45) { scene.remove(sip.arm); sip.arm.children[0].material.dispose(); e.full = false; var done = sip.done; sip = null; done(); }
  }
  S.setChips = function (ratio) {
    dropExtras(function (e) { return e.kind !== 'mine' && e.kind !== 'bank' && (e.kind !== 'stake' || e.dying) && (ratio >= 0 || e.kind !== 'pot'); });
    if (st.mode !== 'table' || ratio < 0) return;
    var stacks = Math.min(5, Math.ceil(ratio * 5));   // nothing bought, nothing there
    for (var i = 0; i < stacks; i++) (function (i) {
      addExtra('mine', function () { return [L.mine[0] + (i % 3 - 1) * 0.42, L.mine[1] + Math.floor(i / 3) * 0.42]; }, { n: Math.round(6 + Math.min(1, ratio * 5 - i) * 4), color: CHIP_COLORS[i], s: 1 });
    })(i);
    for (var c = 0; c < (L.name === 'portrait' ? 3 : 5) * 3; c++) (function (row, i) {          // the house is rich: three rows of tall stacks
      addExtra('bank', function () { return [L.bank[0] - 0.2 + i * 0.42 + (row % 2) * 0.05, L.bank[1] - 0.4 + row * 0.42]; }, { n: 13 - row * 3 + (i * 5 + row * 3) % 5, color: CHIP_COLORS[(i + row * 2) % 5], s: 1 });
    })(c % 3, Math.floor(c / 3));
  };
  /* Your bet: the slider moves `part` (0-1) of your own chips from your pile to the middle of the table, chip by chip. */
  S.setStake = function (part) {
    var mine = myChips(), bet = extras.filter(function (e) { return e.kind === 'stake' && !e.dying; }), all = bet.length, want, e, from;
    mine.forEach(function (m) { all += m.n; });
    want = part > 0 ? Math.max(1, Math.round(all * part)) : 0;
    for (var i = bet.length; i < want; i++) (function (i) {
      from = mine.filter(function (m) { return m.n; }).pop(); if (!from) return;
      from.n--;
      var col = Math.floor(i / 8), side = Math.ceil(col / 2) * (col % 2 ? 1 : -1);
      addExtra('stake', function () { return S.hasCards() ? [L.pot[0] + side * 0.42, L.pot[1]] : [side * 0.42, L.board.z - 0.5]; }, { n: 1, up: i % 8, color: from.color, s: 1 });
      e = extras[extras.length - 1]; e.x = from.x; e.z = from.z;
    })(i);
    while (bet.length > want) {
      e = bet.pop(); e.home = null; e.dying = true; from = mine.filter(function (m) { return m.n < 10; })[0] || mine[0];
      if (from) { from.n++; e.tx = from.x; e.tz = from.z; }
    }
  };
  S.potShow = function (size) {
    dropExtras(function (e) { return e.kind !== 'pot'; });
    var n = Math.max(1, Math.min(4, Math.round(size)));
    for (var i = 0; i < n; i++) (function (i) {
      addExtra('pot', function () { return [L.pot[0] + (i % 2) * 0.42, L.pot[1] + Math.floor(i / 2) * 0.42]; }, { n: 4 + ((i * 3) % 5), color: CHIP_COLORS[(i + 2) % 5] });
    })(i);
  };
  S.potTo = function (who) {
    extras.forEach(function (e) {
      if (e.kind !== 'pot' && e.kind !== 'stake') return;
      var to = who === 'player' ? L.mine : who === 'dealer' ? L.bank : e.kind === 'stake' ? L.mine : null;
      if (to) { e.tx = to[0] + rnd(-0.2, 0.2); e.tz = to[1] + rnd(-0.2, 0.2); }
      e.home = null; e.dying = true;
    });
  };
  function updateExtras(dt) {
    extras.forEach(function (e) {
      if (e.kind === 'stake' && e.home) { var at = e.home(); e.tx = at[0]; e.tz = at[1]; }   // the bet makes room for the cards
      var there = Math.hypot(e.tx - e.x, e.tz - e.z) < 0.2;
      e.x = ease(e.x, e.tx, 5, dt); e.z = ease(e.z, e.tz, 5, dt);
      e.s = ease(e.s, e.dying && there ? 0 : 1, 9, dt);
    });
    dropExtras(function (e) { return !(e.dying && e.s < 0.03); });
  }
  /* Chip tricks: where chip i of n (in stack j of `count`) is at moment p (0-1), as an offset from its resting place. All start and end at rest. */
  var trick = null, off = { x: 0, y: 0, z: 0, flip: 0 };
  function smooth(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }
  var TRICKS = {
    shuffle: function (p, i, n, j, count, h) {                   // split in two, then zip back together from the bottom
      var back = smooth((p - 0.38 - 0.42 * i / n) / 0.2), w = smooth(p / 0.25) * (1 - back);
      off.z = i % 2 ? (j >= 3 || count <= 3 ? 0.44 : -0.44) * w : 0;
      off.y = (Math.floor(i / 2) - i) * h * w + Math.sin(back * Math.PI) * 0.22;
    },
    waterfall: function (p, i, n) { off.y = i * 0.1 * smooth(p / 0.35) * (1 - smooth((p - 0.4 - 0.4 * i / n) / 0.18)); },
    steps: function (p, i, n, j, count, h, e, mid) {
      var w = smooth(p / 0.35) * (1 - smooth((p - 0.65) / 0.35));
      off.x = (i - n / 2) * (mid[0] > 1 ? -0.1 : 0.1) * w; off.y = j * 0.25 * w;
    },
    hover: function (p, i, n, j) {
      var w = smooth(p / 0.3) * (1 - smooth((p - 0.7) / 0.3));
      off.y = w * (0.5 + i * 0.07 + Math.sin(p * 16 + j) * 0.06); off.x = Math.cos(p * 18 + i * 0.7) * 0.13 * w; off.z = Math.sin(p * 18 + i * 0.7) * 0.13 * w;
    },
    bats: function (p, i, n, j) {
      var w = smooth((p - 0.2 * i / n) / 0.3) * (1 - smooth((p - 0.55 - 0.2 * i / n) / 0.25)), a = p * 13 + i * 2.4 + j;
      off.x = Math.cos(a) * 0.6 * w; off.z = Math.sin(a) * 0.4 * w; off.y = w * (0.5 + (i % 4) * 0.16 + Math.sin(p * 50 + i) * 0.07); off.flip = Math.sin(p * 45 + i) * 0.7 * w;
    },
    lasso: function (p, i, n, j, count, h, e, mid) {             // sold in the stores, one per world
      var w = inOut(p, 0.3, 0.72), a = p * 14 + (i / n + j / (count * n)) * 6.283;
      off.x = (mid[0] + Math.cos(a) * 0.7 - e.x) * w; off.y = (0.95 + Math.sin(a) * 0.62 - i * h) * w; off.z = (mid[1] - e.z) * w; off.flip = 1.2 * w;
    },
    serpent: function (p, i, n, j, count, h, e, mid) {
      var w = inOut(p, 0.28, 0.75), k = (j + i / n) / count - 0.5;
      off.x = (mid[0] + k * 2.1 - e.x) * w; off.z = (mid[1] + Math.sin(p * 16 + k * 8) * 0.3 - e.z) * w; off.y = (0.6 + Math.sin(p * 12 + k * 7) * 0.26 - i * h) * w;
    },
    abduction: function (p, i, n, j) {
      var u = smooth((p - 0.35 * (1 - (i + 1) / n)) / 0.3), fall = p < 0.78 ? 1 : 1 - Math.pow((p - 0.78) / 0.16, 2);
      off.y = Math.max(0, u * (0.75 + 0.03 * Math.sin(p * 40 + j)) * Math.max(0, fall)); off.x = Math.sin(p * 30 + i) * 0.05 * u * Math.max(0, fall);
    },
    cape: function (p, i, n, j, count) {
      var w = inOut(p, 0.35, 0.7), a = ((i + 0.5) / n - 0.5) * 2.4; off.x = Math.sin(a) * 0.75 * w; off.y = (Math.cos(a) * 0.85 - i * 0.105 + 0.1) * w; off.z = j * 0.04 * w; off.flip = 1.35 * w;
    },
    whirlpool: function (p, i, n, j, count) {
      var w = inOut(p, 0.35, 0.68), a = p * 20 + i * 0.6 + j * 6.283 / count, q = 0.08 + 0.075 * i; off.x = Math.cos(a) * q * w; off.z = Math.sin(a) * q * w; off.y = i * 0.05 * w; off.flip = 0.35 * Math.sin(a) * w;
    },
    souls: function (p, i, n, j, count, h, e) {
      var u = Math.max(0, Math.min(1, (p - 0.55 * (n - 1 - i) / n - 0.02 * j) / 0.42)), a = u * 6.283; off.x = Math.sin(a) * 0.45 * (j % 2 ? 1 : -1); off.y = (1 - Math.cos(a)) * 0.6; off.flip = a;
    },
    thunder: function (p, i, n, j) {
      var w = p < 0.62 ? smooth(p / 0.35) : 1 - smooth((p - 0.62) / 0.1), z = Math.abs((i + j) % 6 - 3) / 3 - 0.5; off.y = i * 0.1 * w + (p > 0.72 ? Math.abs(Math.sin((p - 0.72) * 22)) * 0.16 * (1 - p) * 3 : 0); off.x = z * 0.62 * w;
    },
    wave: function (p, i, n, j) { var w = Math.sin(p * Math.PI); off.x = Math.sin(p * 14 - i * 0.55) * 0.18 * w; off.y = Math.max(0, Math.sin(p * 14 - j * 1.1)) * 0.3 * w; },
    coins: function (p, i, n) { var u = Math.max(0, Math.min(1, (p - 0.5 * (n - 1 - i) / n) / 0.5)); off.y = Math.sin(u * Math.PI) * (0.9 + i * 0.03); off.flip = smooth(u) * Math.PI * 4; },
    halo: function (p, i, n, j, count, h, e, mid) {
      var w = smooth(p / 0.3) * (1 - smooth((p - 0.7) / 0.3)), a = p * 9 + (i / n + j / (count * n)) * Math.PI * 2;
      off.x = (mid[0] + Math.cos(a) * 0.75 - e.x) * w; off.z = (mid[1] + Math.sin(a) * 0.5 - e.z) * w; off.y = (0.85 + j * 0.12 - i * h) * w;
    }
  };
  function myChips() { return extras.filter(function (e) { return e.kind === 'mine'; }); }
  S.chipTrick = function (name) {
    if (trick || !myChips().length) return false;
    trick = { fn: TRICKS[name], start: time, dur: name === 'shuffle' ? 1.3 : 2.1 };
    return true;
  };
  S.overChips = function (x, y) {
    ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera);
    var r = ray.ray;                                       // how near the click's line passes to any chip's middle
    return myChips().some(function (e) {
      for (var i = 0; i < e.n; i++) if (r.distanceSqToPoint(v1.set(e.x, i * 0.105 + 0.05, e.z)) < 0.075) return true;
      return false;
    });
  };
  function drawExtras() {
    var n = 0, i, h = 0.105, mine = trick ? myChips() : [], mid = [0, 0], p = trick ? (time - trick.start) / trick.dur : 0;
    if (p >= 1) trick = null;
    mine.forEach(function (e) { mid[0] += e.x / mine.length; mid[1] += e.z / mine.length; });
    extras.forEach(function (e) {
      if (e.g) { e.g.position.set(e.x, e.full && !calm.matches ? Math.abs(Math.sin(time * 3)) * 0.07 : 0, e.z); e.g.scale.setScalar(Math.max(0.01, e.s) * L.drinkS); e.g.children.forEach(function (m) { if (m.userData.flame && !calm.matches) { m.position.x = Math.sin(time * 9 + m.userData.flame * 2) * 0.012 * m.userData.flame; m.rotation.y = time * 2; } }); return; }
      for (i = 0; i < e.n && n < 600; i++, n++) {
        off.x = off.y = off.z = off.flip = 0;
        if (trick && e.kind === 'mine') trick.fn(p, i, e.n, mine.indexOf(e), mine.length, h, e, mid);
        if (trick && e.kind === 'mine' && trick.fn !== TRICKS.shuffle) off.x -= mid[0] * 0.25 * Math.sin(p * Math.PI);   // drift inward, so a pile at the edge stays in view
        m1.makeRotationFromEuler(eu.set(off.flip, (i * 37 % 11) * 0.09, 0)).scale(v1.set(e.s, e.s, e.s)).setPosition(e.x + Math.sin(i * 5 + e.n) * 0.012 + off.x, (i + (e.up || 0)) * h + off.y + (e.up === undefined ? 0 : Math.min(0.8, Math.hypot(e.tx - e.x, e.tz - e.z) * 0.3)), e.z + Math.cos(i * 3) * 0.012 + off.z);
        o.chips.setMatrixAt(n, m1); o.chips.setColorAt(n, col.set(e.color));
      }
    });
    commit(o.chips, n);
    if (sip) drawSip();
  }
  function commit(mesh, n) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }

  /* ---------- particles: little cubes ---------- */
  function emit(at, k, dx, dy, dz, vx, vy, vz, max, size, c, grav) {
    if (particles.length < 420) particles.push({ x: at.x + dx * k, y: at.y + dy * k, z: at.z + dz * k, vx: vx * k, vy: vy * k, vz: vz * k, life: 0, max: max, size: size * k, c: c, grav: grav * k });
  }
  S.burst = function (kind, pos, opts) {
    opts = opts || {};
    var r = opts.at ? { at: opts.at, k: 1 } : resolve(pos), at = r.at, k = r.k, c = opts.color || [1, 0.85, 0.4], i, a, sp;
    function ring(n, lo, hi, up0, up1, life, size, color, grav) {
      for (i = 0; i < n; i++) { a = Math.random() * 6.283; sp = rnd(lo, hi); emit(at, k, 0, 0, 0, Math.cos(a) * sp, rnd(up0, up1), Math.sin(a) * sp, rnd(life * 0.5, life), rnd(size * 0.5, size), color, grav); }
    }
    if (kind === 'win' || kind === 'bigwin') { ring(kind === 'bigwin' ? 120 : 55, 0.8, 3, 3, 7, 1.8, 0.13, [1, 0.78, 0.25], 9); ring(30, 1, 4, 1, 5, 1.1, 0.1, c, 2); }
    else if (kind === 'puff') ring(14, 0.3, 1.2, 0.2, 0.9, 0.9, 0.16, c, 0);
    else if (kind === 'spark') ring(opts.n || 30, 0.6, 3.2, 0.5, 3.5, 0.9, 0.1, c, 4);
    else if (kind === 'fizz') for (i = 0; i < 16; i++) emit(at, k, rnd(-0.12, 0.12), 0, 0, rnd(-0.2, 0.2), rnd(0.6, 1.8), rnd(-0.1, 0.1), rnd(0.5, 1.2), rnd(0.04, 0.07), c, 0);
    else if (kind === 'beam') for (i = 0; i < 40; i++) emit(at, k, rnd(-0.3, 0.3), rnd(0, 0.3), rnd(-0.3, 0.3), 0, rnd(2, 6), 0, rnd(0.5, 1.1), rnd(0.06, 0.12), c, -2);
  };
  function updateParticles(dt) {
    if (!calm.matches) for (ambientAcc += dt * 3; ambientAcc > 1; ambientAcc--) emit(v1.set(rnd(-5, 5), rnd(0.6, 3), rnd(-3, 1)), 1, 0, 0, 0, rnd(-0.08, 0.08), rnd(-0.02, 0.06), 0, rnd(4, 7), 0.022, [0.8, 0.6, 0.36], 0);
    particles = particles.filter(function (p) {
      p.life += dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      return p.life < p.max;
    });
    particles.forEach(function (p, i) {
      var t = p.life / p.max, s = p.size * Math.min(1, t * 6) * Math.min(1, (1 - t) * 3);
      m1.makeScale(s, s, s).setPosition(p.x, p.y, p.z);
      o.dust.setMatrixAt(i, m1); o.dust.setColorAt(i, col.setRGB(p.c[0], p.c[1], p.c[2], T.SRGBColorSpace));
    });
    commit(o.dust, particles.length);
  }

  /* ---------- frame ---------- */
  function update(dt) {
    time += dt;
    st.drunk = ease(st.drunk, st.drunkT, 1.5, dt);
    if (st.fade < st.fadeT) st.fade = Math.min(st.fadeT, st.fade + dt * st.fadeRate); else st.fade = Math.max(st.fadeT, st.fade - dt * st.fadeRate);
    for (var i = 0; i < 3; i++) st.flash[i] *= Math.exp(-6 * dt);
    st.shake *= Math.exp(-7 * dt); st.dealerPulse *= Math.exp(-3 * dt);
    st.dealerShow = ease(st.dealerShow, st.dealerShowT, 3, dt);
    updateDealer(dt); updateDicky(dt); updateCards(dt); updateExtras(dt); updateParticles(dt); updateTable();
  }
  function render() {
    if (!theme) return;
    if (theme.boss && theme.printed !== A.deckVersion()) drawFelt();   // the player changed the table's centre, or its picture has just loaded
    var d = st.drunk, sway = calm.matches ? 0 : d * 0.22, sh = calm.matches ? 0 : st.shake * 0.12;
    aim(Math.sin(time * 0.5) * sway + Math.sin(time * 71) * sh, Math.sin(time * 0.73) * sway * 0.5 + Math.cos(time * 59) * sh, calm.matches ? 0 : Math.sin(time * 0.61) * d * 0.045);
    drawCards(); drawExtras();
    o.ghost.material.opacity = calm.matches ? 0 : Math.max(0, d - 0.35) * 0.7;
    o.ghost.position.x = Math.sin(time * 0.8) * 1.6 + 1.2;
    o.barGhost.visible = o.ghost.material.opacity > 0.01; o.barGhost.position.x = o.ghost.position.x * 0.16; o.barGhost.position.y = Math.sin(time * 0.6) * 0.06;
    if (o.barGhost.visible) o.ghostMats.forEach(function (m) { m.opacity = o.ghost.material.opacity * 1.2; });
    var flick = calm.matches ? 1 : 0.94 + Math.sin(time * 11) * 0.03 + Math.sin(time * 17.3) * 0.03;
    o.glowLight.intensity = 7 * flick; o.glow.material.opacity = 0.9 * flick;
    o.rack.visible = st.mode === 'table'; o.plate.visible = st.mode === 'table' && st.dealerShow > 0.5 && riffle < 0;
    o.vignette.material.opacity = 0.35 + d * (0.5 + (calm.matches ? 0 : 0.1 * Math.sin(time * 2.4) * d));
    o.flash.visible = st.flash[0] + st.flash[1] + st.flash[2] > 0.02; o.flash.material.opacity = 1; o.flash.material.color.setRGB(st.flash[0], st.flash[1], st.flash[2]);
    o.fade.visible = st.fade > 0.001; o.fade.material.opacity = st.fade;
    if (st.dealerShow > 0.5) {
      var z = TABLE_BACK - 0.75, top = project(0, 2.3 * L.dealerS, z), base = project(0, 0, z), side = project(0.95 * L.dealerS, 1, z);
      dealerRect = { x: base.x, w: (side.x - base.x) * 2, top: top.y, h: base.y - top.y };
    } else dealerRect = null;
    renderer.render(scene, camera);
  }
  /* Falls back to low quality (no shadows, fewer pixels) after 3 slow seconds in a row. */
  function watchSpeed(dt) {
    warm += dt;
    if (low || warm < 4 || document.hidden) return;
    slowFor = dt > 1 / 40 ? slowFor + dt : Math.max(0, slowFor - dt * 2);
    if (slowFor > 3) { low = true; o.lampLight.castShadow = false; S.resize(); }
  }
  S.timeScale = 1;
  S.frame = function (dt) {
    for (var i = Math.max(1, Math.round(S.timeScale)); i > 0; i--) update(Math.min(dt, 0.1));
    if (st.lost) return;                                       // wait for the browser to hand the GPU back
    watchSpeed(dt);
    if (st.home || st.mode === 'title') root.MLC.Room.frame(renderer, dt, W, H); else render();
  };
  S.time = function () { return time; };
  S.debugCards = function () { return Object.keys(cards).map(function (k) { var c = cards[k]; return { k: k, zone: c.zone, idx: c.idx, face: c.face, h: +c.h.toFixed(2), px: Math.round(c.px), py: Math.round(c.py), flip: +c.flip.toFixed(2), dying: c.dying }; }); };
  S.quality = function () { return low ? 'low' : 'high'; };
})(window);
