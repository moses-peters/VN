// Pop-up sign-up (Moses, 16 Dec 2026): photo 17157, first name | last name, email + birthday (day, month) + note + consent.
// Checks: fits a 1366×600 screen without scrolling, the photo, validation, and what reaches Klaviyo (answered
// locally): a subscription to the Newsletter list and the profile property Birthday (2000-MM-DD).
const { chromium, devices } = require('playwright');
const B = 'http://localhost:4321';
(async () => {
  const b = await chromium.launch();
  const out = { problems: [] };
  for (const [name, opts, path] of [['computer-en', { viewport: { width: 1366, height: 600 } }, '/en/pages/press'], ['phone-it', devices['iPhone 13'], '/pages/press']]) {
    const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
    if (name.endsWith('it')) await ctx.addCookies([{ name: 'vn_lang', value: 'it', url: B }]);
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    const sent = [];
    await ctx.route(/a\.klaviyo\.com\//, async (r) => {
      const q = r.request();
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } });
      const body = JSON.parse(q.postData() || '{}');
      sent.push({ path: new URL(q.url()).pathname, list: body.data.relationships && body.data.relationships.list.data.id, profile: body.data.type === 'profile' ? body.data.attributes : body.data.attributes.profile.data.attributes });
      return r.fulfill({ status: 202, headers: { 'access-control-allow-origin': '*' }, body: '' });
    });
    await ctx.route(/localhost:4321\/(en\/)?contact/, (r) => r.request().method() === 'POST' ? r.fulfill({ status: 200, body: '' }) : r.continue());
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(B + path); await p.waitForTimeout(700);
    await p.evaluate(() => { document.querySelector('[data-vn-popup]').hidden = false; });
    await p.waitForTimeout(700);
    const box = p.locator('[data-vn-popup] [data-vn-signup]');
    const geo = await p.evaluate(() => {
      const d = document.querySelector('[data-vn-popup] [role=dialog]'), r = d.getBoundingClientRect();
      const img = d.querySelector('img'); 
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), scrolls: d.scrollHeight > d.clientHeight + 1, img: img && img.getAttribute('src'), vh: innerHeight };
    });
    const form = box.locator('form');
    const err = () => box.locator('[data-err]').textContent();
    const submit = async () => { await form.locator('button[type=submit]').click(); await p.waitForTimeout(500); };
    const r = { geo };
    await form.locator('[name=email]').fill('client@example.com'); await form.locator('[name=consent]').check();
    await submit(); r.noName = await err();
    await form.locator('[name=name]').fill('Sofia');
    await submit(); r.noLast = await err();
    await form.locator('[name=last]').fill('Rossi');
    r.rows = await form.evaluate((f) => ['name', 'last', 'email', 'bday_d', 'bday_m'].map((n) => { const b = f.elements[n].getBoundingClientRect(); return n + ' ' + Math.round(b.left) + ',' + Math.round(b.top) + ' w' + Math.round(b.width); }));
    await form.locator('[name=bday_d]').selectOption('31'); await submit(); r.dayOnly = await err();
    await form.locator('[name=bday_m]').selectOption('2'); await submit(); r.feb31 = await err();
    await form.locator('[name=bday_d]').selectOption('7'); await form.locator('[name=bday_m]').selectOption('3');
    await p.screenshot({ path: `/tmp/pop-filled-${name}.png` });
    await submit(); await p.waitForTimeout(800);
    r.done = await box.locator('[data-done]').isVisible();
    r.sent = sent.splice(0);
    r.errors = errs;
    if (geo.scrolls && name.startsWith('computer')) out.problems.push(name + ': pop-up scrolls');
    if (!/17157/.test(geo.img || '')) out.problems.push(name + ': photo is not 17157');
    const sub = r.sent.find((x) => x.path.endsWith('subscriptions')), prof = r.sent.find((x) => x.path.endsWith('profiles'));
    if (!sub || sub.list !== 'Upq3CQ' || sub.profile.first_name !== 'Sofia' || sub.profile.last_name !== 'Rossi') out.problems.push(name + ': subscription not to Newsletter with name');
    if (!prof || prof.profile.properties.Birthday !== '2000-03-07') out.problems.push(name + ': Birthday not saved');
    if (!r.done) out.problems.push(name + ': no thank-you');
    if (errs.length) out.problems.push(name + ': page errors');
    out[name] = r;
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
