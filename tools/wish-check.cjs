// Saved pieces (Moses, 15 Dec 2026: "make the wishlist fully functional"): hearts on the shop and product pages, the
// toast, the side panel from the header (computer) and the menu (phone), Remove, Add to bag, the saved page.
// node wish-check.cjs [outdir]
const { chromium, devices } = require('playwright');
const OUT = process.argv[2] || '/tmp/wishshots';
const B = 'http://localhost:4321';
(async () => {
  const b = await chromium.launch();
  const problems = [];
  const must = (ok, what) => { if (!ok) problems.push(what); };
  for (const [name, opts] of [['computer', { viewport: { width: 1366, height: 600 } }], ['phone', devices['iPhone 13']]]) {
    const ctx = await b.newContext({ ...opts, deviceScaleFactor: name === 'computer' ? 1 : opts.deviceScaleFactor });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.cookies.ok', '1'); localStorage.setItem('vn.subscribed', '1'); } catch (e) {} });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    const panelOpen = () => p.evaluate(() => !document.querySelector('[data-vn-wishlist]').hidden);
    const items = () => p.evaluate(() => document.querySelectorAll('[data-vn-wishlist] [data-vn-wl-lines] li').length);
    const openFromHeader = async () => {
      if (name === 'phone') { await p.click('[data-vn-menu-open]'); await p.waitForTimeout(300); await p.click('[data-vn-menu] [data-vn-saved-link]'); }
      else await p.click('header [data-vn-saved-link]');
      await p.waitForTimeout(300);
    };
    // empty panel (and an empty bag: the preview keeps one bag for every visitor)
    await p.goto(B + '/en/collections/all'); await p.waitForTimeout(700);
    await p.evaluate(async () => { const c = await (await fetch('/cart.js')).json(); const u = {}; c.items.forEach((i) => { u[i.key] = 0; }); await fetch('/cart/update.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ updates: u }) }); });
    await p.reload(); await p.waitForTimeout(700);
    await openFromHeader();
    must(await panelOpen(), name + ': header heart opens the panel');
    must(await p.evaluate(() => !document.querySelector('[data-vn-wl-empty]').hidden), name + ': empty state shown');
    if (name === 'phone') await p.screenshot({ path: `${OUT}/${name}-empty.png` });
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    must(!(await panelOpen()), name + ': Escape closes');
    // save three pieces from the shop grid
    const hearts = await p.$$('[data-card] [data-vn-wish]');
    for (const i of [0, 3, 5]) { await hearts[i].click(); await p.waitForTimeout(150); }
    const toast = await p.evaluate(() => { const n = document.querySelector('[data-vn-notice]'); return !n.hidden && n.innerText; });
    must(toast && /Saved/.test(toast), name + ': toast after saving ' + toast);
    const count = await p.evaluate(() => [...document.querySelectorAll('[data-vn-saved-count]')].map((e) => e.textContent));
    must(count.every((c) => c === '3'), name + ': header count 3 ' + count);
    await p.click('[data-vn-notice] [data-action]'); await p.waitForTimeout(400);
    must(await panelOpen(), name + ': toast View opens the panel');
    must((await items()) === 3, name + ': 3 pieces in panel, got ' + (await items()));
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${OUT}/${name}-panel.png` });
    // remove one
    await p.click('[data-vn-wishlist] [data-wl-remove]'); await p.waitForTimeout(250);
    must((await items()) === 2, name + ': remove leaves 2');
    must((await p.evaluate(() => document.querySelectorAll('[data-card] [data-vn-wish][aria-pressed=true]').length)) === 2, name + ': grid hearts follow');
    // add to bag
    const addBtn = await p.$('[data-vn-wishlist] [data-wl-add]');
    if (addBtn) {
      await addBtn.click(); await p.waitForTimeout(900);
      must(await p.evaluate(() => !document.querySelector('[data-vn-cart]').hidden), name + ': Add to bag opens the bag');
      const lines = await p.evaluate(() => document.querySelectorAll('[data-vn-cart] [data-vn-cart-lines] li').length);
      must(lines >= 1, name + ': bag has the piece ' + lines);
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      await openFromHeader();
      must(await p.evaluate(() => !!document.querySelector('[data-vn-wishlist] [data-wl-bag]')), name + ': piece shows In your bag');
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    } else problems.push(name + ': no Add to bag button (all sold?)');
    // product page heart
    const h = await p.evaluate(() => window.VNTheme.products.filter((x) => x.available)[7].handle);
    await p.goto(B + '/en/products/' + h); await p.waitForTimeout(700);
    await p.click('main [data-vn-wish][data-with-label]'); await p.waitForTimeout(250);
    const lab = await p.evaluate(() => { const l = document.querySelector('main [data-vn-wish][data-with-label] [data-wish-label]'); return l && l.textContent; });
    must(lab === 'Saved', name + ': product heart label ' + lab);
    await openFromHeader();
    must((await items()) === 3, name + ': product piece added to panel (3), got ' + (await items()));
    await p.keyboard.press('Escape');
    // saved page
    await p.goto(B + '/en/pages/saved'); await p.waitForTimeout(700);
    must((await p.evaluate(() => document.querySelector('[data-vn-saved] [data-vn-grid]').children.length)) === 3, name + ': saved page shows 3');
    // header link: no saved page in Shopify → opens the panel (#saved); with a saved page → that page
    const hrefs = await p.evaluate(() => [...document.querySelectorAll('[data-vn-saved-link]')].map((a) => a.getAttribute('href')));
    must(hrefs.every((x) => x === '#saved'), name + ': no saved page → #saved ' + hrefs);
    await p.goto(B + '/en/collections/all?have=saved'); await p.waitForTimeout(500);
    const hrefs2 = await p.evaluate(() => [...document.querySelectorAll('[data-vn-saved-link]')].map((a) => a.getAttribute('href')));
    must(hrefs2.every((x) => x === '/en/pages/saved'), name + ': saved page found ' + hrefs2);
    // Italian
    await ctx.addCookies([{ name: 'vn_lang', value: 'it', url: B }]);
    await p.goto(B + '/collections/all'); await p.waitForTimeout(600);
    await openFromHeader();
    const it = await p.evaluate(() => document.querySelector('[data-vn-wishlist] aside').innerText.slice(0, 300));
    must(/preferiti/i.test(it) && /rimuovi/i.test(it), name + ': Italian panel ' + it);
    if (name === 'phone') await p.screenshot({ path: `${OUT}/${name}-panel-it.png` });
    must(!errs.length, name + ': page errors ' + errs.slice(0, 3));
    await ctx.close();
  }
  await b.close();
  console.log('problems', problems.length ? problems : 'none');
})();
