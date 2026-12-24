// Darsh XP spike — procedural world: sky, cumulus clouds, rolling hill, instanced grass.
import * as THREE from 'three';

// ------------------------------------------------------------------ util
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Three's ACES fit, in JS, so unlit colours (sky, clouds) can be authored in display sRGB.
function acesJS(r, g, b, exposure) {
  const e = exposure / 0.6; r *= e; g *= e; b *= e;
  const i0 = 0.59719 * r + 0.35458 * g + 0.04823 * b;
  const i1 = 0.07600 * r + 0.90834 * g + 0.01566 * b;
  const i2 = 0.02840 * r + 0.13383 * g + 0.83777 * b;
  const f = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
  const a0 = f(i0), a1 = f(i1), a2 = f(i2);
  const cl = (v) => Math.min(1, Math.max(0, v));
  return [cl(1.60475 * a0 - 0.53108 * a1 - 0.07367 * a2), cl(-0.10208 * a0 + 1.10813 * a1 - 0.00605 * a2), cl(-0.00327 * a0 - 0.07276 * a1 + 1.07602 * a2)];
}
// display sRGB hex -> scene-linear colour that lands on that hex after ACES
export function preTone(hex, exposure = 1) {
  const t = new THREE.Color(hex); // linear
  const target = [t.r, t.g, t.b];
  let x = [...target].map((v) => Math.max(v, 1e-4));
  for (let it = 0; it < 80; it++) {
    const y = acesJS(x[0], x[1], x[2], exposure);
    for (let k = 0; k < 3; k++) x[k] = Math.max(1e-5, x[k] * Math.pow(Math.max(target[k], 1e-5) / Math.max(y[k], 1e-5), 0.7));
  }
  return new THREE.Color(x[0], x[1], x[2]);
}

// ------------------------------------------------------------------ terrain height (world units = CSS px at the desktop plane)
export const GROUND0 = -262;
export function groundY(x, z) {
  const d = -z;
  let h = 300 * smooth(-900, 5400, d);
  h += -Math.tanh(x / 3200) * 120 * smooth(-500, 5000, d);
  h += 14 * Math.sin(x * 0.0017 + d * 0.0009) + 9 * Math.sin(x * 0.0043 - d * 0.0021 + 1.3);
  const over = Math.max(0, d - 5600); h -= over * over * 0.00009;
  return GROUND0 + h;
}

// GLSL noise shared by terrain + grass so patches line up exactly
export const NOISE_GLSL = /* glsl */`
float dx_hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float dx_noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(dx_hash12(i), dx_hash12(i+vec2(1,0)), u.x), mix(dx_hash12(i+vec2(0,1)), dx_hash12(i+vec2(1,1)), u.x), u.y); }
float dx_fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<5;i++){ s += a*dx_noise(p); p = p*2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
uniform vec3 uG1; uniform vec3 uG2; uniform vec3 uG3; uniform vec3 uG4;
vec3 dx_grass(vec2 p){
  float n1 = dx_fbm(p*0.00105 + vec2(3.7, 1.1));
  float n2 = dx_fbm(p*0.0039 + vec2(7.3, 2.9));
  float n4 = dx_fbm(p*0.0021 + vec2(3.1, 8.4));
  vec3 c = mix(uG1, uG2, smoothstep(0.28, 0.60, n1));
  c = mix(c, uG3, smoothstep(0.52, 0.80, n2) * 0.65);
  c = mix(c, uG4, smoothstep(0.60, 0.86, n4) * 0.42);
  c *= mix(0.80, 1.06, smoothstep(0.25, 0.7, n2));
  return c;
}
`;

export function grassUniforms() {
  return {
    uG1: { value: new THREE.Color('#25681a') },
    uG2: { value: new THREE.Color('#4a9f22') },
    uG3: { value: new THREE.Color('#6fc032') },
    uG4: { value: new THREE.Color('#a8c93e') },
    uTime: { value: 0 }, uTint: { value: null },
  };
}

