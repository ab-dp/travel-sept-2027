/* ספטמבר 2027 · wow layer: landscape-filled titles, scroll-drawn route maps, presentation tour.
   Depends on window.__nav exposed by js/site.js. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var V2 = document.documentElement.classList.contains('v2');
  var nav = window.__nav;
  if (!nav) return;
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var PLANE = 'M-9 -1.2 L5 -1.2 L10 0 L5 1.2 L-9 1.2 Z M-1 -1.2 L-5 -8 L-2.6 -8 L3 -1.2 Z M-1 1.2 L-5 8 L-2.6 8 L3 1.2 Z M-8 -1 L-10.5 -4.5 L-9 -4.5 L-6 -1 Z M-8 1 L-10.5 4.5 L-9 4.5 L-6 1 Z';

  /* =========================================================
     1. LANDSCAPE-FILLED TITLES: the country name shows the landscape through its letters, drifting on scroll
     ========================================================= */
  document.querySelectorAll('.world').forEach(function (w) {
    var id = w.dataset.world;
    if (id === 'japan') return; // Japan keeps solid ink type on purpose
    var t = w.querySelector('.w-title');
    if (!t) return;
    // v2: Korea's name is its neon sign (css/v2/base.css), lit once by js/v2.js
    if (V2 && id === 'korea') { t.classList.add('neon'); return; }
    var imgs = w.querySelectorAll('.w-hero-media img');
    t.classList.add('w-title-fill');
    // absolute URL: a relative one inside a custom property would resolve against css/
    t.style.setProperty('--fill', 'url("' + new URL(nav.img(w.querySelector('.w-hero-media').getAttribute('data-fill') || imgs[1] || imgs[0], 1280), location.href).href + '")');
    if (reduce) return;
    nav.onScroll(w, function (st, vh) {
      if (st > vh) return;
      return function () { t.style.setProperty('--fy', (50 + st / vh * 40).toFixed(1) + '%'); };
    });
  });

  /* =========================================================
     2. ROUTE MAP: a HUD map of the itinerary that draws itself as you scroll
     ========================================================= */
  var GEO = {};
  Object.keys(nav.dest).forEach(function (id) { if (nav.dest[id].stops) GEO[id] = nav.dest[id].stops; });

  // v2: city names never collide. Each label (name + nights, centred) tries spots around its pin in order of
  // preference and takes the first that overlaps no other label or pin and stays inside the map; if none is free,
  // the one with the least overlap. Text width is measured in the world's own display font.
  var measureCtx = null;
  function textW(str, font) {
    measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
    measureCtx.font = font;
    return measureCtx.measureText(str).width * 1.08; // a little air, and room for a late font swap
  }
  function placeLabels(w, svg, labels, P, W, H, small) {
    var cs = getComputedStyle(w), disp = cs.getPropertyValue('--display').trim() || 'sans-serif', sans = cs.getPropertyValue('--sans').trim() || 'sans-serif';
    var fs = small ? 28 : 22, ns = small ? 22 : 14, nd = small ? 26 : 20; // name size, nights size, gap between the baselines
    var hgt = fs * 0.8 + nd + ns * 0.3, gap = 16;
    var taken = P.map(function (p) { return [p[0] - 10, p[1] - 10, p[0] + 10, p[1] + 10]; });
    // the latitude ticks on the left edge are in the way too (drawn before the labels, see buildMap)
    svg.querySelectorAll('.rm-ticks text').forEach(function (t) {
      var x = +t.getAttribute('x'), y = +t.getAttribute('y');
      if (x > 40) return; // the longitude ticks sit along the bottom, already kept clear below
      taken.push([0, y - 20, x + textW(t.textContent, '500 ' + (small ? 18 : 12) + 'px ' + sans) + 6, y + 6]);
    });
    function hit(r, q) { return Math.max(0, Math.min(r[2], q[2]) - Math.max(r[0], q[0])) * Math.max(0, Math.min(r[3], q[3]) - Math.max(r[1], q[1])); }
    labels.forEach(function (L) {
      var p = L.p, cnt = L.n ? L.n.textContent.trim() : '';
      var nights = cnt === '1' ? 'לילה אחד' : cnt + ' לילות';
      var bw = Math.max(textW(L.name, '800 ' + fs + 'px ' + disp), textW(nights, '500 ' + ns + 'px ' + sans));
      var spots = [
        [p[0] + gap + bw / 2, p[1] - hgt / 2], [p[0] - gap - bw / 2, p[1] - hgt / 2],
        [p[0], p[1] - gap - hgt], [p[0], p[1] + gap],
        [p[0] + bw / 2, p[1] - gap - hgt], [p[0] - bw / 2, p[1] - gap - hgt],
        [p[0] + bw / 2, p[1] + gap], [p[0] - bw / 2, p[1] + gap],
        [p[0], p[1] - gap * 2 - hgt * 2], [p[0], p[1] + gap * 2 + hgt],
      ];
      var best = null, bestCost = Infinity;
      spots.forEach(function (sp) {
        if (bestCost === 0) return;
        var r = [sp[0] - bw / 2, sp[1], sp[0] + bw / 2, sp[1] + hgt];
        var cost = 0;
        taken.forEach(function (t, k) { if (k !== L.i) cost += hit(r, t); });
        // outside the map, or over the coordinate ticks along the bottom
        cost += Math.max(0, 6 - r[0]) * hgt * 4 + Math.max(0, r[2] - (W - 6)) * hgt * 4;
        cost += Math.max(0, 8 - r[1]) * bw * 4 + Math.max(0, r[3] - (H - 40)) * bw * 4;
        if (cost < bestCost) { bestCost = cost; best = r; }
      });
      taken.push(best);
      var cx = (best[0] + best[2]) / 2, ty = best[1] + fs * 0.8;
      var t = el('text', { x: cx, y: ty, 'text-anchor': 'middle', class: 'rm-name' }, L.g); t.textContent = L.name;
      var t2 = el('text', { x: cx, y: ty + nd, 'text-anchor': 'middle', class: 'rm-nights' }, L.g); t2.textContent = nights;
    });
  }

  function buildMap(w) {
    var id = w.dataset.world, geo = GEO[id], trip = w.querySelector('.trip');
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
    var seen = {}, placed = 0, labels = [];
    var marks = P.map(function (p, i) {
      var key = Math.round(p[0]) + ',' + Math.round(p[1]);
      var g = el('g', { class: 'rm-stop' + (seen[key] ? ' dup' : '') }, svg);
      el('circle', { cx: p[0], cy: p[1], r: 16, class: 'rm-halo' }, g);
      el('circle', { cx: p[0], cy: p[1], r: 6, class: 'rm-pin' }, g);
      if (!seen[key]) {
        var name = stops[i].querySelector('h4').textContent;
        var n = (stops[i].querySelector('.n') || {}).firstChild;
        if (V2) { labels.push({ g: g, p: p, i: i, name: name, n: n }); seen[key] = true; return g; }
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
    if (V2) placeLabels(w, svg, labels, P, W, H, small);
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
    var lastK = 0;
    nav.onScroll(w, function (st, vh) {
      var r = box.getBoundingClientRect();
      // starts drawing when the map enters, finishes when it reaches the upper third
      var k = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.75 + r.height * 0.2)));
      if (k !== lastK && isFinite(k)) return function () { lastK = k; draw(k); };
    });
  }
  document.querySelectorAll('.world').forEach(buildMap);

  /* =========================================================
     3. PRESENTATION TOUR: auto-plays every world like a trailer. Any input stops it
     ========================================================= */
  // v2.html has its own presentation mode with controls (js/show.js)
  if (V2) return;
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
    pill.hidden = false; btn.setAttribute('aria-pressed', 'true');
    requestAnimationFrame(bar);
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
  document.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('select, input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) { if (touring) stop(); return; }
    if (e.key === 'p' || e.key === 'P' || e.key === 'פ') { touring ? stop() : start(); return; }
    if (touring) stop();
  }, true);
  // the progress bar runs only while the tour plays
  var barFill = pill.querySelector('.tp-bar i');
  function bar() {
    if (!touring) return;
    var left = Math.max(0, stepEnd - performance.now());
    barFill.style.transform = 'scaleX(' + (1 - left / stepLen) + ')';
    requestAnimationFrame(bar);
  }
})();
