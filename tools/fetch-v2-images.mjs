// Downloads the v2 photos (new keys, so the live site's photos stay as they are until launch) from Wikimedia Commons
// and records title, page, artist and licence in images/credits.json.
// Usage: node tools/fetch-v2-images.mjs   then node tools/optimize-images.mjs and node tools/depth.mjs <key>
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const OUT = path.join(ROOT, 'images');
const UA = 'travel-page-builder/1.0 (personal, non-commercial)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// key -> [Commons file title, width]. The v2 build swaps them in for the key named in "replaces".
export const V2_IMAGES = {
  'china-mist': { file: 'Zhangjiajie National Forest Park 张家界国家森林公园, Hunan, 2023 (52669865292).jpg', w: 1920, replaces: 'china-hero-0' },
  'china-hongyadong': { file: '重庆洪崖洞.jpg', w: 1920, replaces: 'china-hero-1' },
  'china-tianmen': { file: 'Tianmen Mountain Heaven Gate arch Zhangjiajie.jpg', w: 1280, replaces: 'china-xp-1' },
  'china-bund': { file: 'Shanghai Bund-20150516-RM-173803.jpg', w: 1280, replaces: 'china-xp-7' },
};

async function get(url, tries = 5) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.ok) return r;
    if (r.status === 429 || r.status >= 500) { await sleep(4000 * (i + 1)); continue; }
    throw new Error(r.status + ' ' + url);
  }
  throw new Error('gave up ' + url);
}

const strip = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('fetch-v2-images.mjs')) {
  const cf = path.join(OUT, 'credits.json');
  const credits = JSON.parse(fs.readFileSync(cf, 'utf8'));
  for (const [key, o] of Object.entries(V2_IMAGES)) {
    const jpg = path.join(OUT, key + '.jpg');
    if (fs.existsSync(jpg) && credits[key]) { console.log('have', key); continue; }
    const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent('File:' + o.file)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=${o.w}`;
    const j = await (await get(api)).json();
    const page = Object.values(j.query.pages)[0];
    const ii = page.imageinfo[0], m = ii.extmetadata;
    await sleep(4000);
    const buf = Buffer.from(await (await get(ii.thumburl)).arrayBuffer());
    fs.writeFileSync(jpg, buf);
    credits[key] = {
      q: o.file, title: o.file, page: ii.descriptionurl,
      artist: strip(m.Artist?.value), license: strip(m.LicenseShortName?.value),
    };
    console.log(key, (buf.length / 1024).toFixed(0) + 'KB', credits[key].license, credits[key].artist);
    await sleep(4000);
  }
  fs.writeFileSync(cf, JSON.stringify(credits, null, 1));
}
