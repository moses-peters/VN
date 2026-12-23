// Lookbook (23 Dec, second ask): no name under the opened photo; a photo with a piece is itself the link to its page,
// a photo without one turns the page like before. Opens every photo on a computer and a phone, in en and it.
const { chromium, devices } = require('playwright');
const lang = process.argv[2] || 'en';
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [name, opts] of [['computer', { viewport: { width: 1366, height: 600 } }], ['phone', devices['iPhone 13']]]) {
    const ctx = await b.newContext({ ...opts, locale: lang === 'it' ? 'it-IT' : 'en-GB' });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.cookies.ok', '1'); localStorage.setItem('vn.popup.seen', String(Date.now())); } catch (e) { /* ignore */ } });
    if (lang === 'it') await ctx.addCookies([{ name: 'vn_lang', value: 'it', url: 'http://localhost:4321' }]);
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(name + ': ' + e.message));
    const base = 'http://localhost:4321' + (lang === 'en' ? '/en' : '') + '/pages/lookbook';
    await pg.goto(base, { waitUntil: 'networkidle' });
    const n = await pg.$$eval('[data-g-thumb]', (a) => a.length);
    await pg.click('[data-g-thumb="0"]');
    let linked = 0;
    for (let i = 0; i < n; i++) {
      await pg.waitForTimeout(60);
      const r = await pg.evaluate(() => {
        const k = parseInt(location.hash.slice(1), 10) - 1;
        const th = document.querySelector('[data-g-thumb="' + k + '"]');
        const img = document.querySelector('[data-g-big]'), ib = img.getBoundingClientRect();
        const at = document.elementFromPoint(ib.left + ib.width / 2, ib.top + ib.height / 2);
        const a = at && at.closest('a');
        const side = document.elementFromPoint(Math.max(2, ib.left - 12), ib.top + ib.height / 2);
        const text = document.querySelector('[data-g-show] nav').innerText.replace(/\s+/g, ' ').trim();
        return { k, p: th.getAttribute('data-p') || '', centerIsImg: at === img, href: a ? a.getAttribute('href') : null, centerZone: at && at.getAttribute('data-g-zone'), sideZone: side && side.getAttribute('data-g-zone'), sideLeft: ib.left, text };
      });
      if (!/^(PREV|PREC\.) ?\/ ?(NEXT|SUCC\.) (SHOW ALL|MOSTRA TUTTE)( \d+ \/ \d+)?$/i.test(r.text)) errs.push(`${name} #${r.k + 1} nav text: ${r.text}`);
      if (r.p) {
        linked++;
        if (!r.centerIsImg || !r.href || !r.href.endsWith('/products/' + r.p)) errs.push(`${name} #${r.k + 1} ${r.p}: photo not linked (${r.href})`);
        if (r.sideLeft > 20 && r.sideZone !== '-1') errs.push(`${name} #${r.k + 1}: beside the photo is not prev`);
      } else if (r.href || r.centerZone === null) errs.push(`${name} #${r.k + 1}: no piece but center is ${r.href || 'not a zone'}`);
      await pg.click('[data-g-go="1"]');
    }
    // a real click / tap on a linked photo opens the product page
    const k = await pg.$eval('[data-p="gioda-maxi-in-canvas-stampato-1"]', (e) => +e.getAttribute('data-g-thumb'));
    await pg.evaluate((k) => { location.hash = '#' + (k + 1); }, k);
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: `/tmp/lbchk/${name}-${lang}-linked.png` });
    const ib = await pg.$eval('[data-g-big]', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await Promise.all([pg.waitForURL(/\/products\/gioda-maxi-in-canvas-stampato-1/, { timeout: 5000 }).catch(() => errs.push(name + ': click did not open the product')), name === 'phone' ? pg.touchscreen.tap(ib.x, ib.y) : pg.mouse.click(ib.x, ib.y)]);
    console.log(name, lang, 'photos', n, 'linked', linked, 'after click:', pg.url().replace('http://localhost:4321', ''));
    await ctx.close();
  }
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
