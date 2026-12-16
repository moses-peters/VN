const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const list = [['laptop-1366x600', { viewport: { width: 1366, height: 600 } }, '/en'], ['iphone13-en', devices['iPhone 13'], '/en'], ['iphone13-it', devices['iPhone 13'], ''], ['iphoneSE-en', devices['iPhone SE'], '/en'], ['galaxyS8-it', devices['Galaxy S8'], ''], ['iphone15promax-en', devices['iPhone 15 Pro Max'] || devices['iPhone 14 Pro Max'], '/en']];
  for (const [name, opts, pre] of list) {
    const ctx = await b.newContext({ ...opts, deviceScaleFactor: name.startsWith('laptop') ? 1 : 2 });
    if (!pre) await ctx.addCookies([{ name: 'vn_lang', value: 'it', url: 'http://localhost:4321' }]);
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    const p = await ctx.newPage();
    await p.goto('http://localhost:4321' + pre + '/pages/press'); await p.waitForTimeout(700);
    await p.evaluate(() => { document.querySelector('[data-vn-popup]').hidden = false; }); await p.waitForTimeout(900);
    const g = await p.evaluate(() => { const d = document.querySelector('[data-vn-popup] [role=dialog]'), r = d.getBoundingClientRect();
      const ph = d.querySelector('img').getBoundingClientRect(), t = d.querySelector('#gc-title').getBoundingClientRect(), band = d.querySelector('img').parentElement.getBoundingClientRect();
      return { vw: innerWidth, vh: innerHeight, top: Math.round(r.top), over: d.scrollHeight - d.clientHeight, titleBelowPhoto: t.top >= band.bottom - 1, photo: Math.round(ph.width) + 'x' + Math.round(d.querySelector('img').parentElement.getBoundingClientRect().height) }; });
    console.log(name, JSON.stringify(g));
    await p.screenshot({ path: `/tmp/fit-${name}.png` });
    await ctx.close();
  }
  await b.close();
})();
