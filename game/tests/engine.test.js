/* Run with: node tests/engine.test.js */
'use strict';
const assert = require('assert');
const P = require('../js/poker.js');
const D = require('../js/data.js');
const E = require('../js/engine.js');
const Bot = require('./bot.js');
const Ach = require('../js/achievements.js');

let n = 0;
function t(name, fn) {
  try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; }
}
function runAt(world, bar, cash) {
  const run = E.newRun('campaign', 99);
  run.world = world; run.bar = bar; run.reachW = world; run.reachB = bar; run.cash = (cash === undefined ? 100 : cash) * D.UNIT[world];      // in the world's small change
  return run;
}
/* No cards without chips and the blind. */
function deal(bar) { if (!bar.bought) assert.ok(bar.buyChips(bar.info.buyMin).ok); if (bar.hand && bar.hand.bet < bar.blind()) bar.placeBet(bar.blind()); return bar.deal(); }
function card(r, s, uid) { return { uid: uid, id: P.cardId(r, s), r: r, s: s }; }
/* Force a known deal: player 6 cards, dealer cards, then the board is drawn from the top of the deck. */
function rig(bar, player, dealer, board) {
  const h = bar.hand;
  let uid = 1000;
  h.player = player.map(function (c) { return card(c[0], c[1], ++uid); });
  h.dealer.groups = [dealer.map(function (c) { return card(c[0], c[1], ++uid); })];
  // deck pops from the end: put the board last so it comes out in order
  h.deck = h.deck.filter(function (id) {
    return !player.concat(dealer, board).some(function (c) { return P.cardId(c[0], c[1]) === id; });
  });
  board.slice().reverse().forEach(function (c) { h.deck.push(P.cardId(c[0], c[1])); });
}
function playRigged(bar, discards) {
  assert.ok(bar.flop().ok);
  assert.ok(bar.discard(discards[0]).ok);
  assert.ok(bar.advance().ok);
  assert.ok(bar.discard(discards[1]).ok);
  assert.ok(bar.advance().ok);
  const r = bar.showdown();
  assert.ok(r.ok);
  return bar.hand.result;
}

t('targets rise through the campaign and there is always a price to pay', function () {
  // within a world every bar asks for more; each world opens above where the last one opened
  for (let w = 1; w <= 7; w++) {
    let prev = 0;
    for (let b = 1; b <= 7; b++) {
      const tg = D.barTarget(w, b);
      assert.ok(tg > prev, 'target must rise at ' + w + '-' + b);
      prev = tg;
    }
    if (w > 1) assert.ok(D.barTarget(w, 1) > D.barTarget(w - 1, 1), 'world ' + w + ' opens higher');
  }
});

t('every world has 7 bars, 4 drinks, a seven, and valid gimmicks', function () {
  assert.strictEqual(D.WORLDS.length, 7);
  D.WORLDS.forEach(function (w) {
    assert.strictEqual(w.bars.length, 7);
    assert.strictEqual(w.drinks.length, 4);
    assert.ok(D.SEVENS[w.seven]);
    w.drinks.forEach(function (id, i) { assert.ok(D.DRINKS[id], id); assert.strictEqual(D.DRINKS[id].tier, i + 1); });
    w.bars.forEach(function (b) { assert.ok(D.GIMMICKS[b.gim], b.gim); assert.ok(b.bottle && b.dealer && b.name); });
    assert.ok(D.GIMMICKS[w.bars[6].gim].boss, 'bar 7 is a boss');
  });
  D.WORLDS[6].bars.forEach(function (b) { assert.ok(D.GIMMICKS[b.gim].boss, 'every Olympus table is a god'); });
});

t('a plain hand: win pays pot x proof and uses a hand', function () {
  const run = runAt(1, 1);
  const bar = new E.Bar(run, {}, P.makeRng(5));
  bar.startHand();
  assert.ok(deal(bar).ok);
  assert.strictEqual(run.cash, 1000 - bar.info.buyMin - 10, 'the chips, and a bar tab of one');
  // player: AA / 72 / 83 ; dealer KQ ; board A 9 4 | 2 | J
  rig(bar, [[14, 0], [14, 1], [7, 2], [2, 3], [8, 0], [3, 1]], [[13, 0], [12, 1]], [[14, 2], [9, 3], [4, 0], [2, 2], [11, 3]]);
  const res = playRigged(bar, [1, 2]);
  assert.strictEqual(res.outcome, 'win');
  assert.strictEqual(res.player.cat, 3);
  // trips base 80 + hole 22 + muck (7+2+8+3 = 20) = 122, proof 1
  assert.strictEqual(res.score.potSum, 122);
  assert.strictEqual(res.score.proof, 1);
  assert.strictEqual(res.gained, 122);
  assert.strictEqual(bar.chips, bar.info.buyMin + 3 + 122, 'the chips bought + the blind back double + the win');
  assert.strictEqual(bar.handsLeft, bar.handsTotal - 1);
});

t('losing pays nothing', function () {
  const bar = new E.Bar(runAt(1, 1), {}, P.makeRng(5));
  bar.startHand(); deal(bar);
  rig(bar, [[2, 0], [3, 1], [7, 2], [2, 3], [8, 0], [3, 2]], [[14, 0], [14, 1]], [[13, 2], [9, 3], [4, 0], [5, 2], [11, 3]]);
  const res = playRigged(bar, [1, 2]);
  assert.strictEqual(res.outcome, 'lose');
  assert.strictEqual(res.gained, 0);
  assert.strictEqual(bar.chips, bar.info.buyMin - 3, 'the chips bought, less the blind');
});

t('drinks multiply the score, cost cash and add drunk', function () {
  const run = runAt(1, 1);
  const bar = new E.Bar(run, {}, P.makeRng(5));
  bar.startHand();
  assert.ok(bar.orderDrink('beer').ok);
  assert.ok(bar.orderDrink('bourbon').ok);
  assert.ok(!bar.orderDrink('tequila').ok, 'two drinks per hand');
  assert.strictEqual(run.cash, 1000 - 30 - 50);
  assert.strictEqual(run.drunk, 5);
  deal(bar);
  rig(bar, [[14, 0], [14, 1], [7, 2], [2, 3], [8, 0], [3, 1]], [[13, 0], [12, 1]], [[14, 2], [9, 3], [4, 0], [2, 2], [11, 3]]);
  const res = playRigged(bar, [1, 2]);
  assert.strictEqual(res.score.proof, 4.5);
  assert.strictEqual(res.gained, Math.round(122 * 4.5));
});

t('beer hides suits, bourbon hides ranks, tequila hides two cards', function () {
  let bar = new E.Bar(runAt(1, 1), {}, P.makeRng(5));
  bar.startHand(); bar.orderDrink('beer');
  let st = deal(bar).events.filter(function (e) { return e.t === 'deal'; })[0].st;
  st.player.forEach(function (uid) { assert.ok(/^C:\d+:[rb]$/.test(st.faces[uid]), st.faces[uid]); });
  assert.strictEqual(st.hints[0].text, '?');

  bar = new E.Bar(runAt(1, 1), {}, P.makeRng(5));
  bar.startHand(); bar.orderDrink('bourbon');
  st = deal(bar).events.filter(function (e) { return e.t === 'deal'; })[0].st;
  st.player.forEach(function (uid) { assert.ok(/^S:\d$/.test(st.faces[uid]), st.faces[uid]); });

  bar = new E.Bar(runAt(1, 1), {}, P.makeRng(5));
  bar.startHand(); bar.orderDrink('tequila');
  st = deal(bar).events.filter(function (e) { return e.t === 'deal'; })[0].st;
  assert.strictEqual(st.player.filter(function (uid) { return st.faces[uid] === 'H'; }).length, 2);
  // dealer cards are always face-down before the showdown
  st.dealer[0].forEach(function (uid) { assert.strictEqual(st.faces[uid], 'B'); });
});

t('everything is revealed at showdown', function () {
  const bar = new E.Bar(runAt(1, 1), {}, P.makeRng(8));
  bar.startHand(); bar.orderDrink('tequila'); bar.orderDrink('beer'); deal(bar);
  bar.flop(); bar.discard(0); bar.advance(); bar.discard(1); bar.advance();
  const r = bar.showdown();
  const st = r.events.filter(function (e) { return e.t === 'showdown'; })[0].st;
  const mucked = {};
  st.muck.forEach(function (g) { g.forEach(function (u) { mucked[u] = true; }); });
  Object.keys(st.faces).forEach(function (uid) {
    if (mucked[uid]) assert.strictEqual(st.faces[uid], 'B', 'discards stay face-down');
    else assert.ok(/^(F:|D:)/.test(st.faces[uid]), st.faces[uid]);
  });
});

