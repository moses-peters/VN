const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [name, vp] of [['desk', { width: 1440, height: 900 }], ['mob', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: name === 'mob', hasTouch: name === 'mob' });
    const p = await ctx.newPage();
    await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.shopify\.com/, r => r.abort());
    await p.goto('http://127.0.0.1:4321/', { waitUntil: 'load' });
    await p.addStyleTag({ content: '[data-vn-cookie],[data-vn-cookies],[data-vn-popup]{display:none!important}' });
    await p.mouse.move(vp.width / 2, vp.height / 2);
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 400) { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(120); }
    await p.waitForTimeout(800);
    for (const [i, y] of [[1, 'gold'], [2, 'footer']].entries()) {}
    // viewport shots at each section
    const tops = await p.evaluate(() => [...document.querySelectorAll('main > section, main > div > section, main section')].map(s => Math.round(s.getBoundingClientRect().top + window.scrollY)));
    console.log(name, 'sections at', tops.join(','));
    let k = 0;
    for (const t of [...new Set(tops)]) { await p.evaluate(y => window.scrollTo(0, y), t); await p.waitForTimeout(250); await p.screenshot({ path: `/tmp/vn-assets/shots/${name}-s${k++}.png` }); }
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(300);
    await p.screenshot({ path: `/tmp/vn-assets/shots/${name}-end.png` });
    await ctx.close();
  }
  await b.close();
})();
