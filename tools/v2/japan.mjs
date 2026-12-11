// v2 · Japan, "ma, the space between" (phase 5). One world's plug-in for tools/build.mjs (fields: see tools/v2/china.mjs).
// The only light world: washi paper, sumi ink, one red. Heebo 800 for headings, Rubik for text.
// Signature object: the round red hanko stamp (lab/identity.css), on the rank line and on the total only.
// The moment: each experience photo is uncovered by a paper screen sliding aside as it comes into view (css/v2/japan.css).

const HANKO = (sm) => `<span class="hanko${sm ? ' sm' : ''}" aria-hidden="true">旅</span>`;

export default {
  images: {
    // the day half of the Tokyo day/night window: Shibuya crossing instead of an office block (approved at gate 1)
    'japan-shibuya': { file: 'Shibuya Scramble Crossing 14-09-2024.jpg', w: 1920, replaces: 'japan-day' },
  },
  heads: [['למה היא ברשימה', 'למה יפן, למרות המחיר'], ['המקומות המטורפים', 'שבעה מקומות, בלי למהר'],
    ['המסלול המומלץ', 'טוקיו, הוקאידו, קנאזאווה, וחזרה לטוקיו'], ['כמה זה עולה לזוג', 'יפן יקרה. כך זה מתחלק']],
  // one large photo per experience, about two thirds of the reading width
  xpSizes: '(max-width: 760px) 100vw, (max-width: 1200px) 62vw, 760px',
  rankMark: HANKO(true),
  decorate: (s) => s.replace(/(<tr class="tot"><td>סה״כ)(<\/td>)/, `$1${HANKO(false)}$2`),
  // the hanko's one character, in a Japanese serif, downloaded alone
  head: `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@700&text=${encodeURIComponent('旅')}&display=swap" media="print" onload="this.media='all'">`,
};
