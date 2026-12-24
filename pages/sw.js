// Service worker of the GitHub Pages copy only (darsh.is-a.dev). stamp.mjs fills in the two placeholders at every build.
// The rule that keeps old and new files apart: a file is stored under its content hash and only after its bytes were checked against
// the list of THIS build, and the store is used only for pages of THIS build. After a publish the first page is already the new one.
// Way out: publish a sw.js that holds nothing but these lines (every visitor drops it at the next visit):
//   self.addEventListener('install', () => self.skipWaiting());
//   self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.map((n) => caches.delete(n)))).then(() => self.registration.unregister())));
const BUILD = '19ee29a551be', FILES = {"/apps/about.css":"fa02f808f1b5","/apps/about.js":"84c6976c13c6","/apps/archive.art.js":"a4ecf5f62e65","/apps/archive.css":"5c42c0e867a4","/apps/archive.icon.js":"c17516b358c6","/apps/archive.js":"04a14e61c00f","/apps/arm.css":"51e431fcd186","/apps/arm.icon.js":"df11ac4fbf71","/apps/arm.js":"6ab9422b8a90","/apps/bench.css":"ed363c61bacb","/apps/bench.er.js":"66bac94467bb","/apps/bench.hardware.js":"65040c92c0b4","/apps/bench.icon.js":"e76182235f5f","/apps/bench.js":"7b912bed5423","/apps/bench.kit.js":"af055a2102ce","/apps/bench.research.js":"3e6514eccf3b","/apps/bench.software.js":"11a43328eb33","/apps/blocks.css":"37dd168be5a4","/apps/blocks.icon.js":"a348bcdfe3c5","/apps/blocks.js":"807ccf1c5a7c","/apps/blocks.rules.js":"044605c8e04d","/apps/braille.css":"ebcfa5fb78ff","/apps/braille.icon.js":"98c50cd2a6a1","/apps/braille.js":"faec4f89ceeb","/apps/browser.css":"5bd8f05dc834","/apps/browser.js":"b87b54990343","/apps/contact.css":"95dde126ecca","/apps/contact.js":"a0e95651deab","/apps/flutter.css":"3bdb4573af24","/apps/flutter.icon.js":"5b2c8555591b","/apps/flutter.js":"cc5e68469c82","/apps/flutter.rules.js":"196a34815f8e","/apps/games.kit.css":"bd31ae697d68","/apps/games.kit.js":"220c5f407c0c","/apps/guestbook.css":"2109b39d6bae","/apps/guestbook.icon.js":"1ffac739a853","/apps/guestbook.js":"aab3bca65a2e","/apps/inbox.css":"a0ffd34c1dd8","/apps/inbox.icon.js":"ca7d93825f7a","/apps/inbox.js":"6e0bb0fab498","/apps/index.js":"35153eb2cb16","/apps/media.css":"6210a10cdf58","/apps/media.js":"472cfc24292e","/apps/mines.css":"c29f6f7a1941","/apps/mines.js":"4f21e7c86c85","/apps/music.css":"378e8a56258f","/apps/music.js":"9472d11f5f01","/apps/music.spotify.js":"02cc4d176f3c","/apps/notepad.css":"270c4b13f5c3","/apps/notepad.js":"339324a6b19d","/apps/paint.css":"92af97ddd96e","/apps/paint.js":"bf918814184b","/apps/pinball.css":"3667f64a446e","/apps/pinball.js":"fe364e7dec5a","/apps/projects.css":"ce71f4f229c1","/apps/projects.js":"190e72c653db","/apps/projects.kit.css.js":"8efc4907eddf","/apps/projects.kit.icons.js":"efb9aedbfb77","/apps/projects.kit.js":"315475d35a6c","/apps/recycle.css":"aee8730a642d","/apps/recycle.js":"ce20f108a41b","/apps/resume.css":"27335d868370","/apps/resume.js":"f401a6b843bd","/apps/reversi.css":"dcbfa4a0b425","/apps/reversi.icon.js":"0e3e2512385c","/apps/reversi.js":"d28cd29ada87","/apps/runner.css":"dc5413e4da4d","/apps/runner.icon.js":"0d6132902813","/apps/runner.js":"87e85798cbae","/apps/runner.rules.js":"9ee2a6a24537","/apps/snake.css":"d75258f24c39","/apps/snake.icon.js":"be485b6c85ba","/apps/snake.js":"2e342e61574d","/apps/solitaire.css":"f992f06083e9","/apps/solitaire.js":"f765a4b4d681","/apps/terminal.css":"af990014c631","/apps/terminal.icon.js":"c008c906f93d","/apps/terminal.js":"83672b4b9ce2","/apps/typer.css":"239d355b30ce","/apps/typer.icon.js":"6693c0b7ca03","/apps/typer.js":"b8d2e781dcdc","/data/playlist-snapshot.json":"d4c1c3dd7abc","/data/site.json":"03420002c474","/lib/ask.js":"917aad06418c","/lib/boot.js":"e89f4c6faaa1","/lib/cursors.js":"3f61bcca8238","/lib/icons.js":"2b4c10a42976","/lib/post.js":"422fd85282a6","/lib/profile-data.js":"cfcc928f74fc","/lib/resume-data.js":"38b2d9e5df2b","/lib/site.js":"80c24ab15690","/lib/slim.js":"f2c1d982375f","/lib/sound.js":"8d4dd9befcb7","/main.js":"ecac05d6da12","/playlist.js":"04f0d8001d67","/room/desktop.jpg":"671bb954fea2","/room/opt/a.1ff576a425.avif":"e746c900b5e1","/room/opt/aPhone.16283750ab.avif":"fb37fd87af78","/room/opt/b.230ae282e0.avif":"c3c127e3f82b","/room/opt/bOff.52d6855a78.avif":"4ab638d5c8cd","/room/opt/glb.564414facf.glb":"36c1872f6f96","/room/opt/meta.d18ec62b1e.json":"0b2c0b493157","/room/opt/off.34407ba12c.avif":"ee96c9880b84","/room/radio.js":"46f65ddccdd8","/room/room.js":"45bc41f64697","/shell.js":"c7e2eb2a5cb9","/sprites.js":"9b0a5ecbba91","/style.css":"4c0ebf571d79","/vendor/three-0.187.0/build/three.core.min.js":"60880f0fd017","/vendor/three-0.187.0/build/three.module.min.js":"d73ec33682b3","/vendor/three-0.187.0/examples/jsm/environments/RoomEnvironment.js":"55f466192cc8","/vendor/three-0.187.0/examples/jsm/geometries/RoundedBoxGeometry.js":"c5feab961238","/vendor/three-0.187.0/examples/jsm/libs/draco/draco_decoder.js":"30e4d486fa02","/vendor/three-0.187.0/examples/jsm/libs/draco/draco_decoder.wasm":"c55a594e8ffd","/vendor/three-0.187.0/examples/jsm/libs/draco/draco_wasm_wrapper.js":"e8049906ef3f","/vendor/three-0.187.0/examples/jsm/loaders/DRACOLoader.js":"344684542690","/vendor/three-0.187.0/examples/jsm/loaders/GLTFLoader.js":"532ac726e120","/vendor/three-0.187.0/examples/jsm/postprocessing/EffectComposer.js":"4e079a588615","/vendor/three-0.187.0/examples/jsm/postprocessing/MaskPass.js":"7cd08eee9d5d","/vendor/three-0.187.0/examples/jsm/postprocessing/OutputPass.js":"02e4a261af34","/vendor/three-0.187.0/examples/jsm/postprocessing/Pass.js":"444b409c235e","/vendor/three-0.187.0/examples/jsm/postprocessing/RenderPass.js":"817f6c3cdcd0","/vendor/three-0.187.0/examples/jsm/postprocessing/ShaderPass.js":"e2500a5913b2","/vendor/three-0.187.0/examples/jsm/postprocessing/UnrealBloomPass.js":"ba8f2fcadfa6","/vendor/three-0.187.0/examples/jsm/renderers/CSS3DRenderer.js":"cd1f6bfaff0e","/vendor/three-0.187.0/examples/jsm/shaders/CopyShader.js":"a33057d5ac91","/vendor/three-0.187.0/examples/jsm/shaders/LuminosityHighPassShader.js":"5044f780b6e6","/vendor/three-0.187.0/examples/jsm/shaders/OutputShader.js":"353479f77a8d","/vendor/three-0.187.0/examples/jsm/utils/BufferGeometryUtils.js":"7bda2a8ba836","/vendor/three-0.187.0/examples/jsm/utils/SkeletonUtils.js":"b1632a703206","/wm.js":"3e8784a9954d","/world.js":"535456b196f3","/xp.css":"c21c59f47c25"};                          // FILES: { '/path': 'first 12 hex digits of its sha-256' }
const STORE = 'dx-files', PAGES = 'dx-page-' + BUILD, STALE = 'dx-stale-' + BUILD;
const PAGE = /^\/(index\.html|desk(\.html)?|room\/(index\.html)?)?$/, FIXED = /^\/(room\/opt|vendor)\//;      // FIXED: the name changes with the content
const key = (p) => p + '?' + FILES[p], fresh = (p) => ({ cache: FIXED.test(p) ? 'force-cache' : 'no-cache' });
let stale = caches.has(STALE);                                         // true: a newer build is out, so this worker only passes things on

