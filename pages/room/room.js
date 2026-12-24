// Darsh XP: the room. The look is a film-quality Blender (Cycles) render projected back onto the real 3D
// geometry from two viewpoints (the seat, and a close-up in front of the monitor), so the camera can drift,
// push in and park on the CRT, where the live site takes over the glass.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { createPost } from '../lib/post.js';
import { depthTarget, dropColour, inPieces } from '../lib/slim.js';
import { createRadio } from './radio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.has('shot');
// The room is a 2800 px render: past roughly 1560 canvas pixels of height there is no more detail to show, only more
// work for the graphics card (a 4K or Retina screen would otherwise draw three to four times the pixels for nothing).
const pickDpr = () => (SHOT ? Math.min(devicePixelRatio, 2) : Math.min(devicePixelRatio, 2, Math.max(0.75, 1560 / innerHeight)));
let DPR = pickDpr();
const MAX_FOV = 67;                                   // the seat render covers 72°, so every screen shape stays inside it
const B = (a) => new THREE.Vector3(a[0], a[2], -a[1]); // Blender (x, y, z-up) -> three (x, y-up, z)
// a personal link (/hi/<slug>, made on the admin page) greets one recruiter by name and opens what they should see first
const SLUG = ((location.pathname.match(/^\/hi\/([a-z0-9-]{1,40})\/?$/i) || [])[1] || params.get('for') || '').toLowerCase();
const siteP = fetch('https://darsh-xp.vercel.app/api/site').then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => fetch('/data/site.json').then((r) => r.json())).catch(() => ({ settings: {}, projects: [] }));
const linkP = SLUG ? fetch('https://darsh-xp.vercel.app/api/link?s=' + encodeURIComponent(SLUG)).then((r) => (r.ok ? r.json() : null)).then((j) => (j && j.ok ? j : null)).catch(() => null) : Promise.resolve(null);

// ---------------------------------------------------------------- fast lane: résumé, best work and contact without booting anything
// (set up before the 3D part, so it answers at once on a slow connection, and also where the room cannot run at all)
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const seenApps = new Set(); function seen(id) { seenApps.add(id); }
let usedFast = false, roomUp = false, opener = null;
// a panel takes the keyboard while it is open and gives it back afterwards
function holdFocus(box, x) { if (!box.classList.contains('on')) opener = document.activeElement; box.classList.add('on'); x.focus(); }
function dropFocus(box) { if (!box.classList.contains('on')) return; box.classList.remove('on'); if (opener && opener !== document.body && opener.getClientRects().length) opener.focus(); else document.activeElement?.blur(); opener = null; }
addEventListener('keydown', (e) => {
  const box = document.querySelector('.veil.on'); if (!box) return;
  if (e.key === 'Escape' && !roomUp) closeLane();
  if (e.key !== 'Tab') return;
  const f = [...box.querySelectorAll('button, a[href]')], i = f.indexOf(document.activeElement);
  e.preventDefault(); if (f.length) f[(i + (e.shiftKey ? -1 + f.length * (i < 0 ? 2 : 1) : 1)) % f.length].focus();
});
// off to the computer; asked while the room is still loading, this waits its turn, and without a room it opens the portfolio itself
// (so does a phone held upright: on the glass in the room the desktop would be too small to read)
const HAND = matchMedia('(max-width: 619px)');
function sit(fast, target) {
  if (window.__roomFailed || HAND.matches) { location.href = target ? '/desk?open=' + encodeURIComponent(target.id) : '/desk?desktop=1'; return; }
  if (roomUp) { enter(fast, target); return; }
  document.getElementById('skip').classList.add('wait'); window.__early = [{ el: { click: () => sit(fast, target) } }];
}
const lane = document.getElementById('lane');
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
let laneBuilt = false;
async function openLane() {
  usedFast = true; seen('fastlane');
  if (roomUp) { setHover(null); deeper(); }
  holdFocus(lane, document.getElementById('lane-x'));
  if (laneBuilt) return; laneBuilt = true;
  const site = await siteP, st = site.settings || {}, body = document.getElementById('lane-body');
  body.textContent = '';
  body.append(el('h1', null, st.displayName || 'Darsh Soni'), el('p', 'role', st.role || ''), el('p', 'about', st.about || ''));
  const row = el('div', 'row');
  const cv = el('a', 'go primary', 'Download CV (PDF)'); cv.href = st.resumePdfUrl || '/room/Darsh_Soni_CV.pdf'; cv.download = 'Darsh_Soni_Resume.pdf'; cv.target = '_blank'; cv.rel = 'noopener';
  cv.addEventListener('click', () => seen('cv-download'));
  row.append(cv);
  if (st.contactEmail) { const m = el('a', 'go', 'Email me'); m.href = 'mailto:' + st.contactEmail; row.append(m); }
  if (st.linkedin) { const l = el('a', 'go', 'LinkedIn'); l.href = st.linkedin; l.target = '_blank'; l.rel = 'noopener'; row.append(l); }
  body.append(row, el('h2', null, 'Top work'));
  const list = el('div', 'cards');
  for (const p of (site.projects || []).filter((p) => p.visible !== false && !p.unlisted).slice(0, 3)) {
    const c = el('button', 'card'); c.type = 'button';
    if (p.cover) { const im = el('img', 'pic'); im.src = p.cover; im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.addEventListener('error', () => im.remove(), { once: true }); c.append(im); }
    c.append(el('span', 'cat', [p.category, p.year].filter(Boolean).join(' · ')), el('strong', null, p.title), el('span', 'desc', p.description || ''), el('span', 'open', 'Open on the computer ›'));
    c.addEventListener('click', (e) => { e.stopPropagation(); closeLane(); sit(true, { id: 'project:' + p.id }); });
    list.append(c);
  }
  body.append(list);
  const all = el('button', 'go wide', 'See everything on the computer ›'); all.type = 'button';
  all.addEventListener('click', (e) => { e.stopPropagation(); closeLane(); sit(true); });
  body.append(all);
}
function closeLane() { dropFocus(lane); if (roomUp) shallower(); }
document.getElementById('fast').addEventListener('click', (e) => { e.stopPropagation(); if (roomUp && zoomed) leave(); openLane(); });
document.getElementById('lane-x').addEventListener('click', (e) => { e.stopPropagation(); closeLane(); });
lane.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === lane) closeLane(); });
window.__lane = true;
for (const c of window.__early || []) if (c.el && c.el.id === 'fast') { window.__early = []; c.el.classList.remove('wait'); c.el.removeAttribute('aria-busy'); openLane(); break; }

const renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: SHOT })      /* the last step is one flat rectangle: no edges to smooth */;
inPieces(renderer);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;           // the renders are already graded in Blender (AgX)
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x140c07);
renderer.debug.checkShaderErrors = SHOT;              // asking for the error log makes the page wait for every shader in turn
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.02, 60);

// ---------------------------------------------------------------- load
const bar = document.querySelector('#loadbar i');
const prog = { meta: 0, glb: 0, a: 0 };
const showP = () => { bar.style.width = Math.round(4 + 172 * (prog.meta * 0.05 + prog.glb * 0.45 + prog.a * 0.5)) + 'px'; };
// small copies of the pictures, the mesh and the films (dev/optimise-room.mjs lists them in index.html); without them: the originals
const OPT = window.__opt || {}, posterImg = document.querySelector('#poster img');
const avif = /\.avif$/.test(posterImg.currentSrc);           // the poster is one of them: the browser has already picked what it can read
const asset = (k, original) => (OPT[k] && (avif || !/\.avif$/.test(OPT[k])) ? OPT[k] : original);
const texLoader = new THREE.TextureLoader();
// Decoded away from the main thread, then handed to the graphics card in strips, one per frame: a big picture that arrives
// while the room is moving does not make it stumble.
const STRIP = 256, ROWS = 64;      // a strip goes over in slices of 64 rows (see inPieces in lib/slim.js for the reason)
async function bitmapTex(url, gently) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const how = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, bm = await createImageBitmap(await r.blob(), how);
  const w = bm.width, h = bm.height, t = new THREE.DataTexture(null, w, h), from = new THREE.Texture(bm); from.colorSpace = THREE.SRGBColorSpace;
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.generateMipmaps = true;
  t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t);         // room for it on the card, still empty
  t.generateMipmaps = false;
  for (let y = 0; y < h; y += ROWS) {
    if (gently && y % STRIP === 0) await new Promise((res) => { requestAnimationFrame(res); setTimeout(res, 100); });
    const end = Math.min(h, y + ROWS); if (end === h) t.generateMipmaps = true;
    renderer.copyTextureToTexture(from, t, new THREE.Box2(new THREE.Vector2(0, y), new THREE.Vector2(w, end)), new THREE.Vector2(0, y));
    renderer.getContext().getError();
  }
  bm.close();
  return t;
}
function loadTex(url, gently = true) {
  return (window.createImageBitmap ? bitmapTex(url, gently).catch(() => texLoader.loadAsync(url)) : texLoader.loadAsync(url)).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true;
    return t;
  });
}
const draco = new DRACOLoader().setDecoderPath('/vendor/three-0.187.0/examples/jsm/libs/draco/');
const gltfLoader = new GLTFLoader().setDRACOLoader(draco);
const metaP = fetch(asset('meta', '/room/room.json')).then((r) => r.json()).then((m) => { prog.meta = 1; showP(); return m; });
const partsP = Promise.all([
  gltfLoader.loadAsync(asset('glb', '/room/room.glb'), (e) => { if (e.total) { prog.glb = e.loaded / e.total; showP(); } }).then((g) => { prog.glb = 1; showP(); return g; }),
  loadTex(posterImg.currentSrc || '/room/projA.jpg', false).catch(() => loadTex('/room/projA.jpg', false)).then((t) => { prog.a = 1; showP(); return t; }),
]);
partsP.catch(() => {});   // reported where it is awaited
const meta = await metaP;

