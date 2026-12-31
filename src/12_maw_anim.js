/* ---------- pit maw animation: petals, lip, the throat's soft walls, heartbeat glow, heaving earth ----------
   The story here is goals and pressures; the motion is the soft body's (07b_softbody.js): the petals are sprung chains servoed to
   mawAngle, the lip a sprung ring, the funnel a mass-spring cage that her body pushes out and that squeezes back. */
// the crown's hinge angle the story asks for while it hunts: ~1.8 reared up at the roar (2.9 lies open on the ground, ~0 is folded shut over
// the hole), leaning in over her, slammed shut. Before the roar and once it has eaten, each flap lies at its own rest instead (flapAngle).
function mawAngle(t) {
  let a = 1.78;                                                            // reared up, hide out, the tips hooding in
  a = lerp(a, 1.62, sm(T_PRONE, T_EDGE, t));
  a = lerp(a, 1.22, sm(T_HANG - 0.8, T_HANG, t));
  if (escapeAt === null) { a = lerp(a, 0.98, sm(T_POP, T_DEEP, t)); a = lerp(a, 0.72, sm(T_TOOTH, T_SNAP - 0.1, t)); a = lerp(a, 0.55, sm(T_POV, T_SNAP - 0.05, t)); }
  const SN = snapT(), aPre = a;
  if (t >= SN) { const d = t - SN; a = d < 0.09 ? lerp(aPre, -0.07, easeIn(d / 0.09)) : -0.07; }   // the slam: the bounce and the ring-out are the springs' own
  return a;
}
/* how far the crown is up (0 at rest, 1 hunting): each flap peels off the earth in its own turn at the roar and lies back down after it has eaten */
const FLAP_ORDER = [0.06, 0.0, 0.2, 0.1, 0.14, 0.16, 0.26, 0.04, 0.22];
const mawOpenW = (i, t) => sm(T_BURST - 0.1 + FLAP_ORDER[i], T_BURST + 0.2 + FLAP_ORDER[i], t) * (escapeAt === null ? 1 - sm(T_AFTER + 0.6 + 0.3 * FLAP_ORDER[i] * 5, T_AFTER + 2.6 + 0.3 * FLAP_ORDER[i] * 5, t) : 1);
/* her weight on the two flaps either side of her (she is dragged over between them, then hangs on the lip at their roots): a pure function of
   t on her own beats (10_pose.js), so the flaps flex with every pull and kick she makes. press: her body shoving them apart; load: her hands */
function herOnFlaps(t, o) {
  const esc = escapeAt !== null, end = esc ? 1 - sm(escapeAt, escapeAt + 0.3, t) : 1 - sm(T_SNAP - 0.15, T_SNAP, t);
  o.press = sm(T_EDGE - 0.25, T_EDGE + 0.25, t) * (1 - sm(T_HANG - 0.1, T_HANG + 0.4, t)) * end;
  const hang = sm(T_HANG - 0.2, T_HANG, t) * end, pulls = spr(T_ANCHOR + 0.02, 0.15, t, 0.5) * (1 - sm(T_POP - 0.05, T_POP, t)) + 0.8 * spr(T_POP, 0.17, t, 0.42) * (1 - sm(T_DEEP, T_DEEP + 0.2, t))
    + 0.6 * (spr(T_DEEP + 0.08, 0.1, t, 0.48) + spr(T_DEEP + 0.22, 0.1, t, 0.48)) * (1 - sm(T_YANK - 0.1, T_YANK + 0.1, t)) + spr(T_YANK - 0.12, 0.12, t, 0.4) * (1 - sm(T_TOOTH, T_TOOTH + 0.2, t)) + spr(T_LUNGE, 0.25, t, 0.55);
  o.load = hang * (0.35 + 0.65 * clamp(Math.abs(pulls), 0, 1.3) + 0.12 * afbm(t * 7, 81));
  o.slipR = HER_SLIPS.reduce((m, s) => Math.max(m, s[1] === 1 ? slipAt(s, t) : 0), 0); o.slipL = HER_SLIPS.reduce((m, s) => Math.max(m, s[1] === -1 ? slipAt(s, t) : 0), 0);
  return o;
}
const _hof = { press: 0, load: 0, slipR: 0, slipL: 0 };
// lub-dub: the heart of the thing, faster as it gets hungry
function mawBeat(t, rate) { const ph = t * rate; return Math.pow(Math.max(0, Math.sin(ph * 2 * Math.PI)), 12) + 0.55 * Math.pow(Math.max(0, Math.sin(ph * 2 * Math.PI - 0.9)), 14); }
const FUN_MG = MAW_LO ? 0.05 : 0.03;
/* (r18 clamp, peri batch 2) under peri (with the gullet clamp set) the funnel stands 15 mm further off her: peri's smoothed throat beats
   carry her raised upper arm, whose skin stands 44 mm past its capsule, 4-9.5 mm through the funnel at 21.85-21.95 */
const FUN_MGE = FUN_MG + (PERI_ON && (() => { try { return localStorage.getItem("snaptrap-gulclamp") !== "off"; } catch (e) { return true; } })() ? 0.015 : 0);            // how far the funnel wall stands off her proxy (more where the mesh is coarse: chords sag in)
/* its mood at a time: quiver (shudders), hunger, fed (1 until it has eaten), beat */
const mawM = { quiver: 0, hunger: 0, fed: 1, beat: 0 }, _fm = { quiver: 0, hunger: 0, fed: 1, beat: 0 };
function mawMood(t, o) {
  const SN = snapT(), tw = pulse(T_TWITCH, 0.6, t), esc = escapeAt !== null;
  let quiver = sm(T_BURST - 0.1, T_BURST + 0.2, t) * (t < SN ? 1 : 0) + tw * 2;
  if (!esc && t > T_POP && t < T_POP + 0.6) quiver += 3.5 * Math.exp(-(t - T_POP) * 7);
  if (!esc && t > T_BITEHIT && t < T_BITEHIT + 0.6) quiver += 3 * Math.exp(-(t - T_BITEHIT) * 6);   // it feels the bite
  if (t > T_SLASH && t < T_SLASH + 0.6 && (!esc || escapeAt > T_SLASH)) quiver += 2.5 * Math.exp(-(t - T_SLASH) * 7);   // a feeler cut: the whole thing flinches
  if (t > T_ANCHOR - 0.2 && t < T_ANCHOR + 0.4 && (!esc || escapeAt > T_ANCHOR - 0.2)) quiver += 1.5 * Math.exp(-(t - T_ANCHOR + 0.2) * 7);   // and one torn
  o.quiver = quiver;
  o.hunger = 0.35 * sm(T_TWITCH, T_BURST, t) + 0.65 * sm(T_PRONE, T_HANG, t) + 0.5 * (esc ? 0 : sm(T_POP, T_DEEP, t));
  o.fed = esc ? 1 : 1 - sm(T_AFTER, T_AFTER + 1.5, t);
  o.beat = mawBeat(t, 0.55 + 0.5 * o.hunger * o.fed + (esc ? 0 : 0.3 * sm(T_POP, T_DEEP, t) * o.fed));
  return o;
}
/* -- the unnerving idle (pure functions of t, seek-safe) --
   mawBreath: breathing on a warped clock that slows to a stall, catches and runs on, with a hitch now and then (-1..1, ~)
   mawIdle:   1 while it lies waiting (before the poke; after it has eaten or she got away), 0 while it hunts
   mawRipple: a swallow reflex that runs down the throat every 6-11 s while it waits: its phase 0..1, or -1 between them
   The sag side lags every motion (LAG_SAG s at full sagW): its lip, its petals, its throat's columns, its feelers. */
