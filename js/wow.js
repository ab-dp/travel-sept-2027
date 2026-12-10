/* ספטמבר 2027 · wow layer: takeoff interlude, landscape-filled titles, scroll-drawn route maps, presentation tour.
   Depends on window.__nav exposed by js/site.js. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = window.__nav;
  if (!nav) return;
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var heroOf = function (id, i, width) {
    var imgs = document.querySelectorAll('#w-' + id + ' .w-hero-media img');
    return window.__srcFor(imgs[i] || imgs[0], width);
  };
  // per-destination facts come from data/destinations.json, inlined by tools/build.mjs
  var DEST = {};
  (window.__DEST || []).forEach(function (d) { DEST[d.id] = d; });

  /* =========================================================
     1. TAKEOFF: a plane flies the arc TLV → destination, then the world opens from the landing point
     ========================================================= */
  var POS = {};
  Object.keys(DEST).forEach(function (k) { POS[k] = DEST[k].map; });
  var TLV = [850, 320];
  var PLANE = 'M-9 -1.2 L5 -1.2 L10 0 L5 1.2 L-9 1.2 Z M-1 -1.2 L-5 -8 L-2.6 -8 L3 -1.2 Z M-1 1.2 L-5 8 L-2.6 8 L3 1.2 Z M-8 -1 L-10.5 -4.5 L-9 -4.5 L-6 -1 Z M-8 1 L-10.5 4.5 L-9 4.5 L-6 1 Z';

  window.__takeoff = function (id) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.className = 'takeoff';
      ov.setAttribute('role', 'presentation');
      ov.innerHTML =
        '<div class="to-bg" style="background-image:url(' + heroOf(id, 0, 1280) + ')"></div>' +
        '<div class="to-hud" dir="ltr">' + DEST[id].route.map(function (c) { return '<span>' + c + '</span>'; }).join('<i></i>') + '</div>' +
        '<div class="to-name">' + nav.names[id] + '</div>' +
        '<div class="to-skip">לחיצה לדילוג</div>';
      var svg = el('svg', { viewBox: '0 0 1000 500', preserveAspectRatio: 'xMidYMid meet', class: 'to-map', 'aria-hidden': 'true' });
      // faint grid
      var g = el('g', { class: 'to-grid' }, svg);
      for (var x = 0; x <= 1000; x += 50) el('line', { x1: x, y1: 0, x2: x, y2: 500 }, g);
      for (var y = 0; y <= 500; y += 50) el('line', { x1: 0, y1: y, x2: 1000, y2: y }, g);
      // other destinations as dim dots
      Object.keys(POS).forEach(function (k) {
        el('circle', { cx: POS[k][0], cy: POS[k][1], r: k === id ? 0 : 3, class: 'to-dot' }, svg);
      });
      var d = POS[id];
      var cx = (TLV[0] + d[0]) / 2, cy = Math.min(TLV[1], d[1]) - 170;
      var pathD = 'M' + TLV[0] + ' ' + TLV[1] + ' Q' + cx + ' ' + cy + ' ' + d[0] + ' ' + d[1];
      el('path', { d: pathD, class: 'to-arc-ghost' }, svg);
      var arc = el('path', { d: pathD, class: 'to-arc' }, svg);
      el('circle', { cx: TLV[0], cy: TLV[1], r: 6, class: 'to-origin' }, svg);
      var ring = el('circle', { cx: d[0], cy: d[1], r: 7, class: 'to-target' }, svg);
      var plane = el('path', { d: PLANE, class: 'to-plane' }, svg);
      ov.insertBefore(svg, ov.querySelector('.to-name'));
      document.body.appendChild(ov);

      var len = arc.getTotalLength();
      arc.style.strokeDasharray = len; arc.style.strokeDashoffset = len;
      var DUR = window.__takeoffDuration || 1200, t0 = null, done = false, raf;

      function landingPoint() {
        var m = svg.getScreenCTM();
        if (!m) return null;
        var p = svg.createSVGPoint(); p.x = d[0]; p.y = d[1];
        var s = p.matrixTransform(m);
        return Math.round(s.x) + 'px ' + Math.round(s.y) + 'px';
      }
      function finish() {
        if (done) return; done = true;
        window.__takeoffAbort = null;
        cancelAnimationFrame(raf);
        window.__takeoffPoint = landingPoint();
        ov.removeEventListener('click', finish);
        document.removeEventListener('keydown', onKey, true);
        resolve();
        // let the world clip in above, then remove the overlay
        ov.classList.add('out');
        setTimeout(function () { ov.remove(); }, 900);
      }
      function frame(now) {
        if (!t0) t0 = now;
        var t = Math.min((now - t0) / DUR, 1), k = ease(t);
        arc.style.strokeDashoffset = len * (1 - k);
        var L = len * k, p = arc.getPointAtLength(L), q = arc.getPointAtLength(Math.min(L + 1, len));
        var ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
        if (L >= len - 1) { var b = arc.getPointAtLength(len - 2); ang = Math.atan2(p.y - b.y, p.x - b.x) * 180 / Math.PI; }
        var sc = 1.6 + Math.sin(Math.PI * k) * 0.9;
        plane.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ') rotate(' + ang + ') scale(' + sc + ')');
        if (t >= 0.82) ring.classList.add('hit');
        if (t < 1) raf = requestAnimationFrame(frame);
        else setTimeout(finish, 260);
      }
      requestAnimationFrame(function () { ov.classList.add('in'); raf = requestAnimationFrame(frame); });
      ov.addEventListener('click', finish);
      function onKey(e) { if (e.key === 'Escape' && window.__takeoffAbort) nav.home(); else finish(); }
      document.addEventListener('keydown', onKey, true);
      window.__takeoffAbort = function () { window.__takeoffAbort = null; finish(); };
      setTimeout(finish, DUR + 900); // never get stuck if frames are throttled
    });
  };

  /* =========================================================
     2. LANDSCAPE-FILLED TITLES: the country name shows the landscape through its letters, drifting on scroll
     ========================================================= */
  document.querySelectorAll('.world').forEach(function (w) {
    var id = w.dataset.world;
    if (id === 'japan') return; // Japan keeps its thin ink type on purpose
    var t = w.querySelector('.w-title');
    if (!t) return;
    t.classList.add('w-title-fill');
    // absolute URL: a relative one inside a custom property would resolve against css/.
    // Set when the world is about to open (event from js/site.js), once the browser's AVIF support is known.
    var setFill = function (e) {
      if (e.detail.id !== id || t.style.getPropertyValue('--fill')) return;
      t.style.setProperty('--fill', 'url("' + new URL(heroOf(id, 1, 1280), location.href).href + '")');
    };
    document.addEventListener('world:prepare', setFill);
    if (reduce) return;
    w.addEventListener('scroll', function () {
      var st = w.scrollTop;
      if (st > w.clientHeight) return;
      t.style.setProperty('--fy', (50 + st / w.clientHeight * 40).toFixed(1) + '%');
    }, { passive: true });
  });

  /* =========================================================
     3. ROUTE MAP: a HUD map of the itinerary that draws itself as you scroll
     ========================================================= */
  function buildMap(w) {
    var id = w.dataset.world, geo = DEST[id] && DEST[id].stops, trip = w.querySelector('.trip');
    if (!geo || !trip) return;
    var stops = Array.prototype.slice.call(trip.querySelectorAll('.stops li'));
    if (stops.length !== geo.length) return;
    var small = window.innerWidth < 760;
    var W = small ? 600 : 1000, H = small ? 640 : 420, pad = small ? 90 : 70;
    var lons = geo.map(function (g) { return g[0]; }), lats = geo.map(function (g) { return g[1]; });
    var minX = Math.min.apply(0, lons), maxX = Math.max.apply(0, lons), minY = Math.min.apply(0, lats), maxY = Math.max.apply(0, lats);
    var sx = (W - pad * 2) / Math.max(maxX - minX, 1), sy = (H - pad * 2) / Math.max(maxY - minY, 1), s = Math.min(sx, sy);
    var ox = (W - (maxX - minX) * s) / 2, oy = (H - (maxY - minY) * s) / 2;
    var P = geo.map(function (g) { return [ox + (g[0] - minX) * s, oy + (maxY - g[1]) * s]; });

    var box = document.createElement('div');
    box.className = 'route-map';
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'מפת המסלול: ' + stops.map(function (li) { return li.querySelector('h4').textContent; }).join(' ← ') });
    var grid = el('g', { class: 'rm-grid' }, svg);
    for (var x = 0; x <= W; x += 40) el('line', { x1: x, y1: 0, x2: x, y2: H }, grid);
    for (var y = 0; y <= H; y += 40) el('line', { x1: 0, y1: y, x2: W, y2: y }, grid);
    // coordinate ticks
    var tk = el('g', { class: 'rm-ticks' }, svg);
    [minX, (minX + maxX) / 2, maxX].forEach(function (lon) {
      var t = el('text', { x: ox + (lon - minX) * s, y: H - 12, 'text-anchor': 'middle' }, tk); t.textContent = Math.abs(lon).toFixed(1) + '°' + (lon < 0 ? 'W' : 'E');
    });
    [minY, maxY].forEach(function (lat) {
      var t = el('text', { x: 14, y: oy + (maxY - lat) * s + 4 }, tk); t.textContent = Math.abs(lat).toFixed(1) + '°' + (lat < 0 ? 'S' : 'N');
    });
    // smooth arcs between stops
    var d = 'M' + P[0][0] + ' ' + P[0][1];
    for (var i = 1; i < P.length; i++) {
      var a = P[i - 1], b = P[i];
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
      var dist = Math.sqrt(dx * dx + dy * dy) || 1, bend = Math.min(80, dist * 0.25) * (i % 2 ? 1 : -1);
      if (dist < 4) { mx += 60; my -= 60; bend = 0; } // round trip back to the same city
      d += ' Q' + (mx - dy / dist * bend) + ' ' + (my + dx / dist * bend) + ' ' + b[0] + ' ' + b[1];
    }
    el('path', { d: d, class: 'rm-ghost' }, svg);
    var path = el('path', { d: d, class: 'rm-path' }, svg);
    var plane = el('path', { d: PLANE, class: 'rm-plane' }, svg);
    var seen = {}, placed = 0;
    var marks = P.map(function (p, i) {
      var key = Math.round(p[0]) + ',' + Math.round(p[1]);
      var g = el('g', { class: 'rm-stop' + (seen[key] ? ' dup' : '') }, svg);
      el('circle', { cx: p[0], cy: p[1], r: 16, class: 'rm-halo' }, g);
      el('circle', { cx: p[0], cy: p[1], r: 6, class: 'rm-pin' }, g);
      if (!seen[key]) {
        var name = stops[i].querySelector('h4').textContent;
        var n = (stops[i].querySelector('.n') || {}).firstChild;
        // label side: away from close neighbours, alternating above/below in clusters
        var left = p[0] > W * 0.6, below = false;
        var near = P.some(function (o, j) { return j !== i && Math.abs(o[0] - p[0]) + Math.abs(o[1] - p[1]) > 4 && Math.abs(o[0] - p[0]) < 170 && Math.abs(o[1] - p[1]) < 70; });
        var lx = p[0] + (left ? -20 : 20), anchor = left ? 'end' : 'start', ty = p[1] - 4;
        if (near) { below = placed % 2 === 1; lx = p[0]; anchor = 'middle'; ty = below ? p[1] + 42 : p[1] - 44; placed++; }
        var t = el('text', { x: lx, y: ty, 'text-anchor': anchor, class: 'rm-name' }, g);
        t.textContent = name;
        var t2 = el('text', { x: lx, y: ty + 22, 'text-anchor': anchor, class: 'rm-nights' }, g);
        var cnt = n ? n.textContent.trim() : '';
        t2.textContent = cnt === '1' ? 'לילה אחד' : cnt + ' לילות';
      }
      seen[key] = true;
      return g;
    });
    box.appendChild(svg);
    var nights = trip.querySelector('.nights');
    trip.insertBefore(box, nights ? nights.nextSibling : trip.firstChild);

    var len = path.getTotalLength();
    // lengths at which each stop is reached
    var reach = [0];
    for (var j = 1; j < P.length; j++) {
      // scan forward along the curve for the closest point to the next stop
      var lo = reach[j - 1], target = P[j], best = lo, bestD = 1e9;
      for (var L = lo; L <= len; L += 2) {
        var q = path.getPointAtLength(L), dd = (q.x - target[0]) * (q.x - target[0]) + (q.y - target[1]) * (q.y - target[1]);
        if (dd < bestD) { bestD = dd; best = L; }
        if (dd < 4) break;
      }
      reach.push(best);
    }
    path.style.strokeDasharray = len;

    function draw(k) {
      var L = len * k;
      path.style.strokeDashoffset = len - L;
      var p = path.getPointAtLength(Math.max(L, 0.01)), q = path.getPointAtLength(Math.min(L + 2, len));
      var ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
      plane.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ') rotate(' + ang + ') scale(1.5)');
      plane.style.opacity = k > 0.001 && k < 0.999 ? 1 : 0;
      marks.forEach(function (m, i) { m.classList.toggle('on', L >= reach[i] - 2); });
    }
    if (reduce) { draw(1); return; }
    draw(0);
    var ticking = false;
    w.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var r = box.getBoundingClientRect(), vh = w.clientHeight;
        // starts drawing when the map enters, finishes when it reaches the upper third
        var k = (vh - r.top) / (vh * 0.75 + r.height * 0.2);
        draw(Math.max(0, Math.min(1, k)));
      });
    }, { passive: true });
  }
  document.querySelectorAll('.world').forEach(buildMap);

  /* =========================================================
     5. PRESENTATION TOUR: auto-plays every world like a trailer. Any input stops it
     ========================================================= */
  var hud = document.querySelector('.hud-top');
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'tour-btn';
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>מצב הצגה</span>';
  btn.setAttribute('aria-label', 'מצב הצגה: סיור אוטומטי בכל היעדים');
  hud.insertBefore(btn, hud.querySelector('.toggle'));
  var pill = document.createElement('div');
  pill.className = 'tour-pill'; pill.hidden = true;
  pill.innerHTML = '<span class="tp-dot"></span><span class="tp-text">מצב הצגה</span><span class="tp-bar"><i></i></span><button type="button">עצירה</button>';
  document.body.appendChild(pill);

  var touring = false, timer = null, scrollRaf = null, tourIdx = 0, stepEnd = 0, stepLen = 1, runId = 0;
  var cards = document.createElement('div');
  cards.className = 'tour-card'; cards.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cards);
  var wait = function (ms) { return new Promise(function (r) { timer = setTimeout(r, ms); }); };
  function progress(t0, len) { stepEnd = t0 + len; stepLen = len; }

  // continuous camera move: a trapezoid speed profile (soft start, steady cruise, soft landing)
  function cruise(w, ms, my) {
    return new Promise(function (res) {
      var from = w.scrollTop, to = w.scrollHeight - w.clientHeight, dist = to - from, t0 = performance.now(), ramp = Math.min(0.12, 1400 / ms);
      if (dist <= 0) return res();
      function pos(t) {
        if (t < ramp) return (t * t) / (2 * ramp * (1 - ramp));
        if (t > 1 - ramp) { var u = 1 - t; return 1 - (u * u) / (2 * ramp * (1 - ramp)); }
        return (t - ramp / 2) / (1 - ramp);
      }
      function f(now) {
        if (!touring || my !== runId) return res();
        var t = Math.min((now - t0) / ms, 1);
        // re-read the end each frame: lazy images can grow the page while we travel
        to = w.scrollHeight - w.clientHeight; dist = to - from;
        w.scrollTop = from + dist * pos(t);
        if (t < 1) scrollRaf = requestAnimationFrame(f); else res();
      }
      scrollRaf = requestAnimationFrame(f);
    });
  }
  // wait for the router; nudge it again if a transition swallowed the request
  async function arrive(id, my) {
    var t0 = performance.now(), asked = 0;
    while (touring && my === runId) {
      if (nav.current() === id && !nav.busy()) return true;
      if (!nav.busy() && nav.current() !== id && performance.now() - asked > 2500) { asked = performance.now(); nav.go(id); }
      if (performance.now() - t0 > 15000) return false;
      await wait(100);
    }
    return false;
  }
  function titleCard(id, i) {
    cards.innerHTML = '<span class="tc-num" dir="ltr">0' + (i + 1) + ' / 0' + nav.ids.length + '</span><span class="tc-name">' + nav.names[id] + '</span>';
    cards.classList.remove('on'); void cards.offsetWidth; cards.classList.add('on');
  }

  async function playWorld(id, i, my) {
    if (!(await arrive(id, my))) return;
    var w = document.getElementById('w-' + id);
    pill.querySelector('.tp-text').textContent = nav.names[id];
    titleCard(id, i);
    var travel = w.scrollHeight - w.clientHeight;
    var ms = Math.max(14000, Math.min(32000, travel / 0.38)); // about 380px a second: a steady camera glide
    var hold = 1700, land = 1000;
    progress(performance.now(), hold + ms + land);
    await wait(hold);
    if (!touring || my !== runId) return;
    await cruise(w, ms, my);
    if (!touring || my !== runId) return;
    await wait(land);
  }
  async function tour() {
    var my = ++runId;
    touring = true; document.body.classList.add('touring');
    if (!barRaf) barRaf = requestAnimationFrame(bar);
    pill.hidden = false; btn.setAttribute('aria-pressed', 'true');
    for (; tourIdx < nav.ids.length && touring && my === runId; tourIdx++) {
      var id = nav.ids[tourIdx];
      if (nav.current() !== id) nav.go(id);
      await playWorld(id, tourIdx, my);
    }
    if (touring && my === runId) { stop(); nav.home(); }
  }
  function stop() {
    if (!touring) return;
    touring = false; runId++; clearTimeout(timer); cancelAnimationFrame(scrollRaf);
    document.body.classList.remove('touring'); cards.classList.remove('on');
    pill.hidden = true; btn.setAttribute('aria-pressed', 'false');
  }
  function start() {
    if (touring) return;
    var cur = nav.ids.indexOf(nav.current());
    tourIdx = Math.max(0, cur);
    if (cur > -1) document.getElementById('w-' + nav.current()).scrollTop = 0;
    tour();
  }
  btn.addEventListener('click', function (e) { e.stopPropagation(); touring ? stop() : start(); });
  pill.querySelector('button').addEventListener('click', function (e) { e.stopPropagation(); stop(); });
  ['wheel', 'touchstart', 'mousedown'].forEach(function (ev) {
    window.addEventListener(ev, function (e) { if (touring && !e.target.closest('.tour-btn, .tour-pill')) stop(); }, { passive: true, capture: true });
  });
  // any key stops the tour (keys on the tour controls themselves excepted)
  document.addEventListener('keydown', function (e) {
    if (!touring || (e.target.closest && e.target.closest('.tour-btn, .tour-pill'))) return;
    stop();
  }, true);
  // progress bar of the tour pill: runs only while a tour plays
  var barRaf = 0, barEl = pill.querySelector('.tp-bar i');
  function bar() {
    if (!touring) { barRaf = 0; return; }
    var left = Math.max(0, stepEnd - performance.now());
    barEl.style.transform = 'scaleX(' + (1 - left / stepLen) + ')';
    barRaf = requestAnimationFrame(bar);
  }
})();