t('pass-out risk only appears past the limit and ends the bar', function () {
  const run = runAt(1, 1);
  assert.strictEqual(E.passRisk(run, 6), 0);
  assert.ok(Math.abs(E.passRisk(run, 8) - 0.4) < 1e-9);
  assert.strictEqual(E.passRisk(run, 12), 1);
  run.drunk = 9;
  const bar = new E.Bar(run, {}, P.makeRng(5));
  bar.startHand();
  const r = bar.orderDrink('tequila'); // 13 -> certain
  assert.ok(r.ok);
  assert.strictEqual(bar.over, 'lost');
  assert.strictEqual(bar.overReason, 'passout');
  const out = bar.finish({});
  assert.strictEqual(out.won, false);
  assert.strictEqual(run.bar, 1);
  assert.strictEqual(run.drunk, 0);
});

t('water sobers you up and playing sober lowers the meter', function () {
  const run = runAt(1, 1); run.drunk = 5;
  const bar = new E.Bar(run, {}, P.makeRng(5));
  bar.startHand(); bar.orderDrink('water');
  assert.strictEqual(run.drunk, 2);
  deal(bar); bar.flop(); bar.discard(0); bar.advance(); bar.discard(1); bar.advance(); bar.showdown();
  assert.strictEqual(run.drunk, 0);
});

t('the Sheriff fines every discard', function () {
  const run = runAt(1, 7, 50);
  const bar = new E.Bar(run, {}, P.makeRng(5)), left = 500 - bar.info.buyMin;
  bar.startHand(); deal(bar);
  assert.strictEqual(run.cash, left - 30, 'boss tab of three');
  bar.flop(); bar.discard(0);
  assert.strictEqual(run.cash, left - 60);
  bar.advance(); bar.discard(1);
  assert.strictEqual(run.cash, left - 90);
});

t('being unable to pay halves your proof', function () {
  const run = runAt(1, 7, 0);
  const bar = new E.Bar(run, {}, P.makeRng(5));
  bar.startHand(); bar.buyChips(bar.info.buyMin); run.cash = 0; deal(bar);
  assert.ok(bar.hand.broke);
  rig(bar, [[14, 0], [14, 1], [7, 2], [2, 3], [8, 0], [3, 1]], [[13, 0], [12, 1]], [[14, 2], [9, 3], [4, 0], [2, 2], [11, 3]]);
  const res = playRigged(bar, [1, 2]);
  assert.strictEqual(res.score.proof, 0.5);
});

t('Dracula drains your highest card for his lowest', function () {
  const bar = new E.Bar(runAt(4, 7), {}, P.makeRng(5));
  bar.startHand(); deal(bar);
  rig(bar, [[14, 0], [9, 1], [7, 2], [2, 3], [8, 0], [3, 1]], [[13, 0], [4, 1]], [[10, 2], [9, 3], [5, 0], [2, 2], [11, 3]]);
  bar.flop();
  const h = bar.hand;
  assert.strictEqual(h.player[0].r, 4, 'you got his four');
  assert.ok(h.dealer.groups[0].some(function (c) { return c.r === 14; }), 'he has your ace');
});

t('the Kraken plays the best of four pairs; Apollo the best of two', function () {
  let bar = new E.Bar(runAt(5, 7), {}, P.makeRng(5));
  bar.startHand(); deal(bar);
  assert.strictEqual(bar.hand.dealer.groups.length, 4);
  assert.strictEqual(bar.dealerCards().length, 8);
  bar = new E.Bar(runAt(7, 5), {}, P.makeRng(5));
  bar.startHand(); deal(bar);
  assert.strictEqual(bar.hand.dealer.groups.length, 2);
});

t('Hades swaps your surviving pair for the first pair you discarded', function () {
  const bar = new E.Bar(runAt(6, 7), {}, P.makeRng(5));
  bar.startHand(); deal(bar);
  rig(bar, [[14, 0], [14, 1], [7, 2], [2, 3], [8, 0], [3, 1]], [[13, 0], [12, 1]], [[14, 2], [9, 3], [4, 0], [2, 2], [11, 3]]);
  // discard the aces first, keep the 8-3: Hades hands the aces back
  const res = playRigged(bar, [0, 1]);
  assert.strictEqual(res.player.cat, 3);
  assert.strictEqual(res.outcome, 'win');
});

t('the Visitor redraws only when you are sober', function () {
  let redraws = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const bar = new E.Bar(runAt(3, 7), {}, P.makeRng(seed));
    bar.startHand(); bar.orderDrink('rocketfuel'); deal(bar);
    bar.flop(); bar.discard(0); bar.advance(); bar.discard(1); bar.advance();
    const r = bar.showdown();
    if (r.events.some(function (e) { return e.t === 'visitorRedraw'; })) redraws++;
  }
  assert.strictEqual(redraws, 0, 'drinking is defense');
  for (let seed = 1; seed <= 60; seed++) {
    const bar = new E.Bar(runAt(3, 7), {}, P.makeRng(seed));
    bar.startHand(); deal(bar);
    bar.flop(); bar.discard(0); bar.advance(); bar.discard(1); bar.advance();
    const r = bar.showdown();
    if (r.events.some(function (e) { return e.t === 'visitorRedraw'; })) redraws++;
  }
  assert.ok(redraws > 5, 'sober hands get read');
});

t('Atlantis drowns one more card every hand; the air never takes more than three', function () {
  const bar = new E.Bar(runAt(5, 1), {}, P.makeRng(5));
  const counts = [];
  for (let i = 0; i < 5 && !bar.over; i++) {
    bar.startHand(); deal(bar);
    counts.push(bar.hand.player.filter(function (c) { return c.dead; }).length);
    bar.flop(); bar.discard(0); bar.advance(); bar.discard(1); bar.advance(); bar.showdown();
  }
  counts.forEach(function (c, i) { assert.strictEqual(c, Math.min(3, i)); });
});

t("Charon's toll doubles each hand", function () {
  const run = runAt(6, 1, 100);
  const bar = new E.Bar(run, {}, P.makeRng(5));
  const paid = [];
  for (let i = 0; i < 4 && !bar.over; i++) {
    const before = run.cash + bar.bought;
    bar.startHand(); deal(bar);
    paid.push((before - run.cash - bar.bought) / bar.info.unit);
    bar.flop(); bar.discard(0); bar.advance(); bar.discard(1); bar.advance(); bar.showdown();
  }
  assert.deepStrictEqual(paid.slice(0, paid.length), [1, 2, 4, 8].slice(0, paid.length));
});

t('the Cowgirl Seven takes one discarded pair back, for a pair in your hand', function () {
  const sevens = { cowgirl: { owned: true, xp: 0 } }, bar = new E.Bar(runAt(1, 1), sevens, P.makeRng(5)), ranks = function (cs) { return cs.map(function (c) { return c.r; }); };
  bar.startHand(); deal(bar);
  rig(bar, [[14, 0], [14, 1], [7, 2], [2, 3], [8, 0], [3, 1]], [[13, 0], [12, 1]], [[10, 2], [9, 3], [4, 0], [5, 2], [11, 3]]);
  bar.flop();
  assert.ok(!bar.sevenState('cowgirl').usable, 'nothing thrown away yet');
  bar.discard(0); bar.advance();
  assert.ok(!bar.useSeven('cowgirl', { muck: 1, pair: 1 }).ok && !bar.useSeven('cowgirl', { muck: 0, pair: 0 }).ok && !bar.useSeven('cowgirl', {}).ok);
  bar.hand.lockedPair = 1; assert.ok(!bar.useSeven('cowgirl', { muck: 0, pair: 1 }).ok, 'an announced pair stays'); bar.hand.lockedPair = -1;
  assert.ok(bar.useSeven('cowgirl', { muck: 0, pair: 1 }).ok);
  assert.deepStrictEqual(ranks(bar.hand.player.slice(2, 4)), [14, 14]);
  assert.deepStrictEqual(ranks(bar.hand.muck[0].cards), [7, 2]);
  assert.deepStrictEqual(bar.hand.alive, [false, true, true]); assert.strictEqual(bar.hand.need, 'discard');
  assert.ok(!bar.useSeven('cowgirl', { muck: 0, pair: 2 }).ok, 'once per bar at level 1');
  bar.discard(2); bar.advance();
  assert.strictEqual(bar.showdown().ok, true); assert.strictEqual(bar.hand.result.player.cat, 1);
  assert.strictEqual(sevens.cowgirl.xp, 1);
});

t('the Jade Princess summons the rank you name', function () {
  const sevens = { jade: { owned: true, xp: 0 } };
  const bar = new E.Bar(runAt(3, 1), sevens, P.makeRng(5));
  bar.startHand(); deal(bar);
  assert.ok(bar.useSeven('jade', { slot: 2, rank: 14 }).ok);
  assert.strictEqual(bar.hand.player[2].r, 14);
});

