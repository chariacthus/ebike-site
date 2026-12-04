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
  siteUrl: 'https://trekonbikes.eu',

  company: {
    brand: 'Trekon',
    legalName: '[UDFYLD: Virksomhedsnavn, fx Trekon ApS]',
    address: '[UDFYLD: Gade og nummer]',
    postcode: '[UDFYLD: Postnr.]',
    city: '[UDFYLD: By]',
    country: { da: 'Danmark', en: 'Denmark' },
    cvr: '[UDFYLD: CVR-nr.]',
    email: 'info@trekonbikes.eu',          // ← change if you use another address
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
    // [UDFYLD] Your real delivery price and time. Shown in checkout and terms.
    options: [
      {
        id: 'home',
        label: { da: 'Levering til døren', en: 'Home delivery' },
        detail: { da: 'Leveres med fragtfirma inden for EU', en: 'Delivered by courier within the EU' },
        prices: { EUR: 0, DKK: 0, SEK: 0, PLN: 0, USD: 0 }
      }
    ],
    deliveryTime: { da: '[UDFYLD: fx 3–7 hverdage]', en: '[FILL IN: e.g. 3–7 working days]' },
    // Estimated cost for the customer to return an e-bike (required info, forbrugeraftaleloven § 8).
    returnCostEstimate: { da: '[UDFYLD: fx ca. 600 kr. / 80 €]', en: '[FILL IN: e.g. approx. €80]' }
  },

  // Payments run through Stripe Checkout (MobilePay, Visa/Dankort, Mastercard, Klarna, Apple Pay, Google Pay).
  // Leave enabled: false until Stripe is set up (see README). While every bike has stock 0,
  // nothing can be bought anyway — the server checks stock too.
  payments: {
    enabled: false,
    endpoint: '/.netlify/functions/create-checkout',
    methods: ['mobilepay', 'visa', 'mastercard', 'dankort', 'klarna', 'applepay', 'googlepay']
  },

  // Forms (back-in-stock, newsletter, contact). On Netlify these work automatically
  // ("Netlify Forms"). On other hosts the visitor gets an email link instead.
  forms: {
    provider: 'netlify'
  }
};
