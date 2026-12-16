// Klaviyo lists (Moses, 16 Dec 2026): footer and pop-up → Newsletter list, Gold Circle page → Gold Circle list,
// contact with "send me news" → Contact list. Uses the public key and list IDs saved in Theme settings;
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
  const sent = [];
  await ctx.route(/a\.klaviyo\.com\//, async (r) => {
    const q = r.request();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } });
    const body = JSON.parse(q.postData() || '{}');
    const list = body.data && body.data.relationships && body.data.relationships.list && body.data.relationships.list.data.id;
    const metric = JSON.stringify(body).match(/"name":"([^"]+)"/);
    sent.push('key ' + new URL(q.url()).searchParams.get('company_id') + ' ' + new URL(q.url()).pathname.replace('/client/', '') + (list ? ' list ' + list : '') + (metric ? ' ' + metric[1] : ''));
    return r.fulfill({ status: 202, headers: { 'access-control-allow-origin': '*' }, body: '' });
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  const fill = async (form, email) => {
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
  out.errors = errs;
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
