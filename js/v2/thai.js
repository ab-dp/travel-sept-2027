/* v2.html only · Thailand.
   1. The river: the places scroll sideways (css/v2/thai.css). Two buttons under the strip move it one card at a time,
      for a mouse without a sideways wheel. Taiwan's alley uses the same strip and gets the same buttons
      (any .xp[data-strip]); where the whole row fits, the buttons are hidden and the strip is not a scroll region.
   2. The moment: on the way down the world's colour turns from the city's gold to the sea's green. The world gets
      --sea, 0 until the route reaches the middle of the screen and 1 once its last stop (Koh Samui) has passed it;
      css/v2/thai.css mixes the tide from it. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- the strip buttons ---------- */
  var ARROW = { prev: 'm9 6 6 6-6 6', next: 'm15 6-6 6 6 6' }; // RTL: "next" points left, the way we read on
  function button(dir, label) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'strip-btn';
    b.setAttribute('aria-label', label);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ARROW[dir] + '"/></svg>';
    return b;
  }
  Array.prototype.forEach.call(document.querySelectorAll('.xp[data-strip]'), function (strip) {
    var label = strip.getAttribute('aria-label');
    var nav = document.createElement('div');
    nav.className = 'strip-nav';
    var prev = button('prev', 'המקום הקודם'), next = button('next', 'המקום הבא');
    nav.appendChild(prev); nav.appendChild(next);
    strip.parentNode.insertBefore(nav, strip.nextSibling);
    // half a card: the strip snaps to cards, and a scroll of a whole card lands exactly on the next snap point,
    // which Chrome then carries one card further. Half a card always settles on the next one.
    function step() {
      var c = strip.querySelector('.xcard');
      return c ? c.getBoundingClientRect().width / 2 : strip.clientWidth * 0.4;
    }
    // aria-disabled, not disabled: a disabled button drops the keyboard focus to the page at the strip's end
    function off(b, v) { b.setAttribute('aria-disabled', v ? 'true' : 'false'); }
    // in RTL the strip starts at scrollLeft 0 and reads on into negative values
    function update() {
      var max = strip.scrollWidth - strip.clientWidth, at = Math.abs(strip.scrollLeft), fits = max < 4;
      nav.hidden = fits;
      if (fits) { strip.removeAttribute('tabindex'); strip.removeAttribute('role'); strip.removeAttribute('aria-label'); }
      else { strip.setAttribute('tabindex', '0'); strip.setAttribute('role', 'region'); strip.setAttribute('aria-label', label); }
      off(prev, at < 4);
      off(next, at > max - 4);
    }
    function go(b, dir) {
      if (b.getAttribute('aria-disabled') === 'true') return;
      strip.scrollBy({ left: dir * step(), behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    prev.addEventListener('click', function () { go(prev, 1); });
    next.addEventListener('click', function () { go(next, -1); });
    strip.addEventListener('scroll', update, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(strip);
    update();
  });

  /* ---------- the tide ---------- */
  var w = document.getElementById('w-thai');
  var route = w && w.querySelector('.stops');
  if (!w || !route) return;
  // where the route sits in the world, read once per opening and resize; the scroll then needs scrollTop alone
  var top = 0, height = 1, raf = 0, last = -1;
  function measure() {
    top = route.getBoundingClientRect().top - w.getBoundingClientRect().top + w.scrollTop;
    height = Math.max(1, route.offsetHeight);
  }
  function tide() {
    raf = 0;
    var p = Math.min(1, Math.max(0, (w.scrollTop + w.clientHeight * 0.5 - top) / height));
    var v = Math.round(p * 50) / 50;
    if (v !== last) { last = v; w.style.setProperty('--sea', v); }
  }
  w.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(tide); }, { passive: true });
  document.addEventListener('world:opened', function (e) { if (e.detail.id === 'thai') { measure(); tide(); } });
  window.addEventListener('resize', function () { if (!w.hidden) { measure(); tide(); } });
  if (!w.hidden) { measure(); tide(); }
})();
