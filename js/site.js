/* ספטמבר 2027 · world router, transitions and motion. Vanilla JS, no dependencies. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;
  var worlds = Array.prototype.slice.call(document.querySelectorAll('.world'));
  var ids = worlds.map(function (w) { return w.dataset.world; });
  var names = {};
  worlds.forEach(function (w) { names[w.dataset.world] = w.getAttribute('aria-label'); });
  var dock = document.querySelector('.dock');
  var current = null, busy = false, lastRect = null, homeScroll = 0, abortOpen = false;

  /* ---------- numbering for section headings ---------- */
  document.querySelectorAll('.home-main h2').forEach(function (h, i) { h.dataset.num = '0' + (i + 1); });
  worlds.forEach(function (w) {
    w.querySelectorAll('h3.sec').forEach(function (h, i) { h.dataset.num = '0' + (i + 1); });
  });

  /* ---------- signature micro-interaction: pointer light on cards ---------- */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    document.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest('.world .xcard, .world .stops li');
      if (!c) return;
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      c.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }, { passive: true });
  }
  /* Thailand: water ripple where you tap a card */
  if (!reduce) {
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

  /* ---------- next-world teaser at the end of every world ---------- */
  worlds.forEach(function (w, i) {
    var nx = ids[(i + 1) % ids.length];
    var src = document.querySelector('#w-' + nx + ' .w-hero-media img').getAttribute('src');
    w.querySelector('.w-next').innerHTML =
      '<a href="#' + nx + '" data-go="' + nx + '"><img src="' + src + '" alt="" loading="lazy">' +
      '<div class="wrap"><small dir="ltr">NEXT · 0' + ((i + 1) % ids.length + 1) + '</small>' +
      '<strong>' + names[nx] + '</strong><span class="go">ליעד הבא ←</span></div></a>';
  });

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
        if (n >= max) { o.el.textContent = o.ch; clearInterval(t); return; }
        o.el.textContent = /[0-9]/.test(o.ch) ? o.ch.replace(/[0-9]/g, function () { return (Math.random() * 10) | 0; }) : HEB[(Math.random() * 22) | 0];
      }, 45);
    });
  });

  /* ---------- flight routes canvas on the gate ---------- */
  (function routes() {
    var c = document.getElementById('routes');
    if (!c) return;
    var ctx = c.getContext('2d'), w, h, dpr = Math.min(window.devicePixelRatio || 1, 2), t0 = performance.now(), raf;
    // destinations as relative points (rough projection, TLV on the right in RTL feel)
    var tlv = [0.88, 0.62];
    var pts = [[0.42, 0.38], [0.30, 0.30], [0.50, 0.66], [0.24, 0.40], [0.08, 0.86], [0.34, 0.50]];
    var stars = [];
    for (var i = 0; i < 90; i++) stars.push([Math.random(), Math.random(), Math.random() * 1.2 + .2]);
    function size() { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function draw(now) {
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
      if (!reduce && !current) raf = requestAnimationFrame(draw);
    }
    size(); window.addEventListener('resize', size);
    raf = requestAnimationFrame(draw);
    window.__routesResume = function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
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
    var wins = Array.prototype.slice.call(w.querySelectorAll('.w-window img'));
    var ticking = false;
    function onScroll() {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var st = w.scrollTop, max = w.scrollHeight - w.clientHeight;
        bar.style.transform = 'scaleX(' + (max > 0 ? st / max : 0) + ')';
        if (reduce) return;
        if (st < w.clientHeight * 1.2) heroMedia.style.transform = 'translate3d(0,' + (st * 0.35) + 'px,0)';
        var vh = w.clientHeight;
        wins.forEach(function (im) {
          var r = im.parentNode.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) return;
          var p = (r.top + r.height / 2 - vh / 2) / vh;
          im.style.transform = 'translate3d(0,' + (p * -12) + '%,0)';
        });
      });
    }
    w.addEventListener('scroll', onScroll, { passive: true });

    // hero photos crossfade, slow ken-burns
    var imgs = w.querySelectorAll('.w-hero-media img'), k = 0;
    if (imgs.length > 1 && !reduce) {
      w.__cycle = setInterval(function () {
        if (current !== w.dataset.world) return;
        imgs[k].classList.remove('on'); k = (k + 1) % imgs.length; imgs[k].classList.add('on');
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
    // safety net: if the tab is throttled and the animation never ticks, finish it on a timer
    var guard = new Promise(function (res) {
      setTimeout(function () { try { if (a.playState !== 'finished') a.finish(); } catch (e) {} res(); }, (opt.duration || 0) + 250);
    });
    return Promise.race([a.finished.catch(function () {}), guard]);
  }

  function openWorld(id, dir, afterTakeoff) {
    var w = document.getElementById('w-' + id);
    if (!w || busy || current === id) return;
    var prev = current ? document.getElementById('w-' + current) : null;
    // flight takeoff interlude (js/wow.js) when entering from the gate
    if (!prev && !afterTakeoff && !reduce && window.__takeoff) {
      busy = true;
      var keepRect = lastRect;
      abortOpen = false;
      window.__takeoff(id).then(function () {
        busy = false; lastRect = null;
        if (abortOpen) { abortOpen = false; if (location.hash) history.pushState(null, '', location.pathname); return; }
        openWorld(id, dir, true);
      });
      void keepRect;
      return;
    }
    busy = true;
    if (!prev) homeScroll = window.scrollY;
    setupWorld(w);
    w.hidden = false; w.scrollTop = 0;
    w.style.zIndex = 2; if (prev) prev.style.zIndex = 1;
    w.classList.remove('enter'); void w.offsetWidth; w.classList.add('enter');
    body.classList.add('locked'); body.dataset.view = 'world'; body.dataset.world = id;
    dock.hidden = false; dockUpdate(id);
    current = id;
    document.title = names[id] + ' · ספטמבר 2027';

    var vw = window.innerWidth, vh = window.innerHeight, from;
    if (!prev && lastRect) {
      var r = lastRect;
      from = 'inset(' + r.top + 'px ' + (vw - r.right) + 'px ' + (vh - r.bottom) + 'px ' + r.left + 'px round 18px)';
    } else if (prev) {
      // RTL: "next" travels leftwards
      from = dir === 'prev' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    } else {
      var tp = window.__takeoffPoint || '50% 50%';
      window.__takeoffPoint = null;
      from = 'circle(0% at ' + tp + ')';
    }
    var to = from.indexOf('circle') === 0 ? 'circle(150% at ' + from.slice(from.indexOf(' at ') + 4, -1) + ')' : 'inset(0 0 0 0 round 0px)';
    var media = w.querySelector('.w-hero-media');
    anim(media, [{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 1400, easing: 'cubic-bezier(.16,1,.3,1)' });
    var p1 = anim(w, [{ clipPath: from }, { clipPath: to }], { duration: prev ? 1000 : 1100, easing: 'cubic-bezier(.7,0,.2,1)' });
    var p2 = prev ? anim(prev, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translateX(' + (dir === 'prev' ? '-12%' : '12%') + ') scale(.94)', filter: 'brightness(.4)' }], { duration: 1000, easing: 'cubic-bezier(.7,0,.2,1)' }) : Promise.resolve();
    Promise.all([p1, p2]).then(function () {
      if (prev) { prev.hidden = true; prev.style.zIndex = ''; }
      w.focus({ preventScroll: true });
      busy = false;
      document.dispatchEvent(new CustomEvent("world:opened", { detail: { id: id, from: prev ? prev.dataset.world : null } }));
    });
    lastRect = null;
  }

  function closeWorld(targetHash) {
    // home pressed during the takeoff interlude: abort the flight instead of landing in the world
    if (!current && busy && window.__takeoffAbort) { abortOpen = true; window.__takeoffAbort(); return; }
    if (!current) { if (targetHash) scrollToHome(targetHash); return; }
    // a click mid-transition is queued, never dropped
    if (busy) { setTimeout(function () { closeWorld(targetHash); }, 80); return; }
    var w = document.getElementById('w-' + current);
    busy = true;
    var slice = document.querySelector('.slice[data-go="' + current + '"]');
    body.classList.remove('locked'); body.dataset.view = 'gate'; delete body.dataset.world;
    window.scrollTo({ top: targetHash ? 0 : homeScroll, behavior: 'instant' });
    dock.hidden = true;
    current = null;
    document.title = 'ספטמבר 2027 · לאן טסים';
    if (window.__routesResume) window.__routesResume();
    // quick, light exit: the world lifts away and the gate is already live underneath
    anim(w, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.04)' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).then(function () {
      w.hidden = true; busy = false;
      w.getAnimations().forEach(function (a) { a.cancel(); });
      document.dispatchEvent(new CustomEvent('world:closed', { detail: { id: w.dataset.world } }));
      if (targetHash) scrollToHome(targetHash);
      else if (slice) slice.focus({ preventScroll: true });
    });
  }

  function scrollToHome(hash) {
    var el = document.querySelector(hash);
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function route(dir) {
    var h = location.hash.slice(1);
    if (ids.indexOf(h) > -1) openWorld(h, dir);
    else if (current) closeWorld(h && h !== 'top' ? '#' + h : null);
  }

  function go(id, dir) {
    if (busy) { setTimeout(function () { go(id, dir); }, 120); return; }
    pendingDir = dir;
    if (location.hash === '#' + id) route(dir); else location.hash = id;
  }
  var pendingDir = null;
  window.addEventListener('hashchange', function () { route(pendingDir); pendingDir = null; });

  // capture the slice rect for the zoom-from-card transition
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var h = a.getAttribute('href').slice(1);
    // home/top links pressed while the takeoff plays: cancel the flight
    if (!current && busy && window.__takeoffAbort && ids.indexOf(h) < 0) { e.preventDefault(); closeWorld(null); return; }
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
  dock.querySelector('[data-next]').addEventListener('click', function () { step(1); });
  dock.querySelector('[data-prev]').addEventListener('click', function () { step(-1); });
  dock.querySelector('[data-home-btn]').addEventListener('click', function () { history.pushState(null, '', location.pathname); closeWorld(null); });

  document.addEventListener('keydown', function (e) {
    if (!current || (e.target.closest && e.target.closest('select, input, textarea'))) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(1); }      // RTL: left = forward
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(-1); }
    else if (e.key === 'Escape') { history.pushState(null, '', location.pathname); closeWorld(null); }
  });

  // horizontal swipe between worlds on touch screens
  var sx = 0, sy = 0, st = 0;
  document.addEventListener('touchstart', function (e) { if (!current) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!current) return;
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
      var src = w.querySelector('.w-hero-media img').getAttribute('src');
      return '<div class="vs-col" style="--acc:var(--c-' + id + ')"><div class="vs-ph"><img src="' + src + '" alt=""></div><h3>' + names[id] + '</h3>' +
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

  /* ---------- hooks for js/wow.js ---------- */
  window.__nav = {
    go: function (id) { go(id, current ? (ids.indexOf(id) < ids.indexOf(current) ? 'prev' : 'next') : null); },
    home: function () { history.pushState(null, '', location.pathname); closeWorld(null); },
    current: function () { return current; },
    busy: function () { return busy; },
    ids: ids, names: names
  };

  /* ---------- deep link on load ---------- */
  if (ids.indexOf(location.hash.slice(1)) > -1) openWorld(location.hash.slice(1));
})();

/* top bar gets a solid backdrop once the home page scrolls */
(function () {
  var hud = document.querySelector('.hud-top');
  if (!hud) return;
  function upd() { hud.classList.toggle('scrolled', window.scrollY > 40 && document.body.dataset.view !== 'world'); }
  window.addEventListener('scroll', upd, { passive: true }); upd();
})();
