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
   * Off: no ring on her (k = 1 beyond 2.3 half-widths), gulwave=classic (no rings), outside the gullet (the gate; no rings before T_THROAT + 0.3
     or after T_FALL), and localStorage `snaptrap-gulsquash` = "off" (A/B; default on). Pure in t (seek-safe).
   * Her outline (the styles' normal pass, gsqNormalPass) and her lantern shadow (GSQ_DM) pinch too (round 14b3). */
const GSQ_ON = GULWAVE && (() => { try { return localStorage.getItem("snaptrap-gulsquash") !== "off"; } catch (e) { return true; } })();
const GSQ_IN = GUL_PERI ? 0.5 : 0.34, GSQ_OUT = 0.11, GSQ_BW = 1.6, GSQ_CW = 1.0;   // squeeze at full depth (share of her distance from the axis), the bulge outside the band, her band's width (x the ring's), the proxy's look-around (radii)
const GSQ_SPHW = 0.16, GSQ_SPHR = 0.32, GSQ_RUN0 = 0.55, GSQ_RUN1 = 0.75;   // (GSQ_RUN*, r7 peri: a gullet ring reaches no further from its own axis than this: on the coil's next turn (0.9 m+ off) its parabola mapped her hips into its band (37.2: her hip capsule jumped 9 cm a frame, the drawn body with it))   // (round 18, sph18: the sphincters' band on her, half-width, and how far round its axis it reaches, m)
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
  if (!GSQ_ON || !(t > T_THROAT + 0.3 && t < T_FALL + 0.6)) return GSQ;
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
        let sx = tx + sv * kx, sy = ty + sv * ky, sz = tz + sv * kz; const sl = qh3(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
        let rx = x - sv * tx - 0.5 * sv * sv * kx, ry = y - sv * ty - 0.5 * sv * sv * ky, rz = z - sv * tz - 0.5 * sv * sv * kz; const rt = rx * sx + ry * sy + rz * sz; rx -= rt * sx; ry -= rt * sy; rz -= rt * sz;
        const rho = Math.hypot(rx, ry, rz), u0 = (sv - r) / w, u1 = (sv + r) / w; if (GUL_PERI && rho > GSQ_RUN0) continue;   // (r7, peri: a part of her by the coil's next turn is not in this ring's bore: it dropped the fit, her head's cap jumped 3 cm a frame (27.53))
        for (let j = Math.max(0, Math.ceil((u0 + GSQ_FB) / du)); j <= Math.min(NB - 1, Math.floor((u1 + GSQ_FB) / du)); j++) { const ds = (j * du - GSQ_FB) * w - sv, e = rho + Math.sqrt(Math.max(0, r * r - ds * ds)); if (e > E[j]) E[j] = e; } if (hd && GUL_PERI) { const ua = u0 - GSQ_HPAD / w, ub = u1 + GSQ_HPAD / w;   // (r7, peri: the head's bins fade in over a bin's width, not a bin flipped whole as she slides: her head's cap jumped 3 cm a frame (27.53))
          for (let j = Math.max(0, Math.floor((ua + GSQ_FB) / du) - 1); j <= Math.min(NB - 1, Math.ceil((ub + GSQ_FB) / du) + 1); j++) { const uj = j * du - GSQ_FB, h = 1 - sm(0, du, Math.max(0, ua - uj, uj - ub)); if (h > _gfH[j]) _gfH[j] = h; } }
        else if (hd) for (let j = Math.max(0, Math.floor((u0 - GSQ_HPAD / w + GSQ_FB) / du)); j <= Math.min(NB - 1, Math.ceil((u1 + GSQ_HPAD / w + GSQ_FB) / du)); j++) _gfH[j] = 1; } }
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
  let sx = tx + s * kx, sy = ty + s * ky, sz = tz + s * kz; const sl = qh3(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
  let rx = px - s * tx - 0.5 * s * s * kx, ry = py - s * ty - 0.5 * s * s * ky, rz = pz - s * tz - 0.5 * s * s * kz; const rt = rx * sx + ry * sy + rz * sz;
  rx -= rt * sx; ry -= rt * sy; rz -= rt * sz;
  const kk = GSQ.P[i * 4 + 3] > 0.5 ? 1 + (k - 1) * (1 - sm(GSQ_SPHR, 1.6 * GSQ_SPHR, Math.hypot(rx, ry, rz))) : GUL_PERI ? 1 + (k - 1) * (1 - sm(GSQ_RUN0, GSQ_RUN1, Math.hypot(rx, ry, rz))) : k;   // (sph18: a sphincter's ring: only what is within GSQ_SPHR of its axis)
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
/* (r20 clamp18, snaptrap-gul-skin: the gullet wall's own proxy of her, her body as the shader draws it. gsqCapR keeps each capsule at the squash's
   widest local scale along it (right for holding her in), so where a ring narrows her waist or thighs the wall stood 6-9 cm off her drawn skin
   (measured on the cut, 34-48 s, both models). Here each capsule is cut at its axis samples into short capsules, their ends mapped by the squash and their
   radius the local scale there (the larger of its two ends), the end ones lengthened as gsqCapR's caps are (r - k r past the mapped end).
   R0: her radii unsquashed, already clipped to her drawn extent (11b BP_SKFIT). Out: T.a / T.b / T.r / T.p (parent capsule), T.s (first sub per capsule), T.n) */
const GSQ_TN = 5;   // (pieces a capsule: fixed, so they never re-cut as a bone's length changes)
const GSQ_TI = { a: new Float32Array(64 * 8 * 3), b: new Float32Array(64 * 8 * 3), r: new Float32Array(64 * 8), m: new Float32Array(64 * 8 * 4), p: new Int16Array(64 * 8), s: new Int16Array(65), n: 0 }, _gsT = [0, 0, 0];
function gsqTight(t, A, B, R0, n) { const T = GSQ_TI; T.n = 0; if (n > 64) return T; gsqAt(t); const on = GSQ.n > 0; let m = 0;
  for (let i = 0, o = 0; i < n; i++, o += 3) { T.s[i] = m; const r = R0[i], ax = A[o], ay = A[o + 1], az = A[o + 2], bx = B[o], by = B[o + 1], bz = B[o + 2], L = Math.hypot(bx - ax, by - ay, bz - az);
    const na = on ? GSQ_TN : 1; let px = 0, py = 0, pz = 0, pk = 1;
    for (let f = 0; f <= na; f++) { const u = f / na, cx = ax + (bx - ax) * u, cy = ay + (by - ay) * u, cz = az + (bz - az) * u; let k = 1, wx = cx, wy = cy, wz = cz;
      if (on) { _gsT[0] = cx; _gsT[1] = cy; _gsT[2] = cz; _gsKG = 1; k = 1; for (let ri = 0; ri < GSQ.n; ri++) k *= gsqRing(ri, _gsT[0], _gsT[1], _gsT[2], _gsT);   // (the map's own radial scale at the sample: a finite difference along the point's
        wx = _gsT[0]; wy = _gsT[1]; wz = _gsT[2]; k = Math.min(1.3, k); }   //  shift swung with its direction, which turns over where the shift is small, and the wall shook 2x)
      if (f > 0) { const q = m * 3, rr = r * Math.max(k, pk); let sx = px, sy = py, sz = pz, ex = wx, ey = wy, ez = wz;
        if (on) { const dx = ex - sx, dy = ey - sy, dz = ez - sz, dl = Math.hypot(dx, dy, dz) || 1;   // (the capsule's own ends: lengthened by what the squash took off the radius)
          if (f === 1) { const x = Math.max(0, r - rr); sx -= dx / dl * x; sy -= dy / dl * x; sz -= dz / dl * x; } if (f === na) { const x = Math.max(0, r - rr); ex += dx / dl * x; ey += dy / dl * x; ez += dz / dl * x; } }
        T.a[q] = sx; T.a[q + 1] = sy; T.a[q + 2] = sz; T.b[q] = ex; T.b[q + 1] = ey; T.b[q + 2] = ez; T.r[m] = rr; T.p[m] = i;
        const hx = (ex - sx) / 2, hy = (ey - sy) / 2, hz = (ez - sz) / 2; T.m[m * 4] = sx + hx; T.m[m * 4 + 1] = sy + hy; T.m[m * 4 + 2] = sz + hz; T.m[m * 4 + 3] = Math.hypot(hx, hy, hz) + rr; m++; }
      px = wx; py = wy; pz = wz; pk = k; } }
  T.s[n] = m; T.n = m;
  return T; }
function gsqCapR(ax, ay, az, bx, by, bz, r) {
  _gsW.set(bx - ax, by - ay, bz - az); const L = _gsW.length(); if (L > 1e-6) _gsW.multiplyScalar(1 / L); else _gsW.set(0, 1, 0);
  _gsU.set(1, 0, 0); if (Math.abs(_gsW.x) > 0.9) _gsU.set(0, 1, 0); _gsU.cross(_gsW).normalize(); _gsV.crossVectors(_gsW, _gsU);
  const ex = _gsE[0], ey = _gsE[1], ez = _gsE[2], dx = _gsF[0] - ex, dy = _gsF[1] - ey, dz = _gsF[2] - ez, dd = dx * dx + dy * dy + dz * dz || 1e-12;
  let R = 0; const far = (x, y, z) => { gsqWarp(x, y, z, _gsM); const qx = _gsM[0] - ex, qy = _gsM[1] - ey, qz = _gsM[2] - ez, h = clamp((qx * dx + qy * dy + qz * dz) / dd, 0, 1);
    const d = Math.hypot(qx - h * dx, qy - h * dy, qz - h * dz); if (d > R) R = d; };
  const na = Math.max(1, Math.ceil(L / r));
  if (GUL_PERI) {   // (round 18 r6, peri: the wave is narrow, so the squash changes fast along a capsule; measured off the line through its mapped ends the
    // radius swelled to cover the bend (a thigh 16 cm), and the wall stood 10 cm off her crushed body. r7: her squashed thickness is the map's own radial
    // scale at each axis sample, probed 3 cm outward (away from the axis the map pulls it toward): a rim point r out could map by another run of the coil,
    // and a hip's radius read 0.58 m for two frames and herContain threw her 0.3 m (37.11))
    const eps = Math.min(r, 0.03); let kM = 0;
    for (let f = 0; f <= na; f++) { const u = f / na, cx = ax + (bx - ax) * u, cy = ay + (by - ay) * u, cz = az + (bz - az) * u; gsqWarp(cx, cy, cz, _gsM); const mx = _gsM[0], my = _gsM[1], mz = _gsM[2];
      let ox = cx - mx, oy = cy - my, oz = cz - mz; const ol = Math.hypot(ox, oy, oz); if (ol < 1e-5) { kM = Math.max(kM, 1); continue; } ox /= ol; oy /= ol; oz /= ol;
      gsqWarp(cx + ox * eps, cy + oy * eps, cz + oz * eps, _gsM); kM = Math.max(kM, Math.hypot(_gsM[0] - mx, _gsM[1] - my, _gsM[2] - mz) / eps); }
    R = r * Math.min(1.3, kM);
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
function gsqRawStore(t, A, B, R0, n) { if (!GUL_PERI || n > 64) return; const C = GSQ_RAWC; C.t = t; C.n = n; for (let i = 0; i < n * 3; i++) { C.A[i] = A[i]; C.B[i] = B[i]; } for (let i = 0; i < n; i++) C.R[i] = R0[i]; }   // (11b, every proxy build, before the squash)
function gsqRowK(t, m) {
  if (!GUL_PERI || GSQ.t !== t) return 1; let k = 1;   // (the rings applied one after another, as the map: their factors multiply; a bulge ahead > 1)
  for (let i = 0; i < GSQ.n; i++) { if (GSQ.P[i * 4 + 3] > 0.5) continue; k *= gsqK(i, m - GSQ.P[i * 4]); }
  return k; }
/* her body as drawn, finely (GSQ_FM pieces a capsule): each piece's ends through the squash map (gsqWarp, as the shader maps her), its radius
   the map's own radial scale at its middle (|warp(m + r rho) - warp(m)| / r, rho out from the axis: the map's displacement there). One build
   per time. (The proxy's own squashed capsule keeps its fat end's radius where the band crosses only part of it) */
const GSQ_FM = 4, GSQ_FMAX = 64 * GSQ_FM + 32, GSQ_FINE = { t: NaN, n: 0, A: new Float64Array(GSQ_FMAX * 3), B: new Float64Array(GSQ_FMAX * 3), R: new Float64Array(GSQ_FMAX), K: new Float64Array(GSQ_FMAX), Q: new Float64Array(GSQ_FMAX), P: new Float64Array(64) };
/* (r18 clamp, peri batch 1) under the clamp the wall lies on her: her boots' toes and soles stand 30-43 mm past their capsules (clip_check 28.6, 35: 5-8 mm
   through); her final safety pass gives them this much more (20 mm cost the rows round her feet their contact) */
const GSQ_FTCL = (() => { try { return localStorage.getItem("snaptrap-gulclamp") !== "off"; } catch (e) { return true; } })(), GSQ_FTPAD = 0.012;
const GSQ_LPAD = 0.013, GSQ_LIMB = /^(upperArm|foreArm|hand|thumb|thigh|shin|foot|tail)/, GSQ_HDPAD = 0.006, GSQ_HEAD = /^(head|ear|muzzle|hair|neck)/, _gfP = new V(), _gfP2 = new V();   // (her limbs' skin stands past their capsules at the joints (the elbow's point, the knee), and her fingers: the drape keeps this much more room)
const _gfA = [0, 0, 0], _gfB = [0, 0, 0], _gfM = [0, 0, 0], _gfQ = [0, 0, 0];
function gsqFine(t) {
  const F = GSQ_FINE, C = GSQ_RAWC; if (F.t === t) return F; F.t = t; F.n = 0; if (!GUL_PERI || C.t !== t) return F;
  const sq = (gsqAt(t), GSQ.n > 0); for (let i = 0; i < C.n; i++) F.P[i] = BP.wp[i] + (GSQ_LIMB.test(BP.part[i]) ? GSQ_LPAD : GSQ_HEAD.test(BP.part[i]) ? GSQ_HDPAD : 0) + (GSQ_FTCL && /^foot/.test(BP.part[i]) ? GSQ_FTPAD : 0);
  const piece = (ax, ay, az, bx, by, bz, r, pad) => { if (F.n >= GSQ_FMAX) return; const f = F.n, fo = f * 3, mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2; let k = 1;
    if (sq) { gsqWarp(ax, ay, az, _gfA); gsqWarp(bx, by, bz, _gfB); gsqWarp(mx, my, mz, _gfM); const dx = _gfM[0] - mx, dy = _gfM[1] - my, dz = _gfM[2] - mz, dl = Math.hypot(dx, dy, dz);
      if (dl > 1e-5) { gsqWarp(mx - dx / dl * r, my - dy / dl * r, mz - dz / dl * r, _gfQ); k = Math.hypot(_gfQ[0] - _gfM[0], _gfQ[1] - _gfM[1], _gfQ[2] - _gfM[2]) / r; } }
    else { _gfA[0] = ax; _gfA[1] = ay; _gfA[2] = az; _gfB[0] = bx; _gfB[1] = by; _gfB[2] = bz; }
    F.A[fo] = _gfA[0]; F.A[fo + 1] = _gfA[1]; F.A[fo + 2] = _gfA[2]; F.B[fo] = _gfB[0]; F.B[fo + 1] = _gfB[1]; F.B[fo + 2] = _gfB[2]; F.R[f] = r; F.K[f] = Math.min(1.3, k); F.Q[f] = pad; F.n++; };
  for (let i = 0; i < C.n; i++) { const o = i * 3, r = C.R[i];
    for (let q = 0; q < GSQ_FM; q++) { const u0 = q / GSQ_FM, u1 = (q + 1) / GSQ_FM;
      piece(C.A[o] + (C.B[o] - C.A[o]) * u0, C.A[o + 1] + (C.B[o + 1] - C.A[o + 1]) * u0, C.A[o + 2] + (C.B[o + 2] - C.A[o + 2]) * u0,
        C.A[o] + (C.B[o] - C.A[o]) * u1, C.A[o + 1] + (C.B[o + 1] - C.A[o + 1]) * u1, C.A[o + 2] + (C.B[o + 2] - C.A[o + 2]) * u1, r, F.P[i]); } }
  // her braids (no capsules of the proxy: 08eb's bone chains, their tube BR_R x her head's scale, + 6 mm)
  if (typeof R !== "undefined" && R.braids) for (const ch of R.braids) for (let q = 0; q + 1 < ch.length; q++) { ch[q].getWorldPosition(_gfP); ch[q + 1].getWorldPosition(_gfP2);
    piece(_gfP.x, _gfP.y, _gfP.z, _gfP2.x, _gfP2.y, _gfP2.z, BR_R * PROP.head, 0.006); }
  gsqFineBounds(F); return F; }
/* (r19 perf) each piece's bounding sphere and its distance factors, so gsqFineSD skips a piece that can't beat the nearest found so far: the
   distance to the segment is at least |p - centre| - half its length, and hypot(vt, vc / k) >= min(1, 1 / k) |v|. The minimum is the same number */
const GSQ_FBC = new Float64Array(GSQ_FMAX * 3), GSQ_FBH = new Float64Array(GSQ_FMAX), GSQ_FB1 = new Float64Array(GSQ_FMAX), GSQ_FB2 = new Float64Array(GSQ_FMAX); let GSQ_FBQ = 0;
function gsqFineBounds(F) { for (let f = 0; f < F.n; f++) { const o = f * 3, k = F.K[f];
  GSQ_FBC[o] = (F.A[o] + F.B[o]) / 2; GSQ_FBC[o + 1] = (F.A[o + 1] + F.B[o + 1]) / 2; GSQ_FBC[o + 2] = (F.A[o + 2] + F.B[o + 2]) / 2;
  GSQ_FBH[f] = k > 0 && k < 1e6 ? Math.hypot(F.B[o] - F.A[o], F.B[o + 1] - F.A[o + 1], F.B[o + 2] - F.A[o + 2]) * 0.5 * (1 + 1e-9) + 1e-9 : Infinity;
  GSQ_FB1[f] = Math.max(1, k); GSQ_FB2[f] = Math.max(1, 1 / k); } }
const GSQ_FSL = new Int32Array(GSQ_FMAX); let GSQ_FSN = -1;   // (the pieces gsqFineSD looks at: -1 all of them, else the first GSQ_FSN of GSQ_FSL, gsqFineNear)
function gsqFineNear(cx, cy, cz, tx, ty, tz, reach) { const F = GSQ_FINE; let n = 0;
  for (let f = 0; f < F.n; f++) { const o = f * 3, da = (F.A[o] - cx) * tx + (F.A[o + 1] - cy) * ty + (F.A[o + 2] - cz) * tz, db = (F.B[o] - cx) * tx + (F.B[o + 1] - cy) * ty + (F.B[o + 2] - cz) * tz, R = F.R[f] + F.Q[f] + reach;
    if (Math.min(da, db) <= R && Math.max(da, db) >= -R) GSQ_FSL[n++] = f; }
  GSQ_FSN = n; return n; }
function gsqFineSD(x, y, z, tx, ty, tz) { const F = GSQ_FINE, A = F.A, B = F.B, K = F.K, FR = F.R, FQ = F.Q, N = GSQ_FSN < 0 ? F.n : GSQ_FSN; let m = 1e9;   // (her drawn body's, to first order: each piece unsquashed along the tube (tangent t), k across it)
  // (r19 perf: the same minimum, cheaper: last call's nearest piece first (the calls walk along spokes and rows), a piece skipped when its bounding
  //  sphere can't beat m, and the exact hypot only where sqrt (within an ulp of it) says the piece is close to m. All inline: no boxed returns)
  for (let q = GSQ_FBQ < N ? -1 : 0; q < N; q++) { const f = GSQ_FSN < 0 ? (q < 0 ? GSQ_FBQ : q) : GSQ_FSL[q < 0 ? GSQ_FBQ : q], o = f * 3;
    if (q >= 0) { const ex = x - GSQ_FBC[o], ey = y - GSQ_FBC[o + 1], ez = z - GSQ_FBC[o + 2], T = GSQ_FBH[f] + ((m + 1e-7 + FQ[f]) * GSQ_FB2[f] + FR[f]) * GSQ_FB1[f];
      if (T < 0 || ex * ex + ey * ey + ez * ez > T * T) continue; }
    const ax = A[o], ay = A[o + 1], az = A[o + 2], dx = B[o] - ax, dy = B[o + 1] - ay, dz = B[o + 2] - az, l2 = dx * dx + dy * dy + dz * dz;
    const h = l2 > 1e-12 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / l2)) : 0, vx = x - ax - h * dx, vy = y - ay - h * dy, vz = z - az - h * dz, k = K[f];
    const vt = vx * tx + vy * ty + vz * tz, vc = Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - vt * vt)), w = vc / k, s1 = Math.min(1, k);
    const e = (Math.sqrt(vt * vt + w * w) - FR[f]) * s1 - FQ[f]; if (e > m + 1e-9) continue;
    const d = PERF_SQRT ? e : (Math.hypot(vt, w) - FR[f]) * s1 - FQ[f]; if (d < m) { m = d; if (q >= 0) GSQ_FBQ = q; } }
  return m; }
