// Legal pages (15 Dec 2026): every policy in EN and IT on computer and phone; no page overflow, brand fonts, tables, form.
// node pol-check.cjs [outdir]
const { chromium, devices } = require('playwright');
const OUT = process.argv[2] || '/tmp/polshots';
const HAVE = 'terms-of-sale,returns-and-refund-policy,withdrawal-from-contract-returns,shipping-policy,privacy-policy,cookie-policy,legal-notice';
const PAGES = HAVE.split(',');
(async () => {
  const b = await chromium.launch();
  const problems = [];
  for (const [name, opts] of [['computer', { viewport: { width: 1366, height: 600 } }], ['phone', devices['iPhone 13']]]) {
    const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.cookies.ok', '1'); localStorage.setItem('vn.subscribed', '1'); } catch (e) {} });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    for (const lang of ['/en', '']) {
      if (!lang) await ctx.addCookies([{ name: 'vn_lang', value: 'it', url: 'http://localhost:4321' }]);
      for (const h of PAGES.concat(['policies/refund-policy', 'policies/privacy-policy'])) {
        const url = `http://localhost:4321${lang}/${h.startsWith('policies') ? h : 'pages/' + h}?have=${h.startsWith('policies') ? '' : HAVE}`;
        await p.goto(url, { waitUntil: 'load' });
        await p.waitForTimeout(150);
        const r = await p.evaluate(() => {
          const a = document.querySelector('[data-vn-policy]');
          const h1 = a && a.querySelector('h1');
          const body = a && a.querySelector('.vn-pol-body');
          const over = document.documentElement.scrollWidth - window.innerWidth;
          const tables = [...document.querySelectorAll('.vn-pol-table')].map((t) => ({ w: t.getBoundingClientRect().width, sw: t.scrollWidth, cw: t.clientWidth }));
          const tooWide = tables.filter((t) => t.w > window.innerWidth);
          return {
            kind: a && a.dataset.vnPolicy, title: h1 && h1.textContent.trim(), h1font: h1 && getComputedStyle(h1).fontFamily.split(',')[0],
            bodyfont: body && getComputedStyle(body).fontFamily.split(',')[0], size: body && getComputedStyle(body).fontSize,
            words: body ? body.innerText.split(/\s+/).length : 0, over, tables: tables.length, tooWide: tooWide.length,
            form: !!document.querySelector('#vn-withdrawal-form'), err: /Liquid|vn\.s\.|⟦|undefined/.test(a ? a.innerText : ''),
            h2: a ? a.querySelectorAll('h2').length : 0,
          };
        });
        const line = `${name} ${lang || '/it'} ${h}: ${r.kind} "${r.title}" h1 ${r.h1font} body ${r.bodyfont} ${r.size} words ${r.words} sections ${r.h2} tables ${r.tables} form ${r.form} over ${r.over}`;
        console.log(line);
        if (!r.kind || r.over > 0 || r.tooWide || r.err || r.words < 150) problems.push(line + ` tooWide ${r.tooWide} err ${r.err}`);
        if (lang === '/en' || (h === 'legal-notice' && name === 'phone')) {
          const slug = (lang ? '' : 'it-') + h.replace('/', '-');
          if (name === 'computer' && ['terms-of-sale', 'withdrawal-from-contract-returns', 'cookie-policy', 'legal-notice'].includes(h)) {
            await p.screenshot({ path: `${OUT}/${name}-${slug}-top.png` });
            if (h === 'withdrawal-from-contract-returns') { await p.locator('#vn-withdrawal-form').scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -80)); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/${name}-${slug}-form.png` }); }
            if (h === 'cookie-policy') { await p.locator('.vn-pol-table').first().scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -120)); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/${name}-${slug}-table.png` }); }
          }
          if (name === 'phone' && ['terms-of-sale', 'cookie-policy', 'withdrawal-from-contract-returns', 'legal-notice'].includes(h)) {
            await p.screenshot({ path: `${OUT}/${name}-${slug}-top.png` });
            if (h === 'cookie-policy') { await p.locator('.vn-pol-table').first().scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -120)); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/${name}-${slug}-table.png` }); }
          }
        }
      }
    }
    if (errs.length) problems.push(name + ' page errors: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log('problems', problems.length ? problems : 'none');
})();
