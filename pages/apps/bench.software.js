// The software minis: Peeka, PingBot, IHateResume, Plain English to ER Diagram, Research Your Body.
import { h } from './projects.kit.js';
import { W, H, TAU, clamp, lerp, dist, ease, rr, circ, oval, text, line, shade, glow, dice, layer, view } from './bench.kit.js';
import { readBrief, openQuestion, toSql, toSvg } from './bench.er.js';

// ------------------------------------------------------------------ the butterfly, drawn from the shapes in Peeka's own Swift code: a cabbage white seen from above
let wing = null;
function butterfly(g, b, size) {
  wing = wing || { fore: new Path2D('M16 9Q8 -.5 1.5 1.5Q-1.5 7.5 3 13.5Q9.5 15.5 16 13.5Z'), hind: new Path2D('M16 13Q8 12.5 4 17Q2.5 25 10 25.5Q14.5 25 16 18.5Z'), tip: new Path2D('M-3 -3H6.5A5 5 0 0 1 1.5 5.5L-3 5.5Z') };
  const fold = Math.max(0.14, Math.cos(b.flap * Math.PI / 180)), half = (s, ink) => { g.save(); g.scale(s * fold, 1); g.translate(-16, -14); if (ink) { g.fillStyle = ink; g.fill(wing.hind); g.fill(wing.fore); } else { g.fillStyle = '#eef0ea'; g.fill(wing.hind); g.fillStyle = '#fff'; g.fill(wing.fore); g.save(); g.clip(wing.fore); g.fillStyle = '#4a4a4a'; g.fill(wing.tip); g.restore(); g.fillStyle = '#505050'; g.beginPath(); g.arc(8.4, 8.2, 1.2, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 0.7; g.stroke(wing.hind); g.stroke(wing.fore); } g.restore(); };
  g.save(); g.translate(b.x + 3 + b.lift * 10, b.y + 4 + b.lift * 15); g.rotate(b.head); g.scale(size, size); g.globalAlpha = 0.2 * (1 - b.lift * 0.4); half(1, '#000'); half(-1, '#000'); g.restore(); g.globalAlpha = 1;
  g.save(); g.translate(b.x, b.y); g.rotate(b.head); g.scale(size * (1 + b.lift * 0.12), size * (1 + b.lift * 0.12)); half(1); half(-1); rr(g, -1.1, -5, 2.2, 14, 1.1, '#383838'); circ(g, 0, -5.5, 1.7, '#383838'); g.strokeStyle = '#383838'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-0.6, -6.5); g.quadraticCurveTo(-2.6, -9, -3, -12); g.moveTo(0.6, -6.5); g.quadraticCurveTo(2.6, -9, 3, -12); g.stroke(); g.restore();
}
/** Steers towards (tx, ty), flutters on the way and folds its wings once it has landed. */
export function flyStep(b, dt) {
  b.t += dt; const d = dist(b.x, b.y, b.tx, b.ty), far = clamp(d / 60, 0, 1), sway = Math.sin(b.t * 5.2) * 90 * far, a = Math.atan2(b.ty - b.y, b.tx - b.x), pull = 7;
  b.vx += ((b.tx - b.x) * pull - b.vx * 3.4 + Math.cos(a + Math.PI / 2) * sway * 3) * dt; b.vy += ((b.ty - b.y) * pull - b.vy * 3.4 + Math.sin(a + Math.PI / 2) * sway * 3 - 60 * far * Math.sin(b.t * 9)) * dt;
  const v = Math.hypot(b.vx, b.vy), cap = 520; if (v > cap) { b.vx *= cap / v; b.vy *= cap / v; } b.x += b.vx * dt; b.y += b.vy * dt; b.lift = lerp(b.lift, clamp(v / 200, 0, 1), Math.min(1, dt * 6));
  const want = v > 26 ? Math.atan2(b.vx, -b.vy) : -0.35, turn = Math.atan2(Math.sin(want - b.head), Math.cos(want - b.head)); b.head += turn * Math.min(1, dt * 7);
  if (v < 9 && d < 4) { b.rest += dt; b.flap = lerp(b.flap, b.rest > 2.6 ? 34 : 30 + Math.sin(b.rest * 4) * 28, Math.min(1, dt * 8)); } else { b.rest = 0; b.phase += dt * (v > 150 ? 46 : 34); b.flap = 36 + Math.sin(b.phase) * 38; }
  return b;
}

