// Track Run: drive the railway rover down three tracks, mark cracks, hop logs and stay out of the way of trains. The rules live in runner.rules.js.
import * as THREE from 'three';
import { setupRoot, menubar, statusbar, msgbox, h } from './projects.kit.js';
import { store, synth, makeCard, clamp, lerp } from './games.kit.js';
import { createRun, LEN } from './runner.rules.js';

const LW = 2.3, L = 160, BEST = 'darsh-runner-best';                          // metres between tracks; length of the scenery that repeats
// colours of the sky, the haze and the light, by distance driven
const SKY = [
  [0, '#5d4f9c', '#ff9a6c', '#ffc890', '#ffd9a8', 1.9, 0], [550, '#27306e', '#d4708f', '#a9688f', '#ffb3a0', 1.15, 0.25], [1000, '#060a1d', '#2a3d78', '#1b2750', '#8fa8ff', 0.5, 1], [1750, '#0c1536', '#5a4f8c', '#41406f', '#a9b4ff', 0.6, 0.7],
  [2150, '#6fb1e6', '#ffdcae', '#f1d6bb', '#fff0d0', 1.9, 0], [2900, '#3b8fdc', '#cfe9f7', '#cfe4ee', '#ffffff', 2.2, 0], [3600, '#5d4f9c', '#ff9a6c', '#ffc890', '#ffd9a8', 1.9, 0],
].map(([d, ...r]) => [d, ...r.map((v) => (typeof v === 'string' ? new THREE.Color(v) : v))]);

