/* ---------- round 14b (session "gul14s"): her silhouette deforms under each gullet ring ----------
   v36's rings wrapped the wall onto her outline but her body kept its shape. Now, where a ring (12a5 gulWave) sits on her, her whole
   cross-section is squeezed in toward the gullet's centre line, and just outside its band she bulges out a little (squeezed flesh and cloth,
   not shrunk). It is ONE radial factor per point along the tube, k(s), the same for every part of her at that place (body, clothes, gear, tail,
   hair, braids, both model sets): no body part is shaped on its own.
   * The map, per ring i (centre c on the centre line at arc length m, tangent T, curvature vector K, half-width w, depth d):
       a = (p - c).T, q = p - c - aT - a^2 K / 2, s = a / (1 - q.K)           (arc length past the ring's middle: the coil bends, R ~ 1 m)
       r = the part of (p - c - sT - s^2 K / 2) across the tube's tangent there (T + sK): p' = p + (k(s) - 1) r
       k(s) = 1 + d * gate(m + s) * (-GSQ_IN * prof(s) + GSQ_OUT * bulge(s) * (1 - prof(s)))
     prof and bulge are 12a5's own (gulwProf: a flat top a third of the half-width and a smootherstep shoulder, the leading side longer; the
     bulge 1.3 half-widths out), gate is 12a gulPass's (not on the throat's weld nor the cardia's mouth), and the depth fades in and out with
     gulPass's gwF. So the ring that closes the wall is the ring that squeezes her. Rings are applied one after another (oldest first).
     Normals: the map's Jacobian (radial scale k, its slope k' along the tube): n' = T (n.T - k' (n.r) / k) + n_perp / k, so the pinch lights.
   * Where: a vertex stage on every material of hers (cmat's cache: both model sets; 08_character), after skinning, in world space; the uniforms
     GSQU are set per frame from the pose's time (gsqFrame, 17_game). The JS twin gsqWarp is the same map on the CPU (clip_check through
     window.__clip.squash), and gsqCaps maps her proxy capsules (11b updateBodyProxy: the ends mapped; a capsule a ring touches gets the
     radius of its mapped surface about the mapped axis, gsqCapR), so the wall's wrap, the tentacles, strands and lobes see the same
     squeezed shape. 12b's body track maps its capsule ends too.
   * Off: no ring on her (k = 1 beyond 2.3 half-widths), gulwave=classic (no rings), outside the gullet (the gate; no rings before T_GULP + 0.3
     or after T_FALL), and localStorage `snaptrap-gulsquash` = "off" (A/B; default on). Pure in t (seek-safe).
   * Her outline (the styles' normal pass, gsqNormalPass) and her lantern shadow (GSQ_DM) pinch too (round 14b3). */
const GSQ_ON = GULWAVE && (() => { try { return localStorage.getItem("snaptrap-gulsquash") !== "off"; } catch (e) { return true; } })();
const GSQ_IN = GUL_PERI ? 0.5 : 0.34, GSQ_OUT = 0.11, GSQ_BW = 1.6, GSQ_CW = 1.0;   // squeeze at full depth (share of her distance from the axis), the bulge outside the band, her band's width (x the ring's), the proxy's look-around (radii)
const GSQ_SPHW = 0.16, GSQ_SPHR = 0.32;   // (round 18, sph18: the sphincters' band on her, half-width, and how far round its axis it reaches, m)
const GSQ_SPRING = 0.42, GSQ_SPRW = 2.6, GSQ_CREASE = 0.38;   // (round 16, b16g, BOLD_GUL: the spring-back behind a ring (share of the squeeze held, over this many half-widths), the crease's shading at its band)
/* round 18 ("gul18", GUL_WRACK): SHE conforms to the ring, not the wall to her. Each wrack ring has its own round profile along the tube,
   R(s) = GUL_R (1 - WR_C q(s)) (12a5; q with its slow spring-back tail); per ring a fit table over s (GSQ_FN bins from -GSQ_FB to +GSQ_FF of
   her band's half-width): wherever her widest point about the tube's axis at s (E(s), from her unsquashed proxy capsules, 11b) would stand
   past R(s) - GSQ_FG, her whole cross-section there is squeezed further, k = (R - GSQ_FG) / E, never under GSQ_KMIN; soft-min with the
   ring's own squeeze. One factor per position along the tube, as always. The table is rebuilt with every proxy build (gsqCaps with radii:
   her pose at that time, so pure in t) and goes to the shader as uGsqF. Her band is the wall's own ring (GSQ_WBW), not 1.6 x wider. */
const GSQ_FDF = 0.15, GSQ_FN = 32, GSQ_FB = 2.6, GSQ_FF = 1.2, GSQ_FG = 0.012, GSQ_KMIN = GUL_PERI ? 0.5 : 0.55, GSQ_PDRAPE = 0.95, GSQ_WBW = 1.0, GSQ_SMK = 0.04;
const GSQ_FIT = { t: NaN, n: 0, F: new Float64Array(GULW_MAXR * GSQ_FN).fill(1), E: new Float64Array(GSQ_FN), E0: new Float64Array(GSQ_FN), ER: new Float64Array(GULW_MAXR * GSQ_FN) };   // (ER: r6 peri, each slot's raw widest per bin)
const GSQ = { t: NaN, n: 0, C: new Float64Array(GULW_MAXR * 3), T: new Float64Array(GULW_MAXR * 3), K: new Float64Array(GULW_MAXR * 3), P: new Float64Array(GULW_MAXR * 4) };
const GSQU = { uGsqN: { value: 0 }, uGsqC: { value: Array.from({ length: GULW_MAXR }, () => new V()) }, uGsqT: { value: Array.from({ length: GULW_MAXR }, () => new V(0, 1, 0)) },
  uGsqK: { value: Array.from({ length: GULW_MAXR }, () => new V()) }, uGsqP: { value: Array.from({ length: GULW_MAXR }, () => new THREE.Vector4(0, 0.3, 0, 0)) },
  uGsqA: { value: new V(GSQ_IN, GSQ_OUT, GUL_LEN) }, uGsqF: { value: Array.from({ length: GULW_MAXR * GSQ_FN / 4 }, () => new THREE.Vector4(1, 1, 1, 1)) } };
