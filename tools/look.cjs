// Screenshots for a visual review (scale 1): full pages on computer and phone.
// Photos the cloud can't reach (villaniccolai.com mood photos, cdn.shopify.com) are stood in for by local warm-room
// photos so the layout can be judged; every image is loaded before the shot.
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:4321';
const A = '/home/claude/vn-src/assets/';
const list = (process.argv[2] || '').split(',');
const only = process.argv[3] || 'dm';
(async () => {
  const b = await chromium.launch();
  for (const [name, opts] of [['d', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }], ['m', { ...devices['iPhone 13'], deviceScaleFactor: 1 }]]) {
    if (!only.includes(name)) continue;
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    await ctx.route(/villaniccolai\.com\/media\//, (r) => r.fulfill({ path: A + 'vn-os-16967-864.jpg', contentType: 'image/jpeg' }));
    await ctx.route(/cdn\.shopify\.com\/.*\.(jpg|jpeg|png|webp)/i, (r) => r.fulfill({ path: A + 'vn-lb-16942-1080.jpg', contentType: 'image/jpeg' }));
    const p = await ctx.newPage();
    for (const u of list) {
      await p.goto(BASE + u); await p.waitForLoadState('networkidle');
      await p.evaluate(async () => {
        document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; i.decoding = 'sync'; });
        for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
      });
      await p.waitForFunction(() => [...document.querySelectorAll('main img')].every((i) => i.complete && (i.naturalWidth > 0 || !i.getClientRects().length)), null, { timeout: 20000 }).catch(() => console.log('some photos did not load on', u));
      await p.evaluate(async () => { await Promise.all([...document.querySelectorAll('main img')].map((i) => i.decode().catch(() => 0))); window.scrollTo(0, 0); });
      await p.waitForTimeout(700);
      const slug = u.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'home';
      await p.screenshot({ path: `/tmp/pc/look-${slug}-${name}.png`, fullPage: true });
    }
    await ctx.close();
  }
  await b.close();
})();
