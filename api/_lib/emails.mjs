/**
 * TREKON — order emails
 *  - orderConfirmation(): to the customer, in their language. Danish law asks for an
 *    order confirmation with the key terms in a form they can keep (forbrugeraftaleloven
 *    § 17, e-handelsloven § 13), so seller details, price, delivery, the right of
 *    withdrawal and the 2-year warranty are written out here, plus links to the full terms.
 *  - shopNotice(): to the shop, in Danish, with everything needed to pack and ship.
 */
import { config, filled, esc, label, money, siteUrl } from './shop.mjs';

const T = {
  da: {
    subject: 'Tak for din bestilling ({ref})',
    hi: 'Tak for din bestilling, {name}',
    intro: 'Vi har modtaget din ordre og gør cyklen klar til afsendelse. Her er en kopi til dig.',
    ref: 'Ordrenummer', date: 'Dato', qty: 'Antal', total: 'I alt', vat: 'Heraf moms', delivery: 'Levering', included: 'Inkluderet',
    reserved: 'Beløbet er reserveret på din betalingsmetode og bliver først trukket, når cyklen bliver sendt.',
    shipTo: 'Leveres til', shipText: 'Levering tager {time}. Vi skriver til dig, når cyklen er sendt.',
    rights: 'Dine rettigheder',
    withdraw: 'Du har 14 dages fortrydelsesret fra den dag, du modtager cyklen. Vil du fortryde købet, så skriv til os på {email} inden fristen. Du betaler selv for at sende cyklen retur ({cost}). Du får hele købsprisen tilbage senest 14 dage efter, at vi har modtaget din besked, men vi må vente med tilbagebetalingen, til vi har fået cyklen retur.',
    warranty: 'Du har 2 års reklamationsret, hvis der er fejl ved cyklen.',
    links: 'Handelsbetingelser', linksW: 'Fortrydelsesret og standardformular',
    questions: 'Har du spørgsmål, så svar bare på denne mail.',
    bye: 'Venlig hilsen', seller: 'Sælger'
  },
  en: {
    subject: 'Thanks for your order ({ref})',
    hi: 'Thanks for your order, {name}',
    intro: 'We have received your order and are getting your bike ready to ship. Here is a copy for you.',
    ref: 'Order number', date: 'Date', qty: 'Qty', total: 'Total', vat: 'Including VAT', delivery: 'Delivery', included: 'Included',
    reserved: 'The amount is reserved on your payment method and is only charged when your bike ships.',
    shipTo: 'Delivered to', shipText: 'Delivery takes {time}. We will email you when the bike has shipped.',
    rights: 'Your rights',
    withdraw: 'You have a 14-day right of withdrawal from the day you receive the bike. To withdraw, email us at {email} before the deadline. You pay the cost of returning the bike ({cost}). You get the full purchase price back no later than 14 days after we receive your message, but we may wait to refund until we have the bike back.',
    warranty: 'You have a 2-year legal guarantee if there is a fault with the bike.',
    links: 'Terms of sale', linksW: 'Right of withdrawal and standard form',
    questions: 'If you have any questions, just reply to this email.',
    bye: 'Best regards', seller: 'Seller'
  },
  sv: {
    subject: 'Tack för din beställning ({ref})',
    hi: 'Tack för din beställning, {name}',
    intro: 'Vi har tagit emot din order och gör cykeln redo för leverans. Här är en kopia till dig.',
    ref: 'Ordernummer', date: 'Datum', qty: 'Antal', total: 'Totalt', vat: 'Varav moms', delivery: 'Leverans', included: 'Ingår',
    reserved: 'Beloppet är reserverat på ditt betalsätt och dras först när cykeln skickas.',
    shipTo: 'Levereras till', shipText: 'Leveransen tar {time}. Vi mejlar dig när cykeln har skickats.',
    rights: 'Dina rättigheter',
    withdraw: 'Du har 14 dagars ångerrätt från den dag du tar emot cykeln. Vill du ångra köpet, mejla oss på {email} innan fristen löper ut. Du står själv för kostnaden att skicka tillbaka cykeln ({cost}). Du får tillbaka hela köpesumman senast 14 dagar efter att vi fått ditt meddelande, men vi får vänta med återbetalningen tills vi har fått tillbaka cykeln.',
    warranty: 'Du har 2 års reklamationsrätt om det är fel på cykeln.',
    links: 'Köpvillkor', linksW: 'Ångerrätt och standardformulär',
    questions: 'Har du frågor? Svara bara på det här mejlet.',
    bye: 'Vänliga hälsningar', seller: 'Säljare'
  },
  de: {
    subject: 'Vielen Dank für deine Bestellung ({ref})',
    hi: 'Vielen Dank für deine Bestellung, {name}',
    intro: 'Wir haben deine Bestellung erhalten und machen dein Fahrrad versandfertig. Hier ist eine Kopie für dich.',
    ref: 'Bestellnummer', date: 'Datum', qty: 'Menge', total: 'Gesamt', vat: 'Darin enthaltene MwSt.', delivery: 'Lieferung', included: 'Inklusive',
    reserved: 'Der Betrag ist auf deiner Zahlungsmethode reserviert und wird erst abgebucht, wenn dein Fahrrad versendet wird.',
    shipTo: 'Lieferadresse', shipText: 'Die Lieferung dauert {time}. Wir schreiben dir, sobald das Fahrrad unterwegs ist.',
    rights: 'Deine Rechte',
    withdraw: 'Du hast ein 14-tägiges Widerrufsrecht ab dem Tag, an dem du das Fahrrad erhältst. Für den Widerruf schreib uns vor Ablauf der Frist an {email}. Die Kosten der Rücksendung trägst du ({cost}). Du erhältst den vollen Kaufpreis spätestens 14 Tage nach Eingang deiner Nachricht zurück; wir dürfen die Rückzahlung aber verweigern, bis wir das Fahrrad zurückerhalten haben.',
    warranty: 'Du hast 2 Jahre gesetzliche Gewährleistung, falls das Fahrrad einen Mangel hat.',
    links: 'AGB', linksW: 'Widerrufsrecht und Muster-Widerrufsformular',
    questions: 'Bei Fragen antworte einfach auf diese E-Mail.',
    bye: 'Viele Grüße', seller: 'Verkäufer'
  },
  pl: {
    subject: 'Dziękujemy za zamówienie ({ref})',
    hi: 'Dziękujemy za zamówienie, {name}',
    intro: 'Otrzymaliśmy Twoje zamówienie i przygotowujemy rower do wysyłki. Oto kopia dla Ciebie.',
    ref: 'Numer zamówienia', date: 'Data', qty: 'Ilość', total: 'Razem', vat: 'W tym VAT', delivery: 'Dostawa', included: 'W cenie',
    reserved: 'Kwota jest zarezerwowana na Twojej metodzie płatności i zostanie pobrana dopiero przy wysyłce roweru.',
    shipTo: 'Adres dostawy', shipText: 'Dostawa trwa {time}. Napiszemy do Ciebie, gdy rower zostanie wysłany.',
    rights: 'Twoje prawa',
    withdraw: 'Masz 14 dni na odstąpienie od umowy od dnia otrzymania roweru. Aby odstąpić, napisz do nas na {email} przed upływem terminu. Koszt odesłania roweru ponosisz Ty ({cost}). Zwrócimy całą cenę zakupu najpóźniej w ciągu 14 dni od otrzymania Twojej wiadomości, ale możemy wstrzymać zwrot do czasu otrzymania roweru.',
    warranty: 'Masz 2 lata rękojmi, jeśli rower okaże się wadliwy.',
    links: 'Regulamin sprzedaży', linksW: 'Prawo odstąpienia i wzór formularza',
    questions: 'Masz pytania? Po prostu odpowiedz na tego maila.',
    bye: 'Pozdrawiamy', seller: 'Sprzedawca'
  }
};

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));

