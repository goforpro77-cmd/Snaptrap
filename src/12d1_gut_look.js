/* ---------- round 15 (session "pol15m"): the gut's look, materials and light (19-70 s) ----------
   Toggle GUTLOOK (localStorage `snaptrap-gutlook`; page button "Gut look", a reload):
     wet      (default) wet, dark, contrasty flesh: the ambient soup pulled down to oxblood, the folds' creases crushed toward black,
              a mucus sheen from her lamp (a broad film lobe + hard beaded glints, broken up by the lining's own paint, fresnel at
              grazing angles) in place of Phong's plastic highlight, a red subsurface glow at the light's terminator and on the thin
              crests, the ring bands dark and dense, the acid a sickly bile green that is its own light, and a few beats of real dark
              (the choke, the relief, the stomach's quiet, going under) where only her lamp or the wall's own veins carve the space.
     classic  v36 exactly (the materials are not even patched).
     lamp     near black: the walls have no fill at all, only her wrist lamp (it follows her into the stomach) and a glint of acid.
     biolum   the walls dark, their veins and glands glowing cold cyan-green with the creature's heartbeat; the acid a toxic glow.
     gel      an 80s practical-gel creature feature: amber key, sickly green fill and a heavy KY-jelly gloss.
   The patch wraps each wall material's composed onBeforeCompile (fleshify's chain, 07_maw) the way 07e / 15b do, so 15b's X-ray and the
   PS1 snap still chain over it. Everything is a lerp by uGLk (0 before the gulp, so the feelers / funnel outside are unchanged) and the
   per-frame state is a pure function of t (gutLookFrame, called by 17_game after xrayFrame): seek-safe. In the X-ray views the fill comes
   back (the walls are seen from the earth, outside her lamp's reach) so the cutaways stay readable. */
const GUTLOOK = (() => { let m = "wet"; try { m = localStorage.getItem("snaptrap-gutlook") || "wet"; } catch (e) {} return ["wet", "classic", "lamp", "biolum", "gel"].includes(m) ? m : "wet"; })();
const GUTLOOK_ON = GUTLOOK !== "classic";
/* per mode: amb (the walls' fill, x its tint), cav (crease crush: power on the fold shading), film / glint (the mucus sheen), phong (what is left
   of the old highlight), sss (+ colour), glow (the veins' own light, + colour, + how much the dark beats add), slime (the VHS gel coat kept),
   lamp / room / acid (colours of her lamp, the chamber's light, the acid's up-light), acid pool (colour, emissive), post grade, dark (beats' depth) */
