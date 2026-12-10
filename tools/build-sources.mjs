// Builds sources.html (sources + photo credits) from travel_sept_2027.html and images/credits.json.
// Usage: node tools/build-sources.mjs (also called at the end of tools/build.mjs)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const src = fs.readFileSync(path.join(ROOT, 'travel_sept_2027.html'), 'utf8');
const cf = path.join(ROOT, 'images', 'credits.json');
const credits = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf, 'utf8')) : {};

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const sec = src.match(/<section class="block" id="sources"[^>]*>([\s\S]*?)<\/section>/);
if (!sec) throw new Error('#sources section not found in travel_sept_2027.html');
const body = sec[1];
const prose = (body.match(/<div class="prose">([\s\S]*?)<\/div>/) || [, ''])[1].trim();
const list = (body.match(/<ul class="sources">([\s\S]*?)<\/ul>/) || [, ''])[1].trim();
const heading = (body.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [, 'מה מבוסס ומה הערכה'])[1].trim();

const GROUPS = [
  ['china', 'סין'],
  ['korea', 'קוריאה'],
  ['thai', 'תאילנד'],
  ['japan', 'יפן'],
  ['peru', 'ארגנטינה ופרו'],
  ['taiwan', 'טייוואן'],
];

const entries = Object.entries(credits).filter(([k]) => fs.existsSync(path.join(ROOT, 'images', k + '.jpg')));
const groupHtml = [...GROUPS, ['', 'אחר']].map(([pre, he]) => {
  const items = entries.filter(([k]) => (pre ? k.startsWith(pre + '-') : !GROUPS.some(([p]) => k.startsWith(p + '-'))));
  if (!items.length) return '';
  return `
    <section class="grp" aria-labelledby="g-${pre || 'other'}">
      <h3 id="g-${pre || 'other'}">${he} <span class="n">${items.length}</span></h3>
      <ul class="cr">${items.map(([k, c]) => `
        <li>
          <img src="images/${k}.jpg" alt="" width="72" height="54" loading="lazy" decoding="async">
          <div>
            <a href="${esc(c.page)}" target="_blank" rel="noopener" dir="ltr">${esc((c.title || k).replace(/\.(jpe?g|png|tiff?)$/i, ''))}</a>
            <p dir="ltr">${esc(c.artist || 'Unknown')}${c.license ? ` · ${esc(c.license)}` : ''}</p>
          </div>
        </li>`).join('')}
      </ul>
    </section>`;
}).join('');

const html = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>מקורות וקרדיטים · ספטמבר 2027</title>
<meta name="color-scheme" content="dark">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Hebrew:wght@200;300&family=Noto+Sans+Hebrew:wght@400;500;700&display=swap" rel="stylesheet">
<style>
:root{--bg:#15110d;--ink:#f4eee4;--muted:#ab9f8f;--acc:#e2bd84;--line:rgba(244,238,228,.13)}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.7 "Noto Sans Hebrew",system-ui,sans-serif;overflow-x:hidden}
a{color:inherit}
.wrap{max-width:960px;margin:0 auto;padding:0 16px}
header{border-bottom:1px solid var(--line);padding:22px 0}
header .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.kicker{font:500 12px/1 "Noto Sans Hebrew",sans-serif;letter-spacing:.02em;color:var(--acc)}
.back{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border:1px solid var(--line);border-radius:999px;text-decoration:none;font-weight:500;transition:border-color .2s,color .2s}
.back:hover,.back:focus-visible{border-color:var(--acc);color:var(--acc)}
a:focus-visible{outline:2px solid var(--acc);outline-offset:3px}
h1{font-family:"IBM Plex Sans Hebrew",sans-serif;font-weight:200;font-size:clamp(32px,6vw,52px);line-height:1.15;margin:48px 0 12px}
h2{font-size:24px;margin:56px 0 14px}
.prose p{color:var(--muted);max-width:68ch;margin:0}
.sources{list-style:none;margin:20px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:0 28px}
.sources li{border-top:1px solid var(--line);padding:10px 0}
.sources a{text-decoration:none;overflow-wrap:anywhere}
.sources a:hover{color:var(--acc);text-decoration:underline}
.grp h3{font-size:18px;margin:36px 0 10px;display:flex;align-items:center;gap:10px}
.n{font:500 12px/1 "Noto Sans Hebrew",sans-serif;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:4px 8px}
.cr{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
.cr li{display:flex;gap:12px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px;min-width:0}
.cr img{width:72px;height:54px;object-fit:cover;border-radius:6px;flex:none;background:#111}
.cr div{min-width:0;text-align:left}
.cr a{display:block;font-size:14px;font-weight:500;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cr a:hover{color:var(--acc);text-decoration:underline}
.cr p{margin:2px 0 0;font:12px/1.4 "Noto Sans Hebrew",sans-serif;color:var(--muted);overflow-wrap:anywhere}
.note{color:var(--muted);font-size:14px}
footer{border-top:1px solid var(--line);margin-top:64px;padding:28px 0 40px}
@media (max-width:420px){.sources,.cr{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<body>
<header>
  <div class="wrap">
    <span class="kicker">ספטמבר 2027 · מקורות</span>
    <a class="back" href="index.html">← חזרה לאתר</a>
  </div>
</header>
<main class="wrap">
  <h1>מקורות וקרדיטים</h1>
  <h2>${heading}</h2>
  <div class="prose"><p>${prose.replace(/^<p>|<\/p>$/g, '')}</p></div>
  <h2>מקורות</h2>
  <ul class="sources">
      ${list}
  </ul>
  <h2>קרדיטים לתמונות</h2>
  <p class="note">כל התמונות מ־Wikimedia Commons, לפי הרישיון של כל צלם.</p>
  ${groupHtml}
</main>
<footer>
  <div class="wrap"><a class="back" href="index.html">← חזרה לאתר</a></div>
</footer>
</body>
</html>
`;

fs.writeFileSync(path.join(ROOT, 'sources.html'), html);
console.log('sources.html written', entries.length, 'credits');
