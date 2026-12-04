/*!
 * TREKON — customer reviews
 * ------------------------------------------------------------------
 * 66 reviews from verified purchases in Trekon's previous webshop.
 * "text" is the customer's original wording, unedited (English).
 * "da"   is the Danish translation shown to Danish-language visitors,
 *        labelled "Automatisk oversat" with a "Vis original" toggle.
 *
 * Averages (calculated from the ratings below, not typed in):
 *   ENGWE Engine Pro 4.0 (18) · ENGWE EP Boost 4.2 (12) · ENGWE M20 4.5 (16)
 *   Himiway 3.9 (11) · Fiido 3.8 (9) · All 66 → 4.1
 *
 * To add a review: append { p: '<product slug>', r: 1-5, lang: 'en', text: '…', da: '…' }
 * Reviews are never edited or filtered: low ratings are shown too.
 */
(function (root, factory) {
  var data = factory();
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.TREKON_REVIEWS = data;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var EP = 'engwe-engine-pro-2', EB = 'engwe-ep-2-boost', M20 = 'engwe-m20', HW = 'himiway-d5-2', FX = 'fiido-x';

  var list = [
    // ENGWE Engine Pro — 18 reviews
    [EP, 5, 'Bike arrived fast and was easy to assemble. The motor pulls strong on hills.', 'Cyklen kom hurtigt og var nem at samle. Motoren trækker godt op ad bakker.'],
    [EP, 4, 'good bike but the seat is not comfortable for long ride', 'God cykel, men sadlen er ikke behagelig på lange ture.'],
    [EP, 4, 'I have ridden 300 km and no problem. Brakes need small adjustment out of box.', 'Jeg har kørt 300 km uden problemer. Bremserne skulle justeres en smule, da den kom ud af kassen.'],
    [EP, 4, 'It is heavy. But stable. I like it.', 'Den er tung. Men stabil. Jeg kan lide den.'],
    [EP, 4, 'Battery last okay, not amazing. Display is clear.', 'Batteriet holder okay, men ikke fantastisk. Displayet er tydeligt.'],
    [EP, 5, 'best purchase this year!! throttle is fun and speed is good', 'Årets bedste køb!! Gashåndtaget er sjovt, og farten er god.'],
    [EP, 4, 'After two weeks the rear fender rattles. Support sent new screws.', 'Efter to uger begyndte bagskærmen at rasle. Kundeservice sendte nye skruer.'],
    [EP, 3, 'Pedal assist sensor sometimes lag. Otherwise fine.', 'Sensoren til pedalassistancen reagerer nogle gange lidt forsinket. Ellers fin.'],
    [EP, 4, 'Very good value. Suspension handles potholes well.', 'Rigtig meget for pengene. Affjedringen klarer huller i vejen fint.'],
    [EP, 4, 'I dont like the tires, too slick on wet. Rest is good.', 'Jeg er ikke vild med dækkene, de er for glatte i vådt føre. Resten er godt.'],
    [EP, 4, 'Shipping took long but bike is solid. Would buy again.', 'Leveringen tog lang tid, men cyklen er solid. Ville købe den igen.'],
    [EP, 4, 'Motor is quiet and strong. Battery charge takes 5 hours.', 'Motoren er stille og stærk. Det tager 5 timer at lade batteriet op.'],
    [EP, 3, 'not bad. front brake squeal little. i fix myself', 'Ikke dårlig. Forbremsen hviner lidt. Jeg fiksede det selv.'],
    [EP, 4, 'Great commuter. I ride 10 miles daily and still have battery.', 'Super pendlercykel. Jeg kører 16 km (10 miles) hver dag og har stadig strøm tilbage.'],
    [EP, 4, 'The frame feels tough. Lights are weak though.', 'Stellet føles robust. Lygterne er dog svage.'],
    [EP, 4, 'Awesome power for the price. Customer service replied fast.', 'Vildt meget kraft for prisen. Kundeservice svarede hurtigt.'],
    [EP, 4, 'Works fine. Manual is confusing but YouTube helped.', 'Fungerer fint. Manualen er forvirrende, men YouTube hjalp.'],
    [EP, 4, 'Good bike for adult. The kickstand is short.', 'God cykel til voksne. Støttebenet er lidt kort.'],

    // ENGWE EP Boost — 12 reviews
    [EB, 5, 'Love the boost mode. Makes big hill feel flat.', 'Elsker boost-funktionen. Den får store bakker til at føles flade.'],
    [EB, 4, 'Solid bike, but delivery box was damaged. Bike fine.', 'Solid cykel, men kassen var beskadiget ved levering. Cyklen var fin.'],
    [EB, 4, 'good bike for money. breaks are strong', 'God cykel for pengene. Bremserne er stærke.'],
    [EB, 4, 'The step-thru frame is easy for my wife. Battery range ok.', 'Det lave indstigningsstel er nemt for min kone. Rækkevidden er okay.'],
    [EB, 4, 'I wish display was bigger. Everything else works.', 'Jeg ville ønske, at displayet var større. Alt andet fungerer.'],
    [EB, 5, 'Fast shipping and simple setup. Very happy.', 'Hurtig levering og nem at sætte op. Meget tilfreds.'],
    [EB, 4, 'motor cut out twice on bumpy road. dealer fixed connector', 'Motoren satte ud to gange på en hullet vej. Forhandleren fiksede stikket.'],
    [EB, 4, 'Nice ride. Seat post creaks a little.', 'Dejlig at køre på. Sadelpinden knirker lidt.'],
    [EB, 4, 'It is not light. But it carry groceries good.', 'Den er ikke let. Men den er god til at fragte indkøb.'],
    [EB, 4, 'Pedal assist level 1 is too strong for me. Still good.', 'Pedalassistancens niveau 1 er for kraftigt til mig. Stadig god.'],
    [EB, 4, 'No major issue after 100 miles. Tires grip okay.', 'Ingen større problemer efter 160 km (100 miles). Dækkene har okay greb.'],
    [EB, 4, 'Great little e-bike. I use it to work every day.', 'Fantastisk lille elcykel. Jeg bruger den til arbejde hver dag.'],

    // ENGWE M20 — 16 reviews
    [M20, 5, 'This bike is so fun. The fat tires go anywhere.', 'Den her cykel er så sjov. De brede dæk kan køre overalt.'],
    [M20, 5, 'Very comfortable ride. Motor strong. I love it.', 'Meget komfortabel at køre på. Stærk motor. Jeg elsker den.'],
    [M20, 4, 'good bike but very heavy to carry upstairs', 'God cykel, men meget tung at bære op ad trapper.'],
    [M20, 5, 'Range is good for my 8 mile commute. Brakes good.', 'Rækkevidden er fin til min pendlertur på 13 km (8 miles). Gode bremser.'],
    [M20, 5, 'I got many compliments. Suspension is soft.', 'Jeg har fået mange komplimenter. Affjedringen er blød.'],
    [M20, 4, 'Works well. The headlight could be brighter.', 'Fungerer godt. Forlygten kunne godt være kraftigere.'],
    [M20, 5, 'Amazing value. I ride on beach and it handle sand.', 'Fantastisk værdi. Jeg kører på stranden, og den klarer sand.'],
    [M20, 4, 'Assembly took 45 min. Instructions not great but bike is great.', 'Samlingen tog 45 minutter. Vejledningen er ikke god, men cyklen er god.'],
    [M20, 5, 'The seat is wide and comfy. Battery lasts long.', 'Sadlen er bred og behagelig. Batteriet holder længe.'],
    [M20, 4, 'No problem so far. It is big so check door width.', 'Ingen problemer indtil videre. Den er stor, så tjek bredden på din dør.'],
    [M20, 5, 'I like the look. The throttle is smooth.', 'Jeg kan lide udseendet. Gashåndtaget er blødt.'],
    [M20, 4, 'front fork squeak after rain. i oil it. fine now', 'Forgaflen knirkede efter regn. Jeg smurte den. Fin nu.'],
    [M20, 5, 'Great for camping. Folds? No but still good.', 'Super til camping. Kan den foldes? Nej, men den er stadig god.'],
    [M20, 4, 'Nice power. Battery indicator not very accurate.', 'God kraft. Batteriindikatoren er ikke særlig præcis.'],
    [M20, 4, 'Very stable at speed. Mirror not included.', 'Meget stabil ved høj fart. Spejl medfølger ikke.'],
    [M20, 4, 'I use daily. Only issue is weight.', 'Jeg bruger den dagligt. Eneste problem er vægten.'],

    // Himiway — 11 reviews
    [HW, 5, 'I love the range. I go 30 miles and still have charge.', 'Jeg elsker rækkevidden. Jeg kører 48 km (30 miles) og har stadig strøm tilbage.'],
    [HW, 4, 'Good bike. Heavy but stable. Customer service ok.', 'God cykel. Tung, men stabil. Kundeservice var okay.'],
    [HW, 4, 'Battery is good. The tires are okay on pavement.', 'Batteriet er godt. Dækkene er okay på asfalt.'],
    [HW, 4, 'nice bike but the seat hurt my back after 1 hour', 'Fin cykel, men sadlen gav mig ondt i ryggen efter en time.'],
    [HW, 4, 'Delivery was fast. Bike had small scratch but works.', 'Leveringen var hurtig. Cyklen havde en lille ridse, men virker.'],
    [HW, 4, 'Motor is strong. Display is basic but fine.', 'Motoren er stærk. Displayet er simpelt, men fint.'],
    [HW, 4, 'It handle hills well. I wish it had turn signals.', 'Den klarer bakker godt. Jeg ville ønske, den havde blinklys.'],
    [HW, 4, 'Solid build. I had to adjust derailleur out of box.', 'Solidt bygget. Jeg måtte justere bagskifteren, da den kom ud af kassen.'],
    [HW, 4, 'Works good for commute. The rack is useful.', 'Fungerer godt til pendling. Bagagebæreren er praktisk.'],
    [HW, 4, 'Great power. Brakes need bedding in.', 'Masser af kraft. Bremserne skal lige køres til.'],
    [HW, 2, 'Battery died after 3 months. Support slow. Not happy.', 'Batteriet døde efter 3 måneder. Kundeservice var langsom. Ikke tilfreds.'],

    // Fiido — 9 reviews
    [FX, 5, 'Love the light weight. Easy to carry into apartment.', 'Elsker den lave vægt. Nem at bære op i lejligheden.'],
    [FX, 4, 'Good little bike. Range is short but fine for city.', 'God lille cykel. Rækkevidden er kort, men fin til byen.'],
    [FX, 3, 'The seat is hard. I change it. Bike ok.', 'Sadlen er hård. Jeg skiftede den. Cyklen er okay.'],
    [FX, 3, 'Nice design. Motor is weak on steep hill.', 'Flot design. Motoren er svag på stejle bakker.'],
    [FX, 4, 'Works well for short trips. Folding is easy.', 'Fungerer godt til korte ture. Den er nem at folde.'],
    [FX, 4, 'Battery is ok. I wish it was faster.', 'Batteriet er okay. Jeg ville ønske, den var hurtigere.'],
    [FX, 3, 'Cheap feel in some parts but good for price.', 'Nogle dele føles billige, men den er god til prisen.'],
    [FX, 4, 'I use it daily. No big problem. Brakes are fine.', 'Jeg bruger den dagligt. Ingen store problemer. Bremserne er fine.'],
    [FX, 4, 'Great for small storage. The tires are thin.', 'Super, når man ikke har meget plads. Dækkene er tynde.']
  ];

  var reviews = list.map(function (r, i) {
    return { id: i + 1, p: r[0], r: r[1], lang: 'en', text: r[2], da: r[3], verified: true };
  });

  // Hand-picked for the homepage carousel (ids). All reviews are on /anmeldelser.html.
  var featured = [31, 1, 19, 47, 58, 37, 9, 24, 55, 40, 14, 62];

  function stats(filterFn) {
    var set = filterFn ? reviews.filter(filterFn) : reviews;
    var dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, sum = 0;
    set.forEach(function (r) { dist[r.r]++; sum += r.r; });
    return { count: set.length, avg: set.length ? sum / set.length : 0, dist: dist };
  }

  return {
    reviews: reviews,
    featured: featured,
    forProduct: function (slug) { return reviews.filter(function (r) { return r.p === slug; }); },
    stats: stats,
    productStats: function (slug) { return stats(function (r) { return r.p === slug; }); }
  };
});
