// Checks the homepage fade, the English redirect, the header and the Our Story page on the local preview.
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:4321';
const OUT = '/tmp/hpf';
require('fs').mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ctxFor(browser, opts, cookieIt) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(() => {
    try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies', 'all'); } catch (e) {}
  });
  if (cookieIt) await ctx.addCookies([{ name: 'vn_lang', value: 'it', url: BASE }]);
  return ctx;
}
const state = (page) => page.evaluate(() => {
  const layers = [...document.querySelectorAll('.hp-layer')];
  const h = document.querySelector('[data-vn-header]');
  return {
    fade: document.documentElement.classList.contains('hp-fade'),
    foot: document.documentElement.classList.contains('hp-foot'),
    n: layers.length,
    on: layers.findIndex((l) => l.classList.contains('is-on')),
    near: layers.filter((l) => l.classList.contains('is-near')).length,
    scrollY: window.scrollY,
    header: h && h.className.includes('bg-transparent') ? 'clear' : 'solid',
  };
});
const swipe = (page, dy) => page.evaluate((dy) => {
  const el = document.elementFromPoint(195, 420) || document.body;
  const mk = (y) => new Touch({ identifier: 1, target: el, clientX: 195, clientY: y });
  el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [mk(600)], changedTouches: [mk(600)] }));
  el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [mk(600 - dy / 2)], changedTouches: [mk(600 - dy / 2)] }));
  el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [mk(600 - dy)] }));
}, dy);

(async () => {
  const browser = await chromium.launch();
  const errors = [];

  // 1. Desktop, no language cookie: the site should open in English.
  let ctx = await ctxFor(browser, { viewport: { width: 1440, height: 900 } });
  let page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('desktop: ' + e.message));
  await page.goto(BASE + '/');
  await page.waitForLoadState('networkidle');
  console.log('desktop url after / :', page.url());
  console.log('html lang:', await page.getAttribute('html', 'lang'));
  const words = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && e.textContent.trim() && !e.closest('.sr-only')).map((e) => e.textContent.trim()));
  console.log('words on homepage:', JSON.stringify(words));
  const links = await page.evaluate(() => [...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')));
  console.log('links on homepage:', JSON.stringify(links));
  const nav = await page.evaluate(() => [...document.querySelectorAll('[data-vn-header] nav a')].map((a) => a.textContent.trim() + ' -> ' + a.getAttribute('href')));
  console.log('header left:', JSON.stringify(nav));
  console.log('switch order:', await page.evaluate(() => [...document.querySelectorAll('[data-vn-header] [data-vn-lang]')].map((b) => b.textContent.trim()).join(' / ')));
  console.log('start', JSON.stringify(await state(page)));
  await page.screenshot({ path: OUT + '/d0.png' });
  await page.mouse.move(720, 500);
  for (let i = 1; i <= 7; i++) {
    await page.mouse.wheel(0, 120);
    if (i === 1) { await sleep(450); await page.screenshot({ path: OUT + '/d-mid.png' }); await sleep(800); } else await sleep(1250);
    console.log('wheel', i, JSON.stringify(await state(page)));
    if (i <= 2 || i === 6 || i === 7) await page.screenshot({ path: OUT + `/d${i}.png` });
  }
  await page.mouse.wheel(0, -120); await sleep(1250);
  console.log('wheel up', JSON.stringify(await state(page)));
  await page.keyboard.press('Home'); await sleep(1250);
  console.log('Home key', JSON.stringify(await state(page)));
  await page.keyboard.press('ArrowDown'); await sleep(1250);
  console.log('ArrowDown', JSON.stringify(await state(page)));
  await ctx.close();

  // 2. Italian chosen before: stays Italian.
  ctx = await ctxFor(browser, { viewport: { width: 1440, height: 900 } }, true);
  page = await ctx.newPage();
  await page.goto(BASE + '/'); await page.waitForLoadState('networkidle');
  console.log('with vn_lang=it cookie, url:', page.url(), 'lang', await page.getAttribute('html', 'lang'));
  await ctx.close();

  // 3. Phone: swipes.
  ctx = await ctxFor(browser, { ...devices['iPhone 13'] });
  page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('phone: ' + e.message));
  await page.goto(BASE + '/'); await page.waitForLoadState('networkidle');
  console.log('phone url:', page.url());
  console.log('phone start', JSON.stringify(await state(page)));
  await page.screenshot({ path: OUT + '/m0.png' });
  for (let i = 1; i <= 12; i++) {
    await swipe(page, 200); await sleep(800);
    const s = await state(page);
    console.log('swipe', i, JSON.stringify(s));
    if (i === 1 || i === 2 || i === 12) await page.screenshot({ path: OUT + `/m${i}.png` });
  }
  await swipe(page, -200); await sleep(800);
  console.log('swipe back', JSON.stringify(await state(page)));
  await ctx.close();

  // 4. Our Story page and a plain page (collection) header.
  for (const [name, opts] of [['d', { viewport: { width: 1440, height: 900 } }], ['m', { ...devices['iPhone 13'] }]]) {
    ctx = await ctxFor(browser, opts);
    page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('story ' + name + ': ' + e.message));
    await page.goto(BASE + '/en/pages/about-us'); await page.waitForLoadState('networkidle');
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await sleep(400);
    await page.screenshot({ path: OUT + `/story-${name}.png`, fullPage: true });
    const sizes = await page.evaluate(() => [...new Set([...document.querySelectorAll('main p')].map((p) => getComputedStyle(p).fontSize))]);
    const heads = await page.evaluate(() => [...document.querySelectorAll('main h1, main h2, main h3')].map((h) => h.className + ':' + h.textContent.trim()));
    console.log('story', name, 'text sizes', JSON.stringify(sizes), 'headings', JSON.stringify(heads), 'header', JSON.stringify(await state(page)));
    await page.goto(BASE + '/en/collections/all'); await page.waitForLoadState('networkidle');
    await page.screenshot({ path: OUT + `/coll-${name}.png` });
    await ctx.close();
  }
  console.log('errors', JSON.stringify(errors));
  await browser.close();
})();
