/* v2.html only · Korea: the night-out tile is the second neon sign of the world (the first is the name, js/v2.js).
   It lights with one flicker the first time it is well on screen, and then stays lit. */
(function () {
  'use strict';
  var sign = document.querySelector('#w-korea .xp h4.neon');
  if (!sign || !('IntersectionObserver' in window)) { if (sign) sign.classList.add('on'); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      sign.classList.add('on');
      io.disconnect();
    });
  }, { root: document.getElementById('w-korea'), threshold: 0.9 });
  io.observe(sign);
})();
