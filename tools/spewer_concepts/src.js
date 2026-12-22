/* Spewer head concepts (round 18, session "acid18"): a standalone design exploration for the stomach's mouthed acid spewers, not part
   of the film. Four heads (split, lamprey, sphincter, everter) on the same taunting stalk, each through its full cycle (idle taunt ->
   wind-up -> spew -> recover, P s, pure in scene time so any frame can be rendered alone), in "lit" (neutral studio) or "stomach-lit"
   (the chamber's maroon dark, her warm lamp, a dim rim) light. Everything is drawn from procedural meshes rewritten per frame (the way
   12dz's sprWriteTube does it) with one flesh shader (mottle, wrinkles, ribs, warts and papillae, veins, wet clearcoat, translucent thin
   skin with the dark fluid moving inside it); the fluid is the 12dz recipe (a lobed, glugging, necking stream, ballistic droplets that
   die on impact, an impact crown, pool ripples and bubbles). Built into docs/spewer_concepts.html by tools/build_spewer_concepts.py.
   window.SPC is the hook the clip renderer drives (design, light, time, camera). No network, no storage. */
(function () {
'use strict';
const V3 = THREE.Vector3, TAU = Math.PI * 2, P = 6.0, POOL_Y = 0.02, G = 9.8;
const S0 = 3.9, S1 = 5.1;                                          // the gush: from S0, the flow stops at S1
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), sst = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const sm = (a, b, x) => sst((x - a) / (b - a)), lerp = (a, b, f) => a + (b - a) * f, gauss = (x, w) => Math.exp(-(x * x) / (w * w));
function hash(i, s) { let h = (Math.imul(i | 0, 374761393) + Math.imul((s | 0) + 7, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function n1(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, s), hash(i + 1, s), u) * 2 - 1; }
const s2l = (h) => new THREE.Color(h).convertSRGBToLinear();

/* ================= renderer, scene, light ================= */
const canvas = document.getElementById('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(38, 1, 0.01, 40);
const U = { uTime: { value: 0 }, uSSS: { value: 0.14 } };

const stomachL = new THREE.Group(), litL = new THREE.Group(); scene.add(stomachL, litL);
stomachL.add(new THREE.HemisphereLight(s2l(0x4a1218), s2l(0x1c1606), 0.55));
const lamp = new THREE.SpotLight(s2l(0xffe8dc), 3.0, 9, 0.7, 0.85, 1.6); lamp.position.set(0.9, 1.9, 1.3); stomachL.add(lamp, lamp.target);
const rimS = new THREE.PointLight(s2l(0xa02a34), 1.4, 6, 1.5); rimS.position.set(-1.2, 1.6, -2.0); stomachL.add(rimS);
const under = new THREE.PointLight(s2l(0x5a4a1a), 0.5, 3, 1.5); under.position.set(0.2, 0.25, -0.6); stomachL.add(under);
litL.add(new THREE.HemisphereLight(0xdedede, 0x4a4844, 0.75));
const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(1.5, 2.5, 2.0); litL.add(key, key.target);
const fill = new THREE.DirectionalLight(0xc8d0ff, 0.5); fill.position.set(-2, 1, 1); litL.add(fill);
const rimL = new THREE.DirectionalLight(0xffffff, 1.1); rimL.position.set(-0.5, 1.5, -3); litL.add(rimL);

/* ================= shaders ================= */
const NOISE = `
float h3(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s / 0.9375; }
vec3 s2l(vec3 c) { return pow(c, vec3(2.2)); }
vec3 perturbN(vec3 sp, vec3 sn, vec2 dH, float fd) {
  vec3 sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, sn), r2 = cross(sn, sx); float det = dot(sx, r1) * fd;
  return normalize(abs(det) * sn - sign(det) * (dH.x * r1 + dH.y * r2)); }
`;
const VERT_PARS = 'attribute vec3 aSt; attribute vec3 aX; varying vec3 vSt; varying vec3 vX;';
/* the flesh: aSt = (metres along, angle round, region), aX = (thin skin 0..1, dark (into the throat) 0..1, local radius).
   regions: 0 stalk, 1 head skin, 2 raw inner, 3 tooth, 4 proboscis */
const FLESH_COLOR = `{
  float reg = floor(vSt.z + 0.5), rad = max(vX.z, 0.004), K = reg > 2.5 && reg < 3.5 ? 170.0 : 62.0;
  vec3 q = vec3(vSt.x * K, cos(vSt.y) * rad * K, sin(vSt.y) * rad * K);
  float fq = length(fwidth(q)) + 1e-4;                                         // q units per pixel: fine detail fades before it can alias
  #define AA(f) (1.0 - smoothstep(0.16, 0.42, fq * (f)))
  float m1 = fbm(q * 0.11), m2 = fbm(q * 0.2 + 7.3), m3 = fbm(q * 0.37 + 13.1), patchy = smoothstep(0.3, 0.72, fbm(q * 0.15 + 21.0));
  vec3 wq = q + 3.0 * vec3(fbm(q * 0.3 + 1.0), fbm(q * 0.3 + 5.0), fbm(q * 0.3 + 9.0));       // warped: wrinkles that wander, fork and fade
  float r1 = abs(2.0 * fbm(wq * vec3(0.9, 0.38, 0.38)) - 1.0), r2 = abs(2.0 * fbm(wq * vec3(2.2, 1.1, 1.1) + 17.0) - 1.0);
  float crease = clamp((1.0 - smoothstep(0.0, 0.16, r1)) * AA(1.2) * (0.3 + 0.7 * patchy) + 0.6 * (1.0 - smoothstep(0.0, 0.2, r2)) * AA(2.8) * patchy, 0.0, 1.0);
  float fine = fbm(q * vec3(2.5, 4.0, 4.0)) * AA(5.0);
  float wart = smoothstep(0.7, 0.9, vn(q * 2.0 + 31.0)) * AA(2.6) * smoothstep(0.35, 0.7, m2);
  float pap = smoothstep(0.5, 0.88, vn(q * 3.5 + 5.0)) * AA(4.5);
  float v1 = abs(fbm(q * 0.16 + vec3(0.0, 2.0, 5.0)) - 0.5), v2 = abs(fbm(q * 0.42 + vec3(4.0, 1.0, 7.0)) - 0.5);
  float vein = max((1.0 - smoothstep(0.0, 0.028, v1)) * AA(1.0) * smoothstep(0.35, 0.6, m3), 0.55 * (1.0 - smoothstep(0.0, 0.018, v2)) * AA(2.4) * smoothstep(0.45, 0.7, m1));
  float rib = (0.5 + 0.5 * sin(q.x * 1.3 + 1.5 * fbm(q * 0.2))) * AA(0.4);
  vec3 maroon = s2l(vec3(0.31, 0.06, 0.085)), bruise = s2l(vec3(0.21, 0.075, 0.17)), ochre = s2l(vec3(0.46, 0.34, 0.16)), grey = s2l(vec3(0.36, 0.33, 0.33));
  vec3 col; float h, rough = 0.42; gBump = 0.0018;
  if (reg < 1.5) {
    col = mix(maroon, bruise, smoothstep(0.3, 0.7, m1));
    col = mix(col, ochre, smoothstep(0.5, 0.78, m2) * 0.45);
    col = mix(col, grey, smoothstep(0.5, 0.8, m3) * 0.5);
    col = mix(col, col * 0.5, smoothstep(0.6, 0.8, fbm(q * 0.3 + 40.0)) * 0.8);   // darker bruises
    float st = reg < 0.5 ? 1.0 : 0.6;
    h = 0.35 * rib * st - 0.7 * crease + 0.3 * fine + 0.9 * wart + 0.6 * vein;
    col *= 0.88 + 0.14 * (1.0 - crease);
    col = mix(col, s2l(vec3(0.20, 0.11, 0.24)), vein * 0.55);
    col = mix(col, mix(ochre, grey, 0.55) * 1.05, wart * 0.5);
    rough = mix(0.5, 0.26, crease) + 0.18 * wart;
  } else if (reg < 2.5) {
    col = mix(s2l(vec3(0.38, 0.085, 0.07)), s2l(vec3(0.19, 0.04, 0.05)), m1);
    col = mix(col, ochre * 0.85, smoothstep(0.58, 0.8, m2) * 0.5);
    h = 0.9 * pap + 0.3 * fine - 0.35 * crease;
    col *= 0.8 + 0.34 * pap;
    rough = 0.2 + 0.16 * pap; gBump = 0.0014;
  } else if (reg < 3.5) {
    col = mix(s2l(vec3(0.80, 0.73, 0.58)), s2l(vec3(0.60, 0.49, 0.27)), smoothstep(0.3, 0.75, m1));   // ivory to yellowed
    col = mix(col, s2l(vec3(0.42, 0.30, 0.16)), smoothstep(0.62, 0.85, m3) * 0.5);
    col = mix(col, maroon * 0.8, smoothstep(0.88, 1.0, vX.y));                                       // gum at the root
    h = 0.15 * fine; rough = 0.16; gBump = 0.0002;
  } else {
    col = mix(s2l(vec3(0.50, 0.21, 0.19)), s2l(vec3(0.33, 0.11, 0.12)), smoothstep(0.3, 0.7, m1));   // raw, inside-out gut: wet pinkish maroon
    col = mix(col, ochre * 0.9, smoothstep(0.55, 0.8, m2) * 0.4);
    col = mix(col, bruise, smoothstep(0.55, 0.8, m3) * 0.5);
    h = -0.6 * crease + 0.5 * pap + 0.5 * vein + 0.25 * fine;
    col *= 0.86 + 0.16 * (1.0 - crease);
    col = mix(col, s2l(vec3(0.24, 0.13, 0.26)), vein * 0.5);
    rough = mix(0.32, 0.16, crease);
  }
  if (reg < 2.5 || reg > 3.5) col *= 1.0 - 0.9 * vX.y;                       // dark into the throat
  float thin = vX.x;                                                           // thin skin: waxy, the dark fluid moving inside it
  col = mix(col, s2l(vec3(0.48, 0.36, 0.32)), thin * 0.3);
  float fl = smoothstep(0.42, 0.6, fbm(q * 0.085 + vec3(-uTime * 1.3, uTime * 0.25, 0.0))) * uFill;
  col = mix(col, s2l(vec3(0.16, 0.13, 0.045)), thin * fl * 0.85);
  gSSS = col * thin * uSSS * (1.0 - 0.6 * fl);
  gH = h; gRough = clamp(rough, 0.12, 0.8);
  diffuseColor.rgb = col;
}`;
function patchCommon(sh, pars, color, extraVert) {
  sh.uniforms.uTime = U.uTime; sh.uniforms.uSSS = U.uSSS;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS + (extraVert ? extraVert[0] : ''))
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt = aSt; vX = aX;' + (extraVert ? extraVert[1] : ''));
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSt; varying vec3 vX; uniform float uTime; uniform float uSSS;\n' + NOISE + pars)
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + color)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = gRough;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = perturbN(-vViewPosition, normal, vec2(dFdx(gH), dFdy(gH)) * gBump, faceDirection);')
    .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef CLEARCOAT\nclearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.85));\n#endif')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gSSS;');
}
function fleshMat(fill) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.22, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { sh.uniforms.uFill = fill; patchCommon(sh, 'uniform float uFill; float gH, gRough, gBump; vec3 gSSS;\n', FLESH_COLOR); };
  m.customProgramCacheKey = () => 'flesh6'; m.extensions = { derivatives: true }; return m;
}
/* the acid: murky olive-brown, glossy, thicker reads darker (the core facing the lens), edges lighter; foam flecks carried along it */
const ACID_COLOR = `{
  float fc = abs(dot(normalize(vNormal), normalize(vViewPosition))), edge = 1.0 - fc;
  float f = fbm(vec3(vSt.x * 40.0 - uTime * 3.0, cos(vSt.y) * 1.6, sin(vSt.y) * 1.6 + vX.y * 4.0)), f2 = fbm(vec3(vSt.x * 110.0, cos(vSt.y) * 3.0, sin(vSt.y) * 3.0 + vX.y * 9.0));
  vec3 bile = s2l(vec3(0.13, 0.095, 0.03)), amber = s2l(vec3(0.62, 0.42, 0.1)), murk = s2l(vec3(0.3, 0.24, 0.08));
  vec3 col = mix(bile, murk, smoothstep(0.35, 0.75, f) * 0.6);                           // cloudy: darker and lighter swirls carried along
  col = mix(col, amber, pow(edge, 1.6) * 0.85);                                            // thin at the edges: light comes through, amber
  col = mix(col, s2l(vec3(0.5, 0.45, 0.3)), smoothstep(0.74, 0.86, f2) * 0.4 * (1.0 - vX.x)); // scum flecks
  gH = 0.6 * f + 0.4 * f2; gRough = 0.07; gBump = 0.0009;
  gSSS = amber * pow(edge, 2.0) * 0.55 + amber * 0.06;                                    // glowing where it is thin
  diffuseColor.rgb = col; diffuseColor.a = mix(0.97, 0.62, pow(edge, 1.5));
}`;
const acidMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, side: THREE.FrontSide });
acidMat.onBeforeCompile = (sh) => patchCommon(sh, 'float gH, gRough, gBump; vec3 gSSS;\n', ACID_COLOR); acidMat.customProgramCacheKey = () => 'acid5'; acidMat.extensions = { derivatives: true };
/* mucus: ochre-grey slime, glossy and a little see-through */
const mucusMat = new THREE.MeshPhysicalMaterial({ color: s2l(0x4e4636), roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide });
/* the pool: the acid's colour; ripples spreading from where the gush lands, foam flecks round it, a slow swell everywhere */
const poolU = { uImp: { value: new THREE.Vector2() }, uFlow: { value: 0 }, uImp2: { value: new THREE.Vector4(0, 0, 0, 0) } };
const poolMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 });
poolMat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, poolU);
  patchCommon(sh, 'uniform vec2 uImp; uniform float uFlow; uniform vec4 uImp2; varying vec3 vWp; float gH, gRough, gBump; vec3 gSSS;\n', `{
    vec2 xz = vWp.xz; float d = length(xz - uImp);
    float rip = sin(d * 95.0 - uTime * 10.0) * exp(-d * 6.0) * uFlow;
    float d2 = length(xz - uImp2.xy); rip += sin(d2 * 95.0 - uTime * 10.0) * exp(-d2 * 6.0) * uImp2.z;
    float sw = fbm(vec3(xz * 3.0, uTime * 0.15));
    gH = 0.8 * rip + 0.6 * sw; gBump = 0.004; gRough = 0.1; gSSS = vec3(0.0);
    float fo = smoothstep(0.66, 0.8, fbm(vec3(xz * 34.0 + vec2(uTime * 0.12, -uTime * 0.07), uTime * 0.2)));
    float near = exp(-d * 3.5) * (0.35 + uFlow) + exp(-d2 * 3.5) * (0.35 + uImp2.z) * uImp2.w;
    vec3 col = s2l(vec3(0.13, 0.095, 0.03)) * (0.85 + 0.3 * sw);
    col = mix(col, s2l(vec3(0.44, 0.39, 0.27)), fo * clamp(near, 0.0, 1.0) * 0.6);
    diffuseColor.rgb = col; }`, ['varying vec3 vWp;', 'vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;']);
};
poolMat.customProgramCacheKey = () => 'pool5'; poolMat.extensions = { derivatives: true };
/* the chamber wall (stomach-lit only): rugae folds, wet, maroon-brown */
const wallMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.4, side: THREE.BackSide });
wallMat.onBeforeCompile = (sh) => {
  patchCommon(sh, 'varying vec3 vOp; float gH, gRough, gBump; vec3 gSSS;\n', `{
    vec3 d = normalize(vOp);
    float w = fbm(d * 2.5 + 4.0), w2 = fbm(d * 5.0 + 11.0);
    float fold = sin(d.y * 17.0 + w * 9.0 + 3.0 * sin(atan(d.z, d.x) * 3.0 + w2 * 4.0)) * (0.6 + 0.4 * sin(atan(d.z, d.x) * 7.0 + w * 6.0));
    float ridge = smoothstep(0.0, 1.0, fold), fine = fbm(d * 36.0);
    gH = 0.8 * ridge + 0.35 * fine; gBump = 0.012; gRough = mix(0.62, 0.38, ridge); gSSS = vec3(0.0);
    vec3 col = mix(s2l(vec3(0.13, 0.035, 0.04)), s2l(vec3(0.24, 0.08, 0.07)), ridge);
    col = mix(col, s2l(vec3(0.22, 0.17, 0.09)), smoothstep(0.6, 0.8, fbm(d * 7.0 + 9.0)) * 0.35);
    diffuseColor.rgb = col * (0.75 + 0.25 * fine); }`, ['varying vec3 vOp;', 'vOp = position;']);
};
wallMat.customProgramCacheKey = () => 'wall4'; wallMat.extensions = { derivatives: true };

