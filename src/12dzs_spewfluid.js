/* ---------- round 21 (session "spew21"): the fluid of the everter sequence's three spews ----------
   Toggle SPEW21 (localStorage `snaptrap-spew21` = on (default) | off = the film exactly as before: nothing here is built or drawn, and the
   three one-line guards in 12dz are false). Needs the 12dy heads (SPHD) and the everter sequence (EVS_ON).
   What it draws, for the three gushes of the sequence only (found by their lips-part time T_EVS0 + EVS.aSpew / bSpew / deluge); 12dz's own
   thin stream, crown, drops and film runs for those three are skipped (spew21Owns):
   - A (S1), the direct hit: a thick pressurised rope from its mouth on a ballistic arc onto her left shoulder (the top and back of it, a
     point fixed to her body: never her face or front), 1.3 s with a surge at the start and a sputtering tail, then a few gobbets. Where it
     lands: a standing crown of thrown fluid (a closed shell, lobed, leaning the way the stream was going), streaks thrown off it, runnels
     that sheet down the outside of her arm and her back over her proxy (flattened, a bead at the head) and drip off where they leave her.
   - B (S2): the same rope, thinner, onto the wall beside her head on its own side; a crown on the wall, a fan of streaks thrown from it
     onto her near shoulder and her hair, runs down the wall into the pool, short runnels on that shoulder.
   - the deluge (S4, the sphincter overhead): a heavy ropey column that falls onto her hunched upper back and the wall behind her, a skirt
     of fluid thrown out round where it lands and falling to the pool (flattened against the wall), wide sheets down the wall, runnels over
     her shoulders and arms, splash crowns on the pool; 1.9 s, then heavy slugs.
   Everything is a mesh rewritten per frame (12dy's Surf with its acid material, so the colour, gloss and PS1 look are the film's), or an
   instance stretched at least 3:1 along its velocity (no round dots, no sprites). Pure in t (and this frame's mouths, her proxy, the wall).
   For the others: spew21LandAt(t) (wear20: where fluid is landing on the pool), spew21HitsAt() (wear20: rows like SPR_HITS),
   spew21Impacts() (end20: when and how hard each lands on her). Debug: window.__spew21. ---------- */
