/* Opening trailer: the title, an airplane window that opens to full screen, then six destination shots,
   each arriving with its own transition (scroll-driven, GSAP + ScrollTrigger).
   Film mode only on wide screens with motion allowed; otherwise the shots stay a plain stacked list. */
(function () {
  'use strict';
  var op = document.getElementById('opening');
  if (!op) return;
  var shots = Array.prototype.slice.call(op.querySelectorAll('.op-shot'));
  var ticksNav = op.querySelector('.op-ticks');
  var ticks = Array.prototype.slice.call(op.querySelectorAll('.op-ticks button'));

  // each shot's caption uses its world's typeface: fetch it as the shot approaches (stacked layout only;
  // in film mode every shot sits on screen at once, so setActive() fetches the next one instead)
  if ('IntersectionObserver' in window && window.__loadWorldFont) {
    var fio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || op.classList.contains('is-film')) return;
        window.__loadWorldFont(e.target.dataset.id);
        fio.unobserve(e.target);
      });
    }, { rootMargin: '60% 0px' });
    shots.forEach(function (s) { fio.observe(s); });
  }

  if (!window.gsap || !window.ScrollTrigger) return; // no library: the stacked list is the experience
  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  // how each destination arrives. China comes in through the opening window itself.
  // Only clip-path and opacity are used, so every link stays focusable while it waits off stage.
  var ARRIVE = {
    // Korea: a neon sign switching on, line by line
    korea: { from: { clipPath: 'inset(0% 0% 100% 0%)' }, to: { clipPath: 'inset(0% 0% 0% 0%)', ease: 'steps(14)' } },
    // Thailand: a ripple spreading over water
    thai: { from: { clipPath: 'circle(0% at 50% 62%)' }, to: { clipPath: 'circle(150% at 50% 62%)', ease: 'sine.inOut' } },
    // Japan: two paper screens sliding apart
    japan: { from: { clipPath: 'inset(0% 50% 0% 50%)' }, to: { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut' } },
    // Argentina and Peru: rising out of the cloud
    peru: { from: { opacity: 0, scale: 1.18 }, to: { opacity: 1, scale: 1, ease: 'power1.out' } },
    // Taiwan: a lantern's light spreading up from below
    taiwan: { from: { clipPath: 'circle(0% at 50% 100%)' }, to: { clipPath: 'circle(160% at 50% 100%)', ease: 'power2.out' } }
  };
  var CROSSFADE = { from: { opacity: 0 }, to: { opacity: 1, ease: 'power1.inOut' } };
  var arrival = function (id) { return ARRIVE[id] || CROSSFADE; };

  // the window's starting shape (must match .opening.is-film .op-window in css/home.css)
  var WINDOW = 'inset(15vh 61vw 13vh 7vw round 15vw)', OPEN = 'inset(0vh 0vw 0vh 0vw round 0vw)';

  var mm = gsap.matchMedia();
  mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', function () {
    op.classList.add('is-film');
    ticksNav.hidden = false;
    var stage = op.querySelector('.op-stage');
    var win = op.querySelector('.op-window');
    var intro = op.querySelector('.op-intro');
    var caps = shots.map(function (s) { return s.querySelector('.op-cap'); });
    var imgs = shots.map(function (s) { return s.querySelector('img'); });

    // captions fade with opacity only: they stay readable to screen readers before they appear
    gsap.set(caps, { opacity: 0, y: 24 });
    shots.forEach(function (s, i) { gsap.set(s, Object.assign({ zIndex: i + 1 }, i ? arrival(s.dataset.id).from : {})); });

    // timeline units: 1 = window opens; then each later shot takes 1 (0.25 hold + 0.75 arrival)
    var tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.addLabel('intro', 0)
      .addLabel('s0', 0.9)
      .fromTo(win, { clipPath: WINDOW }, { clipPath: OPEN, duration: 1, ease: 'power2.inOut' }, 0)
      .to(intro, { autoAlpha: 0, y: -60, duration: 0.55, ease: 'power1.inOut' }, 0)
      .fromTo(imgs[0], { scale: 1.14 }, { scale: 1, duration: 1.2 }, 0)
      .to(caps[0], { opacity: 1, y: 0, duration: 0.3 }, 0.7);
    for (var i = 1; i < shots.length; i++) {
      var t = i + 0.25, arr = arrival(shots[i].dataset.id);
      tl.to(caps[i - 1], { opacity: 0, y: -16, duration: 0.2 }, t)
        .to(shots[i], Object.assign({ duration: 0.7 }, arr.to), t)
        .fromTo(imgs[i], { scale: 1.12 }, { scale: 1, duration: 1 }, t)
        .to(caps[i], { opacity: 1, y: 0, duration: 0.3 }, t + 0.55)
        // once covered, the shot underneath stops being painted
        .set(shots[i - 1], { visibility: 'hidden' }, t + 0.72)
        .addLabel('s' + i, t + 0.85);
    }
    tl.to({}, { duration: 0.35 }).addLabel('out'); // the last shot holds before the page moves on

    var current = -1;
    function setActive(k) {
      if (k === current) return;
      current = k;
      ticks.forEach(function (b, j) { if (j === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      // only the shot on screen takes clicks: waiting shots (even fully transparent ones) must not catch them
      shots.forEach(function (s, j) { s.style.pointerEvents = j === k ? '' : 'none'; });
      // the next photo starts downloading while this one is on screen
      [k, k + 1].forEach(function (j) { if (imgs[j] && imgs[j].loading === 'lazy') imgs[j].loading = 'eager'; });
      if (shots[k + 1] && window.__loadWorldFont) window.__loadWorldFont(shots[k + 1].dataset.id);
    }

    var st = ScrollTrigger.create({
      trigger: op,
      start: 'top top',
      end: function () { return '+=' + Math.round(window.innerHeight * (shots.length + 0.4)); },
      pin: stage,
      scrub: 0.6,
      animation: tl,
      invalidateOnRefresh: true,
      // settle on the next shot in the scroll direction (also the title and the exit), without momentum
      snap: { snapTo: 'labelsDirectional', inertia: false, duration: { min: 0.25, max: 0.7 }, delay: 0.12, ease: 'power1.inOut' },
      onToggle: function (self) { op.dataset.active = self.isActive ? '1' : ''; },
      onUpdate: function (self) {
        // scroll position, not the scrubbed playhead (which lags behind on purpose)
        var time = self.progress * tl.duration(), k = 0;
        for (var j = 1; j < shots.length; j++) if (time >= tl.labels['s' + j] - 0.3) k = j;
        setActive(k);
      }
    });
    setActive(0);

    // the descent into a world starts from what is visible: the window's current opening, not the whole stage
    window.__openingRect = function () {
      var m = (getComputedStyle(win).clipPath || '').match(/inset\(([^)]+)\)/);
      var r = win.getBoundingClientRect();
      if (!m) return r;
      var v = m[1].split(' round ')[0].trim().split(/\s+/).map(parseFloat);
      var top = v[0], right = v[1] == null ? top : v[1], bottom = v[2] == null ? top : v[2], left = v[3] == null ? right : v[3];
      return { top: r.top + top, left: r.left + left, right: r.right - right, bottom: r.bottom - bottom };
    };

    function goTo(k) { window.scrollTo({ top: st.labelToScroll('s' + k), behavior: 'smooth' }); }
    function onTick(e) {
      var b = e.target.closest('button[data-shot]');
      if (b) goTo(ticks.indexOf(b));
    }
    ticksNav.addEventListener('click', onTick);
    // keyboard: tabbing to a hidden shot's link brings that shot on screen
    function onFocus(e) {
      var s = e.target.closest('.op-shot');
      if (s && current !== shots.indexOf(s)) window.scrollTo({ top: st.labelToScroll('s' + shots.indexOf(s)), behavior: 'auto' });
    }
    op.addEventListener('focusin', onFocus);

    return function () {
      shots.forEach(function (s) { s.style.pointerEvents = ''; });
      window.__openingRect = null;
      op.dataset.active = '';
      ticksNav.removeEventListener('click', onTick);
      op.removeEventListener('focusin', onFocus);
      op.classList.remove('is-film');
      ticksNav.hidden = true;
    };
  });
})();
