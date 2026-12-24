// Flutter: the rules, without a screen. Units: the butterfly sits at x = 0, y runs down from 0 (top) to g.H (bottom).
export const LINES = ['Look up. It was there all along.', 'I can read this and still look at you.', 'It listens while I talk.', 'When I stop, it waits.', 'Nobody on the call can see it.', 'It lives right under the camera.', 'So I never lose my place.'];
export const R = 12, SEA = 30, TOP = 50, NOTCH = 74, WAVE = 150;

export function createFlight(H = 400, rnd = Math.random) {
  const g = { H, d: 0, from: 0, v: 150, y: H * 0.45, vy: 0, hold: false, lives: 3, safe: 1.5, score: 0, streak: 0, top: 0, words: 0, lines: 0, line: 0, at: 0, over: false, went: false, objs: [], events: [], next: 420, mid: H * 0.45 };
  let id = 0; const say = (t, o = {}) => g.events.push({ t, ...o }), put = (o) => { o.id = ++id; o.born = g.d; g.objs.push(o); return o; };
  g.text = () => LINES[g.line % LINES.length].split(' ');
  g.gap = () => Math.max(128, 205 - (g.d - g.from) / 160) * (0.75 + 0.25 * H / 400);
  function gate() {
    const gap = g.gap(), lo = TOP + gap / 2 + 38, hi = g.H - SEA - gap / 2 - 38, reach = Math.min(150, (g.next - g.last || 300) * 0.6);
    const mid = Math.max(lo, Math.min(hi, g.mid + (rnd() * 2 - 1) * reach)), x = g.next - g.d, both = g.d > 900 && rnd() < 0.55, top = both || rnd() < 0.5;
    if (top) put({ k: 'notch', x, h: mid - gap / 2 }); if (both || !top) put({ k: 'wave', x: x + (both ? 0 : 20), h: g.H - SEA - (mid + gap / 2), s: rnd() * 6 });
    const step = Math.max(215, 300 - g.d / 90) * (0.8 + g.v / 700);
    if (g.d > 1500 && rnd() < 0.22) put({ k: 'gull', x: x + step * 0.55, y: mid < g.H / 2 ? g.H - SEA - 60 - rnd() * 40 : TOP + 40 + rnd() * 30, s: rnd() * 6 });
    else put({ k: 'word', x: x + step / 2, y: Math.max(TOP + 24, Math.min(g.H - SEA - 40, mid + (rnd() - 0.5) * 70)) });
    g.last = g.next; g.next += step; g.mid = mid;
  }
  // the words still ahead always read on from the last one caught, so a missed word comes round again
  function label() { let l = g.line, i = g.at; for (const o of g.objs) { if (o.k !== 'word' || o.got) continue; const t = LINES[l % LINES.length].split(' '); o.w = t[i]; o.next = l === g.line && i === g.at; if (++i >= t.length) { i = 0; l++; } } }
  function hurt(o) { if (g.safe > 0) return; g.lives--; g.safe = 1.8; g.streak = 0; say('hit', { o }); if (g.lives <= 0) { g.over = true; say('over'); } }
  g.touch = (o) => { // is the butterfly inside this one?
    if (o.k === 'notch') { const dx = Math.max(0, Math.abs(o.x) - NOTCH / 2 + 6), dy = Math.max(0, g.y - o.h + 6); return dx * dx + dy * dy < R * R; }
    if (o.k === 'wave') { const u = o.x / (WAVE / 2); return Math.abs(u) < 1 && g.y + R * 0.7 > g.H - SEA - o.h * (1 - u * u); }
    return Math.hypot(o.x, o.y - g.y) < (o.k === 'word' ? 36 : 22);
  };
  g.step = (dt) => {
    if (g.over) return; if (g.hold) g.went = true;
    g.v = Math.min(275, 150 + (g.d - g.from) / 75); g.d += g.v * dt; g.safe = Math.max(0, g.safe - dt);
    if (!g.went) { g.y = g.H * 0.45 + Math.sin(g.d / 40) * 7; g.next = g.d + 420; g.from = g.d; return; }      // hovers, and the world waits, until the first press
    g.vy = Math.max(-255, Math.min(285, g.vy + (g.hold ? -1020 : 780) * dt)); g.y += g.vy * dt;
    if (g.y < TOP + R) { g.y = TOP + R; g.vy = Math.max(0, g.vy); }
    if (g.y > g.H - SEA - R) { g.y = g.H - SEA - R; g.vy = -250; hurt({ k: 'sea' }); }
    while (g.next < g.d + 1100) { gate(); label(); }
    for (const o of g.objs) {
      o.x -= (g.v + (o.k === 'gull' ? 70 : 0)) * dt; if (o.k === 'gull') o.y += Math.sin(g.d / 60 + o.s) * 26 * dt; if (o.got) continue;
      if (o.k === 'word') { if (g.touch(o)) { o.got = true; g.at++; g.words++; g.streak++; g.top = Math.max(g.top, g.streak); const p = 10 * Math.min(10, g.streak); g.score += p; say('word', { o, p, n: g.streak }); if (g.at >= g.text().length) { g.at = 0; g.line++; g.lines++; g.score += 100; const back = g.lives < 3; if (back) g.lives++; say('line', { back }); } label(); } else if (o.x < -60) { o.got = true; if (g.streak > 1) say('lost'); g.streak = 0; label(); } } else if (g.touch(o)) hurt(o);
    }
    g.objs = g.objs.filter((o) => o.x > -260);
  };
  g.total = () => g.score + Math.floor((g.d - g.from) / 20);
  return g;
}
