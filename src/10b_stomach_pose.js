/* ---------- the stomach fight: her body against the tentacles (12c_tentacles.js) ----------
   A post-pass over pose(t) from the splash to the dark: still a pure function of scene time, so it scrubs. The tentacles read the same
   beats (TNB) and the same anchors, wind their coils on wherever the rig's limbs are, and pull from where they are rooted; here her
   arms and legs are pulled toward those roots with IK (P.ikL / P.ikR / P.ikFootL / P.ikFootR), her trunk gives, twists, is hauled off
   the wall, rolls over and is dragged down. Six tentacles, named by where they root (stomach frame: away / side / up):
     A  the wall on her right as she kneels (-side)   B  the wall ahead of her on her left (+side)   C  the wall she pounds, above the blade's path
     W  low on the wall behind her right hip, under the pool (the thick one: her waist)   L1 / L2  low at the far end (+away): her ankles
   Beats: they come out after the splash and probe; A takes her right wrist while she pounds and hauls it back; C lunges as she swings
   the machete and is cut; they all flinch at the stab; at the clench L1 / L2 take her ankles and W her waist, she clings to the
   machete's handle, is torn off it, rolls over (kicking her ankles free), sits up and pries at the coil round her waist; B takes her
   right wrist, the ankles are caught again, A takes her left wrist; she strains up for air and is drawn under. */
/* ---- the stomach's crushing waves (12a stoGoals / stoPass read these; her effort below reads them too). Each wave builds slowly
   (0.42 s), holds firm (0.3 s), lets go slowly (0.43 s), every 1.15 s, rolling from the top down ---- */
const sst = (u) => { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };   // smootherstep: zero slope and curvature at both ends
// (round 9, "Pulses: hit": each wave hits (0.18 s), lingers (0.5 s), lets go (0.3 s) and she gets ~0.17 s of breath before the next; the
// period and so every cue on it are unchanged. Steady: the round-8 swell (0.42 / 0.3 / the rest of the period to let go))
// (round 10, STO_PACE slow: the waves are slower and heavier: a 1.55 s period, each hit builds over 0.3 s, lingers 0.72 s, lets go over 0.38 s)
const STO_CP = STO_PACE ? 1.55 : 1.15, STO_C0 = tsto(T_CLENCH, 0.35), STO_BUILD = PULSE_HIT ? (STO_PACE ? 0.3 : 0.18) : 0.42 * STO_CP / 1.15, STO_HOLD = PULSE_HIT ? (STO_PACE ? 0.72 : 0.5) : 0.3 * STO_CP / 1.15, STO_REL = PULSE_HIT ? (STO_PACE ? 0.38 : 0.3) : STO_CP - STO_BUILD - STO_HOLD;
/* one crushing wave's envelope at scene time tt for a row at latitude lat (1 top .. 0 bottom): 0 .. 1 (the hold) .. 0 */
function stoPulse(tt, lat) {
  const tau = tt - STO_C0 - 0.25 * (1 - lat) + STO_BUILD; if (tau <= 0) return 0;
  const ph = tau % STO_CP; return ph < STO_BUILD ? sst(ph / STO_BUILD) : ph < STO_BUILD + STO_HOLD ? 1 : 1 - sst((ph - STO_BUILD - STO_HOLD) / STO_REL);
}
/* round 9: every third wave (from the second) is a hard clench: one side of the chamber clamps harder and shoves her across it (along
   -side) STO_SHOVE m into the far wall (the wall gives round her: its clamp), held through the hold, and she
   drifts back over 0.6 s as it lets go. 0 in steady mode. Returns the shove along `side` (m); stoShoveHard(t) 0..1 a hard one in progress */
const STO_SHOVE = 0.09;
function stoShoveRaw(t) { if (!PULSE_HIT) return [0, 0]; const tau = t - STO_C0 - 0.125 + STO_BUILD; if (tau <= 0) return [0, 0]; let v = 0, h = 0;
  for (let k = 0; k < 2; k++) { const n = Math.floor(tau / STO_CP) - k; if (n < 0 || n % 3 !== 1) continue; const x = tau - n * STO_CP;
    const e = sst((x + 0.03) / 0.2) * (x < STO_BUILD + STO_HOLD ? 1 : 1 - sst((x - STO_BUILD - STO_HOLD) / 0.6)), sg = -1;   // (always toward -side: shoved the other way, the wall that followed her in came past the pool's rim, 17-26 mm)
    v += sg * e * STO_SHOVE * (0.85 + 0.3 * (0.5 + 0.5 * Math.sin(n * 2.7))); h = Math.max(h, x < STO_BUILD + STO_HOLD + 0.1 ? e : 0); }
  const env = stoCrushEnv(t); return [v * env, h * env]; }
const stoShove = (t) => stoShoveRaw(t)[0], stoShoveHard = (t) => stoShoveRaw(t)[1];
const stoCrushEnv = (tt) => stoClenchAt(tt) * (1 - sm(tsto(T_STILL, -0.3), tsto(T_STILL, 0.6), tt));
/* the crushing hold she is in (0 .. 1 in each hold of a wave, at her middle's latitude): she is folded into a tight curl in it (stoCurl) */
const stoHoldAt = (tt) => stoPulse(tt, 0.5) * stoCrushEnv(tt);
/* round 16 (b16s): the bold stomach, localStorage `snaptrap-bold-sto` = bold (default) | classic (v38.2). Read here, in 12c and in 12d2. */
const LAB19 = (() => { try { return localStorage.getItem("snaptrap-lab19") !== "off"; } catch (e) { return true; } })();   // (round 19, lab18: her reactions in the stomach; "off" = v40.74 as was)
const BOLD_STO = (() => { try { return localStorage.getItem("snaptrap-bold-sto") !== "classic"; } catch (e) { return true; } })();
const TNB = {
  emerge: tsto(T_SPLASH, 0.1),
  grabR: tsto(T_POUND, 0.7), cutLunge: tsto(T_STAB, -0.5), cut: tsto(T_STAB, -0.03), letGo: tsto(T_STAB, 0.04),
  ankL: tsto(T_CLENCH, 0.1), ankR: tsto(T_CLENCH, 0.22), yank1: tsto(T_CLENCH, 0.4), waist: tsto(T_CLENCH, 0.55), slip: tsto(T_CLENCH, 0.75),
  roll0: tsto(T_CLENCH, 0.85), roll1: tsto(T_CLENCH, 1.2), kickFree: tsto(T_CLENCH, 0.8), sit0: tsto(T_CLENCH, 1.08), sit1: tsto(T_CLENCH, 1.42),
  pry0: T_FLOOD, pry1: tsto(T_FLOOD, 0.75), wrR: tsto(T_FLOOD, 0.25), ank2R: tsto(T_FLOOD, 0.45), wrL: tsto(T_FLOOD, 0.8), ank2L: tsto(T_FLOOD, 0.95),
  strain0: tsto(T_FLOOD, 0.9), under0: tsto(T_STILL, -0.65), under1: tsto(T_STILL, 0.05), end: T_BLACK + 0.4,
  wrRfree: 1e9, ank2Rfree: 1e9, wrR2: 1e9, ank3R: 1e9,
};
/* round 10 (STO_PACE slow): the binding is a wrestle. She pries at the waist coil in two shoves and it cinches back down on her after
   each (stoPryPush); B takes her right wrist, she hauls it in and tears it free, and B comes back for it; L1 takes her right ankle, she
   kicks it loose, and it coils on again. Everything else as before, on the slower clock. Classic: these beats never come (1e9). */
if (STO_PACE) Object.assign(TNB, {
  pry0: T_FLOOD, pry1: T_FLOOD + 1.7, wrR: T_FLOOD + 1.0, ank2R: T_FLOOD + 1.25, wrRfree: T_RISE + 0.1, wrL: T_RISE + 0.35, ank2Rfree: T_RISE + 0.6,
  ank2L: T_RISE + 0.85, wrR2: T_RISE + 1.6, ank3R: T_RISE + 2.05, strain0: T_RISE + 0.5, under0: T_SUB - 0.42, under1: T_SUB + 0.4,   // (round 11: on T_SUB, the same scene times as round 10)
});
/* round 16 (bold): the yank. When a coil takes hold of a wrist or an ankle it takes up its slack with a jerk: the limb is hauled toward the
   tentacle's root (STO_YANK m over ~0.12 s) and then held under a steady pull (45% of it). Per tentacle: [take time, side (+1 right)].
   Only the wrists and ankles (and, in 12c, the waist coil's cinch) are pulled. Pure in t. */
const STO_YANK = 0.085, TN_TAKES = { A: [[TNB.grabR, 1, TNB.letGo], [TNB.wrL, -1, 1e9]], B: [[TNB.wrR, 1, TNB.wrRfree], [TNB.wrR2, 1, 1e9]],
  L1: [[TNB.ankL, -1, TNB.kickFree], [TNB.ank2R, 1, TNB.ank2Rfree], [TNB.ank3R, 1, 1e9]], L2: [[TNB.ankR, 1, TNB.kickFree + 0.04], [TNB.ank2L, -1, 1e9]] };
function tnYank(key, s, t) {
  if (!BOLD_STO) return 0; let y = 0;
  for (const [t0, sd, t1] of TN_TAKES[key] || []) { if (sd !== s || t < t0 || t0 > 1e8) continue;
    y = Math.max(y, sst((t - t0 - 0.06) / 0.12) * (1 - 0.55 * sst((t - t0 - 0.22) / 0.55)) * (1 - sst((t - t1) / 0.3))); }
  return STO_YANK * y;
}
/* round 11 ("sto11", slow pace only; classic: none of this). She fights the binding harder, and keeps fighting under the acid.
   STO_HEAVES: in the bound stretch, violent heaves against the waist coil and the wrist / ankle grabs; STO_UHEAVES: under the acid, each
   weaker than the last (time, strength, which way she wrenches). Each heave: she gathers herself (0.15 s), surges (0.16 s, committed),
   strains at the top (0.12 s), and the coils snap her back taut (0.16 s; a jolt). STO_HB: under, her right hand breaks the surface, claws
   at the air, and B's coil drags it back down. Pure in t. */
const STO_HEAVES = STO_PACE ? [[T_RISE + 0.95, 1, 1], [T_RISE + 1.38, 0.85, -1], [T_RISE + 1.86, 1, 1], [T_RISE + 2.17, 0.8, -1]] : [];
const STO_UHEAVES = STO_PACE ? [[T_SUB + 0.55, 0.85, 1], [T_SUB + 1.16, END20 ? 0.8 : 0.7, -1], [T_SUB + 1.85, END20 ? 0.68 : 0.45, 1], [T_SUB + 2.4, END20 ? 0.5 : 0.25, -1]] : [];   // (end20: the last two heaves under the acid barely moved her (hands 0.1 m/s for the last second before she goes still): she fights to the end, then goes limp)
const STO_HB = STO_PACE ? [T_SUB + 0.82, T_SUB + 1.78] : [1e9, 1e9];
function stoHeaveAt(t, list) { const o = { s: 0, g: 0, j: 0, d: 0, e: 0, a: 0 };
  for (const [t0, a, d] of list) { const u = t - t0; if (u < -0.22 || u > 0.8) continue;
    const s = a * (u < 0 ? 0 : sst(u / 0.16) * (1 - sst((u - 0.28) / 0.16))), g = a * sst((u + 0.2) / 0.15) * (1 - sst(u / 0.06));
    if (s + g > o.s + o.g) o.d = d; o.s = Math.max(o.s, s); o.g = Math.max(o.g, g); o.j += a * kick(t0 + 0.36, 0.16, t); o.e = Math.max(o.e, a * sst((u + 0.2) / 0.1) * (1 - sst((u - 0.4) / 0.2)));
    o.a = Math.max(o.a, a * sst((u + 0.05) / 0.32) * (1 - sst((u - 0.3) / 0.34))); }   // (a: the same heave, eased: what the arms' hauls and the coils' give follow, so the tentacles are not whipped)
  return o; }
/* the hand at the surface: 0 .. 1 (up through it over 0.3 s, clawing, then hauled back under over 0.2 s) */
const stoHandBreak = (t) => sst((t - STO_HB[0]) / 0.48) * (1 - sst((t - STO_HB[1] + 0.48) / 0.46));   // (up over 0.48 s, hauled back under over 0.46 s: at most ~4-5 cm a frame)
/* how much the coils give as she heaves (0..1; 12c: the coils slacken a little, then cinch back taut) */
const stoCoilGive = (t) => { if (!STO_PACE) return 0; const a = stoHeaveAt(t, STO_HEAVES), b = stoHeaveAt(t, STO_UHEAVES); return Math.max(a.a, b.a, 0.8 * stoHandBreak(t)); };
/* her surface disturbance under the acid (12a poolPass): rings where she heaves and where the hand breaks through, and her breath
   escaping in bursts of small bubbles; pushed onto `rings` as [x, z (from STO), age, amp] round (hx, hz) */
function stoUnderRings(t, rings, hx, hz) {
  if (!STO_PACE || t < T_SUB || t > T_STILL + 1.6) return;
  for (const [t0, a] of STO_UHEAVES) if (t > t0 + 0.12 && t < t0 + 1.7) rings.push([hx, hz, t - t0 - 0.12, 0.05 * a]);
  if (t > STO_HB[0] + 0.25 && t < STO_HB[1] + 1.4) rings.push([hx + 0.12 * side.x, hz + 0.12 * side.z, t - STO_HB[0] - 0.25, 0.06]);
  if (t > STO_HB[1] - 0.2 && t < STO_HB[1] + 1.4) rings.push([hx + 0.1 * side.x, hz + 0.1 * side.z, t - STO_HB[1] + 0.2, 0.05]);
  for (let i = 0; i < 26; i++) { const tb = T_SUB + 0.3 + (T_STILL - T_SUB) * hash(i, 611) * hash(i, 617), age = t - tb; if (age < 0 || age > 0.9) continue;   // (front-loaded: fewer as she weakens)
    const a = hash(i, 612) * 6.283, r = 0.03 + 0.1 * hash(i, 613); rings.push([hx + Math.cos(a) * r, hz + Math.sin(a) * r, age, 0.008 + 0.01 * hash(i, 614)]); }
}
/* her two shoves against the waist coil (0..1: she gets her hands under it and pushes; it rises over 0.35 s, holds, and the coil snaps
   back down on her over 0.13 s) and the jolt of each cinch; classic: the old single pry (one long push) */
