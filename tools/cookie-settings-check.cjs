// Footer "Cookie Settings": opens Shopify's cookie banner preferences when Shopify's banner is on
// (window.privacyBanner), else the theme's own notice. The theme notice never shows beside Shopify's.
const { chromium } = require('playwright');
const BASE = 'http://localhost:4321';
const stub = (delay) => `
  window.__prefs = 0;
  setTimeout(function () { window.privacyBanner = { showPreferences: function () { window.__prefs++; return Promise.resolve(); } }; }, ${delay});
`;
(async () => {
  const b = await chromium.launch();
  const problems = [];
  const run = async (name, init, fn) => {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 600 } });
    if (init) await ctx.addInitScript(init);
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE + '/pages/contact', { waitUntil: 'load' });
    await fn(p);
    if (errs.length) problems.push(name + ': ' + errs.join(' | '));
    await ctx.close();
  };
  const own = p => p.evaluate(() => !document.querySelector('[data-vn-cookies]').hidden);
  const clickSettings = p => p.evaluate(() => document.querySelector('[data-vn-cookie-settings]').click());

  await run('no Shopify banner', null, async p => {
    if (await own(p)) problems.push('no banner: own notice shown before the wait');
    await p.waitForTimeout(1900);
    if (!(await own(p))) problems.push('no banner: own notice not shown');
    await p.evaluate(() => document.querySelector('[data-vn-cookies] [data-vn-close]').click());
    if (await own(p)) problems.push('no banner: Got it did not close');
    await clickSettings(p); await p.waitForTimeout(2300);
    if (!(await own(p))) problems.push('no banner: Cookie Settings did not reopen own notice');
  });
  await run('Shopify banner present', stub(0), async p => {
    await p.waitForTimeout(1900);
    if (await own(p)) problems.push('banner: own notice shown beside Shopify banner');
    await clickSettings(p); await p.waitForTimeout(300);
    const n = await p.evaluate(() => window.__prefs);
    if (n !== 1) problems.push('banner: showPreferences called ' + n + ' times');
    if (await own(p)) problems.push('banner: own notice shown after Cookie Settings');
  });
  await run('Shopify banner loads late', stub(2500), async p => {
    await p.waitForTimeout(1700);
    await clickSettings(p); await p.waitForTimeout(1200);
    const n = await p.evaluate(() => window.__prefs);
    if (n !== 1) problems.push('late banner: showPreferences called ' + n + ' times');
    if (await own(p)) problems.push('late banner: own notice shown');
  });
  // policy pages: new cookie rows and dates
  for (const [lang, path, want] of [['en', '/pages/cookie-policy', ['_shopify_analytics', '_shopify_marketing', '16 December 2026', 'Only if you accept']],
                                    ['it', '/pages/cookie-policy', ['_shopify_analytics', '16 dicembre 2026', 'Solo se accetti']],
                                    ['en', '/pages/privacy-policy', ['16 December 2026', 'only if you accept them in the cookie banner']],
                                    ['en', '/pages/terms-of-sale', ['15 December 2026']]]) {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 600 } });
    if (lang === 'it') await ctx.addCookies([{ name: 'vn_lang', value: 'it', url: BASE }]);
    const p = await ctx.newPage();
    await p.goto(BASE + path + '?have=cookie-policy,privacy-policy,terms-of-sale', { waitUntil: 'load' });
    const t = await p.evaluate(() => document.body.innerText);
    for (const w of want) if (!t.toLowerCase().includes(w.toLowerCase())) problems.push(lang + ' ' + path + ': missing "' + w + '"');
    if (/\bNone\.|\bNessuno\./.test(t) && path.includes('cookie')) problems.push(lang + ' cookie page still says None');
    await ctx.close();
  }
  console.log('problems', problems.length ? problems : 'none');
  await b.close();
})();
