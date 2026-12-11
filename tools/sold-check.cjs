const { chromium, devices } = require('playwright');
const OUT = '/tmp/pc';
(async () => {
  const b = await chromium.launch(); const errors = [];
  for (const [name, opts] of [['d', { viewport: { width: 1440, height: 900 } }], ['m', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    await p.goto('http://localhost:4321/en/collections/all'); await p.waitForLoadState('networkidle');
    const sold = p.locator('[data-vn-similar]');
    console.log(name, 'sold cards', await sold.count());
    if (!(await sold.count())) { await ctx.close(); continue; }
    await sold.first().scrollIntoViewIfNeeded();
    await sold.first().click(); await p.waitForTimeout(300);
    const card = p.locator('[data-card]').filter({ has: p.locator('[data-similar-panel]:not([hidden])') }).first();
    console.log(name, 'panel open', await p.locator('[data-similar-panel]:not([hidden])').count(), 'similar links', await card.locator('[data-similar-panel] a').count());
    const bb = await card.boundingBox();
    await p.screenshot({ path: `${OUT}/sold-${name}.png`, clip: { x: Math.max(0, bb.x - 10), y: Math.max(0, bb.y - 10), width: Math.min(bb.width * (name === 'd' ? 2.2 : 2) + 20, opts.viewport ? 1440 : 390), height: bb.height + 20 } });
    await card.locator('[data-vn-book-open]').click(); await p.waitForTimeout(500);
    console.log(name, 'drawer open', await p.locator('[data-vn-book]:not([hidden])').count(), 'piece', await p.inputValue('[data-vn-book-form] [name=piece]'));
    await p.screenshot({ path: `${OUT}/book-${name}.png` });
    await p.click('[data-vn-book-form] button[type=submit]'); await p.waitForTimeout(200);
    console.log(name, 'empty submit error', await p.textContent('[data-vn-book] [data-err]'));
    await p.fill('[data-vn-book-form] [name=first]', 'Test'); await p.fill('[data-vn-book-form] [name=last]', 'Person');
    await p.fill('[data-vn-book-form] [name=email]', 'test@example.com'); await p.fill('[data-vn-book-form] [name=phone]', '3331234567');
    await p.fill('[data-vn-book-form] [name=date]', '2026-12-20'); await p.selectOption('[data-vn-book-form] [name=time]', '15:30');
    await p.check('[data-vn-book-form] [name=consent]');
    const req = p.waitForRequest((r) => r.url().includes('/contact') && r.method() === 'POST', { timeout: 3000 }).catch(() => null);
    await p.click('[data-vn-book-form] button[type=submit]');
    const r = await req; console.log(name, 'posted', r ? decodeURIComponent(r.postData()).replace(/\+/g, ' ').slice(0, 400) : 'none');
    await p.waitForTimeout(500);
    console.log(name, 'done shown', await p.locator('[data-vn-book] [data-done]:not([hidden])').count());
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    console.log(name, 'closed', await p.locator('[data-vn-book][hidden]').count());
    await ctx.close();
  }
  console.log('errors', JSON.stringify(errors));
  await b.close();
})();
