// Track Run: the rules, without a screen. A rover on three tracks; x is the track (-1, 0, 1), z is metres ahead of the rover.
export const TALL = new Set(['rock', 'cart', 'train']);
export const LEN = { rock: 1.6, cart: 3, log: 0.7, train: 34, crack: 1.4, cell: 0.8 };
const FAR = 115;

/** One row across the three tracks. Whatever it draws, at least one track stays open or can be hopped. A train in the middle cuts one side off from the other, so then everything else is low. */
export function makeRow(rnd, level, { shut = null, hurt = false, ease = false } = {}) {
  const row = [null, null, null], open = [0, 1, 2].filter((l) => l !== shut);
  const pick = (a) => a.splice(Math.floor(rnd() * a.length), 1)[0];
  const most = ease ? 2 : 3, n = Math.min(most, shut !== null ? (rnd() < 0.55 ? 1 : 0) : rnd() < 0.12 * Math.min(level, 3) ? 3 : rnd() < 0.25 + 0.12 * Math.min(level, 4) ? 2 : 1);
  const left = open.slice(); let hop = false;
  for (let i = 0; i < n && left.length; i++) { const last = i === n - 1 && !left.slice(1).length, low = rnd() < 0.36 || (last && !hop) || shut === 1; if (low) hop = true; row[pick(left)] = low ? 'log' : rnd() < 0.5 ? 'rock' : 'cart'; }
  if (left.length) { const r = rnd(); if (hurt && r < 0.14) row[pick(left)] = 'cell'; else if (r < 0.72) row[pick(left)] = 'crack'; }
  return row;
}

export function createRun(rnd = Math.random) {
  const g = { d: 0, v: 13, lane: 1, x: 0, y: 0, vy: 0, lives: 3, safe: 0, score: 0, cracks: 0, missed: 0, combo: 0, top: 0, over: false, objs: [], events: [], shut: null, next: 45, nextTrain: 420, horn: 0, full: 0 };
  let id = 0; const put = (kind, lane, z) => { const o = { id: ++id, kind, lane, x: lane - 1, z, len: LEN[kind], own: kind === 'train' ? 17 : 0, done: false }; g.objs.push(o); return o; };
  const say = (t, o = {}) => g.events.push({ t, ...o });
  g.left = () => { if (!g.over && g.lane > 0) { g.lane--; say('turn'); } };
  g.right = () => { if (!g.over && g.lane < 2) { g.lane++; say('turn'); } };
  g.hop = () => { if (!g.over && g.y === 0) { g.vy = 7.4; g.y = 0.001; say('hop'); } };
  g.step = (dt) => {
    if (g.over) return;
    g.v = Math.min(33, 13 + g.d / 95); g.d += g.v * dt; g.safe = Math.max(0, g.safe - dt);
    const want = g.lane - 1, k = 8.5 * dt; g.x = Math.abs(want - g.x) <= k ? want : g.x + Math.sign(want - g.x) * k;
    if (g.y > 0) { g.vy -= 21 * dt; g.y = Math.max(0, g.y + g.vy * dt); if (g.y === 0) say('land'); }
    // a train: its track is left empty first, then the horn, then the train
    if (g.shut === null && g.d > g.nextTrain) g.shut = Math.floor(rnd() * 3);
    if (g.shut !== null && !g.objs.some((o) => o.lane === g.shut && o.z > -6)) { if (g.horn === 0) { put('train', g.shut, 175); g.horn = 1; say('horn', { lane: g.shut }); } else { g.shut = null; g.horn = 0; g.nextTrain = g.d + 260 + rnd() * 260; } }
    while (g.next < g.d + FAR) { const row = makeRow(rnd, g.d / 450, { shut: g.shut, hurt: g.lives < 3, ease: g.full > 1 }); g.full = row.every((k) => k === 'log' || TALL.has(k)) ? g.full + 1 : 0; /* at full speed a hop is longer than the gap, so no more than two full rows follow each other */ row.forEach((kind, lane) => kind && put(kind, lane, g.next - g.d)); g.next += Math.max(11.5, 19 - g.d / 260) * (g.v / 13) ** 0.62; }
    for (const o of g.objs) {
      o.z -= (g.v + o.own) * dt; if (o.done) continue;
      const near = o.z < 0.9 && o.z + o.len > -0.7, on = Math.abs(o.x - g.x) < 0.62;
      if (o.kind === 'crack') { if (near && on && g.y < 0.5) { o.done = o.hit = true; g.combo++; g.top = Math.max(g.top, g.combo); g.cracks++; const p = 50 * Math.min(8, g.combo); g.score += p; say('mark', { o, p }); } else if (o.z + o.len < -0.8) { o.done = true; g.missed++; if (g.combo > 1) say('lost'); g.combo = 0; } } else if (o.kind === 'cell') { if (near && on) { o.done = o.hit = true; if (g.lives < 3) g.lives++; g.score += 100; say('cell', { o }); } } else if (near && on && g.safe === 0 && (TALL.has(o.kind) || g.y < 0.55)) { o.done = o.hit = true; g.lives--; g.safe = 1.7; g.combo = 0; say('crash', { o }); if (g.lives <= 0) { g.over = true; say('over'); } }
    }
    g.objs = g.objs.filter((o) => o.z + o.len > -14);
  };
  g.total = () => Math.floor(g.d) + g.score;
  return g;
}
