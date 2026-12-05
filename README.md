# Trekon — trekonbikes.eu

Web shop for Trekon, a Danish e-bike shop selling ten EU models from ENGWE, Fiido and Himiway.

Plain HTML, CSS and JavaScript, with no build step and no framework. It is hosted on **Vercel**. Three small server functions in `api/` handle payment (Stripe), order emails and the forms (Resend).

---

## Look at it on your own computer

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080. The pages work, but checkout and the forms need the functions in `api/`. To run those too, use `vercel dev` (needs the Vercel CLI and the environment variables below).

---

## Before launch: fill these in

Everything you need to change lives in **`assets/js/config.js`**.

| What | Where in `config.js` | Why |
| --- | --- | --- |
| Legal name, address, postcode, city, CVR number | `company.legalName`, `address`, `postcode`, `city`, `cvr` | Required by Danish law (e-handelsloven § 7) before you sell anything, and the withdrawal form must show your address. They are empty for now and simply left out of the site. As soon as you fill them in they appear in the footer, contact page, legal pages and order emails by themselves. No phone number is needed. |
| Contact email | `company.email` | `support@trekonbikes.eu`. Order emails are sent from it and replies come back to it, so make sure the inbox exists. |
| Delivery time | `shipping.deliveryTime` | Shown on the product pages, in the checkout and in the terms of sale. |
| Estimated cost to return a bike | `shipping.returnCostEstimate` | Required information, because an e-bike can't be returned by normal post. Shown on the withdrawal page. |

Delivery is included in every price, so checkout shows it as "Inkluderet".

Text fields take one value per language: `{ da: '…', en: '…', sv: '…', de: '…', pl: '…' }`. If a language is missing, visitors see the English text.

---

## Stock, prices and the Christmas sale

All bikes are in **`assets/js/catalog.js`**. The website and the payment function both read this one file, so they always agree, and nobody can change a price by editing the page.

- **Stock:** `stock: 10` per model. At `0` a model shows as sold out and can't be bought. Stock is per model, not per colour.
- **Prices:** `prices` is the normal price per currency (EUR, DKK, SEK, PLN, USD). `campaignPrices` is the Christmas price. Every price is set by hand; no live exchange rates are used.
- **Christmas sale:** `campaign` at the bottom of the file. It ends on **24 December 2026 at 23:59** (Danish time). After that the site switches to the normal prices by itself, the banners disappear, and Stripe charges the normal price. To run a new sale, change `campaign.id`, `campaign.name` and `campaign.ends`.
- During the sale a slim black bar above the menu says *"Juletilbud på alle elcykler"*. Every price shows the Christmas price, the normal price struck through right next to it followed by the words *"efter jul"*, and a black **"Spar … kr."** tag. That struck-through price is the real price the bike goes back to on 25 December, and the words "efter jul" label it as such. Don't replace it with a made-up "before" price that the bike was never sold at; Danish price-marking rules (and the EU Omnibus rules) don't allow it.

---

## Languages and currency

Picked automatically from the visitor's region (time zone). The visitor can always change them in the header.

| Region | Language | Currency |
| --- | --- | --- |
| Denmark | Danish | DKK |
| Sweden | Swedish | SEK |
| Germany, Austria | German | EUR |
| Poland | Polish | PLN |
| Other EU countries | English | EUR |
| Outside the EU | English | USD (shown for reference; checkout only accepts EU delivery addresses) |

- Danish and English are in `assets/js/i18n.js`, `assets/js/i18n-pages.js` and `catalog.js`.
- Swedish, German and Polish are in `assets/js/lang/sv.js`, `de.js` and `pl.js`: a list of *English text → translation*. Anything missing falls back to English.
- Order emails are written in all five languages (`api/_lib/emails.mjs`).
- The legal pages are in Danish and English. Swedish, German and Polish visitors see the English version with a note that the Danish version applies.

---

## Hosting (Vercel)

The site deploys automatically on every push to the production branch. Settings that matter are in **`vercel.json`**: security headers (including the Content-Security-Policy that allows Cookiebot), redirects and cache rules.

`trekonbikes.eu` redirects to `https://www.trekonbikes.eu`.

### Environment variables

Add these in **Vercel → your project → Settings → Environment Variables** (Production). Never put keys in the code or in a chat. After adding or changing one, redeploy (Deployments → ⋯ → Redeploy) so the functions pick it up.

