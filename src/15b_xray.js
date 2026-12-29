/* ---------- X-ray views (round 9, session "story9"): the camera ignores some walls and not others ----------
   Used by a few storyboard shots (14_camera.js: a shot's 5th field is its X-ray spec, a function of scene time). Two kinds:
     cutaway   (mode 1) a soft cone from the lens to a point on her: wall fragments inside it are not drawn (a dithered rim, so the edge is
               soft), walls beyond her and round her stay solid. A lens out in the earth beside the tube sees her wrapped in it.
     section   (mode 2) a clip plane through the tube / the chamber (bounded: a slab along the tube or a sphere round the chamber): what is on
               the lens's side of it inside the bound is not drawn, so the wall's cut edge and its thickness pressed round her show.
   The cut edges read as tissue, not holes: a "cap" shell (the gullet's and the stomach's own geometry, drawn a few cm out along the normals
   by a vertex shader, no CPU cost) is drawn only round the cut: in a section its inside (the flesh between the lining and the outer skin) where
   the plane opens it, in a cutaway an annulus of raw cut flesh round the window; and the lining darkens toward the cut.
   Nothing here moves a wall or her: the walls' physics, her collision and the lens's clearance are untouched (a lens outside the gut sits
   > 0.9 m from the tube's axis and outside the chamber, where 12a's lens terms are zero). Pure in scene time: xrayFrame(t) sets uniforms.
   Toggle: the page's "X-ray" button (localStorage snaptrap-xray = "off", then a reload; on by default). */
const XRAY_ON = (() => { try { return localStorage.getItem("snaptrap-xray") !== "off"; } catch (e) { return true; } })();
const SEC_FILL = (() => { try { return localStorage.getItem("snaptrap-sec-fill") !== "off"; } catch (e) { return true; } })() && XRAY_ON;   // (r20 sto19: the section's cut face filled, see XR_SECFILL_FRAG)
const XRU = { uXMode: { value: 0 }, uXA: { value: new V() }, uXB: { value: new V() }, uXR: { value: new THREE.Vector3(0.1, 0.45, 1) },   // cone: lens, target, (r at lens, r at target, open 0..1)
  uXP: { value: new V() }, uXN: { value: new V(1, 0, 0) }, uXT: { value: new V(0, 1, 0) }, uXL: { value: new THREE.Vector3(1, 1, 0.8) },   // section: point, normal (to the lens), axis, (half-length along it, radius off it, open 0..1)
  uXW: { value: 0.05 }, uXCap: { value: new THREE.Color(0x6e1818) } };
const XRU_CL = { uXCl: { value: (() => { const C = gullet.userData.centers, a = []; for (let i = 0; i < 46; i++) a.push(C[Math.round(i * (C.length - 1) / 45)].clone()); return a; })() }, uXSo: { value: STO.clone() } };   // (r20 sto19, snaptrap-sec-fill: the gullet's centre line (fixed: 07a) and the chamber's centre, for 'is this point in the wall')
/* signed "inside the cut" (m): > 0 cut away, < 0 kept; xu is the cone's parameter along lens -> target (the shell keeps the near side only) */
const XRAY_GLSL = `
uniform float uXMode; uniform vec3 uXA; uniform vec3 uXB; uniform vec3 uXR; uniform vec3 uXP; uniform vec3 uXN; uniform vec3 uXT; uniform vec3 uXL; uniform float uXW; uniform vec3 uXCap;
${SEC_FILL ? `float xrTaperT() { return min(0.5, 0.5 * uXL.x); }
float xrTaperF(float a) { return smoothstep(uXL.x, uXL.x + xrTaperT(), abs(a)); }   // (past the section's own end, so the shot keeps all of its cut)
float xrTaper(float a) { return xrTaperF(a) * (uXL.y + 0.5 * (1.0 - uXL.z) + 0.02); }   // (r20 sto19, snaptrap-sec-fill: toward the section's ends the cut's plane slides out to the lens until it misses the tube: the cut closes smoothly into the uncut gullet, its own veined skin, the same width: no cut ring, no hole, no step where the section ends)
` : ""}float xrCut(vec3 p, out float xu) {
  xu = 0.0;
  if (uXMode < 0.5) return -1.0;
  if (uXMode < 1.5) { vec3 v = uXB - uXA; float l2 = max(dot(v, v), 1e-6); xu = dot(p - uXA, v) / l2;
    float r = mix(uXR.x, uXR.y, clamp(xu, 0.0, 1.0)) * uXR.z, d = length(p - uXA - v * clamp(xu, 0.0, 1.0));
    return min(min(r - d, xu * 4.0), (1.0 - xu) * 0.6); }
  vec3 q = p - uXP; float a = dot(q, uXT), off = length(q - uXT * a);
  return min(min(dot(q, uXN) + 0.5 * (1.0 - uXL.z)${SEC_FILL ? " - xrTaper(a), uXL.x + xrTaperT() - abs(a)" : ", uXL.x - abs(a)"}), uXL.y - off);
}
float xrBayer(vec2 f) { vec2 q = mod(floor(f), 4.0); float i = q.x + q.y * 4.0;
  return (i < 0.5 ? 0.0 : i < 1.5 ? 8.0 : i < 2.5 ? 2.0 : i < 3.5 ? 10.0 : i < 4.5 ? 12.0 : i < 5.5 ? 4.0 : i < 6.5 ? 14.0 : i < 7.5 ? 6.0 : i < 8.5 ? 3.0 : i < 9.5 ? 11.0 : i < 10.5 ? 1.0 : i < 11.5 ? 9.0 : i < 12.5 ? 15.0 : i < 13.5 ? 7.0 : i < 14.5 ? 13.0 : 5.0) / 16.0 + 1.0 / 32.0; }
`;
/* (r20 sto19, snaptrap-sec-fill) the section's plane where it cuts inside its bound (else -1e3), and the cut face's flesh at the point the view
   ray from the lens crosses it, by how far behind the face the ray meets the surface p: from the outer skin (lining = false) a pale outer coat
   deepening into a dark core; from the lining (true) a pale wet lining edge deepening the same way. Circular muscle in fine rings round the tube */
