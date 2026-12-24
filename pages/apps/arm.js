// Robotic Arm: a 3D version of the five-joint arm. Drag the target and the arm works out its own angles,
// or move each servo by hand. Every move is shown as the same six-byte frame the real one sends to its Arduino.
import * as THREE from 'three';
import { setupRoot, menubar, statusbar, msgbox, h } from './projects.kit.js';

const D = Math.PI / 180;
const L0 = 1.15, L1 = 2.1, L2 = 1.9, L3 = 0.95;       // base height, upper arm, forearm, wrist to fingertip
const JOINTS = [
  { key: 'base', name: 'Base', min: 0, max: 180, home: 90 },
  { key: 'shoulder', name: 'Shoulder', min: 15, max: 165, home: 100 },
  { key: 'elbow', name: 'Elbow', min: 0, max: 150, home: 78 },
  { key: 'wrist', name: 'Wrist', min: 0, max: 180, home: 90 },
  { key: 'claw', name: 'Claw', min: 20, max: 90, home: 80 },
];
const BLOCKS = [['green', 0x35b04a], ['red', 0xe2452f], ['yellow', 0xf6c21c]];   // the three LEGO markers
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Shoulder, elbow and wrist angles (degrees) that put the fingertips at distance r and height y, claw pointing down. */
export function solve(r, y) {
  const wy = y + L3 - L0, d = clamp(Math.hypot(r, wy), 0.35, L1 + L2 - 0.02);
  const k = d / (Math.hypot(r, wy) || 1), rr = r * k, yy = wy * k;
  const bend = Math.acos(clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));   // 0 = straight
  const sh = Math.atan2(yy, rr) + Math.atan2(L2 * Math.sin(bend), L1 + L2 * Math.cos(bend));
  const fore = sh - bend;                       // forearm angle from the horizontal
  return { shoulder: sh / D, elbow: bend / D, wrist: (fore + Math.PI / 2) / D };
}
/** The frame the Arduino expects: a header, then one byte per joint. */
export const frameOf = (a) => [0xAA, ...JOINTS.map((j) => clamp(Math.round(a[j.key]), 0, 180))];