function sellerLines() {
  const c = config().company || {};
  return [
    filled(c.legalName) ? c.legalName : (c.brand || 'Trekon'),
    filled(c.address) ? c.address : '',
    [filled(c.postcode) ? c.postcode : '', filled(c.city) ? c.city : ''].filter(Boolean).join(' '),
    label(c.country, 'en'),
    filled(c.cvr) ? 'CVR ' + c.cvr : '',
    c.email || ''
  ].filter(Boolean);
}

function countryName(code, lang) {
  try { return new Intl.DisplayNames([lang || 'en'], { type: 'region' }).of(code); } catch (e) { return code; }
}
function addressLines(cust, lang) {
  const s = (cust && cust.shipping) || {};
  const a = s.address || {};
  return [s.name, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(' '), a.country ? countryName(a.country, lang) : ''].filter(Boolean);
}

function dateText(lang, unix) {
  const locale = { da: 'da-DK', en: 'en-GB', sv: 'sv-SE', de: 'de-DE', pl: 'pl-PL' }[lang];
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Copenhagen' }).format(new Date(unix * 1000));
}

// The same simple layout for both emails: light page, white card, black text, lime dot
function layout(inner, preheader) {
  const site = siteUrl();
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#F4F4F1;color:#0F0F0F;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55">
<div style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F4F1"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 4px 20px"><a href="${esc(site)}" style="text-decoration:none;color:#0F0F0F;font-size:26px;font-weight:800;letter-spacing:-0.5px">trekon<span style="color:#9BC21F">.</span></a></td></tr>
<tr><td style="background:#FFFFFF;border:1px solid #E3E3DE;border-radius:16px;padding:32px 28px">${inner}</td></tr>
<tr><td style="padding:20px 4px;color:#7C7C76;font-size:12.5px">${sellerLines().map(esc).join(' · ')}</td></tr>
</table></td></tr></table></body></html>`;
}

function itemsTable(session, lang, t) {
  const rows = (session.line_items.data || []).map((l) => `<tr>
<td style="padding:12px 0;border-bottom:1px solid #EAEAE5"><strong>${esc(l.description)}</strong>${l.price && l.price.product && l.price.product.description ? `<br><span style="color:#7C7C76;font-size:13.5px">${esc(l.price.product.description)}</span>` : ''}<br><span style="color:#7C7C76;font-size:13.5px">${t.qty}: ${l.quantity}</span></td>
<td align="right" style="padding:12px 0;border-bottom:1px solid #EAEAE5;white-space:nowrap;vertical-align:top">${esc(money(l.amount_total, session.currency, lang))}</td></tr>`).join('');
  const tax = (session.total_details || {}).amount_tax || 0;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 4px">${rows}
<tr><td style="padding:12px 0 2px;color:#4A4A46">${t.delivery}</td><td align="right" style="padding:12px 0 2px;color:#4A4A46">${t.included}</td></tr>
<tr><td style="padding:8px 0 2px;font-size:17px"><strong>${t.total}</strong></td><td align="right" style="padding:8px 0 2px;font-size:17px;white-space:nowrap"><strong>${esc(money(session.amount_total, session.currency, lang))}</strong></td></tr>
${tax ? `<tr><td style="color:#7C7C76;font-size:13.5px">${t.vat}</td><td align="right" style="color:#7C7C76;font-size:13.5px;white-space:nowrap">${esc(money(tax, session.currency, lang))}</td></tr>` : ''}
</table>`;
}