const MODES = { script: ['Script', 'the reply scrolls while you talk'], captions: ['Captions', '"peeka, captions"'], translate: ['Translate', '"peeka, translate to spanish"'], notes: ['Notes', '"peeka, take notes"'], recap: ['Recap', '"peeka, recap"'] };
const SCRIPT = ['Tell me about something you have built.', 'I built a teleprompter that lives in the notch of my MacBook. It sits right under the camera, so I can read my notes and still look at you. It listens while I talk, and it scrolls at my speed. When I stop, it waits. Nobody on the call can see it.'];
const SAID = { captions: 'Them: That sounds useful. What happens when you lose your place?', translate: 'Ellos: Suena muy útil. ¿Qué pasa cuando pierdes el hilo?', notes: '- Reads from the notch, under the camera\n- Follows your pace, waits when you stop\n- Next: send them the download link', recap: 'So far: you showed the notch, they asked about losing your place. Still open: the download link.' };
const peeka = (ui) => {
  let mode = 'script', open = 0, pos = 0, talk = false, pace = 2.8, typed = 0, theirs = false, lay = null, wave = 0, scroll = 0, loud = 0; const b = { x: -30, y: 390, tx: 0, ty: 0, vx: 120, vy: -40, head: 0.6, flap: 0, lift: 1, phase: 0, rest: 0, t: 0 };
  const keys = Object.keys(MODES), pill = (i) => [172 + i * 93, 218, 86, 26], P = { x: 140, w: 520, h: 236 }, land = (k) => { const [x, y, w] = pill(keys.indexOf(k)); b.tx = x + w - 4; b.ty = y + 2; };
  const wordsOf = (g) => { g.font = '22px Tahoma, Verdana, sans-serif'; const out = []; let x = 0, row = 0; for (const w of SCRIPT[1].split(' ')) { const wide = g.measureText(w + ' ').width; if (x + wide > 468) { x = 0; row++; } out.push({ w, x, row, wide }); x += wide; } return out; };
  const total = SCRIPT[1].split(' ').length, choose = (k) => { mode = k; typed = 0; land(k); if (k === 'script') ui.say('Hold Talk. The words light up as you say them.'); else ui.say(`Say ${MODES[k][1]} and it shows up in the notch.`); pick.set(k); };
  const speak = (v) => { if (v && mode !== 'script') choose('script'); if (v && pos >= total) pos = 0; talk = v; if (v) ui.say('It scrolls at the speed you talk.'); else if (pos > 0 && pos < total) ui.say('You stopped, so it waits.'); }; ui.hold('Talk', speak, true);
  const pick = ui.pick('Mode', keys.map((k) => [k, MODES[k][0]]), mode, choose); ui.range('Pace', 12, 60, 28, (v) => { pace = v / 10; }); ui.check('What they see', false, (v) => { theirs = v; ui.say(v ? 'Their side of the call. Most screen shares leave Peeka out.' : 'Your side of the call.'); });
  const sea = layer((g) => {
    g.fillStyle = shade(g, 0, 0, 0, 300, '#1b2c4e', '#54608f', '#c98f8d', '#f2c79a'); g.fillRect(0, 0, W, 300); glow(g, 560, 282, 230, '#ffe3b0', 0.8); circ(g, 560, 268, 30, '#fff1d0'); const d = dice(9); for (let i = 0; i < 40; i++) { g.globalAlpha = 0.2 + d() * 0.6; circ(g, d() * W, d() * 130, 0.6 + d(), '#fff'); } g.globalAlpha = 1;
    g.fillStyle = '#5c5f86'; g.beginPath(); g.moveTo(0, 300); g.lineTo(0, 246); g.quadraticCurveTo(90, 196, 170, 250); g.quadraticCurveTo(240, 230, 330, 300); g.fill(); g.fillStyle = '#3d4570'; g.beginPath(); g.moveTo(800, 300); g.lineTo(800, 226); g.quadraticCurveTo(720, 210, 640, 300); g.fill();
    g.fillStyle = shade(g, 0, 298, 0, 460, '#c69191', '#3f5480', '#15233f'); g.fillRect(0, 298, W, 162); for (let i = 0; i < 90; i++) { const y = 304 + d() * d() * 150, x = d() * W, near = (y - 298) / 160; g.fillStyle = Math.abs(x - 560) < 60 + near * 60 ? `rgba(255,236,196,${0.5 - near * 0.3})` : `rgba(255,255,255,${0.1 + d() * 0.12})`; g.fillRect(x, y, 14 + near * 50 * d(), 1 + near * 2); }
    g.strokeStyle = '#1c2036'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, 330); g.quadraticCurveTo(60, 330, 120, 392); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(62, 344); g.quadraticCurveTo(90, 330, 122, 336); g.moveTo(30, 334); g.quadraticCurveTo(44, 310, 72, 304); g.stroke(); for (let i = 0; i < 26; i++) { const t = d(), x = 20 + t * 105, y = 318 + t * 56 + d() * 30 - 22; for (let k = 0; k < 5; k++) circ(g, x + Math.cos(k * TAU / 5) * 4, y + Math.sin(k * TAU / 5) * 4, 3.2, k % 2 ? '#ffd9e2' : '#ffc3d3'); circ(g, x, y, 1.6, '#d9607e'); }
    g.fillStyle = 'rgba(12,16,30,.4)'; g.fillRect(0, 0, W, 26); text(g, 'Peeka   File   Edit   View', 18, 18, 13, '#fff'); text(g, 'Wed 6:42 PM', W - 18, 18, 13, '#fff', 'right');
  }); ui.say('Hold Talk. The words light up as you say them.'); land('script');
  return {
    step(dt) {
      wave += dt; open = Math.min(1, open + dt * 2.4); loud = lerp(loud, talk ? 0.5 + 0.5 * Math.abs(Math.sin(wave * 9) * Math.sin(wave * 4.3)) : 0, Math.min(1, dt * 12));
      if (talk && mode === 'script' && pos < total) { pos = Math.min(total, pos + dt * pace); if (pos >= total) { talk = false; ui.say('Done. It waits for the next question.'); } } if (mode !== 'script') typed = Math.min(SAID[mode].length, typed + dt * 42);
      if (lay) { const at = lay[Math.min(total - 1, Math.floor(pos))]; scroll = lerp(scroll, Math.max(0, at.row - 1) * 32, Math.min(1, dt * 5)); if (talk) { b.tx = P.x + 6; b.ty = 92 + at.row * 32 - scroll; } else if (b.tx === P.x + 6 && pos >= total) land('script'); } flyStep(b, dt);
    },
    draw(g) {
      if (!lay) lay = wordsOf(g); sea(g); if (theirs) { rr(g, 316, 0, 168, 28, [0, 0, 12, 12], '#050608'); return; }
      const k = ease(open), x = lerp(316, P.x, k), w = lerp(168, P.w, k), hh = lerp(28, P.h, k); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 26 * view.px; g.shadowOffsetY = 8; rr(g, x, -14, w, hh + 28, 24, '#07080b'); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; circ(g, 400, 12, 5, '#14203a'); circ(g, 401, 11, 1.8, '#4a6fb0');
      if (k < 0.9) return; g.save(); g.beginPath(); g.rect(P.x + 20, 28, P.w - 40, 184); g.clip();
      if (mode === 'script') { text(g, SCRIPT[0], P.x + 40, 56, 16, '#8fb4ff', 'left', true); g.beginPath(); g.rect(P.x + 20, 70, P.w - 40, 136); g.clip(); const now = Math.floor(pos); lay.forEach((q, i) => { const y = 100 + q.row * 32 - scroll; if (y < 60 || y > 226) return; if (i === now && pos > 0 && pos < total) rr(g, P.x + 36 + q.x, y - 21, q.wide + 2, 29, 6, 'rgba(120,160,255,.35)'); g.font = '22px Tahoma, Verdana, sans-serif'; g.textAlign = 'left'; g.fillStyle = i < now ? '#7f8794' : '#fff'; g.fillText(q.w, P.x + 40 + q.x, y); }); }
      else { text(g, MODES[mode][0], P.x + 40, 56, 16, '#8fb4ff', 'left', true); g.font = '21px Tahoma, Verdana, sans-serif'; let y = 92, row = ''; const put = () => { text(g, row, P.x + 40, y, 21, '#fff'); y += 31; row = ''; }; for (const part of SAID[mode].slice(0, Math.floor(typed)).split('\n')) { for (const q of part.split(' ')) { if (g.measureText(row + q).width > 440) put(); row += q + ' '; } put(); } }
      g.restore(); for (let i = 0; i < 9; i++) { const a = 3 + loud * 13 * Math.abs(Math.sin(wave * 11 + i * 1.7)); rr(g, 596 + i * 5, 52 - a / 2, 3, a, 1.5, loud > 0.1 ? '#66e08a' : '#39414e'); }
      keys.forEach((q, i) => { const [px, py, pw, ph] = pill(i); rr(g, px, py, pw, ph, 13, q === mode ? '#3d6fe0' : '#1b2130'); text(g, MODES[q][0], px + pw / 2, py + 18, 13, q === mode ? '#fff' : '#c3cbd8', 'center', q === mode); }); butterfly(g, b, 1.75);
    },
    down(p) { const i = keys.findIndex((_, n) => { const [x, y, w, hh] = pill(n); return p.x > x && p.x < x + w && p.y > y - 8 && p.y < y + hh + 8; }); if (theirs) { ui.say('They see an empty notch. Untick the box to come back to your side.'); return; } if (i >= 0) return choose(keys[i]); b.tx = p.x; b.ty = p.y; ui.say('It goes where you point. In the app it flies from button to button on your first day.'); },
    key(k, down) { if (k !== ' ') return false; if (down || talk) speak(down); return true; }, up() { },
    still: () => !talk && open >= 1 && b.rest > 3.4 && loud < 0.01 && (mode === 'script' || typed >= SAID[mode].length), status: () => (mode === 'script' ? `${Math.floor(pos)} of ${total} words` : MODES[mode][0]), talk(v) { talk = v; }, choose, get pos() { return pos; }, get fly() { return b; },
  };
};