function projector(c) {
  const cam = new THREE.PerspectiveCamera(c.fov, 1, PN, PF);
  cam.position.copy(B(c.pos)); cam.up.copy(B(c.up)); cam.lookAt(B(c.pos).add(B(c.fwd)));
  cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
  return { cam, vp: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) };
}
const PN = 0.1, PF = 14;
const projA = projector(meta.camA), projB = projector(meta.camB);
const roomMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: null }, tAoff: { value: null }, tB: { value: null }, uVPa: { value: projA.vp }, uVPb: { value: projB.vp }, tDa: { value: null }, tDb: { value: null },
              uCa: { value: projA.cam.position.clone() }, uCb: { value: projB.cam.position.clone() },
              uMixB: { value: 0 }, uHasB: { value: 0 }, uLamp: { value: 1 }, uHasOff: { value: 0 }, tBoff: { value: null }, uHasBoff: { value: 0 },
              uLip: { value: 0 }, uScrC: { value: new THREE.Vector3() }, uScrH: { value: new THREE.Vector2(1, 1) },
              uB0: { value: Number(params.get('b0') || 0.004) }, uBs: { value: Number(params.get('bs') || 1.1) } },
  vertexShader: `
    varying vec3 vW;      // the card keeps what a corner carries until the picture is done: only its place, the rest is worked out per pixel
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    uniform sampler2D tA, tAoff, tB, tBoff, tDa, tDb; uniform float uMixB, uHasB, uLamp, uHasOff, uHasBoff, uLip, uB0, uBs;
    uniform vec3 uCa, uCb, uScrC; uniform vec2 uScrH; uniform mat4 uVPa, uVPb; varying vec3 vW;
    float lin(float d){ return (2.0 * ${PN.toFixed(2)} * ${PF.toFixed(1)}) / (${(PF + PN).toFixed(2)} - (d * 2.0 - 1.0) * ${(PF - PN).toFixed(2)}); }
    // how much depth slack a surface needs: more when the projector sees it at a grazing angle, hardly any when face-on
    // (a small slack keeps thin things like the lamp arm and the lanyard from being painted onto whatever is behind them)
    float slack(vec3 n, vec3 c, float dist, float per){ float k = max(abs(dot(n, normalize(c - vW))), 0.05); return clamp(uB0 + dist * per * uBs * sqrt(1.0 - k * k) / k, uB0, 0.02); }
    float seen(sampler2D dm, vec2 uv, float fd, float b){
      vec2 c = clamp(uv, 0.003, 0.997); const float T = 1.0 / 2048.0;
      // farthest of five neighbouring depth samples: steep or curved surfaces stop striping
      float far = max(max(texture2D(dm, c).r, texture2D(dm, c + vec2(T, 0.0)).r), max(texture2D(dm, c - vec2(T, 0.0)).r, max(texture2D(dm, c + vec2(0.0, T)).r, texture2D(dm, c - vec2(0.0, T)).r)));
      // nearest a little further out: right beside the outline of something in front, the render holds that thing's soft edge, so skip it
      float near = min(min(texture2D(dm, c + vec2(2.0 * T, 0.0)).r, texture2D(dm, c - vec2(2.0 * T, 0.0)).r), min(texture2D(dm, c + vec2(0.0, 2.0 * T)).r, texture2D(dm, c - vec2(0.0, 2.0 * T)).r));
      return step(fd, lin(far) + b) * step(fd, lin(near) + 0.012 + b * 2.0);
    }
    float inside(vec2 uv, float w){ vec2 e = smoothstep(vec2(0.0), vec2(0.02), uv) * smoothstep(vec2(0.0), vec2(0.02), 1.0 - uv); return e.x * e.y * step(0.0, w); }
    // a spot neither camera could see (it was hidden behind something): borrow the picture from just beside the thing in the way
    vec3 fill(sampler2D tex, sampler2D tex2, float k2, sampler2D dm, vec2 uv, float fd, vec3 fallback){
      vec3 acc = vec3(0.0); float n = 0.0;
      for (int r = 0; r < 6; r++){
        float rad = 0.0025 * pow(1.8, float(r)), wr = 1.0 / (1.0 + float(r) * float(r));
        for (int k = 0; k < 8; k++){
          float a = float(k) * 0.7853982 + float(r) * 0.39;
          vec2 q = uv + vec2(cos(a), sin(a)) * rad;
          if (q.x < 0.002 || q.y < 0.002 || q.x > 0.998 || q.y > 0.998) continue;
          float d = lin(texture2D(dm, q).r);
          if (d > fd - 0.02 && d < fd + 0.5){ acc += mix(texture2D(tex2, q).rgb, texture2D(tex, q).rgb, k2) * wr; n += wr; }
        }
        if (n > 2.5) break;
      }
      return n > 0.0 ? acc / n : fallback * 0.5;
    }
    void main(){
      vec4 vPa = uVPa * vec4(vW, 1.0), vPb = uVPb * vec4(vW, 1.0);
      vec2 ua = vPa.xy / vPa.w * 0.5 + 0.5, ub = vPb.xy / vPb.w * 0.5 + 0.5;
      vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
      float ina = inside(ua, vPa.w), inb = inside(ub, vPb.w) * uHasB;
      vec2 ca2 = clamp(ua, 0.001, 0.999);
      vec3 ca = texture2D(tA, ca2).rgb;
      if (uLamp < 0.999) ca = mix(uHasOff > 0.5 ? texture2D(tAoff, ca2).rgb : ca * 0.3, ca, uLamp);
      vec3 cb = texture2D(tB, clamp(ub, 0.001, 0.999)).rgb;
      if (uLamp < 0.999) cb = mix(uHasBoff > 0.5 ? texture2D(tBoff, clamp(ub, 0.001, 0.999)).rgb : cb * 0.3, cb, uLamp);      // its lamp-off picture, or a dim guess until that is here
      vec3 col;
      // Where a render was taken the picture is that render and nothing else (see the last two mixes below), so none of the
      // depth look-ups can change it: skip them. That is the whole time in the chair and on the glass.
      bool plain = (ina >= 1.0 && inb * uMixB <= 0.0 && distance(cameraPosition, uCa) <= 0.05) || (inb * uMixB >= 1.0 && distance(cameraPosition, uCb) <= 0.003);
      float ia = 1.0, ib = 1.0;
      if (!plain) { ia = ina * seen(tDa, ua, vPa.w, slack(n, uCa, vPa.w, ${(2 * Math.tan(meta.camA.fov * Math.PI / 360) / 2048).toFixed(6)})); ib = inb * seen(tDb, ub, vPb.w, slack(n, uCb, vPb.w, ${(2 * Math.tan(meta.camB.fov * Math.PI / 360) / 2048).toFixed(6)})); }
      if (plain) col = ca;
      else if (ia + ib < 0.02) {
        if (inb > 0.5 && (uMixB > 0.5 || ina < 0.02)) col = fill(tB, tBoff, uHasBoff > 0.5 ? uLamp : 1.0, tDb, ub, vPb.w, cb) * (uHasBoff > 0.5 ? 1.0 : mix(0.3, 1.0, uLamp));
        else if (ina > 0.02) col = fill(tA, tAoff, uHasOff > 0.5 ? uLamp : 1.0, tDa, ua, vPa.w, ca) * (uHasOff > 0.5 ? 1.0 : mix(0.3, 1.0, uLamp));
        else col = ca;
      } else {
        float wb = ib * max(uMixB, 1.0 - ia);
        col = mix(ca, cb, wb);
      }
      // standing where a render was taken, that render is exactly right as it is: use it untouched (no seams at all from the chair or on the glass)
      col = mix(col, ca, ina * (1.0 - smoothstep(0.04, 0.09, distance(cameraPosition, uCa))));
      col = mix(col, cb, inb * uMixB * (1.0 - smoothstep(0.003, 0.02, distance(cameraPosition, uCb))));
      ${params.get('only') === 'a' ? 'col = ia > 0.5 ? ca : vec3(1.0, 0.0, 1.0);' : params.get('only') === 'b' ? 'col = ib > 0.5 ? cb : vec3(1.0, 0.0, 1.0);' : ''}
      ${params.has('dbg') ? 'if (ia + ib < 0.02) col = vec3(1.0, 0.0, 1.0); else if (ia < 0.5) col *= vec3(0.6, 1.0, 0.6); else if (ib < 0.5) col *= vec3(1.0, 0.7, 0.7);' : ''}
      // The render was made with the tube lit, so the recessed rim around the glass glows. Once the live site is on the
      // glass that glow no longer matches what is on screen and reads as light leaking past the bezel: take it down.
      if (uLip > 0.001) {
        vec2 dd = abs(vW.xy - uScrC.xy) - uScrH; float o = max(dd.x, dd.y);
        float k = (1.0 - smoothstep(0.007, 0.019, o)) * (1.0 - smoothstep(0.03, 0.07, abs(vW.z - uScrC.z)));
        col *= 1.0 - uLip * 0.80 * k;
      }
      gl_FragColor = vec4(col, 1.0);
    }`,
  side: THREE.DoubleSide,
});

