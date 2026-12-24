// Braille Tutor: the lesson from BRAILLEARN without the box. Same dot order, same weighting of what to ask next.
import { setupRoot, menubar, statusbar, msgbox, h } from './projects.kit.js';

const LETTERS = { a: '1', b: '12', c: '14', d: '145', e: '15', f: '124', g: '1245', h: '125', i: '24', j: '245', k: '13', l: '123', m: '134', n: '1345', o: '135', p: '1234', q: '12345', r: '1235', s: '234', t: '2345', u: '136', v: '1236', w: '2456', x: '1346', y: '13456', z: '1356' };
const NUM = '3456', CAP = '6';
const PUNCT = { ',': '2', ';': '23', ':': '25', '.': '256', '!': '235', '?': '236', "'": '3', '\u2019': '3' /* what a phone types */, '-': '36' };
const LS = 'darsh-braille';
const ORDER = [1, 4, 2, 5, 3, 6];                              // reading order on screen: 1 4 / 2 5 / 3 6
const cellChar = (d) => String.fromCodePoint(0x2800 + [...d].reduce((s, x) => s + (1 << (Number(x) - 1)), 0));

/** Text to cells: [{ dots, label }]. Uncontracted (grade 1): letters, digits, capitals, basic punctuation. */
export function toCells(text) {
  const out = []; let num = false;
  for (const ch of String(text)) {
    const lo = ch.toLowerCase();
    if (/[0-9]/.test(ch)) { if (!num) out.push({ dots: NUM, label: 'number' }); num = true; out.push({ dots: LETTERS['jabcdefghi'[ch]], label: ch }); continue; }
    if (LETTERS[lo]) { if (num && lo <= 'j') out.push({ dots: '56', label: 'letter' }); if (ch !== lo) out.push({ dots: CAP, label: 'capital' }); out.push({ dots: LETTERS[lo], label: ch }); }
    else if (PUNCT[ch]) { out.push({ dots: PUNCT[ch], label: ch }); if (ch === ',' || ch === '.') continue; /* 3.5 and 1,000 stay one number */ }
    else out.push({ dots: '', label: ch === ' ' ? 'space' : ch });
    num = false;
  }
  return out;
}
/** How likely a symbol is to come up next: unseen ones first, then the ones you get wrong. */
export function weight(s) { return !s || !s.n ? 3 : 4 * (1 - s.ok / s.n) ** 1.5 + 0.5; }

