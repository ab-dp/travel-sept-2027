// Downloads real photos from Wikimedia Commons for every place in the source page.
// Usage: node tools/fetch-images.mjs   (writes images/*.jpg + images/credits.json)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const SRC = path.join(ROOT, 'travel_sept_2027.html');
const OUT = path.join(ROOT, 'images');
fs.mkdirSync(OUT, { recursive: true });
const UA = 'travel-page-builder/1.0 (personal, non-commercial)';

const html = fs.readFileSync(SRC, 'utf8');
const jobs = [];

// hero + atmosphere shots per destination (several, used in the world intro)
const HERO = {
  china: ['Zhangjiajie National Forest Park mist', 'Chongqing skyline night Yangtze', 'Shanghai Yu Garden'],
  korea: ['Seoul Gyeongbokgung Palace', 'Seoraksan autumn', 'Bukchon Hanok Village'],
  thai: ['Phi Phi Islands Maya Bay', 'Chiang Mai Wat Phra That Doi Suthep', 'Bangkok skyline night'],
  japan: ['Kyoto Fushimi Inari torii', 'Mount Fuji Lake Kawaguchi', 'Shinjuku night street'],
  peru: ['Machu Picchu panorama', 'Perito Moreno Glacier', 'Rainbow Mountain Vinicunca'],
  taiwan: ['Taroko Gorge', 'Sun Moon Lake Taiwan', 'Taipei 101 skyline'],
};
for (const [id, qs] of Object.entries(HERO)) qs.forEach((q, i) => jobs.push({ key: `${id}-hero-${i}`, q, w: 1920 }));

// day -> night pairs for the city worlds (scroll-scrubbed window)
const DAYNIGHT = {
  china: ['Shanghai Pudong skyline day', 'Shanghai Bund night skyline'],
  korea: ['Seoul skyline Namsan Tower day', 'Seoul skyline night'],
  thai: ['Bangkok Chao Phraya River skyline daytime', 'Bangkok skyline night'],
  japan: ['Shinjuku skyscrapers blue sky', 'Tokyo skyline night'],
  taiwan: ['Taipei 101 skyline day', 'Taipei night skyline'],
};
for (const [id, [d, n]] of Object.entries(DAYNIGHT)) {
  jobs.push({ key: `${id}-day`, q: d, w: 1920 });
  jobs.push({ key: `${id}-night`, q: n, w: 1920 });
}

// per-place photos, in document order, keyed by destination section
const secRe = /<section class="dest" id="(\w+)"[\s\S]*?<\/section>/g;
let m;
while ((m = secRe.exec(html))) {
  const id = m[1];
  let i = 0;
  for (const a of m[0].matchAll(/class="ph" href="[^"]*?[?&]q=([^"&]+)/g)) {
    jobs.push({ key: `${id}-xp-${i++}`, q: decodeURIComponent(a[1].replace(/\+/g, ' ')), w: 1280 });
  }
}

const OVERRIDE = { 'china-xp-3': 'Wulong Karst National Geology Park', 'thai-xp-2': 'Elephant Nature Park Chiang Mai', 'thai-xp-3': 'Wat Rong Khun Chiang Rai', 'thai-xp-6': 'Koh Samui beach resort', 'japan-xp-4': 'Lake Toya Hokkaido', 'japan-xp-5': 'Kenrokuen garden Kanazawa' };
for (const j of jobs) if (OVERRIDE[j.key]) j.q = OVERRIDE[j.key];
const credits = fs.existsSync(path.join(OUT, 'credits.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'credits.json'), 'utf8')) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function search(q, w) {
  // try the full query, then progressively shorter ones
  const words = q.split(/\s+/);
  for (let n = words.length; n >= 2; n--) {
    const s = words.slice(0, n).join(' ');
    const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(s + ' filetype:bitmap')}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=${w}`;
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    const t = await r.text(); if (!t.startsWith('{')) { console.log('  rate-limited, waiting'); await sleep(30000); n++; continue; } const j = JSON.parse(t);
    const pages = Object.values(j?.query?.pages || {}).sort((a, b) => a.index - b.index);
    const pick = pages.find((p) => {
      const ii = p.imageinfo?.[0];
      return ii && ii.mime === 'image/jpeg' && ii.width >= 1200 && ii.width / ii.height >= 1.2 && ii.width / ii.height <= 2.4;
    });
    if (pick) return pick;
    await sleep(300);
  }
  return null;
}

for (const job of jobs) {
  const file = path.join(OUT, job.key + '.jpg');
  if (fs.existsSync(file) && credits[job.key]) continue;
  try {
    const p = await search(job.q, job.w);
    if (!p) { console.log('MISS', job.key, job.q); continue; }
    const ii = p.imageinfo[0];
    const img = await fetch(ii.thumburl, { headers: { 'User-Agent': UA } });
    if (img.status === 429) { await sleep(30000); } if (!img.ok) { console.log('FAIL', job.key, img.status); continue; }
    fs.writeFileSync(file, Buffer.from(await img.arrayBuffer()));
    const md = ii.extmetadata || {};
    credits[job.key] = {
      q: job.q,
      title: p.title.replace(/^File:/, ''),
      page: ii.descriptionurl,
      artist: (md.Artist?.value || '').replace(/<[^>]+>/g, '').trim().slice(0, 80),
      license: md.LicenseShortName?.value || '',
    };
    console.log('OK  ', job.key, '<-', p.title);
  } catch (e) {
    console.log('ERR ', job.key, e.message);
  }
  await sleep(2500);
}
fs.writeFileSync(path.join(OUT, 'credits.json'), JSON.stringify(credits, null, 1));
console.log('done', Object.keys(credits).length, 'of', jobs.length);
