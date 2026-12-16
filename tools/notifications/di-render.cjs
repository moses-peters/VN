// Renders the draft invoice email templates (copy of oc-render.cjs) with sample data (LiquidJS), for a look and a syntax check.
// Shopify's own base stylesheet (/assets/notifications/styles.css) is not reachable here: a short stand-in is used.
const fs = require('fs');
const { Liquid } = require('liquidjs');
const { chromium } = require('playwright');
const OUT = '/tmp/di/prev';
const BASE = `
  body { margin: 0; -webkit-text-size-adjust: 100%; }
  table { width: 100%; border-spacing: 0; border-collapse: collapse; }
  td { padding: 0; vertical-align: top; }
  .container { width: 560px; text-align: left; margin: 0 auto; }
  .order-list__item__cell { padding: 0 0 15px; }
  .order-list__image-cell { width: 60px; padding-right: 15px; }
  .order-list__product-image { display: block; }
  .order-list__product-description-cell { width: 100%; }
  .order-list__price-cell { white-space: nowrap; text-align: right; }
  .order-list__item-price { display: block; }
  .subtotal-lines { padding-top: 15px; border-top: 1px solid #e5e5e5; }
  .subtotal-table { margin-top: 20px; }
  .subtotal-line__title p { margin: 0; padding: 2px 0; }
  .subtotal-line__value { text-align: right; }
  .subtotal-table--total td { padding-top: 12px; }
  .customer-info__item { width: 50%; padding-bottom: 30px; }
  .customer-info__item p { margin: 0; }
  .button { width: auto; }
  .button__cell { padding: 20px 25px; }
  .link__cell { padding-top: 10px; }
  .secondary-action-cell { width: auto; }
  .main-action-cell { width: auto; }
  .order-list__no-image-cell { width: 60px; height: 60px; }
  @media (max-width: 600px) { .container { width: 94% !important; } .customer-info__item { display: block; width: 100% !important; } }
`;
const prep = t => t.replace(/([A-Za-z0-9_])\?/g, '$1_q').replace(/<link rel="stylesheet"[^>]*>/, '<style>' + BASE + '</style>');
const eur = c => '€' + (Number(c || 0) / 100).toFixed(2).replace('.', ',');
const liquid = new Liquid({ strictVariables: false, strictFilters: true });
const f = (n, fn) => liquid.registerFilter(n, fn);
f('money', eur); f('money_with_currency', c => eur(c) + ' EUR');
f('img_url', v => (v && v.image) || 'https://example.com/x.jpg');
f('shopify_asset_url', v => 'data:image/gif;base64,R0lGODlhAQABAAAAACw=');
f('cdn_asset_url', v => 'data:image/gif;base64,R0lGODlhAQABAAAAACw=');
f('payment_icon_png_url', v => 'file:///tmp/oc/prev/visa.png');
f('payment_type_img_url', v => 'file:///tmp/oc/prev/visa.png');
f('unit_price_with_measurement', v => '');
f('t', v => 'Free');
f('format_address', a => a ? '<p>' + [a.name, a.address1, a.zip + ' ' + a.city, a.country].join('<br>') + '</p>' : '');
f('attach_as_pdf', () => '');
f('at_least', (a, b) => Math.max(Number(a), Number(b)));
f('abs', a => Math.abs(Number(a)));
f('date', (v, ...a) => (process.env.VN_LANG === 'en' ? '20 December 2026 at 18:00' : '20 dicembre 2026 alle 18:00'));

