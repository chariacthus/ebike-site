# Trekon — trekonbikes.eu

Web shop for Trekon, a Danish e-bike shop selling selected EU models from ENGWE, Fiido and Himiway.

Plain HTML, CSS and JavaScript. No build step and no frameworks, so it is fast and easy to host. It is made for **Netlify** (forms and the payment function work there out of the box), but the pages run on any static host.

---

## Look at it on your own computer

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080. (Forms and payment only work once the site is on Netlify.)

To see the checkout page with a sample bike in it, open `checkout.html?preview=1`. It can never be paid for.

---

## Before launch — fill these in

Everything you need to change lives in **`assets/js/config.js`**. Values written as `[UDFYLD: …]` show up on the site as small dashed boxes until you replace them, so nothing missing can slip through.

| What | Where in `config.js` | Why |
| --- | --- | --- |
| Company name, address, postcode, city, CVR number, phone | `company` | Required by Danish law (e-handelsloven § 7). Shown in the footer, contact page and legal pages. |
| Contact email | `company.email` | Currently `support@trekonbikes.eu`. Make sure that inbox exists. |
| Delivery price per currency | `shipping.options[0].prices` | Shown in checkout and sent to Stripe. `0` shows as "Free". |
| Delivery time | `shipping.deliveryTime` | Shown in checkout and the terms of sale. |
| Estimated cost to return a bike | `shipping.returnCostEstimate` | Required information, because an e-bike can't be returned by normal post. Shown on the withdrawal page. |

Text fields take one value per language: `{ da: '…', en: '…' }`. You can add `sv`, `de` and `pl` too, for example `{ da: '3–7 hverdage', en: '3–7 working days', sv: '3–7 vardagar', de: '3–7 Werktage', pl: '3–7 dni roboczych' }`. Without them, Swedish, German and Polish visitors see the English text.

---

## Stock and prices

All bikes are in **`assets/js/catalog.js`**.

- **Stock:** every model has `stock: 0`, so it shows as sold out, can't be added to the cart, and the payment server refuses it. Set `stock: 5` (for example) to sell it. Stock is per model, not per colour.
- **Prices:** `prices: { EUR, DKK, SEK, PLN, USD }`. Every price is set by hand, so no live exchange rates are used. The ENGWE M20 dual battery has its own prices under `options → battery → dual`.
- Specs, highlights and descriptions sit next to each model in Danish and English.

When you change stock or prices, the website and the payment server both use the same file, so they always agree.

---

## Languages and currency

Picked automatically from the visitor's region (time zone), and the visitor can always change them in the header:

| Region | Language | Currency |
| --- | --- | --- |
| Denmark | Danish | DKK |
| Sweden | Swedish | SEK |
| Germany, Austria | German | EUR |
| Poland | Polish | PLN |
| Other EU countries | English | EUR |
| Outside the EU | English | USD (shown for reference; a notice says we only ship within the EU) |

- Danish and English are in `assets/js/i18n.js`, `assets/js/i18n-pages.js` and `catalog.js`.
- Swedish, German and Polish are in `assets/js/lang/sv.js`, `de.js` and `pl.js`. Each one is a list of *English text → translation*. If you change an English text, add the new translation there too; anything missing falls back to English.
- The legal pages are in Danish and English. Swedish, German and Polish visitors see the English version with a note that the Danish version applies.

---

## Reviews

The 66 reviews from your previous shop are in **`assets/js/reviews.js`**: the original English text, the Danish translation, the star rating and the model. Every review is shown, including the low ones. The site explains how reviews are collected (required by the EU Omnibus rules). Only add reviews from real, verified buyers.

---

## Putting the site online (Netlify)

1. Create a site on [netlify.com](https://www.netlify.com) from this GitHub repository. No build command is needed; `netlify.toml` sets everything.
2. **Domain:** Site configuration → Domain management → add `trekonbikes.eu` and follow the DNS steps. HTTPS is set up automatically.
3. **Forms** (back-in-stock, newsletter, contact): they appear under *Forms* after the first deploy. Turn on email notifications under Forms → Form notifications so you get each sign-up and message by email. On hosts without Netlify Forms, visitors are offered an email link instead.

---

## Payments (Stripe)

Payments are **switched off** (`payments.enabled: false` in `config.js`) and all bikes are sold out, so nothing can be bought yet. To switch on:

1. Create a Stripe account for the company and finish the verification.
2. Under **Settings → Payment methods**, turn on Cards, MobilePay, Klarna, Apple Pay and Google Pay.
3. In Netlify → Site configuration → Environment variables, add `STRIPE_SECRET_KEY` (start with the `sk_test_…` key to test).
4. Set `payments.enabled: true` in `config.js` and give at least one bike `stock` above 0.
5. Test a full order with Stripe's test cards, then switch to the live key.

How it works:
- The checkout page collects contact and delivery details, then sends the customer to Stripe's secure payment page.
- `netlify/functions/create-checkout.js` looks up prices and stock in `catalog.js` itself. A visitor can't change a price or buy a sold-out bike by editing the page.
- The money is **only reserved** at checkout (manual capture). Capture it in the Stripe Dashboard when the bike ships. Danish rules say the customer may not be charged before the item is sent. Card reservations expire after 7 days, so capture within that window.
- Turn on email receipts in Stripe (Settings → Customer emails). Send your own order confirmation with the terms of sale attached or linked, because the customer must receive the terms in a form they can keep.

---

## Legal pages

- `handelsbetingelser.html`: terms of sale (prices, payment, delivery, 2-year legal guarantee, complaints and Nævnenes Hus)
- `fortrydelsesret.html`: 14-day right of withdrawal, return cost and the standard withdrawal form
- `privatlivspolitik.html`: privacy policy (GDPR) and cookies

They are written for a Danish company selling to consumers in the EU and fill in your company details from `config.js`. The site uses no tracking cookies, only the browser storage the shop needs (cart, language, currency), so no cookie banner is required. If you add analytics or marketing tools later, you will need a consent banner and an updated privacy policy. Have a lawyer or your trade association look over the texts before launch.

---

## Images

Product photos come from the manufacturers' official websites (ENGWE, Fiido, Himiway). Check that your dealer agreement or the brands allow you to use them. Most brands provide a media kit for retailers. They are stored as WebP in two sizes in `assets/img/bikes/<model>/`.

---

## Files

```
index.html               Front page
elcykler.html            All bikes
cykel.html?m=<model>     Product page (engwe-m20, engwe-engine-pro-2, engwe-ep-2-boost, fiido-x, himiway-d5-2)
anmeldelser.html         Reviews
om-trekon.html           About
kundeservice.html        Customer service, contact form and FAQ
checkout.html            Checkout
handelsbetingelser.html, fortrydelsesret.html, privatlivspolitik.html   Legal
404.html                 Page not found

assets/js/config.js      ← your settings
assets/js/catalog.js     ← bikes, prices, stock
assets/js/reviews.js     ← reviews
assets/js/i18n*.js       Danish/English text
assets/js/lang/*.js      Swedish/German/Polish text
assets/js/app.js         Shared layout, cart, currency/language
assets/js/pages.js       Page layouts
assets/js/checkout.js    Checkout
assets/css/styles.css    Design
netlify/functions/       Payment server
```
