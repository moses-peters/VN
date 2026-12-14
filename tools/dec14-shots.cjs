// Screens of Moses's 14 Dec changes: homepage and Our Story (each fade screen), lookbook, Contact, Gold Circle,
// product pages. Product photos come from Shopify's CDN, which the cloud can't reach, so a local photo stands in.
// Usage: node dec14-shots.cjs [d|m|s ...]   (d = 1440x900, s = 1280x720, m = phone 390x844)
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://localhost:4321';
const OUT = '/tmp/d14';
fs.mkdirSync(OUT, { recursive: true });
const STAND_IN = fs.readFileSync('/home/claude/work/villa-niccolai-theme/assets/vn-os-17129-700.jpg');
const SIZES = {
  d: { viewport: { width: 1440, height: 900 } },
  s: { viewport: { width: 1280, height: 720 } },
  m: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
};
const want = process.argv.slice(2).length ? process.argv.slice(2) : ['d', 'm'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const problems = [];
  for (const k of want) {
    const ctx = await browser.newContext({ ...SIZES[k], deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies', 'all'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    await ctx.route(/cdn\.shopify\.com/, (r) => (/\.(jpe?g|png|webp)/i.test(r.request().url()) ? r.fulfill({ body: STAND_IN, contentType: 'image/jpeg' }) : r.abort()));
    await ctx.route(/villaniccolai\.com|fonts\.g|klaviyo/, (r) => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', (e) => problems.push(k + ' ' + p.url() + ' ' + e.message));
    p.on('response', (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) problems.push(k + ' ' + r.status() + ' ' + r.url()); });
    const shot = (n, full) => p.screenshot({ path: `${OUT}/${k}-${n}.png`, fullPage: !!full });
    const step = async () => {
      if (k === 'm') {
        await p.evaluate(() => {
          const el = document.elementFromPoint(195, 420) || document.body;
          const mk = (y) => new Touch({ identifier: 1, target: el, clientX: 195, clientY: y });
          el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [mk(600)], changedTouches: [mk(600)] }));
          el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [mk(450)], changedTouches: [mk(450)] }));
          el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [mk(300)] }));
        });
      } else await p.keyboard.press('ArrowDown');
      await sleep(1600);
    };
    const fades = async (name, url) => {
      await p.goto(BASE + url); await p.waitForLoadState('networkidle'); await sleep(900);
      const n = await p.locator('.hp-layer').count();
      for (let i = 0; i < n; i++) {
        await shot(`${name}-${i + 1}`);
        // every photo on this screen must be whole-loaded and the text must fit the screen
        const info = await p.evaluate(() => {
          const on = document.querySelector('.hp-layer.is-on');
          if (!on) return null;
          const imgs = [...on.querySelectorAll('img')].filter((im) => im.offsetParent).map((im) => ({ src: im.currentSrc.split('/').pop(), ok: im.complete && im.naturalWidth > 0, w: im.naturalWidth, h: im.naturalHeight, box: Math.round(im.getBoundingClientRect().width) + 'x' + Math.round(im.getBoundingClientRect().height), fit: getComputedStyle(im).objectFit }));
          const over = [...on.querySelectorAll('p')].filter((e) => { const r = e.getBoundingClientRect(); return e.offsetParent && (r.bottom > innerHeight + 1 || r.top < 0); }).length;
          return { imgs, textOffScreen: over };
        });
        console.log(k, name, i + 1, JSON.stringify(info));
        if (i < n - 1) await step();
      }
    };
    await fades('home', '/en');
    await fades('story', '/en/pages/about-us');

    // The lookbook has its own check: lb-grid-check.cjs

    for (const [n, url] of [['contact', '/en/pages/contact'], ['gold', '/en/pages/gold-circle']]) {
      await p.goto(BASE + url); await p.waitForLoadState('networkidle'); await sleep(700);
      await shot(n); await shot(n + '-full', true);
      console.log(k, n, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('main img')].filter((im) => im.offsetParent).map((im) => im.currentSrc.split('/').pop() + ' ' + Math.round(im.getBoundingClientRect().width) + 'x' + Math.round(im.getBoundingClientRect().height) + ' nat ' + im.naturalWidth + 'x' + im.naturalHeight + ' ' + getComputedStyle(im).objectFit))));
    }
    for (const [n, url] of [['prod', '/en/products/gioda-maxi-in-cotone-stampato-e-velluto-1'], ['sold', '/en/products/gioda-maxi-in-canvas-stampato-2']]) {
      await p.goto(BASE + url); await p.waitForLoadState('networkidle'); await sleep(800);
      await shot(n); await shot(n + '-full', true);
      // the photos fade as the page scrolls (computer) or on a swipe (phone)
      const fade = [];
      const on = () => p.evaluate(() => [...document.querySelectorAll('[data-pf-layer]')].findIndex((l) => l.classList.contains('is-on')));
      fade.push(await on());
      if (k !== 'm') {
        for (const f of [0.8, 1.6, 2.4, 3.5]) { await p.evaluate((f) => window.scrollTo(0, innerHeight * 0.75 * f), f); await sleep(500); fade.push(await on()); }
        await p.evaluate(() => window.scrollTo(0, innerHeight * 0.75 * 1.1)); await sleep(1000); await shot(n + '-scrolled');
        await p.evaluate(() => window.scrollTo(0, 0)); await sleep(800);
      } else {
        for (const dx of [-150, -150, 150]) {
          await p.evaluate((dx) => { const el = document.querySelector('[data-pf-frame]'); const r = el.getBoundingClientRect(); const mk = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: r.top + r.height / 2 }); const x0 = r.left + r.width / 2; el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [mk(x0)], changedTouches: [mk(x0)] })); el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [mk(x0 + dx)] })); }, dx);
          await sleep(400); fade.push(await on());
        }
      }
      console.log(k, n, 'photo on screen as it moves', JSON.stringify(fade));
      console.log(k, n, JSON.stringify(await p.evaluate(() => {
        const imgs = [...document.querySelectorAll('[data-pf-layer].is-on img')].map((im) => { const r = im.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.top + scrollY); });
        const logo = document.querySelector('[data-vn-header] a[href$="/en"] svg, [data-vn-header] a[href$="/en"] img, [data-vn-header] [data-logo]');
        const btns = [...document.querySelectorAll('[data-vn-add],[data-vn-checkout],[data-has-similar][href],[data-request-btn]')].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return b.textContent.trim().slice(0, 28) + '|x' + Math.round(r.left + r.width / 2) + '|' + getComputedStyle(b).fontSize + '|' + getComputedStyle(b).textDecorationLine; }); const h1 = document.querySelector('main h1'); const sp = h1 ? [...h1.querySelectorAll('span')].map((s) => s.textContent.trim() + '@' + getComputedStyle(s).fontSize) : []; const pay = [...document.querySelectorAll('main *, footer *')].filter((e) => /^(VISA|MC|AMEX)$/.test(e.textContent.trim()) && e.offsetParent).length;
        const tags = [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && /^(Sold|Venduta)$/.test(e.textContent.trim()) && e.offsetParent).length;
        const closest = /closest, in stock now/i.test(document.body.innerText);
        return { imgs, names: sp, pay, colCenter: Math.round((document.querySelector('[data-vn-pp-main] > div:last-child').getBoundingClientRect().left + document.querySelector('[data-vn-pp-main] > div:last-child').getBoundingClientRect().right) / 2), logoH: logo && Math.round(logo.getBoundingClientRect().height), btns, soldTags: tags, closest };
      })));
    }
    await ctx.close();
  }
  await browser.close();
  console.log('problems', problems.length ? problems.join('\n') : 'none');
})();
