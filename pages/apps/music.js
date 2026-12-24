// Darsh XP: "My Music". Plays the original tapes in /media/music with a small player of its own.
// If a Spotify playlist is set in the admin page, the Spotify version of this window takes over (music.spotify.js).
import { h, setupRoot, menubar, statusbar } from './projects.kit.js';
import * as Sound from '../lib/sound.js';

const mmss = (s) => (isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
const LABELS = [['#e2452f', '#ffe1d6'], ['#f08c1e', '#fff0d6'], ['#43a047', '#e4f6df'], ['#2f7fd0', '#dfeeff'], ['#8e4fc4', '#f1e3fb'], ['#3a4658', '#e6ebf2']];

// a cassette, drawn per track
export function cassette(i, px, spin = false) {
  const [c, p] = LABELS[i % LABELS.length];
  const reel = (x) => `<g class="${spin ? 'tp-reel' : ''}" style="transform-origin:${x}px 31px"><circle cx="${x}" cy="31" r="7" fill="#f4f1e6" stroke="#2a2f39"/><path d="M${x} 24.500v4M${x - 5.6} 34.300l3.500-2M${x + 5.600} 34.300l-3.500-2" stroke="#2a2f39" stroke-width="2"/></g>`;
  return `<svg viewBox="0 0 80 54" width="${px}" height="${Math.round(px * 54 / 80)}" shape-rendering="geometricPrecision" aria-hidden="true"><rect x="1" y="1" width="78" height="52" rx="4" fill="#3a404c" stroke="#1d2027" stroke-width="2"/><rect x="7" y="6" width="66" height="35" rx="2" fill="${p}"/><rect x="7" y="6" width="66" height="8" fill="${c}"/><rect x="7" y="36" width="66" height="5" fill="${c}"/><rect x="18" y="22" width="44" height="18" rx="9" fill="#2a2f39"/>${reel(28)}${reel(52)}<path d="M20 53l3-8h34l3 8z" fill="#59606d" stroke="#1d2027"/></svg>`;
}

let live = null;       // one player for the page: closing the window stops it

const local = {
  mount(root, ctx) {
    const bag = setupRoot(root); root.classList.add('tp');
    let list = [], cur = -1, sel = 0, shuffle = false, alive = true, dragging = false, wantShuffle = !!(ctx.args && ctx.args.shuffle), shown = null;
    const au = new Audio(); au.preload = 'none'; live = au;
    let vol = 0.8; try { vol = Math.min(1, Math.max(0, Number(localStorage.getItem('darsh-vol') ?? 0.8))); } catch (_) { /* private window */ }
    // the desktop's own volume and mute (the speaker in the taskbar) count here too
    const silent = () => Sound.isMuted() || Sound.getVolume() * vol === 0;
    const level = () => { au.volume = vol * Sound.getVolume(); au.muted = Sound.isMuted(); if (alive && cur >= 0 && !au.paused && !au.error) say(); };
    const setShuffle = (v) => { shuffle = v; bShuf.setAttribute('aria-pressed', String(v)); };
    const menus = menubar([
      { label: '&File', items: [{ label: '&Play', shortcut: 'Enter', action: () => play(sel) }, { label: '&Save this tape...', disabled: () => cur < 0 && !list.length, action: () => { const t = list[cur < 0 ? sel : cur]; const a = h('a', { href: t.src, download: t.title + '.mp3' }); a.click(); } }, { sep: true }, { label: '&Close', action: () => ctx.close() }] },
      { label: '&Play', items: [{ get label() { return au.paused ? '&Resume' : 'Pa&use'; }, shortcut: 'Space', disabled: () => cur < 0, action: () => toggle() }, { label: '&Next', action: () => step(1) }, { label: '&Previous', action: () => step(-1) }, { sep: true }, { label: 'S&huffle', checked: () => shuffle, action: () => setShuffle(!shuffle) }] },
    ]);
    const art = h('div', { class: 'tp-art' }), title = h('h1', { text: 'Soldering Tapes' }), note = h('p', { text: 'Six short tapes to solder to.' });
    const rows = h('div', { class: 'tp-list xp-scroll', role: 'listbox', 'aria-label': 'Tapes', tabindex: '0' });
    const seek = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Position', disabled: true }), vr = h('input', { type: 'range', min: 0, max: 100, value: Math.round(vol * 100), 'aria-label': 'Volume' });
    const time = h('span', { class: 'tp-time', text: '0:00 / 0:00' });
    const icon = (d) => `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
    const PLAY = 'M4.500 2.500v11l9-5.500z', PAUSE = 'M3.500 2.500h3.200v11H3.500zM9.300 2.500h3.200v11H9.300z';
    const btn = (label, d, fn, cls = '') => { const b = h('button', { class: 'tp-btn ' + cls, type: 'button', title: label, 'aria-label': label, html: icon(d) }); b.addEventListener('click', fn); return b; };
    const bPlay = btn('Play', PLAY, () => toggle(), 'big'), bShuf = h('button', { class: 'xp-btn tp-shuf', type: 'button', text: 'Shuffle', 'aria-pressed': 'false' }); bShuf.addEventListener('click', () => setShuffle(!shuffle));
    const status = statusbar([{ text: '', flex: true }]);
    root.append(menus, h('header', { class: 'tp-head' }, art, h('div', {}, h('span', { class: 'tp-kind', text: 'Original music' }), title, note)), rows,
      h('div', { class: 'tp-deck' }, h('div', { class: 'tp-seek' }, seek, time), h('div', { class: 'tp-ctrls' }, btn('Previous', 'M3 3h2v10H3zM14 3v10L6 8z', () => step(-1)), bPlay, btn('Next', 'M11 3h2v10h-2zM2 3v10l8-5z', () => step(1)), bShuf, h('label', { class: 'tp-vol' }, 'Volume', vr))), status);
    art.innerHTML = cassette(0, 128, true);
    function build() {
      rows.replaceChildren(...list.map((t, i) => { const r = h('div', { class: 'tp-row', role: 'option', id: 'tp-' + i }, h('span', { class: 'tp-tape', html: cassette(i, 44) }), h('span', { class: 'tp-t' }, h('b', { text: t.title }), h('small', { text: t.note })), h('span', { class: 'tp-ms', text: mmss(t.ms / 1000) })); r.addEventListener('click', () => { sel = i; if (ctx.isMobile) play(i); else draw(); }); r.addEventListener('dblclick', () => play(i)); return r; })); draw();
    }
    function draw() {
      [...rows.children].forEach((r, i) => { r.classList.toggle('on', i === cur); r.classList.toggle('sel', i === sel); r.setAttribute('aria-selected', String(i === sel)); });
      const r = rows.children[sel]; if (r) { const top = r.offsetTop - rows.offsetTop; if (top < rows.scrollTop) rows.scrollTop = top; else if (top + r.offsetHeight > rows.scrollTop + rows.clientHeight) rows.scrollTop = top + r.offsetHeight - rows.clientHeight; }
      rows.setAttribute('aria-activedescendant', 'tp-' + sel); if (cur < 0) paint();
    }
    function paint() {
      const on = !au.paused && !au.error && cur >= 0; if (on !== shown) { shown = on; bPlay.innerHTML = icon(on ? PAUSE : PLAY); bPlay.title = on ? 'Pause' : 'Play'; bPlay.setAttribute('aria-label', bPlay.title); }
      const w = root.closest('.dx-win'); root.classList.toggle('playing', on && !(w && w.style.visibility === 'hidden'));      // the reels do not turn while the window is minimised
      const d = length(); if (!dragging) seek.value = d ? (au.currentTime / d) * 1000 : 0; time.textContent = `${mmss(dragging ? seek.value / 1000 * d : au.currentTime)} / ${mmss(d)}`; seek.setAttribute('aria-valuetext', time.textContent);
    }
    const length = () => { const t = list[cur < 0 ? sel : cur]; return (cur >= 0 && au.duration) || (t ? t.ms / 1000 : 0); };
    const say = () => status.set(0, `Playing ${list[cur].title}${silent() ? ' (the sound is off)' : ''}`);
    function failed() { if (!alive || cur < 0) return; au.pause(); status.set(0, `${list[cur].title} would not play. Press Play to try again.`); paint(); }
    function play(i) {
      if (!list[i]) return; const t = list[i];
      if (i !== cur) { cur = i; dragging = false; seek.disabled = false; au.src = t.src; art.innerHTML = cassette(i, 128, true); title.textContent = t.title; note.textContent = t.note; mediaKeys(t); } else if (au.error) au.src = t.src;      // a tape that failed needs loading again
      sel = i; draw(); au.play().catch((e) => { if (!alive || e.name === 'AbortError') return; if (e.name === 'NotAllowedError') status.set(0, 'Press Play to start the tape'); else failed(); });
    }
    function pause() { au.pause(); status.set(0, 'Paused'); }
    function toggle() { if (cur < 0) play(sel); else if (au.paused || au.error) play(cur); else pause(); }
    // the play, pause and skip keys of a keyboard or headset
    function mediaKeys(t) {
      const m = navigator.mediaSession; if (!m) return; m.metadata = t ? new MediaMetadata({ title: t.title, artist: t.artists, album: 'Soldering Tapes' }) : null;
      for (const [k, fn] of [['play', () => play(cur)], ['pause', pause], ['previoustrack', () => step(-1)], ['nexttrack', () => step(1)]]) { try { m.setActionHandler(k, t ? fn : null); } catch (_) { /* not in this browser */ } }
    }
    // the headphones in the room ask for this
    function shufflePlay() { if (!list.length) { wantShuffle = true; return; } wantShuffle = false; if (cur >= 0 && !au.paused) return; setShuffle(true); play(cur >= 0 ? cur : Math.floor(Math.random() * list.length)); }
    function step(d) { if (!list.length) return; let n = cur < 0 ? 0 : (cur + d + list.length) % list.length; if (shuffle && d > 0 && list.length > 1) do n = Math.floor(Math.random() * list.length); while (n === cur); play(n); }
    ['play', 'pause', 'timeupdate', 'loadedmetadata'].forEach((n) => au.addEventListener(n, paint)); au.addEventListener('ended', () => step(1));
    au.addEventListener('playing', say); au.addEventListener('waiting', () => { if (cur >= 0 && !au.paused) status.set(0, `Loading ${list[cur].title}...`); }); au.addEventListener('error', () => { if (au.getAttribute('src')) failed(); });
    seek.addEventListener('input', () => { dragging = true; paint(); }); seek.addEventListener('change', () => { dragging = false; if (cur >= 0) au.currentTime = (seek.value / 1000) * length(); }); seek.addEventListener('pointerup', () => { dragging = false; });
    vr.addEventListener('input', () => { vol = vr.value / 100; level(); try { localStorage.setItem('darsh-vol', vol); } catch (_) { /* private window */ } });
    level(); bag.push(Sound.onChange(level)); bag.on(window, 'dx-music-shuffle', shufflePlay);
    bag.on(root, 'keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const at = e.target, jump = at === seek && { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
      if (jump) { e.preventDefault(); au.currentTime = Math.max(0, Math.min(length() - 0.5, au.currentTime + jump)); paint(); return; }      // five seconds, not a thousandth of the tape
      if (at.tagName === 'BUTTON' || (at.tagName === 'INPUT' && e.key !== ' ')) return;
      const to = { ArrowDown: sel + 1, ArrowUp: sel - 1, Home: 0, End: list.length - 1 }[e.key];
      if (e.key === ' ') { e.preventDefault(); if (!e.repeat) toggle(); } else if (e.key === 'Enter') play(sel); else if (to !== undefined && list.length) { e.preventDefault(); sel = Math.max(0, Math.min(list.length - 1, to)); draw(); }
    });
    fetch('/media/music/tracks.json').then((r) => r.json()).then((d) => { if (!alive) return; list = d.tracks || []; build(); status.set(0, ctx.isMobile ? 'Tap a tape to play it' : 'Double-click a tape to play it'); if (wantShuffle) shufflePlay(); }).catch(() => { if (alive) status.set(0, 'The tapes are missing.'); });
    root.__tp = { get cur() { return cur; }, au, play, get list() { return list; } };
    return { onFocus: paint, unmount() { alive = false; if (cur >= 0) mediaKeys(null); au.pause(); au.removeAttribute('src'); au.load(); if (live === au) live = null; bag.dispose(); } };
  },
};

export default {
  id: 'music', title: 'My Music', icon: 'music', size: [560, 560], minSize: [320, 400], single: true, resizable: true,
  mount(root, ctx) {
    let inner = null, gone = false;
    ctx.site.catch(() => null).then(async (site) => {
      const spotify = site && site.settings && site.settings.spotifyPlaylist;
      const app = spotify ? (await import('./music.spotify.js')).default : local;
      if (!gone) inner = app.mount(root, ctx) || {};
    });
    const pass = (k) => (...a) => inner && inner[k] && inner[k](...a);
    return { unmount() { gone = true; pass('unmount')(); }, onResize: pass('onResize'), onFocus: pass('onFocus'), onBlur: pass('onBlur') };
  },
};
