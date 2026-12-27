/* My Lucky Card — the title screen: a voxel desert at sunset, the first saloon, and you on the road with Dicky's bag. */
(function (root) {
  'use strict';
  var T = root.THREE, S = root.MLC.Scene, V = root.MLC.Voxels, Wd = root.MLC.Wardrobe, R = root.MLC.Room, K = S.kit;
  var U = root.MLC.Vista = {}, scene, camera, o = {}, look = '', time = 0, mx = 0, calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var WOOD = '#8a4f2c', WOOD2 = '#5a3019', WOOD3 = '#b87a45', GREEN = '#3f7a45', GREEN2 = '#5a9a52';

  function add(g, name, ops, size, x, y, z, ry, m) { var b = K.model(g, 'vista-' + name, size, m || o.mat, x, y, z, ops); if (ry) b.rotation.y = ry; return b; }
  function sky() {
    var c = K.smallCanvas(256, 144), x = c.getContext('2d'), B = ['#1a1240', '#26164e', '#3a1c5c', '#582464', '#7d2e62', '#a63f58', '#cf5a49', '#ec8044', '#fbab55', '#ffd27a'], i, y;
    B.forEach(function (b, n) { x.fillStyle = b; x.fillRect(0, Math.round(n * n * 0.55 + n * 6), 256, 144); });
    for (n = 1; n < B.length; n++) { y = Math.round(n * n * 0.55 + n * 6); x.fillStyle = B[n]; for (i = 0; i < 256; i += 2) { x.fillRect(i, y - 1, 1, 1); if (i % 4) x.fillRect(i + 1, y - 2, 1, 1); } }
    var n; x.fillStyle = '#fff4d8'; for (i = 0; i < 70; i++) x.fillRect((i * 67) % 256, (i * i * 13) % 42, 1, 1);
    [[128, 88, 17, '#ffe08a'], [128, 88, 14, '#fff3c0']].forEach(function (s) { x.fillStyle = s[3]; for (y = -s[2]; y <= s[2]; y++) { var w = Math.round(Math.sqrt(s[2] * s[2] - y * y)); x.fillRect(s[0] - w, s[1] + y, w * 2, 1); } });
    x.fillStyle = '#ec8044'; [[96, 80, 40], [118, 92, 52], [30, 62, 46], [178, 56, 50]].forEach(function (q) { x.fillRect(q[0], q[1], q[2], 1); x.fillRect(q[0] + 6, q[1] + 1, q[2] - 14, 1); });
    return c;
  }
  function ground() {
    var c = K.smallCanvas(400, 240), x = c.getContext('2d'), i, y; x.fillStyle = '#c4713f'; x.fillRect(0, 0, 400, 240);
    for (i = 0; i < 9000; i++) { x.fillStyle = i % 3 ? 'rgba(90,30,30,0.16)' : 'rgba(255,210,140,0.16)'; x.fillRect(Math.random() * 400 | 0, Math.random() * 240 | 0, 1 + i % 2, 1); }
    for (y = 0; y < 240; y++) {                                  // the road, winding up to the saloon
      var mid = 200 + Math.sin(y / 34) * 9, w = 13 + Math.sin(y * 1.7); x.fillStyle = '#e0a066'; x.fillRect(mid - w, y, w * 2, 1);
      x.fillStyle = '#a85e38'; x.fillRect(mid - 7, y, 2, 1); x.fillRect(mid + 5, y, 2, 1);
    }
    return c;
  }
  function mesa(w, h, c, c2) { return [['b', -w, 0, -4, w * 2, h - 3, 8, c], ['b', -w + 1, h - 3, -4, w * 2 - 2, 1, 8, c2], ['b', -w + 1, h - 2, -3, w * 2 - 3, 2, 7, c], ['b', -w - 2, 0, -5, w * 2 + 4, 3, 10, c2], ['b', -w - 4, 0, -6, w * 2 + 8, 1, 12, c]]; }

  function init() {
    scene = new T.Scene(); camera = new T.PerspectiveCamera(); o.mat = K.vox(); o.lit = new T.MeshBasicMaterial({ vertexColors: true }); var quad = new T.PlaneGeometry(1, 1), i, g;
    scene.add(new T.HemisphereLight(0xffb59a, 0x4a2a58, 1.5));
    var sun = new T.DirectionalLight(0xffa060, 1.5); sun.position.set(-3, 5, -9); scene.add(sun);
    var key = new T.DirectionalLight(0xffd8b0, 1.5); key.position.set(-6, 9, 10); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.002;
    var sc = key.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -8; sc.far = 40; scene.add(key);
    o.glow = new T.PointLight(0xffa040, 26, 9, 1.6); 
    var back = new T.Mesh(quad, new T.MeshBasicMaterial({ map: K.canvasTex(sky(), true) })); back.position.set(0, 16, -46); back.scale.set(82, 46, 1); scene.add(back); o.back = back;
    var land = new T.Mesh(quad, new T.MeshLambertMaterial({ map: K.canvasTex(ground(), true) })); land.rotation.x = -Math.PI / 2; land.position.set(0, 0, -14); land.scale.set(100, 60, 1); land.receiveShadow = true; scene.add(land);
    [[-19, -34, 9, 15, 0], [-9, -38, 5, 9, 1], [12, -39, 7, 12, 1], [25, -35, 11, 17, 0], [-34, -36, 9, 12, 1], [40, -38, 9, 13, 1]].forEach(function (m, n) { add(scene, 'mesa' + n, mesa(m[2], m[3], m[4] ? '#7a3560' : '#6a2c48', m[4] ? '#8d4068' : '#863a4c'), 0.6, m[0], 0, m[1]); });

    g = o.saloon = new T.Group(); scene.add(g); g.add(o.glow); o.glow.position.set(0, 1.8, 2.2);
    var s = [['b', -22, 0, -16, 44, 27, 16, WOOD], ['b', -23, 27, -2, 46, 10, 2, WOOD3], ['b', -15, 37, -2, 30, 5, 2, WOOD3], ['b', -24, 36, -3, 9, 1, 4, WOOD2], ['b', 15, 36, -3, 9, 1, 4, WOOD2], ['b', -16, 42, -3, 32, 1, 4, WOOD2],
      ['b', -24, 15, 0, 48, 1, 10, WOOD2], ['b', -24, 16, 8, 48, 1, 1, WOOD3], ['b', -24, 0, 0, 48, 2, 10, WOOD2], ['b', -6, 0, 10, 12, 1, 3, WOOD3], ['m', -23, 2, 8, 2, 13, 2, WOOD3], ['m', -8, 2, 8, 2, 13, 2, WOOD3], ['m', -21, 7, 9, 13, 1, 1, WOOD3], ['b', -17, 28, 0, 34, 8, 1, WOOD2]];
    for (i = 3; i < 27; i += 3) s.push(['b', -22, i, -1, 44, 1, 1, '#7a4426']);
    s.push(['m', -5, 4, 1, 4, 7, 1, '#d08a4a'], ['m', -19, 4, 0, 9, 1, 1, WOOD3], ['m', -19, 12, 0, 9, 1, 1, WOOD3], ['m', -15, 5, 1, 1, 7, 1, WOOD2], ['m', -18, 18, 0, 8, 1, 1, WOOD3], ['m', -14, 19, 1, 1, 6, 1, WOOD2]);
    add(g, 'saloon', s, 0.145, 0, 0, 0);
    add(g, 'windows', [['b', -5, 2, 0, 10, 12, 1, '#ffb84a'], ['m', -18, 5, 0, 7, 7, 1, '#ffcf6a'], ['m', -17, 19, 0, 6, 6, 1, '#ffcf6a'], ['b', -2, 19, 0, 4, 6, 1, '#ffb84a']], 0.145, 0, 0, 0.004, 0, o.lit);
    var word = R.lettering('SALOON', '#ffe9a8', '#f2bd4a', '#e09a3a'); add(g, 'word', word.ops, 0.118, -word.w * 0.059, 4.2, 0.13, 0, o.lit);
    add(g, 'barrels', [['b', -3, 0, -3, 6, 8, 6, WOOD], ['b', -4, 1, -2, 8, 6, 4, WOOD], ['b', -3, 2, -4, 6, 1, 8, '#3a3a44'], ['b', -3, 5, -4, 6, 1, 8, '#3a3a44']], 0.11, 4.3, 0, 1.2);

    g = o.mill = new T.Group(); scene.add(g);
    add(g, 'tower', [['m', -7, 0, -1, 1, 12, 1, WOOD2], ['m', -6, 12, -1, 1, 12, 1, WOOD2], ['m', -5, 24, -1, 1, 12, 1, WOOD2], ['m', -4, 36, -1, 1, 8, 1, WOOD2], ['b', -7, 8, -1, 14, 1, 1, WOOD2], ['b', -6, 20, -1, 12, 1, 1, WOOD2], ['b', -5, 32, -1, 10, 1, 1, WOOD2], ['b', -3, 43, -2, 6, 2, 4, WOOD2]], 0.12, 0, 0, 0);
    o.wheel = add(g, 'wheel', [['b', -1, -1, 0, 2, 2, 2, '#e0b070'], ['b', -1, 2, 0, 2, 9, 1, '#d8c4a8'], ['b', -1, -11, 0, 2, 9, 1, '#d8c4a8'], ['b', 2, -1, 0, 9, 2, 1, '#d8c4a8'], ['b', -11, -1, 0, 9, 2, 1, '#d8c4a8'], ['m', -8, 6, 0, 3, 3, 1, '#c2ac90'], ['m', -8, -9, 0, 3, 3, 1, '#c2ac90'], ['m', -5, 4, 0, 2, 2, 1, '#c2ac90'], ['m', -5, -6, 0, 2, 2, 1, '#c2ac90']], 0.12, 0, 5.3, 0.3);

    var cactus = [['b', -2, 0, -2, 4, 17, 4, GREEN], ['b', -1, 17, -1, 2, 1, 2, GREEN2], ['b', -7, 6, -1, 5, 2, 2, GREEN], ['b', -7, 8, -1, 2, 6, 2, GREEN], ['b', 2, 9, -1, 5, 2, 2, GREEN], ['b', 5, 11, -1, 2, 5, 2, GREEN], ['b', -1, 0, 2, 1, 17, 1, GREEN2], ['b', 5, 16, -1, 2, 1, 2, '#ff8ab0']];
    [[-7.2, 1, 0.13], [-10.5, -9, 0.14], [9.6, 2.6, 0.11], [13, -8, 0.15], [-3.4, -14, 0.12]].forEach(function (q, n) { add(scene, 'cactus' + q[2], cactus, q[2], q[0], 0, q[1], n * 0.6); });
    [[-4.6, 4.6], [4.6, 5.4], [-9, 5], [7.4, -1], [-6, -5]].forEach(function (q, n) { add(scene, 'rock' + n % 2, [['b', -3, 0, -2, 6, 2, 5, '#8a4a3a'], ['b', -2, 2, -1, 4, 1 + n % 2, 3, '#a45c42']], 0.12, q[0], 0, q[1], n); });
    o.weed = new T.Group(); scene.add(o.weed); add(o.weed, 'weed', [['e', 0, 0, 0, 4, 4, 4, '#a8783a'], ['e', 0, 0, 0, 3, 3, 3, null], ['b', -2, -5, -1, 1, 10, 1, '#c89a54'], ['b', -5, 1, 0, 10, 1, 1, '#8a5f2c'], ['b', 1, -1, -5, 1, 1, 10, '#c89a54']], 0.09, 0, 0, 0);

    o.me = new T.Group(); scene.add(o.me); o.fish = new T.Group(); o.me.add(o.fish); o.fish.position.set(1.12, 1.05, 0.5); o.fish.scale.setScalar(1.6);
    K.model(o.fish, 'fish', 0.03, new T.MeshBasicMaterial({ vertexColors: true, color: 0xffc080 })); add(o.fish, 'tail', V.MODELS.tail, 0.03, -0.15, 0, 0, 0, o.lit); add(o.fish, 'eye', [['b', 0, 0, 0, 2, 2, 1, '#ffffff'], ['b', 1, 0, 0, 1, 1, 2, '#140a08']], 0.03, 0.05, 0.02, 0.09, 0, o.lit);
    K.model(o.fish, 'water', 0.05, K.clear('#5cc4ff', 0.14), 0, -0.36, 0); K.model(o.fish, 'bag', 0.05, K.clear('#f2fbff', 0.12), 0, -0.36, 0);
    root.addEventListener('pointermove', function (e) { mx = e.clientX / root.innerWidth * 2 - 1; });
  }
  /* The clothes you wear, whenever they change. */
  U.wear = function (l) {
    var key = JSON.stringify(l); if (!l || key === look) return;
    look = key; o.clothes = l;
  };
  U.frame = function (renderer, dt, w, h) {
    if (!scene) init();
    if (o.clothes) { if (o.body) o.me.remove(o.body); o.body = add(o.me, 'me' + look, Wd.figure(o.clothes, 0), Wd.SIZE, 0, 0, 0); o.clothes = null; }
    time += dt;
    var tall = w / h < 0.8, still = calm.matches, view = tall ? 12.5 : Math.max(8.6, 14 * h / w);
    o.saloon.position.set(tall ? 0.6 : 3.4, 0, tall ? -5.5 : -3.6); o.saloon.rotation.y = tall ? -0.12 : -0.32; o.saloon.scale.setScalar(tall ? 0.72 : 1);
    o.mill.position.set(tall ? -3.6 : 9, 0, -9);
    o.me.position.set(tall ? -0.9 : 0.5, 0, tall ? 1.2 : 3.4); o.me.rotation.y = (tall ? 0.3 : 0.15) + (still ? 0 : mx * 0.25); if (o.body) o.body.position.y = still ? 0 : Math.abs(Math.sin(time * 1.5)) * 0.03;
    if (!still) {
      o.fish.rotation.z = Math.sin(time * 1.5) * 0.08; o.wheel.rotation.z = time * 0.9;
      var p = (time * 0.07) % 1; o.weed.position.set(-16 + p * 34, 0.45 + Math.abs(Math.sin(p * 40)) * 0.5, 5.2); o.weed.rotation.z = -p * 60;
      o.glow.intensity = 26 + Math.sin(time * 9) * 1.5 + Math.sin(time * 14.3) * 1.5;
    } else o.weed.position.set(-5.4, 0.4, 5);
    camera.fov = 2 * Math.atan(view / 2 / 17) * 180 / Math.PI; camera.aspect = w / h; camera.near = 1; camera.far = 90; camera.updateProjectionMatrix();
    camera.position.set(still ? 0 : mx * 0.5, 2.7, 17); camera.lookAt(0, tall ? 2.6 : 3.1, 0); camera.updateMatrixWorld();
    renderer.setClearColor(0x3a1c5c); renderer.render(scene, camera); renderer.setClearColor(0x0a0504);
  };
})(window);
