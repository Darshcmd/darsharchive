// Photo zoom, and buttons that open an app on the desktop around this page.
(function () {
  const inside = parent !== window;
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
    const app = b.dataset.open, arg = b.dataset.arg || '';
    if (inside) parent.postMessage({ dxp: 'open', app, arg }, location.origin);
    else location.href = '/desk?desktop&open=' + encodeURIComponent(app) + (arg ? '&arg=' + encodeURIComponent(arg) : '');
  }));
  // inside a window "/" would throw the whole desktop away: show the project list instead
  if (inside) document.querySelector('.home').addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); parent.postMessage({ dx: 'open', id: 'projects' }, location.origin);
  });
  // YouTube loads only after a click: the page shows a photo at once, and nothing is sent to YouTube before that
  document.querySelectorAll('[data-yt]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.yt + '?autoplay=1&playsinline=1&rel=0'; f.title = a.getAttribute('aria-label').replace(/^Play the /, '');
    f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    a.replaceWith(f); f.focus();
  }));
  const box = document.createElement('dialog');
  box.innerHTML = '<img alt=""><p></p><button class="btn" type="button">Close</button>';
  box.addEventListener('click', () => box.close());
  box.setAttribute('aria-label', 'Larger picture');
  document.body.append(box);
  document.querySelectorAll('[data-zoom]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !box.showModal) return;
    e.preventDefault();
    const im = a.querySelector('img');
    box.querySelector('img').src = a.href; box.querySelector('img').alt = im.alt; box.querySelector('p').textContent = a.nextElementSibling.firstChild.textContent;      // the caption, without its link
    box.showModal();
  }));
})();
