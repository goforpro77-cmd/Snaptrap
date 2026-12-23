/* The flesh chunk library (round 18, session "lab18"): one set of GLSL chunks and one material patch for every flesh surface in the film,
   after acid18's spewer concepts (tools/spewer_concepts/src.js on claude/r18-acid): warped ridged wrinkles, veins, warts and papillae,
   maroon / bruise / ochre / grey mottling, a wet clearcoat with a broken highlight, and translucent thin skin.
   Written to be dropped into the film unchanged (phase 2: as a src file before the materials that use it); docs/flesh_lab.html builds
   its swatches from this file and nothing else.

   One program serves every surface: what differs between the maw, the gullet, the rugae and a nozzle is a profile (13 numbers and two
   colours, passed as uniforms), not code, so the film compiles one detailed flesh program (and one ps1 one) per light setup, not nine.

   Coordinates. The detail is a function of a 3D point q fixed to the flesh, never of the world, so nothing swims:
     FL_Q_POS  (default) q = the object-space position (geometry that is not rewritten per frame);
     FL_Q_ATTR q = attribute aFlQ (surfaces rewritten per frame give each vertex a rest coordinate, e.g. (u along, cos th, sin th)).
   q is scaled by the profile's scale (detail features per metre).

   Detail levels (cost, see docs/r18_flesh.md):
     FL_LOD 2  detailed: everything per pixel (about 9 fbm-equivalents a pixel), fwidth fades every feature before it can alias;
     FL_LOD 1  detailed, far: the fine wrinkles, papillae and the second vein net dropped (about 5);
     FLESH.ps1 the same function per vertex, in the vertex shader, at 2 octaves: the detail lands at vertex resolution in Gouraud colour
               (the PS1 look: blocky, swimming-free, no bump, no clearcoat), quantised to 15-bit colour in the fragment shader.
   Old <-> new blend (o.blend): the material keeps the film's own inputs (map, colour, fold-shading vertex colour, bump map, Phong
   shininess as roughness) and every output is a lerp between those and the detail by uFlMix (0 = the film's material, 1 = the new
   flesh): albedo, roughness, bump (the film's bump map scaled by 1 - mix, the detail's by mix), clearcoat and glow. An input blend, so
   the lighting sees one material: no dither, no pattern. o.edgeAttr adds aFlE (0..1 per vertex): where it is 1 the blend is fully new,
   so a blended surface (the lip) meets its fully new neighbours (the palate) with no step. FLESH.MIX holds the agreed defaults.
   Uniforms (all shared: the lab's sliders and, in the film, one control per look):
     uFlKnob  = (wrinkle depth, vein density, wetness, translucency)   uFlMottle = mottling   uFlTime = scene time (s)
   Per surface (FLESH.profile): uFlA = (ridge, ridge frequency, papillae, warts)   uFlB = (veins, ribs, creases, bump metres)
                               uFlC = (roughness, clearcoat, ochre, grey)        uFlD = (bruise, thin skin, darkening, scale)
                               uFlC0, uFlC1 = the base colour pair (sRGB, converted here) */
