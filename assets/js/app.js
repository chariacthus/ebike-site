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
    if (map && map[en] != null) return map[en];
    if (map && window.TREKON_TX_MISSES) window.TREKON_TX_MISSES[en] = 1; // only used by the translation check
    return en;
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

  /* ───────────────────────── Sale (julesalg) ─────────────────────────
     Prices switch by themselves when the campaign ends (catalog.js). */
  T.campaign = function () { return CAT.campaignActive() ? CAT.campaign : null; };
  T.campaignEnd = function () { return new Date(CAT.campaign.ends); };
  T.endDate = function () {
    try { return new Intl.DateTimeFormat(T.locale(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Copenhagen' }).format(T.campaignEnd()); }
    catch (e) { return T.campaignEnd().toDateString(); }
  };
  function timeLeft() {
    var ms = Math.max(0, T.campaignEnd().getTime() - Date.now());
    return { ms: ms, d: Math.floor(ms / 864e5), h: Math.floor(ms / 36e5) % 24, m: Math.floor(ms / 6e4) % 60, s: Math.floor(ms / 1e3) % 60 };
  }
  T.countdownText = function () {
    var l = timeLeft();
    return (l.d ? l.d + ' ' + T.t('cd.d') + ' ' : '') + l.h + ' ' + T.t('cd.h') + ' ' + l.m + ' ' + T.t('cd.m');
  };
  T.timeLeft = timeLeft;
  // Waves and the countdown boxes live in motion.js

  // Price now (+ the normal price after the sale). sel = selected options, or none for "from" prices.
  T.priceInfo = function (p, sel) {
    if (sel) return { prices: CAT.priceFor(p, sel), regular: CAT.regularPriceFor(p, sel), multiple: false, campaign: CAT.onCampaign(p) };
    return CAT.fromPrice(p);
  };
  // During the sale: the sale price big, "Spar …" in lime, and the real price the
  // bike goes back to after Christmas struck through and labelled as such.
  // (A struck-through price must be one we will actually charge: here it is the
  // price from 25 December, never an invented "before" price.)
  T.dealInfo = function (p, sel) {
    var info = T.priceInfo(p, sel);
    var cur = info.prices[T.state.currency] != null ? T.state.currency : 'EUR';
    var save = info.campaign ? info.regular[cur] - info.prices[cur] : 0;
    info.deal = save > 0;
    info.save = info.deal ? T.money(save, cur) : '';
    return info;
  };
  T.wasHTML = function (info, tag) {
    return info.deal ? '<' + (tag || 'span') + ' class="price__was">' + T.t('bw.was') + ' <s>' + (info.multiple ? T.t('from') + ' ' : '') + T.price(info.regular) + '</s></' + (tag || 'span') + '>' : '';
  };
  T.saveHTML = function (info, cls) {
    return info.deal ? '<span class="price__save' + (cls ? ' ' + cls : '') + '">' + T.t('bw.save', { amount: info.save }) + '</span>' : '';
  };
  T.priceBlock = function (p, sel, opts) {
    opts = opts || {};
    var info = T.dealInfo(p, sel);
    return '<div class="price' + (opts.cls ? ' ' + opts.cls : '') + (info.deal ? ' price--deal' : '') + '" data-price-block>' +
      '<span class="price__row"><span class="price__now"><span data-price>' + (info.multiple ? '<small>' + T.t('from') + '</small>' : '') + T.price(info.prices) + '</span></span>' +
      (opts.noSave ? '' : T.saveHTML(info)) + '</span>' + T.wasHTML(info) + '</div>';
  };

  /* ───────────────────────── Brand logos (official files in assets/img/brands) ───────────────────────── */
  var BRANDS = {
    ENGWE: { src: 'assets/img/brands/engwe.png', w: 470, h: 114 },
    Fiido: { src: 'assets/img/brands/fiido.png', w: 597, h: 120 },
    Himiway: { src: 'assets/img/brands/himiway.svg', w: 191, h: 29 }
  };
  T.brandLogo = function (brand, cls) {
    var b = BRANDS[brand];
    if (!b) return '<span class="' + (cls || '') + '">' + T.esc(brand) + '</span>';
    return '<img class="brandlogo brandlogo--' + brand.toLowerCase() + (cls ? ' ' + cls : '') + '" src="' + b.src + '" alt="' + T.esc(brand) + '" width="' + b.w + '" height="' + b.h + '" decoding="async">';
  };

  /* ───────────────────────── Trekon logo ("trekon." with the lime dot) ───────────────────────── */
  T.logoSVG = function () {
    return '<svg class="logo__svg" viewBox="0 2 368.1 80" aria-hidden="true" focusable="false"><g transform="translate(2,0)"><path fill="currentColor" d="M26.32 81.2Q20.80 81.2 17.16 79.58Q13.51 77.97 11.72 74.69Q9.94 71.42 9.94 66.52V38.95H2.06V27.29H10.48L13.67 11.93H25.95V27.29H37.41V38.95H25.95V63.37Q25.95 66.37 27.19 67.95Q28.43 69.54 31.83 69.54H37.41V79.48Q36.11 79.94 34.11 80.34Q32.11 80.74 30.03 80.97Q27.95 81.2 26.32 81.2Z M46.00 80.0V27.29H59.14L60.29 35.74H61.04Q62.26 32.91 64.16 30.72Q66.07 28.53 68.75 27.29Q71.43 26.05 74.75 26.05Q76.58 26.05 78.14 26.37Q79.70 26.69 80.68 27.11V40.86H74.74Q71.45 40.86 69.04 41.81Q66.63 42.77 65.07 44.60Q63.51 46.43 62.76 48.99Q62.01 51.54 62.01 54.72V80.0Z M114.50 81.2Q105.07 81.2 98.38 78.25Q91.68 75.31 88.13 69.20Q84.58 63.09 84.58 53.65Q84.58 44.29 88.09 38.20Q91.60 32.10 98.17 29.10Q104.74 26.09 113.94 26.09Q123.12 26.09 129.48 29.02Q135.85 31.94 139.14 37.91Q142.43 43.88 142.43 53.15V56.95H100.97Q101.13 61.32 102.61 64.28Q104.09 67.23 107.06 68.67Q110.03 70.11 114.53 70.11Q117.02 70.11 119.16 69.53Q121.31 68.95 122.92 67.83Q124.53 66.70 125.46 65.07Q126.38 63.44 126.44 61.36H142.34Q142.34 66.08 140.38 69.79Q138.41 73.50 134.74 76.03Q131.06 78.56 125.94 79.88Q120.81 81.2 114.50 81.2ZM101.09 47.80H125.80Q125.80 45.12 124.98 43.15Q124.15 41.17 122.63 39.84Q121.11 38.51 119.01 37.86Q116.91 37.22 114.33 37.22Q110.31 37.22 107.50 38.44Q104.68 39.65 103.12 42.00Q101.57 44.36 101.09 47.80Z M151.80 80.0V7.57H167.81V48.97L188.09 27.29H207.15L187.51 48.15L207.91 80.0H189.43L176.35 58.58L167.81 65.97V80.0Z M241.54 81.2Q232.24 81.2 225.60 78.18Q218.96 75.16 215.42 69.03Q211.88 62.91 211.88 53.63Q211.88 44.27 215.42 38.19Q218.96 32.10 225.60 29.10Q232.24 26.09 241.54 26.09Q250.88 26.09 257.51 29.10Q264.15 32.10 267.69 38.19Q271.23 44.27 271.23 53.63Q271.23 62.91 267.69 69.03Q264.15 75.16 257.51 78.18Q250.88 81.2 241.54 81.2ZM241.54 69.54Q246.14 69.54 249.10 67.85Q252.06 66.16 253.47 62.92Q254.87 59.67 254.87 55.05V52.25Q254.87 47.60 253.47 44.36Q252.06 41.11 249.10 39.43Q246.14 37.75 241.54 37.75Q236.94 37.75 234.00 39.43Q231.05 41.11 229.64 44.36Q228.24 47.60 228.24 52.25V55.05Q228.24 59.67 229.64 62.92Q231.05 66.16 234.00 67.85Q236.94 69.54 241.54 69.54Z M280.60 80.0V27.29H293.74L294.89 35.16H295.66Q297.86 32.14 300.81 30.13Q303.75 28.11 307.29 27.10Q310.83 26.09 314.66 26.09Q320.86 26.09 325.15 28.24Q329.45 30.39 331.71 34.78Q333.97 39.17 333.97 45.97V80.0H317.92V48.33Q317.92 45.82 317.28 44.02Q316.63 42.21 315.42 41.04Q314.21 39.87 312.44 39.30Q310.66 38.73 308.40 38.73Q305.08 38.73 302.41 40.23Q299.75 41.72 298.18 44.29Q296.61 46.87 296.61 50.23V80.0Z"/><rect x="348.1" y="65" width="15" height="15" rx="2" fill="#C8F03C"/></g></svg>';
  };
  T.logoHTML = function (extra) {
    return '<a class="logo' + (extra ? ' ' + extra : '') + '" href="index.html" aria-label="Trekon – ' + T.t('nav.home') + '">' + T.logoSVG() + '</a>';
  };

  /* ───────────────────────── Bike numbers (catalog.js → data) ───────────────────────── */
  T.METRICS = {
    rangeKm: { key: 'm.range', unit: 'km', better: 'high', get: function (p) { return p.data.rangeKmMax || p.data.rangeKm; } },
    torque: { key: 'm.torque', unit: 'Nm', better: 'high', get: function (p) { return p.data.torque; } },
    batteryWh: { key: 'm.battery', unit: 'Wh', better: 'high', get: function (p) { return p.data.batteryWhMax || p.data.batteryWh; } },
    weightKg: { key: 'm.weight', unit: 'kg', better: 'low', get: function (p) { return p.data.weightKg; } },
    maxLoadKg: { key: 'm.load', unit: 'kg', better: 'high', get: function (p) { return p.data.maxLoadKg; } },
    price: { key: 'm.price', better: 'low', get: function (p) { var pr = CAT.fromPrice(p).prices; return pr[T.state.currency] != null ? pr[T.state.currency] : pr.EUR; }, fmt: function (v) { return T.money(v); } }
  };
  T.fmtNum = function (v) { return T.num(v, v % 1 ? 1 : 0); };
  T.fmtMetric = function (id, v) {
    var m = T.METRICS[id];
    if (v == null) return '—';
    return m.fmt ? m.fmt(v) : T.fmtNum(v) + ' ' + m.unit;
  };
  // Display values for a bike (handles the M20's single / dual battery)
  T.specVals = function (p) {
    var d = p.data;
    return {
      torque: d.torque + ' Nm',
      battery: d.batteryWhMax ? T.fmtNum(d.batteryWh) + ' / ' + T.fmtNum(d.batteryWhMax) + ' Wh' : T.fmtNum(d.batteryWh) + ' Wh',
      range: (d.rangeKmMax ? d.rangeKm + ' / ' + d.rangeKmMax : d.rangeKmMin ? d.rangeKmMin + '–' + d.rangeKm : d.rangeKm) + ' km',
      weight: T.fmtNum(d.weightKg) + ' kg'
    };
  };
  T.cardSpecsHTML = function (p) {
    var v = T.specVals(p);
    return '<dl class="specgrid">' + [['m.torque', v.torque], ['m.battery', v.battery], ['m.range', v.range], ['m.weight', v.weight]].map(function (c) {
      return '<div><dt>' + T.t(c[0]) + '</dt><dd>' + T.esc(c[1]) + '</dd></div>';
    }).join('') + '</dl>';
  };

  /* ───────────────────────── Paths ───────────────────────── */
  T.url = function (slug) { return encodeURIComponent(slug) + '.html'; }; // one page per bike, e.g. engwe-m20.html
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
    chevD: '<path d="m6 9 6 6 6-6"/>',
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
  // Official acceptance marks (assets/img/pay/*.svg)
  var PAY = {
    mobilepay: ['mobilepay', 'MobilePay'], visa: ['visa', 'Visa'], mastercard: ['master', 'Mastercard'], dankort: ['dankort', 'Dankort'],
    klarna: ['klarna', 'Klarna'], applepay: ['apple_pay', 'Apple Pay'], googlepay: ['google_pay', 'Google Pay']
  };
  T.paymarks = function (light) {
    return '<ul class="paymarks' + (light ? ' paymarks--light' : '') + '" aria-label="' + T.t('footer.payWith') + '">' + CFG.payments.methods.filter(function (m) { return PAY[m]; }).map(function (m) {
      return '<li><img class="paymark" src="assets/img/pay/' + PAY[m][0] + '.svg" alt="' + PAY[m][1] + '" width="38" height="24" loading="lazy"></li>';
    }).join('') + '</ul>';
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
  // Reopen the Cookiebot consent dialog
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-action="cookie-renew"]')) return;
    if (window.Cookiebot && typeof window.Cookiebot.renew === 'function') window.Cookiebot.renew();
    else location.href = 'privatlivspolitik.html#cookies';
  });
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
  // Lineup maximum for a metric (bars are drawn against the strongest bike)
  var lineupMax = {};
  T.lineupMax = function (id) {
    if (lineupMax[id] == null) lineupMax[id] = Math.max.apply(null, CAT.products.map(function (p) { return T.METRICS[id].get(p) || 0; }));
    return lineupMax[id];
  };
  T.cardMetersHTML = function (p) {
    var v = T.specVals(p);
    return '<dl class="meters">' + [['rangeKm', v.range], ['torque', v.torque], ['weightKg', v.weight]].map(function (m) {
      var M = T.METRICS[m[0]], val = M.get(p) || 0;
      return '<div class="meter"><dt>' + T.t(M.key) + '</dt><dd>' + T.esc(T.dec(m[1])) + '</dd><span class="meter__bar" aria-hidden="true"><i style="--v:' + (val / T.lineupMax(m[0])).toFixed(3) + '"></i></span></div>';
    }).join('') + '</dl>';
  };
  // Bike card: studio photo on the stage, a riding photo on hover, lime "Spar" chip,
  // three meters against the lineup, deal price.
  T.cardHTML = function (p, opts) {
    opts = opts || {};
    var colors = (p.options || []).filter(function (o) { return o.id === 'color'; })[0];
    var a = p.cardImages[0];
    var life = p.images.filter(function (im) { return im.kind === 'l'; })[0];
    var stats = REV.productStats(p.slug);
    var sold = p.stock <= 0;
    var info = T.dealInfo(p);
    var sizes = '(max-width: 600px) 100vw, (max-width: 1060px) 50vw, 33vw';
    return '<article class="card reveal" data-cat="' + p.category + '" data-slug="' + p.slug + '">' +
      '<div class="card__media" style="--s:' + (p.cardScale || 1) + '">' +
        '<img class="card__studio" src="' + T.img(p.slug, a, 1600) + '" srcset="' + T.srcset(p.slug, a) + '" sizes="' + sizes + '" alt="' + T.esc(p.name) + '" loading="' + (opts.eager ? 'eager' : 'lazy') + '" decoding="async">' +
        (life ? '<img class="card__life" src="' + T.img(p.slug, life.src, 1600) + '" srcset="' + T.srcset(p.slug, life.src) + '" sizes="' + sizes + '" alt="" loading="lazy" decoding="async">' : '') +
        '<div class="card__chips">' + T.brandLogo(p.brand, 'card__brand') +
          (sold ? '<span class="pill pill--soldout">' + T.t('soldout') + '</span>' : T.saveHTML(info, 'card__save')) + '</div>' +
        (colors ? '<span class="swatches card__swatches" aria-hidden="true">' + colors.values.map(function (v) { return '<span class="swatch" style="background:' + v.swatch + '"></span>'; }).join('') + '</span>' : '') +
        '<span class="card__go" aria-hidden="true">' + T.icon('arrow') + '</span>' +
      '</div>' +
      '<div class="card__body">' +
        '<div class="card__head"><h3 class="card__name"><a href="' + T.url(p.slug) + '" aria-label="' + T.esc(T.t('card.view', { name: p.name })) + '">' + T.esc(p.name) + '</a></h3>' +
          (stats.count ? '<span class="card__rating">' + T.starIcon + '<b>' + T.num(stats.avg, 1) + '</b></span>' : '') + '</div>' +
        '<p class="card__tag">' + T.esc(T.L(p.tagline)) + '</p>' +
        T.cardMetersHTML(p) +
        '<div class="card__foot">' + T.priceBlock(p, null, { cls: 'price--card', noSave: true }) +
          '<span class="stock' + (sold ? ' stock--out' : '') + '"><i></i>' + (sold ? T.t('soldout') : T.t('instock')) + '</span></div>' +
      '</div>' +
    '</article>';
  };

  // The 6th tile in the bike grid: sale countdown, or the newsletter after the campaign
  T.signupTileHTML = function () {
    if (T.campaign()) {
      return '<aside class="tile tile--bw reveal">' + T.wavesHTML('waves--tile') + '<div><span class="bw-pill bw-pill--lg">' + T.t('bw.name') + '</span><h3 class="h3">' + T.t('tile.bwTitle') + '</h3>' +
        '<p>' + T.esc(T.t('bw.until', { date: T.endDate() })) + '</p></div>' + T.countdownHTML('cd--dark') +
        '<a class="btn btn--volt" href="elcykler.html#sammenlign">' + T.t('mega.compare') + T.icon('arrow', 'arrow') + '</a></aside>';
    }
    return '<aside class="tile reveal"><div><h3 class="h3">' + T.t('signup.title') + '</h3><p>' + T.t('signup.text') + '</p></div>' +
      '<div>' + T.notifyFormHTML('newsletter', '', true) + '</div></aside>';
  };

  /* ───────────────────────── Forms ───────────────────────── */
  T.notifyFormHTML = function (formName, product, dark) {
    var id = 'f' + Math.random().toString(36).slice(2, 8);
    return '<form class="notify" data-notify-form="' + formName + '" data-product="' + T.esc(product || '') + '" novalidate>' +
      '<div class="inline-form' + (dark ? ' inline-form--dark' : '') + '">' +
      '<label class="sr-only" for="' + id + '">' + T.t('stock.email') + '</label>' +
      '<input class="input" id="' + id + '" type="email" name="email" autocomplete="email" required placeholder="' + T.t('stock.email') + '">' +
      '<input type="text" name="bot-field" tabindex="-1" autocomplete="off" class="sr-only" aria-hidden="true">' +
      '<button class="btn ' + (dark ? 'btn--volt' : 'btn--primary') + '" type="submit">' + T.t('nl.cta') + T.icon('arrow', 'arrow') + '</button></div>' +
      '<p class="field__error" role="alert" hidden></p>' +
      '<p class="form-note" style="margin-top:10px">' + T.t('nl.consent') + '</p>' +
      '</form>';
  };

  // Sends a form to api/form.mjs, which emails it to the shop. Fails (→ email link) if that isn't set up.
  T.submitForm = function (name, data) {
    return fetch(CFG.forms.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ form: name, language: T.state.lang }, data)) })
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
        form.innerHTML = '<div class="stockbox__ok">' + T.icon('checkc') + '<span>' + T.esc(T.t('nl.ok')) + '</span></div>';
      })
      .catch(function () {
        btn.disabled = false;
        var subject = T.t('nl.subject') + (p ? ': ' + p.name : '');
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

  // One picker for language and currency. inline = the lists shown directly (mobile menu).
  function prefsHTML(opts) {
    opts = opts || {};
    var cur = T.state.currency;
    var lists =
      '<p class="pref__h">' + T.t('pref.lang') + '</p><div class="pref__opts">' +
        T.langs.map(function (l) { return '<button type="button" class="pref__opt" data-set-lang="' + l.code + '" lang="' + l.code + '" aria-pressed="' + (l.code === T.state.lang) + '"><b>' + l.short + '</b>' + l.name + '</button>'; }).join('') + '</div>' +
      '<p class="pref__h">' + T.t('pref.currency') + '</p><div class="pref__opts pref__opts--cur">' +
        CAT.currencies.map(function (c) { return '<button type="button" class="pref__opt" data-set-cur="' + c + '" aria-pressed="' + (c === cur) + '"><b>' + c + '</b>' + T.esc(CUR_NAME[c] || '') + '</button>'; }).join('') + '</div>';
    if (opts.inline) return '<div class="pref pref--inline">' + lists + '</div>';
    var short = (T.langs.filter(function (l) { return l.code === T.state.lang; })[0] || {}).short || 'EN';
    return '<div class="pref' + (opts.up ? ' pref--up' : '') + '" data-pref>' +
      '<button type="button" class="pref__btn" data-pref-btn aria-expanded="false" aria-haspopup="true" aria-label="' + T.esc(T.t('pref.lang') + ' / ' + T.t('pref.currency')) + '">' +
        T.icon('globe') + '<span>' + short + '<i></i>' + cur + '</span>' + T.icon('chevD', 'pref__chev') + '</button>' +
      '<div class="pref__pop" role="group">' + lists + '</div></div>';
  }
  var CUR_NAME = { DKK: 'kr.', EUR: '€', SEK: 'kr', PLN: 'zł', USD: '$' };
  T.prefsHTML = prefsHTML;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-pref-btn]');
    var open = document.querySelector('[data-pref].is-open');
    if (btn) {
      var box = btn.parentNode, willOpen = !box.classList.contains('is-open');
      if (open && open !== box) { open.classList.remove('is-open'); open.querySelector('[data-pref-btn]').setAttribute('aria-expanded', 'false'); }
      box.classList.toggle('is-open', willOpen); btn.setAttribute('aria-expanded', willOpen);
      return;
    }
    var l = e.target.closest('[data-set-lang]'), c = e.target.closest('[data-set-cur]');
    if (l) T.setLang(l.getAttribute('data-set-lang'));
    if (c) T.setCurrency(c.getAttribute('data-set-cur'));
    if (open && (!e.target.closest('[data-pref]') || l || c)) { open.classList.remove('is-open'); open.querySelector('[data-pref-btn]').setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = document.querySelector('[data-pref].is-open');
    if (open) { open.classList.remove('is-open'); var b = open.querySelector('[data-pref-btn]'); b.setAttribute('aria-expanded', 'false'); b.focus(); }
  });

  function topbarHTML() {
    if (T.campaign()) {
      return '<div class="topbar topbar--bw">' + T.wavesHTML('waves--bar', 5) + '<div class="wrap">' +
        '<a class="topbar__bw" href="elcykler.html"><b>' + T.t('bw.name') + '</b><span class="topbar__txt">' + T.t('bw.bar') + '</span></a>' +
        '<span class="topbar__cd">' + T.icon('clock') + '<span data-cd-text="bw.endsIn">' + T.esc(T.t('bw.endsIn', { t: T.countdownText() })) + '</span></span>' +
        '<span class="topbar__ship">' + T.icon('truck') + T.t('bar.ship') + '</span>' +
      '</div></div>';
    }
    return '<div class="topbar"><div class="wrap">' +
      '<span class="topbar__item">' + T.icon('truck') + T.t('bar.ship') + '</span><span class="topbar__sep"></span>' +
      '<span class="topbar__item">' + T.icon('shield') + T.t('bar.guarantee') + '</span><span class="topbar__sep"></span>' +
      '<span class="topbar__item">' + T.icon('undo') + T.t('bar.withdraw') + '</span><span class="topbar__sep"></span>' +
      '<span class="topbar__item">' + T.icon('lock') + T.t('bar.pay') + '</span></div></div>';
  }
  function quickSpec(p) { var v = T.specVals(p); return v.torque + ' · ' + v.range + ' · ' + v.weight; }
  function megaHTML() {
    var ps = CAT.products;
    return '<div class="mega" data-mega><div class="wrap mega__inner">' +
      '<ul class="mega__list" role="list">' + ps.map(function (p, i) {
        var info = T.dealInfo(p);
        return '<li><a class="mega__item' + (i === 0 ? ' is-on' : '') + '" href="' + T.url(p.slug) + '" data-mega-i="' + i + '">' +
          '<span class="mega__idx">0' + (i + 1) + '</span>' +
          '<span class="mega__iname">' + T.esc(p.name) + '<small>' + T.esc(T.dec(quickSpec(p))) + '</small></span>' +
          '<span class="mega__iprice">' + (info.multiple ? '<small>' + T.t('from') + '</small> ' : '') + T.price(info.prices) + '</span>' +
          T.icon('arrow', 'mega__iarrow') + '</a></li>';
      }).join('') + '</ul>' +
      '<div class="mega__stage">' + ps.map(function (p, i) {
        var info = T.dealInfo(p), v = T.specVals(p);
        return '<a class="mega__pv' + (i === 0 ? ' is-on' : '') + '" href="' + T.url(p.slug) + '" tabindex="-1" aria-hidden="true" data-mega-pv="' + i + '">' +
          '<span class="mega__pvimg" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" srcset="' + T.srcset(p.slug, p.cardImages[0]) + '" sizes="420px" alt="" loading="lazy"></span>' +
          '<span class="mega__pvinfo">' +
            '<span class="mega__pvtag">' + T.esc(T.L(p.tagline)) + '</span>' +
            '<span class="mega__pvstats">' + [['m.range', v.range], ['m.torque', v.torque], ['m.weight', v.weight]].map(function (x) { return '<span><b>' + T.esc(T.dec(x[1])) + '</b>' + T.t(x[0]) + '</span>'; }).join('') + '</span>' +
            '<span class="mega__pvprice"><b>' + (info.multiple ? '<small>' + T.t('from') + '</small> ' : '') + T.price(info.prices) + '</b>' + T.saveHTML(info) + T.wasHTML(info, 'small') + '</span>' +
          '</span></a>';
      }).join('') + '</div>' +
      '<div class="mega__side">' +
        '<a class="mega__link" href="elcykler.html">' + T.t('mega.all') + T.icon('arrow') + '</a>' +
        '<a class="mega__link" href="elcykler.html#sammenlign">' + T.t('mega.compare') + T.icon('arrow') + '</a>' +
        '<a class="mega__link" href="anmeldelser.html">' + T.t('nav.reviews') + T.icon('arrow') + '</a>' +
        (T.campaign() ? '<div class="mega__bw">' + T.wavesHTML('waves--box', 9) + '<span class="bw-pill">' + T.t('bw.name') + '</span><p>' + T.t('bw.bar') + '</p><span class="mega__cd">' + T.icon('clock') + '<span data-cd-text="bw.endsIn">' + T.esc(T.t('bw.endsIn', { t: T.countdownText() })) + '</span></span></div>' :
          '<p class="mega__note">' + T.icon('truck') + T.t('bar.ship') + '</p>') +
      '</div></div></div>';
  }
  // Hovering or focusing a bike in the list shows it in the big preview
  function megaShow(item) {
    var m = item.closest('[data-mega]'), i = item.getAttribute('data-mega-i');
    if (!m || item.classList.contains('is-on')) return;
    Array.prototype.forEach.call(m.querySelectorAll('[data-mega-i]'), function (x) { x.classList.toggle('is-on', x === item); });
    Array.prototype.forEach.call(m.querySelectorAll('[data-mega-pv]'), function (x) { x.classList.toggle('is-on', x.getAttribute('data-mega-pv') === i); });
  }
  document.addEventListener('mouseover', function (e) { var it = e.target.closest && e.target.closest('[data-mega-i]'); if (it) megaShow(it); });
  document.addEventListener('focusin', function (e) { var it = e.target.closest && e.target.closest('[data-mega-i]'); if (it) megaShow(it); });

  T.renderHeader = function () {
    var page = currentPage();
    var html =
      '<div data-layout="header">' +
      '<a class="skip-link" href="#main">' + T.t('skip') + '</a>' + topbarHTML() +
      '</div>' +
      '<header class="header" data-layout="header-bar"><div class="wrap header__inner">' +
        '<button class="tool burger" type="button" data-action="menu-open" aria-label="' + T.t('nav.menu') + '" aria-expanded="false" aria-controls="mnav">' + T.icon('menu') + '</button>' +
        T.logoHTML() +
        '<nav class="header__nav" aria-label="' + T.t('nav.menu') + '">' + NAV.map(function (n) {
          var cur = page === n.page || (n.page === 'shop' && page === 'product') ? ' aria-current="page"' : '';
          if (n.page !== 'shop') return '<a href="' + n.href + '"' + cur + '>' + T.t(n.key) + '</a>';
          return '<div class="nav-mega"><a href="' + n.href + '"' + cur + ' aria-haspopup="true">' + T.t(n.key) + T.icon('chevD', 'nav-mega__chev') + '</a>' + megaHTML() + '</div>';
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
        '<div class="mnav__top">' + T.logoHTML() +
        '<button class="tool" type="button" data-action="menu-close" aria-label="' + T.t('nav.close') + '">' + T.icon('close') + '</button></div>' +
        (T.campaign() ? '<a class="mnav__bw" href="elcykler.html">' + T.wavesHTML('waves--box', 9) + '<span class="bw-pill">' + T.t('bw.name') + '</span><span>' + T.t('bw.bar') + '</span><small data-cd-text="bw.endsIn">' + T.esc(T.t('bw.endsIn', { t: T.countdownText() })) + '</small></a>' : '') +
        '<div class="mnav__bikes">' + CAT.products.map(function (p) {
          var fp = CAT.fromPrice(p);
          return '<a class="mnav__bike" href="' + T.url(p.slug) + '"><span class="mini__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt="" loading="lazy"></span>' +
            '<span><span class="mnav__name">' + T.esc(p.name) + '</span><span class="mnav__spec">' + T.esc(quickSpec(p)) + '</span></span>' +
            '<span class="mnav__price">' + T.price(fp.prices) + '</span></a>';
        }).join('') + '</div>' +
        '<nav class="mnav__links">' + [{ href: 'elcykler.html', key: 'mega.all' }, { href: 'elcykler.html#sammenlign', key: 'mega.compare' }].concat(NAV.slice(1)).map(function (n) { return '<a href="' + n.href + '">' + T.t(n.key) + T.icon('arrow') + '</a>'; }).join('') + '</nav>' +
        '<div class="mnav__prefs">' + prefsHTML({ inline: true }) + '</div>' +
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
  // Company details that are filled in (empty ones are left out).
  T.filled = function (v) { v = String(v == null ? '' : v).trim(); return !!v && !/^\[/.test(v); };
  T.companyLines = function (opts) {
    opts = opts || {};
    var c = CFG.company, f = T.filled, out = [T.esc(f(c.legalName) ? c.legalName : c.brand)];
    if (f(c.address)) out.push(T.esc(c.address));
    if (f(c.postcode) || f(c.city)) out.push(T.esc([c.postcode, c.city].filter(f).join(' ')) + ', ' + T.esc(T.L(c.country)));
    if (f(c.cvr)) out.push(T.t('footer.cvr') + ': ' + T.esc(c.cvr));
    if (opts.email !== false) out.push(opts.link === false ? T.esc(c.email) : '<a href="mailto:' + T.esc(c.email) + '">' + T.esc(c.email) + '</a>');
    return out;
  };
  T.renderFooter = function () {
    var c = CFG.company;
    var el = document.querySelector('[data-layout="footer"]') || document.getElementById('site-footer');
    if (!el) return;
    var html = '<footer class="footer" data-layout="footer"><div class="wrap">' +
      '<div class="footer__grid">' +
        '<div class="footer__brand">' + T.logoHTML('logo--light') + '<p>' + T.t('footer.tagline') + '</p>' +
          '<div class="footer__brands">' + ['ENGWE', 'Fiido', 'Himiway'].map(function (b) { return T.brandLogo(b, 'brandlogo--mono'); }).join('') + '</div></div>' +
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
          '<li><a href="privatlivspolitik.html#cookies">' + T.t('footer.cookies') + '</a></li>' +
          '<li><button type="button" class="linkbtn" data-action="cookie-renew">' + T.t('footer.cookieSettings') + '</button></li></ul></div>' +
        '<div class="footer__contact"><h4>' + T.t('footer.company') + '</h4><address>' + T.companyLines().map(function (l) { return /^<a /.test(l) ? l : '<span>' + l + '</span>'; }).join('') + '</address></div>' +
      '</div>' +
      '<div class="footer__pay"><span class="small">' + T.t('footer.payWith') + '</span>' + T.paymarks() + '</div>' +
      '<div class="footer__bottom"><span>© ' + new Date().getFullYear() + ' ' + T.esc(c.brand) + ' · trekonbikes.eu · ' + T.t('footer.rights') + ' ' + T.t('footer.euOnly') + '</span>' +
        '<span class="prefs">' + prefsHTML({ up: true }) + '</span></div>' +
      '</div><div class="footer__wordmark" aria-hidden="true">trekon<span>.</span></div></footer>';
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
      body = '<div class="drawer__empty"><h2 class="h3">' + T.t('cart.empty') + '</h2><p>' + T.t('cart.emptyText', { time: T.L(CFG.shipping.deliveryTime) }) + '</p>' +
        '<a class="btn btn--primary" href="elcykler.html">' + T.t('cart.browse') + T.icon('arrow', 'arrow') + '</a>' +
        '<div class="drawer__suggest">' + CAT.products.map(function (p) {
          return '<a class="mini" href="' + T.url(p.slug) + '"><span class="mini__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt="" loading="lazy"></span>' +
            '<span><span class="mini__name">' + T.esc(p.name) + '</span><span class="mini__meta" style="display:block">' + T.esc(quickSpec(p)) + '</span></span><span class="mini__price">' + T.price(CAT.fromPrice(p).prices) + '</span></a>';
        }).join('') + '</div></div>';
    } else {
      body = items.map(function (i) {
        var p = CAT.bySlug(i.slug);
        return '<div class="line-item"><span class="line-item__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt=""></span>' +
          '<div><div class="mini__name">' + T.esc(p.name) + '</div><div class="mini__meta">' + T.esc(T.selLabel(p, i.sel)) + (CAT.onCampaign(p) ? ' · ' + T.t('bw.price') : '') + '</div>' +
          '<div class="row" style="gap:0"><span class="qty"><button type="button" data-action="qty" data-key="' + T.esc(i.key) + '" data-d="-1" aria-label="−"' + (i.qty <= 1 ? ' disabled' : '') + '>−</button><span>' + i.qty + '</span>' +
          '<button type="button" data-action="qty" data-key="' + T.esc(i.key) + '" data-d="1" aria-label="+"' + (i.qty >= p.stock ? ' disabled' : '') + '>+</button></span>' +
          '<button class="line-item__remove" type="button" data-action="remove" data-key="' + T.esc(i.key) + '">' + T.t('cart.remove') + '</button></div></div>' +
          '<div class="mini__price">' + T.money(T.cart.lineTotal(i, cur), cur) + '</div></div>';
      }).join('');
    }
    var foot = items.length ? '<div class="drawer__foot"><div class="sumrow"><span>' + T.t('cart.subtotal') + '</span><span>' + T.money(T.cart.subtotal(cur), cur) + '</span></div>' +
      '<div class="sumrow"><span>' + T.t('cart.shipping') + '</span><span>' + T.t('cart.included') + '</span></div>' +
      '<div class="sumrow"><span>' + T.t('co.deliveryTime') + '</span><span>' + T.esc(T.L(CFG.shipping.deliveryTime)) + '</span></div>' +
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
    if (e.key === 'Escape' && document.activeElement && document.activeElement.closest('.nav-mega')) { document.activeElement.blur(); return; }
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
    if (!s) { s = document.createElement('script'); s.id = id; s.setAttribute('data-cookieconsent', 'ignore'); s.src = 'assets/js/lang/' + lang + '.js'; document.head.appendChild(s); }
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
    if (titles && !document.body.hasAttribute('data-title-set')) {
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
  // Start once the page's own script (pages.js / checkout.js) has loaded.
  // Cookiebot's auto-blocking can change when scripts run, so don't rely on
  // DOMContentLoaded alone: wait until the page renderer actually exists.
  T.ready = function (fn) {
    var done = false, tries = 0;
    (function check() {
      if (done) return;
      var need = currentPage();
      if ((document.readyState !== 'loading' && (!need || T.pages[need])) || ++tries > 200) { done = true; fn(); return; }
      setTimeout(check, 25);
    })();
  };
  T.ready(function () { T.loadLang(T.state.lang, init); });
})();
