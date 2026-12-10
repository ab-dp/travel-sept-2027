/* home page behaviour: living gate backdrop, deck keyboard, mobile focus cards,
   departure-board ranking with a sticky photo stage, boarding-pass finale.
   Talks to js/site.js through window.__nav and the world:opened / world:closed events. */
(function () {
  'use strict';
  var nav = window.__nav;
  var gate = document.querySelector('.gate');
  var deck = document.getElementById('gate-deck');
  if (!nav || !gate || !deck) return;

  var reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mobileMq = window.matchMedia('(max-width:760px)');
  var reduce = function () { return reduceMq.matches; };
  var ids = nav.ids;
  var slices = Array.prototype.slice.call(deck.querySelectorAll('.slice[data-go]'));

  // light WebP variants of a world's opening photos, sized for `want` px (default: the screen)
  function heroes(id, want) {
    return Array.prototype.map.call(document.querySelectorAll('#w-' + id + ' .w-hero-media img'), function (i) { return nav.img(i, want); });
  }
  function txt(root, sel) { var n = root && root.querySelector(sel); return n ? n.textContent.trim() : ''; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------------------------------------------------------
     1. Living backdrop: two stacked layers, crossfade + slow Ken Burns
     --------------------------------------------------------- */
  var bg = gate.querySelector('.gate-bg');
  // a world's backdrop photos; the first one is its card photo, which the deck has already downloaded
  function bgHeroes(id) {
    var hs = heroes(id), card = deck.querySelector('.slice[data-go="' + id + '"] img');
    if (card && card.complete && card.currentSrc) hs[0] = card.currentSrc;
    return hs;
  }
  var all = [];
  function buildAll() {
    all = [];
    ids.forEach(function (id) { bgHeroes(id).forEach(function (s, i) { all[i * ids.length + ids.indexOf(id)] = s; }); });
    all = all.filter(Boolean);
    if (poolKey === 'all') pool = all;
  }
  var layers = [0, 1].map(function () {
    var im = document.createElement('img');
    im.alt = ''; im.decoding = 'async';
    bg.appendChild(im);
    return im;
  });
  var pool = all, poolKey = 'all', bgIdx = 0, front = 0, bgTimer = null;

  function showBg(src) {
    var next = layers[1 - front];
    var swap = function () {
      next.classList.remove('on', 'was'); void next.offsetWidth; // restart Ken Burns
      next.classList.add('on');
      layers[front].classList.remove('on'); layers[front].classList.add('was'); // freeze its zoom while it fades
      front = 1 - front;
    };
    if (next.getAttribute('src') === src && next.complete) { swap(); return; }
    next.onload = swap;
    next.src = src;
  }
  function tick() { bgIdx = (bgIdx + 1) % pool.length; showBg(pool[bgIdx]); }
  // the slideshow runs only while the gate is on screen, the tab is visible and no world is open
  var loaded = false;
  function startBg() {
    clearInterval(bgTimer); bgTimer = null;
    if (loaded && !reduce() && nav.gateLive()) bgTimer = setInterval(tick, 4900);
  }
  function setPool(key) {
    if (key === poolKey) return;
    poolKey = key;
    pool = key === 'all' ? all : bgHeroes(key);
    bgIdx = 0;
    showBg(pool[0]);
    startBg();
  }
  // the slideshow starts once the page has loaded, so it never competes with the first paint
  function begin() {
    if (loaded) return;
    loaded = true;
    buildAll();
    showBg(all[0]);
    startBg();
  }
  if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin);
  document.addEventListener('gate:visibility', startBg);

  var hoverT = null;
  function hoverTo(key) { clearTimeout(hoverT); hoverT = setTimeout(function () { setPool(key); }, 140); }
  slices.forEach(function (s) {
    s.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hoverTo(s.dataset.go); });
    s.addEventListener('focus', function () { hoverTo(s.dataset.go); });
  });
  deck.addEventListener('pointerleave', function () { hoverTo('all'); });
  deck.addEventListener('focusout', function (e) { if (!deck.contains(e.relatedTarget)) hoverTo('all'); });

  /* ---------------------------------------------------------
     2. Deck: hover/focus expands a slice and swaps the backdrop; a click enters the world
     --------------------------------------------------------- */
  document.addEventListener('keydown', function (e) {
    if (nav.current() || !deck.contains(document.activeElement)) return;
    var n = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); slices[e.key === 'Home' ? 0 : slices.length - 1].focus(); return; }
    if (!n) return;
    e.preventDefault();
    var i = slices.indexOf(document.activeElement.closest('.slice'));
    slices[(i + n + slices.length) % slices.length].focus();
  });
  document.addEventListener('world:opened', function () { clearInterval(bgTimer); });
  document.addEventListener('world:closed', function () { setPool('all'); startBg(); });

  /* ---------------------------------------------------------
     3. Phones: the card nearest the viewport centre opens up
     --------------------------------------------------------- */
  var nearRaf = 0;
  function pickNear() {
    nearRaf = 0;
    var mid = window.innerHeight / 2, best = null, bd = Infinity;
    if (mobileMq.matches) slices.forEach(function (s) {
      var r = s.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid);
      if (r.bottom > 0 && r.top < window.innerHeight && d < bd) { bd = d; best = s; }
    });
    if (best && bd > window.innerHeight * .45) best = null;
    slices.forEach(function (s) { s.classList.toggle('near', s === best); });
  }
  window.addEventListener('scroll', function () { if (!nearRaf) nearRaf = requestAnimationFrame(pickNear); }, { passive: true });
  mobileMq.addEventListener('change', pickNear);
  // no pick on load: a card growing before the visitor scrolls is a layout shift

  /* ---------------------------------------------------------
     4. Ranking: departure board + sticky photo stage
     --------------------------------------------------------- */
  var rankSec = document.getElementById('rank');
  var passes = rankSec ? rankSec.querySelector('.passes') : null;
  if (passes) {
    var rows = Array.prototype.slice.call(passes.querySelectorAll('.pass'));
    var board = document.createElement('div');
    board.className = 'board';
    var stage = document.createElement('div');
    stage.className = 'board-stage';
    stage.setAttribute('aria-hidden', 'true');
    var head = document.createElement('div');
    head.className = 'board-head';
    head.setAttribute('aria-hidden', 'true');
    head.innerHTML = '<span>#</span><span>יעד ומסלול</span><span>חלון · לזוג</span><span>ציון</span>';
    rows.forEach(function (row, k) {
      var id = row.getAttribute('href').slice(1);
      row.dataset.id = id;
      var hs = heroes(id, Math.round(Math.min(window.innerWidth, 760) * Math.min(window.devicePixelRatio || 1, 2) * (window.innerWidth > 900 ? .45 : 1))), src = hs[1] || hs[0];
      var name = (row.querySelector('.pname') || {}).textContent || '';
      var fig = document.createElement('figure');
      fig.className = 'bs-frame' + (k ? '' : ' on');
      fig.dataset.id = id;
      fig.style.setProperty('--acc', 'var(--c-' + id + ')');
      // only the first frame loads with the page; the others load when their row becomes active (and one ahead)
      fig.innerHTML = '<img ' + (k ? 'data-src' : 'src') + '="' + esc(src) + '" alt="" loading="lazy" decoding="async">' +
        '<figcaption><b dir="ltr">0' + (k + 1) + '</b><span>' + esc(name.split(':')[0]) + '</span></figcaption>';
      stage.appendChild(fig);
    });
    var flap = document.createElement('div');
    flap.className = 'bs-flap';
    flap.innerHTML = '<span dir="ltr">NOW BOARDING</span>';
    stage.appendChild(flap);
    passes.parentNode.insertBefore(board, passes);
    var list = document.createElement('div');
    list.className = 'board-list';
    list.appendChild(head);
    list.appendChild(passes);
    board.appendChild(list);
    board.appendChild(stage);

    var setActive = function (id) {
      rows.forEach(function (r) { r.classList.toggle('is-now', r.dataset.id === id); });
      var frames = stage.querySelectorAll('.bs-frame'), on = -1;
      Array.prototype.forEach.call(frames, function (f, i) { var hit = f.dataset.id === id; f.classList.toggle('on', hit); if (hit) on = i; });
      [on, on + 1].forEach(function (i) {
        var im = frames[i] && frames[i].querySelector('img[data-src]');
        if (im) { im.src = im.getAttribute('data-src'); im.removeAttribute('data-src'); }
      });
    };
    setActive(rows[0].dataset.id);
    if ('IntersectionObserver' in window) {
      var rowIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.dataset.id); });
      }, { rootMargin: '-45% 0px -50% 0px' });
      rows.forEach(function (r) { rowIo.observe(r); });
    }
    rows.forEach(function (r) {
      r.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') setActive(r.dataset.id); });
      r.addEventListener('focus', function () { setActive(r.dataset.id); });
    });
  }

  /* ---------------------------------------------------------
     5. Final recommendation: boarding pass over a live photo
     --------------------------------------------------------- */
  var fin = document.getElementById('final');
  var finale = fin && fin.querySelector('.finale');
  if (finale) {
    var winner = (rankSec && rankSec.querySelector('.pass')) ? rankSec.querySelector('.pass').getAttribute('href').slice(1) : ids[0];
    var fbg = document.createElement('div');
    fbg.className = 'final-bg';
    fbg.setAttribute('aria-hidden', 'true');
    fbg.innerHTML = heroes(winner).map(function (src, k) {
      return '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async"' + (k ? '' : ' class="on"') + '>';
    }).join('');
    var stageWrap = document.createElement('div');
    stageWrap.className = 'final-stage';
    fin.insertBefore(stageWrap, fin.firstChild);
    stageWrap.appendChild(fbg);
    var h2 = fin.querySelector('h2');
    var inner = document.createElement('div');
    inner.className = 'final-inner wrap';
    if (h2) inner.appendChild(h2);
    inner.appendChild(finale);
    stageWrap.appendChild(inner);
    var go = document.createElement('a');
    go.className = 'pv-cta final-cta';
    go.href = '#' + winner;
    go.innerHTML = 'כניסה לעולם של ' + esc(nav.names[winner]) + ' <span aria-hidden="true">←</span>';
    var a = finale.querySelector('.win.a');
    if (a) { a.appendChild(go); a.dataset.route = (nav.dest[winner] ? nav.dest[winner].route : ['TLV']).join(' ✈ '); }
    var fk = 0, fTimer = null;
    var fIo = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
      clearInterval(fTimer);
      if (!en[0].isIntersecting || reduce()) return;
      fTimer = setInterval(function () {
        var ims = fbg.querySelectorAll('img');
        ims[fk].classList.remove('on'); ims[fk].classList.add('was');
        fk = (fk + 1) % ims.length;
        ims[fk].classList.remove('was'); void ims[fk].offsetWidth;
        ims[fk].classList.add('on');
      }, 4800);
    }) : null;
    if (fIo) fIo.observe(stageWrap);
  }
})();
