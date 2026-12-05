/*!
 * TREKON — shop settings
 * ------------------------------------------------------------------
 * ✏️  Everything marked  [UDFYLD]  must be filled in before launch.
 *     Danish law (e-handelsloven § 7) requires company name, address,
 *     CVR number, email and phone on the website.
 *
 * Text in [square brackets] is shown on the site as-is until replaced,
 * so you will see right away if something is missing.
 */
window.TREKON_CONFIG = {
  domain: 'trekonbikes.eu',
  siteUrl: 'https://www.trekonbikes.eu',   // the address Vercel serves (trekonbikes.eu redirects here)

  company: {
    brand: 'Trekon',
    legalName: '[UDFYLD: Virksomhedsnavn, fx Trekon ApS]',
    address: '[UDFYLD: Gade og nummer]',
    postcode: '[UDFYLD: Postnr.]',
    city: '[UDFYLD: By]',
    country: { da: 'Danmark', en: 'Denmark' },
    cvr: '[UDFYLD: CVR-nr.]',
    email: 'support@trekonbikes.eu',          // ← change if you use another address
    phone: '[UDFYLD: Telefonnummer]',
    hours: { da: 'Hverdage 9–16', en: 'Weekdays 9–16 (CET)' }
  },

  // Real numbers from the previous shop. Only change these to other real numbers.
  stats: {
    bikesSold: 2200,          // shown as "2.000+"
    bikesSoldLabel: '2.000+'
  },

  // Shipping — EU only (see catalog.js → euCountries).
  shipping: {
    // Delivery is included in the bike prices, so the price here is 0 and the
    // site shows "Included". Shown in checkout and in the terms of sale.
    options: [
      {
        id: 'home',
        label: { da: 'Levering til døren', en: 'Home delivery', sv: 'Hemleverans', de: 'Lieferung bis zur Haustür', pl: 'Dostawa pod drzwi' },
        detail: { da: 'Med fragtfirma til alle 27 EU-lande', en: 'By courier to all 27 EU countries', sv: 'Med bud till alla 27 EU-länder', de: 'Per Spedition in alle 27 EU-Länder', pl: 'Kurierem do wszystkich 27 krajów UE' },
        prices: { EUR: 0, DKK: 0, SEK: 0, PLN: 0, USD: 0 }
      }
    ],
    deliveryTime: { da: '3–7 hverdage', en: '3–7 working days', sv: '3–7 arbetsdagar', de: '3–7 Werktage', pl: '3–7 dni roboczych' },
    // Estimated cost for the customer to return an e-bike (required info, forbrugeraftaleloven § 8).
    returnCostEstimate: { da: 'ca. 600 kr. (80 €)', en: 'approx. €80', sv: 'ca 80 € (ca 900 kr)', de: 'ca. 80 €', pl: 'ok. 80 € (ok. 360 zł)' }
  },

  // Payments run through Stripe Checkout (cards, MobilePay, Klarna, Apple Pay, Google Pay),
  // with Stripe Tax for EU VAT. Set up in Stripe + Vercel as described in the README.
  // Checkout opens by itself once a LIVE Stripe key is saved in Vercel. With a TEST key
  // only the private test link works: checkout.html?test=1. Set enabled: false to close it.
  payments: {
    enabled: true,
    endpoint: '/api/checkout',
    methods: ['mobilepay', 'visa', 'mastercard', 'dankort', 'klarna', 'applepay', 'googlepay']
  },

  // Newsletter and contact forms are emailed to you by api/form.mjs (through Resend).
  // If that isn't set up yet, the visitor is offered an email link instead.
  forms: {
    endpoint: '/api/form'
  }
};
