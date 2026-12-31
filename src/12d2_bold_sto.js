/* ---------- round 16 (session "b16s"): the bold stomach, its look (51-70 s) ----------
   Toggle BOLD_STO (12c; localStorage `snaptrap-bold-sto` = bold (default) | classic (v38.2 exactly: nothing here is patched and
   boldStoFrame returns at once); page button "Stomach look", a reload). 12c holds the tentacles' motion (thicker, slower, heavier, sunk
   back into the wall when idle); this chunk holds their skin, the acid and the chamber:
   - the tentacles: wet dark flesh, deep maroon to bruise purple on the back, a paler ribbed underside, small dark suckers, and a mucus
     film that catches the light at grazing angles (not the candy-pink, hard-highlit tubes they were);
   - the acid: deep translucent bile. Looked into, it is murky dark olive and swallows what is under it; only its surface (fresnel), its
     meniscus (where it climbs the wall, and a collar round her where she breaks it) and its foam glow sickly. A drifting scum of foam
     and small bubbles; from under it, murk lit through the surface. Its bubbles' domes murkier to match;
   - the chamber: shape and depth. Creases darkened, the crests of the ribs carved by a dim back rim from the cardia end and the undersides
     of the folds near the acid catching its glow from below, and the far walls falling off into a dark red haze (by distance from the
     lens), so the wall reads as a mass round her, not red noise. Off in the X-ray views (the cutaways stay as they were).
   Everything is a lerp by uBSk (0 outside the stomach); per frame it is a pure function of t (boldStoFrame, 17_game after gutLookFrame). */
const BSU = { uBSk: { value: 0 }, uBSkA: { value: 0 }, uBSt: { value: 0 }, uBSpy: { value: 0 }, uBSdeep: { value: new THREE.Color(0x060502) }, uBSglow: { value: new THREE.Color(0x6a8a12) },
  uBSfoam: { value: new THREE.Color(0x2a2410) }, uBSa: { value: new THREE.Vector2(0.9, 0.99) }, uBSher: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uBSupV: { value: new V(0, 1, 0) }, uBSrimV: { value: new V(0, 1, 0) }, uBSrimC: { value: new THREE.Color(0) }, uBSacidC: { value: new THREE.Color(0) },
  uBShaze: { value: new THREE.Vector3(0.7, 3.0, 0.7) }, uBShazeC: { value: new THREE.Color(0x090103) }, uBStent: { value: new THREE.Vector4(0, 0, 0, 0) }, uBSwarm: { value: 0 }, uBSw20: { value: 1 }, uBSab: { value: 1 } };   // (uBSwarm: 12dx, the pool creature beat: the chamber's crimson light glints amber off the acid, not pink)
