// My Resume: a document viewer showing Darsh's own résumé PDF, page for page.
import { h, setupRoot, menubar, toolbar, statusbar, msgbox } from './projects.kit.js';
import resume from '../lib/resume-data.js';

const PAGE_W = 816, PAGE_H = 1056; // US Letter at 96 dpi, the size of the PDF
const ZOOMS = [0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5, 2];
const PDF_URL = new URL('../data/Darsh_Soni_CV.pdf', import.meta.url).href;   // the PDF, unless the admin page names another

const PAGE_URL = new URL('../data/resume-page.svg', import.meta.url).href;    // the same PDF page as a drawing: sharp at every zoom

// The page is a picture of the PDF with live links on top. The same text is there for screen readers.
const list = (items) => h('ul', {}, items.map((t) => h('li', { text: t })));
function buildPage() {
  const part = (title, entries) => [h('h2', { text: title }), ...entries.flatMap((e) => [h('h3', { text: e.title }), h('p', { text: [e.org, e.dates, e.note].filter(Boolean).join(', ') }), e.bullets ? list(e.bullets) : null])];
  return h('article', { class: 'rs-page', 'aria-label': 'Résumé' },
    h('img', { class: 'rs-sheet', src: PAGE_URL, alt: '', width: PAGE_W, height: PAGE_H, draggable: 'false' }),
    h('div', { class: 'rs-text' }, h('h1', { text: resume.name }), h('p', { text: resume.location }), ...part('Education', resume.education), ...part('Experience', resume.experience), ...part('Projects', resume.projects),
      h('h2', { text: 'Technical skills' }), list(resume.skills.map((g) => `${g.label}: ${g.items.join(', ')}`)), h('h2', { text: 'Achievements' }), list(resume.achievements)),
    resume.links.map(([label, url, [x, y, w, ht]]) => h('a', { class: 'rs-link', href: url, target: '_blank', rel: 'noopener', title: url.replace(/^(mailto:|https?:\/\/)/, '').replace(/\/$/, ''), 'aria-label': label,
      style: { left: x / 6.12 + '%', top: y / 7.92 + '%', width: w / 6.12 + '%', height: ht / 7.92 + '%' } })));
}

// "Read": the same words as the page, in one column of large text, for screens too narrow for a Letter page.
function buildText() {
  const link = ([label, url]) => h('a', { href: url, target: '_blank', rel: 'noopener', text: label });
  const top = resume.links.filter((l) => l[2][1] < 100), rest = resume.links.filter((l) => l[2][1] >= 100);      // the ones under the name, and the ones beside an entry
  const linksOf = (e) => { const own = rest.filter(([label]) => [e.title, ...(e.bullets || [])].join(' ').toLowerCase().includes(label.split(' ')[0].toLowerCase())); return own.length ? h('p', { class: 'rs-t-links' }, own.map(link)) : null; };
  const part = (title, entries) => [h('h2', { text: title }), ...entries.map((e) => h('section', {}, h('h3', { text: e.title }), e.org ? h('p', { class: 'rs-t-org', text: e.org }) : null,
    e.dates || e.note ? h('p', { class: 'rs-t-when', text: [e.dates, e.note].filter(Boolean).join(' · ') }) : null, e.bullets ? list(e.bullets) : null, linksOf(e)))];
  return h('article', { class: 'rs-t', 'aria-label': 'Résumé' }, h('h1', { text: resume.name }), h('p', { class: 'rs-t-place', text: resume.location }), h('p', { class: 'rs-t-links' }, top.map(link)),
    ...part('Education', resume.education), ...part('Experience', resume.experience), ...part('Projects', resume.projects),
    h('h2', { text: 'Technical skills' }), h('dl', {}, resume.skills.map((g) => [h('dt', { text: g.label }), h('dd', { text: g.items.join(', ') })])), h('h2', { text: 'Achievements' }), list(resume.achievements));
}

