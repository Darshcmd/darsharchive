// The research minis: the glacier internship in three steps, and sharing out the roads.
import { W, H, TAU, clamp, lerp, dist, ease, rr, circ, oval, text, line, shade, glow, dice, layer } from './bench.kit.js';

// Real numbers: first day and average speed (metres a day) of each 12-day map in velocity_map_statistics.csv of Darsh's public Kaggle dataset, Daugaard-Jensen Glacier, 2017-2025.
export const MAPS = [['2017-08-02', 0.952], ['2017-09-01', 0.816], ['2017-09-13', 0.838], ['2018-08-03', 0.998], ['2018-08-15', 1.052], ['2018-08-27', 0.808], ['2018-09-14', 0.793], ['2019-08-10', 0.984], ['2019-08-22', 0.807], ['2019-09-09', 0.794], ['2019-09-21', 0.811], ['2020-08-10', 0.855],
  ['2020-08-22', 0.803], ['2020-09-09', 0.771], ['2020-09-15', 0.805], ['2021-08-11', 0.970], ['2021-08-23', 0.876], ['2021-09-04', 0.975], ['2021-09-16', 0.804], ['2022-07-31', 0.937], ['2022-08-12', 0.990], ['2022-08-24', 0.924], ['2022-09-29', 0.849], ['2023-08-19', 1.054], ['2023-09-24', 0.860],
  ['2023-10-06', 0.804], ['2023-10-18', 0.839], ['2024-08-13', 0.915], ['2024-08-25', 0.833], ['2024-09-18', 0.965], ['2024-09-30', 0.918], ['2025-08-08', 0.947], ['2025-09-25', 0.807], ['2025-10-19', 0.809], ['2025-11-12', 0.786]];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], day = (d) => { const [y, m, q] = d.split('-').map(Number); return `${q} ${MONTH[m - 1]} ${y}`; };

// ---- offset tracking: slide a patch of the first picture over the second one and keep the place where the two agree best
export const N = 64, BOX = 18, STEP = 10, DAYS = 12;   // picture and patch in pixels, metres in a pixel, days between the two passes
const soft = (rand, n, cell) => { const m = Math.ceil(n / cell) + 2, a = Float32Array.from({ length: m * m }, rand), out = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / cell, v = y / cell, i = Math.floor(u), j = Math.floor(v), p = ease(u - i), q = ease(v - j), at = (b, c) => a[c * m + b]; out[y * n + x] = lerp(lerp(at(i, j), at(i + 1, j), p), lerp(at(i, j + 1), at(i + 1, j + 1), p), q); } return out; };
/** Two radar-like pictures of the same ice; in the second everything has moved by (dx, dy) and the speckle is new. */
export function radarPair(rand = Math.random) {
  const big = N + 40, a = soft(rand, big, 11), b = soft(rand, big, 3.2), dx = 3 + Math.floor(rand() * 6), dy = Math.floor(rand() * 5) - 1, lines = Array.from({ length: 9 }, () => [rand() * big, 0.25 + rand() * 0.35, rand() * TAU]), pick = (ox, oy) => { const out = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x + 20 - ox, Y = y + 20 - oy; let v = 0.2 + a[Y * big + X] * 0.5 + b[Y * big + X] * 0.42; for (const [c, s, q] of lines) { const d = Math.abs(X - c - Math.sin(Y * s * 0.3 + q) * 3 - Y * 0.25); if (d < 1.1) v -= 0.3; else if (d < 2.2) v += 0.16; } out[y * N + x] = clamp(v * (0.8 + rand() * 0.4), 0, 1); } return out; };
  return { one: pick(0, 0), two: pick(dx, dy), dx, dy };
}
/** How well two patches agree: 1 is the same pattern, 0 is no relation (normalised cross-correlation). */
export function match(one, two, ax, ay, bx, by, s = BOX) {
  let ma = 0, mb = 0; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { ma += one[(ay + y) * N + ax + x]; mb += two[(by + y) * N + bx + x]; } ma /= s * s; mb /= s * s;
  let c = 0, va = 0, vb = 0; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const p = one[(ay + y) * N + ax + x] - ma, q = two[(by + y) * N + bx + x] - mb; c += p * q; va += p * p; vb += q * q; } return c / Math.sqrt(va * vb || 1);
}
export const speed = (dx, dy) => Math.hypot(dx, dy) * STEP / DAYS;
const heat = (v) => { const s = [[20, 32, 84], [30, 110, 180], [70, 190, 190], [246, 214, 90], [226, 90, 40]], k = clamp(v, 0, 0.999) * 4, i = Math.floor(k); return s[i].map((c, j) => lerp(c, s[i + 1][j], k - i)); };
const picture = (w, h, px) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const [r, q, b, a = 255] = px(i % w, Math.floor(i / w)); d.data.set([r, q, b, a], i * 4); } g.putImageData(d, 0, 0); return c; };
const show = (g, c, x, y, w, h, smooth) => { g.imageSmoothingEnabled = smooth; g.drawImage(c, x, y, w, h); g.imageSmoothingEnabled = true; };

