/* My Lucky Card — rules engine. Pure logic, no DOM: the view replays the events it returns.
   Every event carries a snapshot (who holds which card, what each card looks like to the
   player, the HUD numbers), so the table can always be redrawn exactly as the rules see it. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? require('./poker.js') : root.MLC.Poker;
  var D = isNode ? require('./data.js') : root.MLC.Data;

  var STREET_IDX = { order: 0, arrange: 1, flop: 2, turn: 3, river: 4 };
  var REGULAR_GIMS = ['none', 'rock', 'cold', 'raid', 'smoke', 'pricey', 'three', 'stingy', 'darkturn', 'stripped', 'thief', 'watered', 'short', 'current', 'undertow', 'ferry', 'interference', 'jealousy', 'decree', 'cerberus'];
  var BOSS_GIMS = ['sheriff', 'priest', 'visitor', 'dracula', 'kraken', 'hades', 'hermes', 'dionysus', 'aphrodite', 'ares', 'apollo', 'athena', 'zeus'];
  var BOSS_NAMES = {
    sheriff: 'The Iron-Hand Sheriff', priest: 'The High Priest', visitor: 'The Visitor', dracula: 'Count Dracula',
    kraken: 'The Kraken', hades: 'Hades', hermes: 'Hermes', dionysus: 'Dionysus', aphrodite: 'Aphrodite',
    ares: 'Ares', apollo: 'Apollo', athena: 'Athena', zeus: 'Zeus'
  };
  var VIS_FLAGS = ['noSuit', 'gold', 'scramble', 'noRank', 'noRankFromFlop', 'hideFromFlop', 'hid', 'classified'];

  /* ---------------- run state ---------------- */

  /* What is in the pocket when a journey begins. */
  function startCash(mode, hangover) { return D.UNIT[1] * (mode === 'endless' ? D.MONEY.endless : D.MONEY.start / (hangover >= 2 ? 2 : 1)); }
  function newRun(mode, seed, hangover) {
    mode = mode || 'campaign';
    hangover = mode === 'campaign' ? Math.max(0, Math.min(D.HANGOVERS.length - 1, hangover | 0)) : 0;
    return {
      mode: mode, hangover: hangover, world: 1, bar: 1, reachW: 1, reachB: 1, endlessN: 1,
      money: 2, cash: startCash(mode, hangover), debt: 0, drunk: 0, trinkets: [], levels: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], boons: [],
      seed: (seed >>> 0) || ((Math.random() * 4294967296) >>> 0),
      stage: 'map', shop: null, over: false,
      stats: { hands: 0, wins: 0, drinks: 0, bars: 0, passouts: 0, best: 0, bestHand: -1 }
    };
  }
  function trinket(run, id) {
    for (var i = 0; i < run.trinkets.length; i++) if (run.trinkets[i].id === id) return run.trinkets[i];
    return null;
  }
  function has(run, id) { return !!trinket(run, id); }
  function boonCount(run, id) {
    var n = 0;
    for (var i = 0; i < run.boons.length; i++) if (run.boons[i] === id) n++;
    return n;
  }
  function pockets(run) { return D.POCKETS + boonCount(run, 'pockets'); }
  function maxDrinks(run) { return 2 + boonCount(run, 'leg'); }
  /* Is Hangover rule k in force? Old saves have no hangover field: treat as 0. */
  function hang(run, k) { return (run.hangover || 0) >= k; }
  function drunkLimit(run) { return 6 + 3 * boonCount(run, 'stomach') - (hang(run, 6) ? 2 : 0); }
  /* Chance of passing out right after a drink leaves you at this drunk level. */
  function passRisk(run, drunk) {
    var over = drunk - drunkLimit(run);
    if (over <= 0) return 0;
    return Math.min(1, over * 0.2);
  }
  /* The journey: (world, bar) is where you stand; (reachW, reachB) is the first bar not yet beaten. */
  function migrateRun(run) {
    if (run && run.reachW === undefined) { run.reachW = run.world; run.reachB = run.bar; }
    if (run && !run.money) {                    // from before $1 was one chip: the same purchasing power in the new money
      var u = unit(run);
      run.cash = Math.round((run.cash || 0) * u); run.debt = 0; run.money = 2;
      (run.trinkets || []).forEach(function (t) { t.paid = (t.paid || D.TRINKETS[t.id].cost) * u; });
      run.shop = null;
    }
    return run;
  }
  /* A whole save. Bottles that were won but not yet paid for go on the shelf: the bar's price now includes them. */
  function migrate(profile) {
    [profile.run, profile.endless, profile.past].forEach(migrateRun);
    if (profile.held) {
      profile.bottles = profile.bottles || {};
      Object.keys(profile.held).forEach(function (k) { profile.bottles[k] = blend(profile.bottles[k], profile.held[k]); });
      delete profile.held;
    }
    profile.stash = profile.stash || 0;
    return profile;
  }
  /* The small change of wherever the journey is. */
  function unit(run) { return run.mode === 'endless' ? D.endlessUnit(run.endlessN) : D.UNIT[Math.max(1, Math.min(7, run.world))]; }
  /* What the next world's money is worth: bosses and wishes pay for the road ahead. */
  function nextUnit(run) { return run.mode === 'endless' ? unit(run) : D.UNIT[Math.min(7, run.world + 1)]; }
  function isFrontier(run) { return run.world === run.reachW && run.bar === run.reachB; }
  function cleared(run, w, b) { return w < run.reachW || (w === run.reachW && b < run.reachB); }
  function canPlay(run, w, b) { return w >= 1 && w <= 7 && b >= 1 && b <= 7 && (cleared(run, w, b) || (w === run.reachW && b === run.reachB)); }
  function travel(run, w, b) {
    if (!canPlay(run, w, b)) return false;
    run.world = w; run.bar = b;
    return true;
  }
  function sevenLevel(xp) { return xp >= D.SEVEN_XP[2] ? 3 : (xp >= D.SEVEN_XP[1] ? 2 : 1); }

  function barInfo(run) {
    var w, b, g, gim, info;
    var extraHands = (has(run, 'watch') ? 1 : 0) + boonCount(run, 'night');
    if (run.mode === 'endless') {
      var n = run.endlessN;
      var r = P.makeRng((run.seed ^ Math.imul(n, 2654435761)) >>> 0);
      w = D.WORLDS[r.int(7)];
      var bossBar = n % 5 === 0;
      gim = bossBar ? r.pick(BOSS_GIMS) : r.pick(REGULAR_GIMS);
      g = D.GIMMICKS[gim];
      b = w.bars[r.int(6)];
      info = {
        mode: 'endless', world: w, worldId: w.id, barNo: Math.min(7, 1 + Math.floor((n - 1) / 3)), endlessN: n,
        name: b.name, dealer: bossBar ? BOSS_NAMES[gim] : b.dealer, gim: gim, gimName: g.name, gimText: D.cash(g.text, unit(run)),
        boss: !!g.boss, worldBoss: false, finalBoss: false,
        target: D.endlessTarget(n), hands: (gim === 'zeus' ? 10 : w.hands) + extraHands - (gim === 'short' ? 1 : 0),
        bottleKey: null, bottleName: null,
        pressure: priced(w.pressure, unit(run)), drinks: w.drinks, firstClear: true, icon: bossBar ? '\u2620\ufe0f' : w.icons[r.int(6)]
      };
      return tableOf(info, run);
    }
    migrateRun(run);
    w = D.WORLDS[run.world - 1];
    b = w.bars[run.bar - 1];
    g = D.GIMMICKS[b.gim];
    var first = !cleared(run, run.world, run.bar);
    var tgt = D.barTarget(w.id, run.bar) * (g.boss && hang(run, 1) ? 1.25 : 1) * (hang(run, 7) ? 1.25 : 1);
    info = {
      mode: 'campaign', world: w, worldId: w.id, barNo: run.bar,
      name: b.name, dealer: b.dealer, gim: b.gim, gimName: b.gimName || g.name, gimText: D.cash(g.text, unit(run)),
      boss: !!g.boss, worldBoss: run.bar === 7, finalBoss: w.id === 7 && run.bar === 7,
      target: Math.round(tgt / 10) * 10,
      hands: Math.max(2, (b.hands || w.hands) + extraHands - (b.gim === 'short' ? 1 : 0) - (hang(run, 4) ? 1 : 0)),
      bottleKey: w.id + '-' + run.bar, bottleName: b.bottle,
      pressure: priced(w.pressure, unit(run)), drinks: w.drinks, firstClear: first, icon: w.icons[run.bar - 1]
    };
    return tableOf(info, run);
  }
  function priced(p, u) { return { id: p.id, name: p.name, text: D.cash(p.text, u) }; }
  /* What every table has: a clock, small change, and how many chips you may buy. */
  function tableOf(info, run) {
    function ten(n) { return Math.max(10, Math.round(n / 10) * 10); }
    info.seconds = D.arrangeSeconds(info);
    info.unit = unit(run);
    info.buyMin = ten(info.target * D.MONEY.tableMin); info.buyMax = ten(info.target * D.MONEY.tableMax);
    return info;
  }
  /* Too poor to sit down? The barkeeper lends enough for one table. Losing again never makes the debt bigger than that. */
  function lend(run, info) {
    if (run.cash >= info.buyMin + 2 * info.unit) return 0;
    var full = D.MONEY.loan * info.unit, n = full - run.cash;
    run.cash = full; run.debt = Math.min(full, (run.debt || 0) + n);
    return n;
  }

  /* ---------------- one bar ---------------- */

  function Bar(run, sevens, rng, opts) {
    this.run = run;
    this.sevens = sevens || {};
    this.allSevens = !!(opts && opts.allSevens) || run.mode === 'endless';
    this.rng = rng || P.makeRng((Math.random() * 4294967296) >>> 0);
    this.info = barInfo(run);
    this.loan = lend(run, this.info);
    this.chips = 0;
    this.bought = 0;
    this.handsTotal = this.info.hands;
    this.handsLeft = this.info.hands;
    this.handNo = 0;
    this.drankAlcohol = false;
    this.freeDrinkUsed = false;
    this.legendaryUsed = false;
    this.windUsed = false;
    this.allInUsed = false;
    this.bigBetUsed = false;
    this.abilities = (opts && opts.abilities) || {};
    if (run.mode === 'endless') this.abilities.bigBet = true;
    this.sevenUses = {};
    this.bloodDebt = 1;
    this.rites = 0;
    this.over = null;
    this.overReason = null;
    this.hand = null;
    this.uid = 0;
  }

  Bar.prototype.gim = function (id) {
    var h = this.hand;
    if (h && h.forget) return false;
    return this.info.gim === id || !!(h && h.borrow === id);
  };
  Bar.prototype.pressure = function (id) {
    return !!this.info.pressure && this.info.pressure.id === id;
  };

  Bar.prototype.muckValue = function () {
    var h = this.hand, v = 0;
    if (!h) return 0;
    h.muck.forEach(function (m) { m.cards.forEach(function (c) { if (c && !c.dead) v += P.chipValue(c.r); }); });
    return v;
  };

  Bar.prototype.hud = function () {
    var h = this.hand, run = this.run, mult = 1, unknown = false;
    if (h) h.mults.forEach(function (m) { if (m.hidden) unknown = true; else mult *= m.m; });
    return {
      cash: run.cash, drunk: run.drunk, limit: drunkLimit(run), chips: this.chips, target: this.info.target, bought: this.bought, debt: run.debt || 0,
      handsLeft: this.handsLeft, handsTotal: this.handsTotal, handNo: this.handNo,
      street: h ? h.street : null, need: h ? h.need : null, drinks: h ? h.drinks.slice() : [],
      mult: mult, multUnknown: unknown, muck: this.muckValue(), raise: h ? h.raise : 0,
      broke: !!(h && h.broke), allIn: !!(h && h.allIn), borrow: h ? h.borrow : null,
      lockedPair: h ? h.lockedPair : -1, tax: h ? h.tax : null, mustLock: !!(h && h.mustLock), noSwap: !!(h && h.noSwap), bigBet: !!(h && h.bigBet)
    };
  };

  /* What the player can see of one of their own cards (also used for the muck). */
  Bar.prototype.pface = function (c) {
    var h = this.hand, si = STREET_IDX[h.street];
    if (c.dead) return 'D:' + c.dead;
    var lock = c.locked && !h.revealAll ? '+L' : '';
    if (h.revealAll) return 'F:' + c.r + ':' + c.s;
    var nv = h.nightVision === h.street;
    if (!nv) {
      if (c.beamed) return 'A';
      if (!c.revealed) {
        if (c.classified) return 'X' + lock;
        if (c.hid) return 'H' + lock;
        if (c.hideFromFlop && si >= 2) return 'H' + lock;
      }
    }
    var r = c.r, s = c.s;
    if (c.fake && !nv) { r = c.fake.r; s = c.fake.s; }
    if (nv) return 'F:' + r + ':' + s + lock;
    var hideRank = c.noRank || (c.noRankFromFlop && si >= 2);
    if (c.scramble) return hideRank ? 'H' + lock : 'Z:' + r + lock;
    if (c.gold) return hideRank ? 'H' + lock : 'G:' + r + lock;
    if (c.noSuit) return hideRank ? 'H' + lock : 'C:' + r + ':' + (P.isRed(s) ? 'r' : 'b') + lock;
    if (hideRank) return 'S:' + s + lock;
    return 'F:' + r + ':' + s + lock;
  };
  /* Discards lie face-down. They turn up only while the Oracle looks through them,
     or when a drink says they surface (Abyssal Rum). */
  Bar.prototype.mface = function (c) {
    var h = this.hand;
    if (h.muckPeek || c.revealed) return this.pface(c);
    return 'B';
  };
  Bar.prototype.peekMuck = function (on) {
    var h = this.hand;
    if (!h) return this.fail();
    h.muckPeek = !!on;
    return { ok: true, events: [this.ev('sync', {})] };
  };
  Bar.prototype.bface = function (c) {
    var h = this.hand, si = STREET_IDX[h.street];
    if (h.revealAll || h.nightVision === h.street) return 'F:' + c.r + ':' + c.s;
    if (c.hidUntil === 'turn' && si < 3) return 'B';
    if (c.hidUntil === 'river' && si < 4) return 'B';
    if (c.noRankUntil === 'turn' && si < 3) return 'S:' + c.s;
    return 'F:' + c.r + ':' + c.s;
  };
  Bar.prototype.dface = function (c) {
    var h = this.hand, si = STREET_IDX[h.street];
    if (h.revealAll || c.shown || (h.telepathy && si < 3)) return 'F:' + c.r + ':' + c.s;
    return 'B';
  };

  /* A plain-English read of a pair, using only what the player can actually see. */
  Bar.prototype.pairHint = function (p) {
    var h = this.hand, self = this;
    if (!h || !h.alive[p] || h.street === 'order') return null;
    var live = [h.player[2 * p], h.player[2 * p + 1]].filter(function (c) { return c && !c.dead; });
    var shown = [];
    for (var i = 0; i < live.length; i++) {
      var f = this.pface(live[i]).replace('+L', '');
      if (f.charAt(0) !== 'F') return { text: '?', cat: -1 };
      var parts = f.split(':');
      shown.push({ r: +parts[1], s: +parts[2] });
    }
    var vis = [];
    h.board.forEach(function (b) {
      var f = self.bface(b);
      if (f.charAt(0) === 'F') vis.push(b);
    });
    if (!shown.length && !vis.length) return { text: 'No cards', cat: -1 };
    var e = P.evaluate(shown.concat(vis));
    var text = e.name;
    if (!vis.length && shown.length === 2 && shown[0].s === shown[1].s) text += ' · suited';
    return { text: text, cat: e.cat };
  };

  Bar.prototype.snap = function () {
    var h = this.hand, self = this;
    var st = { hud: this.hud() };
    if (!h) return st;
    var uid = function (c) { return c ? c.uid : null; };
    st.player = h.player.map(uid);
    st.alive = h.alive.slice();
    st.dealer = h.dealer.groups.map(function (g) { return g.map(uid); });
    st.dealerPairs = !h.dealer.any;
    st.board = h.board.map(uid);
    st.muck = h.muck.map(function (m) { return m.cards.map(uid); });
    st.faces = {};
    h.player.forEach(function (c) { if (c) st.faces[c.uid] = self.pface(c); });
    h.muck.forEach(function (m) { m.cards.forEach(function (c) { if (c) st.faces[c.uid] = self.mface(c); }); });
    h.board.forEach(function (c) { st.faces[c.uid] = self.bface(c); });
    h.dealer.groups.forEach(function (g) { g.forEach(function (c) { st.faces[c.uid] = self.dface(c); }); });
    st.hints = [0, 1, 2].map(function (p) { return self.pairHint(p); });
    return st;
  };
  Bar.prototype.ev = function (t, data) {
    var e = { t: t, st: this.snap() };
    if (data) for (var k in data) e[k] = data[k];
    return e;
  };
  Bar.prototype.fail = function (why) { return { ok: false, why: why || 'not now', events: [] }; };

  Bar.prototype.charge = function (amount, label, evs) {
    var run = this.run, h = this.hand;
    if (amount <= 0) return;
    if (run.cash >= amount) {
      run.cash -= amount;
      evs.push(this.ev('pay', { amount: amount, label: label }));
    } else {
      run.cash = 0;
      h.broke = true;
      evs.push(this.ev('pay', { amount: amount, label: label, broke: true }));
    }
  };

  Bar.prototype.inPlayIds = function () {
    var h = this.hand, ids = {};
    var add = function (c) { if (c && c.id >= 0) ids[c.id] = true; };
    h.player.forEach(add);
    h.board.forEach(add);
    h.muck.forEach(function (m) { m.cards.forEach(add); });
    h.dealer.groups.forEach(function (g) { g.forEach(add); });
    return ids;
  };
  Bar.prototype.draw = function () {
    var h = this.hand;
    if (!h.deck.length) {
      var used = this.inPlayIds();
      h.deck = this.rng.shuffle(P.fullDeckIds().filter(function (id) { return !used[id]; }));
    }
    var id = h.deck.pop();
    return { uid: ++this.uid, id: id, r: P.idRank(id), s: P.idSuit(id) };
  };
  Bar.prototype.drawRank = function (rank) {
    var h = this.hand, idxs = [];
    for (var i = 0; i < h.deck.length; i++) if (P.idRank(h.deck[i]) === rank) idxs.push(i);
    if (!idxs.length) return null;
    var k = this.rng.pick(idxs), id = h.deck.splice(k, 1)[0];
    return { uid: ++this.uid, id: id, r: P.idRank(id), s: P.idSuit(id) };
  };

  function copyFlags(from, to) {
    VIS_FLAGS.forEach(function (f) { if (from[f]) to[f] = from[f]; });
  }
  function clearFlags(c) {
    VIS_FLAGS.forEach(function (f) { delete c[f]; });
    delete c.fake; delete c.locked; delete c.beamed; delete c.revealed;
  }

  /* ---- hand lifecycle ---- */

  Bar.prototype.startHand = function () {
    if (this.over) return this.fail('bar over');
    if (this.hand && this.hand.need !== 'done') return this.fail('hand in progress');
    var h = this.hand = {
      no: this.handNo + 1, street: 'order', need: 'order', drinks: [], alcohol: false, mults: [], fx: {},
      forget: false, broke: false, player: [], alive: [true, true, true],
      dealer: { groups: [[]], any: true }, board: [], muck: [], deck: [], borrow: null, raise: 0, allIn: false, bet: 0,
      lockedPair: -1, mustLock: false, noSwap: false, summons: 0, redraws: 0, telepathy: false,
      nightVision: null, revealAll: false, result: null
    };
    if (this.info.gim === 'zeus') h.borrow = this.rng.pick(D.ZEUS_BORROWS);
    var evs = [this.ev('handStart', { no: h.no, borrow: h.borrow })];
    if (this.info.gim === 'decree') {
      h.decree = this.rng.int(4);
      evs.push(this.ev('toast', { msg: 'Royal Decree: your <b>' + P.SUIT_CHARS[h.decree] + '</b> cards count one rank lower this hand.', tone: 'boss' }));
    }
    if (this.info.gim === 'cerberus') {
      h.guard = this.rng.int(4);
      evs.push(this.ev('toast', { msg: 'Cerberus guards <b>' + P.SUIT_CHARS[h.guard] + '</b>: win with one of yours in play and the hand pays half.', tone: 'boss' }));
    }
    return { ok: true, events: evs };
  };

  Bar.prototype.drinkPrice = function (id) {
    var d = D.DRINKS[id];
    if (d.tier === 0) return D.DRINK_BASE_COST[0] * this.info.unit;
    var c = D.DRINK_BASE_COST[d.tier];
    if (this.info.gim === 'pricey') c *= 2;
    c -= 2 * boonCount(this.run, 'tongue');
    if (hang(this.run, 3)) c += 1;
    if (c < 1) c = 1;
    if (has(this.run, 'flask') && !this.freeDrinkUsed) c = 0;
    return c * this.info.unit;
  };
  /* What a drink's multiplier is really worth at this table (trinkets and dealer tricks included). */
  Bar.prototype.effMult = function (id, base) {
    var m = base === undefined ? D.DRINKS[id].mult : base;
    if (has(this.run, 'liver')) m += 0.5;
    if (this.gim('dionysus') || this.gim('watered')) m = 1 + (m - 1) / 2;
    return Math.round(m * 100) / 100;
  };
  Bar.prototype.drunkGain = function (id) {
    var d = D.DRINKS[id];
    if (d.tier === 0) return d.drunk;
    return d.drunk * (this.gim('dionysus') ? 2 : 1);
  };
  Bar.prototype.canOrder = function (id) {
    var h = this.hand, d = D.DRINKS[id];
    if (!h || h.need !== 'order') return { ok: false, why: 'Order before the deal.' };
    if (!d) return { ok: false, why: 'Not on the menu.' };
    if (id !== 'water' && this.info.drinks.indexOf(id) < 0) return { ok: false, why: 'Not served here.' };
    if (h.drinks.length >= maxDrinks(this.run)) return { ok: false, why: 'That is your limit for one hand.' };
    if (d.tier === 4 && this.legendaryUsed) return { ok: false, why: 'One serving per bar.' };
    if (this.run.cash < this.drinkPrice(id)) return { ok: false, why: 'Not enough money.' };
    if (!this.bought && this.run.cash - this.drinkPrice(id) < this.info.buyMin) return { ok: false, why: 'Then you could not buy any chips.' };
    return { ok: true };
  };
  Bar.prototype.menu = function () {
    var self = this, run = this.run;
    return this.info.drinks.concat(['water']).map(function (id) {
      var d = D.DRINKS[id], chk = self.canOrder(id);
      var after = Math.max(0, run.drunk + self.drunkGain(id));
      return { id: id, drink: d, price: self.drinkPrice(id), ok: chk.ok, why: chk.why || '', gain: self.drunkGain(id), risk: d.tier > 0 ? passRisk(run, after) : 0, mult: d.tier > 0 ? self.effMult(id) : 1 };
    });
  };

  Bar.prototype.lose = function (reason, evs) {
    this.over = 'lost';
    this.overReason = reason;
    if (this.hand) this.hand.need = 'done';
    evs.push(this.ev('barLost', { reason: reason }));
    return { ok: true, events: evs };
  };

  /* Pocket money into chips, up to the table's maximum for the night. */
  Bar.prototype.canBuy = function () { return Math.max(0, Math.min(this.info.buyMax - this.bought, this.run.cash)); };
  Bar.prototype.buyChips = function (n) {
    var h = this.hand;
    if (!h || h.need !== 'order') return this.fail('Buy chips before the deal.');
    n = Math.min(this.canBuy(), Math.floor(+n || 0));
    if (n < (this.bought ? 1 : this.info.buyMin)) return this.fail(this.bought ? 'That is all the chips this table sells you.' : 'The least you can buy is ' + D.dollars(this.info.buyMin) + '.');
    this.run.cash -= n; this.bought += n; this.chips += n;
    return { ok: true, events: [] };
  };

  /* Stake your chips on the next hand: won = doubled, lost = gone, push = returned. */
  Bar.prototype.placeBet = function (n) {
    var h = this.hand;
    if (!h || h.need !== 'order') return this.fail('Bet before the deal.');
    h.bet = Math.max(0, Math.min(this.chips, Math.floor(+n || 0)));
    return { ok: true, events: [] };
  };

  Bar.prototype.orderDrink = function (id) {
    var chk = this.canOrder(id);
    if (!chk.ok) return this.fail(chk.why);
    var d = D.DRINKS[id], h = this.hand, run = this.run, evs = [];
    var price = this.drinkPrice(id);
    if (d.tier > 0 && price === 0 && has(run, 'flask') && !this.freeDrinkUsed) this.freeDrinkUsed = true;
    run.cash -= price;
    h.drinks.push(id);
    if (d.tier === 4) this.legendaryUsed = true;
    if (d.tier > 0) {
      run.drunk += this.drunkGain(id);
      h.alcohol = true;
      this.drankAlcohol = true;
      var st = trinket(run, 'still');
      if (st) st.n = (st.n || 0) + 1;
      run.stats.drinks++;
      var risk = passRisk(run, run.drunk);
      evs.push(this.ev('drink', { id: id, price: price, risk: risk }));
      if (risk > 0 && this.rng() < risk) return this.lose('passout', evs);
    } else {
      run.drunk = Math.max(0, run.drunk + d.drunk);
      evs.push(this.ev('drink', { id: id, price: price, risk: 0 }));
    }
    return { ok: true, events: evs };
  };

  Bar.prototype.collectFx = function () {
    var h = this.hand, fx = {}, run = this.run;
    var dbl = this.gim('dionysus') ? 2 : 1;
    var cheapest = this.info.drinks[0];
    h.drinks.forEach(function (id) {
      var d = D.DRINKS[id];
      if (!d.fx) return;
      if (id === cheapest && has(run, 'glasses')) return;
      for (var k in d.fx) {
        var v = d.fx[k];
        if (typeof v === 'number') {
          if (k === 'hide' || k === 'illusion' || k === 'lock' || k === 'abduct') v *= dbl;
          fx[k] = (fx[k] || 0) + v;
        } else fx[k] = true;
      }
    });
    if (fx.hide && has(run, 'hands')) fx.hide = Math.max(0, fx.hide - 1);
    return fx;
  };
  Bar.prototype.rollSnake = function () {
    var roll = this.rng() * 100, acc = 0;
    for (var i = 0; i < D.SNAKE_OIL_TABLE.length; i++) {
      acc += D.SNAKE_OIL_TABLE[i][1];
      if (roll < acc) return D.SNAKE_OIL_TABLE[i][0];
    }
    return 2;
  };

  Bar.prototype.liveSlots = function (onlyAlivePairs) {
    var h = this.hand, out = [];
    for (var i = 0; i < 6; i++) {
      var c = h.player[i];
      if (!c || c.dead) continue;
      if (onlyAlivePairs && !h.alive[i >> 1]) continue;
      out.push(i);
    }
    return out;
  };
  Bar.prototype.pickSlots = function (n, filter) {
    var self = this, h = this.hand;
    var slots = this.liveSlots(true).filter(function (i) { return !filter || filter(h.player[i]); });
    this.rng.shuffle(slots);
    return slots.slice(0, Math.min(n, slots.length));
  };
  Bar.prototype.dealerCards = function () {
    var out = [];
    this.hand.dealer.groups.forEach(function (g) { g.forEach(function (c) { out.push(c); }); });
    return out;
  };
  Bar.prototype.dealerRemoveBest = function () {
    var h = this.hand, best = null, bg = null;
    h.dealer.groups.forEach(function (g) { g.forEach(function (c) { if (!best || c.r > best.r) { best = c; bg = g; } }); });
    if (!best) return null;
    bg.splice(bg.indexOf(best), 1);
    return best;
  };

  /* The least you must bet before the deal: 2% of the bottle's price. With fewer chips you put in what you have; with none you play for free. */
  Bar.prototype.blind = function () { return Math.min(this.chips, Math.max(1, Math.round(this.info.target * 0.02))); };
  /* What this world charges for sitting down to a hand. */
  Bar.prototype.tableFee = function () {
    return this.info.unit * (this.pressure('tab') ? D.tabCost(this.info.barNo) : this.pressure('toll') ? Math.pow(2, this.handNo) : 0);
  };
  Bar.prototype.deal = function () {
    var h = this.hand;
    if (!h || h.need !== 'order') return this.fail();
    if (!this.bought) return this.fail('Buy some chips first.');
    if (h.bet < this.blind()) return this.fail('Put in your blind first: ' + this.blind() + ' chips.');
    var evs = [], self = this, run = this.run, rng = this.rng, i;
    if (this.pressure('tab')) this.charge(this.tableFee(), 'Bar tab', evs);
    if (this.pressure('toll')) this.charge(this.tableFee(), "Charon's toll", evs);

    var fx = h.fx = this.collectFx();
    if (fx.forget) h.forget = true;
    h.drinks.forEach(function (id) {
      var d = D.DRINKS[id];
      if (d.tier === 0) return;
      var hidden = !!(d.fx && d.fx.randomMult);
      h.mults.push({ id: id, name: d.name, m: self.effMult(id, hidden ? self.rollSnake() : d.mult), hidden: hidden });
    });

    h.deck = rng.shuffle(P.fullDeckIds(this.gim('stripped') ? 6 : 2));
    for (i = 0; i < 6; i++) h.player.push(this.draw());
    var groups = [], any = true, g;
    if (this.gim('kraken')) { any = false; for (i = 0; i < 4; i++) groups.push([this.draw(), this.draw()]); }
    else if (this.gim('apollo')) { any = false; for (i = 0; i < 2; i++) groups.push([this.draw(), this.draw()]); }
    else if (this.gim('three')) groups.push([this.draw(), this.draw(), this.draw()]);
    else groups.push([this.draw(), this.draw()]);
    h.dealer = { groups: groups, any: any };

    // what the drinks do to your eyes
    h.player.forEach(function (c) {
      if (fx.noSuit) c.noSuit = true;
      if (fx.gold) c.gold = true;
      if (fx.scramble) c.scramble = true;
      if (fx.noRank) c.noRank = true;
      if (fx.noRankFromFlop) c.noRankFromFlop = true;
      if (fx.hideFromFlop) c.hideFromFlop = true;
    });
    if (fx.hide) this.pickSlots(fx.hide).forEach(function (s) { h.player[s].hid = true; });
    if (fx.abduct) this.pickSlots(fx.abduct, function (c) { return !c.hid; }).forEach(function (s) { h.player[s].beamed = true; });
    if (fx.illusion) this.pickSlots(fx.illusion, function (c) { return !c.hid && !c.beamed; }).forEach(function (s) {
      var c = h.player[s], fr, fs;
      do { fr = 2 + rng.int(13); fs = rng.int(4); } while (fr === c.r && fs === c.s);
      c.fake = { r: fr, s: fs };
    });
    if (fx.lock) this.pickSlots(fx.lock, function (c) { return !c.beamed; }).forEach(function (s) { h.player[s].locked = true; });
    if (this.gim('cold')) this.pickSlots(1, function (c) { return !c.locked && !c.beamed; }).forEach(function (s) { h.player[s].locked = true; });
    if (fx.shuffle) h.noSwap = true;
    if (fx.lockPair) h.mustLock = true;
    if (fx.summon) h.summons = 1;
    if (fx.redrawFlop) h.redraws = 1;
    if (fx.telepathy) h.telepathy = true;
    if (this.pressure('sweep')) {
      var n = Math.min(2, Math.floor((this.handNo + 1) / 2));
      if (n > 0) this.pickSlots(n, function (c) { return !c.hid && !c.beamed; }).forEach(function (s) { h.player[s].classified = true; });
    }
    if (has(run, 'mirror')) { var dc = this.dealerCards(); if (dc.length) dc[0].shown = true; }

    h.street = 'arrange';
    h.need = 'arrange';
    evs.push(this.ev('deal', {}));

    // things that physically change the deal
    if (this.gim('aphrodite')) {
      var ds = this.pickSlots(1);
      if (ds.length) {
        var gone = h.player[ds[0]];
        var goneSeen = this.pface(gone).charAt(0) === 'F' && !gone.fake;
        clearFlags(gone);
        gone.shown = goneSeen;
        h.dealer.groups[0].push(gone);
        h.player[ds[0]] = { uid: ++this.uid, id: -1, r: 0, s: 0, dead: 'defected' };
        evs.push(this.ev('defect', { slot: ds[0] }));
      }
    }
    if (this.pressure('air')) {
      var drown = Math.min(3, this.handNo);
      if (drown > 0) {
        this.pickSlots(drown).forEach(function (s) { h.player[s].dead = 'drowned'; });
        evs.push(this.ev('kill', { reason: 'air', count: drown }));
      }
    }
    if (fx.stealHigh) {
      var mine = this.liveSlots(true).filter(function (s) { return !h.player[s].beamed; });
      mine.sort(function (a, b) { return h.player[a].r - h.player[b].r; });
      var theirs = this.dealerCards().sort(function (a, b) { return b.r - a.r; });
      if (mine.length && theirs.length) this.exchange(mine[0], theirs[0], 'kiss', evs);
    }
    if (fx.forget) {
      var grp = h.dealer.groups[0];
      if (grp.length) { grp.splice(rng.int(grp.length), 1); evs.push(this.ev('dealerLose', { reason: 'lethe' })); }
    }
    return { ok: true, events: evs };
  };

  /* Swap one of your cards with one of the dealer's. */
  Bar.prototype.exchange = function (slot, dealerCard, reason, evs) {
    var h = this.hand, mine = h.player[slot];
    var wasSeen = this.pface(mine).charAt(0) === 'F';
    var grp = null;
    h.dealer.groups.forEach(function (g) { if (g.indexOf(dealerCard) >= 0) grp = g; });
    if (!grp) return;
    copyFlags(mine, dealerCard);
    delete dealerCard.shown;
    var lockedFlag = mine.locked;
    clearFlags(mine);
    mine.shown = wasSeen;
    if (lockedFlag) dealerCard.locked = true;
    grp[grp.indexOf(dealerCard)] = mine;
    h.player[slot] = dealerCard;
    evs.push(this.ev('exchange', { slot: slot, reason: reason }));
  };

  Bar.prototype.swap = function (a, b) {
    var h = this.hand;
    if (!h || h.need !== 'arrange') return this.fail();
    if (h.noSwap) return this.fail('Your cards are shuffled. No arranging this hand.');
    if (a === b || a < 0 || b < 0 || a > 5 || b > 5) return this.fail();
    var ca = h.player[a], cb = h.player[b];
    if (!ca || !cb) return this.fail();
    if (ca.locked || cb.locked) return this.fail('That card is locked in place.');
    if (ca.beamed || cb.beamed) return this.fail('That card is not here right now.');
    h.player[a] = cb; h.player[b] = ca;
    return { ok: true, events: [this.ev('swapSlots', { a: a, b: b, reason: 'you' })] };
  };

  Bar.prototype.lockPair = function (p) {
    var h = this.hand;
    if (!h || h.need !== 'arrange' || !h.mustLock) return this.fail();
    if (p < 0 || p > 2) return this.fail();
    h.lockedPair = p;
    return { ok: true, events: [this.ev('lockPair', { pair: p })] };
  };

  Bar.prototype.driftSwap = function (reason, evs) {
    var h = this.hand, rng = this.rng;
    var alive = [0, 1, 2].filter(function (p) { return h.alive[p]; });
    if (alive.length < 2) return;
    rng.shuffle(alive);
    var movable = function (p) {
      return [2 * p, 2 * p + 1].filter(function (s) { var c = h.player[s]; return c && !c.locked && !c.beamed; });
    };
    var ma = movable(alive[0]), mb = movable(alive[1]);
    if (!ma.length || !mb.length) return;
    var a = rng.pick(ma), b = rng.pick(mb);
    var t = h.player[a]; h.player[a] = h.player[b]; h.player[b] = t;
    evs.push(this.ev('swapSlots', { a: a, b: b, reason: reason }));
  };
  Bar.prototype.hermesSwap = function (evs) {
    var h = this.hand;
    var s = this.pickSlots(1, function (c) { return !c.beamed; });
    if (!s.length) return;
    var old = h.player[s[0]], nc = this.draw();
    copyFlags(old, nc);
    if (old.locked) nc.locked = true;
    h.player[s[0]] = nc;
    evs.push(this.ev('replace', { slot: s[0], reason: 'hermes' }));
  };
  Bar.prototype.draculaDrain = function (evs) {
    var h = this.hand;
    var mine = this.liveSlots(true).filter(function (s) { return !h.player[s].beamed; });
    if (!mine.length) return;
    mine.sort(function (a, b) { return h.player[b].r - h.player[a].r; });
    var theirs = this.dealerCards().sort(function (a, b) { return a.r - b.r; });
    if (!theirs.length) return;
    this.exchange(mine[0], theirs[0], 'drain', evs);
  };
  Bar.prototype.zeusBolt = function (evs) {
    var h = this.hand;
    var s = this.pickSlots(1);
    if (!s.length) return;
    h.player[s[0]].dead = 'burned';
    evs.push(this.ev('kill', { slot: s[0], reason: 'bolt' }));
  };

  Bar.prototype.streetStart = function (evs) {
    var h = this.hand;
    if (h.fx.streetCost) this.charge(h.fx.streetCost * this.info.unit, "Charon's Toll", evs);
    if (this.gim('ares')) { h.raise += 30; evs.push(this.ev('toast', { msg: 'Ares raises the pot: +30', tone: 'boss' })); }
    if (h.street === 'river') return;
    if (h.street === 'flop' && this.gim('rock')) this.driftSwap('rock', evs);
    if (h.street === 'flop' && this.gim('current')) this.boardSwap(this.lowestBoard(), false, 'current', evs);
    if (h.street === 'turn' && this.gim('interference')) this.boardSwap(this.rng.int(h.board.length), true, 'interference', evs);
    if (h.street === 'turn' && this.gim('undertow')) this.replaceLowest('undertow', evs);
    if (h.fx.drift) this.driftSwap('drift', evs);
    if (this.gim('hermes')) this.hermesSwap(evs);
    if (this.gim('dracula')) this.draculaDrain(evs);
    if (h.street === 'flop' && this.info.gim === 'zeus' && !h.forget) this.zeusBolt(evs);
  };
  Bar.prototype.lowestBoard = function () {
    var b = this.hand.board, k = 0;
    for (var i = 1; i < b.length; i++) if (b[i].r < b[k].r) k = i;
    return k;
  };
  /* Swap a community card for a fresh one; hidden ones stay face-down until the river. */
  Bar.prototype.boardSwap = function (k, hide, reason, evs) {
    var h = this.hand, old = h.board[k], nc = this.draw();
    if (!old) return;
    if (old.noRankUntil) nc.noRankUntil = old.noRankUntil;
    if (hide) nc.hidUntil = 'river';
    h.board[k] = nc;
    evs.push(this.ev('boardSwap', { idx: k, reason: reason }));
  };
  Bar.prototype.replaceLowest = function (reason, evs) {
    var h = this.hand;
    var mine = this.liveSlots(true).filter(function (s) { return !h.player[s].beamed; });
    if (!mine.length) return;
    mine.sort(function (a, b) { return h.player[a].r - h.player[b].r; });
    var old = h.player[mine[0]], nc = this.draw();
    copyFlags(old, nc);
    if (old.locked) nc.locked = true;
    h.player[mine[0]] = nc;
    evs.push(this.ev('replace', { slot: mine[0], reason: reason }));
  };

  /* Divine Tax (High Priest) and Strategic Omniscience (Athena): pay or give up a card. */
  Bar.prototype.startTax = function (by, slots, then, evs) {
    var h = this.hand;
    if (!slots.length) return false;
    h.tax = { by: by, slots: slots, cost: 3 * this.info.unit, then: then };
    h.need = 'tax';
    evs.push(this.ev('tax', { by: by, slots: slots }));
    return true;
  };
  Bar.prototype.endTax = function (evs) {
    var h = this.hand;
    h.need = h.tax.then;
    h.tax = null;
    evs.push(this.ev('sync', {}));
    return { ok: true, events: evs };
  };
  Bar.prototype.payTax = function () {
    var h = this.hand;
    if (!h || h.need !== 'tax') return this.fail();
    if (this.run.cash < h.tax.cost) return this.fail('Not enough money. Give a card up instead.');
    this.run.cash -= h.tax.cost;
    return this.endTax([this.ev('pay', { amount: h.tax.cost, label: h.tax.by === 'priest' ? 'Divine Tax' : "Athena's price" })]);
  };
  Bar.prototype.giveTax = function (slot) {
    var h = this.hand;
    if (!h || h.need !== 'tax') return this.fail();
    if (slot === undefined && h.tax.slots.length === 1) slot = h.tax.slots[0];
    if (h.tax.slots.indexOf(slot) < 0) return this.fail('Pick one of the cards she named.');
    h.player[slot].dead = 'taxed';
    return this.endTax([this.ev('kill', { slot: slot, reason: 'tax' })]);
  };

  Bar.prototype.doDiscard = function (p, reason, evs) {
    var h = this.hand;
    h.alive[p] = false;
    var cs = [h.player[2 * p], h.player[2 * p + 1]];
    h.player[2 * p] = h.player[2 * p + 1] = null;
    if (h.fx.revealOnDiscard) cs.forEach(function (c) { if (c) c.revealed = true; });
    h.muck.push({ pair: p, cards: cs, street: h.street });
    if (h.lockedPair === p) h.lockedPair = -1;
    evs.push(this.ev('discard', { pair: p, reason: reason }));
    if (has(this.run, 'coin')) this.rites++;
    if (this.gim('sheriff')) this.charge(3 * this.info.unit, "The Sheriff's fine", evs);
  };

  Bar.prototype.strongestPair = function () {
    var h = this.hand, best = -1, bs = -1;
    for (var p = 0; p < 3; p++) {
      if (!h.alive[p]) continue;
      var cs = [h.player[2 * p], h.player[2 * p + 1]].filter(function (c) { return c && !c.dead; });
      var sc = P.evaluate(cs.concat(h.board)).score;
      if (sc > bs) { bs = sc; best = p; }
    }
    return best;
  };

  Bar.prototype.flop = function () {
    var h = this.hand;
    if (!h || h.need !== 'arrange') return this.fail();
    if (h.mustLock && h.lockedPair < 0) return this.fail('Announce your showdown pair first.');
    var evs = [], i;
    for (i = 0; i < 3; i++) {
      var c = this.draw();
      if (h.fx.flopBlur) c.noRankUntil = 'turn';
      h.board.push(c);
    }
    if (this.gim('smoke')) this.rng.pick(h.board).hidUntil = 'turn';
    h.street = 'flop';
    evs.push(this.ev('board', { street: 'flop' }));
    this.streetStart(evs);
    var auto = false;
    var alive = [0, 1, 2].filter(function (p) { return h.alive[p]; });
    if (alive.length <= 1) auto = true;
    else if (h.fx.randomKill) {
      this.doDiscard(this.rng.pick(alive), 'styx', evs);
      auto = true;
    }
    h.need = auto ? 'advance' : 'discard';
    if (this.gim('priest')) {
      var mine = this.liveSlots(true).filter(function (s) { return !h.player[s].beamed; });
      mine.sort(function (a, b) { return h.player[b].r - h.player[a].r; });
      if (this.startTax('priest', mine.slice(0, 1), h.need, evs)) return { ok: true, events: evs };
    }
    if (auto) evs.push(this.ev('sync', {}));
    return { ok: true, events: evs };
  };

  Bar.prototype.discard = function (p) {
    var h = this.hand;
    if (!h || h.need !== 'discard') return this.fail();
    if (p < 0 || p > 2 || !h.alive[p]) return this.fail();
    if (h.lockedPair === p) return this.fail('You announced that pair. It stays.');
    var evs = [];
    this.doDiscard(p, 'you', evs);
    h.need = 'advance';
    evs.push(this.ev('sync', {}));
    return { ok: true, events: evs };
  };

  Bar.prototype.advance = function () {
    var h = this.hand;
    if (!h || h.need !== 'advance') return this.fail();
    var evs = [], c = this.draw();
    if (h.street === 'flop') {
      if (this.gim('darkturn')) c.hidUntil = 'river';
      h.board.push(c);
      h.street = 'turn';
      evs.push(this.ev('board', { street: 'turn' }));
      this.streetStart(evs);
      h.need = h.alive.filter(Boolean).length > 1 ? 'discard' : 'advance';
      if (this.gim('athena')) {
        var sp = this.strongestPair();
        var named = sp < 0 ? [] : [2 * sp, 2 * sp + 1].filter(function (s) { var pc = h.player[s]; return pc && !pc.dead && !pc.beamed; });
        if (this.startTax('athena', named, h.need, evs)) return { ok: true, events: evs };
      }
    } else {
      h.board.push(c);
      h.street = 'river';
      h.player.forEach(function (pc) { if (pc) delete pc.beamed; });
      evs.push(this.ev('board', { street: 'river' }));
      this.streetStart(evs);
      h.need = 'showdown';
    }
    evs.push(this.ev('sync', {}));
    return { ok: true, events: evs };
  };

  /* ---- special actions ---- */

  Bar.prototype.canAllIn = function () {
    var h = this.hand;
    return !!h && h.need === 'showdown' && !h.allIn && !h.bigBet && !this.allInUsed;
  };
  Bar.prototype.allIn = function () {
    if (!this.canAllIn()) return this.fail();
    this.hand.allIn = true;
    this.allInUsed = true;
    return { ok: true, events: [this.ev('allIn', {})] };
  };

  /* The Big Bet: before the flop, keep one pair and throw the other four cards away.
     Triple proof, but a loss costs half your chips. Once per bar. */
  Bar.prototype.canBigBet = function () {
    var h = this.hand;
    return !!h && h.need === 'arrange' && !!this.abilities.bigBet && !this.bigBetUsed && !h.bigBet;
  };
  Bar.prototype.bigBet = function (p) {
    var h = this.hand;
    if (!this.canBigBet()) return this.fail();
    if (p < 0 || p > 2 || !h.alive[p]) return this.fail();
    var evs = [];
    h.bigBet = true;
    this.bigBetUsed = true;
    h.mustLock = false;
    h.lockedPair = -1;
    evs.push(this.ev('bigBet', { pair: p }));
    for (var q = 0; q < 3; q++) if (q !== p && h.alive[q]) this.doDiscard(q, 'bigbet', evs);
    var res = this.flop();
    return { ok: true, events: evs.concat(res.events) };
  };

  Bar.prototype.summon = function (slot, rank, viaSeven) {
    var h = this.hand;
    if (!h || h.need !== 'arrange') return this.fail();
    if (!viaSeven && h.summons <= 0) return this.fail();
    var old = h.player[slot];
    if (!old || old.dead || old.beamed) return this.fail('Pick one of your own cards.');
    if (rank < 2 || rank > 14) return this.fail();
    var nc = this.drawRank(rank);
    if (!nc) return this.fail('No ' + P.RANK_WORDS[rank] + ' left in the deck.');
    copyFlags(old, nc);
    delete nc.hid; delete nc.classified; delete nc.noRank; delete nc.noRankFromFlop;
    if (old.locked) nc.locked = true;
    h.player[slot] = nc;
    if (!viaSeven) h.summons--;
    return { ok: true, events: [this.ev('replace', { slot: slot, reason: 'summon' })] };
  };
  Bar.prototype.canRedrawFlop = function () {
    var h = this.hand;
    return !!h && h.street === 'flop' && h.need === 'discard';
  };
  Bar.prototype.redrawFlop = function (viaSeven) {
    var h = this.hand, self = this;
    if (!this.canRedrawFlop()) return this.fail();
    if (!viaSeven && h.redraws <= 0) return this.fail();
    h.board = h.board.map(function (old) {
      var nc = self.draw();
      if (old.noRankUntil) nc.noRankUntil = old.noRankUntil;
      if (old.hidUntil) nc.hidUntil = old.hidUntil;
      return nc;
    });
    if (!viaSeven) h.redraws--;
    return { ok: true, events: [this.ev('redraw', {})] };
  };

  Bar.prototype.sevenState = function (id) {
    var s = this.sevens[id] || { owned: false, xp: 0 };
    var owned = this.allSevens || !!s.owned;
    var level = sevenLevel(s.xp || 0);
    var used = this.sevenUses[id] || 0;
    var h = this.hand, phase = null;
    if (h) {
      if (h.need === 'order') phase = 'order';
      else if (h.need === 'arrange') phase = 'arrange';
      else if (h.need === 'discard') phase = h.street;
      else if (h.need === 'showdown') phase = 'river';
    }
    var def = D.SEVENS[id];
    var usable = owned && used < level && !!phase && def.when.indexOf(phase) >= 0;
    if (usable && id === 'cowgirl' && (h.bigBet || !this.swapPairs().length || !h.muck.some(function (m) { return liveCards(m.cards); }))) usable = false;      // the Big Bet rides on one pair
    if (usable && id === 'countess' && h.nightVision === h.street) usable = false;
    if (usable && id === 'muse' && h.ascended) usable = false;
    if (usable && id === 'stella' && !this.dealerCards().length) usable = false;
    return { id: id, owned: owned, level: level, used: used, left: Math.max(0, level - used), usable: usable, xp: s.xp || 0 };
  };
  function liveCards(cs) { return cs.some(function (c) { return c && !c.dead; }); }
  /* The pairs you may give up for one from the muck: an announced pair has to stay. */
  Bar.prototype.swapPairs = function () { var h = this.hand; return [0, 1, 2].filter(function (p) { return h.alive[p] && h.lockedPair !== p; }); };
  Bar.prototype.useSeven = function (id, args) {
    var stt = this.sevenState(id);
    if (!stt.usable) return this.fail('Not now.');
    var h = this.hand, res, evs = [];
    args = args || {};
    if (id === 'cowgirl') {
      var back = h.muck[args.muck], gp = args.pair;
      if (!back || !liveCards(back.cards)) return this.fail('Pick a pair you threw away.');
      if (this.swapPairs().indexOf(gp) < 0) return this.fail('Pick a pair from your hand.');
      var given = [h.player[2 * gp], h.player[2 * gp + 1]];
      back.cards.forEach(function (c, i) { if (c) { c.revealed = true; delete c.beamed; } h.player[2 * gp + i] = c; });
      if (h.fx.revealOnDiscard) given.forEach(function (c) { if (c) c.revealed = true; });
      back.cards = given;
      evs.push(this.ev('seven', { id: id }), this.ev('resurrect', { slot: 2 * gp }), this.ev('resurrect', { slot: 2 * gp + 1 }));
    } else if (id === 'jade') {
      res = this.summon(args.slot, args.rank, true);
      if (!res.ok) return res;
      evs = [this.ev('seven', { id: id })].concat(res.events);
    } else if (id === 'stella') {
      this.dealerRemoveBest();
      evs.push(this.ev('seven', { id: id }));
      evs.push(this.ev('dealerLose', { reason: 'stella' }));
    } else if (id === 'countess') {
      h.nightVision = h.street;
      evs.push(this.ev('seven', { id: id }));
    } else if (id === 'siren') {
      res = this.redrawFlop(true);
      if (!res.ok) return res;
      evs = [this.ev('seven', { id: id })].concat(res.events);
    } else if (id === 'oracle') {
      var m = h.muck[args.muck], sp = h.alive.indexOf(true);
      if (!m || sp < 0) return this.fail();
      var dead = m.cards[args.card];
      var slot = args.slot;
      if (!dead || dead.dead) return this.fail('Pick a discarded card.');
      if (slot !== 2 * sp && slot !== 2 * sp + 1) return this.fail('Pick one of your showdown cards.');
      var mine = h.player[slot];
      dead.revealed = true;
      delete dead.beamed;
      m.cards[args.card] = mine;
      h.player[slot] = dead;
      evs.push(this.ev('seven', { id: id }));
      evs.push(this.ev('resurrect', { slot: slot }));
    } else if (id === 'muse') {
      var mc = h.player[args.slot];
      if (!mc || mc.dead || mc.beamed || !h.alive[args.slot >> 1]) return this.fail('Pick one of your own cards.');
      if (mc.r < 14) { mc.r += 1; mc.id = P.cardId(mc.r, mc.s); }
      h.ascended = true;
      evs.push(this.ev('seven', { id: id }));
    } else return this.fail();
    this.sevenUses[id] = (this.sevenUses[id] || 0) + 1;
    if (this.sevens[id]) this.sevens[id].xp = (this.sevens[id].xp || 0) + 1;
    else this.sevens[id] = { owned: false, xp: 1 };
    evs.push(this.ev('sync', {}));
    return { ok: true, events: evs };
  };

  /* ---- showdown and scoring ---- */

  Bar.prototype.dealerBest = function () {
    var h = this.hand, best = null;
    var sets = [];
    h.dealer.groups.forEach(function (g) {
      if (h.dealer.any && g.length > 2) P.pairsOf(g).forEach(function (pr) { sets.push(pr); });
      else sets.push(g);
    });
    if (!sets.length) sets.push([]);
    sets.forEach(function (set) {
      var e = P.evaluate(set.concat(h.board));
      if (!best || e.score > best.e.score) best = { e: e, cards: set };
    });
    return best;
  };

  Bar.prototype.score = function (pe, pair) {
    var run = this.run, h = this.hand, info = this.info;
    var lvl = run.levels[pe.cat], hd = D.HANDS[pe.cat];
    var base = hd.base + hd.inc * (lvl - 1);
    var pot = [], add = [], mul = [];
    if (this.gim('stingy') && pe.cat <= 1) { base = Math.round(base / 2); pot.push({ label: hd.name + ' (stingy house)', v: base }); }
    else pot.push({ label: hd.name + (lvl > 1 ? ' Lv.' + lvl : ''), v: base });
    var hole = 0;
    pair.forEach(function (c) { hole += P.chipValue(c.r); });
    if (hole) pot.push({ label: 'Hole cards', v: hole });
    var mv = this.muckValue();
    if (mv) pot.push({ label: 'Muck', v: mv });
    if (has(run, 'coin') && this.rites) pot.push({ label: D.TRINKETS.coin.name, v: 25 * this.rites });
    if (h.raise) pot.push({ label: 'Raises', v: h.raise });
    if (has(run, 'clover') && (pe.cat === 1 || pe.cat === 2)) pot.push({ label: D.TRINKETS.clover.name, v: 30 });
    if (has(run, 'cravat') && pair.length === 2 && pair[0].s === pair[1].s) pot.push({ label: 'Silk Cravat', v: 50 });
    if (has(run, 'hat')) {
      var faces = pair.filter(function (c) { return c.r >= 11 && c.r <= 13; }).length;
      if (faces) pot.push({ label: "High Roller's Hat", v: 25 * faces });
    }
    var still = trinket(run, 'still');
    if (still && still.n) pot.push({ label: D.TRINKETS.still.name, v: 4 * still.n });

    if (has(run, 'rabbit')) add.push({ label: D.TRINKETS.rabbit.name, v: 0.4 });
    var lucky = boonCount(run, 'lucky');
    if (lucky) add.push({ label: 'Born Lucky', v: 0.5 * lucky });
    if (has(run, 'ace')) {
      var aces = pair.filter(function (c) { return c.r === 14; }).length;
      if (aces) add.push({ label: D.TRINKETS.ace.name, v: 0.5 * aces });
    }
    var led = trinket(run, 'ledger');
    if (led && led.n) add.push({ label: D.TRINKETS.ledger.name, v: Math.round(led.n * 10) / 100 });
    if (has(run, 'poster') && info.boss) add.push({ label: D.TRINKETS.poster.name, v: 0.5 });
    if (has(run, 'dice') && (pe.cat === 4 || pe.cat === 5)) add.push({ label: D.TRINKETS.dice.name, v: 1 });
    if (has(run, 'sevens')) {
      var sv = pair.filter(function (c) { return c.r === 7; }).length;
      if (sv) add.push({ label: D.TRINKETS.sevens.name, v: 0.7 * sv });
    }
    h.mults.forEach(function (m) { mul.push({ label: m.name, v: m.m }); });
    if (has(run, 'rockets') && pair.length === 2 && pair[0].r === pair[1].r) mul.push({ label: D.TRINKETS.rockets.name, v: 1.5 });
    if (h.allIn) mul.push({ label: 'All in', v: 2 });
    if (h.bigBet) mul.push({ label: 'The Big Bet', v: D.BIG_BET.mult });
    if (h.broke) mul.push({ label: 'Broke', v: 0.5 });
    if (this.gim('cerberus')) {
      var pu = pair.filter(function (c) { return c.s === h.guard; }).map(function (c) { return c.uid; });
      if (pe.best.some(function (c) { return pu.indexOf(c.uid) >= 0; })) mul.push({ label: 'Cerberus bites ' + P.SUIT_CHARS[h.guard], v: 0.5 });
    }

    var potSum = 0, proof = 1;
    pot.forEach(function (x) { potSum += x.v; });
    add.forEach(function (x) { proof += x.v; });
    mul.forEach(function (x) { proof *= x.v; });
    proof = Math.round(proof * 100) / 100;
    return { pot: pot, add: add, mul: mul, potSum: potSum, proof: proof, total: Math.round(potSum * proof) };
  };

  Bar.prototype.showdown = function () {
    var h = this.hand, run = this.run, self = this;
    if (!h || h.need !== 'showdown') return this.fail();
    var evs = [];
    if (this.gim('raid') && h.alcohol && h.mults.length && this.rng() < 0.2) {
      h.mults = [];
      evs.push(this.ev('toast', { msg: 'RAID! The law seizes your drinks.', tone: 'bad' }));
    }
    var sp = h.alive.indexOf(true);
    if (this.gim('hades') && h.muck.length) {
      var first = h.muck[0];
      var mine = [h.player[2 * sp], h.player[2 * sp + 1]];
      h.player[2 * sp] = first.cards[0];
      h.player[2 * sp + 1] = first.cards[1];
      first.cards = mine;
      evs.push(this.ev('hadesSwap', {}));
    }
    var pair = [h.player[2 * sp], h.player[2 * sp + 1]].filter(function (c) { return c && !c.dead; });
    if (this.gim('decree')) pair = pair.map(function (c) {
      return c.s === h.decree && c.r > 2 ? { uid: c.uid, id: P.cardId(c.r - 1, c.s), r: c.r - 1, s: c.s } : c;
    });
    var pe = P.evaluate(pair.concat(h.board));
    if (this.gim('visitor') && !h.alcohol) {
      var db0 = this.dealerBest();
      if (db0.e.score <= pe.score) {
        var dcs = this.dealerCards().sort(function (a, b) { return a.r - b.r; });
        if (dcs.length) {
          var low = dcs[0], nc = this.draw();
          h.dealer.groups.forEach(function (g) { var k = g.indexOf(low); if (k >= 0) g[k] = nc; });
          evs.push(this.ev('visitorRedraw', {}));
        }
      }
    }
    if (h.fx.smite && this.dealerCards().length) {
      this.dealerRemoveBest();
      evs.push(this.ev('dealerLose', { reason: 'smite' }));
    }
    h.revealAll = true;
    var db = this.dealerBest();
    var outcome;
    if (pe.score > db.e.score) outcome = 'win';
    else if (pe.score < db.e.score) outcome = 'lose';
    else outcome = 'tie';
    var sc = this.score(pe, pair);
    var tiePay = has(run, 'star') ? sc.total : Math.round(sc.total / 2);
    var gained = outcome === 'win' ? sc.total : (outcome === 'tie' ? tiePay : 0);
    var lostChips = 0, cashDelta = 0, notes = [], u = this.info.unit;
    if (outcome === 'tie' && has(run, 'star')) notes.push('Tin Star: the push pays in full.');
    var betWon = outcome === 'win' ? h.bet : outcome === 'lose' ? -h.bet : 0;
    this.chips += gained + betWon;
    if (outcome === 'lose' && (h.allIn || h.bigBet)) {
      lostChips = Math.floor(this.chips / 2);
      this.chips -= lostChips;
      notes.push((h.bigBet ? 'The Big Bet' : 'All in') + ' lost: half your chips are gone.');
    }
    h.mults.forEach(function (m) { if (m.hidden) notes.push('The Snake Oil turned out to be ×' + m.m + '.'); });
    if (outcome === 'win') {
      if (has(run, 'tooth')) { run.cash += 2 * u; cashDelta += 2 * u; notes.push('Gold Tooth: +' + D.dollars(2 * u)); }
      var led = trinket(run, 'ledger');
      if (led && h.alcohol) { led.n = (led.n || 0) + 1; notes.push('One more notch in your belt.'); }
      if (this.rites) { notes.push(D.TRINKETS.coin.name + ' paid out (+' + 25 * this.rites + ' Pot).'); this.rites = 0; }
      var fee = 0, why = '';
      if (this.gim('ferry') && h.muck.length) { fee = h.muck.length; why = "The Ferryman's Cut"; }
      if (this.gim('jealousy')) { fee = { 1: 2, 2: 4, 3: 6, 6: 8, 7: 8 }[pe.cat] || 0; why = 'The brides are jealous'; }
      fee = Math.min(fee * u, run.cash);
      if (fee) { run.cash -= fee; cashDelta -= fee; notes.push(why + ': ' + D.dollars(-fee) + '.'); }
    }
    if (this.pressure('blood')) {
      if (outcome === 'lose') {
        var debt = Math.min(this.bloodDebt * u, run.cash);
        run.cash -= debt; cashDelta -= debt;
        notes.push('Blood Debt: ' + D.dollars(-debt) + '. Next loss costs ' + D.dollars((this.bloodDebt + 1) * u) + '.');
        this.bloodDebt++;
      } else if (outcome === 'win') this.bloodDebt = 1;
    }
    if (outcome === 'lose' && this.gim('thief')) {
      var take = Math.min(2 * u, run.cash);
      run.cash -= take; cashDelta -= take;
      if (take) notes.push('The house takes ' + D.dollars(take) + '.');
    }
    var cost = 1;
    if (outcome === 'lose') {
      if (has(run, 'wind') && !this.windUsed) { this.windUsed = true; cost = 0; notes.push(D.TRINKETS.wind.name + ': that loss did not cost a hand.'); }
      else if (this.gim('ares')) { cost = 2; notes.push('Bloodlust: that loss cost two hands.'); }
      else if (this.info.gim === 'zeus' && !h.forget) { cost = 2; notes.push('Zeus takes a long drink: that loss cost two hands.'); }
    }
    this.handsLeft = Math.max(0, this.handsLeft - cost);
    if (!h.alcohol) run.drunk = Math.max(0, run.drunk - 2);
    if (has(run, 'canteen')) run.drunk = Math.max(0, run.drunk - 1);
    run.stats.hands++;
    if (outcome === 'win') run.stats.wins++;
    if (gained > run.stats.best) run.stats.best = gained;
    if (outcome === 'win' && pe.cat > run.stats.bestHand) run.stats.bestHand = pe.cat;
    this.handNo++;
    h.need = 'done';
    h.result = {
      outcome: outcome, player: pe, dealer: db.e, dealerUsed: db.cards.map(function (c) { return c.uid; }),
      playerBest: pe.best.map(function (c) { return c.uid; }), dealerBestUids: db.e.best.map(function (c) { return c.uid; }),
      score: sc, gained: gained, betWon: betWon, lostChips: lostChips, cashDelta: cashDelta, notes: notes, handCost: cost,
      snake: h.mults.filter(function (m) { return m.hidden; }).map(function (m) { return m.m; })
    };
    evs.push(this.ev('showdown', { result: h.result }));
    if (this.chips >= this.info.target) {
      this.over = 'won';
      evs.push(this.ev('barWon', {}));
    } else if (this.handsLeft <= 0) {
      this.over = 'lost';
      this.overReason = 'lastcall';
      evs.push(this.ev('barLost', { reason: 'lastcall' }));
    }
    return { ok: true, events: evs };
  };

  /* ---- leaving the bar ---- */

  /* The bill: your chips turn back into money, the bottle comes off, and the night's extras go on top. */
  Bar.prototype.rewards = function () {
    var run = this.run, info = this.info, u = info.unit, lines = [{ label: 'Your chips', v: this.chips }], total = 0;
    function add(label, v) { if (v) lines.push({ label: label, v: v }); }
    add(!info.bottleKey ? 'The door to the next bar' : info.firstClear ? info.bottleName : info.bottleName + ', another pour', -info.target);
    var purse = !info.boss || !info.firstClear ? 0 : info.worldBoss && !info.finalBoss ? D.MONEY.purse * nextUnit(run) : info.mode === 'endless' ? D.MONEY.purse * u : D.MONEY.godPurse * u;
    add(info.dealer + '\u2019s purse' + (purse && has(run, 'poster') ? ' (' + D.TRINKETS.poster.name + ' +50%)' : ''), purse * (has(run, 'poster') ? 1.5 : 1));
    add(this.handsLeft + ' hand' + (this.handsLeft > 1 ? 's' : '') + ' to spare', this.handsLeft * (has(run, 'boots') ? 2 : 1) * u);
    if (!this.drankAlcohol) add('Walked out sober', D.MONEY.sober * u);
    if (has(run, 'deed')) add(D.TRINKETS.deed.name, Math.min(5, Math.floor(run.cash / (5 * u))) * u);
    lines.forEach(function (l) { total += l.v; });
    var owed = Math.min(run.debt || 0, Math.max(0, total));
    add('Paid back to the barkeeper', -owed);
    return { lines: lines, total: total - owed, paidBack: owed };
  };

  /* How full the bottle you take home is: fast clears and big overshoots pour more. */
  Bar.prototype.bottleFill = function () {
    var used = Math.max(1, this.handNo), span = Math.max(1, this.handsTotal - 1);
    var speed = 1 - Math.min(1, (used - 1) / span);
    var over = Math.max(0, Math.min(1, this.chips / this.info.target - 1));
    return Math.round((0.35 + 0.45 * speed + 0.2 * over) * 20) / 20;
  };

  /* Two pours of the same bottle: the best of both. */
  function blend(a, b) {
    if (a === true) a = { fill: 0.5, ltd: false, n: 1 };
    return a ? { fill: Math.max(a.fill, b.fill), ltd: a.ltd || b.ltd, n: (a.n || 1) + b.n } : b;
  }
  /* Apply the bar's outcome to the run and the profile. Returns a summary for the UI. */
  Bar.prototype.finish = function (profile) {
    var run = this.run, info = this.info, out = { won: this.over === 'won', info: info };
    profile = profile || {};
    var frontier = info.mode === 'campaign' && isFrontier(run);
    out.frontier = frontier;
    if (this.over === 'won') {
      var rw = this.rewards();
      run.cash += rw.total;
      run.debt = (run.debt || 0) - rw.paidBack;
      run.drunk = Math.max(0, run.drunk - 3);
      run.stats.bars++;
      out.rewards = rw;
      out.oneHand = this.handNo === 1;
      out.lastHand = this.handsLeft === 0;
      out.sober = !this.drankAlcohol;
      if (info.bottleKey) {
        profile.bottles = profile.bottles || {};
        var prev = profile.bottles[info.bottleKey];
        if (prev === true) prev = { fill: 0.5, ltd: false, n: 1 };
        var fill = this.bottleFill(), ltd = out.oneHand;
        out.newBottle = !prev;
        out.fill = fill;
        out.ltd = ltd;
        out.bestBefore = prev ? prev.fill : 0;
        out.newLtd = ltd && !(prev && prev.ltd);
        var box = profile.bottles;
        box[info.bottleKey] = blend(box[info.bottleKey], { fill: fill, ltd: ltd, n: 1 });
        out.bottle = box[info.bottleKey];
        out.bottleKey = info.bottleKey;
        out.bottleName = info.bottleName;
      }
      if (info.mode === 'endless') {
        profile.endlessBest = Math.max(profile.endlessBest || 0, run.endlessN);
        run.endlessN++;
        run.stage = 'shop';
      } else if (frontier) {
        if (info.worldBoss) {
          var sid = info.world.seven;
          profile.sevens = profile.sevens || {};
          var cur = profile.sevens[sid] || { owned: false, xp: 0 };
          out.newSeven = !cur.owned ? sid : null;
          out.seven = sid;
          cur.owned = true;
          profile.sevens[sid] = cur;
          if (info.finalBoss) {
            profile.theBottle = Math.max(profile.theBottle || 0, out.fill);
            profile.campaignWon = true;
            var nextH = Math.min(D.HANGOVERS.length - 1, (run.hangover || 0) + 1);
            if (nextH > (profile.hangover || 0)) { profile.hangover = nextH; out.hangoverUnlocked = nextH; }
            out.hangoverBeaten = run.hangover || 0;
            out.bottleFill = out.fill;
            run.reachW = 8; run.reachB = 1; run.won = true;
            run.stage = 'final';
          } else run.stage = 'wish';
        } else {
          run.reachB++;
          run.bar = run.reachB;
          run.stage = 'shop';
        }
      } else {
        out.replay = true;
        run.stage = 'shop';
      }
    } else {
      run.stats.passouts++;
      out.reason = this.overReason;
      if (info.mode === 'endless') {
        run.over = true;
        run.stage = 'dead';
        profile.endlessBest = Math.max(profile.endlessBest || 0, run.endlessN - 1);
      } else {
        out.chipsLost = this.chips;                              // the chips stay on the table; your pocket is your own, unless you pass out
        out.cashLost = this.overReason === 'passout' ? Math.ceil(run.cash / 2) : 0;
        run.cash -= out.cashLost;
        run.drunk = 0;
        run.stage = 'map';                                       // the same bar again: losing never costs you progress
      }
    }
    run.shop = null;
    return out;
  };

  /* ---------------- the stash in the room ---------------- */

  /* Nothing can touch it, and it outlives the journey. What you may take out is what one pocket holds, so it saves a bad night but cannot buy a journey. */
  function pocketRoom(run) { return Math.max(0, D.MONEY.pocket * unit(run) - run.cash); }
  /* Only money you have won can be put away: not a loan, and not what a journey starts with, or the stash would fill itself. */
  function stashable(run) { return Math.max(0, run.cash - (run.debt || 0) - (run.stats.bars ? 0 : startCash(run.mode, run.hangover))); }
  /* n > 0 puts money away, n < 0 takes it out. Returns what moved. */
  function moveStash(profile, run, n) {
    var have = profile.stash || 0;
    if (!run || run.over || !isFinite(n)) return 0;
    n = Math.trunc(n);
    n = n > 0 ? Math.min(n, stashable(run)) : -Math.min(-n, have, pocketRoom(run));
    run.cash -= n; profile.stash = have + n;
    return n;
  }

  /* ---------------- the way to the endless night ---------------- */

  /* The recipe against the shelf. Mixing takes a sip of each bottle, so the shelf is never changed. */
  function cocktail(profile) {
    var items = D.COCKTAIL.bottles.map(function (key) {
      var k = key.split('-'), v = profile.bottles && profile.bottles[key], fill = v === true ? 0.5 : (v ? v.fill : 0);
      return { key: key, w: +k[0], b: +k[1], name: D.WORLDS[k[0] - 1].bars[k[1] - 1].bottle, fill: fill, ok: fill >= D.COCKTAIL.need };
    });
    var n = items.filter(function (i) { return i.ok; }).length;
    return { items: items, n: n, ready: n === items.length };
  }
  /* Open once mixed. Whoever had already played an endless night keeps it. */
  function endlessOpen(profile) { return !!(profile.cocktail || profile.endless || profile.endlessBest > 0); }
  function mix(profile) { return profile.cocktail = !!profile.cocktail || cocktail(profile).ready; }

  /* The worlds the portal in the room can reach. */
  function portalReach(profile) {
    var run = profile.run;
    return run && !run.over ? Math.min(7, run.reachW) : (profile.campaignWon ? 7 : 1);
  }
  /* Step through to world w. With no journey going, a winner walks back into the finished one. false = start a new journey instead. */
  function portal(profile, w) {
    if (!(w >= 1 && w <= portalReach(profile))) return false;
    if (!profile.run || profile.run.over) {
      if (!profile.campaignWon) return false;
      profile.run = profile.past ? migrateRun(JSON.parse(JSON.stringify(profile.past))) : Object.assign(newRun('campaign'), { reachW: 8, won: true });
    }
    var run = profile.run;
    if (run.stage === 'map' && run.world !== w) travel(run, w, w === run.reachW ? run.reachB : 1);
    return true;
  }

  /* ---------------- between bars: wishes and the shop ---------------- */

  function wishOptions(run, rng) {
    var ids = Object.keys(D.BOONS).filter(function (id) {
      if (id === 'leg' && boonCount(run, 'leg') >= 1) return false;
      if (id === 'pockets' && boonCount(run, 'pockets') >= 2) return false;
      return true;
    });
    rng.shuffle(ids);
    return ids.slice(0, 3);
  }
  function applyBoon(run, id) {
    if (id === 'shark') { for (var i = 0; i < run.levels.length; i++) run.levels[i] += 2; }
    else if (id === 'purse') run.cash += 30 * nextUnit(run);
    run.boons.push(id);
  }
  /* After a wish, you (and Dicky) land in the next world. */
  function nextWorld(run) {
    migrateRun(run);
    if (run.reachW < 7) { run.reachW++; run.reachB = 1; }
    run.world = run.reachW; run.bar = run.reachB;
    run.stage = 'shop';
  }

  var TIP_WEIGHTS = [3, 6, 6, 3, 3, 3, 2, 1, 1, 0.5];
  function rollShop(run, rng, rerollCost) {
    var owned = run.trinkets.map(function (t) { return t.id; });
    var pool = Object.keys(D.TRINKETS).filter(function (id) { return owned.indexOf(id) < 0; });
    rng.shuffle(pool);
    var u = unit(run), bump = hang(run, 5) ? 1 : 0;
    var tr = pool.slice(0, 3).map(function (id) { return { id: id, cost: (D.TRINKETS[id].cost + bump) * u, sold: false }; });
    var tips = [], guard = 0;
    while (tips.length < 2 && guard++ < 50) {
      var total = 0, i;
      for (i = 0; i < TIP_WEIGHTS.length; i++) total += TIP_WEIGHTS[i];
      var roll = rng() * total, cat = 0;
      for (i = 0; i < TIP_WEIGHTS.length; i++) { roll -= TIP_WEIGHTS[i]; if (roll <= 0) { cat = i; break; } }
      if (tips.some(function (t) { return t.cat === cat; })) continue;
      tips.push({ cat: cat, cost: (4 + 2 * (run.levels[cat] - 1) + bump) * u, sold: false });
    }
    run.shop = { trinkets: tr, tips: tips, reroll: rerollCost || 2 * u, coffee: { cost: 2 * u, sold: false } };
    return run.shop;
  }
  function buyTrinket(run, i) {
    var it = run.shop && run.shop.trinkets[i];
    if (!it || it.sold) return { ok: false, why: 'Sold.' };
    if (run.trinkets.length >= pockets(run)) return { ok: false, why: 'You cannot wear any more. Sell something first.' };
    if (run.cash < it.cost) return { ok: false, why: 'Not enough money.' };
    run.cash -= it.cost; it.sold = true;
    run.trinkets.push({ id: it.id, n: 0, paid: it.cost });
    return { ok: true };
  }
  function buyTip(run, i) {
    var it = run.shop && run.shop.tips[i];
    if (!it || it.sold) return { ok: false, why: 'Sold.' };
    if (run.cash < it.cost) return { ok: false, why: 'Not enough money.' };
    run.cash -= it.cost; it.sold = true;
    run.levels[it.cat]++;
    return { ok: true };
  }
  function buyCoffee(run) {
    var it = run.shop && run.shop.coffee;
    if (!it || it.sold) return { ok: false, why: 'Sold.' };
    if (run.drunk <= 0) return { ok: false, why: 'You are already sober.' };
    if (run.cash < it.cost) return { ok: false, why: 'Not enough money.' };
    run.cash -= it.cost; it.sold = true; run.drunk = 0;
    return { ok: true };
  }
  /* Chip tricks are yours for good, like clothes. A store sells its own world's trick, or an earlier one you missed; the endless night sells them all. */
  function knowsTrick(profile, t) { return t.boss ? !!(profile.bottles && profile.bottles[t.boss + '-7']) : t.shop ? !!(profile.tricks && profile.tricks[t.key]) : true; }
  function trickForSale(profile, run) {
    var left = D.TRICKS.filter(function (t) { return t.shop && !knowsTrick(profile, t) && (run.mode === 'endless' || t.shop <= run.world); });
    var t = left[run.mode === 'endless' ? 0 : left.length - 1];
    return t ? { key: t.key, name: t.name, text: t.text, cost: D.TRICK_COST * unit(run) } : null;
  }
  function buyTrick(profile, run) {
    var t = run.shop && trickForSale(profile, run);
    if (!t) return { ok: false, why: 'Sold.' };
    if (run.cash < t.cost) return { ok: false, why: 'Not enough money.' };
    run.cash -= t.cost;
    profile.tricks = profile.tricks || {}; profile.tricks[t.key] = true;
    return { ok: true, name: t.name };
  }
  function reroll(run, rng) {
    if (!run.shop) return { ok: false };
    var cost = run.shop.reroll;
    if (run.cash < cost) return { ok: false, why: 'Not enough money.' };
    run.cash -= cost;
    var coffee = run.shop.coffee;
    rollShop(run, rng, cost + unit(run));
    run.shop.coffee = coffee;
    return { ok: true };
  }
  function sellValue(t) { return Math.max(1, Math.floor((t.paid || D.TRINKETS[t.id].cost) / 2)); }
  function sellTrinket(run, i) {
    var t = run.trinkets[i];
    if (!t) return { ok: false };
    run.cash += sellValue(t);
    run.trinkets.splice(i, 1);
    return { ok: true };
  }

  var api = {
    knowsTrick: knowsTrick, trickForSale: trickForSale, buyTrick: buyTrick,
    migrate: migrate, unit: unit, nextUnit: nextUnit, lend: lend, pocketRoom: pocketRoom, stashable: stashable, moveStash: moveStash,
    STREET_IDX: STREET_IDX, REGULAR_GIMS: REGULAR_GIMS, BOSS_GIMS: BOSS_GIMS,
    newRun: newRun, trinket: trinket, has: has, boonCount: boonCount, pockets: pockets, maxDrinks: maxDrinks,
    drunkLimit: drunkLimit, passRisk: passRisk, sevenLevel: sevenLevel, barInfo: barInfo, Bar: Bar,
    migrateRun: migrateRun, isFrontier: isFrontier, cleared: cleared, canPlay: canPlay, travel: travel,
    cocktail: cocktail, endlessOpen: endlessOpen, mix: mix, portalReach: portalReach, portal: portal,
    wishOptions: wishOptions, applyBoon: applyBoon, nextWorld: nextWorld, rollShop: rollShop,
    buyTrinket: buyTrinket, buyTip: buyTip, buyCoffee: buyCoffee, reroll: reroll, sellTrinket: sellTrinket, sellValue: sellValue
  };
  root.MLC = root.MLC || {};
  root.MLC.Engine = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