(function (root) {
'use strict';
const NOISE = `
float flH3(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float flVn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(flH3(i), flH3(i + vec3(1, 0, 0)), f.x), mix(flH3(i + vec3(0, 1, 0)), flH3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(flH3(i + vec3(0, 0, 1)), flH3(i + vec3(1, 0, 1)), f.x), mix(flH3(i + vec3(0, 1, 1)), flH3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float flFbm(vec3 p, int n) { float s = 0.0, a = 0.5, w = 0.0; for (int i = 0; i < 4; i++) { if (i >= n) break; s += a * flVn(p); w += a; p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s / w; }
#ifdef FL_LINEAR_WORKFLOW
vec3 flS2L(vec3 c) { return pow(c, vec3(2.2)); }   // (a renderer with sRGB output: colours given in sRGB go linear)
#else
vec3 flS2L(vec3 c) { return c; }                   // (the film renders with linear output and no tone mapping: colours are used as given)
#endif
`;
/* the detail: q (flesh coordinates, already scaled), fq (q units per pixel, 0 per vertex), thin (0..1 thin skin, e.g. stretched), dark
   (0..1 into a throat or fold) -> colour, height (for the bump), roughness, clearcoat, glow under thin skin.
   LOD: 2 all, 1 far (no fine layer, one vein net), 0 per vertex (2-octave fbm, no fine layer) */
const DETAIL = `
/* a thin line where r (>= 0) dips to 0, w wide; fw = how much r changes across a pixel: the line widens to at least a pixel and fades as
   it does, so a line never goes thinner than a pixel (thin lines under a bump sparkle: "floating dots") */
float flLine(float r, float w, float fw) { float W = w + fw; return (1.0 - smoothstep(0.0, W, r)) * (w / W); }
struct FlOut { vec3 col; float h; float rough; float cc; vec3 sss; };
uniform vec4 uFlA, uFlB, uFlC, uFlD, uFlKnob; uniform vec3 uFlC0, uFlC1; uniform float uFlMottle, uFlTime;
FlOut fleshDetail(vec3 q, float fq, float thin, float dark, int lod) {
  FlOut o; int oc = lod == 0 ? 2 : 4;
  #define FLAA(f) (1.0 - smoothstep(0.16, 0.42, fq * (f)))
  float m1 = flFbm(q * 0.11, oc), m2 = flFbm(q * 0.2 + 7.3, oc), m3 = flFbm(q * 0.37 + 13.1, oc);
  float patchy = smoothstep(0.3, 0.72, m1 * 0.6 + m3 * 0.4);
  // warped ridged wrinkles: they wander, fork and fade (one warp fbm, reused three ways)
  float wv = flFbm(q * 0.3 + 1.0, oc);
  vec3 wq = q + 3.0 * vec3(wv, flFbm(q * 0.3 + 5.0, oc), wv * 0.7 - 0.35);
  float r1 = abs(2.0 * flFbm(wq * vec3(0.9, 0.38, 0.38), oc) - 1.0);
  float r2 = lod == 2 ? abs(2.0 * flFbm(wq * vec3(2.2, 1.1, 1.1) + 17.0, oc) - 1.0) : 1.0;
  float crease = clamp(flLine(r1, 0.22, fq * 2.0) * FLAA(1.2) * (0.3 + 0.7 * patchy) + 0.6 * flLine(r2, 0.2, fq * 4.5) * FLAA(2.8) * patchy, 0.0, 1.0) * uFlB.z;
  float fine = lod == 2 ? flFbm(q * vec3(2.5, 4.0, 4.0), 3) * FLAA(5.0) : 0.5;
  // bumps: warts (sparse, ochre-grey, rough) and papillae (dense, small)
  float wart = smoothstep(0.68, 0.92, flVn(q * 2.0 + 31.0)) * FLAA(3.5) * smoothstep(0.35, 0.7, m2) * uFlA.w;
  float pap = lod == 2 ? smoothstep(0.45, 0.9, flVn(q * 3.5 + 5.0)) * FLAA(6.0) * uFlA.z : 0.0;
  // veins: two nets of thin ridged lines, the second finer; density widens the lines and lowers the gate
  float vd = uFlKnob.y, v1 = abs(flFbm(q * 0.16 + vec3(0.0, 2.0, 5.0), oc) - 0.5);
  float vein = flLine(v1, 0.016 + 0.035 * vd, fq * 0.5) * FLAA(1.6) * smoothstep(0.55 - 0.3 * vd, 0.75 - 0.3 * vd, m3);
  if (lod == 2) { float v2 = abs(flFbm(q * 0.42 + vec3(4.0, 1.0, 7.0), oc) - 0.5); vein = max(vein, 0.5 * flLine(v2, 0.012 + 0.022 * vd, fq * 1.3) * FLAA(3.6) * smoothstep(0.6 - 0.3 * vd, 0.8 - 0.3 * vd, m1)); }
  vein *= uFlB.x;
  // ridges (rugae, mucosal folds, pleats): bands across q.x, wandering with the mottle; ribs: finer muscle banding
  float ridge = (0.5 + 0.5 * sin(q.x * uFlA.y + 2.2 * m2 * 3.0 + 1.3 * sin(q.y * 0.9 + q.z * 0.7))) * FLAA(0.3 * uFlA.y);
  ridge = smoothstep(0.25, 0.95, ridge) * uFlA.x;
  float rib = (0.5 + 0.5 * sin(q.x * 1.3 + 1.5 * m1)) * FLAA(0.4) * uFlB.y;
  // colour: the profile's pair, mottled toward bruise, ochre and grey, darker bruises, darker in the creases and folds
  vec3 c0 = flS2L(uFlC0), c1 = flS2L(uFlC1), bruise = flS2L(vec3(0.21, 0.075, 0.17)), ochre = flS2L(vec3(0.46, 0.34, 0.16)), grey = flS2L(vec3(0.36, 0.33, 0.33));
  float mo = uFlMottle;
  vec3 col = mix(c0, c1, smoothstep(0.3, 0.7, mix(0.5, m1, 0.4 + 0.6 * mo)));
  col = mix(col, bruise, smoothstep(0.45, 0.75, m3) * uFlD.x * mo);
  col = mix(col, ochre, smoothstep(0.5, 0.78, m2) * uFlC.z * mo);
  col = mix(col, grey, smoothstep(0.5, 0.8, m3 * 0.5 + m2 * 0.5) * uFlC.w * mo);
  col *= 1.0 - 0.5 * smoothstep(0.58, 0.8, m1 * 0.5 + m3 * 0.5) * mo;
  col *= 0.82 + 0.36 * mix(0.5, m2, mo);                                                     // (a broad light-dark swing: the concept's skin is never one flat colour)                       // darker bruised patches
  float wk = uFlKnob.x;
  col *= 1.0 - clamp(0.42 * crease * wk + 0.35 * (1.0 - ridge) * uFlA.x, 0.0, 0.8);                          // dark in the creases and between the ridges
  col = mix(col, flS2L(vec3(0.13, 0.05, 0.17)), vein * 0.85);
  col = mix(col, mix(ochre, grey, 0.55) * 1.1, wart * 0.75);
  col *= 0.8 + 0.34 * pap;
  col *= 1.0 - 0.85 * dark * uFlD.z;
  // thin skin: waxy and paler, the dark fluid moving inside it, a little light coming through
  float th = clamp(thin * uFlD.y * uFlKnob.w * 1.6, 0.0, 1.0);
  col = mix(col, flS2L(vec3(0.48, 0.36, 0.32)), th * 0.3);
  float fl = lod == 0 ? 0.0 : smoothstep(0.42, 0.6, flFbm(q * 0.085 + vec3(-uFlTime * 0.6, uFlTime * 0.12, 0.0), 3));
  col = mix(col, flS2L(vec3(0.16, 0.13, 0.045)), th * fl * 0.6);
  o.sss = col * th * 0.35 * (1.0 - 0.6 * fl);
  o.col = col;
  o.h = (0.35 * rib + 0.9 * ridge) * wk - 0.9 * crease * wk + 0.5 * (fine - 0.5) * wk + 1.1 * wart + 0.6 * vein + 0.9 * pap;
  // wet: low roughness in the creases and on the ridges' crowns, a clearcoat broken by drier patches (the highlight breaks up)
  float wet = uFlKnob.z, dry = smoothstep(0.45, 0.7, flFbm(q * 0.6 + 50.0, oc == 2 ? 2 : 3)) * (1.0 - 0.6 * crease);
  o.rough = clamp(mix(uFlC.x, max(0.14, uFlC.x * 0.45), wet * (0.5 + 0.5 * crease)) + 0.18 * wart + 0.25 * dry * (1.0 - wet * 0.5), 0.1, 0.9);
  o.cc = uFlC.y * wet * (1.0 - 0.75 * dry) * (1.0 - 0.5 * wart);
  return o;
}
`;
/* bump from the height by screen-space derivatives (no tangents needed: works on any mesh) */
const BUMP = `
vec3 flPerturbN(vec3 sp, vec3 sn, vec2 dH, float fd) {
  vec3 sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, sn), r2 = cross(sn, sx); float det = dot(sx, r1) * fd;
  return normalize(abs(det) * sn - sign(det) * (dH.x * r1 + dH.y * r2)); }
`;
const PROFILE_KEYS = ['uFlA', 'uFlB', 'uFlC', 'uFlD', 'uFlC0', 'uFlC1'];
function uniformsFor(prof, shared) {
  const u = { uFlKnob: shared.uFlKnob, uFlMottle: shared.uFlMottle, uFlTime: shared.uFlTime };
  u.uFlA = { value: new THREE.Vector4().fromArray(prof.a) }; u.uFlB = { value: new THREE.Vector4().fromArray(prof.b) };
  u.uFlC = { value: new THREE.Vector4().fromArray(prof.c) }; u.uFlD = { value: new THREE.Vector4().fromArray(prof.d) };
  u.uFlC0 = { value: new THREE.Vector3().fromArray(prof.c0) }; u.uFlC1 = { value: new THREE.Vector3().fromArray(prof.c1) };
  u.uFlMix = { value: 1 }; u.uFlOldR = { value: 0.5 };
  return u;
}
function qVert(o, k = 1) {
  const sc = 'uFlD.w' + (k !== 1 ? ' * ' + k.toFixed(3) : '');
  return o.qAttr ? ['attribute vec3 aFlQ; varying vec3 vFlQ;', 'vFlQ = aFlQ * ' + sc + ';'] : ['varying vec3 vFlQ;', 'vFlQ = position * ' + sc + ';'];
}
/* the detailed patch: a MeshPhysicalMaterial (clearcoat on) whose colour, roughness, normal, clearcoat and emission come from the detail.
   o: { qAttr: false, lod: 2, thinAttr: false (attribute aFlT = (thin, dark) per vertex; else the profile's thin everywhere, dark 0) } */
function detailed(mat, prof, shared, o = {}) {
  const lod = o.lod == null ? 2 : o.lod, q = qVert(o), U = uniformsFor(prof, shared);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uFlD;\n' + q[0] + (o.thinAttr ? '\nattribute vec2 aFlT; varying vec2 vFlT;' : '') + (o.edgeAttr ? '\nattribute float aFlE; varying float vFlE;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + q[1] + (o.thinAttr ? ' vFlT = aFlT;' : '') + (o.edgeAttr ? ' vFlE = aFlE;' : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlQ;' + (o.thinAttr ? ' varying vec2 vFlT;' : '') + (o.edgeAttr ? ' varying float vFlE;' : '') + NOISE + DETAIL + BUMP + 'uniform float uFlMix, uFlOldR; FlOut gFl; float gFlW;\n')
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float fq = length(fwidth(vFlQ)) + 1e-4; ${o.thinAttr ? 'vec2 tt = vFlT;' : 'vec2 tt = vec2(1.0, 0.0);'}
    gFl = fleshDetail(vFlQ, fq, tt.x, tt.y, ${lod}); gFlW = ${o.edgeAttr ? 'mix(uFlMix, 1.0, smoothstep(0.0, 1.0, vFlE))' : 'uFlMix'};
    diffuseColor.rgb = mix(diffuseColor.rgb, gFl.col, gFlW); }`)   // (the film's albedo here is its colour x map x fold shading)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(uFlOldR, gFl.rough, gFlW);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec2 dH = vec2(dFdx(gFl.h), dFdy(gFl.h)) * uFlB.w; float px = length(fwidth(vViewPosition)) + 1e-7, sl = length(dH) / px;
    dH *= min(1.0, 0.9 / (sl + 1e-6)) * gFlW;   // (no slope steeper than ~40 degrees within a pixel: steep bumps sparkle under a wet coat)
    normal = flPerturbN(-vViewPosition, normal, dH, faceDirection); }`)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef CLEARCOAT\nclearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.85));\n#endif')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gFl.sss * gFlW;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
  { vec3 nd = max(abs(dFdx(normal)), abs(dFdy(normal))); float gr = min(0.8, 3.0 * max(max(nd.x, nd.y), nd.z));   // (specular anti-aliasing: where the bumped normal turns fast across a pixel the highlight widens instead of sparkling)
    float gz = 1.0 - abs(dot(normal, normalize(vViewPosition))); gz *= gz;   // (grazing: down a tube every wall is seen edge-on, and the Fresnel
    material.specularRoughness = min(1.0, material.specularRoughness + gr + 0.35 * gz);   //  sheen there would turn the folds into white rings: softened)
  #ifdef CLEARCOAT
    material.clearcoat = gFl.cc * (1.0 - 0.6 * gz) * gFlW; material.clearcoatRoughness = min(1.0, material.clearcoatRoughness + gr + 0.3 * gz);
  #endif
  }`);
  };
  mat.customProgramCacheKey = () => 'fleshD' + lod + (o.qAttr ? 'a' : 'p') + (o.thinAttr ? 't' : '') + (o.edgeAttr ? 'e' : '');
  mat.extensions = { derivatives: true };
  mat.userData.flBump = mat.bumpScale; U.uFlOldR.value = o.oldShininess != null ? Math.sqrt(2 / (o.oldShininess + 2)) : 0.5;   // (Phong shininess -> the roughness with the same lobe width)
  setMix(mat, U, o.mix == null ? 1 : o.mix);
  return U;
}
/* the ps1 patch: the same detail per vertex (2 octaves, no fine layer), as Gouraud colour on a Lambert material; 15-bit colour.
   The film's ps1 look keeps its own lighting, fog and finish; this only gives its flesh the same mottle, creases, veins and warts,
   at the resolution its meshes have. o.qScale (default 0.35) makes the features larger to match the vertex spacing: sampled finer than
   the mesh, per-vertex noise reads as speckle (floating dots), which the rules forbid */
function ps1(mat, prof, shared, o = {}) {
  const q = qVert(o, o.qScale == null ? 0.35 : o.qScale), U = uniformsFor(prof, shared);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + NOISE + DETAIL + q[0].replace('varying vec3 vFlQ;', 'vec3 vFlQ;') + '\nvarying vec3 vFlCol;' + (o.thinAttr ? '\nattribute vec2 aFlT;' : '') + (o.edgeAttr ? '\nattribute float aFlE; varying float vFlE;' : ''))
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  ${q[1]} { FlOut f = fleshDetail(vFlQ, 0.0, ${o.thinAttr ? 'aFlT.x, aFlT.y' : '1.0, 0.0'}, 0);
    vFlCol = 0.85 * f.col * (1.0 + 0.9 * clamp(f.h, -0.6, 0.6)) + f.sss; ${o.edgeAttr ? 'vFlE = aFlE;' : ''} }`);   // (the bump as shading: raised lighter, creases darker)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlCol; uniform float uFlMix;' + (o.edgeAttr ? ' varying float vFlE;' : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float w = ${o.edgeAttr ? 'mix(uFlMix, 1.0, smoothstep(0.0, 1.0, vFlE))' : 'uFlMix'}; diffuseColor.rgb = floor(mix(diffuseColor.rgb, vFlCol, w) * 31.0 + 0.5) / 31.0; }`);
  };
  mat.customProgramCacheKey = () => 'fleshP' + (o.qAttr ? 'a' : 'p') + (o.thinAttr ? 't' : '') + (o.edgeAttr ? 'e' : '') + (o.qScale == null ? '' : o.qScale);
  mat.userData.flBump = mat.bumpScale; setMix(mat, U, o.mix == null ? 1 : o.mix);
  return U;
}
/* the old <-> new blend of one material (0 = the film's material, 1 = the new flesh). The film's bump map fades out as the detail's
   bump fades in. For a fully new material (mix 1) the film's map and bump map can be left off: the blend then costs nothing */
