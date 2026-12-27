/* My Lucky Card — How to play: two practice hands at a real table, with Dicky as the teacher. He says one short thing at a time, a ring shows where
   to click, and only that click works. The cards are stacked (DECKS), so every step comes out right. main.js runs it on a copy of the profile. */
(function (root) {
  'use strict';
  var M = root.MLC, D = M.Data, E = M.Engine, P = M.Poker, S = M.Scene, UI = M.UI;
  var L = M.Lesson = {}, PRICE = 200;

  /* In the order they leave the deck: your six, the dealer's two, the flop, the turn, the river. In the second hand every choice wins. */
  var DECKS = ['Ks 7d Kh 2c 9s 8s  Qc Js  Qh 9d 4c  3s  5d', 'Jh 9c 10s Qd 9s Jc  3d 5c  Kh 9d 8c  4s  2h'].map(function (t) {
    return t.split(/\s+/).map(function (c) { return P.cardId({ J: 11, Q: 12, K: 13, A: 14 }[c.slice(0, -1)] || +c.slice(0, -1), 'shdc'.indexOf(c.slice(-1))); });
  });
  L.run = function () { var run = E.newRun('campaign'); run.cash = 200; return run; };
  L.bar = function (run) {
    var rng = P.makeRng(7), mix = rng.shuffle, bar = new E.Bar(run, {}, rng, {});
    rng.shuffle = function (a) {
      mix(a);
      if (a.length !== 52) return a;
      var top = DECKS[Math.min(bar.handNo, 1)];
      return a.filter(function (id) { return top.indexOf(id) < 0; }).concat(top.slice().reverse());
    };
    bar.info.target = PRICE; bar.info.pressure = { id: 'none', name: '', text: '' };
    bar.canAllIn = function () { return this.handNo > 0 && E.Bar.prototype.canAllIn.call(this); };      // that comes in the second hand
    return bar;
  };

  /* say: what Dicky says. at: what the ring goes round (css selectors, or numbers for your cards). ok: the moves that work. done: when the next step begins.
     next: he waits for you to read. Each may be a function of the hand `h` and the table `t` {bar, poured, sel}. */
  var BET = '#betbar, #guide .g-bet', MAIN = '#btn-main';
  function kings(h) { return h.player[0].r === 13 && h.player[1].r === 13; }
  var STEPS = [
    { say: 'See that bottle? It costs <b>' + PRICE + '</b> chips. Win them and it is yours. First, <b>buy some chips</b>.', at: [MAIN, '#prize'], ok: ['main'], done: function (h, t) { return t.bar.bought > 0; } },
    { say: function (h, t) { return h.bet < t.bar.blind() ? 'Now your bet. <b>Slide some chips</b> to the middle.' : 'Good. Now <b>deal</b>.'; }, at: function (h, t) { return [h.bet < t.bar.blind() ? BET : MAIN]; }, ok: ['main'], done: function (h) { return h.need === 'arrange'; } },
    { say: 'Six cards, three pairs. <b>Click the two glowing cards</b>: they swap, and your kings are together.', at: function (h, t) { return [1, 2].filter(function (s) { return s !== t.sel.slot; }); }, ok: ['slot1', 'slot2'], done: kings },
    { say: 'A pair of kings! This list shows every hand, and <b>yours lights up</b>. The further along, the better.', at: ['#guide .g-ladder, #guide .g-hands'], next: true },
    { say: 'Next come cards you and the dealer <b>share</b>. Turn them over.', at: [MAIN], ok: ['main'], done: function (h) { return h.need === 'discard'; } },
    { say: 'Now throw one pair away. <b>Click the 7 and 2</b>: they are no use to anyone.', at: [2, 3], ok: ['pair1', 'main'], done: function (h) { return !h.alive[1] && h.need === 'discard'; } },
    { say: 'One more shared card, one more pair to throw. Keep the kings. <b>Click the 9 and 8</b>.', at: [4, 5], ok: ['pair2', 'main'], done: function (h) { return h.need === 'showdown'; } },
    { say: S.setStake ? 'That was the last card. <b>Click your kings</b> to show them.' : 'That was the last card. <b>Show your kings</b>.', at: S.setStake ? [0, 1] : [MAIN], ok: ['main', 'pair0'], done: function (h) { return h.need === 'done'; } },
    { say: 'You win! <b>Pot × Proof</b> is what you get. Even the cards you threw away pay. <b>Next hand!</b>', at: [MAIN, '#tally'], ok: ['main'], done: function (h) { return h.no === 2; } },
    { say: 'Not enough for the bottle yet. A drink helps. <b>Open the menu</b>.', at: ['.menucard'], done: function (h, t) { return t.poured || document.querySelector('.menulist'); } },
    { say: '<b>Order the beer.</b> You win one and a half times as much, but you stop seeing suits. Every drink takes something.', at: function () { return [document.querySelector('.menulist') ? '.dish[data-id="beer"]' : '.menucard']; }, ok: ['beer'], done: function (h, t) { return t.poured; } },
    { say: 'Cheers. <b>Drink it.</b>', at: ['#btn-alt'], ok: ['alt'], done: function (h) { return h.drinks.length > 0; } },
    { say: function (h) { return h.need === 'order' ? 'Now play one yourself. <b>Bet and deal.</b>' : h.need === 'arrange' ? 'Swap cards until you like your pairs. Then <b>see the flop</b>.' : h.street === 'turn' ? 'And one more.' : 'Throw a pair away. <b>You choose.</b>'; },
      at: function (h, t) { return h.need === 'order' ? [h.bet < t.bar.blind() ? BET : MAIN] : h.need === 'arrange' ? [MAIN] : []; }, ok: ['main', 'slot', 'pair'], done: function (h) { return h.need === 'showdown'; } },
    { say: 'Feeling brave? <b>All in</b> doubles your win, once per bar. Lose, and half your chips go. This is practice: press it.', at: ['#btn-alt'], ok: ['alt'], done: function (h) { return h.allIn; } },
    { say: 'Now <b>show your cards</b>.', at: function (h) { var p = 2 * h.alive.indexOf(true); return S.setStake ? [p, p + 1] : [MAIN]; }, ok: ['main', 'pair'], done: function (h) { return h.need === 'done'; } },
    { say: 'That is more than ' + PRICE + '. <b>Buy the bottle!</b>', at: ['#prize', MAIN], ok: ['main', 'take'] }
  ];
  L.STEPS = STEPS;

  function val(x, t) { return typeof x === 'function' ? x(t.bar.hand, t) : x; }
  /* May the player do this now? 'slot' in a step allows slot0 to slot5. */
  L.allows = function (at, move) {
    var ok = (STEPS[at].ok || []).some(function (o) { return o === move || o === move.replace(/\d$/, ''); });
    if (!ok && box) box.animate([{ marginRight: '0' }, { marginRight: '0.8em' }, { marginRight: '0' }, { marginRight: '0.5em' }, { marginRight: '0' }], 320);
    return ok;
  };
  /* The step the table has reached. */
  L.reached = function (at, t) { while (STEPS[at].done && STEPS[at].done(t.bar.hand, t)) at++; return at; };

  var box = null, rings = [], shown = '';
  L.hide = function () { if (box) box.remove(); rings.forEach(function (r) { r.remove(); }); box = null; rings = []; shown = ''; delete document.body.dataset.lesson; };
  /* Every frame: the words, and a ring round each thing to click. While cards are moving the rings wait. */
  L.draw = function (at, t, busy) {
    var st = STEPS[at], hud = document.getElementById('hud');
    if (!box) {
      document.body.dataset.lesson = 1;
      box = document.createElement('div'); box.id = 'coach';
      box.innerHTML = '<img src="' + UI.url('dicky') + '" alt="Dicky"><p role="status"></p><footer><span></span><button class="btn small" data-act="lesson-next">Next</button><button class="btn small ghost" data-act="lesson-end">Skip</button></footer>';
      hud.appendChild(box);
      for (var i = 0; i < 2; i++) { rings[i] = document.createElement('div'); rings[i].className = 'ring'; hud.appendChild(rings[i]); }
    }
    if (!busy) {
      var say = val(st.say, t);
      if (say !== shown) {
        shown = say; box.querySelector('p').innerHTML = say; box.querySelector('span').textContent = (at + 1) + ' / ' + STEPS.length;
        box.querySelector('[data-act="lesson-next"]').classList.toggle('hidden', !st.next);
      }
    }
    var marks = busy ? [] : val(st.at, t);
    rings.forEach(function (r, k) {
      var m = marks[k], b = null;
      if (typeof m === 'number') { b = S.slotBox(m); b = { left: b.x - b.w / 2, top: b.y - b.h / 2, width: b.w, height: b.h }; }
      else if (m) { m = document.querySelector(m); b = m && m.getBoundingClientRect(); }
      r.classList.toggle('hidden', !(b && b.width));
      if (b) { r.style.left = b.left - 5 + 'px'; r.style.top = b.top - 5 + 'px'; r.style.width = b.width + 10 + 'px'; r.style.height = b.height + 10 + 'px'; }
    });
  };

  /* The last page: what waits further down the road, one line each. */
  L.page = function () {
    function row(pic, text) { return '<li><img src="' + UI.url(pic) + '" alt=""><span>' + text + '</span></li>'; }
    UI.screen('<div class="center veil"><div class="sheet narrow ready"><h1>You can play!</h1><p>That was practice. Later on you will meet:</p><ul>' +
      row('medal:2:0', '<b>A clock</b> from world 2 on: ' + D.arrangeSeconds({ world: D.WORLDS[1], worldId: 2, boss: false }) + ' seconds to make your pairs.') +
      row(M.Voxels ? 'power:hat' : 'player:0', '<b>Clothes with powers</b> in the shops.') +
      row('seven:cowgirl:1:0', '<b>Lucky ladies.</b> Beat a world\u2019s boss and she helps you.') +
      row('player:4', '<b>Passing out.</b> Too many drinks, and somebody takes half your money.') +
      '</ul><div class="rowbtns"><button class="btn big" data-act="back">Let\u2019s play</button><button class="btn ghost" data-act="help">Practice again</button></div></div></div>');
  };
})(window);