t('Stella abducts the best dealer card; the Muse lifts one card a rank', function () {
  const sevens = { stella: { owned: true, xp: 0 }, muse: { owned: true, xp: 0 } };
  const bar = new E.Bar(runAt(4, 1), sevens, P.makeRng(5));
  bar.startHand(); deal(bar);
  rig(bar, [[9, 0], [9, 1], [7, 2], [2, 3], [8, 0], [3, 1]], [[13, 0], [12, 1]], [[10, 2], [5, 3], [4, 0], [2, 2], [11, 3]]);
  assert.ok(bar.useSeven('stella').ok);
  assert.strictEqual(bar.dealerCards().length, 1);
  assert.strictEqual(bar.dealerCards()[0].r, 12);
  bar.flop(); bar.discard(1); bar.advance(); bar.discard(2); bar.advance();
  assert.ok(!bar.useSeven('muse', {}).ok, 'the Muse needs a card');
  assert.ok(bar.useSeven('muse', { slot: 0 }).ok);
  assert.strictEqual(bar.hand.player[0].r, 10);
  assert.strictEqual(bar.hand.player[1].r, 9);
  const r = bar.showdown();
  assert.ok(r.ok);
  assert.strictEqual(bar.hand.result.player.cat, 1, 'the raised ten pairs the ten on board');
});

t('the Oracle resurrects a discarded card into the showdown pair', function () {
  const sevens = { oracle: { owned: true, xp: 0 } };
  const bar = new E.Bar(runAt(1, 1), sevens, P.makeRng(5));
  bar.startHand(); deal(bar);
  rig(bar, [[14, 0], [14, 1], [7, 2], [2, 3], [8, 0], [3, 1]], [[13, 0], [12, 1]], [[10, 2], [9, 3], [4, 0], [5, 2], [11, 3]]);
  bar.flop(); bar.discard(0); bar.advance(); bar.discard(1); bar.advance();
  assert.ok(bar.useSeven('oracle', { muck: 0, card: 0, slot: 4 }).ok);
  assert.strictEqual(bar.hand.player[4].r, 14);
  assert.strictEqual(bar.hand.muck[0].cards[0].r, 8);
});

t('the Siren and the Trident redraw the flop', function () {
  const sevens = { siren: { owned: true, xp: 0 } };
  const bar = new E.Bar(runAt(6, 1), sevens, P.makeRng(5));
  bar.startHand(); deal(bar); bar.flop();
  const before = bar.hand.board.map(function (c) { return c.uid; });
  assert.ok(bar.useSeven('siren').ok);
  const after = bar.hand.board.map(function (c) { return c.uid; });
  assert.strictEqual(after.length, 3);
  after.forEach(function (u) { assert.ok(before.indexOf(u) < 0); });
});

t('winning a bar: the bottle is paid with chips, the rest goes into your pocket', function () {
  const run = runAt(1, 1, 10);
  const profile = {};
  const bar = new E.Bar(run, {}, P.makeRng(5));
  bar.chips = bar.info.target + 45; bar.over = 'won'; bar.handsLeft = 2;
  const out = bar.finish(profile);
  assert.ok(out.won);
  assert.strictEqual(out.rewards.total, 45 + 2 * 10 + D.MONEY.sober * 10, 'chips left over + hands to spare + sober');
  assert.strictEqual(out.rewards.lines.reduce((n, l) => n + l.v, 0), out.rewards.total, 'the bill adds up');
  assert.strictEqual(run.cash, 100 + out.rewards.total);
  assert.strictEqual(run.bar, 2);
  assert.ok(profile.bottles['1-1'].fill > 0 && out.newBottle);
  assert.strictEqual(run.reachB, 2);
  assert.strictEqual(run.stage, 'shop');
});

t('buying chips: from the pocket, between the table minimum and maximum, before the deal', function () {
  const run = runAt(1, 1), bar = new E.Bar(run, {}, P.makeRng(5)), min = bar.info.buyMin, max = bar.info.buyMax;
  bar.startHand();
  assert.strictEqual(bar.chips, 0);
  assert.ok(!bar.deal().ok, 'no chips, no cards');
  for (const n of [0, -50, NaN, min - 1]) assert.ok(!bar.buyChips(n).ok, String(n));
  assert.ok(bar.buyChips(min).ok);
  assert.deepStrictEqual([bar.chips, run.cash], [min, 1000 - min]);
  assert.ok(bar.buyChips(99999).ok, 'more, up to the maximum');
  assert.deepStrictEqual([bar.chips, bar.bought, run.cash], [max, max, 1000 - max]);
  assert.ok(!bar.buyChips(1).ok, 'the table sells no more');
  deal(bar); assert.ok(!bar.buyChips(1).ok);
  const thirsty = new E.Bar(runAt(1, 1, 0), {}, P.makeRng(5)); thirsty.startHand();
  while (thirsty.canOrder('beer').ok) { thirsty.orderDrink('beer'); thirsty.hand.drinks = []; thirsty.over = null; thirsty.hand.need = 'order'; }
  assert.ok(thirsty.buyChips(thirsty.info.buyMin).ok, 'you cannot drink away the money for your chips');
});

t('the barkeeper lends to the broke, never more than one loan, and is paid first', function () {
  const run = runAt(2, 3, 0), full = D.MONEY.loan * 25;
  let bar = new E.Bar(run, {}, P.makeRng(5));
  assert.deepStrictEqual([bar.loan, run.cash, run.debt], [full, full, full]);
  assert.strictEqual(E.stashable(run), 0, 'borrowed money does not go under the bed');
  run.cash = 0; bar = new E.Bar(run, {}, P.makeRng(5));
  assert.deepStrictEqual([run.cash, run.debt], [full, full], 'losing again does not make the hole deeper');
  bar.drankAlcohol = true; bar.over = 'won'; bar.handsLeft = 0; bar.chips = bar.info.target + 100;
  bar.finish({});
  assert.deepStrictEqual([run.cash, run.debt], [full, full - 100]);
  assert.strictEqual(new E.Bar(runAt(2, 3), {}, P.makeRng(5)).loan, 0);
});

t('the stash: safe, outlives the journey, and gives out one pocketful at a time', function () {
  const p = { stash: 0 }, run = E.newRun('campaign', 3), first = run.cash;
  assert.strictEqual(E.moveStash(p, run, 50), 0, 'the money a journey starts with stays with it');
  run.stats.bars = 1; run.cash = 900;
  assert.strictEqual(E.moveStash(p, run, 5000), 900);
  assert.deepStrictEqual([p.stash, run.cash], [900, 0]);
  assert.strictEqual(E.moveStash(p, run, -5000), -D.MONEY.pocket * 10);
  assert.deepStrictEqual([p.stash, run.cash], [600, 300]);
  assert.ok(!E.moveStash(p, run, -1), 'the pocket is full');
  assert.strictEqual(E.moveStash(p, run, NaN), 0); assert.strictEqual(E.moveStash(p, null, 5), 0);
  const fresh = E.newRun('campaign', 4); E.moveStash(p, fresh, -80);
  assert.strictEqual(E.moveStash(p, fresh, 500), 80, 'what you took out can go back');
  assert.deepStrictEqual([fresh.cash, p.stash], [first, 600]);
});

t('an older save keeps its buying power, and bottles waiting to be paid for go on the shelf', function () {
  const p = { run: { mode: 'campaign', world: 3, bar: 4, cash: 17, trinkets: [{ id: 'boots', n: 0, paid: 6 }], shop: {}, stats: { bars: 3 } }, bottles: { '1-1': { fill: 0.5, ltd: true, n: 1 } }, held: { '1-1': { fill: 0.9, ltd: false, n: 1 }, '1-7': { fill: 0.4, ltd: false, n: 1 } } };
  E.migrate(p);
  const once = JSON.stringify(p); E.migrate(p);
  assert.strictEqual(JSON.stringify(p), once, 'only once');
  assert.deepStrictEqual([p.run.cash, p.run.trinkets[0].paid, p.run.shop, p.stash, p.held], [17 * 45, 6 * 45, null, 0, undefined]);
  assert.deepStrictEqual(p.bottles, { '1-1': { fill: 0.9, ltd: true, n: 2 }, '1-7': { fill: 0.4, ltd: false, n: 1 } });
});