// ------------------------------------------------------------------ one door, many models
const MODELS = [['ChatGPT', 6, 0.5, '#7bd3b0'], ['Copilot', 5, 0.6, '#9bb8ff'], ['Gemini', 5, 0.5, '#8ec5ff'], ['Google AI', 4, 0.4, '#ffd166'], ['Groq', 4, 0.15, '#ff9e7a'], ['Z.ai', 3, 0.6, '#d7b3ff'], ['Mistral', 3, 0.5, '#ffb35c'], ['OpenRouter', 3, 0.7, '#b8c4d6'], ['NVIDIA', 6, 1.5, '#a6e36b']];
/** The order each role tries: strongest first, the free pool after it, the slowest one last. */
export const ORDER = { coder: [0, 1, 2, 3, 4, 5, 6, 7, 8], chat: [0, 1, 2, 3, 4, 5, 6, 7, 8], fast: [0, 4, 3, 5, 6, 7, 8] };
const LANES = [['research', []], ['code', [0]], ['write', [0]], ['quick', []]];
const ping = (ui) => {
  let role = 'coder', auto = true, next = 0.6, n = 0, answered = 0, hops = 0, t = 0, runs = 0, fac = null; const left = MODELS.map((m) => m[1]), regen = MODELS.map((_, i) => i * 0.4), pops = MODELS.map(() => 0), packs = [];
  const FROM = [['Coding agent', 108], ['Orchestra', 216], ['WhatsApp', 324]], door = [318, 216], at = (i) => [572, 36 + i * 46], send = (from, r = role, done = null, label = '') => { const p = { from, r, hop: 0, to: -1, x: 150, y: FROM[from][1], a: [150, FROM[from][1]], b: door, k: 0, phase: 'in', wait: 0, done, label }; packs.push(p); return p; };
  const seek = (p) => { const list = ORDER[p.r]; if (p.hop >= list.length) { p.hop = 0; p.phase = 'queue'; p.wait = 1.2; p.a = [p.x, p.y]; p.b = door; p.k = 0; return; } p.to = list[p.hop]; p.a = [p.x, p.y]; p.b = [at(p.to)[0] - 6, at(p.to)[1]]; p.k = 0; p.phase = 'try'; };
  const factory = () => { if (fac) return; ui.say('The planner splits the goal into four tasks.'); fac = { plan: 1, jobs: LANES.map(() => 0), review: 0, build: 0 }; send(1, 'coder', () => { fac.plan = 2; ui.say('Workers take them, three at once at most.'); }, 'plan'); };
  const work = () => { if (!fac || fac.plan < 2) return; const busy = fac.jobs.filter((j) => j === 1).length; let room = 3 - busy; LANES.forEach(([name, needs], i) => { if (room > 0 && !fac.jobs[i] && needs.every((q) => fac.jobs[q] === 2)) { fac.jobs[i] = 1; room--; send(1, i === 3 ? 'fast' : 'coder', () => { fac.jobs[i] = 2; }, name); } });
    if (fac.jobs.every((j) => j === 2) && !fac.review) { fac.review = 1; ui.say('A reviewer checks it all against the goal.'); send(1, 'coder', () => { fac.review = 2; fac.build = 1; ui.say('An assembler merges it into one answer.'); send(1, 'coder', () => { fac.build = 2; runs++; ui.say('One goal in, one finished answer out.'); setTimeout(() => { if (fac && fac.build === 2) fac = null; ui.wake(); }, 2600); }, 'build'); }, 'review'); } };
  ui.btn('Send a request', () => { send(n++ % 3); ui.say(`Asked for group/${role}. It tries the strongest first.`); }, true); ui.btn('Run the factory', factory); ui.pick('Role', Object.keys(ORDER).map((k) => [k, k]), role, (k) => { role = k; ui.say(k === 'fast' ? 'Quick jobs skip the heavy models.' : `group/${k}: strongest model first, free pool after.`); }); ui.check('Keep them coming', true, (v) => { auto = v; }); ui.btn('New month', () => { MODELS.forEach((m, i) => { left[i] = m[1]; }); ui.say('Every limit is fresh again.'); }); ui.say('Ask for a role, not a model. The door picks.');
  const back = layer((g) => {
    g.fillStyle = shade(g, 0, 0, W, H, '#151a2e', '#241a3a'); g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 20; x < W; x += 28) for (let y = 16; y < H; y += 28) g.fillRect(x, y, 2, 2);
    FROM.forEach(([, y]) => { g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 2; g.beginPath(); g.moveTo(150, y); g.bezierCurveTo(220, y, 230, door[1], 270, door[1]); g.stroke(); }); MODELS.forEach((_, i) => { const [x, y] = at(i); g.beginPath(); g.moveTo(366, door[1]); g.bezierCurveTo(450, door[1], 470, y, x, y); g.stroke(); });
    rr(g, 268, 128, 100, 176, [50, 50, 6, 6], '#8a4f2a'); rr(g, 276, 136, 84, 168, [42, 42, 3, 3], '#b36a38'); g.strokeStyle = 'rgba(70,35,10,.5)'; g.lineWidth = 2; for (const x of [297, 318, 339]) { g.beginPath(); g.moveTo(x, 146); g.lineTo(x, 304); g.stroke(); } circ(g, 350, 244, 4.5, '#ffd166'); rr(g, 286, 262, 64, 42, 6, '#3a2214'); rr(g, 258, 304, 120, 9, 3, '#5f4a3a'); circ(g, 318, 186, 33, '#1a1420');
  });
  const chip = (g, x, y, w, s, st) => { rr(g, x, y, w, 26, 13, st === 2 ? '#2b8a3e' : st === 1 ? '#c98a00' : 'rgba(255,255,255,.12)'); text(g, s, x + w / 2, y + 18, 13, '#fff', 'center', st > 0); };
  return {
    step(dt) {
      t += dt; if (auto && packs.length < 14 && (next -= dt) <= 0) { send(n++ % 3); next = 0.75; } work(); for (let i = 0; i < 9; i++) { pops[i] = Math.max(0, pops[i] - dt); if (left[i] < MODELS[i][1] && (regen[i] += dt) > 5.5) { regen[i] = 0; left[i]++; } }
      for (let i = packs.length - 1; i >= 0; i--) {
        const p = packs[i]; if (p.wait > 0) { p.wait -= dt; if (p.phase === 'queue') { p.k = Math.min(1, p.k + dt * 2); [p.x, p.y] = [lerp(p.a[0], p.b[0], ease(p.k)), lerp(p.a[1], p.b[1], ease(p.k))]; if (p.wait <= 0) seek(p); } continue; }
        p.k += dt / Math.max(0.16, dist(...p.a, ...p.b) / 560); const e = ease(Math.min(1, p.k)); p.x = lerp(p.a[0], p.b[0], e); p.y = lerp(p.a[1], p.b[1], e); if (p.k < 1) continue;
        if (p.phase === 'in') seek(p); else if (p.phase === 'try') { if (left[p.to] > 0) { left[p.to]--; regen[p.to] = 0; p.phase = 'out'; p.wait = MODELS[p.to][2]; p.a = [p.x, p.y]; p.b = door; p.k = 0; } else { pops[p.to] = 0.7; hops++; p.hop++; seek(p); if (p.phase === 'queue') ui.say('Everyone is out. It waits at the door and tries again.'); } }
        else if (p.phase === 'out') { p.phase = 'home'; p.a = [p.x, p.y]; p.b = [150, FROM[p.from][1]]; p.k = 0; } else { packs.splice(i, 1); answered++; if (p.done) p.done(); }
      }
    },
    draw(g) {
      back(g); FROM.forEach(([s, y]) => { rr(g, 18, y - 21, 132, 42, 10, '#2c3560', '#5d6cab'); text(g, s, 84, y + 6, 15, '#fff', 'center', true); }); const seen = packs[packs.length - 1] || { x: 318, y: 460 }, a = Math.atan2(seen.y - 186, seen.x - 318), blink = t % 4.1 < 0.13;
      g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(318 + s * 25, 180); g.lineTo(318 + s * 23, 152); g.lineTo(318 + s * 6, 166); g.fill(); g.fillStyle = '#ffb3c1'; g.beginPath(); g.moveTo(318 + s * 21, 172); g.lineTo(318 + s * 20, 159); g.lineTo(318 + s * 11, 167); g.fill(); g.fillStyle = '#fff'; } oval(g, 318, 190, 27, 23, '#fff'); for (const s of [-1, 1]) { if (blink) rr(g, 318 + s * 10 - 5, 186, 10, 2.5, 1, '#222'); else { oval(g, 318 + s * 10, 187, 5.5, 6.5, '#222'); circ(g, 318 + s * 10 + Math.cos(a) * 2, 186 + Math.sin(a) * 2.5, 1.9, '#fff'); } } g.fillStyle = '#ff8fa3'; g.beginPath(); g.moveTo(314, 196); g.lineTo(322, 196); g.lineTo(318, 200); g.fill(); g.strokeStyle = 'rgba(30,30,40,.6)'; g.lineWidth = 1.2; g.beginPath(); for (const s of [-1, 1]) for (const q of [-3, 2]) { g.moveTo(318 + s * 14, 199 + q / 2); g.lineTo(318 + s * 33, 198 + q * 2); } g.stroke(); text(g, '/v1', 318, 289, 18, '#ffe0a3', 'center', true, 'Courier New, monospace');
      const rank = ORDER[role]; MODELS.forEach(([s, cap, , c], i) => { const [x, y] = at(i), r = rank.indexOf(i), out = left[i] <= 0; g.globalAlpha = r < 0 ? 0.35 : 1; rr(g, x, y - 19, 212, 38, 8, out ? '#3b2430' : '#26304f', out ? '#a8455c' : c); text(g, r < 0 ? '' : String(r + 1), x + 16, y + 6, 14, '#9fb0d6', 'center'); text(g, s, x + 30, y + 6, 15, '#fff', 'left', true); for (let q = 0; q < cap; q++) rr(g, x + 202 - (cap - q) * 11, y - 6, 8, 13, 2, q < left[i] ? c : 'rgba(255,255,255,.14)'); g.globalAlpha = 1; if (pops[i] > 0) { rr(g, x - 58, y - 15 - (0.7 - pops[i]) * 14, 52, 25, 6, '#e2452f'); text(g, '429', x - 32, y + 3 - (0.7 - pops[i]) * 14, 15, '#fff', 'center', true); } });
      for (const p of packs) { const done = p.phase === 'out' || p.phase === 'home'; if (p.phase === 'out' && p.wait > 0) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(p.x - 10, p.y, 8, t * 9, t * 9 + 4); g.stroke(); continue; } circ(g, p.x, p.y, 13, done ? 'rgba(102,224,138,.25)' : 'rgba(255,209,102,.25)'); circ(g, p.x, p.y, 7, done ? '#66e08a' : p.hop ? '#ff9e7a' : '#ffd166'); if (p.label) text(g, p.label, p.x, p.y - 15, 13, '#fff', 'center', true); }
      if (fac) { chip(g, 18, 414, 66, 'plan', fac.plan); LANES.forEach(([s], i) => chip(g, 92 + i * 80, 414, 74, s, fac.jobs[i])); chip(g, 412, 414, 74, 'review', fac.review); chip(g, 492, 414, 64, 'build', fac.build); } else { text(g, `${answered} answered`, 20, 408, 19, '#fff', 'left', true); text(g, `${hops} limits dodged, Rs 0 spent`, 20, 434, 15, '#b9c4e6'); }
    },
    key(k, down) { if (!/^[1-9]$/.test(k)) return false; const i = ORDER[role][k - 1]; if (down && i !== undefined) this.down({ x: 600, y: at(i)[1] }); return true; }, down(p) { const i = MODELS.findIndex((_, k) => p.x > 560 && Math.abs(p.y - at(k)[1]) < 22); if (i >= 0) { left[i] = left[i] > 0 ? 0 : MODELS[i][1]; regen[i] = 0; ui.say(left[i] ? `${MODELS[i][0]} is back.` : `${MODELS[i][0]} hit its limit. Watch the next request hop.`); return; } const f = FROM.findIndex(([, y]) => p.x < 170 && Math.abs(p.y - y) < 30); if (f >= 0) send(f); else if (dist(p.x, p.y, 318, 186) < 60) ui.say('Purr.'); },
    still: () => !auto && !packs.length && !fac && pops.every((v) => v <= 0) && left.every((v, i) => v >= MODELS[i][1]), status: () => `${answered} answered, ${hops} hops`, factory, get answered() { return answered; }, get hops() { return hops; }, get runs() { return runs; }, get lost() { return 0; }, quiet() { auto = false; },
  };
};

