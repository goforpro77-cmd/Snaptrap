/* ---------- 12e: the gullet's wall on the GPU (round 10, session "gpu10") ----------
   "Walls: GPU / CPU" (00_page b-walls, localStorage snaptrap-walls = "gpu"; default CPU; a reload). Falls back to the CPU wall by itself when
   WebGL2 float render targets are missing (GPC.why says why).
   What it is: a finer gullet (2 x the CPU's rows and spokes: 485 x 97 detailed, 361 x 65 PS1) whose shape is SOLVED on the GPU every frame:
   per vertex one radius along its own spoke from the tube's centre line (as the CPU wall), found by a few dozen Jacobi passes of
     min  sum wt (rho - target)^2  +  membrane (rho_i - rho_j)^2 (metric-weighted, down the tube and round it)   s.t.  rho >= E
   * the target is the CPU wall's own goal radius before her clamp (12a GUL_RK: the cage's rings, the lobes, the pulses' rings, the lens's
     clearance, the side chambers, the slope envelope), pulled in onto her where the wrap is on (`GPW.row`: the wrap's weight and the
     tonic gap per row, from the same clocks as 12a gulPass: gulWrap, pulseZone, pulseAt / pulseRing);
   * E is her DRAWN surface: the sleeve's CPU-skinned samples (12a1 slvSkin: the outermost vertex per cell, octant and bone) splatted onto
     the spokes round each (rho cos(dTheta) / cos(half a spoke), + a margin: 0.5 x pad + 4 mm on her trunk and legs, more on her
     limbs and gear, more again round her face), the rows either side; a spoke that meets no sample is free (the membrane drapes it);
   * where E stands past the target (she pushes the wall out) the push is dilated at 45 deg (`E` -> `Ed`) and the membrane rounds it: a dome,
     not a tent; where the wrap is on, a spoke that misses her is drawn in toward that drape (no further than GPW_FLOOR of its goal).
   Stateless: every frame starts from the goal and runs the same passes, so the shape is a pure function of this frame's inputs (seek-safe
   as the CPU goals are); the walls' inertia stays the CPU cage's. The CPU wall is still computed (strands, glands, collars and the
   stomach's neck read gulWall.WS) but not drawn while this one is (`gullet.layers`; this mesh is its child, so every gullet.visible
   switch holds). Tools: window.__st.dbg.gpuWall (read(): the solved grid read back as a mesh-like object). */
const GPW_REQ = (() => { try { return localStorage.getItem("snaptrap-walls") === "gpu"; } catch (e) { return false; } })();
const GPW_FLOOR = 0.45, GPW_SLOPE = 1.0, GPW_TMG = MAW_LO ? 0.009 : 0.004, GPW_FACE = 0.02, GPW_TJ = 3;
const GPW = { req: GPW_REQ, on: false, why: "", live: false, ms: 0, RG: 2 * GUL_SEGF + 1, CG: 2 * GUL_RADF + 1, ra: 0, rb: -1, passes: [] };
{
  const RG = GPW.RG, CG = GPW.CG, RC = GUL_SEGF + 1, CC = GUL_RADF + 1, base = gulWall.base, GC = gulF.C;
  GPW.cen = new Float32Array(RG * 4); GPW.tan = new Float32Array(RG * 3); GPW.dir = new Float32Array(RG * CG * 4);
  for (let I = 0; I < RG; I++) {
    const u = I / (RG - 1), c = gulletCurve.getPointAt(u), tn = gulletCurve.getTangentAt(u), r0 = Math.min(RC - 2, Math.floor(I / 2)), fr = I / 2 - r0;
    GPW.cen.set([c.x, c.y, c.z, u * GUL_LEN], I * 4); GPW.tan.set([tn.x, tn.y, tn.z], I * 3);
    for (let J = 0; J < CG; J++) {
      const c0 = Math.min(CC - 2, Math.floor(J / 2)), fc = J / 2 - c0; let dx = 0, dy = 0, dz = 0;
      for (const [r, c1, w] of [[r0, c0, (1 - fr) * (1 - fc)], [r0, c0 + 1, (1 - fr) * fc], [r0 + 1, c0, fr * (1 - fc)], [r0 + 1, c0 + 1, fr * fc]]) {
        if (w === 0) continue; const o = (r * CC + c1) * 3; dx += w * (base[o] - GC[r * 3]); dy += w * (base[o + 1] - GC[r * 3 + 1]); dz += w * (base[o + 2] - GC[r * 3 + 2]); }
      const dd = dx * tn.x + dy * tn.y + dz * tn.z; dx -= dd * tn.x; dy -= dd * tn.y; dz -= dd * tn.z; const l = Math.hypot(dx, dy, dz) || 1;
      GPW.dir.set([dx / l, dy / l, dz / l, 0], (I * CG + J) * 4);
    }
  }
  GPW.rk = new Float32Array(RC * CC); GPW.col = new Float32Array(RC * CC * 4); GPW.ex = new Float32Array(RG * CG); GPW.row = new Float32Array(RG * 4); GPW.px = new Float32Array(RG * CG * 4);
}
const GPW_TENT = 0.06;   // (round 11: the wrap never draws the wall more than this in under the 45-degree cone of her push: a hand reaching out gets a dome, not a tent one spoke wide)
const GPW_DEF = "#define TENT " + GPW_TENT.toFixed(3) + "\n#define RG " + GPW.RG.toFixed(1) + "\n#define CG " + GPW.CG.toFixed(1) + "\n#define PER " + (GPW.CG - 1).toFixed(1) + "\n#define RC " + (GUL_SEGF + 1).toFixed(1) + "\n#define CC " + (GUL_RADF + 1).toFixed(1) + "\n";
const GPW_S = GPW_DEF + "uniform sampler2D tS; uniform float uS, uDr;\nvec4 S(float j, float i) { j = mod(j + PER, PER); i = clamp(i, 0.0, RG - 1.0); return texture2D(tS, (vec2(j, i) + 0.5) / vec2(CG, RG)); }\n";
// setup: rho = max(goal, E); E; Ed = E (dilated next); the goal K
const GPW_SETUP = GPW_DEF + `uniform sampler2D tRK, tEx;
float rk(float c, float r) { return texture2D(tRK, (vec2(c, r) + 0.5) / vec2(CC, RC)).r; }
void main() { vec2 q = floor(gl_FragCoord.xy); float j = q.x, i = q.y;
  float ri = i * 0.5, cj = j * 0.5, r0 = min(floor(ri), RC - 2.0), c0 = min(floor(cj), CC - 2.0), fr = ri - r0, fc = cj - c0;
  float K = mix(mix(rk(c0, r0), rk(c0 + 1.0, r0), fc), mix(rk(c0, r0 + 1.0), rk(c0 + 1.0, r0 + 1.0), fc), fr);
  float E = texture2D(tEx, (q + 0.5) / vec2(CG, RG)).r;
  gl_FragColor = vec4(max(K, E), E, E, K); }`;
