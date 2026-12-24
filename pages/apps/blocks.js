// Falling Blocks: a fresh browser version of the block game Darsh made with Pygame. Ghost piece, hold, particles, levels.
import { setupRoot, menubar, statusbar, msgbox, h } from './projects.kit.js';
import { store, synth, makeCard, clamp } from './games.kit.js';
import { W, H, SHAPES, cells, createGame, gravity, advise } from './blocks.rules.js';

const LS = 'darsh-blocks-best';
const COL = { I: ['#37b6e6', '#8fe0ff', '#1b7ba0'], J: ['#2f63d8', '#7fa4ff', '#1b3f94'], L: ['#f08c1e', '#ffc27a', '#a85a08'], O: ['#f6c21c', '#ffe88a', '#a87f05'], S: ['#43b548', '#93e58e', '#23752a'], T: ['#a04fd0', '#d59bf5', '#692b90'], Z: ['#e2452f', '#ff9a86', '#962414'] };
const LOOK = [['#141f38', '#27406d'], ['#25173f', '#4f2f78'], ['#0b3036', '#1d6464'], ['#3a1626', '#7a3042'], ['#2b230f', '#6b5320'], ['#10231a', '#2c5f40']], NAMES = ['', 'One row', 'Two rows', 'Three rows', 'Four rows!'];

