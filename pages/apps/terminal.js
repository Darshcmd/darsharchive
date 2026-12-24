// Terminal: the small command-line projects, runnable. Port scanner, LAN chat, primes, ER diagrams, dodo-bot, traffic.
import { setupRoot, h } from './projects.kit.js';
import { LINKS, CERTIFICATES, TIMELINE, MENTORS } from '../lib/profile-data.js';
import { ask, NOTE, SUGGESTED } from '../lib/ask.js';

// ---- primes, the three methods from the C program. Each returns [count, last few]
export const METHODS = {
  naive(n) { const p = []; for (let i = 2; i <= n; i++) { let ok = true; for (let j = 2; j * j <= i; j++) if (i % j === 0) { ok = false; break; } if (ok) p.push(i); } return p; },
  eratosthenes(n) { const c = new Uint8Array(n + 1), p = []; for (let i = 2; i <= n; i++) { if (c[i]) continue; p.push(i); for (let j = i * i; j <= n; j += i) c[j] = 1; } return p; },
  linear(n) { const c = new Uint8Array(n + 1), p = []; for (let i = 2; i <= n; i++) { if (!c[i]) p.push(i); for (let k = 0; k < p.length && p[k] * i <= n; k++) { c[p[k] * i] = 1; if (i % p[k] === 0) break; } } return p; },
};
/** Traffic: split people over roads until nobody gains by switching (BPR cost, method of successive averages). */
export function balance(n, roads, iters = 400) {
  const cost = (r, x) => r.t * (1 + 0.15 * (x / r.cap) ** 4); let x = roads.map((_, i) => (i ? 0 : n));
  for (let k = 1; k <= iters; k++) { const c = roads.map((r, i) => cost(r, x[i])), best = c.indexOf(Math.min(...c)); x = x.map((v, i) => v + ((i === best ? n : 0) - v) / (k + 1)); }
  return roads.map((r, i) => ({ ...r, people: Math.round(x[i]), mins: cost(r, x[i]) }));
}
const single = (w) => (/ies$/.test(w) ? w.slice(0, -3) + 'y' : /(ss|us)$/.test(w) ? w : /(ches|shes|xes|sses)$/.test(w) ? w.slice(0, -2) : w.replace(/s$/, ''));
/** One sentence, "subject verb object", to two tables and a link. The real project uses a language model; this is a toy. */
export function sentenceToEr(text) {
  const w = String(text).toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((x) => x && !['a', 'an', 'the', 'many', 'some', 'one', 'each', 'every', 'can', 'may', 'must', 'will', 'to', 'of', 'in', 'for'].includes(x));
  if (w.length < 3) return null; const [a, verb, b] = [single(w[0]), w[1] === 'has' ? 'has' : single(w[1]), single(w[w.length - 1])]; if (a === b) return null;
  const pad = (s) => ` ${s.toUpperCase()} `, A = pad(a), B = pad(b), V = `< ${verb} >`;
  const diagram = [`+${'-'.repeat(A.length)}+${' '.repeat(V.length + 6)}+${'-'.repeat(B.length)}+`, `|${A}|---${V}---|${B}|`, `+${'-'.repeat(A.length)}+${' '.repeat(V.length + 6)}+${'-'.repeat(B.length)}+`];
  const sql = [`CREATE TABLE ${a} (${a}_id INT PRIMARY KEY, name VARCHAR(80));`, `CREATE TABLE ${b} (${b}_id INT PRIMARY KEY, name VARCHAR(80));`, `CREATE TABLE ${a}_${b} (`, `  ${a}_id INT REFERENCES ${a}, ${b}_id INT REFERENCES ${b},`, `  PRIMARY KEY (${a}_id, ${b}_id)`, ');'];
  return { diagram, sql };
}
const PORTS = { 22: 'ssh        "sudo: nice try"', 80: 'http       this desktop', 1824: 'braille    six servos listening', 1313: 'sunroom    asleep until a photo arrives', 2028: 'degree     opens in July', 4000: 'oasis      water level: fine', 8000: 'lan-chat   type: chat', 9600: 'arm        waiting for 0xAA' };
// ink colours for `theme`; the values live in terminal.css
export const THEMES = ['pink', 'amber', 'green', 'mono'];
const APPS = ['about', 'archive', 'arm', 'bench', 'blocks', 'braille', 'browser', 'contact', 'games', 'guestbook', 'inbox', 'media', 'mines', 'music', 'notepad', 'paint', 'pinball', 'projects', 'recycle', 'resume', 'reversi', 'runner', 'flutter', 'snake', 'solitaire', 'terminal', 'typer'];
const CAT = [' /\\_/\\ ', '( o.o )', ' > ^ < '];