const BS_NOISE = `
float bsH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bsN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(bsH(i), bsH(i + vec2(1.0, 0.0)), f.x), mix(bsH(i + vec2(0.0, 1.0)), bsH(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const BS_OUT = "gl_FragColor = vec4( outgoingLight, diffuseColor.a );";
/* the acid */
const BS_ACID = `
  if (uBSkA > 0.001) {
    vec3 bN = normal, bV = normalize(vViewPosition);
    float bnv = clamp(abs(dot(bN, bV)), 0.0, 1.0), bfr = 0.03 + 0.97 * pow(1.0 - bnv, 5.0);
    vec2 bq = vBsW.xz; float bt = uBSt;
    float n1 = bsN(bq * 7.0 + vec2(0.09, 0.05) * bt), n2 = bsN(bq * 19.0 - vec2(0.13, -0.08) * bt), n3 = bsN(bq * 43.0 + vec2(0.3, 0.21) * bt);
    float rr = 0.0;
  #ifdef USE_UV
    rr = length(vUv - 0.5) * 2.0;
  #endif
    float men = smoothstep(0.93, 0.995, rr);                                        // where it climbs the wall
    float hd = 9.0;
    for (int i = 0; i < 12; i++) { vec4 c = uBSher[i]; if (c.z > 0.0) hd = min(hd, length(bq - c.xy) - c.z); }
    float hm = (1.0 - smoothstep(0.0, 0.075, hd)) * smoothstep(-0.03, 0.0, hd);    // a collar round her where she breaks the surface
    float edge = max(0.7 * men, hm);
    float scum = smoothstep(0.6, 0.92, 0.55 * n1 + 0.35 * n2 + 0.1 * n3);
    float foam = clamp(0.3 * scum * (0.4 + 0.6 * edge) + edge * smoothstep(0.3, 0.75, 0.6 * n2 + 0.4 * n3 + 0.2), 0.0, 1.0);
    float bub = smoothstep(0.82, 0.87, n3) * smoothstep(0.4, 0.7, n1) * (0.35 + 0.65 * edge);
    vec3 deep = uBSdeep * (0.7 + 0.6 * n1);
    vec3 col = deep + uBSglow * (0.05 * bfr + 0.6 * edge * (0.55 + 0.45 * n2)) + reflectedLight.directSpecular * (0.25 + 0.6 * bfr) * (0.3 + 0.7 * edge);   // (round 16b: the glow only at its edges; a lit plane from near it otherwise)
    col = mix(col, uBSfoam * (0.5 + 0.5 * n2) + 0.3 * reflectedLight.directSpecular, 0.85 * foam) + uBSglow * bub * 0.7;
    float ba = max(max(mix(uBSa.x, uBSa.y, bfr), 0.95 * foam), 0.92 * edge);
  #ifdef BS_AMBER
    {   if (uBSwarm > 0.0) reflectedLight.directSpecular = mix(reflectedLight.directSpecular, vec3(0.5, 0.3, 0.08) * dot(reflectedLight.directSpecular, vec3(0.4, 0.4, 0.2)), uBSwarm);
        // (r18d batch 5, acid18, mix only: the flesh-lab acid: thick bile amber, glossy, its thickness varying in slow drifting pools; it
        //  catches the light (a strong specular and the red chamber in its fresnel); no scum dots or bubble specks, no lime; a soft amber meniscus)
      float th = bsN(bq * 2.2 + vec2(0.03, -0.02) * bt) * 0.6 + n1 * 0.4;
      vec3 amb = mix(vec3(0.022, 0.009, 0.002), vec3(0.11, 0.055, 0.01), smoothstep(0.3, 0.9, th));
      float rip = bsN(bq * 5.0 - vec2(0.05, 0.02) * bt) * 0.6 + n2 * 0.4, glint = smoothstep(0.58, 0.8, rip);
      col = amb + vec3(0.26, 0.04, 0.03) * bfr * 0.5 + reflectedLight.directSpecular * (0.12 + 0.55 * bfr) * (0.2 + 1.3 * glint)
          + vec3(0.5, 0.3, 0.08) * glint * bfr * 0.18 + vec3(0.36, 0.2, 0.045) * edge * (0.3 + 0.3 * n2);
      ba = max(mix(uBSa.x, uBSa.y, bfr), 0.9 * edge);
    }
  #endif
    if (!gl_FrontFacing) { col = deep * 0.18 + uBSglow * (0.004 + 0.02 * pow(bnv, 4.0)) * (0.6 + 0.4 * n1) + uBSglow * 0.12 * hm; ba = 0.985; }   // from under it: murk (the stomach's exposure made 0.6x deep a lit green ceiling), a glow only round her   // from under it: murk, lit through the surface
    outgoingLight = mix(outgoingLight, col, uBSkA); diffuseColor.a = mix(diffuseColor.a, ba, uBSkA);${typeof SPEW21_LS !== "undefined" && SPEW21_LS ? "\n    outgoingLight.g = min(outgoingLight.g, outgoingLight.r * 0.3); outgoingLight.b = min(outgoingLight.b, outgoingLight.r * 0.08);   // (spew21: on screen the amber read mustard, green/red 0.71 after the display encoding; held to 0.58)" : ""}
  }
`;
/* the chamber (before the aomap: after 12d1's wet look) and its haze (on the way out) */
const BS_WALL = `
  if (uBSk > 0.001) {
    float bc = 1.0;
  #ifdef USE_COLOR
    bc = clamp(dot(vColor, vec3(0.3333)), 0.0, 1.6);
  #endif
    float bcrest = smoothstep(0.92, 1.3, bc), bcrease = 1.0 - smoothstep(0.45, 0.95, bc);
    vec3 bN = normal, bV = normalize(vViewPosition);
    float brim = pow(1.0 - max(dot(bN, bV), 0.0), 1.6) * 0.55;   // (round 16c: softer and wider; at 2.2 the crests' outline stood out as bright vertical blades, 64.2-64.8)
    float bback = brim * (0.2 + 0.8 * bcrest) * smoothstep(-0.3, 0.6, dot(bN, uBSrimV));                       // the ribs' crests outlined from the cardia end
    float bacid = smoothstep(0.05, -0.8, dot(bN, uBSupV)) * exp(-max(vFlW.y - uBSpy, 0.0) * 2.4) * step(uBSpy - 0.04, vFlW.y);   // the folds' undersides over the acid
    totalEmissiveRadiance += uBSk * (uBSrimC * bback + uBSacidC * bacid * (0.45 + 0.55 * bcrest));
    reflectedLight.indirectDiffuse *= mix(1.0, mix(1.0, 0.35, bcrease), uBSk);
    reflectedLight.directDiffuse *= mix(1.0, mix(1.0, 0.6, bcrease), uBSk);
  }
