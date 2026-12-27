/* Bundles the parts of Three.js the voxel view uses into js/vendor/three.js, as a classic script that
   sets a global THREE (ES modules do not load from file://). Needs npm and a connection, only when
   changing the version or the list below:  node tools/build-three.js */
var fs = require('fs'), os = require('os'), path = require('path'), run = require('child_process').execFileSync;
var THREE_VERSION = '0.188.0', ESBUILD_VERSION = '0.28.2';
var USED = ['WebGLRenderer', 'Scene', 'Group', 'PerspectiveCamera', 'Mesh', 'InstancedMesh', 'BufferGeometry', 'Float32BufferAttribute', 'BoxGeometry', 'PlaneGeometry',
  'MeshBasicMaterial', 'MeshLambertMaterial', 'CanvasTexture', 'HemisphereLight', 'SpotLight', 'PointLight', 'DirectionalLight', 'Raycaster', 'Vector2', 'Vector3',
  'Quaternion', 'Euler', 'Matrix4', 'Color', 'NearestFilter', 'SRGBColorSpace', 'AdditiveBlending', 'PCFShadowMap'];

var out = path.join(__dirname, '../js/vendor/three.js');
var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mlc-three-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"private":true}');
run('npm', ['install', '--no-audit', '--no-fund', 'three@' + THREE_VERSION, 'esbuild@' + ESBUILD_VERSION], { cwd: tmp, stdio: 'inherit' });
fs.writeFileSync(path.join(tmp, 'entry.js'), 'export { ' + USED.join(', ') + " } from 'three';\n");
fs.mkdirSync(path.dirname(out), { recursive: true });
run(path.join(tmp, 'node_modules/.bin/esbuild'), ['entry.js', '--bundle', '--minify', '--format=iife', '--global-name=THREE',
  '--legal-comments=inline', '--banner:js=/* three.js ' + THREE_VERSION + ' | MIT License | Copyright 2010-2026 three.js authors | built by tools/build-three.js */',
  '--outfile=' + out], { cwd: tmp, stdio: 'inherit' });
console.log(out + ': ' + Math.round(fs.statSync(out).size / 1024) + ' KB');
