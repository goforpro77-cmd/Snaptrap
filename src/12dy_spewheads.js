/* ---------- round 18c (session "acid18"): the spewer heads (localStorage `snaptrap-spewhead`, 01_core SPW_HEAD) ----------
   The user picked from the concept page (docs/spewer_concepts.html, tools/spewer_concepts/src.js): "mix" (default): every mouthed spewer an
   EVERTER (a blunt sheath; a raw ribbed proboscis lurches out of it, writhing, a ruffled frill flares and it spews; then it is pulled back
   in), each with its own lurches, idle sway and timing, plus one SPHINCTER hung from the roof right over her (its hood peels back, the
   puckered ring pushes out and clenches, a bulge climbs its stalk, it blows open onto her head and back). "everter" | "sphincter" | "split" |
   "lamprey" put that head on all of them; "classic" is v40.13 exactly (none of this is built: SPHD is null).
   The heads are the concept page's code, copied from tools/spewer_concepts/src.js (NOISE, FLESH_COLOR, ACID_COLOR, Surf, frames, profile,
   revolve, Rope, HEADS) with three film changes: Phong materials patched through chainShader (and xrHook'd in 12dz), the everter's lurches
   and reach per instance (sp.jerks, sp.maxExt), and the acid's glow raised for the film's darker light:
   each one pure in its own cycle time c (0-2 idle and taunt, 2-3.9 wind-up, 3.9-5.1 spew, 5.1-6 recover), which 12dz maps onto the film's
   gush schedule (sphC). The head is drawn in a group placed at the stalk's tip and scaled to its girth (no rotation: down is still down,
   so drool hangs and the proboscis sags). The stalk keeps 12dz's motion (uncoil, weave, rear, lunge, peristalsis, the swallow-bulge) and
   gets the heads' flesh shader (S4, the one over her, hangs as a short cord from the roof: 12dz spwHang). The fluid (12dz spwGushH) is
   the concept's stream, aimed onto her. Materials are Phong (the film's light; ps1 the same
   look without the bump, lower resolution). Pure in t. */
/* round 19 (acid18): localStorage snaptrap-evx (default on; "off" = v40.74 exactly): the everters evert far further out of their sheath (a
   long, wet, inside-out proboscis that rolls out: its rings stay put as the tip advances, it sags with its own weight and settles after each
   lurch), and 12dz gives each its own lane round her (spread out, never crowding each other or the sphincter head). Mix and everter only */