`;
const BS_HAZE = `
  if (uBSk > 0.001) { float bh = smoothstep(uBShaze.x, uBShaze.y, length(vViewPosition)) * uBShaze.z; gl_FragColor.rgb = mix(gl_FragColor.rgb, uBShazeC, bh * uBSk); }
  if (uBSk > 0.001) { float bdep = max(uBSpy - vFlW.y, 0.0), bsub = 1.0 - exp(-bdep * 9.0);   // (round 16b) under the acid: the floor in deep bile, not lit green (the X-ray cutaways look down through it)
    // (round 16c) a depth falloff: just under the surface the wall is still there, tinted olive; by ~0.3 m down it is lost in the bile
    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.3, 0.27, 0.1) * (1.0 - 0.6 * bsub) + uBSdeep * 2.0, (0.35 + 0.6 * bsub) * step(0.002, bdep) * uBSk); }
`;
const BS_TENT = `
  { float bf = 0.15;                                                                // (lead: PS1's Lambert tentacles have no normal / vViewPosition here; the shader failed to compile and they were not drawn)
  #if defined(PHONG) || defined(STANDARD) || defined(TOON)
    vec3 bN = normal, bV = normalize(vViewPosition); bf = pow(1.0 - max(dot(bN, bV), 0.0), 3.0);
  #endif
    reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(0.44, 0.38, 0.36), uBSk); reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.3, 0.22, 0.2), uBSk);   // dark flesh: the gels and the pink fill do not wash it out
    totalEmissiveRadiance += uBStent.rgb * bf;                                       // the mucus film at grazing angles
    reflectedLight.directSpecular *= 1.0 + uBStent.w * bf; }
`;
/* round 20 (wear20, WEAR20 (11d); off: not compiled): the acid moves like a thick fluid. Its shading normal carries slow heavy swells and
   slow rings going out from where she stands in it (analytic slopes: no texture slides, no new geometry), so the chamber's red and the back
   light roll over it slowly; darker, clearer pools between; and rafts of scum that gather round her legs and along the wall. No dots. */
const BS_W20 = `
  #ifdef BS_W20
    { vec2 d1 = vec2(0.8, 0.6), d2 = vec2(-0.5, 0.866), d3 = vec2(0.31, -0.95);
      vec2 g = 0.9 * d1 * cos(dot(bq, d1) * 7.0 - bt * 0.8) + 0.7 * d2 * cos(dot(bq, d2) * 11.0 + bt * 0.62) + 0.45 * d3 * cos(dot(bq, d3) * 17.0 - bt * 1.05);
      g += w20dir * cos(hd * 34.0 - bt * 2.3) * exp(-max(hd, 0.0) * 3.2) * 2.4 * step(0.0, hd);
      vec3 wN = normalize(mix(bN, uBSupV, 0.85) + (viewMatrix * vec4(g.x, 0.0, g.y, 0.0)).xyz * 0.1), wR = reflect(-bV, wN);   // (qa19 #43: the mesh's own coarse normals lit whole hexagons of faces as flat bright plates wherever the surface was dimpled; the shading normal is the level surface plus the swells, a little of the mesh's)
      float wnv = clamp(abs(dot(wN, bV)), 0.0, 1.0), wfr = 0.03 + 0.97 * pow(1.0 - wnv, 5.0);
      float th = bsN(bq * 2.2 + vec2(0.03, -0.02) * bt) * 0.6 + n1 * 0.4;
      vec3 amb = mix(vec3(0.02, 0.008, 0.002), vec3(0.12, 0.058, 0.011), smoothstep(0.3, 0.9, th));
      float sp = pow(max(dot(wR, uBSrimV), 0.0), 48.0) + 0.1 * pow(max(dot(wR, uBSupV), 0.0), 26.0);
      float raft = smoothstep(0.52, 0.8, bsN(bq * 8.0 + 0.012 * g + vec2(0.012, 0.017) * bt) * 0.7 + 0.3 * n2) * (0.2 + 0.8 * max(men, 1.0 - smoothstep(0.0, 0.3, hd)));
      col = amb + vec3(0.3, 0.05, 0.035) * wfr * 0.55 + vec3(0.5, 0.27, 0.075) * sp * 0.42 * uBSw20 + min(reflectedLight.directSpecular, vec3(0.5)) * (0.03 + 0.12 * wfr) * uBSw20 + vec3(0.36, 0.2, 0.045) * edge * (0.3 + 0.3 * n2);
      col = mix(col, vec3(0.2, 0.15, 0.075) * (0.65 + 0.6 * n1), 0.55 * raft);
      float wm = (1.0 - smoothstep(0.0, 0.15, hd)) * step(0.0, hd);   // (qa19 #43) a wet meniscus and a blend band round each part of her that breaks the surface
      col = mix(col, vec3(0.16, 0.095, 0.028) * (0.8 + 0.4 * n2), 0.55 * wm);
      ba = max(max(max(mix(uBSa.x, uBSa.y, wfr), 0.9 * edge), 0.7 * raft), 0.97 * wm);
    }
  #endif