const STO_PUSH = [[0, 0.6], [0.85, 1.45]];
function stoPryPush(t) { const B = TNB; if (!STO_PACE) return sm(B.pry0, B.pry0 + 0.12, t) * (1 - sm(B.pry1 - 0.1, B.pry1, t));
  let v = 0; for (const [a, b] of STO_PUSH) v = Math.max(v, sm(B.pry0 + a, B.pry0 + a + 0.35, t) * (1 - sm(B.pry0 + b - 0.03, B.pry0 + b + 0.1, t))); return v; }
const stoCinchJolt = (t) => !STO_PACE ? 0 : STO_PUSH.reduce((a, p) => a + kick(TNB.pry0 + p[1], 0.18, t), 0);
/* round 10 (slow pace): the peak of the clench. stoPeakAt 0..1: the chamber closes down over her head and shoulders (12a's wrap takes her
   head, a window kept at her face) from T_RISE + 0.5 over 1.2 s, held until T_STILL + 0.2, eased off by T_BLACK - 0.2. stoTremorAt(t):
   the muscle's strain as it reaches its tightest (from T_RISE + 0.9 over 1.3 s): [phase (rad), amplitude (m), strength 0..1, rate Hz]: a fine tremor, up to 4.5 mm, its
   rate gliding from 8 to 13 Hz as it builds (the phase is the rate's exact integral: pure in t, no step). Classic: 0. */
const STO_PK_A = T_RISE + 0.5, STO_PK_B = T_STILL + 0.2, STO_TR_A = T_RISE + 0.9, STO_TR_D = 1.3;
const stoPeakAt = (t) => !STO_PACE ? 0 : sst((t - STO_PK_A) / 1.2) * (1 - sst((t - STO_PK_B) / Math.max(0.3, T_BLACK - 0.2 - STO_PK_B)));
function stoTremorAt(t) {
  if (!STO_PACE || t < STO_TR_A) return [0, 0, 0, 8];
  const u = clamp((t - STO_TR_A) / STO_TR_D, 0, 1), s1 = sst(u), I = STO_TR_D * (u * u * u * u * (u * (u - 3) + 2.5)) + Math.max(0, t - STO_TR_A - STO_TR_D);   // (the integral of s1 from STO_TR_A)
  const ph = 2 * Math.PI * (8 * (t - STO_TR_A) + 5 * I), k = s1 * stoPeakAt(t);
  return [ph, 0.0045 * k, k, 8 + 5 * s1];
}
const TN_DIRS = { A: [-0.55, -1.0, 0.55], B: [-0.95, 0.8, 0.5], C: [-1.0, 0.42, 0.5], W: [-0.6, -0.5, -0.85], L1: [0.9, 0.38, -0.62], L2: [0.9, -0.32, -0.62] };
const TN_DIR = {}; for (const k in TN_DIRS) { const d = TN_DIRS[k]; TN_DIR[k] = new V().addScaledVector(away, d[0]).addScaledVector(side, d[1]).setY(d[2]).normalize(); }
/* where a tentacle is rooted, analytically (the chamber's ellipsoid less its folds, closing with the clench): what the pose pulls toward */
function tnRootAt(k, t, out = new V()) {
  const c = sm(T_CLENCH, tsto(T_CLENCH, 1.4), t), kx = 1 - STO_CX * c, ky = 1 - STO_CY * c, d = TN_DIR[k];
  return out.copy(STO).addScaledVector(d, 0.9 / Math.hypot(d.x / (STO_R.x * kx), d.y / (STO_R.y * ky), d.z / (STO_R.z * kx)));
}
/* sph18 tentstage (localStorage `snaptrap-tentstage` = on (default) | off: v40.36's tentacles): read here, used in 12c too.
   Staging: before a strike she faces, the tentacle rises off its wall into the open chamber and hangs there, still and aimed (tnStagePt:
   TN_STG_OFF m out along its wall's inward normal, at her head height and up), then lunges; she turns to it as it rears (stoFaceTent). */
const TN_STAGE = (() => { try { return localStorage.getItem("snaptrap-tentstage") !== "off"; } catch (e) { return true; } })();
const TN_FACES = { A: [TNB.grabR, TNB.wrL], B: [TNB.wrR] }, TN_PAST = [TNB.grabR], TN_FLIP = [TNB.wrL];   // (TN_FLIP: at wrL the lens is round on her far side from A's wall: it hangs on its own side but swung round toward the lens (TN_STG_ANG2), so her face turns to the lens, not from it; on the lens side its body crossed her face)   // (TN_PAST: the film lens is behind her there: her head turns past profile, chin to shoulder, so it reads)                                       // the takes she sees coming (tentacle: take times)
const TN_STG_OFF = 0.6, TN_STG_ANG = 1.2, TN_STG_ANG2 = 2.2, TN_STG_UP = 1.0, TN_HANG = 1.9;   // (v40.51 note: from the film lens at the frame's one-third line, high; the chamber has no more room round her here)                                     // (how far off the wall it hangs; from how long before the take it rises to it)
const tnFaceCone = (t) => { if (!TN_STAGE) return 0; let w = 0; for (const k in TN_FACES) for (const t0 of TN_FACES[k]) if (t0 >= T_CLENCH) w = Math.max(w, sm(t0 - 1.45, t0 - 1.15, t) * (1 - sm(t0 + 0.1, t0 + 0.4, t))); return w; };   // (12dz: the stalks keep off the lens-to-her-face line while she faces one in the crush)
const tnFaced = (k, t0) => TN_STAGE && !!TN_FACES[k] && TN_FACES[k].includes(t0);
function tnStagePt(k, t, hip, yaw, out = new V(), flip = false) {   // (beside her, on its own side, a little ahead of her: she can turn her head to it, and from behind her the lens sees it against the lit wall)
  const r = tnRootAt(k, t, _tsv), fx = Math.sin(yaw), fz = Math.cos(yaw), rx = r.x - hip.x, rz = r.z - hip.z, sg = fx * rz - fz * rx > 0 ? -1 : 1;   // (sg: which hand side its root is on)
  const a = (flip ? TN_STG_ANG2 : TN_STG_ANG) * sg, c = Math.cos(a), sn = Math.sin(a);
  return out.set(hip.x + (fx * c + fz * sn) * TN_STG_OFF, hip.y + TN_STG_UP, hip.z + (fz * c - fx * sn) * TN_STG_OFF);
}
const _tsv = new V(), _tfq = new THREE.Quaternion(), _tfv = new V(), _tfv2 = new V();
/* she sees it: from as it rears until it has her, her head (and her shoulders a little) come round to it; wide-eyed, mouth open, and she
   shrinks back from it as it goes still. Fear and effort only. A layer on what 10b has already posed: the take's own look-round takes over */
function stoFaceTent(P, t, late) {
  for (const k in TN_FACES) for (const t0 of TN_FACES[k]) { if ((t0 >= T_CLENCH) !== !!late) continue;
    const w = sst(sm(t0 - 1.15, t0 - 0.8, t)) * (1 - sst(sm(t0 + 0.02, t0 + 0.25, t))); if (w <= 0) continue;
    const S = tnStagePt(k, t, P.hip, P.yaw, _tfv, TN_FLIP.includes(t0)), head = tnBodyPt(P, 0, 0.7, 0, _tfv2), q = bodyQ(P, _tfq).multiply(_tnq2.setFromAxisAngle(_Y, P.twist || 0)).invert();
    const l = S.sub(head).applyQuaternion(q), yaw = Math.atan2(l.x, l.z), pitch = -Math.atan2(l.y, Math.hypot(l.x, l.z));
    const past = TN_PAST.includes(t0), tot = past ? Math.sign(yaw || 1) * Math.max(Math.abs(yaw), 1.75) : yaw;   // (v40.56 note: from behind her, ~100 deg round, so her face's edge shows)
    const sY0 = P.spineY || 0, sY = lerp(sY0, clamp(0.5 * tot, -0.9, 0.9), w);   // (v40.51 note: her shoulders come further round, so the lens sees her turn)
    P.spineY = sY; P.headY = lerp(P.headY, clamp(wrapA(tot - sY), past ? -1.5 : -1.25, past ? 1.5 : 1.25), w); P.headX = lerp(P.headX, clamp(0.7 * pitch, -0.55, 0.35), w);
    const shrink = sst(sm(t0 - 0.95, t0 - 0.65, t)) * w, jolt = kick(t0 - 0.9, 0.14, t);   // (as it goes still, aimed: she shrinks from it, a start)
    P.spine += 0.1 * shrink + 0.06 * jolt; P.roll -= 0.04 * jolt * Math.sign(l.x || 1);
    P.hip.addScaledVector(_tfv2.set(-l.x, 0, -l.z).normalize().applyQuaternion(q.invert()), 0.035 * shrink);
    P.fear = Math.max(P.fear, w); P.mouth = Math.max(P.mouth, 0.55 * w + 0.3 * jolt); }
}
const stoPt = (a, s, y) => STO.clone().addScaledVector(away, a).addScaledVector(side, s).setY(y);
const TN_HANDLE = STAB_PT.clone().addScaledVector(away, 0.36);              // the machete's grip, once it is in the wall
/* lab19 (r20, ev19 / fix18): TN_HANDLE predates the resized wall: 13_vines seats the machete on the wall itself (0.09 m out along the blade
   from where it goes in), up to half a metre in from TN_HANDLE, so her hand held the air beside it. Its grip, where the wall is (pure in t:
   the wall's analytic surface along the blade, as 13 casts onto its mesh) */
const _thD = new V(), _thW = new V(), _thO = new V(), TH_GRIP = 0.16;
function tnHandleAt(t, out = new V()) { if (!LAB19 || !(FIX18 && t > tsto(T_STAB, 0.06))) return out.copy(TN_HANDLE);
  const dn = _thD.copy(away).negate().add(_thO.set(0, 0.15, 0)).normalize(), o = _thO.copy(STAB_PT).addScaledVector(away, 0.2);
  let s = 0; for (let k = 0; k < 4; k++) { stoWallAt(_thW.copy(o).addScaledVector(dn, s).sub(STO), t, _thW); s += _thW.sub(o).dot(dn) - s; }   // (along the blade to the wall)
  return out.copy(o).addScaledVector(dn, s - 0.09).addScaledVector(away, TH_GRIP); }
const _tnq = new THREE.Quaternion(), _tnq2 = new THREE.Quaternion(), _tnE = new THREE.Euler();
/* a point of her trunk (pelvis frame, the twist applied) in the world, straight from P */
function tnBodyPt(P, x, y, z, out = new V()) { return out.set(x, y, z).applyQuaternion(bodyQ(P, _tnq).multiply(_tnq2.setFromAxisAngle(_Y, P.twist || 0))).add(P.hip); }
function tnShoulder(P, s, out = new V()) {
  out.set(s * 0.19, 0.35, 0).applyEuler(_tnE.set(P.spine || 0, P.spineY || 0, P.spineZ || 0)); out.y += 0.15;
  return out.applyQuaternion(bodyQ(P, _tnq).multiply(_tnq2.setFromAxisAngle(_Y, P.twist || 0))).add(P.hip);
}
/* how far she has hauled a held arm in (1) against the pull (0): effort in surges, never a loop */
/* sph18d: the chamber's own clock for its noise (her struggle, the tentacles' haul): under slam the drop is EXIT_X s later than under
   new, and on the scene clock every wobble after it was a fresh draw (tentacle L2 through the wall at 65.4). Timings stay on t */
const tS = (t) => evT(t) - EXIT_X;
const tnHaul = (t, seed) => Math.pow(clamp(0.5 + 0.95 * afbm(tS(t) * 2.3, seed) + 0.25 * Math.sin(tS(t) * 7.3 + seed), 0, 1), 1.4);
/* a held hand: pulled out along the line from the shoulder to the tentacle's root; when she hauls, the elbow folds and the fist comes in */
function tnPull(P, s, key, t, haul, drop = 0) {
  const sh = tnShoulder(P, s), root = tnRootAt(key, t); root.y -= drop;
  const dist = root.sub(sh).length(), dir = root.normalize(), chest = tnBodyPt(P, s * 0.1, 0.52, 0.16);
  return sh.addScaledVector(dir, clamp(dist - 0.38, 0.3, 0.5 - 0.07 * clamp(drop / 0.5, 0, 1))).lerp(chest.addScaledVector(dir, 0.26), haul * 0.55).addScaledVector(dir, tnYank(key, s, t));   // (under (drop): never quite straight: at full stretch the arm's IK flipped its elbow between two answers frame to frame, a 0.37 m hand snap)   // (never right up to the root: there is always a span of it)
}
function tnFoot(P, s, key, t, len) {
  const hj = tnBodyPt(P, s * 0.088, -0.04, 0), mid = tnRootAt("L1", t).add(tnRootAt("L2", t)).multiplyScalar(0.5), root = tnRootAt(key, t).lerp(mid, 0.8);   // (her legs stay together: both pulled the same way)
  const dir = root.sub(tnBodyPt(P, 0, -0.04, 0)); dir.y = Math.max(dir.y, -0.1 * dir.length()); dir.normalize();
  return hj.addScaledVector(dir, len + tnYank(key, s, t));
}
/* ---- her weight in the clench (stoHeavy): her trunk (hips, pitch, roll, twist, spine) is the keyed fight passed through a causal
   second-order low-pass (HV_W rad/s, damping HV_Z: a little follow-through, ~0.18 s of lag), so she is hauled and rolled like a body,
   not flicked about faster than the flesh round her can follow. Still a pure function of time: the filter sums the keyed trunk
   (stoTrunkAt: pose core + the fight's trunk lines) at HV_N fixed offsets back from t; only the difference from the unfiltered trunk is
   added onto the layered pose, so breath and the 10a layers stay. Limbs are posed from the filtered trunk (the IK targets after it). ---- */
