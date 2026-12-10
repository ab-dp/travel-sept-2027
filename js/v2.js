/* v2.html only (the redesign, ?v=2). Moves the single live canvas (js/live.js) to where the eye is:
   the gate card under the mouse (on phones, the card in the middle of the screen), the opening photo of a world as it
   opens, with the camera moving into the picture, and then whichever photo of that world fills most of the screen:
   the opening photo or one of the photo windows between the chapters. Also lights Korea's sign once.
   Depends on window.__nav (js/site.js) and window.Live (js/live.js). */
(function () {
  'use strict';
  var nav = window.__nav, Live = window.Live;
  if (!nav || !Live) return;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var PUSH = 0.6, PUSH_MS = 900; // how far the camera moves into an opening photo, and how long it takes

  // The settings of the place's live image (data/destinations.json "live"). Its atmosphere (fog, cloud, steam...)
  // belongs to the one photo it was tuned for; every other photo of the world gets depth alone.
  function cfgFor(host, id) {
    var live = (nav.dest[id] && nav.dest[id].live) || {};
    var img = host.querySelector('img');
    var own = img && img.getAttribute('data-key') === live.img;
    return {
      depth: host.getAttribute('data-depth'),
      strength: live.strength, focus: live.focus, color: live.color, water: live.water,
      atmo: own ? live.atmo : 'none', amount: own ? live.amount : 0,
    };
  }
  function attach(host, id) {
    if (!host || !host.getAttribute('data-depth')) return Promise.resolve(false);
    if (Live.host === host) return Promise.resolve(true);
    return Live.attach(host, cfgFor(host, id)).then(function () { return Live.host === host; });
  }

  /* ---------- the gate ---------- */
  var slices = Array.prototype.slice.call(document.querySelectorAll('.deck .slice[data-depth]'));
  slices.forEach(function (s) {
    s.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !nav.current()) attach(s, s.dataset.go); });
    s.addEventListener('focus', function () { if (!nav.current()) attach(s, s.dataset.go); });
  });
  // phones: the card crossing the middle of the screen breathes in depth
  if ('IntersectionObserver' in window) {
    var mid = new IntersectionObserver(function (es) {
      if (finePointer.matches || nav.current()) return;
      es.forEach(function (e) { if (e.isIntersecting) attach(e.target, e.target.dataset.go); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    slices.forEach(function (s) { mid.observe(s); });
  }

  /* ---------- inside a world: one canvas, on the photo that fills most of the screen ---------- */
  var ratios = new Map(), watching = null, worldIO = null, entering = false, pushed = null, seq = 0;
  function pick() {
    if (entering || !watching) return; // the opening photo keeps the canvas until the camera move is done
    var best = null, top = 0.35, id = watching.dataset.world;
    ratios.forEach(function (r, el) { if (r > top) { top = r; best = el; } });
    if (!best || Live.host === best) return;
    // the canvas leaves a pushed-in opening photo: ease the camera back out first, so the photo left behind
    // (the plain picture, at rest) does not jump
    if (pushed && Live.host === pushed) {
      var s = seq;
      pushed = null;
      Live.push(0, 350).then(function () { if (s === seq) pick(); });
      return;
    }
    attach(best, id);
  }
  function watch(w) {
    if (worldIO) worldIO.disconnect();
    ratios.clear();
    watching = w;
    worldIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { ratios.set(e.target, e.intersectionRatio); });
      pick();
    }, { root: w, threshold: [0, 0.2, 0.35, 0.5, 0.7, 0.9, 1] });
    w.querySelectorAll('.w-hero-media[data-depth], .w-window[data-depth]:not(.w-dn), .dn-day[data-depth]').forEach(function (h) { worldIO.observe(h); });
  }

  function opening(id, instant) {
    var w = document.getElementById('w-' + id);
    if (!w) return;
    var my = ++seq; // a later opening makes this one stale
    watch(w);
    pushed = null;
    var hero = w.querySelector('.w-hero-media[data-depth]');
    if (!hero) { entering = false; Live.detach(); return; }
    entering = true;
    attach(hero, id).then(function (ok) {
      if (!ok || my !== seq || nav.current() !== id) return;
      pushed = hero;
      return Live.push(PUSH, instant ? 0 : PUSH_MS);
    }).then(function () {
      if (my !== seq) return;
      entering = false;
      pick(); // the reader may have scrolled on during the move
    }, function () { if (my === seq) entering = false; });
  }
  document.addEventListener('world:opening', function (e) { opening(e.detail.id, e.detail.instant); });
  // a link straight to a world (v2.html#china) opens it before this file has loaded
  if (nav.current()) opening(nav.current(), true);
  // the top controls get their backing band once the opening photo has scrolled away (css/v2/base.css)
  var past = false;
  function checkPast(w) {
    var hero = w && w.querySelector('.w-hero');
    var p = !!hero && w.scrollTop > hero.offsetHeight - 90;
    if (p !== past) { past = p; document.body.classList.toggle('w-past', p); }
  }
  document.addEventListener('scroll', function (e) {
    var w = e.target;
    if (w && w.classList && w.classList.contains('world')) checkPast(w);
  }, { passive: true, capture: true });
  document.addEventListener('world:opening', function () { past = false; document.body.classList.remove('w-past'); });
  document.addEventListener('world:closed', function () { past = false; document.body.classList.remove('w-past'); });

  document.addEventListener('world:opened', function (e) {
    if (e.detail.id === 'korea') {
      var t = document.querySelector('#w-korea .w-title');
      if (t) t.classList.add('on');
    }
  });
  document.addEventListener('world:closed', function (e) {
    if (worldIO) worldIO.disconnect();
    worldIO = null; watching = null; ratios.clear(); pushed = null; seq++; entering = false;
    if (nav.current()) return;
    Live.detach();
    // phones: the card of the world just closed sits in the middle of the screen again; give it back its depth
    var back = e.detail && e.detail.id && document.querySelector('.deck .slice[data-go="' + e.detail.id + '"]');
    if (back && !finePointer.matches) attach(back, back.dataset.go);
  });
})();
