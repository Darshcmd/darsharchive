// Blocks: the rules and the computer player, without a screen.
export const W = 10, H = 20;
export const SHAPES = { I: ['....', '####', '....', '....'], J: ['#..', '###', '...'], L: ['..#', '###', '...'], O: ['##', '##'], S: ['.##', '##.', '...'], T: ['.#.', '###', '...'], Z: ['##.', '.##', '...'] };
const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0], [0, -2]];
const POINTS = [0, 100, 300, 500, 800];

export const cells = (m) => m.flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [[x, y]] : [])));
export const turn = (m, dir = 1) => m.map((_, y) => m.map((__, x) => (dir > 0 ? m[m.length - 1 - x][y] : m[x][m.length - 1 - y])).join(''));

/** The rules, without a screen: board, falling piece, scoring. */
export function createGame(rnd = Math.random) {
  const g = { board: Array.from({ length: H }, () => Array(W).fill('')), score: 0, lines: 0, level: 1, combo: 0, over: false, cur: null, hold: '', held: false, queue: [], events: [] };
  const bag = () => { const b = Object.keys(SHAPES); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const fits = (m, x, y) => cells(m).every(([cx, cy]) => { const X = x + cx, Y = y + cy; return X >= 0 && X < W && Y < H && (Y < 0 || !g.board[Y][X]); });
  function spawn(k) { while (g.queue.length < 5) g.queue.push(...bag()); const id = k || g.queue.shift(); const m = SHAPES[id]; g.cur = { id, m, x: Math.floor((W - m.length) / 2), y: id === 'I' ? -1 : 0 }; if (!fits(m, g.cur.x, g.cur.y)) { g.over = true; g.events.push({ t: 'over' }); } }
  function lock() {
    const c = g.cur; let top = false;
    cells(c.m).forEach(([x, y]) => { if (c.y + y < 0) top = true; else g.board[c.y + y][c.x + x] = c.id; });
    g.events.push({ t: 'lock' });
    const full = g.board.flatMap((r, y) => (r.every(Boolean) ? [y] : []));
    if (!full.length) g.combo = 0;
    if (full.length) { g.combo++; g.events.push({ t: 'clear', rows: full.map((y) => [y, g.board[y].slice()]), combo: g.combo }); full.forEach((y) => { g.board.splice(y, 1); g.board.unshift(Array(W).fill('')); }); g.lines += full.length; g.score += (POINTS[full.length] + 50 * (g.combo - 1)) * g.level; const l = 1 + Math.floor(g.lines / 10); if (l > g.level) { g.level = l; g.events.push({ t: 'level' }); } }
    g.held = false; if (top) { g.over = true; g.events.push({ t: 'over' }); } else spawn();
  }
  Object.assign(g, {
    move(dx) { if (g.over || !fits(g.cur.m, g.cur.x + dx, g.cur.y)) return false; g.cur.x += dx; return true; },
    rotate(d = 1) { if (g.over) return false; const m = turn(g.cur.m, d); for (const [x, y] of KICKS) if (fits(m, g.cur.x + x, g.cur.y + y)) { g.cur.m = m; g.cur.x += x; g.cur.y += y; return true; } return false; },
    grounded: () => !fits(g.cur.m, g.cur.x, g.cur.y + 1),
    down(soft) { if (g.over) return false; if (g.grounded()) return false; g.cur.y++; if (soft) g.score++; return true; },
    lock() { if (!g.over) lock(); },
    drop() { if (g.over) return; const { id, m, x, y } = g.cur; let n = 0; while (g.down()) n++; g.score += n * 2; g.events.push({ t: 'drop', id, m, x, y, n }); lock(); },
    ghost() { let y = g.cur.y; while (fits(g.cur.m, g.cur.x, y + 1)) y++; return y; },
    swap() { if (g.over || g.held) return false; const old = g.hold; g.hold = g.cur.id; spawn(old || undefined); g.held = true; return true; },
  });
  spawn(); return g;
}
export const gravity = (lv) => Math.max(0.05, 0.8 * 0.83 ** (lv - 1));

/** Where a careful player would put this piece: tries every turn and column and scores the board it leaves. */
export function advise(g) {
  let best = null;
  const free = (m, x, y) => cells(m).every(([cx, cy]) => { const X = x + cx, Y = y + cy; return X >= 0 && X < W && Y < H && (Y < 0 || !g.board[Y][X]); });
  for (let t = 0, m = g.cur.m; t < 4; t++, m = turn(m)) for (let x = -2; x < W; x++) {
    if (!free(m, x, g.cur.y)) continue; let y = g.cur.y; while (free(m, x, y + 1)) y++;
    const b = g.board.map((r) => r.map(Boolean)); cells(m).forEach(([cx, cy]) => { if (y + cy >= 0) b[y + cy][x + cx] = true; }); const kept = b.filter((r) => !r.every(Boolean)), rows = H - kept.length; while (kept.length < H) kept.unshift(Array(W).fill(false));
    let sum = 0, holes = 0, rough = 0, prev = null; for (let c = 0; c < W; c++) { let top = kept.findIndex((r) => r[c]); if (top < 0) top = H; const hh = H - top; sum += hh; for (let q = top + 1; q < H; q++) if (!kept[q][c]) holes++; if (prev !== null) rough += Math.abs(prev - hh); prev = hh; }
    const v = rows * 0.76 - sum * 0.51 - holes * 0.9 - rough * 0.18; if (!best || v > best.v) best = { v, x, turns: t };
  }
  return best;
}
