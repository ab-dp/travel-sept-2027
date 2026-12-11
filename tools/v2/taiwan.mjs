// v2 · Taiwan, "night market" (phase 5). Plug-in for tools/build.mjs; see tools/v2/china.mjs for the keys.
// Signature object: lanterns, a string of lights at the side of the screen that light one by one as you read
// on (js/v2/taiwan.js). Places: an alley, stall after stall in one row. A short world on purpose.
// The moment: at the end, "add it to Korea or to Thailand", with a door to each.

const STRIP = '<div class="xp" data-strip tabindex="0" role="region" aria-label="המקומות, רצועה שגוללים לצדדים">';

export default {
  // the photo inside the letters of the name: Taipei 101 against the evening sky, bright and warm
  fill: 'taiwan-hero-2',
  images: {
    // the opening is Jiufen's lantern stairs at night: the camera walks into the alley, the lanterns light up
    'taiwan-jiufen': { file: 'Jiufen at night lantern glow.jpg', w: 1920, replaces: 'taiwan-hero-0' },
    // the night market of Raohe, in the window before the route
    'taiwan-raohe': { file: 'Raohe Night Market 2022.jpg', w: 1920, replaces: 'taiwan-hero-1' },
    'taiwan-beitou': { file: 'Thermal Valley in Beitou.jpg', w: 1280, replaces: 'taiwan-xp-2' },
    'taiwan-xinyi': { file: 'Xinyi Taipei 2016 panorama.jpg', w: 1280, replaces: 'taiwan-xp-3' },
  },
  live: { img: 'taiwan-jiufen', atmo: 'steam', amount: 0.45, color: '#f6e6d4' },
  heads: [['למה היא ברשימה', 'למה להוסיף את טייוואן'], ['המקומות המטורפים', 'דוכן אחרי דוכן']],
  xpSizes: '(max-width: 760px) 78vw, (max-width: 1000px) 45vw, 300px',
  decorate: (s, { pic, key }) => {
    if (!s.includes('<div class="xp">')) throw new Error('taiwan: the places were not found');
    s = s.replace('<div class="xp">', STRIP);
    const door = (id, he, rank) => `<a class="tw-door" href="#${id}" data-go="${id}">${pic(key(id + '-hero-0', id + '-hero-0'), { sizes: '(max-width: 760px) 100vw, 50vw' })}<span class="tw-door-t"><small>מקום ${rank}</small><strong>${he}</strong><span>ועוד 3-4 לילות בטייוואן <span aria-hidden="true">←</span></span></span></a>`;
    const join = `
    <section class="tw-join" aria-labelledby="tw-join-h">
      <h3 class="sec" id="tw-join-h">צרפו אותה לקוריאה או לתאילנד</h3>
      <p class="prose">בספטמבר טייוואן לא עומדת לבד. היא נכנסת כ־3-4 לילות בסוף אחד משני המסלולים האלה, בטיסה קצרה מסיאול או מבנגקוק.</p>
      <div class="tw-doors">${door('korea', 'דרום קוריאה', 2)}${door('thai', 'תאילנד', 3)}</div>
    </section>`;
    // after the challenge, the last thing in the world (inside its .wrap, which closes the section)
    if (!/<\/div>\s*$/.test(s)) throw new Error('taiwan: the end of the world was not found');
    return s.replace(/<\/div>\s*$/, join + '\n  </div>\n');
  },
};
