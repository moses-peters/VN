// Phones: every homepage and Our Story photo fills the screen (no black edges), centred on its bag (Moses, 15 Dec).
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const problems = [];
  const sizes = [['iPhone 13', devices['iPhone 13']], ['iPhone SE', devices['iPhone SE']], ['Pixel 7', devices['Pixel 7']], ['iPhone 14 Pro Max', devices['iPhone 14 Pro Max']], ['360x780', { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]];
  for (const [nm, dev] of sizes) {
    const ctx = await b.newContext({ ...dev });
    await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.cookies', 'all'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
    const p = await ctx.newPage(); p.on('pageerror', e => problems.push(nm + ' ' + e.message));
    for (const [pg, url] of [['hp', '/'], ['os', '/pages/about-us']]) {
      await p.goto('http://localhost:4321' + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
      const n = await p.locator('.hp-layer').count(); const line = [];
      for (let i = 0; i < n; i++) {
        const r = await p.evaluate(() => {
          const on = document.querySelector('.hp-layer.is-on'); if (!on) return [];
          return [...on.querySelectorAll('img')].filter(img => !img.closest('figure')).map(img => {
            const fr = img.closest('[data-hp-half]') || on, f = fr.getBoundingClientRect(), r = img.getBoundingClientRect(), cs = getComputedStyle(img);
            let w = r.width, h = r.height, x = r.left, y = r.top;
            if (cs.objectFit === 'contain') { const ar = img.naturalWidth / img.naturalHeight; if (w / h > ar) { const nw = h * ar; x += (w - nw) / 2; w = nw; } else { const nh = w / ar; y += (h - nh) / 2; h = nh; } }
            const bands = Math.round(Math.max(0, x - f.left) + Math.max(0, f.right - (x + w)) + Math.max(0, y - f.top) + Math.max(0, f.bottom - (y + h)));
            const box = img.getAttribute('data-bag-m'); let cut = null;
            if (box) { const bb = box.split(' ').map(Number); cut = Math.round(Math.max(0, f.left - (x + bb[0] * w), (x + bb[2] * w) - f.right, f.top - (y + bb[1] * h), (y + bb[3] * h) - f.bottom)); }
            return { src: (img.currentSrc || '').split('/').pop().split('?')[0].replace(/\.jpg$/, ''), fit: cs.objectFit, bands, cut };
          });
        });
        for (const x of r) { line.push(`${i}:${x.src}${x.bands ? ' BANDS ' + x.bands : ''}${x.cut ? ' bag trimmed ' + x.cut + 'px' : ''}`); if (x.bands) problems.push(`${nm} ${pg} ${i} ${x.src} bands ${x.bands}`); }
        if (nm === 'iPhone 13') await p.screenshot({ path: `/tmp/hp/s/fill-${pg}-${i}.png` });
        if (i < n - 1) { await p.keyboard.press('ArrowDown'); await p.waitForTimeout(1300); }
      }
      console.log(nm, pg, line.join(' | '));
    }
    await ctx.close();
  }
  console.log('problems', problems.length ? problems.join('; ') : 'none'); await b.close();
})();