// ------------------------------------------------------------------ sky dome
export function makeSky(exposure) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: preTone('#1d5ccf', exposure) },
      uMid: { value: preTone('#3f86e6', exposure) },
      uLow: { value: preTone('#86b8ef', exposure) },
      uHor: { value: preTone('#cfe3f6', exposure) },
      uGround: { value: preTone('#6f9a55', exposure) },
      uSun: { value: new THREE.Vector3(-0.55, 0.55, 0.62).normalize() },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){ vDir = normalize((modelMatrix * vec4(position,1.0)).xyz - cameraPosition);
        vec4 p = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }`,      // a hair in front of the far edge, so rounding never cuts it off
    fragmentShader: /* glsl */`
      uniform vec3 uTop, uMid, uLow, uHor, uGround, uSun; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); float e = d.y;
        vec3 c = mix(uHor, uLow, smoothstep(0.0, 0.035, e));
        c = mix(c, uMid, smoothstep(0.03, 0.13, e));
        c = mix(c, uTop, smoothstep(0.12, 0.36, e));
        float s = max(0.0, dot(d, uSun));
        c *= 1.0 + 0.10 * pow(s, 6.0);
        if (e < 0.0) c = mix(uHor, uGround, smoothstep(0.0, -0.08, e));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(60000, 48, 24), mat);
  sky.renderOrder = 10;      // last of the solid things: only where nothing else was drawn
  sky.frustumCulled = false;
  return sky;
}

// Env scene for PMREM (sky above, grass below) so plastic picks up a believable outdoor reflection
export function makeEnvScene() {
  const s = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `varying vec3 vP; void main(){ vec3 d = normalize(vP); float e = d.y;
      vec3 sky = mix(vec3(0.62,0.78,1.0)*1.25, vec3(0.10,0.28,0.85), smoothstep(0.0,0.7,e));
      vec3 gr = mix(vec3(0.30,0.45,0.18), vec3(0.06,0.20,0.03), smoothstep(0.0,-0.4,e));
      vec3 c = e > 0.0 ? sky : gr;
      float sun = pow(max(0.0, dot(d, normalize(vec3(-0.5,0.62,0.6)))), 64.0);
      c += vec3(1.2,1.1,0.95)*sun;
      gl_FragColor = vec4(c,1.0);} `,
  });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), mat));
  return s;
}

// ------------------------------------------------------------------ clouds: puff-sphere impostors with fbm erosion
const CLOUD_VS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;      // fills the picture it is painted into
const CLOUD_FS = /* glsl */`
  varying vec2 vUv;
  uniform vec3 uPuffs[48]; uniform int uCount; uniform float uAspect, uSeed, uBase, uOpacity, uHaze, uTime, uSoft, uStretch;
  uniform vec3 uSun, uLit, uShade, uHazeCol;
  float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
    return mix(mix(h12(i),h12(i+vec2(1,0)),u.x), mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),u.x), u.y); }
  float fbm(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.07+vec2(5.3,1.7); a*=0.5;} return s; }
  // union of puff spheres; coverage + a blended (soft-crease) surface normal
  float puffs(vec2 q, out vec3 n){
    float cov = 0.0; vec3 acc = vec3(0.0); float wsum = 0.0;
    for (int i = 0; i < 48; i++) {
      if (i >= uCount) break;
      vec3 c = uPuffs[i]; vec2 d = q - c.xy; float k = 1.0 - dot(d,d)/(c.z*c.z);
      if (k > 0.0) {
        float h = c.z * sqrt(k);
        float wgt = pow(h, 6.0) + 1e-6;
        acc += vec3(d / c.z, sqrt(k)) * wgt; wsum += wgt;
        cov = max(cov, k);
      }
    }
    n = wsum > 0.0 ? normalize(acc / wsum) : vec3(0.0, 0.0, 1.0);
    return cov;
  }
  float dens(vec2 q, vec2 sp, out vec3 n){
    float base = smoothstep(uBase - 0.02, uBase + 0.22, q.y);
    float c = puffs(vec2(q.x / uStretch, q.y), n) * base;
    if (c <= 0.0) return -0.09;      // no puff here: the detail below would be multiplied by zero
    float det = fbm(sp * 4.0);
    float det2 = fbm(sp * 9.0 + 3.0);
    return c * (0.50 + 0.95 * det) - 0.09 + (det2 - 0.5) * 0.22 * c;
  }
  float billow(vec2 p){ return abs(vn(p) * 2.0 - 1.0); }
  void main(){
    vec2 p = (vUv*2.0-1.0) * vec2(uAspect, 1.0);
    vec2 sp = p + vec2(uSeed*13.1, uSeed*7.7);
    vec2 w = vec2(fbm(sp*1.7), fbm(sp*1.7 + 9.2)) - 0.5;
    vec2 q = p + w * 0.22;
    vec3 n;
    float d0 = dens(q, sp, n);
    float a = smoothstep(-0.02 - 0.04 * uSoft, 0.62 + 0.3 * uSoft, d0);
    vec2 e = abs(vUv * 2.0 - 1.0);
    a *= smoothstep(1.0, 0.86, e.x) * smoothstep(1.0, 0.80, e.y);
    if (a < 0.002) { gl_FragColor = vec4(0.0); return; }
    // self-shadow: how much cloud lies toward the sun (screen-space march, 3 taps)
    vec2 s2 = normalize(uSun.xy);
    vec3 nd;
    float occ = 0.0;
    occ += max(0.0, dens(q + s2 * 0.07, sp + s2 * 0.07, nd));
    occ += max(0.0, dens(q + s2 * 0.16, sp + s2 * 0.16, nd)) * 0.8;
    occ += max(0.0, dens(q + s2 * 0.30, sp + s2 * 0.30, nd)) * 0.6;
    float self = exp(-occ * 1.15);
    vec2 bp = sp * 6.0; float e0 = 0.02;
    float b0 = billow(bp) + 0.5 * billow(bp * 2.3);
    vec2 bg = vec2(billow(bp + vec2(e0, 0.0)) + 0.5 * billow((bp + vec2(e0, 0.0)) * 2.3) - b0,
                   billow(bp + vec2(0.0, e0)) + 0.5 * billow((bp + vec2(0.0, e0)) * 2.3) - b0) / e0;
    vec3 nn = normalize(n + vec3(-bg * 0.035, 0.0));
    float lam = clamp(dot(nn, uSun) * 0.5 + 0.5, 0.0, 1.0);
    float light = clamp(lam * 0.78 + self * 0.42 - 0.12 - (1.0 - b0) * 0.07, 0.0, 1.0);
    float under = smoothstep(uBase - 0.05, uBase + 0.85, q.y);           // flat, greyer underside
    vec3 col = mix(uShade, uLit, light);
    col *= mix(0.84, 1.0, under);
    // silver lining where it thins out on the sun side
    col += uLit * 0.12 * (1.0 - smoothstep(0.02, 0.25, d0)) * lam;
    col = mix(col, uHazeCol, uHaze);
    a *= uOpacity; gl_FragColor = vec4(col * a, a);      // colour already multiplied by how solid it is, so its picture can be stretched cleanly
  }`;

