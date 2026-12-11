// Find your piece + Gold Circle on computer and phone, plus a full test run of every page for script errors.
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:4321';
const OUT = '/tmp/pc';
(async () => {
  const b = await chromium.launch(); const errors = [];
  for (const [name, opts] of [['d', { viewport: { width: 1440, height: 900 } }], ['m', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies', 'all'); } catch (e) {} });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(name + ' ' + p.url() + ': ' + e.message));
    for (const u of ['/en', '/en/collections/all', '/en/pages/lookbook', '/en/pages/about-us', '/en/pages/gold-circle', '/en/pages/find-your-piece', '/en/pages/contact', '/en/pages/faq', '/en/products/gioda-maxi-in-cotone-stampato-e-velluto-1', '/en/pages/saved', '/en/cart']) {
      await p.goto(BASE + u); await p.waitForLoadState('networkidle');
    }
    await p.goto(BASE + '/en/pages/find-your-piece'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(300);
    await p.screenshot({ path: `${OUT}/fyp-${name}.png`, fullPage: true });
    const fields = await p.evaluate(() => [...document.querySelectorAll('#vn-styling-form [name]')].map((e) => e.name + (e.required ? '*' : '')));
    const sizes = await p.evaluate(() => { const o = {}; document.querySelectorAll('main p, main span, main input, main select, main button').forEach((el) => { if (el.closest('.sr-only') || !el.offsetParent) return; const f = getComputedStyle(el).fontSize; o[f] = (o[f] || 0) + 1; }); return o; });
    console.log('fyp', name, 'fields', JSON.stringify(fields), 'sizes', JSON.stringify(sizes));
    await p.goto(BASE + '/en/pages/find-your-piece?contact_posted=true'); await p.waitForLoadState('networkidle');
    console.log('after send', name, await p.evaluate(() => ({ done: !document.querySelector('[data-styling-done]').classList.contains('hidden'), formHidden: document.querySelector('#vn-styling-form').hidden })));
    await p.goto(BASE + '/en/pages/gold-circle'); await p.waitForLoadState('networkidle');
    console.log('gold footer signups', name, await p.locator('[data-vn-footer] [data-vn-signup]').count(), 'page signups', await p.locator('main [data-vn-signup]').count());
    await ctx.close();
  }
  console.log('errors', JSON.stringify(errors));
  await b.close();
})();