const _gqA = new V(), _gqB = new V();
/* a slot's centre, tangent and curvature at arc length m */
function gsqSlot(n, m) { const u = clamp(m / GUL_LEN, 0, 1), du = 0.06 / GUL_LEN, ua = Math.max(0, u - du), ub = Math.min(1, u + du);
  const c = gulletCurve.getPointAt(u), T = gulletCurve.getTangentAt(u); _gqA.copy(gulletCurve.getTangentAt(ua)); _gqB.copy(gulletCurve.getTangentAt(ub));
  const ik = 1 / ((ub - ua) * GUL_LEN);
  GSQ.C[n * 3] = c.x; GSQ.C[n * 3 + 1] = c.y; GSQ.C[n * 3 + 2] = c.z; GSQ.T[n * 3] = T.x; GSQ.T[n * 3 + 1] = T.y; GSQ.T[n * 3 + 2] = T.z;
  GSQ.K[n * 3] = (_gqB.x - _gqA.x) * ik; GSQ.K[n * 3 + 1] = (_gqB.y - _gqA.y) * ik; GSQ.K[n * 3 + 2] = (_gqB.z - _gqA.z) * ik; }
const WR_GSW = 0.8;   // (gul18 r4: a grip slot's fit bins span -2.6 .. +1.2 of this, m)
/* the rings on her at scene time t (memoised on t): centre, tangent, curvature, (m, half-width, depth) */
function gsqAt(t) {
  if (GSQ.t === t) return GSQ; GSQ.t = t; GSQ.n = 0;
  if (!GSQ_ON || !(t > T_GULP + 0.3 && t < T_FALL + 0.6)) return GSQ;
  const f = sm(T_IN - 0.3, T_IN + 0.5, t) * (1 - sm(T_FALL + 0.2, T_FALL + 0.6, t)); if (f <= 0) return GSQ;   // (12a gulPass's gwF)
  if (GUL_WRACK) { const d = gulGripOn(t) * f * (GUL_PERI ? 1 + 9 * periHoldSq(t) : 1); if (d >= 1e-3)   // (round 18 r6, peri: the choke's hold and the slam crush her too, ~40%: their own squeeze, the waves' drape x10)
    for (const ty of [-2, -1, -3]) {   // (gul18 r4: the grip, slots 0-2 (12a5 gulGripSlotW): flat along her, her own fit into its round bore; the rings soft-min with it, gsqRing)
    const n = GSQ.n, mg = herM(t) + WR_GRIPC + gulGripSlotO(ty); gsqSlot(n, mg); GSQ.P[n * 4] = mg; GSQ.P[n * 4 + 1] = WR_GSW; GSQ.P[n * 4 + 2] = d; GSQ.P[n * 4 + 3] = ty; GSQ.n = n + 1; } }
  const hmq = GUL_PERI ? herM(t) : 0;
  for (const g of gulWave(t).rings) { const d = g.depth * f; if (d < 1e-3 || (GUL_PERI && Math.abs(g.m - hmq) > 2.0) || GSQ.n >= GULW_MAXR) continue;   // (round 18 r6, peri: a wave far up or down the tube from her has no slot: it cannot reach her)
    const n = GSQ.n; gsqSlot(n, g.m);
    GSQ.P[n * 4] = g.m; GSQ.P[n * 4 + 1] = g.width * (GUL_WRACK ? GSQ_WBW : GSQ_BW); GSQ.P[n * 4 + 2] = d * (2 - d); GSQ.P[n * 4 + 3] = 0; GSQ.n = n + 1; }   // (her band wider than the wall's ring; the depth eased toward full)
  // round 18 (sph18, "Grip: slam"): the sphincters squeeze her the same way: one radial factor per height about the ring's own axis, the
  // same for every part of her there, peaking on each slam (10_pose spsSq). P.w = 1: not gated to the gullet's middle, no spring-back, no
  // wrack fit, and only within GSQ_SPHR of its axis (her legs sprawled in the stomach were pushed out through the wall by its bulge, 50.85)
  if (SPH_SLAM_SQ) for (const r of ["thr", "car"]) { const d = spsSq(r, t); if (d < 1e-3 || GSQ.n >= GULW_MAXR) continue;
    const n = GSQ.n, rg = r === "thr" ? throatRing : cardiaRing, ax = SPH_AX[r];
    GSQ.C[n * 3] = rg.position.x; GSQ.C[n * 3 + 1] = rg.position.y; GSQ.C[n * 3 + 2] = rg.position.z; GSQ.T[n * 3] = ax.x; GSQ.T[n * 3 + 1] = ax.y; GSQ.T[n * 3 + 2] = ax.z;
    GSQ.K[n * 3] = GSQ.K[n * 3 + 1] = GSQ.K[n * 3 + 2] = 0; GSQ.P[n * 4] = 1; GSQ.P[n * 4 + 1] = GSQ_SPHW; GSQ.P[n * 4 + 2] = d; GSQ.P[n * 4 + 3] = 1; GSQ.n = n + 1; }
  return GSQ;
}
/* one ring's radial factor at s (metres along the tube past its middle) */
function gsqK(i, s) {
  const P = GSQ.P, m = P[i * 4], w = P[i * 4 + 1], d = P[i * 4 + 2], mv = m + s, L = GUL_LEN;
  const sph = P[i * 4 + 3] > 0.5, gate = sph ? 1 : sm(0.08, 0.4, mv) * (1 - sm(L - 0.6, L - 0.25, mv)); if (gate <= 0) return 1;
  const ty = P[i * 4 + 3]; if (ty < -0.5) { const sw = gulGripSlotW(ty, s), pr = sw * gulGripProf(s + gulGripSlotO(ty)); if (pr <= 0) return 1; const k = 1 - WR_GSQ * d * gate * pr; if (GSQ_FIT.n !== GSQ.n) return k;   // (gul18 r4: a grip slot: its share of the grip, and of her fit)
    const f = 1 - sw * gate * sm(0.001, GSQ_FDF, d) * (1 - gsqFitAt(i, s / w)); return f >= k ? k : gsqSmin(k, f); }
  const a = Math.abs(s) / (w * (s > 0 ? 1.15 : 0.9)); let pr = a >= 1 ? 0 : 1 - sst(a);   // (round 16: a rounded dip, no flat-bottomed cinch: flesh giving, not a band drawn tight)
  if (sph) { /* (sph18: no spring-back) */ }
  else if (GUL_WRACK) { const dd = -s / w; if (dd > 0.33) pr = Math.max(pr, WR_SPR * Math.exp(-(dd - 0.33) / WR_SPRW) * sm(0.33, 0.9, dd)); }   // (gul18: the slow spring-back, stiffness 0.14, as the wall's: 12a5 wrTail)
  else if (BOLD_GUL && s < 0) pr += (1 - pr) * GSQ_SPRING * (1 - sst(-s / (w * GSQ_SPRW)));   // (b16g: behind the ring she springs back slowly, the flesh it has passed still giving)
  const e = Math.abs(s) / w - 1.3, bg = Math.exp(-e * e / 0.18) * (1 - sm(1.9, 2.3, Math.abs(s) / w));
  const k = 1 + d * gate * (-GSQ_IN * pr + GSQ_OUT * bg * (1 - pr));
  if (sph || !GUL_WRACK || GSQ_FIT.n !== GSQ.n) return k;
  const f = 1 - gate * sm(0.001, GSQ_FDF, d) * (1 - gsqFitAt(i, s / w)); return f >= k ? k : gsqSmin(k, f);   // (gul18 r2: the fit fades with the ring's depth: a ring dropped at depth 1e-3 took its whole fit with it in one frame, 29.21 s, her trunk 56 mm)
}
/* (gul18) a soft min (C1), and the fit table read at u = s / (her band's half-width) */
function gsqSmin(a, b) { const h = Math.max(GSQ_SMK - Math.abs(a - b), 0) / GSQ_SMK; return Math.min(a, b) - h * h * GSQ_SMK * 0.25; }
function gsqFitAt(i, u) { const x = (u + GSQ_FB) / (GSQ_FB + GSQ_FF) * (GSQ_FN - 1); if (x <= 0 || x >= GSQ_FN - 1) return 1;
  const j = Math.floor(x), f = x - j, F = GSQ_FIT.F, o = i * GSQ_FN; return F[o + j] + (F[o + j + 1] - F[o + j]) * f; }
