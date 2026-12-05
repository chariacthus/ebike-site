/*!
 * TREKON — product catalogue
 * ------------------------------------------------------------------
 * One file for every bike in the shop. The browser reads it, and the
 * checkout function (api/checkout.mjs) reads the
 * same file, so prices and stock can never be changed from the browser.
 *
 * HOW TO EDIT
 *  • stock:          number of bikes you have. 0 = sold out (cannot be bought).
 *  • prices:         the normal price, per currency.
 *  • campaignPrices: the sale price (julesalg). Used automatically until the
 *                    campaign ends (see "campaign" at the bottom), then the
 *                    normal price takes over by itself. Remove a product's
 *                    campaignPrices to take it out of the campaign.
 *  • data:           plain numbers used for the comparison charts.
 *  • images:         files live in assets/img/bikes/<slug>/NN-1600.webp and
 *                    NN-560.webp. "kind" is s = studio, l = lifestyle,
 *                    d = detail, i = information. On the bike's page the
 *                    studio photos of the chosen colour are shown cut out
 *                    (see "cuts" below), angle by angle on a grey tile; the
 *                    other kinds are shown as photos under it.
 *
 * Specs and sale prices are taken from the brands' official EU stores
 * (engwe.com, eu.fiido.com, himiwaybike.de), December 2026. The normal price
 * is that price + €100 per bike (Trekon's import cost).
 * Regional prices: EUR price × rate (DKK 7.475, SEK 11.23, PLN 4.45,
 * USD 1.078), rounded to the nearest 100 (USD: 50) minus 1.
 */
