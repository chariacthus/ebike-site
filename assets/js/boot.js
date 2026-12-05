/*!
 * TREKON — boot (runs in <head> before the page is drawn)
 * Picks language and currency so nothing flashes in the wrong language.
 *
 *  Currency by region:  Denmark → DKK · Sweden → SEK · Poland → PLN
 *                       other EU countries → EUR · everywhere else → USD
 *  Language by region:  Denmark → Danish · Sweden → Swedish · Germany/Austria → German
 *                       Poland → Polish · everywhere else → English
 *  A visitor's own choice (header switches) always wins and is remembered.
 */
(function () {
  'use strict';
  var doc = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  };

  // Time zone → country (EU-27 only; everything else is "outside the EU")
  var TZ = {
    'Europe/Copenhagen': 'DK', 'Europe/Stockholm': 'SE', 'Europe/Warsaw': 'PL',
    'Europe/Vienna': 'AT', 'Europe/Brussels': 'BE', 'Europe/Sofia': 'BG', 'Europe/Zagreb': 'HR',
    'Asia/Nicosia': 'CY', 'Asia/Famagusta': 'CY', 'Europe/Nicosia': 'CY', 'Europe/Prague': 'CZ',
    'Europe/Tallinn': 'EE', 'Europe/Helsinki': 'FI', 'Europe/Mariehamn': 'FI', 'Europe/Paris': 'FR',
    'Europe/Berlin': 'DE', 'Europe/Busingen': 'DE', 'Europe/Athens': 'GR', 'Europe/Budapest': 'HU',
    'Europe/Dublin': 'IE', 'Europe/Rome': 'IT', 'Europe/Riga': 'LV', 'Europe/Vilnius': 'LT',
    'Europe/Luxembourg': 'LU', 'Europe/Malta': 'MT', 'Europe/Amsterdam': 'NL', 'Europe/Lisbon': 'PT',
    'Atlantic/Madeira': 'PT', 'Atlantic/Azores': 'PT', 'Europe/Bucharest': 'RO', 'Europe/Bratislava': 'SK',
    'Europe/Ljubljana': 'SI', 'Europe/Madrid': 'ES', 'Africa/Ceuta': 'ES', 'Atlantic/Canary': 'ES'
  };
  var EU = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];

  function detectCountry() {
    // Search engines render pages from US/UTC servers. Give them the shop's main
    // version (Danish, DKK), the same page a Danish customer gets.
    if (/bot\b|crawl|spider|slurp|google-inspectiontool|lighthouse|bingpreview/i.test(navigator.userAgent || '')) return 'DK';
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (TZ[tz]) return TZ[tz];
    if (tz) return 'XX'; // a known time zone outside the EU
    // No time zone available: fall back to the browser language region (e.g. "de-AT")
    var langs = navigator.languages || [navigator.language || ''];
    for (var i = 0; i < langs.length; i++) {
      var m = /-([A-Za-z]{2})$/.exec(langs[i] || '');
      if (m) return m[1].toUpperCase();
    }
    return 'XX';
  }

  var country = detectCountry();
  var inEU = EU.indexOf(country) !== -1;

  var currency = store.get('trekon.currency');
  if (['EUR', 'DKK', 'SEK', 'PLN', 'USD'].indexOf(currency) === -1) {
    currency = country === 'DK' ? 'DKK' : country === 'SE' ? 'SEK' : country === 'PL' ? 'PLN' : inEU ? 'EUR' : 'USD';
  }

  // Language by region: DK → Danish, SE → Swedish, DE/AT → German, PL → Polish,
  // every other country (EU or not) → English.
  var LANGS = ['da', 'en', 'sv', 'de', 'pl'];
  var lang = store.get('trekon.lang');
  if (LANGS.indexOf(lang) === -1) {
    lang = { DK: 'da', SE: 'sv', DE: 'de', AT: 'de', PL: 'pl' }[country] || 'en';
  }

  doc.lang = lang;
  doc.setAttribute('data-currency', currency);
  doc.setAttribute('data-region', inEU ? 'eu' : 'non-eu');
  doc.classList.add('js');

  window.TREKON_BOOT = { lang: lang, currency: currency, country: country, inEU: inEU };

  // Start loading the Swedish / German / Polish text right away
  if (lang === 'sv' || lang === 'de' || lang === 'pl') {
    var s = document.createElement('script');
    s.id = 'lang-' + lang; s.setAttribute('data-cookieconsent', 'ignore'); s.src = 'assets/js/lang/' + lang + '.js'; s.async = true;
    document.head.appendChild(s);
  }
})();