/* (gul18) build the fit tables from her unsquashed capsules (A, B, radii R0; n of them), for the rings gsqAt last found. Returns true if any
   table changed. */
const _gfE = new Float64Array(GSQ_FN), _gfH = new Float64Array(GSQ_FN), GSQ_KHEAD = 0.8, GSQ_HPAD = 0.03, GSQ_HSPILL = 0.25;   // (gul18 r5: the head's bins padded 3 cm (was 12) and a quarter (was half) onto the next: it held her shoulders at 0.8)
   // (gul18 final: her head's bins never under 0.8: crushed, never cartoon-flat; still one factor per height)
function gsqFitBuild(A, B, R0, n) {
  const FT = GSQ_FIT, F = FT.F, C = GSQ.C, T = GSQ.T, K = GSQ.K, P = GSQ.P, NB = GSQ_FN, du = (GSQ_FB + GSQ_FF) / (NB - 1); let changed = FT.n !== GSQ.n;
  for (let i = 0; i < GSQ.n; i++) {
    if (P[i * 4 + 3] > 0.5) { for (let j = 0, o2 = i * NB; j < NB; j++) { if (F[o2 + j] !== 1) changed = true; F[o2 + j] = 1; } continue; }   // (sph18: a sphincter's ring, no fit)
    const o = i * 3, tx = T[o], ty = T[o + 1], tz = T[o + 2], kx = K[o], ky = K[o + 1], kz = K[o + 2], m = P[i * 4], w = P[i * 4 + 1], d = P[i * 4 + 2], E = _gfE; E.fill(0); _gfH.fill(0);
    for (let c = 0, q = 0; c < n; c++, q += 3) { const hd = BP.cl && BP.cl[c] === 1 && !/^hair/.test(BP.part[c]), r = R0[c],   /* (gul18 r5: the head floor from her head, muzzle and ears only: the hair down her back spread it onto her shoulders) */ ax = A[q], ay = A[q + 1], az = A[q + 2], bx = B[q], by = B[q + 1], bz = B[q + 2], L = Math.hypot(bx - ax, by - ay, bz - az), ns = Math.max(1, Math.ceil(L / 0.04));
      for (let f = 0; f <= ns; f++) { const u = f / ns, x = ax + (bx - ax) * u - C[o], y = ay + (by - ay) * u - C[o + 1], z = az + (bz - az) * u - C[o + 2], a = x * tx + y * ty + z * tz;
        const qk = (x - a * tx - 0.5 * a * a * kx) * kx + (y - a * ty - 0.5 * a * a * ky) * ky + (z - a * tz - 0.5 * a * a * kz) * kz, sv = a / Math.max(0.6, 1 - qk);
        let sx = tx + sv * kx, sy = ty + sv * ky, sz = tz + sv * kz; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
        let rx = x - sv * tx - 0.5 * sv * sv * kx, ry = y - sv * ty - 0.5 * sv * sv * ky, rz = z - sv * tz - 0.5 * sv * sv * kz; const rt = rx * sx + ry * sy + rz * sz; rx -= rt * sx; ry -= rt * sy; rz -= rt * sz;
        const rho = Math.hypot(rx, ry, rz), u0 = (sv - r) / w, u1 = (sv + r) / w;
        for (let j = Math.max(0, Math.ceil((u0 + GSQ_FB) / du)); j <= Math.min(NB - 1, Math.floor((u1 + GSQ_FB) / du)); j++) { const ds = (j * du - GSQ_FB) * w - sv, e = rho + Math.sqrt(Math.max(0, r * r - ds * ds)); if (e > E[j]) E[j] = e; } if (hd) for (let j = Math.max(0, Math.floor((u0 - GSQ_HPAD / w + GSQ_FB) / du)); j <= Math.min(NB - 1, Math.ceil((u1 + GSQ_HPAD / w + GSQ_FB) / du)); j++) _gfH[j] = 1; } }
    // the ring's own radius at each bin (12a5 wrProf with its tail: the wall 12a closes to it), and the factor that fits her inside it
    const g = { m, width: w / GSQ_WBW }, o2 = i * NB;
    for (let j = 0; j < NB; j++) { const sv = (j * du - GSQ_FB) * w, R = GUL_R * (1 - WR_C * d * (P[i * 4 + 3] < -0.5 ? WR_GRIP * gulGripProf(sv + gulGripSlotO(P[i * 4 + 3])) : wrProf(m + sv, g, 1))), e = E[j];
      if (i === 0) FT.E0[j] = e; FT.ER[o2 + j] = e; FT.E[j] = e > 1e-3 ? clamp((R - GSQ_FG) / e, GSQ_KMIN, 1) : 1; }
    // smoothed along the tube (three [1 2 1] passes, then never steeper than 0.9 per metre): no kinks in her where her width changes
    const S = FT.E; for (let it = 0; it < 3; it++) { let pv = S[0]; for (let j = 0; j < NB; j++) { const c = S[j], nx = j + 1 < NB ? S[j + 1] : c; S[j] = Math.min(c, 0.25 * pv + 0.5 * c + 0.25 * nx); pv = c; } }
    const sl = 0.9 * du * w; for (let j = 1; j < NB; j++) S[j] = Math.min(S[j], S[j - 1] + sl); for (let j = NB - 2; j >= 0; j--) S[j] = Math.min(S[j], S[j + 1] + sl);
    for (let j = 0; j < NB; j++) { const hj = Math.max(_gfH[j], GSQ_HSPILL * (j > 0 ? _gfH[j - 1] : 0), GSQ_HSPILL * (j + 1 < NB ? _gfH[j + 1] : 0)), v = Math.max(GSQ_KMIN + (GSQ_KHEAD - GSQ_KMIN) * hj, 1 - (1 - S[j]) * sm(0, 3, j) * sm(0, 3, NB - 1 - j), GUL_PERI && P[i * 4 + 3] < -0.5 ? GSQ_PDRAPE : 0); if (Math.abs(F[o2 + j] - v) > 1e-9) changed = true; F[o2 + j] = v; } }   // (round 18 r6, peri: the grip is a drape: it never fits her in by more than 5%)
  FT.n = GSQ.n; FT.t = GSQ.t; return changed;
}
/* round 18 r6 (peri): her squashed outline at arc length m: her widest point about the tube's axis there (the grip slots' raw fit bins, from her
   unsquashed capsules) times the squash there (one factor per position: exactly her drawn body's). 0 if no table is current for t. The wall under a
   wave closes onto this, not onto her capsules: one capsule has one radius, so a thigh half in the wave kept its fat end's radius all along it */