// the push dilated: Ed falls away from where she meets the wall at GPW_SLOPE (metres per metre), down the tube and round it
const GPW_DIL = GPW_S + `uniform float uSlope;
void main() { vec2 q = floor(gl_FragCoord.xy); float j = q.x, i = q.y; vec4 c = S(j, i);
  float dc = max(c.w, 0.04) * 6.2831853 / PER * uS, dr = uDr * uS, e = c.z;
  e = max(e, S(j, i - uS).z - uSlope * dr); e = max(e, S(j, i + uS).z - uSlope * dr);
  e = max(e, S(j - uS, i).z - uSlope * dc); e = max(e, S(j + uS, i).z - uSlope * dc);
  gl_FragColor = vec4(c.x, c.y, e, c.w); }`;
// one Jacobi pass of the membrane at stride uS, never in past E
const GPW_REL = GPW_S + `uniform sampler2D tRow; uniform float uFloor, uInit;
void main() { vec2 q = floor(gl_FragCoord.xy); float j = q.x, i = q.y; vec4 c = S(j, i);
  float K = c.w, E = c.y, Ed = c.z; vec4 rw = texture2D(tRow, vec2(0.5, (i + 0.5) / RG)); float w = rw.x, g = rw.y;
  float B = max(K, Ed), H = E > 0.0 ? max(E + g, Ed - TENT) : max(Ed + g, K * uFloor), rt = mix(B, min(B, H), w);
  float infl = max(w, 1.0 - smoothstep(0.0, 0.03, K - Ed)), wt = mix(16.0, E > 0.0 ? 1.0 : 0.35, infl);
  if (uInit > 0.5) { gl_FragColor = vec4(max(E, rt), E, Ed, K); return; }   // (the first pass: start from the target, not the open goal)
  float dc = max(c.x, 0.04) * 6.2831853 / PER, kc = clamp((uDr * uDr) / (dc * dc), 0.25, 4.0);
  float u = S(j, i - uS).x, d = S(j, i + uS).x, l = S(j - uS, i).x, r = S(j + uS, i).x;
  float rho = (wt * rt + u + d + kc * (l + r)) / (wt + 2.0 + 2.0 * kc);
  gl_FragColor = vec4(max(E, rho), E, Ed, K); }`;
// her bound smoothed among the spokes she touches: a normalised [1 2 1] blur over the neighbours that touch her too (never more than
// GPW_TOL in past her own sample), and a hole (a spoke she does not touch with >= 5 of its 8 neighbours touching) filled from them: the
// samples' stamps were steps and pin-holes the membrane creased over
const GPW_EB = GPW_S + `uniform sampler2D tEx; uniform float uTol;
void main() { vec2 q = floor(gl_FragCoord.xy); float j = q.x, i = q.y; vec4 c = S(j, i); float e0 = texture2D(tEx, (q + 0.5) / vec2(CG, RG)).r;
  float sw = 0.0, se = 0.0, nh = 0.0;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { float e = S(j + float(b), i + float(a)).y; float w = (a == 0 ? 2.0 : 1.0) * (b == 0 ? 2.0 : 1.0);
    if (e > 0.0) { sw += w; se += w * e; if (a != 0 || b != 0) nh += 1.0; } }
  float m = sw > 0.0 ? se / sw : 0.0, E = e0 > 0.0 ? max(e0 - uTol, m) : (nh >= 5.0 ? m : 0.0);
  gl_FragColor = vec4(max(c.x, E), E, max(c.z, E), c.w); }`;
const GPW_TOL = 0.003, GPW_EB_N = 4;
const GPW_DIL_S = [4, 2, 1, 1], GPW_REL_S = [4, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1];   // (strides: the far reach first; with the GPW_EB_N bound passes an even count in all, so the solve ends in rtA)

/* ---------- round 11 (session "gpu11"): her DRAWN surface rasterised onto the spokes (replaces the CPU splat of her samples) ----------
   Her meshes (skinned on the GPU as they are drawn) are drawn once more, with one override material, into a float target laid out as the
   spoke grid supersampled (GPW_SC per spoke round the tube, GPW_SR per row down it): each vertex finds the row whose plane is just behind
   it (the rows round herM; nearest crossing wins: the coil's other run) and its angle round that row's spokes; x = the angle, y = the
   fractional row, depth = 1 - 2 rho: the depth test keeps, per texel, her OUTERMOST surface on that spoke - her surface itself, not padded
   samples (+ a margin by the capsule nearest the vertex: trunk/legs GPW_TMG, limbs/gear + 8 mm, tail + 15 mm, face + GPW_FACE).
   The angle wraps: three draws (cut at 0, cut at pi, and that one shifted a turn), a fragment whose interpolated (cos, sin) disagrees with
   its column (a triangle across that draw's cut) is discarded. A reduce pass (GPW_RED) takes per spoke the most of the texels between
   its two neighbours, both ways (a point between two spokes / rows lifts both: the chords and the row's linear span between them still
   clear it), x cos of the angle to the spoke, and the hands' and thumbs' capsules as hard exits (thin fingers can fall between texels).
   No CPU work but the row window; stateless (a pure function of her pose), so as seek-safe as before. */
