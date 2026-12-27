/* A simple player used by the tests and the balance simulation.
   It only uses what a human could see: the face keys in the engine's snapshots. */
'use strict';
const P = require('../js/poker.js');
const D = require('../js/data.js');
const E = require('../js/engine.js');

const CAT = Math.pow(15, 5);

function seen(key) {
  // returns {r, s} with nulls for unknown parts, or null when the card is absent
  if (!key) return null;
  const k = key.replace('+L', '');
  const p = k.split(':');
  if (p[0] === 'F') return { r: +p[1], s: +p[2] };
  if (p[0] === 'C' || p[0] === 'G' || p[0] === 'Z') return { r: +p[1], s: null };
  if (p[0] === 'S') return { r: null, s: +p[1] };
  if (p[0] === 'D') return { dead: true };
  return { r: null, s: null };
}

function preScore(a, b) {
  const live = [a, b].filter(function (c) { return c && !c.dead; });
  if (!live.length) return -50;
  if (live.length === 1) return live[0].r ? live[0].r : 6;
  const x = live[0], y = live[1];
  if (x.r && y.r) {
    const hi = Math.max(x.r, y.r), lo = Math.min(x.r, y.r);
    let sc = hi * 2 + lo;
    if (hi === lo) sc += 30 + hi * 2;
    if (x.s !== null && x.s === y.s) sc += 6;
    const gap = hi - lo;
    if (gap > 0 && gap <= 2) sc += 4 - gap;
    return sc;
  }
  if (x.r || y.r) return (x.r || y.r) * 1.5 + 7;
  return 14;
}

const PAIRINGS = (function () {
  const out = [];
  const idx = [0, 1, 2, 3, 4, 5];
  for (let b = 1; b < 6; b++) {
    const rest = idx.filter(function (i) { return i !== 0 && i !== b; });
    for (let d = 1; d < 4; d++) {
      const rest2 = rest.filter(function (i) { return i !== rest[0] && i !== rest[d]; });
      out.push([[0, b], [rest[0], rest[d]], rest2]);
    }
  }
  return out;
})();

function arrange(bar) {
  const st = bar.snap();
  if (st.hud.noSwap) return;
  const cards = st.player.map(function (uid) { return seen(st.faces[uid]); });
  let best = null, bs = -1e9;
  PAIRINGS.forEach(function (pr) {
    const sc = pr.map(function (p) { return preScore(cards[p[0]], cards[p[1]]); }).sort(function (a, b) { return b - a; });
    const v = sc[0] + 0.6 * sc[1] + 0.2 * sc[2];
    if (v > bs) { bs = v; best = pr; }
  });
  // reach the chosen pairing by swapping slots (some swaps may be refused: locked cards)
  const want = [best[0][0], best[0][1], best[1][0], best[1][1], best[2][0], best[2][1]];
  const pos = [0, 1, 2, 3, 4, 5]; // pos[slot] = original index currently sitting there
  for (let slot = 0; slot < 6; slot++) {
    const from = pos.indexOf(want[slot]);
    if (from === slot) continue;
    const r = bar.swap(slot, from);
    if (r.ok) { const t = pos[slot]; pos[slot] = pos[from]; pos[from] = t; }
  }
}

function postScore(pair, board, street) {
  const live = pair.filter(function (c) { return c && !c.dead; });
  const vis = board.filter(function (c) { return c && c.r && c.s !== null; });
  const known = live.filter(function (c) { return c.r; });
  const fullKnown = known.length === live.length && live.every(function (c) { return c.s !== null; });
  if (!live.length) return P.evaluate(vis).score - 1;
  if (!known.length) return P.evaluate(vis).score + 0.5 * CAT * 0.4;
  let cards;
  if (fullKnown) cards = live.concat(vis);
  else {
    // ranks only: give the hole cards suits that cannot complete a flush
    cards = known.map(function (c, i) { return { r: c.r, s: 4 + i }; }).concat(vis);
  }
  const e = P.evaluate(cards.map(function (c) { return { r: c.r, s: c.s }; }));
  let sc = e.score;
  if (fullKnown && e.cat < 4) {
    const suits = [0, 0, 0, 0];
    cards.forEach(function (c) { suits[c.s]++; });
    const mine = live.some(function (c) { return suits[c.s] >= 4; });
    if (mine) sc += CAT * (street === 'flop' ? 1.2 : 0.7);
    const rs = {};
    cards.forEach(function (c) { rs[c.r] = true; });
    for (let lo = 2; lo <= 10; lo++) {
      if (rs[lo] && rs[lo + 1] && rs[lo + 2] && rs[lo + 3]) { sc += CAT * (street === 'flop' ? 0.9 : 0.5); break; }
    }
  }
  return sc;
}

