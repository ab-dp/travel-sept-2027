// Sharper photos: every photo whose file is narrower than 1920px is fetched again from Wikimedia Commons
// at up to 1920px, when the original is larger and has exactly the same framing (same aspect ratio).
// Run `node tools/optimize-images.mjs` afterwards to rebuild the AVIF/WebP steps.
//   node tools/upsize-images.mjs [key...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMG = path.join(ROOT, 'images');
const UA = 'travel-page-builder/1.0 (personal, non-commercial)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 5) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.ok) return r;
    if (r.status === 429 || r.status >= 500) { await sleep(5000 * (i + 1)); continue; }
    throw new Error(r.status + ' ' + url);
  }
  throw new Error('gave up ' + url);
}

const manifest = JSON.parse(fs.readFileSync(path.join(IMG, 'manifest.json'), 'utf8'));
const credits = JSON.parse(fs.readFileSync(path.join(IMG, 'credits.json'), 'utf8'));
const only = process.argv.slice(2);
const keys = Object.keys(manifest).filter((k) => manifest[k].w < 1920 && (!only.length || only.includes(k)));

let done = 0;
for (const k of keys) {
  const c = credits[k];
  const file = c && c.page && decodeURIComponent(c.page.split('/wiki/')[1] || '');
  if (!file) { console.log(k, 'skip: no source page'); continue; }
  const cur = manifest[k];
  const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(file)}&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1920`;
  const j = await (await get(api)).json();
  const ii = Object.values(j.query.pages)[0].imageinfo?.[0];
  await sleep(1500);
  if (!ii) { console.log(k, 'skip: not found'); continue; }
  const tw = Math.min(1920, ii.width);
  if (tw < cur.w * 1.25) { console.log(k, `skip: original ${ii.width}px, have ${cur.w}px`); continue; }
  if (Math.abs(ii.width / ii.height - cur.w / cur.h) > 0.01 * (cur.w / cur.h)) { console.log(k, `skip: framing differs (${ii.width}x${ii.height} vs ${cur.w}x${cur.h})`); continue; }
  if (!/jpeg/.test(ii.mime)) { console.log(k, 'skip: ' + ii.mime); continue; }
  const url = ii.width > 1920 ? ii.thumburl : ii.url;
  const buf = Buffer.from(await (await get(url)).arrayBuffer());
  fs.writeFileSync(path.join(IMG, k + '.jpg'), buf);
  done++;
  console.log(k, `${cur.w} -> ${tw}px`);
  await sleep(2500);
}
console.log(`upsized ${done} of ${keys.length}`);
