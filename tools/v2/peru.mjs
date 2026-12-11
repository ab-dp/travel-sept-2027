// v2 · Argentina and Peru, "the climb" (phase 5). One world's plug-in for tools/build.mjs (fields: see tools/v2/china.mjs).
// Night-blue mountain air, one warm orange. Suez One for headings, Rubik for text.
// Signature object: the altimeter at the side of the screen (js/v2/peru.js), climbing with the scroll
// from Buenos Aires (25 m) to Cusco (3,400 m). The experiences are stacked by altitude, lowest first.

// the experiences by their h4, with the height they happen at (m). "about" marks a rounded figure.
const ALT = [
  ['מילונגה, פריז׳ה וסן טלמו', 25],
  ['צוקי מירפלורס בשקיעה', 80, true],
  ['סביצ׳ה וארוחת טעימות', 150, true],
  ['מפלי איגואסו', 200, true],
  ['מאצ׳ו פיצ׳ו', 2430],
  ['העיר העתיקה', 3400, true],
  ['בריכות המלח במאראס ומוראי', 3400, true], // Maras about 3,380 m, Moray about 3,500 m
];
const fmt = (n) => n.toLocaleString('en-US');

// the meter: five stops evenly on a rail; the large number is the height of the experience in the middle of the screen
const STOPS = [['בואנוס איירס', 25], ['לימה', 154], ['מאצ׳ו פיצ׳ו', 2430], ['העמק הקדוש', 2870], ['קוסקו', 3400]];
const METER = `<div class="alti" aria-hidden="true">
  <p class="alti-now"><span>25</span><small>מ׳</small></p>
  <div class="alti-scale"><div class="alti-rail"><i class="alti-fill"></i><i class="alti-dot"></i></div>
    <ol>${STOPS.map(([n, m], i) => `<li style="--i:${i}"${i === 0 ? ' class="here"' : ''}><b>${fmt(m)}</b> ${n}</li>`).join('')}</ol></div>
</div>`;

export default {
  images: {
    // approved at gate 1: a whole plate of ceviche instead of a soft close-up, and a couple dancing tango instead of seated buskers
    'peru-ceviche': { file: 'Ceviche de pescado (La Punta, Callao).jpg', w: 1280, replaces: 'peru-xp-3' },
    'peru-tango': { file: 'Tango Porteño.jpg', w: 1280, replaces: 'peru-xp-5' },
  },
  heads: [['למה היא ברשימה', 'למה לטוס הכי רחוק'], ['המקומות המטורפים', 'מגובה הים ועד 3,400 מטר'],
    ['המסלול המומלץ', 'המסלול בעלייה: מבואנוס איירס אל ההרים'], ['כמה זה עולה לזוג', 'החשבון לזוג, מהטנגו ועד הרכבת להר']],
  xpSizes: '(max-width: 760px) 100vw, (max-width: 1200px) 52vw, 620px',
  decorate(s) {
    // the experiences, re-stacked by altitude, each with its height in the margin
    s = s.replace(/<div class="xp">([\s\S]*?)<\/div>\s*(?=<div class="w-window|<h3 class="sec">)/, (all, inner) => {
      const cards = inner.match(/<article class="xcard">[\s\S]*?<\/article>/g) || [];
      const at = (c) => ALT.findIndex(([h]) => c.includes(`<h4>${h}</h4>`));
      if (cards.length !== ALT.length || cards.some((c) => at(c) < 0)) throw new Error('peru.mjs: the experiences changed; update ALT');
      const out = cards.sort((a, b) => at(a) - at(b)).map((c) => {
        const [, m, about] = ALT[at(c)];
        return c.replace('<article class="xcard">', `<article class="xcard"><p class="x-alt"><b>${about ? '<small>כ־</small>' : ''}${fmt(m)}</b> <span>מטר</span></p>`);
      });
      return `<div class="xp">${out.join('')}</div>`;
    });
    return METER + s;
  },
};
