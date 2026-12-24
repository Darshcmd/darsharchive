// Workbench: a small playable version of the real projects, software first. The arm, the Braille box, the blocks and the terminal have windows of their own.
// Each mini is make(ui) -> { step(dt), draw(g), status(), still(), down/move/up(p), key(k, down) } on an 800 x 460 canvas, or { dom, status() } for one made of ordinary elements.
// Everything here is a simulation written for this window, and says so. Nothing talks to real hardware, accounts or people. The links go to the real thing.
// The minis load in three groups, and a mini that has nothing left to move stops drawing until somebody touches it.
import { setupRoot, menubar, statusbar, msgbox, h } from './projects.kit.js';
import { W, H, view } from './bench.kit.js';

const gh = (r) => ['Code on GitHub', 'https://github.com/Darshcmd/' + r];
export const GROUPS = { Software: () => import('./bench.software.js'), Research: () => import('./bench.research.js'), Hardware: () => import('./bench.hardware.js') };
export const BENCHES = [
  { id: 'peeka', group: 'Software', name: 'Peeka', project: 'peeka', hint: 'Hold Talk and the script scrolls with your voice. Click a mode and the butterfly flies to it.',
    real: 'A teleprompter in the notch of a MacBook, native Swift. In the app, this butterfly gives you the first tour.', links: [['usepeeka.pages.dev', 'https://usepeeka.pages.dev'], ['Website on GitHub', 'https://github.com/Darshcmd/peeka-site'], ['The story on DEV', 'https://dev.to/darshsoni/day-2-of-sharing-projects-ive-made-i-put-an-interview-guide-teleprompter-in-my-macbooks-notch-5009']] },
  { id: 'ping', group: 'Software', name: 'AI orchestra', project: 'pingbot', hint: 'Every request goes through one door. Click a model to use up its limit and watch the work hop to the next.', keys: 'Keys: 1 to 9 use up that model.',
    real: 'PingBot: about 20 AI providers behind one address, with a factory that splits big jobs between models. It costs Rs 0 to run.', links: [['pingbot.pages.dev', 'https://pingbot.pages.dev'], gh('PingBot'), ['The story on DEV', 'https://dev.to/darshsoni/i-put-every-ai-account-i-own-behind-one-door-it-costs-me-nothing-172k']] },
  { id: 'cv', group: 'Software', name: 'Fix the resume', project: 'ihateresume', hint: 'Six things on this page go wrong when a machine reads it. Click them.',
    real: 'IHateResume: 119 free resume tools that run in your own tab. Nothing is uploaded.', links: [['Open ihateresume.net', 'https://ihateresume.net']] },
  { id: 'er', group: 'Software', name: 'English to SQL', project: 'nl-to-er', hint: 'Describe a database in plain English. It draws the diagram, asks what you left out, and writes the SQL.',
    real: 'It reads whole briefs, asks better questions and refines the diagram. This small one only knows a few sentence shapes and draws four tables at most.', links: [['Live demo', 'https://nl-to-er-diagram-and-sql-generator.vercel.app'], gh('NL-to-ER-Diagram-and-SQL-Generator')] },
  { id: 'claims', group: 'Software', name: 'Check the claim', project: 'research-your-body', hint: 'Does the sentence from the paper really back the claim? Keep it or bin it.',
    real: 'Research Your Body turns a paper into a post, and every claim keeps its quote, section and page.', links: [['Live site', 'https://research-your-body.netlify.app'], gh('Research-Your-Body')] },
  { id: 'ice', group: 'Research', name: 'Glacier lab', project: 'glacier', hint: 'Four months of research in three steps: track the ice, read 35 real maps, then out-guess it.', keys: 'Keys: the arrows move the box and pick a map. In step 3, up and down aim and Enter guesses.',
    real: 'AI research internship, CCPS, VIT Chennai, May to August 2026. Paper submitted to Results in Engineering. The data and all eight notebooks are on Kaggle.', links: [['Dataset and notebooks on Kaggle', 'https://www.kaggle.com/datasets/darshsoni/daugaard-jensen-glacier-velocity']] },
  { id: 'roads', group: 'Research', name: 'Better routes', project: 'better-google-maps', hint: 'Click a road to send 200 more people down it. Get the average trip as short as you can.', keys: 'Keys: 1 for the fast road, 2 for the coast road, 3 for the back lanes.',
    real: 'BetterGoogleMaps does this on the real roads of Chennai: 21.7 minutes down to 17.1 from Guindy to Chennai Central, with simulated demand.', links: [['Live demo', 'https://darshcmd.github.io/BetterGoogleMaps/'], gh('BetterGoogleMaps')] },
  { id: 'eyes', group: 'Hardware', name: 'Robot eyes', project: 'prosthetic-eyes', hint: 'Watch the ball, shuffle, then click the cup you think it is under. It gets faster.', keys: 'Keys: 1, 2 or 3 picks a cup.',
    real: 'Two camera eyes that remember what they can no longer see. CAD and software are done and tested; the eyes are not built yet.', links: [gh('prosthetic-eyes')] },
  { id: 'rover', group: 'Hardware', name: 'Crack rover', project: 'railway-rover', hint: 'Drive with the arrow keys or the buttons. Press Space over a crack. Stop for people.',
    real: 'A rover that finds cracks and people on the track with YOLOv8 and three kinds of sensor. Patent filed.', links: [['Watch it on YouTube', 'https://youtu.be/V3Xvfi5Uw5U'], gh('Railway')] },
  { id: 'crew', group: 'Hardware', name: 'Lab crew', project: 'cobots', hint: 'Drive the TurtleBot with the arrow keys, or click where it should go. When it finds a pad, the PiperX loads the LIMO and the LIMO delivers.',
    real: 'I am working with an AgileX PiperX arm, a LIMO rover and a TurtleBot. It is in progress: this game shows the idea, not my code.', links: [] },
  { id: 'glove', group: 'Hardware', name: 'Sensor glove', project: 'glovecare', hint: 'Drag a finger to bend it. Or press Copy me and match the shapes in time.',
    real: 'GloveCare, a work glove full of sensors, built with Pritisha.', links: [['Watch it on YouTube', 'https://youtu.be/yCNV12_UVUA'], ['Code on GitHub', 'https://github.com/pritishacmd/glove']] },
  { id: 'tank', group: 'Hardware', name: 'Water tank', project: 'oasis', hint: 'Run the pump. Click the bucket to poke a hole, click the hole to plug it.', keys: 'Keys: H pokes a hole.',
    real: 'Oasis: an ESP32 watches a hostel tank and a React dashboard raises the alarm when it leaks.', links: [gh('oasis')] },
  { id: 'solar', group: 'Hardware', name: 'Solar charger', project: 'indrasolar', hint: 'Keep the panel facing the sun until dusk. See if you can beat a fixed one.',
    real: 'IndraSolar, solar charging for electric vehicles. Third place at IdeaXChange.', links: [] },
  { id: 'sos', group: 'Hardware', name: 'Safety pin', project: 'saheli', hint: 'Pick a way home. Hold the pin for three seconds for help. It is a demo: nobody is called.',
    real: 'Saheli: a camera the size of a pin, and an app with an SOS button. A hackathon prototype.', links: [gh('SaheliApp')] },
];
// builds with a window of their own
export const MORE = [['Robotic arm', 'arm'], ['Braille box', 'braille'], ['Falling blocks', 'blocks'], ['Terminal tools', 'terminal']];

