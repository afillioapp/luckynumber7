/* My Lucky Card — small WebGL2 layer: programs, textures, framebuffers, matrices, shaders. */
(function (root) {
  'use strict';
  var G = {}, gl = null;

  G.init = function (canvas) {
    gl = canvas.getContext('webgl2', {
      alpha: false, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance'
    });
    if (!gl) return null;
    G.gl = gl;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    G.quad = gl.createVertexArray();
    gl.bindVertexArray(G.quad);
    var vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    G.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    return gl;
  };

  G.program = function (vs, fs, name) {
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error('Shader compile failed (' + name + '): ' + gl.getShaderInfoLog(s));
      }
      return s;
    }
    var p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Program link failed (' + name + '): ' + gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var info = gl.getActiveUniform(p, i);
      u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name);
    }
    return { p: p, u: u };
  };

  G.tex = function (source, opts) {
    opts = opts || {};
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    var mip = opts.mip !== false;
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, opts.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, opts.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (G.aniso && mip) gl.texParameterf(gl.TEXTURE_2D, G.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  };
  G.freeTex = function (t) { if (t) gl.deleteTexture(t); };

  G.fbo = function (w, h) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fb: fb, tex: t, w: w, h: h };
  };
  G.freeFbo = function (f) { if (!f) return; gl.deleteFramebuffer(f.fb); gl.deleteTexture(f.tex); };
  G.target = function (f, w, h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.fb : null);
    gl.viewport(0, 0, f ? f.w : w, f ? f.h : h);
  };
  G.bindTex = function (unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  G.drawQuad = function () { gl.bindVertexArray(G.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

  /* ---- 4x4 matrices, column-major ---- */
  var M = {};
  M.create = function () { var m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };
  M.ident = function (m) { m.fill(0); m[0] = m[5] = m[10] = m[15] = 1; return m; };
  M.mul = function (out, a, b) {
    var o = M._t || (M._t = new Float32Array(16));
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    out.set(o);
    return out;
  };
  M.persp = function (m, fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2);
    m.fill(0);
    m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far);
    return m;
  };
  M.ortho = function (m, l, r, b, t) {
    m.fill(0);
    m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -1; m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[15] = 1;
    return m;
  };
  M.lookAt = function (m, e, c, up) {
    var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
    var l = 1 / Math.hypot(zx, zy, zz); zx *= l; zy *= l; zz *= l;
    var xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    l = 1 / Math.hypot(xx, xy, xz); xx *= l; xy *= l; xz *= l;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    m[0] = xx; m[1] = yx; m[2] = zx; m[3] = 0;
    m[4] = xy; m[5] = yy; m[6] = zy; m[7] = 0;
    m[8] = xz; m[9] = yz; m[10] = zz; m[11] = 0;
    m[12] = -(xx * e[0] + xy * e[1] + xz * e[2]);
    m[13] = -(yx * e[0] + yy * e[1] + yz * e[2]);
    m[14] = -(zx * e[0] + zy * e[1] + zz * e[2]);
    m[15] = 1;
    return m;
  };
  M.translate = function (m, x, y, z) {
    m[12] += m[0] * x + m[4] * y + m[8] * z;
    m[13] += m[1] * x + m[5] * y + m[9] * z;
    m[14] += m[2] * x + m[6] * y + m[10] * z;
    m[15] += m[3] * x + m[7] * y + m[11] * z;
    return m;
  };
  M.scale = function (m, x, y, z) {
    for (var i = 0; i < 4; i++) { m[i] *= x; m[4 + i] *= y; m[8 + i] *= z; }
    return m;
  };
  M.rotX = function (m, a) {
    var c = Math.cos(a), s = Math.sin(a);
    for (var i = 0; i < 4; i++) { var y = m[4 + i], z = m[8 + i]; m[4 + i] = y * c + z * s; m[8 + i] = z * c - y * s; }
    return m;
  };
  M.rotY = function (m, a) {
    var c = Math.cos(a), s = Math.sin(a);
    for (var i = 0; i < 4; i++) { var x = m[i], z = m[8 + i]; m[i] = x * c - z * s; m[8 + i] = x * s + z * c; }
    return m;
  };
  M.rotZ = function (m, a) {
    var c = Math.cos(a), s = Math.sin(a);
    for (var i = 0; i < 4; i++) { var x = m[i], y = m[4 + i]; m[i] = x * c + y * s; m[4 + i] = y * c - x * s; }
    return m;
  };
  M.invert = function (out, a) {
    var a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    var a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11], a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    var b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
    var b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    var b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
    var b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    var det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return null;
    det = 1 / det;
    out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det; out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det; out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det; out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det; out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det; out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det; out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return out;
  };
  /* Transform a point; returns [x, y, z, w]. */
  M.xf = function (m, x, y, z) {
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14],
      m[3] * x + m[7] * y + m[11] * z + m[15]
    ];
  };
  G.M = M;

  /* ---- shaders ---- */
  var NOISE = [
    'float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }',
    'float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);',
    '  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }',
    'float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=0.5; } return s; }'
  ].join('\n');

  G.SH = {};
  G.SH.spriteVS = [
    'layout(location=0) in vec2 aPos;',
    'uniform mat4 uMVP; uniform mat4 uModel; uniform vec4 uUV;',
    'out vec2 vUV; out vec3 vWorld; out vec2 vLocal;',
    'void main(){ vLocal = aPos; vUV = mix(uUV.xy, uUV.zw, aPos + 0.5);',
    '  vWorld = (uModel * vec4(aPos, 0.0, 1.0)).xyz; gl_Position = uMVP * vec4(aPos, 0.0, 1.0); }'
  ].join('\n');
  G.SH.spriteFS = [
    'uniform sampler2D uTex; uniform vec4 uTint; uniform vec3 uLightPos; uniform vec3 uLightCol;',
    'uniform float uAmbient; uniform float uLit; uniform float uSheen; uniform float uTime; uniform float uDim; uniform float uAdd;',
    'in vec2 vUV; in vec3 vWorld; in vec2 vLocal; out vec4 o;',
    'void main(){',
    '  vec4 c = texture(uTex, vUV);',
    '  float d = length(vWorld.xz - uLightPos.xz);',
    '  float l = uAmbient + (1.0 - uAmbient) * exp(-d*d*0.03);',
    '  vec3 lit = c.rgb * mix(vec3(1.0), uLightCol, 0.45) * l;',
    '  vec3 rgb = mix(c.rgb, lit, uLit);',
    '  float band = 1.0 - abs(fract((vLocal.x + vLocal.y) * 0.6 + uTime * 0.25) * 2.0 - 1.0);',
    '  rgb += c.a * uSheen * pow(band, 10.0) * 0.5;',
    '  rgb *= (1.0 - uDim);',
    '  vec4 outc = vec4(rgb, c.a) * uTint;',
    '  outc.a *= (1.0 - uAdd);',
    '  o = outc;',
    '}'
  ].join('\n');

  G.SH.tableFS = [
    'uniform vec3 uFelt; uniform vec3 uFelt2; uniform vec3 uRail; uniform vec3 uRail2; uniform vec3 uAccent;',
    'uniform vec3 uLeather; uniform vec3 uMetal; uniform vec3 uGlow;',
    'uniform vec3 uLightPos; uniform vec3 uLightCol; uniform vec2 uHalf; uniform float uRadius; uniform float uTime; uniform float uAmbient;',
    'in vec2 vUV; in vec3 vWorld; in vec2 vLocal; out vec4 o;',
    NOISE,
    'float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }',
    'void main(){',
    '  vec2 p = vWorld.xz;',
    '  float d = sdRound(p, uHalf, uRadius);',
    '  float aa = fwidth(d) * 1.2 + 0.002;',
    '  float inTable = 1.0 - smoothstep(-aa, aa, d);',
    '  float shadow = 0.62 * exp(-max(d, 0.0) * 1.8) * (1.0 - inTable);',
    '  float e = -d;',                                               // depth in from the outer edge
    '  float dl = length(p - uLightPos.xz);',
    '  float pool = exp(-dl * dl * 0.028);',
    '  float light = uAmbient + (1.0 - uAmbient) * pool;',
    '  float far = smoothstep(0.5, -3.5, p.y);',                      // the side that faces the room
    '  float alongZ = step(uHalf.x - abs(p.x), uHalf.y - abs(p.y));',
    '  float s = mix(p.x, p.y, alongZ);',                             // runs along the edge
    '  const float L1 = 0.34; const float M1 = 0.385; const float W1 = 0.60;',
    // padded leather armrest, stitched on both seams
    '  float tl = clamp(e / L1, 0.0, 1.0);',
    '  float pad = sin(tl * 3.14159);',
    '  float lg = vnoise(p * 70.0) * 0.6 + vnoise(p * 160.0) * 0.4;',
    '  vec3 leather = uLeather * (0.35 + 0.85 * pad) * (0.92 + lg * 0.16);',
    '  leather += uLightCol * exp(-pow((tl - 0.40) / 0.11, 2.0)) * (0.08 + 0.22 * pool);',
    '  leather += uGlow * far * exp(-pow((tl - 0.30) / 0.14, 2.0)) * 0.14;',
    '  float dash = step(0.42, fract(s * 6.0));',
    '  float stitch = (smoothstep(0.016, 0.0, abs(e - 0.045)) + smoothstep(0.016, 0.0, abs(e - L1 + 0.045))) * dash;',
    '  leather = mix(leather, uMetal * 0.7, stitch * 0.5);',
    // metal trim with a slow travelling glint
    '  float mb = sin(clamp((e - L1) / (M1 - L1), 0.0, 1.0) * 3.14159);',
    '  vec3 metal = uMetal * (0.35 + 0.75 * mb) + uLightCol * pow(mb, 6.0) * (0.25 + 0.45 * pool);',
    '  metal += vec3(1.0, 0.95, 0.85) * pow(max(0.0, sin(s * 0.9 - uTime * 0.5)), 60.0) * mb * 0.7;',
    // polished wood racetrack
    '  float tw = clamp((e - M1) / (W1 - M1), 0.0, 1.0);',
    '  float gn = fbm(vec2(s * 0.5, e * 14.0));',
    '  vec3 wood = mix(uRail2, uRail, 0.30 + 0.55 * gn) * (0.82 + 0.18 * (0.5 + 0.5 * sin(e * 110.0 + gn * 9.0)));',
    '  wood *= 0.72 + 0.28 * smoothstep(0.0, 0.25, tw);',
    '  wood += uLightCol * pool * pool * 0.10 + uGlow * far * 0.05;',
    '  wood = mix(wood, wood * 0.4, smoothstep(0.8, 1.0, tw));',
    // felt: lamp hot spot, shadow under the rail, metal inlay lines
    '  float ef = e - W1;',
    '  float fib = vnoise(p * 95.0) * 0.05 + vnoise(p * vec2(10.0, 260.0)) * 0.04 + fbm(p * 1.1) * 0.08;',
    '  vec3 felt = mix(uFelt2, uFelt, clamp(pool * 1.3, 0.0, 1.0)) * (0.92 + fib);',
    '  felt += uFelt * pool * pool * pool * 0.2;',
    '  felt *= mix(0.4, 1.0, smoothstep(0.0, 0.45, ef));',
    '  felt = mix(felt, uMetal * (0.55 + 0.45 * pool), smoothstep(0.028, 0.0, abs(ef - 0.30)) * 0.7);',
    '  felt = mix(felt, uMetal * 0.7, smoothstep(0.01, 0.0, abs(ef - 0.38)) * 0.35);',
    '  vec3 col = felt;',
    '  col = mix(col, wood, 1.0 - smoothstep(W1 - aa, W1 + aa, e));',
    '  col = mix(col, metal, 1.0 - smoothstep(M1 - aa, M1 + aa, e));',
    '  col = mix(col, leather, 1.0 - smoothstep(L1 - aa, L1 + aa, e));',
    '  col *= mix(vec3(1.0), uLightCol, 0.35) * light;',
    '  o = vec4(col * inTable, inTable + shadow);',
    '}'
  ].join('\n');

  G.SH.screenVS = [
    'layout(location=0) in vec2 aPos; out vec2 vUV;',
    'void main(){ vUV = aPos + 0.5; gl_Position = vec4(aPos * 2.0, 0.0, 1.0); }'
  ].join('\n');

  G.SH.backdropFS = [
    'uniform sampler2D uTex; uniform vec4 uRect; uniform float uTime; uniform vec3 uFog; uniform float uFogAmt;',
    'uniform float uFlicker; uniform float uCaustic; uniform float uScan; uniform float uRays; uniform vec3 uGlow; uniform vec3 uFloor; uniform float uAspect;',
    'in vec2 vUV; out vec4 o;',
    NOISE,
    'void main(){',
    '  vec2 uv = (vUV - uRect.xy) / uRect.zw;',
    '  vec3 col;',
    '  float inside = step(0.0, uv.y);',
    '  vec2 suv = clamp(uv, 0.0, 1.0);',
    '  float sway = uCaustic * 0.004 * sin(uTime * 0.8 + uv.y * 9.0);',
    '  vec3 img = texture(uTex, vec2(suv.x + sway, suv.y)).rgb;',
    '  float fl = 1.0 + uFlicker * (0.05 * sin(uTime * 11.0) + 0.04 * sin(uTime * 6.3 + 1.7) + 0.03 * vnoise(vec2(uTime * 3.0, 1.0)));',
    '  img *= fl;',
    '  vec2 q = vec2(vUV.x * uAspect, vUV.y);',
    '  float haze = fbm(q * 2.2 + vec2(uTime * 0.03, -uTime * 0.015));',
    '  img = mix(img, uFog, uFogAmt * haze * (0.5 + 0.5 * (1.0 - suv.y)));',
    '  if (uCaustic > 0.0) {',
    '    vec2 c = q * 5.0; float t = uTime * 0.5;',
    '    float ca = sin(c.x * 1.7 + t) + sin(c.y * 2.3 - t * 1.3) + sin((c.x + c.y) * 1.3 + t * 0.7) + sin(length(c - 3.0) * 2.1 - t);',
    '    img += uGlow * uCaustic * 0.07 * smoothstep(1.2, 3.6, ca);',
    '  }',
    '  if (uRays > 0.0) {',
    '    vec2 r = q - vec2(0.5 * uAspect, 1.25);',
    '    float ang = atan(r.x, -r.y);',
    '    float ray = pow(max(0.0, 0.5 + 0.5 * sin(ang * 22.0 + sin(uTime * 0.2) * 1.5)), 3.0) * smoothstep(1.3, 0.2, length(r));',
    '    img += uGlow * uRays * 0.16 * ray;',
    '  }',
    '  if (uScan > 0.0) {',
    '    img *= 1.0 - uScan * 0.10 * (0.5 + 0.5 * sin(vUV.y * 900.0));',
    '    float sweep = smoothstep(0.04, 0.0, abs(fract(uTime * 0.07) - vUV.y));',
    '    img += uGlow * uScan * 0.10 * sweep;',
    '  }',
    '  img += uFog * 0.09 * exp(-pow((uv.y - 0.26) / 0.10, 2.0));',           // horizon haze parts the room from the table
    '  img *= mix(1.0, 0.7, smoothstep(0.62, 1.0, uv.y));',                     // a darker ceiling keeps titles readable
    '  float spill = exp(-max(0.0, uRect.y - vUV.y) * 5.0);',                   // the room's light on the floor
    '  vec3 floorC = uFloor + uGlow * 0.07 * spill * (0.5 + 0.5 * exp(-pow((vUV.x - 0.5) * 2.0, 2.0)));',
    '  float fade = smoothstep(0.0, 0.22, uv.y);',
    '  col = mix(floorC, img, fade * inside);',
    '  o = vec4(col, 1.0);',
    '}'
  ].join('\n');

  G.SH.particleVS = [
    'layout(location=0) in vec3 aP; layout(location=1) in float aSize; layout(location=2) in vec4 aCol; layout(location=3) in float aShape;',
    'uniform mat4 uVP; uniform float uPx;',
    'out vec4 vCol; out float vShape;',
    'void main(){ vec4 c = uVP * vec4(aP, 1.0); gl_Position = c; gl_PointSize = clamp(aSize * uPx / max(c.w, 0.1), 1.0, 220.0); vCol = aCol; vShape = aShape; }'
  ].join('\n');
  G.SH.particleFS = [
    'in vec4 vCol; in float vShape; out vec4 o;',
    'void main(){',
    '  vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p); float a;',
    '  if (vShape < 0.5) a = exp(-r*r*3.5) * step(r, 1.0);',                      // soft glow (additive)
    '  else if (vShape < 1.5) a = smoothstep(1.0, 0.86, r) * smoothstep(0.62, 0.82, r) + 0.25 * exp(-dot(p - vec2(-0.35, -0.35), p - vec2(-0.35, -0.35)) * 14.0);', // bubble
    '  else if (vShape < 2.5) a = step(max(abs(p.x), abs(p.y) * 1.6), 0.8);',     // confetti
    '  else a = smoothstep(1.0, 0.8, r) * (0.75 + 0.25 * smoothstep(0.75, 0.55, r));', // coin
    '  vec3 rgb = vCol.rgb * a * vCol.a;',
    '  float alpha = (vShape < 1.5) ? 0.0 : a * vCol.a;',
    '  if (vShape > 2.5) rgb *= 0.8 + 0.4 * smoothstep(0.3, -0.6, p.y + p.x * 0.5);',
    '  o = vec4(rgb, alpha);',
    '}'
  ].join('\n');

  G.SH.brightFS = [
    'uniform sampler2D uTex; uniform float uThresh; in vec2 vUV; out vec4 o;',
    'void main(){ vec3 c = texture(uTex, vUV).rgb; float m = max(c.r, max(c.g, c.b));',
    '  o = vec4(c * smoothstep(uThresh, uThresh + 0.35, m), 1.0); }'
  ].join('\n');
  G.SH.blurFS = [
    'uniform sampler2D uTex; uniform vec2 uDir; in vec2 vUV; out vec4 o;',
    'void main(){',
    '  vec3 c = texture(uTex, vUV).rgb * 0.227027;',
    '  c += (texture(uTex, vUV + uDir * 1.3846).rgb + texture(uTex, vUV - uDir * 1.3846).rgb) * 0.316216;',
    '  c += (texture(uTex, vUV + uDir * 3.2308).rgb + texture(uTex, vUV - uDir * 3.2308).rgb) * 0.070270;',
    '  o = vec4(c, 1.0); }'
  ].join('\n');
  G.SH.finalFS = [
    'uniform sampler2D uTex; uniform sampler2D uBloom; uniform float uTime; uniform float uDrunk; uniform float uBloomAmt;',
    'uniform vec3 uFlash; uniform float uFade; uniform vec2 uShake; uniform float uAspect; uniform vec3 uGrade;',
    'in vec2 vUV; out vec4 o;',
    'float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }',
    'void main(){',
    '  float d = uDrunk; float t = uTime;',
    '  vec2 uv = vUV + uShake;',
    '  uv += d * 0.0055 * vec2(sin(uv.y * 8.0 + t * 1.3), cos(uv.x * 6.0 + t * 1.1));',
    '  uv += d * 0.0045 * vec2(sin(t * 0.7), cos(t * 0.53));',
    '  vec2 dir = uv - 0.5;',
    '  float ca = 0.0006 + 0.0035 * d;',
    '  vec3 col;',
    '  col.r = texture(uTex, uv + dir * ca).r;',
    '  col.g = texture(uTex, uv).g;',
    '  col.b = texture(uTex, uv - dir * ca).b;',
    '  float dv = smoothstep(0.35, 1.0, d);',
    '  vec2 off = vec2(0.009 * sin(t * 0.9), 0.003 * cos(t * 0.7)) * (0.4 + d);',
    '  col = mix(col, texture(uTex, uv + off).rgb, 0.32 * dv);',
    '  col += texture(uBloom, uv).rgb * uBloomAmt;',
    '  col *= uGrade;',
    '  vec3 sh = 0.8 + 0.2 * (1.0 - exp(-(col - 0.8) / 0.2));',              // soft shoulder: whites stop blowing out
    '  col = mix(col, sh, step(0.8, col));',
    '  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));',
    '  col = mix(vec3(lum), col, 1.12);',                                       // richer colour
    '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.25);',                   // filmic contrast
    '  col += vec3(0.014, 0.002, 0.004) * (1.0 - smoothstep(0.0, 0.3, lum));',  // shadows lean warm, never grey
    '  float v = length(dir * vec2(1.0, 1.0 / max(uAspect, 1.0) * 1.6));',
    '  col *= 1.0 - 0.62 * smoothstep(0.38, 1.05, v);',
    '  col += (hash(vUV * 811.0 + fract(t) * 37.0) - 0.5) * 0.022;',
    '  col += uFlash;',
    '  col *= (1.0 - uFade);',
    '  o = vec4(col, 1.0);',
    '}'
  ].join('\n');

  root.MLC = root.MLC || {};
  root.MLC.GLX = G;
})(window);
