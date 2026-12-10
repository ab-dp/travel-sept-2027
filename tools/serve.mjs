// Tiny static server for local preview: node tools/serve.mjs  ->  http://127.0.0.1:5174 (PORT=xxxx to change)
// Text files are gzip-compressed like on GitHub Pages, so local mobile-performance numbers are realistic.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const PORT = +process.env.PORT || 5174;
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.json': 'application/json' };
http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const type = T[path.extname(f)] || 'application/octet-stream';
  const head = { 'Content-Type': type, 'Cache-Control': 'no-store' };
  if (/text|javascript|json|svg/.test(type) && /gzip/.test(q.headers['accept-encoding'] || '')) {
    head['Content-Encoding'] = 'gzip';
    r.writeHead(200, head);
    fs.createReadStream(f).pipe(zlib.createGzip()).pipe(r);
  } else {
    r.writeHead(200, head);
    fs.createReadStream(f).pipe(r);
  }
}).listen(PORT, '127.0.0.1', () => console.log('http://127.0.0.1:' + PORT));
