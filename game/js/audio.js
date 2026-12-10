/* My Lucky Card — sound. Everything is synthesized with WebAudio: no audio files. */
(function (root) {
  'use strict';
  var Au = root.MLC.Audio = {};
  var ctx = null, master = null, musicGain = null, sfxGain = null, delay = null, enabled = true;
  var musicKey = null, musicTimer = null, step = 0, nextTime = 0, noiseBuf = null;

  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    graph();
    return true;
  }
  /* The mixer: master <- sfx, master <- music (+ a dark echo send). Built on whatever ctx is current. */
  function graph() {
    master = ctx.createGain(); master.gain.value = enabled ? 1 : 0; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = musicOn ? 0.16 : 0; musicGain.connect(master);
    delay = ctx.createDelay(1.0); delay.delayTime.value = 0.33;
    var fb = ctx.createGain(); fb.gain.value = 0.32;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(musicGain);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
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
  };
  var musicOn = true;
  Au.setMusic = function (on) {
    musicOn = !!on;
    if (musicGain) musicGain.gain.setTargetAtTime(musicOn ? 0.16 : 0, ctx.currentTime, 0.2);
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
    whoosh: function (t) { noise(t, 0.4, 700, 0.6, 0.3); },
    passout: function (t) { tone(700, t, 1.1, 'sine', 0.3, null, 90); },
    bottle: function (t) { [392, 523, 659, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.12, 0.5, 'triangle', 0.24); }); tone(1568, t + 0.6, 0.9, 'sine', 0.12); }
  };
  Au.sfx = function (name, when) {
    if (!enabled || !ctx || ctx.state !== 'running' || !SFX[name]) return;
    try { SFX[name](ctx.currentTime + (when || 0)); } catch (e) { /* audio is never worth a crash */ }
  };

  /* ---- the theme song: one short hook, re-arranged for every world ----
     The melody is written in scale degrees (0 = the key note, 7 = an octave up), so each world's
     scale turns the same tune major, minor, eerie or dreamy. 4 bars of eighth notes: a 2-bar motif,
     then the same motif landing home. Every second time round a harmony joins in. */
  var _ = null;
  var SONG = {
    mel: [
      4, _, 4, 5, 4, _, 2, _,   3, _, 2, _, 1, _, _, _,
      4, _, 4, 5, 4, _, 2, _,   1, _, 2, _, 0, _, _, _
    ],
    chords: [0, 4, 5, 0]
  };
  var MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], HARMONIC = [0, 2, 3, 5, 7, 8, 11],
    LYDIAN = [0, 2, 4, 6, 7, 9, 11], LYD_AUG = [0, 2, 4, 6, 8, 9, 11], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];

  /* key = pitch of degree 0 of the melody, in Hz; gain evens out loudness between worlds (measured with renderSong) */
  var STYLES = {
    west: { gain: 1.4, bpm: 116, swing: 0.17, key: 293.7, scale: MAJOR, lead: 'fiddle', comp: 'boomchick', drums: 'train' },
    aztec: { gain: 0.65, bpm: 96, swing: 0, key: 440, scale: MINOR, lead: 'flute', comp: 'drone', drums: 'log' },
    area51: { gain: 0.62, bpm: 84, swing: 0, key: 392, scale: LYD_AUG, lead: 'theremin', comp: 'arp', drums: 'blip' },
    castle: { gain: 2.6, bpm: 96, swing: 0, key: 293.7, scale: HARMONIC, lead: 'harpsichord', comp: 'organ', drums: 'none' },
    atlantis: { gain: 0.85, bpm: 88, swing: 0.08, key: 349.2, scale: LYDIAN, lead: 'marimba', comp: 'arp', drums: 'bubbles' },
    underworld: { gain: 0.8, bpm: 70, swing: 0, key: 220, scale: PHRYGIAN, lead: 'bell', comp: 'choir', drums: 'toms' },
    olympus: { gain: 1.6, bpm: 100, swing: 0, key: 392, scale: MAJOR, lead: 'brass', comp: 'harp', drums: 'timpani' }
  };
  var LEADS = {
    fiddle: { wave: 'sawtooth', vol: 0.2, a: 0.03, cut: 2600, vib: [5.5, 0.012], bend: 0.96, send: true },
    flute: { parts: [[1, 1], [2, 0.12], [3, 0.05]], vol: 0.34, a: 0.06, cut: 5000, vib: [5, 0.008], breath: true, send: true },
    theremin: { wave: 'sine', vol: 0.3, a: 0.09, cut: 5000, vib: [6.5, 0.03], bend: 0.92, send: true },
    harpsichord: { parts: [[1, 1, 'sawtooth'], [2, 0.35, 'sawtooth']], vol: 0.1, cut: 3800, pluck: 0.6, send: true },
    marimba: { parts: [[1, 1], [4, 0.1]], vol: 0.38, pluck: 0.5, cut: 6000, send: true },
    bell: { parts: [[1, 1], [2.76, 0.28], [5.4, 0.08]], vol: 0.26, pluck: 1.6, cut: 6000, send: true },
    brass: { wave: 'sawtooth', vol: 0.17, a: 0.05, cut: 1700, vib: [5, 0.006], bend: 0.98, send: true }
  };

  var songGain = 1;
  function deg2f(d, base, sc) { var o = Math.floor(d / 7); return base * Math.pow(2, (sc[d - o * 7] + 12 * o) / 12); }

  /* One synth note on the music bus. o: wave|parts, vol, a(ttack), pluck (fixed decay), cut, vib [rate, depth], bend, bendT, send */
  function voice(f, t, dur, o, vol) {
    var len = o.pluck || dur, a = o.a || 0.008, v = (vol === undefined ? o.vol : vol) * songGain;
    var g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = o.cut || 4000;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    if (!o.pluck && len * 0.7 > a) g.gain.setValueAtTime(v, t + len * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    lp.connect(g); g.connect(musicGain);
    if (o.send) g.connect(delay);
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

  var BASS = { wave: 'triangle', vol: 0.42, pluck: 0.4, cut: 900 };
  function triad(root, base, sc) { return [0, 2, 4].map(function (i) { return deg2f(root + i, base, sc); }); }
  /* The backing band: bass and chords. pos = eighth note in the bar (0-7). */
  var COMP = {
    boomchick: function (st, c, pos, t, beat) { // country: bass on 1 and 3, a banjo "chick" on 2 and 4
      if (pos === 0 || pos === 4) voice(deg2f(c + (pos ? 4 : 0), st.key / 4, st.scale), t, 0, BASS);
      if (pos === 2 || pos === 6) triad(c, st.key / 2, st.scale).forEach(function (f) { voice(f, t, 0, { wave: 'sawtooth', vol: 0.05, pluck: 0.13, cut: 2400 }); });
    },
    drone: function (st, c, pos, t, beat) { // a held root and fifth, like a clay-pipe drone
      if (pos !== 0) return;
      [c, c + 4].forEach(function (d) { voice(deg2f(d, st.key / 4, st.scale), t, beat * 8, { wave: 'triangle', vol: 0.16, a: 0.25, cut: 800 }); });
    },
    arp: function (st, c, pos, t, beat) { // rippling broken chords
      if (pos === 0) voice(deg2f(c, st.key / 4, st.scale), t, beat * 8, { wave: 'sine', vol: 0.32, a: 0.05 });
      voice(deg2f(c + [0, 2, 4, 7][pos % 4], st.key / 2, st.scale), t, 0, { wave: 'sine', vol: 0.11, pluck: 0.35, send: true });
    },
    organ: function (st, c, pos, t, beat) { // church organ chord + bass
      if (pos === 0) triad(c, st.key / 2, st.scale).forEach(function (f) { voice(f, t, beat * 8, { wave: 'square', vol: 0.045, a: 0.06, cut: 1100 }); });
      if (pos === 0 || pos === 4) voice(deg2f(c, st.key / 4, st.scale), t, 0, BASS);
    },
    choir: function (st, c, pos, t, beat) { // a low choir of the dead
      if (pos !== 0) return;
      triad(c, st.key / 2, st.scale).forEach(function (f) { voice(f, t, beat * 8, { parts: [[1, 1, 'sawtooth'], [1.006, 1, 'sawtooth']], vol: 0.04, a: 0.4, cut: 700 }); });
      voice(deg2f(c, st.key / 4, st.scale), t, beat * 8, { wave: 'sine', vol: 0.34, a: 0.1 });
    },
    harp: function (st, c, pos, t, beat) { // a lyre running up and down the chord
      if (pos === 0) voice(deg2f(c, st.key / 4, st.scale), t, beat * 4, BASS);
      voice(deg2f(c + [0, 2, 4, 7, 9, 11, 14, 11][pos], st.key / 2, st.scale), t, 0, { wave: 'triangle', vol: 0.09, pluck: 0.5, send: true });
    }
  };
  var MG = function () { return musicGain; };
  var DRUMS = {
    none: function () {},
    train: function (st, c, pos, t) { // kick, brush snare on the backbeat, hi-hat on the off-beats
      if (pos % 4 === 0) voice(45, t, 0, { wave: 'sine', vol: 0.5, pluck: 0.18, bend: 2.4, bendT: 0.08 });
      if (pos === 2 || pos === 6) noise(t, 0.12, 2200, 0.7, 0.22, 'bandpass', MG());
      if (pos % 2) noise(t, 0.03, 8000, 1, 0.06, 'highpass', MG());
    },
    log: function (st, c, pos, t) { // hollow log drums and a seed shaker
      if (pos === 0 || pos === 3 || pos === 6) voice(pos ? 147 : 196, t, 0, { wave: 'triangle', vol: 0.3, pluck: 0.18, bend: 1.3 });
      if (pos === 4) voice(98, t, 0, { wave: 'sine', vol: 0.4, pluck: 0.25, bend: 1.5 });
      noise(t, 0.04, 6000, 1, pos % 2 ? 0.03 : 0.05, 'highpass', MG());
    },
    blip: function (st, c, pos, t) { // radar pings
      if (pos % 4 === 2) voice(1760, t, 0, { wave: 'sine', vol: 0.05, pluck: 0.12, send: true });
    },
    bubbles: function (st, c, pos, t) {
      if (Math.random() < 0.25) voice(500 + Math.random() * 600, t, 0, { wave: 'sine', vol: 0.05, pluck: 0.1, bend: 0.6, bendT: 0.09 });
      if (pos % 2) noise(t, 0.05, 5000, 1, 0.02, 'highpass', MG());
    },
    toms: function (st, c, pos, t, beat, bar) { // slow, heavy drums
      if (pos === 0 || pos === 5) voice(65, t, 0, { wave: 'sine', vol: 0.45, pluck: 0.45, bend: 1.8, bendT: 0.1 });
      if (pos === 0 && bar % 2 === 0) noise(t, 1.0, 200, 0.5, 0.15, 'lowpass', MG());
    },
    timpani: function (st, c, pos, t, beat, bar) { // timpani on each new chord, a cymbal swell in the last bar
      if (pos === 0) voice(deg2f(c, st.key / 8, st.scale), t, 0, { wave: 'triangle', vol: 0.45, pluck: 0.9, bend: 1.1 });
      if (bar === SONG.chords.length - 1 && pos === 4) noise(t, 1.2, 6000, 0.5, 0.06, 'highpass', MG());
    }
  };

  function scheduleUntil(until) {
    var st = STYLES[musicKey], beat = 60 / st.bpm / 2, n = SONG.mel.length, lead = LEADS[st.lead];
    songGain = st.gain;
    while (nextTime < until) {
      var s = step % n, pos = s % 8, bar = s >> 3, t = nextTime, c = SONG.chords[bar];
      COMP[st.comp](st, c, pos, t, beat, bar);
      DRUMS[st.drums](st, c, pos, t, beat, bar);
      var d = SONG.mel[s];
      if (d !== null) {
        var len = 1;
        while (len < 4 && SONG.mel[(s + len) % n] === null) len++;
        voice(deg2f(d, st.key, st.scale), t, len * beat * 0.95, lead);
        if (lead.breath) noise(t, 0.08, 3000, 0.6, 0.05, 'bandpass', musicGain);
        if (Math.floor(step / n) % 2) voice(deg2f(d + 2, st.key, st.scale), t, len * beat * 0.95, lead, lead.vol * 0.45);
      }
      nextTime += beat * (1 + (pos % 2 ? -st.swing : st.swing));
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
    if (k !== musicKey) step = 0; // a new world starts its tune from the top
    musicKey = k;
    if (!musicKey) { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } return; }
    if (ctx && ctx.state === 'running') startMusic();
  };
  /* Render `seconds` of a world's tune offline (for checking levels and for the gallery). Resolves to an AudioBuffer. */
  Au.renderSong = function (key, seconds) {
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC || !STYLES[key]) return Promise.reject(new Error('cannot render ' + key));
    var keep = [ctx, master, sfxGain, musicGain, delay, noiseBuf, musicKey, step, nextTime, enabled, musicOn];
    var off = ctx = new OAC(2, Math.ceil(44100 * seconds), 44100);
    enabled = true; musicOn = true;
    try { graph(); musicKey = key; step = 0; nextTime = 0.05; scheduleUntil(seconds); }
    finally {
      ctx = keep[0]; master = keep[1]; sfxGain = keep[2]; musicGain = keep[3]; delay = keep[4]; noiseBuf = keep[5];
      musicKey = keep[6]; step = keep[7]; nextTime = keep[8]; enabled = keep[9]; musicOn = keep[10];
    }
    return off.startRendering();
  };
})(window);
