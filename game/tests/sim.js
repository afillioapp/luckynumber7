/* Balance simulation: node tests/sim.js [runs] [policy] [hangover 0-7]
   Plays whole campaigns with the bot and prints, per bar, how often it is cleared
   and how the bot's score compares with the target. Used to tune data.js. */
'use strict';
const P = require('../js/poker.js');
const D = require('../js/data.js');
const E = require('../js/engine.js');
const Bot = require('./bot.js');

const RUNS = parseInt(process.argv[2] || '200', 10);
const POLICY = process.argv[3] || 'smart';
const HANGOVER = parseInt(process.argv[4] || '0', 10);
const rng = P.makeRng(31337);

const stat = {};
function key(w, b) { return w + '-' + b; }
let finished = 0, attemptsTotal = 0, stuck = 0;
const cashAt = {};

for (let i = 0; i < RUNS; i++) {
  const run = E.newRun('campaign', rng.int(1e9), HANGOVER);
  const profile = { sevens: {} };
  let attempts = 0;
  while (run.stage !== 'final' && attempts < 250) {
    attempts++;
    const k = key(run.world, run.bar);
    const bar = new E.Bar(run, profile.sevens, P.makeRng(rng.int(1e9)));
    Bot.playBar(bar, { rng: rng, drinks: POLICY, sevens: 'eager' });
    const s = stat[k] = stat[k] || { tries: 0, wins: 0, ratio: 0, hands: 0 };
    s.tries++;
    s.ratio += bar.chips / bar.info.target;
    if (bar.over === 'won') { s.wins++; s.hands += bar.handsLeft; }
    bar.finish(profile);
    if (run.stage === 'wish') {
      const opts = E.wishOptions(run, rng);
      E.applyBoon(run, opts[0]);
      E.nextWorld(run);
    }
    if (run.stage === 'shop') { Bot.shop(run, rng); run.stage = 'map'; }
    (cashAt[k] = cashAt[k] || []).push(run.cash);
  }
  if (run.stage === 'final') { finished++; attemptsTotal += attempts; } else stuck++;
}

console.log('policy=' + POLICY + ' hangover=' + HANGOVER + ' runs=' + RUNS + ' finished=' + finished + ' stuck=' + stuck + ' avg bar attempts per finished campaign=' + (finished ? (attemptsTotal / finished).toFixed(1) : '-'));
console.log('bar    target  clear%  score/target  handsLeft  cashAfter');
for (let w = 1; w <= 7; w++) {
  for (let b = 1; b <= 7; b++) {
    const s = stat[key(w, b)];
    if (!s) { console.log(key(w, b) + '   (never reached)'); continue; }
    const c = cashAt[key(w, b)] || [0];
    const avgCash = c.reduce(function (a, x) { return a + x; }, 0) / c.length;
    console.log(
      key(w, b).padEnd(6) + String(D.barTarget(w, b)).padStart(7) + (100 * s.wins / s.tries).toFixed(0).padStart(7) + '%' +
      (s.ratio / s.tries).toFixed(2).padStart(13) + (s.wins ? (s.hands / s.wins).toFixed(1) : '-').padStart(11) + avgCash.toFixed(0).padStart(11)
    );
  }
}