function mawBreath(t) {
  const ph = 2.1 * t + 1.7 * Math.sin(0.53 * t + 0.4) + 0.9 * Math.sin(1.31 * t + 2.0) + 0.6 * Math.sin(0.19 * t + 1.0);
  return Math.sin(ph) + 0.4 * Math.pow(Math.max(0, Math.sin(0.71 * t + 1.1)), 30) * Math.sin(t * 26);
}
function mawIdle(t) { const esc = escapeAt !== null; return clamp(1 - sm(T_TWITCH - 0.6, T_TWITCH, t) + (esc ? sm(escapeAt + 4, escapeAt + 6, t) : sm(T_AFTER + 2.6, T_AFTER + 4.5, t)), 0, 1); }
const RIP_T = (() => { const a = []; let t = 2.4; while (t < 80) { a.push(t); t += 6 + 5 * hash(a.length, 77); } return a; })(), RIP_DUR = 1.9, LAG_SAG = 0.45;
function mawRipple(t) { for (let i = RIP_T.length - 1; i >= 0; i--) if (RIP_T[i] <= t) return t - RIP_T[i] < RIP_DUR ? (t - RIP_T[i]) / RIP_DUR : -1; return -1; }
const PET_LAG = FLAPS.map((f) => 0.16 * sagW(f.az));
/* each flap's hinge angle at time t: at rest (folded shut over the hole and breathing with it, or lying open on the earth for the two lure
   flaps); the poke makes the mound lift and shiver; then the crown's story angle (its own offset) while it hunts */
function flapAngle(f, t) {
  const sh = pulse(T_TWITCH, 0.6, t) * Math.abs(Math.sin((t - T_TWITCH) * 28)) + 0.4 * pulse(T_TWITCH + 0.35, 0.4, t) * Math.abs(Math.sin((t - T_TWITCH) * 19));
  let rest = f.rest + (f.lure ? -0.03 : 0.025) * (0.5 + 0.5 * mawBreath(t - 0.13 * f.i)) + (f.lure ? -0.3 : 0.2 + 0.1 * f.hood) * sh;
  if (f.i === 0) rest += 0.05 * pulse(T_POKE, 0.3, t);                     // pressed down where she prods it
  const a = mawAngle(t), w = mawOpenW(f.i, t);
  const o = f.lure ? lerp(-0.12, f.open, sm(T_EDGE - 0.3, T_HANG, t)) : f.open;   // the two by her side stand up straight until she is hauled in between them, then lean back off her
  return lerp(rest, a + o * clamp(a / 1.2, 0, 1), w);
}
/* what the story asks of flap i at time tt: its hinge angle and the rest curl of its three bones: breathing, a shudder when it is hurt,
   curled down over the hole when shut, the hooded ones curling in over the mouth as they rear and others flaring back like peeled lips, the limp ones hanging under their own
   weight (the torn one most), and the two by her side flexing under her. The lag, the whip and the ring-out come from sbPetals. */
function petalTargets(i, tt, out) {
  const f = FLAPS[i], a = flapAngle(f, tt - 0.03 * hash(i, 7) - PET_LAG[i]), shut = clamp((0.9 - a) / 0.96, 0, 1), hg = mawM.hunger, qv = mawM.quiver;
  const spasm = mawIdle(tt) * Math.pow(Math.max(0, Math.sin(tt * (0.37 + 0.31 * hash(i, 3)) + 6.3 * hash(i, 4))), 40);   // now and then one flap curls, alone
  const hood = f.curl * sm(0.5, 1.5, a) * (1 - sm(2.2, 2.7, a)) * (1 + 0.3 * hg), droop = f.droop * 0.75 * Math.cos(a) * (1 + 0.25 * Math.sin(tt * 2.3 + i)) * (f.torn ? 1 : lerp(0.35, 1, sm(0.2, 0.9, a)));   // (shut, they lie on each other)
  herOnFlaps(tt, _hof); const near = f.lure ? 1 : 0, ld = near * _hof.load * (1 + 0.6 * (i === 0 ? _hof.slipR : _hof.slipL));
  out[0] = a - 0.16 * ld + 0.22 * near * _hof.press;                       // her weight drags the root in; her body shoves them back
  for (let k = 1; k < 4; k++) out[k] = (0.03 + 0.03 * hg) * Math.sin(tt * 1.4 + i * 0.9 - k * 0.8) + qv * 0.014 * Math.sin(tt * 23 + i * 2.1 - k * 1.3) + 0.06 * shut * mawOpenW(i, tt) + 0.09 * spasm * (0.6 + 0.4 * Math.sin(tt * 17 + k))
    + 0.3 * hood + droop + (k === 1 ? 0.3 * ld - 0.15 * near * _hof.press : 0);
}
/* (round 20, clamp18 batch 9, for open20: localStorage snaptrap-fun-gulp "heavy" (default) | "classic") the gulp heavier and wetter: the ring that
   runs down the funnel behind her is thicker and deeper with a second close behind it, the throat's mouth at the funnel's bottom cinches shut
   behind her hands as the ring reaches it (T_GULP + 0.25..0.55, let go slowly by T_GULP + 2.3), then the funnel goes slack: a slow sag out
   and settle over about a second. Her body still holds the wall off her (funPass) */
const FUN_GULP = (() => { try { return localStorage.getItem("snaptrap-fun-gulp") !== "classic"; } catch (e) { return true; } })();
/* (round 20, clamp18 batch 10, for open20: localStorage snaptrap-fun-arms "on" (default) | "off") before the swallow the funnel's hug holds off her
   body's spheres (07 HER_BODY), which give each arm only an elbow and a hand: hanging from the lip (T_HANG..T_ANCHOR) her forearms and upper
   arms sank up to 46 mm into the rim (detailed model). Not for want of spheres alone: at the rim the funnel's vertices stand ~14 cm apart, so
   the triangle between two of them cut through her forearm however the vertices clung. The funnel's copy adds two spheres on each upper arm
   and three on each forearm, and while she hangs from it (T_HANG - 0.3..T_ANCHOR + 0.5) the rim's top 0.4 m sags out and down under her arms,
   up to FUN_ARM_DENT, smoothly (a Gaussian FUN_ARM_W wide, wider than its vertex spacing: a bigger sphere tented the lit rim into a spike) */
const FUN_GIVEPAD = 0.03, FUN_DIL = new Float32Array(256), FUN_DILDROP = 0.03, FUN_ARM_DENT = 0.06, FUN_ARM_W = 0.22, FUN_ARMS = (() => { try { return localStorage.getItem("snaptrap-fun-arms") !== "off"; } catch (e) { return true; } })(), _fa0 = new V(), _fa1 = new V(), _fa2 = new V();
/* -- the funnel's cage: goals -- */
const FUN_CR = funWall.cage.CR, FUN_CC = funWall.cage.CC;
const funS = { swallow: false, pre: null, preBuf: null, box: null, hugS: 0, y0: 0, y1: 0, cling: new Float32Array(funWall.cage.n), lipF: new Float32Array(funWall.rowsF), rho0: new Float32Array(funWall.nF),
  lipSpr: sbSpring(22, 0.25), phi0: pitGroup.userData.funnel.userData.phi0, lagC: new Float32Array(FUN_CC), colB: new Float32Array(FUN_CC), colQ: new Float32Array(FUN_CC), idleK: new Float32Array(funWall.cage.n) };
for (let c = 0; c < FUN_CC; c++) { const az = funS.phi0 + (c / FUN_CC) * 2 * Math.PI; funS.lagC[c] = LAG_SAG * sagW(Math.atan2(Math.cos(az), Math.sin(az))); }
{ const W = funWall, b = W.base; for (let j = 0; j < W.rowsF; j++) funS.lipF[j] = 1 - sm(0.9, 0.985, j / (W.rowsF - 1));
  for (let i = 0; i < W.nF; i++) funS.rho0[i] = Math.hypot(b[i * 3], b[i * 3 + 2]);
  W.WS.set(b); funWall.cage.pin.fill(1, (FUN_CR - 1) * FUN_CC); }
