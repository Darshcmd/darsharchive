// About Me: who Darsh is, at a glance, for recruiters.
import { h, setupRoot, iconSVG } from './projects.kit.js';
import resume from '../lib/resume-data.js';

// Original voxel portrait: mop of black hair, round glasses, headphones around the neck.
const PORTRAIT = [
  '......hhhhhhhh......',
  '....hhhhHHhhhhhh....',
  '...hhhHHhhhhhhhhh...',
  '..hhhhhhhhhhhHhhhh..',
  '..hhhhhhhhhhhhhhhh..',
  '..hhhshhhhshhhshhh..',
  '..hhssssssssssssHh..',
  '..hsbbbsssssbbbssh..',
  '..fskkkksssskkkksf..',
  '..fkgwggkkkkgwggkf..',
  '..fkgeegksskgeegkf..',
  '...skkkksssskkkks...',
  '...sssssSSsssssss...',
  '...sssssssssssss....',
  '....sssmmmmmsss.....',
  '.....sssssssss......',
  '...KKcSSSSSSScKK....',
  '..KrKcccccccccKrK...',
  '.cKKKcccYYccccKKKcc.',
  'cCcccccYYYYccccccCcc',
];
const PAL = {
  h: '#1d1a1c', H: '#3b3437', s: '#c58a5c', S: '#a26b42', f: '#cf966a', b: '#1d1a1c',
  k: '#20242c', g: '#d9efff', w: '#ffffff', e: '#2a1c14', m: '#8d4a3a',
  K: '#e8ebf0', r: '#e2352a', c: '#1f5fae', C: '#16447e', Y: '#ffcf2e',
};

export function drawPortrait(px = 96) {
  const dpr = Math.min(2, window.devicePixelRatio || 1) || 1;
  const c = document.createElement('canvas');
  c.width = px * dpr; c.height = px * dpr;
  c.style.width = px + 'px'; c.style.height = px + 'px';
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', 'Voxel portrait of Darsh, with glasses and headphones');
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  // sky + hill backdrop
  const sky = g.createLinearGradient(0, 0, 0, px);
  sky.addColorStop(0, '#2f7cf0'); sky.addColorStop(.62, '#8cc3ff'); sky.addColorStop(1, '#d8edff');
  g.fillStyle = sky; g.fillRect(0, 0, px, px);
  const cell = Math.floor(px / 22);
  const cols = Math.ceil(px / cell);
  for (let x = 0; x < cols; x++) {
    const top = Math.round(px * 0.66 + Math.sin(x * 0.42 + 1.2) * cell * 1.4);
    for (let y = top; y < px; y += cell) {
      g.fillStyle = ((x + Math.floor(y / cell)) % 3 === 0) ? '#46ad35' : '#3c9d2c';
      g.fillRect(x * cell, y, cell, cell);
    }
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x * cell, top, cell, 1);
  }
  // little cloud
  g.fillStyle = 'rgba(255,255,255,.9)';
  [[2, 3, 4], [3, 2, 2], [15, 4, 4], [16, 3, 2]].forEach(([x, y, w]) => g.fillRect(x * cell, y * cell, w * cell, cell));
  // figure
  const ox = Math.round((px - 20 * cell) / 2), oy = px - 20 * cell;
  PORTRAIT.forEach((row, r) => [...row].forEach((ch, i) => {
    const col = PAL[ch]; if (!col) return;
    const x = ox + i * cell, y = oy + r * cell;
    g.fillStyle = col; g.fillRect(x, y, cell, cell);
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y, cell, 1);
    g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x, y + cell - 1, cell, 1);
  }));
  return c;
}

