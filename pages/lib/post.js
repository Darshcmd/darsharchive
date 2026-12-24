// The picture after the 3D scene: a soft glow, then film tone, sRGB and each page's own finish, all in one last step.
// Same sums as three.js's EffectComposer with RenderPass + UnrealBloomPass + OutputPass + ShaderPass, but the scene is
// resolved once (not after every pass) and nothing is copied between full-size buffers, which is most of what that chain cost.
import { ACESFilmicToneMapping, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, RawShaderMaterial, Scene, ShaderMaterial, Vector2, WebGLRenderTarget } from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { dropSpareDepth } from './slim.js';

// The glow by itself: UnrealBloomPass without its last step, adding the result to the full-size picture. It works from a quarter of
// the size instead of half, with blurs half as many pixels wide, so the glow is exactly as wide as before for an eighth of the work.
// Going down to a quarter takes four looks at the picture, so a small bright thing cannot fall between the pixels and flicker.
class Glow extends UnrealBloomPass {
  constructor(...a) {
    super(...a); this.separableBlurMaterials.forEach((m) => m.dispose()); this.separableBlurMaterials = [3, 5, 7, 9, 11].map((k) => this._getSeparableBlurMaterial(k));
    this.materialHighPassFilter = new ShaderMaterial({
      uniforms: this.highPassUniforms = { tDiffuse: { value: null }, luminosityThreshold: { value: 1 }, uPixel: { value: new Vector2() } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float luminosityThreshold; uniform vec2 uPixel; varying vec2 vUv;
        vec4 bright(vec2 d){ vec4 t = texture2D(tDiffuse, vUv + d * uPixel); return t * smoothstep(luminosityThreshold, luminosityThreshold + 0.01, luminance(t.xyz)); }
        void main(){ gl_FragColor = 0.25 * (bright(vec2(-1.0, -1.0)) + bright(vec2(1.0, -1.0)) + bright(vec2(-1.0, 1.0)) + bright(vec2(1.0, 1.0))); }`,
    });
  }
  make(renderer, picture) {
    const quad = this._fsQuad, draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.clear(); quad.render(renderer); };
    this.highPassUniforms.tDiffuse.value = picture; this.highPassUniforms.luminosityThreshold.value = this.threshold;
    draw(this.materialHighPassFilter, this.renderTargetBright); let from = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) {
      const m = this.separableBlurMaterials[i], u = m.uniforms;
      u.colorTexture.value = from.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; draw(m, this.renderTargetsHorizontal[i]);
      u.colorTexture.value = this.renderTargetsHorizontal[i].texture; u.direction.value = UnrealBloomPass.BlurDirectionY; draw(m, this.renderTargetsVertical[i]);
      from = this.renderTargetsVertical[i];
    }
    const u = this.compositeMaterial.uniforms; u.bloomStrength.value = this.strength; u.bloomRadius.value = this.radius; u.bloomTintColors.value = this.bloomTintColors;
    draw(this.compositeMaterial, this.renderTargetsHorizontal[0]); return this.renderTargetsHorizontal[0].texture;
  }
}

// samples: smoothing of edges.  glow: [strength, radius, threshold].  finish: GLSL that changes `vec3 c`; pars: what it needs declared
export function createPost(renderer, scene, camera, { samples = 0, glow, uniforms, pars = '', finish }) {
  let w = 1, h = 1, ratio = 1;
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples, resolveDepthBuffer: false }), bloom = new Glow(new Vector2(2, 2), ...glow);
  const material = new RawShaderMaterial({
    depthTest: false, depthWrite: false, defines: renderer.toneMapping === ACESFilmicToneMapping ? { FILM: '' } : {},
    uniforms: { tScene: { value: target.texture }, tGlow: { value: null }, toneMappingExposure: { value: 1 }, ...uniforms },
    vertexShader: 'precision highp float; uniform mat4 modelViewMatrix, projectionMatrix; attribute vec3 position; attribute vec2 uv; varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D tScene, tGlow;
      #include <tonemapping_pars_fragment>
      #include <colorspace_pars_fragment>
      ${pars}
      void main(){
        vec3 c = texture2D(tScene, vUv).rgb + texture2D(tGlow, vUv).rgb;
        #ifdef FILM
          c = ACESFilmicToneMapping(c);
        #endif
        c = sRGBTransferOETF(vec4(c, 1.0)).rgb;
        ${finish}
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const flat = new Scene(), eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new Mesh(new PlaneGeometry(2, 2), material); quad.frustumCulled = false; flat.add(quad);
  const fit = () => { const a = Math.floor(w * ratio), b = Math.floor(h * ratio); target.setSize(a, b); bloom.setSize(a / 2, b / 2); bloom.highPassUniforms.uPixel.value.set(1 / a, 1 / b); };
  return {
    target, material, uniforms: material.uniforms, passes: [bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial],
    setPixelRatio(r) { ratio = r; fit(); }, setSize(a, b) { w = a; h = b; fit(); },
    // give the big pictures back while nobody is looking; the next render() makes them again
    rest() { for (const t of [target, bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical]) t.dispose(); },
    render() {
      dropSpareDepth(renderer, target); renderer.setRenderTarget(target); renderer.render(scene, camera);
      const auto = renderer.autoClear; renderer.autoClear = false; material.uniforms.tGlow.value = bloom.make(renderer, target.texture);
      material.uniforms.toneMappingExposure.value = renderer.toneMappingExposure; renderer.setRenderTarget(null); renderer.render(flat, eye); renderer.autoClear = auto;
    },
  };
}
