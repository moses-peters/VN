/*
 * Villa Niccolai theme: the Lovable site's interactive parts, in plain JavaScript.
 * Same behaviour as the React components it replaces (src/components/site, src/routes):
 * bag drawer, saved pieces, recently viewed, product cards, lookbook, collection filters,
 * finder, forms, Golden Circle invitation, cookie banner and notices.
 */
(function () {
  'use strict';
  var VN = window.VN || {};
  var D = window.VN_DATA || {};
  var lang = VN.lang === 'en' ? 'en' : 'it';
  var root = VN.root || '/';
  var P = VN.pages || {};

  // ——— helpers ———
  var t = function (it, en) { return lang === 'it' ? it : en; };
  var tr = function (l) { return (l && (l[lang] || l.it)) || ''; };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function eur(n) {
    var fixed = (Math.round(n * 100) / 100).toFixed(Number.isInteger(n) ? 0 : 2);
    var parts = fixed.split('.');
    var grouped = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'it' ? '.' : ',');
    return '€' + grouped + (parts[1] ? (lang === 'it' ? ',' : '.') + parts[1] : '');
  }
  var mailtoLink = function (subject, body) {
    return 'mailto:' + VN.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  };
  var resizable = function (src) { return src.indexOf('cdn.shopify.com') > -1 || src.indexOf('/cdn/shop/') > -1; };
  var img = function (src, w) { return resizable(src) ? src + (src.indexOf('?') > -1 ? '&' : '?') + 'width=' + w : src; };
  function icon(name, cls, stroke) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
      (stroke || 2) + '" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-' + name + ' ' + (cls || '') + '" aria-hidden="true">' +
      ((D.ICONS || {})[name] || '') + '</svg>';
  }
  var productUrl = function (h) { return (P.product || root + 'products/') + h; };
  var shopUrl = function (q) { return (P.shop || root + 'collections/all') + (q ? '?' + q : ''); };
  var findUrl = function (q) { return (P.find || root + 'pages/find-your-piece') + (q ? '?' + q : ''); };
  var params = function () { return new URLSearchParams(window.location.search); };
  function setParams(patch) {
    var u = new URL(window.location.href);
    Object.keys(patch).forEach(function (k) {
      if (patch[k]) u.searchParams.set(k, patch[k]);
      else u.searchParams.delete(k);
    });
    window.history.replaceState(window.history.state, '', u.toString());
  }
  var reduced = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  // While a panel is open the page under it stays still, and the floating WhatsApp button steps aside.
  // Smooth scrolling on computers (Lenis, started further down): it pauses while a panel is open.
  var smooth = null, panelClosedAt = 0;
  function lockScroll(on) {
    document.body.style.overflow = on ? 'hidden' : '';
    document.documentElement.classList.toggle('vn-locked', !!on);
    if (!on) panelClosedAt = Date.now();
    if (smooth) { if (on) smooth.stop(); else smooth.start(); }
  }

  // Image with a quiet grey fallback when it can't load.
  var FALLBACK = 'flex items-end overflow-hidden bg-[linear-gradient(160deg,oklch(0.93_0_0),oklch(0.86_0_0))]';
  function imgTag(src, alt, cls, width, opts) {
    opts = opts || {};
    if (!src) return '<div role="img" aria-label="' + esc(alt) + '" class="' + (/\b(absolute|fixed)\b/.test(cls) ? '' : 'relative ') + FALLBACK + ' ' + cls + '"></div>';
    var w = width || 1200, half = Math.round(w / 2);
    var set = resizable(src) ? ' srcset="' + esc(img(src, half)) + ' ' + half + 'w, ' + esc(img(src, w)) + ' ' + w + 'w" sizes="' + esc(opts.sizes || '(min-width: 1024px) 33vw, 90vw') + '"' : '';
    return '<img src="' + esc(img(src, w)) + '"' + set + ' alt="' + esc(alt) + '" loading="' + (opts.eager ? 'eager' : 'lazy') + '" decoding="async" fetchpriority="' + (opts.eager ? 'high' : 'auto') + '" data-vn-img' + (opts.draggable === false ? ' draggable="false"' : '') + ' class="object-cover ' + cls + '">';
  }
  function fallbackImg(el) {
    var div = document.createElement('div');
    div.setAttribute('role', 'img');
    div.setAttribute('aria-label', el.getAttribute('alt') || '');
    var cls = (el.getAttribute('class') || '').replace('object-cover', '');
    div.className = (/\b(absolute|fixed)\b/.test(cls) ? '' : 'relative ') + FALLBACK + ' ' + cls;
    el.replaceWith(div);
  }
  document.addEventListener('error', function (e) {
    var el = e.target;
    if (el && el.tagName === 'IMG' && el.hasAttribute('data-vn-img')) fallbackImg(el);
  }, true);
  function checkImages(scope) {
    $$('img[data-vn-img]', scope).forEach(function (el) { if (el.complete && el.naturalWidth === 0 && el.src) fallbackImg(el); });
  }

  // ——— the catalogue: snapshot + live Shopify data (src/lib/catalog.ts mergeCatalog) ———
  var lineFromTitle = function (s) {
    return /beatrice/i.test(s) ? 'Beatrice' : /domenica/i.test(s) ? 'Domenica' : /medium/i.test(s) ? 'Gioda Medium' : 'Gioda Maxi';
  };
  var familyFromTitle = function (s) {
    return /paillette/i.test(s) ? 'sequins' : /denim/i.test(s) ? 'denim' : /paracadute/i.test(s) ? 'technical'
      : /tela toscana/i.test(s) ? 'tuscan' : /(pelle|cavallino|naplak|shearling|tapiro)/i.test(s) ? 'leather'
      : /(stampat|canvas)/i.test(s) ? 'printed' : 'velvet';
  };
  function fromLive(l) {
    var text = (l.text || '').split('\n').filter(function (s) { return s.trim().length > 40; })[0] || l.text || '';
    return {
      handle: l.handle, variantId: l.variantId, shopTitle: l.title, title: { it: l.title, en: l.title },
      line: lineFromTitle(l.title), collection: 'NEW', price: l.price, available: l.available,
      family: familyFromTitle(l.title), colour: { it: '', en: '' }, material: { it: '', en: '' },
      description: { it: text, en: text }, details: [], images: l.images || [], createdAt: (l.createdAt || '').slice(0, 10)
    };
  }
  var live = null;
  try { live = JSON.parse(($('#vn-live') || {}).textContent || 'null'); } catch (e) { live = null; }
  function mergeCatalog(base, liveList) {
    if (!liveList || !liveList.length) return base;
    var by = {};
    liveList.forEach(function (p) { by[p.handle] = p; });
    var known = {};
    base.forEach(function (p) { known[p.handle] = true; });
    var merged = base.map(function (p) {
      var l = by[p.handle];
      if (!l) return Object.assign({}, p, { available: false });
      return Object.assign({}, p, {
        available: l.available,
        price: l.price > 0 ? l.price : p.price,
        variantId: l.variantId || p.variantId,
        images: l.images && l.images.length ? l.images : p.images
      });
    });
    var extra = liveList.filter(function (l) { return !known[l.handle]; }).map(fromLive)
      .sort(function (a, b) { return b.createdAt.localeCompare(a.createdAt); });
    return extra.concat(merged);
  }
  var PRODUCTS = mergeCatalog(D.PRODUCTS || [], live);
  var byHandle = function (h) { return PRODUCTS.filter(function (p) { return p.handle === h; })[0]; };
  var LINE_KEYS = Object.keys(D.LINES || {});
  var FAMILY_KEYS = Object.keys(D.FAMILIES || {});
  var TONE_KEYS = Object.keys(D.TONES || {});
  var BUDGET_KEYS = Object.keys(D.BUDGETS || {});
  var newestFirst = function (a, b) { return b.createdAt.localeCompare(a.createdAt); };
  var isOnModel = function (src) { return /ONMODEL/i.test(src); };
  var lookbookImage = function (p) { return p.images.filter(isOnModel)[0] || p.images[0]; };
  var lineNoun = function (line, l) { return line === 'Beatrice' ? (l === 'it' ? 'Pochette' : 'clutch') : l === 'it' ? 'Borsa' : 'bag'; };
  function seoNameOf(p) {
    if (p.seoName) return p.seoName[lang] || p.seoName.it;
    var title = tr(p.title);
    if (/\b(borsa|pochette|bag|clutch|tote)\b/i.test(title)) return title;
    return lang === 'it' ? lineNoun(p.line, 'it') + ' ' + title : title + ' ' + lineNoun(p.line, 'en');
  }
  function imageAlt(p, src, i) {
    var name = seoNameOf(p);
    if (isOnModel(src)) return lang === 'it' ? name + ', indossata' : name + ', worn';
    if (i === 0) return name;
    return lang === 'it' ? name + ', dettaglio ' + i : name + ', detail ' + i;
  }
  var TONE_WORDS = {
    neutral: /\b(panna|nero|nera|ostrica|caff[eè]|beige|crema|naturale|tela toscana)\b/i,
    warm: /\b(bordeaux|ross[oaie]|rosa|caramello|cannella|ruggine|senape|arancio|giallo|ocra|vinaccia|burro|impero|imperiale)\b/i,
    cool: /\b(blu|verde|menta|turchese|smeraldo|denim|navy|azzurro)\b/i,
    bright: /\b(paillettes|fluo|fucsia|oro|broccat[oa])\b/i
  };
  function tonesOf(p) {
    var text = (p.colour.it || '') + ' ' + p.title.it + ' ' + (p.shopTitle || '');
    var tones = Object.keys(TONE_WORDS).filter(function (k) { return TONE_WORDS[k].test(text); });
    return tones.length ? tones : ['neutral'];
  }
  var shareTone = function (a, b) { var tb = tonesOf(b); return tonesOf(a).some(function (x) { return tb.indexOf(x) > -1; }); };
  function similarity(a, b) {
    var s = 0;
    if (a.family === b.family) s += 3;
    if (a.line === b.line) s += 2;
    else if (a.line.indexOf('Gioda') === 0 && b.line.indexOf('Gioda') === 0) s += 1;
    if (shareTone(a, b)) s += 1.5;
    if (a.reversible && b.reversible) s += 0.5;
    s += 1 - Math.min(1, Math.abs(a.price - b.price) / Math.max(a.price, b.price, 1));
    return s;
  }
  function sharedTraits(a, b) {
    var out = [];
    if (a.family === b.family) out.push('material');
    if (a.line === b.line) out.push('shape');
    if (shareTone(a, b)) out.push('colours');
    return out;
  }
  function similarTo(p, all, n, availableOnly) {
    return all.filter(function (x) { return x.handle !== p.handle && (!availableOnly || x.available); })
      .map(function (x) { return { x: x, s: similarity(p, x) + (x.available ? 10 : 0) }; })
      .sort(function (a, b) { return b.s - a.s; }).slice(0, n).map(function (r) { return r.x; });
  }
  function matchPieces(all, wish, n) {
    var available = all.filter(function (p) { return p.available; });
    var fits = function (p) {
      var b = wish.budget ? D.BUDGETS[wish.budget] : null;
      return {
        line: !wish.line || p.line === wish.line,
        family: !wish.family || p.family === wish.family,
        tone: !wish.tone || tonesOf(p).indexOf(wish.tone) > -1,
        budget: !b || (p.price >= b.min && p.price <= b.max)
      };
    };
    var exact = available.filter(function (p) { var f = fits(p); return f.line && f.family && f.tone && f.budget; });
    var weight = { family: 3, line: 2.5, tone: 1.5, budget: 1 };
    var close = available.filter(function (p) { return exact.indexOf(p) < 0; }).map(function (p) {
      var f = fits(p), s = 0;
      Object.keys(weight).forEach(function (k) { if (f[k]) s += weight[k]; });
      return { p: p, s: s };
    }).sort(function (a, b) { return b.s - a.s || b.p.createdAt.localeCompare(a.p.createdAt); }).slice(0, n).map(function (r) { return r.p; });
    return { exact: exact.slice(0, 24), close: close };
  }
  var traitLabel = function (k) { return { material: t('Stessa materia', 'Same material'), shape: t('Stessa forma', 'Same shape'), colours: t('Toni simili', 'Similar colours') }[k]; };
  var whyOf = function (ref, x) { return sharedTraits(ref, x).map(traitLabel).join(' · ') || undefined; };

  // ——— what the visitor keeps on this device (src/lib/store.ts) ———
  var KEY = 'vn.store.v2', ATTR_KEY = 'vn.attribution';
  var uniq = function (a) { var s = {}; return (a || []).filter(function (x) { if (typeof x !== 'string' || !x || s[x]) return false; s[x] = 1; return true; }); };
  function readState() {
    try {
      var s = JSON.parse(window.localStorage.getItem(KEY) || '{}');
      return { cart: uniq(s.cart), wish: uniq(s.wish), recent: uniq(s.recent).slice(0, 12) };
    } catch (e) { return { cart: [], wish: [], recent: [] }; }
  }
  var state = readState();
  var listeners = [];
  var onState = function (fn) { listeners.push(fn); };
  function setState(fn) {
    state = fn(state);
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
    listeners.forEach(function (l) { l(); });
  }
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { state = readState(); listeners.forEach(function (l) { l(); }); }
  });
  function toggleWish(h) {
    setState(function (s) {
      var on = s.wish.indexOf(h) > -1;
      return Object.assign({}, s, { wish: on ? s.wish.filter(function (x) { return x !== h; }) : [h].concat(s.wish) });
    });
  }
  function markViewed(h) {
    setState(function (s) { return Object.assign({}, s, { recent: [h].concat(s.recent.filter(function (x) { return x !== h; })).slice(0, 12) }); });
  }
  // Personal-shopper links carry ?ps=CODE: kept 30 days and sent with the order.
  var normaliseShopperCode = function (c) { return String(c).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24); };
  function captureAttribution(raw) {
    var code = normaliseShopperCode(raw);
    if (!code) return;
    try { window.localStorage.setItem(ATTR_KEY, JSON.stringify({ code: code, at: new Date().toISOString() })); } catch (e) { /* ignore */ }
  }
  function getAttribution() {
    try {
      var a = JSON.parse(window.localStorage.getItem(ATTR_KEY) || 'null');
      if (!a) return null;
      var age = Date.now() - new Date(a.at).getTime();
      if (!a.code || !(age >= 0) || age > 30 * 864e5) return null;
      return a;
    } catch (e) { return null; }
  }
  if (params().get('ps')) captureAttribution(params().get('ps'));

  // ——— the bag: Shopify's own cart, one of each piece ———
  var cart = { handles: [], items: [] };
  var cartListeners = [];
  var onCart = function (fn) { cartListeners.push(fn); };
  function setCart(c) {
    cart = { items: c.items || [], handles: uniq((c.items || []).map(function (i) { return i.handle; })) };
    cartListeners.forEach(function (l) { l(); });
  }
  function fetchCart() {
    return fetch(root + 'cart.js', { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }).then(setCart).catch(function () { /* offline */ });
  }
  function addToCart(h) {
    var p = byHandle(h);
    if (!p || cart.handles.indexOf(h) > -1) return Promise.resolve();
    return fetch(root + 'cart/add.js', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ items: [{ id: p.variantId, quantity: 1 }] })
    }).then(fetchCart);
  }
  function removeFromCart(h) {
    var keys = cart.items.filter(function (i) { return i.handle === h; }).map(function (i) { return i.key; });
    var updates = {};
    keys.forEach(function (k) { updates[k] = 0; });
    return fetch(root + 'cart/update.js', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ updates: updates })
    }).then(fetchCart);
  }
  function removeManyFromCart(hs) {
    var updates = {};
    cart.items.forEach(function (i) { if (hs.indexOf(i.handle) > -1) updates[i.key] = 0; });
    if (!Object.keys(updates).length) return Promise.resolve();
    return fetch(root + 'cart/update.js', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ updates: updates })
    }).then(fetchCart);
  }
  function cartLines() {
    var lines = cart.handles.map(function (h) {
      var p = byHandle(h);
      if (p) return p;
      var i = cart.items.filter(function (x) { return x.handle === h; })[0];
      return i ? fromLive({ handle: h, title: i.product_title, text: '', images: i.image ? [i.image] : [], variantId: i.variant_id, available: true, price: i.final_price / 100, createdAt: '' }) : null;
    }).filter(Boolean);
    var available = lines.filter(function (p) { return p.available; });
    var sold = lines.filter(function (p) { return !p.available; });
    var subtotal = available.reduce(function (a, p) { return a + p.price; }, 0);
    return { lines: lines, available: available, sold: sold, subtotal: subtotal };
  }

  // Re-checks every piece with Shopify, then opens the store's checkout (src/lib/checkout.ts).
  function checkoutUrl(ids) {
    var q = new URLSearchParams();
    q.set('attributes[Provenienza]', 'Sito Villa Niccolai');
    var shopper = (getAttribution() || {}).code;
    if (shopper) { q.set('attributes[Personal shopper]', shopper); q.set('ref', shopper); }
    return root + 'cart/' + ids.map(function (id) { return id + ':1'; }).join(',') + '?' + q.toString();
  }
  function prepareCheckout(handles) {
    return Promise.all(handles.map(function (h) {
      return fetch(root + 'products/' + h + '.js', { headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('status'); return r.json(); })
        .then(function (p) {
          var v = (p.variants || []).filter(function (x) { return x.available; })[0] || (p.variants || [])[0] || {};
          return { handle: h, available: !!p.available, variantId: v.id };
        });
    })).then(function (items) {
      var sold = items.filter(function (i) { return !i.available; }).map(function (i) { return i.handle; });
      if (sold.length) return { ok: false, sold: sold };
      return { ok: true, url: checkoutUrl(items.map(function (i) { return i.variantId; }).filter(Boolean)) };
    }, function () {
      // Shopify unreachable: use the catalogue's IDs. Shopify's checkout still refuses anything sold.
      var ids = handles.map(function (h) { var p = byHandle(h); return p && p.variantId; }).filter(Boolean);
      return { ok: true, url: checkoutUrl(ids) };
    });
  }
  function runCheckout(btn, handles) {
    if (!handles.length) return;
    var label = $('[data-label]', btn);
    btn.disabled = true;
    if (label) label.textContent = btn.getAttribute('data-busy');
    prepareCheckout(handles).then(function (res) {
      if (res.ok) { window.location.assign(res.url); return; }
      removeManyFromCart(res.sold);
      var names = res.sold.map(byHandle).filter(Boolean).map(function (p) { return '«' + tr(p.title) + '»'; }).join(', ');
      notice(res.sold.length === 1
        ? t('Il pezzo ' + names + " ha appena trovato casa: l'abbiamo tolto dalla borsa. Nella sua pagina trovi i pezzi più simili disponibili.",
            names + ' has just found its home, so we took it out of your bag. Its page shows the most similar pieces in stock.')
        : t('I pezzi ' + names + ' hanno appena trovato casa: li abbiamo tolti dalla borsa. Nelle loro pagine trovi i pezzi più simili disponibili.',
            names + ' have just found their home, so we took them out of your bag. Their pages show the most similar pieces in stock.'));
      btn.disabled = false;
      if (label) label.textContent = btn.getAttribute('data-label');
    });
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-vn-checkout]');
    if (!btn) return;
    var only = btn.getAttribute('data-handle');
    runCheckout(btn, only ? [only] : cartLines().available.map(function (p) { return p.handle; }));
  });

  // ——— overlays: open, close, Escape, focus ———
  var openLayer = null;
  function open(el) {
    if (!el) return;
    el.hidden = false;
    openLayer = el;
    lockScroll(true);
    var f = $('[data-vn-focus]', el);
    if (f) f.focus();
  }
  function close(el) {
    if (!el || el.hidden) return;
    el.hidden = true;
    if (openLayer === el) openLayer = null;
    lockScroll(false);
    if (el.hasAttribute('data-vn-menu')) { var b = $('[data-vn-menu-open]'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } }
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openLayer) close(openLayer); });
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('[data-vn-close]');
    if (!c) return;
    var layer = c.closest('[data-vn-menu],[data-vn-search],[data-vn-cart],[data-vn-wishlist],[data-vn-book],[data-vn-write],[data-vn-info],[data-vn-popup],[data-vn-notice],[data-vn-cookies],[data-vn-lightbox]');
    if (!layer) return;
    if (layer.hasAttribute('data-vn-cookies')) {
      try { window.localStorage.setItem('vn.cookies.ok', '1'); } catch (err) { /* ignore */ }
      layer.hidden = true;
      return;
    }
    if (layer.hasAttribute('data-vn-notice')) { layer.hidden = true; return; }
    if (layer.hasAttribute('data-vn-lightbox')) { layer.remove(); lockScroll(false); openLayer = null; return; }
    close(layer);
  });
  // Clicking a link inside the menu or the bag closes it (as the React drawers did).
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var layer = a.closest('[data-vn-menu],[data-vn-search],[data-vn-cart],[data-vn-wishlist]');
    if (layer && a.target !== '_blank') close(layer);
  });
  var popupEl = $('[data-vn-popup]');
  if (popupEl) popupEl.addEventListener('click', function (e) { if (!e.target.closest('[data-vn-stop]')) close(popupEl); });

  // ——— header: its logo and text follow what is under it ———
  // Over a dark photo (data-tone="dark", or an opening photo marked data-hero): see-through, white logo and text.
  // Over a light photo (data-tone="light"): see-through, black logo and text.
  // Over the page itself (white background, products, text): white bar, black logo and text.
  var header = $('[data-vn-header]');
  var TONES = {
    dark: 'bg-transparent text-ivory border-transparent',
    light: 'bg-transparent text-ink border-transparent',
    page: 'bg-ivory text-ink border-border'
  };
  var ALL_TONE = 'bg-transparent bg-ivory text-ivory text-ink border-transparent border-border'.split(' ');
  var curTone = '';
  function toneUnder() {
    var bar = header.offsetHeight || 64, y = Math.max(1, Math.round(bar / 2));
    var xs = [window.innerWidth * 0.25, window.innerWidth * 0.5, window.innerWidth * 0.75], best = 'page';
    for (var i = 0; i < xs.length; i++) {
      var els = document.elementsFromPoint ? document.elementsFromPoint(xs[i], y) : [];
      for (var k = 0; k < els.length; k++) {
        var el = els[k];
        if (header.contains(el) || el.contains(header) || el.closest('[data-vn-menu],[data-vn-search],[data-vn-cart],[data-vn-wishlist],[data-vn-book],[data-vn-write],[data-vn-info],[data-vn-popup],[data-vn-cookies],[data-vn-header-skip]')) continue;
        var m = el.closest('[data-tone],[data-hero]');
        var tone = m ? (m.getAttribute('data-tone') || 'dark') : 'page';
        // Any dark photo under the bar wins (white text stays readable on it); then a light photo; else the page.
        if (tone === 'dark') return 'dark';
        if (tone === 'light') best = 'light';
        break;
      }
    }
    return best;
  }
  function heroCheck() {
    if (!header) return;
    var tone = toneUnder();
    if (tone === curTone) return;
    curTone = tone;
    ALL_TONE.forEach(function (c) { header.classList.remove(c); });
    TONES[tone].split(' ').forEach(function (c) { header.classList.add(c); });
    header.setAttribute('data-tone-now', tone);
  }
  // Our Story bag photos (Moses, 14 Dec), and the upright homepage photos on phones (15 Dec): each full-screen photo
  // zooms in on its bag. The screen is always filled (no black bands); the bag is kept whole and clear of the header
  // whenever the screen's shape allows it. data-bag (computer) and
  // data-bag-m (phone, the upright photo): left top right bottom of the bag as fractions, then width / height,
  // then (optional) the largest zoom over a just-filled screen, 1.35 if absent.
  var bagImgs = $$('img[data-bag], img[data-bag-m]');
  if (bagImgs.length) {
    var bagPhone = window.matchMedia('(max-width: 767px)');
    var bagFit = function () {
      bagImgs.forEach(function (img) {
        var s = img.style, box = img.getAttribute(bagPhone.matches ? 'data-bag-m' : 'data-bag');
        var fr = img.closest('[data-hp-half]') || img.closest('[data-hp-page]') || img.offsetParent;
        if (!box || !fr) { s.width = s.height = s.left = s.top = s.right = s.bottom = s.maxWidth = s.objectPosition = ''; return; }
        var b = box.split(' ').map(Number), ar = b[4], w = fr.clientWidth, h = fr.clientHeight;
        if (!w || !h || !ar) return;
        var head = bagPhone.matches ? 56 : 64, m = Math.max(12, h * 0.04);
        var bw = b[2] - b[0], bh = b[3] - b[1];
        var cover = Math.max(w, h * ar);
        // As large as the bag can go: inside the margins, under the header, at most 80% of the screen's height.
        var fit = Math.min((w - 2 * m) / bw, Math.min(h - head - 2 * m, h * 0.8) / bh * ar);
        var W;
        // The screen is always filled, on phones too (Moses, 15 Dec: no black edges): where the bag is wider or taller
        // than the screen's shape allows, the photo just fills it, centred on the bag.
        if (fit >= cover) W = Math.min(fit, cover * (b[5] || 1.35));
        else W = cover;
        var H = W / ar, L = w / 2 - (b[0] + b[2]) / 2 * W, T = (head + h) / 2 - (b[1] + b[3]) / 2 * H;
        L = W >= w ? Math.min(0, Math.max(w - W, L)) : (w - W) / 2;
        T = H >= h ? Math.min(0, Math.max(h - H, T)) : (h - H) / 2;
        s.maxWidth = 'none'; s.right = s.bottom = 'auto'; s.objectPosition = '50% 50%';
        s.width = W.toFixed(1) + 'px'; s.height = H.toFixed(1) + 'px';
        s.left = L.toFixed(1) + 'px'; s.top = T.toFixed(1) + 'px';
      });
    };
    bagFit();
    if (window.ResizeObserver) {
      var bagRo = new ResizeObserver(function () { bagFit(); });
      // A fade screen is hidden until it is next: it gets its size, and its photo, when it shows.
      bagImgs.forEach(function (img) { var fr = img.closest('[data-hp-half]') || img.closest('[data-hp-page]') || img.offsetParent; if (fr) bagRo.observe(fr); });
    }
    window.addEventListener('resize', bagFit);
    if (bagPhone.addEventListener) bagPhone.addEventListener('change', bagFit);
  }
  // Homepage: the photos fade one into the next instead of scrolling (one wheel turn, swipe or
  // arrow key = one screen). Computer: one layer per section. Phone: the two photos of a pair are
  // two layers. After the last photo the footer slides up. Without this script the page scrolls.
  var hpPages = $$('[data-hp-page]');
  if (hpPages.length) {
    var htmlEl = document.documentElement, foot = $('[data-vn-footer]');
    var mq = window.matchMedia('(min-width: 768px)');
    var layers = [], cur = 0, hpBusy = 0, hpLast = 0, prevTimer = 0, tY = null, tIn = false;
    var overlayOpen = function () {
      return $$('[data-vn-menu],[data-vn-search],[data-vn-cart],[data-vn-wishlist],[data-vn-book],[data-vn-write],[data-vn-info],[data-vn-popup]').some(function (el) { return !el.hidden; });
    };
    var hpShow = function (i) {
      var old = layers[cur];
      clearTimeout(prevTimer);
      layers.forEach(function (el) { el.classList.remove('is-prev'); });
      if (old && i !== cur) {
        old.classList.add('is-prev');
        prevTimer = setTimeout(function () { old.classList.remove('is-prev'); }, 1150);
      }
      cur = i;
      layers.forEach(function (el, k) {
        el.classList.toggle('is-on', k === i);
        el.classList.toggle('is-near', Math.abs(k - i) <= 1 || el.classList.contains('is-prev'));
      });
      if (typeof recheck === 'function') recheck();
    };
    var hpBuild = function () {
      var keep = layers[cur];
      layers.forEach(function (el) { el.classList.remove('hp-layer', 'is-on', 'is-near', 'is-prev'); });
      layers = [];
      hpPages.forEach(function (sec) {
        if (!mq.matches && sec.hasAttribute('data-hp-split')) layers = layers.concat($$('[data-hp-half]', sec));
        else layers.push(sec);
      });
      layers.forEach(function (el) { el.classList.add('hp-layer'); });
      var i = layers.indexOf(keep);
      if (i < 0 && keep) i = layers.findIndex(function (el) { return el.contains(keep) || keep.contains(el); });
      cur = Math.max(0, i);
      // No fade or slide while the page is being set up (or rebuilt after a rotation).
      htmlEl.classList.add('hp-fade', 'hp-init');
      window.scrollTo(0, 0);
      hpShow(cur);
      heroCheck();
      requestAnimationFrame(function () { requestAnimationFrame(function () { htmlEl.classList.remove('hp-init'); }); });
    };
    var settle = 0;
    var recheck = function () { heroCheck(); clearTimeout(settle); settle = setTimeout(heroCheck, 900); };
    var setFoot = function (on) { htmlEl.classList.toggle('hp-foot', on); recheck(); };
    var hpStep = function (dir) {
      var footOn = htmlEl.classList.contains('hp-foot');
      if (dir > 0) {
        if (cur < layers.length - 1) hpShow(cur + 1);
        else if (foot && !footOn) setFoot(true);
        else return false;
      } else {
        if (footOn) setFoot(false);
        else if (cur > 0) hpShow(cur - 1);
        else return false;
      }
      return true;
    };
    // Inside the open footer, let it scroll itself until it reaches its top.
    var footScrolls = function (target, dir) {
      if (!foot || !htmlEl.classList.contains('hp-foot') || !foot.contains(target)) return false;
      if (foot.scrollHeight <= foot.clientHeight + 1) return false;
      return dir > 0 || foot.scrollTop > 0;
    };
    hpBuild();
    if (mq.addEventListener) mq.addEventListener('change', hpBuild);
    // Wheel: one gesture = one screen. While a screen fades in (0.9 s) the wheel moves nothing more, but a new
    // gesture made after its first quarter second is kept and runs when the fade is done. A new gesture is: a wheel event after
    // a pause, a trackpad flick that speeds up again while the last flick's momentum is still dying away, or another
    // mouse-wheel notch. Momentum only ever slows down, so it never moves a screen by itself, and it never holds
    // the page either (14 Dec: quick flicks and a rolling wheel used to stop after the first screen).
    var wHist = [], wNext = 0, wTimer = 0, HP_LOCK = 900;
    var wAvg = function (a, b) { var s = 0, n = 0; for (var i = a; i < b; i++) if (wHist[i] !== undefined) { s += wHist[i]; n++; } return n ? s / n : 0; };
    var wRun = function (dir, now) { if (hpStep(dir)) hpBusy = now + HP_LOCK; };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || overlayOpen()) return;
      var dir = e.deltaY > 0 ? 1 : -1;
      if (footScrolls(e.target, dir)) return;
      e.preventDefault();
      var now = performance.now(), gap = now - hpLast;
      var d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1), prev = wHist.length ? wHist[wHist.length - 1] : 0;
      hpLast = now;
      if (gap > 160) wHist = [];
      wHist.push(d);
      if (wHist.length > 6) wHist.shift();
      if (d < 3) return;
      var n = wHist.length, late = wAvg(n - 3, n), early = wAvg(n - 6, n - 3);
      var fresh = gap > 160 || (n >= 4 && late >= 10 && late > early * 1.5) || (d >= 50 && gap >= 35 && d >= prev);
      if (!fresh) return;
      if (now >= hpBusy) { clearTimeout(wTimer); wNext = 0; wRun(dir, now); return; }
      if (now - (hpBusy - HP_LOCK) < 250 || wNext) return;
      wNext = dir;
      wTimer = setTimeout(function () { var d2 = wNext; wNext = 0; if (d2 && !overlayOpen()) wRun(d2, performance.now()); }, hpBusy - now + 10);
    }, { passive: false });
    window.addEventListener('touchstart', function (e) {
      tY = e.touches.length === 1 ? e.touches[0].clientY : null;
      tIn = !!(foot && foot.contains(e.target));
    }, { passive: true });
    window.addEventListener('touchmove', function (e) {
      if (overlayOpen() || (tIn && htmlEl.classList.contains('hp-foot'))) return;
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    window.addEventListener('touchend', function (e) {
      if (tY === null || overlayOpen()) return;
      var dy = tY - e.changedTouches[0].clientY;
      tY = null;
      if (Math.abs(dy) < 40) return;
      var dir = dy > 0 ? 1 : -1;
      if (tIn && footScrolls(e.target, dir)) return;
      var now = performance.now();
      if (now < hpBusy) return;
      if (hpStep(dir)) hpBusy = now + 700;
    }, { passive: true });
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      if (e.altKey || e.ctrlKey || e.metaKey || overlayOpen()) return;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName))) return;
      var k = e.key, dir = 0;
      if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) dir = 1;
      else if (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) dir = -1;
      else if (k === 'Home') { e.preventDefault(); setFoot(false); hpShow(0); return; }
      else if (k === 'End') { e.preventDefault(); hpShow(layers.length - 1); setFoot(true); return; }
      if (!dir || footScrolls(t, dir)) return;
      e.preventDefault();
      var now = performance.now();
      if (now < hpBusy) return;
      if (hpStep(dir)) hpBusy = now + 700;
    });
  }
  // Pages with no photo under the header keep the white bar: nothing to look at while scrolling.
  var toned = !!$('[data-tone],[data-hero]'), toneQueued = false;
  window.addEventListener('scroll', function () {
    if (!toned || toneQueued) return;
    toneQueued = true;
    requestAnimationFrame(function () { toneQueued = false; heroCheck(); });
  }, { passive: true });
  window.addEventListener('resize', heroCheck);
  heroCheck();

  // ——— smooth scrolling on computers: the mouse wheel and the trackpad glide instead of jumping in steps.
  // Not on the homepage (its photos fade instead of scrolling), not on phones and tablets (their own
  // scrolling already glides), not in the theme editor, not for visitors who ask their device for less motion.
  // Panels, the bag and the pop-up scroll on their own (data-lenis-prevent). ———
  (function () {
    var mm = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
    if (typeof window.Lenis !== 'function' || hpPages.length || (window.Shopify && window.Shopify.designMode)) return;
    if (!mm('(hover: hover) and (pointer: fine)') || mm('(prefers-reduced-motion: reduce)')) return;
    try {
      smooth = new window.Lenis({
        lerp: 0.1,
        smoothWheel: true,
        syncTouch: false,
        autoRaf: true,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
        prevent: function (node) { return /^(TEXTAREA|SELECT)$/.test(node.tagName); }
      });
    } catch (e) { smooth = null; return; }
    if (openLayer) smooth.stop();
    window.VNSmooth = smooth;
  })();

  // ——— photos: each one starts loading about two screens before it comes into view, so it is there when
  // the visitor reaches it; one that is still on its way fades in softly instead of popping in.
  // (The lookbook loads its own pages as they turn.) ———
  (function () {
    if (!('IntersectionObserver' in window)) return;
    var ahead = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var im = en.target;
        ahead.unobserve(im);
        if (!(im.complete && im.naturalWidth) && !/\bopacity-0\b/.test(im.className)) im.classList.add('vn-wait');
        im.loading = 'eager';
      });
    }, { rootMargin: '200% 0px 200% 0px' });
    var watch = function (im) {
      if (im._vnAhead || im.getAttribute('loading') !== 'lazy' || im.closest('[data-lb]')) return;
      im._vnAhead = 1;
      ahead.observe(im);
    };
    var scan = function (root) {
      if (root.tagName === 'IMG') watch(root);
      else if (root.querySelectorAll) $$('img[loading="lazy"]', root).forEach(watch);
    };
    scan(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) scan(n); }); });
    }).observe(document.body, { childList: true, subtree: true });
    var arrived = function (e) {
      var im = e.target;
      if (!im || im.tagName !== 'IMG' || !im.classList.contains('vn-wait')) return;
      im.classList.remove('vn-wait');
      if (e.type === 'load') im.classList.add('vn-in');
    };
    document.addEventListener('load', arrived, true);
    document.addEventListener('error', arrived, true);
  })();
  var menuBtn = $('[data-vn-menu-open]');
  if (menuBtn) menuBtn.addEventListener('click', function () { menuBtn.setAttribute('aria-expanded', 'true'); open($('[data-vn-menu]')); });
  $$('[data-vn-cart-open]').forEach(function (b) { b.addEventListener('click', function () { openCart(); }); });

  // ——— search (header): pieces appear as you type, from names, lines, colours and fabrics in both languages;
  // Enter or "See all results" opens Shopify's own search page. ———
  var searchEl = $('[data-vn-search]');
  if (searchEl) {
    var sIn = $('[data-vn-search-input]', searchEl), sRes = $('[data-vn-search-results]', searchEl), sHints = $('[data-vn-search-hints]', searchEl);
    var fold = function (x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    var both = function (l) { return l ? [l.it, l.en].join(' ') : ''; };
    var hayOf = function (p) { return fold([both(p.title), both(p.seoName), p.line, p.family, both(p.colour), both(p.material), p.shopTitle, p.handle.replace(/-/g, ' ')].join(' ')); };
    var runSearch = function () {
      var raw = sIn.value.trim(), words = fold(raw).split(/\s+/).filter(Boolean);
      sHints.hidden = words.length > 0;
      sRes.hidden = !words.length;
      if (!words.length) { sRes.innerHTML = ''; return; }
      var found = PRODUCTS.filter(function (p) { var h = hayOf(p); return words.every(function (w) { return h.indexOf(w) > -1; }); })
        .sort(function (a, b) { return (b.available ? 1 : 0) - (a.available ? 1 : 0); });
      var all = (VN.searchUrl || root + 'search') + '?type=product&q=' + encodeURIComponent(raw);
      var cap = 'text-[0.6875rem] font-medium uppercase tracking-[0.1em]';
      sRes.innerHTML = found.length
        ? '<p class="' + cap + ' text-stone">' + found.length + ' ' + (found.length === 1 ? t('pezzo', 'piece') : t('pezzi', 'pieces')) + '</p>' +
          '<div class="mt-5 grid grid-cols-2 gap-x-1 gap-y-6 md:grid-cols-4 xl:grid-cols-6">' + found.slice(0, 12).map(function (p) { return card(p); }).join('') + '</div>' +
          '<p class="mt-8"><a class="link-underline ' + cap + '" href="' + esc(all) + '">' + t('Vedi tutti i risultati', 'See all results') + '</a></p>'
        : '<p class="text-[0.9375rem]">' + t('Nessun pezzo per “', 'No piece for “') + esc(raw) + '”. <a class="underline underline-offset-4" href="' + esc(findUrl('')) + '">' + t('Lo cerchiamo noi per te', 'Let us find it for you') + '</a></p>';
      renderWishes(sRes);
      checkImages(sRes);
    };
    sIn.addEventListener('input', runSearch);
    $$('[data-vn-search-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (openLayer && openLayer !== searchEl) close(openLayer);
        open(searchEl);
        runSearch();
      });
    });
  }

  // Saved count and bag count in the header and menu.
  function renderCounts() {
    var saved = state.wish.length;
    $$('[data-vn-saved-count]').forEach(function (el) { el.textContent = saved; el.hidden = saved === 0; });
    $$('[data-vn-saved-paren]').forEach(function (el) { el.textContent = saved > 0 ? ' (' + saved + ')' : ''; });
    $$('[data-vn-saved-link]').forEach(function (el) { el.setAttribute('aria-label', t('Preferiti, ' + saved, 'Saved pieces, ' + saved)); });
    var count = cart.handles.length;
    $$('[data-vn-bag-count]').forEach(function (el) { el.textContent = count; el.hidden = count === 0; });
    $$('[data-vn-cart-open]').forEach(function (el) { el.setAttribute('aria-label', t('Apri la borsa, ' + count + ' pezzi', 'Open bag, ' + count + ' items')); });
  }
  onState(renderCounts);
  onCart(renderCounts);

  // ——— language: IT | EN, through Shopify's own language URLs ———
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-vn-lang]');
    if (!b) return;
    var l = b.getAttribute('data-vn-lang');
    if (l === lang) return;
    try { document.cookie = 'vn_lang=' + l + '; path=/; max-age=31536000; samesite=lax'; } catch (err) { /* ignore */ }
    var form = $('#vn-localization');
    if (form) {
      $('input[name="locale_code"]', form).value = l;
      var rt = $('input[name="return_to"]', form);
      if (rt) rt.value = window.location.pathname.replace(/^\/en(\/|$)/, '/') + window.location.search + window.location.hash;
      form.submit();
    }
  });

  // ——— a short message at the bottom of the screen ———
  var noticeTimer;
  var noticeAction = null;
  function notice(text, action, ms) {
    var el = $('[data-vn-notice]');
    if (!el) return;
    $('[data-text]', el).textContent = text;
    var a = $('[data-action]', el);
    noticeAction = action ? action.run : null;
    if (a) { a.hidden = !action; a.textContent = action ? action.label : ''; }
    el.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(function () { el.hidden = true; }, ms || 9000);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-vn-notice] [data-action]');
    if (!a) return;
    a.closest('[data-vn-notice]').hidden = true;
    if (noticeAction) noticeAction();
  });

  // ——— cookie banner ———
  // When Shopify's cookie banner is on (Settings → Customer privacy → Cookie banner) it asks for
  // consent and "Cookie Settings" opens its preferences; the theme's own notice is only the fallback
  // for when it is off. Shopify's script loads after ours, so wait for the page to finish first.
  function shopifyBanner() {
    var pb = window.privacyBanner;
    return pb && typeof pb.showPreferences === 'function' ? pb : null;
  }
  function ownCookieNotice(force) {
    var b = $('[data-vn-cookies]');
    if (!b) return;
    try {
      if (force) window.localStorage.removeItem('vn.cookies.ok');
      else if (window.localStorage.getItem('vn.cookies.ok')) return;
    } catch (e) { if (!force) return; }
    b.hidden = false;
  }
  function openCookieSettings() {
    var tries = 0;
    (function attempt() {
      var pb = shopifyBanner();
      if (pb) {
        try {
          var p = pb.showPreferences();
          if (p && typeof p.catch === 'function') p.catch(function () { ownCookieNotice(true); });
        } catch (e) { ownCookieNotice(true); }
        return;
      }
      if (++tries < 20) setTimeout(attempt, 100); else ownCookieNotice(true);
    })();
  }
  (function () {
    var check = function () { setTimeout(function () { if (!shopifyBanner() && !document.getElementById('shopify-pc__banner')) ownCookieNotice(false); }, 1500); };
    if (document.readyState === 'complete') check(); else window.addEventListener('load', check);
  })();

  // ——— a floating button steps aside at the footer (the WhatsApp one was removed on 23 Dec) ———
  var wa = $('[data-vn-wa-float]'), footer = $('[data-vn-footer]');
  if (wa && footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      var at = entries[0] && entries[0].isIntersecting;
      wa.classList.toggle('pointer-events-none', at);
      wa.classList.toggle('opacity-0', at);
      if (at) { wa.setAttribute('aria-hidden', 'true'); wa.setAttribute('tabindex', '-1'); } else { wa.removeAttribute('aria-hidden'); wa.removeAttribute('tabindex'); }
    }).observe(footer);
  }

  // ——— forms: to the store's own Shopify forms (src/lib/leads.ts) ———
  var isEmail = function (s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s).trim()); };
  var KIND_LABEL = {
    'gold-circle': "Cerchio d'Oro (iscrizione)", 'similar-piece': 'Richiesta di un pezzo simile',
    'piece-question': 'Domanda su un pezzo', appointment: 'Appuntamento privato', contact: 'Messaggio dal sito'
  };
  function leadText(l) {
    var rows = ['Tipo: ' + KIND_LABEL[l.kind], l.name && 'Nome: ' + l.name, 'Email: ' + l.email, l.phone && 'Telefono: ' + l.phone, l.handle && 'Pezzo: ' + l.handle, l.news && 'Novità e nuovi pezzi via email: sì']
      .concat(Object.keys(l.fields || {}).map(function (k) { return k + ': ' + l.fields[k]; }))
      .concat([l.message && '\n' + l.message, '\nLingua: ' + (l.lang === 'it' ? 'italiano' : 'inglese'), l.page && 'Pagina: ' + l.page]);
    return rows.filter(Boolean).join('\n');
  }
  function deliverLead(l) {
    l.page = l.page || window.location.href;
    var body = new URLSearchParams();
    body.set('utf8', '✓');
    if (l.kind === 'gold-circle') {
      body.set('form_type', 'customer');
      body.set('contact[email]', l.email);
      // Only the Golden Circle page tags the customer cerchio-d-oro; every other sign-up is the newsletter (Moses, 16 Dec 2026).
      body.set('contact[tags]', (l.fields && l.fields.Fonte) === 'gold-circle-page' ? 'newsletter, cerchio-d-oro, sito-villa-niccolai' : 'newsletter, sito-villa-niccolai');
      if (l.name) body.set('contact[first_name]', l.first || l.name);
      if (l.last) body.set('contact[last_name]', l.last);
    } else {
      body.set('form_type', 'contact');
      body.set('contact[email]', l.email);
      body.set('contact[name]', l.name || '');
      if (l.phone) body.set('contact[phone]', l.phone);
      body.set('contact[body]', leadText(l));
    }
    toKlaviyo(l);
    return fetch(root + 'contact', { method: 'POST', body: body, credentials: 'same-origin', keepalive: true }).catch(function () { /* ignore */ });
  }
  // (until 2 Jan 2027 a sign-up was remembered to hide the pop-up; it now shows to everyone, so nothing is stored)
  var markSubscribed = function () { try { window.localStorage.removeItem('vn.subscribed'); } catch (e) { /* ignore */ } };

  // ——— Klaviyo (Theme settings → Klaviyo). With the public key set, every form also reaches Klaviyo:
  // Sign-ups on the Golden Circle page join the Golden Circle list; every other sign-up (footer, pop-up, homepage, the
  // "add me" box on requests) joins the Newsletter list. A request (message, appointment, similar piece, question,
  // withdrawal) is saved as an activity on the person's Klaviyo profile, and joins a list only when they tick
  // "send me news" or "add me" (marketing needs its own, optional consent). Withdrawals reach the Withdrawal Form list
  // through the Klaviyo flow "Withdrawal Form list" (trigger: Withdrawal Requested), which adds them without marking
  // them subscribed. The store's email keeps every request too. ———
  var KV = VN.klaviyo || {};
  var KV_LISTS = KV.lists || {};
  var KV_METRIC = { contact: 'Contact Form Sent', appointment: 'Appointment Requested', 'similar-piece': 'Similar Piece Requested', 'piece-question': 'Piece Question Sent', withdrawal: 'Withdrawal Requested' };
  var KV_SOURCE = {
    popup: 'Pop-up', footer: 'Footer', home: 'Homepage', 'gold-circle-page': 'Golden Circle page',
    contact: 'Contact', appointment: 'Appointment', 'similar-piece': 'Similar piece request', 'piece-question': 'Question about a piece',
    withdrawal: 'Withdrawal form'
  };
  var KV_FIELD = { Tipo: 'Type', Giorno: 'Day', Ora: 'Time', Fonte: 'Source', Pezzo: 'Piece' };
  // Klaviyo takes phone numbers in E.164 only (+39…); anything else stays in the activity's details.
  function kvPhone(p) {
    var s = String(p || '').trim(), m = s.match(/^\+(\d{1,4})\s+(.+)$/), out = '';
    if (m) {
      var nat = m[2].replace(/\D/g, '');
      out = '+' + m[1] + (m[1] === '39' ? nat : nat.replace(/^0+/, ''));
    } else if (s.charAt(0) === '+') out = '+' + s.slice(1).replace(/\D/g, '');
    else if (/^00/.test(s.replace(/[^\d]/g, ''))) out = '+' + s.replace(/\D/g, '').slice(2);
    return /^\+[1-9]\d{7,14}$/.test(out) ? out : '';
  }
  function kvProfile(l) {
    var first = l.first, last = l.last;
    if (!first && l.name) { var parts = String(l.name).trim().split(/\s+/); first = parts.shift(); last = parts.join(' '); }
    var a = { email: String(l.email).trim() };
    if (first) a.first_name = first;
    if (last) a.last_name = last;
    a.properties = { 'Site language': l.lang === 'it' ? 'Italiano' : 'English' };
    if (l.birthday) a.properties.Birthday = l.birthday;
    return a;
  }
  function kvPost(path, data, retry) {
    return fetch('https://a.klaviyo.com/client/' + path + '?company_id=' + encodeURIComponent(KV.key), {
      method: 'POST', mode: 'cors', credentials: 'omit',
      headers: { 'content-type': 'application/vnd.api+json', accept: 'application/vnd.api+json', revision: '2026-07-15' },
      body: JSON.stringify({ data: data })
    }).then(function (r) { if (!r.ok && retry) return retry(); }).catch(function () { /* the store's email still has it */ });
  }
  function kvSubscribe(l, list, source) {
    if (!list) return Promise.resolve();
    var a = kvProfile(l);
    a.subscriptions = { email: { marketing: { consent: 'SUBSCRIBED' } } };
    return kvPost('subscriptions', {
      type: 'subscription',
      attributes: { custom_source: 'Website · ' + source, profile: { data: { type: 'profile', attributes: a } } },
      relationships: { list: { data: { type: 'list', id: list } } }
    });
  }
  // The birthday from the pop-up rides on the subscription and, to be sure it lands, on Klaviyo's client
  // "create or update profile" too. Birthday is a date (YYYY-MM-DD, year 2000 stands in), for a birthday flow
  // (Klaviyo: Flows → trigger "Date property" → Birthday, every year).
  function kvProfileUpdate(l) {
    if (!l.birthday) return Promise.resolve();
    return kvPost('profiles', { type: 'profile', attributes: kvProfile(l) });
  }
  function kvEvent(l) {
    var props = {};
    Object.keys(l.fields || {}).forEach(function (k) {
      props[KV_FIELD[k] || k] = String(l.fields[k]).replace('Appuntamento virtuale nello showroom', 'Virtual showroom appointment').replace('(ora italiana)', '(Italian time)');
    });
    if (l.message) props.Message = l.message;
    if (l.phone) props.Phone = l.phone;
    var piece = l.handle && byHandle(l.handle);
    if (l.handle) props.Piece = piece ? tr(piece.title) : l.handle;
    if (piece) props.PieceURL = location.origin + productUrl(piece.handle);
    props.Page = l.page || location.href;
    var a = kvProfile(l), ph = kvPhone(l.phone);
    if (ph) a.phone_number = ph;
    var ev = function () {
      return { type: 'event', attributes: { properties: props, metric: { data: { type: 'metric', attributes: { name: KV_METRIC[l.kind] } } }, profile: { data: { type: 'profile', attributes: a } } } };
    };
    // A number Klaviyo refuses would lose the whole activity: send it again without the number.
    return kvPost('events', ev(), ph ? function () { delete a.phone_number; return kvPost('events', ev()); } : null);
  }
  function kvIdentify(l) {
    try {
      var k = window.klaviyo, a = kvProfile(l), p = { email: a.email };
      if (a.first_name) p.first_name = a.first_name;
      if (a.last_name) p.last_name = a.last_name;
      if (k && typeof k.identify === 'function') k.identify(p);
      else if (k && typeof k.push === 'function') k.push(['identify', p]);
    } catch (e) { /* ignore */ }
  }
  function toKlaviyo(l) {
    if (!KV.key || !isEmail(l.email)) return Promise.resolve();
    kvIdentify(l);
    var from = (l.fields && l.fields.Fonte) || l.kind;
    // Moses, 16 Dec 2026: "the golden circle is only from the golden circle page, for the pop up and footer, the clients
    // should go to newsletter list". The Golden Circle list is used only if the Newsletter list ID is left empty.
    if (l.kind === 'gold-circle') return Promise.all([kvSubscribe(l, from === 'gold-circle-page' ? KV_LISTS.gold : (KV_LISTS.newsletter || KV_LISTS.gold), KV_SOURCE[from] || from), kvProfileUpdate(l)]);
    if (!KV_METRIC[l.kind]) return Promise.resolve();
    var jobs = [kvEvent(l)];
    if (l.news) jobs.push(kvSubscribe(l, (l.kind === 'contact' ? KV_LISTS.contact : l.kind === 'appointment' ? KV_LISTS.appointments : '') || KV_LISTS.newsletter || KV_LISTS.gold, KV_SOURCE[l.kind]));
    return Promise.all(jobs);
  }
  // Moses, 19 Dec 2026 ("yes do that"): each heart tap sends the activity "Saved to Wishlist" to Klaviyo, the trigger of
  // the Wishlist flow. Only for people Klaviyo can already name: a signed-in customer (sent with their email), or a
  // browser Klaviyo's own script recognises (someone who signed up here or came from one of our emails). Anonymous
  // visitors send nothing. Properties follow Viewed Product (ProductName, ImageURL, URL, Price) so the same email tags work.
  function kvWishlist(h) {
    try {
      var p = byHandle(h);
      if (!KV.key || !p) return;
      var img = String(p.images[0] || '');
      if (img.indexOf('//') === 0) img = 'https:' + img;
      var colour = tr(p.colour || {}) || '';
      var props = {
        ProductName: tr(p.title), 'Product Name': tr(p.title), ProductID: p.handle, VariantID: p.variantId || '',
        ImageURL: img, URL: location.origin + productUrl(p.handle), Price: Number(p.price) || 0,
        Colour: colour, Line: p.line || '', $value: Number(p.price) || 0
      };
      var name = 'Saved to Wishlist';
      if (isEmail(VN.customerEmail)) {
        kvPost('events', { type: 'event', attributes: { properties: props, metric: { data: { type: 'metric', attributes: { name: name } } }, profile: { data: { type: 'profile', attributes: { email: VN.customerEmail } } } } });
        return;
      }
      var k = window.klaviyo;
      if (!k) return;
      var send = function () { if (typeof k.track === 'function') k.track(name, props); else if (typeof k.push === 'function') k.push(['track', name, props]); };
      if (typeof k.isIdentified === 'function') Promise.resolve(k.isIdentified()).then(function (yes) { if (yes) send(); }).catch(function () {});
    } catch (e) { /* never block the heart */ }
  }
  // The Contact, Find your piece and withdrawal forms post Shopify's own form and come back with contact_posted=true:
  // keep the request for that moment, then send it to Klaviyo.
  var KV_FORMS = { 'vn-contact-form': 'contact', 'vn-styling-form': 'appointment', 'vn-withdrawal-form': 'withdrawal' };
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!KV.key || !f || !f.id || !KV_FORMS[f.id]) return;
    var v = function (n) { var el = f.elements['contact[' + n + ']']; return el ? String(el.value || '').trim() : ''; };
    var news = f.elements['contact[News]'];
    var lead = { kind: KV_FORMS[f.id], first: v('First name'), last: v('Surname'), email: v('email'), lang: lang, page: location.href.split('?')[0].split('#')[0], news: !!(news && news.checked) };
    if (lead.kind === 'contact') lead.message = v('body');
    else if (lead.kind === 'withdrawal') {
      // The withdrawal itself: no consent to marketing is asked or recorded.
      lead.name = v('Name');
      lead.news = false;
      lead.fields = { 'Order number': v('Order number'), Pieces: v('Pieces'), Address: v('Address') };
      if (v('Date ordered')) lead.fields['Date ordered'] = v('Date ordered');
      if (v('Date received')) lead.fields['Date received'] = v('Date received');
      lead.message = v('body');
    } else {
      lead.phone = (v('Country code').split(' ')[0] + ' ' + v('Phone')).trim();
      lead.fields = { Type: 'Virtual showroom appointment', Day: v('Date'), Time: v('Time') + ' (Italian time)' };
    }
    try { window.sessionStorage.setItem('vn.kv.pending', JSON.stringify({ at: Date.now(), lead: lead })); } catch (err) { /* ignore */ }
  });
  (function () {
    var raw = null;
    try { raw = window.sessionStorage.getItem('vn.kv.pending'); } catch (e) { return; }
    if (!raw) return;
    var item = null;
    try { item = JSON.parse(raw); } catch (e) { /* ignore */ }
    var fresh = item && item.lead && Date.now() - item.at < 30 * 60 * 1000;
    if (!fresh) { try { window.sessionStorage.removeItem('vn.kv.pending'); } catch (e) { /* ignore */ } return; }
    if (!/[?&]contact_posted=true/.test(location.search)) return;
    try { window.sessionStorage.removeItem('vn.kv.pending'); } catch (e) { /* ignore */ }
    toKlaviyo(item.lead);
  })();

  // Sign-up forms: Golden Circle page, footer and pop-up (snippets/vn-signup-form.liquid).
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-vn-signup-form]');
    if (!form) return;
    e.preventDefault();
    var box = form.closest('[data-vn-signup]');
    var err = $('[data-err]', box);
    var email = form.email.value, name = form.name ? form.name.value.trim() : '', last = form.last ? form.last.value.trim() : '';
    var fail = function (m) { err.textContent = m; err.hidden = false; };
    if (form.hasAttribute('data-need-name') && !name) return fail(t('Come ti chiami?', 'What is your first name?'));
    if (form.last && !last) return fail(t('Manca il cognome.', 'Please add your last name.'));
    if (!isEmail(email)) return fail(t('Inserisci un indirizzo email valido.', 'Please enter a valid email.'));
    // Birthday (pop-up): day and month, both or neither; 29 February is allowed.
    var bd = form.bday_d ? Number(form.bday_d.value) : 0, bm = form.bday_m ? Number(form.bday_m.value) : 0, birthday;
    if (bd || bm) {
      if (!bd || !bm) return fail(t('Scegli giorno e mese del tuo compleanno.', 'Please choose both the day and the month of your birthday.'));
      if (bd > [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][bm - 1]) return fail(t('Questo giorno non esiste in quel mese.', 'That day does not exist in that month.'));
      birthday = '2000-' + (bm < 10 ? '0' : '') + bm + '-' + (bd < 10 ? '0' : '') + bd;
    }
    if (!form.consent.checked) return fail(t('Serve il tuo consenso per scriverti.', 'We need your consent to write to you.'));
    err.hidden = true;
    var lbl = $('[data-label]', form);
    lbl.textContent = '…';
    $('button[type="submit"]', form).disabled = true;
    deliverLead({ kind: 'gold-circle', email: email, name: name || undefined, first: last ? name : undefined, last: last || undefined, lang: lang, birthday: birthday, fields: { Fonte: box.getAttribute('data-source') } }).then(function () {
      markSubscribed();
      form.hidden = true;
      err.hidden = true;
      $('[data-done]', box).hidden = false;
    });
  });

  // One form for every request on the site (src/components/site/LeadForm.tsx).
  var uid = 0;
  function leadForm(mount, o) {
    var id = 'lf' + (++uid);
    var dark = !!o.dark;
    var field = dark ? 'field border-ivory/20 bg-transparent text-ivory placeholder:text-ivory/40' : 'field';
    var labelCls = 'eyebrow mb-1.5 block text-[0.625rem] ' + (dark ? 'text-ivory/65' : 'text-stone');
    var extras = o.extras || [];
    var h = '<form novalidate class="grid gap-3 sm:grid-cols-2">' +
      '<div><label for="' + id + '-name" class="' + labelCls + '">' + t('Nome e cognome', 'Full name') + ' *</label><input id="' + id + '-name" name="name" class="' + field + '" autocomplete="name"></div>' +
      '<div><label for="' + id + '-email" class="' + labelCls + '">Email *</label><input id="' + id + '-email" name="email" class="' + field + '" type="email" inputmode="email" autocomplete="email"></div>';
    if (o.askPhone !== false) h += '<div class="sm:col-span-2"><label for="' + id + '-phone" class="' + labelCls + '">' + t('Telefono o WhatsApp (facoltativo)', 'Phone or WhatsApp (optional)') + '</label><input id="' + id + '-phone" name="phone" class="' + field + '" type="tel" inputmode="tel" autocomplete="tel"></div>';
    extras.forEach(function (x) {
      h += '<div class="' + (x.half ? '' : 'sm:col-span-2') + '"><label for="' + id + '-' + x.key + '" class="' + labelCls + '">' + esc(x.label) + (x.required ? ' *' : '') + '</label>';
      var val = (o.defaults || {})[x.key] || '';
      if (x.type === 'select') {
        h += '<select id="' + id + '-' + x.key + '" name="x_' + x.key + '" class="' + field + '"><option value="">' + esc(x.placeholder || t('Scegli…', 'Choose…')) + '</option>' +
          x.options.map(function (op) { return '<option' + (op === val ? ' selected' : '') + ' value="' + esc(op) + '">' + esc(op) + '</option>'; }).join('') + '</select>';
      } else {
        h += '<input id="' + id + '-' + x.key + '" name="x_' + x.key + '" class="' + field + '" type="' + (x.type || 'text') + '"' + (x.min ? ' min="' + x.min + '"' : '') + (x.placeholder ? ' placeholder="' + esc(x.placeholder) + '"' : '') + ' value="' + esc(val) + '">';
      }
      h += '</div>';
    });
    h += '<div class="sm:col-span-2"><label for="' + id + '-msg" class="' + labelCls + '">' + esc(o.messageLabel || t('Messaggio', 'Message')) + (o.messageRequired ? ' *' : '') + '</label>' +
      '<textarea id="' + id + '-msg" name="message" class="' + field + ' min-h-28"' + (o.messagePlaceholder ? ' placeholder="' + esc(o.messagePlaceholder) + '"' : '') + '>' + esc((o.defaults || {}).message || '') + '</textarea></div>';
    if (o.kind !== 'gold-circle') h += '<label class="flex items-start gap-2 text-xs sm:col-span-2 ' + (dark ? 'text-ivory/65' : 'text-stone') + '"><input type="checkbox" name="join" class="mt-0.5 accent-ink">' + t('Iscrivimi anche alla newsletter.', 'Also sign me up for the newsletter.') + '</label>';
    h += '<p class="text-sm sm:col-span-2 ' + (dark ? 'text-red-300' : 'text-destructive') + '" role="alert" data-err hidden></p>' +
      '<div class="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center"><button type="submit" class="btn-solid">' + esc(o.submitLabel) + '</button>' +
      '<p class="text-[0.6875rem] leading-snug ' + (dark ? 'text-ivory/60' : 'text-stone') + '">' + (o.footnote || t(
        'Rispondiamo personalmente. Inviando accetti l\'<a class="underline" href="' + esc(VN.privacy) + '" target="_blank" rel="noopener noreferrer">informativa privacy</a>.',
        'We answer personally. By sending, you accept the <a class="underline" href="' + esc(VN.privacy) + '" target="_blank" rel="noopener noreferrer">privacy policy</a>.')) + '</p></div></form>';
    mount.innerHTML = h;
    var form = $('form', mount);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('[data-err]', form);
      var fail = function (m) { err.textContent = m; err.hidden = false; };
      var name = form.name.value.trim(), email = form.email.value, phone = form.phone ? form.phone.value : '', message = form.message.value;
      if (!name) return fail(t('Come ti chiami?', 'What is your name?'));
      if (!isEmail(email)) return fail(t('Inserisci un indirizzo email valido.', 'Please enter a valid email.'));
      var values = {};
      extras.forEach(function (x) { values[x.key] = form['x_' + x.key].value; });
      var missing = extras.filter(function (x) { return x.required && !(values[x.key] || '').trim(); })[0];
      if (missing) return fail(t('Manca: ' + missing.label, 'Missing: ' + missing.label));
      if (o.messageRequired && !message.trim()) return fail(t('Scrivici qualche parola.', 'Tell us a few words.'));
      err.hidden = true;
      var btn = $('button[type="submit"]', form);
      btn.disabled = true;
      btn.textContent = t('Invio…', 'Sending…');
      var fields = Object.assign({}, o.context || {});
      var shopper = (getAttribution() || {}).code;
      if (shopper) fields['Personal shopper'] = shopper;
      extras.forEach(function (x) { if (values[x.key]) fields[x.label] = values[x.key]; });
      var lead = { kind: o.kind, email: email, name: name, phone: phone || undefined, message: message || undefined, handle: o.handle, fields: fields, lang: lang };
      var join = form.join && form.join.checked;
      deliverLead(lead).then(function () {
        if (!join) return;
        markSubscribed();
        return deliverLead({ kind: 'gold-circle', email: email, name: name, lang: lang, fields: { Fonte: o.kind } });
      }).then(function () {
        var text = leadText(lead);
        mount.innerHTML = '<div class="border p-6 md:p-8 ' + (dark ? 'border-ivory/25' : 'border-ink bg-ivory') + '" role="status">' +
          '<p class="flex items-center gap-2.5 font-display text-2xl">' + icon('check', 'h-5 w-5', 1.5) + ' ' + esc(o.successTitle) + '</p>' +
          '<p class="mt-2 text-sm ' + (dark ? 'text-ivory/75' : 'text-stone') + '">' + esc(o.successBody) + '</p>' +
          '<p class="mt-5 text-xs ' + (dark ? 'text-ivory/65' : 'text-stone') + '">' + t('Preferisci una risposta immediata? Mandaci la richiesta anche qui:', 'Want an answer sooner? Send it here too:') + '</p>' +
          '<div class="mt-2 flex flex-wrap gap-2"><a class="btn-line !px-4 !py-2.5 ' + (dark ? 'text-ivory' : '') + '" href="' + esc(mailtoLink(KIND_LABEL[lead.kind] + ' · ' + (lead.name || lead.email), text)) + '">' + icon('mail', 'h-3.5 w-3.5') + ' Email</a></div></div>';
      });
    });
  }
  // "Have one made for you" (SimilarPieceForm.tsx).
  function similarPieceForm(mount, product, wish) {
    var context = wish && Object.keys(wish).length ? wish : undefined;
    leadForm(mount, {
      kind: 'similar-piece', handle: product && product.handle, context: context,
      extras: (product ? [{ key: 'loved', label: t('Cosa ti è piaciuto di più?', 'What did you love most?'), type: 'select', half: true,
        options: [t('Il tessuto', 'The fabric'), t('I colori', 'The colours'), t('La forma', 'The shape'), t('Tutto: vorrei qualcosa di molto simile', 'Everything: something very close')] }] : [])
        .concat([{ key: 'when', label: t('Per quando?', 'By when?'), type: 'select', half: true,
          options: [t('Nessuna fretta', 'No rush'), t('Entro un mese', 'Within a month'), t("Per un'occasione precisa", 'For a specific occasion')] }]),
      defaults: product ? { message: t('Mi piaceva molto "' + tr(product.title) + '". Vorrei qualcosa di simile.', 'I loved "' + tr(product.title) + '". I would like something similar.') } : undefined,
      messageLabel: t('Raccontaci cosa cerchi', 'Tell us what you are looking for'),
      messagePlaceholder: t("Forma, colori, stoffe, un'occasione…", 'Shape, colours, fabrics, an occasion…'),
      submitLabel: t("Chiedi all'atelier", 'Ask the atelier'),
      successTitle: t('Richiesta ricevuta', 'Request received'),
      successBody: t("L'atelier ti scriverà personalmente con le stoffe disponibili, le foto, il prezzo e i tempi. Chiedere non ti impegna.", 'The atelier will write to you personally with the fabrics available, photos, a price and timing. Asking commits you to nothing.')
    });
  }

  // ——— pieces: tag, save button, card (StockTag, WishButton, ProductCard) ———
  function stockTag(available, cls, tone) {
    var base = 'inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-[0.3rem] text-[0.5625rem] font-medium uppercase leading-none tracking-[0.12em] sm:text-[0.625rem]';
    if (available) {
      return '<span class="' + base + ' ' + (tone === 'dark' ? 'bg-ink/80 text-ivory' : 'bg-ivory text-ink') + ' ' + (cls || '') + '"><span class="h-[5px] w-[5px] rounded-full ' + (tone === 'dark' ? 'bg-ivory' : 'bg-ink') + '" aria-hidden="true"></span>' + t('Disponibile', 'In stock') + '</span>';
    }
    return '<span class="' + base + ' ' + (tone === 'dark' ? 'bg-ivory text-ink' : 'bg-ink text-ivory') + ' ' + (cls || '') + '">' + t('Venduta', 'Sold') + '</span>';
  }
  // Moses, 22 Dec: "for the bags sold out, put a small Sold Out on the top where there is the heart" (shop grid and
  // search cards, phone and computer): the words sit just left of the heart, on the same line.
  function soldTop() {
    return '<span class="pointer-events-none mr-0.5 bg-ivory/85 px-1.5 py-[0.3rem] text-[0.5625rem] font-medium uppercase leading-none tracking-[0.12em] text-ink sm:text-[0.625rem]" data-sold-top>' + t('Esaurito', 'Sold Out') + '</span>';
  }
  function heartCorner(p, cls) {
    return '<div class="absolute flex items-center ' + cls + '" data-heart-corner>' + (p.available ? '' : soldTop()) +
      wishButton(p.handle, 'p-1.5 text-ink transition-opacity hover:opacity-60') + '</div>';
  }
  function wishButton(h, cls, label) {
    return '<button type="button" data-vn-wish="' + esc(h) + '"' + (label ? ' data-with-label' : '') + ' class="inline-flex items-center gap-2 ' + (cls || '') + '">' +
      icon('heart', 'h-[1.05rem] w-[1.05rem] transition', 1.25) + (label ? '<span class="eyebrow" data-wish-label></span>' : '') + '</button>';
  }
  function renderWishes(scope) {
    $$('[data-vn-wish]', scope).forEach(function (b) {
      var on = state.wish.indexOf(b.getAttribute('data-vn-wish')) > -1;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? t('Rimuovi dai preferiti', 'Remove from saved') : t('Salva nei preferiti', 'Save this piece'));
      var svg = $('svg', b);
      if (svg) svg.classList.toggle('fill-current', on);
      var l = $('[data-wish-label]', b);
      if (l) l.textContent = on ? t('Salvato', 'Saved') : t('Salva', 'Save');
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-vn-wish]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    var h = b.getAttribute('data-vn-wish'), was = state.wish.indexOf(h) > -1;
    toggleWish(h);
    if (!was) kvWishlist(h);
    if (!was && !b.closest('[data-vn-wishlist]')) notice(t('Salvato nei preferiti.', 'Saved to your pieces.'), { label: t('Vedi', 'View'), run: openWishlist }, 5000);
  }, true);
  onState(function () { renderWishes(); });

  // ——— saved pieces: the side panel opened by the header heart (snippets/vn-overlays.liquid) ———
  // Moses, 15 Dec 2026: "make the wishlist fully functional". Each piece: photo, name, colour, price, Add to bag
  // (then the bag opens), Remove; a sold piece offers something similar. Works on every page, no Shopify page needed.
  function renderWishlist() {
    var el = $('[data-vn-wishlist]');
    if (!el) return;
    var list = state.wish.map(byHandle).filter(Boolean);
    var has = list.length > 0;
    $('[data-vn-wl-count]', el).textContent = has ? ' (' + list.length + ')' : '';
    $('[data-vn-wl-empty]', el).hidden = has;
    $('[data-vn-wl-lines]', el).hidden = !has;
    $('[data-vn-wl-foot]', el).hidden = !has;
    $('[data-vn-wl-lines]', el).innerHTML = list.map(function (p) {
      var url = esc(productUrl(p.handle)), inBag = cart.handles.indexOf(p.handle) > -1;
      var bag = !p.available ? '' : inBag
        ? '<button type="button" class="btn-line !min-h-0 !px-4 !py-2.5" data-wl-bag>' + t('Nella borsa', 'In your bag') + '</button>'
        : '<button type="button" class="btn-solid !min-h-0 !px-4 !py-2.5" data-wl-add="' + esc(p.handle) + '">' + t('Aggiungi alla borsa', 'Add to bag') + '</button>';
      return '<li class="flex gap-4 py-5"><a href="' + url + '" class="shrink-0">' + imgTag(p.images[0], tr(p.title), 'h-32 w-24 bg-tile', 240) + '</a>' +
        '<div class="flex min-w-0 flex-1 flex-col"><a href="' + url + '" class="text-[0.8125rem] leading-snug underline-offset-4 hover:underline">' + esc(tr(p.title)) + '</a>' +
        '<p class="mt-1 text-xs text-stone">' + esc(tr(p.colour) || p.line) + '</p>' +
        '<p class="mt-2 text-[0.8125rem] ' + (p.available ? '' : 'text-stone') + '">' + eur(p.price) + '</p>' + (p.available ? '' : soldNote(p)) +
        '<div class="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-3">' + bag +
        '<button type="button" class="text-[0.6875rem] uppercase tracking-[0.12em] text-stone underline-offset-4 transition-colors hover:text-ink hover:underline" data-wl-remove="' + esc(p.handle) + '">' + t('Rimuovi', 'Remove') + '</button></div></div></li>';
    }).join('');
    checkImages(el);
  }
  function openWishlist() {
    var el = $('[data-vn-wishlist]');
    if (!el) { location.href = root + 'pages/saved'; return; }
    if (openLayer && openLayer !== el) close(openLayer);
    renderWishlist();
    open(el);
  }
  onState(renderWishlist);
  onCart(renderWishlist);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-vn-saved-link]');
    if (a && !(e.metaKey || e.ctrlKey || e.shiftKey) && $('[data-vn-wishlist]')) { e.preventDefault(); openWishlist(); return; }
    var wl = e.target.closest && e.target.closest('[data-vn-wishlist]');
    if (!wl) return;
    var add = e.target.closest('[data-wl-add]'), rm = e.target.closest('[data-wl-remove]'), inBag = e.target.closest('[data-wl-bag]');
    if (rm) { toggleWish(rm.getAttribute('data-wl-remove')); return; }
    if (inBag) { close(wl); openCart(); return; }
    if (add) {
      add.disabled = true;
      add.textContent = t('Un momento…', 'One moment…');
      addToCart(add.getAttribute('data-wl-add')).then(function () { close(wl); openCart(); }, function () { add.disabled = false; renderWishlist(); });
    }
  });
  if (location.hash === '#saved') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } openWishlist(); }

  function card(p, o) {
    o = o || {};
    var parts = tr(p.title).split(' · ');
    var name = parts[0], detail = parts[1];
    var first = p.images[0];
    return '<div class="group relative"><a href="' + esc(productUrl(p.handle)) + '" class="block">' +
      '<div class="relative aspect-[3/4] overflow-hidden bg-tile">' +
      imgTag(first, first ? imageAlt(p, first, 0) : tr(p.title), 'h-full w-full transition duration-700 ease-out ' + (p.available ? '' : 'opacity-80'), 800, { eager: o.priority, sizes: '(min-width: 1024px) 25vw, 50vw' }) +
      (p.images[1] ? imgTag(p.images[1], '', 'absolute inset-0 hidden h-full w-full opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:block', 800, { sizes: '25vw' }) : '') +
      (p.available ? stockTag(true, 'absolute bottom-2 left-2 sm:bottom-3 sm:left-3') : '') + '</div>' +
      '<div class="pb-2 pr-8 pt-3.5"><p class="eyebrow text-[0.625rem] text-stone">' + esc(detail ? name : p.line) + '</p>' +
      '<p class="mt-1.5 text-[0.8125rem] leading-snug">' + esc(detail || name) + '</p>' +
      '<p class="mt-1 text-[0.8125rem] ' + (p.available ? '' : 'text-stone') + '">' + eur(p.price) + '</p>' +
      (o.note ? '<p class="mt-1.5 text-[0.6875rem] text-stone">' + esc(o.note) + '</p>' : '') + '</div></a>' +
      heartCorner(p, 'right-1.5 top-1.5 sm:right-2.5 sm:top-2.5') + '</div>';
  }
  // Shop grid (Prada style): photo on a grey tile, then the name and the price, nothing else.
  // A sold-out piece adds "Find a similar piece": it shows two similar pieces in stock over its photo, and a small
  // link that opens the virtual showroom appointment panel ([data-vn-book], snippets/vn-overlays.liquid).
  function shopCard(p, o) {
    o = o || {};
    var first = p.images[0];
    return '<div class="group relative bg-ivory text-[0.8125rem] leading-snug" data-card="' + esc(p.handle) + '"><a href="' + esc(productUrl(p.handle)) + '" class="block">' +
      '<div class="relative aspect-[4/5] overflow-hidden bg-tile">' +
      imgTag(first, first ? imageAlt(p, first, 0) : tr(p.title), 'h-full w-full ' + (p.available ? '' : 'opacity-80'), 900, { eager: o.priority, sizes: '(min-width: 1024px) 25vw, 50vw' }) +
      (p.images[1] ? imgTag(p.images[1], '', 'absolute inset-0 hidden h-full w-full opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:block', 900, { sizes: '25vw' }) : '') +
      '</div>' +
      '<div class="px-3 pr-10 pt-4 md:px-4 md:pt-5"><p>' + esc(tr(p.title)) + '</p>' +
      '<p class="mt-1 text-stone">' + eur(p.price) + '</p></div></a>' +
      '<div class="px-3 pb-9 md:px-4 md:pb-12">' + (p.available ? '' :
        '<button type="button" class="mt-1 underline underline-offset-4 transition-opacity hover:opacity-60" aria-expanded="false" data-vn-similar="' + esc(p.handle) + '">' + t('Trova un pezzo simile', 'Find a similar piece') + '</button>') + '</div>' +
      (p.available ? '' : '<div class="absolute inset-x-0 top-0 flex aspect-[4/5] flex-col bg-ivory/95 p-3 md:p-4" data-similar-panel hidden></div>') +
      heartCorner(p, 'right-2 top-2 md:right-3 md:top-3') + '</div>';
  }
  function similarPanel(p) {
    var list = similarTo(p, PRODUCTS, 2, true);
    return '<div class="flex items-center justify-between"><p>' + t('Pezzi simili', 'Similar pieces') + '</p>' +
      '<button type="button" class="-mr-1 p-1" aria-label="' + esc(t('Chiudi', 'Close')) + '" data-similar-close>' + icon('x', 'h-4 w-4', 1.25) + '</button></div>' +
      '<div class="mt-3 grid min-h-0 flex-1 grid-cols-2 gap-2">' + list.map(function (x) {
        return '<a href="' + esc(productUrl(x.handle)) + '" class="flex min-h-0 flex-col transition-opacity hover:opacity-80">' +
          '<div class="relative min-h-0 flex-1 overflow-hidden bg-tile">' + imgTag(x.images[0], tr(x.title), 'absolute inset-0 h-full w-full', 500, { sizes: '(min-width: 1024px) 12vw, 25vw' }) + '</div>' +
          '<p class="mt-2 line-clamp-2">' + esc(tr(x.title)) + '</p><p class="text-stone">' + eur(x.price) + '</p></a>';
      }).join('') + '</div>' +
      '<button type="button" class="mt-3 self-start text-left underline underline-offset-4 transition-opacity hover:opacity-60" data-vn-book-open="' + esc(p.handle) + '">' + t('Prenota un appuntamento virtuale nello showroom', 'Book a virtual showroom appointment') + '</button>';
  }
  document.addEventListener('click', function (e) {
    var sim = e.target.closest && e.target.closest('[data-vn-similar]');
    if (sim) {
      var cardEl = sim.closest('[data-card]'), panel = $('[data-similar-panel]', cardEl);
      var p = PRODUCTS.filter(function (x) { return x.handle === sim.getAttribute('data-vn-similar'); })[0];
      if (!panel || !p) return;
      if (!panel.innerHTML) { panel.innerHTML = similarPanel(p); checkImages(panel); }
      panel.hidden = !panel.hidden;
      sim.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
      // the open panel has its own close button where the heart and Sold Out sit
      var hc = $('[data-heart-corner]', cardEl); if (hc) hc.classList.toggle('invisible', !panel.hidden);
      return;
    }
    var shut = e.target.closest && e.target.closest('[data-similar-close]');
    if (shut) {
      var pn = shut.closest('[data-similar-panel]'); pn.hidden = true;
      var hc2 = $('[data-heart-corner]', pn.closest('[data-card]')); if (hc2) hc2.classList.remove('invisible');
      var sb = $('[data-vn-similar]', pn.closest('[data-card]')); if (sb) { sb.setAttribute('aria-expanded', 'false'); sb.focus(); }
      return;
    }
    var bk = e.target.closest && e.target.closest('[data-vn-book-open]');
    if (bk) {
      var drawer = $('[data-vn-book]');
      if (!drawer) return;
      var f = $('[data-vn-book-form]', drawer);
      f.hidden = false; $('[data-done]', drawer).hidden = true; $('[data-book-intro]', drawer).hidden = false; $('[data-err]', drawer).hidden = true;
      f.piece.value = bk.getAttribute('data-vn-book-open') || '';
      var d0 = new Date(), dIn = $('[data-book-date]', drawer);
      if (dIn) dIn.min = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2) + '-' + ('0' + d0.getDate()).slice(-2);
      open(drawer);
    }
  });
  // Product page: Details, Size, Materials, Shipping, One fabric: one side panel, one part at a time.
  document.addEventListener('click', function (e) {
    var w = e.target.closest && e.target.closest('[data-vn-info-open]');
    if (!w) return;
    var panel = $('[data-vn-info]');
    if (!panel) return;
    var key = w.getAttribute('data-vn-info-open'), title = $('[data-info-title]', panel);
    $$('[data-info-part]', panel).forEach(function (part) {
      part.hidden = part.getAttribute('data-info-part') !== key;
      if (!part.hidden && title) title.textContent = part.getAttribute('data-info-name');
    });
    $$('[data-vn-info-open]', panel).forEach(function (b) { b.setAttribute('aria-current', b.getAttribute('data-vn-info-open') === key ? 'true' : 'false'); });
    var sc = $('[data-info-scroll]', panel);
    if (sc) sc.scrollTop = 0;
    if (panel.hidden) open(panel);
  });
  // Footer: Get in touch (side panel) and Cookie settings (shows the cookie notice again).
  document.addEventListener('click', function (e) {
    var co = e.target.closest && e.target.closest('[data-vn-contact-open]');
    if (co) {
      var cd = $('[data-vn-write]');
      if (!cd) return;
      $('[data-vn-contact-form]', cd).hidden = false; $('[data-done]', cd).hidden = true; $('[data-contact-intro]', cd).hidden = false; $('[data-err]', cd).hidden = true;
      open(cd);
      return;
    }
    var cs = e.target.closest && e.target.closest('[data-vn-cookie-settings]');
    if (cs) {
      e.preventDefault();
      var own = $('[data-vn-cookies]'); if (own) own.hidden = true;
      openCookieSettings();
    }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('[data-vn-contact-form]');
    if (!f) return;
    e.preventDefault();
    var cd = f.closest('[data-vn-write]'), err = $('[data-err]', cd);
    var fail = function (m) { err.textContent = m; err.hidden = false; };
    if (!f.first.value.trim()) return fail(t('Inserisci il tuo nome.', 'Please enter your name.'));
    if (!isEmail(f.email.value)) return fail(t('Inserisci un indirizzo email valido.', 'Please enter a valid email.'));
    if (f.message.value.trim().length < 2) return fail(t('Scrivi il tuo messaggio.', 'Please write your message.'));
    if (!f.consent.checked) return fail(t('Serve il tuo consenso per risponderti.', 'We need your consent to reply.'));
    err.hidden = true;
    var btn = $('button[type="submit"]', f); btn.disabled = true;
    deliverLead({ kind: 'contact', name: (f.first.value.trim() + ' ' + f.last.value.trim()).trim(), first: f.first.value.trim(), last: f.last.value.trim(), email: f.email.value.trim(), message: f.message.value.trim(), lang: lang, news: !!(f.news && f.news.checked) })
      .then(function () { btn.disabled = false; f.hidden = true; $('[data-contact-intro]', cd).hidden = true; $('[data-done]', cd).hidden = false; });
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('[data-vn-book-form]');
    if (!f) return;
    e.preventDefault();
    var drawer = f.closest('[data-vn-book]'), err = $('[data-err]', drawer);
    var fail = function (m) { err.textContent = m; err.hidden = false; };
    if (!f.first.value.trim() || !f.last.value.trim()) return fail(t('Inserisci nome e cognome.', 'Please enter your first name and surname.'));
    if (!isEmail(f.email.value)) return fail(t('Inserisci un indirizzo email valido.', 'Please enter a valid email.'));
    if (!/\d{5,}/.test(f.phone.value.replace(/\D/g, ''))) return fail(t('Inserisci il numero di telefono.', 'Please enter your phone number.'));
    if (!f.date.value || !f.time.value) return fail(t('Scegli il giorno e l’ora.', 'Please choose the day and time.'));
    if (!f.consent.checked) return fail(t('Serve il tuo consenso per contattarti.', 'We need your consent to contact you.'));
    err.hidden = true;
    var btn = $('button[type="submit"]', f); btn.disabled = true;
    deliverLead({
      kind: 'appointment', name: f.first.value.trim() + ' ' + f.last.value.trim(), first: f.first.value.trim(), last: f.last.value.trim(), email: f.email.value.trim(), news: !!(f.news && f.news.checked),
      phone: f.code.value.split(' ')[0] + ' ' + f.phone.value.trim(), handle: f.piece.value || undefined, lang: lang,
      fields: { Tipo: 'Appuntamento virtuale nello showroom', Giorno: f.date.value, Ora: f.time.value + ' (ora italiana)' }
    }).then(function () {
      btn.disabled = false;
      f.hidden = true; $('[data-book-intro]', drawer).hidden = true; $('[data-done]', drawer).hidden = false;
    });
  });
  function fillGrid(el, list, opts) {
    opts = opts || {};
    el.innerHTML = list.map(function (p, i) { return (opts.shop ? shopCard : card)(p, { priority: opts.priority && i < 4, note: opts.note ? opts.note(p) : undefined }); }).join('');
    renderWishes(el);
    checkImages(el);
  }

  // ——— the bag drawer and the bag page ———
  function openCart() { renderCart(); open($('[data-vn-cart]')); }
  function soldNote(p, big) {
    return '<p class="mt-2 ' + (big ? 'text-sm' : 'text-xs') + ' text-destructive">' + (big ? t('Questo pezzo ha appena trovato casa. ', 'This piece has just found its home. ') : t('Ha appena trovato casa. ', 'It has just found its home. ')) +
      '<a href="' + esc(findUrl('piece=' + encodeURIComponent(p.handle))) + '" class="underline">' + t('Trova un pezzo simile', 'Find something similar') + '</a></p>';
  }
  function renderCart() {
    var c = cartLines();
    var el = $('[data-vn-cart]');
    if (el) {
      var has = c.lines.length > 0;
      $('[data-vn-cart-count]', el).textContent = has ? ' (' + c.lines.length + ')' : '';
      $('[data-vn-cart-empty]', el).hidden = has;
      $('[data-vn-cart-lines]', el).hidden = !has;
      $('[data-vn-cart-foot]', el).hidden = !has;
      $('[data-vn-cart-lines]', el).innerHTML = c.lines.map(function (p) {
        return '<li class="flex gap-4 py-5"><a href="' + esc(productUrl(p.handle)) + '" class="shrink-0">' + imgTag(p.images[0], tr(p.title), 'h-32 w-24 bg-tile', 240) + '</a>' +
          '<div class="flex min-w-0 flex-1 flex-col"><p class="text-[0.8125rem] leading-snug">' + esc(tr(p.title)) + '</p>' +
          '<p class="mt-1 text-xs text-stone">' + esc(tr(p.colour) || p.line) + '</p>' + (p.available ? '' : soldNote(p)) +
          '<div class="mt-auto flex items-center justify-between pt-2"><button type="button" class="text-xs text-stone underline underline-offset-4 hover:text-ink" data-vn-remove="' + esc(p.handle) + '">' + t('Rimuovi', 'Remove') + '</button>' +
          '<p class="' + (p.available ? 'text-[0.8125rem]' : 'text-[0.8125rem] text-stone') + '">' + eur(p.price) + '</p></div></div></li>';
      }).join('');
      $('[data-vn-cart-subtotal]', el).textContent = eur(c.subtotal);
      $('[data-vn-cart-allsold]', el).hidden = !(c.sold.length > 0 && c.available.length === 0);
      var names = c.lines.map(function (p) { return tr(p.title); }).join(', ');
      $('[data-vn-cart-wa]', el).href = mailtoLink(t('Domanda sulla borsa', 'A question about my bag'), t('Buongiorno, vorrei informazioni su: ' + names, 'Hello, I would like to ask about: ' + names));
      $$('[data-vn-checkout]', el).forEach(function (b) { b.disabled = c.available.length === 0; });
      checkImages(el);
    }
    var page = $('[data-vn-cart-page]');
    if (page) {
      var hasP = c.lines.length > 0;
      $('[data-vn-cart-empty]', page).hidden = hasP;
      $('[data-vn-cart-full]', page).hidden = !hasP;
      $('[data-vn-cart-lines]', page).innerHTML = c.lines.map(function (p) {
        return '<li class="flex gap-5 py-5"><a href="' + esc(productUrl(p.handle)) + '" class="shrink-0">' + imgTag(p.images[0], tr(p.title), 'h-36 w-28', 300) + '</a>' +
          '<div class="flex min-w-0 flex-1 flex-col"><a href="' + esc(productUrl(p.handle)) + '" class="font-display text-xl leading-tight">' + esc(tr(p.title)) + '</a>' +
          '<p class="mt-1 text-xs text-muted-foreground">' + esc(tr(p.material)) + '</p>' + (p.available ? '' : soldNote(p, true)) +
          '<div class="mt-auto flex items-center justify-between pt-3"><button type="button" class="text-xs text-muted-foreground underline-offset-4 hover:underline" data-vn-remove="' + esc(p.handle) + '">' + t('Rimuovi', 'Remove') + '</button>' +
          '<p class="' + (p.available ? '' : 'text-muted-foreground') + '">' + eur(p.price) + '</p></div></div></li>';
      }).join('');
      $('[data-vn-cart-subtotal]', page).textContent = eur(c.subtotal);
      var n2 = c.lines.map(function (p) { return tr(p.title); }).join(', ');
      $('[data-vn-cart-wa]', page).href = mailtoLink(t('Domanda sulla borsa', 'A question about my bag'), t('Buongiorno, ho una domanda sulla mia borsa: ' + n2, 'Hello, I have a question about my bag: ' + n2));
      $$('[data-vn-checkout]', page).forEach(function (b) { b.disabled = c.available.length === 0; });
      checkImages(page);
    }
  }
  onCart(renderCart);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-vn-remove]');
    if (b) removeFromCart(b.getAttribute('data-vn-remove'));
  });

  // ——— the lookbook: one bag per frame, swiped sideways (Lookbook.tsx) ———
  function lookbook(mount, list, o) {
    var size = o.size || 'page';
    var n = list.length, index = 0;
    var frameWidth = size === 'page' ? 'w-[80vw] sm:w-auto' : 'w-[66vw] sm:w-[40vw] md:w-[29vw] lg:w-[23vw]';
    var frameHeight = size === 'page' ? 'sm:h-[min(50svh,46rem)]' : '';
    var frames = list.map(function (p, i) {
      var src = lookbookImage(p);
      var parts = tr(p.title).split(' · ');
      return '<figure role="group" aria-roledescription="' + t('immagine', 'slide') + '" aria-label="' + (i + 1) + ' / ' + n + '" class="group relative shrink-0 snap-start ' + frameWidth + '">' +
        '<div class="relative aspect-[3/4] overflow-hidden bg-tile ' + frameHeight + '">' +
        '<a href="' + esc(productUrl(p.handle)) + '" class="absolute inset-0" draggable="false" aria-label="' + esc(tr(p.title)) + '">' +
        imgTag(src, src ? imageAlt(p, src, p.images.indexOf(src)) : tr(p.title), 'h-full w-full select-none transition duration-700 ease-out ' + (p.available ? '' : 'opacity-80'), size === 'page' ? 1400 : 900,
          { eager: i < (size === 'page' ? 3 : 2), draggable: false, sizes: size === 'page' ? '(min-width: 640px) 40vh, 80vw' : '(min-width: 768px) 30vw, 66vw' }) + '</a>' +
        stockTag(p.available, 'pointer-events-none absolute bottom-3 left-3') +
        wishButton(p.handle, 'absolute right-2 top-2 p-1.5 text-ink transition-opacity hover:opacity-60') + '</div>' +
        '<figcaption class="flex w-0 min-w-full items-start justify-between gap-4 pt-3.5"><div class="min-w-0">' +
        '<p class="eyebrow text-[0.625rem] text-stone">' + esc(parts[0]) + '</p><p class="mt-1.5 text-[0.8125rem] leading-snug">' + esc(parts[1] || parts[0]) + '</p>' +
        '<p class="mt-1 text-[0.8125rem] ' + (p.available ? '' : 'text-stone') + '">' + eur(p.price) + '</p></div>' +
        (p.available ? '<a href="' + esc(productUrl(p.handle)) + '" draggable="false" class="link-cta shrink-0 pt-0.5">' + t('Scopri', 'View') + '</a>'
          : '<a href="' + esc(findUrl('piece=' + encodeURIComponent(p.handle))) + '" draggable="false" class="link-cta shrink-0 pt-0.5">' + t('Pezzi simili', 'Similar pieces') + '</a>') +
        '</figcaption></figure>';
    }).join('');
    mount.innerHTML = '<div class="relative"><div role="region" aria-roledescription="' + t('carosello', 'carousel') + '" aria-label="' + esc(o.label) + '" tabindex="0" data-track ' +
      'class="track-gutter no-scrollbar relative flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 outline-none focus-visible:ring-1 focus-visible:ring-ink/40 md:gap-4">' + frames + '</div>' +
      (n > 1 ? '<div class="wrap mt-6 flex items-center gap-5" data-controls><div class="flex shrink-0 gap-2">' +
        '<button type="button" data-prev aria-label="' + t('Borsa precedente', 'Previous bag') + '" class="flex h-10 w-10 items-center justify-center border border-current/25 transition-colors hover:border-current disabled:opacity-30">' + icon('arrow-left', 'h-4 w-4', 1.25) + '</button>' +
        '<button type="button" data-next aria-label="' + t('Borsa successiva', 'Next bag') + '" class="flex h-10 w-10 items-center justify-center border border-current/25 transition-colors hover:border-current disabled:opacity-30">' + icon('arrow-right', 'h-4 w-4', 1.25) + '</button></div>' +
        '<p class="eyebrow w-16 shrink-0 tabular-nums" aria-live="polite" data-count></p><div class="relative h-px flex-1 bg-current/15" aria-hidden="true"><div class="absolute inset-y-0 left-0 bg-current transition-[width] duration-500" data-bar></div></div></div>' : '') + '</div>';
    renderWishes(mount);
    checkImages(mount);
    var track = $('[data-track]', mount), controls = $('[data-controls]', mount);
    var gutterOf = function () { return track.firstElementChild ? track.firstElementChild.offsetLeft : 0; };
    var pad = function (x) { return String(x).padStart(2, '0'); };
    function paint() {
      if (!controls) return;
      $('[data-prev]', controls).disabled = index === 0;
      $('[data-next]', controls).disabled = index >= n - 1;
      $('[data-count]', controls).textContent = pad(index + 1) + ' / ' + pad(n);
      $('[data-bar]', controls).style.width = ((index + 1) / n) * 100 + '%';
    }
    function go(i) {
      var k = Math.max(0, Math.min(track.children.length - 1, i));
      var f = track.children[k];
      if (f) track.scrollTo({ left: f.offsetLeft - gutterOf(), behavior: reduced() ? 'auto' : 'smooth' });
    }
    track.addEventListener('scroll', function () {
      var at = track.scrollLeft + gutterOf(), best = 0, dist = Infinity;
      Array.prototype.forEach.call(track.children, function (c, i) { var d = Math.abs(c.offsetLeft - at); if (d < dist) { dist = d; best = i; } });
      if (track.scrollLeft > 0 && track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) best = Math.max(best, n - 1);
      index = best;
      paint();
    }, { passive: true });
    if (controls) {
      $('[data-prev]', controls).addEventListener('click', function () { go(index - 1); });
      $('[data-next]', controls).addEventListener('click', function () { go(index + 1); });
      var check = function () { controls.hidden = !(track.scrollWidth > track.clientWidth + 4); };
      check();
      if ('ResizeObserver' in window) new ResizeObserver(check).observe(track);
    }
    if (o.keyboard) {
      if (mount._key) window.removeEventListener('keydown', mount._key);
      mount._key = function (e) {
        var el = e.target;
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      };
      window.addEventListener('keydown', mount._key);
    } else {
      track.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
      });
    }
    // A mouse can drag.
    var drag = null;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, moved: false };
    });
    track.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        track.style.scrollSnapType = 'none';
        track.style.scrollBehavior = 'auto';
        track.setPointerCapture(e.pointerId);
      }
      if (drag.moved) track.scrollLeft = drag.left - dx;
    });
    track.addEventListener('pointerup', function (e) {
      if (!drag) return;
      if (drag.moved) {
        track.releasePointerCapture(e.pointerId);
        track.style.scrollSnapType = '';
        track.style.scrollBehavior = '';
        var dx = e.clientX - drag.x;
        go(Math.abs(dx) > 60 ? index + (dx < 0 ? 1 : 0) : index);
      }
      setTimeout(function () { drag = null; }, 0);
    });
    track.addEventListener('click', function (e) { if (drag && drag.moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    track.scrollTo({ left: 0 });
    paint();
  }

  // ——— pages ———
  var available = PRODUCTS.filter(function (p) { return p.available; });

  // Home: new arrivals and the lookbook strip.
  $$('[data-vn-grid="new-in"]').forEach(function (el) {
    fillGrid(el, available.slice().sort(newestFirst).slice(0, 8), { priority: true });
  });
  $$('[data-vn-lookbook="strip"]').forEach(function (el) {
    var strip = available.slice().sort(function (a, b) {
      var worn = Number(b.images.some(isOnModel)) - Number(a.images.some(isOnModel));
      return worn || newestFirst(a, b);
    }).slice(0, 12);
    if (!strip.length) { el.closest('[data-vn-strip-section]').hidden = true; return; }
    lookbook(el, strip, { size: 'strip', label: el.getAttribute('data-label') });
  });

  // Collection: line, material, in stock only, sort.
  var shop = $('[data-vn-shop]');
  if (shop) {
    var renderShop = function () {
      var q = params();
      var line = LINE_KEYS.indexOf(q.get('line')) > -1 ? q.get('line') : '';
      var family = FAMILY_KEYS.indexOf(q.get('family')) > -1 ? q.get('family') : '';
      var show = q.get('show') === 'available' ? 'available' : '';
      var sort = /^price-(asc|desc)$/.test(q.get('sort') || '') ? q.get('sort') : '';
      var list = PRODUCTS.filter(function (p) { return (!line || p.line === line) && (!family || p.family === family); });
      if (show) list = list.filter(function (p) { return p.available; });
      list = list.slice().sort(function (a, b) {
        if (a.available !== b.available) return a.available ? -1 : 1;
        if (sort === 'price-asc') return a.price - b.price;
        if (sort === 'price-desc') return b.price - a.price;
        return newestFirst(a, b);
      });
      var inStock = list.filter(function (p) { return p.available; }).length;
      $('[data-count]', shop).textContent = t(list.length + ' ' + (list.length === 1 ? 'prodotto' : 'prodotti'), list.length + ' ' + (list.length === 1 ? 'product' : 'products'));
      $$('[data-line-variant]', shop).forEach(function (el) { el.hidden = el.getAttribute('data-line-variant') !== (line || 'all'); });
      $$('[data-line-btn]', shop).forEach(function (b) {
        var on = b.getAttribute('data-line-btn') === line;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.classList.toggle('border-ink', on); b.classList.toggle('text-ink', on);
        b.classList.toggle('border-transparent', !on); b.classList.toggle('text-stone', !on);
      });
      var famSel = $('[data-family]', shop), sortSel = $('[data-sort]', shop), showBox = $('[data-show]', shop);
      famSel.value = family; sortSel.value = sort; showBox.checked = !!show;
      $$('option[value]', famSel).forEach(function (o) { if (o.value) o.hidden = !PRODUCTS.some(function (p) { return p.family === o.value; }); });
      var grid = $('[data-vn-grid="shop"]', shop);
      $('[data-empty]', shop).hidden = list.length > 0;
      grid.hidden = list.length === 0;
      var fq = new URLSearchParams();
      if (line) fq.set('line', line);
      if (family) fq.set('family', family);
      $('[data-empty-find]', shop).href = findUrl(fq.toString());
      var lbLink = $('[data-lookbook-link]', shop);
      if (lbLink) lbLink.href = (P.lookbook || root + 'pages/lookbook') + (line ? '?line=' + encodeURIComponent(line) : '');
      fillGrid(grid, list, { priority: true, shop: true });
      if (line && D.LINE_COPY[line]) document.title = tr(D.LINE_COPY[line].title) + ' | Villa Niccolai';
      else if (shop.getAttribute('data-title')) document.title = shop.getAttribute('data-title');
    };
    shop.setAttribute('data-title', document.title);
    $$('[data-line-btn]', shop).forEach(function (b) { b.addEventListener('click', function () { setParams({ line: b.getAttribute('data-line-btn') }); renderShop(); }); });
    $('[data-family]', shop).addEventListener('change', function (e) { setParams({ family: e.target.value }); renderShop(); });
    $('[data-sort]', shop).addEventListener('change', function (e) { setParams({ sort: e.target.value }); renderShop(); });
    $('[data-show]', shop).addEventListener('change', function (e) { setParams({ show: e.target.checked ? 'available' : '' }); renderShop(); });
    renderShop();
  }

  // ——— the lookbook (Moses, 14 Dec, like nikkimcclarron.com): it opens on a loose editorial grid of every photo; a click
  // opens that photo whole and large. There, the left half of the photo area goes back and the right half forward (the
  // pointer shows the way), a phone swipes or taps a side, the arrow keys work too; PREV / NEXT and SHOW ALL sit at the
  // bottom left. The address carries the photo (#12), so the back button returns to the grid. The photos next to the one
  // on screen load ahead, so the next one appears at once. ———
  var gPage = $('[data-vn-gallery-page]');
  if (gPage) {
    var gShow = $('[data-g-show]', gPage), gGrid = $('[data-g-grid]', gPage), gBig = $('[data-g-big]', gPage), gCount = $('[data-g-count]', gPage);
    var gItems = $$('[data-g-thumb]', gPage).map(function (b) {
      return { full: b.getAttribute('data-full'), srcset: b.getAttribute('data-srcset') || '', w: +b.getAttribute('data-w') || 0, h: +b.getAttribute('data-h') || 0, alt: b.getAttribute('data-alt') || '',
        p: b.getAttribute('data-p') || '', pUrl: b.getAttribute('data-p-url') || '', pName: b.getAttribute('data-p-name') || '', pSold: b.getAttribute('data-p-sold') === '1' };
    });
    // the piece in the photo on screen (Moses, 23 Dec: "just link the image to the product", no name under it): a photo
    // with a piece is itself the link to that piece's page (a sold piece too); it sits above the prev / next halves, so
    // a click on the photo opens the piece and a click beside it turns the page. A photo with no piece is not a link.
    var gBigLink = $('[data-g-big-link]', gPage);
    var gPieceAt = function (it) {
      if (!gBigLink) return;
      var pr = it.p ? byHandle(it.p) : null;
      if (!it.p) {
        gBigLink.removeAttribute('href'); gBigLink.removeAttribute('aria-label');
        gBig.classList.remove('relative', 'z-10');
        return;
      }
      gBigLink.href = pr ? productUrl(pr.handle) : (it.pUrl || productUrl(it.p));
      gBigLink.setAttribute('aria-label', pr ? tr(pr.title) : (it.pName || it.p));
      gBig.classList.add('relative', 'z-10');
    };
    // the click on the photo itself goes to the piece (also where a browser does not follow a link without a box)
    if (gBigLink) gBig.addEventListener('click', function (e) {
      var href = gBigLink.getAttribute('href');
      if (!href || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      e.preventDefault();
      window.location.href = href;
    });
    var gN = gItems.length, gI = 0, gWarm = {};
    gBig.loading = 'eager';
    var gJump = function (y) {
      if (window.VNSmooth) window.VNSmooth.scrollTo(Math.max(0, y), { immediate: true, force: true });
      else window.scrollTo(0, Math.max(0, y));
    };
    var gWarmUp = function (k) {
      var it = gItems[(k + gN) % gN];
      if (!it || gWarm[it.full]) return;
      gWarm[it.full] = 1;
      var im = new Image();
      if (it.srcset) { im.sizes = '100vw'; im.srcset = it.srcset; }
      im.src = it.full;
    };
    var gShowAt = function (k) {
      if (!gN) return;
      gI = (k + gN) % gN;
      var it = gItems[gI];
      gBig.classList.add('is-loading');
      gBig.onload = function () { gBig.classList.remove('is-loading'); };
      gBig.removeAttribute('srcset');
      if (it.srcset) { gBig.sizes = '(min-width: 768px) 80vw, 100vw'; gBig.srcset = it.srcset; }
      if (it.w && it.h) { gBig.width = it.w; gBig.height = it.h; }
      gBig.src = it.full;
      gBig.alt = it.alt;
      if (gBig.complete && gBig.naturalWidth) gBig.classList.remove('is-loading');
      gCount.textContent = (gI + 1) + ' / ' + gN;
      gPieceAt(it);
      gWarmUp(gI + 1); gWarmUp(gI - 1); gWarmUp(gI + 2);
      if (!gShow.hidden) { try { history.replaceState(null, '', '#' + (gI + 1)); } catch (err) { /* ignore */ } }
    };
    var gThumbAt = function (k) { return $('[data-g-thumb="' + k + '"]', gGrid); };
    // the grid comes back where the visitor left it: the last photo seen sits mid-screen
    var gToThumb = function () {
      var th = gThumbAt(gI);
      if (!th) { gJump(0); return; }
      var r = th.getBoundingClientRect();
      gJump(window.pageYOffset + r.top - (window.innerHeight - r.height) / 2);
      try { th.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    };
    var gOpen = function (all, push) {
      gGrid.hidden = !all;
      gShow.hidden = all;
      if (all) {
        try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* ignore */ }
        gToThumb();
      } else {
        gJump(0);
        try { history[push ? 'pushState' : 'replaceState'](null, '', '#' + (gI + 1)); } catch (err) { /* ignore */ }
      }
    };
    $$('[data-g-zone],[data-g-go]', gPage).forEach(function (b) {
      b.addEventListener('click', function () { gShowAt(gI + Number(b.getAttribute('data-g-zone') || b.getAttribute('data-g-go'))); });
    });
    $('[data-g-all]', gPage).addEventListener('click', function () { gOpen(true); });
    // a photo with a piece is a link to its page (an <a>, it just goes there); the others open large
    $$('button[data-g-thumb]', gPage).forEach(function (b) {
      b.addEventListener('click', function () { gShowAt(Number(b.getAttribute('data-g-thumb'))); gOpen(false, true); });
    });
    window.addEventListener('popstate', function () {
      var n = parseInt((location.hash || '').slice(1), 10);
      if (n >= 1 && n <= gN) { gShowAt(n - 1); gGrid.hidden = true; gShow.hidden = false; gJump(0); }
      else if (gGrid.hidden) { gGrid.hidden = false; gShow.hidden = true; gToThumb(); }
    });
    var gx = null, gy = null;
    var gStage = $('[data-g-stage]', gPage);
    gStage.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { gx = e.touches[0].clientX; gy = e.touches[0].clientY; } }, { passive: true });
    gStage.addEventListener('touchend', function (e) {
      if (gx === null) return;
      var dx = e.changedTouches[0].clientX - gx, dy = e.changedTouches[0].clientY - gy;
      gx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { e.preventDefault(); gShowAt(gI + (dx < 0 ? 1 : -1)); }
    });
    document.addEventListener('keydown', function (e) {
      var tg = e.target;
      if (gShow.hidden) return;
      if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
      if ($$('[data-vn-menu],[data-vn-search],[data-vn-cart],[data-vn-wishlist],[data-vn-book],[data-vn-write],[data-vn-popup]').some(function (el) { return !el.hidden; })) return;
      if (e.key === 'Escape') { gOpen(true); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); gShowAt(gI + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); gShowAt(gI - 1); }
    });
    var gStart = parseInt((location.hash || '').slice(1), 10);
    if (gStart >= 1 && gStart <= gN) { gShowAt(gStart - 1); gOpen(false, false); }
  }

  // Saved pieces.
  var saved = $('[data-vn-saved]');
  if (saved) {
    var renderSaved = function () {
      var list = state.wish.map(byHandle).filter(Boolean);
      $('[data-empty]', saved).hidden = list.length > 0;
      var g = $('[data-vn-grid]', saved);
      g.hidden = list.length === 0;
      fillGrid(g, list, { shop: true });
    };
    onState(renderSaved);
    renderSaved();
  }

  // A personal shopper's selection: ?p=handle,handle&client=Name
  var sel = $('[data-vn-selection]');
  if (sel) {
    var q = params();
    var client = (q.get('client') || '').trim().slice(0, 40);
    if (client) $('[data-title]', sel).textContent = t('Per ' + client + '.', 'For ' + client + '.');
    var handles = (q.get('p') || '').slice(0, 3000).split(',').map(function (h) { return h.trim(); }).filter(function (h) { return /^[a-z0-9-]{1,120}$/.test(h); }).slice(0, 24);
    var list = handles.map(byHandle).filter(Boolean);
    var av = list.filter(function (x) { return x.available; }), so = list.filter(function (x) { return !x.available; });
    $('[data-empty]', sel).hidden = list.length > 0;
    var g = $('[data-vn-grid]', sel);
    g.hidden = list.length === 0;
    fillGrid(g, av.concat(so), { priority: true });
    $('[data-allsold]', sel).hidden = !(so.length > 0 && av.length === 0);
  }

  // Product page.
  var pp = $('[data-vn-product]');
  if (pp) {
    var handle = pp.getAttribute('data-vn-product');
    var p = byHandle(handle);
    if (p) {
      markViewed(handle);
      // "By Thursday 3 December": delivery in Italy within 7 working days.
      var d = new Date(), added = 0;
      while (added < 7) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) added++; }
      var by = d.toLocaleDateString(lang === 'it' ? 'it-IT' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
      var dl = $('[data-deliver]', pp);
      if (dl) dl.textContent = t('Consegna in Italia entro ' + by, 'Delivered in Italy by ' + by);

      var similar = p.available ? similarTo(p, PRODUCTS, 4) : similarTo(p, PRODUCTS, 4, true);
      var nextStep = similar.length > 0 ? '#similar' : '#request';
      $$('[data-next-step]').forEach(function (a) { a.setAttribute('href', nextStep); });
      $$('[data-has-similar]').forEach(function (el) { el.hidden = similar.length === 0; });
      $$('[data-no-similar]').forEach(function (el) { el.hidden = similar.length > 0; });
      // with nothing similar in stock, asking the atelier becomes the main (filled) action
      $$('[data-request-btn]').forEach(function (el) { if (similar.length === 0 && el.classList.contains('btn-line')) { el.classList.remove('btn-line'); el.classList.add('btn-solid'); } });
      var simGrid = $('[data-vn-grid="similar"]');
      if (simGrid) {
        if (similar.length) fillGrid(simGrid, similar, { note: p.available ? null : function (x) { return whyOf(p, x); } });
        else simGrid.closest('section').hidden = true;
      }
      var recentList = state.recent.filter(function (h) { return h !== handle; }).map(byHandle).filter(Boolean).slice(0, 4);
      var recGrid = $('[data-vn-grid="recent"]');
      if (recGrid) {
        if (recentList.length) { recGrid.closest('section').hidden = false; fillGrid(recGrid, recentList); }
      }
      var reqMount = $('[data-vn-similar-form]');
      if (reqMount) similarPieceForm(reqMount, p);

      var paintBuy = function () {
        var inCart = cart.handles.indexOf(handle) > -1;
        $$('[data-in-cart]').forEach(function (el) { el.hidden = !inCart; });
        $$('[data-not-in-cart]').forEach(function (el) { el.hidden = inCart; });
      };
      onCart(paintBuy);
      paintBuy();
      $$('[data-vn-add]').forEach(function (b) {
        b.addEventListener('click', function () {
          b.disabled = true;
          addToCart(handle).then(function () {
            b.disabled = false;
            var a = $('[data-added]');
            if (a) a.hidden = false;
            openCart();
          }, function () { b.disabled = false; });
        });
      });
      $$('[data-vn-open-cart]').forEach(function (b) { b.addEventListener('click', openCart); });
    }

    // ——— product photos fade (Moses, 14 Dec): on a computer the frame stays on screen while the page scrolls past it,
    // and every 75% of a screen fades one photo into the next; on a phone a swipe does it. The short lines jump to a photo.
    // A click or tap on the photo opens the full-screen view. ———
    var gal = $('[data-vn-gallery]', pp);
    if (gal) {
      var images = JSON.parse(gal.getAttribute('data-images') || '[]');
      var galAlt = gal.getAttribute('data-alt') || '';
      var pf = $('[data-pf]', gal), pfFrame = $('[data-pf-frame]', gal);
      var pfLayers = $$('[data-pf-layer]', gal), pfDots = $$('[data-pf-dot]', gal);
      var pfN = pfLayers.length, pfCur = 0;
      var pfDesk = window.matchMedia('(min-width: 768px)');
      var pfStep = function () { return window.innerHeight * 0.75; };
      var pfSet = function (k) {
        k = Math.max(0, Math.min(pfN - 1, k));
        if (k === pfCur) return;
        pfCur = k;
        pfLayers.forEach(function (l, i) { l.classList.toggle('is-on', i === k); l.tabIndex = i === k ? 0 : -1; });
        pfDots.forEach(function (d) {
          var on = Number(d.getAttribute('data-pf-dot')) === k, bar = d.firstElementChild;
          if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
          bar.classList.toggle('bg-ink', on);
          bar.classList.toggle('bg-ink/20', !on);
        });
      };
      var pfTop = function () { return parseFloat(window.getComputedStyle(pfFrame).top) || 0; };
      var pfTick = false;
      var pfScroll = function () {
        pfTick = false;
        if (!pfDesk.matches || pfN < 2) return;
        var off = pfTop() - pf.getBoundingClientRect().top;
        pfSet(Math.round(off / pfStep()));
      };
      if (pf && pfN > 1) {
        window.addEventListener('scroll', function () { if (!pfTick) { pfTick = true; window.requestAnimationFrame(pfScroll); } }, { passive: true });
        window.addEventListener('resize', pfScroll);
        pfScroll();
        pfDots.forEach(function (d) {
          d.addEventListener('click', function () {
            var k = Number(d.getAttribute('data-pf-dot'));
            if (!pfDesk.matches) { pfSet(k); return; }
            var y = window.pageYOffset + pf.getBoundingClientRect().top - pfTop() + k * pfStep() + 2;
            if (window.VNSmooth) window.VNSmooth.scrollTo(y); else window.scrollTo({ top: y, behavior: reduced() ? 'auto' : 'smooth' });
          });
        });
        var px = null, py = null;
        pfFrame.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { px = e.touches[0].clientX; py = e.touches[0].clientY; } }, { passive: true });
        pfFrame.addEventListener('touchend', function (e) {
          if (px === null || pfDesk.matches) { px = null; return; }
          var dx = e.changedTouches[0].clientX - px, dy = e.changedTouches[0].clientY - py;
          px = null;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { e.preventDefault(); pfSet(pfCur + (dx < 0 ? 1 : -1)); }
        });
      }
      $$('[data-zoom]', gal).forEach(function (b) {
        b.addEventListener('click', function () { lightbox(images, Number(b.getAttribute('data-zoom')), galAlt); });
      });
    }
  }
  function lightbox(images, start, alt) {
    var n = images.length, i = start, touch = null;
    var el = document.createElement('div');
    el.className = 'animate-fade-in fixed inset-0 z-[90] flex items-center justify-center bg-ivory';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', alt);
    el.setAttribute('data-vn-lightbox', '');
    el.setAttribute('data-lenis-prevent', '');
    el.innerHTML = '<img class="max-h-[92vh] max-w-[94vw] object-contain" data-big alt="">' +
      '<button type="button" class="absolute right-4 top-4 p-2 text-ink" aria-label="' + t('Chiudi', 'Close') + '" data-vn-close>' + icon('x', 'h-6 w-6', 1.25) + '</button>' +
      (n > 1 ? '<button type="button" class="absolute left-2 top-1/2 -translate-y-1/2 p-3 text-ink/70 hover:text-ink" aria-label="' + t('Foto precedente', 'Previous photo') + '" data-go="-1">' + icon('chevron-left', 'h-7 w-7', 1) + '</button>' +
        '<button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 p-3 text-ink/70 hover:text-ink" aria-label="' + t('Foto successiva', 'Next photo') + '" data-go="1">' + icon('chevron-right', 'h-7 w-7', 1) + '</button>' +
        '<p class="eyebrow absolute bottom-5 left-1/2 -translate-x-1/2 tabular-nums text-stone" data-n></p>' : '');
    var big = $('[data-big]', el);
    var show = function () {
      big.src = img(images[i], 2000);
      big.alt = alt + ', ' + (i + 1) + '/' + n;
      var c = $('[data-n]', el);
      if (c) c.textContent = (i + 1) + ' / ' + n;
    };
    var go = function (dlt) { i = (i + dlt + n) % n; show(); };
    var onKey = function (e) {
      if (!document.body.contains(el)) { window.removeEventListener('keydown', onKey); return; }
      if (e.key === 'Escape') { el.remove(); lockScroll(false); openLayer = null; }
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    el.addEventListener('click', function (e) {
      var g = e.target.closest('[data-go]');
      if (g) { e.stopPropagation(); go(Number(g.getAttribute('data-go'))); return; }
      if (e.target === big) return;
      if (!e.target.closest('[data-vn-close]')) { el.remove(); lockScroll(false); }
    });
    el.addEventListener('touchstart', function (e) { touch = e.touches[0] ? e.touches[0].clientX : null; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      var end = e.changedTouches[0] ? e.changedTouches[0].clientX : null;
      if (touch != null && end != null && Math.abs(end - touch) > 40) go(end < touch ? 1 : -1);
      touch = null;
    });
    window.addEventListener('keydown', onKey);
    document.body.appendChild(el);
    lockScroll(true);
    show();
  }

  // Find your piece: after Shopify's contact form is sent the page comes back with contact_posted=true.
  var styling = $('[data-vn-styling]');
  if (styling) {
    if (/[?&]contact_posted=true/.test(location.search)) {
      $('[data-styling-intro]', styling).hidden = true;
      var done = $('[data-styling-done]', styling); done.classList.remove('hidden');
      var sf = $('form', styling); if (sf) sf.hidden = true;
    }
    var dateIn = $('[data-styling-date]', styling);
    if (dateIn) { var dd = new Date(); dateIn.min = dd.getFullYear() + '-' + ('0' + (dd.getMonth() + 1)).slice(-2) + '-' + ('0' + dd.getDate()).slice(-2); }
  }
  // Find your piece (find-your-piece.tsx).
  var finder = $('[data-vn-finder]');
  if (finder) {
    var pick = function (keys, v) { return keys.indexOf(v) > -1 ? v : undefined; };
    var families = FAMILY_KEYS.filter(function (f) { return PRODUCTS.some(function (p) { return p.family === f; }); });
    var formMounted = '';
    var renderFinder = function () {
      var q = params();
      var piece = /^[a-z0-9-]{1,120}$/.test(q.get('piece') || '') ? q.get('piece') : undefined;
      var ref = piece ? byHandle(piece) : undefined;
      var wish = { line: pick(LINE_KEYS, q.get('line')), family: pick(FAMILY_KEYS, q.get('family')), tone: pick(TONE_KEYS, q.get('tone')), budget: pick(BUDGET_KEYS, q.get('budget')) };
      var choosing = !!(wish.line || wish.family || wish.tone || wish.budget);
      var similar = ref && !choosing ? similarTo(ref, PRODUCTS, 8, true) : [];
      var m = matchPieces(PRODUCTS, wish, 8);
      var results = ref && !choosing ? similar : m.exact;

      // Hero
      var refParts = ref ? tr(ref.title).split(' · ') : [];
      $('[data-title]', finder).textContent = ref
        ? t('Simile a ' + (refParts[1] || refParts[0]) + '.', 'Like ' + (refParts[1] || refParts[0]) + '.')
        : t('Dicci cosa ami. Il resto lo cerchiamo noi.', 'Tell us what you love. We will find it.');
      $('[data-intro]', finder).textContent = ref
        ? (ref.available
          ? t('Questo pezzo è ancora disponibile. Qui sotto trovi anche i più vicini per materia, forma e colori.', 'This piece is still available. Below are the closest ones by material, shape and colours, too.')
          : t("Questo pezzo ha trovato casa. Ecco i pezzi disponibili più vicini per materia, forma e colori. Se nessuno è quello giusto, l'atelier può realizzarne uno nello stesso spirito.", 'This piece has found its home. Here are the closest pieces in stock by material, shape and colours. If none is right, the atelier can make one in the same spirit.'))
        : t("Scegli forma, materia, colori e budget: ti mostriamo subito le borse disponibili più vicine. Se non c'è ancora, la realizziamo per te.", 'Choose shape, material, colours and budget to see the closest bags in stock straight away. If it is not there yet, we make it for you.');
      var refBox = $('[data-ref]', finder);
      refBox.hidden = !ref;
      if (ref) {
        refBox.innerHTML = imgTag(ref.images[0], tr(ref.title), 'h-24 w-[4.5rem] shrink-0 bg-tile', 200) +
          '<div class="min-w-0 text-sm"><p class="eyebrow text-[0.625rem] text-stone">' + (ref.available ? t('Disponibile', 'In stock') : t('Ha trovato casa', 'Found its home')) + '</p>' +
          '<p class="mt-1.5 text-[0.8125rem] leading-snug">' + esc(tr(ref.title)) + '</p><p class="mt-0.5 text-xs text-stone">' + esc(ref.line) + ' · ' + eur(ref.price) + '</p>' +
          (ref.available ? '<a href="' + esc(productUrl(ref.handle)) + '" class="mt-1 inline-block text-xs underline underline-offset-4">' + t('Vai al pezzo', 'Go to the piece') + '</a>' : '') + '</div>';
      }

      // Chips
      var chips = function (label, key, options, value, render) {
        return '<div class="grid gap-3 border-b border-border py-5 md:grid-cols-[9rem_1fr] md:items-center"><p class="eyebrow text-stone">' + esc(label) + '</p>' +
          '<div class="flex flex-wrap gap-1.5" role="radiogroup" aria-label="' + esc(label) + '">' +
          [''].concat(options).map(function (o) {
            var on = (value || '') === o;
            return '<button type="button" role="radio" aria-checked="' + on + '" data-chip="' + key + '" data-value="' + esc(o) + '" class="inline-flex items-center gap-2 border px-4 py-2.5 text-xs transition-colors ' +
              (on ? 'border-ink bg-ink text-ivory' : 'border-ink/15 hover:border-ink') + '">' + (o === '' ? t('Tutti', 'Any') : render(o)) + '</button>';
          }).join('') + '</div></div>';
      };
      $('[data-chips]', finder).innerHTML =
        chips(t('Forma', 'Shape'), 'line', LINE_KEYS, wish.line, function (l) { return esc(l); }) +
        chips(t('Materia', 'Material'), 'family', families, wish.family, function (f) { return esc(tr(D.FAMILIES[f])); }) +
        chips(t('Colori', 'Colours'), 'tone', TONE_KEYS, wish.tone, function (k) {
          return '<span class="h-3 w-3 rounded-full ring-1 ring-ink/10" style="background:' + D.TONE_SWATCH[k] + '" aria-hidden="true"></span>' + esc(tr(D.TONES[k]));
        }) +
        chips('Budget', 'budget', BUDGET_KEYS, wish.budget, function (b) { return esc(tr(D.BUDGETS[b].label)); });
      $('[data-clear]', finder).hidden = !choosing;

      // Results
      var res = $('[data-results]', finder);
      if (results.length > 0) {
        res.innerHTML = '<div class="flex flex-col justify-between gap-2 sm:flex-row sm:items-end"><h2 class="font-display text-2xl md:text-[2rem]">' +
          (ref && !choosing ? t('Disponibili ora, nello stesso spirito', 'In stock now, in the same spirit')
            : choosing ? t(results.length + ' ' + (results.length === 1 ? 'pezzo disponibile' : 'pezzi disponibili') + ' per te', results.length + ' ' + (results.length === 1 ? 'piece' : 'pieces') + ' in stock for you')
              : t('Tutti i pezzi disponibili', 'Every piece in stock')) +
          '</h2><a href="' + esc(shopUrl()) + '" class="link-cta">' + t('Vedi tutta la collezione', 'See the whole collection') + '</a></div>' +
          '<div class="mt-8 grid grid-cols-2 gap-x-1 gap-y-8 md:gap-x-1.5 lg:grid-cols-4" data-grid></div>';
        fillGrid($('[data-grid]', res), results, { priority: true, note: ref && !choosing ? function (x) { return whyOf(ref, x); } : null });
      } else {
        res.innerHTML = '<h2 class="font-display text-2xl md:text-[2rem]">' + t('Ancora nessun pezzo con tutto questo.', 'No piece has all of this yet.') + '</h2>' +
          '<p class="mt-3 max-w-xl text-sm leading-relaxed text-stone">' + t("Ecco i più vicini disponibili. Oppure chiedi all'atelier: lo realizziamo con le stoffe che abbiamo.", 'Here are the closest in stock. Or ask the atelier: we will make it from the fabrics we have.') + '</p>' +
          '<div class="mt-8 grid grid-cols-2 gap-x-1 gap-y-8 md:gap-x-1.5 lg:grid-cols-4" data-grid></div>';
        fillGrid($('[data-grid]', res), m.close.slice(0, 4));
      }

      // The request carries the choices, in Italian for the founder's inbox.
      var brief = {};
      if (wish.line) brief.Forma = wish.line;
      if (wish.family) brief.Materia = D.FAMILIES[wish.family].it;
      if (wish.tone) brief.Colori = D.TONES[wish.tone].it;
      if (wish.budget) brief.Budget = D.BUDGETS[wish.budget].label.it;
      var sig = JSON.stringify([ref && ref.handle, brief]);
      if (sig !== formMounted) { formMounted = sig; similarPieceForm($('[data-vn-similar-form]', finder), ref, brief); }

      var sold = PRODUCTS.filter(function (x) { return !x.available && (!ref || x.handle !== ref.handle); }).slice(0, 4);
      var soldSec = $('[data-sold]', finder);
      soldSec.hidden = sold.length === 0;
      fillGrid($('[data-grid]', soldSec), sold);
    };
    finder.addEventListener('click', function (e) {
      var c = e.target.closest('[data-chip]');
      if (c) { var patch = {}; patch[c.getAttribute('data-chip')] = c.getAttribute('data-value'); setParams(patch); renderFinder(); return; }
      if (e.target.closest('[data-clear]')) { setParams({ line: '', family: '', tone: '', budget: '' }); renderFinder(); }
    });
    renderFinder();
  }

  // Contact: a topic, then the one form (contact.tsx).
  var contact = $('[data-vn-contact]');
  if (contact) {
    var TOPICS = ['order', 'video', 'appointment', 'press', 'other'];
    var KIND = { order: 'contact', video: 'piece-question', appointment: 'appointment', press: 'contact', other: 'contact' };
    var LABEL = { order: t('Un ordine', 'An order'), video: t('Vedere un pezzo in video', 'See a piece on video'), appointment: t('Appuntamento a Milano', 'Appointment in Milan'), press: t('Stampa e collaborazioni', 'Press and collaborations'), other: t('Altro', 'Something else') };
    var today = new Date().toISOString().slice(0, 10);
    var slot = { key: 'slot', label: t('Fascia oraria', 'Time of day'), type: 'select', options: [t('Mattina', 'Morning'), t('Pomeriggio', 'Afternoon'), t('Sera', 'Evening')], half: true };
    var EXTRAS = {
      order: [{ key: 'order', label: t("Numero d'ordine", 'Order number'), placeholder: '#1001', half: true }],
      video: [{ key: 'date', label: t('Giorno preferito', 'Preferred day'), type: 'date', min: today, half: true }, slot, { key: 'app', label: t('Come preferisci', 'How you prefer'), type: 'select', options: ['WhatsApp', 'FaceTime', 'Google Meet', 'Zoom'], half: true }],
      appointment: [{ key: 'date', label: t('Giorno preferito', 'Preferred day'), type: 'date', min: today, half: true }, slot],
      press: [{ key: 'outlet', label: t('Testata o azienda', 'Publication or company'), half: true }],
      other: []
    };
    var pieceHandle = /^[a-z0-9-]{1,120}$/.test(params().get('piece') || '') ? params().get('piece') : undefined;
    var piece = pieceHandle ? byHandle(pieceHandle) : undefined;
    var renderContact = function () {
      var q = params().get('topic');
      var topic = TOPICS.indexOf(q) > -1 ? q : piece ? 'video' : 'other';
      $('[data-topics]', contact).innerHTML = TOPICS.map(function (k) {
        return '<button type="button" role="radio" aria-checked="' + (topic === k) + '" data-topic="' + k + '" class="border px-3 py-1.5 text-xs transition ' + (topic === k ? 'border-ink bg-ink text-ivory' : 'border-border hover:border-ink') + '">' + esc(LABEL[k]) + '</button>';
      }).join('');
      var pc = $('[data-piece]', contact);
      pc.hidden = !piece;
      if (piece) pc.innerHTML = t('A proposito di: ', 'About: ') + '<a href="' + esc(productUrl(piece.handle)) + '" class="font-display text-base underline">' + esc(tr(piece.title)) + '</a>';
      $('[data-appointment-note]', contact).hidden = topic !== 'appointment';
      leadForm($('[data-form]', contact), {
        kind: KIND[topic], handle: piece && piece.handle, extras: EXTRAS[topic], context: { Argomento: LABEL[topic] },
        defaults: piece ? { message: t('A proposito di "' + tr(piece.title) + '": ', 'About "' + tr(piece.title) + '": ') } : undefined,
        messageLabel: t('Messaggio', 'Message'),
        messageRequired: topic === 'other' || topic === 'press' || topic === 'order',
        submitLabel: topic === 'video' || topic === 'appointment' ? t("Richiedi l'appuntamento", 'Request the appointment') : t('Invia il messaggio', 'Send the message'),
        successTitle: t('Grazie, abbiamo ricevuto il messaggio', 'Thank you, we have your message'),
        successBody: topic === 'appointment' ? t('Ti scriviamo per confermare luogo, giorno e ora.', 'We will write to confirm the place, day and time.')
          : topic === 'video' ? t('Ti scriviamo per confermare giorno e ora della videochiamata.', 'We will write to confirm the day and time of the video call.')
            : t('Ti rispondiamo personalmente, al più presto.', 'We will answer you personally, as soon as we can.')
      });
    };
    contact.addEventListener('click', function (e) {
      var b = e.target.closest('[data-topic]');
      if (b) { setParams({ topic: b.getAttribute('data-topic') }); renderContact(); }
    });
    renderContact();
  }

  // "From €320" under each line (our story): the lowest price in stock.
  $$('[data-vn-from]').forEach(function (el) {
    var line = el.getAttribute('data-vn-from');
    var prices = available.filter(function (p) { return p.line === line; }).map(function (p) { return p.price; });
    el.textContent = prices.length ? t('Da ' + eur(Math.min.apply(null, prices)), 'From ' + eur(Math.min.apply(null, prices))) : t('Trova un pezzo simile', 'Find something similar');
  });

  // ——— Newsletter pop-up (Moses, 2 Jan 2027: "make it come in 3 seconds every session for everyone"): 3 seconds
  // into every visit, for every visitor, also those who signed up before. A visit starts when someone arrives from
  // outside the site (a link, a search, the address typed), in a new tab, or after 30 minutes away; moving between
  // pages or reloading within a visit does not show it again. ———
  (function () {
    if (!popupEl) return;
    var show = true;
    try {
      var navEntry = (window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
      var ref = ''; try { ref = document.referrer ? new URL(document.referrer).host : ''; } catch (e2) { ref = ''; }
      var arrived = ref !== location.host && navEntry.type !== 'reload' && navEntry.type !== 'back_forward';
      var seenHere = !!window.sessionStorage.getItem('vn.popup.seen');
      var away = Date.now() - Number(window.localStorage.getItem('vn.popup.at') || 0) > 30 * 60e3;
      show = arrived || !seenHere || away;
    } catch (e) { show = true; }
    if (!show) return;
    // It never opens in the middle of a scroll, nor right after a panel closes: it waits until the visitor
    // has stopped scrolling for a moment (1.5 seconds) and no panel has been open for 3 seconds.
    var fired = false, timer, lastScroll = 0;
    var fire = function () {
      if (fired) return;
      var now = Date.now(), wait = Math.max(lastScroll + 1500 - now, panelClosedAt + 3000 - now);
      if (openLayer || wait > 0) { clearTimeout(timer); timer = setTimeout(fire, openLayer ? 2000 : wait + 50); return; }
      fired = true;
      clearTimeout(timer);
      try { window.sessionStorage.setItem('vn.popup.seen', '1'); window.localStorage.setItem('vn.popup.at', String(Date.now())); } catch (e) { /* ignore */ }
      open(popupEl);
    };
    timer = setTimeout(fire, 3000); // 3 seconds in (Moses, 2 Jan 2027)
    // The homepage and Our Story move with the wheel, a swipe or the arrow keys, not by scrolling: that counts too.
    var moved = function () { lastScroll = Date.now(); };
    window.addEventListener('wheel', moved, { passive: true });
    window.addEventListener('touchmove', moved, { passive: true });
    document.addEventListener('keydown', moved);
    window.addEventListener('scroll', function () {
      lastScroll = Date.now();
      var h = document.documentElement;
      if (!fired && h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) > 0.6) { clearTimeout(timer); timer = setTimeout(fire, 1550); }
    }, { passive: true });
    document.addEventListener('mouseleave', function (e) { if (e.clientY <= 0 && window.innerWidth >= 1024) fire(); });
  })();

  // ——— start ———
  renderCounts();
  renderWishes();
  checkImages();
  fetchCart();
  window.VNTheme = { products: PRODUCTS, openCart: openCart, notice: notice, leadForm: leadForm, t: t };
})();
