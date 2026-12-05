/*!
 * TREKON — page renderers (home, shop, product, reviews, about, support)
 */
(function () {
  'use strict';
  var T = window.Trekon, CAT = T.cat, REV = T.rev, CFG = T.cfg;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var main = function () { return document.getElementById('main'); };
  // Replace <main> with a fresh element so old event listeners never pile up on re-render
  function setMain(html) {
    var m = main(), f = m.cloneNode(false);
    f.innerHTML = html;
    m.parentNode.replaceChild(f, m);
    return f;
  }

  function sectionHead(title, text, side) {
    return '<div class="section-head reveal"><div class="section-head__title"><h2 class="h2">' + title + '</h2>' + (text ? '<p>' + text + '</p>' : '') + '</div>' + (side || '') + '</div>';
  }
  var shipTime = function () { return T.L(CFG.shipping.deliveryTime); };
  var overall = function () { return REV.stats(); };

  /* Filters used on home + shop */
  var FILTERS = [
    { id: 'all', key: 'filter.all', test: function () { return true; } },
    { id: 'fat', key: 'filter.fat', test: function (p) { return p.data.tyreIn >= 3.5; } },
    { id: 'fold', key: 'filter.fold', test: function (p) { return p.compare.fold; } },
    { id: 'full', key: 'filter.full', test: function (p) { return p.compare.suspension.en === 'Full'; } },
    // From the menu (same tests as its types); a chip only shows while one of these is on
    { id: 'moped', key: 'filter.moped', menuOnly: true, test: function (p) { return p.category === 'moped'; } },
    { id: 'terrain', key: 'filter.terrain', menuOnly: true, test: function (p) { return p.category === 'allterrain'; } },
    { id: 'engwe', label: 'ENGWE', brand: true, test: function (p) { return p.brand === 'ENGWE'; } },
    { id: 'fiido', label: 'Fiido', brand: true, test: function (p) { return p.brand === 'Fiido'; } },
    { id: 'himiway', label: 'Himiway', brand: true, test: function (p) { return p.brand === 'Himiway'; } }
  ];
  // elcykler.html?filter=engwe opens the shop with that filter on
  function filterFromURL() {
    var m = /[?&]filter=([a-z]+)/.exec(location.search);
    if (m && FILTERS.some(function (f) { return f.id === m[1]; })) activeFilter = m[1];
  }
  var activeFilter = 'all', activeSort = 'featured';
  var SORTS = {
    featured: null,
    priceLow: function (a, b) { return T.METRICS.price.get(a) - T.METRICS.price.get(b); },
    priceHigh: function (a, b) { return T.METRICS.price.get(b) - T.METRICS.price.get(a); },
    range: function (a, b) { return T.METRICS.rangeKm.get(b) - T.METRICS.rangeKm.get(a); },
    light: function (a, b) { return a.data.weightKg - b.data.weightKg; },
    torque: function (a, b) { return b.data.torque - a.data.torque; }
  };
  function sortSelect() {
    return '<label class="sortsel"><span>' + T.t('shop.sort') + '</span><select class="select" data-sort>' + Object.keys(SORTS).map(function (k) {
      return '<option value="' + k + '"' + (k === activeSort ? ' selected' : '') + '>' + T.t('shop.sort.' + k) + '</option>';
    }).join('') + '</select></label>';
  }
  function filterBar() {
    return '<div class="filters" role="group">' + FILTERS.map(function (f, i) {
      if (f.menuOnly && activeFilter !== f.id) return '';
      var n = CAT.products.filter(f.test).length;
      var sep = f.brand && !FILTERS[i - 1].brand ? '<span class="filters__sep" aria-hidden="true"></span>' : '';
      return sep + '<button class="chip' + (f.brand ? ' chip--brand' : '') + '" type="button" data-filter="' + f.id + '"' + (f.menuOnly ? ' data-menu-only' : '') + ' aria-pressed="' + (activeFilter === f.id) + '">' + (f.label || T.t(f.key)) + '<span class="count">' + n + '</span></button>';
    }).join('') + '</div>';
  }
  function gridHTML(withTile) {
    var f = FILTERS.filter(function (x) { return x.id === activeFilter; })[0];
    var list = CAT.products.filter(f.test);
    if (SORTS[activeSort]) list = list.slice().sort(SORTS[activeSort]);
    return list.map(function (p, i) { return T.cardHTML(p, { eager: i < 3 }); }).join('') + (withTile ? T.signupTileHTML() : '');
  }
  function bindFilters(root, withTile) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter]');
      if (!b) return;
      activeFilter = b.getAttribute('data-filter');
      $$('[data-filter]', root).forEach(function (x) { x.setAttribute('aria-pressed', x === b); if (x !== b && x.hasAttribute('data-menu-only')) x.hidden = true; });
      var g = $('[data-grid]', root);
      g.innerHTML = gridHTML(withTile && activeFilter === 'all');
      T.observeReveals();
    });
    root.addEventListener('change', function (e) {
      if (!e.target.matches('[data-sort]')) return;
      activeSort = e.target.value;
      $('[data-grid]', root).innerHTML = gridHTML(withTile && activeFilter === 'all');
      T.observeReveals();
    });
  }

  /* Bar chart: every bike on one number at a time (manufacturer figures) */
  var CHART = ['rangeKm', 'torque', 'batteryWh', 'weightKg', 'price'];
  var chartMetric = 'rangeKm';
  function chartInner() {
    var m = T.METRICS[chartMetric];
    var rows = CAT.products.map(function (p) { return { p: p, v: m.get(p) }; }).filter(function (r) { return r.v != null; });
    rows.sort(function (a, b) { return m.better === 'low' ? a.v - b.v : b.v - a.v; });
    var max = Math.max.apply(null, rows.map(function (r) { return r.v; }));
    return '<div class="chart__top"><div class="filters" role="group" aria-label="' + T.t('chart.pick') + '">' + CHART.map(function (id) {
        return '<button class="chip" type="button" data-metric="' + id + '" aria-pressed="' + (id === chartMetric) + '">' + T.t(T.METRICS[id].key) + '</button>';
      }).join('') + '</div><span class="chart__cap">' + T.t(m.better === 'low' ? 'chart.lowFirst' : 'chart.highFirst') + '</span></div>' +
      '<ol class="bars" aria-label="' + T.esc(T.t(m.key)) + '">' + rows.map(function (r) {
        var val = T.fmtMetric(chartMetric, r.v);
        return '<li class="bars__row"><a class="bars__name" href="' + T.url(r.p.slug) + '"><span class="bars__img" style="--s:' + (r.p.cardScale || 1) + '"><img src="' + T.img(r.p.slug, r.p.cardImages[0], 560) + '" alt="" loading="lazy"></span>' +
          '<span><span class="bars__brand">' + T.brandLogo(r.p.brand) + '</span><span class="bars__model">' + T.esc(r.p.name) + '</span></span></a>' +
          '<span class="bars__track" title="' + T.esc(r.p.name + ': ' + val) + '"><span class="bars__fill" style="width:' + (r.v / max * 100).toFixed(1) + '%"></span></span>' +
          '<span class="bars__val">' + val + '</span></li>';
      }).join('') + '</ol>' +
      '<p class="chart__note">' + T.t('chart.note') + '</p>';
  }
  function chartHTML() { return '<div class="chart reveal" data-chart>' + chartInner() + '</div>'; }
  function bindChart(root) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-metric]');
      if (!b) return;
      chartMetric = b.getAttribute('data-metric');
      var c = $('[data-chart]', root); if (c) c.innerHTML = chartInner();
    });
  }

  /* Compare table */
  function compareHTML() {
    var ps = CAT.products;
    function row(label, fn) { return '<tr><th scope="row">' + label + '</th>' + ps.map(function (p) { return '<td>' + fn(p) + '</td>'; }).join('') + '</tr>'; }
    var c = function (p, k) { return T.esc(T.dec(T.L(p.compare[k]))); };
    return '<div class="cmp reveal"><table style="--n:' + ps.length + '"><thead><tr><th></th>' + ps.map(function (p) {
      return '<th scope="col"><a href="' + T.url(p.slug) + '"><span class="cmp__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt="" loading="lazy"></span>' +
        '<span class="cmp__brand">' + T.brandLogo(p.brand) + '</span><span class="cmp__name">' + T.esc(p.name) + '</span></a></th>';
    }).join('') + '</tr></thead><tbody>' +
      row(T.t('cmp.price'), function (p) { return T.priceBlock(p, null, { cls: 'price--sm' }); }) +
      row(T.t('cmp.stock'), function (p) { return p.stock > 0 ? '<span class="stock"><i></i>' + T.t('instock') + '</span>' : '<span class="stock stock--out"><i></i>' + T.t('soldout') + '</span>'; }) +
      row(T.t('cmp.rating'), function (p) { var s = REV.productStats(p.slug); return s.count ? T.stars(s.avg) + ' <span class="small muted">' + T.num(s.avg, 1) + '</span>' : '<span class="small muted">' + T.t('rev.noneYet') + '</span>'; }) +
      row(T.t('cmp.motor'), function (p) { return c(p, 'motor'); }) +
      row(T.t('cmp.sensor'), function (p) { return c(p, 'sensor'); }) +
      row(T.t('cmp.battery'), function (p) { return c(p, 'battery'); }) +
      row(T.t('cmp.range'), function (p) { return c(p, 'range'); }) +
      row(T.t('cmp.weight'), function (p) { return c(p, 'weight'); }) +
      row(T.t('cmp.tyres'), function (p) { return c(p, 'tyres'); }) +
      row(T.t('cmp.suspension'), function (p) { return c(p, 'suspension'); }) +
      row(T.t('cmp.fold'), function (p) { return p.compare.fold ? '<span class="yes">' + T.t('yes') + '</span>' : '<span class="no">' + T.t('no') + '</span>'; }) +
      row(T.t('cmp.brakes'), function (p) { return c(p, 'brakes'); }) +
      row(T.t('cmp.gears'), function (p) { return c(p, 'gears'); }) +
      row(T.t('m.load'), function (p) { return T.fmtMetric('maxLoadKg', p.data.maxLoadKg); }) +
      row(T.t('cmp.rider'), function (p) { return p.data.riderCm ? p.data.riderCm[0] + '–' + p.data.riderCm[1] + ' cm' : '—'; }) +
      row(T.t('cmp.charge'), function (p) { return p.data.chargeH ? T.L({ da: 'ca. ', en: 'approx. ' }) + T.fmtNum(p.data.chargeH) + ' ' + T.t('cmp.hours') : '—'; }) +
      '</tbody></table></div>';
  }

  function propsHTML() {
    var items = [['shield', 'prop.legal'], ['lock', 'prop.pay'], ['checkc', 'prop.guarantee'], ['undo', 'prop.withdraw']];
    return '<div class="props reveal">' + items.map(function (it) {
      return '<div class="prop"><span class="prop__icon">' + T.icon(it[0]) + '</span><h3>' + T.t(it[1] + '.t') + '</h3><p>' + T.t(it[1] + '.d') + '</p></div>';
    }).join('') + '</div>';
  }

  function faqHTML() {
    var qs = T.campaign() ? [8, 1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6, 7];
    return '<div class="faq-layout"><div class="stack reveal"><h2 class="h2">' + T.t('faq.title') + '</h2><p class="muted">' + T.t('faq.text') + '</p>' +
      '<a class="link" href="kundeservice.html#kontakt">' + T.t('footer.contact') + T.icon('arrow') + '</a></div>' +
      '<div class="faq reveal">' + qs.map(function (i) {
        return '<details><summary>' + T.t('faq.q' + i) + '</summary><div class="faq__a"><p>' + T.t('faq.a' + i, { time: shipTime(), date: T.endDate() }) + '</p></div></details>';
      }).join('') + '</div></div>';
  }

  function signupBand() {
    return '<section class="section section--ink signup-band"><div class="wrap"><div class="signup">' +
      '<div class="stack reveal"><h2 class="h1">' + T.t('signup.title') + '<span class="dot">.</span></h2><p class="lead">' + T.t('signup.text') + '</p></div>' +
      '<div class="reveal">' + T.notifyFormHTML('newsletter', '', true) + '</div></div></div></section>';
  }

  function distHTML(stats, interactive, active) {
    return '<div class="dist">' + [5, 4, 3, 2, 1].map(function (s) {
      var n = stats.dist[s], pct = stats.count ? n / stats.count * 100 : 0;
      var inner = '<span>' + s + ' ' + T.starIcon + '</span><span class="dist__bar"><span style="width:' + pct.toFixed(1) + '%"></span></span><span>' + n + '</span>';
      return interactive ? '<button type="button" class="dist__row" data-star="' + s + '" aria-pressed="' + (active === s) + '"' + (n ? '' : ' disabled') + '>' + inner + '</button>' : '<div class="dist__row">' + inner + '</div>';
    }).join('') + '</div>';
  }

  /* ═════════════════════════════ HOME ═════════════════════════════ */
  // Hero slideshow: riding photos, only ones big enough to fill a large screen sharply
  // (2048 px and up). pos = where each photo is cropped, so the rider's head stays in frame.
  var SLIDES = [
    { slug: 'himiway-d5-2', img: '07', pos: '50% 38%', mpos: '27% 50%' },
    { slug: 'engwe-engine-pro-2', img: '02', pos: '62% 18%' },
    { slug: 'engwe-ep-2-3-boost', img: '02', pos: '50% 34%' },
    { slug: 'engwe-m1', img: '02', pos: '50% 22%' },
    { slug: 'engwe-m20', img: '02', pos: '50% 47%' }
  ];
  var SLIDE_MS = 6500;
  var slideIdx = 0;

  // Full-screen hero: the riding photo fills the screen (slow zoom). On it: the headline, one line, one button, and the current bike's
  // name and price small in the corner. The photos change by themselves.
  function heroHTML(bw) {
    var title = T.t(bw ? 'bw.name' : 'home.title').replace(/[.!]$/, '');
    var longest = title.split(/\s+/).reduce(function (m, w) { return Math.max(m, w.length); }, 0);
    var slides = SLIDES.map(function (s, i) {
      var p = CAT.bySlug(s.slug), d = (CAT.dims[s.slug] || {})[s.img] || [16, 10];
      // the photo covers the screen: on a screen narrower than the photo it is as wide as the screen is tall × its ratio
      var sizes = '(max-aspect-ratio: ' + d[0] + '/' + d[1] + ') ' + Math.ceil(d[0] / d[1] * 100) + 'vh, 100vw';
      return '<a class="fh__slide' + (i === slideIdx && T.reduceMotion ? ' is-active' : '') + '" href="' + T.url(p.slug) + '" data-slide="' + i + '" tabindex="-1" aria-hidden="true">' +
        '<img src="' + T.img(p.slug, s.img, 1600) + '" srcset="' + T.srcset(p.slug, s.img) + '" sizes="' + sizes + '" alt="" style="--pos:' + s.pos + (s.mpos ? ';--mpos:' + s.mpos : '') + '"' + (i === slideIdx ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"></a>';
    }).join('');
    var caps = SLIDES.map(function (s, i) {
      var p = CAT.bySlug(s.slug), info = T.dealInfo(p), on = i === slideIdx;
      return '<a class="fh__cap' + (on ? ' is-active' : '') + '" href="' + T.url(p.slug) + '" data-cap="' + i + '"' + (on ? '' : ' tabindex="-1" aria-hidden="true"') + '>' +
        '<span class="fh__cap-name">' + T.esc(p.name) + T.icon('arrow', 'fh__cap-go') + '</span>' +
        '<span class="fh__cap-price">' + (info.multiple ? '<small>' + T.t('from') + '</small> ' : '') + T.price(info.prices) + '</span>' +
      '</a>';
    }).join('');
    return '<section class="fh' + (bw ? ' fh--sale' : '') + '" data-hero>' +
      '<div class="fh__media">' + slides + '</div>' +
      '<div class="fh__shade" aria-hidden="true"></div>' +
      '<div class="wrap fh__inner">' +
        '<h1 class="display fh__title" style="--len:' + (title.length + 1) + ';--wlen:' + (longest + 1) + '">' + T.esc(title) + '<span class="dot">.</span></h1>' +
        '<div class="fh__row">' +
          '<div class="fh__copy"><p class="fh__lead">' + T.t(bw ? 'home.bw.short' : 'home.lead', { time: shipTime() }) + '</p>' +
            '<div class="fh__ctas"><a class="btn btn--volt fh__cta" href="#kollektion">' + T.t(bw ? 'bw.see' : 'home.cta') + T.icon('arrow', 'arrow') + '</a></div></div>' +
          '<div class="fh__caps">' + caps + '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };

  // Numbers that roll up to their value (used by the bike display on product pages)
  function countUp(root) {
    $$('[data-count-to]', root).forEach(function (el) {
      var to = +el.getAttribute('data-count-to'), dec = +el.getAttribute('data-dec') || 0, t0 = 0;
      if (T.reduceMotion) { el.textContent = T.num(to, dec); return; }
      cancelAnimationFrame(el._raf);
      (function tick(now) {
        if (!t0) t0 = now;
        var k = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
        el.textContent = T.num(to * e, dec);
        if (k < 1) el._raf = requestAnimationFrame(tick);
      })(performance.now());
    });
  }

  T.pages.home = function () {
    var st = overall();
    var bw = !!T.campaign();
    var html =
      // Hero: the sale while it runs, the normal hero afterwards
      heroHTML() +

      // Brands (official logos)
      '<div class="brands"><div class="wrap"><div class="brands__list">' +
        ['ENGWE', 'Fiido', 'Himiway'].map(function (b) {
          var n = CAT.products.filter(function (p) { return p.brand === b; }).length;
          return '<a class="brands__item" href="elcykler.html?filter=' + b.toLowerCase() + '">' + T.brandLogo(b) + '<span>' + T.t(n === 1 ? 'home.brand.one' : 'home.brand.n', { n: n }) + '</span></a>';
        }).join('') +
      '</div></div></div>' +

      // Collection
      '<section class="section" id="kollektion"><div class="wrap">' +
        sectionHead(T.t('home.col.title'), T.t('home.col.text', { time: shipTime() }), filterBar()) +
        '<div class="grid" data-grid>' + gridHTML(activeFilter === 'all') + '</div>' +
      '</div></section>' +

      // Numbers
      '<section class="section section--white" id="sammenlign"><div class="wrap">' +
        sectionHead(T.t('home.data.title'), T.t('home.data.text')) + chartHTML() +
        '<div class="cmp-wrap"><h3 class="h3">' + T.t('cmp.title') + '</h3>' + compareHTML() + '</div>' +
      '</div></section>' +

      // Reviews
      '<section class="section section--alt"><div class="wrap rv-layout">' +
        '<div class="rv-summary reveal"><h2 class="h2">' + T.t('home.rev.title') + '</h2><p class="muted">' + T.t('home.rev.text') + '</p>' +
          '<div class="rv-score"><span class="rv-score__v">' + T.num(st.avg, 1) + '</span><span class="rv-score__of">' + T.stars(st.avg, 'stars--lg') + '<br>' + T.t('reviews.basedOn', { n: st.count }) + '</span></div>' +
          distHTML(st) +
          '<p class="rv-about">' + T.t('reviews.about') + '</p>' +
        '</div>' +
        '<div class="reveal" style="min-width:0"><div class="rv-rail" data-rail>' +
          REV.featured.map(function (id) { return T.reviewHTML(REV.reviews[id - 1]); }).join('') +
        '</div><div class="row between" style="margin-top:8px"><a class="link" href="anmeldelser.html">' + T.t('reviews.seeAllShort') + T.icon('arrow') + '</a>' +
        '<div class="rail-nav"><button type="button" data-rail-go="-1" aria-label="' + T.t('pdp.prev') + '">' + T.icon('arrowL') + '</button><button type="button" data-rail-go="1" aria-label="' + T.t('pdp.next') + '">' + T.icon('arrow') + '</button></div></div></div>' +
      '</div></section>' +

      // Promises
      '<section class="section section--tight"><div class="wrap">' + propsHTML() + '</div></section>' +

      // FAQ
      '<section class="section section--white"><div class="wrap">' + faqHTML() + '</div></section>' +
      signupBand();

    setMain(html);
    bindFilters(main(), true);
    bindChart(main());
    bindRail(main());
    bindHero();
  };

  function bindRail(root) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rail-go]');
      if (!b) return;
      var rail = $('[data-rail]', root);
      var card = rail.firstElementChild;
      var step = card ? card.getBoundingClientRect().width + 14 : 320;
      rail.scrollBy({ left: step * (+b.getAttribute('data-rail-go')), behavior: 'smooth' });
    });
  }

  // The photos change every SLIDE_MS. The next photo is fetched and decoded before it
  // is shown, so the cross-fade never starts on a half-loaded picture. Paused while the
  // tab is hidden or the hero is off screen; still for reduced motion.
  var heroTimer = 0;
  function bindHero() {
    var hero = $('[data-hero]');
    clearTimeout(heroTimer);
    if (!hero) return;
    var slides = $$('[data-slide]', hero), caps = $$('[data-cap]', hero), visible = true;
    if (T.reduceMotion) { hero.classList.add('is-still'); return; }
    // the first photo fades and zooms in once it is ready, like every one after it
    ready(slideIdx).then(function () { requestAnimationFrame(function () { show(slideIdx); }); });
    function ready(k) {
      var img = slides[k].querySelector('img');
      img.loading = 'eager';
      return (img.complete && img.naturalWidth ? Promise.resolve() : new Promise(function (res) { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); }))
        .then(function () { return img.decode ? img.decode().catch(function () {}) : null; });
    }
    function show(k) {
      slideIdx = k;
      slides.forEach(function (s, n) { s.classList.toggle('is-active', n === k); });
      caps.forEach(function (c, n) {
        var on = n === k;
        c.classList.toggle('is-active', on);
        if (on) { c.removeAttribute('tabindex'); c.removeAttribute('aria-hidden'); } else { c.setAttribute('tabindex', '-1'); c.setAttribute('aria-hidden', 'true'); }
      });
    }
    function tick() {
      if (!hero.isConnected) return;
      if (document.hidden || !visible) { heroTimer = setTimeout(tick, 1000); return; }
      var next = (slideIdx + 1) % slides.length;
      ready(next).then(function () { if (hero.isConnected) { show(next); heroTimer = setTimeout(tick, SLIDE_MS); } });
    }
    ready((slideIdx + 1) % slides.length);   // warm up the next photo
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(hero);
    heroTimer = setTimeout(tick, SLIDE_MS);
  }

  /* ═════════════════════════════ SHOP ═════════════════════════════ */
  T.pages.shop = function () {
    filterFromURL();
    var bw = T.campaign();
    setMain(
      '<section class="page-hero"><div class="wrap page-hero__grid"><div><h1 class="h1">' + T.t('shop.title') + '</h1><p class="lead">' + T.t('shop.lead', { time: shipTime() }) + '</p></div>' +
      '</div></section>' +
      '<section class="section--tight" style="padding-top:28px"><div class="wrap"><div class="shopbar">' + filterBar() +
        '<div class="row"><span class="small muted">' + T.t('shop.count', { n: CAT.products.length }) + ' · ' + T.t('shop.allStock') + '</span>' + sortSelect() + '</div></div>' +
        '<div class="grid" data-grid>' + gridHTML(activeFilter === 'all') + '</div></div></section>' +
      '<section class="section section--white" id="sammenlign"><div class="wrap">' + sectionHead(T.t('home.data.title'), T.t('home.data.text')) + chartHTML() +
        '<div class="cmp-wrap"><h3 class="h3">' + T.t('cmp.title') + '</h3>' + compareHTML() + '</div></div></section>' +
      '<section class="section section--tight"><div class="wrap">' + propsHTML() + '</div></section>' +
      signupBand());
    bindFilters(main(), true);
    bindChart(main());
    if (location.hash === '#sammenlign' && !T._shopScrolled) { T._shopScrolled = true; setTimeout(function () { var t = document.getElementById('sammenlign'); if (t) t.scrollIntoView(); }, 30); }
  };

  /* ═════════════════════════════ PRODUCT ═════════════════════════════ */
  var pdp = { slug: null, sel: {}, idx: 0, revFilter: 0, revSort: 'default', revShown: 6 };

  T.pages.product = function () {
    // Each bike has its own page (engwe-m20.html …) that names it in <body data-product>.
    var slug = document.body.getAttribute('data-product') || new URLSearchParams(location.search).get('m');
    var p = CAT.bySlug(slug);
    if (!p) {
      setMain( '<section class="nf"><div class="stack"><p class="label">404</p><h1 class="h1">' + T.t('pdp.notfound') + '</h1><a class="btn btn--primary" href="elcykler.html">' + T.t('cart.browse') + '</a></div></section>');
      return;
    }
    if (pdp.slug !== slug) {
      pdp = { slug: slug, sel: {}, idx: 0, revFilter: 0, revSort: 'default', revShown: 6 };
      (p.options || []).forEach(function (o) { pdp.sel[o.id] = o.values[0].id; });
    }
    // The bike's own page has hand-written titles (Danish + English; other languages translate the English one)
    var ownTitle = document.querySelector('meta[name="title-' + T.state.lang + '"]'), enTitle = document.querySelector('meta[name="title-en"]');
    var onOwnPage = document.body.getAttribute('data-product') === slug;
    document.title = onOwnPage && ownTitle ? ownTitle.content : onOwnPage && enTitle ? T.tx(enTitle.content) : p.name + ' – ' + T.t('pdp.titleSuffix') + ' | Trekon';
    document.body.setAttribute('data-title-set', '');
    var stats = REV.productStats(p.slug);
    var sold = p.stock <= 0;
    var prices = CAT.priceFor(p, pdp.sel);
    var imgs = p.images;
    var total = imgs.length;
    var colorOpt = (p.options || []).filter(function (o) { return o.id === 'color'; })[0];
    var colorLabel = function (id) { var v = colorOpt && colorOpt.values.filter(function (x) { return x.id === id; })[0]; return v ? T.L(v.label) : ''; };
    var altFor = function (im, i) { return p.name + (im.color ? ' – ' + colorLabel(im.color) : '') + ' (' + (i + 1) + '/' + total + ')'; };

    var gallery =
      '<div class="gallery" style="--stage-ratio:' + p.stage + '">' +
        '<div class="gallery__stage" tabindex="0" role="region" aria-roledescription="carousel" aria-label="' + T.t('pdp.gallery') + '" data-stage>' +
          '<div class="gallery__track" data-track style="transform:translateX(' + (-pdp.idx * 100) + '%)">' + imgs.map(function (im, i) {
            return '<div class="gallery__slide' + (im.kind === 'i' ? ' fit-contain' : '') + '" role="group" aria-roledescription="slide" aria-label="' + T.t('pdp.image', { n: i + 1, total: total }) + '">' +
              '<img src="' + T.img(p.slug, im.src, 1600) + '" srcset="' + T.srcset(p.slug, im.src) + '" sizes="(max-width: 980px) 100vw, 58vw" alt="' + T.esc(altFor(im, i)) + '"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"></div>';
          }).join('') + '</div>' +
          '<button class="gallery__nav gallery__nav--prev" type="button" data-gal="-1" aria-label="' + T.t('pdp.prev') + '">' + T.icon('chevL') + '</button>' +
          '<button class="gallery__nav gallery__nav--next" type="button" data-gal="1" aria-label="' + T.t('pdp.next') + '">' + T.icon('chev') + '</button>' +
          '<span class="gallery__count" data-count>' + String(pdp.idx + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0') + '</span>' +
          '<button class="gallery__zoom" type="button" data-zoom aria-label="' + T.t('pdp.zoom') + '">' + T.icon('expand') + '</button>' +
        '</div>' +
        '<div class="gallery__thumbs" data-thumbs>' + imgs.map(function (im, i) {
          return '<button class="gallery__thumb" type="button" data-thumb="' + i + '" aria-current="' + (i === pdp.idx) + '" aria-label="' + T.t('pdp.image', { n: i + 1, total: total }) + '"><img src="' + T.img(p.slug, im.src, 560) + '" alt="" loading="lazy"></button>';
        }).join('') + '</div>' +
      '</div>';

    var options = (p.options || []).map(function (o) {
      var chosen = o.values.filter(function (v) { return v.id === pdp.sel[o.id]; })[0];
      if (o.id === 'color') {
        return '<div class="opt"><div class="opt__head"><b>' + T.L(o.label) + ': <span style="font-weight:500">' + T.esc(T.L(chosen.label)) + '</span></b><span>' + T.t('pdp.colorsN', { n: o.values.length }) + '</span></div>' +
          '<div class="opt__colors" role="group" aria-label="' + T.L(o.label) + '">' + o.values.map(function (v) {
            return '<button class="opt__color" type="button" data-opt="color" data-val="' + v.id + '" aria-pressed="' + (v.id === pdp.sel.color) + '" aria-label="' + T.esc(T.L(v.label)) + '" title="' + T.esc(T.L(v.label)) + '"><span style="background:' + v.swatch + '"></span></button>';
          }).join('') + '</div></div>';
      }
      return '<div class="opt"><div class="opt__head"><b>' + T.L(o.label) + '</b></div><div class="opt__seg" role="group" aria-label="' + T.L(o.label) + '">' + o.values.map(function (v) {
        var sel = Object.assign({}, pdp.sel); sel[o.id] = v.id;
        return '<button class="opt__btn" type="button" data-opt="' + o.id + '" data-val="' + v.id + '" aria-pressed="' + (v.id === pdp.sel[o.id]) + '"><b>' + T.esc(T.L(v.label)) + '</b><span>' + T.esc(T.L(v.note)) + ' · ' + T.price(CAT.priceFor(p, sel)) + '</span></button>';
      }).join('') + '</div></div>';
    }).join('');

    var buy =
      '<div class="buy">' +
        '<div class="buy__head">' +
          '<div class="buy__meta">' + T.brandLogo(p.brand, 'buy__logo') +
            (sold ? '<span class="stock stock--out"><i></i>' + T.t('soldout') + '</span>' : '<span class="stock"><i></i>' + T.t('instock') + '</span>') + '</div>' +
          '<h1 class="h1 buy__name">' + T.esc(p.name) + '</h1>' +
          (stats.count ? '<a href="#anmeldelser" class="rating">' + T.stars(stats.avg) + '<b>' + T.num(stats.avg, 1) + '</b><span class="textlink">' + stats.count + ' ' + T.t('reviews') + '</span></a>' : '') +
          T.priceBlock(p, pdp.sel, { cls: 'price--lg' }) +
          '<p class="buy__vat">' + T.t('vat') + '</p>' +
          '<p class="buy__tagline">' + T.esc(T.L(p.tagline)) + '</p>' +
        '</div>' +
        options +
        '<div class="stockbox" id="kob">' +
          (sold
            ? '<div class="stockbox__status"><span class="stockbox__dot"></span>' + T.t('stock.title') + '</div>' +
              '<button class="btn btn--block" type="button" disabled>' + T.t('stock.btn') + '</button>'
            : '<div class="stockbox__status"><span class="stockbox__dot stockbox__dot--ok"></span>' + T.t('stock.ship', { time: shipTime() }) + '</div>' +
              '<button class="btn btn--primary btn--block btn--lg" type="button" data-add>' + T.icon('bag') + T.t('stock.add') + '</button>' +
              '') +
        '</div>' +
        '<div class="keyspecs">' + p.keySpecs.map(function (k) { return '<div><b>' + T.esc(T.dec(k.v)) + '</b><span>' + T.esc(T.L(k.l)) + '</span></div>'; }).join('') + '</div>' +
        (p.keyNote ? '<p class="tiny muted" style="margin-top:-14px">' + T.esc(T.L(p.keyNote)) + '</p>' : '') +
        '<ul class="assure" role="list">' +
          '<li>' + T.icon('truck') + '<span><b>' + T.t('assure.ship') + '</b>' + T.t('assure.shipD', { time: shipTime() }) + '</span></li>' +
          '<li>' + T.icon('undo') + '<span><b>' + T.t('assure.withdraw') + '</b>' + T.t('assure.withdrawD') + '</span></li>' +
          '<li>' + T.icon('shield') + '<span><b>' + T.t('assure.guarantee') + '</b>' + T.t('assure.guaranteeD') + '</span></li>' +
          '<li>' + T.icon('lock') + '<span><b>' + T.t('assure.pay') + '</b>' + T.t('assure.payD') + '</span></li>' +
        '</ul>' +
        T.paymarks(true) +
        '<p class="tiny muted">' + T.t('pdp.legal') + '</p>' +
      '</div>';

    var life = imgs.filter(function (im) { return im.kind === 'l'; })[0] || imgs[1];
    var reviewsSection = stats.count ? reviewsBlock(p, stats) : '';
    var others = CAT.products.filter(function (x) { return x.slug !== p.slug; });

    setMain(
      '<div class="wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">' + T.t('nav.home') + '</a>' + T.icon('chev') + '<a href="elcykler.html">' + T.t('nav.bikes') + '</a>' + T.icon('chev') + '<span aria-current="page">' + T.esc(p.name) + '</span></nav>' +
      '<div class="pdp">' + gallery + buy + '</div></div>' +
      '<nav class="pdp-nav" aria-label="' + T.esc(p.name) + '"><div class="wrap">' +
        '<a href="#tal">' + T.t('pdp.data') + '</a><a href="#hojdepunkter">' + T.t('pdp.highlights') + '</a><a href="#om">' + T.t('pdp.about') + '</a><a href="#specifikationer">' + T.t('pdp.specs') + '</a>' +
        (stats.count ? '<a href="#anmeldelser">' + T.t('pdp.reviews') + ' (' + stats.count + ')</a>' : '') + '<a href="#flere">' + T.t('pdp.more') + '</a>' +
      '</div></nav>' +
      '<section class="section section--white" id="tal"><div class="wrap">' + sectionHead(T.t('pdp.dataTitle', { name: T.esc(p.name) }), T.t('pdp.dataText', { name: T.esc(p.name) })) +
        bikeDisplayHTML(p) + '<p class="chart__note">' + T.t('chart.note') + '</p></div></section>' +
      '<section class="section" id="hojdepunkter"><div class="wrap">' + sectionHead(T.t('pdp.highTitle')) +
        '<div class="hl-grid">' + p.highlights.map(function (h) {
          return '<div class="hl reveal"><div class="hl__k">' + T.esc(T.dec(T.L(h.k))) + '</div><div class="hl__t">' + T.esc(T.L(h.t)) + '</div><p class="hl__d">' + T.esc(T.L(h.d)) + '</p></div>';
        }).join('') + '</div></div></section>' +
      '<section class="section section--white" id="om"><div class="wrap pdstory">' +
        '<div class="pdstory__media reveal"><img src="' + T.img(p.slug, life.src, 1600) + '" srcset="' + T.srcset(p.slug, life.src) + '" sizes="(max-width: 900px) 100vw, 45vw" alt="' + T.esc(p.name) + '" loading="lazy"></div>' +
        '<div class="pdstory__copy reveal">' + T.brandLogo(p.brand, 'pdstory__logo') + '<h2 class="h2">' + T.esc(T.L(p.tagline)) + '</h2>' +
          T.L(p.description).map(function (para) { return '<p>' + T.esc(para) + '</p>'; }).join('') +
          (p.inBox ? '<div class="stack-sm"><h3 class="small-h">' + T.t('pdp.inbox') + '</h3><ul class="inbox" role="list">' + T.L(p.inBox).map(function (x) { return '<li>' + T.esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
        '</div></div></section>' +
      '<section class="section" id="specifikationer"><div class="wrap">' + sectionHead(T.t('pdp.specTitle'), T.t('pdp.source')) +
        '<div class="specs">' + p.specs.map(function (g) {
          return '<div class="specs__group reveal"><h3 class="h3">' + T.esc(T.L(g.g)) + '</h3><dl>' + g.rows.map(function (r) {
            return '<div><dt>' + T.esc(T.L(r[0])) + '</dt><dd>' + T.esc(T.L(r[1])) + '</dd></div>';
          }).join('') + '</dl></div>';
        }).join('') + '</div></div></section>' +
      reviewsSection +
      '<section class="section section--white" id="flere"><div class="wrap">' + sectionHead(T.t('pdp.moreTitle'), '', '<a class="link" href="elcykler.html">' + T.t('cart.browse') + T.icon('arrow') + '</a>') +
        '<div class="grid grid--4">' + others.map(function (x) { return T.cardHTML(x); }).join('') + '</div></div></section>' +
      // Sticky buy bar: appears once the main buy button has scrolled away (phones and desktop)
      '<div class="mbar" data-mbar><span class="mbar__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt="" loading="lazy"></span>' +
        '<div class="mbar__txt"><div class="mbar__name">' + T.esc(p.name) + '</div><div class="mbar__price"><b data-mbar-price>' + T.price(prices) + '</b>' + T.saveHTML(T.dealInfo(p, pdp.sel), 'mbar__save') + '</div></div>' +
        (sold ? '<span class="btn btn--sm" aria-disabled="true">' + T.t('soldout') + '</span>' : '<button class="btn btn--primary btn--sm" type="button" data-add>' + T.icon('bag') + T.t('stock.add') + '</button>') + '</div>');

    injectProductSchema(p, stats, prices);
    bindProduct(p);
  };

  /* "i tal": four big numbers (range, torque, battery, weight), each with one short line
     saying where it sits among the bikes we sell. Numbers count up when they scroll in. */
  var NUMS = ['rangeKm', 'torque', 'batteryWh', 'weightKg'];
  function lineupOf(id, p) {
    var m = T.METRICS[id];
    var all = CAT.products.map(function (x) { return { p: x, v: m.get(x) }; }).filter(function (r) { return r.v != null; });
    var me = all.filter(function (r) { return r.p.slug === p.slug; })[0];
    if (!me) return null;
    return {
      m: m, all: all, me: me,
      others: all.filter(function (r) { return r !== me; }),
      max: Math.max.apply(null, all.map(function (r) { return r.v; })),
      rank: 1 + all.filter(function (r) { return m.better === 'low' ? r.v < me.v : r.v > me.v; }).length
    };
  }
  function numsRank(id, L) {
    return L.rank === 1
      ? '<span class="nums__rank nums__rank--top">' + T.starIcon + T.t(L.m.better === 'low' ? (id === 'price' ? 'pdp.bestPrice' : 'pdp.bestLow') : 'pdp.best') + '</span>'
      : '<span class="nums__rank">' + T.t('pdp.rank', { n: L.rank, total: L.all.length }) + '</span>';
  }
  function bikeDisplayHTML(p) {
    return '<div class="nums reveal" data-bdisp>' + NUMS.map(function (id) {
      var L = lineupOf(id, p); if (!L) return '';
      var dec = L.me.v % 1 && L.me.v < 1000 ? 1 : 0; // 1.372,8 Wh reads better as 1.373
      return '<div class="nums__item"><span class="nums__label">' + T.t(L.m.key) + '</span>' +
        '<span class="nums__val" aria-hidden="true"><b data-count-to="' + L.me.v + '" data-dec="' + dec + '">' + (T.reduceMotion ? T.num(L.me.v, dec) : '0') + '</b><small>' + L.m.unit + '</small></span>' +
        '<span class="sr-only">' + T.fmtMetric(id, L.me.v) + '</span>' + numsRank(id, L) +
      '</div>';
    }).join('') + '</div>';
  }
  // Count the numbers up the first time they are on screen
  function bindBikeDisplay(root) {
    var el = $('[data-bdisp]', root); if (!el) return;
    var on = function () { if (!el.classList.contains('is-on')) { el.classList.add('is-on'); countUp(el); } };
    if (T.reduceMotion || !('IntersectionObserver' in window)) return on();
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { on(); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
  }

  function reviewsBlock(p, stats) {
    return '<section class="section section--alt" id="anmeldelser"><div class="wrap rv-layout">' +
      '<div class="rv-summary"><h2 class="h2">' + T.t('pdp.revTitle', { name: T.esc(p.name) }) + '</h2>' +
        '<div class="rv-score"><span class="rv-score__v">' + T.num(stats.avg, 1) + '</span><span class="rv-score__of">' + T.stars(stats.avg, 'stars--lg') + '<br>' + T.t('reviews.basedOn', { n: stats.count }) + '</span></div>' +
        distHTML(stats, true, pdp.revFilter) +
        '<p class="rv-about">' + T.t('reviews.about') + '</p></div>' +
      '<div data-revlist>' + reviewListHTML(p) + '</div>' +
    '</div></section>';
  }
  function reviewListHTML(p) {
    var list = REV.forProduct(p.slug);
    if (pdp.revFilter) list = list.filter(function (r) { return r.r === pdp.revFilter; });
    if (pdp.revSort === 'high') list = list.slice().sort(function (a, b) { return b.r - a.r; });
    if (pdp.revSort === 'low') list = list.slice().sort(function (a, b) { return a.r - b.r; });
    var shown = list.slice(0, pdp.revShown);
    return '<div class="rv-toolbar"><span class="small muted">' + T.t('reviews.showing', { n: shown.length, total: list.length }) +
      (pdp.revFilter ? ' · <button type="button" class="textlink" data-rev-clear>' + T.t('reviews.clear') + '</button>' : '') + '</span>' +
      '<label><span class="sr-only">' + T.t('reviews.sort') + '</span><select class="select" data-rev-sort>' +
        '<option value="default"' + (pdp.revSort === 'default' ? ' selected' : '') + '>' + T.t('reviews.sortDefault') + '</option>' +
        '<option value="high"' + (pdp.revSort === 'high' ? ' selected' : '') + '>' + T.t('reviews.sortHigh') + '</option>' +
        '<option value="low"' + (pdp.revSort === 'low' ? ' selected' : '') + '>' + T.t('reviews.sortLow') + '</option></select></label></div>' +
      '<div class="rv-list">' + (shown.length ? shown.map(function (r) { return T.reviewHTML(r, { hideProduct: true }); }).join('') : '<p class="rv-empty">' + T.t('reviews.none') + '</p>') + '</div>' +
      (list.length > shown.length ? '<div class="center" style="margin-top:22px"><button class="btn btn--ghost" type="button" data-rev-more>' + T.t('pdp.showMore') + ' (' + (list.length - shown.length) + ')</button></div>' : '');
  }

  function bindProduct(p) {
    var root = main();
    bindBikeDisplay(root);
    var stage = $('[data-stage]', root), track = $('[data-track]', root), total = p.images.length;
    function go(i, fromUser) {
      pdp.idx = (i + total) % total;
      track.style.transform = 'translateX(' + (-pdp.idx * 100) + '%)';
      $('[data-count]', root).textContent = String(pdp.idx + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
      $$('[data-thumb]', root).forEach(function (t, k) { t.setAttribute('aria-current', k === pdp.idx); });
      var th = $('[data-thumb="' + pdp.idx + '"]', root);
      if (th && th.parentNode) {
        var box = th.parentNode;
        var left = th.offsetLeft - box.clientWidth / 2 + th.clientWidth / 2;
        box.scrollTo({ left: left, behavior: 'smooth' });
      }
      // Keep the colour picker in sync with the image being shown
      var im = p.images[pdp.idx];
      if (fromUser && im.color && pdp.sel.color && im.color !== pdp.sel.color) {
        pdp.sel.color = im.color;
        syncOptions(p);
      }
    }
    root.addEventListener('click', function (e) {
      var g = e.target.closest('[data-gal]');
      if (g) { e.stopPropagation(); go(pdp.idx + (+g.getAttribute('data-gal')), true); return; }
      var th = e.target.closest('[data-thumb]');
      if (th) { go(+th.getAttribute('data-thumb'), true); return; }
      if (e.target.closest('[data-zoom]') || (e.target.closest('[data-stage]') && !e.target.closest('button'))) {
        if (dragged) return;
        T.lightbox.open(p.images.map(function (im, i) { return { src: T.img(p.slug, im.src, 1600), alt: p.name + ' (' + (i + 1) + '/' + total + ')' }; }), pdp.idx);
        return;
      }
      var o = e.target.closest('[data-opt]');
      if (o) {
        var id = o.getAttribute('data-opt'), val = o.getAttribute('data-val');
        pdp.sel[id] = val;
        if (id === 'color') {
          var first = -1;
          p.images.forEach(function (im, i) { if (first === -1 && im.color === val) first = i; });
          if (first !== -1) go(first);
        }
        syncOptions(p);
        return;
      }
      var star = e.target.closest('[data-star]');
      if (star) { var s = +star.getAttribute('data-star'); pdp.revFilter = pdp.revFilter === s ? 0 : s; pdp.revShown = 6; refreshReviews(p); return; }
      if (e.target.closest('[data-rev-clear]')) { pdp.revFilter = 0; refreshReviews(p); return; }
      if (e.target.closest('[data-rev-more]')) { pdp.revShown += 8; refreshReviews(p); return; }
      if (e.target.closest('[data-add]')) {
        if (T.cart.add(p.slug, Object.assign({}, pdp.sel), 1)) { T.toast(T.t('cart.added')); T.openCart(); }
      }
    });
    root.addEventListener('change', function (e) {
      if (e.target.matches('[data-rev-sort]')) { pdp.revSort = e.target.value; refreshReviews(p); }
    });
    T._lbGo = go;
    if (!T._lbBound) { T._lbBound = true; T.on('lightbox', function (i) { if (T._lbGo) T._lbGo(i); }); }
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(pdp.idx + 1, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(pdp.idx - 1, true); }
    });
    // Swipe
    var x0 = null, y0 = null, dragged = false;
    stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dragged = false; }, { passive: true });
    stage.addEventListener('touchmove', function (e) {
      if (x0 === null) return;
      var dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) { dragged = true; track.style.transition = 'none'; track.style.transform = 'translateX(calc(' + (-pdp.idx * 100) + '% + ' + dx + 'px))'; }
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      track.style.transition = '';
      if (dragged && Math.abs(dx) > 50) go(pdp.idx + (dx < 0 ? 1 : -1), true); else go(pdp.idx);
      x0 = null; setTimeout(function () { dragged = false; }, 50);
    });
    // Section nav highlight + mobile bar
    var navLinks = $$('.pdp-nav a', root);
    var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var mbar = $('[data-mbar]', root), buyBox = $('#kob', root);
    function onScroll() {
      var y = window.scrollY + 140, cur = -1;
      sections.forEach(function (s, i) { if (s && s.offsetTop <= y) cur = i; });
      navLinks.forEach(function (a, i) { a.classList.toggle('is-active', i === cur); });
      if (mbar && buyBox) { var r = buyBox.getBoundingClientRect(); mbar.classList.toggle('is-visible', r.bottom < 0); }
    }
    window.removeEventListener('scroll', T._pdpScroll || function () {});
    T._pdpScroll = onScroll;
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function syncOptions(p) {
    var root = main();
    $$('[data-opt]', root).forEach(function (b) { b.setAttribute('aria-pressed', pdp.sel[b.getAttribute('data-opt')] === b.getAttribute('data-val')); });
    var colorOpt = (p.options || []).filter(function (o) { return o.id === 'color'; })[0];
    if (colorOpt) {
      var v = colorOpt.values.filter(function (x) { return x.id === pdp.sel.color; })[0];
      var head = $('.opt__colors', root).previousElementSibling.querySelector('b span');
      if (head && v) head.textContent = T.L(v.label);
    }
    var prices = CAT.priceFor(p, pdp.sel);
    var pb = $('.buy [data-price-block]', root);
    if (pb) {
      var before = pb.textContent;
      pb.outerHTML = T.priceBlock(p, pdp.sel, { cls: 'price--lg' });
      var nb = $('.buy [data-price-block]', root);
      if (nb && nb.textContent !== before) nb.classList.add('is-swap');
    }
    var mp = $('[data-mbar-price]', root); if (mp) mp.textContent = T.price(prices);
    var ms = $('.mbar__save', root), mi = T.dealInfo(p, pdp.sel); if (ms && mi.deal) ms.textContent = T.t('bw.save', { amount: mi.save });
  }
  function refreshReviews(p) {
    var root = main();
    $('[data-revlist]', root).innerHTML = reviewListHTML(p);
    var stats = REV.productStats(p.slug);
    var d = $('#anmeldelser .dist', root);
    if (d) d.outerHTML = distHTML(stats, true, pdp.revFilter);
  }

  // Product data for search engines (Google Shopping / rich results). Prices follow
  // the sale, so it is built here rather than written into the page.
  function injectProductSchema(p, stats, prices) {
    var old = document.getElementById('ld-product'); if (old) old.remove();
    var url = CFG.siteUrl + '/' + T.url(p.slug);
    var eu = CAT.euCountries;
    var data = {
      '@context': 'https://schema.org', '@type': 'Product', '@id': url + '#product',
      name: p.name, sku: p.slug, brand: { '@type': 'Brand', name: p.brand }, category: 'Elcykel',
      description: T.L(p.tagline), url: url,
      image: p.images.slice(0, 4).map(function (im) { return CFG.siteUrl + '/' + T.img(p.slug, im.src, 1600); }),
      offers: {
        '@type': 'Offer', url: url, priceCurrency: 'EUR', price: prices.EUR, itemCondition: 'https://schema.org/NewCondition',
        availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        seller: { '@type': 'Organization', name: 'Trekon' },
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'EUR' },
          shippingDestination: eu.map(function (c) { return { '@type': 'DefinedRegion', addressCountry: c }; }),
          deliveryTime: { '@type': 'ShippingDeliveryTime',
            handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
            transitTime: { '@type': 'QuantitativeValue', minValue: 3, maxValue: 7, unitCode: 'DAY' } }
        },
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy', applicableCountry: eu,
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: 14,
          returnMethod: 'https://schema.org/ReturnByMail', returnFees: 'https://schema.org/ReturnShippingFees'
        }
      }
    };
    if (CAT.onCampaign(p)) data.offers.priceValidUntil = CAT.campaign.ends.slice(0, 10);
    if (stats.count) data.aggregateRating = { '@type': 'AggregateRating', ratingValue: +stats.avg.toFixed(2), reviewCount: stats.count, bestRating: 5, worstRating: 1 };
    var s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-product'; s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }

  /* ═════════════════════════════ REVIEWS PAGE ═════════════════════════════ */
  var rp = { product: 'all', star: 0, sort: 'default' };
  T.pages.reviews = function () {
    var st = REV.stats();
    setMain(
      '<section class="page-hero"><div class="wrap"><h1 class="h1">' + T.t('rp.title') + '</h1><p class="lead">' + T.t('rp.lead') + '</p></div></section>' +
      '<section class="section" style="padding-top:40px"><div class="wrap rv-layout">' +
        '<div class="rv-summary">' +
          '<div class="rv-score"><span class="rv-score__v">' + T.num(st.avg, 1) + '</span><span class="rv-score__of">' + T.stars(st.avg, 'stars--lg') + '<br>' + T.t('reviews.basedOn', { n: st.count }) + '</span></div>' +
          '<div data-rpdist>' + distHTML(rpStats(), true, rp.star) + '</div>' +
          '<div class="rv-bikes">' + CAT.products.map(function (p) {
            var s = REV.productStats(p.slug);
            return '<a class="mini" href="' + T.url(p.slug) + '"><span class="mini__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt="" loading="lazy"></span>' +
              '<span><span class="mini__name">' + T.esc(p.name) + '</span><span class="mini__meta" style="display:flex;gap:6px;align-items:center">' + (s.count ? T.stars(s.avg) + ' ' + T.num(s.avg, 1) + ' · ' + s.count : T.t('rev.noneYet')) + '</span></span>' + T.icon('chev') + '</a>';
          }).join('') + '</div>' +
          '<p class="rv-about">' + T.t('reviews.about') + '</p>' +
        '</div>' +
        '<div>' +
          '<div class="filters" style="margin-bottom:18px" role="group" aria-label="' + T.t('rp.filter') + '">' +
            '<button class="chip" type="button" data-rp-product="all" aria-pressed="' + (rp.product === 'all') + '">' + T.t('reviews.allProducts') + '<span class="count">' + st.count + '</span></button>' +
            CAT.products.filter(function (p) { return REV.productStats(p.slug).count > 0; }).map(function (p) {
              return '<button class="chip" type="button" data-rp-product="' + p.slug + '" aria-pressed="' + (rp.product === p.slug) + '">' + T.esc(p.name.replace(/^ENGWE /, '')) + '<span class="count">' + REV.productStats(p.slug).count + '</span></button>';
            }).join('') + '</div>' +
          '<div data-rplist>' + rpListHTML() + '</div>' +
        '</div>' +
      '</div></section>');

    var root = main();
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rp-product]');
      if (b) { rp.product = b.getAttribute('data-rp-product'); $$('[data-rp-product]', root).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); update(); return; }
      var s = e.target.closest('[data-star]');
      if (s) { var n = +s.getAttribute('data-star'); rp.star = rp.star === n ? 0 : n; update(); return; }
      if (e.target.closest('[data-rev-clear]')) { rp.star = 0; update(); }
    });
    root.addEventListener('change', function (e) { if (e.target.matches('[data-rev-sort]')) { rp.sort = e.target.value; update(); } });
    function update() {
      $('[data-rplist]', root).innerHTML = rpListHTML();
      $('[data-rpdist]', root).innerHTML = distHTML(rpStats(), true, rp.star);
    }
  };
  function rpStats() { return rp.product === 'all' ? REV.stats() : REV.productStats(rp.product); }
  function rpListHTML() {
    var list = REV.reviews.filter(function (r) { return (rp.product === 'all' || r.p === rp.product) && (!rp.star || r.r === rp.star); });
    if (rp.sort === 'high') list = list.slice().sort(function (a, b) { return b.r - a.r; });
    if (rp.sort === 'low') list = list.slice().sort(function (a, b) { return a.r - b.r; });
    var total = rp.product === 'all' ? REV.reviews.length : REV.forProduct(rp.product).length;
    return '<div class="rv-toolbar"><span class="small muted">' + T.t('reviews.showing', { n: list.length, total: total }) + (rp.star ? ' · <button type="button" class="textlink" data-rev-clear>' + T.t('reviews.clear') + '</button>' : '') + '</span>' +
      '<label><span class="sr-only">' + T.t('reviews.sort') + '</span><select class="select" data-rev-sort>' +
        ['default', 'high', 'low'].map(function (v) { return '<option value="' + v + '"' + (rp.sort === v ? ' selected' : '') + '>' + T.t('reviews.sort' + v.charAt(0).toUpperCase() + v.slice(1)) + '</option>'; }).join('') +
      '</select></label></div>' +
      '<div class="rv-list">' + (list.length ? list.map(function (r) { return T.reviewHTML(r); }).join('') : '<p class="rv-empty">' + T.t('reviews.none') + '</p>') + '</div>';
  }

  /* ═════════════════════════════ ABOUT ═════════════════════════════ */
  // About: who we are, what we carry, where we ship and how support works.
  // Every number comes from the catalogue or config, so nothing goes out of date.
  var BRANDS = ['ENGWE', 'Fiido', 'Himiway'];
  function regionNames() {
    var dn = null;
    try { dn = new Intl.DisplayNames([T.locale()], { type: 'region' }); } catch (e) {}
    return function (c) { return dn ? dn.of(c) : c; };
  }
  T.pages.about = function () {
    var c = CFG.company, name = regionNames(), nEU = CAT.euCountries.length;
    var countries = CAT.euCountries.map(function (k) { return { c: k, n: name(k) }; })
      .sort(function (a, b) { return a.n.localeCompare(b.n, T.locale()); });
    var fact = function (n, key, unit) {
      return '<div class="ab-fact"><dt>' + T.t(key) + '</dt><dd><b data-count-to="' + n + '">' + (T.reduceMotion ? n : '0') + '</b>' + (unit ? '<small>' + unit + '</small>' : '') + '</dd></div>';
    };
    var bike = function (p) {
      return '<li><a class="ab-bike" href="' + T.url(p.slug) + '">' +
        '<span class="ab-bike__img" style="--s:' + (p.cardScale || 1) + '"><img src="' + T.img(p.slug, p.cardImages[0], 560) + '" alt="" loading="lazy"></span>' +
        '<span class="ab-bike__txt"><span class="ab-bike__name">' + T.esc(p.name) + '</span><span class="ab-bike__for">' + T.t('about.for.' + p.slug) + '</span></span>' +
        T.icon('arrow', 'ab-bike__go') + '</a></li>';
    };
    var root = setMain(
      // Who we are
      '<section class="ab-hero"><div class="wrap ab-hero__inner">' +
        '<p class="label">' + T.t('about.eyebrow') + '</p>' +
        '<h1 class="display ab-hero__title">' + T.t('about.title') + '</h1>' +
        '<p class="lead ab-hero__lead">' + T.t('about.lead', { countries: nEU }) + '</p>' +
        '<dl class="ab-facts reveal">' +
          fact(BRANDS.length, 'about.fact.brands') + fact(CAT.products.length, 'about.fact.bikes') +
          fact(nEU, 'about.fact.countries') + fact(24, 'about.fact.reply', T.t('about.fact.h')) +
        '</dl>' +
      '</div>' +
      '<div class="wrap ab-strip">' +
        [['engwe-engine-pro-2', '02', '62% 40%'], ['fiido-x', '02', '50% 45%'], ['himiway-d5-2', '07', '40% 55%']].map(function (f, i) {
          return '<figure class="ab-strip__f reveal" style="--i:' + i + '"><img src="' + T.img(f[0], f[1], 1600) + '" srcset="' + T.srcset(f[0], f[1]) + '" sizes="(max-width: 760px) 90vw, 33vw" alt="" loading="' + (i ? 'lazy' : 'eager') + '" style="object-position:' + f[2] + '"></figure>';
        }).join('') +
      '</div></section>' +

      // What we carry, brand by brand
      '<section class="section" id="maerker"><div class="wrap">' +
        '<div class="ab-head ab-head--split reveal"><div><p class="label">' + T.t('about.carry.eyebrow') + '</p><h2 class="h1">' + T.t('about.carry.title', { brands: BRANDS.length }).replace('. ', '.<br>') + '</h2></div>' +
          '<p class="lead">' + T.t('about.carry.text') + '</p></div>' +
        '<div class="ab-brands">' + BRANDS.map(function (b, i) {
          var list = CAT.products.filter(function (p) { return p.brand === b; });
          return '<article class="ab-brand reveal" style="--i:' + i + '">' +
            '<header class="ab-brand__head">' + T.brandLogo(b, 'ab-brand__logo') +
              '<p class="ab-brand__n">' + T.t(list.length === 1 ? 'home.brand.one' : 'home.brand.n', { n: list.length }) + '</p>' +
              '<p class="ab-brand__txt">' + T.t('about.brand.' + b.toLowerCase()) + '</p>' +
              '<a class="link-arrow" href="elcykler.html?filter=' + b.toLowerCase() + '">' + T.t('about.brand.see', { brand: b }) + T.icon('arrow', 'arrow') + '</a>' +
            '</header>' +
            '<ul class="ab-brand__bikes" role="list">' + list.map(bike).join('') + '</ul>' +
          '</article>';
        }).join('') + '</div>' +
      '</div></section>' +

      // Where we ship
      '<section class="section section--white" id="levering"><div class="wrap ab-ship">' +
        '<div class="ab-ship__copy reveal"><p class="label">' + T.t('about.ship.eyebrow') + '</p><h2 class="h1">' + T.t('about.ship.title') + '</h2>' +
          '<p class="lead">' + T.t('about.ship.text', { countries: nEU, time: shipTime() }) + '</p>' +
          '<ul class="ab-ship__facts" role="list">' +
            [['truck', 'about.ship.f1'], ['euro', 'about.ship.f2'], ['pin', 'about.ship.f3']].map(function (f) {
              return '<li>' + T.icon(f[0]) + '<span>' + T.t(f[1], { time: shipTime() }) + '</span></li>';
            }).join('') +
          '</ul>' +
          '<p class="ab-ship__lh">' + T.t('about.ship.list') + '</p>' +
          '<ul class="ab-ship__list" role="list">' + countries.map(function (o) {
            return '<li data-c="' + o.c + '">' + T.esc(o.n) + '</li>';
          }).join('') + '</ul>' +
        '</div>' +
        '<figure class="ab-map reveal" data-eumap aria-hidden="true">' +
          '<div class="ab-map__svg"></div>' +
          '<span class="ab-map__tip" hidden></span>' +
        '</figure>' +
      '</div></section>' +

      // Support
      '<section class="section" id="hjaelp"><div class="wrap ab-help">' +
        '<div class="ab-help__copy reveal"><p class="label">' + T.t('about.help.eyebrow') + '</p><h2 class="h1">' + T.t('about.help.title') + '</h2>' +
          '<p class="lead">' + T.t('about.help.text') + '</p>' +
          '<dl class="ab-help__facts">' +
            '<div><dt>' + T.t('about.help.email') + '</dt><dd><a href="mailto:' + T.esc(c.email) + '">' + T.esc(c.email) + '</a></dd></div>' +
            '<div><dt>' + T.t('about.help.hours') + '</dt><dd>' + T.esc(T.L(c.hours)) + '</dd></div>' +
            '<div><dt>' + T.t('about.help.reply') + '</dt><dd>' + T.t('about.help.replyv') + '</dd></div>' +
            '<div><dt>' + T.t('about.help.lang') + '</dt><dd>' + T.t('about.help.langv') + '</dd></div>' +
          '</dl>' +
        '</div>' +
        '<ul class="ab-help__cards" role="list">' + [['bike', 1], ['wrench', 2], ['shield', 3]].map(function (h, i) {
          return '<li class="ab-hcard reveal" style="--i:' + i + '"><span class="ab-hcard__ic">' + T.icon(h[0]) + '</span>' +
            '<h3 class="h3">' + T.t('about.help.' + h[1] + '.t') + '</h3><p>' + T.t('about.help.' + h[1] + '.d') + '</p></li>';
        }).join('') + '</ul>' +
      '</div></section>' +

      // Onwards
      '<section class="ab-cta"><div class="wrap ab-cta__inner reveal">' +
        '<h2 class="h1">' + T.t('about.cta.title') + '</h2>' +
        '<p class="lead">' + T.t('about.cta.text') + '</p>' +
        '<div class="row" style="gap:12px;flex-wrap:wrap"><a class="btn btn--volt" href="elcykler.html">' + T.t('about.cta') + T.icon('arrow', 'arrow') + '</a>' +
        '<a class="btn btn--ghost-light" href="mailto:' + T.esc(c.email) + '">' + T.t('about.cta.mail') + '</a></div>' +
      '</div></section>');

    var facts = $('.ab-facts', root);
    if (facts) {
      if (T.reduceMotion || !('IntersectionObserver' in window)) countUp(facts);
      else { var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { countUp(facts); io.disconnect(); } }, { threshold: 0.4 }); io.observe(facts); }
    }
    bindEuMap(root, name);
  };

  // The EU map: drawn from Natural Earth (public domain), loaded once and inlined
  // so it can be styled and hovered. On first view the 27 countries fill in from
  // west to east; the country list and the map highlight together.
  var euMapSVG = null;
  function bindEuMap(root, name) {
    var fig = $('[data-eumap]', root); if (!fig) return;
    var box = $('.ab-map__svg', fig), tip = $('.ab-map__tip', fig), list = $('.ab-ship__list', root);
    function mount(svg) {
      box.innerHTML = svg;
      var s = box.querySelector('svg'); if (!s) return;
      s.setAttribute('focusable', 'false');
      // a west-to-east sweep: each country and its capital wait by how far east they are
      $$('.eum__caps circle', s).forEach(function (cc) {
        var d = ((+cc.getAttribute('cx') - 90) / 820 * 1.1).toFixed(2) + 's';
        cc.style.setProperty('--d', d);
        $$('.eum__eu [data-c="' + cc.getAttribute('data-c') + '"]', s).forEach(function (land) { land.style.setProperty('--d', d); });
      });
      function show(code, on, ev) {
        $$('[data-c="' + code + '"]', fig).forEach(function (el) { el.classList.toggle('is-hot', on); });
        if (list) $$('[data-c="' + code + '"]', list).forEach(function (el) { el.classList.toggle('is-hot', on); });
        if (!on) { tip.hidden = true; return; }
        tip.textContent = name(code);
        var r = fig.getBoundingClientRect(), x, y;
        if (ev && ev.clientX) { x = ev.clientX - r.left; y = ev.clientY - r.top; }
        else { var cap = s.querySelector('.eum__caps [data-c="' + code + '"]'), b = (cap || s.querySelector('.eum__eu [data-c="' + code + '"]')).getBoundingClientRect(); x = b.left + b.width / 2 - r.left; y = b.top - r.top; }
        tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.hidden = false;
      }
      var cur = null;
      s.addEventListener('pointermove', function (e) {
        var t = e.target.closest && e.target.closest('[data-c]'), code = t ? t.getAttribute('data-c') : null;
        if (code !== cur) { if (cur) show(cur, false); cur = code; }
        if (code) show(code, true, e);
      });
      s.addEventListener('pointerleave', function () { if (cur) show(cur, false); cur = null; });
      if (list) {
        list.addEventListener('pointerover', function (e) { var li = e.target.closest('li[data-c]'); if (li) show(li.getAttribute('data-c'), true); });
        list.addEventListener('pointerout', function (e) { var li = e.target.closest('li[data-c]'); if (li) show(li.getAttribute('data-c'), false); });
      }
      if (T.reduceMotion || !('IntersectionObserver' in window)) fig.classList.add('is-live');
      else { var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { fig.classList.add('is-live'); io.disconnect(); } }, { threshold: 0.35 }); io.observe(fig); }
    }
    if (euMapSVG) return mount(euMapSVG);
    fetch('assets/img/eu-map.svg').then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      if (!t) return; euMapSVG = t; if (fig.isConnected) mount(t);
    }).catch(function () {});
  }

  /* ═════════════════════════════ SUPPORT ═════════════════════════════ */
  T.pages.service = function () {
    var c = CFG.company;
    setMain(
      '<section class="page-hero"><div class="wrap"><h1 class="h1">' + T.t('svc.title') + '</h1><p class="lead">' + T.t('svc.lead') + '</p></div></section>' +
      '<section class="section" id="kontakt"><div class="wrap contact-grid">' +
        '<div class="stack">' +
          '<div class="contact-card"><h2 class="small-h">' + T.t('svc.contact') + '</h2><dl>' +
            '<div><dt>' + T.t('svc.email') + '</dt><dd><a class="textlink" href="mailto:' + T.esc(c.email) + '">' + T.esc(c.email) + '</a></dd></div>' +
            '<div><dt>' + T.t('svc.hours') + '</dt><dd>' + T.esc(T.L(c.hours)) + '</dd></div>' +
            (T.filled(c.address) ? '<div><dt>' + T.t('svc.address') + '</dt><dd>' + T.companyLines({ email: false }).filter(function (l) { return l.indexOf(T.t('footer.cvr')) !== 0; }).join('<br>') + '</dd></div>' : '') +
            (T.filled(c.cvr) ? '<div><dt>' + T.t('svc.cvr') + '</dt><dd>' + T.esc(c.cvr) + '</dd></div>' : '') +
          '</dl></div>' +
          '<div class="contact-card"><h2 class="small-h">' + T.t('svc.links') + '</h2><ul role="list" style="display:grid;gap:12px">' +
            [['fortrydelsesret.html', 'footer.returns'], ['handelsbetingelser.html#reklamation', 'footer.complaints'], ['handelsbetingelser.html#levering', 'footer.shipping'], ['handelsbetingelser.html', 'footer.terms'], ['privatlivspolitik.html', 'footer.privacy']].map(function (l) {
              return '<li><a class="link" href="' + l[0] + '">' + T.t(l[1]) + T.icon('arrow') + '</a></li>';
            }).join('') + '</ul></div>' +
        '</div>' +
        '<form class="contact-card" data-contact-form novalidate><h2 class="h3">' + T.t('svc.form.title') + '</h2>' +
          '<div class="co__row"><div class="field"><label for="cf-name">' + T.t('svc.form.name') + '</label><input class="input" id="cf-name" name="name" autocomplete="name" required></div>' +
          '<div class="field"><label for="cf-email">' + T.t('svc.email') + '</label><input class="input" id="cf-email" name="email" type="email" autocomplete="email" required></div></div>' +
          '<div class="co__row"><div class="field"><label for="cf-topic">' + T.t('svc.form.topic') + '</label><select class="select" id="cf-topic" name="topic">' +
            ['bike', 'order', 'return', 'complaint', 'other'].map(function (k) { return '<option value="' + k + '">' + T.t('svc.topic.' + k) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label for="cf-order">' + T.t('svc.form.order') + '</label><input class="input" id="cf-order" name="order"></div></div>' +
          '<div class="field"><label for="cf-msg">' + T.t('svc.form.msg') + '</label><textarea class="textarea" id="cf-msg" name="message" required></textarea></div>' +
          '<input type="text" name="bot-field" tabindex="-1" autocomplete="off" class="sr-only" aria-hidden="true">' +
          '<p class="field__error" role="alert" hidden></p>' +
          '<div class="row between"><p class="form-note" style="max-width:40ch">' + T.t('svc.form.consent') + '</p><button class="btn btn--primary" type="submit">' + T.t('svc.form.send') + T.icon('arrow', 'arrow') + '</button></div>' +
        '</form>' +
      '</div></section>' +
      '<section class="section section--white" id="faq"><div class="wrap">' + faqHTML() + '</div></section>');

    var form = $('[data-contact-form]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('.field__error', form);
      var data = {}; $$('input,select,textarea', form).forEach(function (el) { if (el.name) data[el.name] = el.value.trim(); });
      if (data['bot-field']) return;
      var bad = !data.name ? 'cf-name' : !T.validEmail(data.email) ? 'cf-email' : !data.message ? 'cf-msg' : null;
      $$('[aria-invalid]', form).forEach(function (x) { x.removeAttribute('aria-invalid'); });
      if (bad) { var el = document.getElementById(bad); el.setAttribute('aria-invalid', 'true'); el.focus(); err.hidden = false; err.textContent = bad === 'cf-email' ? T.t('form.invalidEmail') : T.t('co.required'); return; }
      err.hidden = true;
      delete data['bot-field'];
      var btn = $('button[type="submit"]', form); btn.disabled = true;
      T.submitForm('contact', data).then(function () {
        form.innerHTML = '<div class="stockbox__ok">' + T.icon('checkc') + '<span>' + T.t('svc.form.ok') + '</span></div>';
      }).catch(function () {
        btn.disabled = false; err.hidden = false;
        err.innerHTML = T.t('form.fail', { mailto: T.mailto('[' + T.t('svc.topic.' + data.topic) + '] ' + data.name, data.message + '\n\n' + data.name + '\n' + data.email + (data.order ? '\n#' + data.order : '')) });
      });
    });
  };


  /* ───────────────────────── Legal pages (static text, company details filled in from config.js) ───────────────────────── */
  T.pages.legal = function () {
    var c = CFG.company;
    $$('[data-company]').forEach(function (el) { el.innerHTML = T.companyLines().join('<br>'); });
    $$('[data-company-inline]').forEach(function (el) { el.innerHTML = T.companyLines({ link: false }).filter(function (l) { return l.indexOf(T.t('footer.cvr')) !== 0; }).join(', '); });
    $$('[data-co-mail]').forEach(function (el) { el.href = 'mailto:' + c.email; el.textContent = c.email; });
    $$('[data-cfg]').forEach(function (el) { el.innerHTML = T.co(T.L(CFG.shipping[el.getAttribute('data-cfg')])); });

    // Give the headings of the visible language the anchor ids (#levering, #formular …)
    $$('[data-anchor]').forEach(function (h) {
      if (h.offsetParent !== null) h.id = h.getAttribute('data-anchor'); else h.removeAttribute('id');
    });

    var doc = document.body.getAttribute('data-doc');
    var docs = [
      { id: 'terms', href: 'handelsbetingelser.html', key: 'footer.terms' },
      { id: 'withdraw', href: 'fortrydelsesret.html', key: 'footer.returns' },
      { id: 'privacy', href: 'privatlivspolitik.html', key: 'footer.privacy' }
    ];
    var toc = $('[data-legal-toc]');
    if (toc) {
      var secs = $$('h2[data-anchor]').filter(function (h) { return h.offsetParent !== null; });
      toc.innerHTML =
        docs.map(function (d) { return '<a href="' + d.href + '"' + (d.id === doc ? ' aria-current="page"' : '') + '>' + T.t(d.key) + '</a>'; }).join('') +
        '<span class="small-h toc-sec" style="margin:22px 0 8px">' + T.t('legal.onPage') + '</span>' +
        secs.map(function (h) { return '<a class="toc-sec" href="#' + h.id + '">' + T.esc(h.textContent.replace(/^\d+\.\s*/, '')) + '</a>'; }).join('');
    }
    if (location.hash && !T._legalScrolled) {
      T._legalScrolled = true;
      var target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(function () { target.scrollIntoView(); }, 30);
    }
  };
  /* ───────────────────────── 404 ───────────────────────── */
  T.pages.notfound = function () {
    setMain('<section class="nf"><div class="stack" style="justify-items:center;gap:22px">' +
      '<p class="display" aria-hidden="true">404<span class="dot">.</span></p>' +
      '<h1 class="h2">' + T.L({ da: 'Siden findes ikke', en: 'This page does not exist' }) + '</h1>' +
      '<p class="lead" style="max-width:44ch">' + T.L({ da: 'Linket kan være gammelt, eller siden er flyttet. Prøv forsiden eller se alle vores elcykler.', en: 'The link may be old, or the page has moved. Try the front page or see all our e-bikes.' }) + '</p>' +
      '<div class="row" style="gap:12px;justify-content:center"><a class="btn btn--primary" href="elcykler.html">' + T.t('cart.browse') + T.icon('arrow', 'arrow') + '</a>' +
      '<a class="btn btn--ghost" href="index.html">' + T.t('nav.home') + '</a></div></div></section>');
  };
})();