function gsqOutline(t, m) {
  const FT = GSQ_FIT, P = GSQ.P; if (!GUL_PERI || GSQ.t !== t || FT.t !== t || FT.n !== GSQ.n) return 0;
  let e = 0, kg = 1, kr = 1; const du = (GSQ_FB + GSQ_FF) / (GSQ_FN - 1);
  for (let i = 0; i < GSQ.n; i++) { const ty = P[i * 4 + 3], s = m - P[i * 4]; if (ty > 0.5) continue; const k = gsqK(i, s);
    if (ty < -0.5) { kg *= k; const x = (s / P[i * 4 + 1] + GSQ_FB) / du; if (x >= 0 && x <= GSQ_FN - 1) { const j = Math.min(GSQ_FN - 2, Math.floor(x)), f = x - j, o = i * GSQ_FN; e = Math.max(e, FT.ER[o + j] + (FT.ER[o + j + 1] - FT.ER[o + j]) * f); } }
    else kr = Math.min(kr, k); }
  return e * Math.min(kg, kr);
}
/* the map for one ring: (x, y, z) -> out (and its s into _gsS); returns k */
const _gsO = new Float64Array(3); let _gsS = 0, _gsKG = 1;
function gsqRing(i, x, y, z, out) {
  const C = GSQ.C, T = GSQ.T, K = GSQ.K, o = i * 3, tx = T[o], ty = T[o + 1], tz = T[o + 2], kx = K[o], ky = K[o + 1], kz = K[o + 2];
  const px = x - C[o], py = y - C[o + 1], pz = z - C[o + 2], a = px * tx + py * ty + pz * tz;
  const qk = (px - a * tx - 0.5 * a * a * kx) * kx + (py - a * ty - 0.5 * a * a * ky) * ky + (pz - a * tz - 0.5 * a * a * kz) * kz;
  const s = a / Math.max(0.6, 1 - qk); _gsS = s;
  let k = gsqK(i, s); const pw = GSQ.P[i * 4 + 3]; if (pw < -0.5) _gsKG *= k; else if (pw < 0.5 && _gsKG < 1) k = Math.min(1, gsqSmin(k, _gsKG) / _gsKG);   // (gul18 r4: a ring on top of the grip: her squash the deeper of the two, not their product)
  out[0] = x; out[1] = y; out[2] = z; if (k === 1) return 1;
  let sx = tx + s * kx, sy = ty + s * ky, sz = tz + s * kz; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
  let rx = px - s * tx - 0.5 * s * s * kx, ry = py - s * ty - 0.5 * s * s * ky, rz = pz - s * tz - 0.5 * s * s * kz; const rt = rx * sx + ry * sy + rz * sz;
  rx -= rt * sx; ry -= rt * sy; rz -= rt * sz;
  const kk = GSQ.P[i * 4 + 3] > 0.5 ? 1 + (k - 1) * (1 - sm(GSQ_SPHR, 1.6 * GSQ_SPHR, Math.hypot(rx, ry, rz))) : k;   // (sph18: a sphincter's ring: only what is within GSQ_SPHR of its axis)
  out[0] = x + (kk - 1) * rx; out[1] = y + (kk - 1) * ry; out[2] = z + (kk - 1) * rz; return kk;
}
/* the whole map at the time gsqAt was last called for: (x, y, z) -> out */
function gsqWarp(x, y, z, out) { out[0] = x; out[1] = y; out[2] = z; _gsKG = 1; for (let i = 0; i < GSQ.n; i++) gsqRing(i, out[0], out[1], out[2], out); return out; }
/* a flat array of points (x, y, z, ...) in place, at scene time t (clip_check's CPU-skinned vertices) */
function gsqWarpArray(P, t) { gsqAt(t); if (!GSQ.n) return 0; let mv = 0;
  for (let j = 0; j < P.length; j += 3) { gsqWarp(P[j], P[j + 1], P[j + 2], _gsO); const d = Math.hypot(_gsO[0] - P[j], _gsO[1] - P[j + 1], _gsO[2] - P[j + 2]); if (d > mv) mv = d; P[j] = _gsO[0]; P[j + 1] = _gsO[1]; P[j + 2] = _gsO[2]; }
  return mv; }
/* her proxy capsules at scene time t: ends mapped; radius (from R0) scaled by the largest k of the axis within GSQ_CW radii along it, plus how far
   the mapped axis bows off the straight line between the mapped ends (so every mapped vertex stays inside: the wall's wrap never goes through her) */
const _gsE = new Float64Array(3), _gsF = new Float64Array(3), _gsM = new Float64Array(3);
/* a touched capsule's radius after the map: the farthest of its mapped surface (rings of GSQ_NA points every radius along it, and its
   two end caps' poles) from the mapped axis segment (_gsE.._gsF), plus a little for the chords between samples. The map is smooth and
   keeps her parts' order round the axis, so the mapped surface bounds the mapped inside: every vertex the capsule covered stays covered. */