export function makeCloud({ seed, aspect: quadAspect = 2.2, puffs = 14, haze = 0, opacity = 1, exposure = 1, tower = 0.5, lobes = true, soft = 0, stretch = 1 }) {
  const rng = mulberry32(seed * 9973 + 17);
  const aspect = quadAspect / stretch; // puffs live in x-compressed space
  const base = -0.66;
  const P = [];
  const span = aspect * 0.80;
  const nb = Math.max(Math.round(puffs * 0.40), Math.ceil(span * 2 / 0.40));
  for (let i = 0; i < nb; i++) {
    const t = (i + 0.5) / nb * 2 - 1;
    const r = 0.17 + rng() * 0.12 + (1 - Math.abs(t)) * 0.10;
    P.push(new THREE.Vector3(t * span + (rng() - 0.5) * 0.14, base + r * 0.55, r));
  }
  const peak = (rng() - 0.5) * aspect * 0.5;
  for (let i = 0; i < puffs - Math.round(puffs * 0.40); i++) {
    const t = (rng() * 2 - 1);
    const x = peak * (1 - Math.abs(t)) + t * aspect * 0.62;
    const dome = Math.max(0, 1 - Math.pow((x - peak) / (aspect * 0.78), 2));
    const r = 0.14 + (0.22 + 0.22 * tower) * dome * (0.55 + 0.45 * rng());
    const y = base + 0.12 + dome * (0.20 + (0.30 + 0.25 * tower) * rng());
    P.push(new THREE.Vector3(x, Math.min(y, 0.96 - r), r));
  }
  // cauliflower: smaller lobes riding on the upper surface of the big puffs
  const main = P.slice();
  main.sort((a, b) => b.z - a.z);
  for (const m of (lobes ? main : [])) {
    if (P.length >= 46) break;
    const nsub = m.z > 0.3 ? 3 : 2;
    for (let j = 0; j < nsub && P.length < 46; j++) {
      const ang = Math.PI * (0.15 + 0.7 * ((j + rng() * 0.8) / nsub));
      const rr = m.z * (0.34 + rng() * 0.16);
      const dist = m.z * (0.78 + rng() * 0.12);
      const x = m.x + Math.cos(ang) * dist, y = m.y + Math.sin(ang) * dist;
      if (Math.abs(x) + rr < aspect * 0.95 && y + rr < 0.95) P.push(new THREE.Vector3(x, y, rr));
    }
  }
  const count = P.length;
  while (P.length < 48) P.push(new THREE.Vector3(0, 0, 0.0001));
  const paint = new THREE.ShaderMaterial({
    blending: THREE.NoBlending, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      uPuffs: { value: P }, uCount: { value: count }, uAspect: { value: quadAspect }, uSeed: { value: seed * 0.37 },
      uBase: { value: base }, uOpacity: { value: opacity }, uHaze: { value: haze }, uTime: { value: 0 }, uSoft: { value: soft }, uStretch: { value: stretch },
      uSun: { value: new THREE.Vector3(-0.45, 0.62, 0.65).normalize() },
      uLit: { value: preTone('#f6f8fb', exposure) },
      uShade: { value: preTone('#8499bd', exposure) },
      uHazeCol: { value: preTone('#d6e6f6', exposure) },
    },
    vertexShader: CLOUD_VS, fragmentShader: CLOUD_FS,
  });
  const mat = new THREE.ShaderMaterial({
    transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false, uniforms: { uMap: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; void main(){ gl_FragColor = texture2D(uMap, vUv); if (gl_FragColor.a < 0.002) discard; }',
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * quadAspect, 2), mat);
  m.frustumCulled = false; m.userData.paint = paint; m.userData.aspect = quadAspect;
  return m;
}
// Paint a cloud into its own picture, `wide` pixels across. Working it out takes a few hundred sums per pixel; showing the picture takes one.
const easel = new THREE.Scene(), eye = new THREE.Camera(), canvas = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); canvas.frustumCulled = false; easel.add(canvas); canvas.geometry.deleteAttribute('normal');
export function paintCloud(renderer, m, wide) {
  const u = m.material.uniforms.uMap, w = Math.min(2048, Math.max(64, Math.round(wide))), h = Math.round(w / m.userData.aspect), was = renderer.getRenderTarget();
  const to = m.userData.picture ||= new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); to.setSize(w, h); u.value = to.texture;
  canvas.material = m.userData.paint; renderer.setRenderTarget(to); renderer.render(easel, eye); renderer.setRenderTarget(was);
}

