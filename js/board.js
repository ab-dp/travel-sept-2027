/* v2.html only. The decision board and the budget calculator.
   Board: nine weights over the scores of the method table re-rank the destinations. The published score is the start;
   moving a weight adds the change that weight makes (so our own weights give exactly the published ranking).
   Two people can each set their own; the list follows both together and says where they agree.
   The weights live in the link (?w=544432211&w2=...), since the #hash is the router's. Taiwan is an add-on and stays last.
   Calculator: one level between smart and full luxury and a number of nights, over the cost bars.
   Depends on window.__DEST, window.__META (tools/build.mjs) and window.__nav (js/site.js). */
(function () {
  'use strict';
  var nav = window.__nav, META = window.__META;
  if (!nav || !META) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ids = nav.ids, D = nav.dest, N = META.criteria.length;
  var DEF = META.weights.slice();

  /* =========================================================
     1. Decision board
     ========================================================= */
  var panel = document.getElementById('weigh');
  var passes = document.querySelector('#rank .passes');
  if (panel && passes) {
    var inputs = Array.prototype.slice.call(panel.querySelectorAll('input[type=range]'));
    var sum = panel.querySelector('.wg-sum');
    var who = panel.querySelector('.wg-who');
    var rows = {};
    Array.prototype.forEach.call(passes.querySelectorAll('.pass'), function (p) { rows[p.getAttribute('href').slice(1)] = p; });

    var parse = function (s) {
      if (!s || !new RegExp('^[0-5]{' + N + '}$').test(s)) return null;
      return s.split('').map(Number);
    };
    var q = new URLSearchParams(location.search);
    var sets = [parse(q.get('w')) || DEF.slice(), parse(q.get('w2'))];
    var couple = !!sets[1], me = 0;
    if (!sets[1]) sets[1] = sets[0].slice();

    // the weighted mean of the 1-5 scores, as 0-100
    var mean = function (id, w) {
      var c = D[id].criteria, t = 0, s = 0;
      for (var i = 0; i < N; i++) { t += w[i]; s += w[i] * c[i]; }
      return t ? s / t * 20 : 0;
    };
    var score = function (id, w) {
      return Math.max(0, Math.min(100, D[id].score + mean(id, w) - mean(id, DEF)));
    };
    var order = function (sc) {
      return ids.slice().sort(function (a, b) {
        if (D[a].addon !== D[b].addon) return D[a].addon ? 1 : -1;
        return sc[b] - sc[a] || D[a].rank - D[b].rank;
      });
    };

    var setUrl = function () {
      var p = new URLSearchParams(location.search);
      var a = sets[0].join(''), b = sets[1].join('');
      if (a === DEF.join('') && (!couple || b === DEF.join(''))) p.delete('w'); else p.set('w', a);
      if (couple) p.set('w2', b); else p.delete('w2');
      var s = p.toString();
      history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
    };

    // FLIP: measure, reorder, play the move back from where each row was
    var place = function (list, animate) {
      var before = {};
      if (animate) list.forEach(function (id) { before[id] = rows[id].getBoundingClientRect().top; });
      list.forEach(function (id) { passes.appendChild(rows[id]); });
      if (!animate || reduce.matches) return;
      list.forEach(function (id) {
        var dy = before[id] - rows[id].getBoundingClientRect().top;
        if (Math.abs(dy) < 1) return;
        rows[id].animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' });
      });
    };

    var first = true;
    var render = function () {
      var a = {}, b = {}, both = {};
      ids.forEach(function (id) {
        a[id] = score(id, sets[0]); b[id] = score(id, sets[1]);
        both[id] = couple ? (a[id] + b[id]) / 2 : a[id];
      });
      var list = order(both), la = order(a), lb = order(b);
      var changed = list.join() !== Array.prototype.map.call(passes.querySelectorAll('.pass'), function (p) { return p.getAttribute('href').slice(1); }).join();
      if (changed) place(list, !first);
      list.forEach(function (id, i) {
        var r = rows[id], s = Math.round(both[id]);
        r.querySelector('.rank').textContent = i + 1;
        // the photo stage beside the list (js/home.js) numbers its frames too
        var cap = document.querySelector('.bs-frame[data-id="' + id + '"] figcaption b');
        if (cap) cap.textContent = '0' + (i + 1);
        var bar = r.querySelector('.score .bar i'), num = r.querySelector('.score b');
        if (bar) bar.style.width = s + '%';
        if (num) num.textContent = s;
        var tag = r.querySelector('.wg-pair');
        if (couple && !D[id].addon) {
          if (!tag) { tag = document.createElement('span'); tag.className = 'wg-pair'; r.querySelector('.score').appendChild(tag); }
          tag.textContent = 'א׳ ' + (la.indexOf(id) + 1) + ' · ב׳ ' + (lb.indexOf(id) + 1);
        } else if (tag) tag.remove();
      });
      // the first row is the one the photo stage shows
      var lead = list[0];
      if (couple) {
        sum.textContent = la[0] === lb[0]
          ? 'אצל שניכם במקום הראשון: ' + nav.names[la[0]] + '.'
          : 'במקום הראשון אצל א׳: ' + nav.names[la[0]] + ', ואצל ב׳: ' + nav.names[lb[0]] + '. ביחד: ' + nav.names[lead] + '.';
      } else {
        sum.textContent = sets[0].join('') === DEF.join('') ? 'אלה המשקלים שלנו, והדירוג שפרסמנו.' : 'לפי המשקלים האלה, במקום הראשון: ' + nav.names[lead] + '.';
      }
      first = false;
    };

    var paintInputs = function () {
      inputs.forEach(function (inp, i) {
        inp.value = sets[me][i];
        inp.nextElementSibling.textContent = sets[me][i];
        inp.setAttribute('aria-valuetext', sets[me][i] + ' מתוך 5');
        inp.style.setProperty('--v', sets[me][i] / 5);
      });
    };
    var paintMode = function () {
      panel.classList.toggle('is-couple', couple);
      panel.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.mode === 'couple') === couple)); });
      who.hidden = !couple;
      who.querySelectorAll('[data-who]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.who === me)); });
      panel.dataset.who = me;
    };

    inputs.forEach(function (inp, i) {
      inp.addEventListener('input', function () {
        sets[me][i] = +inp.value;
        if (!couple) sets[1][i] = +inp.value;
        paintInputs(); render();
      });
      inp.addEventListener('change', setUrl);
    });
    panel.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        couple = b.dataset.mode === 'couple';
        if (!couple) { me = 0; sets[1] = sets[0].slice(); }
        paintMode(); paintInputs(); render(); setUrl();
      });
    });
    who.querySelectorAll('[data-who]').forEach(function (b) {
      b.addEventListener('click', function () { me = +b.dataset.who; paintMode(); paintInputs(); });
    });
    panel.querySelector('[data-reset]').addEventListener('click', function () {
      sets[me] = DEF.slice();
      if (!couple) sets[1] = DEF.slice();
      paintInputs(); render(); setUrl();
    });
    var copy = panel.querySelector('[data-copy]');
    copy.addEventListener('click', function () {
      setUrl();
      var url = location.href.split('#')[0] + '#rank';
      var t = copy.textContent;
      var ok = function () { copy.textContent = 'הקישור הועתק'; setTimeout(function () { copy.textContent = t; }, 2200); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, function () { window.prompt('הקישור:', url); });
      else window.prompt('הקישור:', url);
    });

    panel.hidden = false;
    paintMode(); paintInputs(); render();
  }

  /* =========================================================
     2. Budget calculator, over the cost bars
     ========================================================= */
  var calc = document.getElementById('calc');
  var bars = document.getElementById('bars');
  if (calc && bars) {
    var level = calc.querySelector('[data-level]'), nights = calc.querySelector('[data-nights]');
    var RATE = 3.6;
    var brows = Array.prototype.map.call(bars.querySelectorAll('.brow'), function (row) {
      var i = row.querySelector('.track i'), b = row.querySelector('b.money');
      var dot = document.createElement('span');
      dot.className = 'calc-dot'; dot.setAttribute('aria-hidden', 'true');
      row.querySelector('.track').appendChild(dot);
      // the calculator owns this number now: the page's currency script leaves it alone
      b.classList.remove('money'); b.classList.add('calc-sum');
      return { row: row, a: +i.dataset.a, b: +i.dataset.b, dot: dot, out: b, range: i };
    });
    var cur = function () { var on = document.querySelector('.toggle button[aria-pressed="true"]'); return on ? on.dataset.cur : 'usd'; };
    var money = function (usd) {
      if (cur() === 'usd') return '$' + (Math.round(usd / 50) * 50).toLocaleString('en-US');
      return (Math.round(usd * RATE / 100) * 100).toLocaleString('en-US') + ' ₪';
    };
    var words = ['יוקרה חכמה', 'קרוב ליוקרה חכמה', 'באמצע', 'קרוב ליוקרה מלאה', 'יוקרה מלאה'];
    var paintCalc = function () {
      var t = +level.value / 100, n = +nights.value;
      nights.nextElementSibling.textContent = n;
      var nn = calc.querySelector('[data-n]'); if (nn) nn.textContent = n;
      level.setAttribute('aria-valuetext', words[Math.round(t * 4)]);
      level.style.setProperty('--v', t); nights.style.setProperty('--v', (n - 7) / 14);
      brows.forEach(function (r) {
        var v = (r.a + (r.b - r.a) * t);
        r.dot.style.insetInlineStart = 'calc(' + r.range.style.insetInlineStart + ' + ' + r.range.style.width + ' * ' + t + ')';
        r.out.textContent = money(v * n / 14);
        r.out.setAttribute('dir', cur() === 'usd' ? 'ltr' : 'rtl');
      });
    };
    level.addEventListener('input', paintCalc);
    nights.addEventListener('input', paintCalc);
    document.querySelectorAll('.toggle button').forEach(function (b) { b.addEventListener('click', function () { setTimeout(paintCalc, 0); }); });
    calc.hidden = false;
    paintCalc();
  }
})();
