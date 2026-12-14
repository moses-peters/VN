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

    // Lookbook
    await p.goto(BASE + '/en/pages/lookbook'); await p.waitForLoadState('networkidle'); await sleep(600);
    await shot('lb-1');
    const big = () => p.evaluate(() => { const b = document.querySelector('[data-g-big]'); const r = b.getBoundingClientRect(); return { src: b.currentSrc.split('/').pop(), nat: b.naturalWidth + 'x' + b.naturalHeight, box: Math.round(r.width) + 'x' + Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom), count: document.querySelector('[data-g-count]').textContent, hash: location.hash }; });
    console.log(k, 'lookbook start', JSON.stringify(await big()));
    const vw = SIZES[k].viewport.width;
    await p.mouse.click(vw * 0.75, 400); await sleep(700);
    console.log(k, 'lookbook right half', JSON.stringify(await big()));
    await shot('lb-2');
    await p.mouse.click(vw * 0.25, 400); await sleep(500);
    console.log(k, 'lookbook left half', JSON.stringify(await big()));
    await p.mouse.click(vw * 0.25, 400); await sleep(500);
    console.log(k, 'lookbook left again (wraps)', JSON.stringify(await big()));
    await p.click('[data-g-go="1"]'); await sleep(500);
    console.log(k, 'lookbook Next', JSON.stringify(await big()));
    await p.click('[data-g-all]'); await sleep(1500);
    await shot('lb-all', true);
    const thumbs = await p.evaluate(() => [...document.querySelectorAll('[data-g-thumb] img')].filter((im) => !(im.complete && im.naturalWidth)).map((im) => im.src.split('/').pop()));
    console.log(k, 'lookbook grid thumbs not loaded', thumbs.length, thumbs.slice(0, 5).join(' '));
    await p.click('[data-g-thumb="17"]'); await sleep(700);
    console.log(k, 'lookbook thumb 18', JSON.stringify(await big()));
    await shot('lb-18');
    // every big photo loads
    const fails = [];
    for (let i = 0; i < 50; i++) {
      await p.click('[data-g-go="1"]');
      await p.waitForFunction(() => { const b = document.querySelector('[data-g-big]'); return b.complete; }, null, { timeout: 5000 }).catch(() => {});
      const ok = await p.evaluate(() => { const b = document.querySelector('[data-g-big]'); return b.naturalWidth > 0 ? '' : b.src; });
      if (ok) fails.push(ok);
    }
    console.log(k, 'lookbook big photos failing', fails.length, fails.slice(0, 5).join(' '));

    for (const [n, url] of [['contact', '/en/pages/contact'], ['gold', '/en/pages/gold-circle']]) {
      await p.goto(BASE + url); await p.waitForLoadState('networkidle'); await sleep(700);
      await shot(n); await shot(n + '-full', true);
      console.log(k, n, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('main img')].filter((im) => im.offsetParent).map((im) => im.currentSrc.split('/').pop() + ' ' + Math.round(im.getBoundingClientRect().width) + 'x' + Math.round(im.getBoundingClientRect().height) + ' nat ' + im.naturalWidth + 'x' + im.naturalHeight + ' ' + getComputedStyle(im).objectFit))));
    }
    for (const [n, url] of [['prod', '/en/products/gioda-maxi-in-cotone-stampato-e-velluto-1'], ['sold', '/en/products/gioda-maxi-in-canvas-stampato-2']]) {
      await p.goto(BASE + url); await p.waitForLoadState('networkidle'); await sleep(800);
      await shot(n); await shot(n + '-full', true);
      console.log(k, n, JSON.stringify(await p.evaluate(() => {
        const imgs = [...document.querySelectorAll('main [data-zoom] img, main [data-vn-product] button img')].filter((im) => im.offsetParent).slice(0, 4).map((im) => { const r = im.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.top + scrollY); });
        const h1 = document.querySelector('main h1');
        const logo = document.querySelector('[data-vn-header] a[href$="/en"] svg, [data-vn-header] a[href$="/en"] img, [data-vn-header] [data-logo]');
        const btns = [...document.querySelectorAll('main .btn-solid, main .btn-line')].filter((b) => b.offsetParent).map((b) => b.textContent.trim().slice(0, 28) + '|' + getComputedStyle(b).borderTopWidth + '|' + getComputedStyle(b).textDecorationLine);
        const tags = [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && /^(Sold|Venduta)$/.test(e.textContent.trim()) && e.offsetParent).length;
        const closest = /closest, in stock now/i.test(document.body.innerText);
        return { imgs, h1: h1 && getComputedStyle(h1).fontSize, logoH: logo && Math.round(logo.getBoundingClientRect().height), btns, soldTags: tags, closest };
      })));
    }
    await ctx.close();
  }
  await browser.close();
  console.log('problems', problems.length ? problems.join('\n') : 'none');
})();