`;
const BS_ACID20 = BS_ACID.replace("float hd = 9.0;", "float hd = 9.0; vec2 w20dir = vec2(0.0);")
  .replace("if (c.z > 0.0) hd = min(hd, length(bq - c.xy) - c.z); }", "if (c.z > 0.0) { float w20d = length(bq - c.xy) - c.z; if (w20d < hd) { hd = w20d; w20dir = (bq - c.xy) / max(length(bq - c.xy), 1e-4); } } }")
  .replace("    if (!gl_FrontFacing) {", BS_W20 + "    if (!gl_FrontFacing) {")
  .replace("ba = 0.985; }", `ba = 0.985;
  #ifdef BS_W20
      { float wu = bnv * bnv;   // (qa19 #43, "Under": from below the surface was an opaque black band across the top of the frame. It is a dim amber ceiling: the chamber's light comes down through it, most where the lens looks straight up, and its swells show)
        col = vec3(0.13, 0.058, 0.012) * (0.35 + 0.9 * wu) * (0.75 + 0.5 * n1) + vec3(0.16, 0.022, 0.014) * wu * wu + uBSglow * 0.12 * hm; ba = mix(0.94, 0.78, wu); }
  #endif
    }`);
const W20_FLOT_SEEN = new Set();
function w20Flot(m, fade) { const mt = m.material; if (!mt || Array.isArray(mt) || W20_FLOT_SEEN.has(mt) || !(mt.isMeshLambertMaterial || mt.isMeshPhongMaterial)) return; W20_FLOT_SEEN.add(mt);
      chainShader(mt, "w20flot", (sh) => { sh.uniforms.uBSpy = BSU.uBSpy; sh.uniforms.uBSab = fade;
        sh.vertexShader = "varying float vW20y;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  vW20y = (modelMatrix * vec4(transformed, 1.0)).y;");
        sh.fragmentShader = "varying float vW20y; uniform float uBSpy; uniform float uBSab;\n" + sh.fragmentShader.replace("#include <dithering_fragment>",
          "{ float w20h = vW20y - uBSpy; gl_FragColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.66, 0.4), 0.85) * (1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.035, w20h)));\n    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.075, 0.04, 0.011), 0.94 * (1.0 - exp(-max(-w20h, 0.0) * 14.0)) * uBSab); }\n  #include <dithering_fragment>"); });
      mt.needsUpdate = true; }
const BS_HEAD = (WEAR20 ? "uniform float uBSw20; " : "") + "uniform float uBSk; uniform float uBSkA; uniform float uBSt; uniform float uBSpy; uniform vec3 uBSdeep; uniform vec3 uBSglow; uniform vec3 uBSfoam; uniform vec2 uBSa; uniform vec4 uBSher[12]; uniform vec3 uBSupV; uniform vec3 uBSrimV; uniform vec3 uBSrimC; uniform vec3 uBSacidC; uniform vec3 uBShaze; uniform vec3 uBShazeC; uniform vec4 uBStent; uniform float uBSwarm;\n";
const NK_SMEAR = (() => { try { return localStorage.getItem("snaptrap-nk-smear") !== "off"; } catch (e) { return true; } })();
const bsWrap = (m, key, patch) => {                                           // wrap a chainShader material's composed hook (as 12d1 / 15b do)
  const d = Object.getOwnPropertyDescriptor(m, "onBeforeCompile"), k = Object.getOwnPropertyDescriptor(m, "customProgramCacheKey");
  if (!d || !d.get || !k || !k.get) { chainShader(m, key, patch); m.needsUpdate = true; return; }
  Object.defineProperty(m, "onBeforeCompile", { configurable: true, get: () => { const f = d.get(); return (sh, r) => { f(sh, r); patch(sh); }; }, set: d.set });
  Object.defineProperty(m, "customProgramCacheKey", { configurable: true, get: () => { const f = k.get(); return () => f() + "|" + key; }, set: k.set });
  m.needsUpdate = true;
};
if (BOLD_STO) {
  // the acid (a plain material until now: 15b's X-ray hook chains over this one)
  chainShader(pool.material, "bsacid", (sh) => {
    if (!sh.fragmentShader.includes(BS_OUT)) return;
    Object.assign(sh.uniforms, BSU);
    sh.vertexShader = "varying vec3 vBsW;\n" + sh.vertexShader.replace("#include <project_vertex>", "vBsW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>");
    sh.fragmentShader = (SPW_AMBER ? "#define BS_AMBER\n" : "") + (WEAR20 && SPW_AMBER ? "#define BS_W20\n" : "") + "varying vec3 vBsW;\n" + BS_HEAD + BS_NOISE + sh.fragmentShader.replace(BS_OUT, (WEAR20 ? BS_ACID20 : BS_ACID) + BS_OUT);   // (BS_AMBER: acid18 batch 5, mix only)
  });
  pool.material.needsUpdate = true;
  domes.material.color.set(SPW_AMBER ? 0x40301a : 0x3c4214); domes.material.emissive.set(SPW_AMBER ? 0x080400 : 0x060800); domes.material.opacity = 0.5;   // (its bubbles: murky, not pale lamps)
  if (WEAR20) {   // (round 20, wear20, qa19 #43: the bubbles read as tan caps and flat discs. A bubble is a thin film: clear in the middle, the acid seen through it, its rim catching the light)
    domes.material.specular.set(0x6a5030); domes.material.shininess = 90; domes.material.opacity = 1;
    domes.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("gl_FragColor = vec4( outgoingLight, diffuseColor.a );",
      "float w20f = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); gl_FragColor = vec4(outgoingLight * (0.3 + 0.7 * w20f) + vec3(0.34, 0.19, 0.055) * w20f * 0.55, mix(0.14, 0.85, w20f));"); };
    domes.material.customProgramCacheKey = () => "w20dome"; domes.material.needsUpdate = true; }
  if (WEAR20) {   // (round 20, wear20: what the pool has kept (the last camper's bones, boot, canteen, hat) and, later, her bones were clean pale capsules and a grey ball riding on the acid. They are stained amber, wet and dark at the line, and what is under the surface is lost in it (seen from above))
    bones.traverse((m) => { if (m.isMesh) w20Flot(m, { value: 0 }); });   // (her own bones, "Later": stained, but all of them seen: that shot is what is left of her)
  }
  // the chamber
  bsWrap(stomachMat, "bswall", (sh) => {
    if (!sh.fragmentShader.includes("#include <aomap_fragment>") || !sh.fragmentShader.includes("vFlW")) return;
    Object.assign(sh.uniforms, BSU);
    sh.fragmentShader = BS_HEAD + sh.fragmentShader.replace("#include <aomap_fragment>", BS_WALL + "#include <aomap_fragment>").replace(BS_OUT, BS_OUT + BS_HAZE);
  });
  /* (parent, the user's note 8, 72.19 s: "these parts of the wall are randomly spiky for some reason?"; localStorage snaptrap-nk-smear = on (default) | off)
     where the chamber's wall is drawn out long (its neck, up to the gullet's end) its pattern was drawn out with it, into pale streaks: spikes.
     Where the wall is stretched one way far more than the other, its pale marks are held down to the dark of the flesh round them */
  if (NK_SMEAR) bsWrap(stomachMat, "nksmear", (sh) => { if (!sh.fragmentShader.includes("#include <dithering_fragment>")) return;
    sh.vertexShader = "varying vec3 vNkW;\n" + sh.vertexShader.replace(/}\s*$/, "  vNkW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n}");
    sh.fragmentShader = "varying vec3 vNkW;\n" + sh.fragmentShader.replace("#include <dithering_fragment>", `{ vec3 wx = dFdx(vNkW), wy = dFdy(vNkW); vec2 ux = dFdx(vUv), uy = dFdy(vUv);
    float g11 = dot(wx, wx), g12 = dot(wx, wy), g22 = dot(wy, wy), dt = max(1e-14, g11 * g22 - g12 * g12); vec2 a = (ux * g22 - uy * g12) / dt, b = (uy * g11 - ux * g12) / dt;
    float m11 = a.x * ux.x + b.x * uy.x, m12 = a.x * ux.y + b.x * uy.y, m22 = a.y * ux.y + b.y * uy.y, tr = 0.5 * (m11 + m22), dd = sqrt(max(0.0, tr * tr - (m11 * m22 - m12 * m12)));
    float lo = sqrt(max(0.0, tr - dd)), hi = sqrt(tr + dd);
    float nk = max(1.0 - smoothstep(0.05, 0.17, lo), smoothstep(0.66, 0.78, vUv.y)); gl_FragColor.rgb = mix(gl_FragColor.rgb, min(gl_FragColor.rgb, vec3(0.075, 0.013, 0.016)), nk); }
  #include <dithering_fragment>`); });
  // the tentacles: wet dark flesh. u: round the tentacle, the underside in the middle; v: along it (12c's uvs)
  const ps1 = TN_PS1, tex = canvasTex(ps1 ? 32 : 128, ps1 ? 64 : 256, (g, w, h) => {
    const r = rnd(1977), back = [30, 6, 8], bruise = [32, 8, 14], flank = [62, 16, 14], belly = [88, 52, 40];
    for (let x = 0; x < w; x++) { const d = Math.abs((x + 0.5) / w - 0.5) * 2, u = sm(0.22, 0.55, d), q = sm(0.55, 1, d), c = [0, 1, 2].map((i) => Math.round(lerp(lerp(belly[i], flank[i], u), lerp(back[i], bruise[i], 0.5 + 0.5 * Math.sin(x * 0.21)), q)));
      g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(x, 0, 1, h); }
    for (let i = 0; i < (ps1 ? 30 : 240); i++) {                                    // bruising and veins on the back and flanks
      const side = r() < 0.5 ? 0 : 1, x = (side ? 0.66 + 0.34 * r() : 0.34 * r()) * w, y = r() * h, rr = (0.01 + 0.035 * r()) * w * (ps1 ? 2 : 1);
      g.fillStyle = r() < 0.6 ? "rgba(24,4,16,0.55)" : r() < 0.7 ? "rgba(70,24,72,0.45)" : "rgba(120,44,58,0.4)"; tileBlot(g, w, h, x, y, rr, rr * (0.5 + 1.2 * r()), r() * 3);
    }
    const ribs = ps1 ? 8 : 22;
    for (let k = 0; k < ribs; k++) {                                             // the ribbed underside: muscle bands across the belly
      const y = (k + 0.5) / ribs * h, hh = Math.max(1, h / 90);
      g.fillStyle = "rgba(40,10,22,0.55)"; g.fillRect(w * 0.26, Math.round(y), w * 0.48, hh);
      g.fillStyle = "rgba(196,150,150,0.35)"; g.fillRect(w * 0.28, Math.round(y) + hh, w * 0.44, hh);
    }
    for (let k = 0; k < 6; k++) for (const sx of [0.42, 0.58]) {                  // small dark suckers, a dull rim
      const x = sx * w, y = (k + (sx < 0.5 ? 0 : 0.5)) / 6 * h, rr = w * 0.05;
      g.fillStyle = "rgba(170,120,124,0.9)"; tileBlot(g, w, h, x, y, rr, rr * 1.1, 0); g.fillStyle = "#3a1020"; tileBlot(g, w, h, x, y, rr * 0.6, rr * 0.66, 0); g.fillStyle = "#12040a"; tileBlot(g, w, h, x, y, rr * 0.28, rr * 0.3, 0);
    }
  });
  if (ps1) { tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.anisotropy = 1; }
  tnMat.map = tex; tnMat.color.set(0x6e4a42); tnMat.emissive.set(0x050100);
  if (tnMat.specular) { tnMat.specular.set(0x3e3430); tnMat.shininess = 48; }        // a soft wet lobe, not a hard plastic glint
  chainShader(tnMat, "bstent", (sh) => { if (!sh.fragmentShader.includes("#include <aomap_fragment>")) return; Object.assign(sh.uniforms, BSU);
    sh.fragmentShader = BS_HEAD + sh.fragmentShader.replace("#include <aomap_fragment>", BS_TENT + "#include <aomap_fragment>"); });
  tnMat.needsUpdate = true;
  if (tnSuckers) { const m = tnSuckers.material; m.color.set(0x3a2018); m.emissive.set(0x040100); m.specular.set(0x30281f); m.shininess = 50; }
  if (typeof TN_PITH === "undefined" || !TN_PITH) { tnPithMat.color.set(0xb8a874); tnPithMat.emissive.set(0x1a1608); }   // (sph18 r20: not with snaptrap-tentpith, dark wet flesh)
}
/* per frame (17_game, after gutLookFrame): pure in t */
const BS_S = { up: new V(), rim: new V(), a: new V(), b: new V(), circ: [] };
function boldStoFrame(t, xr) {
  if (!BOLD_STO) return;
  gush.material.opacity = 0.5;                                                  // (the spit-back's gush, 12d (after this chunk): less of a green firework)
  const k = escapeAt === null && stomach.visible ? sm(T_FALL - 0.6, T_FALL, t) * (1 - afterOut(t)) : 0;
  // (sph18d: the acid's own weight: under slam the exit's section shots look down on it from T_EXIT, 3-4 s before the drop, and without
  //  this it was 12d1's bare lime; the chamber's look still waits for the drop)
  const kA = Math.max(k, EXIT_X > 0 && escapeAt === null && stomach.visible ? sm(T_EXIT - 0.6, T_EXIT, t) * (1 - afterOut(t)) : 0);
  BSU.uBSk.value = k; BSU.uBSkA.value = kA;
  if (kA <= 0.001) { if (typeof strandMesh !== "undefined" && strandMesh && Array.isArray(strandMesh.material)) for (const m of strandMesh.material) if (m.userData.bs) { m.color.copy(m.userData.bs.c); m.emissive.copy(m.userData.bs.e); } return; }
  const dark = typeof glDark === "function" && GUTLOOK_ON ? glDark(t) : 0, py = poolYAt(t), xk = xr ? 1 : 0;
  if (WEAR20) BSU.uBSab.value = cam.position.y > py ? 1 : 0;
  if (WEAR20) domes.material.visible = cam.position.y > py;   // (from under the acid a bubble on it is not a dome over her head: not drawn; qa19 #43)
  BSU.uBSt.value = t; BSU.uBSpy.value = py; BSU.uBSw20.value = t >= T_EPI ? 0 : 1;   // (qa19 #44: in the flooded chamber the low lens saw the back light's path on the swells as a blurred pillar standing in the pool; no glint there, from the cut)
  BS_S.up.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); BSU.uBSupV.value.copy(BS_S.up);
  BS_S.rim.copy(away).multiplyScalar(-1).setY(0.7).normalize().transformDirection(cam.matrixWorldInverse); BSU.uBSrimV.value.copy(BS_S.rim);
  const lit = 1 - 0.7 * dark;
  BSU.uBSrimC.value.setRGB(0.3, 0.075, 0.06).multiplyScalar(lit * (1 - 0.6 * xk));
  BSU.uBSacidC.value.setRGB(0.15, SPW_AMBER ? 0.1 : 0.13, 0.02).multiplyScalar((0.55 + 0.45 * lit) * (1 - 0.6 * xk));
  gutLight2.intensity *= 1 - 0.55 * k;   // (round 16 b16s: the acid's yellow up-light, edge-on along the clenched folds, drew a fan of bright yellow blades round her (59.5-60.0): the folds' undersides keep uBSacidC's glow)
  BSU.uBSglow.value.setRGB(0.44, SPW_AMBER ? 0.28 : 0.38, 0.05).multiplyScalar(0.75 + 0.25 * lit);
  BSU.uBShaze.value.set(0.6, 2.8, 0.8 * (1 - xk));
  BSU.uBStent.value.set(0.04 * lit, 0.018 * lit, 0.012 * lit, 0.9);
  // the mucus strands in the chamber: dim and dark, not pink wire
  if (typeof strandMesh !== "undefined" && strandMesh && Array.isArray(strandMesh.material)) for (const m of strandMesh.material) {
    if (!m.userData.bs) m.userData.bs = { c: m.color.clone(), e: m.emissive.clone() };
    m.color.copy(m.userData.bs.c).multiplyScalar(1 - 0.55 * k); m.emissive.copy(m.userData.bs.e).multiplyScalar(1 - 0.7 * k); }
  // where she breaks the surface: each capsule of her proxy cut by the acid's plane, as a circle (x, z, r)
  const H = BSU.uBSher.value; let n = 0;
  if (char.visible && BP.n && BP.a) {
    const C = BS_S.circ; C.length = 0;
    for (let i = 0; i < BP.n; i++) { const o = i * 3, ay = BP.a[o + 1], by = BP.b[o + 1], r = BP.r[i];
      let x, z, rr;
      if ((ay - py) * (by - py) <= 0 && Math.abs(by - ay) > 1e-5) { const f = (py - ay) / (by - ay); x = lerp(BP.a[o], BP.b[o], f); z = lerp(BP.a[o + 2], BP.b[o + 2], f); rr = r; }
      else { const lo = Math.abs(ay - py) < Math.abs(by - py) ? 0 : 1, y = lo ? by : ay, dy = Math.abs(y - py); if (dy >= r) continue;
        x = lo ? BP.b[o] : BP.a[o]; z = lo ? BP.b[o + 2] : BP.a[o + 2]; rr = Math.sqrt(r * r - dy * dy); }
      C.push([x, z, rr * 0.92]); }
    C.sort((p, q) => q[2] - p[2]);
    for (; n < Math.min(12, C.length); n++) H[n].set(C[n][0], C[n][1], C[n][2], 1);
  }
  if (WEAR20) wear20Pool(t, py, H, n);   // (round 20, wear20: the surface for her shader's waterline, and the steam off it; 11d)
  for (; n < 12; n++) H[n].set(0, 0, 0, 0);
}
try { window.__bsu = BSU; } catch (e) {}   // (debug: the bold stomach's uniforms)
/* (round 16 b16s, bold) the flotsam's hard shapes read as spikes and shards on the acid (pale boxes at 59.7, 60.9, 65.3-66.0): the boot
   (a box) becomes a rounded lump of its size, the bones (six-sided cylinders) rounded capsules, the canteen (a disc, a pale rectangle edge-on) a flat round flask, the boot and
   the canteen darker. Same sizes, materials and
   places (12a herds them by their bounding spheres, measured on first use, after this) */
