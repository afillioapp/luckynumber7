/* My Lucky Card — poker core: cards, deck, hand evaluation.
   Plain script (no modules) so the game runs by double-clicking index.html. */
(function (root) {
  'use strict';

  var SUIT_NAMES = ['Spades', 'Hearts', 'Diamonds', 'Clubs'];
  var SUIT_CHARS = ['♠', '♥', '♦', '♣'];
  var RANK_CHARS = { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  var RANK_WORDS = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten', 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };
  var RANK_PLURAL = { 2: 'Twos', 3: 'Threes', 4: 'Fours', 5: 'Fives', 6: 'Sixes', 7: 'Sevens', 8: 'Eights', 9: 'Nines', 10: 'Tens', 11: 'Jacks', 12: 'Queens', 13: 'Kings', 14: 'Aces' };
  var CAT_NAMES = ['High Card', 'Pair', 'Two Pair', 'Three of a Kind', 'Straight', 'Flush', 'Full House', 'Four of a Kind', 'Straight Flush', 'Royal Flush'];

  /* Seedable RNG (mulberry32) so tests and simulations are repeatable. */
  function makeRng(seed) {
    var a = (seed >>> 0) || 0x9e3779b9;
    var f = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = function (n) { return Math.floor(f() * n); };
    f.pick = function (arr) { return arr[Math.floor(f() * arr.length)]; };
    f.shuffle = function (arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(f() * (i + 1));
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      return arr;
    };
    return f;
  }

  function isRed(s) { return s === 1 || s === 2; }
  function cardId(r, s) { return s * 13 + (r - 2); }
  function idRank(id) { return (id % 13) + 2; }
  function idSuit(id) { return Math.floor(id / 13); }
  /* Chip value a card adds to the pot: face value, court cards 10, ace 11. */
  function chipValue(r) { return r === 14 ? 11 : (r > 10 ? 10 : r); }
  function cardText(c) { return RANK_CHARS[c.r] + SUIT_CHARS[c.s]; }

  function fullDeckIds(minRank) {
    var out = [];
    for (var s = 0; s < 4; s++) for (var r = (minRank || 2); r <= 14; r++) out.push(cardId(r, s));
    return out;
  }

  /* Evaluate the best poker hand from any number of cards (1..n).
     Returns { cat, score, name, short, best } where higher score wins. */
  function evaluate(cards) {
    var live = [];
    for (var i = 0; i < cards.length; i++) if (cards[i] && !cards[i].dead) live.push(cards[i]);
    var byRank = {}, bySuit = [[], [], [], []];
    live.forEach(function (c) {
      (byRank[c.r] = byRank[c.r] || []).push(c);
      if (bySuit[c.s]) bySuit[c.s].push(c); // cards with an unknown suit can never help a flush
    });
    var desc = function (a, b) { return b.r - a.r; };
    var sorted = live.slice().sort(desc);

    function straightFrom(list) {
      // list: cards; returns 5 cards forming the highest straight, or null
      var seen = {};
      list.forEach(function (c) { if (!seen[c.r]) seen[c.r] = c; });
      if (seen[14]) seen[1] = seen[14];
      for (var hi = 14; hi >= 5; hi--) {
        var ok = true, run = [];
        for (var k = 0; k < 5; k++) {
          var c = seen[hi - k];
          if (!c) { ok = false; break; }
          run.push(c);
        }
        if (ok) return { hi: hi, cards: run };
      }
      return null;
    }

    var groups = Object.keys(byRank).map(function (k) { return byRank[k]; });
    groups.sort(function (a, b) { return (b.length - a.length) || (b[0].r - a[0].r); });

    function kickers(exclude, n) {
      var out = [];
      for (var i = 0; i < sorted.length && out.length < n; i++) {
        if (exclude.indexOf(sorted[i]) < 0) out.push(sorted[i]);
      }
      return out;
    }
    function pack(cat, ranks) {
      var sc = cat;
      for (var i = 0; i < 5; i++) sc = sc * 15 + (ranks[i] || 0);
      return sc;
    }
    function result(cat, best, ranks, name, short) {
      return { cat: cat, score: pack(cat, ranks), name: name, short: short || CAT_NAMES[cat], best: best };
    }

    // Straight flush / royal flush
    var flushSuit = -1;
    for (var s = 0; s < 4; s++) if (bySuit[s].length >= 5) flushSuit = s;
    if (flushSuit >= 0) {
      var sf = straightFrom(bySuit[flushSuit]);
      if (sf) {
        if (sf.hi === 14) return result(9, sf.cards, [14], 'Royal Flush');
        return result(8, sf.cards, [sf.hi], 'Straight Flush, ' + RANK_WORDS[sf.hi] + ' high');
      }
    }
    // Four of a kind
    if (groups.length && groups[0].length >= 4) {
      var q = groups[0].slice(0, 4), qk = kickers(q, 1);
      return result(7, q.concat(qk), [q[0].r, qk[0] ? qk[0].r : 0], 'Four ' + RANK_PLURAL[q[0].r]);
    }
    // Full house
    if (groups.length >= 2 && groups[0].length === 3 && groups[1].length >= 2) {
      var t3 = groups[0], p2 = groups[1].slice(0, 2);
      return result(6, t3.concat(p2), [t3[0].r, p2[0].r], 'Full House, ' + RANK_PLURAL[t3[0].r] + ' over ' + RANK_PLURAL[p2[0].r]);
    }
    // Flush
    if (flushSuit >= 0) {
      var fl = bySuit[flushSuit].slice().sort(desc).slice(0, 5);
      return result(5, fl, fl.map(function (c) { return c.r; }), 'Flush, ' + RANK_WORDS[fl[0].r] + ' high');
    }
    // Straight
    var st = straightFrom(live);
    if (st) return result(4, st.cards, [st.hi], 'Straight, ' + RANK_WORDS[st.hi] + ' high');
    // Three of a kind
    if (groups.length && groups[0].length === 3) {
      var t = groups[0], tk = kickers(t, 2);
      return result(3, t.concat(tk), [t[0].r].concat(tk.map(function (c) { return c.r; })), 'Three ' + RANK_PLURAL[t[0].r]);
    }
    // Two pair
    if (groups.length >= 2 && groups[0].length === 2 && groups[1].length === 2) {
      var a = groups[0], b = groups[1], k2 = kickers(a.concat(b), 1);
      return result(2, a.concat(b, k2), [a[0].r, b[0].r, k2[0] ? k2[0].r : 0], 'Two Pair, ' + RANK_PLURAL[a[0].r] + ' & ' + RANK_PLURAL[b[0].r]);
    }
    // Pair
    if (groups.length && groups[0].length === 2) {
      var p = groups[0], k3 = kickers(p, 3);
      return result(1, p.concat(k3), [p[0].r].concat(k3.map(function (c) { return c.r; })), 'Pair of ' + RANK_PLURAL[p[0].r]);
    }
    // High card
    var hc = sorted.slice(0, 5);
    if (!hc.length) return result(0, [], [0], 'Nothing', 'High Card');
    return result(0, hc, hc.map(function (c) { return c.r; }), RANK_WORDS[hc[0].r] + ' high');
  }

  /* All ways to pick 2 from a list. */
  function pairsOf(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) out.push([list[i], list[j]]);
    return out;
  }

  var api = {
    SUIT_NAMES: SUIT_NAMES, SUIT_CHARS: SUIT_CHARS, RANK_CHARS: RANK_CHARS, RANK_WORDS: RANK_WORDS,
    RANK_PLURAL: RANK_PLURAL, CAT_NAMES: CAT_NAMES,
    makeRng: makeRng, isRed: isRed, cardId: cardId, idRank: idRank, idSuit: idSuit,
    chipValue: chipValue, cardText: cardText, fullDeckIds: fullDeckIds, evaluate: evaluate, pairsOf: pairsOf
  };
  root.MLC = root.MLC || {};
  root.MLC.Poker = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