export function orderConfirmation(session, customer) {
  const cfg = config();
  const lang = T[(session.metadata || {}).lang] ? session.metadata.lang : 'en';
  const t = T[lang];
  const site = siteUrl();
  const ref = (session.metadata || {}).ref || session.id.slice(-8).toUpperCase();
  const name = ((customer && customer.name) || '').split(' ')[0] || '';
  const email = (cfg.company || {}).email || '';
  const time = label((cfg.shipping || {}).deliveryTime, lang);
  const cost = label((cfg.shipping || {}).returnCostEstimate, lang);
  const p = (s) => `<p style="margin:0 0 14px">${s}</p>`;
  const h = (s) => `<h2 style="margin:26px 0 8px;font-size:16px">${s}</h2>`;
  const link = (href, text) => `<a href="${esc(href)}" style="color:#0F0F0F">${esc(text)}</a>`;

  const inner =
    `<h1 style="margin:0 0 10px;font-size:24px;line-height:1.2;letter-spacing:-0.3px">${esc(fill(t.hi, { name }).replace(/, $/, ''))}</h1>` +
    p(esc(t.intro)) +
    `<p style="margin:0 0 6px;color:#4A4A46;font-size:13.5px">${t.ref}: <strong style="color:#0F0F0F">${esc(ref)}</strong> · ${t.date}: ${esc(dateText(lang, session.created))}</p>` +
    itemsTable(session, lang, t) +
    `<p style="margin:16px 0 0;padding:12px 14px;background:#EEF7CF;border-radius:10px;font-size:14px">${esc(t.reserved)}</p>` +
    h(t.shipTo) + p(addressLines(customer, lang).map(esc).join('<br>')) + p(esc(fill(t.shipText, { time }))) +
    h(t.rights) + p(esc(fill(t.withdraw, { email, cost }))) + p(esc(t.warranty)) +
    p(link(site + '/handelsbetingelser.html', t.links) + ' · ' + link(site + '/fortrydelsesret.html', t.linksW)) +
    `<p style="margin:22px 0 0">${esc(t.questions)}<br><br>${esc(t.bye)}<br>Trekon</p>`;

  const text = [
    fill(t.hi, { name }), '', t.intro, '', `${t.ref}: ${ref}`,
    ...(session.line_items.data || []).map((l) => `${l.quantity} × ${l.description}  ${money(l.amount_total, session.currency, lang)}`),
    `${t.delivery}: ${t.included}`, `${t.total}: ${money(session.amount_total, session.currency, lang)}`, '',
    t.reserved, '', t.shipTo + ':', ...addressLines(customer, lang), fill(t.shipText, { time }), '',
    t.rights + ':', fill(t.withdraw, { email, cost }), t.warranty,
    `${t.links}: ${site}/handelsbetingelser.html`, `${t.linksW}: ${site}/fortrydelsesret.html`, '',
    t.questions, '', t.bye, 'Trekon', '', t.seller + ': ' + sellerLines().join(', ')
  ].join('\n');

  return { subject: fill(t.subject, { ref }), html: layout(inner, t.intro), text };
}