// ------------------------------------------------------------------ the resume a machine cannot read
const CV = [
  { cls: 'name', t: 'Sample Person', r: 'Sample Person' }, { t: 'Chennai | sample@example.com | example.com/sample', r: 'Chennai | sample@example.com | example.com/sample' },
  { id: 'photo', t: '[ A nice photo of you, a quarter of the page ]', f: 'Photo removed. That space is for your work now.', r: '[unreadable image]', rf: '', n: 'A machine reads nothing in a photo, and it uses up your best space.' },
  { id: 'head', cls: 'head', t: 'My journey so far', f: 'Experience', r: 'My journey so far   (section: unknown)', rf: 'EXPERIENCE', n: 'Use the plain heading. Software looks for the word Experience.' },
  { id: 'date', t: 'Junior Developer, Example Shop, since last summer', f: 'Junior Developer, Example Shop, 06/2025 - Present', r: 'Junior Developer, Example Shop   (dates: not found)', rf: 'Junior Developer | Example Shop | 06/2025 - Present', n: 'Write dates as month and year, the same way each time.' },
  { id: 'weak', t: '- Responsible for the website.', f: '- Rebuilt the checkout page, so it loads in [your number] seconds.', r: '- Responsible for the website.   (action: none, result: none)', rf: '- Rebuilt the checkout page, so it loads in [your number] seconds.', n: 'Start with what you did, end with what changed, and use your own real number.' },
  { t: '- Wrote the tests for the payment form with two teammates.', r: '- Wrote the tests for the payment form with two teammates.' }, { cls: 'head', t: 'Skills', r: 'SKILLS' },
  { id: 'cols', t: 'Languages             Tools\nPython                   Git\nSQL                         Docker', f: 'Languages: Python, SQL\nTools: Git, Docker', r: 'Languages Tools Python Git SQL Docker', rf: 'Languages: Python, SQL\nTools: Git, Docker', n: 'Side-by-side columns get read straight across and end up mixed together.' },
  { id: 'dots', t: 'English  \u25cf\u25cf\u25cf\u25cf\u25cb', f: 'English: fluent', r: 'English ?????', rf: 'English: fluent', n: 'Dots and bars mean nothing to a parser, and little to a person. Use a word.' },
];
export const cvScore = (done, faults) => Math.round(28 + 72 * done / faults);
const cv = (ui) => {
  const fixed = new Set(), faults = CV.filter((c) => c.id).length; let eye = 'you'; const page = h('div', { class: 'cv-page' }), num = h('span', {}), bar = h('i', {}), notes = h('ul', { class: 'cv-notes' }), side = h('div', { class: 'cv-side' }, h('div', { class: 'cv-score' }, num, h('small', { text: ' of 100' })), h('div', { class: 'cv-bar' }, bar), notes), dom = h('div', { class: 'wb-dom' }, h('div', { class: 'cv-wrap' }, page, side));
  const paint = () => {
    const s = cvScore(fixed.size, faults); num.textContent = s; bar.style.transform = `scaleX(${s / 100})`; notes.replaceChildren(...CV.filter((c) => fixed.has(c.id)).map((c) => h('li', { text: c.n }))); if (!fixed.size) notes.replaceChildren(h('li', { text: `${faults} things to find. Look at it the way the machine does if you get stuck.` }));
    if (eye === 'machine') { page.replaceChildren(h('pre', { class: 'cv-read' }, CV.flatMap((c) => { const ok = !c.id || fixed.has(c.id), s2 = c.id && ok ? c.rf : c.r; return s2 ? [h('span', { class: ok ? (c.id ? 'ok' : '') : 'bad', text: s2 }), '\n'] : []; }))); return; }
    page.replaceChildren(...CV.map((c) => { const done = fixed.has(c.id), b = h('button', { type: 'button', class: `cv-bit ${c.cls || ''}${done ? ' fixed' : ''}`, 'data-cv': c.id || '', text: done ? c.f : c.t }); b.addEventListener('click', () => fix(c.id, b)); return b; }));
  };
  const fix = (id, b) => { if (!id) { b.classList.add('fine'); ui.say('That line is fine as it is.'); return; } if (fixed.has(id)) return; fixed.add(id); ui.say(fixed.size === faults ? 'Clean. A machine and a person can both read it now.' : CV.find((c) => c.id === id).n); paint(); const again = page.querySelector(`[data-cv="${id}"]`); if (again) again.focus({ preventScroll: true }); ui.wake(); };
  ui.pick('View', [['you', 'What you see'], ['machine', 'What the machine reads']], 'you', (k) => { eye = k; paint(); }); ui.btn('Start again', () => { fixed.clear(); paint(); ui.say('Back to the bad one.'); }); ui.say('Find the six things that go wrong.'); paint();
  return { dom, step() { }, still: () => true, status: () => `Fixed ${fixed.size} of ${faults}`, fix: (id) => fix(id, h('i')), get score() { return cvScore(fixed.size, faults); } };
};

