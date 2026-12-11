// Screenshots for a visual review (scale 1): full pages on computer and phone.
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:4321';
const list = (process.argv[2] || '').split(',');
(async () => {
  const b = await chromium.launch();
  for (const [name, opts] of [['d', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }], ['m', { ...devices['iPhone 13'], deviceScaleFactor: 1 }]]) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    const p = await ctx.newPage();
    for (const u of list) {
      await p.goto(BASE + u); await p.waitForLoadState('networkidle');
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
      await p.waitForTimeout(600);
      const slug = u.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'home';
      await p.screenshot({ path: `/tmp/pc/look-${slug}-${name}.png`, fullPage: true });
    }
    await ctx.close();
  }
  await b.close();
})();
