/**
 * TREKON — create a Stripe Checkout session (Netlify Function)
 *
 * The browser only sends WHAT the customer wants (bike, options, quantity) and
 * where it should go. Prices and stock are always read from the shared catalog
 * here on the server, so nobody can change a price or buy a sold-out bike by
 * editing the page.
 *
 * Environment variables (Netlify → Site configuration → Environment variables):
 *   STRIPE_SECRET_KEY   sk_live_... (or sk_test_... while testing)   — required
 *   SITE_URL            https://trekonbikes.eu                        — optional
 *
 * Payment methods (MobilePay, cards, Klarna, Apple Pay, Google Pay) are switched
 * on in the Stripe Dashboard → Settings → Payment methods. Checkout shows the
 * ones that work for the customer's country and currency.
 *
 * The amount is only RESERVED (capture_method = manual). Capture it in Stripe
 * when the bike ships. Card reservations expire after 7 days.
 */
'use strict';

const CAT = require('../../assets/js/catalog.js');
const CFG = loadConfig();

const PAY_CURRENCIES = ['EUR', 'DKK', 'SEK', 'PLN'];
const STRIPE_LOCALES = { da: 'da', en: 'en', sv: 'sv', de: 'de', pl: 'pl' };
const MAX_QTY = 5;

// config.js is written for the browser (window.TREKON_CONFIG = {...}); read it without a browser.
function loadConfig() {
  try {
    const fs = require('fs');
    const path = require('path');
    const src = fs.readFileSync(path.join(__dirname, '../../assets/js/config.js'), 'utf8');
    const sandbox = { window: {} };
    new Function('window', src)(sandbox.window);
    return sandbox.window.TREKON_CONFIG || {};
  } catch (e) {
    return {};
  }
}

function reply(status, body) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(body)
  };
}

const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 200);

function label(v, lang) { return v ? (v[lang] || v.en || v.da || '') : ''; }

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { code: 'method' });

  // 1. Payments must be switched on — both in config.js and with a Stripe key
  const key = process.env.STRIPE_SECRET_KEY;
  if (!CFG.payments || !CFG.payments.enabled || !key) return reply(503, { code: 'not_enabled' });

  let input;
  try { input = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { code: 'bad_json' }); }

  const lang = STRIPE_LOCALES[input.lang] ? input.lang : 'en';
  const currency = PAY_CURRENCIES.includes(input.currency) ? input.currency : 'EUR';
  const items = Array.isArray(input.items) ? input.items.slice(0, 10) : [];
  if (!items.length) return reply(400, { code: 'empty' });

  // 2. Check every line against the catalog (exists, valid options, in stock)
  const lines = [];
  for (const it of items) {
    const p = CAT.bySlug(str(it.slug, 80));
    if (!p) return reply(400, { code: 'unknown_product' });
    const qty = Math.floor(Number(it.qty));
    if (!(qty >= 1 && qty <= MAX_QTY)) return reply(400, { code: 'bad_qty' });

    const sel = {};
    const parts = [];
    for (const opt of p.options || []) {
      const chosen = it.sel && it.sel[opt.id];
      const value = opt.values.find((v) => v.id === chosen) || opt.values[0];
      sel[opt.id] = value.id;
      parts.push(label(value.label, lang));
    }
    if (!(p.stock > 0) || qty > p.stock) return reply(409, { code: 'sold_out', name: p.name });

    const price = CAT.priceFor(p, sel)[currency];
    if (!(price > 0)) return reply(500, { code: 'no_price' });
    lines.push({ p, sel, qty, price, description: parts.join(' · ') });
  }

  // 3. Customer + delivery address (EU only)
  const c = input.customer || {};
  const customer = {
    email: str(c.email, 160), phone: str(c.phone, 40),
    name: (str(c.first, 80) + ' ' + str(c.last, 80)).trim(),
    line1: str(c.address, 160), line2: str(c.address2, 160),
    zip: str(c.zip, 20), city: str(c.city, 80), country: str(c.country, 2).toUpperCase()
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email)) return reply(400, { code: 'bad_email' });
  if (!customer.name || !customer.line1 || !customer.zip || !customer.city || !customer.phone) return reply(400, { code: 'missing_fields' });
  if (!CAT.euCountries.includes(customer.country)) return reply(400, { code: 'outside_eu' });

  const ship = ((CFG.shipping && CFG.shipping.options) || []).find((o) => o.id === input.method) || ((CFG.shipping && CFG.shipping.options) || [])[0];
  const shipAmount = ship ? (ship.prices[currency] || 0) : 0;

  // 4. Create the Stripe Checkout session
  const site = (process.env.SITE_URL || process.env.URL || CFG.siteUrl || '').replace(/\/$/, '');
  const f = new URLSearchParams();
  f.append('mode', 'payment');
  f.append('locale', STRIPE_LOCALES[lang]);
  f.append('customer_email', customer.email);
  f.append('success_url', site + '/checkout.html?status=success&session_id={CHECKOUT_SESSION_ID}');
  f.append('cancel_url', site + '/checkout.html?status=cancel');
  lines.forEach((l, i) => {
    f.append(`line_items[${i}][quantity]`, String(l.qty));
    f.append(`line_items[${i}][price_data][currency]`, currency.toLowerCase());
    f.append(`line_items[${i}][price_data][unit_amount]`, String(Math.round(l.price * 100)));
    f.append(`line_items[${i}][price_data][product_data][name]`, l.p.name);
    if (l.description) f.append(`line_items[${i}][price_data][product_data][description]`, l.description);
  });
  if (ship) {
    f.append('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
    f.append('shipping_options[0][shipping_rate_data][display_name]', label(ship.label, lang) || 'Delivery');
    f.append('shipping_options[0][shipping_rate_data][fixed_amount][amount]', String(Math.round(shipAmount * 100)));
    f.append('shipping_options[0][shipping_rate_data][fixed_amount][currency]', currency.toLowerCase());
  }
  // Only reserve the money now; capture when the bike ships
  f.append('payment_intent_data[capture_method]', 'manual');
  f.append('payment_intent_data[shipping][name]', customer.name);
  f.append('payment_intent_data[shipping][phone]', customer.phone);
  f.append('payment_intent_data[shipping][address][line1]', customer.line1);
  if (customer.line2) f.append('payment_intent_data[shipping][address][line2]', customer.line2);
  f.append('payment_intent_data[shipping][address][postal_code]', customer.zip);
  f.append('payment_intent_data[shipping][address][city]', customer.city);
  f.append('payment_intent_data[shipping][address][country]', customer.country);
  const summary = lines.map((l) => `${l.qty}× ${l.p.slug} ${JSON.stringify(l.sel)}`).join(' | ').slice(0, 480);
  f.append('metadata[order]', summary);
  f.append('metadata[phone]', customer.phone);
  f.append('metadata[language]', lang);
  f.append('payment_intent_data[metadata][order]', summary);

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: f.toString()
    });
    const data = await res.json();
    if (!res.ok || !data.url) {
      console.error('Stripe error', res.status, data && data.error && data.error.message);
      return reply(502, { code: 'stripe' });
    }
    return reply(200, { url: data.url });
  } catch (e) {
    console.error('Stripe request failed', e.message);
    return reply(502, { code: 'stripe' });
  }
};
