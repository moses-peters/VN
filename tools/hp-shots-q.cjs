// One screenshot per homepage layer (computer 1440x900 and phone), for a visual review.
const { chromium, devices } = require('playwright');
const A = '/home/claude/vn-src/assets/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  for (const [name, opts, n] of [['d', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, 6], ['m', { ...devices['iPhone 13'], deviceScaleFactor: 1 }, 7]]) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies', 'all'); } catch (e) {} });
    await ctx.route(/cdn\.shopify\.com\/.*\.(jpg|jpeg|png|webp)/i, (r) => r.fulfill({ path: A + 'vn-lb-16942-1080.jpg', contentType: 'image/jpeg' }));
    const p = await ctx.newPage();
    await p.goto('http://localhost:4321/en' + (process.argv[2] || '')); await p.waitForLoadState('networkidle');
    await p.evaluate(async () => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); });
    await sleep(800);
    for (let i = 0; i < n; i++) {
      if (i) { await p.keyboard.press('ArrowDown'); await sleep(1400); }
      const info = await p.evaluate(() => { const l = document.querySelector('.hp-layer.is-on'); const im = l && l.querySelector('img'); return im ? (im.currentSrc || '').split('/').pop() : '-'; });
      console.log(name, i, info);
      await p.screenshot({ path: `/tmp/pc/hp${process.argv[3] || ''}-${name}${i}.png` });
    }
    await ctx.close();
  }
  await b.close();
})();