// ------------------------------------------------------------------ plain English in, diagram and SQL out
const BRIEFS = [['College', 'A student takes many courses. Each course has a title and credits. A professor teaches many courses. Each student has a name, email and birthday.'], ['Hostel', 'A hostel has many rooms. Each room has a number and floor. A student lives in one room. Each student has a name.'], ['Shop', 'A customer places many orders. An order contains many products. Each product has a name and price. Each order has a date.']];
const er = (ui) => {
  let model = { entities: [], links: [] }, dialect = 'PostgreSQL'; const extra = new Map(), box = h('textarea', { 'aria-label': 'Describe your database', spellcheck: 'false', maxlength: '400' }), draw = h('button', { class: 'xp-btn default', type: 'button', text: 'Draw it' }), pic = h('div', {}), ask = h('div', { class: 'er-ask' }), sql = h('pre', { class: 'er-sql', tabindex: '0', 'aria-label': 'SQL' });
  const dom = h('div', { class: 'wb-dom' }, h('div', { class: 'er-in' }, box, draw), pic, ask, sql);
  const paint = () => {
    if (!model.entities.length) { pic.replaceChildren(); ask.hidden = true; sql.textContent = '-- Nothing to draw yet.'; ui.say('Try a sentence such as: A band has many albums. Each album has a title and year.'); return; } pic.innerHTML = toSvg(model); sql.textContent = toSql(model, dialect); const q = openQuestion(model); ask.hidden = !q; ask.replaceChildren(); if (!q) { ui.say('Nothing left out. Diagram and SQL are ready.'); return; }
    ui.say('It asks before it guesses.'); ask.append(h('b', { text: q.text })); const say = (t, fn) => { const b = h('button', { class: 'xp-btn', type: 'button', text: t }); b.addEventListener('click', () => { fn(); paint(); ui.wake(); (ask.querySelector('button, input') || draw).focus({ preventScroll: true }); }); ask.append(b); };
    if (q.kind === 'back') { say('Yes', () => { q.link.back = true; }); say('No, only one', () => { q.link.back = false; }); } else { say('A name', () => q.entity.attrs.push('name')); say('A name and a date', () => q.entity.attrs.push('name', 'date')); say('Name, phone and notes', () => q.entity.attrs.push('name', 'phone', 'notes')); }
  };
  const read = () => { model = readBrief(box.value); extra.clear(); paint(); ui.wake(); }; draw.addEventListener('click', read); box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); read(); } });
  BRIEFS.forEach(([t, b]) => ui.btn(t, () => { box.value = b; read(); })); ui.pick('SQL for', [['PostgreSQL', 'PostgreSQL'], ['MySQL', 'MySQL'], ['SQLite', 'SQLite']], dialect, (k) => { dialect = k; paint(); }); box.value = BRIEFS[0][1]; read();
  return { dom, step() { }, still: () => true, status: () => `${model.entities.length} tables, ${model.links.length} links`, write(t) { box.value = t; read(); }, get model() { return model; }, get sql() { return sql.textContent; } };
};

