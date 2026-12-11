// Scroll smoothness check: wheel-scrolls each page like a mouse, and records long tasks, frame gaps,
// layout shifts and how much script runs per scroll event. CPU slowed 4x to stand in for a laptop on battery or a phone.
const { chromium, devices } = require('playwright');
const A = '/home/claude/vn-src/assets/';
const pages = (process.argv[2] || '/en/pages/about-us,/en/pages/press,/en/pages/gold-circle,/en/collections/all,/en/products/gioda-maxi-in-cotone-stampato-e-velluto-1').split(',');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => {
    try { sessionStorage.setItem('vn.popup.seen', '1'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {}
    window.__perf = { long: [], shifts: 0, frames: [], efp: 0, efpMs: 0 };
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__perf.long.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__perf.shifts += e.value; })).observe({ type: 'layout-shift', buffered: true });
    const efp = Document.prototype.elementsFromPoint;
    Document.prototype.elementsFromPoint = function (x, y) { const t = performance.now(); const r = efp.call(this, x, y); window.__perf.efp++; window.__perf.efpMs += performance.now() - t; return r; };
  });
  await ctx.route(/villaniccolai\.com\/media\//, (r) => r.fulfill({ path: A + 'vn-os-16967-864.jpg', contentType: 'image/jpeg' }));
  await ctx.route(/cdn\.shopify\.com\/.*\.(jpg|jpeg|png|webp)/i, (r) => r.fulfill({ path: A + 'vn-lb-16942-1080.jpg', contentType: 'image/jpeg' }));
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const u of pages) {
    await p.goto('http://localhost:4321' + u); await p.waitForLoadState('networkidle'); await p.waitForTimeout(800);
    await p.evaluate(() => { window.__perf.long = []; window.__perf.shifts = 0; window.__perf.efp = 0; window.__perf.efpMs = 0; window.__perf.frames = [];
      let last = performance.now(); const loop = (t) => { window.__perf.frames.push(t - last); last = t; if (window.__perf.on) requestAnimationFrame(loop); }; window.__perf.on = true; requestAnimationFrame(loop); });
    await p.mouse.move(720, 450);
    const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let events = 0;
    for (let y = 0; y < H && events < 120; y += 100) { await p.mouse.wheel(0, 100); events++; await p.waitForTimeout(30); }
    await p.waitForTimeout(600);
    const r = await p.evaluate(() => { window.__perf.on = false; const f = window.__perf.frames.slice(2); const gaps = f.filter((x) => x > 50).length; f.sort((a, b) => a - b);
      return { scrollY: Math.round(scrollY), long: window.__perf.long, longSum: window.__perf.long.reduce((a, b) => a + b, 0), shifts: +window.__perf.shifts.toFixed(3), efpCalls: window.__perf.efp, efpMs: Math.round(window.__perf.efpMs), frames: f.length, p50: Math.round(f[Math.floor(f.length / 2)]), p95: Math.round(f[Math.floor(f.length * 0.95)]), gapsOver50ms: gaps }; });
    console.log(u, JSON.stringify({ wheelEvents: events, ...r }));
  }
  await b.close();
})();