const XR_SECPL = `uniform vec3 uXCl[46]; uniform vec3 uXSo;
    vec3 xrAxPt(vec3 p) { vec3 b = uXCl[0]; float bd = 1e9; for (int i = 0; i < 45; i++) { vec3 a0 = uXCl[i], ab = uXCl[i + 1] - a0; float h = clamp(dot(p - a0, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0); vec3 q = a0 + ab * h; float d = dot(p - q, p - q); if (d < bd) { bd = d; b = q; } } return b; }
    float xrBendF(vec3 p) { vec3 bt = vec3(0.0, 1.0, 0.0); float bd = 1e9; for (int i = 0; i < 45; i++) { vec3 a0 = uXCl[i], ab = uXCl[i + 1] - a0; float h = clamp(dot(p - a0, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0); vec3 q = a0 + ab * h; float d = dot(p - q, p - q); if (d < bd) { bd = d; bt = ab; } }
      return smoothstep(0.72, 0.92, abs(dot(normalize(bt), uXN))); }
    float xrBend(vec3 p) { return xrBendF(p) * (uXL.y + 0.5 * (1.0 - uXL.z) + 0.02); }
    float xrOpenA(vec3 p) { vec3 q = p - uXP; return xrTaperF(dot(q, uXT)); }   // (how far the cut has closed here: 0 open .. 1 shut; the cut-face shading only where it is open)   // (the gullet only: where its axis turns toward the lens the plane would slice across it (a ring with a hole, 39.5): there the cut closes and the tube runs on whole)
    vec3 xrPlX(vec3 p) { vec3 dir = normalize(p - cameraPosition); float dn = dot(dir, uXN), c0 = -0.5 * (1.0 - uXL.z); float tt = abs(dn) > 1e-4 ? (c0 - dot(cameraPosition - uXP, uXN)) / dn : 0.0; return cameraPosition + dir * max(tt, 0.0); }
    float xrSecPl(vec3 p) { vec3 q = p - uXP; float a = dot(q, uXT), off = length(q - uXT * a);
      if (uXL.x + xrTaperT() - abs(a) < 0.0 || uXL.y - off < 0.0) return -1e3; return dot(q, uXN) + 0.5 * (1.0 - uXL.z) - xrTaper(a); }
    vec3 xrSlab(vec3 p, bool lining) { vec3 dir = normalize(p - cameraPosition); float dn = dot(dir, uXN), c0 = -0.5 * (1.0 - uXL.z);
      float tt = abs(dn) > 1e-4 ? (c0 - dot(cameraPosition - uXP, uXN)) / dn : 0.0; vec3 X = cameraPosition + dir * max(tt, 0.0); float dd = length(p - X);
      vec3 q = X - uXP; float a = dot(q, uXT), off = length(q - uXT * a), core = smoothstep(0.015, 0.11, dd);
      vec3 edge = lining ? vec3(1.0, 0.86, 0.86) : vec3(0.9, 0.74, 0.76);   // (a lighter lining edge, a darker outer coat, a dark muscle core: layered, not flat pale pink)
      float ph = off * 160.0, fr = 1.0 - smoothstep(0.5, 1.5, fwidth(ph));   // (circular muscle: rings 4 cm apart round the tube, faded where they would alias)
      float vn = 0.5 + 0.5 * sin(a * 23.0 + 1.7 * sin(off * 37.0)) * sin(a * 9.0 - off * 19.0);   // (a slow mottle along the tube, so the face is not one flat colour)
      return uXCap * mix(edge, vec3(0.5, 0.27, 0.3), core) * (0.86 + 0.14 * sin(ph) * fr) * (0.88 + 0.12 * vn); }
`;
/* the wall materials: discard inside the cut (a dithered band uXW wide on its edge in a cutaway, so the window is soft), darken toward it */
function xrPatch(sh, hard, mat) {
  if (!sh.fragmentShader.includes("void main() {")) return;
  Object.assign(sh.uniforms, XRU); sh.uniforms.uXOff = (mat && mat.userData.xrOff) || XR_OFF0;   // (r18 round 7b: a material a shot draws whole through its cut, xrayFrame x.whole)
  sh.vertexShader = "varying vec3 vXrW;\n" + sh.vertexShader.replace(/}\s*$/, FIX18 ? "#ifdef USE_INSTANCING\n  vXrW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\n  vXrW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif\n}"
    : "  vXrW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n}");   // (fix18: an instanced mesh's own instance's place: without it every bead / drip was cut as if it stood at the mesh's origin)
  sh.fragmentShader = "varying vec3 vXrW;\nuniform float uXOff;\n" + XRAY_GLSL + sh.fragmentShader
    .replace("void main() {", hard ? "void main() {\n  float xrU, xrS = xrCut(vXrW, xrU);\n  if (uXMode > 0.5 && uXOff < 0.5 && xrS > -(uXMode < 1.5 ? 0.5 * uXW : 0.0)) discard;"   // (gul18 r2: the wrack gullet's window: a clean edge, no Bayer comb)
      : "void main() {\n  float xrU, xrS = xrCut(vXrW, xrU);\n  if (uXMode > 0.5 && uXOff < 0.5 && xrS > -(uXMode < 1.5 ? uXW : 0.0) * xrBayer(gl_FragCoord.xy)) discard;")
    .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  if (uXMode > 0.5 && uXOff < 0.5) { float xrE = 1.0 - smoothstep(0.0, 2.5 * uXW + 0.02, -xrS); gl_FragColor.rgb = uXMode < 1.5 ? mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.45 + uXCap * 0.12, 0.7 * xrE) : mix(gl_FragColor.rgb, uXCap * 0.8, 0.95 * xrE); }");
  if (mat && mat.userData.xrFill && SEC_FILL) {   // (r20 sto19, snaptrap-sec-fill: the lining's outside by the section's cut is cut flesh too, see XR_SECFILL_FRAG)
    sh.vertexShader = sh.vertexShader.replace("varying vec3 vXrW;", "varying vec3 vXrW; varying vec3 vXrN;").replace(/}\s*$/, "  vXrN = normalize(mat3(modelMatrix) * objectNormal);\n}");
    sh.fragmentShader = sh.fragmentShader.replace("varying vec3 vXrW;", "varying vec3 vXrW; varying vec3 vXrN;").replace("void main() {", XR_SECPL + "\nvoid main() {")
      .replace("float xrU, xrS = xrCut(vXrW, xrU);", mat.userData.xrFill === "gul" ? "float xrU, xrS = xrCut(vXrW, xrU); if (uXMode > 1.5) xrS -= xrBend(vXrW);" : "float xrU, xrS = xrCut(vXrW, xrU);")
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  if (uXMode > 1.5 && uXOff < 0.5) { float xsp = xrSecPl(vXrW)" + (mat.userData.xrFill === "gul" ? " - xrBend(vXrW)" : "") + "; if (xsp <= 0.0 && dot(vXrN, cameraPosition - vXrW) > 0.0) { vec3 xX = xrPlX(vXrW);"
        + (mat.userData.xrFill === "sto" ? " float xrp = length(vXrW - uXSo), xrx = length(xX - uXSo);" : " float xrp = length(vXrW - xrAxPt(vXrW)), xrx = length(xX - xrAxPt(xX));")
        + " if (xrx > xrp - 0.015 && xrx < xrp + " + XRAY_THS.toFixed(3) + " + 0.01 && max(xrOpenA(vXrW), " + (mat.userData.xrFill === "gul" ? "xrBendF(vXrW)" : "0.0") + ") < 0.2) gl_FragColor.rgb = xrSlab(vXrW, true); } }");   // (the lining's outside, seen through the cut face: where the ray crosses the plane inside the wall (between the lining and the outer skin, by its distance off the tube's axis / the chamber's centre))
    Object.assign(sh.uniforms, XRU_CL); }
}
const XR_OFF0 = { value: 0 };
function xrHook(mat, hard) {
  if (!mat || mat.userData.xr) return; mat.userData.xr = true; const P = (sh) => xrPatch(sh, !!hard, mat), key = (hard ? "|xrw" : "|xr") + (mat.userData.xrFill && SEC_FILL ? "f" : "");
  const d = Object.getOwnPropertyDescriptor(mat, "onBeforeCompile"), k = Object.getOwnPropertyDescriptor(mat, "customProgramCacheKey");
  if (d && d.get && k && k.get) {                                       // a chainShader material (07 fleshify): wrap its composed hook, keep its setter (ps1, 15_post)
    Object.defineProperty(mat, "onBeforeCompile", { configurable: true, get: () => { const f = d.get(); return (sh, r) => { f(sh, r); P(sh); }; }, set: d.set });
    Object.defineProperty(mat, "customProgramCacheKey", { configurable: true, get: () => { const f = k.get(); return () => f() + key; }, set: k.set });
  } else chainShader(mat, (hard ? "xrw" : "xr") + (mat.userData.xrFill && SEC_FILL ? "f" : ""), P);
  mat.needsUpdate = true;
}
bulbMat.userData.xrOff = { value: 0 };
gutMat.userData.xrFill = "gul"; stomachMat.userData.xrFill = "sto";   // (r20 sto19: snaptrap-sec-fill, xrPatch)
xrHook(gutMat, GUL_WRACK);   // (gul18 r2: under wrack the gullet's cutaway window gets a clean edge; see xrCapMatW)
[stomachMat, collarMat, bulbMat, tentMat, pool.material, M.ground, M.inner, lipMat, gumMat, petalMat, petalInMat, cystMat].forEach((m) => xrHook(m));   // (always hooked since round 10: the viewer's live X-ray flashlight; uXMode 0 = a uniform branch, no cost to speak of)
if (GPW.mat) xrHook(GPW.mat, GUL_WRACK);
if (FIX18) { xrHook(toothMat); xrHook(dripMesh.material); xrHook(glandMesh.material); }   // (fix18: and the throat's teeth: in "The collar (section)" / "From below" the cut-away half's fangs stood whole, white sticks through the cut wall; and the gullet's drips and glands: in the cardia sections (52-55.5) the cut-away half's stood as pale specks on the outer wall)
const xrFunnel = pitGroup.userData.funnel; if (xrFunnel) xrHook(xrFunnel.material);   // (round 14: the throat's funnel took no section: it stood whole round a gullet cut below it)   // (round 10: the GPU gullet, 12e)   // (round 10: the GPU gullet, 12e)
/* the cap: the wall's own geometry drawn XRAY_TH out along its normals, unlit raw flesh, only where the cut opens it (see above) */
const XRAY_TH = 0.045;
const xrCapMat = new THREE.ShaderMaterial({
  uniforms: Object.assign({ uTh: { value: XRAY_TH }, uNs: { value: 1 } }, XRU), side: THREE.DoubleSide, fog: false,
  vertexShader: `uniform float uTh; uniform float uNs; varying vec3 vW; varying vec3 vN; varying float vF;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * (normal * uNs)); w.xyz += n * uTh; vW = w.xyz; vN = n;
      vF = sin(dot(position, vec3(31.0, 17.0, 23.0))) * 0.5 + 0.5; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: XRAY_GLSL + `varying vec3 vW; varying vec3 vN; varying float vF;
    void main() {
      float xu, s = xrCut(vW, xu); bool outer = dot(vN, cameraPosition - vW) > 0.0;
      if (uXMode < 0.5) discard;
      if (uXMode < 1.5) { if (!outer || xu > 1.0 || s > -uXW * xrBayer(gl_FragCoord.xy) || s < -0.07) discard; }   // cutaway: a ring of cut flesh round the window, on the near side
      else { if (outer || s > 0.0 || s < -0.3) discard; }   // section: the inside of the wall, where the plane opens it (round 17: the lining is faded into this same raw red at the cut, no seam, so lining + cap read as one thick wall, not two tubes)
      float fib = 0.75 + 0.25 * sin(vW.x * 90.0 + vW.y * 70.0 + vF * 6.0) * sin(vW.z * 80.0 - vW.y * 50.0);
      vec3 c = uXCap * (uXMode < 1.5 ? fib * (0.75 + 0.35 * vF) : 0.8 + 0.2 * (fib - 0.75) + 0.08 * (vF - 0.5));   // (section: the same raw red the lining fades into at the cut, a faint fibre only)
      gl_FragColor = vec4(c, 1.0); }`,
});
/* gul18 r2 (wrack only): the gullet's section cap as a smooth band. Round the tight wrack ring the wall's flanks are steep, and the cap's fine
   fibre aliased there, and above all the "inside of the wall" test (which side of the shell faces the lens) flipped from triangle to triangle on
   the ring's rippled flanks at grazing angles: every other sliver was dropped, a comb of radial red teeth. Here both sides of the shell are
   drawn near the cut (its outer side shows as the wall's 4.5 cm thickness past the lining's edge: a solid capped band), a plain raw red
   darkening smoothly into the wall, no fibre. The cutaway branch is as it was */
const XR_CAPW_FRAG = { fragmentShader: XRAY_GLSL + `varying vec3 vW; varying vec3 vN; varying float vF;
    void main() {
      float xu, s = xrCut(vW, xu); bool outer = dot(vN, cameraPosition - vW) > 0.0;
      if (uXMode < 0.5) discard;
      vec3 c;
      if (uXMode < 1.5) { if (xu > 1.0 || s > -0.5 * uXW || s < -0.09) discard;   // (a solid band of cut flesh round the window, both sides of the shell: no Bayer comb, no facing flips)
        c = uXCap * mix(0.95, 0.7, smoothstep(0.5 * uXW, 0.09, -s)) * (outer ? 1.0 : 0.85) * (0.9 + 0.1 * sin(dot(vW, vec3(9.0, 7.0, 8.0)) + 2.0 * vF)); }
      else { if (s > 0.0 || s < -0.3) discard; c = uXCap * mix(0.86, 0.66, smoothstep(0.0, 0.2, -s)) * (gl_FrontFacing ? 0.9 : 1.0); }
      gl_FragColor = vec4(c, 1.0); }`, };
/* (round 19, clamp18: the gullet in section read as a flat pink cut-out: one shade, no form, no weight, no wet; peri + clamp, localStorage
   snaptrap-gul-look "wet" (default) | "flat") the cut flesh is lit as a body: the shell's own normals under a soft key from over the lens
   (half-Lambert, so its necks and swells model), deep shadow in the folds, a broad slick sheen (broad, so it never twinkles on the moving
   wall), darker and redder deep inside the cut, a pale raw edge where the knife went through */
const XR_WETCAP = `else { if (s > 0.0 || s < -0.3) discard;
        vec3 V = normalize(cameraPosition - vW), nv = dot(vN, V) > 0.0 ? vN : -vN, L = normalize(V + vec3(0.0, 0.9, 0.0) + 0.35 * cross(V, vec3(0.0, 1.0, 0.0)));
        float d = clamp(0.5 + 0.5 * dot(nv, L), 0.0, 1.0), dp = smoothstep(0.0, 0.22, -s), sp = pow(max(dot(nv, normalize(L + V)), 0.0), 18.0);
        c = uXCap * mix(vec3(1.02, 0.95, 0.95), vec3(0.66, 0.42, 0.45), dp) * (0.32 + 0.86 * d * d) * (gl_FrontFacing ? 0.93 : 1.0)
          + vec3(0.32, 0.2, 0.2) * sp * (1.0 - 0.6 * dp) + uXCap * 0.12 * (1.0 - smoothstep(0.0, 0.012, -s)); }`;
const GUL_WETCAP = GUL_PERI && GUL_CLAMP && (() => { try { return localStorage.getItem("snaptrap-gul-look") !== "flat"; } catch (e) { return true; } })();
/* (round 19, clamp18 batch 3, qa19 #12: "the cut face is flat, untextured pink"; snaptrap-gul-look "muscle" (default) | "wet" (v40.81) | "flat")
   the cut wall shows its layers, by depth into the cut: a pale wet serosa edge, a deep red outer coat with fibres running along the tube, then
   the thick circular muscle in fine rings round it (2 cm), darker into the wall. The fibres fade out where they would be finer than ~1.5 px
   (fwidth), so they never shimmer as she and the wall move */
const GUL_MUSCLE = GUL_WETCAP && (() => { try { const v = localStorage.getItem("snaptrap-gul-look"); return v !== "wet" && v !== "flat"; } catch (e) { return true; } })();
const XR_MUSCLE = `float dq = -s, ar = vUV.x * ${GUL_L0.toFixed(3)}, phC = ar * 251.3, phL = vUV.y * 377.0;
        float fc = 1.0 - smoothstep(0.6, 1.6, fwidth(phC)), fl = 1.0 - smoothstep(0.6, 1.6, fwidth(phL));
        float lon = smoothstep(0.003, 0.006, dq) * (1.0 - smoothstep(0.011, 0.016, dq)), cir = smoothstep(0.011, 0.016, dq);
        c *= mix(vec3(1.0), (0.86 + 0.14 * sin(phL) * fl) * vec3(0.96, 0.86, 0.88), lon) * mix(1.0, 0.84 + 0.26 * sin(phC) * fc, cir);
        c += vec3(0.1, 0.07, 0.07) * (1.0 - smoothstep(0.001, 0.003, dq)); }`;
const xrCapMatW = GUL_WRACK ? new THREE.ShaderMaterial({
  uniforms: Object.assign({ uTh: { value: XRAY_TH }, uNs: { value: 1 } }, XRU), side: THREE.DoubleSide, fog: false,
  vertexShader: "attribute float aTh; varying float vTk;\n" + (GUL_MUSCLE ? "varying vec2 vUV;\n" : "") + xrCapMat.vertexShader.replace("w.xyz += n * uTh;", "w.xyz += n * (uTh * aTh); vTk = aTh;" + (GUL_MUSCLE ? " vUV = uv;" : "")),   // (r18 clamp, peri batch 2: the gullet's flesh thickness per vertex, 07a aTh: 1 but under peri + the clamp, where a wave's ring pulls the outer skin in, 12a)
  fragmentShader: "varying float vTk;\n" + (GUL_MUSCLE ? "varying vec2 vUV;\n" : "") + XR_CAPW_FRAG.fragmentShader.replace("gl_FragColor = vec4(c, 1.0); }", "c *= mix(0.62, 1.0, smoothstep(0.15, 1.0, vTk)); gl_FragColor = vec4(c, 1.0); }")   // (peri batch 2: the taut ring's cut flesh darker)
    .replace("else { if (s > 0.0 || s < -0.3) discard; c = uXCap * mix(0.86, 0.66, smoothstep(0.0, 0.2, -s)) * (gl_FrontFacing ? 0.9 : 1.0); }", GUL_WETCAP ? XR_WETCAP : "$&")
    .replace("uXCap * 0.12 * (1.0 - smoothstep(0.0, 0.012, -s)); }", GUL_MUSCLE ? "uXCap * 0.12 * (1.0 - smoothstep(0.0, 0.012, -s)); " + XR_MUSCLE : "$&"),
  ...(GUL_MUSCLE ? { extensions: { derivatives: true } } : {}),
}) : null;
/* sph18 batch 2 (slam): the funnel's section cap as the gullet's (xrCapMatW): a solid band of cut flesh, both sides of the shell, darkening
   smoothly into the wall. Its one-sided cap left hollow pink frames round the throat's collar (the funnel's folds there) in "The collar
   (section)". Its own normal sign (uNs) kept. "new" / classic: the old cap */
const xrCapMatF = SPH_SLAM ? new THREE.ShaderMaterial({ uniforms: Object.assign({ uTh: { value: XRAY_TH }, uNs: { value: 1 } }, XRU), side: THREE.DoubleSide, fog: false,
  vertexShader: xrCapMat.vertexShader, fragmentShader: XR_CAPW_FRAG.fragmentShader }) : null;
/* fix18: the funnel's cap reaches 4.5 cm on down past the junction ring (THR_YJ), so it overlaps the gullet's cap by ~1 cm where the two meet: pushed
   out along their own normals the two caps parted there, and a thin notch of the earth showed through the cut wall (21.8-24.8, X-ray only) */
const xrCapMatFJ = FIX18 && xrCapMatF ? new THREE.ShaderMaterial({ uniforms: {}, side: THREE.DoubleSide, fog: false, fragmentShader: xrCapMatF.fragmentShader,
  vertexShader: "uniform float uYJ;\n" + xrCapMatF.vertexShader.replace("vec4 w = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * (normal * uNs)); w.xyz += n * uTh;", "vec4 w = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * (normal * uNs)); w.xyz += n * uTh; if ((modelMatrix * vec4(position, 1.0)).y < uYJ + 0.004) w.y -= 0.045;") }) : null;
if (xrCapMatFJ && !xrCapMatFJ.vertexShader.includes("uYJ + 0.004")) console.warn("fix18: funnel cap patch missed");
const xrCapMatS22 = STO22 && xrCapMatF ? new THREE.ShaderMaterial({ uniforms: xrCapMatF.uniforms, side: THREE.DoubleSide, fog: false, vertexShader: xrCapMatF.vertexShader, fragmentShader: xrCapMatF.fragmentShader.replace("s < -0.3) discard;", "s < -1.2) discard;") }) : null;   // (ev19: where the stomach's wall folds, the look into the cut ran past the band's 0.3 m: a black slit in the flesh)
/* (r20 sto19, the user: "the 'fill' in the cross sections didn't really work, the gullet sections are still visible as multiple discrete
   sections"; localStorage snaptrap-sec-fill = on (default) | off (the caps above, exactly)) the section's cut face as a solid slab of flesh:
   (A) the cap's shell stands XRAY_THS out (the wall drawn 10 cm thick, not 4.5), and its inside, where it shows through the cut, is shaded
   as the flat cut face it stands for: from the point where the view ray crosses the plane (not from the shell itself, whose slant made a
   thin ribbon with the dark tube showing past it), in layers by how far the ray runs through the flesh behind the cut: a pale outer coat,
   the circular muscle in fine rings round the tube, a darker core; a crisp pale line at the outer edge. Only what the shell's inside wins
   the depth test for is cut flesh (the plane inside the wall): the far lining and her stay in front of it, so nothing new is covered.
   (B) only where the plane itself cuts, inside the section's bound: at the bound's ends the old caps drew 30 cm of the shell's lit outside
   round the uncut tube, a pale smooth sleeve with a rounded end (39.5, 47.0) butting against the veined gullet */
const XRAY_THS = 0.1;
const XR_SECFILL_FRAG = XRAY_GLSL + `uniform float uTh; varying vec3 vW; varying vec3 vN; varying float vF;
` + XR_SECPL + `
    void main() {
      float xu, s = xrCut(vW, xu); bool outer = dot(vN, cameraPosition - vW) > 0.0;
      if (uXMode < 0.5) discard;
      vec3 c;
      if (uXMode < 1.5) { if (!outer || xu > 1.0 || s > -uXW * xrBayer(gl_FragCoord.xy) || s < -0.07) discard;
        c = uXCap * (0.75 + 0.35 * vF); }
      else {
        float sp = xrSecPl(vW); if (sp > 0.0 || (outer && sp < -0.1)) discard;
        if (outer) { vec3 pw = vW - normalize(vN) * uTh; if (sp < -0.1 || xrOpenA(vW) > 0.2 || xrSecPl(pw) < -0.005) discard; c = xrSlab(vW, false); }   // (only the slab's side over wall that is itself cut: no rim round the uncut tube)   // (the outer skin by the cut, as deep as the wall: seen edge-on the slab is solid to its outer edge (a thin pale line 2 cm deep floated 10 cm off the tube, 47.0))
        else { vec3 X = xrPlX(vW); if (XRIN) discard; c = xrSlab(vW, false); }   // (the shell's inside only where the ray crosses the cut inside the shell, where the cut is open: not the far shell past the uncut tube's outline)
      }
      gl_FragColor = vec4(c, 1.0); }`;
const xrCapMatS = SEC_FILL ? new THREE.ShaderMaterial({ uniforms: Object.assign({ uTh: { value: XRAY_THS }, uNs: { value: 1 } }, XRU, XRU_CL), side: THREE.DoubleSide, fog: false,
  vertexShader: xrCapMat.vertexShader, fragmentShader: XR_SECFILL_FRAG.replace("XRIN", "length(X - uXSo) > length(vW - uXSo) + 0.01 || xrOpenA(X) > 0.5"), extensions: { derivatives: true } }) : null;
const xrCapMatSW = SEC_FILL && xrCapMatW ? new THREE.ShaderMaterial({ uniforms: Object.assign({ uTh: { value: XRAY_THS }, uNs: { value: 1 } }, XRU, XRU_CL), side: THREE.DoubleSide, fog: false,
  vertexShader: xrCapMatW.vertexShader, fragmentShader: (GUL_MUSCLE ? "varying vec2 vUV;\n" : "") + "varying float vTk;\n" + XR_SECFILL_FRAG.replace("float sp = xrSecPl(vW);", "float sp = xrSecPl(vW) - xrBend(vW);").replace("xrOpenA(vW) > 0.2", "max(xrOpenA(vW), xrBendF(vW)) > 0.2").replace("xrSecPl(pw) < -0.005", "xrSecPl(pw) - xrBend(pw) < -0.005").replace("XRIN", "length(X - xrAxPt(X)) > length(vW - xrAxPt(vW)) + 0.01 || max(xrOpenA(X), xrBendF(X)) > 0.5"), extensions: { derivatives: true } }) : null;
const xrCaps = [gullet, stomach].concat(xrFunnel ? [xrFunnel] : []).map((m) => { const c = new THREE.Mesh(m.geometry, m === xrFunnel ? (xrCapMatFJ || xrCapMatF || xrCapMat.clone()) : m === gullet && xrCapMatW ? (xrCapMatSW || xrCapMatW) : (m === stomach && (xrCapMatS || xrCapMatS22)) || xrCapMat);
  if (m === xrFunnel) { c.material.uniforms = Object.assign({ uTh: { value: XRAY_TH }, uNs: { value: m.userData.nsign || 1 }, uYJ: { value: THR_YJ } }, XRU); c.matrixAutoUpdate = false; }   // (the funnel: a child of the pit, its own normal sign)
  c.userData.src = m; c.frustumCulled = false; c.visible = false; c.renderOrder = 1; scene.add(c); return c; });
/* sph18 batch 2 (slam): the throat's purse-string band gets the same cap, so where a section slices the ring its cut shows as a thick
   band of flesh round her (it was cut clean away: the ring vanished from "The collar (section)"). 07d psMesh calls this when it builds
   the band (after this chunk has run) */
/* fix18: the throat's purse-string band is a thin lip, not a wall: its cap is drawn on the band itself (no 4.5 cm push out along its normals) and
   only 3 cm in from the cut. Pushed out and 9 cm deep, the cap of its underside stood below it in the gullet as a flat pale disc (21.8-24.8) */
const xrCapMatB = FIX18 && xrCapMatF ? new THREE.ShaderMaterial({ uniforms: Object.assign({ uTh: { value: 0.004 }, uNs: { value: 1 } }, XRU), side: THREE.DoubleSide, fog: false,
  vertexShader: xrCapMatF.vertexShader, fragmentShader: xrCapMatF.fragmentShader.replace("s < -0.09) discard;", "s < -0.03) discard;").replace("smoothstep(0.5 * uXW, 0.09, -s)", "smoothstep(0.5 * uXW, 0.03, -s)") }) : null;
function xrCapAdd(m) { if (!xrCapMatF) return; const c = new THREE.Mesh(m.geometry, xrCapMatB || xrCapMatF); c.userData.src = m; c.frustumCulled = false; c.visible = false; c.renderOrder = 1;
  c.position.copy(m.position); c.quaternion.copy(m.quaternion); scene.add(c); xrCaps.push(c); }
/* (parent, the user: "the sphincter physics really need some work for the entrance and how they conform around her"; localStorage
   snaptrap-ring-cut = on (default) | off) the rings' flesh had no cut face: the purse-string band (07d psMesh) is a sheet, wall -> lip on
   her -> wall, and a section sliced it away and drew nothing where it was cut, so in a section the ring that has her was not there at all:
   her trunk squeezed narrow with dark air between it and the tube's cut wall. Its cut is now filled: at every bearing the band's own
   profile, fanned from its wall edge (the band's live vertices, no copy), drawn only in a thin slab just behind the section's plane: a
   solid face of flesh from the lip on her out to the wall, both sides of her */
const RING_CUT = (() => { try { return localStorage.getItem("snaptrap-ring-cut") !== "off"; } catch (e) { return true; } })();
function xrRingFill(m, NB, NR) { if (!RING_CUT || !XRAY_ON) return; const geo = new THREE.BufferGeometry(), idx = []; geo.setAttribute("position", m.geometry.attributes.position);
  for (let a = 0; a <= NB; a++) for (let k = 1; k < NR - 1; k++) idx.push(a * NR, a * NR + k, a * NR + k + 1);
  geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(new V(), 0.95);
  const mat = new THREE.ShaderMaterial({ uniforms: Object.assign({}, XRU), side: THREE.DoubleSide, fog: false,
    vertexShader: "varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: XRAY_GLSL + `varying vec3 vW;
      void main() { if (uXMode < 1.5) discard; vec3 q = vW - uXP; float a = dot(q, uXT), off = length(q - uXT * a), pl = dot(q, uXN) + 0.5 * (1.0 - uXL.z);
        if (pl > 0.0 || pl < -0.035 || abs(a) > uXL.x || off > uXL.y) discard;
        gl_FragColor = vec4(uXCap * (0.78 + 0.045 * sin(off * 160.0)) * mix(1.0, 0.8, smoothstep(0.0, 0.035, -pl)), 1.0); }` });
  const c = new THREE.Mesh(geo, mat); c.userData.src = m; c.frustumCulled = false; c.visible = false; c.renderOrder = 1; c.position.copy(m.position); c.quaternion.copy(m.quaternion); scene.add(c); xrCaps.push(c); }
/* the earth round a lens outside the gut: a dark backdrop of packed soil and roots (the sky's fog colour showed there, a blue void) */
/* round 11: the live flashlight from ABOVE the ground cut a hole in it, and through the hole showed the sky dome's below-horizon haze (a flat
   purple disc). From up there the earth is drawn only inside the beam and below the horizon (uShaft 1): the hole looks down a shaft of packed
   earth, darkening with depth, to whatever of the gut the beam reaches; everything else (sky, ground round the hole) is as it was */
const xrEarthU = Object.assign({ uShaft: { value: 0 } }, XRU);
const xrEarth = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, depthWrite: true, uniforms: xrEarthU,   // (round 18: it writes depth, so nothing past it (the ground and sky over a lens deep in the earth) shows through an X-ray cut)
  vertexShader: "varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `varying vec3 vD; uniform float uShaft; uniform vec3 uXA; uniform vec3 uXB; uniform vec3 uXR;
    float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    void main() {
      float shaft = 0.0;
      if (uShaft > 0.5) { vec3 ax = uXB - uXA; float l = max(length(ax), 1e-4), c = dot(vD, ax / l), tn = 1.6 * (uXR.y - uXR.x) / l * uXR.z + 0.12;   // (the beam, well wider than its hole and dithered rim: the earth only shows where nothing else is drawn)
        if (vD.y > -0.01 || c < 1.0 / sqrt(1.0 + tn * tn)) discard;
        shaft = smoothstep(-0.01, -0.5, vD.y); }                                // (dark at the lip, darker down the shaft)
      float n = 0.55 * n3(vD * 6.0) + 0.3 * n3(vD * 17.0) + 0.15 * n3(vD * 41.0);
      float root = smoothstep(0.47, 0.5, n3(vD * vec3(3.0, 14.0, 3.0))) * (1.0 - smoothstep(0.5, 0.53, n3(vD * vec3(3.0, 14.0, 3.0))));
      vec3 c = mix(vec3(0.025, 0.017, 0.012), vec3(0.075, 0.05, 0.035), n) + vec3(0.025, 0.015, 0.008) * root;
      gl_FragColor = vec4(c * (0.7 + 0.3 * smoothstep(-0.6, 0.4, vD.y)) * (1.0 - 0.55 * shaft), 1.0); }` }));
xrEarth.renderOrder = -1; xrEarth.frustumCulled = false; xrEarth.visible = false; scene.add(xrEarth);
/* per frame (17_game, after the lens is placed): the current directed shot's X-ray spec, or off */
const XR_OFF = { mode: 0 };
/* the viewer's own X-ray (round 10): live, no reload. "flash" = a flashlight cone from the lens along the ray through the pointer, cutting
   the walls and the earth out to just past her depth (Shift+wheel sizes the beam); "section" = the gut cut through her, the half toward the
   lens away. X / the X-ray button cycle off -> flash -> section. It overrides a storyboard shot's own X-ray while on. */
const XR = { mode: "off", beam: 0.22, mx: 0, my: 0, on0: 0 };
const XR_MODES = ["off", "flash", "section"];
function xrSet(m) { XR.mode = m; XR.on0 = performance.now(); const b = $("b-xray"); if (b) b.textContent = "X-ray: " + m;
  if (typeof toast === "function" && m !== "off") toast(m === "flash" ? "X-RAY FLASHLIGHT · AIM WITH THE POINTER · SHIFT+WHEEL BEAM SIZE · X NEXT" : "X-RAY CROSS-SECTION · X OFF"); }
canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); XR.mx = ((e.clientX - r.left) / r.width) * 2 - 1; XR.my = -((e.clientY - r.top) / r.height) * 2 + 1; });
canvas.addEventListener("wheel", (e) => { if (XR.mode !== "flash" || !e.shiftKey) return; e.stopImmediatePropagation(); e.preventDefault();
  XR.beam = Math.min(0.7, Math.max(0.05, XR.beam * Math.exp((e.deltaY || e.deltaX) * 0.0015))); }, { passive: false, capture: true });
const _xrA = new V(), _xrB = new V(), _xrD = new V(), _xrN = new V(), _xrT = new V();
function xrManual(t, P) {
  const open = Math.min(1, (performance.now() - XR.on0) / 250), hip = P.hip;
  if (XR.mode === "flash") {
    _xrA.copy(cam.position); _xrD.set(XR.mx, XR.my, 0.5).unproject(cam).sub(cam.position).normalize();
    const depth = Math.max(0.6, _xrT.copy(hip).sub(cam.position).dot(_xrD)) + 0.4;
    _xrB.copy(cam.position).addScaledVector(_xrD, depth);
    return { mode: 1, a: _xrA, b: _xrB, r0: 0.03, r1: 0.03 + depth * XR.beam, open, w: 0.07 };   // (beam = the cone's half-angle as a tangent: one size on screen near or far)
  }
  // round 14: the plane holds the tube's axis (a long section) unless the lens looks down the tube (the directed lens over the throat at the
  // gulp: the long plane was edge-on, its normal the residue of a near-zero vector, and flipped frame to frame: a ragged hole that came and
  // went); then it turns, smoothly, into a cut ACROSS the tube between the lens and her middle, reaching back to the lens, so the wall's
  // cut ring is seen round her from above. The axis: the gullet's tangent at her (herM), eased to the throat's own up while she is above
  // the gullet's start (herM ~ 0: the funnel), so it never swings.
  const inTube = t < T_FALL; _xrD.copy(cam.position).sub(hip); const dl = Math.max(1e-4, _xrD.length());
  if (inTube && typeof herM === "function") { const m = herM(t); _xrT.copy(gulletCurve.getTangentAt(Math.min(1, Math.max(0, m / GUL_LEN))));
    const up = sst((0.25 - m) / 0.25); if (up > 0) { _xrT.lerp(_xrB.set(0, -1, 0), up).normalize(); } _xrT.negate(); }   // (the axis points UP the tube)
  else _xrT.set(0, 1, 0);
  _xrN.copy(_xrD); if (!inTube) _xrN.y = 0;
  const al = inTube ? _xrD.dot(_xrT) / dl : 0, ax = inTube ? sst((Math.abs(al) - 0.72) / 0.2) : 0;   // (how much the lens looks along the tube)
  _xrN.addScaledVector(_xrT, -_xrN.dot(_xrT)); if (_xrN.lengthSq() < 1e-8) _xrN.set(1, 0, 0).addScaledVector(_xrT, -_xrT.x); _xrN.normalize();   // (the long plane holds the axis)
  if (ax > 0) _xrN.multiplyScalar(1 - ax).addScaledVector(_xrT, ax * Math.sign(al || 1)).normalize();
  _xrA.copy(hip).addScaledVector(_xrN, 0.05 * (1 - ax)).addScaledVector(_xrT, 0.28 * ax * Math.sign(al || 1));   // (across the tube: at her chest, so the cut ring shows it round her)
  const reach = inTube ? Math.max(1.4, ax * (Math.abs(_xrD.dot(_xrT)) + 0.35)) : 1.8;
  return { mode: 2, p: _xrA, n: _xrN, axis: _xrT, len: reach, rad: inTube ? 0.8 + 0.5 * ax : 2.2, open };
}
function xrayFrame(t, P) {
  let x = XR_OFF;
  if (XR.mode !== "off") x = xrManual(t, P);
  else if (XRAY_ON && S.cam === "cine" && escapeAt === null && SHOTS_MODE === "story") { const sh = curShot(t, P); if (sh && sh[4]) x = sh[4]() || XR_OFF; else if (sh && sh[5]) x = sh[5]() || XR_OFF; }   // (face20: a cut in slot 5 is an X-ray cut without the X-ray shots' longer hold (14_camera: +1 s either end, taken from its neighbours))
  const U = XRU; U.uXMode.value = x.mode; bulbMat.userData.xrOff.value = x.whole ? 1 : 0;   // (r18 round 7b: "The lip on her waist" draws the sphincters' rims whole through its section)
  if (x.mode === 1) { U.uXA.value.copy(x.a); U.uXB.value.copy(x.b); U.uXR.value.set(x.r0, x.r1, x.open); U.uXW.value = x.w || 0.06; }
  else if (x.mode === 2) { U.uXP.value.copy(x.p); U.uXN.value.copy(x.n).normalize(); U.uXT.value.copy(x.axis).normalize(); U.uXL.value.set(x.len, x.rad, x.open); U.uXW.value = 0.04; }
  const shaft = XR.mode === "flash" && cam.position.y >= -0.3;   // (round 11: the flashlight from above ground: the earth only down its beam)
  xrEarth.visible = x.mode > 0 && (XR.mode === "off" || cam.position.y < -0.3 || shaft); xrEarthU.uShaft.value = shaft ? 1 : 0; if (xrEarth.visible) xrEarth.position.copy(cam.position);
  for (const c of xrCaps) { const m = c.userData.src; c.visible = x.mode > 0 && m.visible && (c.matrixAutoUpdate || !!m.parent && m.parent.visible);
    if (c.matrixAutoUpdate) { c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); } else { m.updateMatrixWorld(); c.matrix.copy(m.matrixWorld); c.matrixWorldNeedsUpdate = true; } }
  if (typeof throatGlow !== "undefined") throatGlow.visible = x.mode !== 2;   // (round 14: the throat's additive glow disc read as a floor in the cut tube)
  return x.mode;
}
