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
  function money(n) { return '$' + n; }

  /* Art as <img> tags (cached data URLs). */
  UI.url = function (key) {
    if (urlCache[key]) return urlCache[key];
    var p = key.split(':'), c;
    if (p[0] === 'drink') c = A.drinkCanvas(D.DRINKS[p[1]].icon, 2);
    else if (p[0] === 'bottle') c = A.bottleCanvas(+p[1], +p[2], p[3] === '1', p[4] === undefined ? undefined : +p[4], p[5] === '1');
    else if (p[0] === 'player') c = A.playerCanvas(+p[1]);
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
  UI.showHud = function (on) { $('hud').classList.toggle('hidden', !on); };

  UI.setBar = function (info, borrow) {
    $('where-world').textContent = info.mode === 'endless'
      ? 'Endless night · bar ' + info.endlessN
      : 'World ' + info.worldId + ' · ' + info.world.name + ' · bar ' + info.barNo + ' of 7';
    $('where-bar').textContent = info.name;
    var h = '<div class="panel-kicker">Dealer' + (info.boss ? '<span class="boss-tag">Boss</span>' : '') + '</div>' +
      '<div class="panel-title">' + esc(info.dealer) + '</div>' +
      '<div class="panel-text"><b>' + esc(info.gimName) + '.</b> ' + esc(info.gimText) + '</div>';
    if (borrow) h += '<div class="borrow">This hand he borrows <b>' + esc(D.GIMMICKS[borrow].name) + '</b>: ' + esc(D.GIMMICKS[borrow].text) + '</div>';
    $('dealer-panel').innerHTML = h;
    $('pressure-panel').innerHTML = '<div class="panel-kicker">The pressure</div><div class="panel-title">' + esc(info.pressure.name) + '</div><div class="panel-text">' + esc(info.pressure.text) + '</div>';
  };

  function drunkWord(d, limit) {
    if (d <= 0) return 'Sober';
    if (d <= limit * 0.34) return 'Buzzed';
    if (d <= limit * 0.67) return 'Tipsy';
    if (d <= limit) return 'Drunk';
    return 'Hammered';
  }
  UI.hud = function (h, opts) {
    opts = opts || {};
    $('target').textContent = h.target;
    if (opts.instant || h.chips < shownChips) { shownChips = h.chips; $('chips').textContent = h.chips; }
    else if (h.chips !== shownChips) UI.countChips(h.chips);
    $('goal-fill').style.width = Math.min(100, 100 * h.chips / h.target) + '%';
    var pips = '<span class="lbl display">Hands</span>';
    for (var i = 0; i < h.handsTotal; i++) pips += '<span class="pip' + (i < h.handsLeft ? '' : ' used') + '"></span>';
    $('hands').innerHTML = pips;
    var cash = $('cash');
    if (cash.textContent !== money(h.cash)) { cash.textContent = money(h.cash); cash.classList.remove('bump'); void cash.offsetWidth; cash.classList.add('bump'); }
    var span = h.limit + 5;
    $('drunk-fill').style.width = Math.min(100, 100 * h.drunk / span) + '%';
    $('drunk-limit').style.left = (100 * h.limit / span) + '%';
    $('drunk-label').textContent = drunkWord(h.drunk, h.limit) + ' ' + h.drunk + '/' + h.limit;
    var lv = drunkLevel(h.drunk, h.limit), dk = $('player-face');
    if (dk.dataset.lv !== String(lv)) { dk.dataset.lv = lv; dk.src = UI.url('player:' + lv); dk.classList.remove('bump'); void dk.offsetWidth; dk.classList.add('bump'); }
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
      if (!t) { h += '<div class="pocket empty"></div>'; continue; }
      var d = D.TRINKETS[t.id], extra = '';
      if (t.id === 'ledger') extra = '<br><i>Now +' + (Math.round((t.n || 0) * 10) / 100) + ' Proof</i>';
      if (t.id === 'still') extra = '<br><i>Now +' + 4 * (t.n || 0) + ' Pot</i>';
      h += '<div class="pocket" data-tip="<b>' + esc(d.name) + '</b><br>' + esc(d.text) + extra + '"><span class="emoji">' + d.icon + '</span></div>';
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

  UI.drinkMenu = function (menu, note) {
    var el = $('drink-menu');
    if (!menu) { el.classList.remove('show'); el.innerHTML = ''; return; }
    var h = '';
    menu.forEach(function (m) {
      var d = m.drink;
      h += '<div class="drink' + (m.ok ? '' : ' no') + (d.tier === 4 ? ' legend' : '') + '" data-act="drink" data-id="' + m.id + '"' + (m.ok ? '' : ' data-tip="' + esc(m.why) + '"') + '>' +
        (d.tier === 4 ? '<div class="tag">LEGENDARY</div>' : '') +
        img('drink:' + m.id) +
        '<div class="nm">' + esc(d.name) + '</div>' +
        '<div class="mult">' + (d.tier === 0 ? '&ndash;' : (d.fx && d.fx.randomMult ? '×?' : mult(m.mult))) + '</div>' +
        '<div class="fx">' + esc(d.text) + '</div>' +
        '<div class="row"><span class="price">' + (m.price === 0 ? 'FREE' : money(m.price)) + '</span>' +
        (m.risk > 0 ? '<span class="risk">' + Math.round(m.risk * 100) + '% pass-out</span>' : '<span class="dr">' + (m.gain > 0 ? '+' + m.gain : m.gain) + ' drunk</span>') + '</div></div>';
    });
    el.innerHTML = h;
    el.classList.add('show');
  };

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
    el.innerHTML = '<span class="ico">' + a.icon + '</span><span><span class="k">' + (a.special ? 'New ability' : 'Achievement unlocked') + '</span><b>' + esc(a.name) + '</b><small>' + esc(a.text) + '</small></span>';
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
  UI.frame = function () {
    if ($('hud').classList.contains('hidden')) return;
    var els = document.querySelectorAll('.pair-label');
    for (var i = 0; i < 3; i++) {
      if (!labelState || !labelState[i]) continue;
      var p = S.pairAnchor(i);
      els[i].style.left = p.x + 'px'; els[i].style.top = p.y + 'px';
    }
    var bub = $('bubble'), dr = S.dealerRect && S.dealerRect();
    if (dr && bub.classList.contains('show')) { bub.style.left = (dr.x + dr.w * 0.27) + 'px'; bub.style.top = (dr.top + dr.h * 0.16) + 'px'; }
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
    var el = $('screen');
    if (html === null || html === undefined) { el.classList.remove('show'); el.innerHTML = ''; return; }
    el.innerHTML = html;
    el.classList.add('show');
    el.scrollTop = 0;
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

  UI.title = function (profile) {
    var run = profile.run;
    var h = '<div id="title"><header class="title-head"><h1 class="logo" data-text="My Lucky Card">My Lucky Card</h1>' +
      '<div class="logo-rule" aria-hidden="true"><span></span><i>&#9829;</i><b>VII</b><i>&#9829;</i><span></span></div>' +
      '<div class="tag">A drunk gambler. Seven worlds. One bottle.</div></header><div class="menu">';
    if (run && !run.over) {
      var w = D.WORLDS[run.world - 1];
      h += '<button class="btn big" data-act="continue">Continue <small>' + esc(w.name) + ' · bar ' + run.bar + '</small></button>';
      h += '<div class="pair"><button class="btn ghost" data-act="new">New journey</button>';
    } else h += '<button class="btn big" data-act="new">Start the journey</button><div class="pair">';
    var en = profile.endless && !profile.endless.over;
    h += '<button class="btn ghost" data-act="endless">' + (en ? 'Endless night · bar ' + profile.endless.endlessN : 'Endless night') + (profile.endlessBest ? ' · best ' + profile.endlessBest : '') + '</button></div>';
    h += '<nav class="tlinks"><button data-act="shelf">Bottle shelf</button><button data-act="decks">Card decks</button><button data-act="achievements">Achievements ' + M.Ach.count(profile) + '/' + D.ACHIEVEMENTS.length + '</button><button data-act="help">How to play</button>' +
      '<button data-act="sound">Sound ' + (profile.settings.sound ? 'on' : 'off') + '</button>' +
      '<button data-act="music">Music ' + (profile.settings.music !== false ? 'on' : 'off') + '</button></nav>';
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
        '<div class="emoji">' + (k ? '🤕' + k : '💧') + '</div><div class="nm">' + (open ? esc(hg.name) : '? ? ?') + '</div>' +
        '<div class="tx">' + (open ? esc(hg.text) : 'Beat the journey on Hangover ' + (k - 1) + ' to unlock.') + '</div></div>';
    });
    h += '</div><div class="rowbtns" style="justify-content:center;margin-top:1em"><button class="btn ghost" data-act="title">Back</button></div></div></div>';
    UI.screen(h);
  };

  UI.story = function (lines, act, label) {
    var h = '<div class="center veil"><div class="story">';
    lines.forEach(function (l, i) { h += '<p style="animation-delay:' + (0.3 + i * 1.1) + 's">' + esc(l) + '</p>'; });
    h += '<p style="animation-delay:' + (0.5 + lines.length * 1.1) + 's"><button class="btn big" data-act="' + act + '">' + esc(label) + '</button></p></div></div>';
    UI.screen(h);
  };

  function statline(run) {
    var h = '<span class="cash">' + money(run.cash) + '</span><span>' + drunkWord(run.drunk, E.drunkLimit(run)) + ' ' + run.drunk + '/' + E.drunkLimit(run) + '</span><span>';
    run.trinkets.forEach(function (t) { h += '<span data-tip="<b>' + esc(D.TRINKETS[t.id].name) + '</b><br>' + esc(D.TRINKETS[t.id].text) + '" style="font-size:1.4em">' + D.TRINKETS[t.id].icon + '</span> '; });
    return h + '</span>';
  }

  var STOPS = [[8, 76], [22, 44], [36, 72], [50, 38], [64, 70], [78, 36], [91, 64]];
  function stopCard(run, info, profile) {
    var h = '<div class="nextbar"><div><div class="panel-kicker">' + (info.mode === 'endless' ? 'Next stop' : (info.firstClear ? 'Next stop' : 'Replay')) + (info.boss ? '<span class="boss-tag">Boss</span>' : '') + '</div><div class="nm">' + esc(info.name) + '</div><dl class="kv">' +
      '<dt>Dealer</dt><dd>' + esc(info.dealer) + '</dd>' +
      '<dt>The trick</dt><dd><b>' + esc(info.gimName) + '.</b> <small>' + esc(info.gimText) + '</small></dd>' +
      '<dt>Pressure</dt><dd><b>' + esc(info.pressure.name) + '.</b> <small>' + esc(info.pressure.text) + '</small></dd>' +
      (run.hangover ? '<dt>Hangover ' + run.hangover + '</dt><dd><b>' + esc(D.HANGOVERS[run.hangover].name) + '.</b> <small>' + D.HANGOVERS.slice(1, run.hangover + 1).map(function (x) { return esc(x.text); }).join(' ') + '</small></dd>' : '') +
      (info.seconds ? '<dt>The clock</dt><dd>' + info.seconds + ' seconds to pair your cards each hand.</dd>' : '') +
      '<dt>On the menu</dt><dd>' + info.drinks.map(function (id) { var d = D.DRINKS[id]; return esc(d.name) + ' <small>' + (d.fx && d.fx.randomMult ? '×?' : mult(d.mult)) + '</small>'; }).join(' · ') + '</dd>';
    if (info.mode !== 'endless') {
      var bt = bottleOf(profile, info.worldId, info.barNo);
      h += '<dt>Your bottle</dt><dd>' + (bt ? fillBar(bt.fill) + (bt.ltd ? ' <span class="ltd">LIMITED</span>' : '') + (bt.fill < 1 ? ' <small>replay to pour a fuller one</small>' : '') : '<small>not yet won. Clear it fast to fill it to the brim; clear it in one hand for a limited edition.</small>') + '</dd>';
    }
    h += '</dl></div><div class="nums"><div class="panel-kicker">Win</div><div class="t">' + info.target + '</div><div>chips in ' + info.hands + ' hands</div><div style="margin-top:0.7em;color:#b9f0a0">Pays ' + money(info.reward) + (info.firstClear === false ? ' <small>(replay)</small>' : '') + '</div></div></div>';
    return h;
  }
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
      h += '</div><div class="mapboard" style="background-image:url(' + UI.url('backdrop:' + w.key) + ')"><div class="maptitle"><div class="panel-kicker">World ' + w.id + ' of 7 · ' + esc(w.sub) + '</div><h1>' + esc(w.name) + '</h1></div>';
      var d = 'M ' + STOPS[0][0] + ' ' + STOPS[0][1];
      for (i = 1; i < 7; i++) { var a = STOPS[i - 1], b = STOPS[i], mx = (a[0] + b[0]) / 2; d += ' C ' + mx + ' ' + a[1] + ', ' + mx + ' ' + b[1] + ', ' + b[0] + ' ' + b[1]; }
      h += '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="road" d="' + d + '"/><path class="road dash" d="' + d + '"/></svg>';
      var lv = drunkLevel(run.drunk, E.drunkLimit(run));
      w.bars.forEach(function (bar, k) {
        var b = k + 1, done = E.cleared(run, w.id, b), front = w.id === run.reachW && b === run.reachB, here = run.world === w.id && run.bar === b;
        var boss = !!D.GIMMICKS[bar.gim].boss, playable = done || front;
        var cls = 'stop2' + (done ? ' done' : '') + (front ? ' front' : '') + (here ? ' here' : '') + (boss ? ' boss' : '') + (playable ? '' : ' locked');
        h += '<button class="' + cls + '" style="left:' + STOPS[k][0] + '%;top:' + STOPS[k][1] + '%"' + (playable ? ' data-act="map-stop" data-b="' + b + '"' : ' disabled') +
          ' data-tip="<b>' + esc(bar.name) + '</b><br>' + esc(bar.dealer) + (playable ? '' : '<br><i>Not yet</i>') + '">' +
          (front ? '<img class="token" src="' + UI.url('player:' + lv) + '" alt="">' : '') +
          '<span class="medal">' + (playable ? w.icons[k] : '🔒') + '<span class="no">' + b + '</span></span>' +
          '<span class="lbl">' + esc(bar.name) + '</span>' +
          (done ? '<img class="mini" src="' + UI.url(bottleKey(profile, w.id, b)) + '" alt="">' : '') + '</button>';
      });
      h += '</div>' + stopCard(run, info, profile);
    }
    h += '<div class="rowbtns"><div class="statline grow">' + statline(run) + '</div>' +
      '<button class="btn ghost small" data-act="shelf">Shelf</button><button class="btn ghost small" data-act="decks">Decks</button><button class="btn ghost small" data-act="achievements">Achievements</button><button class="btn ghost small" data-act="help">Rules</button><button class="btn ghost small" data-act="title">Menu</button>' +
      '<button class="btn big" data-act="enter">' + (info.firstClear === false ? 'Play it again' : 'Walk in') + '</button></div></div></div>';
    UI.screen(h);
  };

  UI.shop = function (run, name) {
    var sh = run.shop, h = '<div class="center veil"><div class="sheet">';
    h += '<div class="statline" style="justify-content:space-between"><div><div class="panel-kicker">Between bars</div><h1>' + esc(name) + '</h1></div><div class="cash" style="font-size:2em">' + money(run.cash) + '</div></div>';
    h += '<h2>Trinkets · pockets ' + run.trinkets.length + '/' + E.pockets(run) + '</h2><div class="shopgrid">';
    sh.trinkets.forEach(function (t, i) {
      var d = D.TRINKETS[t.id];
      h += '<div class="item' + (t.sold ? ' sold' : '') + '"><div class="top"><span class="ico">' + d.icon + '</span><span class="nm">' + esc(d.name) + '</span></div><div class="tx">' + esc(d.text) + '</div>' +
        '<div class="buy"><span class="cost">' + money(t.cost) + '</span><button class="btn small" data-act="buy-trinket" data-i="' + i + '"' + (t.sold || run.cash < t.cost ? ' disabled' : '') + '>' + (t.sold ? 'Sold' : 'Buy') + '</button></div></div>';
    });
    h += '</div><h2>A regular’s tip · level up a hand</h2><div class="shopgrid">';
    sh.tips.forEach(function (t, i) {
      var hd = D.HANDS[t.cat], lv = run.levels[t.cat];
      h += '<div class="item' + (t.sold ? ' sold' : '') + '"><div class="top"><span class="ico">💡</span><span class="nm">' + esc(hd.name) + ' <span class="lv">Lv.' + lv + ' → ' + (lv + 1) + '</span></span></div>' +
        '<div class="tx">Pays ' + (hd.base + hd.inc * (lv - 1)) + ' → <b>' + (hd.base + hd.inc * lv) + '</b> pot.</div>' +
        '<div class="buy"><span class="cost">' + money(t.cost) + '</span><button class="btn small" data-act="buy-tip" data-i="' + i + '"' + (t.sold || run.cash < t.cost ? ' disabled' : '') + '>' + (t.sold ? 'Learned' : 'Learn') + '</button></div></div>';
    });
    var cf = sh.coffee;
    h += '<div class="item' + (cf.sold ? ' sold' : '') + '"><div class="top"><span class="ico">☕</span><span class="nm">Black Coffee</span></div><div class="tx">Sober up completely. You are at ' + run.drunk + '/' + E.drunkLimit(run) + '.</div>' +
      '<div class="buy"><span class="cost">' + money(cf.cost) + '</span><button class="btn small" data-act="buy-coffee"' + (cf.sold || run.cash < cf.cost || run.drunk <= 0 ? ' disabled' : '') + '>' + (cf.sold ? 'Drunk' : 'Drink') + '</button></div></div>';
    h += '</div><h2>Your pockets</h2><div class="pockets">';
    if (!run.trinkets.length) h += '<span class="sub">Empty. Buy a trinket above.</span>';
    run.trinkets.forEach(function (t, i) {
      var d = D.TRINKETS[t.id];
      h += '<div class="own" data-tip="<b>' + esc(d.name) + '</b><br>' + esc(d.text) + '"><span class="emoji">' + d.icon + '</span>' + esc(d.name) + '<button class="btn ghost small" data-act="sell" data-i="' + i + '">Sell ' + money(E.sellValue(t)) + '</button></div>';
    });
    h += '</div><h2>Hand levels</h2><div class="levels">';
    D.HANDS.forEach(function (hd, c) { h += '<div>' + esc(hd.name) + ' <b>Lv.' + run.levels[c] + '</b> · ' + (hd.base + hd.inc * (run.levels[c] - 1)) + '</div>'; });
    h += '</div><div class="rowbtns"><button class="btn ghost" data-act="reroll"' + (run.cash < sh.reroll ? ' disabled' : '') + '>Reroll ' + money(sh.reroll) + '</button><div class="grow"></div>' +
      '<button class="btn big" data-act="leave-shop">Hit the road</button></div></div></div>';
    UI.screen(h);
  };

  function rewardLines(rw) {
    var h = '<div class="lines">';
    rw.lines.forEach(function (l) { h += '<div class="ln"><span>' + esc(l.label) + '</span><span>+' + money(l.v) + '</span></div>'; });
    return h + '<div class="ln tot"><span>Cash</span><span>+' + money(rw.total) + '</span></div></div>';
  }

  UI.win = function (out) {
    var info = out.info, h = '<div class="center veil"><div class="sheet narrow result"><div class="panel-kicker">' + esc(info.name) + '</div><h1>Bar cleared</h1>';
    if (out.bottleKey) {
      var k = out.bottleKey.split('-');
      h += img('bottle:' + k[0] + ':' + k[1] + ':1:' + out.fill.toFixed(2) + ':' + (out.ltd ? 1 : 0), 'bottle') + '<p><b>' + esc(out.bottleName) + '</b></p>' +
        '<p>Poured ' + fillBar(out.fill) + ' full' + (out.ltd ? ' · <span class="ltd">LIMITED EDITION</span>' : '') + '</p>' +
        '<p class="sub">' + (out.newBottle ? 'A new bottle for the shelf.' : (out.fill > out.bestBefore ? 'A fuller bottle than the one on your shelf!' : 'Your shelf already holds one this full.')) +
        (out.ltd ? ' Cleared in a single hand.' : ' Faster clears and bigger wins pour fuller bottles; one hand pours a limited edition.') + '</p>';
    }
    h += rewardLines(out.rewards) + '<div class="rowbtns" style="justify-content:center"><button class="btn big" data-act="after-win">Continue</button></div></div></div>';
    UI.screen(h);
  };

  UI.lose = function (out, run, prevName) {
    var info = out.info, pass = out.reason === 'passout';
    var h = '<div class="center veil"><div class="sheet narrow result"><div class="panel-kicker">' + esc(info.name) + '</div><h1>' + (pass ? 'Passed out' : 'Last call') + '</h1>' +
      '<p class="sub">' + (pass ? 'One drink too many. ' : 'Out of hands, short of the mark. The house throws you out. ') + esc(info.world.passout) + '</p>';
    if (info.mode === 'endless') h += '<p>The endless night ends at <b>bar ' + info.endlessN + '</b>.</p>';
    else h += '<p>You wake up at <b>' + esc(prevName) + '</b> with <b>' + money(run.cash) + '</b> in your pocket and a clear head. Win your way back.</p>';
    h += '<div class="rowbtns" style="justify-content:center"><button class="btn big" data-act="after-lose">' + (info.mode === 'endless' ? 'Back to the menu' : 'Get up') + '</button></div></div></div>';
    UI.screen(h);
  };

  UI.wish = function (out, boons) {
    var info = out.info, sid = out.seven, sv = D.SEVENS[sid], k = out.bottleKey.split('-');
    var h = '<div class="center veil"><div class="sheet result"><div class="panel-kicker">' + esc(info.dealer) + ' is beaten</div><h1>Your wish</h1>' +
      '<div style="display:flex;gap:2em;align-items:center;justify-content:center;flex-wrap:wrap">' + img('seven:' + sid + ':1:0', 'newseven') +
      '<div style="text-align:left;max-width:26em"><p><b>' + esc(sv.name) + '</b> ' + (out.newSeven ? 'is yours.' : 'smiles at you again.') + '</p><p><b>' + esc(sv.power) + ':</b> ' + esc(sv.text) + ' <span class="sub">Play her from the right edge of the table.</span></p>' +
      (out.newSeven ? '<p>\ud83c\udccf <b>' + esc(info.world.name) + ' deck</b> is unlocked. <span class="sub">This world\u2019s cards now carry its own faces. Change them under Card decks.</span></p>' : '') +
      '<p>' + img('bottle:' + k[0] + ':' + k[1] + ':1:' + (out.fill || 1).toFixed(2) + ':' + (out.ltd ? 1 : 0), '') .replace('<img ', '<img style="height:3.4em;vertical-align:middle" ') + ' <b>' + esc(out.bottleName) + '</b> joins the shelf.</p>' +
      rewardLines(out.rewards) + '</div></div><p class="sub" style="max-width:44em;margin:0.8em auto">' + esc(info.world.wish) + '</p><h2>Choose what the wish leaves behind</h2><div class="boons">';
    boons.forEach(function (id) {
      var b = D.BOONS[id];
      h += '<div class="boon" data-act="boon" data-id="' + id + '"><div class="emoji">' + b.icon + '</div><div class="nm">' + esc(b.name) + '</div><div class="tx">' + esc(b.text) + '</div></div>';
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
      '<button class="btn ghost" data-act="' + backAct + '">Back</button></div><h2>The Sevens of Hearts</h2><div class="sevensrow">';
    D.SEVEN_ORDER.forEach(function (id) {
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

  UI.achievements = function (profile, backAct) {
    var Ach = M.Ach, n = Ach.count(profile), need = D.BIG_BET.unlockAt, groups = {}, order = [];
    D.ACHIEVEMENTS.forEach(function (a) { if (!groups[a.group]) { groups[a.group] = []; order.push(a.group); } groups[a.group].push(a); });
    var h = '<div class="center veil"><div class="sheet"><div class="statline" style="justify-content:space-between"><div><div class="panel-kicker">' + n + ' of ' + D.ACHIEVEMENTS.length + ' earned</div><h1>Achievements</h1></div>' +
      '<button class="btn ghost" data-act="' + backAct + '">Back</button></div>' +
      '<div class="ability' + (n >= need ? ' on' : '') + '"><span class="ico">🎲</span><div><b>The Big Bet</b> ' + (n >= need ? '<span class="ltd">UNLOCKED</span>' : '<span class="sub">unlocks at ' + need + ' achievements (' + n + '/' + need + ')</span>') +
      '<br><small>Before the flop, keep one pair and throw the other four cards away. Your proof triples, but a loss costs half your chips. Once per bar.</small></div></div>';
    order.forEach(function (g) {
      h += '<h2>' + esc(g) + '</h2><div class="achgrid">';
      groups[g].forEach(function (a) {
        var got = !!(profile.ach && profile.ach[a.id]);
        h += '<div class="ach' + (got ? ' got' : '') + '"><span class="ico">' + (got ? a.icon : '🔒') + '</span><span><b>' + esc(a.name) + '</b><small>' + esc(a.text) + '</small></span></div>';
      });
      h += '</div>';
    });
    h += '</div></div>';
    UI.screen(h);
  };

  UI.help = function (backAct) {
    var h = '<div class="center veil"><div class="sheet help"><div class="statline" style="justify-content:space-between"><h1>How to play</h1><button class="btn" data-act="' + backAct + '">Got it</button></div>' +
      '<div class="cols"><div><h2>One hand</h2><ol>' +
      '<li><b>Order</b> a drink if you dare, then deal.</li>' +
      '<li>You get <b>6 cards in 3 pairs</b>. Click two cards to swap them until you like your pairs.</li>' +
      '<li><b>Flop</b> (3 cards on the table): throw one pair away.</li>' +
      '<li><b>Turn</b> (4th card): throw a second pair away.</li>' +
      '<li><b>River</b> (5th card): your last pair plus the table plays the dealer’s hand. Best five-card poker hand wins.</li></ol>' +
      '<h2>Scoring</h2><p>Win and you score <b>Pot × Proof</b>.</p><ul>' +
      '<li><b>Pot</b> = your hand type + your two cards + your <b>muck</b> (every card you threw away adds its value, so painful discards pay).</li>' +
      '<li><b>Proof</b> starts at 1. Drinks multiply it; trinkets add to it.</li>' +
      '<li>Reach the bar’s chip target before you run out of hands.</li></ul>' +
      '<h2>Drinks</h2><p>Every drink multiplies your score and takes something from your eyes: suits, ranks, whole cards. Each one also makes you drunker. Past the mark on the meter, the next drink might put you on the floor. Playing a hand sober brings the meter down.</p>' +
      '<h2>Dicky</h2><p>Your goldfish and only friend. You carry him to every world, and he sits on the table beside your hand in whatever that world gives him to swim in. He cheers your wins, sulks at your losses and worries when you drink too much.</p></div>' +
      '<div><h2>Hand values (level 1)</h2><div class="ranks">';
    for (var c = 9; c >= 0; c--) h += '<span>' + D.HANDS[c].name + '</span><span>' + D.HANDS[c].base + '</span>';
    h += '</div><h2>The road</h2><ul><li>7 worlds, 7 bars each. Every bar you beat gives you its <b>bottle</b> and cash.</li>' +
      '<li>Each world has its own <b>pressure</b> that punishes slow, safe play, and each dealer has a trick.</li>' +
      '<li>Beat a world’s boss to win its <b>Seven of Hearts</b> (a power you play from the right edge) and make a <b>wish</b>.</li>' +
      '<li>Lose a bar and you wake up one bar back with half your cash. Your discards lie <b>face-down</b>: remember what you threw away.</li>' +
      '<li>At the river you may go <b>All in</b> once per bar: double proof, but a loss costs half your chips.</li>' +
      '<li>From world 2 on, a <b>clock</b> limits how long you may take to pair your cards. It gets shorter every world.</li>' +
      '<li>Earn ' + D.BIG_BET.unlockAt + ' <b>achievements</b> to unlock <b>The Big Bet</b>: one pair, four cards mucked before the flop, triple proof.</li>' +
      '<li>Every bottle is poured as full as your clear was good. Clear a bar in one hand for a <b>limited edition</b>. You can replay any beaten bar from the map.</li></ul>' +
      '<h2>Keys</h2><p><b>Space</b> or <b>Enter</b>: the main button · <b>1 2 3</b>: pick a pair · <b>Esc</b>: cancel / menu</p></div></div></div></div>';
    UI.screen(h);
  };

  UI.pause = function (profile) {
    UI.modal('<div class="sheet narrow" style="text-align:center"><h1>Paused</h1><div style="display:flex;flex-direction:column;gap:0.6em;align-items:center;margin-top:1em">' +
      '<button class="btn big" data-act="resume">Back to the table</button>' +
      '<button class="btn ghost" data-act="help">How to play</button>' +
      '<button class="btn ghost" data-act="achievements">Achievements</button>' +
      '<button class="btn ghost" data-act="decks">Card decks</button>' +
      '<button class="btn ghost" data-act="sound">Sound: ' + (profile.settings.sound ? 'on' : 'off') + '</button>' +
      '<button class="btn ghost" data-act="music">Music: ' + (profile.settings.music !== false ? 'on' : 'off') + '</button>' +
      '<button class="btn ghost" data-act="quit">Leave the bar</button>' +
      '<p class="sub" style="max-width:26em">Leaving takes you back to the menu. This bar starts over when you return.</p></div></div>');
  };

  /* ---------------- the deck editor: one customizable deck per world ---------------- */
  var DECK_COLOR_LABELS = [['red', 'Hearts and diamonds'], ['black', 'Spades and clubs'], ['paper', 'Card paper'], ['back', 'Card back'], ['back2', 'Back trim']];
  var DECK_RANK_LABELS = [['J', 'Jack'], ['Q', 'Queen'], ['K', 'King'], ['A', 'Ace']];
  UI.decks = function (profile, w) {
    var dk = A.deckFor(w), pics = A.deckPictures(w), open = A.deckUnlocked(w), i;
    var h = '<div class="center veil"><div class="sheet deckedit"><div class="panel-kicker">Card decks</div><h1>' + esc(D.WORLDS[w - 1].name) + ' deck</h1><div class="wtabs">';
    for (i = 1; i <= 7; i++) h += '<button class="wtab' + (i === w ? ' on' : '') + (A.deckUnlocked(i) ? '' : ' locked') + '" data-act="deck-world" data-w="' + i + '" aria-label="' + esc(D.WORLDS[i - 1].name) + (A.deckUnlocked(i) ? '' : ' (locked)') + '" data-tip="<b>' + esc(D.WORLDS[i - 1].name) + '</b>' + (A.deckUnlocked(i) ? '' : '<br>Complete this world to unlock its deck') + '">' + img('medal:' + i + ':0') + '<span>' + esc(D.WORLDS[i - 1].name) + '</span></button>';
    h += '</div><div class="deckrow"><div class="deckprev" aria-label="Preview">';
    ['F:14:0', 'F:13:1', 'F:12:2', 'F:11:3', 'F:7:1', 'B'].forEach(function (k) {
      h += '<img src="' + A.cardCanvas(k, w).toDataURL() + '" alt="" draggable="false">';
    });
    if (!open) {
      h += '</div><div class="deckform"><p class="deck-locked">\ud83d\udd12 <b>Locked.</b> Beat ' + esc(D.WORLDS[w - 1].bars[6].dealer) + ' to complete ' + esc(D.WORLDS[w - 1].name) +
        ' and unlock its own deck: its characters on the Jack, Queen, King and Ace, its colours and its lettering. Until then this world plays with the classic deck.</p>' +
        '<div class="rowbtns"><button type="button" class="btn" data-act="back">Done</button></div></div></div></div></div>';
      UI.screen(h);
      return;
    }
    h += '</div><form class="deckform" id="deck-form" onsubmit="return false">';
    h += '<label class="drow"><span>Font</span><select data-field="font">' + A.DECK_FONTS.map(function (f) {
      return '<option value="' + f.id + '"' + (f.id === dk.font ? ' selected' : '') + ' style="font-family:' + esc(f.stack) + '">' + esc(f.name) + '</option>';
    }).join('') + '</select></label>';
    h += '<fieldset><legend>Colours</legend>';
    DECK_COLOR_LABELS.forEach(function (c) { h += '<label class="drow"><span>' + c[1] + '</span><input type="color" data-field="' + c[0] + '" value="' + dk[c[0]] + '"></label>'; });
    h += '</fieldset><fieldset><legend>Pictures</legend>';
    DECK_RANK_LABELS.forEach(function (r) {
      var cur = dk[r[0]], groups = {};
      pics.forEach(function (p) { (groups[p.group] = groups[p.group] || []).push(p); });
      h += '<label class="drow"><span>' + r[1] + '</span><select data-field="' + r[0] + '">';
      Object.keys(groups).forEach(function (g) {
        h += '<optgroup label="' + esc(g) + '">' + groups[g].map(function (p) { return '<option value="' + p.id + '"' + (p.id === cur ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</optgroup>';
      });
      h += '</select><button type="button" class="btn ghost small" data-act="deck-upload" data-rank="' + r[0] + '">Upload</button></label>';
    });
    h += '</fieldset><input type="file" id="deck-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>' +
      '<div class="rowbtns"><button type="button" class="btn ghost" data-act="deck-reset">Reset to the world\u2019s deck</button><button type="button" class="btn" data-act="back">Done</button></div>' +
      '</form></div></div></div>';
    UI.screen(h);
    var form = $('deck-form'), file = $('deck-file');
    form.addEventListener('change', function (ev) {
      var f = ev.target.dataset && ev.target.dataset.field;
      if (!f) return;
      if (ev.target.value === 'custom' && !dk.imgs[f]) { ev.target.value = dk[f]; file.dataset.rank = f; file.value = ''; file.click(); return; } // no picture yet: ask for one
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

  UI.rankPicker = function (title) {
    var h = '<div class="sheet narrow" style="text-align:center"><h1>' + esc(title) + '</h1><p class="sub">Name the rank you want.</p><div class="rankgrid">';
    for (var r = 14; r >= 2; r--) h += '<button class="btn" data-act="rank" data-r="' + r + '">' + P.RANK_CHARS[r] + '</button>';
    h += '</div><div class="rowbtns" style="justify-content:center"><button class="btn ghost" data-act="cancel-target">Cancel</button></div></div>';
    UI.modal(h);
  };
})(window);
