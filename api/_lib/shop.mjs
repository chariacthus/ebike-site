/**
 * TREKON — helpers shared by the Vercel Functions in /api.
 * Files in api/_lib are not functions themselves (the underscore tells Vercel).
 *
 * Secrets come from Vercel → Project → Settings → Environment Variables and are
 * never logged or sent to the browser:
 *   STRIPE_SECRET_KEY      restricted key (rk_…) or secret key (sk_…), test or live
 *   STRIPE_WEBHOOK_SECRET  whsec_… (Stripe → Developers → Webhooks → your endpoint)
 *   RESEND_API_KEY         re_… from resend.com, for order confirmations and forms
 * Optional:
 *   RESEND_FROM            sender, default "Trekon <support@trekonbikes.eu>"
 *   SHOP_EMAIL             where orders and messages go, default company.email in config.js
 *   RESEND_AUDIENCE_ID     a Resend audience to collect newsletter sign-ups in
 *   SITE_URL               default siteUrl in config.js
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const CAT = require('../../assets/js/catalog.js');

// Pin the Stripe API version so a Dashboard upgrade can never change behaviour.
export const STRIPE_VERSION = '2026-11-18.endive';
export const LANGS = ['da', 'en', 'sv', 'de', 'pl'];

// config.js is written for the browser (window.TREKON_CONFIG = {...}); read it without a browser.
let cfgCache = null;
export function config() {
  if (cfgCache) return cfgCache;
  try {
    const src = fs.readFileSync(new URL('../../assets/js/config.js', import.meta.url), 'utf8');
    const win = {};
    new Function('window', src)(win);
    cfgCache = win.TREKON_CONFIG || {};
  } catch (e) {
    console.error('config.js could not be read', e.message);
    cfgCache = {};
  }
  return cfgCache;
}

// 'live', 'test' or null (no key). Works for sk_ and rk_ keys.
export function stripeMode() {
  const key = process.env.STRIPE_SECRET_KEY || '';
  if (/^(sk|rk)_live_/.test(key)) return 'live';
  if (/^(sk|rk)_test_/.test(key)) return 'test';
  return null;
}

// The publishable key Stripe.js needs on the checkout page. It must match the secret key's mode.
export function publishableKey() {
  const pk = process.env.STRIPE_PUBLISHABLE_KEY || '';
  const mode = stripeMode();
  return mode && new RegExp('^pk_' + mode + '_').test(pk) ? pk : null;
}

// Form-encode nested params the way the Stripe API expects (a[b][0][c]=…)
export function encode(obj, prefix, out = new URLSearchParams()) {
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (v === undefined || v === null || v === '') continue;
    const name = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') encode(v, name, out);
    else out.append(name, String(v));
  }
  return out;
}

// Call the Stripe API. Throws { status, message, code } on errors (never includes the key).
export async function stripe(method, endpoint, params) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw { status: 503, message: 'Stripe key missing' };
  let url = 'https://api.stripe.com/v1/' + endpoint;
  const init = { method, headers: { Authorization: 'Bearer ' + key, 'Stripe-Version': STRIPE_VERSION } };
  if (params) {
    const body = encode(params).toString();
    if (method === 'GET') url += (url.includes('?') ? '&' : '?') + body;
    else { init.body = body; init.headers['Content-Type'] = 'application/x-www-form-urlencoded'; }
  }
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { status: res.status, message: (data.error && data.error.message) || 'Stripe error', code: data.error && data.error.code };
  return data;
}

export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

// The public site address, without a trailing slash
export function siteUrl() {
  return (process.env.SITE_URL || config().siteUrl || '').replace(/\/$/, '');
}

// Text in config.js still marked [UDFYLD: …] counts as missing
export const filled = (v) => typeof v === 'string' && v.trim() !== '' && !/^\[UDFYLD/.test(v);
export const str = (v, max = 200) => String(v == null ? '' : v).trim().slice(0, max);
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const label = (v, lang) => (v ? (v[lang] || v.en || v.da || '') : '');
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function shopEmail() {
  const e = process.env.SHOP_EMAIL || (config().company || {}).email;
  return filled(e) ? e : null;
}

// Send an email through Resend. Returns false (and logs) when Resend isn't set up.
export async function sendEmail({ to, subject, html, text, replyTo }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.warn('Email not sent: RESEND_API_KEY is not set'); return false; }
  const res = await fetch(process.env.RESEND_API_URL || 'https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'Trekon <support@trekonbikes.eu>',
      to: Array.isArray(to) ? to : [to],
      subject, html, text,
      reply_to: replyTo || undefined
    })
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    console.error('Resend error', res.status, d.message || d.name || '');
    return false;
  }
  return true;
}

// Money as the customer sees it, e.g. "8.199,00 kr." or "1.099,00 €"
export function money(minor, currency, lang) {
  const locale = { da: 'da-DK', en: 'en-IE', sv: 'sv-SE', de: 'de-DE', pl: 'pl-PL' }[lang] || 'en-IE';
  try { return new Intl.NumberFormat(locale, { style: 'currency', currency: currency.toUpperCase() }).format(minor / 100); }
  catch (e) { return (minor / 100).toFixed(2) + ' ' + currency.toUpperCase(); }
}
