// 29 Dec: the newsletter pop-up comes once in every visit (session), also on a browser that saw it in the last 7
// days; not twice in one visit; never on a browser that signed up.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const visit = async (opts, storage, paths) => {
    const ctx = await b.newContext({ ...opts, locale: 'en-GB' });
    await ctx.addInitScript((st) => { try { if (!sessionStorage.getItem('__init')) { sessionStorage.setItem('__init', '1'); Object.keys(st).forEach((k) => localStorage.setItem(k, st[k])); } } catch (e) { /* ignore */ } }, storage);
    await ctx.route(/a\.klaviyo\.com|cdn\.shopify\.com|static\.klaviyo\.com/, (r) => r.abort());
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(e.message));
    const out = [];
    for (const p of paths) {
      await pg.goto('http://localhost:4321' + p, { waitUntil: 'domcontentloaded' });
      const shown = await pg.waitForSelector('[data-vn-popup]:not([hidden])', { timeout: 28000 }).then(() => true, () => false);
      out.push(shown);
      if (shown) await pg.click('[data-vn-popup] [aria-label]').catch(() => pg.keyboard.press('Escape'));
    }
    await ctx.close();
    return out;
  };
  const phone = devices['iPhone 13'], comp = { viewport: { width: 1366, height: 600 } };
  const seenRecently = { 'vn.cookies.ok': '1', 'vn.popup.seen': String(Date.now() - 2 * 864e5) };
  const r1 = await visit(phone, seenRecently, ['/en', '/en/pages/lookbook']);
  console.log('phone, saw it 2 days ago: visit page 1', r1[0], '| page 2 same visit', r1[1]);
  if (!r1[0] || r1[1]) errs.push('phone session rule');
  const r2 = await visit(comp, seenRecently, ['/en/collections/all']);
  console.log('computer, saw it 2 days ago, new visit:', r2[0]);
  if (!r2[0]) errs.push('computer new visit');
  const r3 = await visit(phone, { 'vn.cookies.ok': '1', 'vn.subscribed': '2026-12-19T10:51:00Z' }, ['/en']);
  console.log('phone, signed up:', r3[0]);
  if (r3[0]) errs.push('shown to a subscriber');
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