const HV_W = 8, HV_Z = 0.72, HV_H = 1 / 30, HV_N = 18, HV_F = ["pitch", "roll", "twist", "spine", "spineY", "spineZ"];
const HV_K = (() => { const wd = HV_W * Math.sqrt(1 - HV_Z * HV_Z), k = []; let sum = 0; for (let i = 0; i < HV_N; i++) { const h = Math.exp(-HV_Z * HV_W * i * HV_H) * Math.sin(wd * i * HV_H); k.push(h); sum += h; } return k.map((x) => x / sum); })();
const stoTrunkAt = (t) => stomachFight(poseCore(t), t, true);
const _hv = { t: NaN, e: null, d: null };
function stoHeavyDelta(t) {
  if (_hv.t === t && _hv.e === escapeAt) return _hv.d;
  const R0 = stoTrunkAt(t), d = { hip: new V(), yaw: 0 }; for (const f of HV_F) d[f] = 0;
  for (let i = 1; i < HV_N; i++) { const R = stoTrunkAt(t - i * HV_H), k = HV_K[i];
    d.hip.addScaledVector(R.hip, k); d.yaw += k * wrapA(R.yaw - R0.yaw); for (const f of HV_F) d[f] += k * ((R[f] || 0) - (R0[f] || 0)); }
  d.hip.sub(R0.hip); _hv.t = t; _hv.e = escapeAt; _hv.d = d; return d;
}
/* memoised on a fixed 1/60 s grid of scene time (each grid point once per escape branch), linear between: a frame's pose calls cost two
   lookups, and the result is still a pure function of t */
const HV_G = PHONE.lite ? HV_H : 1 / 60, _hvGrid = new Map(); let _hvGridE = null;
/* (mob20, phone mode's lighter gut: the grid is the filter's own step (1/30 s), so the 18 trunk poses a grid point convolves are the
   neighbouring points' too: each is posed once and kept (hip, yaw, the six trunk angles): one pose a grid point instead of 18, 30 a
   second of film instead of 1080. At 8 fps the 1/60 grid cost more poses a frame than everything else she does) */
const _hvT = new Map();
function stoTrunkI(m) { let r = _hvT.get(m); if (!r) { const R = stoTrunkAt(m * HV_H); r = { hip: R.hip.clone(), yaw: R.yaw }; for (const f of HV_F) r[f] = R[f] || 0; if (_hvT.size > 6000) _hvT.clear(); _hvT.set(m, r); } return r; }
function stoHeavyDeltaI(k) { const R0 = stoTrunkI(k), d = { hip: new V(), yaw: 0 }; for (const f of HV_F) d[f] = 0;
  for (let i = 1; i < HV_N; i++) { const R = stoTrunkI(k - i), w = HV_K[i]; d.hip.addScaledVector(R.hip, w); d.yaw += w * wrapA(R.yaw - R0.yaw); for (const f of HV_F) d[f] += w * (R[f] - R0[f]); }
  d.hip.sub(R0.hip); return d; }
function stoHeavyAt(t) {
  if (_hvGridE !== escapeAt) { _hvGrid.clear(); _hvT.clear(); _hvGridE = escapeAt; }
  const k = Math.floor(t / HV_G), u = t / HV_G - k, get = (i) => { let d = _hvGrid.get(i); if (!d) { d = PHONE.lite ? stoHeavyDeltaI(i) : stoHeavyDelta(i * HV_G); _hvGrid.set(i, d); } return d; };
  const a = get(k), b = get(k + 1), d = { hip: a.hip.clone().lerp(b.hip, u), yaw: lerp(a.yaw, b.yaw, u) }; for (const f of HV_F) d[f] = lerp(a[f], b[f], u); return d;
}
function stoHeavy(P, t) {
  const w = sm(T_CLENCH, tsto(T_CLENCH, 0.25), t); if (w <= 0) return;
  const d = stoHeavyAt(t); P.hip.addScaledVector(d.hip, w); P.yaw += w * d.yaw; for (const f of HV_F) P[f] = (P[f] || 0) + w * d[f];
}
/* how tightly she is curled (0..1): from the roll on, half curled between the holds (she struggles out of it), balled up tight in each,
   until the acid floods in (T_RISE) */
const STO_CURL_ON = false, STO_CURL_Y = -0.04;   // (the middle of her curl this far off the chamber's centre: high enough that the seal closes under her legs and back, clear of the acid)                                                  // R&D (see docs: with it on, gut_check and clip_check regress; off restores the fight as it was)
const stoCurlAt = (t, under, limp) => !STO_CURL_ON ? 0 : sm(TNB.roll0, TNB.roll1 + 0.2, t) * (1 - sst((t - T_RISE) / 0.7)) * (1 - under) * (1 - limp) * (0.5 + 0.5 * stoHoldAt(t));   // (as the acid floods in she uncurls and strains up for air)
/* lab19 (round 19, qa19 #4): from her landing to the clench she held one squat facing the wall (her hips moved ~10 cm) with her boots on
   top of the fluid. Now: her boots in it (she stands 12 cm lower); her weight shifts from leg to leg (the bearing knee bends, her hips
   roll over it); she rises and settles in the squat; she turns slowly this way and that; and from the stab on she strains back in
   surges (her hips back, leaning back, her face screwed up).
   Slow surges, never a tremble: afbm on the chamber's clock */
/* lab19 (r20, sto19 qa #18 / sph18): with sto19's clench wall on (STOWAVE), the old answer above is off and she took its squeezes like a doll.
   In each of its presses (from T_CLENCH + 0.35 every 1.55 s, 0.3 s build, 0.72 s hold; six of them) the breath is forced
   out of her: her ribcage squashed in all round (sqS), chest and chin down, eyes screwed shut, lips forced apart, her free arms (FK) pressed
   in to her sides; between them she eases and drags a breath. As sph18's W coil cinches round her curled bundle (about T_CLENCH + 1) she
   gasps and is squeezed smaller: knees drawn in, curled over. Fear and effort only. Pure in t */
function stoClenchPress(P, t, limp = 0, under = 0) {
  const c0 = T_CLENCH + 0.35, tau = t - c0; if (tau < -0.5 || tau > 6 * 1.55 + 1) return;   // (sto19's own press times: T_CLENCH + 0.35 + k 1.55, k = 0..5)
  const pr = (x) => { if (x < 0 || x >= 6 * 1.55) return 0; const ph = x % 1.55; return ph < 0.3 ? sst(ph / 0.3) : ph < 1.02 ? 1 : 1 - sst((ph - 1.02) / 0.38); };
  const k = (1 - 0.5 * limp) * (1 - 0.6 * under), cr = pr(tau) * k, rel = pr(tau - 0.3) * (1 - pr(tau)) * k;
  const c1 = T_CLENCH + 0.95, bs = typeof tnBindSq === "function" && typeof TN_BIND !== "undefined" && TN_BIND ? clamp(tnBindSq(t) || 0, 0, 1) : -1;   /* (r21: with sph18's coil toggle off tnBindSq is 0 throughout, which held the cinch off: the time stand-in then) */   // (sph18's helix cinch, 12c: how far the waist coil has cinched (last frame's); -1: not there, the time stand-in)
  const cn = (bs >= 0 ? sst(bs) : sst((t - c1) / 0.3) * (1 - sst((t - c1 - 0.9) / 0.9))) * k, gs = (bs >= 0 ? sst((bs - 0.25) / 0.15) * (1 - sst((bs - 0.75) / 0.25)) : sst((t - c1) / 0.12) * (1 - sst((t - c1 - 0.3) / 0.45))) * k, q = Math.max(cr, cn);   // (the gasp as it bites, 0.3-0.4, gone by full: sph18)
  if (q <= 0 && rel <= 0) return;
  P.sqS = Math.max(P.sqS || 0, 0.075 * cr + 0.06 * cn);
  P.spine += 0.1 * q - 0.06 * rel; P.headX += 0.12 * q - 0.18 * rel;
  if (!(P.ikL && P.ikL.w > 0)) { P.lSh = [P.lSh[0], P.lSh[1] - 0.3 * q]; P.lEl -= 0.25 * q; }
  if (!(P.ikR && P.ikR.w > 0)) { P.rSh = [P.rSh[0], P.rSh[1] + 0.3 * q]; P.rEl -= 0.25 * q; }
  P.lKnee += 0.28 * cn; P.rKnee += 0.28 * cn; P.lHip -= 0.2 * cn; P.rHip -= 0.2 * cn;
  P.squint = Math.max(P.squint || 0, 0.85 * q); P.fear = Math.max(P.fear || 0, q, gs);
  P.mouth = Math.max(lerp(P.mouth || 0, 0.4, cr), 0.85 * rel, 0.95 * gs);
}
function stoAlive(P, t) {
  let ins = 0; for (const r of INS_C) ins = Math.max(ins, sm(r.at - 0.3, r.at + 0.3, t) * (1 - sm(r.at + r.len - 0.3, r.at + r.len + 0.3, t)));   // (not in the inserted beats (evbeat, evseq): they pose her)
  const B = TNB, w = sst(sm(B.emerge - 0.3, B.emerge + 0.5, t)) * (1 - sst(sm(T_CLENCH - 0.45, T_CLENCH - 0.05, t))) * (1 - ins); if (w <= 0) return;
  const N = (f, k) => afbm(tS(t) * f, k), hold = sm(T_STAB - 0.1, T_STAB + 0.4, t);
  const fw = _alF.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), rt = _alR.set(fw.z, 0, -fw.x);           // (her forward and her side, from her yaw)
  const shift = clamp(1.25 * N(0.32, 301), -1, 1), rise = clamp(1.3 * N(0.27, 303), -1, 1), haul = hold * Math.pow(clamp(0.45 + 1.1 * N(0.55, 305), 0, 1), 1.5);
  P.hip.y -= w * (0.12 - 0.045 * rise); P.hip.addScaledVector(rt, w * 0.15 * shift).addScaledVector(fw, w * (0.1 * N(0.23, 307) - 0.08 * haul));
  P.yaw += w * (0.8 * N(0.11, 309) + 0.12 * shift);
  P.roll += w * 0.1 * shift; P.pitch -= w * (0.06 * rise + 0.22 * haul); P.spine += w * (0.08 * haul - 0.04 * rise);
  P.spineY = (P.spineY || 0) + w * 0.18 * N(0.21, 311);
  const kb = w * 0.28 * shift;                                                                          // (the bearing leg bends; the other eases)
  P.lKnee += kb - w * 0.35 * rise; P.rKnee -= kb + w * 0.35 * rise; P.lHip += w * (0.16 * rise - 0.1 * shift); P.rHip += w * (0.16 * rise + 0.1 * shift);
  P.mouth = Math.max(P.mouth || 0, w * 0.5 * haul); P.squint = Math.max(P.squint || 0, w * 0.4 * haul);
  /* cam19: "Die, just die (her face)" and "Bones (her face)" saw only the back of her head (she faces the wall from 0.5 m, and the lens is
     clamped in behind her). She looks back over her shoulder into the room in each: her shoulders come round, then her head */
  const d0 = tsto(T_STAB, 0.22), b0 = tsto(T_STAB, 1.4);   // (the two shots' starts, as 14 has them; tsto runs on the chamber's stretched clock, not seconds)
  let l1 = sst(sm(d0 - 0.05, d0 + 0.3, t)) * (1 - sst(sm(b0 - 0.3, b0, t))), l2 = sst(sm(b0, b0 + 0.35, t)) * (1 - sst(sm(b0 + 1.6, b0 + 2.1, t)));
  if (LAB19) { const q = lk19Shot(t); l1 = q.d; l2 = q.b; }   // (lab19, r21: keyed to the shots on screen, lk19Shot)
  const lb = Math.max(l1, l2) * w;
  if (lb > 0) { const L = _alF.copy(STO).addScaledVector(away, l1 >= l2 ? -1.14 : -0.7).addScaledVector(side, l1 >= l2 ? -0.42 : -0.9); L.y = P.hip.y + 0.7;   // (toward each shot's lens (14: stoCam), over her shoulder)
    const head = tnBodyPt(P, 0, 0.7, 0, _alR), q = bodyQ(P, _tfq).multiply(_tnq2.setFromAxisAngle(_Y, P.twist || 0)).invert(), l = L.sub(head).applyQuaternion(q);
    const sg = Math.sign(Math.atan2(l.x, l.z) || 1), sY = lerp(P.spineY || 0, 0.7 * sg, lb);   // (round toward that side: shoulders, then her head over her shoulder)
    P.spineY = sY; P.headY = lerp(P.headY, 1.15 * sg, lb); P.yaw += 0.55 * sg * l2 * w;   /* (in "Bones" the lens is further round behind her: her hips come round too) */ P.headX = lerp(P.headX, 0.05, 0.5 * lb); P.fear = Math.max(P.fear || 0, lb); P.mouth = Math.max(P.mouth || 0, 0.6 * lb); }
}
const _alF = new V(), _alR = new V();
/* lab19 (r20, parent / ev19 #47): in "Die, just die (her face)" and "Bones (her face)" her right arm, flung up over her head by the stab
   (10_pose: rSh -1.7), lay across her face as she looked round (stoAlive's look-backs l1, l2). Through each look it comes down, the fist drawn
   in to her chest; her left hand stays on the machete's grip. Called after 10_pose's stab block */
/* lab19 (r21): "Die, just die (her face)" and "Bones (her face)" as they are on screen (12dz SPW_SHOT, set by 14 each frame: last frame's
   shot). Their starts as 14's list has them (tsto(T_STAB, 0.22 / 1.4)) no longer match the cuts in play (v41.06: 72.6 / 74.1 against
   76.9 / 77.7 on screen), so the looks keyed to them came before either shot. d, b: 0..1, eased in over 0.3 s from each cut */
const _lkH = new V();
/* (end20, the parent's bone_turn: SPW_SHOT is LAST frame's shot (14 sets it after she is posed), so on a cut's own frame the look still belonged
   to the shot before, and it was let go as a step on the new shot's second frame: 74.1125 head 91 degrees, spine 39; 75.3125 head 89, spine 36,
   mid-shot. From the cut's time on (SPW_SHOT.t1, the next shot's start as 14 listed it) this reads the next shot: both changes fall on the cut) */
function lk19Shot(t) { const S2 = typeof SPW_SHOT !== "undefined" ? SPW_SHOT : null, nx = END20 && S2 && S2.n1 && t >= S2.t1 && t < S2.t1 + 0.1, n = S2 && (nx ? S2.n1 : S2.name), u = S2 ? t - (nx ? S2.t1 : S2.t0) : 0;
  return { d: n === "Die, just die (her face)" ? sst(clamp((u + 0.1) / 0.4, 0, 1)) : 0, b: n === "Bones (her face)" ? sst(clamp((u + 0.05) / 0.35, 0, 1)) : 0 }; }
