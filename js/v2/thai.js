/* v2.html only · Thailand.
   1. The river: the places scroll sideways (css/v2/thai.css). Two buttons under the strip move it one card at a time,
      for a mouse without a sideways wheel. Taiwan's alley uses the same strip and gets the same buttons
      (any .xp[data-strip]); where the whole row fits, the buttons stay hidden.
   2. The moment: on the way down the world's colour turns from the city's gold to the sea's green. The world gets
      --sea, 0 at the top and 1 once the route has reached Koh Samui; css/v2/thai.css mixes the tide from it. */
(function () {
  'use strict';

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
    // in RTL the strip starts at scrollLeft 0 and reads on into negative values
    function update() {
      var max = strip.scrollWidth - strip.clientWidth, at = Math.abs(strip.scrollLeft);
      nav.hidden = max < 4;
      prev.disabled = at < 4;
      next.disabled = at > max - 4;
    }
    prev.addEventListener('click', function () { strip.scrollBy({ left: step(), behavior: 'smooth' }); });
    next.addEventListener('click', function () { strip.scrollBy({ left: -step(), behavior: 'smooth' }); });
    strip.addEventListener('scroll', update, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(strip);
    update();
  });

  /* ---------- the tide ---------- */
  var w = document.getElementById('w-thai');
  var route = w && w.querySelector('.stops');
  if (!w || !route) return;
  var raf = 0, last = -1;
  function tide() {
    raf = 0;
    // 0 while the route is still below the middle of the screen, 1 once its last stop has risen past it
    var r = route.getBoundingClientRect(), mid = window.innerHeight * 0.5;
    var p = Math.min(1, Math.max(0, (mid - r.top) / Math.max(1, r.height)));
    var v = Math.round(p * 50) / 50;
    if (v !== last) { last = v; w.style.setProperty('--sea', v); }
  }
  w.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(tide); }, { passive: true });
  document.addEventListener('world:opened', function (e) { if (e.detail.id === 'thai') tide(); });
  tide();
})();
