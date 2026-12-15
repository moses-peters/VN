// Our Story bag photos (14 Dec, 11:24): at each screen size the two full-screen photos must fill the screen
// (no black bands where the bag allows it), the bag must be whole and clear of the header.
// node story-bag-check.cjs  → prints one line per size and photo, saves /tmp/d14/sb-*.png
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://localhost:4321';
const OUT = '/tmp/d14';
const STAND_IN = fs.readFileSync(__dirname + '/../vn-src/assets/vn-os-17129-700.jpg');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [
  [1366, 600], [1366, 657], [1280, 720], [1440, 900], [1920, 1080], [2560, 1080], [1024, 768], [768, 1024],
  [390, 844], [390, 664], [375, 667], [430, 932],
];
(async () => {
  const browser = await chromium.launch();
  const problems = [];
  for (const [w, h] of SIZES) {
    const phone = w < 768;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies', 'all'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    await ctx.route(/cdn\.shopify\.com/, (r) => (/\.(jpe?g|png|webp)/i.test(r.request().url()) ? r.fulfill({ body: STAND_IN, contentType: 'image/jpeg' }) : r.abort()));
    await ctx.route(/villaniccolai\.com|fonts\.g|klaviyo/, (r) => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', (e) => problems.push(`${w}x${h} ${e.message}`));
    await p.goto(BASE + '/en/pages/about-us'); await p.waitForLoadState('networkidle'); await sleep(900);
    const n = await p.locator('.hp-layer').count();
    for (let i = 0; i < n; i++) {
      const rs = await p.evaluate(() => {
        const on = document.querySelector('.hp-layer.is-on');
        if (!on) return [];
        // Each photo against its own frame: the layer, or its half of a side-by-side pair (Our Story screen 4).
        return [...on.querySelectorAll('img[data-bag]')].map((img) => {
        const phone = matchMedia('(max-width: 767px)').matches;
        const b = img.getAttribute(phone ? 'data-bag-m' : 'data-bag').split(' ').map(Number);
        const fr = img.closest('[data-hp-half]') || on;
        const f = fr.getBoundingClientRect(), ir = img.getBoundingClientRect();
        const hd = document.querySelector('[data-vn-header]') || document.querySelector('header');
        const head = hd ? Math.round(hd.getBoundingClientRect().bottom) : 0;
        const bag = { l: ir.left + b[0] * ir.width, t: ir.top + b[1] * ir.height, r: ir.left + b[2] * ir.width, b: ir.top + b[3] * ir.height };
        return {
          src: img.currentSrc.split('/').pop(),
          bandsX: Math.round(Math.max(0, ir.left - f.left) + Math.max(0, f.right - ir.right)),
          bandsY: Math.round(Math.max(0, ir.top - f.top) + Math.max(0, f.bottom - ir.bottom)),
          zoom: +(ir.width / Math.max(f.width, f.height * b[4])).toFixed(2),
          bagTop: Math.round(bag.t), head, bagBottom: Math.round(f.bottom - bag.b), bagLeft: Math.round(bag.l - f.left), bagRight: Math.round(f.right - bag.r),
          bagH: Math.round((bag.b - bag.t) / f.height * 100) + '%',
        };
        });
      });
      for (const r of rs) {
        const cut = r.bagTop < 0 || r.bagBottom < 0 || r.bagLeft < 0 || r.bagRight < 0;
        const underHead = r.bagTop < r.head - 6;
        console.log(`${w}x${h} screen ${i + 1}`, JSON.stringify(r), cut ? 'BAG CUT' : '', underHead ? 'under header' : '', r.bandsX ? 'SIDE BANDS' : '');
        if (cut) problems.push(`${w}x${h} screen ${i + 1} bag cut`);
        if (r.bandsX) problems.push(`${w}x${h} screen ${i + 1} side bands ${r.bandsX}px`);
        await p.screenshot({ path: `${OUT}/sb-${w}x${h}-${i + 1}.png` });
      }
      if (i < n - 1) {
        if (phone) {
          await p.evaluate(() => {
            const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2) || document.body;
            const mk = (y) => new Touch({ identifier: 1, target: el, clientX: innerWidth / 2, clientY: y });
            el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [mk(500)], changedTouches: [mk(500)] }));
            el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [mk(350)], changedTouches: [mk(350)] }));
            el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [mk(200)] }));
          });
        } else await p.keyboard.press('ArrowDown');
        await sleep(1500);
      }
    }
    await ctx.close();
  }
  await browser.close();
  console.log('problems', problems.length ? problems.join('\n') : 'none');
})();