const GSQ_NA = 8, _gsU = new V(), _gsV = new V(), _gsW = new V(); let _gsXA = 0, _gsXB = 0;
function gsqCapR(ax, ay, az, bx, by, bz, r) {
  _gsW.set(bx - ax, by - ay, bz - az); const L = _gsW.length(); if (L > 1e-6) _gsW.multiplyScalar(1 / L); else _gsW.set(0, 1, 0);
  _gsU.set(1, 0, 0); if (Math.abs(_gsW.x) > 0.9) _gsU.set(0, 1, 0); _gsU.cross(_gsW).normalize(); _gsV.crossVectors(_gsW, _gsU);
  const ex = _gsE[0], ey = _gsE[1], ez = _gsE[2], dx = _gsF[0] - ex, dy = _gsF[1] - ey, dz = _gsF[2] - ez, dd = dx * dx + dy * dy + dz * dz || 1e-12;
  let R = 0; const far = (x, y, z) => { gsqWarp(x, y, z, _gsM); const qx = _gsM[0] - ex, qy = _gsM[1] - ey, qz = _gsM[2] - ez, h = clamp((qx * dx + qy * dy + qz * dz) / dd, 0, 1);
    const d = Math.hypot(qx - h * dx, qy - h * dy, qz - h * dz); if (d > R) R = d; };
  const na = Math.max(1, Math.ceil(L / r));
  if (GUL_PERI) {   // (round 18 r6, peri: the wave is narrow, so the squash changes fast along a capsule and its mapped middle bends off the line through its
    // mapped ends; measured off that line the radius swelled to cover the bend (a thigh 16 cm), and the wall stood 10 cm off her crushed body. Here the
    // radius is her squashed thickness: each cross-section's farthest mapped point from its own mapped centre)
    for (let f = 0; f <= na; f++) { const u = f / na, cx = ax + (bx - ax) * u, cy = ay + (by - ay) * u, cz = az + (bz - az) * u; gsqWarp(cx, cy, cz, _gsM); const mx = _gsM[0], my = _gsM[1], mz = _gsM[2];
      for (let k = 0; k < GSQ_NA; k++) { const th = k / GSQ_NA * 2 * Math.PI, c = Math.cos(th) * r, sn = Math.sin(th) * r; gsqWarp(cx + _gsU.x * c + _gsV.x * sn, cy + _gsU.y * c + _gsV.y * sn, cz + _gsU.z * c + _gsV.z * sn, _gsM);
        const d = Math.hypot(_gsM[0] - mx, _gsM[1] - my, _gsM[2] - mz); if (d > R) R = d; } }
  } else
  for (let f = 0; f <= na; f++) { const u = f / na, cx = ax + (bx - ax) * u, cy = ay + (by - ay) * u, cz = az + (bz - az) * u;
    for (let k = 0; k < GSQ_NA; k++) { const th = k / GSQ_NA * 2 * Math.PI, c = Math.cos(th) * r, sn = Math.sin(th) * r;
      far(cx + _gsU.x * c + _gsV.x * sn, cy + _gsU.y * c + _gsV.y * sn, cz + _gsU.z * c + _gsV.z * sn); } }
  if (GUL_WRACK) {   // (gul18 r4: the squash is across the tube only, so an end cap along it keeps its reach r while the rest of the capsule thins to ~k r: the
    // caps go in as a longer axis (_gsXA / _gsXB, m past each mapped end) with the thin radius, not as a radius as fat as before the squash: that held the wall
    // ~7 cm off her squashed body. The thin capsule holds the squashed cap: an ellipsoid (r along, k r across) inside a capsule of radius k r lengthened r - k r)
    const Rs = R / Math.cos(Math.PI / GSQ_NA) + 0.002, pole = (x, y, z, ex, ey, ez) => { gsqWarp(x, y, z, _gsM); return Math.hypot(_gsM[0] - ex, _gsM[1] - ey, _gsM[2] - ez); };
    _gsXA = Math.max(0, pole(ax - _gsW.x * r, ay - _gsW.y * r, az - _gsW.z * r, ex, ey, ez) - Rs); _gsXB = Math.max(0, pole(bx + _gsW.x * r, by + _gsW.y * r, bz + _gsW.z * r, _gsF[0], _gsF[1], _gsF[2]) - Rs);
    return Rs; }
  far(ax - _gsW.x * r, ay - _gsW.y * r, az - _gsW.z * r); far(bx + _gsW.x * r, by + _gsW.y * r, bz + _gsW.z * r);
  return R / Math.cos(Math.PI / GSQ_NA) + 0.002;
}
const GSQ_CC = { t: NaN, K: null, V: null };   // (per capsule at one time: its ends and base radius in, its mapped ends and radius out; applyPose rebuilds the proxy twice a frame)
/* round 18 r6 review (gul18, GUL_PERI only): her capsules as they stand unsquashed at the last proxy build (11b), so the peri wall can lie on her
   squashed body exactly: the exits of a spoke through these, times the row's squash factor (gsqRowK: the radial map is about the tube's axis,
   so a ring scales her outline about it). The squashed proxy can't give it: a capsule the band only crosses at one end keeps its fat end's
   radius (gsqCapR), and held the crushed wall a quarter of her width off her */
const GSQ_RAWC = { t: NaN, n: 0, A: new Float64Array(64 * 3), B: new Float64Array(64 * 3), R: new Float64Array(64) };
function gsqRowK(t, m) {
  if (!GUL_PERI || GSQ.t !== t) return 1; let k = 1;   // (the rings applied one after another, as the map: their factors multiply; a bulge ahead > 1)
  for (let i = 0; i < GSQ.n; i++) { if (GSQ.P[i * 4 + 3] > 0.5) continue; k *= gsqK(i, m - GSQ.P[i * 4]); }
  return k; }
/* the farthest exit of the ray o + t d (d unit) from her unsquashed capsules in list L (n of them), each grown by margin + its wall pad; 0 if none.
   (Only capsules entered within maxEntry, as 11b bodyRayExitList) */
function gsqRawExit(L, n, ox, oy, oz, dx, dy, dz, margin, maxEntry) {
  const C = GSQ_RAWC, A = C.A, B = C.B; let best = 0;
  for (let k = 0; k < n; k++) { const i = L[k], o = i * 3, R = C.R[i] + margin + BP.wp[i];
    const ax = A[o], ay = A[o + 1], az = A[o + 2]; let ux = B[o] - ax, uy = B[o + 1] - ay, uz = B[o + 2] - az; const Ln = Math.hypot(ux, uy, uz);
    const wx = ox - ax, wy = oy - ay, wz = oz - az; let te = 0, ti = 1e9;
    const sph = (cx, cy, cz) => { const vx = ox - cx, vy = oy - cy, vz = oz - cz, b = vx * dx + vy * dy + vz * dz, q = b * b - (vx * vx + vy * vy + vz * vz - R * R); if (q < 0) return; const r = Math.sqrt(q); if (-b + r > te) { te = -b + r; ti = Math.min(ti, -b - r); } };
    sph(ax, ay, az); sph(B[o], B[o + 1], B[o + 2]);
    if (Ln > 1e-6) { ux /= Ln; uy /= Ln; uz /= Ln; const du = dx * ux + dy * uy + dz * uz, wu = wx * ux + wy * uy + wz * uz, ex = dx - du * ux, ey = dy - du * uy, ez = dz - du * uz, fx = wx - wu * ux, fy = wy - wu * uy, fz = wz - wu * uz;
      const a2 = ex * ex + ey * ey + ez * ez, b2 = 2 * (ex * fx + ey * fy + ez * fz), c2 = fx * fx + fy * fy + fz * fz - R * R, q = b2 * b2 - 4 * a2 * c2;
      if (a2 > 1e-12 && q >= 0) { const r = Math.sqrt(q), t1 = (-b2 + r) / (2 * a2), t0 = (-b2 - r) / (2 * a2), h = wu + t1 * du; if (h >= 0 && h <= Ln && t1 > te) { te = t1; ti = Math.min(ti, t0); } } }
    if (te > best && ti < maxEntry) best = te; }
  return best; }