export default {
  id: 'runner', title: 'Track Run', icon: 'runner', size: [860, 580], minSize: [320, 420], single: true, resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root), snd = synth('darsh-runner-sound'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let g = createRun(), state = 'ready', best = Number(store.get(BEST, 0)) || 0, byMenu = false, alive = true, raf = 0, last = 0, roll = 0, slow = 0, shake = 0, clock = 0, small = false;
    const menus = menubar([
      { label: '&Game', items: [{ label: '&New run', shortcut: 'F2', action: () => start() }, { label: '&Pause', shortcut: 'P', checked: () => state === 'paused' && !byMenu, action: () => { if (byMenu) { byMenu = false; canvas.focus({ preventScroll: true }); } else pause(); } }, { sep: true }, { label: '&Sound', checked: () => snd.on, action: () => { snd.toggle(); canvas.focus({ preventScroll: true }); } }, { label: '&Reset best score', action: () => { best = 0; store.set(BEST, 0); tell(); canvas.focus({ preventScroll: true }); } }, { sep: true }, { label: 'E&xit', action: () => ctx.close() }] },
      { label: '&Help', items: [{ label: '&How to drive', action: () => { if (state === 'play') pause(); canvas.focus({ preventScroll: true }); msgbox(root, { title: 'How to drive', icon: 'info32', text: 'Drive over the cracks to mark them. Each one in a row is worth more.\n\nLeft, Right: change track\nUp or Space: hop over a log\nP: pause\n\nOn a phone: swipe, or tap a side.\nA battery gives back one charge. When a track blinks, a train is coming on it.' }); } }, { label: '&The real rover', action: () => ctx.openApp('browser', { projectId: 'railway-rover' }) }] },
    ]);
    const canvas = h('canvas', { class: 'rn-cv', tabindex: '0', 'aria-label': 'Track Run. Left and Right change track, Up hops.' }), card = makeCard();
    const score = h('b', { class: 'rn-score', text: '0' }), dist = h('span', { class: 'rn-dist', text: '0 m' }), cells = h('div', { class: 'rn-cells', role: 'img' }), combo = h('div', { class: 'rn-combo' }), pops = h('div', { class: 'rn-pops' }), warn = [0, 1, 2].map(() => h('i')), flash = h('div', { class: 'rn-flash' });
    const view = h('div', { class: 'rn-view' }, canvas, flash, h('div', { class: 'rn-hud' }, h('div', {}, score, dist, combo), cells), h('div', { class: 'rn-warn' }, warn), pops, card), status = statusbar([{ text: '', flex: true }, { text: '' }]);
    root.append(menus, view, status);

    // ---------------------------------------------------------------- picture
    let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (_) { menus.remove(); view.replaceChildren(h('p', { class: 'gk-card', text: 'This game needs 3D graphics (WebGL), and this browser has them switched off.' })); return { unmount() { bag.dispose(); } }; }
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, 0.1, 400), trash = [], keep = (o) => { trash.push(o); return o; };
    scene.fog = new THREE.Fog(0xffc890, 28, 128);
    const bend = { value: new THREE.Vector2(0, -0.0011) };                     // the land falls away and curves with distance
    const mat = (o, Type = THREE.MeshLambertMaterial) => { const m = keep(new Type({ vertexColors: true, ...o })); m.onBeforeCompile = (s) => { s.uniforms.uBend = bend; s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xy += uBend * mvPosition.z * mvPosition.z; gl_Position = projectionMatrix * mvPosition;'); }; return m; };
    const lit = mat({}), glow = mat({}, THREE.MeshBasicMaterial), wash = mat({ transparent: true, opacity: 0.32, depthWrite: false }, THREE.MeshBasicMaterial);
    // many small shapes joined into one, coloured by corner: one draw call per object
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), C = new THREE.Color();
    const box = (w, hh, d, x, y, z, c, r = [0, 0, 0]) => [new THREE.BoxGeometry(w, hh, d), x, y, z, c, r];
    const tube = (r, hh, x, y, z, c, rot = [0, 0, 0], n = 12, r2 = r) => [new THREE.CylinderGeometry(r2, r, hh, n), x, y, z, c, rot];
    function join(parts) {
      const P = [], N = [], K = [];
      for (const [geo, x, y, z, c, r] of parts) { const q = geo.toNonIndexed(); q.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(EU.set(...r)), V2.set(1, 1, 1))); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); C.set(c); for (let i = 0; i < q.attributes.position.count; i++) K.push(C.r, C.g, C.b); geo.dispose(); q.dispose(); }
      const o = keep(new THREE.BufferGeometry()); [['position', P], ['normal', N], ['color', K]].forEach(([k, a]) => o.setAttribute(k, new THREE.Float32BufferAttribute(a, 3))); return o;
    }
    // a pool of light on the ground that fades out at its far end and sides
    const pool3 = (w, len, z, c) => { const q = new THREE.PlaneGeometry(1, len, 8, 8), p = q.attributes.position, a = []; C.set(c); for (let i = 0; i < p.count; i++) { const v = 0.5 + p.getY(i) / len, u = p.getX(i) * 2; a.push(C.r, C.g, C.b, (1 - u * u) * (1 - v) * Math.min(1, v * 8)); p.setX(i, p.getX(i) * w * (0.45 + v * 0.55)); } q.setAttribute('color', new THREE.Float32BufferAttribute(a, 4)); q.rotateX(-Math.PI / 2); q.translate(0, 0.235, z); const o = new THREE.Mesh(keep(q), wash); o.frustumCulled = false; return o; };
    const mesh = (parts, m = lit) => { const o = new THREE.Mesh(join(parts), m); o.frustumCulled = false; return o; };
    const rnd = (() => { let s = 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

    const sun = new THREE.DirectionalLight(0xffffff, 2), air = new THREE.HemisphereLight(0xffffff, 0x6a5a48, 1.5), lamp = new THREE.SpotLight(0xfff1c4, 0, 46, 0.5, 0.7, 1.1); sun.position.set(-6, 9, 5); lamp.position.set(0, 1.1, -0.6); lamp.target.position.set(0, 0, -16); scene.add(sun, air);
    // sky: a gradient, a big low sun or moon, stars, and three rows of hills
    const sky = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, haze: { value: new THREE.Color() }, night: { value: 0 }, sunY: { value: 0.16 }, t: { value: 0 } };
    const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(300, 32, 20)), keep(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: sky,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 p; uniform vec3 top, low, haze; uniform float night, sunY, t;
        float hash(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
        void main(){ vec3 d = normalize(p); float y = d.y, a = atan(d.x, -d.z);
          vec3 c = mix(low, top, smoothstep(-.02, .5, y)); vec2 s = vec2(a, y - sunY);
          float r = length(s), disc = smoothstep(.092, .088, r); vec3 warm = mix(vec3(1., .93, .72), vec3(.93, .95, 1.), night);
          c += warm * exp(-r * 5.5) * mix(.42, .16, night); float bands = step(.5, fract((y - sunY) * 46.)) * step(y, sunY); c = mix(c, warm, disc * (1. - bands * .55 * (1. - night)));
          vec2 g = vec2(a, y) * 60., i = floor(g); float h1 = hash(i); vec2 f = fract(g) - vec2(hash(i + 3.), hash(i + 7.)); c += night * (1. - disc) * step(.86, h1) * smoothstep(.09, .0, length(f)) * smoothstep(.06, .3, y) * (.7 + .3 * sin(t * 2. + h1 * 60.));
          float cl = sin(a * 5. + t * .02) * .5 + sin(a * 11. + 2. - t * .03) * .3 + sin(a * 23.) * .2; c = mix(c, mix(low, vec3(1.), .5), smoothstep(.035, .0, abs(y - .27 - cl * .012) - max(0., cl) * .018) * .32 * (1. - night * .8));
          for (int k = 0; k < 3; k++) { float n = float(k), hh = .085 - n * .03 + (sin(a * (5. + n * 3.) + n * 2.) * .5 + sin(a * (13. + n * 5.) + n) * .28 + sin(a * 31.) * .1) * (.035 - n * .006); c = mix(c, mix(mix(top, low, .45), haze, .25 + n * .33) * (.92 - .1 * n), smoothstep(hh + .0025, hh, y)); }
          c = mix(c, haze, smoothstep(.02, -.03, y)); gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
}` }))); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);

    // land that repeats every L metres; two copies leapfrog
    const land = [0, 1].map(() => new THREE.Group()); land.forEach((o) => scene.add(o));
    const many = (parts, list, m = lit) => { const geo = join(parts); land.forEach((o) => { const im = new THREE.InstancedMesh(geo, m, list.length); trash.push(im); im.frustumCulled = false; list.forEach(([x, y, z, s = 1, r = 0, c], i) => { im.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(EU.set(0, r, 0)), V2.setScalar(s))); if (c) im.setColorAt(i, C.set(c)); }); o.add(im); }); };
    const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)), strip = (w, y, x, c) => { const q = new THREE.PlaneGeometry(w, L, Math.max(1, Math.round(w / 12)), 40); return [q, x, y, -L / 2, c, [-Math.PI / 2, 0, 0]]; };
    { const ground = join([strip(130, -0.12, -69, '#6fa445'), strip(130, -0.12, 69, '#6fa445'), strip(9.6, -0.02, 0, '#8b7a6a')]); land.forEach((o) => { const q = new THREE.Mesh(ground, lit); q.frustumCulled = false; o.add(q); }); }
    many([box(1.75, 0.1, 0.3, 0, 0.03, 0, '#6b4a33')], row(600, (i) => [((i % 3) - 1) * LW, 0, -(Math.floor(i / 3) + 0.5) * 0.8, 1, (rnd() - 0.5) * 0.04, rnd() < 0.5 ? '#ffffff' : '#cfc3b8']));
    many([box(0.09, 0.13, 2.02, -0.6, 0.13, 0, '#8f8f98'), box(0.09, 0.13, 2.02, 0.6, 0.13, 0, '#8f8f98'), box(0.05, 0.015, 2.02, -0.6, 0.2, 0, '#eef2fa'), box(0.05, 0.015, 2.02, 0.6, 0.2, 0, '#eef2fa')], row(240, (i) => [((i % 3) - 1) * LW, 0, -(Math.floor(i / 3) + 0.5) * 2]));
    many([box(0.2, 0.13, 0.2, 0, 0, 0, '#ffffff')], row(420, () => [(rnd() - 0.5) * 9.4, 0, -rnd() * L, 0.4 + rnd() * 0.8, rnd() * 3, ['#a3917f', '#77685a', '#b7a893'][Math.floor(rnd() * 3)]]));
    const side = (a, b) => (rnd() < 0.5 ? -1 : 1) * (a + rnd() * (b - a));
    many([box(0.07, 0.5, 0.07, -0.1, 0.2, 0, '#7dbb4c', [0, 0, 0.2]), box(0.07, 0.62, 0.07, 0, 0.25, 0.05, '#93cc5c'), box(0.07, 0.44, 0.07, 0.11, 0.18, 0, '#6aa83f', [0, 0, -0.25])], row(ctx.isMobile ? 260 : 620, () => [side(5, 24), -0.1, -rnd() * L, 0.6 + rnd() * 0.9, rnd() * 3]));
    many([box(0.06, 0.34, 0.06, 0, 0.1, 0, '#5c9a3a'), box(0.2, 0.12, 0.2, 0, 0.32, 0, '#ffffff'), box(0.08, 0.14, 0.08, 0, 0.33, 0, '#ffd23f')], row(110, () => [side(5.2, 18), -0.1, -rnd() * L, 0.8 + rnd() * 0.6, rnd() * 3, ['#ffffff', '#ffb3c6', '#ffd9a0', '#c9b6ff'][Math.floor(rnd() * 4)]]));
    many([box(0.5, 2.2, 0.5, 0, 1, 0, '#6b4632'), box(2.6, 1.1, 2.6, 0, 2.5, 0, '#4f8f3a'), box(2, 1, 2, 0.1, 3.5, 0, '#62a546'), box(1.2, 0.8, 1.2, 0, 4.3, 0.1, '#7cbd55')], row(34, () => [side(9, 40), -0.1, -rnd() * L, 0.8 + rnd() * 0.8, rnd() * 3]));
    many([box(0.4, 1.4, 0.4, 0, 0.6, 0, '#5d3f2d'), tube(1.5, 2.2, 0, 2, 0, '#2f6b45', [0, 0, 0], 6, 0.5), tube(1.15, 1.9, 0, 3.3, 0, '#3a7d50', [0, 0, 0], 6, 0.3), tube(0.75, 1.6, 0, 4.5, 0, '#48915d', [0, 0, 0], 6, 0)], row(30, () => [side(10, 48), -0.1, -rnd() * L, 0.9 + rnd() * 0.9, rnd() * 3]));
    many([box(0.16, 6, 0.16, 0, 3, 0, '#4a4f5c'), box(9.8, 0.14, 0.14, 4.7, 5.7, 0, '#4a4f5c'), box(0.16, 6, 0.16, 9.4, 3, 0, '#4a4f5c'), box(0.12, 0.4, 0.12, 2.4, 5.45, 0, '#c96f4a'), box(0.12, 0.4, 0.12, 4.7, 5.45, 0, '#c96f4a'), box(0.12, 0.4, 0.12, 7, 5.45, 0, '#c96f4a')], row(5, (i) => [-4.7, 0, -i * 32 - 10]));
    many([[new THREE.BoxGeometry(0.022, 0.022, L, 1, 1, 60), 0, 5.2, -L / 2, '#5a5563', [0, 0, 0]]], [-LW, 0, LW].map((x) => [x, 0, 0]));
    many([box(3.4, 2.2, 3, 0, 1, 0, '#f1dfc2'), box(3.9, 0.35, 3.5, 0, 2.25, 0, '#b1452f'), box(2.6, 0.7, 2.4, 0, 2.7, 0, '#c9553c'), box(0.8, 1.3, 0.06, -0.7, 0.55, 1.51, '#7a4a30'), box(0.5, 1.1, 0.5, 1, 3.2, -0.6, '#8a5a44')], [[-14, -0.1, -36, 1.1, 0.5], [17, -0.1, -92, 1.2, -0.7], [-19, -0.1, -128, 1, 0.3]]);
    many([box(0.75, 0.7, 0.05, 0.7, 1.15, 1.52, '#ffe08a')], [[-14, -0.1, -36, 1.1, 0.5], [17, -0.1, -92, 1.2, -0.7], [-19, -0.1, -128, 1, 0.3]], glow);
    many([box(0.12, 3, 0.12, 0, 1.5, 0, '#3b3f49'), box(0.42, 0.95, 0.3, 0, 3.1, 0, '#22252d')], [[-4.4, 0, -58], [4.4, 0, -138]]);
    many([box(0.2, 0.2, 0.06, 0, 3.34, 0.16, '#5d2a26'), box(0.2, 0.2, 0.06, 0, 3.1, 0.16, '#5d4b22'), box(0.22, 0.22, 0.06, 0, 2.86, 0.17, '#4dff8c')], [[-4.4, 0, -58], [4.4, 0, -138]], glow);

    // the rover, built like the one on the desk: dark plate, yellow wheels, a breadboard with wires, two eyes for the ultrasonic sensor, a camera on a mast
    const rover = new THREE.Group(), body = new THREE.Group(), wheels = [], shadow = new THREE.Mesh(keep(new THREE.CircleGeometry(0.95, 24)), keep(new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false })));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.215; shadow.scale.set(0.85, 1.15, 1);
    body.add(mesh([box(1, 0.1, 1.6, 0, 0.5, 0, '#23262e'), box(1, 0.08, 1.6, 0, 0.72, 0, '#2d313b'), ...[-0.4, 0.4].flatMap((x) => [-0.65, 0.65].map((z) => box(0.07, 0.22, 0.07, x, 0.61, z, '#d9a441'))), box(0.62, 0.09, 0.42, 0, 0.8, 0.42, '#f4f4ee'), box(0.62, 0.02, 0.03, 0, 0.85, 0.3, '#e2452f'), box(0.5, 0.07, 0.4, 0, 0.8, -0.08, '#1e7fa8'), box(0.18, 0.05, 0.14, 0.08, 0.86, -0.08, '#11151c'),
      box(0.16, 0.16, 0.62, -0.34, 0.6, 0.1, '#3a8f5a'), box(0.16, 0.16, 0.62, 0.34, 0.6, 0.1, '#3a8f5a'), box(0.72, 0.3, 0.08, 0, 0.88, -0.74, '#2a6fb0'), box(0.07, 0.62, 0.07, 0, 1.1, 0.02, '#3b3f49'), box(0.4, 0.26, 0.3, 0, 1.5, 0, '#22252d'), box(0.03, 0.7, 0.03, 0.4, 1.1, 0.7, '#14161b'),
      ...[['#e2452f', -0.2, 0.2], ['#f6c21c', -0.08, 0.12], ['#43b548', 0.06, -0.15], ['#37b6e6', 0.2, -0.25]].flatMap(([c, x, r]) => [box(0.035, 0.035, 0.5, x, 0.96, 0.18, c, [0.25, r, 0]), box(0.035, 0.14, 0.035, x - r * 0.25, 0.9, 0.4, c)])]));
    const eyes = mesh([tube(0.12, 0.1, -0.2, 0.9, -0.81, '#d8f3ff', [Math.PI / 2, 0, 0]), tube(0.12, 0.1, 0.2, 0.9, -0.81, '#d8f3ff', [Math.PI / 2, 0, 0]), tube(0.08, 0.08, 0, 1.5, -0.18, '#7fe0ff', [Math.PI / 2, 0, 0]), box(0.09, 0.09, 0.03, -0.36, 0.62, 0.81, '#ff4a3a'), box(0.09, 0.09, 0.03, 0.36, 0.62, 0.81, '#ff4a3a'), box(0.06, 0.06, 0.06, 0.4, 1.47, 0.7, '#ff7a3a')], glow); body.add(eyes);
    const wheelGeo = join([tube(0.34, 0.26, 0, 0, 0, '#1b1c21', [0, 0, Math.PI / 2], 14), tube(0.21, 0.29, 0, 0, 0, '#f6c21c', [0, 0, Math.PI / 2], 10), tube(0.35, 0.1, 0, 0, 0, '#f6c21c', [0, 0, Math.PI / 2], 14), box(0.3, 0.09, 0.34, 0, 0, 0, '#c98f10')]);
    [-0.62, 0.62].forEach((x) => [-0.55, 0.55].forEach((z) => { const w = new THREE.Mesh(wheelGeo, lit); w.position.set(x, 0.5, z); wheels.push(w); body.add(w); })); body.add(lamp, lamp.target); const beam = pool3(5, 15, -8, '#ffe9a8'); body.add(beam); rover.add(body, shadow); scene.add(rover);

    // things on the track: made once per kind, then reused
    const zig = (c, y, w) => row(6, (i) => box(w, 0.03, 0.62, -0.78 + i * 0.31, y, (i % 2 ? 0.17 : -0.17) - 0.7, c, [0, (i % 2 ? 1 : -1) * 0.75, 0]));
    const corner = (c) => [-1, 1].flatMap((x) => [0, 1].flatMap((y) => [box(0.42, 0.055, 0.055, x * 0.84, 0.12 + y * 1.1, -0.7, c), box(0.055, 0.34, 0.055, x * 1.03, 0.27 + y * 0.8, -0.7, c)]));
    const car = (z, len, c, c2, front) => [box(1.95, 2.5, len, 0, 1.75, z - len / 2, c), box(2, 0.32, len, 0, 1.0, z - len / 2, c2), box(1.75, 0.22, len, 0, 3.1, z - len / 2, '#d9dde5'), box(1.6, 0.4, len - 1, 0, 0.36, z - len / 2, '#22252d'), ...(front ? [box(1.6, 0.85, 0.08, 0, 2.25, z + 0.02, '#16202e'), box(2.05, 0.5, 0.3, 0, 0.45, z + 0.08, '#f0b429')] : [])];
    const lamps = (z, len) => row(Math.floor(len / 1.5), (i) => [-1, 1].map((s) => box(0.05, 0.7, 0.85, s * 0.99, 2.15, z - 1.1 - i * 1.5, '#ffe7a6'))).flat();
    const MAKE = {
      rock: () => [mesh([box(1.2, 0.95, 1, -0.1, 0.55, -0.8, '#7d7f8a', [0.2, 0.5, 0.1]), box(0.85, 0.75, 0.8, 0.42, 0.45, -0.5, '#96989f', [0.1, 1, 0.3]), box(0.6, 0.5, 0.6, -0.5, 0.4, -0.35, '#696b76', [0.4, 0.3, 0]), box(0.7, 0.5, 0.7, 0.05, 1.12, -0.9, '#a9abb2', [0.3, 0.8, 0.2]), box(0.5, 0.06, 0.4, 0.05, 1.4, -0.9, '#7dbb4c', [0.3, 0.8, 0.2])])],
      cart: () => [mesh([box(1.6, 0.2, 2.7, 0, 0.55, -1.5, '#c9782c'), ...[-0.62, 0.62].flatMap((x) => [-0.6, -2.4].map((z) => tube(0.27, 0.12, x, 0.36, z, '#24262d', [0, 0, Math.PI / 2]))), tube(0.36, 0.95, -0.36, 1.12, -0.75, '#2f6fae'), tube(0.36, 0.95, 0.38, 1.12, -0.85, '#d6452f'), box(1.15, 0.7, 0.9, 0, 1, -2.05, '#a87443'), box(1.2, 0.1, 0.95, 0, 1.2, -2.05, '#7c5430'), box(1.62, 0.16, 0.05, 0, 0.55, -0.13, '#ffd23f'), box(0.3, 0.17, 0.06, -0.4, 0.55, -0.12, '#22252d'), box(0.3, 0.17, 0.06, 0.3, 0.55, -0.12, '#22252d')]), mesh([box(0.16, 0.16, 0.08, -0.65, 0.78, -0.15, '#ff5a3a'), box(0.16, 0.16, 0.08, 0.65, 0.78, -0.15, '#ff5a3a')], glow)],
      log: () => [mesh([tube(0.24, 2, 0, 0.42, -0.35, '#7a4d2f', [0, 0, Math.PI / 2], 9), tube(0.19, 0.04, -1.01, 0.42, -0.35, '#dcb07a', [0, 0, Math.PI / 2], 9), tube(0.19, 0.04, 1.01, 0.42, -0.35, '#dcb07a', [0, 0, Math.PI / 2], 9), box(0.09, 0.3, 0.09, 0.3, 0.68, -0.3, '#8d5c39', [0, 0, -0.4]), box(0.5, 0.05, 0.3, -0.35, 0.65, -0.3, '#7dbb4c')])],
      train: () => [mesh([...car(0, 10.6, '#d6452f', '#f4ead6', true), ...car(-11.2, 11, '#c93f2b', '#f4ead6'), ...car(-22.8, 11.2, '#c93f2b', '#f4ead6'), box(0.5, 0.5, 33, 0, 0.6, -17, '#22252d')]), mesh([...lamps(-0.6, 9.5), ...lamps(-11.6, 10.4), ...lamps(-23.2, 10.6), box(0.34, 0.24, 0.1, -0.68, 1.35, 0.03, '#fffbe0'), box(0.34, 0.24, 0.1, 0.68, 1.35, 0.03, '#fffbe0'), box(0.3, 0.2, 0.1, 0, 2.95, 0.03, '#fffbe0')], glow), (() => { const o = pool3(3.4, 17, 0, '#fff2bd'); o.geometry.rotateY(Math.PI); o.geometry.translate(0, 0, 8.5); return o; })()],
      crack: () => { const q = mesh(corner('#5dff9b'), glow); q.name = 'frame'; return [mesh([...zig('#ff8a2b', 0.225, 0.2), ...zig('#fff0b0', 0.236, 0.07)], glow), q]; },
      cell: () => [mesh([tube(0.24, 0.72, 0, 0.95, -0.4, '#36c46b'), tube(0.245, 0.14, 0, 0.72, -0.4, '#1f7e43'), tube(0.1, 0.1, 0, 1.36, -0.4, '#e8edf2')]), mesh([box(0.07, 0.26, 0.03, 0, 1, -0.15, '#eaffef'), box(0.22, 0.07, 0.03, 0, 1, -0.15, '#eaffef')], glow)],
    };
    const pool = {}, shown = new Map();
    const take = (k) => { const o = (pool[k] = pool[k] || []).pop(); if (o) { o.visible = true; return o; } const n = new THREE.Group(); n.add(...(MAKE[k].proto = MAKE[k].proto || MAKE[k]()).map((m) => m.clone())); scene.add(n); return n; };
    const drop = (id) => { const o = shown.get(id); o.visible = false; pool[o.userData.k].push(o); shown.delete(id); };
    // sparks and dust
    const N = 90, bits = [], dots = new THREE.InstancedMesh(join([box(1, 1, 1, 0, 0, 0, '#ffffff')]), glow, N); trash.push(dots); dots.frustumCulled = false; scene.add(dots); for (let i = 0; i < N; i++) dots.setColorAt(i, C.set('#fff'));
    const puff = (n, x, y, z, cols, pow, size = 0.1) => { for (let i = 0; i < n; i++) { if (bits.length >= N) bits.shift(); bits.push({ x, y, z, vx: (Math.random() - 0.5) * pow, vy: Math.random() * pow * 0.8, vz: (Math.random() - 0.3) * pow, t: 0, life: 0.35 + Math.random() * 0.45, s: size * (0.6 + Math.random()), c: cols[i % cols.length] }); } };

    // ---------------------------------------------------------------- moving the picture
    const A = new THREE.Color();
    function mood(d) {
      const D = d % 3600; let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= D) i++; const a = SKY[i], b = SKY[i + 1], t = clamp((D - a[0]) / (b[0] - a[0]), 0, 1), e = t * t * (3 - 2 * t);
      sky.top.value.lerpColors(a[1], b[1], e); sky.low.value.lerpColors(a[2], b[2], e); sky.haze.value.lerpColors(a[3], b[3], e); scene.fog.color.copy(sky.haze.value); sun.color.lerpColors(a[4], b[4], e); sun.intensity = lerp(a[5], b[5], e); const n = lerp(a[6], b[6], e);
      sky.night.value = n; sky.sunY.value = lerp(0.17, 0.3, n); air.color.copy(A.copy(sky.low.value).lerp(sky.top.value, 0.4)).lerp(C.set('#ffffff'), 0.45); air.intensity = lerp(1.7, 0.95, n); lamp.intensity = n * 90; beam.visible = n > 0.05; wash.opacity = 0.12 + n * 0.5;
    }
    function place(dt) {
      const gs = g, d = gs.d, off = d % L; land[0].position.z = off + 12; land[1].position.z = off + 12 - L; if (!calm) bend.value.x = Math.sin(d / 210) * 0.00042;
      const lean = gs.lane - 1 - gs.x; rover.position.set(gs.x * LW, 0, 0); body.position.y = gs.y + (state === 'over' ? 0 : Math.abs(Math.sin(d * 3.9)) * 0.018); body.rotation.set(gs.y > 0 ? clamp(gs.vy * 0.035, -0.22, 0.26) : 0, -lean * 0.42, -lean * 0.14 + (state === 'over' ? 0.35 : 0)); shadow.scale.setScalar(1 / (1 + gs.y * 0.5)); shadow.material.opacity = 0.32 / (1 + gs.y);
      wheels.forEach((w) => { w.rotation.x = -(roll % 6.283); }); body.visible = !(gs.safe > 0 && state === 'play' && Math.floor(gs.safe * 11) % 2); eyes.visible = true;
      for (const o of gs.objs) { if (o.hit && (o.kind === 'cell')) { if (shown.has(o.id)) drop(o.id); continue; } let m = shown.get(o.id); if (!m) { m = take(o.kind); m.userData.k = o.kind; shown.set(o.id, m); }
        m.position.set(o.x * LW, 0, -o.z); if (o.kind === 'cell') { m.position.y = Math.sin(clock * 4) * 0.1; m.rotation.y = clock * 2.4; } if (o.kind === 'crack') { const f = m.children[1], k = clamp((o.z - 6) / 34, 0, 1); f.visible = o.z < 40 && (o.hit || !o.done); f.scale.setScalar(o.hit ? 1.12 : 1 + k * 0.9); f.position.y = -k * 0.2; } }
      for (const id of [...shown.keys()]) if (!gs.objs.some((o) => o.id === id)) drop(id);
      for (let i = 0; i < N; i++) { const p = bits[i]; if (p) { p.t += dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt + (state === 'over' ? 0 : gs.v * dt * 0.6); } M.compose(p ? V.set(p.x, p.y, p.z) : V.set(0, -50, 0), Q.identity(), V2.setScalar(p && p.t < p.life ? p.s * (1 - p.t / p.life) : 0.0001)); dots.setMatrixAt(i, M); if (p) dots.setColorAt(i, C.set(p.c)); }
      while (bits.length && bits[0].t > bits[0].life) bits.shift(); dots.instanceMatrix.needsUpdate = true; if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
      const tall = cam.aspect < 1, sp = clamp((gs.v - 13) / 20, 0, 1), sh = calm ? 0 : shake; cam.fov = (tall ? 74 : 58) + (calm ? 0 : sp * 9); cam.position.set(gs.x * LW * 0.62 + (Math.random() - 0.5) * sh, (tall ? 4.6 : 3.55) + gs.y * 0.2 + (Math.random() - 0.5) * sh, tall ? 7.2 : 6.1); cam.lookAt(gs.x * LW * 0.72, 1.05, -8); cam.rotation.z += calm ? 0 : lean * 0.018; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); warn.forEach((e, i) => { if (e.className) mark(e, i); }); dome.position.copy(cam.position); sky.t.value = clock; mood(d);
    }
    const pop = (t, cls = '') => { const e = h('span', { class: cls, text: t }); e.style.left = 50 + g.x * 14 + '%'; pops.append(e); setTimeout(() => e.remove(), 800); if (pops.children.length > 6) pops.firstChild.remove(); };
    const mark = (e, lane) => { V.set((lane - 1) * LW, 0.4, -5).project(cam); e.style.left = (V.x * 0.5 + 0.5) * 100 + '%'; };
    let hornT = 0; const alarm = (lane) => { const e = warn[lane]; mark(e, lane); bump(e, 'on'); clearTimeout(hornT); hornT = setTimeout(() => { e.className = ''; }, 2600); };
    let hud = '';
    function tell() {
      const s = [g.total(), Math.floor(g.d), g.lives, g.combo, best].join(); if (s === hud) return; hud = s; score.textContent = g.total().toLocaleString(); dist.textContent = `${Math.floor(g.d).toLocaleString()} m · ${Math.round(g.v * 3.6)} km/h`;
      if (cells.childElementCount !== 3) cells.replaceChildren(h('i'), h('i'), h('i')); [...cells.children].forEach((c, i) => c.classList.toggle('on', i < g.lives)); cells.setAttribute('aria-label', `${g.lives} of 3 batteries left`); combo.textContent = g.combo > 1 ? `×${Math.min(8, g.combo)}` : ''; status.set(0, `${g.cracks} ${g.cracks === 1 ? 'crack' : 'cracks'} marked`); status.set(1, 'Best ' + best.toLocaleString());
    }
    const bump = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
    function events() {
      for (const e of g.events.splice(0)) {
        const x = g.x * LW;
        if (e.t === 'turn') snd.note(330, 440, 0.07, 'triangle', 0.05); else if (e.t === 'hop') snd.note(240, 620, 0.16, 'triangle', 0.07); else if (e.t === 'land') { snd.hiss(0.09, 0.08, 500, 200); puff(6, x, 0.25, 0.4, ['#d8c6ae', '#b7a893'], 2.4); }
        else if (e.t === 'mark') { const n = Math.min(8, g.combo); snd.tune([523, 659, 784].map((f) => f * 2 ** ((n - 1) / 12)), 0.045, 'square', 0.028); pop(`Crack marked +${e.p}`); puff(14, x, 0.4, -0.6, ['#ffb347', '#fff0b0', '#5dff9b'], 5); if (n > 1) bump(combo, 'hit'); }
        else if (e.t === 'cell') { snd.tune([659, 880, 1175], 0.07, 'triangle', 0.06); pop('Charged', 'good'); puff(16, x, 1, -0.4, ['#5dff9b', '#eaffef'], 5); } else if (e.t === 'crash') { snd.hiss(0.32, 0.3, 1400, 120); snd.note(150, 45, 0.3, 'sawtooth', 0.09); shake = 0.55; slow = 0.3; if (!calm) bump(flash, 'hit'); puff(26, x, 0.7, -0.9, ['#ffd23f', '#ff7a3a', '#5d5f69'], 8, 0.14); }
        else if (e.t === 'horn') { snd.note(311, 309, 0.7, 'sawtooth', 0.035); snd.note(392, 390, 0.7, 'sawtooth', 0.03); alarm(e.lane); } else if (e.t === 'over') over();
      }
    }
    const commit = () => { const s = g.total(), nb = (state === 'play' || state === 'paused') && s > best; if (nb) { best = s; store.set(BEST, s); } return nb; };
    function over() {
      const s = g.total(), nb = commit(); state = 'over'; shake = 0.7; snd.tune([392, 330, 262, 196], 0.14, 'triangle', 0.08);
      setTimeout(() => { if (alive && state === 'over') card.show({ title: nb ? 'New best run' : 'Out of battery', table: [['Score', s.toLocaleString()], ['Distance', `${Math.floor(g.d).toLocaleString()} m`], ['Cracks marked', `${g.cracks} of ${g.cracks + g.missed}`], ['Longest streak', String(g.top)]], buttons: [['Drive again', start], ['See the real rover', () => ctx.openApp('browser', { projectId: 'railway-rover' })]] }); }, 750);
    }
    function start() { commit(); for (const id of [...shown.keys()]) drop(id); clearTimeout(hornT); warn.forEach((e) => { e.className = ''; }); g = createRun(); state = 'play'; bits.length = 0; shake = slow = 0; card.show(null); canvas.focus({ preventScroll: true }); snd.tune([262, 392, 523], 0.08); kick(); }
    function pause() { byMenu = false; if (state === 'play') { state = 'paused'; card.show({ title: 'Paused', lines: ['The rover is waiting at the signal.'], buttons: [['Carry on', pause], ['New run', start]] }); } else if (state === 'paused') { state = 'play'; const t = g.objs.find((o) => o.kind === 'train' && o.z > 40); if (t) alarm(t.lane); card.show(null); canvas.focus({ preventScroll: true }); } kick(); }
    function step(dt) {
      clock += dt; shake = Math.max(0, shake - dt * 1.5); const k = slow > 0 ? 0.3 : 1; slow = Math.max(0, slow - dt);
      if (state === 'play') { let left = dt * k; while (left > 0 && state === 'play') { const s = Math.min(1 / 60, left); g.step(s); left -= s; roll += g.v * s * 2.9; events(); } if (g.y === 0 && Math.random() < dt * 26) puff(1, g.x * LW + (Math.random() - 0.5), 0.2, 0.9, ['#c9b79f', '#a3917f'], 1.4, 0.09); }
      else if (state === 'ready') { g.d += 7 * dt; g.v = 7; roll += 20 * dt; }                                       // the rover rolls along behind the first card
    }
    let shownWin = null;
    function frame(now) {
      raf = 0; if (!alive) return; const dt = clamp((now - last) / 1000, 0, 0.1); last = Math.max(last, now); shownWin = shownWin || root.closest('.dx-win'); const hid = shownWin && shownWin.style.visibility === 'hidden';
      if (!hid) { step(dt); place(dt); tell(); renderer.render(scene, cam); } else if (state !== 'play') { small = true; renderer.setSize(1, 1, false); return; /* minimised: the memory of the picture goes back */ } if (state === 'play' || (state === 'ready' && !calm && !hid) || bits.length || shake > 0) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && alive) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function size() { const w = view.clientWidth, hh = view.clientHeight; if (!w || !hh || (small && shownWin && shownWin.style.visibility === 'hidden')) return; small = false; const pr = Math.min(ctx.isMobile ? 1.6 : 2, devicePixelRatio || 1); if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(hh * pr)) { if (renderer.getPixelRatio() !== pr) renderer.setPixelRatio(pr); renderer.setSize(w, hh, false); } cam.aspect = w / hh; place(0); tell(); renderer.render(scene, cam); kick(); }
    const go = { left: () => g.left(), right: () => g.right(), hop: () => g.hop() }, act = (k) => { if (state === 'play') { go[k](); events(); } };
    bag.on(menus, 'focusin', () => { if (state === 'play') { pause(); byMenu = true; } });                       // the game waits while the menu has the keyboard; Pause in that menu then keeps it paused
    bag.on(root, 'keydown', (e) => {
      if (e.target.closest('.kx-menubar, .kx-modal-shield')) return; if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'F2') { e.preventDefault(); start(); return; } if (k === 'p' || (k === 'Escape' && state === 'play')) { e.preventDefault(); if (!e.repeat) pause(); return; }
      if (state !== 'play') { if (e.target.tagName !== 'BUTTON' && !e.repeat && (k === 'Enter' || (k === ' ' && state !== 'over'))) { e.preventDefault(); if (state === 'paused') pause(); else start(); } return; }
      const f = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'hop', w: 'hop', ' ': 'hop' }[k]; if (f) { e.preventDefault(); if (!e.repeat) act(f); } else if (k === 'ArrowDown') e.preventDefault();
    });
    const from = new Map();                                                     // a swipe counts as soon as it is long enough; a tap on a side changes track. By finger, so two quick thumbs both count
    bag.on(canvas, 'pointerdown', (e) => { canvas.focus({ preventScroll: true }); from.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } });
    bag.on(canvas, 'pointermove', (e) => { const a = from.get(e.pointerId); if (!a) return; const x = e.clientX - a[0], y = e.clientY - a[1]; if (Math.hypot(x, y) < 26) return; from.delete(e.pointerId); if (Math.abs(x) > Math.abs(y)) act(x < 0 ? 'left' : 'right'); else if (y < 0) act('hop'); });
    bag.on(canvas, 'pointerup', (e) => { if (!from.delete(e.pointerId)) return; const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; act(x < 0.36 ? 'left' : x > 0.64 ? 'right' : 'hop'); }); bag.on(canvas, 'pointercancel', (e) => { from.delete(e.pointerId); });
    bag.on(document, 'visibilitychange', () => { if (document.hidden && state === 'play') pause(); }); bag.on(window, 'blur', () => { if (state === 'play') pause(); });      // no key-up arrives while another window has the keyboard
    const ro = new ResizeObserver(size); ro.observe(view); size();
    card.show({ title: 'Track Run', lines: ['Mark the cracks. Miss everything else.', ctx.isMobile ? 'Swipe to change track, swipe up to hop.' : 'Left and Right change track, Up hops.'], buttons: [['Drive', start], ['See the real rover', () => ctx.openApp('browser', { projectId: 'railway-rover' })]] });
    root.__run = { get g() { return g; }, get state() { return state; }, start, act, info: () => renderer.info.render, step: (n) => { for (let i = 0; i < n && state === 'play'; i++) step(1 / 60); place(0); tell(); renderer.render(scene, cam); } };
    return { onResize: size, onFocus() { if (small) size(); kick(); }, onBlur() { if (state === 'play') pause(); setTimeout(kick, 400); /* by then a minimised window is out of sight */ }, unmount() { commit(); alive = false; cancelAnimationFrame(raf); ro.disconnect(); bag.dispose(); trash.forEach((o) => o.dispose()); renderer.dispose(); renderer.forceContextLoss(); } };
  },
};
