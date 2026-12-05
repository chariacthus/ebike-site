/**
 * TREKON — Stripe Checkout (Vercel Function, /api/checkout)
 *
 * GET                    → { ready, mode, pk }  Is payment open? ('live' key, or a
 *                                                 'test' key that only works from the
 *                                                 private link checkout.html?test=1)
 *                                                 pk = the publishable key for Stripe.js
 * GET ?session_id=cs_…   → a short summary of a finished order, for the thank-you page
 * POST                   → { clientSecret }     Creates a Checkout Session for the card
 *                                                 form on our own checkout page
 *
 * The browser only sends WHAT the customer wants (bike, options, quantity) and
 * the delivery address. Prices and stock are always read from the shared
 * catalog here on the server, so nobody can change a price by editing the page.
 *
 * How the payment works
 *  - The customer never leaves trekonbikes.eu: the card form, Apple Pay and Google Pay
 *    are Stripe Elements on checkout.html (ui_mode "elements"). Card numbers go straight
 *    from the customer's browser to Stripe and never touch this server.
 *  - 3-D Secure (MitID / the bank's app) pops up by itself when the card's bank asks for it.
 *  - Prices include VAT. Stripe Tax works out the VAT for the delivery country
 *    (automatic_tax, tax_behavior "inclusive"), so the customer pays exactly the
 *    price shown on the site in every EU country.
 *  - Delivery is included in the price, so there's no shipping line.
 *  - The amount is only RESERVED (capture_method = manual): Danish rules say a webshop
 *    may not charge before the item ships. Capture it in the Stripe Dashboard or app
 *    when the bike ships. Card reservations last 7 days.
 *  - Only the methods in config.js → payments.methods are offered (cards, which also
 *    carry Apple Pay and Google Pay). The ones in payments.soon (MobilePay, Klarna for
 *    now) are held back and shown as "coming soon" on the page. Anything else switched
 *    on in the Stripe Dashboard (Amazon Pay, Link …) stays off here.
 */
import { CAT, config, stripeMode, publishableKey, stripe, json, siteUrl, str, label, LANGS, EMAIL_RE } from './_lib/shop.mjs';

const PAY_CURRENCIES = ['EUR', 'DKK', 'SEK', 'PLN'];
const MAX_QTY = 5;
const TAX_CODE_BIKE = 'txcd_99999999'; // General – Tangible Goods
const INTEGRATION_ID = 'trekon-webshop-kqvhzrtm';

// config.js logos → Stripe payment method types (Apple Pay and Google Pay are card wallets)
const STRIPE_TYPES = { visa: 'card', mastercard: 'card', dankort: 'card', applepay: 'card', googlepay: 'card', mobilepay: 'mobilepay', klarna: 'klarna' };

function open(test) {
  const cfg = config();
  const mode = stripeMode();
  if (!cfg.payments || !cfg.payments.enabled || !mode || !publishableKey()) return false;
  return mode === 'live' || !!test; // a test key only works from checkout.html?test=1
}

// Short, readable order number, e.g. TRK-7KQ3MX
function orderRef() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return 'TRK-' + s;
}

export async function GET(request) {
  const id = new URL(request.url).searchParams.get('session_id');
  if (!id) {
    const cfg = config();
    const pk = publishableKey();
    return json(200, { ready: !!(cfg.payments && cfg.payments.enabled && stripeMode() && pk), mode: stripeMode(), pk });
  }
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return json(400, { code: 'bad_id' });
  try {
    const s = await stripe('GET', 'checkout/sessions/' + id, { expand: ['line_items'] });
    if (s.status !== 'complete') return json(404, { code: 'not_complete' });
    return json(200, {
      ref: (s.metadata && s.metadata.ref) || '',
      total: s.amount_total, tax: (s.total_details || {}).amount_tax || 0, currency: s.currency,
      items: (s.line_items.data || []).map((l) => ({ name: l.description, qty: l.quantity, amount: l.amount_total }))
    });
  } catch (e) {
    return json(404, { code: 'not_found' });
  }
}

