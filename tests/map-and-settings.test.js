// Tests for strength levels, saved settings, the options page, and that the map, catalog, yaml and code agree.
const { chromium } = require('playwright');
const fs = require('fs'), vm = require('vm');
const dir = require('path').join(__dirname, '..') + '/';
const src = fs.readFileSync(dir + 'content.js', 'utf8');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

function bg(yaml, stored) {
  let L = null; const store = {};
  const chrome = { action: { setBadgeText() {}, setBadgeBackgroundColor() {}, setTitle() {}, onClicked: { addListener() {} } },
    storage: { local: { get: async () => stored || {}, set: async () => {} }, session: { get: async k => ({ [k]: store[k] }), set: async o => Object.assign(store, o) } },
    runtime: { id: 'x', getURL: p => p, onInstalled: { addListener() {} }, onStartup: { addListener() {} }, onMessage: { addListener(f) { L = f; } } } };
  vm.runInContext(fs.readFileSync(dir + 'background.js', 'utf8'), vm.createContext({ chrome, fetch: async () => ({ text: async () => yaml }), console }));
  return m => new Promise(r => L(m, { id: 'x' }, r));
}
const GIF = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const page = `<html><body style="margin:0">
<header id=hd style="position:fixed;top:0;left:0;width:100%;height:50px;background:#123"><nav><a id=na href="#a">Home</a></nav></header>
<main style="padding-top:60px"><h1 id=h1 style="font-size:72px">Big</h1><h2 id=h2>Sub</h2>
<button id=b style="border-radius:8px;background:#06f;color:#fff;font-family:Inter,sans-serif">Go</button>
<a id=ab href="#b" role=button>Link button</a>
<input id=i type=text style="border-radius:8px">
<img id=im style="border-radius:50%" width=40 height=40 src="${GIF}">
<a href="#x"><img id=lim width=20 height=20 src="${GIF}"></a>
<ul><li id=li style="list-style:none">one</li></ul>
<section>a</section><section id=s2>b</section><p style="height:2000px">tall</p></main><footer id=ft>foot</footer></body></html>`;
const cs = (p, id, prop, pseudo) => p.evaluate(([id, prop, pseudo]) => getComputedStyle(document.getElementById(id), pseudo || null)[prop], [id, prop, pseudo]);