function stoLookArm(P, t) {
  if (!LAB19) return; const B = TNB, d0 = tsto(T_STAB, 0.22), b0 = tsto(T_STAB, 1.4);
  let ins = 0; for (const r of INS_C) ins = Math.max(ins, sm(r.at - 0.3, r.at + 0.3, t) * (1 - sm(r.at + r.len - 0.3, r.at + r.len + 0.3, t)));
  const w = sst(sm(B.emerge - 0.3, B.emerge + 0.5, t)) * (1 - sst(sm(T_CLENCH - 0.45, T_CLENCH - 0.05, t))) * (1 - ins);
  const q = lk19Shot(t), k = Math.max(q.d, q.b) * w; if (k <= 0) return;
  const kb = q.b / Math.max(q.d + q.b, 1e-6);   // (r21 parent: in "Bones" the fist drawn to her chest still crossed her jaw for that lens: there it goes low and out to her side)
  P.rSh = [lerp(P.rSh[0], lerp(-0.55, -0.15, kb), k), lerp(P.rSh[1], lerp(-0.25, -0.75, kb), k)]; P.rEl = lerp(P.rEl, lerp(-1.6, -0.75, kb), k); P.clawR = Math.max(P.clawR || 0, 0.7 * k);
  if (P.ikL && kb > 0) P.ikL.hint = P.ikL.hint.clone().lerp(_lkH.set(0, -1, 0).addScaledVector(away, 0.35).addScaledVector(side, -0.3), kb * k);   // (in "Bones" her left forearm, up to the grip, lay level across her jaw (elbow up and over): elbow down, it rises beside her face)
}
/* end20: once she is still under the acid she is not a statue. From T_STILL - 0.2 her pose was held to the frame for the rest of "Under"
   and "Under (section)" (1.8 s, the film's last sight of her). Limp, the coils draw her slowly down and she turns in them: her head
   lolls over, her jaw goes slack, her back gives, her knees and her held arms ease, her tail trails. Slow and continuous (no tremble),
   growing until her pose is held (T_HER_HOLD). Pure in t */