export async function POST(request) {
  let input;
  try { input = await request.json(); } catch (e) { return json(400, { code: 'bad_json' }); }
  if (!open(input && input.test)) return json(503, { code: 'not_enabled' });

  const lang = LANGS.includes(input.lang) ? input.lang : 'en';
  const currency = PAY_CURRENCIES.includes(input.currency) ? input.currency : 'EUR';
  const items = Array.isArray(input.items) ? input.items.slice(0, 10) : [];
  if (!items.length) return json(400, { code: 'empty' });

  // 1. Check every line against the catalog (exists, valid options, in stock)
  const lines = [];
  for (const it of items) {
    const p = CAT.bySlug(str(it.slug, 80));
    if (!p) return json(400, { code: 'unknown_product' });
    const qty = Math.floor(Number(it.qty));
    if (!(qty >= 1 && qty <= MAX_QTY)) return json(400, { code: 'bad_qty' });
    const sel = {};
    const parts = [];
    for (const opt of p.options || []) {
      const chosen = it.sel && it.sel[opt.id];
      const value = opt.values.find((v) => v.id === chosen) || opt.values[0];
      sel[opt.id] = value.id;
      parts.push(label(value.label, lang));
    }
    if (!(p.stock > 0) || qty > p.stock) return json(409, { code: 'sold_out', name: p.name });
    const price = CAT.priceFor(p, sel)[currency]; // the sale price while a sale runs (catalog.js)
    if (!(price > 0)) return json(500, { code: 'no_price' });
    lines.push({ p, sel, qty, price, description: parts.join(' · ') });
  }

  // 2. Customer + delivery address (EU only)
  const c = input.customer || {};
  const cu = {
    email: str(c.email, 160), phone: str(c.phone, 40),
    name: (str(c.first, 80) + ' ' + str(c.last, 80)).trim(),
    line1: str(c.address, 160), line2: str(c.address2, 160),
    zip: str(c.zip, 20), city: str(c.city, 80), country: str(c.country, 2).toUpperCase()
  };
  if (!EMAIL_RE.test(cu.email)) return json(400, { code: 'bad_email' });
  if (!cu.name || !cu.line1 || !cu.zip || !cu.city || !cu.phone) return json(400, { code: 'missing_fields' });
  if (!CAT.euCountries.includes(cu.country)) return json(400, { code: 'outside_eu' });

  const address = { line1: cu.line1, line2: cu.line2, postal_code: cu.zip, city: cu.city, country: cu.country };
  const ref = orderRef();
  const summary = lines.map((l) => `${l.qty}× ${l.p.name}${l.description ? ' (' + l.description + ')' : ''}`).join(', ').slice(0, 450);
  const site = siteUrl();

  try {
    // 3. The customer, with the delivery address. Stripe Tax uses this address
    //    to pick the right country's VAT.
    const customer = await stripe('POST', 'customers', {
      email: cu.email, name: cu.name, phone: cu.phone,
      address, shipping: { name: cu.name, phone: cu.phone, address },
      preferred_locales: [lang],
      metadata: { source: 'trekonbikes.eu' }
    });

    // 4. The Checkout Session, paid with Stripe Elements on our own page
    const pay = config().payments || {};
    const allowed = [...new Set((pay.methods || []).filter((m) => !(pay.soon || []).includes(m)).map((m) => STRIPE_TYPES[m]).filter(Boolean))];
    const session = await stripe('POST', 'checkout/sessions', {
      mode: 'payment',
      ui_mode: 'elements',
      customer: customer.id,
      integration_identifier: INTEGRATION_ID,
      return_url: site + '/checkout.html?status=success&session_id={CHECKOUT_SESSION_ID}',
      allowed_payment_method_types: allowed.length ? allowed : ['card'],
      automatic_tax: { enabled: true },
      line_items: lines.map((l) => ({
        quantity: l.qty,
        price_data: {
          currency: currency.toLowerCase(),
          unit_amount: Math.round(l.price * 100),
          tax_behavior: 'inclusive',
          product_data: {
            name: l.p.name,
            description: l.description || undefined,
            tax_code: TAX_CODE_BIKE,
            images: site ? [`${site}/assets/img/bikes/${l.p.slug}/thumb.jpg`] : undefined,
            metadata: { slug: l.p.slug }
          }
        }
      })),
      payment_intent_data: {
        capture_method: 'manual', // reserve now, charge when the bike ships
        description: `${ref} · ${summary}`.slice(0, 500),
        metadata: { ref, order: summary, lang }
        // (The delivery address is on the customer; Stripe doesn't allow it here together with automatic tax.)
      },
      metadata: {
        ref,
        order: summary,
        lang,
        sale: CAT.campaignActive() ? CAT.campaign.id : '',
        items: JSON.stringify(lines.map((l) => ({ s: l.p.slug, o: l.sel, q: l.qty }))).slice(0, 500)
      }
    });
    return json(200, { clientSecret: session.client_secret });
  } catch (e) {
    console.error('Stripe checkout failed', e.status, e.code || '', e.message);
    return json(502, { code: 'stripe' });
  }
}