// ------------------------------------------------------------------ does the quote back the claim?
export const CLAIMS = [
  { c: 'Bean plants grew taller with morning light.', p: ['We grew two groups for six weeks. ', 'Plants given morning light were 4 cm taller on average than plants given evening light.', ' Both groups had the same soil.'], w: 'Results, page 4', ok: true, y: 'It says exactly that, with the number.' },
  { c: 'Music makes plants grow faster.', p: ['', 'Plants near the speaker were taller, but they also stood next to the window.', ' We did not repeat the test in another room.'], w: 'Discussion, page 6', ok: false, y: 'It could have been the window. The paper never says it was the music.' },
  { c: 'Daily watering is bad for plants.', p: ['', 'Of the four bean varieties we tried, two did worse with daily watering.', ' The other two showed no difference.'], w: 'Results, page 5', ok: false, y: 'Two kinds of bean out of four is not "plants".' },
  { c: 'Nobody knows yet if the effect lasts.', p: ['', 'We stopped measuring after six weeks, so we cannot say whether the difference lasts.', ''], w: 'Limits, page 7', ok: true, y: 'A limit is a finding too, and worth a slide.' },
  { c: 'Taller plants gave more beans.', p: ['', 'We measured height only and did not count the beans.', ''], w: 'Methods, page 2', ok: false, y: 'They never counted the beans.' },
];
const claims = (ui) => {
  let i = 0, right = 0, last = null; const kept = [], card = h('div', { class: 'cl' }), dom = h('div', { class: 'wb-dom' }, card);
  const judge = (keep) => { if (i >= CLAIMS.length || last !== null) return; const q = CLAIMS[i]; last = keep === q.ok; if (last) right++; if (q.ok && keep) kept.push(q); paint(); ui.wake(); }, on = () => { i++; last = null; paint(); ui.wake(); }, act = (t, fn, main) => { const b = h('button', { class: 'xp-btn' + (main ? ' default' : ''), type: 'button', text: t }); b.addEventListener('click', () => { fn(); const n = card.querySelector('.cl-go button'); if (n) n.focus({ preventScroll: true }); }); return b; };
  const paint = () => {
    const strip = h('div', { class: 'cl-strip' }, kept.map((q) => h('span', { text: `${q.c} (${q.w})` })));
    if (i >= CLAIMS.length) { card.replaceChildren(h('p', { class: 'cl-claim', text: `${right} of ${CLAIMS.length} judged right.` }), h('p', { class: 'cl-say', text: 'Only claims that the paper really makes go into the post, each with the page it came from:' }), strip, h('div', { class: 'cl-go' }, act('Again', () => { i = right = 0; last = null; kept.length = 0; paint(); ui.wake(); }, true))); ui.say('That is your post.'); return; }
    const q = CLAIMS[i], [a, m, z] = q.p; card.replaceChildren(h('p', { class: 'cl-claim', text: q.c }), h('p', { class: 'cl-paper' }, a, h('mark', { text: m }), z, h('br'), h('small', { text: `${q.w} of an invented paper about beans` })), h('p', { class: 'cl-say', text: last === null ? '' : (last ? 'Right. ' : 'Not quite. ') + q.y }), h('div', { class: 'cl-go' }, last === null ? [act('Keep it', () => judge(true), true), act('Bin it', () => judge(false))] : act(i + 1 < CLAIMS.length ? 'Next claim' : 'Make the post', on, true)), strip); ui.say(`Claim ${i + 1} of ${CLAIMS.length}`);
  }; paint();
  return { dom, step() { }, still: () => true, status: () => `${right} right`, judge, on, get right() { return right; }, get kept() { return kept.length; } };
};

export default { peeka, ping, cv, er, claims };