const ice = (ui) => {
  let tab = 'track', now = null; const night = layer((g) => { g.fillStyle = shade(g, 0, 0, 0, H, '#0f1a2e', '#1d3350'); g.fillRect(0, 0, W, H); });
  // 1. radar
  const track = () => {
    let pair, one, two, box = null, hold = false, scan = null, map = null, best = null; const S = 5.4, L = [36, 74], R = [418, 74], home = [16, 22];
    const fresh = () => { pair = radarPair(); const grey = (a) => picture(N, N, (x, y) => { const v = a[y * N + x] * 255; return [v * 0.86, v * 0.95, v]; }); one = grey(pair.one); two = grey(pair.two); box = [...home]; scan = map = best = null; ui.say('Drag the box on the right until it covers the same ice as the box on the left.'); }; fresh();
    const put = (p) => { box = [clamp(Math.round((p.x - R[0]) / S - BOX / 2), 0, N - BOX), clamp(Math.round((p.y - R[1]) / S - BOX / 2), 0, N - BOX)]; }, fit = () => (box ? match(pair.one, pair.two, ...home, ...box) : 0);
    ui.btn('Let the computer search', () => { map = new Float32Array((N - BOX + 1) ** 2); scan = 0; best = null; ui.say('It tries every position and scores each one.'); }, true); ui.btn('New ice', fresh);
    return {
      step() { if (scan === null || best) return; const m = N - BOX + 1; for (let k = 0; k < 46 && scan < m * m; k++, scan++) map[scan] = match(pair.one, pair.two, ...home, scan % m, Math.floor(scan / m)); if (scan >= m * m) { let b = 0; map.forEach((v, i) => { if (v > map[b]) b = i; }); best = [b % m, Math.floor(b / m)]; box = best; ui.say(`Found it: moved ${Math.round(Math.hypot(best[0] - home[0], best[1] - home[1]) * STEP)} m in ${DAYS} days, ${speed(best[0] - home[0], best[1] - home[1]).toFixed(1)} metres a day. That is offset tracking.`); } },
      draw(g) {
        night(g); show(g, one, ...L, N * S, N * S, false); show(g, two, ...R, N * S, N * S, false); text(g, 'First pass', L[0], 60, 17, '#cfe3f7', 'left', true); text(g, '12 days later', R[0], 60, 17, '#cfe3f7', 'left', true);
        if (map) { const m = N - BOX + 1, c = picture(m, m, (x, y) => { const i = y * m + x; return i < scan ? [...heat((map[i] + 0.2) / 1.1), 185] : [0, 0, 0, 0]; }); show(g, c, R[0] + BOX / 2 * S, R[1] + BOX / 2 * S, m * S, m * S, false); }
        const sq = (o, b, c) => { g.lineWidth = 3; g.strokeStyle = c; g.strokeRect(o[0] + b[0] * S, o[1] + b[1] * S, BOX * S, BOX * S); }; sq(L, home, '#ffd166');
        if (box) { sq(R, box, best ? '#66e08a' : '#ffd166'); const mid = (b) => [R[0] + (b[0] + BOX / 2) * S, R[1] + (b[1] + BOX / 2) * S], a = mid(home), b = mid(box); g.setLineDash([5, 5]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.6)'; g.strokeRect(R[0] + home[0] * S, R[1] + home[1] * S, BOX * S, BOX * S); g.setLineDash([]); if (dist(...a, ...b) > 6) { line(g, [a, b], '#fff', 4); const q = Math.atan2(b[1] - a[1], b[0] - a[0]); line(g, [[b[0] - Math.cos(q - 0.5) * 13, b[1] - Math.sin(q - 0.5) * 13], b, [b[0] - Math.cos(q + 0.5) * 13, b[1] - Math.sin(q + 0.5) * 13]], '#fff', 4); } }
        const f = Math.max(0, fit()); rr(g, 36, 20, 220, 14, 7, 'rgba(255,255,255,.15)'); if (box) rr(g, 36, 20, Math.max(8, 220 * f), 14, 7, f > 0.6 ? '#66e08a' : '#ffd166'); text(g, box ? `Match ${Math.round(f * 100)}%` : 'Match', 268, 33, 16, '#fff', 'left', true); text(g, 'Drawn radar, real method', W - 38, 33, 14, '#9fb8d2', 'right');
      },
      down(p) { hold = true; scan = map = best = null; put(p.x > 400 ? p : { x: p.x + R[0] - L[0], y: p.y }); this.told(); }, move(p) { if (hold) { put(p.x > 400 ? p : { x: p.x + R[0] - L[0], y: p.y }); this.told(); } }, up() { hold = false; },
      told() { const f = fit(); ui.say(f > 0.6 ? `That is it: about ${speed(box[0] - home[0], box[1] - home[1]).toFixed(1)} metres a day.` : f > 0.3 ? 'Warmer.' : 'Not the same ice yet.'); }, key(k, down) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!d) return false; if (down) { scan = map = best = null; box = box.map((v, i) => clamp(v + d[i], 0, N - BOX)); this.told(); } return true; }, still: () => scan === null || !!best, status: () => 'Offset tracking', get found() { return best; }, get truth() { return [home[0] + pair.dx, home[1] + pair.dy]; },
    };
  };
  // 2. the maps
  const maps = () => {
    let i = 0, play = false, next = 0, was = -1, img = null, glide = MAPS[0][1], hold = false, t = 0; const GX = 118, GY = 48, X0 = 24, Y0 = 20, Wd = 752, Hd = 306, mid = (u) => 0.52 + Math.sin(u * 3.1 + 0.4) * 0.13 - u * 0.05, half = (u) => 0.27 - u * 0.12 + Math.sin(u * 9) * 0.012, flow = (u, v) => { const d = Math.abs(v - mid(u)) / half(u); return d >= 1 ? 0 : (1 - d ** 2.4) * (0.45 + 0.55 * ease(clamp(u * 1.25, 0, 1))); };
    const roll = dice(5), dots = Array.from({ length: 90 }, (_, k) => ({ u: (k * 0.618) % 1, s: roll() * 1.7 - 0.85 })), rock = layer((g) => { night(g); g.save(); g.beginPath(); g.roundRect(X0, Y0, Wd, Hd, 6); g.clip(); g.fillStyle = '#4b4f58'; g.fillRect(X0, Y0, Wd, Hd); const d = dice(31); for (let k = 0; k < 220; k++) { const x = X0 + d() * Wd, y = Y0 + d() * Hd, s = 10 + d() * 34; g.fillStyle = `rgba(${d() > 0.5 ? '232,240,250' : '22,24,32'},${0.05 + d() * 0.16})`; g.beginPath(); g.moveTo(x, y - s * 0.5); g.lineTo(x + s, y + s * 0.4); g.lineTo(x - s * 0.7, y + s * 0.5); g.fill(); } g.restore(); });
    const pickAt = (p) => clamp(Math.round((p.x - 43) / 21), 0, MAPS.length - 1), tell = () => { const [d, v] = MAPS[i]; ui.say(`12 days from ${day(d)}: ${v.toFixed(2)} metres a day on average.`); }; tell(); const b = ui.btn('Play all eight years', () => { play = !play; if (play && i === MAPS.length - 1) i = 0; b.textContent = play ? 'Pause' : 'Play all eight years'; }, true);
    return {
      step(dt) { t += dt; if (play && (next -= dt) <= 0) { next = 0.42; if (i < MAPS.length - 1) { i++; tell(); } else { play = false; b.textContent = 'Play all eight years'; } } glide = lerp(glide, MAPS[i][1], Math.min(1, dt * 6)); dots.forEach((q) => { q.u += dt * 0.16 * glide * (0.25 + flow(q.u, mid(q.u) + q.s * half(q.u))); if (q.u > 1) q.u -= 1; }); },
      draw(g) {
        if (Math.abs(glide - was) > 0.004) { was = glide; const k = (glide - 0.62) / 0.44; img = picture(GX, GY, (x, y) => { const f = flow(x / (GX - 1), y / (GY - 1)); return f ? [...heat(f * (0.45 + 0.6 * k)), Math.min(255, 120 + f * 500)] : [0, 0, 0, 0]; }); }
        rock(g); g.save(); g.beginPath(); g.roundRect(X0, Y0, Wd, Hd, 6); g.clip(); show(g, img, X0, Y0, Wd, Hd, true); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); for (const q of dots) { const v = mid(q.u) + q.s * half(q.u), x = X0 + q.u * Wd, y = Y0 + v * Hd, l = 5 + 20 * glide * flow(q.u, v), u2 = Math.max(0, q.u - l / Wd); g.moveTo(X0 + u2 * Wd, Y0 + (mid(u2) + q.s * half(u2)) * Hd); g.lineTo(x, y); } g.stroke(); g.restore();
        rr(g, 40, 34, 250, 60, 8, 'rgba(10,18,34,.78)'); text(g, `${MAPS[i][1].toFixed(2)} m a day`, 54, 62, 24, '#fff', 'left', true); text(g, day(MAPS[i][0]), 54, 84, 14, '#bcd2ea'); text(g, 'Shape is drawn, averages are real', W - 38, 314, 14, '#fff', 'right');
        MAPS.forEach(([d, v], k) => { const hgt = (v - 0.62) * 185, x = 34 + k * 21, warm = +d.slice(5, 7) < 9; rr(g, x, 432 - hgt, 16, hgt, 2, k === i ? '#fff' : warm ? '#f2a65a' : '#5aa9e6'); if (!k || MAPS[k - 1][0].slice(0, 4) !== d.slice(0, 4)) text(g, d.slice(0, 4), x, 452, 13, '#bcd2ea'); }); text(g, 'Orange: started before September', W - 38, 346, 13, '#f2a65a', 'right');
      },
      down(p) { if (p.y > 325) { hold = true; play = false; b.textContent = 'Play all eight years'; i = pickAt(p); tell(); } }, move(p) { if (hold) { i = pickAt(p); tell(); } }, up() { hold = false; }, key(k, down) { if (!/^Arrow(Left|Right)$/.test(k)) return false; if (down) { i = clamp(i + (k === 'ArrowRight' ? 1 : -1), 0, MAPS.length - 1); tell(); } return true; }, status: () => `Map ${i + 1} of ${MAPS.length}`, get i() { return i; },
    };
  };
  // 3. guess the next one
  const guess = () => {
    const FIRST = 6, ROUNDS = 8; let k = FIRST, mine = null, you = 0, lazy = 0, n = 0, t = 0, aim = null; const Y = (v) => 392 - (v - 0.7) * 760, start = () => { k = FIRST + Math.floor(Math.random() * (MAPS.length - FIRST - ROUNDS)); mine = null; you = lazy = n = 0; ask(); }, ask = () => ui.say(`Next map starts ${day(MAPS[k][0])}. Click how fast the ice will be.`); start(); ui.btn('Start again', start); const k0 = () => k - 1;
    return {
      step(dt) { t = Math.min(1, t + dt * 2.4); }, still: () => t >= 1,
      draw(g) {
        night(g); for (let v = 0.7; v < 1.11; v += 0.1) { line(g, [[70, Y(v)], [770, Y(v)]], 'rgba(255,255,255,.12)', 1); text(g, v.toFixed(1), 60, Y(v) + 5, 14, '#9fb8d2', 'right'); } text(g, 'metres a day', 72, 78, 14, '#9fb8d2'); const from = k - FIRST, X = (i) => 120 + (i - from) * 95, seen = MAPS.slice(from, k); line(g, seen.map(([, v], i) => [X(from + i), Y(v)]), '#5aa9e6', 4); seen.forEach(([d, v], i) => { circ(g, X(from + i), Y(v), 8, '#fff'); text(g, `${d.slice(8)} ${MONTH[+d.slice(5, 7) - 1].slice(0, 3)}`, X(from + i), 422, 14, '#cfe3f7', 'center'); text(g, d.slice(0, 4), X(from + i), 441, 13, '#8aa5c2', 'center'); });
        const x = X(k); rr(g, x - 34, 92, 68, 308, 10, 'rgba(255,209,102,.13)', 'rgba(255,209,102,.5)'); g.setLineDash([4, 6]); line(g, [[X(k - 1), Y(MAPS[k - 1][1])], [x, Y(MAPS[k - 1][1])]], 'rgba(255,255,255,.45)', 2); g.setLineDash([]); if (aim && mine === null) line(g, [[x - 28, aim], [x + 28, aim]], '#ffd166', 4);
        if (mine !== null) { circ(g, x, Y(mine), 9, '#ffd166'); text(g, 'you', x + 16, Y(mine) + 5, 15, '#ffd166', 'left', true); const v = lerp(MAPS[k - 1][1], MAPS[k][1], ease(t)); circ(g, x, Y(v), 10, '#66e08a'); text(g, 'ice', x - 16, Y(v) + 5, 15, '#66e08a', 'right', true); } text(g, n ? `Average miss: you ${(you / n).toFixed(3)}, "nothing changes" ${(lazy / n).toFixed(3)}` : 'Can you beat "nothing changes"?', 70, 44, 19, '#fff', 'left', true); text(g, 'Real averages, 2017 to 2025', W - 30, 78, 14, '#9fb8d2', 'right');
      },
      move(p) { aim = p.y > 92 && p.y < 400 ? p.y : null; },
      key(k, down) { if (!/^(ArrowUp|ArrowDown|Enter)$/.test(k)) return false; if (down) { if (k === 'Enter') this.down({ y: aim || Y(MAPS[k0()][1]) }); else aim = clamp((aim || Y(MAPS[k0()][1])) + (k === 'ArrowUp' ? -8 : 8), 93, 399); } return true; },
      down(p) { if (n >= ROUNDS && mine !== null) { start(); return; } if (mine !== null) { k++; mine = null; ask(); return; } if (p.y < 80 || p.y > 410) return; mine = clamp(0.7 + (392 - p.y) / 760, 0.68, 1.12); you += Math.abs(mine - MAPS[k][1]); lazy += Math.abs(MAPS[k - 1][1] - MAPS[k][1]); n++; t = 0; ui.say(n >= ROUNDS ? (you < lazy ? 'You beat "nothing changes". The real model forecasts a whole map at once: R\u00b2 0.856, error 0.568 metres a day.' : '"Nothing changes" won, and it is hard to beat. The real model learns only what that guess gets wrong.') : `It was ${MAPS[k][1].toFixed(2)}. Click for the next one.`); }, status: () => `Round ${n} of ${ROUNDS}`, get n() { return n; }, get next() { return MAPS[k][1]; }, y: Y,
    };
  };
  const TABS = { track, maps, guess }, set = (k) => { tab = k; ui.clear(); pick(); now = TABS[k](); }, pick = () => ui.pick('Step', [['track', '1 Track the ice'], ['maps', '2 Read the maps'], ['guess', '3 Beat the forecast']], tab, set); set('track');
  return { step: (dt) => now.step(dt), draw: (g) => now.draw(g), down: (p) => now.down(p), move: (p) => now.move && now.move(p), up: () => now.up && now.up(), key: (k, d) => (now.key ? now.key(k, d) : false), still: () => (now.still ? now.still() : false), status: () => now.status(), tab: set, get now() { return now; } };
};

