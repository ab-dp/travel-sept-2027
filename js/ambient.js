/* world ambient backdrop, editorial blocks, day/night windows. Listens to world:opened / world:closed */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var V2 = document.documentElement.classList.contains('v2');
  var nav = window.__nav;
  var worlds = Array.prototype.slice.call(document.querySelectorAll('.world'));
  if (!worlds.length || !nav) return;
  // airport codes come from data/destinations.json, the same source as the rest of the page
  var CODES = {};
  Object.keys(nav.dest).forEach(function (id) { CODES[id] = nav.dest[id].code; });
  var current = null;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var abs = function (u) { return new URL(u, location.href).href; };
  function mk(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------- editorial blocks: light DOM enhancement, no content removed ---------- */
  function editorial(w) {
    var id = w.dataset.world;
    // "why it's on the list": the first sentence becomes an oversized lede
    var prose = w.querySelector('.dgrid > div:first-child .prose');
    if (prose) {
      prose.classList.add('mag');
      var p = prose.querySelector('p');
      if (p) {
        var h = p.innerHTML, m = h.match(/^([^<]{20,220}?[.!?:])\s+(\S[\s\S]*)$/);
        if (m) {
          var lede = mk('p', 'lede', m[1]);
          p.innerHTML = m[2];
          prose.insertBefore(lede, p);
        } else p.classList.add('lede');
      }
    }
    // v2: no airport costumes (boarding strip, receipt, gauges, ticket stub, advisory). The world's own kit styles the plain parts
    if (V2) return;
    // facts card: boarding data strip
    var fc = w.querySelector('.facts-card');
    if (fc) {
      fc.classList.add('bdata');
      var dg = fc.closest('.dgrid'); if (dg) dg.classList.add('dgrid-ed');
      var head = fc.querySelector('h4');
      if (head) head.insertAdjacentHTML('afterbegin', '<span class="bd-code" aria-hidden="true">TLV → ' + (CODES[id] || '') + '</span>');
    }
    // prices -> receipt, vibe -> gauges
    w.querySelectorAll('.two .card').forEach(function (c) {
      if (c.querySelector('.prices')) {
        c.classList.add('rcpt');
        c.insertAdjacentHTML('beforeend', '<div class="rc-foot" aria-hidden="true"><span>' + (CODES[id] || '') + ' · 09/2027</span><span class="rc-stamp">מחירון</span></div>');
      }
      var v = c.querySelector('.vibe');
      if (v) {
        c.classList.add('gauges');
        v.querySelectorAll(':scope > div').forEach(function (row, i) {
          var bar = row.querySelector('.m'), fill = bar && bar.querySelector('i');
          var val = fill ? parseFloat(fill.style.width) || 0 : 0;
          if (!bar) return;
          row.style.setProperty('--d', (i * 0.09).toFixed(2) + 's');
          bar.innerHTML = '<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false"><circle class="g-track" cx="22" cy="22" r="19" pathLength="100"/><circle class="g-val" cx="22" cy="22" r="19" pathLength="100" style="--v:' + val + '"/></svg>';
        });
      }
    });
    // cost -> ticket stub
    var cost = w.querySelector('.cost');
    if (cost) {
      cost.classList.add('stub');
      cost.style.setProperty('--rows', cost.querySelectorAll('tr:not(.tot)').length);
      var tot = cost.querySelector('tr.tot td:last-child');
      if (tot) tot.insertAdjacentHTML('beforeend', '<span class="st-stamp" aria-hidden="true">' + (CODES[id] || '') + '</span>');
    }
    // challenge -> airport advisory
    w.querySelectorAll('.w-body .callout').forEach(function (c) {
      c.classList.add('adv');
      c.insertAdjacentHTML('afterbegin', '<div class="adv-bar" aria-hidden="true"><span dir="ltr">' + (c.classList.contains('ok') ? 'NOTICE' : 'ADVISORY') + '</span><span dir="ltr">' + (CODES[id] || '') + ' · GATE INFO</span></div>');
    });
  }

  /* ---------- ambient backdrop ---------- */
  function setup(w) {
    var body = w.querySelector('.w-body');
    if (!body) return null;
    var heroes = Array.prototype.map.call(w.querySelectorAll('.w-hero-media img'), function (i) { return abs(nav.img(i)); });
    var amb = mk('div', 'amb');
    amb.setAttribute('aria-hidden', 'true');
    amb.innerHTML = '<img alt="" decoding="async"><img alt="" decoding="async"><i class="amb-scrim"></i>';
    body.insertBefore(amb, body.firstChild);
    var st = { w: w, amb: amb, slots: amb.querySelectorAll('img'), on: -1, cur: null, want: null, heroes: heroes, hk: 0, live: new Map(), timer: 0, ticking: false };

    // active place: xcards and itinerary stops in the middle band of the viewport
    var cards = Array.prototype.slice.call(w.querySelectorAll('.xcard'));
    var photoOf = new Map();
    cards.forEach(function (c) { var im = c.querySelector('.x-img img'); if (im) photoOf.set(c, abs(nav.img(im))); });
    w.querySelectorAll('.stops li').forEach(function (li, i) {
      var name = ((li.querySelector('h4') || {}).textContent || '').trim(), hit = null;
      if (name) cards.some(function (c) {
        var wh = ((c.querySelector('.where') || {}).textContent || '').trim();
        if (wh && (wh.indexOf(name) > -1 || name.indexOf(wh) > -1)) { hit = c; return true; }
        return false;
      });
      photoOf.set(li, hit ? photoOf.get(hit) : heroes[(i + 1) % heroes.length]);
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) st.live.set(e.target, performance.now()); else { st.live.delete(e.target); e.target.classList.remove('is-active'); }
      });
      var best = null, t = -1;
      st.live.forEach(function (time, el) { if (time > t) { t = time; best = el; } });
      st.live.forEach(function (time, el) { el.classList.toggle('is-active', el === best); });
      if (current !== w.dataset.world) return; // a closed world never loads its backdrop
      if (best) show(st, photoOf.get(best)); else show(st, heroes[st.hk]);
    }, { root: w, rootMargin: '-42% 0px -42% 0px', threshold: 0 });
    photoOf.forEach(function (u, el) { io.observe(el); });

    // day -> night window
    st.dn = Array.prototype.map.call(w.querySelectorAll('.w-dn'), function (el) {
      return { el: el, night: el.querySelector('.dn-night'), inner: el.querySelector('.dn-in'), img: el.querySelector('.dn-in img'), loaded: false };
    });
    st.hero = w.querySelector('.w-hero');
    nav.onScroll(w, function () { if (current === w.dataset.world) return measure(st); });
    // no photo is set here: the backdrop loads only when its world opens (start), not with the home page
    return st;
  }

  function show(st, url) {
    if (!url || url === st.want) return;
    st.want = url;
    clearTimeout(st.later);
    if (url === st.cur) return;
    // never swap faster than the crossfade: a slot that is still fading out must not change its picture
    var since = performance.now() - (st.last || 0);
    if (since < 1700) { st.later = setTimeout(function () { var u = st.want; st.want = null; show(st, u); }, 1700 - since); return; }
    var nx = st.on === 0 ? 1 : 0, im = st.slots[nx];
    var swap = function () {
      if (st.want !== url) return;
      im.classList.remove('was'); void im.offsetWidth;
      st.slots.forEach(function (s, i) { if (i === nx) s.classList.add('on'); else if (s.classList.contains('on')) { s.classList.remove('on'); s.classList.add('was'); } });
      st.on = nx; st.cur = url; st.last = performance.now();
    };
    if (im.src === url) { swap(); return; }
    im.src = url;
    (im.decode ? im.decode() : Promise.resolve()).then(swap, swap);
  }

  // measures inside the world's single scroll frame (js/site.js) and returns the writes, which run after every effect has measured
  function measure(st) {
    var w = st.w, top = w.scrollTop, vh = w.clientHeight, max = w.scrollHeight - vh;
    var hh = st.hero ? st.hero.offsetHeight : vh;
    var wr = w.getBoundingClientRect();
    var rs = st.dn.map(function (o) { return o.el.getBoundingClientRect(); });
    return function () {
      // backdrop fades in as the hero leaves
      st.amb.style.opacity = clamp((top - hh * 0.45) / (hh * 0.45), 0, 1).toFixed(3);
      // dock progress on the active dot
      var d = document.querySelector('.d-dot.on .d-prog');
      if (d) d.style.transform = 'scaleX(' + (max > 0 ? top / max : 0).toFixed(4) + ')';
      // day -> night wipe, scrubbed through the middle of the window's pass
      st.dn.forEach(function (o, i) {
        var r = rs[i], y = r.top - wr.top;
        if (!o.loaded && y < vh * 2.2) {
          if (o.img.dataset.srcset) { o.img.sizes = '100vw'; o.img.srcset = o.img.dataset.srcset; }
          o.img.src = o.img.getAttribute('data-src'); o.loaded = true;
        }
        if (y > vh || y + r.height < 0) return;
        var p = clamp(((vh - y) / (vh + r.height) - 0.22) / 0.5, 0, 1);
        var off = ((1 - p) * 100).toFixed(2);
        o.night.style.transform = 'translate3d(-' + off + '%,0,0)';
        o.inner.style.transform = 'translate3d(' + off + '%,0,0)';
        o.el.style.setProperty('--dn', p.toFixed(3));
      });
    };
  }
  function tick(st) { measure(st)(); }

  var states = new Map();
  worlds.forEach(function (w) { editorial(w); var s = setup(w); if (s) states.set(w.dataset.world, s); });

  // dock: a progress bar inside every dot, only the active one moves
  document.querySelectorAll('.d-dot').forEach(function (d) {
    if (!d.querySelector('.d-prog')) d.insertAdjacentHTML('beforeend', '<i class="d-prog" aria-hidden="true"></i>');
  });

  function start(id) {
    var st = states.get(id);
    if (!st) return;
    current = id;
    st.w.classList.remove('amb-paused');
    if (!st.cur && !st.want) show(st, st.heroes[st.hk]);
    tick(st);
    clearInterval(st.timer);
    if (reduce || st.heroes.length < 2) return;
    st.timer = setInterval(function () {
      if (document.hidden || current !== id || st.live.size) return;
      st.hk = (st.hk + 1) % st.heroes.length;
      show(st, st.heroes[st.hk]);
    }, 6000);
  }
  function stop(id) {
    var st = states.get(id);
    if (!st) return;
    clearInterval(st.timer); st.timer = 0;
    st.w.classList.add('amb-paused');
    if (current === id) current = null;
  }
  worlds.forEach(function (w) { w.classList.add('amb-paused'); });
  document.addEventListener('world:opened', function (e) {
    var id = e.detail && e.detail.id;
    states.forEach(function (s, k) { if (k !== id) stop(k); });
    // reset the bar of the dot we left
    document.querySelectorAll('.d-dot:not(.on) .d-prog').forEach(function (b) { b.style.transform = 'scaleX(0)'; });
    start(id);
  });
  document.addEventListener('world:closed', function (e) {
    stop(e.detail && e.detail.id);
    document.querySelectorAll('.d-prog').forEach(function (b) { b.style.transform = 'scaleX(0)'; });
  });
  document.addEventListener('visibilitychange', function () {
    var st = current && states.get(current);
    if (st) st.w.classList.toggle('amb-paused', document.hidden);
  });
  // a world already open on load (deep link)
  var open = worlds.filter(function (w) { return !w.hidden; })[0];
  if (open) start(open.dataset.world);
})();