/* ================= the chamber ================= */
const CH = new V3(0, 1.2, 0), CHR = new V3(2.4, 1.4, 2.4);
const wallGeo = new THREE.SphereGeometry(1, 128, 80); wallGeo.setAttribute('aSt', new THREE.BufferAttribute(new Float32Array(wallGeo.attributes.position.count * 3), 3)); wallGeo.setAttribute('aX', new THREE.BufferAttribute(new Float32Array(wallGeo.attributes.position.count * 3), 3));
const wall = new THREE.Mesh(wallGeo, wallMat); wall.position.copy(CH); wall.scale.copy(CHR); scene.add(wall);
const poolGeo = new THREE.CircleGeometry(1.32, 96); poolGeo.rotateX(-Math.PI / 2); poolGeo.setAttribute('aSt', new THREE.BufferAttribute(new Float32Array(poolGeo.attributes.position.count * 3), 3)); poolGeo.setAttribute('aX', new THREE.BufferAttribute(new Float32Array(poolGeo.attributes.position.count * 3), 3));
const pool = new THREE.Mesh(poolGeo, poolMat); pool.position.y = POOL_Y; scene.add(pool);

/* ================= a surface rewritten per frame: nr rings of nc vertices round a closed loop ================= */
class Surf {
  constructor(nr, nc, mat, parent) {
    this.nr = nr; this.nc = nc; this.nv = nc + 1; const N = nr * this.nv;
    this.P = new Float32Array(N * 3); this.Nm = new Float32Array(N * 3); this.S = new Float32Array(N * 3); this.X = new Float32Array(N * 3);
    const idx = []; for (let j = 0; j < nr - 1; j++) for (let k = 0; k < nc; k++) { const a = j * this.nv + k, b = a + 1, c = a + this.nv, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setIndex(idx);
    const mk = (arr) => new THREE.BufferAttribute(arr, 3).setUsage(THREE.DynamicDrawUsage);
    this.attrs = [mk(this.P), mk(this.Nm), mk(this.S), mk(this.X)];
    g.setAttribute('position', this.attrs[0]); g.setAttribute('normal', this.attrs[1]); g.setAttribute('aSt', this.attrs[2]); g.setAttribute('aX', this.attrs[3]);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.used = nr; parent.add(this.mesh);
  }
  set(j, k, x, y, z, u, th, reg, thin, dark, rad) {
    const P = this.P, S = this.S, X = this.X; let o = (j * this.nv + k) * 3;
    for (let r = 0; r < (k === 0 ? 2 : 1); r++) { P[o] = x; P[o + 1] = y; P[o + 2] = z; S[o] = u; S[o + 1] = th + r * TAU; S[o + 2] = reg; X[o] = thin; X[o + 1] = dark; X[o + 2] = rad; o = (j * this.nv + this.nc) * 3; }
  }
  finish(used) {
    used = Math.max(2, Math.min(this.nr, used == null ? this.nr : used)); this.used = used;
    const P = this.P, Nm = this.Nm, nv = this.nv, nc = this.nc;
    for (let j = 0; j < used; j++) {
      const jp = Math.min(used - 1, j + 1), jm = Math.max(0, j - 1);
      for (let k = 0; k < nc; k++) {
        const kp = (k + 1) % nc, km = (k + nc - 1) % nc, a = (j * nv + kp) * 3, b = (j * nv + km) * 3, c = (jp * nv + k) * 3, d = (jm * nv + k) * 3;
        const tx = P[a] - P[b], ty = P[a + 1] - P[b + 1], tz = P[a + 2] - P[b + 2], ux = P[c] - P[d], uy = P[c + 1] - P[d + 1], uz = P[c + 2] - P[d + 2];
        let nx = ty * uz - tz * uy, ny = tz * ux - tx * uz, nz = tx * uy - ty * ux; const l = Math.hypot(nx, ny, nz);
        const o = (j * nv + k) * 3;
        if (l > 1e-14) { nx /= l; ny /= l; nz /= l; } else { const ul = Math.hypot(ux, uy, uz) || 1; nx = ux / ul; ny = uy / ul; nz = uz / ul; if (j === 0) { nx = -nx; ny = -ny; nz = -nz; } }
        Nm[o] = nx; Nm[o + 1] = ny; Nm[o + 2] = nz;
        if (k === 0) { const o2 = (j * nv + nc) * 3; Nm[o2] = nx; Nm[o2 + 1] = ny; Nm[o2 + 2] = nz; }
      }
    }
    for (let j = used; j < this.nr; j++) { this.P.copyWithin(j * nv * 3, (used - 1) * nv * 3, used * nv * 3); }
    this.mesh.geometry.setDrawRange(0, (used - 1) * nc * 6);
    for (const a of this.attrs) a.needsUpdate = true;
  }
  hide(h) { this.mesh.visible = !h; }
}
/* parallel-transport frames along a polyline (C: array of V3); T, N, B: arrays of V3 */
function frames(C, n, T, N, B, N0) {
  for (let j = 0; j < n; j++) { const a = C[Math.max(0, j - 1)], b = C[Math.min(n - 1, j + 1)]; T[j].subVectors(b, a).normalize(); }
  N[0].copy(N0).addScaledVector(T[0], -N0.dot(T[0])).normalize(); B[0].crossVectors(T[0], N[0]);
  for (let j = 1; j < n; j++) { N[j].copy(N[j - 1]).addScaledVector(T[j], -N[j - 1].dot(T[j])); if (N[j].lengthSq() < 1e-10) N[j].copy(B[j - 1]); N[j].normalize(); B[j].crossVectors(T[j], N[j]); }
}
const vArr = (n) => Array.from({ length: n }, () => new V3());
/* sample a Catmull-Rom profile of control points [a, r, reg, thin, dark] at nR rings, evenly by arc length (in the (a, r) plane) */
function profile(ctrl, nR, out) {
  const dense = [], L = [0], sub = 10, m = ctrl.length;
  for (let i = 0; i < m - 1; i++) for (let q = 0; q < sub; q++) {
    const f = q / sub, p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(m - 1, i + 2)];
    const cr = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * f + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f * f + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * f * f * f);
    dense.push([cr(0), Math.max(0, cr(1)), i + f]);
  }
  dense.push([ctrl[m - 1][0], ctrl[m - 1][1], m - 1]);
  for (let i = 1; i < dense.length; i++) L.push(L[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const tot = L[L.length - 1]; let q = 0;
  for (let j = 0; j < nR; j++) {
    const target = tot * j / (nR - 1); while (q < dense.length - 2 && L[q + 1] < target) q++;
    const f = (target - L[q]) / Math.max(1e-9, L[q + 1] - L[q]), a = lerp(dense[q][0], dense[q + 1][0], f), r = lerp(dense[q][1], dense[q + 1][1], f), ci = lerp(dense[q][2], dense[q + 1][2], f);
    const i0 = Math.min(m - 1, Math.floor(ci)), i1 = Math.min(m - 1, i0 + 1), g = ci - i0;
    out[j] = [a, r, Math.round(lerp(ctrl[i0][2], ctrl[i1][2], g >= 0.5 ? 1 : 0)), lerp(ctrl[i0][3], ctrl[i1][3], g), lerp(ctrl[i0][4], ctrl[i1][4], g), target, ci];
  }
  return out;
}
/* a surface of revolution about the head's axis: prof rings (from profile()), angular fn(j, th, ring) -> [radius scale, axial offset] */
const _hp = new V3();
function revolve(surf, F, prof, nR, ang, u0 = 0) {
  const nc = surf.nc;
  for (let j = 0; j < nR; j++) { const [a, r, reg, thin, dark, len] = prof[j];
    for (let k = 0; k < nc; k++) { const th = k / nc * TAU, [sc, da] = ang ? ang(j, th, prof[j]) : [1, 0], rr = r * sc, c = Math.cos(th + F.roll), s = Math.sin(th + F.roll);
      _hp.copy(F.H).addScaledVector(F.T, a + da).addScaledVector(F.N, c * rr).addScaledVector(F.B, s * rr);
      surf.set(j, k, _hp.x, _hp.y, _hp.z, u0 + len, th, reg, thin, dark, Math.max(r, 0.004)); } }
  surf.finish(nR);
}

/* ================= particles: droplets (stretched along their velocity) and pool bubbles, pure in t ================= */
const DRP_N = 170, BUB_N = 40, SPL_N = 40;
const sphGeo = new THREE.IcosahedronGeometry(1, 1); sphGeo.setAttribute('aSt', new THREE.BufferAttribute(new Float32Array(sphGeo.attributes.position.count * 3), 3)); sphGeo.setAttribute('aX', new THREE.BufferAttribute(new Float32Array(sphGeo.attributes.position.count * 3).fill(0.5), 3));
const _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _sc = new V3(), _yA = new V3(0, 1, 0), _vt = new V3();
class Parts {
  constructor(parent) {
    this.drp = new THREE.InstancedMesh(sphGeo, acidMat, DRP_N); this.bub = new THREE.InstancedMesh(sphGeo, acidMat, BUB_N); this.spl = new THREE.InstancedMesh(sphGeo, acidMat, SPL_N);
    for (const m of [this.drp, this.bub, this.spl]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(m); }
    this.nd = 0; this.nb = 0; this.ns = 0;
  }
  begin() { this.nd = 0; this.nb = 0; this.ns = 0; }
  drop(x, y, z, vx, vy, vz, r) {
    if (this.nd >= DRP_N || r < 0.0006) return; const sp = Math.hypot(vx, vy, vz);
    _vt.set(vx, vy, vz); if (sp > 1e-5) _q.setFromUnitVectors(_yA, _vt.multiplyScalar(1 / sp)); else _q.identity();
    _m4.compose(_vt.set(x, y, z), _q, _sc.set(r, r + sp * 0.0045, r)); this.drp.setMatrixAt(this.nd++, _m4);
  }
  splat(x, z, r, rot, el) { if (this.ns >= SPL_N || r < 0.001) return; _q.setFromAxisAngle(_yA, rot); _m4.compose(_vt.set(x, POOL_Y + r * 0.05, z), _q, _sc.set(r * el, r * 0.12, r)); this.spl.setMatrixAt(this.ns++, _m4); }
  bubble(x, z, r) { if (this.nb >= BUB_N || r < 0.0005) return; _q.identity(); _m4.compose(_vt.set(x, POOL_Y + r * 0.25, z), _q, _sc.set(r, r * 0.8, r)); this.bub.setMatrixAt(this.nb++, _m4); }
  end() {
    _m4.makeScale(0, 0, 0); for (let i = this.nd; i < DRP_N; i++) this.drp.setMatrixAt(i, _m4); for (let i = this.nb; i < BUB_N; i++) this.bub.setMatrixAt(i, _m4); for (let i = this.ns; i < SPL_N; i++) this.spl.setMatrixAt(i, _m4); this.spl.instanceMatrix.needsUpdate = true;
    this.drp.instanceMatrix.needsUpdate = true; this.bub.instanceMatrix.needsUpdate = true;
  }
}

/* ================= ropes: mucus strings that stretch, neck and snap; the drool off the lips ================= */
const _r0 = new V3(), _r1 = new V3(), _rc = vArr(14), _rT = vArr(14), _rN = vArr(14), _rB = vArr(14);
class Rope {
  constructor(parent) { this.s = new Surf(14, 7, mucusMat, parent); this.s.hide(true); }
  /* from p0 to p1 (sagging by sag), radius r at its ends thinning to the middle (more as it stretches) */
  span(p0, p1, r, sag, neck) {
    const n = 14;
    for (let j = 0; j < n; j++) { const s = j / (n - 1); _rc[j].lerpVectors(p0, p1, s); _rc[j].y -= sag * 4 * s * (1 - s); }
    frames(_rc, n, _rT, _rN, _rB, _r0.set(0.3, 1, 0.2));
    for (let j = 0; j < n; j++) { const s = j / (n - 1), w = Math.abs(2 * s - 1), rr = r * (neck + (1 - neck) * Math.pow(w, 1.4)) * (1 + 0.6 * Math.max(0, 1 - 12 * Math.min(s, 1 - s)));
      for (let k = 0; k < 7; k++) { const th = k / 7 * TAU, c = Math.cos(th) * rr, si = Math.sin(th) * rr;
        this.s.set(j, k, _rc[j].x + _rN[j].x * c + _rB[j].x * si, _rc[j].y + _rN[j].y * c + _rB[j].y * si, _rc[j].z + _rN[j].z * c + _rB[j].z * si, s * 0.1, th, 5, 0, 0, rr); } }
    this.s.finish(n); this.s.hide(false);
  }
  /* hanging from p, length len, swinging a little; a fat bead at its end */
  hang(p, len, r, t, seed) {
    const n = 14, sw = 0.22 * Math.sin(t * 2.1 + seed) * len, sw2 = 0.18 * Math.sin(t * 1.7 + seed * 2) * len;
    for (let j = 0; j < n; j++) { const s = j / (n - 1), wob = 0.06 * len * Math.sin(s * 7 - t * 3 + seed); _rc[j].set(p.x + sw * s * s + wob, p.y - len * s, p.z + sw2 * s * s - wob * 0.6); }
    frames(_rc, n, _rT, _rN, _rB, _r0.set(1, 0, 0));
    for (let j = 0; j < n; j++) { const s = j / (n - 1), rr = r * (0.9 - 0.45 * Math.sin(Math.PI * Math.min(1, s * 1.3))) * (1 + 1.3 * sm(0.8, 0.93, s) * (1 - sm(0.95, 1, s) * 0.85)) * (s > 0.999 ? 0.15 : 1);
      for (let k = 0; k < 7; k++) { const th = k / 7 * TAU, c = Math.cos(th) * rr, si = Math.sin(th) * rr;
        this.s.set(j, k, _rc[j].x + _rN[j].x * c + _rB[j].x * si, _rc[j].y + _rN[j].y * c + _rB[j].y * si, _rc[j].z + _rN[j].z * c + _rB[j].z * si, s * 0.1, th, 5, 0, 0, rr); } }
    this.s.finish(n); this.s.hide(false);
  }
  off() { this.s.hide(true); }
}
/* a string between two anchors that breaks when the opening (open(c)) first passes thr in this cycle, then hangs in two halves */
function stringRope(rA, rB, pA, pB, c, t, thr, openFn, r, seed) {
  const tb = breakTime(openFn, thr), L = pA.distanceTo(pB);
  if (L < 0.004) { rA.off(); rB.off(); return; }
  if (tb < 0 || c < tb) { const stretch = clamp(L / 0.12, 0, 1), form = sm(0.0, 0.9, c) * (1 - sm(5.6, 5.98, c));
    if (form < 0.05) { rA.off(); rB.off(); return; }
    rA.span(pA, pB, r * form * (1 - 0.35 * stretch), 0.012 + 0.05 * L, 0.34 + 0.4 * (1 - stretch)); rB.off(); return; }
  const age = c - tb, len = (0.12 + 0.14 * hash(seed, 3)) * Math.max(0.03, L) * (1 + 0.6 * sm(0, 0.7, age)) * (1 - 0.6 * sm(0.8, 1.6, age)) * (1 - sm(5.3, 5.9, c));
  if (len < 0.004) { rA.off(); rB.off(); return; }
  rA.hang(pA, len, r * 1.1, t, seed); rB.hang(pB, len * (0.6 + 0.6 * hash(seed, 4)), r, t, seed + 1);
}
const _bt = new Map();
function breakTime(fn, thr) {   // the first c in this cycle where fn(c) >= thr (fn: an opening schedule, pure in c), or -1; cached
  const key = fn.id + ':' + thr.toFixed(4); if (_bt.has(key)) return _bt.get(key);
  let tb = -1; for (let c = 1.5; c < 5.6; c += 0.005) if (fn(c) >= thr) { tb = c; break; }
  _bt.set(key, tb); return tb;
}

/* ================= a spewer: stalk + head + its fluid ================= */
const STALK_NR = 60, STALK_NC = 30;
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3(), _f = new V3(), _g = new V3(), _h = new V3(), _i = new V3();
class Spewer {
  constructor(design, psi, seed) {
    this.design = design; this.seed = seed; this.g = new THREE.Group(); scene.add(this.g);
    this.fill = { value: 0 }; this.mat = fleshMat(this.fill);
    this.stalk = new Surf(STALK_NR, STALK_NC, this.mat, this.g);
    this.C = vArr(STALK_NR); this.T = vArr(STALK_NR); this.N = vArr(STALK_NR); this.B = vArr(STALK_NR); this.R = new Float32Array(STALK_NR);
    this.stream = new Surf(72, 18, acidMat, this.g); this.parts = new Parts(this.g);
    this.ropes = Array.from({ length: 22 }, () => new Rope(this.g)); this.drool = new Rope(this.g);
    this.F = { H: new V3(), T: new V3(), N: new V3(), B: new V3(), roll: 0 };
    this.M = new V3(); this.MD = new V3(); this.ra = 0.02;
    // where it stands: rooted in the back wall at angle psi round the chamber, its head over the pool
    const dir = new V3(Math.sin(psi) * 0.976, 0.217, -Math.cos(psi) * 0.976).normalize();
    const s = 1 / Math.sqrt((dir.x / CHR.x) ** 2 + (dir.y / CHR.y) ** 2 + (dir.z / CHR.z) ** 2);
    this.base = CH.clone().addScaledVector(dir, s);
    this.nW = new V3(-dir.x / CHR.x ** 2, -dir.y / CHR.y ** 2, -dir.z / CHR.z ** 2).normalize();
    const back = new V3(Math.sin(psi), 0, -Math.cos(psi)); this.side = new V3(Math.cos(psi), 0, Math.sin(psi));
    this.Hr = this.base.clone().addScaledVector(back, -0.8); this.Hr.y = 0.95;
    this.Tg = this.Hr.clone().addScaledVector(back, -0.42); this.Tg.y = POOL_Y;
    this.head = HEADS[design](this);
  }
  setVisible(v) { this.g.visible = v; }
  update(t) {
    const c = ((t % P) + P) % P, sd = this.seed, hd = this.head;
    const idle = 1 - sm(1.7, 2.2, c) + sm(5.5, 6.0, c), rear = sm(2.0, 3.5, c) * (1 - sm(3.62, 3.98, c)), lunge = sm(3.74, 4.08, c) * (1 - sm(4.9, 5.7, c));
    const feint = 0.07 * gauss(c - 1.05, 0.14) * idle;                                 // a quick taunting jab at her, then back
    // where its head is: weaving and bobbing while it toys with her, rearing back as it winds up, lunging as it spews
    const weave = (0.12 * Math.sin(t * 0.85 + sd) + 0.05 * Math.sin(t * 1.9 + 2 * sd)) * (0.35 + 0.65 * idle);
    const bob = 0.05 * Math.sin(t * 0.6 + sd) + 0.025 * Math.sin(t * 1.4 + 3 * sd);
    const H = _a.copy(this.Hr).addScaledVector(this.side, weave); H.y += bob * (0.4 + 0.6 * idle) + 0.07 * rear;
    const aim = _b.copy(this.Tg).addScaledVector(this.side, 0.1 * Math.sin(t * 1.1 + sd) * idle).sub(H).normalize();
    H.addScaledVector(aim, -0.17 * rear + 0.08 * lunge + feint);
    aim.copy(this.Tg).sub(H).normalize();
    const L = H.distanceTo(this.base);
    // its stalk: a cubic from the root to the head, a slow corkscrew turning along it, peristalsis, the swallow running up it
    const A = _c.copy(this.base).addScaledVector(this.nW, 0.38 * L).add(_f.set(0, -0.12, 0)), Bc = _d.copy(H).addScaledVector(aim, -0.36 * L);
    const HB = _i.copy(H).sub(this.base), E1 = _g.crossVectors(HB, _yA).normalize(), E2 = _h.crossVectors(E1, HB).normalize();
    const cork = (0.035 + 0.035 * idle) * (1 - 0.6 * lunge), spin = t * 1.05 + sd;
    const bulges = hd.bulges(c), n = STALK_NR;
    for (let j = 0; j < n; j++) {
      const s = j / (n - 1), a = 1 - s, C = this.C[j];
      C.set(0, 0, 0).addScaledVector(this.base, a * a * a).addScaledVector(A, 3 * a * a * s).addScaledVector(Bc, 3 * a * s * s).addScaledVector(H, s * s * s);
      const ca = cork * Math.sin(Math.PI * s), ph = s * 7.5 - spin;
      C.addScaledVector(E1, Math.cos(ph) * ca).addScaledVector(E2, Math.sin(ph) * ca);
      C.y -= 0.05 * Math.sin(Math.PI * s);
      if (j === 0) C.addScaledVector(this.nW, -0.05);
    }
    frames(this.C, n, this.T, this.N, this.B, _f.set(0, 1, 0));
    // the head's frame: the stalk's end, rolled (it twists back and forth as it toys with her, winds up tight, and snaps round as it spews)
    const F = this.F; F.H.copy(this.C[n - 1]); F.T.copy(this.T[n - 1]); F.N.copy(this.N[n - 1]); F.B.copy(this.B[n - 1]);
    F.roll = 0.55 * Math.sin(t * 0.8 + sd) * (0.4 + 0.6 * idle) + 1.1 * rear - 0.9 * lunge + hd.roll(c);
    const r0 = 0.043;
    for (let j = 0; j < n; j++) {
      const s = j / (n - 1), peri = 0.5 + 0.5 * Math.sin((s * 2.2 - t * 0.32 + sd) * TAU), throb = Math.pow(0.5 + 0.5 * Math.sin(t * 2.0 + sd), 4);
      let r = (r0 + 0.012 * (1 - s)) * (1 + 0.08 * peri * (1 - sm(0.8, 0.95, s)) + 0.2 * throb * (1 - sm(0, 0.2, s))) + 0.05 * (1 - sm(0, 0.1, s));
      for (const [bp, amp] of bulges) if (bp > -0.1 && bp < 1.1) r += r0 * 0.85 * amp * gauss(s - bp, 0.07) * (1 - sm(0.92, 1.05, bp) * sm(0.8, 1, s));
      this.R[j] = r;
    }
    const fillS = hd.fill(c); this.fill.value = fillS;
    for (let j = 0; j < n; j++) {
      const s = j / (n - 1), C = this.C[j], N = this.N[j], Bv = this.B[j], r = this.R[j], u = s * L;
      let bg = 0; for (const [bp, amp] of bulges) bg = Math.max(bg, amp * gauss(s - bp, 0.08));
      for (let k = 0; k < STALK_NC; k++) {
        const th = k / STALK_NC * TAU, lump = 1 + 0.06 * Math.sin(3 * th + s * 9 + sd) * Math.sin(s * 13 + sd) + 0.035 * Math.sin(5 * th - s * 7 + 2 * sd), rr = r * lump;
        const cx = Math.cos(th) * rr, cy = Math.sin(th) * rr;
        this.stalk.set(j, k, C.x + N.x * cx + Bv.x * cy, C.y + N.y * cx + Bv.y * cy, C.z + N.z * cx + Bv.z * cy, u, th, 0, 0.75 * bg, 0, rr);
      }
    }
    this.stalk.finish(n);
    this.fillBulge = bulges;
    // the head (sets this.M, this.MD, this.ra: its mouth), then the fluid
    hd.update(c, t, F, r0, L);
    this.updateFluid(c, t);
  }
  /* the gush: a viscous lobed pour from its mouth on a ballistic arc into the pool, glugging (slugs and pinches carried down it by
     emission time), thinning as it speeds up, necking into beads as it stops; sputters first; droplets off it and a crown where it lands */
  updateFluid(c, t) {
    const hd = this.head, M = this.M, D = this.MD, sd = this.seed, pr = this.parts, v0 = 2.0, k = Math.floor(t / P), vol = 0.85 + 0.3 * hash(k, sd);
    pr.begin();
    const flow = (e) => {
      let f = sm(S0 - 0.004, S0 + 0.03, e) * (1 - sm(S1 - 0.3, S1, e));
      for (const [ts, a] of hd.spurts) f = Math.max(f, Math.min(1, a * 1.6) * sm(ts - 0.012, ts + 0.008, e) * (1 - sm(ts + 0.02, ts + 0.045, e)));
      return f;
    };
    const glug = (e) => 1 + 0.7 * Math.pow(Math.max(0, Math.sin(TAU * e * 2.7 + sd)), 3) - 0.35 * Math.pow(Math.max(0, Math.sin(TAU * e * 2.7 + sd + 2.2)), 4) + 0.22 * n1(e * 9, sd) + 0.25 * Math.pow(Math.max(0, n1(e * 5.5, sd + 9)), 2);
    const dy = D.y * v0, tH = (dy + Math.sqrt(dy * dy + 2 * G * Math.max(0.01, M.y - POOL_Y))) / G;
    const at = (tau, out) => out.set(M.x + D.x * v0 * tau, M.y + D.y * v0 * tau - 0.5 * G * tau * tau, M.z + D.z * v0 * tau);
    const st = this.stream, nR = st.nr, nc = st.nc, rS = hd.streamR * vol;
    let any = false; const T = _a, Nn = _b, Bn = _c, p = _d, RR = this._RR || (this._RR = new Float32Array(nR)), RE = this._RE || (this._RE = new Float32Array(nR)), SP = this._SP || (this._SP = new Float32Array(nR));
    for (let j = 0; j < nR; j++) {
      const s = j / (nR - 1), tau = s * (tH + 0.03), e = c - tau, f = flow(e);
      const spd = Math.hypot(D.x * v0, D.y * v0 - G * tau, D.z * v0); SP[j] = spd;
      let r = 0.8 * rS * f * glug(e) * Math.sqrt(v0 / spd) * (0.7 + 0.3 * Math.sin(TAU * e * 6.3 + sd) * Math.sin(TAU * e * 2.1 + 2 * sd)) * (1 + 0.32 * Math.sin(TAU * e * 13 + 2 * n1(e * 6, sd)) * sm(0, 0.03, tau));   // varicose swells from the lips down
      const tb = 0.035 + 0.035 * hash(Math.floor(e * 4.5), sd + 5), brk = sm(tb, tb + 0.06, tau);                 // further down it necks and breaks into gobbets
      if (brk > 0) { const ph = TAU * e * 11 + sd + 1.8 * n1(e * 3, sd + 3), pin = sm(-0.15, 0.6, Math.sin(ph)) * (0.75 + 0.5 * hash(Math.floor(ph / TAU), sd + 7));
        r *= 1 - brk + brk * pin; }
      if (e > S1 - 0.28 && e < S1) r *= 0.25 + 0.75 * Math.pow(Math.abs(Math.sin(tau * 55 + sd)), 0.7);       // the tail necks into beads
      const tf = c - S0; if (tf > 0 && tau < tf && tau > tf - 0.035) r *= 1 + 0.4 * sst((tau - tf + 0.035) / 0.025);   // the front: a fat blob
      RR[j] = r < 0.0012 ? 0 : r;
    }
    const dtau = (tH + 0.03) / (nR - 1);
    for (let j = 0; j < nR; j++) { let m = RR[j];                                        // the envelope of spheres: blobs, not discs
      for (let k = Math.max(0, j - 5); k <= Math.min(nR - 1, j + 5); k++) { if (k === j || RR[k] <= 0) continue; const d = Math.abs(k - j) * dtau * 0.5 * (SP[j] + SP[k]); if (d < RR[k]) m = Math.max(m, Math.sqrt(RR[k] * RR[k] - d * d)); }
      RE[j] = m < 0.0012 ? 0 : m; if (RE[j] > 0) any = true; }
    for (let j = 0; j < nR; j++) {
      const s = j / (nR - 1), tau = s * (tH + 0.03), e = c - tau, r = RE[j];
      at(tau, p); T.set(D.x * v0, D.y * v0 - G * tau, D.z * v0).normalize();
      Nn.set(0, 1, 0).cross(T); if (Nn.lengthSq() < 1e-6) Nn.set(1, 0, 0); Nn.normalize(); Bn.crossVectors(T, Nn);
      const aw = rS * (0.25 + 4.5 * tau) * (0.6 + 0.4 * Math.sin(t * 2.3 + sd));                            // the column whips: each slug keeps the sideways kick it left with
      const wx = aw * (Math.sin(TAU * e * 3.1 + sd) + 0.5 * Math.sin(TAU * e * 7.3 + 2 * sd)), wy = aw * 0.8 * (Math.cos(TAU * e * 2.3 + 3 * sd) + 0.4 * Math.sin(TAU * e * 5.9 + sd));
      p.addScaledVector(Nn, wx).addScaledVector(Bn, wy);
      const wb = 0.16 * (1 - 0.4 * sm(0, 0.4, s)) + 0.05, phs = tau * 14 + e * 5 + sd;
      for (let q = 0; q < nc; q++) { const th = q / nc * TAU, pf = 1 + wb * (0.5 * Math.sin(2 * th + phs) + 0.35 * Math.sin(3 * th - 1.7 * phs + 1) + 0.3 * Math.sin(5 * th + 2.3 * phs + 2)), rr = r * pf;
        const cx = Math.cos(th) * rr, cy = Math.sin(th) * rr;
        st.set(j, q, p.x + Nn.x * cx + Bn.x * cy, p.y + Nn.y * cx + Bn.y * cy, p.z + Nn.z * cx + Bn.z * cy, tau * 2.2, th, 5, 0, e, rr); }
    }
    st.finish(nR); st.hide(!any);
    // where it lands (its flow there emitted tH ago), the pool's ripples
    const fI = flow(c - tH), I = at(tH, _e);
    this.impact = [I.x, I.z, fI];
    // droplets: off the stream near the lips (breakup), and the crown where it hits; each dies on the pool
    const drop = (x, y, z, vx, vy, vz, r, age) => { const yy = y + vy * age - 0.5 * G * age * age; if (yy < POOL_Y) return; pr.drop(x + vx * age, yy, z + vz * age, vx, vy - G * age, vz, r); };
    for (let i = Math.floor((c - 0.6 - S0 + 0.4) * 55); i <= Math.floor((c - S0 + 0.4) * 55); i++) {
      if (i < 0) continue; const te = S0 - 0.4 + i / 55, age = c - te; if (age < 0 || age > 0.6) continue;
      const fe = flow(te); if (fe < 0.25 || hash(i, sd + 11) > 0.75) continue;
      const tau0 = 0.03 + 0.12 * hash(i, sd + 12), an = hash(i, sd + 13) * TAU, kick = 0.25 + 0.45 * hash(i, sd + 14);
      at(tau0, p); const vx = D.x * v0, vy = D.y * v0 - G * tau0, vz = D.z * v0;
      Nn.set(0, 1, 0).cross(_f.set(vx, vy, vz).normalize()); if (Nn.lengthSq() < 1e-6) Nn.set(1, 0, 0); Nn.normalize(); Bn.crossVectors(_f, Nn);
      const kx = (Nn.x * Math.cos(an) + Bn.x * Math.sin(an)) * kick, ky = (Nn.y * Math.cos(an) + Bn.y * Math.sin(an)) * kick, kz = (Nn.z * Math.cos(an) + Bn.z * Math.sin(an)) * kick;
      drop(p.x, p.y, p.z, vx + kx, vy + ky, vz + kz, rS * (0.14 + 0.2 * hash(i, sd + 15)) * fe, age);
    }
    for (let i = Math.floor((c - 0.5 - S0) * 75); i <= Math.floor((c - S0 + 0.3) * 75); i++) {
      const te = S0 + i / 75, age = c - te; if (age < 0 || age > 0.5) continue;
      const fe = flow(te - tH); if (fe < 0.2 || hash(i, sd + 21) > 0.9) continue;
      const an = hash(i, sd + 22) * TAU, up = 0.45 + 0.6 * hash(i, sd + 23), out = 0.4 + 0.8 * hash(i, sd + 24);
      drop(I.x, POOL_Y + 0.004, I.z, Math.cos(an) * out, up, Math.sin(an) * out, rS * (0.14 + 0.3 * hash(i, sd + 25)) * Math.min(1, fe), age);
    }
    // spatter: flat gobs flung round where it lands, spreading and sinking back into the pool
    for (let i = Math.floor((c - 1.0 - S0) * 30); i <= Math.floor((c - S0 + 0.2) * 30); i++) {
      const te = S0 + i / 30, age = c - te - 0.05; if (age < 0 || age > 0.9) continue;
      const fe = flow(te - tH); if (fe < 0.3 || hash(i, sd + 51) > 0.7) continue;
      const an = hash(i, sd + 52) * TAU, rd = 0.04 + 0.16 * hash(i, sd + 53), sz = rS * (0.5 + 1.1 * hash(i, sd + 54)) * sst(age / 0.08) * (1 - sm(0.45, 0.9, age));
      pr.splat(I.x + Math.cos(an) * rd, I.z + Math.sin(an) * rd, sz * (1 + 0.6 * sst(age / 0.3)), an, 1.3 + 0.8 * hash(i, sd + 55));
    }
    // the drool's falling bead
    if (this.droolDrop) { const [x, y, z, age, r] = this.droolDrop; drop(x, y, z, 0, -0.1, 0, r, age); }
    // bubbles: rising where it lands, while it pours and after; a slow few all over
    for (let i = Math.floor((c - 1.3 - S0) * 16); i <= Math.floor((c - S0) * 16); i++) {
      const te = S0 + i / 16, age = c - te, life = 0.5 + 0.7 * hash(i, sd + 31); if (age < 0 || age > life || te > S1 + 1.3) continue;
      const an = hash(i, sd + 32) * TAU, rd = 0.03 + 0.16 * Math.sqrt(hash(i, sd + 33)), r = (0.004 + 0.008 * hash(i, sd + 34)) * sst(age / 0.25) * (1 - sm(life - 0.06, life, age));
      pr.bubble(I.x + Math.cos(an) * rd, I.z + Math.sin(an) * rd, r);
    }
    for (let i = Math.floor((t - 1.2) * 3); i <= Math.floor(t * 3); i++) {
      const te = i / 3, age = t - te, life = 0.7 + 0.5 * hash(i, sd + 41); if (age < 0 || age > life) continue;
      const an = hash(i, sd + 42) * TAU, rd = 0.05 + 0.45 * Math.sqrt(hash(i, sd + 43)), r = (0.003 + 0.006 * hash(i, sd + 44)) * sst(age / 0.3) * (1 - sm(life - 0.06, life, age));
      pr.bubble(this.Tg.x + Math.cos(an) * rd, this.Tg.z + Math.sin(an) * rd, r);
    }
    pr.end();
  }
  /* the drool: a rope off a lip point that stretches, necks and snaps, its bead falling; not while it spews */
  droolFrom(p, c, t) {
    const per = 2.4, ph = ((t + this.seed * 0.37) % per) / per, quiet = (1 - sm(3.6, 3.85, c)) + sm(5.4, 5.8, c);
    this.droolDrop = null;
    if (quiet < 0.5) { this.drool.off(); return; }
    if (ph < 0.82) { this.drool.hang(p, 0.015 + 0.15 * sst(ph / 0.82), 0.0032, t, this.seed); return; }
    const age = (ph - 0.82) * per, len = 0.05 * (1 - sm(0, 0.35, age)) + 0.012;
    this.drool.hang(p, len, 0.0028, t, this.seed);
    this.droolDrop = [p.x, p.y - 0.165, p.z, age, 0.006];
  }
}

/* ================= the heads ================= */
/* each: bulges(c) -> [[pos 0..1, amp]] up the stalk; fill(c) -> how full its thin skin looks; roll(c); spurts [[t, amp]] (sputters
   before the gush); streamR; update(c, t, F, r0, L): builds its meshes in the head frame F and sets sp.M, sp.MD, sp.ra */
const HEADS = {};
const ID = { n: 0 }; const fnId = (f) => { f.id = 'f' + (ID.n++); return f; };
const _pa = new V3(), _pb = new V3(), _pc = new V3();
function headPt(F, a, r, th, out) { const c = Math.cos(th + F.roll), s = Math.sin(th + F.roll); return out.copy(F.H).addScaledVector(F.T, a).addScaledVector(F.N, c * r).addScaledVector(F.B, s * r); }

/* ---- A. SPLIT: a pointed bud that splits along its length into three uneven petals, wet strings of mucus across the seams ---- */
HEADS.split = (sp) => {
  const NP = 3, W = [2.32, 1.86, 2.10], TH0 = [0, 2.32, 4.18], PMAX = [0.86, 0.7, 0.98], OFF = [0, 0.07, 0.035], LH = 0.17, UH = 0.24, EPS = 0.02;
  const base = new Surf(8, 36, sp.mat, sp.g), throat = new Surf(8, 30, sp.mat, sp.g), pet = Array.from({ length: NP }, () => new Surf(18, 22, sp.mat, sp.g));
  const prB = new Array(8), prT = new Array(8);
  const swell = (c) => sm(2.0, 3.4, c) * (1 - sm(3.9, 4.5, c));
  const rB = (u, c) => { const rmax = 0.068 * (1 + 0.14 * swell(c)); return u < 0.42 ? lerp(0.043, rmax, sst(u / 0.42)) : rmax * Math.sqrt(Math.max(0, 1 - ((u - 0.42) / 0.58) ** 2)); };
  const open = (i, c) => {   // the petal's opening angle
    const crack = 0.1 * sm(2.25, 2.6, c), breath = 0.32 * gauss(c - 3.12, 0.17), peel = sm(3.55 + OFF[i], 3.9 + OFF[i], c), close = sm(5.3, 5.85, c);
    return ((crack + breath) * (1 - peel) + peel * PMAX[i]) * (1 - close);
  };
  const open0 = fnId((c) => open(0, c));
  const quiver = (i, c, t) => 0.025 * Math.sin(t * TAU * 2.1 + i * 2) * sm(2.3, 2.6, c) * (1 - sm(3.7, 3.9, c));
  // a petal point: (u along, s across its width 0..1, inner?) in the closed bud, then swung open about its hinge (curling more toward its tip)
  const ptLocal = (i, u, s, inner, c, t, out) => {
    const th = TH0[i] + EPS + s * (W[i] - 2 * EPS), a = u * LH, th_k = 0.017 * (1 - u) + 0.0035, r = inner ? Math.max(0.0015, rB(u, c) - th_k) : rB(u, c);
    const thc = TH0[i] + W[i] / 2, rh = rB(UH, c), ah = UH * LH, phi = (open(i, c) + quiver(i, c, t)) * (0.8 + 0.4 * (u - UH) / (1 - UH));
    // in the head's (n, b, a) plane: relative to the hinge, rotate about the tangent at the petal's centre
    let x = r * Math.cos(th) - rh * Math.cos(thc), y = r * Math.sin(th) - rh * Math.sin(thc), z = a - ah;
    const rx = Math.cos(thc), ry = Math.sin(thc), radial = x * rx + y * ry, tang = -x * ry + y * rx, cp = Math.cos(phi), spn = Math.sin(phi);
    const rad2 = radial * cp + z * spn, z2 = -radial * spn + z * cp;
    x = rh * rx + rad2 * rx - tang * ry; y = rh * ry + rad2 * ry + tang * rx;
    const rr = Math.hypot(x, y), tt = Math.atan2(y, x); headPt(sp.F, ah + z2, rr, tt, out); return out;
  };
  return {
    streamR: 0.026, spurts: [[S0 - 0.32, 0.35]],
    bulges: (c) => [[sm(2.3, 3.7, c) * 1.05 - 0.02, c > 2.3 && c < 3.85 ? 0.9 : 0]],
    fill: (c) => 0.25 + 0.75 * sm(2.2, 3.6, c) * (1 - sm(4.6, 5.6, c)),
    roll: (c) => 0,
    update(c, t, F, r0, L) {
      const nc = base.nc;
      for (let j = 0; j < 8; j++) { const u = UH * j / 7; prB[j] = [u * LH, rB(u, c), j < 3 ? 0 : 1, 0, 0, u * LH]; }
      revolve(base, F, prB, 8, (j, th) => [1 + 0.03 * Math.sin(3 * th + j) * (j / 7), 0], L);
      for (let i = 0; i < NP; i++) {
        const S = pet[i], ncP = S.nc, half = ncP / 2;
        for (let j = 0; j < S.nr; j++) { const u = UH + (1 - UH) * j / (S.nr - 1);
          for (let k = 0; k < ncP; k++) { const inner = k >= half, s = inner ? 1 - (k - half) / (half - 1) : k / (half - 1);
            ptLocal(i, u, clamp(s, 0, 1), inner, c, t, _pa);
            const edge = Math.min(s, 1 - s), thin = sm(0.45, 0.95, u) * 0.9;
            S.set(j, k, _pa.x, _pa.y, _pa.z, L + u * LH, TH0[i] + s * W[i], inner ? 2 : 1, thin, inner ? 0.1 * (1 - u) : 0.25 * (1 - sm(0, 0.08, edge)), rB(u, c) + 0.004); } }
        S.finish();
      }
      // the throat inside: a bowl from the hinge back into the dark (only seen open)
      const op = open(0, c);
      for (let j = 0; j < 8; j++) { const f = j / 7; prT[j] = [UH * LH - 0.065 * f, rB(UH, c) * 0.93 * Math.sqrt(1 - f * f) + 0.0001, 2, 0, 0.25 + 0.75 * f, f * 0.06]; }
      revolve(throat, F, prT, 8, null, L + 0.5); throat.hide(op < 0.05);
      // its mouth: the bowl's centre, aimed down its axis
      sp.M.copy(F.H).addScaledVector(F.T, UH * LH + 0.01); sp.MD.copy(F.T); sp.ra = 0.026 * sm(0.3, 1, op);
      // mucus: across each seam (two per seam, breaking as the petals part) and from tip to tip across the mouth
      let ri = 0;
      for (let i = 0; i < NP; i++) { const i2 = (i + 1) % NP;
        for (const [u, thr] of [[0.62, 0.25 + 0.35 * hash(i, 51)]]) {
          ptLocal(i, u, 1, true, c, t, _pb); ptLocal(i2, u, 0, true, c, t, _pc);
          stringRope(sp.ropes[ri], sp.ropes[ri + 1], _pb, _pc, c, t, thr, open0, 0.0048, i * 7 + u * 10); ri += 2; }
        ptLocal(i, 0.93, 0.5, true, c, t, _pb); ptLocal(i2, 0.9, 0.5, true, c, t, _pc);
        stringRope(sp.ropes[ri], sp.ropes[ri + 1], _pb, _pc, c, t, 0.75 + 0.3 * hash(i, 53), open0, 0.0052, i * 13 + 5); ri += 2;
      }
      for (; ri < sp.ropes.length; ri++) sp.ropes[ri].off();
      sp.droolFrom(ptLocal(1, 0.98, 0.5, false, c, t, _pa), c, t);
    },
  };
};

/* ---- B. LAMPREY: a round sucker disc ringed with small hooked teeth that rasp (rings counter-turning) and flex; it dilates to spew ---- */
const toothGeo = (() => {   // a hooked tooth, unit height: a solid curved cone (capped, closed to a point, smooth normals) curling toward -x
  const nr = 12, nc = 12, pos = [], st = [], X = [], idx = [];
  const cen = (v) => [-0.55 * v * v * v - 0.12 * v * v, v], tan = (v) => { const tx = -1.65 * v * v - 0.24 * v, l = Math.hypot(tx, 1); return [tx / l, 1 / l]; };
  pos.push(0, -0.06, 0); st.push(0, 0, 3); X.push(0, 1, 0.004);                                       // 0: the base cap's centre (sunk in the gum)
  for (let j = 0; j < nr; j++) { const v = j / (nr - 1) * 0.97, [cx, cy] = cen(v), [tx, ty] = tan(v), nx = ty, ny = -tx, r = 0.26 * Math.pow(1 - v / 0.97, 0.85) * (1 + 0.25 * (1 - sm(0, 0.25, v)));
    for (let k = 0; k < nc; k++) { const th = k / nc * TAU, c = Math.cos(th) * r * (1 + 0.12 * Math.cos(th)), sn = Math.sin(th) * r * 0.85;
      pos.push(cx + nx * c, cy + ny * c - (j === 0 ? 0.06 : 0), sn); st.push(v * 0.02, th, 3); X.push(0, 1 - sm(0, 0.35, v), 0.004); } }
  const tip = pos.length / 3, [tx0, ty0] = cen(1); pos.push(tx0, ty0, 0); st.push(0.02, 0, 3); X.push(0, 0, 0.004);
  const V = (j, k) => 1 + j * nc + (k % nc);
  for (let k = 0; k < nc; k++) idx.push(0, V(0, k + 1), V(0, k));
  for (let j = 0; j < nr - 1; j++) for (let k = 0; k < nc; k++) { const a = V(j, k), b = V(j, k + 1), c = V(j + 1, k), d = V(j + 1, k + 1); idx.push(a, b, c, b, d, c); }
  for (let k = 0; k < nc; k++) idx.push(V(nr - 1, k), V(nr - 1, k + 1), tip);
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSt', new THREE.Float32BufferAttribute(st, 3)); g.setAttribute('aX', new THREE.Float32BufferAttribute(X, 3)); g.computeVertexNormals();
  // make sure the winding faces out (the flesh material is double-sided, but the normals must point out)
  const P = g.attributes.position, Nn = g.attributes.normal; let dot = 0; for (let i = 1; i < P.count - 1; i++) dot += (P.getX(i)) * Nn.getX(i) + P.getZ(i) * Nn.getZ(i);
  if (dot < 0) { for (let i = 0; i < idx.length; i += 3) { const t2 = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t2; } g.setIndex(idx); g.computeVertexNormals(); }
  return g;
})();
HEADS.lamprey = (sp) => {
  const NR = 46, disc = new Surf(NR, 48, sp.mat, sp.g), RINGS = [[0.1, 8], [0.28, 11], [0.47, 14], [0.66, 17], [0.85, 20]], NT = RINGS.reduce((s, r) => s + r[1], 0) + 9;
  const teeth = new THREE.InstancedMesh(toothGeo, sp.mat, NT); teeth.frustumCulled = false; teeth.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sp.g.add(teeth);
  const prof = new Array(NR);
  const dil = fnId((c) => Math.max(0.45 * gauss(c - 2.5, 0.16) + 0.62 * gauss(c - 3.06, 0.15), sm(3.5, 3.88, c) * (1 - sm(5.2, 5.8, c))));
  const rasp = (c) => 0.25 + 0.75 * sm(2.1, 2.6, c) * (1 - sm(5.0, 5.6, c));
  const _tm = new THREE.Matrix4(), _tq = new THREE.Quaternion(), _tx = new V3(), _ty = new V3(), _tz = new V3(), _tp = new V3(), _ts = new V3(), _rot = new THREE.Matrix4();
  return {
    streamR: 0.03, spurts: [],
    bulges: (c) => [[sm(2.15, 3.0, c) * 1.05 - 0.02, c > 2.15 && c < 3.1 ? 0.6 : 0], [sm(2.9, 3.8, c) * 1.05 - 0.02, c > 2.9 && c < 3.9 ? 1.0 : 0]],
    fill: (c) => 0.2 + 0.8 * sm(2.2, 3.7, c) * (1 - sm(4.8, 5.6, c)),
    roll: (c) => 0.25 * Math.sin(c * 2.2) * sm(2.1, 2.6, c) * (1 - sm(3.6, 3.9, c)),
    update(c, t, F, r0, L) {
      const idle = 1 - sm(1.7, 2.2, c) + sm(5.5, 6.0, c), dl = Math.max((0.1 + 0.06 * Math.sin(t * 1.2 + sp.seed)) * idle, dil(c));
      const Rd = 0.086 + 0.052 * dl + 0.004 * Math.sin(t * 1.7), ra = 0.009 + 0.036 * dl, fz = 0.013 * (1 - dl);
      const fs = [0.168, Rd * 0.84], ap = [0.150 - fz, ra * 1.25];
      const ctrl = [[0, r0, 0, 0, 0], [0.04, r0 * 1.06, 0, 0, 0], [0.085, lerp(r0 * 1.2, Rd * 0.8, 0.5), 1, 0.15, 0], [0.125, Rd * 0.93, 1, 0.55, 0], [0.15, Rd, 1, 0.85, 0], [0.164, Rd * 0.97, 1, 0.9, 0],
        [fs[0], fs[1], 2, 0.55, 0], [lerp(fs[0], ap[0], 0.35) - fz * 0.4, lerp(fs[1], ap[1], 0.35), 2, 0.15, 0.05], [lerp(fs[0], ap[0], 0.7) - fz * 0.4, lerp(fs[1], ap[1], 0.7), 2, 0, 0.15], [ap[0], ap[1], 2, 0, 0.3],
        [0.138 - fz, ra, 2, 0, 0.5], [0.1, ra * 0.85, 2, 0, 0.8], [0.06, ra * 0.45, 2, 0, 0.95], [0.03, 0, 2, 0, 1]];
      profile(ctrl, NR, prof);
      const sd = sp.seed;
      revolve(disc, F, prof, NR, (j, th, pr) => { const ci = pr[6], face = sm(5.5, 6.5, ci) * (1 - sm(9.5, 10.5, ci)), rim = gauss(ci - 4.6, 0.9);
        return [1 + 0.11 * (1 - dl) * Math.cos(9 * th + 0.4) * face + 0.03 * Math.cos(17 * th + sd) * rim + 0.035 * Math.sin(2 * th + sd) * sm(2, 5, ci), 0.002 * Math.cos(9 * th) * face]; }, L);
      // the teeth: rings across the disc from the mouth (f 0) to the rim (f 1), hooks toward the mouth; rings counter-turn (rasping), flex in a
      // wave running out across them; they splay out as it dilates, and rake in again as it spews
      const rs = rasp(c), rph = t * 2.3 + 6 * sm(2.1, 3.9, c) * (1 - sm(5.0, 6.0, c)), rake = sm(3.9, 4.15, c) * (1 - sm(4.6, 5.3, c));
      let n = 0;
      const place = (a, r, th, h, tilt, nrm) => {   // nrm: the face's normal in (radial, axial), tilt about the tangent (+ = lean in)
        headPt(F, a, r, th, _tp); const c = Math.cos(th + F.roll), s = Math.sin(th + F.roll);
        _tx.copy(F.N).multiplyScalar(c).addScaledVector(F.B, s);                      // radial out
        _tz.copy(F.N).multiplyScalar(s).addScaledVector(F.B, -c);                     // minus the tangent (so x, y, z stay right-handed)
        _ty.copy(F.T).multiplyScalar(nrm[1]).addScaledVector(_tx, nrm[0]).normalize();  // the face's normal
        _tx.crossVectors(_ty, _tz).normalize();                                        // radial out in the face: the hook (-x) points in, toward the mouth
        _rot.makeBasis(_tx, _ty, _tz); _tq.setFromRotationMatrix(_rot);
        _tq.multiply(new THREE.Quaternion().setFromAxisAngle(_ts.set(0, 0, 1), tilt));
        _tm.compose(_tp.addScaledVector(_ty, -0.0015 * h / 0.012), _tq, _ts.set(h, h, h)); teeth.setMatrixAt(n++, _tm);
      };
      const fa = (f) => [lerp(ap[0], fs[0], f) - fz * 0.4 * Math.sin(Math.PI * f), lerp(ap[1], fs[1], f)];
      for (let ri = 0; ri < RINGS.length; ri++) { const [f, cnt] = RINGS[ri], [a, r] = fa(f), [a2, r2] = fa(f + 0.05), nl = Math.hypot(a2 - a, r2 - r) || 1;
        const nrm = [(a2 - a) / nl, -(r2 - r) / nl];   // the face's normal in (radial, axial): perpendicular to the profile, out of the face
        const turn = (ri % 2 ? 1 : -1) * 0.09 * Math.sin(rph * 1.7) * rs;
        for (let q = 0; q < cnt; q++) { const hq = hash(ri * 40 + q, sd + 61), th = (q + 0.5 * (ri % 2) + 0.3 * hq) / cnt * TAU + turn;
          const h = (0.01 + 0.014 * f) * (0.7 + 0.55 * hq), flex = 0.28 * Math.sin(rph * 2.1 - f * 4 + q * 0.7) * rs;
          place(a, r, th, h, 0.7 + flex - 0.6 * dl + 0.5 * rake, nrm); } }
      for (let q = 0; q < 9; q++) { const th = (q + 0.5) / 9 * TAU - 0.12 * Math.sin(rph * 1.7) * rs, hq = hash(q, sd + 71);   // the throat's ring
        place(0.128 - fz, ra * 0.92, th, 0.011 * (0.8 + 0.4 * hq), 1.1 + 0.3 * Math.sin(rph * 2 + q), [-1, 0.25]); }
      teeth.count = n; teeth.instanceMatrix.needsUpdate = true;
      sp.M.copy(F.H).addScaledVector(F.T, 0.14 - fz); sp.MD.copy(F.T); sp.ra = ra;
      // mucus strung across the disc as it dilates, snapping
      let ri = 0;
      for (let q = 0; q < 4; q++) { const th = q * 1.6 + 0.3 + hash(q, 81), f = 0.25 + 0.35 * hash(q, 82), [a, r] = fa(f);
        headPt(F, a + 0.002, r, th, _pb); headPt(F, a + 0.002, r * (0.8 + 0.3 * hash(q, 83)), th + Math.PI + 0.5 * (hash(q, 84) - 0.5), _pc);
        stringRope(sp.ropes[ri], sp.ropes[ri + 1], _pb, _pc, c, t, 0.55 + 0.4 * hash(q, 85), dil, 0.0028, q * 17 + 3); ri += 2; }
      for (; ri < sp.ropes.length; ri++) sp.ropes[ri].off();
      sp.droolFrom(headPt(F, 0.152, Rd * 0.98, -Math.PI / 2 - F.roll + 0.3, _pa), c, t);
    },
  };
};

/* ---- C. RECESSED SPHINCTER: a puckered muscle ring sunk in a fleshy hood; it swells, clenches harder and harder, a bulge climbs the
   stalk, and it blows open ---- */
HEADS.sphincter = (sp) => {
  const NR = 50, hood = new Surf(NR, 52, sp.mat, sp.g), prof = new Array(NR), CL = [[2.25, 0.45], [2.7, 0.7], [3.12, 1.0]];
  const clench = (c) => { let v = 0; for (const [tk, s] of CL) { const x = c - tk; if (x > -0.08) v = Math.max(v, s * sst((x + 0.08) / 0.08) * (1 - sst((x - 0.05) / 0.24))); } return v; };
  const openF = fnId((c) => sm(3.86, 3.96, c) * (1 - sm(5.2, 5.7, c)));
  return {
    streamR: 0.024, spurts: [[S0 - 0.22, 0.4]],
    bulges: (c) => [[sm(3.1, 3.86, c) * 1.06 - 0.03, c > 3.1 && c < 3.95 ? 1.3 : 0]],
    fill: (c) => 0.3 + 0.7 * sm(2.0, 3.8, c) * (1 - sm(4.8, 5.6, c)),
    roll: (c) => 0,
    update(c, t, F, r0, L) {
      const idle = 1 - sm(1.7, 2.2, c) + sm(5.5, 6.0, c), cl = clench(c), op = openF(c), arrive = gauss(c - 3.82, 0.12);
      const hs = 1 + 0.05 * Math.sin(t * 1.1 + sp.seed) * idle + 0.2 * sm(2.0, 3.6, c) * (1 - sm(4.0, 4.6, c)) + 0.12 * arrive + 0.05 * cl;
      const ap = Math.max(0.0015, 0.006 + 0.003 * Math.sin(t * 1.6) * idle - 0.006 * cl + 0.028 * op), dz = 0.008 * op;
      // the hood peels back as it winds up and the muscle ring pushes forward out of it, swelling with each clench: you see it pulse
      const wind = sm(1.9, 2.5, c) * (1 - sm(4.7, 5.5, c)), bk = 0.01 + 0.032 * wind, fw = 0.006 + 0.016 * wind + 0.009 * cl + 0.003 * Math.sin(t * 1.6) * idle;
      const ctrl = [[0, r0, 0, 0, 0], [0.05, r0 * 1.22 * hs, 0, 0.1, 0], [0.1, 0.073 * hs, 1, 0.45, 0], [0.145, 0.078 * hs, 1, 0.8, 0], [0.176 - bk * 0.5, 0.068 * hs, 1, 0.9, 0], [0.188 - bk, 0.056 * hs, 1, 0.8, 0],
        [0.18 - bk, 0.049 * hs, 2, 0.45, 0.05], [0.16 - bk, 0.045, 2, 0.15, 0.2], [0.148 + dz + fw * 0.6, 0.041 + 0.003 * cl, 1, 0, 0.25], [0.166 + dz + fw, 0.03 + 0.007 * cl, 1, 0.2, 0.08],
        [0.164 + dz + fw, lerp(0.015, ap * 1.6 + 0.008, op), 1, 0.3, 0.2], [0.156 + dz + fw, ap, 2, 0, 0.5], [0.11, ap * 0.8, 2, 0, 0.85], [0.07, 0, 2, 0, 1]];
      profile(ctrl, NR, prof);
      const sd = sp.seed, pk = 0.06 + 0.1 * cl + 0.03 * (1 - op), thUp = Math.atan2(F.B.y, F.N.y);
      revolve(hood, F, prof, NR, (j, th, pr) => { const ci = pr[6], ring = sm(7.4, 8.2, ci) * (1 - sm(11.2, 12, ci)), lip = gauss(ci - 5, 1.2);
        const fold = 0.7 * Math.cos(9 * th + 0.5 * Math.sin(3 * th + sd)) + 0.3 * Math.cos(5 * th + 2 * sd);
        const top = 0.5 + 0.5 * Math.cos(th + F.roll - thUp), hood = sm(2.5, 4.5, ci) * (1 - sm(6.5, 7.5, ci));
        return [1 + pk * fold * ring + 0.07 * Math.cos(5 * th + sd + 0.6 * Math.sin(2 * th)) * lip + 0.08 * Math.sin(2 * th + 2 * sd) * hood + 0.05 * Math.cos(4 * th + 3 * sd) * hood + 0.05 * Math.sin(3 * th - sd) * sm(1, 4, ci) * (1 - sm(6, 7, ci)),
          0.004 * fold * ring + 0.012 * (top - 0.35) * hood * sm(3.5, 5, ci)]; }, L);
      sp.M.copy(F.H).addScaledVector(F.T, 0.156 + dz + fw); sp.MD.copy(F.T); sp.ra = ap;
      let ri = 0;
      for (let q = 0; q < 3; q++) { const th = q * 2.1 + hash(q, 91);
        headPt(F, 0.164 + dz + fw, 0.02 + 0.01 * op, th, _pb); headPt(F, 0.164 + dz + fw, 0.02 + 0.01 * op, th + Math.PI + 0.6 * (hash(q, 92) - 0.5), _pc);
        stringRope(sp.ropes[ri], sp.ropes[ri + 1], _pb, _pc, c, t, 0.35 + 0.5 * hash(q, 93), openF, 0.0026, q * 19 + 7); ri += 2; }
      for (; ri < sp.ropes.length; ri++) sp.ropes[ri].off();
      sp.droolFrom(headPt(F, 0.186 - bk, 0.054 * hs, -Math.PI / 2 - F.roll + 0.5, _pa), c, t);
    },
  };
};

/* ---- D. EVERTER (mine): a blunt sheath whose throat turns itself inside out: a pale ribbed proboscis rolls out of its tip in lurches,
   writhing, a ragged frill unfurling at its end, and spews from the frill; then it is sucked back in ---- */
HEADS.everter = (sp) => {
  const NS = 34, sheath = new Surf(NS, 44, sp.mat, sp.g), NB = 40, prob = new Surf(NB, 30, sp.mat, sp.g), prS = new Array(NS);
  const C = vArr(NB), T = vArr(NB), N = vArr(NB), Bv = vArr(NB), R = new Float32Array(NB), A = new Float32Array(NB), RG = new Int8Array(NB), D2 = new Float32Array(NB);
  const ext = fnId((c) => (0.05 * sm(2.4, 2.56, c) + 0.06 * sm(2.95, 3.1, c) + 0.11 * sm(3.45, 3.72, c) + 0.015 * gauss(c - 3.76, 0.08)) * (1 - sm(5.25, 5.75, c)));
  const frill = (c) => sm(3.6, 3.9, c) * (1 - sm(5.2, 5.5, c));
  return {
    streamR: 0.022, spurts: [[S0 - 0.3, 0.35], [S0 - 0.16, 0.5]],
    bulges: (c) => [[sm(2.15, 3.4, c) * 1.05 - 0.02, c > 2.15 && c < 3.5 ? 0.8 : 0]],
    fill: (c) => 0.25 + 0.75 * sm(2.2, 3.5, c) * (1 - sm(5.0, 5.7, c)),
    roll: (c) => 0,
    update(c, t, F, r0, L) {
      const idle = 1 - sm(1.7, 2.2, c) + sm(5.5, 6.0, c), E = Math.max(ext(c), 0.012 * Math.pow(Math.max(0, Math.sin(t * 0.9 + sp.seed)), 4) * idle), ev = clamp(E / 0.22, 0, 1);
      const h = 1 + 0.18 * sm(2.0, 3.4, c) * (1 - sm(3.8, 4.5, c)), rs = 0.012 + 0.016 * sm(0, 0.3, ev) + 0.004 * gauss(c - 2.35, 0.12);
      const ctrl = [[0, r0, 0, 0, 0], [0.05, r0 * 1.2 * h, 0, 0.05, 0], [0.1, 0.066 * h, 1, 0.35, 0], [0.14, 0.062 * h, 1, 0.65, 0], [0.165, 0.046 * h, 1, 0.85, 0],
        [0.176, rs * 1.4, 1, 0.9, 0], [0.179, rs, 2, 0.4, 0.1], [0.17, rs * 0.9, 2, 0, 0.45], [0.13, rs * 0.7, 2, 0, 0.85], [0.09, 0, 2, 0, 1]];
      profile(ctrl, NS, prS);
      const sd = sp.seed;
      revolve(sheath, F, prS, NS, (j, th, pr) => { const ci = pr[6], tip = sm(4.5, 5.5, ci) * (1 - sm(7, 8, ci));
        return [1 + 0.16 * (1 - ev) * Math.cos(6 * th + 0.5) * tip + 0.03 * Math.sin(2 * th + sd) * sm(1, 3, ci) * (1 - sm(4, 5, ci)), 0]; }, L);
      // the proboscis: rolls out of the tip; its ribs and texture are fixed to its tip (so they flow out as it everts)
      if (E < 0.004) { prob.hide(true); } else {
        prob.hide(false);
        const fl = frill(c), writhe = 1 - 0.6 * sm(3.9, 4.1, c) * (1 - sm(5.0, 5.3, c)), nb = 30, nf = NB - nb;
        for (let j = 0; j < nb; j++) { const v = E * j / (nb - 1), w = v / Math.max(E, 1e-4), bend = Math.pow(v / 0.22, 1.5) * 0.22;
          // a wave of bending runs out along it (the tip lags the root) and it sags under its own weight
          C[j].copy(F.H).addScaledVector(F.T, 0.176 + v)
            .addScaledVector(F.N, (0.45 * Math.sin(t * 2.0 - v * 22 + sd) * writhe + 0.15) * bend)
            .addScaledVector(F.B, 0.38 * Math.cos(t * 1.55 - v * 17 + 2 * sd) * writhe * bend);
          C[j].y -= 0.5 * bend * bend / 0.22;
          const a = E - v, rib = Math.pow(Math.max(0, Math.sin(a * TAU / 0.017 + 1.8 * Math.sin(a * 70 + sd))), 1.5) * (0.5 + 0.5 * Math.sin(a * 31 + 2 * sd));
          const tap = lerp(0.027, 0.016, sm(0.1, 1, w)) * (1 + 0.1 * Math.sin(a * 45 + sd)) * (1 + 0.2 * gauss(w - 0.9, 0.08) * fl);
          R[j] = lerp(rs * 0.95, tap * (1 + 0.3 * rib), sm(0, 0.12, w)); A[j] = a; RG[j] = 4; D2[j] = 0; }
        // the frill: flares out to a ragged rim, then folds back into the bore
        const tipT = _pa.copy(C[nb - 1]).sub(C[nb - 2]).normalize(), FR = [[0.006, 1.25, 4, 0], [0.012, 0.042 / 0.021 * lerp(0.6, 1, fl), 2, 0], [0.01, 0.047 / 0.021 * lerp(0.6, 1, fl), 2, 0.05], [0.004, 0.032 / 0.021 * lerp(0.7, 1, fl), 2, 0.25],
          [0.002, 0.016 / 0.021, 2, 0.5], [-0.02, 0.012 / 0.021, 2, 0.8], [-0.05, 0.006 / 0.021, 2, 0.95], [-0.07, 0.001, 2, 1], [-0.075, 0.0002, 2, 1], [-0.078, 0, 2, 1]];
        for (let q = 0; q < nf; q++) { const [da, rsc, rg, dk] = FR[q]; C[nb + q].copy(C[nb - 1]).addScaledVector(tipT, da); R[nb + q] = 0.021 * rsc; A[nb + q] = -da; RG[nb + q] = rg; D2[nb + q] = dk; }
        frames(C, NB, T, N, Bv, F.N);
        for (let j = 0; j < NB; j++) { const rim = j >= nb + 1 && j <= nb + 3 ? (j === nb + 2 ? 1 : 0.6) : 0, thin = j < nb ? 0.35 * sm(0, 0.15, j / nb) : rim * 0.7;
          for (let k = 0; k < prob.nc; k++) { const th = k / prob.nc * TAU;
            const lobe = 0.5 * Math.sin(5 * th + 1.5 * Math.sin(2 * th + sd)) + 0.3 * Math.sin(9 * th + 3 * sd) + 0.2 * Math.sin(3 * th - t * 2 + sd);
            const rag = rim ? 1 + (0.32 * lobe + 0.1 * Math.sin(17 * th + sd)) * fl * rim : 1 + 0.05 * Math.sin(2 * th + A[j] * 40) + 0.03 * Math.sin(3 * th - A[j] * 25);
            const ruf = rim ? 0.012 * lobe * fl * rim + 0.004 * Math.sin(11 * th + t * 3) * fl * rim : 0;           // the ruffle: the rim waves up and down
            const rr = R[j] * rag, cx = Math.cos(th) * rr, cy = Math.sin(th) * rr, p = C[j], Tj = T[j];
            prob.set(j, k, p.x + N[j].x * cx + Bv[j].x * cy + Tj.x * ruf, p.y + N[j].y * cx + Bv[j].y * cy + Tj.y * ruf, p.z + N[j].z * cx + Bv[j].z * cy + Tj.z * ruf, L + 0.3 + A[j], th, RG[j], thin, D2[j], Math.max(R[j], 0.006)); } }
        prob.finish(NB);
        sp.M.copy(C[nb - 1]).addScaledVector(tipT, 0.004); sp.MD.copy(tipT); sp.ra = 0.016;
      }
      if (E < 0.004) { sp.M.copy(F.H).addScaledVector(F.T, 0.18); sp.MD.copy(F.T); }
      // strings from the frill's rim back to the sheath's lip as it rolls out
      let ri = 0;
      for (let q = 0; q < 3; q++) { const th = q * 2.2 + hash(q, 101);
        headPt(F, 0.177, rs * 1.2, th, _pb);
        if (E < 0.01) { sp.ropes[ri].off(); sp.ropes[ri + 1].off(); ri += 2; continue; }
        const j = Math.min(29, Math.floor(29 * (0.25 + 0.2 * q))); _pc.copy(C[j]).addScaledVector(N[j], Math.cos(th) * R[j]).addScaledVector(Bv[j], Math.sin(th) * R[j]);
        stringRope(sp.ropes[ri], sp.ropes[ri + 1], _pb, _pc, c, t, 0.06 + 0.07 * hash(q, 102), ext, 0.0024, q * 23 + 9); ri += 2; }
      for (; ri < sp.ropes.length; ri++) sp.ropes[ri].off();
      sp.droolFrom(E > 0.02 ? _pa.copy(sp.M).addScaledVector(F.T, -0.004) : headPt(F, 0.172, rs * 1.3, -Math.PI / 2 - F.roll, _pa), c, t);
    },
  };
};

/* ================= the page ================= */
const DESIGNS = [['split', 'Split mouth'], ['lamprey', 'Lamprey'], ['sphincter', 'Sphincter'], ['everter', 'Everter'], ['all', 'All four']];
const single = {}, all = [];
for (const [d] of DESIGNS) if (d !== 'all') single[d] = new Spewer(d, 0, 3);
['split', 'lamprey', 'sphincter', 'everter'].forEach((d, i) => all.push(new Spewer(d, -0.78 + i * 0.52, 5 + i * 2)));
let design = 'split', light = 'stomach', t = 0, playing = true, speed = 1, last = null;
const view = { tx: 0, ty: 0.6, tz: -1.25, az: 0.75, el: 0.1, dist: 1.55 };
const VIEWS = { single: { tx: 0, ty: 0.6, tz: -1.25, az: 0.75, el: 0.1, dist: 1.55 }, all: { tx: 0, ty: 0.68, tz: -1.15, az: 0, el: 0.18, dist: 2.6 } };
function active() { return design === 'all' ? all : [single[design]]; }
function applyDesign() {
  for (const s of Object.values(single)) s.setVisible(design !== 'all' && s.design === design);
  for (const s of all) s.setVisible(design === 'all');
  Object.assign(view, design === 'all' ? VIEWS.all : VIEWS.single);
  document.querySelectorAll('#designs button').forEach((b) => b.classList.toggle('on', b.dataset.d === design));
  notesEl.innerHTML = NOTES[design] || '';
}
function applyLight() {
  stomachL.visible = light === 'stomach'; litL.visible = light === 'lit'; wall.visible = light === 'stomach';
  scene.background = new THREE.Color(light === 'stomach' ? 0x050203 : 0x5d5f63);
  U.uSSS.value = light === 'stomach' ? 0.16 : 0.07;
  document.getElementById('litS').classList.toggle('on', light === 'stomach'); document.getElementById('litL').classList.toggle('on', light === 'lit');
}
let updMs = 0;
function update() {
  const t0 = performance.now(); U.uTime.value = t;
  const act = active(); let imp = null, imp2 = null;
  for (const s of act) { s.update(t); if (!imp || s.impact[2] > imp[2]) { imp2 = imp; imp = s.impact; } else if (!imp2 || s.impact[2] > imp2[2]) imp2 = s.impact; }
  poolU.uImp.value.set(imp[0], imp[1]); poolU.uFlow.value = imp[2];
  if (imp2) poolU.uImp2.value.set(imp2[0], imp2[1], imp2[2], 1); else poolU.uImp2.value.set(0, 0, 0, 0);
  updMs = lerp(updMs, performance.now() - t0, 0.1);
  lamp.target.position.set(view.tx, view.ty, view.tz);
}
function placeCam() {
  if (view.follow && design !== 'all') { const S = single[design], fw = view.fw == null ? 1 : view.fw, H = _pc.copy(S.Hr).lerp(S.F.H, fw), T = S.F.T; view.tx = H.x + T.x * 0.09; view.ty = H.y + T.y * 0.09 + (view.fy || 0); view.tz = H.z + T.z * 0.09; }
  const ce = Math.cos(view.el); cam.position.set(view.tx + Math.sin(view.az) * ce * view.dist, view.ty + Math.sin(view.el) * view.dist, view.tz + Math.cos(view.az) * ce * view.dist);
  cam.lookAt(view.tx, view.ty, view.tz);
}
function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
function render() { resize(); placeCam(); renderer.render(scene, cam); }
const phaseEl = document.getElementById('phase'), scrub = document.getElementById('scrub'), statsEl = document.getElementById('stats');
function phaseName(c) { return c < 2.0 ? 'idle: taunting' : c < S0 ? 'wind-up' : c < S1 + 0.1 ? 'spew' : 'recover'; }
function tick(now) {
  if (last != null && playing) t += Math.min(0.1, (now - last) / 1000) * speed; last = now;
  update(); render();
  const c = ((t % P) + P) % P; phaseEl.textContent = phaseName(c) + '  ' + c.toFixed(2) + ' s'; if (playing) scrub.value = c.toFixed(2);
  statsEl.textContent = renderer.info.render.triangles + ' tris · ' + renderer.info.render.calls + ' draws · update ' + updMs.toFixed(1) + ' ms';
  if (!window.SPC_HEADLESS) requestAnimationFrame(tick);
}

/* ---- the controls ---- */
const dEl = document.getElementById('designs');
for (const [d, label] of DESIGNS) { const b = document.createElement('button'); b.textContent = label; b.dataset.d = d; b.onclick = () => { design = d; applyDesign(); }; dEl.appendChild(b); }
document.getElementById('litS').onclick = () => { light = 'stomach'; applyLight(); };
document.getElementById('litL').onclick = () => { light = 'lit'; applyLight(); };
const playB = document.getElementById('play'); playB.onclick = () => { playing = !playing; playB.textContent = playing ? 'Pause' : 'Play'; };
const spdB = document.getElementById('spd'); spdB.onclick = () => { speed = speed === 1 ? 0.5 : speed === 0.5 ? 0.25 : 1; spdB.textContent = (speed === 1 ? '1' : speed === 0.5 ? '½' : '¼') + '×'; };
scrub.oninput = () => { playing = false; playB.textContent = 'Play'; t = Math.floor(t / P) * P + parseFloat(scrub.value); };
const notesEl = document.getElementById('notes'); document.getElementById('noteBtn').onclick = () => notesEl.classList.toggle('hide');
// orbit: drag turns, wheel / pinch zooms, right-drag / two fingers pans
const ptrs = new Map(); let pinch0 = 0;
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } });
canvas.addEventListener('pointerup', (e) => ptrs.delete(e.pointerId)); canvas.addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId));
function pan(dx, dy) { const k = view.dist * 0.0016, rx = Math.cos(view.az), rz = -Math.sin(view.az); view.tx -= dx * k * rx; view.tz -= dx * k * rz; view.ty += dy * k; }
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; p.x = e.clientX; p.y = e.clientY; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0) view.dist = clamp(view.dist * pinch0 / d, 0.2, 6); pinch0 = d; pan(dx / 2, dy / 2); }
  else if (p.b === 2 || e.shiftKey) { pan(dx, dy); p.x = e.clientX; p.y = e.clientY; }
  else { view.az -= dx * 0.006; view.el = clamp(view.el + dy * 0.005, -0.6, 1.35); p.x = e.clientX; p.y = e.clientY; }
});
canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.dist = clamp(view.dist * Math.exp(e.deltaY * 0.001), 0.2, 6); }, { passive: false });
window.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); playB.click(); } });

/* ---- the notes (also in docs/spewer_concepts.md) ---- */
const NOTES = /*NOTES*/{};

/* ---- the hook the clip renderer drives ---- */
window.SPC = {
  setDesign(d) { design = d; applyDesign(); }, setLight(l) { light = l; applyLight(); },
  setTime(x) { playing = false; t = x; update(); },
  setView(v) { Object.assign(view, v); }, view: () => ({ ...view }),
  render() { render(); return renderer.info.render.triangles; },
  bench(d, n = 60) { this.setDesign(d); const t0 = performance.now(); for (let i = 0; i < n; i++) { t = 6 + i * 0.1; update(); } const ms = (performance.now() - t0) / n; render(); return { updateMs: +ms.toFixed(2), tris: renderer.info.render.triangles, draws: renderer.info.render.calls }; },
};
applyDesign(); applyLight();
if (window.SPC_HEADLESS) { update(); render(); } else requestAnimationFrame(tick);
})();
