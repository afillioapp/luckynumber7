/* Capacity probe: node tests/capacity.js [runs]
   For every bar the bot reaches, also play a copy of that bar with no target (all hands),
   to learn how many chips a sensible player can make there. Prints percentiles. */
'use strict';
const P = require('../js/poker.js');
const D = require('../js/data.js');
const E = require('../js/engine.js');
const Bot = require('./bot.js');
const RUNS = parseInt(process.argv[2] || '150', 10);
const rng = P.makeRng(4242);
const cap = {}, real = {};
function key(w, b) { return w + '-' + b; }
let finished = 0, attemptsTotal = 0;
for (let i = 0; i < RUNS; i++) {
  const run = E.newRun('campaign', rng.int(1e9));
  const profile = { sevens: {} };
  let attempts = 0;
  while (run.stage !== 'final' && attempts < 300) {
    attempts++;
    const k = key(run.world, run.bar);
    // capacity copy
    const copy = JSON.parse(JSON.stringify(run));
    const sv = JSON.parse(JSON.stringify(profile.sevens));
    const cb = new E.Bar(copy, sv, P.makeRng(rng.int(1e9)));
    cb.info.target = 1e12;
    Bot.playBar(cb, { rng: rng, drinks: 'smart', sevens: 'eager' });
    (cap[k] = cap[k] || []).push(cb.chips);
    const bar = new E.Bar(run, profile.sevens, P.makeRng(rng.int(1e9)));
    Bot.playBar(bar, { rng: rng, drinks: 'smart', sevens: 'eager' });
    const s = real[k] = real[k] || { tries: 0, wins: 0 };
    s.tries++; if (bar.over === 'won') s.wins++;
    bar.finish(profile);
    if (run.stage === 'wish') { E.applyBoon(run, E.wishOptions(run, rng)[0]); E.nextWorld(run); }
    if (run.stage === 'shop') { Bot.shop(run, rng); run.stage = 'map'; }
  }
  if (run.stage === 'final') { finished++; attemptsTotal += attempts; }
}
function pct(arr, p) { const a = arr.slice().sort(function (x, y) { return x - y; }); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; }
console.log('runs=' + RUNS + ' finished=' + finished + ' avg attempts=' + (finished ? (attemptsTotal / finished).toFixed(1) : '-'));
console.log('bar    target  clear%     p20     p35     p50     p80   n');
for (let w = 1; w <= 7; w++) for (let b = 1; b <= 7; b++) {
  const k = key(w, b), c = cap[k];
  if (!c) { console.log(k + ' never reached'); continue; }
  const s = real[k];
  console.log(k.padEnd(6) + String(D.barTarget(w, b)).padStart(7) + (100 * s.wins / s.tries).toFixed(0).padStart(7) + '%' +
    String(pct(c, 0.2)).padStart(8) + String(pct(c, 0.35)).padStart(8) + String(pct(c, 0.5)).padStart(8) + String(pct(c, 0.8)).padStart(8) + String(c.length).padStart(6));
}
