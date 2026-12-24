// Mail ("Contact Me"): compose a message to Darsh. POSTs /api/contact; falls back to a prefilled mailto.
import { h, setupRoot, menubar, toolbar, statusbar, msgbox, balloon } from './projects.kit.js';
import { LINKS } from '../lib/profile-data.js';
import { ICONS, pixelPath } from './archive.art.js';

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;
const MAX = 5000;
const EMAIL = LINKS.find((l) => l.id === 'email').sub;
const SLOW_MS = 6000, GIVE_UP_MS = 30000;

// The unsent message outlives its window: closing it, a reload or a trip to the room must not lose what someone typed.
const DRAFT_KEY = 'dx.mail.draft';
let draft = {};
try { draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY)) || {}; } catch (_) { /* private window: this visit only */ }
function keepDraft(d) { draft = d; try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch (_) { /* */ } }

// Sending also outlives the window. `flight` is the message on its way, `outcome` an answer nobody has seen yet.
let flight = null, outcome = null, view = null;
const holdPage = (e) => { e.preventDefault(); e.returnValue = ''; };
async function post(payload) {
  const stop = new AbortController();
  const t = setTimeout(() => stop.abort(), GIVE_UP_MS);
  addEventListener('beforeunload', holdPage);
  try {
    const r = await fetch('https://darsh-xp.vercel.app/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: stop.signal });
    const res = await r.json().catch(() => null);
    return res && typeof res === 'object' ? res : {};
  } catch (_) { return stop.signal.aborted ? { late: true } : {}; }
  finally { clearTimeout(t); removeEventListener('beforeunload', holdPage); }
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* older browser or no permission */ }
  const back = document.activeElement;
  const ta = h('textarea', { style: { position: 'fixed', top: '0', opacity: '0' } }); ta.value = text;
  document.body.append(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* */ }
  ta.remove(); if (back && back.focus) back.focus({ preventScroll: true });
  return ok;
}