if (BOLD_STO) {
  const capsule = (r0, r1, h, seg) => { const pts = [], r = Math.max(r0, r1), n = 5;
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r1, -h / 2 + Math.sin(a) * r1 + r1)); }
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r0, h / 2 - r0 + Math.sin(a) * r0)); }
    if (h < 2 * r) return new THREE.SphereGeometry(r, seg, 6);
    return new THREE.LatheGeometry(pts, seg); };
  for (const m of gutStuff.children) { if (m === pool || !m.geometry) continue; const g = m.geometry, P = g.parameters || {};
    if (g.type === "BoxGeometry") { const ng = new THREE.SphereGeometry(0.5, 14, 10); ng.scale(P.width, P.height, P.depth); m.geometry = ng; g.dispose(); }
    else if (g.type === "CylinderGeometry" && P.radiusBottom < 0.03) { m.geometry = capsule(P.radiusTop, P.radiusBottom, P.height, 10); g.dispose(); }
    else if (g.type === "CylinderGeometry") { const ng = new THREE.SphereGeometry(1, 20, 12); ng.scale(P.radiusBottom, P.height / 2, P.radiusBottom); m.geometry = ng; g.dispose(); }   // (the canteen: a flat round flask, not a disc edge-on)
    if (m.material && m.material.color && (g.type === "BoxGeometry" || (g.type === "CylinderGeometry" && P.radiusBottom >= 0.03))) { m.material = m.material.clone(); m.material.color.multiplyScalar(0.45); } }   // (and darker: the chamber's lamp lit the boot and the canteen pale as paper)
  if (WEAR20) for (const m of gutStuff.children) if (m !== pool) m.traverse((c) => { if (c.isMesh) w20Flot(c, BSU.uBSab); });   // (after the boot's and the canteen's own materials are made)
}