const SPW_EVX = SPW_EVC && (() => { try { return localStorage.getItem("snaptrap-evx") !== "off"; } catch (e) { return true; } })();
const SPHD = !SPRAY_ON || SPW_HEAD === "classic" ? null : (() => {
const V3 = THREE.Vector3, TAU = Math.PI * 2, S0 = 3.9, S1 = 5.1, PS = LOOK.ps1;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), sst = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const sm = (a, b, x) => sst((x - a) / (b - a)), lerp = (a, b, f) => a + (b - a) * f, gauss = (x, w) => Math.exp(-(x * x) / (w * w));
function hash(i, s) { let h = (Math.imul(i | 0, 374761393) + Math.imul((s | 0) + 7, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function n1(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, s), hash(i + 1, s), u) * 2 - 1; }
const s2l = (h) => new THREE.Color(h).convertSRGBToLinear();
/* fix18 r21 (the user: "the quality on the spewers is way lower than the lab you did"): SPW_LAB (snaptrap-spwlab, default on; off = v41.06):
   the heads in the lab's own look. Detailed: the lab's material (Physical, roughness from the shader, clearcoat 0.6 / 0.22) and the lab's
   tone curve and sRGB encoding on the head's own pixels (the film draws linear with no curve, so the head's s2l colours came out ~2.4x dark in
   the mid-tones). PS1: Phong kept (faceted, no bump), the same curve, a broad warm sheen, not the x0.55 darkening */
const SPW_LAB = (() => { try { return localStorage.getItem("snaptrap-spwlab") !== "off"; } catch (e) { return true; } })();
const LAB_OUT = `
vec3 spwRRT(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
uniform vec3 uLab;
vec3 spwLabOut(vec3 c) {
  const mat3 AI = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 AO = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  c = clamp(AO * spwRRT(AI * (c * (uLab.x / 0.6))), 0.0, 1.0); c = pow(c, vec3(uLab.y)) * (1.0 + uLab.z);   // (y > 1: the darks deepened against the VHS lift, no clipping; z: a gain)
  return mix(c * 12.92, 1.055 * pow(c, vec3(0.41667)) - 0.055, step(0.0031308, c)); }
`;
const U = { uLab: { value: new THREE.Vector3(PS ? 0.34 : 0.5, PS ? 1.4 : 1.2, 0.0) }, uTime: { value: 0 }, uSSS: { value: 0.16 }, uRimK: { value: 1 }, uAcidK: { value: 0 } };   // (uAcidK: r18d batch 9, 12dz SPW_LIT: the acid's own amber glow, for the everter's spit; 0 = as before)   // (uRimK: r18d batch 7, 12dz SPW_LIT: the rim's strength; 1 = v40.35)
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
    float rg4 = pow(0.5 + 0.5 * sin(vSt.x * 370.0 + 1.8 * sin(vSt.x * 70.0 + vSt.y)), 2.0);   // (batch 6: its ring ribs, fixed to the tip like the geometry's; the grooves dark, the crests pale and glossy)
    h = -0.6 * crease + 0.5 * pap + 0.8 * vein + 0.25 * fine + 0.9 * rg4;
    col *= (0.86 + 0.16 * (1.0 - crease)) * (0.55 + 0.6 * rg4);
    col = mix(col, s2l(vec3(0.58, 0.34, 0.3)), rg4 * smoothstep(0.4, 0.8, m2) * 0.35);
    col = mix(col, s2l(vec3(0.17, 0.07, 0.2)), vein * 0.8);
    rough = mix(0.26, 0.1, max(crease, rg4)); gBump = 0.0032;
    if (reg > 4.5) { rough = mix(0.16, 0.06, max(crease, rg4)); col *= 1.06; }   // (round 19, evx: the long proboscis, wetter: it glistens)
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

const ACID_COLOR = `{
  float fc = abs(dot(normalize(vNormal), normalize(vViewPosition))), edge = 1.0 - fc;
  float f = fbm(vec3(vSt.x * 40.0 - uTime * 3.0, cos(vSt.y) * 1.6, sin(vSt.y) * 1.6 + vX.y * 4.0)), f2 = fbm(vec3(vSt.x * 110.0, cos(vSt.y) * 3.0, sin(vSt.y) * 3.0 + vX.y * 9.0));
  vec3 bile = s2l(vec3(0.13, 0.095, 0.03)), amber = s2l(vec3(0.62, 0.42, 0.1)), murk = s2l(vec3(0.3, 0.24, 0.08));
  vec3 col = mix(bile, murk, smoothstep(0.35, 0.75, f) * 0.6);                           // cloudy: darker and lighter swirls carried along
  col = mix(col, amber, pow(edge, 1.6) * 0.85);                                            // thin at the edges: light comes through, amber
  col = mix(col, s2l(vec3(0.5, 0.45, 0.3)), smoothstep(0.74, 0.86, f2) * 0.4 * (1.0 - vX.x)); // scum flecks
  gH = 0.6 * f + 0.4 * f2; gRough = 0.07; gBump = 0.0009;
  gSSS = amber * pow(edge, 2.0) * 0.9 + amber * 0.11;
  gSSS += amber * uAcidK * (0.35 + 0.65 * pow(edge, 1.2));                                // (r18d batch 9: lit amber in the everter's close-up)                                     // glowing where it is thin (the film: a little more than the page; its light is darker)
  diffuseColor.rgb = col; diffuseColor.a = mix(0.97, 0.62, pow(edge, 1.5));
}`;

/* fix18 r21 (spwlab, PS1): the lab's detail in the console's terms. At its low resolution the flesh's fine detail faded out (its AA) and
   the heads read as smooth dark blobs: here the features are 2.4x larger, the tone painted in 7 steps, creases and veins drawn as hard
   lines, the stalk and the everted neck in ribbed bands, the mouth and throat lit enough to read; the wet highlight is a painted band
   (patchCommon), not a specular glint, so it cannot shimmer */
const FLESH_P1 = FLESH_COLOR.replace('? 170.0 : 62.0', '? 90.0 : 26.0').replace('bruise = s2l(vec3(0.21, 0.075, 0.17))', 'bruise = s2l(vec3(0.22, 0.06, 0.08))').replace('s2l(vec3(0.20, 0.11, 0.24)), vein * 0.55', 's2l(vec3(0.17, 0.05, 0.06)), vein * 0.55').replace('s2l(vec3(0.17, 0.07, 0.2)), vein * 0.8', 's2l(vec3(0.17, 0.05, 0.06)), vein * 0.8').replace('vSt.x * 370.0', 'vSt.x * 150.0')
  .replace('col *= 1.0 - 0.9 * vX.y;', 'col *= 1.0 - 0.6 * vX.y;')
  .replace('  gH = h; gRough', `  { col = mix(col, col * vec3(1.0, 0.85, 0.9), thin * 0.6); float L = max(dot(col, vec3(0.3, 0.59, 0.11)), 1e-4), Lq = max(floor(pow(L, 0.4545) * 7.0) / 7.0 + 0.04, 0.03);
    col *= pow(Lq, 2.2) / L;
    if (reg < 1.5 || reg > 3.5) col = mix(col, col * 0.4, step(0.25, crease));
    if (reg < 1.5 || reg > 3.5) col = mix(col, s2l(vec3(0.15, 0.04, 0.05)), step(0.25, vein) * 0.85);   // (veins dark maroon: no purple on the console's heads)
    if (reg < 0.5) col *= 0.72 + 0.28 * step(0.5, fract(vSt.x * 20.0));
    if (reg > 3.5) col *= 0.7 + 0.45 * step(0.5, fract(vSt.x * 150.0 / 6.2832 + 0.25));
    if (reg > 1.5 && reg < 2.5) col = max(col, s2l(vec3(0.36, 0.09, 0.08)) * (1.0 - 0.55 * vX.y)); }
  gH = h; gRough`);
/* the film's version of the concept's shader patch: Phong (its lights), the gloss set per fragment (specularStrength from the shader's
   roughness), the bump (not on ps1), a warm rim off the dark roof, and the highlight kept warm whatever gel lights it (12dz SPR_GLINT) */
function patchCommon(sh, pars, color, tube, rim, lab) {
  sh.uniforms.uLab = U.uLab; sh.uniforms.uTime = U.uTime; sh.uniforms.uSSS = U.uSSS; sh.uniforms.uRimK = U.uRimK; sh.uniforms.uAcidK = U.uAcidK;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + (tube ? 'varying vec3 vSt; varying vec3 vX;' : VERT_PARS))
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (tube ? 'vSt = vec3(uv.y, uv.x * 6.2831853, 5.0); vX = vec3(0.0, uv.y * 0.3, 0.01);' : 'vSt = aSt; vX = aX;'));
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSt; varying vec3 vX; uniform float uTime; uniform float uSSS; uniform float uRimK; uniform float uAcidK;\n' + NOISE + (lab ? LAB_OUT : '') + pars)
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + color + (PS && rim && !lab ? '\ndiffuseColor.rgb *= 0.55;' : ''))   // (ps1: its flat light lit flesh candy pink; as 12dz's classic stalk)
    .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength = clamp(1.3 - 1.7 * gRough, 0.04, 1.0);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (PS ? '' : 'normal = perturbN(-vViewPosition, normal, vec2(dFdx(gH), dFdy(gH)) * gBump, faceDirection);'))
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gSSS;' + (rim ? '\ntotalEmissiveRadiance += ' + (lab ? 'vec3(0.62, 0.16, 0.2) * 1.3' : 'vec3(0.5, 0.2, 0.13)') + ' * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.6) * 0.5 * uRimK * diffuseColor.rgb;' : ''))
    .replace('#include <aomap_fragment>', 'reflectedLight.directSpecular = vec3(dot(reflectedLight.directSpecular, vec3(0.34))) * vec3(0.95, 0.76, 0.55);\n#include <aomap_fragment>');
  if (lab && PS && rim) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float hb = smoothstep(0.955, 0.975, dot(normalize(vNormal), normalize(vec3(-0.35, 0.75, 0.55)))); totalEmissiveRadiance += vec3(0.42, 0.26, 0.17) * hb * 0.35 * (0.5 + 0.5 * (1.0 - gRough)); }');   // (ps1: the wet highlight painted, a soft band fixed to the lens side, warm)
  if (lab) sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = spwLabOut(gl_FragColor.rgb);\n#include <tonemapping_fragment>')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = gRough;')
    .replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularShininess = 14.0; material.specularColor = vec3(0.16, 0.12, 0.1);')   // (ps1: the lab's broad sheen, whatever 16a/16b set)
    .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef CLEARCOAT\nclearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.85));\n#endif');
}
const phong = (o) => new THREE.MeshPhongMaterial(Object.assign({ color: 0xffffff, specular: 0x8c6e6e, shininess: PS ? 10 : 60, side: THREE.DoubleSide }, o));
function fleshMat(fill) {
  const m = SPW_LAB && !PS ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.22, side: THREE.DoubleSide })
    : phong({}); m.extensions = { derivatives: true };
  chainShader(m, SPW_LAB ? 'sphfleshL' : 'sphflesh', (sh) => { sh.uniforms.uFill = fill; patchCommon(sh, 'uniform float uFill; float gH, gRough, gBump; vec3 gSSS;\n', SPW_LAB && PS ? FLESH_P1 : FLESH_COLOR, false, true, SPW_LAB); });
  return m;
}
const acidMk = (tube, film) => { const m = phong({ specular: 0xb09070, shininess: PS ? 10 : 90, transparent: true, side: THREE.FrontSide }); m.extensions = { derivatives: true }; m.depthWrite = !film;
  chainShader(m, film ? 'sphacidf' : tube ? 'sphacidt' : 'sphacid', (sh) => patchCommon(sh, 'float gH, gRough, gBump; vec3 gSSS;\n', ACID_COLOR + (film ? ACID_FILM : ''), tube, false)); return m; };
