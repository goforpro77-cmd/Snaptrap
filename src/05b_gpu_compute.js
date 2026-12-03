/* ---------- GPGPU helper (round 10, session "gpu10"): full-screen passes into float render targets ----------
   three r128 has no GPUComputationRenderer we can import here, so this is the small part of one we need:
     gpuOK()                         -> true when WebGL2 float render targets work (EXT_color_buffer_float); cached, with the reason in GPC.why
     gpuRT(w, h)                     -> a w x h RGBA32F render target (nearest, no mips, no depth)
     gpuTex(data, w, h, fmt?)        -> a float DataTexture over `data` (RGBA by default; THREE.RedFormat for one channel), nearest
     gpuPass(src, uniforms)          -> a RawShaderMaterial for one pass: `src` is the body of a GLSL ES 1.00 fragment shader (it gets
                                        `precision highp`, and `gl_FragCoord.xy` is the texel's centre); uniforms as in three
     gpuRun(mat, rt)                 render one pass into rt (restores the renderer's target, clear flag and viewport) */
const GPC_RENDER = renderer.render.bind(renderer);   // (the passes call the renderer's own render: tools stub renderer.render out to save the draw)
const GPC = { ok: null, why: "", scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad: null };
GPC.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); GPC.quad.frustumCulled = false; GPC.scene.add(GPC.quad);
function gpuOK() {
  if (GPC.ok !== null) return GPC.ok;
  try {
    if (!renderer.capabilities.isWebGL2) { GPC.why = "no WebGL2"; return (GPC.ok = false); }
    if (!renderer.extensions.get("EXT_color_buffer_float")) { GPC.why = "no float render targets"; return (GPC.ok = false); }
    // a real round trip: write a value through a pass, read it back
    const rt = gpuRT(2, 2), m = gpuPass("uniform float uV; void main() { gl_FragColor = vec4(uV, 2.0, 3.0, 4.0); }", { uV: { value: 1.25 } }), px = new Float32Array(16);
    gpuRun(m, rt); renderer.readRenderTargetPixels(rt, 0, 0, 2, 2, px); rt.dispose(); m.dispose();
    if (Math.abs(px[0] - 1.25) > 1e-4 || Math.abs(px[3] - 4) > 1e-4) { GPC.why = "float pass read back wrong"; return (GPC.ok = false); }
    return (GPC.ok = true);
  } catch (e) { GPC.why = String(e && e.message || e); return (GPC.ok = false); }
}
function gpuRT(w, h) {
  return new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
}
function gpuTex(data, w, h, fmt) {
  const t = new THREE.DataTexture(data, w, h, fmt || THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.flipY = false; t.needsUpdate = true; return t;
}
const GPC_VS = "precision highp float; attribute vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }";
function gpuPass(src, uniforms) {
  return new THREE.RawShaderMaterial({ vertexShader: GPC_VS, fragmentShader: "precision highp float;\nprecision highp sampler2D;\n" + src, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
}
function gpuRun(mat, rt) {
  const prev = renderer.getRenderTarget(), ac = renderer.autoClear, sh = renderer.shadowMap.autoUpdate;
  GPC.quad.material = mat; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(rt); GPC_RENDER(GPC.scene, GPC.cam);
  renderer.setRenderTarget(prev); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sh;
}