function stoDrift(P, t, limp) {
  const u = t - T_STILL, d = limp * sst((u + 0.2) / 1.25)   /* (was / 2.4: most of the drift fell in the black; qa19 #42) */, s1 = Math.sin(u * 1.5), s2 = Math.sin(u * 1.05 + 1.3);
  P.hip.y -= 0.06 * d; P.hip.addScaledVector(side, 0.025 * d * s2);
  P.roll += 0.06 * d + 0.05 * d * s2; P.pitch += 0.05 * d; P.spine -= 0.1 * d; P.spineZ = (P.spineZ || 0) + 0.05 * d * s1;
  P.headX -= 0.16 * d; P.headZ = (P.headZ || 0) + 0.24 * d; P.headY += 0.12 * d * s2;
  P.mouth = lerp(P.mouth, 0.4, 0.8 * d); P.squint = lerp(P.squint, 0.3, 0.8 * d);
  P.lKnee += 0.16 * d; P.rKnee -= 0.1 * d; P.lHip += 0.08 * d; P.rHip -= 0.05 * d * s1; P.tailBase += 0.18 * d * s1;
  for (const k of ["ikL", "ikR"]) if (P[k] && P[k].w > 0) P[k] = Object.assign({}, P[k], { p: P[k].p.clone().addScaledVector(_Y, (k === "ikL" ? 0.05 : 0.035) * d * (1 + 0.6 * s1)), w: P[k].w * (1 - 0.25 * d) });
}
function stomachFight(P, t, trunkOnly = false) {
  if (escapeAt !== null || t < T_SPLASH || t > TNB.end) return P;
  const B = TNB, N = (f, s) => afbm(tS(t) * f, s), up = _Y;
  const mixA = (a, b, w) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w)];
  // ---- the first lashes: she flinches from them
  { const f1 = kick(B.emerge + 0.62, 0.12, t), f2 = kick(tsto(T_POUND, 0.32), 0.1, t);
    P.spine += 0.12 * f1 + 0.08 * f2; P.headX -= 0.2 * f1; P.headY += 0.45 * f1 - 0.5 * f2; P.roll += 0.08 * f1 - 0.06 * f2; P.squint = Math.max(P.squint, 0.7 * Math.max(f1, f2)); }
  if (TN_STAGE) stoFaceTent(P, t, 0);                                       // (the takes before the clench here; those in the crush last, below: the crush poses her head)
  // ---- A has her right wrist: the arm is hauled back off the wall, her shoulders come round with it, she hauls against it
  const wB = sm(B.grabR + 0.03, B.grabR + 0.2, t) * (1 - sm(B.letGo, B.letGo + 0.26, t));
  if (wB > 0) {
    const h = tnHaul(t, 51) * sm(B.grabR + 0.28, B.grabR + 0.5, t), give = wB * (1 - 0.55 * h), jolt = kick(B.grabR + 0.05, 0.13, t);
    P.spineY = (P.spineY || 0) + 0.55 * give + 0.2 * jolt; P.spineZ = (P.spineZ || 0) - 0.1 * give; P.spine = lerp(P.spine, -0.08, 0.6 * wB);
    P.roll -= 0.12 * give + 0.08 * jolt; P.pitch = lerp(P.pitch, 0.22, 0.5 * wB);
    const back = sm(B.grabR + 0.1, B.grabR + 0.3, t) * (0.6 + 0.4 * sm(-0.2, 0.5, N(1.1, 57)));    // she looks round at what has her (her face comes to the lens), and back to the wall
    P.headY = lerp(P.headY, 0.95, wB * back); P.headX = lerp(P.headX, 0.05, wB * back * 0.8); P.squint = Math.max(P.squint, 0.55 * wB * h); P.mouth = Math.max(P.mouth, 0.8 * wB);
    const dH = tnRootAt("A", t).sub(P.hip).setY(0).normalize(); P.hip.addScaledVector(dH, 0.07 * give + 0.03 * jolt);
    P.rHip = lerp(P.rHip, -1.0, 0.6 * wB); P.rKnee = lerp(P.rKnee, 1.75, 0.6 * wB);               // the knee on that side comes out to brace
    P.ikR = { p: tnPull(P, 1, "A", t, h), w: wB, hint: new V(0, -0.9, 0).addScaledVector(away, 0.5) };
  }
  // ---- the swing: the blade comes round in an arc (through C) rather than straight to the wall
  if (P.ikL && t > tsto(T_STAB, -0.12) && t < tsto(T_STAB, 0.05)) { const u = sm(tsto(T_STAB, -0.1), T_STAB, t); P.ikL.p = P.ikL.p.clone().addScaledVector(up, 0.13 * Math.sin(Math.PI * u)).addScaledVector(side, 0.1 * Math.sin(Math.PI * u)); }
  { const fl = kick(B.cutLunge + 0.2, 0.12, t) * (1 - sm(tsto(T_STAB, -0.15), tsto(T_STAB, -0.05), t)); P.headX += 0.18 * fl; P.spine += 0.1 * fl; }   // she ducks from the lunge
  if (LAB19) stoAlive(P, t);
  if (t < T_CLENCH) { if (STOWAVE) { stoWaveTrunk(P, t); if (!trunkOnly) stoWaveLimbs(P, t); } return P; }   // (also the trunk-only evaluation before the clench; round 13: the rolling rings ride her from the splash)
  // ---- the clench: caught by the ankles, hauled off the wall, torn off the handle, rolled over, held and drawn under
  const y1 = sm(B.yank1, B.yank1 + 0.4, t), y2 = sm(B.slip, B.slip + 0.42, t), rl = sm(B.roll0, B.roll1, t), sit = sm(B.sit0, B.sit1, t);   // (yanks over 0.4 s: hauled, not flicked)
  const pry = stoPryPush(t), cj = stoCinchJolt(t), gL = sm(B.wrL, B.wrL + 0.25, t);
  const gR = Math.max(sm(B.wrR, B.wrR + (STO_PACE ? 0.25 : 0.2), t) * (1 - sm(B.wrRfree, B.wrRfree + 0.2, t)), LAB19 ? sm(B.wrR2 - 0.15, B.wrR2 + 0.85, t) : sm(B.wrR2, B.wrR2 + 0.25, t));   // (lab19, qa19 #16 / r20 sph18: caught again, her arm is drawn out over 1 s (0.6 s with a double ease stepped her elbow 17-24 cm a frame, 120.8), not flung from across her chest in 0.13)   // (torn free, then caught again)
  const tear = kick(B.wrRfree, 0.2, t), kickOff = kick(B.ank2Rfree, 0.2, t), reR = kick(B.wrR2, 0.16, t);
  const under = sm(B.under0, B.under1, t), strain = sm(B.strain0, B.strain0 + 0.6, t) * (1 - under), limp = STO_PACE ? sm(T_STILL - 0.2, T_STILL + 0.9, t) : sm(tsto(T_STILL, -0.1), tsto(T_STILL, 0.6), t);
  // round 11: her heaves against the coils (bound: hv, x (1 - under)) and under the acid (uh), and the wriggle between them, fading as she weakens
  const hv = stoHeaveAt(t, STO_HEAVES), uh = stoHeaveAt(t, STO_UHEAVES), hb = stoHandBreak(t), HS = hv.s * (1 - under), HG = hv.g * (1 - under), US = uh.s * under * (1 - limp) * (END20 ? 1.7 : 1);   // (end20: under the acid her heaves moved her trunk 3 cm and 0.1 rad: nothing on screen, she hung there. Now near the size of the heaves above it)
  const wrig = STO_PACE ? under * (1 - limp) * (1 - sm(T_SUB + 0.4, T_STILL, t)) : 0;
  const held = 1 - sm(B.slip - 0.03, B.slip + 0.07, t), jolt1 = kick(B.yank1, 0.12, t), jolt2 = kick(B.slip, 0.14, t);
  // the handle: both hands on it from the stab until she is torn off; then reaching for it as she slides away
  if (t < B.roll1) {
    const reach = (1 - held) * 0.8 * (1 - sm(B.roll0 + 0.03, B.roll0 + 0.2, t)), w = Math.max(held, reach), base = P.ikL && P.ikL.w > 0 ? P.ikL : null;
    const p = tnHandleAt(t); if (base) p.lerp(base.p, clamp(1 - sm(T_CLENCH, tsto(T_CLENCH, 0.25), t), 0, 1));
    P.ikL = { p, w: Math.max(w, base ? base.w * (1 - sm(T_CLENCH, tsto(T_CLENCH, 0.25), t)) : 0), hint: side.clone().multiplyScalar(-0.9).addScaledVector(away, 0.3) };
    const wr = sm(B.ankL + 0.1, B.yank1, t) * Math.max(held, reach * 0.7);
    if (wr > 0) P.ikR = { p: tnHandleAt(t).addScaledVector(up, 0.075).addScaledVector(side, -0.03), w: wr, hint: side.clone().multiplyScalar(0.9).addScaledVector(away, 0.3) };
  }
  { const over = sm(B.yank1, B.yank1 + 0.2, t);                              // the keyed arms follow (overhead, toward the handle), so the IK never blends across a flip
    P.lSh = mixA(P.lSh, [-2.75, 0.15], over); P.rSh = mixA(P.rSh, [-2.75, -0.15], over); P.lEl = lerp(P.lEl, -0.35, over); P.rEl = lerp(P.rEl, -0.35, over); }
  { // she looks back over her shoulder at what has her ankles (toward the lens) before the yank
    const g = sm(B.ankL + 0.05, B.ankL + 0.25, t) * (1 - sm(B.slip, B.slip + 0.2, t));
    P.headY = lerp(P.headY, -1.0, g * (0.65 + 0.3 * N(1.6, 61))); P.spineY = (P.spineY || 0) - 0.3 * g; P.headX = lerp(P.headX, 0.1, g); P.mouth = Math.max(P.mouth, 0.85 * g); P.fear = Math.max(P.fear, g); P.flail = Math.max(P.flail, g);
  }
  let pt = 0;
  if (y1 > 0) {
    const pool0 = POOL_Y0;
    const h1 = stoPt(-0.4, 0.05, pool0 + 0.27), h2 = stoPt(-0.24, 0.07, pool0 + 0.15);
    P.hip.lerp(h1, y1).lerp(h2, y2);
    P.hip.y += y1 * (0.24 * sm(B.strain0 - 0.2, B.strain0 + 0.8, t) * (1 - under) - 0.05 * limp + 0.02 * N(2.1, 62) * (1 - limp) - 0.04 * jolt1 - 0.05 * jolt2);   // (x y1: these came on in one frame)
    P.hip.addScaledVector(away, y1 * (0.05 * jolt1 + 0.06 * jolt2 - 0.07 * under + 0.015 * N(1.7, 63))).addScaledVector(side, y1 * 0.02 * N(1.4, 64));
    pt = lerp(1.1, 0.5, sit) - 0.3 * pry + 0.3 * kick(B.wrR, 0.14, t) + 0.25 * kick(B.wrL, 0.14, t) + 0.22 * reR - 0.18 * tear + 0.2 * cj; pt = lerp(pt, 0.14, strain); pt = lerp(pt, 0.85, under);
    P.pitch = lerp(P.pitch, pt + 0.05 * N(1.9, 65) * (1 - limp), y1); P.twist = Math.PI * rl;
    P.roll = lerp(P.roll, 0.1 * N(1.5, 66) * (1 - 0.6 * limp) + 0.14 * jolt1 + 0.25 * Math.sin(Math.PI * rl) * 0.4, y1);
    let sp = lerp(0.05, 0.16, sit) + 0.12 * pry + 0.16 * cj;   // (each cinch folds her over it) sp = lerp(sp, -0.22, strain); sp = lerp(sp, 0.12, under);
    P.spine = lerp(P.spine, sp, y1); P.spineY = lerp(P.spineY || 0, 0.35 * gR * (1 - gL) * (1 - under) - 0.3 * kick(B.wrL, 0.2, t) - 0.3 * tear + 0.25 * reR, sit); P.spineZ = lerp(P.spineZ || 0, 0.06 * N(1.2, 67), y1);
    // the curl (stoCurl): in each hold the walls fold her up, back rounded; the tentacles hold her up in the middle of the chamber, so
    // the chamber's centre lies inside the ball she makes (the walls can then close onto all of her: 12a2)
    if (STO_PACE) {                                                         // round 11: she wrenches up against the waist coil, arches and twists; it snaps her back down
      const dW = tnRootAt("W", t).sub(P.hip).setY(0).normalize(), jj = hv.j * (1 - under) + 0.6 * uh.j * under;
      P.hip.y += 0.075 * HS - 0.02 * HG - 0.035 * jj + 0.05 * US + 0.02 * hb; P.hip.addScaledVector(dW, -0.05 * HS - 0.03 * US);
      P.pitch -= 0.3 * HS + 0.2 * US; P.spine += -0.26 * HS + 0.14 * HG + 0.12 * jj - 0.18 * US + 0.025 * wrig * afbm(tS(t) * 3.1, 621);
      P.roll += 0.2 * hv.d * HS + 0.14 * uh.d * US + 0.04 * wrig * afbm(tS(t) * 2.6, 622); P.twist += 0.22 * hv.d * HS + 0.12 * uh.d * US; P.spineZ = (P.spineZ || 0) + 0.1 * hv.d * HS;
    }
    const cw = stoCurlAt(t, under, limp); P.spine += 0.42 * cw; P.pitch += 0.25 * cw; P.spineZ *= 1 - 0.7 * cw;
    const aw = !STO_CURL_ON ? 0 : sm(B.slip, B.roll1 + 0.35, t) * (1 - sst((t - T_RISE) / 0.7)) * (1 - under); if (aw > 0) P.hip.addScaledVector(STO.clone().setY(STO.y + STO_CURL_Y).sub(tnBodyPt(P, 0, 0.17, 0.12)), aw);
  }
  if (STOWAVE) stoWaveTrunk(P, t);                                        // round 13: carried along by the rings, crushed, spat back, rolled (low-passed by stoHeavy)
  if (trunkOnly) { if (TN_STAGE) stoFaceTent(P, t, 1); return P; }      // (stoTrunkAt: the trunk is all the filter needs)
  stoHeavy(P, t);                                                          // her weight: the trunk low-passed; everything below is posed from it
  if (y1 > 0) {
    // head: up at the handle; then down at the coil she is prying at; round to each wrist as it is taken; chin up for air
    const hx = lerp(-0.45, 0.15, rl) + 0.45 * pry * (1 - gR * 0.6) - 0.5 * strain - 0.25 * under;
    const hy = 0.6 * kick(B.wrR + 0.02, 0.16, t, 0.6) * (1 - gL) + 0.55 * gR * (1 - gL) * (1 - strain) * (0.5 + 0.5 * N(1.3, 68)) - 0.65 * gL * (1 - strain) * (0.6 + 0.4 * N(1.1, 69)) + 0.2 * N(0.9, 70) * strain;
    const wh = sm(B.slip, B.slip + 0.2, t) * (1 - limp);
    P.headX = lerp(P.headX, hx, wh); P.headY = lerp(P.headY, hy, wh); P.headZ = lerp(P.headZ, 0.1 * N(1.5, 71), wh);
    P.fear = lerp(P.fear, 1, 1 - limp); P.flail = lerp(P.flail, 1, (1 - limp) * (1 - 0.5 * under)); P.ear = lerp(P.ear, -1, 1 - limp);
    P.mouth = lerp(P.mouth, Math.max(P.mouth, 0.55 + 0.4 * Math.abs(N(3.1, 72)), 0.95 * Math.max(cj, tear)), (1 - under) * y1); P.squint = Math.max(P.squint, 0.9 * Math.max(cj, tear, kickOff) * (1 - under)); P.squint = lerp(P.squint, Math.max(P.squint * 0.5, 0.75 * pry * (0.5 + 0.5 * Math.sin(tS(t) * 9))), (1 - under) * y1);
    P.tailBase = lerp(P.tailBase, 1.25, sit) + (STO_PACE ? 0.6 + 0.5 * sm(B.wrR2 - 0.6, B.wrR2, t) * (1 - sm(B.wrR2 + 0.9, B.wrR2 + 1.4, t)) : 0) * Math.max(pry, 0.5 * strain) * (1 - under);   // (the shoves pitch her back: the tail kept off the floor; lifted further round the wrist re-catch, where the PS1 tail met the floor at 64.35) pitch her back: the tail kept off the floor)
    // legs: dragged out behind her by the ankles; free and kicking after the roll; caught again one at a time
    const kickW = sm(B.kickFree, B.kickFree + 0.15, t), kc = evT(t) * 10.5;
    const flex = -(1.42 - pt) * sit;                                       // sitting: thighs out in front of her
    const fkL = [lerp(-0.12, flex - 0.1 + 0.25 * Math.sin(kc), kickW), lerp(0.3, 0.4 + 0.3 * Math.sin(kc + 1.1), kickW)], fkR = [lerp(-0.12, flex - 0.1 - 0.25 * Math.sin(kc), kickW), lerp(0.3, 0.4 - 0.3 * Math.sin(kc + 1.1), kickW)];   // (knees never up into the coil round her waist)
    P.lHip = lerp(P.lHip, fkL[0], y1); P.lKnee = lerp(P.lKnee, fkL[1], y1); P.rHip = lerp(P.rHip, fkR[0], y1); P.rKnee = lerp(P.rKnee, fkR[1], y1);
    const hint = new V(0, -Math.cos(Math.PI * rl), 0).addScaledVector(side, 0.9 * Math.sin(Math.PI * rl)).addScaledVector(away, 0.15);
    const drag = sm(FIX18 ? B.yank1 : B.yank1 - 0.1, B.yank1 + 0.32, t) * (1 - sm(B.kickFree, B.kickFree + 0.16, t));   // (fix18: from yank1, as the y1 block it sits in opens there: from yank1 - 0.1 it came on at w 0.19 in one frame, a 13 cm foot snap at 73.13) (round 11: the feet hauled out behind her over 0.42 s, was 0.2: her ankles went 7 m/s and the ankle tentacles whipped, 4000 m/s2)
    const cR = Math.max(sm(B.ank2R, B.ank2R + (STO_PACE ? 0.2 : 0.14), t) * (1 - sm(B.ank2Rfree, B.ank2Rfree + 0.15, t)), sm(B.ank3R, B.ank3R + 0.25, t)), cL = sm(B.ank2L, B.ank2L + 0.14, t);
    if (B.ank2Rfree < 1e8) { const dr = sm(B.ank2Rfree - 0.55, B.ank2Rfree - 0.1, t) * (1 - sm(B.ank2Rfree, B.ank2Rfree + 0.3, t));   // she draws the knee up against it, then drives the heel out and it slips off
      P.rKnee += 0.7 * dr - 0.9 * kickOff; P.rHip -= 0.35 * dr - 0.25 * kickOff; }
    const lenR = 0.74 + 0.06 * Math.sin(tS(t) * 8.3) * (1 - under) + 0.04 * under - (B.ank2Rfree < 1e8 ? 0.16 * sm(B.ank2Rfree - 0.55, B.ank2Rfree - 0.1, t) : 0), lenL = 0.73 - 0.06 * Math.sin(tS(t) * 7.1 + 1) * (1 - under) + 0.05 * under;
    if (drag > 0) { P.ikFootL = { p: tnFoot(P, -1, "L1", t, 0.79), w: drag, hint, flat: 0 }; P.ikFootR = { p: tnFoot(P, 1, "L2", t, 0.77), w: drag, hint, flat: 0 }; }
    // round 11: on each heave she draws her knees up against the ankle coils and drives her heels out (a hard, quick kick: the coils give and snap back)
    const kk = STO_PACE ? 0.14 * HG - 0.1 * HS + 0.07 * Math.sin(tS(t) * 15.5) * (hv.e * (1 - under) + 0.6 * uh.e * under) : 0;
    if (cR > 0) P.ikFootR = { p: tnFoot(P, 1, "L1", t, lenR - kk), w: cR * (1 - 0.3 * limp), hint: hint.clone().addScaledVector(side, 0.25), flat: 0 };
    if (cL > 0) P.ikFootL = { p: tnFoot(P, -1, "L2", t, lenL - kk * (STO_PACE ? -0.6 + 1.6 * (0.5 + 0.5 * Math.sin(tS(t) * 15.5 + 2)) : 1)), w: cL * (1 - 0.3 * limp), hint: hint.clone().addScaledVector(side, -0.25), flat: 0 };
    // arms: after the roll, both hands to the coil round her waist; then each wrist is taken and hauled out to its wall
    const armW = sm(B.roll0 + 0.2, B.roll1 + 0.1, t);
    if (armW > 0) {
      const eff = 0.5 + 0.5 * Math.sin(tS(t) * 9), hintA = (s) => new V(0, -0.35, 0).addScaledVector(away, -0.3).addScaledVector(side, 0.9 * s);   // elbows out and back (after the roll her right is +side)
      const pL = tnBodyPt(P, -0.12 - 0.03 * eff, 0.13, 0.2 + 0.04 * eff), pR = tnBodyPt(P, 0.11 + 0.03 * eff, 0.12, 0.2 + 0.04 * eff);   // fingers hooked under its lower edge
      const hvH = clamp(0.95 * hv.a * (1 - under) + (END20 ? 1 : 0.7) * uh.a * under * (1 - limp), 0, 1);   // (end20: under the acid her arms hung splayed and still for the last second: full hauls on each heave, weaker each time, to the end)              // (round 11: each heave hauls both arms in against their coils; flung out as she gathers)
      const preR = sm(B.sit0, B.sit1, t); let hR = Math.max(tnHaul(t, 81) * sm(B.wrR + 0.3, B.wrR + 0.5, t) * (1 - under), sm(B.wrRfree - 0.6, B.wrRfree - 0.05, t) * (1 - under), hvH * gR), hL = Math.max(tnHaul(t, 83) * sm(B.wrL + 0.3, B.wrL + 0.5, t) * (1 - under), hvH * gL);   // (hR: she hauls it all the way in, and it comes free)
      const uH = LAB19 ? under * (1 - limp) * (1 - (END20 ? 0.3 : 0.5) * sm(B.under1, T_STILL, t)) : 0;   // (lab19: drawn under, she still hauls on both held arms in weakening surges between the heaves: not hung out straight)
      if (uH > 0) { const uG = END20 ? 1 : 0.75; hR = Math.max(hR, uG * uH * tnHaul(t, 85) * gR); hL = Math.max(hL, uG * uH * tnHaul(t, 87) * gL); }
      const drop = 0.5 * under;
      const tpR = tnPull(P, 1, "B", t, hR, drop);
      P.ikR = { p: pR.lerp(tpR, gR), w: armW * Math.max(preR * (1 - gR), gR) * (1 - 0.45 * limp), hint: hintA(1) };
      if (END20 && LAB19 && t > B.wrR2 - 0.1 && gR > 0 && gR < 1) P.ikR.p.addScaledVector(side, 0.28 * Math.sin(Math.PI * gR));   // (end20, qa20: caught again, her hand's target was drawn from her chest out to the coil straight past her shoulder (0.2 m from it): the reach swung right round in two frames (her right shoulder 53 and 55 degrees, "At the surface (her face)"; with the arc blend above, 117 degrees in one). It is drawn out round her side instead)
      if (!END20) { const hc0 = LAB19 ? sm(B.wrR2 - 0.35, B.wrR2 - 0.1, t) : 0; if (hc0 > 0) { const d = P.ikR.p.clone().sub(tnShoulder(P, 1)).normalize(), hh = d.clone().cross(_alF.set(0, -1, 0).addScaledVector(away, -0.25)); if (hh.lengthSq() > 1e-4) P.ikR.hint = P.ikR.hint.clone().normalize().lerp(hh.normalize(), hc0); } }   // (the round 19 hinge, as it was, with the round 20 fixes off)
      const hc = LAB19 && END20 ? sst(sm(B.wrR2 - 0.9, B.wrR2 - 0.2, t)) : 0;   // (lab19, qa19 #16: hauled out to her side, the reach lies along the hint (a hinge across her: elbows out and back) and the elbow flipped (82.87, 42 cm). Through the catch the hinge is from the reach and an elbow pointing down)
      if (hc > 0) { const d = P.ikR.p.clone().sub(tnShoulder(P, 1)).normalize(), eD = tnBodyPt(P, 0.25, 0.42, -0.35, _alF).sub(tnBodyPt(P, 0, 0.42, 0)).add(_alR.set(0, -0.15, 0)); eD.addScaledVector(d, -eD.dot(d));   // (the elbow back behind her and a little out: "down" lay along her reach as the arm swung down and the hinge flipped, 120.8)   // (r20, sph18: the two hinges were near opposite, and lerping them swung the elbow 24 cm a frame (120.83 default). The elbow's own direction about the reach (hinge x reach) is turned from the old one to the new, then the hinge rebuilt)
        const e0 = P.ikR.hint.clone().cross(d); e0.addScaledVector(d, -e0.dot(d));
        if (eD.lengthSq() > 1e-6 && e0.lengthSq() > 1e-6) { eD.normalize(); e0.normalize(); const ang = Math.acos(clamp(e0.dot(eD), -1, 1)), ax = e0.clone().cross(eD); if (ax.lengthSq() < 1e-8) ax.copy(d); ax.normalize();
          const e = e0.applyAxisAngle(ax, ang * hc); P.ikR.hint = d.clone().cross(e).normalize(); } }
      P.ikL = { p: pL.lerp(tnPull(P, -1, "A", t, hL, drop), gL), w: armW * Math.max(preR * (1 - gL), gL) * (1 - 0.45 * limp), hint: hintA(-1) };
      if (END20 && under > 0 && limp < 1) {   // end20, qa19 #42: "Under" had no struggle (her held arms hung splayed, hands 0.1 .. 0.2 m/s). Her last fight: both arms wrench at their coils in big strokes (2.1 a second, out of step), weaker and weaker until she goes still
        const e = under * (1 - limp) * sm(T_SUB + 0.3, T_SUB + 0.9, t) * (1 - 0.55 * sm(T_SUB + 1.2, T_STILL, t)), ph = (t - T_SUB) * 2 * Math.PI * 2.1;
        P.ikR.p.addScaledVector(_Y, 0.11 * e * Math.sin(ph)).addScaledVector(side, 0.07 * e * Math.cos(ph)).addScaledVector(away, 0.05 * e * Math.sin(ph * 0.5));
        P.ikL.p.addScaledVector(_Y, 0.11 * e * Math.sin(ph + 2.2)).addScaledVector(side, -0.07 * e * Math.cos(ph + 2.2)).addScaledVector(away, 0.05 * e * Math.sin(ph * 0.5 + 1.4));
        P.twist += 0.1 * e * Math.sin(ph * 0.5 + 0.6); P.headY += 0.22 * e * Math.sin(ph * 0.5 + 2); }
      if (hb > 0) {                                                           // round 11: under, her right hand comes up through the surface, clawing; B drags it back down
        const sh = tnShoulder(P, 1), py = poolYAt(t), tgt = sh.clone().addScaledVector(side, 0.12).addScaledVector(away, 0.06); tgt.y = py + 0.17 + 0.03 * Math.sin(tS(t) * 13);
        const d = tgt.sub(sh), L = d.length(); if (L > 0.62) d.multiplyScalar(0.62 / L); const p = sh.add(d);
        P.ikR = { p: P.ikR.p.clone().lerp(p, hb), w: Math.max(P.ikR.w, hb), hint: P.ikR.hint }; P.clawR = Math.max(P.clawR || 0, hb); }
      /* fix18 (lab18): from her right wrist tearing free (wrRfree) to its catch again (wrR2) its target came up to within ~0.2 m of her shoulder, where the IK has no steady
         elbow (78.23: 0.27 m elbow steps). Kept at least 0.45 m out from the shoulder, along the same direction */
      const tfw = FIX18 ? sm(B.wrRfree - 1.0, B.wrRfree - 0.6, t) * (1 - sm(B.wrR2 + 0.35, B.wrR2 + 0.65, t)) : 0;   // (from the tear to the catch again (wrR2, 78.2): the pose elsewhere as it was)
      if (tfw > 0 && P.ikR && P.ikR.w > 0) { const shp = tnShoulder(P, 1), d = P.ikR.p.clone().sub(shp), L = d.length();
        if (L < 0.45 && L > 1e-6) P.ikR = Object.assign({}, P.ikR, { p: P.ikR.p.clone().lerp(shp.addScaledVector(d, 0.45 / L), tfw) }); }
      // round 11: an elbow hint that lies along the reach (|hint . reach| > 0.5 .. 0.95: under, the coils haul her hands down along it) leaves the
      // elbow's plane to the last few degrees and it wandered frame to frame (68.4: 8-20 cm hand jumps); there it eases to elbow out and back
      for (const [ik, sg] of [[P.ikR, 1], [P.ikL, -1]]) { if (!ik || !(ik.w > 0)) continue;
        const shp = tnShoulder(P, sg), dir = ik.p.clone().sub(shp).normalize(), h = ik.hint.clone().normalize(), k = sm(0.5, 0.95, Math.abs(h.dot(dir)));
        if (k > 0) { const ob = tnBodyPt(P, sg * 0.45, 0.35, -0.3).sub(shp); ob.addScaledVector(dir, -ob.dot(dir)).normalize(); ik.hint = h.lerp(ob, k); } }
      // free arms (before a hand finds the coil) flail up and out
      P.lSh = mixA(P.lSh, [-2.0 + 0.4 * N(2.2, 91), 0.6], armW * (1 - limp)); P.rSh = mixA(P.rSh, [-2.0 + 0.4 * N(2.4, 92), -0.6], armW * (1 - limp)); P.lEl = lerp(P.lEl, -0.9, armW); P.rEl = lerp(P.rEl, -0.9, armW);
    }
  }
  if (y1 > 0 && STO_PACE) {                                                // round 11: head thrown back and shaking on each heave (fear and effort only), jaw set under the acid
    const he = hv.e * (1 - under), ue = uh.e * under * (1 - limp), sk = Math.sin(tS(t) * 2 * Math.PI * 4.6) * (0.55 * he + 0.3 * ue) + 0.1 * wrig * afbm(tS(t) * 2.2, 623);
    P.headY += 0.42 * sk; P.headX -= 0.3 * HS + 0.18 * US - 0.12 * HG; P.headZ = (P.headZ || 0) + 0.12 * sk;
    P.squint = Math.max(P.squint, 0.95 * Math.max(he, ue), 0.8 * under * (1 - limp)); P.fear = Math.max(P.fear, he, under * (1 - limp));
    P.mouth = Math.max(lerp(P.mouth, 0.12, under * (1 - limp)), 0.95 * HS, 0.5 * US); P.flail = Math.max(P.flail, he, 0.7 * wrig);
    P.ear = lerp(P.ear, -1, Math.max(he, ue)); P.tailBase += 0.35 * HS; }
  if (y1 > 0) { const cw = stoCurlAt(t, under, limp);
    if (cw > 0) {                                                          // the curl: knees to her chest, arms pinned in over it; the coils go with her wrists and ankles
      const fwd = (x, y, z) => tnBodyPt(P, x, y, z), hk = fwd(0, 0.5, 0.6).sub(P.hip).normalize(), ha = fwd(0, -0.3, 0.5).sub(P.hip).normalize();
      const ik = (cur, p, hint, foot) => { const k = FIX18 && cur ? cw + (1 - cw) * (1 - Math.min(1, cur.w)) : cw, o = cur && cur.w > 0 ? { p: cur.p.clone().lerp(p, k), w: Math.max(cur.w, cw), hint: cur.hint.clone().lerp(hint, k) } : { p, w: cw, hint }; if (foot) o.flat = 0; return o; };   // (fix18: k eases from cw to 1 as the IK it takes over fades, so the target no longer jumps when that one ends: a 19 cm foot jump at 74.15)
      P.ikFootL = ik(P.ikFootL, fwd(-0.1, -0.12, 0.2), hk, true); P.ikFootR = ik(P.ikFootR, fwd(0.1, -0.1, 0.22), hk, true);
      P.ikL = ik(P.ikL, fwd(-0.07, 0.4, 0.2), ha); P.ikR = ik(P.ikR, fwd(0.08, 0.36, 0.21), ha);
      P.lHip = lerp(P.lHip, -2.1, cw); P.rHip = lerp(P.rHip, -2.0, cw); P.lKnee = lerp(P.lKnee, 2.4, cw); P.rKnee = lerp(P.rKnee, 2.35, cw);
      P.lSh = mixA(P.lSh, [-0.7, 0.05], cw); P.rSh = mixA(P.rSh, [-0.7, -0.05], cw); P.lEl = lerp(P.lEl, -2.1, cw); P.rEl = lerp(P.rEl, -2.1, cw);
      P.tailBase = lerp(P.tailBase, 0.6, cw); P.headX = lerp(P.headX, -0.12, 0.6 * cw); } }
  // effort against the walls: in each crushing hold her free limbs shove out at the flesh (elbows and knees out, spine curled over,
  // teeth set, eyes screwed shut), and as it lets go she drags a breath, chin up (fear and effort only)
  if (!STOWAVE) { const env = sm(tsto(T_CLENCH, 0.3), tsto(T_CLENCH, 0.9), t) * (1 - limp) * (1 - under), cr = stoPulse(t, 0.6) * env, rel = stoPulse(t - 0.35, 0.6) * (1 - stoPulse(t, 0.6)) * env;
    if (env > 0) { const tr = 0.04 * afbm(tS(t) * 19, 73) * cr;
      const cu = y1 > 0 ? stoCurlAt(t, under, limp) : 0, sh = cr * (1 - cu), out = STO_CURL_ON ? rel * sm(TNB.roll0, TNB.roll1 + 0.2, t) * (1 - sst((t - T_RISE) / 0.7)) : 0, kk = N(2.6, 74);   // (pinned in the curl: she strains against it; as it lets go she shoves out)
      P.lSh = [P.lSh[0] + tr, P.lSh[1] + 0.3 * sh + 0.35 * out]; P.rSh = [P.rSh[0] - tr, P.rSh[1] - 0.3 * sh - 0.35 * out]; P.lEl -= 0.3 * sh - 0.6 * out; P.rEl -= 0.3 * sh - 0.6 * out;
      P.lHip -= 0.12 * sh - 0.35 * out * (0.8 + 0.4 * kk); P.rHip -= 0.12 * sh - 0.35 * out * (0.8 - 0.4 * kk); P.lKnee += 0.2 * sh - 0.6 * out; P.rKnee += 0.2 * sh - 0.55 * out; P.spine += 0.08 * cr - 0.12 * out;
      P.squint = Math.max(P.squint, 0.85 * cr); P.mouth = lerp(P.mouth, 0.2, 0.6 * cr); P.mouth = Math.max(P.mouth, 0.85 * rel); P.headX -= 0.25 * rel; } }
  if (LAB19 && STOWAVE) stoClenchPress(P, t, limp, under);
  // the muscle rings (12a3): where a ring crosses her it presses her flat onto the floor of the chamber: her back straightened and laid
  // down, arms pressed in to her sides, knees straightened, the breath forced out of her (mouth open, eyes screwed shut). Each part reads
  // the ring at its own place along the chamber's axis, so the press runs down her from her shoulders to her shins (pure in t)
  if (y1 > 0 && !STOWAVE) { const at = (x, y, z) => { const p = tnBodyPt(P, x, y, z); return (p.x - STO.x) * away.x + (p.z - STO.z) * away.z; }, k = (1 - limp * 0.5) * (1 - under) * y1;
    const pS = stoRingOn(t, at(0, 0.42, 0)) * k, pC = stoRingOn(t, at(0, 0.25, 0)) * k, pH = stoRingOn(t, at(0, 0, 0)) * k, pK = stoRingOn(t, at(0, -0.42, 0.1)) * k, pr = Math.max(pC, pH);
    if (pS + pr + pK > 0) {
      P.spine = lerp(P.spine, -0.04, 0.6 * pC); P.pitch = lerp(P.pitch, Math.max(P.pitch, 1.0), 0.45 * pr); P.hip.y -= 0.035 * pr; P.roll *= 1 - 0.4 * pr;   // laid flat, pressed down
      P.lSh = [lerp(P.lSh[0], -0.25, 0.45 * pS), lerp(P.lSh[1], 0.1, 0.65 * pS)]; P.rSh = [lerp(P.rSh[0], -0.25, 0.45 * pS), lerp(P.rSh[1], -0.1, 0.65 * pS)]; P.lEl = lerp(P.lEl, -0.35, 0.5 * pS); P.rEl = lerp(P.rEl, -0.35, 0.5 * pS);
      if (P.ikL) P.ikL = Object.assign({}, P.ikL, { w: P.ikL.w * (1 - 0.45 * pS) }); if (P.ikR) P.ikR = Object.assign({}, P.ikR, { w: P.ikR.w * (1 - 0.45 * pS) });   // (the tentacles keep her wrists: the arm gives in toward her side)
      P.lKnee = lerp(P.lKnee, 0.15, 0.5 * pK); P.rKnee = lerp(P.rKnee, 0.15, 0.5 * pK); P.lHip = lerp(P.lHip, -0.1, 0.35 * pK); P.rHip = lerp(P.rHip, -0.1, 0.35 * pK);
      P.mouth = Math.max(P.mouth, 0.7 * pC); P.squint = Math.max(P.squint, 0.9 * Math.max(pS, pC)); P.headX = lerp(P.headX, P.headX - 0.18, pS); P.fear = Math.max(P.fear, pr); } }
  // round 10: at the peak she strains against it with everything: set jaw, eyes screwed shut, arms and shoulders locked, a fine shudder through her
  // at the wall's tremor rate (fear and effort only); she still turns her face up to the window the wall leaves
  if (y1 > 0 && STO_PACE) { const [ph, , k] = stoTremorAt(t), pk = stoPeakAt(t) * (1 - limp), sh = k * (1 - 0.6 * limp);
    if (pk > 0) { P.squint = Math.max(P.squint, 0.85 * pk); P.mouth = Math.max(P.mouth, 0.45 * pk); P.fear = Math.max(P.fear, pk); P.spine += 0.06 * pk; P.headX -= 0.1 * pk * (1 - under);
      const q = Math.sin(ph), q2 = Math.sin(1.37 * ph + 1.1);
      P.spine += 0.014 * sh * q; P.roll += 0.01 * sh * q2; P.headX += 0.02 * sh * q2; P.headZ = (P.headZ || 0) + 0.015 * sh * q;
      P.lSh = [P.lSh[0] + 0.03 * sh * q, P.lSh[1] - 0.02 * sh * q2]; P.rSh = [P.rSh[0] - 0.03 * sh * q2, P.rSh[1] + 0.02 * sh * q]; P.lEl -= 0.03 * sh * q2; P.rEl -= 0.03 * sh * q; } }
  // round 9: a hard clench shoves her across the chamber into the far wall: rolled onto that side, bent away from the side that clamped,
  // head knocked over, winded (mouth forced open, eyes screwed shut); she drifts back as it lets go. Not once she is going under
  if (PULSE_HIT && y1 > 0 && !STOWAVE) { const sv = stoShove(t) * (1 - under), hd = stoShoveHard(t) * (1 - under);
    if (sv !== 0) { const sg = Math.sign(sv), w = Math.min(1, Math.abs(sv) / STO_SHOVE);
      P.hip.addScaledVector(side, sv); P.roll += 0.22 * sg * w; P.spineZ = (P.spineZ || 0) - 0.18 * sg * w; P.headZ = (P.headZ || 0) + 0.15 * sg * w;
      P.mouth = Math.max(P.mouth, 0.6 * hd); P.squint = Math.max(P.squint, 0.9 * hd); P.spine += 0.08 * hd; } }
  if (STOWAVE) stoWaveLimbs(P, t);                                         // round 13: last, so the rings' press wins over the keyed limbs
  if (TN_STAGE) stoFaceTent(P, t, 1);
  if (END20 && STO_PACE) { const c = T_SUB + 1.08, e = 0.16 * sm(c - 0.6, c - 0.05, t) * (1 - sm(c + 0.4, c + 1.5, t)); P.hip.y -= e; for (const k of ["ikL", "ikR"]) if (e > 0 && P[k] && P[k].p) P[k] = Object.assign({}, P[k], { p: P[k].p.clone().setY(P[k].p.y - 0.6 * e) }); }   // (end20, cam19: "Under" opened with her head still in the surface (its centre 10 cm down, level with the lens), her face up in the amber ceiling for 0.6 s. She is drawn down a beat earlier: 26 cm under at the cut; the extra eases out as her own sinking catches up)
  if (END20 && limp > 0) stoDrift(P, t, limp);
  return P;
}
/* ---- round 13 ("sto13h"): her body under the rolling stomach (12a4: stoWave, stoSqueezeAt, stoAxisS). Pure in t, waves mode only.
   stoWaveTrunk (before stoHeavy's filter, so it is carried like a body): each ring that reaches her carries her on toward the far end
   (along the axis's gradient at her hips), the crush drives her into it and folds her, the spit-back throws her back past where she lay,
   the churn rolls her. stoWaveLimbs (last): she braces as a ring comes at her, each part of her is pinned as the ring passes over it
   (legs pressed together and straight, arms pinned to her sides, head forced down), balled up in the crush, flung open in the spit-back,
   dragging a breath in each gap, held in the finale. The whole body reads the squeeze, never one part of her (content limits). P.stoW
   carries the state to her face (11c). ---- */
