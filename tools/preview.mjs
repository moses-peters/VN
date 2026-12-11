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

const engine = new Liquid({ root: [path.join(THEME, 'snippets')], extname: '.liquid', strictFilters: true, jsTruthy: false, dynamicPartials: true, relativeReference: false });

let LANG = 'it';
engine.registerFilter('t', (key) => key.split('.').reduce((o, k) => (o ? o[k] : undefined), locales[LANG]) ?? `MISSING ${key}`);
engine.registerFilter('image_url', (v) => (typeof v === 'string' ? v : v?.src || '').replace(/^https:/, ''));
engine.registerFilter('asset_url', (v) => `/assets/${v}`);
engine.registerFilter('stylesheet_tag', (v) => `<link rel="stylesheet" href="${v}">`);
engine.registerFilter('default_pagination', () => '');
engine.registerFilter('default_errors', () => '');
engine.registerFilter('json', (v) => JSON.stringify(v));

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
    emitter.write(`<form method="post" action="/localization" id="${id}" class="${cls}">`);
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
  const html = await engine.parseAndRender(src, { ...scope, section: { settings: sectionSettings || {} } }, { globals: scope });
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
    scope.page = { handle: s, title: s, content: text };
  }
  else if (p === '/cart') { template = { name: 'cart', suffix: null }; file = 'cart.json'; }
  else if (p !== '/') { template = { name: '404', suffix: null }; file = '404.json'; }
  const base = {
    ...scope, template, settings, request: { locale: { iso_code: LANG } },
    routes: { root_url: root, all_products_collection_url: `${root === '/' ? '' : root}/collections/all`, cart_url: `${root === '/' ? '' : root}/cart`, search_url: '/search' },
    shop: { url: 'http://localhost:' + PORT }, cart: { item_count: 0 }, collections: { all: { products } },
    page_title: 'Villa Niccolai', canonical_url: url, current_page: 1, content_for_header: '',
  };
  const tj = JSON.parse(fs.readFileSync(path.join(THEME, 'templates', file), 'utf8'));
  let content = '';
  for (const id of tj.order) content += await renderSection(tj.sections[id].type, tj.sections[id].settings, base);
  const layout = fs.readFileSync(path.join(THEME, 'layout/theme.liquid'), 'utf8');
  return engine.parseAndRender(layout, { ...base, content_for_layout: content }, { globals: base });
}

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    if (u.pathname.startsWith('/assets/')) {
      const f = path.join(THEME, u.pathname);
      res.writeHead(200, { 'content-type': f.endsWith('.css') ? 'text/css' : 'application/javascript' });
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
