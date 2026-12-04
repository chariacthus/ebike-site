/*!
 * TREKON — core: language, currency, layout, cart, forms, lightbox
 */
(function () {
  'use strict';

  var CFG = window.TREKON_CONFIG;
  var CAT = window.TREKON_CATALOG;
  var REV = window.TREKON_REVIEWS;
  var STR = window.TREKON_I18N;
  var BOOT = window.TREKON_BOOT || { lang: 'da', currency: 'DKK', country: 'DK', inEU: true };

  var T = window.Trekon = {
    cfg: CFG, cat: CAT, rev: REV,
    state: { lang: BOOT.lang, currency: BOOT.currency, country: BOOT.country, inEU: BOOT.inEU },
    pages: {}
  };

  /* ───────────────────────── Storage ───────────────────────── */
  var store = {
    get: function (k, fallback) { try { var v = localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    raw: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  T.store = store;

  /* ───────────────────────── Text helpers ───────────────────────── */
  /* Languages. Danish and English are written by hand (i18n.js / catalog.js).
     Swedish, German and Polish come from assets/js/lang/<code>.js: a map from
     the English text to the translation. Anything missing falls back to English. */
  T.langs = [
    { code: 'da', name: 'Dansk', short: 'DA', locale: 'da-DK' },
    { code: 'en', name: 'English', short: 'EN', locale: 'en-GB' },
    { code: 'sv', name: 'Svenska', short: 'SV', locale: 'sv-SE' },
    { code: 'de', name: 'Deutsch', short: 'DE', locale: 'de-DE' },
    { code: 'pl', name: 'Polski', short: 'PL', locale: 'pl-PL' }
  ];
  T.locale = function () { for (var i = 0; i < T.langs.length; i++) if (T.langs[i].code === T.state.lang) return T.langs[i].locale; return 'en-GB'; };
  // Translate an English source string into the current language (sv/de/pl)
  T.tx = function (en, lang) {
    lang = lang || T.state.lang;
    var map = window.TREKON_TX && window.TREKON_TX[lang];
    return (map && map[en] != null) ? map[en] : en;
  };
  T.t = function (key, vars) {
    var lang = T.state.lang;
    var s = STR[lang] && STR[lang][key];
    if (s === undefined) s = STR.en[key] !== undefined ? T.tx(STR.en[key]) : (STR.da[key] !== undefined ? STR.da[key] : key);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  };
  // Pick the right language from {da, en} objects (strings pass through)
  T.L = function (v) {
    if (v == null) return '';
    if (typeof v === 'object' && !Array.isArray(v) && ('da' in v || 'en' in v)) {
      var lang = T.state.lang;
      if (v[lang] != null) return v[lang];
      if (v.en != null) return Array.isArray(v.en) ? v.en.map(function (x) { return T.tx(x); }) : T.tx(v.en);
      return v.da;
    }
    return v;
  };
  T.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  T.num = function (n, digits) {
    return new Intl.NumberFormat(T.locale(), { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 }).format(n);
  };
  // Swap decimal comma/point inside spec strings like "34,8 kg" for English visitors
  T.dec = function (s) { return T.state.lang === 'en' ? String(s).replace(/(\d),(\d)/g, '$1.$2') : String(s).replace(/(\d)\.(\d)/g, '$1,$2'); };

  /* ───────────────────────── Money ───────────────────────── */
  var LOCALES = { DKK: 'da-DK', SEK: 'sv-SE', PLN: 'pl-PL', USD: 'en-US' };
  T.money = function (amount, cur) {
    cur = cur || T.state.currency;
    var loc = LOCALES[cur] || ({ da: 'da-DK', sv: 'sv-SE', de: 'de-DE', pl: 'pl-PL' }[T.state.lang] || 'en-IE');
    try {
      return new Intl.NumberFormat(loc, { style: 'currency', currency: cur, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
    } catch (e) { return amount + ' ' + cur; }
  };
  T.price = function (prices, cur) { cur = cur || T.state.currency; return T.money(prices[cur] != null ? prices[cur] : prices.EUR, prices[cur] != null ? cur : 'EUR'); };

  /* ───────────────────────── Paths ───────────────────────── */
  T.url = function (slug) { return 'cykel.html?m=' + encodeURIComponent(slug); };
  T.img = function (slug, src, size) { return 'assets/img/bikes/' + slug + '/' + src + '-' + (size || 1600) + '.webp'; };
  T.srcset = function (slug, src) { return T.img(slug, src, 560) + ' 560w, ' + T.img(slug, src, 1600) + ' 1600w'; };

  /* ───────────────────────── Icons ───────────────────────── */
  var P = {
    bag: '<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    chevL: '<path d="m15 6-6 6 6 6"/>',
    truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.7"/><circle cx="17.5" cy="17.5" r="1.7"/>',
    undo: '<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="m8 5-4 4 4 4"/>',
    shield: '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    checkc: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
    phone: '<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6l1-7Z"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    translate: '<path d="M4 5h9M8.5 3v2M6 5c.6 3.5 2.8 6 6 7.5M11 5c-.7 3.6-3 6.6-7 8.5"/><path d="m13 21 4-10 4 10M14.5 17.5h5"/>',
    euro: '<path d="M17 6.5A7 7 0 1 0 17 17.5"/><path d="M4 10.5h9M4 13.5h9"/>',
    leaf: '<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15Z"/><path d="M5 19 13 11"/>'
  };
  T.icon = function (name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  };
  var STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 1.6l2.6 5.5 6 .7-4.4 4.1 1.1 5.9L10 14.9l-5.3 2.9 1.1-5.9L1.4 7.8l6-.7z"/></svg>';
  T.stars = function (rating, cls) {
    var pct = Math.max(0, Math.min(100, rating / 5 * 100));
    var five = STAR + STAR + STAR + STAR + STAR;
    var label = T.num(rating, 1) + ' ' + T.t('reviews.of');
    return '<span class="stars ' + (cls || '') + '" role="img" aria-label="' + label + '"><span class="stars__bg">' + five + '</span><span class="stars__fg" style="width:' + pct.toFixed(1) + '%">' + five + '</span></span>';
  };
  T.starIcon = STAR;

  /* Payment marks (neutral, readable at small size) */
  var PAY = {
    mobilepay: '<svg viewBox="0 0 70 18" aria-label="MobilePay" role="img"><rect width="70" height="18" rx="4" fill="#5A78FF"/><text x="35" y="12.6" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="10" fill="#fff">MobilePay</text></svg>',
    visa: '<svg viewBox="0 0 40 14" aria-label="Visa" role="img"><text x="20" y="12" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-style="italic" font-size="13.5" fill="#1A1F71" letter-spacing=".4">VISA</text></svg>',
    mastercard: '<svg viewBox="0 0 32 20" aria-label="Mastercard" role="img"><circle cx="12" cy="10" r="8" fill="#EB001B"/><circle cx="20" cy="10" r="8" fill="#F79E1B"/><path d="M16 3.07A8 8 0 0 1 16 16.93 8 8 0 0 1 16 3.07Z" fill="#FF5F00"/></svg>',
    dankort: '<svg viewBox="0 0 52 16" aria-label="Dankort" role="img"><rect width="52" height="16" rx="3" fill="#ED1C24"/><text x="26" y="11.6" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="9.5" fill="#fff">Dankort</text></svg>',
    klarna: '<svg viewBox="0 0 52 18" aria-label="Klarna" role="img"><rect width="52" height="18" rx="9" fill="#FFB3C7"/><text x="26" y="12.6" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="10" fill="#0B051D">Klarna.</text></svg>',
    applepay: '<svg viewBox="0 0 50 16" aria-label="Apple Pay" role="img"><text x="25" y="12" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="600" font-size="10.5" fill="#000">Apple Pay</text></svg>',
    googlepay: '<svg viewBox="0 0 54 16" aria-label="Google Pay" role="img"><text x="27" y="12" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="600" font-size="10.5" fill="#3C4043"><tspan fill="#4285F4">G</tspan><tspan fill="#3C4043">oogle Pay</tspan></text></svg>'
  };
  T.paymarks = function (light) {
    return '<div class="paymarks' + (light ? ' paymarks--light' : '') + '">' + CFG.payments.methods.map(function (m) { return '<span class="paymark">' + PAY[m] + '</span>'; }).join('') + '</div>';
  };

  /* ───────────────────────── Reviews helpers ───────────────────────── */
  T.ratingLine = function (slug, opts) {
    var s = slug ? REV.productStats(slug) : REV.stats();
    var n = s.count;
    return '<span class="rating">' + T.stars(s.avg, opts && opts.lg ? 'stars--lg' : '') + '<b>' + T.num(s.avg, 1) + '</b><span>(' + n + ' ' + (n === 1 ? T.t('review') : T.t('reviews')) + ')</span></span>';
  };

  T.reviewHTML = function (r, opts) {
    opts = opts || {};
    var p = CAT.bySlug(r.p);
    var showOriginal = T.state.lang === r.lang || opts.original;
    var translated = T.state.lang === 'da' ? r.da : T.tx(r.text);
    if (translated === r.text) showOriginal = true; // no translation available
    var text = showOriginal ? r.text : translated;
    var tr = '';
    if (T.state.lang !== r.lang && translated !== r.text) {
      tr = '<div class="review__tr">' + (showOriginal
        ? '<span>' + T.icon('translate') + T.t('reviews.showingOriginal') + '</span><button type="button" data-action="review-tr" data-id="' + r.id + '">' + T.t('reviews.showTranslation') + '</button>'
        : '<span>' + T.icon('translate') + T.t('reviews.translated') + '</span><button type="button" data-action="review-tr" data-id="' + r.id + '">' + T.t('reviews.showOriginal') + '</button>') + '</div>';
    }
    return '<article class="review' + (opts.line ? ' review--line' : '') + '" data-review="' + r.id + '"' + (showOriginal && T.state.lang !== r.lang ? ' lang="en"' : '') + '>' +
      '<div class="review__head">' + T.stars(r.r) + '<span class="label">' + T.num(r.r, 0) + '/5</span></div>' +
      '<p class="review__text">' + T.esc(text) + '</p>' +
      '<div class="review__foot"><div class="review__who"><span class="verified">' + T.icon('checkc') + T.t('reviews.verified') + '</span>' +
      (opts.hideProduct ? '' : '<a class="review__product" href="' + T.url(r.p) + '">' + T.esc(p ? p.name : r.p) + '</a>') + '</div>' + tr + '</div>' +
      '</article>';
  };
  // Toggle a single review between translation and original
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-action="review-tr"]');
    if (!b) return;
    var id = +b.getAttribute('data-id');
    var card = b.closest('[data-review]');
    var r = REV.reviews.filter(function (x) { return x.id === id; })[0];
    if (!card || !r) return;
    var showingOriginal = card.getAttribute('lang') === 'en';
    var wrap = document.createElement('div');
    wrap.innerHTML = T.reviewHTML(r, { original: !showingOriginal, line: card.classList.contains('review--line'), hideProduct: !card.querySelector('.review__product') });
    card.replaceWith(wrap.firstChild);
  });

  /* ───────────────────────── Product card ───────────────────────── */
  T.cardHTML = function (p, opts) {
    opts = opts || {};
    var fp = CAT.fromPrice(p);
    var colors = (p.options || []).filter(function (o) { return o.id === 'color'; })[0];
    var a = p.cardImages[0], b = p.cardImages[1];
    var stats = REV.productStats(p.slug);
    var sold = p.stock <= 0;
    return '<article class="card reveal" data-cat="' + p.category + '">' +
      '<div class="card__media" style="--s:' + (p.cardScale || 1) + '">' +
        '<img class="main' + (b ? ' has-alt' : '') + '" src="' + T.img(p.slug, a, 1600) + '" srcset="' + T.srcset(p.slug, a) + '" sizes="(max-width: 600px) 100vw, (max-width: 1060px) 50vw, 33vw" alt="' + T.esc(p.name) + '" loading="' + (opts.eager ? 'eager' : 'lazy') + '" decoding="async">' +
        (b ? '<img class="alt" src="' + T.img(p.slug, b, 1600) + '" srcset="' + T.srcset(p.slug, b) + '" sizes="(max-width: 600px) 100vw, (max-width: 1060px) 50vw, 33vw" alt="" loading="lazy" decoding="async">' : '') +
        '<div class="card__badges">' + (sold ? '<span class="pill pill--soldout"><span class="dot"></span>' + T.t('soldout') + '</span>' : '<span class="pill pill--soft">' + T.t('instock') + '</span>') +
        '<span class="card__brand">' + T.esc(p.brand) + '</span></div>' +
      '</div>' +
      '<div class="card__body">' +
        '<div class="label">' + T.esc(T.L(CAT.categories[p.category])) + '</div>' +
        '<h3 class="card__name"><a href="' + T.url(p.slug) + '" aria-label="' + T.esc(T.t('card.view', { name: p.name })) + '">' + T.esc(p.name) + '</a></h3>' +
        '<p class="card__specs">' + T.esc(T.L(p.cardSpecs)) + '</p>' +
        (stats.count ? T.ratingLine(p.slug) : '') +
        '<div class="card__foot"><span class="card__price">' + (fp.multiple ? '<small>' + T.t('from') + '</small>' : '') + T.price(fp.prices) + '</span>' +
        (colors ? '<span class="swatches" aria-hidden="true">' + colors.values.map(function (v) { return '<span class="swatch" style="background:' + v.swatch + '"></span>'; }).join('') + '</span>' : '') +
        '</div>' +
      '</div>' +
    '</article>';
  };

  T.signupTileHTML = function () {
    return '<aside class="tile reveal"><div><span class="label">' + T.t('tile.label') + '</span><h3 class="h3">' + T.t('tile.title') + '</h3><p>' + T.t('tile.text') + '</p></div>' +
      '<div>' + T.notifyFormHTML('newsletter', '', true) + '</div><span class="tile__mark" aria-hidden="true">T</span></aside>';
  };

  /* ───────────────────────── Forms ───────────────────────── */
  T.notifyFormHTML = function (formName, product, dark) {
    var id = 'f' + Math.random().toString(36).slice(2, 8);
    return '<form class="notify" data-notify-form="' + formName + '" data-product="' + T.esc(product || '') + '" novalidate>' +
      '<div class="inline-form' + (dark ? ' inline-form--dark' : '') + '">' +
      '<label class="sr-only" for="' + id + '">' + T.t('stock.email') + '</label>' +
      '<input class="input" id="' + id + '" type="email" name="email" autocomplete="email" required placeholder="' + T.t('stock.email') + '">' +
      '<input type="text" name="bot-field" tabindex="-1" autocomplete="off" class="sr-only" aria-hidden="true">' +
      '<button class="btn ' + (dark ? 'btn--light' : 'btn--primary') + '" type="submit">' + T.icon('bell') + T.t('stock.cta') + '</button></div>' +
      '<p class="field__error" role="alert" hidden></p>' +
      '<p class="form-note" style="margin-top:10px">' + T.t('stock.consent') + '</p>' +
      '</form>';
  };

  T.submitForm = function (name, data) {
    var body = new URLSearchParams(Object.assign({ 'form-name': name }, data)).toString();
    return fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res; });
  };
  T.mailto = function (subject, body) {
    return 'mailto:' + CFG.company.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body || '');
  };
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  T.validEmail = function (v) { return EMAIL_RE.test(String(v || '').trim()); };

  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-notify-form]');
    if (!form) return;
    e.preventDefault();
    var input = form.querySelector('input[type="email"]');
    var err = form.querySelector('.field__error');
    var email = (input.value || '').trim();
    if (form.querySelector('[name="bot-field"]').value) return;
    if (!T.validEmail(email)) {
      input.setAttribute('aria-invalid', 'true'); err.hidden = false; err.textContent = T.t('form.invalidEmail'); input.focus(); return;
    }
    input.removeAttribute('aria-invalid'); err.hidden = true;
    var name = form.getAttribute('data-notify-form');
    var product = form.getAttribute('data-product') || '';
    var p = product ? CAT.bySlug(product) : null;
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    T.submitForm(name, { email: email, product: p ? p.name : '', language: T.state.lang, currency: T.state.currency })
      .then(function () {
        form.innerHTML = '<div class="stockbox__ok">' + T.icon('checkc') + '<span>' + T.esc(T.t('stock.ok', { name: p ? p.name : (T.state.lang === 'da' ? 'cyklerne' : 'our bikes') })) + '</span></div>';
      })
      .catch(function () {
        btn.disabled = false;
        var subject = (T.state.lang === 'da' ? 'Giv mig besked: ' : 'Notify me: ') + (p ? p.name : 'Trekon restock');
        err.hidden = false;
        err.innerHTML = T.t('form.fail', { mailto: T.mailto(subject, email) });
      });
  });

  /* ───────────────────────── Cart ───────────────────────── */
  var CART_KEY = 'trekon.cart';
  T.cart = {
    items: function () { var c = store.get(CART_KEY, []); return Array.isArray(c) ? c.filter(function (i) { return CAT.bySlug(i.slug); }) : []; },
    save: function (items) { store.set(CART_KEY, items); T.renderCartCount(); },
    count: function () { return T.cart.items().reduce(function (n, i) { return n + i.qty; }, 0); },
    add: function (slug, sel, qty) {
      var p = CAT.bySlug(slug);
      if (!p || p.stock <= 0) return false; // sold out — never added
      var items = T.cart.items();
      var key = slug + '|' + JSON.stringify(sel || {});
      var found = items.filter(function (i) { return i.key === key; })[0];
      if (found) found.qty = Math.min(p.stock, found.qty + (qty || 1));
      else items.push({ key: key, slug: slug, sel: sel || {}, qty: Math.min(p.stock, qty || 1) });
      T.cart.save(items);
      return true;
    },
    setQty: function (key, qty) {
      var items = T.cart.items();
      items.forEach(function (i) { if (i.key === key) { var p = CAT.bySlug(i.slug); i.qty = Math.max(1, Math.min(p.stock, qty)); } });
      T.cart.save(items.filter(function (i) { return i.qty > 0; }));
    },
    remove: function (key) { T.cart.save(T.cart.items().filter(function (i) { return i.key !== key; })); },
    clear: function () { T.cart.save([]); },
    lineTotal: function (i, cur) { var p = CAT.bySlug(i.slug); var pr = CAT.priceFor(p, i.sel); return (pr[cur] != null ? pr[cur] : pr.EUR) * i.qty; },
    subtotal: function (cur, items) { return (items || T.cart.items()).reduce(function (s, i) { return s + T.cart.lineTotal(i, cur); }, 0); }
  };
  T.selLabel = function (p, sel) {
    var parts = [];
    (p.options || []).forEach(function (o) {
      o.values.forEach(function (v) { if (sel && sel[o.id] === v.id) parts.push(T.L(v.label)); });
    });
    return parts.join(' · ');
  };

  T.renderCartCount = function () {
    var n = T.cart.count();
    document.querySelectorAll('[data-cart-count]').forEach(function (el) { el.textContent = n; el.hidden = n === 0; });
  };

  /* ───────────────────────── Layout: header / footer / drawer ───────────────────────── */
  var NAV = [
    { href: 'elcykler.html', key: 'nav.bikes', page: 'shop' },
    { href: 'anmeldelser.html', key: 'nav.reviews', page: 'reviews' },
    { href: 'om-trekon.html', key: 'nav.about', page: 'about' },
    { href: 'kundeservice.html', key: 'nav.service', page: 'service' }
  ];
  function currentPage() { return document.body.getAttribute('data-page') || ''; }

  function prefsHTML() {
    return '<label class="cur cur--lang">' + T.icon('globe') + '<span class="sr-only">' + T.t('pref.lang') + '</span><select data-lang-select>' +
      T.langs.map(function (l) { return '<option value="' + l.code + '" lang="' + l.code + '"' + (l.code === T.state.lang ? ' selected' : '') + '>' + l.short + ' · ' + l.name + '</option>'; }).join('') +
      '</select></label>' +
      '<label class="cur"><span class="sr-only">' + T.t('pref.currency') + '</span><select data-currency-select>' +
      CAT.currencies.map(function (c) { return '<option value="' + c + '"' + (c === T.state.currency ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
      '</select></label>';
  }

  T.renderHeader = function () {
    var page = currentPage();
    var bar = T.state.inEU
      ? '<div class="topbar"><div class="wrap">' +
          '<span class="topbar__item">' + T.icon('truck') + T.t('bar.ship') + '</span><span class="topbar__sep"></span>' +
          '<span class="topbar__item">' + T.icon('shield') + T.t('bar.guarantee') + '</span><span class="topbar__sep"></span>' +
          '<span class="topbar__item">' + T.icon('undo') + T.t('bar.withdraw') + '</span><span class="topbar__sep"></span>' +
          '<span class="topbar__item">' + T.icon('lock') + T.t('bar.pay') + '</span></div></div>'
      : '<div class="topbar topbar--warn"><div class="wrap"><span class="topbar__item">' + T.icon('globe') + T.t('bar.noneu') + '</span></div></div>';
    var html =
      '<div data-layout="header">' +
      '<a class="skip-link" href="#main">' + T.t('skip') + '</a>' + bar +
      '</div>' +
      '<header class="header" data-layout="header-bar"><div class="wrap header__inner">' +
        '<button class="tool burger" type="button" data-action="menu-open" aria-label="' + T.t('nav.menu') + '" aria-expanded="false" aria-controls="mnav">' + T.icon('menu') + '</button>' +
        '<a class="logo" href="index.html" aria-label="Trekon – ' + T.t('nav.home') + '"><span class="logo__word">TREKON</span><span class="logo__sub">eBikes · Danmark</span></a>' +
        '<nav class="header__nav" aria-label="Hovedmenu">' + NAV.map(function (n) {
          return '<a href="' + n.href + '"' + (page === n.page ? ' aria-current="page"' : '') + '>' + T.t(n.key) + '</a>';
        }).join('') + '</nav>' +
        '<div class="header__tools">' + prefsHTML() +
          '<button class="tool" type="button" data-action="cart-open" aria-label="' + T.t('cart.open') + '">' + T.icon('bag') + '<span class="tool__count" data-cart-count hidden>0</span></button>' +
        '</div>' +
      '</div></header>';

    var old = document.querySelectorAll('[data-layout="header"], [data-layout="header-bar"]');
    var anchor = old[0] || document.getElementById('site-header');
    var tmp = document.createElement('div'); tmp.innerHTML = html;
    var frag = document.createDocumentFragment();
    while (tmp.firstChild) frag.appendChild(tmp.firstChild);
    if (anchor) { anchor.parentNode.insertBefore(frag, anchor); }
    else document.body.insertBefore(frag, document.body.firstChild);
    old.forEach(function (el) { el.remove(); });
    var ph = document.getElementById('site-header');
    if (ph) ph.remove();

    // Mobile menu
    var m = document.getElementById('mnav');
    if (m) m.remove();
    var mnav = document.createElement('div');
    mnav.className = 'mnav'; mnav.id = 'mnav';
    mnav.innerHTML = '<div class="mnav__scrim" data-action="menu-close"></div>' +
      '<div class="mnav__panel" role="dialog" aria-modal="true" aria-label="' + T.t('nav.menu') + '">' +
        '<div class="mnav__top"><a class="logo" href="index.html"><span class="logo__word">TREKON</span><span class="logo__sub">eBikes · Danmark</span></a>' +
        '<button class="tool" type="button" data-action="menu-close" aria-label="' + T.t('nav.close') + '">' + T.icon('close') + '</button></div>' +
        '<nav class="mnav__links">' + NAV.map(function (n) { return '<a href="' + n.href + '">' + T.t(n.key) + T.icon('arrow') + '</a>'; }).join('') + '</nav>' +
        '<div class="mnav__prefs">' + prefsHTML() + '</div>' +
      '</div>';
    document.body.appendChild(mnav);
    T.renderCartCount();
    onScroll();
  };

  // Company details from config.js; values still marked [UDFYLD] are shown as a clear to-do
  T.co = function (v) {
    v = String(v == null ? '' : v);
    return /^\[/.test(v) ? '<span class="todo" title="config.js">' + T.esc(v.replace(/^\[(UDFYLD|FILL IN):\s*/, '').replace(/\]$/, '')) + '</span>' : T.esc(v);
  };
  T.renderFooter = function () {
    var c = CFG.company;
    var el = document.querySelector('[data-layout="footer"]') || document.getElementById('site-footer');
    if (!el) return;
    var html = '<footer class="footer" data-layout="footer"><div class="wrap">' +
      '<div class="footer__grid">' +
        '<div class="footer__brand"><a class="logo logo--light" href="index.html"><span class="logo__word" style="color:#F3F2EE">TREKON</span><span class="logo__sub">eBikes · Danmark</span></a><p>' + T.t('footer.tagline') + '</p></div>' +
        '<div><h4>' + T.t('footer.shop') + '</h4><ul>' + CAT.products.map(function (p) { return '<li><a href="' + T.url(p.slug) + '">' + T.esc(p.name) + '</a></li>'; }).join('') + '</ul></div>' +
        '<div><h4>' + T.t('footer.help') + '</h4><ul>' +
          '<li><a href="kundeservice.html#kontakt">' + T.t('footer.contact') + '</a></li>' +
          '<li><a href="kundeservice.html#faq">' + T.t('footer.faq') + '</a></li>' +
          '<li><a href="handelsbetingelser.html#levering">' + T.t('footer.shipping') + '</a></li>' +
          '<li><a href="fortrydelsesret.html">' + T.t('footer.returns') + '</a></li>' +
          '<li><a href="handelsbetingelser.html#reklamation">' + T.t('footer.complaints') + '</a></li>' +
          '<li><a href="anmeldelser.html">' + T.t('nav.reviews') + '</a></li></ul></div>' +
        '<div><h4>' + T.t('footer.legal') + '</h4><ul>' +
          '<li><a href="handelsbetingelser.html">' + T.t('footer.terms') + '</a></li>' +
          '<li><a href="fortrydelsesret.html">' + T.t('footer.returns') + '</a></li>' +
          '<li><a href="fortrydelsesret.html#formular">' + T.t('footer.withdrawForm') + '</a></li>' +
          '<li><a href="privatlivspolitik.html">' + T.t('footer.privacy') + '</a></li>' +
          '<li><a href="privatlivspolitik.html#cookies">' + T.t('footer.cookies') + '</a></li></ul></div>' +
        '<div class="footer__contact"><h4>' + T.t('footer.company') + '</h4><address>' +
          '<span>' + T.co(c.legalName) + '</span>' +
          '<span>' + T.co(c.address) + '</span>' +
          '<span>' + T.co(c.postcode) + ' ' + T.co(c.city) + ', ' + T.esc(T.L(c.country)) + '</span>' +
          '<span>' + T.t('footer.cvr') + ': ' + T.co(c.cvr) + '</span>' +
          '<a href="mailto:' + T.esc(c.email) + '">' + T.esc(c.email) + '</a>' +
          '<span>' + T.co(c.phone) + '</span></address></div>' +
      '</div>' +
      '<div class="footer__pay"><span class="small">' + T.t('footer.payWith') + '</span>' + T.paymarks() + '</div>' +
      '<div class="footer__bottom"><span>© ' + new Date().getFullYear() + ' ' + T.esc(c.brand) + ' · trekonbikes.eu · ' + T.t('footer.rights') + ' ' + T.t('footer.euOnly') + '</span>' +
        '<span class="prefs">' + prefsHTML() + '</span></div>' +
      '</div><div class="footer__wordmark" aria-hidden="true">TREKON</div></footer>';
    var tmp = document.createElement('div'); tmp.innerHTML = html;
    el.replaceWith(tmp.firstChild);
  };

  /* Drawer */
  T.renderDrawer = function () {
    var d = document.getElementById('cart-drawer');
    if (!d) {
      d = document.createElement('div');
      d.className = 'drawer'; d.id = 'cart-drawer';
      document.body.appendChild(d);
    }
    var items = T.cart.items();
    var cur = T.state.currency;
    var body;
    if (!items.length) {
      body = '<div class="drawer__empty"><span class="label">' + T.t('cart.title') + '</span><h2 class="h3">' + T.t('cart.empty') + '</h2><p>' + T.t('cart.emptyText') + '</p>' +
        '<a class="btn btn--primary" href="elcykler.html">' + T.t('cart.browse') + T.icon('arrow', 'arrow') + '</a>' +
        '<div class="drawer__suggest">' + CAT.products.slice(0, 3).map(function (p) {
          return '<a class="mini" href="' + T.url(p.slug) + '"><span class="mini__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt="" loading="lazy"></span>' +
            '<span><span class="mini__name">' + T.esc(p.name) + '</span><span class="mini__meta" style="display:block">' + T.t('soldout') + '</span></span><span class="mini__price">' + T.price(CAT.fromPrice(p).prices) + '</span></a>';
        }).join('') + '</div></div>';
    } else {
      body = items.map(function (i) {
        var p = CAT.bySlug(i.slug);
        return '<div class="line-item"><span class="line-item__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt=""></span>' +
          '<div><div class="mini__name">' + T.esc(p.name) + '</div><div class="mini__meta">' + T.esc(T.selLabel(p, i.sel)) + '</div>' +
          '<div class="row" style="gap:0"><span class="qty"><button type="button" data-action="qty" data-key="' + T.esc(i.key) + '" data-d="-1" aria-label="−"' + (i.qty <= 1 ? ' disabled' : '') + '>−</button><span>' + i.qty + '</span>' +
          '<button type="button" data-action="qty" data-key="' + T.esc(i.key) + '" data-d="1" aria-label="+"' + (i.qty >= p.stock ? ' disabled' : '') + '>+</button></span>' +
          '<button class="line-item__remove" type="button" data-action="remove" data-key="' + T.esc(i.key) + '">' + T.t('cart.remove') + '</button></div></div>' +
          '<div class="mini__price">' + T.money(T.cart.lineTotal(i, cur), cur) + '</div></div>';
      }).join('');
    }
    var foot = items.length ? '<div class="drawer__foot"><div class="sumrow"><span>' + T.t('cart.subtotal') + '</span><span>' + T.money(T.cart.subtotal(cur), cur) + '</span></div>' +
      '<div class="sumrow"><span>' + T.t('cart.shipping') + '</span><span>' + T.t('cart.calc') + '</span></div>' +
      '<a class="btn btn--primary btn--block" href="checkout.html">' + T.icon('lock') + T.t('cart.checkout') + '</a><p class="tiny muted center">' + T.t('cart.vat') + '</p>' + T.paymarks(true) + '</div>' : '';
    d.innerHTML = '<div class="drawer__scrim" data-action="cart-close"></div><aside class="drawer__panel" role="dialog" aria-modal="true" aria-label="' + T.t('cart.title') + '">' +
      '<div class="drawer__head"><span class="h3">' + T.t('cart.title') + ' <span class="muted">(' + T.cart.count() + ')</span></span>' +
      '<button class="tool" type="button" data-action="cart-close" aria-label="' + T.t('nav.close') + '">' + T.icon('close') + '</button></div>' +
      '<div class="drawer__body">' + body + '</div>' + foot + '</aside>';
  };

  var lastFocus = null;
  function openLayer(el, focusSel) {
    lastFocus = document.activeElement;
    el.classList.add('is-open');
    document.documentElement.classList.add('no-scroll');
    var f = el.querySelector(focusSel || 'button, a');
    if (f) setTimeout(function () { f.focus(); }, 60);
  }
  function closeLayer(el) {
    if (!el) return;
    el.classList.remove('is-open');
    document.documentElement.classList.remove('no-scroll');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  T.openCart = function () { T.renderDrawer(); openLayer(document.getElementById('cart-drawer'), '.drawer__head button'); };
  T.closeCart = function () { closeLayer(document.getElementById('cart-drawer')); };

  /* Trap focus inside open dialogs */
  document.addEventListener('keydown', function (e) {
    var open = document.querySelector('.drawer.is-open, .mnav.is-open, .lightbox.is-open');
    if (!open) return;
    if (e.key === 'Escape') {
      if (open.classList.contains('lightbox')) T.lightbox.close(); else closeLayer(open);
      var b = document.querySelector('[data-action="menu-open"]'); if (b) b.setAttribute('aria-expanded', 'false');
      return;
    }
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call(open.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'), function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ───────────────────────── Global actions ───────────────────────── */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-action]');
    if (!a) return;
    var act = a.getAttribute('data-action');
    if (act === 'cart-open') { e.preventDefault(); T.openCart(); }
    else if (act === 'cart-close') { T.closeCart(); }
    else if (act === 'menu-open') { a.setAttribute('aria-expanded', 'true'); openLayer(document.getElementById('mnav'), '.mnav__top button'); }
    else if (act === 'menu-close') { closeLayer(document.getElementById('mnav')); var b = document.querySelector('[data-action="menu-open"]'); if (b) b.setAttribute('aria-expanded', 'false'); }
    else if (act === 'lang') { T.setLang(a.getAttribute('data-value')); }
    else if (act === 'qty') { var it = T.cart.items().filter(function (i) { return i.key === a.getAttribute('data-key'); })[0]; if (it) { T.cart.setQty(it.key, it.qty + (+a.getAttribute('data-d'))); T.renderDrawer(); T.emit('cart'); } }
    else if (act === 'remove') { T.cart.remove(a.getAttribute('data-key')); T.renderDrawer(); T.emit('cart'); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.matches('[data-currency-select]')) T.setCurrency(e.target.value);
    if (e.target.matches('[data-lang-select]')) T.setLang(e.target.value);
  });

  /* ───────────────────────── Events + refresh ───────────────────────── */
  var listeners = {};
  T.on = function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); };
  T.emit = function (ev, data) { (listeners[ev] || []).forEach(function (fn) { fn(data); }); };

  // Swedish, German and Polish translations load on demand (one small file each)
  T.loadLang = function (lang, cb) {
    if (lang === 'da' || lang === 'en' || (window.TREKON_TX && window.TREKON_TX[lang])) return cb();
    var id = 'lang-' + lang, s = document.getElementById(id), done = false;
    var fin = function () { if (!done) { done = true; cb(); } };
    if (!s) { s = document.createElement('script'); s.id = id; s.src = 'assets/js/lang/' + lang + '.js'; document.head.appendChild(s); }
    s.addEventListener('load', fin); s.addEventListener('error', fin);
    setTimeout(function () { if (window.TREKON_TX && window.TREKON_TX[lang]) fin(); }, 0);
    setTimeout(fin, 4000); // never block the page
  };
  T.setLang = function (lang) {
    if (!T.langs.some(function (l) { return l.code === lang; }) || lang === T.state.lang) return;
    T.loadLang(lang, function () {
      T.state.lang = lang;
      store.raw('trekon.lang', lang);
      document.documentElement.lang = lang;
      T.refresh();
      T.toast(T.t('toast.lang'));
    });
  };
  T.setCurrency = function (cur) {
    if (CAT.currencies.indexOf(cur) === -1 || cur === T.state.currency) return;
    T.state.currency = cur;
    store.raw('trekon.currency', cur);
    document.documentElement.setAttribute('data-currency', cur);
    T.refresh();
    T.toast(T.t('toast.cur', { cur: cur }));
  };

  T.refresh = function () {
    var menuOpen = document.querySelector('.mnav.is-open');
    T.renderHeader();
    T.renderFooter();
    if (document.querySelector('.drawer.is-open')) T.renderDrawer();
    var page = T.pages[currentPage()];
    if (page) page();
    applyStaticI18n();
    observeReveals();
    if (menuOpen) { var m = document.getElementById('mnav'); m.classList.add('is-open'); }
  };

  // Elements with data-i18n="key" (attributes: data-i18n-attr="placeholder")
  function applyStaticI18n() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = T.t(el.getAttribute('data-i18n'));
      var attr = el.getAttribute('data-i18n-attr');
      if (attr) el.setAttribute(attr, v); else el.innerHTML = v;
    });
    var titles = document.querySelector('meta[name="title-da"]');
    if (titles) {
      var t = document.querySelector('meta[name="title-' + T.state.lang + '"]');
      var en = document.querySelector('meta[name="title-en"]');
      if (t) document.title = t.getAttribute('content');
      else if (en) document.title = T.tx(en.getAttribute('content'));
    }
  }
  T.applyStaticI18n = applyStaticI18n;

  /* ───────────────────────── Toast ───────────────────────── */
  var toastTimer;
  T.toast = function (msg) {
    var el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.textContent = msg;
    requestAnimationFrame(function () { el.classList.add('is-visible'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 2400);
  };

  /* ───────────────────────── Lightbox ───────────────────────── */
  T.lightbox = (function () {
    var el, list = [], idx = 0, startX = null;
    function build() {
      el = document.createElement('div');
      el.className = 'lightbox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      document.body.appendChild(el);
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-lb]');
        if (!b) return;
        var a = b.getAttribute('data-lb');
        if (a === 'close') close(); else go(idx + (a === 'next' ? 1 : -1));
      });
      el.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
      el.addEventListener('touchend', function (e) {
        if (startX === null) return;
        var dx = e.changedTouches[0].clientX - startX; startX = null;
        if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
      });
      document.addEventListener('keydown', function (e) {
        if (!el.classList.contains('is-open')) return;
        if (e.key === 'ArrowRight') go(idx + 1);
        if (e.key === 'ArrowLeft') go(idx - 1);
      });
    }
    function render() {
      var it = list[idx];
      el.setAttribute('aria-label', it.alt || '');
      el.innerHTML = '<div class="lightbox__top"><span class="lightbox__count">' + String(idx + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0') + '</span>' +
        '<button class="tool" type="button" data-lb="close" aria-label="' + T.t('pdp.close') + '">' + T.icon('close') + '</button></div>' +
        '<div class="lightbox__stage"><img src="' + it.src + '" alt="' + T.esc(it.alt || '') + '">' +
        (list.length > 1 ? '<button class="lightbox__nav lightbox__nav--prev" type="button" data-lb="prev" aria-label="' + T.t('pdp.prev') + '">' + T.icon('chevL') + '</button>' +
        '<button class="lightbox__nav lightbox__nav--next" type="button" data-lb="next" aria-label="' + T.t('pdp.next') + '">' + T.icon('chev') + '</button>' : '') + '</div>';
    }
    function go(i) { idx = (i + list.length) % list.length; render(); T.emit('lightbox', idx); }
    function open(items, i) {
      if (!el) build();
      list = items; idx = i || 0; render();
      lastFocus = document.activeElement;
      el.classList.add('is-open'); document.documentElement.classList.add('no-scroll');
      var b = el.querySelector('[data-lb="close"]'); if (b) b.focus();
    }
    function close() {
      el.classList.remove('is-open'); document.documentElement.classList.remove('no-scroll');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    return { open: open, close: close };
  })();

  /* ───────────────────────── Scroll effects ───────────────────────── */
  function onScroll() {
    var h = document.querySelector('.header');
    if (h) h.classList.toggle('is-scrolled', window.scrollY > 4);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }) : null;
  function observeReveals() {
    document.querySelectorAll('.reveal:not(.is-in)').forEach(function (el) {
      if (io) io.observe(el); else el.classList.add('is-in');
    });
  }
  T.observeReveals = observeReveals;

  /* ───────────────────────── Boot ───────────────────────── */
  function init() {
    T.renderHeader();
    T.renderFooter();
    var page = T.pages[currentPage()];
    if (page) page();
    applyStaticI18n();
    observeReveals();
    T.renderCartCount();
    // Keep tabs in sync (cart changes in another tab)
    window.addEventListener('storage', function (e) { if (e.key === CART_KEY) { T.renderCartCount(); if (document.querySelector('.drawer.is-open')) T.renderDrawer(); } });
  }
  // Run after ALL deferred scripts (pages.js, checkout.js) have loaded
  T.ready = function (fn) {
    var done = false, run = function () { if (!done) { done = true; fn(); } };
    if (document.readyState === 'complete') run();
    else { document.addEventListener('DOMContentLoaded', run); window.addEventListener('load', run); }
  };
  T.ready(function () { T.loadLang(T.state.lang, init); });
})();
