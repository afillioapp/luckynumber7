/* Screen checks: node tests/screens.mjs [label]        (Node 22+, Google Chrome; CHROME=/path/to/chrome if it lives elsewhere)
   Opens the game in throwaway browser profiles, never the player's own, on three screen sizes. Clicks every object in the room, opens every
   screen, plays to the flop, visits every bar through developer access, loads saves written by older versions, and opens the flat version, and shows every world's table, shuffle, weapon and map. One part alone: node tests/screens.mjs now maps. Pictures go to tests/shots/<label>/.
   Exit code 1 if anything fails. */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HERE = import.meta.dirname, OUT = join(HERE, 'shots', (process.argv[2] || 'now').replace(/[^\w-]/g, ''));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SIZES = { desk: [1440, 900, 1], phone: [390, 844, 2], land: [844, 390, 2] };
const SAVES = JSON.parse(readFileSync(join(HERE, 'old-saves.json'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
mkdirSync(OUT, { recursive: true });

async function open(name, size, query = '') {
  const dir = mkdtempSync(join(tmpdir(), 'mlc-')), portFile = join(dir, 'DevToolsActivePort');
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  let page, id = 0;
  const waiting = {}, g = { name };
  chrome.on('error', e => { console.error('Cannot start Chrome: ' + e.message); process.exit(1); });
  for (let i = 0; i < 100 && !page; i++) {
    await sleep(150);
    try { page = existsSync(portFile) && (await (await fetch(`http://127.0.0.1:${readFileSync(portFile, 'utf8').split('\n')[0]}/json`)).json()).find(t => t.type === 'page'); } catch { /* still starting */ }
  }
  if (!page) { chrome.kill(); throw new Error('Chrome did not answer'); }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });
  g.fail = what => { failed++; console.log(`FAIL ${name}: ${what}`); };
  g.check = (ok, what) => { if (!ok) g.fail(what); };
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) waiting[d.id](d.result || {});
    else if (d.method === 'Runtime.exceptionThrown') g.fail(d.params.exceptionDetails.exception?.description);
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') g.fail('console: ' + d.params.args.map(a => a.value || a.description).join(' '));
  };
  const send = (method, params = {}) => new Promise(r => { waiting[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  g.run = async js => {
    const r = await send('Runtime.evaluate', { expression: js, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) g.fail(r.exceptionDetails.exception?.description + '\n  in: ' + js.slice(0, 120));
    return r.result?.value;
  };
  g.shot = async n => writeFileSync(join(OUT, `${name}-${n}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  g.click = async (x, y) => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); };
  g.until = async (js, ms = 15000) => { for (let i = 0; i < ms / 100; i++) { if (await g.run(js)) return true; await sleep(100); } g.fail('waited in vain for ' + js); return false; };
  g.load = async (q = query) => { await send('Page.navigate', { url: new URL('../index.html', import.meta.url).href + q }); await sleep(300); await g.until(q === '?gallery' ? '!!document.querySelector("canvas")' : '!!(window.MLC && MLC.Game && document.querySelector("#screen h1"))'); await sleep(900); };
  g.close = async () => { await Promise.race([send('Browser.close'), sleep(1000)]); chrome.kill(); await sleep(300); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: SIZES[size][0], height: SIZES[size][1], deviceScaleFactor: SIZES[size][2], mobile: size !== 'desk' });
  await g.load();
  return g;
}

/* A point where a click really reaches the button, or null when something covers it. */
const POINT = `(b=>{const r=b.getBoundingClientRect();for(const [x,y] of [[.5,.5],[.25,.3],[.75,.3],[.25,.75],[.75,.75],[.5,.15],[.1,.5],[.9,.5]]){const p=[r.x+r.width*x,r.y+r.height*y],e=document.elementFromPoint(p[0],p[1]);if(e&&e.closest('button')===b)return p}return null})`;
const NEED = '(MLC.Game.state().busy?"busy":((MLC.Game.state().bar||{}).hand||{}).need)';
const HEADING = '[...document.querySelectorAll("#modal.show h1,#screen h1")].map(e=>e.textContent)[0]||""';

async function room(g) {
  // a full room: with a journey under way every object is there
  await g.run(`(()=>{const o=${JSON.stringify(Object.values(SAVES).pop())},p=MLC.Game.state().profile;Object.assign(p,{run:o.run,bottles:o.bottles,sevens:o.sevens,stash:1250})})()`);
  const home = async n => { await g.run(`MLC.Game.act('title');MLC.Room.visit(${n})`); await sleep(450); };
  const places = g.name === 'phone' ? 3 : 5;
  for (let n = 0; n < places; n++) {
    await home(n); await g.shot('room' + n);
    const covered = await g.run(`[...document.querySelectorAll('#spots .spot')].filter(b=>!${POINT}(b)).map(b=>b.innerText)`);
    // clicking him opens the same closet as his boots, so he may stand in front of them
    g.check(!covered.filter(c => c !== 'Boots').length, `he stands in place ${n} and covers ${covered}`);
  }
  await home(0);
  const count = await g.run(`document.querySelectorAll('#spots .spot').length`);
  g.check(count === 17, `17 objects in the room, found ${count}`);
  for (let i = 0; i < count; i++) {
    await home(places - 1);
    const s = await g.run(`(b=>({act:b.dataset.act,p:${POINT}(b)}))(document.querySelectorAll('#spots .spot')[${i}])`);
    if (!s || !s.p) continue;                                       // reported above
    const before = await g.run('document.body.innerText');
    await g.click(...s.p); await sleep(350);
    g.check(before !== await g.run('document.body.innerText'), `clicking ${s.act} does nothing`);
    if (s.act === 'help') { if (await g.until(`!!document.getElementById('coach')`)) await g.run(`MLC.Game.act('lesson-end')`); await g.until(`!!document.querySelector('#mainmenu')`); }
    await g.run(`document.querySelector('#modal.show')&&MLC.Game.act('resume');document.querySelector('#mainmenu')||MLC.Game.act('back')`);
  }
}

async function screens(g) {
  const menu = async n => {
    await sleep(350); await g.shot(n);
    const m = await g.run(`(()=>{const b=[...document.querySelectorAll('#menubar .iconbtn')].filter(e=>e.getBoundingClientRect().width);return {n:b.length,bad:b.filter(e=>!${POINT}(e)).length}})()`);
    g.check(m.n && !m.bad, `${n}: menu icons ${m.n}, not clickable ${m.bad}`);
    const wide = await g.run('document.documentElement.scrollWidth-innerWidth');
    g.check(wide <= 0, `${n}: page is ${wide}px too wide`);
  };
  for (const a of ['settings', 'achievements', 'shelf', 'decks', 'cursors', 'ladies', 'story']) { await g.run(`MLC.Game.act('title');MLC.Game.act('${a}')`); await menu(a); }
  await g.run(`MLC.Game.act('title')`); await sleep(200);
  await g.run(`document.querySelector('.spot[data-act=player]').click()`); await sleep(700); await menu('clothes');
  await g.run(`MLC.Game.act('back');MLC.Game.jump(1,1,{cash:600,stats:Object.assign(MLC.Engine.newRun().stats,{bars:1})});MLC.Game.act('title');MLC.Game.act('stash')`); await menu('stash');
  await g.run(`(r=>{r.value=r.min;r.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector('#stash-range'))`);
  g.check(await g.run(`(s=>s.profile.stash===600&&s.profile.run.cash===0)(MLC.Game.state())`), 'the stash does not take the money');
  await g.run(`MLC.Game.jump(1,1,{cash:600})`); await menu('map');
  await g.run(`document.querySelector('[data-act=enter]').click()`);
  if (!await g.until(NEED + '==="order"')) return;
  await menu('table');
  await g.run(`document.getElementById('btn-main').click()`);                                       // buy chips
  g.check(await g.run('MLC.Game.state().bar.chips>0'), 'the button does not buy chips');
  await sleep(300); await g.shot('blind');
  await g.run(`document.querySelector('.menucard').click();document.querySelector('.dish[data-id=bourbon]').click();document.getElementById('btn-alt').click()`);
  await g.until('document.getElementById("tint").className==="stay"'); await sleep(500); await g.shot('tint'); if (!await g.until(NEED + '==="order"')) return;
  await g.run(`(r=>{r.value=Math.ceil(r.max/3);r.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector('#stake'))`);      // the blind
  await g.run(`document.getElementById('btn-main').click()`); if (!await g.until(NEED + '==="arrange"')) return;
  await sleep(800); await g.shot('hand');
  await g.run(`document.getElementById('btn-main').click()`); if (!await g.until(NEED + '==="discard"')) return;
  await sleep(800); await g.shot('flop');
}

/* Every world's own table, shuffle and weapon, the tricks with your chips, and the store that sells them. */
async function worlds(g) {
  for (let w = 1; w <= 7; w++) {
    await g.run(`MLC.Game.jump(${w},2,{cash:99999,stage:'map'})`); await sleep(150);
    await g.run(`document.querySelector('[data-act=enter]').click()`);
    if (!await g.until(NEED + '==="order"')) return;
    await g.run(`document.getElementById('btn-main').click()`); await sleep(700); await g.shot('world' + w);
    await g.run(`document.querySelector('.menulist')||document.querySelector('.menucard').click()`); await sleep(250); await g.shot('menu' + w);
    g.check(await g.run(`(r=>r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth)(document.querySelector('.menulist').getBoundingClientRect())`), `drinks menu ${w} does not fit`); await g.run(`document.querySelector('.menucard').click()`);
    await g.run('void MLC.Scene.shuffleDeck()'); await sleep(1100); await g.shot('shuffle' + w); await g.run('MLC.Scene.timeScale=8'); await sleep(450); await g.run('MLC.Scene.timeScale=1');
    await g.run(`void MLC.Scene.pullGun('you')`); await sleep(1900); await g.shot('weapon' + w); await g.run('MLC.Scene.timeScale=8'); await sleep(300); await g.run('MLC.Scene.timeScale=1');
    const key = await g.run(`MLC.Data.TRICKS.find(t=>t.shop===${w}).key`);
    g.check(await g.run(`MLC.Scene.chipTrick('${key}')`), key + ' does not start'); await sleep(950); await g.shot('trick' + w);
  }
  await g.run(`MLC.Game.jump(2,2,{cash:9999,stage:'shop'})`); await sleep(400); await g.shot('shop');
  await g.run(`document.querySelector('[data-act=buy-trick]').click()`);
  g.check(await g.run('!!MLC.Game.state().profile.tricks.serpent'), 'the store does not sell its trick');
}

/* The clock and the Big Bet share the space under the main button; what you wear stays clear of them and of the hint. */
async function clock(g) {
  await g.run(`MLC.Ach.bigBetUnlocked=()=>true;MLC.Game.jump(2,2,{cash:9999,stage:'map',trinkets:['hat','poster','hands','rockets','boots'].map(id=>({id,n:0}))})`); await sleep(200);
  await g.run(`document.querySelector('[data-act=enter]').click()`); if (!await g.until(NEED + '==="order"')) return;
  await g.run(`document.getElementById('btn-main').click()`); await sleep(500);
  await g.run(`(r=>{r.value=Math.ceil(r.max/3);r.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector('#stake, #guide input'));document.getElementById('btn-main').click()`);
  if (!await g.until(NEED + '==="arrange"')) return; await sleep(900);                 // measure before the picture: a slow picture can outlast the ten seconds
  const bad = await g.run(`(()=>{const e=['btn-main','btn-bet','timer','hint','trinkets'].map(i=>[i,document.getElementById(i).getBoundingClientRect()]),out=[];e.forEach(([p,a],i)=>{if(!a.width)out.push(p+' is missing');e.slice(i+1).forEach(([q,b])=>{if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)out.push(p+' covers '+q)});[...document.querySelectorAll('.pair-label.show')].forEach(l=>{const c=l.getBoundingClientRect(),top=c.top-innerHeight*(innerHeight>innerWidth?0.1:0.2);if(p!=='hint'&&(p!=='trinkets'||a.right>c.left-20&&a.left<c.right+20)&&a.top<c.bottom&&a.bottom>top+4)out.push(p+' covers a pair')})});return out})()`);        // a card stands on each label
  await g.shot('clock');
  g.check(!bad.length, 'pairing: ' + bad.join(', '));
}

/* Every world's map (nothing off the page, no name on top of another stop), and the Earth in the portal. */
async function maps(g) {
  for (let w = 1; w <= 7; w++) {
    await g.run(`MLC.Game.jump(${w},5,{cash:9999,stage:'map'})`); await sleep(300); await g.shot('map' + w);
    const bad = await g.run(`(()=>{const B=document.querySelector('.mapboard.real'),R=e=>e.getBoundingClientRect(),out=[];if(!B)return ['no map'];const b=R(B),
      S=[...B.querySelectorAll('.stop2')].map((s,i)=>[i+1,R(s.querySelector('.medal')),R(s.querySelector('.lbl'))]),hit=(p,q)=>p.width&&q.width&&Math.min(p.right,q.right)-Math.max(p.left,q.left)>3&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>3;
      S.forEach(([n,m,l])=>{for(const r of [m,l])if(r.width&&(r.left<b.left-2||r.right>b.right+2||r.top<b.top-2||r.bottom>b.bottom+2))out.push(n+' leaves the map');
        S.forEach(([k,m2,l2])=>{if(k===n)return;if(k>n&&hit(m,m2))out.push(n+' covers '+k);if(hit(l,m2))out.push('name '+n+' covers stop '+k);if(k>n&&hit(l,l2))out.push('names '+n+' and '+k)})});
      const t=R(B.querySelector('.maptitle'));S.forEach(([n,m,l])=>{if(hit(m,t)||hit(l,t))out.push('title covers '+n)});return out})()`);
    g.check(!bad.length, `map ${w}: ${bad.join(', ')}`);
  }
  await g.run(`MLC.Game.act('title')`); await sleep(500); await g.run(`MLC.Game.act('portal')`);
  const at = w => g.until(`document.getElementById('globe').dataset.at==='${w}'`);
  g.check(await at(7), 'the Earth does not show'); await sleep(500); await g.shot('portal7');
  for (const w of [2, 3, 5]) { await g.run(`document.querySelector('.age[data-w="${w}"]').click()`); if (w === 3) { await sleep(900); await g.shot('portal-turning'); } g.check(await at(w), `the Earth does not land on world ${w}`); await sleep(500); await g.shot('portal' + w); }
  g.check(await g.run(`(r=>r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth)(document.querySelector('.ages').getBoundingClientRect())`), 'the ages do not fit');
  const hits = await g.run(`(()=>{const e=['.timegate h1','.earth canvas','#age h2','#age .btn','.ages','#menubar','.timegate [data-act=back]'].map(q=>[q,document.querySelector(q).getBoundingClientRect()]),out=[];e.forEach(([p,a],i)=>{if(a.left<-1||a.top<-1||a.right>innerWidth+1||a.bottom>innerHeight+1)out.push(p+' off the screen');e.slice(i+1).forEach(([q,b])=>{if(q!=='.earth canvas'&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2&&!(p==='.timegate h1'&&q==='.earth canvas'))out.push(p+' on '+q)})});return out})()`);
  g.check(!hits.length, 'portal: ' + hits.join(', '));
  await g.run(`document.querySelector('[data-act=portal-go]').click()`); await sleep(300);
  g.check(await g.run(`MLC.Game.state().profile.run.world===5&&!!document.querySelector('.mapboard[data-w="5"]')`), 'the portal does not lead to world 5');
}

async function oldSaves(g) {
  for (const [from, save] of Object.entries(SAVES)) {
    await g.load('?gallery');                                       // a page that never saves, so it cannot overwrite what is put in
    await g.run(`localStorage.setItem('mlc.save.v1',${JSON.stringify(JSON.stringify(save))})`);
    await g.load();
    const now = await g.run(`(()=>{const p=MLC.Game.state().profile;return p.run&&{at:[p.run.world,p.run.bar,p.run.reachW,p.run.reachB,p.run.cash,p.run.trinkets.map(t=>t.id)],bottles:Object.keys(p.bottles),sevens:p.sevens,decks:p.decks,music:p.settings.music}})()`);
    const r = save.run, was = { at: [r.world, r.bar, r.reachW, r.reachB, r.cash * 45, r.trinkets.map(t => t.id)], bottles: Object.keys({ ...save.bottles, ...save.held }), sevens: save.sevens, decks: save.decks, music: save.settings.music };
    if (JSON.stringify(now) !== JSON.stringify(was)) { g.fail(`save from ${from} changed\n  was ${JSON.stringify(was)}\n  now ${JSON.stringify(now)}`); continue; }
    await g.run(`document.querySelector('.spot[data-act=continue]').click()`); await sleep(400);
    await g.run(`document.querySelector('[data-act=enter]').click()`);
    await g.until(NEED + '==="order"');
  }
}

async function dev(g) {
  const go = (w, b) => g.run(`MLC.Game.act('dev');document.querySelector('[data-act=dev-go][data-w="${w}"][data-b="${b}"]').click()`);
  await g.run(`localStorage.setItem('mlc.save.v1','REAL')`);
  g.check(await g.run(`(b=>!!b&&!!${POINT}(b))(document.querySelector('#menubar .dev'))`), 'no DEV button');
  for (let w = 1; w <= 7; w++) for (let b = 1; b <= 7; b++) {
    await go(w, b); await sleep(60);
    const at = await g.run(`(r=>r.world+'-'+r.bar+!!document.querySelector('[data-act=enter]'))(MLC.Game.state().run)`);
    g.check(at === `${w}-${b}true`, `DEV ${w}-${b} went to ${at}`);
  }
  for (const [w, b] of [[1, 1], [2, 7], [3, 2], [4, 7], [5, 3], [6, 7], [7, 7], [0, 20]]) {        // a table in every world, and the endless night
    await go(w, b); await sleep(200);
    await g.run(`document.querySelector('[data-act=enter]').click()`);
    if (!await g.until(NEED + '==="order"')) return;
    await sleep(500); await g.shot(`table${w}-${b}`);
    await g.run(`MLC.Game.act('dev');document.querySelector('[data-act=dev-win]').click()`);
    await sleep(2200); await g.shot(`won${w}-${b}`);
    g.check(await g.run('MLC.Game.state().run.stage!=="bar"&&!!(' + HEADING + ')'), `winning ${w}-${b} leads nowhere`);
  }
  g.check(await g.run(`localStorage.getItem('mlc.save.v1')`) === 'REAL', 'developer access touched the real save');
}

async function flat(g) {
  g.check(!await g.run('!!MLC.Room'), 'the flat version loaded the voxel room');
  for (const a of ['settings', 'decks', 'title']) { await g.run(`MLC.Game.act('${a}')`); await sleep(250); g.check(await g.run(HEADING), a + ' has no heading'); }
  await g.shot('title');
}

/* How to play, by somebody who only does what the ring says: real clicks, both hands, from the middle of a bar and back. */
async function lesson(g) {
  const state = `(s=>JSON.stringify([localStorage.getItem('mlc.save.v1'),s.run,s.profile.ach,s.profile.tried,s.bar&&[s.bar.chips,s.bar.hand]]))(MLC.Game.state())`;
  await g.run(`MLC.Game.jump(2,2,{cash:900})`); await sleep(300); await g.run(`document.querySelector('[data-act=enter]').click()`);
  if (!await g.until(NEED + '==="order"')) return;
  await g.run(`document.getElementById('btn-main').click()`); await sleep(1500);
  const before = await g.run(state); await g.run(`MLC.Game.act('help')`);
  if (!await g.until(`!!(document.querySelector('#coach p')||{}).textContent`)) return;
  let last = '', same = 0;
  for (let i = 0; i < 260; i++) {
    const s = await g.run(`(()=>{const R=e=>e.getBoundingClientRect(),c=document.getElementById('coach');if(!c)return {end:1};if(MLC.Game.state().busy)return {busy:1};const k=R(c),v=[...document.querySelectorAll('.ring:not(.hidden)')].map(R),bad=[];
      if(k.left<0||k.top<0||k.right>innerWidth||k.bottom>innerHeight)bad.push('his box leaves the screen');v.forEach((r,n)=>{if(Math.min(k.right,r.right)-Math.max(k.left,r.left)>2&&Math.min(k.bottom,r.bottom)-Math.max(k.top,r.top)>2)bad.push('his box covers ring '+n)});
      const next=c.querySelector('[data-act=lesson-next]:not(.hidden)'),r=v[0],b=r&&[r.x+r.width/2,r.y+r.height/2],lab=[...document.querySelectorAll('.pair-label.show')].map(R).pop(),slider=b&&document.elementFromPoint(...b)?.closest('#betbar,.g-bet');
      const p=next?[R(next).x+R(next).width/2,R(next).y+R(next).height/2]:b||(lab&&[lab.x+lab.width/2,lab.y+lab.height/2]);
      return {n:c.querySelector('footer span').textContent,t:c.querySelector('p').textContent,p,slider:!!slider,tab:!!slider&&!slider.querySelector('input'),bad}})()`);
    if (s.end) break;
    if (s.busy) { await sleep(120); continue; }
    if (s.n + s.t !== last) { await sleep(450); last = s.n + s.t; same = 0; await g.shot('lesson' + String(i).padStart(3, '0')); if (s.bad.length) g.fail(`lesson ${s.n} "${s.t}": ${s.bad.join(', ')}`); continue; }
    if (++same > 8) { g.fail(`lesson is stuck at ${s.n} "${s.t}"`); await g.shot('lesson-stuck'); break; }
    if (s.slider && !s.tab) await g.run(`(r=>{r.value=Math.ceil(r.max/3);r.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector('#stake, #guide input'))`);
    else if (s.p) await g.click(...s.p);
    await sleep(200);
  }
  if (!await g.until(`!!document.querySelector('.ready')`)) return;
  await sleep(600); await g.shot('lesson-end'); g.check(!await g.run(`!!document.querySelector('#coach,.ring')||'lesson' in document.body.dataset`), 'his box stays after the lesson');
  g.check(await g.run(state) === before, 'the lesson changed the save, the journey or the bar it was opened from');
  await g.run(`document.querySelector('.ready [data-act=back]').click()`); await sleep(500); await g.shot('lesson-back');
  g.check(await g.run(NEED) === 'order', 'the bar does not come back after the lesson');
  await g.run(`MLC.Game.act('help')`); await g.until(`!!document.getElementById('coach')`); await g.run(`document.querySelector('[data-act=lesson-end]').click()`);
  g.check(await g.until(`!document.getElementById('coach')&&${NEED}==='order'`) && await g.run(state) === before, 'Skip does not lead back');
}

/* The tour of the room: it comes by itself once, points at everything, and hides nothing it points at. */
async function tour(g) {
  if (!await g.until(`!!(document.querySelector('#coach p')||{}).textContent`)) return;
  await g.click(5, 5); await sleep(200); g.check(await g.run(`!!document.getElementById('coach')`), 'a click beside his box ends the tour');
  await g.run(`(()=>{const o=${JSON.stringify(Object.values(SAVES).pop())},p=MLC.Game.state().profile;Object.assign(p,{run:o.run,bottles:o.bottles,sevens:o.sevens,stash:1250});MLC.Game.act('title');MLC.Game.act('tour')})()`); await sleep(500);
  const seen = new Set(), all = await g.run(`[...document.querySelectorAll('#spots .spot')].map(b=>b.dataset.act)`);
  for (let i = 0; i < 20; i++) {
    const s = await g.run(`(()=>{const R=e=>e.getBoundingClientRect(),c=document.getElementById('coach');if(!c)return null;const k=R(c),v=[...document.querySelectorAll('.ring:not(.hidden)')].map(R),b=R(c.querySelector('[data-act=lesson-next]')),bad=[];
      if(k.left<0||k.top<0||k.right>innerWidth||k.bottom>innerHeight)bad.push('his box leaves the screen');if(!v.length)bad.push('no ring');v.forEach((r,n)=>{if(Math.min(k.right,r.right)-Math.max(k.left,r.left)>2&&Math.min(k.bottom,r.bottom)-Math.max(k.top,r.top)>2)bad.push('his box covers ring '+n)});
      return {n:c.querySelector('footer span').textContent,p:[b.x+b.width/2,b.y+b.height/2],bad,acts:[...document.querySelectorAll('#spots .spot')].filter(e=>v.some(r=>Math.abs(R(e).left-5-r.left)<3&&Math.abs(R(e).top-5-r.top)<3)).map(e=>e.dataset.act)}})()`);
    if (!s) break;
    s.acts.forEach(a => seen.add(a)); if (s.bad.length) g.fail(`tour ${s.n}: ${s.bad.join(', ')}`);
    await sleep(400); await g.shot('tour' + String(i).padStart(2, '0')); await g.click(...s.p); await sleep(200);
  }
  g.check(!await g.run(`!!document.querySelector('#coach,.ring,#dark')`), 'the tour does not end');
  g.check(all.every(a => seen.has(a)), 'the tour leaves out ' + all.filter(a => !seen.has(a)));
  await g.load(); g.check(!await g.run(`!!document.getElementById('coach')`), 'the tour comes again at the next visit');
  await g.run(`MLC.Game.act('settings')`); await sleep(300); await g.shot('tour-settings');
}

const JOBS = [['desk', 'desk', tour], ['phone', 'phone', tour], ['land', 'land', tour], ['desk', 'desk', lesson], ['phone', 'phone', lesson], ['land', 'land', lesson], ['flat', 'desk', lesson, '?flat'], ['flatphone', 'phone', lesson, '?flat'], ['dev', 'desk', dev, '?dev'], ['desk', 'desk', worlds], ['phone', 'phone', worlds], ['land', 'land', worlds], ['desk', 'desk', clock], ['phone', 'phone', clock], ['land', 'land', clock], ['flat', 'desk', clock, '?flat'], ['desk', 'desk', maps], ['phone', 'phone', maps], ['land', 'land', maps], ['desk', 'desk', room], ['phone', 'phone', room], ['land', 'land', room], ['desk', 'desk', screens], ['phone', 'phone', screens], ['land', 'land', screens], ['saves', 'desk', oldSaves], ['flat', 'desk', flat, '?flat']];
if (process.argv[3]) JOBS.splice(0, JOBS.length, ...JOBS.filter(j => j[2].name === process.argv[3]));                        // node tests/screens.mjs now maps
const next = async () => {
  for (let job; (job = JOBS.shift());) {
    const [name, size, fn, query] = job, t = Date.now();
    let g;
    try { g = await open(name, size, query); await fn(g); } catch (e) { failed++; console.log(`FAIL ${name}: ${e.stack}`); }
    if (g) await g.close();
    console.log(`${name} ${fn.name}: ${Math.round((Date.now() - t) / 1000)}s`);
  }
};
await Promise.all([next(), next(), next()]);                        // three browsers at a time
console.log(failed ? `screens.mjs: ${failed} FAILED` : 'screens.mjs: all passed', '- pictures in ' + OUT);
process.exit(failed ? 1 : 0);