t('beating a world boss awards the Seven and a wish; beating Zeus ends the game', function () {
  let run = runAt(1, 7, 10), profile = {};
  let bar = new E.Bar(run, {}, P.makeRng(5));
  bar.over = 'won';
  let out = bar.finish(profile);
  assert.strictEqual(out.newSeven, 'cowgirl');
  assert.ok(profile.sevens.cowgirl.owned);
  assert.ok(profile.bottles['1-7']);
  assert.ok(out.rewards.lines.some(l => l.v === D.MONEY.purse * D.UNIT[2]), 'the purse is in the next world\u2019s money');
  assert.strictEqual(run.stage, 'wish');
  const opts = E.wishOptions(run, P.makeRng(3));
  assert.strictEqual(opts.length, 3);
  E.applyBoon(run, opts[0]);
  E.nextWorld(run);
  assert.strictEqual(run.world, 2);
  assert.strictEqual(run.bar, 1);

  run = runAt(7, 7, 10); profile = {};
  bar = new E.Bar(run, {}, P.makeRng(5));
  assert.strictEqual(bar.handsTotal, 10);
  bar.over = 'won'; bar.handsLeft = 4;
  out = bar.finish(profile);
  assert.strictEqual(run.stage, 'final');
  assert.ok(profile.campaignWon);
  assert.ok(profile.theBottle >= 0.35 && profile.theBottle <= 1);
  assert.strictEqual(run.reachW, 8, 'the journey is complete');
});

t('hangovers stack their rules and beating the campaign unlocks the next one', function () {
  function at(h, w, b) { const r = runAt(w, b); r.hangover = h; return r; }
  assert.strictEqual(E.newRun('campaign', 1, 99).hangover, 7, 'clamped to the top of the ladder');
  assert.strictEqual(E.newRun('endless', 1, 5).hangover, 0, 'endless has no hangovers');
  assert.strictEqual(E.newRun('campaign', 1, 1).cash, 120);
  assert.strictEqual(E.newRun('campaign', 1, 2).cash, 60);
  const base = E.barInfo(at(0, 3, 7)), reg = E.barInfo(at(0, 3, 2));
  assert.strictEqual(E.barInfo(at(1, 3, 7)).target, Math.round(base.target * 1.25 / 10) * 10, 'H1: bosses +25%');
  assert.strictEqual(E.barInfo(at(1, 3, 2)).target, reg.target, 'H1 leaves regular bars alone');
  assert.strictEqual(E.barInfo(at(4, 3, 2)).hands, reg.hands - 1, 'H4: one fewer hand');
  assert.strictEqual(E.barInfo(at(7, 3, 2)).target, Math.round(reg.target * 1.25 / 10) * 10, 'H7: every bar +25%');
  assert.strictEqual(E.barInfo(at(7, 3, 7)).target, Math.round(base.target * 1.5625 / 10) * 10, 'H1 and H7 stack on bosses');
  assert.strictEqual(new E.Bar(at(3, 3, 2), {}, P.makeRng(1)).drinkPrice('beer'), new E.Bar(at(0, 3, 2), {}, P.makeRng(1)).drinkPrice('beer') + D.UNIT[3], 'H3: drinks +1');
  assert.strictEqual(E.drunkLimit(at(6, 1, 1)), E.drunkLimit(at(5, 1, 1)) - 2, 'H6: drunk limit -2');
  const s0 = E.rollShop(at(0, 2, 2), P.makeRng(4)), s5 = E.rollShop(at(5, 2, 2), P.makeRng(4));
  s0.trinkets.forEach(function (it, i) { assert.strictEqual(s5.trinkets[i].cost, it.cost + D.UNIT[2], 'H5: trinkets +1'); });
  s0.tips.forEach(function (it, i) { assert.strictEqual(s5.tips[i].cost, it.cost + D.UNIT[2], 'H5: tips +1'); });

  const profile = { hangover: 2 };
  let bar = new E.Bar(at(2, 7, 7), {}, P.makeRng(5));
  bar.over = 'won';
  let out = bar.finish(profile);
  assert.strictEqual(profile.hangover, 3);
  assert.strictEqual(out.hangoverUnlocked, 3);
  bar = new E.Bar(at(0, 7, 7), {}, P.makeRng(5));
  bar.over = 'won';
  out = bar.finish(profile);
  assert.strictEqual(profile.hangover, 3, 'beating an easier hangover never lowers the unlock');
  assert.strictEqual(out.hangoverUnlocked, undefined);
});

t('losing a bar costs the chips on the table; only passing out touches your pocket', function () {
  for (const [why, left] of [['lastcall', 750], ['passout', 375]]) {
    const run = runAt(2, 4, 30), bar = new E.Bar(run, {}, P.makeRng(5));
    bar.chips = 200; bar.over = 'lost'; bar.overReason = why;
    const out = bar.finish({});
    assert.deepStrictEqual([run.bar, run.reachB, run.stage], [4, 4, 'map']);
    assert.deepStrictEqual([run.cash, out.chipsLost, out.cashLost], [left, 200, 750 - left]);
  }
});

t('the shop sells trinkets and tips and respects pockets', function () {
  const run = runAt(1, 2, 200);
  const rng = P.makeRng(4);
  E.rollShop(run, rng);
  assert.strictEqual(run.shop.trinkets.length, 3);
  assert.strictEqual(run.shop.tips.length, 2);
  assert.ok(E.buyTrinket(run, 0).ok);
  assert.ok(!E.buyTrinket(run, 0).ok, 'already sold');
  const cat = run.shop.tips[0].cat;
  assert.ok(E.buyTip(run, 0).ok);
  assert.strictEqual(run.levels[cat], 2);
  for (let i = 0; i < 12; i++) { E.reroll(run, rng); E.buyTrinket(run, 0); E.buyTrinket(run, 1); }
  assert.strictEqual(run.trinkets.length, 5, 'five pockets');
  const cash = run.cash;
  assert.ok(E.sellTrinket(run, 0).ok);
  assert.ok(run.cash > cash);
  assert.strictEqual(run.trinkets.length, 4);
});

t('trinkets change the score', function () {
  const run = runAt(1, 1);
  run.trinkets = [{ id: 'rabbit', n: 0 }, { id: 'rockets', n: 0 }, { id: 'coin', n: 0 }, { id: 'ace', n: 0 }];
  const bar = new E.Bar(run, {}, P.makeRng(5));
  bar.startHand(); deal(bar);
  rig(bar, [[14, 0], [14, 1], [7, 2], [2, 3], [8, 0], [3, 1]], [[13, 0], [12, 1]], [[14, 2], [9, 3], [4, 0], [2, 2], [11, 3]]);
  const res = playRigged(bar, [1, 2]);
  // pot: 80 + 22 + muck 20 + Last Rites 2x25 = 172 ; proof (1 + 0.4 + 1.0) x 1.5 = 3.6
  assert.strictEqual(res.score.potSum, 172);
  assert.strictEqual(bar.rites, 0, 'Last Rites pay out on the win');
  assert.strictEqual(res.score.proof, 3.6);
});

t('the menu shows what a drink is really worth here', function () {
  const run = runAt(7, 2);              // Dionysus halves drink bonuses
  run.trinkets = [{ id: 'liver', n: 0 }];
  const bar = new E.Bar(run, {}, P.makeRng(5));
  bar.startHand();
  const nectar = bar.menu().filter(function (m) { return m.id === 'nectar'; })[0];
  assert.strictEqual(nectar.mult, 2.25, '(3 + 0.5) with half the bonus');
  assert.strictEqual(nectar.gain, 6, 'drinks hit twice as hard');
  bar.run.drunk = 0;
  bar.orderDrink('ambrosia'); deal(bar);
  assert.strictEqual(bar.hand.mults[0].m, 1.5, '(1.5 + 0.5) with half the bonus');
});


t('discards are face-down; the Oracle may look through them', function () {
  const sevens = { oracle: { owned: true, xp: 0 } };
  const bar = new E.Bar(runAt(1, 1), sevens, P.makeRng(5));
  bar.startHand(); deal(bar); bar.flop(); bar.discard(0);
  let st = bar.snap();
  st.muck[0].forEach(function (u) { assert.strictEqual(st.faces[u], 'B'); });
  bar.peekMuck(true);
  st = bar.snap();
  st.muck[0].forEach(function (u) { assert.ok(/^F:/.test(st.faces[u])); });
  bar.peekMuck(false);
  st = bar.snap();
  st.muck[0].forEach(function (u) { assert.strictEqual(st.faces[u], 'B'); });
});

t('Abyssal Rum still surfaces the cards you throw away', function () {
  const bar = new E.Bar(runAt(5, 1), {}, P.makeRng(5));
  bar.startHand(); bar.orderDrink('rum'); deal(bar); bar.flop(); bar.discard(0);
  const st = bar.snap();
  st.muck[0].forEach(function (u) { assert.ok(/^(F:|D:)/.test(st.faces[u]), st.faces[u]); });
});