const GL_MODES = {
  wet: { sheen: 0.38, herKey: 0.85, herRim: 0.9, herFill: 0.5, cav: 2.2, amb: 0.34, ambT: [1.0, 0.5, 0.55], film: 0.45, glint: 0.8, phong: 0.35, sss: 0.9, sssC: [1.0, 0.16, 0.06], glow: 0.05, glowC: [0.9, 0.08, 0.1], glowD: 0.35,
    slime: 0.25, alb: [0.82, 0.46, 0.5], emis: 0.45, pit: 0.2, rim: 0xff2a50, rimK: 0.55, beam: 0.75, decay: 2.0, lamp: 0xfff0e4, lampK: 0.5, specK: 2.4, room: 0xd8604a, roomK: 0.6, acid: 0xa6e02a, acidK: 1.5, poolC: 0x6f9a14, poolE: 0x2c4a04,
    grade: [1, 0.3, 0.22, 0.0], shadow: [0.018, 0.004, 0.006], dark: 0.8, lampStomach: 0 },
  lamp: { sheen: 0.6, herKey: 1.1, herRim: 0.35, herFill: 0.22, amb: 0.07, ambT: [1.0, 0.55, 0.5], cav: 2.0, film: 0.7, glint: 2.0, phong: 0.3, sss: 1.25, sssC: [1.0, 0.2, 0.06], glow: 0.02, glowC: [0.9, 0.1, 0.1], glowD: 0.3,
    slime: 0.1, alb: [0.8, 0.5, 0.5], emis: 0.2, pit: 0.0, rim: 0xff4a30, rimK: 0.3, beam: 0.9, decay: 2.2, lamp: 0xffe4c8, lampK: 1.1, specK: 3.0, room: 0x401010, roomK: 0.15, acid: 0x9ad028, acidK: 0.6, poolC: 0x4a6a10, poolE: 0x142404,
    grade: [1, 0.5, 0.3, 0.0], shadow: [0.006, 0.002, 0.004], dark: 0.95, lampStomach: 1 },
  biolum: { sheen: 0.4, herKey: 0.45, herRim: 0.8, herFill: 0.4, amb: 0.12, ambT: [0.35, 0.45, 0.8], cav: 1.8, film: 0.5, glint: 1.4, phong: 0.3, sss: 0.4, sssC: [0.2, 0.9, 0.8], glow: 0.6, glowC: [0.1, 0.95, 0.75], glowD: 0.45,
    slime: 0.15, alb: [0.5, 0.45, 0.6], emis: 0.3, pit: 0.1, rim: 0x30c0ff, rimK: 0.5, beam: 0.6, decay: 2.0, lamp: 0xa8d8ff, lampK: 0.45, specK: 1.6, room: 0x1a6a70, roomK: 0.5, acid: 0x60ff90, acidK: 1.6, poolC: 0x1a7a4a, poolE: 0x0e5a30,
    grade: [1, 0.35, 0.3, 1.0], shadow: [0.0, 0.012, 0.02], dark: 0.7, lampStomach: 0 },
  gel: { sheen: 0.8, herKey: 0.9, herRim: 0.7, herFill: 0.7, amb: 0.6, ambT: [0.42, 0.8, 0.26], cav: 1.5, film: 1.1, glint: 2.2, phong: 0.6, sss: 0.8, sssC: [1.0, 0.55, 0.05], glow: 0.08, glowC: [0.6, 0.9, 0.1], glowD: 0.4,
    slime: 0.0, alb: [0.9, 0.85, 0.55], emis: 0.6, pit: 0.5, rim: 0xffa030, rimK: 0.8, beam: 0.5, decay: 1.6, lamp: 0xffa22a, lampK: 0.9, specK: 2.2, room: 0xff9a20, roomK: 0.9, acid: 0x7aff30, acidK: 1.7, poolC: 0x88c020, poolE: 0x3a6a06,
    grade: [1, 0.25, 0.1, 2.0], shadow: [0.0, 0.016, 0.004], dark: 0.65, lampStomach: 0 },
};
const GLM = GL_MODES[GUTLOOK] || GL_MODES.wet;
if (SPW_AMBER) Object.assign(GLM, { acid: 0xd8962e, poolC: 0x7a5c18, poolE: 0x2e1e06 });   // (acid18c: the acid's up-light and pool bile amber, not lime; see 01_core SPW_AMBER)
const GLU = { uGLk: { value: 0 }, uGLamb: { value: new THREE.Vector3(1, 1, 1) }, uGLp: { value: new THREE.Vector4(1, 0, 0, 1) }, uGLs: { value: new THREE.Vector4(0, 0, 0, 0) },
  uGLsss: { value: new THREE.Color(0) }, uGLglow: { value: new THREE.Color(0) }, uGLlampV: { value: new V() }, uGLlampC: { value: new THREE.Color(0) }, uGLlampR: { value: 3 },
  uGLlampD: { value: new V(0, 0, -1) }, uGLalb: { value: new THREE.Vector3(1, 1, 1) }, uGLcone: { value: new THREE.Vector4(0.35, 0.8, 1, 0) },
  uGLx: { value: new THREE.Vector4(0, 0, 0, 0) }, uGLkeyV: { value: new V(0, 1, 0) }, uGLkeyC: { value: new THREE.Color(0) }, uGLrimV: { value: new V(0, 1, 0) }, uGLrimC: { value: new THREE.Color(0) } };   // uGLx: (grazing sheen); the gels lighting her, subtracted from the walls   // her lamp's beam (view space) and (cos outer, cos inner, spill, the share of the lamp drawn here as a beam)