export default {
  id: 'blocks', title: 'Blocks', icon: 'blocks', size: [470, 640], minSize: [320, 460], single: true, resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root), snd = synth('darsh-blocks-sound'), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let g = createGame(), state = 'ready', fall = 0, rest = 0, alive = true, raf = 0, last = 0, clock = 0, byMenu = false, best = Number(store.get(LS, 0)) || 0;
    let parts = [], sweeps = [], trails = [], pops = [], offs = null, offT = 0, bump = 0, seen = { cur: null, x: 0, y: 0, r: 0 }, bot = null, held = null;
    const menus = menubar([
      { label: '&Game', items: [{ label: '&New', shortcut: 'F2', action: () => start() }, { label: '&Pause', shortcut: 'P', checked: () => state === 'paused' && !byMenu, action: () => { if (byMenu) { byMenu = false; cv.focus({ preventScroll: true }); } else pause(); } }, { label: '&Watch the computer play', action: () => watch() }, { sep: true }, { label: '&Sound', checked: () => snd.on, action: () => { snd.toggle(); cv.focus({ preventScroll: true }); } }, { label: '&Reset best score', action: () => { best = 0; keep(); cv.focus({ preventScroll: true }); } }, { sep: true }, { label: 'E&xit', action: () => ctx.close() }] },
      { label: '&Help', items: [{ label: '&How to play', action: () => { if (state === 'play') pause(); cv.focus({ preventScroll: true }); msgbox(root, { title: 'How to play', icon: 'info32', text: 'Fill a row to clear it. Clear rows with pieces in a row for a combo.\n\nLeft, Right: move\nUp or X: turn, Z: turn back\nDown: faster, Space: drop\nC: put a piece aside\nP: pause\n\nOn a phone you can also drag the piece, tap to turn it and flick down to drop it.' }); } }, { label: '&The original', action: () => ctx.openApp('browser', { projectId: 'blocks' }) }] },
    ]);
    const cv = h('canvas', { class: 'bk-cv', tabindex: '0', 'aria-label': 'Blocks playing field' }), mini = h('canvas', { class: 'bk-mini' }), hold = h('canvas', { class: 'bk-mini' });
    const out = {}; const stat = (k, t) => h('div', { class: 'bk-stat' }, h('span', { text: t }), out[k] = h('b', { text: '0' }));
    const card = makeCard(), well = h('div', { class: 'bk-well' }, cv, card), main = h('div', { class: 'bk-main' }, well, h('div', { class: 'bk-side' }, h('div', { class: 'bk-lab', text: 'Next' }), mini, h('div', { class: 'bk-lab', text: 'Hold' }), hold, stat('score', 'Score'), stat('lines', 'Lines'), stat('level', 'Level')));
    const pads = h('div', { class: 'bk-pads' }, [['Left', () => g.move(-1), 1], ['Turn', () => g.rotate(1)], ['Right', () => g.move(1), 1], ['Down', () => g.down(true), 1], ['Drop', () => g.drop()], ['Hold', () => g.swap()]].map(([t, fn, rep]) => { const b = h('button', { class: 'xp-btn', type: 'button', text: t }); let iv = 0; const off = () => { clearTimeout(iv); clearInterval(iv); iv = 0; }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); off(); act(fn); if (rep) iv = setTimeout(() => { iv = setInterval(() => act(fn), 70); }, 210); /* one tap, one step */ }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => b.addEventListener(n, off)); bag.push(off); return b; }));
    const status = statusbar([{ text: 'Best 0', flex: true }]);
    root.append(menus, main, ctx.isMobile ? pads : '', status);
    const keep = () => { store.set(LS, best); status.set(0, 'Best ' + best.toLocaleString()); };

    // ---------------------------------------------------------------- picture
    const c = cv.getContext('2d'); let S = 20, dpr = 1; const art = new Map();
    function sprite(id, s) { // one block, drawn once per size: a soft bevel with a bright top edge
      const k = id + s; if (art.has(k)) return art.get(k); const [m, hi, lo] = COL[id], e = document.createElement('canvas'), n = Math.round(s * dpr), q = e.getContext('2d'); e.width = e.height = n; const r = n * 0.17, b = n * 0.13;
      q.fillStyle = lo; q.beginPath(); q.roundRect(0.5, 0.5, n - 1, n - 1, r); q.fill(); let f = q.createLinearGradient(0, 0, 0, n); f.addColorStop(0, hi); f.addColorStop(0.5, m); f.addColorStop(1, m); q.fillStyle = f; q.beginPath(); q.roundRect(0.5, 0.5, n - 1, n - 1 - b, r); q.fill();
      f = q.createLinearGradient(0, b, 0, n - b); f.addColorStop(0, m); f.addColorStop(1, lo); q.globalAlpha = 0.55; q.fillStyle = f; q.beginPath(); q.roundRect(b, b, n - b * 2, n - b * 2.6, r * 0.6); q.fill(); q.globalAlpha = 0.6; q.fillStyle = '#fff'; q.beginPath(); q.roundRect(b, b * 0.55, n * 0.42, Math.max(1, b * 0.5), b); q.fill(); art.set(k, e); return e;
    }
    const block = (x, y, id, a = 1) => { c.globalAlpha = a; c.drawImage(sprite(id, S), x * S, y * S, S, S); c.globalAlpha = 1; };
    function tray(el, ids) { const w = 84, s = 16, hh = ids.length > 1 ? 150 : 54, step = ids.length > 1 ? 50 : 54; el.width = w * dpr; el.height = hh * dpr; el.style.width = w + 'px'; el.style.height = hh + 'px'; const q = el.getContext('2d'); q.scale(dpr, dpr); ids.forEach((id, i) => { if (!id) return; const cs = cells(SHAPES[id]), xs = cs.map((p) => p[0]), ys = cs.map((p) => p[1]), pw = Math.max(...xs) - Math.min(...xs) + 1, ph = Math.max(...ys) - Math.min(...ys) + 1; q.globalAlpha = i ? 0.6 : 1; cs.forEach(([x, y]) => q.drawImage(sprite(id, s), (w - pw * s) / 2 + (x - Math.min(...xs)) * s, i * step + (step - ph * s) / 2 + (y - Math.min(...ys)) * s, s, s)); }); }
    let sig = '';
    function draw() {
      const look = LOOK[(g.level - 1) % LOOK.length], BW = W * S, BH = H * S; c.setTransform(dpr, 0, 0, dpr, 0, 0); let f = c.createLinearGradient(0, 0, 0, BH); f.addColorStop(0, look[0]); f.addColorStop(1, look[1]); c.fillStyle = f; c.fillRect(0, 0, BW, BH);
      c.fillStyle = 'rgba(255,255,255,.035)'; for (let x = 1; x < W; x += 2) c.fillRect(x * S, 0, S, BH); c.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 1; y < H; y++) c.fillRect(0, y * S, BW, 1);
      if (state === 'paused') { tell(); return; }
      c.save(); c.translate(0, bump * S * 0.22); const e = offs ? Math.max(0, 1 - Math.max(0, offT - 0.09) / 0.16) ** 2 : 0;
      const tall = g.board.findIndex((r) => r.some(Boolean)); if (tall >= 0 && tall < 5 && !g.over) { c.fillStyle = `rgba(255,70,50,${0.1 + 0.08 * Math.sin(clock * 6)})`; c.fillRect(0, 0, BW, BH * 0.35); }
      trails.forEach((t) => { const a = (1 - t.t / 0.28) * 0.5; new Set(cells(t.m).map((p) => p[0])).forEach((x) => { const y1 = Math.max(...cells(t.m).filter((p) => p[0] === x).map((p) => p[1])), gr = c.createLinearGradient(0, t.y * S, 0, (t.y + t.n + y1) * S); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, COL[t.id][1]); c.globalAlpha = a; c.fillStyle = gr; c.fillRect((t.x + x) * S, t.y * S, S, (t.n + y1) * S); }); }); c.globalAlpha = 1;
      g.board.forEach((r, y) => r.forEach((id, x) => id && block(x, y - (offs ? offs[y] * e : 0), id)));
      if (!g.over && g.cur) { const cur = g.cur, gy = g.ghost(), cs = cells(cur.m); c.lineWidth = Math.max(1.5, S * 0.08); cs.forEach(([x, y]) => { if (gy + y < 0) return; c.fillStyle = COL[cur.id][1]; c.globalAlpha = 0.13; c.beginPath(); c.roundRect((cur.x + x) * S + 1.5, (gy + y) * S + 1.5, S - 3, S - 3, S * 0.15); c.fill(); c.globalAlpha = 0.6; c.strokeStyle = COL[cur.id][1]; c.stroke(); }); c.globalAlpha = 1; c.save(); c.beginPath(); c.rect(0, 0, BW, BH + S); c.clip(); const glow = g.grounded() ? Math.min(1, rest * 2) * 0.35 : 0; cs.forEach(([x, y]) => { block(seen.x + x, seen.y + y, cur.id); if (glow) { c.fillStyle = `rgba(255,255,255,${glow})`; c.fillRect((seen.x + x) * S, (seen.y + y) * S, S, S); } }); c.restore(); }
      sweeps.forEach((q) => { const k = q.t / 0.24, w = BW * Math.min(1, k * 1.8); c.globalAlpha = 1 - k; c.fillStyle = '#fff'; c.fillRect((BW - w) / 2, (q.y + k * 0.42) * S, w, S * (1 - k * 0.84)); }); c.globalAlpha = 1;
      parts.forEach((p) => block2(p)); c.restore();
      pops.forEach((p) => { const k = p.t / 1.1, z = Math.min(1, p.t * 9); c.globalAlpha = Math.min(1, (1 - k) * 2.4); c.font = `800 ${S * (p.big ? 1.25 : 0.9) * (0.7 + 0.3 * z)}px "Trebuchet MS", Tahoma, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = S * 0.24; c.strokeStyle = 'rgba(8,12,26,.75)'; const y = (p.y - k * 1.5) * S; c.strokeText(p.s, BW / 2, y); c.fillStyle = p.c; c.fillText(p.s, BW / 2, y); }); c.globalAlpha = 1; tell();
    }
    const block2 = (p) => { const s = S * p.s * (1 - p.t / p.life); c.globalAlpha = 1; c.fillStyle = COL[p.id][p.k]; c.save(); c.translate(p.x * S, p.y * S); c.rotate(p.r + p.t * p.w); c.fillRect(-s / 2, -s / 2, s, s); c.restore(); };
    let shown = 0;
    function tell() { const s = [g.queue.slice(0, 3), g.hold, g.held, g.lines, g.level, dpr].join(); if (s !== sig) { sig = s; tray(mini, g.queue.slice(0, 3)); tray(hold, [g.hold]); hold.style.opacity = g.held ? 0.45 : 1; out.lines.textContent = g.lines; out.level.textContent = g.level; } const d = g.score - shown; shown = d > 0 && state === 'play' && !reduced ? shown + Math.ceil(d * 0.25) : g.score; const t = shown.toLocaleString(); if (out.score.textContent !== t) out.score.textContent = t; }

    // ---------------------------------------------------------------- playing
    function events() {
      for (const e of g.events.splice(0)) {
        const mine = state === 'play';
        if (e.t === 'clear') {
          const n = e.rows.length, ys = e.rows.map((r) => r[0]); if (mine) { snd.tune([523, 659, 784, 1047, 1319].slice(0, n + 1).map((f) => f * 2 ** (Math.min(6, e.combo - 1) / 12)), n === 4 ? 0.075 : 0.05, 'triangle', 0.08); if (n > 1 || e.combo > 1) pops.push({ s: e.combo > 1 ? `Combo ×${e.combo}` : NAMES[n], y: clamp(ys[0] - 0.6, 3, 15), t: 0, big: n === 4, c: n === 4 ? '#ffe27a' : '#ffffff' }); }
          if (!reduced) { offs = Array(H).fill(0); let to = H - 1; for (let y = H - 1; y >= 0; y--) if (!ys.includes(y)) { offs[to] = to - y; to--; } for (; to >= 0; to--) offs[to] = n; offT = 0; if (n === 4) bump = 1.6; e.rows.forEach(([y, r]) => { sweeps.push({ y, t: 0 }); r.forEach((id, x) => { for (let i = 0; i < (n === 4 ? 4 : 2); i++) parts.push({ x: x + Math.random(), y: y + Math.random(), vx: (Math.random() - 0.5) * 12, vy: -2 - Math.random() * 9, id, k: i % 2, s: 0.16 + Math.random() * 0.2, r: Math.random() * 6, w: (Math.random() - 0.5) * 14, t: 0, life: 0.5 + Math.random() * 0.5 }); }); }); }
        } else if (e.t === 'drop') { if (!reduced) { trails.push({ ...e, t: 0 }); bump = Math.max(bump, 1); } if (mine) snd.note(150, 60, 0.12, 'triangle', 0.13); } else if (e.t === 'lock') { if (mine) snd.note(220, 150, 0.05, 'square', 0.02); } else if (e.t === 'level') { if (mine) { snd.tune([392, 523, 659, 784], 0.07, 'square', 0.03); pops.push({ s: `Level ${g.level}`, y: 8, t: 0, big: true, c: '#8fe0ff' }); } }
        else if (e.t === 'over') { if (!mine) { g = createGame(); bot = null; snap(); return; } const nb = commit(); state = 'over'; held = null; snd.tune([392, 330, 262, 196], 0.13, 'triangle', 0.08); card.show({ title: nb ? 'New best score' : 'Game over', table: [['Score', g.score.toLocaleString()], ['Lines', String(g.lines)], ['Level', String(g.level)]], buttons: [['Play again', start], ['See the Python version', () => ctx.openApp('browser', { projectId: 'blocks' })]] }); }
      }
    }
    function commit() { const nb = (state === 'play' || state === 'paused') && g.score > best; if (nb) { best = g.score; keep(); } return nb; }
    const snap = () => { seen.cur = g.cur; seen.x = g.cur.x; seen.y = g.cur.y; };
    function act(fn) { if (state !== 'play') return; const m = g.cur.m, x = g.cur.x; if (fn()) rest = 0; if (g.cur.m !== m) { if (g.cur === seen.cur) snd.note(520, 700, 0.045, 'triangle', 0.035); } else if (g.cur.x !== x && g.cur === seen.cur) snd.note(330, 330, 0.025, 'square', 0.012); events(); }
    const clean = () => { parts = []; sweeps = []; trails = []; pops = []; offs = null; bump = 0; shown = 0; bot = null; held = null; };
    function start() { commit(); keep(); g = createGame(); state = 'play'; fall = rest = 0; clean(); snap(); card.show(null); cv.focus({ preventScroll: true }); snd.tune([330, 440, 554], 0.07); kick(); }
    function watch() { commit(); g = createGame(); state = 'watch'; fall = rest = 0; clean(); snap(); card.show(null); cv.focus({ preventScroll: true }); status.set(0, ctx.isMobile ? 'The computer is playing. Tap the board to play.' : 'The computer is playing. Press Enter to take over with a new game.'); kick(); }
    function pause() { byMenu = false; if (state === 'play') { state = 'paused'; held = null; card.show({ title: 'Paused', lines: ['The blocks will wait.'], buttons: [['Resume', pause], ['New game', start]] }); } else if (state === 'paused') { state = 'play'; card.show(null); cv.focus({ preventScroll: true }); } kick(); }
    function think(dt) { // the computer's hands: one move every so often, then a drop
      if (!bot || bot.cur !== g.cur) { const a = advise(g); bot = { cur: g.cur, x: a ? a.x : g.cur.x, turns: a ? a.turns : 0, t: 0.25, tries: 0 }; } bot.t -= dt; if (bot.t > 0) return; bot.t = state === 'ready' ? 0.11 : 0.07;
      if (bot.turns) { bot.turns--; const x = g.cur.x; g.rotate(1); if (g.cur.x !== x) bot.tries++; } else if (g.cur.x !== bot.x && bot.tries < 12) { bot.tries++; g.move(Math.sign(bot.x - g.cur.x)); } else g.drop(); events();
    }
    function tick(dt) {
      clock += dt;
      if (state === 'ready' || state === 'watch') think(dt);
      if (state === 'play') {
        if (held) { held.t -= dt; while (held && held.t <= 0) { held.t += held.every; act(held.fn); } }              // a key held down repeats at its own speed, not the keyboard's
        fall += dt; const gv = gravity(g.level); while (fall > gv && state === 'play') { fall -= gv; if (g.down()) rest = 0; } if (state === 'play' && g.grounded()) { rest += dt; if (rest > 0.5) { rest = 0; fall = 0; g.lock(); } } events();
      }
      if (g.cur !== seen.cur) snap(); else { const k = reduced ? 1 : 1 - Math.exp(-dt * 42); seen.x += (g.cur.x - seen.x) * k; seen.y += (g.cur.y - seen.y) * k; }
      bump = Math.max(0, bump - dt * 9); if (offs) { offT += dt; if (offT > 0.25) offs = null; }
      parts.forEach((p) => { p.t += dt; p.vy += 30 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }); parts = parts.filter((p) => p.t < p.life); for (const a of [sweeps, trails, pops]) a.forEach((q) => { q.t += dt; }); sweeps = sweeps.filter((q) => q.t < 0.24); trails = trails.filter((q) => q.t < 0.28); pops = pops.filter((q) => q.t < 1.1);
    }
    // draws only while something moves: a paused or finished game costs nothing
    let win = null; const moving = () => state === 'play' || state === 'watch' || (state === 'ready' && !reduced) || parts.length || pops.length || trails.length || bump > 0;
    function frame(now) { raf = 0; if (!alive) return; const dt = clamp((now - last) / 1000, 0, 0.1); last = Math.max(last, now); win = win || root.closest('.dx-win'); if (!(win && win.style.visibility === 'hidden')) { tick(dt); draw(); } else if (state !== 'play') return; if (moving()) raf = requestAnimationFrame(frame); }
    function kick() { if (!raf && alive) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function size() { const w = well.clientWidth, hh = well.clientHeight; if (!w || !hh) return; dpr = Math.min(2, devicePixelRatio || 1); S = Math.max(8, Math.floor(Math.min((w - 6) / W, (hh - 6) / H))); art.clear(); cv.width = W * S * dpr; cv.height = H * S * dpr; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; sig = ''; draw(); kick(); }
    const KEYS = { ArrowLeft: [() => g.move(-1), 0.15, 0.035], ArrowRight: [() => g.move(1), 0.15, 0.035], ArrowDown: [() => { const r = g.down(true); if (r) fall = 0; return r; }, 0.05, 0.035], ArrowUp: [() => g.rotate(1)], x: [() => g.rotate(1)], z: [() => g.rotate(-1)], ' ': [() => { g.drop(); }], c: [() => g.swap()] };
    bag.on(menus, 'focusin', () => { if (state === 'play') { pause(); byMenu = true; } });                       // the game waits while the menu has the keyboard; Pause in that menu then keeps it paused
    bag.on(root, 'keydown', (e) => {
      if (e.target.closest('.kx-menubar, .kx-modal-shield')) return; if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'F2') { e.preventDefault(); start(); return; } if (k === 'p' || (k === 'Escape' && state === 'play')) { e.preventDefault(); if (!e.repeat) pause(); return; }
      if (state !== 'play') { if (e.target.tagName !== 'BUTTON' && !e.repeat && (k === 'Enter' || (k === ' ' && state !== 'over'))) { e.preventDefault(); /* a last hard drop must not start a new game */ if (state === 'paused') pause(); else start(); } return; }
      const f = KEYS[k]; if (!f) return; e.preventDefault(); if (e.repeat) return; act(f[0]); if (f[1]) held = { k, fn: f[0], t: f[1], every: f[2] };
    });
    bag.on(root, 'keyup', (e) => { if (held && held.k === (e.key.length === 1 ? e.key.toLowerCase() : e.key)) held = null; });
    // on the board itself: drag to move, tap to turn, flick down to drop
    let drag = null;
    bag.on(cv, 'pointerdown', (e) => { cv.focus({ preventScroll: true }); if (state === 'watch') { start(); return; } drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), cur: g.cur, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } });
    bag.on(cv, 'pointermove', (e) => { if (!drag || state !== 'play' || drag.cur !== g.cur) return; const z = S * 0.95; while (Math.abs(e.clientX - drag.x) > z) { const d = Math.sign(e.clientX - drag.x); drag.x += d * z; drag.moved = true; act(() => g.move(d)); } if (performance.now() - drag.t > 160) while (e.clientY - drag.y > z) { drag.y += z; drag.moved = true; if (drag.cur !== g.cur) break; act(KEYS.ArrowDown[0]); } });
    bag.on(cv, 'pointerup', (e) => { const d = drag; drag = null; if (!d || state !== 'play' || d.cur !== g.cur) return; const dy = e.clientY - d.y0, dx = e.clientX - d.x0, t = performance.now() - d.t; if (t < 260 && dy > 45 && dy > Math.abs(dx) * 1.5) act(() => g.drop()); else if (!d.moved && t < 300 && Math.hypot(dx, dy) < 12) act(() => g.rotate(1)); }); bag.on(cv, 'pointercancel', () => { drag = null; });
    bag.on(document, 'visibilitychange', () => { if (document.hidden && state === 'play') pause(); }); bag.on(window, 'blur', () => { held = null; if (state === 'play') pause(); });      // no key-up arrives while another window has the keyboard
    const ro = new ResizeObserver(size); ro.observe(well); snap(); size(); keep(); card.show({ title: 'Blocks', lines: [ctx.isMobile ? 'Drag to move, tap to turn, flick down to drop.' : 'Arrow keys to move and turn, Space to drop.'], buttons: [['Play', start], ['Watch the computer play', watch]] });
    root.__bk = { get g() { return g; }, get state() { return state; }, start, watch, tick, draw };
    return { onResize: size, onFocus: kick, onBlur() { held = null; if (state === 'play') pause(); }, unmount() { commit(); alive = false; cancelAnimationFrame(raf); ro.disconnect(); bag.dispose(); art.clear(); cv.width = cv.height = 0; /* its memory goes back at once */ } };
  },
};
