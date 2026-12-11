// Screens and checks for the shop, lookbook, Gold Circle, Our Story and the header colours.
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:4321';
const OUT = '/tmp/pc';
require('fs').mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DESK = { viewport: { width: 1440, height: 900 } };
const PHONE = { ...devices['iPhone 13'] };

async function page(browser, opts, errors, tag) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies', 'all'); } catch (e) {} });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(tag + ': ' + e.message));
  return p;
}
const tone = (p) => p.evaluate(() => document.querySelector('[data-vn-header]').getAttribute('data-tone-now'));
const sizes = (p, sel) => p.evaluate((sel) => {
  const out = {};
  document.querySelectorAll(sel).forEach((el) => {
    if (el.closest('.sr-only') || el.closest('[hidden]') || !el.offsetParent) return;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) return;
    const fs = getComputedStyle(el).fontSize;
    out[fs] = (out[fs] || 0) + 1;
  });
  return out;
}, sel);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const [name, opts] of [['d', DESK], ['m', PHONE]]) {
    // Shop
    let p = await page(browser, opts, errors, 'shop ' + name);
    await p.goto(BASE + '/en/collections/all'); await p.waitForLoadState('networkidle'); await sleep(300);
    await p.screenshot({ path: `${OUT}/shop-${name}.png` });
    console.log('shop', name, 'tone', await tone(p), 'text sizes in main', JSON.stringify(await sizes(p, 'main *')), 'cards', await p.locator('[data-vn-grid="shop"] > div').count(), 'count', await p.textContent('[data-count]'));
    await p.context().close();

    // Lookbook
    p = await page(browser, opts, errors, 'lookbook ' + name);
    await p.goto(BASE + '/en/pages/lookbook'); await p.waitForLoadState('networkidle'); await sleep(300);
    await p.screenshot({ path: `${OUT}/lb-${name}-0.png` });
    console.log('lookbook', name, 'count', await p.textContent('[data-lb-count]'));
    const book = name === 'd' ? '[data-lb="spread"]' : '[data-lb="single"]';
    const box = await p.locator(book).boundingBox();
    if (name === 'd') {
      await p.mouse.click(box.x + box.width * 0.8, box.y + box.height / 2);
      await sleep(450); await p.screenshot({ path: `${OUT}/lb-d-mid.png` }); await sleep(800);
      await p.screenshot({ path: `${OUT}/lb-d-1.png` });
      console.log('after click right', await p.textContent('[data-lb-count]'));
      await p.keyboard.press('ArrowRight'); await sleep(1100);
      await p.screenshot({ path: `${OUT}/lb-d-2.png` });
      console.log('after arrow right', await p.textContent('[data-lb-count]'));
      await p.keyboard.press('ArrowLeft'); await sleep(1100);
      console.log('after arrow left', await p.textContent('[data-lb-count]'));
    } else {
      const sw = async (dx) => p.evaluate(({ dx, sel }) => {
        const el = document.querySelector(sel); const r = el.getBoundingClientRect();
        const mk = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: r.top + r.height / 2 });
        const x0 = r.left + r.width / 2;
        el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [mk(x0)], changedTouches: [mk(x0)] }));
        el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [mk(x0 + dx)] }));
      }, { dx, sel: book });
      await sw(-150); await sleep(400); await p.screenshot({ path: `${OUT}/lb-m-mid.png` }); await sleep(800);
      console.log('after swipe left', await p.textContent('[data-lb-count]'));
      await sw(-150); await sleep(1100);
      await p.screenshot({ path: `${OUT}/lb-m-2.png` });
      console.log('after swipe left 2', await p.textContent('[data-lb-count]'));
      await sw(150); await sleep(1100);
      console.log('after swipe right', await p.textContent('[data-lb-count]'));
    }
    await p.context().close();

    // Gold Circle
    p = await page(browser, opts, errors, 'gold ' + name);
    await p.goto(BASE + '/en/pages/gold-circle'); await p.waitForLoadState('networkidle'); await sleep(300);
    await p.screenshot({ path: `${OUT}/gold-${name}.png`, fullPage: true });
    console.log('gold', name, 'tone', await tone(p), 'text sizes', JSON.stringify(await sizes(p, 'main *')), 'headings', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('main h1,main h2,main h3')].map((h) => h.className + ':' + h.textContent.trim()))));
    await p.context().close();

    // Our Story: header tone while scrolling
    p = await page(browser, opts, errors, 'story ' + name);
    await p.goto(BASE + '/en/pages/about-us'); await p.waitForLoadState('networkidle'); await sleep(300);
    const tones = [];
    const H = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < H; y += 450) { await p.evaluate((y) => window.scrollTo(0, y), y); await sleep(80); tones.push(y + ':' + (await tone(p))); }
    console.log('story', name, 'tones', tones.join(' '));
    await p.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
    await p.screenshot({ path: `${OUT}/story-top-${name}.png` });
    await p.context().close();

    // Homepage: header tone per screen
    p = await page(browser, opts, errors, 'home ' + name);
    await p.goto(BASE + '/en'); await p.waitForLoadState('networkidle'); await sleep(300);
    const ht = [await tone(p)];
    const steps = name === 'd' ? 6 : 11;
    for (let i = 0; i < steps; i++) { await p.keyboard.press('ArrowDown'); await sleep(1250); ht.push(await tone(p)); if (name === 'd' && i === 3) await p.screenshot({ path: `${OUT}/home-light-${name}.png` }); }
    console.log('home', name, 'tones', ht.join(' '));
    await p.context().close();
  }
  console.log('errors', JSON.stringify(errors));
  await browser.close();
})();
