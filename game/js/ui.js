/* My Lucky Card — HUD and menus (plain DOM over the WebGL table). */
(function (root) {
  'use strict';
  var D = root.MLC.Data, E = root.MLC.Engine, A = root.MLC.Art, P = root.MLC.Poker, S = root.MLC.Scene;
  var UI = root.MLC.UI = {};
  var M = root.MLC;
  var $ = function (id) { return document.getElementById(id); };
  var urlCache = {}, labelState = null, shownChips = 0, chipAnim = null, onAct = null;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mult(m) { return '×' + (Math.round(m * 100) / 100); }
  var money = D.dollars;
  function said(text, run) { return esc(D.cash(text, E.unit(run))); }      // texts with prices in them, at today's prices
  var look = null;                                             // what the player wears (the voxel view only)
  UI.setLook = function (l) { look = l; delete $('player-face').dataset.lv; };
  function faceKey(lv) { return 'player:' + lv + (look ? ':' + look.hat + ':' + look.face + ':' + (look.powers || '') : ''); }
  function ico(text) { return M.Pixel ? img('icon:' + text, 'pix') : text; }
  function powerIco(id) { return M.Voxels ? img('power:' + id, 'pix') : D.TRINKETS[id].icon; }
  /* The same pictures for the voxel view: models for things, pixels for drawings. */
  function voxelUrl(p, key) {
    var X = M.Pixel, V = M.Voxels, sh, c;
    if (p[0] === 'icon') c = X.icon(key.slice(5));
    else if (p[0] === 'drink') { sh = D.DRINKS[p[1]].icon; c = V.picture(V.vessel(sh.shape, sh.color, 0.85).concat(sh.flame ? [['b', -2, 5, -2, 4, 2, 4, '#ff7a1e'], ['b', -1, 7, -1, 2, 2, 2, '#ffd23e'], ['b', 0, 9, 0, 1, 1, 1, '#fff0a8']] : []), 6); }
    else if (p[0] === 'bottle') { sh = A.SHELF[+p[1]]; c = V.picture(V.vessel(sh.shapes[p[2] - 1], sh.colors[p[2] - 1], p[4] === undefined ? 1 : +p[4], p[5] === '1'), 8, p[3] === '1' ? '' : '#2a1a18'); }
    else if (p[0] === 'player') c = V.picture(M.Wardrobe.headOps(look || M.Wardrobe.look({}), +p[1]), 6);
    else if (p[0] === 'dicky') c = V.picture(V.MODELS.fish.concat(V.MODELS.tail.map(function (q) { q = q.slice(); q[1] -= 5; return q; }), [['b', 2, 0, 3, 3, 3, 1, '#ffffff'], ['b', 3, 0, 4, 2, 2, 1, '#140a08']]), 8);
    else if (p[0] === 'me') c = V.picture(M.Wardrobe.figure(look, +p[1]), 5);
    else if (p[0] === 'wear') { sh = M.Wardrobe.ITEMS[p[1]][p[2]]; c = V.picture(p[1] === 'hat' ? sh.ops : p[1] === 'jacket' ? M.Wardrobe.jacketOps(p[2]) : p[1] === 'boots' ? M.Wardrobe.bootOps(p[2]) : p[1] === 'legs' ? M.Wardrobe.legOps(p[2]) : M.Wardrobe.headOps({ hat: 'none', face: p[2] }, 0), 6); }
    else if (p[0] === 'power') c = V.picture(M.Wardrobe.powerPic(p[1]), 6);
    else if (p[0] === 'medal') c = X.pixelate(A.medallionCanvas(+p[1], p[2] === '1'), 26, 26);
    else if (p[0] === 'backdrop') c = X.pixelate(A.backdropCanvas(p[1]), 240, 96);
    else if (p[0] === 'seven') c = M.Room.seven(p[1], { owned: p[3] !== '1' });
    return c;
  }

  /* Art as <img> tags (cached data URLs). */
  UI.url = function (key) {
    if (urlCache[key]) return urlCache[key];
    var p = key.split(':'), c = M.Voxels && voxelUrl(p, key);
    if (c) return (urlCache[key] = c.toDataURL());
    if (p[0] === 'drink') c = A.drinkCanvas(D.DRINKS[p[1]].icon, 2);
    else if (p[0] === 'bottle') c = A.bottleCanvas(+p[1], +p[2], p[3] === '1', p[4] === undefined ? undefined : +p[4], p[5] === '1');
    else if (p[0] === 'player') c = A.playerCanvas(+p[1]);
    else if (p[0] === 'dicky') c = A.dickyPortraitCanvas(1, 'neutral');
    else if (p[0] === 'person') c = A.personCanvas(p[1], p[2]);
    else if (p[0] === 'medal') c = A.medallionCanvas(+p[1], p[2] === '1');
    else if (p[0] === 'backdrop') { c = A.backdropCanvas(p[1]); return (urlCache[key] = c.toDataURL('image/jpeg', 0.82)); }
    else if (p[0] === 'seven') c = A.sevenCanvas(p[1], +p[2], p[3] === '1');
    else c = A.canvas(4, 4);
    return (urlCache[key] = c.toDataURL());
  };
  /* A bar's bottle as the profile holds it (older saves stored just "true"). */
  function bottleOf(profile, w, b) {
    var v = profile.bottles && profile.bottles[w + '-' + b];
    if (v === true) v = { fill: 0.5, ltd: false, n: 1 };
    return v || null;
  }
  function bottleKey(profile, w, b) {
    var v = bottleOf(profile, w, b);
    return 'bottle:' + w + ':' + b + ':' + (v ? 1 : 0) + ':' + (v ? v.fill.toFixed(2) : '1') + ':' + (v && v.ltd ? 1 : 0);
  }
  function fillBar(f) {
    return '<span class="fill"><span style="width:' + Math.round(f * 100) + '%"></span></span> <b>' + Math.round(f * 100) + '%</b>';
  }
  function drunkLevel(d, limit) { return d <= 0 ? 0 : (d <= limit * 0.34 ? 1 : (d <= limit * 0.67 ? 2 : (d <= limit ? 3 : 4))); }
  UI.drunkLevel = drunkLevel;
  function img(key, cls) { return '<img ' + (cls ? 'class="' + cls + '" ' : '') + 'src="' + UI.url(key) + '" alt="" draggable="false">'; }

  UI.init = function (handler) {
    onAct = handler;
    document.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-act]');
      if (!el) return;
      if (el.disabled) return;
      handler(el.dataset.act, el.dataset, el);
    });
    var tip = $('tip');
    $('betbar').addEventListener('input', function (ev) {
      if (guide.buy) { onAct('buyin', { n: +ev.target.value }); return; }
      if (+ev.target.value) ev.target.value = Math.max(+ev.target.value, guide.blind);
      guide.bet = +ev.target.value;
      onAct('stake', { n: guide.bet, live: true });
      ev.target.style.setProperty('--p', ev.target.value / ev.target.max * 100 + '%');
      this.querySelector('label').innerHTML = betText(+ev.target.value, ev.target.max);
    });
    $('screen').addEventListener('input', function (ev) { if (ev.target.id === 'stash-range') onAct('stash-set', { n: +ev.target.value }); });
    $('guide').addEventListener('input', function (ev) {          // while dragging: only the numbers change, so the slider keeps its grip
      var n = +ev.target.value;
      if (guide.buy) { onAct('buyin', { n: n }); return; }
      onAct('stake', { n: n, live: true });
      this.querySelector('.g-amt b').textContent = n; this.querySelector('.g-note').textContent = 'Win +' + n + ' · Lose \u2212' + n;
    });
    document.addEventListener('mousemove', function (ev) {
      var el = ev.target.closest ? ev.target.closest('[data-tip]') : null;
      if (!el) { tip.style.display = 'none'; return; }
      tip.innerHTML = el.dataset.tip;
      tip.style.display = 'block';
      var w = tip.offsetWidth, h = tip.offsetHeight;
      var x = Math.min(window.innerWidth - w - 8, Math.max(8, ev.clientX + 14));
      var y = ev.clientY + 18;
      if (y + h > window.innerHeight - 8) y = ev.clientY - h - 12;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    });
  };

  UI.setTheme = function (world) {
    var st = document.documentElement.style;
    st.setProperty('--accent', world.pal.accent);
    st.setProperty('--glow', world.pal.glow);
  };
  UI.showHud = function (on) { $('hud').classList.toggle('hidden', !on); UI.menuBar(); };

  /* The menu: the same five pictures in the same corner on every screen. At the table a phone has room for the last one only; the others are inside it. */
  var barWorld = 1, barName = '', barPlace = '', lastCall = false, menuFor = null;
  function atTable() { return !$('hud').classList.contains('hidden'); }
  function menuIcons(profile) {
    var on = profile.settings.music !== false, bar = atTable(), go = bar || profile.run && !profile.run.over || profile.endless && !profile.endless.over;
    return [['home', '\ud83c\udfe0', 'Home'], ['to-map', '\ud83d\uddfa\ufe0f', 'Map', bar ? '<br>' + esc(barName) + '<br>' + esc(barPlace) : go ? '' : '<br>Start a journey first'], ['achievements', '\ud83c\udfc6', 'Achievements'], ['music', '\u266b', 'Music ' + (on ? 'on' : 'off')], ['menu', '\u2699\ufe0f', 'More']].map(function (m) {
      return '<button class="iconbtn' + (m[0] === 'music' && !on || m[0] === 'to-map' && !go ? ' off' : '') + '"' + (m[0] === 'to-map' && !go ? ' aria-disabled="true"' : '') + ' data-act="' + m[0] + '" aria-label="' + m[2] + '" data-tip="<b>' + m[2] + '</b>' + (m[3] || '') + '">' + ico(m[1]) + '</button>';
    }).join('') + (UI.devMode ? '<button class="iconbtn dev" data-act="dev" data-tip="Developer access">DEV</button>' : '');
  }
  UI.dev = function (worlds) {
    var h = '<div class="sheet devbox"><h1>Developer access</h1><p>Go straight to any bar. Money never runs out. Your real journey is not touched: this has a save of its own.</p>';
    worlds.concat([{ id: 0, name: 'Endless night' }]).forEach(function (w) {
      h += '<div class="devrow"><b>' + esc(w.name) + '</b>' + [1, 2, 3, 4, 5, 6, 7].map(function (b) { var n = w.id ? b : [1, 5, 10, 15, 20, 30, 50][b - 1]; return '<button class="btn small' + (w.id && b === 7 ? '' : ' ghost') + '" data-act="dev-go" data-w="' + w.id + '" data-b="' + n + '"' + (w.id ? ' data-tip="<b>' + esc(w.bars[b - 1].name) + '</b><br>' + esc(w.bars[b - 1].dealer) + '"' : '') + '>' + n + '</button>'; }).join('') + '</div>';
    });
    UI.modal(h + '<div class="rowbtns">' + (atTable() ? '<button class="btn ghost" data-act="dev-win">Win this bar now</button>' : '') + '<button class="btn big" data-act="resume">Close</button></div></div>');
  };
  UI.menuBar = function (profile) { menuFor = profile || menuFor; if (menuFor) { $('menubar').innerHTML = menuIcons(menuFor); menuRoom(); } };
  /* The rest of the page keeps clear of the menu: --mb = its right edge, --mh = its lower edge. */
  function menuRoom() { var r = $('menubar').getBoundingClientRect(), st = document.documentElement.style; st.setProperty('--mb', Math.ceil(r.right) + 'px'); st.setProperty('--mh', Math.ceil(r.bottom) + 'px'); }
  root.addEventListener('resize', menuRoom);
  /* The cogwheel away from the table */
  UI.more = function (profile) {
    function b(act, label) { return '<button class="btn ghost" data-act="' + act + '">' + label + '</button>'; }
    UI.modal('<div class="sheet narrow settings"><h1>More</h1>' + (M.Room ? b('player', 'Clothes') + b('ladies', 'Sevens of Hearts') : '') + b('shelf', 'Bottle shelf') + b('decks', 'Card decks') + b('cursors', 'Mouse cursors') + b('help', 'How to play') +
      toggles(profile).replace(/<button /g, '<button class="btn ghost" ') + '<button class="btn big" data-act="resume">Close</button></div>');
  };
  UI.leaveBar = function (to) {
    UI.modal('<div class="sheet narrow" style="text-align:center"><h1>Leave the bar?</h1><p>This bar starts over when you come back.</p><div class="rowbtns" style="justify-content:center"><button class="btn ghost" data-act="quit" data-to="' + to + '">' + (to === 'map' ? 'Go to the map' : 'Go home') + '</button><button class="btn big" data-act="resume">Stay</button></div></div>');
  };

  UI.setBar = function (info, borrow) {
    barName = info.name; barWorld = info.worldId; lastCall = info.pressure.id === 'tab';
    barPlace = info.mode === 'endless' ? 'Endless night · bar ' + info.endlessN : 'World ' + info.worldId + ' · ' + info.world.name + ' · bar ' + info.barNo + ' of 7';
    function title(k, name) { return '<button class="panel-title" data-act="fold" data-k="' + k + '">' + esc(name) + '</button>'; }
    var h = '<div class="panel-kicker">' + esc(info.name) + (info.boss ? '<span class="boss-tag">Boss</span>' : '') + '</div>' +
      title('dealer', info.dealer) +
      '<div class="panel-text"><b>' + esc(info.gimName) + '.</b> ' + esc(info.gimText) + '</div>';
    if (borrow) h += '<div class="borrow">This hand he borrows <b>' + esc(D.GIMMICKS[borrow].name) + '</b>: ' + esc(D.cash(D.GIMMICKS[borrow].text, info.unit)) + '</div>';
    $('dealer-panel').innerHTML = h;
    $('pressure-panel').innerHTML = '<div class="panel-kicker">The pressure</div>' + title('pressure', info.pressure.name) + '<div class="panel-text">' + esc(info.pressure.text) + '</div>';
    drawFolds();
  };
  /* The two notes at the top fold away to just their names. They start closed. */
  var folds = {};
  function drawFolds() {
    ['dealer', 'pressure'].forEach(function (k) {
      var el = $(k + '-panel'), t = el.querySelector('.panel-text'); if (!t) return;
      el.classList.toggle('folded', folds[k] !== false); el.classList.toggle('unfolded', folds[k] === false);
      el.querySelector('.panel-title').setAttribute('aria-expanded', String(getComputedStyle(t).display !== 'none'));
    });
  }
  UI.setFolds = function (f) { folds = Object.assign({}, f); };
  UI.fold = function (k) { folds[k] = getComputedStyle($(k + '-panel').querySelector('.panel-text')).display !== 'none'; drawFolds(); return folds; };

  function drunkWord(d, limit) {
    if (d <= 0) return 'Sober';
    if (d <= limit * 0.34) return 'Buzzed';
    if (d <= limit * 0.67) return 'Tipsy';
    if (d <= limit) return 'Drunk';
    return 'Hammered';
  }
  UI.hud = function (h, opts) {
    opts = opts || {};
    $('target').textContent = money(h.target);
    if (opts.instant || h.chips < shownChips) { shownChips = h.chips; $('chips').textContent = h.chips; }
    else if (h.chips !== shownChips) UI.countChips(h.chips);
    $('goal-fill').style.width = Math.min(100, 100 * h.chips / h.target) + '%';
    var call = lastCall && h.handsLeft > 0, last = call && h.handsLeft === 1;      // the West counts down to closing time
    var pips = '<span class="lbl display">' + (last ? 'Last call!' : call ? 'Last call in' : 'Hands') + '</span>';
    $('hands').classList.toggle('last', last);
    for (var i = 0; i < h.handsTotal; i++) pips += '<span class="pip' + (i < h.handsLeft ? '' : ' used') + '"></span>';
    $('hands').innerHTML = pips;
    var cash = $('cash');
    if (cash.textContent !== money(h.cash)) { cash.textContent = money(h.cash); cash.classList.remove('bump'); void cash.offsetWidth; cash.classList.add('bump'); }
    var span = h.limit + 5;
    $('drunk-fill').style.width = Math.min(100, 100 * h.drunk / span) + '%';
    $('drunk-limit').style.left = (100 * h.limit / span) + '%';
    $('drunk-label').textContent = drunkWord(h.drunk, h.limit) + ' ' + h.drunk + '/' + h.limit;
    var lv = drunkLevel(h.drunk, h.limit), dk = $('player-face');
    if (dk.dataset.lv !== String(lv)) { dk.dataset.lv = lv; dk.src = UI.url(faceKey(lv)); dk.classList.remove('bump'); void dk.offsetWidth; dk.classList.add('bump'); }
    if (!opts.keepScore) {
      $('pot').textContent = '?';
      $('proof').textContent = h.multUnknown ? '?' : mult(h.mult * (h.allIn ? 2 : 1) * (h.broke ? 0.5 : 1));
      $('score-eq').textContent = '';
      var sub = [];
      if (h.muck) sub.push('Muck +' + h.muck);
      if (h.raise) sub.push('Raises +' + h.raise);
      if (h.allIn) sub.push('ALL IN');
      if (h.broke) sub.push('Broke: proof halved');
      if (h.frozen) sub.push('Dealer frozen');
      $('score-sub').textContent = sub.join(' · ');
    }
  };
  UI.countChips = function (to) {
    var from = shownChips, t0 = performance.now(), el = $('chips');
    if (chipAnim) cancelAnimationFrame(chipAnim);
    (function step() {
      var k = Math.min(1, (performance.now() - t0) / 900), e = 1 - Math.pow(1 - k, 3);
      shownChips = Math.round(from + (to - from) * e);
      el.textContent = shownChips;
      if (k < 1) chipAnim = requestAnimationFrame(step); else { shownChips = to; el.textContent = to; }
    })();
  };
  UI.resetChips = function () { shownChips = 0; $('chips').textContent = '0'; $('goal-fill').style.width = '0%'; };

  UI.trinkets = function (run) {
    var n = E.pockets(run), h = '';
    for (var i = 0; i < n; i++) {
      var t = run.trinkets[i];
      if (!t) { h += '<div class="pocket empty" data-tip="<b>Nothing worn here</b><br>Clothes with powers are sold between bars."></div>'; continue; }
      var d = D.TRINKETS[t.id], extra = '';
      if (t.id === 'ledger') extra = '<br><i>Now +' + (Math.round((t.n || 0) * 10) / 100) + ' Proof</i>';
      if (t.id === 'still') extra = '<br><i>Now +' + 4 * (t.n || 0) + ' Pot</i>';
      h += '<div class="pocket" data-tip="<b>' + esc(d.name) + '</b><br>' + said(d.text, run) + extra + '"><span class="emoji">' + powerIco(t.id) + '</span></div>';
    }
    $('trinkets').innerHTML = h;
  };

  UI.sevens = function (states) {
    var h = '';
    states.forEach(function (s) {
      if (!s.owned) return;
      var d = D.SEVENS[s.id];
      h += '<div class="seven ' + (s.usable ? 'on' : 'off') + '" data-act="seven" data-id="' + s.id + '" data-tip="<b>' + esc(d.name) + ' · ' + esc(d.power) + '</b><br>' + esc(d.text) +
        '<br><i>Level ' + s.level + ': ' + s.left + ' use' + (s.left === 1 ? '' : 's') + ' left in this bar</i>">' +
        img('seven:' + s.id + ':' + s.level + ':0') + '<span class="uses">' + s.left + '/' + s.level + '</span></div>';
    });
    $('sevens').innerHTML = h;
  };

  /* The menu card on the table: click it to read the drinks and their prices. */
  var drinks = null, drinksOpen = false, drinkUnit = 10;
  UI.drinkMenu = function (menu, unit) {
    drinkUnit = unit || drinkUnit;
    var el = $('drink-menu');
    if (!menu) { el.classList.remove('show'); el.innerHTML = ''; drinks = null; return; }
    if (!drinks) drinksOpen = false;                           // a new hand starts with the menu closed
    drinks = menu;
    /* Laid out like a restaurant menu: the house's name, then sections, each dish with dots running to its price. */
    var P = D.MENUS[barWorld], SECTIONS = [P.sections[0], P.sections[1], P.sections[1], P.sections[2], P.sections[3]], h = '', section = '';
    menu.forEach(function (m) {
      var d = m.drink;
      if (SECTIONS[d.tier] !== section) { section = SECTIONS[d.tier]; h += '<h3>' + section + '</h3>'; }
      h += '<button class="dish' + (m.ok ? '' : ' no') + '" data-act="drink" data-id="' + m.id + '"' + (m.ok ? '' : ' data-tip="' + esc(m.why) + '"') + '>' + img('drink:' + m.id) +
        '<span class="line"><span class="nm">' + esc(d.name) + '</span><i></i><span class="price">' + (m.price === 0 ? 'Free' : money(m.price)) + '</span></span>' +
        '<span class="fx">' + esc(D.cash(d.text, drinkUnit)) + '</span>' +
        '<span class="nums">' + (d.tier === 0 ? '' : '<b>' + (d.fx && d.fx.randomMult ? '×?' : mult(m.mult)) + '</b> chips · ') + (m.gain > 0 ? '+' + m.gain : m.gain) + ' drunk' +
        (m.risk > 0 ? ' · <em>' + Math.round(m.risk * 100) + '% pass-out</em>' : '') + '</span></button>';
    });
    el.dataset.w = barWorld;
    el.innerHTML = '<button class="menucard" data-act="drinks" aria-expanded="' + drinksOpen + '"><canvas aria-hidden="true"></canvas>' + img('drink:' + menu[0].id) + '<b>Menu</b><small>' + (drinksOpen ? 'Close' : 'Drinks') + '</small></button>' +
      (drinksOpen ? '<div class="menulist"><canvas aria-hidden="true"></canvas><header><small>' + esc(barName) + '</small><h2>' + esc(P.title) + '</h2></header><div class="dishes">' + h + '</div><footer>' + esc(P.foot) + '</footer></div>' : '');
    el.classList.add('show'); el.classList.toggle('open', drinksOpen);
    placeMenu();
  };
  /* The world's own paper behind the words, `px` screen pixels to a dot. */
  function printMenu(box, px, small) {
    var cv = box.querySelector('canvas'); cv.style.height = '0'; cv.width = Math.ceil(box.clientWidth / px); cv.height = Math.ceil(box.scrollHeight / px); cv.style.width = cv.width * px + 'px'; cv.style.height = cv.height * px + 'px';
    M.Menus.paint(barWorld, cv, small);
  }
  if (document.fonts) document.fonts.addEventListener('loadingdone', placeMenu);
  /* The cover stays where it is; the open page slides up or down beside it until all of it is on the screen. */
  function placeMenu() {
    var page = document.querySelector('.menulist'), cover = document.querySelector('.menucard');
    if (cover) printMenu(cover, 2, true);
    if (!page) return;
    printMenu(page, Math.min(root.innerWidth, root.innerHeight) < 600 ? 2 : 3);
    var top = page.parentNode.getBoundingClientRect().top, low = 10, hi = root.innerHeight - 10 - page.offsetHeight;
    page.style.top = Math.max(low, Math.min(hi, top)) - top + 'px';
  }
  root.addEventListener('resize', placeMenu);
  /* A swallow colours the world: strong for a moment, then a hint of it stays (`stay`) until the hand is over. */
  UI.tint = function (color, stay) {
    var el = $('tint'); el.className = '';
    if (!color) return;
    el.style.setProperty('--c', color); void el.offsetWidth; el.className = stay ? 'stay' : 'sip';
  };
  UI.drinksToggle = function (on) { if (!drinks) return; drinksOpen = on === undefined ? !drinksOpen : on; UI.drinkMenu(drinks); };

  UI.mainBtn = function (label, enabled) {
    var b = $('btn-main');
    b.textContent = label;
    b.disabled = !enabled;
    b.classList.toggle('hidden', !label);
  };
  UI.altBtn = function (label, enabled, danger) {
    var b = $('btn-alt');
    if (!label) { b.classList.add('hidden'); return; }
    b.textContent = label;
    b.disabled = enabled === false;
    b.classList.remove('hidden');
    b.classList.toggle('danger', !!danger);
    b.classList.toggle('ghost', !danger);
  };
  /* Right edge: the bet for this hand, and the poker hands from best to worst. Each folds away to a tab. */
  var EXAMPLES = ['A♠ J♦ 8♣ 6♥ 3♠', '9♠ 9♥ K♦ 7♣ 4♠', 'Q♠ Q♦ 5♥ 5♣ 9♠', '8♠ 8♥ 8♦ K♣ 4♠', '5♠ 6♦ 7♣ 8♥ 9♠', '2♥ 6♥ 9♥ J♥ K♥', 'K♠ K♥ K♦ 4♣ 4♠', '7♠ 7♥ 7♦ 7♣ J♠', '5♣ 6♣ 7♣ 8♣ 9♣', '10♠ J♠ Q♠ K♠ A♠'];
  var guide = null, guideOpen = null;
  UI.guide = function (g) { guide = g; drawGuide(); };
  UI.guideToggle = function (k) { guideOpen[k] = !guideOpen[k]; drawGuide(); };
  /* The voxel view bets on a slider above the Deal button; the chips themselves move on the table. */
  function buyText(b) { return b.n ? 'Buy <b>' + money(b.n) + '</b> of chips' + (b.n >= b.max ? b.full ? ' <small>table maximum</small>' : ' <small>all you have</small>' : '') : 'No more chips'; }
  function betText(n, chips) { return !chips ? 'No chips left. This hand is free.' : n ? 'Bet <b>' + n + '</b> of ' + chips + ' chips' : 'Slide in your blind: <b>' + guide.blind + '</b> or more'; }
  function drawBet(g) {
    var el = $('betbar'), on = g.open;
    el.classList.toggle('hidden', !on);
    if (!on) return;
    var r = el.querySelector('input'), buy = g.buy;
    if (!r) { el.innerHTML = '<label for="stake"></label><input type="range" id="stake" min="0"><button class="topup" data-act="topup"></button>'; r = el.querySelector('input'); }
    var top = el.querySelector('.topup'); top.classList.toggle('hidden', !(g.more > 0) || !!buy); top.textContent = 'Buy more chips';
    r.min = buy ? buy.min : 0; r.step = 1; el.classList.toggle('buying', !!buy);
    if (buy) {
      r.disabled = false; r.max = buy.max; r.value = buy.n; r.style.setProperty('--p', (buy.max > buy.min ? (buy.n - buy.min) / (buy.max - buy.min) * 100 : 100) + '%');
      el.querySelector('label').innerHTML = buyText(buy); return;
    }
    r.disabled = !g.chips; r.max = g.chips; r.value = g.bet; r.style.setProperty('--p', (g.chips ? g.bet / g.chips * 100 : 0) + '%');
    el.querySelector('label').innerHTML = betText(g.bet, g.chips);
  }
  /* The voxel view's poker hands: a ladder that fills up to the best hand you can see. Click it for the full list. */
  function drawLadder(el, g) {
    if (!el.querySelector('.g-ladder')) {
      var h = '';
      for (var i = 9; i >= 0; i--) h += '<span style="--i:' + i + '"><em aria-hidden="true">' + EXAMPLES[i].split(' ').map(function (c, k) {
        return '<i class="' + (/[♥♦]/.test(c) ? 'r' : '') + (k < [1, 2, 4, 3, 5, 5, 5, 4, 5, 5][i] ? '' : ' dim') + '">' + c.slice(0, -1) + '<u>' + c.slice(-1) + '</u></i>'; }).join('') + '</em>' + P.CAT_NAMES[i] + '</span>';
      el.innerHTML = '<button class="g-ladder" data-act="guide" data-k="hands" aria-expanded="false">' + h + '</button>';
    }
    var b = el.firstChild;
    b.setAttribute('aria-label', 'Poker hands. ' + (g.cat < 0 ? 'No hand yet.' : 'You have: ' + P.CAT_NAMES[g.cat] + '.') + ' Open the full list.');
    Array.prototype.forEach.call(b.children, function (s, k) { s.classList.toggle('on', 9 - k <= g.cat); s.classList.toggle('now', 9 - k === g.cat); });
  }
  function drawGuide() {
    var el = $('guide'), g = guide;
    if (S.setStake) drawBet(g);
    if (!guideOpen) { var wide = root.innerWidth >= 1000 && root.innerHeight >= 600; guideOpen = { bet: wide, hands: wide && !S.setStake }; }
    if (S.setStake && !guideOpen.hands) { drawLadder(el, g); return; }
    function part(k, title, body) {
      return '<section class="g-' + k + (guideOpen[k] ? ' open' : '') + '"><button class="g-tab" data-act="guide" data-k="' + k + '" aria-expanded="' + guideOpen[k] + '">' + title + '</button>' + (guideOpen[k] ? '<div class="g-body">' + body + '</div>' : '') + '</section>';
    }
    var can = g.open && g.chips > 0, b = '<div class="g-amt"><b>' + g.bet + '</b> chips</div>', buy = g.buy;
    if (buy) b = '<div class="g-amt"><b>' + money(buy.n) + '</b></div><input type="range" id="bet-range" aria-label="Chips to buy" min="' + buy.min + '" max="' + buy.max + '" value="' + buy.n + '">';
    else if (can) b += '<input type="range" id="bet-range" aria-label="Chips to bet" min="0" max="' + g.chips + '" value="' + g.bet + '"><div class="g-quick">' +
      [['None', 0], ['¼', 0.25], ['½', 0.5], ['All', 1]].map(function (q) { return '<button data-act="stake" data-n="' + Math.floor(g.chips * q[1]) + '">' + q[0] + '</button>'; }).join('') + '</div>';
    if (g.more > 0 && !buy) b += '<button class="btn small ghost" data-act="topup">Buy more chips</button>';
    b += '<div class="g-note">' + (buy ? money(1) + ' buys one chip.' : can ? (g.bet ? 'Win +' + g.bet + ' · Lose \u2212' + g.bet : 'Your blind: ' + g.blind + ' or more.') : g.open ? 'No chips left. This hand is free.' : g.bet ? 'Riding on this hand.' : 'No bet on this hand.') + '</div>';
    var rows = '';
    for (var i = 9; i >= 0; i--) {
      rows += '<div class="g-hand' + (g.cat === i ? ' now' : '') + (S.setStake && i <= g.cat ? ' on' : '') + '"><span>' + P.CAT_NAMES[i] + '</span><span class="pts">' + g.points[i] + '</span><div>' +
        EXAMPLES[i].split(' ').map(function (c) { return '<i' + (/[♥♦]/.test(c) ? ' class="r"' : '') + '>' + c + '</i>'; }).join('') + '</div></div>';
    }
    el.innerHTML = (S.setStake ? '' : part('bet', (buy ? 'Buy chips' : 'Bet') + (g.bet && !guideOpen.bet ? ' ' + g.bet : ''), b)) + part('hands', 'Poker hands', rows);
  }

  UI.betBtn = function (label) {
    var b = $('btn-bet');
    b.classList.toggle('hidden', !label);
    if (label) b.textContent = label;
  };
  UI.timer = function (t) {
    var el = $('timer');
    if (!t) { el.classList.remove('show'); return; }
    el.classList.add('show');
    var k = Math.max(0, t.left / t.total);
    $('timer-fill').style.width = (k * 100) + '%';
    el.classList.toggle('hurry', t.left <= 5);
    $('timer-txt').textContent = Math.max(0, Math.ceil(t.left)) + 's to pair';
  };
  var bubbleTimer = null;
  UI.say = function (text, secs) {
    var el = $('bubble');
    if (bubbleTimer) clearTimeout(bubbleTimer);
    if (!text) { el.classList.remove('show'); return; }
    el.textContent = text;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    bubbleTimer = setTimeout(function () { el.classList.remove('show'); }, (secs || 2.6) * 1000);
  };
  UI.youSay = function (text) { var el = $('you-say'); if (text) el.textContent = text; el.classList.toggle('show', !!text); };
  /* Dicky answers a moment after the dealer. */
  var dickyTimer = null;
  UI.dickySay = function (text, delay) {
    var el = $('dicky-says');
    clearTimeout(dickyTimer);
    el.classList.remove('show');
    if (!text) return;
    dickyTimer = setTimeout(function () {
      el.textContent = text; el.classList.add('show');
      dickyTimer = setTimeout(function () { el.classList.remove('show'); }, 6000);
    }, (delay || 0) * 1000);
  };
  var achQueue = [], achBusy = false;
  UI.achToast = function (a) {
    achQueue.push(a);
    if (!achBusy) nextAch();
  };
  function nextAch() {
    var a = achQueue.shift();
    if (!a) { achBusy = false; return; }
    achBusy = true;
    var el = document.createElement('div');
    el.className = 'ach-toast' + (a.special ? ' special' : '');
    el.innerHTML = '<span class="ico">' + ico(a.icon) + '</span><span><span class="k">' + (a.special ? 'New ability' : 'Achievement unlocked') + '</span><b>' + esc(a.name) + '</b><small>' + esc(a.text) + '</small></span>';
    $('achtoasts').appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 3200);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); nextAch(); }, 3700);
  }
  UI.hint = function (text) { $('hint').innerHTML = text || ''; };

  /* items: array of 3 (or null): { text, cls, click } */
  UI.pairLabels = function (items) {
    labelState = items;
    var els = document.querySelectorAll('.pair-label');
    for (var i = 0; i < 3; i++) {
      var it = items && items[i], el = els[i];
      if (!it) { el.className = 'pair-label'; continue; }
      el.className = 'pair-label show ' + (it.cls || '') + (it.click ? ' click' : '');
      if (el.textContent !== it.text) el.textContent = it.text;
    }
  };
  UI.floatLabel = function (id, text) {
    var el = $(id);
    el.textContent = text || '';
    el.classList.toggle('show', !!text);
  };
  /* The flat table's red overlay: which pairs a click would throw away, and which one the mouse is over. The voxel view tints the cards themselves. */
  var foldState = null;
  UI.foldMarks = function (pairs, hover) {
    foldState = pairs ? { pairs: pairs, hover: hover } : null;
  };
  /* The bar's prize bottle. state: 'stand' while you play, 'won' = click it, 'taken' = it flies to you. */
  UI.prize = function (info, state) {
    var b = $('prize'), show = !!(info && info.bottleKey);
    var g = $('goal-prize'); g.classList.toggle('hidden', !show);
    b.className = show ? state : 'hidden'; b.disabled = state !== 'won';
    if (!show) return;
    var src = UI.url('bottle:' + info.bottleKey.replace('-', ':') + ':1:1:0');
    if (b.firstChild.src !== src) b.firstChild.src = src;
    b.setAttribute('aria-label', (state === 'won' ? 'Buy the bottle for ' + money(info.target) + ': ' : 'The prize: ') + info.bottleName);
    if (g.firstChild.src !== src) g.firstChild.src = src;
    g.dataset.tip = '<b>' + esc(info.bottleName) + '</b><br>It costs ' + money(info.target) + '. ' + money(1) + ' is one chip: get that much on the table and it is yours. Every chip over the price goes back into your pocket.';
    b.dataset.name = 'buy ' + info.bottleName + ' · ' + money(info.target);
  };

  UI.frame = function () {
    if (M.Room) placeSpots();
    if ($('hud').classList.contains('hidden')) return;
    var pz = $('prize');
    if (pz.className === 'stand') { var at = S.prizeSpot(); pz.style.left = at.x + 'px'; pz.style.top = at.y + 'px'; pz.style.height = at.size + 'px'; }
    var els = document.querySelectorAll('.pair-label');
    for (var i = 0; i < 3; i++) {
      if (!labelState || !labelState[i]) continue;
      var p = S.pairAnchor(i);
      var half = els[i].offsetWidth / 2 + 4;                     // a long hand name stays on a narrow screen
      els[i].style.left = Math.max(half, Math.min(root.innerWidth - half, p.x)) + 'px'; els[i].style.top = p.y + 'px';
    }
    if (S.setStake && document.body.dataset.need === 'showdown' && labelState) {      // All in lies on the felt beside your last pair
      var mine = labelState.findIndex(Boolean), alt = $('btn-alt');
      if (mine >= 0) { var side = S.pairBox(mine < 2 ? mine + 1 : 1); alt.style.setProperty('--x', side.x + 'px'); alt.style.setProperty('--y', side.y + 'px'); }
    }
    document.querySelectorAll('.fold-x').forEach(function (x, i) {
      var can = !!(foldState && foldState.pairs[i]), hot = can && foldState.hover === i, b;
      x.classList.toggle('can', can); x.classList.toggle('hot', hot); els[i].classList.toggle('fold', hot);
      if (can) { b = S.pairBox(i); x.style.left = b.x + 'px'; x.style.top = b.y + 'px'; x.style.width = b.size * 1.45 + 'px'; x.style.height = b.size + 'px'; }
    });
    var bub = $('bubble'), dr = S.dealerRect && S.dealerRect();
    if (dr && bub.classList.contains('show')) { bub.style.left = (dr.x + dr.w * 0.27) + 'px'; bub.style.top = (dr.top + dr.h * 0.16) + 'px'; }
    ['dicky-says', 'you-say'].forEach(function (id) {             // his words and your toasts to him: right over his head, with the tail on it
      var el = $(id); if (!el.classList.contains('show')) return;
      var dp = S.anchor('dicky'), half = el.offsetWidth / 2, x = Math.max(8 + half, Math.min(root.innerWidth - 8 - half, dp.x));
      el.style.left = x - half + 'px'; el.style.top = dp.y - 12 + 'px'; el.style.setProperty('--tail', Math.max(12, Math.min(half * 2 - 12, dp.x - x + half)) + 'px');
    });
    var m = $('muck-label');
    if (m.classList.contains('show')) { var a = S.anchor('muck'); m.style.left = a.x + 'px'; m.style.top = a.y + 'px'; }
  };

  UI.banner = function (cls, big, sub) {
    var el = $('banner');
    if (!big) { el.classList.remove('show'); return; }
    el.innerHTML = '<div class="big ' + cls + '">' + esc(big) + '</div>' + (sub ? '<div><span class="sub">' + sub + '</span></div>' : '');
    el.classList.add('show');
  };

  UI.tally = function (r) {
    var el = $('tally');
    if (!r) { el.classList.remove('show'); return; }
    var sc = r.score, h = '<div class="hd">The pot</div>';
    sc.pot.forEach(function (p) { h += '<div class="ln"><span>' + esc(p.label) + '</span><span>' + p.v + '</span></div>'; });
    h += '<div class="hd">The proof</div><div class="ln"><span>Base</span><span>1</span></div>';
    sc.add.forEach(function (p) { h += '<div class="ln"><span>' + esc(p.label) + '</span><span>+' + p.v + '</span></div>'; });
    sc.mul.forEach(function (p) { h += '<div class="ln"><span>' + esc(p.label) + '</span><span>' + mult(p.v) + '</span></div>'; });
    if (r.outcome === 'win') h += '<div class="ln tot"><span>' + sc.potSum + ' ' + mult(sc.proof) + '</span><span>+' + r.gained + '</span></div>';
    else if (r.outcome === 'tie') h += '<div class="ln tot"><span>Split pot</span><span>+' + r.gained + '</span></div>';
    else h += '<div class="ln tot muted"><span>Would have paid ' + sc.total + '</span><span>0</span></div>';
    if (r.betWon) h += '<div class="ln tot"><span>Your bet</span><span>' + (r.betWon > 0 ? '+' : '\u2212') + Math.abs(r.betWon) + '</span></div>';
    r.notes.forEach(function (n) { h += '<div class="note">' + esc(n) + '</div>'; });
    el.innerHTML = h;
    el.classList.add('show');
    $('pot').textContent = sc.potSum;
    $('proof').textContent = mult(sc.proof);
    $('score-eq').textContent = r.outcome === 'lose' ? '' : '= ' + r.gained;
  };

  UI.toast = function (msg, tone) {
    var t = document.createElement('div');
    t.className = 'toast ' + (tone || '');
    t.innerHTML = msg;
    var box = $('toasts');
    box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2700);
  };

  UI.clearToasts = function () { $('toasts').innerHTML = ''; };

  UI.screen = function (html) {
    if (html) UI.tint(null);
    var el = $('screen');
    if (html === null || html === undefined) { el.classList.remove('show'); el.innerHTML = ''; return; }
    UI.modal(null);
    el.innerHTML = html;
    el.classList.add('show');
    el.scrollTop = 0;
    UI.menuBar();
  };
  UI.modal = function (html) {
    var el = $('modal');
    if (html === null || html === undefined) { el.classList.remove('show'); el.innerHTML = ''; return; }
    el.innerHTML = '<div class="center">' + html + '</div>';
    el.classList.add('show');
  };
  UI.modalOpen = function () { return $('modal').classList.contains('show'); };

  /* ---------------- screens ---------------- */
  function countBottles(profile) { return Object.keys(profile.bottles || {}).length; }
  function countSevens(profile) { var n = 0; D.SEVEN_ORDER.forEach(function (id) { if (profile.sevens && profile.sevens[id] && profile.sevens[id].owned) n++; }); return n; }

  var spotSig = '';
  function toggles(profile) {
    return [['sound', 'Sound', profile.settings.sound], ['music', 'Music', profile.settings.music !== false], ['ambience', 'Bar noise', profile.settings.ambience !== false]].map(function (t) { return '<button data-act="' + t[0] + '" aria-pressed="' + !!t[2] + '">' + t[1] + ' ' + (t[2] ? 'on' : 'off') + '</button>'; }).join('');
  }
  /* The player's room: a real button lies over each object. */
  /* The main menu: his room. Everything on it is a thing you can point at (Room.spots). */
  function mainMenu(profile) {
    spotSig = ''; M.Room.show(profile); if (!$('mainmenu')) M.Room.visit();
    UI.screen('<div id="mainmenu"><h1 class="unseen">My Lucky Card</h1><div id="spots" role="navigation" aria-label="Main menu"></div></div>');
  }
  UI.settings = function (profile) {
    UI.screen('<div class="center veil"><div class="sheet narrow settings"><h1>Settings</h1>' + toggles(profile).replace(/<button /g, '<button class="btn ghost" ') +
      '<button class="btn ghost" data-act="cursors">Mouse cursors</button><button class="btn ghost" data-act="decks">Card decks</button>' + (M.Room ? '<button class="btn ghost" data-act="player">Your clothes</button>' : '') + '<button class="btn ghost" data-act="achievements">Achievements</button><button class="btn ghost" data-act="help">How to play</button><button class="btn big" data-act="title">Back to the menu</button></div></div>');
  };
  function placeSpots() {
    var el = $('spots'); if (!el) return;
    var list = M.Room.spots(), sig = list.map(function (s) { return s.act + s.label; }).join();
    if (sig !== spotSig) {
      spotSig = sig;
      el.innerHTML = list.map(function (s, i) { return '<button class="spot" data-act="' + s.act + '"' + (s.data ? ' data-slot="' + s.data + '"' : '') + ' data-i="' + i + '"><span>' + s.label + '</span></button>'; }).join('');
      el.onpointerover = el.onfocusin = function (ev) { var b = ev.target.closest('.spot'); if (b) M.Room.hot(+b.dataset.i); };
      el.onpointerout = el.onfocusout = function () { M.Room.hot(null); };
      Array.prototype.forEach.call(el.children, function (b) { b.addEventListener('focus', function () { M.Room.hot(+b.dataset.i); }); });
    }
    list.forEach(function (s, i) { var b = el.children[i]; if (b) b.style.cssText = 'left:' + s.x.toFixed(1) + 'px;top:' + s.y.toFixed(1) + 'px;width:' + s.w.toFixed(1) + 'px;height:' + s.h.toFixed(1) + 'px;z-index:' + s.z; });
  }
  UI.title = function (profile) {
    if (M.Room) { mainMenu(profile); return; }
    var run = profile.run;
    var h = '<div id="title"><header class="title-head"><h1 class="logo" data-text="My Lucky Card">My Lucky Card</h1>' +
      '<div class="logo-rule" aria-hidden="true"><span></span><i>&#9829;</i><b>VII</b><i>&#9829;</i><span></span></div>' +
      '<div class="tag">A drunk time traveller. Seven worlds. One bottle.</div></header><div class="menu">';
    if (run && !run.over) {
      var w = D.WORLDS[run.world - 1];
      h += '<button class="btn big" data-act="continue">Continue <small>' + esc(w.name) + ' · bar ' + run.bar + '</small></button>';
      h += '<div class="pair"><button class="btn ghost" data-act="new">New journey</button>';
    } else h += '<button class="btn big" data-act="new">Start the journey</button><div class="pair">';
    var en = profile.endless && !profile.endless.over;
    h += '<button class="btn ghost" data-act="endless">' + (en ? 'Endless night · bar ' + profile.endless.endlessN : 'Endless night') + (profile.endlessBest ? ' · best ' + profile.endlessBest : '') + '</button></div>';
    h += '<nav class="tlinks"><button data-act="shelf">Bottle shelf</button><button data-act="decks">Card decks</button><button data-act="cursors">Mouse cursors</button><button data-act="achievements">Achievements ' + M.Ach.count(profile) + '/' + D.ACHIEVEMENTS.length + '</button><button data-act="story">Introduction</button><button data-act="help">How to play</button>' +
      '<button data-act="sound">Sound ' + (profile.settings.sound ? 'on' : 'off') + '</button>' +
      '<button data-act="music">Music ' + (profile.settings.music !== false ? 'on' : 'off') + '</button>' +
      '<button data-act="ambience">Bar noise ' + (profile.settings.ambience !== false ? 'on' : 'off') + '</button></nav>';
    h += '<div class="foot">' + countBottles(profile) + ' of 49 bottles · ' + countSevens(profile) + ' of 7 Sevens of Hearts' + (profile.campaignWon ? ' · THE BOTTLE is yours' : '') + (profile.hangover ? ' · Hangover ' + profile.hangover + ' unlocked' : '') + '</div></div></div>';
    UI.screen(h);
  };

  /* The difficulty ladder: pick how bad the hangover is for a new journey. */
  UI.hangovers = function (profile) {
    var top = Math.min(D.HANGOVERS.length - 1, profile.hangover || 0);
    var h = '<div class="center veil"><div class="sheet"><div class="panel-kicker">New journey</div><h1>How bad is the hangover?</h1>' +
      '<p class="sub">Each hangover keeps every rule of the ones before it. Bring THE BOTTLE home to unlock the next.</p><div class="boons hangs">';
    D.HANGOVERS.forEach(function (hg, k) {
      var open = k <= top;
      h += '<div class="boon' + (open ? '' : ' locked') + '"' + (open ? ' data-act="new-h" data-h="' + k + '"' : ' aria-disabled="true"') + '>' +
        '<div class="emoji">' + (k ? ico('🤕') + k : ico('💧')) + '</div><div class="nm">' + (open ? esc(hg.name) : '? ? ?') + '</div>' +
        '<div class="tx">' + (open ? esc(hg.text) : 'Beat the journey on Hangover ' + (k - 1) + ' to unlock.') + '</div></div>';
    });
    h += '</div><div class="rowbtns" style="justify-content:center;margin-top:1em"><button class="btn ghost" data-act="title">Back</button></div></div></div>';
    UI.screen(h);
  };

  /* The opening, page i. A click anywhere turns the page. again = seen from the menu, so it ends there. */
  /* The time portal of the introduction: 0 = the deep swirl, dark in the middle so the words can be read; 1 = loose light turning the other way; 2 = the ring. */
  var gateArt = [];
  function gate(n) {
    if (gateArt[n]) return gateArt[n];
    var N = 120, c = document.createElement('canvas'), x = c.getContext('2d'), i, j, C = ['#0a0824', '#14113f', '#241d74', '#4a34c8', '#54b8ff'];
    c.width = c.height = N;
    for (i = 0; i < N; i++) for (j = 0; j < N; j++) {
      var dx = i - N / 2 + 0.5, dy = j - N / 2 + 0.5, r = Math.sqrt(dx * dx + dy * dy) / (N / 2), a = Math.atan2(dy, dx), v = Math.sin(a * (n ? 2 : 3) + r * (n ? 11 : 8)) * 0.5 + 0.5, k = null;
      if (n === 2) k = r > 0.93 && r <= 1 ? ['#7a5cff', '#54d6ff', '#c9a4ff', '#3a2a9a'][(i * 7 + j * 3) % 4] : null;
      else if (r <= 0.95) k = n ? (v > 0.94 && r > 0.77 ? '#9fe8ff' : null) : C[Math.min(4, Math.floor(v * (r < 0.6 ? 1.99 : 1.99 + (r - 0.6) * 8.5)))];
      if (k) { x.fillStyle = k; x.fillRect(i, j, 1, 1); }
    }
    return gateArt[n] = c.toDataURL();
  }
  UI.intro = function (i, again) {
    var pages = D.STORY.intro, p = pages[i], last = i === pages.length - 1, next = last ? 'data-act="intro-done"' : 'data-act="intro" data-i="' + (i + 1) + '"', at = 0.2;
    var h = '<div class="center intro" ' + next + '><div class="gateway"><svg viewBox="0 0 120 120" preserveAspectRatio="none" aria-hidden="true">' + [0, 1, 2].map(function (n) { return '<image href="' + gate(n) + '" width="120" height="120" style="animation-delay:-' + (performance.now() / 1000).toFixed(2) + 's"/>'; }).join('') + '</svg>' + '<div class="story">';
    if (p.art) { h += '<div class="art">' + img(p.art === 'hero' ? (M.Voxels ? 'me:0:' + JSON.stringify(look) : 'player:0') : p.art) + '</div>'; at = 0.7; }
    p.lines.forEach(function (l, n) { h += '<p style="animation-delay:' + (at + n * 1.3) + 's">' + esc(l) + '</p>'; });
    h += '</div></div><div class="rowbtns"><button class="btn big" ' + next + '>' + (last ? (again ? 'Back to the menu' : 'Push open the doors') : 'Next') + '</button>' + (last ? '' : '<button class="btn ghost" data-act="intro-done">Skip</button>') + '</div></div>';
    UI.screen(h);
    document.querySelector('.intro .btn.big').focus();
    if (p.burp) document.querySelectorAll('.intro .story p')[p.burp].addEventListener('animationstart', function () { M.Audio.burp('unmixed'); });
  };

  function statline(run) {
    var h = '<span class="cash">' + money(run.cash) + '</span>' + (run.debt ? '<span class="owes">You owe ' + money(run.debt) + '</span>' : '') + '<span>' + drunkWord(run.drunk, E.drunkLimit(run)) + ' ' + run.drunk + '/' + E.drunkLimit(run) + '</span><span>';
    run.trinkets.forEach(function (t) { h += '<span data-tip="<b>' + esc(D.TRINKETS[t.id].name) + '</b><br>' + said(D.TRINKETS[t.id].text, run) + '" style="font-size:1.4em">' + powerIco(t.id) + '</span> '; });
    return h + '</span>';
  }

  var STOPS = [[8, 76], [22, 44], [36, 72], [50, 38], [64, 70], [78, 36], [91, 64]];
  function stopCard(run, info, profile) {
    var h = '<div class="nextbar"><div><div class="panel-kicker">' + (info.mode === 'endless' ? 'Next stop' : (info.firstClear ? 'Next stop' : 'Replay')) + (info.boss ? '<span class="boss-tag">Boss</span>' : '') + '</div><div class="nm">' + esc(info.name) + '</div><div class="gist">' + esc(info.dealer) + ' · <b>' + esc(info.gimName) + '.</b> ' + esc(info.gimText) + '</div><dl class="kv">' +
      '<dt>Dealer</dt><dd>' + esc(info.dealer) + '</dd>' +
      '<dt>The trick</dt><dd><b>' + esc(info.gimName) + '.</b> <small>' + esc(info.gimText) + '</small></dd>' +
      '<dt>Pressure</dt><dd><b>' + esc(info.pressure.name) + '.</b> <small>' + esc(info.pressure.text) + '</small></dd>' +
      (run.hangover ? '<dt>Hangover ' + run.hangover + '</dt><dd><b>' + esc(D.HANGOVERS[run.hangover].name) + '.</b> <small>' + D.HANGOVERS.slice(1, run.hangover + 1).map(function (x) { return esc(x.text); }).join(' ') + '</small></dd>' : '') +
      (info.seconds ? '<dt>The clock</dt><dd>' + info.seconds + ' seconds to pair your cards each hand.</dd>' : '') +
      '<dt>On the menu</dt><dd>' + info.drinks.map(function (id) { var d = D.DRINKS[id]; return esc(d.name) + ' <small>' + (d.fx && d.fx.randomMult ? '×?' : mult(d.mult)) + '</small>'; }).join(' · ') + '</dd>';
    if (info.mode !== 'endless') {
      var bt = bottleOf(profile, info.worldId, info.barNo);
      h += '<dt>Your bottle</dt><dd>' + (bt ? fillBar(bt.fill) + (bt.ltd ? ' <span class="ltd">LIMITED</span>' : '') + (bt.fill < 1 ? ' <small>replay to pour a fuller one</small>' : '') : '<small>not yet won. Clear it fast to fill it to the brim; clear it in one hand for a limited edition.</small>') +
        (D.COCKTAIL.bottles.indexOf(info.worldId + '-' + info.barNo) >= 0 && !E.endlessOpen(profile) && !(bt && bt.fill >= D.COCKTAIL.need) ? ' <small><b>The endless cocktail needs this one ' + Math.round(D.COCKTAIL.need * 100) + '% full.</b></small>' : '') + '</dd>';
    }
    h += '</dl></div><button class="btn ghost small more" data-act="stop-more" aria-expanded="false">Details</button><div class="nums"><div class="panel-kicker">' + (info.bottleKey ? 'The bottle' : 'The way on') + '</div><div class="t">' + money(info.target) + '</div><div>in ' + info.hands + ' hands</div><div style="margin-top:0.7em;color:#b9f0a0">Chips ' + money(info.buyMin) + '\u2013' + money(info.buyMax) + '</div></div></div>';
    return h;
  }
  UI.stopMore = function () { var b = document.querySelector('.nextbar'); b.querySelector('.more').setAttribute('aria-expanded', String(b.classList.toggle('open'))); };
  UI.map = function (run, info, profile) {
    var h, i;
    if (info.mode === 'endless') {
      h = '<div class="center veil"><div class="sheet"><div class="panel-kicker">Endless night · best: bar ' + (profile.endlessBest || 0) + '</div><h1>Bar ' + info.endlessN + '</h1><p class="sub">Every Seven is in your pocket, and so is the Big Bet. One loss ends the night.</p>' +
        stopCard(run, info, profile);
    } else {
      var w = info.world, reachW = Math.min(7, run.reachW);
      h = '<div class="center veil"><div class="sheet map"><div class="wtabs">';
      for (i = 1; i <= 7; i++) {
        var open = i <= reachW;
        h += '<button class="wtab' + (i === w.id ? ' on' : '') + (open ? '' : ' locked') + '"' + (open ? ' data-act="map-world" data-w="' + i + '"' : ' disabled') +
          ' data-tip="' + (open ? '<b>' + esc(D.WORLDS[i - 1].name) + '</b>' : 'Beat the boss of world ' + (i - 1) + ' to travel here') + '">' + img('medal:' + i + ':' + (open ? 0 : 1)) + '<span>' + (open ? esc(D.WORLDS[i - 1].name) : '? ? ?') + '</span></button>';
      }
      var real = A.realMap(w.key, root.innerWidth < 600), at = real ? real.stops : STOPS;           // a world with a real map has its bars where they really are
      h += '</div><div class="mapboard' + (real ? ' real ' + real.title + '" data-w="' + w.id + '" style="aspect-ratio:' + real.w + '/' + real.h + ';--wide:' + (real.w / real.h).toFixed(3) + ';background-image:url(' + real.src : '" style="background-image:url(' + UI.url('backdrop:' + w.key)) + ')"><div class="maptitle"><div class="panel-kicker">World ' + w.id + ' of 7 · ' + esc(w.sub) + '</div><h1>' + esc(w.name) + '</h1></div>';
      h += '<svg viewBox="0 0 100 100" preserveAspectRatio="none">';
      if (real) {
        real.roads.forEach(function (d, k) { h += '<g' + (E.cleared(run, w.id, k + 1) ? '' : ' class="later"') + '><path class="road" d="' + d + '"/><path class="road dash" d="' + d + '"/></g>'; });      // the road you have ridden is red, the rest only pencilled in
      } else {
        var d = 'M ' + at[0][0] + ' ' + at[0][1];
        for (i = 1; i < 7; i++) { var a = at[i - 1], b = at[i], mx = (a[0] + b[0]) / 2; d += ' C ' + mx + ' ' + a[1] + ', ' + mx + ' ' + b[1] + ', ' + b[0] + ' ' + b[1]; }
        h += '<path class="road" d="' + d + '"/><path class="road dash" d="' + d + '"/>';
      }
      h += '</svg>';
      if (real) {
        real.names.forEach(function (n) { h += '<i class="sea' + (/Ocean|Gulf|Lake|River/.test(n[2]) ? ' wet' : '') + '" style="left:' + n[0] + '%;top:' + n[1] + '%">' + n[2] + '</i>'; });
        real.insets.forEach(function (n) { h += '<i class="plaque" style="left:' + n[0] + '%;top:' + n[1] + '%">' + n[2] + '</i>'; });
      }
      var lv = drunkLevel(run.drunk, E.drunkLimit(run));
      w.bars.forEach(function (bar, k) {
        var b = k + 1, done = E.cleared(run, w.id, b), front = w.id === run.reachW && b === run.reachB, here = run.world === w.id && run.bar === b;
        var boss = !!D.GIMMICKS[bar.gim].boss, playable = done || front;
        var cls = 'stop2' + (done ? ' done' : '') + (front ? ' front' : '') + (here ? ' here' : '') + (boss ? ' boss' : '') + (playable ? '' : ' locked') + (real ? ' side-' + at[k][2] : '');
        h += '<button class="' + cls + '" style="left:' + at[k][0] + '%;top:' + at[k][1] + '%"' + (playable ? ' data-act="map-stop" data-b="' + b + '"' : ' disabled') +
          ' data-tip="<b>' + esc(bar.name) + '</b><br>' + esc(bar.dealer) + (playable ? '' : '<br><i>Not yet</i>') + '">' +
          (front ? '<img class="token" src="' + UI.url(M.Voxels ? 'me:' + lv + ':' + JSON.stringify(look) : 'player:' + lv) + '" alt="">' : '') +
          '<span class="medal">' + ico(playable ? w.icons[k] : '🔒') + '<span class="no">' + b + '</span></span>' +
          '<span class="lbl">' + esc(bar.name) + '</span>' +
          (done ? '<img class="mini" src="' + UI.url(bottleKey(profile, w.id, b)) + '" alt="">' : '') + '</button>';
      });
      h += '</div>' + stopCard(run, info, profile);
    }
    h += '<div class="rowbtns"><div class="statline grow">' + statline(run) + '</div>' +
      '<button class="btn big" data-act="enter">' + (info.firstClear === false ? 'Play it again' : 'Walk in') + '</button></div></div></div>';
    UI.screen(h);
  };

  UI.shop = function (run, name, profile) {
    var sh = run.shop, h = '<div class="center veil"><div class="sheet">';
    h += '<div class="statline" style="justify-content:space-between"><div><div class="panel-kicker">Between bars</div><h1>' + esc(name) + '</h1></div><div class="cash" style="font-size:2em">' + money(run.cash) + '</div></div>';
    h += '<h2>Clothes with powers · wearing ' + run.trinkets.length + ' of ' + E.pockets(run) + '</h2><div class="shopgrid">';
    sh.trinkets.forEach(function (t, i) {
      var d = D.TRINKETS[t.id];
      h += '<div class="item' + (t.sold ? ' sold' : '') + '"><div class="top"><span class="ico">' + powerIco(t.id) + '</span><span class="nm">' + esc(d.name) + '</span></div><div class="tx">' + said(d.text, run) + '</div>' +
        '<div class="buy"><span class="cost">' + money(t.cost) + '</span><button class="btn small" data-act="buy-trinket" data-i="' + i + '"' + (t.sold || run.cash < t.cost ? ' disabled' : '') + '>' + (t.sold ? 'Sold' : 'Wear it') + '</button></div></div>';
    });
    h += '</div><h2>A regular’s tip · level up a hand</h2><div class="shopgrid">';
    sh.tips.forEach(function (t, i) {
      var hd = D.HANDS[t.cat], lv = run.levels[t.cat];
      h += '<div class="item' + (t.sold ? ' sold' : '') + '"><div class="top"><span class="ico">' + ico('💡') + '</span><span class="nm">' + esc(hd.name) + ' <span class="lv">Lv.' + lv + ' → ' + (lv + 1) + '</span></span></div>' +
        '<div class="tx">Pays ' + (hd.base + hd.inc * (lv - 1)) + ' → <b>' + (hd.base + hd.inc * lv) + '</b> pot.</div>' +
        '<div class="buy"><span class="cost">' + money(t.cost) + '</span><button class="btn small" data-act="buy-tip" data-i="' + i + '"' + (t.sold || run.cash < t.cost ? ' disabled' : '') + '>' + (t.sold ? 'Learned' : 'Learn') + '</button></div></div>';
    });
    var cf = sh.coffee;
    h += '<div class="item' + (cf.sold ? ' sold' : '') + '"><div class="top"><span class="ico">' + ico('☕') + '</span><span class="nm">Black Coffee</span></div><div class="tx">Sober up completely. You are at ' + run.drunk + '/' + E.drunkLimit(run) + '.</div>' +
      '<div class="buy"><span class="cost">' + money(cf.cost) + '</span><button class="btn small" data-act="buy-coffee"' + (cf.sold || run.cash < cf.cost || run.drunk <= 0 ? ' disabled' : '') + '>' + (cf.sold ? 'Drunk' : 'Drink') + '</button></div></div>';
    var tk = S.chipTrick && E.trickForSale(profile, run);
    if (tk) h += '</div><h2>A chip trick · yours for good</h2><div class="shopgrid"><div class="item"><div class="top"><span class="ico"><i class="chip"></i></span><span class="nm">' + esc(tk.name) + '</span></div><div class="tx">' + esc(tk.text) + ' Click your chips at the table to show it.</div>' +
      '<div class="buy"><span class="cost">' + money(tk.cost) + '</span><button class="btn small" data-act="buy-trick"' + (run.cash < tk.cost ? ' disabled' : '') + '>Learn</button></div></div>';
    h += '</div><h2>You are wearing</h2><div class="pockets">';
    if (!run.trinkets.length) h += '<span class="sub">Nothing with a power yet.</span>';
    run.trinkets.forEach(function (t, i) {
      var d = D.TRINKETS[t.id];
      h += '<div class="own" data-tip="<b>' + esc(d.name) + '</b><br>' + said(d.text, run) + '"><span class="emoji">' + powerIco(t.id) + '</span>' + esc(d.name) + '<button class="btn ghost small" data-act="sell" data-i="' + i + '">Sell ' + money(E.sellValue(t)) + '</button></div>';
    });
    h += '</div><h2>Hand levels</h2><div class="levels">';
    D.HANDS.forEach(function (hd, c) { h += '<div>' + esc(hd.name) + ' <b>Lv.' + run.levels[c] + '</b> · ' + (hd.base + hd.inc * (run.levels[c] - 1)) + '</div>'; });
    h += '</div><div class="rowbtns"><button class="btn ghost" data-act="reroll"' + (run.cash < sh.reroll ? ' disabled' : '') + '>Reroll ' + money(sh.reroll) + '</button><div class="grow"></div>' +
      '<button class="btn big" data-act="leave-shop">Hit the road</button></div></div></div>';
    UI.screen(h);
  };

  function rewardLines(rw) {
    var h = '<div class="lines">';
    rw.lines.forEach(function (l) { h += '<div class="ln"><span>' + esc(l.label) + '</span><span>' + (l.v < 0 ? '' : '+') + money(l.v) + '</span></div>'; });
    return h + '<div class="ln tot"><span>Into your pocket</span><span>' + (rw.total < 0 ? '' : '+') + money(rw.total) + '</span></div></div>';
  }

  UI.win = function (out, cash) {
    var info = out.info, h = '<div class="center veil"><div class="sheet narrow result"><div class="panel-kicker">' + esc(info.name) + '</div><h1>Bar cleared</h1>';
    if (out.bottleKey) {
      var k = out.bottleKey.split('-');
      h += img('bottle:' + k[0] + ':' + k[1] + ':1:' + out.fill.toFixed(2) + ':' + (out.ltd ? 1 : 0), 'bottle') + '<p><b>' + esc(out.bottleName) + '</b></p>' +
        '<p>Poured ' + fillBar(out.fill) + ' full' + (out.ltd ? ' · <span class="ltd">LIMITED EDITION</span>' : '') + '</p>' +
        '<p class="sub">' + (out.newBottle ? 'A new bottle for the shelf.' : (out.fill > out.bestBefore ? 'A fuller bottle than the one on your shelf!' : 'Your shelf already holds one this full.')) +
        (out.ltd ? ' Cleared in a single hand.' : ' Faster clears and bigger wins pour fuller bottles; one hand pours a limited edition.') + '</p>';
    }
    if (S.chipTrick && out.newBottle && /-7$/.test(out.bottleKey)) h += '<p><b>New chip trick: ' + D.TRICKS[parseInt(out.bottleKey, 10)].name + '</b><br>' + esc(out.info.dealer) + ' taught you this one. Click your chips to show it off.</p>';
    h += rewardLines(out.rewards) + '<p>In your pocket: <b>' + money(cash) + '</b></p><div class="rowbtns" style="justify-content:center">' +
      '<button class="btn big" data-act="after-win">Continue</button></div></div></div>';
    UI.screen(h);
  };

  UI.tricks = function (profile) { return D.TRICKS.filter(function (t) { return E.knowsTrick(profile, t); }); };

  UI.lose = function (out, run) {
    var info = out.info, pass = out.reason === 'passout';
    var h = '<div class="center veil"><div class="sheet narrow result"><div class="panel-kicker">' + esc(info.name) + '</div><h1>' + (pass ? 'Passed out' : 'Last call') + '</h1>' +
      '<p class="sub">' + (pass ? 'One drink too many. ' : 'Out of hands, short of the mark. The house throws you out. ') + esc(info.world.passout) + '</p>';
    h += '<p><i>' + esc(D.HERO.exit[Math.floor(Math.random() * D.HERO.exit.length)]) + '</i></p>';
    if (info.mode === 'endless') h += '<p>The endless night ends at <b>bar ' + info.endlessN + '</b>.</p>';
    else h += '<p>' + (out.chipsLost ? 'Your <b>' + money(out.chipsLost) + '</b> in chips stayed on the table. ' : '') + (out.cashLost ? 'And while you slept, somebody took <b>' + money(out.cashLost) + '</b> out of your pocket. ' : '') + 'You sober up outside with <b>' + money(run.cash) + '</b>. The doors of <b>' + esc(info.name) + '</b> are still open.</p>';
    h += '<p class="dicky-quote"><b>Dicky:</b> \u201c' + esc(D.dickyLine({ over: out.reason || 'hands' })) + '\u201d</p>';
    h += '<div class="rowbtns" style="justify-content:center">' + (info.mode === 'endless' ? '<button class="btn big" data-act="after-lose">Back to the menu</button>' : '<button class="btn ghost" data-act="after-lose">To the map</button><button class="btn big" data-act="enter">Try again</button>') + '</div></div></div>';
    UI.screen(h);
  };

  UI.wish = function (out, boons, unit) {
    var info = out.info, sid = out.seven, sv = D.SEVENS[sid], k = out.bottleKey.split('-');
    var h = '<div class="center veil"><div class="sheet result"><div class="panel-kicker">' + esc(info.dealer) + ' is beaten</div><h1>Your wish</h1>' +
      '<div style="display:flex;gap:2em;align-items:center;justify-content:center;flex-wrap:wrap">' + img('seven:' + sid + ':1:0', 'newseven') +
      '<div style="text-align:left;max-width:26em"><p><b>' + esc(sv.name) + '</b> ' + (out.newSeven ? 'is yours.' : 'smiles at you again.') + '</p><p><b>' + esc(sv.power) + ':</b> ' + esc(sv.text) + ' <span class="sub">Play her from the right edge of the table.</span></p>' +
      (out.newSeven ? '<p>\ud83c\udccf <b>' + esc(info.world.name) + ' deck</b> is unlocked. <span class="sub">' + (M.Pixel ? 'You can now change it, and the centre of this boss\u2019s table,' : 'This world\u2019s cards now carry its own faces. Change them') + ' under Card decks.</span></p>' : '') +
      '<p>' + img('bottle:' + k[0] + ':' + k[1] + ':1:' + (out.fill || 1).toFixed(2) + ':' + (out.ltd ? 1 : 0), '') .replace('<img ', '<img style="height:3.4em;vertical-align:middle" ') + ' <b>' + esc(out.bottleName) + '</b> joins the shelf.</p>' +
      rewardLines(out.rewards) + '</div></div><p class="sub" style="max-width:44em;margin:0.8em auto">' + esc(info.world.wish) + '</p><h2>Choose what the wish leaves behind</h2><div class="boons">';
    boons.forEach(function (id) {
      var b = D.BOONS[id];
      h += '<div class="boon" data-act="boon" data-id="' + id + '"><div class="emoji">' + ico(b.icon) + '</div><div class="nm">' + esc(b.name) + '</div><div class="tx">' + esc(D.cash(b.text, unit)) + '</div></div>';
    });
    h += '</div></div></div>';
    UI.screen(h);
  };

  UI.finale = function (out) {
    var fill = Math.max(0.05, out.bottleFill || 0);
    var h = '<div class="center veil"><div class="sheet result"><div class="panel-kicker">Zeus is beaten</div><h1>The Bottle</h1>' +
      '<div style="display:flex;gap:2em;align-items:center;justify-content:center;flex-wrap:wrap">' + img('bottle:7:7:1:' + fill.toFixed(2) + ':' + (out.ltd ? 1 : 0), 'bottle') + img('seven:muse:1:0', 'newseven') + '</div>' +
      '<p>You saved <b>' + Math.round(fill * 100) + '%</b> of the legend from Zeus. <b>The Muse Seven</b> completes the set.</p>' +
      (out.newSeven ? '<p>\ud83c\udccf <b>' + esc(D.WORLDS[6].name) + ' deck</b> is unlocked: every world\u2019s deck is now yours.</p>' : '') +
      (out.hangoverUnlocked ? '<p>🤕 <b>Hangover ' + out.hangoverUnlocked + ': ' + esc(D.HANGOVERS[out.hangoverUnlocked].name) + '</b> unlocked. <span class="sub">' + esc(D.HANGOVERS[out.hangoverUnlocked].text) + ' Pick it when you start a new journey.</span></p>' : '') +
      '<p class="sub">' + esc(D.WORLDS[6].wish) + '</p><h2>Your final wish</h2><div class="boons">';
    D.STORY.finalWishes.forEach(function (w) { h += '<div class="boon" data-act="final-wish" data-id="' + w.id + '"><div class="nm" style="font-size:1.2em">' + w.title + '</div></div>'; });
    h += '</div></div></div>';
    UI.screen(h);
  };
  UI.ending = function (w, run) {
    var s = run.stats;
    var h = '<div class="center veil"><div class="sheet narrow result"><h1>' + w.title + '</h1><p style="font-size:1.15em">' + esc(w.text) + '</p>' +
      '<h2>The journey</h2><p>' + s.bars + ' bars beaten · ' + s.wins + ' of ' + s.hands + ' hands won · ' + s.drinks + ' drinks · passed out ' + s.passouts + ' time' + (s.passouts === 1 ? '' : 's') + '</p>' +
      '<p>Biggest hand: <b>' + s.best + '</b> chips' + (s.bestHand >= 0 ? ' · best hand: <b>' + D.HANDS[s.bestHand].name + '</b>' : '') + '</p>' +
      '<p class="sub">Thank you for playing My Lucky Card.</p>' +
      '<div class="rowbtns" style="justify-content:center"><button class="btn big" data-act="end-' + w.then + '">' + (w.then === 'endless' ? 'Into the endless night' : 'Back to the menu') + '</button></div></div></div>';
    UI.screen(h);
  };

  UI.shelf = function (profile, backAct) {
    var ltdN = Object.keys(profile.bottles || {}).filter(function (k) { return profile.bottles[k] && profile.bottles[k].ltd; }).length;
    var h = '<div class="center veil"><div class="sheet"><div class="statline" style="justify-content:space-between"><div><div class="panel-kicker">' + countBottles(profile) + ' of 49 bottles · ' + ltdN + ' limited editions</div><h1>The bottle shelf</h1></div>' +
      '<button class="btn ghost" data-act="' + backAct + '">Back</button></div>' + (M.Room ? '' : '<h2>The Sevens of Hearts</h2>') + '<div class="sevensrow">';
    if (!M.Room) D.SEVEN_ORDER.forEach(function (id) {
      var s = (profile.sevens && profile.sevens[id]) || { owned: false, xp: 0 }, d = D.SEVENS[id], lv = E.sevenLevel(s.xp || 0);
      h += '<div class="sv"' + (s.owned ? ' data-tip="<b>' + esc(d.power) + '</b><br>' + esc(d.text) + '<br><i>Played ' + (s.xp || 0) + ' times</i>"' : '') + '>' + img('seven:' + id + ':' + lv + ':' + (s.owned ? 0 : 1)) +
        (s.owned ? '<b>' + esc(d.name.replace('The ', '').replace(' Seven', '')) + '</b>Level ' + lv : 'World ' + d.world + ' boss') + '</div>';
    });
    h += '</div>';
    D.WORLDS.forEach(function (w) {
      var got = 0;
      w.bars.forEach(function (b, k) { if (bottleOf(profile, w.id, k + 1)) got++; });
      h += '<div class="shelfworld"><div class="hd"><h2>' + w.id + ' · ' + esc(w.name) + '</h2><span class="sub">' + got + '/7</span></div><div class="shelfrow">';
      w.bars.forEach(function (b, k) {
        var bt = bottleOf(profile, w.id, k + 1);
        h += '<div class="b' + (bt ? ' got' : '') + (bt && bt.ltd ? ' ltd' : '') + '"' + (bt ? ' data-tip="<b>' + esc(b.bottle) + '</b><br>' + Math.round(bt.fill * 100) + '% full' + (bt.ltd ? ' · limited edition' : '') + '"' : '') + '>' + img(bottleKey(profile, w.id, k + 1)) +
          '<div class="nm">' + (bt ? esc(b.bottle) + '<br><span class="pct">' + Math.round(bt.fill * 100) + '%</span>' : '? ? ?') + '</div></div>';
      });
      h += '</div></div>';
    });
    h += '</div></div>';
    UI.screen(h);
  };

  /* The portal in the room: the Earth, and the ages along a line below it. Every world you have reached is a step away. */
  UI.portal = function (profile) {
    var reach = E.portalReach(profile), run = profile.run && !profile.run.over ? profile.run : null, G = M.Globe, at = run ? Math.min(7, run.world) : 1;
    var h = '<div class="center veil"><div class="sheet timegate"><div class="statline" style="justify-content:space-between"><div><div class="panel-kicker">' + reach + ' of 7 worlds open</div><h1>The time portal</h1></div><button class="btn ghost" data-act="back">Back</button></div>' +
      '<div class="orbit"><div class="earth"><canvas id="globe" role="img" aria-label="The Earth"></canvas></div><div id="age" aria-live="polite"></div></div><div class="ages">';
    G.ORDER.forEach(function (n) {
      var w = D.WORLDS[n - 1], open = n <= reach, tip = open ? '<b>' + esc(w.name) + '</b>' : 'Beat the boss of world ' + (n - 1);
      h += '<button class="age" data-w="' + n + '" style="--era:' + G.AGES[n].c + '" ' + (open ? 'data-act="portal-pick"' : 'disabled') + ' data-tip="' + tip + '"><b>' + (open ? G.AGES[n].when : '? ? ?') + '</b>' + img('medal:' + n + ':' + (open ? 0 : 1)) + '<small>' + (open ? esc(w.name) : 'Beat boss ' + (n - 1)) + '</small></button>';
    });
    UI.screen(h + '</div></div></div>');
    G.show($('globe'), at); UI.age(profile, at);
  };
  /* What the portal says about the age it is over. */
  UI.age = function (profile, n) {
    var w = D.WORLDS[n - 1], g = M.Globe.AGES[n], run = profile.run && !profile.run.over ? profile.run : null, got = w.bars.filter(function (b, k) { return bottleOf(profile, n, k + 1); }).length;
    document.querySelector('.timegate').style.setProperty('--era', g.c);
    document.querySelectorAll('.age').forEach(function (b) { b.classList.toggle('on', +b.dataset.w === n); b.setAttribute('aria-pressed', String(+b.dataset.w === n)); });
    $('age').innerHTML = '<div class="panel-kicker">' + g.when + ' \u00b7 ' + esc(g.where) + '</div><h2>' + esc(w.name) + '</h2><p>' + (run && run.world === n ? 'You are here \u00b7 ' : '') + got + '/7 bottles</p><button class="btn big" data-act="portal-go" data-w="' + n + '">Step through</button>';
  };

  /* The locked door to the endless night: what to pour, and how full each bottle must be. */
  UI.cocktail = function (profile) {
    var c = E.cocktail(profile), need = Math.round(D.COCKTAIL.need * 100);
    var h = '<div class="center veil"><div class="sheet"><div class="statline" style="justify-content:space-between"><div><div class="panel-kicker">The door to the endless night is locked</div><h1>' + esc(D.COCKTAIL.name) + '</h1></div><button class="btn ghost" data-act="back">Back</button></div>' +
      '<p>It opens for one cocktail: a bottle from every world, each sealed at least <b>' + need + '%</b> full. Beat a bar in fewer hands to seal a fuller bottle, and replay it to try again. You keep the bottles.</p><div class="recipe">';
    c.items.forEach(function (i) {
      h += '<div class="pour' + (i.ok ? ' ok' : '') + '">' + img(bottleKey(profile, i.w, i.b)) + '<div><b>' + esc(i.name) + '</b><small>' + esc(D.WORLDS[i.w - 1].name) + ' · bar ' + i.b + '</small>' +
        '<span class="fill" style="--need:' + need + '%"><span style="width:' + Math.round(i.fill * 100) + '%"></span></span><small>' + (i.ok ? 'Ready · ' + Math.round(i.fill * 100) + '%' : (i.fill ? Math.round(i.fill * 100) + '% of the ' + need + '% it needs' : profile.held && profile.held[i.key] ? 'Won, not paid for yet' : 'Not on your shelf yet')) + '</small></div></div>';
    });
    UI.screen(h + '</div><div class="rowbtns" style="justify-content:center;margin-top:1em"><button class="btn big" data-act="mix"' + (c.ready ? '' : ' disabled') + '>' + (c.ready ? 'Mix it' : c.n + ' of 7 bottles ready') + '</button></div></div></div>');
  };

  /* The ladies' portraits, each with what she can do. */
  UI.ladies = function (profile, backAct) {
    var h = '<div class="center veil"><div class="sheet"><div class="statline" style="justify-content:space-between"><div><div class="panel-kicker">' + countSevens(profile) + ' of 7 won</div><h1>The Sevens of Hearts</h1></div><button class="btn ghost" data-act="' + backAct + '">Back</button></div><div class="ladies">';
    D.SEVEN_ORDER.forEach(function (id) {
      var s = (profile.sevens && profile.sevens[id]) || {}, d = D.SEVENS[id];
      h += '<div class="lady' + (s.owned ? ' got' : '') + '">' + img('seven:' + id + ':1:' + (s.owned ? 0 : 1)) + '<div>' + (s.owned ? '<b>' + esc(d.name) + '</b><span class="lv">Level ' + E.sevenLevel(s.xp || 0) + ' · played ' + (s.xp || 0) + ' times</span><p><b>' + esc(d.power) + '.</b> ' + esc(d.text) + '</p>' :
        '<b>? ? ?</b><p>Beat ' + esc(D.WORLDS[d.world - 1].bars[6].dealer) + ', the boss of ' + esc(D.WORLDS[d.world - 1].name) + ', to win this portrait and its power.</p>') + '</div></div>';
    });
    UI.screen(h + '</div></div></div>');
  };

  /* Try on, buy and wear. `cash` = what the journey can spend, or a text saying why nothing can be bought now. */
  UI.player = function (profile, slot, cash, backAct) {
    var Wd = M.Wardrobe, on = Wd.look(profile), run = profile.run && !profile.run.over ? profile.run : null, h = '<div class="closet"><div class="sheet"><div class="statline" style="justify-content:space-between"><div><div class="panel-kicker">' + esc(D.HERO.name) + '</div><h1>Your clothes</h1></div><button class="btn" data-act="' + backAct + '">Done</button></div>' +
      '<p class="sub">' + (typeof cash === 'number' ? 'You have <b class="cost">' + money(cash) + '</b> to spend' + (profile.stash ? ', stash included. ' : '. ') : esc(cash) + ' ') + 'These are for looks: they never change the rules.</p><div class="slots">';
    Wd.SLOTS.forEach(function (s) { h += '<button class="btn small' + (s[0] === slot ? '' : ' ghost') + '" data-act="player" data-slot="' + s[0] + '" aria-pressed="' + (s[0] === slot) + '">' + s[1] + '</button>'; });
    h += '</div><div class="wears">';
    Object.keys(Wd.ITEMS[slot]).forEach(function (id) {
      var it = Wd.ITEMS[slot][id], has = Wd.has(profile, slot, id), worn = on[slot] === id, can = has ? !worn : !!it.cost && typeof cash === 'number' && cash >= it.cost;
      h += '<button class="wear' + (worn ? ' on' : '') + (has ? '' : ' no') + '" data-act="' + (has ? 'wear' : 'buy-wear') + '" data-slot="' + slot + '" data-id="' + id + '"' + (can ? '' : ' disabled') + '>' + (id === 'none' && slot === 'hat' ? '<span class="nopic">–</span>' : img('wear:' + slot + ':' + id)) +
        '<b>' + esc(it.name) + '</b><small>' + (worn ? 'Wearing' : has ? 'Put on' : it.world ? 'Beat ' + esc(D.WORLDS[it.world - 1].bars[6].dealer) : 'Buy ' + money(it.cost)) + '</small></button>';
    });
    h += '</div>';
    if (run) h += '<h2>Worn for this journey, with powers</h2><div class="pockets">' + (run.trinkets.map(function (t) { var d = D.TRINKETS[t.id]; return '<div class="own" data-tip="<b>' + esc(d.name) + '</b><br>' + said(d.text, run) + '"><span class="emoji">' + powerIco(t.id) + '</span>' + esc(d.name) + '</div>'; }).join('') || '<span class="sub">Nothing yet. They are sold between bars.</span>') + '</div>';
    UI.screen(h + '</div></div>');
  };

  /* The safe in the room. One slider shares your money between the pocket and the stash. */
  UI.stash = function (profile, run, limit, free) {
    var all = (profile.stash || 0) + (run ? run.cash : 0);
    UI.screen('<div class="center veil"><div class="sheet narrow stash"><h1>The stash</h1><p class="sub">Nobody finds it here: not a thief, not a dealer, not a hangover. It stays when a journey ends, and it pays for clothes.</p>' +
      (run ? '<div class="split"><div><div class="panel-kicker">In the stash</div><b id="stash-in"></b></div><div><div class="panel-kicker">In your pocket</div><b id="stash-out"></b></div></div>' +
        '<input type="range" id="stash-range" aria-label="Money in your pocket" min="' + (run.cash - free) + '" max="' + Math.min(all, Math.max(limit, run.cash)) + '" value="' + run.cash + '"' + (all ? '' : ' disabled') + '><p class="sub">' + (free < run.cash ? (run.debt ? 'You owe the barkeeper ' + money(run.debt) + '. What you owe stays in your pocket. ' : 'Win a bar first, then you can put money away. ') : 'Slide left to put money away. ') + 'One pocket holds ' + money(limit) + ' here, so that is all you can take out at once.</p>' :
        '<p class="big cost">' + money(profile.stash || 0) + '</p><p>You are not on a journey. Start one to put money away or to take some with you.</p>') +
      '<div class="rowbtns" style="justify-content:center"><button class="btn big" data-act="back">Close it</button></div></div></div>');
    if (run) UI.stashSplit(profile.stash || 0, run.cash);
  };
  UI.stashSplit = function (stash, cash) {
    var r = $('stash-range'); $('stash-in').textContent = money(stash); $('stash-out').textContent = money(cash);
    r.value = cash; r.style.setProperty('--p', (+r.max ? cash / r.max * 100 : 0) + '%');
  };

  UI.achievements = function (profile, backAct) {
    var Ach = M.Ach, n = Ach.count(profile), need = D.BIG_BET.unlockAt, groups = {}, order = [];
    D.ACHIEVEMENTS.forEach(function (a) { if (!groups[a.group]) { groups[a.group] = []; order.push(a.group); } groups[a.group].push(a); });
    var h = '<div class="center veil"><div class="sheet"><div class="statline" style="justify-content:space-between"><div><div class="panel-kicker">' + n + ' of ' + D.ACHIEVEMENTS.length + ' earned</div><h1>Achievements</h1></div>' +
      '<button class="btn ghost" data-act="' + backAct + '">Back</button></div>' +
      '<div class="ability' + (n >= need ? ' on' : '') + '"><span class="ico">' + ico('🎲') + '</span><div><b>The Big Bet</b> ' + (n >= need ? '<span class="ltd">UNLOCKED</span>' : '<span class="sub">unlocks at ' + need + ' achievements (' + n + '/' + need + ')</span>') +
      '<br><small>Before the flop, keep one pair and throw the other four cards away. Your proof triples, but a loss costs half your chips. Once per bar.</small></div></div>';
    order.forEach(function (g) {
      h += '<h2>' + esc(g) + '</h2><div class="achgrid">';
      groups[g].forEach(function (a) {
        var got = !!(profile.ach && profile.ach[a.id]);
        h += '<div class="ach' + (got ? ' got' : '') + '"><span class="ico">' + ico(got ? a.icon : '🔒') + '</span><span><b>' + esc(a.name) + '</b><small>' + esc(a.text) + '</small></span></div>';
      });
      h += '</div>';
    });
    h += '</div></div>';
    UI.screen(h);
  };

  UI.help = function (backAct) {
    var h = '<div class="center veil"><div class="sheet help"><div class="statline" style="justify-content:space-between"><h1>How to play</h1><button class="btn" data-act="' + backAct + '">Got it</button></div>' +
      '<div class="cols"><div><h2>One hand</h2><ol>' +
      '<li><b>Order</b> a drink from the menu if you dare, then deal.</li>' +
      '<li>You get <b>6 cards in 3 pairs</b>. Click two cards to swap them until you like your pairs.</li>' +
      '<li><b>Flop</b> (3 cards on the table): throw one pair away.</li>' +
      '<li><b>Turn</b> (4th card): throw a second pair away.</li>' +
      '<li><b>River</b> (5th card): your last pair plus the table plays the dealer’s hand' + (S.setStake ? ': click your green cards' : '') + '. Best five-card poker hand wins.</li></ol>' +
      '<h2>Scoring</h2><p>Win and you score <b>Pot × Proof</b>.</p><ul>' +
      '<li><b>Pot</b> = your hand type + your two cards + your <b>muck</b> (every card you threw away adds its value, so painful discards pay).</li>' +
      '<li><b>Proof</b> starts at 1. Drinks multiply it; clothes with powers add to it.</li>' +
      '<li>Your score is paid in chips. Get the price of the bottle on the table before you run out of hands.</li></ul>' +
      '<h2>Money</h2><ul><li><b>' + money(1) + ' is one chip.</b> Every world has its own coins, but a coin is always worth one chip and your money is changed for free.</li><li>Sit down and <b>buy chips</b> from your pocket, up to the table’s maximum. The rest of your pocket pays for drinks.</li><li>The <b>price of the bottle</b> is your goal. Reach it, buy the bottle, and every chip left over goes back into your pocket.</li><li>Lose the bar and the chips on the table are gone. Your pocket is safe, unless you <b>pass out</b>: then somebody takes half of it.</li><li>Flat broke? The barkeeper lends you enough for one table and takes it back from your next win.</li><li>The <b>stash</b> in your room is always safe, and it stays when a journey ends.</li></ul>' +
      '<h2>Betting</h2><p>Before the deal you can bet any chips you have on the table: ' + (S.setStake ? 'pull the slider above Deal and they move to the middle of the table.' : 'use the bet tab on the right.') + ' Win the hand and you gain that many more; lose and they are gone; on a push you keep them.</p>' + (S.shuffleDeck ? '<h2>The deck</h2><p>Click the deck before the deal and the dealer shuffles it for you. Twice. Don\u2019t push your luck.</p>' : '') + '<h2>Drinks</h2><p>Order a drink, then click the glass to drink it. You pay, and it counts, only once you drink. Every drink multiplies your score and takes something from your eyes: suits, ranks, whole cards. Each one also makes you drunker. Past the mark on the meter, the next drink might put you on the floor. Playing a hand sober brings the meter down.</p>' +
      '<h2>Dicky</h2><p>Your goldfish and only friend. You carry him to every world, and he sits on the table beside your hand in whatever that world gives him to swim in. He calls himself your financial advisor, so he sits by your chips. He cheers your wins, worries when you drink too much, and has something to say about every loss.</p></div>' +
      '<div><h2>Hand values (level 1)</h2><div class="ranks">';
    for (var c = 9; c >= 0; c--) h += '<span>' + D.HANDS[c].name + '</span><span>' + D.HANDS[c].base + '</span>';
    h += '</div><h2>The road</h2><ul><li>7 worlds, 7 bars each. Bottles cost ' + money(D.barTarget(1, 1)) + ' in the first saloon and ' + money(D.barTarget(7, 7)) + ' at the last table. Each world’s boss also hands you a <b>purse</b> for the road.</li>' +
      '<li>Each world has its own <b>pressure</b> that punishes slow, safe play, and each dealer has a trick.</li>' +
      '<li>Beat a world’s boss to win its <b>Seven of Hearts</b> (a power you play from the right edge) and make a <b>wish</b>.</li>' +
      '<li>Lose a bar and you can try it again at once. Your discards lie <b>face-down</b>: remember what you threw away.</li>' +
      '<li>The door to the <b>endless night</b> opens for one cocktail: a bottle from every world, each sealed at least ' + Math.round(D.COCKTAIL.need * 100) + '% full. Click the door to read the recipe.</li>' +
      '<li>At the river you may go <b>All in</b> once per bar: double proof, but a loss costs half your chips.</li>' +
      '<li>From world 2 on, a <b>clock</b> gives you 10 seconds to pair your cards.</li>' +
      '<li>Earn ' + D.BIG_BET.unlockAt + ' <b>achievements</b> to unlock <b>The Big Bet</b>: one pair, four cards mucked before the flop, triple proof.</li>' +
      '<li>Every bottle is poured as full as your clear was good. Clear a bar in one hand for a <b>limited edition</b>. You can replay any beaten bar from the map.</li></ul>' +
      '<h2>Keys</h2><p><b>Space</b> or <b>Enter</b>: the main button · <b>1 2 3</b>: pick a pair · <b>Esc</b>: cancel / menu</p></div></div></div></div>';
    UI.screen(h);
  };

  UI.pause = function (profile) {
    UI.modal('<div class="sheet narrow" style="text-align:center"><h1>Paused</h1><nav class="menuicons">' + menuIcons(profile) + '</nav><div style="display:flex;flex-direction:column;gap:0.6em;align-items:center;margin-top:1em">' +
      '<button class="btn big" data-act="resume">Back to the table</button>' +
      '<button class="btn ghost" data-act="help">How to play</button>' +
      '<button class="btn ghost" data-act="sound">Sound: ' + (profile.settings.sound ? 'on' : 'off') + '</button>' +
      '<button class="btn ghost" data-act="quit">Leave the bar</button>' +
      '<p class="sub" style="max-width:26em">Leaving takes you back to the menu. This bar starts over when you return. Decks and the rest are in the main menu, under Settings.</p></div></div>');
  };

  /* ---------------- the deck editor: one customizable deck per world ---------------- */
  var DECK_COLOR_LABELS = [['red', 'Hearts and diamonds'], ['black', 'Spades and clubs'], ['paper', 'Card paper'], ['back', 'Card back'], ['back2', 'Back trim']];
  var DECK_RANK_LABELS = [['J', 'Jack'], ['Q', 'Queen'], ['K', 'King'], ['A', 'Ace']];
  var deckSuit = '';                                           // '' = all four suits, or one of them
  UI.deckSuit = function (s) { deckSuit = /^[0-3]$/.test(s) ? s : ''; };
  UI.decks = function (profile, w) {
    var dk = A.deckFor(w), pics = A.deckPictures(w), open = A.deckUnlocked(w), i;
    var h = '<div class="center veil"><div class="sheet deckedit"><div class="panel-kicker">Card decks</div><h1>' + esc(D.WORLDS[w - 1].name) + ' deck</h1><div class="wtabs">';
    for (i = 1; i <= 7; i++) h += '<button class="wtab' + (i === w ? ' on' : '') + (A.deckUnlocked(i) ? '' : ' locked') + '" data-act="deck-world" data-w="' + i + '" aria-label="' + esc(D.WORLDS[i - 1].name) + (A.deckUnlocked(i) ? '' : ' (locked)') + '" data-tip="<b>' + esc(D.WORLDS[i - 1].name) + '</b>' + (A.deckUnlocked(i) ? '' : '<br>Complete this world to unlock its deck') + '">' + img('medal:' + i + ':0') + '<span>' + esc(D.WORLDS[i - 1].name) + '</span></button>';
    h += '</div><form id="deck-form" onsubmit="return false">' + (open ? '<div class="suits" role="group" aria-label="Which suit to change">' + [['', 'All suits'], ['0', 'Spades'], ['1', 'Hearts'], ['2', 'Diamonds'], ['3', 'Clubs']].map(function (s) {
      return '<button type="button" class="btn ghost small" data-act="deck-suit" data-s="' + s[0] + '" aria-pressed="' + (deckSuit === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div>' : '') + '<div class="skins">';
    function card(k) { var c = (M.Pixel || A).cardCanvas(k, w); return '<img src="' + c.toDataURL() + '"' + (c.width > 100 ? ' class="fine"' : '') + ' alt="" draggable="false">'; }
    /* One picture you can turn over with the arrows, or replace with your own. */
    function skin(field, title, pic, cur, mixed) {
      var ids = pics.filter(function (p) { return p.id !== 'custom' || dk.imgs[field]; }), n = 0;
      ids.forEach(function (p, k) { if (p.id === cur) n = k; });
      function turn(d, label, t) { return '<button type="button" class="btn ghost small" data-act="deck-set" data-field="' + field + '" data-value="' + ids[(n + d + ids.length) % ids.length].id + '" data-key="' + field + d + '" aria-label="' + label + ' picture for ' + title + '">' + t + '</button>'; }
      return '<div class="skin">' + pic + '<b>' + title + '</b>' + (open ? '<div class="turn">' + turn(-1, 'Previous', '&lt;') + '<span>' + (mixed ? 'Mixed' : esc(field === 'T' && cur === 'classic' ? 'Golden 7' : ids[n].name.replace('\u2026', ''))) + '<small>' + (n + 1) + '/' + ids.length + '</small></span>' + turn(1, 'Next', '&gt;') + '</div>' +
        '<button type="button" class="btn ghost small" data-act="deck-upload" data-rank="' + field + '">Your own</button>' : '') + '</div>';
    }
    [14, 13, 12, 11].forEach(function (r, k) {
      var L = DECK_RANK_LABELS[3 - k], own = dk[L[0] + deckSuit], mixed = !deckSuit && [0, 1, 2, 3].some(function (s) { return dk[L[0] + s] && dk[L[0] + s] !== dk[L[0]]; });
      h += skin(L[0] + deckSuit, L[1], card('F:' + r + ':' + (deckSuit || k)), own || dk[L[0]], mixed);
    });
    if (S.tableCentre) h += skin('T', esc(D.WORLDS[w - 1].bars[6].dealer) + '\u2019s table', '<img class="centre" src="' + S.tableCentre(w).toDataURL() + '" alt="" draggable="false">', dk.T);
    h += '<div class="skin">' + card('B') + '<b>Card back</b></div></div><div class="pips" aria-hidden="true">';
    for (i = 10; i >= 2; i--) h += card('F:' + i + ':' + (deckSuit || i % 4));
    h += '</div>';
    if (!open) {
      UI.screen(h + '<p class="deck-locked">\ud83d\udd12 <b>Locked.</b> Beat ' + esc(D.WORLDS[w - 1].bars[6].dealer) + ' to complete ' + esc(D.WORLDS[w - 1].name) +
        (M.Pixel ? '. Then you can change this deck\u2019s colours and pictures, and what is painted in the middle of the boss\u2019s table, or use your own.</p>' : ' and unlock its own deck: its characters on the Jack, Queen, King and Ace, its colours and its lettering. Until then this world plays with the classic deck.</p>') +
        '<div class="rowbtns"><button type="button" class="btn" data-act="back">Done</button></div></form></div></div></div>');
      return;
    }
    h += '<div class="inks">';
    if (!M.Pixel) h += '<label class="drow"><span>Font</span><select data-field="font">' + A.DECK_FONTS.map(function (f) {
      return '<option value="' + f.id + '"' + (f.id === dk.font ? ' selected' : '') + ' style="font-family:' + esc(f.stack) + '">' + esc(f.name) + '</option>';
    }).join('') + '</select></label>';
    DECK_COLOR_LABELS.forEach(function (c) { h += '<label class="drow"><input type="color" data-field="' + c[0] + '" value="' + dk[c[0]] + '"><span>' + c[1] + '</span></label>'; });
    h += '</div><input type="file" id="deck-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>' +
      '<div class="rowbtns"><button type="button" class="btn ghost" data-act="deck-reset">Reset to the world\u2019s deck</button><button type="button" class="btn" data-act="back">Done</button></div></form></div></div></div>';
    var held = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.key;
    UI.screen(h);
    var form = $('deck-form'), file = $('deck-file');
    if (held && (held = form.querySelector('[data-key="' + held + '"]'))) held.focus();   // the arrows keep the keyboard's place
    form.addEventListener('change', function (ev) {
      var f = ev.target.dataset && ev.target.dataset.field;
      if (!f) return;
      onAct('deck-set', { field: f, value: ev.target.value });
    });
    file.addEventListener('change', function () {
      var rank = file.dataset.rank, f = file.files && file.files[0];
      if (!f || !rank) return;
      if (!/^image\//.test(f.type) || f.size > 20e6) { UI.toast('That file is not a picture I can use.', 'bad'); return; }
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        // shrink to card size so the save stays small: cover-fit into 240x360 JPEG
        var c = A.canvas(240, 360), ctx = c.getContext('2d'), sc = Math.max(240 / im.naturalWidth, 360 / im.naturalHeight);
        ctx.drawImage(im, (240 - im.naturalWidth * sc) / 2, (360 - im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc);
        URL.revokeObjectURL(url);
        onAct('deck-img', { rank: rank, url: c.toDataURL('image/jpeg', 0.82) });
      };
      im.onerror = function () { URL.revokeObjectURL(url); UI.toast('That picture could not be opened.', 'bad'); };
      im.src = url;
    });
    form.querySelectorAll('[data-act="deck-upload"]').forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.stopPropagation(); file.dataset.rank = b.dataset.rank; file.value = ''; file.click(); });
    });
  };

  /* ---------------- the mouse cursor editor: one cursor per world ---------------- */
  UI.cursors = function (profile, w) {
    var C = M.Cursors, cf = C.config(profile.cursors, w), i, world = D.WORLDS[w - 1];
    function pic(c) { return C.canvas(c, 3).toDataURL(); }
    var h = '<div class="center veil"><div class="sheet deckedit"><div class="panel-kicker">Mouse cursors</div><h1>' + esc(world.name) + '</h1><div class="wtabs">';
    for (i = 1; i <= 7; i++) h += '<button class="wtab' + (i === w ? ' on' : '') + '" data-act="cursor-world" data-w="' + i + '">' + img('medal:' + i + ':0') + '<span>' + esc(D.WORLDS[i - 1].name) + '</span></button>';
    h += '</div><div class="deckrow"><div class="curprev">' + (C.SHAPES[cf.shape].art ? '<img src="' + pic(cf) + '" alt="">' : '') + '<span>' + esc(C.SHAPES[cf.shape].name) + '</span></div><form class="deckform" id="cursor-form" onsubmit="return false"><fieldset><legend>Shape</legend><div class="curshapes">';
    Object.keys(C.SHAPES).forEach(function (id) {
      h += '<button type="button" class="curshape' + (id === cf.shape ? ' on' : '') + '" aria-pressed="' + (id === cf.shape) + '" data-act="cursor-set" data-field="shape" data-value="' + id + '">' +
        (C.SHAPES[id].art ? '<img src="' + pic({ shape: id, color: cf.color }) + '" alt="">' : '<span class="none">\u2197</span>') + esc(C.SHAPES[id].name) + '</button>';
    });
    h += '</div></fieldset><label class="drow"><span>Colour</span><input type="color" data-field="color" value="' + cf.color + '"></label>' +
      '<label class="drow"><span>Size</span><select data-field="size">' + Object.keys(C.SIZES).map(function (s) { return '<option value="' + s + '"' + (s === cf.size ? ' selected' : '') + '>' + (s === 'large' ? 'Large' : 'Normal') + '</option>'; }).join('') + '</select></label>' +
      '<div class="rowbtns"><button type="button" class="btn ghost" data-act="cursor-reset">Reset to the world\u2019s cursor</button><button type="button" class="btn" data-act="back">Done</button></div></form></div></div></div>';
    UI.screen(h);
    $('cursor-form').addEventListener('change', function (ev) { var f = ev.target.dataset.field; if (f) onAct('cursor-set', { field: f, value: ev.target.value }); });
  };

  UI.rankPicker = function (title) {
    var h = '<div class="sheet narrow" style="text-align:center"><h1>' + esc(title) + '</h1><p class="sub">Name the rank you want.</p><div class="rankgrid">';
    for (var r = 14; r >= 2; r--) h += '<button class="btn" data-act="rank" data-r="' + r + '">' + P.RANK_CHARS[r] + '</button>';
    h += '</div><div class="rowbtns" style="justify-content:center"><button class="btn ghost" data-act="cancel-target">Cancel</button></div></div>';
    UI.modal(h);
  };
})(window);
