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

  /* say: what Dicky says. at: what the spotlight and the ring show (css selectors, numbers for your cards, 'mine' = all six, 'board' = the shared cards, 'dealer'); the rest goes dark. ok: the moves that work. done: when the next step begins.
     next: he waits for you to read. free: you choose, so nothing goes dark. Each may be a function of the hand `h` and the table `t` {bar, poured, sel}. */
  var BET = '#betbar, #guide .g-bet', MAIN = '#btn-main';
  function kings(h) { return h.player[0].r === 13 && h.player[1].r === 13; }
  var STEPS = [
    { say: 'See that bottle? Every bar has one, and we want them all. Each brings us a step closer to <b>The Bottle</b>, the drink of the gods.', at: ['#prize'], next: true },
    { say: 'Whoever opens The Bottle may ask heaven for anything. You want <b>love</b>. I would settle for a bigger bowl.', at: ['#prize'], next: true },
    { say: 'To win a bottle we play cards. Never played? Good, no bad habits. It is <b>only you against the dealer</b>. The better cards win.', at: ['dealer'], next: true },
    { say: 'It is like <b>Texas poker</b>, but instead of two cards you get <b>six</b>. You sort them into <b>three pairs</b>, here in front of you.', at: ['mine'], next: true },
    { say: 'Then <b>five cards</b> land here, for you and the dealer both. On the way you throw two pairs away. Your <b>last pair and these five</b> are your hand.', at: ['board'], next: true },
    { say: '<b>Chips</b> are the money on the table. This bottle costs <b>' + PRICE + '</b> of them. First, <b>buy some chips</b>.', at: [MAIN, '#prize'], ok: ['main'], done: function (h, t) { return t.bar.bought > 0; } },
    { say: function (h, t) { return h.bet < t.bar.blind() ? 'As in blackjack, you <b>bet before you see a card</b>. Win and you get as much again, lose and it is gone. The least you may bet is the <b>blind</b>. <b>Slide some chips.</b>' : 'Good. Now ask for your cards: <b>deal</b>.'; }, at: function (h, t) { return [h.bet < t.bar.blind() ? BET : MAIN]; }, ok: ['main'], done: function (h) { return h.need === 'arrange'; } },
    { say: 'Your six cards, already in three pairs. The dealer has two, face down. A <b>K</b> is a king.', at: ['mine'], next: true },
    { say: 'Cards that <b>match</b> are strong, and you have two kings. Put them together: <b>click the two glowing cards</b> and they swap.', at: function (h, t) { return [1, 2].filter(function (s) { return s !== t.sel.slot; }); }, ok: ['slot1', 'slot2'], done: kings },
    { say: 'Two that match are called <b>a pair</b>. This list has every hand, from weak to strong, and <b>yours lights up</b>. No need to learn it by heart.', at: ['#guide .g-ladder, #guide .g-hands'], next: true },
    { say: 'Now the first three shared cards. Poker people call them <b>the flop</b>. Turn them over.', at: [MAIN], ok: ['main'], done: function (h) { return h.need === 'discard'; } },
    { say: 'You must throw a pair away. Look for what matches the table. Your 7 and 2 match nothing. <b>Click them</b>.', at: [2, 3, 'board'], ok: ['pair1', 'main'], done: function (h) { return !h.alive[1] && h.need === 'discard'; } },
    { say: 'A fourth card, <b>the turn</b>, and one more pair must go. Your 9 matches the 9 on the table, but kings beat nines. <b>Click the 9 and 8</b>.', at: [4, 5, 'board'], ok: ['pair2', 'main'], done: function (h) { return h.need === 'showdown'; } },
    { say: 'The fifth and last card, <b>the river</b>. It changes nothing: you still have two kings. ' + (S.setStake ? '<b>Click them</b> to show them.' : '<b>Show them.</b>'), at: S.setStake ? [0, 1, 'board'] : [MAIN, 'board'], ok: ['main', 'pair0'], done: function (h) { return h.need === 'done'; } },
    { say: 'The dealer\u2019s queen matches the queen on the table: a pair of queens. Yours are kings, and <b>kings are higher. You win!</b>', at: ['board'], next: true },
    { say: 'Your pay. <b>Pot</b>: points for your hand and your cards. The cards you threw away, <b>the muck</b>, count too. <b>Proof</b> multiplies it all. <b>Next hand!</b>', at: [MAIN, '#tally'], ok: ['main'], done: function (h) { return h.no === 2; } },
    { say: 'Not enough for the bottle yet. A drink raises your Proof. <b>Open the menu</b>.', at: ['.menucard'], done: function (h, t) { return t.poured || document.querySelector('.menulist'); } },
    { say: '<b>Order the beer.</b> You win one and a half times as much, but the signs on your cards blur. Every drink takes something, and too many knock you out.', at: function () { return [document.querySelector('.menulist') ? '.dish[data-id="beer"]' : '.menucard']; }, ok: ['beer'], done: function (h, t) { return t.poured; } },
    { say: 'Cheers. <b>Drink it.</b>', at: ['#btn-alt'], ok: ['alt'], done: function (h) { return h.drinks.length > 0; } },
    { say: function (h) { return h.need === 'order' ? 'Now play one yourself. <b>Bet and deal.</b>' : h.need === 'arrange' ? 'Put cards that match together: click two and they swap. Happy? <b>See the flop</b>.' : h.street === 'turn' ? 'And one more. Keep your best pair.' : 'Does anything match the table? Keep that, and <b>throw another pair away</b>. You choose.'; },
      at: function (h, t) { return h.need === 'order' ? [h.bet < t.bar.blind() ? BET : MAIN] : h.need === 'arrange' ? [MAIN] : []; }, ok: ['main', 'slot', 'pair'], free: true, done: function (h) { return h.need === 'showdown'; } },
    { say: 'Feeling brave? <b>All in</b> doubles your win, once per bar. Lose, and half your chips go. This is practice: press it.', at: ['#btn-alt'], ok: ['alt'], done: function (h) { return h.allIn; } },
    { say: 'Now <b>show your cards</b>.', at: function (h) { var p = 2 * h.alive.indexOf(true); return S.setStake ? [p, p + 1] : [MAIN]; }, ok: ['main', 'pair'], done: function (h) { return h.need === 'done'; } },
    { say: 'You have more than ' + PRICE + ' chips. <b>Buy the bottle!</b>', at: ['#prize', MAIN], ok: ['main', 'take'] }
  ];
  L.STEPS = STEPS;

  /* The tour of his room, which is the main menu: what each thing is for. A step whose things are not there is left out. */
  function spot(act) { return '#spots [data-act="' + act + '"]'; }
  var ROOM = [
    { say: 'Welcome home. This is <b>your room</b>, and it is also the menu: click a thing to use it. I am <b>Dicky</b>. I came with the bowl.', at: [spot('dicky')] },
    { say: 'Your <b>bottles</b>. We visit bars and win one in each. Every bottle you win stands here, and there is room for ' + D.WORLDS.length * 7 + '. That is not a problem, that is a collection.', at: [spot('shelf')] },
    { say: 'The <b>time portal</b>, behind that old curtain. Yes, we travel in time. There are ' + D.WORLDS.length + ' worlds. Beat the boss of one and the next one opens. Step in here to go back to any world you have opened.', at: [spot('portal')] },
    { say: '<b>The Sevens</b>: seven lucky ladies, one in each world. Beat the boss of her world and she comes with you. Each one has a trick that helps you at the table.', at: [spot('ladies')] },
    { say: 'Your <b>clothes</b>. You start in your underpants, so there is only one way to go. Buy some here, or win them from bosses. These are for looks. The ones <b>with powers</b> are sold between bars.', at: [spot('player') + '[data-slot="jacket"]'] },
    { say: 'The <b>stash</b>. Money in here is safe from thieves, from hangovers and from you. It stays when a journey ends.', at: [spot('stash')] },
    { say: 'The <b>endless night</b>: one bar after another, until you lose once. The door opens for a cocktail, mixed from one good bottle of every world. Later, then.', at: [spot('endless')] },
    { say: '<b>Trophies</b> for brave and stupid things. Collect ' + D.BIG_BET.unlockAt + ' and you may make the <b>Big Bet</b> at the table.', at: [spot('achievements')] },
    { say: 'Only for looks: change the pictures on your <b>card decks</b>, and the shape of your <b>mouse pointer</b>.', at: [spot('decks'), spot('cursors')] },
    { say: 'The picture tells <b>our story</b> again. The book is <b>how to play</b>: practice with me, for free. The jukebox has the <b>settings</b>: sound, music and this tour.', at: [spot('story'), spot('help'), spot('settings')] },
    { say: 'The <b>suitcase</b> starts a new journey. The old one is lost, but your stash, bottles, decks and clothes stay.', at: ['#spots:has([data-act="continue"]) [data-act="new"]'] },
    { say: 'And the <b>map</b> is where it all happens: it takes you to the bars. <b>Click it</b> when you are ready.', at: [spot('continue') + ', #spots:not(:has([data-act="continue"])) [data-act="new"]'] }
  ];
  var tour = null;                                       // { at: step, steps: those that apply here }
  L.startTour = function () { L.hide(); tour = { at: 0, steps: null }; };
  L.endTour = function () { var on = !!tour; if (on) { tour = null; L.hide(); } return on; };
  L.nextTour = function () { if (tour && tour.steps && ++tour.at >= tour.steps.length) L.endTour(); };
  /* Every frame. Going anywhere else ends the tour. */
  L.tour = function () {
    if (!tour) return;
    if (!document.getElementById('mainmenu') || UI.modalOpen()) { L.endTour(); return; }
    if (!tour.steps) {
      if (!document.querySelector('#spots .spot')) return;
      tour.steps = ROOM.filter(function (s) { return s.at.every(place); }).map(function (s) { return { say: s.say, at: s.at, next: true }; });
    }
    var last = tour.at === tour.steps.length - 1;
    if (show(tour.steps[tour.at], tour.at + 1, tour.steps.length, { bar: {} }, false)) {
      dark.classList.toggle('shield', !last);            // a stray click must not open the thing he talks about; the map at the end may be clicked
      box.querySelector('[data-act="lesson-next"]').textContent = last ? 'Done' : 'Next';
      box.querySelector('[data-act="lesson-end"]').classList.toggle('hidden', last);
    }
    var size = root.innerWidth + 'x' + root.innerHeight + shown;
    if (tour.size !== size) { tour.size = size; settle(); }
  };
  /* His box goes to the first corner where it hides none of the rings. */
  function settle() {
    var tall = root.innerHeight > root.innerWidth, best = null;
    (tall ? ['bottom', 'top'] : ['top right', 'top left', 'bottom right', 'bottom left']).forEach(function (c) {
      box.dataset.corner = c;
      var k = box.getBoundingClientRect(), hidden = 0;
      rings.forEach(function (g) { var r = g.getBoundingClientRect(); hidden += Math.max(0, Math.min(k.right, r.right) - Math.max(k.left, r.left)) * Math.max(0, Math.min(k.bottom, r.bottom) - Math.max(k.top, r.top)); });
      if (!best || hidden < best.hidden) best = { corner: c, hidden: hidden };
    });
    box.dataset.corner = best.corner;
  }

  function val(x, t) { return typeof x === 'function' ? x(t.bar.hand, t) : x; }
  /* May the player do this now? 'slot' in a step allows slot0 to slot5. */
  L.allows = function (at, move) {
    var ok = (STEPS[at].ok || []).some(function (o) { return o === move || o === move.replace(/\d$/, ''); });
    if (!ok && box) box.animate([{ marginRight: '0' }, { marginRight: '0.8em' }, { marginRight: '0' }, { marginRight: '0.5em' }, { marginRight: '0' }], 320);
    return ok;
  };
  /* The step the table has reached. */
  L.reached = function (at, t) { while (STEPS[at].done && STEPS[at].done(t.bar.hand, t)) at++; return at; };

  var box = null, dark = null, holes = [], rings = [], shown = '';
  L.hide = function () { if (box) { box.remove(); dark.remove(); } rings.forEach(function (r) { r.remove(); }); box = dark = null; rings = []; shown = ''; delete document.body.dataset.lesson; };
  function place(m) {
    var a, b;
    if (typeof m === 'number') { a = S.slotBox(m); return { left: a.x - a.w / 2, top: a.y - a.h / 2, width: a.w, height: a.h }; }
    if (m === 'mine') { a = place(0); b = place(5); return { left: a.left, top: a.top, width: b.left + b.width - a.left, height: a.height }; }
    if (m === 'board') return S.boardBox();
    if (m === 'dealer') { a = S.dealerRect(); return a && { left: a.x - a.w / 2, top: a.top, width: a.w, height: a.h }; }
    m = document.querySelector(m);
    return m && m.getBoundingClientRect();
  }
  /* Every frame: the words, a ring round each thing he talks about, and darkness round the rings. While cards are moving the lights are up. */
  L.draw = function (at, t, busy) { show(STEPS[at], at + 1, STEPS.length, t, busy); };
  /* Returns true when he says something new. */
  function show(st, n, of, t, busy) {
    var ui = document.getElementById('ui'), fresh = false;
    if (!box) {
      box = document.createElement('div'); box.id = 'coach';
      box.innerHTML = '<img src="' + UI.url('dicky') + '" alt="Dicky"><p role="status"></p><footer><span></span><button class="btn small" data-act="lesson-next">Next</button><button class="btn small ghost" data-act="lesson-end">Skip</button></footer>';
      dark = document.createElement('div'); dark.id = 'dark';
      dark.innerHTML = '<svg width="100%" height="100%" aria-hidden="true"><mask id="spot"><rect width="100%" height="100%" fill="#fff"/><rect rx="10"/><rect rx="10"/><rect rx="10"/></mask><rect width="100%" height="100%" mask="url(#spot)"/></svg>';
      holes = dark.querySelectorAll('mask rect[rx]');
      ui.appendChild(dark); ui.appendChild(box);
      for (var i = 0; i < 3; i++) { rings[i] = document.createElement('div'); rings[i].className = 'ring'; ui.appendChild(rings[i]); }
    }
    document.body.dataset.lesson = st.next ? 'talk' : 'do';
    if (!busy) {
      var say = val(st.say, t);
      if (say !== shown) {
        shown = say; fresh = true; box.querySelector('p').innerHTML = say; box.querySelector('span').textContent = n + ' / ' + of;
        box.querySelector('[data-act="lesson-next"]').classList.toggle('hidden', !st.next);
      }
    }
    var marks = busy ? [] : val(st.at, t);
    dark.classList.toggle('on', !busy && !st.free);
    rings.forEach(function (r, k) {
      var m = marks[k], b = null;
      if (m !== undefined) b = place(m);
      r.classList.toggle('hidden', !(b && b.width));
      if (!busy) [['x', b ? b.left - 5 : 0], ['y', b ? b.top - 5 : 0], ['width', b && b.width ? b.width + 10 : 0], ['height', b && b.width ? b.height + 10 : 0]].forEach(function (a) { holes[k].setAttribute(a[0], a[1]); });
      if (b) { r.style.left = b.left - 5 + 'px'; r.style.top = b.top - 5 + 'px'; r.style.width = b.width + 10 + 'px'; r.style.height = b.height + 10 + 'px'; }
    });
    return fresh;
  }

  /* The last page: what waits further down the road, one line each. */
  L.page = function () {
    function row(pic, text) { return '<li><img src="' + UI.url(pic) + '" alt=""><span>' + text + '</span></li>'; }
    UI.screen('<div class="center veil"><div class="sheet narrow ready"><h1>You can play!</h1><p>That was practice. ' + D.WORLDS.length * 7 + ' bottles are waiting, and The Bottle is the last. On the way you will meet:</p><ul>' +
      row('medal:2:0', '<b>A clock</b> from world 2 on: ' + D.arrangeSeconds({ world: D.WORLDS[1], worldId: 2, boss: false }) + ' seconds to make your pairs.') +
      row(M.Voxels ? 'power:hat' : 'player:0', '<b>Clothes with powers</b> in the shops.') +
      row('seven:cowgirl:1:0', '<b>Lucky ladies.</b> Beat a world\u2019s boss and she helps you.') +
      row('player:4', '<b>Passing out.</b> Too many drinks, and somebody takes half your money.') +
      '</ul><div class="rowbtns"><button class="btn big" data-act="back">Let\u2019s play</button><button class="btn ghost" data-act="help">Practice again</button>' + (M.Room && !M.Game.state().bar ? '<button class="btn ghost" data-act="tour">Tour of your room</button>' : '') + '</div></div></div>');
  };
})(window);
