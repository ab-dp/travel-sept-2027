// v2 · Korea, "Seoul after midnight" (phase 5). Plug-in for tools/build.mjs; see tools/v2/china.mjs for the keys.
// Signature object: the neon sign, in two places only: the country's name (css/v2/base.css, lit once by js/v2.js)
// and the night out in Hongdae, the one night chapter among the places.
// Places: a wall of signs, a dense grid of tiles in different sizes (css/v2/korea.css).

export default {
  images: {
    // the opening is the hanok lane of Bukchon at blue hour: the camera walks into the street, the sign lights up.
    // The palace, which opened the world until now, moves to the window before the route.
    'korea-hero-2': { replaces: 'korea-hero-0' },
    'korea-hero-0': { replaces: 'korea-hero-2' },
    // the day half of the day -> night window: a clear day over the Han, instead of a hazy 1998 photo
    'korea-han': { file: 'Han River Seoul skyline Pixabay 1214950.jpg', w: 1600, replaces: 'korea-day' },
  },
  live: { img: 'korea-hero-2', atmo: 'lights', amount: 0.55, color: '#ffd9a8' },
  heads: [['למה היא ברשימה', 'למה סיאול לא הולכת לישון'], ['המקומות המטורפים', 'מהארמון ועד האי הגעשי'],
    ['המסלול המומלץ', 'סיאול, גיונג׳ו, בוסאן, ג׳ג׳ו: ארבע תחנות'], ['כמה זה עולה לזוג', 'החשבון לזוג, כולל הברביקיו']],
  // every tile but the palace; decorate() gives the palace its own (css/v2/korea.css: 4 of 6 columns, full width below 1000px).
  // On phones the small signs are 96px thumbnails.
  xpSizes: '(max-width: 760px) 96px, (max-width: 1000px) 50vw, 400px',
  decorate: (s) => {
    // the palace is the big sign
    const first = s.indexOf('<article class="xcard">');
    if (first < 0) throw new Error('korea: the places were not found');
    const end = s.indexOf('</article>', first);
    s = s.slice(0, first) + s.slice(first, end).split('sizes="(max-width: 760px) 96px, (max-width: 1000px) 50vw, 400px"').join('sizes="(max-width: 1000px) 100vw, 860px"') + s.slice(end);
    // the night out is the one tile lit as a sign
    const night = '<h4>לילה בהונגדה ובאיטהוון</h4>';
    if (!s.includes(night)) throw new Error('korea: the night tile was not found');
    s = s.replace(night, '<h4 class="neon">לילה בהונגדה ובאיטהוון</h4>').replace(/<article class="xcard">(?=(?:(?!<\/article>)[\s\S])*class="neon")/, '<article class="xcard is-night">');
    // the lava tube: Commons has no clear photo of it (phase 3), so it is a sign with words only
    const cave = /<article class="xcard"><div class="x-img">(?:(?!<\/article>)[\s\S])*?<\/div><div class="x-body">((?:(?!<\/article>)[\s\S])*?מערת הלבה)/;
    if (!cave.test(s)) throw new Error('korea: the lava tube tile was not found');
    return s.replace(cave, '<article class="xcard is-text"><div class="x-body">$1');
  },
};
