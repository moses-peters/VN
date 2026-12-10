const { chromium } = require('playwright');
const pages = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  for (const spec of pages) {
    const [name, lov, thm, w] = spec.split('|');
    const width = Number(w || 1440);
    for (const [tag, url] of [['lovable', 'http://127.0.0.1:5173' + lov], ['theme', 'http://127.0.0.1:4321' + thm]]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errs = [];
      page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errs.push(m.text()); });
      page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
      await page.route(/cdn\.shopify\.com|villaniccolai\.com|fonts\.g/, (r) => r.abort());
      await page.goto(url, { waitUntil: 'load', timeout: 30000 }).catch((e) => errs.push('GOTO ' + e.message));
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `/tmp/shots/${name}-${width}-${tag}.png`, fullPage: true });
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      console.log(name, width, tag, 'height', h, errs.length ? 'ERRORS: ' + errs.join(' | ') : '');
      await ctx.close();
    }
  }
  await browser.close();
})();