const SW_FWD = 0.22, SW_CRUSH = 0.16, SW_RETRO = 0.42, _swv = new V(), _swg = new V();
function swGrad(p, out) {                                                   // the axis's horizontal direction of increasing s at p (unit, or 0)
  const e = 0.12, f = (dx, dz) => stoAxisS(_swv.set(p.x + dx, p.y, p.z + dz));
  out.set(f(e, 0) - f(-e, 0), 0, f(0, e) - f(0, -e)); const L = out.length(); return L > 1e-6 ? out.multiplyScalar(1 / L) : out.set(0, 0, 0);
}
const swPre = (t) => lerp(0.4, 1, sm(T_CLENCH - 0.25, T_CLENCH + 0.25, t));   // (before the clench she is on her knees at the wall: a lighter hand)
function stoWaveTrunk(P, t) {
  if (escapeAt !== null || t < T_SPLASH) return;
  const sH = stoAxisS(P.hip), W = stoWave(t); let carry = 0;
  for (const r of W.rings) carry += r.depth * sst((r.s - sH + r.width) / (2 * r.width)) * (1 - sm(0.9, 1.12, r.s));
  const crush = W.crush, retro = W.retro, churn = W.churn, ca = W.churnAngle, cl = W.clamp, k = swPre(t);
  const shift = SW_FWD * Math.min(1, carry) * k + SW_CRUSH * crush - SW_RETRO * retro;
  if (shift !== 0) P.hip.addScaledVector(swGrad(P.hip, _swg), shift);
  P.twist = (P.twist || 0) + 0.55 * churn * Math.sin(ca) * k; P.roll += 0.22 * churn * Math.sin(0.5 * ca + 1.2);
  P.spine += 0.5 * crush - 0.32 * retro;   // (the finale clamp holds her as she is: v34.4's wrap and its shots are already tight round her there)
}
/* the crush and the spit-back as her limbs take them: a causal triangular average over SW_EASE s (pure in t), so she is balled up and
   flung open over a few frames, not snapped between them in one (the wave's own pulses can be ~0.05 s) */