(function (root, factory) {
  var data = factory();
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.TREKON_CATALOG = data;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Build an image list from "NN:kind:color" strings
  function imgs(list) {
    return list.map(function (s) {
      var p = s.split(':');
      return { src: p[0], kind: p[1] || 's', color: p[2] || null };
    });
  }

  var products = [
    /* ───────────────────────────── ENGWE M20 ───────────────────────────── */
    {
      slug: 'engwe-m20',
      brand: 'ENGWE',
      name: 'ENGWE M20',
      model: 'M20',
      category: 'moped',
      stock: 10,
      stage: '4 / 5',
      cardScale: 1.12,
      menuScale: 1.43,
      cardImages: ['01', '03'],
      prices: { EUR: 1199, DKK: 8999, SEK: 13499, PLN: 5299, USD: 1299 },
      campaignPrices: { EUR: 1099, DKK: 8199, SEK: 12299, PLN: 4899, USD: 1199 },
      tagline: {
        da: 'Moped-look, fuld affjedring og op til 150 km med dobbelt batteri.',
        en: 'Moped looks, full suspension and up to 150 km with the dual battery.'
      },
      cardSpecs: { da: '250W · 55 Nm · op til 150 km', en: '250W · 55 Nm · up to 150 km' },
      keySpecs: [
        { v: '55 Nm', l: { da: 'Moment', en: 'Torque' } },
        { v: '150 km', l: { da: 'Maks. rækkevidde*', en: 'Max. range*' } },
        { v: '20 × 4,0"', l: { da: 'Fatbike-dæk', en: 'Fat tyres' } },
        { v: '34,8 kg', l: { da: 'Vægt', en: 'Weight' } }
      ],
      keyNote: {
        da: '*Med dobbelt batteri (2 × 13Ah) i PAS 1. Enkelt batteri: op til 75 km.',
        en: '*With dual battery (2 × 13Ah) in PAS 1. Single battery: up to 75 km.'
      },
      options: [
        {
          id: 'color', label: { da: 'Farve', en: 'Colour' },
          values: [
            { id: 'green', label: { da: 'Grøn', en: 'Green' }, swatch: '#2E4436' },
            { id: 'black', label: { da: 'Sort', en: 'Black' }, swatch: '#1B1B1B' },
            { id: 'white', label: { da: 'Hvid', en: 'White' }, swatch: '#E9E8E3' }
          ]
        },
        {
          id: 'battery', label: { da: 'Batteri', en: 'Battery' },
          values: [
            { id: 'single', label: { da: 'Enkelt · 48V 13Ah', en: 'Single · 48V 13Ah' }, note: { da: 'Op til 75 km', en: 'Up to 75 km' } },
            { id: 'dual', label: { da: 'Dobbelt · 2 × 48V 13Ah', en: 'Dual · 2 × 48V 13Ah' }, note: { da: 'Op til 150 km', en: 'Up to 150 km' },
              prices: { EUR: 1399, DKK: 10499, SEK: 15699, PLN: 6199, USD: 1499 },
              campaignPrices: { EUR: 1299, DKK: 9699, SEK: 14599, PLN: 5799, USD: 1399 } }
          ]
        }
      ],
      images: imgs(['01:s:green', '02:l', '03:s:green', '04:s:green', '05:s:green', '06:s:green', '07:d', '08:d', '09:d', '10:d',
        '11:s:green', '12:s:green', '13:s:green', '14:s:black', '15:s:black', '16:s:black', '17:s:black', '18:s:black',
        '19:s:white', '20:s:white', '21:s:white', '22:s:white', '23:s:white', '24:i']),
      highlights: [
        { k: '250W · 55 Nm', t: { da: 'Kraftig og EU-lovlig', en: 'Strong and EU-legal' },
          d: { da: 'Børsteløs 250W-motor med 55 Nm. Hjælper op til 25 km/t, som loven foreskriver.', en: 'Brushless 250W motor with 55 Nm. Assists up to 25 km/h, as EU rules require.' } },
        { k: '150 km', t: { da: 'Vælg din rækkevidde', en: 'Choose your range' },
          d: { da: 'Ét batteri giver op til 75 km. Med to batterier når du op til 150 km i PAS 1.', en: 'One battery gives up to 75 km. With two you reach up to 150 km in PAS 1.' } },
        { k: { da: 'For + bag', en: 'Front + rear' }, t: { da: 'Fuld affjedring', en: 'Full suspension' },
          d: { da: 'Affjedring både for og bag tager brosten, kantsten og grusveje.', en: 'Suspension front and rear soaks up cobbles, kerbs and gravel.' } },
        { k: '20 × 4,0"', t: { da: 'Fatbike-dæk', en: 'Fat tyres' },
          d: { da: 'Brede dæk med masser af greb på asfalt, grus, sne og sand.', en: 'Wide tyres with plenty of grip on tarmac, gravel, snow and sand.' } },
        { k: 'Shimano 7', t: { da: '7 gear', en: '7 gears' },
          d: { da: 'Shimano-gear, så du kan træde let på bakker og hurtigt på flade strækninger.', en: 'Shimano gearing for easy climbing and a quick cadence on the flat.' } },
        { k: { da: 'Skivebremser', en: 'Disc brakes' }, t: { da: 'Bremser for og bag', en: 'Brakes front and rear' },
          d: { da: 'Mekaniske skivebremser for og bag giver kontrolleret, sikker opbremsning.', en: 'Mechanical disc brakes front and rear for controlled, confident stops.' } }
      ],
      description: {
        da: [
          'ENGWE M20 ligner en klassisk moped, men er en elcykel. Den lange sadel, de dobbelte forlygter og det strakte stel giver den et udtryk, som ingen af de andre cykler i vores udvalg har.',
          'Under designet sidder en 250W-motor med 55 Nm, fuld affjedring og 20 × 4,0" fatbike-dæk. Den kører roligt på brosten, grusveje og strand. Vælg ét 48V 13Ah-batteri med op til 75 km rækkevidde, eller to batterier med op til 150 km.'
        ],
        en: [
          'The ENGWE M20 looks like a classic moped, but it is an e-bike. The long saddle, twin headlights and stretched frame give it a look no other bike in our range has.',
          'Underneath is a 250W motor with 55 Nm, full suspension and 20 × 4.0" fat tyres. It rides calmly over cobbles, gravel roads and sand. Choose one 48V 13Ah battery with up to 75 km of range, or two batteries for up to 150 km.'
        ]
      },
      specs: [
        { g: { da: 'Motor og batteri', en: 'Motor and battery' }, rows: [
          [{ da: 'Motor', en: 'Motor' }, { da: '250W børsteløs', en: '250W brushless' }],
          [{ da: 'Moment', en: 'Torque' }, '55 Nm'],
          [{ da: 'Topfart (assistance)', en: 'Top assisted speed' }, { da: '25 km/t', en: '25 km/h' }],
          [{ da: 'Batteri', en: 'Battery' }, { da: '48V 13Ah lithium-ion (dobbelt: 2 × 13Ah)', en: '48V 13Ah lithium-ion (dual: 2 × 13Ah)' }],
          [{ da: 'Rækkevidde', en: 'Range' }, { da: 'Op til 75 km / 150 km med dobbelt batteri (PAS 1)', en: 'Up to 75 km / 150 km with dual battery (PAS 1)' }],
          [{ da: 'Opladningstid', en: 'Charging time' }, { da: 'Ca. 5 timer', en: 'Approx. 5 hours' }],
          [{ da: 'Display', en: 'Display' }, 'LCD']
        ] },
        { g: { da: 'Stel og komponenter', en: 'Frame and components' }, rows: [
          [{ da: 'Stel', en: 'Frame' }, { da: '6061 aluminium', en: '6061 aluminium' }],
          [{ da: 'Affjedring', en: 'Suspension' }, { da: 'Fuld affjedring (for og bag)', en: 'Full suspension (front and rear)' }],
          [{ da: 'Dæk', en: 'Tyres' }, { da: '20 × 4,0" fatbike', en: '20 × 4.0" fat tyres' }],
          [{ da: 'Gear', en: 'Gears' }, { da: 'Shimano 7 gear', en: 'Shimano 7-speed' }],
          [{ da: 'Bremser', en: 'Brakes' }, { da: 'Mekaniske skivebremser for og bag', en: 'Mechanical disc brakes front and rear' }],
          [{ da: 'Maks. stigning', en: 'Max. gradient' }, '10°']
        ] },
        { g: { da: 'Mål og vægt', en: 'Size and weight' }, rows: [
          [{ da: 'Vægt', en: 'Weight' }, { da: '34,8 kg', en: '34.8 kg' }],
          [{ da: 'Bruttovægt (emballeret)', en: 'Gross weight (boxed)' }, { da: '42,7 kg (enkelt) / 45,9 kg (dobbelt)', en: '42.7 kg (single) / 45.9 kg (dual)' }],
          [{ da: 'Farver', en: 'Colours' }, { da: 'Grøn, sort, hvid', en: 'Green, black, white' }]
        ] }
      ],
      inBox: null,
      data: { motorW: 250, torque: 55, batteryWh: 624, batteryWhMax: 1248, rangeKm: 75, rangeKmMax: 150, weightKg: 34.8, maxLoadKg: null, wheelIn: 20, tyreIn: 4.0, gears: 7, chargeH: 5, riderCm: null, fold: false, suspension: 'full', brakes: 'mech' },
      compare: {
        motor: '250W · 55 Nm', battery: { da: '624 / 1248 Wh', en: '624 / 1248 Wh' }, range: { da: '75 / 150 km', en: '75 / 150 km' },
        weight: '34,8 kg', tyres: '20 × 4,0"', suspension: { da: 'Fuld', en: 'Full' }, fold: false,
        brakes: { da: 'Mek. skive', en: 'Mech. disc' }, gears: 'Shimano 7', sensor: { da: '—', en: '—' }
      },
      source: 'https://engwe.com/da/products/engwe-m20-da'
    },

    /* ────────────────────────── ENGWE Engine Pro 2.0 ────────────────────────── */
    {
      slug: 'engwe-engine-pro-2',
      brand: 'ENGWE',
      name: 'ENGWE Engine Pro 2.0',
      model: 'Engine Pro 2.0',
      category: 'folding',
      stock: 10,
      stage: '4 / 5',
      cardScale: 1.12,
      menuScale: 1.5,
      cardImages: ['01', '04'],
      prices: { EUR: 1499, DKK: 11199, SEK: 16799, PLN: 6699, USD: 1599 },
      campaignPrices: { EUR: 1399, DKK: 10499, SEK: 15699, PLN: 6199, USD: 1499 },
      tagline: {
        da: 'Foldbar, fuldaffjedret fatbike med 75 Nm, momentsensor og hydrauliske bremser.',
        en: 'Folding, full-suspension fat bike with 75 Nm, a torque sensor and hydraulic brakes.'
      },
      cardSpecs: { da: '75 Nm · momentsensor · op til 110 km', en: '75 Nm · torque sensor · up to 110 km' },
      keySpecs: [
        { v: '75 Nm', l: { da: 'Moment', en: 'Torque' } },
        { v: '110 km', l: { da: 'Maks. rækkevidde*', en: 'Max. range*' } },
        { v: '768 Wh', l: { da: 'Batteri', en: 'Battery' } },
        { v: '31,6 kg', l: { da: 'Vægt', en: 'Weight' } }
      ],
      keyNote: { da: '*I PAS 1. Rækkevidden afhænger af vægt, terræn, vind og temperatur.', en: '*In PAS 1. Range depends on weight, terrain, wind and temperature.' },
      options: [
        {
          id: 'color', label: { da: 'Farve', en: 'Colour' },
          values: [
            { id: 'green', label: { da: 'Bjerggrøn', en: 'Mountain Green' }, swatch: '#46574A' },
            { id: 'black', label: { da: 'Space Black', en: 'Space Black' }, swatch: '#232425' },
            { id: 'blue', label: { da: 'Midnatsblå', en: 'Midnight Blue' }, swatch: '#2C3447' }
          ]
        }
      ],
      images: imgs(['01:s:green', '02:l', '03:l', '04:s:green', '05:s:black', '06:s:black', '07:s:blue', '08:s:blue', '09:i']),
      highlights: [
        { k: '75 Nm', t: { da: 'Masser af trækkraft', en: 'Serious pulling power' },
          d: { da: 'Integreret navmotor i magnesiumlegering med 75 Nm. Den er bygget til bakker og grusveje.', en: 'Integrated magnesium-alloy hub motor with 75 Nm, made for hills and gravel.' } },
        { k: { da: 'Momentsensor', en: 'Torque sensor' }, t: { da: 'Naturlig assistance', en: 'Natural assistance' },
          d: { da: 'Motoren følger, hvor hårdt du træder. Det føles som en almindelig cykel, bare lettere.', en: 'The motor follows how hard you pedal. It feels like a normal bike, only easier.' } },
        { k: '768 Wh', t: { da: 'Op til 110 km', en: 'Up to 110 km' },
          d: { da: '48V 16Ah-batteri med op til 110 km rækkevidde i PAS 1 og ca. 5,5 timers opladning.', en: '48V 16Ah battery with up to 110 km of range in PAS 1 and about 5.5 hours to charge.' } },
        { k: { da: 'Hydraulisk', en: 'Hydraulic' }, t: { da: 'Skivebremser', en: 'Disc brakes' },
          d: { da: 'Hydrauliske skivebremser (160 mm) bremser kraftigt med et let tryk.', en: 'Hydraulic disc brakes (160 mm) stop hard with a light pull.' } },
        { k: 'Shimano Altus', t: { da: '8 gear', en: '8 gears' },
          d: { da: 'Shimano Altus med 8 gear giver dig det rigtige gear til både by og terræn.', en: 'Shimano Altus 8-speed gives you the right gear in town and off-road.' } },
        { k: '104 × 55 × 84', t: { da: 'Foldes sammen', en: 'Folds down' },
          d: { da: 'Foldbart 6061-aluminiumsstel, der passer i bagagerummet eller i et lille skur.', en: 'Folding 6061 aluminium frame that fits in a car boot or a small shed.' } }
      ],
      description: {
        da: [
          'ENGWE Engine Pro 2.0 er til dig, der vil have kraften fra en fatbike og samtidig kunne folde cyklen sammen. Den integrerede navmotor giver 75 Nm, og momentsensoren gør assistancen blød og naturlig.',
          'Fuld affjedring og 20 × 4,0" dæk tager sand, sne, grus og huller i asfalten. Hydrauliske skivebremser og Shimano Altus 8 gear er udstyr, man normalt ser på dyrere cykler. Foldet måler den 104 × 55 × 84 cm.'
        ],
        en: [
          'The ENGWE Engine Pro 2.0 is for riders who want fat-bike power and a frame that folds. The integrated hub motor delivers 75 Nm, and the torque sensor makes the assistance smooth and natural.',
          'Full suspension and 20 × 4.0" tyres handle sand, snow, gravel and broken tarmac. Hydraulic disc brakes and Shimano Altus 8-speed are parts you usually see on more expensive bikes. Folded, it measures 104 × 55 × 84 cm.'
        ]
      },
      specs: [
        { g: { da: 'Motor og batteri', en: 'Motor and battery' }, rows: [
          [{ da: 'Motor', en: 'Motor' }, { da: 'Integreret navmotor i magnesiumlegering, 250W (EU)', en: 'Integrated magnesium-alloy hub motor, 250W (EU)' }],
          [{ da: 'Moment', en: 'Torque' }, '75 Nm'],
          [{ da: 'Sensor', en: 'Sensor' }, { da: 'Momentsensor', en: 'Torque sensor' }],
          [{ da: 'Topfart (assistance)', en: 'Top assisted speed' }, { da: '25 km/t (PAS 5)', en: '25 km/h (PAS 5)' }],
          [{ da: 'Batteri', en: 'Battery' }, { da: '48V 16Ah lithium-ion (768 Wh)', en: '48V 16Ah lithium-ion (768 Wh)' }],
          [{ da: 'Rækkevidde', en: 'Range' }, { da: 'Op til 110 km (PAS 1)', en: 'Up to 110 km (PAS 1)' }],
          [{ da: 'Opladningstid', en: 'Charging time' }, { da: 'Ca. 5,5 timer', en: 'Approx. 5.5 hours' }],
          [{ da: 'Display', en: 'Display' }, { da: 'LCD-farvedisplay', en: 'LCD colour display' }]
        ] },
        { g: { da: 'Stel og komponenter', en: 'Frame and components' }, rows: [
          [{ da: 'Stel', en: 'Frame' }, { da: 'Foldbart 6061 aluminium', en: 'Folding 6061 aluminium' }],
          [{ da: 'Affjedring', en: 'Suspension' }, { da: 'Fuld affjedring', en: 'Full suspension' }],
          [{ da: 'Dæk', en: 'Tyres' }, { da: '20 × 4,0" fatbike', en: '20 × 4.0" fat tyres' }],
          [{ da: 'Gear', en: 'Gears' }, { da: 'Shimano Altus 8 gear', en: 'Shimano Altus 8-speed' }],
          [{ da: 'Bremser', en: 'Brakes' }, { da: 'Hydrauliske skivebremser, 160 mm', en: 'Hydraulic disc brakes, 160 mm' }],
          [{ da: 'Maks. stigning', en: 'Max. gradient' }, '10°']
        ] },
        { g: { da: 'Mål og vægt', en: 'Size and weight' }, rows: [
          [{ da: 'Vægt', en: 'Weight' }, { da: '31,6 kg', en: '31.6 kg' }],
          [{ da: 'Bruttovægt (emballeret)', en: 'Gross weight (boxed)' }, { da: '39,8 kg', en: '39.8 kg' }],
          [{ da: 'Maks. belastning', en: 'Max. load' }, '150 kg'],
          [{ da: 'Rytterhøjde', en: 'Rider height' }, '163–188 cm'],
          [{ da: 'Foldet mål', en: 'Folded size' }, '104 × 55 × 84 cm'],
          [{ da: 'Farver', en: 'Colours' }, { da: 'Bjerggrøn, Space Black, Midnatsblå', en: 'Mountain Green, Space Black, Midnight Blue' }]
        ] }
      ],
      inBox: null,
      data: { motorW: 250, torque: 75, batteryWh: 768, rangeKm: 110, weightKg: 31.6, maxLoadKg: 150, wheelIn: 20, tyreIn: 4.0, gears: 8, chargeH: 5.5, riderCm: [163, 188], fold: true, suspension: 'full', brakes: 'hydraulic' },
      compare: {
        motor: '250W · 75 Nm', battery: '768 Wh', range: { da: 'op til 110 km', en: 'up to 110 km' },
        weight: '31,6 kg', tyres: '20 × 4,0"', suspension: { da: 'Fuld', en: 'Full' }, fold: true,
        brakes: { da: 'Hydr. skive', en: 'Hydr. disc' }, gears: 'Shimano 8', sensor: { da: 'Moment', en: 'Torque' }
      },
      source: 'https://engwe.com/products/engwe-engine-pro-2-0'
    },

    /* ─────────────────────────── ENGWE EP-2 Boost ─────────────────────────── */
    {
      slug: 'engwe-ep-2-boost',
      brand: 'ENGWE',
      name: 'ENGWE EP-2 Boost',
      model: 'EP-2 Boost',
      category: 'folding',
      stock: 10,
      stage: '4 / 5',
      cardScale: 1.12,
      menuScale: 1.46,
      cardImages: ['01', '04'],
      prices: { EUR: 1149, DKK: 8599, SEK: 12899, PLN: 5099, USD: 1249 },
      campaignPrices: { EUR: 1049, DKK: 7799, SEK: 11799, PLN: 4699, USD: 1149 },
      tagline: {
        da: 'Foldbar alt-terræn-fatbike med Boost-knap, momentsensor og 624 Wh batteri.',
        en: 'Folding all-terrain fat bike with a Boost button, torque sensor and 624 Wh battery.'
      },
      cardSpecs: { da: 'Boost-knap · momentsensor · op til 120 km', en: 'Boost button · torque sensor · up to 120 km' },
      keySpecs: [
        { v: '55 Nm', l: { da: 'Moment (Boost)', en: 'Torque (Boost)' } },
        { v: '120 km', l: { da: 'Maks. rækkevidde*', en: 'Max. range*' } },
        { v: '624 Wh', l: { da: 'Aftageligt batteri', en: 'Removable battery' } },
        { v: '30 kg', l: { da: 'Vægt', en: 'Weight' } }
      ],
      keyNote: { da: '*I PAS 1. Rækkevidden afhænger af vægt, terræn, vind og temperatur.', en: '*In PAS 1. Range depends on weight, terrain, wind and temperature.' },
      options: [
        {
          id: 'color', label: { da: 'Farve', en: 'Colour' },
          values: [
            { id: 'black', label: { da: 'Sort', en: 'Black' }, swatch: '#1C1C1C' },
            { id: 'orange', label: { da: 'Orange', en: 'Orange' }, swatch: '#E07B2E' },
            { id: 'grey', label: { da: 'Grå', en: 'Grey' }, swatch: '#8E9196' },
            { id: 'brown', label: { da: 'Vintage brun', en: 'Vintage Brown' }, swatch: '#6E5B48' }
          ]
        }
      ],
      images: imgs(['01:s:black', '02:l', '03:s:black', '04:s:black', '05:s:black', '06:l', '07:d', '08:d', '09:d',
        '10:s:orange', '11:s:orange', '12:s:orange', '13:s:orange', '14:s:grey', '15:s:grey', '16:s:grey', '17:s:grey',
        '18:s:brown', '19:s:brown', '20:i']),
      highlights: [
        { k: 'Boost', t: { da: 'Ekstra kraft på knap', en: 'Extra power on demand' },
          d: { da: 'Tryk på Boost-knappen og få de fulde 55 Nm. Det er nyttigt på stejle bakker og i modvind.', en: 'Press the Boost button for the full 55 Nm. It helps on steep hills and in headwinds.' } },
        { k: { da: 'Momentsensor', en: 'Torque sensor' }, t: { da: 'Blød og naturlig', en: 'Smooth and natural' },
          d: { da: 'Assistancen følger dit pedaltryk, så igangsætning og bakker føles jævne.', en: 'Assistance follows your pedal pressure, so starts and climbs feel even.' } },
        { k: '624 Wh', t: { da: 'Op til 120 km', en: 'Up to 120 km' },
          d: { da: 'Aftageligt batteri, du kan tage med ind og lade op. Op til 120 km i PAS 1.', en: 'Removable battery you can take inside to charge. Up to 120 km in PAS 1.' } },
        { k: '20 × 4,0"', t: { da: 'Alt-terræn-dæk', en: 'All-terrain tyres' },
          d: { da: 'Affjedret forgaffel og brede terrændæk til grus, skovsti og sne.', en: 'Suspension fork and wide terrain tyres for gravel, forest trails and snow.' } },
        { k: '180 mm', t: { da: 'Skivebremser', en: 'Disc brakes' },
          d: { da: '180 mm skivebremser for og bag og Shimano 7 gear.', en: '180 mm disc brakes front and rear, with Shimano 7-speed.' } },
        { k: '150 kg', t: { da: 'Foldbar og stærk', en: 'Folds, carries more' },
          d: { da: 'Foldbart stel med bagagebærer og en samlet maks. belastning på 150 kg.', en: 'Folding frame with a rear rack and a total max. load of 150 kg.' } }
      ],
      description: {
        da: [
          'ENGWE EP-2 Boost er en foldbar fatbike til både hverdag og weekend. Den 250W-motor er EU-lovlig, og når du trykker på Boost-knappen, får du de fulde 55 Nm. Det mærkes på stejle bakker, i modvind og med en fyldt bagagebærer.',
          'Momentsensoren gør turen jævn, og det aftagelige 624 Wh-batteri giver op til 120 km rækkevidde. Med affjedret forgaffel, 20 × 4,0" terrændæk og 180 mm skivebremser er den klar til både byen og skovstien. Stellet foldes, så den kan stå i opgangen eller ligge i bilen.'
        ],
        en: [
          'The ENGWE EP-2 Boost is a folding fat bike for weekdays and weekends. The 250W motor is EU-legal, and the Boost button unlocks the full 55 Nm. You will feel it on steep hills, in headwinds and with a loaded rack.',
          'The torque sensor keeps the ride smooth, and the removable 624 Wh battery gives up to 120 km of range. With a suspension fork, 20 × 4.0" terrain tyres and 180 mm disc brakes, it is ready for town and trail. The frame folds, so it fits in a hallway or a car boot.'
        ]
      },
      specs: [
        { g: { da: 'Motor og batteri', en: 'Motor and battery' }, rows: [
          [{ da: 'Motor', en: 'Motor' }, { da: '250W børsteløs (EU-standard)', en: '250W brushless (EU standard)' }],
          [{ da: 'Moment', en: 'Torque' }, { da: '55 Nm med Power-Boost-knap', en: '55 Nm with Power Boost button' }],
          [{ da: 'Sensor', en: 'Sensor' }, { da: 'Momentsensor', en: 'Torque sensor' }],
          [{ da: 'Topfart (assistance)', en: 'Top assisted speed' }, { da: '25 km/t', en: '25 km/h' }],
          [{ da: 'Batteri', en: 'Battery' }, { da: '624 Wh aftageligt lithium-ion', en: '624 Wh removable lithium-ion' }],
          [{ da: 'Rækkevidde', en: 'Range' }, { da: 'Op til 120 km (PAS 1)', en: 'Up to 120 km (PAS 1)' }],
          [{ da: 'Opladningstid', en: 'Charging time' }, { da: 'Ca. 6,5 timer', en: 'Approx. 6.5 hours' }]
        ] },
        { g: { da: 'Stel og komponenter', en: 'Frame and components' }, rows: [
          [{ da: 'Stel', en: 'Frame' }, { da: 'Foldbart 6061 aluminium', en: 'Folding 6061 aluminium' }],
          [{ da: 'Affjedring', en: 'Suspension' }, { da: 'Affjedret forgaffel', en: 'Front suspension fork' }],
          [{ da: 'Dæk', en: 'Tyres' }, { da: '20 × 4,0" terrændæk', en: '20 × 4.0" all-terrain tyres' }],
          [{ da: 'Gear', en: 'Gears' }, { da: 'Shimano 7 gear', en: 'Shimano 7-speed' }],
          [{ da: 'Bremser', en: 'Brakes' }, { da: '180 mm mekaniske skivebremser for og bag', en: '180 mm mechanical disc brakes front and rear' }],
          [{ da: 'Udstyr', en: 'Equipment' }, { da: 'Bagagebærer og skærme', en: 'Rear rack and fenders' }]
        ] },
        { g: { da: 'Mål og vægt', en: 'Size and weight' }, rows: [
          [{ da: 'Vægt', en: 'Weight' }, '30 kg'],
          [{ da: 'Bruttovægt (emballeret)', en: 'Gross weight (boxed)' }, { da: '37,8 kg', en: '37.8 kg' }],
          [{ da: 'Maks. belastning', en: 'Max. load' }, '150 kg'],
          [{ da: 'Rytterhøjde', en: 'Rider height' }, '165–190 cm'],
          [{ da: 'Farver', en: 'Colours' }, { da: 'Sort, orange, grå, vintage brun', en: 'Black, orange, grey, vintage brown' }]
        ] }
      ],
      inBox: null,
      data: { motorW: 250, torque: 55, batteryWh: 624, rangeKm: 120, weightKg: 30, maxLoadKg: 150, wheelIn: 20, tyreIn: 4.0, gears: 7, chargeH: 6.5, riderCm: [165, 190], fold: true, suspension: 'front', brakes: 'mech' },
      compare: {
        motor: '250W · 55 Nm', battery: '624 Wh', range: { da: 'op til 120 km', en: 'up to 120 km' },
        weight: '30 kg', tyres: '20 × 4,0"', suspension: { da: 'Forgaffel', en: 'Front fork' }, fold: true,
        brakes: { da: 'Mek. skive', en: 'Mech. disc' }, gears: 'Shimano 7', sensor: { da: 'Moment', en: 'Torque' }
      },
      source: 'https://engwe.com/da/products/engwe-ep-2-boost-da'
    },

    /* ─────────────────────────── ENGWE Engine X ─────────────────────────── */
    {
      slug: 'engwe-engine-x',
      brand: 'ENGWE',
      name: 'ENGWE Engine X',
      model: 'Engine X',
      category: 'folding',
      stock: 10,
      stage: '4 / 5',
      cardScale: 1.12,
      menuScale: 1.46,
      cardImages: ['01', '04'],
      prices: { EUR: 1399, DKK: 10499, SEK: 15699, PLN: 6199, USD: 1499 },
      campaignPrices: { EUR: 1299, DKK: 9699, SEK: 14599, PLN: 5799, USD: 1399 },
      tagline: {
        da: 'Foldbar, fuldaffjedret fatbike med aftageligt batteri og op til 120 km.',
        en: 'Folding, full-suspension fat bike with a removable battery and up to 120 km.'
      },
      cardSpecs: { da: 'Fuld affjedring · foldbar · op til 120 km', en: 'Full suspension · folding · up to 120 km' },
      keySpecs: [
        { v: '55 Nm', l: { da: 'Moment', en: 'Torque' } },
        { v: '120 km', l: { da: 'Maks. rækkevidde*', en: 'Max. range*' } },
        { v: '624 Wh', l: { da: 'Aftageligt batteri', en: 'Removable battery' } },
        { v: '31,7 kg', l: { da: 'Vægt', en: 'Weight' } }
      ],
      keyNote: { da: '*Med pedalassistance. Rækkevidden afhænger af vægt, terræn, vind og temperatur.', en: '*With pedal assist. Range depends on weight, terrain, wind and temperature.' },
      options: [
        {
          id: 'color', label: { da: 'Farve', en: 'Colour' },
          values: [
            { id: 'black', label: { da: 'Sort', en: 'Black' }, swatch: '#1E1E1F' },
            { id: 'white', label: { da: 'Hvid', en: 'White' }, swatch: '#ECECE8' },
            { id: 'red', label: { da: 'Rød', en: 'Red' }, swatch: '#C8322B' }
          ]
        }
      ],
      images: imgs(['01:s:black', '02:l', '03:s:black', '04:s:black', '05:s:white', '06:s:white', '07:s:white', '08:s:red', '09:s:red', '10:s:red']),
      highlights: [
        { k: { da: 'For + bag', en: 'Front + rear' }, t: { da: 'Fuld affjedring', en: 'Full suspension' },
          d: { da: 'Affjedring for og bag tager huller, rødder og kantsten, så turen bliver rolig.', en: 'Suspension front and rear soaks up potholes, roots and kerbs for a calm ride.' } },
        { k: '120 km', t: { da: 'Lang rækkevidde', en: 'Long range' },
          d: { da: 'Det aftagelige 48V 13Ah-batteri (624 Wh) giver op til 120 km med pedalassistance.', en: 'The removable 48V 13Ah battery (624 Wh) gives up to 120 km with pedal assist.' } },
        { k: '20 × 4,0"', t: { da: 'Fatbike-dæk', en: 'Fat tyres' },
          d: { da: 'Brede dæk med godt greb på asfalt, grus, sand og sne.', en: 'Wide tyres with good grip on tarmac, gravel, sand and snow.' } },
        { k: { da: 'Foldbar', en: 'Folding' }, t: { da: 'Fylder lidt', en: 'Packs away small' },
          d: { da: 'Stellet i 6061-aluminium foldes sammen, så cyklen passer i bagagerummet eller skuret.', en: 'The 6061 aluminium frame folds, so the bike fits in a car boot or a shed.' } },
        { k: 'Shimano 7', t: { da: '7 gear', en: '7 gears' },
          d: { da: 'Shimano 7 gear og en børsteløs 250W-motor med 55 Nm, der klarer stigninger op til 10°.', en: 'Shimano 7-speed and a brushless 250W motor with 55 Nm that handles climbs up to 10°.' } },
        { k: '160 mm', t: { da: 'Skivebremser', en: 'Disc brakes' },
          d: { da: 'Mekaniske skivebremser (160 mm) for og bag, som er lette at justere selv.', en: 'Mechanical disc brakes (160 mm) front and rear, easy to adjust yourself.' } }
      ],
      description: {
        da: [
          'ENGWE Engine X er en foldbar fatbike med fuld affjedring. Den er lavet til dig, der kører både i byen og på grus, skovstier og strand, og som gerne vil kunne folde cyklen sammen bagefter.',
          'Den børsteløse 250W-motor giver 55 Nm og hjælper op til 25 km/t. Batteriet på 48V 13Ah (624 Wh) sidder inde i stellet, kan tages ud og giver op til 120 km. Med 20 × 4,0" fatbike-dæk, Shimano 7 gear og skivebremser for og bag er den klar til det meste.'
        ],
        en: [
          'The ENGWE Engine X is a folding fat bike with full suspension. It is made for riders who use it in town as well as on gravel, forest trails and the beach, and who want to fold it away afterwards.',
          'The brushless 250W motor delivers 55 Nm and assists up to 25 km/h. The 48V 13Ah (624 Wh) battery sits inside the frame, comes out for charging and gives up to 120 km. With 20 × 4.0" fat tyres, Shimano 7-speed and disc brakes front and rear, it is ready for most things.'
        ]
      },
      specs: [
        { g: { da: 'Motor og batteri', en: 'Motor and battery' }, rows: [
          [{ da: 'Motor', en: 'Motor' }, { da: '250W børsteløs', en: '250W brushless' }],
          [{ da: 'Moment', en: 'Torque' }, '55 Nm'],
          [{ da: 'Topfart (assistance)', en: 'Top assisted speed' }, { da: '25 km/t', en: '25 km/h' }],
          [{ da: 'Batteri', en: 'Battery' }, { da: '48V 13Ah lithium-ion (624 Wh), aftageligt og integreret i stellet', en: '48V 13Ah lithium-ion (624 Wh), removable and built into the frame' }],
          [{ da: 'Rækkevidde', en: 'Range' }, { da: 'Op til 120 km med pedalassistance', en: 'Up to 120 km with pedal assist' }],
          [{ da: 'Opladningstid', en: 'Charging time' }, { da: 'Ca. 6,5 timer', en: 'Approx. 6.5 hours' }],
          [{ da: 'Display', en: 'Display' }, 'LCD']
        ] },
        { g: { da: 'Stel og komponenter', en: 'Frame and components' }, rows: [
          [{ da: 'Stel', en: 'Frame' }, { da: 'Foldbart, 6061 aluminium', en: 'Folding, 6061 aluminium' }],
          [{ da: 'Affjedring', en: 'Suspension' }, { da: 'Fuld affjedring (for og bag)', en: 'Full suspension (front and rear)' }],
          [{ da: 'Dæk', en: 'Tyres' }, { da: '20 × 4,0" fatbike', en: '20 × 4.0" fat tyres' }],
          [{ da: 'Gear', en: 'Gears' }, { da: 'Shimano 7 gear', en: 'Shimano 7-speed' }],
          [{ da: 'Bremser', en: 'Brakes' }, { da: 'Mekaniske skivebremser 160 mm for og bag', en: 'Mechanical disc brakes 160 mm front and rear' }],
          [{ da: 'Maks. stigning', en: 'Max. gradient' }, '10°']
        ] },
        { g: { da: 'Mål og vægt', en: 'Size and weight' }, rows: [
          [{ da: 'Vægt', en: 'Weight' }, { da: '31,7 kg', en: '31.7 kg' }],
          [{ da: 'Bruttovægt (emballeret)', en: 'Gross weight (boxed)' }, '38 kg'],
          [{ da: 'Farver', en: 'Colours' }, { da: 'Sort, hvid, rød', en: 'Black, white, red' }]
        ] }
      ],
      inBox: null,
      data: { motorW: 250, torque: 55, batteryWh: 624, rangeKm: 120, weightKg: 31.7, maxLoadKg: null, wheelIn: 20, tyreIn: 4.0, gears: 7, chargeH: 6.5, riderCm: null, fold: true, suspension: 'full', brakes: 'mech' },
      compare: {
        motor: '250W · 55 Nm', battery: '624 Wh', range: { da: 'op til 120 km', en: 'up to 120 km' },
        weight: '31,7 kg', tyres: '20 × 4,0"', suspension: { da: 'Fuld', en: 'Full' }, fold: true,
        brakes: { da: 'Mek. skive', en: 'Mech. disc' }, gears: 'Shimano 7', sensor: { da: '—', en: '—' }
      },
      source: 'https://engwe.com/da/products/engwe-engine-x-da'
    },

    /* ───────────────────────── ENGWE EP-2 3.0 Boost ───────────────────────── */
    {
      slug: 'engwe-ep-2-3-boost',
      brand: 'ENGWE',
      name: 'ENGWE EP-2 3.0 Boost',
      model: 'EP-2 3.0 Boost',
      category: 'folding',
      stock: 10,
      stage: '4 / 5',
      cardScale: 1.12,
      menuScale: 1.43,
      cardImages: ['01', '03'],
      prices: { EUR: 1399, DKK: 10499, SEK: 15699, PLN: 6199, USD: 1499 },
      campaignPrices: { EUR: 1299, DKK: 9699, SEK: 14599, PLN: 5799, USD: 1399 },
      tagline: {
        da: 'Den nye EP-2: 75 Nm, momentsensor, hydrauliske bremser og app med Bluetooth.',
        en: 'The new EP-2: 75 Nm, a torque sensor, hydraulic brakes and a Bluetooth app.'
      },
      cardSpecs: { da: '75 Nm · momentsensor · op til 120 km', en: '75 Nm · torque sensor · up to 120 km' },
      keySpecs: [
        { v: '75 Nm', l: { da: 'Moment', en: 'Torque' } },
        { v: '120 km', l: { da: 'Maks. rækkevidde*', en: 'Max. range*' } },
        { v: '648 Wh', l: { da: 'Batteri', en: 'Battery' } },
        { v: '32,3 kg', l: { da: 'Vægt', en: 'Weight' } }
      ],
      keyNote: { da: '*I PAS 1. Ca. 100 km i PAS 3 og 80 km i PAS 5. Rækkevidden afhænger af vægt, terræn, vind og temperatur.', en: '*In PAS 1. Approx. 100 km in PAS 3 and 80 km in PAS 5. Range depends on weight, terrain, wind and temperature.' },
      options: [
        {
          id: 'color', label: { da: 'Farve', en: 'Colour' },
          values: [
            { id: 'green', label: { da: 'Skovgrøn', en: 'Forest Green' }, swatch: '#2D5C4E' },
            { id: 'black', label: { da: 'Sort', en: 'Black' }, swatch: '#1E1F20' }
          ]
        }
      ],
      images: imgs(['01:s:green', '02:l', '03:s:green', '04:s:green', '05:l', '06:l', '07:s:black', '08:s:black', '09:s:black', '10:l']),
      highlights: [
        { k: '75 Nm', t: { da: 'Kraft med følelse', en: 'Power with feel' },
          d: { da: '48V-navmotor med 75 Nm og momentsensor. Assistancen følger dit pedaltryk og føles naturlig.', en: '48V hub motor with 75 Nm and a torque sensor. The assistance follows your pedal pressure and feels natural.' } },
        { k: '648 Wh', t: { da: 'Op til 120 km', en: 'Up to 120 km' },
          d: { da: '48V 13,5Ah-batteri med 21700-celler, integreret i stellet. Op til 120 km i PAS 1.', en: '48V 13.5Ah battery with 21700 cells, built into the frame. Up to 120 km in PAS 1.' } },
        { k: '180 mm', t: { da: 'Hydrauliske bremser', en: 'Hydraulic brakes' },
          d: { da: 'Hydrauliske skivebremser med dobbeltstempel og 180 mm skiver for og bag.', en: 'Dual-piston hydraulic disc brakes with 180 mm rotors front and rear.' } },
        { k: '3,5"', t: { da: 'Farvedisplay og app', en: 'Colour display and app' },
          d: { da: 'Centralt farvedisplay med Bluetooth. Styr cyklen fra ENGWE-appen på telefonen.', en: 'Centre-mounted colour display with Bluetooth. Control the bike from the ENGWE app on your phone.' } },
        { k: 'IPX7', t: { da: 'Bygget til regn', en: 'Built for rain' },
          d: { da: 'Vandtætte kabler (IPX7), display og lys (IPX6) og motor, controller og batteri (IPX5).', en: 'Waterproof cables (IPX7), display and lights (IPX6), and motor, controller and battery (IPX5).' } },
        { k: { da: 'Foldbar', en: 'Folding' }, t: { da: 'Lav indstigning', en: 'Low step-through' },
          d: { da: 'Foldbart stel i magnesiumlegering med lav indstigning og affjedret forgaffel med lockout.', en: 'Folding magnesium-alloy frame with a low step-through and a suspension fork with lockout.' } }
      ],
      description: {
        da: [
          'ENGWE EP-2 3.0 Boost er tredje generation af den populære EP-2. Stellet i magnesiumlegering har lav indstigning og kan foldes, og batteriet er bygget ind i stellet.',
          'Navmotoren giver 75 Nm, og momentsensoren gør assistancen jævn og naturlig. Batteriet på 648 Wh giver op til 120 km i PAS 1. Hydrauliske skivebremser (180 mm), Shimano 7 gear, 20 × 4,0" dæk med punkteringsbeskyttelse og et 3,5" farvedisplay med app gør den til en komplet hverdagscykel. Den er CE-certificeret efter EN 15194 af TÜV.'
        ],
        en: [
          'The ENGWE EP-2 3.0 Boost is the third generation of the popular EP-2. The magnesium-alloy frame has a low step-through and folds, and the battery is built into the frame.',
          'The hub motor delivers 75 Nm, and the torque sensor keeps the assistance smooth and natural. The 648 Wh battery gives up to 120 km in PAS 1. Hydraulic disc brakes (180 mm), Shimano 7-speed, 20 × 4.0" puncture-protected tyres and a 3.5" colour display with an app make it a complete everyday bike. It is CE certified to EN 15194 by TÜV.'
        ]
      },
      specs: [
        { g: { da: 'Motor og batteri', en: 'Motor and battery' }, rows: [
          [{ da: 'Motor', en: 'Motor' }, { da: '48V navmotor', en: '48V hub motor' }],
          [{ da: 'Moment', en: 'Torque' }, '75 Nm'],
          [{ da: 'Sensor', en: 'Sensor' }, { da: 'Momentsensor', en: 'Torque sensor' }],
          [{ da: 'Pedalassistance', en: 'Pedal assist' }, { da: '5 niveauer', en: '5 levels' }],
          [{ da: 'Batteri', en: 'Battery' }, { da: '48V 13,5Ah (648 Wh), 21700-celler med BMS, integreret i stellet', en: '48V 13.5Ah (648 Wh), 21700 cells with BMS, built into the frame' }],
          [{ da: 'Rækkevidde', en: 'Range' }, { da: '120 km (PAS 1) · 100 km (PAS 3) · 80 km (PAS 5)', en: '120 km (PAS 1) · 100 km (PAS 3) · 80 km (PAS 5)' }],
          [{ da: 'Oplader', en: 'Charger' }, { da: '54,6V 4A', en: '54.6V 4A' }],
          [{ da: 'Display og app', en: 'Display and app' }, { da: '3,5" LCD-farvedisplay med Bluetooth · ENGWE-app', en: '3.5" colour LCD with Bluetooth · ENGWE app' }],
          [{ da: 'Lys', en: 'Lights' }, { da: 'Forlygte 30 lux med horn · baglygte med bremselys', en: '30 lux headlight with horn · tail light with brake light' }]
        ] },
        { g: { da: 'Stel og komponenter', en: 'Frame and components' }, rows: [
          [{ da: 'Stel', en: 'Frame' }, { da: 'Foldbart, lav indstigning, magnesiumlegering', en: 'Folding, step-through, magnesium alloy' }],
          [{ da: 'Affjedring', en: 'Suspension' }, { da: 'Hydraulisk forgaffel med lockout, 50 mm vandring', en: 'Hydraulic fork with lockout, 50 mm travel' }],
          [{ da: 'Dæk', en: 'Tyres' }, { da: '20 × 4,0" med 3 mm punkteringsbeskyttelse', en: '20 × 4.0" with 3 mm puncture protection' }],
          [{ da: 'Gear', en: 'Gears' }, { da: 'Shimano Tourney 7 gear (14–28T)', en: 'Shimano Tourney 7-speed (14–28T)' }],
          [{ da: 'Bremser', en: 'Brakes' }, { da: 'Hydrauliske skivebremser, dobbeltstempel, 180 mm for og bag', en: 'Hydraulic disc brakes, dual piston, 180 mm front and rear' }],
          [{ da: 'Vandtæthed', en: 'Water resistance' }, { da: 'Kabler IPX7 · display og lys IPX6 · motor og batteri IPX5', en: 'Cables IPX7 · display and lights IPX6 · motor and battery IPX5' }],
          [{ da: 'Certificering', en: 'Certification' }, { da: 'CE, EN 15194 (TÜV)', en: 'CE, EN 15194 (TÜV)' }]
        ] },
        { g: { da: 'Mål og vægt', en: 'Size and weight' }, rows: [
          [{ da: 'Vægt', en: 'Weight' }, { da: '32,3 kg', en: '32.3 kg' }],
          [{ da: 'Bruttovægt (emballeret)', en: 'Gross weight (boxed)' }, { da: 'Ca. 40,3 kg', en: 'Approx. 40.3 kg' }],
          [{ da: 'Maks. belastning', en: 'Max. load' }, '150 kg'],
          [{ da: 'Rytterhøjde', en: 'Rider height' }, '165–190 cm'],
          [{ da: 'Farver', en: 'Colours' }, { da: 'Skovgrøn, sort', en: 'Forest green, black' }]
        ] }
      ],
      inBox: null,
      data: { motorW: 250, torque: 75, batteryWh: 648, rangeKm: 120, weightKg: 32.3, maxLoadKg: 150, wheelIn: 20, tyreIn: 4.0, gears: 7, chargeH: null, riderCm: [165, 190], fold: true, suspension: 'front', brakes: 'hydraulic' },
      compare: {
        motor: '250W · 75 Nm', battery: '648 Wh', range: { da: 'op til 120 km', en: 'up to 120 km' },
        weight: '32,3 kg', tyres: '20 × 4,0"', suspension: { da: 'Forgaffel', en: 'Front fork' }, fold: true,
        brakes: { da: 'Hydr. skive', en: 'Hydr. disc' }, gears: 'Shimano 7', sensor: { da: 'Moment', en: 'Torque' }
      },
      source: 'https://engwe.com/da/products/engwe-ep-2-3-0-boost'
    },

    /* ───────────────────────────── ENGWE M1 ───────────────────────────── */
    {
      slug: 'engwe-m1',
      brand: 'ENGWE',
      name: 'ENGWE M1',
      model: 'M1',
      category: 'moped',
      stock: 10,
      stage: '4 / 5',
      cardScale: 1.12,
      menuScale: 1.45,
      cardImages: ['01', '03'],
      prices: { EUR: 1199, DKK: 8999, SEK: 13499, PLN: 5299, USD: 1299 },
      campaignPrices: { EUR: 1099, DKK: 8199, SEK: 12299, PLN: 4899, USD: 1199 },
      tagline: {
        da: 'Motorcykel-look med blinklys, langt sæde og op til 170 km med to batterier.',
        en: 'Motorbike looks with indicators, a long seat and up to 170 km with two batteries.'
      },
      cardSpecs: { da: '65 Nm · blinklys · op til 170 km', en: '65 Nm · indicators · up to 170 km' },
      keySpecs: [
        { v: '65 Nm', l: { da: 'Moment', en: 'Torque' } },
        { v: '170 km', l: { da: 'Maks. rækkevidde*', en: 'Max. range*' } },
        { v: '20 × 4,0"', l: { da: 'Fatbike-dæk', en: 'Fat tyres' } },
        { v: '39,5 kg', l: { da: 'Vægt', en: 'Weight' } }
      ],
      keyNote: {
        da: '*Med dobbelt batteri i PAS 1, rytter på 75 kg uden anden last. Enkelt batteri: op til 90 km.',
        en: '*With dual battery in PAS 1, 75 kg rider and no other load. Single battery: up to 90 km.'
      },
      options: [
        {
          id: 'color', label: { da: 'Farve', en: 'Colour' },
          values: [
            { id: 'navy', label: { da: 'Marineblå', en: 'Navy Blue' }, swatch: '#243A7A' },
            { id: 'black', label: { da: 'Sort', en: 'Black' }, swatch: '#1B1B1B' },
            { id: 'yellow', label: { da: 'Gul', en: 'Yellow' }, swatch: '#DCD49A' }
          ]
        },
        {
          id: 'battery', label: { da: 'Batteri', en: 'Battery' },
          values: [
            { id: 'single', label: { da: 'Enkelt · 48V 15,6Ah', en: 'Single · 48V 15.6Ah' }, note: { da: 'Op til 90 km', en: 'Up to 90 km' } },
            { id: 'dual', label: { da: 'Dobbelt · 48V 15,6Ah + 13Ah', en: 'Dual · 48V 15.6Ah + 13Ah' }, note: { da: 'Op til 170 km', en: 'Up to 170 km' },
              prices: { EUR: 1399, DKK: 10499, SEK: 15699, PLN: 6199, USD: 1499 },
              campaignPrices: { EUR: 1299, DKK: 9699, SEK: 14599, PLN: 5799, USD: 1399 } }
          ]
        }
      ],
      images: imgs(['01:s:navy', '02:l', '03:s:navy', '04:s:navy', '05:s:navy', '06:s:navy', '07:s:navy', '08:s:navy', '09:s:navy', '10:d',
        '11:s:black', '12:s:black', '13:s:black', '14:s:black', '15:s:black', '16:s:black',
        '17:s:yellow', '18:s:yellow', '19:s:yellow', '20:s:yellow', '21:s:yellow', '22:s:yellow']),
      highlights: [
        { k: '65 Nm', t: { da: 'Stærk og EU-lovlig', en: 'Strong and EU-legal' },
          d: { da: 'Børsteløs 48V 250W-motor med 65 Nm. Hjælper op til 25 km/t, som EU-reglerne kræver.', en: 'Brushless 48V 250W motor with 65 Nm. Assists up to 25 km/h, as EU rules require.' } },
        { k: '170 km', t: { da: 'Vælg din rækkevidde', en: 'Choose your range' },
          d: { da: 'Ét 48V 15,6Ah-batteri giver op til 90 km. Med det ekstra 13Ah-batteri når du op til 170 km i PAS 1.', en: 'One 48V 15.6Ah battery gives up to 90 km. Add the extra 13Ah battery and you reach up to 170 km in PAS 1.' } },
        { k: { da: 'Blinklys', en: 'Indicators' }, t: { da: 'Lys hele vejen rundt', en: 'Lights all round' },
          d: { da: 'For- og baglygte, bremselys og blinklys, så andre i trafikken kan se, hvad du gør.', en: 'Front and rear lights, a brake light and indicators, so others in traffic can see what you are doing.' } },
        { k: { da: 'Hydraulisk', en: 'Hydraulic' }, t: { da: 'Skivebremser', en: 'Disc brakes' },
          d: { da: 'Hydrauliske skivebremser (160 mm) bremser kraftigt med et let tryk.', en: 'Hydraulic disc brakes (160 mm) stop hard with a light pull.' } },
        { k: { da: 'For + bag', en: 'Front + rear' }, t: { da: 'Fuld affjedring', en: 'Full suspension' },
          d: { da: 'Affjedring for og bag og 20 × 4,0" fatbike-dæk tager brosten, grus og kantsten.', en: 'Suspension front and rear and 20 × 4.0" fat tyres take cobbles, gravel and kerbs.' } },
        { k: { da: 'Farve-LCD', en: 'Colour LCD' }, t: { da: 'Langt sæde, klart display', en: 'Long seat, clear display' },
          d: { da: 'Det lange, polstrede sæde giver plads til at sidde, som du vil, og farvedisplayet viser fart, batteri og niveau.', en: 'The long padded seat lets you sit the way you like, and the colour display shows speed, battery and level.' } }
      ],
      description: {
        da: [
          'ENGWE M1 er bygget som en lille motorcykel: rundt forlys, langt sæde, blinklys og et lavt stel i 6061-aluminium. Den er lavet efter de europæiske regler, så motoren yder 250W og hjælper op til 25 km/t.',
          'Motoren giver 65 Nm, og med fuld affjedring, 20 × 4,0" fatbike-dæk og hydrauliske skivebremser kører den trygt på både asfalt og grus. Vælg ét 48V 15,6Ah-batteri med op til 90 km, eller to batterier med op til 170 km i PAS 1. Shimano 7 gear og et farve-LCD-display hører med.'
        ],
        en: [
          'The ENGWE M1 is built like a small motorbike: a round headlight, a long seat, indicators and a low 6061 aluminium frame. It is made to European rules, so the motor is rated at 250W and assists up to 25 km/h.',
          'The motor delivers 65 Nm, and with full suspension, 20 × 4.0" fat tyres and hydraulic disc brakes it rides confidently on tarmac and gravel. Choose one 48V 15.6Ah battery with up to 90 km, or two batteries with up to 170 km in PAS 1. Shimano 7-speed and a colour LCD come as standard.'
        ]
      },
      specs: [
        { g: { da: 'Motor og batteri', en: 'Motor and battery' }, rows: [
          [{ da: 'Motor', en: 'Motor' }, { da: '48V 250W børsteløs', en: '48V 250W brushless' }],
          [{ da: 'Moment', en: 'Torque' }, '65 Nm'],
          [{ da: 'Sensor', en: 'Sensor' }, { da: 'Hastighedssensor', en: 'Speed sensor' }],
          [{ da: 'Topfart (assistance)', en: 'Top assisted speed' }, { da: '25 km/t', en: '25 km/h' }],
          [{ da: 'Batteri', en: 'Battery' }, { da: '48V 15,6Ah lithium-ion (dobbelt: + 48V 13Ah)', en: '48V 15.6Ah lithium-ion (dual: + 48V 13Ah)' }],
          [{ da: 'Rækkevidde', en: 'Range' }, { da: 'Op til 90 km / 170 km med dobbelt batteri (PAS 1, rytter 75 kg)', en: 'Up to 90 km / 170 km with dual battery (PAS 1, 75 kg rider)' }],
          [{ da: 'Opladningstid', en: 'Charging time' }, { da: 'Ca. 6–8 timer', en: 'Approx. 6–8 hours' }],
          [{ da: 'Display', en: 'Display' }, { da: 'LCD-farvedisplay', en: 'Colour LCD' }],
          [{ da: 'Lys', en: 'Lights' }, { da: 'For- og baglygte, bremselys og blinklys', en: 'Front and rear lights, brake light and indicators' }]
        ] },
        { g: { da: 'Stel og komponenter', en: 'Frame and components' }, rows: [
          [{ da: 'Stel', en: 'Frame' }, { da: '6061 aluminium', en: '6061 aluminium' }],
          [{ da: 'Affjedring', en: 'Suspension' }, { da: 'Fuld affjedring (for og bag)', en: 'Full suspension (front and rear)' }],
          [{ da: 'Dæk', en: 'Tyres' }, { da: '20 × 4,0" fatbike', en: '20 × 4.0" fat tyres' }],
          [{ da: 'Gear', en: 'Gears' }, { da: 'Shimano 7 gear', en: 'Shimano 7-speed' }],
          [{ da: 'Bremser', en: 'Brakes' }, { da: 'Hydrauliske skivebremser 160 mm', en: 'Hydraulic disc brakes 160 mm' }],
          [{ da: 'Sæde', en: 'Seat' }, { da: 'Langt, polstret dobbeltsæde', en: 'Long padded twin seat' }]
        ] },
        { g: { da: 'Mål og vægt', en: 'Size and weight' }, rows: [
          [{ da: 'Vægt', en: 'Weight' }, { da: '39,5 kg (enkelt) / 43 kg (dobbelt)', en: '39.5 kg (single) / 43 kg (dual)' }],
          [{ da: 'Bruttovægt (emballeret)', en: 'Gross weight (boxed)' }, { da: '49 kg (enkelt) / 53 kg (dobbelt)', en: '49 kg (single) / 53 kg (dual)' }],
          [{ da: 'Farver', en: 'Colours' }, { da: 'Marineblå, sort, gul', en: 'Navy blue, black, yellow' }]
        ] }
      ],
      inBox: null,
      data: { motorW: 250, torque: 65, batteryWh: 748.8, batteryWhMax: 1372.8, rangeKm: 90, rangeKmMax: 170, weightKg: 39.5, maxLoadKg: null, wheelIn: 20, tyreIn: 4.0, gears: 7, chargeH: 7, riderCm: null, fold: false, suspension: 'full', brakes: 'hydraulic' },
      compare: {
        motor: '250W · 65 Nm', battery: { da: '749 / 1373 Wh', en: '749 / 1373 Wh' }, range: { da: '90 / 170 km', en: '90 / 170 km' },
        weight: '39,5 kg', tyres: '20 × 4,0"', suspension: { da: 'Fuld', en: 'Full' }, fold: false,
        brakes: { da: 'Hydr. skive', en: 'Hydr. disc' }, gears: 'Shimano 7', sensor: { da: 'Hastighed', en: 'Speed' }
      },
      source: 'https://engwe.com/da/products/engwe-m1'
    },

    /* ─────────────────────────────── Fiido X ─────────────────────────────── */
    {
      slug: 'fiido-x',
      brand: 'Fiido',
      name: 'Fiido X',
      model: 'X',
      category: 'city',
      stock: 10,
      stage: '1 / 1',
      cardScale: 0.94,
      menuScale: 0.96,
      cardImages: ['01', '03'],
      prices: { EUR: 1599, DKK: 11999, SEK: 17999, PLN: 7099, USD: 1699 },
      campaignPrices: { EUR: 1499, DKK: 11199, SEK: 16799, PLN: 6699, USD: 1599 },
      tagline: {
        da: 'Prisvindende foldecykel i magnesium. 19,8 kg, momentsensor og op til 130 km.',
        en: 'Award-winning magnesium folding bike. 19.8 kg, torque sensor and up to 130 km.'
      },
      cardSpecs: { da: '19,8 kg · momentsensor · op til 130 km', en: '19.8 kg · torque sensor · up to 130 km' },
      keySpecs: [
        { v: '19,8 kg', l: { da: 'Inkl. batteri', en: 'Incl. battery' } },
        { v: '130 km', l: { da: 'Maks. rækkevidde*', en: 'Max. range*' } },
        { v: '5 sek.', l: { da: 'At folde', en: 'To fold' } },
        { v: 'IP54', l: { da: 'Vandtæt', en: 'Water resistant' } }
      ],
      keyNote: { da: '*I ECO-tilstand, testet af Fiido med en rytter på 75 kg på fladt terræn. Normal: ca. 113 km, Sport: ca. 89 km.', en: '*In ECO mode, tested by Fiido with a 75 kg rider on flat ground. Normal: approx. 113 km, Sport: approx. 89 km.' },
      options: [],
      images: imgs(['01:s', '02:l', '03:s', '04:s', '05:l', '06:l', '07:l', '08:d', '09:s', '10:i']),
      highlights: [
        { k: 'iF Design', t: { da: 'Prisvindende design', en: 'Award-winning design' },
          d: { da: 'Det M-formede magnesiumstel har vundet iF Design Award. Foldemekanismen er skjult i stellet.', en: 'The M-shaped magnesium frame won an iF Design Award. The folding mechanism is hidden in the frame.' } },
        { k: { da: '5 sek.', en: '5 sec.' }, t: { da: 'Folder på et øjeblik', en: 'Folds in a moment' },
          d: { da: 'Foldet måler den 87 × 74 × 40 cm. Den passer under skrivebordet, i bilen og i toget.', en: 'Folded it measures 87 × 74 × 40 cm. It fits under a desk, in the car and on the train.' } },
        { k: '19,8 kg', t: { da: 'Let at bære', en: 'Light to carry' },
          d: { da: '19,8 kg med batteri og 16,4 kg uden. Den er nem at bære op ad trappen.', en: '19.8 kg with the battery and 16.4 kg without. Easy to carry up the stairs.' } },
        { k: 'Mivice', t: { da: 'Momentsensor', en: 'Torque sensor' },
          d: { da: '250W-motor med 32 Nm og Mivice-momentsensor giver en naturlig og jævn kørsel.', en: '250W motor with 32 Nm and a Mivice torque sensor for a natural, smooth ride.' } },
        { k: '417,6 Wh', t: { da: 'Batteri i sadelpinden', en: 'Battery in the seatpost' },
          d: { da: 'Batteriet sidder i sadelpinden og kan låses. Tag det med ind og lad op.', en: 'The battery sits in the seatpost and locks. Take it inside to charge.' } },
        { k: 'Shimano 7', t: { da: '7 gear og IP54', en: '7 gears and IP54' },
          d: { da: 'Shimano 7 gear, affjedret forgaffel og IP54 på hele cyklen. Den kan klare dansk vejr.', en: 'Shimano 7-speed, suspension fork and IP54 on the whole bike, so it handles Danish weather.' } }
      ],
      description: {
        da: [
          'Fiido X er til byen og til hverdagen, hvor cyklen også skal med i bilen, toget eller elevatoren. Stellet er støbt i magnesium, foldemekanismen er skjult, og designet har vundet iF Design Award. Den vejer 19,8 kg med batteri.',
          'Mivice-momentsensoren giver en blød, naturlig assistance, og Shimano 7 gear hjælper på bakkerne. Batteriet på 417,6 Wh sidder låst i sadelpinden og giver op til 130 km i ECO-tilstand. Fiido X har ikke gashåndtag og er certificeret efter EN 15194.'
        ],
        en: [
          'The Fiido X is made for the city and for everyday life, where the bike has to fit in a car, on a train or in a lift. The frame is cast magnesium, the fold is hidden, and the design won an iF Design Award. It weighs 19.8 kg with the battery.',
          'The Mivice torque sensor gives smooth, natural assistance, and Shimano 7-speed helps on hills. The 417.6 Wh battery locks into the seatpost and gives up to 130 km in ECO mode. The Fiido X has no throttle and is certified to EN 15194.'
        ]
      },
      specs: [
        { g: { da: 'Motor og batteri', en: 'Motor and battery' }, rows: [
          [{ da: 'Motor', en: 'Motor' }, { da: '250W navmotor', en: '250W hub motor' }],
          [{ da: 'Moment', en: 'Torque' }, '32 Nm'],
          [{ da: 'Sensor', en: 'Sensor' }, { da: 'Mivice-momentsensor', en: 'Mivice torque sensor' }],
          [{ da: 'Topfart (assistance)', en: 'Top assisted speed' }, { da: '25 km/t', en: '25 km/h' }],
          [{ da: 'Gashåndtag', en: 'Throttle' }, { da: 'Nej', en: 'No' }],
          [{ da: 'Batteri', en: 'Battery' }, { da: '36V 417,6 Wh, aftageligt og låsbart (i sadelpinden)', en: '36V 417.6 Wh, removable and lockable (in the seatpost)' }],
          [{ da: 'Rækkevidde', en: 'Range' }, { da: 'Op til 130 km (ECO) · ca. 113 km (Normal) · ca. 89 km (Sport)', en: 'Up to 130 km (ECO) · approx. 113 km (Normal) · approx. 89 km (Sport)' }],
          [{ da: 'Display og app', en: 'Display and app' }, { da: 'Vandtæt HD-display · Fiido-app via Bluetooth', en: 'Waterproof HD display · Fiido app via Bluetooth' }]
        ] },
        { g: { da: 'Stel og komponenter', en: 'Frame and components' }, rows: [
          [{ da: 'Stel', en: 'Frame' }, { da: 'M-formet magnesiumlegering, skjult foldemekanisme', en: 'M-shaped magnesium alloy, hidden folding mechanism' }],
          [{ da: 'Affjedring', en: 'Suspension' }, { da: 'Affjedret forgaffel', en: 'Suspension fork' }],
          [{ da: 'Dæk', en: 'Tyres' }, 'CST 20 × 1,95"'],
          [{ da: 'Gear', en: 'Gears' }, { da: 'Shimano 7 gear', en: 'Shimano 7-speed' }],
          [{ da: 'Bremser', en: 'Brakes' }, { da: 'Skivebremser for og bag', en: 'Disc brakes front and rear' }],
          [{ da: 'Vandtæthed', en: 'Water resistance' }, { da: 'IP54 (hele cyklen)', en: 'IP54 (whole bike)' }],
          [{ da: 'Certificering', en: 'Certification' }, 'EN 15194 · UN38.3']
        ] },
        { g: { da: 'Mål og vægt', en: 'Size and weight' }, rows: [
          [{ da: 'Vægt', en: 'Weight' }, { da: '19,8 kg med batteri · 16,4 kg uden', en: '19.8 kg with battery · 16.4 kg without' }],
          [{ da: 'Maks. belastning', en: 'Max. load' }, '120 kg'],
          [{ da: 'Rytterhøjde', en: 'Rider height' }, '155–195 cm'],
          [{ da: 'Foldet mål', en: 'Folded size' }, '87 × 74 × 40 cm'],
          [{ da: 'Akselafstand', en: 'Wheelbase' }, '975 mm']
        ] }
      ],
      inBox: {
        da: ['Fiido X', 'Skærme', 'Pedaler', 'Støtteben', 'Oplader', 'Gaffelnøgle og unbrakonøgle', 'Brugsmanual'],
        en: ['Fiido X', 'Fenders', 'Pedals', 'Kickstand', 'Charger', 'Open spanner and Allen key', 'User manual']
      },
      data: { motorW: 250, torque: 32, batteryWh: 417.6, rangeKm: 130, weightKg: 19.8, maxLoadKg: 120, wheelIn: 20, tyreIn: 1.95, gears: 7, chargeH: null, riderCm: [155, 195], fold: true, suspension: 'front', brakes: 'disc' },
      compare: {
        motor: '250W · 32 Nm', battery: '417,6 Wh', range: { da: 'op til 130 km', en: 'up to 130 km' },
        weight: '19,8 kg', tyres: '20 × 1,95"', suspension: { da: 'Forgaffel', en: 'Front fork' }, fold: true,
        brakes: { da: 'Skive', en: 'Disc' }, gears: 'Shimano 7', sensor: { da: 'Moment', en: 'Torque' }
      },
      source: 'https://eu.fiido.com/products/fiido-x-folding-electric-bike'
    },

    /* ─────────────────────────── Fiido M1 Pro ─────────────────────────── */
    {
      slug: 'fiido-m1-pro',
      brand: 'Fiido',
      name: 'Fiido M1 Pro',
      model: 'M1 Pro',
      category: 'folding',
      stock: 10,
      stage: '1 / 1',
      cardScale: 0.94,
      menuScale: 1.12,
      cardImages: ['01', '03'],
      prices: { EUR: 1199, DKK: 8999, SEK: 13499, PLN: 5299, USD: 1299 },
      campaignPrices: { EUR: 1099, DKK: 8199, SEK: 12299, PLN: 4899, USD: 1199 },
      tagline: {
        da: 'Foldbar fatbike med fuld affjedring, momentsensor og kun 26,8 kg.',
        en: 'Folding fat bike with full suspension, a torque sensor and only 26.8 kg.'
      },
      cardSpecs: { da: '26,8 kg · momentsensor · op til 88 km', en: '26.8 kg · torque sensor · up to 88 km' },
      keySpecs: [
        { v: '26,8 kg', l: { da: 'Inkl. batteri', en: 'Incl. battery' } },
        { v: '88 km', l: { da: 'Maks. rækkevidde*', en: 'Max. range*' } },
        { v: '50 Nm', l: { da: 'Moment', en: 'Torque' } },
        { v: 'IP54', l: { da: 'Vandtæt', en: 'Water resistant' } }
      ],
      keyNote: { da: '*Ifølge Fiido. Rækkevidden afhænger af vægt, terræn, vind og temperatur.', en: '*According to Fiido. Range depends on weight, terrain, wind and temperature.' },
      options: [],
      images: imgs(['01:s', '02:l', '03:s', '04:s', '05:l', '06:l', '07:d', '08:d', '09:d', '10:i']),
      highlights: [
        { k: '26,8 kg', t: { da: 'Let til en fatbike', en: 'Light for a fat bike' },
          d: { da: 'Kun 26,8 kg med batteri og 23,7 kg uden. Den er til at løfte op i bilen eller ned ad trappen.', en: 'Only 26.8 kg with the battery and 23.7 kg without. Easy to lift into a car or down the stairs.' } },
        { k: { da: 'Momentsensor', en: 'Torque sensor' }, t: { da: 'Naturlig assistance', en: 'Natural assistance' },
          d: { da: '250W-motor med 50 Nm, der følger dit pedaltryk. Den vedligeholdelsesfri nav-konstruktion har ingen eger, der kan knække.', en: '250W motor with 50 Nm that follows your pedal pressure. The maintenance-free hub design has no spokes to break.' } },
        { k: '556,8 Wh', t: { da: 'Aftageligt batteri', en: 'Removable battery' },
          d: { da: 'Tag batteriet med ind og lad det op. Det rækker op til 88 km ifølge Fiido.', en: 'Take the battery inside to charge. It gives up to 88 km according to Fiido.' } },
        { k: { da: 'For + bag', en: 'Front + rear' }, t: { da: 'Fuld affjedring', en: 'Full suspension' },
          d: { da: 'Forgaffel med 80 mm vandring og bagdæmper, plus 20 × 4,0" fatbike-dæk til grus, sand og sne.', en: 'Front fork with 80 mm of travel and a rear shock, plus 20 × 4.0" fat tyres for gravel, sand and snow.' } },
        { k: { da: 'Hydraulisk', en: 'Hydraulic' }, t: { da: 'Skivebremser', en: 'Disc brakes' },
          d: { da: 'Hydrauliske skivebremser stopper præcist og sikkert, også med fuld last.', en: 'Hydraulic disc brakes stop precisely and safely, even fully loaded.' } },
        { k: 'IP54', t: { da: 'Til dansk vejr', en: 'Made for wet weather' },
          d: { da: 'Hele cyklen er IP54-klassificeret, og den er certificeret efter EN 15194.', en: 'The whole bike is rated IP54, and it is certified to EN 15194.' } }
      ],
      description: {
        da: [
          'Fiido M1 Pro er en foldbar fatbike, der vejer langt mindre, end den ser ud til. Med batteri vejer den 26,8 kg, og stellet kan foldes, så den passer i bagagerummet.',
          'Motoren på 250W giver 50 Nm og styres af en momentsensor, så assistancen føles naturlig. Det aftagelige batteri på 556,8 Wh giver op til 88 km. Forgaffel med 80 mm vandring, bagdæmper, 20 × 4,0" dæk, 7 gear og hydrauliske skivebremser gør den klar til både by og terræn. Hele cyklen er IP54-klassificeret og certificeret efter EN 15194.'
        ],
        en: [
          'The Fiido M1 Pro is a folding fat bike that weighs far less than it looks. With the battery it weighs 26.8 kg, and the frame folds so it fits in a car boot.',
          'The 250W motor delivers 50 Nm and is controlled by a torque sensor, so the assistance feels natural. The removable 556.8 Wh battery gives up to 88 km. A fork with 80 mm of travel, a rear shock, 20 × 4.0" tyres, 7 gears and hydraulic disc brakes make it ready for town and trail. The whole bike is rated IP54 and certified to EN 15194.'
        ]
      },
      specs: [
        { g: { da: 'Motor og batteri', en: 'Motor and battery' }, rows: [
          [{ da: 'Motor', en: 'Motor' }, { da: '250W navmotor', en: '250W hub motor' }],
          [{ da: 'Moment', en: 'Torque' }, '50 Nm'],
          [{ da: 'Sensor', en: 'Sensor' }, { da: 'Momentsensor', en: 'Torque sensor' }],
          [{ da: 'Batteri', en: 'Battery' }, { da: '556,8 Wh, aftageligt', en: '556.8 Wh, removable' }],
          [{ da: 'Rækkevidde', en: 'Range' }, { da: 'Op til 88 km (ifølge Fiido)', en: 'Up to 88 km (according to Fiido)' }]
        ] },
        { g: { da: 'Stel og komponenter', en: 'Frame and components' }, rows: [
          [{ da: 'Stel', en: 'Frame' }, { da: 'Foldbart', en: 'Folding' }],
          [{ da: 'Affjedring', en: 'Suspension' }, { da: 'Forgaffel med 80 mm vandring og bagdæmper', en: 'Front fork with 80 mm travel and rear shock' }],
          [{ da: 'Dæk', en: 'Tyres' }, { da: '20 × 4,0" fatbike', en: '20 × 4.0" fat tyres' }],
          [{ da: 'Gear', en: 'Gears' }, { da: '7 gear', en: '7-speed' }],
          [{ da: 'Bremser', en: 'Brakes' }, { da: 'Hydrauliske skivebremser', en: 'Hydraulic disc brakes' }],
          [{ da: 'Vandtæthed', en: 'Water resistance' }, { da: 'IP54 (hele cyklen)', en: 'IP54 (whole bike)' }],
          [{ da: 'Certificering', en: 'Certification' }, 'EN 15194 · CE · UN38.3'],
          [{ da: 'Udgave', en: 'Version' }, { da: 'Classic eller New (med bagagebærer og baglygte). Fiido leverer én af dem.', en: 'Classic or New (with rear rack and tail light). Fiido supplies one of them.' }]
        ] },
        { g: { da: 'Mål og vægt', en: 'Size and weight' }, rows: [
          [{ da: 'Vægt', en: 'Weight' }, { da: '26,8 kg med batteri · 23,7 kg uden', en: '26.8 kg with battery · 23.7 kg without' }],
          [{ da: 'Maks. belastning', en: 'Max. load' }, '120 kg'],
          [{ da: 'Rytterhøjde', en: 'Rider height' }, '155–200 cm']
        ] }
      ],
      inBox: {
        da: ['Fiido M1 Pro', 'Forlygte', 'Skærm', 'Støtteben', 'Oplader', 'Lynkobling til forhjulet', 'Nøgler', 'Gaffelnøgle og unbrakonøgle', 'Bagreflektor', 'Brugsmanual'],
        en: ['Fiido M1 Pro', 'Headlight', 'Fender', 'Kickstand', 'Charger', 'Front wheel quick release', 'Keys', 'Open spanner and Allen key', 'Rear reflector', 'User manual']
      },
      data: { motorW: 250, torque: 50, batteryWh: 556.8, rangeKm: 88, weightKg: 26.8, maxLoadKg: 120, wheelIn: 20, tyreIn: 4.0, gears: 7, chargeH: null, riderCm: [155, 200], fold: true, suspension: 'full', brakes: 'hydraulic' },
      compare: {
        motor: '250W · 50 Nm', battery: '556,8 Wh', range: { da: 'op til 88 km', en: 'up to 88 km' },
        weight: '26,8 kg', tyres: '20 × 4,0"', suspension: { da: 'Fuld', en: 'Full' }, fold: true,
        brakes: { da: 'Hydr. skive', en: 'Hydr. disc' }, gears: '7', sensor: { da: 'Moment', en: 'Torque' }
      },
      source: 'https://eu.fiido.com/products/fiido-m1-pro-fat-tire-electric-bike'
    },

    /* ─────────────────────────── Himiway D5 2.0 ─────────────────────────── */
    {
      slug: 'himiway-d5-2',
      brand: 'Himiway',
      name: 'Himiway D5 2.0',
      model: 'D5 2.0 · Zebra',
      category: 'allterrain',
      stock: 10,
      stage: '4 / 3',
      cardScale: 1,
      menuScale: 0.89,
      cardImages: ['01', '02'],
      prices: { EUR: 2599, DKK: 19399, SEK: 29199, PLN: 11599, USD: 2799 },
      campaignPrices: { EUR: 2499, DKK: 18699, SEK: 28099, PLN: 11099, USD: 2699 },
      tagline: {
        da: 'Fuldaffjedret 26" fatbike med 90 Nm, Maxxis-dæk og hydrauliske Tektro-bremser.',
        en: 'Full-suspension 26" fat bike with 90 Nm, Maxxis tyres and hydraulic Tektro brakes.'
      },
      cardSpecs: { da: '90 Nm · fuld affjedring · 26" Maxxis', en: '90 Nm · full suspension · 26" Maxxis' },
      keySpecs: [
        { v: '90 Nm', l: { da: 'Moment', en: 'Torque' } },
        { v: '720 Wh', l: { da: 'Samsung/LG-celler', en: 'Samsung/LG cells' } },
        { v: '26 × 4,0"', l: { da: 'Maxxis Minion', en: 'Maxxis Minion' } },
        { v: '200 kg', l: { da: 'Maks. belastning', en: 'Max. load' } }
      ],
      keyNote: { da: 'Rækkevidde ca. 60–80 km afhængigt af vej og kørestil.', en: 'Range approx. 60–80 km depending on road and riding style.' },
      options: [
        {
          id: 'color', label: { da: 'Farve', en: 'Colour' },
          values: [
            { id: 'blue', label: { da: 'Mat blå', en: 'Matte Blue' }, swatch: '#4A5677' },
            { id: 'grey', label: { da: 'Mat grå', en: 'Matte Grey' }, swatch: '#7D7D86' },
            { id: 'lightgrey', label: { da: 'Lysegrå', en: 'Light Grey' }, swatch: '#BEBDC3' },
            { id: 'teal', label: { da: 'Mat teal', en: 'Matte Teal' }, swatch: '#3D4950' }
          ]
        }
      ],
      images: imgs(['01:s:blue', '02:s:blue', '03:s:blue', '04:s:blue', '05:l', '06:l', '07:l', '08:s:grey', '09:s:grey', '10:s:grey', '11:s:grey',
        '12:s:lightgrey', '13:s:lightgrey', '14:s:lightgrey', '15:s:lightgrey', '16:s:teal', '17:s:teal', '18:s:teal', '19:s:teal']),
      highlights: [
        { k: '90 Nm', t: { da: 'Himiways stærkeste', en: 'Himiway\'s strongest' },
          d: { da: 'Navmotor (48V, 250W) med 90 Nm, Annada-controller og omskiftelig moment- eller kadencesensor.', en: 'Hub motor (48V, 250W) with 90 Nm, Annada controller and switchable torque or cadence sensing.' } },
        { k: { da: 'Fuld', en: 'Full' }, t: { da: 'Fuld affjedring', en: 'Full suspension' },
          d: { da: 'Fuldaffjedret stel og RST hydraulisk forgaffel med 100 mm vandring, lockout og justerbar rebound.', en: 'Full-suspension frame and RST hydraulic fork with 100 mm travel, lockout and adjustable rebound.' } },
        { k: 'Maxxis', t: { da: 'Minion FBF/FBR 26 × 4,0"', en: 'Minion FBF/FBR 26 × 4.0"' },
          d: { da: 'Tubeless-klare Maxxis-dæk med dybt profil til mudder, sten og grus.', en: 'Tubeless-ready Maxxis tyres with a deep tread for mud, rock and gravel.' } },
        { k: '203 / 180', t: { da: 'Hydrauliske Tektro', en: 'Hydraulic Tektro' },
          d: { da: 'Tektro hydrauliske skivebremser med 203 mm skive for og 180 mm bag. Bremsegrebene slår motoren fra.', en: 'Tektro hydraulic disc brakes with 203 mm front and 180 mm rear rotors. The levers cut motor power.' } },
        { k: '720 Wh', t: { da: 'Samsung/LG 21700', en: 'Samsung/LG 21700' },
          d: { da: '48V 15Ah-batteri (IPX6) med 2A-hurtiglader. Ca. 60–80 km rækkevidde.', en: '48V 15Ah battery (IPX6) with a 2A fast charger. Approx. 60–80 km of range.' } },
        { k: '3,5"', t: { da: 'Farvedisplay med Bluetooth', en: 'Colour display with Bluetooth' },
          d: { da: 'Lyst 3,5" farvedisplay, 120 lux forlygte og baglygte med bremselys og blinklys.', en: 'Bright 3.5" colour display, 120 lux headlight and tail light with brake light and indicators.' } }
      ],
      description: {
        da: [
          'Himiway D5 2.0 er den nyeste udgave af Himiways kendte Zebra og er vores valg, når terrænet bliver hårdt. Den har fuldaffjedret stel, RST hydraulisk forgaffel med lockout og 26 × 4,0" Maxxis Minion-dæk, der er klar til tubeless.',
          'Navmotoren giver 90 Nm, og du kan skifte mellem moment- og kadencesensor efter humør. Med Tektro hydrauliske bremser (203/180 mm), Shimano 8 gear, et 720 Wh-batteri med Samsung/LG-celler og 200 kg maks. belastning er den bygget til at bære meget og køre langt.'
        ],
        en: [
          'The Himiway D5 2.0 is the newest version of Himiway\'s well-known Zebra, and it is our pick for rough terrain. It has a full-suspension frame, an RST hydraulic fork with lockout and tubeless-ready 26 × 4.0" Maxxis Minion tyres.',
          'The hub motor delivers 90 Nm, and you can switch between torque and cadence sensing. With Tektro hydraulic brakes (203/180 mm), Shimano 8-speed, a 720 Wh battery with Samsung/LG cells and a 200 kg max. load, it is built to carry a lot and ride far.'
        ]
      },
      specs: [
        { g: { da: 'Motor og batteri', en: 'Motor and battery' }, rows: [
          [{ da: 'Motor', en: 'Motor' }, { da: '48V 250W bagnavmotor (R530)', en: '48V 250W rear hub motor (R530)' }],
          [{ da: 'Moment', en: 'Torque' }, '90 Nm'],
          [{ da: 'Sensor', en: 'Sensor' }, { da: 'Moment / kadence (omskiftelig)', en: 'Torque / cadence (switchable)' }],
          [{ da: 'Pedalassistance', en: 'Pedal assist' }, { da: 'Automatisk + 5 PAS-niveauer · gåhjælp 3–6 km/t', en: 'Automatic + 5 PAS levels · walk assist 3–6 km/h' }],
          [{ da: 'Topfart (assistance)', en: 'Top assisted speed' }, { da: '25 km/t', en: '25 km/h' }],
          [{ da: 'Batteri', en: 'Battery' }, { da: '48V 15Ah (720 Wh), Samsung/LG 21700-celler, IPX6', en: '48V 15Ah (720 Wh), Samsung/LG 21700 cells, IPX6' }],
          [{ da: 'Rækkevidde', en: 'Range' }, { da: 'Ca. 60–80 km', en: 'Approx. 60–80 km' }],
          [{ da: 'Oplader', en: 'Charger' }, { da: '48V 2A hurtiglader', en: '48V 2A fast charger' }],
          [{ da: 'Display', en: 'Display' }, { da: '3,5" farvedisplay med Bluetooth', en: '3.5" colour display with Bluetooth' }]
        ] },
        { g: { da: 'Stel og komponenter', en: 'Frame and components' }, rows: [
          [{ da: 'Stel', en: 'Frame' }, { da: '6061 aluminium, fuldaffjedret', en: '6061 aluminium, full suspension' }],
          [{ da: 'Forgaffel', en: 'Fork' }, { da: 'RST hydraulisk, 100 mm vandring, lockout, justerbar rebound', en: 'RST hydraulic, 100 mm travel, lockout, adjustable rebound' }],
          [{ da: 'Dæk', en: 'Tyres' }, { da: 'Maxxis Minion FBF/FBR 26 × 4,0", tubeless-klar', en: 'Maxxis Minion FBF/FBR 26 × 4.0", tubeless-ready' }],
          [{ da: 'Gear', en: 'Gears' }, { da: 'Shimano 8 gear, 11–42T', en: 'Shimano 8-speed, 11–42T' }],
          [{ da: 'Bremser', en: 'Brakes' }, { da: 'Tektro hydrauliske skivebremser, 203 mm for / 180 mm bag', en: 'Tektro hydraulic disc brakes, 203 mm front / 180 mm rear' }],
          [{ da: 'Lys', en: 'Lights' }, { da: '120 lux LED-forlygte · baglygte med bremselys og blinklys', en: '120 lux LED headlight · tail light with brake light and indicators' }],
          [{ da: 'Vandtæthed', en: 'Water resistance' }, { da: 'IPX5 (cykel) · IPX6 (batteri)', en: 'IPX5 (bike) · IPX6 (battery)' }]
        ] },
        { g: { da: 'Mål og vægt', en: 'Size and weight' }, rows: [
          [{ da: 'Vægt', en: 'Weight' }, { da: '42 kg inkl. batteri', en: '42 kg incl. battery' }],
          [{ da: 'Maks. belastning', en: 'Max. load' }, '200 kg'],
          [{ da: 'Bagagebærer', en: 'Rear rack' }, { da: 'Maks. 27 kg (MIK HD-kompatibel)', en: 'Max. 27 kg (MIK HD compatible)' }],
          [{ da: 'Rytterhøjde', en: 'Rider height' }, '155–196 cm'],
          [{ da: 'Farver', en: 'Colours' }, { da: 'Mat blå, mat grå, lysegrå, mat teal', en: 'Matte blue, matte grey, light grey, matte teal' }]
        ] }
      ],
      inBox: {
        da: ['Himiway D5 2.0', 'Bagagebærer', 'Skærmsæt', '16-i-1 multiværktøj', 'Oplader', 'Brugsmanual'],
        en: ['Himiway D5 2.0', 'Rear rack', 'Fender set', '16-in-1 multi-tool', 'Charger', 'User manual']
      },
      data: { motorW: 250, torque: 90, batteryWh: 720, rangeKm: 80, rangeKmMin: 60, weightKg: 42, maxLoadKg: 200, wheelIn: 26, tyreIn: 4.0, gears: 8, chargeH: null, riderCm: [155, 196], fold: false, suspension: 'full', brakes: 'hydraulic' },
      compare: {
        motor: '250W · 90 Nm', battery: '720 Wh', range: { da: 'ca. 60–80 km', en: 'approx. 60–80 km' },
        weight: '42 kg', tyres: '26 × 4,0"', suspension: { da: 'Fuld', en: 'Full' }, fold: false,
        brakes: { da: 'Hydr. skive', en: 'Hydr. disc' }, gears: 'Shimano 8', sensor: { da: 'Moment/kadence', en: 'Torque/cadence' }
      },
      source: 'https://himiwaybike.de/products/himiway-d5'
    },

    /* ─────────────────────────── Himiway D7 ─────────────────────────── */
    {
      slug: 'himiway-d7',
      brand: 'Himiway',
      name: 'Himiway D7',
      model: 'D7 · Cobra',
      category: 'allterrain',
      stock: 10,
      stage: '4 / 3',
      cardScale: 1,
      menuScale: 0.96,
      cardImages: ['01', '03'],
      prices: { EUR: 3099, DKK: 23199, SEK: 34799, PLN: 13799, USD: 3349 },
      campaignPrices: { EUR: 2999, DKK: 22399, SEK: 33699, PLN: 13299, USD: 3249 },
      tagline: {
        da: 'Fuldaffjedret fatbike til skov, sne og sand. 86 Nm, 960 Wh og 26 × 4,5" dæk.',
        en: 'Full-suspension fat bike for forest, snow and sand. 86 Nm, 960 Wh and 26 × 4.5" tyres.'
      },
      cardSpecs: { da: '86 Nm · 960 Wh · op til 125 km', en: '86 Nm · 960 Wh · up to 125 km' },
      keySpecs: [
        { v: '86 Nm', l: { da: 'Moment', en: 'Torque' } },
        { v: '125 km', l: { da: 'Maks. rækkevidde*', en: 'Max. range*' } },
        { v: '960 Wh', l: { da: 'Samsung/LG-batteri', en: 'Samsung/LG battery' } },
        { v: '181 kg', l: { da: 'Maks. belastning', en: 'Max. load' } }
      ],
      keyNote: { da: '*Himiway oplyser 95–125 km med pedalassistance. Rækkevidden afhænger af vægt, terræn, vind og temperatur.', en: '*Himiway states 95–125 km with pedal assist. Range depends on weight, terrain, wind and temperature.' },
      options: [],
      images: imgs(['01:s', '02:l', '03:s', '04:s', '05:s', '06:l', '07:l']),
      highlights: [
        { k: '86 Nm', t: { da: 'Kraft til terræn', en: 'Power for the rough stuff' },
          d: { da: 'Børsteløs 250W-gearnavmotor med 86 Nm og FOC-styring. Den trækker roligt op ad stejle skovstier.', en: 'Brushless 250W geared hub motor with 86 Nm and FOC control. It pulls steadily up steep forest trails.' } },
        { k: { da: 'Firleddet', en: 'Four-bar' }, t: { da: 'Fuld affjedring', en: 'Full suspension' },
          d: { da: 'Firleddet bagaffjedring med DNM-dæmper og en affjedret forgaffel med lockout og returdæmpning.', en: 'Four-bar linkage rear suspension with a DNM shock, and a suspension fork with lockout and rebound adjustment.' } },
        { k: '960 Wh', t: { da: 'Op til 125 km', en: 'Up to 125 km' },
          d: { da: '48V 20Ah-batteri med Samsung/LG-celler. Det beholder 80 % af kapaciteten efter 1000 opladninger.', en: '48V 20Ah battery with Samsung/LG cells. It keeps 80% of its capacity after 1000 charges.' } },
        { k: '26 × 4,5"', t: { da: 'Superbrede dæk', en: 'Extra-wide tyres' },
          d: { da: 'Kenda-dæk i 26 × 4,5" med reflekterende sider. De flyder oven på sne, sand og mudder.', en: 'Kenda 26 × 4.5" tyres with reflective sidewalls. They float over snow, sand and mud.' } },
        { k: { da: 'Momentsensor', en: 'Torque sensor' }, t: { da: 'Naturlig assistance', en: 'Natural assistance' },
          d: { da: 'Moment-, hastigheds- og bremsesensor giver jævn kraft, der følger dit pedaltryk.', en: 'Torque, speed and brake sensors give smooth power that follows your pedal pressure.' } },
        { k: '181 kg', t: { da: 'Bærer meget', en: 'Carries a lot' },
          d: { da: 'Maks. belastning på 181 kg, Shimano Acera 8 gear og hydrauliske Tektro-bremser.', en: 'Max. load of 181 kg, Shimano Acera 8-speed and Tektro hydraulic brakes.' } }
      ],
      description: {
        da: [
          'Himiway D7 (tidligere kendt som Cobra) er en fuldaffjedret fatbike til steder, hvor almindelige cykler giver op: skovstier, sne, sand og mudder. Himiway kalder den en jagtcykel, fordi den kører stille og kan bære meget udstyr.',
          'Motoren yder 250W med 86 Nm, og momentsensoren gør kraften jævn. Batteriet på 960 Wh med Samsung/LG-celler giver 95–125 km. Firleddet bagaffjedring, affjedret forgaffel, 26 × 4,5" Kenda-dæk, Shimano Acera 8 gear og hydrauliske Tektro-bremser er bygget til hårdt terræn. Den bærer op til 181 kg.'
        ],
        en: [
          'The Himiway D7 (formerly known as the Cobra) is a full-suspension fat bike for places where normal bikes give up: forest trails, snow, sand and mud. Himiway calls it a hunting bike because it rides quietly and carries a lot of gear.',
          'The motor is rated at 250W with 86 Nm, and the torque sensor keeps the power smooth. The 960 Wh battery with Samsung/LG cells gives 95–125 km. Four-bar rear suspension, a suspension fork, 26 × 4.5" Kenda tyres, Shimano Acera 8-speed and Tektro hydraulic brakes are built for rough ground. It carries up to 181 kg.'
        ]
      },
      specs: [
        { g: { da: 'Motor og batteri', en: 'Motor and battery' }, rows: [
          [{ da: 'Motor', en: 'Motor' }, { da: '48V 250W børsteløs gearnavmotor (FOC)', en: '48V 250W brushless geared hub motor (FOC)' }],
          [{ da: 'Moment', en: 'Torque' }, '86 Nm'],
          [{ da: 'Sensor', en: 'Sensor' }, { da: 'Moment-, hastigheds- og bremsesensor', en: 'Torque, speed and brake sensors' }],
          [{ da: 'Batteri', en: 'Battery' }, { da: '48V 20Ah (960 Wh), Samsung/LG-celler', en: '48V 20Ah (960 Wh), Samsung/LG cells' }],
          [{ da: 'Rækkevidde', en: 'Range' }, { da: '95–125 km med pedalassistance', en: '95–125 km with pedal assist' }],
          [{ da: 'Oplader', en: 'Charger' }, '3 A'],
          [{ da: 'Display', en: 'Display' }, { da: 'LCD med USB-opladning', en: 'LCD with USB charging' }],
          [{ da: 'Lys', en: 'Lights' }, { da: '48V LED-forlygte og baglygte', en: '48V LED headlight and tail light' }]
        ] },
        { g: { da: 'Stel og komponenter', en: 'Frame and components' }, rows: [
          [{ da: 'Stel', en: 'Frame' }, { da: '6061 aluminium med firleddet bagaffjedring', en: '6061 aluminium with four-bar linkage rear suspension' }],
          [{ da: 'Forgaffel', en: 'Fork' }, { da: 'Omvendt affjedret gaffel med lockout og returdæmpning', en: 'Inverted suspension fork with lockout and rebound adjustment' }],
          [{ da: 'Bagdæmper', en: 'Rear shock' }, 'DNM A0-38RC (190 × 45 mm)'],
          [{ da: 'Dæk', en: 'Tyres' }, { da: 'Kenda 26 × 4,5"', en: 'Kenda 26 × 4.5"' }],
          [{ da: 'Gear', en: 'Gears' }, { da: 'Shimano Acera 8 gear (11–34T)', en: 'Shimano Acera 8-speed (11–34T)' }],
          [{ da: 'Bremser', en: 'Brakes' }, { da: 'Hydrauliske Tektro-skivebremser', en: 'Tektro hydraulic disc brakes' }],
          [{ da: 'Sadel', en: 'Saddle' }, 'Selle Royal']
        ] },
        { g: { da: 'Mål og vægt', en: 'Size and weight' }, rows: [
          [{ da: 'Vægt', en: 'Weight' }, { da: '40 kg · ca. 35 kg uden batteri', en: '40 kg · approx. 35 kg without battery' }],
          [{ da: 'Maks. belastning', en: 'Max. load' }, '181 kg'],
          [{ da: 'Rytterhøjde', en: 'Rider height' }, '160–195 cm'],
          [{ da: 'Længde · akselafstand', en: 'Length · wheelbase' }, '209,8 cm · 129,7 cm']
        ] }
      ],
      inBox: null,
      data: { motorW: 250, torque: 86, batteryWh: 960, rangeKm: 125, rangeKmMin: 95, weightKg: 40, maxLoadKg: 181, wheelIn: 26, tyreIn: 4.5, gears: 8, chargeH: null, riderCm: [160, 195], fold: false, suspension: 'full', brakes: 'hydraulic' },
      compare: {
        motor: '250W · 86 Nm', battery: '960 Wh', range: { da: '95–125 km', en: '95–125 km' },
        weight: '40 kg', tyres: '26 × 4,5"', suspension: { da: 'Fuld', en: 'Full' }, fold: false,
        brakes: { da: 'Hydr. skive', en: 'Hydr. disc' }, gears: 'Shimano 8', sensor: { da: 'Moment', en: 'Torque' }
      },
      source: 'https://himiwaybike.de/products/himiway-elektrisches-mountain-bike'
    }
  ];

  var categories = {
    moped: { da: 'Moped-stil', en: 'Moped style' },
    folding: { da: 'Foldbar fatbike', en: 'Folding fat bike' },
    city: { da: 'Foldbar bycykel', en: 'Folding city bike' },
    allterrain: { da: 'Alt-terræn', en: 'All-terrain' }
  };

  // EU-27 (ISO 3166-1 alpha-2). We only ship to these countries.
  var euCountries = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];

  var currencies = ['EUR', 'DKK', 'SEK', 'PLN', 'USD'];

  // Christmas sale (julesalg). Until "ends", products with campaignPrices are
  // sold at that price; afterwards the normal "prices" apply automatically. The
  // website and the payment server both use this, so they always agree.
  // To run a new sale later: give it a new id and end date (Danish time).
  var campaign = {
    id: 'jul-2026',
    name: { da: 'Julesalg', en: 'Christmas sale' },
    starts: '2026-12-05T00:00:00+01:00', ends: '2026-12-24T23:59:59+01:00'   // Thursday 24 December 2026, 23:59 Danish time
  };
  function now(at) { return at ? new Date(at) : new Date(); }
  function campaignActive(at) { return now(at).getTime() <= new Date(campaign.ends).getTime(); }

  // The option values that change the price (e.g. M20 dual battery)
  function chosenValue(product, selection) {
    var hit = null;
    (product.options || []).forEach(function (opt) {
      var chosen = selection && selection[opt.id];
      opt.values.forEach(function (v) { if (v.id === chosen && v.prices) hit = v; });
    });
    return hit;
  }

  // Full-size width and height of every bike photo, and whether a 2400 px file exists.
  // The site uses these to tell browsers the true width of each file (srcset).
  var dims = {
    'engwe-engine-pro-2': { '01': [2048, 2853, 1], '02': [2048, 2853, 1], '03': [2048, 2853, 1], '04': [2048, 2853, 1], '05': [2048, 2853, 1], '06': [2048, 2853, 1], '07': [2048, 2853, 1], '08': [2048, 2853, 1], '09': [2048, 2853, 1] },
    'engwe-engine-x': { '01': [2048, 2853, 1], '02': [2048, 2853, 1], '03': [2048, 2853, 1], '04': [2048, 2853, 1], '05': [2048, 2853, 1], '06': [2048, 2853, 1], '07': [2048, 2853, 1], '08': [2048, 2853, 1], '09': [2048, 2853, 1], '10': [2048, 2853, 1] },
    'engwe-ep-2-3-boost': { '01': [2048, 2853, 1], '02': [2048, 2853, 1], '03': [2048, 2853, 1], '04': [2048, 2853, 1], '05': [2048, 2853, 1], '06': [2048, 2853, 1], '07': [2048, 2853, 1], '08': [2048, 2853, 1], '09': [2048, 2853, 1], '10': [2048, 2853, 1] },
    'engwe-ep-2-boost': { '01': [2048, 2853, 1], '02': [2048, 2853, 1], '03': [2048, 2853, 1], '04': [2048, 2853, 1], '05': [2048, 2853, 1], '06': [2048, 2853, 1], '07': [2048, 2853, 1], '08': [2048, 2853, 1], '09': [2048, 2853, 1], '10': [2048, 2853, 1], '11': [2048, 2853, 1], '12': [2048, 2853, 1], '13': [2048, 2853, 1], '14': [2048, 2853, 1], '15': [2048, 2853, 1], '16': [2048, 2853, 1], '17': [2048, 2853, 1], '18': [2048, 2853, 1], '19': [2048, 2853, 1], '20': [2048, 2853, 1] },
    'engwe-m1': { '01': [2048, 2853, 1], '02': [2048, 2853, 1], '03': [2048, 2853, 1], '04': [2048, 2853, 1], '05': [2048, 2853, 1], '06': [2048, 2853, 1], '07': [2048, 2853, 1], '08': [2048, 2853, 1], '09': [2048, 2853, 1], '10': [2048, 2853, 1], '11': [2048, 2853, 1], '12': [2048, 2853, 1], '13': [2048, 2853, 1], '14': [2048, 2853, 1], '15': [2048, 2853, 1], '16': [2048, 2853, 1], '17': [2048, 2853, 1], '18': [2048, 2853, 1], '19': [2048, 2853, 1], '20': [2048, 2853, 1], '21': [2048, 2853, 1], '22': [2048, 2853, 1] },
    'engwe-m20': { '01': [2048, 2853, 1], '02': [2048, 2853, 1], '03': [2048, 2853, 1], '04': [2048, 2853, 1], '05': [2048, 2853, 1], '06': [2048, 2853, 1], '07': [2048, 2853, 1], '08': [2048, 2853, 1], '09': [2048, 2853, 1], '10': [2048, 2853, 1], '11': [2048, 2853, 1], '12': [2048, 2853, 1], '13': [2048, 2853, 1], '14': [2048, 2853, 1], '15': [2048, 2853, 1], '16': [2048, 2853, 1], '17': [2048, 2853, 1], '18': [2048, 2853, 1], '19': [2048, 2853, 1], '20': [2048, 2853, 1], '21': [2048, 2853, 1], '22': [2048, 2853, 1], '23': [2048, 2853, 1], '24': [2083, 2853, 1] },
    'fiido-m1-pro': { '01': [1000, 1000], '02': [1000, 1000], '03': [1000, 1000], '04': [1000, 1000], '05': [1000, 1000], '06': [1000, 1000], '07': [1000, 1000], '08': [1000, 1000], '09': [1000, 1000], '10': [1000, 1000] },
    'fiido-x': { '01': [1000, 1000], '02': [1000, 1000], '03': [1000, 1000], '04': [1000, 1000], '05': [1000, 1000], '06': [1000, 1000], '07': [1000, 1000], '08': [1000, 1000], '09': [1000, 1000], '10': [1000, 1000] },
    'himiway-d5-2': { '01': [2400, 1800, 1], '02': [2400, 1800, 1], '03': [2400, 1800, 1], '04': [2400, 1800, 1], '05': [2400, 1800, 1], '06': [2400, 1800, 1], '07': [2400, 1800, 1], '08': [2400, 1800, 1], '09': [2400, 1800, 1], '10': [2400, 1800, 1], '11': [2400, 1800, 1], '12': [2400, 1800, 1], '13': [2400, 1800, 1], '14': [2400, 1800, 1], '15': [2400, 1800, 1], '16': [2400, 1800, 1], '17': [2400, 1800, 1], '18': [2400, 1800, 1], '19': [2400, 1800, 1] },
    'himiway-d7': { '01': [1600, 1200], '02': [1200, 900], '03': [1600, 1200], '04': [1600, 1200], '05': [1600, 1200], '06': [1200, 900], '07': [1200, 900] }
  };

  // Each bike cut out of its card photos (transparent background): photo → [width, height] of the largest file.
  // Files: assets/img/bikes/<slug>/cut-<photo>-<width>.webp in 480, 960 and full width (at most 1600)
  var cuts = {
    'engwe-engine-pro-2': { '01': [1561, 1658], '04': [1600, 1188], '05': [1568, 1665], '06': [1600, 1189], '07': [1566, 1663], '08': [1600, 1190] },
    'engwe-engine-x': { '01': [1600, 1666], '03': [1386, 1470], '04': [1600, 1202], '05': [1383, 1593], '06': [1600, 1185], '07': [1600, 1393], '08': [1382, 1592], '09': [1600, 1183], '10': [1600, 1394] },
    'engwe-ep-2-3-boost': { '01': [1600, 1721], '03': [1600, 1225], '04': [1590, 1778], '07': [1600, 1721], '08': [1600, 1225], '09': [1590, 1778] },
    'engwe-ep-2-boost': { '01': [1542, 1711], '03': [1600, 1665], '04': [1600, 1212], '05': [1542, 1711], '10': [1544, 1709], '11': [1600, 1215], '12': [1600, 1665], '13': [1545, 1710], '14': [1542, 1710], '15': [1600, 1665], '16': [1600, 1210], '17': [1542, 1709], '18': [1545, 1712], '19': [1545, 1712] },
    'engwe-m1': { '01': [1600, 1637], '03': [1600, 1114], '04': [1600, 1628], '05': [1451, 1743], '06': [1600, 1636], '07': [1600, 1115], '08': [1600, 1628], '09': [1451, 1743], '11': [1600, 1628], '12': [1600, 1637], '13': [1600, 1114], '14': [1600, 1635], '15': [1600, 1628], '16': [1600, 1115], '17': [1600, 1114], '18': [1600, 1628], '19': [1600, 1635], '20': [1600, 1637], '21': [1600, 1630], '22': [1600, 1114] },
    'engwe-m20': { '01': [1500, 1723], '03': [1600, 1081], '04': [1596, 1551], '05': [1600, 1093], '06': [1589, 1356], '11': [1600, 1553], '12': [1600, 1094], '13': [1600, 1079], '14': [1600, 1552], '15': [1600, 1093], '16': [1600, 1553], '17': [1600, 1094], '18': [1600, 1079], '19': [1600, 1552], '20': [1600, 1093], '21': [1589, 1356], '22': [1600, 1554], '23': [1600, 1093] },
    'fiido-m1-pro': { '01': [945, 609], '03': [818, 816], '04': [673, 935] },
    'fiido-x': { '01': [877, 914], '03': [868, 938], '04': [963, 701], '09': [976, 701] },
    'himiway-d5-2': { '01': [1600, 1229], '02': [1600, 937], '03': [1600, 1298], '04': [1600, 1292], '08': [1600, 1229], '09': [1600, 937], '10': [1600, 1298], '11': [1600, 1292], '12': [1600, 1229], '13': [1600, 937], '14': [1600, 1298], '15': [1600, 1292], '16': [1600, 1228], '17': [1600, 938], '18': [1600, 1297], '19': [1600, 1294] },
    'himiway-d7': { '01': [1127, 782], '03': [1122, 780], '04': [1213, 698], '05': [1202, 653] }
  };

  return {
    products: products,
    dims: dims,
    cuts: cuts,
    categories: categories,
    euCountries: euCountries,
    currencies: currencies,
    campaign: campaign,
    campaignActive: campaignActive,
    bySlug: function (slug) {
      for (var i = 0; i < products.length; i++) if (products[i].slug === slug) return products[i];
      return null;
    },
    // Is this product on campaign right now?
    onCampaign: function (product, at) { return !!product.campaignPrices && campaignActive(at); },
    // The price to pay now for a product + selected options
    priceFor: function (product, selection, at) {
      var v = chosenValue(product, selection), src = v || product;
      return (src.campaignPrices && campaignActive(at)) ? src.campaignPrices : src.prices;
    },
    // The normal price (what it costs after the campaign)
    regularPriceFor: function (product, selection) {
      var v = chosenValue(product, selection);
      return (v || product).prices;
    },
    // Lowest price across options (for "from" prices on cards)
    fromPrice: function (product, at) {
      var active = campaignActive(at);
      var pick = function (x) { return (x.campaignPrices && active) ? x.campaignPrices : x.prices; };
      var min = pick(product), regular = product.prices, multiple = false;
      (product.options || []).forEach(function (opt) {
        opt.values.forEach(function (v) {
          if (v.prices) { multiple = true; if (pick(v).EUR < min.EUR) { min = pick(v); regular = v.prices; } }
        });
      });
      return { prices: min, regular: regular, multiple: multiple, campaign: !!product.campaignPrices && active };
    }
  };
});
