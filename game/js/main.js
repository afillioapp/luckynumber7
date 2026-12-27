/* My Lucky Card — controller: saves, screens, and playing the engine's events onto the table. */
(function (root) {
  'use strict';
  var M = root.MLC, D = M.Data, E = M.Engine, P = M.Poker, S = M.Scene, UI = M.UI, Au = M.Audio, A = M.Art, Ach = M.Ach;
  /* index.html?dev = developer access: any bar, endless money. It has a save of its own, so the real one is never touched. */
  var DEV = /[?&]dev\b/.test(root.location.search), SAVE_KEY = DEV ? 'mlc.dev.v1' : 'mlc.save.v1';
  var profile, run = null, slot = 'run', bar = null, runBackup = null, busy = false, deckWorld = 1;
  var rng = P.makeRng((Date.now() ^ (Math.random() * 4294967296)) >>> 0);
  var sel = { slot: -1, pair: -1 };
  var target = null;         // a pick-a-card flow in progress (Jade Princess, Oracle, legendary drink)
  var lesson = null;         // the practice hands of How to play: { at: step, back: what to return to }
  var lastOut = null, backFn = null, themeKey = null, lastSnap = null;

  /* ---------------- save ---------------- */
  function freshProfile() {
    return { v: 1, settings: { sound: true, music: true, ambience: true }, bottles: {}, sevens: {}, theBottle: 0, campaignWon: false, endlessBest: 0, run: null, endless: null, ach: {}, tried: {}, decks: {}, cursors: {}, wardrobe: {}, wears: {}, bare: true, stash: 0 };
  }
  function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        var p = JSON.parse(raw), f = freshProfile();
        if (p && p.v === 1) {
          if (!p.bare) M.Wardrobe.keepOld(p);
          for (var k in f) if (p[k] === undefined) p[k] = f[k];
          Object.keys(p.bottles || {}).forEach(function (bk) { if (p.bottles[bk] === true) p.bottles[bk] = { fill: 0.5, ltd: false, n: 1 }; });
          E.migrate(p);
          p.ach = p.ach || {};
          return p;
        }
      }
    } catch (e) { /* a broken or blocked save just means a fresh start */ }
    return freshProfile();
  }
  /* A world's deck is unlocked once its boss is beaten (the same moment its Seven of Hearts is won). */
  function refreshDecks() {
    var u = {};
    D.SEVEN_ORDER.forEach(function (id, i) { if (profile.sevens && profile.sevens[id] && profile.sevens[id].owned) u[i + 1] = true; });
    A.setDecks(profile.decks, u);
  }
  function save() {
    if (lesson) return true;                 // practice hands leave no trace
    try {
      var live = profile[slot];
      if (bar && runBackup) profile[slot] = JSON.parse(runBackup);   // mid-bar: keep the bar-start state on disk
      localStorage.setItem(SAVE_KEY, JSON.stringify(profile));
      profile[slot] = live;
      return true;
    } catch (e) { profile[slot] = live; return false; /* storage may be unavailable or full; the game still plays */ }
  }

  /* ---------------- the player's clothes ---------------- */
  function dress() {
    if (!M.Room) return;
    var on = M.Wardrobe.look(profile, purse()), j = M.Wardrobe.ITEMS.jacket[on.jacket];
    UI.setLook(on); S.setSleeve(j.sleeve || j.cloth); M.Room.show(profile);
  }
  D.moneyWorld = function () { var r = purse(); return r && r.mode !== 'endless' ? Math.min(7, r.world) : 1; };
  function purse() { return run && !run.over ? run : profile.run && !profile.run.over ? profile.run : null; }
  function closet(slotName) {
    if (slotName) closetSlot = slotName;
    S.setHome(true); M.Room.focus(true);
    UI.player(profile, closetSlot, bar ? 'You can change here, but the shop is closed until you leave the bar.' : (purse() ? purse().cash : 0) + (profile.stash || 0), 'back');
  }
  var closetSlot = 'hat';

  /* ---------------- achievements, dealer talk, the pairing clock ---------------- */
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  var GENERIC_START = ['Sit down, stranger.', 'Ante up, drunk.', 'Feeling lucky?', 'Cards don\u2019t lie. I do.', 'Another thirsty one.'];
  function announce(ids) {
    if (lesson || !ids || !ids.length) return;
    var before = Ach.count(profile) - ids.length;
    ids.forEach(function (id) { UI.achToast(Ach.BY_ID[id]); });
    Au.sfx('magic');
    if (before < D.BIG_BET.unlockAt && Ach.count(profile) >= D.BIG_BET.unlockAt) {
      UI.achToast({ special: true, icon: '\ud83c\udfb2', name: 'The Big Bet', text: 'Before the flop: keep one pair, muck four, triple proof.' });
      if (bar) bar.abilities.bigBet = true;
    }
    save();
  }
  var timer = null, hoverPair = -1, cursorShown = 1, cursorWorld = 1;
  function tickTimer(dt) {
    if (!timer || !bar || !bar.hand || bar.hand.need !== 'arrange') return;
    if (busy || UI.modalOpen() || document.getElementById('screen').classList.contains('show')) return;
    timer.left -= dt;
    var sec = Math.ceil(timer.left);
    if (sec <= 5 && sec > 0 && sec !== timer.tick) { timer.tick = sec; Au.sfx('click'); }
    if (timer.left <= 0) { timer = null; UI.timer(null); timeUp(); return; }
    UI.timer(timer);
  }
  function timeUp() {
    var h = bar.hand;
    if (target) { target = null; UI.modal(null); S.setInteract({ mode: 'none', targets: null, selUid: null }); }
    UI.toast('<b>Time\u2019s up!</b> The dealer turns the flop.', 'bad');
    UI.say('Too slow, friend.', 2);
    sel.slot = -1;
    if (h.mustLock && h.lockedPair < 0) bar.lockPair(0);
    play(bar.flop());
  }

  /* ---------------- small helpers ---------------- */
  function wait(s) { return new Promise(function (res) { setTimeout(res, s * 1000 / S.timeScale); }); }
  function drunkVisual() { return run ? Math.min(1, run.drunk / (E.drunkLimit(run) + 4)) : 0; }
  /* Five stages, each with its own look (css: body[data-drunk]) and sound (Au.setDrunk). */
  var STAGES = ['', '<b>Buzzed.</b> Everything glows, the bass feels great, and is the dealer losing weight?', '<b>Tipsy.</b> The edges blur. Has the dealer always had such lovely hair?',
    '<b>Drunk.</b> Your eyes lose focus. Funny, the dealer is gorgeous.', '<b>Hammered.</b> Your ears ring, your heart pounds. You are in love with the dealer.'];
  function senses(level) { document.body.dataset.drunk = level; Au.setDrunk(level); if (S.setGlow) S.setGlow(level); }
  /* The strongest drink in you this hand decides how the band plays. */
  function band() { Au.setDrink(bar && bar.hand ? Math.max.apply(null, bar.hand.drinks.map(function (id) { return D.DRINKS[id].tier; }).concat(0)) : 0); }
  function feelDrunk() { band(); S.setDrunk(drunkVisual()); senses(run ? UI.drunkLevel(run.drunk, E.drunkLimit(run)) : 0); }

  /* An ordered drink stands on the table, unpaid and without effect, until you click it. */
  var poured = null;
  function pour(id) {
    if (!may(id)) return;
    var chk = bar.canOrder(id);
    if (!chk.ok) { UI.toast(chk.why, 'bad'); Au.sfx('deny'); return; }
    poured = id;
    UI.drinksToggle(false);
    S.setDrinks(bar.hand.drinks.concat(id), bar.hand.drinks.length);
    Au.sfx('glass');
    refresh();
  }
  async function drinkIt() {
    if (busy || !poured || !may('alt')) return;
    var id = poured, b = bar, plain = !D.DRINKS[id].tier, early = plain ? 1500 : 0;      // nobody toasts with water
    poured = null; busy = true;
    UI.drinkMenu(null); UI.mainBtn('', false); UI.altBtn(null);
    UI.dickySay(null);
    if (!plain) UI.youSay(D.toastLine(id));
    if (!plain) setTimeout(function () { Au.sfx('glass'); S.dickyReact('happy'); }, 1050);      // the clink against Dicky's bowl
    if (S.drinkUp) {
      if (!plain) setTimeout(function () { Au.sfx('glass'); }, 550);
      [2850, 3200, 3550].forEach(function (ms) { setTimeout(function () { Au.sfx('drink'); }, ms - early); });
      await S.drinkUp(plain);
    } else { await wait(plain ? 0.6 : 2.6); Au.sfx('drink'); }
    UI.youSay(null); Au.burp(id); UI.tint(D.DRINKS[id].icon.color, !plain);
    busy = false;
    if (b === bar && bar.hand) await play(bar.orderDrink(id));
  }
  function overDrink(ev) {
    if (!poured || busy || !bar || UI.modalOpen()) return false;
    if (S.overDrink) return S.overDrink(ev.clientX, ev.clientY);
    var d = S.drinkPos(bar.hand.drinks.length), p = S.project(d.x, 0.3, d.z);
    return Math.hypot(p.x - ev.clientX, p.y - ev.clientY) < 45;
  }
  async function setWorld(world, info) {
    var key = world.key + (info ? '|' + info.dealer : '');
    var changed = themeKey !== null && themeKey.split('|')[0] !== world.key;
    if (changed) await S.fadeTo(1, 0.25);
    S.setTheme(D.saloonWorld(world, info), info || null);
    UI.setTheme(world);
    showCursor(world.id);
    Au.music(world.key);
    Au.ambience(info ? world.id : 0, info ? world.bars.findIndex(function (b) { return b.name === info.name; }) + 1 : 1);
    themeKey = key;
    S.fadeTo(0, 0.5);
    dress();
  }
  function showCursor(w) { cursorShown = w; M.Cursors.apply(M.Cursors.config(profile.cursors, w)); }
  function shopName(info) { return info.mode === 'endless' ? 'The Back Room' : info.world.shop; }

  /* ---------------- screens ---------------- */
  /* What the player sees between journeys: 'menu' or 'settings'. Screens opened from one of them come back to it. */
  var place = 'menu';
  function drawPlace() { if (place === 'settings') UI.settings(profile); else UI.title(profile); }
  function redrawSettings() {
    var open = UI.modalOpen();
    if (!bar && document.querySelector('#screen [data-act="sound"]')) drawPlace();      // only the screens that show these switches; the map stays where it is
    if (open) { if (bar) UI.pause(profile); else UI.more(profile); }
    UI.menuBar(profile);
  }
  function goTitle() {
    bar = null; run = null; target = null; runBackup = null; UI.menuBar(profile);
    UI.showHud(false); UI.modal(null);
    S.setMode('title'); S.setDrunk(0); senses(0); band(); poured = null; S.setHighlight(null); S.setDrinks([]);
    var w = D.WORLDS[(profile.run && !profile.run.over ? profile.run.world : 1) - 1];
    setWorld(w, null);
    if (S.hasCards()) S.clearTable();
    S.titleCards(true);
    drawPlace();
    M.Lesson.endTour();
    if (M.Room && !DEV && !profile.seenRoom && place === 'menu') { profile.seenRoom = true; M.Lesson.startTour(); }   // written to the save when the player closes it
  }

  /* Developer access: straight to a bar (world 0 = that bar of the endless night), with the Sevens of the worlds before it. */
  function devGo(w, b) {
    UI.modal(null); bar = null; runBackup = null; lastOut = null;
    if (S.setHome) { S.setHome(false); M.Room.focus(false); }
    slot = w ? 'run' : 'endless';
    run = profile[slot] = E.newRun(w ? 'campaign' : 'endless');
    if (w) { run.world = run.reachW = w; run.bar = run.reachB = b; } else run.endlessN = b;
    D.SEVEN_ORDER.forEach(function (id, i) { if (i + 1 < w && !(profile.sevens[id] && profile.sevens[id].owned)) profile.sevens[id] = { owned: true, xp: 0 }; });
    run.cash = 999999; refreshDecks(); showStage();
  }
  function showStage() {
    place = 'menu'; dress();
    S.titleCards(false);
    UI.showHud(false);
    S.setMode('table');
    feelDrunk();
    var info = E.barInfo(run);
    if (run.stage === 'dead' || run.over) { profile[slot] = null; save(); goTitle(); return; }
    if (run.stage === 'wish') {
      setWorld(info.world, null);
      if (!run.wishOpts) run.wishOpts = E.wishOptions(run, rng);
      var out = lastOut && lastOut.seven ? lastOut : { info: info, seven: info.world.seven, newSeven: false, bottleKey: info.bottleKey, bottleName: info.bottleName, rewards: { lines: [], total: 0 } };
      save();
      UI.wish(out, run.wishOpts, E.nextUnit(run));
      return;
    }
    if (run.stage === 'final') {
      setWorld(info.world, null);
      UI.finale(lastOut && lastOut.bottleFill !== undefined ? lastOut : { bottleFill: profile.theBottle || 0.05 });
      return;
    }
    if (run.stage === 'shop') {
      setWorld(info.world, null);
      if (!run.shop) E.rollShop(run, rng);
      save();
      UI.shop(run, shopName(info), profile);
      return;
    }
    run.stage = 'map';
    setWorld(info.world, null);
    save();
    UI.map(run, info, profile);
  }

  async function enterBar() {
    if (busy || !run) return;
    busy = true;
    runBackup = lesson ? null : JSON.stringify(run);
    bar = lesson ? M.Lesson.bar(run) : new E.Bar(run, profile.sevens, rng, { abilities: { bigBet: Ach.bigBetUnlocked(profile) } });
    var info = bar.info;
    UI.screen(null);
    await setWorld(info.world, info);
    S.setMode('table');
    UI.setBar(info); UI.menuBar(profile);
    UI.resetChips();
    UI.banner(null); UI.tally(null); UI.pairLabels(null); UI.floatLabel('muck-label', '');
    UI.showHud(true);
    if (info.boss) { Au.sfx('boss'); S.dealerPulse(); UI.toast('<b>' + info.dealer + '</b>: ' + info.gimName, 'boss'); }
    S.setChips(0);
    var worn = M.Room && M.Wardrobe.look(profile), bare = worn && worn.jacket === 'none' && worn.legs === 'none';
    UI.say(bare && Math.random() < 0.5 ? pick(D.HERO.bare) : D.QUIPS.start[info.gim] || pick(GENERIC_START), 3.4);
    busy = false;
    if (bar.loan) UI.toast('Your pocket is empty. The barkeeper lends you <b>' + D.dollars(bar.loan) + '</b> and will take it back from your next win.', 'gold');
    nextHand();
  }

  /* Buying chips: buying = how many dollars the slider shows, null once you are playing. */
  var buying = null;
  function offerChips() {
    var i = bar.info, u = i.unit, most = bar.canBuy();
    buying = Math.max(i.buyMin, Math.min(most, Math.floor((run.cash - 10 * u) / 10) * 10));      // leaves enough for a few drinks
  }
  function buyChips() {
    var n = buying; buying = null;
    if (n > 0 && !bar.buyChips(n).ok) { Au.sfx('deny'); if (!bar.bought) offerChips(); refresh(); return; }
    if (n > 0) { Au.sfx('coin'); S.setChips(bar.chips / bar.info.target); if (S.setStake) S.setStake(bar.hand.bet / bar.chips); }
    refresh();
  }

  async function nextHand() {
    sel.slot = -1; sel.pair = -1; target = null; timer = null; UI.timer(null);
    S.setDealerMood('neutral');
    S.setChips(bar.chips / bar.info.target);
    S.setHighlight(null);
    S.setInteract({ mode: 'none', selSlot: -1, selPair: -1, targets: null, locked: -1, hoverUid: null });
    UI.banner(null); UI.tally(null); UI.floatLabel('muck-label', ''); UI.tint(null);
    if (!bar.bought) offerChips(); else buying = null;
    await play(bar.startHand());
  }

  /* The best hand you can see right now; hidden cards never count, so the ladder gives nothing away. */
  function bestSeen() { return Math.max.apply(null, (bar.snap().hints || []).map(function (x) { return x ? x.cat : -1; }).concat(-1)); }
  function showGuide(h) {
    UI.guide({ buy: h.need === 'order' && buying !== null ? { n: buying, min: bar.bought ? 0 : bar.info.buyMin, max: bar.canBuy(), full: bar.canBuy() + bar.bought >= bar.info.buyMax } : null, more: h.need === 'order' && bar.bought ? bar.canBuy() : 0,
      blind: bar.blind(), bet: h.bet, chips: bar.chips, open: h.need === 'order', cat: h.need === 'done' ? (h.result ? h.result.player.cat : -1) : S.setStake ? bestSeen() : -1,
      points: D.HANDS.map(function (x, i) { return x.base + x.inc * ((run.levels[i] || 1) - 1); }) });
  }
  var lastClink = 0;
  function stake(n, live) {
    if (busy || !bar || !bar.placeBet(n > 0 ? Math.max(n, bar.blind()) : 0).ok) return;
    var h = bar.hand;
    dealBtn();
    if (S.setStake) { S.setStake(h.bet / bar.chips); if (!(live && performance.now() - lastClink < 90)) { lastClink = performance.now(); Au.sfx('chip'); } if (!live) showGuide(h); return; }
    if (h.bet) S.potShow(1 + 3 * h.bet / bar.chips); else S.potTo('player');
    if (!live) { Au.sfx('chip'); showGuide(h); }
  }
  /* Dicky feels every drink you take. Sober: calm. Tipsy: dances. Drunk: giddy. Very drunk or worse: in tears. Hands won and lost only pass over his face. */
  var DICKY_MOOD = ['neutral', 'happy', 'happy', 'sad', 'sad'];
  /* Click the bottle to buy it with the chips on the table. */
  async function takePrize() {
    if (busy || !bar || bar.over !== 'won' || !may('take')) return;
    if (bar.info.bottleKey) {
      busy = true;
      UI.prize(bar.info, 'taken'); UI.mainBtn('', false);
      Au.sfx('bottle');
      await S.wait(0.8);
      busy = false;
    }
    finishBar();
  }

  async function finishBar() {
    if (busy) return;
    if (lesson) { endLesson(true); return; }
    busy = true;
    var out = bar.finish(profile);
    lastOut = out;
    if (out.newSeven) refreshDecks(); // beating a world's boss unlocks its deck
    timer = null; UI.timer(null); UI.betBtn(null); UI.say(null); UI.dickySay(null);
    S.setChips(-1);
    announce(Ach.onBarEnd(profile, out));
    bar = null; runBackup = null;
    save();
    UI.showHud(false);
    UI.banner(null); UI.tally(null);
    S.setHighlight(null); S.setDrinks([]);
    await S.clearTable();
    feelDrunk();
    busy = false;
    if (out.won) {
      Au.sfx('bottle');
      if (run.stage === 'wish') { run.wishOpts = E.wishOptions(run, rng); save(); UI.wish(out, run.wishOpts, E.nextUnit(run)); }
      else if (run.stage === 'final') UI.finale(out);
      else UI.win(out, run.cash);
    } else {
      Au.sfx('passout');
      UI.lose(out, run);
    }
  }

  /* ---------------- How to play: practice hands (js/lesson.js) ---------------- */
  /* Everything here happens to a copy of the profile and a journey of its own. A bar you were in waits, and comes back exactly as it was. */
  function may(move) { return !lesson || M.Lesson.allows(lesson.at, move); }
  async function startLesson() {
    if (busy || lesson) return;
    if (target) cancelTarget();
    UI.modal(null); UI.screen(null); A.onDeckChange = null;
    if (S.setHome) { S.setHome(false); M.Room.focus(false); }
    S.titleCards(false); Au.sfx('click');
    var back = { profile: profile, run: run, bar: bar, slot: slot, runBackup: runBackup, timer: timer, poured: poured, buying: buying };
    var copy = JSON.parse(JSON.stringify(profile));
    copy.settings = profile.settings; copy.run = copy.endless = null;
    if (bar) await clearBar();
    lesson = { at: 0, back: back }; bar = null; profile = copy; run = M.Lesson.run(); poured = null; timer = null;
    feelDrunk();
    await enterBar();
  }
  async function clearBar() {
    busy = true;
    UI.timer(null); UI.betBtn(null); UI.say(null); UI.dickySay(null); UI.youSay(null); UI.banner(null); UI.tally(null); UI.tint(null); UI.drinkMenu(null);
    S.setChips(-1); S.setHighlight(null); S.setDrinks([]);
    await S.clearTable();
    busy = false;
  }
  async function endLesson(won) {
    var b = lesson.back;
    lesson.over = true; M.Lesson.hide(); UI.showHud(false);
    await clearBar();
    lesson = null;
    profile = b.profile; run = b.run; bar = b.bar; slot = b.slot; runBackup = b.runBackup; timer = b.timer; poured = b.poured; buying = b.buying;
    sel.slot = sel.pair = -1; UI.menuBar(profile);
    if (bar) {
      var h = bar.hand;
      await setWorld(bar.info.world, bar.info);
      UI.setBar(bar.info, h.borrow); UI.resetChips(); UI.showHud(true);
      S.setChips(bar.chips / bar.info.target); if (S.setStake) S.setStake(bar.chips ? h.bet / bar.chips : 0);
      S.setDrinks(poured ? h.drinks.concat(poured) : h.drinks, poured ? h.drinks.length : undefined);
      S.sync(bar.snap()); refresh();
      backFn = function () { UI.screen(null); };
    } else { backFn = run ? showStage : goTitle; if (!won) backFn(); }
    if (won) M.Lesson.page();
  }
  function tickLesson() {
    if (!lesson || lesson.over || !bar || !bar.hand) return;
    if (lesson.quit) { M.Lesson.hide(); if (!busy) endLesson(); return; }
    var t = { bar: bar, poured: poured, sel: sel };
    if (!busy) lesson.at = M.Lesson.reached(lesson.at, t);
    M.Lesson.draw(lesson.at, t, busy);
  }

  /* ---------------- playing events ---------------- */
  var TOASTS = {
    rock: 'The table rocks: two of your cards trade places.',
    drift: 'Your cards drift between pairs.',
    undertow: 'The undertow pulls your lowest card away.',
    hermes: 'Hermes swaps one of your cards with the deck.',
    drain: 'Dracula drains your highest card.',
    kiss: "Vampire's Kiss: you take his best card.",
    current: 'Crosscurrent: the lowest community card is swept away.',
    interference: 'Alien interference: a community card goes dark until the river.',
    styx: 'The Styx takes a pair.',
    lethe: 'The dealer forgets a card.',
    stella: 'Agent Stella abducts his best card.',
    smite: "Zeus' Own Thunder smites his best card."
  };

  async function playEvent(e) {
    var st = e.st, h = st.hud, keep = false;
    lastSnap = st;
    switch (e.t) {
      case 'handStart':
        UI.dickySay(null);
        S.setDrinks([]); poured = null;
        UI.setBar(bar.info, e.borrow);
        if (bar.info.pressure.id === 'tab' && bar.handsLeft === 1) { Au.sfx('lastcall'); UI.toast('<b>Last call!</b> One hand left, then the doors close.', 'boss'); }
        if (e.borrow) UI.toast('Zeus borrows <b>' + D.GIMMICKS[e.borrow].name + '</b>', 'boss');
        break;
      case 'drink': {
        var d = D.DRINKS[e.id];
        S.setDrinks(h.drinks);
        S.burst('fizz', S.drinkPos(h.drinks.length - 1), { color: A.rgb(d.icon.color) });
        Au.sfx('glass');
        var before = +document.body.dataset.drunk || 0;
        feelDrunk();
        if (+document.body.dataset.drunk > before) UI.toast(STAGES[document.body.dataset.drunk], 'bad');
        announce(Ach.onDrink(profile, e.id, e.risk, !(bar && bar.over === 'lost')));
        if (e.risk > 0) { S.dickyReact('shock'); UI.toast(d.name + ': you wobble (' + Math.round(e.risk * 100) + '% risk). Dicky looks worried…', 'bad'); }
        else if (d.tier > 0) UI.toast(d.name + (d.fx && d.fx.randomMult ? ': ×? until the showdown' : ''), 'good');
        await wait(e.risk > 0 ? 0.7 : 0.15);
        break;
      }
      case 'pay':
        Au.sfx('chip');
        if (e.broke) UI.toast('You cannot pay the ' + e.label.toLowerCase() + '. Proof halved this hand.', 'bad');
        else UI.toast(e.label + ' ' + D.dollars(-e.amount));
        await wait(0.2);
        break;
      case 'deal':
        UI.drinkMenu(null);
        S.sync(st, { stagger: 0.075 });
        for (var i = 0; i < 6; i++) Au.sfx('card', i * 0.075);
        await wait(1.15);
        break;
      case 'board':
        var how = bar.info.boss && S.dealStyle ? S.dealStyle(bar.info.gim) : null, cards = e.street === 'flop' ? 3 : 1;      // every boss deals in their own way
        S.sync(st, { stagger: how ? how.gap : 0.13, deal: how });
        if (how) S.dealerPulse();
        for (var j = 0; j < cards; j++) Au.sfx(how ? how.land[3] : 'card', how ? j * how.gap + how.secs : j * 0.13);
        await wait(how ? (cards - 1) * how.gap + how.secs + 0.45 : cards === 3 ? 0.85 : 0.6);
        break;
      case 'swapSlots':
        S.sync(st);
        Au.sfx('card');
        if (e.reason !== 'you') { UI.toast(TOASTS[e.reason] || 'Two cards trade places.', 'bad'); await wait(0.6); }
        else await wait(0.1);
        break;
      case 'replace':
        S.burst('spark', S.slotPos(e.slot), { color: e.reason === 'summon' ? [0.3, 1, 0.6] : [0.9, 0.5, 1] });
        S.sync(st);
        Au.sfx(e.reason === 'summon' ? 'magic' : 'whoosh');
        UI.toast(TOASTS[e.reason] || 'A new card answers the call.', e.reason === 'summon' ? 'good' : 'bad');
        await wait(0.7);
        break;
      case 'exchange':
        S.burst('spark', S.slotPos(e.slot), { color: [1, 0.2, 0.3] });
        S.sync(st);
        Au.sfx('whoosh'); S.dealerPulse();
        UI.toast(TOASTS[e.reason], e.reason === 'kiss' ? 'good' : 'bad');
        await wait(0.8);
        break;
      case 'defect':
        S.burst('spark', S.slotPos(e.slot), { color: [1, 0.5, 0.75] });
        S.sync(st);
        Au.sfx('whoosh'); S.dealerPulse();
        UI.toast('One of your cards defects to her hand.', 'bad');
        await wait(0.8);
        break;
      case 'boardSwap':
        S.sync(st);
        Au.sfx('whoosh');
        UI.toast(TOASTS[e.reason], 'bad');
        await wait(0.7);
        break;
      case 'tax':
        S.dealerPulse(); Au.sfx('boss');
        UI.toast(e.by === 'priest' ? '<b>Divine Tax:</b> the High Priest demands your highest card. Pay ' + D.dollars(e.st.hud.tax.cost) + ' or give it up.'
          : '<b>Strategic Omniscience:</b> Athena names your strongest pair. Pay ' + D.dollars(e.st.hud.tax.cost) + ' or give up one of its cards.', 'boss');
        S.setInteract({ mode: 'target', targets: e.slots.map(function (s) { return bar.hand.player[s].uid; }), selUid: null });
        await wait(0.5);
        break;
      case 'kill':
        S.sync(st);
        if (e.reason === 'tax') {
          Au.sfx('whoosh'); S.dealerPulse();
          S.burst('spark', S.slotPos(e.slot), { color: [1, 0.8, 0.3] });
          UI.toast('You give the card up.', 'bad');
        } else if (e.reason === 'bolt') {
          S.flash(0.9, 0.9, 1); S.shake(1); Au.sfx('thunder');
          S.burst('spark', S.slotPos(e.slot), { color: [1, 0.95, 0.6], n: 50 });
          UI.toast('Thunderbolt! One of your cards burns.', 'bad');
        } else {
          Au.sfx('whoosh');
          UI.toast('The air leaks: ' + e.count + ' card' + (e.count > 1 ? 's drown' : ' drowns') + '.', 'bad');
        }
        await wait(0.7);
        break;
      case 'discard':
        S.sync(st);
        Au.sfx('discard');
        S.burst('puff', { x: -4.55, y: 0.2, z: -0.5 }, { color: [0.8, 0.75, 0.65] });
        if (e.reason !== 'you') { UI.toast(TOASTS[e.reason], 'bad'); S.dealerPulse(); await wait(0.8); }
        else await wait(0.35);
        break;
      case 'dealerLose':
        S.sync(st);
        S.burst('beam', { x: 0, y: 0.2, z: -2.15 }, { color: e.reason === 'smite' ? [1, 0.95, 0.5] : [0.4, 1, 0.6] });
        if (e.reason === 'smite') { S.flash(0.8, 0.8, 0.9); S.shake(0.8); Au.sfx('thunder'); } else Au.sfx('magic');
        UI.toast(TOASTS[e.reason], 'good');
        await wait(0.7);
        break;
      case 'redraw':
        S.sync(st, { stagger: 0.1 });
        Au.sfx('whoosh');
        UI.toast('The tide turns: a new flop.', 'good');
        await wait(0.8);
        break;
      case 'seven': {
        announce(Ach.onSeven(profile));
        var sv = D.SEVENS[e.id];
        Au.sfx('magic');
        S.burst('spark', { x: 4.6, y: 0.6, z: 0.9 }, { color: [1, 0.35, 0.5], n: 40 });
        UI.toast('<b>' + sv.name + '</b> · ' + sv.power, 'good');
        if (e.id === 'countess') UI.toast('Night vision: you see everything this street.', 'good');
        if (e.id === 'muse') UI.toast('Your card ascends one rank.', 'good');
        S.sync(st);
        await wait(0.45);
        break;
      }
      case 'resurrect':
        S.burst('spark', S.slotPos(e.slot), { color: [0.4, 0.85, 1] });
        S.sync(st);
        UI.toast('Back from the dead.', 'good');
        await wait(0.6);
        break;
      case 'lockPair':
        S.setInteract({ locked: e.pair });
        Au.sfx('click');
        break;
      case 'bigBet':
        Au.sfx('boss'); S.shake(0.5); S.dealerPulse(); S.setDealerMood('shock');
        UI.toast('<b>THE BIG BET.</b> Four cards to the muck. Proof \u00d73.', 'boss');
        UI.say('You\u2019re mad. I like it.', 2.4);
        await wait(0.5);
        break;
      case 'allIn':
        Au.sfx('boss'); S.shake(0.4);
        UI.toast('<b>ALL IN.</b> Double proof. Lose and half your chips go.', 'boss');
        break;
      case 'hadesSwap':
        UI.toast("Dead man's hand: Hades hands you back the first pair you killed.", 'boss');
        S.dealerPulse(); Au.sfx('whoosh');
        S.sync(st);
        await wait(1.0);
        break;
      case 'visitorRedraw':
        UI.toast('The Visitor reads your sober mind and redraws.', 'bad');
        S.dealerPulse(); Au.sfx('whoosh');
        S.sync(st);
        await wait(0.9);
        break;
      case 'toast':
        UI.toast(e.msg, e.tone);
        await wait(0.3);
        break;
      case 'showdown': {
        var r = e.result;
        keep = true;
        UI.pairLabels(null);
        S.setInteract({ mode: 'none', locked: -1 });
        S.sync(st);
        Au.sfx('flip'); Au.sfx('flip', 0.12);
        await wait(0.95);
        S.setHighlight(r.outcome === 'lose' ? r.dealerBestUids : r.playerBest, r.outcome === 'lose' ? [1, 0.3, 0.25] : [1, 0.82, 0.3]);
        var sub = r.outcome === 'lose'
          ? '<b>' + r.dealer.name + '</b> beats your ' + r.player.name
          : (r.outcome === 'tie' ? 'Both hold <b>' + r.player.name + '</b>' : '<b>' + r.player.name + '</b> beats ' + r.dealer.name);
        UI.clearToasts();
        UI.banner(r.outcome, r.outcome === 'win' ? 'You win' : (r.outcome === 'tie' ? 'Push' : 'Dealer wins'), sub);
        UI.tally(r);
        if (r.outcome === 'win') {
          var big = r.gained >= h.target * 0.4;
          S.burst(big ? 'bigwin' : 'win', { x: 0, y: 0.3, z: -0.3 });
          Au.sfx(big ? 'bigwin' : 'win'); Au.sfx('chip', 0.3); Au.sfx('chip', 0.42);
          if (big) S.shake(0.5);
        } else if (r.outcome === 'tie') Au.sfx('tie');
        else { Au.sfx('lose'); S.shake(0.45); S.dealerPulse(); }
        feelDrunk();
        S.potShow(1 + r.score.potSum / 90);
        if (r.outcome === 'win') { S.setDealerMood(big ? 'shock' : 'mad'); S.dickyReact(big ? 'big' : 'win'); UI.say(pick(D.QUIPS.lose), 2.6); }
        else if (r.outcome === 'lose') { S.setDealerMood('smug'); S.dickyReact('lose');
          var gloat = pick(D.QUIPS.win), cat = r.player.cat;
          UI.say(gloat, 2.6);
          UI.dickySay(D.dickyLine({ dealer: gloat, bet: h.bet, high: cat === 0, close: cat > 0 && cat === r.dealer.cat, strong: cat >= 3 && cat !== r.dealer.cat, drunk: UI.drunkLevel(bar.hud().drunk, bar.hud().limit) >= 2, last: bar.handsLeft === 1 }), 1.3);
        }
        else UI.say(pick(D.QUIPS.tie), 2.2);
        (function (b, who) {
          setTimeout(function () { S.potTo(who); }, 700 / S.timeScale);
          setTimeout(function () { if (bar === b && bar.hand) S.setChips(bar.chips / bar.info.target); }, 1500 / S.timeScale);
        })(bar, r.outcome === 'lose' ? 'dealer' : 'player');
        announce(Ach.onShowdown(profile, bar));
        break;
      }
      case 'barWon':
        S.setDealerMood('shock');
        S.dickyReact('big');
        UI.say(pick(D.QUIPS.beaten), 3);
        await wait(0.4);
        Au.sfx('coin');
        break;
      case 'barLost':
        S.setDealerMood('smug');
        UI.say(pick(D.QUIPS.out), 3); UI.dickySay(null);
        S.dickyReact(e.reason === 'passout' ? 'shock' : 'lose');
        if (e.reason === 'passout') { S.setDrunk(1); senses(4); S.shake(1); UI.toast('<b>Everything goes dark…</b>', 'bad'); await wait(1.2); }
        break;
      default:
        S.sync(st);
    }
    UI.hud(h, { keepScore: keep || (bar && bar.hand && bar.hand.need === 'done') });
  }

  /* Once the cards are on their way the buttons are done; refresh() brings back the ones for the next move. Swapping two cards leaves them alone. */
  var BIG_MOVES = ['deal', 'board', 'discard', 'redraw', 'showdown'];
  function clearBtns() { UI.mainBtn('', false); UI.altBtn(null); UI.betBtn(null); }

  async function play(res) {
    if (!res || !res.ok) {
      if (res && res.why && res.why !== 'not now') UI.toast(res.why, 'bad');
      Au.sfx('deny');
      return false;
    }
    busy = true;
    if (res.events.some(function (e) { return BIG_MOVES.indexOf(e.t) >= 0; })) clearBtns();
    try {
      for (var i = 0; i < res.events.length; i++) await playEvent(res.events[i]);
      // the engine deals the next street by itself once a pair has gone
      while (bar && !bar.over && bar.hand && bar.hand.need === 'advance') {
        var r2 = bar.advance();
        if (!r2.ok) break;
        for (var j = 0; j < r2.events.length; j++) await playEvent(r2.events[j]);
      }
    } finally { busy = false; }
    refresh();
    if (bar && bar.over && bar.overReason === 'passout') { await wait(0.3); finishBar(); }
    return true;
  }

  /* ---------------- controls for the current moment ---------------- */
  function hintFor(h) {
    if (target) return target.hint;
    if (h.need === 'order' && buying !== null) return bar.bought ? 'Slide to choose how many more chips you want.' : D.dollars(1) + ' buys one chip. Keep some money in your pocket: it pays for the drinks.';
    if (h.need === 'order') return poured ? 'Click the glass to drink it. You only pay, and it only counts, once you drink.' : (bar.hand.bet < bar.blind() ? 'Slide at least ' + bar.blind() + ' chips to the middle: your blind. Order a drink if you dare.' : 'Order a drink for a multiplier, or play it sober. Then deal.');
    if (h.need === 'arrange') {
      if (h.noSwap) return 'Your cards are shuffled blind. Nothing to arrange: see the flop.' + (timer ? ' The clock is running.' : '');
      if (h.mustLock && h.lockedPair < 0) return 'Hubris: click the label under the pair you will take to the showdown.';
      return 'Click two cards to swap them. Build the three pairs you want, then see the flop.' + (timer ? ' <b>The clock is running.</b>' : '');
    }
    if (h.need === 'discard') return (h.street === 'flop' ? 'The flop. ' : 'The turn. ') + 'Click the pair you will throw away. Its cards join your muck.';
    if (h.need === 'showdown') return S.setStake ? 'The river. Click your green cards to show them to the dealer.' : 'The river. Your last pair plays the dealer.';
    if (h.need === 'tax') return h.tax.slots.length > 1 ? 'Pay ' + D.dollars(h.tax.cost) + ', or click the named card you will give up.' : 'Pay ' + D.dollars(h.tax.cost) + ' to keep the glowing card, or give it up.';
    return '';
  }
  function labels(snap, h) {
    if (!snap || !snap.hints || h.need === 'order' || h.need === 'done') return null;
    var out = [];
    for (var p = 0; p < 3; p++) {
      var hi = snap.hints[p];
      if (!hi) { out.push(null); continue; }
      var it = { text: hi.text, cls: hi.cat >= 2 ? 'strong' : '', click: false };
      if (target && target.kind === 'bigbet') { it.click = true; it.cls = 'sel'; it.text = 'Bet it all \u00b7 ' + hi.text; }
      else if (h.need === 'arrange' && h.mustLock) {
        it.click = true;
        if (h.lockedPair === p) { it.cls = 'lock'; it.text = 'Announced: ' + hi.text; } else it.text = 'Announce · ' + hi.text;
      } else if (h.need === 'discard') {
        it.click = h.lockedPair !== p;
        if (h.lockedPair === p) { it.cls = 'lock'; it.text = 'Announced: ' + hi.text; }
        else if (sel.pair === p) { it.cls = 'sel'; it.text = 'Throw away · ' + hi.text; }
      } else if (h.need === 'showdown' && S.setStake) { it.click = true; it.cls = 'ready'; it.text = 'Show \u00b7 ' + hi.text; }
      else if (h.lockedPair === p) { it.cls = 'lock'; }
      out.push(it);
    }
    return out;
  }

  /* No blind, no cards. */
  function dealBtn() {
    if (bar.hand.need !== 'order') return;
    if (buying !== null) { UI.mainBtn(buying ? 'Buy ' + D.dollars(buying) + ' of chips' : 'Back to the table', true); UI.hint(hintFor(bar.hand)); return; }
    var cost = bar.tableFee(), short = bar.hand.bet < bar.blind();
    UI.mainBtn(short ? 'Blind: ' + bar.blind() + ' chips' : (poured ? 'Leave it and deal' : 'Deal') + (cost ? ' · ' + D.dollars(cost) : ''), !short);
    UI.hint(hintFor(bar.hand));
  }
  function refresh() {
    if (!bar || !bar.hand) return;
    var h = bar.hand, hud = bar.hud(), snap = bar.snap();
    UI.prize(bar.info, bar.over === 'won' ? 'won' : 'stand');
    lastSnap = snap;
    var tipsy = UI.drunkLevel(hud.drunk, hud.limit); S.setDickyMood(DICKY_MOOD[tipsy], tipsy);
    UI.hud(hud, { keepScore: h.need === 'done' });
    UI.sevens(D.SEVEN_ORDER.map(function (id) { return bar.sevenState(id); }));
    UI.trinkets(run);
    feelDrunk();
    UI.hint(hintFor(h));
    document.body.dataset.need = target ? '' : h.need;              // css puts the main button where the table is free
    if (S.setAside) S.setAside(h.need === 'done');
    showGuide(h);
    UI.pairLabels(labels(snap, h));
    UI.floatLabel('muck-label', hud.muck ? 'Muck +' + hud.muck : '');
    if (h.need === 'arrange' && bar.info.seconds && (!timer || timer.hand !== h.no)) timer = { hand: h.no, left: bar.info.seconds, total: bar.info.seconds, tick: 99 };
    if (h.need !== 'arrange') timer = null;
    UI.timer(timer);
    UI.betBtn(!target && h.need === 'arrange' && bar.canBigBet() ? 'The Big Bet \u00d73' : null);
    announce(Ach.onState(profile, run, E.pockets(run)));
    if (target) {
      UI.mainBtn('', false);
      UI.altBtn('Cancel', true);
      UI.drinkMenu(null);
      return;
    }
    if (h.need === 'order') {
      UI.drinkMenu(bar.menu(), bar.info.unit);
      dealBtn();
      UI.altBtn(poured ? 'Drink it' : null, true);
      S.setInteract({ mode: 'none', selSlot: -1, selPair: -1 });
    } else if (h.need === 'arrange') {
      UI.drinkMenu(null);
      UI.mainBtn('See the flop', !(h.mustLock && h.lockedPair < 0));
      UI.altBtn(h.summons > 0 ? 'Sacrifice a card' : null);
      S.setInteract({ mode: h.noSwap ? 'none' : 'swap', selSlot: sel.slot, selPair: -1, locked: h.lockedPair });
    } else if (h.need === 'discard') {
      UI.mainBtn(sel.pair >= 0 ? 'Throw this pair away' : S.setStake ? '' : 'Pick a pair to throw away', sel.pair >= 0);      // the voxel view: click the pair itself
      UI.altBtn(h.redraws > 0 && bar.canRedrawFlop() ? 'Redraw the flop' : null);
      S.setInteract({ mode: 'pair', selPair: sel.pair, selSlot: -1, pairColor: [1, 0.25, 0.2], locked: h.lockedPair });
    } else if (h.need === 'showdown') {
      UI.mainBtn(S.setStake ? '' : 'Showdown', true);          // the voxel view: your green cards are the button
      UI.altBtn(bar.canAllIn() ? 'All in ×2' : null, true, true);
      S.setInteract({ mode: S.setStake ? 'ready' : 'none', selPair: -1, selSlot: -1, locked: -1 });
    } else if (h.need === 'tax') {
      UI.mainBtn('Pay ' + D.dollars(h.tax.cost), run.cash >= h.tax.cost);
      UI.altBtn(h.tax.slots.length > 1 ? null : 'Give it up', true);
      S.setInteract({ mode: 'target', targets: h.tax.slots.map(function (s) { return h.player[s].uid; }), selUid: null });
    } else if (h.need === 'done') {
      UI.drinkMenu(null);
      UI.altBtn(null);
      UI.mainBtn(bar.over === 'won' ? (bar.info.bottleKey ? 'Buy the bottle · ' + D.dollars(bar.info.target) : 'Collect your winnings') : (bar.over === 'lost' ? 'Stagger out' : 'Next hand'), true);
      S.setInteract({ mode: 'none' });
    } else {
      UI.mainBtn('', false); UI.altBtn(null);
    }
  }

  /* ---------------- player actions ---------------- */
  async function mainAction() {
    if (busy || !bar || !bar.hand || target || !may('main')) return;
    var h = bar.hand;
    Au.sfx('click');
    if (h.need === 'order') {
      if (buying !== null) { buyChips(); return; }
      if (h.bet < bar.blind()) { UI.say('No blind, no cards.', 2); Au.sfx('deny'); return; }
      if (poured) { poured = null; S.setDrinks(h.drinks); }
      await play(bar.deal());
    }
    else if (h.need === 'arrange') { sel.slot = -1; await play(bar.flop()); }
    else if (h.need === 'discard') {
      if (sel.pair < 0) return;
      var p = sel.pair; sel.pair = -1;
      await play(bar.discard(p));
    } else if (h.need === 'showdown') await play(bar.showdown());
    else if (h.need === 'tax') await play(bar.payTax());
    else if (h.need === 'done') {
      if (bar.over === 'won') { takePrize(); return; }
      if (bar.over) { finishBar(); return; }
      busy = true;
      clearBtns(); UI.banner(null); UI.tally(null);
      await S.clearTable();
      busy = false;
      nextHand();
    }
  }
  function altAction() {
    if (busy || !bar || !bar.hand) return;
    var h = bar.hand;
    if (target) { cancelTarget(); return; }
    if (!may('alt')) return;
    if (h.need === 'order') drinkIt();
    else if (h.need === 'arrange' && h.summons > 0) startTarget('summon');
    else if (h.need === 'discard' && h.redraws > 0) play(bar.redrawFlop());
    else if (h.need === 'showdown') play(bar.allIn());
    else if (h.need === 'tax') play(bar.giveTax());
  }
  /* now: throw it away at once (mouse, touch). Keys 1-3 only select, and the main button confirms. */
  function pickPair(p, now) {
    var h = bar.hand;
    if (busy || !may('pair' + p)) return;
    if (target && target.kind === 'bigbet') {
      if (!h.alive[p]) return;
      target = null;
      S.setInteract({ mode: 'none', targets: null, selUid: null });
      sel.slot = -1;
      play(bar.bigBet(p));
      return;
    }
    if (target) return;
    if (h.need === 'arrange' && h.mustLock) { play(bar.lockPair(p)); return; }
    if (h.need === 'showdown' && now && S.setStake) { mainAction(); return; }
    if (h.need !== 'discard' || !h.alive[p]) return;
    if (h.lockedPair === p) { UI.toast('You announced that pair. It stays.', 'bad'); Au.sfx('deny'); return; }
    if (now || sel.pair === p) { sel.pair = p; mainAction(); return; }
    sel.pair = p;
    Au.sfx('click');
    refresh();
  }
  function markFolds() {
    var h = bar && bar.hand, on = h && h.need === 'discard' && !busy && !target;
    S.setInteract({ foldPair: on && hoverPair >= 0 && h.alive[hoverPair] && h.lockedPair !== hoverPair ? hoverPair : -1 });
    UI.foldMarks(on ? [0, 1, 2].map(function (p) { return h.alive[p] && h.lockedPair !== p; }) : null, hoverPair);
  }
  /* Click your chips: each click plays the next trick you know. */
  var trickNo = 0;
  function overChips(ev) { return !!(S.overChips && bar && !target && !UI.modalOpen() && S.overChips(ev.clientX, ev.clientY)); }
  function chipTrick() {
    var known = UI.tricks(profile), t = known[trickNo % known.length];
    if (!S.chipTrick(t.key)) return;
    trickNo++;
    if (known.length > 1) UI.toast('<b>' + t.name + '</b>', 'good');
    for (var i = 0; i < 8; i++) setTimeout(function () { Au.sfx('chip'); }, 250 + i * 110);
  }

  /* Every dealer shuffles twice. Ask a third time and their weapon comes out; ask again and it points at Dicky, and that is the last time you can ask in this bar. */
  var GUN = {
    you: ['Third time. Ask me again. Go on.', 'The deck is shuffled. Are YOU?', 'I count to two. You just said three.'],
    dicky: ['One more word and it\u2019s fish for dinner.', 'You don\u2019t scare easy. Does HE?', 'Shuffle THIS. Say goodbye to the fish.'],
    closed: ['No. More. Shuffles.', 'The deck stays where it is. So does the fish.', 'Touch the deck again. I dare you.'],
    dickyYou: ['{weapon} is a poor argument, but a very clear one. Take the cards.', 'Hobbes said life is nasty, brutish and short. He was quoting dealers.', 'As your advisor: the odds of winning this debate are zero.'],
    dickyHim: ['I am an INTELLECTUAL! And mostly bones! Tell them!', 'I withdraw every remark about this lovely, perfectly random deck!', 'New theory: the deck is flawless. I shall publish at once!']
  };
  async function standoff(at) {
    var him = at === 'dicky';
    var w = bar.info.worldId, arm = D.WEAPONS[w];
    S.setDealerMood('mad'); UI.say(pick(him ? GUN.dicky : GUN.you.concat(arm.you, arm.you)), 3.2); Au.sfx(w === 1 ? 'cock' : 'arm' + w, 0.25);
    S.dickyReact('shock'); if (him) S.dickyReact('lose');
    UI.dickySay(pick(him ? GUN.dickyHim : GUN.dickyYou).replace('{weapon}', arm.name.charAt(0).toUpperCase() + arm.name.slice(1)), 1.2);
    if (him) setTimeout(function () { S.dickyReact('shock'); }, 1200);
    await S.pullGun(at);
    S.setDealerMood('neutral');
    if (him) UI.toast('No more shuffles in this bar.', 'bad');
  }
  /* Click the deck before the deal: the dealer shuffles it, and the cards you get will be different ones. */
  var riffling = null, asked = 0;                 // clicks made while the dealer is still shuffling count too: each one cuts the shuffle short
  async function shuffle() {
    if (lesson) return;
    if (riffling) { asked = Math.min(asked + 1, 4 - bar.shuffles); riffling(); return; }
    if (busy || !bar || !bar.hand) return;
    if (bar.hand.need !== 'order') { UI.say('Not in the middle of a hand, friend.', 2); Au.sfx('deny'); return; }
    if (bar.shuffles >= 4) { UI.say(pick(GUN.closed), 2.4); Au.sfx('deny'); return; }
    var b = bar; busy = true;
    asked = 1;
    while (asked > 0 && b === bar) {
      asked--; b.shuffles = (b.shuffles || 0) + 1;
      if (b.shuffles > 2) await standoff(b.shuffles === 3 ? 'you' : 'dicky'); else await oneShuffle();
    }
    asked = 0; busy = false;
    if (b === bar) refresh();
  }
  async function oneShuffle() {
    rng.shuffle(P.fullDeckIds(2));
    UI.say(pick(['A fresh shuffle. As you wish.', 'Don\u2019t trust me? Fine.', 'Watch my hands.', 'Seven times makes it fair.']), 2.2);
    var flips = [];
    for (var i = 0; i < 24; i++) flips.push(setTimeout(function () { Au.sfx('flip'); }, 510 + Math.floor(i / 8) * 805 + 340 + (i % 8) * 50));   // three riffles
    var hurry = new Promise(function (res) { riffling = res; if (asked) res(); });
    await Promise.race([S.shuffleDeck(), Promise.all([hurry, S.wait(1.3)])]);     // even in a hurry you see one full riffle
    riffling = null; flips.forEach(clearTimeout);
  }
  /* Pet the fish. He has opinions about it. */
  var petAt = -9e9, petRow = 0, petLast = null;
  function overDicky(ev) { return !!(S.overDicky && bar && !target && !UI.modalOpen() && S.overDicky(ev.clientX, ev.clientY)); }
  function pet() {
    var now = performance.now(), line;
    if (now - petAt < 700) return;
    petRow = now - petAt < 6000 ? petRow + 1 : 0; petAt = now;
    do line = pick(petRow > 3 ? D.PETS_ENOUGH : D.PETS); while (line === petLast);
    petLast = line;
    UI.dickySay(line); S.dickyReact('happy'); Au.sfx('pet');
    S.burst('spark', { x: 4.6, y: 0.9, z: 0.9 }, { color: [1, 0.45, 0.6], n: 14 });
  }
  function overDeck(ev) { return !!(S.overDeck && bar && !target && !UI.modalOpen() && S.overDeck(ev.clientX, ev.clientY)); }

  function onPick(hit) {
    if (busy || !bar || !bar.hand || UI.modalOpen()) return;
    var h = bar.hand;
    if (target) { targetPick(hit); return; }
    if (!hit || hit.zone !== 'player') {
      if (sel.slot >= 0 || sel.pair >= 0) { sel.slot = -1; sel.pair = -1; refresh(); }
      return;
    }
    if (h.need === 'arrange') {
      if (h.noSwap) { UI.toast('Your cards are shuffled blind this hand.', 'bad'); return; }
      if (!may('slot' + hit.idx)) return;
      if (sel.slot < 0) { sel.slot = hit.idx; Au.sfx('click'); refresh(); }
      else if (sel.slot === hit.idx) { sel.slot = -1; refresh(); }
      else { var a = sel.slot; sel.slot = -1; play(bar.swap(a, hit.idx)); }
    } else if (h.need === 'discard' || h.need === 'showdown') pickPair(hit.idx >> 1, true);
    else if (h.need === 'tax' && hit.zone === 'player' && h.tax.slots.indexOf(hit.idx) >= 0) play(bar.giveTax(hit.idx));
  }

  /* pick-a-card flows */
  function startTarget(kind) {
    var h = bar.hand, uids = [];
    if (kind === 'muse') {
      h.player.forEach(function (c, i) { if (c && !c.dead && !c.beamed && h.alive[i >> 1]) uids.push(c.uid); });
      target = { kind: kind, step: 'card', hint: 'Click the card the Muse raises one rank.' };
    } else if (kind === 'jade' || kind === 'summon') {
      h.player.forEach(function (c) { if (c && !c.dead && !c.beamed) uids.push(c.uid); });
      target = { kind: kind, step: 'card', hint: 'Click the card you will sacrifice.' };
    } else if (kind === 'cowgirl') {
      h.muck.forEach(function (m) { if (m.cards.some(function (c) { return c && !c.dead; })) m.cards.forEach(function (c) { if (c) uids.push(c.uid); }); });
      target = { kind: kind, step: 'muck', hint: 'Click the pair you want back. Your muck lies face-up while you choose.' };
      bar.peekMuck(true);
      S.sync(bar.snap());
    } else if (kind === 'oracle') {
      h.muck.forEach(function (m) { m.cards.forEach(function (c) { if (c && !c.dead) uids.push(c.uid); }); });
      if (!uids.length) { UI.toast('Nothing in the muck to bring back.', 'bad'); return; }
      target = { kind: kind, step: 'muck', hint: 'Click the discarded card you want back. The Oracle turns your muck face-up while you choose.' };
      bar.peekMuck(true);
      S.sync(bar.snap());
    } else if (kind === 'bigbet') {
      h.player.forEach(function (c) { if (c && !c.dead) uids.push(c.uid); });
      target = { kind: kind, step: 'pair', hint: '<b>The Big Bet:</b> click the pair you bet everything on. The other four cards go straight to the muck.' };
    }
    S.setInteract({ mode: 'target', targets: uids, selUid: null });
    refresh();
  }
  function cancelTarget() {
    target = null;
    if (bar && bar.hand && bar.hand.muckPeek) { bar.peekMuck(false); S.sync(bar.snap()); }
    UI.modal(null);
    S.setInteract({ mode: 'none', targets: null, selUid: null });
    refresh();
  }
  function targetPick(hit) {
    if (!hit) return;
    var h = bar.hand;
    if (target.kind === 'bigbet') { if (hit.zone === 'player') pickPair(hit.idx >> 1); return; }
    if (target.step === 'card') {
      if (hit.zone !== 'player') return;
      var c = h.player[hit.idx];
      if (!c || c.dead || c.beamed) return;
      target.slot = hit.idx;
      if (target.kind === 'muse') {
        target = null;
        S.setInteract({ mode: 'none', targets: null, selUid: null });
        play(bar.useSeven('muse', { slot: hit.idx }));
        return;
      }
      S.setInteract({ selUid: hit.uid });
      UI.rankPicker(target.kind === 'jade' ? 'The Jade Princess' : 'Blood of Quetzalcoatl');
    } else if (target.step === 'muck') {
      if (hit.zone !== 'muck') return;
      var m = hit.idx >> 1, ci = hit.idx & 1, mc = h.muck[m] && h.muck[m].cards[ci];
      if (target.kind === 'cowgirl') {
        if (!h.muck[m] || !h.muck[m].cards.some(function (c) { return c && !c.dead; })) return;
        target.muck = m;
        var own = bar.swapPairs(), mineToo = [];
        if (own.length === 1) { takeBack(own[0]); return; }
        target.step = 'pair'; target.hint = 'Now click the pair you throw away instead.';
        own.forEach(function (p) { [0, 1].forEach(function (i) { var pc = h.player[2 * p + i]; if (pc) mineToo.push(pc.uid); }); });
        S.setInteract({ targets: mineToo, selUid: hit.uid });
        refresh();
        return;
      }
      if (!mc || mc.dead) return;
      target.muck = m; target.card = ci; target.step = 'mine';
      target.hint = 'Now click the showdown card it replaces.';
      var sp = h.alive.indexOf(true), uids = [];
      [h.player[2 * sp], h.player[2 * sp + 1]].forEach(function (pc) { if (pc) uids.push(pc.uid); });
      S.setInteract({ targets: uids, selUid: hit.uid });
      refresh();
    } else if (target.step === 'pair') {
      if (hit.zone === 'player' && bar.swapPairs().indexOf(hit.idx >> 1) >= 0) takeBack(hit.idx >> 1);
    } else if (target.step === 'mine') {
      if (hit.zone !== 'player') return;
      var t = target;
      target = null;
      S.setInteract({ mode: 'none', targets: null, selUid: null });
      bar.peekMuck(false);
      play(bar.useSeven('oracle', { muck: t.muck, card: t.card, slot: hit.idx }));
    }
  }
  function takeBack(p) {
    var m = target.muck;
    target = null; sel.slot = -1;
    S.setInteract({ mode: 'none', targets: null, selUid: null });
    bar.peekMuck(false);
    play(bar.useSeven('cowgirl', { muck: m, pair: p }));
  }
  function rankChosen(r) {
    if (!target || target.step !== 'card') return;
    var t = target;
    target = null;
    UI.modal(null);
    S.setInteract({ mode: 'none', targets: null, selUid: null });
    if (t.kind === 'jade') play(bar.useSeven('jade', { slot: t.slot, rank: r }));
    else play(bar.summon(t.slot, r));
  }
  function useSeven(id) {
    if (busy || !bar || !bar.hand || target) return;
    var s = bar.sevenState(id);
    if (!s.usable) {
      UI.toast(s.left <= 0 ? 'She has no charm left for this bar.' : 'Not the moment for her: ' + D.SEVENS[id].text, 'bad');
      Au.sfx('deny');
      return;
    }
    if (id === 'cowgirl' || id === 'jade' || id === 'oracle' || id === 'muse') startTarget(id);
    else play(bar.useSeven(id, {}));
  }

  /* ---------------- the one click handler ---------------- */
  var IN_LESSON = ['main', 'alt', 'pair', 'drinks', 'drink', 'stake', 'buyin', 'guide', 'take', 'lesson-next', 'lesson-end'];
  function act(name, data) {
    Au.unlock();
    if (lesson && IN_LESSON.indexOf(name) < 0) return;
    switch (name) {
      case 'main': mainAction(); break;
      case 'alt': altAction(); break;
      case 'bet':
        if (busy || !bar || !bar.hand) break;
        if (target) cancelTarget(); else if (bar.canBigBet()) startTarget('bigbet');
        break;
      case 'map-world': {
        var wv = +data.w;
        if (!run || wv > Math.min(7, run.reachW)) break;
        E.travel(run, wv, wv === run.reachW ? run.reachB : 1);
        Au.sfx('whoosh'); save(); showStage();
        break;
      }
      case 'map-stop':
        if (run && E.travel(run, run.world, +data.b)) { Au.sfx('click'); save(); showStage(); }
        break;
      case 'achievements':
        if (bar) { UI.modal(null); backFn = function () { UI.screen(null); }; }
        else { backFn = run ? showStage : goTitle; S.titleCards(false); }
        UI.achievements(profile, 'back');
        break;
      case 'take': takePrize(); break;
      case 'drinks': Au.sfx('click'); UI.drinksToggle(); break;
      case 'stop-more': UI.stopMore(); break;
      case 'fold': profile.settings.fold = UI.fold(data.k); save(); break;
      case 'guide': UI.guideToggle(data.k); break;
      case 'stake': stake(+data.n, data.live); break;
      case 'buyin': if (!busy && bar && buying !== null) { buying = +data.n; if (buying < (bar.bought ? 0 : bar.info.buyMin)) buying = bar.info.buyMin; showGuide(bar.hand); dealBtn(); } break;
      case 'topup': if (!busy && bar && bar.hand && bar.hand.need === 'order' && bar.canBuy()) { Au.sfx('click'); buying = bar.canBuy(); refresh(); } break;
      case 'stash': Au.sfx('click'); backFn = drawPlace; S.titleCards(false); UI.stash(profile, purse(), purse() ? D.MONEY.pocket * E.unit(purse()) : 0, purse() ? E.stashable(purse()) : 0); break;
      case 'stash-set': {
        var mover = purse();
        if (bar || !mover) break;
        if (E.moveStash(profile, mover, mover.cash - data.n)) { Au.sfx('chip'); save(); M.Room && M.Room.show(profile); }
        UI.stashSplit(profile.stash, mover.cash);
        break;
      }
      case 'pair': if (bar && bar.hand) pickPair(+data.pair, true); break;
      case 'drink': if (!busy && bar && bar.hand) pour(data.id); break;
      case 'seven': useSeven(data.id); break;
      case 'rank': rankChosen(+data.r); break;
      case 'cancel-target': cancelTarget(); break;
      case 'menu': if (bar) UI.pause(profile); else { Au.sfx('click'); UI.more(profile); } break;
      case 'home': case 'to-map':
        if (busy) break;
        Au.sfx('click');
        if (bar) { UI.leaveBar(name === 'to-map' ? 'map' : 'home'); break; }
        if (S.setHome) { S.setHome(false); M.Room.focus(false); }
        A.onDeckChange = null;
        if (name === 'home') { place = 'menu'; goTitle(); break; }
        if (!run) { slot = profile.run && !profile.run.over ? 'run' : 'endless'; run = profile[slot]; }
        if (run && !run.over) showStage(); else { run = null; UI.toast('Start a journey first.'); }
        break;
      case 'resume': UI.modal(null); break;
      case 'dev': if (DEV && !busy) UI.dev(D.WORLDS); break;
      case 'dev-go': if (DEV && !busy) devGo(+data.w, +data.b); break;
      case 'dev-win': if (DEV && !busy && bar && bar.hand) { UI.modal(null); bar.chips = bar.info.target; bar.over = 'won'; finishBar(); } break;
      case 'quit':
        if (bar && runBackup) { profile[slot] = JSON.parse(runBackup); }
        bar = null; runBackup = null;
        save(); goTitle();
        if (data.to === 'map') { run = profile[slot]; showStage(); }
        break;
      case 'sound':
        profile.settings.sound = !profile.settings.sound;
        Au.setEnabled(profile.settings.sound);
        save();
        redrawSettings();
        break;
      case 'music':
        profile.settings.music = profile.settings.music === false;
        Au.setMusic(profile.settings.music);
        save();
        redrawSettings();
        break;
      case 'ambience':
        profile.settings.ambience = profile.settings.ambience === false;
        Au.setAmbience(profile.settings.ambience);
        save();
        redrawSettings();
        break;
      case 'continue': slot = 'run'; run = profile.run; Au.sfx('click'); showStage(); break;
      case 'new':
        if (profile.run && !profile.run.over && !(data && data.sure)) {
          UI.modal('<div class="sheet narrow" style="text-align:center"><h1>Start again?</h1><p>Your saved journey will be lost, and the ' + D.dollars(profile.run.cash) + ' in its pocket with it. Your stash, bottles, decks and clothes stay.</p><div class="rowbtns" style="justify-content:center"><button class="btn ghost" data-act="resume">Keep it</button><button class="btn" data-act="new" data-sure="1">Start again</button></div></div>');
          break;
        }
        UI.modal(null); place = 'menu';
        if (profile.hangover) { Au.sfx('click'); S.titleCards(false); UI.hangovers(profile); break; }
        /* falls through: no hangover unlocked yet, start sober */
      case 'new-h':
        slot = 'run';
        profile.run = E.newRun('campaign', 0, Math.min(+(data && data.h) || 0, profile.hangover || 0));
        run = profile.run;
        save();
        S.titleCards(false);
        UI.intro(0);
        break;
      case 'story': Au.sfx('click'); S.titleCards(false); UI.intro(0, true); break;             // from the menu: no journey is touched
      case 'intro': Au.sfx('click'); UI.intro(+data.i, !run); break;
      case 'intro-done':
        Au.sfx('click');
        if (!run) { goTitle(); break; }
        if (!profile.seenHelp) { profile.seenHelp = true; save(); startLesson(); }
        else showStage();
        break;
      case 'portal': Au.sfx('whoosh'); backFn = drawPlace; UI.portal(profile); break;
      case 'portal-pick': Au.sfx('whoosh'); M.Globe.turn(+data.w); UI.age(profile, +data.w); break;
      case 'portal-go':
        if (!E.portal(profile, +data.w)) { act('new', {}); break; }
        slot = 'run'; run = profile.run;
        Au.sfx('whoosh'); save(); showStage();
        break;
      case 'mix':
        if (!E.mix(profile)) { Au.sfx('deny'); break; }
        Au.sfx('bottle'); UI.toast('You pour ' + D.COCKTAIL.name + '. The door swings open.', 'gold');
        /* falls through */
      case 'endless':
        if (!E.endlessOpen(profile)) { Au.sfx('click'); S.titleCards(false); backFn = drawPlace; UI.cocktail(profile); break; }
        slot = 'endless';
        if (!profile.endless || profile.endless.over) profile.endless = E.newRun('endless');
        run = profile.endless;
        showStage();
        break;
      case 'enter': enterBar(); break;
      case 'title': place = 'menu'; goTitle(); break;
      case 'settings': Au.sfx('click'); place = name; drawPlace(); break;
      case 'decks':
        deckWorld = run ? run.world : (deckWorld || 1);
        if (bar) { UI.modal(null); backFn = function () { A.onDeckChange = null; UI.screen(null); }; }
        else { backFn = function () { A.onDeckChange = null; if (run) showStage(); else goTitle(); }; S.titleCards(false); }
        A.onDeckChange = function () { if (document.getElementById('deck-form')) UI.decks(profile, deckWorld); };
        UI.decks(profile, deckWorld);
        break;
      case 'deck-world': deckWorld = Math.max(1, Math.min(7, +data.w || 1)); Au.sfx('click'); UI.decks(profile, deckWorld); break;
      case 'deck-suit': Au.sfx('click'); UI.deckSuit(data.s); UI.decks(profile, deckWorld); break;
      case 'deck-set': case 'deck-img': case 'deck-reset': {
        if (!A.deckUnlocked(deckWorld)) break;
        var dk = profile.decks[deckWorld] = profile.decks[deckWorld] || {};
        if (name === 'deck-set') { if (!A.deckValid(data.field, data.value)) break; dk[data.field] = data.value; if (/^[JQKA]$/.test(data.field)) for (var ds = 0; ds < 4; ds++) delete dk[data.field + ds]; }
        else if (name === 'deck-img') {
          if (!/^([JQKA][0-3]?|T)$/.test(data.rank) || !A.deckValid('img', data.url)) break;
          dk.imgs = dk.imgs || {}; dk.imgs[data.rank] = data.url; dk[data.rank] = 'custom'; if (data.rank !== 'T' && data.rank.length === 1) for (ds = 0; ds < 4; ds++) delete dk[data.rank + ds];
        } else profile.decks[deckWorld] = {}; // back to the world's own deck
        refreshDecks();
        if (!save()) UI.toast('Could not save: the browser storage is full. Try a smaller picture.', 'bad');
        Au.sfx('flip');
        UI.decks(profile, deckWorld);
        break;
      }
      case 'cursors':
        cursorWorld = cursorShown;
        backFn = (function (w) { return function () { showCursor(w); if (bar) UI.screen(null); else if (run) showStage(); else goTitle(); }; })(cursorShown);
        if (bar) UI.modal(null); else S.titleCards(false);
        M.Cursors.apply(M.Cursors.config(profile.cursors, cursorWorld));
        UI.cursors(profile, cursorWorld);
        break;
      case 'cursor-world': case 'cursor-set': case 'cursor-reset':
        if (name === 'cursor-world') cursorWorld = Math.max(1, Math.min(7, +data.w || 1));
        else if (name === 'cursor-reset') delete profile.cursors[cursorWorld];
        else if (M.Cursors.valid(data.field, data.value)) (profile.cursors[cursorWorld] = profile.cursors[cursorWorld] || {})[data.field] = data.value;
        if (name !== 'cursor-world') save();
        Au.sfx('click');
        M.Cursors.apply(M.Cursors.config(profile.cursors, cursorWorld));   // try it on right here
        UI.cursors(profile, cursorWorld);
        break;
      case 'ladies':
        backFn = run ? showStage : goTitle;
        UI.ladies(profile, 'back');
        break;
      case 'dicky': M.Room.hop(); Au.sfx('drink'); UI.toast('Dicky does a flip. He is glad you are home.', 'good'); break;
      case 'player':
        Au.sfx('click'); UI.modal(null);
        backFn = function () { S.setHome(false); M.Room.focus(false); if (bar) UI.screen(null); else if (run) showStage(); else goTitle(); };
        closet(data.slot);
        break;
      case 'wear': case 'buy-wear': {
        if (name === 'buy-wear') {
          var bought = bar ? { ok: false, why: 'The shop is closed until you leave the bar.' } : M.Wardrobe.buy(profile, purse(), data.slot, data.id);
          if (!bought.ok) { UI.toast(bought.why, 'bad'); Au.sfx('deny'); break; }
        } else if (!M.Wardrobe.wear(profile, data.slot, data.id)) break;
        Au.sfx(name === 'wear' ? 'whoosh' : 'coin');
        save(); dress(); closet(data.slot);
        break;
      }
      case 'shelf':
        backFn = run ? showStage : goTitle;
        S.titleCards(false);
        UI.shelf(profile, 'back');
        break;
      case 'help':
        if (busy) UI.toast('One moment: the cards are still moving.'); else startLesson();
        break;
      case 'lesson-next': if (lesson && M.Lesson.STEPS[lesson.at].next) { Au.sfx('click'); lesson.at++; } else if (!lesson) { Au.sfx('click'); M.Lesson.nextTour(); save(); } break;
      case 'lesson-end': if (lesson) lesson.quit = true; else { M.Lesson.endTour(); save(); } break;
      case 'tour': Au.sfx('click'); place = 'menu'; goTitle(); M.Lesson.startTour(); break;
      case 'back': if (backFn) backFn(); break;
      case 'after-win': showStage(); break;
      case 'after-lose':
        if (run && run.mode === 'endless') { profile.endless = null; save(); goTitle(); }
        else showStage();
        break;
      case 'boon':
        E.applyBoon(run, data.id);
        E.nextWorld(run);
        UI.toast('Here they pay with <b>' + D.coin().many + '</b>. Your money is changed one for one: you have <b>' + D.dollars(run.cash) + '</b>.', 'gold');
        delete run.wishOpts;
        lastOut = null;
        Au.sfx('magic');
        save();
        showStage();
        break;
      case 'buy-trinket': shopDo(E.buyTrinket(run, +data.i)); break;
      case 'buy-tip': shopDo(E.buyTip(run, +data.i)); break;
      case 'buy-coffee': shopDo(E.buyCoffee(run)); break;
      case 'buy-trick': { var learnt = E.buyTrick(profile, run); shopDo(learnt); if (learnt.ok) UI.toast('New chip trick: <b>' + learnt.name + '</b>. Click your chips to show it off.', 'good'); break; }
      case 'reroll': shopDo(E.reroll(run, rng)); break;
      case 'sell': shopDo(E.sellTrinket(run, +data.i)); break;
      case 'leave-shop':
        run.stage = 'map'; run.shop = null;
        if (run.mode === 'campaign' && run.reachW <= 7) { run.world = run.reachW; run.bar = run.reachB; }
        save(); showStage();
        break;
      case 'final-wish': {
        var w = D.STORY.finalWishes.filter(function (x) { return x.id === data.id; })[0];
        profile.past = Object.assign(JSON.parse(JSON.stringify(run)), { stage: 'map', shop: null });   // the portal can walk back into it
        run.over = true;
        save();
        Au.sfx('bottle');
        UI.ending(w, run);
        break;
      }
      case 'end-endless': profile.run = null; save(); goTitle(); act('endless', {}); break;
      case 'end-title': profile.run = null; save(); goTitle(); break;
    }
  }
  function shopDo(res) {
    if (!res.ok) { if (res.why) UI.toast(res.why, 'bad'); Au.sfx('deny'); return; }
    Au.sfx('coin');
    feelDrunk();
    save(); dress();
    UI.shop(run, shopName(E.barInfo(run)), profile);
  }

  /* ---------------- art gallery (index.html?gallery) for checking the drawings ---------------- */
  function gallery() {
    document.body.style.overflow = 'auto';
    document.body.style.background = '#222';
    document.getElementById('ui').style.display = 'none';
    document.getElementById('gl').style.display = 'none';
    var box = document.createElement('div');
    box.style.cssText = 'padding:12px;display:flex;flex-wrap:wrap;gap:6px;align-items:flex-end';
    document.body.appendChild(box);
    var add = function (c, w) { c.style.width = (w || 90) + 'px'; c.style.height = 'auto'; box.appendChild(c); };
    var q = location.search;
    if (q.indexOf('cards') >= 0 || q === '?gallery') {
      for (var s = 0; s < 4; s++) for (var r = 2; r <= 14; r++) add(A.cardCanvas('F:' + r + ':' + s, 1));
      ['C:9:r', 'C:13:b', 'G:7', 'G:12', 'S:0', 'S:1', 'S:2', 'S:3', 'H', 'H+L', 'X', 'A', 'D:burned', 'D:drowned', 'D:defected', 'F:14:1+L'].forEach(function (k) { add(A.cardCanvas(k, 1)); });
      for (var w = 1; w <= 7; w++) add(A.cardCanvas('B', w));
      D.SEVEN_ORDER.forEach(function (id, i) { add(A.sevenCanvas(id, 1 + (i % 3), false), 150); });
      add(A.sevenCanvas('jade', 1, true), 150);
    }
    if (q.indexOf('people') >= 0) {
      Object.keys(A.PEOPLE).forEach(function (k) {
        ['neutral', 'smug', 'mad', 'shock'].forEach(function (m) { var pc = A.personCanvas(k, m); pc.style.background = '#6a5a48'; add(pc, 118); });
      });
      for (var lv = 0; lv < 5; lv++) { var dc = A.playerCanvas(lv); dc.style.background = '#4a5a48'; add(dc, 118); }
      ['neutral', 'happy', 'sad', 'shock', 'worried'].forEach(function (m) { var fc = A.fishCanvas(m); fc.style.background = '#3a6a8a'; add(fc, 118); });
      for (var hw = 1; hw <= 7; hw++) { var hc = A.dickyPortraitCanvas(hw, 'neutral'); hc.style.background = D.WORLDS[hw - 1].pal.felt; add(hc, 150); }
      for (var mw = 1; mw <= 7; mw++) { var fd = A.feltDecalCanvas(mw); fd.style.background = D.WORLDS[mw - 1].pal.felt; add(fd, 236); add(A.medallionCanvas(mw, mw > 3), 60); }
      [[1, 1, 1, 0.35, 0], [1, 2, 1, 0.8, 0], [1, 3, 1, 1, 1], [2, 2, 1, 0.6, 1], [7, 7, 1, 0.5, 1], [3, 4, 0]].forEach(function (b) { var bc = A.bottleCanvas(b[0], b[1], !!b[2], b[3], !!b[4]); bc.style.background = '#433'; add(bc, 70); });
    }
    if (q.indexOf('world') >= 0 || q === '?gallery') {
      D.WORLDS.forEach(function (wd) { add(A.backdropCanvas(wd.key), 620); });
      ['cowboy', 'sheriff', 'feather', 'priest', 'cap', 'alien', 'tophat', 'dracula', 'fins', 'kraken', 'hood', 'hades', 'hermes', 'dionysus', 'aphrodite', 'ares', 'apollo', 'athena', 'zeus'].forEach(function (k, i) {
        var c = A.dealerCanvas(k, D.WORLDS[i % 7].pal, i % 2 === 1); c.style.background = '#665'; add(c, 150);
      });
      Object.keys(D.DRINKS).forEach(function (id) { var c = A.drinkCanvas(D.DRINKS[id].icon, 2); c.style.background = '#334'; add(c, 60); });
      for (var ww = 1; ww <= 7; ww++) for (var b = 1; b <= 7; b++) { var bc = A.bottleCanvas(ww, b, b !== 4); bc.style.background = '#433'; add(bc, 48); }
    }
  }

  /* ---------------- boot ---------------- */
  function boot() {
    if (location.search.indexOf('gallery') >= 0) { gallery(); return; }
    var canvas = document.getElementById('gl');
    var ok = false;
    try { ok = S.init(canvas); } catch (e) { console.error(e); ok = false; }
    if (!ok) { document.getElementById('nogl').classList.remove('hidden'); document.getElementById('ui').style.display = 'none'; return; }
    profile = load();
    refreshDecks();
    Au.setEnabled(profile.settings.sound);
    Au.setMusic(profile.settings.music !== false);
    Au.setAmbience(profile.settings.ambience !== false);
    if (DEV) UI.devMode = true;
    UI.init(act); UI.setFolds(profile.settings.fold);
    window.addEventListener('resize', function () { S.resize(); });
    canvas.addEventListener('pointermove', function (ev) {
      var hit = S.pick(ev.clientX, ev.clientY);
      S.setInteract({ hoverUid: hit ? hit.uid : null });
      var hot = hit && bar && bar.hand && !busy && ((hit.zone === 'player' && (bar.hand.need === 'arrange' || bar.hand.need === 'discard' || (bar.hand.need === 'showdown' && S.setStake))) || !!target);
      canvas.style.cursor = hot || overDrink(ev) || (!hit && (overDicky(ev) || overChips(ev) || (overDeck(ev) && !(bar.shuffles >= 4)))) ? 'var(--cur-hand, pointer)' : '';
      hoverPair = hit && hit.zone === 'player' ? hit.idx >> 1 : -1;
    });
    window.addEventListener('pointermove', function (ev) {
      if (ev.target === canvas) return;
      var lb = ev.target.closest && ev.target.closest('.pair-label');
      hoverPair = lb ? +lb.dataset.pair : -1;
    });
    canvas.addEventListener('pointerdown', function (ev) {
      Au.unlock();
      var hit = S.pick(ev.clientX, ev.clientY);
      if (overDrink(ev)) drinkIt();
      else if (!hit && overChips(ev)) chipTrick();
      else if (!hit && overDicky(ev)) pet();
      else if (!hit && overDeck(ev)) shuffle(); else onPick(hit);
    });
    window.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        if (lesson) lesson.quit = true;
        else if (M.Lesson.endTour()) save();
        else if (target) cancelTarget();
        else if (UI.modalOpen()) UI.modal(null);
        else if (bar) UI.pause(profile);
        return;
      }
      if (UI.modalOpen() || document.getElementById('screen').classList.contains('show')) return;
      if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); Au.unlock(); mainAction(); }
      else if (ev.key >= '1' && ev.key <= '3' && bar && bar.hand) pickPair(+ev.key - 1);
    });
    var last = performance.now(), frameErrors = 0;
    (function loop(now) {
      // schedule the next frame first, so one bad frame can never freeze the game
      requestAnimationFrame(loop);
      var dt = Math.min(0.1, ((now || last) - last) / 1000);
      last = now || last;
      if (DEV && purse()) purse().cash = 999999;
      try { S.frame(dt); } catch (e) {
        if (frameErrors++ === 0) {
          console.error(e);
          UI.toast('Graphics error: ' + String((e && e.message) || e).replace(/[<>&]/g, '') + '. Try reloading the page.', 'bad');
        }
      }
      try { tickTimer(dt); markFolds(); UI.frame(); tickLesson(); M.Lesson.tour(); } catch (e) { console.error(e); }
    })(last);
    goTitle();
  }
  M.Game = {
    act: act,
    state: function () { return { busy: busy, run: run, bar: bar, profile: profile, target: target, sel: sel }; },
    /* test hook: jump straight to a bar */
    jump: function (world, barNo, extra) {
      profile.run = E.newRun('campaign');
      profile.run.world = world; profile.run.bar = barNo; profile.run.reachW = world; profile.run.reachB = barNo;
      if (extra) for (var k in extra) profile.run[k] = extra[k];
      slot = 'run'; run = profile.run;
      showStage();
    },
    pick: onPick,
    setSpeed: function (x) { S.timeScale = x; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
