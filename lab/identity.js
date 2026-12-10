// Phase 3 identity sheet: builds the six worlds from the data below, moves the single live canvas to the world in view,
// and drives each world's signature object. Text is taken from travel_sept_2027.html; only the chapter headings
// and the second-person sentences are new (see the tables at the end of the page).
(async () => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SRC = '../sources.html';
  const usd = (v) => '$' + v.split('-').map((n) => Number(n).toLocaleString('en-US')).join('–');
  // sources.html groups its sources by world, so a mark numbers within its world and links to that world's group
  let world = '', count = 0;
  const sup = () => `<sup class="src"><a href="${SRC}#g-${world}" aria-label="מקור ${++count}">${count}</a></sup>`;
  const marks = (t) => t.replace(/§/g, () => sup());

  const W = [
    {
      id: 'china', he: 'סין', rank: 1, score: 92, font: 'Frank Ruhl Libre 900', sample: 'הרי אווטאר',
      tag: 'הרי אווטאר בערפל, עיר ניאון שבנויה על צוקים, ופנדות לפני ארוחת הבוקר',
      chap: 'למה סין בראש הרשימה',
      p: `אם החוף הוא רק בונוס, אין יעד אחר שמספק את כל השאר בעוצמה כזאת. בג׳אנגג׳יאג׳ייה עמודי אבן של מאות מטרים מזדקרים מתוך הערפל, ועולים אליהם במעלית זכוכית וברכבל, בלי טרק אחד. צ׳ונגצ׳ינג היא עיר שנראית כמו סרט מדע בדיוני: רכבת שעוברת דרך בניין מגורים, גשרים מוארים מעל שני נהרות, ושכונות שבנויות בעשר קומות על צלע הר.`,
      p2: `ובמחיר: מלון 5 כוכבים בצ׳נגדו עולה לעיתים קרובות 80-140 דולר ללילה§, הרבה פחות מבנגקוק ופחות מרבע ממחירי טוקיו.`,
      xp: { img: 'china-xp-0', where: 'ג׳אנגג׳יאג׳ייה', h: 'הרי אווטאר בוולינגיואן', p: 'אלפי עמודי אבן חול עם עצים בראשם, שמזדקרים מתוך הערפל. עולים במעלית באילונג החיצונית, שצמודה לצוק, והולכים על שבילים מרוצפים בין תצפיות.' },
      prices: [['מלון 5 כוכבים בצ׳נגדו, ללילה', '80-140', 1], ['The Temple House, מלון בוטיק בצ׳נגדו', '347', 1], ['קערת נודלס או כופתאות ברחוב', '2-4'], ['ארוחת הוטפוט לזוג', '30-50'], ['קוקטייל בבר גג בשנגחאי', '12-18']],
      total: '5700-8800', layout: 'מגילות תלויות: תמונות גבוהות וצרות בשורה, ובטלפון גלילה לרוחב.',
      sigName: 'חותמת צינבר', sigNote: 'מופיעה בשלושה מקומות בלבד: הדירוג, הוויזה וסכום המחיר.',
    },
    {
      id: 'korea', he: 'דרום קוריאה', rank: 2, score: 88, font: 'Karantina 700', sample: 'סיאול בלילה',
      tag: 'העיר הכי צעירה ברשימה, ארמונות בהאנבוק ואי געשי בסוף',
      chap: 'למה סיאול לא הולכת לישון',
      p: `סיאול היא אולי העיר הכי מתאימה בעולם לאווירה צעירה ולתרבות מקומית חיה. שכונות שלמות של בתי קפה ומעצבים, שווקים פתוחים עד מאוחר, מסעדות ברביקיו מלאות בצעירים בשתיים בלילה, ומועדונים, קריוקי וספאים שפתוחים 24 שעות.`,
      p2: 'האוכל הקוריאני מגוון ושונה לגמרי ממה שמכירים בארץ.',
      xp: { img: 'korea-xp-0', where: 'סיאול', h: 'ארמון גיונגבוקגונג ובוקצ׳ון', p: 'שוכרים האנבוק, הלבוש המסורתי, ומסתובבים בארמון ובסמטאות של בתי העץ הישנים. במקומות רבים הכניסה בלבוש מסורתי חינם.' },
      prices: [['Josun Palace בסיאול, ללילה', '520-650', 1], ['Four Seasons Seoul, ללילה', '480-1075', 1], ['ביבימבאפ או נודלס', '8-12'], ['ברביקיו קוריאני לזוג, עם סוג׳ו', '50-80'], ['כניסה לספא קוריאני', '10-15']],
      total: '7500-11000', layout: 'קיר שלטים: רשת צפופה של אריחים בגדלים שונים.',
      sigName: 'שלט ניאון', sigNote: 'רק בשם המדינה ובכותרת פרק הלילה. נדלק בהבהוב אחד, ואז נשאר דולק.',
    },
    {
      id: 'thai', he: 'תאילנד', rank: 3, score: 86, font: 'Fredoka 600', sample: 'על המים',
      tag: 'ברי גג בבנגקוק, מקדשים בצפון הירוק, ווילה עם בריכה מול איי הגיר',
      chap: 'למה תאילנד היא התשובה הבטוחה',
      p: `טיסה ישירה בשובר, אפס בירוקרטיה, יוקרה זולה במיוחד ובונוס של חוף טרופי אמיתי. בנגקוק דורגה ראשונה במדד יוקרה־לדולר של 2026, עם חציון של כ־280 דולר ללילה במלון 5 כוכבים§.`,
      p2: '',
      xp: { img: 'thai-xp-4', where: 'קו סמוי', h: 'הפארק הימי אנג תונג', p: '42 איי גיר בים טורקיז. שייט יום עם קיאקים ותצפית על לגונה פנימית ירוקה.' },
      prices: [['Rosewood או Sukhothai בבנגקוק, ללילה', '250-450', 1], ['137 Pillars בצ׳יאנג מאי, ללילה', '475', 1], ['ריזורט 5 כוכבים בקו סמוי, ללילה', '305-1300', 1], ['פאד תאי או קארי ברחוב', '2-4'], ['שעת עיסוי תאילנדי', '10-15']],
      total: '6000-11000', layout: 'נהר: רצועה אופקית אחת של חוויות, שנעצרת על כל כרטיס.',
      sigName: 'קו המים', sigNote: 'אדווה דקה שמפרידה בין הפרקים, במקום קו רגיל.',
    },
    {
      id: 'japan', he: 'יפן', rank: 4, score: 80, font: 'Heebo 800', sample: 'החלל שבין',
      tag: 'טוקיו בלילה, אגמים געשיים בהוקאידו ורובע הגיישות בקנאזאווה',
      chap: 'למה יפן, למרות המחיר',
      p: 'מבחינת ייחוד, תרבות ואוכל, ליפן אין תחליף, ואל על טסה לטוקיו ישירות. השילוב של טוקיו העצומה, הטבע הפראי של הוקאידו עם אונסן אמיתי, וקנאזאווה השקטה והאלגנטית הוא טיול חלומי.',
      p2: '',
      xp: { img: 'japan-xp-2', where: 'הוקאידו', h: 'הבריכה הכחולה בביי', p: 'בריכה בצבע טורקיז חלבי עם גזעי עצים שקועים, בין שדות מתגלגלים. מגיעים ברכב עד הבריכה.' },
      prices: [['Park Hyatt Tokyo, ללילה', '700-850', 1], ['Aman Tokyo, ללילה', '1300-1500', 1], ['ריוקאן יוקרתי עם ארוחת ערב, לזוג', '500-900'], ['קערת ראמן', '8-12'], ['אומקאסה סושי, לאדם', '150-300']],
      total: '11000-18000', layout: 'קומפוזיציה אסימטרית: תמונה גדולה אחת וטקסט מוזז, עם הרבה ריק.',
      sigName: 'חותמת האנקו', sigNote: 'עגולה ואדומה, על הדירוג ועל סכום המחיר. העולם הבהיר היחיד.',
    },
    {
      id: 'peru', he: 'ארגנטינה ופרו', rank: 5, score: 76, font: 'Suez One', sample: 'טיפוס',
      tag: 'טנגו בבואנוס איירס, מאצ׳ו פיצ׳ו ברכבת, וארוחת טעימות בלימה',
      chap: 'למה לטוס הכי רחוק',
      p: `השימוש הכי לא שגרתי בשובר. אל על טסה לבואנוס איירס בקו הארוך בתולדותיה§, ומשם טיסת המשך זולה פותחת את פרו: כרטיס הלוך־חזור לקוסקו מתחיל בכ־360-460 דולר לאדם, וספטמבר הוא עונת שפל בקו ללימה§.`,
      p2: '',
      xp: { img: 'peru-xp-0', where: 'פרו', h: 'מאצ׳ו פיצ׳ו', p: 'רכבת נוף לאורך הנהר לאגואס קליינטס, אוטובוס במעלה ההר, ושעות בעיר האינקה האבודה מעל העננים.', alt: '2,430' },
      prices: [['טיסת הלוך־חזור בואנוס איירס–קוסקו, לאדם', '360-460', 1], ['לודג׳ יוקרתי בעמק הקדוש, ללילה', '400-800'], ['סטייק ויין בפריז׳ה טובה, לזוג', '50-90'], ['ארוחת טעימות מובילה בלימה, לאדם', '250-400'], ['רכבת וכניסה למאצ׳ו פיצ׳ו, לאדם', '200-300']],
      total: '8900-12900', layout: 'ערימה לפי גובה: החוויות מסודרות מהנמוכה לגבוהה.',
      sigName: 'מד הגובה', sigNote: 'בצד המסך, מטפס עם הגלילה מבואנוס איירס לקוסקו.',
    },
    {
      id: 'taiwan', he: 'טייוואן', rank: 6, score: 72, font: 'Secular One', sample: 'שוק לילה',
      tag: 'שווקי לילה, עיירת תה על ההר ומעיינות חמים בתוך העיר',
      chap: 'למה להוסיף את טייוואן',
      p: `טייוואן היא אחד מגני העדן של אוכל הרחוב בעולם, עם תרבות צעירה, הרים ירוקים מעל העיר ומעיינות חמים במרחק נסיעה ברכבת התחתית. ישראלים נכנסים בלי ויזה לשהות של עד 90 יום§, וטסים אליה בטיסה קצרה מבנגקוק או מסיאול.`,
      p2: '',
      xp: { img: 'taiwan-xp-0', where: 'טאיפיי', h: 'שווקי הלילה', p: 'ראוהה ושילין: כופתאות מרק, באו־בונים, תה עם פנינים ומנות שלא תמצאו בשום מקום אחר.' },
      prices: [],
      total: '1500-2500', totalLabel: 'תוספת לזוג, 3-4 לילות', layout: 'סמטה: דוכן אחרי דוכן, ברצועה אופקית. עולם קצר בכוונה.',
      sigName: 'פנסים', sigNote: 'שורת אורות שנדלקים אחד אחרי השני, לפי ההתקדמות בגלילה.',
    },
  ];

  const [data, manifest] = await Promise.all([
    fetch('../data/destinations.json').then((r) => r.json()),
    fetch('../images/manifest.json').then((r) => r.json()),
  ]);
  const live = Object.fromEntries(data.destinations.map((d) => [d.id, d.live]));

  const pic = (key, sizes, lazy = true, alt = '') => {
    const m = manifest[key];
    const set = (fmt) => m.ws.map((w) => `../images/w/${key}-${w}.${fmt} ${w}w`).join(', ');
    return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">`
      + `<img src="../images/${key}.jpg" width="${m.w}" height="${m.h}" alt="${alt}" decoding="async"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'}></picture>`;
  };

  // each world's signature object
  const SIG = {
    china: () => `<span class="seal" aria-hidden="true">中国</span>`,
    japan: () => `<span class="hanko" aria-hidden="true">旅</span>`,
    korea: () => `<p class="disp neon" style="margin:0; font-size:clamp(40px,4.6vw,60px); line-height:1">אחרי חצות</p>`,
    thai: () => `<svg class="waterline" viewBox="0 0 600 18" preserveAspectRatio="none" aria-hidden="true"><g>
        <path d="M0 9 q25 -6 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0"/>
        <path class="b" d="M0 13 q25 -4 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0"/></g></svg>`,
    peru: () => `<div class="meter" role="img" aria-label="מד גובה: מבואנוס איירס, 25 מטר, עד קוסקו, 3,400 מטר">
        <div class="rail" aria-hidden="true"><span class="fill"></span><span class="dot"></span></div>
        <ol aria-hidden="true"><li style="--i:0"><b>25 מ׳</b> בואנוס איירס</li><li style="--i:1"><b>154 מ׳</b> לימה</li><li style="--i:2"><b>2,430 מ׳</b> מאצ׳ו פיצ׳ו</li><li style="--i:3"><b>2,870 מ׳</b> העמק הקדוש</li><li style="--i:4"><b>3,400 מ׳</b> קוסקו</li></ol>
        <p class="disp now" aria-hidden="true"><span>25</span> מ׳</p></div>`,
    taiwan: () => `<div class="lanterns" aria-hidden="true">${'<i></i>'.repeat(9)}</div>`,
  };

  const xpCard = (w) => {
    const x = w.xp;
    const head = `<div class="where">${x.where}</div><h4>${x.h}</h4><p>${x.p}</p>`;
    const ph = `<div class="ph" style="--ph:${manifest[x.img].c}">${pic(x.img, '(max-width: 900px) 100vw, 640px', true, x.h)}</div>`;
    switch (w.id) {
      case 'korea': return `<div class="xp">${ph}<div class="tile side"><div class="ph" style="--ph:${manifest['korea-xp-1'].c}">${pic('korea-xp-1', '240px', true, 'שוק גוואנג׳אנג')}</div><div class="where">סיאול</div><h4>שוק גוואנג׳אנג</h4></div><div class="tile wide">${head}</div></div>`;
      case 'japan': return `<div class="xp">${ph}<div class="txt">${head}</div></div>`;
      case 'peru': return `<div class="xp"><div class="alt"><span class="disp num">${x.alt}</span><small>מטר</small></div>${ph}<div class="txt">${head}</div></div>`;
      case 'taiwan': return `<div class="xp">${ph}<div class="txt">${head}</div></div>`;
      default: return `<div class="xp">${ph}<div class="txt">${head}</div></div>`;
    }
  };

  const priceTable = (w) => {
    const rows = w.prices.map(([t, v, s]) => `<tr><td>${t}${s ? sup(s) : ''}</td><td>${s ? `<bdi>${usd(v)}</bdi>` : `<bdi class="est" title="הערכה">${usd(v)}</bdi>`}</td></tr>`).join('');
    const mark = w.id === 'china' ? SIG.china() : w.id === 'japan' ? SIG.japan() : '';
    return `${rows ? `<table class="prices"><caption>רמת המחירים בשטח. קו מנוקד: הערכה</caption><tbody>${rows}</tbody></table>` : ''}
      <div class="total"><div><small>${w.totalLabel || 'סה״כ לזוג, בלי טיסת אל על'}</small><span class="disp" dir="ltr">${usd(w.total)}</span></div>${mark}</div>`;
  };

  const chips = (w) => {
    const cs = getComputedStyle(document.querySelector(`.w-${w.id}`));
    return [['רקע', '--bg'], ['דיו', '--ink'], ['הדגשה', '--acc'], ['משני', '--sec']]
      .map(([n, v]) => { const c = cs.getPropertyValue(v).trim(); return `<div class="chip"><i style="background:${c}"></i><span><b>${n}</b><bdi>${c}</bdi></span></div>`; }).join('');
  };

  const main = document.getElementById('worlds');
  for (const w of W) {
    world = w.id; count = 0;
    const cfg = live[w.id], m = manifest[cfg.img];
    const sec = document.createElement('section');
    sec.className = `w w-${w.id}`;
    sec.id = w.id;
    sec.setAttribute('aria-labelledby', `${w.id}-h`);
    const rankMark = w.id === 'china' ? `<span class="seal sm" aria-hidden="true">中国</span>` : w.id === 'japan' ? `<span class="hanko sm" aria-hidden="true">旅</span>` : '';
    sec.innerHTML = `
      <div class="hero">
        <div class="live" style="--live-bg:${m.c}">${pic(cfg.img, '100vw', w.id !== 'china')}</div>
        <div class="hero-copy">
          <div class="kicker">${rankMark}<span>מקום ${w.rank} בדירוג, ציון ${w.score}</span></div>
          <h2 id="${w.id}-h"${w.id === 'korea' ? ' class="neon"' : ''}>${w.he}</h2>
          <p>${w.tag}</p>
        </div>
      </div>
      <div class="body">
        <div class="col">
          <div>
            <h3 class="chap">${w.chap}</h3>
            <div class="prose"><p>${marks(w.p)}</p>${w.p2 ? `<p>${marks(w.p2)}</p>` : ''}</div>
          </div>
          ${w.id === 'thai' ? SIG.thai() : ''}
          <div>
            <p class="label">כרטיס חוויה · ${w.layout}</p>
            ${xpCard(w)}
          </div>
        </div>
        <div class="col">
          <div class="spec">
            <p class="label" style="margin:0">פלטה וגופן</p>
            <div class="chips" data-chips></div>
            <div class="type"><span class="disp">${w.sample}</span><span>${w.font}, ולכל הטקסט הרץ Rubik</span></div>
          </div>
          <div>
            <p class="label">חפץ החתימה · ${w.sigName}. ${w.sigNote}</p>
            ${SIG[w.id]()}
          </div>
          <div>${priceTable(w)}</div>
        </div>
      </div>`;
    sec._cfg = { ...cfg, depth: `../images/depth/${cfg.img}.webp` };
    main.append(sec);
    sec.querySelector('[data-chips]').innerHTML = chips(w);
  }

  // one canvas: it follows the hero that fills most of the screen
  const ratios = new Map();
  let active = null;
  const pickHero = new IntersectionObserver((entries) => {
    for (const e of entries) ratios.set(e.target, e.intersectionRatio);
    let best = null, top = 0.3;
    for (const [el, r] of ratios) if (r > top) { best = el; top = r; }
    if (best && best !== active) { active = best; Live.attach(best.querySelector('.live'), best.closest('.w')._cfg); }
  }, { threshold: [0, 0.3, 0.6, 0.9, 1] });
  document.querySelectorAll('.hero').forEach((h) => pickHero.observe(h));

  // Korea's sign lights with one flicker the first time it comes into view
  const lightUp = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('on'); lightUp.unobserve(e.target); }
  }, { threshold: 0.6 });
  document.querySelectorAll('.neon').forEach((n) => lightUp.observe(n));

  // Peru's meter and Taiwan's lanterns follow the scroll through their world; the loop runs only while one is on screen
  const peru = document.getElementById('peru'), taiwan = document.getElementById('taiwan');
  const meter = peru.querySelector('.meter'), lis = [...meter.querySelectorAll('li')], now = meter.querySelector('.now span');
  const lamps = [...taiwan.querySelectorAll('.lanterns i')];
  const STOPS = [25, 154, 2430, 2870, 1];
  // in the sheet both objects sit in the page, so they run from entering the screen (0) to a fifth from its top (1);
  // in the site the meter is fixed at the screen's side and runs across the whole world
  const progress = (el) => Math.min(1, Math.max(0, (innerHeight - el.getBoundingClientRect().top) / (innerHeight * 0.8)));
  let raf = 0;
  const visible = new Set();
  const tick = () => {
    raf = 0;
    if (visible.has(peru)) {
      // the stops sit evenly on the rail; the height between two stops is interpolated
      const p = progress(meter), seg = p * (STOPS.length - 1), i0 = Math.min(STOPS.length - 2, Math.floor(seg));
      const m = Math.round(STOPS[i0] + (STOPS[i0 + 1] - STOPS[i0]) * (seg - i0));
      meter.style.setProperty('--p', p.toFixed(3));
      now.textContent = m.toLocaleString('en-US');
      const here = Math.min(STOPS.length - 1, Math.round(seg));
      lis.forEach((li, i) => li.classList.toggle('here', i === here));
    }
    if (visible.has(taiwan)) {
      const n = Math.round(progress(lamps[0].parentNode) * lamps.length);
      lamps.forEach((l, i) => l.classList.toggle('lit', i < n));
    }
  };
  const ask = () => { if (!raf && visible.size) raf = requestAnimationFrame(tick); };
  new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? visible.add(e.target) : visible.delete(e.target);
    ask();
  }).observe(peru);
  new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? visible.add(e.target) : visible.delete(e.target);
    ask();
  }).observe(taiwan);
  addEventListener('scroll', ask, { passive: true });
  if (reduced) { meter.style.setProperty('--p', 1); now.textContent = '3,400'; lis.at(-1).classList.add('here'); lamps.forEach((l) => l.classList.add('lit')); }

  // ---------- appendix: copy ----------
  const HEADS = [
    ['סין', 'למה היא בראש הרשימה', 'למה סין בראש הרשימה'],
    ['סין', 'המקומות המטורפים', 'שמונה נופים שנראים כמו ציור בדיו'],
    ['סין', 'המסלול המומלץ', 'ארבעה בסיסים, מצ׳נגדו עד שנגחאי'],
    ['סין', 'כמה זה עולה לזוג', 'החשבון לזוג: יוקרה במחיר של מלון רגיל'],
    ['קוריאה', 'למה היא ברשימה', 'למה סיאול לא הולכת לישון'],
    ['קוריאה', 'המקומות המטורפים', 'מהארמון ועד האי הגעשי'],
    ['קוריאה', 'המסלול המומלץ', 'סיאול, גיונג׳ו, בוסאן, ג׳ג׳ו: ארבע תחנות'],
    ['קוריאה', 'כמה זה עולה לזוג', 'החשבון לזוג, כולל הברביקיו'],
    ['תאילנד', 'למה היא ברשימה', 'למה תאילנד היא התשובה הבטוחה'],
    ['תאילנד', 'המקומות המטורפים', 'מבר על גג ועד לגונה בים'],
    ['תאילנד', 'המסלול המומלץ', 'מהעיר אל ההרים, ומשם אל הים'],
    ['תאילנד', 'כמה זה עולה לזוג', 'החשבון לזוג, עם ווילה מול המים'],
    ['יפן', 'למה היא ברשימה', 'למה יפן, למרות המחיר'],
    ['יפן', 'המקומות המטורפים', 'שבעה מקומות, בלי למהר'],
    ['יפן', 'המסלול המומלץ', 'טוקיו, הוקאידו, קנאזאווה, וחזרה לטוקיו'],
    ['יפן', 'כמה זה עולה לזוג', 'יפן יקרה. כך זה מתחלק'],
    ['ארגנטינה ופרו', 'למה היא ברשימה', 'למה לטוס הכי רחוק'],
    ['ארגנטינה ופרו', 'המקומות המטורפים', 'מגובה הים ועד 3,400 מטר'],
    ['ארגנטינה ופרו', 'המסלול המומלץ', 'המסלול בעלייה: מבואנוס איירס אל ההרים'],
    ['ארגנטינה ופרו', 'כמה זה עולה לזוג', 'החשבון לזוג, מהטנגו ועד הרכבת להר'],
    ['טייוואן', 'למה היא ברשימה', 'למה להוסיף את טייוואן'],
    ['טייוואן', 'המקומות המטורפים', 'דוכן אחרי דוכן'],
  ];
  const VOICE = [
    ['פתיחה', 'שישה יעדים לטיול זוגי עצמאי של כשבועיים, מדורגים לפי ההתאמה למה <u>שביקשת</u>:', 'שישה יעדים לטיול זוגי עצמאי של כשבועיים, מדורגים לפי מה <b>שאנחנו מחפשים</b>:'],
    ['הדירוג, הערה', 'ציון ההתאמה הוא שיפוט מקצועי לפי הקריטריונים <u>שלך</u>, לא מדד חיצוני.', 'ציון ההתאמה הוא שיפוט מקצועי לפי הקריטריונים <b>שלנו</b>, לא מדד חיצוני.'],
    ['איך דירגנו', 'כל יעד נבחן מול הדברים <u>שביקשת</u>, בסדר החשיבות <u>שלך</u>.', 'כל יעד נבחן מול <b>מה שחשוב לנו</b>, לפי סדר החשיבות.'],
    ['סין', 'התיירות המערבית בסין עדיין דלילה, ולכן זה בדיוק טיול שחברים <u>שלך</u> לא עשו.', 'התיירות המערבית בסין עדיין דלילה, ולכן זה טיול <b>שכמעט אף אחד מהחברים שלנו</b> לא עשה.'],
    ['סין, גרסה רגועה', 'את יונאן <u>הייתי דוחה</u> לאוקטובר בגלל הגשמים.', 'את יונאן <b>עדיף לדחות</b> לאוקטובר, בגלל הגשמים.'],
    ['קוריאה', 'סיאול היא אולי העיר הכי מתאימה בעולם <u>למה שתיארת כ״אווירה צעירה ותרבות מקומית חיה״</u>.', 'סיאול היא אולי העיר הכי מתאימה בעולם <b>לאווירה צעירה ולתרבות מקומית חיה</b>.'],
    ['השוואת עלויות, הערה', 'ציוני ההתאמה הם שיפוט מקצועי לפי הקריטריונים <u>שלך</u>.', 'ציוני ההתאמה הם שיפוט מקצועי לפי הקריטריונים <b>שלנו</b>.'],
    ['ההמלצה', '<u>ההמלצה שלי</u>', '<b>ההמלצה</b>'],
    ['ההמלצה, החלופה', 'אם הוויזה לסין או האפליקציות נשמעות מסורבלות, או <u>שחשוב לך</u> לטוס ישר בשובר.', 'אם הוויזה לסין או האפליקציות נשמעות מסורבלות, או <b>שחשוב לטוס</b> ישר בשובר.'],
  ];
  const row = ([a, b, c]) => `<tr><td>${a}</td><td class="old">${b}</td><td class="new">${c}</td></tr>`;
  document.getElementById('heads').innerHTML = HEADS.map(row).join('');
  document.getElementById('voice').innerHTML = VOICE.map(row).join('');

  // ---------- appendix: weak images ----------
  const IMGS = window.WEAK_IMAGES || [];
  document.getElementById('imgs').innerHTML = IMGS.map((x) => `
    <div class="imgrow">
      <figure><img src="../images/w/${x.key}-640.webp" alt="" loading="lazy"><figcaption>היום · ${x.key}</figcaption></figure>
      ${x.thumb ? `<figure><img src="${x.thumb}" alt="" loading="lazy" referrerpolicy="no-referrer"><figcaption>חלופה</figcaption></figure>` : '<figure class="none"><figcaption>אין חלופה</figcaption></figure>'}
      <div><h4>${x.where}</h4><p>${x.why}</p>${x.page ? `<p><a href="${x.page}" target="_blank" rel="noopener"><bdi>${x.title}</bdi></a> · ${x.license} · <bdi>${x.artist}</bdi></p>` : ''}</div>
    </div>`).join('');
})();