// small original badge icons for highlight cards
const BADGES = {
  peeka: `<svg viewBox="0 0 32 32" width="32" height="32"><rect x="1" y="3" width="30" height="22" rx="2.4" fill="#2b2f38"/><rect x="3" y="5" width="26" height="18" fill="#6a86c8"/><path d="M9 5h14v8a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2z" fill="#0c0e12"/><path d="M12 8.5h8M12 11.5h5" stroke="#fff" stroke-width="1.3"/>
    <g fill="#fff" stroke="#8a93a5" stroke-width=".7"><ellipse cx="13" cy="21" rx="4" ry="5" transform="rotate(-38 13 21)"/><ellipse cx="19" cy="21" rx="4" ry="5" transform="rotate(38 19 21)"/></g><path d="M16 18v9" stroke="#2b2f38" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  ping: `<svg viewBox="0 0 32 32" width="32" height="32"><path d="M6 31V12a10 10 0 0 1 20 0v19z" fill="#a8622d" stroke="#5f3211"/><path d="M4 31h24" stroke="#5f3211" stroke-width="2"/><circle cx="16" cy="14" r="7" fill="#2a1c4a"/><path d="M11.6 9.2l.4 4M20.4 9.2l-.4 4" stroke="#fff" stroke-width="3"/><circle cx="16" cy="15" r="5" fill="#fff"/><circle cx="14" cy="14.6" r=".9"/><circle cx="18" cy="14.6" r=".9"/><path d="M15.2 16.6h1.6l-.8.8z" fill="#ff8fb0"/><circle cx="22.4" cy="22" r="1.2" fill="#ffd166"/></svg>`,
  ice: `<svg viewBox="0 0 32 32" width="32" height="32"><defs><linearGradient id="kxab1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#7fc0ee"/></linearGradient></defs>
    <path d="M2 27L11 7l5 8 3-5 11 17z" fill="#33608c" stroke="#1b3a5a"/><path d="M11 7l5 8 3-5 3 5-5 3-3 9H9l3-9-4-4z" fill="url(#kxab1)"/>
    <path d="M6 30h20" stroke="#ffcf2e" stroke-width="2.4" stroke-linecap="round"/><path d="M23 27.4l4 2.6-4 2.6z" fill="#ffcf2e"/></svg>`,
  rover: `<svg viewBox="0 0 32 32" width="32" height="32"><path d="M2 27h28M2 30h28" stroke="#6d5846" stroke-width="1.6"/><path d="M6 26v5M13 26v5M20 26v5M27 26v5" stroke="#8c735c" stroke-width="2"/>
    <rect x="5" y="13" width="21" height="8" rx="1.4" fill="#2f6cc4" stroke="#173f7a"/><rect x="8" y="9" width="9" height="4" fill="#3caa3c" stroke="#1d6420"/><rect x="20" y="8" width="6" height="5" rx="1" fill="#2b2f38"/><circle cx="24" cy="10.5" r="1.5" fill="#9fd8ff"/>
    <circle cx="9.5" cy="22" r="4" fill="#23262d" stroke="#0e1013"/><circle cx="21.5" cy="22" r="4" fill="#23262d" stroke="#0e1013"/><circle cx="9.5" cy="22" r="1.4" fill="#c9ced8"/><circle cx="21.5" cy="22" r="1.4" fill="#c9ced8"/></svg>`,
  web: `<svg viewBox="0 0 32 32" width="32" height="32"><path d="M6 2h14l7 7v20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" fill="#fff" stroke="#6d7a8f"/><path d="M20 2v6a1 1 0 0 0 1 1h6" fill="#dfe6f2" stroke="#6d7a8f"/>
    <path d="M9 13h12M9 17h9" stroke="#9aa6bb" stroke-width="1.6"/><path d="M19 28.6s-6.4-3.6-6.4-7.3a3.3 3.3 0 0 1 6.4-1.2 3.3 3.3 0 0 1 6.4 1.2c0 3.7-6.4 7.3-6.4 7.3z" fill="#e2352a" stroke="#9c1c14"/><path d="M19 20l-1.8 2.6 3 1.4-1.6 3" stroke="#fff" stroke-width="1.2" fill="none"/></svg>`,
  arm: `<svg viewBox="0 0 32 32" width="32" height="32"><rect x="3" y="26" width="15" height="4" rx="1" fill="#3a404c" stroke="#1d2027"/><path d="M10 26l-1-12 12-7" fill="none" stroke="#7d8696" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><path d="M10 26l-1-12 12-7" fill="none" stroke="#e9edf3" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="9" cy="14" r="2.6" fill="#1f5fae"/><circle cx="21" cy="7" r="2.2" fill="#1f5fae"/><path d="M22 8l5 1.4M22 8l3 5" stroke="#f08c1e" stroke-width="2.6" stroke-linecap="round"/></svg>`,
};

export default {
  id: 'about',
  title: 'About Me',
  icon: 'about',
  size: [660, 640],
  minSize: [360, 320],
  single: true,
  resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root);
    const nameEl = h('h1', { class: 'ab-name', text: resume.name });
    const nickEl = h('span', { class: 'ab-nick', text: `"${resume.nickname}"` });
    const roleEl = h('p', { class: 'ab-role', text: resume.tagline.replace(/\s*\|\s*/g, ' · ') });
    const locEl = h('p', { class: 'ab-loc' }, h('span', { class: 'ab-pin', 'aria-hidden': 'true' }), h('span', { text: resume.location }));
    const bioEl = h('p', { class: 'ab-bio', text: resume.summary });

    const cards = resume.highlights.map((hl) => h('article', { class: 'ab-card' },
      h('span', { class: 'ab-badge', html: BADGES[hl.key] || '' }),
      h('div', { class: 'ab-card-text' }, h('h3', { text: hl.title }), h('p', { text: hl.text }))));

    const chips = resume.chips.map((c) => h('li', { class: 'ab-chip', text: c }));

    const btnResume = h('button', { class: 'xp-btn default', type: 'button' }, h('span', { html: iconSVG('doc', 16) }), 'Open My Resume');
    const btnProjects = h('button', { class: 'xp-btn', type: 'button' }, h('span', { html: iconSVG('folder', 16) }), 'View My Projects');
    const btnContact = h('button', { class: 'xp-btn', type: 'button' }, h('span', { html: iconSVG('mail', 16) }), 'Contact Me');
    const btnLinked = h('button', { class: 'xp-btn', type: 'button', hidden: true }, h('span', { html: iconSVG('linkedin', 16) }), 'LinkedIn');
    btnResume.addEventListener('click', () => ctx.openApp('resume'));
    btnProjects.addEventListener('click', () => ctx.openApp('projects'));
    btnContact.addEventListener('click', () => ctx.openApp('contact'));

    const avatar = h('div', { class: 'ab-avatar' });
    avatar.append(drawPortrait(96));

    root.append(
      h('div', { class: 'ab-scroll' },
        h('header', { class: 'ab-head' },
          avatar,
          h('div', { class: 'ab-id' }, h('div', { class: 'ab-nameline' }, nameEl, nickEl), roleEl, locEl)),
        h('div', { class: 'ab-body' },
          h('section', { class: 'ab-sec' }, h('h2', { text: 'About me' }), bioEl),
          h('section', { class: 'ab-sec' }, h('h2', { text: 'Highlights' }), h('div', { class: 'ab-cards' }, cards)),
          h('section', { class: 'ab-sec' }, h('h2', { text: 'Skills' }), h('ul', { class: 'ab-chips' }, chips)))),
      h('footer', { class: 'ab-actions' }, btnResume, btnProjects, btnContact, btnLinked));

    let alive = true;
    ctx.site.then((site) => {
      if (!alive) return;
      const s = (site && site.settings) || {};
      if (s.displayName) nameEl.textContent = s.displayName;
      if (s.nickname) nickEl.textContent = `"${s.nickname}"`;
      nickEl.hidden = nameEl.textContent.includes(nickEl.textContent.slice(1, -1)); // a first name is not a nickname
      if (s.role) roleEl.textContent = s.role;
      if (s.location) locEl.lastChild.textContent = s.location;
      if (s.about) bioEl.textContent = s.about;
      if (s.linkedin) {
        btnLinked.hidden = false;
        btnLinked.addEventListener('click', () => window.open(s.linkedin, '_blank', 'noopener'));
      }
    }).catch(() => {});

    return {
      unmount() { alive = false; bag.dispose(); },
      onFocus() {},
    };
  },
};