/* her signed distance at p, from her unsquashed capsules, on a row of the tube centred at c whose squash factor is k (the point mapped back
   out by 1 / k about c, the distance scaled by k: her drawn squashed body's, to first order) */
function gsqRawSD(x, y, z, cx, cy, cz, k) {
  const C = GSQ_RAWC, A = C.A, B = C.B, ik = 1 / k, px = cx + (x - cx) * ik, py = cy + (y - cy) * ik, pz = cz + (z - cz) * ik; let m = 1e9;
  for (let i = 0; i < C.n; i++) { const o = i * 3, ax = A[o], ay = A[o + 1], az = A[o + 2], dx = B[o] - ax, dy = B[o + 1] - ay, dz = B[o + 2] - az, l2 = dx * dx + dy * dy + dz * dz;
    const h = l2 > 1e-12 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l2)) : 0, d = Math.hypot(px - ax - h * dx, py - ay - h * dy, pz - az - h * dz) - C.R[i] - BP.wp[i]; if (d < m) m = d; }
  return m * k; }
function gsqCaps(t, A, B, Rr, R0, n) {
  if (GUL_PERI && Rr && n <= 64) { const C = GSQ_RAWC; C.t = t; C.n = n; for (let i = 0; i < n * 3; i++) { C.A[i] = A[i]; C.B[i] = B[i]; } for (let i = 0; i < n; i++) C.R[i] = R0[i]; }
  gsqAt(t); if (!GSQ.n) { if (Rr) for (let i = 0; i < n; i++) Rr[i] = R0[i]; return false; }
  const C = GSQ_CC; if (Rr) { if (!C.K || C.K.length < n * 7) { C.K = new Float64Array(n * 7); C.V = new Float64Array(n * 7); C.t = NaN; } if (C.t !== t) { C.t = t; C.K.fill(NaN); } }
  if (GUL_WRACK && Rr && gsqFitBuild(A, B, R0, n)) C.K.fill(NaN);   // (gul18: her fit into the ring, from these capsules as they stand unsquashed; a new fit re-maps every capsule)
  for (let i = 0, o = 0; i < n; i++, o += 3) {
    const ax = A[o], ay = A[o + 1], az = A[o + 2], bx = B[o], by = B[o + 1], bz = B[o + 2], q = i * 7;
    if (Rr && C.K[q] === ax && C.K[q + 1] === ay && C.K[q + 2] === az && C.K[q + 3] === bx && C.K[q + 4] === by && C.K[q + 5] === bz && C.K[q + 6] === R0[i]) {
      A[o] = C.V[q]; A[o + 1] = C.V[q + 1]; A[o + 2] = C.V[q + 2]; B[o] = C.V[q + 3]; B[o + 1] = C.V[q + 4]; B[o + 2] = C.V[q + 5]; Rr[i] = C.V[q + 6]; continue; }
    gsqWarp(ax, ay, az, _gsE); gsqWarp(bx, by, bz, _gsF);
    if (Rr) { const r = R0[i]; let hit = false;   // (does any ring touch this capsule? its axis samples' k within GSQ_CW radii along it)
      for (let ri = 0; ri < GSQ.n && !hit; ri++) for (let f = 0; f <= 4 && !hit; f++) { const u = f / 4; gsqRing(ri, ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u, _gsM);
        const s = _gsS; for (let e = -2; e <= 2; e++) if (gsqK(ri, s + e * 0.5 * GSQ_CW * r) !== 1) { hit = true; break; } }
      _gsXA = _gsXB = 0; Rr[i] = hit ? gsqCapR(ax, ay, az, bx, by, bz, r) : r;
      if (_gsXA > 0 || _gsXB > 0) { let dx = _gsF[0] - _gsE[0], dy = _gsF[1] - _gsE[1], dz = _gsF[2] - _gsE[2]; const l = Math.hypot(dx, dy, dz);   // (gul18 r4: the caps' reach along her axis)
        if (l > 1e-6) { dx /= l; dy /= l; dz /= l; } else { dx = _gsW.x; dy = _gsW.y; dz = _gsW.z; }
        _gsE[0] -= dx * _gsXA; _gsE[1] -= dy * _gsXA; _gsE[2] -= dz * _gsXA; _gsF[0] += dx * _gsXB; _gsF[1] += dy * _gsXB; _gsF[2] += dz * _gsXB; }
      C.K.set([ax, ay, az, bx, by, bz, r], q); C.V.set([_gsE[0], _gsE[1], _gsE[2], _gsF[0], _gsF[1], _gsF[2], Rr[i]], q); }
    A[o] = _gsE[0]; A[o + 1] = _gsE[1]; A[o + 2] = _gsE[2]; B[o] = _gsF[0]; B[o + 1] = _gsF[1]; B[o + 2] = _gsF[2];
  }
  return true;
}
/* per frame (17_game, before the scene passes): the uniforms for the time her pose was applied for */
function gsqFrame(t) {
  const G = gsqAt(t), U = GSQU; U.uGsqN.value = G.n;
  for (let i = 0; i < G.n; i++) { U.uGsqC.value[i].fromArray(G.C, i * 3); U.uGsqT.value[i].fromArray(G.T, i * 3); U.uGsqK.value[i].fromArray(G.K, i * 3); U.uGsqP.value[i].fromArray(G.P, i * 4); }
  if (GUL_WRACK) { const ok = GSQ_FIT.n === G.n, F = GSQ_FIT.F, Q = U.uGsqF.value; for (let j = 0; j < Q.length; j++) { const o = j * 4; if (ok) Q[j].set(F[o], F[o + 1], F[o + 2], F[o + 3]); else Q[j].set(1, 1, 1, 1); } }
  return G.n;
}
/* the vertex stage (GLSL twin of gsqK / gsqRing, plus the normal) */
const GSQ_GLSL = `
#define GSQ_BOLD ${BOLD_GUL ? '1.0' : '0.0'}${GUL_WRACK ? `
uniform vec4 uGsqF[${GULW_MAXR * GSQ_FN / 4}];
float gsqFv(int i, int j) { vec4 v = uGsqF[i * ${GSQ_FN / 4} + j / 4]; int c = j - (j / 4) * 4; return c == 0 ? v.x : c == 1 ? v.y : c == 2 ? v.z : v.w; }
float gsqFit(int i, float u) { float x = (u + ${GSQ_FB.toFixed(3)}) / ${(GSQ_FB + GSQ_FF).toFixed(3)} * ${(GSQ_FN - 1).toFixed(1)}; if (x <= 0.0 || x >= ${(GSQ_FN - 1).toFixed(1)}) return 1.0;
  int j = int(floor(x)); float f = x - float(j); return mix(gsqFv(i, j), gsqFv(i, j + 1), f); }
