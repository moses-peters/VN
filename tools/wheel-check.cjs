// Fade pages (homepage, Our Story): play real-looking wheel gestures and count how many screens move.
// Trackpad flicks overlap the momentum of the previous flick; a mouse wheel rolls notch after notch.
// node wheel-check.cjs [path ...]   (default: /en and /en/pages/about-us)
const { chromium } = require('playwright');
const BASE = 'http://localhost:4321';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const paths = process.argv.slice(2).length ? process.argv.slice(2) : ['/en', '/en/pages/about-us'];
// Each scenario: list of [ms, deltaY].
const flick = (t0, peak, hz = 60) => {
  const ev = [], dt = 1000 / hz, k = Math.pow(0.94, 60 / hz);
  [0.08, 0.25, 0.6, 1].forEach((f, i) => ev.push([t0 + i * dt, Math.round(peak * f)]));
  let d = peak, t = t0 + 4 * dt;
  while (Math.abs(d) >= 1) { d *= k; ev.push([t, Math.round(d)]); t += dt; }
  return ev;
};
// A new touch on the trackpad stops the last flick's momentum, as macOS does.
const flicks = (n, every, peak, hz) => { let e = []; for (let i = 0; i < n; i++) e = e.concat(flick(i * every, peak, hz).filter(([t]) => t < (i + 1) * every || i === n - 1)); return e; };
const SC = {
  'trackpad, one strong flick': flick(0, 120),
  'trackpad, a flick every 0.6 s': flicks(6, 600, 70),
  'trackpad, a flick every 0.8 s': flicks(6, 800, 70),
  'trackpad, a flick every 1.4 s': flicks(6, 1400, 70),
  'trackpad, soft flicks every 1 s': flicks(6, 1000, 25),
  'trackpad 120 Hz, a flick every 0.8 s': flicks(6, 800, 35, 120),
  'trackpad 120 Hz, one strong flick': flick(0, 60, 120),
  'mouse, rolling 5 s (a notch every 120 ms)': Array.from({ length: 42 }, (_, i) => [i * 120, 100]),
  'mouse, a notch every 1.3 s': Array.from({ length: 6 }, (_, i) => [i * 1300, 100]),
  'mouse, 3 quick notches every 1.5 s': [].concat(...Array.from({ length: 5 }, (_, i) => [[i * 1500, 100], [i * 1500 + 60, 100], [i * 1500 + 120, 100]])),
};
(async () => {
  const browser = await chromium.launch();
  for (const path of paths) {
    for (const [name, evs] of Object.entries(SC)) {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 600 }, deviceScaleFactor: 1 });
      await ctx.addInitScript(() => { try { localStorage.setItem('vn.popup.seen', String(Date.now())); localStorage.setItem('vn.cookies', 'all'); localStorage.setItem('vn.cookies.ok', '1'); } catch (e) {} });
      await ctx.route(/cdn\.shopify\.com|villaniccolai\.com|fonts\.g|klaviyo/, (r) => r.abort());
      const p = await ctx.newPage();
      await p.goto(BASE + path); await p.waitForLoadState('domcontentloaded'); await sleep(1200);
      const res = await p.evaluate((evs) => new Promise((done) => {
        const layers = [...document.querySelectorAll('.hp-layer')];
        const idx = () => layers.findIndex((l) => l.classList.contains('is-on')) + (document.documentElement.classList.contains('hp-foot') ? 1 : 0);
        const seen = [idx()];
        const t0 = performance.now();
        evs.forEach(([t, d]) => setTimeout(() => {
          const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2) || document.body;
          el.dispatchEvent(new WheelEvent('wheel', { deltaY: d, deltaMode: 0, bubbles: true, cancelable: true, clientX: innerWidth / 2, clientY: innerHeight / 2 }));
          const i = idx(); if (i !== seen[seen.length - 1]) seen.push(i);
        }, t));
        const end = Math.max(...evs.map((e) => e[0])) + 300;
        setTimeout(() => done({ seen, layers: layers.length, ms: Math.round(performance.now() - t0) }), end);
      }), evs);
      console.log(path.padEnd(22), name.padEnd(44), 'screens', res.seen.join('>'), `(of ${res.layers} + footer)`);
      await ctx.close();
    }
  }
  await browser.close();
})();
