// Lookbook: the piece under the opened photo (23 Dec). Real stock as on the live shop (products.json, 23 Dec) is put
// into vn-live, then every photo is opened: linked photos show the name (+ "Sold Out" for sold pieces), others nothing.
const { chromium, devices } = require('playwright');
const SOLD = ['borsa-gioda-mini-in-pelliccia','borsa-gioda-medium-in-pelle-di-tapiro-2','borsa-gioda-medium-in-pelle-di-tapiro-1','borsa-giotto-medium-in-pelle-di-tapiro','gioda-medium-in-naplak','beatrice-in-paillettes-reversibili-2','beatrice-in-paillettes-reversibili-1','gioda-maxi-in-canvas-stampato-2','domenica-in-pelle-di-tapiro','gioda-maxi-in-seta-jacquard','gioda-maxi-in-pelle-di-tapiro','borsa-gioda-maxi-in-tela-toscana-1','borsa-gioda-maxi-in-tela-toscana'];
const EXTRA = [['borsa-gioda-mini-in-pelliccia','Borsa Gioda mini in pelliccia'],['borsa-giotto-medium-in-pelliccia','Borsa Gioda medium in Pelliccia'],['borsa-gioda-medium-in-pelle-di-tapiro-2','Borsa Gioda maxi in pelle di Tapiro'],['borsa-gioda-medium-in-pelle-di-tapiro-1','Borsa Gioda medium in pelle di Tapiro'],['borsa-giotto-medium-in-pelle-di-tapiro','Borsa Gioda medium in pelle di Tapiro']];
const lang = process.argv[2] || 'en';
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [name, opts] of [['computer', { viewport: { width: 1366, height: 600 } }], ['phone', devices['iPhone 13']]]) {
    const ctx = await b.newContext({ ...opts, locale: lang === 'it' ? 'it-IT' : 'en-GB' });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.cookies.ok', '1'); localStorage.setItem('vn.popup.seen', '1'); } catch (e) { /* ignore */ } });
    if (lang === 'it') await ctx.addCookies([{ name: 'vn_lang', value: 'it', url: 'http://localhost:4321' }]);
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(name + ': ' + e.message));
    await pg.route(/\/pages\/lookbook/, async (route) => {
      const r = await route.fetch(); let html = await r.text();
      html = html.replace(/(id="vn-live">)([\s\S]*?)(<\/script>)/, (m, a, j, c) => {
        const d = JSON.parse(j);
        d.forEach((p) => { p.available = !SOLD.includes(p.handle); });
        EXTRA.forEach(([h, t]) => d.push({ handle: h, title: t, text: '', images: [], available: !SOLD.includes(h), price: 500, variantId: 1, createdAt: '2026-12-19' }));
        return a + JSON.stringify(d) + c;
      });
      route.fulfill({ response: r, body: html });
    });
    await pg.goto('http://localhost:4321' + (lang === 'en' ? '/en' : '') + '/pages/lookbook', { waitUntil: 'networkidle' });
    const n = await pg.$$eval('[data-g-thumb]', (a) => a.length);
    const rows = [];
    await pg.click('[data-g-thumb="0"]');
    for (let i = 0; i < n; i++) {
      await pg.waitForTimeout(60);
      const r = await pg.evaluate(() => {
        const th = document.querySelector('[data-g-thumb="' + (parseInt(location.hash.slice(1), 10) - 1) + '"]');
        const box = document.querySelector('[data-g-piece]');
        const a = document.querySelector('[data-g-piece-link]'), s = document.querySelector('[data-g-piece-sold]');
        const nav = document.querySelector('[data-g-go="1"]').getBoundingClientRect(), pb = box.getBoundingClientRect();
        return { i: location.hash, p: th.getAttribute('data-p') || '', shown: !box.hidden && pb.width > 0, text: box.hidden ? '' : a.textContent, href: a.getAttribute('href'), sold: !s.hidden, inView: pb.bottom <= innerHeight + 1, overlap: !box.hidden && pb.left < nav.right + 8 && pb.top < nav.bottom && pb.bottom > nav.top };
      });
      rows.push(r);
      if (r.p) {
        if (!r.shown) errs.push(`${name} ${r.i} ${r.p}: not shown`);
        if (r.sold !== SOLD.includes(r.p)) errs.push(`${name} ${r.i} ${r.p}: sold ${r.sold}`);
        if (!r.href.endsWith('/products/' + r.p)) errs.push(`${name} ${r.i} href ${r.href}`);
        if (!r.inView) errs.push(`${name} ${r.i} below the screen`);
        if (r.overlap) errs.push(`${name} ${r.i} overlaps the nav`);
      } else if (r.shown) errs.push(`${name} ${r.i}: shown with no piece`);
      await pg.click('[data-g-go="1"]');
    }
    if (name === 'computer') rows.filter((r) => r.p).forEach((r) => console.log(r.i, r.p, '|', r.text, r.sold ? '| SOLD' : '', '|', r.href));
    for (const p of ['borsa-giotto-medium-in-pelle-di-tapiro', 'gioda-maxi-in-canvas-stampato-1']) {
      const k = await pg.$eval('[data-p="' + p + '"]', (e) => e.getAttribute('data-g-thumb'));
      await pg.evaluate((k) => { location.hash = '#' + (+k + 1); }, k);
      await pg.waitForTimeout(700);
      await pg.screenshot({ path: `/tmp/lbchk/${name}-${lang}-${p}.png` });
    }
    await ctx.close();
  }
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