float gsqSmin(float a, float b) { float h = max(${GSQ_SMK.toFixed(3)} - abs(a - b), 0.0) / ${GSQ_SMK.toFixed(3)}; return min(a, b) - h * h * ${(GSQ_SMK * 0.25).toFixed(4)}; }` : ""}
uniform float uGsqN; uniform vec3 uGsqC[${GULW_MAXR}]; uniform vec3 uGsqT[${GULW_MAXR}]; uniform vec3 uGsqK[${GULW_MAXR}]; uniform vec4 uGsqP[${GULW_MAXR}]; uniform vec3 uGsqA;
float gsqSm(float a, float b, float x) { float u = clamp((x - a) / (b - a), 0.0, 1.0); return u * u * (3.0 - 2.0 * u); }
float gsqSst(float u) { u = clamp(u, 0.0, 1.0); return u * u * u * (u * (u * 6.0 - 15.0) + 10.0); }
float gsqK(${GUL_WRACK ? "int i, " : ""}vec4 P, float s) {
  float mv = P.x + s, L = uGsqA.z, gate = max(gsqSm(0.08, 0.4, mv) * (1.0 - gsqSm(L - 0.6, L - 0.25, mv)), step(0.5, P.w));${GUL_WRACK ? `
  if (P.w < -0.5) { float gd = s / ${WR_GSLOT.toFixed(3)}, go = P.w < -2.5 ? ${WR_GSLOT.toFixed(3)} : P.w < -1.5 ? ${(-WR_GSLOT).toFixed(3)} : 0.0;
    float sw = (P.w < -1.5 && P.w > -2.5 && gd <= 0.0) || (P.w < -2.5 && gd >= 0.0) ? 1.0 : abs(gd) < 1.0 ? pow(cos(gd * 1.5707963), 2.0) : 0.0;
    float ga = abs(s + go) - ${WR_GRIPW.toFixed(3)}, gp = sw * (ga <= 0.0 ? 1.0 : 1.0 - gsqSst(ga / ${WR_GRIPS.toFixed(3)})); if (gp <= 0.0) return 1.0;
    float gk = 1.0 - ${WR_GSQ.toFixed(3)} * P.z * gate * gp, gf = 1.0 - sw * gate * smoothstep(0.001, ${GSQ_FDF.toFixed(3)}, P.z) * (1.0 - gsqFit(i, s / P.y)); return gf >= gk ? gk : gsqSmin(gk, gf); }` : ""}
  float a = abs(s) / (P.y * (s > 0.0 ? 1.15 : 0.9)), pr = a >= 1.0 ? 0.0 : 1.0 - gsqSst(a);
  ${GUL_WRACK ? `if (P.w < 0.5) { float dd = -s / P.y; if (dd > 0.33) pr = max(pr, ${WR_SPR.toFixed(3)} * exp(-(dd - 0.33) / ${WR_SPRW.toFixed(3)}) * gsqSm(0.33, 0.9, dd)); }` : `if (GSQ_BOLD > 0.5 && s < 0.0 && P.w < 0.5) pr += (1.0 - pr) * ${GSQ_SPRING.toFixed(3)} * (1.0 - gsqSst(-s / (P.y * ${GSQ_SPRW.toFixed(3)})));`}
  float e = abs(s) / P.y - 1.3, bg = exp(-e * e / 0.18) * (1.0 - gsqSm(1.9, 2.3, abs(s) / P.y));
  ${GUL_WRACK ? `float k = 1.0 + P.z * gate * (-uGsqA.x * pr + uGsqA.y * bg * (1.0 - pr)), f = P.w > 0.5 ? 1.0 : 1.0 - gate * smoothstep(0.001, ${GSQ_FDF.toFixed(3)}, P.z) * (1.0 - gsqFit(i, s / P.y));
  return f >= k ? k : gsqSmin(k, f);` : `return 1.0 + P.z * gate * (-uGsqA.x * pr + uGsqA.y * bg * (1.0 - pr));`}
}
float gsqCr = 0.0;   // (round 16: the crease's weight at this vertex: the band's shoulders darkest, the band itself a little)
float gsqCrK(vec4 P, float s) { if (P.w < -0.5) return 0.0; float mv = P.x + s, L = uGsqA.z, gate = max(gsqSm(0.08, 0.4, mv) * (1.0 - gsqSm(L - 0.6, L - 0.25, mv)), step(0.5, P.w));
  float a = abs(s) / (P.y * (s > 0.0 ? 1.15 : 0.9)), pr = a >= 1.0 ? 0.0 : 1.0 - gsqSst(a); return P.z * gate * (4.0 * pr * (1.0 - pr) + 0.45 * pr); }
void gsqMap(inout vec3 p, inout vec3 n) {${GUL_WRACK ? `
  float gsqKG = 1.0;` : ""}
  for (int i = 0; i < ${GULW_MAXR}; i++) {
    if (float(i) >= uGsqN) break;
    vec3 T = uGsqT[i], K = uGsqK[i], q0 = p - uGsqC[i]; float a = dot(q0, T);
    float s = a / max(0.6, 1.0 - dot(q0 - a * T - 0.5 * a * a * K, K));
    float k = gsqK(${GUL_WRACK ? "i, " : ""}uGsqP[i], s); if (k == 1.0) continue;
    float kd = (gsqK(${GUL_WRACK ? "i, " : ""}uGsqP[i], s + 0.01) - gsqK(${GUL_WRACK ? "i, " : ""}uGsqP[i], s - 0.01)) / 0.02;${GUL_WRACK ? `
    if (uGsqP[i].w < -0.5) gsqKG *= k; else if (uGsqP[i].w < 0.5 && gsqKG < 1.0) { float kc = min(1.0, gsqSmin(k, gsqKG) / gsqKG); kd = kc < 1.0 ? kd * kc / k : 0.0; k = kc; if (k == 1.0) continue; }` : ""}
    vec3 Ts = normalize(T + s * K), r = q0 - s * T - 0.5 * s * s * K; r -= Ts * dot(r, Ts);
    float fr = uGsqP[i].w > 0.5 ? 1.0 - gsqSm(${GSQ_SPHR.toFixed(3)}, ${(1.6 * GSQ_SPHR).toFixed(3)}, length(r)) : 1.0; k = 1.0 + (k - 1.0) * fr; kd *= fr;   // (sph18: a sphincter's ring: only near its axis)
    gsqCr = max(gsqCr, fr * gsqCrK(uGsqP[i], s));
    p += (k - 1.0) * r;
    float nt = dot(n, Ts); vec3 np = n - Ts * nt;
    n = normalize(Ts * (nt - kd * dot(np, r) / k) + np / k);
  }
}
`;
/* her materials: the stage after skinning (world space; the displacement back through the model matrix's rotation and uniform scale) */
function gsqPatch(sh, lit) {
  const SK = "#include <skinning_vertex>"; if (!sh.vertexShader.includes(SK)) return;
  Object.assign(sh.uniforms, GSQU);
  const nrm = lit ? `
    vec3 gsqNw = (vec4(transformedNormal, 0.0) * viewMatrix).xyz; vec3 gsqN0 = gsqNw;` : "vec3 gsqNw = vec3(0.0, 1.0, 0.0);";
  const back = lit ? `
    transformedNormal = (viewMatrix * vec4(gsqNw, 0.0)).xyz * length(gsqN0);
    #if !defined(FLAT_SHADED) && defined(USE_NORMAL_VARYING)
      vNormal = normalize(transformedNormal);
    #endif` : "";
  const cr = BOLD_GUL && lit && sh.fragmentShader.includes("#include <dithering_fragment>"), crv = cr ? " vGsqCr = gsqCr;" : "";   // (round 16, b16g: the crease: her flesh and cloth darker where the ring presses in, deepest at its shoulders)
  if (cr) { sh.uniforms.uGsqCrease = { value: GSQ_CREASE };
    sh.fragmentShader = "varying float vGsqCr; uniform float uGsqCrease;\n" + sh.fragmentShader.replace("#include <dithering_fragment>", "gl_FragColor.rgb *= 1.0 - uGsqCrease * clamp(vGsqCr, 0.0, 1.0);\n#include <dithering_fragment>"); }
  sh.vertexShader = (cr ? "varying float vGsqCr;\n" : "") + GSQ_GLSL + sh.vertexShader.replace(SK, SK + `${cr ? "\n  vGsqCr = 0.0;" : ""}
  if (uGsqN > 0.5) {
    vec3 gsqW = (modelMatrix * vec4(transformed, 1.0)).xyz, gsqW0 = gsqW;${nrm}
    gsqMap(gsqW, gsqNw);${crv}
    mat3 gsqM = mat3(modelMatrix); vec3 gsqD = gsqW - gsqW0; transformed += vec3(dot(gsqM[0], gsqD), dot(gsqM[1], gsqD), dot(gsqM[2], gsqD)) / dot(gsqM[0], gsqM[0]);${back}
  }`);
}
/* hook every material of hers (before 15_post's setSnap first wraps them: it keeps the hook it finds as its base) */
if (GSQ_ON) {
  const seen = new Set();
  char.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || seen.has(m) || m.isShaderMaterial) continue; seen.add(m);
    const base = m.onBeforeCompile, key0 = m.customProgramCacheKey(), lit = !m.isMeshBasicMaterial, phong = !!m.isMeshPhongMaterial;
    m.onBeforeCompile = (sh, r) => { if (base) base.call(m, sh, r); if (phong) sh.vertexShader = "#define USE_NORMAL_VARYING\n" + sh.vertexShader; gsqPatch(sh, lit); };
    m.customProgramCacheKey = () => key0 + "|gsq"; m.needsUpdate = true; } });
}
/* round 14b3: her outline and her shadow pinch too. The outline styles' normal pass draws the scene with one override material, so she is
   drawn into it separately with GSQ_NM (17_game gsqNormalPass); the lantern's shadow (a point light: distance cube) takes GSQ_DM as each of her
   meshes' customDistanceMaterial. Both carry the same stage as her own materials (skinning on: three drops it for unskinned meshes). */
