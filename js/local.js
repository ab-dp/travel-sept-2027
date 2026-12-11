/* v2.html only. The world in its own time: the hour there now and the gap from Israel, the night photo when it is night
   there, five words read aloud by the browser, and the world's share link (s/<id>.html, made by tools/build.mjs).
   Loads before js/v2.js, so a world that opens straight from a link already has its night photo when the depth attaches.
   Depends on window.__DEST (each world's "clock") and window.__nav (js/site.js). */
(function () {
  'use strict';
  var nav = window.__nav;
  if (!nav) return;
  var status = document.getElementById('world-status');

  /* ---------- the hour there ---------- */
  // minutes east of UTC for a time zone, now
  function offset(tz, now) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
      .formatToParts(now).forEach(function (x) { p[x.type] = +x.value; });
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - now.getTime()) / 60000);
  }
  function hm(tz, now) {
    return new Intl.DateTimeFormat('he-IL', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
  }
  function hourIn(tz, now) {
    return +new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(now);
  }
  function gap(mins) {
    var h = Math.abs(mins) / 60, n = h % 1 ? h.toFixed(1) : String(h);
    if (!mins) return 'כמו בישראל';
    var word = h === 1 ? 'שעה אחת' : h === 2 ? 'שעתיים' : n + ' שעות';
    return word + (mins > 0 ? ' לפני ישראל' : ' אחרי ישראל');
  }
  var IL = 'Asia/Jerusalem';
  function paint(id) {
    var d = nav.dest[id], box = document.querySelector('#w-' + id + ' .w-clock');
    if (!d || !d.clock || !box) return;
    var now = new Date(), il = offset(IL, now);
    var c = d.clock;
    box.querySelector('b').textContent = c.map(function (z) { return (z.he ? z.he + ' ' : '') + hm(z.tz, now); }).join(' · ');
    // two zones (Argentina and Peru): the gap of the first, where the trip lands
    box.querySelector('span').textContent = gap(offset(c[0].tz, now) - il);
    box.hidden = false;
  }
  var tick = null;
  function run(id) {
    clearInterval(tick);
    paint(id);
    // the next minute, then every minute, only while the world is open and the tab is visible
    tick = setInterval(function () { if (!document.hidden && nav.current() === id) paint(id); }, 30000);
  }
  document.addEventListener('world:opening', function (e) { run(e.detail.id); });
  document.addEventListener('world:closed', function () { if (!nav.current()) clearInterval(tick); });

  /* ---------- night there: the world opens on its night photo ---------- */
  function isNight(id) {
    var d = nav.dest[id];
    if (!d || !d.clock) return false;
    var h = hourIn(d.clock[d.clock.length - 1].tz, new Date());
    return h >= 19 || h < 6;
  }
  // swaps once per visit to the page; the template (tools/build.mjs) carries the night photo and its depth map
  function night(w) {
    var t = w.querySelector('template.w-night'), media = w.querySelector('.w-hero-media');
    if (!t || !media || !isNight(w.dataset.world)) return;
    var pic = media.querySelector('picture') || media.querySelector('img');
    var fresh = t.content.cloneNode(true);
    var img = fresh.querySelector('img');
    if (pic.querySelector && pic.querySelector('img') && pic.querySelector('img').loading === 'eager') img.loading = 'eager';
    pic.replaceWith(fresh);
    media.setAttribute('data-depth', t.getAttribute('data-depth'));
    media.dataset.night = '1';
    t.remove();
  }
  document.querySelectorAll('.world').forEach(night);
  // a page left open into the evening: a world that has not been opened yet still checks again
  document.addEventListener('world:opening', function (e) {
    var w = document.getElementById('w-' + e.detail.id);
    if (w && !w.__seen) { w.__seen = true; night(w); }
  });
  if (nav.current()) { var cw = document.getElementById('w-' + nav.current()); cw.__seen = true; run(nav.current()); }

  /* ---------- five words, read aloud ---------- */
  var synth = window.speechSynthesis;
  if (synth && window.SpeechSynthesisUtterance) {
    var voiceFor = function (lang) {
      var vs = synth.getVoices(), base = lang.split('-')[0];
      return vs.filter(function (v) { return v.lang.replace('_', '-') === lang; })[0] ||
        vs.filter(function (v) { return v.lang.replace('_', '-').split('-')[0] === base; })[0] || null;
    };
    var showButtons = function () {
      document.querySelectorAll('.phr').forEach(function (p) {
        var ok = !!voiceFor(p.dataset.lang);
        p.querySelectorAll('.phr-play').forEach(function (b) { b.hidden = !ok; });
      });
    };
    showButtons();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', showButtons);
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.phr-play');
      if (!b) return;
      var lang = b.closest('.phr').dataset.lang, v = voiceFor(lang);
      if (!v) return;
      synth.cancel();
      var u = new SpeechSynthesisUtterance(b.dataset.say);
      u.voice = v; u.lang = v.lang; u.rate = 0.8;
      b.classList.add('on');
      u.onend = u.onerror = function () { b.classList.remove('on'); };
      synth.speak(u);
    });
    document.addEventListener('world:closed', function () { synth.cancel(); });
  }

  /* ---------- share a world ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.share-btn');
    if (!b) return;
    var id = b.dataset.share;
    var url = new URL('s/' + id + '.html', location.href).href;
    var title = nav.names[id] + ' · ספטמבר 2027';
    if (navigator.share) {
      navigator.share({ title: title, url: url }).catch(function () {});
      return;
    }
    var done = function () {
      var t = b.lastChild.textContent;
      b.lastChild.textContent = 'הקישור הועתק';
      if (status) status.textContent = 'הקישור לעולם של ' + nav.names[id] + ' הועתק';
      setTimeout(function () { b.lastChild.textContent = t; }, 2200);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { window.prompt('הקישור לשיתוף:', url); });
    else window.prompt('הקישור לשיתוף:', url);
  });
})();
