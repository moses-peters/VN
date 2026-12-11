// Every theme-asset photo on a page loads once scrolled to (computer and phone).
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:4321';
const list = (process.argv[2] || '/en/pages/about-us').split(',');
(async () => {
  const b = await chromium.launch();
  for (const [name, opts] of [['d', { viewport: { width: 1440, height: 900 } }], ['m', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    const p = await ctx.newPage();
    for (const u of list) {
      await p.goto(BASE + u); await p.waitForLoadState('networkidle');
      const res = [];
      const imgs = await p.$$('main img');
      for (const im of imgs) {
        const src = await im.getAttribute('src');
        if (!src || !src.includes('/assets/')) continue;
        const vis = await im.evaluate((e) => !!(e.offsetParent || e.getClientRects().length));
        if (!vis) { res.push('hidden ' + src.split('/').pop()); continue; }
        await im.scrollIntoViewIfNeeded().catch(() => {});
        await p.waitForTimeout(250);
        const ok = await im.evaluate((e) => e.complete && e.naturalWidth > 0);
        if (!ok) { await p.waitForTimeout(1200); }
        const ok2 = await im.evaluate((e) => (e.complete && e.naturalWidth > 0) + ' ' + (e.currentSrc || '').split('/').pop());
        res.push(ok2);
      }
      console.log(name, u, res.length, 'not loaded:', JSON.stringify(res.filter((r) => !r.startsWith('true') && !r.startsWith('hidden'))));
    }
    await ctx.close();
  }
  await b.close();
})();
