// Local preview of the built theme: renders Liquid with LiquidJS and mock Shopify objects.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { Liquid } from 'liquidjs';

const THEME = process.argv[2] || '/home/claude/work/villa-niccolai-theme';
const PORT = Number(process.argv[3] || 4321);
const CAT = JSON.parse(fs.readFileSync('/home/claude/tools/catalog.json', 'utf8'));
const locales = {
  it: JSON.parse(fs.readFileSync(path.join(THEME, 'locales/it.json'), 'utf8')),
  en: JSON.parse(fs.readFileSync(path.join(THEME, 'locales/en.default.json'), 'utf8')),
};
const settings = JSON.parse(fs.readFileSync(path.join(THEME, 'config/settings_data.json'), 'utf8')).current;
// ?img=1 (portrait) or ?img=land fills every photo setting with a stand-in "uploaded" image, to check that path.
const FAKE = { '1': { src: '/assets/vn-pt-17150-1600.jpg', width: 1600, height: 2000, aspect_ratio: 0.8, alt: '', presentation: { focal_point: '50% 45%' } },
  land: { src: '/assets/vn-hz-17129-1920.jpg', width: 1920, height: 1080, aspect_ratio: 1.778, alt: '', presentation: { focal_point: '50% 50%' } } };
const themeProductIds = () => JSON.parse(fs.readFileSync(path.join(THEME, 'config/settings_schema.json'), 'utf8')).flatMap((g) => (g.settings || []).filter((x) => x.type === 'product').map((x) => x.id));
const themeImageIds = () => JSON.parse(fs.readFileSync(path.join(THEME, 'config/settings_schema.json'), 'utf8')).flatMap((g) => (g.settings || []).filter((x) => x.type === 'image_picker').map((x) => x.id));

const engine = new Liquid({ root: [path.join(THEME, 'snippets')], extname: '.liquid', strictFilters: true, jsTruthy: false, dynamicPartials: true, relativeReference: false });

let LANG = 'it';
engine.registerFilter('t', (key) => key.split('.').reduce((o, k) => (o ? o[k] : undefined), locales[LANG]) ?? `MISSING ${key}`);
engine.registerFilter('image_url', (v) => (typeof v === 'string' ? v : v?.src || '').replace(/^https:/, ''));
engine.registerFilter('asset_url', (v) => `/assets/${v}`);
engine.registerFilter('stylesheet_tag', (v) => `<link rel="stylesheet" href="${v}">`);
engine.registerFilter('default_pagination', () => '');
engine.registerFilter('default_errors', () => '');
engine.registerFilter('json', (v) => JSON.stringify(v));
// Fonts: Cabin from Shopify's library (the brand's Gill Sans is local on Apple and Windows devices) is served from tools/localfonts.
const fontObj = (h) => ({ handle: h, family: 'Cabin', fallback_families: 'sans-serif', weight: Number((String(h).match(/_n(\d)$/) || [, 4])[1]) * 100, style: 'normal' });
if (typeof settings.vn_font === 'string') settings.vn_font = fontObj(settings.vn_font);
engine.registerFilter('font_modify', (f, prop, val) => (f && prop === 'weight' && ['400', '500'].includes(String(val)) ? { ...f, weight: Number(val) } : (prop === 'weight' ? null : f)));
engine.registerFilter('font_url', (f) => `/__font/cabin-latin-${(f && f.weight) || 400}-normal.woff2`);
engine.registerFilter('font_face', (f) => (f ? `@font-face{font-family:"${f.family}";font-weight:${f.weight};font-style:normal;font-display:swap;src:url(/__font/cabin-latin-${f.weight}-normal.woff2) format("woff2")}` : ''));
const PAY = { visa: ['#1a1f71', 'VISA'], master: ['#222', 'MC'], american_express: ['#2e77bb', 'AMEX'], paypal: ['#003087', 'PayPal'], apple_pay: ['#000', 'Pay'], google_pay: ['#444', 'GPay'], shopify_pay: ['#5a31f4', 'Shop'] };
engine.registerFilter('payment_type_svg_tag', (t, ...args) => { const [c, l] = PAY[t] || ['#555', t]; const cls = (args.find((a) => Array.isArray(a) && a[0] === 'class') || [])[1] || ''; return `<svg class="${cls}" viewBox="0 0 38 24" width="38" height="24" role="img" aria-label="${t}"><rect width="38" height="24" rx="3" fill="#fff" stroke="#ddd"/><text x="19" y="15.5" font-size="8" text-anchor="middle" fill="${c}" font-family="sans-serif">${l}</text></svg>`; });

