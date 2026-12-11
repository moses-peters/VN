// Klaviyo check: fills Theme settings → Klaviyo with test values, sends every form, and records what reaches
// a.klaviyo.com (answered locally; nothing leaves this machine).
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:4321';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
  const sent = [];
  let refusePhone = false;
  await ctx.route(/a\.klaviyo\.com\//, async (r) => {
    const req = r.request();
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } });
    const body = JSON.parse(req.postData() || '{}');
    const u = new URL(req.url());
    const hasPhone = JSON.stringify(body).includes('phone_number');
    sent.push({ path: u.pathname, company: u.searchParams.get('company_id'), revision: req.headers()['revision'], ctype: req.headers()['content-type'], body });
    if (refusePhone && hasPhone) return r.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, body: '{"errors":[{"detail":"Invalid phone number"}]}' });
    return r.fulfill({ status: 202, headers: { 'access-control-allow-origin': '*' }, body: '' });
  });
  // Theme settings → Klaviyo, as Moses will fill them (contact list left empty: it falls back to the Gold Circle list).
  await ctx.addInitScript(() => {
    let vn;
    Object.defineProperty(window, 'VN', { configurable: true, get() { return vn; }, set(v) { v.klaviyo = { key: 'AbC123', lists: { gold: 'GOLD1', contact: '', appointments: 'APPT1' } }; vn = v; } });
  });
  // Shopify answers a contact form by sending the visitor back to the same page with contact_posted=true.
  const posts = [];
  await ctx.route(/localhost:4321\/(en\/)?contact/, async (r) => {
    if (r.request().method() !== 'POST' || r.request().resourceType() !== 'document') return r.continue();
    posts.push(r.request().postData());
    const back = new URL(r.request().headers()['referer']);
    return r.fulfill({ status: 302, headers: { location: back.pathname + '?contact_posted=true' } });
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  const out = {};
  const wait = (ms) => p.waitForTimeout(ms);

  // 1. Footer Gold Circle sign-up
  await p.goto(BASE + '/pages/press?lang=en'); await p.waitForLoadState('networkidle');
  out.configured = await p.evaluate(() => window.VN && window.VN.klaviyo);
  const foot = p.locator('[data-vn-footer] [data-vn-signup-form]');
  await foot.locator('input[name=email]').fill('gold@example.com');
  await foot.locator('input[name=consent]').check();
  await foot.locator('button[type=submit]').click();
  await wait(800);
  out.footer = sent.splice(0);

  // 2. Get in touch, with "send me news"
  await p.click('[data-vn-contact-open]'); await wait(400);
  const w = p.locator('[data-vn-write] form');
  await w.locator('[name=first]').fill('Anna'); await w.locator('[name=last]').fill('Rossi');
  await w.locator('[name=email]').fill('anna@example.com'); await w.locator('[name=message]').fill('Is the red one still available?');
  await w.locator('[name=consent]').check(); await w.locator('[name=news]').check();
  await w.locator('button[type=submit]').click(); await wait(800);
  out.getInTouch = sent.splice(0);
  await p.keyboard.press('Escape');

  // 3. Book panel, no news, Italian mobile number
  await p.evaluate(() => document.querySelector('[data-vn-book-open]').click()); await wait(400);
  const bk = p.locator('[data-vn-book] form');
  await bk.locator('[name=first]').fill('Marco'); await bk.locator('[name=last]').fill('Bianchi');
  await bk.locator('[name=email]').fill('marco@example.com'); await bk.locator('[name=phone]').fill('333 123 4567');
  await bk.locator('[name=date]').fill('2026-12-20'); await bk.locator('[name=time]').selectOption('11:00');
  await bk.locator('[name=consent]').check();
  await bk.locator('button[type=submit]').click(); await wait(800);
  out.book = sent.splice(0);
  await p.keyboard.press('Escape');

  // 4. Klaviyo refuses the number: the activity goes again without it
  refusePhone = true;
  await p.evaluate(() => document.querySelector('[data-vn-book-open]').click()); await wait(400);
  await bk.locator('[name=first]').fill('Lea'); await bk.locator('[name=last]').fill('Neri');
  await bk.locator('[name=email]').fill('lea@example.com'); await bk.locator('[name=code]').selectOption({ index: 3 }); await bk.locator('[name=phone]').fill('07700 900123');
  await bk.locator('[name=date]').fill('2026-12-21'); await bk.locator('[name=time]').selectOption('15:30');
  await bk.locator('[name=consent]').check(); await bk.locator('[name=news]').check();
  await bk.locator('button[type=submit]').click(); await wait(1200);
  out.bookRetry = sent.splice(0);
  refusePhone = false;

  // 5. Contact page (Shopify's own form), with news
  await p.goto(BASE + '/pages/contact?lang=en'); await p.waitForLoadState('networkidle');
  const cf = p.locator('#vn-contact-form');
  await cf.locator('[name="contact[First name]"]').fill('Sofia'); await cf.locator('[name="contact[Surname]"]').fill('Verdi');
  await cf.locator('[name="contact[email]"]').fill('sofia@example.com'); await cf.locator('[name="contact[body]"]').fill('A collaboration idea.');
  await cf.locator('input[type=checkbox][required]').check(); await cf.locator('[name="contact[News]"]').check();
  await Promise.all([p.waitForNavigation().catch(() => 0), cf.locator('button[type=submit]').click()]);
  await p.waitForLoadState('networkidle'); await wait(800);
  out.contactPageUrl = p.url();
  out.contactPage = sent.splice(0);

  // 6. Find your piece (Shopify's own form), no news
  await p.goto(BASE + '/pages/find-your-piece?lang=en'); await p.waitForLoadState('networkidle');
  const ff = p.locator('#vn-styling-form');
  await ff.locator('[name="contact[First name]"]').fill('Luca'); await ff.locator('[name="contact[Surname]"]').fill('Gialli');
  await ff.locator('[name="contact[email]"]').fill('luca@example.com'); await ff.locator('[name="contact[Phone]"]').fill('3401112233');
  await ff.locator('[name="contact[Date]"]').fill('2026-12-22'); await ff.locator('[name="contact[Time]"]').selectOption('16:00');
  await ff.locator('input[type=checkbox][required]').check();
  await Promise.all([p.waitForNavigation().catch(() => 0), ff.locator('button[type=submit]').click()]);
  await p.waitForLoadState('networkidle'); await wait(800);
  out.fypUrl = p.url();
  out.fyp = sent.splice(0);
  // reload: nothing is sent twice
  await p.reload(); await p.waitForLoadState('networkidle'); await wait(500);
  out.fypReload = sent.splice(0).length;
  out.posts = posts.map((x) => decodeURIComponent(x).slice(0, 160));
  out.errors = errs;
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
