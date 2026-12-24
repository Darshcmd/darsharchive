// Shared by the newer games (Track Run, Flutter, Blocks): short synth sounds through the desktop's own volume, best scores, and the card over the picture.
import * as Sound from '../lib/sound.js';
import { h } from './projects.kit.js';

export const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* private window */ } },
};

/** note(from, to, seconds, wave, loudness, delay) and hiss(seconds, loudness, from, to). Silent when switched off, muted or blocked. */
export function synth(key) {
  let on = store.get(key, true) !== false, noise = null;
  const start = () => { if (!on || Sound.isMuted()) return null; const ac = Sound.context(), out = Sound.output(); if (!ac || !out) return null; if (ac.state !== 'running') ac.resume().catch(() => {}); return [ac, out]; };
  const s = {
    get on() { return on; }, toggle() { on = !on; store.set(key, on); },
    note(a, b, d, type = 'triangle', v = 0.08, wait = 0) {
      const c = start(); if (!c) return; const [ac, out] = c, t = ac.currentTime + 0.005 + wait, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d * 0.9);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.03);
    },
    hiss(d, v, from = 900, to = 300) {
      const c = start(); if (!c) return; const [ac, out] = c, t = ac.currentTime + 0.005;
      if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const q = noise.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; }
      const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); n.connect(f).connect(g).connect(out); n.start(t, Math.random() * 0.5); n.stop(t + d + 0.02);
    },
    tune(notes, step = 0.09, type = 'triangle', v = 0.07) { notes.forEach((f, i) => s.note(f, f, step * 2.2, type, v, i * step)); },
  };
  return s;
}

/** The card over the picture: title, lines of text, buttons. show(null) hides it. */
export function makeCard() {
  const el = h('div', { class: 'gk-card', hidden: true });
  el.show = (c) => {
    el.hidden = !c; if (!c) return;
    el.replaceChildren(h('h2', { text: c.title }), ...(c.lines || []).map((t) => h('p', { text: t })), c.table ? h('dl', {}, c.table.map(([a, b]) => h('div', {}, h('dt', { text: a }), h('dd', { text: b })))) : '',
      h('div', { class: 'gk-btns' }, c.buttons.map(([t, fn], i) => { const b = h('button', { class: 'xp-btn' + (i ? '' : ' default'), type: 'button', text: t }); b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); return b; })));
  };
  return el;
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