engine.registerTag('schema', {
  parse(tok, remain) { this.tpls = []; let t; while ((t = remain.shift())) { if (t.name === 'endschema') return; } },
  * render() { return ''; },
});
engine.registerTag('form', {
  parse(tok, remain) {
    this.args = tok.args;
    this.tpls = [];
    const stream = this.liquid.parser.parseStream(remain).on('tag:endform', () => stream.stop()).on('template', (t) => this.tpls.push(t)).on('end', () => { throw new Error('form not closed'); });
    stream.start();
  },
  * render(ctx, emitter) {
    const id = (this.args.match(/id: '([^']+)'/) || [])[1] || '';
    const cls = (this.args.match(/class: '([^']+)'/) || [])[1] || '';
    const type = (this.args.match(/^\s*'([a-z_]+)'/) || [])[1] || 'localization';
    emitter.write(`<form method="post" action="/${type}${type === 'contact' && id ? '#' + id : ''}" id="${id}" accept-charset="UTF-8" class="${cls}"><input type="hidden" name="form_type" value="${type}"><input type="hidden" name="utf8" value="✓">`);
    yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter);
    emitter.write('</form>');
  },
});
engine.registerTag('paginate', {
  parse(tok, remain) {
    this.tpls = [];
    const stream = this.liquid.parser.parseStream(remain).on('tag:endpaginate', () => stream.stop()).on('template', (t) => this.tpls.push(t)).on('end', () => { throw new Error('paginate not closed'); });
    stream.start();
  },
  * render(ctx, emitter) { yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter); },
});
async function renderSection(type, sectionSettings, scope) {
  const src = fs.readFileSync(path.join(THEME, 'sections', `${type}.liquid`), 'utf8');
  const schema = JSON.parse((src.match(/\{% schema %\}([\s\S]*?)\{% endschema %\}/) || [, '{}'])[1]);
  const ss = { ...(sectionSettings || {}) };
  for (const st of schema.settings || []) { if (ss[st.id] === undefined && st.default !== undefined) ss[st.id] = st.default; if (st.type === 'image_picker') ss[st.id] = scope.__fake || null; if (st.type === 'product' && typeof ss[st.id] === 'string') { const h = ss[st.id]; ss[st.id] = products.find((x) => x.handle === h) || { handle: h, url: `/products/${h}` }; } }
  const html = await engine.parseAndRender(src, { ...scope, section: { settings: ss, id: type } }, { globals: scope });
  return `<div class="shopify-section ${schema.class || ''}">${html}</div>`;
}
engine.registerTag('sections', {
  parse(tok) { this.name = tok.args.replace(/['"\s]/g, ''); },
  * render(ctx) {
    const g = JSON.parse(fs.readFileSync(path.join(THEME, 'sections', `${this.name}.json`), 'utf8'));
    const scope = ctx.getAll();
    let out = '';
    for (const id of g.order) out += yield renderSection(g.sections[id].type, g.sections[id].settings, scope);
    return out;
  },
});

let CART = [];
const products = CAT.PRODUCTS.map((p) => ({
  handle: p.handle, title: p.shopTitle, description: p.description.it, available: p.available,
  price: Math.round(p.price * 100), created_at: p.createdAt, url: `/products/${p.handle}`,
  images: p.images.map((src) => ({ src })), featured_image: { src: p.images[0] },
  selected_or_first_available_variant: { id: p.variantId },
}));

async function page(url) {
  const u = new URL(url, 'http://x');
  let p = u.pathname;
  LANG = 'it';
  let root = '/';
  if (p === '/en' || p.startsWith('/en/')) { LANG = 'en'; root = '/en'; p = p.slice(3) || '/'; }
  let template = { name: 'index', suffix: null }, file = 'index.json';
  const scope = {};
  if (p.startsWith('/collections')) { template = { name: 'collection', suffix: null }; file = 'collection.json'; }
  else if (p.startsWith('/products/')) {
    template = { name: 'product', suffix: null }; file = 'product.json';
    scope.product = products.find((x) => x.handle === p.split('/')[2]);
    if (!scope.product) return null;
  } else if (p.startsWith('/pages/')) {
    // ?tpl=press renders templates/page.press.json (a template picked in Shopify); ?content=0 leaves the page text empty.
    const s = p.split('/')[2], tpl = u.searchParams.get('tpl');
    template = { name: 'page', suffix: tpl || null }; file = tpl ? `page.${tpl}.json` : 'page.json';
    const text = u.searchParams.get('content') === '0' ? '' : '<h2>A heading the client wrote</h2><p>Text written in Shopify, with <strong>bold</strong> and a <a href="#">link</a>.</p><ul><li>One</li><li>Two</li></ul>';
    scope.page = { handle: s, title: u.searchParams.get('title') || s, content: text };
  } else if (p.startsWith('/policies/')) {
    // Shopify's own policy pages (/policies/refund-policy …): the layout swaps in the theme's legal page.
    template = { name: 'policy', suffix: null }; file = null;
  }
  else if (p === '/cart') { template = { name: 'cart', suffix: null }; file = 'cart.json'; }
  else if (p !== '/') { template = { name: '404', suffix: null }; file = '404.json'; }
  const fake = FAKE[u.searchParams.get('img')] || null;
  const st = { ...settings };
  for (const id of themeImageIds()) st[id] = fake;
  // Theme settings of type product (Photos · Lookbook lbp_N): the handle becomes the product, as Shopify does.
  for (const id of themeProductIds()) if (typeof st[id] === 'string' && st[id]) { const h = st[id]; st[id] = products.find((x) => x.handle === h) || { handle: h, url: `/products/${h}`, title: h, available: true }; }
  const base = {
    ...scope, template, settings: st, __fake: fake, request: { locale: { iso_code: LANG }, design_mode: false, page_type: template.name, path: u.pathname },
    // ?have=terms-of-sale,cookie-policy: page handles that exist in Online Store → Pages (none by default).
    pages: Object.fromEntries((u.searchParams.get('have') || '').split(',').filter(Boolean).map((h) => [h, { handle: h, title: h }])),
    routes: { root_url: root, all_products_collection_url: `${root === '/' ? '' : root}/collections/all`, cart_url: `${root === '/' ? '' : root}/cart`, search_url: `${root === '/' ? '' : root}/search`, account_url: '/account', account_login_url: '/account/login' },
    shop: { url: 'http://localhost:' + PORT, enabled_payment_types: ['visa', 'master', 'american_express', 'paypal', 'apple_pay', 'google_pay'], customer_accounts_enabled: true },
    cart: { item_count: 0 }, collections: { all: { products } },
    page_title: 'Villa Niccolai', canonical_url: url, current_page: 1, content_for_header: '',
  };
  let content = '';
  if (file) {
    const tj = JSON.parse(fs.readFileSync(path.join(THEME, 'templates', file), 'utf8'));
    for (const id of tj.order) content += await renderSection(tj.sections[id].type, tj.sections[id].settings, base);
  } else content = '<div class="shopify-policy__container"><div class="shopify-policy__title"><h1>Policy</h1></div><div class="shopify-policy__body">Text from Settings → Policies.</div></div>';
  const layout = fs.readFileSync(path.join(THEME, 'layout/theme.liquid'), 'utf8');
  return engine.parseAndRender(layout, { ...base, content_for_layout: content }, { globals: base });
}

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    if (u.pathname.startsWith('/__font/')) {
      res.writeHead(200, { 'content-type': 'font/woff2' });
      return res.end(fs.readFileSync(path.join('/home/claude/tools/localfonts', path.basename(u.pathname))));
    }
    if (u.pathname.startsWith('/assets/')) {
      const f = path.join(THEME, u.pathname);
      res.writeHead(200, { 'content-type': f.endsWith('.css') ? 'text/css' : f.endsWith('.jpg') ? 'image/jpeg' : 'application/javascript' });
      return res.end(fs.readFileSync(f));
    }
    if (/cart\/add\.js$/.test(u.pathname)) {
      let body = ''; for await (const c of req) body += c;
      const id = JSON.parse(body).items[0].id;
      const p = products.find((x) => x.selected_or_first_available_variant.id === id);
      if (p && !CART.some((i) => i.handle === p.handle)) CART.push({ key: id + ':k', handle: p.handle, variant_id: id, product_title: p.title, final_price: p.price, image: p.images[0].src });
      res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{}');
    }
    if (/cart\/update\.js$/.test(u.pathname)) {
      let body = ''; for await (const c of req) body += c;
      const up = JSON.parse(body).updates || {};
      for (const k of Object.keys(up)) if (up[k] === 0) CART = CART.filter((i) => i.key !== k);
      res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{}');
    }
    if (/cart\.js$/.test(u.pathname)) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ items: CART })); }
    if (/\/products\/.+\.js$/.test(u.pathname)) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"available":true,"variants":[{"id":1,"available":true}]}'); }
    const html = await page(req.url);
    if (html == null) { res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  } catch (e) {
    console.error(req.url, e.message);
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end(String(e.stack || e));
  }
}).listen(PORT, () => console.log('preview on', PORT));
