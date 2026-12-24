// The boombox on the shelf. It plays the tapes that are on the computer (My Music), pushed through a small "old radio" chain: narrow band, a little grit, tape wobble, hiss and
// crackle. All of it comes out of the LEFT speaker only, because that is where the radio sits in the room.
const AC = window.AudioContext || window.webkitAudioContext;
// a few milliseconds of silence: played inside the click so Safari lets the same element play real tracks afterwards
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
const HISS = 0.03;

export function createRadio({ say }) {
  let ctx = null, el = null, n = null, tracks = null, loading = null, order = [], at = 0, on = false, fails = 0, level = 1, token = 0;

  function build() {
    ctx = new AC();
    el = new Audio(); el.crossOrigin = 'anonymous'; el.preload = 'auto';
    const src = ctx.createMediaElementSource(el);
    // a small speaker: no bass, no air, a boxy bump in the middle
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 380; hp.Q.value = 0.8;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3100; lp.Q.value = 0.9;
    const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1500; mid.Q.value = 1.1; mid.gain.value = 7;
    // an amplifier pushed slightly too hard
    const drive = ctx.createWaveShaper(); const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(2.4 * x) / Math.tanh(2.4); }
    drive.curve = curve; drive.oversample = '2x';
    // tape wobble: a short delay whose length drifts slowly (wow) and shivers quickly (flutter)
    const wob = ctx.createDelay(0.05); wob.delayTime.value = 0.012;
    const lfo = (hz, depth) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; g.gain.value = depth; o.connect(g).connect(wob.delayTime); o.start(); };
    lfo(0.43, 0.0016); lfo(6.1, 0.00022);
    const music = ctx.createGain(); music.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 5; comp.attack.value = 0.01; comp.release.value = 0.2;
    src.connect(hp).connect(lp).connect(mid).connect(drive).connect(wob).connect(music).connect(comp);
    // hiss and crackle: one looping strip of noise with pops scratched into it
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    for (let k = 0; k < 60; k++) {
      const p = (Math.random() * (len - 400)) | 0, a = 0.5 + Math.random() * 0.5, w = 6 + ((Math.random() * 50) | 0);
      for (let i = 0; i < w; i++) d[p + i] += (Math.random() * 2 - 1) * a * (1 - i / w) * 3;
    }
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 2400; band.Q.value = 0.6;
    const hiss = ctx.createGain(); hiss.gain.value = 0;
    noise.connect(band).connect(hiss).connect(comp); noise.start();
    const master = ctx.createGain(); master.gain.value = 0.9 * level;
    // everything is folded to one channel and wired to the left output only
    const left = ctx.createChannelMerger(2);
    comp.connect(master); master.connect(left, 0, 0); left.connect(ctx.destination);
    n = { music, hiss, band, master };
    const real = () => !!el.src && !el.src.startsWith('data:');      // the silent unlock clip is not a station
    el.addEventListener('ended', () => { if (on && real()) next(); });
    el.addEventListener('error', () => {
      if (!on || !real()) return;
      if (++fails < 5) next(); else { say('The radio lost the signal.'); stop(); }
    });
  }

  function load() {
    if (tracks) return Promise.resolve(tracks);
    loading = loading || fetch('/media/music/tracks.json').then((r) => (r.ok ? r.json() : null))
      .then((j) => ((j && j.tracks) || []).filter((t) => t && typeof t.src === 'string'))
      .catch(() => []);
    return loading.then((list) => {
      if (!list.length) { loading = null; return list; }      // nothing this time: ask again on the next click
      tracks = list;
      order = tracks.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
      return tracks;
    });
  }

  // the sound of turning the dial: a burst of static that sweeps, then settles into the station
  function tune(secs) {
    const t = ctx.currentTime;
    n.music.gain.cancelScheduledValues(t); n.music.gain.setTargetAtTime(0, t, 0.03);
    n.hiss.gain.cancelScheduledValues(t); n.hiss.gain.setValueAtTime(Math.max(n.hiss.gain.value, 0.0001), t);
    n.hiss.gain.linearRampToValueAtTime(0.42, t + 0.06); n.hiss.gain.setTargetAtTime(HISS, t + secs, 0.12);
    n.band.frequency.cancelScheduledValues(t); n.band.frequency.setValueAtTime(700, t);
    n.band.frequency.exponentialRampToValueAtTime(4200, t + secs * 0.6); n.band.frequency.exponentialRampToValueAtTime(2400, t + secs + 0.2);
    n.music.gain.setTargetAtTime(1, t + secs * 0.8, 0.18);
  }

  function next() {
    if (!on || !tracks || !tracks.length) return;
    const mine = ++token, tr = tracks[order[at++ % order.length]];
    tune(0.55);
    setTimeout(() => {
      if (!on || mine !== token) return;
      el.src = tr.src;
      const p = el.play();
      if (p && p.then) p.then(() => { fails = 0; }).catch(() => { if (!on || mine !== token) return; if (++fails < 5) next(); else { say('The radio lost the signal.'); stop(); } });
      say(`On the radio: ${tr.title}`);
    }, 380);
  }

  function start() {
    if (!AC) { say('This browser cannot play the radio.'); return false; }
    if (!ctx) build();
    on = true; fails = 0;
    ctx.resume().catch(() => {});
    try { el.src = SILENT; const p = el.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
    n.master.gain.setTargetAtTime(0.9 * level, ctx.currentTime, 0.05);
    tune(0.9);                                    // static straight away, so the click answers at once
    load().then((list) => {
      if (!on) return;
      if (!list.length) { say('No signal on the radio. The tapes are on the computer.'); stop(); return; }
      next();
    });
    return true;
  }

  function stop() {
    if (!ctx) { on = false; return; }
    on = false; token++;
    const t = ctx.currentTime;
    n.music.gain.cancelScheduledValues(t); n.music.gain.setTargetAtTime(0, t, 0.06);
    n.hiss.gain.cancelScheduledValues(t); n.hiss.gain.setTargetAtTime(0, t, 0.06);
    setTimeout(() => { if (!on) { try { el.pause(); } catch (_) {} ctx.suspend().catch(() => {}); } }, 320);      // switched off, it costs nothing
  }

  return {
    get on() { return on; },
    toggle() { if (on) { stop(); return false; } return start(); },
    stop,
    // how loud the radio is from where you are standing (quieter once you lean into the monitor)
    duck(k) { level = k; if (ctx && n) n.master.gain.setTargetAtTime(0.9 * k, ctx.currentTime, 0.25); },
    warm() { load().catch(() => {}); },
    get state() { return { on, ctx: ctx ? ctx.state : null, time: el ? el.currentTime : 0, paused: el ? el.paused : true, track: el && el.src && !el.src.startsWith('data:') ? el.src.slice(0, 48) : '', stations: tracks ? tracks.length : 0, fails }; },   // for tests
  };
}