const SPEW21 = !!SPHD && SPEW21_LS;
const S21 = !SPEW21 ? null : (() => {
  const PS = LOOK.ps1, LO = PS || !!(typeof PHONE !== "undefined" && PHONE && PHONE.on), H = SPHD.hash, N1 = SPHD.n1, TAU = Math.PI * 2;
  const grp = new THREE.Group(); grp.visible = false; scene.add(grp);
  /* the heads' own strings and drool (12dy's mucus: it read as pale, near white, threads): amber like the rest, less mirror */
  if (SPHD.mucusMat) { SPHD.mucusMat.color.setHex(0x8a4c12); SPHD.mucusMat.specular.setHex(PS ? 0x1c140a : 0x5a4022); SPHD.mucusMat.shininess = PS ? 8 : 40; SPHD.mucusMat.opacity = 0.8; if (SPHD.mucusMat.emissive) SPHD.mucusMat.emissive.setHex(0x1c0e02); }
  const NK = typeof PHONE !== "undefined" && PHONE && PHONE.on ? 0.5 : 1;   // (phones: half the ropes and streaks)
  const Qt = (u) => T_EVS0 + u;
  const mk = (k, key, u, fl, post) => { const i = SPW.findIndex((s) => s.key === key), tg = Qt(u), gi = i < 0 ? -1 : SPW[i].gush.findIndex((g) => g[1] === tg && !g[4]); return { k, key, i, gi, tg, fl, post, tf: 0.16, seed: 7 + 13 * i }; };
  const A = mk("A", "S1", EVS.aSpew, 1.3, 0.9), B = mk("B", "S2", EVS.bSpew, 0.8, 0.6), D = mk("D", "S4", EVS.deluge, 1.9, 2.0);
  const ok = (s) => s.i >= 0 && s.gi >= 0;
  /* ---- a bank: one Surf holding several pieces (tubes, ribbons, shells), bridged by collapsed rings (nothing is drawn between them) ---- */
  /* the fluid's own surface (qa19 #48: 12dy's acid read as gold foil on shapes this big): translucent amber, see-through and glowing a little at
     its edges (a soft outline), dense and dark in its core, streaks carried along the flow, a broad soft highlight (no mirror) */
  const MAT = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: PS ? 0x1c140a : 0x6a5030, shininess: PS ? 8 : 38, transparent: true, side: THREE.FrontSide });
  chainShader(MAT, "spew21", (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aSt; attribute vec3 aX; varying vec3 vS21; varying float vR21;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvS21 = vec3(aSt.x, aSt.y, aX.y); vR21 = aX.z;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vS21; varying float vR21;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float fc21 = abs(dot(normalize(vNormal), normalize(vViewPosition)));
        float sk21 = 0.5 + 0.5 * sin(vS21.y * 5.0 + 2.2 * sin(vS21.x * 7.0 + vS21.z * 3.0) + vS21.z * 6.0);
        vec3 deep21 = vec3(0.085, 0.04, 0.008), amb21 = vec3(0.42, 0.21, 0.035);
        diffuseColor.rgb = mix(amb21, deep21, smoothstep(0.15, 0.85, fc21) * (0.75 + 0.25 * sk21));
        float sv21 = fract(vS21.x) * 5.0, sh21 = step(9.0, vS21.x);
        if (sh21 > 0.5) { float wa21 = vS21.y + 0.7 * sin(sv21 * 5.3 + vS21.y * 1.7) + 0.35 * sin(vS21.y * 4.1 - sv21 * 9.0), wb21 = sv21 + 0.12 * sin(vS21.y * 3.3) + 0.06 * sin(vS21.y * 8.7 + 1.3);
          float ho21 = max(sin(wa21 * 2.3) * sin(wb21 * 5.0 + wa21), 0.7 * sin(wa21 * 4.3 + 2.0) * sin(wb21 * 9.0 - wa21 * 1.3));
          if (ho21 > mix(1.0, 0.5, smoothstep(0.35, 1.0, sv21))) discard; }   // (a thrown sheet tears: holes of three sizes, warped so no two alike, more toward its lip)
        float rim21 = smoothstep(0.5, 0.12, fc21) * smoothstep(0.0, 0.1, fc21);
        /* liquid, not a solid: how much fluid the eye looks through here (the body's radius x how square-on it is seen) sets how dense it is:
           a thick core is dark and dense, a thin string, a sheet or any edge is nearly clear with a bright rim. A wide mass never goes
           opaque (she is seen through it), and anything close to the lens thins away (it can never wall off the frame) */
        float tk21 = max(vR21, 0.0015) * (0.25 + 1.75 * fc21);
        float lens21 = smoothstep(0.1, 0.42, length(vViewPosition));
        diffuseColor.a = min(1.0 - exp(-tk21 / 0.016), mix(0.88, 0.8, smoothstep(0.035, 0.11, vR21))) * (0.9 + 0.1 * sk21);
        diffuseColor.a *= mix(1.0, mix(0.62, 0.3, smoothstep(0.3, 1.0, sv21)), sh21);   // (a thrown sheet is a film: she is seen through it, more so toward its lip)
        float edge21 = (1.0 - 0.6 * sh21) * smoothstep(0.2, 0.09, fc21) * smoothstep(0.0, 0.05, fc21) * smoothstep(0.004, 0.012, vR21);   // (a thin dark line at the silhouette of anything with body: it reads against the bright wall and against her gear)
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.022, 0.004), 0.85 * edge21);
        diffuseColor.a = max(max(diffuseColor.a, 0.5 * rim21), 0.78 * edge21) * smoothstep(0.0, 0.05, fc21) * lens21;
        ${PS ? "diffuseColor.rgb = fc21 > 0.66 ? vec3(0.15, 0.065, 0.01) : fc21 > 0.26 ? vec3(0.40, 0.2, 0.035) : vec3(0.74, 0.52, 0.2); if (sh21 < 0.5 && fc21 < 0.2 && sin(vS21.y * 11.0 + vS21.x * 37.0) > 0.25) discard;" : ""}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        vec3 n21 = normalize(vNormal), v21 = normalize(vViewPosition);
        float hl21 = pow(max(dot(n21, normalize(v21 + vec3(-0.35, 0.9, 0.2))), 0.0), 48.0) * (0.6 + 0.4 * sin(vS21.z * 11.0 + vS21.x * 5.0));
        totalEmissiveRadiance += ${PS ? "vec3(0.0)" : "vec3(0.36, 0.2, 0.05) * (0.06 + 1.1 * rim21 * rim21) * (1.0 - edge21) + vec3(1.0, 0.84, 0.56) * max(hl21, 0.0) * 1.5"};`)
      .replace("#include <fog_fragment>", "#include <fog_fragment>\n gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(0.80, 0.50, 0.13) * (0.55 + 0.45 * min(1.0, gl_FragColor.r / 0.8)));")   // (never paler than a deep amber-gold, whatever the light, the rim or the highlight add: no cream, no white)
      .replace("#include <aomap_fragment>", "reflectedLight.directSpecular = vec3(dot(reflectedLight.directSpecular, vec3(0.34))) * vec3(0.95, 0.74, 0.5) * 0.35;\n#include <aomap_fragment>"); });
  let xrDone = false;
  class Bank {
    constructor(nr, nc) { this.s = new SPHD.Surf(nr, nc, MAT, grp); this.s.hide(true); this.j = 0; this.nr = nr; this.nc = nc; this.cs = new Float32Array(nc); this.sn = new Float32Array(nc);
      for (let q = 0; q < nc; q++) { this.cs[q] = Math.cos(q / nc * TAU); this.sn[q] = Math.sin(q / nc * TAU); } }
    begin() { this.j = 0; }
    left() { return this.nr - this.j; }
    pt(x, y, z) { if (this.j >= this.nr) return; const s = this.s; for (let q = 0; q < this.nc; q++) s.set(this.j, q, x, y, z, 0, q / this.nc * TAU, 5, 0, 0, 0.004); this.j++; }
    /* a ring round P in the plane of N and B: radii rn, rb, lobed by wb at phase ph; u, e: the shader's coordinates (along it, emission time) */
    ring(P, N, B, rn, rb, wb, ph, u, e) { if (this.j >= this.nr) return; const s = this.s, nc = this.nc;
      for (let q = 0; q < nc; q++) { const th = q / nc * TAU, pf = wb ? 1 + wb * (0.5 * Math.sin(2 * th + ph) + 0.35 * Math.sin(3 * th - 1.7 * ph + 1) + 0.3 * Math.sin(5 * th + 2.3 * ph + 2)) : 1, cx = this.cs[q] * rn * pf, cy = this.sn[q] * rb * pf;
        s.set(this.j, q, P.x + N.x * cx + B.x * cy, P.y + N.y * cx + B.y * cy, P.z + N.z * cx + B.z * cy, u, th, 5, 0, e, Math.max(0.004, rn)); }
      this.j++; }
    end() { if (this.j < 3) { this.s.hide(true); return; } this.s.finish(this.j); this.s.hide(false); }
  }
  const bkCol = new Bank(LO ? 64 : 120, LO ? 7 : 14), bkDel = new Bank(LO ? 46 : 80, LO ? 8 : 14), bkShell = new Bank(LO ? 84 : 140, LO ? 10 : 22), bkTng = new Bank(LO ? 130 : 300, LO ? 5 : 8), bkRun = new Bank(LO ? 150 : 300, LO ? 5 : 7);
  /* ---- streaks: instances stretched along their velocity (at least 3.2 : 1) ---- */
  const STK_N = LO ? 44 : 96, stkG = (() => { const g = new THREE.SphereGeometry(1, LO ? 6 : 8, LO ? 5 : 7), P = g.attributes.position; for (let q = 0; q < P.count; q++) { const y = P.getY(q); if (y < 0) { const k = 0.18 + 0.82 * (1 + y) * (1 + y); P.setXYZ(q, P.getX(q) * k, y * 3.2, P.getZ(q) * k); } } g.computeVertexNormals(); const n = P.count, a1 = new Float32Array(n * 3), a2 = new Float32Array(n * 3); for (let q = 0; q < n; q++) { a1[q * 3] = 0.3; a1[q * 3 + 1] = q; a2[q * 3 + 2] = 0.011; } g.setAttribute("aSt", new THREE.BufferAttribute(a1, 3)); g.setAttribute("aX", new THREE.BufferAttribute(a2, 3)); return g; })(),   // (a teardrop: round head leading, a tapered tail behind)
    stk = new THREE.InstancedMesh(stkG, MAT, STK_N); stk.frustumCulled = false; grp.add(stk);
  let stkUsed = 0; const _kP = new V(), _kV = new V(), _kW = new V(), _kR = new V(), _kQ = new THREE.Quaternion(), _kM = new THREE.Matrix4(), _kS = new V(), UP = new V(0, 1, 0);
  function streak(p0, vx, vy, vz, a, r, life, py, t, herAfter) {
    if (a < 0 || a > life || stkUsed >= STK_N) return false;
    _kP.set(p0.x + vx * a, p0.y + vy * a - 4.9 * a * a, p0.z + vz * a); if (_kP.y < py) return false;
    if (a > herAfter && bodySD(_kP.x, _kP.y, _kP.z) < 0.004) return false;
    _kW.copy(_kP).sub(STO); const l = _kW.length() || 1; sprWall(_kW.multiplyScalar(1 / l), t, _kR); if (l > _kR.distanceTo(STO) - 0.004) return false;
    _kV.set(vx, vy - 9.8 * a, vz); const sp = _kV.length() || 1e-6; _kV.multiplyScalar(1 / sp);
    const rr = r * sm(0, 0.03, a) * (1 - sm(life - 0.12, life, a)) * sprLensK(_kP.x, _kP.y, _kP.z); if (rr < 0.0012) return false;
    _kQ.setFromUnitVectors(UP, _kV); _kM.compose(_kP, _kQ, _kS.set(rr, Math.max(2.2 * rr, Math.min(0.07, sp * 0.02)), rr * 0.9)); stk.setMatrixAt(stkUsed++, _kM); return true;
  }
  /* ---- her proxy: the surface normal at p (out of her) and the distance; a body part's ends ---- */
  const _n0 = new V();
  function sdN(p, out) { const e = 0.005, d = bodySD(p.x, p.y, p.z); out.set(bodySD(p.x + e, p.y, p.z) - d, bodySD(p.x, p.y + e, p.z) - d, bodySD(p.x, p.y, p.z + e) - d); const l = out.length(); if (l < 1e-9) out.set(0, 1, 0); else out.multiplyScalar(1 / l); return d; }
  const capA = (nm, out) => { const i = BP.part.indexOf(nm); if (i < 0) return null; return out.set(BP.a[i * 3], BP.a[i * 3 + 1], BP.a[i * 3 + 2]); }, capB = (nm, out) => { const i = BP.part.indexOf(nm); if (i < 0) return null; return out.set(BP.b[i * 3], BP.b[i * 3 + 1], BP.b[i * 3 + 2]); };
  const capR = (nm) => { const i = BP.part.indexOf(nm); return i < 0 ? 0.05 : BP.r[i]; };
  /* her frame this frame: F.fr her torso's front (horizontal), F.sL / F.sR her shoulders (the upper arms' inner ends), F.out the way from her right shoulder to her left */
  const F = { fr: new V(), sL: new V(), sR: new V(), eL: new V(), eR: new V(), out: new V(), mid: new V(), hd: new V(), Q: null, sideB: 1 };
  function herFrame(t) { sprBodyFront(F.fr); capA("upperArmL", F.sL); capA("upperArmR", F.sR); capB("upperArmL", F.eL); capB("upperArmR", F.eR); F.out.copy(F.sL).sub(F.sR); F.out.y = 0; if (F.out.lengthSq() < 1e-6) F.out.set(1, 0, 0); F.out.normalize();
    F.mid.copy(F.sL).add(F.sR).multiplyScalar(0.5); F.hd.copy(headW()); F.Q = evsQ(t); }
  /* a point fixed to her: on shoulder `L` (true: her left), dir a body-fixed direction; pushed to her surface */
  const _a0 = new V(), _a1 = new V(), _a2 = new V(), _a3 = new V();
  function onHer(from, dir, out) { out.copy(from); for (let k = 0; k < 7; k++) { if (bodySD(out.x, out.y, out.z) > 0.004) break; out.addScaledVector(dir, 0.02); } const d = sdN(out, _n0); return out.addScaledVector(_n0, 0.003 - d); }
  /* ---- the rope: rings by flight time tau along the ballistic path from the mouth that lands on L in tf; what left the mouth at e = t - tau
     has radius R * f(e - tg): so swells, pinches and gobbets travel down it. Stops where it meets her, or at L. -> the hit (HIT) ---- */
  const _cQ = new V(), _cV = new V(), _cP = new V(), _cT = new V(), _cN = new V(), _cB = new V(), HIT = { on: false, x: 0, y: 0, z: 0, r: 0, tau: 0, vx: 0, vy: 0, vz: 0 };
  function column(bk, sh, st, L, t, R, f, o) {
    const M = st.M, tf = sh.tf, age = t - sh.tg; HIT.on = false;
    _cV.copy(L).sub(M).multiplyScalar(1 / tf); _cV.y += 4.9 * tf; const v0 = _cV.length();
    HIT.x = L.x; HIT.y = L.y; HIT.z = L.z; HIT.tau = tf; HIT.vx = _cV.x; HIT.vy = _cV.y - 9.8 * tf; HIT.vz = _cV.z; HIT.r = R;
    if (age < -0.5 || age > sh.fl + sh.post + tf) return HIT;
    const nR = o.n, tEnd = tf * 1.0, r0 = Math.min(R, Math.max(0.012, st.ri * o.lip)); let open = false, lastx = M.x, lasty = M.y, lastz = M.z, lastr = 0; const cap = () => { _cQ.set(lerp(_cP.x, lastx, 0.45), lerp(_cP.y, lasty, 0.45), lerp(_cP.z, lastz, 0.45)); bk.ring(_cQ, _cN, _cB, lastr * 0.7, lastr * 0.7, 0, 0, 0, t); bk.pt(lastx, lasty, lastz); };
    for (let j = 0; j < nR; j++) { const tau = tEnd * j / (nR - 1), e = t - tau, a = e - sh.tg, vs = a < -0.03 ? 0.5 : 1, s = tau / tf;
      _cP.set(M.x + _cV.x * vs * tau, M.y + _cV.y * vs * tau - 4.9 * tau * tau, M.z + _cV.z * vs * tau);
      _cT.set(_cV.x * vs, _cV.y * vs - 9.8 * tau, _cV.z * vs); const spd = _cT.length() || 1e-6; _cT.multiplyScalar(1 / spd);
      let r = R * f(a, e) * clamp(Math.pow(v0 / spd, o.thin), 0.72, 1.15) * lerp(r0 / R, 1, sm(0, o.flare, tau)) * sprLensK(_cP.x, _cP.y, _cP.z);
      if (o.neck) r *= lerp(o.neck, 1.18, sm(0.02, 0.45, s));
      if (o.nk) { const g = sm(o.nk0, o.nk1, s), x = e * o.nf, c = clamp(o.nk * g * (0.35 + 1.3 * N1(x * 0.21, sh.seed + 5)), 0, 0.8), w = 0.5 + 0.5 * Math.sin(TAU * (x + 1.7 * N1(x * 0.43, sh.seed + 2) + 0.5 * N1(x * 1.3, sh.seed + 3)) + sh.seed);
        let lobe = w <= c ? 0 : Math.pow((w - c) / (1 - c), 0.6); if (lobe < 0.16 && N1(x * 0.17, sh.seed + 9) > 0.32) lobe = Math.max(lobe, (0.1 + 0.05 * N1(x * 2.1, sh.seed + 11)) * (1 - sm(0.55, 0.92, s)));   // (a web still stretched between lobes; it thins and breaks before the hit)   // (uneven: long ropes, short gaps, and a ragged thread still joining some of them)
        r *= lerp(1, lobe, Math.min(1, g * 2.5)) * (1 + 0.3 * c); }   // (it necks as it flies: a wave carried with the fluid grows until it pinches the rope into separate lobes, air between them near the hit)
      _cN.set(0, 1, 0).cross(_cT); if (_cN.lengthSq() < 1e-6) _cN.set(1, 0, 0); _cN.normalize(); _cB.crossVectors(_cT, _cN);
      const aw = o.whip * R * s * (1 - 0.75 * s), wx = aw * (Math.sin(TAU * e * 2.3 + sh.seed) + 0.5 * Math.sin(TAU * e * 5.1 + 2 * sh.seed)), wy = aw * (Math.cos(TAU * e * 1.9 + 3 * sh.seed) + 0.4 * Math.sin(TAU * e * 4.3 + sh.seed));
      _cP.addScaledVector(_cN, wx).addScaledVector(_cB, wy);
      const last = j === nR - 1, sd = j > 1 && s > 0.3 ? bodySD(_cP.x, _cP.y, _cP.z) : 1, hit = last || sd < o.sink * Math.max(r, 0.01);
      if (hit && r >= 0.002) { if (!open) bk.pt(_cP.x, _cP.y, _cP.z); bk.ring(_cP, _cN, _cB, r, r, o.wb, tau * 14 + e * 5 + sh.seed, tau * 2.2, e);
        _cP.addScaledVector(_cT, Math.max(0.012, 0.5 * r)); bk.ring(_cP, _cN, _cB, r * 0.8, r * 0.8, o.wb, tau * 14 + e * 5 + sh.seed, tau * 2.2, e); bk.pt(_cP.x, _cP.y, _cP.z); open = false;   // (it ends in her, at its own width: no flared foot)
        HIT.on = true; if (!last) { HIT.x = _cP.x; HIT.y = _cP.y; HIT.z = _cP.z; HIT.tau = tau; } HIT.r = r; break; }
      if (hit) break;
      if (r < 0.002) { if (open) { cap(); open = false; } continue; }
      if (!open) { bk.pt(_cP.x - _cT.x * r * 0.95, _cP.y - _cT.y * r * 0.95, _cP.z - _cT.z * r * 0.95); _cQ.copy(_cP).addScaledVector(_cT, -r * 0.6); bk.ring(_cQ, _cN, _cB, r * 0.6, r * 0.6, 0, 0, tau * 2.2, e); _cQ.copy(_cP).addScaledVector(_cT, -r * 0.28); bk.ring(_cQ, _cN, _cB, r * 0.88, r * 0.88, 0, 0, tau * 2.2, e); open = true; }   // (a rounded end, not a cut one)
      bk.ring(_cP, _cN, _cB, r, r, o.wb * (a < 0.08 && a >= 0 ? 1.8 : 1), tau * 14 + e * 5 + sh.seed, tau * 2.2, e);
      lastx = _cP.x + _cT.x * r * 1.5; lasty = _cP.y + _cT.y * r * 1.5; lastz = _cP.z + _cT.z * r * 1.5; lastr = r; }   // (the leading end is drawn out a little)
    if (open) cap();
    return HIT;
  }
  /* ---- the pool (07a / 12d1 colour it olive-yellow, near the banned green): each frame, after 12d1, its colour and glow are turned to a warm
     amber-brown of the same brightness; and a meniscus: a low lip of fluid drawn up her wherever a part of her stands in the surface ---- */
  function poolFrame(t) {
    const pm = typeof pool !== "undefined" && pool && pool.material; if (!pm) return;
    let m = Math.max(pm.color.r, pm.color.g, pm.color.b); pm.color.setRGB(m, m * 0.42, m * 0.08); m = Math.max(pm.emissive.r, pm.emissive.g, pm.emissive.b); pm.emissive.setRGB(m, m * 0.36, m * 0.05); pm.specular.setHex(0xffc070);
    DBG.pool = pm.color.getHexString() + ' ' + pm.emissive.getHexString() + ' ' + (pm.map ? 'map' : 'nomap') + ' ' + pool.visible; }   // (no meniscus of mine: wear20's collar on her does that job)
  let ENDK = 1;   // (everything is gone as the sequence ends: the next shot starts clean)
  const slug = (a, c, hw) => { const x = (a - c) / hw; return x * x >= 1 ? 0 : Math.sqrt(1 - x * x); };
  /* what leaves the mouth at a (s after the lips part): a rounded front, a surge, a steady ropey flow, a sputtering tail, a few gobbets */
  const flow = (fl, a, e, sd, surge, sput) => { if (a < 0 || a > fl) return 0;
    let f = Math.sqrt(Math.min(1, a / 0.035)) * Math.sqrt(Math.min(1, (fl - a) / 0.035)) * (1 + surge * Math.exp(-a / 0.2)) * (1 + 0.13 * N1(e * 6.3, sd) + 0.08 * Math.sin(TAU * e * 2.9 + sd));
    const ts = a - (fl - sput); if (ts > 0) f *= lerp(1, 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.cos(TAU * ts * 6.3), 1.4), sm(0, 0.1, ts)) * (1 - 0.3 * ts / sput);
    return f; };
  const fA = (a, e) => a < 0 ? 0.4 * slug(a, -0.34, 0.03) + 0.5 * slug(a, -0.2, 0.035) : a <= A.fl ? flow(A.fl, a, e, 3, 0.3, 0.42) : 0.55 * slug(a, A.fl + 0.12, 0.03) + 0.45 * slug(a, A.fl + 0.31, 0.026) + 0.38 * slug(a, A.fl + 0.62, 0.024);
  const fB = (a, e) => a < 0 ? 0 : a <= B.fl ? flow(B.fl, a, e, 5, 0.25, 0.3) : 0.5 * slug(a, B.fl + 0.14, 0.028) + 0.4 * slug(a, B.fl + 0.37, 0.024);
  /* (qa20 Q50) the deluge is a mass that breaks, not a hose: a first heavy slug (0.35 s), then two more surges with the bulb's contractions, thin between
     them; and each surge lands on a different side of her shoulders (dSide), so nothing is held on one spot */
  const surgeD = (a) => 0.24 + 0.92 * (1 - sm(0.3, 0.5, a)) + 0.72 * sm(0.52, 0.7, a) * (1 - sm(0.98, 1.16, a)) + 0.62 * sm(1.2, 1.36, a) * (1 - sm(1.62, 1.8, a));
  const dSide = (a) => -0.12 * sm(0.4, 0.66, a) + 0.24 * sm(1.06, 1.32, a);
  const fD = (a, e) => a < 0 ? 0.3 * slug(a, -0.16, 0.03) : a <= D.fl ? flow(D.fl, a, e, 9, 0, 0.3) * surgeD(a) : 0.4 * slug(a, D.fl + 0.1, 0.04) + 0.3 * slug(a, D.fl + 0.23, 0.032);
  /* how hard it is landing (smooth: the crown and the skirt must not tremble with the sputter) */
  const land = (sh, a, surge) => a <= 0 ? 0 : sm(0, 0.07, a) * (1 + surge * Math.exp(-a / 0.22)) * (1 - sm(sh.fl - 0.3, sh.fl + 0.12, a));
  /* ---- a crown: a closed shell of revolution about axis Ax at C, thrown out R and up Hh, its lip lobed (slow) and leaning along Dv ---- */
  const _e1 = new V(), _e2 = new V(), _sp = new V(), _sc = new V();
  function shell(bk, C, Ax, o) {
    if (o.R < 0.008 || bk.left() < 8) return; const m = o.m || (LO ? 5 : 7), nc = bk.nc, s = bk.s;
    _e1.set(0, 1, 0).cross(Ax); if (_e1.lengthSq() < 1e-4) _e1.set(1, 0, 0).cross(Ax); _e1.normalize(); _e2.crossVectors(_e1, Ax);   // (clockwise about the axis: the top faces out)
    let thd = 0; if (o.Dv) thd = Math.atan2(o.Dv.dot(_e2), o.Dv.dot(_e1));
    const k = sprLensK(C.x, C.y, C.z);
    bk.pt(C.x, C.y, C.z);
    for (let jj = 0; jj < 2 * m; jj++) { const top = jj < m, sv = top ? jj / (m - 1) : 1 - (jj - m) / (m - 1), j = bk.j; if (j >= bk.nr) break;
      for (let q = 0; q < nc; q++) { const th = q / nc * TAU, lean = 1 + (o.lean || 0) * Math.cos(th - thd), ph = o.seed + 0.9 * o.e;
        const lb = Math.max(0.45, 1 + sv * (o.lob || 1) * (0.22 * Math.sin(2 * th + ph) + 0.15 * Math.sin(3 * th - 1.3 * ph + 1) + 0.06 * Math.sin(5 * th + 0.7 * ph + 2) * (LO ? 0 : 1)));
        let rho = o.r0 * (1 - 0.3 * sv) + o.R * lean * lb * sv, h = o.Hh * lean * lb * (1.7 * sv - 0.85 * sv * sv - (o.droop || 0) * sv * sv);
        if (!top) { const tk = o.th * Math.min(1, sv * 5) * (0.55 + 0.75 * sv * sv); h -= tk; rho -= 0.25 * tk * sv; }
        rho *= k; h *= k; const cx = Math.cos(th) * rho, cy = Math.sin(th) * rho;
        _sp.set(C.x + _e1.x * cx + _e2.x * cy + Ax.x * h, C.y + _e1.y * cx + _e2.y * cy + Ax.y * h, C.z + _e1.z * cx + _e2.z * cy + Ax.z * h);
        if (o.sag) _sp.y -= o.sag * sv * sv;
        if (o.py !== undefined && _sp.y < o.py) _sp.y = o.py;
        s.set(j, q, _sp.x, _sp.y, _sp.z, (o.sheet || 0) + sv * 0.2, th + o.seed, 5, 0, o.e, Math.max(0.004, o.th * (1 - 0.55 * sv))); }
      bk.j++; }
    bk.pt(C.x, C.y, C.z);
  }
  /* ---- the thrown sheet at a hit: with each pulse of what lands, a crown opens to its full width (2-3 x the stream's) in 0.12 s, thins, its lip
     tears into fingers as it falls, and is gone in 0.34 s; two are in the air at most ---- */
  function crown(bk, C, Ax, ai, lvf, o) {   // (o.P: [s after first contact, size] per burst: one big one, then a few smaller uneven ones; never a standing fan)
    for (let p = 0; p < o.P.length; p++) { const a = ai - o.P[p][0], life = 0.34 + 0.2 * o.P[p][1]; if (a < 0 || a > life) continue; const lk = lvf(o.P[p][0] + 0.03); if (lk < 0.08) continue;
      const op = sm(0, 0.13, a), go = 1 - sm(life - 0.2, life, a), kc = lerp(0.3, 1, sm(0.3, 1.0, C.distanceTo(cam.position))), k = Math.min(1.2, lk) * go * o.P[p][1] * kc;   // (kc: a close lens gets a small crown, not a sheet across the frame)
      shell(bk, C, Ax, { R: o.R * k * (0.25 + 0.75 * op) * (1 + 0.7 * a), Hh: o.H * k * op * (1 - 0.6 * sm(0.15, life, a)), r0: o.r0 * go * Math.min(1, o.P[p][1]), th: o.th * (1 - 0.4 * sm(0.05, life - 0.08, a)), lean: o.lean * (0.7 + 0.5 * H(p, o.seed * 10 | 0)), Dv: o.Dv,
        seed: o.seed + p * 2.7, e: 0, droop: 0.2 + 0.8 * sm(0.14, life, a), sag: (o.sag || 0) + 1.6 * a * a, lob: 0.5 + 0.7 * sm(0.08, life - 0.08, a), sheet: 10 }); } }
  /* ---- a runnel: a flattened ribbon down a path of NPt points on her proxy (or the wall), its head at arc length hd, a bead at the head ---- */
  const NPt = LO ? 8 : 10, RP = Array.from({ length: NPt }, () => new V()), RN = Array.from({ length: NPt }, () => new V()), _rd = new V(), _rt = new V(), _rb = new V(), _rp = new V(), _rn = new V(), _rq = new V(), END = { x: 0, y: 0, z: 0, off: false, n: 0 };
  /* the path on her: from P0 (on her surface) it goes down her, starting along `bias`; it never crosses to her front; it ends where it would hang under her */
  function pathHer(P0, bias, len, seed, along) { let n = 0; const step = len / (NPt - 1); RP[0].copy(P0); sdN(RP[0], RN[0]); n = 1; END.off = false;
    for (let k = 1; k < NPt; k++) { const p = RP[k].copy(RP[k - 1]), nn = RN[k - 1], f = k / (NPt - 1);
      _rd.set(bias.x * (1 - f) * 1.4 + 0.25 * Math.sin(f * 5 + seed), -1, bias.z * (1 - f) * 1.4 + 0.25 * Math.cos(f * 4.3 + 1.7 * seed)); if (along) _rd.addScaledVector(along, 1.6); _rd.addScaledVector(nn, -_rd.dot(nn));
      const fd = _rd.dot(F.fr); if (fd > 0) _rd.addScaledVector(F.fr, -fd);
      if (_rd.lengthSq() < 0.02) { _rd.copy(bias).addScaledVector(nn, -bias.dot(nn)); if (_rd.lengthSq() < 1e-4) break; }
      _rd.normalize(); p.addScaledVector(_rd, step); const d = sdN(p, RN[k]);
      if (d > step * 1.5 || RN[k].y < (along ? -0.93 : -0.72)) { END.off = true; break; }
      p.addScaledVector(RN[k], 0.002 - d); if (_rq.copy(p).sub(F.mid).dot(F.fr) > 0.06) break; n++; }
    END.n = n; return n; }
  const _wd = new V(), _wh = new V();
  function pathWall(d0, t, len, seed, py) { const rad = 1.6, phi0 = Math.asin(clamp(d0.y, -1, 1)); _wh.set(d0.x, 0, d0.z).normalize(); let n = 0; END.off = false;
    for (let k = 0; k < NPt; k++) { const sg = len * k / (NPt - 1), phi = phi0 - sg / rad, mw = 0.035 * Math.sin(sg * 9 + seed) * sm(0, 0.2, sg);
      _wd.copy(_wh).applyAxisAngle(UP, mw).multiplyScalar(Math.cos(phi)).setY(Math.sin(phi)).normalize(); sprWall(_wd, t, RP[k], RN[k]); n++; if (RP[k].y < py) { RP[k].y = py; END.off = true; break; } }
    END.n = n; return n; }
  /* draw the path RP[0..n): a = its age, fl how long it is fed, spd its head's speed, w its half width; -> END (its last point, and whether it runs off) */
  function ribbon(bk, n, len, a, fl, spd, w, seed, e, lift = 0) {
    if (n < 2 || a <= 0) return false; const L = len * (n - 1) / (NPt - 1), hd = L * (1 - Math.exp(-a * spd / Math.max(0.05, len))), tl = hd * sm(fl + 0.05, fl + 1.0, a), env = sm(0, 0.1, a) * (1 - 0.5 * sm(fl, fl + 0.8, a)) * (1 - sm(fl + 0.8, fl + 1.1, a)) * ENDK;   // (once it is no longer fed it slides down and off: its tail follows its head)
    if (env < 0.02 || hd < 0.012) return false; const nr = LO ? 8 : 10; if (bk.left() < nr + 2) return false;
    for (let j = 0; j < nr; j++) { const f = j / (nr - 1), sg = lerp(tl, hd, f), x = sg / L * (n - 1), i0 = Math.min(n - 2, Math.floor(x)), g = x - i0;
      _rp.copy(RP[i0]).lerp(RP[i0 + 1], g); _rn.copy(RN[i0]).lerp(RN[i0 + 1], g).normalize(); _rt.copy(RP[i0 + 1]).sub(RP[i0]).normalize(); _rb.crossVectors(_rt, _rn).normalize();
      const bead = sm(0.72, 0.93, f) * (1 - sm(0.96, 1.0, f) * 0.5), ww = w * env * (lerp(1.55, 0.7, sm(0, 0.6, f)) * (0.75 + 0.25 * N1(sg * 16 - a * 0.8, seed)) + 0.55 * bead) * sprLensK(_rp.x, _rp.y, _rp.z), tk = ww * (0.42 + 0.35 * bead);
      if (j === 0) bk.pt(_rp.x, _rp.y, _rp.z);
      _rp.addScaledVector(_rn, lift + tk * 0.5); bk.ring(_rp, _rn, _rb, tk, ww, 0, 0, sg * 1.2, e);
      if (j === nr - 1) { bk.pt(_rp.x, _rp.y, _rp.z); END.x = _rp.x; END.y = _rp.y; END.z = _rp.z; } }
    return hd > 0.93 * L;
  }
  /* drips off a runnel's end: one every per s, a streak that falls */
  function drips(a, per, seed, py, t, r) { if (a < 0) return; const q0 = Math.floor(a / per); for (let q = q0; q >= Math.max(0, q0 - 1); q--) { const ad = a - q * per - 0.1 * H(seed, q); _a3.set(END.x, END.y - 0.004, END.z); streak(_a3, 0, -0.25, 0, ad, r * (0.8 + 0.4 * H(seed, q + 5)), 0.5, py, t, 0.03); } }
  /* ---- tongues: n ropes thrown from round C, out (along the surface) and up (along Ax), each a short stream on its own ballistic arc that
     thins as it stretches and ends in a bead; fed while lvf(emission age) > 0. They sway slowly with what feeds them: a crown of ropes, a skirt ---- */
  const _g1 = new V(), _g2 = new V(), _gp = new V(), _gt = new V(), _gn = new V(), _gb = new V(), _gv = new V(), _gq = new V();
  function tongues(bk, C, Ax, ai, t, py, o) {
    _g1.set(0, 1, 0).cross(Ax); if (_g1.lengthSq() < 1e-4) _g1.set(1, 0, 0).cross(Ax); _g1.normalize(); _g2.crossVectors(Ax, _g1);
    let thd = 0; if (o.Dv) thd = Math.atan2(o.Dv.dot(_g2), o.Dv.dot(_g1)); const nr = o.nr || (LO ? 9 : 11), Q = F.Q;
    const nT = Math.max(3, Math.ceil(o.n * NK));
    for (let k = 0; k < nT; k++) { const hk = (c) => H(k * 13 + o.seed, 150 + c), T = o.T * (0.8 + 0.4 * hk(1)), per = 0.26 + 0.12 * hk(2), ph0 = hk(3) * per; if (bk.left() < nr + 3) continue;
      const t1 = Math.min(T, ai), t0 = clamp(ai - o.fl, 0, T); if (t1 - t0 < 0.015) continue; let open = false;
      for (let j = 0; j < nr; j++) { const f = j / (nr - 1), tau = lerp(t0, t1, f), em = ai - tau, e = t - tau, lv = o.lvf(em);
        /* each gobbet is thrown its own way: what left in pulse pi goes at its own angle and speed; between pulses nothing */
        const xp = (em + ph0) / per, pi = Math.floor(xp), fp = xp - pi, g = fp < 0.5 ? Math.sqrt(Math.max(0, 1 - (fp - 0.25) * (fp - 0.25) * 16)) : 0, hp = (c) => H(pi * 7 + k * 31 + o.seed, 160 + c);
        const th = (k + 0.9 * hp(0)) / nT * TAU, lean = 1 + (o.lean || 0) * Math.cos(th - thd), cx = Math.cos(th), cy = Math.sin(th), rx = _g1.x * cx + _g2.x * cy, ry = _g1.y * cx + _g2.y * cy, rz = _g1.z * cx + _g2.z * cy;
        const nf = o.noFront && rx * F.fr.x + rz * F.fr.z > 0.25, up = o.up * (0.5 + 0.9 * hp(1)) * (0.5 + 0.5 * lv), out = o.out * (0.6 + 0.8 * hp(2)) * lean * (0.5 + 0.5 * lv) * (o.bi ? 0.5 + 0.85 * Math.abs(rx * o.bi.x + rz * o.bi.z) : 1);
        _gv.set(Ax.x * up + rx * out, Ax.y * up + ry * out, Ax.z * up + rz * out); if (o.Dv) _gv.addScaledVector(o.Dv, o.carry || 0);
        _gp.set(C.x + rx * o.r0 + _gv.x * tau, C.y + ry * o.r0 + _gv.y * tau - 4.9 * tau * tau, C.z + rz * o.r0 + _gv.z * tau);
        if (o.wall) { const z = _gq.copy(_gp).sub(Q.o).dot(Q.z); if (z < 0.025) _gp.addScaledVector(Q.z, 0.025 - z); }
        const r = nf || _gp.y < py ? 0 : o.r * (0.7 + 0.6 * hk(6)) * Math.min(1, 0.25 + lv) * g * (1 - 0.75 * sm(0.45, 1, tau / T)) * sprLensK(_gp.x, _gp.y, _gp.z);   // (it thins as it stretches and is gone by T: nothing hangs)
        if (lv < 0.03 || r < 0.002) { if (open) { bk.pt(_gp.x, _gp.y, _gp.z); open = false; } continue; }
        _gt.set(_gv.x, _gv.y - 9.8 * tau, _gv.z).normalize(); _gn.set(0, 1, 0).cross(_gt); if (_gn.lengthSq() < 1e-6) _gn.set(1, 0, 0); _gn.normalize(); _gb.crossVectors(_gt, _gn);
        if (!open) { bk.pt(_gp.x, _gp.y, _gp.z); open = true; }
        bk.ring(_gp, _gn, _gb, r * 0.9, r * 1.2, 0.14, tau * 20 + k + pi, tau * 2, e); }
      if (open) bk.pt(_gp.x, _gp.y, _gp.z); }
  }
  /* ---- the pool landings (wear20's rings; my crowns): [time it starts, strength, which place] ---- */
  const LAND = [], LP = Array.from({ length: 6 }, () => ({ x: 0, z: 0, age: 0, strength: 0 })), LOUT = [], PL = { A: new V(), B: new V(), D: new V(), Dw: new V(), D1: new V(), D2: new V() };
  const addL = (sh, dt, st, pl) => { if (ok(sh)) LAND.push([sh.tg + dt, st, pl]); };
  addL(A, 0.85, 0.3, "A"); addL(A, 1.4, 0.35, "A"); addL(A, 2.0, 0.25, "A"); addL(B, 0.9, 0.35, "B"); addL(B, 1.5, 0.3, "B");
  addL(D, 0.32, 1.0, "D"); addL(D, 0.5, 0.8, "Dw"); addL(D, 0.75, 0.9, "D1"); addL(D, 1.05, 1.0, "D2"); addL(D, 1.4, 0.9, "D"); addL(D, 1.75, 0.85, "Dw"); addL(D, 2.1, 0.7, "D1"); addL(D, 2.45, 0.4, "D");   // (the last is the second after-slug: nothing lands after the sequence's own end)
  LAND.sort((a, b) => a[0] - b[0]);
  /* ---- mist: a few large, faint, soft quads (shaded, normal blending: a haze, never a dot) that rise and spread off where the deluge lands ---- */
  const MST_N = LO ? 4 : 7, mst = Array.from({ length: MST_N }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gfSoftTex, color: 0x9a8258, transparent: true, opacity: 0, depthWrite: false, fog: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; grp.add(m); return m; });
  function mist(C, ai, t, fl, k0, n, big) { for (let q = 0; q < n; q++) { const m = mst[k0 + q]; if (!m) continue; const per = 1.5 + 0.5 * H(q + k0, 171), x = ai / per + H(q + k0, 172), ph = x - Math.floor(x), born = ai - ph * per;
      const lv = born < 0 ? 0 : sm(0, 0.15, born) * (1 - sm(fl - 0.2, fl + 0.9, born)), an = TAU * H(Math.floor(x) * 7 + q + k0, 173), rd = big * (0.25 + 0.5 * H(q + k0, 174)) * (0.4 + 0.6 * ph);
      m.position.set(C.x + Math.cos(an) * rd, C.y - 0.05 + 0.32 * ph * big, C.z + Math.sin(an) * rd); const dc = m.position.distanceTo(cam.position), al = 0.14 * lv * Math.sin(Math.PI * ph) * sm(0.5, 1.1, dc);
      m.visible = al > 0.004; if (!m.visible) continue; m.material.opacity = al; m.quaternion.copy(cam.quaternion); const sz = big * (0.35 + 0.5 * ph); m.scale.set(sz, sz, 1); } }
  /* ---- per frame ---- */
  const _lc = new V(), LAw = new V(), TA = new V(), _wnA = new V(), LA = new V(), LB = new V(), LD = new V(), _t1 = new V(), _t2 = new V(), _t3 = new V(), _ax = new V(), _dv = new V(), _bi = new V(), _p0 = new V(), _wn = new V(), _wd0 = new V();
  const DBG = { ms: 0, stk: 0, A: null, B: null, D: null, face: 9 };
  function wallAt(t, x, y, out, nrm) { evsPt(t, x, y, 0, _t3).sub(STO).normalize(); return sprWall(_t3, t, out, nrm); }
  function frame(t) {
    const T_END = T_EVS1 - (typeof BURN_X !== "undefined" ? BURN_X : 0);   // (the sequence's own end: the added face shot after it carries none of this fluid)
    const on = sprGroup.visible && t > A.tg - 1 && t < T_END && escapeAt === null; grp.visible = on; if (!on) return;
    if (!xrDone) { xrDone = true; if (typeof xrHook === "function") xrHook(MAT); }
    const T0 = performance.now(), py = poolYAt(t); if (BP.t !== t) updateBodyProxy(); herFrame(t);
    for (const m of mst) m.visible = false;
    bkCol.begin(); bkDel.begin(); bkShell.begin(); bkTng.begin(); bkRun.begin(); stkUsed = 0; DBG.face = 9;
    ENDK = 1 - sm(T_END - 0.35, T_END - 0.05, t);
    const Q = F.Q, hdx = _t1.copy(F.hd).sub(Q.o).dot(Q.x), hdy = F.hd.y - Q.o.y;
    /* which of her shoulders is on A's side (-x in the wall's frame) and which on B's */
    const lx = _t1.copy(F.sL).sub(Q.o).dot(Q.x), rx = _t1.copy(F.sR).sub(Q.o).dot(Q.x), aLeft = true, bLeft = false; DBG.lx = +lx.toFixed(2); DBG.rx = +rx.toFixed(2);
    /* --- A: the direct hit on her left shoulder --- */
    if (ok(A) && t > A.tg - 0.5 && t < A.tg + A.fl + 4.2) { const st = SPW_ST[A.i], age = t - A.tg, sgn = 1;
      _t1.copy(F.sL).lerp(F.eL, 0.16); _t2.set(0, 0.85, 0).addScaledVector(F.out, 0.45 * sgn).addScaledVector(F.fr, -0.35).normalize(); onHer(_t1, _t2, LA); const dn = sdN(LA, _ax);
      const R = LO ? 0.036 : 0.038;
      /* it is on her shoulder 0.45 s at most: then the everter sweeps it off her, up the wall behind her on its own side */
      const DW = 0.42, tfe = clamp(0.1 + 0.11 * st.M.distanceTo(LA), 0.13, 0.24), wA = sm(DW - 0.1, DW + 0.22, age - tfe), lvA = (a) => land(A, a, 0.6) * (1 - sm(DW - 0.06, DW + 0.04, a));
      wallAt(t, -0.5, 0.42, LAw, _wnA); TA.copy(LA).lerp(LAw, wA); if (wA > 0.02 && wA < 1) { const dq = sdN(TA, _n0); if (dq < 0.05) TA.addScaledVector(_n0, 0.05 - dq); }
      if (st.on) { A.tf = clamp(0.1 + 0.11 * st.M.distanceTo(TA), 0.13, 0.26); column(bkCol, A, st, TA, t, R, fA, { n: LO ? 30 : 50, lip: 0.95, flare: 0.035, thin: 0.12, whip: 0.5, wb: 0.2, sink: 0.45, nk: 0.5, nk0: 0.1, nk1: 0.9, nf: 15 }); }
      const ai = age - tfe, lv = lvA(ai), aw = ai - DW - 0.2, lw = aw > 0 ? land(A, ai, 0) * sm(0, 0.06, aw) : 0;
      if (lw > 0.02) { _dv.set(0, 1, 0).addScaledVector(_wnA, -_wnA.y).normalize();   // (where it walks up the wall: a small crown and gobbets off the wall, away from her)
        crown(bkShell, LAw, _wnA, aw, (tk) => land(A, tk + DW + 0.2, 0), { R: 0.14, H: 0.08, r0: R * 0.9, th: 0.02, lean: 0.6, Dv: _dv, seed: 4.7, sag: 0.02, P: [[0, 0.9], [0.31, 0.45]] });
        tongues(bkTng, LAw, _wnA, aw, t, py, { n: 3, T: 0.28, fl: A.fl - DW - 0.2, lvf: (em) => land(A, em + DW + 0.2, 0), up: 0.8, out: 0.6, r: 0.028, r0: R * 0.8, lean: 0.4, Dv: _dv, carry: 0.2, seed: 37, wall: true }); }
      if (lv > 0.02) { _dv.set(HIT.vx, HIT.vy, HIT.vz); _dv.addScaledVector(_ax, -_dv.dot(_ax)); const dl = _dv.length(); if (dl > 1e-4) _dv.multiplyScalar(1 / dl);
        crown(bkShell, LA, _ax, ai, lvA, { R: 0.2, H: 0.12, r0: R * 0.9, th: 0.022, lean: 0.7, Dv: _dv, seed: 3.1, P: [[0, 1.15], [0.3, 0.5]] });
        tongues(bkTng, LA, _ax, ai, t, py, { n: LO ? 4 : 5, T: 0.3, fl: DW, lvf: lvA, up: 1.1, out: 0.75, r: 0.034, r0: R * 0.8, lean: 0.4, Dv: _dv, carry: 0.2, seed: 31, noFront: true });
        /* streaks off the crown: up and out, carried the way the stream was going */
        const RC = (LO ? 16 : 30) * NK; for (let q = Math.max(0, Math.ceil((ai - 0.5) * RC)); q <= Math.floor(Math.min(ai, DW) * RC); q++) { const tk = q / RC, a = ai - tk, lk = lvA(tk); if (lk < 0.25 || H(q, 71) > lk) continue;
          const an = TAU * H(q, 72), up = (1.0 + 1.5 * H(q, 73)) * (q < 10 ? 1.3 : 1), out = 0.5 + 1.2 * H(q, 74); _e1.set(0, 1, 0).cross(_ax).normalize(); _e2.crossVectors(_ax, _e1);
          _t3.copy(_e1).multiplyScalar(Math.cos(an)).addScaledVector(_e2, Math.sin(an)); const fo = _t3.dot(F.fr); if (fo > 0.2) continue;   // (none thrown across her front or face)
          _p0.copy(LA).addScaledVector(_t3, R * 0.9).addScaledVector(_ax, 0.012);
          streak(_p0, _ax.x * up + _t3.x * out + _dv.x * 0.7, _ax.y * up + _t3.y * out + _dv.y * 0.7 + 0.4, _ax.z * up + _t3.z * out + _dv.z * 0.7, a, 0.010 + 0.008 * H(q, 75), 0.3 + 0.16 * H(q, 76), py, t, 0.06); } }
      /* runnels: sheets down the outside of her arm and her back, dripping off where they leave her */
      const NRn = LO ? 4 : 5; if (ai > 0) for (let k = 0; k < NRn; k++) { const hk = (c) => H(k * 17 + 3, 80 + c), a = ai - 0.05 - 0.22 * hk(0), back = k % 2 === 1;
        _bi.copy(F.out).multiplyScalar(sgn * (back ? 0.15 + 0.5 * hk(1) : 0.9)).addScaledVector(F.fr, back ? -0.9 : -0.1 - 0.5 * hk(2)).normalize();
        _p0.copy(LA).addScaledVector(_bi, 0.02 + 0.03 * hk(3)); const d = sdN(_p0, _n0); _p0.addScaledVector(_n0, 0.002 - d);
        const len = back ? 0.24 + 0.3 * hk(4) : 0.3 + 0.08 * hk(4), n = pathHer(_p0, _bi, len, k * 2.3 + 1, back ? null : _t1.copy(F.eL).sub(F.sL).normalize()), off = END.off, done = ribbon(bkRun, n, len, a, DW + 0.15, 1.5 + 1.2 * hk(5), (back ? 0.014 : 0.022) + 0.01 * hk(6), k * 5.1 + 1, t, 0.018);
        if (k === 0) DBG.run = []; DBG.run.push([n, off ? 1 : 0, +(END.y - LA.y).toFixed(2), +a.toFixed(2)]);
        if (done && off && a < A.fl + 2.6) { drips(a - 3 * len / 2.0, 0.34 + 0.2 * hk(7), k * 31 + 5, py, t, 0.006); if (k === 0) PL.A.set(END.x, py, END.z); } }
      if (ai > 0 && ai < A.fl + 2.5) mist(LA, ai, t, DW, MST_N - 2, 2, 0.5);
      if (PL.A.lengthSq() === 0 || ai < 0.3) PL.A.set(F.eL.x, py, F.eL.z);
      DBG.A = { w: +wA.toFixed(2), wy: +(LAw.y - F.hd.y).toFixed(2), wgap: +LAw.distanceTo(F.hd).toFixed(2), tf: +A.tf.toFixed(3), hit: HIT.on, L: LA.toArray().map((v) => +v.toFixed(3)), headGap: +(LA.distanceTo(F.hd)).toFixed(3) }; }
    /* --- B: onto the wall beside her head, on its side; it splashes onto her near shoulder and her hair --- */
    if (ok(B) && t > B.tg - 0.5 && t < B.tg + B.fl + 4.2) { const st = SPW_ST[B.i], age = t - B.tg, sb = F.sideB, R = LO ? 0.028 : 0.03;
      wallAt(t, sb * 0.5, -0.16, LB, _wn); _wd0.copy(LB).sub(STO).normalize();
      if (st.on) { B.tf = clamp(0.1 + 0.11 * st.M.distanceTo(LB), 0.13, 0.26); column(bkCol, B, st, LB, t, R, fB, { n: LO ? 20 : 36, lip: 0.95, flare: 0.035, thin: 0.12, whip: 0.4, wb: 0.2, sink: -1, nk: 0.5, nk0: 0.1, nk1: 0.9, nf: 16 }); }
      const ai = age - B.tf, lv = land(B, ai, 0.5), shR = bLeft ? F.sL : F.sR;
      if (lv > 0.02) { _dv.set(HIT.vx, HIT.vy - 2.5, HIT.vz); _dv.addScaledVector(_wn, -_dv.dot(_wn)); const dl = _dv.length(); if (dl > 1e-4) _dv.multiplyScalar(1 / dl);
        crown(bkShell, LB, _wn, ai, (tk) => land(B, tk, 0.5), { R: 0.16, H: 0.09, r0: R * 0.9, th: 0.02, lean: 0.7, Dv: _dv, seed: 5.3, sag: 0.02, P: [[0, 1.1], [0.29, 0.45], [0.55, 0.4]] });
        tongues(bkTng, LB, _wn, ai, t, py, { n: LO ? 4 : 5, T: 0.3, fl: B.fl, lvf: (em) => land(B, em, 0.5), up: 0.9, out: 0.75, r: 0.03, r0: R * 0.8, lean: 0.5, Dv: _dv, carry: 0.3, seed: 57, wall: true });
        /* the fan: streaks thrown from the wall onto her near shoulder and her hair (aimed above and behind her face), and some wide */
        const RC = (LO ? 18 : 36) * NK; for (let q = Math.max(0, Math.ceil((ai - 0.5) * RC)); q <= Math.floor(Math.min(ai, B.fl) * RC); q++) { const tk = q / RC, a = ai - tk, lk = land(B, tk, 0.5); if (lk < 0.25 || H(q, 91) > lk) continue;
          const h1 = H(q, 92), h2 = H(q, 93), h3 = H(q, 94), tfl = 0.17 + 0.16 * H(q, 95);
          if (h1 < 0.45) _t3.copy(shR).addScaledVector(UP, 0.07 + 0.06 * h2).addScaledVector(F.fr, -0.02 - 0.08 * h3).addScaledVector(Q.x, sb * 0.08 * (h2 - 0.3));
          else if (h1 < 0.75) _t3.copy(shR).addScaledVector(UP, 0.03 + 0.05 * h2).addScaledVector(F.fr, -0.1 - 0.1 * h3).addScaledVector(Q.x, sb * 0.1 * h2);
          else _t3.copy(LB).addScaledVector(_wn, 0.25 + 0.4 * h2).addScaledVector(_dv, 0.3 * h3).addScaledVector(UP, 0.35 * (h2 - 0.4));
          _p0.copy(LB).addScaledVector(_wn, 0.015);
          streak(_p0, (_t3.x - _p0.x) / tfl, (_t3.y - _p0.y) / tfl + 4.9 * tfl, (_t3.z - _p0.z) / tfl, a, 0.010 + 0.008 * H(q, 96), Math.min(0.42, tfl + 0.1), py, t, 0.05); } }
      /* runs down the wall under it, into the pool */
      const NW = LO ? 3 : 4; if (ai > 0) for (let k = 0; k < NW; k++) { const hk = (c) => H(k * 19 + 7, 100 + c), a = ai - 0.04 - 0.2 * hk(0);
        _wd.copy(_wd0).applyAxisAngle(UP, (k - (NW - 1) / 2) * 0.035 + 0.02 * (hk(1) - 0.5)); const len = 0.35 + 0.45 * hk(2), n = pathWall(_wd, t, len, k * 3.7 + 2, py), off = END.off;
        ribbon(bkRun, n, len, a, B.fl, 1.3 + 0.9 * hk(3), 0.013 + 0.01 * hk(4), k * 7.3 + 2, t); if (k === (NW >> 1)) PL.B.set(RP[n - 1].x + _wn.x * 0.1, py, RP[n - 1].z + _wn.z * 0.1); }
      /* and short runnels on that shoulder, where the fan landed */
      const NS = LO ? 2 : 3; if (ai > 0.25) for (let k = 0; k < NS; k++) { const hk = (c) => H(k * 23 + 11, 110 + c), a = ai - 0.28 - 0.2 * hk(0);
        _bi.copy(F.out).multiplyScalar((bLeft ? 1 : -1) * (0.3 + 0.6 * hk(1))).addScaledVector(F.fr, -0.3 - 0.6 * hk(2)).normalize();
        _t1.copy(shR).lerp(bLeft ? F.eL : F.eR, 0.1 + 0.1 * hk(3)); _t2.set(0, 0.9, 0).addScaledVector(_bi, 0.4).normalize(); onHer(_t1, _t2, _p0);
        const len = 0.14 + 0.16 * hk(4), n = pathHer(_p0, _bi, len, k * 2.9 + 4); ribbon(bkRun, n, len, a, B.fl * 0.8, 1.0 + 0.6 * hk(5), 0.009 + 0.006 * hk(6), k * 4.3 + 6, t, 0.014); }
      { let c = 9; const M = st.M, tf = B.tf; for (let q = 0; q <= 14; q++) { const u = q / 14 * tf; _t3.set(M.x + (LB.x - M.x) * q / 14, M.y + (LB.y - M.y) * q / 14 + 4.9 * u * (tf - u), M.z + (LB.z - M.z) * q / 14); c = Math.min(c, _t3.distanceTo(F.hd)); } DBG.Bc = +c.toFixed(3); }
      DBG.B = { clr: DBG.Bc, dy: +(LB.y - F.hd.y).toFixed(2), tf: +B.tf.toFixed(3), L: LB.toArray().map((v) => +v.toFixed(3)), gapHead: +LB.distanceTo(F.hd).toFixed(3) }; }
    /* --- the deluge: onto her hunched upper back and the wall behind her --- */
    if (ok(D) && t > D.tg - 0.5 && t < D.tg + D.fl + 5.5) { const st = SPW_ST[D.i], age = t - D.tg, R = LO ? 0.115 : 0.125;
      _t1.copy(F.mid).addScaledVector(F.fr, -0.1); _t1.y += 0.02; const zh = _t2.copy(F.hd).sub(Q.o).dot(Q.z) - 0.19, zq = _t2.copy(_t1).sub(Q.o).dot(Q.z), zc = Math.min(0.14, zh); if (zq > zc) _t1.addScaledVector(Q.z, zc - zq);   // (her hunched shoulders and upper back, at least 19 cm behind her crown, by the wall)
      _t1.addScaledVector(Q.x, dSide(age - D.tf));   // (each surge onto another side of her shoulders)
      _t2.set(0, 1, 0).addScaledVector(F.fr, -0.5).normalize(); onHer(_t1, _t2, LD);
      if (st.on) { const h = Math.max(0.1, st.M.y - LD.y); D.tf = clamp((-1.6 + Math.sqrt(2.56 + 19.6 * h)) / 9.8, 0.12, 0.5); column(bkDel, D, st, LD, t, R, fD, { n: LO ? 30 : 46, lip: 1.5, flare: 0.05, thin: 0.22, whip: 0.3, wb: 0.42, sink: 0.1, nk: 0.22, nk0: 0.3, nk1: 0.95, nf: 7, neck: 0.8 }); }
      const LC = _lc.copy(LD); if (st.on && HIT.on) LC.set(HIT.x, HIT.y, HIT.z);   // (where it really lands: her forearms or shoulders when they are in its way)
      const ai = age - D.tf, lv = land(D, ai, 0.4);
      if (ai > 0) { _dv.copy(F.fr).multiplyScalar(-1); if (lv > 0.02) crown(bkShell, LC, UP, ai, (tk) => land(D, tk, 0.4) * Math.min(1, surgeD(tk)), { R: 0.34, H: 0.2, r0: R * 0.8, th: 0.03, lean: 0.62, Dv: _dv, seed: 2.7, P: [[0, 1.1], [0.36, 0.4], [0.6, 0.8], [0.95, 0.35], [1.26, 0.7], [1.62, 0.35]] });   // (leaning away behind her: the near side stays short of her head)
        tongues(bkTng, LC, UP, ai, t, py, { n: 5, T: 0.36, fl: D.fl + 0.1, lvf: (em) => land(D, em, 0) * Math.min(1, surgeD(em)), up: 1.0, out: 1.25, r: 0.06, r0: R * 0.75, seed: 83, wall: true, bi: Q.x });
        /* streaks off the skirt's rim and the wall */
        const RC = (LO ? 22 : 52) * NK; for (let q = Math.max(0, Math.ceil((ai - 0.55) * RC)); q <= Math.floor(Math.min(ai, D.fl) * RC); q++) { const tk = q / RC, a = ai - tk, lk = land(D, tk, 0.4); if (lk < 0.2 || H(q, 121) > lk) continue;
          const an = TAU * H(q, 122), up = 1.2 + 1.6 * H(q, 123), out = 1.1 + 2.2 * H(q, 124), cx = Math.cos(an), cz = Math.sin(an); _p0.set(LC.x + cx * 0.12, LC.y + 0.03, LC.z + cz * 0.12);
          streak(_p0, cx * out, up, cz * out, a, 0.015 + 0.012 * H(q, 125), 0.36 + 0.16 * H(q, 126), py, t, 0.1); }
        /* wide sheets down the wall behind her */
        const NW = LO ? 3 : 4; for (let k = 0; k < NW; k++) { const hk = (c) => H(k * 29 + 13, 130 + c), a = ai - 0.05 - 0.3 * hk(0), xo = (k - (NW - 1) / 2) * 0.13 + 0.05 * (hk(1) - 0.5);
          wallAt(t, hdx + xo, hdy - 0.02 - 0.08 * hk(2), _p0, _n0); _wd.copy(_p0).sub(STO).normalize(); const len = 0.5 + 0.4 * hk(3), n = pathWall(_wd, t, len, k * 4.1 + 3, py);
          ribbon(bkRun, n, len, a, D.fl, 1.6 + 1.0 * hk(4), 0.026 + 0.02 * hk(5), k * 9.1 + 3, t); if (k === 1) PL.Dw.set(RP[n - 1].x + Q.z.x * 0.12, py, RP[n - 1].z + Q.z.z * 0.12); }
        /* runnels over her shoulders and down her arms and back */
        const NB = 4; for (let k = 0; k < NB; k++) { const hk = (c) => H(k * 37 + 17, 140 + c), a = ai - 0.08 - 0.35 * hk(0), left = k % 2 === 0, sg2 = left ? 1 : -1;
          _bi.copy(F.out).multiplyScalar(sg2 * (0.5 + 0.5 * hk(1))).addScaledVector(F.fr, -0.2 - 0.7 * hk(2)).normalize();
          _t1.copy(left ? F.sL : F.sR).lerp(left ? F.eL : F.eR, 0.25 * hk(3)); _t2.set(0, 0.9, 0).addScaledVector(_bi, 0.4).normalize(); onHer(_t1, _t2, _p0);
          const len = 0.26 + 0.3 * hk(4), n = pathHer(_p0, _bi, len, k * 3.3 + 7), off = END.off, done = ribbon(bkRun, n, len, a, D.fl, 1.6 + 1.2 * hk(5), 0.026 + 0.016 * hk(6), k * 6.7 + 9, t, 0.016);
          if (done && off && a < D.fl + 2.6) drips(a - 3 * len / 2.2, 0.3 + 0.2 * hk(7), k * 41 + 9, py, t, 0.007); } }
      if (ai > 0) mist(LD, ai, t, D.fl, 0, MST_N - 2, 1);
      PL.D.set(LD.x + Q.z.x * 0.28, py, LD.z + Q.z.z * 0.28); PL.D1.copy(PL.D).addScaledVector(Q.x, 0.34); PL.D2.copy(PL.D).addScaledVector(Q.x, -0.36); if (PL.Dw.lengthSq() === 0) PL.Dw.set(LD.x, py, LD.z);
      DBG.D = { tf: +D.tf.toFixed(3), L: LD.toArray().map((v) => +v.toFixed(3)), M: st.M.toArray().map((v) => +v.toFixed(3)), ri: +(st.ri || 0).toFixed(3), on: st.on }; }
    /* --- the pool: a low crown where each landing starts --- */
    for (const [tl, sg, pl] of LAND) { const a = t - tl; if (a < 0 || a > 0.7) continue; const P = PL[pl]; if (P.lengthSq() === 0) continue; const e = sm(0, 0.12, a) * (1 - sm(0.25, 0.7, a)); _p0.set(P.x, py + 0.002, P.z);
      shell(bkShell, _p0, UP, { R: (0.07 + 0.1 * sg) * (0.4 + 0.9 * sm(0, 0.5, a)), Hh: (0.05 + 0.09 * sg) * e, r0: 0.02 + 0.03 * sg, th: 0.012, lean: 0, seed: tl * 3.3, e: t * 0.6, droop: 0.5 + 1.2 * sm(0.2, 0.7, a), py, m: 4 }); }
    bkCol.end(); bkDel.end(); bkShell.end(); bkTng.end(); bkRun.end();
    for (let q = stkUsed; q < STK_N; q++) stk.setMatrixAt(q, _kM.makeScale(0, 0, 0)); stk.instanceMatrix.needsUpdate = true; DBG.stk = stkUsed;
    DBG.ms = performance.now() - T0;
  }
  function landAt(t) { LOUT.length = 0; let n = 0;
    for (const [tl, sg, pl] of LAND) { const a = t - tl; if (a < 0 || a > 2.5) continue; const P = PL[pl]; if (n >= 6) break; const o = LP[n++]; o.x = P.x; o.z = P.z; o.age = a; o.strength = sg; LOUT.push(o); }
    LOUT.sort((a, b) => b.strength - a.strength); return LOUT; }
  const AIM = { A: TA, Ah: LA, B: LB, D: LD };   // (A: where the stream is landing now, its walk off her included; Ah: the spot on her shoulder)
  window.__spew21 = { on: true, T: { gulp: typeof T_GULP !== "undefined" ? T_GULP : -1, splash: T_SPLASH, rise: T_RISE, flood: T_FLOOD, sub: T_SUB, still: T_STILL, evs0: T_EVS0, evs1: T_EVS1 }, A, B, D, dbg: () => ({ run: DBG.run, lx: DBG.lx, rx: DBG.rx, ms: +DBG.ms.toFixed(3), stk: DBG.stk, pool: DBG.pool, A: DBG.A, B: DBG.B, D: DBG.D, rings: [bkCol.j, bkDel.j, bkShell.j, bkTng.j, bkRun.j] }), land: (t) => landAt(t).map((o) => ({ x: +o.x.toFixed(2), z: +o.z.toFixed(2), age: +o.age.toFixed(2), strength: o.strength })), hits: () => spew21HitsAt(), impacts: () => spew21Impacts() };
  return { A, B, D, ok, frame, poolFrame, landAt, grp, AIM };
})();
/* (12dz) is this gush drawn here? then 12dz skips its own stream, crown, drops and film runs for it */
function spew21Owns(i, gi) { if (!S21) return false; for (const s of [S21.A, S21.B, S21.D]) if (s.i === i && s.gi === gi) return true; return false; }
/* (12dz) is this SPR_HITS row (its landing time, its spewer's key) one of the three? */
function spew21OwnsHit(th, key) { if (!S21) return false; for (const s of [S21.A, S21.B, S21.D]) if (s.key === key && Math.abs(th - s.tg - 0.16) < 1e-6) return true; return false; }
function spew21Frame(t) { if (S21) { S21.poolFrame(t); S21.frame(t); } }
/* (wear20, 12d2) where fluid is landing on the pool at scene time t: up to 6 of { x, z, age (s since that landing began, kept to 2.5), strength 0..1 },
   strongest first; the same array and objects each call. The places follow this frame's pose (call it at render time) */
function spew21LandAt(t) { return S21 ? S21.landAt(t) : []; }
/* (wear20, 11d) rows like SPR_HITS for the three: [t the first fluid reaches her, flow s, spewer key, part]. B's splash lands on her right
   shoulder and her hair (not her forearm); the deluge is flow > 1.4 */
function spew21HitsAt() { if (!S21) return []; const { A, B, D } = S21, o = [];
  if (S21.ok(A)) o.push([A.tg + 0.17, A.fl, "S1", "shoulderL"], [A.tg + 0.3, A.fl, "S1", "armL"], [A.tg + 0.4, A.fl * 0.7, "S1", "back"]);
  if (S21.ok(B)) o.push([B.tg + 0.42, 0.5, "S2", "shoulderR"], [B.tg + 0.45, 0.35, "S2", "head"]);
  if (S21.ok(D)) o.push([D.tg + 0.3, D.fl, "S4", "back"]); return o; }
/* (end20) when and how hard each lands on her: t0 first contact, t1 the flow's end on her, k strength 0..1, surge s (the hardest part, at the
   start), part, from: "A" her left / "B" her right / "above" */
function spew21Impacts() { if (!S21) return []; const { A, B, D } = S21, o = [];
  if (S21.ok(A)) o.push({ key: "A", t0: A.tg + 0.17, t1: A.tg + 0.17 + A.fl, k: 1, surge: 0.3, part: "shoulderL", from: "A" });
  if (S21.ok(B)) o.push({ key: "B", t0: B.tg + 0.4, t1: B.tg + 0.4 + B.fl, k: 0.4, surge: 0.25, part: "shoulderR", from: "B" });
  if (S21.ok(D)) o.push({ key: "D", t0: D.tg + 0.3, t1: D.tg + 0.3 + D.fl, k: 1, surge: 0.4, part: "back", from: "above" }); return o; }
/* (acid18, 12dz) where each of the three lands, as of the last frame drawn (world): key "A" (on her left shoulder), "B" (on the wall beside her
   head), "D" (her upper back, by the wall). For turning a mouth onto it. null when off */
function spew21Aim(key) { return S21 ? S21.AIM[key] : null; }