function chooseDiscard(bar) {
  const st = bar.snap();
  const board = st.board.map(function (uid) { return seen(st.faces[uid]); });
  let worst = -1, ws = Infinity;
  for (let p = 0; p < 3; p++) {
    if (!st.alive[p] || st.hud.lockedPair === p) continue;
    const pair = [seen(st.faces[st.player[2 * p]]), seen(st.faces[st.player[2 * p + 1]])];
    const sc = postScore(pair, board, st.hud.street);
    if (sc < ws) { ws = sc; worst = p; }
  }
  return worst;
}

/* Drink policies: 'sober', 'random', 'smart'. */
function orderDrinks(bar, policy, rng) {
  if (policy === 'sober') return;
  const run = bar.run;
  if (policy === 'random') {
    let n = rng.int(3);
    while (n-- > 0 && !bar.over) {
      const m = bar.menu().filter(function (x) { return x.ok; });
      if (!m.length) break;
      bar.orderDrink(rng.pick(m).id);
    }
    return;
  }
  // smart: never risk a pass-out, keep a small reserve, prefer the strongest drink that fits
  const menu = bar.menu().filter(function (x) { return x.ok && x.drink.tier > 0 && x.risk === 0; });
  const behind = (bar.info.target - bar.chips) / Math.max(1, bar.handsLeft);
  const reserve = 3 * bar.info.unit + (bar.bought ? 0 : bar.info.buyMin);
  menu.sort(function (a, b) { return b.drink.mult - a.drink.mult; });
  for (let i = 0; i < menu.length; i++) {
    const m = menu[i];
    if (run.cash - m.price < reserve) continue;
    if (m.drink.tier === 3 && behind < bar.info.target * 0.15) continue;
    bar.orderDrink(m.id);
    break;
  }
}

function useSevens(bar, rng, eager) {
  if (!bar.hand) return;
  D.SEVEN_ORDER.forEach(function (id) {
    const s = bar.sevenState(id);
    if (!s.usable) return;
    if (!eager && rng() > 0.35) return;
    const h = bar.hand;
    if (id === 'cowgirl') {
      const m = h.muck.findIndex(function (x) { return x.cards.some(function (c) { return c && !c.dead; }); });
      bar.useSeven(id, { muck: m, pair: rng.pick(bar.swapPairs()) });
    } else if (id === 'jade') {
      const st = bar.snap();
      const slots = [0, 1, 2, 3, 4, 5].filter(function (i) { const c = seen(st.faces[st.player[i]]); return c && !c.dead; });
      if (slots.length) bar.useSeven(id, { slot: rng.pick(slots), rank: 14 });
    } else if (id === 'oracle') {
      const sp = h.alive.indexOf(true);
      for (let m = 0; m < h.muck.length; m++) for (let c = 0; c < 2; c++) {
        if (h.muck[m].cards[c] && !h.muck[m].cards[c].dead) { bar.useSeven(id, { muck: m, card: c, slot: 2 * sp + rng.int(2) }); return; }
      }
    } else if (id === 'muse') {
      const live = bar.liveSlots(true);
      if (live.length) bar.useSeven(id, { slot: rng.pick(live) });
    } else bar.useSeven(id, {});
  });
}

