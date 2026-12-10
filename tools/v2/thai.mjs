// v2 · Thailand, "on the water" (phase 5). Plug-in for tools/build.mjs; see tools/v2/china.mjs for the keys.
// Signature object: the water line, a thin ripple that parts the chapters instead of a plain rule (css/v2/thai.css).
// Places: a river, one sideways strip that stops at every card (js/v2/thai.js adds the buttons).
// The moment: on the way down, the world's colour turns from the city's gold to the sea's green (js/v2/thai.js).

const STRIP = '<div class="xp" data-strip tabindex="0" role="region" aria-label="המקומות, רצועה שגוללים לצדדים">';

export default {
  images: {
    'thai-dusk': { file: 'Bangkok - City skyline at sunset.JPG', w: 1920, replaces: 'thai-hero-2' },
    // the night half of the day -> night window (set below: the build reads that one by its own key)
    'thai-benjakitti': { file: 'Bangkok, Thailand, Benjakitti Park, 2024.jpg', w: 1600 },
    'thai-yaowarat': { file: 'Yaowarat at night (32455695783).jpg', w: 1280, replaces: 'thai-xp-0' },
    'thai-watarun': { file: 'Templo Wat Arun, Bangkok, Tailandia, 2013-08-22, DD 37.jpg', w: 1280, replaces: 'thai-xp-1' },
    'thai-elephant': { file: "Elephant d'Asie (Elephant nature park, Thaïlande).jpg", w: 1280, replaces: 'thai-xp-2' },
    'thai-samui': { file: 'Koh Samui, Island, Beach, Thailand.jpg', w: 1280, replaces: 'thai-xp-6' },
  },
  heads: [['למה היא ברשימה', 'למה תאילנד היא התשובה הבטוחה'], ['המקומות המטורפים', 'מבר על גג ועד לגונה בים'],
    ['המסלול המומלץ', 'מהעיר אל ההרים, ומשם אל הים'], ['כמה זה עולה לזוג', 'החשבון לזוג, עם ווילה מול המים']],
  xpSizes: '(max-width: 760px) 84vw, 520px',
  decorate: (s, { manifest }) => {
    if (!s.includes('<div class="xp">')) throw new Error('thai: the places were not found');
    s = s.replace('<div class="xp">', STRIP);
    // the night photo of the day -> night window: Bangkok at night over the water
    const m = manifest['thai-benjakitti'];
    if (m) {
      const night = /<img data-src="images\/thai-night\.jpg"[^>]*>/;
      if (!night.test(s)) throw new Error('thai: the night photo was not found');
      s = s.replace(night, `<img data-src="images/thai-benjakitti.jpg" data-srcset="${m.ws.map((x) => `images/w/thai-benjakitti-${x}.webp ${x}w`).join(', ')}" sizes="100vw" width="${m.w}" height="${m.h}" style="background-color:${m.c}" alt="" decoding="async">`);
    }
    return s;
  },
};
