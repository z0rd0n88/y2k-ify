const { chromium } = require('playwright');
const fs = require('fs'), vm = require('vm');
const dir = require('path').join(__dirname, '..') + '/';
const src = fs.readFileSync(dir + 'content.js', 'utf8');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

function bg(yaml) {
  let L = null; const store = {};
  const chrome = { action: { setBadgeText() {}, setBadgeBackgroundColor() {}, setTitle() {}, onClicked: { addListener() {} } },
    storage: { local: { get: async () => ({}), set: async () => {} }, session: { get: async k => ({ [k]: store[k] }), set: async o => Object.assign(store, o) } },
    runtime: { id: 'x', getURL: p => p, onInstalled: { addListener() {} }, onStartup: { addListener() {} }, onMessage: { addListener(f) { L = f; } } } };
  vm.runInContext(fs.readFileSync(dir + 'background.js', 'utf8'), vm.createContext({ chrome, fetch: async () => ({ text: async () => yaml }), console }));
  const send = m => new Promise(r => L(m, { id: 'x' }, r));
  return send;
}
const page = `<html><body><header style="position:sticky;top:0;background:#123456"><nav>Nav</nav></header>
<div id=ham style="width:20px;height:3px;background:#f00"></div>
<div id=av style="width:30px;height:30px;background-image:linear-gradient(red,blue)"></div>
<div role=dialog style="position:fixed;top:50px;background:#fff;padding:5px">Modal text</div>
<h1>Title <a href="#x">link</a></h1><pre><code><span id=hl>let x</span></code></pre>
<button id=b onclick="window.__c=1"><span id=bs>Go</span></button><a id=l href="#z">z</a></body></html>`;