// ---------------------------------------------------------------- CRT screen (canvas → texture → tube shader)
const scr = document.createElement('canvas'); scr.width = 1024; scr.height = 768;
const g = scr.getContext('2d');
const scrTex = new THREE.CanvasTexture(scr); scrTex.colorSpace = THREE.SRGBColorSpace;
const desk = new Image();      // fetched right after the first picture is up (see the queue below)
let power = 0, bootT = -1;
function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
let saver = false; const sv = { x: 300, y: 200, vx: 150, vy: 110, hue: 28 };
function drawSaver(dt) {
  sv.x += sv.vx * dt; sv.y += sv.vy * dt;
  if (sv.x < 20 || sv.x > 1024 - 380) { sv.vx *= -1; sv.x = Math.max(20, Math.min(1024 - 380, sv.x)); sv.hue = (sv.hue + 67) % 360; }
  if (sv.y < 90 || sv.y > 768 - 40) { sv.vy *= -1; sv.y = Math.max(90, Math.min(768 - 40, sv.y)); sv.hue = (sv.hue + 67) % 360; }
  g.textAlign = 'left'; g.fillStyle = `hsl(${sv.hue} 90% 62%)`; g.font = 'bold 84px Tahoma, Verdana, sans-serif'; g.fillText('Darsh', sv.x, sv.y);
  g.font = 'bold 44px Tahoma, Verdana, sans-serif'; g.fillStyle = '#fff'; g.fillText('xp', sv.x + 300, sv.y - 44);
}
let shown = '';       // what the canvas holds: a still picture is drawn and sent to the graphics card once, not every frame
function drawScreen(dt = 0.016) {
  const now = bootT < 0 ? 'off' : bootT > 4.1 && !saver && desk.complete && desk.naturalWidth ? 'desktop' : '';
  if (now && now === shown) return false;
  paintScreen(dt); shown = now;
  return true;
}
function paintScreen(dt) {
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 768);
  if (bootT < 0) return;
  if (saver && bootT > 4) { drawSaver(dt); return; }
  if (bootT < 3.4) {
    g.fillStyle = '#fff'; g.font = 'bold 120px Tahoma, Verdana, sans-serif'; g.textAlign = 'center'; g.fillText('Darsh', 500, 400);
    g.fillStyle = '#ff7a1a'; g.font = 'bold 60px Tahoma, Verdana, sans-serif'; g.fillText('xp', 735, 330);
    g.fillStyle = '#fff'; g.font = 'bold 26px Tahoma, Verdana, sans-serif'; g.textAlign = 'left'; g.fillText('Darsh Soni', 318, 290);
    g.strokeStyle = '#b8b8b8'; g.lineWidth = 3; roundRect(392, 500, 240, 26, 8); g.stroke();
    const p = ((bootT * 0.62) % 1) * 300 - 50;
    for (let i = 0; i < 3; i++) {
      const x = 392 + p + i * 22; if (x < 396 || x > 610) continue;
      const gr = g.createLinearGradient(0, 504, 0, 522); gr.addColorStop(0, '#9fb6ff'); gr.addColorStop(0.5, '#2a52e8'); gr.addColorStop(1, '#5b7dff');
      g.fillStyle = gr; g.fillRect(x, 504, 16, 18);
    }
  } else if (desk.complete && desk.naturalWidth) {
    g.globalAlpha = Math.min(1, (bootT - 3.4) / 0.6); g.drawImage(desk, 0, 0, 1024, 768); g.globalAlpha = 1;
  }
}
const crtMat = new THREE.ShaderMaterial({
  uniforms: { uTex: { value: scrTex }, uTime: { value: 0 }, uPower: { value: 0 }, uBlank: { value: 0 }, uFlipY: { value: params.has('flip') ? 0 : 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D uTex; uniform float uTime, uPower, uFlipY, uBlank; varying vec2 vUv;
    void main(){
      vec2 uv = vUv; if (uFlipY > 0.5) uv.y = 1.0 - uv.y;
      vec2 c = uv - 0.5; float r2 = dot(c, c);
      vec2 d = 0.5 + c * (1.0 + 0.03 * r2);
      float inside = step(0.0, d.x) * step(d.x, 1.0) * step(0.0, d.y) * step(d.y, 1.0);
      vec3 col = texture2D(uTex, d).rgb;
      col *= 0.86 + 0.14 * sin(d.y * 768.0 * 3.14159);
      col *= 1.0 - 0.55 * r2 * 2.2;
      col += vec3(0.02, 0.03, 0.035);
      float open = smoothstep(0.0, 1.0, uPower);
      float band = 1.0 - smoothstep(open * 0.5, open * 0.5 + 0.004, abs(uv.y - 0.5));
      float flash = (1.0 - smoothstep(0.0, 0.35, uPower)) * smoothstep(0.0, 0.05, uPower);
      col = mix(vec3(0.012, 0.016, 0.016), col * band + vec3(flash) * band, step(0.001, uPower));
      col *= 0.97 + 0.03 * sin(uTime * 60.0);
      gl_FragColor = vec4(col * inside * 1.15 * (1.0 - uBlank), 1.0);
      #include <colorspace_fragment>
    }`,
});

// ---------------------------------------------------------------- post: gentle bloom, vignette, grain
const composer = createPost(renderer, scene, camera, {
  glow: [0.22, 0.7, 0.82],
  uniforms: { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) } },
  pars: 'uniform float uTime; uniform vec2 uRes; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
  finish: `
      c = pow(max(c, 0.0), vec3(0.80));                       // lift the shadows so the shelf and the posters read on a dim laptop screen
      vec2 q = vUv - 0.5; c *= 1.0 - 0.45 * dot(q, q);
      c += (h(vUv * uRes + fract(uTime) * 91.0) - 0.5) * 0.028;`,
});
const finish = composer;      // its uniforms: time and size
composer.setPixelRatio(DPR); composer.setSize(innerWidth, innerHeight);

const screenCenter = B(meta.screen.center), screenNormal = new THREE.Vector3(0, 0, 1), screenH = meta.screen.h;
roomMat.uniforms.uScrC.value.copy(screenCenter); roomMat.uniforms.uScrH.value.set(meta.screen.w / 2, meta.screen.h / 2);

// ---------------------------------------------------------------- live atmosphere: sun shaft, dust in the beam, fairy-light glow
const SUN = B(meta.sunDir).normalize();
const W = meta.window;
const WIN = B([(W.x0 + W.x1) / 2, W.y - 0.04, (W.z0 + W.z1) / 2 + 0.1]);
const BEAM_LEN = 2.6;
const beamGroup = new THREE.Group();
const beamMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uStrength: { value: Number(params.get('beam') || 0.05) } },
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform float uTime, uStrength; varying vec3 vP;
    void main(){
      float along = vP.z / ${BEAM_LEN.toFixed(2)};
      float ex = 1.0 - smoothstep(0.10, 0.27, abs(vP.x));
      float ey = 1.0 - smoothstep(0.25, 0.48, abs(vP.y));
      float bars = 0.75 + 0.25 * smoothstep(0.02, 0.06, abs(vP.x)) * smoothstep(0.02, 0.06, abs(vP.y - 0.12));   // window cross
      float fall = smoothstep(0.0, 0.08, along) * (1.0 - smoothstep(0.35, 1.0, along));
      float shimmer = 0.85 + 0.15 * sin(vP.x * 9.0 + uTime * 0.6) * sin(vP.y * 7.0 - uTime * 0.4);
      float a = ex * ey * bars * fall * shimmer * uStrength;
      gl_FragColor = vec4(vec3(1.0, 0.72, 0.42) * a, a);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
{
  const geo = new THREE.BoxGeometry(0.56, 0.98, BEAM_LEN, 1, 1, 1); geo.translate(0, 0, BEAM_LEN / 2);
  const beam = new THREE.Mesh(geo, beamMat); beam.renderOrder = 5; beamGroup.add(beam);
  beamGroup.position.copy(WIN); beamGroup.lookAt(WIN.clone().add(SUN)); scene.add(beamGroup);
}
// dust: only motes that sit inside the sunbeam (traced back to the window opening)
const dustMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uDpr: { value: DPR } },
  vertexShader: `
    attribute float seed; uniform float uTime, uDpr; varying float vA;
    void main(){
      vec3 p = position;
      p.x += sin(uTime * 0.13 + seed) * 0.04; p.y += sin(uTime * 0.09 + seed * 1.7) * 0.05; p.z += cos(uTime * 0.11 + seed * 0.7) * 0.04;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.5 + fract(seed) * 1.3) + seed * 5.0));
      gl_PointSize = (1.4 + fract(seed * 3.1) * 2.2) * uDpr * (1.3 / -mv.z);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA * 0.5; gl_FragColor = vec4(vec3(1.0, 0.80, 0.52) * a, a); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
{
  const s = meta.sunDir, pos = [], seed = [];
  let tries = 0;
  while (pos.length < 520 * 3 && tries++ < 60000) {
    const p = [-0.7 + Math.random() * 2.3, -1.3 + Math.random() * 2.05, 0.25 + Math.random() * 1.9];
    const t = (p[1] - W.y) / s[1]; if (t < 0) continue;
    const hx = p[0] - s[0] * t, hz = p[2] - s[2] * t;
    if (hx < W.x0 + 0.1 || hx > W.x1 - 0.08 || hz < W.z0 + 0.12 || hz > W.z1) continue;
    const v = B(p); pos.push(v.x, v.y, v.z); seed.push(Math.random() * 100);
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); dg.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  const dust = new THREE.Points(dg, dustMat); dust.renderOrder = 6; dust.frustumCulled = false; scene.add(dust);
}
// fairy lights: soft twinkling glow on each bulb
const glowMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uDpr: { value: DPR }, uParty: { value: 0 } },
  vertexShader: `
    attribute float seed; uniform float uTime, uDpr; varying float vA; varying float vS;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vS = seed;
      vA = 0.55 + 0.45 * sin(uTime * (0.7 + fract(seed) * 1.6) + seed * 9.0);
      gl_PointSize = 26.0 * uDpr * (1.6 / -mv.z); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uParty, uTime; varying float vA; varying float vS; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.2) * vA * 0.55 * (1.0 + uParty * 1.6);
      vec3 c = mix(vec3(1.0, 0.70, 0.36), 0.5 + 0.5 * cos(6.2832 * (vS * 0.37 + uTime * 0.7 + vec3(0.0, 0.33, 0.67))), uParty); gl_FragColor = vec4(c * a, a); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
{
  const pos = [], seed = [];
  for (const b of meta.bulbs || []) { const v = B(b); pos.push(v.x, v.y, v.z + 0.012); seed.push(Math.random() * 100); }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  const pts = new THREE.Points(gg, glowMat); pts.renderOrder = 7; pts.frustumCulled = false; scene.add(pts);
}

// ---------------------------------------------------------------- the push-in as a short pre-rendered film
// Moving between the two renders by re-projection always leaves thin seams where one thing passes in front of another.
// So the move itself is 48 real Blender frames along the same camera path, played as a film behind the live extras
// (screen, notes, fairy-light glow, dust), which stay in register because the page moves its camera along that path too.
const PATH = { frames: 48, fps: 24, t0: Math.tan(36 * Math.PI / 180), t1: Math.tan(meta.camB.fov * Math.PI / 360) };
const filmMat = new THREE.ShaderMaterial({
  uniforms: { tV: { value: null }, uScale: { value: new THREE.Vector2(1, 1) }, uLift: { value: new THREE.Vector2() }, uDim: { value: 1 } },
  vertexShader: `uniform vec2 uScale; uniform vec2 uLift; varying vec2 vUv; void main(){ vUv = 0.5 + (position.xy + uLift) * uScale * 0.5; gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
  fragmentShader: `uniform sampler2D tV; uniform float uDim; varying vec2 vUv;
    // video pixels arrive display-encoded; the rest of the scene is worked in linear light, so decode them here
    void main(){ vec3 c = texture2D(tV, clamp(vUv, 0.0, 1.0)).rgb; c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); gl_FragColor = vec4(c * uDim, 1.0); }`,
  depthTest: false, depthWrite: false,
});
const film = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), filmMat); film.frustumCulled = false; film.renderOrder = -10; film.visible = false; scene.add(film);
const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });   // the room still hides what is behind it
const films = {};
const probe = document.createElement('video');
const FILM = probe.canPlayType('video/mp4; codecs="av01.0.08M.08"') === 'probably' ? 'Av1' : probe.canPlayType('video/mp4; codecs="hvc1.1.6.L120.90"') === 'probably' ? 'Hevc' : '';
function loadFilm(dir) {
  if (films[dir] || params.has('nofilm')) return;
  const v = document.createElement('video'), original = `/room/push-${dir.replace('Off', '-off')}.mp4`, small = FILM && OPT[dir + FILM];
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.crossOrigin = 'anonymous';
  if (small) v.addEventListener('error', () => { v.src = original; v.load(); }, { once: true });
  v.src = small || original; v.load();
  const tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  films[dir] = { v, tex, mt: 0, seen: false, off: /Off$/.test(dir) };
}
function startFilm(dir, rate) {
  const f = films[dir];
  if (f && f.v.error) f.v.load();                         // it did not arrive: ask again, for the next ride
  if (!f || f.v.readyState < 3 || f.v.error) return null;
  f.mt = 0; f.seen = f.failed = false; f.at = -1;
  try { f.v.currentTime = 0; f.v.playbackRate = rate; } catch (_) { return null; }
  if (f.v.requestVideoFrameCallback) {
    const cb = (_, md) => { f.mt = md.mediaTime; f.seen = true; if (zoom && zoom.film === f) f.cb = f.v.requestVideoFrameCallback(cb); };
    if (f.cb) f.v.cancelVideoFrameCallback(f.cb);           // the one still waiting from the ride before
    f.cb = f.v.requestVideoFrameCallback(cb);
  }
  const p = f.v.play(); if (p && p.catch) p.catch(() => { f.failed = true; });
  return f;
}
function filmFrame(f) {   // which rendered frame is on screen right now
  if (!f.v.requestVideoFrameCallback) { f.mt = f.v.currentTime; f.seen = f.v.currentTime > 0; }
  return Math.max(0, Math.min(PATH.frames - 1, Math.round(f.mt * PATH.fps)));
}
// the film is not there yet (a quick click, a slow line): from the seat only the lens closes in on the monitor, then a dip
// to black and the parked view. Moving the camera between the two pictures would show things twice. p: 0 at the seat, 1 parked.
function cutTo(p) {
  const near = p > 0.72, g = ease(Math.min(1, p / 0.72)), z = zoom, inn = z.dir === 'in';
  const seatFov = inn ? z.fovFrom : z.fovTo, deskFov = inn ? z.fovTo : z.fovFrom;
  camera.position.copy(near === inn ? z.to : z.from); camera.up.copy(near ? UP : camUp);
  const seat = near ? 0 : 1 - g;
  lens(near ? deskFov : 2 * Math.atan(Math.tan(seatFov * D2R / 2) * (1 - 0.55 * g)) / D2R, seatLift() * seat, seatSide() * seat);
  look.copy(near ? screenCenter : inn ? z.fromLook : z.toLook); if (!near) look.lerp(screenCenter, g); camera.lookAt(look);
  roomMat.uniforms.uMixB.value = near ? 1 : 0;
  document.getElementById('fade').style.opacity = (inn ? p > 0.42 && p < 0.76 : p > 0.68) ? 1 : 0;
}
function showFilm(f) {
  const on = !!f;
  if (film.visible === on) return;
  film.visible = on; if (on) filmMat.uniforms.tV.value = f.tex;
  for (const m of roomMeshes) m.material = on ? depthOnly : roomMat;
}

// ---------------------------------------------------------------- camera framing
const camPos0 = B(meta.camA.pos), camUp = B(meta.camA.up), fwdA = B(meta.camA.fwd).normalize();
const lookTarget = camPos0.clone().addScaledVector(fwdA, camPos0.distanceTo(screenCenter));
camera.up.copy(camUp);
function roomFov() {
  const aspect = innerWidth / innerHeight;
  return aspect >= 1 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(MAX_FOV) / 2) / aspect)) : MAX_FOV;
}
// Wide windows show less height and would cut the tops off the posters, so there the lens slides up a little (a shift, not a tilt: the picture stays the render).
// 0.406 is just above the tallest poster, as a slope from the seat. room/index.html moves the first picture by the same amount (--lift).
const seatLift = () => { const th = Math.tan(roomFov() * Math.PI / 360); return (Math.min(0.07, Math.max(0, 0.406 - th)) - downCur) / th; };
// The same windows also cut off everything under the desk. Scrolling, the arrow keys and #under slide the lens down to it, as far as the render goes.
let downY = 0, downCur = 0, canSlide = false;             // the button comes once it works
const downMax = () => Math.max(0, 0.7 - Math.tan(roomFov() * Math.PI / 360));
const under = document.getElementById('under');
function downTo(y) {
  const m = downMax(), can = m > 0.1; downY = can ? Math.max(0, Math.min(m, y)) : 0;
  under.hidden = !can || !canSlide; const low = downY > m / 2; under.textContent = low ? 'Back up \u2191' : 'Look under the desk \u2193'; document.body.classList.toggle('low', low);
}
// An upright phone shows only the middle of the room: a sideways drag slides the lens to the rest of it, as far as the render goes.
let lookX = 0, lookCur = 0;
const lookMax = () => Math.max(0, 0.69 - Math.tan(roomFov() * Math.PI / 360) * camera.aspect);
const seatSide = () => lookCur / (Math.tan(roomFov() * Math.PI / 360) * camera.aspect);
function lookTo(x) { const m = lookMax(); lookX = m < 0.03 ? 0 : Math.max(-m, Math.min(m, x)); }
function lens(fov, lift, side = 0) {
  camera.fov = fov; camera.updateProjectionMatrix();
  if (lift || side) { camera.projectionMatrix.elements[9] += lift; camera.projectionMatrix.elements[8] += side; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
}
function fitFov() { camera.aspect = innerWidth / innerHeight; lookTo(lookX); lookCur = lookX; downTo(downY); downCur = downY; lens(roomFov(), seatLift(), seatSide()); }
fitFov(); camera.position.copy(camPos0); camera.lookAt(lookTarget);

// ---------------------------------------------------------------- handwriting on the sticky notes (blank in the render, so a note can greet a recruiter)
const noteTex = [];
function drawNote(i, text) {
  const n = noteTex[i]; if (!n) return;
  const c = n.canvas, x = c.getContext('2d'); x.clearRect(0, 0, 256, 256);
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  let size = 78, lines = [];
  for (; size >= 30; size -= 4) {
    x.font = `600 ${size}px Caveat, "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive`;
    lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > 216 && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    if (lines.length * size * 0.92 <= 214 && lines.every((l) => x.measureText(l).width <= 224)) break;
  }
  x.fillStyle = 'rgba(38, 30, 26, 0.9)'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lh = size * 0.92, y0 = 132 - (lines.length - 1) * lh / 2;
  lines.forEach((l, k) => x.fillText(l, 128, y0 + k * lh));
  n.tex.needsUpdate = true; kick();
}
for (const n of meta.notes || []) {
  const c = n.corners.map(B);                                   // TL, TR, BR, BL
  const nrm = new THREE.Vector3().subVectors(c[1], c[0]).cross(new THREE.Vector3().subVectors(c[3], c[0])).normalize();
  if (nrm.dot(B(meta.camA.pos).sub(c[0])) < 0) nrm.negate();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap((v) => { const p = v.clone().addScaledVector(nrm, 0.0016); return [p.x, p.y, p.z]; }), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); geo.setIndex([0, 3, 2, 0, 2, 1]);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  mesh.renderOrder = 3; scene.add(mesh);
  noteTex.push({ canvas, tex, text: n.text });
}
const writeNotes = () => noteTex.forEach((n, i) => drawNote(i, n.text));

