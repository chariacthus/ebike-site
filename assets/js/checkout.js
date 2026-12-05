/*!
 * TREKON — checkout
 *
 * Two steps on one page, and the customer never leaves trekonbikes.eu:
 *  1. Contact + delivery details (and the terms).
 *  2. Payment: Apple Pay / Google Pay buttons and a card form (Stripe Elements),
 *     made for this order by the Vercel function in api/checkout.mjs.
 *     3-D Secure (MitID / the bank's app) pops up by itself when the bank asks.
 *     After paying, Stripe sends the customer back here with ?status=success.
 *
 * Payment is open when the server has a LIVE Stripe key (it says so at
 * GET /api/checkout). With a TEST key only the private link checkout.html?test=1
 * works, with a test-mode notice. Otherwise the page explains that online
 * payment opens soon and how to order by email.
 *
 * checkout.html?preview=1 shows the page with a sample bike so you can see
 * the design. It can never be paid for.
 */
(function () {
  'use strict';
  var T = window.Trekon, CAT = T.cat, CFG = T.cfg;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var params = new URLSearchParams(location.search);
  var PREVIEW = params.get('preview') === '1';
  var TEST = params.get('test') === '1';
  // What the server says about payment: null while asking, then { ready, mode }
  var payStatus = null;
  function payOpen() { return !!(payStatus && payStatus.ready && (payStatus.mode === 'live' || (payStatus.mode === 'test' && TEST))); }
  function askStatus() {
    if (!CFG.payments.enabled) { payStatus = { ready: false }; return; }
    fetch(CFG.payments.endpoint, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : { ready: false }; })
      .catch(function () { return { ready: false }; })
      .then(function (d) { payStatus = d || { ready: false }; if (document.querySelector('[data-co-form]')) T.pages.checkout(); });
  }
  var STATUS = params.get('status');
  var PAY_CURRENCIES = ['EUR', 'DKK', 'SEK', 'PLN']; // currencies we charge in; USD visitors pay in EUR
  var form = {}; // keeps typed values when the page is redrawn (e.g. language change)
  // Step 2: 'details' or 'pay'. tk invalidates a payment form that's being set up when the page changes.
  var PAY = { stage: 'details', tk: 0, actions: null };

  // Stripe.js always comes straight from js.stripe.com (that's a card-network rule), only on this page
  var stripeJs = null;
  function loadStripe() {
    if (window.Stripe) return Promise.resolve();
    if (!stripeJs) stripeJs = new Promise(function (ok, fail) {
      var el = document.createElement('script');
      el.src = 'https://js.stripe.com/endive/stripe.js';
      el.setAttribute('data-cookieconsent', 'ignore'); // needed to pay, so the cookie banner must not hold it back
      el.onload = ok; el.onerror = function () { stripeJs = null; fail(); };
      document.head.appendChild(el);
    });
    return stripeJs;
  }

  // The card form in the site's own look: white fields, thin grey border, black focus ring
  function appearance() {
    return {
      theme: 'stripe',
      variables: {
        fontFamily: 'Geist, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        fontSizeBase: '15px', fontWeightNormal: '450', fontWeightMedium: '550',
        colorPrimary: '#0F0F0F', colorText: '#0F0F0F', colorTextSecondary: '#424245', colorTextPlaceholder: '#A1A1A6',
        colorBackground: '#FFFFFF', colorDanger: '#B4462C', colorIcon: '#6E6E73', iconColor: '#6E6E73',
        borderRadius: '6px', spacingUnit: '4px', gridRowSpacing: '14px', gridColumnSpacing: '14px'
      },
      rules: {
        '.Label': { fontSize: '13px', fontWeight: '550', color: '#424245', marginBottom: '7px' },
        '.Input': { border: '1px solid #D2D2D7', boxShadow: 'none', padding: '14px 16px' },
        '.Input:hover': { borderColor: '#B9B4A8' },
        '.Input:focus': { borderColor: '#0F0F0F', boxShadow: '0 0 0 3px rgba(19, 19, 19, .08)' },
        '.Input--invalid': { borderColor: '#B4462C', boxShadow: 'none' },
        '.Error': { fontSize: '13px' },
        '.Tab': { border: '1px solid #D2D2D7', boxShadow: 'none' },
        '.Tab:hover': { borderColor: '#B9B4A8' },
        '.Tab--selected, .Tab--selected:hover, .Tab--selected:focus': { borderColor: '#0F0F0F', boxShadow: '0 0 0 1px #0F0F0F' }
      }
    };
  }
  function fonts() {
    return [
      { family: 'Geist', src: 'url(' + location.origin + '/assets/fonts/geist-latin-wght-normal.woff2)', weight: '100 900', unicodeRange: 'U+0000-00FF, U+2000-206F, U+20AC' },
      { family: 'Geist', src: 'url(' + location.origin + '/assets/fonts/geist-latin-ext-wght-normal.woff2)', weight: '100 900', unicodeRange: 'U+0100-02BA, U+1E00-1EFF' }
    ];
  }

  function payCurrency() { return PAY_CURRENCIES.indexOf(T.state.currency) !== -1 ? T.state.currency : 'EUR'; }

  function cartItems() {
    if (PREVIEW) return [{ key: 'preview', slug: 'engwe-m20', sel: { color: 'green', battery: 'single' }, qty: 1 }];
    return T.cart.items();
  }

  function countryOptions(selected) {
    var dn = null;
    try { dn = new Intl.DisplayNames([T.locale()], { type: 'region' }); } catch (e) {}
    return CAT.euCountries.map(function (c) { return { c: c, n: dn ? dn.of(c) : c }; })
      .sort(function (a, b) { return a.n.localeCompare(b.n, T.locale()); })
      .map(function (o) { return '<option value="' + o.c + '"' + (o.c === selected ? ' selected' : '') + '>' + T.esc(o.n) + '</option>'; }).join('');
  }

  function field(id, key, type, auto, opts) {
    opts = opts || {};
    var v = form[id] != null ? form[id] : '';
    return '<div class="field' + (opts.cls ? ' ' + opts.cls : '') + '"><label for="co-' + id + '">' + T.t(key) + '</label>' +
      '<input class="input" id="co-' + id + '" name="' + id + '" type="' + (type || 'text') + '"' + (auto ? ' autocomplete="' + auto + '"' : '') +
      (opts.optional ? '' : ' required') + ' value="' + T.esc(v) + '"></div>';
  }

  function stepsHTML(active) {
    var steps = [T.t('cart.title'), T.t('co.delivery'), T.t('co.payment')];
    return '<div class="co__steps" aria-label="' + T.t('co.title') + '">' + steps.map(function (s, i) {
      return (i ? '<i aria-hidden="true"></i>' : '') + (i === active ? '<b aria-current="step">' + s + '</b>' : '<span>' + s + '</span>');
    }).join('') + '</div>';
  }

  function summaryHTML(items, cur, shipPrice) {
    var sub = T.cart.subtotal(cur, items);
    return '<aside class="co__summary" aria-label="' + T.t('co.summary') + '">' +
      '<h2 class="h3">' + T.t('co.summary') + '</h2>' +
      '<div>' + items.map(function (i) {
        var p = CAT.bySlug(i.slug);
        var sold = p.stock <= 0;
        return '<div class="line-item"><span class="line-item__img">' + T.thumbHTML(p, i.sel && i.sel.color) + '</span>' +
          '<div><a class="line-item__name" href="' + T.url(p.slug) + '">' + T.esc(p.name) + '</a>' +
          '<div class="line-item__meta">' + T.esc(T.selLabel(p, i.sel)) + '</div>' +
          '<div class="line-item__meta">' + T.t('cart.qty') + ': ' + i.qty + '</div>' +
          (sold ? '<span class="pill pill--soldout" style="margin-top:10px"><span class="dot"></span>' + T.t('soldout') + '</span>' : '') + '</div>' +
          '<div class="line-item__price">' + T.money(T.cart.lineTotal(i, cur), cur) + '</div></div>';
      }).join('') + '</div>' +
      '<dl class="co__totals">' +
        '<div><dt>' + T.t('cart.subtotal') + '</dt><dd>' + T.money(sub, cur) + '</dd></div>' +
        '<div><dt>' + T.t('cart.shipping') + '</dt><dd>' + (shipPrice ? T.money(shipPrice, cur) : T.t('cart.included')) + '</dd></div>' +
        '<div class="co__total"><dt>' + T.t('cart.total') + '</dt><dd>' + T.money(sub + shipPrice, cur) + '<small>' + T.t('co.vatIncl') + '</small></dd></div>' +
      '</dl>' +
      (cur !== T.state.currency ? '<p class="notice notice--neutral">' + T.icon('euro') + '<span>' + T.t('co.eurNote') + '</span></p>' : '') +
      '<div class="co__assure">' +
        '<span>' + T.icon('undo') + T.t('bar.withdraw') + '</span>' +
        '<span>' + T.icon('shield') + T.t('bar.guarantee') + '</span>' +
        '<span>' + T.icon('lock') + T.t('co.secure') + '</span>' +
      '</div>' +
      '<a class="link-arrow" href="elcykler.html">' + T.icon('arrowL') + T.t('co.back') + '</a>' +
    '</aside>';
  }

  function emptyHTML() {
    return '<section class="nf"><div class="stack" style="justify-items:center;gap:20px;max-width:560px">' +
      '<span class="co__icon">' + T.icon('bag') + '</span>' +
      '<h1 class="h2">' + T.t('co.empty') + '</h1>' +
      '<p class="lead">' + T.t('co.emptyText') + '</p>' +
      '<a class="btn btn--primary" href="elcykler.html">' + T.t('cart.browse') + T.icon('arrow', 'arrow') + '</a></div></section>';
  }

  function successHTML() {
    return '<section class="nf"><div class="stack" style="justify-items:center;gap:20px;max-width:600px">' +
      '<span class="co__icon co__icon--ok">' + T.icon('check') + '</span>' +
      '<h1 class="h2">' + T.t('co.success') + '</h1>' +
      '<p class="lead">' + T.t('co.successText') + '</p>' +
      '<div class="co__done" data-co-done hidden></div>' +
      '<p class="small muted">' + T.esc(CFG.company.email) + '</p>' +
      '<a class="btn btn--primary" href="index.html">' + T.t('nav.home') + T.icon('arrow', 'arrow') + '</a></div></section>';
  }
  // Order number and lines from Stripe, so the customer sees what they bought
  function loadOrder(m) {
    var id = params.get('session_id');
    if (!id) return;
    fetch(CFG.payments.endpoint + '?session_id=' + encodeURIComponent(id)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var box = m.querySelector('[data-co-done]');
      if (!d || !box) return;
      var cur = String(d.currency || 'eur').toUpperCase();
      box.innerHTML = (d.ref ? '<p class="co__done-ref">' + T.t('co.ref') + ' <b>' + T.esc(d.ref) + '</b></p>' : '') +
        '<dl>' + (d.items || []).map(function (i) { return '<div><dt>' + i.qty + ' × ' + T.esc(i.name) + '</dt><dd>' + T.money(i.amount / 100, cur) + '</dd></div>'; }).join('') +
        '<div class="co__done-total"><dt>' + T.t('co.paidTotal') + '</dt><dd>' + T.money(d.total / 100, cur) + '</dd></div></dl>';
      box.hidden = false;
    }).catch(function () {});
  }

  // Step 2 shows what the customer typed in one small card, with a way back to change it
  function reviewHTML(shipOpt) {
    var dn = null;
    try { dn = new Intl.DisplayNames([T.locale()], { type: 'region' }); } catch (e) {}
    var addr = [(form.first + ' ' + form.last).trim(), form.address + (form.address2 ? ', ' + form.address2 : ''), form.zip + ' ' + form.city, dn ? dn.of(form.country) : form.country];
    return '<div class="co__review">' +
      '<div class="co__review-row"><span class="co__review-l">' + T.t('co.contact') + '</span><span class="co__review-v">' + T.esc(form.email) + '<br>' + T.esc(form.phone) + '</span></div>' +
      '<div class="co__review-row"><span class="co__review-l">' + T.t('co.delivery') + '</span><span class="co__review-v">' + addr.map(T.esc).join('<br>') +
        '<small>' + T.esc(T.L(shipOpt.label)) + ' · ' + T.co(T.L(CFG.shipping.deliveryTime)) + '</small></span></div>' +
      '<button class="co__edit" type="button" data-co-edit>' + T.t('co.edit') + '</button>' +
    '</div>';
  }

  // The logos of what works today, and the ones still on their way
  function methodsHTML() {
    var soon = (CFG.payments.soon || []).length;
    return '<div class="co__methods">' + T.paymarks(false, 'now') +
      (soon ? '<span class="co__soon">' + T.paymarks(false, 'soon') + '<span>' + T.t('co.soon') + '</span></span>' : '') + '</div>';
  }

  T.pages.checkout = function () {
    var m = document.getElementById('main'), f = m.cloneNode(false);
    m.parentNode.replaceChild(f, m);
    m = f;
    PAY.tk++; // a payment form still being set up for the old page is dropped

    if (STATUS === 'success') {
      T.cart.clear();
      m.innerHTML = successHTML();
      loadOrder(m);
      return;
    }

    var items = cartItems();
    if (!items.length) { m.innerHTML = emptyHTML(); return; }

    var cur = payCurrency();
    var ship = CFG.shipping.options;
    if (!form.method || !ship.some(function (o) { return o.id === form.method; })) form.method = ship[0].id;
    var shipOpt = ship.filter(function (o) { return o.id === form.method; })[0];
    var shipPrice = shipOpt.prices[cur] || 0;
    var total = T.cart.subtotal(cur, items) + shipPrice;
    if (!form.country) form.country = CAT.euCountries.indexOf(T.state.country) !== -1 ? T.state.country : 'DK';

    var soldOut = items.filter(function (i) { return CAT.bySlug(i.slug).stock <= 0; });
    if (payStatus === null && !PREVIEW) askStatus();
    var closed = !PREVIEW && payStatus !== null && !payOpen();
    var blocked = PREVIEW || soldOut.length > 0 || !payOpen();
    var paying = PAY.stage === 'pay' && !blocked;
    if (!paying) PAY.stage = 'details';

    var notices = '';
    if (STATUS === 'cancel') notices += '<p class="notice notice--neutral">' + T.icon('info') + '<span>' + T.t('co.cancel') + '</span></p>';
    if (!PREVIEW) soldOut.forEach(function (i) {
      notices += '<p class="notice notice--warn">' + T.icon('info') + '<span>' + T.t('co.soldout', { name: T.esc(CAT.bySlug(i.slug).name) }) + ' <a href="' + T.url(i.slug) + '">' + T.t('stock.cta') + '</a></span></p>';
    });
    if (closed && !soldOut.length) notices += '<p class="notice notice--warn">' + T.icon('info') + '<span>' + T.t('co.disabled', { email: '<a href="mailto:' + T.esc(CFG.company.email) + '">' + T.esc(CFG.company.email) + '</a>' }) + '</span></p>';
    if (!PREVIEW && payOpen() && payStatus.mode === 'test') notices += '<p class="notice notice--neutral">' + T.icon('info') + '<span>' + T.t('co.test') + '</span></p>';

    var detailsHTML =
      '<fieldset class="co__block"><legend class="sr-only">' + T.t('co.contact') + '</legend><h2 class="h3"><span class="n">01</span>' + T.t('co.contact') + '</h2>' +
        '<div class="co__row">' + field('email', 'co.email', 'email', 'email') + field('phone', 'co.phone', 'tel', 'tel') + '</div>' +
      '</fieldset>' +
      '<fieldset class="co__block"><legend class="sr-only">' + T.t('co.delivery') + '</legend><h2 class="h3"><span class="n">02</span>' + T.t('co.delivery') + '</h2>' +
        '<div class="co__row">' + field('first', 'co.first', 'text', 'given-name') + field('last', 'co.last', 'text', 'family-name') + '</div>' +
        field('address', 'co.address', 'text', 'address-line1') +
        field('address2', 'co.address2', 'text', 'address-line2', { optional: true }) +
        '<div class="co__row co__row--3">' + field('zip', 'co.zip', 'text', 'postal-code') + field('city', 'co.city', 'text', 'address-level2') + '</div>' +
        '<div class="field"><label for="co-country">' + T.t('co.country') + '</label><select class="select" id="co-country" name="country" autocomplete="country">' + countryOptions(form.country) + '</select>' +
          '<p class="form-note">' + T.t('footer.euOnly') + '</p></div>' +
        '<div class="field"><span class="field__label">' + T.t('co.method') + '</span><div class="choice">' + ship.map(function (o) {
          var pr = o.prices[cur] || 0;
          return '<label><input type="radio" name="method" value="' + o.id + '"' + (o.id === form.method ? ' checked' : '') + '>' +
            '<span><span class="choice__t">' + T.esc(T.L(o.label)) + '</span><br><span class="choice__d">' + T.esc(T.L(o.detail)) + ' · ' + T.co(T.L(CFG.shipping.deliveryTime)) + '</span></span>' +
            '<span class="choice__r">' + (pr ? T.money(pr, cur) : T.t('cart.included')) + '</span></label>';
        }).join('') + '</div></div>' +
      '</fieldset>' +
      '<fieldset class="co__block"><legend class="sr-only">' + T.t('co.payment') + '</legend><h2 class="h3"><span class="n">03</span>' + T.t('co.payment') + '</h2>' +
        methodsHTML() +
        '<label class="check"><input type="checkbox" name="terms" id="co-terms"' + (form.terms ? ' checked' : '') + '><span>' + T.t('co.terms') + '</span></label>' +
        '<p class="field__error" role="alert"' + (PAY.err ? '' : ' hidden') + ' data-co-error>' + T.esc(PAY.err || '') + '</p>' +
        '<button class="btn btn--primary btn--block btn--lg" type="submit"' + (blocked ? ' disabled aria-disabled="true"' : '') + ' data-co-next>' +
          (blocked ? T.icon('lock') + (soldOut.length ? T.t('soldout') : closed ? T.t('co.closedBtn') : T.t('co.pay')) : T.t('co.pay') + T.icon('arrow', 'arrow')) + '</button>' +
        '<p class="co__fine">' + T.icon('lock') + '<span>' + T.t('co.payNote') + '</span></p>' +
      '</fieldset>';

    var payHTML =
      reviewHTML(shipOpt) +
      '<fieldset class="co__block co__block--pay"><legend class="sr-only">' + T.t('co.payment') + '</legend><h2 class="h3"><span class="n">03</span>' + T.t('co.payment') + '</h2>' +
        '<div class="co__express" data-co-express hidden></div>' +
        '<div class="co__or" data-co-or hidden><span>' + T.t('co.orCard') + '</span></div>' +
        '<div class="co__card" data-co-card><div class="co__skel" data-co-skel aria-hidden="true"><i></i><i></i><i></i></div>' +
          '<p class="sr-only" role="status">' + T.t('co.loading') + '</p></div>' +
        methodsHTML() +
        '<p class="field__error" role="alert" hidden data-co-error></p>' +
        '<button class="btn btn--primary btn--block btn--lg" type="submit" disabled data-co-pay>' + T.icon('lock') + '<span data-co-paylabel>' + T.t('co.payNow', { amount: T.money(total, cur) }) + '</span></button>' +
        '<p class="co__fine">' + T.icon('lock') + '<span>' + T.t('co.sca') + ' ' + T.t('co.payNote') + '</span></p>' +
      '</fieldset>';

    m.innerHTML =
      (PREVIEW ? '<div class="preview-banner" role="status">' + T.t('co.preview') + '</div>' : '') +
      '<div class="wrap">' +
        '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">' + T.t('nav.home') + '</a>' + T.icon('chev') + '<span>' + T.t('co.title') + '</span></nav>' +
        '<div class="co">' +
          '<form class="co__form' + (paying ? ' is-paying' : '') + '" novalidate data-co-form>' +
            stepsHTML(paying ? 2 : 1) +
            '<h1 class="h2" style="margin-bottom:28px">' + T.t('co.title') + '</h1>' +
            (notices ? '<div class="stack" style="gap:10px;margin-bottom:28px">' + notices + '</div>' : '') +
            (paying ? payHTML : detailsHTML) +
          '</form>' +
          summaryHTML(items, cur, shipPrice) +
        '</div>' +
      '</div>';
    PAY.err = '';

    var fm = $('[data-co-form]', m);
    // Remember what was typed so a language/currency switch never wipes the form
    fm.addEventListener('input', function (e) {
      var el = e.target; if (!el.name) return;
      form[el.name] = el.type === 'checkbox' ? el.checked : el.value;
    });
    fm.addEventListener('change', function (e) {
      var el = e.target; if (!el.name) return;
      form[el.name] = el.type === 'checkbox' ? el.checked : el.value;
      if (el.name === 'method') T.pages.checkout(); // shipping price may change
    });

    if (paying) {
      $('[data-co-edit]', fm).addEventListener('click', function () {
        PAY.stage = 'details'; T.pages.checkout();
        var first = $('#co-email'); if (first) first.focus();
      });
      fm.addEventListener('submit', function (e) { e.preventDefault(); pay(fm); });
      if (!PREVIEW && window.matchMedia('(max-width: 980px)').matches) fm.scrollIntoView({ block: 'start' });
      mountPayment(fm, items, cur, total);
      return;
    }

    if (payOpen() && !PREVIEW) loadStripe().catch(function () {}); // so step 2 opens fast

    fm.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('[data-co-error]', fm);
      if (blocked) return;
      $$('[aria-invalid]', fm).forEach(function (x) { x.removeAttribute('aria-invalid'); });
      var required = ['email', 'phone', 'first', 'last', 'address', 'zip', 'city'];
      var bad = required.filter(function (k) { return !String(form[k] || '').trim(); })[0];
      if (!bad && !T.validEmail(form.email)) bad = 'email';
      if (bad) {
        var el = $('#co-' + bad, fm); el.setAttribute('aria-invalid', 'true'); el.focus();
        err.hidden = false; err.textContent = bad === 'email' && form.email ? T.t('form.invalidEmail') : T.t('co.required');
        return;
      }
      if (!form.terms) { err.hidden = false; err.textContent = T.t('co.acceptTerms'); $('#co-terms', fm).focus(); return; }
      PAY.stage = 'pay';
      T.pages.checkout();
    });
  };

  // Step 2: make a Checkout Session for exactly this cart and address, then show
  // Apple Pay / Google Pay and the card form for it
  function mountPayment(fm, items, cur, total) {
    var tk = PAY.tk;
    PAY.actions = null;
    var btn = $('[data-co-pay]', fm), err = $('[data-co-error]', fm);
    function back(msg) { // something went wrong before the form was up: back to step 1 with the reason
      if (tk !== PAY.tk) return;
      PAY.stage = 'details'; PAY.err = msg; T.pages.checkout();
    }
    var secret = fetch(CFG.payments.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        test: TEST,
        items: items.map(function (i) { return { slug: i.slug, sel: i.sel, qty: i.qty }; }),
        currency: cur,
        lang: T.state.lang,
        method: form.method,
        customer: {
          email: form.email, phone: form.phone, first: form.first, last: form.last,
          address: form.address, address2: form.address2 || '', zip: form.zip, city: form.city, country: form.country
        }
      })
    }).then(function (r) { return r.json().then(function (d) { if (!r.ok || !d.clientSecret) throw d; return d.clientSecret; }); });

    Promise.all([loadStripe(), secret]).then(function (res) {
      if (tk !== PAY.tk) return;
      var stripe = window.Stripe(payStatus.pk, { locale: T.state.lang });
      var name = (form.first + ' ' + form.last).trim();
      var checkout = stripe.initCheckoutElementsSdk({
        clientSecret: res[1],
        elementsOptions: { appearance: appearance(), fonts: fonts(), loader: 'never' },
        defaultValues: {
          billingAddress: { name: name, address: { line1: form.address, line2: form.address2 || '', city: form.city, postal_code: form.zip, country: form.country } }
        }
      });

      // The card form: card number, expiry and CVC (the address is the delivery address from step 1)
      var card = checkout.createPaymentElement({
        layout: 'tabs',
        wallets: { applePay: 'never', googlePay: 'never', link: 'never' },
        fields: { billingDetails: { address: 'if_required' } }
      });
      card.on('ready', function () {
        var sk = $('[data-co-skel]', fm); if (sk) sk.remove();
        $('[data-co-card]', fm).classList.add('is-ready');
      });
      card.on('loaderror', function () { back(T.t('co.error', { email: CFG.company.email })); });
      card.mount($('[data-co-card]', fm));

      // Apple Pay / Google Pay, when the customer's device has one of them
      var express = checkout.createExpressCheckoutElement({
        buttonHeight: 50,
        buttonType: { applePay: 'buy', googlePay: 'buy' },
        buttonTheme: { applePay: 'black', googlePay: 'black' },
        layout: { maxColumns: 2, overflow: 'never' },
        paymentMethods: { applePay: 'always', googlePay: 'always', link: 'never', paypal: 'never', amazonPay: 'never', klarna: 'never' }
      });
      express.on('availablepaymentmethodschange', function (e) {
        var any = !!e.paymentMethods && Object.keys(e.paymentMethods).some(function (k) { return e.paymentMethods[k]; });
        $('[data-co-express]', fm).hidden = !any;
        $('[data-co-or]', fm).hidden = !any;
      });
      express.mount($('[data-co-express]', fm));

      checkout.on('change', function (session) {
        if (tk !== PAY.tk) return;
        btn.disabled = !session.canConfirm;
        paintTotal(session);
      });

      var ready = checkout.loadActions();
      // Listen right away, so a quick tap on Apple Pay / Google Pay waits for Stripe instead of getting lost
      express.on('confirm', function (ev) {
        err.hidden = true;
        ready.then(function (r) {
          if (r.type === 'success') return r.actions.confirm({ expressCheckoutConfirmEvent: ev }).then(showResult);
        });
      });
      ready.then(function (r) {
        if (tk !== PAY.tk) return;
        if (r.type !== 'success') { back(T.t('co.error', { email: CFG.company.email })); return; }
        PAY.actions = r.actions;
        var session = r.actions.getSession();
        paintTotal(session);
        btn.disabled = !session.canConfirm;
      });
    }).catch(function (d) {
      if (d && d.code === 'sold_out') back(T.t('co.soldout', { name: d.name || '' }));
      else back(T.t('co.error', { email: CFG.company.email }));
    });

    // The amount on the button comes from Stripe, so it is exactly what will be charged
    function paintTotal(session) {
      var t = session && session.total && session.total.total;
      if (!t) return;
      var shown = t.minorUnitsAmount != null ? T.money(t.minorUnitsAmount / 100, cur) : t.amount;
      $('[data-co-paylabel]', fm).textContent = T.t('co.payNow', { amount: shown });
      btn.setAttribute('data-amount', t.amount);
    }
  }

  function pay(fm) {
    var btn = $('[data-co-pay]', fm), err = $('[data-co-error]', fm);
    if (!PAY.actions || btn.disabled) return;
    err.hidden = true;
    btn.disabled = true; btn.classList.add('is-loading');
    // On success Stripe takes the customer to checkout.html?status=success (the return_url)
    PAY.actions.confirm().then(showResult).catch(function () { showResult({ type: 'error', error: {} }); });
  }

  function showResult(result) {
    if (!result || result.type !== 'error') return;
    var btn = $('[data-co-pay]'), err = $('[data-co-error]');
    if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }
    if (err) { err.hidden = false; err.textContent = (result.error && result.error.message) || T.t('co.error', { email: CFG.company.email }); }
  }
})();
