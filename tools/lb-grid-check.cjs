const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://localhost:4321';
(async () => {
  const b = await chromium.launch();
  for (const [k, vp] of [['d', { viewport: { width: 1440, height: 900 } }], ['m', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext({ ...vp, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    await ctx.route(/cdn\.shopify\.com|villaniccolai\.com|fonts\.g|klaviyo/, (r) => r.abort());
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('response', (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
    await p.goto(BASE + '/en/pages/lookbook'); await p.waitForLoadState('networkidle');
    // load every grid photo
    await p.evaluate(() => document.querySelectorAll('[data-g-grid] img').forEach((i) => { i.loading = 'eager'; }));
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `/tmp/d14/lbg-${k}.png` });
    await p.screenshot({ path: `/tmp/d14/lbg-${k}-full.png`, fullPage: true });
    const st = await p.evaluate(() => ({ grid: !document.querySelector('[data-g-grid]').hidden, show: !document.querySelector('[data-g-show]').hidden, n: document.querySelectorAll('[data-g-thumb]').length, broken: [...document.querySelectorAll('[data-g-grid] img')].filter((i) => !(i.complete && i.naturalWidth)).length, wide: [...document.querySelectorAll('[data-g-grid] > div > div > div')].filter((c) => c.scrollWidth > c.clientWidth + 1).length, overflowX: document.documentElement.scrollWidth > innerWidth }));
    console.log(k, 'start', JSON.stringify(st));
    await p.click('[data-g-thumb="1"]'); await p.waitForTimeout(800);
    await p.screenshot({ path: `/tmp/d14/lbs-${k}.png` });
    console.log(k, 'open 2', p.url().split('/').pop(), await p.evaluate(() => document.querySelector('[data-g-big]').currentSrc.split('/').pop()));
    const w = vp.viewport.width;
    await p.mouse.click(w * 0.8, 400); await p.waitForTimeout(500);
    console.log(k, 'right half', p.url().split('/').pop());
    await p.click('[data-g-go="-1"]'); await p.waitForTimeout(400);
    console.log(k, 'prev', p.url().split('/').pop());
    await p.click('[data-g-all]'); await p.waitForTimeout(600);
    console.log(k, 'show all', p.url().split('/').pop(), await p.evaluate(() => !document.querySelector('[data-g-grid]').hidden), 'scrollY', await p.evaluate(() => Math.round(scrollY)));
    await p.click('[data-g-thumb="40"]'); await p.waitForTimeout(600);
    await p.goBack(); await p.waitForTimeout(600);
    console.log(k, 'back button', p.url().split('/').pop(), 'grid', await p.evaluate(() => !document.querySelector('[data-g-grid]').hidden), 'scrollY', await p.evaluate(() => Math.round(scrollY)));
    await p.click('[data-g-thumb="1"]'); await p.waitForTimeout(500);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    console.log(k, 'escape', p.url().split('/').pop(), await p.evaluate(() => !document.querySelector('[data-g-grid]').hidden));
    await p.goto(BASE + '/en/pages/lookbook#7'); await p.waitForTimeout(800);
    console.log(k, 'direct #7', await p.evaluate(() => !document.querySelector('[data-g-show]').hidden), await p.evaluate(() => document.querySelector('[data-g-big]').currentSrc.split('/').pop()));
    console.log(k, 'errors', JSON.stringify(errs));
    await ctx.close();
  }
  await b.close();
})();
