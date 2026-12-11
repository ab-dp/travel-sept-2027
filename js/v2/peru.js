/* v2.html only · Argentina and Peru: the altimeter (tools/v2/peru.mjs, css/v2/peru.css).
   Fixed at the side of the screen on wide screens, it shows while the altitude stack (the experiences, lowest first) is on
   screen, and reads the height of the experience in the middle of the screen, interpolated between two cards, so the meter
   and the numbers in the margin always agree. The dot climbs a rail whose five stops (Buenos Aires 25 m to Cusco 3,400 m)
   sit evenly, so a height maps onto it piecewise. One rAF per scroll frame, only while Peru is open on a wide screen. */
(function () {
  'use strict';
  var w = document.getElementById('w-peru');
  var meter = w && w.querySelector('.alti');
  var stack = w && w.querySelector('.xp');
  if (!meter || !stack) return;
  var lis = Array.prototype.slice.call(meter.querySelectorAll('li'));
  var now = meter.querySelector('.alti-now span');
  var STOPS = [25, 154, 2430, 2870, 3400];
  var cards = Array.prototype.slice.call(stack.querySelectorAll('.xcard')).map(function (c) {
    var b = c.querySelector('.x-alt b');
    return { el: c, m: b ? parseInt(b.textContent.replace(/[^\d]/g, ''), 10) : 0 };
  });
  var wide = window.matchMedia('(min-width: 1360px)');
  var raf = 0, open = false, shown = false, lastHere = -1, lastM = -1;

  // a height onto the rail: 0 at the first stop, 1 at the last, the stops evenly spaced
  function railPos(m) {
    if (m <= STOPS[0]) return 0;
    for (var i = 1; i < STOPS.length; i++) {
      if (m <= STOPS[i]) return (i - 1 + (m - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1])) / (STOPS.length - 1);
    }
    return 1;
  }
  function show(on) { if (on !== shown) { shown = on; meter.classList.toggle('on', on); } }

  function tick() {
    raf = 0;
    if (!open || !wide.matches) return;
    var vh = w.clientHeight, mid = vh / 2;
    // every read first (the stack and the card rects), then the writes
    var box = stack.getBoundingClientRect();
    // it leaves as the last card passes the middle, before the photo window after the stack comes under it
    var on = box.top < vh * 0.6 && box.bottom > vh * 0.62;
    if (!on) { show(false); return; }
    // the card centres, top to bottom; the reader's height is read at the middle of the screen
    var m = cards[0].m;
    for (var i = 0; i < cards.length; i++) {
      var r = cards[i].el.getBoundingClientRect(), c = r.top + r.height / 2;
      // near a card's centre the meter shows that card's own number exactly
      if (Math.abs(c - mid) < 40) { m = cards[i].m; break; }
      if (c <= mid) { m = cards[i].m; continue; }
      if (i > 0) {
        var pr = cards[i - 1].el.getBoundingClientRect(), pc = pr.top + pr.height / 2;
        var t = Math.min(1, Math.max(0, (mid - pc) / (c - pc)));
        m = cards[i - 1].m + (cards[i].m - cards[i - 1].m) * t;
      }
      break;
    }
    m = Math.round(m);
    var p = railPos(m);
    show(true);
    meter.style.setProperty('--p', p.toFixed(4));
    if (m !== lastM) { lastM = m; now.textContent = m.toLocaleString('en-US'); }
    // a stop lights only when the height really is that place (Iguazu at 200 m is not Lima)
    var here = -1;
    for (var k = 0; k < STOPS.length; k++) if (Math.abs(m - STOPS[k]) <= 30) here = k;
    if (here !== lastHere) { lastHere = here; lis.forEach(function (li, j) { li.classList.toggle('here', j === here); }); }
  }
  function ask() { if (!raf && open) raf = requestAnimationFrame(tick); }

  w.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  document.addEventListener('world:opening', function (e) { open = e.detail.id === 'peru'; show(false); if (open) ask(); });
  document.addEventListener('world:closed', function (e) { if (e.detail && e.detail.id === 'peru') { open = false; show(false); } });
  // a link straight to the world (v2.html#peru) opens it before this file has loaded
  if (window.__nav && window.__nav.current && window.__nav.current() === 'peru') { open = true; ask(); }
})();