const funRowY = (r) => lerp(-3.62, 0.05, r / (FUN_CR - 1));
function funGoals(tt, g) {
  const m = mawMood(tt, _fm), esc = escapeAt !== null, SN = snapT(), amp = 0.11 * m.hunger * m.fed, deepNow = !esc && tt >= T_POP;
  const tw = pulse(T_TWITCH, 0.35, tt), hurt = esc ? 0 : pulse(T_POP, 0.4, tt) + pulse(T_BITEHIT, 0.4, tt), slam = pulse(SN, 0.45, tt);
  const gulpA = esc ? 0 : sm(T_GULP - 0.3, T_GULP - 0.1, tt) * (1 - sm(T_GULP + 0.5, T_GULP + 0.9, tt)), gulpY = lerp(-0.4, -4.0, sm(T_GULP - 0.25, T_GULP + 0.5, tt));
  const cl = funS.cling, hugS = funS.swallow ? funS.hugS : 0, idle = mawIdle(tt), FL = funS.lagC;
  if (idle > 0) for (let c = 0; c < FUN_CC; c++) { const tc = tt - FL[c]; funS.colB[c] = mawBreath(tc); funS.colQ[c] = mawRipple(tc); }
  for (let r = 0, i = 0; r < FUN_CR; r++) {
    const y = funRowY(r), deep = sm(-0.2, -1.5, y), rings = 0.045 * sm(-1.6, -2.6, y);
    let k = 1 - amp * Math.pow(Math.max(0, Math.sin(y * 3.2 - tt * 6.5)), 3) * (deepNow ? 1 - sm(-1.5, -1.2, y) : 1 - sm(-0.55, -0.05, y)) - 0.014 * m.beat * m.hunger * deep;
    if (idle > 0) for (let c = 0; c < FUN_CC; c++) {                          // waiting: it breathes (hitching), the deep muscle rings flex, a swallow runs down now and then
      const tc = tt - FL[c], q = funS.colQ[c], yr = q < 0 ? 9 : lerp(-0.3, -3.5, q * q * (3 - 2 * q));
      funS.idleK[r * FUN_CC + c] = idle * (0.022 * funS.colB[c] * deep - rings * Math.pow(0.5 + 0.5 * Math.sin(y * 8.5 - tc * 1.25 + 0.8 * Math.sin(tc * 0.41)), 4)
        - (q < 0 ? 0 : 0.2 * Math.sin(Math.PI * q) * Math.exp(-Math.pow((y - yr) / 0.38, 2))));
    }
    k -= 0.07 * tw * deep + 0.08 * hurt * sm(-0.1, -0.9, y) + 0.1 * slam * sm(0, -0.8, y);                // the poke, the wounds, the slam: it clenches
    k -= 0.24 * gulpA * Math.exp(-Math.pow((y - gulpY) / 0.5, 2));                                         // the gulp: a ring of contraction runs down the throat behind her
    if (FUN_GULP) { const g2 = sm(T_GULP - 0.07, T_GULP + 0.68, tt), y2 = lerp(-0.4, -4.0, g2), cin = sm(T_GULP + 0.25, T_GULP + 0.55, tt) * (1 - sm(T_GULP + 1.0, T_GULP + 2.3, tt)), rt = tt - (T_GULP + 0.75);
      k -= 0.16 * gulpA * Math.exp(-Math.pow((y - gulpY) / 0.75, 2)) + 0.12 * gulpA * (g2 < 1 ? 1 : 0) * Math.exp(-Math.pow((y - y2) / 0.4, 2))   // (the heavy gulp: a thick ring, a second behind it)
        + 0.34 * cin * sm(-2.7, -3.4, y)                                                                                                   // (the throat's mouth cinches shut behind her hands)
        - (rt > 0 ? 0.07 * Math.exp(-rt / 0.45) * Math.sin(rt * 5.2) * sm(-0.3, -1.2, y) : 0); }                                         // (then slack: it sags out and settles)
    if (hugS > 0) k -= 0.24 * hugS * sm(funS.y0 - 0.5, funS.y0, y) * (1 - sm(funS.y1, funS.y1 + 0.5, y)); // and where she is, it closes on her
    for (let c = 0; c < FUN_CC; c++, i++) g[i] = r === FUN_CR - 1 ? 1 : Math.max(0.35, k - cl[i] + 0.01 * m.quiver * Math.sin(tt * 31 + c * 1.7 + r * 0.9) + (idle > 0 ? funS.idleK[i] : 0));
  }
}
/* -- the funnel's fine grid: skinned from the cage, then clamped out past her (pitGroup space) -- */
/* sph18 batch 3 (slam): the throat's clamp reaches up the funnel's bottom round her head and shoulders: each row her body spans is laid on
   where its spokes leave her (dilated FUN_THN columns, falling away FUN_THDROP a column, two [1 2 1] passes; never in past her) */
const FUN_THE = new Float32Array(funWall.colsF + 1), FUN_THD = new Float32Array(funWall.colsF + 1), FUN_THN = 4, FUN_THDROP = 0.02;
/* (parent, the user's notes 1-3, 27-29.5 s: "it 'form fits' her body but not where it is meant to and it 'hovers' around her. the only constriction we
   are meant to see here is the sphincter, and this blocks a clear view of that ... eliminate it outright"; localStorage snaptrap-fun-round = on (default) | off)
   the funnel over the first ring was laid round her outline, arms and all, a hand's breadth off her: a pocket in her shape. It no longer follows
   her outline: each row she spans stands open as a round ring, as wide as her widest reach on that row (eased from row to row), and the throat's
   clamp is not carried up it: the ring below is the one place the throat closes on her */
const FUN_ROUND = (() => { try { return localStorage.getItem("snaptrap-fun-round") !== "off"; } catch (e) { return true; } })();
const FUN_RM = new Float32Array(funWall.rowsF), FUN_RM2 = new Float32Array(funWall.rowsF), FUN_RE = FUN_ROUND ? new Float32Array(funWall.rowsF * (funWall.colsF + 1)) : null, FUN_RSL = 0.7, FUN_RCAP = 0.4, FUN_RB0 = -3.62;   // (FUN_RCAP: no wider than this: past it a far hand has its own give, and the face shot's lens stands just outside the wall. The bottom rows stay laid on her: no shelf over the ring)
function funRound(by0, by1) { const W = funWall, base = W.base, np = W.rowsF, cols = W.colsF, R0 = funS.rho0, RM = FUN_RM, R2 = FUN_RM2, RE = FUN_RE; let any = false;
  for (let j = 0; j < np; j++) { const y = base[j * 3 + 1]; RM[j] = 0; if (!(y > by0 && y < by1)) continue; let m = 0;
    for (let i = 0; i < cols; i++) { const vi = i * np + j, o = vi * 3, q0 = R0[vi], e = bodyRayExit(PIT.x, y, PIT.z, base[o] / q0, 0, base[o + 2] / q0, FUN_MGE, q0 + WALL_SLACK, 0); RE[j * (cols + 1) + i] = e; if (e > m) m = e; }
    RM[j] = Math.min(m, FUN_RCAP); if (m > 0) any = true; }
  if (!any) { R2.fill(0); return; }
  for (let j = 0; j < np; j++) { const y = base[j * 3 + 1]; let m = 0; for (let k = 0; k < np; k++) if (RM[k] > 0) { const q = RM[k] - FUN_RSL * Math.abs(base[k * 3 + 1] - y); if (q > m) m = q; } R2[j] = m; }
  for (let it = 0; it < 2; it++) { let prev = R2[0]; for (let j = 0; j < np; j++) { const c = R2[j], nx = j + 1 < np ? R2[j + 1] : c; R2[j] = Math.max(RM[j], 0.25 * prev + 0.5 * c + 0.25 * nx); prev = c; } } }