/* a row's cut through her (centre c, tangent tn): per piece, at its ends and middle, the disc the row's plane cuts from it: the map scales her across
   the tube only, so radius k sqrt(r^2 - h^2), h the sample's distance off the plane (+ margin + the part's wall pad). Into GSQ_FD (x, y, z, radius); returns how many */
const GSQ_FSM = 16, GSQ_FDH = 0.012, GSQ_FD = new Float64Array(GSQ_FMAX * (GSQ_FSM + 1) * 4);   // (r7: samples a piece no more than GSQ_FDH apart off the plane: 3 a piece (4-5 cm), the union of their discs rippled ~4 mm at the speed she slides through a row / the spacing, every few frames, all over her)
const GSQ_FDS = new Int32Array(GSQ_FMAX * (GSQ_FSM + 1)), GSQ_FDP = new Float64Array(GSQ_FMAX * (GSQ_FSM + 1));   // (GSQ_FDP: each disc's pad, so her bare section is r - pad)   // (r7: a disc's radius off the row's plane is her true section, k sqrt(R^2 - h^2) + pad, out to 0.8 R, then its tangent down to 0: never under it (the circle is concave), and a capsule's end sliding into the plane grows its disc at 1.33 k its speed, not from 0 like a wall (the drape popped on and off a frame at a time, row 17, 27.03))
function gsqFineDiscs(F, cx, cy, cz, tx, ty, tz, mg) { let n = 0;
  for (let f = 0; f < F.n; f++) { const o = f * 3, R = F.R[f], k = F.K[f], pad = mg + F.Q[f], a8 = 0.8 * R, r8 = 0.6 * k * R + pad, L0 = a8 + r8 / (1.3333 * k);
    const ha = (F.A[o] - cx) * tx + (F.A[o + 1] - cy) * ty + (F.A[o + 2] - cz) * tz, hb = (F.B[o] - cx) * tx + (F.B[o + 1] - cy) * ty + (F.B[o + 2] - cz) * tz; if ((ha >= L0 && hb >= L0) || (ha <= -L0 && hb <= -L0)) continue;
    const m = Math.min(GSQ_FSM, Math.max(2, Math.ceil(Math.abs(hb - ha) / GSQ_FDH)));
    for (let q = 0; q <= m; q++) { const u = q / m, px = F.A[o] + (F.B[o] - F.A[o]) * u, py = F.A[o + 1] + (F.B[o + 1] - F.A[o + 1]) * u, pz = F.A[o + 2] + (F.B[o + 2] - F.A[o + 2]) * u;
      const h = (px - cx) * tx + (py - cy) * ty + (pz - cz) * tz, ah = Math.abs(h); if (ah >= L0) continue; const d = n * 4;
      GSQ_FD[d] = px - h * tx; GSQ_FD[d + 1] = py - h * ty; GSQ_FD[d + 2] = pz - h * tz; GSQ_FD[d + 3] = (ah < a8 ? k * Math.sqrt(R * R - h * h) + pad : r8 - 1.3333 * k * (ah - a8)) * (1 - sm(GUL_R + 0.05, GUL_R + 0.2, Math.hypot(GSQ_FD[d] - cx, GSQ_FD[d + 1] - cy, GSQ_FD[d + 2] - cz))); if (GSQ_FD[d + 3] > 0) { GSQ_FDS[n] = f; GSQ_FDP[n] = pad; n++; } } }   // (r7: a disc far off this row's axis is her on the coil's next turn: faded out, not cut)
  return n; }