// ------------------------------------------------------------------ terrain
// The card has the array now: no second copy. transfer(0) gives the memory back at once, not when the browser gets round to it.
const drop = (a) => { a.buffer.transfer?.(0); };
function letGo() { drop(this.array); this.array = null; }
export function makeTerrain(uniforms) {
  const NX = 420, NZ = 300;
  const xs = 30000, z0 = 1500, zspan = 17000;
  const pos = new Float32Array((NX + 1) * (NZ + 1) * 3);
  let k = 0;
  const across = Array.from({ length: NX + 1 }, (_, i) => { const v = i / NX * 2 - 1; return Math.sign(v) * Math.pow(Math.abs(v), 1.6) * xs / 2; });      // the same for every row
  for (let j = 0; j <= NZ; j++) {
    const u = j / NZ;
    const z = z0 - zspan * Math.pow(u, 1.9);
    for (let i = 0; i <= NX; i++) {
      const x = across[i];
      pos[k++] = x; pos[k++] = groundY(x, z); pos[k++] = z;
    }
  }
  const idx = new Uint32Array(NX * NZ * 6), nrm = new Float32Array(pos.length);
  let t = 0;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + (NX + 1), d = c + 1;
    idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d;
  }
  // smooth normals: every triangle adds its own to its three corners (what computeVertexNormals does, on plain numbers)
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const cx = pos[c] - pos[b], cy = pos[c + 1] - pos[b + 1], cz = pos[c + 2] - pos[b + 2], ax = pos[a] - pos[b], ay = pos[a + 1] - pos[b + 1], az = pos[a + 2] - pos[b + 2];
    const x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax;
    nrm[a] += x; nrm[a + 1] += y; nrm[a + 2] += z; nrm[b] += x; nrm[b + 1] += y; nrm[b + 2] += z; nrm[c] += x; nrm[c + 1] += y; nrm[c + 2] += z;
  }
  for (let i = 0; i < nrm.length; i += 3) { const l = 1 / (Math.sqrt(nrm[i] * nrm[i] + nrm[i + 1] * nrm[i + 1] + nrm[i + 2] * nrm[i + 2]) || 1); nrm[i] *= l; nrm[i + 1] *= l; nrm[i + 2] *= l; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).onUpload(letGo));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3).onUpload(letGo));
  g.setIndex(new THREE.BufferAttribute(idx, 1).onUpload(letGo)); g.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDxW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvDxW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDxW;\n' + NOISE_GLSL)
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        {
          vec3 gc = dx_grass(vDxW.xz);
          float dist = length(vDxW - cameraPosition);
          float fine = dx_noise(vDxW.xz * 0.21) * 0.6 + dx_noise(vDxW.xz * 0.07) * 0.4;
          float fw = clamp(1.0 - dist / 5000.0, 0.0, 1.0);
          gc *= mix(1.0, 0.70 + 0.55 * fine, fw);
          // under the blades the ground is the shaded base of the turf; far away it IS the turf
          gc *= mix(0.50, 0.98, smoothstep(900.0, 5200.0, dist));
          diffuseColor.rgb = gc;
        }`);
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  return mesh;
}

// ------------------------------------------------------------------ grass blades
// Where a blade stands decides its tint, and blades do not walk: the graphics card works the four mixing amounts out once and keeps
// them in a small picture, one pixel per blade (before, it did fifteen layers of noise for every corner of every blade, every frame).
const TINT_WIDE = 512;
export const tintPaint = new THREE.ShaderMaterial({
  blending: THREE.NoBlending, depthTest: false, depthWrite: false, uniforms: { uHigh: { value: 1 } },
  vertexShader: NOISE_GLSL.replace(/uniform vec3 uG1;[^]*$/, '') + `attribute vec3 aAt; uniform float uHigh; varying vec4 vT;
    void main(){
      vec2 p = aAt.xz; float n1 = dx_fbm(p*0.00105 + vec2(3.7, 1.1)), n2 = dx_fbm(p*0.0039 + vec2(7.3, 2.9)), n4 = dx_fbm(p*0.0021 + vec2(3.1, 8.4));
      vT = vec4(smoothstep(0.28, 0.60, n1), smoothstep(0.52, 0.80, n2) * 0.65, smoothstep(0.60, 0.86, n4) * 0.42, mix(0.80, 1.06, smoothstep(0.25, 0.7, n2)));
      gl_Position = vec4((vec2(gl_InstanceID % ${TINT_WIDE}, gl_InstanceID / ${TINT_WIDE}) + 0.5) / vec2(${TINT_WIDE}.0, uHigh) * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = 1.0;
    }`,
  fragmentShader: 'varying vec4 vT; void main(){ gl_FragColor = vT; }',
});
export function paintTints(renderer, grass, uniforms) {
  const n = grass.count, high = Math.ceil(n / TINT_WIDE), to = new THREE.WebGLRenderTarget(TINT_WIDE, high, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); geo.setAttribute('aAt', grass.at); geo.instanceCount = n;
  const dots = new THREE.Points(geo, tintPaint), s = new THREE.Scene(), was = renderer.getRenderTarget(); dots.frustumCulled = false; s.add(dots); tintPaint.uniforms.uHigh.value = high;
  renderer.setRenderTarget(to); renderer.render(s, eye); renderer.setRenderTarget(was); uniforms.uTint.value?.renderTarget?.dispose(); uniforms.uTint.value = to.texture;
}
// The graphics card keeps every corner it is sent until the picture is done, and there are two and a half million of them: at 19 numbers
// each that alone was some 300 MB of its memory. So a corner carries only what cannot be worked out again (10 numbers): its place, how
// far up the blade it is, its place in the shadow, and two packed numbers for the blade's direction and tint. The rest is done per pixel,
// with the same sums. A blade itself is 28 bytes: where it stands, how it is turned (a quaternion), width, height and shade.
const swap = (s, pairs) => { for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error('shader piece not found: ' + a); s = s.replaceAll(a, b); } return s; };
const WIDE = 16, TALL = 128, BRIGHT = 2;       // the ranges of the packed numbers
const ROWS = [0, 0.33, 0.62, 0.84];
function bladeGeometry() {
  // 3 quads + tip triangle, unit height, unit base width, gentle forward curve
  const pos = [], nrm = [], idx = [];
  const n = new THREE.Vector3(0, 1, 0.28).normalize();
  ROWS.forEach((t) => {
    const w = 0.5 * Math.pow(1 - t, 0.85);
    const z = 0.32 * t * t;
    pos.push(-w, t, z, w, t, z);
    nrm.push(n.x, n.y, n.z, n.x, n.y, n.z);
  });
  pos.push(0.02, 1.0, 0.32); nrm.push(n.x, n.y, n.z);
  for (let r = 0; r < 3; r++) { const a = r * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  idx.push(6, 7, 8);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}
const BLADE_VERTEX = `
  in vec3 aAt; in vec4 aTurn, aForm; in float aFirst;
  uniform vec3 uG1, uG2, uG3, uG4; uniform highp sampler2D uTint; uniform float uTime;
  flat out uint kzN, kzC; out float kzUp;
  vec3 kzTurn(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  uint kzPackN(vec3 n){ n /= abs(n.x) + abs(n.y) + abs(n.z); vec2 o = n.z >= 0.0 ? n.xy : (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); return packSnorm2x16(o); }
  uint kzPackC(vec3 c){ uvec3 u = uvec3(sqrt(clamp(c * 0.5, 0.0, 1.0)) * vec3(2047.0, 2047.0, 1023.0) + 0.5); return u.x | (u.y << 11) | (u.z << 22); }`;
const BLADE_PIXEL = `
  flat in uint kzN, kzC; in float kzUp; uniform vec4 uLens; vec3 vViewPosition, vNormal;
  vec3 kzUnpackN(uint p){ vec2 o = unpackSnorm2x16(p); vec3 n = vec3(o, 1.0 - abs(o.x) - abs(o.y)); if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); return normalize(n); }
  vec3 kzUnpackC(uint p){ vec3 c = vec3(p & 2047u, (p >> 11) & 2047u, p >> 22) / vec3(2047.0, 2047.0, 1023.0); return c * c * 2.0; }
  vec3 kzRow(float t){ return vec3(0.45, 0.48, 0.40) + vec3(0.62, 0.60, 0.42) * t; }
  vec3 kzShade(float t){ return t < ${ROWS[1]} ? mix(vec3(0.34, 0.38, 0.33), kzRow(${ROWS[1]}), t / ${ROWS[1]}) : t <= ${ROWS[3]} ? kzRow(t) : mix(kzRow(${ROWS[3]}), vec3(1.12, 1.10, 0.86), (t - ${ROWS[3]}) / ${(1 - ROWS[3]).toFixed(2)}); }`;

// The lawn is drawn in patches with a flush after each: the card then works them out one after the other and needs scratch memory for one
// patch only (all at once took some 120 MB more, for the same picture). They are windows onto the same three buffers.
const PATCH = 30000, lensU = { value: new THREE.Vector4() };
// seen: where the camera rests and how wide and high it sees; without it every blade is planted
export function makeGrass({ count, camZ, uniforms, seed = 7, halfFov = 0.75, seen = null }) {
  const rng = mulberry32(seed);
  const chunk = THREE.ShaderChunk;
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.58, metalness: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, { uLens: lensU });
    sh.vertexShader = swap(sh.vertexShader, [
      ['varying vec3 vViewPosition;', ''], ['vViewPosition = - mvPosition.xyz;', ''], ['#include <fog_pars_vertex>', ''], ['#include <fog_vertex>', ''], ['#include <normal_pars_vertex>', ''],
      ['#include <common>', '#include <common>\n' + BLADE_VERTEX],
      ['#include <shadowmap_pars_vertex>', swap(chunk.shadowmap_pars_vertex, [['varying vec4 vDirectionalShadowCoord', 'varying vec3 vDirectionalShadowCoord']])],
      ['#include <beginnormal_vertex>', 'vec3 kzSize = vec3(aForm.x * ' + WIDE + '.0, aForm.y * ' + TALL + '.0, aForm.x * ' + WIDE + '.0); vec4 kzQ = normalize(aTurn); vec3 objectNormal = kzTurn(kzQ, normal / kzSize);'],
      ['#include <normal_vertex>', 'kzN = kzPackN(normalize(transformedNormal));'],
      ['#include <begin_vertex>', `
        vec3 transformed = position;
        kzUp = position.y;
        float kzW = sin(uTime * 1.6 + aAt.x * 0.0042 + aAt.z * 0.0031) * 0.6 + sin(uTime * 2.7 + aAt.x * 0.013) * 0.25;
        transformed.z += kzUp * kzUp * 0.22 * kzW;
        transformed.x += kzUp * kzUp * 0.10 * kzW;
        transformed = aAt + kzTurn(kzQ, transformed * kzSize);
        vec4 kzM = texelFetch(uTint, ivec2((gl_InstanceID + int(aFirst)) % TINT_WIDE, (gl_InstanceID + int(aFirst)) / TINT_WIDE), 0);      // dx_grass, worked out once per blade
        float kzB = aForm.z * ${BRIGHT}.0, kzH = aForm.w - 0.5;
        kzC = kzPackC(vec3(kzB * (1.0 + kzH), kzB, kzB * (1.0 - kzH * 1.5)) * mix(mix(mix(uG1, uG2, kzM.x), uG3, kzM.y), uG4, kzM.z) * kzM.w);`.replaceAll('TINT_WIDE', TINT_WIDE)],
      ['#include <shadowmap_vertex>', `
        vec4 kzWP = worldPosition;
        worldPosition = mix(worldPosition, modelMatrix * vec4(aAt + kzTurn(kzQ, vec3(0.0, 0.25 * kzSize.y, 0.0)), 1.0), 0.88);
        ${swap(chunk.shadowmap_vertex, [['directionalShadowMatrix[ i ] * shadowWorldPosition;', '( directionalShadowMatrix[ i ] * shadowWorldPosition ).xyz;']])}
        worldPosition = kzWP;`]]);
    sh.fragmentShader = swap(sh.fragmentShader, [
      ['varying vec3 vViewPosition;', BLADE_PIXEL], ['#include <normal_pars_fragment>', ''],
      ['#include <fog_pars_fragment>', swap(chunk.fog_pars_fragment, [['varying float vFogDepth;', '#define vFogDepth vViewPosition.z']])],
      ['#include <shadowmap_pars_fragment>', swap(chunk.shadowmap_pars_fragment, [['varying vec4 vDirectionalShadowCoord', 'varying vec3 vDirectionalShadowCoord']])],
      ['#include <lights_fragment_begin>', swap(chunk.lights_fragment_begin, [['vDirectionalShadowCoord[ i ]', 'vec4( vDirectionalShadowCoord[ i ], 1.0 )']])],
      ['void main() {', 'void main() {\n vViewPosition = vec3((1.0 - gl_FragCoord.xy * uLens.xy) * uLens.zw, 1.0) / gl_FragCoord.w; vNormal = kzUnpackN(kzN);'],
      ['#include <color_fragment>', 'diffuseColor.rgb *= kzShade(kzUp) * kzUnpackC(kzC);'],
      // keep the "up" normal on both faces (no flip) so blades shade like turf
      ['#include <normal_fragment_begin>', swap(chunk.normal_fragment_begin, [['gl_FrontFacing ? 1.0 : - 1.0', '1.0']])]]);
  };
  // Each blade is worked out on plain numbers and written straight into the buffers (a quarter of a million of them: no objects, no calls).
  let P = new Float32Array(count * 3), Q = new Int16Array(count * 4), F = new Uint16Array(count * 4);
  const Lmin = 430, Lmax = 7400;
  // Near blades go first in the buffer: they hide the ones behind them, which then cost next to nothing to draw. A blade's first random
  // number is its distance, and each blade uses ten, so its place can be looked up beforehand (mulberry32 steps by a constant).
  const bins = 2048, next = new Uint32Array(bins + 1), binOf = new Uint16Array(count);
  for (let i = 0; i < count; i++) {
    const a = (seed + Math.imul(i * 10 + 1, 0x6D2B79F5)) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    next[(binOf[i] = bins - 1 - ((t ^ (t >>> 14)) >>> 21)) + 1]++;
  }
  for (let b = 0; b < bins; b++) next[b + 1] += next[b];
  for (let i = 0; i < count; i++) {
    const at = next[binOf[i]]++, k = at * 4, c = at * 3;
    const u = 1 / Lmax + (1 / Lmin - 1 / Lmax) * rng();
    const L = 1 / u;
    const z = camZ - L;
    const halfW = L * halfFov + 260;
    const x = (rng() * 2 - 1) * halfW;
    const y = groundY(x, z);
    const f = Math.max(0.85, Math.pow(L / 1250, 0.62));
    const h = (11 + rng() * 15 + (rng() < 0.08 ? 10 : 0)) * f;
    const w = (1.7 + rng() * 1.5) * f;
    const ex = (rng() - 0.5) * 0.7 / 2, ey = rng() * Math.PI * 2 / 2, ez = (rng() - 0.5) * 0.7 / 2;
    const c1 = Math.cos(ex), c2 = Math.cos(ey), c3 = Math.cos(ez), s1 = Math.sin(ex), s2 = Math.sin(ey), s3 = Math.sin(ez);
    const qx = s1 * c2 * c3 + c1 * s2 * s3, qy = c1 * s2 * c3 - s1 * c2 * s3, qz = c1 * c2 * s3 + s1 * s2 * c3, qw = c1 * c2 * c3 - s1 * s2 * s3;
    Q[k] = Math.round(qx * 32767); Q[k + 1] = Math.round(qy * 32767); Q[k + 2] = Math.round(qz * 32767); Q[k + 3] = Math.round(qw * 32767);
    P[c] = x; P[c + 1] = y - 1.5 * f; P[c + 2] = z;
    const b = 0.78 + rng() * 0.42;
    const hueShift = (rng() - 0.5) * 0.16;
    if (seen) {
      const r = h * 1.6 + w, far = L + r;      // as far as any part of it reaches, bent by the wind
      if (Math.abs(x - seen.x) - r - 36 - seen.slack > far * seen.side || seen.y - y - r - 20 - seen.slack > far * seen.up || y - seen.y - r - 20 - seen.slack > far * seen.up) continue;
    }
    F[k] = Math.round(w / WIDE * 65535); F[k + 1] = Math.round(h / TALL * 65535); F[k + 2] = Math.round(b / BRIGHT * 65535); F[k + 3] = Math.round((hueShift + 0.5) * 65535);
  }
  let kept = count;
  if (seen) {      // close the gaps the unseen blades left (their width is still zero)
    kept = 0;
    for (let i = 0; i < count; i++) if (F[i * 4]) { if (i !== kept) { P.copyWithin(kept * 3, i * 3, i * 3 + 3); Q.copyWithin(kept * 4, i * 4, i * 4 + 4); F.copyWithin(kept * 4, i * 4, i * 4 + 4); } kept++; }
    const whole = [P, Q, F]; P = P.slice(0, kept * 3); Q = Q.slice(0, kept * 4); F = F.slice(0, kept * 4); whole.forEach(drop);
  }
  const lawn = new THREE.Group(), blade = bladeGeometry(), parts = Math.ceil(kept / PATCH), size = Math.ceil(kept / parts);
  const all = [['aAt', P, 3, false], ['aTurn', Q, 4, true], ['aForm', F, 4, true]].map(([k, a, n, whole]) => [k, new THREE.InstancedInterleavedBuffer(a, n).onUpload(letGo), n, whole]);      // the card has them now: no second copy
  for (let first = 0; first < kept; first += size) {
    const g = new THREE.InstancedBufferGeometry(), mesh = new THREE.Mesh(g, mat); g.index = blade.index; Object.assign(g.attributes, blade.attributes); g.instanceCount = Math.min(size, kept - first);
    for (const [k, buf, n, whole] of all) g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, n, first * n, whole));
    g.setAttribute('aFirst', new THREE.InstancedBufferAttribute(new Float32Array([first]), 1, false, PATCH));      // one number for the whole patch
    // from a pixel back to its place in front of the camera: 2 / width, 2 / height, and the slopes of the lens
    mesh.onBeforeRender = (r, _s, cam) => { const t = r.getRenderTarget(), e = cam.projectionMatrix.elements, c = r.domElement; lensU.value.set(2 / (t ? t.width : c.width), 2 / (t ? t.height : c.height), 1 / e[0], 1 / e[5]); };
    mesh.onAfterRender = (r) => r.getContext().flush();
    mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; mesh.renderOrder = 0; lawn.add(mesh);
  }
  return Object.assign(lawn, { count: kept, material: mat, at: new THREE.InterleavedBufferAttribute(all[0][1], 3, 0),
    wear(m) { mat.dispose(); lawn.material = m; for (const c of lawn.children) c.material = m; }, dispose() { for (const c of lawn.children) c.geometry.dispose(); } });
}