export default {
  id: 'resume',
  title: 'My Resume',
  icon: 'resume',
  size: [940, 780],          // opens big: the page is read at close to full size
  minSize: [380, 320],
  single: true,
  resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root);
    const PAD = ctx.isMobile ? 8 : 22;  // grey margin around pages (CSS px, unscaled)
    const TIP = ctx.isMobile ? 'Tap or pinch to zoom, or press Read' : 'Click to zoom, then drag to look around';
    const TIP_IN = ctx.isMobile ? 'Drag to look around, tap to zoom back out' : 'Drag to look around · click to zoom back out';
    let settings = {};
    let zoom = 1; let fit = true; let pages = [];

    // ---- chrome
    const menus = menubar([
      { label: '&File', items: [
        { label: '&Save a Copy...', action: () => save() },
        { label: '&Print...', shortcut: 'Ctrl+P', action: () => print() },
        { sep: true },
        { label: 'E&xit', action: () => ctx.close() },
      ] },
      { label: '&View', items: [
        { label: '&Read as Text', checked: () => reading, action: () => read(!reading) },
        { sep: true },
        { label: 'Zoom &In', shortcut: '+', disabled: () => !reading && scaleNow() >= ZOOMS[ZOOMS.length - 1] - 0.01, action: () => stepZoom(1) },
        { label: 'Zoom &Out', shortcut: '-', action: () => stepZoom(-1) },
        { sep: true },
        { label: '&Fit Width', checked: () => fit, action: () => setFit() },
        { label: '&Actual Size', checked: () => !fit && Math.abs(zoom - 1) < 0.01, action: () => setZoom(1) },
      ] },
      { label: '&Help', items: [
        { label: '&About My Resume', action: () => msgbox(root, { title: 'About My Resume', icon: 'info32', text: 'My Resume, version 1.0\n\nA page viewer for Darsh Soni\'s CV.\nClick the page to zoom, then drag to look around.' }) },
      ] },
    ]);
    const tools = toolbar([
      ctx.isMobile ? { id: 'read', icon: 'doc', label: 'Read', title: 'Read as large text', action: () => read(!reading) } : null,
      { id: 'zoom', icon: 'zoom', label: 'Zoom', action: (e) => { toggleZoom(); if (e.detail) canvas.focus({ preventScroll: true }); } },   // after a mouse click the arrow keys scroll the page
      { id: 'save', icon: 'save', label: 'Save', title: 'Save a PDF copy', action: () => save() },
      { id: 'print', icon: 'print', label: 'Print', action: () => print() },
      '|',
      { id: 'contact', icon: 'contact', label: ctx.isMobile ? 'Contact' : 'Contact Me', title: 'Contact Me', action: () => ctx.openApp('contact') },
    ].filter(Boolean));
    const pagesHost = h('div', { class: 'rs-pages' });
    const stage = h('div', { class: 'rs-stage' }, pagesHost);
    const canvas = h('div', { class: 'rs-canvas', tabindex: '0', role: 'document', 'aria-label': 'Résumé document' }, stage);
    const status = statusbar([{ text: TIP, flex: true }, { text: '', width: 90 }, { text: '', width: 64 }]);
    const text = h('div', { class: 'rs-read', tabindex: '0', hidden: true });
    root.append(menus, tools, canvas, text, status);

    status.parts[1].hidden = ctx.isMobile;         // one page: the hint needs the room

    // ---- the page, or its words in large text
    let reading = false;
    function read(on) {
      if (on === reading) return;
      reading = on;
      if (on && !text.firstChild) text.append(buildText());
      canvas.hidden = on; text.hidden = !on;
      if (tools.btns.read) { tools.btns.read.classList.toggle('pressed', on); tools.btns.read.setAttribute('aria-pressed', String(on)); }
      hint = on ? 'The same words, in large text' : TIP; status.set(0, hint);
      if (on) { status.set(1, ''); status.set(2, ''); text.focus({ preventScroll: true }); } else { layout(); canvas.focus({ preventScroll: true }); }
    }

    // ---- layout / zoom
    const zoomedIn = () => scaleNow() > fitScale() + 0.01;
    let hint = TIP;
    function setHint() { const t = zoomedIn() ? TIP_IN : TIP; if (t !== hint) { hint = t; status.set(0, t); } }
    function scaleNow() { return fit ? fitScale() : zoom; }
    function fitScale() {
      const avail = Math.max(120, canvas.clientWidth - PAD * 2);
      return Math.min(1.6, avail / PAGE_W);
    }
    function layout(anchor) {
      if (reading || !canvas.clientWidth) return;      // no size while the window is minimised: keep the place
      const s = scaleNow();
      const n = Math.max(1, pages.length);
      const pw = PAGE_W * s, ph = (PAGE_H * n + PAD * (n - 1)) * s;
      const sw = Math.max(canvas.clientWidth, pw + PAD * 2);
      const sh = ph + PAD * 2;
      // keep the anchor point (content coords) under the same viewport point
      let ax, ay, vx, vy;
      if (anchor) {
        const prev = stage._s || s;
        const left = parseFloat(pagesHost.style.left) || 0;
        ax = (anchor.x + canvas.scrollLeft - left) / prev; ay = (anchor.y + canvas.scrollTop - PAD) / prev;
        vx = anchor.toX ?? anchor.x; vy = anchor.toY ?? anchor.y;
      }
      stage.style.width = sw + 'px'; stage.style.height = sh + 'px';
      const left = Math.round((sw - pw) / 2);
      pagesHost.style.left = left + 'px'; pagesHost.style.top = PAD + 'px';
      pagesHost.style.transform = `scale(${s})`;
      stage._s = s;
      if (anchor) { canvas.scrollLeft = ax * s + left - vx; canvas.scrollTop = ay * s + PAD - vy; }
      root.classList.toggle('rs-zoomed', zoomedIn());
      setHint();
      status.set(2, Math.round(s * 100) + '%');
      updatePageNo();
    }
    function setFit() { read(false); fit = true; layout(); }
    function setZoom(z, anchor) {
      read(false);
      fit = false; zoom = Math.max(Math.min(ZOOMS[0], fitScale()), Math.min(ZOOMS[ZOOMS.length - 1], z));
      layout(anchor || { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 });
    }
    function stepZoom(dir, anchor) {
      read(false);
      const cur = scaleNow();
      const next = dir > 0 ? ZOOMS.find((z) => z > cur + 0.01) : [...ZOOMS].reverse().find((z) => z < cur - 0.01);
      if (next && !(dir < 0 && next < fitScale() && cur > fitScale())) setZoom(next, anchor); else if (dir < 0 && cur > fitScale()) setFit();
    }
    function toggleZoom(anchor) {
      read(false);
      if (!zoomedIn()) setZoom(Math.max(ctx.isMobile ? 0.95 : 1.25, fitScale() * 1.6), anchor);
      else { fit = true; layout(anchor); }
    }
    function updatePageNo() {
      const s = scaleNow();
      const n = Math.max(1, pages.length);
      const mid = canvas.scrollTop + canvas.clientHeight / 2 - PAD;
      const cur = Math.min(n, Math.max(1, Math.floor(mid / ((PAGE_H + PAD) * s)) + 1));
      status.set(1, `Page ${cur} of ${n}`);
    }

    // ---- click to zoom / drag to pan
    let drag = null, lastTap = -1e9;
    bag.on(canvas, 'pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      if (e.target.closest('a')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sl: canvas.scrollLeft, st: canvas.scrollTop, moved: false, type: e.pointerType, onPage: !!e.target.closest('.rs-page') };
      if (e.pointerType === 'mouse') { canvas.setPointerCapture(e.pointerId); e.preventDefault(); canvas.focus({ preventScroll: true }); }
    });
    bag.on(canvas, 'pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 4) { drag.moved = true; root.classList.add('rs-dragging'); }
      if (drag.moved && drag.type === 'mouse') { canvas.scrollLeft = drag.sl - dx; canvas.scrollTop = drag.st - dy; }
    });
    const end = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const d = drag; drag = null;
      root.classList.remove('rs-dragging');
      if (e.type === 'pointercancel') return;
      if (!d.moved && d.onPage) {
        if (e.timeStamp - lastTap < 350) return;      // the second half of a double click or double tap: stay zoomed
        lastTap = e.timeStamp;
        const r = canvas.getBoundingClientRect();
        toggleZoom({ x: e.clientX - r.left, y: e.clientY - r.top });
      }
    };
    bag.on(canvas, 'pointerup', end);
    bag.on(canvas, 'pointercancel', end);
    // two fingers: zoom around the point between them (one finger pans by itself)
    let pinch = null;
    const two = (e) => { const [a, b] = e.touches, r = canvas.getBoundingClientRect(); return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top }; };
    bag.on(canvas, 'touchstart', (e) => { if (e.touches.length === 2) { drag = null; pinch = { ...two(e), s: scaleNow() }; } }, { passive: true });
    bag.on(canvas, 'touchmove', (e) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const n = two(e);
      setZoom(pinch.s * n.d / pinch.d, { x: pinch.x, y: pinch.y, toX: n.x, toY: n.y });
      pinch.x = n.x; pinch.y = n.y;
    }, { passive: false });
    const lift = () => { if (!pinch) return; pinch = null; drag = null; if (scaleNow() <= fitScale() * 1.04) setFit(); };
    bag.on(canvas, 'touchend', lift); bag.on(canvas, 'touchcancel', lift);
    bag.on(canvas, 'scroll', updatePageNo, { passive: true });
    bag.on(canvas, 'wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      const s = scaleNow() * Math.exp(-Math.max(-22, Math.min(22, e.deltaY * (e.deltaMode ? 20 : 1))) * 0.01);      // a trackpad pinch sends many small steps, a mouse wheel one big one
      setZoom(s, { x: e.clientX - r.left, y: e.clientY - r.top });
    }, { passive: false });
    // Safari reports a trackpad pinch as gesture events
    let gs = 0;
    bag.on(canvas, 'gesturestart', (e) => { e.preventDefault(); gs = pinch ? 0 : scaleNow(); }, { passive: false });
    bag.on(canvas, 'gesturechange', (e) => { e.preventDefault(); if (!gs || pinch) return; const r = canvas.getBoundingClientRect(); setZoom(gs * e.scale, { x: e.clientX - r.left, y: e.clientY - r.top }); }, { passive: false });
    // the window manager gives the keys to the window: pass them on, so that the arrow and page keys scroll at once
    bag.on(root, 'focus', () => (reading ? text : canvas).focus({ preventScroll: true }));
    bag.on(root, 'keydown', (e) => {
      if (e.target.closest('.kx-dlg')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); print(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); getSelection().selectAllChildren(reading ? text : pagesHost.querySelector('.rs-text')); hint = 'All the text is selected, ready to copy'; status.set(0, hint); }      // the résumé, not the whole desktop
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); stepZoom(1); }
      else if (e.key === '-') { e.preventDefault(); stepZoom(-1); }
      else if (e.key === '0') { e.preventDefault(); setFit(); }
    });

    // ---- actions
    function save() {
      const url = settings.resumePdfUrl || PDF_URL;
      const a = h('a', { href: url, download: 'Darsh_Soni_Resume.pdf', target: '_blank', rel: 'noopener', style: { display: 'none' } });
      document.body.append(a); a.click(); a.remove();
      hint = ''; status.set(0, 'Downloading Darsh_Soni_Resume.pdf');
    }
    function print() {
      if (!pages.length) return;
      document.querySelector('.rs-printframe')?.remove();
      const frame = h('iframe', { class: 'rs-printframe', title: 'Print résumé', 'aria-hidden': 'true', tabindex: '-1', style: { position: 'fixed', right: '0', bottom: '0', width: '1px', height: '1px', border: '0', opacity: '0', pointerEvents: 'none' } });
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Darsh Soni - Resume</title><style>@page{size:letter;margin:0}html,body{margin:0;background:#fff}img{display:block;width:100%}</style></head><body><img src="${PAGE_URL}" alt=""></body></html>`;
      frame.srcdoc = html;
      frame.addEventListener('load', () => {
        try {
          const w = frame.contentWindow;
          w.focus();
          w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 100));
          w.print();
          setTimeout(() => frame.isConnected && frame.remove(), 60000);
        } catch (err) { frame.remove(); window.print(); }
      }, { once: true });
      document.body.append(frame);
      hint = ''; status.set(0, 'Sending the résumé to your printer...');
    }

    // ---- build
    let alive = true;
    function render() {
      pagesHost.style.transform = 'none';
      pages = [buildPage()]; pagesHost.replaceChildren(...pages);
      const page = pages[0], sheet = page.querySelector('.rs-sheet');
      if (!sheet.complete) page.classList.add('rs-loading');
      sheet.addEventListener('load', () => page.classList.remove('rs-loading'));
      sheet.addEventListener('error', () => { page.classList.remove('rs-loading'); if (alive) { read(true); status.set(0, 'The page picture did not load. These are the same words.'); } });      // never a blank page
      layout();
    }
    render();
    ctx.site.then((site) => {
      if (!alive) return;
      settings = (site && site.settings) || {};
    }).catch(() => {});

    const ro = new ResizeObserver(() => layout(canvas.scrollTop > 0 ? { x: canvas.clientWidth / 2, y: 0 } : null));      // the line at the top stays there when the window changes size
    ro.observe(canvas);
    bag.push(() => ro.disconnect());

    return {
      unmount() { alive = false; bag.dispose(); },
      onResize() { layout(); },
    };
  },
};