export default {
  id: 'braille', title: 'Braille Tutor', icon: 'braille', size: [640, 540], minSize: [330, 430], single: true, resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root);
    let stats = {}; try { stats = JSON.parse(localStorage.getItem(LS)) || {}; } catch (_) { /* first visit */ }
    let tab = 'learn', cur = 'a', on = new Set(), locked = false, streak = 0, timer = 0, voice = false, lastPick = '';
    const save = () => { try { localStorage.setItem(LS, JSON.stringify(stats)); } catch (_) { /* private window */ } };
    const say = (t) => { if (!voice || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = 0.95; speechSynthesis.speak(u); };
    const dotWords = (d) => (d.length === 1 ? 'dot ' : 'dots ') + [...d].join(', ').replace(/, (\d)$/, ' and $1');

    const menus = menubar([
      { label: '&Lesson', items: [
        { label: '&Learn a letter', checked: () => tab === 'learn', action: () => go('learn') },
        { label: '&Practise', checked: () => tab === 'practise', action: () => go('practise') },
        { label: '&Write something', checked: () => tab === 'write', action: () => go('write') },
        { sep: true },
        { label: '&Forget my progress', action: () => { stats = {}; streak = 0; save(); go(tab); } },
        { sep: true }, { label: 'E&xit', action: () => ctx.close() },
      ] },
      { label: '&Sound', items: [{ label: '&Read aloud', checked: () => voice, action: () => { voice = !voice; bVoice.setAttribute('aria-pressed', voice); say('Voice on'); } }] },
      { label: '&Help', items: [
        { label: '&Keys', action: () => msgbox(root, { title: 'Keys', icon: 'info32', text: 'Dots are numbered down the left side, then the right:\n1 2 3 on the left, 4 5 6 on the right.\n\nPress 1 to 6, or F D S and J K L like a Braille typewriter.\nEnter checks your answer. Backspace clears it.' }) },
        { label: '&About the box', action: () => ctx.openApp('browser', { projectId: 'braillearn' }) },
      ] },
    ]);
    const tabs = [['learn', 'Learn'], ['practise', 'Practise'], ['write', 'Write']].map(([id, t]) => { const b = h('button', { class: 'bt-tab', type: 'button', role: 'tab', text: t }); b.addEventListener('click', () => go(id)); return [id, b]; });
    const pins = ORDER.map((n) => { const b = h('button', { class: 'bt-pin', type: 'button', 'aria-label': 'Dot ' + n, 'aria-pressed': 'false' }, h('i'), h('span', { text: n })); b.addEventListener('click', () => tog(n)); return [n, b]; });
    const big = h('div', { class: 'bt-big' }), msg = h('p', { class: 'bt-msg', role: 'status' });
    const box = h('div', { class: 'bt-box' }, h('div', { class: 'bt-lid' }, pins.map(([, b]) => b)), h('div', { class: 'bt-label', text: 'BRAILLEARN' }));
    const keys = h('div', { class: 'bt-keys' }, Object.keys(LETTERS).map((l) => { const b = h('button', { type: 'button', class: 'bt-key', 'data-l': l }, h('b', { text: l }), h('span', { text: cellChar(LETTERS[l]) })); b.addEventListener('click', () => (tab === 'learn' ? teach(l) : null)); return b; }));
    const bCheck = h('button', { class: 'xp-btn default', type: 'button', text: 'Check' }), bShow = h('button', { class: 'xp-btn', type: 'button', text: 'Show me' }), bVoice = h('button', { class: 'xp-btn', type: 'button', text: 'Read aloud', 'aria-pressed': 'false' });
    bCheck.addEventListener('click', check); bShow.addEventListener('click', show); bVoice.addEventListener('click', () => { voice = !voice; bVoice.setAttribute('aria-pressed', voice); say(voice ? big.textContent : ''); });
    const acts = h('div', { class: 'bt-acts' }, bCheck, bShow, bVoice);
    const input = h('input', { class: 'xp-input', maxlength: '40', value: 'Hello, I am 6 dots', 'aria-label': 'Text to write in Braille', spellcheck: 'false' });
    const line = h('div', { class: 'bt-line', role: 'img' });
    input.addEventListener('input', write);
    const lesson = h('div', { class: 'bt-lesson' }, box, h('div', { class: 'bt-side' }, big, msg, acts));
    const writer = h('div', { class: 'bt-writer' }, h('label', { text: 'Type something' }, input), line, h('p', { class: 'bt-note', text: 'Letter by letter, the way beginners learn it. Everyday Braille also shortens common words.' }));
    const status = statusbar([{ text: '', flex: true }, { text: 'Streak 0', width: 90 }]);
    root.append(menus, h('div', { class: 'bt-tabs', role: 'tablist' }, tabs.map(([, b]) => b)), h('div', { class: 'bt-page xp-scroll' }, lesson, keys, writer), status);

    const setPins = (dots) => { on = new Set([...dots].map(Number)); paint(); };
    function paint(mark = {}) { pins.forEach(([n, b]) => { b.classList.toggle('up', on.has(n)); b.setAttribute('aria-pressed', on.has(n)); b.classList.toggle('bad', mark.bad === undefined ? false : mark.bad.includes(n)); b.classList.toggle('miss', mark.miss === undefined ? false : mark.miss.includes(n)); }); }
    function tog(n) { if (locked || tab === 'learn') { if (tab === 'learn') { clearTimeout(timer); on.has(n) ? on.delete(n) : on.add(n); paint(); const d = [...on].sort().join(''), l = Object.keys(LETTERS).find((k) => LETTERS[k] === d); if (l) { cur = l; big.textContent = l.toUpperCase(); msg.textContent = `That is ${l.toUpperCase()}: ${dotWords(d)}.`; markKey(); say(l); } else msg.textContent = on.size ? 'Not a letter yet. Keep going.' : 'Raise some dots.'; } return; } on.has(n) ? on.delete(n) : on.add(n); paint(); ctx.sound('click'); }
    const markKey = () => keys.querySelectorAll('.bt-key').forEach((k) => { k.classList.toggle('sel', tab === 'learn' && k.dataset.l === cur); const s = stats[k.dataset.l]; k.classList.toggle('ok', !!s && s.n > 1 && s.ok / s.n >= 0.8); });
    // pins rise one after another, like the servos do
    function teach(l) {
      cur = l; clearTimeout(timer); locked = false; on = new Set(); paint(); big.textContent = l.toUpperCase(); msg.textContent = `${l.toUpperCase()} is ${dotWords(LETTERS[l])}.`; markKey(); say(`${l}. ${dotWords(LETTERS[l])}`);
      const todo = [...LETTERS[l]].map(Number); (function rise() { if (!todo.length) return; timer = setTimeout(() => { on.add(todo.shift()); paint(); rise(); }, 130); })();
    }
    function next() {
      clearTimeout(timer); locked = false; const ls = Object.keys(LETTERS).filter((l) => l !== lastPick); const w = ls.map((l) => weight(stats[l]));
      let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < ls.length - 1) i++;
      cur = lastPick = ls[i]; on = new Set(); paint(); big.textContent = cur.toUpperCase(); msg.textContent = 'Which dots?'; bCheck.textContent = 'Check'; say(cur); board();
    }
    function check() {
      if (tab !== 'practise') return; if (locked) { next(); return; }
      const need = [...LETTERS[cur]].map(Number), miss = need.filter((n) => !on.has(n)), bad = [...on].filter((n) => !need.includes(n)), s = stats[cur] || (stats[cur] = { n: 0, ok: 0 });
      s.n++; locked = true; bCheck.textContent = 'Next';
      if (!miss.length && !bad.length) { s.ok++; streak++; msg.textContent = `Yes, ${dotWords(LETTERS[cur])}.`; ctx.sound('ding'); say('Correct'); timer = setTimeout(next, 1100); }
      else { streak = 0; const t = [miss.length ? `missed ${dotWords(miss.join(''))}` : '', bad.length ? `${dotWords(bad.join(''))} should be down` : ''].filter(Boolean).join(', '); msg.textContent = `Not quite: ${t}.`; paint({ bad, miss }); say('Not quite. ' + t); }
      save(); board(); markKey();
    }
    function show() { if (tab === 'learn') { teach(cur); return; } if (locked) return; const s = stats[cur] || (stats[cur] = { n: 0, ok: 0 }); s.n++; streak = 0; locked = true; setPins(LETTERS[cur]); msg.textContent = `${cur.toUpperCase()} is ${dotWords(LETTERS[cur])}.`; bCheck.textContent = 'Next'; save(); board(); }
    function board() { const known = Object.values(stats).filter((s) => s.n > 1 && s.ok / s.n >= 0.8).length; status.set(0, `${known} of 26 letters solid`); status.set(1, 'Streak ' + streak); }
    function write() { line.textContent = ''; line.setAttribute('aria-label', 'Braille for ' + input.value); toCells(input.value).forEach((c) => line.append(h('span', { class: 'bt-cell' + (c.dots ? '' : ' gap') }, h('span', { class: 'bt-mini' }, ORDER.map((n) => h('i', { class: c.dots.includes(String(n)) ? 'up' : '' }))), h('small', { text: c.label === 'space' ? '' : c.label })))); }
    function go(t) {
      tab = t; clearTimeout(timer); locked = false; tabs.forEach(([id, b]) => b.setAttribute('aria-selected', id === t));
      lesson.hidden = keys.hidden = t === 'write'; writer.hidden = t !== 'write'; keys.classList.toggle('quiz', t === 'practise'); keys.querySelectorAll('button').forEach((k) => { k.tabIndex = t === 'practise' ? -1 : 0; }); bCheck.hidden = t !== 'practise'; bShow.textContent = t === 'learn' ? 'Again' : 'Show me';
      if (t === 'learn') teach(cur); else if (t === 'practise') next(); else { write(); input.focus({ preventScroll: true }); } markKey(); board();
    }
    bag.on(root, 'keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT' || tab === 'write') return;
      const k = e.key.toLowerCase(), n = '123456'.includes(k) ? Number(k) : { f: 1, d: 2, s: 3, j: 4, k: 5, l: 6 }[k];
      if (n) { e.preventDefault(); tog(n); } else if (k === 'enter' && tab === 'practise' && (e.target.tagName !== 'BUTTON' || e.target.classList.contains('bt-pin'))) { e.preventDefault(); check(); } else if (k === 'backspace') { on = new Set(); if (!locked) paint(); }
    });
    go('learn');
    root.__bt = { get cur() { return cur; }, get streak() { return streak; }, go, LETTERS };
    return { unmount() { clearTimeout(timer); if (window.speechSynthesis) speechSynthesis.cancel(); bag.dispose(); } };
  },
};