function setMix(mat, U, v) {
  U.uFlMix.value = v; if (mat.bumpMap) mat.bumpScale = (mat.userData.flBump || 0) * (1 - v);
}
/* the shared controls (one set for the film): wrinkle depth, vein density, wetness, translucency; mottling; time */
/* the agreed old <-> new defaults (the user's picks from the lab, round 18): the gullet inside and out half and half, the lip about
   half (its old fibrous streaks inside the new flesh, fully new where it meets the palate), everything else new */
const MIX = { gulletIn: 0.5, gulletOut: 0.5, lip: 0.6 };
const mixFor = (k) => (MIX[k] == null ? 1 : MIX[k]);
function shared() { return { uFlKnob: { value: new THREE.Vector4(1, 0.5, 0.7, 0.5) }, uFlMottle: { value: 1 }, uFlTime: { value: 0 } }; }
/* the surfaces' profiles. a: ridge, ridge freq, papillae, warts  b: veins, ribs, creases, bump (m)  c: roughness, clearcoat, ochre, grey
   d: bruise, thin skin, darkening, scale (features per m)   c0, c1: base colour pair (sRGB 0..1) */
const PROFILES = {
  maw:        { a: [0.0, 1.0, 0.25, 0.7], b: [0.8, 0.3, 1.0, 0.0052], c: [0.48, 0.7, 0.45, 0.45], d: [0.6, 0.2, 0.6, 28], c0: [0.31, 0.06, 0.085], c1: [0.21, 0.075, 0.17] },
  throat:     { a: [0.2, 2.2, 0.35, 0.1], b: [0.5, 0.2, 0.8, 0.0056], c: [0.85, 0.3, 0.3, 0.25], d: [0.5, 0.25, 0.9, 22], c0: [0.30, 0.07, 0.07], c1: [0.18, 0.04, 0.06] },
  sphincter:  { a: [0.6, 3.0, 0.0, 0.35], b: [0.9, 0.9, 1.0, 0.0065], c: [0.4, 0.75, 0.35, 0.35], d: [0.7, 0.35, 0.5, 24], c0: [0.33, 0.07, 0.075], c1: [0.22, 0.06, 0.12] },
  gulletIn:   { a: [0.7, 1.6, 0.4, 0.0], b: [0.45, 0.1, 0.7, 0.0047], c: [0.3, 0.95, 0.3, 0.2], d: [0.45, 0.45, 0.5, 20], c0: [0.36, 0.085, 0.075], c1: [0.2, 0.05, 0.06] },
  gulletOut:  { a: [0.0, 1.0, 0.0, 0.25], b: [1.0, 0.6, 0.6, 0.0042], c: [0.5, 0.45, 0.35, 0.25], d: [0.6, 0.45, 0.3, 14], c0: [0.30, 0.06, 0.07], c1: [0.20, 0.05, 0.09] },
  cardia:     { a: [0.55, 3.5, 0.15, 0.3], b: [0.8, 0.8, 1.0, 0.0061], c: [0.38, 0.8, 0.4, 0.3], d: [0.65, 0.3, 0.6, 22], c0: [0.32, 0.07, 0.07], c1: [0.2, 0.05, 0.1] },
  stomach:    { a: [0.85, 1.1, 0.3, 0.35], b: [0.4, 0.2, 0.8, 0.0082], c: [0.42, 0.7, 0.55, 0.4], d: [0.6, 0.2, 0.55, 9], c0: [0.30, 0.07, 0.07], c1: [0.20, 0.06, 0.09] },
  tentacle:   { a: [0.0, 1.0, 0.2, 0.9], b: [0.9, 0.7, 0.9, 0.0042], c: [0.45, 0.65, 0.5, 0.5], d: [0.7, 0.6, 0.2, 40], c0: [0.31, 0.06, 0.085], c1: [0.21, 0.075, 0.17] },
  nozzle:     { a: [0.2, 4.0, 0.6, 0.8], b: [0.7, 0.5, 1.0, 0.0038], c: [0.38, 0.8, 0.55, 0.4], d: [0.6, 0.5, 0.7, 48], c0: [0.36, 0.08, 0.08], c1: [0.24, 0.07, 0.12] },
};
PROFILES.lip = PROFILES.maw;   // (the lip is the maw's flesh: what sets it apart is the old fibrous streaking it keeps (MIX.lip), so its edges meet the palate seamlessly)
root.FLESH = { NOISE, DETAIL, BUMP, PROFILES, MIX, mixFor, shared, detailed, ps1, setMix, version: 2 };
})(typeof window !== 'undefined' ? window : globalThis);