/* (r18d batch 6) the film on her: the runs as a liquid sheet, not straps: see-through where it faces the lens, fading out to soft edges, still glossy */
const ACID_FILM = `\n{ float fcF = abs(dot(normalize(vNormal), normalize(vViewPosition)));
  diffuseColor.a = 0.62 * smoothstep(0.08, 0.6, fcF); gSSS *= 0.5; diffuseColor.rgb = mix(diffuseColor.rgb, s2l(vec3(0.42, 0.27, 0.07)), 0.35); }`;
const acidMat = acidMk(false), acidTube = acidMk(true), acidFilm = acidMk(true, true);
/* mucus: ochre-grey slime, glossy and a little see-through */
const mucusMat = phong({ color: 0x4e4636, specular: 0x907860, shininess: PS ? 10 : 90, transparent: true, opacity: 0.62, depthWrite: false });
const MATS = [acidMat, acidTube, acidFilm, mucusMat];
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
    const i0 = Math.min(m - 1, Math.max(0, Math.floor(ci) || 0)), i1 = Math.min(m - 1, i0 + 1), g = ci - i0;   // (round 19: never an index off the table, even if a NaN creeps in: sto19 saw a throw here under a free camera)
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


const _yA = new V3(0, 1, 0);
const cq = (sp, n) => Math.max(6, Math.round(n * sp.q));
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
  const base = new Surf(8, cq(sp, 36), sp.mat, sp.g), throat = new Surf(8, cq(sp, 30), sp.mat, sp.g), pet = Array.from({ length: NP }, () => new Surf(18, cq(sp, 22), sp.mat, sp.g));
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
  const NR = 46, disc = new Surf(NR, cq(sp, 48), sp.mat, sp.g), RINGS = [[0.1, 8], [0.28, 11], [0.47, 14], [0.66, 17], [0.85, 20]], NT = RINGS.reduce((s, r) => s + r[1], 0) + 9;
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
  const NR = 50, hood = new Surf(NR, cq(sp, 52), sp.mat, sp.g), prof = new Array(NR), CL = [[2.25, 0.45], [2.7, 0.7], [3.12, 1.0]];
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
const _hkX = new V3(), _hkY = new V3(), _hkZ = new V3(), _hkP = new V3(), _hkS = new V3(), _hkQ = new THREE.Quaternion(), _hkR = new THREE.Matrix4(), _hkM = new THREE.Matrix4();
HEADS.everter = (sp) => {
  const X = sp.evx, XL = X ? 0.42 : 0.22, NS = 34, sheath = new Surf(NS, cq(sp, 44), sp.mat, sp.g), NB = X ? 74 : 40, prob = new Surf(NB, cq(sp, 30), sp.mat, sp.g), prS = new Array(NS);   // (round 19 evx: XL its full length; 64 rings, so its ribs never alias)
  const C = vArr(NB), T = vArr(NB), N = vArr(NB), Bv = vArr(NB), R = new Float32Array(NB), A = new Float32Array(NB), RG = new Int8Array(NB), D2 = new Float32Array(NB);
  const JK = sp.jerks, ext = fnId((c) => { let e = 0.015 * gauss(c - 3.76, 0.08); for (const [c0, d, a] of JK) e += a * sm(c0, c0 + d, c); return e * (X ? 1 - sm(5.15, 5.95, c) : 1 - sm(5.25, 5.75, c)); });   // (evx: sucked back in a little slower: it is longer)   // (its own lurches: sp.jerks)
  const frill = (c) => sm(3.6, 3.9, c) * (1 - sm(5.2, 5.5, c));
  // (evx) its weight: after each lurch the hanging length dips and settles (a damped sway, pure in c)
  const HK = X && EVS_ON ? new THREE.InstancedMesh(toothGeo, sp.mat, 40) : null; if (HK) { HK.frustumCulled = false; HK.instanceMatrix.setUsage(THREE.DynamicDrawUsage); HK.count = 0; sp.g.add(HK); }
  const settle = (c) => { let s = 0; for (const [c0, d, a] of JK) { const x = c - (c0 + d); if (x > 0 && x < 1.2) s += (a / XL) * Math.exp(-x / 0.22) * Math.sin(x * 15); } return s; };
  return {
    streamR: 0.022, spurts: [[S0 - 0.3, 0.35], [S0 - 0.16, 0.5]],
    bulges: (c) => [[sm(2.15, 3.4, c) * 1.05 - 0.02, c > 2.15 && c < 3.5 ? 0.8 : 0]],
    fill: (c) => 0.25 + 0.75 * sm(2.2, 3.5, c) * (1 - sm(5.0, 5.7, c)),
    roll: (c) => 0,
    update(c, t, F, r0, L) {
      const idle = 1 - sm(1.7, 2.2, c) + sm(5.5, 6.0, c), E = sp.evF >= 0 ? Math.min(sp.maxExt, sp.evF) : Math.min(sp.maxExt, Math.max(ext(c), (X ? XL * (0.3 + 0.15 * Math.sin(t * 0.55 + sp.seed) + 0.06 * Math.sin(t * 1.3 + 2 * sp.seed)) : 0.012 * Math.pow(Math.max(0, Math.sin(t * 0.9 + sp.seed)), 4)) * idle)), ev = clamp(E / XL, 0, 1);   // (evx: between its gushes it hangs a third out, slowly breathing in and out (qa19 #2: they were hardly ever out))
      const h = 1 + 0.18 * sm(2.0, 3.4, c) * (1 - sm(3.8, 4.5, c)), rs = 0.012 + 0.016 * sm(0, 0.3, ev) + 0.004 * gauss(c - 2.35, 0.12);
      const ctrl = [[0, r0, 0, 0, 0], [0.05, r0 * 1.2 * h, 0, 0.05, 0], [0.1, 0.066 * h, 1, 0.35, 0], [0.14, 0.062 * h, 1, 0.65, 0], [0.165, 0.046 * h, 1, 0.85, 0],
        [0.176, rs * 1.4, 1, 0.9, 0], [0.179, rs, 2, 0.4, 0.1], [0.17, rs * 0.9, 2, 0, 0.45], [0.13, rs * 0.7, 2, 0, 0.85], [0.09, 0, 2, 0, 1]];
      profile(ctrl, NS, prS);
      const sd = sp.seed;
      revolve(sheath, F, prS, NS, (j, th, pr) => { const ci = pr[6], tip = sm(4.5, 5.5, ci) * (1 - sm(7, 8, ci));
        return [1 + 0.16 * (1 - ev) * Math.cos(6 * th + 0.5) * tip + 0.03 * Math.sin(2 * th + sd) * sm(1, 3, ci) * (1 - sm(4, 5, ci)), 0]; }, L);
      // the proboscis: rolls out of the tip; its ribs and texture are fixed to its tip (so they flow out as it everts)
      if (E < 0.004) { prob.hide(true); sp.PNB = 0; if (HK) HK.count = 0; } else {
        prob.hide(false);
        const fl = Math.max(frill(c), sp.evL), writhe = 1 - 0.6 * sm(3.9, 4.1, c) * (1 - sm(5.0, 5.3, c)), nb = X ? 64 : 30, nf = NB - nb, sw = X ? 1 + 0.35 * settle(c) : 1;
        let BN = F.N, BB = F.B;   // (round 21, qa19 update 18: under evx it bends in a frame steady in the world (level and sideways, square to its axis), not the stalk's transported normal: that turned with every change of the stalk's path, and a full-length proboscis whipped its mouth 15-30 cm in a frame)
        if (X) { _pbN.set(0, 1, 0).cross(F.T); if (_pbN.lengthSq() < 1e-4) _pbN.copy(F.N); _pbN.normalize(); _pbB.crossVectors(F.T, _pbN).normalize(); BN = _pbN; BB = _pbB; }   // (sideways, level; and up/down square to it)
        for (let j = 0; j < nb; j++) { const v = E * j / (nb - 1), w = v / Math.max(E, 1e-4), bend = X ? 0.5 * XL * Math.pow(v / XL, 1.5) : Math.pow(v / 0.22, 1.5) * 0.22;
          // a wave of bending runs out along it (the tip lags the root) and it sags under its own weight
          C[j].copy(F.H).addScaledVector(F.T, 0.176 + v)
            .addScaledVector(BN, (0.45 * Math.sin(t * 2.0 - (X ? v - E : v) * 22 + sd) * writhe + 0.15) * bend)   // (round 21, qa19 #66: under evx the writhing wave's phase is held at its tip: as its length changed the whole wave slid along it and its mouth whipped 22 cm in a frame)
            .addScaledVector(BB, 0.38 * Math.cos(t * 1.55 - (X ? v - E : v) * 17 + 2 * sd) * writhe * bend);
          if (X) C[j].y -= 0.45 * v * v * sw; else C[j].y -= 0.5 * bend * bend / 0.22;   // (evx: it hangs with its weight: 8 cm down at full length, dipping after each lurch)
          const a = X ? v : E - v, rib = Math.pow(Math.max(0, Math.sin(a * TAU / 0.017 + 1.8 * Math.sin(a * 70 + sd))), 1.5) * (0.5 + 0.5 * Math.sin(a * 31 + 2 * sd));   // (evx: a, its rings, fixed to the root: the tip is seen to roll out)
          const tap = (X ? lerp(0.03, 0.019, sm(0.05, 1, w)) * (1 + 0.16 * gauss(E - v, 0.018) * sm(0.02, 0.06, E)) : lerp(0.027, 0.016, sm(0.1, 1, w))) * (1 + 0.1 * Math.sin(a * 45 + sd)) * (1 + 0.2 * gauss(w - 0.9, 0.08) * fl);   // (evx: thicker for its length; the rolling fold at the tip a collar)
          R[j] = lerp(rs * 0.95, tap * (1 + 0.45 * rib), sm(0, X ? 0.06 : 0.12, w)) * (1 + 0.1 * sp.evP * sm(0.5, 1, w)); A[j] = a; RG[j] = X ? 5 : 4; D2[j] = 0; }
        // the frill: flares out to a ragged rim, then folds back into the bore
        const tipT = _pa.copy(C[nb - 1]).sub(C[nb - 2]).normalize(), FR = [[0.006, 1.25, 4, 0], [0.012, 0.042 / 0.021 * lerp(0.6, 1, fl), 2, 0], [0.01, 0.047 / 0.021 * lerp(0.6, 1, fl), 2, 0.05], [0.004, 0.032 / 0.021 * lerp(0.7, 1, fl), 2, 0.25],
          [0.002, 0.016 / 0.021, 2, 0.5], [-0.02, 0.012 / 0.021, 2, 0.8], [-0.05, 0.006 / 0.021, 2, 0.95], [-0.07, 0.001, 2, 1], [-0.075, 0.0002, 2, 1], [-0.078, 0, 2, 1]];
        for (let q = 0; q < nf; q++) { const [da, rsc, rg, dk] = FR[q], pl = q >= 1 && q <= 3 ? sp.evL : 0; C[nb + q].copy(C[nb - 1]).addScaledVector(tipT, da - 0.012 * pl * q); R[nb + q] = 0.021 * rsc * (1 + 0.65 * pl); A[nb + q] = X ? E + da : -da; RG[nb + q] = X && rg === 4 ? 5 : rg; D2[nb + q] = dk; }   // (round 19, the everter sequence: pl, its lips peel back off the hooks)
        frames(C, NB, T, N, Bv, F.N);
        for (let j = 0; j < NB; j++) { const rim = j >= nb + 1 && j <= nb + 3 ? (j === nb + 2 ? 1 : 0.6) : 0, thin = j < nb ? 0.35 * sm(0, 0.15, j / nb) : rim * 0.7;
          for (let k = 0; k < prob.nc; k++) { const th = k / prob.nc * TAU;
            const lobe = 0.5 * Math.sin(5 * th + 1.5 * Math.sin(2 * th + sd)) + 0.3 * Math.sin(9 * th + 3 * sd) + 0.2 * Math.sin(3 * th - t * 2 + sd);
            const rag = rim ? 1 + (0.32 * lobe + 0.1 * Math.sin(17 * th + sd) + 0.28 * Math.pow(Math.max(0, Math.sin(23 * th + 2 * sd)), 8)) * fl * rim :   // (+ batch 6: a ring of papillae, small points round the lip)
              1 + 0.05 * Math.sin(2 * th + A[j] * 40) + 0.03 * Math.sin(3 * th - A[j] * 25);
            const ruf = rim ? 0.012 * lobe * fl * rim + 0.004 * Math.sin(11 * th + t * 3) * fl * rim : 0;           // the ruffle: the rim waves up and down
            const rr = R[j] * rag, cx = Math.cos(th) * rr, cy = Math.sin(th) * rr, p = C[j], Tj = T[j];
            prob.set(j, k, p.x + N[j].x * cx + Bv[j].x * cy + Tj.x * ruf, p.y + N[j].y * cx + Bv[j].y * cy + Tj.y * ruf, p.z + N[j].z * cx + Bv[j].z * cy + Tj.z * ruf, L + 0.3 + A[j], th, RG[j], thin, D2[j], Math.max(R[j], 0.006)); } }
        prob.finish(NB); if (X) { sp.PC = C; sp.PNB = nb; } sp.E = E;
        if (HK) { const L_ = sp.evL; let n = 0;   // (round 19, EVS_ON: its mouthparts: a ring of hooks the lips peel back off, standing up and splaying out, and rows of smaller ones raked back along its last segments)
          if (L_ > 0.01) { const pu = 1 + 0.18 * sp.evP;
            const put = (j, th, rr, fwd, h) => { _hkX.copy(N[j]).multiplyScalar(Math.cos(th)).addScaledVector(Bv[j], Math.sin(th)); _hkP.copy(C[j]).addScaledVector(_hkX, rr);
              _hkY.copy(T[j]).multiplyScalar(fwd).addScaledVector(_hkX, Math.sqrt(Math.max(0, 1 - fwd * fwd))).normalize(); _hkZ.crossVectors(_hkX, _hkY).normalize(); _hkX.crossVectors(_hkY, _hkZ).normalize();   // (-x: the hook curls in)
              _hkR.makeBasis(_hkX, _hkY, _hkZ); _hkQ.setFromRotationMatrix(_hkR); _hkM.compose(_hkP, _hkQ, _hkS.set(h, h, h)); HK.setMatrixAt(n++, _hkM); };
            for (let q = 0; q < 12; q++) put(nb + 1, q / 12 * TAU + 0.3 * Math.sin(q * 2.1 + sd), R[nb + 1] * lerp(0.85, 1.15, L_), lerp(0.95, 0.2, L_), (0.013 + 0.005 * hash(q, 131)) * L_ * pu * 1.35);
            for (const [dj, cnt, s] of [[3, 9, 0.01], [8, 8, 0.0085], [14, 7, 0.007]]) { const j = nb - 1 - dj; if (j < 2) continue;
              for (let q = 0; q < cnt; q++) put(j, (q + 0.5 * (dj & 1)) / cnt * TAU + sd, R[j] * 0.85, -0.45, s * L_ * pu * (0.8 + 0.4 * hash(q + dj, 133))); } }
          HK.count = n; HK.instanceMatrix.needsUpdate = true; }   // (round 19: its centreline, for 12dz's clearance between the heads)
        sp.M.copy(C[nb - 1]).addScaledVector(tipT, 0.004); sp.MD.copy(tipT); sp.ra = 0.016;
      }
      if (E < 0.004) { sp.M.copy(F.H).addScaledVector(F.T, 0.18); sp.MD.copy(F.T); }
      // strings from the frill's rim back to the sheath's lip as it rolls out
      let ri = 0;
      for (let q = 0; q < 3; q++) { const th = q * 2.2 + hash(q, 101);
        headPt(F, 0.177, rs * 1.2, th, _pb);
        if (E < 0.01) { sp.ropes[ri].off(); sp.ropes[ri + 1].off(); ri += 2; continue; }
        const nb1 = (X ? 64 : 30) - 1, j = Math.min(nb1, Math.floor(nb1 * (0.25 + 0.2 * q))); _pc.copy(C[j]).addScaledVector(N[j], Math.cos(th) * R[j]).addScaledVector(Bv[j], Math.sin(th) * R[j]);
        stringRope(sp.ropes[ri], sp.ropes[ri + 1], _pb, _pc, c, t, 0.06 + 0.07 * hash(q, 102), ext, 0.0024, q * 23 + 9); ri += 2; }
      for (; ri < sp.ropes.length; ri++) sp.ropes[ri].off();
      sp.droolFrom(E > 0.02 ? _pa.copy(sp.M).addScaledVector(F.T, -0.004) : headPt(F, 0.172, rs * 1.3, -Math.PI / 2 - F.roll, _pa), c, t);
    },
  };
};