function funPass(t, write) {
  const W = funWall, KF = W.KF, WS = W.WS, PM = W.PM, base = W.base, np = W.rowsF, cols = W.colsF, CC = FUN_CC, lipF = funS.lipF, R0 = funS.rho0, sw = funS.swallow, pre = funS.pre, box = funS.box;
  const mx = W.nMax, sx = W.nSum, ct = W.nCnt, by0 = sw ? BP.box[1] - FUN_MGE : 0, by1 = sw ? BP.box[4] + FUN_MGE : 0;
  let r0 = 1e9, r1 = -1;
  if (FUN_ROUND && sw) funRound(by0, by1);
  const thC = SPH_SLAM && sw ? gulThrClamp(t) : 0, FE = FUN_THE, FD = FUN_THD, per = cols - 1;   // (sph18 batch 3, slam: the throat's clamp, 12a)
  for (let j = 0; j < np; j++) {
    const lf = lipF[j], y = base[j * 3 + 1], rays = sw && y > by0 && y < by1, nr = W.nodeRow[j] * CC, thW = rays ? thC * sm(by0, by0 + 0.12, y) * (1 - sm(by1 - 0.12, by1, y)) * (FUN_ROUND ? 1 - sm(FUN_RB0 + 0.12, FUN_RB0 + 0.5, y) : 1) : 0;
    if (rays) { for (let i = 0; i < cols; i++) { const vi = i * np + j, o = vi * 3, q0 = R0[vi]; FE[i] = FUN_ROUND ? FUN_RE[j * (cols + 1) + i] : bodyRayExit(PIT.x, y, PIT.z, base[o] / q0, 0, base[o + 2] / q0, FUN_MGE, q0 + WALL_SLACK, 0); }
      if (FUN_ARMS) { const G = FUN_DIL; for (let i = 0; i < per; i++) { let m = FE[i]; for (let d = 1; d <= 2; d++) for (const q of [FE[(i + d) % per], FE[(i - d + per) % per]]) if (q > 0 && q - FUN_DILDROP * d > m) m = q - FUN_DILDROP * d; G[i] = m; }
        for (let i = 0; i < per; i++) FE[i] = G[i]; FE[per] = FE[0]; }
      if (FUN_ROUND) { const m = FUN_RM2[j] * sm(FUN_RB0 + 0.12, FUN_RB0 + 0.6, y); if (m > 0) for (let i = 0; i < cols; i++) if (FE[i] < m) FE[i] = m; }   // (r20 clamp18: a spoke that missed her hand between two that hit it left the triangle through her glove, 44 mm at T_POV - 0.6: each exit spread to its neighbours)
      if (thW > 0) { for (let i = 0; i < per; i++) { let m = FE[i]; for (let d = 1; d <= FUN_THN; d++) { const q = Math.max(FE[(i + d) % per], FE[(i - d + per) % per]) - FUN_THDROP * d; if (q > m) m = q; } FD[i] = m; }
        for (let it = 0; it < 2; it++) { let prev = FD[per - 1]; const first = FD[0]; for (let i = 0; i < per; i++) { const c = FD[i], nx = i + 1 < per ? FD[i + 1] : first; if (c > 0) FD[i] = Math.max(0.25 * (prev > 0 ? prev : c) + 0.5 * c + 0.25 * (nx > 0 ? nx : c), FE[i]); prev = c; } }
        FD[per] = FD[0]; } }
    for (let i = 0; i < cols; i++) {
      const vi = i * np + j, o = vi * 3, k = 1 + (KF[vi] - 1) * lf; let x = base[o] * k, z = base[o + 2] * k, push = 0;
      if (thW > 0 && FD[i] > 0) { const q0 = R0[vi], rr = q0 * k; if (FD[i] < rr) { const f = lerp(rr, FD[i], thW) / rr; x *= f; z *= f; } }   // (onto her: her exit on this spoke, dilated round the row)
      if (rays) {
        const q0 = R0[vi], e = FE[i];
        if (e > 0) { const kq = e / q0, nd = nr + W.nodeCol[i]; if (kq > mx[nd]) mx[nd] = kq; sx[nd] += kq; ct[nd]++; if (e > q0 * k) { push = e - q0 * k; if (j < r0) r0 = j; if (j > r1) r1 = j; } }
      } else if (pre && inBox(box, x, y, z)) { cling(x, y, z, pre, 0, 0.45, _cl);
        if (FUN_ARMS && funS.dent > 0 && y > -0.4) { const A = funS.armBuf; let m = 0;   // (batch 10: a smooth sag of the rim under her arms, wider than its vertex spacing)
          for (let q = 0; q < A.length; q++) { const d2 = (A[q].p.x - x) ** 2 + (A[q].p.y - y) ** 2 + (A[q].p.z - z) ** 2, w = Math.exp(-d2 / (FUN_ARM_W * FUN_ARM_W)); if (w > m) m = w; }
          for (let q = 4; q < 8; q++) { const d2 = (pre[q].p.x - x) ** 2 + (pre[q].p.y - y) ** 2 + (pre[q].p.z - z) ** 2, w = Math.exp(-d2 / (FUN_ARM_W * FUN_ARM_W)); if (w > m) m = w; }
          const dd = FUN_ARM_DENT * funS.dent * m * sm(-0.4, -0.05, y), rr = Math.hypot(_cl.x, _cl.z) || 1; _cl.x *= 1 + dd / rr; _cl.z *= 1 + dd / rr; _cl.y -= 0.5 * dd; }
        if (FUN_ARMS && y < -0.02) { const rp = Math.hypot(_cl.x, _cl.z) || 1; let dd = 0;   // (r20 clamp18: her hand through the wall, 44 mm at T_POV - 0.6: cling pushes a point out of a sphere the nearest way, under her
          for (let q = 0; q < pre.length; q++) { const S = pre[q], rc = Math.hypot(S.p.x, S.p.z), need = rc + S.r + FUN_GIVEPAD - rp; if (need <= 0) continue;   //  hand where it stands past the wall: the wall gives outward over it, smoothly, FUN_ARM_W wide)
            const d2 = (S.p.x - _cl.x) ** 2 + (S.p.y - _cl.y) ** 2 + (S.p.z - _cl.z) ** 2, v = need * Math.exp(-d2 / (FUN_ARM_W * FUN_ARM_W)); if (v > dd) dd = v; }
          if (dd > 0) { const f = 1 + dd / rp; _cl.x *= f; _cl.z *= f; } }
        PM[vi] = 0; WS[o] = _cl.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z; continue; }
      PM[vi] = push; WS[o] = x; WS[o + 1] = y; WS[o + 2] = z;
    }
  }
  sbNeedEnd(W, 0.6);
  if (r1 >= 0) {                                                             // the clamp spreads into a bulge round her, then anything still inside her leaves along her own normal
    sbSpread(W, r0, r1);
    for (let j = W.sr0; j <= W.sr1; j++) for (let i = 0; i < cols; i++) {
      const vi = i * np + j, m = PM[vi]; if (!(m > 0)) continue; const o = vi * 3, rr = Math.hypot(WS[o], WS[o + 2]) || 1, f = 1 + m / rr; WS[o] *= f; WS[o + 2] *= f;
      _cl.set(WS[o] + PIT.x, WS[o + 1], WS[o + 2] + PIT.z); if (bodyPushOut(_cl, FUN_MGE) > 0) { WS[o] = _cl.x - PIT.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z - PIT.z; }
    }
  }
  if (write) sbShow(W, 0, 0, 0, 1, 1, 1);
}
/* the mean stretch of the funnel's cage at height y (the teeth ride it) */
function funKAt(y) {
  const C = funWall.cage, x = clamp((y + 3.62) / 3.67, 0, 1) * (FUN_CR - 1), r = Math.min(FUN_CR - 2, Math.floor(x)), f = x - r; let a = 0, b = 0;
  for (let c = 0; c < FUN_CC; c++) { a += C.k[r * FUN_CC + c]; b += C.k[(r + 1) * FUN_CC + c]; }
  return (a + (b - a) * f) / FUN_CC;
}
function pitAnim(t) {
  herContain(t);                                                           // Act IV: nothing of her pokes out of the throat, gullet or stomach (11b)
  const SN = snapT(), esc = escapeAt !== null, m = mawMood(t, mawM), quiver = m.quiver, hunger = m.hunger, fed = m.fed, beat = m.beat;
  fleshU.uTime.value = t; fleshU.uBeat.value = beat; fleshU.uHunger.value = 0.15 + 0.85 * clamp(hunger, 0, 1) * (0.25 + 0.75 * fed);
  // petals: sprung chains. Each hinge is servoed to the story's angle (a beat later than the last petal) against the stop where the
  // jaws meet; the bones further out are thrown by it, so the tips trail when the petals move, whip past when they stop, and ring
  const A = sbPetals(t, petalTargets);
  herOnFlaps(t, _hof);
  petals.forEach((p, i) => {
    const f = p.userData.f, yaw = f.yaw * sm(2.3, 2.85, A[i * 4]) + (f.lure ? Math.sign(f.d) * 0.16 * _hof.press : 0);   // the lure flaps lie skewed toward her; her body shoves them apart
    p.userData.pivot.rotation.y = Math.atan2(-Math.cos(f.az + yaw), -Math.sin(f.az + yaw));
    p.rotation.x = -(A[i * 4] + quiver * 0.04 * Math.sin(t * 31 + i * 1.7));
    const bones = p.userData.bones; for (let k = 1; k < 4; k++) bones[k].rotation.x = A[i * 4 + k];
  });
  // the lip: a sprung ring; the slam drives it down and it wobbles back; the gums work against it
  const breathe = sbSpringTo(funS.lipSpr, t, lipTarget(t));
  pitGroup.userData.lip.scale.set(breathe, breathe, 1); const gs = 1 - 0.5 * (breathe - 1) + 0.01 * beat * hunger; pitGroup.userData.gum.scale.set(gs, gs, 1);
  const skipLip = !esc && t > T_THROAT + THROAT_X + 1.5 && t < T_AFTER;
  if (!skipLip) lipYield(t);
  // the funnel: hunger ripples run down the throat, it throbs with the beat, flinches when it is hurt, gulps; where she is it closes
  // on her and her body holds it off
  const inPit = !esc ? t >= T_EDGE && t < T_THROAT + 0.6 : t >= T_EDGE && t < escapeAt + 0.6;
  const hugW = inPit ? (0.3 + 0.35 * quiver * 0.2 + 0.4 * sm(T_POP, T_DEEP, t) + 0.3 * sm(T_IN - 0.3, T_IN + 0.6, t)) * (esc ? 1 - sm(escapeAt, escapeAt + 0.5, t) : 1) : 0;
  const swallow = !esc && t >= (BOLD_GULP ? T_POV + 0.1 : T_IN - 0.5);   // (round 16 bold gulp: from the start of her haul down the funnel, 10_pose: the hanging hug lagged her 1.4 m drop and closed on her boots, PS1 18.75)                                    // Act IV: the walls clamp to her proxy (11b) and bulge round her
  const skipFunnel = !esc && t > T_THROAT + THROAT_X + 1.5 && t < T_AFTER;               // the camera is down the gullet: nobody sees the funnel
  funS.swallow = swallow && t < T_THROAT + THROAT_X + 1.5; funS.pre = null; funS.hugS = hugW;
  if (funS.swallow) { const b = (BP.t === t ? BP : updateBodyProxy()).box; funS.y0 = b[1]; funS.y1 = b[4]; }
  const cl = funS.cling;
  if (hugW > 0 && !swallow) {                                                // before the swallow: the wall is drawn to her where she hangs in it
    const body = updateHerBody(), pre = funS.preBuf || (funS.preBuf = body.map(() => ({ p: new V(), r: 0 })));
    body.forEach((b, q) => { pre[q].p.copy(b.p).sub(PIT); pre[q].r = b.r + 0.02; }); funS.pre = pre;
    if (FUN_ARMS) { const A = funS.armBuf || (funS.armBuf = Array.from({ length: 40 }, () => ({ p: new V(), r: 0 }))), all = funS.preAll || (funS.preAll = pre.concat(A));   // (batch 10: her arms on the rim, see FUN_ARMS)
      const hg = sm(T_HANG - 0.3, T_HANG, t) * (1 - sm(T_ANCHOR + 0.1, T_ANCHOR + 0.5, t));
      let n = 0; for (const sd of ["L", "R"]) { const a = R["arm" + sd]; a.sh.getWorldPosition(_fa0).sub(PIT); a.el.getWorldPosition(_fa1).sub(PIT); a.hand.getWorldPosition(_fa2).sub(PIT);
        for (const f of [0.35, 0.7]) { A[n].p.lerpVectors(_fa0, _fa1, f); A[n++].r = 0.065 + 0.02; }
        for (const f of [0.25, 0.5, 0.75]) { A[n].p.lerpVectors(_fa1, _fa2, f); A[n++].r = lerp(0.06, 0.05, f) + 0.02; }
        for (const fg of a.fingers) { fg[1].getWorldPosition(A[n].p).sub(PIT); A[n++].r = 0.016 + 0.02; }   // (her fingers too: their claws reached 32-58 mm into the funnel at T_POV - 0.6, clip_check)
        for (const cl of a.claws) { cl.getWorldPosition(A[n].p).sub(PIT); A[n++].r = 0.012 + 0.02; }
        a.thumb[1].getWorldPosition(A[n].p).sub(PIT); A[n++].r = 0.014 + 0.02; }
      { const B = BP.t === t ? BP : updateBodyProxy(); for (let k = 0; k < B.n && n < A.length - 2; k++) { if (!/^foot/.test(B.part[k])) continue; const r = B.r[k] + B.wp[k] + 0.02;   // (her boots: the proxy's foot capsules, toe to heel: the boot's toe stood 7 mm into the funnel at 21.95)
        for (const f of [0, 0.5, 1]) { A[n].p.set(lerp(B.a[k * 3], B.b[k * 3], f) - PIT.x, lerp(B.a[k * 3 + 1], B.b[k * 3 + 1], f), lerp(B.a[k * 3 + 2], B.b[k * 3 + 2], f) - PIT.z); A[n++].r = r; } } }
      for (; n < A.length; n++) { A[n].p.set(0, 1e3, 0); A[n].r = 0; }
      funS.dent = hg;
      funS.pre = all; }
    funS.box = bodyBox(funS.pre, 0.45);
    for (let r = 0, i = 0; r < FUN_CR; r++) {
      const y = funRowY(r), rad = funnelR(clamp(y, -3.62, 0)), fade = 1 - sm(-0.5, -0.05, y);
      for (let c = 0; c < FUN_CC; c++, i++) {
        const az = funS.phi0 + (c / FUN_CC) * 2 * Math.PI, x = Math.sin(az) * rad, z = Math.cos(az) * rad; let d = 0.45;
        if (inBox(funS.box, x, y, z)) for (const b of pre) { const e = Math.hypot(b.p.x - x, b.p.y - y, b.p.z - z) - b.r; if (e < d) d = e; }
        cl[i] = d < 0.45 ? hugW * fade * Math.max(0, d) * (1 - d / 0.45) * (1 - d / 0.45) / rad : 0;
      }
    }
  } else cl.fill(0);
  if (!skipFunnel) sbAdvance(funWall, t, funGoals, funPass);
  teethRings.forEach((r, i) => { const k = skipFunnel ? 1 : funKAt(r.userData.y); r.scale.set(k, 1, k); r.rotation.y = 0.05 * Math.sin(t * 0.6 + i) * (i < 2 || i === 5 ? 0 : 1); });
  pitGlow.intensity = 0.6 + 0.6 * sm(T_TWITCH, T_BURST, t) + 0.12 * Math.sin(t * 3) + 0.85 * (escapeAt === null ? sm(T_POP, T_DEEP, t) * (1 - sm(T_AFTER, T_AFTER + 2, t)) : 0) + (0.25 + 0.6 * hunger) * beat;
  pitGroup.userData.funnel.material.userData.flesh.uGlowCol.value.copy(pitGroup.userData.funnel.userData.glow0).multiplyScalar(escapeAt === null ? 1 - 0.7 * sm(T_IN - 0.3, T_IN + 0.3, t) : 1);
  if (escapeAt === null) pitGlow.intensity *= 1 - 0.55 * sm(T_IN, T_GULP, t);   // in the throat with her it would flood the walls
  if (OPEN20 && escapeAt === null) pitGlow.intensity *= 1 - 0.62 * sm(T_POP - 0.3, T_DEEP + 0.3, t) * (1 - sm(T_IN, T_GULP, t));   // open20: on the plunge the lens is inside the funnel and the glow sits a metre off the wall: it burned white
  pitGlow.position.y = -1.8 + 0.7 * (escapeAt === null ? sm(T_POP, T_DEEP, t) : 0);
  throatGlow.material.opacity = (0.12 + 0.18 * hunger + 0.3 * beat * (0.3 + hunger)) * fed * sm(0.3, 0.9, cam.position.distanceTo(throatGlow.position)) * (1 - psVoid(t));   // (round 17b: out while the purse-string lets her go: over the opened ring this additive disc read as a flat orange blob, 24.93-25.20; the depths below are dark flesh then, 07d psClearTint)
  throatGlow.scale.setScalar(0.85 + 0.25 * beat);
  // the ground around the maw heaves up with the roar and shudders with every big pull
  if (!skipFunnel) { feelerAnim(t); rimFeelerAnim(t); jawAnim(t); }
  veilAnim(t);
  const hv = 0.012 * mawIdle(t) * (0.6 + 0.4 * mawBreath(t - 0.25)) + 0.14 * pulse(T_BURST - 0.05, 1.4, t) + 0.1 * pulse(T_POP, 0.8, t) + 0.1 * pulse(T_YANK, 0.6, t) + 0.3 * pulse(snapT(), 1.6, t) + 0.05 * hunger * Math.abs(Math.sin(t * 2.1));
  pitGroup.userData.heave = hv;
  const hp = heaveRing.geometry.attributes.position, hb = heaveRing.userData.base;
  for (let i = 0; i < hp.count; i++) { const x = hb[i * 3], y = hb[i * 3 + 1], r = Math.hypot(x, y), u = clamp((r - RIM) / 2.2, 0, 1); hp.array[i * 3 + 2] = hv * Math.pow(1 - u, 2) * (0.8 + 0.2 * Math.sin(Math.atan2(y, x) * 7 + t * 3)); }
  hp.needsUpdate = true;
  // tendrils rise from the dirt around the clearing and grope
  const up = new V(0, 1, 0); pitAnim.f = (pitAnim.f || 0) + 1;
  for (const td of tendrils) {
    if ((pitAnim.f + td.i) % 2) continue;
    const rise = escapeAt !== null && t > escapeAt ? 1 - sm(escapeAt + 0.2, escapeAt + 1.2, t) : sm(T_BURST + td.delay, T_BURST + td.delay + 0.5, t) * (escapeAt === null ? 1 - sm(T_SNAP + 0.2, T_SNAP + 1.0, t) : 1);
    td.mesh.visible = rise > 0.02 && S.clutter !== "lean"; if (!td.mesh.visible) continue;
    const L = td.len * rise, toward = char.position.clone().sub(td.base).setY(0).normalize(), pts = [td.base.clone().setY(-0.1)];
    for (let k = 1; k <= 5; k++) { const s = k / 5; pts.push(td.base.clone().addScaledVector(up, L * s).addScaledVector(toward, 0.5 * L * s * s * (0.7 + 0.3 * Math.sin(t * 3 + td.ph))).addScaledVector(side, 0.15 * L * Math.sin(t * 5 + td.ph + s * 4))); }
    td.mesh.geometry.dispose(); td.mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.035 * (0.6 + 0.4 * rise), 5, false);
  }
  // the bandana snagged on a petal, flapping in the aftermath
  bandanaFlag.visible = escapeAt === null && t > T_SNAP + 0.05;
  if (bandanaFlag.visible) { const bp = bandanaFlag.geometry.attributes.position, bb = bandanaFlag.userData.base; for (let i = 0; i < bp.count; i++) { const x = bb[i * 3]; bp.array[i * 3 + 2] = 0.03 * (x + 0.08) * Math.sin(t * 9 + x * 20); } bp.needsUpdate = true; }
}
// the tooth she breaks off is one of these teeth: same curve, same stained enamel
{ const g = toothGeo(0.44, 0.15, 0.7); g.translate(0, -0.22, -g.userData.tip.z / 2); grabTooth.geometry.dispose(); grabTooth.geometry = g; grabTooth.material = toothMat; }

