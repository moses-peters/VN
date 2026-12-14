// Smooth scrolling check (Lenis on computers, native on phones), panels, pop-up pause and photo look-ahead.
// Our Story (about-us) is a fade page since 14 Dec, like the homepage: no gliding there, so the long page used here is Press.
// Run with the preview on :4321: node smooth-check.cjs
const { chromium, devices } = require('playwright');
const A = '/home/claude/vn-src/assets/';
const BASE = 'http://localhost:4321';
const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };
const PRODUCT = '/en/products/gioda-maxi-in-cotone-stampato-e-velluto-1';

async function context(b, opts, initOpts) {
  const ctx = await b.newContext(opts);
  await ctx.addInitScript((o) => {
    try {
      if (!o.popup) sessionStorage.setItem('vn.popup.seen', '1');
      localStorage.setItem('vn.cookies.ok', '1');
    } catch (e) {}
    if (o.designMode) window.Shopify = { designMode: true };
  }, initOpts || {});
  await ctx.route(/villaniccolai\.com\/media\//, (r) => r.fulfill({ path: A + 'vn-os-16967-864.jpg', contentType: 'image/jpeg' }));
  await ctx.route(/cdn\.shopify\.com\/.*\.(jpg|jpeg|png|webp)/i, (r) => r.fulfill({ path: A + 'vn-lb-16942-1080.jpg', contentType: 'image/jpeg' }));
  return ctx;
}
async function go(p, u) { await p.goto(BASE + u); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500); }
// scrollY every frame for ms milliseconds after one wheel turn
async function glide(p, dy, ms) {
  await p.evaluate((ms) => { window.__ys = []; const t0 = performance.now(); const loop = (t) => { window.__ys.push(Math.round(scrollY)); if (t - t0 < ms) requestAnimationFrame(loop); }; requestAnimationFrame(loop); }, ms);
  await p.mouse.wheel(0, dy);
  await p.waitForTimeout(ms + 100);
  return p.evaluate(() => window.__ys);
}
const steps = (ys) => ys.filter((y, i) => i && y !== ys[i - 1]).length;

