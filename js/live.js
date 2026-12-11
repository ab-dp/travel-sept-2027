// Live images: one WebGL canvas that gives the active photo depth.
// The canvas moves to whichever host is active (there is never more than one), reads the photo straight from the
// host's <img>, and moves it by its depth map (images/depth/<key>.webp, made by tools/depth.mjs): toward the mouse on
// desktop, with the scroll, and as a slow "breath" on touch screens. Live.push() is the camera move into the picture
// used for entering a world. Each world adds one atmosphere layer (fog, cloud, steam, ripple, city lights), set in
// data/destinations.json under "live".
// Without WebGL the host keeps its plain photo with one slow zoom (.live-static). With reduced motion nothing moves:
// no canvas is created and the photo stays still.
// API: Live.attach(host, cfg) -> Promise, Live.push(to = 1, ms = 650) -> Promise, Live.detach(), Live.supported
(() => {
  'use strict';

  const OVERSCAN = 1.06;     // the photo is drawn 6% larger, so parallax never shows its edge (css/v2/live.css matches)
  const MAX_DPR = 1.5;
  const ATMO = { none: 0, fog: 1, cloud: 2, steam: 3, ripple: 4, lights: 5 };
  const DEFAULTS = { strength: 0.025, focus: 0.35, atmo: 'none', amount: 0.5, color: '#ffffff', water: 0.65 };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uImg;
uniform sampler2D uDepth;
uniform vec2 uCover;    // share of the photo the host shows on each axis, divided by the overscan
uniform vec2 uPan;      // shift of the visible window from the photo's centre (the photo's object-position)
uniform vec2 uOff;      // parallax offset at depth 1, in photo units
uniform vec2 uCenter;   // where the camera pushes toward, in screen units
uniform float uFocus;   // the depth that stays still
uniform float uPush;    // 0 = at rest, 1 = fully inside
uniform float uTime;
uniform int uAtmo;
uniform float uAmt;
uniform vec3 uColor;
uniform float uWater;   // screen height (0 top, 1 bottom) where water starts, for the ripple

vec2 toImg(vec2 s) { return clamp((s - 0.5) * uCover + 0.5 + uPan, 0.001, 0.999); }

// Where screen point s finds the layer at depth h: near layers move more than far ones, both for the parallax
// and for the camera push (which closes in on near layers faster, so the picture opens up as you enter it).
vec2 layerUv(vec2 s, float h) {
  vec2 p = s + uOff * (h - uFocus) / uCover;
  p = uCenter + (p - uCenter) * (1.0 - uPush * (0.12 + 0.09 * h));
  return toImg(p);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
  // Search the depth layers from near to far; the first one whose surface reaches the ray is what this pixel sees.
  // Near things then cover far things the way they would through a window.
  float prevH = 1.0, prevF = -1.0;
  float h = 0.0;
  vec2 q = layerUv(vUv, 0.0);
  for (int i = 0; i <= STEPS; i++) {
    float layer = 1.0 - float(i) / float(STEPS);
    vec2 p = layerUv(vUv, layer);
    float f = texture2D(uDepth, p).r - layer;
    if (f >= 0.0) {
      // refine between the last two layers for a smooth surface
      float t = i == 0 ? 0.0 : f / max(f - prevF, 1e-4);
      h = mix(layer, prevH, t);
      q = layerUv(vUv, h);
      break;
    }
    prevH = layer; prevF = f;
  }

  if (uAtmo == 4) {
    // ripple: small moving refraction in the water below the water line
    float w = smoothstep(uWater, uWater + 0.1, vUv.y) * uAmt;
    q.x += (noise(vec2(q.y * 90.0, uTime * 0.7)) - 0.5) * 0.005 * w;
    q.y += sin(q.y * 160.0 + uTime * 1.4) * 0.0012 * w;
  }

  vec3 col = texture2D(uImg, q).rgb;
  float soft = texture2D(uDepth, q).g;   // blurred depth: haze fades out gradually around near objects

  if (uAtmo == 1) {
    // fog: drifts only through the far valleys. Both the sharp depth (h) and the blurred one (soft) must be far,
    // so the near and middle pillars stay clean and the haze thins out gradually around their edges.
    float far = 1.0 - smoothstep(0.05, 0.24, max(soft, h));
    float n = fbm(q * vec2(2.2, 4.5) + vec2(uTime * 0.016, h * 2.0));
    col = mix(col, uColor, far * smoothstep(0.42, 0.85, n) * uAmt);
  } else if (uAtmo == 2) {
    // cloud: slow, soft cloud passing over the far layer only
    float far = 1.0 - smoothstep(0.06, 0.3, soft);
    float n = fbm(q * vec2(1.5, 3.2) + vec2(uTime * 0.012, 0.0));
    col = mix(col, uColor, far * smoothstep(0.45, 0.9, n) * uAmt);
  } else if (uAtmo == 3) {
    // steam: rises from the lit areas just below each pixel
    float lit = smoothstep(0.5, 0.85, luma(texture2D(uImg, q + vec2(0.0, 0.035)).rgb));
    float n = fbm(q * vec2(7.0, 3.5) + vec2(0.0, uTime * 0.09));
    col = mix(col, uColor, lit * smoothstep(0.5, 0.85, n) * 0.6 * uAmt);
  } else if (uAtmo == 5) {
    // city lights: the bright, far points shimmer slightly
    float lit = smoothstep(0.7, 0.95, luma(col)) * (1.0 - smoothstep(0.4, 0.75, soft));
    float n = noise(q * vec2(260.0, 190.0) + uTime * 0.6);
    col *= 1.0 + (n - 0.5) * 0.7 * lit * uAmt;
    col = mix(col, col * uColor * 1.15, lit * 0.25 * uAmt);
  }

  gl_FragColor = vec4(col, 1.0);
}`;

  const supported = (() => {
    try { return !!document.createElement('canvas').getContext('webgl'); } catch { return false; }
  })();

  let canvas = null, gl = null, prog = null, U = {};
  let broken = false;        // WebGL missing or the shader failed: every host keeps its plain photo
  const cache = new Map();   // depth url + photo file -> { img, depth } textures, newest last; at most 8 (six gate cards + a world)
  const loading = new Map(); // same key -> promise, so one photo is never uploaded twice at once
  const S = {
    host: null, cfg: null, key: null, size: null, token: 0,
    visible: false, raf: 0, last: 0, time: 0, active: 0,
    off: [0, 0], target: [0, 0], pointerSeen: false,
    push: 0, anim: null,
  };

  function hexToRgb(hex) {
    const n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function setup() {
    try {
      canvas = document.createElement('canvas');
      canvas.className = 'live-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
      if (!gl) throw new Error('no WebGL');
      // fewer depth layers on touch screens: phone GPUs pay for every pixel at a high pixel ratio
      const steps = finePointer.matches ? 20 : 12;
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG.replaceAll('STEPS', String(steps))));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch {
      broken = true;
      canvas = gl = prog = null;
      return false;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uImg', 'uDepth', 'uCover', 'uPan', 'uOff', 'uCenter', 'uFocus', 'uPush', 'uTime', 'uAtmo', 'uAmt', 'uColor', 'uWater']) U[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(U.uImg, 0);
    gl.uniform1i(U.uDepth, 1);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      stop();
      settle();
      cache.clear();
      loading.clear();
      if (S.host) S.host.classList.remove('live-on');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      const { host, cfg } = S;
      release();
      canvas.remove();
      canvas = gl = prog = null;
      if (host && setup()) attach(host, cfg);
    });
    return true;
  }

  // New textures are made on unit 2, so units 0 and 1 (the photo on screen and its depth) are never disturbed.
  function texture(source) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  function loadImage(src) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    return img.decode().then(() => img);
  }

  // The same place can be shown from two files (a small one on a gate card, a large one full screen), so the
  // cache key carries the photo's file as well as its depth map. A lazy photo is asked to load now.
  async function textures(host, depth) {
    const photo = host.querySelector('img');
    if (!photo.complete || !photo.naturalWidth) { photo.loading = 'eager'; await photo.decode(); }
    const key = depth + '|' + (photo.currentSrc || photo.src);
    if (cache.has(key)) {
      const hit = cache.get(key);
      cache.delete(key); cache.set(key, hit);
      return Promise.resolve(hit);
    }
    if (loading.has(key)) return loading.get(key);
    const p = (async () => {
      const dimg = await loadImage(depth);
      if (!gl || gl.isContextLost()) throw new Error('context lost');
      const entry = { key, img: texture(photo), depth: texture(dimg), w: photo.naturalWidth, h: photo.naturalHeight };
      cache.set(key, entry);
      // drop the oldest, but never the photo on screen
      for (const [k, old] of cache) {
        if (cache.size <= 8) break;
        if (k === S.key || k === key) continue;
        gl.deleteTexture(old.img); gl.deleteTexture(old.depth);
        cache.delete(k);
      }
      return entry;
    })().finally(() => loading.delete(key));
    loading.set(key, p);
    return p;
  }

  // the photo's object-position as two fractions (50% 50% unless css/v2/focus.css moves it)
  function focus(host) {
    const img = host.querySelector('img');
    const p = img ? getComputedStyle(img).objectPosition.split(' ') : [];
    const f = (v) => (v && v.endsWith('%') ? parseFloat(v) / 100 : 0.5);
    return [f(p[0]), f(p[1])];
  }

  function resize() {
    if (!S.host || !S.size || !gl) return;
    const dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
    const w = S.host.clientWidth, h = S.host.clientHeight;
    const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    gl.viewport(0, 0, cw, ch);
    // object-fit: cover, at the photo's own object-position (css/v2/focus.css), so the canvas shows the same crop
    const scale = Math.max(w / S.size.w, h / S.size.h);
    const sx = w / (S.size.w * scale), sy = h / (S.size.h * scale);
    gl.uniform2f(U.uCover, sx / OVERSCAN, sy / OVERSCAN);
    const pos = focus(S.host);
    gl.uniform2f(U.uPan, (pos[0] - 0.5) * (1 - sx), (pos[1] - 0.5) * (1 - sy));
  }

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { resize(); draw(); }) : null;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.target === S.host) S.visible = e.isIntersecting;
    S.visible ? start() : stop();
  });

  function applyCfg() {
    const c = S.cfg;
    gl.uniform1f(U.uFocus, c.focus);
    gl.uniform1i(U.uAtmo, ATMO[c.atmo] ?? 0);
    gl.uniform1f(U.uAmt, c.amount);
    gl.uniform3fv(U.uColor, hexToRgb(c.color));
    gl.uniform1f(U.uWater, c.water);
    gl.uniform2f(U.uCenter, 0.5, 0.5);
  }

  // end a running camera move at once (its promise resolves), e.g. when the canvas leaves its host
  function settle() {
    const a = S.anim;
    if (!a) return;
    S.anim = null;
    S.push = a.to;
    a.done();
  }

  // take the canvas away from its host
  function release() {
    stop();
    settle();
    if (!S.host) return;
    io.unobserve(S.host); ro?.unobserve(S.host);
    S.host.classList.remove('live-on');
    S.host = null; S.key = null; S.visible = false;
  }

  let lastHost = null, lastCfg = null;

  async function attach(host, cfg) {
    if (!host) return;
    lastHost = host; lastCfg = cfg;
    if (reduced.matches) return;
    const token = ++S.token;   // any slower load for another host is now stale
    if (!supported || broken || (!canvas && !setup())) { host.classList.add('live-static'); return; }
    const c = { ...DEFAULTS, ...cfg };
    if (S.host === host) { S.cfg = c; applyCfg(); return; }
    let tex;
    try { tex = await textures(host, c.depth); } catch {
      if (token === S.token) host.classList.add('live-static');
      return;
    }
    if (token !== S.token || !gl || gl.isContextLost()) return;

    release();
    S.host = host; S.cfg = c; S.key = tex.key; S.size = { w: tex.w, h: tex.h };
    S.off = [0, 0]; S.target = [0, 0]; S.push = 0; S.active = S.time;
    host.classList.remove('live-static');
    canvas.classList.remove('live-shown');
    host.appendChild(canvas);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.img);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.depth);
    applyCfg();
    resize();
    draw();
    host.classList.add('live-on');
    // fade in on the next frame, so the browser has a "before" state to animate from
    requestAnimationFrame(() => { if (S.host === host) canvas.classList.add('live-shown'); });
    io.observe(host);
    ro?.observe(host);
    // the observer reports on a later frame; until then trust the box, so a camera move asked for right now runs
    const b = host.getBoundingClientRect();
    S.visible = b.width > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth;
    start();
  }

  function detach() {
    S.token++;
    release();
    canvas?.remove();
  }

  // Camera push into the picture (to = 1) or back out (to = 0). Resolves when the move ends, or at once when the
  // picture cannot move (reduced motion, hidden or off screen).
  function push(to = 1, ms = 650) {
    settle();
    if (!S.host || reduced.matches || ms <= 0 || !S.visible || document.hidden) { S.push = to; draw(); return Promise.resolve(); }
    return new Promise((done) => {
      S.anim = { from: S.push, to, start: performance.now(), ms, done };
      start();
    });
  }

  // fast start, long soft landing: the move answers the click at once
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);

  function onPointer(e) {
    if (!S.host || e.pointerType !== 'mouse') return;
    const r = S.host.getBoundingClientRect();
    S.pointerSeen = true;
    if (!S.raf) wake();
    else S.active = S.time;
    S.target[0] = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    S.target[1] = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
  }

  function draw() {
    if (!S.host || !gl || gl.isContextLost()) return;
    const c = S.cfg;
    gl.uniform2f(U.uOff, S.off[0] * c.strength, S.off[1] * c.strength);
    gl.uniform1f(U.uPush, S.push);
    gl.uniform1f(U.uTime, S.time % 3600);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function frame(now) {
    if (!S.host) { S.raf = 0; return; }
    S.raf = requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - (S.last || now)) / 1000));
    S.last = now;
    S.time += dt;

    // where the photo should look: the mouse on desktop; otherwise a slow breath that settles to stillness
    // 20 seconds after the last scroll or touch (motion that runs on by itself must stop), plus the scroll position
    let tx, ty;
    const calm = Math.max(0, Math.min(1, (S.time - S.active - 15) / 5));
    if (finePointer.matches && S.pointerSeen) { [tx, ty] = S.target; }
    else {
      const amp = 1 - calm * calm * (3 - 2 * calm);
      tx = Math.sin(S.time * 0.21) * 0.6 * amp; ty = Math.sin(S.time * 0.13 + 1) * 0.35 * amp;
    }
    const r = S.host.getBoundingClientRect();
    const vh = innerHeight || 1;
    ty += Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh)) * 0.5;
    const k = 1 - Math.exp(-dt * 3.5);
    S.off[0] += (tx - S.off[0]) * k;
    S.off[1] += (ty - S.off[1]) * k;

    if (S.anim) {
      const a = S.anim;
      const t = Math.max(0, Math.min(1, (now - a.start) / a.ms));
      S.push = a.from + (a.to - a.from) * easeOut(t);
      if (t >= 1) { S.anim = null; a.done(); }
    }
    draw();
    // 20 quiet seconds (no mouse, scroll or touch) and the picture has come to rest: stop drawing altogether,
    // fog and lights included, so nothing moves on its own and the phone saves its battery. Any input wakes it.
    if (!S.anim && calm >= 1 && Math.abs(tx - S.off[0]) < 1e-3 && Math.abs(ty - S.off[1]) < 1e-3) stop();
  }

  function start() {
    if (S.raf || !S.host || !S.visible || document.hidden || !gl || gl.isContextLost()) return;
    S.last = 0;
    S.raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (S.raf) cancelAnimationFrame(S.raf);
    S.raf = 0;
  }

  const wake = () => { S.active = S.time; start(); };
  addEventListener('pointermove', onPointer, { passive: true });
  // the mouse left the window: the picture returns to rest
  document.documentElement.addEventListener('mouseleave', () => { S.target[0] = 0; S.target[1] = 0; });
  // capture: a world scrolls inside its own element, whose scroll events never reach window otherwise
  addEventListener('scroll', wake, { passive: true, capture: true });
  addEventListener('touchstart', wake, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? (stop(), settle()) : start()));
  reduced.addEventListener('change', () => {
    if (reduced.matches) detach();
    else if (lastHost) attach(lastHost, lastCfg);
  });

  window.Live = { attach, detach, push, supported, get host() { return S.host; } };
})();
