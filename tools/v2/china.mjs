// v2 · China, "ink and mist" (phase 4). One world's plug-in for tools/build.mjs and tools/fetch-v2-images.mjs.
// Every key is optional:
//   images   v2 photos from Wikimedia Commons: key -> { file, w, replaces }. The v2 build shows them in place of "replaces".
//   heads    chapter headings in the world's own voice: [heading in travel_sept_2027.html, v2 heading]
//   xpSizes  the sizes attribute of the experience photos, when the world's layout is not the default two columns
//   rankMark html put before the rank line of the opening
//   decorate(s, kit)  last changes to the world's v2 markup (after the headings, before the source marks);
//            kit = { pic, key, has, manifest, depthOf, v2key, w }
//   fill     the photo inside the letters of the name (default: the second opening photo)
//   live     shallow-merged over the world's "live" in data/destinations.json, on the page
// A world's own script, js/v2/<id>.js, is added after js/v2.js on its own.
//   head     html added to <head> of the page;  bodyStart  html added right after <body>
// The world's look lives in css/v2/<id>.css, which the build adds to css/bundle.css on its own.

// the signature object: a square cinnabar seal (lab/identity.css), in three places only
const SEAL = (sm) => `<span class="seal${sm ? ' sm' : ''}" aria-hidden="true">中国</span>`;

export default {
  // the photo inside the letters of the name: a bright day view (a night photo made the letters muddy)
  fill: 'china-hero-0',
  images: {
    'china-mist': { file: 'Zhangjiajie National Forest Park 张家界国家森林公园, Hunan, 2023 (52669865292).jpg', w: 1920, replaces: 'china-hero-0' },
    'china-hongyadong': { file: '重庆洪崖洞.jpg', w: 1920, replaces: 'china-hero-1' },
    'china-tianmen': { file: 'Tianmen Mountain Heaven Gate arch Zhangjiajie.jpg', w: 1280, replaces: 'china-xp-1' },
    'china-bund': { file: 'Shanghai Bund-20150516-RM-173803.jpg', w: 1280, replaces: 'china-xp-7' },
  },
  heads: [['למה היא בראש הרשימה', 'למה סין בראש הרשימה'], ['המקומות המטורפים', 'שמונה נופים שנראים כמו ציור בדיו'],
    ['המסלול המומלץ', 'ארבעה בסיסים, מצ׳נגדו עד שנגחאי'], ['כמה זה עולה לזוג', 'החשבון לזוג: יוקרה במחיר של מלון רגיל']],
  xpSizes: '(max-width: 760px) 74vw, (max-width: 1000px) 45vw, 300px',
  rankMark: SEAL(true),
  decorate: (s) => s
    .replace('<div><dt>כניסה</dt>', `<div class="has-seal"><dt>כניסה ${SEAL(true)}</dt>`)
    .replace(/(<tr class="tot"><td>סה״כ)(<\/td>)/, `$1${SEAL(false)}$2`),
  // the seal is set in a Chinese serif, for these two characters only, with a rough ink edge
  head: `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@700&text=${encodeURIComponent('中国')}&display=swap" media="print" onload="this.media='all'">`,
  bodyStart: '\n<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="ink"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter></svg>',
};
