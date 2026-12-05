/*!
 * TREKON — motion
 * ------------------------------------------------------------------
 *  • Smooth scrolling for mouse wheels and trackpads (phones keep their
 *    own native scrolling).
 *  • When the sale ends, every price on the open page switches by itself.
 * Everything stands still for visitors who ask for reduced motion.
 */
(function () {
  'use strict';
  var T = window.Trekon, CAT = T.cat;
  var mq = function (q) { return window.matchMedia ? window.matchMedia(q).matches : false; };
  var REDUCE = mq('(prefers-reduced-motion: reduce)');
  T.reduceMotion = REDUCE;

  /* ═════════════════════════════ The sale's end ═════════════════════════════ */
  // Sale just ended while the page was open: normal prices everywhere
  var wasActive = CAT.campaignActive();
  if (wasActive) {
    var watch = setInterval(function () {
      if (!CAT.campaignActive()) { clearInterval(watch); if (T.refresh) T.refresh(); }
    }, 30000);
  }

  /* ═════════════════════════════ Smooth scrolling ═════════════════════════════ */
  // Wheel and trackpad only. Touch, keyboard, scrollbar and anchor links stay native.
  var smooth = { target: 0, current: 0, on: false };
  function maxScroll() { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); }
  function layerOpen() {
    var r = document.documentElement.classList; return r.contains('no-scroll') || r.contains('nb-lock') || !!document.querySelector('.drawer.is-open, .lightbox.is-open');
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
})();
