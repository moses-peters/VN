const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const url of ['http://127.0.0.1:5173/faq', 'http://127.0.0.1:4321/pages/faq']) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage();
    await p.route(/cdn\.shopify\.com|villaniccolai\.com|fonts\.g/, (r) => r.abort());
    await p.goto(url); await p.waitForTimeout(800);
    const r = await p.evaluate(() => {
      const f = document.querySelector('footer');
      const out = { footer: f.offsetHeight, main: document.querySelector('main').offsetHeight, header: document.querySelector('header').offsetHeight };
      const g = f.querySelector('div.grid'); Array.from(g.children).forEach((c, i) => { out['c' + i] = c.offsetHeight; Array.from(c.children).forEach((d, j) => { out['c' + i + '_' + j + d.tagName] = d.offsetHeight + '@' + d.offsetTop; }); });
      return out;
    });
    console.log(url, JSON.stringify(r));
  }
  await b.close();
})();
