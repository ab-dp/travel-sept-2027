// Responsive image variants: images/<key>.jpg -> images/w/<key>-<width>.avif / .webp, plus images/manifest.json
// with the original size of every image (used for width/height attributes and srcset).
// Needs ffmpeg and ffprobe on PATH (libwebp + libaom-av1). Skips variants that already exist.
// Usage: node tools/optimize-images.mjs [--force]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const IMG = path.join(ROOT, 'images');
const OUT = path.join(IMG, 'w');
const force = process.argv.includes('--force');
const STEPS = [640, 1280, 1920];

fs.mkdirSync(OUT, { recursive: true });

function probe(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', file]).toString().trim();
  const [w, h] = out.split('x').map(Number);
  return { w, h };
}

function ffArgs(j) {
  const args = ['-v', 'error', '-y', '-i', j.src, '-vf', `scale=${j.width}:-2:flags=lanczos`];
  if (j.fmt === 'webp') args.push('-c:v', 'libwebp', '-quality', '62', '-compression_level', '6');
  else args.push('-c:v', 'libaom-av1', '-still-picture', '1', '-crf', '42', '-cpu-used', '6', '-pix_fmt', 'yuv420p');
  args.push('-frames:v', '1', j.dst);
  return args;
}

const manifest = {};
const jobs = [];
for (const f of fs.readdirSync(IMG).filter((x) => x.endsWith('.jpg'))) {
  const key = f.slice(0, -4);
  const src = path.join(IMG, f);
  const { w, h } = probe(src);
  // every step below the original width, plus the original itself (capped at 1920)
  const ws = STEPS.filter((x) => x < w);
  const top = Math.min(w, 1920);
  if (!ws.includes(top)) ws.push(top);
  manifest[key] = { w, h, ws: ws.sort((a, b) => a - b) };
  for (const width of manifest[key].ws) for (const fmt of ['avif', 'webp']) {
    const dst = path.join(OUT, `${key}-${width}.${fmt}`);
    if (force || !fs.existsSync(dst)) jobs.push({ src, dst, width, fmt });
  }
}

const total = jobs.length;
console.log(Object.keys(manifest).length, 'images,', total, 'variants to encode');
const N = Math.max(2, Math.min(6, os.cpus().length - 1));
let i = 0, active = 0, done = 0, failed = 0;
await new Promise((resolve) => {
  const next = () => {
    if (i >= total && !active) return resolve();
    while (active < N && i < total) {
      const j = jobs[i++];
      active++;
      spawn('ffmpeg', ffArgs(j), { stdio: ['ignore', 'ignore', 'inherit'] }).on('close', (code) => {
        active--; done++;
        if (code) { failed++; console.error('failed', j.dst); }
        if (done % 25 === 0) console.log(done + '/' + total);
        next();
      });
    }
  };
  next();
});
fs.writeFileSync(path.join(IMG, 'manifest.json'), JSON.stringify(manifest) + '\n');
console.log('done:', done - failed, 'encoded,', failed, 'failed; manifest written');
if (failed) process.exitCode = 1;
