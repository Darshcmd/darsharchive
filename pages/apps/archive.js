// Darsh Archive: the portfolio before this one (darsh.is-a.dev), rebuilt as a program on the desktop.
// Words and translations are Darsh's own, from that site. Where it had no French or Hindi, the text stays English.
import { setupRoot, h, visibleProjects, openProject } from './projects.kit.js';
import { ICONS, pixelPath, blackletter } from './archive.art.js';
import { LINKS, VIDEOS, CERTIFICATES, TIMELINE, MENTORS } from '../lib/profile-data.js';
import { ask, NOTE, SUGGESTED } from '../lib/ask.js';

const PAGES = ['home', 'about', 'experience', 'projects', 'certifications', 'contact'];
const THEMES = ['pink', 'amber', 'green', 'mono'];
const LANGS = { en: 'English', fr: 'Fran\u00e7ais', hi: '\u0939\u093f\u0928\u094d\u0926\u0940' };
const TEXT = {
  en: {
    nav: { home: 'Home', about: 'About', experience: 'Experience', projects: 'Projects', certifications: 'Certifications', contact: 'Contact' },
    title: { home: 'Darsh Archive', about: 'About me', experience: 'Experience', projects: 'Projects & Research', certifications: 'Certifications', contact: 'Contact' },
    links: { about: 'About Me', projects: 'Projects', certifications: 'Certifications', resume: 'Resume', linkedin: 'LinkedIn', github: 'GitHub' },
    stats: { nick: 'Nick', hp: 'HP', mana: 'Mana', rank: 'Rank' },
    greet: ["Hey, I'm Darsh. Ask me anything about my work.", "I study CSE with AI and Robotics at VIT Chennai. Ask me what I've been building.", 'The latest thing I made is IHateResume, 119 free resume tools that run in your browser. Ask me about it.', 'This summer I did AI research at CCPS, forecasting glacier movement from satellite data.', 'Before that I interned at BSERC, IIT Madras, working on drones and space tech.', 'I also built a robot arm that copies your hand movements. Ask me how it works.', "If you're hiring, I'm open to internships and research work. Just ask.", 'Not sure where to start? Try asking about my projects.', "Email is the fastest way to reach me. The icon's up top.", 'My resume is in the cards below if you want the full picture.', 'The site works in English, French and Hindi. You can switch at the top.', 'You can change the colours up top: pink, amber, green or mono, in light or dark.'],
    about: ["Hey, I'm Darsh, a CSE student at VIT Chennai working around AI, ML, robotics, IoT, and web development.", 'I enjoy turning ideas into working projects, whether that means writing code, building hardware prototypes, experimenting at hackathons, or shaping research into something useful.', 'This is my archive: projects, research work, certifications, communities, mentors, and a few things still under construction.'],
  },
  fr: {
    nav: { home: 'Accueil', about: '\u00c0 propos', projects: 'Projets', contact: 'Contact', certifications: 'Certifications' },
    title: { about: '\u00c0 propos de moi', projects: 'Projets', certifications: 'Certifications', contact: 'Contact' },
    links: { about: '\u00c0 propos', projects: 'Projets', certifications: 'Certifications', resume: 'CV', linkedin: 'LinkedIn', github: 'GitHub' },
    stats: { nick: 'Pseudo', hp: 'HP', mana: 'Mana', rank: 'Rang' },
    greet: ["Salut, moi c'est Darsh. Pose-moi des questions sur mon travail.", "J'\u00e9tudie l'informatique, sp\u00e9cialit\u00e9 IA et robotique, \u00e0 VIT Chennai.", "Mon dernier projet, c'est IHateResume : 119 outils gratuits pour le CV, directement dans le navigateur.", "Cet \u00e9t\u00e9, j'ai fait de la recherche en IA au CCPS, sur la vitesse des glaciers vue par satellite.", "Avant \u00e7a, j'\u00e9tais stagiaire au BSERC, IIT Madras, sur les drones et la technologie spatiale.", "J'ai aussi construit un bras robotique qui imite les mouvements de ta main.", 'Si tu recrutes, je suis ouvert aux stages et aux projets de recherche.', 'Tu ne sais pas par o\u00f9 commencer ? Demande-moi mes projets.', "Le plus simple pour me contacter, c'est par mail. L'ic\u00f4ne est en haut.", 'Mon CV est dans les cartes en bas.', 'Je parle anglais, hindi et fran\u00e7ais. Le site aussi.', 'Tu peux changer les couleurs en haut : rose, ambre, vert ou mono, en clair ou en sombre.'],
    about: ["Salut, moi c'est Darsh ! Je suis \u00e9tudiant en informatique (CSE) \u00e0 VIT Chennai, et je me passionne pour l'IA, la robotique, la recherche, l'IoT, le dev web, et tout ce qui lib\u00e8re ma cr\u00e9ativit\u00e9.", "Mon travail navigue entre software, hardware, communaut\u00e9s, hackathons et id\u00e9es de recherche qui se transforment peu \u00e0 peu en vrais projets. (Au passage, mon fran\u00e7ais est encore un peu fragile, mais je m'y donne \u00e0 100 % !)", 'Voici mon archive : projets, recherches, certifications, communaut\u00e9s, mentors, et quelques petites choses encore en cours de construction.'],
  },
  hi: {
    nav: { home: 'होम', about: 'परिचय', projects: 'प्रोजेक्ट्स', contact: 'संपर्क', certifications: 'प्रमाणपत्र' },
    title: { about: 'मेरे बारे में', projects: 'प्रोजेक्ट्स', certifications: 'प्रमाणपत्र', contact: 'संपर्क' },
    links: { about: 'परिचय', projects: 'प्रोजेक्ट्स', certifications: 'प्रमाणपत्र', resume: 'रिज्यूमे', linkedin: 'LinkedIn', github: 'GitHub' },
    stats: { nick: 'उपनाम', hp: 'HP', mana: 'मना', rank: 'रैंक' },
    greet: ['नमस्ते, मैं दर्श हूँ। मेरे काम के बारे में कुछ भी पूछिए।', 'मैं VIT चेन्नई में AI और रोबोटिक्स के साथ CSE पढ़ रहा हूँ।', 'मेरा सबसे नया प्रोजेक्ट IHateResume है, रिज्यूमे के 119 मुफ़्त टूल जो सीधे ब्राउज़र में चलते हैं।', 'इस गर्मी मैंने CCPS में AI रिसर्च की, सैटेलाइट डेटा से ग्लेशियर की रफ़्तार का अनुमान लगाया।', 'उससे पहले मैंने BSERC, IIT मद्रास में ड्रोन और स्पेस टेक पर इंटर्नशिप की।', 'मैंने एक रोबोटिक आर्म भी बनाया है जो आपके हाथ की हरकतें कॉपी करता है।', 'अगर आप हायर कर रहे हैं, तो मैं इंटर्नशिप और रिसर्च के लिए उपलब्ध हूँ।', 'समझ नहीं आ रहा कहाँ से शुरू करें? मेरे प्रोजेक्ट्स के बारे में पूछिए।', 'मुझसे संपर्क करने का सबसे तेज़ तरीका ईमेल है। आइकॉन ऊपर है।', 'मेरा रेज़्युमे नीचे के कार्ड्स में है।', 'साइट अंग्रेज़ी, फ़्रेंच और हिंदी में चलती है। ऊपर से भाषा बदल सकते हैं।', 'ऊपर से रंग बदल सकते हैं: पिंक, एम्बर, ग्रीन या मोनो, लाइट या डार्क में।'],
    about: ['हेय, मैं हूँ दर्श! VIT चेन्नई से CSE का स्टूडेंट हूँ। AI, रोबोटिक्स, IoT, वेब डेवलपमेंट... मतलब जहाँ भी क्रिएटिविटी दिखाने का मौका मिले, मैं वहाँ हाथ आज़माने पहुँच जाता हूँ।', 'मेरा काम कभी सॉफ्टवेयर तो कभी हार्डवेयर के बीच घूमता रहता है\u2014कम्युनिटीज़, हैकाथॉन्स और कुछ अजीबोगरीब रिसर्च आइडियाज जो धीरे-धीरे असली प्रोजेक्ट्स बन जाते हैं। (हाँ, कभी-कभी कोड पहली बार में रन नहीं होता, पर मेरी तरफ से एफर्ट्स हमेशा 100% रहते हैं!)', 'तो ये है मेरा आर्काइव: प्रोजेक्ट्स, रिसर्च, सर्टिफिकेट्स, मेंटर्स और कुछ ऐसी चीज़ें जिनपर अभी भी काम चल रहा है।'],
  },
};
const gh = (r) => ['GitHub', 'https://github.com/Darshcmd/' + r], live = (u) => ['Live', u];
const FILTERS = ['All', 'Projects', 'Hackathons', 'Research Paper'];
// what the old Projects page said about each one: [tags, categories, links]. Order as on that page; newer projects follow with their own first line.
const OLD = {
  ihateresume: ['Product (20,000+ views) \u00b7 119 tools \u00b7 Runs fully in the browser \u00b7 No uploads', ['Projects'], [live('https://ihateresume.net')]],
  peeka: ['Product (60+ downloads) \u00b7 Swift \u00b7 SwiftUI \u00b7 Core Audio \u00b7 LLMs', ['Projects'], [live('https://usepeeka.pages.dev')]],
  pingbot: ['Cloud AI Gateway \u00b7 Agents \u00b7 WhatsApp \u00b7 Costs \u20b90 to run', ['Projects'], [['DEV', 'https://dev.to/darshsoni/i-put-every-ai-account-i-own-behind-one-door-it-costs-me-nothing-172k'], live('https://pingbot.pages.dev'), gh('PingBot')]],
  braillearn: ['AI Tutor \u00b7 Tactile Hardware \u00b7 Voice Interaction \u00b7 Spaced Repetition', ['Projects', 'Research Paper'], [live('https://braille-steel.vercel.app'), gh('Braille')]],
  glovecare: ['Arduino \u00b7 Sensor Glove \u00b7 Python ML \u00b7 Rehab Dashboard', ['Research Paper'], [gh('glove')]],
  'railway-rover': ['Patent \u00b7 YOLO \u00b7 OpenCV \u00b7 Multi-Sensor Embedded', ['Research Paper'], [gh('Railway')]],
  'robotic-arm': ['Computer Vision \u00b7 OpenCV \u00b7 Arduino \u00b7 PCA9685 \u00b7 Kinematics', ['Projects'], [gh('RoboticArm')]],
  'better-google-maps': ['FastAPI \u00b7 OSMnx \u00b7 NetworkX \u00b7 Leaflet \u00b7 Simulation', ['Projects'], [live('https://darshcmd.github.io/BetterGoogleMaps/'), gh('BetterGoogleMaps')]],
  'nl-to-er': ['IEEE Research Project \u00b7 Agentic AI \u00b7 Multi-Dialect SQL Synthesis', ['Research Paper'], [live('https://nl-to-er-diagram-and-sql-generator.vercel.app'), gh('NL-to-ER-Diagram-and-SQL-Generator')]],
  oasis: ['Multi Sensor \u00b7 IoT \u00b7 Firebase \u00b7 Real-Time Monitoring', ['Hackathons'], [gh('oasis')]],
  'netflix-clone': ['Frontend Development \u00b7 HTML \u00b7 CSS \u00b7 JavaScript', ['Projects'], [live('https://darshcmd.github.io/Netflix_clone/'), gh('Netflix_clone')]],
  saheli: ['IoT \u00b7 AI Safety \u00b7 CAD Design', ['Hackathons'], [gh('SaheliApp')]],
  'mess-management': ['Full-Stack Web Application \u00b7 React \u00b7 Node.js \u00b7 MySQL', ['Projects'], [gh('messmanagement')]],
  'cessna-210': ['Aerospace Design \u00b7 OpenVSP \u00b7 BSERC & IIT Madras Internship', ['Projects'], [gh('Cessna210_OpenVSP')]],
  'lan-chat': ['Socket Programming \u00b7 TCP/IP \u00b7 Multithreaded Networking', ['Projects'], [gh('LAN_Chat')]],
  'port-scanner': ['Cybersecurity \u00b7 Socket Programming \u00b7 TCP/IP Networking', ['Projects'], [gh('PortScanner')]],
  blocks: ['Amazon Q CLI \u00b7 Python \u00b7 Pygame', ['Hackathons'], [['Article', 'https://community.aws/content/2yMvQYQbFOQ0ZeEUNkwH2yWdB3f'], gh('Tetris_using_Amazon_Q_CLI')]],
  glacier: ['', ['Research Paper'], []], indrasolar: ['', ['Hackathons'], []], himmat: ['', ['Hackathons'], []],
};
const TOOLS = [['Langs', 'C, C++, Python, Java, JavaScript, HTML, CSS, Bash'], ['AI / ML', 'NumPy, Pandas, Matplotlib, OpenCV'], ['Libs / Frameworks', 'React, Node.js, Express, Svelte'], ['DBs', 'Oracle DB, MySQL, Postgres, MongoDB, Firebase'], ['Tools', 'Docker, Arduino, Git, MATLAB, AutoCAD, Tinkercad, Photoshop, DaVinci Resolve']];
const APPS = ['VSCodium', 'Docker', 'GitHub', 'VMware', 'Obsidian', 'Photoshop', 'Raycast', 'Audacious'];
const GALLERY = [
  ['railway', 'AI-Based Railway Safety Patent Project', 'Hardware prototype for our patent project focused on railway crack, obstacle, and vibration detection using multi-sensors and AI.'],
  ['oasis-rig', 'Oasis: Smart IoT Water Cooler System', 'An IoT-enabled water cooler system with TDS monitoring, leak detection, and water level tracking.'],
  ['indrasolar', 'IndraSolar: Solar EV Charging Concept', 'A solar-powered EV charging idea developed during the IdeaXChange Hackathon, where we secured 3rd position.'],
  ['traffic', 'IoT 3-way Traffic Light system', 'Part of our DSD project, selected for the project showcase and picked as Best Project.'],
];
const ALIAS = { index: 'home', 'index.md': 'home', me: 'about', work: 'experience', internships: 'experience', project: 'projects', research: 'projects:research paper', hackathons: 'projects:hackathons', certs: 'certifications', cert: 'certifications', certificates: 'certifications', certificate: 'certifications', links: 'contact', mail: 'contact', email: 'contact' };
/** 'certs' -> { page: 'certifications' }, 'projects:hackathons' -> with a filter, 'ask' and 'mentors' -> with a place to land. */
export function pageFor(cmd) {
  let k = String(cmd || '').trim().toLowerCase(); k = Object.hasOwn(ALIAS, k) ? ALIAS[k] : k;
  if (k === 'ask' || k.startsWith('ask ')) return { page: 'home', focus: 'ask', question: k.slice(4).trim() };
  if (k === 'mentors' || k === 'referees') return { page: 'experience', focus: 'mentors' };
  const [page, f] = k.split(':'); if (!PAGES.includes(page)) return null;
  return { page, filter: FILTERS.find((x) => x.toLowerCase() === f) };
}
const store = { get(k, ok, d) { try { const v = localStorage.getItem('dx.archive.' + k); return ok.includes(v) ? v : d; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem('dx.archive.' + k, v); } catch (_) { /* private window */ } } };
const svg = (w, hgt, inner, cls) => h('span', { class: cls, 'aria-hidden': 'true', html: `<svg viewBox="0 0 ${w} ${hgt}" shape-rendering="crispEdges" focusable="false">${inner}</svg>` });
const icon = (k) => svg(12, 12, `<path d="${pixelPath(ICONS[k] || ICONS.projects)}"/>`, 'ar-i');
const ext = (href, cls, ...kids) => h('a', { class: cls, href, ...(href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener' }) }, ...kids);

export default {
  id: 'archive', title: 'Darsh Archive', icon: 'archive', size: [920, 640], minSize: [330, 320], single: true, resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root); let alive = true, ready = false, projects = [], page = 'home', filter = 'All', tab = 'presentation', greet = 0, prev = null, box = null;
    let theme = store.get('theme', THEMES, 'pink'), mode = store.get('mode', ['light', 'dark'], 'light'), lang = store.get('lang', Object.keys(LANGS), 'en');
    // a word from the old site: its own translation, or English marked as English
    const word = (group, key) => { const t = TEXT[lang][group]; return t && t[key] ? { text: t[key], lang } : { text: TEXT.en[group][key], lang: 'en' }; };
    const span = (group, key, cls) => h('span', { class: cls, ...word(group, key) });

    // ---- frame
    const sel = (label, value, opts, fn) => { const s = h('select', { class: 'ar-sel', 'aria-label': label, onchange: () => fn(s.value) }, opts.map(([v, t, l]) => h('option', { value: v, text: t, lang: l }))); s.value = value; return s; };
    const themeSel = sel('Colours', theme, THEMES.map((t) => [t, t]), (v) => { theme = v; store.set('theme', v); paint(); });
    const langSel = sel('Language', lang, Object.entries(LANGS).map(([v, t]) => [v, t, v]), (v) => { lang = v; store.set('lang', v); greet = 0; render(); });
    const modeBtn = h('button', { type: 'button', class: 'ar-ib', onclick: () => { mode = mode === 'light' ? 'dark' : 'light'; store.set('mode', mode); paint(); } });
    const top = h('header', { class: 'ar-top' }, h('button', { type: 'button', class: 'ar-brand', 'aria-label': 'Darsh Archive, home', onclick: () => go('home') }, icon('screen'), h('b', { text: 'Darsh' })),
      h('div', { class: 'ar-tools' }, h('span', { class: 'ar-soc' }, ['email', 'github', 'youtube', 'linkedin'].map((id) => { const l = LINKS.find((x) => x.id === id); return h('a', { class: 'ar-ib', href: l.url, 'aria-label': `${l.label}: ${l.sub}`, title: l.label, ...(id === 'email' ? {} : { target: '_blank', rel: 'noopener' }) }, icon(id)); })), modeBtn, themeSel, langSel));
    const main = h('div', { class: 'ar-page', role: 'region', 'aria-label': 'Page' });
    const nav = h('nav', { class: 'ar-nav', id: 'ar-nav', 'aria-label': 'Filesystem' });
    const fold = h('button', { type: 'button', class: 'ar-fold', 'aria-label': 'Show or hide the Filesystem bar', 'aria-expanded': 'true', 'aria-controls': 'ar-nav', onclick: () => { nav.hidden = !nav.hidden; fold.setAttribute('aria-expanded', String(!nav.hidden)); } }, icon('bars'));
    const crt = h('div', { class: 'ar-crt' }, h('div', { class: 'ar-glass' }, top, main, h('footer', { class: 'ar-fs' }, h('div', { class: 'ar-fsh' }, h('b', { text: 'Filesystem' }), fold), nav)));
    root.append(crt);
    if (innerHeight < 480) fold.click();      // a phone on its side: the page needs the room, the bar opens from its button
    function paint() { root.dataset.theme = theme; root.dataset.mode = mode; modeBtn.replaceChildren(icon(mode === 'light' ? 'moon' : 'sun')); const t = mode === 'light' ? 'Dark mode' : 'Light mode'; modeBtn.title = t; modeBtn.setAttribute('aria-label', t); }

    // ---- shared pieces
    const rule = () => h('div', { class: 'ar-rule', 'aria-hidden': 'true' }, h('i'));
    function heading(key) {
      const w = word('title', key), art = blackletter(w.text), el = h('h1', { class: 'ar-title', tabindex: '-1', lang: w.lang });
      if (!art) { el.classList.add('plain'); el.textContent = w.text; return el; }
      el.style.setProperty('--w', art.width);
      el.append(h('span', { class: 'ar-sr', text: w.text }), svg(art.width, art.height, art.letters.map((d, i) => `<path d="${d}" style="--n:${i}"/>`).join(''), 'ar-art' + (key === 'home' ? ' wavy' : ''))); return el;
    }
    const pane = (path, ...kids) => h('section', { class: 'ar-win' }, h('h2', { class: 'ar-bar' }, h('span', { text: path }), h('span', { class: 'ar-caps', 'aria-hidden': 'true', text: '\u2013 \u25a1 \u00d7' })), h('div', { class: 'ar-body' }, ...kids));
    function openLink(o) {
      if (o.project) { const p = projects.find((x) => x.id === o.project); if (p) openProject(ctx, p); else ctx.openApp('browser', { projectId: o.project }); return; }
      if (o.app === 'archive') { land(pageFor(o.args && o.args.cmd)); return; }
      ctx.openApp(o.app, o.args);
    }

    // ---- pages
    const make = {
      home() {
        const lines = TEXT[lang].greet, say = h('p', { class: 'ar-say', lang, text: lines[greet % lines.length] }), asked = h('p', { class: 'ar-asked', hidden: true }), links = h('div', { class: 'ar-chips' });
        const live = h('div', { class: 'ar-live', 'aria-live': 'polite' }, asked, say), input = h('input', { class: 'ar-in', type: 'text', maxlength: '200', placeholder: 'Ask Darsh...', 'aria-label': 'Ask Darsh a question', autocomplete: 'off', 'aria-describedby': 'ar-note' });
        const reply = (q) => {
          const r = ask(q, { projects, prev }); if (r.hit) prev = r.id;
          asked.hidden = !q.trim(); asked.textContent = '> ' + q.trim(); say.lang = 'en'; say.textContent = r.text;      // text only: what was typed never becomes HTML
          links.replaceChildren(...r.open.map((o) => (o.url ? ext(o.url, 'ar-chip', o.label) : h('button', { type: 'button', class: 'ar-chip', text: o.label, onclick: () => openLink(o) }))));
        };
        const form = h('form', { class: 'ar-form', onsubmit: (e) => { e.preventDefault(); reply(input.value); input.value = ''; } }, input, h('button', { type: 'submit', class: 'ar-send', 'aria-label': 'Ask' }, icon('send')));
        const nextBtn = h('button', { type: 'button', class: 'ar-ib ar-next', 'aria-label': 'Another message', title: 'Another message', onclick: () => { greet = (greet + 1) % lines.length; asked.hidden = true; links.replaceChildren(); say.lang = lang; say.textContent = lines[greet]; } }, icon('next'));
        make.ask = (q) => { if (q) reply(q); input.focus({ preventScroll: true }); };
        const card = (key, act) => { const kids = [icon(key), span('links', key)]; return typeof act === 'string' ? ext(act, 'ar-card', kids) : h('button', { type: 'button', class: 'ar-card', onclick: act }, kids); };
        return [heading('home'), h('p', { class: 'ar-intro', text: "I'm Darsh Soni, a computer science student at VIT Chennai. I build AI tools, research projects and hardware, and this is where I keep them." }), rule(),
          h('section', { class: 'ar-ask', 'aria-label': 'Ask Darsh' }, h('span', { class: 'ar-face', 'aria-hidden': 'true' }, ctx.icon('avatar', 72)),
            h('div', { class: 'ar-talk' }, h('div', { class: 'ar-name' }, h('b', { text: 'Darsh' }), nextBtn), live, links, form, h('p', { class: 'ar-note', id: 'ar-note', text: NOTE }))),
          h('div', { class: 'ar-sug', role: 'group', 'aria-label': 'Suggested questions' }, SUGGESTED.map((q) => h('button', { type: 'button', class: 'ar-chip', text: q, onclick: () => { reply(q); if (live.getBoundingClientRect().top < main.getBoundingClientRect().top) showTop(live.parentNode); } }))),
          h('div', { class: 'ar-vim', 'aria-hidden': 'true' }, h('span', { text: 'index.md' }), h('span', { text: '1,1' }), h('span', { text: 'All' })),
          h('div', { class: 'ar-cards' }, card('about', () => go('about')), card('projects', () => go('projects')), card('certifications', () => go('certifications')), card('resume', () => ctx.openApp('resume')), card('linkedin', LINKS.find((l) => l.id === 'linkedin').url), card('github', LINKS.find((l) => l.id === 'github').url))];
      },
      about() {
        const tabs = { presentation: ['about', 'Presentation'], tools: ['tools', 'Tools'], apps: ['apps', 'Apps'], gallery: ['gallery', 'Gallery'] };
        const body = h('div', { class: 'ar-tabp', role: 'tabpanel', id: 'ar-tabp', tabindex: '0' });
        const list = h('div', { class: 'ar-tabs', role: 'tablist', 'aria-label': 'About' }, Object.entries(tabs).map(([k, [ic, label]]) => h('button', { type: 'button', role: 'tab', id: 'ar-t-' + k, 'aria-controls': 'ar-tabp', 'aria-label': label, title: label, onclick: () => show(k) }, icon(ic))));
        list.addEventListener('keydown', (e) => { const all = [...list.children], i = all.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { e.preventDefault(); const b = all[(i + d + all.length) % all.length]; b.click(); b.focus(); } });
        function show(k) {
          tab = k; [...list.children].forEach((b) => { const on = b.id === 'ar-t-' + k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; }); body.setAttribute('aria-labelledby', 'ar-t-' + k);
          const has = { presentation: () => TEXT[lang].about.map((t) => h('p', { text: t, lang })),
            tools: () => TOOLS.map(([name, items]) => h('div', { class: 'ar-set' }, h('h3', { text: name }), h('ul', null, items.split(', ').map((t) => h('li', { text: t }))))),
            apps: () => h('ul', { class: 'ar-apps' }, APPS.map((t) => h('li', { text: t }))),
            gallery: () => h('div', { class: 'ar-gal' }, GALLERY.map(([ph, t, d]) => h('figure', null, zoomer(ph, t), h('figcaption', null, h('b', { text: t }), h('span', { text: d }))))) }[k]();
          body.replaceChildren(h('h2', { text: tabs[k][1] }), ...[has].flat());
        }
        const stat = (key, v) => h('div', null, h('dt', word('stats', key)), h('dd', { text: v })); show(tab);
        return [heading('about'), rule(), h('div', { class: 'ar-about' }, h('div', { class: 'ar-me' }, h('span', { class: 'ar-pic', 'aria-hidden': 'true' }, ctx.icon('avatar', 144)), rule(), h('dl', null, stat('nick', 'Darsh'), stat('hp', '100/100'), stat('mana', '100/100'), stat('rank', '01'))), list, body)];
      },
      experience() {
        const mark = { Internship: 'experience', 'Open source': 'projects', Leadership: 'certifications', Design: 'gallery', Ambassador: 'certifications', Community: 'about', Education: 'resume' };
        return [heading('experience'), rule(),
          pane('~/experience', h('ol', { class: 'ar-list' }, TIMELINE.map((t) => h('li', null, h('span', { class: 'ar-mark' }, icon(mark[t.kind])), h('div', null, h('div', { class: 'ar-row' }, h('h3', { text: t.title }), h('span', { class: 'ar-dim', text: t.dates })), h('p', { text: t.org }), h('p', { class: 'ar-dim', text: t.kind }), t.text && h('p', { class: 'ar-desc', text: t.text })))))),
          h('div', { class: 'ar-mentors', tabindex: '-1' }, pane('~/mentors-and-referees', h('ul', { class: 'ar-list' }, MENTORS.map((m) => h('li', null, h('span', { class: 'ar-mark' }, icon('about')), h('div', null, h('div', { class: 'ar-row' }, h('h3', { text: m.name }), m.letter && ext(m.letter, 'ar-chip', 'View letter', h('span', { class: 'ar-sr', text: ` of recommendation from ${m.name}` }))), h('p', { text: m.role }), h('p', { class: 'ar-dim', text: m.org })))))))];
      },
      projects() {
        const grid = h('div', { class: 'ar-grid' }), count = h('span', { class: 'ar-sr', role: 'status' });
        const btns = FILTERS.map((f) => h('button', { type: 'button', class: 'ar-chip', text: f, onclick: () => { filter = f; fill(); } }));
        const cats = (p) => (OLD[p.id] ? OLD[p.id][1] : ['Projects']);
        function fill() {
          btns.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === filter)));
          const list = projects.filter((p) => p.id !== 'darsh-archive' && p.unlisted !== true && (filter === 'All' || cats(p).includes(filter))); count.textContent = `${list.length} projects`;
          grid.replaceChildren(...(list.length ? list.map((p) => {
            const [tags, , links] = OLD[p.id] || ['', [], []], open = () => openProject(ctx, p);
            const pic = h('span', { class: 'ar-shot' }, p.cover ? h('img', { src: p.cover, alt: '', loading: 'lazy' }) : icon('projects')); const img = pic.querySelector('img'); if (img) img.addEventListener('error', () => img.replaceWith(icon('projects')));
            return h('article', { class: 'ar-proj' }, h('button', { type: 'button', class: 'ar-view', 'aria-label': 'View ' + p.title, onclick: open }, pic, h('span', { class: 'ar-eye', 'aria-hidden': 'true', text: 'view' })),
              h('div', { class: 'ar-row' }, h('h3', { text: p.title }), h('span', { class: 'ar-dim', text: cats(p).join(', ') })), h('p', { class: 'ar-dim', text: tags || String(p.description || '').split('\n')[0] }),
              h('div', { class: 'ar-chips' }, VIDEOS[p.id] && ext(VIDEOS[p.id], 'ar-chip', 'YouTube'), links.map(([t, u]) => ext(u, 'ar-chip', t, h('span', { class: 'ar-sr', text: ': ' + p.title })))));
          }) : [h('p', { text: ready ? 'The projects could not be loaded.' : 'Loading...' })]));
        }
        make.fill = fill; fill();
        return [heading('projects'), rule(), h('div', { class: 'ar-chips ar-filters', role: 'group', 'aria-label': 'Show' }, btns), count, pane('~/projects', grid)];
      },
      certifications() {
        return [heading('certifications'), rule(), pane('~/certifications', h('ul', { class: 'ar-list ar-certs' }, CERTIFICATES.map((c) => h('li', null, zoomer(c.photo, c.title, c), h('div', null, h('h3', { text: c.title }), h('p', { text: c.by }), c.date && h('p', { class: 'ar-dim', text: c.date }), ext(c.url, 'ar-chip', c.url.includes('linkedin.com') ? 'See it on LinkedIn' : 'View credential', h('span', { class: 'ar-sr', text: ': ' + c.title })))))))];
      },
      contact() {
        const old = LINKS.find((l) => l.id === 'archive');
        return [heading('contact'), rule(), h('div', { class: 'ar-cards ar-six' }, LINKS.filter((l) => l !== old).map((l) => ext(l.url, 'ar-card tall', icon(l.id), h('span', { text: l.label }), h('small', null, l.sub.split('@').flatMap((t, i) => (i && l.id === 'email' ? ['@', h('wbr'), t] : [i ? '@' + t : t])))))),
          h('p', { class: 'ar-foot' }, h('button', { type: 'button', class: 'ar-chip', text: 'Write a message here', onclick: () => ctx.openApp('contact') }), ' The original archive is still online: ', ext(old.url, '', old.sub))];
      },
    };
    // a picture that opens larger, inside the glass
    const zoomer = (photo, title, cert) => h('button', { type: 'button', class: 'ar-thumb', 'aria-label': 'Enlarge: ' + title, onclick: (e) => zoom(photo, title, cert, e.currentTarget) }, h('img', { src: `/data/photos/${photo}.jpg`, alt: '', loading: 'lazy' }));
    function zoom(photo, title, cert, from) {
      unzoom(); const close = h('button', { type: 'button', class: 'ar-chip', text: 'Close', onclick: () => unzoom(true) }), link = cert && ext(cert.url, 'ar-chip', cert.url.includes('linkedin.com') ? 'See it on LinkedIn' : 'View credential');
      box = h('div', { class: 'ar-zoom', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, onclick: (e) => { if (e.target === box) unzoom(true); } }, h('img', { src: `/data/photos/${photo}.jpg`, alt: title }), h('div', { class: 'ar-row' }, h('b', { text: title }), h('span', { class: 'ar-chips' }, link, close)));
      box.from = from; for (const el of [top, main, main.nextSibling]) el.inert = true;
      box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); unzoom(true); } else if (e.key === 'Tab') { const f = [...box.querySelectorAll('a, button')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } });
      top.parentNode.append(box); close.focus({ preventScroll: true });
    }
    function unzoom(back) { if (!box) return; const from = box.from; box.remove(); box = null; for (const el of [top, main, main.nextSibling]) el.inert = false; if (back && from.isConnected) from.focus({ preventScroll: true }); }

    // scroll the page only, never the frame around it
    const showTop = (el) => { main.scrollTop = el.offsetTop - main.offsetTop - 10; };
    function render() {
      unzoom(); main.lang = 'en'; main.dataset.page = page; main.replaceChildren(h('div', { class: 'ar-in-page' }, make[page]()));
      nav.replaceChildren(...PAGES.map((k) => h('button', { type: 'button', class: 'ar-nb', 'aria-current': k === page ? 'page' : null, onclick: () => go(k) }, icon(k), span('nav', k)))); main.scrollTop = 0;
      ctx.setTitle(page === 'home' ? 'Darsh Archive' : `Darsh Archive - ${TEXT.en.nav[page]}`);
    }
    function go(k, quiet) { page = k; render(); if (!quiet) main.querySelector('.ar-title').focus({ preventScroll: true }); }
    function land(t, quiet) {
      if (!t) return false; if (t.filter) filter = t.filter; else if (t.page === 'projects') filter = 'All';
      go(t.page, quiet);
      if (t.focus === 'ask' && !(ctx.isMobile && quiet)) make.ask(t.question); else if (t.question) make.ask(t.question);
      if (t.focus === 'mentors') { const m = main.querySelector('.ar-mentors'); showTop(m); if (quiet) setTimeout(() => { if (m.isConnected) showTop(m); }, 400); else m.focus({ preventScroll: true }); }
      return true;
    }
    paint(); if (!land(pageFor(ctx.args && ctx.args.cmd), true)) render();
    ctx.site.then((s) => { if (!alive) return; projects = visibleProjects(s); ready = true; if (page === 'projects' && make.fill) make.fill(); }).catch(() => {});
    root.__ar = { go, ask: (q) => make.ask(q), set(t, m, l) { theme = t; mode = m; themeSel.value = t; langSel.value = l; lang = l; paint(); render(); } };
    // minimised, the title stops waving
    const calm = () => { const w = root.closest('.dx-win'); root.classList.toggle('ar-min', !!w && w.style.visibility === 'hidden'); };
    return { onFocus: calm, onBlur() { setTimeout(calm, 400); }, onArgs(a) { land(pageFor(a && a.cmd)); }, unmount() { alive = false; bag.dispose(); } };
  },
};
