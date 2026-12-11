// Full check (Dec 2026 redesign): every page and template on computer and phone (script errors, text sizes in the
// page body, header tone), the product side panel, footer links and panels, the shop filter row on phones.
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:4321';
const OUT = '/tmp/pc';
const PAGES = ['/en', '/en/collections/all', '/en/pages/about-us', '/en/pages/lookbook', '/en/pages/gold-circle', '/en/pages/find-your-piece',
  '/en/pages/press', '/en/pages/contact', '/en/pages/shipping-returns?content=0', '/en/pages/withdrawal-from-contract-returns', '/en/pages/faq',
  '/en/pages/saved', '/en/pages/cookie-policy', '/en/cart',
  '/en/pages/chi-siamo?tpl=our-story', '/en/pages/stampa?tpl=press', '/en/pages/x?tpl=gold-circle', '/en/pages/x?tpl=find-your-piece',
  '/en/pages/x?tpl=contact', '/en/pages/x?tpl=shipping-returns&content=0', '/en/pages/x?tpl=lookbook', '/en/pages/x?tpl=faq', '/en/pages/x?tpl=saved', '/pages/about-us'];
(async () => {
  const b = await chromium.launch(); const errors = [];
  for (const [name, opts] of [['d', { viewport: { width: 1440, height: 900 } }], ['m', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.subscribed', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    await ctx.addCookies([{ name: 'vn_lang', value: 'it', url: BASE }]);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(name + ' ' + p.url() + ': ' + e.message));
    for (const u of PAGES) {
      await p.goto(BASE + u); await p.waitForLoadState('networkidle'); await p.waitForTimeout(150);
      const info = await p.evaluate(() => {
        const sizes = {};
        const main = document.querySelector('main') || document.body;
        main.querySelectorAll('p, span, a, button, li, h1, h2, h3, blockquote, figcaption, label, summary, select').forEach((el) => {
          if (el.closest('.sr-only,[data-vn-footer],[data-vn-header],[hidden],[data-vn-info],[data-vn-book],[data-vn-write]') || !el.offsetParent) return;
          if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
          const f = getComputedStyle(el).fontSize; sizes[f] = (sizes[f] || 0) + 1;
        });
        const head = document.querySelector('[data-vn-header]');
        const big = [...main.querySelectorAll('h1,h2,h3')].filter((h) => !h.closest('.sr-only') && h.offsetParent && !h.classList.contains('sr-only')).map((h) => h.textContent.trim().slice(0, 30) + '@' + getComputedStyle(h).fontSize);
        return { sizes, tone: head && head.getAttribute('data-tone-now'), big, lang: document.documentElement.lang };
      });
      console.log(name, u, JSON.stringify(info));
    }

    // Product page: the row of words and the side panel.
    await p.goto(BASE + '/en/collections/all'); await p.waitForLoadState('networkidle');
    const prods = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('[data-card]')];
      const sold = cards.find((c) => c.querySelector('[data-vn-similar]')), av = cards.find((c) => !c.querySelector('[data-vn-similar]'));
      return { av: av && av.querySelector('a').getAttribute('href'), sold: sold && sold.querySelector('a').getAttribute('href') };
    });
    console.log(name, 'products', JSON.stringify(prods));
    for (const [kind, href] of [['available', prods.av], ['sold', prods.sold]]) {
      if (!href) continue;
      await p.goto(BASE + href); await p.waitForLoadState('networkidle'); await p.waitForTimeout(200);
      const words = await p.$$eval('main [data-vn-info-open]', (els) => els.filter((e) => !e.closest('[data-vn-info]')).map((e) => e.textContent.trim()));
      const desc = await p.evaluate(() => { const d = [...document.querySelectorAll('main p')].find((x) => x.className.includes('mt-7')); return d ? d.textContent.trim().slice(0, 60) : null; });
      console.log(name, kind, 'description', JSON.stringify(desc), 'words', JSON.stringify(words));
      await p.screenshot({ path: `${OUT}/prod-${kind}-${name}.png` });
      const outside = p.locator('main [data-vn-info-open]:not([data-vn-info] *)');
      for (let i = 0; i < words.length; i++) {
        await outside.nth(i).scrollIntoViewIfNeeded(); await outside.nth(i).click(); await p.waitForTimeout(350);
        const st = await p.evaluate(() => { const pn = document.querySelector('[data-vn-info]'); const vis = [...pn.querySelectorAll('[data-info-part]')].filter((x) => !x.hidden).map((x) => x.getAttribute('data-info-part')); return { open: !pn.hidden, title: pn.querySelector('[data-info-title]').textContent, vis, text: pn.querySelector('[data-info-part]:not([hidden])').textContent.replace(/\s+/g, ' ').trim().slice(0, 80), current: [...pn.querySelectorAll('[aria-current=true]')].map((x) => x.textContent.trim()) }; });
        console.log(name, kind, 'word', words[i], JSON.stringify(st));
        if (i === 0) await p.screenshot({ path: `${OUT}/panel-${kind}-${name}.png` });
        if (i === 1) { // switch inside the panel
          await p.locator('[data-vn-info] [data-vn-info-open="fabric"]').click(); await p.waitForTimeout(200);
          console.log(name, kind, 'switch inside ->', await p.textContent('[data-vn-info] [data-info-title]'), await p.locator('[data-vn-info] [data-info-part="fabric"]:not([hidden])').count());
        }
        await p.keyboard.press('Escape'); await p.waitForTimeout(200);
        if (!(await p.locator('[data-vn-info][hidden]').count())) console.log(name, kind, 'PANEL DID NOT CLOSE');
      }
      // click the dim backdrop closes too
      await outside.first().click(); await p.waitForTimeout(300);
      await p.mouse.click(5, 300); await p.waitForTimeout(200);
      console.log(name, kind, 'backdrop closes', await p.locator('[data-vn-info][hidden]').count());
      const book = p.locator('main [data-vn-book-open]').first();
      await book.scrollIntoViewIfNeeded(); await book.click(); await p.waitForTimeout(400);
      console.log(name, kind, 'appointment panel', await p.locator('[data-vn-book]:not([hidden])').count(), 'piece', await p.inputValue('[data-vn-book-form] [name=piece]'));
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    }

    // Footer: links, Get in touch, Talk to a stylist, Cookie settings.
    await p.goto(BASE + '/en/pages/press'); await p.waitForLoadState('networkidle');
    const links = await p.$$eval('[data-vn-footer] a, [data-vn-footer] button', (els) => els.map((e) => e.textContent.trim().replace(/\s+/g, ' ') + ' -> ' + (e.getAttribute('href') || Object.keys(e.dataset).join(','))));
    console.log(name, 'footer', JSON.stringify(links));
    await p.locator('[data-vn-footer] [data-vn-contact-open]').scrollIntoViewIfNeeded();
    await p.click('[data-vn-footer] [data-vn-contact-open]'); await p.waitForTimeout(400);
    console.log(name, 'get in touch open', await p.locator('[data-vn-write]:not([hidden])').count());
    await p.screenshot({ path: `${OUT}/write-${name}.png` });
    await p.click('[data-vn-contact-form] button[type=submit]'); await p.waitForTimeout(150);
    console.log(name, 'empty send error', await p.textContent('[data-vn-write] [data-err]'));
    await p.fill('[data-vn-contact-form] [name=first]', 'Test'); await p.fill('[data-vn-contact-form] [name=last]', 'Person');
    await p.fill('[data-vn-contact-form] [name=email]', 'test@example.com'); await p.fill('[data-vn-contact-form] [name=message]', 'Hello from the check.');
    await p.check('[data-vn-contact-form] [name=consent]');
    const req = p.waitForRequest((r) => r.url().includes('/contact') && r.method() === 'POST', { timeout: 3000 }).catch(() => null);
    await p.click('[data-vn-contact-form] button[type=submit]');
    const r = await req; console.log(name, 'contact posted', r ? decodeURIComponent(r.postData()).replace(/\+/g, ' ').slice(0, 300) : 'none');
    await p.waitForTimeout(400);
    console.log(name, 'thanks shown', await p.locator('[data-vn-write] [data-done]:not([hidden])').count());
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.click('[data-vn-footer] [data-vn-book-open]'); await p.waitForTimeout(400);
    console.log(name, 'talk to a stylist opens booking', await p.locator('[data-vn-book]:not([hidden])').count());
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.click('[data-vn-footer] [data-vn-cookie-settings]'); await p.waitForTimeout(200);
    console.log(name, 'cookie banner shown', await p.locator('[data-vn-cookies]:not([hidden])').count());

    // Contact page form.
    await p.goto(BASE + '/en/pages/contact'); await p.waitForLoadState('networkidle');
    console.log(name, 'contact fields', JSON.stringify(await p.$$eval('#vn-contact-form [name]', (els) => els.map((e) => e.name + (e.required ? '*' : '')))));
    await p.goto(BASE + '/en/pages/contact?contact_posted=true'); await p.waitForLoadState('networkidle');
    console.log(name, 'contact after send', JSON.stringify(await p.evaluate(() => ({ done: !document.querySelector('[data-styling-done]').classList.contains('hidden'), formHidden: document.querySelector('#vn-contact-form').hidden }))));

    // Shop filter row.
    await p.goto(BASE + '/en/collections/all'); await p.waitForLoadState('networkidle');
    const row = await p.evaluate(() => ['[data-count]', '[data-show]', '[data-family]', '[data-sort]'].map((s) => { const e = document.querySelector(s); const el = s === '[data-show]' ? e.closest('label') : e; const r = el.getBoundingClientRect(); return s + ' x' + Math.round(r.x) + ' y' + Math.round(r.y) + ' w' + Math.round(r.width); }));
    console.log(name, 'shop row', JSON.stringify(row));
    await p.screenshot({ path: `${OUT}/shop-top-${name}.png`, clip: { x: 0, y: 0, width: opts.viewport ? 1440 : 390, height: 260 } });
    await ctx.close();
  }
  console.log('errors', JSON.stringify(errors));
  await b.close();
})();