export default {
  id: 'terminal', title: 'Terminal', icon: 'terminal', size: [680, 440], minSize: [320, 260], single: true, resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root); let alive = true, busy = false, stopIt = false, chat = false, hist = [], hi = 0, draft = '', stick = true, stopFetch = null, projects = [], last = null;
    const log = h('div', { class: 'tm-log', role: 'log', 'aria-live': 'polite' }), prompt = h('span', { class: 'tm-ps', text: 'C:\\Darsh>' });
    const input = h('input', { class: 'tm-in', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Command', maxlength: '200' });
    const form = h('form', { class: 'tm-line' }, prompt, input), scr = h('div', { class: 'tm-scr' }, log, form); root.append(scr);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    // follow the output, unless the visitor scrolled up to read
    const pin = () => { if (stick) scr.scrollTop = scr.scrollHeight; };
    const linked = (l) => String(l).split(/(https:\/\/\S+|[\w.]+@[\w.]+\.\w+)/).map((x, i) => (i % 2 ? h('a', x.startsWith('https') ? { href: x, target: '_blank', rel: 'noopener', text: x } : { href: 'mailto:' + x, text: x }) : x));
    /** hang: where wrapped lines start, in characters, so that a second column stays a column */
    function out(t = '', cls, hang = 0) { for (const l of [].concat(t)) log.append(h('div', { class: cls || '', style: hang ? { paddingLeft: hang + 'ch', textIndent: -hang + 'ch' } : null }, cls === 'you' ? l : l ? linked(l) : '\u00a0')); while (log.childElementCount > 500) log.firstChild.remove(); pin(); }
    let said = false;
    const file = { 'readme.txt': ['Every command here is a project I made.', 'Type "help", or "projects" for the full list.'], 'todo.txt': ['[x] fix the arm', '[x] fix what fixing the arm broke', '[ ] sleep'], 'marks.txt': ['Access is denied.', '(8.38, since you asked.)'] };
    const HELP = [['ask <question>', 'about my work, e.g. ask is there a patent'], ['experience', 'internships, clubs and study'], ['certs', 'certificates'], ['links', 'everywhere else to find me'], ['scan [from-to]', 'knock on the ports of this pretend machine'], ['chat', 'LAN chat, with whoever is awake'], ['primes [n]', 'race three ways of finding primes'], ['er <sentence>', 'plain English to tables, e.g. er students take courses'], ['traffic [people]', 'spread people over three roads'], ['dodo [user]', 'look someone up on GitHub'], ['hackerrank', 'three old homework answers'], ['ping', 'say hello to the cats'], ['projects', 'list everything'], ['open <name>', 'open a project or an app'], ['theme <colour>', 'pink, amber, green, mono or default'], ['ls, cat, cls, exit', 'the usual']];
    const setTheme = (t) => { if (THEMES.includes(t)) root.dataset.theme = t; else delete root.dataset.theme; };
    try { setTheme(localStorage.getItem('dx.terminal.theme')); } catch (_) { /* private window */ }
    const count = (a, d) => { const t = a.replace(/[,\s]/g, ''), n = Math.trunc(Number(t || NaN)), m = Number.isNaN(n) ? parseInt(t, 10) : n; return Number.isNaN(m) ? d : m; };
    const cmd = {
      ask(a) {
        if (!a) { out('Ask what? For example:'); out(SUGGESTED.map((q) => '  ask ' + q)); out(NOTE, 'dim'); return; }
        const r = ask(a, { projects, prev: last }); if (r.hit) last = r.id; out(r.text.split('\n'), r.hit ? 'ok' : 'err');
        for (const o of r.open) out('  ' + (o.url ? o.url.replace(/^mailto:/, '') : o.project ? 'open ' + o.project : o.app === 'archive' ? `open archive ${o.args.cmd}` : 'open ' + o.app), 'dim', 4);
        if (!said) { said = true; out(`(${NOTE})`, 'dim'); }
      },
      links() { out(LINKS.map((l) => l.label.padEnd(15) + l.url.replace(/^mailto:/, '')), '', 15); },
      certs() { for (const c of CERTIFICATES) { out(c.title, 'ok'); out('  ' + [c.by, c.date].filter(Boolean).join(', ')); } out('open archive certifications to see them.', 'dim'); },
      experience() { for (const t of TIMELINE) { out(`${t.title}, ${t.org}`, 'ok'); out('  ' + t.dates); } out(['', 'Mentors and referees: ' + MENTORS.map((m) => m.name).join(', ')]); out('open archive experience for the details.', 'dim'); },
      theme(a) {
        const t = a.trim().toLowerCase(); if (!t) { out(`Now: ${root.dataset.theme || 'default'}. Try: theme ${THEMES.join(' | ')} | default`); return; }
        if (t !== 'default' && !THEMES.includes(t)) { out(`No such colour. Try: ${THEMES.join(', ')} or default`, 'err'); return; }
        setTheme(t); try { localStorage.setItem('dx.terminal.theme', t); } catch (_) { /* private window */ } out(`Colour: ${t}`, 'ok');
      },
      help() { out(HELP.map(([a, b]) => a.padEnd(20) + b), '', 20); },
      ls() { out(Object.keys(file)); }, dir() { cmd.ls(); },
      cat(a) { if (!a) out(CAT); else if (file[a.toLowerCase()]) out(file[a.toLowerCase()]); else out(`${a}: file not found`, 'err'); }, type(a) { cmd.cat(a); },
      cls() { log.textContent = ''; }, clear() { cmd.cls(); }, exit() { ctx.close(); },
      whoami() { out('a visitor with good taste'); }, sudo() { out('Darsh is not in the sudoers file either.', 'err'); }, echo(a) { out(a); }, date() { out(new Date().toString()); },
      git(a) { out(/push/.test(a) ? ['Everything up-to-date', '(suspicious)'] : /blame/.test(a) ? 'It was me. It was always me.' : 'usage: git push, git blame'); },
      projects() { out(projects.filter((p) => !p.unlisted).map((p) => p.id.padEnd(22) + p.title), '', 22); out('open <name> to see one.', 'dim'); },
      open(a) { const k = a.trim().toLowerCase().replace(/^my /, ''), sub = /^archive\s+(\S+)$/.exec(k); if (!k) { out('Open what? Try: open peeka, or projects for the list.', 'err'); return; } if (sub) { out('Opening archive'); ctx.openApp('archive', { cmd: sub[1] }); return; } const p = projects.find((x) => x.id === k) || (APPS.includes(k) ? null : projects.find((x) => k && (x.id.includes(k) || x.title.toLowerCase().includes(k)))); if (p) { out('Opening ' + p.title); ctx.openApp('browser', { projectId: p.id }); } else if (APPS.includes(k)) { out('Opening ' + k); ctx.openApp(k); } else out('Nothing called that. Try: projects', 'err'); },
      async scan(a) {
        const m = a.match(/(\d+)(?:\s*-\s*(\d+))?/); const [lo, up] = m ? [m[1], m[2] || m[1]].map((x) => Math.max(1, Math.min(65535, Number(x)))).sort((x, y) => x - y) : [1, 10000];
        out(['Scanning darsh.xp, a machine that only exists in this window.', lo === up ? `Port ${lo}` : `Ports ${lo} to ${up}`, '']); const line = h('div', { class: 'dim' }); let n = 0;
        for (const p of Object.keys(PORTS).map(Number).filter((x) => x >= lo && x <= up)) { log.append(line); for (let i = 0; i < 6 && !stopIt; i++) { line.textContent = `trying ${Math.floor(lo + Math.random() * (p - lo + 1))} ...`; pin(); await wait(45); } line.remove(); if (stopIt) return; out(String(p).padStart(5) + '  open   ' + PORTS[p], 'ok', 14); n++; }
        out(`${n} open. The real one uses connect_ex with a half-second timeout. Only scan machines you own.`, 'dim');
      },
      async primes(a) {
        const n = Math.max(10, Math.min(2e6, count(a, 300000))); let ref;
        out(`Primes up to ${n.toLocaleString()}`); const res = [];
        for (const [k, f] of Object.entries(METHODS)) { await wait(30); if (stopIt) return; const t = performance.now(), p = f(n); res.push([k, performance.now() - t, p.length]); ref = p; }
        const mx = Math.max(...res.map((r) => r[1]), 0.1); res.forEach(([k, t]) => out(`${k.padEnd(13)}${t.toFixed(1).padStart(8)} ms  ${'#'.repeat(Math.max(1, Math.round((t / mx) * 26)))}`, 'ok'));
        out(`${ref.length.toLocaleString()} primes, the last one is ${ref[ref.length - 1].toLocaleString()}.`);
      },
      er(a) { const r = sentenceToEr(a); if (!r) { out('Give me a sentence with who, what and whom. Try: er doctors treat patients', 'err'); return; } out(r.diagram.join('\n'), 'ok art'); out(''); out(r.sql, '', 4); out('A toy. The real one asks you questions first: open nl-to-er', 'dim'); },
      traffic(a) {
        const n = Math.max(100, Math.min(5000, count(a, 2000))), roads = [{ name: 'Fast road', t: 14, cap: 900 }, { name: 'Coast road', t: 18, cap: 800 }, { name: 'Back lanes', t: 21, cap: 500 }];
        const all = roads[0].t * (1 + 0.15 * (n / roads[0].cap) ** 4), b = balance(n, roads), avg = b.reduce((s, r) => s + r.people * r.mins, 0) / n;
        out(`${n.toLocaleString()} people, everyone on the fast road: ${all.toFixed(1)} min each.`); b.forEach((r) => out(`${r.name.padEnd(12)}${String(r.people).padStart(6)}  ${r.mins.toFixed(1).padStart(5)} min  ${'#'.repeat(Math.round((r.people / n) * 26))}`, 'ok')); out(`Spread out: ${avg.toFixed(1)} min each.`); out('Made-up roads, real method: open better-google-maps', 'dim');
      },
      async dodo(a) {
        const u = (a || 'Darshcmd').trim(); if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(u)) { out('That is not a GitHub name.', 'err'); return; } out(`/github_user ${u}`, 'dim');
        const ac = stopFetch = new AbortController(), late = setTimeout(() => ac.abort(), 12000);
        try { const r = await fetch('https://api.github.com/users/' + u, { signal: ac.signal }); if (r.status === 404) { out('No such user.', 'err'); return; } if (!r.ok) { out('GitHub is busy. Try again in a while.', 'err'); return; } const d = await r.json(); out([d.name || d.login, d.bio || '', `${d.public_repos} public repos, ${d.followers} followers, since ${String(d.created_at).slice(0, 4)}`].filter(Boolean), 'ok'); } catch (_) { if (!stopIt) out('Could not reach GitHub.', 'err'); } finally { clearTimeout(late); stopFetch = null; }
      },
      async ping() { out('PING pingbot (one door, many models)'); for (let i = 1; i <= 3 && !stopIt; i++) { await wait(350); if (stopIt) return; out(CAT.map((l, k) => l + (k === 1 ? `   ${['coder', 'chat', 'the big one'][i - 1]}: ${['limit hit, hopping', 'limit hit, hopping', 'here. what do you need?'][i - 1]}` : '')), i === 3 ? 'ok' : ''); } },
      async chat() { chat = true; prompt.textContent = 'you>'; out(['[server] listening on 0.0.0.0:8000', '[server] you joined. Type bye to leave.'], 'dim'); await wait(500); out('arm> hello. I waved but the camera is off.', 'ok'); },
      hackerrank(a) {
        const [what, ...r] = a.trim().split(/\s+/), nums = r.join(' ').split(/[\s,]+/).filter(Boolean).map(Number);
        if (what === 'digits' && /^\d{1,15}$/.test(r[0] || '')) { out(String([...r[0]].reduce((s, d) => s + Number(d), 0)), 'ok'); return; }
        if (what === 'runnerup' && nums.length > 1 && nums.every(Number.isFinite)) { const l = [...new Set(nums)].sort((x, y) => y - x); out(l.length > 1 ? String(l[1]) : 'Everyone tied. No runner-up.', 'ok'); return; }
        if (what === 'nested' && r.length) { const p = r.join(' ').split(',').map((t) => t.trim().split(/[\s:]+/)).filter((t) => t[0] && Number.isFinite(Number(t[1]))); const v = [...new Set(p.map((t) => Number(t[1])))].sort((x, y) => x - y); out(v.length > 1 ? p.filter((t) => Number(t[1]) === v[1]).map((t) => t[0]).sort().join('\n') : 'Need two different scores.', 'ok'); return; }
        out('Three old solutions, still correct:'); for (const [c, d] of [['digits 10564', 'adds the digits (C)'], ['runnerup 2 3 6 6 5', 'second highest score (Python)'], ['nested asha 37, ravi 35, tia 37', 'second lowest, by name (Python)']]) { out('  hackerrank ' + c, '', 4); out('    ' + d, 'dim', 4); }
      },
      hire() { ctx.openApp('contact'); out('Good idea.'); }, tetris() { ctx.openApp('blocks'); }, coffee() { out('Only chai on this machine.'); }, himmat() { out('Drink some water. Sleep is part of the plan.'); }, peeka() { out('(look up)'); }, ice() { out('moving. very slowly.'); },
    };
    const REPLIES = [[/\b(hi|hello|hey|namaste|bonjour)\b/i, ['braille-box', '⠓⠑⠇⠇⠕']], [/\b(hire|job|intern|work)\b/i, ['dodo', 'they read their email. type bye, then: hire']], [/\?$/, ['eyes', 'I saw the answer a second ago. It went behind a cup.']], [/\b(food|lunch|hungry|mess)\b/i, ['mess-bot', 'it is rajma. it is always rajma.']], [/\b(cat|cats|meow)\b/i, ['ping', 'meow']], [/\b(train|track|rail)\b/i, ['rover', 'track clear. one goat.']]];
    const SPARE = [['rover', 'ok. still looking for cracks.'], ['glove', 'thumbs up (calibrating)'], ['bucket', 'water level: fine. thank you for asking.'], ['arm', '0xAA'], ['turtlebot', 'mapping. mind the backpack.']]; let sp = 0;
    async function talk(t) { if (/^(bye|exit|quit)$/i.test(t)) { chat = false; prompt.textContent = 'C:\\Darsh>'; out('[server] you left. The room is scripted, but it liked you.', 'dim'); return; } await wait(450); const r = REPLIES.find(([re]) => re.test(t)); const [who, what] = r ? r[1] : SPARE[sp++ % SPARE.length]; out(`${who}> ${what}`, 'ok'); }
    async function run(raw) {
      const t = raw.trim(); stick = true; out(`${prompt.textContent} ${raw}`, 'you'); if (!t) return; if (hist[hist.length - 1] !== t) hist.push(t); hi = hist.length; draft = ''; busy = true; stopIt = false; form.classList.add('busy');
      try { if (chat) await talk(t); else { const [c, ...r] = t.split(/\s+/), k = c.toLowerCase(); if (Object.hasOwn(cmd, k)) await cmd[k](r.join(' ')); else out(`'${c}' is not a command. Type help${r.length ? ', or put ask in front of a question' : ''}.`, 'err'); } } catch (e) { out('Something broke: ' + e.message, 'err'); }
      busy = false; if (!alive) return; form.classList.remove('busy'); pin(); if (root.contains(document.activeElement) || (!ctx.isMobile && document.activeElement === document.body)) input.focus({ preventScroll: true });
    }
    form.addEventListener('submit', (e) => { e.preventDefault(); if (busy) return; const v = input.value; input.value = ''; run(v); });
    /** Tab: fill in what is certain; when several fit, list them. Returns false when nothing fits, so that Tab moves on. */
    function complete(v) {
      const at = v.search(/\s/), c = at < 0 ? '' : v.slice(0, at).toLowerCase(), part = (at < 0 ? v : v.slice(at).trimStart()).toLowerCase(), names = HELP.flatMap(([a]) => (a.includes(',') ? a.split(', ') : [a.split(' ')[0]])).concat('help');
      const pool = at < 0 ? (names.some((k) => k.startsWith(part)) ? names : Object.keys(cmd)) : { open: [...new Set([...projects.filter((p) => !p.unlisted || part).map((p) => p.id), ...APPS])], theme: [...THEMES, 'default'], cat: Object.keys(file), type: Object.keys(file), hackerrank: ['digits', 'runnerup', 'nested'] }[c] || [];
      const fit = pool.filter((k) => k.startsWith(part)); if (!fit.length || (fit.length === 1 && at >= 0 && fit[0] === part)) return false;
      let same = fit[0]; while (!fit.every((k) => k.startsWith(same))) same = same.slice(0, -1);
      if (same === part && fit.length > 1) { stick = true; out(`${prompt.textContent} ${v}`, 'you'); out(fit.join('  '), 'dim'); }
      input.value = (c && c + ' ') + same + (fit.length === 1 && at < 0 ? ' ' : ''); return true;
    }
    bag.on(root, 'keydown', (e) => {
      if (e.key.toLowerCase() === 'c' && e.ctrlKey && !e.shiftKey) {
        if (String(getSelection()) || input.selectionStart !== input.selectionEnd) return;      // Ctrl+C on a selection is a copy
        e.preventDefault(); if (busy) { stopIt = true; stopFetch?.abort(); out('^C'); return; }
        out(`${prompt.textContent} ${input.value}^C`, 'you'); input.value = ''; hi = hist.length; if (chat) talk('bye'); return;
      }
      if (e.target !== input) return;
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && hist.length) { e.preventDefault(); if (hi === hist.length) draft = input.value; hi = Math.max(0, Math.min(hist.length, hi + (e.key === 'ArrowUp' ? -1 : 1))); input.value = hi === hist.length ? draft : hist[hi]; }
      else if (e.key === 'Tab' && !e.shiftKey && !chat && !busy && input.value && complete(input.value)) e.preventDefault();
    });
    bag.on(scr, 'scroll', () => { stick = scr.scrollHeight - scr.scrollTop - scr.clientHeight < 24; }, { passive: true });
    bag.on(scr, 'click', () => { if (!String(getSelection())) input.focus({ preventScroll: true }); });
    out(['Darsh XP [Version 24.7]', 'Small programs, in one window. Type help.', '']);
    const first = ctx.args && ctx.args.cmd; const allowed = (c) => ['chat', 'scan', 'primes', 'help', 'ping', 'traffic', 'hackerrank', 'links', 'certs', 'experience', 'ask'].includes(c);
    ctx.site.then((s) => { projects = ((s && s.projects) || []).filter((p) => p.visible !== false); }).catch(() => {});
    setTimeout(() => { if (!alive) return; if (allowed(first)) run(first); else if (!ctx.isMobile) input.focus({ preventScroll: true }); }, 60);
    root.__tm = { run, text: () => log.innerText };
    return { onFocus() { if (!ctx.isMobile && !busy) input.focus({ preventScroll: true }); }, onResize: pin, onArgs(a) { if (a && allowed(a.cmd) && !busy && !chat) run(a.cmd); }, unmount() { alive = false; stopIt = true; stopFetch?.abort(); bag.dispose(); } };
  },
};