export default {
  id: 'bench', title: 'Workbench', icon: 'bench', size: [980, 640], minSize: [330, 420], single: true, resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root); let cur = null, sim = null, raf = 0, last = 0, alive = true, win = null, asked = '', shown = '';
    const byId = (id) => BENCHES.find((b) => b.id === id), kits = {};
    const about = () => ctx.openApp('browser', { projectId: cur.project });
    const menus = menubar([
      { label: '&Bench', items: [...Object.keys(GROUPS).flatMap((k, i) => [...(i ? [{ sep: true }] : []), ...BENCHES.filter((b) => b.group === k).map((b) => ({ label: b.name, checked: () => cur === b, action: () => go(b.id) }))]), { sep: true }, { label: 'E&xit', action: () => ctx.close() }] },
      { label: '&Help', items: [{ label: '&How to use this', action: () => msgbox(root, { title: cur.name, icon: 'info32', text: cur.hint + (cur.keys ? ' ' + cur.keys : '') + '\n\nThis is a simulation. The links below it go to the real one.' }) }, { label: '&About this project', action: about }] },
    ]);
    const tab = (b) => { const e = h('button', { type: 'button', class: 'wb-item', role: 'tab', 'data-b': b.id, text: b.name }); e.addEventListener('click', async () => { await go(b.id); if (sim && sim.key) cv.focus({ preventScroll: true }); /* so the arrow keys drive at once */ }); return e; };
    const list = h('div', { class: 'wb-list' }, h('div', { class: 'wb-tabs', role: 'tablist', 'aria-label': 'Minis' }, Object.keys(GROUPS).flatMap((k) => [h('span', { class: 'wb-group', role: 'presentation', text: k }), ...BENCHES.filter((b) => b.group === k).map(tab)])),
      h('span', { class: 'wb-group', text: 'In their own window' }), MORE.map(([t, id]) => { const e = h('button', { type: 'button', class: 'wb-item', text: t }); e.addEventListener('click', () => ctx.openApp(id)); return e; }));
    const cv = h('canvas', { class: 'wb-cv', tabindex: '0', role: 'img' }), hint = h('p', { class: 'wb-hint' }), said = h('p', { class: 'wb-said', 'aria-live': 'polite' }), ctl = h('div', { class: 'wb-ctl' }), real = h('div', { class: 'wb-real' });
    const status = statusbar([{ text: '', flex: true }, { text: 'Simulation', width: 80 }]), stage = h('div', { class: 'wb-stage' }, cv);
    root.append(menus, h('div', { class: 'wb-main' }, list, h('div', { class: 'wb-right' }, hint, stage, said, ctl, real)), status); const g = cv.getContext('2d', { alpha: false });
    const btn = (t, main) => h('button', { class: 'xp-btn' + (main ? ' default' : ''), type: 'button', text: t });
    const ui = {
      wake, say(t) { if (t !== shown) { shown = t; said.textContent = t; } },
      btn(t, fn, main) { const b = btn(t, main); b.addEventListener('click', () => { fn(); wake(); }); ctl.append(b); return b; },
      hold(t, fn, main) { const b = btn(t, main), set = (v) => { fn(v); wake(); }, off = () => set(false); b.addEventListener('pointerdown', (e) => { try { b.setPointerCapture(e.pointerId); } catch (_) { /* already gone */ } set(true); }); ['pointerup', 'pointercancel', 'blur'].forEach((n) => b.addEventListener(n, off)); b.addEventListener('contextmenu', (e) => e.preventDefault()); b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) set(true); } }); b.addEventListener('keyup', off); ctl.append(b); return b; },
      check(t, v, fn) { const i = h('input', { type: 'checkbox' }); i.checked = v; i.addEventListener('change', () => { fn(i.checked); wake(); }); ctl.append(h('label', { class: 'wb-check' }, i, t)); return { set(x) { i.checked = x; } }; },
      range(t, a, b, v, fn, step) { const i = h('input', { type: 'range', min: a, max: b, step, value: v, 'aria-label': t }); i.addEventListener('input', () => { fn(Number(i.value)); wake(); }); ctl.append(h('label', { class: 'wb-range' }, t, i)); return i; },
      pick(label, options, v, fn) { const all = options.map(([k, t]) => { const b = btn(t); b.addEventListener('click', () => { set(k); fn(k); wake(); if (!b.isConnected) { const n = ctl.querySelector('[aria-pressed="true"]'); if (n) n.focus({ preventScroll: true }); } /* these buttons were made again: keep the keyboard here */ }); return [k, b]; }), set = (k) => all.forEach(([q, b]) => b.setAttribute('aria-pressed', q === k)); ctl.append(h('div', { class: 'wb-pick', role: 'group', 'aria-label': label }, all.map((x) => x[1]))); set(v); return { set }; },
      clear() { ctl.replaceChildren(); },
    };
    function fit() {
      const w = stage.clientWidth, hh = stage.clientHeight; if (!w || !hh || (sim && sim.dom)) return; const k = Math.min(w / W, hh / H), d = Math.min(2, devicePixelRatio || 1); view.small = k < 0.7 ? 20 : 0;
      cv.style.width = Math.floor(W * k) + 'px'; cv.style.height = Math.floor(H * k) + 'px'; const pw = Math.round(W * k * d); if (cv.width !== pw) { cv.width = pw; cv.height = Math.round(H * k * d); } view.px = pw / W;
    }
    function paint() { if (!sim) return; if (sim.draw) { g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.lineCap = 'butt'; sim.draw(g); } const s = sim.status(); if (s !== paint.s) { paint.s = s; status.set(0, s); } }
    function show(b) {
      cur = b; ctl.replaceChildren(); ui.say(''); sim = kits[b.group][b.id](ui); hint.textContent = b.hint; cv.setAttribute('aria-label', b.name + ', a playable simulation. ' + (b.keys || b.hint)); cv.hidden = !!sim.dom; stage.classList.toggle('is-dom', !!sim.dom); [...stage.children].forEach((e) => e !== cv && e.remove()); if (sim.dom) stage.append(sim.dom);
      const page = h('button', { class: 'xp-btn', type: 'button', text: 'Project page' }); page.addEventListener('click', about);
      real.replaceChildren(h('p', {}, h('b', { text: 'The real one ' }), b.real), h('div', { class: 'wb-links' }, b.links.map(([t, u]) => h('a', { class: 'xp-btn', href: u, target: '_blank', rel: 'noopener', text: t })), page));
      list.querySelectorAll('[data-b]').forEach((e) => { const on = e.dataset.b === b.id; e.classList.toggle('sel', on); e.setAttribute('aria-selected', on); if (on && list.scrollWidth > list.clientWidth) list.scrollLeft = e.offsetLeft - (list.clientWidth - e.offsetWidth) / 2; /* scrollIntoView would drag the whole window sideways */ });
      paint.s = ''; fit(); paint(); wake();
    }
    async function go(id) { const b = byId(id) || BENCHES[0]; asked = b.id; if (!kits[b.group]) { hint.textContent = 'Getting it out of the drawer.'; kits[b.group] = (await GROUPS[b.group]()).default; } if (alive && asked === b.id) show(b); }
    const hidden = () => { win = win || root.closest('.dx-win'); return !stage.clientWidth || (win && win.style.visibility === 'hidden'); };
    function loop(t) { raf = 0; if (!alive || !sim || !sim.step) return; if (hidden()) return; /* minimised: onFocus wakes it again */ sim.step(Math.min(0.05, Math.max(0, (t - last) / 1000))); last = t; paint(); if (!sim.still || !sim.still()) raf = requestAnimationFrame(loop); }
    function wake() { if (raf || !alive || !sim || !sim.step) return; last = performance.now(); raf = requestAnimationFrame(loop); }
    const at = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
    bag.on(cv, 'pointerdown', (e) => { cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* already gone */ } if (sim && sim.down) { sim.down(at(e)); wake(); } }); bag.on(cv, 'pointermove', (e) => { if (sim && sim.move) { sim.move(at(e)); wake(); } }); ['pointerup', 'pointercancel'].forEach((n) => bag.on(cv, n, () => { if (sim && sim.up) { sim.up(); wake(); } }));
    const key = (down) => (e) => { if (down && (e.ctrlKey || e.metaKey || e.altKey)) return; if (e.defaultPrevented /* an open menu used it */ || !sim || !sim.key || /^(SELECT|TEXTAREA|A)$/.test(e.target.tagName)) return; if (e.target.tagName === 'INPUT' ? e.target.type !== 'checkbox' || e.key === ' ' : e.target.tagName === 'BUTTON' && /^( |Enter|Tab)$/.test(e.key)) return; if (e.repeat && !/^Arrow/.test(e.key)) { if (e.key === ' ') e.preventDefault(); return; } if (sim.key(e.key, down)) { e.preventDefault(); wake(); } }; bag.on(root, 'keydown', key(true)); bag.on(root, 'keyup', key(false));
    const letGo = () => { if (sim && sim.key) ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].forEach((k) => sim.key(k, false)); if (sim && sim.up) sim.up(); }; bag.on(window, 'blur', letGo);   // a key let go in another window is never reported here
    const ro = new ResizeObserver(() => { fit(); paint(); wake(); }); ro.observe(stage);
    const ready = go(ctx.args && ctx.args.cmd).then(() => Promise.all(Object.entries(GROUPS).map(async ([k, load]) => { kits[k] = kits[k] || (await load()).default; }))).then(() => { root.__wb.ready = true; }).catch(() => { if (alive && !sim) hint.textContent = 'This did not load. Check the connection and open it again.'; });
    root.__wb = { go: (id) => (kits[(byId(id) || BENCHES[0]).group] ? show(byId(id) || BENCHES[0]) : go(id)), ready: false, loaded: ready, get sim() { return sim; }, get drawing() { return !!raf; }, step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) if (sim.step) sim.step(dt); paint(); }, ids: BENCHES.map((b) => b.id) };
    return { onFocus: wake, onBlur: letGo, onArgs(a) { if (a && byId(a.cmd)) go(a.cmd); }, onResize() { fit(); paint(); }, unmount() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); bag.dispose(); sim = null; cv.width = cv.height = 0; /* its memory goes back at once */ } };
  },
};