const GPW_RAST = true, GPW_SC = 2, GPW_SR = 4, GPW_WIN = 1.6, GPW_NCAP = 40, GPW_HANDS = ["handL", "handR", "thumbL", "thumbR"], GPW_HMG = MAW_LO ? 0.006 : 0.004;
const GPW_RAST_VS = `#include <common>
#include <skinning_pars_vertex>
uniform sampler2D tFrm; uniform float uA, uN, uBr, uNC; uniform vec4 uCa[NCAP], uCb[NCAP];
varying float vRho; varying vec2 vCS;
vec4 frm(float k, float i) { return texture2D(tFrm, vec2((k + 0.5) / 4.0, (i + 0.5) / RG)); }
void main() {
#include <skinbase_vertex>
#include <begin_vertex>
#include <skinning_vertex>
  vec4 w4 = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  w4 = instanceMatrix * w4;
#endif
  vec3 p = (modelMatrix * w4).xyz;
  // coarse (every 4th row: the planes of a few rows are near parallel), the nearest crossing; then the row within it
  float best = 1e9, ib = -1.0, plP = 0.0; vec3 cP = vec3(0.0);
  for (int k = 0; k < 80; k++) { float i = uA + 4.0 * float(k); if (i > uA + uN - 1.0) break; vec4 c = frm(0.0, i); float pl = dot(p - c.xyz, frm(1.0, i).xyz);
    if (k > 0 && plP >= 0.0 && pl < 0.0) { float d = min(distance(p, cP), distance(p, c.xyz)); if (d < best) { best = d; ib = i - 4.0; } }
    plP = pl; cP = c.xyz; }
  float fi = -1.0;
  if (ib >= 0.0) { float pa = dot(p - frm(0.0, ib).xyz, frm(1.0, ib).xyz);
    for (int k = 1; k <= 4; k++) { float i = ib + float(k), pb = dot(p - frm(0.0, i).xyz, frm(1.0, i).xyz); if (pa >= 0.0 && pb < 0.0) { fi = i - 1.0 + pa / (pa - pb); break; } pa = pb; } }
  if (fi < 0.0 && uA + uN >= RG) { float pe = dot(p - frm(0.0, RG - 1.0).xyz, frm(1.0, RG - 1.0).xyz); if (pe >= 0.0 && pe < 0.4) fi = RG - 1.0; }   // (past the gullet's end, in the cardia's neck: her hand reaching on through it takes the last ring, as the CPU wall's capsules did)
  if (fi < 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); vRho = 0.0; vCS = vec2(0.0); return; }
  float i0 = floor(fi), s = fi - i0;
  vec3 c = mix(frm(0.0, i0).xyz, frm(0.0, i0 + 1.0).xyz, s), tn = normalize(mix(frm(1.0, i0).xyz, frm(1.0, i0 + 1.0).xyz, s));
  vec3 e = mix(frm(2.0, i0).xyz, frm(2.0, i0 + 1.0).xyz, s), b = mix(frm(3.0, i0).xyz, frm(3.0, i0 + 1.0).xyz, s);
  vec3 v = p - c; v -= dot(v, tn) * tn; float rho = length(v), th = atan(dot(v, b), dot(v, e));
  if (uBr < 0.5) { if (th < 0.0) th += 6.2831853; } else if (uBr > 1.5) th += 6.2831853;
  float mg = 0.0, dm = 1e9;
  for (int k = 0; k < NCAP; k++) { if (float(k) >= uNC) break; vec3 a = uCa[k].xyz, ab = uCb[k].xyz - a; float l2 = dot(ab, ab), q = l2 > 1e-9 ? clamp(dot(p - a, ab) / l2, 0.0, 1.0) : 0.0;
    float d = distance(p, a + q * ab) - uCa[k].w; if (d < dm) { dm = d; mg = uCb[k].w; } }
  rho += mg; vRho = rho; vCS = vec2(cos(th), sin(th));
  float x = (th / 6.2831853 * PER + 0.5) * SC, y = (fi + 0.5) * SR;
  gl_Position = vec4(x / ((PER + 1.0) * SC) * 2.0 - 1.0, y / (RG * SR) * 2.0 - 1.0, 1.0 - 2.0 * clamp(rho, 0.0, 0.999), 1.0);
}`;
const GPW_RAST_FS = `varying float vRho; varying vec2 vCS;
void main() { if (dot(vCS, vCS) < 0.25 || vRho > CAP) discard;   // (past CAP: nothing of hers is that far out; a stray vertex)
  float th = atan(vCS.y, vCS.x), tc = (gl_FragCoord.x / SC - 0.5) / PER * 6.2831853, d = mod(th - tc + 9.42477796, 6.2831853) - 3.14159265;
  if (abs(d) > 0.3) discard;
  gl_FragColor = vec4(vRho, 0.0, 0.0, 1.0); }`;
const GPW_RED = `uniform sampler2D tH, tDir, tCen; uniform vec4 uHa[4], uHb[4]; uniform float uDr, uRa, uRb;
float px(float x, float y) { return texture2D(tH, (vec2(x, y) + 0.5) / vec2((PER + 1.0) * SC, RG * SR)).r; }
float col(float v, float y) { v = mod(v + PER * SC, PER * SC); float m = px(v, y); if (v < SC) m = max(m, px(v + PER * SC, y)); return m; }   // (a column and, round spoke 0, its twin a turn on)
void main() { vec2 q = floor(gl_FragCoord.xy); float j = mod(q.x, PER), i = q.y, m = 0.0;
  // the texels between this spoke's two neighbours and between its two neighbouring rows (a point anywhere between two spokes / rows
  // lifts both ends of the chord / span over it): columns of angle j - 1 .. j + 1, rows i - 1 .. i + 1 (texel row y holds (y + 0.5) / SR - 0.5)
  float ya = (i - 0.5) * SR;
  for (int a = 0; a < 2 * SRI; a++) { float y = ya + float(a); if (y < 0.0 || y >= RG * SR) continue;
    for (int b = 0; b < 2 * SCI; b++) m = max(m, col(j * SC + float(b) - 0.5 * SC, y)); }
  // the hands' capsules: a hard exit along this spoke (each sphere along the capsule taken as if it lay in the row's plane within a row of it)
  vec3 c = texture2D(tCen, vec2(0.5, (i + 0.5) / RG)).xyz, dir = texture2D(tDir, (q + 0.5) / vec2(CG, RG)).xyz, tn = texture2D(tCen, vec2(0.5, (min(i + 1.0, RG - 1.0) + 0.5) / RG)).xyz - texture2D(tCen, vec2(0.5, (max(i - 1.0, 0.0) + 0.5) / RG)).xyz;
  tn = normalize(tn);
  if (i >= uRa && i <= uRb) for (int k = 0; k < 4; k++) { if (uHa[k].w <= 0.0) continue; for (int f = 0; f <= 4; f++) { vec3 sp = mix(uHa[k].xyz, uHb[k].xyz, float(f) * 0.25) - c; float al = dot(sp, tn), R = uHa[k].w + uHb[k].w;
    if (abs(al) > uDr + R && !(i > RG - 1.5 && al > 0.0 && al < 0.4)) continue; vec3 v = sp - al * tn; float tc = dot(v, dir), h2 = R * R - (dot(v, v) - tc * tc); if (h2 > 0.0 && tc > 0.0 && tc - sqrt(h2) < CAP) m = max(m, tc + sqrt(h2)); } }
  gl_FragColor = vec4(m, 0.0, 0.0, 1.0); }`;