(async () => {
  const b = await chromium.launch();
  const out = {};

  // ——— computer ———
  const ctx = await context(b, { viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  for (const u of ['/en/pages/press', '/en/pages/gold-circle', '/en/pages/find-your-piece', '/en/pages/contact', '/en/pages/lookbook', '/en/collections/all', PRODUCT]) {
    await go(p, u);
    const s = await p.evaluate(() => ({ smooth: !!window.VNSmooth, cls: document.documentElement.className }));
    ok(s.smooth && /\blenis\b/.test(s.cls), u + ': smooth scrolling not started ' + JSON.stringify(s));
    await p.mouse.move(720, 500);
    const ys = await glide(p, 100, 900);
    const moved = ys[ys.length - 1] - ys[0];
    out[u] = { glideFrames: steps(ys), moved };
    ok(steps(ys) >= 8, u + ': one wheel turn did not glide (' + steps(ys) + ' frames)');
    ok(moved >= 95 && moved <= 105, u + ': one wheel turn moved ' + moved);
    // to the bottom: the whole page is reachable
    const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let i = 0; i < 80; i++) { await p.mouse.wheel(0, 400); await p.waitForTimeout(16); }
    await p.waitForTimeout(1500);
    const end = await p.evaluate(() => Math.round(scrollY));
    out[u].bottom = end + '/' + H;
    ok(Math.abs(end - H) <= 2, u + ': did not reach the bottom ' + end + '/' + H);
  }

  // panels: the page holds still, the panel scrolls itself, then the page glides again
  await go(p, '/en/pages/press');
  await p.mouse.move(720, 500);
  for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 200); await p.waitForTimeout(30); }
  await p.waitForTimeout(1200);
  const y0 = await p.evaluate(() => Math.round(scrollY));
  await p.click('[data-vn-search-open]');
  await p.waitForTimeout(400);
  await p.fill('[data-vn-search-input]', 'velluto');
  await p.waitForTimeout(500);
  const sInfo = await p.evaluate(() => {
    const panel = document.querySelector('[data-vn-search]');
    const sc = [...panel.querySelectorAll('*')].find((el) => { const cs = getComputedStyle(el); return /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 4; });
    if (sc) sc.setAttribute('data-test-sc', '');
    const r = sc ? sc.getBoundingClientRect() : null;
    return { stopped: document.documentElement.classList.contains('lenis-stopped'), scrollable: !!sc, x: r ? r.left + r.width / 2 : 0, y: r ? r.top + Math.min(r.height / 2, 300) : 0 };
  });
  ok(sInfo.stopped, 'search open: page smooth scroll not paused');
  if (sInfo.scrollable) {
    await p.mouse.move(sInfo.x, sInfo.y);
    await p.mouse.wheel(0, 300);
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ inner: document.querySelector('[data-test-sc]').scrollTop, y: Math.round(scrollY) }));
    out.searchPanel = r;
    ok(r.inner > 0, 'search results did not scroll inside the panel');
    ok(r.y === y0, 'page moved behind the search panel ' + r.y + ' vs ' + y0);
  } else out.searchPanel = 'results fit without scrolling';
  await p.mouse.move(720, 850);
  await p.mouse.wheel(0, 300);
  await p.waitForTimeout(400);
  ok(await p.evaluate(() => Math.round(scrollY)) === y0, 'page moved behind the search panel (wheel outside the results)');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  const after = await p.evaluate(() => ({ stopped: document.documentElement.classList.contains('lenis-stopped'), y: Math.round(scrollY) }));
  ok(!after.stopped && after.y === y0, 'after closing search: ' + JSON.stringify(after) + ' expected y ' + y0);
  await p.mouse.move(720, 500);
  const ys2 = await glide(p, 100, 800);
  ok(ys2[ys2.length - 1] - ys2[0] >= 95, 'page does not scroll again after closing the search panel');

  // the bag
  await p.click('[data-vn-cart-open]');
  await p.waitForTimeout(400);
  const yb = await p.evaluate(() => Math.round(scrollY));
  await p.mouse.move(300, 500);
  await p.mouse.wheel(0, 400);
  await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.documentElement.classList.contains('lenis-stopped') && Math.round(scrollY)) === yb, 'page moved behind the bag');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);

  // product page: a Details panel scrolls on its own
  await go(p, PRODUCT);
  const infoBtn = await p.$('[data-vn-info-open], [data-info-open], button[data-info]');
  if (infoBtn) {
    await infoBtn.click();
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const panel = [...document.querySelectorAll('[data-vn-info]')].find((el) => !el.hidden);
      return { open: !!panel, stopped: document.documentElement.classList.contains('lenis-stopped') };
    });
    out.productPanel = r;
    ok(r.open && r.stopped, 'product details panel: ' + JSON.stringify(r));
    await p.keyboard.press('Escape');
  } else out.productPanel = 'no details button found';

  // homepage: photos still fade, no smooth scrolling there
  await go(p, '/en');
  const hp = await p.evaluate(() => ({ smooth: !!window.VNSmooth, lenisScript: !!document.querySelector('script[src*="vn-lenis"]'), fade: document.documentElement.classList.contains('hp-fade') }));
  ok(!hp.smooth && !hp.lenisScript && hp.fade, 'homepage: ' + JSON.stringify(hp));
  await p.mouse.move(720, 450);
  await p.mouse.wheel(0, 120);
  await p.waitForTimeout(1300);
  const layer = await p.evaluate(() => [...document.querySelectorAll('.hp-layer')].findIndex((el) => el.classList.contains('is-on')));
  ok(layer === 1, 'homepage: wheel did not move to the second photo (' + layer + ')');

  // photos: loading starts two screens ahead; far photos wait; none stays hidden
  await go(p, '/en/pages/press');
  const ph = await p.evaluate(() => {
    const all = [...document.querySelectorAll('main img')];
    const vh = innerHeight;
    const near = all.filter((im) => im.getBoundingClientRect().top < vh * 3);
    const far = all.filter((im) => im.getBoundingClientRect().top > vh * 3.5);
    return { total: all.length, nearLazy: near.filter((im) => im.getAttribute('loading') === 'lazy' && !im.closest('[data-lb]')).length, farLazy: far.filter((im) => im.loading === 'lazy').length, far: far.length, waiting: all.filter((im) => im.classList.contains('vn-wait')).length };
  });
  out.photos = ph;
  ok(ph.nearLazy === 0, 'photos within two screens still waiting to load: ' + ph.nearLazy);
  ok(ph.far === 0 || ph.farLazy > 0, 'far photos all loaded at once');
  ok(ph.waiting === 0, 'photos still hidden after loading: ' + ph.waiting);
  for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 400); await p.waitForTimeout(16); }
  await p.waitForTimeout(2000);
  const ph2 = await p.evaluate(() => ({ lazyLeft: [...document.querySelectorAll('main img')].filter((im) => im.getAttribute('loading') === 'lazy').length, waiting: document.querySelectorAll('img.vn-wait').length, hiddenOpacity: [...document.querySelectorAll('main img')].filter((im) => { const r = im.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && getComputedStyle(im).opacity === '0'; }).length }));
  out.photosAtBottom = ph2;
  ok(ph2.waiting === 0 && ph2.hiddenOpacity === 0, 'photos at the bottom: ' + JSON.stringify(ph2));

  // shop: sold-out photos keep their dimmed look, hover photos stay hidden until hover
  await go(p, '/en/collections/all');
  for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, 400); await p.waitForTimeout(16); }
  await p.waitForTimeout(2000);
  const shop = await p.evaluate(() => {
    const imgs = [...document.querySelectorAll('[data-vn-grid] img')];
    return {
      imgs: imgs.length,
      hoverShown: imgs.filter((im) => /\bopacity-0\b/.test(im.className) && getComputedStyle(im).opacity !== '0').length,
      soldWrong: imgs.filter((im) => /\bopacity-80\b/.test(im.className) && Math.abs(parseFloat(getComputedStyle(im).opacity) - 0.8) > 0.01).length,
      waiting: document.querySelectorAll('img.vn-wait').length
    };
  });
  out.shop = shop;
  ok(shop.imgs > 10 && shop.hoverShown === 0 && shop.soldWrong === 0 && shop.waiting === 0, 'shop photos: ' + JSON.stringify(shop));
  await ctx.close();

  // ——— computer, visitor who asks for less motion: native scrolling ———
  const rctx = await context(b, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rp = await rctx.newPage();
  await go(rp, '/en/pages/press');
  ok(!(await rp.evaluate(() => !!window.VNSmooth)), 'reduced motion: smooth scrolling should stay off');
  await rctx.close();

  // ——— theme editor: native scrolling ———
  const ectx = await context(b, { viewport: { width: 1440, height: 900 } }, { designMode: true });
  const ep = await ectx.newPage();
  await go(ep, '/en/pages/press');
  ok(!(await ep.evaluate(() => !!window.VNSmooth)), 'theme editor: smooth scrolling should stay off');
  await ectx.close();

  // ——— phone: native scrolling, photos still load ahead ———
  const mctx = await context(b, { ...devices['iPhone 13'] });
  const mp = await mctx.newPage();
  mp.on('pageerror', (e) => errors.push('phone pageerror ' + e.message));
  for (const u of ['/en/pages/press', '/en/collections/all', PRODUCT]) {
    await go(mp, u);
    const r = await mp.evaluate(() => ({ smooth: !!window.VNSmooth, lenis: document.documentElement.classList.contains('lenis'), waiting: document.querySelectorAll('img.vn-wait').length }));
    ok(!r.smooth && !r.lenis, 'phone ' + u + ': smooth scrolling should stay off ' + JSON.stringify(r));
    await mp.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await mp.waitForTimeout(1500);
    ok(await mp.evaluate(() => document.querySelectorAll('img.vn-wait').length) === 0, 'phone ' + u + ': photos still hidden');
  }
  await mctx.close();

  // ——— Gold Circle pop-up: waits for a pause in scrolling ———
  const pctx = await context(b, { viewport: { width: 1440, height: 900 } }, { popup: true });
  const pp = await pctx.newPage();
  await go(pp, '/en/pages/press');
  await pp.mouse.move(720, 500);
  const H = await pp.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  let seenWhileScrolling = false, t0 = Date.now();
  // scroll down past 60% and keep scrolling gently up and down for 4 seconds
  for (let i = 0; i < 40; i++) { await pp.mouse.wheel(0, Math.ceil(H * 0.7 / 40)); await pp.waitForTimeout(25); }
  while (Date.now() - t0 < 5000) {
    await pp.mouse.wheel(0, Math.random() > 0.5 ? 60 : -60);
    await pp.waitForTimeout(250);
    if (await pp.evaluate(() => !document.querySelector('[data-vn-popup]').hidden)) seenWhileScrolling = true;
  }
  ok(!seenWhileScrolling, 'pop-up opened while the visitor was scrolling');
  const ratio = await pp.evaluate(() => scrollY / (document.documentElement.scrollHeight - innerHeight));
  await pp.waitForTimeout(2200);
  const popOpen = await pp.evaluate(() => !document.querySelector('[data-vn-popup]').hidden);
  out.popup = { ratio: +ratio.toFixed(2), openedAfterPause: popOpen, seenWhileScrolling };
  ok(popOpen, 'pop-up did not open after the visitor paused past 60%');
  if (popOpen) {
    ok(await pp.evaluate(() => document.documentElement.classList.contains('lenis-stopped')), 'pop-up open: page smooth scroll not paused');
    await pp.keyboard.press('Escape');
    await pp.waitForTimeout(300);
    await pp.mouse.move(720, 400);
    const ys = await glide(pp, -100, 800);
    ok(ys[0] - ys[ys.length - 1] >= 95, 'page does not scroll after closing the pop-up');
  }
  await pctx.close();

  console.log(JSON.stringify(out, null, 1));
  console.log('errors', JSON.stringify(errors, null, 1));
  await b.close();
})();