/* ---- one spewer's head, stalk surface, ropes and stream. q: resolution (1 the concept's; less for the far ones and ps1) ---- */
function mk(design, seed, q, nStalk) {
  const sp = { design, seed, q, g: new THREE.Group(), w: new THREE.Group(), fill: { value: 0 }, M: new V3(), MD: new V3(), ra: 0.02, maxExt: 9, droolDrop: null, Mw: new V3(), k: 1, evF: -1, evL: 0, evP: 0 };
  sp.mat = fleshMat(sp.fill); MATS.push(sp.mat);
  sp.ropes = Array.from({ length: 14 }, () => new Rope(sp.g)); sp.drool = new Rope(sp.g);
  // its own lurches out (everter): 2-4, their spacing and size its own
  sp.evx = SPW_EVX && design === "everter";   // (round 19: rolls out to 0.42 (0.22): the same lurches, each one longer)
  const h = (k) => hash(seed * 31 + k, 515), nj = 2 + Math.floor(3 * h(0)); let cs = 2.25 + 0.2 * h(1), rest = sp.evx ? 0.42 : 0.22; sp.jerks = [];
  for (let k = 0; k < nj; k++) { const a = k === nj - 1 ? rest : rest * (0.2 + 0.35 * h(10 + k)); rest -= a; sp.jerks.push([cs, 0.1 + 0.16 * h(20 + k), a]); cs += (3.55 - cs) / (nj - k) * (0.7 + 0.6 * h(30 + k)); }
  sp.droolFrom = (p, c, t) => {
    const per = 2.4, ph = ((t + sp.seed * 0.37) % per) / per, quiet = (1 - sm(3.6, 3.85, c)) + sm(5.4, 5.8, c);
    sp.droolDrop = null;
    if (quiet < 0.5) { sp.drool.off(); return; }
    if (ph < 0.82) { sp.drool.hang(p, 0.015 + 0.15 * sst(ph / 0.82), 0.0032, t, sp.seed); return; }
    const age = (ph - 0.82) * per, len = 0.05 * (1 - sm(0, 0.35, age)) + 0.012;
    sp.drool.hang(p, len, 0.0028, t, sp.seed);
    sp.droolDrop = [p.x, p.y - 0.165, p.z, age, 0.006];
  };
  sp.head = HEADS[design](sp);
  sp.nS = nStalk; sp.stalk = new Surf(nStalk, cq(sp, 30), sp.mat, sp.w);
  sp.stream = new Surf(q > 0.7 ? 64 : 40, PS ? 7 : q > 0.7 ? 16 : 11, acidMat, sp.w);
  sp.C = vArr(nStalk); sp.T = vArr(nStalk); sp.N = vArr(nStalk); sp.B = vArr(nStalk);
  sp.F = { H: new V3(), T: new V3(), N: new V3(), B: new V3(), roll: 0 };
  return sp;
}
/* draw it at cycle time c: the stalk through PC (n points, xyz) with radii PR and swallow-bulge BG (0..1 per ring), its head at the tip
   scaled k (the concept's head is built round a 0.043 m neck); sets sp.Mw / sp.MD (the mouth, world) */