// ---------------------------------------------------------------- the mesh and the seat picture arrive
// Shaders are built by the graphics driver in the background while the mesh and the picture are still arriving.
const depthMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const warm = (() => {
  const stand = new THREE.Scene(), flat = new THREE.Scene(), last = new THREE.Scene(), quad = new THREE.PlaneGeometry(2, 2), put = (to, m) => to.add(new THREE.Mesh(quad, m));
  quad.deleteAttribute('normal');           // neither the room mesh nor the full-screen passes have normals, and a shader is built for exactly what is there
  put(stand, roomMat); put(stand, crtMat); put(stand, depthOnly); put(stand, depthMat);
  composer.passes.forEach((m) => put(flat, m)); put(last, finish.material);
  try {
    renderer.setRenderTarget(composer.target); const jobs = [scene, stand, flat].map((x) => renderer.compileAsync(x, camera));
    renderer.setRenderTarget(null); return Promise.all([...jobs, renderer.compileAsync(last, camera)]).catch(() => {});
  } catch (_) { renderer.setRenderTarget(null); return Promise.resolve(); }
})();
const [gltf, firstA] = await partsP; let texA = firstA;
draco.dispose();          // the mesh is unpacked: its helpers and their memory can go
for (const k of ['tA', 'tAoff', 'tB']) roomMat.uniforms[k].value = texA;

let screenMesh = null;
const pickables = [], roomMeshes = [];
gltf.scene.traverse((o) => {
  if (!o.isMesh) return;
  if (/screen/i.test(o.name) || /screen/i.test(o.parent?.name || '')) { o.material = crtMat; screenMesh = o; }
  else { o.material = roomMat; o.geometry.deleteAttribute('uv'); roomMeshes.push(o); }      // its pictures are projected: no use for uv
});
scene.add(gltf.scene);
scene.updateMatrixWorld(true);
// The room is one mesh of about 290k triangles, and testing them all on every hover took 50 ms. For picking it is cut
// into small boxes, so a ray only looks at the triangles in the boxes it passes through. They are windows onto the mesh's own two
// arrays: the triangles are put in order, box by box, and the mesh keeps that order as its own (the graphics card has the old one, it is all the same to it).
// The cutting is done in short slices once the room is on screen (or at once, if somebody points at something before that).
function* pickChunks(mesh, cell = 0.22) {
  const P = mesh.geometry.attributes.position, index = mesh.geometry.index, xyz = P.array, at = index.array, n = at.length, ids = new Map(), box = new Uint16Array(n / 3), size = [];
  for (let i = 0; i < n; i += 3) {
    const p = at[i] * 3, q = at[i + 1] * 3, r = at[i + 2] * 3;
    const kx = Math.floor((xyz[p] + xyz[q] + xyz[r]) / 3 / cell), ky = Math.floor((xyz[p + 1] + xyz[q + 1] + xyz[r + 1]) / 3 / cell), kz = Math.floor((xyz[p + 2] + xyz[q + 2] + xyz[r + 2]) / 3 / cell);
    const key = ((kx + 512) * 1024 + ky + 512) * 1024 + kz + 512;
    let c = ids.get(key); if (c === undefined) { ids.set(key, c = size.length); size.push(0); }
    box[i / 3] = c; size[c] += 3;
    if (i % 12000 === 0) yield;
  }
  const next = []; let sum = 0; for (const s of size) { next.push(sum); sum += s; }
  const start = next.slice(), sorted = new Uint32Array(n);
  for (let i = 0; i < n; i += 3) { const k = next[box[i / 3]]; next[box[i / 3]] += 3; sorted[k] = at[i]; sorted[k + 1] = at[i + 1]; sorted[k + 2] = at[i + 2]; if (i % 30000 === 0) yield; }
  index.array = sorted; if (at.buffer !== xyz.buffer) at.buffer.transfer?.(0);      // the old order goes at once, not when the browser gets round to it
  for (let k = 0; k < size.length; k++) {
    const c = sorted.subarray(start[k], start[k] + size[k]), g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setIndex(new THREE.BufferAttribute(c, 1));
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const q of c) { const x = xyz[q * 3], y = xyz[q * 3 + 1], z = xyz[q * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, mesh.material); m.matrixWorld.copy(mesh.matrixWorld); pickables.push(m);   // never added to the scene: only the raycaster uses it
    if (k % 24 === 23) yield;
  }
}
if (screenMesh) pickables.push(screenMesh);
let cutting = (function* () { for (const m of roomMeshes) yield* pickChunks(m); })();
function cut(ms) {      // cut for about this long; true when nothing is left to do
  const t = performance.now();
  while (cutting && performance.now() - t < ms) if (cutting.next().done) cutting = null;
  return !cutting;
}
// depth as seen from each projector, so a render is only used on surfaces that projector could really see
const depthMaps = [];
function depthFrom(cam) {
  const rt = depthTarget(2048); dropColour(renderer, rt);
  scene.overrideMaterial = depthMat;
  renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null);
  scene.overrideMaterial = null;
  depthMaps.push(rt); return rt.depthTexture;
}
function dropDepth() { for (const rt of depthMaps.splice(0)) rt.dispose(); roomMat.uniforms.tDa.value = roomMat.uniforms.tDb.value = null; }
// Only a ride without its film moves away from both renders far enough to need them, so they are made for that ride and dropped after it.
function needDepth() { if (!depthMaps.length) { roomMat.uniforms.tDa.value = depthFrom(projA.cam); roomMat.uniforms.tDb.value = depthFrom(projB.cam); } }
// into the browser's cache, not onto the graphics card
const keepNear = (url) => fetch(url).then((r) => r.blob()).then(() => true, () => false);

// ---------------------------------------------------------------- things in the room you can click
const hint = document.getElementById('hint'), crt = document.getElementById('crt'), poster = document.getElementById('poster');
const tip = document.getElementById('tip'), toastEl = document.getElementById('toast');
const COARSE = matchMedia('(pointer: coarse)').matches;
if (COARSE) hint.textContent = lookMax() > 0.1 ? 'Tap the computer. Drag to look around.' : 'Tap the computer to power on';
const PHONE = Math.min(innerWidth, innerHeight) < 620 || (COARSE && innerWidth < 900);
if (PHONE) document.body.classList.add('phone');
try { if (sessionStorage.getItem('dx.note') === '0') document.body.classList.add('note-off'); } catch (_) {}
document.getElementById('note-x').addEventListener('click', (e) => { e.stopPropagation(); document.body.classList.add('note-off'); try { sessionStorage.setItem('dx.note', '0'); } catch (_) {} });

const ART = [
  { hot: 'poster_peeka', src: 'poster-peeka', t: 'Peeka, the whole story', d: 'From a blank mind to a notch that listens. Free for your Mac.', p: 'peeka' },
  { hot: 'poster_ihateresume', src: 'poster-ihateresume', t: 'IHateResume', d: '119 free tools for the worst part of job hunting. 20,000+ views so far.', p: 'ihateresume' },
  { hot: 'poster_orchestra', src: 'poster-orchestra', t: 'The A.I. Orchestra', d: 'PingBot: about 20 AI providers behind one door, at no cost.', p: 'pingbot' },
  { hot: 'mags', src: 'mag-glacier', t: 'Where will the ice be in 12 days?', d: 'Four months of glacier research, submitted to Results in Engineering. The map is one my model predicted.', p: 'glacier', link: ['Data and notebooks on Kaggle', 'https://www.kaggle.com/datasets/darshsoni/daugaard-jensen-glacier-velocity'] },
  { hot: 'poster_cobots', src: 'poster-cobots', t: 'Lab Crew', d: 'PiperX, LIMO and TurtleBot. Work in progress.', p: 'cobots' },
  { hot: 'poster_clubs', src: 'poster-clubs', t: 'Club Fest', d: 'Every club and programme I have been part of.', p: 'community' },
  { hot: 'lanyard', src: 'badges', t: 'The badges on my monitor', d: 'Google Student Ambassador, French Club, GDG, Scientific Paper Society, Animation Club, GSSoC.', p: 'community' },
  { hot: 'poster_braille', src: 'poster-braille', t: 'Braille Tutor', d: 'Six servos push six dots up and down. Built for people learning Braille alone.', p: 'braillearn' },
  { hot: 'poster_railway', src: 'poster-railway', t: 'Railway Crack & Obstacle Rover', d: 'A rover that looks and feels for broken track before the train does.', p: 'railway-rover' },
  { hot: 'drawing0', src: 'draw-arm', t: 'My arm moves. It moves.', d: 'How the robotic arm copies mine.', p: 'robotic-arm' },
  { hot: 'drawing1', src: 'draw-eyes', t: 'Remember what you can’t see', d: 'EGO, two robot eyes with a small memory.', p: 'prosthetic-eyes' },
  { hot: 'drawing2', src: 'draw-mess', t: 'What’s for lunch?', d: 'The hostel mess, in one database.', p: 'mess-management' },
  { hot: 'drawing3', src: 'draw-maps', t: 'Everyone takes the fastest road', d: 'Which is why it isn’t. Routing 2,000 travellers across Chennai.', p: 'better-google-maps' },
  { hot: 'drawing4', src: 'draw-pingbot', t: 'PingBot', d: 'Every AI I own, behind one door.', p: 'pingbot' },
  { src: 'mag-cessna', t: '210', d: 'A Cessna, rebuilt from drawings in OpenVSP.', p: 'cessna-210' },
  { src: 'mag-papers', t: 'Read the paper', d: 'The Scientific Paper Society, which I founded.', p: 'community' },
];
// the radio plays in the room (it does not send you to the computer): my tapes, out of the left speaker
const radio = createRadio({ say: (m) => toast(m) });
const bench = (cmd) => () => enter(false, { id: 'bench', args: { cmd } });   // the working model of that build
const project = (id) => () => enter(false, { id: 'project:' + id });
const ACT = {
  computer: { tip: COARSE ? 'Tap to power on' : 'Power on the computer', run: () => enter(false) },
  boombox: { tip: () => (radio.on ? 'Turn the radio off' : 'Turn the radio on'), run: () => { if (!radio.toggle()) toast('Radio off.'); if (hover === 'boombox') tip.textContent = tipOf('boombox'); } },
  note0: { tip: 'Get in touch', run: () => enter(false, { id: 'contact' }) },
  note1: { tip: 'git push', run: () => toast('Everything up-to-date.') },
  cube: { tip: 'Play a game', run: () => enter(false, { id: 'games' }) },
  lamp: { tip: 'Switch the lamp', run: () => toggleLamp() },
  // the workbench: everything here is a project
  arm: { tip: 'Robotic arm: take the controls', run: () => enter(false, { id: 'arm' }) },
  braille: { tip: 'Braille tutor: learn a letter', run: () => enter(false, { id: 'braille' }) },
  rover: { tip: 'Railway crack rover: drive it', run: bench('rover') },
  eyes: { tip: 'Robot eyes: play the cup game', run: bench('eyes') },
  glove: { tip: 'GloveCare: bend the fingers', run: bench('glove') },
  solar: { tip: 'IndraSolar: chase the sun', run: bench('solar') },
  bucket: { tip: 'Oasis: poke a hole in it', run: bench('tank') },
  crew: { tip: 'PiperX, LIMO and TurtleBot: map the lab', run: bench('crew') },
  traffic: { tip: 'Three-way traffic light', run: project('traffic-light') },
  cessna: { tip: 'Cessna 210', run: project('cessna-210') },
  lan: { tip: 'LAN chat: join the room', run: () => enter(false, { id: 'terminal', args: { cmd: 'chat' } }) },
  tiffin: { tip: 'Mess management', run: project('mess-management') },
  butterfly: { tip: 'Peeka, the soft toy: meet the real one', run: bench('peeka') },
  cat: { tip: 'PingBot: run the AI orchestra', run: bench('ping') },
  eiffel: { tip: 'French Club', run: project('community') },
  comics: { tip: 'The archive', run: project('darsh-archive') },
  trophy: { tip: 'Certificates', run: project('certificates') },
  backpack: { tip: 'Saheli, the pin on the strap', run: bench('sos') },
};
ART.forEach((a, i) => { if (a.hot) ACT[a.hot] = { tip: a.t, run: () => openArt(i) }; });
// easter eggs: small things around the room that answer back
function getCv() {
  const a = document.createElement('a'); a.href = '/room/Darsh_Soni_CV.pdf'; a.download = 'Darsh_Soni_Resume.pdf'; a.target = '_blank'; a.rel = 'noopener';
  document.body.append(a); a.click(); a.remove(); seen('cv-download'); toast('CV.DOC saved to your downloads.');
}
let dodoPokes = 0, bearPokes = 0;
Object.assign(ACT, {
  dodo: { tip: 'Hello', run: () => { if (++dodoPokes >= 5) enter(false, { id: 'project:dodo-bot' }); else toast(['Extinct, but online.', 'It wants you to type /dodo.', 'Still a dodo.', 'One more and it opens up.'][dodoPokes - 1]); } },
  alarm: { tip: 'What time is it?', run: () => toast(`It is ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. One more commit, then sleep.`) },
  mug: { tip: 'Mug', run: () => toast('It was chai.') },
  headphones: { tip: 'Put the headphones on', run: () => enter(false, { id: 'music', args: { shuffle: true } }) },
  plant: { tip: 'Plant', run: () => toast('Still alive. The only thing here without a servo.') },
  bear: { tip: 'Hello', run: () => toast(++bearPokes >= 5 ? 'Okay, okay. He likes you.' : 'He has sat through every demo.') },
  camera: { tip: 'Photos of my projects', run: () => enter(false, { id: 'projects' }) },
  globe: { tip: 'Globe', run: () => toast('Jaipur to Chennai. A long train ride.') },
  robot: { tip: 'Toy robot', run: () => toast('BEEP. Supervising the bigger robots.') },
  succulent: { tip: 'Succulent', run: () => toast('Low maintenance. High output.') },
  toybox: { tip: 'Toy box', run: () => enter(false, { id: 'games' }) },
  car0: { tip: 'Toy car', run: project('traffic-light') },
  car1: { tip: 'Toy car', run: project('traffic-light') },
  paper: { tip: 'Crumpled paper', run: () => toast('Resume, version 14. Hence IHateResume.') },
  polaroids: { tip: 'Photos', run: () => toast('Sunsets, badly framed. Kept anyway.') },
  switch: { tip: 'Fairy lights', run: () => party('Party mode. Eight seconds, then back to work.') },
});
// the disks open what is written on them (same order as the floppy() calls in room/build_room.py)
const term = (cmd) => () => enter(false, { id: 'terminal', args: { cmd } });
[['GAMES', () => enter(false, { id: 'games' })], ['CV.DOC: take a copy', () => getCv()], ['ER.SQL', project('nl-to-er')], ['DODO', project('dodo-bot')], ['SUNROOM', project('sunroom')],
  ['NETFLIX', project('netflix-clone')], ['BLOCKS', () => enter(false, { id: 'blocks' })], ['LANCHAT', term('chat')], ['PRIMES', term('primes')], ['PORTSCAN', term('scan')],
].forEach(([label, run], n) => { ACT['floppy' + n] = { tip: 'Disk: ' + label, run }; });
// the light switch hides behind the curtain, so the fairy lights answer for it
// the network box peeks out behind the rover: only thin antennas show, so the space around them counts too
const lanB = (meta.hot || {}).lan, lanTop = lanB && new THREE.Box3(new THREE.Vector3(lanB[0][0], lanB[1][2] - 0.09, -lanB[1][1]), new THREE.Vector3(lanB[1][0], lanB[1][2] + 0.01, -lanB[0][1]));
const bulbPts = (meta.bulbs || []).map((b) => new THREE.Vector3(b[0], b[2], -b[1]));
const hotBoxes = [];
for (const [k, b] of Object.entries(meta.hot || {})) {
  if (!ACT[k]) continue;
  const box = new THREE.Box3(new THREE.Vector3(b[0][0], b[0][2], -b[1][1]), new THREE.Vector3(b[1][0], b[1][2], -b[0][1])).expandByScalar(0.012);
  const sz = box.getSize(new THREE.Vector3());
  hotBoxes.push({ k, box, vol: sz.x * sz.y * sz.z });
}
hotBoxes.sort((p, q) => p.vol - q.vol);
const mouse = new THREE.Vector2(0, 0), ray = new THREE.Raycaster();
function pick(cx, cy) {
  cut(Infinity);
  ray.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, -(cy / innerHeight * 2 - 1)), camera);
  const hit = ray.intersectObjects(pickables, false)[0];
  if (!hit) return null;
  if (hit.object === screenMesh) return 'computer';
  const h = hotBoxes.find((b) => b.box.containsPoint(hit.point));
  if (h && !/^(poster|drawing)/.test(h.k)) return h.k;
  if (bulbPts.some((b) => b.distanceToSquared(hit.point) < 0.0016)) return 'switch';
  if (!h && lanTop && ray.ray.intersectsBox(lanTop)) return 'lan';
  return h ? h.k : null;
}
// hovering something you can click changes the pointer and shows a label; the room itself is left alone (lighting the
// object up put a bright box around it that no real lamp would cast)
let hover = null, pendingMove = null, overRoom = null;      // overRoom: where the pointer last was, for when the view moves under it
document.documentElement.addEventListener('pointerleave', () => { pendingMove = overRoom = null; if (hover) setHover(null); });
const tipOf = (k) => { const t = ACT[k].tip; return typeof t === 'function' ? t() : t; };
function setHover(k, x, y) {
  if (k !== hover) {
    hover = k;
    document.body.style.cursor = k ? 'pointer' : 'default';
    if (k === 'lamp') loadOff().then(kick);      // about to be switched
    tip.textContent = k ? tipOf(k) : ''; tip.classList.toggle('on', !!k && !COARSE);
  }
  if (k) {      // beside the pointer; near the right or bottom edge it moves over so that all of it can be read
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 16)) + 'px'; tip.style.top = (y + 18 + h > innerHeight - 8 ? y - h - 12 : y + 18) + 'px';
  }
}
let toastT = 0;
function toast(msg, ms = 2600) { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms); }