// ------------------------------------------------------------------ sharing the roads
export const ROADS = [{ name: 'Fast road', t: 14, cap: 1200, c: [250, 214] }, { name: 'Coast road', t: 18, cap: 1000, c: [250, 64] }, { name: 'Back lanes', t: 21, cap: 700, c: [250, 392] }];
export const mins = (r, x) => r.t * (1 + 0.15 * (x / r.cap) ** 4);
/** The split that wastes the least time in total: each next car goes where it adds the least to everybody's trip. */
export function bestSplit(n, roads = ROADS, by = 20) { const x = roads.map(() => 0), extra = (r, v) => (v + by) * mins(r, v + by) - v * mins(r, v); for (let k = 0; k < n; k += by) { let b = 0; roads.forEach((r, i) => { if (extra(r, x[i]) < extra(roads[b], x[b])) b = i; }); x[b] += by; } return x; }
export const average = (x, roads = ROADS) => x.reduce((s, v, i) => s + v * mins(roads[i], v), 0) / (x.reduce((a, b) => a + b, 0) || 1);
const roads = (ui) => {
  let n = 2000, x = [2000, 0, 0], cur = [...x], t = 0, moves = 0, best = average(bestSplit(n)); const A = [86, 228], B = [714, 228], at = (i, u) => { const m = ROADS[i].c[1], y = m, v = 1 - u; return [v ** 3 * A[0] + 3 * v * v * u * (A[0] + 90) + 3 * v * u * u * (B[0] - 90) + u ** 3 * B[0], v ** 3 * A[1] + 3 * v * v * u * y + 3 * v * u * u * y + u ** 3 * B[1]]; };
  const path = ROADS.map((_, i) => Array.from({ length: 41 }, (_2, k) => at(i, k / 40))), cars = Array.from({ length: 84 }, (_, i) => ({ k: (i + 0.5) / 84, u: (i * 0.618) % 1, c: ['#fff', '#ffd166', '#cfe3f7', '#ff9e7a'][i % 4] })), tell = () => { const a = average(x), d = a - best; ui.say(d < 0.15 ? `${a.toFixed(1)} minutes. That is as good as it gets.` : `Average trip ${a.toFixed(1)} minutes. The best split manages ${best.toFixed(1)}.`); };
  const set = (v) => { x = v; tell(); }, slider = ui.range('People', 400, 3200, 2000, (v) => { const k = Math.round(v / 200) * 200, s = x.reduce((a, b) => a + b, 0) || 1; n = k; best = average(bestSplit(n)); const y = x.map((q) => Math.round(q / s * n / 200) * 200); y[0] += n - y[0] - y[1] - y[2]; if (y[0] < 0) { y[1] += y[0]; y[0] = 0; } set(y); }, 200);
  ui.btn('Everyone takes the fastest', () => set([n, 0, 0])); ui.btn('Show the best split', () => set(bestSplit(n)), true); ui.btn('New rush hour', () => { n = 800 + Math.floor(Math.random() * 13) * 200; slider.value = n; best = average(bestSplit(n)); moves = 0; set([n, 0, 0]); }); tell();
  const town = layer((g) => {
    g.fillStyle = '#26364a'; g.fillRect(0, 0, W, H); const d = dice(12); for (let a = 0; a < 26; a++) for (let b = 0; b < 15; b++) { const px = a * 32 - 6, py = b * 32 - 6; if (d() < 0.1) continue; rr(g, px + 2, py + 2, 26, 26, 3, d() < 0.14 ? '#2f5a48' : ['#31455d', '#354b64', '#2d4056'][Math.floor(d() * 3)]); if (d() < 0.55) for (let q = 0; q < 3; q++) { g.fillStyle = `rgba(255,220,140,${0.12 + d() * 0.3})`; g.fillRect(px + 6 + d() * 16, py + 6 + d() * 16, 3, 3); } }
    g.fillStyle = '#1c5f86'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 34); g.bezierCurveTo(600, 62, 470, 8, 330, 34); g.bezierCurveTo(200, 58, 90, 20, 0, 40); g.fill(); rr(g, 330, 262, 130, 60, 14, '#2f6b4c'); for (let i = 0; i < 12; i++) circ(g, 344 + d() * 100, 274 + d() * 36, 5 + d() * 5, i % 2 ? '#3f8a60' : '#37795a'); path.forEach((p) => { line(g, p, '#141c28', 34); line(g, p, '#4b5866', 28); });
  });
  return {
    step(dt) { t += dt; cur = cur.map((c, i) => lerp(c, x[i], Math.min(1, dt * 4))); const tot = cur[0] + cur[1] + cur[2] || 1; for (const c of cars) { const f = c.k * tot; c.r = f < cur[0] ? 0 : f < cur[0] + cur[1] ? 1 : 2; c.u = (c.u + dt * 3 / mins(ROADS[c.r], cur[c.r])) % 1; } },
    draw(g) {
      town(g); ROADS.forEach((r, i) => { const load = clamp(mins(r, cur[i]) / r.t - 1, 0, 1.1) / 1.1; line(g, path[i], cur[i] > 5 ? `hsl(${lerp(140, 4, load)} 62% 46%)` : '#5c6977', 18); }); for (const c of cars) { if (c.r === undefined) continue; const [px, py] = at(c.r, c.u), [qx, qy] = at(c.r, Math.min(1, c.u + 0.01)), a = Math.atan2(qy - py, qx - px); g.save(); g.translate(px, py); g.rotate(a); rr(g, -6, -3.5 + (c.k * 997 % 6) - 3, 12, 7, 2.5, c.c); g.restore(); }
      ROADS.forEach((r, i) => { const [px, py] = at(i, 0.5); rr(g, px - 112, py - 21, 224, 42, 10, 'rgba(12,18,30,.9)', '#8fa6c2'); text(g, `${r.name}  ${Math.round(mins(r, cur[i]))} min`, px, py - 2, 16, '#fff', 'center', true); text(g, `${(Math.round(cur[i] / 10) * 10).toLocaleString('en')} people`, px, py + 15, 13, '#bcd2ea', 'center'); });
      for (const [p, s, c] of [[A, 'Home', '#e64980'], [B, 'Work', '#4dabf7']]) { circ(g, ...p, 25, c, '#fff'); text(g, s, p[0], p[1] + 5, 15, '#fff', 'center', true); }
    },
    down(p) { let b = -1, d = 44; path.forEach((q, i) => q.forEach(([a, c]) => { const e = dist(a, c, p.x, p.y); if (e < d) { d = e; b = i; } })); if (b >= 0) this.send(b); }, key(k, down) { if (!/^[123]$/.test(k)) return false; if (down) this.send(k - 1); return true; },
    send(b) { const from = [0, 1, 2].filter((i) => i !== b && x[i] > 0).sort((i, j) => mins(ROADS[j], x[j]) - mins(ROADS[i], x[i]))[0]; if (from === undefined) return; const k = Math.min(200, x[from]), y = [...x]; y[from] -= k; y[b] += k; moves++; set(y); },
    status: () => `${n.toLocaleString('en')} people, ${moves} ${moves === 1 ? 'move' : 'moves'}`, avg: () => average(x), share(v) { set(v ? bestSplit(n) : [n, 0, 0]); }, get x() { return x; },
  };
};

export default { ice, roads };
