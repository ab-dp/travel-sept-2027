/* home page behaviour: ranking board with a sticky photo stage, boarding-pass finale.
   The opening trailer lives in js/opening.js. Talks to js/site.js through window.__nav. */
(function () {
  'use strict';
  var nav = window.__nav;
  if (!nav) return;

  var reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = function () { return reduceMq.matches; };
  var ids = nav.ids;

  // hero <img> elements of a world; URLs are resolved at use time so the right format and width are picked
  function heroes(id) {
    return Array.prototype.slice.call(document.querySelectorAll('#w-' + id + ' .w-hero-media img'));
  }
  function srcOf(img, width) { return window.__srcFor(img, width); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------------------------------------------------------
     1. Ranking: board + sticky photo stage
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
      var name = (row.querySelector('.pname') || {}).textContent || '';
      var fig = document.createElement('figure');
      fig.className = 'bs-frame' + (k ? '' : ' on');
      fig.dataset.id = id;
      fig.style.setProperty('--acc', 'var(--c-' + id + ')');
      // the photo is picked when the frame is first needed, at the stage's real width (see loadFrame)
      fig.__img = heroes(id)[1] || heroes(id)[0];
      fig.innerHTML = '<img alt="" decoding="async">' +
        '<figcaption><b dir="ltr">0' + (k + 1) + '</b><span>' + esc(name.split(':')[0]) + '</span></figcaption>';
      stage.appendChild(fig);
    });
    passes.parentNode.insertBefore(board, passes);
    var list = document.createElement('div');
    list.className = 'board-list';
    list.appendChild(head);
    list.appendChild(passes);
    board.appendChild(list);
    board.appendChild(stage);

    var frames = Array.prototype.slice.call(stage.querySelectorAll('.bs-frame'));
    var stageNear = false;
    function loadFrame(f) {
      var im = f && f.querySelector('img');
      if (!im || im.getAttribute('src')) return;
      im.src = srcOf(f.__img, stage.clientWidth || window.innerWidth);
    }
    var setActive = function (id) {
      rows.forEach(function (r) { r.classList.toggle('is-now', r.dataset.id === id); });
      frames.forEach(function (f, i) {
        var on = f.dataset.id === id;
        f.classList.toggle('on', on);
        // the active photo and the next one, only once the board is close to the screen
        if (stageNear && (on || (frames[i - 1] && frames[i - 1].dataset.id === id))) loadFrame(f);
      });
    };
    setActive(rows[0].dataset.id);
    if ('IntersectionObserver' in window) {
      var nearIo = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        stageNear = true; nearIo.disconnect();
        var cur = rows.filter(function (r) { return r.classList.contains('is-now'); })[0];
        setActive(cur ? cur.dataset.id : rows[0].dataset.id);
      }, { rootMargin: '300px 0px' });
      nearIo.observe(board);
    } else { stageNear = true; setActive(rows[0].dataset.id); }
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
     2. Final recommendation: boarding pass over a live photo
     --------------------------------------------------------- */
  var fin = document.getElementById('final');
  var finale = fin && fin.querySelector('.finale');
  if (finale) {
    var winner = (rankSec && rankSec.querySelector('.pass')) ? rankSec.querySelector('.pass').getAttribute('href').slice(1) : ids[0];
    var fbg = document.createElement('div');
    fbg.className = 'final-bg';
    fbg.setAttribute('aria-hidden', 'true');
    fbg.innerHTML = heroes(winner).map(function (im, k) {
      return '<img src="' + esc(srcOf(im, window.innerWidth)) + '" alt="" loading="lazy" decoding="async"' + (k ? '' : ' class="on"') + '>';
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
    go.className = 'final-cta';
    go.href = '#' + winner;
    go.innerHTML = 'כניסה לעולם של ' + esc(nav.names[winner]) + ' <span aria-hidden="true">←</span>';
    var a = finale.querySelector('.win.a');
    var wd = (window.__DEST || []).filter(function (d) { return d.id === winner; })[0];
    if (a && wd) a.dataset.route = wd.route.join(' → ') + ' · BOARDING PASS · SEP 2027';
    if (a) a.appendChild(go);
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