const GSQ_NM = GSQ_ON ? new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, skinning: true }) : null, GSQ_DM = GSQ_ON ? new THREE.MeshDistanceMaterial({ skinning: true }) : null;
if (GSQ_ON) {
  GSQ_NM.onBeforeCompile = (sh) => { sh.vertexShader = "#define USE_NORMAL_VARYING\n" + sh.vertexShader; gsqPatch(sh, true); }; GSQ_NM.customProgramCacheKey = () => "gsqN";
  GSQ_DM.onBeforeCompile = (sh) => gsqPatch(sh, false); GSQ_DM.customProgramCacheKey = () => "gsqD";
  char.traverse((o) => { if (o.isMesh) o.customDistanceMaterial = GSQ_DM; });
}
const GSQ_NP = { scene: null, list: [] };
/* the normal pass's second draw: her meshes alone (as they stand, nothing reparented: the scene only lends its children list), over the depth
   of the first draw, which left her out. Returns false (nothing done) when no ring is on her: the one-draw pass then stands as before. */
function gsqNormalPass(draw) {
  if (!GSQ_ON || !(GSQU.uGsqN.value > 0) || !char.visible) return false;
  const NP = GSQ_NP; if (!NP.scene) { NP.scene = new THREE.Scene(); NP.scene.autoUpdate = false; NP.scene.overrideMaterial = GSQ_NM; }
  const L = NP.list; L.length = 0;
  char.traverse((m) => { if (!m.isMesh) return; for (let q = m; q && q !== char; q = q.parent) if (!q.visible) return; L.push(m); });
  char.visible = false; draw(); char.visible = true;
  const ac = renderer.autoClear; renderer.autoClear = false; NP.scene.children = L; renderer.render(NP.scene, cam); NP.scene.children = []; renderer.autoClear = ac;
  return true;
}
_gsqReady = true;   // (11b declares it: updateBodyProxy maps her capsules from here on)
try { window.__gsq = { GSQ, FIT: GSQ_FIT, at: gsqAt, k: gsqK, FN: GSQ_FN, FB: GSQ_FB, FF: GSQ_FF, mode: GUL_MODE }; } catch (e) {}   // (round 18: tools / probes: the rings on her and her fit)