const SW_EASE = 0.22, SW_EN = 8;
function swEased(t) { let c = 0, r = 0, ws = 0; for (let i = 0; i < SW_EN; i++) { const w = SW_EN - i, W = stoWave(t - i * SW_EASE / (SW_EN - 1)); c += w * W.crush; r += w * W.retro; ws += w; } return [c / ws, r / ws]; }
function stoWaveLimbs(P, t) {
  if (escapeAt !== null || t < T_SPLASH) return;
  const B = TNB, under = sm(B.under0, B.under1, t), limp = STO_PACE ? sm(T_STILL - 0.2, T_STILL + 0.9, t) : sm(tsto(T_STILL, -0.1), tsto(T_STILL, 0.6), t);
  const k = swPre(t), post = sm(T_CLENCH - 0.25, T_CLENCH + 0.25, t), live = (1 - limp) * (1 - 0.6 * under);
  const pF = tnBodyPt(P, 0, -0.78, 0.08), pK = tnBodyPt(P, 0, -0.42, 0.1), pH = tnBodyPt(P, 0, 0, 0), pC = tnBodyPt(P, 0, 0.3, 0.02), pD = tnBodyPt(P, 0, 0.62, 0.04);
  const qF = stoSqueezeAt(t, pF), qK = stoSqueezeAt(t, pK), qH = stoSqueezeAt(t, pH), qC = stoSqueezeAt(t, pC), qD = stoSqueezeAt(t, pD);
  const [crush, retro] = swEased(t), cl = stoWave(t).clamp, W = stoWave(t);
  // the ring coming at her: from the end of her nearest the cardia (its centre still short of her)
  const sNear = Math.min(stoAxisS(pF), stoAxisS(pD)); let brace = 0;
  for (const r of W.rings) brace = Math.max(brace, Math.min(1, r.depth * 1.4) * sm(-0.32, -0.06, r.s - r.width - sNear) * (1 - sm(-0.06, 0.02, r.s - r.width - sNear)));
  brace *= live;
  // the gap after a ring has passed: she drags a breath (chin up, mouth open)
  let qPast = 0; for (const dt of [0.25, 0.5, 0.8]) qPast = Math.max(qPast, stoSqueezeAt(t - dt, tnBodyPt(P, 0, 0.3, 0.02)) * (1 - dt * 0.6));
  const qNow = Math.max(qC, qH, qD), gasp = clamp(qPast - 1.6 * qNow, 0, 1) * (1 - crush) * live;
  // (the finale clamp does not re-pose her limbs: her bound fight under the acid (the heaves, the hand at the surface) is v34.4's, inside a
  // wrap already tight over her; pinning on top of it took her ear and fingers through the wall, 64.7-65.1. It holds her through the wall,
  // her face and the coils)
  const xc = 1 - cl, qL = Math.max(qF, qK) * k * (1 - crush) * xc, qA = Math.max(qC, qH) * k * (1 - crush) * xc, qHd = qD * k * (1 - crush) * xc;
  // brace: arms out to the walls, knees bent under her, head down into it
  if (brace > 0) { P.lSh = [P.lSh[0] - 0.25 * brace, P.lSh[1] + 0.45 * brace]; P.rSh = [P.rSh[0] - 0.25 * brace, P.rSh[1] - 0.45 * brace]; P.lEl -= 0.35 * brace; P.rEl -= 0.35 * brace;
    P.lKnee += 0.35 * brace * post; P.rKnee += 0.35 * brace * post; P.spine += 0.1 * brace; P.headX -= 0.12 * brace; P.fear = Math.max(P.fear, brace); }
  // pinned as it passes: legs pressed together and straight, arms in to her sides, head forced down
  if (qL > 0) { const st = qL * post;
    P.lHip = lerp(P.lHip, -0.1, 0.5 * st); P.rHip = lerp(P.rHip, -0.1, 0.5 * st); P.lKnee = lerp(P.lKnee, 0.18, 0.55 * st); P.rKnee = lerp(P.rKnee, 0.18, 0.55 * st);
    for (const [key, sg] of [["ikFootL", -1], ["ikFootR", 1]]) { const ik = P[key]; if (ik && ik.w > 0) P[key] = Object.assign({}, ik, { p: ik.p.clone().lerp(tnBodyPt(P, sg * 0.05, -0.82, 0.08), 0.4 * qL) }); } }
  if (qA > 0) { P.lSh = [lerp(P.lSh[0], -0.25, 0.5 * qA), lerp(P.lSh[1], 0.1, 0.7 * qA)]; P.rSh = [lerp(P.rSh[0], -0.25, 0.5 * qA), lerp(P.rSh[1], -0.1, 0.7 * qA)];
    P.lEl = lerp(P.lEl, -0.35, 0.5 * qA); P.rEl = lerp(P.rEl, -0.35, 0.5 * qA);
    if (P.ikL) P.ikL = Object.assign({}, P.ikL, { w: P.ikL.w * (1 - 0.55 * qA) }); if (P.ikR) P.ikR = Object.assign({}, P.ikR, { w: P.ikR.w * (1 - 0.55 * qA) });   // (the coils keep her wrists: the arm gives in toward her side)
    P.spine += 0.1 * qA; P.roll *= 1 - 0.3 * qA; }
  if (qHd > 0) { P.headX -= 0.2 * qHd; P.headY *= 1 - 0.4 * qHd; }
  // the crush: balled up against the shut end, knees to her chest, arms pinned in over them
  if (crush > 0) { const cw = crush, fwd = (x, y, z) => tnBodyPt(P, x, y, z), hk = fwd(0, 0.5, 0.6).sub(P.hip).normalize(), ha = fwd(0, -0.3, 0.5).sub(P.hip).normalize();
    const ik = (cur, p, hint, foot) => { const k = FIX18 && cur ? cw + (1 - cw) * (1 - Math.min(1, cur.w)) : cw, o = cur && cur.w > 0 ? { p: cur.p.clone().lerp(p, k), w: Math.max(cur.w, cw), hint: cur.hint.clone().lerp(hint, k) } : { p, w: cw, hint }; if (foot) o.flat = 0; return o; };   // (fix18: k eases from cw to 1 as the IK it takes over fades, so the target no longer jumps when that one ends: a 19 cm foot jump at 74.15)
    P.ikFootL = ik(P.ikFootL, fwd(-0.1, -0.12, 0.2), hk, true); P.ikFootR = ik(P.ikFootR, fwd(0.1, -0.1, 0.22), hk, true);
    P.ikL = ik(P.ikL, fwd(-0.07, 0.4, 0.2), ha); P.ikR = ik(P.ikR, fwd(0.08, 0.36, 0.21), ha);
    P.lHip = lerp(P.lHip, -2.0, cw); P.rHip = lerp(P.rHip, -1.95, cw); P.lKnee = lerp(P.lKnee, 2.35, cw); P.rKnee = lerp(P.rKnee, 2.3, cw);
    P.lSh = [lerp(P.lSh[0], -0.7, cw), lerp(P.lSh[1], 0.05, cw)]; P.rSh = [lerp(P.rSh[0], -0.7, cw), lerp(P.rSh[1], -0.05, cw)]; P.lEl = lerp(P.lEl, -2.1, cw); P.rEl = lerp(P.rEl, -2.1, cw);
    P.headX = lerp(P.headX, -0.3, 0.7 * cw); P.tailBase = lerp(P.tailBase, 0.6, cw); }
  // the spit-back: flung open, thrown back, head snapped back
  if (retro > 0) { const r = retro;
    P.lSh = [lerp(P.lSh[0], -2.3, 0.7 * r), lerp(P.lSh[1], 0.85, 0.7 * r)]; P.rSh = [lerp(P.rSh[0], -2.3, 0.7 * r), lerp(P.rSh[1], -0.85, 0.7 * r)]; P.lEl = lerp(P.lEl, -0.3, 0.6 * r); P.rEl = lerp(P.rEl, -0.3, 0.6 * r);
    if (P.ikL) P.ikL = Object.assign({}, P.ikL, { w: P.ikL.w * (1 - 0.6 * r) }); if (P.ikR) P.ikR = Object.assign({}, P.ikR, { w: P.ikR.w * (1 - 0.6 * r) });
    P.lKnee = lerp(P.lKnee, 0.4, 0.5 * r); P.rKnee = lerp(P.rKnee, 0.55, 0.5 * r); P.headX += 0.35 * r; P.fear = Math.max(P.fear, r); P.flail = Math.max(P.flail, r); }
  if (gasp > 0) { P.headX -= 0.22 * gasp; P.spine -= 0.07 * gasp; P.mouth = Math.max(P.mouth, 0.8 * gasp); }
  P.squint = Math.max(P.squint, 0.9 * qNow * live); P.fear = Math.max(P.fear, qNow * live);   // (the face still reads the clamp: P.stoW.clamp)
  P.stoW = { brace, press: qNow * (1 - crush) * live, crush: crush * live, retro: retro * live, gasp, clamp: cl * live };
}
/* hook: pose(t) is the keyed performance and its layers (10a); the fight goes on top (13_vines.js hooks applyPose the same way) */
/* ---- round 19 (lab18): her body against the wall, for ev19's everter beat (12dx). Pure in t: call it from a pose post-pass,
   herPinned(P, t, pin). At pin.w = 0 P is untouched. pin (all 0..1 but the points; ease each in and out over 0.3-0.7 s):
     w       how far this drives her at all
     wall    V: the point of the stomach wall her back comes to
     face    V: what she reacts to (an everter's mouth): she faces it, backs from it, turns from it
     back    how far she has backed away from where she stood to the wall (1 = her back against it; default 1). She shuffles
             back in small steps, leaning away, her hands up between her and it
     slump   her legs give: she slides down the wall into a crouch, then a sit, her hands braced down beside her
     disgust her face turned hard away from `face`, eyes squeezed, mouth in a grimace, ears flat, shoulders hunched up
     hit     the spray on her: arms up shielding her face, head ducked into them, curled forward
     flinch  a recoil now (a feint, a near miss, each gout)
     wr      her wrists forced back to the wall (a pin, if ever needed; default 0)
     seed    her struggle's noise
   Her strain comes in slow surges (never a tremble). The wall bulges round her by itself (12a's clamp). Fear, disgust and effort only */
