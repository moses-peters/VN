// 29 Dec: (1) lookbook photos with a piece are links to the piece (grid and big view), the others open large;
// (2) the newsletter pop-up appears for a new visitor (25 s) and its sign-up goes to the Klaviyo Newsletter list.
const { chromium, devices } = require('playwright');
const LIST = process.argv[2] || 'Upq3CQ';
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [name, opts] of [['computer', { viewport: { width: 1366, height: 600 } }], ['phone', devices['iPhone 13']]]) {
    // lookbook
    let ctx = await b.newContext({ ...opts, locale: 'en-GB' });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.cookies.ok', '1'); localStorage.setItem('vn.popup.seen', String(Date.now())); } catch (e) { /* ignore */ } });
    let pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(name + ' lookbook: ' + e.message));
    await pg.goto('http://localhost:4321/en/pages/lookbook', { waitUntil: 'networkidle' });
    const th = await pg.$$eval('[data-g-thumb]', (a) => a.map((e) => ({ tag: e.tagName, p: e.getAttribute('data-p') || '', href: e.getAttribute('href') })));
    const linked = th.filter((t) => t.p);
    linked.forEach((t) => { if (t.tag !== 'A' || t.href !== '/en/products/' + t.p) errs.push(`${name} grid ${t.p}: ${t.tag} ${t.href}`); });
    th.filter((t) => !t.p).forEach((t) => { if (t.tag !== 'BUTTON') errs.push(`${name} grid: photo without piece is ${t.tag}`); });
    // tap a linked photo in the grid -> product page
    const a = await pg.$('a[data-p="gioda-maxi-in-canvas-stampato-1"]');
    await a.scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
    const bb = await a.boundingBox();
    await Promise.all([pg.waitForURL(/\/products\/gioda-maxi-in-canvas-stampato-1/, { timeout: 5000 }).catch(() => errs.push(name + ': grid tap did not open the product')),
      name === 'phone' ? pg.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2) : pg.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2)]);
    const afterGrid = pg.url().replace('http://localhost:4321', '');
    // a photo without a piece opens large; PREV/NEXT onto a linked one, tap the big photo -> product
    await pg.goto('http://localhost:4321/en/pages/lookbook', { waitUntil: 'networkidle' });
    const free = await pg.$('button[data-g-thumb="1"]');
    await free.scrollIntoViewIfNeeded(); await free.click();
    await pg.waitForTimeout(300);
    const open = await pg.evaluate(() => !document.querySelector('[data-g-show]').hidden && location.hash === '#2');
    if (!open) errs.push(name + ': photo without a piece did not open large');
    await pg.click('[data-g-go="1"]'); await pg.waitForTimeout(500); // #3 = orange bags, linked
    const ib = await pg.$eval('[data-g-big]', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await Promise.all([pg.waitForURL(/\/products\/borsa-gioda-medium-in-paracadute/, { timeout: 5000 }).catch(() => errs.push(name + ': big photo tap did not open the product')),
      name === 'phone' ? pg.touchscreen.tap(ib.x, ib.y) : pg.mouse.click(ib.x, ib.y)]);
    console.log(name, 'grid photos', th.length, 'links', linked.length, '| grid tap ->', afterGrid, '| big tap ->', pg.url().replace('http://localhost:4321', ''));
    await ctx.close();

    // pop-up, new visitor (no storage), on the homepage and the lookbook
    for (const path of ['/en', '/en/pages/lookbook']) {
      ctx = await b.newContext({ ...opts, locale: 'en-GB' });
      await ctx.addInitScript(() => { try { localStorage.setItem('vn.cookies.ok', '1'); } catch (e) { /* ignore */ } });
      const sent = [];
      await ctx.route(/a\.klaviyo\.com/, (route) => { sent.push({ url: route.request().url(), body: route.request().postData() || '' }); route.fulfill({ status: 202, body: '' }); });
      await ctx.route(/cdn\.shopify\.com|static\.klaviyo\.com/, (route) => route.abort());
      pg = await ctx.newPage();
      pg.on('pageerror', (e) => errs.push(name + ' ' + path + ': ' + e.message));
      await pg.goto('http://localhost:4321' + path, { waitUntil: 'domcontentloaded' });
      const t0 = Date.now();
      await pg.waitForSelector('[data-vn-popup]:not([hidden])', { timeout: 40000 }).catch(() => errs.push(`${name} ${path}: no pop-up after 40 s`));
      const secs = ((Date.now() - t0) / 1000).toFixed(1);
      if (path === '/en') {
        await pg.screenshot({ path: `/tmp/lbchk/popup-${name}.png` });
        const f = '[data-vn-popup] form';
        await pg.fill(f + ' [name=name]', 'Test'); await pg.fill(f + ' [name=last]', 'Visitor'); await pg.fill(f + ' [name=email]', 'popup-check@example.com');
        await pg.check(f + ' [name=consent]').catch(() => {});
        await pg.click(f + ' [type=submit]');
        await pg.waitForTimeout(2500);
        const sub = sent.find((s) => /subscription/.test(s.url));
        const listId = sub ? (JSON.parse(sub.body).data.relationships.list.data.id) : null;
        if (listId !== LIST) errs.push(`${name}: pop-up sign-up went to list ${listId}`);
        console.log(name, path, 'pop-up after', secs, 's | list', listId, '| key', sub && new URL(sub.url).searchParams.get('company_id'));
      } else console.log(name, path, 'pop-up after', secs, 's');
      await ctx.close();
    }
  }
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
