/* home page behaviour: living gate backdrop, in-place destination preview, mobile focus cards,
   departure-board ranking with a sticky photo stage, boarding-pass finale.
   Talks to js/site.js through window.__nav and the world:opened / world:closed events. */
(function () {
  'use strict';
  var nav = window.__nav;
  var gate = document.querySelector('.gate');
  var deck = document.getElementById('gate-deck');
  var panel = document.getElementById('gate-preview');
  if (!nav || !gate || !deck || !panel) return;

  var reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mobileMq = window.matchMedia('(max-width:760px)');
  var reduce = function () { return reduceMq.matches; };
  var ids = nav.ids;
  var slices = Array.prototype.slice.call(deck.querySelectorAll('.slice[data-preview]'));
  var sliceOf = function (id) { return deck.querySelector('.slice[data-preview="' + id + '"]'); };

  function heroes(id) {
    return Array.prototype.map.call(document.querySelectorAll('#w-' + id + ' .w-hero-media img'), function (i) { return i.getAttribute('src'); });
  }
  function txt(root, sel) { var n = root && root.querySelector(sel); return n ? n.textContent.trim() : ''; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------------------------------------------------------
     1. Living backdrop: two stacked layers, crossfade + slow Ken Burns
     --------------------------------------------------------- */
  var bg = gate.querySelector('.gate-bg');
  var all = [];
  ids.forEach(function (id) { heroes(id).forEach(function (s, i) { all[i * ids.length + ids.indexOf(id)] = s; }); });
  all = all.filter(Boolean);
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
      next.classList.remove('on'); void next.offsetWidth; // restart Ken Burns
      next.classList.add('on');
      layers[front].classList.remove('on');
      front = 1 - front;
    };
    if (next.getAttribute('src') === src && next.complete) { swap(); return; }
    next.onload = swap;
    next.src = src;
  }
  function tick() { bgIdx = (bgIdx + 1) % pool.length; showBg(pool[bgIdx]); }
  function startBg() {
    clearInterval(bgTimer);
    if (!reduce()) bgTimer = setInterval(tick, 6500);
  }
  function setPool(key) {
    if (key === poolKey) return;
    poolKey = key;
    pool = key === 'all' ? all : heroes(key);
    bgIdx = 0;
    showBg(pool[0]);
    startBg();
  }
  showBg(all[0]);
  startBg();
  document.addEventListener('visibilitychange', function () { if (document.hidden) clearInterval(bgTimer); else startBg(); });

  var hoverT = null;
  function hoverTo(key) { clearTimeout(hoverT); hoverT = setTimeout(function () { setPool(openId || key); }, 140); }
  slices.forEach(function (s) {
    s.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hoverTo(s.dataset.preview); });
    s.addEventListener('focus', function () { hoverTo(s.dataset.preview); });
  });
  deck.addEventListener('pointerleave', function () { hoverTo('all'); });
  deck.addEventListener('focusout', function (e) { if (!deck.contains(e.relatedTarget)) hoverTo('all'); });

  /* ---------------------------------------------------------
     2. Preview stage
     --------------------------------------------------------- */
  var openId = null, pvTimer = null, lastFocus = null;

  function data(id) {
    var w = document.getElementById('w-' + id), s = sliceOf(id);
    var quick = w.querySelectorAll('.w-quick > div');
    var cards = Array.prototype.slice.call(w.querySelectorAll('.xcard')).slice(0, 3).map(function (c) {
      var im = c.querySelector('img');
      return { src: im ? im.getAttribute('src') : '', title: txt(c, 'h4'), where: txt(c, '.where') };
    });
    var money = w.querySelector('.facts-card dd.money');
    return {
      name: txt(s, '.s-name'), native: txt(s, '.s-native'), code: txt(s, '.s-code'), rank: txt(s, '.s-rank'),
      tag: txt(w, '.w-tag'), when: quick[0] ? txt(quick[0], 'b') : '', score: quick[1] ? txt(quick[1], 'b') : '',
      usd: money ? money.getAttribute('data-usd') : '', moneyText: money ? money.textContent : '',
      imgs: heroes(id), cards: cards
    };
  }

  function render(id) {
    var d = data(id);
    var i = ids.indexOf(id);
    var prev = ids[(i - 1 + ids.length) % ids.length], next = ids[(i + 1) % ids.length];
    panel.style.setProperty('--acc', 'var(--c-' + id + ')');
    panel.dataset.id = id;
    panel.innerHTML =
      '<div class="pv-media" aria-hidden="true">' + d.imgs.map(function (src, k) {
        return '<img src="' + esc(src) + '" alt=""' + (k ? ' loading="lazy"' : '') + ' decoding="async" class="' + (k ? '' : 'on') + '">';
      }).join('') + '</div>' +
      '<div class="pv-shade" aria-hidden="true"></div>' +
      '<div class="pv-top">' +
        '<p class="pv-kicker" dir="ltr"><span>' + esc(d.code) + '</span><span>GATE ' + esc(d.rank) + '</span><span>SEP 2027</span></p>' +
        '<div class="pv-tools">' +
          '<button type="button" class="pv-btn" data-pv-step="' + prev + '" aria-label="היעד הקודם: ' + esc(nav.names[prev]) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>' +
          '<button type="button" class="pv-btn" data-pv-step="' + next + '" aria-label="היעד הבא: ' + esc(nav.names[next]) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></button>' +
          '<button type="button" class="pv-btn pv-close" aria-label="סגירת התצוגה המקדימה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
        '</div>' +
      '</div>' +
      '<div class="pv-copy">' +
        '<span class="pv-native" aria-hidden="true">' + esc(d.native) + '</span>' +
        '<h2 class="pv-name" id="pv-title" tabindex="-1">' + esc(d.name) + '</h2>' +
        '<p class="pv-tag">' + esc(d.tag) + '</p>' +
        '<dl class="pv-stats">' +
          '<div><dt>חלון מומלץ</dt><dd>' + esc(d.when) + '</dd></div>' +
          '<div><dt>עלות לזוג</dt><dd class="money" data-usd="' + esc(d.usd) + '">' + esc(d.moneyText) + '</dd></div>' +
          '<div><dt>ציון התאמה</dt><dd dir="ltr"><span class="pv-score">' + esc(d.score) + '</span><span class="pv-of">/100</span></dd></div>' +
        '</dl>' +
        '<a class="pv-cta" href="#' + id + '">כניסה לעולם <span aria-hidden="true">←</span></a>' +
      '</div>' +
      '<ul class="pv-places" aria-label="שלושה מקומות ב' + esc(d.name) + '">' + d.cards.map(function (c) {
        return '<li><img src="' + esc(c.src) + '" alt="" loading="lazy" decoding="async"><span><small>' + esc(c.where) + '</small>' + esc(c.title) + '</span></li>';
      }).join('') + '</ul>';
    panel.setAttribute('aria-labelledby', 'pv-title');
    cyclePreview();
  }

  function cyclePreview() {
    clearInterval(pvTimer);
    if (reduce()) return;
    var k = 0;
    pvTimer = setInterval(function () {
      var ims = panel.querySelectorAll('.pv-media img');
      if (!ims.length) return;
      ims[k].classList.remove('on');
      k = (k + 1) % ims.length;
      void ims[k].offsetWidth;
      ims[k].classList.add('on');
    }, 5200);
  }

  function setExpanded(id) {
    slices.forEach(function (s) {
      var on = s.dataset.preview === id;
      s.setAttribute('aria-expanded', on ? 'true' : 'false');
      s.classList.toggle('is-active', on);
      s.style.viewTransitionName = '';
    });
  }

  function transition(fn, morphFrom) {
    if (reduce() || !document.startViewTransition) { fn(); return; }
    if (morphFrom) morphFrom.style.viewTransitionName = 'pv-stage';
    var t = document.startViewTransition(function () {
      if (morphFrom) morphFrom.style.viewTransitionName = '';
      fn();
      panel.style.viewTransitionName = 'pv-stage';
    });
    t.finished.then(function () { panel.style.viewTransitionName = ''; }, function () { panel.style.viewTransitionName = ''; });
  }

  function sheetMode(on) {
    if (on) { panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); }
    else { panel.removeAttribute('role'); panel.removeAttribute('aria-modal'); }
    document.documentElement.classList.toggle('pv-lock', on);
    // the gate is its own stacking context; the full-screen sheet must sit above the top bar
    if (on && panel.parentNode !== document.body) { document.body.appendChild(panel); panel.scrollTop = 0; }
    else if (!on && panel.parentNode !== gate) gate.insertBefore(panel, deck.nextSibling);
  }

  function openPreview(id, opts) {
    opts = opts || {};
    if (!id || ids.indexOf(id) < 0) return;
    var switching = !!openId;
    if (!switching) lastFocus = sliceOf(id);
    var apply = function () {
      render(id);
      openId = id;
      panel.hidden = false;
      gate.classList.add('previewing');
      setExpanded(id);
      sheetMode(mobileMq.matches);
    };
    if (opts.instant) apply();
    else if (switching) {
      transition(function () { panel.classList.add('swap'); apply(); });
      setTimeout(function () { panel.classList.remove('swap'); }, 40);
    } else transition(apply, mobileMq.matches ? null : sliceOf(id));
    setPool(id);
    if (!mobileMq.matches && !opts.noScroll) {
      var top = gate.getBoundingClientRect().top + window.scrollY;
      if (Math.abs(window.scrollY - top) > 4) window.scrollTo({ top: top, behavior: reduce() ? 'auto' : 'smooth' });
    }
    if (opts.focus !== false) requestAnimationFrame(function () { var h = panel.querySelector('.pv-name'); if (h) h.focus({ preventScroll: true }); });
  }

  function closePreview(restoreFocus) {
    if (!openId) return;
    var id = openId;
    transition(function () {
      openId = null;
      panel.hidden = true;
      gate.classList.remove('previewing');
      setExpanded(null);
      sheetMode(false);
    });
    clearInterval(pvTimer);
    setPool('all');
    if (restoreFocus !== false) { var s = sliceOf(id); if (s) s.focus({ preventScroll: true }); }
  }

  function stepPreview(n) {
    var i = ids.indexOf(openId);
    openPreview(ids[(i + n + ids.length) % ids.length]);
  }

  /* deck: buttons open the preview; a stray anchor (older markup) never navigates straight away */
  deck.addEventListener('click', function (e) {
    var s = e.target.closest('.slice[data-preview], .slice[href]');
    if (!s) return;
    e.preventDefault(); e.stopPropagation();
    var id = s.dataset.preview || s.getAttribute('href').slice(1);
    if (openId === id) closePreview(); else openPreview(id);
  }, true);

  panel.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('pv-close')) closePreview();
    else if (b.dataset.pvStep) openPreview(b.dataset.pvStep);
  });

  /* keyboard: arrows move through the deck (RTL: left = next), Esc collapses */
  document.addEventListener('keydown', function (e) {
    if (nav.current()) return;
    var inDeck = deck.contains(document.activeElement), inPanel = panel.contains(document.activeElement);
    if (e.key === 'Escape' && openId) { e.preventDefault(); closePreview(); return; }
    if (!inDeck && !inPanel) return;
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    var n = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!n) {
      if (inDeck && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); slices[e.key === 'Home' ? 0 : slices.length - 1].focus(); }
      return;
    }
    if (inPanel && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) return; // let the sheet scroll
    e.preventDefault();
    if (inPanel && openId) { stepPreview(n); return; }
    var i = slices.indexOf(document.activeElement.closest('.slice'));
    var t = slices[(i + n + slices.length) % slices.length];
    t.focus();
    if (openId) openPreview(t.dataset.preview, { focus: false });
  });

  /* trap focus inside the full-screen sheet on phones */
  panel.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !mobileMq.matches || !openId) return;
    var f = panel.querySelectorAll('button, a[href], [tabindex="-1"]');
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  mobileMq.addEventListener('change', function () { if (openId) sheetMode(mobileMq.matches); });

  document.addEventListener('world:opened', function () {
    clearInterval(bgTimer); clearInterval(pvTimer);
    if (openId) { openId = null; panel.hidden = true; gate.classList.remove('previewing'); setExpanded(null); sheetMode(false); }
  });
  document.addEventListener('world:closed', function (e) {
    startBg();
    var id = e.detail && e.detail.id;
    if (id && !location.hash.slice(1)) openPreview(id, { instant: true, noScroll: true });
  });

  /* ---------------------------------------------------------
     3. Phones: the card nearest the viewport centre opens up
     --------------------------------------------------------- */
  var nearRaf = 0;
  function pickNear() {
    nearRaf = 0;
    var mid = window.innerHeight / 2, best = null, bd = Infinity;
    if (mobileMq.matches && !openId) slices.forEach(function (s) {
      var r = s.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid);
      if (r.bottom > 0 && r.top < window.innerHeight && d < bd) { bd = d; best = s; }
    });
    if (best && bd > window.innerHeight * .45) best = null;
    slices.forEach(function (s) { s.classList.toggle('near', s === best); });
  }
  window.addEventListener('scroll', function () { if (!nearRaf) nearRaf = requestAnimationFrame(pickNear); }, { passive: true });
  mobileMq.addEventListener('change', pickNear);
  pickNear();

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
      var src = heroes(id)[1] || heroes(id)[0];
      var name = (row.querySelector('.pname') || {}).textContent || '';
      var fig = document.createElement('figure');
      fig.className = 'bs-frame' + (k ? '' : ' on');
      fig.dataset.id = id;
      fig.style.setProperty('--acc', 'var(--c-' + id + ')');
      fig.innerHTML = '<img src="' + esc(src) + '" alt="" loading="' + (k ? 'lazy' : 'eager') + '" decoding="async">' +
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
      Array.prototype.forEach.call(stage.querySelectorAll('.bs-frame'), function (f) { f.classList.toggle('on', f.dataset.id === id); });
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
    if (a) a.appendChild(go);
    var fk = 0, fTimer = null;
    var fIo = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
      clearInterval(fTimer);
      if (!en[0].isIntersecting || reduce()) return;
      fTimer = setInterval(function () {
        var ims = fbg.querySelectorAll('img');
        ims[fk].classList.remove('on');
        fk = (fk + 1) % ims.length;
        void ims[fk].offsetWidth;
        ims[fk].classList.add('on');
      }, 6000);
    }) : null;
    if (fIo) fIo.observe(stageWrap);
  }
})();