export default {
  id: 'arm', title: 'Robotic Arm', icon: 'arm', size: [820, 580], minSize: [340, 420], single: true, resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root);
    const a = {}, want = {};
    JOINTS.forEach((j) => { a[j.key] = j.home; want[j.key] = j.home; });
    let mode = 'follow', held = null, delivered = 0, sent = 0, alive = true, raf = 0, last = 0, lastFrame = '', demo = null, moved = 0, seen = NaN, win = null, still = 0, small = false, sw = 0, sh = 0;
    const target = new THREE.Vector3(0, 1.2, 2.6);

    // ---------------------------------------------------------------- window
    const menus = menubar([
      { label: '&Arm', items: [
        { label: '&Home position', shortcut: 'H', action: () => home() },
        { label: '&Open or close claw', shortcut: 'E', action: () => claw() },
        { label: '&Turn base 45 degrees', shortcut: 'Space', action: () => turn() },
        { sep: true },
        { label: '&Put the blocks back', action: () => resetBlocks() },
        { sep: true }, { label: 'E&xit', action: () => ctx.close() },
      ] },
      { label: '&Mode', items: [
        { label: '&Follow the pointer', checked: () => mode === 'follow', action: () => setMode('follow') },
        { label: '&Servo by servo', checked: () => mode === 'manual', action: () => setMode('manual') },
        { label: '&Watch a demo', checked: () => mode === 'demo', action: () => setMode('demo') },
      ] },
      { label: '&Help', items: [
        { label: '&How to drive', action: () => help() },
        { label: '&About the real one', action: () => ctx.openApp('browser', { projectId: 'robotic-arm' }) },
      ] },
    ]);
    const canvas = h('canvas', { class: 'arm-cv', tabindex: '0', 'aria-label': 'Robotic arm. Drag to move it, E for the claw, Space to turn the base.' });
    const hint = h('p', { class: 'arm-hint', text: '' });
    const sliders = {};
    const rows = JOINTS.map((j) => {
      const out = h('output', { text: j.home + '°' });
      const input = h('input', { type: 'range', min: j.min, max: j.max, value: j.home, 'aria-label': j.name });
      input.addEventListener('input', () => { if (mode !== 'manual') setMode('manual'); want[j.key] = Number(input.value); if (j.key === 'claw') bClaw.textContent = clawShut() ? 'Open claw' : 'Close claw'; });
      sliders[j.key] = { input, out };
      return h('label', { class: 'arm-row' }, h('span', { text: j.name }), input, out);
    });
    const bytes = h('div', { class: 'arm-bytes', 'aria-label': 'Last frame sent' });
    const ack = h('div', { class: 'arm-ack', text: 'ACK' });
    const bClaw = h('button', { class: 'xp-btn', type: 'button', text: 'Close claw' });
    const bTurn = h('button', { class: 'xp-btn', type: 'button', text: 'Turn base' });
    const bDemo = h('button', { class: 'xp-btn', type: 'button', text: 'Watch a demo' });
    bClaw.addEventListener('click', () => claw()); bTurn.addEventListener('click', () => turn());
    bDemo.addEventListener('click', () => setMode(mode === 'demo' ? 'follow' : 'demo'));
    const status = statusbar([{ text: '', flex: true }, { text: 'Blocks in tray: 0 of 3', width: 160 }]);
    const view = h('div', { class: 'arm-view' }, canvas, hint);
    root.append(menus, h('div', { class: 'arm-main' }, view,
      h('div', { class: 'arm-panel xp-scroll' }, h('fieldset', {}, h('legend', { text: 'Servos' }), rows),
        h('div', { class: 'arm-btns' }, bClaw, bTurn, bDemo),
        h('fieldset', {}, h('legend', { text: 'Serial frame' }), bytes, ack))), status);

    // ---------------------------------------------------------------- scene
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fcdf7);
    const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    scene.add(new THREE.HemisphereLight(0xd9ecff, 0x7a5a36, 1.35));
    const sun = new THREE.DirectionalLight(0xfff0d2, 3); sun.position.set(-5, 8, 4); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 }); sun.shadow.normalBias = 0.03;
    scene.add(sun);
    const mats = [], geos = [];
    const M = (color, roughness = 0.6, extra = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness, ...extra }); mats.push(m); return m; };
    const add = (geo, mat, x, y, z, parent = scene) => { geos.push(geo); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
    const box = (w, hh, d) => new THREE.BoxGeometry(w, hh, d), cyl = (r, hh, n = 24) => new THREE.CylinderGeometry(r, r, hh, n);
    const white = M(0xf0f2f5), blue = M(0x1f5fae, 0.45), dark = M(0x2a2f39, 0.5), orange = M(0xf08c1e, 0.5), steel = M(0xb9c0cb, 0.35, { metalness: 0.5 });
    // desk with voxel planks
    const wood = [M(0xc98d52), M(0xc08447), M(0xd0975c)];
    for (let i = -7; i <= 7; i++) add(box(1.16, 0.3, 9), wood[(i + 14) % 3], i * 1.18, -0.15, 1.2);
    // tray, on the left of the arm
    const TRAY = new THREE.Vector3(-2.5, 0, 1.3);
    add(box(1.9, 0.08, 1.4), blue, TRAY.x, 0.04, TRAY.z);
    [[0, 0.7, 1.9, 0.08], [0, -0.7, 1.9, 0.08], [0.95, 0, 0.08, 1.48], [-0.95, 0, 0.08, 1.48]].forEach(([x, z, w, d]) => add(box(w, 0.24, d), blue, TRAY.x + x, 0.12, TRAY.z + z));
    // the little board
    add(box(1.0, 0.07, 0.7), M(0x14706f), 2.6, 0.04, -0.9); add(box(0.32, 0.1, 0.12), dark, 2.6, 0.12, -0.9); add(box(0.22, 0.16, 0.2), steel, 2.2, 0.13, -1.05);
    const led = add(box(0.07, 0.07, 0.07), M(0x7cff6a, 0.4, { emissive: 0x39ff20, emissiveIntensity: 0 }), 2.95, 0.12, -0.7);
    // arm
    add(cyl(0.72, 0.36, 36), white, 0, 0.18, 0); add(cyl(0.62, 0.12, 36), blue, 0, 0.42, 0);
    const base = new THREE.Group(); scene.add(base);
    add(box(0.9, 0.78, 0.7), white, 0, 0.86, 0, base); add(box(0.62, 0.36, 0.5), dark, 0, 0.72, -0.18, base);
    const j1 = new THREE.Group(); j1.position.y = L0; base.add(j1);
    const joint = (g, r) => { const c = add(cyl(r, 0.62), blue, 0, 0, 0, g); c.rotation.z = Math.PI / 2; const s = add(cyl(r * 0.35, 0.68), steel, 0, 0, 0, g); s.rotation.z = Math.PI / 2; };
    joint(j1, 0.3); add(box(0.4, L1, 0.34), white, 0, L1 / 2, 0, j1); add(box(0.44, 0.7, 0.16), blue, 0, L1 / 2, 0.14, j1);
    const j2 = new THREE.Group(); j2.position.y = L1; j1.add(j2);
    joint(j2, 0.25); add(box(0.32, L2, 0.27), white, 0, L2 / 2, 0, j2); add(box(0.36, 0.5, 0.12), blue, 0, L2 / 2, 0.12, j2);
    const j3 = new THREE.Group(); j3.position.y = L2; j2.add(j3);
    joint(j3, 0.18); add(box(0.4, 0.34, 0.3), orange, 0, 0.3, 0, j3);
    const fingers = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(0.14 * s, 0.42, 0); j3.add(g); add(box(0.09, 0.42, 0.2), orange, 0.03 * s, 0.2, 0, g); add(box(0.09, 0.2, 0.2), orange, -0.005 * s, 0.46, 0, g); return g; });
    const tip = new THREE.Object3D(); tip.position.y = L3; j3.add(tip);
    // blocks to pick up
    const SIZE = 0.42;
    const HOMES = [[1.4, 2.3], [2.4, 1.2], [0.25, 3.1]];
    const blocks = BLOCKS.map(([name, col], i) => {
      const g = new THREE.Group(); const m = M(col, 0.42);
      add(box(SIZE, SIZE * 0.8, SIZE), m, 0, 0, 0, g);
      for (const x of [-1, 1]) for (const z of [-1, 1]) add(cyl(0.07, 0.07, 12), m, x * 0.1, SIZE * 0.4 + 0.03, z * 0.1, g);
      scene.add(g); return { name, g, vy: 0, in: false, home: HOMES[i] };
    });
    const ghost = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
    ghost.rotation.x = -Math.PI / 2; scene.add(ghost);

    function resetBlocks() {
      held = null; delivered = 0; status.set(1, 'Blocks in tray: 0 of 3');
      blocks.forEach((b) => { scene.attach(b.g); b.g.position.set(b.home[0], SIZE * 0.4, b.home[1]); b.g.rotation.set(0, 0.35, 0); b.vy = 0; b.in = false; });
    }

    // ---------------------------------------------------------------- control
    const clawShut = () => want.claw < 50;
    function setMode(m) {
      wake();
      mode = m; demo = m === 'demo' ? { i: 0, step: 0, t: 0 } : null;
      if (m === 'demo') resetBlocks();
      bDemo.textContent = m === 'demo' ? 'Take over' : 'Watch a demo';
      bClaw.textContent = clawShut() ? 'Open claw' : 'Close claw';
      hint.textContent = m === 'follow' ? (ctx.isMobile ? 'Drag to move. Use the buttons to grip and turn.' : 'Move the pointer over the desk. Scroll or press W and S for height, click to grip.')
        : m === 'manual' ? 'One slider per servo, like the first night of testing.' : 'Picking up the three markers.';
    }
    // a button or key during the demo, or an arrow key after the sliders, goes on from where the claw is now
    function follow() { if (mode === 'follow') return; const p = tip.getWorldPosition(new THREE.Vector3()); setMode('follow'); target.set(p.x, clamp(p.y, 0.12, 3), Math.max(0, p.z)); }
    function takeOver() { if (demo) follow(); }
    function claw() { wake(); takeOver(); want.claw = clawShut() ? 80 : 28; bClaw.textContent = clawShut() ? 'Open claw' : 'Close claw'; ctx.sound('click'); }
    function turn() { wake(); takeOver(); const next = want.base + 45 > 180 ? 0 : want.base + 45; if (mode === 'follow') { const r = Math.hypot(target.x, target.z); target.x = Math.cos(next * D) * r; target.z = Math.sin(next * D) * r; } want.base = next; ctx.sound('click'); }
    function home() { setMode('manual'); JOINTS.forEach((j) => { want[j.key] = j.home; }); bClaw.textContent = 'Close claw'; }
    function help() {
      msgbox(root, { title: 'How to drive', icon: 'info32', text: 'Put all three blocks in the blue tray.\n\nPointer or arrow keys: where the claw goes\nW and S, or scroll: up and down\nClick or E: open and close the claw\nSpace: turn the base 45 degrees\nH: home position\n\nE and Space are the same keys the real arm uses.' });
    }
    function aim(v) {                                         // target -> angles
      const az = Math.atan2(v.z, v.x) / D;
      want.base = clamp(az, 0, 180);
      const s = solve(Math.hypot(v.x, v.z), v.y);
      want.shoulder = clamp(s.shoulder, 15, 165); want.elbow = clamp(s.elbow, 0, 150); want.wrist = clamp(s.wrist, 0, 180);
    }
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    let downAt = null;
    function point(e) {
      const r = canvas.getBoundingClientRect(); if (!r.width) return;
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, cam);
      if (!ray.ray.intersectPlane(plane, hit)) return;
      const d = clamp(Math.hypot(hit.x, Math.max(0, hit.z)), 1.25, 3.7), az = Math.atan2(Math.max(0, hit.z), hit.x);
      target.x = Math.cos(az) * d; target.z = Math.sin(az) * d;
    }
    function nudge(dx, dz) {
      follow();
      const x = target.x + dx, z = Math.max(0, target.z + dz), r = Math.hypot(x, z) || 1, d = clamp(r, 1.25, 3.7);
      target.x = x / r * d; target.z = z / r * d;
    }
    bag.on(canvas, 'pointerdown', (e) => { canvas.focus({ preventScroll: true }); downAt = [e.clientX, e.clientY]; if (mode !== 'follow') setMode('follow'); point(e); try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } });
    bag.on(canvas, 'pointermove', (e) => { if (mode === 'follow' && (e.pointerType === 'mouse' || downAt)) point(e); });
    bag.on(canvas, 'pointerup', (e) => { if (downAt && e.pointerType === 'mouse' && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6) claw(); downAt = null; });
    bag.on(canvas, 'wheel', (e) => { e.preventDefault(); if (mode !== 'demo') lift(clamp(-e.deltaY * (e.deltaMode ? 0.04 : 0.0012), -0.12, 0.12)); /* a trackpad sends many small steps */ }, { passive: false });
    function lift(d) { follow(); target.y = clamp(target.y + d, 0.12, 3); }
    bag.on(root, 'keydown', (e) => {
      if (e.defaultPrevented /* an open menu used it */ || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (e.target.tagName === 'BUTTON' && (k === ' ' || k === 'enter')) return;
      const to = e.target.tagName !== 'INPUT' && { arrowleft: [-0.16, 0], arrowright: [0.16, 0], arrowup: [0, -0.16], arrowdown: [0, 0.16] }[k];
      if (to) { e.preventDefault(); nudge(...to); return; }
      if (k === 'e') claw(); else if (k === ' ') turn(); else if (k === 'h') home(); else if (k === 'w') lift(0.14); else if (k === 's') lift(-0.14); else return;
      e.preventDefault();
    });
    // on touch there is no wheel: two buttons over the picture
    if (ctx.isMobile) view.append(h('div', { class: 'arm-lift' }, [['Up', 0.35], ['Down', -0.35]].map(([t, d]) => { const b = h('button', { class: 'xp-btn', type: 'button', text: t }); b.addEventListener('click', () => lift(d)); return b; })));

    // ---------------------------------------------------------------- simulation
    const tmp = new THREE.Vector3(), q = new THREE.Vector3();
    function pose() {
      base.rotation.y = -(a.base - 90) * D;
      j1.rotation.x = (90 - a.shoulder) * D; j2.rotation.x = a.elbow * D; j3.rotation.x = a.wrist * D;
      const o = (a.claw - 28) / 52;
      fingers[0].rotation.z = o * 0.55; fingers[1].rotation.z = -o * 0.55;
      scene.updateMatrixWorld(true);
    }
    function drive(dt) {
      if (mode === 'follow') aim(target);
      else if (demo) runDemo(dt);
      const k = 1 - Math.exp(-dt * 7);                        // the same exponential smoothing the real one uses
      JOINTS.forEach((j) => { a[j.key] += (want[j.key] - a[j.key]) * k; });
    }
    function runDemo(dt) {
      const b = blocks[demo.i]; if (!b) { setMode('follow'); return; }
      const drop = [TRAY.x - 0.5 + demo.i * 0.5, TRAY.z];
      const [x, z] = demo.step < 3 ? b.home : drop;
      const y = [1.6, 0.16, 0.16, 1.7, 0.5, 0.5][demo.step] ?? 1.7;
      if (demo.step === 3) { tmp.set(b.home[0], 1.7, b.home[1]).lerp(q.set(drop[0], 1.7, drop[1]), clamp(demo.t * 1.2 - 0.5, 0, 1)); aim(tmp); } else aim(tmp.set(x, y, z));
      want.claw = demo.step === 2 || demo.step === 3 || demo.step === 4 ? 28 : 80;
      demo.t += dt;
      if (demo.t > [0.9, 0.8, 0.5, 1.7, 0.7, 0.5][demo.step]) { demo.t = 0; if (++demo.step > 5) { demo.step = 0; demo.i++; } }
    }
    function physics(dt) {
      tip.getWorldPosition(tmp);
      if (!held && clawShut() && a.claw < 46) {
        const b = blocks.filter((x) => x.g.position.distanceTo(tmp) < 0.5).sort((p, r) => p.g.position.distanceTo(tmp) - r.g.position.distanceTo(tmp))[0];
        if (b) { held = b; b.in = false; j3.attach(b.g); b.g.position.set(0, L3 - 0.05, 0); count(); ctx.sound('click'); }
      } else if (held && !clawShut() && a.claw > 40) { scene.attach(held.g); held.g.rotation.x = held.g.rotation.z = 0; held.vy = 0; held = null; }
      for (const b of blocks) {
        if (b === held) continue;
        let floor = SIZE * 0.4;
        for (const o of blocks) if (o !== b && o !== held && Math.abs(o.g.position.x - b.g.position.x) < SIZE * 0.9 && Math.abs(o.g.position.z - b.g.position.z) < SIZE * 0.9 && o.g.position.y < b.g.position.y - 0.05) floor = Math.max(floor, o.g.position.y + SIZE * 0.8);
        if (b.g.position.y > floor + 0.001) { b.vy -= 14 * dt; b.g.position.y = Math.max(floor, b.g.position.y + b.vy * dt); if (b.g.position.y === floor) { b.vy = 0; const was = b.in; b.in = Math.abs(b.g.position.x - TRAY.x) < 0.95 && Math.abs(b.g.position.z - TRAY.z) < 0.7; if (b.in !== was) count(); } }
      }
    }
    function count() {
      const n = blocks.filter((b) => b.in).length;
      if (n > delivered) ctx.sound('ding');
      delivered = n; status.set(1, `Blocks in tray: ${n} of 3`);
      if (n === 3 && mode !== 'demo') hint.textContent = 'All three, and nothing knocked over. Nice driving.';
    }
    function telemetry() {
      const f = frameOf(a), s = f.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ');
      if (s === lastFrame) { led.material.emissiveIntensity *= 0.8; return; }
      lastFrame = s; sent++; led.material.emissiveIntensity = 3;
      bytes.textContent = s; ack.textContent = `ACK  frame ${sent}`;
      JOINTS.forEach((j, i) => { const o = sliders[j.key]; o.out.textContent = f[i + 1] + '°'; if (document.activeElement !== o.input || mode !== 'manual') o.input.value = f[i + 1]; });
      status.set(0, held ? `Holding the ${held.name} block` : 'Simulation. Header 0xAA, five angles, one answer back');
    }
    function size() {
      const w = view.clientWidth, hh = view.clientHeight; if (!w || !hh || (small ? minimised() : w === sw && hh === sh)) return;
      small = false; sw = w; sh = hh; wake(); seen = NaN; renderer.setSize(w, hh, false); cam.aspect = w / hh;
      const k = Math.max(1, 1.25 / cam.aspect); cam.position.set(1.7 * k, 4.3 * k, 9.4 * k); cam.lookAt(-0.05, 1.35, 0.9); cam.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(size); ro.observe(view);
    // the picture is drawn again only when something in it moved, and never while the window is minimised
    const looks = () => { let s = Math.round(led.material.emissiveIntensity * 20) + (ghost.visible ? 1e3 : 0); JOINTS.forEach((j, i) => { s += Math.round(a[j.key] * 50) * (i * 7919 + 1e4); }); blocks.forEach((b, i) => { const p = b.g.position; s += Math.round((p.x * 3 + p.y * 5 + p.z * 7) * 200) * (i * 104729 + 1e6); }); return s; };
    const minimised = () => { win = win || root.closest('.dx-win'); return !!win && win.style.visibility === 'hidden'; };
    // once nothing has moved for a second the loop sleeps until the next input; minimised, it also gives the memory of the picture back
    function frame(now) {
      raf = 0; if (!alive) return; if (minimised()) { small = true; renderer.setSize(1, 1, false); return; }
      const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
      step(dt); const s = looks(); if (s !== seen) { seen = s; still = 0; renderer.render(scene, cam); } else still += dt;
      if (!raf && (demo || still < 1)) raf = requestAnimationFrame(frame);
    }
    function wake() { still = 0; if (small) size(); if (!raf && alive) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'input', 'click'].forEach((n) => bag.on(root, n, wake, { capture: true, passive: true }));
    function step(dt) {
      drive(dt); pose(); physics(dt); moved += dt; if (moved > 0.05) { moved = 0; telemetry(); }
      tip.getWorldPosition(tmp); ghost.position.set(tmp.x, 0.012, tmp.z); ghost.visible = mode !== 'manual';
    }
    resetBlocks(); setMode(ctx.args && ctx.args.demo ? 'demo' : 'follow'); size();
    root.__arm = { get delivered() { return delivered; }, get mode() { return mode; }, get angles() { return { ...a }; }, step: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) step(dt); }, setMode, target, claw, tip: () => tip.getWorldPosition(new THREE.Vector3()).toArray() };
    return {
      onResize: size, onFocus: wake, onBlur() { setTimeout(wake, 400); /* by then a minimised window is out of sight */ },
      onArgs(x) { if (x && x.demo) setMode('demo'); },
      unmount() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); bag.dispose(); geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); ghost.geometry.dispose(); ghost.material.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
    };
  },
};