(async () => {
  const yaml = fs.readFileSync(dir + 'effects.yaml', 'utf8');
  // ---------- everything agrees ----------
  const sandbox = { self: {} }; vm.runInContext(fs.readFileSync(dir + 'catalog.js', 'utf8'), vm.createContext(sandbox));
  const CAT = sandbox.self.DUS_CATALOG, CD = sandbox.self.DUS_CATEGORY_DEFAULTS;
  const fx = [...src.matchAll(/"([a-z0-9]+-[a-z0-9]+)":\s*\{ cat: "([^"]+)"/g)].map(m => m[1] + '|' + m[2]);
  ok(fx.length === 47 && same(fx, Object.entries(CAT).map(([k, v]) => k + '|' + v[0])), 'catalog.js matches the 47 effects in content.js');
  const defaults = await bg(yaml)({ type: 'defaults' });
  ok(same(Object.keys(defaults.effects), Object.keys(CAT)), 'effects.yaml lists the same effects');
  ok(defaults.strength === 'medium' && defaults.effects_enabled === true, 'yaml defaults: strength medium, effects on');
  const dr = src.match(/const DEFAULT_RULES = \{([\s\S]*?)\};/)[1];
  const drs = [...dr.matchAll(/"([^"]+)": \[([.\d]+), (\d)\]/g)].map(m => m[1] + '|' + Number(m[2]) + '|' + m[3]);
  ok(same(drs, Object.entries(CD).map(([k, v]) => k + '|' + v[0] + '|' + v[1])), 'category defaults match in catalog.js and content.js');
  const rules = [...src.matchAll(/^    \["([a-z]+\.[a-z-]+)", ([123]), `/gm)].map(m => m[1] + '|' + ['', 'Low', 'Medium', 'High'][m[2]]);
  let doc = ''; try { doc = fs.readFileSync(dir + 'docs/TRANSLATION_MAP.md', 'utf8'); } catch (e) {}
  const docRules = [...doc.matchAll(/^\| `([a-z]+\.[a-z-]+)` \| (Low|Medium|High) \|/gm)].map(m => m[1] + '|' + m[2]);
  ok(rules.length === 33 && same(rules, docRules), `translation map lists the same ${rules.length} rules and levels as the code (doc has ${docRules.length})`);
  if (!same(rules, docRules)) console.log('  only in code:', rules.filter(r => !docRules.includes(r)), 'only in doc:', docRules.filter(r => !rules.includes(r)));
  const docFx = [...doc.matchAll(/^\| `([a-z0-9]+-[a-z0-9]+)` \|/gm)].map(m => m[1]);
  ok(same(docFx, Object.keys(CAT)), 'translation map lists all 47 decorations');

  // ---------- background: saved settings win over yaml ----------
  const send = bg(yaml, { settings: { strength: 'high', effects: { 'p-pizza': false }, _rev: 5 } });
  const cfg = await send({ type: 'config' });
  ok(cfg.strength === 'high' && cfg.effects['p-pizza'] === false && cfg.effects['bg-stars'] === true && cfg.min_effects === 4, 'saved settings are laid over the yaml defaults');
  ok((await send({ type: 'defaults' })).strength === 'medium', 'defaults message ignores saved settings');
  const p1 = await send({ type: 'picks', domain: 'a.com', picks: ['x'], rev: 1 });
  const p1b = await send({ type: 'picks', domain: 'a.com', picks: ['z'], rev: 1 });
  const p2 = await send({ type: 'picks', domain: 'a.com', picks: ['y'], rev: 2 });
  ok(p1[0] === 'x' && p1b[0] === 'x' && p2[0] === 'y', 'picks hold per site, and a settings save (new rev) gets new picks');

  // ---------- strength levels on a page ----------
  const GREY = 'rgb(192, 192, 192)', CLEAR = 'rgba(0, 0, 0, 0)';
  const b = await chromium.launch();
  const open = async (strength, extra, o = {}) => {
    const p = await b.newPage({ viewport: { width: 900, height: 500 }, reducedMotion: o.reducedMotion || 'no-preference' });
    p.__errs = []; p.on('pageerror', e => p.__errs.push(e.message));
    await p.setContent(o.html || page);
    await p.evaluate(`window.__cfg=${JSON.stringify(Object.assign({ strength, effects_enabled: false }, extra || {}))};window.__msgs=[];
      window.chrome={storage:{local:{get:async()=>({settings:{strength:window.__cfg.strength}})},onChanged:{addListener(f){window.__fire=f}}},
      runtime:{sendMessage:async m=>{window.__msgs.push(m);return m.type==='config'?window.__cfg:undefined}}};`);
    await p.evaluate(o.code || src); await p.waitForTimeout(o.wait || 250);
    return p;
  };
  let p = await open('low');
  ok(await cs(p, 'b', 'borderTopLeftRadius') === '8px' && await cs(p, 'b', 'borderTopStyle') === 'solid', 'low: buttons keep their shape (round corners, thin solid border)');
  ok((await cs(p, 'b', 'fontFamily')).includes('Times') && await cs(p, 'b', 'color') === 'rgb(0, 0, 0)', 'low: 90s font and black text');
  ok(await p.evaluate(() => getComputedStyle(document.body).backgroundColor) === 'rgb(192, 192, 192)' && await cs(p, 'na', 'color') === 'rgb(0, 0, 238)', 'low: grey page, blue links');
  ok(await cs(p, 'h1', 'fontSize') === '72px' && await cs(p, 'im', 'borderTopLeftRadius') === '50%', 'low: heading size and round images untouched');
  ok(await cs(p, 'b', 'backgroundColor') === GREY, 'low: buttons have a grey face (' + await cs(p, 'b', 'backgroundColor') + ')');
  await p.close();
  p = await open('medium');
  ok(await cs(p, 'b', 'borderTopLeftRadius') === '0px' && await cs(p, 'b', 'borderTopStyle') === 'outset', 'medium: square outset buttons');
  ok(await cs(p, 'i', 'borderTopStyle') === 'inset', 'medium: inset text boxes');
  ok(await cs(p, 'h1', 'fontSize') === '72px' && await cs(p, 'im', 'borderTopLeftRadius') === '50%' && await cs(p, 'hd', 'position') === 'fixed', 'medium: structure untouched (heading size, round image, fixed header)');
  ok(await cs(p, 'b', 'backgroundColor') === GREY && await cs(p, 'ab', 'backgroundColor') === GREY && (await cs(p, 'b', 'fontFamily')).startsWith('Arial') && await cs(p, 'b', 'fontSize') === '13px',
    'medium: buttons have a grey face and a 13px Arial label (' + await cs(p, 'b', 'backgroundColor') + ', ' + await cs(p, 'b', 'fontFamily') + ')');
  ok(await cs(p, 'ab', 'color') === 'rgb(0, 0, 0)', 'medium: a link with role=button has black text, as in 1.1 (got ' + await cs(p, 'ab', 'color') + ')');
  await p.close();
  // Medium must look like 1.1 (commit 300035d), decorations off in both: every computed property of every element on a page without buttons,
  // and the button properties that were right in 1.1. The button face and label font differ on purpose.
  let v11 = null;
  try { v11 = require('child_process').execFileSync('git', ['show', '300035d:content.js'], { cwd: dir, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) {}
  if (v11) {
    const noFx = { effects: Object.fromEntries(Object.keys(CAT).map(k => [k, false])) };
    const snap = async code => {
      const q = await open('medium', noFx, { code, html: page.replace(/<button[\s\S]*?<\/button>\s*<a id=ab[\s\S]*?<\/a>/, '') });
      const s = await q.evaluate(() => [...document.body.querySelectorAll('*')].map(e => { const c = getComputedStyle(e); return (e.id || e.tagName) + '|' + [...c].map(k => k + ':' + c.getPropertyValue(k)).join(';'); }));
      await q.close(); return s;
    };
    const was = await snap(v11), now = await snap(src);
    const differs = was.filter((x, i) => x !== now[i]).map(x => x.split('|')[0]);
    ok(was.length > 10 && differs.length === 0, 'medium: every element except buttons computes the same styles as 1.1 (differs: ' + differs.join(', ') + ')');
    const btn = async code => { const q = await open('medium', noFx, { code }); const s = [];
      for (const id of ['b', 'ab']) for (const k of ['color', 'borderTopStyle', 'borderTopWidth', 'borderTopColor', 'paddingLeft', 'fontSize', 'cursor', 'textDecorationLine', 'display']) s.push(id + '.' + k + ':' + await cs(q, id, k));
      await q.close(); return s; };
    const bw = await btn(v11), bn = await btn(src);
    ok(same(bw, bn), 'medium: button colour, border, padding, size and cursor match 1.1 (differs: ' + bn.filter(x => !bw.includes(x)).join(', ') + ')');
  } else console.log('  info 1.1 baseline (commit 300035d) is not in this clone: comparison skipped');
  p = await open('high');
  ok(await cs(p, 'h1', 'fontSize') === '32px' && await cs(p, 'h1', 'textAlign') === 'center', 'high: small centered main heading');
  ok(await cs(p, 'im', 'borderTopLeftRadius') === '0px', 'high: square images');
  ok(await cs(p, 'li', 'listStyleType') === 'disc', 'high: list bullets back');
  ok(await cs(p, 's2', 'borderTopStyle') === 'groove' && await cs(p, 'ft', 'textAlign') === 'center' && await cs(p, 'h2', 'borderBottomStyle') === 'groove', 'high: rules between sections, under h2, centered footer');
  ok((await cs(p, 'na', 'content', '::before')).includes('[') , 'high: bracketed nav links');
  ok(await cs(p, 'lim', 'outlineStyle') === 'solid', 'high: linked images get a link-coloured border');
  ok(await p.evaluate(() => document.getElementById('hd').hasAttribute('data-dus-unstick')) && await cs(p, 'hd', 'position') === 'absolute', 'high: fixed top bar scrolls away');
  await p.evaluate(() => document.getElementById('b').click === undefined);
  // live settings change: high -> low
  await p.evaluate(() => { window.__cfg.strength = 'low'; window.__fire({ settings: { newValue: { strength: 'low' } } }); });
  await p.waitForTimeout(250);
  ok(await cs(p, 'h1', 'fontSize') === '72px' && await cs(p, 'b', 'borderTopLeftRadius') === '8px' && await cs(p, 'hd', 'position') === 'fixed' && !(await p.evaluate(() => document.getElementById('hd').hasAttribute('data-dus-unstick'))), 'saving settings re-translates open pages (high to low undoes everything)');
  ok((await p.evaluate(() => document.querySelectorAll('[data-dus-list],[data-dus-unstick]').length)) === 0 && await cs(p, 'li', 'listStyleType') === 'none', 'high to low removes the list and top bar tags');
  ok((await p.evaluate(() => document.adoptedStyleSheets.length)) === 2, 'still exactly 2 sheets after a live change');
  ok(!(await p.evaluate(() => window.__msgs.some(m => m.type === 'picks'))) && (await p.evaluate(() => document.querySelectorAll('[data-dus]').length)) === 0, 'decorations off: nothing picked, nothing added');
  await p.evaluate(() => window.__fire({ off: { newValue: true } })); await p.waitForTimeout(100);
  ok((await p.evaluate(() => document.adoptedStyleSheets.length)) === 0, 'toolbar off still removes everything');
  ok(p.__errs.length === 0, 'no page errors: ' + p.__errs.join('; '));
  await p.close();
  // ---------- buttons of every kind ----------
  const btnPage = `<html><head><style>.brand{background:#06f!important;font-family:Inter,sans-serif!important}</style></head><body>
    <button id=k1 class=brand><span id=k1s style="font-family:Inter">Buy</span></button>
    <select id=k2><option>one</option></select><input id=k3 type=submit value=Send><div id=k4 role=button tabindex=0 style="display:inline-block">Div button</div>
    <button id=k5 disabled style="cursor:not-allowed">Off</button>
    <button id=k6 aria-label=Search><i id=k6i class="fa fa-search" style="font-family:FontAwesome">x</i></button>
    <button id=k7><code id=k7c>npm i</code></button>
    <div style="position:relative;width:400px;height:200px"><p id=under style="margin:0">Card text</p><button id=k8 style="position:absolute;inset:0"><span>Open</span></button></div>
    <div style="position:relative;width:400px;height:200px"><button id=k9 style="position:absolute;top:8px;right:8px;height:30px">Close</button></div></body></html>`;
  p = await open('medium', null, { html: btnPage });
  for (const [id, what] of [['k1', 'a button the site colours with !important'], ['k2', 'a select'], ['k3', 'a submit input'], ['k4', 'a div with role=button'], ['k5', 'a disabled button']])
    ok(await cs(p, id, 'backgroundColor') === GREY && (await cs(p, id, 'fontFamily')).startsWith('Arial'), `medium: ${what} gets the grey face and Arial (${await cs(p, id, 'backgroundColor')}, ${await cs(p, id, 'fontFamily')})`);
  ok((await cs(p, 'k1s', 'fontFamily')).startsWith('Arial') && await cs(p, 'k1s', 'backgroundColor') === CLEAR, 'medium: a label inside a child element is Arial too (' + await cs(p, 'k1s', 'fontFamily') + ')');
  ok(await cs(p, 'k6i', 'fontFamily') === 'FontAwesome' && (await cs(p, 'k7c', 'fontFamily')).includes('Courier'), 'medium: icon fonts and code inside buttons keep their font');
  ok(await cs(p, 'k5', 'cursor') === 'not-allowed', 'medium: a disabled button keeps the cursor the site gave it');
  ok(await cs(p, 'k8', 'backgroundColor') === CLEAR, 'medium: a big button laid over a card stays see-through, so the card can be read (' + await cs(p, 'k8', 'backgroundColor') + ')');
  ok(await cs(p, 'k9', 'backgroundColor') === CLEAR, 'medium: a small button placed over a card stays see-through (' + await cs(p, 'k9', 'backgroundColor') + ')');
  await p.hover('#k1'); await p.mouse.down();
  ok(await cs(p, 'k1', 'borderTopStyle') === 'inset', 'medium: a pressed button still flips its border');
  await p.mouse.up();
  await p.evaluate(() => window.__fire({ off: { newValue: true } })); await p.waitForTimeout(100);
  ok((await p.evaluate(() => document.querySelectorAll('[data-dus-face]').length)) === 0, 'off removes the button tags');
  await p.close();
  // buttons laid over something: a grey face would hide it, so they must stay see-through
  const pic = '<div style="width:300px;height:200px;background:#285">Card text</div>', full = 'width:100%;height:100%';
  const over = { wrapper: `<div style="position:relative;width:300px">${pic}<div style="position:absolute;inset:0"><button class=t style="${full}"><b>Open</b></button></div></div>`,
    grid: `<div style="display:grid;width:300px"><div style="grid-area:1/1">${pic}</div><button class=t style="grid-area:1/1"><b>Open</b></button></div>`,
    margin: `<div>${pic}<button class=t style="width:300px;height:200px;margin-top:-200px;position:relative"><b>Open</b></button></div>`,
    row: `<div style="position:relative;width:300px;height:56px"><p style="margin:0">Row text</p><button class=t style="position:absolute;inset:0"><b>Open</b></button></div>`,
    behind: `<div class=t role=button style="position:relative;width:300px;height:200px"><img width=300 height=200 src="${GIF}" style="position:absolute;inset:0;z-index:-1"><b>Card</b></div>`,
    segment: `<div style="position:relative;display:flex;width:200px"><i style="position:absolute;left:0;top:0;width:100px;height:32px;outline:1px solid red"></i><button class=t style="position:relative;width:100px;height:32px"><b>Day</b></button><button style="position:relative;width:100px;height:32px"><b>Week</b></button></div>`,
    rowText: `<div style="position:relative;width:220px;height:40px">Row text<button class=t style="position:absolute;inset:0"><b>Open</b></button></div>`,
    thumb: `<div style="position:relative;width:64px;height:48px"><img width=64 height=48 src="${GIF}"><div style="position:absolute;inset:0"><button class=t style="${full}"><b>+</b></button></div></div>`,
    late: `<div style="position:relative;width:300px">${pic}<button class=t id=late style="display:none;position:absolute;inset:0"><b>Open</b></button></div><script>setTimeout(()=>{document.getElementById('late').style.display='block'},400)</script>` };
  for (const [name, h] of Object.entries(over)) {
    p = await open('medium', null, { html: `<html><body>${h}</body></html>`, wait: name === 'late' ? 600 : 200 });
    const face = await p.evaluate(() => getComputedStyle(document.querySelector('.t')).backgroundColor);
    ok(face === CLEAR, `medium: a button laid over something stays see-through: ${name} (${face})`);
    await p.close();
  }

  p = await open('medium', null, { html: '<html><body><div>' + '<button class=t>Go</button><i>x</i>'.repeat(600) + '</div></body></html>' });
  ok((await p.evaluate(() => document.querySelectorAll('[data-dus-face]').length)) === 0, 'medium: a parent with hundreds of neighbours is skipped, so the check stays fast');
  await p.close();

  // ---------- menus and popups the site draws solid must stay solid ----------
  const panelPage = `<html><head><style>.menu{position:absolute;top:20px;left:0;width:200px}#p1{background:#fff;transition:background-color 1s}#p3{background:linear-gradient(#fff,#eee)}</style></head><body><p>Page text under the menus</p>
    <div id=p1 class=menu style="display:none"><a href="#1">Menu link</a></div>
    <div class=menu id=p2w><div id=p2 style="background:#123"><b id=p2i style="background:#456">Inner panel</b><div id=p2s class=menu style="left:200px;background:#eee">Submenu</div></div></div>
    <div id=p3 class=menu><b>Gradient</b></div>
    <div id=p4 class=menu style="background:rgba(0,0,0,.5)"><b>Dim layer</b></div>
    <div id=p5 class=menu><b>No background</b></div>
    <div id=p6 class=menu style="background:linear-gradient(transparent,#000)"><b>Photo caption shade</b></div>
    <div id=p7 class=menu style="background:url(${GIF})"><b>Picture</b></div>
    <div id=p8 style="background:#fff"><b>In the page flow</b></div>
    <input id=s1 type=search style="padding:10px 12px 10px 48px"><div id=box></div></body></html>`;
  const bgOf = (q, id) => cs(q, id, 'backgroundColor');
  for (const s of ['low', 'medium', 'high']) {
    p = await open(s, null, { html: panelPage });
    ok(await bgOf(p, 'p1') === GREY && await bgOf(p, 'p2') === GREY && await bgOf(p, 'p2s') === GREY && await bgOf(p, 'p3') === GREY, `${s}: menus the site draws solid are solid grey (${await bgOf(p, 'p1')}, ${await bgOf(p, 'p2')}, submenu ${await bgOf(p, 'p2s')}, ${await bgOf(p, 'p3')})`);
    const clear = []; for (const id of ['p2w', 'p2i', 'p4', 'p5', 'p6', 'p7', 'p8']) if (await bgOf(p, id) !== CLEAR) clear.push(id);
    ok(clear.length === 0, `${s}: layers that let the page show through stay see-through (grey: ${clear.join(', ')})`);
    await p.close();
  }
  p = await open('medium', null, { html: panelPage });
  await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = '<ul id=late1 style="position:absolute;top:0;background:#fff"><li>Suggestion</li></ul>'; document.getElementById('box').append(d); });
  await p.waitForTimeout(100);
  ok(await bgOf(p, 'late1') === GREY, 'medium: a menu added to the page later is solid too (' + await bgOf(p, 'late1') + ')');
  await p.evaluate(() => { const w = document.createElement('div'); w.id = 'late2'; w.style.cssText = 'position:absolute;top:0'; document.body.append(w); });
  await p.waitForTimeout(100);
  await p.evaluate(() => { document.getElementById('late2').innerHTML = '<div><div><div><div><div id=late3 style="background:#fff">Chat</div></div></div></div></div>'; });
  await p.waitForTimeout(100);
  ok(await bgOf(p, 'late3') === GREY, 'medium: content filled into an empty popup later is solid too (' + await bgOf(p, 'late3') + ')');
  ok(await cs(p, 's1', 'paddingLeft') === '48px' && await cs(p, 's1', 'paddingRight') === '12px' && await cs(p, 's1', 'paddingTop') === '2px', 'medium: a search box keeps its side spacing, so an icon does not cover the text (' + await cs(p, 's1', 'padding') + ')');
  await p.evaluate(() => window.__fire({ off: { newValue: true } })); await p.waitForTimeout(100);
  await p.evaluate(() => { document.getElementById('box').innerHTML = '<div style="position:absolute;background:#fff">After off</div>'; }); await p.waitForTimeout(100);
  ok((await p.evaluate(() => document.querySelectorAll('[data-dus-panel]').length)) === 0 && p.__errs.length === 0, 'off removes the panel tags and stops watching the page');
  await p.close();

  // ---------- solid panels must follow the site, and must not disturb it ----------
  const live = `<html><head><style>.lay{position:fixed;top:0;left:0;right:0;height:200px}.open{background:#fff}#fade{transition:all .3s;background:rgba(0,0,0,.5)}#pop{transition:opacity .4s;opacity:0;background:#fff}#pop.on{opacity:1}</style></head><body><p>Page text</p>
    <div id=o1 class="lay open" style="pointer-events:none"><b>Loading</b></div>
    <div id=line class=lay style="background:linear-gradient(red,red) no-repeat 0 0/100% 3px"><b>Line</b></div>
    <div id=none class=lay style="background:oklch(.5 .1 200 / none)"><b>None</b></div>
    <div id=fade class=lay><b>Dim</b></div><div id=pop class=lay><b>Pop</b></div>
    <div id=vue class=lay style="background:#0a0"><!----></div>
    <div class=lay><form><input name=children></form></div><div id=after class=lay style="background:#fff"><b>After the form</b></div>
    <div id=app style="position:absolute;inset:0;background:#fff;z-index:-1"><main>The page</main></div>
    <input id=digit maxlength=1 style="width:30px;padding:10px"></body></html>`;
  p = await open('low', null, { html: live, wait: 600 });
  ok(await bgOf(p, 'o1') === GREY && await bgOf(p, 'after') === GREY, 'low: a solid layer is grey, also after a form with a field named children (' + await bgOf(p, 'o1') + ', ' + await bgOf(p, 'after') + ')');
  ok(await bgOf(p, 'line') === CLEAR && await bgOf(p, 'none') === CLEAR, 'low: a thin gradient line and a colour with no alpha are not solid (' + await bgOf(p, 'line') + ', ' + await bgOf(p, 'none') + ')');
  ok(await bgOf(p, 'app') === CLEAR, 'low: the layer that holds the main page is not a popup, so page patterns show (' + await bgOf(p, 'app') + ')');
  ok(await bgOf(p, 'vue') === 'rgb(0, 170, 0)', 'low: an element that holds only a comment keeps its colour (' + await bgOf(p, 'vue') + ')');
  await p.evaluate(() => { document.getElementById('o1').classList.remove('open'); }); await p.waitForTimeout(100);
  ok(await bgOf(p, 'o1') === CLEAR, 'low: a layer the site makes see-through again loses its grey (' + await bgOf(p, 'o1') + ')');
  await p.evaluate(() => { document.getElementById('o1').classList.add('open'); }); await p.waitForTimeout(100);
  ok(await bgOf(p, 'o1') === GREY, 'low: and gets it back when the site makes it solid again');
  await p.evaluate(() => { window.__ev = []; for (const t of ['transitionrun', 'transitionend', 'transitioncancel']) document.addEventListener(t, e => window.__ev.push(e.target.id + ':' + t), true);
    document.getElementById('pop').classList.add('on'); setTimeout(() => document.getElementById('pop').append(document.createElement('i')), 100); });
  await p.waitForTimeout(2300); // covers the passes at 0.8s and 2.5s
  const ev = await p.evaluate(() => window.__ev);
  ok(ev.includes('pop:transitionend') && !ev.some(x => x.endsWith('transitioncancel')) && !ev.some(x => x.startsWith('fade')), 'low: the site\'s own transitions run to the end and none are started (' + [...new Set(ev)].join(', ') + ')');
  ok(await bgOf(p, 'pop') === GREY, 'low: a popup that fades in is solid when it is open');
  const loops = await p.evaluate(async () => { let n = 0; const b = document.querySelector('#fade b'); const mo = new MutationObserver(() => { if (++n < 500) b.textContent = 'n' + n; }); mo.observe(document.body, { attributes: true, subtree: true });
    b.textContent = 'start'; const i = document.createElement('i'); i.textContent = 'x'; b.parentElement.append(i); await new Promise(r => setTimeout(r, 1000)); mo.disconnect(); return n; });
  ok(loops < 10, 'low: a page that rewrites a layer whenever an attribute changes does not loop (' + loops + ' calls)');
  ok((await p.evaluate(() => document.querySelectorAll('[data-dus-still],[data-dus-panel=probe]').length)) === 0 && p.__errs.length === 0, 'low: no test marks are left behind ' + p.__errs.join('; '));
  await p.close();
  // however the site clears a solid layer, the grey must go: it would hide the page
  const clearing = `<html><head><style>.c{position:fixed;inset:0;pointer-events:none}.c.a,.c[data-state=open],body[data-m=on] .v,.open~.s,:checked~.k{background:#fff}.w{background:var(--b,#fff)}@keyframes out{to{background:transparent}}.x{background:#fff}.x.go{animation:out .2s forwards}
    .long{background:#fff;transition:transform 60s}</style></head><body data-m=on><p>Page</p><i class=open id=sib></i><input type=checkbox id=chk checked>
    <div id=c1 class=c data-state=open><b>1</b></div><div id=c2 class="c v"><b>2</b></div><div id=c3 class="c s"><b>3</b></div><div id=c4 class="c k"><b>4</b></div><div id=c5 class="c w"><b>5</b></div><div id=c6 class="c x"><b>6</b></div><div id=c7 class="c a"><b>7</b></div>
    <div id=c8 class="c long"><b>8</b></div><div class=c><div id=d1 class=dd><b>Menu</b></div></div><style>.dd.show{background:#fff}</style></body></html>`;
  p = await open('low', null, { html: clearing, wait: 2800 });
  const ids = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'], greys = async () => { const r = []; for (const id of ids) if (await bgOf(p, id) === GREY) r.push(id); return r.join(','); };
  const atFirst = await greys();
  await p.evaluate(() => { const $ = i => document.getElementById(i); $('c1').dataset.state = 'closed'; document.body.dataset.m = 'off'; $('sib').className = ''; $('chk').checked = false; document.documentElement.style.setProperty('--b', 'transparent');
    $('c6').classList.add('go'); $('c7').animate([{ background: '#fff' }, { background: 'transparent' }], { duration: 100, fill: 'forwards' }); $('c8').style.transform = 'translateX(5px)'; setTimeout(() => { $('c8').className = 'c'; }, 50); $('d1').className = 'dd show'; });
  await p.waitForTimeout(1500);
  ok(atFirst === ids.join(',') && await greys() === '', `low: grey goes whichever way the site clears a layer (grey at first: ${atFirst}; left: ${await greys()})`);
  ok(await bgOf(p, 'd1') === GREY, 'low: a menu inside a layer that gets its background from its own class is solid (' + await bgOf(p, 'd1') + ')');
  await p.close();
  p = await open('medium', null, { html: live });
  ok(await cs(p, 'digit', 'paddingLeft') === '2px', 'medium: a one-digit code box keeps room for its digit (' + await cs(p, 'digit', 'padding') + ')');
  await p.close();

  // ---------- layout.unstick must not reveal or move things ----------
  // a tall page with a full-width fixed bar; `where` puts the bar first or last in <body>
  const barPage = (css, where = 'last', bodyCss = '', attrs = '', wrap = b => b) => {
    const bar = wrap(`<header id=hd class="site-fixed" ${attrs} style="position:fixed;left:0;width:100%;height:50px;${css}"><button id=hb>Menu</button></header>`);
    return `<html><body style="margin:0;${bodyCss}">${where === 'first' ? bar : ''}<main id=mn style="padding-top:60px"><h1>Title</h1><p style="height:3000px">tall</p></main>${where === 'last' ? bar : ''}</body></html>`;
  };
  const measure = async (strength, html, scrollTo = 0) => {
    const q = await open(strength, null, { html });
    if (scrollTo) await q.evaluate(y => scrollTo(0, y), scrollTo);
    const r = await rects(q);
    await q.close(); return r;
  };
  const rects = q => q.evaluate(() => Object.fromEntries(['hd', 'mn'].map(id => { const e = document.getElementById(id), b = e.getBoundingClientRect();
    return [id, { docTop: Math.round(b.top + scrollY), viewTop: Math.round(b.top), height: Math.round(b.height), tagged: e.hasAttribute('data-dus-unstick'), pos: getComputedStyle(e).position }]; })));
  let m = await measure('high', barPage('top:-80px'));
  ok(!m.hd.tagged && m.hd.docTop === -80, `high: a bar parked above the screen stays hidden (top ${m.hd.docTop}, tagged ${m.hd.tagged})`);
  m = await measure('high', barPage('top:0;opacity:0'));
  ok(!m.hd.tagged && m.hd.pos === 'fixed', `high: an invisible bar (opacity 0) is left alone (position ${m.hd.pos})`);
  m = await measure('high', barPage('top:0;visibility:hidden'));
  ok(!m.hd.tagged && m.hd.pos === 'fixed', `high: a hidden bar (visibility) is left alone (position ${m.hd.pos})`);
  m = await measure('high', barPage('top:0', 'last'));
  ok(m.hd.tagged && m.hd.docTop === 0, `high: a fixed bar that comes last in the page stays at the top of the page (top ${m.hd.docTop})`);
  m = await measure('high', barPage('top:0', 'last'), 600);
  ok(m.hd.viewTop === -600, `high: that bar scrolls away with the page (after 600px it is at ${m.hd.viewTop})`);
  const medTop = (await measure('medium', barPage('top:0', 'first'))).mn.docTop;
  m = await measure('high', barPage('top:0', 'first'));
  ok(m.hd.tagged && m.mn.docTop === medTop, `high: unsticking a fixed bar moves nothing else (content top ${m.mn.docTop}, at medium ${medTop})`);
  m = await measure('high', barPage('top:0', 'first', 'overflow:hidden'));
  ok(!m.hd.tagged && m.hd.pos === 'fixed', `high: on a page that cannot scroll the bar is left alone (position ${m.hd.pos})`);
  m = await measure('high', barPage('top:0', 'last', '', 'role=dialog'));
  ok(!m.hd.tagged && m.hd.pos === 'fixed', `high: a dialog at the top is left alone (position ${m.hd.pos})`);
  m = await measure('high', barPage('top:0', 'last', '', '', b => `<div style="position:relative">${b}</div>`));
  ok(!m.hd.tagged && m.hd.viewTop === 0, `high: a fixed bar inside a positioned box lower down is left alone (window top ${m.hd.viewTop}, tagged ${m.hd.tagged})`);
  m = await measure('high', barPage('top:0;position:sticky', 'first'));
  ok(m.hd.tagged && m.hd.pos === 'relative' && m.hd.docTop === 0, `high: a sticky top bar still becomes relative, in place (position ${m.hd.pos}, top ${m.hd.docTop})`);

  // cases where position:absolute would not put the bar where position:fixed had it: the bar must be left fixed
  const tall = '<main id=mn style="padding-top:60px"><h1>Title</h1><p style="height:3000px">tall</p></main>';
  m = await measure('high', `<html><body style="margin:0"><div style="position:relative"><header id=hd class="site-fixed" style="position:fixed;top:0;left:0;width:100%;height:12%"><a href="#m">Menu</a></header>${tall}</div></body></html>`);
  ok(!m.hd.tagged && m.hd.height === 60, `high: a bar with a percentage height inside a positioned box keeps its size (height ${m.hd.height}, tagged ${m.hd.tagged})`);
  m = await measure('high', `<html><body style="margin:0;position:relative">${tall}<header id=hd class="site-fixed" style="position:fixed;left:0;right:0;bottom:calc(100vh - 50px);height:50px">Menu</header></body></html>`);
  ok(!m.hd.tagged && m.hd.docTop === 0, `high: a top bar placed with bottom stays at the top (top ${m.hd.docTop}, tagged ${m.hd.tagged})`);
  m = await measure('high', `<html style="overflow-y:scroll"><body style="margin:0;overflow:hidden"><header id=hd class="site-fixed" style="position:fixed;top:0;left:0;width:100%;height:50px">Menu</header>${tall}</body></html>`);
  ok(m.hd.tagged, `high: body overflow hidden does not count as scroll-locked when html itself scrolls (tagged ${m.hd.tagged})`);
  // the site stops fixing the bar (here: below a breakpoint) after it was tagged
  p = await open('high', null, { html: `<html><head><style>#hd{height:50px}@media(min-width:800px){#hd{position:fixed;top:0;left:0;right:0}#mn{padding-top:50px}}</style></head><body style="margin:0"><header id=hd>Menu</header><main id=mn><p style="height:3000px">tall</p></main></body></html>` });
  const wide = await rects(p);
  await p.setViewportSize({ width: 700, height: 500 }); await p.waitForTimeout(200);
  m = await rects(p);
  ok(wide.hd.tagged && !m.hd.tagged && m.hd.pos === 'static' && m.mn.docTop >= m.hd.height, `high: a bar the site stops fixing is released and the content sits below it (was tagged ${wide.hd.tagged}; now position ${m.hd.pos}, bar height ${m.hd.height}, content top ${m.mn.docTop})`);
  await p.close();

  // a header the site fixes only while the page is scrolled ("affix"): loaded scrolled, then back to the top
  const affix = `<html><head><style>body{margin:0}#hd{height:80px}#hd.site-fixed{position:fixed;top:0;left:0;right:0}</style></head><body>
    <div style="height:100px">promo</div><header id=hd>Site menu</header><main id=mn><p style="margin:0;height:4000px">content</p></main>
    <script>const f=()=>document.getElementById('hd').classList.toggle('site-fixed',scrollY>100);addEventListener('scroll',f);scrollTo(0,1500);f();</script></body></html>`;
  p = await open('high', null, { html: affix, wait: 1000 });
  const affixed = await rects(p);
  await p.evaluate(() => { dispatchEvent(new Event('resize')); scrollTo(0, 0); }); await p.waitForTimeout(200);
  m = await rects(p);
  ok(affixed.hd.pos === 'fixed' && !m.hd.tagged && m.hd.pos === 'static' && m.hd.docTop === 100 && m.mn.docTop >= 180, `high: a header fixed only while scrolled goes back into the page at the top (position ${m.hd.pos}, header top ${m.hd.docTop}, content top ${m.mn.docTop})`);
  await p.close();
  // resize events must not touch the page: a page that watches attributes and fires resize would loop
  p = await open('high', null, { html: barPage('top:0', 'first'), wait: 1000 });
  const writes = await p.evaluate(async () => { let n = 0; new MutationObserver(r => { n += r.length; }).observe(document.body, { attributes: true, subtree: true });
    for (let i = 0; i < 5; i++) { dispatchEvent(new Event('resize')); await new Promise(r => setTimeout(r, 20)); } return n; });
  ok(writes === 0 && (await rects(p)).hd.tagged, `high: resize events change nothing on the page (${writes} attribute writes in 5 resizes)`);
  // the site slides the bar away while scrolling down; a resize event at that moment must not make it stick again
  await p.evaluate(async () => { scrollTo(0, 1500); const h = document.getElementById('hd'); h.style.transform = 'translateY(-100%)'; dispatchEvent(new Event('resize')); await new Promise(r => setTimeout(r, 50)); h.style.transform = ''; });
  m = await rects(p);
  ok(m.hd.tagged && m.hd.docTop === 0, `high: a bar that hides on scroll does not stick again after a resize event (top ${m.hd.docTop})`);
  await p.close();
  // html is locked but body is the scroller, so the page does scroll
  p = await open('high', null, { html: `<html style="overflow:hidden;height:100%"><body style="margin:0;overflow:auto;height:100%"><header id=hd style="position:sticky;top:0;height:50px">Menu</header>${tall}</body></html>` });
  await p.evaluate(() => { document.body.scrollTop = 600; });
  m = await rects(p);
  ok(m.hd.tagged && m.hd.viewTop === -600, `high: a sticky bar scrolls away on a page that scrolls inside body (after 600px it is at ${m.hd.viewTop})`);
  await p.close();
  m = await measure('high', barPage('top:0;bottom:20px;position:sticky', 'first'));
  ok(m.hd.tagged && m.hd.docTop === 0, `high: a sticky bar that also sets bottom is not shifted (top ${m.hd.docTop})`);

  // a second sticky bar below the first one (BBC): it must scroll away too, without moving at the top
  const twoBars = `<html><body style="margin:0"><header style="position:sticky;top:0;height:80px">One</header><nav id=hd style="position:sticky;top:80px;height:40px"><a href="#">Two</a></nav>${tall}</body></html>`;
  m = await measure('high', twoBars);
  ok(m.hd.tagged && m.hd.docTop === 80 && m.mn.docTop === 120, `high: a second sticky bar is unstuck in place (top ${m.hd.docTop}, content top ${m.mn.docTop})`);
  m = await measure('high', twoBars, 600);
  ok(m.hd.viewTop === -520, `high: a second sticky bar scrolls away (after 600px it is at ${m.hd.viewTop})`);

  const stay = { 'under a fixed bar it is held clear of': `<div style="position:fixed;top:0;left:0;right:0;height:60px;z-index:9">Fixed</div><nav id=hd style="position:sticky;top:60px;height:40px">Menu</nav>${tall}`,
    'held lower than its own place': `<nav id=hd style="position:sticky;top:20px;height:40px">Menu</nav>${tall}`,
    'a section heading further down': `<div style="height:300px">Intro</div><article><header id=hd style="position:sticky;top:0;height:40px">Section</header>${tall}</article>` };
  for (const [name, h] of Object.entries(stay)) {
    const at = (await measure('medium', `<html><body style="margin:0">${h}</body></html>`)).hd.docTop;
    m = await measure('high', `<html><body style="margin:0">${h}</body></html>`);
    ok(!m.hd.tagged && m.hd.docTop === at, `high: a sticky bar is left alone: ${name} (top ${m.hd.docTop}, at medium ${at})`);
  }
  m = await measure('high', `<html><body style="margin:0"><header id=hd style="position:sticky;top:-40px;height:90px">Shrinking</header>${tall}</body></html>`, 600);
  ok(m.hd.tagged && m.hd.viewTop === -600, `high: a sticky header with a negative top still scrolls away (after 600px it is at ${m.hd.viewTop})`);

  // ---------- nav.brackets: on the words, on one line, and not around icons ----------
  const navPage = `<html><head><style>nav a.arrow::before{content:"";display:block;border:3px solid}</style></head><body><nav><a id=n1 href="#">Plain</a> <a id=n2 href="#" style="display:block"><div id=n2t><span>1</span> <span>Block</span></div></a>
    <a id=n3 href="#" style="display:inline-flex"><span id=n3t>Flex</span></a> <a id=n4 href="#"><svg width=20 height=20></svg></a> <a id=n5 href="#"><span class="my-icon"></span><span>Saved</span></a>
    <a id=n6 href="#"><div>Title</div><div>Text</div></a> <a id=n7 href="#">Some <b>bold</b></a> <a id=n9 class=arrow href="#">Arrow</a> <a id=n10 href="#" style="display:flex">Inbox<span id=n10t>3</span></a> <a id=n11 href="#"><span class="fa fa-home"></span></a> <a id=n12 class=material-symbols-outlined href="#">home</a><div style="display:none"><a id=n8 href="#"><div id=n8t>Closed menu</div></a></div></nav></body></html>`;
  p = await open('high', null, { html: navPage });
  const br = async id => (await cs(p, id, 'content', '::before')).includes('[') && (await cs(p, id, 'content', '::after')).includes(']');
  const has = [], not = [];
  for (const id of ['n1', 'n2t', 'n3t', 'n7', 'n8t']) if (!await br(id)) has.push(id);
  for (const id of ['n2', 'n3', 'n4', 'n5', 'n6', 'n8', 'n10', 'n10t', 'n11', 'n12']) if (await br(id)) not.push(id);
  if ((await cs(p, 'n9', 'content', '::after')).includes(']')) not.push('n9 (half a pair)');
  ok(has.length === 0, 'high: nav links get brackets around their words (missing: ' + has.join(', ') + ')');
  ok(not.length === 0, 'high: no brackets around icons, cards or outside the line of the words (wrong: ' + not.join(', ') + ')');
  await p.evaluate(() => window.__fire({ off: { newValue: true } })); await p.waitForTimeout(100);
  ok((await p.evaluate(() => document.querySelectorAll('[data-dus-word]').length)) === 0, 'off removes the bracket tags');
  await p.close();

  // ---------- option buttons stay round ----------
  p = await open('medium', null, { html: `<html><body><input id=r1 type=radio style="appearance:none;border-radius:50%"><input type=radio><span id=r2 style="border-radius:50%"></span><label id=r3 style="border-radius:9px">Label</label>
    <div id=r4 role=radio style="border-radius:50%"><i id=r5 style="border-radius:50%"></i></div><input type=radio><input id=r7 style="border-radius:9px"><input id=r6 type=checkbox style="appearance:none;border-radius:4px"></body></html>` });
  const rad = {}; for (const id of ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7']) rad[id] = await cs(p, id, 'borderTopLeftRadius');
  ok(['r1', 'r2', 'r4', 'r5'].every(i => rad[i] === '50%'), 'medium: option buttons stay round, native or drawn (' + JSON.stringify(rad) + ')');
  ok(rad.r3 === '0px' && rad.r6 === '0px' && rad.r7 === '0px', 'medium: labels, tick boxes and text boxes still get square corners');
  await p.close();

  // ---------- list.bullets must leave menus built from lists alone ----------
  const items = css => [1, 2, 3, 4, 5].map(n => `<li ${n === 1 ? 'id=__ID__' : ''} style="${css}"><a href="#${n}">Item ${n}</a></li>`).join('');
  const listPage = `<html><body style="margin:0">
    <ul style="display:flex;list-style:none;margin:0;padding:0">${items('').replace('__ID__', 'flex')}</ul>
    <ul style="display:grid;grid-template-columns:repeat(5,auto);list-style:none;margin:0;padding:0">${items('').replace('__ID__', 'grid')}</ul>
    <ul style="list-style:none;margin:0;padding:0;overflow:hidden">${items('float:left').replace('__ID__', 'float')}</ul>
    <ul style="list-style:none;margin:0;padding:0">${items('display:inline-block').replace('__ID__', 'inline')}</ul>
    <ul style="list-style:none;margin:0;padding:0">${items('').replace('__ID__', 'plain')}</ul>
    <ol style="list-style:none;margin:0;padding:0">${items('').replace('__ID__', 'numbered')}</ol></body></html>`;
  const lists = async strength => {
    const q = await open(strength, null, { html: listPage });
    const r = await q.evaluate(() => Object.fromEntries(['flex', 'grid', 'float', 'inline', 'plain', 'numbered'].map(id => { const e = document.getElementById(id);
      return [id, { type: getComputedStyle(e).listStyleType, width: Math.round(e.getBoundingClientRect().width) }]; })));
    await q.close(); return r;
  };
  const lm = await lists('medium'), lh = await lists('high');
  for (const id of ['flex', 'grid', 'float', 'inline'])
    ok(lh[id].type === 'none' && lh[id].width === lm[id].width, `high: a ${id} menu built from a list gets no bullets and keeps its width (${lh[id].type}, ${lm[id].width}px to ${lh[id].width}px)`);
  ok(lh.plain.type === 'disc' && lh.numbered.type === 'decimal', `high: plain lists still get bullets and numbers back (${lh.plain.type}, ${lh.numbered.type})`);
  // a list that turns into a flex menu after the first pass (a page script at 300ms)
  p = await open('high', null, { wait: 1100, html: `<html><body><ul id=late style="list-style:none;margin:0;padding:0"><li id=l1><a href="#1">One</a></li><li><a href="#2">Two</a></li></ul>
    <script>setTimeout(() => { document.getElementById('late').style.display = 'flex'; }, 300);</script></body></html>` });
  ok(await cs(p, 'l1', 'listStyleType') === 'none', 'high: a list that becomes a flex menu later loses its bullets again (' + await cs(p, 'l1', 'listStyleType') + ')');
  await p.close();

  // ---------- reduced motion must not switch off the page's own animations ----------
  const motionPage = `<html><head><style>@keyframes rv{to{opacity:1}}</style></head><body><h1 id=mh>Title</h1><h2 id=mh2>Sub</h2><p><b id=mb>bold</b></p>
    <div id=rv style="opacity:0;animation:rv .1s forwards">revealed by an animation</div><p style="height:2000px">tall</p></body></html>`;
  // switch on exactly these decorations, one per category, so each is always picked
  const only = ids => ({ effects_enabled: true, min_effects: 1, max_effects: 9, effects: Object.fromEntries(Object.keys(CAT).map(k => [k, ids.includes(k)])),
    categories: Object.fromEntries(Object.keys(CD).map(c => [c, { chance: 1, max: 1 }])) });
  const anim = (q, id, pseudo) => q.evaluate(([id, pseudo]) => getComputedStyle(document.getElementById(id), pseudo || null).animationName, [id, pseudo]);
  p = await open('medium', null, { html: motionPage, reducedMotion: 'reduce', wait: 500 });
  ok(await cs(p, 'rv', 'opacity') === '1', 'reduced motion, decorations off: content the page reveals with an animation shows (opacity ' + await cs(p, 'rv', 'opacity') + ')');
  await p.close();
  p = await open('medium', only(['h-new', 'l-blinkbold', 'b-ticker']), { html: motionPage, reducedMotion: 'reduce', wait: 500 });
  ok(await cs(p, 'rv', 'opacity') === '1', 'reduced motion, decorations on: the page animation still runs (opacity ' + await cs(p, 'rv', 'opacity') + ')');
  ok((await cs(p, 'mh', 'content', '::after')).includes('NEW') && await anim(p, 'mh', '::after') === 'none' && await anim(p, 'mb') === 'none',
    'reduced motion: decorations on page elements show but do not blink (NEW! ' + await anim(p, 'mh', '::after') + ', bold ' + await anim(p, 'mb') + ')');
  ok(await p.evaluate(() => { const t = document.querySelector('[data-dus] span'); return !!t && getComputedStyle(t).animationName === 'none'; }), 'reduced motion: the marquee does not move');
  await p.close();
  // h-wobble and h-cursor share a category, so each gets its own page to be sure it is picked
  p = await open('medium', only(['h-wobble']), { html: motionPage, reducedMotion: 'reduce', wait: 300 });
  ok(await anim(p, 'mh') === 'none', 'reduced motion: headings do not wobble (' + await anim(p, 'mh') + ')');
  await p.close();
  p = await open('medium', only(['h-cursor']), { html: motionPage, reducedMotion: 'reduce', wait: 300 });
  ok((await cs(p, 'mh2', 'content', '::after')).includes('_') && await anim(p, 'mh2', '::after') === 'none', 'reduced motion: the heading cursor shows but does not blink (' + await anim(p, 'mh2', '::after') + ')');
  await p.close();
  p = await open('medium', only(['h-new', 'l-blinkbold']), { html: motionPage, wait: 300 });
  ok(await anim(p, 'mh', '::after') === 'dus-blink' && await anim(p, 'mb') === 'dus-blink', 'normal motion: the same decorations still blink');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  ok(await anim(p, 'mh', '::after') === 'none' && await anim(p, 'mb') === 'none', 'reduced motion switched on after load: the blinking stops (' + await anim(p, 'mh', '::after') + ', ' + await anim(p, 'mb') + ')');
  await p.close();
  for (const [fx, id, pseudo, name] of [['h-wobble', 'mh', null, 'dus-wob'], ['h-cursor', 'mh2', '::after', 'dus-blink']]) {
    p = await open('medium', only([fx]), { html: motionPage, wait: 300 });
    const before = await anim(p, id, pseudo);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    ok(before === name && await anim(p, id, pseudo) === 'none', `reduced motion switched on after load: ${fx} stops (${before} to ${await anim(p, id, pseudo)})`);
    await p.close();
  }

  p = await open('medium', { effects_enabled: true, _rev: 77, min_effects: 2, max_effects: 3 });
  ok(await p.evaluate(() => { const m = window.__msgs.find(m => m.type === 'picks'); return !!m && m.rev === 77 && m.picks.length >= 2 && m.picks.length <= 3; }), 'decorations on: picks respect min/max and carry the settings rev');
  await p.close();

  // ---------- options page ----------
  const openOptions = async (defs, saved) => {
    const o = await b.newPage({ viewport: { width: 900, height: 900 } });
    o.__errs = []; o.on('pageerror', e => o.__errs.push(e.message));
    await o.addInitScript(`window.__saved=${JSON.stringify(saved ? { settings: saved } : {})};window.chrome={runtime:{getManifest:()=>({name:'Test Name'}),sendMessage:async m=>m.type==='defaults'?${JSON.stringify(defs)}:undefined},
      storage:{onChanged:{addListener(f){window.__fire=f}},local:{get:async()=>({settings:window.__saved.settings}),set:async o=>{Object.assign(window.__saved,o)},remove:async k=>{delete window.__saved[k];window.__removed=true}}}};`);
    await o.goto('file://' + dir + 'options.html'); await o.waitForTimeout(300);
    return o;
  };
  const savedKeys = o => o.evaluate(() => Object.keys(window.__saved.settings || {}).sort().join(','));
  const o = await openOptions(defaults), oerrs = o.__errs;
  ok(await o.title() === 'Test Name settings', 'options page takes its name from the manifest');
  ok((await o.locator('[data-fx]').count()) === 47 && (await o.locator('[data-chance]').count()) === 10 && (await o.locator('[data-tune]').count()) === 6, 'options page shows 47 decorations, 10 categories, 6 tuning numbers');
  ok(await o.locator('[name=strength][value=medium]').isChecked() && await o.locator('#effects_enabled').isChecked(), 'options page starts from the yaml defaults');
  await o.locator('[name=strength][value=high]').check(); await o.waitForTimeout(100);
  ok(await o.evaluate(() => window.__saved.settings && window.__saved.settings.strength === 'high' && window.__saved.settings._rev > 0), 'picking High saves it');
  ok(await savedKeys(o) === '_rev,strength', 'picking High saves that one value and nothing else (saved: ' + await savedKeys(o) + ')');
  await o.locator('[data-fx="p-pizza"]').uncheck(); await o.locator('#min_effects').fill('9'); await o.locator('#min_effects').blur(); await o.waitForTimeout(100);
  ok(await o.evaluate(() => { const s = window.__saved.settings; return s.effects['p-pizza'] === false && Object.keys(s.effects).length === 1 && s.min_effects === 9 && s.max_effects === 9 && !s.categories && !s.settings; }),
    'effect toggle and counts save, and nothing untouched is saved (max is raised to meet min; saved: ' + await savedKeys(o) + ')');
  await o.locator('[name=strength][value=medium]').check(); await o.waitForTimeout(100);
  ok(!(await savedKeys(o)).split(',').includes('strength'), 'setting a value back to its default removes it from the saved settings');
  // another settings tab saved something: this page must show it and keep it on its own next save
  await o.evaluate(() => { const s = { strength: 'low', effects_enabled: false, _rev: 1 }; window.__saved.settings = s; window.__fire && window.__fire({ settings: { newValue: s } }, 'local'); });
  ok(await o.locator('[name=strength][value=low]').isChecked() && !(await o.locator('#effects_enabled').isChecked()), 'options page shows settings saved by another tab');
  await o.locator('#min_effects').fill('2'); await o.locator('#min_effects').blur(); await o.waitForTimeout(100);
  ok(await o.evaluate(() => { const s = window.__saved.settings; return s.strength === 'low' && s.effects_enabled === false && s.min_effects === 2; }), 'the next save here keeps what the other tab saved');
  await o.locator('#reset').click(); await o.waitForTimeout(100);
  ok(await o.evaluate(() => window.__removed === true && !window.__saved.settings) && await o.locator('[name=strength][value=medium]').isChecked() && await o.locator('[data-fx="p-pizza"]').isChecked(), 'reset clears saved settings and shows defaults');
  ok(oerrs.length === 0, 'options page has no errors: ' + oerrs.join('; '));
  await o.close();
  // a hand-edited effects.yaml with values the controls cannot show exactly: one click must not rewrite them
  const edited = JSON.parse(JSON.stringify(defaults));
  edited.max_effects = 30;
  edited.categories = Object.assign({}, edited.categories); edited.categories.Fonts = Object.assign({}, edited.categories.Fonts, { chance: 0.33 });
  edited.settings = Object.assign({}, edited.settings, { counter_max: 5000000 });
  const o2 = await openOptions(edited);
  ok(await o2.locator('[data-chance="Fonts"]').inputValue() === '33', 'a chance of 0.33 in effects.yaml shows as 33%, not rounded to a step (got ' + await o2.locator('[data-chance="Fonts"]').inputValue() + ')');
  await o2.locator('[name=strength][value=high]').check(); await o2.waitForTimeout(100);
  ok(await savedKeys(o2) === '_rev,strength', 'one click does not save or rewrite the other effects.yaml values (saved: ' + await savedKeys(o2) + ')');
  ok(o2.__errs.length === 0, 'options page with an edited yaml has no errors: ' + o2.__errs.join('; '));
  await o2.close();
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