// the same things for the keyboard: Tab goes through them from left to right, each with its usual label, and Enter uses it
const things = document.getElementById('things');
let seatFocus = null;            // what had the keyboard when the visitor went to the computer
function spotOf(k) {             // where on the screen k can be seen: the first free spot, looking outwards from its middle
  const v = new THREE.Vector3(), at = (p) => { v.copy(p).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
  if (k === 'computer') return at(screenCenter);
  if (k === 'switch') return at(bulbPts[bulbPts.length >> 1] || screenCenter);
  const { box } = hotBoxes.find((b) => b.k === k), c = [];
  for (let i = 0; i < 8; i++) c.push(at(new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)));
  const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, mid = [x0 + w / 2, y0 + h / 2];
  const tries = [0.5, 0.3, 0.7, 0.12, 0.88].flatMap((a) => [0.5, 0.3, 0.7, 0.12, 0.88].map((b) => [x0 + w * a, y0 + h * b])).sort((p, q) => Math.hypot((p[0] - mid[0]) / w, (p[1] - mid[1]) / h) - Math.hypot((q[0] - mid[0]) / w, (q[1] - mid[1]) / h));
  return tries.find(([x, y]) => x > 0 && y > 0 && x < innerWidth && y < innerHeight && pick(x, y) === k) || mid;
}
for (const k of ['computer', ...hotBoxes.filter((b) => b.k !== 'computer').sort((p, q) => p.box.min.x + p.box.max.x - q.box.min.x - q.box.max.x).map((b) => b.k)]) {
  const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', tipOf(k));
  b.addEventListener('focus', () => {
    awake(); b.setAttribute('aria-label', tipOf(k)); const p = spotOf(k); if (p[1] < 0 || p[1] > innerHeight) slide(downCur + (p[1] / innerHeight * 2 - 1) * Math.tan(roomFov() * Math.PI / 360));
    const x = Math.max(20, Math.min(innerWidth - 20, p[0])), y = Math.max(20, Math.min(innerHeight - 20, p[1]));
    b.style.left = x + 'px'; b.style.top = y + 'px'; pendingMove = null; setHover(k, x + 8, y + 6);
  });
  b.addEventListener('blur', () => { if (hover === k) setHover(null); });
  b.addEventListener('click', () => { if (zoom || zoomed) return; found(k); ACT[k].run(); b.setAttribute('aria-label', tipOf(k)); });
  things.append(b);
}

// how many of the room's secrets this visitor has found (kept on their device only)
const eggsEl = document.getElementById('eggs');
let eggs = new Set();
try { eggs = new Set(JSON.parse(localStorage.getItem('dx.eggs') || '[]')); } catch (_) {}
const EGG_KEYS = () => [...new Set(hotBoxes.map((b) => b.k.replace(/\d+$/, '')).filter((k) => k !== 'computer')), 'konami', 'hire', 'screensaver'];
function showEggs() { const all = EGG_KEYS(), n = all.filter((k) => eggs.has(k)).length; if (n) { eggsEl.textContent = `Secrets found: ${n} / ${all.length}`; eggsEl.classList.add('on'); } return [n, all.length]; }
function found(k) {
  k = k.replace(/\d+$/, '');
  if (k === 'computer' || eggs.has(k)) return;
  eggs.add(k); try { localStorage.setItem('dx.eggs', JSON.stringify([...eggs])); } catch (_) {}
  const [n, total] = showEggs();
  if (n === total) setTimeout(() => toast('Every secret found. You looked at everything. Thank you.'), 2800);
}
function beep(freq = 880, dur = 0.12, type = 'square') {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; click.ctx = click.ctx || new AC();
    const c = click.ctx, o = c.createOscillator(), gn = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime); o.frequency.exponentialRampToValueAtTime(freq * 1.5, c.currentTime + dur);
    gn.gain.setValueAtTime(0.04, c.currentTime); gn.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(gn).connect(c.destination); o.start(); o.stop(c.currentTime + dur + 0.02);
  } catch (_) {}
}
let partyT = 0;
function party(msg) { glowMat.uniforms.uParty.value = 1; clearTimeout(partyT); partyT = setTimeout(() => { glowMat.uniforms.uParty.value = 0; }, 8000); if (msg) toast(msg); }

// lamp switch: the same seat render with the lamp off, loaded on first use
let lampTarget = 1, lampCur = 1, offReq = null;
function loadOff() { return offReq || (offReq = loadTex(asset('off', '/room/projA_off.jpg')).then((t) => { roomMat.uniforms.tAoff.value = t; roomMat.uniforms.uHasOff.value = 1; }).catch(() => { offReq = null; })); }
// with the lamp off the ride to the computer and the close-up have their own renders; they are fetched once somebody switches it off
const dark = (dir = '') => (lampTarget < 0.5 ? dir + 'Off' : dir);
let closeOff = null, darkNear = false;
function darkFilms() { loadFilm('inOff'); loadFilm('outOff'); if (!darkNear) keepNear(asset('bOff', '/room/projB_off.jpg')).then((ok) => { darkNear = ok; }); }
function loadDark() {
  darkFilms();
  return closeOff || (closeOff = loadTex(asset('bOff', '/room/projB_off.jpg')).then((t) => { roomMat.uniforms.tBoff.value = t; roomMat.uniforms.uHasBoff.value = 1; kick(); }).catch(() => { closeOff = null; }));
}
function click() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; click.ctx = click.ctx || new AC();
    const c = click.ctx, o = c.createOscillator(), gn = c.createGain();
    o.type = 'square'; o.frequency.value = 1900; gn.gain.setValueAtTime(0.05, c.currentTime); gn.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.035);
    o.connect(gn).connect(c.destination); o.start(); o.stop(c.currentTime + 0.04);
  } catch (_) {}
}
// on a slow line the switch does not wait for its picture: the lit one is dimmed until that is here
function toggleLamp() { click(); const pic = loadOff().then(kick); Promise.race([pic, new Promise((r) => setTimeout(r, 400))]).then(() => { lampTarget = lampTarget > 0.5 ? 0 : 1; if (dark()) (zoom || zoomed ? loadDark : darkFilms)(); kick(); }); }

// ---------------------------------------------------------------- lightbox: the work on the wall, up close
const lb = document.getElementById('lb'), lbImg = document.getElementById('lb-img'), lbT = document.getElementById('lb-t'), lbD = document.getElementById('lb-d'), lbL = document.getElementById('lb-l');
let artIdx = -1;
function openArt(i) {
  artIdx = (i + ART.length) % ART.length; const a = ART[artIdx];
  lbImg.src = `/room/art/${a.src}.jpg`; lbImg.alt = a.t; lbT.textContent = a.t; lbD.textContent = a.d;
  if (!a.link && document.activeElement === lbL) document.getElementById('lb-x').focus();
  lbL.hidden = !a.link; if (a.link) { lbL.textContent = a.link[0]; lbL.href = a.link[1]; } else lbL.removeAttribute('href');
  lbImg.style.opacity = lbImg.complete ? 1 : 0;                 // never the last picture under the next one's name
  deeper(); setHover(null); seen('lightbox');
  if (!lb.classList.contains('on')) holdFocus(lb, document.getElementById('lb-x'));
}
lbImg.addEventListener('load', () => { lbImg.style.opacity = 1; if (artIdx >= 0 && !SAVE) for (const d of [1, -1]) new Image().src = `/room/art/${ART[(artIdx + d + ART.length) % ART.length].src}.jpg`; });      // Next and Previous are then instant
lbImg.addEventListener('error', () => { lbImg.style.opacity = 1; });
function closeArt() { dropFocus(lb); artIdx = -1; shallower(); }
document.getElementById('lb-prev').addEventListener('click', (e) => { e.stopPropagation(); openArt(artIdx - 1); });
document.getElementById('lb-next').addEventListener('click', (e) => { e.stopPropagation(); openArt(artIdx + 1); });
document.getElementById('lb-x').addEventListener('click', (e) => { e.stopPropagation(); closeArt(); });
document.getElementById('lb-more').addEventListener('click', (e) => { e.stopPropagation(); const a = ART[artIdx]; closeArt(); enter(false, { id: a && a.p ? 'project:' + a.p : 'projects' }); });
lb.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === lb) closeArt(); });

