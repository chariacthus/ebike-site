/*!
 * TREKON — checkout
 *
 * Collects contact + delivery details, then hands over to Stripe Checkout
 * (cards, MobilePay, Klarna, Apple Pay, Google Pay) through the Vercel
 * function in api/checkout.mjs.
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

  function payCurrency() { return PAY_CURRENCIES.indexOf(T.state.currency) !== -1 ? T.state.currency : 'EUR'; }

  function cartItems() {
    if (PREVIEW) return [{ key: 'preview', slug: 'engwe-m20', sel: { color: 'green', battery: 'single' }, qty: 1 }];
    return T.cart.items();
  }

  // Picture of the chosen colour if we have one
  function lineImage(p, sel) {
    var color = sel && sel.color;
    var hit = color && (p.images || []).filter(function (im) { return im.color === color && im.kind === 's'; })[0];
    return T.img(p.slug, hit ? hit.src : p.cardImages[0], 560);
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
        return '<div class="line-item"><span class="line-item__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + lineImage(p, i.sel) + '" alt=""></span>' +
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

  T.pages.checkout = function () {
    var m = document.getElementById('main'), f = m.cloneNode(false);
    m.parentNode.replaceChild(f, m);
    m = f;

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
    if (!form.country) form.country = CAT.euCountries.indexOf(T.state.country) !== -1 ? T.state.country : 'DK';

    var soldOut = items.filter(function (i) { return CAT.bySlug(i.slug).stock <= 0; });
    if (payStatus === null && !PREVIEW) askStatus();
    var closed = !PREVIEW && payStatus !== null && !payOpen();
    var blocked = PREVIEW || soldOut.length > 0 || !payOpen();

    var notices = '';
    if (STATUS === 'cancel') notices += '<p class="notice notice--neutral">' + T.icon('info') + '<span>' + T.t('co.cancel') + '</span></p>';
    if (!PREVIEW) soldOut.forEach(function (i) {
      notices += '<p class="notice notice--warn">' + T.icon('info') + '<span>' + T.t('co.soldout', { name: T.esc(CAT.bySlug(i.slug).name) }) + ' <a href="' + T.url(i.slug) + '">' + T.t('stock.cta') + '</a></span></p>';
    });
    if (closed && !soldOut.length) notices += '<p class="notice notice--warn">' + T.icon('info') + '<span>' + T.t('co.disabled', { email: '<a href="mailto:' + T.esc(CFG.company.email) + '">' + T.esc(CFG.company.email) + '</a>' }) + '</span></p>';
    if (!PREVIEW && payOpen() && payStatus.mode === 'test') notices += '<p class="notice notice--neutral">' + T.icon('info') + '<span>' + T.t('co.test') + '</span></p>';

    m.innerHTML =
      (PREVIEW ? '<div class="preview-banner" role="status">' + T.t('co.preview') + '</div>' : '') +
      '<div class="wrap">' +
        '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">' + T.t('nav.home') + '</a>' + T.icon('chev') + '<span>' + T.t('co.title') + '</span></nav>' +
        '<div class="co">' +
          '<form class="co__form" novalidate data-co-form>' +
            stepsHTML(1) +
            '<h1 class="h2" style="margin-bottom:28px">' + T.t('co.title') + '</h1>' +
            (notices ? '<div class="stack" style="gap:10px;margin-bottom:28px">' + notices + '</div>' : '') +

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
              '<div class="co__pay">' + T.paymarks() + '<p class="small muted">' + T.t('co.payNote') + '</p></div>' +
              '<label class="check"><input type="checkbox" name="terms" id="co-terms"' + (form.terms ? ' checked' : '') + '><span>' + T.t('co.terms') + '</span></label>' +
              '<p class="field__error" role="alert" hidden data-co-error></p>' +
              '<button class="btn btn--primary btn--block btn--lg" type="submit"' + (blocked ? ' disabled aria-disabled="true"' : '') + ' data-co-pay>' + T.icon('lock') +
                (blocked ? (soldOut.length ? T.t('soldout') : closed ? T.t('co.closedBtn') : T.t('co.pay')) : T.t('co.pay') + ' · ' + T.money(T.cart.subtotal(cur, items) + shipPrice, cur)) + '</button>' +
              '<p class="tiny muted center">' + T.t('co.secure') + ' · Stripe · ' + T.t('cart.vat') + '</p>' +
            '</fieldset>' +
          '</form>' +
          summaryHTML(items, cur, shipPrice) +
        '</div>' +
      '</div>';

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

    fm.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('[data-co-error]', fm);
      var btn = $('[data-co-pay]', fm);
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
      err.hidden = true;
      btn.disabled = true; btn.classList.add('is-loading');

      fetch(CFG.payments.endpoint, {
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
      }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw d; return d; }); })
        .then(function (d) { if (!d.url) throw d; location.href = d.url; })
        .catch(function (d) {
          btn.disabled = false; btn.classList.remove('is-loading');
          err.hidden = false;
          if (d && d.code === 'sold_out') err.textContent = T.t('co.soldout', { name: d.name || '' });
          else err.textContent = T.t('co.error', { email: CFG.company.email });
        });
    });
  };
})();
