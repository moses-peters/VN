const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [name, vp] of [['desk', { width: 1440, height: 900 }], ['mob', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp, isMobile: name === 'mob', hasTouch: name === 'mob' });
    const p = await ctx.newPage();
    await p.route(/fonts\.(googleapis|gstatic)\.com|cdn\.shopify\.com/, r => r.abort());
    await p.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', String(Date.now())); localStorage.setItem('vn.subscribed', '1'); } catch (e) {} }); await p.goto('http://127.0.0.1:4321/', { waitUntil: 'load' });
    await p.addStyleTag({ content: '[data-vn-cookie],[data-vn-cookies],[data-vn-popup]{display:none!important}' });
    await p.mouse.move(vp.width / 2, vp.height / 2);
    const links = await p.evaluate(() => [...document.querySelectorAll('main a[href]')].map(a => a.textContent.trim() || a.getAttribute('href')));
    console.log(name, 'links in main:', JSON.stringify(links));
    const ys = [];
    for (let i = 0; i < 9; i++) { if (name === "mob") { await p.evaluate(() => window.scrollBy(0, 300)); } else { await p.mouse.wheel(0, 150); } await p.waitForTimeout(1100); ys.push(await p.evaluate(() => Math.round(window.scrollY))); }
    console.log(name, 'scroll stops', ys.join(','), 'max', await p.evaluate(() => document.documentElement.scrollHeight - innerHeight));
    const hdr = await p.evaluate(() => { const h = document.querySelector('[data-vn-header]'); return h.className.includes('text-ivory') ? 'white' : 'solid'; });
    console.log(name, 'header at end', hdr);
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400);
    await p.screenshot({ path: `/tmp/vn-assets/shots/${name}-v2-0.png` });
    await p.evaluate(() => window.scrollTo(0, innerHeight)); await p.waitForTimeout(600);
    await p.screenshot({ path: `/tmp/vn-assets/shots/${name}-v2-1.png` });
    await ctx.close();
  }
  await b.close();
})();
