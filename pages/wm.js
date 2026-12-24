// Darsh XP window manager (core).
// A window = one DOM element placed in 3D by CSS3DRenderer (never re-parented, so iframes never reload)
//          + a thick bevelled WebGL slab drawn in the front layer (with a hole where the DOM face is)
//          + an invisible box in the world that casts the window's shadow onto the grass.
// Layout lives in screen px of the rest camera (integers -> pixel-crisp text); 3D poses are derived from it.

import { APPS } from './apps/index.js';

const RIM = 11;                 // bevel visible around the face; doubles as the resize grip area
const TITLE_H = document.documentElement.classList.contains('dx-mobile') ? 40 : 31, FRAME = 4,      // a fingertip needs 40; same number in style.css
   STATUS_H = 22, TASKBAR_H = 40;
const ZSTEP = 1;                // depth between stacked windows (perspective is compensated per window)
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;

const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t;

export function createWM(stage) {
  const { THREE, CSS3DObject } = stage;
  const wins = [];                     // focus order, last = top
  const internal = new Map();          // core-provided apps (welcome, games folder, error)
  const loaded = new Map();            // id -> Promise<def>
  const pendingSingle = new Map();     // id -> Promise<Win> (single-instance apps being opened)
  const listeners = new Map();
  let cascade = 0, holdN = 0, shieldN = 0, taskRect = null, active = null;

  const holeMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, blending: THREE.NoBlending, depthWrite: true, toneMapped: false });
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const cssCamera = document.querySelector('#css3d > div > div');
  const vw = () => stage.view.w, vh = () => stage.view.h;
  const workH = () => vh() - TASKBAR_H;

  function on(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, new Set()); listeners.get(ev).add(fn); return () => listeners.get(ev).delete(fn); }
  function emit(ev, ...a) { (listeners.get(ev) || []).forEach((f) => { try { f(...a); } catch (e) { console.warn(e); } }); }

  function setShield(on) {
    shieldN = Math.max(0, shieldN + (on ? 1 : -1));
    document.documentElement.classList.toggle('dx-shield', shieldN > 0);
  }
  function hold(on) { holdN = Math.max(0, holdN + (on ? 1 : -1)); stage.setHold(on); setShield(on); }

  // ------------------------------------------------------------------ app loading
  const sheets = new Map();
  function loadCSS(id) {
    if (sheets.has(id)) return sheets.get(id);
    const p = new Promise((res) => {
      const href = new URL(`./apps/${id}.css`, import.meta.url).href;
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = href; l.dataset.app = id;
      const done = () => { clearTimeout(to); res(); };
      const to = setTimeout(done, 2500);
      l.onload = done;
      l.onerror = () => { l.remove(); sheets.delete(id); done(); };
      document.head.appendChild(l);
    });
    sheets.set(id, p);
    return p;
  }
  function loadApp(id) {
    if (internal.has(id)) return Promise.resolve(internal.get(id));
    if (!ID_RE.test(id)) return Promise.reject(new Error(`"${id}" is not a valid program name.`));
    if (!loaded.has(id)) {
      if (APPS.includes(id)) loadCSS(id);      // style sheet and program side by side, not one after the other
      const p = import(new URL(`./apps/${id}.js`, import.meta.url).href).then(async (mod) => {
        const def = mod && mod.default;
        if (!def || typeof def.mount !== 'function') throw new Error(`apps/${id}.js does not export a program.`);
        if (def.css !== false) await loadCSS(id);
        return def;
      });
      p.catch(() => loaded.delete(id)); // allow a retry later
      loaded.set(id, p);
    }
    return loaded.get(id);
  }

  // Fetch a program before it is asked for (the pointer is on its icon, or nothing else is going on), so it opens at once.
  function preload(id) { if (APPS.includes(id)) loadApp(id).catch(() => {}); }
  // The first window ever drawn would freeze the page while the driver builds its shaders: have them built beforehand.
  // (Kept for the life of the page: disposing of these would throw the shaders away again.)
  function warmShaders(renderer, scene, camera) {
    const g = stage.slabGeometry(80, 80), a = stage.slabMaterial(), group = new THREE.Group(), add = (m, geo) => { const x = new THREE.Mesh(geo, m); x.receiveShadow = m !== holeMat; group.add(x); };
    a.transparent = true; add(a, g); add(holeMat, g);
    return renderer.compileAsync(group, camera, scene).catch(() => {});
  }

  // ------------------------------------------------------------------ window
  class Win {
    constructor(def, args, opts = {}) {
      const a = document.activeElement; this.opener = a && a.matches('.label[data-icon]') ? a : null;      // gets the keyboard back at the end
      this.def = def; this.id = def.id; this.args = args;
      this.resizable = def.resizable !== false;
      this.canMax = !def.noMaximize && (def.maximizable ?? this.resizable);
      this.dialog = !!def.dialog;
      this.state = 'normal'; this.shown = true; this.closing = false; this.anim = null;
      this.hasStatus = !!def.statusBar;
      let [cw, ch] = Array.isArray(def.size) ? def.size : [480, 360];
      const [mw, mh] = Array.isArray(def.minSize) ? def.minSize : [Math.min(cw, 240), def.size === 'auto' ? 40 : Math.min(ch, 140)];      // 'auto' is as tall as its words, with no empty strip below
      this.min = { w: Math.max(160, mw + 2 * FRAME), h: TITLE_H + mh + FRAME };
      this.auto = def.size === 'auto';
      this.buildDom(def);
      // three-side objects
      this.cssObj = new CSS3DObject(this.el);
      this.el.style.userSelect = '';
      cssCamera.appendChild(this.el); // its final parent from the start: CSS3DRenderer will never move it
      stage.cssScene.add(this.cssObj);
      this.slabMat = stage.slabMaterial(); this.slabMat.transparent = true;
      this.catchMat = new THREE.ShadowMaterial({ color: 0x0a1430, opacity: 0.30 });
      this.slab = new THREE.Mesh(new THREE.BufferGeometry(), this.slabMat); this.slab.receiveShadow = true; this.slab.renderOrder = 0;
      this.hole = new THREE.Mesh(new THREE.BufferGeometry(), holeMat); this.hole.renderOrder = -1;      // first: the part of the slab behind the face is then never shaded
      this.catcher = new THREE.Mesh(unitPlane, this.catchMat); this.catcher.position.z = 0.5; this.catcher.receiveShadow = true; this.catcher.renderOrder = 2; this.catcher.visible = !!stage.shot;      // catches the 3D cursor's shadow, which only ?shot has
      this.fx = new THREE.Group(); this.fx.add(this.slab, this.hole, this.catcher);
      stage.fxScene.add(this.fx);
      this.proxy = new THREE.Mesh(stage.boxGeo, stage.proxyMat); this.proxy.castShadow = true; this.proxy.layers.set(stage.layers.SHADOW);
      this.sh = new THREE.Group(); this.sh.add(this.proxy);
      stage.scene.add(this.sh);
      this.pose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), s: 1, op: 1 };
      this._at = new THREE.Vector3();
      this.geoW = 0; this.geoH = 0;

      // size + place
      this.mountApp(args);
      if (this.pendingSize) [cw, ch] = this.pendingSize; // ctx.resize() during mount
      let fw = cw + 2 * FRAME, fh = TITLE_H + ch + FRAME + (this.statusEl ? STATUS_H : 0);
      if (this.auto) {
        this.autoW = opts.width || def.width || 600;
        [fw, fh] = this.fitContent();
      }
      const maxW = vw() - 16, maxH = workH() - 8;
      if (stage.mobile && this.dialog) fw = Math.min(fw, vw() - 16);
      fw = Math.min(fw, Math.max(this.min.w, maxW)); fh = Math.min(fh, Math.max(this.min.h, maxH));
      let x, y;
      if (opts.rect) {   // a given place: as large as fits from there, and moved in if even the smallest size does not
        fw = Math.max(this.min.w, Math.min(fw, vw() - opts.rect.x - 16)); fh = Math.max(this.min.h, Math.min(fh, workH() - opts.rect.y - 6));
        x = Math.max(8, Math.min(opts.rect.x, vw() - fw - 16)); y = Math.max(0, Math.min(opts.rect.y, workH() - fh - 6));
      }
      else if (def.position === 'hero') { x = Math.round(vw() / 2 - fw / 2); y = Math.round(vh() / 2 - 70 - fh / 2); }
      else if (this.dialog) { x = Math.round(vw() / 2 - fw / 2); y = Math.round(workH() / 2 - fh / 2 - 20); }
      else {
        const visible = wins.filter((w) => w.shown && !w.dialog && !w.closing).length;
        if (!visible) cascade = 0;
        const off = (cascade++ % 7) * 26;
        x = Math.round((vw() - fw) / 2 - 78 + off); y = Math.round((workH() - fh) / 2 - 52 + off);
      }
      if (this.dialog && !stage.shot) while (wins.some((w) => w.shown && !w.closing && Math.abs(w.rect.x - x) < 20 && Math.abs(w.rect.y - y) < 20) && y + fh + 40 < workH()) { x += 24; y += 24; }      // a second message box does not hide the first
      if (!opts.rect && !this.dialog) { x = Math.max(8, Math.min(x, vw() - fw - 8)); y = Math.max(0, Math.min(y, workH() - fh)); }   // a new window opens fully on screen
      this.rect = { x, y, w: Math.round(fw), h: Math.round(fh) };
      this.clampRect(this.rect);
      this.applySize();
      if ((stage.mobile && !this.dialog) || opts.maximized) this.maximize(true);
      wins.push(this);
      restack();
      // open: fly out of the icon / taskbar / start menu with a slight rotation
      if (opts.instant || stage.shot) { this.applyPose(this.restPose()); }
      else this.animate(this.fromPose(opts), null, 220, easeOut);
      emit('open', this);
      focus(this); takeKeys(this);
    }

    // ---------------- DOM
    buildDom(def) {
      const el = document.createElement('div');
      el.className = `dx-win dx-win-${def.id}` + (this.dialog ? ' dialog' : '') + (this.resizable ? '' : ' fixed');
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', def.title || def.id);
      el.style.padding = RIM + 'px';
      const face = document.createElement('div');
      face.className = 'xpwin dx-face';
      const tb = document.createElement('div');
      tb.className = 'titlebar';
      const ti = document.createElement('span'); ti.className = 'ticon'; ti.appendChild(stage.icon(def.icon || def.id, 18));
      const tt = document.createElement('span'); tt.className = 'title'; tt.textContent = def.title || def.id;
      const caps = document.createElement('div'); caps.className = 'caps';
      const mk = (cls, label, fn) => {
        const b = document.createElement('button'); b.className = 'cap ' + cls; b.setAttribute('aria-label', label); b.title = label;
        b.addEventListener('click', (e) => { e.stopPropagation(); stage.sound.play('click'); fn(); });
        b.addEventListener('pointerdown', (e) => e.stopPropagation());
        caps.appendChild(b); return b;
      };
      if (!def.noMinimize) mk('min', 'Minimise', () => this.minimize());
      if (!def.noMaximize) this.maxBtn = mk('max', 'Maximise', () => this.toggleMax());
      mk('close', 'Close', () => this.close());
      // touch: the whole corner of the title bar belongs to the nearest button
      if (stage.mobile) caps.addEventListener('click', (e) => { if (e.target === caps) [...caps.children].reduce((a, b) => { const d = (x) => { const r = x.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - e.clientX); }; return d(b) < d(a) ? b : a; }).click(); });
      tb.append(ti, tt, caps);
      const client = document.createElement('div'); client.className = 'dx-client';
      const root = document.createElement('div'); root.className = `app-root app-${def.id}`;
      client.appendChild(root);
      root.tabIndex = -1;          // so that the keyboard can be handed to the window itself
      face.append(tb, client);
      el.appendChild(face);
      this.el = el; this.face = face; this.titleEl = tt; this.client = client; this.root = root;
      if (this.hasStatus) this.addStatus();
      // resize grips live on the rim
      if (this.resizable) for (const d of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) {
        const g = document.createElement('div'); g.className = 'dx-grip ' + d; g.dataset.dir = d;
        g.addEventListener('pointerdown', (e) => this.startResize(e, d));
        el.appendChild(g);
      }
      el.addEventListener('pointerdown', () => focus(this), { capture: true });
      // iframe loads (capture: load does not bubble) end the busy cursor early
      el.addEventListener('load', (e) => { if (e.target && e.target.tagName === 'IFRAME') { this.frameLoaded = true; this.onFrameLoad && this.onFrameLoad(); } }, true);
      tb.addEventListener('pointerdown', (e) => this.startDrag(e));
      tb.addEventListener('dblclick', (e) => { if (!e.target.closest('.caps')) this.toggleMax(); });
      el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.ctrlKey && this.dialog) { e.stopPropagation(); this.close(); } });
    }
    addStatus() {
      if (this.statusEl) return;
      const s = document.createElement('div'); s.className = 'xp-statusbar dx-status';
      const t = document.createElement('span'); t.className = 'xp-status-cell'; s.appendChild(t);
      this.face.appendChild(s);
      this.statusEl = s; this.statusText = t;
    }

    mountApp(args) {
      const win = this;
      const ctx = this.ctx = {
        args,
        openApp: (id, a, o) => open(id, a, { fromWin: win, ...(o || {}) }),
        setTitle: (t) => win.setTitle(t),
        close: () => win.close(),
        toggleMaximize: () => win.toggleMax(),
        isMaximized: () => win.state === 'max',
        setStatus: (s) => win.setStatus(s),
        site: stage.site(),
        icon: (key, px = 16) => stage.icon(key, px),
        sound: (name) => stage.sound.play(name),
        isMobile: !!stage.mobile,
        shield: (on) => setShield(!!on),
        // optional extension: ask for a new content size (CSS px); core clamps it to the screen
        resize: (w, h) => win.setContentSize(w, h),
      };
      try {
        const r = this.def.mount(this.root, ctx);
        if (r && typeof r.then === 'function') r.then((x) => { this.inst = x || {}; this.notifyResize(); }, (e) => this.crash(e));
        else this.inst = r || {};
      } catch (e) {
        this.inst = {};
        queueMicrotask(() => this.crash(e));
      }
    }
    crash(e) {
      console.warn(`[darsh-xp] ${this.id} crashed:`, e);
      const title = this.def.title || this.id;
      this.close(true);
      showError(`${title} has encountered a problem and needs to close.`, String((e && e.message) || e || ''));
    }

    setTitle(t) { this.titleEl.textContent = t; this.el.setAttribute('aria-label', t); emit('title', this); }
    get title() { return this.titleEl.textContent; }
    setStatus(text) {
      if (!this.statusEl) {
        this.addStatus();
        if (!this.rect) { /* still mounting: the constructor sizes the window with the bar */ }
        else if (this.state === 'max') this.notifyResize();
        else { this.wish = null; this.rect.h += STATUS_H; this.clampRect(this.rect); this.applySize(); }
      }
      this.statusText.textContent = text == null ? '' : String(text);
    }

    setContentSize(cw, ch) {
      if (!(cw > 0) || !(ch > 0)) return;
      if (!this.rect) { this.pendingSize = [Math.round(cw), Math.round(ch)]; return; }
      if (this.state === 'max') return;
      const w = Math.round(cw + 2 * FRAME), hh = Math.round(TITLE_H + ch + FRAME + (this.statusEl ? STATUS_H : 0));
      const r = this.rect, cx = r.x + r.w / 2; this.wish = null;
      this.rect = this.clampRect({ x: Math.round(cx - w / 2), y: r.y, w, h: hh });
      this.applySize();
    }

    // ---------------- geometry
    contentSize() { return [this.rect.w - 2 * FRAME, this.rect.h - TITLE_H - FRAME - (this.statusEl ? STATUS_H : 0)]; }
    clampRect(r) {
      r.w = Math.max(this.min.w, Math.min(r.w, vw())); r.h = Math.max(this.min.h, Math.min(r.h, workH()));
      r.x = Math.round(Math.min(Math.max(r.x, -(r.w - 90)), vw() - 90));
      r.y = Math.round(Math.min(Math.max(r.y, 0), workH() - TITLE_H));
      return r;
    }
    // a dialog is as tall as its words need at the width it gets
    fitContent() {
      const s = this.face.style; s.height = 'auto'; s.width = Math.min(this.autoW, vw() - 16) + 'px';
      return [this.face.offsetWidth, this.face.offsetHeight];
    }
    // wholly on screen, when the screen is large enough for it
    bringIn(r) { r.x = Math.max(0, Math.min(r.x, vw() - r.w)); r.y = Math.max(0, Math.min(r.y, workH() - r.h)); return r; }
    applySize() {
      const { w, h } = this.rect;
      if (w !== this._dw || h !== this._dh) {
        this.face.style.width = w + 'px';
        this.face.style.height = h + 'px';
        this.el.style.width = (w + 2 * RIM) + 'px';
        this.el.style.height = (h + 2 * RIM) + 'px';
        this._dw = w; this._dh = h;
        this.geoDirty = true;
        this.notifyResize();
      }
      this.updateGeometry();
      if (!this.anim) this.applyPose(this.restPose());
    }
    notifyResize() {
      const [cw, ch] = this.contentSize();
      if (this.inst && typeof this.inst.onResize === 'function') { try { this.inst.onResize(cw, ch); } catch (e) { console.warn(e); } }
    }
    updateGeometry() {
      if (!this.geoDirty) return;
      this.geoDirty = false;
      const { w, h } = this.rect;
      if (w === this.geoW && h === this.geoH) return;
      this.geoW = w; this.geoH = h;
      this.slab.geometry.dispose(); this.slab.geometry = stage.slabGeometry(w, h);
      this.hole.geometry.dispose(); this.hole.geometry = stage.faceGeometry(w, h);
      this.catcher.scale.set(w, h, 1);
      const S = stage.SLAB;
      this.proxy.scale.set(w + 2 * S.bevelS, h + 2 * S.bevelS, stage.SLAB_TOTAL);
      this.proxy.position.set(0, 0, -stage.SLAB_TOTAL / 2 - 0.8);
      stage.markFx(); stage.markShadow();
    }
    z() { return Math.max(0, wins.indexOf(this)) * ZSTEP; }
    // A window on its way out leaves the focus to the next one, which then moves up. It must not come through the one that is still
    // fading: that one goes in front of them all first. Moved along the line of sight, so it looks the same from the chair.
    keepInFront() { if (wins[wins.length - 1] === this) this.moveTo(this.pose, 2 * wins.length * ZSTEP); return this.pose.pos.z; }
    moveTo(p, z) { const eye = stage.rest, k = (eye.z - z) / (eye.z - p.pos.z); p.pos.sub(eye).multiplyScalar(k).add(eye); p.s *= k; return p; }
    restPose(out = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), s: 1, op: 1 }) {
      const z = this.z();
      const { x, y, w, h } = this.rect;
      stage.deskToWorld(x + w / 2, y + h / 2, z, out.pos);
      out.quat.identity(); out.s = stage.desk.scaleAt(z); out.op = 1;
      return out;
    }
    applyPose(p) {
      const P = this.pose;
      if (p !== P) { P.pos.copy(p.pos); P.quat.copy(p.quat); P.s = p.s; P.op = p.op; }
      // Windows lie one unit apart. One that is tilted in flight would cut through its neighbours, so it is brought nearer until its lowest
      // corner is clear of them (again along the line of sight).
      const q = P.quat, dip = P.s * (Math.abs(q.x * q.z - q.w * q.y) * this.rect.w + Math.abs(q.y * q.z + q.w * q.x) * this.rect.h);
      const at = dip > 0.01 ? this.moveTo({ pos: this._at.copy(P.pos), s: P.s }, P.pos.z + dip) : P;
      for (const o of [this.cssObj, this.fx, this.sh]) { o.position.copy(at.pos); o.quaternion.copy(P.quat); o.scale.setScalar(at.s); }
      const op = Math.max(0, Math.min(1, P.op));
      if (op !== this._op) {
        this._op = op;
        this.el.style.opacity = op >= 0.999 ? '' : op.toFixed(3);
        this.slabMat.opacity = op; this.catchMat.opacity = 0.30 * op;
        this.slabMat.depthWrite = op > 0.98;
      }
      stage.markCss(); stage.markFx(); stage.markShadow();
    }
    fromPose(opts) {
      const rest = this.restPose();
      const p = { pos: rest.pos.clone(), quat: new THREE.Quaternion(), s: rest.s, op: 0 };
      const fw = this.rect.w;
      if (opts.from && opts.from.pos) {
        p.pos.copy(opts.from.pos); this.moveTo(p, rest.pos.z);      // over its icon, but in front of the windows already open
        p.s = Math.max(0.05, (opts.from.px || 120) / fw) * rest.s;
        if (opts.from.quat) p.quat.copy(opts.from.quat).slerp(new THREE.Quaternion(), 0.35);
        p.op = 0.15;
      } else if (opts.fromRect) {
        const r = opts.fromRect;
        stage.deskToWorld(r.left + r.width / 2, r.top + r.height / 2, rest.pos.z, p.pos);
        p.s = rest.s * Math.max(0.08, Math.min(0.4, r.width / fw));
        p.quat.setFromEuler(new THREE.Euler(0.35, 0.12, 0));
      } else {
        p.s = rest.s * 0.82;
        p.quat.setFromEuler(new THREE.Euler(0.16, -0.22, 0.02));
      }
      return p;
    }
    // animate from pose `a` to pose `b` (b = null -> the live rest pose, so focus/z changes mid-flight are honoured)
    animate(a, b, dur, ease, done) {
      if (stage.calm) { const to = b || this.restPose(); a = { pos: to.pos, quat: to.quat, s: to.s, op: a.op }; dur = 120; }      // less movement asked for: only fade
      this.anim = { a: { pos: a.pos.clone(), quat: a.quat.clone(), s: a.s, op: a.op }, b, gone: 0, last: 0, grace: 120, dur, ease, done };
      this.applyPose(a);
    }
    tick(now) {
      const A = this.anim;
      if (this.geoDirty) this.updateGeometry();
      if (!A) return;
      // time runs from the first frame on, and one slow frame (the browser drawing what is in a new window) counts as a normal one: no jumps.
      // Only so much is forgiven, or a slow computer would open its windows in slow motion.
      const dt = A.last ? now - A.last : 0; A.last = now; const over = Math.min(A.grace, Math.max(0, dt - 34)); A.grace -= over; A.gone += dt - over;
      const t = Math.min(1, A.gone / A.dur), e = A.ease(t);
      const b = A.b || this.restPose(this._tmp || (this._tmp = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), s: 1, op: 1 }));
      const P = this.pose;
      P.pos.lerpVectors(A.a.pos, b.pos, e);
      P.quat.slerpQuaternions(A.a.quat, b.quat, e);
      P.s = A.a.s + (b.s - A.a.s) * e;
      P.op = A.a.op + (b.op - A.a.op) * Math.min(1, b.op > A.a.op ? t * 4.5 : e * 1.8);      // solid almost at once: two windows showing through each other are hard to look at
      this.applyPose(P);
      if (t >= 1) { this.anim = null; if (!A.b) this.applyPose(this.restPose()); A.done && A.done(); }
    }

    // ---------------- states
    setActive(on) {
      this.el.classList.toggle('inactive', !on);
      if (this.inst) {
        const f = on ? this.inst.onFocus : this.inst.onBlur;
        if (typeof f === 'function') { try { f.call(this.inst); } catch (e) { console.warn(e); } }
      }
    }
    minimize() {
      if (!this.shown || this.closing) return;
      stage.sound.play('minimize');
      this.shown = false;
      const tr = taskRect && taskRect(this);
      const to = this.moveTo(this.restPose(), this.keepInFront());
      if (tr) stage.deskToWorld(tr.left + tr.width / 2, tr.top + tr.height / 2, to.pos.z, to.pos);
      else to.pos.y -= vh() / 2;
      to.s *= Math.max(0.06, (tr ? tr.width : 160) / this.rect.w) * 0.8;
      to.quat.setFromEuler(new THREE.Euler(0.5, 0, 0)); to.op = 0;
      this.el.style.pointerEvents = 'none';
      this.animate(this.pose, to, 150, easeIn, () => {
        this.el.style.visibility = 'hidden'; this.fx.visible = false; this.sh.visible = false;
        stage.markFx(); stage.markShadow();
      });
      emit('state', this);
      if (active === this) { focusTop(); if (active) takeKeys(active); }
    }
    restore() {
      if (this.shown || this.closing) { focus(this); return; }
      stage.sound.play('restore');
      this.shown = true;
      this.el.style.visibility = ''; this.el.style.pointerEvents = 'auto'; this.fx.visible = true; this.sh.visible = true;
      focus(this);      // on top first, then up from the taskbar in front of the others
      const tr = taskRect && taskRect(this);
      const from = this.restPose();
      if (tr) stage.deskToWorld(tr.left + tr.width / 2, tr.top + tr.height / 2, from.pos.z, from.pos);
      from.s *= Math.max(0.06, (tr ? tr.width : 160) / this.rect.w) * 0.8;
      from.quat.setFromEuler(new THREE.Euler(0.5, 0, 0)); from.op = 0;
      this.animate(from, null, 180, easeOut);
      emit('state', this);
      takeKeys(this);
    }
    maximize(instant) {
      if (this.state === 'max' || !this.canMax) return;
      this.restoreRect = { ...(this.wish || this.rect) }; this.wish = null;
      this.state = 'max';
      this.el.classList.add('max');
      if (this.maxBtn) { this.maxBtn.classList.add('restore'); this.maxBtn.setAttribute('aria-label', 'Restore'); this.maxBtn.title = 'Restore'; }
      this.rect = { x: 0, y: 0, w: vw(), h: workH() };
      this.applySize();
      if (!instant) this.pop();
      emit('state', this);
    }
    unmaximize() {
      if (this.state !== 'max') return;
      this.state = 'normal';
      this.el.classList.remove('max');
      if (this.maxBtn) { this.maxBtn.classList.remove('restore'); this.maxBtn.setAttribute('aria-label', 'Maximise'); this.maxBtn.title = 'Maximise'; }
      const r = this.restoreRect || { x: 60, y: 40, w: Math.min(vw() - 120, 640), h: Math.min(workH() - 80, 460) };
      this.rect = this.bringIn(this.clampRect({ ...r }));
      this.applySize();
      this.pop();
      emit('state', this);
    }
    toggleMax() {
      if (!this.canMax) return;
      if (stage.mobile && !this.dialog) return; // phones keep apps maximised
      this.state === 'max' ? this.unmaximize() : this.maximize();
    }
    pop() { const a = this.restPose(); a.s *= 0.985; this.animate(a, null, 110, easeOut); }
    close(silent) {
      if (this.closing) return;
      this.closing = true;
      if (!silent) stage.sound.play('close');
      const to = this.moveTo(this.restPose(), this.keepInFront()); to.s *= 0.94; to.op = 0;
      this.el.style.pointerEvents = 'none';
      const finish = () => this.dispose();
      if (!this.shown || stage.shot) finish(); else this.animate(this.pose, to, 90, easeIn, finish);
      emit('closing', this);
      if (active === this) { active = null; focusTop(this); if (active) takeKeys(active); else if (this.opener && this.opener.isConnected) this.opener.focus({ preventScroll: true }); }
    }
    dispose() {
      if (this.disposed) return;
      this.disposed = true;
      this.anim = null;
      try { this.inst && typeof this.inst.unmount === 'function' && this.inst.unmount(); } catch (e) { console.warn(e); }
      stage.cssScene.remove(this.cssObj); this.el.remove();
      stage.fxScene.remove(this.fx); stage.scene.remove(this.sh);
      this.slab.geometry.dispose(); this.hole.geometry.dispose(); this.slabMat.dispose(); this.catchMat.dispose();
      const i = wins.indexOf(this); if (i >= 0) wins.splice(i, 1);
      this.endGrab && this.endGrab();
      restack();
      emit('close', this);
      stage.markFx(); stage.markShadow(); stage.markCss();
    }

    // ---------------- drag / resize (pointer-captured, integer px)
    startDrag(e) {
      if (e.button !== 0 || e.target.closest('.caps') || this.state === 'max') return;
      e.preventDefault();
      const tb = e.currentTarget;
      tb.setPointerCapture(e.pointerId);
      const sx = e.clientX, sy = e.clientY, r0 = { ...this.rect };
      this.dragging = true; this.wish = null; hold(true);
      document.documentElement.classList.add('dx-dragging');
      const move = (ev) => {
        this.rect.x = Math.round(r0.x + ev.clientX - sx); this.rect.y = Math.round(r0.y + ev.clientY - sy);
        this.clampRect(this.rect);
        if (!this.anim) this.applyPose(this.restPose());
      };
      const up = () => {
        tb.removeEventListener('pointermove', move); tb.removeEventListener('pointerup', up); tb.removeEventListener('pointercancel', up);
        this.dragging = false; this.endGrab = null; hold(false);
        document.documentElement.classList.remove('dx-dragging');
      };
      tb.addEventListener('pointermove', move); tb.addEventListener('pointerup', up); tb.addEventListener('pointercancel', up); this.endGrab = up;
    }
    startResize(e, dir) {
      if (e.button !== 0 || this.state === 'max') return;
      e.preventDefault(); e.stopPropagation();
      focus(this);
      const g = e.currentTarget;
      g.setPointerCapture(e.pointerId);
      const sx = e.clientX, sy = e.clientY, r0 = { ...this.rect };
      this.resizing = true; this.wish = null; hold(true);
      document.documentElement.classList.add('dx-dragging');
      const move = (ev) => {
        const dx = Math.round(ev.clientX - sx), dy = Math.round(ev.clientY - sy);
        let { x, y, w, h } = r0;
        if (dir.includes('e')) w = r0.w + dx;
        if (dir.includes('s')) h = r0.h + dy;
        if (dir.includes('w')) { w = r0.w - dx; }
        if (dir.includes('n')) { h = r0.h - dy; }
        w = Math.max(this.min.w, Math.min(w, vw())); h = Math.max(this.min.h, Math.min(h, workH()));
        if (dir.includes('w')) x = r0.x + (r0.w - w);
        if (dir.includes('n')) { y = r0.y + (r0.h - h); if (y < 0) { h += y; y = 0; } }
        this.rect = { x, y, w, h };
        this.applySize();
      };
      const up = () => {
        g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
        this.resizing = false; this.endGrab = null; hold(false);
        document.documentElement.classList.remove('dx-dragging');
      };
      g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up); this.endGrab = up;
    }
  }

  // ------------------------------------------------------------------ stacking / focus
  function restack() {
    wins.forEach((w) => { if (!w.anim && !w.closing) w.applyPose(w.restPose()); });
    stage.markCss(); stage.markFx(); stage.markShadow();
  }
  function focus(win) {
    if (!win || win.closing) return;
    if (!win.shown) { win.restore(); return; }
    const i = wins.indexOf(win);
    if (i >= 0 && i !== wins.length - 1) { wins.splice(i, 1); wins.push(win); restack(); }
    if (active !== win) {
      const prev = active;
      active = win;
      if (prev && !prev.closing) prev.setActive(false);
      win.setActive(true);
      emit('focus', win);
    }
  }
  // hand the keyboard to a window (unless something in it has it already), so that Tab goes on from there and not from the desktop
  function takeKeys(win) {
    setTimeout(() => { if (active === win && !win.disposed && !win.el.contains(document.activeElement)) win.root.focus({ preventScroll: true }); }, 40);      // after the click that opened it is over
  }
  function focusTop(except) {
    for (let i = wins.length - 1; i >= 0; i--) {
      const w = wins[i];
      if (w !== except && w.shown && !w.closing) { focus(w); return; }
    }
    if (active && (active === except || !active.shown)) { active.setActive(false); }
    active = null;
    emit('focus', null);
  }
  // clicking into an iframe never reaches our pointer handlers: watch for the focus moving into one
  addEventListener('blur', () => setTimeout(() => {
    const a = document.activeElement;
    if (a && a.tagName === 'IFRAME') { const w = wins.find((x) => x.el.contains(a)); if (w) focus(w); }
  }, 0));
  // clicking empty desktop deactivates (XP keeps the title bar blue only on the active window)
  addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('.dx-win, #taskbar, .dx-menu, .dx-popup, .dx-balloon, .dx-screen')) return;
    if (active) { active.setActive(false); active = null; emit('focus', null); }
  });

  stage.onFrame((now) => { for (const w of wins.slice()) w.tick(now); });

  // ------------------------------------------------------------------ public API
  // "working in background" cursor from the request until the program has mounted (min ~700 ms, longer while iframes load)
  let busyN = 0;
  function busyStart() {
    busyN++; document.documentElement.classList.add('dx-busy');
    const t0 = performance.now(); let done = false;
    return (minMs = 700) => {
      if (done) return; done = true;
      setTimeout(() => { busyN = Math.max(0, busyN - 1); if (!busyN) document.documentElement.classList.remove('dx-busy'); }, Math.max(0, minMs - (performance.now() - t0)));
    };
  }
  function whenSettled(win) {
    return new Promise((res) => setTimeout(() => {
      if (!win || win.disposed || !win.root.querySelector('iframe') || win.frameLoaded) return res(700);
      const to = setTimeout(() => res(900), 2500);
      win.onFrameLoad = () => { clearTimeout(to); res(1000); };
    }, 90));
  }
  async function open(id, args, opts = {}) {
    let def;
    const endBusy = busyStart();
    try { def = await loadApp(id); }
    catch (e) {
      endBusy(0);
      console.warn(`[darsh-xp] could not load ${id}:`, e);
      showError(`Darsh XP cannot find '${id}'. Make sure you typed the name correctly, and then try again.`, `apps/${id}.js could not be loaded.`);
      return null;
    }
    if (def.single !== false) {
      const ex = wins.find((w) => w.id === id && !w.closing);
      if (ex) {
        endBusy(350);
        if (args !== undefined) {
          ex.args = args; ex.ctx.args = args;
          if (ex.inst && typeof ex.inst.onArgs === 'function') { try { ex.inst.onArgs(args); } catch (e) { console.warn(e); } }
        }
        if (ex.shown) { focus(ex); takeKeys(ex); } else ex.restore();
        return ex;
      }
      if (pendingSingle.has(id)) { endBusy(350); const p = pendingSingle.get(id); return args === undefined ? p : p.then(() => open(id, args, opts)); }      // asked for something else meanwhile: the last wish counts
    }
    const settle = (w) => { whenSettled(w).then((ms) => endBusy(ms)); return w; };
    if (def.single !== false) {
      // a second request for the same single app in the same tick reuses this one
      const p = Promise.resolve().then(() => settle(create(def, args, opts)));
      pendingSingle.set(id, p);
      p.catch(() => endBusy(0)).finally(() => pendingSingle.delete(id));
      return p;
    }
    try { return settle(create(def, args, opts)); } catch (e) { endBusy(0); throw e; }
  }
  function create(def, args, opts) {
    if (!opts.silent) stage.sound.play('open');
    return new Win(def, args, opts);
  }
  function openInternal(id, opts = {}) { return create(internal.get(id), opts.args, opts); }
  function showError(message, detail) {
    stage.sound.play('error');
    return create(internal.get('error'), { message, detail }, { silent: true });
  }
  function register(def) { internal.set(def.id, def); }
  // build a window face off-screen and measure it (used once to aim the hero cursor at the welcome button)
  function measure(id, sel) {
    const def = internal.get(id);
    const box = document.createElement('div');
    box.className = 'dx-win dialog';
    box.style.cssText = 'position:fixed;left:-10000px;top:0;visibility:hidden;padding:0;';
    const face = document.createElement('div'); face.className = 'xpwin dx-face';
    face.innerHTML = '<div class="titlebar"><span class="ticon"></span><span class="title">x</span><div class="caps"><button class="cap min"></button><button class="cap max"></button><button class="cap close"></button></div></div>';
    const client = document.createElement('div'); client.className = 'dx-client';
    const root = document.createElement('div'); root.className = `app-root app-${id}`;
    client.appendChild(root); face.appendChild(client); box.appendChild(face);
    document.body.appendChild(box);
    const inst = def.mount(root, { args: {}, openApp() {}, setTitle() {}, close() {}, setStatus() {}, site: stage.site(), icon: stage.icon, sound() {}, isMobile: !!stage.mobile, shield() {} });
    face.style.height = 'auto';
    const fr = face.getBoundingClientRect(), er = face.querySelector(sel).getBoundingClientRect();
    const out = { w: face.offsetWidth, h: face.offsetHeight, rect: { left: er.left - fr.left, top: er.top - fr.top, width: er.width, height: er.height } };
    box.remove(); if (inst && inst.unmount) inst.unmount();      // or its listener would keep all of this alive until the pointer first moves
    return out;
  }
  function onViewport() {
    for (const w of wins) {
      if (w.state === 'max') { w.rect = { x: 0, y: 0, w: vw(), h: workH() }; }
      else {
        w.rect = { ...(w.wish || (w.wish = { ...w.rect })) };      // from the place and size it was given, so it gets them back when the browser window grows again
        if (w.auto) { [w.rect.w, w.rect.h] = w.fitContent(); w._dw = 0; }      // other line breaks at another width
        if (stage.mobile) w.rect.x = Math.round((vw() - w.rect.w) / 2);      // a phone turned sideways: still in the middle
        w.bringIn(w.clampRect(w.rect));
      }
      w.applySize();
      if (!w.anim) w.applyPose(w.restPose());
    }
  }
  function closeAll() { for (const w of wins.slice()) { w.close(true); if (!w.disposed) w.dispose(); } }

  return {
    open, preload, warmShaders, openInternal, register, measure, showError, focus(win, keys) { focus(win); if (keys) takeKeys(win); }, closeAll, onViewport, on,
    list: () => wins.filter((w) => !w.closing),
    active: () => active,
    setTaskRect(fn) { taskRect = fn; },
    shield: setShield,
    blocksParallax: () => holdN > 0 || wins.some((w) => w.shown && !w.closing && w.state === 'max'),
    // a settled full-size window hides the whole desktop, so the 3D world behind it need not be drawn
    coversDesktop: () => wins.some((w) => w.shown && !w.closing && !w.anim && w.state === 'max'),
    fxGroups() {
      const vis = wins.filter((w) => w.shown || w.anim);
      vis.sort((a, b) => (a.pose.pos.z - b.pose.pos.z) || (wins.indexOf(a) - wins.indexOf(b)));
      const still = (w) => w.shown && !w.anim, list = vis.filter((w) => w.fx.visible);
      // a window entirely behind another one's face need not be drawn
      const hidden = (w, i) => still(w) && list.some((o, j) => j > i && still(o) && o.rect.x <= w.rect.x - RIM && o.rect.y <= w.rect.y - RIM && o.rect.x + o.rect.w >= w.rect.x + w.rect.w + RIM && o.rect.y + o.rect.h >= w.rect.y + w.rect.h + RIM);
      const drawn = list.filter((w, i) => !hidden(w, i));
      for (const w of list) w.slab.visible = w.hole.visible = drawn.includes(w);      // or its rim would be drawn along with every window above it
      return drawn.map((w) => ({ g: w.fx, box: still(w) && !stage.shot ? { x: w.rect.x, y: vh() - w.rect.y - w.rect.h, w: w.rect.w, h: w.rect.h } : null }));      // y from the bottom, as WebGL counts it
    },
    RIM, TITLE_H, FRAME, TASKBAR_H,
  };
}