| Name | Needed for | Value |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | Checkout | Stripe → Developers → API keys. `sk_test_…` while testing, `sk_live_…` to sell. |
| `STRIPE_PUBLISHABLE_KEY` | Checkout | Same page, the **publishable** key: `pk_test_…` / `pk_live_…`. It must be from the same mode as the secret key. |
| `STRIPE_WEBHOOK_SECRET` | Order emails | `whsec_…` from the webhook endpoint (see below). Test and live endpoints have different secrets. |
| `RESEND_API_KEY` | Order emails and forms | Resend → API Keys, with "Sending access". |
| `RESEND_AUDIENCE_ID` | Optional | A Resend audience to collect newsletter sign-ups in. |
| `SHOP_EMAIL` | Optional | Where order notices and form messages go. Default: `company.email`. |
| `RESEND_FROM` | Optional | Sender. Default: `Trekon <support@trekonbikes.eu>`. |

---

## Payments (Stripe)

How it works:

- The customer never leaves the site. Step 1 of the checkout collects contact and delivery details (EU addresses only) and the terms. Step 2 shows **Apple Pay / Google Pay** buttons (when the customer's device has them) and a **card form** (card number, expiry, CVC) right on the page. These are Stripe Elements; card numbers go straight from the browser to Stripe and never touch our server. If the customer's bank wants it, 3-D Secure (MitID or the bank's app) pops up by itself.
- Which methods are offered comes from `config.js` → `payments.methods`. The ones in `payments.soon` (MobilePay and Klarna for now) are shown greyed out as "coming soon" and are not offered. To switch one on: turn it on in Stripe, then remove it from `payments.soon`. Anything else switched on in Stripe (Amazon Pay, Link …) is never shown.
- `api/checkout.mjs` reads prices and stock from `catalog.js`. Prices include VAT, and **Stripe Tax** works out the VAT for the delivery country, so the customer pays exactly the price on the site in every EU country.
- The money is **only reserved** at checkout. Capture it in the Stripe Dashboard (Payments → the payment → Capture) **when the bike ships**. Danish rules say the customer may not be charged before the item is sent. Card reservations expire after **7 days**, so capture within that window.
- After payment, `api/stripe-webhook.mjs` emails the customer an order confirmation (in their language, with the key terms and a link to the terms of sale) and emails you an order notice with the capture deadline.

**Checkout stays closed until a live key is set.** With a test key, the normal checkout says that online payment opens soon and offers an email link. Only the private link `https://www.trekonbikes.eu/checkout.html?test=1` takes test payments (card `4242 4242 4242 4242`, any future date, any CVC).

### Set up

1. **Webhook:** Stripe → Developers → Webhooks → Add endpoint.
   - URL: `https://www.trekonbikes.eu/api/stripe-webhook`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`
   - Copy the **Signing secret** (`whsec_…`) into `STRIPE_WEBHOOK_SECRET` in Vercel.
2. **Payment methods:** Settings → Payment methods. Turn on Cards, Apple Pay and Google Pay.
   Then Settings → Payment methods → **Payment method domains** → add `trekonbikes.eu` and `www.trekonbikes.eu`. Apple Pay and Google Pay only show on registered domains (no file to upload, Stripe handles Apple's check).
3. **Tax:** Settings → Tax. Set the origin address (your business address), and add the registrations **Denmark** and **EU OSS (Union scheme)**. Without registrations Stripe charges no VAT.
4. **Branding** (optional): Settings → Branding. Upload the logo, use `#0F0F0F` and `#C8F03C`.
5. **Customer emails:** Settings → Customer emails → turn on receipts for successful payments.

### Going live

1. Finish Stripe's account verification (as an individual / sole trader the CVR can be left out; you need your name, address, date of birth, ID and the bank account the money goes to).
2. Switch the Dashboard to **live mode** and repeat steps 1–5 there. Live mode has its own webhook, signing secret and tax registrations.
3. In Vercel, replace `STRIPE_SECRET_KEY` with `sk_live_…`, `STRIPE_PUBLISHABLE_KEY` with `pk_live_…` and `STRIPE_WEBHOOK_SECRET` with the live signing secret, then redeploy.
4. Checkout opens for everyone by itself. To close it again, set `payments.enabled: false` in `config.js`.

---

## Emails (Resend)

1. Create an account at resend.com and add the domain **trekonbikes.eu** (Domains → Add domain). Add the DNS records it shows at your domain provider and wait until it says *Verified*. Without this, emails can't be sent from `support@trekonbikes.eu`.
2. Create an API key and save it as `RESEND_API_KEY` in Vercel, then redeploy.
3. Test: send a message through the contact form on the site. It should arrive at `support@trekonbikes.eu` with the customer as reply-to.

Until Resend is set up, the contact and newsletter forms offer the visitor an email link instead, so nothing is lost.

---

## Reviews

The 66 reviews from the previous shop are in **`assets/js/reviews.js`**: the original English text, the Danish translation, the star rating and the model. Every review is shown, including the low ones. The site explains how reviews are collected (required by the EU Omnibus rules). Only add reviews from real, verified buyers. The five newest bikes (Engine X, EP-2 3.0 Boost, M1, Fiido M1 Pro, Himiway D7) have no reviews yet; their pages simply leave the reviews section out, and the comparison table says "Ingen anmeldelser endnu", until real ones are added.

---

## Legal pages

- `handelsbetingelser.html`: terms of sale (prices, payment, delivery, 2-year legal guarantee, complaints and Nævnenes Hus)
- `fortrydelsesret.html`: 14-day right of withdrawal, return cost and the standard withdrawal form
- `privatlivspolitik.html`: privacy policy (GDPR), the suppliers we use (Vercel, Stripe, Resend, Cookiebot) and the cookie declaration

They are written for a Danish company selling to consumers in the EU and fill in your company details from `config.js`. Cookie consent is handled by **Cookiebot**; its banner and declaration are already on every page. If you add analytics or marketing tools, add them through Cookiebot so they only run after consent. Have a lawyer or your trade association look over the texts before launch.

---

## Images

Product photos come from the manufacturers' official websites (ENGWE, Fiido, Himiway). Check that your dealer agreement or the brands allow you to use them. Most brands provide a media kit for retailers. They are stored as WebP in two sizes in `assets/img/bikes/<model>/`. The `cut-<photo>-<width>.webp` files are photos with the background removed (transparent): every studio photo (kind `s` in `catalog.js`): the first card photo is used in the hero, the menus and the cards, the second card photo is the other angle that rises in when you point at a card, and on a bike's page all studio photos of the chosen colour are shown this way. `cuts` in `catalog.js` lists them per bike as `{ photo: [width, height] }`. To make one for a new bike, cut it out with a background-removal tool (we used rembg with the BiRefNet model), check that no floor shadow is left under the wheels, and export 480 px, 960 px and full width (at most 1600 px).

---

## Files

```
index.html               Front page
elcykler.html            All bikes
<model>.html             One page per bike (engwe-m20, engwe-engine-pro-2, engwe-ep-2-boost, engwe-engine-x,
                         engwe-ep-2-3-boost, engwe-m1, fiido-x, fiido-m1-pro, himiway-d5-2, himiway-d7)
anmeldelser.html         Reviews
om-trekon.html           About
kundeservice.html        Customer service, contact form and FAQ
checkout.html            Checkout and thank-you page
handelsbetingelser.html, fortrydelsesret.html, privatlivspolitik.html   Legal
404.html                 Page not found

assets/js/config.js      ← your settings
assets/js/catalog.js     ← bikes, prices, stock, Christmas sale
assets/js/reviews.js     ← reviews
assets/js/i18n*.js       Danish/English text
assets/js/lang/*.js      Swedish/German/Polish text (English text → translation; loaded only for those languages)
assets/js/app.js         Shared layout, cart, currency/language
assets/js/motion.js      Smooth scrolling; prices switch by themselves when the sale ends
assets/js/pages.js       Page layouts (home hero slideshow, shop, product page with the bike display, about …)
assets/js/checkout.js    Checkout
assets/css/styles.css    Design

api/checkout.mjs         Creates the payment for the card form (POST), payment status and order summary (GET)
api/stripe-webhook.mjs   Confirms orders and sends the order emails
api/form.mjs             Newsletter and contact form
api/_lib/                Shared code and the email templates
vercel.json              Headers, redirects, caching
```
