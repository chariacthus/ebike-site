/**
 * TREKON — Stripe Checkout (Vercel Function, /api/checkout)
 *
 * GET                    → { ready, mode }   Is payment open? ('live' key, or a
 *                                              'test' key that only works from the
 *                                              private link checkout.html?test=1)
 * GET ?session_id=cs_…   → a short summary of a finished order, for the thank-you page
 * POST                   → { url }           Creates a Stripe Checkout Session
 *
 * The browser only sends WHAT the customer wants (bike, options, quantity) and
 * the delivery address. Prices and stock are always read from the shared
 * catalog here on the server, so nobody can change a price by editing the page.
 *
 * How the payment works
 *  - Prices include VAT. Stripe Tax works out the VAT for the delivery country
 *    (automatic_tax, tax_behavior "inclusive"), so the customer pays exactly the
 *    price shown on the site in every EU country.
 *  - Delivery is included in the price. It's said above Stripe's pay button,
 *    not as a 0 kr. line (Stripe would call that "Free").
 *  - The amount is only RESERVED (capture_method = manual). Capture it in the
 *    Stripe Dashboard when the bike ships. Card reservations last 7 days.
 *  - Payment methods (cards, MobilePay, Klarna, Apple Pay, Google Pay …) are
 *    switched on in the Stripe Dashboard. They are not listed here on purpose:
 *    Stripe shows the ones that fit the customer's country and currency.
 */
import { CAT, config, stripeMode, stripe, json, siteUrl, str, label, LANGS, EMAIL_RE } from './_lib/shop.mjs';

const PAY_CURRENCIES = ['EUR', 'DKK', 'SEK', 'PLN'];
const MAX_QTY = 5;
const TAX_CODE_BIKE = 'txcd_99999999'; // General – Tangible Goods
const INTEGRATION_ID = 'trekon-webshop-kqvhzrtm';

const SUBMIT_TEXT = {
  da: 'Levering er inkluderet i prisen og tager 3–7 hverdage. Beløbet reserveres nu og trækkes først, når cyklen bliver sendt.',
  en: 'Delivery is included in the price and takes 3–7 working days. The amount is reserved now and only charged when your bike ships.',
  sv: 'Leveransen ingår i priset och tar 3–7 arbetsdagar. Beloppet reserveras nu och dras först när cykeln skickas.',
  de: 'Die Lieferung ist im Preis enthalten und dauert 3–7 Werktage. Der Betrag wird jetzt reserviert und erst beim Versand des Fahrrads abgebucht.',
  pl: 'Dostawa jest wliczona w cenę i trwa 3–7 dni roboczych. Kwota zostanie teraz zarezerwowana i pobrana dopiero przy wysyłce roweru.'
};

function open(test) {
  const cfg = config();
  const mode = stripeMode();
  if (!cfg.payments || !cfg.payments.enabled || !mode) return false;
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
    return json(200, { ready: !!(cfg.payments && cfg.payments.enabled && stripeMode()), mode: stripeMode() });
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

    // 4. The Checkout Session
    const session = await stripe('POST', 'checkout/sessions', {
      mode: 'payment',
      customer: customer.id,
      locale: lang,
      integration_identifier: INTEGRATION_ID,
      success_url: site + '/checkout.html?status=success&session_id={CHECKOUT_SESSION_ID}',
      cancel_url: site + '/checkout.html?status=cancel' + (input.test ? '&test=1' : ''),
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
      custom_text: { submit: { message: SUBMIT_TEXT[lang] } },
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
    return json(200, { url: session.url });
  } catch (e) {
    console.error('Stripe checkout failed', e.status, e.code || '', e.message);
    return json(502, { code: 'stripe' });
  }
}