/* the farthest exit of the ray o + t d (d unit, in the plane) from those discs; 0 if none (only discs entered within maxEntry) */
function gsqFineExit(n, ox, oy, oz, dx, dy, dz, maxEntry) { let best = 0;
  for (let k = 0; k < n; k++) { const d = k * 4, vx = GSQ_FD[d] - ox, vy = GSQ_FD[d + 1] - oy, vz = GSQ_FD[d + 2] - oz, b = vx * dx + vy * dy + vz * dz, r = GSQ_FD[d + 3], q = b * b - (vx * vx + vy * vy + vz * vz - r * r);
    if (q < 0) continue; const sq = Math.sqrt(q), te = b + sq; if (te > best && b - sq < maxEntry) best = te; }
  return best; }
function gsqCaps(t, A, B, Rr, R0, n) {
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
    float fr = uGsqP[i].w > 0.5 ? 1.0 - gsqSm(${GSQ_SPHR.toFixed(3)}, ${(1.6 * GSQ_SPHR).toFixed(3)}, length(r)) : ${GUL_PERI ? `1.0 - gsqSm(${GSQ_RUN0.toFixed(3)}, ${GSQ_RUN1.toFixed(3)}, length(r))` : "1.0"}; k = 1.0 + (k - 1.0) * fr; kd *= fr;   // (sph18: a sphincter's ring: only near its axis)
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
