/* ספטמבר 2027 · world router, transitions and motion. Vanilla JS, no dependencies. */
(function () {
  'use strict';
  var reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = reduceMq.matches;
  reduceMq.addEventListener('change', function (e) { reduce = e.matches; });
  var body = document.body;
  var home = document.querySelector('.home');
  var status = document.getElementById('world-status');
  var worlds = Array.prototype.slice.call(document.querySelectorAll('.world'));
  var ids = worlds.map(function (w) { return w.dataset.world; });
  var names = {};
  worlds.forEach(function (w) { names[w.dataset.world] = w.getAttribute('aria-label'); });
  var dest = {};
  (window.__DEST || []).forEach(function (d) { dest[d.id] = d; });
  var dock = document.querySelector('.dock');
  var current = null, busy = false, lastRect = null, homeScroll = 0;

  /* ---------- images: pick a variant of a <picture> for a given CSS width ---------- */
  // Reads the srcset of the image's <picture> and returns the smallest candidate that covers width * devicePixelRatio.
  // AVIF when the browser already chose AVIF for an opening image (window.__avif), otherwise WebP.
  var isAvif = function (im) { return /\.avif(\?|$)/.test(im.currentSrc || ''); };
  window.__avif = false;
  document.querySelectorAll('.op-shot img').forEach(function (im) {
    var check = function () { if (isAvif(im)) window.__avif = true; };
    if (im.complete) check(); else im.addEventListener('load', check, { once: true });
  });
  window.__srcFor = function (img, cssWidth) {
    if (!img) return '';
    var fmt = window.__avif || isAvif(img) ? 'avif' : 'webp';
    var pic = img.parentNode, source = pic && pic.tagName === 'PICTURE' ? pic.querySelector('source[type="image/' + fmt + '"]') : null;
    if (!source) return img.getAttribute('src');
    var need = (cssWidth || window.innerWidth) * Math.min(window.devicePixelRatio || 1, 2);
    var cands = source.getAttribute('srcset').split(',').map(function (c) {
      var p = c.trim().split(/\s+/);
      return { url: p[0], w: parseInt(p[1], 10) };
    }).sort(function (a, b) { return a.w - b.w; });
    for (var i = 0; i < cands.length; i++) if (cands[i].w >= need) return cands[i].url;
    return cands[cands.length - 1].url;
  };

  /* ---------- per-world display fonts load when that world is about to open ---------- */
  var fontsLoaded = {};
  window.__loadWorldFont = function (id) {
    var f = dest[id] && dest[id].font;
    if (!f || fontsLoaded[f]) return;
    fontsLoaded[f] = true;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + f + '&display=swap';
    document.head.appendChild(l);
  };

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

  /* ---------- next-world teaser at the end of a world (built when the world first opens) ---------- */
  function buildTeaser(w) {
    var nx = ids[(ids.indexOf(w.dataset.world) + 1) % ids.length];
    var im = document.querySelector('#w-' + nx + ' .w-hero-media img');
    w.querySelector('.w-next').innerHTML =
      '<a href="#' + nx + '" data-go="' + nx + '"><img src="' + window.__srcFor(im, 1280) + '" alt="" width="' + im.getAttribute('width') + '" height="' + im.getAttribute('height') + '" loading="lazy" decoding="async">' +
      '<div class="wrap"><small>היעד הבא</small>' +
      '<strong>' + names[nx] + '</strong><span class="go">לעולם של ' + names[nx] + ' ←</span></div></a>';
  }

  /* ---------- world behaviour: draw-ins, parallax, progress, hero cycle ---------- */
  function setupWorld(w) {
    if (w.__ready) return; w.__ready = true;
    buildTeaser(w);
    // one-shot draw-ins: gauges fill, night bars grow, section underlines and per-world marks appear.
    // Text is never hidden; only these decorative states wait for their element to come into view.
    var draws = w.querySelectorAll('.w-window, .trip, .two .card, .w-body h3.sec');
    if (reduce || !('IntersectionObserver' in window)) {
      draws.forEach(function (el) { el.classList.add('in'); });
    } else {
      var dio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); dio.unobserve(e.target); } });
      }, { root: w, threshold: 0.15 });
      draws.forEach(function (el) { dio.observe(el); });
    }
    var bar = w.querySelector('.w-progress i');
    var heroMedia = w.querySelector('.w-hero-media');
    // parallax windows: the <img> moves inside its .w-window frame (its <picture> parent has no box of its own)
    var wins = Array.prototype.map.call(w.querySelectorAll('.w-window:not(.w-dn) img'), function (im) {
      return { img: im, box: im.closest('.w-window') };
    });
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
        // read every window position first, then write the transforms
        var rects = wins.map(function (o) { return o.box.getBoundingClientRect(); });
        wins.forEach(function (o, i) {
          var r = rects[i];
          if (r.bottom < 0 || r.top > vh) return;
          var p = (r.top + r.height / 2 - vh / 2) / vh;
          o.img.style.transform = 'translate3d(0,' + (p * -12) + '%,0)';
        });
      });
    }
    w.addEventListener('scroll', onScroll, { passive: true });

    // the hero's looping motif pauses once the hero has scrolled away (CSS: .world.hero-off)
    var heroEl = w.querySelector('.w-hero');
    if (heroEl && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        w.classList.toggle('hero-off', !es[0].isIntersecting);
      }, { root: w, threshold: 0 }).observe(heroEl);
    }

    // hero photos crossfade, slow ken-burns
    var imgs = w.querySelectorAll('.w-hero-media img'), k = 0;
    if (imgs.length > 1 && !reduce) {
      w.__cycle = setInterval(function () {
        if (current !== w.dataset.world || w.classList.contains('hero-off')) return;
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

  /* ---------- the descent: altimeter shown while a world opens from the home page ---------- */
  function altimeter(ms) {
    var el = document.createElement('div');
    el.className = 'alt'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i></i><b dir="ltr">10,000</b><small>מטר</small>';
    document.body.appendChild(el);
    var num = el.querySelector('b'), bar = el.querySelector('i'), t0 = performance.now();
    (function frame(now) {
      var k = Math.min((now - t0) / ms, 1), e = 1 - Math.pow(1 - k, 3);
      num.textContent = Math.round(10000 * (1 - e)).toLocaleString('en-US');
      bar.style.transform = 'scaleY(' + (1 - e) + ')';
      if (k < 1) requestAnimationFrame(frame);
      else el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then(function () { el.remove(); });
    })(t0);
  }
  /* ---------- connecting flight: a short route strip between two worlds ---------- */
  function km(a, b) {
    var R = 6371, r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLon = (b[0] - a[0]) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return Math.round(2 * R * Math.asin(Math.sqrt(h)) / 10) * 10;
  }
  function hop(fromId, toId, ms) {
    var a = dest[fromId] && dest[fromId].gateway, b = dest[toId] && dest[toId].gateway;
    if (!a || !b) return;
    var el = document.createElement('div');
    el.className = 'hop'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span>' + a.name + '</span><i><b></b></i><span>' + b.name + '</span><small>' + km(a.lonlat, b.lonlat).toLocaleString('en-US') + ' ק״מ</small>';
    document.body.appendChild(el);
    el.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: ms + 400, easing: 'linear' }).finished.then(function () { el.remove(); });
    el.querySelector('b').animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
  }

  function openWorld(id, dir) {
    var w = document.getElementById('w-' + id);
    if (!w || busy || current === id) return;
    var prev = current ? document.getElementById('w-' + current) : null;
    window.__loadWorldFont(id);
    busy = true;
    if (!prev) homeScroll = window.scrollY;
    setupWorld(w);
    document.dispatchEvent(new CustomEvent('world:prepare', { detail: { id: id } }));
    // the first hero photo is lazy in the markup (hidden worlds must not download); fetch it now, first
    var lead = w.querySelector('.w-hero-media img');
    if (lead) { lead.fetchPriority = 'high'; lead.loading = 'eager'; }
    w.hidden = false; w.scrollTop = 0;
    w.style.zIndex = 2; if (prev) prev.style.zIndex = 1;
    w.classList.remove('enter');
    if (dir !== 'key') { void w.offsetWidth; w.classList.add('enter'); }
    body.classList.add('locked'); body.dataset.view = 'world'; body.dataset.world = id;
    home.inert = true;
    dock.hidden = false; dockUpdate(id);
    current = id;
    document.title = names[id] + ' · ספטמבר 2027';

    var vw = window.innerWidth, vh = window.innerHeight, from;
    if (!prev && lastRect) {
      var r = lastRect;
      from = 'inset(' + r.top + 'px ' + (vw - r.right) + 'px ' + (vh - r.bottom) + 'px ' + r.left + 'px round 28px)';
    } else if (prev) {
      // RTL: "next" travels leftwards
      from = dir === 'prev' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    } else {
      from = 'circle(0% at 50% 50%)';
    }
    var to = from.indexOf('circle') === 0 ? 'circle(150% at ' + from.slice(from.indexOf(' at ') + 4, -1) + ')' : 'inset(0 0 0 0 round 0px)';
    var media = w.querySelector('.w-hero-media');
    if (dir === 'key') {
      // keyboard stepping: a short fade, no camera move
      anim(w, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'cubic-bezier(.16,1,.3,1)' }).then(function () {
        if (prev) { prev.hidden = true; prev.style.zIndex = ''; }
        w.focus({ preventScroll: true });
        busy = false;
        document.dispatchEvent(new CustomEvent('world:opened', { detail: { id: id, from: prev ? prev.dataset.world : null } }));
      });
      lastRect = null;
      return;
    }
    // the descent: full length the first time in a visit, quick after that
    var dur = prev ? 600 : dir === 'load' ? 300 : (seenDescent() ? 450 : 900);
    if (!prev && dir !== 'load') { markDescent(); if (!reduce) altimeter(dur); }
    else if (!reduce) hop(prev.dataset.world, id, dur);
    anim(media, [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: dur + 200, easing: 'cubic-bezier(.16,1,.3,1)' });
    var p1 = anim(w, [{ clipPath: from }, { clipPath: to }], { duration: dur, easing: 'cubic-bezier(.7,0,.2,1)' });
    var p2 = prev ? anim(prev, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(' + (dir === 'prev' ? '-8%' : '8%') + ') scale(.96)', opacity: .5 }], { duration: 600, easing: 'cubic-bezier(.7,0,.2,1)' }) : Promise.resolve();
    Promise.all([p1, p2]).then(function () {
      if (prev) { prev.hidden = true; prev.style.zIndex = ''; }
      w.focus({ preventScroll: true });
      busy = false;
      document.dispatchEvent(new CustomEvent("world:opened", { detail: { id: id, from: prev ? prev.dataset.world : null } }));
    });
    lastRect = null;
  }

  function seenDescent() { try { return sessionStorage.getItem('descent') === '1'; } catch (e) { return false; } }
  function markDescent() { try { sessionStorage.setItem('descent', '1'); } catch (e) { /* storage blocked: the long descent plays again, harmless */ } }

  function closeWorld(targetHash) {
    if (!current) { if (targetHash) scrollToHome(targetHash); return; }
    // a click mid-transition is queued, never dropped
    if (busy) { setTimeout(function () { closeWorld(targetHash); }, 80); return; }
    var w = document.getElementById('w-' + current);
    busy = true;
    var entry = document.querySelector('.op-link[data-go="' + current + '"]');
    body.classList.remove('locked'); body.dataset.view = 'gate'; delete body.dataset.world;
    home.inert = false;
    window.scrollTo({ top: targetHash ? 0 : homeScroll, behavior: 'instant' });
    dock.hidden = true;
    current = null;
    document.title = 'ספטמבר 2027 · לאן טסים';
    if (status) status.textContent = 'חזרה לדף הבית';
    // quick, light exit: the world lifts away and the gate is already live underneath
    anim(w, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.04)' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).then(function () {
      w.hidden = true; busy = false;
      w.getAnimations().forEach(function (a) { a.cancel(); });
      document.dispatchEvent(new CustomEvent('world:closed', { detail: { id: w.dataset.world } }));
      if (targetHash) scrollToHome(targetHash);
      else if (entry) entry.focus({ preventScroll: true });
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

  // capture the clicked photo's rect: the world opens out of it
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var h = a.getAttribute('href').slice(1);
    if (ids.indexOf(h) > -1) {
      e.preventDefault();
      if (!current) {
        var box = a.classList.contains('op-link') || a.classList.contains('pass') ? a : null;
        lastRect = a.classList.contains('op-link') && window.__openingRect ? window.__openingRect() : box ? box.getBoundingClientRect() : null;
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

  function step(n, viaKey) {
    if (!current) return;
    var i = (ids.indexOf(current) + n + ids.length) % ids.length;
    go(ids[i], viaKey ? 'key' : n > 0 ? 'next' : 'prev');
  }
  dock.querySelector('[data-next]').addEventListener('click', function () { step(1); });
  dock.querySelector('[data-prev]').addEventListener('click', function () { step(-1); });
  dock.querySelector('[data-home-btn]').addEventListener('click', function () { history.pushState(null, '', location.pathname); closeWorld(null); });

  document.addEventListener('keydown', function (e) {
    if (!current || (e.target.closest && e.target.closest('select, input, textarea'))) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(1, true); }      // RTL: left = forward
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(-1, true); }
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
      var src = window.__srcFor(w.querySelector('.w-hero-media img'), 640);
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

  /* ---------- hooks for js/wow.js ---------- */
  window.__nav = {
    go: function (id) { go(id, current ? (ids.indexOf(id) < ids.indexOf(current) ? 'prev' : 'next') : null); },
    home: function () { history.pushState(null, '', location.pathname); closeWorld(null); },
    current: function () { return current; },
    busy: function () { return busy; },
    ids: ids, names: names
  };

  /* ---------- deep link on load ---------- */
  if (ids.indexOf(location.hash.slice(1)) > -1) openWorld(location.hash.slice(1), 'load');
})();

/* top bar gets a solid backdrop once the home page scrolls */
(function () {
  var hud = document.querySelector('.hud-top');
  if (!hud) return;
  var opening = document.getElementById('opening');
  // stays transparent while the opening trailer fills the screen
  function upd() {
    var overFilm = opening && opening.dataset.active === '1'; // set by js/opening.js while the trailer is pinned
    hud.classList.toggle('scrolled', window.scrollY > 40 && document.body.dataset.view !== 'world' && !overFilm);
  }
  window.addEventListener('scroll', upd, { passive: true }); upd();
})();