/* uGLp: (cav power, film, glint, phong kept); uGLs: (sss, glow, ps1, emissive kept) */
const GL_FRAG = `
  if (uGLk > 0.001) {
    totalEmissiveRadiance *= mix(1.0, uGLs.w, uGLk);                             // the old rim / slime / deep-glow emissive: the soup's fill
    vec3 gN = normal, gV = normalize(vViewPosition);
    // the VHS gels light HER (the key from her lamp, the red rim from the wall): directional, so they reached the walls through themselves; taken back out here (Phong's Lambert, exactly)
    reflectedLight.directDiffuse = max(reflectedLight.directDiffuse - material.diffuseColor * (uGLkeyC * max(dot(gN, uGLkeyV), 0.0) + uGLrimC * max(dot(gN, uGLrimV), 0.0)), 0.0);
    float gc = 1.0, gb = 0.5;
    float gtv = smoothstep(0.25, 0.95, 0.5 + 0.5 * sin(dot(vFlW, vec3(1.3, 0.9, 1.7)) + 1.7 * sin(dot(vFlW, vec3(-0.8, 2.1, 0.6)))));   // stretches of the tube: thin and pale / thick and dark
  #ifdef USE_COLOR
    gc = clamp(dot(vColor, vec3(0.3333)), 0.0, 1.6);                              // the fold shading (creases < 1, crests > 1; the ring bands darker)
  #endif
  #ifdef USE_MAP
    vec4 gt = texture2D(map, vUv * 2.31 + vec2(0.37, 0.11));                      // the lining's own paint at another scale: the mucus film's breakup
    gb = smoothstep(0.25, 0.65, gt.g + 0.6 * (gt.r - gt.b));
  #endif
    float gcav = pow(min(gc, 1.0), uGLp.x - 1.0);                                // creases crushed toward black (the vertex colour is already in once)
    float gthin = max(smoothstep(0.85, 1.25, gc), 0.6 * gtv);                     // a crest (or a stretch) pulled thin
    vec3 galb = uGLalb * mix(vec3(0.72, 0.7, 0.72), vec3(1.3, 1.16, 1.12), gtv);
    reflectedLight.indirectDiffuse *= mix(vec3(1.0), uGLamb * galb * gcav, uGLk);
    reflectedLight.directDiffuse *= mix(vec3(1.0), galb * gcav, uGLk);         // the flesh itself deeper: oxblood, so the wet highlights read on it
    reflectedLight.directSpecular *= mix(1.0, uGLp.w * (0.3 + 1.4 * gb), uGLk);   // Phong's even plastic highlight, broken up
    vec3 gL = uGLlampV + vViewPosition; float gd = length(gL); gL /= max(gd, 1e-4);
    float gatt = pow(clamp(1.0 - gd / uGLlampR, 0.0, 1.0), 1.6);
    float gndl = dot(gN, gL), gnh = max(dot(gN, normalize(gL + gV)), 0.0), gnv = max(dot(gN, gV), 0.0);
    float gfr = 0.06 + 0.94 * pow(1.0 - gnv, 4.0);
    float gfilm = pow(gnh, 26.0) * (0.3 + 0.7 * gb) * (0.3 + gfr);              // the mucus film: a broad wet lobe that rides the folds
    float gglint = pow(gnh, mix(120.0, 50.0, uGLs.z)) * gb * gb * (1.0 - 0.6 * uGLs.z);   // beads of slime: hard, broken, only where the film is thick
    float gcone = mix(uGLcone.z, 1.0, smoothstep(uGLcone.x, uGLcone.y, dot(-gL, uGLlampD)));   // her lamp is a beam: it carves a pool out of the dark
    vec3 glc = uGLlampC * gatt * step(0.0, gndl) * gcone;
    reflectedLight.directDiffuse += uGLk * uGLcone.w * material.diffuseColor * galb * glc * max(gndl, 0.0) * gcav;
    float gsheen = pow(1.0 - gnv, 3.0) * smoothstep(-0.05, 0.5, gndl) * (0.45 + 0.55 * gb);   // slick wherever the lamp grazes the folds
    // (round 17: the grazing sheen and the film were near white: down the tube, where the wall wraps her, they drew a pale glassy band
    // round her that read as a second, inner tube. Wet flesh under a warm lamp reflects warm: the broad terms take the flesh's red, and
    // the grazing term is cut back; only the hard glints stay pale)
    vec3 gwet = mix(vec3(1.0), vec3(1.0, 0.42, 0.36), 0.75);
    reflectedLight.directSpecular += uGLk * glc * (gwet * (uGLp.y * gfilm + 0.4 * uGLx.x * gsheen) + uGLp.z * gglint * (0.3 + 0.7 * gnv)) * mix(0.55, 1.0, gcav);
    reflectedLight.directSpecular *= mix(vec3(1.0), mix(vec3(1.0), vec3(1.0, 0.55, 0.5), 0.6), uGLk);   // (round 17b: every wall highlight warm, the glints too: the folded wall round her still drew a pale glassy lip, a second tube)
    float gter = smoothstep(-0.5, 0.0, gndl) * (1.0 - smoothstep(0.0, 0.45, gndl));      // light bleeding round the terminator, red
    float gback = smoothstep(0.0, -0.6, gndl);                                    // lit from behind (the far side of a fold, a wall between her lamp and the lens): through it
    reflectedLight.directDiffuse += uGLk * uGLs.x * uGLsss * uGLlampC * gatt * (0.5 * gter + 0.45 * gback * (0.5 + 0.5 * gthin)) * (0.3 + 0.7 * gcav);
  #ifdef GLOOK_VEIN
    float gvm = texture2D(uVein, vUv * uVeinRep).r;
    totalEmissiveRadiance += uGLk * uGLs.y * uGLglow * (gvm * (0.6 + 0.6 * uBeat) + 0.18 * gb * gthin) * (0.4 + 0.6 * gcav);
  #endif
  }
`;
function glPatch(sh) {
  if (!sh.fragmentShader.includes("#include <aomap_fragment>")) return;
  Object.assign(sh.uniforms, GLU);
  sh.fragmentShader = (sh.fragmentShader.includes("uniform sampler2D uVein;") ? "#define GLOOK_VEIN\n" : "")
    + "uniform float uGLk; uniform vec3 uGLamb; uniform vec4 uGLp; uniform vec4 uGLs; uniform vec3 uGLsss; uniform vec3 uGLglow; uniform vec3 uGLlampV; uniform vec3 uGLlampC; uniform float uGLlampR; uniform vec3 uGLlampD; uniform vec4 uGLcone; uniform vec3 uGLalb; uniform vec4 uGLx; uniform vec3 uGLkeyV; uniform vec3 uGLkeyC; uniform vec3 uGLrimV; uniform vec3 uGLrimC;\n"
    + sh.fragmentShader.replace("#include <aomap_fragment>", GL_FRAG + "#include <aomap_fragment>");
}
const GL_MATS = [gutMat, stomachMat, collarMat, bulbMat, tentMat, pitGroup.userData.funnel && pitGroup.userData.funnel.material].filter(Boolean);
if (GUTLOOK_ON) for (const m of GL_MATS) {
  const d = Object.getOwnPropertyDescriptor(m, "onBeforeCompile"), k = Object.getOwnPropertyDescriptor(m, "customProgramCacheKey");
  if (!d || !d.get || !k || !k.get) continue;                               // (every one of them is a chainShader material: fleshify)
  Object.defineProperty(m, "onBeforeCompile", { configurable: true, get: () => { const f = d.get(); return (sh, r) => { f(sh, r); glPatch(sh); }; }, set: d.set });
  Object.defineProperty(m, "customProgramCacheKey", { configurable: true, get: () => { const f = k.get(); return () => f() + "|gl"; }, set: k.set });
  m.needsUpdate = true;
}
/* the beats of real dark (0..1, pure in t): the choke's hold, the relief's gasping slack, the stomach's quiet, going under */
function glDark(t) {
  const win = (a, b, ra, rb) => sm(a, a + ra, t) * (1 - sm(b - rb, b, t));
  let d = 0.75 * win(T_CHOKE + 0.15, T_UNCHOKE + 0.35, 0.7, 0.6);
  d = Math.max(d, 0.45 * win(T_RELIEF + 0.2, T_SLAM + 0.05, 0.6, 0.35));
  d = Math.max(d, 0.6 * win(tsto(T_STAB, 0.9), T_CLENCH + 0.2, 0.9, 0.8));
  d = Math.max(d, 0.85 * win(T_STILL - 0.3, T_BLACK + 1, 1.4, 0.01));
  return clamp(d, 0, 1);
}
const GL_S = { lamp: new THREE.Color(), room: new THREE.Color(), acid: new THREE.Color(), poolC: null, poolE: null, slime: null, lampVis: false, _p: new V(), _d: new V(), _one: new V(1, 1, 1), _r: new V() };
GL_S.b1 = gutLight.color.clone(); GL_S.b2 = gutLight2.color.clone();
if (GUTLOOK_ON) { GL_S.lamp.set(GLM.lamp); GL_S.room.set(GLM.room); GL_S.acid.set(GLM.acid); GL_S.poolC = pool.material.color.clone(); GL_S.poolE = pool.material.emissive.clone(); }
/* per frame, after xrayFrame (17_game): the uniforms, the lights' colours, the acid, the post grade. xr: this frame's X-ray mode */
function gutLookFrame(t, xr) {
  if (!GUTLOOK_ON) return;
  const inside = escapeAt === null ? sm(T_IN - 0.25, T_GULP, t) * (1 - afterOut(t)) : 0;
  const k = inside, dark = glDark(t) * GLM.dark, xk = xr ? 1 : 0, ps1 = LOOK.ps1 ? 1 : 0;
  GLU.uGLk.value = k;
  const amb = lerp(GLM.amb * (1 - 0.85 * dark), 0.9, xk);                   // (the X-ray views: the walls seen from the earth keep their fill)
  GLU.uGLamb.value.set(lerp(GLM.ambT[0], 1, xk) * amb, lerp(GLM.ambT[1], 1, xk) * amb, lerp(GLM.ambT[2], 1, xk) * amb);
  GLU.uGLp.value.set(GLM.cav, GLM.film * (1 - 0.35 * ps1), GLM.glint, GLM.phong);
  GLU.uGLs.value.set(GLM.sss * 0.6, GLM.glow + GLM.glowD * dark, ps1, lerp(GLM.emis, 1, Math.max(0.5 * xk, HZ_ON ? Math.min(1, 1.5 * (HZ.glow || 0)) : 0)));   // (the earlier victims' glow through the wall, 07e, keeps its full strength)
  GLU.uGLalb.value.set(...GLM.alb).lerp(GL_S._one, xk * 0.5); GLU.uGLsss.value.setRGB(...GLM.sssC); GLU.uGLglow.value.setRGB(...GLM.glowC);
  if (V80.on) fleshU.uSlime.value = (LOOK.ps1 ? 0.75 : 1) * lerp(1, GLM.slime, k);   // the VHS slime coat (gel colours at grazing angles) mostly gives way to the sheen
  const G = post.uniforms.gutG; G.value.set(k * GLM.grade[0], GLM.grade[1] + 0.25 * dark, GLM.grade[2], GLM.grade[3]); post.uniforms.gutSh.value.setRGB(...GLM.shadow);
  if (k <= 0.001) { if (SEEKFIX && V80.on) gelRim.color.copy(GEL.mag); pool.material.color.copy(GL_S.poolC); pool.material.emissive.copy(GL_S.poolE); return; }
  // (the lights' colours are set from their style's base every frame, never from last frame's: pure in t)
  const b1 = V80.on ? GEL.gutL : V80.saved ? V80.saved.gutL : GL_S.b1, b2 = V80.on ? GEL.gutL2 : V80.saved ? V80.saved.gutL2 : GL_S.b2, hzg = HZ_ON ? 0.7 * Math.min(1, HZ.glow || 0) : 0;
  // the lights: her lamp warm (it was the gel's magenta under VHS), the chamber's light the wall's own red, the acid's up-light bile green
  const tube = t >= T_GULP && t < T_FALL;
  lampLight.intensity *= 1 - k;                                             // (the camp lantern, up on the surface, reached the funnel through the earth)
  if (V80.on) { gelRim.color.copy(GEL.mag).lerp(GL_S.rim || (GL_S.rim = new THREE.Color(GLM.rim)), k); gelRim.intensity *= lerp(1, GLM.rimK, k); }   // (the gel's magenta rim washed the walls)
  pitGlow.intensity *= lerp(1, GLM.pit, k); gutLight.decay = lerp(1.25, GLM.decay, k);   // (the pit's orange glow flooded the throat's funnel; her lamp falls off fast: the tube goes dark past it)
  if (tube) { gutLight.color.copy(b1).lerp(GL_S.lamp, k).lerp(HZ_LIGHTR, hzg); }
  else if (t >= T_FALL) {
    gutLight.color.copy(b1).lerp(GL_S.room, k).lerp(HZ_LIGHTR, hzg); gutLight.intensity *= lerp(1, GLM.roomK * (1 - 0.7 * dark), k);
    if (GLM.lampStomach && char.visible && t < T_EPI) {                   // ("lamp": her lamp is the chamber's only light)
      herLamp.visible = true; herLamp.updateMatrixWorld(true); herLamp.userData.lens.getWorldPosition(GL_S._p);
      gutLight.position.lerp(GL_S._p, sm(T_FALL, T_SPLASH, t)); gutLight.distance = lerp(gutLight.distance, 3.6, sm(T_FALL, T_SPLASH, t));
      gutLight.color.copy(GL_S.lamp); gutLight.intensity = 1.9 * (1 - sm(T_STILL, T_BLACK, t)) * (0.94 + 0.06 * Math.sin(t * 13) * Math.sin(t * 5.3)); }
  }
  gutLight2.color.copy(b2).lerp(GL_S.acid, k); gutLight2.intensity *= lerp(1, GLM.acidK, k);
  if (xk) gutLight.intensity = Math.max(gutLight.intensity, 0.6);
  // her lamp as a beam (in the tube, or in the stomach under "lamp"): the share `beam` of it is drawn by the walls' shader through a cone
  // along the lamp's lens axis; Phong's own point light keeps the rest (the spill round her, and every material that is not a wall)
  const tw = sm(T_GULP - 0.05, T_GULP + 0.35, gulpW(t)) * (1 - sm(T_FALL - 0.25, T_FALL + 0.15, t));   // (eased in and out of the tube: a switch here popped a frame)
  const beamOn = !xk ? GLM.beam * k * Math.max(tw, GLM.lampStomach ? sm(T_FALL - 0.25, T_FALL + 0.15, t) * (1 - sm(T_STILL, T_BLACK, t)) : 0) : 0;
  herLamp.updateMatrixWorld(true); GL_S._d.set(0, 0, 1).transformDirection(herLamp.matrixWorld).transformDirection(cam.matrixWorldInverse);
  GLU.uGLlampD.value.copy(GL_S._d); GLU.uGLcone.value.set(0.3, 0.82, beamOn > 0 ? 0.12 : 1, beamOn);
  // the lamp for the shader's own sheen (view space)
  GLU.uGLlampV.value.copy(gutLight.position).applyMatrix4(cam.matrixWorldInverse);
  // the lamp's diffuse is held down (lampK: a light at the lens lights the walls flat) while its wet sheen stays bright (specK): the walls are
  // dim, deep red under it, the mucus catching it hard. (In the stomach, the chamber's light: roomK as before.)
  const lk = lerp(1, GLM.lampK, k * tw), sk = lerp(1, GLM.specK, k * tw);
  GLU.uGLlampC.value.copy(gutLight.color).multiplyScalar(gutLight.intensity * sk);
  GLU.uGLcone.value.w = beamOn * lk / sk; GLU.uGLs.value.x /= lerp(2, sk, tw);   // (the beam's diffuse and the subsurface read the lamp's own strength, not the sheen's)
  // her, lit the same way (VHS style: its two gel lights are hers): the key from where the light is (her lamp in the tube, the chamber's
  // light, never from the lens), the wall's red as a rim from behind her, the hemisphere fill dropped so the side away from the light goes dark.
  // The walls take neither gel (subtracted in the shader) and their fill is put back (amb / hk), so only she changes.
  GLU.uGLkeyC.value.setRGB(0, 0, 0); GLU.uGLrimC.value.setRGB(0, 0, 0); GLU.uGLx.value.set(GLM.sheen, 0, 0, 0);
  if (V80.on && (!xk || (FACE20 && f20KeyW(t) > 0))) {   // (face20: in an X-ray section of a face close-up her gels stay on, so the lens-side key reaches her there too)
    R.spine.getWorldPosition(GL_S._p); const f2 = FACE20 && F20.un ? ((F20.un.two && Math.abs(t - F20.un.t) < 0.05) ? F20.fill : Math.abs(t - F20.bn.t) < 0.05 ? F20.fillB : 0) : 0, fk = FACE20 ? f20KeyW(t) : 0, hk = lerp(lerp(1, GLM.herFill, k), 1, Math.max(f2, 0.5 * fk));   // (face20: a soft fill on her in its second reaction lens, on from the cut to the cut: against the dark far wall her face sank)
    hemi.intensity *= hk; GLU.uGLamb.value.multiplyScalar(1 / hk);
    hemi.color.lerp(GL_S._hb || (GL_S._hb = new THREE.Color(0x9a2c26)), 0.6 * k); hemi.groundColor.lerp(GL_S._hg || (GL_S._hg = new THREE.Color(0x2a0c0c)), 0.6 * k);
    // (the key sits up and to one side of the lens, steady: hung on the wrist lamp itself it swung and stuttered across her every frame)
    GL_S._d.copy(GL_S._p).sub(cam.position); GL_S._d.y = 0; if (GL_S._d.lengthSq() < 1e-6) GL_S._d.set(1, 0, 0); GL_S._d.normalize();
    gelKick.position.copy(GL_S._p).addScaledVector(GL_S._d, -1.0).add(GL_S._r.set(GL_S._d.z, 0, -GL_S._d.x).multiplyScalar(1.3 * (1 - 1.6 * fk))).add(GL_S._up2 || (GL_S._up2 = new V(0, 1.1, 0)));
    gelKick.target.position.copy(GL_S._p); gelKick.target.updateMatrixWorld();
    gelKick.color.copy(t < T_FALL ? GL_S.lamp : GL_S.room).lerp(GL_S.lamp, t < T_FALL ? 0 : 0.4); gelKick.intensity = k * GLM.herKey * (1 + 0.5 * f2 + fk) * (1 - 0.5 * dark) * (1 - 0.6 * sm(T_STILL, T_BLACK, t));
    GL_S._d.copy(GL_S._p).sub(cam.position).normalize();
    gelRim.position.copy(GL_S._p).addScaledVector(GL_S._d, 1.6).add(GL_S._up || (GL_S._up = new V(0, 0.9, 0))); gelRim.target.position.copy(GL_S._p); gelRim.target.updateMatrixWorld();
    gelRim.color.set(GLM.rim); gelRim.intensity = lerp(gelRim.intensity, GLM.herRim, k);
    const dir = (L, out) => out.copy(L.position).sub(L.target.position).normalize().transformDirection(cam.matrixWorldInverse);
    dir(gelKick, GLU.uGLkeyV.value); GLU.uGLkeyC.value.copy(gelKick.color).multiplyScalar(gelKick.intensity);
    dir(gelRim, GLU.uGLrimV.value); GLU.uGLrimC.value.copy(gelRim.color).multiplyScalar(gelRim.intensity);
  }
  gutLight.intensity *= lk * (1 - beamOn);
  GLU.uGLlampR.value = Math.max(0.5, gutLight.distance || 8);
  // the acid: its own sickly colour and glow
  pool.material.color.copy(GL_S.poolC).lerp(GL_S._c || (GL_S._c = new THREE.Color(GLM.poolC)), k);
  pool.material.emissive.copy(GL_S.poolE).lerp(GL_S._e || (GL_S._e = new THREE.Color(GLM.poolE)), k).multiplyScalar(1 + 0.4 * dark);
}
