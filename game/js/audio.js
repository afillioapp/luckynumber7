/* My Lucky Card — sound. Everything is synthesized with WebAudio: no audio files. */
(function (root) {
  'use strict';
  var Au = root.MLC.Audio = {};
  var ctx = null, master = null, musicGain = null, sfxGain = null, hall = null, enabled = true;
  var musicKey = null, musicTimer = null, step = 0, nextTime = 0, noiseBuf = null;

  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    graph(); ears();
    return true;
  }
  /* The mixer: master <- sfx, master <- music (+ a send to a hall). Built on whatever ctx is current. */
  function graph() {
    master = ctx.createGain(); master.gain.value = enabled ? 1 : 0; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = musicOn ? 0.13 : 0; musicGain.connect(master);
    hall = room(2.2, 2600); hall.connect(musicGain);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  /* The sound of a real room: thousands of tiny reflections that die away, the high ones first. */
  function room(seconds, bright) {
    var n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, n, ctx.sampleRate), c = ctx.createConvolver(), ch, i, d, low, k;
    for (ch = 0; ch < 2; ch++) for (d = b.getChannelData(ch), low = 0, i = 0; i < n; i++) {
      k = i / n; low += (Math.random() * 2 - 1 - low) * Math.min(1, 6.28 * bright * (1 - 0.8 * k) / ctx.sampleRate); d[i] = low * Math.exp(-6.9 * k) * Math.min(1, i / 300);
    }
    c.buffer = b; return c;
  }
  /* Browsers only allow sound after a click or key press. */
  Au.unlock = function () {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (musicKey && !musicTimer) startMusic();
  };
  Au.setEnabled = function (on) {
    enabled = !!on;
    if (master) master.gain.setTargetAtTime(enabled ? 1 : 0, ctx.currentTime, 0.05);
    hear();
  };
  /* ---------------- what drink does to your ears ----------------
     Everything you hear passes through here. One row per level (sober, buzzed, tipsy, drunk, hammered):
     [bass boost dB, highest pitch let through, pitch wobble, echo, ringing] */
  var EARS = [[0, 20000, 0, 0, 0], [7, 14000, 0, 0, 0], [5, 2400, 0.0008, 0.12, 0], [5, 1050, 0.0035, 0.38, 0], [7, 520, 0.007, 0.5, 0.014]];
  var ear = null, earLevel = 0;
  function ears() {
    var bend = ctx.createDelay(0.2), lfo = ctx.createOscillator(), echo = ctx.createDelay(1), ring = ctx.createOscillator();
    ear = { bass: ctx.createBiquadFilter(), low: ctx.createBiquadFilter(), wob: ctx.createGain(), echo: ctx.createGain(), ring: ctx.createGain(), heart: ctx.createGain() };
    ear.bass.type = 'lowshelf'; ear.bass.frequency.value = 180; ear.low.type = 'lowpass'; ear.low.frequency.value = 20000;
    bend.delayTime.value = 0.02; echo.delayTime.value = 0.27; lfo.frequency.value = 0.7; ring.frequency.value = 5100;
    ear.wob.gain.value = ear.echo.gain.value = ear.ring.gain.value = 0; ear.bass.gain.value = 0;
    master.disconnect(); master.connect(ear.bass); ear.bass.connect(ear.low); ear.low.connect(bend); bend.connect(ctx.destination);
    lfo.connect(ear.wob); ear.wob.connect(bend.delayTime); lfo.start();
    bend.connect(echo); echo.connect(ear.echo); ear.echo.connect(echo); ear.echo.connect(ctx.destination);
    ring.connect(ear.ring); ear.ring.connect(ctx.destination); ring.start();
    ear.heart.gain.value = 0.5; ear.heart.connect(ctx.destination);
    setInterval(function () {                                    // your own heartbeat, only when hammered
      if (earLevel < 4 || !enabled || document.hidden || ctx.state !== 'running') return;
      tone(62, ctx.currentTime, 0.16, 'sine', 0.5, ear.heart, 40); tone(54, ctx.currentTime + 0.24, 0.2, 'sine', 0.35, ear.heart, 36);
    }, 1050);
    hear();
  }
  function hear() {
    if (!ear) return;
    var e = EARS[earLevel], t = ctx.currentTime;
    ear.bass.gain.setTargetAtTime(e[0], t, 0.6); ear.low.frequency.setTargetAtTime(e[1], t, 0.6); ear.wob.gain.setTargetAtTime(e[2], t, 0.6);
    ear.echo.gain.setTargetAtTime(e[3], t, 0.6); ear.ring.gain.setTargetAtTime(enabled ? e[4] : 0, t, 0.6);
  }
  Au.setDrunk = function (level) { if (level !== earLevel) { earLevel = level; hear(); } };
  var musicOn = true;
  Au.setMusic = function (on) {
    musicOn = !!on;
    if (musicGain) musicGain.gain.setTargetAtTime(musicOn ? 0.13 : 0, ctx.currentTime, 0.2);
  };

  function tone(freq, t0, dur, type, vol, dest, slideTo) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.02);
    return g;
  }
  function noise(t0, dur, freq, q, vol, type, dest) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfxGain);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
  }

  var SFX = {
    card: function (t) { noise(t, 0.09, 2600, 0.8, 0.5); },
    flip: function (t) { noise(t, 0.06, 4200, 1.2, 0.4); noise(t + 0.05, 0.05, 1800, 1, 0.25); },
    click: function (t) { tone(900, t, 0.04, 'square', 0.08); },
    deny: function (t) { tone(160, t, 0.14, 'square', 0.12); },
    chip: function (t) { tone(2300, t, 0.09, 'sine', 0.25); tone(3200, t + 0.03, 0.08, 'sine', 0.18); },
    coin: function (t) { tone(1320, t, 0.08, 'square', 0.1); tone(1760, t + 0.07, 0.16, 'square', 0.1); },
    glass: function (t) { tone(1900, t, 0.35, 'sine', 0.2); tone(2550, t, 0.3, 'sine', 0.14); tone(3300, t + 0.01, 0.22, 'sine', 0.1); },
    drink: function (t) { tone(320, t, 0.12, 'sine', 0.3, null, 190); tone(300, t + 0.16, 0.12, 'sine', 0.3, null, 170); tone(280, t + 0.32, 0.14, 'sine', 0.3, null, 150); },
    discard: function (t) { noise(t, 0.16, 900, 0.7, 0.4); },
    win: function (t) { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.09, 0.3, 'triangle', 0.28); }); },
    bigwin: function (t) { [523, 659, 784, 1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, t + i * 0.08, 0.45, 'triangle', 0.28); tone(f * 2, t + i * 0.08, 0.2, 'sine', 0.08); }); },
    lose: function (t) { tone(330, t, 0.3, 'triangle', 0.25, null, 250); tone(247, t + 0.25, 0.5, 'triangle', 0.25, null, 180); },
    tie: function (t) { tone(440, t, 0.2, 'triangle', 0.2); tone(440, t + 0.22, 0.3, 'triangle', 0.2); },
    magic: function (t) { for (var i = 0; i < 7; i++) tone(700 + i * 210, t + i * 0.045, 0.3, 'sine', 0.13); },
    thunder: function (t) { noise(t, 1.3, 140, 0.4, 1.0, 'lowpass'); noise(t, 0.12, 3000, 0.5, 0.6); },
    boss: function (t) { [55, 82.4, 110].forEach(function (f) { tone(f, t, 1.4, 'sawtooth', 0.14); }); },
    arm2: function (t) { for (var i = 0; i < 7; i++) noise(t + i * 0.07, 0.03, 700 + i * 90, 6, 0.35); tone(180, t + 0.1, 0.5, 'triangle', 0.08); },
    arm3: function (t) { for (var i = 0; i < 8; i++) tone(260 + i * 110, t + i * 0.06, 0.08, 'square', 0.05); tone(1320, t + 0.5, 0.35, 'sine', 0.09); },
    arm4: function (t) { noise(t, 0.35, 5200, 8, 0.45); tone(2350, t + 0.04, 0.6, 'triangle', 0.07); tone(3520, t + 0.05, 0.45, 'sine', 0.05); },
    arm5: function (t) { noise(t, 0.4, 900, 1, 0.4); tone(523, t + 0.12, 0.7, 'triangle', 0.09); tone(784, t + 0.13, 0.7, 'sine', 0.06); },
    arm6: function (t) { noise(t, 0.5, 500, 2, 0.5); noise(t + 0.3, 0.25, 4200, 8, 0.3); tone(98, t, 0.8, 'sawtooth', 0.07); },
    arm7: function (t) { for (var i = 0; i < 9; i++) noise(t + i * 0.05 + (i % 3) * 0.013, 0.03, 3000 + (i % 4) * 900, 2, 0.45); noise(t + 0.35, 0.7, 140, 0.8, 0.8); },
    cock: function (t) { noise(t, 0.05, 2600, 3, 0.6); tone(420, t, 0.05, 'square', 0.12); noise(t + 0.16, 0.07, 1500, 3, 0.8); tone(210, t + 0.16, 0.08, 'square', 0.16); },
    pet: function (t) { for (var i = 0; i < 4; i++) tone(330 + i * 70 + Math.random() * 60, t + i * 0.075, 0.09, 'sine', 0.13, null, 620 + i * 90); },      // happy bubbles
    lastcall: function (t) { [0, 0.28, 0.56].forEach(function (d) { tone(1180, t + d, 0.9, 'sine', 0.2); tone(2950, t + d, 0.35, 'sine', 0.07); }); },      // the barman rings the brass bell
    shot: function (t) { noise(t, 0.05, 3200, 0.7, 0.7); noise(t, 0.28, 420, 0.5, 0.7, 'lowpass'); tone(150, t, 0.16, 'square', 0.16, null, 50); },
    offer: function (t) { tone(82, t, 0.5, 'sine', 0.5, null, 48); noise(t, 0.12, 240, 0.8, 0.4, 'lowpass'); },      // one beat of a big drum
    whoosh: function (t) { noise(t, 0.4, 700, 0.6, 0.3); },
    passout: function (t) { tone(700, t, 1.1, 'sine', 0.3, null, 90); },
    bottle: function (t) { [392, 523, 659, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.12, 0.5, 'triangle', 0.24); }); tone(1568, t + 0.6, 0.9, 'sine', 0.12); }
  };
  Au.sfx = function (name, when) {
    if (!enabled || !ctx || ctx.state !== 'running' || !SFX[name]) return;
    try { SFX[name](ctx.currentTime + (when || 0)); } catch (e) { /* audio is never worth a crash */ }
  };

  /* ---- burps: every drink has its own ----
     [pitch Hz, seconds, flutter Hz, mouth openness 0-1, pitch at the end as a part of the start, extras]
     An extra is a small sound on top: [wave or 'noise', Hz, slides to Hz, seconds, starts after, volume]. */
  var BURPS = {
    water: [150, 0.16, 30, 0.2, 1.3, []],                                                                             // a polite hiccup
    beer: [82, 0.75, 27, 0.7, 0.8, [['noise', 5200, 5200, 0.5, 0.1, 0.03]]],                                            // the classic, with foam
    bourbon: [66, 0.55, 19, 0.45, 0.7, []],
    tequila: [118, 0.4, 36, 0.9, 1.5, [['noise', 1400, 500, 0.45, 0.32, 0.25]]],                                         // ends in a puff of fire
    snakeoil: [95, 0.9, 11, 0.5, 1.7, [['sine', 500, 1500, 0.3, 0.7, 0.06]]],                                            // slithers upward
    pulque: [88, 0.5, 14, 0.35, 0.9, [['sine', 260, 420, 0.12, 0.5, 0.12]]],
    xocolatl: [74, 0.65, 23, 0.3, 0.85, []],
    teonanacatl: [104, 1.1, 6, 0.6, 1.25, [['triangle', 620, 930, 0.7, 0.4, 0.05]]],                                     // wobbles between worlds
    quetzal: [58, 1.2, 31, 0.85, 1.4, [['noise', 3400, 6000, 0.6, 0.6, 0.08]]],                                          // a feathered hiss
    rocketfuel: [90, 0.8, 42, 0.95, 2.2, [['noise', 700, 2600, 0.7, 0.15, 0.2]]],                                        // lift-off
    greenshot: [165, 0.45, 48, 0.4, 0.6, [['square', 900, 300, 0.2, 0.3, 0.04]]],
    antimatter: [120, 0.6, 24, 0.55, 0.35, [['sine', 1800, 120, 0.5, 0.2, 0.08]]],                                       // sucked back in
    roswell: [100, 0.95, 17, 0.6, 1.1, [['sine', 700, 1100, 0.35, 0.3, 0.08], ['sine', 1100, 700, 0.35, 0.65, 0.08]]],    // flying saucer
    tuica: [108, 0.35, 29, 0.8, 0.75, []],
    bloodwine: [70, 0.7, 13, 0.4, 0.8, [['noise', 420, 300, 0.4, 0.4, 0.12]]],
    absinthe: [132, 0.85, 9, 0.5, 0.55, [['triangle', 1300, 650, 0.6, 0.35, 0.05]]],
    kiss: [140, 0.3, 33, 0.35, 1.15, [['sine', 1500, 2600, 0.08, 0.36, 0.12]]],                                          // small, then a kiss
    grog: [62, 0.9, 16, 0.5, 0.9, [['sine', 300, 700, 0.1, 0.55, 0.14], ['sine', 380, 900, 0.1, 0.72, 0.12], ['sine', 460, 1100, 0.1, 0.87, 0.1]]], // bubbles rise
    mead: [155, 0.6, 7, 0.65, 1.35, [['sine', 880, 1175, 0.5, 0.45, 0.06]]],                                             // almost sings
    rum: [54, 1.05, 21, 0.75, 0.7, []],
    trident: [76, 1.0, 26, 0.9, 1.0, [['noise', 260, 900, 0.9, 0.3, 0.22]]],                                             // a wave breaks
    pomegranate: [112, 0.42, 22, 0.5, 0.85, [['noise', 2600, 2600, 0.05, 0.4, 0.15]]],
    toll: [60, 0.8, 5, 0.35, 0.65, [['sine', 520, 515, 1.2, 0.5, 0.1]]],                                                 // the ferryman's bell
    styx: [46, 1.3, 15, 0.45, 0.75, [['noise', 200, 140, 1.0, 0.2, 0.2]]],
    lethe: [98, 0.7, 12, 0.3, 0.5, [['sine', 340, 170, 0.8, 0.4, 0.07]]],                                                // forgets how it ends
    ambrosia: [172, 0.35, 25, 0.6, 1.2, [['sine', 1318, 1318, 0.6, 0.3, 0.07], ['sine', 1760, 1760, 0.6, 0.38, 0.06]]],    // chimes
    nectar: [146, 0.55, 18, 0.7, 1.0, [['sine', 1046, 1568, 0.5, 0.35, 0.07]]],
    unmixed: [68, 1.45, 28, 1.0, 0.9, []],                                                                             // a god of parties at full length
    thunder: [44, 1.6, 34, 1.0, 0.6, [['noise', 1800, 90, 1.5, 0.05, 0.4], ['noise', 90, 50, 1.6, 0.4, 0.5]]]               // Zeus himself
  };
  Au.BURPS = BURPS;
  /* Written for any audio context, so that a test can render it silently. */
  Au.burpInto = function (ac, out, t, id) {
    var b = BURPS[id] || BURPS.beer, len = b[1], o = ac.createOscillator(), flut = ac.createOscillator(), depth = ac.createGain(), throat = ac.createGain(), env = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(b[0] * 0.8, t); o.frequency.linearRampToValueAtTime(b[0] * 1.15, t + len * 0.25); o.frequency.exponentialRampToValueAtTime(b[0] * b[4], t + len);
    flut.type = 'triangle'; flut.frequency.setValueAtTime(b[2] * 1.2, t); flut.frequency.linearRampToValueAtTime(b[2] * 0.7, t + len); depth.gain.value = 0.45; throat.gain.value = 0.55; flut.connect(depth); depth.connect(throat.gain);
    env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(1, t + 0.03); env.gain.setValueAtTime(1, t + len * 0.6); env.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.06);
    [[320, 420, 5, 1.5], [800, 700, 7, 0.8], [2300, 500, 8, 0.2]].forEach(function (m) {      // the mouth opens and closes
      var f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.Q.value = m[2]; g.gain.value = m[3];
      f.frequency.setValueAtTime(m[0], t); f.frequency.linearRampToValueAtTime(m[0] + m[1] * b[3], t + len * 0.4); f.frequency.linearRampToValueAtTime(m[0] * 0.9, t + len);
      o.connect(f); f.connect(g); g.connect(throat);
    });
    throat.connect(env); env.connect(out);
    o.start(t); flut.start(t); o.stop(t + len + 0.1); flut.stop(t + len + 0.1);
    b[5].forEach(function (x) {
      var at = t + x[4], g = ac.createGain(), s, f;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(x[5], at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + x[3]);
      if (x[0] === 'noise') { s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(x[1], at); f.frequency.exponentialRampToValueAtTime(x[2], at + x[3]); s.connect(f); f.connect(g); }
      else { s = ac.createOscillator(); s.type = x[0]; s.frequency.setValueAtTime(x[1], at); s.frequency.exponentialRampToValueAtTime(x[2], at + x[3]); s.connect(g); }
      g.connect(out); s.start(at); s.stop(at + x[3] + 0.02);
    });
  };
  Au.burp = function (id) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    try { Au.burpInto(ctx, sfxGain, ctx.currentTime + 0.02, id); } catch (e) { /* audio is never worth a crash */ }
  };

  /* ---- the theme song: one slow tune, re-arranged for every world ----
     Written in scale degrees (0 = the key note, 7 = an octave up), so each world's scale turns the same tune
     major, minor, eerie or dreamy. FORM is the order of the parts, 8 bars each: about four minutes, and the solos are made up
     on the spot, so no two rounds are the same. 'band' = nobody on top, so that nothing nags. */
  var _ = null;
  var SONG = {
    mel: [
      4, _, _, 2, 0, _, _, _,   _, _, 0, 2, 5, _, 4, _,   3, _, _, _, 1, _, _, _,   _, _, 1, 3, 4, _, _, _,
      4, _, _, 2, 0, _, _, _,   _, _, 3, 5, 7, _, 5, _,   4, _, _, 3, 1, _, _, _,   0, _, _, _, _, _, _, _
    ],
    chords: [0, 5, 1, 4, 0, 3, 4, 0]
  };
  var BRIDGE = {
    mel: [
      5, _, _, _, 3, _, _, _,   2, _, _, 3, 4, _, _, _,   5, _, _, 7, 5, _, 3, _,   4, _, _, _, _, _, _, _,
      7, _, _, _, 5, _, _, _,   3, _, _, 5, 3, _, _, _,   1, _, _, 2, 3, _, _, _,   4, _, _, _, _, _, _, _
    ],
    chords: [3, 0, 3, 4, 5, 3, 1, 4]
  };
  var FORM = ['band', 'theme', 'own', 'solo', 'band', 'bridge', 'own', 'solo', 'theme', 'band', 'solo', 'bridge'], soloAt = 4;
  /* The next note of a solo: mostly small steps, landing on the chord on the strong beats; null = breathe. */
  function solo(pos, c) {
    if (Math.random() > [0.8, 0.12, 0.45, 0.2, 0.7, 0.12, 0.4, 0.15][pos]) return null;
    soloAt = Math.max(-1, Math.min(8, soloAt + Math.round(Math.random() * 4 - 2)));
    if (pos % 4 === 0) while ([0, 2, 4].indexOf(((soloAt - c) % 7 + 7) % 7) < 0) soloAt += soloAt > 4 ? -1 : 1;
    return soloAt;
  }
  var OWN = {
    west: { mel: [4, _, 5, 4, 2, _, 0, _, 2, _, _, _, 0, _, _, _, 3, _, 5, _, 3, _, 1, _, 2, _, 1, _, 0, _, _, _], chords: [0, 5, 3, 0] },                   // a porch at sundown
    aztec: { mel: [0, _, 2, 3, 4, _, _, _, 6, _, 4, 3, 4, _, _, _, 7, _, 6, 4, 3, _, 2, _, 0, _, 2, _, 0, _, _, _], chords: [0, 0, 3, 0] },                  // five notes, like a clay flute
    area51: { mel: [4, _, _, _, 7, _, 6, _, 4, _, _, _, _, _, 2, _, 3, _, _, _, 6, _, 5, _, 4, _, _, _, _, _, _, _], chords: [0, 1, 3, 0] },                 // something hovers over the desert and hums
    castle: { mel: [7, _, _, 6, 4, _, 2, _, 3, _, _, 5, 3, _, _, _, 4, _, _, 3, 1, _, -1, _, 0, _, _, _, _, _, _, _], chords: [0, 3, 4, 0] },                // a tired waltz for one
    atlantis: { mel: [0, 2, 4, _, 7, _, 4, _, 1, 3, 5, _, 8, _, 5, _, 7, _, 6, _, 4, _, 2, _, 4, _, _, 2, 0, _, _, _], chords: [0, 1, 4, 0] },               // waves rising
    underworld: { mel: [0, _, _, _, 1, _, _, _, 0, _, _, _, -1, _, _, _, 4, _, _, _, 3, _, 1, _, 0, _, _, _, _, _, _, _], chords: [0, -1, 3, 0] },           // a slow toll
    olympus: { mel: [0, _, _, 2, 4, _, _, _, 5, _, _, 4, 2, _, _, _, 3, _, _, 5, 7, _, _, _, 4, _, _, _, _, _, _, _], chords: [0, 5, 3, 4] }                 // morning on the mountain
  };
  var MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], HARMONIC = [0, 2, 3, 5, 7, 8, 11],
    LYDIAN = [0, 2, 4, 6, 7, 9, 11], LYD_AUG = [0, 2, 4, 6, 8, 9, 11], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];

  /* key = pitch of degree 0 of the melody, in Hz; gain evens out loudness between worlds (measured with renderSong) */
  var STYLES = {
    west: { gain: 1.7, bpm: 90, swing: 0.17, key: 220, scale: MAJOR, lead: 'guitar', comp: 'boomchick', drums: 'train' },
    aztec: { gain: 1.1, bpm: 78, swing: 0, key: 330, scale: MINOR, lead: 'flute', comp: 'drone', drums: 'log' },
    area51: { gain: 1.5, bpm: 88, swing: 0, key: 293.7, scale: LYD_AUG, lead: 'theremin', comp: 'lab', drums: 'machine' },
    castle: { gain: 2, bpm: 78, swing: 0, key: 220, scale: HARMONIC, lead: 'harpsichord', comp: 'lute', drums: 'none' },
    atlantis: { gain: 1.8, bpm: 76, swing: 0.08, key: 261.6, scale: LYDIAN, lead: 'marimba', comp: 'arp', drums: 'shaker' },
    underworld: { gain: 1.35, bpm: 60, swing: 0, key: 196, scale: PHRYGIAN, lead: 'bell', comp: 'choir', drums: 'toms' },
    olympus: { gain: 1.7, bpm: 82, swing: 0, key: 261.6, scale: MAJOR, lead: 'lyre', comp: 'harp', drums: 'timpani' }
  };
  var LEADS = {
    guitar: { string: [2.6, 0.42, 0.45], vol: 0.5, send: true },
    slide: { string: [3.4, 0.3, 0.6], vol: 0.5, bend: 0.944, bendT: 0.16, vib: [5, 0.006], send: true },
    lyre: { string: [2.8, 0.35, 0.6], vol: 0.5, send: true },
    flute: { parts: [[1, 1], [2, 0.12], [3, 0.05]], vol: 0.3, a: 0.09, cut: 1800, vib: [4.4, 0.006], breath: true, send: true },
    theremin: { wave: 'sine', vol: 0.26, a: 0.14, cut: 1600, vib: [5, 0.014], bend: 0.95, send: true },
    harpsichord: { string: [1.8, 0.12, 0.15], vol: 0.3, send: true },
    marimba: { parts: [[1, 1], [4, 0.1]], vol: 0.34, pluck: 0.9, cut: 2400, send: true },
    bell: { parts: [[1, 1], [2, 0.2], [2.76, 0.1]], vol: 0.26, pluck: 2.2, cut: 2200, send: true }
  };

  /* ---- what drink does to the band ----
     The drink in you this hand changes how they play, by its strength: [key up or down in semitones, speed, extra swing, lead instrument, sing-along].
     How drunk you are changes how well they play, sober to hammered: [speed, pitch drift in semitones, late by up to s, wrong notes 0-1]. */
  var TIPPLE = [[0, 1, 0, null, 0], [2, 1.14, 0.07, null, 1], [-3, 0.88, 0.12, null, 0], [-5, 0.74, 0.16, null, 1], [5, 1, 0, 'theremin', 1]];
  var BAND = [[1, 0, 0, 0], [1.05, 0.12, 0.008, 0], [0.94, 0.35, 0.025, 0.06], [0.84, 0.7, 0.05, 0.14], [0.7, 1.2, 0.08, 0.25]];
  var tipple = 0, sipAt = -99, SWOON = 3.5;
  /* tier 0 = nothing (or water) in you this hand. Each new drink makes the whole tune sag and climb back, like a record under a thumb. */
  Au.setDrink = function (tier) { tier = TIPPLE[tier] ? tier : 0; if (tier !== tipple && tier && ctx) sipAt = ctx.currentTime; tipple = tier; };
  function pitchAt(t) {
    var age = (t - sipAt) / SWOON;
    return Math.pow(2, (TIPPLE[tipple][0] + Math.sin(t * 1.7) * BAND[earLevel][1] - (age > 0 && age < 1 ? 7 * Math.sin(age * Math.PI) : 0)) / 12);
  }

  var songGain = 1;
  function deg2f(d, base, sc) { var o = Math.floor(d / 7); return base * Math.pow(2, (sc[d - o * 7] + 12 * o) / 12); }

  /* A plucked string, worked out the way a real one moves: a burst of noise runs round a loop as long as the note and loses its edge on every lap.
     s = [seconds to die away, softness of the string 0-0.5, softness of the finger 0-1]. Kept, because a tune uses few notes. */
  var strings = {};
  function string(f, s) {
    var sr = ctx.sampleRate, key = [Math.round(f * 10), s, sr].join(), n, d, i, P, N, fr, g, a, b, c, low = 0, peak = 0, ex;
    if (strings[key]) return strings[key];
    n = Math.floor(sr * Math.min(3.2, s[0] * 1.1)); d = new Float32Array(n); P = sr / f - s[1]; N = Math.floor(P); fr = P - N;
    g = Math.pow(0.001, 1 / (f * s[0])); a = (1 - fr) * (1 - s[1]) * g; b = (fr * (1 - s[1]) + (1 - fr) * s[1]) * g; c = fr * s[1] * g;
    ex = new Float32Array(N); for (i = 0; i < N; i++) { low += (Math.random() * 2 - 1 - low) * (1 - s[2]); ex[i] = low; }
    for (i = 0; i < n; i++) {
      d[i] = (i < N ? ex[i] - ex[(i + N - Math.floor(N * 0.22)) % N] : 0) + (i > N + 1 ? a * d[i - N] + b * d[i - N - 1] + c * d[i - N - 2] : 0);
      peak = Math.max(peak, Math.abs(d[i]));
    }
    var buf = ctx.createBuffer(1, n, sr), o = buf.getChannelData(0); for (i = 0; i < n; i++) o[i] = d[i] / peak * Math.min(1, i / 40, (n - i) / 2000);
    return (strings[key] = buf);
  }
  function plucked(f, t, o, vol) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), body = ctx.createBiquadFilter(), wood = ctx.createBiquadFilter(), at = pitchAt(t);
    s.buffer = string(f, o.string); s.playbackRate.setValueAtTime(at * (o.bend || 1), t); if (o.bend) s.playbackRate.exponentialRampToValueAtTime(at, t + (o.bendT || 0.06));
    if (o.vib) { var l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib[0]; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(at * o.vib[1], t + 0.5); l.connect(lg); lg.connect(s.playbackRate); l.start(t); l.stop(t + 3.3); }
    body.type = wood.type = 'peaking'; body.frequency.value = 190; body.gain.value = 5; wood.frequency.value = 420; wood.gain.value = 3;       // the box of the instrument
    g.gain.value = vol * songGain * (0.85 + Math.random() * 0.3);
    s.connect(body); body.connect(wood); wood.connect(g); g.connect(musicGain); if (o.send) g.connect(hall);
    s.start(t);
  }

  /* One note on the music bus: a string if the instrument has one, or else a synth. o: wave|parts, vol, a(ttack), pluck (fixed decay), cut, vib [rate, depth], bend, bendT, send */
  function voice(f, t, dur, o, vol) {
    t += Math.random() * 0.012;                                   // hands are never exactly together
    if (o.string) { plucked(f, t, o, vol === undefined ? o.vol : vol); return; }
    f *= pitchAt(t);
    var len = o.pluck || dur, a = o.a || 0.008, v = (vol === undefined ? o.vol : vol) * songGain;
    var g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = o.cut || 4000;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    if (!o.pluck && len * 0.7 > a) g.gain.setValueAtTime(v, t + len * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    lp.connect(g); g.connect(musicGain);
    if (o.send) g.connect(hall);
    (o.parts || [[1, 1]]).forEach(function (p) {
      var osc = ctx.createOscillator(), pg = ctx.createGain(), pf = f * p[0];
      osc.type = p[2] || o.wave || 'sine';
      osc.frequency.setValueAtTime(pf * (o.bend || 1), t);
      if (o.bend) osc.frequency.exponentialRampToValueAtTime(pf, t + (o.bendT || 0.06));
      if (o.vib) {
        var lfo = ctx.createOscillator(), lg = ctx.createGain();
        lfo.frequency.value = o.vib[0];
        lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(pf * o.vib[1], t + 0.25);
        lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(t + len + 0.05);
      }
      pg.gain.value = p[1];
      osc.connect(pg); pg.connect(lp);
      osc.start(t); osc.stop(t + len + 0.05);
    });
  }

  var BASS = { string: [1.6, 0.5, 0.88], vol: 0.6 }, NYLON = { string: [1.7, 0.48, 0.7], vol: 0.2, send: true };
  function triad(root, base, sc) { return [0, 2, 4].map(function (i) { return deg2f(root + i, base, sc); }); }
  /* The backing band: bass and chords. pos = eighth note in the bar (0-7). */
  function strum(st, c, t, vol) { triad(c, st.key / 2, st.scale).forEach(function (f, i) { voice(f, t + i * 0.022, 0, NYLON, vol); }); }
  function pad(st, c, t, dur, vol) { triad(c, st.key / 2, st.scale).forEach(function (f) { voice(f, t, dur, { parts: [[1, 1, 'triangle'], [1.004, 0.8, 'triangle'], [0.997, 0.8, 'triangle']], vol: vol, a: 0.9, cut: 520, send: true }); }); }
  var COMP = {
    boomchick: function (st, c, pos, t) { // country guitar: thumb on 1 and 3, a brushed chord on 2 and 4
      if (pos === 0 || pos === 4) voice(deg2f(c + (pos ? 4 : 0), st.key / 4, st.scale), t, 0, BASS);
      if (pos === 2 || pos === 6) strum(st, c, t, 0.13);
    },
    drone: function (st, c, pos, t) { // low strings, root and fifth
      if (pos === 0 || pos === 3 || pos === 6) voice(deg2f(c + (pos === 3 ? 4 : 0), st.key / 4, st.scale), t, 0, BASS, pos ? 0.3 : 0.6);
      if (pos === 4) strum(st, c, t, 0.12);
    },
    arp: function (st, c, pos, t) { // rippling broken chords
      if (pos === 0) voice(deg2f(c, st.key / 4, st.scale), t, 0, BASS);
      voice(deg2f(c + [0, 2, 4, 7, 4, 2, 4, 2][pos], st.key / 2, st.scale), t, 0, NYLON);
    },
    lab: function (st, c, pos, t, beat, bar) { // machines at night: a pulsing synth bass, a cold chord, and now and then a radar
      voice(deg2f(c + [0, 0, 7, 0, 4, 0, 7, 4][pos], st.key / 4, st.scale), t, 0, { wave: 'sawtooth', vol: pos % 4 ? 0.13 : 0.2, pluck: 0.3, cut: 480 });
      if (pos === 0) pad(st, c, t, beat * 9, 0.045);
      if (pos === 6 && bar % 2) [0, 1, 2].forEach(function (i) { voice(deg2f(14 + c, st.key, st.scale), t + i * 0.24, 0, { wave: 'sine', vol: 0.07 / (i * 1.6 + 1), pluck: 0.3, send: true }); });
    },
    lute: function (st, c, pos, t) { // a lute by the fire
      if (pos === 0 || pos === 4) voice(deg2f(c + (pos ? 4 : 0), st.key / 4, st.scale), t, 0, BASS);
      if (pos % 4) voice(deg2f(c + [0, 2, 4, 2][pos % 4], st.key / 2, st.scale), t, 0, NYLON);
    },
    choir: function (st, c, pos, t, beat) { // a low choir of the dead
      if (pos === 0) { pad(st, c, t, beat * 9, 0.07); voice(deg2f(c, st.key / 4, st.scale), t, 0, BASS); }
    },
    harp: function (st, c, pos, t) { // a lyre running up and down the chord
      if (pos === 0) voice(deg2f(c, st.key / 4, st.scale), t, 0, BASS);
      voice(deg2f(c + [0, 2, 4, 7, 9, 7, 4, 2][pos], st.key / 2, st.scale), t, 0, NYLON);
    }
  };
  var MG = function () { return musicGain; };
  var DRUMS = {
    none: function () {},
    train: function (st, c, pos, t) { // kick, brush snare on the backbeat, hi-hat on the off-beats
      if (pos % 4 === 0) voice(45, t, 0, { wave: 'sine', vol: 0.28, pluck: 0.18, bend: 2, bendT: 0.08 });
      if (pos === 2 || pos === 6) noise(t, 0.16, 1700, 0.7, 0.09, 'bandpass', MG());
      if (pos % 2) noise(t, 0.03, 7000, 1, 0.02, 'highpass', MG());
    },
    log: function (st, c, pos, t) { // hollow log drums and a seed shaker
      if (pos === 0 || pos === 3 || pos === 6) voice(pos ? 147 : 196, t, 0, { wave: 'triangle', vol: 0.3, pluck: 0.18, bend: 1.3 });
      if (pos === 4) voice(98, t, 0, { wave: 'sine', vol: 0.4, pluck: 0.25, bend: 1.5 });
      noise(t, 0.04, 6000, 1, pos % 2 ? 0.03 : 0.05, 'highpass', MG());
    },
    machine: function (st, c, pos, t) { // a soft drum computer
      if (pos === 0 || pos === 4 || pos === 7) voice(48, t, 0, { wave: 'sine', vol: pos === 7 ? 0.14 : 0.3, pluck: 0.16, bend: 2.4, bendT: 0.05 });
      if (pos === 2 || pos === 6) noise(t, 0.09, 2400, 1.2, 0.06, 'bandpass', MG());
      noise(t, 0.02, 9000, 2, pos % 2 ? 0.022 : 0.01, 'highpass', MG());
    },
    shaker: function (st, c, pos, t) { noise(t, 0.07, 4200, 0.8, pos % 2 ? 0.012 : 0.022, 'bandpass', MG()); },
    toms: function (st, c, pos, t, beat, bar) { // slow, heavy drums
      if (pos === 0 || pos === 5) voice(65, t, 0, { wave: 'sine', vol: 0.45, pluck: 0.45, bend: 1.8, bendT: 0.1 });
      if (pos === 0 && bar % 2 === 0) noise(t, 1.0, 200, 0.5, 0.15, 'lowpass', MG());
    },
    timpani: function (st, c, pos, t, beat, bar) { // timpani on each new chord, a cymbal swell in the last bar
      if (pos === 0) voice(deg2f(c, st.key / 4, st.scale), t, 0, { wave: 'triangle', vol: 0.3, pluck: 0.9, bend: 1.1 });
      if (bar === 7 && pos === 4) noise(t, 1.2, 6000, 0.5, 0.06, 'highpass', MG());
    }
  };

  function scheduleUntil(until) {
    var st = STYLES[musicKey], sip = TIPPLE[tipple], band = BAND[earLevel], beat = 60 / st.bpm / 2 / (sip[1] * band[0]), swing = Math.min(0.3, st.swing + sip[2]), n = SONG.mel.length, half = n / 2, own = OWN[musicKey],
      lead = LEADS[sip[3] ? (st.lead === sip[3] ? 'bell' : sip[3]) : st.lead];
    if (sip[3]) lead = Object.assign({}, lead, { vol: lead.vol * 0.7 / st.gain });          // a guest player, at the same loudness in every world
    songGain = st.gain;
    while (nextTime < until) {
      var part = FORM[Math.floor(step / n) % FORM.length]; if (part === 'theme' && musicKey === 'area51') part = 'own';                 // nobody sings the old song down there
      var at = step % n, s = part === 'own' ? at % half : at, pos = at % 8, bar = at >> 3, t = nextTime, tune = part === 'own' ? own : part === 'bridge' ? BRIDGE : SONG, c = tune.chords[s >> 3];
      COMP[st.comp](st, c, pos, t, beat, bar);
      if (part !== 'band' || bar > 3) DRUMS[st.drums](st, c, pos, t, beat, bar);
      var d = part === 'band' ? null : part === 'solo' ? solo(pos, c) : tune.mel[s];
      if (d !== null) {
        var len = 1;
        while (len < 6 && (part === 'solo' ? len < 2 : s + len < tune.mel.length && tune.mel[s + len] === null)) len++;
        if (Math.random() < band[3]) d += Math.random() < 0.5 ? 1 : -1;
        t += Math.random() * band[2];
        voice(deg2f(d, st.key, st.scale), t, len * beat * 0.95, lead);
        if (lead.breath) noise(t, 0.08, 3000, 0.6, 0.05, 'bandpass', musicGain);
        if (sip[4] || Math.floor(step / n) % FORM.length > 7) voice(deg2f(d + 2, st.key, st.scale), t, len * beat * 0.95, lead, lead.vol * 0.3);
      }
      nextTime += beat * (1 + (pos % 2 ? -swing : swing));
      step++;
    }
  }
  function schedule() { if (ctx && musicKey) scheduleUntil(ctx.currentTime + 0.25); }
  function startMusic() {
    if (!ctx || musicTimer) return;
    nextTime = ctx.currentTime + 0.1;
    musicTimer = setInterval(schedule, 90);
  }
  Au.music = function (key) {
    var k = STYLES[key] ? key : null;
    if (k !== musicKey) step = FORM.indexOf('own') * SONG.mel.length; // a new world opens with the tune that only it has
    musicKey = k;
    if (!musicKey) { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } return; }
    if (ctx && ctx.state === 'running') startMusic();
  };
  /* Render `seconds` of a world's tune offline (for checking levels and for the gallery). Resolves to an AudioBuffer. */
  Au.renderSong = function (key, seconds, tier, level) {
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC || !STYLES[key]) return Promise.reject(new Error('cannot render ' + key));
    var keep = [ctx, master, sfxGain, musicGain, hall, noiseBuf, musicKey, step, nextTime, enabled, musicOn, tipple, sipAt, earLevel];
    var off = ctx = new OAC(2, Math.ceil(44100 * seconds), 44100);
    enabled = true; musicOn = true; tipple = tier || 0; sipAt = -99; earLevel = level || 0;
    try { graph(); musicKey = key; step = 0; nextTime = 0.05; scheduleUntil(seconds); }
    finally {
      ctx = keep[0]; master = keep[1]; sfxGain = keep[2]; musicGain = keep[3]; hall = keep[4]; noiseBuf = keep[5];
      musicKey = keep[6]; step = keep[7]; nextTime = keep[8]; enabled = keep[9]; musicOn = keep[10]; tipple = keep[11]; sipAt = keep[12]; earLevel = keep[13];
    }
    return off.startRendering();
  };

  /* ---------------- background noise: every bar has its own ----------------
     A mix is 'bed bed | event event ...'. Beds run all the time; events come at random, about every `gap` seconds.
     Everything is heard from across the room, through its echoes. 'crowd' and 'hush' say how full the bar is. */
  var ambGain = null, ambOn = true, ambMix = '', ambWorld = 0, ambTimer = null, ambBed = null, ambNext = {}, ambLoop = null, ambDrift = null, ambRoom = null, AMB_LEVEL = 0.85;
  /* Bed layers: filtered noise [filter, frequency, Q, volume, swell speed, swell depth 0-1] or a hum ['hum', frequency, wave, volume]. */
  var BEDS = {
    wind: [['bandpass', 420, 1.6, 0.2, 0.11, 0.8], ['bandpass', 900, 3, 0.07, 0.19, 0.9]],
    blizzard: [['bandpass', 600, 1.3, 0.2, 0.17, 0.6], ['bandpass', 1500, 3.5, 0.08, 0.23, 0.9]],
    water: [['lowpass', 500, 0.7, 0.24, 0.21, 0.7], ['bandpass', 1300, 0.9, 0.05, 0.27, 0.85]],
    rain: [['highpass', 3200, 0.5, 0.05, 0.13, 0.25], ['bandpass', 1100, 0.6, 0.05, 0.09, 0.3]],
    fire: [['lowpass', 240, 0.8, 0.3, 0.7, 0.4], ['bandpass', 2400, 0.8, 0.018, 1.3, 0.8]],
    deep: [['lowpass', 150, 1, 0.5, 0.09, 0.5], ['bandpass', 320, 2, 0.07, 0.14, 0.8]],
    cave: [['lowpass', 190, 1, 0.34, 0.07, 0.5], ['bandpass', 520, 5, 0.05, 0.1, 0.8]],
    machine: [['hum', 60, 'sawtooth', 0.02], ['hum', 120, 'sine', 0.05], ['bandpass', 900, 0.7, 0.03, 0.3, 0.2]],
    saucer: [['hum', 92, 'sine', 0.07], ['hum', 93.4, 'sine', 0.07], ['hum', 277, 'triangle', 0.012]],
    air: [['highpass', 2600, 0.5, 0.016, 0.08, 0.6], ['bandpass', 700, 1, 0.04, 0.12, 0.7]]
  };
  var FULL = { crowd: 1, hush: 0.4 };
  /* A sound that slides through several notes with a soft start and end. */
  function swell(notes, t, dur, wave, vol, cut) {
    var osc = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    osc.type = wave; f.type = 'lowpass'; f.frequency.value = cut || 2000;
    notes.forEach(function (n, i) { if (i) osc.frequency.linearRampToValueAtTime(n, t + dur * i / (notes.length - 1)); else osc.frequency.setValueAtTime(n, t); });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.linearRampToValueAtTime(0, t + dur);
    osc.connect(f); f.connect(g); g.connect(ambRoom);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function hush(t, dur, freq, q, vol, type) { // the same, for noise
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ambLoop; s.loop = true; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f); f.connect(g); g.connect(ambRoom);
    s.start(t, Math.random() * 4); s.stop(t + dur + 0.05);
  }
  function ping(f, t, dur, wave, vol, to) { tone(f, t, dur, wave, vol, ambRoom, to); }
  function tick(t, dur, f, q, vol, type) { noise(t, dur, f, q, vol, type, ambRoom); }
  function r(a, b) { return a + Math.random() * (b - a); }
  function times(n, fn) { for (var i = 0; i < n; i++) fn(i); }
  function pluck(notes, t, gap, wave, vol) { notes.forEach(function (n, i) { ping(n, t + i * gap, 0.6, wave, vol); }); }
  var EVENTS = {
    clink: [8, function (t) { var f = r(1500, 2300), v = r(0.012, 0.035); times(Math.random() < 0.4 ? 2 : 1, function (i) { [1, 2.32, 4.25].forEach(function (m, k) { ping(f * m * (1 + i * 0.06), t + i * 0.11, 0.22 / (k + 1), 'sine', v / (k + 1)); }); tick(t + i * 0.11, 0.012, 5200, 1, v * 2); }); }],
    creak: [9, function (t) { swell([r(150, 190), 240, 170, 210], t, r(0.5, 0.9), 'sawtooth', 0.035, 700); }],
    horse: [16, function (t) { times(8, function (i) { tick(t + i * 0.19 + (i % 2) * 0.05, 0.05, 900, 3, 0.16); }); }],
    coyote: [26, function (t) { swell([420, 760, 800, 700, 430], t, 2.2, 'triangle', 0.03, 1200); }],
    wolf: [17, function (t) { swell([260, 470, 510, 500, 330], t, 3.2, 'triangle', 0.05, 1000); if (Math.random() < 0.5) swell([310, 560, 590, 420], t + 1.4, 2.6, 'triangle', 0.025, 900); }],
    boat: [24, function (t) { [220, 277, 330].forEach(function (f) { swell([f * 0.96, f, f, f * 0.95], t, 2.4, 'square', 0.016, 700); }); }],
    foghorn: [22, function (t) { swell([92, 88, 86], t, 2.8, 'sawtooth', 0.09, 320); }],
    frog: [6, function (t) { times(3, function (i) { swell([110, 145, 100], t + i * 0.26, 0.16, 'square', 0.03, 600); }); }],
    cricket: [3, function (t) { times(6, function (i) { ping(4300, t + i * 0.055, 0.03, 'sine', 0.018); }); }],
    bird: [5, function (t) { var f = r(1900, 3200); times(2 + Math.floor(r(0, 3)), function (i) { ping(f, t + i * 0.17, 0.12, 'sine', 0.03, f * r(1.15, 1.5)); }); }],
    owl: [14, function (t) { swell([370, 350], t, 0.3, 'sine', 0.07); swell([350, 340, 320], t + 0.5, 0.75, 'sine', 0.07); }],
    bats: [9, function (t) { times(6, function (i) { ping(r(5200, 6800), t + i * 0.05 + r(0, 0.03), 0.03, 'sine', 0.018); tick(t + i * 0.08, 0.04, 1300, 1, 0.05); }); }],
    gull: [11, function (t) { times(3, function (i) { swell([1150, 1500, 950], t + i * 0.33, 0.28, 'triangle', 0.028, 2600); }); }],
    drip: [4, function (t) { ping(r(900, 1500), t, 0.12, 'sine', 0.07, r(1700, 2300)); }],
    bubble: [3, function (t) { times(3 + Math.floor(r(0, 5)), function (i) { ping(r(260, 520), t + i * r(0.06, 0.1), 0.09, 'sine', 0.06, r(600, 1000)); }); }],
    whale: [17, function (t) { swell([130, 210, 180, 320, 240], t, 4.2, 'sine', 0.12, 900); }],
    chain: [12, function (t) { times(7, function (i) { tick(t + i * 0.09 + r(0, 0.03), 0.06, r(2600, 4600), 6, 0.12); }); }],
    moan: [11, function (t) { var f = r(110, 170); swell([f, f * 1.14, f * 0.86], t, 3.2, 'sawtooth', 0.055, 480); }],
    whisper: [8, function (t) { times(4, function (i) { hush(t + i * 0.24, 0.26, r(1900, 3600), 3, 0.07); }); }],
    sigh: [15, function (t) { hush(t, 2.4, 800, 2.5, 0.12); }],
    ghost: [14, function (t) { swell([520, 610, 560, 640, 480], t, 3.6, 'sine', 0.035); swell([524, 616, 552, 647, 470], t, 3.6, 'sine', 0.03); }],
    thunder: [18, function (t) { hush(t, r(2.4, 4), 130, 0.7, 0.8, 'lowpass'); tick(t, 0.5, 300, 0.6, 0.18, 'lowpass'); }],
    crackle: [1.6, function (t) { times(1 + Math.floor(r(0, 4)), function () { tick(t + r(0, 0.4), 0.02, r(1800, 5200), 2, r(0.05, 0.2)); }); }],
    bell: [21, function (t) { [196, 392, 523, 784].forEach(function (f, i) { ping(f * 1.003, t, 3.4 - i * 0.6, 'sine', 0.07 / (i + 1)); }); }],
    ship: [15, function (t) { times(2, function (i) { [880, 1320, 2217].forEach(function (f) { ping(f, t + i * 0.32, 1.0, 'sine', 0.025); }); }); }],
    clock: [2, function (t) { tick(t, 0.02, 2600, 5, 0.12); tick(t + 1, 0.02, 2000, 5, 0.12); }],
    roulette: [10, function (t) { for (var i = 0, at = 0; i < 16; i++) { tick(t + at, 0.02, 3200, 5, 0.1); at += 0.05 + i * i * 0.0011; } }],
    siren: [28, function (t) { swell([480, 860, 480, 860, 480], t, 5, 'triangle', 0.018, 1200); }],
    truck: [13, function (t) { hush(t, 4.5, 170, 0.8, 0.5, 'lowpass'); hush(t + 0.8, 3, 700, 0.8, 0.05); }],
    march: [15, function (t) { times(8, function (i) { tick(t + i * 0.42, 0.09, 260, 1.4, 0.24); }); }],
    steam: [10, function (t) { hush(t, 1.6, 4600, 0.7, 0.09, 'highpass'); }],
    ice: [8, function (t) { ping(r(1700, 3300), t, 0.7, 'triangle', 0.03, 700); tick(t, 0.07, 3600, 3, 0.1); }],
    clang: [11, function (t) { [310, 487, 733, 1190].forEach(function (f) { ping(f, t, 0.9, 'triangle', 0.03); }); tick(t, 0.05, 2500, 1, 0.14); }],
    drums: [9, function (t) { [0, 0.3, 0.45, 0.9, 1.2, 1.35].forEach(function (d, i) { ping(i % 3 ? 130 : 88, t + d, 0.28, 'sine', 0.13, 60); }); }],
    warhorn: [23, function (t) { [110, 165].forEach(function (f) { swell([f * 0.9, f, f, f * 0.96], t, 2.6, 'sawtooth', 0.045, 640); }); }],
    rattle: [7, function (t) { times(9, function (i) { tick(t + i * 0.05, 0.03, 6000, 1.5, 0.06, 'highpass'); }); }],
    conch: [24, function (t) { swell([170, 233, 235, 233, 210], t, 3, 'triangle', 0.08, 700); }],
    pages: [7, function (t) { hush(t, 0.35, 3400, 0.8, 0.09); hush(t + 0.3, 0.2, 2600, 0.8, 0.05); }],
    organ: [19, function (t) { [147, 175, 220].forEach(function (f) { swell([f, f, f * 0.99], t, 3.6, 'square', 0.016, 800); }); }],
    choir: [16, function (t) { [262, 330, 392].forEach(function (f) { swell([f, f * 1.004, f], t, 4.4, 'triangle', 0.03, 900); }); }],
    growl: [10, function (t) { swell([72, 95, 60, 80], t, 1.7, 'sawtooth', 0.16, 330); hush(t, 1.5, 260, 1, 0.16); }],
    shovel: [8, function (t) { hush(t, 0.45, 2200, 0.8, 0.12); tick(t + 0.75, 0.16, 300, 1, 0.24, 'lowpass'); }],
    oar: [5, function (t) { hush(t, 1.2, 620, 0.8, 0.22); swell([180, 145], t + 0.2, 0.4, 'sawtooth', 0.02, 500); }]
  };
  /* The customers: sixteen people talking at once, too far away to follow. Nobody says real words. Each is a throat and some breath
     through a mouth that moves between vowels. One row per world: [voices in Hz, seconds per syllable, highest pitch let through]. */
  var FOLK = [
    [[92, 178, 104, 118, 200, 86, 135], 0.18, 1900],                 // ranch hands
    [[125, 205, 110, 145, 220, 132, 100], 0.16, 2100],               // a market crowd
    [[112, 190, 128, 160, 98, 210, 140], 0.15, 2000],                // agents off duty
    [[84, 165, 92, 98, 195, 88, 110], 0.21, 1600],                   // old blood, slow talk
    [[130, 215, 118, 160, 225, 128, 190], 0.19, 1000],               // heard through water
    [[84, 128, 90, 98, 150, 80, 105], 0.26, 1000],                   // the dead are in no hurry
    [[96, 205, 112, 138, 225, 104, 180], 0.19, 2500]                 // gods, clear as bells
  ];
  var VOWELS = [[730, 1090, 2440], [530, 1840, 2480], [390, 1990, 2550], [570, 840, 2410], [440, 1020, 2240], [640, 1190, 2390], [500, 1500, 2500]];
  function person(folk, who, until, out) {
    var f0 = folk[0][who % 7] * r(0.92, 1.1), near = r(0.35, 1), t = r(0, 4), n, i, at, syl, v, k, laugh, loud, up;
    var o = ctx.createOscillator(), soft = ctx.createBiquadFilter(), air = ctx.createBufferSource(), breath = ctx.createGain(), throat = ctx.createGain(), far = ctx.createBiquadFilter(), shake = ctx.createBufferSource(), depth = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = f0; soft.type = far.type = 'lowpass'; soft.frequency.value = 900; soft.Q.value = 0.3; far.frequency.value = folk[2] * (0.45 + near * 0.5);
    shake.buffer = ambDrift; shake.loop = true; shake.playbackRate.value = 6; depth.gain.value = f0 * 0.09; shake.connect(depth); depth.connect(o.frequency);        // no voice holds a perfectly steady note
    air.buffer = ambLoop; air.loop = true; breath.gain.value = 0.22; air.connect(breath); o.connect(soft);
    throat.gain.value = 0;
    var mouth = [[5, 1.4], [8, 0.7], [9, 0.3]].map(function (m) { var f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = m[0]; g.gain.value = m[1]; soft.connect(f); breath.connect(f); f.connect(g); g.connect(throat); return f; });
    throat.connect(far); far.connect(out);
    while (t < until) {
      laugh = Math.random() < 0.07; n = laugh ? 4 + Math.floor(r(0, 5)) : 3 + Math.floor(r(0, 12)); syl = laugh ? 0.17 : folk[1] * r(0.85, 1.2); loud = near * r(0.5, 1); up = r(0.96, 1.12);
      for (i = 0, at = t; i < n; i++) {
        k = i / n; v = VOWELS[laugh ? 0 : Math.floor(r(0, VOWELS.length))];
        mouth.forEach(function (m, q) { m.frequency.setTargetAtTime(v[q] * (f0 > 160 ? 1.12 : 1), at, 0.045); });
        o.frequency.setTargetAtTime(f0 * up * (laugh ? 1.45 - 0.4 * k : 1.08 - 0.16 * k + r(-0.03, 0.04)), at, 0.07);
        throat.gain.setTargetAtTime(loud * r(0.5, 1) * (laugh ? 1.2 : 1), at, laugh ? 0.015 : 0.03); throat.gain.setTargetAtTime(loud * (laugh ? 0.02 : r(0.05, 0.4)), at + syl * 0.6, 0.035);
        at += syl * (laugh ? 1 : r(0.7, 1.4));
      }
      throat.gain.setTargetAtTime(0, at, 0.06);
      t = at + (Math.random() < 0.3 ? r(3, 8) : r(0.5, 2.5));
    }
    o.start(); air.start(0, Math.random() * 4); shake.start(0, Math.random() * 30);
  }
  /* A crowd is worked out once per world as two recordings of different length, left and right. Together they repeat after half an hour. */
  var crowds = {}, CROWD = [53, 37];
  function crowdOf(world) {
    if (crowds.world === world) return crowds.ready;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, TAIL = 5;
    crowds = { world: world };
    return (crowds.ready = Promise.all(CROWD.map(function (len, side) {
      var off = new OAC(1, 22050 * (len + TAIL), 22050);
      borrow(off, function () { for (var i = 0; i < 8; i++) person(folkFor(world), i * 2 + side, len - 2, master); });
      return off.startRendering().then(function (b) {                       // the end runs over into the beginning, so there is no seam
        var d = b.getChannelData(0), n = 22050 * len, out = off.createBuffer(1, n, 22050), o = out.getChannelData(0), i, sum = 0;
        for (i = 0; i < n; i++) { o[i] = d[i] + (i < d.length - n ? d[n + i] : 0); sum += o[i] * o[i]; }
        for (sum = 0.09 / Math.sqrt(sum / n), i = 0; i < n; i++) o[i] *= sum;
        return out;
      });
    })));
  }
  EVENTS.pour = [16, function (t) { times(5, function (i) { hush(t + i * 0.25, 0.5, 700 + i * 170, 2.5, 0.09); }); }];                    // the glass fills, the pitch climbs
  EVENTS.mug = [7, function (t) { var v = r(0.12, 0.35); tick(t, 0.09, r(180, 280), 1, v, 'lowpass'); tick(t, 0.03, 1100, 1.5, v * 0.2); }];   // down on the bar
  EVENTS.chair = [15, function (t) { times(5 + Math.floor(r(0, 5)), function (i) { tick(t + i * 0.045 + r(0, 0.015), 0.05, r(330, 520), 3, r(0.06, 0.16)); }); }];
  EVENTS.steps = [13, function (t) { var g = r(0.48, 0.62), v = r(0.08, 0.2); times(4 + Math.floor(r(0, 5)), function (i) { tick(t + i * g + r(0, 0.03), 0.07, i % 2 ? 150 : 175, 1, v * r(0.7, 1), 'lowpass'); tick(t + i * g + 0.02, 0.02, 900, 1, v * 0.12); }); }];
  var AT_THE_BAR = 'mug clink pour chair steps';
  /* One line per bar, in the order of data.js. */
  var AMBIENCE = [
    ['crowd|clink horse creak', 'water crowd|boat frog clink', 'blizzard fire|crackle wolf creak clink', 'crowd rain|siren clink', 'crowd|drums clink', 'hush|roulette clink', 'crowd|roulette'],
    ['hush fire|cricket crackle clink', 'wind|drums bird rattle', 'water|oar bird frog', 'water hush|bird drip', 'crowd|rattle drums clink', 'wind cave|ghost whisper', 'fire crowd|drums conch crackle rattle'],
    ['wind machine|truck cricket coyote', 'wind|march', 'machine air|clang', 'machine|bubble steam', 'air blizzard|ice steam', 'saucer|', 'saucer cave|whisper steam'],
    ['hush fire|crackle clink creak wolf', 'wind rain|wolf creak horse thunder', 'wind|chain owl bats creak', 'hush|clock creak clink bell', 'fire|whisper clock', 'cave|shovel drip bats moan', 'cave wind|organ thunder bats wolf'],
    ['water wind|gull creak ship clink', 'deep water|bubble whale', 'deep crowd|bubble', 'deep|creak ship bubble moan', 'deep|growl bubble whale', 'deep hush|conch bubble', 'deep|growl whale creak bubble'],
    ['water wind|whisper moan sigh', 'water cave|oar drip moan', 'cave fire|growl chain crackle', 'wind|sigh whisper cricket', 'hush air|ghost clink', 'fire deep|crackle chain moan clang', 'fire cave|bell crackle growl choir'],
    ['air wind|bird clink', 'crowd air|clink drums', 'air water|bird', 'wind fire|warhorn march clang drums', 'air|bird cricket', 'air|pages owl clock', 'wind air|thunder choir']
  ];
  function ambienceFor(world, bar) { return (AMBIENCE[world - 1] || AMBIENCE[0])[bar - 1] || AMBIENCE[world - 1][0]; }

  function folkFor(world) { return FOLK[world - 1] || FOLK[0]; }

  function ambSetup() {
    ambGain = ctx.createGain(); ambGain.gain.value = ambOn ? AMB_LEVEL : 0; ambGain.connect(master);
    var wet = room(1.3, 3200), dry = ctx.createGain(), i, d, low = 0, was = 0, to = 0;
    ambRoom = ctx.createGain(); dry.gain.value = 0.35; ambRoom.connect(dry); dry.connect(ambGain); ambRoom.connect(wet); wet.connect(ambGain);
    ambLoop = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);          // soft noise, like air and not like a radio
    for (d = ambLoop.getChannelData(0), i = 0; i < d.length; i++) { var x = Math.random() * 2 - 1; low += (x - low) * 0.12; d[i] = low * 1.9 + x * 0.22; }
    ambDrift = ctx.createBuffer(1, 40 * 4000, 4000);                              // slow and never regular, -1 to 1: gusts of wind, a voice that is not quite steady
    for (d = ambDrift.getChannelData(0), i = 0; i < d.length; i++) { var k = i % 4000 / 4000; if (!k) { was = to; to = i + 4000 < d.length ? Math.random() * 2 - 1 : 0; } d[i] = was + (to - was) * k * k * (3 - 2 * k); }
  }
  /* Build sound in another audio context, then put everything back. */
  function borrow(ac, fn) {
    var keep = [ctx, master, sfxGain, musicGain, hall, noiseBuf, enabled, ambGain, ambLoop, ambNext, ambOn, ambRoom, ambDrift];
    ctx = ac; enabled = ambOn = true; ambNext = {};
    try { graph(); ambSetup(); fn(); }
    finally { ctx = keep[0]; master = keep[1]; sfxGain = keep[2]; musicGain = keep[3]; hall = keep[4]; noiseBuf = keep[5]; enabled = keep[6]; ambGain = keep[7]; ambLoop = keep[8]; ambNext = keep[9]; ambOn = keep[10]; ambRoom = keep[11]; ambDrift = keep[12]; }
  }
  function startBed(mix, t, crowd) {
    var out = ctx.createGain(), nodes = [];
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.5, t + 1.8); out.connect(ambGain);
    var wetIn = ctx.createGain(); wetIn.gain.setValueAtTime(0, t); wetIn.gain.linearRampToValueAtTime(0.35, t + 1.8); wetIn.connect(ambRoom);
    var full = 0.55, names = mix.split('|')[0].split(' ').filter(function (n) { if (FULL[n]) full = FULL[n]; return !FULL[n]; });
    crowd.forEach(function (b, side) {
      var s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = side ? 0.45 : -0.45;
      s.buffer = b; s.loop = true; g.gain.value = full * 0.8; s.connect(g); g.connect(p); p.connect(out); g.connect(wetIn);
      run(s, Math.random() * b.duration);
    });
    function run(n, at) { n.start(t, at || 0); nodes.push(n); }
    names.forEach(function (name) {
      BEDS[name].forEach(function (l) {
        var g = ctx.createGain(), o, f, lfo, depth;
        g.connect(out);
        if (l[0] === 'hum') { o = ctx.createOscillator(); o.type = l[2]; o.frequency.value = l[1]; g.gain.value = l[3]; o.connect(g); o.start(t); nodes.push(o); return; }
        o = ctx.createBufferSource(); o.buffer = ambLoop; o.loop = true;
        f = ctx.createBiquadFilter(); f.type = l[0]; f.frequency.value = l[1]; f.Q.value = l[2];
        g.gain.value = l[3] * (1 - l[5] / 2);
        lfo = ctx.createBufferSource(); lfo.buffer = ambDrift; lfo.loop = true; lfo.playbackRate.value = l[4] * 2; depth = ctx.createGain(); depth.gain.value = l[3] * l[5] / 2;
        lfo.connect(depth); depth.connect(g.gain); run(lfo, Math.random() * 30);
        o.connect(f); f.connect(g); run(o, Math.random() * 4);
      });
    });
    return { mix: mix, out: out, wet: wetIn, nodes: nodes };
  }
  /* The people come first; the sounds of the place itself are now and then. */
  function ambEvents(mix, from, until) {
    var bar = AT_THE_BAR.split(' ');
    bar.concat(mix.split('|')[1].split(' ').filter(function (n) { return n && bar.indexOf(n) < 0; })).forEach(function (name, i) {
      var ev = EVENTS[name], gap = ev[0] * (i < bar.length ? 1 : 2.4);
      if (ambNext[name] === undefined) ambNext[name] = from + r(0.2, 1) * gap;
      while (ambNext[name] < until) { ev[1](Math.max(ambNext[name], from)); ambNext[name] += gap * r(0.6, 1.5); }
    });
  }
  function ambRun() {
    if (!ctx || ctx.state !== 'running') return;
    if (!ambGain) ambSetup();
    var t = ctx.currentTime, old = ambBed, want = ambOn && enabled ? ambMix : '';
    if ((old ? old.mix : '') !== want) {
      if (old) { [old.out, old.wet].forEach(function (g) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.4); }); old.nodes.forEach(function (n) { n.stop(t + 2.5); }); }
      ambBed = null; ambNext = {};
      if (want) {
        var w = ambWorld;
        if (crowds.world === w && crowds.now) ambBed = startBed(want, t + 0.05, crowds.now);
        else crowdOf(w).then(function (c) { if (crowds.world === w) crowds.now = c; }, function () { if (crowds.world === w) crowds.now = []; });    // ready in a moment; the next round picks it up
      }
    }
    if (ambBed && !document.hidden) {
      for (var k in ambNext) if (ambNext[k] < t - 1) delete ambNext[k];         // back from a hidden tab: no pile-up of missed sounds
      ambEvents(want, t + 0.05, t + 0.6);
    }
  }
  /* Only inside a bar: no world = quiet. */
  Au.ambience = function (world, bar) {
    ambMix = world ? ambienceFor(world, bar) : ''; ambWorld = world;
    if (!ambTimer) ambTimer = setInterval(ambRun, 300);
  };
  Au.setAmbience = function (on) {
    ambOn = !!on;
    if (ambGain) ambGain.gain.setTargetAtTime(ambOn ? AMB_LEVEL : 0, ctx.currentTime, 0.2);
  };
  /* Render a bar's background noise offline (for checking levels). Resolves to an AudioBuffer. */
  Au.renderAmbience = function (world, bar, seconds) {
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, mix = ambienceFor(world, bar);
    return crowdOf(world).then(function (c) {
      var off = new OAC(2, Math.ceil(22050 * seconds), 22050);
      borrow(off, function () { startBed(mix, 0, c); ambEvents(mix, 0.05, seconds); });
      return off.startRendering();
    });
  };
})(window);
