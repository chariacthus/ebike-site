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
    if (s.indexOf('{models}') > -1) s = s.split('{models}').join(String(CAT.products.length)); // how many bikes we sell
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
  // Christmas look: on while a sale with theme 'xmas' runs, off by itself when it ends.
  // ?xmas=1 / ?xmas=0 previews either look on that one page.
  T.setTheme = function () {
    var q = /[?&]xmas=([01])/.exec(location.search), c = T.campaign();
    T.xmas = q ? q[1] === '1' : !!(c && c.theme === 'xmas');
    document.documentElement.classList.toggle('xmas', T.xmas);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', T.xmas ? '#B0102A' : '#0F0F0F');
    // gentle snow over the whole page (none for reduced motion)
    var snow = document.querySelector('.snow--page');
    if (T.xmas && !snow && !T.reduceMotion && T.snowHTML && document.body) document.body.insertAdjacentHTML('beforeend', T.snowHTML('snow--page', 1));
    else if (!T.xmas && snow) snow.remove();
  };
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
  // Santa hat (flat fills only: the logo is on the page several times, so no shared gradient ids)
  var HAT = '<g class="logo__hat"><g transform="translate(20 16.5) rotate(-15) scale(1.1)"><path d="M-15.5 -4C-15.5 -17 -6.5 -29.5 9 -31.5C20.5 -33 30.5 -27 34.5 -15.5C33 -14.5 31.5 -14.8 30.5 -16.2C27 -22 21 -23.5 17 -19.5C15 -15 15 -9 15.5 -4Z" fill="#D9192C"/><path d="M9 -31.5C20.5 -33 30.5 -27 34.5 -15.5C33 -14.5 31.5 -14.8 30.5 -16.2C27 -22 21 -23.5 17 -19.5C15 -15 15 -9 15.5 -4L5 -4C9 -12 12 -24 9 -31.5Z" fill="#9E0C1D" opacity=".5"/><path d="M17 -19.5C21 -23.5 27 -22 30.5 -16.2C26.5 -19 21.5 -19.6 17.4 -16.4Z" fill="#5A0610" opacity=".55"/><path d="M-12 -6C-11.5 -17 -5 -26.5 6 -29C-1.5 -24 -6.5 -16 -7.5 -6Z" fill="#fff" opacity=".2"/><g fill="#D8D0C8"><circle cx="-17.0" cy="-5.0" r="2.7"/><circle cx="-15.3" cy="3.9" r="2.7"/><circle cx="-13.6" cy="-4.8" r="2.7"/><circle cx="-11.9" cy="4.0" r="2.7"/><circle cx="-10.2" cy="-5.1" r="2.7"/><circle cx="-8.5" cy="4.2" r="2.7"/><circle cx="-6.8" cy="-4.3" r="2.7"/><circle cx="-5.1" cy="4.6" r="2.7"/><circle cx="-3.4" cy="-4.4" r="2.7"/><circle cx="-1.7" cy="4.0" r="2.7"/><circle cx="0.0" cy="-4.7" r="2.7"/><circle cx="1.7" cy="4.1" r="2.7"/><circle cx="3.4" cy="-5.0" r="2.7"/><circle cx="5.1" cy="3.9" r="2.7"/><circle cx="6.8" cy="-5.0" r="2.7"/><circle cx="8.5" cy="4.7" r="2.7"/><circle cx="10.2" cy="-4.4" r="2.7"/><circle cx="11.9" cy="4.6" r="2.7"/><circle cx="13.6" cy="-4.4" r="2.7"/><circle cx="15.3" cy="4.0" r="2.7"/><circle cx="17.0" cy="-4.9" r="2.7"/><circle cx="18.7" cy="4.4" r="2.7"/><circle cx="-17.5" cy="-0.2" r="4.8"/><circle cx="17.5" cy="-0.2" r="4.8"/><rect x="-18" y="-6" width="36" height="10" rx="5" transform="translate(0 1.3)"/></g><g fill="#FFFFFF"><circle cx="-17.0" cy="-6.3" r="2.7"/><circle cx="-15.3" cy="2.6" r="2.7"/><circle cx="-13.6" cy="-6.1" r="2.7"/><circle cx="-11.9" cy="2.7" r="2.7"/><circle cx="-10.2" cy="-6.4" r="2.7"/><circle cx="-8.5" cy="2.9" r="2.7"/><circle cx="-6.8" cy="-5.6" r="2.7"/><circle cx="-5.1" cy="3.3" r="2.7"/><circle cx="-3.4" cy="-5.7" r="2.7"/><circle cx="-1.7" cy="2.7" r="2.7"/><circle cx="0.0" cy="-6.0" r="2.7"/><circle cx="1.7" cy="2.8" r="2.7"/><circle cx="3.4" cy="-6.3" r="2.7"/><circle cx="5.1" cy="2.6" r="2.7"/><circle cx="6.8" cy="-6.3" r="2.7"/><circle cx="8.5" cy="3.4" r="2.7"/><circle cx="10.2" cy="-5.7" r="2.7"/><circle cx="11.9" cy="3.3" r="2.7"/><circle cx="13.6" cy="-5.7" r="2.7"/><circle cx="15.3" cy="2.7" r="2.7"/><circle cx="17.0" cy="-6.2" r="2.7"/><circle cx="18.7" cy="3.1" r="2.7"/><circle cx="-17.5" cy="-1.5" r="4.8"/><circle cx="17.5" cy="-1.5" r="4.8"/><rect x="-18" y="-6" width="36" height="10" rx="5"/></g><path d="M-20 1.5C-12 5 12 5 20 1.5L20 4C12 8 -12 8 -20 4Z" fill="#E4DDD6" opacity=".7"/><circle cx="34" cy="-11.3" r="6.6" fill="#D8D0C8"/><g fill="#FFFFFF"><circle cx="38.1" cy="-12.5" r="2.5"/><circle cx="36.8" cy="-9.2" r="2.5"/><circle cx="33.5" cy="-7.9" r="2.5"/><circle cx="30.2" cy="-9.2" r="2.5"/><circle cx="28.9" cy="-12.5" r="2.5"/><circle cx="30.2" cy="-15.8" r="2.5"/><circle cx="33.5" cy="-17.1" r="2.5"/><circle cx="36.8" cy="-15.8" r="2.5"/><circle cx="33.5" cy="-12.5" r="5.6"/></g><circle cx="31.6" cy="-14.6" r="1.8" fill="#fff"/></g></g>';
  T.logoSVG = function () {
    return '<svg class="logo__svg" viewBox="3.1 8 332 74.2" aria-hidden="true" focusable="false"><path fill="currentColor" d="M41.80 80L28.80 80Q20.50 80 16.60 76.15Q12.70 72.30 12.70 63.90L12.70 37.60L4.10 37.60L4.10 26.40L12.70 26.40L12.70 13.80L27.70 13.80L27.70 26.40L41.80 26.40L41.80 37.60L27.70 37.60L27.70 62.10Q27.70 66 29.35 67.40Q31 68.80 34.30 68.80L41.80 68.80 M62.60 80L47.60 80L47.60 26.40L61.80 26.40L62.10 37.30Q63.50 32.50 65.80 30Q69.10 26.40 74.90 26.40L79.80 26.40L79.80 38.80L74.90 38.80Q70.70 38.80 68 39.90Q65.30 41 63.95 43.40Q62.60 45.80 62.60 49.90 M110.70 81.20Q102.50 81.20 96.45 77.75Q90.40 74.30 87.05 68Q83.70 61.70 83.70 53.20Q83.70 44.70 87.05 38.45Q90.40 32.20 96.40 28.70Q102.40 25.20 110.60 25.20Q118.60 25.20 124.50 28.70Q130.40 32.20 133.65 38.70Q136.90 45.20 136.90 54.20L136.90 57.20L99.20 57.20Q99.50 63.60 102.65 66.70Q105.80 69.80 111 69.80Q114.80 69.80 117.35 68.20Q119.90 66.60 121 63.30L136.10 64.20Q134 72.20 127.20 76.70Q120.40 81.20 110.70 81.20M99.20 48L121.50 48Q121.20 42.10 118.25 39.20Q115.30 36.30 110.60 36.30Q105.90 36.30 102.85 39.35Q99.80 42.40 99.20 48 M158.60 80L143.60 80L143.60 9L158.60 9L158.60 48.40L178.50 26.40L196.50 26.40L175.70 48.50L197.10 80L180.70 80L166 57L158.60 64.90 M229.10 81.20Q220.90 81.20 214.80 77.75Q208.70 74.30 205.30 68Q201.90 61.70 201.90 53.20Q201.90 44.70 205.30 38.45Q208.70 32.20 214.80 28.70Q220.90 25.20 229.10 25.20Q237.30 25.20 243.40 28.70Q249.50 32.20 252.90 38.45Q256.30 44.70 256.30 53.20Q256.30 61.70 252.90 68Q249.50 74.30 243.40 77.75Q237.30 81.20 229.10 81.20M229.10 69.70Q234.70 69.70 237.80 65.35Q240.90 61 240.90 53.20Q240.90 45.40 237.80 41.05Q234.70 36.70 229.10 36.70Q223.50 36.70 220.40 41.05Q217.30 45.40 217.30 53.20Q217.30 61 220.40 65.35Q223.50 69.70 229.10 69.70 M278.10 80L263.10 80L263.10 26.40L276.60 26.40L276.90 35.10Q277.60 33.40 278.60 32Q281 28.40 284.70 26.80Q288.40 25.20 292.80 25.20Q298.60 25.20 302.65 27.70Q306.70 30.20 308.85 34.75Q311 39.30 311 45.50L311 80L296 80L296 50.50Q296 46.20 295.30 43.20Q294.60 40.20 292.80 38.65Q291 37.10 287.80 37.10Q283.10 37.10 280.60 40.55Q278.10 44 278.10 50.50"/><path class="logo__dot" fill="#C8F03C" d="M334.10 80L317.80 80L317.80 64.70L334.10 64.70"/>' +
      // Christmas: a Santa hat on the t
      (T.xmas ? HAT : '') + '</svg>';
  };
  T.bowSVG = function (cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 40 26" aria-hidden="true" focusable="false">' +
      '<path d="M18.6 13.6 12.6 25l3.6-.8 3.4-9.8Z M21.4 13.6 27.4 25l-3.6-.8-3.4-9.8Z" fill="#D9D2CC"/>' +
      '<path d="M20 12.4C14.8 4.3 4.6 1.7 3.6 8.3c-.8 5.6 8.6 6.2 16.4 4.1Z M20 12.4c5.2-8.1 15.4-10.7 16.4-4.1.8 5.6-8.6 6.2-16.4 4.1Z" fill="#FFFFFF"/>' +
      '<path d="M20 12.4C15.6 7.2 8.8 5.6 7.4 8.6c3 .4 7.6 2 12.6 3.8Z M20 12.4c4.4-5.2 11.2-6.8 12.6-3.8-3 .4-7.6 2-12.6 3.8Z" fill="#E2DCD6"/>' +
      '<rect x="17.4" y="9.4" width="5.2" height="6" rx="1.8" fill="#F3EFEB"/></svg>';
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
    gift: '<rect x="4" y="11" width="16" height="9.5" rx="1.3"/><rect x="3" y="7.5" width="18" height="3.5" rx="1"/><path d="M12 7.5v13"/><path d="M12 7.5c-1.2-2.9-4.9-3.7-4.9-1.4 0 1.3 2.4 1.4 4.9 1.4Z"/><path d="M12 7.5c1.2-2.9 4.9-3.7 4.9-1.4 0 1.3-2.4 1.4-4.9 1.4Z"/>',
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
      return '<aside class="tile tile--bw reveal">' + T.wavesHTML('waves--tile') +
        (T.xmas ? '<span class="tile__wrap" aria-hidden="true"><i></i><i></i>' + T.bowSVG('tile__bow') + '</span>' : '') +
        '<div><span class="bw-pill bw-pill--lg">' + T.t('bw.name') + '</span><h3 class="h3">' + T.t('tile.bwTitle') + '</h3>' +
        '<p>' + T.esc(T.t('bw.until', { date: T.endDate() })) + '</p></div>' + (T.xmas ? '' : T.countdownHTML('cd--dark')) +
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

  var lastCount = null;
  T.renderCartCount = function () {
    var n = T.cart.count(), grew = lastCount != null && n > lastCount;
    lastCount = n;
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = n; el.hidden = n === 0;
      if (grew) { el.classList.remove('is-pop'); void el.offsetWidth; el.classList.add('is-pop'); } // restart the pop
    });
    if (grew) document.querySelectorAll('.tool--cart').forEach(function (b) { b.classList.remove('is-hop'); void b.offsetWidth; b.classList.add('is-hop'); });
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
  function quickSpec(p, short) { var v = T.specVals(p); return v.torque + ' · ' + v.range + (short ? '' : ' · ' + v.weight); }
  // The bike menu: every bike as a small photo card, grouped by brand.
  // ENGWE fills the top row; Fiido and Himiway share the second row with the links.
  var MEGA_BRANDS = ['ENGWE', 'Fiido', 'Himiway'];
  // menuScale (catalog) is measured from each photo so every bike fills its card evenly
  // Under a brand heading the brand is dropped ("M20"), unless that leaves almost nothing ("Fiido X")
  function shortName(p) {
    var name = p.name.replace(new RegExp('^' + p.brand + ' '), '');
    return name.length < 2 ? p.name : name;
  }
  T.shortName = shortName;
  function megaCard(p, i) {
    var info = T.dealInfo(p), name = shortName(p);
    return '<a class="mcard" href="' + T.url(p.slug) + '" style="--i:' + i + '">' +
      '<span class="mcard__img" style="--s:' + (p.menuScale || p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt="" loading="lazy" decoding="async"></span>' +
      (info.deal ? '<span class="mcard__save">' + T.t('bw.save', { amount: info.save }) + '</span>' : '') +
      '<span class="mcard__name">' + T.esc(name) + T.icon('arrow', 'mcard__go') + '</span>' +
      '<span class="mcard__spec">' + T.esc(T.dec(quickSpec(p))) + '</span>' +
      '<span class="mcard__price"><b>' + (info.multiple ? '<small>' + T.t('from') + '</small> ' : '') + T.price(info.prices) + '</b>' +
        (info.deal ? '<s>' + T.price(info.regular) + '</s>' : '') + '</span>' +
    '</a>';
  }
  function megaHTML() {
    var k = 0;
    return '<div class="mega" data-mega><div class="wrap mega__inner">' +
      MEGA_BRANDS.map(function (b) {
        var ps = CAT.products.filter(function (p) { return p.brand === b; });
        if (!ps.length) return '';
        return '<section class="mega__group" style="--n:' + ps.length + '">' +
          '<header class="mega__ghead">' + T.brandLogo(b, 'mega__logo') +
            '<span class="mega__gcount">' + T.t(ps.length === 1 ? 'home.brand.one' : 'home.brand.n', { n: ps.length }) + '</span>' +
            (ps.length > 1 ? '<a class="mega__gall" href="elcykler.html?filter=' + b.toLowerCase() + '">' + T.t('mega.seeAll') + T.icon('arrow') + '</a>' : '') +
          '</header>' +
          '<div class="mega__cards">' + ps.map(function (p) { return megaCard(p, k++); }).join('') + '</div>' +
        '</section>';
      }).join('') +
      '<div class="mega__side">' +
        '<a class="mega__link" href="elcykler.html">' + T.t('mega.all') + T.icon('arrow') + '</a>' +
        '<a class="mega__link" href="elcykler.html#sammenlign">' + T.t('mega.compare') + T.icon('arrow') + '</a>' +
        (T.campaign() ? '<div class="mega__bw">' + T.wavesHTML('waves--box', 9) + '<span class="bw-pill">' + T.t('bw.name') + '</span><span class="mega__cd">' + T.icon('clock') + '<span data-cd-text="bw.endsIn">' + T.esc(T.t('bw.endsIn', { t: T.countdownText() })) + '</span></span></div>' :
          '<p class="mega__note">' + T.icon('truck') + T.t('bar.ship') + '</p>') +
      '</div></div></div>';
  }

  T.renderHeader = function () {
    var page = currentPage();
    var html =
      '<div data-layout="header">' +
      '<a class="skip-link" href="#main">' + T.t('skip') + '</a>' + topbarHTML() +
      '</div>' +
      '<header class="header" data-layout="header-bar">' +
        (T.xmas && T.garlandHTML ? T.garlandHTML() : '') +
        '<div class="wrap header__inner">' +
        '<button class="tool burger" type="button" data-action="menu-open" aria-label="' + T.t('nav.menu') + '" aria-expanded="false" aria-controls="mnav">' + T.icon('menu') + '</button>' +
        T.logoHTML() +
        '<nav class="header__nav" aria-label="' + T.t('nav.menu') + '">' + NAV.map(function (n) {
          var cur = page === n.page || (n.page === 'shop' && page === 'product') ? ' aria-current="page"' : '';
          if (n.page !== 'shop') return '<a href="' + n.href + '"' + cur + '>' + T.t(n.key) + '</a>';
          return '<div class="nav-mega"><a href="' + n.href + '"' + cur + ' aria-haspopup="true">' + T.t(n.key) + T.icon('chevD', 'nav-mega__chev') + '</a>' + megaHTML() + '</div>';
        }).join('') + '</nav>' +
        '<div class="header__tools">' + prefsHTML() +
          '<button class="tool tool--cart" type="button" data-action="cart-open" aria-label="' + T.t('cart.open') + '">' + T.icon(T.xmas ? 'gift' : 'bag') + '<span class="tool__count" data-cart-count hidden>0</span></button>' +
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
        '<div class="mnav__bikes">' + (function () {
          var k = 0;
          return MEGA_BRANDS.map(function (b) {
            var ps = CAT.products.filter(function (p) { return p.brand === b; });
            if (!ps.length) return '';
            return '<section class="mnav__group"><header class="mnav__ghead">' + T.brandLogo(b, 'mnav__logo') +
                '<span>' + T.t(ps.length === 1 ? 'home.brand.one' : 'home.brand.n', { n: ps.length }) + '</span></header>' +
              '<div class="mnav__list">' + ps.map(function (p) {
                var info = T.dealInfo(p);
                return '<a class="mnav__bike" href="' + T.url(p.slug) + '" style="--i:' + (k++) + '"><span class="mini__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt="" loading="lazy"></span>' +
                  '<span class="mnav__txt"><span class="mnav__name">' + T.esc(shortName(p)) + '</span><span class="mnav__spec">' + T.esc(T.dec(quickSpec(p, true))) + '</span></span>' +
                  '<span class="mnav__price">' + (info.multiple ? '<small>' + T.t('from') + '</small> ' : '') + T.price(info.prices) + '</span></a>';
              }).join('') + '</div></section>';
          }).join('');
        })() + '</div>' +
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
      body = items.map(function (i, n) {
        var p = CAT.bySlug(i.slug);
        return '<div class="line-item" style="--i:' + n + '"><span class="line-item__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt=""></span>' +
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
  T.openCart = function () {
    T.renderDrawer();
    var d = document.getElementById('cart-drawer');
    void d.offsetWidth; // let the panel and the fresh rows start hidden so they can slide in
    openLayer(d, '.drawer__head button');
  };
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

  // Christmas: the full stop that ends a big headline becomes a bauble (styles.css → .dot)
  T.baubleDots = function () {
    if (!T.xmas) return;
    document.querySelectorAll('main :is(h1, .h1, .display, .h2)').forEach(function (h) {
      if (h.querySelector('.dot')) return;
      var w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), last = null, n;
      while ((n = w.nextNode())) if (n.nodeValue.trim()) last = n;
      if (!last || !/\.\s*$/.test(last.nodeValue)) return;
      var dot = document.createElement('span'); dot.className = 'dot'; dot.textContent = '.';
      last.nodeValue = last.nodeValue.replace(/\.\s*$/, '');
      last.parentNode.insertBefore(dot, last.nextSibling);
    });
  };
  T.refresh = function () {
    var menuOpen = document.querySelector('.mnav.is-open');
    T.setTheme();
    T.renderHeader();
    T.renderFooter();
    if (document.querySelector('.drawer.is-open')) T.renderDrawer();
    var page = T.pages[currentPage()];
    if (page) page();
    applyStaticI18n();
    T.baubleDots();
    observeReveals();
    if (menuOpen) { var m = document.getElementById('mnav'); m.classList.add('is-open'); }
    onScroll();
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
    if (!h) return;
    var y = window.scrollY, hero = document.querySelector('.fh');
    h.classList.toggle('is-scrolled', y > 4);
    h.classList.toggle('is-over', !!hero && y < hero.offsetHeight - h.offsetHeight - 8);
    h.classList.toggle('is-deep', y > 360);
  }
  T.onScroll = onScroll;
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
    T.setTheme();
    T.renderHeader();
    T.renderFooter();
    var page = T.pages[currentPage()];
    if (page) page();
    applyStaticI18n();
    T.baubleDots();
    observeReveals();
    T.renderCartCount();
    onScroll();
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
