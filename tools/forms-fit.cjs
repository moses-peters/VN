// Gold Circle and Contact: on a computer the words must never run past the photo (Moses, 14 Dec 11:24).
const { chromium } = require('playwright');
const BASE = 'http://localhost:4321';
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1366, 600], [1366, 657], [1280, 720], [1440, 900], [1920, 1080], [1024, 700], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w < 500, hasTouch: w < 500 });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    await ctx.route(/cdn\.shopify\.com|villaniccolai\.com|fonts\.g|klaviyo/, (r) => r.abort());
    const p = await ctx.newPage();
    for (const [n, u] of [['gold', '/en/pages/gold-circle'], ['contact', '/en/pages/contact']]) {
      await p.goto(BASE + u); await p.waitForLoadState('networkidle'); await p.waitForTimeout(300);
      const r = await p.evaluate(() => {
        const f = document.querySelector('main figure'); const t = f.nextElementSibling;
        const fr = f.getBoundingClientRect(), tr = t.getBoundingClientRect();
        const last = [...t.querySelectorAll('*')].filter((e) => e.offsetParent && e.children.length === 0).reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), 0);
        return { photo: Math.round(fr.width) + 'x' + Math.round(fr.height) + '@' + Math.round(fr.left) + ',' + Math.round(fr.top), textTop: Math.round(tr.top), textBottom: Math.round(last), photoBottom: Math.round(fr.bottom), fits: last <= fr.bottom + 1, left: Math.round(fr.left), right: Math.round(innerWidth - tr.right) };
      });
      console.log(w + 'x' + h, n, JSON.stringify(r));
      await p.screenshot({ path: `/tmp/d14/fit-${n}-${w}x${h}.png` });
    }
    await ctx.close();
  }
  await b.close();
})();