const bag = (title, colour, price, img) => ({
  title, presentment_title: title, quantity: 1, image: img, product: { title },
  variant: { title: colour }, original_line_price: price, final_line_price: price, final_price: price, price,
  line_price: price, groups: [], discount_allocations: [], refunded_quantity: 0, unit_price_measurement: null,
});
const data = (extra) => Object.assign({
  shop: { name: 'Villa Niccolai', email: 'info@villaniccolai.com', url: 'https://villaniccolaibrand.com', email_logo_url: null, email_logo_width: 240 },
  order_name: '#1042', customer: { first_name: 'Giulia' }, requires_shipping: true, delivery_method: 'shipping',
  order_status_url: 'https://villaniccolaibrand.com/orders/x',
  line_items: [], subtotal_line_items: [], subtotal_price: 112000, shipping_price: 0, tax_price: 20197, total_price: 112000,
  total_discounts: 0, total_tip: 0, delivery_agreements: [{ delivery_method_type: 'shipping' }],
  transactions: [{ kind: 'sale', status: 'success', amount: 112000, gateway: 'shopify_payments', gateway_display_name: 'Shopify Payments',
    payment_details: { credit_card_company: 'Visa', credit_card_last_four_digits: '4242', payment_method_name: 'visa' } }],
  shipping_address: { name: 'Giulia Rossi', address1: 'Via Santa Marta 3', zip: '20123', city: 'Milano', country: 'Italia' },
  billing_address: { name: 'Giulia Rossi', address1: 'Via Santa Marta 3', zip: '20123', city: 'Milano', country: 'Italia', country_code: 'IT' },
  shipping_method: { title: 'Spedizione assicurata', price: 0 }, shipping_lines: [{ title: 'Spedizione assicurata', price: 0 }],
  tax_lines: [{ title: 'IVA', price: 20197, rate: 0.22 }], taxes_included: true,
}, extra);

(async () => {
  const items = [bag('Gioda Maxi', 'Nero lucido', 78000, 'file:///home/claude/vn-src/assets/vn-hp-16977-600.jpg'),
                 bag('Beatrice Clutch', 'Argento', 34000, 'file:///home/claude/vn-src/assets/vn-hp-17076-600.jpg')];
  const logo = { name: 'Villa Niccolai', email: 'info@villaniccolai.com', url: 'https://villaniccolaibrand.com', email_logo_url: 'file:///tmp/oc/prev/logo.png', email_logo_width: 240 };
  const di = (x) => Object.assign({ name: '#D7', invoice_url: 'https://villaniccolaibrand.com/invoices/x', item_count: 2,
    reserve_inventory_until: '2026-12-20T18:00:00Z', subtotal_line_items: items, line_items: items, amount_due_now: 112000,
    shipping_method: { title: 'Spedizione assicurata', price: 0 }, shop: logo }, x);
  const cases = [
    ['it', 'it-invoice', di({})],
    ['en', 'en-invoice', di({ customer: { first_name: 'Claire' } })],
    ['it', 'it-custom-message', di({ custom_message: 'Come d\u2019accordo in atelier, ecco la tua Gioda Maxi. A presto, Villa Niccolai', item_count: 1, subtotal_line_items: items.slice(0, 1), shop: { name: 'Villa Niccolai', email: 'brand@villaniccolai.com', url: 'https://villaniccolaibrand.com' } })],
    ['en', 'en-confirm-terms', di({ payment_terms: { type: 'receipt', translated_name: 'Due on receipt', next_payment: { due_at: '2026-12-30' } }, amount_due_now: 0, reserve_inventory_until: null })],
  ];
  const b = await chromium.launch();
  const report = [];
  for (const [lang, name, extra] of cases) {
    const tpl = prep(fs.readFileSync(`/tmp/di/out/draft-invoice-${lang}.liquid`, 'utf8'));
    let html;
    try { process.env.VN_LANG = lang; html = await liquid.parseAndRender(tpl, data(extra)); }
    catch (e) { report.push(name + ' ERROR ' + e.message.slice(0, 300)); continue; }
    fs.writeFileSync(`${OUT}/${name}.html`, html);
    for (const [w, tag] of [[1100, 'computer'], [390, 'phone']]) {
      const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
      await p.goto('file://' + OUT + '/' + name + '.html');
      await p.screenshot({ path: `${OUT}/${name}-${tag}.png`, fullPage: true });
      if (tag === 'computer') {
        const txt = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
        report.push(name + ': ' + txt.slice(0, 900));
      }
      await p.close();
    }
  }
  console.log(report.join('\n\n'));
  await b.close();
})();