// ---------------------------------------------------------------- the computer: push in, park on the glass, live site takes over
// The browser's Back button steps out of whatever is open (the glass, a picture, the panel) instead of leaving the page: one
// extra step in the history while something is open.
let depth = 0, popping = false, leaveSoon = false;
const inside = () => (zoomed || (zoom && zoom.dir === 'in') || lane.classList.contains('on') || lb.classList.contains('on'));
const stepped = () => !!(history.state && history.state.dx);
function deeper() { if (!stepped() && !popping) { history.pushState({ dx: 1 }, ''); depth = history.length; } }
function shallower() {
  setTimeout(() => {
    if (inside() || !stepped() || popping) return;
    if (history.length === depth) { popping = true; history.back(); } else history.replaceState(null, '');      // pages opened inside the computer added steps of their own: leave those alone
  }, 0);
}
addEventListener('popstate', () => {
  if (popping) { popping = false; if (inside()) deeper(); return; }
  if (stepped()) { if (!inside()) history.replaceState(null, ''); return; }
  if (lb.classList.contains('on')) closeArt(); else if (lane.classList.contains('on')) closeLane(); else if (zoomed) leave(); else if (zoom && zoom.dir === 'in') leaveSoon = true;
});
let zoom = null, zoomed = false, iframe = null, siteReady = false, queued = null, revealAt = 0;
const SITE_URL = params.get('site') || '/desk';
const UP = new THREE.Vector3(0, 1, 0);
const D2R = Math.PI / 180;
function parkPose() {   // stand exactly where the close-up was rendered (so the picture is that render, untouched) and zoom the lens until the glass fills ~84% of the height
  const pos = B(meta.camB.pos), d = pos.distanceTo(screenCenter), sw = meta.screen.w;
  const small = Math.min(innerWidth, innerHeight) < 620;      // phones: let the glass fill as much of the display as it can
  const th = Math.max((screenH / (small ? 0.94 : 0.84)) / 2 / d, (sw / (small ? 0.985 : 0.92)) / 2 / (d * camera.aspect));
  return { pos, look: screenCenter.clone(), fov: 2 * Math.atan(th) / D2R };
}
function placeCrt() {
  const hw = meta.screen.w / 2, hh = meta.screen.h / 2, c = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) c.push(new THREE.Vector3(screenCenter.x + sx * hw, screenCenter.y + sy * hh, screenCenter.z).project(camera));
  const xs = c.map((v) => (v.x + 1) / 2 * innerWidth), ys = c.map((v) => (1 - v.y) / 2 * innerHeight);
  const l = Math.round(Math.min(...xs)), t = Math.round(Math.min(...ys));
  const w = Math.round(Math.max(...xs) - l), h = Math.round(Math.max(...ys) - t);
  Object.assign(crt.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px' });
  fitIframe(w, h);
}
// small glass (phones): run the site at a real desktop size and scale the picture down onto the tube, like a real CRT
const VIRTUAL_W = Number(params.get('vw') || 1024);
function fitIframe(w, h) {
  if (!iframe) return;
  if (w < 620) {
    const k = w / VIRTUAL_W;
    Object.assign(iframe.style, { width: VIRTUAL_W + 'px', height: Math.round(h / k) + 'px', transform: `scale(${k})`, transformOrigin: '0 0' });
  } else Object.assign(iframe.style, { width: '100%', height: '100%', transform: 'none' });
}
// the site starts on the desktop (the room already played the boot), so what the tube showed from the chair is what you land on
function siteUrl(target) {
  const u = new URL(SITE_URL, location.origin);
  if (target) { u.searchParams.set('open', target.id); if (target.args && target.args.shuffle) u.searchParams.set('shuffle', '1'); if (target.args && target.args.cmd) u.searchParams.set('arg', target.args.cmd); }
  else u.searchParams.set('desktop', '1');
  u.searchParams.set('room', '1');
  return u.pathname + u.search;
}
function tellSite(target) {
  const m = /^project:(.+)$/.exec(target.id);
  try { iframe.contentWindow.postMessage(m ? { dx: 'open', id: 'browser', args: { projectId: m[1] } } : { dx: 'open', id: target.id, args: target.args || null }, location.origin); } catch (_) {}
}
// The desktop is loaded ahead of time and waits, fully built but switched off, for the visitor to sit down (main.js: ?warm).
let warming = false, warmed = false, warmSize = '', goTarget;
const glassSize = () => crt.style.width + ' ' + crt.style.height;
function addIframe(src) {
  iframe = document.createElement('iframe');
  fitIframe(parseFloat(crt.style.width), parseFloat(crt.style.height));
  iframe.src = src; iframe.title = 'Darsh XP portfolio'; iframe.allow = 'autoplay; encrypted-media; fullscreen; clipboard-write';
  crt.prepend(iframe);
  // Escape on the bare desktop (no window or menu open to use it) leans back out of the glass
  iframe.addEventListener('load', () => { try {
    const d = iframe.contentDocument;
    iframe.contentWindow.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !e.ctrlKey && zoomed && d.querySelector('#taskbar') && !d.querySelector('.dx-menu, #start[aria-expanded="true"]') && ![...d.querySelectorAll('.dx-win')].some((w) => (w.checkVisibility ? w.checkVisibility({ visibilityProperty: true }) : w.getClientRects().length))) leave();
    }, true);
  } catch (_) {} });
}
function warmUp() {
  if (iframe || SHOT || SAVE || params.has('nowarm')) return;
  sizeGlass(parkPose()); warming = true; warmSize = glassSize();
  addIframe(siteUrl(null) + '&warm=1');
}
const go = () => { try { iframe.contentWindow.postMessage({ dx: 'go', target: goTarget || null }, location.origin); } catch (_) {} };
let lastTarget = null;            // what "Full screen" goes on with
function ensureIframe(target) {
  if (target) lastTarget = target;
  if (iframe && warming) {
    warming = false;
    if (warmSize === glassSize()) { goTarget = target; if (warmed) go(); }        // still loading: it gets its go when it reports in
    else { iframe.remove(); iframe = null; warmed = false; }                      // the window changed shape since: build it afresh at the right size
  } else if (iframe) { deskRests(false); if (target) { if (siteReady) tellSite(target); else queued = target; } return; }
  try { localStorage.setItem('dx.seen', '1'); } catch (_) {}
  if (!iframe) addIframe(siteUrl(target));
  setTimeout(() => { if (!siteReady) { siteReady = true; reveal(); } }, 9000);      // never leave the glass waiting for a slow load
}
// While nobody sits at the computer its page draws nothing and gives its big pictures back (main.js: rest); it wakes up on the way in.
// The room does the same while the computer is in use: its last picture stays up around the glass.
const deskRests = (on) => { if (iframe && siteReady) try { iframe.contentWindow.postMessage({ dx: on ? 'rest' : 'wake' }, location.origin); } catch (_) {} };
let away = 0;
document.addEventListener('visibilitychange', () => { clearTimeout(away); if (document.hidden && !SHOT) away = setTimeout(() => composer.rest(), 15000); else if (window.__ready && !SHOT) awake(); });
const STARTING = 'Starting the computer…';
function reveal() {     // the live site goes on the glass only once it has drawn its desktop, so there is no blank frame in between
  if (!zoomed || !siteReady || crt.classList.contains('on')) return;
  if (queued) { tellSite(queued); queued = null; }
  crt.inert = false; crt.classList.add('on'); if (!lane.classList.contains('on')) try { iframe.focus(); } catch (_) {}
  if (toastEl.textContent === STARTING) toastEl.classList.remove('on');
  revealAt = performance.now(); kick();
}
addEventListener('message', (e) => {
  if (e.origin !== location.origin || !e.data || typeof e.data !== 'object') return;
  if (e.data.dx === 'ready') { siteReady = true; reveal(); }
  else if (e.data.dx === 'warm' && iframe && e.source === iframe.contentWindow) { warmed = true; if (!warming) go(); }
  else if (e.data.dx === 'app' && typeof e.data.id === 'string') {
    seen(e.data.id.slice(0, 60));
    if (e.data.id === 'music' || e.data.id === 'media') radio.stop();      // the computer is about to play something itself
  }
});
// size the glass area as it will be once parked, so the site inside loads at its real desktop size
function sizeGlass(p) {
  const sp = camera.position.clone(), sq = camera.quaternion.clone(), su = camera.up.clone(), sf = camera.fov;
  camera.up.copy(UP); lens(p.fov, 0); camera.position.copy(p.pos); camera.lookAt(p.look); camera.updateMatrixWorld(); placeCrt();
  camera.up.copy(su); lens(sf, seatLift(), seatSide()); camera.position.copy(sp); camera.quaternion.copy(sq); camera.updateMatrixWorld();
}
// reduced motion: no ride to the monitor and back, a short dip to black instead
function blink() { if (!RM.matches) return; document.getElementById('fade').style.opacity = 1; zoom.t0 += 420; zoom.dur = 1; }
function enter(fast, target) {
  if (zoom) return;
  target = target || (linkTarget && !usedLinkTarget ? linkTarget : null);
  if (target === linkTarget) usedLinkTarget = true;
  if (zoomed) { ensureIframe(target); return; }
  closeLane(); closeArt(); setHover(null);
  seatFocus = document.activeElement?.matches(':focus-visible') ? document.activeElement : null; document.body.classList.add('riding');
  if (bootT < 0) { bootT = 0; power = 0.001; }
  hint.classList.remove('on'); radio.duck(0.35);
  const p = parkPose();
  sizeGlass(p);
  ensureIframe(target);
  loadCloseUp(); if (dark()) loadDark(); else loadFilm('out');
  const f = ZF || RM.matches ? null : startFilm(dark('in'), fast ? 2.4 : 1);
  leaveSoon = false; deeper();
  zoom = { at: performance.now(), t0: performance.now(), dur: fast ? 800 : 2000, from: f ? camPos0.clone() : camera.position.clone(), fromLook: lookTarget.clone(), to: p.pos, toLook: p.look, upFrom: camUp.clone(), upTo: UP, fovFrom: roomFov(), fovTo: p.fov, dir: 'in', film: f, cut: !f && !RM.matches && !ZF }; blink();
  everZoomed = true; hit('update');
  kick();
}
function leave() {
  if (zoom || !zoomed) return;
  awake();
  bring(); zoomed = false; document.body.classList.remove('zoomed'); document.body.classList.add('riding'); if (lost) showPoster(); crt.classList.remove('on'); crt.inert = true; crtMat.uniforms.uBlank.value = 0; radio.duck(1);
  const f = ZF || RM.matches ? null : startFilm(dark('out'), 1.3);
  zoom = { t0: performance.now(), dur: 1500, from: camera.position.clone(), fromLook: screenCenter.clone(), to: camPos0.clone(), toLook: lookTarget.clone(), upFrom: UP, upTo: camUp.clone(), fovFrom: camera.fov, fovTo: roomFov(), dir: 'out', film: f, cut: !f && !RM.matches && !ZF }; blink();
  shallower();
  kick();
}
let drag = null, dragged = false;
addEventListener('pointerdown', (e) => {
  dragged = false;
  drag = e.pointerType === 'touch' && e.isPrimary && !zoom && !zoomed && e.target === renderer.domElement && lookMax() > 0.03 ? { id: e.pointerId, x: e.clientX, from: lookX, v: 0, px: e.clientX } : null;
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (drag && e.pointerId === drag.id) { if (dragged) { lookTo(lookX + drag.v * 6); kick(); } drag = null; } });
addEventListener('click', (e) => { if (dragged && e.target === renderer.domElement) e.stopImmediatePropagation(); dragged = false; }, true);      // the end of a drag is not a tap
addEventListener('pointermove', (e) => {
  if (drag && e.pointerId === drag.id) {
    if (Math.abs(e.clientX - drag.x) > 8) dragged = true;
    const k = 2 * Math.tan(roomFov() * Math.PI / 360) / innerHeight;      // one pixel, as a slope from the seat
    if (dragged) { drag.v = (drag.px - e.clientX) * k; drag.px = e.clientX; lookTo(drag.from + (drag.x - e.clientX) * k); kick(); return; }
  }
  mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1));
  if (e.pointerType === 'touch') return;
  pendingMove = (zoom || zoomed || e.target !== renderer.domElement) ? null : [e.clientX, e.clientY]; overRoom = pendingMove;
  if (!pendingMove && hover) setHover(null);
  kick();
});
addEventListener('click', (e) => {
  if (zoomed || zoom || e.target !== renderer.domElement) return;
  const k = pick(e.clientX, e.clientY);
  if (k && ACT[k]) { found(k); ACT[k].run(); }
});
document.getElementById('skip').addEventListener('click', (e) => { e.stopPropagation(); sit(true, HAND.matches ? linkTarget : undefined); });
document.getElementById('back').addEventListener('click', (e) => { e.stopPropagation(); leave(); });
document.getElementById('full').addEventListener('click', (e) => { e.stopPropagation(); location.href = siteUrl(lastTarget).replace(/[?&]room=1/, ''); });
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let keyBuf = [], typed = '', lastInput = performance.now();
const awake = () => { lastInput = performance.now(); if (napping) kick(); };
for (const e of ['pointermove', 'pointerdown', 'wheel']) addEventListener(e, awake, { passive: true });
const seated = () => !lost && !zoom && !zoomed && !lane.classList.contains('on') && !lb.classList.contains('on');
const slide = (y) => { if (!seated()) return; const was = downY; downTo(y); if (was !== downY) { awake(); setHover(null); kick(); } };
addEventListener('wheel', (e) => { if (!e.ctrlKey) slide(downY + e.deltaY * (e.deltaMode ? 18 : 1) * 0.0011); }, { passive: true });
canSlide = true; downTo(downY);
under.addEventListener('click', (e) => { e.stopPropagation(); slide(downY > downMax() / 2 ? 0 : 9); });
addEventListener('keydown', (e) => {
  awake();
  if (!zoomed && !e.metaKey && !e.ctrlKey) {
    keyBuf.push(e.key.length === 1 ? e.key.toLowerCase() : e.key); keyBuf = keyBuf.slice(-10);
    if (KONAMI.every((k, i) => keyBuf[i] === k)) { keyBuf = []; slide(0); found('konami'); party('Cheat enabled: unlimited chai.'); }
    if (e.key.length === 1) { typed = (typed + e.key.toLowerCase()).slice(-4); if (typed === 'hire') { typed = ''; found('hire'); toast('Good instinct.'); setTimeout(() => enter(false, { id: 'contact' }), 900); } }
  }
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (lb.classList.contains('on')) closeArt(); else if (lane.classList.contains('on')) closeLane(); else if (zoomed) leave(); else if (zoom && zoom.dir === 'in') leaveSoon = true; }
  else if (lb.classList.contains('on')) { if (e.key === 'ArrowLeft') openArt(artIdx - 1); else if (e.key === 'ArrowRight') openArt(artIdx + 1); }
  else if (!zoomed && !lane.classList.contains('on') && (e.key === 'Enter' || e.key === ' ') && !e.repeat && !(e.target.closest && e.target.closest('button, a'))) enter(false);
  else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !e.metaKey && !e.ctrlKey && !e.altKey) slide(e.key === 'ArrowDown' ? 9 : 0);
});
addEventListener('resize', () => {
  const d = pickDpr();
  if (d !== DPR) { DPR = d; renderer.setPixelRatio(d); composer.setPixelRatio(d); dustMat.uniforms.uDpr.value = d; glowMat.uniforms.uDpr.value = d; }
  if (pics || fetching) renderer.setSize(innerWidth, innerHeight); else bring();      // the flat copy has the old shape: the next picture replaces it
  composer.setSize(innerWidth, innerHeight);
  finish.uniforms.uRes.value.set(innerWidth, innerHeight); fitFov();
  document.body.classList.toggle('small', Math.min(innerWidth, innerHeight) < 620);
  if (zoomed) { const p = parkPose(); camera.up.copy(UP); lens(p.fov, 0); camera.position.copy(p.pos); camera.lookAt(p.look); camera.updateMatrixWorld(); placeCrt(); crtMat.uniforms.uBlank.value = 0; revealAt = performance.now() - 500; }
  else if (zoom) { const inn = zoom.dir === 'in', desk = parkPose().fov; zoom.fovFrom = inn ? roomFov() : desk; zoom.fovTo = inn ? desk : roomFov(); }
  kick();
});
// Everything the first view does not need comes after it, one thing at a time and in the order a visitor can need it: the
// close-up render, the picture for the tube, the film of the push-in, then the computer itself, warmed up behind the glass.
let closeUp = null;
const waitClose = () => (closeUp && !roomMat.uniforms.uHasB.value) || (dark() && closeOff && !roomMat.uniforms.uHasBoff.value);
// back in the chair: the close-up renders are not seen from here, and there is time for them during the next ride
function dropClose() {
  const u = roomMat.uniforms; if (waitClose()) return;
  for (const k of ['tB', 'tBoff']) { if (u[k].value && u[k].value !== texA) u[k].value.dispose(); u[k].value = null; }
  u.uHasB.value = u.uHasBoff.value = 0; closeUp = closeOff = null; dropDepth();
}
function loadCloseUp() {
  return closeUp || (closeUp = loadTex(asset('b', '/room/projB.jpg')).then((t) => { roomMat.uniforms.tB.value = t; roomMat.uniforms.uHasB.value = 1; kick(); }).catch(() => { closeUp = null; }));
}
// While somebody sits at the computer only the rim around the glass shows of this room, and it does not move. So a flat copy of the
// picture stands in and the room gives nearly everything back: its canvas, the seat pictures, the depth maps. The close-up stays, it
// is the first thing needed on the way out; the rest is fetched again (from the browser's cache) while the visitor leans back.
let flat = null, pics = true, fetching = null;
function tuck() {
  const u = roomMat.uniforms, half = !closeUp || !u.uHasB.value || (offReq && !u.uHasOff.value) || (closeOff && !u.uHasBoff.value);
  if (flat || !pics || half || SHOT || lost || !zoomed || zoom || running) return;
  const from = renderer.domElement; flat = document.createElement('canvas'); flat.width = from.width; flat.height = from.height;
  composer.render(); flat.getContext('2d', { alpha: false }).drawImage(from, 0, 0); flat.setAttribute('aria-hidden', 'true'); from.after(flat);
  pics = false; composer.rest(); const px = 1.01 / Math.min(1, DPR); renderer.setSize(px, px, false);
  const keep = [u.tB.value, u.tBoff.value];
  for (const k of ['tA', 'tAoff']) { const t = u[k].value; if (t && !keep.includes(t)) t.dispose(); u[k].value = null; }
  dropDepth(); texA = null; u.uHasOff.value = 0; scrTex.dispose();
}
function bring() {
  if (pics) return Promise.resolve();
  return fetching || (fetching = (async () => {
    renderer.setSize(innerWidth, innerHeight);
    for (let n = 0; ; n++) try { await seatPictures(); break; } catch (_) { if (n === 2) { showPoster(); document.getElementById('fade').style.opacity = 0; } await calm(1500); }
    fetching = null; pics = true; if (!lost && poster.isConnected) hidePoster(); kick();
  })());
}
async function seatPictures() {
  const u = roomMat.uniforms, off = offReq; texA = await loadTex(litStill); u.tA.value = texA; if (!u.tAoff.value) u.tAoff.value = texA;
  if (off) { offReq = null; if (dark()) await loadOff(); }
}
// The graphics card can drop everything it holds (a driver restart, a laptop that slept, a phone short of memory). The still
// of the room stands in until it is back; three.js then rebuilds most of it, but not the pictures that were handed over in
// strips and not the depth maps, so those are made again.
let lost = false;
const litStill = posterImg.currentSrc || '/room/projA.jpg';
function showPoster() {
  const still = dark() ? asset('off', '/room/projA_off.jpg') : litStill;
  if (posterImg.currentSrc !== new URL(still, location.href).href) { for (const x of poster.querySelectorAll('source')) x.remove(); posterImg.src = still; }
  lookX = lookCur = downCur = 0; downTo(0); poster.classList.remove('gone'); if (!poster.isConnected) document.querySelector('main').prepend(poster);
}
function hidePoster() { poster.classList.add('gone'); setTimeout(() => { if (!lost && poster.classList.contains('gone')) poster.remove(); }, 1100); }
renderer.domElement.addEventListener('webglcontextlost', () => { lost = true; if (!zoomed) showPoster(); });
renderer.domElement.addEventListener('webglcontextrestored', async () => {
  const u = roomMat.uniforms;
  if (fetching) await fetching;
  if (!pics) { lost = false; u.uHasB.value = u.uHasBoff.value = 0; closeUp = null; loadCloseUp(); if (closeOff) { closeOff = null; loadDark(); } return; }
  try { texA = await loadTex(litStill, false); } catch (_) { return; }      // the still stays up
  lost = false; u.uHasB.value = u.uHasOff.value = u.uHasBoff.value = 0; u.tA.value = u.tB.value = u.tAoff.value = u.tBoff.value = texA;
  dropDepth();
  if (closeUp) { closeUp = null; loadCloseUp(); }
  if (offReq) { offReq = null; loadOff().then(kick); }
  if (closeOff) { closeOff = null; loadDark(); }
  hidePoster();
  revealAt = performance.now(); kick();
});
const calm = (ms = 0) => new Promise((r) => setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : r()), ms));
const loaded = (v) => new Promise((r) => { if (!v || v.readyState >= 4) return r(); v.addEventListener('canplaythrough', r, { once: true }); v.addEventListener('stalled', r, { once: true }); setTimeout(r, 6000); });
async function later() {
  desk.src = '/room/desktop.jpg';
  hand();
  while (!cut(6)) await calm();
  await keepNear(asset('b', '/room/projB.jpg'));
  await calm(); loadFilm('in'); await loaded(films.in && films.in.v);
  await calm(200); await handsOff(); if (!zoom && !zoomed) warmUp();
  await calm(1200); keepNear(asset('off', '/room/projA_off.jpg'));
  if (!SAVE) { await calm(800); loadFilm('out'); }
  await calm(600); radio.warm();             // the tape list, ahead of the first click on the radio
}
// building the desktop costs a few short stalls: wait for a moment in which nobody is moving the pointer (6 seconds at most)
const handsOff = () => new Promise((r) => { const t = performance.now(); (function look() { const n = performance.now(); if (zoom || zoomed || n - lastInput > 700 || n - t > 6000) r(); else setTimeout(look, 150); })(); });
const SAVE = !!(navigator.connection && navigator.connection.saveData);
// the handwriting font: its style sheet is parked in the page head so that it never holds up the first picture
function hand() {
  const l = document.getElementById('hand'); if (!l) return;
  const write = () => { l.media = 'all'; if (document.fonts && document.fonts.load) document.fonts.load('600 60px Caveat').then(writeNotes).catch(() => {}); };
  if (l.sheet) write(); else l.addEventListener('load', write, { once: true });
}
// for the tests: points on the screen where object k can really be clicked from the current camera
function clickable(k, n = 6) {
  const { box } = hotBoxes.find((b) => b.k === k), v = new THREE.Vector3(), xs = [], ys = [], out = [];
  if (k === 'switch') return bulbPts.map((b) => { v.copy(b).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }).filter(([x, y]) => pick(x, y) === k);
  for (let i = 0; i < 8; i++) { v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera); xs.push((v.x + 1) / 2 * innerWidth); ys.push((1 - v.y) / 2 * innerHeight); }
  const x0 = Math.max(1, Math.min(...xs)), x1 = Math.min(innerWidth - 1, Math.max(...xs)), y0 = Math.max(1, Math.min(...ys)), y1 = Math.min(innerHeight - 1, Math.max(...ys));
  if (x1 > x0 && y1 > y0) for (let i = 0; i < n * n; i++) { const x = x0 + (x1 - x0) * ((i % n) + 0.5) / n, y = y0 + (y1 - y0) * (Math.floor(i / n) + 0.5) / n; if (pick(x, y) === k) out.push([x, y]); }
  return out;
}
window.__dxRoom = { acts: ACT, clickable, get lamp() { return lampCur; }, get riding() { return zoom ? (zoom.film ? 'film' : 'cut') : ''; }, get darkReady() { return !!(films.inOff && films.inOff.v.readyState >= 4 && films.outOff.v.readyState >= 4 && darkNear); }, look(x, y = 0) { lookTo(x * lookMax()); lookCur = lookX; downTo(y * downMax()); downCur = downY; lens(roomFov(), seatLift(), seatSide()); camera.updateMatrixWorld(); kick(); return lookX; }, get hot() { return hotBoxes.map((b) => b.k); }, get toast() { return toastEl.textContent; }, enter, leave, get zoomed() { return zoomed; }, get radio() { return radio.state; }, get dpr() { return DPR; }, get film() { return film.visible; }, get ready() { return Object.fromEntries(Object.entries(films).map(([k, f]) => [k, f.v.readyState])); } };   // for tests

