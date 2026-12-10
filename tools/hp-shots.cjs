const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [name, vp] of [['desk', { width: 1440, height: 900 }], ['mob', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: name === 'mob', hasTouch: name === 'mob' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ' ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(name + ' console ' + m.text()); });
    await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.shopify\.com/, r => r.abort());
    await p.goto('http://127.0.0.1:4321/', { waitUntil: 'load' });
    await p.evaluate(() => { try { localStorage.setItem('vn.cookies', 'ok'); } catch (e) {} });
    await p.addStyleTag({ content: '[data-vn-cookie],[data-vn-cookies]{display:none!important}' });
    await p.mouse.move(vp.width/2, vp.height/2); await p.waitForTimeout(600);
    await p.screenshot({ path: `/tmp/vn-assets/shots/${name}-0.png` });
    await p.mouse.wheel(0, 500); await p.waitForTimeout(500);
    await p.screenshot({ path: `/tmp/vn-assets/shots/${name}-500.png` });
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
    await p.screenshot({ path: `/tmp/vn-assets/shots/${name}-full.png`, fullPage: true });
    const h = await p.evaluate(() => document.documentElement.scrollHeight);
    console.log(name, 'height', h);
    await ctx.close();
  }
  console.log('ERRORS', JSON.stringify(errs));
  await b.close();
})();