let herPinAt = null;   // (ev19 sets this to its pin's pure drive, t -> pin (or null): herContain (11b) lets her trunk lie back into the wall's give while it pins her)
const PIN_GIVE = 0.12, PIN_LEAN = 0.18, PIN_IN = 0.13, PIN_SIT = 0.5, PIN_DRY = 0.3, _pnW = new V(), _pnN = new V(), _pnF = new V(), _pnU = new V(), _pnR = new V(), _pnA = new V(), _pnQ = new THREE.Quaternion();
const stepEarly = (pin) => Math.sin(Math.PI * clamp(pin.back === undefined ? 1 : pin.back, 0, 1));
function herPinned(P, t, pin) {
  const w = clamp(pin.w || 0, 0, 1); if (!(w > 0)) return P;
  const c01 = (v, d) => clamp(v === undefined ? d : v, 0, 1), sd = pin.seed || 0, N = (f, k) => afbm(t * f, sd + k);
  const back = c01(pin.back, 1), slump = c01(pin.slump, 0), dis = c01(pin.disgust, 0), hit = c01(pin.hit, 0), fl = c01(pin.flinch, 0), wr = c01(pin.wr, 0);
  const sl = sst(slump), str = Math.pow(clamp(0.5 + 0.9 * N(0.9, 1), 0, 1), 1.3) * (1 - 0.6 * sl) * (1 - 0.5 * hit);   // (her strain: less once she has slumped, or under the spray)
  const n = _pnN.copy(STO).sub(pin.wall); if (n.lengthSq() < 1e-8) return P; n.normalize();          // into the chamber, from the wall
  const fh = _pnF.set(n.x, 0, n.z); if (fh.lengthSq() < 1e-6) fh.set(away.x, 0, away.z); fh.normalize();
  // ---- where she is: from where she stood, backed to the wall (in steps), and down it as her legs go
  // (qa19: her back ON the wall, and sliding down it, not sinking into the pool: the wall is resampled at the height she has slid to
  //  (it curves in toward its floor), and she never sits lower than PIN_DRY over the fluid)
  const cor = LAB19 ? c01(pin.cor, 1) : 0;   // (lab19, qa19 #29: cornered, not on a bench: pressed back and low, knees drawn up and scrabbling, hands flat on the wall or warding, face turned from its mouth)
  const py = poolYAt(t), drop = Math.max(0, Math.min(0.12 + 0.2 * cor * (1 - stepEarly(pin)) + PIN_SIT * sl, pin.wall.y - py - PIN_DRY));
  const wl = _pnA.copy(pin.wall); wl.y -= drop; const wd = wl.sub(STO); stoWallAt(wd, t, _pnW); n.copy(STO).sub(_pnW).normalize();
  const hipW = _pnA.copy(_pnW).addScaledVector(n, PIN_IN + (END20 && LOOK.ps1 && t > T_EVS0 ? 0.1 - 0.1 * sm(T_EVS0 + EVS.slump - 0.4, T_EVS0 + EVS.slump + 0.8, t) : 0) + 0.03 * str - 0.02 * fl);   /* (end20, qa19 #39: the ps1 model's shoulders are wider and went up to 44 mm through the wall she is pinned to, 99.55 .. 100.3: in the everter sequence she stands 10 cm further off it) */ hipW.y = Math.max(hipW.y, py + PIN_DRY);
  const stepU = back * 5, stepE = Math.sin(Math.PI * back), bob = stepE * 0.025 * Math.abs(Math.sin(Math.PI * stepU));        // (five shuffling steps; she dips on each)
  const bk = back + stepE * 0.03 * Math.sin(2 * Math.PI * stepU);                                    // (each step a hitch, not a glide)
  P.hip.lerp(hipW.clone().lerp(P.hip, 1 - clamp(bk, 0, 1)), w); P.hip.y -= w * bob;
  /* end20: in the everter sequence she turns right round (her back to the wall: the turn is about -pi). wrapA picks the short way, which flips
     sides as the difference crosses pi: as the pin eased out her whole body jumped 30 degrees in a frame (116.09, w 0.09 x 2 pi). There the turn is
     always taken the same way round (the wrap's seam moved to +0.6) */
  const yawD = Math.atan2(fh.x, fh.z) - P.yaw, yawW = END20 && t > T_EVS0 ? wrapA(yawD - Math.PI + 0.6) + (Math.PI - 0.6) : wrapA(yawD);   /* (end20, face20 / the parent: the seam the other side, at -0.6: the half turn is taken the way her head has already gone to look (headY +1.1 by EVS.face + 0.4). Taken the other way her head went 70 degrees one way, then 250 the long way round through her back with her body, 4.45 .. 5.15) */
  const wyE = LAB19 && EVS_ON && pin === _evsP ? (END20 ? sm(EVS.face + 0.22, EVS.face + 0.8, evsU(t)) : sm(EVS.face + 0.45, EVS.face + 1.15, evsU(t))) : 1;   /* (end20, the parent: one turn, done by EVS.face + 0.8) */   // (lab19, r20 face20 / parent: she turns from the wall to it from EVS.face + 0.45, over 0.7 s on one ease, so the lens can hold her face (it whipped round 2.4 rad in 0.3 s))
  const wyT = LAB19 && EVS_ON && pin === _evsP && evsU(t) < EVS.face + 2 ? wyE : w * wyE;   // (lab19: through the turn her yaw follows its own ease alone: times the pin's still-rising w it ran 1.75 rad in 0.2 s; by EVS.face + 2 w is 1)
  P.yaw = P.yaw + wyT * (pin.turn === undefined ? 1 : pin.turn) * yawW;   // (pin.turn: how far round she comes, 12dx; default all the way)
  const lean = 0.2 * stepE * (1 - sl);                                                               // (backing off it: her shoulders lead away from it, leaning back)
  P.pitch = lerp(P.pitch, clamp(-0.6 * n.y, -0.5, 0.5) - PIN_LEAN * (1 - hit) + 0.06 * str - 0.08 * fl - lean - 0.1 * sl + 0.22 * hit, w);   // (pitch > 0 leans her forward (her fall goes to 1.42): back into the wall; she strains forward off it in surges; curls forward under the spray)
  P.roll = lerp(P.roll, 0.1 * N(0.6, 2) + 0.08 * sl * N(0.4, 12), w); P.twist = lerp(P.twist || 0, 0.18 * N(0.7, 3) * (1 - hit), w);
  P.spine = lerp(P.spine, -0.12 + 0.18 * str + 0.12 * fl + 0.15 * dis + 0.45 * hit + 0.2 * sl, w);
  P.spineY = lerp(P.spineY || 0, 0.25 * N(0.8, 4) * (1 - hit), w); P.spineZ = lerp(P.spineZ || 0, 0.12 * N(0.75, 5), w);
  // ---- her face: to it; turned hard away in disgust; ducked under the spray; drawn back on a flinch
  const head = tnBodyPt(P, 0, 0.7, 0, _pnU), q = bodyQ(P, _pnQ).multiply(_tnq2.setFromAxisAngle(_Y, P.twist || 0)).invert(), l = _pnR.copy(pin.face).sub(head).applyQuaternion(q);
  const hy = Math.atan2(l.x, l.z), hp = -Math.atan2(l.y, Math.hypot(l.x, l.z)), sY = P.spineY || 0, frontK = END20 ? 1 - sst((Math.abs(hy) - 2.0) / 0.9) : 1, sideS = END20 ? Math.tanh(hy / 0.3) * frontK : Math.sign(hy || 1),   /* (frontK, end20: as she turns round its mouth passes behind her, where the angle to it wraps: her head flipped 45 degrees at 101.04. Behind her she does not turn her head to it) */ away1 = pin.aside || (END20 ? -sideS : -Math.sign(hy || 1));   /* (end20, qa20 #31: the side she turns away to and the hand that wards were picked by the sign of the angle to its mouth: as the mouth crossed in front of her, her head flipped up to 120 degrees and her arms swapped in one frame (104.0, 107.4, 110.8). The side is now eased through the crossing) */   // (pin.aside: the side she flinches to, held: 12dx)
  const yawTo = wrapA(hy - sY) * frontK + away1 * (0.45 * fl + 1.05 * dis + 0.55 * cor * (1 - dis)), pitchTo = 0.7 * hp - 0.25 * fl + 0.25 * dis + 0.15 * cor;
  P.headY = lerp(P.headY, clamp(lerp(yawTo, 0.15 * away1, hit), -1.4, 1.4) * (LAB19 && wyE < 1 ? 1 - 0.85 * Math.sin(Math.PI * wyE) : 1), w); P.headX = lerp(P.headX, clamp(lerp(pitchTo, 0.6, hit), -0.6, 0.7), w);
  P.headZ = lerp(P.headZ || 0, 0.25 * dis * away1, w);
  P.fear = Math.max(P.fear || 0, w); P.ear = lerp(P.ear, -1, w);
  P.squint = Math.max(P.squint || 0, w * clamp(0.35 * str + 0.6 * fl + dis + hit, 0, 1));
  P.mouth = lerp(P.mouth || 0, clamp((0.45 + 0.35 * str + 0.3 * fl) * (1 - dis) * (1 - 0.7 * hit) + 0.3 * dis, 0, 1), w);   // (disgust: a grimace, lips drawn, not agape; under the spray her mouth shut)
  // ---- her arms: pushing at it / up between her and it while she backs off / forced back (wr) / braced down beside her (slump) / shielding her face (hit)
  const up = _pnU.set(0, 1, 0), ch = tnBodyPt(P, 0, 0.5, 0), hdD = tnBodyPt(P, 0, 0.56, 0.36);
  for (const s of [-1, 1]) { const key = s > 0 ? "ikR" : "ikL", sh = tnShoulder(P, s), tug = 0.06 * N(1.1, 6 + s);
    const out = _pnR.copy(sh).sub(ch).setY(0); out.addScaledVector(n, -out.dot(n)); if (out.lengthSq() < 1e-8) out.crossVectors(up, n).multiplyScalar(s); out.normalize();   // (out from her chest, along the wall)
    const pinT = sh.clone().addScaledVector(up, 0.3).addScaledVector(out, 0.32).addScaledVector(n, -0.12 + tug * 0.5);
    const push = sh.clone().lerp(pin.face, 0.55).addScaledVector(n, 0.04 * str + tug);
    const ward = sh.clone().addScaledVector(n, 0.3).addScaledVector(up, 0.12).addScaledVector(out, -0.08);                      // (hands up, palms out, between her and it)
    const brace = P.hip.clone().addScaledVector(out, 0.36).addScaledVector(n, -0.02).add(_pnA.set(0, -0.22, 0));                // (her hands down on the wall's floor beside her)
    const shield = hdD.clone().addScaledVector(out, 0.06);                                                                     // (forearms up in front of her face, where it is once she has ducked and curled)
    const near = END20 ? 0.5 - 0.5 * s * sideS : s * (l.x || 1) < 0 ? 1 : 0;   // (her hand on the side its mouth is: warding it off; the other flat on the wall behind her)
    const flat = sh.clone().addScaledVector(out, 0.34).addScaledVector(n, -0.2 + 0.03 * N(0.9, 14 + s)).add(_pnA.set(0, -0.12 + 0.05 * N(0.7, 16 + s), 0));
    const lowH = cor * (1 - sm(0, 0.03, back));   // (face20/qa19 #38: until it comes at her (back starts at the cut, EVS.come + 0.2) her hands stay below her chin, at her collarbone, elbows in: raised at its mouth they crossed her face and her sleeve's open end faced the lens)
    const collar = tnBodyPt(P, 0.11 * s, 0.5 + 0.03 * N(0.8, 20 + s), 0.24 + 0.04 * str);
    let tg = push.lerp(ward, stepE * (1 - wr)).lerp(pinT, wr); tg.lerp(collar, lowH); tg.lerp(END20 ? flat.lerp(ward, near) : near ? ward : flat, cor * (1 - stepE) * (1 - wr) * (0.55 + 0.45 * near * (0.5 + 0.5 * str))); tg.lerp(brace, sl * (1 - wr) * (1 - 0.5 * cor)); tg.lerp(shield, hit);
    const old = P[key], ow = old ? old.w : 0, op = old ? old.p : tg;
    const hn = new V(0, -0.9, 0).addScaledVector(n, -0.4);
    if (lowH > 0) { const d = tg.clone().sub(sh).normalize(), hh = d.cross(_pnA.set(0, -1, 0).addScaledVector(out, 0.35)); if (hh.lengthSq() > 1e-6) hn.normalize().lerp(hh.normalize(), lowH); }   // (elbows down and in at her sides)
    if (hit > 0) { const d = tg.clone().sub(sh).normalize(), el = n.clone().multiplyScalar(0.75).add(_pnA.set(0, -0.6, 0)).addScaledVector(out, 0.25), hh = d.cross(el);   // (armIK's hint is the elbow's hinge: elbow along hint x reach. Under the spray: elbows forward and down, in front of her)
      if (hh.lengthSq() > 1e-6) hn.normalize().lerp(hh.normalize(), hit); }
    const wa = lerp(w, Math.min(1, 8 * sst(Math.min(1, 1.5 * w))), lowH);   // (hands down before the pin is fully in: the pose's raised arm was what read as severed)
    if (END20 && old && old.hint && ow > 0 && w < 1) { const h0 = _pnA.copy(old.hint).normalize(), h1 = hn.clone().normalize(), ang = h0.angleTo(h1), ax = new V().crossVectors(h0, h1); if (ax.lengthSq() < 1e-6) ax.copy(n).addScaledVector(h0, -n.dot(h0)); if (ax.lengthSq() > 1e-8) hn.copy(h0.applyAxisAngle(ax.normalize(), ang * lerp(sst(w / 0.35), 1, 1 - ow))); }   // (turned from one to the other, not mixed: two opposed hinges mixed pass through nothing and flip)   // (end20: the elbow's hinge switched to the pin's at once as the pin came in or went out (w just over 0): her arms flipped 100 degrees in a frame at 100.79, and at both ends of each beat. It blends as the hand's target does)
    P[key] = { p: op.clone().lerp(tg, wa), w: lerp(ow, 1, wa), hint: hn }; }
  // ---- her legs: shuffling back; braced and kicking at the wall; folding as she slides down it
  for (const f of ["ikFootL", "ikFootR"]) if (P[f]) P[f] = Object.assign({}, P[f], { w: P[f].w * (1 - w) });   // (her feet her own: no foot IK under her)
  const kL = (0.5 + 0.5 * N(1.3, 8)) * (1 - 0.7 * sl), kR = (0.5 + 0.5 * N(1.3, 9)) * (1 - 0.7 * sl), stL = stepE * Math.max(0, Math.sin(Math.PI * stepU)), stR = stepE * Math.max(0, -Math.sin(Math.PI * stepU));
  const hipL = -0.55 - 0.5 * kL - 0.9 * sl - 0.35 * stL, hipR = -0.55 - 0.5 * kR - 0.9 * sl - 0.35 * stR, knL = 0.6 + 0.9 * kL + 1.0 * sl + 0.5 * stL, knR = 0.6 + 0.9 * kR + 1.0 * sl + 0.5 * stR;
  const st = stepE * (1 - sl);                                                                       // (backing: nearly standing, a step at a time)
  const sc = cor * (1 - st), scL = Math.max(0, N(1.6, 18)), scR = Math.max(0, N(1.6, 19));               // (cornered: knees drawn up to her, her heels scrabbling at the floor in surges)
  const cHipL = -1.25 + 0.45 * scL, cHipR = -1.2 + 0.45 * scR, cKnL = 1.85 - 0.7 * scL, cKnR = 1.8 - 0.7 * scR;
  P.lHip = lerp(P.lHip, lerp(lerp(hipL, cHipL, sc), -0.2 - 0.5 * stL, st), w); P.rHip = lerp(P.rHip, lerp(lerp(hipR, cHipR, sc), -0.2 - 0.5 * stR, st), w);
  P.lKnee = lerp(P.lKnee, lerp(lerp(knL, cKnL, sc), 0.25 + 0.7 * stL, st), w); P.rKnee = lerp(P.rKnee, lerp(lerp(knR, cKnR, sc), 0.25 + 0.7 * stR, st), w);
  return P;
}
try { const _pose0 = pose; pose = function (t) { return stomachFight(_pose0(t), t); }; }
catch (e) { console.warn("stomachFight not hooked", e); }