// ---------------------------------------------------------------- who came by (no cookies, no IP kept): shown on the admin page
const sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const tStart = performance.now();
let everZoomed = false, hits = 0, lastEnd = 0;
const TRACK = !SHOT && !params.has('notrack') && !navigator.webdriver;
function hit(ev) {
  if (!TRACK || (ev !== 'open' && !hits) || hits > 7) return;
  if (ev === 'update' && hit.zoomSent) return;
  if (ev === 'update') hit.zoomSent = true;
  if (ev === 'end') { if (performance.now() - lastEnd < 15000) return; lastEnd = performance.now(); }
  hits++;
  const body = JSON.stringify({ sid, ev, link: SLUG || undefined, dev: PHONE ? 'phone' : 'desktop', w: innerWidth, h: innerHeight, ref: document.referrer || undefined,
                                zoomed: everZoomed, fast: usedFast, secs: Math.round((performance.now() - tStart) / 1000), apps: [...seenApps].slice(0, 20) });
  try {
    if (ev === 'end' && navigator.sendBeacon) navigator.sendBeacon('https://darsh-xp.vercel.app/api/hit', body);
    else fetch('https://darsh-xp.vercel.app/api/hit', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch (_) {}
}
addEventListener('pagehide', () => hit('end'));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hit('end'); });