t('the Big Bet: one pair, four cards mucked before the flop, triple proof, straight to the river', function () {
  const run = runAt(1, 1);
  let bar = new E.Bar(run, {}, P.makeRng(5));
  bar.startHand(); deal(bar);
  assert.ok(!bar.canBigBet(), 'locked until it is earned');
  bar = new E.Bar(run, {}, P.makeRng(5), { abilities: { bigBet: true } });
  bar.startHand(); deal(bar);
  rig(bar, [[14, 0], [14, 1], [7, 2], [2, 3], [8, 0], [3, 1]], [[13, 0], [12, 1]], [[14, 2], [9, 3], [4, 0], [2, 2], [11, 3]]);
  assert.ok(bar.canBigBet());
  const r = bar.bigBet(0);
  assert.ok(r.ok);
  assert.strictEqual(bar.hand.muck.length, 2);
  assert.strictEqual(bar.hand.board.length, 3);
  assert.strictEqual(bar.hand.need, 'advance');
  assert.ok(bar.advance().ok);
  assert.strictEqual(bar.hand.need, 'advance', 'no discard at the turn either');
  assert.ok(bar.advance().ok);
  assert.strictEqual(bar.hand.need, 'showdown');
  assert.ok(!bar.canAllIn(), 'you are already all in');
  bar.showdown();
  const res = bar.hand.result;
  assert.strictEqual(res.outcome, 'win');
  assert.strictEqual(res.score.proof, 3);
  assert.strictEqual(res.gained, 122 * 3);
  bar.over = null; bar.handsLeft = 3;
  bar.startHand(); deal(bar);
  assert.ok(!bar.canBigBet(), 'once per bar');
});

t('losing the Big Bet costs half your chips', function () {
  const bar = new E.Bar(runAt(1, 1), {}, P.makeRng(5), { abilities: { bigBet: true } });
  bar.startHand(); bar.buyChips(10); bar.chips = 100; deal(bar);
  rig(bar, [[2, 0], [3, 1], [7, 2], [2, 3], [8, 0], [3, 2]], [[14, 0], [14, 1]], [[13, 2], [9, 3], [4, 0], [5, 2], [11, 3]]);
  bar.bigBet(0); bar.advance(); bar.advance(); bar.showdown();
  assert.strictEqual(bar.hand.result.outcome, 'lose');
  assert.strictEqual(bar.chips, 49, 'the blind of 3, then half of 97');
});

t('bottles fill with how well you cleared the bar; one-hand clears are limited editions', function () {
  const profile = {};
  let run = runAt(1, 1, 10);
  let bar = new E.Bar(run, {}, P.makeRng(5));
  bar.chips = bar.info.target; bar.over = 'won'; bar.handNo = 5; bar.handsLeft = 0;
  let out = bar.finish(profile);
  assert.strictEqual(out.fill, 0.35, 'scraped through on the last hand');
  assert.ok(!out.ltd && out.lastHand);
  run = runAt(1, 1, 10);
  bar = new E.Bar(run, {}, P.makeRng(5));
  bar.chips = bar.info.target * 2; bar.over = 'won'; bar.handNo = 1; bar.handsLeft = 4;
  out = bar.finish(profile);
  assert.strictEqual(out.fill, 1, 'one hand, double the target');
  assert.ok(out.ltd && out.newLtd);
  assert.ok(Ach.onShelf(profile).indexOf('brimming') >= 0);
  assert.strictEqual(profile.bottles['1-1'].fill, 1);
  assert.ok(profile.bottles['1-1'].ltd);
  // a worse clear later never empties the bottle
  run = runAt(1, 1, 10);
  bar = new E.Bar(run, {}, P.makeRng(5));
  bar.chips = bar.info.target; bar.over = 'won'; bar.handNo = 3; bar.handsLeft = 2;
  bar.finish(profile);
  assert.strictEqual(profile.bottles['1-1'].fill, 1);
  assert.ok(profile.bottles['1-1'].ltd);
});

t('the map: travel to any beaten bar, a boss pays his purse once, and replays never move the frontier', function () {
  const run = runAt(2, 4, 20);
  assert.ok(E.canPlay(run, 1, 3) && E.canPlay(run, 2, 4));
  assert.ok(!E.canPlay(run, 2, 5) && !E.canPlay(run, 3, 1));
  assert.ok(!E.travel(run, 3, 1));
  assert.ok(E.travel(run, 1, 3));
  let bar = new E.Bar(run, {}, P.makeRng(5));
  assert.strictEqual(bar.info.firstClear, false);
  bar.over = 'won'; bar.chips = bar.info.target; bar.handNo = 2; bar.handsLeft = 3;
  let out = bar.finish({});
  assert.ok(out.replay);
  assert.strictEqual(run.reachW, 2); assert.strictEqual(run.reachB, 4);
  assert.strictEqual(run.stage, 'shop');
  // losing a replay costs no ground
  E.travel(run, 1, 2); run.cash = 400;
  bar = new E.Bar(run, {}, P.makeRng(5));
  bar.over = 'lost'; bar.overReason = 'lastcall';
  bar.finish({});
  assert.strictEqual(run.cash, 400);
  assert.strictEqual(run.reachB, 4);
  // replaying a boss gives no second wish
  E.travel(run, 1, 7);
  bar = new E.Bar(run, {}, P.makeRng(5));
  bar.over = 'won'; bar.chips = bar.info.target; bar.handNo = 2;
  out = bar.finish({ sevens: { cowgirl: { owned: true, xp: 0 } } });
  assert.strictEqual(run.stage, 'shop');
  assert.ok(!out.rewards.lines.some(l => /purse/.test(l.label)), 'no second purse');
  // old saves without a frontier get one
  const old = { world: 3, bar: 2 };
  E.migrateRun(old);
  assert.strictEqual(old.reachW, 3); assert.strictEqual(old.reachB, 2);
});

t('ten seconds to pair your cards, from world 2 on', function () {
  const secs = [1, 2, 3, 4, 5, 6, 7].map(function (w) { return new E.Bar(runAt(w, 1), {}, P.makeRng(1)).info.seconds; });
  assert.deepStrictEqual(secs, [0, 10, 10, 10, 10, 10, 10]);
});

t('achievements: hands, drinks, bars', function () {
  const profile = {};
  assert.strictEqual(Ach.count(profile), 0);
  assert.ok(!Ach.bigBetUnlocked(profile));
  // a straight flush in world 3 with the seven of hearts in hand
  const bar = new E.Bar(runAt(3, 1), {}, P.makeRng(5));
  bar.startHand(); deal(bar);
  rig(bar, [[7, 1], [8, 1], [2, 2], [2, 3], [9, 0], [3, 0]], [[13, 0], [12, 2]], [[6, 1], [5, 1], [4, 1], [14, 2], [11, 3]]);
  playRigged(bar, [1, 2]);
  assert.strictEqual(bar.hand.result.player.cat, 8);
  let got = Ach.onShowdown(profile, bar);
  ['first_win', 'sf_3', 'lucky7'].forEach(function (id) { assert.ok(got.indexOf(id) >= 0, id); });
  assert.ok(got.indexOf('sf_1') < 0);
  assert.deepStrictEqual(Ach.onShowdown(profile, bar), [], 'earned only once');
  got = Ach.onDrink(profile, 'beer', 0, true);
  assert.deepStrictEqual(got, ['first_drink']);
  got = Ach.onDrink(profile, 'snakeoil', 0.6, true);
  assert.ok(got.indexOf('legend') >= 0 && got.indexOf('wobble') >= 0);
  Object.keys(D.DRINKS).forEach(function (id) { Ach.onDrink(profile, id, 0, true); });
  assert.ok(profile.ach.connoisseur, 'every drink tasted');
  got = Ach.onBarEnd(profile, { won: true, info: { mode: 'campaign', worldBoss: true, worldId: 1 }, sober: true, oneHand: true, lastHand: false, bottle: { fill: 1, ltd: true } });
  ['sober_bar', 'onehand', 'w1', 'brimming'].forEach(function (id) { assert.ok(got.indexOf(id) >= 0, id); });
  got = Ach.onBarEnd(profile, { won: false, reason: 'passout', info: { mode: 'campaign', worldId: 1 } });
  assert.ok(got.indexOf('passout') >= 0);
  got = Ach.onState(profile, { cash: 1000, trinkets: [1, 2, 3, 4, 5] }, 5);
  assert.ok(got.indexOf('rich') >= 0 && got.indexOf('packrat') >= 0);
  assert.ok(Ach.count(profile) >= D.BIG_BET.unlockAt);
  assert.ok(Ach.bigBetUnlocked(profile), 'ten achievements unlock the Big Bet');
  D.ACHIEVEMENTS.forEach(function (a) { assert.ok(a.id && a.name && a.text && a.icon && a.group); });
});