/* the lip's breathing (its scale: the spring's target): hitching breath, the shudders, the hunger's beat, the slam. Pure function of t. */
function lipTarget(t) { const m = mawMood(t, _fm); return 1 + 0.024 * mawBreath(t) + 0.04 * m.quiver * Math.sin(t * 9) + 0.012 * m.beat * m.hunger - 0.07 * pulse(snapT(), 0.3, t); }
/* ---------- the lip and the gums move in sections, then give under her ----------
   Motion (pure function of t, written from the rest shape every frame): seven sections round the ring twitch on their own irregular
   clocks (a sharp clench in and up, a flutter), and the sag side lags the ring's breathing (it moves as lipTarget did LAG_SAG s ago).
   Then wherever her body (the proxy, at about her skin) lies on them, their vertices are pressed out of it (lipYield's dent, as before). */
const LIP_SEC = 7, LIP_SEC_AZ = Array.from({ length: LIP_SEC }, (_, k) => herAz + 0.9 + k * (2 * Math.PI - 1.8) / (LIP_SEC - 1)), _lipTw = new Float32Array(LIP_SEC);
function lipMoveInit(m) {
  const B = m.userData.base, n = B.length / 3, W = new Float32Array(n * LIP_SEC), RX = new Float32Array(n), RY = new Float32Array(n), SG = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = B[i * 3], y = B[i * 3 + 1], th = Math.atan2(y, x), l = Math.hypot(x, y) || 1; RX[i] = x / l; RY[i] = y / l; SG[i] = sagW(th) * l;
    for (let k = 0; k < LIP_SEC; k++) W[i * LIP_SEC + k] = Math.exp(-Math.pow(angD(th, LIP_SEC_AZ[k]) / 0.3, 2)) * herMask(th); }
  m.userData.mv = { W, RX, RY, SG };
}
const _lyW = new V(), _lyI = new THREE.Matrix4();
function lipYield(t) {
  if (char.visible) updateBodyProxy();
  const b = BP.box, ringR = RIM + 0.3, lag = lipTarget(t - LAG_SAG) - lipTarget(t), awake = 0.5 + 0.5 * mawIdle(t) + 0.6 * mawM.quiver;
  for (let k = 0; k < LIP_SEC; k++) { const ph = t * (0.45 + 0.09 * k) + 1.7 * k + 0.6 * Math.sin(t * 0.31 + k), s = Math.pow(Math.max(0, Math.sin(ph)), 26); _lipTw[k] = awake * s * (1 + 0.35 * Math.sin(t * 41 + k * 3)); }
  const near = char.visible && BP.t !== null && b[1] < 0.35 && b[4] > -0.35 && b[0] < PIT.x + ringR && b[3] > PIT.x - ringR && b[2] < PIT.z + ringR && b[5] > PIT.z - ringR;
  for (const [m, amp] of [[pitGroup.userData.lip, 0.03], [pitGroup.userData.gum, 0.02]]) {
    const P = m.geometry.attributes.position, A = P.array; if (!m.userData.base) m.userData.base = A.slice(); const B = m.userData.base;
    if (!m.userData.mv) lipMoveInit(m); const { W, RX, RY, SG } = m.userData.mv;
    for (let i = 0, n = B.length / 3; i < n; i++) {
      let tw = 0; for (let k = 0, o = i * LIP_SEC; k < LIP_SEC; k++) tw += W[o + k] * _lipTw[k];
      const dr = -amp * tw + SG[i] * lag, o = i * 3;
      A[o] = B[o] + RX[i] * dr; A[o + 1] = B[o + 1] + RY[i] * dr; A[o + 2] = B[o + 2] - 0.6 * amp * tw;
    }
    if (!near) { P.needsUpdate = true; m.userData.dented = false; continue; }
    m.updateMatrixWorld(true); const e = m.matrixWorld.elements; _lyI.copy(m.matrixWorld).invert(); let any = false;
    for (let i = 0; i < A.length; i += 3) {
      const x = A[i], y = A[i + 1], z = A[i + 2], wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (wx < b[0] - 0.02 || wx > b[3] + 0.02 || wy < b[1] - 0.02 || wy > b[4] + 0.02 || wz < b[2] - 0.02 || wz > b[5] + 0.02) continue;
      _lyW.set(wx, wy, wz); let hit = false;
      for (let k = 0; k < BP.nc; k++) { if (!clNear(k, _lyW.x, _lyW.y, _lyW.z, 0.01)) continue;
        for (let j = BP.ci0[k]; j < BP.ci1[k]; j++) { const R0 = BP.r[j] * 0.85 + 0.008, d = capAxisDist(j, _lyW.x, _lyW.y, _lyW.z); if (d < R0 && d > 1e-6) { _lyW.sub(_bpq).multiplyScalar(R0 / d).add(_bpq); hit = true; } } }
      if (hit) { _lyW.applyMatrix4(_lyI); A[i] = _lyW.x; A[i + 1] = _lyW.y; A[i + 2] = _lyW.z; any = true; }
    }
    P.needsUpdate = true; m.userData.dented = any; if (any) m.geometry.computeBoundingSphere();
  }
}
/* ---------- the feelers (07c_maw_gross.js): small tentacles low in the throat, flexing and groping in its dark while it waits, quicker while it
   hunts; drawn back flat into the wall (length 0) as she is hauled in over them (T_POV .. T_SNAP, ahead of her, on camera: they used to go between
   T_PRONE and T_EDGE, off screen, so they were there in one shot into the maw and gone in the next) until it has eaten or she got away.
   Pure function of t. */
