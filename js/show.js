/* v2.html only. Presentation mode: a 75-second trailer of the six worlds, with pause, next and previous.
   Each world: the entry (the card opens and the camera moves into the depth, js/v2.js), a hold on the opening photo,
   then a glide to each of its two photo windows, where the live image takes over. At the end it lands on the
   recommendation. The trailer runs on its own clock, which stops while paused and while a world is still opening,
   so pausing freezes a glide mid-way and the next press carries on from there.
   Keys: Space pauses, the arrows move between worlds (RTL: left is next), Escape ends, P starts and ends.
   Scrolling or touching the page pauses it. Depends on window.__nav (js/site.js). */
(function () {
  'use strict';
  var nav = window.__nav;
  var hud = document.querySelector('.hud-top');
  if (!nav || !hud) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ids = nav.ids;
  var HOLD = 3600, GLIDE = 1500, STAY = 2300, END = 3500; // per world: 3.6 + 2 × (1.5 + 2.3) = 11.2s; six worlds and the end ≈ 75s

  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'tour-btn';
  btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>מצב הצגה</span>';
  btn.setAttribute('aria-label', 'מצב הצגה: סיור של 75 שניות בכל היעדים');
  hud.insertBefore(btn, hud.querySelector('.toggle'));

  var I = {
    // RTL: previous points right, next points left
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5v14M5 5l10 7-10 7z"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14M19 5 9 12l10 7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };
  var bar = document.createElement('div');
  bar.className = 'show-bar'; bar.hidden = true;
  bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'מצב הצגה');
  // RTL: "previous" sits on the right, "next" on the left, like the dock
  bar.innerHTML = '<button type="button" class="sb-btn" data-act="prev" aria-label="היעד הקודם">' + I.prev + '</button>' +
    '<button type="button" class="sb-btn sb-main" data-act="toggle" aria-label="השהיה">' + I.pause + '</button>' +
    '<button type="button" class="sb-btn" data-act="next" aria-label="היעד הבא">' + I.next + '</button>' +
    '<span class="sb-track" aria-hidden="true">' + ids.map(function (id) { return '<i style="--acc:var(--c-' + id + ')"><b></b></i>'; }).join('') + '</span>' +
    '<span class="sb-name" aria-live="polite"></span>' +
    '<button type="button" class="sb-btn" data-act="close" aria-label="סיום מצב הצגה">' + I.close + '</button>';
  document.body.appendChild(bar);
  var segs = bar.querySelectorAll('.sb-track b'), nameEl = bar.querySelector('.sb-name'), mainBtn = bar.querySelector('.sb-main');

  /* ---------- the trailer's own clock ---------- */
  var active = false, playing = false, vt = 0, last = 0, runId = 0, idx = 0, wStart = 0, wLen = 1, tasks = [];
  function frame(now) {
    if (!active) return;
    var dt = Math.min(100, now - last); last = now;
    if (playing && !nav.busy()) vt += dt;
    tasks = tasks.filter(function (t) {
      if (t.my !== runId) { t.res(false); return false; }
      var p = t.ms ? Math.min(1, (vt - t.start) / t.ms) : 1;
      if (t.fn) t.fn(p);
      if (p >= 1) { t.res(true); return false; }
      return true;
    });
    for (var i = 0; i < segs.length; i++) {
      var f = i < idx ? 1 : i > idx ? 0 : Math.min(1, (vt - wStart) / wLen);
      segs[i].style.transform = 'scaleX(' + f + ')';
    }
    requestAnimationFrame(frame);
  }
  // resolves true after `ms` of trailer time; false if the run was replaced (next, previous, end)
  function after(ms, fn) {
    var my = runId;
    return new Promise(function (res) { tasks.push({ start: vt, ms: ms, fn: fn, res: res, my: my }); });
  }
  // the router has finished opening the world (real time, at most 8 seconds)
  function arrive(id, my) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function chk() {
        if (my !== runId) return res(false);
        if (nav.current() === id && !nav.busy()) return res(true);
        if (Date.now() - t0 > 8000) return res(false);
        setTimeout(chk, 60);
      })();
    });
  }
  var ease = function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  function glide(w, el) {
    var r = el.getBoundingClientRect(), vh = w.clientHeight;
    var from = w.scrollTop, to = Math.max(0, Math.min(w.scrollHeight - vh, from + r.top + r.height / 2 - vh / 2));
    if (reduce.matches) { w.scrollTop = to; return Promise.resolve(true); }
    return after(GLIDE, function (p) { w.scrollTop = from + (to - from) * ease(p); });
  }

  async function playWorld(i, my) {
    var id = ids[i];
    idx = i;
    var w = document.getElementById('w-' + id);
    var wins = Array.prototype.slice.call(w.querySelectorAll('.w-window')).slice(0, 2);
    wStart = vt; wLen = HOLD + wins.length * (GLIDE + STAY);
    nameEl.textContent = nav.names[id];
    if (nav.current() !== id) nav.go(id); else w.scrollTop = 0;
    if (!(await arrive(id, my))) return false;
    wStart = vt; // the opening itself does not count against the world's time
    if (!(await after(HOLD))) return false;
    for (var k = 0; k < wins.length; k++) {
      if (!(await glide(w, wins[k]))) return false;
      if (!(await after(STAY))) return false;
    }
    return true;
  }
  async function run(from) {
    var my = ++runId;
    for (var i = from; i < ids.length; i++) if (!(await playWorld(i, my))) return;
    // the end: back to the gate, down to the recommendation
    idx = ids.length; nameEl.textContent = 'ההמלצה';
    // the router closes the world and then scrolls to the section (js/site.js)
    location.hash = 'final';
    if (await after(END)) stop();
  }

  function setPlaying(on) {
    playing = on;
    mainBtn.innerHTML = on ? I.pause : I.play;
    mainBtn.setAttribute('aria-label', on ? 'השהיה' : 'המשך');
    bar.classList.toggle('paused', !on);
  }
  function start() {
    if (active) return;
    active = true; tasks = []; vt = 0;
    var cur = ids.indexOf(nav.current());
    document.body.classList.add('showing');
    bar.hidden = false; btn.setAttribute('aria-pressed', 'true');
    setPlaying(true);
    last = performance.now(); requestAnimationFrame(frame);
    run(Math.max(0, cur));
  }
  function stop() {
    if (!active) return;
    active = false; runId++;
    tasks.forEach(function (t) { t.res(false); }); tasks = [];
    document.body.classList.remove('showing');
    bar.hidden = true; btn.setAttribute('aria-pressed', 'false');
    btn.focus({ preventScroll: true });
  }
  function jump(n) {
    if (!active) return;
    var to = Math.max(0, Math.min(ids.length - 1, Math.min(idx, ids.length - 1) + n));
    setPlaying(true);
    run(to);
  }

  btn.addEventListener('click', function () { active ? stop() : start(); });
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var a = b.dataset.act;
    if (a === 'toggle') setPlaying(!playing);
    else if (a === 'next') jump(1);
    else if (a === 'prev') jump(-1);
    else stop();
  });
  // scrolling or touching the page pauses (the controls stay)
  ['wheel', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function (e) { if (active && playing && !e.target.closest('.show-bar')) setPlaying(false); }, { passive: true, capture: true });
  });
  // keys win over the router's own arrows and Escape while the trailer runs
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest('select, input, textarea, [contenteditable]')) return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'פ') { e.preventDefault(); active ? stop() : start(); return; }
    if (!active) return;
    var k = e.key;
    if (k === ' ' && !(e.target.closest && e.target.closest('button, a'))) setPlaying(!playing);
    else if (k === 'ArrowLeft') jump(1);
    else if (k === 'ArrowRight') jump(-1);
    else if (k === 'Escape') stop();
    else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  document.addEventListener('visibilitychange', function () { if (document.hidden && active) setPlaying(false); });
})();