/* ---- fuzz: play every bar many times with random choices and check the books ---- */
function checkSnapshot(st, where) {
  assert.ok(st.hud.cash >= 0, 'cash >= 0 ' + where);
  assert.ok(st.hud.chips >= 0, 'chips >= 0 ' + where);
  assert.ok(st.hud.handsLeft >= 0, 'hands >= 0 ' + where);
  assert.ok(st.hud.drunk >= 0, 'drunk >= 0 ' + where);
  if (!st.player) return;
  const uids = [];
  st.player.forEach(function (u) { if (u !== null) uids.push(u); });
  st.board.forEach(function (u) { uids.push(u); });
  st.dealer.forEach(function (g) { g.forEach(function (u) { uids.push(u); }); });
  st.muck.forEach(function (g) { g.forEach(function (u) { if (u !== null) uids.push(u); }); });
  assert.strictEqual(new Set(uids).size, uids.length, 'duplicate card on the table ' + where);
  uids.forEach(function (u) { assert.ok(typeof st.faces[u] === 'string', 'face missing ' + where); });
  for (let p = 0; p < 3; p++) {
    const a = st.player[2 * p], b = st.player[2 * p + 1];
    if (st.alive[p]) assert.ok(a !== null && b !== null, 'alive pair has both slots ' + where);
    else assert.ok(a === null && b === null, 'dead pair is empty ' + where);
  }
  assert.ok(st.board.length <= 5);
}

t('fuzz: random play through every campaign bar never breaks the rules', function () {
  const rng = P.makeRng(2024);
  let bars = 0, hands = 0;
  for (let rep = 0; rep < 14; rep++) {
    for (let w = 1; w <= 7; w++) for (let b = 1; b <= 7; b++) {
      const run = runAt(w, b, rng.int(60));
      run.drunk = rng.int(5);
      const tk = Object.keys(D.TRINKETS);
      rng.shuffle(tk);
      run.trinkets = tk.slice(0, rng.int(6)).map(function (id) { return { id: id, n: rng.int(4) }; });
      const bk = Object.keys(D.BOONS);
      if (rng() < 0.5) run.boons = [rng.pick(bk), rng.pick(bk)];
      const sevens = {};
      D.SEVEN_ORDER.forEach(function (id) { sevens[id] = { owned: rng() < 0.7, xp: rng.int(12) }; });
      const bar = new E.Bar(run, sevens, P.makeRng(rng.int(1e9)), { abilities: { bigBet: rep % 2 === 1 } });
      const where = 'w' + w + ' b' + b + ' rep' + rep;
      Bot.playBar(bar, {
        rng: rng, drinks: 'random', sevens: 'random', randomPlay: rep % 2 === 0, actions: true, allIn: 0.3,
        arrange: rep % 3 !== 0, bigBet: 0.3,
        onEvents: function (evs) {
          evs.forEach(function (e) {
            checkSnapshot(e.st, where + ' ' + e.t);
            if (e.t === 'showdown') {
              hands++;
              const r = e.result;
              assert.ok(['win', 'lose', 'tie'].indexOf(r.outcome) >= 0);
              if (r.outcome === 'lose') assert.strictEqual(r.gained, 0);
              if (r.outcome === 'win') assert.strictEqual(r.gained, r.score.total);
              assert.ok(r.score.total >= 0 && isFinite(r.score.total));
              assert.ok(r.player.cat >= 0 && r.player.cat <= 9);
            }
          });
        }
      });
      assert.ok(bar.over === 'won' || bar.over === 'lost');
      const before = { w: run.world, b: run.bar };
      const out = bar.finish({});
      assert.ok(run.cash >= 0);
      if (!out.won) assert.ok(run.bar === before.b && run.reachB === before.b);
      bars++;
    }
  }
  assert.ok(bars === 14 * 49 && hands > 2000, 'played ' + bars + ' bars, ' + hands + ' hands');
});

