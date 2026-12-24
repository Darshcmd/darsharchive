// What the Workbench minis share: an 800 x 460 drawing surface, a few shapes, and a cache for backgrounds that never change.
export const W = 800, H = 460, TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, dist = (a, b, c, d) => Math.hypot(a - c, b - d), ease = (t) => t * t * (3 - 2 * t);
export const view = { px: 1, small: 0 };   // set by the window: canvas pixels per unit, and the smallest readable print
const UI = 'Tahoma, Verdana, sans-serif';
export const rr = (g, x, y, w, h, r, fill, stroke, wide = 2) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = wide; g.stroke(); } };
export const circ = (g, x, y, r, fill, stroke, wide = 2) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = wide; g.stroke(); } };
export const oval = (g, x, y, a, b, fill) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = fill; g.fill(); };
export const text = (g, t, x, y, size = 14, fill = '#1d2733', align = 'left', bold = false, face = UI) => { g.font = `${bold ? 'bold ' : ''}${Math.max(size, view.small)}px ${face}`; g.textAlign = align; g.fillStyle = fill; g.fillText(t, x, y); };
export const line = (g, pts, c, w) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
export const shade = (g, x0, y0, x1, y1, ...stops) => { const s = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => s.addColorStop(i / (stops.length - 1), c)); return s; };
export const glow = (g, x, y, r, c /* #rrggbb */, a = 1) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, c); s.addColorStop(1, c + '00'); g.globalAlpha = a; g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
/** The same numbers every time, so a scene looks the same on every visit. */
export const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
/** Draws once, then copies: for everything in a scene that does not move. */
export function layer(paint) {
  let c = null, k = 0;
  return (g) => { if (!c || k !== view.px) { k = view.px; c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const q = c.getContext('2d'); q.scale(c.width / W, c.height / H); paint(q); } g.drawImage(c, 0, 0, W, H); };
}
/** A wooden table top, used by the hardware minis. */
export const wood = (g, y, c = '#c79a63') => { g.fillStyle = c; g.fillRect(0, y, W, H - y); const d = dice(y + 7); for (let i = 0; i < 26; i++) { const q = y + d() * (H - y); g.strokeStyle = `rgba(80,45,12,${0.05 + d() * 0.1})`; g.lineWidth = 1 + d() * 2; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(W * 0.3, q + d() * 10 - 5, W * 0.6, q + d() * 12 - 6, W, q + d() * 6 - 3); g.stroke(); } g.fillStyle = shade(g, 0, y, 0, y + 22, 'rgba(0,0,0,.22)', 'rgba(0,0,0,0)'); g.fillRect(0, y, W, 22); };
