// Klaviyo lists (Moses, 16 Dec 2026): Gold Circle list only from the Gold Circle page; footer, pop-up, homepage and
// "send me news" on a booking → Newsletter list; contact with "send me news" → Contact list; withdrawal form →
// activity "Withdrawal Requested" only (the Klaviyo flow adds it to the Withdrawal Form list), never a subscription.
// Also records the Shopify customer tags (cerchio-d-oro only from the Gold Circle page). Uses the public key and list IDs saved in Theme settings;
// requests to a.klaviyo.com are answered locally (nothing leaves this machine).
const { chromium } = require('playwright');
const B = 'http://localhost:4321';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
  await ctx.addInitScript(() => {
    let vn;
    Object.defineProperty(window, 'VN', { configurable: true, get() { return vn; }, set(v) { vn = v; } });
  });
  const sent = []; let props = null;
  await ctx.route(/a\.klaviyo\.com\//, async (r) => {
    const q = r.request();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } });
    const body = JSON.parse(q.postData() || '{}');
    const list = body.data && body.data.relationships && body.data.relationships.list && body.data.relationships.list.data.id;
    const metric = JSON.stringify(body).match(/"name":"([^"]+)"/);
    if (metric && metric[1] === 'Withdrawal Requested') props = { properties: body.data.attributes.properties, profile: body.data.attributes.profile.data.attributes };
    sent.push('key ' + new URL(q.url()).searchParams.get('company_id') + ' ' + new URL(q.url()).pathname.replace('/client/', '') + (list ? ' list ' + list : '') + (metric ? ' ' + metric[1] : ''));
    return r.fulfill({ status: 202, headers: { 'access-control-allow-origin': '*' }, body: '' });
  });
  const tags = [];
  await ctx.route(/localhost:4321\/(en\/)?contact/, async (r) => {
    const q = r.request();
    if (q.method() !== 'POST') return r.continue();
    const body = new URLSearchParams(q.postData() || '');
    if (body.get('contact[tags]') !== null) tags.push(body.get('contact[email]') + ': ' + body.get('contact[tags]'));
    if (q.isNavigationRequest()) return r.fulfill({ status: 302, headers: { location: q.headers().referer.split('#')[0].split('?')[0] + '?contact_posted=true#vn-withdrawal-form' } });
    return r.fulfill({ status: 200, body: '' });
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  const fill = async (form, email) => {
    const nm = form.locator('input[name=name]'); if (await nm.count() && await nm.isVisible()) await nm.fill('Sofia');
    const ln = form.locator('input[name=last]'); if (await ln.count() && await ln.isVisible()) await ln.fill('Rossi');
    await form.locator('input[name=email]').fill(email);
    const c = form.locator('input[name=consent]'); if (await c.count()) await c.check();
    await form.locator('button[type=submit]').click(); await p.waitForTimeout(900);
  };
  const out = {};
  await p.goto(B + '/en/pages/press'); await p.waitForTimeout(600);
  out.lists = await p.evaluate(() => window.VN.klaviyo.lists);
  await fill(p.locator('[data-vn-footer] [data-vn-signup-form]'), 'footer@example.com'); out.footer = sent.splice(0);
  await p.evaluate(() => { const el = document.querySelector('[data-vn-popup]'); el.hidden = false; });
  await fill(p.locator('[data-vn-popup] [data-vn-signup-form]'), 'popup@example.com'); out.popup = sent.splice(0);
  await p.goto(B + '/en/pages/gold-circle'); await p.waitForTimeout(600);
  await fill(p.locator('main [data-vn-signup-form]').first(), 'gold@example.com'); out.goldPage = sent.splice(0);
  await p.click('[data-vn-contact-open]'); await p.waitForTimeout(400);
  const w = p.locator('[data-vn-write] form');
  await w.locator('[name=first]').fill('Anna'); await w.locator('[name=last]').fill('Rossi');
  await w.locator('[name=email]').fill('anna@example.com'); await w.locator('[name=message]').fill('Hello');
  await w.locator('[name=consent]').check(); await w.locator('[name=news]').check();
  await w.locator('button[type=submit]').click(); await p.waitForTimeout(900);
  out.contactWithNews = sent.splice(0);
  await p.goto(B + '/en'); await p.waitForTimeout(800);
  const home = p.locator('[data-vn-signup][data-source=home] [data-vn-signup-form]');
  if (await home.count()) { await home.evaluate((f) => f.scrollIntoView()); await fill(home, 'home@example.com'); out.home = sent.splice(0); }
  else out.home = 'no homepage sign-up form in the template';
  await p.goto(B + '/en/pages/press'); await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('[data-vn-book-open]').click()); await p.waitForTimeout(400);
  const bk = p.locator('[data-vn-book] form');
  await bk.locator('[name=first]').fill('Marco'); await bk.locator('[name=last]').fill('Bianchi');
  await bk.locator('[name=email]').fill('marco@example.com'); await bk.locator('[name=phone]').fill('333 123 4567');
  await bk.locator('[name=date]').fill('2026-12-20'); await bk.locator('[name=time]').selectOption('11:00');
  await bk.locator('[name=consent]').check(); if (await bk.locator('[name=news]').count()) await bk.locator('[name=news]').check();
  await bk.locator('button[type=submit]').click(); await p.waitForTimeout(900);
  out.bookWithNews = sent.splice(0);
  await p.goto(B + '/en/pages/withdrawal-from-contract-returns?have=withdrawal-from-contract-returns'); await p.waitForTimeout(600);
  const wf = p.locator('#vn-withdrawal-form');
  await wf.locator('[name="contact[Name]"]').fill('Giulia Verdi'); await wf.locator('[name="contact[email]"]').fill('giulia@example.com');
  await wf.locator('[name="contact[Order number]"]').fill('#1042'); await wf.locator('[name="contact[Address]"]').fill('Via Roma 1, Firenze');
  await wf.locator('[name="contact[Pieces]"]').fill('Gioda Maxi'); await wf.locator('[name="contact[Declaration]"]').check();
  await Promise.all([p.waitForURL(/contact_posted=true/), wf.locator('button[type=submit]').click()]);
  await p.waitForTimeout(1200);
  out.withdrawalUrl = p.url().replace(B, '');
  out.withdrawal = sent.splice(0);
  out.withdrawalEvent = props;
  out.shopifyTags = tags;
  out.errors = errs;
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
