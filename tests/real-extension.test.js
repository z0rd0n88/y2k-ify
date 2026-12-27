// Loads the real extension in Chromium (not a mock) and checks the settings page drives a real page.
const { chromium } = require('playwright');
const http = require('http');
const dir = require('path').join(__dirname, '..');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const html = `<html><head><title>T</title></head><body><header id=hd style="position:fixed;top:0;left:0;width:100%;height:40px"><nav><a href="#a">Home</a></nav></header>
<h1 id=h1 style="font-size:72px;margin-top:60px">Big</h1><button id=b style="border-radius:8px">Go</button><p style="height:1500px">x</p></body></html>`;
const cs = (p, id, prop) => p.evaluate(([id, prop]) => getComputedStyle(document.getElementById(id))[prop], [id, prop]);

(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(html); }).listen(0);
  const url = 'http://localhost:' + srv.address().port + '/';
  const ctx = await chromium.launchPersistentContext('', { headless: false, args: ['--headless=new', `--disable-extensions-except=${dir}`, `--load-extension=${dir}`] });
  try {
    let sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 15000 });
    const id = sw.url().split('/')[2];
    ok(!!id, 'extension loaded, service worker running');
    const p = await ctx.newPage(); await p.goto(url); await p.waitForTimeout(800);
    ok(await cs(p, 'b', 'borderTopStyle') === 'outset' && await cs(p, 'h1', 'fontSize') === '72px', 'default (medium) applies on a real page');
    const o = await ctx.newPage(); const errs = []; o.on('pageerror', e => errs.push(e.message));
    await o.goto(`chrome-extension://${id}/options.html`); await o.waitForTimeout(600);
    ok((await o.locator('[data-fx]').count()) === 47 && await o.locator('[name=strength][value=medium]').isChecked(), 'real options page loads with defaults: ' + await o.title());
    await o.locator('[name=strength][value=high]').check(); await p.waitForTimeout(900);
    ok(await cs(p, 'h1', 'fontSize') === '32px' && await cs(p, 'hd', 'position') === 'absolute', 'picking High re-translates the already open tab');
    await o.locator('[name=strength][value=low]').check(); await p.waitForTimeout(700);
    ok(await cs(p, 'h1', 'fontSize') === '72px' && await cs(p, 'b', 'borderTopLeftRadius') === '8px' && await cs(p, 'hd', 'position') === 'fixed', 'picking Low undoes it live');
    await o.locator('#effects_enabled').uncheck(); await p.waitForTimeout(700);
    ok((await p.evaluate(() => document.querySelectorAll('[data-dus]').length)) === 0, 'decorations off: none on the page');
    await p.reload(); await p.waitForTimeout(800);
    ok(await cs(p, 'b', 'borderTopLeftRadius') === '8px' && (await p.evaluate(() => document.body && getComputedStyle(document.body).backgroundColor)) === 'rgb(192, 192, 192)', 'saved strength survives a reload');
    await o.locator('#reset').click(); await p.waitForTimeout(800);
    ok(await cs(p, 'b', 'borderTopStyle') === 'outset', 'reset goes back to medium on the open tab');
    // two settings tabs: a change made in one must show in the other, or the other saves its stale form over it
    const o2 = await ctx.newPage(); await o2.goto(`chrome-extension://${id}/options.html`); await o2.waitForTimeout(600);
    await o.locator('[name=strength][value=high]').check(); await o.waitForTimeout(300);
    await o.locator('[data-fx="p-pizza"]').uncheck(); await o2.waitForTimeout(600);
    ok(await o2.locator('[name=strength][value=high]').isChecked() && !(await o2.locator('[data-fx="p-pizza"]').isChecked()), 'a second settings tab follows changes made in the first');
    await o2.locator('#effects_enabled').uncheck(); await o2.waitForTimeout(600);
    const st = await o2.evaluate(async () => (await chrome.storage.local.get('settings')).settings || {});
    ok(st.strength === 'high' && st.effects_enabled === false && !!st.effects && st.effects['p-pizza'] === false,
      'saving in the second tab keeps what the first tab saved (stored: ' + JSON.stringify({ strength: st.strength, effects_enabled: st.effects_enabled, effects: st.effects }) + ')');
    ok(errs.length === 0, 'no errors on the options page: ' + errs.join('; '));
  } catch (e) { ok(false, 'real-extension run failed: ' + e.message.split('\n')[0]); }
  await ctx.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