export function shopNotice(session, customer, pi, livemode) {
  const ref = (session.metadata || {}).ref || session.id.slice(-8).toUpperCase();
  const dash = `https://dashboard.stripe.com/${livemode ? '' : 'test/'}payments/${pi.id}`;
  const t = T.da;
  const deadline = new Intl.DateTimeFormat('da-DK', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Copenhagen' }).format(new Date((session.created + 7 * 864e2) * 1000));
  const inner =
    `<h1 style="margin:0 0 8px;font-size:22px">Ny ordre ${esc(ref)}${livemode ? '' : ' (TEST)'}</h1>` +
    `<p style="margin:0 0 6px">${esc((customer && customer.name) || '')} · <a href="mailto:${esc(customer && customer.email)}" style="color:#0F0F0F">${esc(customer && customer.email)}</a> · ${esc((customer && customer.phone) || '')}</p>` +
    itemsTable(session, 'da', t) +
    `<h2 style="margin:22px 0 8px;font-size:16px">Leveres til</h2><p style="margin:0 0 14px">${addressLines(customer, 'da').map(esc).join('<br>')}</p>` +
    `<p style="margin:16px 0;padding:12px 14px;background:#FFF4D6;border-radius:10px;font-size:14px"><strong>Beløbet er kun reserveret.</strong> Træk det i Stripe, når cyklen sendes, og senest ${esc(deadline)} (kortreservationer udløber efter 7 dage).</p>` +
    `<p style="margin:0"><a href="${dash}" style="display:inline-block;background:#0F0F0F;color:#FFFFFF;text-decoration:none;padding:11px 18px;border-radius:999px;font-weight:600">Åbn betalingen i Stripe</a></p>`;
  const text = `Ny ordre ${ref}\n${(customer && customer.name) || ''}, ${(customer && customer.email) || ''}, ${(customer && customer.phone) || ''}\n` +
    (session.line_items.data || []).map((l) => `${l.quantity} × ${l.description}`).join('\n') +
    `\nI alt: ${money(session.amount_total, session.currency, 'da')}\n\nLeveres til:\n${addressLines(customer, 'da').join('\n')}\n\nBeløbet er kun reserveret. Træk det i Stripe, når cyklen sendes (senest ${deadline}):\n${dash}`;
  return { subject: `Ny ordre ${ref} · ${money(session.amount_total, session.currency, 'da')}${livemode ? '' : ' (TEST)'}`, html: layout(inner, 'Ny ordre ' + ref), text };
}
