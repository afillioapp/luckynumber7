/* My Lucky Card — achievements. Pure logic: each hook returns the ids newly earned. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data.js') : root.MLC.Data;

  var BY_ID = {};
  D.ACHIEVEMENTS.forEach(function (a) { BY_ID[a.id] = a; });
  var ALCOHOL = Object.keys(D.DRINKS).filter(function (id) { return D.DRINKS[id].tier > 0; });

  function earn(profile, id, out) {
    profile.ach = profile.ach || {};
    if (!BY_ID[id] || profile.ach[id]) return;
    profile.ach[id] = Date.now();
    out.push(id);
  }
  function count(profile) { return Object.keys((profile && profile.ach) || {}).length; }
  function bigBetUnlocked(profile) { return count(profile) >= D.BIG_BET.unlockAt; }

  function onDrink(profile, id, risk, survived) {
    var out = [], d = D.DRINKS[id];
    if (!d || d.tier === 0) return out;
    earn(profile, 'first_drink', out);
    if (d.tier === 4) earn(profile, 'legend', out);
    profile.tried = profile.tried || {};
    profile.tried[id] = true;
    if (ALCOHOL.every(function (k) { return profile.tried[k]; })) earn(profile, 'connoisseur', out);
    if (risk >= 0.6 && survived) earn(profile, 'wobble', out);
    return out;
  }

  /* Call right after bar.showdown(). */
  function onShowdown(profile, bar) {
    var out = [], h = bar.hand, r = h && h.result;
    if (!r) return out;
    if (r.gained >= 1000) earn(profile, 'big1000', out);
    if (r.gained >= 10000) earn(profile, 'big10000', out);
    if (r.outcome !== 'win') return out;
    earn(profile, 'first_win', out);
    var cat = r.player.cat;
    if (cat === 0) earn(profile, 'highcard', out);
    if (cat === 5) earn(profile, 'flush', out);
    if (cat === 6) earn(profile, 'fullhouse', out);
    if (cat === 7) earn(profile, 'quads', out);
    if (cat >= 8) earn(profile, 'sf_' + bar.info.worldId, out);
    if (cat === 9) earn(profile, 'royal', out);
    var sp = h.alive.indexOf(true);
    var pair = sp < 0 ? [] : [h.player[2 * sp], h.player[2 * sp + 1]].filter(function (c) { return c && !c.dead; });
    if (pair.some(function (c) { return c.r === 7 && c.s === 1; })) earn(profile, 'lucky7', out);
    if (pair.length === 2 && pair[0].r === 14 && pair[1].r === 14) earn(profile, 'pocket_aces', out);
    if (bar.muckValue() >= 40) earn(profile, 'muck40', out);
    var booze = h.drinks.filter(function (id) { return D.DRINKS[id].tier > 0; }).length;
    if (booze >= 2) earn(profile, 'double', out);
    if (h.fx && h.fx.hide >= 6) earn(profile, 'blind_win', out);
    if (h.allIn) earn(profile, 'allin', out);
    if (h.bigBet) earn(profile, 'bigbet', out);
    return out;
  }

  /* Call with the summary returned by bar.finish(profile). */
  function onBarEnd(profile, out) {
    var got = [], info = out.info;
    if (!out.won) {
      if (out.reason === 'passout') earn(profile, 'passout', got);
    } else {
      if (out.sober) earn(profile, 'sober_bar', got);
      if (out.oneHand) earn(profile, 'onehand', got);
      if (out.lastHand) earn(profile, 'comeback', got);
      if (info.mode === 'campaign' && info.worldBoss) earn(profile, 'w' + info.worldId, got);
      if (out.bottle && out.bottle.fill >= 1) earn(profile, 'brimming', got);
    }
    got = got.concat(onShelf(profile));
    var sv = 0;
    D.SEVEN_ORDER.forEach(function (id) { if (profile.sevens && profile.sevens[id] && profile.sevens[id].owned) sv++; });
    if (sv >= 7) earn(profile, 'sevensevens', got);
    if (info.mode === 'endless') {
      if (info.endlessN >= 10) earn(profile, 'endless10', got);
      if (info.endlessN >= 20) earn(profile, 'endless20', got);
    }
    return got;
  }

  /* Call whenever a bottle joins the shelf. */
  function onShelf(profile) {
    var got = [], keys = Object.keys(profile.bottles || {}), ltd = 0;
    keys.forEach(function (k) { if (profile.bottles[k] && profile.bottles[k].ltd) ltd++; });
    if (keys.some(function (k) { return profile.bottles[k].fill >= 1; })) earn(profile, 'brimming', got);
    if (ltd >= 1) earn(profile, 'limited1', got);
    if (ltd >= 7) earn(profile, 'limited7', got);
    if (keys.length >= 49) earn(profile, 'fullshelf', got);
    return got;
  }

  function onState(profile, run, pockets) {
    var out = [];
    if (!run) return out;
    if (run.cash >= 1000) earn(profile, 'rich', out);
    if (pockets && run.trinkets.length >= pockets) earn(profile, 'packrat', out);
    return out;
  }
  function onSeven(profile) { var out = []; earn(profile, 'seven_use', out); return out; }

  var api = { BY_ID: BY_ID, count: count, bigBetUnlocked: bigBetUnlocked, onDrink: onDrink, onShowdown: onShowdown, onBarEnd: onBarEnd, onShelf: onShelf, onState: onState, onSeven: onSeven };
  root.MLC = root.MLC || {};
  root.MLC.Ach = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