// a personal link: the note on the monitor greets them, and the computer opens what they should see first
let linkTarget = null, usedLinkTarget = false;
linkP.then((l) => {
  if (!l) return;
  if (l.note && noteTex[0]) { noteTex[0].text = l.note; drawNote(0, l.note); }
  if (l.open) linkTarget = { id: l.open };
  if (l.company) hint.textContent = `Hi ${l.company}. ${COARSE ? 'Tap' : 'Click'} the computer to power on`;
});

// ---------------------------------------------------------------- loop (stops while the live site is on the glass)
const ZF = Number(params.get('zf') || 0);   // debugging: hold the zoom part-way
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const t0 = performance.now(), SAVER = 45000;
let last = t0, clock = 0, running = false, once = false, napping = false, napT = 0, tuckT = 0, firstFrame = true, halfTick = false, lipCur = 0;
const look = new THREE.Vector3(), par = new THREE.Vector3(), eye = new THREE.Vector2();
let drift = 0;
setTimeout(() => { if (bootT < 0) { bootT = 0; power = 0.001; } }, SHOT ? 0 : 900);
setTimeout(() => { if (!zoom && !zoomed) hint.classList.add('on'); }, 2400);
function kick() { once = true; if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
function frame(now) {
  if (!pics && zoomed && !zoom) { running = false; return; }        // the flat copy is up
  // While the room just sits there (no pointer movement, no camera move) the slow drift, dust and twinkle are drawn at half rate: it
  // looks the same and halves the load. Fifteen seconds after the last touch it holds still altogether and gives its big pictures
  // back; only the screensaver comes on for a while in between. The first touch wakes it, and everything goes on from where it stood.
  const still = !SHOT && !firstFrame && !zoom && !zoomed ? now - lastInput : 0;
  const nap = still > 15000 && !(still > SAVER && still < SAVER + 20000) && !once && lampCur === lampTarget && downCur === downY && lookCur === lookX && bootT > 6;
  if (napping !== nap) { napping = nap; document.body.classList.toggle('asleep', nap); }
  if (nap) { running = false; composer.rest(); clearTimeout(napT); if (still < SAVER) napT = setTimeout(kick, SAVER + 50 - still); return; }
  if (still > 1500 && !once && (halfTick = !halfTick)) { requestAnimationFrame(frame); return; }
  once = false;
  const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
  const t = clock;
  if (bootT >= 0) { bootT += SHOT ? 6 : dt; power = Math.min(1, power + dt * 1.6); if (SHOT) power = 1; }
  const wasSaver = saver; saver = !zoom && !zoomed && now - lastInput > SAVER && !lane.classList.contains('on') && !lb.classList.contains('on');
  if (saver && !wasSaver) found('screensaver');
  if (drawScreen(dt)) scrTex.needsUpdate = true;
  crtMat.uniforms.uTime.value = t; crtMat.uniforms.uPower.value = power;
  beamMat.uniforms.uTime.value = t; dustMat.uniforms.uTime.value = t; glowMat.uniforms.uTime.value = t; finish.uniforms.uTime.value = t;
  if (pendingMove) { setHover(pick(pendingMove[0], pendingMove[1]), pendingMove[0], pendingMove[1]); pendingMove = null; }
  lampCur += (lampTarget - lampCur) * Math.min(1, dt * 14); if (Math.abs(lampTarget - lampCur) < 0.002) lampCur = lampTarget;
  roomMat.uniforms.uLamp.value = lampCur;
  if (zoom) {
    if (!pics && !zoom.film) zoom.t0 = Math.max(zoom.t0, now);       // no film to cover the wait for the pictures: hold on a moment
    const waits = zoom.dir === 'in' && waitClose() && now - zoom.at < (RM.matches ? 1400 : 3000);      // the close-up is still on its way: arrive when it has
    if (waits && !zoom.film) zoom.t0 = Math.max(zoom.t0, now - (RM.matches ? 0 : 0.4 * zoom.dur));       // before the picture dips to black
    if (!zoom.film) needDepth();
    let k = Math.max(0, Math.min(ZF || 1, (now - zoom.t0) / zoom.dur)), e = ease(k);
    if (zoom.film) {
      const f = zoom.film, fi = filmFrame(f);
      if (f.failed || (!f.seen && now - zoom.t0 > 900)) { zoom.film = null; zoom.cut = true; zoom.t0 = now; k = 0; e = 0; try { f.v.pause(); } catch (_) {} }   // no film after all: move live instead
      else {
        const p = ease((zoom.dir === 'in' ? fi : PATH.frames - 1 - fi) / (PATH.frames - 1));   // where along the chair-to-monitor path this frame was rendered
        e = zoom.dir === 'in' ? p : 1 - p;
        if (fi !== f.at) { f.at = fi; f.atT = now; }
        k = f.seen && (f.v.ended || fi >= PATH.frames - 1 || now - f.atT > 1500) && pics && !waits ? 1 : 0;      // a film that got stuck half-way counts as over
        if (f.seen) {
          showFilm(f); filmMat.uniforms.uDim.value = f.off ? 1 : 0.3 + 0.7 * lampCur;      // the lamp went out after this film had started
          const tf = PATH.t0 + (PATH.t1 - PATH.t0) * p;   // the lens that frame was rendered with (square)
          const th = THREE.MathUtils.lerp(Math.tan(zoom.fovFrom * D2R / 2), Math.tan(zoom.fovTo * D2R / 2), e);   // what the window shows of it
          filmMat.uniforms.uScale.value.set(th * camera.aspect / tf, th / tf); filmMat.uniforms.uLift.value.set(seatSide(), seatLift()).multiplyScalar(zoom.dir === 'in' ? 1 - e : e);
        }
      }
    }
    camera.position.lerpVectors(zoom.from, zoom.to, e);
    camera.up.lerpVectors(zoom.upFrom, zoom.upTo, e).normalize();      // level out on the way in, so the glass ends up a true rectangle
    const seat = zoom.dir === 'in' ? 1 - e : e;
    lens(2 * Math.atan(THREE.MathUtils.lerp(Math.tan(zoom.fovFrom * D2R / 2), Math.tan(zoom.fovTo * D2R / 2), e)) / D2R, seatLift() * seat, seatSide() * seat);
    look.lerpVectors(zoom.fromLook, zoom.toLook, e); camera.lookAt(look);
    const m = THREE.MathUtils.smoothstep(e, 0.2, 0.85);
    roomMat.uniforms.uMixB.value = zoom.dir === 'in' ? m : 1 - m;
    if (zoom.cut) cutTo(zoom.dir === 'in' ? k : 1 - k);
    if (k >= 1) {
      const dir = zoom.dir, zoom_to = zoom.to, zoom_fov = zoom.fovTo; if (zoom.film) { try { zoom.film.v.pause(); } catch (_) {} } zoom = null; showFilm(null); document.body.classList.remove('riding'); document.getElementById('fade').style.opacity = 0; drift = 0;
      roomMat.uniforms.uMixB.value = dir === 'in' ? 1 : 0;
      if (dir === 'in') {
        zoomed = true; downTo(0); downCur = 0; document.body.classList.add('zoomed'); document.body.style.cursor = 'default';
        camera.up.copy(UP); lens(zoom_fov, 0); camera.position.copy(zoom_to); camera.lookAt(screenCenter); camera.updateMatrixWorld(); placeCrt();
        document.body.classList.toggle('small', Math.min(innerWidth, innerHeight) < 620);
        reveal();
        if (leaveSoon) { leaveSoon = false; leave(); }
        else setTimeout(() => { if (zoomed && !crt.classList.contains('on')) toast(STARTING, 9000); }, 1200);
      } else {
        camera.up.copy(camUp); lens(roomFov(), seatLift(), seatSide()); camera.position.copy(camPos0); camera.lookAt(lookTarget); camera.updateMatrixWorld(); deskRests(true); dropClose(); awake();
        if (seatFocus && !document.querySelector('.veil.on')) seatFocus.focus(); seatFocus = null;
      }
    }
  } else if (!zoomed) {
    // follow the pointer softly, and start from the exact seat after the way back, so the view never hops
    drift = RM.matches ? 0 : Math.min(1, drift + dt * 1.2); eye.lerp(mouse, 1 - Math.exp(-dt * 9));
    par.set(Math.sin(t * 0.21) * 0.010 + eye.x * 0.028, Math.sin(t * 0.17 + 1.3) * 0.007 + eye.y * 0.016, 0).multiplyScalar(drift * drift * (3 - 2 * drift));
    camera.position.copy(camPos0).add(par); camera.lookAt(lookTarget);
    if (downCur !== downY) { downCur += (downY - downCur) * (RM.matches ? 1 : 1 - Math.exp(-dt * 10)); if (Math.abs(downY - downCur) < 0.0004) downCur = downY; lens(roomFov(), seatLift(), seatSide());
      if (downCur === downY && seated()) { const f = document.activeElement; if (things.contains(f) && f.matches(':focus-visible')) f.dispatchEvent(new Event('focus')); else if (overRoom) pendingMove = overRoom; } }      // put the label back on what is there now
    if (lookCur !== lookX) { lookCur += (lookX - lookCur) * (RM.matches ? 1 : 1 - Math.exp(-dt * 16)); if (Math.abs(lookX - lookCur) < 0.0004) lookCur = lookX; lens(roomFov(), seatLift(), seatSide()); }
  }
  const live = zoomed && !zoom && crt.classList.contains('on');
  crtMat.uniforms.uBlank.value = live && now - revealAt > 560 ? 1 : 0;      // once the live site has faded in, the tube behind it goes dark
  lipCur += ((live ? 1 : 0) - lipCur) * Math.min(1, dt * 7);                // and so does the lit rim around the glass
  if (live && now - revealAt > 560) lipCur = 1; else if (!live && lipCur < 0.004) lipCur = 0;
  roomMat.uniforms.uLip.value = lipCur;
  if (zoomed && !zoom && (!roomMat.uniforms.uHasB.value || camera.aspect > 2.6)) needDepth();      // the close-up is missing, or does not fill the window
  composer.render(); if (flat) { flat.remove(); flat = null; }
  if (firstFrame) { firstFrame = false; poster.classList.add('gone'); document.getElementById('loadbar').classList.add('gone'); window.__ready = true; hit('open'); setTimeout(() => poster.remove(), 1100); later(); }
  if (live && now - revealAt > 700 && lampCur === lampTarget) { running = false; composer.rest(); clearTimeout(tuckT); tuckT = setTimeout(tuck, 1500); return; }
  requestAnimationFrame(frame);
}
await warm;
kick();
writeNotes();
showEggs();
// clicks made while the page was loading
if (window.__earlyFn) removeEventListener('click', window.__earlyFn, true);
roomUp = true; document.querySelectorAll('.btn.wait').forEach((b) => { b.classList.remove('wait'); b.removeAttribute('aria-busy'); });
if (window.__roomFailed) { window.__roomFailed = false; hint.classList.remove('on'); hint.textContent = `${COARSE ? 'Tap' : 'Click'} the computer to power on`; }
if (stepped()) history.replaceState(null, '');       // reloaded while sitting at the computer
if (lane.classList.contains('on')) deeper();
for (const c of window.__early || []) { if (c.el) c.el.click(); else { const k = pick(c.x, c.y); if (k && ACT[k]) { found(k); ACT[k].run(); } } }