self.addEventListener('install', (e) => {
  self.skipWaiting();
  // where the browser can do it, films, music and photos do not even wake this worker
  if (e.addRoutes) e.waitUntil(Promise.resolve().then(() => e.addRoutes(['/media/*', '/*.mp4', '/data/photos/*'].map((pathname) => ({ condition: { urlPattern: { pathname } }, source: 'network' })))).catch(() => {}));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('dx-') && ![STORE, PAGES, STALE].includes(n)) await caches.delete(n);
  const c = await caches.open(STORE), now = new Set(Object.keys(FILES).map(key));
  for (const r of await c.keys()) { const u = new URL(r.url); if (!now.has(u.pathname + u.search)) await c.delete(r); }
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET' || q.headers.has('range')) return;
  const u = new URL(q.url); if (u.origin !== self.location.origin) return;
  if (q.mode === 'navigate') { if (PAGE.test(u.pathname)) e.respondWith(page(e, u)); }
  else if (!u.search && Object.hasOwn(FILES, u.pathname)) e.respondWith(file(e, u.pathname));
});

// Pages come from the network (a 304 when nothing changed); the copy is for when there is no network.
// (All fetches here name the address, not e.request: for e.request Chrome may hand over an answer it took from its own cache while this
// worker was starting, "no-cache" or not, and that can be a page or a file of the build before.)
async function page(e, u) {
  const p = u.pathname; let r;
  try { r = await fetch(p + u.search, { cache: 'no-cache' }); } catch (err) { const old = await caches.match(p, { cacheName: PAGES }); if (old) return old; throw err; }
  if (r.redirected) return Response.redirect(r.url);
  if (!r.ok) return r;
  const copy = r.clone(), mine = (await r.clone().text()).includes(`<meta name="build" content="${BUILD}">`);
  if (mine !== !(await stale)) { stale = Promise.resolve(!mine); await (mine ? caches.delete(STALE) : caches.open(STALE)); }
  if (mine) e.waitUntil(caches.open(PAGES).then((c) => c.put(p, copy)).catch(() => {}));
  return r;
}
async function file(e, p) {
  if (await stale) return fetch(p, fresh(p));
  const hit = await caches.match(key(p), { cacheName: STORE }).catch(() => null); if (hit) return hit;
  const r = await fetch(p, fresh(p));
  if (r.status === 200) e.waitUntil(keep(p, r.clone()).catch(() => {}));
  return r;
}
async function keep(p, r) {
  const b = await r.arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b), 0, 6)].map((x) => x.toString(16).padStart(2, '0')).join('');
  if (h !== FILES[p] || await stale) return;                           // not the file this build was made with: never stored
  await (await caches.open(STORE)).put(key(p), new Response(b, { headers: { 'content-type': r.headers.get('content-type') || '' } }));
}
// The page tells what it has loaded before this worker was there; that is taken over from the browser's own cache, one by one.
self.addEventListener('message', (e) => {
  const m = e.data; if (!m || m.build !== BUILD || !Array.isArray(m.files)) return;
  e.waitUntil((async () => {
    const c = await caches.open(STORE);
    for (const p of new Set(m.files)) {
      if (await stale) return;
      if (!Object.hasOwn(FILES, p) || await c.match(key(p))) continue;
      try { const r = await fetch(p, fresh(p)); if (r.status === 200) await keep(p, r); } catch (_) { return; }
    }
  })());
});
