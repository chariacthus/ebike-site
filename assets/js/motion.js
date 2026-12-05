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
  var VOLT = '#C8F03C';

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
    var w = { cv: cv, ctx: cv.getContext('2d'), n: +cv.getAttribute('data-waves') || 16, w: 0, h: 0, dpr: 1, ix: 0, iy: 0, force: 0, visible: !io, seed: Math.random() * 100 };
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
    ctx.strokeStyle = VOLT;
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

  /* ═════════════════════════════ Find new pieces ═════════════════════════════ */
  function scan() {
    document.querySelectorAll('canvas[data-waves]:not([data-live])').forEach(addWave);
  }
  var pending = false;
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(function () { pending = false; scan(); }); } }
  if ('MutationObserver' in window) new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', schedule);
  T.scanMotion = scan;
})();