function gpwRastBuild() {
  const RG = GPW.RG, CG = GPW.CG, PER = CG - 1, D = GPW.dir, C = GPW.cen, T = GPW.tan, F = new Float32Array(RG * 16);
  for (let I = 0; I < RG; I++) { const o = I * CG * 4, ex = D[o], ey = D[o + 1], ez = D[o + 2], fx = D[o + 4], fy = D[o + 5], fz = D[o + 6], tx = T[I * 3], ty = T[I * 3 + 1], tz = T[I * 3 + 2];
    let bx = ty * ez - tz * ey, by = tz * ex - tx * ez, bz = tx * ey - ty * ex; if (fx * bx + fy * by + fz * bz < 0) { bx = -bx; by = -by; bz = -bz; }   // (which way round the spokes run: as gpwSplat)
    F.set([C[I * 4], C[I * 4 + 1], C[I * 4 + 2], 1, tx, ty, tz, 0, ex, ey, ez, 0, bx, by, bz, 0], I * 16); }
  GPW.tFrm = gpuTex(F, 4, RG);
  GPW.rtH = new THREE.WebGLRenderTarget(CG * GPW_SC, RG * GPW_SR, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false, generateMipmaps: false });
  GPW.rtE = gpuRT(CG, RG);
  const def = GPW_DEF + "#define SC " + GPW_SC.toFixed(1) + "\n#define SR " + GPW_SR.toFixed(1) + "\n#define SCI " + GPW_SC + "\n#define SRI " + GPW_SR + "\n#define NCAP " + GPW_NCAP + "\n#define CAP " + (GUL_R + 0.8).toFixed(3) + "\n";
  GPW.mRast = new THREE.ShaderMaterial({ vertexShader: def + GPW_RAST_VS, fragmentShader: def + GPW_RAST_FS, side: THREE.DoubleSide, depthTest: true, depthWrite: true, blending: THREE.NoBlending,
    uniforms: { tFrm: { value: GPW.tFrm }, uA: { value: 0 }, uN: { value: 0 }, uBr: { value: 0 }, uNC: { value: 0 }, uCa: { value: new Float32Array(GPW_NCAP * 4) }, uCb: { value: new Float32Array(GPW_NCAP * 4) } } });
  GPW.mRastN = GPW.mRast.clone(); GPW.mRastN.uniforms = GPW.mRast.uniforms; GPW.mRast.skinning = true;   // (two: three r128 keeps one program per material whatever the mesh, so a skinned and an unskinned mesh cannot share it)
  GPW.mRed = gpuPass(def + GPW_RED, { tH: { value: GPW.rtH.texture }, tDir: { value: GPW.tDir }, tCen: { value: GPW.tCen }, uHa: { value: new Float32Array(16) }, uHb: { value: new Float32Array(16) }, uDr: { value: GUL_LEN / (RG - 1) }, uRa: { value: 0 }, uRb: { value: -1 } });
  GPW.rScene = new THREE.Scene(); GPW.rScene.autoUpdate = false; GPW.rScene.overrideMaterial = GPW.mRast;
  GPW.rSceneN = new THREE.Scene(); GPW.rSceneN.autoUpdate = false; GPW.rSceneN.overrideMaterial = GPW.mRastN; GPW.lsS = []; GPW.lsN = [];
  GPW.rCam = new THREE.OrthographicCamera(-1e4, 1e4, 1e4, -1e4, -1e4, 1e4);   // (nothing culled: the shader places every vertex itself)
  GPW.ccol = new THREE.Color();
}
function gpwClear(rt) { const prev = renderer.getRenderTarget(), ca0 = renderer.getClearAlpha(); renderer.getClearColor(GPW.ccol); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(true, true, false); renderer.setClearColor(GPW.ccol, ca0); renderer.setRenderTarget(prev); }
const GPW_TRUNK = MAW_LO ? GPW_TMG : 0.002;   // (round 11, detailed: her trunk and legs at 2 mm, their drawn surface is exact now; PS1 keeps GPW_TMG: at half it its gullet clip steps went 5 -> 8)
// per capsule: the margin her surface keeps from the wall (by which part of her the vertex is nearest)
function gpwCapMargin(nm) {
  if (GPW_FACEP.has(nm)) return GPW_TMG + GPW_FACE;
  if (nm.startsWith("tail")) return GPW_TMG + 0.015;
  if (/^(hips|chest|pouch|neck|thigh|shin)/.test(nm)) return GPW_TRUNK;
  return GPW_TMG + 0.008;
}
/* the rows she spans (her capsules' ends, +- their radius), the window the shader searches, and her capsules for the margins */
function gpwRaster(t) {
  GPW.ra = 1; GPW.rb = 0;
  if (!(gutS.body && t >= T_IN - 0.3 && t < T_FALL + 0.1) || BP.t === null) { gpwClear(GPW.rtE); return false; }
  const RG = GPW.RG, CG = GPW.CG, dr = GUL_LEN / (RG - 1), hm = herM(t), a = Math.max(0, Math.floor((hm - GPW_WIN) / dr)), b = Math.min(RG - 1, Math.ceil((hm + GPW_WIN) / dr)), C = GPW.cen, T = GPW.tan;
  const rowOf = (x, y, z) => { let best = 1e9, fi = -1;
    for (let i = a; i < b; i++) { const p0 = (x - C[i * 4]) * T[i * 3] + (y - C[i * 4 + 1]) * T[i * 3 + 1] + (z - C[i * 4 + 2]) * T[i * 3 + 2], p1 = (x - C[i * 4 + 4]) * T[i * 3 + 3] + (y - C[i * 4 + 5]) * T[i * 3 + 4] + (z - C[i * 4 + 6]) * T[i * 3 + 5];
      if (p0 >= 0 && p1 < 0) { const d = hyp3(x - C[i * 4], y - C[i * 4 + 1], z - C[i * 4 + 2]); if (d < best) { best = d; fi = i; } } }
    return fi; };
  const A = BP.a, B = BP.b, Rr = BP.r, ca = GPW.mRast.uniforms.uCa.value, cb = GPW.mRast.uniforms.uCb.value, nc = Math.min(GPW_NCAP, BP.n); let r0 = RG, r1 = -1;
  for (let k = 0; k < nc; k++) { const o = k * 3; ca.set([A[o], A[o + 1], A[o + 2], Rr[k]], k * 4); cb.set([B[o], B[o + 1], B[o + 2], gpwCapMargin(BP.part[k])], k * 4);
    const ext = Math.ceil((Rr[k] + 0.03) / dr) + 1;
    for (const P of [A, B]) { const i = rowOf(P[o], P[o + 1], P[o + 2]); if (i < 0) continue; r0 = Math.min(r0, i - ext); r1 = Math.max(r1, i + 1 + ext); } }
  if (r1 < 0) { gpwClear(GPW.rtE); return false; }
  GPW.ra = Math.max(0, r0); GPW.rb = Math.min(RG - 1, r1);
  const hu = GPW.mRed.uniforms, ha = hu.uHa.value, hb = hu.uHb.value; ha.fill(0); hb.fill(0); hu.uRa.value = GPW.ra; hu.uRb.value = GPW.rb;
  GPW_HANDS.forEach((nm, q) => { const k = BP.part.indexOf(nm); if (k < 0) return; const o = k * 3; ha.set([A[o], A[o + 1], A[o + 2], BP.r[k]], q * 4); hb.set([B[o], B[o + 1], B[o + 2], GPW_HMG], q * 4); });
  const u = GPW.mRast.uniforms; u.uA.value = a; u.uN.value = b - a + 1; u.uNC.value = nc;
  // draw her (her own meshes, as they stand; nothing reparented: the scene only lends its children list)
  const prev = renderer.getRenderTarget(), ac = renderer.autoClear, sh = renderer.shadowMap.autoUpdate, ca0 = renderer.getClearAlpha(); renderer.getClearColor(GPW.ccol);
  renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(GPW.rtH); renderer.setClearColor(0x000000, 0); renderer.clear(true, true, false);
  const LS = GPW.lsS, LN = GPW.lsN; LS.length = LN.length = 0;
  char.traverse((m) => { if (!m.isMesh) return; for (let q = m; q && q !== char; q = q.parent) if (!q.visible) return; (m.isSkinnedMesh ? LS : LN).push(m); });
  GPW.rScene.children = LS; GPW.rSceneN.children = LN;   // (her meshes themselves, already placed: nothing reparented, the scenes only lend their children lists)
  for (let br = 0; br < 3; br++) { u.uBr.value = br; GPC_RENDER(GPW.rScene, GPW.rCam); GPC_RENDER(GPW.rSceneN, GPW.rCam); }
  GPW.rScene.children = []; GPW.rSceneN.children = [];
  renderer.setClearColor(GPW.ccol, ca0); renderer.setRenderTarget(prev); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sh;
  gpuRun(GPW.mRed, GPW.rtE);
  return true;
}
function gpwBuild() {
  const RG = GPW.RG, CG = GPW.CG, RC = GUL_SEGF + 1, CC = GUL_RADF + 1;
  GPW.rtA = gpuRT(CG, RG); GPW.rtB = gpuRT(CG, RG);
  GPW.tRK = gpuTex(GPW.rk, CC, RC, THREE.RedFormat); GPW.tCol = gpuTex(GPW.col, CC, RC); GPW.hold = new Float32Array(CC * RC * 4); GPW.tHold = gpuTex(GPW.hold, CC, RC); GPW.holdOn = false; GPW.tEx = gpuTex(GPW.ex, CG, RG, THREE.RedFormat);
  GPW.tRow = gpuTex(GPW.row, 1, RG); GPW.tDir = gpuTex(GPW.dir, CG, RG); GPW.tCen = gpuTex(GPW.cen, 1, RG);
  const dr = GUL_LEN / (RG - 1);
  GPW.mSetup = gpuPass(GPW_SETUP, { tRK: { value: GPW.tRK }, tEx: { value: GPW.tEx } });
  GPW.mEB = gpuPass(GPW_EB, { tS: { value: null }, uS: { value: 1 }, uDr: { value: dr }, tEx: { value: GPW.tEx }, uTol: { value: GPW_TOL } });
  GPW.mDil = gpuPass(GPW_DIL, { tS: { value: null }, uS: { value: 1 }, uDr: { value: dr }, uSlope: { value: GPW_SLOPE } });
  GPW.mRel = gpuPass(GPW_REL, { tS: { value: null }, uS: { value: 1 }, uDr: { value: dr }, tRow: { value: GPW.tRow }, uFloor: { value: GPW_FLOOR }, uInit: { value: 0 } });
  // the drawn mesh: the grid, every vertex placed in the vertex shader from the solved radius
  const n = RG * CG, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), ij = new Float32Array(n * 2), idx = [];
  for (let I = 0; I < RG; I++) for (let J = 0; J < CG; J++) { const v = I * CG + J, o = v * 4;
    for (let k = 0; k < 3; k++) pos[v * 3 + k] = GPW.cen[I * 4 + k] + GPW.dir[o + k] * GUL_R;
    uv[v * 2] = I / (RG - 1) * GUL_XL; uv[v * 2 + 1] = J / (CG - 1); ij[v * 2] = J; ij[v * 2 + 1] = I; }
  for (let I = 1; I < RG; I++) for (let J = 1; J < CG; J++) { const a = (I - 1) * CG + J - 1, b = I * CG + J - 1, c = I * CG + J, d = (I - 1) * CG + J; idx.push(a, b, d, b, c, d); }   // (TubeGeometry's winding)
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setAttribute("gpuIJ", new THREE.BufferAttribute(ij, 2)); geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  geo.setIndex(idx); geo.boundingSphere = gullet.geometry.boundingSphere.clone(); GPW.idx = geo.index.array;
  const mat = fleshify(new THREE.MeshPhongMaterial({ color: 0x8a7070, map: gulletTex, bumpMap: gulletBump, bumpScale: 0.016, vertexColors: true, side: THREE.DoubleSide, specular: 0x1a1010, shininess: 120 }),
    { breathe: true, vein: gutVeinMask, rep: [1 / 3, 2 / GUL_TILE_V], veinCol: 0xb02838, veinBase: 0.03, wave: -6, waveK: 6, rimCol: 0x701628, rim: 0.3 });
  for (const k in mat.userData.flesh) mat.userData.flesh[k] = gutMat.userData.flesh[k];   // (the same uniform objects as the CPU wall's: the beat, the breath, the hunger)
  const gu = { gpuS: { value: GPW.rtA.texture }, gpuDir: { value: GPW.tDir }, gpuCen: { value: GPW.tCen }, gpuCol: { value: GPW.tCol }, gpuHold: { value: GPW.tHold } };
  const d = Object.getOwnPropertyDescriptor(mat, "onBeforeCompile"), k = Object.getOwnPropertyDescriptor(mat, "customProgramCacheKey");
  Object.defineProperty(mat, "onBeforeCompile", { configurable: true, get: () => { const f = d.get(); return (sh, r) => { gpwPatch(sh, gu); f(sh, r); }; }, set: d.set });
  Object.defineProperty(mat, "customProgramCacheKey", { configurable: true, get: () => { const f = k.get(); return () => "gpw|" + f(); }, set: k.set });
  if (GPW_RAST) { gpwRastBuild(); GPW.mSetup.uniforms.tEx.value = GPW.mEB.uniforms.tEx.value = GPW.rtE.texture; }
  GPW.gu = gu; GPW.mat = mat; GPW.mesh = new THREE.Mesh(geo, mat); GPW.mesh.receiveShadow = true; GPW.mesh.visible = false; GPW.mesh.name = "gpuGullet"; gullet.add(GPW.mesh);
}
function gpwPatch(sh, gu) {
  Object.assign(sh.uniforms, gu);
  sh.vertexShader = GPW_DEF + `uniform sampler2D gpuS, gpuDir, gpuCen, gpuCol, gpuHold; attribute vec2 gpuIJ; vec3 gP;
vec3 gpuCenAt(float i) { return texture2D(gpuCen, vec2(0.5, (i + 0.5) / RG)).xyz; }
vec3 gpuHoldAt(vec2 q) { q *= 0.5; vec2 a = min(floor(q), vec2(CC - 2.0, RC - 2.0)), f = q - a;   // (the second ring's lip held to the tube, 12a gulEndHold: the CPU grid's offsets)
  vec3 c00 = texture2D(gpuHold, (a + 0.5) / vec2(CC, RC)).rgb, c10 = texture2D(gpuHold, (a + vec2(1.5, 0.5)) / vec2(CC, RC)).rgb, c01 = texture2D(gpuHold, (a + vec2(0.5, 1.5)) / vec2(CC, RC)).rgb, c11 = texture2D(gpuHold, (a + 1.5) / vec2(CC, RC)).rgb;
  return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y); }
vec3 gpuPos(float j, float i) { j = mod(j + PER, PER); i = clamp(i, 0.0, RG - 1.0); vec2 q = (vec2(j, i) + 0.5) / vec2(CG, RG); vec3 p = gpuCenAt(i) + texture2D(gpuDir, q).xyz * texture2D(gpuS, q).x; if (i > RG - 60.0) p += gpuHoldAt(vec2(j, i)); return p; }
vec3 gpuColAt(vec2 q) { q *= 0.5; vec2 a = min(floor(q), vec2(CC - 2.0, RC - 2.0)), f = q - a;
  vec3 c00 = texture2D(gpuCol, (a + 0.5) / vec2(CC, RC)).rgb, c10 = texture2D(gpuCol, (a + vec2(1.5, 0.5)) / vec2(CC, RC)).rgb, c01 = texture2D(gpuCol, (a + vec2(0.5, 1.5)) / vec2(CC, RC)).rgb, c11 = texture2D(gpuCol, (a + 1.5) / vec2(CC, RC)).rgb;
  return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y); }
` + sh.vertexShader
    .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
  gP = gpuPos(gpuIJ.x, gpuIJ.y);
  { vec3 gN = cross(gpuPos(gpuIJ.x + 1.0, gpuIJ.y) - gpuPos(gpuIJ.x - 1.0, gpuIJ.y), gpuPos(gpuIJ.x, gpuIJ.y + 1.0) - gpuPos(gpuIJ.x, gpuIJ.y - 1.0));
    if (dot(gN, gP - gpuCenAt(gpuIJ.y)) < 0.0) gN = -gN; objectNormal = normalize(gN); }`)
    .replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed = gP;")
    .replace("#include <color_vertex>", "#include <color_vertex>\n#ifdef USE_COLOR\n  vColor = gpuColAt(gpuIJ);\n#endif");
}
// which of her samples are round her face (head, muzzle: the wall keeps GPW_FACE more off them)
const GPW_FACEP = new Set(["head", "muzzle", "earL", "earR", "hair0", "hair1", "hair2", "hair3"]);
function gpwSplat(t) {
  const RG = GPW.RG, CG = GPW.CG, PER = CG - 1, EX = GPW.ex;
  if (GPW.rb >= GPW.ra) EX.fill(0, GPW.ra * CG, (GPW.rb + 1) * CG); GPW.ra = 1; GPW.rb = 0;
  if (!(gutS.body && t >= T_IN - 0.3 && t < T_FALL + 0.1)) return;
  const hm = herM(t), dr = GUL_LEN / (RG - 1), a = Math.max(0, Math.floor((hm - 1.4) / dr)), b = Math.min(RG - 1, Math.ceil((hm + 1.4) / dr));
  slvSkin(); const SM = SLV_SM, P = SM.P, K = SM.K, PAD = SM.PAD, n = SM.n;
  if (!GUL_TF.cls || GUL_TF.cls.length !== n) GUL_TF.cls = gulTightCls(); const CL = GUL_TF.cls;
  const C = GPW.cen, T = GPW.tan, D = GPW.dir, ch = 1 / Math.cos(Math.PI / PER), fc = [];
  for (let i = 0; i < BP.n; i++) if (GPW_FACEP.has(BP.part[i])) fc.push(i);
  let r0 = RG, r1 = -1, iPrev = a;
  for (let q = 0; q < n; q++) { if (K[q] < 0) continue; const px = P[q * 3], py = P[q * 3 + 1], pz = P[q * 3 + 2];
    const pl = (r) => (px - C[r * 4]) * T[r * 3] + (py - C[r * 4 + 1]) * T[r * 3 + 1] + (pz - C[r * 4 + 2]) * T[r * 3 + 2];
    // the row whose plane is just behind it (from the last sample's: her samples come bone by bone)
    let i = Math.min(b - 1, Math.max(a, iPrev)); if (pl(i) < 0) { while (i > a && pl(i) < 0) i--; if (pl(i) < 0) continue; } else { while (i + 1 <= b && pl(i + 1) >= 0) i++; if (i >= b) continue; }
    iPrev = i;
    let face = false; for (const k of fc) { if (capDist(k, px, py, pz) < BP.r[k] + 0.03) { face = true; break; } }
    const e = face ? PAD[q] + GPW_TMG + GPW_FACE : CL[q] === 1 ? 0.5 * PAD[q] + GPW_TMG : PAD[q] + GPW_TMG + (CL[q] === 2 ? 0.015 : 0.008);
    for (let r = Math.max(a, i - 1); r <= Math.min(b, i + 2); r++) {
      const cx = C[r * 4], cy = C[r * 4 + 1], cz = C[r * 4 + 2], tx = T[r * 3], ty = T[r * 3 + 1], tz = T[r * 3 + 2];
      let vx = px - cx, vy = py - cy, vz = pz - cz; const dd = vx * tx + vy * ty + vz * tz; vx -= dd * tx; vy -= dd * ty; vz -= dd * tz; const rho = Math.hypot(vx, vy, vz); if (rho < 1e-4) continue;
      const o0 = r * CG * 4, ex = D[o0], ey = D[o0 + 1], ez = D[o0 + 2], fx = D[o0 + 4], fy = D[o0 + 5], fz = D[o0 + 6];
      const bx = ty * ez - tz * ey, by = tz * ex - tx * ez, bz = tx * ey - ty * ex, sg = fx * bx + fy * by + fz * bz >= 0 ? 1 : -1;
      let th = Math.atan2(sg * (vx * bx + vy * by + vz * bz), vx * ex + vy * ey + vz * ez); if (th < 0) th += 2 * Math.PI;
      const fj = th / (2 * Math.PI) * PER, j0 = Math.floor(fj);
      for (let j = j0 + 1 - GPW_TJ; j <= j0 + GPW_TJ; j++) { const jj = ((j % PER) + PER) % PER, da = (fj - j) * 2 * Math.PI / PER, x = rho * Math.cos(da) * ch + e, v = r * CG + jj; if (x > EX[v]) EX[v] = x; }
      if (r < r0) r0 = r; if (r > r1) r1 = r;
    }
  }
  for (let r = r0; r <= r1; r++) EX[r * CG + PER] = EX[r * CG];
  GPW.ra = r0; GPW.rb = r1;
}
function capDist(k, x, y, z) {   // distance from a point to capsule k's segment
  const A = BP.a, B = BP.b, o = k * 3, abx = B[o] - A[o], aby = B[o + 1] - A[o + 1], abz = B[o + 2] - A[o + 2], l2 = abx * abx + aby * aby + abz * abz;
  const s = l2 > 1e-9 ? clamp(((x - A[o]) * abx + (y - A[o + 1]) * aby + (z - A[o + 2]) * abz) / l2, 0, 1) : 0;
  return hyp3(x - A[o] - s * abx, y - A[o + 1] - s * aby, z - A[o + 2] - s * abz);
}
// per row: how much the wrap draws the wall onto her (x) and the gap it leaves (y); the same clocks as 12a gulPass
const GPW_HAS = new Float32Array(GPW.RG);
function gpwRows(t) {
  const RG = GPW.RG, CG = GPW.CG, RW = GPW.row, EX = GPW.ex, C = GPW.cen; RW.fill(0);
  if (GPW.rb < GPW.ra) return;
  const near = gutS.body && t >= T_IN - 0.3, wrap0 = near ? lerp(gulWrap(t), 1, pulseZone(t)) * (1 - slvGulOn(t)) : 0; if (wrap0 <= 0) return;
  const pzW = near ? pulseZone(t) : 0, pR = pzW > 0 ? pulseAt(t) : null, pAll = pR ? 0.45 * pR.e * pR.s : 0, cp = GUT_REST.lens || cam.position, dr = GUL_LEN / (RG - 1);
  GPW_HAS.fill(0); if (GPW_RAST) GPW_HAS.fill(1, GPW.ra, GPW.rb + 1); else for (let r = GPW.ra; r <= GPW.rb; r++) { let h = 0; for (let j = 0; j < CG; j++) if (EX[r * CG + j] > 0) { h = 1; break; } GPW_HAS[r] = h; }
  for (let I = Math.max(0, GPW.ra - 12); I <= Math.min(RG - 1, GPW.rb + 12); I++) {
    let m = 0; for (let d = -12; d <= 12; d++) { const q = I + d; if (q >= 0 && q < RG && GPW_HAS[q]) m = Math.max(m, 1 - sst((Math.abs(d) - 2) / 10)); }
    if (m <= 0) continue; const um = I * dr, dc = hyp3(C[I * 4] - cp.x, C[I * 4 + 1] - cp.y, C[I * 4 + 2] - cp.z);
    const w = wrap0 * m * sm(0, 8, I) * sm(0, 12, RG - 1 - I) * sst((dc - GUL_LENS_R) / 0.3);
    const pRg = pzW > 0 ? Math.min(1, 1.4 * pulseRing(t, um)) : 0;
    RW[I * 4] = w; RW[I * 4 + 1] = PULSE_TON * pzW * (1 - Math.max(pRg, pAll));
  }
}
function gpwShow(on) {
  if (!GPW.mesh) return; GPW.mesh.visible = on; GPW.live = on;
  if (on) gullet.layers.disable(0); else gullet.layers.enable(0);
}
/* once a frame, from gutAnim after the gullet's CPU pass */
function gpwFrame(t) {
  const act = GPW.on && gullet.visible && t > T_GULP - 0.7 && t < T_FALL + 0.6;
  gpwShow(act); if (!act) return;
  gpwSync(); GPW.t = t; if (GPW.holdOn) { GPW.hold.fill(0); GPW.tHold.needsUpdate = true; GPW.holdOn = false; }
  const t0 = performance.now(), m = GPW.mat, g = gutMat;
  m.color.copy(g.color); m.specular.copy(g.specular); m.shininess = g.shininess; m.emissive.copy(g.emissive); m.bumpScale = g.bumpScale; m.map = g.map; m.bumpMap = g.bumpMap;   // (the styles retint the CPU wall's material)
  GPW.rk.set(GUL_RK); GPW.tRK.needsUpdate = true;
  { const ca = gullet.geometry.attributes.color.array, CO = GPW.col; for (let v = 0, n = ca.length / 3; v < n; v++) { CO[v * 4] = ca[v * 3]; CO[v * 4 + 1] = ca[v * 3 + 1]; CO[v * 4 + 2] = ca[v * 3 + 2]; CO[v * 4 + 3] = 1; } GPW.tCol.needsUpdate = true; }
  const t1 = performance.now(); if (GPW_RAST) gpwRaster(t); else { gpwSplat(t); GPW.tEx.needsUpdate = true; } gpwRows(t); GPW.tRow.needsUpdate = true; const t2 = performance.now();
  let src = GPW.rtA, dst = GPW.rtB;
  gpuRun(GPW.mSetup, src);
  const step = (mt, s) => { mt.uniforms.tS.value = src.texture; mt.uniforms.uS.value = s; gpuRun(mt, dst); const x = src; src = dst; dst = x; };
  for (let k = 0; k < GPW_EB_N; k++) step(GPW.mEB, 1);
  for (const s of GPW_DIL_S) step(GPW.mDil, s);
  GPW.mRel.uniforms.uInit.value = 1; step(GPW.mRel, 1); GPW.mRel.uniforms.uInit.value = 0;
  for (const s of GPW_REL_S) step(GPW.mRel, s);
  GPW.fin = src; GPW.gu.gpuS.value = src.texture;   // (the draw reads the last target written)
  const t3 = performance.now(); gpwBack(); const t4 = performance.now();
  GPW.prof = { inputs: t1 - t0, splat: t2 - t1, passes: t3 - t2, back: t4 - t3, wait: 0 };   // (ms of CPU; `wait`: filled by gpwSync, how long the fetch waited for the GPU)
  GPW.ms = performance.now() - t0; GPW.t = t;
}
/* the rows round her back into the CPU wall's grid (gulWall.WS: every 2nd row and spoke of this one), so what sits on the wall - the
   labyrinth's strands and glands, the drips, the collars' feet, the checks that read WS - sits on the wall as drawn. Only the rows the
   wrap or her push touched (~100 rows).
   Round 11: no longer a synchronous read. gpwBack ISSUES it (readPixels into a pixel-pack buffer + a fence, right after the passes);
   gpwSync FETCHES it as late as the frame allows (12a: before the stomach's neck when the rows read back reach the gullet's end, else
   just before the strands), so the GPU solves while the CPU does the sphincters, the lobes, the rings. Same frame, same solve: WS is
   exactly what it was (seek-safe as before); only the wait is gone where the GPU is quicker than that CPU work (any real GPU: ~0.3 ms
   of passes). GPW.prof.wait says how long the fetch still waited; on SwiftShader (headless) the GPU is the CPU, so it waits. */
function gpwBack() {
  GPW.pend = false; if (GPW.rb < GPW.ra) return;
  const CG = GPW.CG, i0 = Math.max(0, GPW.ra - 14) & ~1, i1 = Math.min(GPW.RG - 1, GPW.rb + 14), n = i1 - i0 + 1, gl = renderer.getContext();
  if (!GPW.bk || GPW.bk.length < GPW.RG * CG * 4) GPW.bk = new Float32Array(GPW.RG * CG * 4);
  if (!GPW.pbo) { GPW.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, GPW.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, GPW.RG * CG * 16, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
  const prev = renderer.getRenderTarget(); renderer.setRenderTarget(GPW.fin);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, GPW.pbo); gl.readPixels(0, i0, CG, n, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  renderer.setRenderTarget(prev);
  if (GPW.fence) gl.deleteSync(GPW.fence); GPW.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  GPW.bi0 = i0; GPW.bi1 = i1; GPW.bn = n; GPW.pend = true;
}
// does this frame's read-back reach the gullet's last rows (the stomach's neck is sewn to the last one)?
const gpwNearEnd = () => GPW.pend && GPW.bi1 >= GPW.RG - 3;
function gpwSync() {
  if (!GPW.pend) return; GPW.pend = false;
  const t0 = performance.now(), gl = renderer.getContext(), CG = GPW.CG, C = GPW.cen, D = GPW.dir, cols = gulWall.colsF, WS = gulWall.WS, i0 = GPW.bi0, i1 = GPW.bi1, n = GPW.bn;
  const st = gl.clientWaitSync(GPW.fence, 0, 0); GPW.ready = st === gl.ALREADY_SIGNALED || st === gl.CONDITION_SATISFIED;
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, GPW.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, GPW.bk, 0, n * CG * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  gl.deleteSync(GPW.fence); GPW.fence = null;
  for (let I = i0; I <= i1; I += 2) { const r = I >> 1;
    for (let c = 0; c < cols; c++) { const J = 2 * c, rho = GPW.bk[((I - i0) * CG + J) * 4], o = (r * cols + c) * 3, d = (I * CG + J) * 4;
      WS[o] = C[I * 4] + D[d] * rho; WS[o + 1] = C[I * 4 + 1] + D[d + 1] * rho; WS[o + 2] = C[I * 4 + 2] + D[d + 2] * rho; } }
  if (GPW.prof) GPW.prof.wait = performance.now() - t0;
  if (RING_HOLD && i1 >= GPW.RG - 3) gpwHold();
}
/* the second ring's lip (12a gulEndHold) on this wall: the solve moves a vertex only along its spoke, so it cannot draw the lip back up the
   tube from under her: it stretched it out along her legs, a sack beside them (the user's notes 5 and 6). The CPU hold is run on the rows
   just read back and its offsets drawn (gpuHold, the CPU grid's) */
function gpwHold() { const W = gulWall, WS = W.WS, rows = W.rowsF, cols = W.colsF, r0 = Math.max(1, rows - 29), n0 = r0 * cols * 3, H = GPW.hold, T = GPW.hTmp || (GPW.hTmp = new Float32Array((rows - r0) * cols * 3));
  T.set(WS.subarray(n0, rows * cols * 3)); gulEndHold(GPW.t, rows, cols, WS, gulF.C, gulF.T); let any = false;
  for (let k = 0, v = r0 * cols; k < T.length; k += 3, v++) { const dx = WS[n0 + k] - T[k], dy = WS[n0 + k + 1] - T[k + 1], dz = WS[n0 + k + 2] - T[k + 2]; H[v * 4] = dx; H[v * 4 + 1] = dy; H[v * 4 + 2] = dz; if (dx !== 0 || dy !== 0 || dz !== 0) any = true; }
  if (any || GPW.holdOn) GPW.tHold.needsUpdate = true; GPW.holdOn = any; }
/* tools only: the solved grid read back to the CPU (positions, outward normals, the index, row centres) */
function gpwRead() {
  if (!GPW.live || !GPW.fin) return null; gpwSync();
  const RG = GPW.RG, CG = GPW.CG, PER = CG - 1, px = GPW.px, C = GPW.cen, D = GPW.dir;
  renderer.readRenderTargetPixels(GPW.fin, 0, 0, CG, RG, px);
  if (!GPW.rgeo) { GPW.rgeo = new THREE.BufferGeometry(); GPW.rgeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(RG * CG * 3), 3)); GPW.rgeo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(RG * CG * 3), 3)); GPW.rgeo.setIndex(Array.from(GPW.idx));
    GPW.centers = []; for (let I = 0; I < RG; I++) GPW.centers.push(new V(C[I * 4], C[I * 4 + 1], C[I * 4 + 2])); GPW.rmesh = new THREE.Mesh(GPW.rgeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); }
  const P = GPW.rgeo.attributes.position.array, N = GPW.rgeo.attributes.normal.array, rho = new Float32Array(RG * CG);
  for (let v = 0; v < RG * CG; v++) rho[v] = px[v * 4];
  const pos = (I, J, out) => { J = ((J % PER) + PER) % PER; I = Math.max(0, Math.min(RG - 1, I)); const v = I * CG + J, r = rho[v]; out[0] = C[I * 4] + D[v * 4] * r; out[1] = C[I * 4 + 1] + D[v * 4 + 1] * r; out[2] = C[I * 4 + 2] + D[v * 4 + 2] * r; return out; };
  const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], d = [0, 0, 0], p = [0, 0, 0];
  for (let I = 0; I < RG; I++) for (let J = 0; J < CG; J++) { const v = I * CG + J; pos(I, J, p); P[v * 3] = p[0]; P[v * 3 + 1] = p[1]; P[v * 3 + 2] = p[2];
    pos(I, J + 1, a); pos(I, J - 1, b); pos(I + 1, J, c); pos(I - 1, J, d); const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], wx = c[0] - d[0], wy = c[1] - d[1], wz = c[2] - d[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; if (nx * (p[0] - C[I * 4]) + ny * (p[1] - C[I * 4 + 1]) + nz * (p[2] - C[I * 4 + 2]) < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1; N[v * 3] = nx / l; N[v * 3 + 1] = ny / l; N[v * 3 + 2] = nz / l; }
  GPW.rgeo.attributes.position.needsUpdate = GPW.rgeo.attributes.normal.needsUpdate = true; GPW.rgeo.computeBoundingSphere(); GPW.rgeo.computeBoundingBox();
  return { mesh: GPW.rmesh, geometry: GPW.rgeo, userData: { centers: GPW.centers }, visible: true, rows: RG, cols: CG, rho, ex: GPW.ex, row: GPW.row, t: GPW.t };
}
if (GPW.req) { if (gpuOK()) { try { gpwBuild(); GPW.on = true; } catch (e) { GPW.why = String(e && e.message || e); console.warn("GPU walls: falling back to the CPU walls:", GPW.why); } } else { GPW.why = GPC.why; console.warn("GPU walls: falling back to the CPU walls:", GPW.why); } }
GPW.fn = { raster: (t) => gpwRaster(t), red: () => gpuRun(GPW.mRed, GPW.rtE), splat: (t) => gpwSplat(t) };   // (tools: timing / inspecting the raster alone)
