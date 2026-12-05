/*!
 * TREKON — motion
 * ------------------------------------------------------------------
 *  • Living waves: thin lime lines drawn on a <canvas> that ripple in
 *    place and bend away from the pointer. Only animate while visible.
 *  • Rolling countdown: every digit rolls like an odometer, with a thin
 *    lime line underneath that shrinks as the sale runs out.
 *  • Smooth scrolling for mouse wheels and trackpads (phones keep their
 *    own native scrolling).
 * Everything stands still for visitors who ask for reduced motion.
 */
(function () {
  'use strict';
  var T = window.Trekon, CAT = T.cat;
  var mq = function (q) { return window.matchMedia ? window.matchMedia(q).matches : false; };
  var REDUCE = mq('(prefers-reduced-motion: reduce)');
  T.reduceMotion = REDUCE;
  // Line colour comes from the CSS variable --wave (lime, or gold in the Christmas look)
  function waveColor() { return (getComputedStyle(document.documentElement).getPropertyValue('--wave') || '').trim() || '#C8F03C'; }

  /* ═════════════════════════════ Living waves ═════════════════════════════ */
  // Markup only; the engine below finds new canvases by itself.
  T.wavesHTML = function (cls, n) {
    return '<canvas class="waves' + (cls ? ' ' + cls : '') + '" data-waves="' + (n || 16) + '" aria-hidden="true"></canvas>';
  };

  var LIVE = [];
  var pointer = { x: -1e5, y: -1e5 };
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { var w = find(en.target); if (w) { w.visible = en.isIntersecting; if (w.visible) kick(); } });
  }, { rootMargin: '80px 0px' }) : null;
  var ro = 'ResizeObserver' in window ? new ResizeObserver(function (entries) {
    entries.forEach(function (en) { var w = find(en.target); if (w) { size(w); draw(w, performance.now()); } });
  }) : null;

  function find(cv) { for (var i = 0; i < LIVE.length; i++) if (LIVE[i].cv === cv) return LIVE[i]; return null; }
  function size(w) {
    var r = w.cv.getBoundingClientRect();
    w.dpr = Math.min(2, window.devicePixelRatio || 1);
    w.w = r.width; w.h = r.height;
    w.cv.width = Math.max(1, Math.round(r.width * w.dpr));
    w.cv.height = Math.max(1, Math.round(r.height * w.dpr));
  }
  function addWave(cv) {
    cv.setAttribute('data-live', '');
    var w = { cv: cv, ctx: cv.getContext('2d'), n: +cv.getAttribute('data-waves') || 16, w: 0, h: 0, dpr: 1, ix: 0, iy: 0, force: 0, visible: !io, seed: Math.random() * 100, color: waveColor() };
    if (!w.ctx) return;
    LIVE.push(w);
    size(w);
    if (io) io.observe(cv);
    if (ro) ro.observe(cv);
    draw(w, performance.now());
    kick();
  }

  // The same ribbon as before (it pinches and widens across 1440 × 400 units,
  // scaled to cover the box), now moving in place over time.
  function draw(w, now) {
    var ctx = w.ctx, cw = w.w, ch = w.h;
    if (!cw || !ch) return;
    ctx.setTransform(w.dpr, 0, 0, w.dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    var W = 1440, H = 400, sc = Math.max(cw / W, ch / H), ox = (cw - W * sc) / 2, oy = (ch - H * sc) / 2;
    var tt = REDUCE ? 0 : now * 0.001 + w.seed;
    var step = Math.max(8, cw / 150), n = w.n, TAU = Math.PI * 2;
    var breathe = Math.sin(tt * 0.21) * 0.6;
    var f = w.force, ix = w.ix, iy = w.iy;
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = w.color;
    ctx.lineJoin = 'round';
    for (var i = 0; i < n; i++) {
      var t = n > 1 ? i / (n - 1) - 0.5 : 0;
      ctx.globalAlpha = 0.9 - Math.abs(t) * 2 * 0.62;
      ctx.beginPath();
      var px = 0, py = 0;
      for (var x = -step, k = 0; x <= cw + step; x += step, k++) {
        var u = (x - ox) / sc;
        var a = TAU * u / W + tt * 0.11;
        var spread = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(2 * a + 1.1 + breathe));
        var y = H / 2 + Math.sin(a + 0.6) * H * 0.2 + t * H * 0.62 * spread +
          Math.sin(3 * a + t * 2.4 + tt * 0.9) * H * 0.035 +
          Math.sin(2.3 * a - tt * 0.7 + i * 0.42) * H * 0.016;
        var sy = oy + y * sc;
        if (f > 0.01) { // bend away from the pointer, like a finger in water
          var dx = x - ix, dy = sy - iy;
          var g = Math.exp(-(dx * dx) / 26000 - (dy * dy) / 9000);
          sy += (dy >= 0 ? 1 : -1) * g * 30 * f;
        }
        if (k === 0) ctx.moveTo(x, sy);
        else ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + sy) / 2);
        px = x; py = sy;
      }
      ctx.lineTo(px, py);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  var running = false;
  function frame(now) {
    running = false;
    var any = false;
    for (var k = LIVE.length - 1; k >= 0; k--) {
      var w = LIVE[k];
      if (!w.cv.isConnected) { if (io) io.unobserve(w.cv); if (ro) ro.unobserve(w.cv); LIVE.splice(k, 1); continue; }
      if (!w.visible) continue;
      any = true;
      // Ease the pointer so the lines glide instead of snapping
      var r = w.cv.getBoundingClientRect();
      var lx = pointer.x - r.left, ly = pointer.y - r.top;
      var inside = lx > -40 && ly > -40 && lx < r.width + 40 && ly < r.height + 40;
      if (inside && w.force < 0.02) { w.ix = lx; w.iy = ly; }
      w.ix += (lx - w.ix) * 0.14; w.iy += (ly - w.iy) * 0.14;
      w.force += ((inside ? 1 : 0) - w.force) * 0.06;
      draw(w, now);
    }
    if (any && !document.hidden) { running = true; requestAnimationFrame(frame); }
  }
  function kick() { if (!running && !REDUCE && LIVE.length) { running = true; requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  if (!REDUCE && mq('(hover: hover)')) {
    window.addEventListener('pointermove', function (e) { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', function () { pointer.x = pointer.y = -1e5; });
  }

  /* ═════════════════════════════ Rolling countdown ═════════════════════════════ */
  var pad = function (n) { return String(n).padStart(2, '0'); };
  // A reel of digits: a spare slot on top (for wrapping 0 → 9), then 0–9.
  // Slot i shows at translateY(-i em); digit d sits in slot d + 1.
  var REEL = '<b class="cd__spare">0</b>' + '0123456789'.split('').map(function (d) { return '<b>' + d + '</b>'; }).join('');
  function digitsHTML(str) {
    return str.split('').map(function (d) {
      return '<span class="cd__d" data-v="' + d + '"><span class="cd__reel" style="transform:translateY(-' + (+d + 1) + 'em)">' + REEL + '</span></span>';
    }).join('');
  }
  function campaignFraction(ms) {
    var c = CAT.campaign, start = c.starts ? new Date(c.starts).getTime() : 0, end = new Date(c.ends).getTime();
    if (!start || end <= start) return 1;
    return Math.max(0, Math.min(1, ms / (end - start)));
  }
  function cdLabel(l) { return T.t('bw.endsIn', { t: T.countdownText() }); }

  T.countdownHTML = function (cls) {
    var l = T.timeLeft();
    var units = [['d', l.d, 'cd.days'], ['h', l.h, 'cd.hours'], ['m', l.m, 'cd.mins'], ['s', l.s, 'cd.secs']];
    return '<div class="cd cd--roll' + (cls ? ' ' + cls : '') + '" role="timer" aria-label="' + T.esc(cdLabel(l)) + '" data-cd>' +
      '<div class="cd__units">' + units.map(function (u, i) {
        return (i ? '<span class="cd__sep" aria-hidden="true"></span>' : '') +
          '<div class="cd__u"><span class="cd__n" data-cd-unit="' + u[0] + '" aria-hidden="true">' + digitsHTML(pad(u[1])) + '</span><small>' + T.t(u[2]) + '</small></div>';
      }).join('') + '</div>' +
      '<div class="cd__bar" aria-hidden="true"><i data-cd-bar style="transform:scaleX(' + campaignFraction(l.ms).toFixed(4) + ')"></i></div>' +
    '</div>';
  };

  function setReel(reel, slot, animate) {
    if (!animate) { reel.style.transition = 'none'; reel.style.transform = 'translateY(-' + slot + 'em)'; void reel.offsetHeight; reel.style.transition = ''; }
    else reel.style.transform = 'translateY(-' + slot + 'em)';
  }
  function roll(d, v) {
    var cur = +d.getAttribute('data-v');
    if (cur === v) return;
    d.setAttribute('data-v', v);
    var reel = d.firstChild;
    if (REDUCE || document.hidden) { setReel(reel, v + 1, false); return; }
    if (v > cur) {
      // Counting down past zero (0 → 9, 0 → 5 …): roll on into the spare slot, then jump back unseen
      reel.firstChild.textContent = v;
      setReel(reel, 0, true);
      clearTimeout(d._t);
      d._t = setTimeout(function () { if (+d.getAttribute('data-v') === v) setReel(reel, v + 1, false); }, 700);
    } else setReel(reel, v + 1, true);
  }
  function setUnit(el, str) {
    var ds = el.querySelectorAll('.cd__d');
    if (ds.length !== str.length) { el.innerHTML = digitsHTML(str); return; }
    for (var k = 0; k < ds.length; k++) roll(ds[k], +str.charAt(k));
  }

  var wasActive = CAT.campaignActive(), lastLabel = 0;
  setInterval(function () {
    if (wasActive && !CAT.campaignActive()) { wasActive = false; if (T.refresh) T.refresh(); return; } // sale just ended: normal prices everywhere
    var l = T.timeLeft();
    var labelNow = Date.now() - lastLabel > 60000;
    document.querySelectorAll('[data-cd]').forEach(function (cd) {
      ['d', 'h', 'm', 's'].forEach(function (u) { var el = cd.querySelector('[data-cd-unit="' + u + '"]'); if (el) setUnit(el, pad(l[u])); });
      var bar = cd.querySelector('[data-cd-bar]'); if (bar) bar.style.transform = 'scaleX(' + campaignFraction(l.ms).toFixed(4) + ')';
      if (labelNow) cd.setAttribute('aria-label', cdLabel(l));
    });
    if (labelNow) lastLabel = Date.now();
    document.querySelectorAll('[data-cd-text]').forEach(function (el) { el.textContent = T.t(el.getAttribute('data-cd-text') || 'bw.endsIn', { t: T.countdownText() }); });
  }, 1000);

  /* ═════════════════════════════ Smooth scrolling ═════════════════════════════ */
  // Wheel and trackpad only. Touch, keyboard, scrollbar and anchor links stay native.
  var smooth = { target: 0, current: 0, on: false };
  function maxScroll() { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); }
  function layerOpen() {
    return document.documentElement.classList.contains('no-scroll') || !!document.querySelector('.drawer.is-open, .mnav.is-open, .lightbox.is-open');
  }
  function scrollsInside(el, dy) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (el.scrollHeight <= el.clientHeight + 1) continue;
      var oy = getComputedStyle(el).overflowY;
      if (oy !== 'auto' && oy !== 'scroll') continue;
      if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
    return false;
  }
  function stepScroll() {
    smooth.current += (smooth.target - smooth.current) * 0.12;
    if (Math.abs(smooth.target - smooth.current) < 0.4) { smooth.current = smooth.target; smooth.on = false; }
    window.scrollTo(0, smooth.current);
    if (smooth.on) requestAnimationFrame(stepScroll);
    else document.documentElement.style.scrollBehavior = '';
  }
  function stopSmooth() { if (smooth.on) { smooth.on = false; document.documentElement.style.scrollBehavior = ''; } }
  T.stopSmoothScroll = stopSmooth;
  if (!REDUCE && mq('(pointer: fine)')) {
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || layerOpen()) return;
      var dy = e.deltaY * (e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (scrollsInside(e.target, dy)) return;
      e.preventDefault();
      if (!smooth.on) smooth.target = smooth.current = window.scrollY;
      smooth.target = Math.max(0, Math.min(maxScroll(), smooth.target + dy));
      if (!smooth.on) { smooth.on = true; document.documentElement.style.scrollBehavior = 'auto'; requestAnimationFrame(stepScroll); }
    }, { passive: false });
    ['keydown', 'pointerdown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, stopSmooth, { passive: true }); });
    window.addEventListener('scroll', function () { if (!smooth.on) smooth.target = smooth.current = window.scrollY; }, { passive: true });
  }

  /* ═════════════════════════════ Snow ═════════════════════════════ */
  // Soft flakes with a little depth: near ones are bigger, softer and faster.
  // Only falls while the canvas is on screen; still for reduced motion.
  T.snowHTML = function (cls, density) {
    return '<canvas class="snow' + (cls ? ' ' + cls : '') + '" data-snow="' + (density || 1) + '" aria-hidden="true"></canvas>';
  };
  var SNOW = [], SOFT = null, snowRun = false, snowLast = 0;
  var snowIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { SNOW.forEach(function (s) { if (s.cv === en.target) { s.visible = en.isIntersecting; if (s.visible) snowKick(); } }); });
  }) : null;
  var snowRO = 'ResizeObserver' in window ? new ResizeObserver(function (entries) {
    entries.forEach(function (en) { SNOW.forEach(function (s) { if (s.cv === en.target) { snowSize(s); drawSnow(s, 0); } }); });
  }) : null;
  function softFlake() {
    if (SOFT) return SOFT;
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,.95)'); grd.addColorStop(.38, 'rgba(255,255,255,.7)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    return (SOFT = c);
  }
  // Page-wide snow falls over white too, so its flakes carry a faint cool shadow
  var SHADOWED = null;
  function shadowFlake() {
    if (SHADOWED) return SHADOWED;
    var c = document.createElement('canvas'); c.width = c.height = 32;
    var g = c.getContext('2d');
    g.shadowColor = 'rgba(64, 84, 112, .55)'; g.shadowBlur = 3; g.shadowOffsetY = .6;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 8, 0, 6.2832); g.fill();
    return (SHADOWED = c);
  }
  function newFlake(s, anywhere) {
    var z = Math.pow(Math.random(), 1.7);
    if (s.page) return { x: Math.random() * s.w, y: anywhere ? Math.random() * s.h : -12, z: z, r: .9 + z * 2, v: 14 + z * 30, sw: .4 + Math.random() * .8, ph: Math.random() * 6.3, a: .6 + z * .4 };
    return { x: Math.random() * s.w, y: anywhere ? Math.random() * s.h : -12, z: z, r: .7 + z * 2.5, v: 16 + z * 44, sw: .5 + Math.random(), ph: Math.random() * 6.3, a: .3 + z * .55 };
  }
  function snowSize(s) {
    var r = s.cv.getBoundingClientRect();
    s.dpr = Math.min(s.page ? 1.5 : 2, window.devicePixelRatio || 1); s.w = r.width; s.h = r.height;
    s.cv.width = Math.max(1, Math.round(s.w * s.dpr)); s.cv.height = Math.max(1, Math.round(s.h * s.dpr));
    var want = s.page ? Math.round(Math.min(s.w < 700 ? 26 : 56, s.w * s.h / 17000 * s.density))
      : Math.round(Math.min(s.w < 700 ? 70 : 170, s.w * s.h / 8500 * s.density));
    while (s.flakes.length < want) s.flakes.push(newFlake(s, true));
    s.flakes.length = want;
  }
  function drawSnow(s, dt) {
    var g = s.ctx, w = s.w, h = s.h, t = performance.now() / 1000, wind = 8 + Math.sin(t * .11) * 9;
    if (!w || !h) return;
    g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#fff';
    for (var i = 0; i < s.flakes.length; i++) {
      var f = s.flakes[i];
      if (dt) {
        f.y += f.v * dt;
        f.x += (wind * (.35 + f.z) + Math.sin(t * f.sw + f.ph) * 14 * (.3 + f.z)) * dt;
        if (f.y > h + 12) f = s.flakes[i] = newFlake(s, false);
        if (f.x > w + 12) f.x -= w + 24; else if (f.x < -12) f.x += w + 24;
      }
      g.globalAlpha = f.a;
      if (s.page) { var e = f.r * 4; g.drawImage(shadowFlake(), f.x - e / 2, f.y - e / 2, e, e); }
      else if (f.z > .78) { var d = f.r * 4.4; g.drawImage(softFlake(), f.x - d / 2, f.y - d / 2, d, d); }
      else { g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.2832); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  function addSnow(cv) {
    cv.setAttribute('data-live', '');
    var s = { cv: cv, ctx: cv.getContext('2d'), density: +cv.getAttribute('data-snow') || 1, page: cv.classList.contains('snow--page'), flakes: [], visible: !snowIO, w: 0, h: 0, dpr: 1 };
    if (!s.ctx) return;
    SNOW.push(s); snowSize(s); drawSnow(s, 0);
    if (snowIO) snowIO.observe(cv);
    if (snowRO) snowRO.observe(cv);
    snowKick();
  }
  function snowFrame(now) {
    snowRun = false;
    var dt = Math.min(.05, (now - snowLast) / 1000), any = false;
    snowLast = now;
    for (var k = SNOW.length - 1; k >= 0; k--) {
      var s = SNOW[k];
      if (!s.cv.isConnected) { if (snowIO) snowIO.unobserve(s.cv); if (snowRO) snowRO.unobserve(s.cv); SNOW.splice(k, 1); continue; }
      if (!s.visible) continue;
      any = true; drawSnow(s, dt);
    }
    if (any && !document.hidden) { snowRun = true; requestAnimationFrame(snowFrame); }
  }
  function snowKick() { if (!snowRun && !REDUCE && SNOW.length) { snowRun = true; snowLast = performance.now(); requestAnimationFrame(snowFrame); } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) snowKick(); });

  /* ═════════════════════════════ Garland ═════════════════════════════ */
  // A fir garland along the bottom of the header (Christmas look): sprigs of needles
  // drawn once to the header's width, holly and berries where the swags meet, a crust
  // of snow on top, and string-light bulbs (red and warm white) that twinkle.
  T.garlandHTML = function () { return '<div class="xgarland" data-garland aria-hidden="true"><canvas></canvas></div>'; };
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var BACK = ['#0A2A17', '#0D321C', '#103A21'];
  var MID = ['#164A2A', '#1B5631', '#205F37', '#1A5230'];
  var FRONT = ['#2A7143', '#33804D', '#3E8E57', '#4B9B62'];

  // Holly leaf: base at 0, tip at len; scalloped edges between four spikes a side
  var LEAF = [[.06,-.2,.2,-.33],[.3,-.19,.45,-.38],[.56,-.21,.7,-.33],[.8,-.17,.9,-.22],[.94,-.1,1,0],
              [.94,.1,.9,.22],[.8,.17,.7,.33],[.56,.21,.45,.38],[.3,.19,.2,.33],[.06,.2,0,0]];
  function hollyLeaf(g, x, y, ang, len, tone) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(len, len);
    g.beginPath(); g.moveTo(0, 0);
    LEAF.forEach(function (q) { g.quadraticCurveTo(q[0], q[1], q[2], q[3]); });
    g.closePath();
    var grd = g.createLinearGradient(0, -.38, 0, .38);
    grd.addColorStop(0, tone ? '#34914F' : '#2A8046'); grd.addColorStop(.5, tone ? '#1E7038' : '#186132'); grd.addColorStop(1, '#0C3F20');
    g.fillStyle = grd; g.fill();
    g.save(); g.clip(); g.fillStyle = 'rgba(0,20,8,.22)'; g.fillRect(0, .005, 1.1, .5); g.restore();
    g.lineWidth = .9 / len; g.strokeStyle = 'rgba(4,28,12,.6)'; g.stroke();
    g.beginPath(); g.moveTo(.03, 0); g.quadraticCurveTo(.5, -.03, .96, 0);
    g.strokeStyle = 'rgba(200,235,180,.6)'; g.lineWidth = .8 / len; g.stroke();
    g.beginPath(); g.ellipse(.42, -.13, .2, .05, -.1, 0, 6.2832); g.fillStyle = 'rgba(255,255,255,.2)'; g.fill();
    g.restore();
  }
  function berry(g, x, y, r) {
    g.save();
    g.beginPath(); g.arc(x + r * .18, y + r * .3, r, 0, 6.2832); g.fillStyle = 'rgba(40,0,6,.35)'; g.fill();
    var grd = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
    grd.addColorStop(0, '#FF6B6B'); grd.addColorStop(.35, '#E01A2C'); grd.addColorStop(1, '#8A0815');
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fillStyle = grd; g.fill();
    g.beginPath(); g.arc(x - r * .38, y - r * .38, r * .26, 0, 6.2832); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
    g.beginPath(); g.arc(x + r * .3, y + r * .35, r * .12, 0, 6.2832); g.fillStyle = 'rgba(30,0,4,.6)'; g.fill();
    g.restore();
  }

  function buildGarland(el) {
    var cv = el.querySelector('canvas'), w = Math.round(el.getBoundingClientRect().width), h = el.getBoundingClientRect().height;
    if (!w || !cv || el._w === w) return;
    el._w = w;
    var dpr = Math.min(2, window.devicePixelRatio || 1), phone = w < 700, sc = phone ? .82 : 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var g = cv.getContext('2d'); if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    var base = phone ? 13 : 16, dip = phone ? 9 : 13, n = Math.max(2, Math.round(w / (phone ? 190 : 280))), span = w / n;
    var rand = rng(7);
    function ropeY(x) { var t = ((x % span) + span) % span / span; return base + dip * 4 * t * (1 - t); }
    g.lineCap = 'round';
    // dark core so the garland has body
    g.save(); g.filter = 'blur(' + (3 * sc).toFixed(1) + 'px)'; g.strokeStyle = '#0A2414'; g.lineWidth = 12 * sc;
    g.beginPath(); for (var cx = -10; cx <= w + 10; cx += 4) { if (cx === -10) g.moveTo(cx, ropeY(cx)); else g.lineTo(cx, ropeY(cx)); } g.stroke(); g.restore();
    // fir sprigs: a twig with needles down both sides, overlapping like scales
    function sprigs(cols, step, lmin, lmax, nlen, wdt, spread, off) {
      for (var x = -20 + off; x < w + 20; x += step * (.7 + rand() * .6)) {
        var y = ropeY(x) + (rand() - .5) * spread * sc;
        var tan = Math.atan((ropeY(x + 1) - ropeY(x - 1)) / 2);
        var side = rand() < .5 ? -1 : 1, fwd = rand() < .62 ? 1 : -1;
        var dir = tan + (fwd < 0 ? Math.PI : 0) + side * (.35 + rand() * .75);
        var L = (lmin + rand() * (lmax - lmin)) * sc, cs = Math.cos(dir), sn = Math.sin(dir);
        g.strokeStyle = 'rgba(40,52,30,.8)'; g.lineWidth = .7;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + cs * L, y + sn * L); g.stroke();
        g.lineWidth = wdt;
        for (var t = .08; t <= 1; t += .085) {
          var px = x + cs * L * t, py = y + sn * L * t, nl = nlen * sc * (1 - .45 * t) * (.8 + rand() * .4);
          for (var e = -1; e <= 1; e += 2) {
            var na = dir + e * (.62 + rand() * .3);
            g.strokeStyle = cols[(rand() * cols.length) | 0];
            g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); g.stroke();
          }
        }
        g.strokeStyle = cols[(rand() * cols.length) | 0];
        g.beginPath(); g.moveTo(x + cs * L, y + sn * L); g.lineTo(x + cs * (L + 3 * sc), y + sn * (L + 3 * sc)); g.stroke();
      }
    }
    sprigs(BACK, 4.2, 11, 17, 6.5, 1.25, 7, 0);
    sprigs(MID, 4.6, 9, 15, 5.8, 1.1, 8, 2);
    sprigs(FRONT, 7.5, 7, 12, 5, 1, 9, 1);
    // snow resting on top: a light crust in small irregular clumps
    for (var x = 2 + rand() * 6; x < w; x += 7 + rand() * 13) {
      var y = ropeY(x) - (7.5 + rand() * 2.5) * sc, k = 2 + (rand() * 3 | 0);
      for (var q = 0; q < k; q++) {
        var r = (.8 + rand() * .9) * sc, qx = x + (rand() - .5) * 5 * sc, qy = y + (rand() - .2) * 1.8 * sc;
        g.fillStyle = 'rgba(186,198,214,.7)'; g.beginPath(); g.arc(qx + .25, qy + .55, r, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,' + (.82 + rand() * .18).toFixed(2) + ')'; g.beginPath(); g.arc(qx, qy, r, 0, 6.2832); g.fill();
      }
    }
    // holly at each anchor
    for (var i = 0; i <= n; i++) {
      var ax = i * span, ay = base + 1;
      var L = 28 * sc;
      hollyLeaf(g, ax - 1, ay + 1, Math.PI - .42, L, 0);
      hollyLeaf(g, ax + 1, ay + 1, .42, L, 0);
      hollyLeaf(g, ax, ay + 2, Math.PI / 2 - .25, L * .78, 1);
      berry(g, ax - 4.2 * sc, ay - 1.5 * sc, 4.1 * sc);
      berry(g, ax + 4.2 * sc, ay - 1 * sc, 4.1 * sc);
      berry(g, ax, ay + 3.6 * sc, 4.3 * sc);
    }
    // bulbs: three to a swag, hanging just under the rope
    var html = '', k = 0;
    for (var s2 = 0; s2 < n; s2++) for (var j = 1; j <= 3; j++, k++) {
      var bx = s2 * span + span * j / 4, slope = (ropeY(bx + 1) - ropeY(bx - 1)) / 2;
      html += '<i class="xg__b xg__b--' + (k % 2 ? 'w' : 'r') + '" style="left:' + bx.toFixed(1) + 'px;top:' + (ropeY(bx) + 3 * sc).toFixed(1) + 'px;--a:' + (Math.atan(slope) * 34).toFixed(1) + 'deg;--d:' + (-(k * .73) % 4).toFixed(2) + 's;--t:' + (2.6 + (k * 37 % 17) / 10).toFixed(1) + 's"></i>';
    }
    el.querySelectorAll('.xg__b').forEach(function (b) { b.remove(); });
    el.insertAdjacentHTML('beforeend', html);
  }
  var garlandRO = 'ResizeObserver' in window ? new ResizeObserver(function (entries) { entries.forEach(function (en) { buildGarland(en.target); }); }) : null;
  function addGarland(el) { el.setAttribute('data-live', ''); buildGarland(el); if (garlandRO) garlandRO.observe(el); }

  /* ═════════════════════════════ Find new pieces ═════════════════════════════ */
  function scan() {
    document.querySelectorAll('canvas[data-waves]:not([data-live])').forEach(addWave);
    document.querySelectorAll('canvas[data-snow]:not([data-live])').forEach(addSnow);
    document.querySelectorAll('[data-garland]:not([data-live])').forEach(addGarland);
  }
  var pending = false;
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(function () { pending = false; scan(); }); } }
  if ('MutationObserver' in window) new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', schedule);
  T.scanMotion = scan;
})();