const _sa = new V3();
const _pbN = new V3(), _pbB = new V3();
function frame(sp, c, t, PC, PR, n, BG, k) {
  const C = sp.C, T = sp.T, N = sp.N, B = sp.B, st = sp.stalk, nc = st.nc, sd = sp.seed;
  for (let j = 0; j < n; j++) C[j].set(PC[j * 3], PC[j * 3 + 1], PC[j * 3 + 2]);
  frames(C, n, T, N, B, _sa.set(0, 1, 0));
  let u = 0;
  for (let j = 0; j < n; j++) { const s = j / (n - 1), Cj = C[j]; if (j) u += Cj.distanceTo(C[j - 1]);
    const fade = 1 - sm(0.88, 1, s);
    for (let q = 0; q < nc; q++) { const th = q / nc * TAU, lump = 1 + (0.06 * Math.sin(3 * th + s * 9 + sd) * Math.sin(s * 13 + sd) + 0.035 * Math.sin(5 * th - s * 7 + 2 * sd)) * fade, rr = PR[j] * lump;
      const cx = Math.cos(th) * rr, cy = Math.sin(th) * rr;
      st.set(j, q, Cj.x + N[j].x * cx + B[j].x * cy, Cj.y + N[j].y * cx + B[j].y * cy, Cj.z + N[j].z * cx + B[j].z * cy, u, th, 0, 0.75 * BG[j], 0, rr); } }
  st.finish(n); st.hide(false);
  const hd = sp.head, idle = 1 - sm(1.7, 2.2, c) + sm(5.5, 6.0, c), rear = sm(2.0, 3.5, c) * (1 - sm(3.62, 3.98, c)), lunge = sm(3.74, 4.08, c) * (1 - sm(4.9, 5.7, c));
  const F = sp.F; F.H.set(0, 0, 0); F.T.copy(T[n - 1]); F.N.copy(N[n - 1]); F.B.copy(B[n - 1]);
  F.roll = 0.55 * Math.sin(t * 0.8 + sd) * (0.4 + 0.6 * idle) + 1.1 * rear - 0.9 * lunge + hd.roll(c);
  sp.k = k; sp.g.position.copy(C[n - 1]); sp.g.scale.setScalar(k); sp.g.visible = sp.w.visible = true;
  sp.fill.value = hd.fill(c);
  hd.update(c, t, F, 0.043, u / k);
  sp.Mw.copy(sp.M).multiplyScalar(k).add(sp.g.position);
}
function hide(sp) { sp.g.visible = sp.w.visible = false; }
return { mk, frame, hide, U, MATS, LAB: SPW_LAB, acidMat, acidTube, acidFilm, mucusMat, Surf, hash, n1, S0, S1 };
})();