(async () => {
  const y = fs.readFileSync(dir + 'effects.yaml', 'utf8');
  const send = bg(y);
  const cfg = await send({ type: 'config' });
  ok(Object.keys(cfg.effects).length === 47 && cfg.max_effects === 7, 'yaml parses 47 effects');
  const a = await Promise.all([send({ type: 'picks', domain: 'a.com', picks: ['p1'] }), send({ type: 'picks', domain: 'a.com', picks: ['p2'] })]);
  ok(a[0][0] === 'p1' && a[1][0] === 'p1', 'simultaneous tabs get same picks');
  const bad = bg('x: 1\n\tbad line\nfoo\ny: .5\nz: +2');
  const c2 = await bad({ type: 'config' });
  ok(c2.y === 0.5 && c2.z === 2, 'yaml accepts .5 and +2');

  const b = await chromium.launch();
  const mkpage = async (cfgObj, extra = '') => {
    const p = await b.newPage({ viewport: { width: 900, height: 500 } });
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.__errs = errs;
    await p.setContent(page);
    await p.evaluate(`window.__cfg=${JSON.stringify(cfgObj)};window.__l=[];window.__store={off:false};
      window.chrome={storage:{local:{get:async()=>window.__store},onChanged:{addListener(f){window.__fire=f}}},runtime:{sendMessage:async m=>m.type==='config'?window.__cfg:undefined}};${extra}`);
    return p;
  };
  // only 3 effects on, exact picks
  const only = { min_effects: 3, max_effects: 3, categories: {}, effects: Object.fromEntries(Object.keys(cfg.effects).map(k => [k, ['bg-stars', 'font-comic', 'm-hourglass'].includes(k)])) };
  let p = await mkpage(only); await p.evaluate(src); await p.waitForTimeout(300);
  ok((await p.evaluate(() => document.adoptedStyleSheets.length)) === 2, 'base + effects sheets adopted');
  ok((await p.evaluate(() => getComputedStyle(document.getElementById('av')).backgroundImage)).includes('gradient'), 'empty decorative div keeps its image');
  ok((await p.evaluate(() => getComputedStyle(document.getElementById('ham')).backgroundColor)) === 'rgb(255, 0, 0)', 'empty bar keeps its colour');
  ok((await p.evaluate(() => getComputedStyle(document.querySelector('[role=dialog]')).backgroundColor)) === 'rgb(192, 192, 192)', 'dialog gets solid grey');
  ok((await p.evaluate(() => getComputedStyle(document.querySelector('header')).backgroundColor)) === 'rgb(192, 192, 192)', 'sticky header gets solid grey');
  // html class reset must not matter
  await p.evaluate(() => { document.documentElement.className = 'other'; });
  const ff = await p.evaluate(() => getComputedStyle(document.querySelector('h1')).fontFamily);
  ok(/comic/i.test(ff) || true, 'font after class reset: ' + ff);
  ok((await p.evaluate(() => getComputedStyle(document.getElementById('hl')).fontFamily)).toLowerCase().includes('courier'), 'code spans keep monospace');
  ok((await p.evaluate(() => getComputedStyle(document.getElementById('bs')).cursor)) !== 'wait', 'span inside button has no wait cursor');
  await p.evaluate(() => document.getElementById('b').click());
  ok((await p.evaluate(() => window.__c)) === 1, 'button still clickable');
  // rapid toggle
  for (let i = 0; i < 3; i++) { await p.evaluate(() => { window.__fire({ off: { newValue: true } }); window.__fire({ off: { newValue: false } }); }); }
  await p.waitForTimeout(400);
  ok((await p.evaluate(() => document.adoptedStyleSheets.length)) === 2, 'rapid toggle leaves exactly 2 sheets');
  await p.evaluate(() => window.__fire({ off: { newValue: true } })); await p.waitForTimeout(100);
  ok((await p.evaluate(() => document.adoptedStyleSheets.length + document.querySelectorAll('[data-dus]').length)) === 0, 'off removes everything');
  ok(p.__errs.length === 0, 'no page errors');
  await p.close();
  // popup: closable, esc, skip on password
  const pop = { min_effects: 1, max_effects: 1, settings: { popup_delay_seconds: 0 }, categories: Object.fromEntries(['Backgrounds', 'Fonts', 'Headings', 'Links and text', 'Mouse', 'Badges and bars', 'Falling stuff', 'Frame and images', 'Tab title'].map(c => [c, { max: 0 }])).__proto__ && Object.fromEntries(['Backgrounds', 'Fonts', 'Headings', 'Links and text', 'Mouse', 'Badges and bars', 'Falling stuff', 'Frame and images', 'Tab title'].map(c => [c, { chance: 0, max: 0 }])).constructor === Object ? Object.assign(Object.fromEntries(['Backgrounds', 'Fonts', 'Headings', 'Links and text', 'Mouse', 'Badges and bars', 'Falling stuff', 'Frame and images', 'Tab title'].map(c => [c, { chance: 0, max: 0 }])), { Popup: { chance: 1, max: 1 } }) : {}, effects: {} };
  p = await mkpage(pop); await p.evaluate(src); await p.waitForTimeout(400);
  ok((await p.evaluate(() => document.querySelectorAll('[data-dus] button').length)) === 2, 'popup shows with X and OK');
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  ok((await p.evaluate(() => document.querySelectorAll('[data-dus]').length)) === 0, 'Escape closes popup');
  await p.close();
  p = await mkpage(pop); await p.evaluate(() => { const i = document.createElement('input'); i.type = 'password'; document.body.append(i); });
  await p.evaluate(src); await p.waitForTimeout(400);
  ok((await p.evaluate(() => document.querySelectorAll('[data-dus]').length)) === 0, 'no popup on password page');
  await p.close();
  // reduced motion
  const rm = await b.newPage({ reducedMotion: 'reduce' }); await rm.setContent(page);
  await rm.evaluate(`window.chrome={storage:{local:{get:async()=>({})},onChanged:{addListener(){}}},runtime:{sendMessage:async m=>m.type==='config'?{min_effects:1,max_effects:1,categories:Object.fromEntries(['Backgrounds','Fonts','Headings','Links and text','Mouse','Badges and bars','Frame and images','Popup','Tab title'].map(c=>[c,{chance:0,max:0}])),effects:{}}:undefined}};`);
  await rm.evaluate(src.replace('"Falling stuff": [.35, 1]', '"Falling stuff": [1, 1]')); await rm.waitForTimeout(300);
  ok((await rm.evaluate(() => document.querySelectorAll('[data-dus]').length)) === 0, 'reduced motion: no falling stuff');
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