const _fd = new V(), _fs = new V(), _fb = new V(), _fp = new V(), _fUp = new V(0, 1, 0);
function feelerAnim(t) {
  const F = GROSS.feelers, mesh = F.mesh, P = mesh.geometry.attributes.position.array, N = mesh.geometry.attributes.normal.array, esc = escapeAt !== null;
  const ext = clamp(1 - sm(T_POV - 0.1, T_SNAP - 0.12, t) + (esc ? sm(escapeAt + 2, escapeAt + 4, t) : sm(T_AFTER + 2.6, T_AFTER + 4.5, t)), 0, 1), hunt = 1 + 1.2 * mawM.hunger;
  mesh.visible = ext > 0.01; if (!mesh.visible) return;
  const per = FEEL_S * FEEL_R + 1;
  F.list.forEach((f, fi) => {
    const tt = t - f.lag, ca = Math.cos(f.az), sa = Math.sin(f.az), rad = funnelR(f.y) * (1 + funIrr(f.az, f.y)) * funKAt(f.y) - 0.01, L = f.len * ext / (FEEL_S - 1), b = fi * per;
    _fp.set(ca * rad, f.y, sa * rad); let o = b * 3;
    for (let s = 0; s < FEEL_S; s++) {
      const u = s / (FEEL_S - 1), al = 0.35 + 0.9 * u * (0.5 + 0.5 * Math.sin(tt * f.w1 * hunt + f.ph - u * 2.4)), be = 1.1 * u * Math.sin(tt * f.w2 * 0.6 * hunt + f.ph * 1.7 - u * 1.8);
      _fd.set(-ca, 0, -sa).multiplyScalar(Math.cos(al) * Math.cos(be)).addScaledVector(_fUp, Math.sin(al)).addScaledVector(_fs.set(-sa, 0, ca), Math.cos(al) * Math.sin(be)).normalize();
      if (s > 0) _fp.addScaledVector(_fd, L);
      _fs.crossVectors(_fd, _fUp); if (_fs.lengthSq() < 1e-6) _fs.set(1, 0, 0); _fs.normalize(); _fb.crossVectors(_fs, _fd);
      const r = (f.rad * Math.pow(1 - 0.85 * u, 0.8) + 0.002) * Math.sqrt(ext);
      for (let k = 0; k < FEEL_R; k++, o += 3) { const a = (k / FEEL_R) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), nx = _fs.x * c + _fb.x * sn, ny = _fs.y * c + _fb.y * sn, nz = _fs.z * c + _fb.z * sn;
        P[o] = _fp.x + nx * r; P[o + 1] = _fp.y + ny * r; P[o + 2] = _fp.z + nz * r; N[o] = nx; N[o + 1] = ny; N[o + 2] = nz; }
    }
    _fp.addScaledVector(_fd, L * 0.5); P[o] = _fp.x; P[o + 1] = _fp.y; P[o + 2] = _fp.z; N[o] = _fd.x; N[o + 1] = _fd.y; N[o + 2] = _fd.z;
  });
  mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.attributes.normal.needsUpdate = true;
}
/* ---------- the veil of earth over the throat (07c): shut (a small puckered hole that breathes) while it waits; it tears back into the lip
   from the middle, ragged, at the roar, and grows shut again once it lies back down (or a while after she got away). Pure function of t. */
