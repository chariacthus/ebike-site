/**
 * TREKON — Stripe webhook (Vercel Function, /api/stripe-webhook)
 *
 * Stripe calls this after a checkout. Orders are confirmed here, not on the
 * thank-you page, because a customer can pay and close the tab before that
 * page loads.
 *
 * Events (choose these when you add the endpoint in Stripe → Developers → Webhooks):
 *   checkout.session.completed               the customer finished checkout
 *   checkout.session.async_payment_succeeded a delayed payment method went through
 *   checkout.session.async_payment_failed    a delayed payment method failed
 *
 * For each confirmed order it emails the customer an order confirmation (in their
 * language) and the shop an order notice, through Resend. The PaymentIntent gets
 * metadata confirmation=sent, so a repeated event never sends the emails twice.
 */
import crypto from 'node:crypto';
import { stripe, json, sendEmail, shopEmail } from './_lib/shop.mjs';
import { orderConfirmation, shopNotice } from './_lib/emails.mjs';

const TOLERANCE = 300; // seconds

// Stripe-Signature: t=timestamp,v1=signature[,v1=…]
function verify(raw, header, secret) {
  if (!header || !secret) return false;
  let t = null;
  const sigs = [];
  for (const part of header.split(',')) {
    const [k, v] = part.split('=');
    if (k === 't') t = v;
    else if (k === 'v1' && v) sigs.push(v);
  }
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > TOLERANCE) return false;
  const expected = Buffer.from(crypto.createHmac('sha256', secret).update(`${t}.${raw}`, 'utf8').digest('hex'), 'hex');
  return sigs.some((s) => {
    const got = Buffer.from(s, 'hex');
    return got.length === expected.length && crypto.timingSafeEqual(got, expected);
  });
}

async function confirmOrder(sessionId, livemode) {
  const s = await stripe('GET', 'checkout/sessions/' + sessionId, {
    expand: ['line_items.data.price.product', 'payment_intent', 'customer']
  });
  const pi = s.payment_intent;
  if (!pi || typeof pi !== 'object') return 'no_payment_intent';
  // Reserved (manual capture) or paid. Anything else waits for async_payment_succeeded.
  const ok = s.payment_status === 'paid' || ['requires_capture', 'succeeded'].includes(pi.status);
  if (!ok) return 'waiting:' + pi.status;
  if ((pi.metadata || {}).confirmation === 'sent') return 'already_sent';

  const customer = s.customer && typeof s.customer === 'object' ? s.customer : { email: s.customer_details && s.customer_details.email, name: s.customer_details && s.customer_details.name };
  const to = customer.email || (s.customer_details && s.customer_details.email);

  const mail = orderConfirmation(s, customer);
  const sentCustomer = to ? await sendEmail({ to, subject: mail.subject, html: mail.html, text: mail.text, replyTo: shopEmail() || undefined }) : false;

  const shop = shopEmail();
  if (shop) {
    const notice = shopNotice(s, customer, pi, livemode);
    await sendEmail({ to: shop, subject: notice.subject, html: notice.html, text: notice.text, replyTo: to || undefined });
  }

  if (sentCustomer) await stripe('POST', 'payment_intents/' + pi.id, { metadata: { confirmation: 'sent' } });
  return sentCustomer ? 'sent' : 'email_not_sent';
}

export async function POST(request) {
  const raw = await request.text();
  if (!verify(raw, request.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET)) {
    return json(400, { error: 'invalid signature' });
  }
  let event;
  try { event = JSON.parse(raw); } catch (e) { return json(400, { error: 'bad json' }); }

  try {
    const obj = event.data && event.data.object;
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      const result = await confirmOrder(obj.id, event.livemode);
      console.log('order', obj.id, (obj.metadata || {}).ref || '', result);
    } else if (event.type === 'checkout.session.async_payment_failed') {
      const shop = shopEmail();
      if (shop) await sendEmail({ to: shop, subject: `Betaling fejlede: ${(obj.metadata || {}).ref || obj.id}`, text: `Betalingen for ordre ${(obj.metadata || {}).ref || obj.id} gik ikke igennem. Kunden: ${(obj.customer_details || {}).email || ''}` });
    }
  } catch (e) {
    // Answer 500 so Stripe tries again later (it retries for up to 3 days)
    console.error('webhook failed', event.type, e.status || '', e.message);
    return json(500, { error: 'failed' });
  }
  return json(200, { received: true });
}
