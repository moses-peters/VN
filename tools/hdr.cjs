// Header checks: Shop menu on hover (computer), search panel with results, phone menu, account and payment icons.
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:4321';
const A = '/home/claude/vn-src/assets/';
(async () => {
  const b = await chromium.launch();
  const out = {};
  for (const [name, opts] of [['d', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }], ['m', { ...devices['iPhone 13'], deviceScaleFactor: 1 }]]) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    await ctx.route(/villaniccolai\.com\/media\//, (r) => r.fulfill({ path: A + 'vn-os-16967-864.jpg', contentType: 'image/jpeg' }));
    await ctx.route(/cdn\.shopify\.com\/.*\.(jpg|jpeg|png|webp)/i, (r) => r.fulfill({ path: A + 'vn-lb-16942-1080.jpg', contentType: 'image/jpeg' }));
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    for (const u of ['/?lang=en', '/pages/about-us?lang=en']) {
      await p.goto(BASE + u); await p.waitForLoadState('networkidle'); await p.waitForTimeout(600);
      const slug = u.includes('pages') ? 'page' : 'home';
      if (name === 'd') {
        await p.hover('[data-vn-header] .vn-mega > a');
        await p.waitForTimeout(500);
        await p.evaluate(async () => { await Promise.all([...document.querySelectorAll('.vn-mega-panel img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => 0); })); });
        await p.waitForTimeout(300);
        const vis = await p.evaluate(() => { const el = document.querySelector('.vn-mega-panel'); const cs = getComputedStyle(el); const h = getComputedStyle(document.querySelector('[data-vn-header]')); return { vis: cs.visibility, op: cs.opacity, headerBg: h.backgroundColor, headerColor: h.color, rect: el.getBoundingClientRect().toJSON() }; });
        out[name + '-' + slug + '-mega'] = vis;
        await p.screenshot({ path: `/tmp/pc/hdr-mega-${slug}.png` });
        // moving down into the panel keeps it open
        const r = vis.rect;
        await p.mouse.move(r.x + 120, r.y + 60, { steps: 8 });
        await p.waitForTimeout(400);
        out[name + '-' + slug + '-mega-still'] = await p.evaluate(() => getComputedStyle(document.querySelector('.vn-mega-panel')).visibility);
        await p.mouse.move(700, 800); await p.waitForTimeout(500);
        out[name + '-' + slug + '-mega-after'] = await p.evaluate(() => getComputedStyle(document.querySelector('.vn-mega-panel')).visibility);
      }
      // search
      const btn = name === 'd' ? '[data-vn-header] [data-vn-search-open]' : '[data-vn-header] [data-vn-search-open]';
      await p.click(btn);
      await p.waitForTimeout(500);
      out[name + '-' + slug + '-search-focus'] = await p.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-vn-search-input'));
      await p.screenshot({ path: `/tmp/pc/hdr-search0-${name}-${slug}.png` });
      await p.keyboard.type('gioda velluto');
      await p.waitForTimeout(500);
      await p.evaluate(async () => { await Promise.all([...document.querySelectorAll('[data-vn-search-results] img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => 0); })); });
      await p.waitForTimeout(300);
      out[name + '-' + slug + '-search'] = await p.evaluate(() => ({ cards: document.querySelectorAll('[data-vn-search-results] .group').length, text: document.querySelector('[data-vn-search-results] p').textContent }));
      await p.screenshot({ path: `/tmp/pc/hdr-search1-${name}-${slug}.png` });
      await p.fill('[data-vn-search-input]', 'zzzz');
      await p.waitForTimeout(300);
      out[name + '-' + slug + '-search-none'] = await p.evaluate(() => document.querySelector('[data-vn-search-results]').textContent.trim());
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
      out[name + '-' + slug + '-search-closed'] = await p.evaluate(() => document.querySelector('[data-vn-search]').hidden);
      if (name === 'm') {
        await p.click('[data-vn-menu-open]'); await p.waitForTimeout(600);
        await p.screenshot({ path: `/tmp/pc/hdr-menu-m-${slug}.png` });
        // the phone menu shows the header's own links (Shop, Lookbook, Our Story, Gold Circle, Contact), EN / IT, account and saved
        const menu = await p.evaluate(() => {
          const m = document.querySelector('[data-vn-menu]');
          const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
          const head = [...document.querySelectorAll('[data-vn-header] nav[aria-label] > a, [data-vn-header] nav[aria-label] > .vn-mega > a, [data-vn-header] a.link-underline.xl\\:inline')].map((a) => new URL(a.href).pathname);
          return { links: [...m.querySelectorAll('nav a')].filter(vis).map((a) => new URL(a.href).pathname), head, langs: m.querySelectorAll('[data-vn-lang]').length, icons: [...m.querySelectorAll('a[aria-label]')].filter(vis).map((a) => a.getAttribute('aria-label')) };
        });
        out['m-' + slug + '-menu'] = menu;
        if (JSON.stringify(menu.links) !== JSON.stringify(menu.head)) errs.push('phone menu links differ from the header: ' + JSON.stringify(menu));
        await p.click('[data-vn-menu] nav a >> nth=1'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(300);
        out['m-' + slug + '-menu-link'] = new URL(p.url()).pathname;
        await p.goBack(); await p.waitForLoadState('networkidle'); await p.waitForTimeout(300);
      }
      await p.screenshot({ path: `/tmp/pc/hdr-top-${name}-${slug}.png` });
    }
    out[name + '-errors'] = errs;
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
