/* Run with: node tests/poker.test.js */
'use strict';
const assert = require('assert');
const P = require('../js/poker.js');

const S = { s: 0, h: 1, d: 2, c: 3 };
function cards(str) {
  return str.trim().split(/\s+/).map(function (t) {
    const s = S[t.slice(-1)];
    const rt = t.slice(0, -1);
    const r = { A: 14, K: 13, Q: 12, J: 11, T: 10 }[rt] || parseInt(rt, 10);
    return { r: r, s: s, id: P.cardId(r, s) };
  });
}
let n = 0;
function t(name, fn) { fn(); n++; }

t('categories', function () {
  assert.strictEqual(P.evaluate(cards('As Ks Qs Js Ts 2d 3c')).cat, 9);
  assert.strictEqual(P.evaluate(cards('9s 8s 7s 6s 5s Ad Ac')).cat, 8);
  assert.strictEqual(P.evaluate(cards('9s 9h 9d 9c 5s Ad Ac')).cat, 7);
  assert.strictEqual(P.evaluate(cards('9s 9h 9d 5c 5s Ad 2c')).cat, 6);
  assert.strictEqual(P.evaluate(cards('2s 9s Ks 5s 7s Ad 2c')).cat, 5);
  assert.strictEqual(P.evaluate(cards('2s 3h 4d 5c 6s Ad Kc')).cat, 4);
  assert.strictEqual(P.evaluate(cards('9s 9h 9d 5c 6s Ad 2c')).cat, 3);
  assert.strictEqual(P.evaluate(cards('9s 9h 5d 5c 6s Ad 2c')).cat, 2);
  assert.strictEqual(P.evaluate(cards('9s 9h 4d 5c 7s Ad 2c')).cat, 1);
  assert.strictEqual(P.evaluate(cards('9s Jh 4d 5c 7s Ad 2c')).cat, 0);
});

t('wheel straight is five-high and loses to six-high', function () {
  const wheel = P.evaluate(cards('As 2h 3d 4c 5s Kd Qc'));
  const six = P.evaluate(cards('2h 3d 4c 5s 6d Kd Qc'));
  assert.strictEqual(wheel.cat, 4);
  assert.ok(six.score > wheel.score);
  assert.ok(/Five high/.test(wheel.name));
});

t('two trips make a full house using the higher trips', function () {
  const e = P.evaluate(cards('9s 9h 9d 5c 5s 5d 2c'));
  assert.strictEqual(e.cat, 6);
  assert.ok(/Nines over Fives/.test(e.name));
});

t('three pairs choose the best two plus the best kicker', function () {
  const e = P.evaluate(cards('9s 9h 5d 5c 3s 3d Ac'));
  assert.strictEqual(e.cat, 2);
  assert.ok(/Nines & Fives/.test(e.name));
  assert.strictEqual(e.best.length, 5);
  assert.ok(e.best.some(function (c) { return c.r === 14; }));
});

t('kickers break ties', function () {
  const a = P.evaluate(cards('As Ah Kd 7c 5s 3d 2c'));
  const b = P.evaluate(cards('Ad Ac Qd 7c 5s 3d 2c'));
  assert.ok(a.score > b.score);
  const c = P.evaluate(cards('As Ah Kd 7c 5s 3d 2c'));
  assert.strictEqual(a.score, c.score);
});

t('flush beats straight, better flush wins', function () {
  const f1 = P.evaluate(cards('As 9s 7s 5s 2s Kd Qc'));
  const f2 = P.evaluate(cards('Ks 9s 7s 5s 2s Ad Qc'));
  const st = P.evaluate(cards('9s 8h 7d 6c 5s Kd Qc'));
  assert.ok(f1.score > f2.score && f2.score > st.score);
});

t('fewer than five cards still evaluates', function () {
  assert.strictEqual(P.evaluate(cards('9s 9h 4d')).cat, 1);
  assert.strictEqual(P.evaluate(cards('9s 9h 9d 4d')).cat, 3);
  assert.strictEqual(P.evaluate(cards('9s Kh 4d Ad')).cat, 0);
  assert.strictEqual(P.evaluate([]).cat, 0);
  // four to a flush or straight is not a made hand
  assert.strictEqual(P.evaluate(cards('2s 9s Ks 5s')).cat, 0);
  assert.strictEqual(P.evaluate(cards('2s 3h 4d 5c')).cat, 0);
});

t('dead cards are ignored', function () {
  const cs = cards('9s 9h 4d 5c 7s Ad 2c');
  cs[0].dead = 'burned';
  assert.strictEqual(P.evaluate(cs).cat, 0);
});

t('straight flush needs the same suit across the run', function () {
  // flush in spades and a straight, but not a straight flush
  const e = P.evaluate(cards('As Ks Qs Js 2s Td 3c'));
  assert.strictEqual(e.cat, 5);
});

t('chip values and ids', function () {
  assert.strictEqual(P.chipValue(14), 11);
  assert.strictEqual(P.chipValue(12), 10);
  assert.strictEqual(P.chipValue(7), 7);
  for (let id = 0; id < 52; id++) assert.strictEqual(P.cardId(P.idRank(id), P.idSuit(id)), id);
  assert.strictEqual(P.fullDeckIds().length, 52);
  assert.strictEqual(P.fullDeckIds(6).length, 36);
});

t('rng is repeatable and shuffles a permutation', function () {
  const a = P.makeRng(42), b = P.makeRng(42);
  for (let i = 0; i < 20; i++) assert.strictEqual(a(), b());
  const d = P.makeRng(7).shuffle(P.fullDeckIds());
  assert.strictEqual(new Set(d).size, 52);
});

t('hand frequencies over random 7-card deals look like hold\'em', function () {
  const rng = P.makeRng(123);
  const counts = new Array(10).fill(0);
  const N = 40000;
  for (let i = 0; i < N; i++) {
    const d = rng.shuffle(P.fullDeckIds()).slice(0, 7).map(function (id) { return { r: P.idRank(id), s: P.idSuit(id), id: id }; });
    counts[P.evaluate(d).cat]++;
  }
  const pct = counts.map(function (c) { return 100 * c / N; });
  // Known 7-card frequencies: high 17.4, pair 43.8, two pair 23.5, trips 4.83, straight 4.62, flush 3.03, full 2.60
  assert.ok(Math.abs(pct[0] - 17.4) < 1.2, 'high card ' + pct[0]);
  assert.ok(Math.abs(pct[1] - 43.8) < 1.5, 'pair ' + pct[1]);
  assert.ok(Math.abs(pct[2] - 23.5) < 1.2, 'two pair ' + pct[2]);
  assert.ok(Math.abs(pct[3] - 4.83) < 0.6, 'trips ' + pct[3]);
  assert.ok(Math.abs(pct[4] - 4.62) < 0.6, 'straight ' + pct[4]);
  assert.ok(Math.abs(pct[5] - 3.03) < 0.5, 'flush ' + pct[5]);
  assert.ok(Math.abs(pct[6] - 2.60) < 0.5, 'full house ' + pct[6]);
});

console.log('poker.test.js: ' + n + ' tests passed');
