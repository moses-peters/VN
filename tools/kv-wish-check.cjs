// Pull kvWishlist out of vn.js and run it with stubs.
const src = require('fs').readFileSync('/home/claude/vn-src/assets/vn.js', 'utf8');
const fn = src.slice(src.indexOf('  function kvWishlist(h)'), src.indexOf("  // The Contact, Find your piece and withdrawal forms post"));
const sent = [];
const ctx = (VN, klaviyo) => new Function('VN', 'KV', 'byHandle', 'tr', 'productUrl', 'isEmail', 'kvPost', 'location', 'window',
  fn + '; return kvWishlist;')(VN, { key: 'RSfBa8' }, () => ({ handle: 'gioda', title: { it: 'Gioda Maxi', en: 'Gioda Maxi' }, images: ['//cdn.shopify.com/x.jpg'], price: 540, variantId: 1, colour: { en: 'Mustard' }, line: 'Gioda Maxi' }),
  (o) => o.en || '', (h) => '/products/' + h, (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '')), (p, d) => sent.push(['api', d]), { origin: 'https://villaniccolaibrand.com' }, { klaviyo });
(async () => {
  ctx({ customerEmail: 'a@b.it' })('gioda');
  ctx({ customerEmail: '' }, { isIdentified: async () => true, track: (n, p) => sent.push(['js', n, p]) })('gioda');
  ctx({ customerEmail: '' }, { isIdentified: async () => false, track: (n, p) => sent.push(['js-anon', n]) })('gioda');
  ctx({ customerEmail: '' }, undefined)('gioda');
  await new Promise(r => setTimeout(r, 50));
  console.log(JSON.stringify(sent, null, 1).slice(0, 1500));
})();
