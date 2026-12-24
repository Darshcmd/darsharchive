// Picture buffers without the parts nobody reads. three.js gives every target a colour picture and a depth buffer; a shadow map only
// needs its depth (the 4096 one also carried 64 MB of colour), and a smoothed target needs no second depth buffer for the finished picture.
import { DepthFormat, DepthTexture, LessEqualCompare, LinearFilter, NearestFilter, RedFormat, UnsignedShortType, UnsignedIntType, WebGLRenderTarget } from 'three';

const made = (renderer, target) => renderer.properties.get(target).__webglFramebuffer !== undefined;
function attach(renderer, target, how) {
  const gl = renderer.getContext(); renderer.state.bindFramebuffer(gl.FRAMEBUFFER, renderer.properties.get(target).__webglFramebuffer);
  how(gl); renderer.state.bindFramebuffer(gl.FRAMEBUFFER, null);
}
// a target of which only the depth is kept
export function depthTarget(size, { compare = false, bits = 24 } = {}) {
  const t = new WebGLRenderTarget(size, size, { format: RedFormat, depthTexture: new DepthTexture(size, size, bits === 16 ? UnsignedShortType : UnsignedIntType) }), d = t.depthTexture;
  d.format = DepthFormat; d.minFilter = d.magFilter = compare ? LinearFilter : NearestFilter; if (compare) d.compareFunction = LessEqualCompare;
  return t;
}
// Call these before drawing into the target: they do their work once, and again after the target was given back with dispose().
export function dropColour(renderer, target) {
  if (made(renderer, target)) return;
  renderer.initRenderTarget(target); const p = renderer.properties.get(target.texture);
  attach(renderer, target, (gl) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.deleteTexture(p.__webglTexture); });
}
export function dropSpareDepth(renderer, target) {
  if (made(renderer, target)) return;
  renderer.initRenderTarget(target); const p = renderer.properties.get(target); if (!p.__webglMultisampledFramebuffer || !p.__webglDepthbuffer) return;
  attach(renderer, target, (gl) => { gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null); gl.deleteRenderbuffer(p.__webglDepthbuffer); });
}
// Chrome hands arrays and pictures over to the graphics process through a buffer that grows with what is waiting in it, up to 16 MB for each
// canvas, and that never shrinks again; it counts in both processes. So big arrays go over in pieces, and getError() waits (well under a
// millisecond) until a piece has been taken, so that the next one fits in the same place.
export function inPieces(renderer, piece = 1 << 20) {
  const gl = renderer.getContext(), whole = gl.bufferData;
  gl.bufferData = (target, data, ...how) => {
    if (!(data?.byteLength > piece)) return whole.call(gl, target, data, ...how);
    whole.call(gl, target, data.byteLength, ...how);
    for (let at = 0; at < data.byteLength; at += piece) { gl.bufferSubData(target, at, new Uint8Array(data.buffer, data.byteOffset + at, Math.min(piece, data.byteLength - at))); gl.getError(); }
  };
}