function veilAnim(t) {
  const VL = GROSS.veil, esc = escapeAt !== null, P = VL.mesh.geometry.attributes.position.array, NR = VL.NR;
  const open = sm(T_BURST - 0.12, T_BURST + 0.14, t) * (esc ? 1 - sm(escapeAt + 2.5, escapeAt + 4.5, t) : 1 - sm(T_AFTER + 1.6, T_AFTER + 3.4, t));
  const k = clamp(open + 0.05 * mawIdle(t) * (0.5 + 0.5 * mawBreath(t)) + 0.1 * pulse(T_TWITCH, 0.6, t) * Math.abs(Math.sin((t - T_TWITCH) * 28)), 0, 1);
  VL.mesh.visible = k < 0.985; if (!VL.mesh.visible) return;
  for (let i = 0, o = 0; i <= VL.NA; i++) {
    const az = VL.AZ[i], ro = VL.RO[i], rin = ro * clamp(0.03 + k + 1.4 * VL.JG[i] * k * (1 - k), 0, 1), c = Math.cos(az), s = Math.sin(az);
    for (let j = 0; j <= NR; j++, o += 3) { const u = j / NR, r = lerp(rin, ro, u), y = 0.01 - 0.07 * (1 - u) * (1 - k) + 0.012 * Math.sin(az * 14 + 3 * u) * (1 - u);
      P[o] = c * r; P[o + 1] = y; P[o + 2] = s * r; }
  }
  VL.mesh.geometry.attributes.position.needsUpdate = true;
}
/* ---------- the jaws (07c): folded down the wall while it waits; at the roar they snap in, then clack while it hunts, each on its own beat;
   as she is hauled in over the lip they open wide to take her (folded back), snap at the slash, the pop and the bite, and clamp at the slam.
   Pure function of t (the sag side lags). */