export default {
  id: 'contact',
  title: 'Contact Me',
  icon: 'contact',
  size: [600, 480],
  minSize: [360, 300],
  single: true,
  resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root);
    let settings = {};
    let lastField = null;

    const field = (id, label, input) => h('div', { class: 'ct-row' }, h('label', { class: 'ct-label', for: id, text: label }), input);
    const toName = h('span', { class: 'ct-name', text: 'Darsh Soni' });
    const toMail = h('span', { class: 'ct-mail', text: EMAIL });
    const to = h('div', { class: 'ct-to xp-input', id: 'ct-to', role: 'textbox', 'aria-readonly': 'true', 'aria-label': 'To' },
      h('span', { class: 'ct-chip' }, toName, toMail));
    const copyBtn = h('button', { class: 'xp-btn ct-copy', type: 'button', text: 'Copy', 'aria-label': 'Copy the email address', onclick: () => copyAddress() });
    const from = h('input', { class: 'xp-input', id: 'ct-from', type: 'email', name: 'from', placeholder: 'Your email address', autocomplete: 'email', inputmode: 'email', enterkeyhint: 'next', spellcheck: 'false', maxlength: '254' });
    const subject = h('input', { class: 'xp-input', id: 'ct-subject', type: 'text', name: 'subject', placeholder: 'Subject of your message', enterkeyhint: 'next', maxlength: '150' });
    const message = h('textarea', { class: 'xp-textarea ct-msg', id: 'ct-message', name: 'message', placeholder: 'Write your message here', 'aria-label': 'Message' });
    // honeypot: humans never see or fill this
    const honey = h('input', { class: 'ct-hp', type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true', value: '' });

    const fields = [from, subject, message];
    fields.forEach((f) => bag.on(f, 'focus', () => { lastField = f; }));

    const menus = menubar([
      { label: '&File', items: [
        { label: '&New Message', shortcut: 'Ctrl+N', action: () => newMessage() },
        { label: '&Send Message', shortcut: 'Ctrl+Enter', action: () => send(), disabled: () => !!flight },
        { sep: true },
        { label: '&Close', action: () => ctx.close() },
      ] },
      { label: '&Edit', items: [
        { label: 'Cu&t', shortcut: 'Ctrl+X', action: () => edit('cut') },
        { label: '&Copy', shortcut: 'Ctrl+C', action: () => edit('copy') },
        { label: '&Paste', shortcut: 'Ctrl+V', action: () => edit('paste') },
        { sep: true },
        { label: 'Select &All', shortcut: 'Ctrl+A', action: () => { (lastField || message).focus(); (lastField || message).select(); } },
      ] },
      { label: '&View', items: [
        { label: '&Status Bar', checked: () => !status.hidden, action: () => { status.hidden = !status.hidden; } },
      ] },
      { label: '&Tools', items: [
        { label: '&LinkedIn Profile', action: () => openLinkedIn(), disabled: () => !settings.linkedin },
        { label: 'Send by &Email App Instead', action: () => openMailto(buildMailto()) },
        { sep: true },
        ...LINKS.filter((l) => l.id !== 'email' && l.id !== 'linkedin').map((l) => ({ label: l.label, action: () => window.open(l.url, '_blank', 'noopener') })),
      ] },
      { label: '&Help', items: [
        { label: '&About Mail', action: () => msgbox(root, { title: 'About Mail', icon: 'info32', text: 'Mail, version 1.0\n\nMessages go straight to Darsh\'s inbox.\nDarsh replies by email.' }) },
      ] },
    ]);
    const tools = toolbar([
      { id: 'send', icon: 'send', label: 'Send Message', action: () => send() },
      { id: 'new', icon: 'newmsg', label: 'New Message', action: () => newMessage() },
      '|',
      { id: 'cut', icon: 'cut', title: 'Cut', action: () => edit('cut') },
      { id: 'copy', icon: 'copy', title: 'Copy', action: () => edit('copy') },
      { id: 'paste', icon: 'paste', title: 'Paste', action: () => edit('paste') },
      '|',
      { id: 'linkedin', icon: 'linkedin', title: 'LinkedIn profile', action: () => openLinkedIn() },
    ]);
    // keep focus in the field when clicking cut/copy/paste
    ['cut', 'copy', 'paste'].forEach((k) => bag.on(tools.btns[k], 'pointerdown', (e) => e.preventDefault()));

    const form = h('form', { class: 'ct-form', novalidate: true, autocomplete: 'on' },
      h('div', { class: 'ct-row' }, h('span', { class: 'ct-label', 'aria-hidden': 'true', text: 'To:' }), to, copyBtn),
      field('ct-from', 'From:', from),
      field('ct-subject', 'Subject:', subject),
      h('div', { class: 'ct-body' }, message),
      honey);
    const status = statusbar([{ text: 'Ready', flex: true }, { text: '', width: 120 }]);
    const links = h('nav', { class: 'ct-links', 'aria-label': 'Links' }, LINKS.map((l) => h('a', { class: 'ct-link', href: l.url, title: l.sub, ...(l.id === 'email' ? {} : { target: '_blank', rel: 'noopener' }) },
      h('span', { class: 'ct-link-ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" focusable="false"><path d="${pixelPath(ICONS[l.id])}"/></svg>` }), h('span', { class: 'ct-link-text' }, h('b', { text: l.label }), h('small', { text: l.sub })))));
    root.append(menus, tools, form, links, status);

    const count = () => {
      const n = message.value.length;
      status.set(1, n ? `${n.toLocaleString()} / ${MAX.toLocaleString()}` : '');
      status.parts[1].classList.toggle('ct-over', n > MAX);
    };
    const keep = () => keepDraft({ from: from.value, subject: subject.value, message: message.value });
    bag.on(message, 'input', count);
    fields.forEach((f) => bag.on(f, 'input', () => { keep(); f.classList.remove('invalid'); root.querySelectorAll(':scope > .kx-balloon').forEach((b) => b.kill ? b.kill() : b.remove()); }));
    bag.on(form, 'submit', (e) => { e.preventDefault(); send(); });
    // Enter goes on to the next field, as the key says on a phone
    [[from, subject], [subject, message]].forEach(([f, next]) => bag.on(f, 'keydown', (e) => { if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.isComposing) { e.preventDefault(); next.focus(); } }));
    bag.on(root, 'keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); send(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n' && !e.shiftKey) { e.preventDefault(); newMessage(); }
    });

    function edit(cmd) {
      const f = lastField || message;
      f.focus();
      if (cmd === 'paste') {
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then((t) => {
            const s = f.selectionStart ?? f.value.length, e2 = f.selectionEnd ?? s;
            f.setRangeText(t, s, e2, 'end'); f.dispatchEvent(new Event('input'));
          }).catch(() => status.set(0, 'Use Ctrl+V to paste'));
        } else status.set(0, 'Use Ctrl+V to paste');
        return;
      }
      try { document.execCommand(cmd); } catch (_) { /* */ }
    }
    function openLinkedIn() { if (settings.linkedin) window.open(settings.linkedin, '_blank', 'noopener'); }

    let copyT = 0;
    async function copyAddress() {
      const ok = await copyText(address());
      if (!alive) return;
      if (ok) { copyBtn.textContent = 'Copied'; status.set(0, `Copied ${address()}`); } else { getSelection().selectAllChildren(toMail); status.set(0, 'Press Ctrl+C to copy the address'); }
      clearTimeout(copyT); copyT = setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
    }
    const address = () => settings.contactEmail || EMAIL;
    const asking = () => !!root.querySelector('.kx-modal-shield');      // one question at a time
    function isDirty() { return !!(from.value || subject.value || message.value); }
    async function newMessage() {
      if (flight || asking()) return;
      if (isDirty()) {
        const r = await msgbox(root, { title: 'Mail', icon: 'warn32', text: 'Discard this message and start a new one?', buttons: ['Discard', 'Cancel'], defaultIndex: 1 });
        if (r !== 0) return;
      }
      from.value = ''; subject.value = ''; message.value = '';
      fields.forEach((f) => f.classList.remove('invalid'));
      keep(); count(); status.set(0, 'Ready');
      from.focus();
    }

    function invalid(el, title, text) {
      el.classList.add('invalid');
      el.focus();
      balloon(root, el, { title, text, icon: 'warn32', timeout: 7000 });
      ctx.sound && ctx.sound('error');
    }
    function buildMailto() {
      const subj = subject.value.trim() || 'Hello from your portfolio';
      const body = message.value.trim() + (from.value.trim() ? `\n\n(from ${from.value.trim()})` : '');
      return `mailto:${address()}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    }
    function openMailto(url) {
      const a = h('a', { href: url, style: { display: 'none' } });
      document.body.append(a); a.click(); a.remove();
      status.set(0, 'Opening your email app...');
    }
    /** Not sent: say why, keep the text, and offer the ways that still work. */
    async function trouble(text, { icon = 'warn32', app = true } = {}) {
      const buttons = [...(app ? ['Open Email App'] : []), 'Copy Message', 'OK'];
      const r = buttons[await msgbox(root, { title: 'Mail', icon, text: `${text}\n\nYour text is still here. Darsh's address:\n${address()}`, buttons, defaultIndex: buttons.length - 1 })];
      if (!alive) return;
      if (r === 'Open Email App') openMailto(buildMailto());
      if (r === 'Copy Message') {
        const ok = await copyText(message.value);
        if (!alive) return;
        if (!ok) { message.focus(); message.select(); }
        status.set(0, ok ? 'Message copied' : 'Press Ctrl+C to copy the message');
      }
    }

    let slowT = 0;
    function busy(on) {
      root.classList.toggle('ct-sending', on);
      fields.forEach((f) => { f.readOnly = on; });
      Object.values(tools.btns).forEach((b) => { b.disabled = on; });
      clearTimeout(slowT);
      if (!on) return;
      status.set(0, 'Sending message...');
      slowT = setTimeout(() => status.set(0, 'Still sending. Please keep this page open...'), SLOW_MS);
    }

    async function send() {
      if (flight || asking()) return;
      const f = from.value.trim(); const m = message.value.trim();
      if (!EMAIL_RE.test(f)) return invalid(from, 'Check your email address', 'Type the address Darsh should reply to, like name@company.com.');
      if (m.length < 2) return invalid(message, 'Your message is empty', 'Write a line or two, then press Send Message.');
      if (message.value.length > MAX) return invalid(message, 'Your message is too long', `Please shorten it by ${(message.value.length - MAX).toLocaleString()} characters, or send it from your own email app (Tools menu).`);
      if (!subject.value.trim()) {
        const r = await msgbox(root, { title: 'Mail', icon: 'question32', text: 'This message has no subject.\nSend it anyway?', buttons: ['Send', 'Cancel'], defaultIndex: 0 });
        if (!alive) return;
        if (r !== 0) { subject.focus(); return; }
      }
      flight = post({ from: f, subject: subject.value.trim(), message: message.value, website: honey.value });
      const back = document.activeElement;
      busy(true);
      const res = await flight;
      flight = null;
      outcome = { res, from: f };
      if (res.ok) keepDraft({ from: f });
      if (!view) return void ctx.openApp('contact');      // the window was closed meanwhile: bring the answer back
      view.settle();
      if (alive && back && back.isConnected && document.activeElement === document.body) back.focus({ preventScroll: true });
    }

    function settle() {
      const { res, from: f } = outcome; outcome = null;
      busy(false);
      if (res.ok) {
        subject.value = ''; message.value = ''; count();
        status.set(0, 'Message sent');
        ctx.sound && ctx.sound('ding');
        return void msgbox(root, { title: 'Message sent', icon: 'info32', text: `Thanks! Your message is on its way to Darsh.\nThey'll reply to ${f}.` });
      }
      if (res.mailto) {
        openMailto(res.mailto);
        return void trouble('Your email app should now open with this message ready.\nJust press Send there.', { icon: 'info32', app: false });
      }
      status.set(0, 'Message not sent');
      if (Array.isArray(res.errors) && res.errors.length) return void msgbox(root, { title: 'Mail', icon: 'warn32', text: res.errors.join('\n') });
      if (res.error === 'too_many_messages') return void trouble('That\'s a lot of messages in a short time.\nPlease wait a few minutes, or use your email app.');
      if (res.late) {
        status.set(0, 'No answer from the mail server');
        return void trouble('The mail server took too long to answer, so it is not certain that your message arrived.');
      }
      if (navigator.onLine === false) return void trouble('You seem to be offline, so your message was not sent.\nPress Send Message again when you are back online.', { app: false });
      trouble('The mail server could not be reached, so your message was not sent.\nTry again in a moment, or use your email app.');
    }

    let alive = true;
    ctx.site.then((site) => {
      if (!alive) return;
      settings = (site && site.settings) || {};
      const name = settings.displayName || 'Darsh Soni';
      toName.textContent = name; toMail.textContent = address();
      tools.btns.linkedin.hidden = !settings.linkedin;
    }).catch(() => {});

    from.value = draft.from || ''; subject.value = draft.subject || ''; message.value = draft.message || '';
    if (ctx.args && ctx.args.subject && !subject.value) subject.value = String(ctx.args.subject).slice(0, 150);
    count();
    if (message.value) status.set(0, 'Your unsent message is still here');
    view = { settle };
    if (flight) busy(true); else if (outcome) settle();
    requestAnimationFrame(() => { if (!ctx.isMobile && !asking()) (EMAIL_RE.test(from.value) ? message : from).focus({ preventScroll: true }); });

    return {
      unmount() { alive = false; view = null; clearTimeout(slowT); clearTimeout(copyT); bag.dispose(); },
      onFocus() {},
    };
  },
};
