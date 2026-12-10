// Depth maps for the live images: images/<key>.jpg -> images/depth/<key>.webp (near = bright, long side 512px;
// red = depth for the parallax, green = a soft copy for the atmosphere layers).
// Runs Depth Anything V2 Small (onnx-community/depth-anything-v2-small, Apache-2.0, fp32) locally through
// @huggingface/transformers. The model (~99MB) downloads once into .cache/ (git-ignored). The maps are committed to git,
// so this only runs again when an opening image changes.
// Usage: node tools/depth.mjs [key ...] [--force]     (no keys = every hero, day and night image)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pipeline, env, RawImage } from '@huggingface/transformers';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMG = path.join(ROOT, 'images');
const OUT = path.join(IMG, 'depth');
const SIZE = 512;
const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.filter((a) => !a.startsWith('--'));

env.cacheDir = path.join(ROOT, '.cache');
fs.mkdirSync(OUT, { recursive: true });

const keys = only.length ? only : fs.readdirSync(IMG)
  .filter((f) => /-(hero-\d+|day|night)\.jpg$/.test(f))
  .map((f) => f.slice(0, -4));
const todo = keys.filter((k) => force || !fs.existsSync(path.join(OUT, k + '.webp')));
if (!todo.length) { console.log('all depth maps exist (use --force to redo)'); process.exit(0); }

const estimate = await pipeline('depth-estimation', 'onnx-community/depth-anything-v2-small', { dtype: 'fp32' });

// Stretch the useful range: ignore the extreme 1% on each side (sky noise, a single close leaf).
function normalize(px) {
  const hist = new Uint32Array(256);
  for (const v of px) hist[v]++;
  const cut = px.length * 0.01;
  let lo = 0, hi = 255, acc = 0;
  for (; lo < 255 && (acc += hist[lo]) < cut; lo++);
  for (acc = 0; hi > 0 && (acc += hist[hi]) < cut; hi--);
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < px.length; i++) px[i] = Math.max(0, Math.min(255, Math.round(((px[i] - lo) / span) * 255)));
}

// Separable max filter: near objects grow by r px, so at a depth edge the shader stretches the background
// behind the object instead of the object's own outline. This is what keeps edges from looking like rubber.
function dilate(px, w, h, r) {
  const tmp = new Uint8Array(px.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = 0;
    for (let k = -r; k <= r; k++) { const xx = Math.min(w - 1, Math.max(0, x + k)); m = Math.max(m, px[y * w + xx]); }
    tmp[y * w + x] = m;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = 0;
    for (let k = -r; k <= r; k++) { const yy = Math.min(h - 1, Math.max(0, y + k)); m = Math.max(m, tmp[yy * w + x]); }
    px[y * w + x] = m;
  }
}

// Separable box blur, run twice (close to a Gaussian): softens the steps the dilation leaves.
function blur(px, w, h, r) {
  const tmp = new Float32Array(px.length);
  const n = 2 * r + 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += px[y * w + Math.min(w - 1, Math.max(0, x + k))];
      tmp[y * w + x] = s / n;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += tmp[Math.min(h - 1, Math.max(0, y + k)) * w + x];
      px[y * w + x] = Math.round(s / n);
    }
  }
}

for (const key of todo) {
  const t = Date.now();
  const image = await RawImage.read(path.join(IMG, key + '.jpg'));
  const { depth } = await estimate(image);
  const scale = SIZE / Math.max(depth.width, depth.height);
  const w = Math.round(depth.width * scale), h = Math.round(depth.height * scale);
  const px = new Uint8Array(await sharp(Buffer.from(depth.data), { raw: { width: depth.width, height: depth.height, channels: 1 } })
    .resize(w, h, { kernel: 'lanczos3' }).extractChannel(0).raw().toBuffer());
  if (px.length !== w * h) throw new Error(key + ': expected one channel');
  normalize(px);
  dilate(px, w, h, 3);
  blur(px, w, h, 2);
  // green = the same depth, much softer: the atmosphere layers use it, so fog and cloud fade out gradually
  // around near objects instead of drawing their outline
  const soft = Uint8Array.from(px);
  dilate(soft, w, h, 6);
  blur(soft, w, h, 12);
  const rgb = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) { rgb[i * 3] = px[i]; rgb[i * 3 + 1] = soft[i]; rgb[i * 3 + 2] = px[i]; }
  // lossless: lossy WebP mixes the colour channels, which would blend the two maps
  const file = path.join(OUT, key + '.webp');
  await sharp(rgb, { raw: { width: w, height: h, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(file);
  console.log(key, `${w}x${h}`, Math.round(fs.statSync(file).size / 1024) + 'KB', ((Date.now() - t) / 1000).toFixed(1) + 's');
}
