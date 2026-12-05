/**
 * TREKON — newsletter and contact forms (Vercel Function, /api/form)
 *
 * POST { form: 'newsletter' | 'contact', email, … } → emails the shop (SHOP_EMAIL,
 * or company.email in config.js) through Resend. Newsletter sign-ups are also
 * added to a Resend audience when RESEND_AUDIENCE_ID is set.
 *
 * Answers 503 when Resend isn't set up; the page then offers an email link instead.
 */
import { json, sendEmail, shopEmail, str, esc, EMAIL_RE } from './_lib/shop.mjs';

const TOPICS = ['bike', 'order', 'return', 'complaint', 'other'];

export async function POST(request) {
  if (!process.env.RESEND_API_KEY || !shopEmail()) return json(503, { code: 'not_set_up' });

  let d;
  try { d = await request.json(); } catch (e) { return json(400, { code: 'bad_json' }); }
  if (d['bot-field']) return json(200, { ok: true }); // spam bots fill the hidden field

  const form = d.form === 'contact' ? 'contact' : 'newsletter';
  const email = str(d.email, 160);
  if (!EMAIL_RE.test(email)) return json(400, { code: 'bad_email' });
  const lang = str(d.language, 5);

  if (form === 'newsletter') {
    const audience = process.env.RESEND_AUDIENCE_ID;
    if (audience) {
      await fetch(`https://api.resend.com/audiences/${encodeURIComponent(audience)}/contacts`, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, unsubscribed: false })
      }).catch(() => {});
    }
    const ok = await sendEmail({
      to: shopEmail(), replyTo: email,
      subject: 'Ny tilmelding til nyhedsbrevet: ' + email,
      text: `${email} har tilmeldt sig nyhedsbrevet på trekonbikes.eu.\nSprog: ${lang}\nValuta: ${str(d.currency, 5)}`,
      html: `<p><strong>${esc(email)}</strong> har tilmeldt sig nyhedsbrevet på trekonbikes.eu.</p><p>Sprog: ${esc(lang)} · Valuta: ${esc(str(d.currency, 5))}</p>`
    });
    return ok ? json(200, { ok: true }) : json(502, { code: 'send_failed' });
  }

  const name = str(d.name, 120);
  const message = str(d.message, 5000);
  const topic = TOPICS.includes(d.topic) ? d.topic : 'other';
  const order = str(d.order, 60);
  const phone = str(d.phone, 40);
  if (!name || !message) return json(400, { code: 'missing_fields' });

  const ok = await sendEmail({
    to: shopEmail(), replyTo: email,
    subject: `[Kontakt: ${topic}] ${name}`,
    text: `${message}\n\n${name}\n${email}${phone ? '\n' + phone : ''}${order ? '\nOrdre: ' + order : ''}\nSprog: ${lang}`,
    html: `<p style="white-space:pre-wrap">${esc(message)}</p><hr><p>${esc(name)}<br><a href="mailto:${esc(email)}">${esc(email)}</a>${phone ? '<br>' + esc(phone) : ''}${order ? '<br>Ordre: ' + esc(order) : ''}<br>Emne: ${esc(topic)} · Sprog: ${esc(lang)}</p>`
  });
  return ok ? json(200, { ok: true }) : json(502, { code: 'send_failed' });
}
