// 2 Jan 2027: the newsletter pop-up comes 3 seconds into every visit, for everyone (also people who signed up);
// not again when moving between pages or reloading within a visit; again after 30 minutes or arriving from outside.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const shownWithin = (pg, ms) => pg.waitForSelector('[data-vn-popup]:not([hidden])', { timeout: ms }).then(() => true, () => false);
  const closePop = (pg) => pg.click('[data-vn-popup] [data-vn-close]').catch(() => pg.keyboard.press('Escape'));
  for (const [name, opts] of [['phone', devices['iPhone 13']], ['computer', { viewport: { width: 1366, height: 600 } }]]) {
    const ctx = await b.newContext({ ...opts, locale: 'en-GB' });
    // a browser that signed up and saw the pop-up a minute ago in another tab (old and new marks)
    await ctx.addInitScript(() => { try { if (!localStorage.getItem('__init')) { localStorage.setItem('__init', '1'); localStorage.setItem('vn.cookies.ok', '1'); localStorage.setItem('vn.subscribed', '2026-12-19T10:51:00Z'); localStorage.setItem('vn.popup.seen', String(Date.now())); localStorage.setItem('vn.popup.at', String(Date.now() - 60e3)); } } catch (e) {} });
    await ctx.route(/a\.klaviyo\.com|cdn\.shopify\.com|static\.klaviyo\.com/, (r) => r.abort());
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(name + ': ' + e.message));
    const row = {};
    let t0 = Date.now();
    await pg.goto('http://localhost:4321/en', { waitUntil: 'domcontentloaded' });
    row.newVisit = await shownWithin(pg, 7000); row.secs = ((Date.now() - t0) / 1000).toFixed(1);
    await closePop(pg); await pg.waitForTimeout(400);
    // click an internal link (same visit)
    await pg.goto('http://localhost:4321/en/pages/lookbook', { waitUntil: 'domcontentloaded', referer: 'http://localhost:4321/en' });
    row.nextPage = await shownWithin(pg, 5000);
    // reload (same visit)
    await pg.reload({ waitUntil: 'domcontentloaded' });
    row.reload = await shownWithin(pg, 5000);
    // 31 minutes later, same tab, reload
    await pg.evaluate(() => localStorage.setItem('vn.popup.at', String(Date.now() - 31 * 60e3)));
    await pg.reload({ waitUntil: 'domcontentloaded' });
    row.after31min = await shownWithin(pg, 7000);
    await closePop(pg); await pg.waitForTimeout(400);
    // arriving from Instagram in the same tab
    await pg.goto('http://localhost:4321/en/collections/all', { waitUntil: 'domcontentloaded', referer: 'https://l.instagram.com/' });
    row.fromInstagram = await shownWithin(pg, 7000);
    console.log(name, JSON.stringify(row));
    if (!row.newVisit || row.nextPage || row.reload || !row.after31min || !row.fromInstagram || +row.secs > 5.5) errs.push(name + ' ' + JSON.stringify(row));
    await ctx.close();
  }
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