/* Play one bar to its end. Returns the bar. */
function playBar(bar, opts) {
  opts = opts || {};
  const rng = opts.rng || P.makeRng(1);
  let guard = 0;
  while (!bar.over && guard++ < 60) {
    let r = bar.startHand();
    if (!r.ok) throw new Error('startHand failed: ' + r.why);
    if (opts.onEvents) opts.onEvents(r.events);
    if (opts.sevens) useSevens(bar, rng, opts.sevens === 'eager');
    orderDrinks(bar, opts.drinks || 'sober', rng);
    if (bar.over) break;
    if (!bar.bought) {
      const u = bar.info.unit, most = bar.canBuy();
      bar.buyChips(Math.max(bar.info.buyMin, Math.min(most, bar.run.cash - (opts.drinks === 'smart' ? 25 : 6) * u)));      // drinks win more than chips do
    }
    if (bar.hand.bet < bar.blind()) bar.placeBet(bar.blind());
    r = bar.deal();
    if (!r.ok) throw new Error('deal failed: ' + r.why);
    if (opts.onEvents) opts.onEvents(r.events);
    if (opts.sevens) useSevens(bar, rng, opts.sevens === 'eager');
    if (bar.hand.summons > 0 && opts.actions) bar.summon(bar.liveSlots(true)[0], 14);
    if (opts.arrange !== false) arrange(bar);
    if (opts.bigBet && bar.canBigBet() && rng() < opts.bigBet) {
      r = bar.bigBet(rng.int(3));
      if (!r.ok) throw new Error('bigBet failed: ' + r.why);
    } else {
      if (bar.hand.mustLock) bar.lockPair(opts.randomPlay ? rng.int(3) : 0);
      r = bar.flop();
      if (!r.ok) throw new Error('flop failed: ' + r.why);
    }
    if (opts.onEvents) opts.onEvents(r.events);
    let steps = 0;
    while (bar.hand.need !== 'showdown' && steps++ < 10) {
      if (bar.hand.need === 'discard') {
        if (opts.sevens) useSevens(bar, rng, opts.sevens === 'eager');
        if (bar.hand.redraws > 0 && opts.actions && bar.canRedrawFlop()) bar.redrawFlop();
        let p = opts.randomPlay ? -1 : chooseDiscard(bar);
        if (p < 0) {
          const options = [0, 1, 2].filter(function (i) { return bar.hand.alive[i] && bar.hand.lockedPair !== i; });
          p = rng.pick(options);
        }
        r = bar.discard(p);
        if (!r.ok) throw new Error('discard failed: ' + r.why);
        if (opts.onEvents) opts.onEvents(r.events);
      } else if (bar.hand.need === 'tax') {
        const tx = bar.hand.tax;
        r = bar.run.cash >= tx.cost + 5 * bar.info.unit ? bar.payTax() : bar.giveTax(tx.slots[0]);
        if (!r.ok) throw new Error('tax failed: ' + r.why);
        if (opts.onEvents) opts.onEvents(r.events);
      } else if (bar.hand.need === 'advance') {
        r = bar.advance();
        if (!r.ok) throw new Error('advance failed: ' + r.why);
        if (opts.onEvents) opts.onEvents(r.events);
      } else throw new Error('unexpected need ' + bar.hand.need);
    }
    if (opts.sevens) useSevens(bar, rng, opts.sevens === 'eager');
    if (opts.allIn && bar.canAllIn() && rng() < opts.allIn) bar.allIn();
    r = bar.showdown();
    if (!r.ok) throw new Error('showdown failed: ' + r.why);
    if (opts.onEvents) opts.onEvents(r.events);
  }
  if (!bar.over) throw new Error('bar did not end');
  return bar;
}

/* Spend money between bars the way a sensible player would. */
const TRINKET_PRIORITY = ['rabbit', 'watch', 'rockets', 'liver', 'ledger', 'clover', 'coin', 'tooth', 'flask', 'wind', 'hat', 'ace', 'dice', 'cravat', 'still', 'sevens', 'star', 'poster', 'hands', 'deed', 'boots', 'canteen', 'mirror', 'glasses'];
function shop(run, rng) {
  E.rollShop(run, rng);
  const sh = run.shop, u = E.unit(run), keep = 8 * u;
  const order = sh.trinkets.map(function (t, i) { return { i: i, rank: TRINKET_PRIORITY.indexOf(t.id) }; }).sort(function (a, b) { return a.rank - b.rank; });
  order.forEach(function (o) { if (run.cash - sh.trinkets[o.i].cost >= keep) E.buyTrinket(run, o.i); });
  sh.tips.forEach(function (t, i) { if (t.cat <= 3 && run.cash - t.cost >= keep) E.buyTip(run, i); });
  if (run.drunk >= 5 && run.cash >= keep) E.buyCoffee(run);
}

module.exports = { seen: seen, arrange: arrange, chooseDiscard: chooseDiscard, playBar: playBar, shop: shop, orderDrinks: orderDrinks };