const jawBefore = (x) => escapeAt === null || x < escapeAt;
function jawFlex(J, i, t) {
  const esc = escapeAt !== null, SN = snapT(), tt = t - J.lag;
  const hunt = sm(T_BURST - 0.05, T_BURST + 0.1, tt) * (esc ? 1 - sm(escapeAt + 2.5, escapeAt + 4.5, tt) : 1);
  const clack = Math.pow(Math.max(0, Math.sin(tt * (5.2 + 1.6 * hash(i, 41)) + J.ph)), 6) * (1 + 0.5 * mawM.hunger);
  let f = 0.3 * pulse(T_TWITCH, 0.5, tt) * Math.abs(Math.sin((tt - T_TWITCH) * 22)) + hunt * (0.28 + 0.4 * clack + 0.6 * pulse(T_BURST, 0.5, tt));
  if (jawBefore(T_HANG)) f = lerp(f, 0.05 + 0.1 * clack, sm(T_HANG - 0.4, T_HANG + 0.2, tt));
  f = lerp(f, 0.9, clamp(pulse(T_SLASH, 0.3, tt) + (jawBefore(T_POP) ? pulse(T_POP, 0.35, tt) : 0) + (jawBefore(T_BITEHIT) ? pulse(T_BITEHIT, 0.3, tt) : 0), 0, 1));
  return clamp(lerp(f, 1, sm(SN - 0.15, SN, tt) * (esc ? 1 - sm(escapeAt + 2.5, escapeAt + 4.5, tt) : 1 - sm(T_AFTER + 1, T_AFTER + 3, tt))), 0, 1);
}
const _jm = new THREE.Matrix4(), _jd = new V(), _jb = new V(), _jt = new V(), _jp = new V(), _jq = new V();
function jawAnim(t) {
  const G = GROSS.jaws, im = G.mesh;
  // (round 16 bold gulp: the one-take lens is down in the funnel beside her as they snap shut; a fang whose sweep passes through it is not
  // drawn while it is there, as 17_game does for the tooth rows: it swung across the frame as a pale wedge. The others still snap.)
  const lensIn = BOLD_GULP && escapeAt === null && S.cam === "cine" && t > T_POV - 0.1 && t < T_GULP + 0.2;
  G.list.forEach((J, i) => {
    const f = jawFlex(J, i, t), c = Math.cos(J.az), s = Math.sin(J.az), rad = funnelR(J.y) * (1 + funIrr(J.az, J.y)) * funKAt(J.y) - 0.03;
    _jt.set(-s, 0, c); _jp.set(c * rad, J.y, s * rad);
    _jd.set(-0.22 * c, -1, -0.22 * s).lerp(_jq.set(-c, 0.3, -s).addScaledVector(_jt, 0.15 * J.side), f).normalize();
    _jb.set(-c * (1 - f), -f, -s * (1 - f));
    toothMatrix(_jp, _jd, _jb, J.len, J.thick, _jm);
    if (lensIn && _jq.copy(_jp).addScaledVector(_jd, 0.55 * J.len).add(_jt.set(PIT.x, 0, PIT.z)).distanceTo(cam.position) < 0.35 + 0.55 * J.len) _jm.makeScale(0, 0, 0);
    im.setMatrixAt(i, _jm);
  });
  im.instanceMatrix.needsUpdate = true;
}
/* ---------- the rim feelers (07c): coiled out of sight under the lip until the roar; then each rears out of the rim in its own time and gropes
   toward her (reaching harder the hungrier it is), a swallowing pulse running up it and its glands swelling in a wave; they go back down as the
   crown slams shut (or once she is away). Pure function of t, plus where she is this frame. */
const _rf = { p: new V(), d: new V(), s: new V(), b: new V(), up: new V(0, 1, 0), out: new V(), tan: new V(), to: new V(), c: [] }, _rfM = new THREE.Matrix4(), _rfQ = new THREE.Quaternion(), _rfS = new V();
function rimFeelerAnim(t) {
  const F = GROSS.rimFeelers, mesh = F.mesh, gl = F.glands, P = mesh.geometry.attributes.position.array, N = mesh.geometry.attributes.normal.array, esc = escapeAt !== null, SN = snapT();
  const end = esc ? 1 - sm(escapeAt + 0.6, escapeAt + 1.6, t) : 1 - sm(SN - 0.25, SN + 0.15, t), per = RF_S * RF_R + 1, hunt = 1 + mawM.hunger, Z = _rf;
  let any = false;
  F.list.forEach((f, fi) => {
    const tt = t - f.lag, ext = sm(T_BURST + f.delay, T_BURST + f.delay + 0.55, tt) * end, ca = Math.cos(f.az), sa = Math.sin(f.az), b = fi * per;
    Z.out.set(ca, 0, sa); Z.tan.set(-sa, 0, ca); Z.p.set(ca * (RIM - 0.1), -0.03, sa * (RIM - 0.1));
    Z.to.set(char.position.x - PIT.x - Z.p.x, 0, char.position.z - PIT.z - Z.p.z); if (Z.to.lengthSq() < 1e-6) Z.to.copy(Z.out); Z.to.normalize();
    if (ext < 0.01) { for (let o = b * 3; o < (b + per) * 3; o += 3) { P[o] = Z.p.x; P[o + 1] = Z.p.y - 0.1; P[o + 2] = Z.p.z; } for (let g = 0; g < RF_G; g++) gl.setMatrixAt(fi * RF_G + g, _rfM.makeScale(0, 0, 0)); return; }
    any = true;
    const L = f.len * ext / (RF_S - 1); let o = b * 3;
    for (let s = 0; s < RF_S; s++) {
      const u = s / (RF_S - 1), reach = 0.9 * u * u * hunt * (0.6 + 0.4 * Math.sin(tt * 0.7 + f.ph)), wave = 0.6 * u * Math.sin(tt * f.w2 * 0.6 * hunt + f.ph - u * 3.2), curl = 0.4 + 0.7 * u * u * Math.sin(tt * f.w1 + f.ph * 1.3);
      Z.d.copy(Z.up).multiplyScalar(Math.cos(f.tilt)).addScaledVector(Z.out, Math.sin(f.tilt)).addScaledVector(Z.to, reach).addScaledVector(Z.tan, wave).addScaledVector(Z.out, -curl).normalize();
      if (s > 0) Z.p.addScaledVector(Z.d, L);
      Z.s.crossVectors(Z.d, Z.up); if (Z.s.lengthSq() < 1e-6) Z.s.set(1, 0, 0); Z.s.normalize(); Z.b.crossVectors(Z.s, Z.d);
      const r = (f.rad * Math.pow(1 - 0.8 * u, 1.3) + 0.006) * (1 + 0.08 * Math.pow(Math.abs(Math.sin(u * 40 + fi)), 3)) * Math.sqrt(ext) * (1 + 0.14 * Math.pow(Math.max(0, Math.sin(tt * 5 - u * 9)), 3));
      (Z.c[s] || (Z.c[s] = { p: new V(), s: new V(), b: new V(), r: 0 })).p.copy(Z.p); Z.c[s].s.copy(Z.s); Z.c[s].b.copy(Z.b); Z.c[s].r = r;
      for (let k = 0; k < RF_R; k++, o += 3) { const a = (k / RF_R) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), nx = Z.s.x * c + Z.b.x * sn, ny = Z.s.y * c + Z.b.y * sn, nz = Z.s.z * c + Z.b.z * sn;
        P[o] = Z.p.x + nx * r; P[o + 1] = Z.p.y + ny * r; P[o + 2] = Z.p.z + nz * r; N[o] = nx; N[o + 1] = ny; N[o + 2] = nz; }
    }
    Z.p.addScaledVector(Z.d, L * 0.5); P[o] = Z.p.x; P[o + 1] = Z.p.y; P[o + 2] = Z.p.z; N[o] = Z.d.x; N[o + 1] = Z.d.y; N[o + 2] = Z.d.z;
    for (let g = 0; g < RF_G; g++) {                                         // the glands, swelling in a wave along it
      const s = Math.round((0.12 + 0.7 * g / Math.max(1, RF_G - 1)) * (RF_S - 1)), C = Z.c[s], a = g * 2.4 + f.ph, sw = 1 + 0.45 * Math.pow(Math.max(0, Math.sin(tt * 4.2 - g * 0.9 + f.ph)), 3);
      const sc = (0.016 + 0.01 * hash(fi, g)) * Math.sqrt(ext) * sw;
      _rfS.copy(C.s).multiplyScalar(Math.cos(a)).addScaledVector(C.b, Math.sin(a));
      gl.setMatrixAt(fi * RF_G + g, _rfM.compose(Z.out.copy(C.p).addScaledVector(_rfS, C.r * 0.85), _rfQ.setFromUnitVectors(Z.up, _rfS), Z.tan.set(sc, sc * 0.8, sc)));
    }
  });
  mesh.visible = gl.visible = any; if (!any) return;
  mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.attributes.normal.needsUpdate = true; mesh.geometry.computeBoundingSphere(); gl.instanceMatrix.needsUpdate = true;
  glandMat.emissiveIntensity = 0.6 + 0.8 * mawM.beat;
}
