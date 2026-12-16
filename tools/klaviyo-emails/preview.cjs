// Preview the Klaviyo flow emails with sample data: renders the Klaviyo tags with LiquidJS
// (close enough to Klaviyo's Django tags for a look), swaps Klaviyo photo URLs for local copies,
// and takes computer (1280) and phone (390) screenshots.
// node klaviyo-emails/preview.cjs <dir with .html> <out dir> [local photo map json]
const fs = require('fs'), path = require('path');
const { Liquid } = require('liquidjs');
const { chromium } = require('playwright');
const [dir, out, mapFile] = process.argv.slice(2);
const map = mapFile ? JSON.parse(fs.readFileSync(mapFile, 'utf8')) : {};
fs.mkdirSync(out, { recursive: true });
const engine = new Liquid({ strictFilters: true });
engine.registerFilter('lookup', (o, k) => (o || {})[k]);
engine.registerFilter('floatformat', (v, n) => Number(v).toFixed(n));
const sample = map.__product ? 'file://' + map.__product : '';
const data = {
  first_name: 'Sofia', last_name: 'Bianchi',
  organization: { name: 'Villa Niccolai Srl', full_address: 'Via Example 1, 20100 Milano, Italy' },
  event: {
    'Item Count': 2,
    'Product Name': 'Gioda Maxi in cotone jacquard', 'Variant Name': 'Default Title', Quantity: 1, VariantID: 53499598602578, ImageURL: sample, URL: '#', Price: 500,
    extra: {
      responsive_checkout_url: '#',
      subtotal_price: '750.00',
      line_items: [
        { product: { title: 'Gioda Maxi in cotone jacquard', images: [{ src: sample }] }, variant_title: 'Default Title', quantity: 1, line_price: 500 },
        { product: { title: 'Beatrice in paillettes reversibili', images: [{ src: map.__product2 ? 'file://' + map.__product2 : sample }] }, variant_title: 'Gialla e arancio', quantity: 1, line_price: 250 },
      ],
    },
  },
};
(async () => {
  const browser = await chromium.launch();
  const report = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.html')).sort()) {
    let src = fs.readFileSync(path.join(dir, f), 'utf8');
    src = src.replace(/\{%[^%]*%\}/g, (tag) => tag.replace(/(\w+)\|lookup:'([^']+)'/g, '$1["$2"]'));
    src = src.replace(/\{% elif /g, '{% elsif ');
    src = src.replace(/\{% unsubscribe_link %\}/g, '#').replace(/\.(\d+)\./g, '[$1].');
    let html = await engine.parseAndRender(src, data);
    for (const [u, p] of Object.entries(map)) if (!u.startsWith('__')) html = html.split(u).join('file://' + p);
    const missing = (html.match(/https:\/\/cdn\.klaviyomail\.com[^"]+/g) || []);
    const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#ffffff">${html}</body></html>`;
    const name = f.replace('.html', '');
    for (const [label, w] of [['computer', 1280], ['phone', 390]]) {
      const p = await browser.newPage({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1 });
      const hf = path.join(out, name + '.preview.html'); fs.writeFileSync(hf, page);
      await p.goto('file://' + hf, { waitUntil: 'load' });
      const m = await p.evaluate(() => ({
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        height: document.documentElement.scrollHeight,
        broken: [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src.slice(-50)),
        minFont: Math.min(...[...document.querySelectorAll('td,p,a,h1,span')].filter((e) => e.textContent.trim()).map((e) => parseFloat(getComputedStyle(e).fontSize))),
        width: Math.round(document.querySelector('table table').getBoundingClientRect().width),
      }));
      await p.screenshot({ path: path.join(out, `${name}-${label}.jpg`), fullPage: true, quality: 70, type: 'jpeg' });
      report.push({ name, label, ...m, missing: missing.length });
      await p.close();
    }
  }
  await browser.close();
  console.log(JSON.stringify(report, null, 0).replace(/\},\{/g, '},\n{'));
})();
