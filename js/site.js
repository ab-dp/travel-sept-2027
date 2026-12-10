/* ספטמבר 2027 · world router, transitions and motion. Vanilla JS, no dependencies. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // v2.html (the redesign, ?v=2): live depth images and each world's new face; js/v2.js does the rest
  var V2 = document.documentElement.classList.contains('v2');
  var body = document.body;
  var home = document.querySelector('.home');
  var status = document.getElementById('world-status');
  var worlds = Array.prototype.slice.call(document.querySelectorAll('.world'));
  var ids = worlds.map(function (w) { return w.dataset.world; });
  var names = {};
  worlds.forEach(function (w) { names[w.dataset.world] = w.getAttribute('aria-label'); });
  var DEST = {};
  (window.__DEST || []).forEach(function (d) { DEST[d.id] = d; });
  var dock = document.querySelector('.dock');
  var current = null, busy = false, lastRect = null, homeScroll = 0, running = [];
  var OPEN_MS = 650, SWITCH_MS = 600, CLOSE_MS = 450;

  /* ---------- light image variants for script-made images ---------- */
  // the URL of a WebP variant of a built <img data-key> (or a key), at least `want` px wide (default: the screen width)
  function imgUrl(el, want) {
    var k = typeof el === 'string' ? el : el.getAttribute('data-key');
    var ws = k && window.__IMG && window.__IMG[k];
    if (!ws) return typeof el === 'string' ? 'images/' + el + '.jpg' : el.getAttribute('src');
    want = want || Math.min(1920, window.innerWidth * Math.min(window.devicePixelRatio || 1, 2));
    var w = ws[ws.length - 1];
    for (var i = 0; i < ws.length; i++) if (ws[i] >= want) { w = ws[i]; break; }
    return 'images/w/' + k + '-' + w + '.webp';
  }

  /* ---------- per-world fonts: load the display face only when a world is about to open ---------- */
  var fontsDone = {};
  function loadFont(id) {
    var d = DEST[id], f = d && (V2 ? d.font : (d.fontV1 || d.font));
    if (!f) return Promise.resolve();
    if (fontsDone[id]) return fontsDone[id];
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + f + '&display=swap';
    fontsDone[id] = new Promise(function (res) {
      // the sheet only declares the faces; they download once the world's title uses them
      l.onload = function () { requestAnimationFrame(function () { document.fonts.ready.then(res, res); }); };
      l.onerror = res;
    });
    document.head.appendChild(l);
    return fontsDone[id];
  }
  // start fetching a world's opening photo and font before the click lands
  // withFont: a new stylesheet restyles the whole page, so on touch the font waits for the open (where that work happens anyway)
  function warm(id, withFont) {
    var w = document.getElementById('w-' + id);
    if (!w) return;
    if (withFont) loadFont(id);
    if (w.__warm) return;
    w.__warm = true;
    var im = w.querySelector('.w-hero-media img');
    if (im) im.loading = 'eager';
  }
  ['pointerenter', 'focusin', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[data-go], a.pass, a.vs-go, a.final-cta');
      if (a) warm(a.getAttribute('href').slice(1), ev !== 'touchstart' && !(e.pointerType && e.pointerType !== 'mouse'));
    }, { passive: true, capture: true });
  });

  /* ---------- numbering for section headings ---------- */
  document.querySelectorAll('.home-main h2').forEach(function (h, i) { h.dataset.num = '0' + (i + 1); });
  worlds.forEach(function (w) {
    w.querySelectorAll('h3.sec').forEach(function (h, i) { h.dataset.num = '0' + (i + 1); });
  });

  /* ---------- one scroll loop per world: every scroll effect registers here and runs in the same frame ----------
     Two phases: every effect measures first (fn), and may return a function that writes.
     All reads, then all writes: one layout per frame, however many effects there are. */
  function runScroll(w) {
    var fns = w.__scrollFns, st = w.scrollTop, vh = w.clientHeight, writes = [];
    if (!vh) return; // a world being hidden (its scroll reset fires one last event): nothing to measure
    for (var i = 0; i < fns.length; i++) { var wr = fns[i](st, vh); if (wr) writes.push(wr); }
    for (var j = 0; j < writes.length; j++) writes[j]();
  }
  worlds.forEach(function (w) {
    var ticking = false;
    w.__scrollFns = [];
    w.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { ticking = false; runScroll(w); });
    }, { passive: true });
  });
  function onScroll(w, fn) { w.__scrollFns.push(fn); }

  /* ---------- signature micro-interaction: pointer light on cards ---------- */
  if (!V2 && !reduce && window.matchMedia('(hover: hover)').matches) {
    document.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest('.world .xcard, .world .stops li');
      if (!c) return;
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      c.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }, { passive: true });
  }
  /* Thailand: water ripple where you tap a card */
  if (!V2 && !reduce) {
    document.addEventListener('pointerdown', function (e) {
      var c = e.target.closest && e.target.closest('.world[data-world="thai"] .xcard');
      if (!c || !c.animate) return;
      var r = c.getBoundingClientRect(), d = Math.max(r.width, r.height) * 1.6;
      var s = document.createElement('i');
      s.className = 'ripple'; s.setAttribute('aria-hidden', 'true');
      s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
      c.appendChild(s);
      s.animate([{ transform: 'scale(0)', opacity: .5 }, { transform: 'scale(1)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' }).finished.then(function () { s.remove(); });
    });
  }

  /* ---------- gate visibility: the gate's loops run only while it is on screen ---------- */
  var gate = document.querySelector('.gate');
  var gateOn = true;
  function gateLive() { return gateOn && !current && !document.hidden; }
  if (gate && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      gateOn = es[es.length - 1].isIntersecting;
      document.dispatchEvent(new CustomEvent('gate:visibility'));
    }).observe(gate);
  }
  document.addEventListener('visibilitychange', function () { document.dispatchEvent(new CustomEvent('gate:visibility')); });

  /* ---------- split-flap title ---------- */
  var HEB = 'אבגדהוזחטיכלמנסעפצקרשת0123456789';
  document.querySelectorAll('[data-flap]').forEach(function (el, line) {
    var text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    var spans = [];
    (text.match(/[0-9]+|./g) || []).forEach(function (tok) {
      var s = document.createElement('span');
      s.className = 'ch'; s.setAttribute('aria-hidden', 'true');
      if (/[0-9]/.test(tok)) { s.dir = 'ltr'; s.style.unicodeBidi = 'isolate'; }
      s.textContent = tok;
      el.appendChild(s); spans.push({ el: s, ch: tok });
    });
    if (reduce) return;
    spans.forEach(function (o, i) {
      if (o.ch === ' ') return;
      var n = 0, max = 6 + i * 2 + line * 6;
      var t = setInterval(function () {
        n++;
        if (n >= max) { o.el.removeAttribute('data-s'); clearInterval(t); return; }
        o.el.setAttribute('data-s', /[0-9]/.test(o.ch) ? o.ch.replace(/[0-9]/g, function () { return (Math.random() * 10) | 0; }) : HEB[(Math.random() * 22) | 0]);
      }, 45);
    });
  });

  /* ---------- flight routes canvas on the gate ---------- */
  (function routes() {
    var c = document.getElementById('routes');
    if (!c) return;
    var ctx = c.getContext('2d'), w, h, dpr = Math.min(window.devicePixelRatio || 1, 2), t0 = performance.now(), raf = 0;
    // destinations as relative points (rough projection, TLV on the right in RTL feel)
    var tlv = [0.88, 0.62];
    var pts = [[0.42, 0.38], [0.30, 0.30], [0.50, 0.66], [0.24, 0.40], [0.08, 0.86], [0.34, 0.50]];
    var stars = [];
    for (var i = 0; i < 90; i++) stars.push([Math.random(), Math.random(), Math.random() * 1.2 + .2]);
    function size() { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (!raf) draw(performance.now()); }
    function draw(now) {
      raf = 0;
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      stars.forEach(function (s) { ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.25 * Math.abs(Math.sin(t * .4 + s[0] * 20))) + ')'; ctx.fillRect(s[0] * w, s[1] * h * .7, s[2], s[2]); });
      pts.forEach(function (p, i) {
        var x0 = tlv[0] * w, y0 = tlv[1] * h * .55, x1 = p[0] * w, y1 = p[1] * h * .55;
        var cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - 90 - i * 12;
        ctx.strokeStyle = 'rgba(111,227,255,.13)'; ctx.lineWidth = 1; ctx.setLineDash([3, 6]);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
        ctx.setLineDash([]);
        var k = ((t * .12 + i * .17) % 1), u = 1 - k;
        var px = u * u * x0 + 2 * u * k * cx + k * k * x1, py = u * u * y0 + 2 * u * k * cy + k * k * y1;
        ctx.fillStyle = 'rgba(255,181,71,.9)'; ctx.beginPath(); ctx.arc(px, py, 1.8, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(x1, y1, 2, 0, 7); ctx.fill();
      });
      ctx.fillStyle = '#ffb547'; ctx.beginPath(); ctx.arc(tlv[0] * w, tlv[1] * h * .55, 3.5, 0, 7); ctx.fill();
      if (!reduce && gateLive()) raf = requestAnimationFrame(draw);
    }
    function resume() { if (!raf && !reduce && gateLive()) raf = requestAnimationFrame(draw); }
    size(); window.addEventListener('resize', size);
    resume();
    document.addEventListener('gate:visibility', resume);
    document.addEventListener('world:closed', resume);
  })();

  /* ---------- world behaviour: reveals, parallax, progress, hero cycle ---------- */
  function setupWorld(w) {
    if (w.__ready) return; w.__ready = true;
    var targets = w.querySelectorAll('.w-body .dgrid, .w-body h3.sec, .xcard, .trip, .two .card, .cost, .callout, .w-window, .w-body > .wrap > .prose, .w-body .xp + p');
    targets.forEach(function (el) { if (!el.classList.contains('w-window')) el.classList.add('rv'); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { root: w, threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { io.observe(el); });
    w.querySelectorAll('.two .card, .trip').forEach(function (el) { io.observe(el); });

    var bar = w.querySelector('.w-progress i');
    var heroMedia = w.querySelector('.w-hero-media');
    // v2: the windows get their depth and their scroll motion from the live image (js/v2.js)
    var wins = V2 ? [] : Array.prototype.slice.call(w.querySelectorAll('.w-window img'));
    var heroOff = false;
    onScroll(w, function (st, vh) {
      var max = w.scrollHeight - vh;
      var rects = reduce ? null : wins.map(function (im) { return im.parentNode.getBoundingClientRect(); });
      return function () {
        bar.style.transform = 'scaleX(' + (max > 0 ? st / max : 0) + ')';
        // the hero's looping motifs pause once it has scrolled away
        var off = st > vh;
        if (off !== heroOff) { heroOff = off; w.classList.toggle('hero-off', off); }
        if (reduce) return;
        if (st < vh * 1.2) heroMedia.style.transform = 'translate3d(0,' + (st * 0.35) + 'px,0)';
        wins.forEach(function (im, i) {
          var r = rects[i];
          if (r.bottom < 0 || r.top > vh) return;
          var p = (r.top + r.height / 2 - vh / 2) / vh;
          im.style.transform = 'translate3d(0,' + (p * -12) + '%,0)';
        });
      };
    });

    // hero photos crossfade, only while the hero is on screen
    var imgs = w.querySelectorAll('.w-hero-media img'), k = 0;
    if (!V2 && imgs.length > 1 && !reduce) {
      w.__cycle = setInterval(function () {
        if (current !== w.dataset.world || heroOff || document.hidden) return;
        imgs[(k + 1) % imgs.length].loading = 'eager';
        imgs[k].classList.remove('on'); k = (k + 1) % imgs.length; imgs[k].classList.add('on');
        imgs[(k + 1) % imgs.length].loading = 'eager'; // fetch the next one ahead of its turn
      }, 4900);
    }
  }

  /* ---------- router + transitions ---------- */
  function dockUpdate(id) {
    document.querySelectorAll('.d-dot').forEach(function (d) {
      var on = d.dataset.go === id;
      d.classList.toggle('on', on);
      if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
  }

  function anim(el, kf, opt) {
    if (reduce || !el.animate) return Promise.resolve();
    var a = el.animate(kf, opt);
    running.push(a);
    // safety net: if the tab is throttled and the animation never ticks, finish it on a timer
    var guard = new Promise(function (res) {
      setTimeout(function () { try { if (a.playState !== 'finished') a.finish(); } catch (e) {} res(); }, (opt.duration || 0) + 250);
    });
    return Promise.race([a.finished.catch(function () {}), guard]).then(function () {
      var i = running.indexOf(a); if (i > -1) running.splice(i, 1);
    });
  }
  // a new request during a transition jumps the running one to its end, then runs
  function interrupt(then) {
    running.slice().forEach(function (a) { try { a.finish(); } catch (e) {} });
    setTimeout(then, 0);
  }

  function openWorld(id, dir, instant) {
    var w = document.getElementById('w-' + id);
    if (!w || current === id) return;
    if (busy) { interrupt(function () { openWorld(id, dir, instant); }); return; }
    var prev = current ? document.getElementById('w-' + current) : null;
    busy = true;
    // every read of the layout happens before the first write: one style and layout pass, not three
    var vw = window.innerWidth, vh = window.innerHeight;
    if (!prev) homeScroll = window.scrollY;
    warm(id, false);
    setupWorld(w);
    // the title's entrance waits for the world's own face (at most 700ms), so it never swaps letters mid-motion
    if (!reduce && !instant) {
      w.classList.add('font-wait');
      var release = function () { w.classList.remove('font-wait'); };
      Promise.race([loadFont(id), new Promise(function (r) { setTimeout(r, 700); })]).then(release);
    } else loadFont(id);
    // a world that was display:none starts at the top and without .enter (removed when it was hidden), so no reflow is needed here
    w.hidden = false;
    w.style.zIndex = 2; if (prev) prev.style.zIndex = 1;
    w.classList.add('enter');
    document.dispatchEvent(new CustomEvent('world:opening', { detail: { id: id, from: prev ? prev.dataset.world : null, instant: !!instant } }));
    body.classList.add('locked'); body.dataset.view = 'world'; body.dataset.world = id;
    dock.hidden = false; dockUpdate(id);
    current = id;
    document.title = names[id] + ' · ספטמבר 2027';
    if (status) status.textContent = 'נפתח העולם של ' + names[id];

    var done = function () {
      if (prev) { prev.scrollTop = 0; prev.hidden = true; prev.style.zIndex = ''; prev.classList.remove('enter'); }
      // the scroll effects start from this visit's position, not the last one's
      runScroll(w);
      // after the move, not during it (both restyle the whole home page): Tab stays inside the world, and the home page stops painting
      if (home) home.inert = true;
      body.classList.add('world-settled');
      w.focus({ preventScroll: true });
      busy = false;
      document.dispatchEvent(new CustomEvent('world:opened', { detail: { id: id, from: prev ? prev.dataset.world : null } }));
      // the dock, arrows and swipe have no hover: fetch the neighbours' opening photos now
      var i = ids.indexOf(id);
      warm(ids[(i + 1) % ids.length], false); warm(ids[(i - 1 + ids.length) % ids.length], false);
    };
    // instant (deep link on load): finish after the other scripts have attached their listeners
    if (instant) { lastRect = null; setTimeout(done, 0); return; }

    var from;
    if (!prev && lastRect) {
      // zoom from the card that was clicked
      var r = lastRect;
      from = 'inset(' + r.top + 'px ' + (vw - r.right) + 'px ' + (vh - r.bottom) + 'px ' + r.left + 'px round 18px)';
    } else if (prev) {
      // RTL: "next" travels leftwards
      from = dir === 'prev' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    } else {
      from = 'inset(8% 8% 8% 8% round 18px)';
    }
    var dur = prev ? SWITCH_MS : OPEN_MS;
    var media = w.querySelector('.w-hero-media');
    // v2: the camera moves into the picture's depth instead (js/v2.js on world:opening)
    if (!V2) anim(media, [{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: dur + 300, easing: 'cubic-bezier(.16,1,.3,1)' });
    var ease = prev ? 'cubic-bezier(.77,0,.175,1)' : 'cubic-bezier(.23,1,.32,1)';
    var p1 = anim(w, [{ clipPath: from }, { clipPath: 'inset(0 0 0 0 round 0px)' }], { duration: dur, easing: ease });
    var p2 = prev ? anim(prev, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translateX(' + (dir === 'prev' ? '-12%' : '12%') + ') scale(.94)', filter: 'brightness(.4)' }], { duration: dur, easing: ease }) : Promise.resolve();
    Promise.all([p1, p2]).then(done);
    lastRect = null;
  }

  function closeWorld(targetHash) {
    if (!current) { if (targetHash) scrollToHome(targetHash); return; }
    if (busy) { interrupt(function () { closeWorld(targetHash); }); return; }
    var w = document.getElementById('w-' + current);
    busy = true;
    body.classList.remove('world-settled');
    var slice = document.querySelector('.slice[data-go="' + current + '"]');
    body.classList.remove('locked'); body.dataset.view = 'gate'; delete body.dataset.world;
    if (home) home.inert = false;
    window.scrollTo({ top: targetHash ? 0 : homeScroll, behavior: 'instant' });
    dock.hidden = true;
    current = null;
    document.title = 'ספטמבר 2027 · לאן טסים';
    if (status) status.textContent = 'חזרה לשער';
    // quick, light exit: the world lifts away and the gate is already live underneath
    anim(w, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.04)' }], { duration: CLOSE_MS, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).then(function () {
      w.scrollTop = 0; w.hidden = true; w.classList.remove('enter'); busy = false;
      w.getAnimations().forEach(function (a) { a.cancel(); });
      document.dispatchEvent(new CustomEvent('world:closed', { detail: { id: w.dataset.world } }));
      if (targetHash) {
        scrollToHome(targetHash);
        // keyboard focus follows to the section, instead of falling to the page
        var t = document.querySelector(targetHash);
        if (t) { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
      } else if (slice) slice.focus({ preventScroll: true });
    });
  }

  function scrollToHome(hash) {
    var el = document.querySelector(hash);
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  // the hash is the source of truth: Back and Forward land on the right screen even mid-transition
  function route(dir) {
    var h = location.hash.slice(1);
    if (ids.indexOf(h) > -1) openWorld(h, dir);
    else if (current) closeWorld(h && h !== 'top' ? '#' + h : null);
  }

  var pendingDir = null;
  function go(id, dir) {
    pendingDir = dir;
    if (location.hash === '#' + id) route(dir); else location.hash = id;
  }
  window.addEventListener('hashchange', function () {
    var h = location.hash.slice(1);
    var dir = pendingDir || (current && ids.indexOf(h) > -1 ? (ids.indexOf(h) < ids.indexOf(current) ? 'prev' : 'next') : null);
    pendingDir = null;
    route(dir);
  });

  // capture the slice rect for the zoom-from-card transition
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var h = a.getAttribute('href').slice(1);
    if (ids.indexOf(h) > -1) {
      e.preventDefault();
      if (!current) {
        var box = a.classList.contains('slice') || a.classList.contains('pass') ? a : null;
        lastRect = box ? box.getBoundingClientRect() : null;
      }
      var dir = current ? (ids.indexOf(h) < ids.indexOf(current) ? 'prev' : 'next') : null;
      go(h, dir);
    } else if (current && a.closest('.world, .hud-top')) {
      // links from inside a world to home anchors (#compare, #final ...)
      if (document.getElementById(h) && !a.closest('.world .w-body') || a.hasAttribute('data-home') || !document.querySelector('#w-' + current + ' #' + h)) {
        e.preventDefault();
        history.pushState(null, '', '#' + h);
        closeWorld(h === 'top' ? null : '#' + h);
      }
    } else if (h && h !== 'top' && document.getElementById(h)) {
      e.preventDefault();
      history.pushState(null, '', '#' + h);
      scrollToHome('#' + h);
    } else if (h === 'top') {
      e.preventDefault(); history.pushState(null, '', location.pathname); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    }
  });

  function step(n) {
    if (!current) return;
    var i = (ids.indexOf(current) + n + ids.length) % ids.length;
    go(ids[i], n > 0 ? 'next' : 'prev');
  }
  function goHome() { history.pushState(null, '', location.pathname); closeWorld(null); }
  dock.querySelector('[data-next]').addEventListener('click', function () { step(1); });
  dock.querySelector('[data-prev]').addEventListener('click', function () { step(-1); });
  dock.querySelector('[data-home-btn]').addEventListener('click', goHome);

  // true when the element (or a parent inside the world) scrolls sideways: a table, the calendar, a chip row
  function inSideScroller(el) {
    for (; el && el !== document.body && !(el.classList && el.classList.contains('world')); el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 1) {
        var ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
    }
    return false;
  }

  var lastDown = null;
  document.addEventListener('pointerdown', function (e) { lastDown = e.target; }, { passive: true, capture: true });
  document.addEventListener('keydown', function (e) {
    if (!current || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest && e.target.closest('select, input, textarea, [contenteditable]')) return;
    if (e.key === 'Escape') { goHome(); return; }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (inSideScroller(e.target) || inSideScroller(lastDown)) return; // the arrows scroll the table, not the world
    e.preventDefault();
    step(e.key === 'ArrowLeft' ? 1 : -1); // RTL: left = forward
  });

  // horizontal swipe between worlds on touch screens; a swipe inside a sideways-scrolling table scrolls the table
  var sx = 0, sy = 0, st = 0, swipeOk = false;
  document.addEventListener('touchstart', function (e) {
    if (!current || e.touches.length > 1) { swipeOk = false; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
    swipeOk = !inSideScroller(e.target);
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!current || !swipeOk) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8 && Date.now() - st < 600) step(dx > 0 ? 1 : -1);
  }, { passive: true });

  /* ---------- versus ---------- */
  (function versus() {
    var A = document.getElementById('vsA'), B = document.getElementById('vsB'), G = document.getElementById('vsGrid');
    if (!A) return;
    ids.forEach(function (id) {
      [A, B].forEach(function (s) { var o = document.createElement('option'); o.value = id; o.textContent = names[id]; s.appendChild(o); });
    });
    A.value = ids[0]; B.value = ids[1];
    function col(id) {
      var w = document.getElementById('w-' + id);
      var dl = w.querySelector('.facts-card dl'), vibe = w.querySelector('.vibe');
      var src = imgUrl(w.querySelector('.w-hero-media img'), 640);
      return '<div class="vs-col" style="--acc:var(--c-' + id + ')"><div class="vs-ph"><img src="' + src + '" alt="" loading="lazy" decoding="async"></div><h3>' + names[id] + '</h3>' +
        '<div class="vs-in">' + (dl ? '<dl>' + dl.innerHTML + '</dl>' : '') + (vibe ? '<div class="vibe">' + vibe.innerHTML + '</div>' : '') +
        '<a class="vs-go" href="#' + id + '">כניסה לעולם של ' + names[id] + ' ←</a></div></div>';
    }
    function render() {
      G.innerHTML = col(A.value) + col(B.value);
      // currency formatting is handled by the original script: re-click the active toggle
      var on = document.querySelector('.toggle button[aria-pressed="true"]');
      if (on) on.click();
    }
    A.addEventListener('change', render); B.addEventListener('change', render);
    render();
  })();

  /* ---------- home: reveal passes as they enter ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var hs = document.querySelectorAll('.home-main .pass, .home-main h2, .home-main .tablewrap, .home-main .cal, .home-main .bars, .home-main .finale, .home-main .grid3');
    hs.forEach(function (el) { el.classList.add('rv'); });
    var hio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); hio.unobserve(e.target); } });
    }, { threshold: 0.1 });
    hs.forEach(function (el) { hio.observe(el); });
  }

  /* ---------- hooks for js/wow.js, js/home.js, js/ambient.js ---------- */
  window.__nav = {
    go: function (id) { go(id, current ? (ids.indexOf(id) < ids.indexOf(current) ? 'prev' : 'next') : null); },
    home: goHome,
    current: function () { return current; },
    busy: function () { return busy; },
    gateLive: gateLive,
    onScroll: onScroll,
    img: imgUrl,
    dest: DEST,
    ids: ids, names: names
  };

  /* ---------- deep link on load: straight in, no transition ---------- */
  if (ids.indexOf(location.hash.slice(1)) > -1) openWorld(location.hash.slice(1), null, true);
})();

/* top bar gets a solid backdrop once the home page scrolls */
(function () {
  var hud = document.querySelector('.hud-top');
  if (!hud) return;
  var on = null;
  function upd() {
    var v = window.scrollY > 40 && document.body.dataset.view !== 'world';
    if (v !== on) { on = v; hud.classList.toggle('scrolled', v); }
  }
  window.addEventListener('scroll', upd, { passive: true }); upd();
})();
