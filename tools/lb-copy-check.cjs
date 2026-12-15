// Lookbook grid vs Moses's picture of 15 Dec (project file lookbook/reference-grid-15dec.jpg): full-page shots of the
// grid at 1366 px and on a phone, and each photo's box (left, top, width, height in vw) to compare with the picture.
// node lb-copy-check.cjs  → /tmp/d14/lbc-*.png and one line per photo
const { chromium } = require('playwright');
const OUT = '/tmp/d14';
(async () => {
  const b = await chromium.launch();
  for (const [name, vp, mobile] of [['d', { width: 1366, height: 600 }, false], ['m', { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', String(Date.now())); localStorage.setItem('vn.cookies', 'all'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    await ctx.route(/cdn\.shopify\.com|villaniccolai\.com|fonts\.g|klaviyo/, (r) => r.abort());
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:4321/en/pages/lookbook'); await p.waitForTimeout(800);
    // load every lazy photo
    await p.evaluate(async () => { for (const im of document.querySelectorAll('[data-g-grid] img')) { im.loading = 'eager'; } });
    await p.waitForLoadState('networkidle');
    // scroll through once, so every photo has faded in
    for (let y = 0; y < 40; y++) { await p.mouse.wheel(0, vp.height * 0.8); await p.waitForTimeout(120); }
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(900);
    const boxes = await p.evaluate(() => {
      const vw = innerWidth / 100, g = document.querySelector('[data-g-grid]').getBoundingClientRect();
      return [...document.querySelectorAll('[data-g-grid] img')].map((im) => {
        const r = im.getBoundingClientRect();
        return { src: im.getAttribute('src').split('/').pop().split('?')[0], x: +(r.left / vw).toFixed(1), y: +((r.top - g.top) / vw).toFixed(1), w: +(r.width / vw).toFixed(1), h: +(r.height / vw).toFixed(1), ok: im.complete && im.naturalWidth > 0 };
      });
    });
    boxes.forEach((x) => console.log(name, JSON.stringify(x)));
    const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    console.log(name, 'photos', boxes.length, 'broken', boxes.filter((x) => !x.ok).length, 'sideways overflow', over, 'errors', JSON.stringify(errs));
    const grid = await p.$('[data-g-grid]');
    await grid.screenshot({ path: `${OUT}/lbc-${name}.png` });
    await ctx.close();
  }
  await b.close();
})();
