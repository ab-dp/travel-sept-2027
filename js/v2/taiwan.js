/* v2.html only · Taiwan: the signature object. Nine lanterns hang on a string at the side of the screen and light
   one by one as the reader goes down the world, in order, so the first lanterns come on as the alley opens.
   Decorative (aria-hidden). The world's height is read once per opening and resize; the scroll needs scrollTop alone. */
(function () {
  'use strict';
  var w = document.getElementById('w-taiwan');
  if (!w) return;
  var N = 9;
  var row = document.createElement('div');
  row.className = 'tw-lanterns';
  row.setAttribute('aria-hidden', 'true');
  for (var i = 0; i < N; i++) row.appendChild(document.createElement('i'));
  w.appendChild(row);
  var lamps = row.children, lit = -1, raf = 0, max = 0;
  function measure() { max = w.scrollHeight - w.clientHeight; }
  function light() {
    raf = 0;
    // one lantern is lit at the top of the world, all nine at its end
    var n = 1 + Math.round((max > 0 ? Math.min(1, w.scrollTop / max) : 1) * (N - 1));
    if (n === lit) return;
    lit = n;
    for (var i = 0; i < N; i++) lamps[i].classList.toggle('lit', i < n);
  }
  w.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(light); }, { passive: true });
  document.addEventListener('world:opened', function (e) { if (e.detail.id === 'taiwan') { measure(); light(); } });
  window.addEventListener('resize', function () { if (!w.hidden) { measure(); light(); } });
  if (!w.hidden) { measure(); light(); }
})();