t('the traveller has no eyes, brows or mouth, sober or drunk', function () {
  const Wd = require('../js/wardrobe.js'), look = { hat: 'bowler', jacket: 'coat', face: 'none', boots: 'brown' };
  for (let lv = 0; lv < 5; lv++) assert.ok(Wd.headOps(look, lv).every(function (o) { return !/^#fff|#2f5a2a|#8a3a2a/i.test(o[7] || ''); }), 'level ' + lv);
});

t('the endless night opens for the cocktail only, and mixing keeps the bottles', function () {
  const need = D.COCKTAIL.need, keys = D.COCKTAIL.bottles, p = { bottles: {}, endlessBest: 0 };
  assert.deepStrictEqual(keys.map(function (k) { return +k[0]; }), [1, 2, 3, 4, 5, 6, 7], 'one bottle from every world');
  assert.ok(!E.endlessOpen(p) && !E.mix(p) && !E.endlessOpen(p));
  keys.forEach(function (k) { p.bottles[k] = { fill: need, ltd: false, n: 1 }; });
  p.bottles[keys[2]].fill = need - 0.05;
  assert.strictEqual(E.cocktail(p).n, 6);
  assert.ok(!E.mix(p), 'one bottle too empty');
  p.bottles[keys[2]].fill = need;
  const before = JSON.stringify(p.bottles);
  assert.ok(E.mix(p) && E.endlessOpen(p));
  assert.strictEqual(JSON.stringify(p.bottles), before);
  assert.ok(E.endlessOpen({ endlessBest: 3 }) && E.endlessOpen({ endless: {} }), 'earlier endless players keep it');
  assert.ok(!E.mix({ bottles: { '1-5': true } }), 'very old saves store true');
});

t('the portal reaches the worlds you have reached, and lets a winner back in', function () {
  const run = E.newRun('campaign', 4), p = { run: run };
  run.reachW = 3; run.reachB = 4; run.world = 3; run.bar = 4;
  assert.ok(!E.portal(p, 4) && !E.portal(p, 0) && !E.portal(p, NaN));
  assert.ok(E.portal(p, 1)); assert.deepStrictEqual([run.world, run.bar], [1, 1]);
  assert.ok(E.portal(p, 3)); assert.deepStrictEqual([run.world, run.bar], [3, 4], 'back at the front door');
  run.stage = 'wish'; assert.ok(E.portal(p, 1)); assert.strictEqual(run.world, 3, 'a waiting wish comes first');
  assert.ok(!E.portal({ run: null }, 1), 'no journey: start one');
  const past = E.newRun('campaign', 5); past.reachW = 8; past.cash = 77;
  const won = { run: null, campaignWon: true, past: past };
  assert.ok(E.portal(won, 7)); assert.strictEqual(won.run.cash, 77); assert.strictEqual(won.run.world, 7); assert.notStrictEqual(won.run, past);
  const old = { run: null, campaignWon: true };
  assert.ok(E.portal(old, 5));
  const bar = new E.Bar(old.run, {}, P.makeRng(3)); bar.over = 'won'; bar.chips = bar.info.target; bar.handNo = 1; bar.finish(old);
  assert.strictEqual(old.run.stage, 'shop'); assert.strictEqual(old.run.reachW, 8); assert.ok(old.bottles['5-1'].fill >= 0.75);
});

t('fuzz: endless mode keeps going and ends on a loss', function () {
  const rng = P.makeRng(77);
  for (let rep = 0; rep < 25; rep++) {
    const run = E.newRun('endless', rng.int(1e9));
    const profile = {};
    let guard = 0;
    while (!run.over && guard++ < 40) {
      const bar = new E.Bar(run, {}, P.makeRng(rng.int(1e9)));
      assert.ok(bar.info.target > 0 && bar.info.hands >= 3);
      Bot.playBar(bar, { rng: rng, drinks: 'smart', sevens: 'random', onEvents: function (evs) { evs.forEach(function (e) { checkSnapshot(e.st, 'endless'); }); } });
      bar.finish(profile);
      if (!run.over) Bot.shop(run, rng);
    }
    assert.ok(run.over, 'an endless run must eventually end');
    assert.ok(profile.endlessBest >= 0);
  }
});

/* ---- design batch 1: new dealers, taxes, trinkets ---- */
function barWith(world, b, gim, trinkets) {
  const run = runAt(world, b);
  if (trinkets) run.trinkets = trinkets.map(function (id) { return { id: id, n: 0 }; });
  const bar = new E.Bar(run, {}, P.makeRng(5));
  bar.info.gim = gim;
  return bar;
}
const WIN = [[[14, 0], [14, 1], [8, 3], [6, 0], [10, 2], [12, 3]], [[3, 0], [4, 1]], [[2, 2], [5, 3], [9, 0], [11, 1], [7, 2]]];
const LOSE = [[[2, 0], [3, 1], [4, 2], [6, 3], [7, 0], [8, 1]], [[14, 0], [14, 1]], [[14, 2], [13, 3], [9, 0], [9, 2], [12, 3]]];

t('Blood Debt: each loss costs one more, a win resets it', function () {
  const bar = barWith(4, 1, 'none');
  assert.strictEqual(bar.info.pressure.id, 'blood');
  for (const lose of [1, 2]) {
    const cash = bar.run.cash + bar.bought;
    bar.startHand(); deal(bar); rig(bar, LOSE[0], LOSE[1], LOSE[2]);
    assert.strictEqual(playRigged(bar, [1, 2]).outcome, 'lose');
    assert.strictEqual(cash - bar.run.cash - bar.bought, lose * D.UNIT[4]);
  }
  bar.startHand(); deal(bar); rig(bar, WIN[0], WIN[1], WIN[2]);
  assert.strictEqual(playRigged(bar, [1, 2]).outcome, 'win');
  assert.strictEqual(bar.bloodDebt, 1);
});

t('Divine Tax: pay three or give up your highest card', function () {
  const bar = barWith(2, 7, 'priest');
  const hand = [[2, 0], [5, 1], [7, 2], [13, 3], [8, 0], [3, 1]];
  bar.startHand(); deal(bar); rig(bar, hand, [[3, 2], [4, 3]], WIN[2]);
  assert.ok(bar.flop().ok);
  assert.strictEqual(bar.hand.need, 'tax');
  assert.deepStrictEqual(bar.hand.tax.slots, [3]);
  assert.ok(!bar.discard(0).ok, 'no discarding until the tax is settled');
  assert.ok(bar.payTax().ok);
  assert.strictEqual(bar.run.cash, 97 * 25 - bar.bought);
  assert.strictEqual(bar.hand.need, 'discard');
  assert.ok(!bar.hand.player[3].dead);
  bar.discard(0); bar.advance(); bar.discard(2); bar.advance(); bar.showdown();
  bar.startHand(); deal(bar); rig(bar, hand, [[3, 2], [4, 3]], WIN[2]);
  bar.flop();
  assert.ok(bar.giveTax().ok);
  assert.strictEqual(bar.hand.player[3].dead, 'taxed');
  assert.strictEqual(bar.hand.need, 'discard');
});

t('Athena names your strongest pair at the turn and you choose the card', function () {
  const bar = barWith(7, 6, 'athena');
  bar.startHand(); deal(bar);
  rig(bar, [[14, 0], [14, 1], [2, 2], [5, 3], [7, 0], [9, 1]], [[3, 0], [4, 1]], [[3, 2], [8, 3], [12, 0], [10, 1], [4, 2]]);
  assert.strictEqual(bar.dealerCards().length, 2, 'she holds two cards now');
  bar.flop(); bar.discard(1);
  assert.ok(bar.advance().ok);
  assert.strictEqual(bar.hand.need, 'tax');
  assert.deepStrictEqual(bar.hand.tax.slots, [0, 1]);
  assert.ok(!bar.giveTax(5).ok);
  assert.ok(bar.giveTax(1).ok);
  assert.strictEqual(bar.hand.player[1].dead, 'taxed');
  assert.strictEqual(bar.hand.need, 'discard');
});

t('Zeus throws one thunderbolt per hand', function () {
  const bar = barWith(7, 7, 'zeus');
  bar.startHand(); bar.hand.borrow = null;
  let bolts = 0;
  const count = function (r) { r.events.forEach(function (e) { if (e.t === 'kill' && e.reason === 'bolt') bolts++; }); return r; };
  count(deal(bar)); count(bar.flop());
  count(bar.discard(bar.hand.alive.indexOf(true))); count(bar.advance());
  if (bar.hand.need === 'discard') count(bar.discard(bar.hand.alive.indexOf(true)));
  while (bar.hand.need === 'advance') count(bar.advance());
  assert.strictEqual(bolts, 1);
});

t('Tin Star pays a push in full without making it a win', function () {
  const tie = [[[2, 1], [3, 2], [4, 3], [5, 1], [6, 2], [7, 3]], [[2, 2], [3, 3]], [[14, 0], [13, 1], [12, 2], [11, 3], [10, 0]]];
  for (const star of [true, false]) {
    const bar = barWith(1, 1, 'none', star ? ['star'] : []);
    bar.startHand(); deal(bar); rig(bar, tie[0], tie[1], tie[2]);
    const res = playRigged(bar, [1, 2]);
    assert.strictEqual(res.outcome, 'tie');
    assert.strictEqual(res.gained, star ? res.score.total : Math.round(res.score.total / 2));
  }
});

t('every power is something to wear, and wearing it never touches the clothes in the save', function () {
  const Wd = require('../js/wardrobe.js'), ids = Object.keys(D.TRINKETS), p = { sevens: {}, wardrobe: { 'hat-cap': true }, wears: { hat: 'cap' } };
  assert.deepStrictEqual(Object.keys(Wd.POWERS).sort(), ids.slice().sort());
  const bare = JSON.stringify(Wd.figure(Wd.look(p), 0));
  ids.forEach(function (id) {
    const look = Wd.look(p, { trinkets: [{ id: id }] });
    assert.deepStrictEqual(look.powers, [id]); assert.ok(Wd.powerPic(id).length, id); assert.notStrictEqual(JSON.stringify(Wd.figure(look, 0)), bare, id + ' shows');
    // the room cuts his right arm loose: nothing may stick out of it
    (Wd.POWERS[id].body || []).forEach(function (o) { if (o[0] === 'b' && o[1] === 7 || o[0] === 'm' && o[1] === -11) assert.ok(o[3] < -3 || o[3] >= 3 || o[3] + o[6] <= 3, id); });
  });
  assert.ok(Wd.wear(p, 'hat', 'cap') && !p.wears.powers);
});
t('Wanted Poster: boss bars pay 50% more', function () {
  const bar = barWith(1, 7, 'sheriff', ['poster']);
  assert.ok(bar.rewards().lines.some(l => l.v === D.MONEY.purse * D.UNIT[2] * 1.5));
});

t("Jealousy and the Ferryman's Cut take cash from a win", function () {
  for (const g of ['jealousy', 'ferry']) {
    const bar = barWith(4, 5, g);
    bar.startHand(); deal(bar); rig(bar, WIN[0], WIN[1], WIN[2]);
    const res = playRigged(bar, [1, 2]);
    assert.strictEqual(res.outcome, 'win');
    assert.strictEqual(bar.run.cash, 98 * D.UNIT[4] - bar.bought, g + ': a pair costs two, two pairs thrown cost two');
  }
});

t('Royal Decree lowers your cards of the named suit; Cerberus halves a guarded win', function () {
  const bar = barWith(5, 6, 'decree');
  bar.startHand(); bar.hand.decree = 0; deal(bar);
  rig(bar, [[9, 0], [9, 1], [8, 3], [6, 0], [10, 2], [12, 3]], [[3, 0], [4, 1]], [[2, 2], [5, 3], [13, 0], [11, 1], [7, 2]]);
  assert.strictEqual(playRigged(bar, [1, 2]).player.cat, 0, 'the 9 of spades plays as an 8');
  const cb = barWith(6, 3, 'cerberus');
  cb.startHand(); cb.hand.guard = 0; deal(cb); rig(cb, WIN[0], WIN[1], WIN[2]);
  const res = playRigged(cb, [1, 2]);
  assert.strictEqual(res.outcome, 'win');
  assert.ok(res.score.mul.some(function (m) { return /Cerberus/.test(m.label) && m.v === 0.5; }), 'a guarded card halves the proof');
});

t('Crosscurrent, Interference and Undertow change cards mid-hand', function () {
  const has = function (r, t, reason) { return r.events.some(function (e) { return e.t === t && e.reason === reason; }); };
  let bar = barWith(2, 3, 'current');
  bar.startHand(); deal(bar);
  assert.ok(has(bar.flop(), 'boardSwap', 'current'));
  bar = barWith(3, 6, 'interference');
  bar.startHand(); deal(bar); bar.flop(); bar.discard(0);
  assert.ok(has(bar.advance(), 'boardSwap', 'interference'));
  assert.strictEqual(bar.hand.board.filter(function (c) { return c.hidUntil === 'river'; }).length, 1);
  bar = barWith(5, 4, 'undertow');
  bar.startHand(); deal(bar); bar.flop(); bar.discard(0);
  assert.ok(has(bar.advance(), 'replace', 'undertow'));
});

t('no blind, no cards: 2% of the target, all you have if you have less, nothing if you are broke', function () {
  const bar = new E.Bar(runAt(1, 1), {}, P.makeRng(5));
  bar.startHand(); bar.buyChips(10);
  assert.strictEqual(bar.blind(), 3);
  const no = bar.deal(); assert.ok(!no.ok && /3 chips/.test(no.why)); assert.strictEqual(bar.hand.need, 'order');
  bar.placeBet(2); assert.ok(!bar.deal().ok);
  bar.placeBet(3); assert.ok(bar.deal().ok);
  const low = new E.Bar(runAt(1, 1), {}, P.makeRng(5)); low.startHand(); low.buyChips(10); low.chips = 2; assert.strictEqual(low.blind(), 2);
  const broke = new E.Bar(runAt(1, 1), {}, P.makeRng(5)); broke.startHand(); broke.buyChips(10); broke.chips = 0; assert.strictEqual(broke.blind(), 0); assert.ok(broke.deal().ok, 'never stuck');
});

t('a bet pays even money: won, lost, or returned on a push; never more than your chips', function () {
  const seen = {};
  for (let seed = 1; seed < 400 && !(seen.win && seen.lose && seen.tie); seed++) {
    const bar = new E.Bar(runAt(1, 1), {}, P.makeRng(seed));
    bar.startHand(); bar.buyChips(10); bar.chips = 40;
    bar.placeBet(999); assert.strictEqual(bar.hand.bet, 40);
    bar.placeBet(-5); assert.strictEqual(bar.hand.bet, 0);
    bar.placeBet(30);
    deal(bar);
    assert.ok(!bar.placeBet(10).ok, 'no betting after the deal');
    bar.flop(); bar.discard(0); bar.advance(); bar.discard(1); bar.advance();
    const r = bar.showdown().events.filter(function (e) { return e.t === 'showdown'; })[0].result;
    assert.strictEqual(r.betWon, { win: 30, lose: -30, tie: 0 }[r.outcome]);
    assert.strictEqual(bar.chips, 40 + r.gained + r.betWon);
    seen[r.outcome] = true;
  }
  assert.ok(seen.win && seen.lose && seen.tie);
});

t('clothes: you start in your underpants, boss pieces are won, the rest is bought once with journey cash', function () {
  const Wd = require('../js/wardrobe.js');
  const p = { sevens: {}, wardrobe: {}, wears: {} }, run = { cash: 60, over: false }; p.stash = 40;
  assert.deepStrictEqual(Wd.look(p), { hat: 'none', jacket: 'none', legs: 'none', face: 'none', boots: 'none' });
  const old = { wears: { hat: 'cap' }, wardrobe: { 'hat-cap': true } }; Wd.keepOld(old);
  assert.deepStrictEqual(Wd.look(old), { hat: 'cap', jacket: 'coat', legs: 'grey', face: 'none', boots: 'brown' }, 'an older save stays dressed');
  assert.ok(Wd.has(old, 'hat', 'bowler'));
  assert.ok(!Wd.wear(p, 'hat', 'top') && !Wd.wear(p, 'hat', 'constructor') && !Wd.wear(p, 'hat', 'sheriff'));
  assert.ok(!Wd.buy(p, null, 'hat', 'cap').ok && !Wd.buy(p, run, 'hat', 'top').ok && !Wd.buy(p, run, 'hat', 'sheriff').ok);
  assert.strictEqual(run.cash, 60);
  assert.ok(Wd.buy(p, run, 'hat', 'cap').ok);
  assert.strictEqual(run.cash, 10); assert.strictEqual(Wd.look(p).hat, 'cap');
  assert.ok(!Wd.buy(p, run, 'hat', 'cap').ok); assert.strictEqual(run.cash, 10);
  assert.ok(!Wd.buy(p, run, 'hat', 'top').ok && p.stash === 40);
  p.sevens[D.SEVEN_ORDER[0]] = { owned: true };
  assert.ok(Wd.wear(p, 'jacket', 'sheriff'));
  p.wears.boots = 'nonsense';
  assert.strictEqual(Wd.look(p).boots, 'none');
  Object.keys(Wd.ITEMS).forEach(function (s) { Object.keys(Wd.ITEMS[s]).forEach(function (id) { const on = Object.assign(Wd.look({}), { [s]: id }); assert.ok(Wd.figure(on, 4).length > 20); }); });
});

t('Dicky answers every loss, and every gloat has its own comeback', () => {
  D.QUIPS.win.forEach(q => assert.ok(D.DICKY.back[q], q));
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const t = D.dickyLine(i % 5 ? { dealer: D.QUIPS.win[i % 6], bet: i % 2 * 30, high: i % 3 === 0, drunk: i % 7 === 0 } : { over: i % 2 ? 'passout' : 'hands' });
    assert.ok(t && t.length <= 92 && !/[{}]|undefined/.test(t), t); seen.add(t);
  }
  assert.ok(seen.size > 25);
  let last = null;
  for (let i = 0; i < 200; i++) { const q = D.toastLine(Object.keys(D.DRINKS)[i % Object.keys(D.DRINKS).length]); assert.ok(q && q !== last); last = q; }
});

t('every world has its own colour, its saloons are shades of it, and its suits are easy to read', () => {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  const felts = D.WORLDS.map(w => w.bars.map((_, i) => D.saloonLook(w.id, i + 1)[0]));
  felts.forEach((row, w) => {
    assert.strictEqual(new Set(row).size, 7);
    felts.forEach((other, v) => { if (v !== w) assert.ok(dist(row[0], other[0]) > 38, 'worlds ' + (w + 1) + ' and ' + (v + 1)); });
  });
  const src = require('fs').readFileSync(__dirname + '/../js/art-cards.js', 'utf8'), rows = [...src.matchAll(/red: '(#\w+)', black: '(#\w+)', paper: '(#\w+)'/g)];
  const lum = h => rgb(h).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0), ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  assert.strictEqual(rows.length, 7);
  rows.forEach(r => { assert.ok(ratio(r[1], r[3]) >= 5, r[0]); assert.ok(ratio(r[2], r[3]) >= 11, r[0]); });
});

t('every drink has its own burp', () => {
  const src = require('fs').readFileSync(__dirname + '/../js/audio.js', 'utf8'), body = src.slice(src.indexOf('var BURPS = {'), src.indexOf('Au.BURPS'));
  const lines = Object.keys(D.DRINKS).map(id => { const m = body.match(new RegExp('^    ' + id + ': (\\[.*?\\]),? *(//.*)?$', 'm')); assert.ok(m, id); return m[1]; });
  assert.strictEqual(new Set(lines).size, lines.length);
});

t('chip tricks: bosses teach theirs, each store sells its own once, for good', () => {
  const run = runAt(2, 2, 50), p = { bottles: { '1-7': { fill: 0.5 } } }, known = () => D.TRICKS.filter(x => E.knowsTrick(p, x)).map(x => x.key);
  E.rollShop(run, P.makeRng(4));
  assert.deepStrictEqual(known(), ['shuffle', 'waterfall']);
  assert.strictEqual(E.trickForSale(p, run).key, 'serpent');
  assert.ok(E.buyTrick(p, run).ok); assert.strictEqual(run.cash, (50 - D.TRICK_COST) * 25);
  assert.strictEqual(E.trickForSale(p, run).key, 'lasso', 'then the one you missed');
  run.cash = 0; assert.ok(!E.buyTrick(p, run).ok);
  run.cash = 9999; assert.ok(E.buyTrick(p, run).ok); assert.ok(!E.buyTrick(p, run).ok, 'nothing left'); assert.strictEqual(E.trickForSale(p, run), null);
  assert.deepStrictEqual(known(), ['shuffle', 'waterfall', 'lasso', 'serpent']);
  const src = require('fs').readFileSync(__dirname + '/../js/scene3d.js', 'utf8');
  D.TRICKS.forEach(x => assert.ok(src.includes('    ' + x.key + ': function (p'), x.key));
});

t('a journey saved by any older version can be played on', () => {
  Object.entries(require('./old-saves.json')).forEach(([from, p]) => {
    const run = E.migrate(p).run, rng = P.makeRng(5);
    for (let i = 0; i < 150 && run.reachW < 4; i++) {
      const bar = new E.Bar(run, p.sevens, P.makeRng(rng.int(1e9)));
      Bot.playBar(bar, { rng: rng, drinks: 'smart', sevens: 'eager' });
      bar.finish(p);
      assert.ok(isFinite(run.cash), from);
      if (run.stage === 'wish') { E.applyBoon(run, E.wishOptions(run, rng)[0]); E.nextWorld(run); }
      if (run.stage === 'shop') { Bot.shop(run, rng); run.stage = 'map'; }
    }
    assert.ok(run.reachW >= 4, from + ' got stuck at ' + run.reachW + '-' + run.reachB);
  });
});

console.log('engine.test.js: ' + n + ' tests passed');
