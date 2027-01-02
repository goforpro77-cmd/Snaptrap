/* round 16 ("b16t"): the swallow as one continuous pull (17.6-25.5 s), behind the page's "Gulp" button (localStorage snaptrap-bold-gulp):
   bold (default) or classic (exactly v38.2). Here: she is dragged down from the lip under the closing crown and on to the throat in one
   unbroken haul (T_POV .. T_IN - 0.3), not teleported 1.4 m in 0.12 s at the snap behind a white flash and a black. The rest is the
   camera (14_camera boldGulp) and the snap's fade (17_game) */
const BOLD_GULP = (() => { try { return localStorage.getItem("snaptrap-bold-gulp") !== "classic"; } catch (e) { return true; } })();
/* ---------- animation toolkit ----------
   spr(a, d, t, z)   damped-spring step 0→1 starting at a, first crossing 1 at a+d, then overshooting and settling (z: 0.3 bouncy … 0.8 firm)
   kick(a, d, t, z)  a transient that springs out and back (jolts, whiplash, flinches)
   windup(a, lead, t) anticipation: swells before a big move at a and is gone just after it
   afbm(x, seed)      smooth non-repeating noise in about [-1, 1] (struggles never loop) */
const avnoise = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, s), hash(i + 1, s), u) * 2 - 1; };
const afbm = (x, s) => 0.62 * avnoise(x, s) + 0.27 * avnoise(x * 2.13 + 5.7, s + 11) + 0.11 * avnoise(x * 4.41 + 1.3, s + 23);
function spr(a, d, t, z = 0.45) {
  const tau = t - a; if (tau <= 0) return 0;
  const q = Math.sqrt(1 - z * z), w = (Math.PI - Math.atan(q / z)) / (q * d), wd = w * q;
  return 1 - Math.exp(-z * w * tau) * (Math.cos(wd * tau) + (z / q) * Math.sin(wd * tau));
}
const smI = (a, b, x) => { if (x <= a) return 0; if (x >= b) return 0.5 * (b - a) + (x - b); const u = (x - a) / (b - a); return (b - a) * u * u * u * (1 - 0.5 * u); };   // the integral of sm(a, b, .) up to x (a phase that speeds up over a ramp)
const kick = (a, d, t, z = 0.35) => spr(a, d, t, z) - spr(a + d * 0.7, d * 1.4, t, 0.7);
const windup = (a, lead, t) => sm(a - lead, a - lead * 0.15, t) * (1 - sm(a - lead * 0.15, a + lead * 0.4, t));
/* hip paths shared by the keyed pose and the stepping feet (so planted feet land exactly where the hips pass) */
const WALK_DIR = G1.clone().sub(W0).setY(0).normalize(), WALK_D = Math.hypot(G1.x - W0.x, G1.z - W0.z), WALK_T1 = 3.0, WALK_TS = 4.0, WALK_V = 2 * WALK_D / (WALK_T1 + WALK_TS);
const walkS = (t) => t <= WALK_T1 ? WALK_V * Math.max(0, t) : t >= WALK_TS ? WALK_D : WALK_V * WALK_T1 + WALK_V * (t - WALK_T1) - WALK_V * (t - WALK_T1) ** 2 / (2 * (WALK_TS - WALK_T1));
const walkHip = (t) => W0.clone().addScaledVector(WALK_DIR, walkS(t)).setY(0);
const creepHip = (t) => new V().lerpVectors(G1, K, easeOut(sm(T_SEE + 0.4, T_KNEEL, t))).setY(0);
const FLEE_FROM = KB.clone().addScaledVector(away, 0.5);
// the run accelerates out of the scramble so that she is AT the log on T_LOG (a cubic d(τ) = aτ³ + bτ² + cτ through the log and the trip mark)
const FLEE_D = Math.hypot(S2.x - FLEE_FROM.x, S2.z - FLEE_FROM.z), FLEE_DLOG = (LOG.clone().sub(FLEE_FROM)).dot(away), FLEE_C = 0.3;
const FLEE_AB = (() => { const t1 = T_LOG - T_FLEE, t2 = T_TRIP - T_FLEE, r1 = FLEE_DLOG - FLEE_C * t1, r2 = FLEE_D - FLEE_C * t2, det = t1 ** 3 * t2 ** 2 - t2 ** 3 * t1 ** 2;
  return [(r1 * t2 ** 2 - r2 * t1 ** 2) / det, (t1 ** 3 * r2 - t2 ** 3 * r1) / det]; })();
const fleeDist = (t) => { const x = clamp(t - T_FLEE, 0, T_TRIP - T_FLEE); return FLEE_AB[0] * x ** 3 + FLEE_AB[1] * x * x + FLEE_C * x; };
const fleeHip = (t) => FLEE_FROM.clone().addScaledVector(S2.clone().sub(FLEE_FROM).setY(0).normalize(), fleeDist(t)).setY(0);
/* yank(a, d, t): being hauled. Snatched into motion (a short, hard take-up), then friction brings her to rest at a + d: 0 → 1 */
const yank = (a, d, t) => { const x = clamp((t - a) / d, 0, 1); return sm(0, 0.22, x) * (1 - Math.pow(1 - x, 2.2)); };
/* herm(x, m0, m1): cubic Hermite 0 → 1 over x in 0..1 with end slopes m0, m1 (ease with momentum carried in or out) */
const herm = (x, m0 = 0, m1 = 0) => { x = clamp(x, 0, 1); const x2 = x * x, x3 = x2 * x; return (x3 - 2 * x2 + x) * m0 + (-2 * x3 + 3 * x2) + (x3 - x2) * m1; };
/* her hold on the lip gives: [time, hand (+1 right, -1 left), how far it slides (m), how long until she has it back]. slipAt: 0..1 how far the
   hand has slid (fast), held, then the re-grip (a beat slower). Read by the pose (the hand's target, her drop and swing) and the flaps (12). */
const HER_SLIPS = [[T_HANG + 0.36, 1, 0.14, 0.3], [T_HAUL - 0.02, -1, 0.1, 0.16], [T_POV + 0.12, -1, 0.12, 0.3]];
const slipAt = (s, t) => (escapeAt !== null && s[0] >= escapeAt) ? 0 : sm(s[0], s[0] + 0.07, t) * (1 - sm(s[0] + s[3], s[0] + s[3] + 0.13, t));
// trip + drag: where her hips are on the ground. She is hauled in surges: each tug of the vine snatches her a stretch closer and friction
// stops her; between tugs she is dug in and holding. [start, length, share of the way from where she fell to the pit's edge]
// The last one (the waist vine) is no tug: it takes her whole weight and reels her straight in, still gathering speed as she reaches the lip.
const HACK_CH = side.clone().multiplyScalar(-0.73).addScaledVector(away, -0.68);   // (open21: the horizontal heading of her chop, from her left shoulder to where the feeler hangs)
/* (open21) the wrist in the chop: the blade lags her fist in the wind-up and snaps through as the cut lands; radians about the chop plane's normal (13_vines macheteAt) */
const hackWrist = (t) => { if (!HACK21) return 0; const fw = tauntW(t) - TAUNT_FEINT; if (fw <= 0.1 || fw >= 1.0) return 0; return -0.6 * sm(0.1, 0.36, fw) * (1 - sm(0.44, 0.52, fw)) + 0.45 * sm(0.46, 0.56, fw) * (1 - sm(0.62, 0.95, fw)); };
const HACK_AX = new V(0, 1, 0).cross(HACK_CH).normalize();
const HACK_ELB = -1;
const TAUNT_HEADY = 0.55;   // (open20: how far she looks back over her shoulder at the feelers)
const DRAG_SURGES = [[T_PRONE + 0.05, 0.32, 0.06], [T_PRONE + 0.44, 0.3, 0.09], [T_SLASH + 0.2, 0.28, 0.12], [T_WRIST + 0.02, 0.42, 0.2], [T_WAIST + 0.02, T_EDGE - T_WAIST - 0.02, 0.53]];
/* between the surges she hauls back against it (the feeler goes slack, 13_vines.js `vineTaut`): 0..1, the effort, not ground gained */
const dragGain = (t) => { let g = 0; for (let i = 0; i < 4; i++) { const [a, d] = DRAG_SURGES[i], b = DRAG_SURGES[i + 1][0], g0 = a + d * 0.6; if (b - 0.02 > g0 + 0.05) g += sm(g0, Math.min(g0 + 0.2, b - 0.02), t) * (1 - sm(b - 0.04, b + 0.06, t)); } return g; };
const dragFrac = (t) => { let f = 0; DRAG_SURGES.forEach(([a, d, k], i) => { f += k * (i === 4 ? herm((t - a) / d, 0.25, 1.45) : yank(a, d, t)); }); return f; };
const dragJerk = (t, d = 0.07, z = 0.3) => { let j = 0; DRAG_SURGES.forEach(([a, , k], i) => { j += Math.min(1.1, 0.6 + 2.5 * k) * kick(a, d, t, z) * (i % 2 ? -1 : 1); }); return j; };   // signed: she fishtails one way, then the other
const groundHip = (t) => { if (t < T_PRONE) return new V().lerpVectors(S2, F, easeOut((t - T_TRIP) / (T_PRONE - T_TRIP))).setY(0);
  const u = clamp((t - T_PRONE) / (T_EDGE - T_PRONE), 0, 1); return new V().lerpVectors(F, D, clamp(dragFrac(t) + 0.012 * afbm(t * 3.1, 41) * Math.sin(Math.PI * u), 0, 1)).setY(0); };
// gait clocks: heel strikes line up with the footstep cues in 17_game.js (walk every 0.3 s from 0.45, creep every 0.35 s from T_SEE+0.5, run every 0.2 s from T_FLEE+0.1)
const WALK_T0 = 0.45, WALK_TC = 0.6, CREEP_T0 = T_SEE + 0.5, CREEP_TC = 0.7, RUN_T0 = T_FLEE + 0.1, RUN_TC = 0.4;
const walkPh = (t) => 2 * Math.PI * (t - WALK_T0) / WALK_TC + Math.PI / 2;     // sin(ph) = 1 at a left heel strike (left leg forward)

/* ---------- pose: everything is a pure function of scene time ---------- */
function basePose() {
  return { hip: new V(), yaw: walkYaw, pitch: 0, roll: 0, spine: 0, headX: 0, headY: 0, headZ: 0, ear: 0, fear: 0, mouth: 0, squint: 0,
    lSh: [0, 0.08], rSh: [0, -0.08], lEl: -0.15, rEl: -0.15, lHip: 0, rHip: 0, lKnee: 0, rKnee: 0, tailBase: 0.9, flail: 0, twist: 0, ikL: null, ikR: null, ikW: 0, crouchKnee: 0,
    spineY: 0, spineZ: 0, ikFootL: null, ikFootR: null, ground: true, sqS: 0, sqP: 0 };
}
function poseBase(t) {
  const P = basePose(), tq = openPh(t);   // (open21: tq is the film's clock without the opening's inserts; her kicks, noise and breath run on it, so an insert no longer moves which frames they land on)
  if (t < T_WALK) {                                                        // Act I: pushing in through the ferns, lantern up, machete swinging
    const a = 1 - sm(WALK_T1 + 0.3, WALK_TS + 0.05, t), ph = walkPh(t);
    P.hip.copy(walkHip(t)); P.hip.y = 0.93;                                // height comes from the planted feet (gaitLayer)
    P.lHip = -0.45 * a * Math.sin(ph); P.rHip = 0.45 * a * Math.sin(ph);
    P.lKnee = a * 0.75 * Math.max(0, Math.sin(ph + 1.3)); P.rKnee = a * 0.75 * Math.max(0, -Math.sin(ph + 1.3));
    P.roll = 0.04 * a * Math.sin(ph); P.twist = 0.15 * a * Math.sin(ph); P.spineY = -0.11 * a * Math.sin(ph);   // hips carry the walk, shoulders counter
    P.hip.addScaledVector(new V(WALK_DIR.z, 0, -WALK_DIR.x), 0.028 * a * Math.cos(ph));                      // weight rides over the stance foot
    P.pitch = 0.06 * a + 0.025 * a * Math.cos(2 * ph);                                                       // leaning into the ferns, a dip on each plant
    P.lSh[0] = 0.32 * a * Math.sin(ph - 0.25) - 0.3; P.lEl = -0.6 - 0.12 * a * Math.max(0, -Math.sin(ph)); P.rSh[0] = -0.55 + 0.04 * a * Math.sin(ph); P.rEl = -0.85;
    for (const ts of [T_SWIPE1, T_SWIPE2]) {                                // the machete: wind up across the body, hack, follow through and recover
      const w = sm(ts - 0.38, ts - 0.12, t) * (1 - sm(ts + 0.1, ts + 0.42, t)), st = spr(ts - 0.11, 0.1, t, 0.5);
      P.lSh[0] = lerp(P.lSh[0], lerp(-2.25, 0.35, st), w); P.lSh[1] = lerp(P.lSh[1], lerp(0.55, 0.3, st), w); P.lEl = lerp(P.lEl, lerp(-1.05, -0.1, st), w);
      P.spine = lerp(P.spine, -0.05 + 0.17 * st, w); P.spineY = lerp(P.spineY, lerp(-0.32, 0.28, st), w); P.headX += 0.08 * w * st;
    }
    P.yaw = Math.atan2(WALK_DIR.x, WALK_DIR.z);
    const look = sm(2.6, 3.0, t) * (1 - sm(3.8, 4.2, t));
    P.headY = look * 0.6 * Math.sin((t - 2.6) * 3.5); P.headX = 0.12 * look; P.ear = 0.4 * look;
  }
  if (t >= T_WALK && t < T_SEE) {                                          // the last camp: crouch, lantern low, read the pack
    const c = spr(T_GEAR, 0.5, t, 0.62);
    P.hip.copy(G1); P.hip.y = lerp(0.93, 0.5, c); P.yaw = lerp(Math.atan2(G1.x - W0.x, G1.z - W0.z), gearYaw, c);
    P.lKnee = 1.6 * c; P.rKnee = 2.2 * c; P.lHip = -1.4 * c; P.rHip = -0.9 * c; P.crouchKnee = c; P.pitch = 0.35 * c;
    P.rSh = [lerp(-0.55, -0.9, c), -0.25]; P.rEl = lerp(-0.85, -0.6, c); P.lSh = [-0.3 - 0.5 * c, 0.3]; P.lEl = -0.6;
    P.headX = 0.45 * c; P.headY = 0.25 * afbm((t - T_GEAR) * 0.9, 3) * c; P.spine = 0.08 * c; P.ear = 0.7 * c; P.tailBase = 0.9 + 0.3 * c;
    if (CAMPACT && t > T_CAMP) {   // (open21, the added look at her over the bones: her head sinks to the skull and stills, a swallow, the machete drawn in against her, then her head comes up)
      const w = t - T_CAMP, down = sm(0.0, 0.45, w) * (1 - sm(1.0, 1.4, w)), gul = sm(0.55, 0.68, w) * (1 - sm(0.72, 0.95, w)), grip = sm(0.7, 0.95, w), upk = sm(1.0, 1.4, w);
      P.headX += 0.2 * down + 0.07 * gul - 0.28 * upk; P.headY = lerp(P.headY, 0.05, Math.max(down, upk)); P.spine += 0.05 * down - 0.04 * upk; P.ear = lerp(P.ear, 0.25, down) + 0.5 * upk;
      P.lSh = [P.lSh[0] - 0.07 * grip, P.lSh[1] - 0.1 * grip]; P.lEl -= 0.2 * grip * (1 - 0.35 * upk); P.tailBase -= 0.25 * down;
      if (OPEN22) P.headY += CAMP_TURN * sm(0.8, 1.02, w) * (1 - sm(1.25, 1.48, w)); }   // (open22, face20's ask: a 12 deg turn of her head off the skull at T_CAMP + 0.8, before her eyes come up)
  }
  if (t >= T_SEE && t < T_KNEEL) {                                         // …what's that? stand, turn, creep toward the hole
    const s = spr(T_SEE, 0.45, t, 0.7), ph = 2 * Math.PI * (t - CREEP_T0) / CREEP_TC + Math.PI / 2, a = s * (1 - sm(T_KNEEL - 0.3, T_KNEEL, t));
    P.hip.copy(creepHip(t)); P.hip.y = lerp(0.5, 0.9, s);
    P.yaw = lerp(gearYaw, plantYaw, sm(T_SEE - 0.1, T_SEE + 0.5, t));
    P.lKnee = lerp(1.6, 0.6 * a * Math.max(0, Math.sin(ph + 1.3)), s); P.rKnee = lerp(2.2, 0.6 * a * Math.max(0, -Math.sin(ph + 1.3)), s); P.crouchKnee = 1 - s;
    P.lHip = lerp(-1.4, -0.3 * a * Math.sin(ph), s); P.rHip = lerp(-0.9, 0.3 * a * Math.sin(ph), s); P.pitch = lerp(0.35, 0.18, s);
    P.rSh = [-1.05, -0.2]; P.rEl = -0.5; P.lSh = [-0.5 + 0.06 * a * Math.sin(ph), 0.35]; P.lEl = -1.0; P.twist = 0.08 * a * Math.sin(ph); P.spineY = -0.06 * a * Math.sin(ph);
    P.headX = lerp(0.45, 0.3, s); P.headY = lerp(0.5, 0, sm(T_SEE - 0.15, T_SEE + 0.3, t)); P.ear = 0.9; P.tailBase = 1.2;
  }
  if (t >= T_KNEEL && t < T_BURST) {                                       // kneel at the rim, lower the lantern, poke the lip with the machete; it twitches
    const k = spr(T_KNEEL, 0.36, t, 0.68), ant = windup(T_POKE - 0.12, 0.3, t), pk = spr(T_POKE - 0.1, 0.09, t, 0.5) * (1 - spr(T_TWITCH + 0.02, 0.1, t, 0.6)) - 0.3 * ant, fr = spr(T_TWITCH, 0.09, t, 0.32) * (1 - 0.35 * sm(T_TWITCH + 0.5, T_BURST - 0.1, t));
    P.hip.copy(K); P.hip.y = lerp(0.9, 0.52, k); P.yaw = plantYaw; P.pitch = 0.3 * k + 0.25 * pk - 0.2 * fr;
    P.rKnee = 2.3 * k; P.rHip = -0.6 * k; P.lKnee = 1.7 * k; P.lHip = -1.5 * k; P.crouchKnee = k;
    P.rSh = [lerp(-1.05, -1.3, k) + 0.2 * fr, -0.25]; P.rEl = -0.4;
    P.lSh = [lerp(-0.5, lerp(-1.55, -1.0, fr), pk), 0.25]; P.lEl = lerp(-1.0, -0.15, pk);
    P.headX = 0.55 - 0.3 * fr - 0.25 * kick(T_TWITCH, 0.07, t) - 0.12 * ant; P.ear = lerp(1, -1, Math.min(1, fr)); P.fear = 0.25 * fr; P.tailBase = 1.2 + 0.4 * fr; P.spine = 0.15 * pk - 0.1 * ant; P.spineY = 0.22 * ant - 0.12 * Math.max(0, pk);
    P.hip.addScaledVector(away, 0.05 * fr * (1 - sm(T_TWITCH + 0.4, T_BURST, t)) - 0.03 * Math.max(0, pk));   // she rocks back off her knee when it twitches, and leans in again
  }
  if (t >= T_BURST && t < T_FLEE) {                                        // Act II: thrown back onto her tail, scramble up
    const b = spr(T_BURST, 0.2, t, 0.42), s = spr(T_SCRAMBLE, 0.38, t, 0.6), whip = kick(T_BURST, 0.08, t, 0.3);
    P.hip.lerpVectors(K, KB, b); P.hip.addScaledVector(away, 0.5 * s); P.hip.y = lerp(lerp(0.52, 0.26, b), 0.88, s);
    P.yaw = lerp(plantYaw, awayYaw, sm(T_SCRAMBLE + 0.1, T_FLEE, t)); P.pitch = lerp(lerp(0.3, -0.55, b), 0.35, s); P.roll = 0.15 * afbm(tq * 9, 31) * (1 - Math.min(1, s));
    P.rKnee = lerp(2.3, 0.9, b) * (1 - s) + 0.8 * s; P.lKnee = lerp(1.7, 0.6, b) * (1 - s) + 0.5 * s; P.rHip = lerp(-0.6, -1.5, b) * (1 - s) - 0.6 * s; P.lHip = lerp(-1.5, -1.2, b) * (1 - s) - 0.2 * s;
    P.rSh = [lerp(-1.3, 1.6, b) * (1 - s) - 0.7 * s, -0.5]; P.lSh = [lerp(-1.0, 1.4, b) * (1 - s) - 0.6 * s, 0.5]; P.rEl = P.lEl = -0.3;
    P.headX = -0.2 * b - 0.45 * whip; P.spine = -0.25 * whip; P.ear = -1; P.fear = 1; P.mouth = 1 - 0.5 * s; P.flail = 0.6; P.tailBase = 1.8;
  }
  if (t >= T_FLEE && t < T_TRIP) {                                         // the run: duck the whip, vault the log
    const ph = 2 * Math.PI * (t - RUN_T0) / RUN_TC + Math.PI / 2;
    const sc = (t - RUN_T0) / (RUN_TC / 2), c = sc - Math.floor(sc), acc = 1 - sm(T_FLEE, T_FLEE + 0.45, t);   // c: 0 at each footfall. acc: still driving up to speed
    const hitS = Math.exp(-c * 7) * sm(0, 0.06, c), flight = 4 * c * (1 - c);                              // the jar of each landing; the arc between them
    P.hip.copy(fleeHip(t)); P.hip.y = 0.875 + 0.075 * flight - 0.02 * hitS;                              // thrown up off each stride, dropping onto the next
    P.yaw = awayYaw; P.pitch = 0.27 + 0.2 * acc + 0.05 * hitS - 0.03 * flight; P.ear = -1; P.fear = 1; P.mouth = 0.4;
    P.spine = 0.05 + 0.05 * hitS; P.headX = -0.12 - 0.07 * hitS + 0.04 * flight; P.spineZ = 0.06 * Math.sin(ph + 0.4); P.headZ = -0.05 * Math.sin(ph + 0.9);
    P.lHip = -0.85 * Math.sin(ph); P.rHip = 0.85 * Math.sin(ph); P.lKnee = 1.05 * Math.max(0, Math.sin(ph + 1.2)); P.rKnee = 1.05 * Math.max(0, -Math.sin(ph + 1.2));
    P.lSh[0] = 0.95 * Math.sin(ph - 0.35) - 0.1; P.rSh[0] = -0.95 * Math.sin(ph - 0.35) - 0.1; P.lEl = -1.35 - 0.3 * Math.sin(ph - 0.7); P.rEl = -1.35 + 0.3 * Math.sin(ph - 0.7);   // the arms drive a beat behind the legs, elbows opening on the back-swing
    P.lSh[1] = 0.1 + 0.1 * Math.max(0, Math.sin(ph - 0.35)); P.rSh[1] = -0.1 - 0.1 * Math.max(0, -Math.sin(ph - 0.35));
    P.twist = 0.2 * Math.sin(ph); P.spineY = -0.2 * Math.sin(ph - 0.2); P.roll = 0.05 * Math.sin(ph);
    const duck = spr(T_WHIP - 0.13, 0.1, t, 0.5) * (1 - spr(T_WHIP + 0.1, 0.16, t, 0.62));
    P.pitch += 0.45 * duck; P.headX += -0.5 * duck; P.hip.y -= 0.14 * duck; P.lKnee += 0.4 * duck; P.rKnee += 0.4 * duck; P.spine += 0.15 * duck;
    const gatherV = windup(T_LOG - 0.17, 0.2, t); P.hip.y -= 0.07 * gatherV; P.pitch += 0.1 * gatherV; P.spine += 0.1 * gatherV;                  // she sinks into the stride before the log
    const v = herm((t - (T_LOG - 0.23)) / 0.2, 0, 0) * (1 - herm((t - (T_LOG + 0.07)) / 0.24, 0, 0));
    P.hip.y += 0.34 * v; P.lKnee = lerp(P.lKnee, 1.9, v); P.rKnee = lerp(P.rKnee, 1.6, v); P.lHip = lerp(P.lHip, -1.4, v); P.rHip = lerp(P.rHip, -1.0, v);
    P.lSh[0] = lerp(P.lSh[0], -1.3, v); P.rSh[0] = lerp(P.rSh[0], -1.4, v); P.lSh[1] = lerp(P.lSh[1], 0.5, v); P.rSh[1] = lerp(P.rSh[1], -0.5, v); P.pitch += 0.3 * v;
    const land = kick(T_LOG + 0.13, 0.07, t, 0.35); P.hip.y -= 0.09 * land; P.spine += 0.2 * land; P.headX += 0.18 * land; P.pitch += 0.08 * land;   // the landing goes through her: knees, back, then head
  }
  if (t >= T_TRIP && t < T_PRONE) {                                        // caught mid-stride: the ankle is yanked from under her, she pitches forward, throws her hands out and slams down
    const hit = T_TRIP + 0.45, fl = clamp((t - T_TRIP) / (hit - T_TRIP), 0, 1), u = Math.pow(fl, 1.9), yk = spr(T_TRIP, 0.1, t, 0.4), imp = kick(hit, 0.07, t, 0.3), flat = sm(T_TRIP + 0.22, hit + 0.04, t);
    const ph0 = 2 * Math.PI * (T_TRIP - RUN_T0) / RUN_TC + Math.PI / 2, lH0 = -0.85 * Math.sin(ph0);
    P.hip.copy(groundHip(t)); P.hip.y = lerp(0.9, 0.2, Math.pow(fl, 2.3)) + 0.045 * Math.max(0, imp);   // she falls like something dropped, and bounces once
    P.yaw = awayYaw + 0.08 * yk * (1 - flat); P.pitch = lerp(0.28, 1.42, u) + 0.22 * yk * (1 - flat) + 0.1 * imp; P.roll = -0.12 * yk * (1 - flat) + 0.06 * imp; P.ear = -1; P.fear = 1; P.mouth = 1;
    const brace = spr(T_TRIP + 0.06, 0.28, t, 0.5);
    P.lSh = [lerp(0.8 * Math.sin(ph0), -2.65, brace), 0.25 + 0.15 * imp]; P.rSh = [lerp(-0.8 * Math.sin(ph0), -2.55, brace), -0.25 - 0.15 * imp];
    P.lEl = -0.3 - 0.55 * imp; P.rEl = -0.3 - 0.55 * imp;
    P.lHip = lerp(lerp(lH0, 0.75, yk), 0.08, flat); P.rHip = lerp(lerp(-lH0, -0.7, sm(T_TRIP, T_TRIP + 0.2, t)), 0.1, flat);   // the caught leg goes back, the free one stabs forward for a step that never comes
    P.lKnee = lerp(lerp(0.4, 0.1, yk), 0.15, flat) + 0.25 * imp; P.rKnee = lerp(0.9, 0.3, flat) + 0.75 * imp;   // her free heel is thrown up behind her by the slam
    P.headX = -0.75 * u + 0.6 * imp - 0.1 * sm(hit + 0.05, T_PRONE, t); P.spine = -0.12 * yk * (1 - flat) + 0.2 * imp; P.squint = 0.6 * u + 0.4 * imp; P.flail = 0.6;   // chin up as she goes down; the ground snaps her head forward
  }
  if (t >= T_PRONE && t < T_EDGE) {                                        // dragged back toward the pit, clawing furrows; the slash; the wrist vine; the waist vine
    const u = (t - T_PRONE) / (T_EDGE - T_PRONE);
    const jk = dragJerk(t), jl = dragJerk(t - 0.06, 0.09, 0.4), ja = Math.abs(jk);                    // each tug of the vine: through her hips first, her chest and head a beat later
    P.hip.copy(groundHip(t)); P.hip.y = 0.2 + 0.012 * afbm(tq * 8, 42) + 0.03 * ja;
    P.yaw = awayYaw + 0.1 * afbm(tq * 1.7, 43) + 0.13 * jl; P.pitch = 1.42 - 0.07 * ja; P.roll = 0.09 * afbm(tq * 2.3, 44) + 0.14 * jk; P.ear = -1; P.fear = 1; P.mouth = 0.6 + 0.35 * afbm(tq * 3.3, 45);
    const c = tq * 9;
    P.lSh = [-2.7 + 0.5 * Math.sin(c), 0.25]; P.rSh = [-2.7 + 0.5 * Math.sin(c + Math.PI), -0.25];
    P.lEl = -0.3 - 0.6 * Math.max(0, Math.sin(c + 0.8)); P.rEl = -0.3 - 0.6 * Math.max(0, -Math.sin(c + 0.8));
    const kb = sm(-0.15, 0.45, afbm(tq * 1.25, 51)), kc = Math.pow(Math.max(0, Math.sin(tq * 11.5 + 2 * afbm(tq * 0.8, 52))), 1.6);   // she kicks at the vine in bursts with her free leg
    P.lHip = 0.14 + 0.1 * afbm(tq * 4.6, 46) + 0.12 * ja; P.rHip = 0.1 + 0.14 * afbm(tq * 4.3, 47) + 0.22 * kb * kc; P.lKnee = Math.max(0.03, 0.22 + 0.22 * afbm(tq * 5.1, 48) - 0.3 * ja); P.rKnee = 0.3 + 0.25 * afbm(tq * 4.9, 49) + 1.0 * kb * kc;   // the caught leg is pulled straight by every tug
    P.headX = -0.7 + 0.45 * Math.abs(jl); P.headY = 0.3 * afbm(tq * 1.3, 50) - 0.2 * jl; P.spine = -0.15 + 0.14 * Math.abs(jl); P.spineZ = -0.16 * jl; P.flail = 0.6;
    const sw = sm(T_SLASH - 0.4, T_SLASH - 0.15, t) * (1 - sm(T_SLASH + 0.2, T_SLASH + 0.45, t)), strike = spr(T_SLASH - 0.12, 0.12, t, 0.5);
    P.twist = 1.15 * sw; P.spine = lerp(P.spine, -0.55, sw); P.headX = lerp(P.headX, -0.2, sw); P.headY = lerp(P.headY, 0, sw);
    P.lSh = [lerp(P.lSh[0], lerp(-2.4, 0.5, strike), sw), lerp(P.lSh[1], 0.4, sw)]; P.lEl = lerp(P.lEl, lerp(-1.2, -0.15, strike), sw);
    P.lKnee = lerp(P.lKnee, 0.7, sw); P.lHip = lerp(P.lHip, -0.3, sw); P.squint = 0.5 * strike * sw;
    if (HACK21) {   // (open21: the taunt and the hack with her blade arm free. She rolls onto her RIGHT side, propped on that elbow, looking back over her left shoulder; the
      // machete, in her left hand, is up between her and them. The feint drops her back; she winds the blade up over her shoulder and cuts at it; the miss carries her over onto her front)
      const tt = tauntW(t), OPEN_X = OPEN_X0, mb = missBeat(t);   // (open22: the taunt's own clock and length: the miss beat is held out of both)
      const w = tt - T_TAUNT, k = sm(0.05, 0.55, w) * (1 - sm(OPEN_X - 0.34, OPEN_X - 0.04, w));
      if (w > 0.05 && w < OPEN_X + 0.43) {   // (the blade arm's IK outlasts k: it is let go as the wrist feeler takes that arm)
        const fw = tt - TAUNT_FEINT, fl = kick(TAUNT_FEINT + 0.03, 0.1, tt), wind = sm(0.1, 0.36, fw), cut = sm(0.36, 0.63, fw), thru = sm(0.58, 1.0, fw), rec = sm(0.62, 0.95, fw);   // (rec: the miss behind her, she gets the blade back up between them, shrinking from them)
        const br = Math.sin(w * 8.4), back = sm(0.6, 2.0, w);
        const tw = lerp(lerp(lerp(-1.0, -1.6, wind), -0.95, cut), -0.7, thru * (1 - rec));
        P.twist = lerp(P.twist, tw - 0.12 * fl, k); P.spine = lerp(P.spine, -0.2 + 0.03 * br + 0.08 * back - 0.15 * fl + 0.2 * cut, k); P.spineZ = lerp(P.spineZ, 0.3 * (1 - 0.6 * thru), k);
        P.headX = lerp(P.headX, -0.35 + 0.1 * back + 0.35 * fl - 0.15 * wind, k); P.hip.y += 0.035 * k * wind * (1 - thru);   // (chin up at it; she shoves up off her prop hand into the swing)
        P.headY = lerp(P.headY, -TAUNT_HEADY * 1.3 * (1 - 0.3 * thru * (1 - rec)), k);
        if (mb > 0) { P.headX -= 0.16 * mb * k; P.spine -= 0.05 * mb * k; P.mouth = lerp(P.mouth, 0.55, 0.6 * mb * k); }   // (open22, the miss beat: blade down in the dirt, her chin comes up at it, mouth open)
        P.rSh = [lerp(P.rSh[0], -1.45, k), lerp(P.rSh[1], -0.3, k)]; P.rEl = lerp(P.rEl, -1.4, k);                       // propped on her right forearm, which is under her now
        P.lSh = [lerp(P.lSh[0], -1.2, k), lerp(P.lSh[1], 0.6, k)]; P.lEl = lerp(P.lEl, -0.9, k);
        { // the blade arm, by IK from where her left shoulder is (over the log, on her side). Guard: the blade levelled at it. Wind-up: her fist up past her ear, the blade standing
          // over her. The cut: a chop down the vertical plane through her shoulder and where the feeler hangs (HACK_CH), through that spot, on down to the ground. Then the blade
          // comes back up between them (rec), and that is the arm the wrist feeler takes
          const S = groundHip(t).addScaledVector(away, 0.43).addScaledVector(side, -0.18).setY(0.82), ch = HACK_CH, up1 = new V(0, 1, 0);
          const th = lerp(lerp(lerp(-0.15, 2.0, wind), -0.75, cut) - 0.1 * thru, 0.1, rec), r = lerp(lerp(lerp(0.34, 0.42, wind), 0.6, sm(0.38, 0.6, fw)), 0.36, rec)   /* (the chop: 0.27 s, an arc of 2.75 rad at arm's length (0.6 m: within her reach, so the elbow opens through the cut and does not snap straight) */, wd = wind * (1 - rec);
          const p = S.clone().addScaledVector(ch, r * Math.cos(th)).addScaledVector(up1, r * Math.sin(th));
          const yk = sm(OPEN_X + 0.02, OPEN_X + 0.31, w); if (yk > 0) p.lerp(groundHip(t).addScaledVector(away, 1.05).addScaledVector(side, -0.15).setY(0.45), yk).y += 0.3 * Math.sin(Math.PI * yk);   // (the wrist feeler has it at OPEN_X + 0.05 and
          // hauls it out ahead of her, over her head: the IK's target rides out to where the keyed arm is, and only then lets go, so the hand-over is a yank and not a snap)
          const kL = sm(0.05, 0.55, w) * (1 - sm(OPEN_X + 0.29, OPEN_X + 0.42, w));
          P.ikL = { p, w: kL, hint: HACK_AX.clone().multiplyScalar(HACK_ELB).addScaledVector(up1, lerp(-0.5, 0.25, wd)) }; }   // (the elbow out of the chop's plane, to the side: a hint IN the plane (as it was) lay along the arm twice in the swing and the whole arm spun round it in a step, 52 deg at the cut and 47 deg on the recovery)
        P.mouth = lerp(P.mouth, 0.3 + 0.12 * br + 0.5 * fl + 0.5 * wind * (1 - thru), k); P.squint = Math.max(P.squint || 0, 0.7 * fl * k); P.flail = lerp(P.flail, 0.25, k); }
    } else if (OPEN_X > 0) {   // (open20, the taunt) one feeler cut: she twists round on her elbow to look, and they are standing over her. She holds the machete up between them,
      // breathing hard; she flinches flat from the feint, hacks at it, and it sways back out of reach
      const w = t - T_TAUNT, k = sm(0.05, 0.55, w) * (1 - sm(OPEN_X - 0.32, OPEN_X - 0.04, w));
      if (k > 0) { const fl = kick(TAUNT_FEINT + 0.03, 0.1, t), sw2 = sm(TAUNT_FEINT + 0.12, TAUNT_FEINT + 0.38, t) * (1 - sm(TAUNT_FEINT + 0.9, TAUNT_FEINT + 1.2, t)), st2 = spr(TAUNT_FEINT + 0.48, 0.11, t, 0.45);   // (a wind-up of a quarter second, the blade back over her shoulder; the cut; the follow-through past the miss)
        const br = Math.sin(w * 8.4), back = sm(0.6, 2.0, w);   // (her breath, ~1.3 a second; she shrinks from it as it comes in)
        P.twist = lerp(P.twist, 0.95 + 0.3 * sw2 - 0.5 * sw2 * st2, k); P.spine = lerp(P.spine, -0.4 + 0.03 * br + 0.12 * back - 0.25 * fl - 0.12 * sw2 + 0.3 * sw2 * st2, k); P.spineZ = lerp(P.spineZ, 0, k);
        P.headX = lerp(P.headX, -0.5 + 0.14 * back + 0.5 * fl, k); P.headY = lerp(P.headY, TAUNT_HEADY, k); P.pitch -= 0.05 * k * (1 - back);
        P.rSh = [lerp(P.rSh[0], -1.45, k), lerp(P.rSh[1], -0.3, k)]; P.rEl = lerp(P.rEl, -1.4, k);                       // propped on her right forearm
        P.lSh = [lerp(P.lSh[0], lerp(-1.25 - 0.2 * back, lerp(-2.7, 0.55, st2), sw2), k), lerp(P.lSh[1], 0.45 + sw2 * lerp(0.35, -0.5, st2), k)]; P.lEl = lerp(P.lEl, lerp(-0.95, lerp(-1.6, -0.08, st2), sw2), k);   // the machete between her and it; the hack
        P.mouth = lerp(P.mouth, 0.3 + 0.12 * br + 0.5 * fl, k); P.squint = Math.max(P.squint || 0, 0.7 * fl * k); P.flail = lerp(P.flail, 0.25, k); }
    }
    const wr = Math.min(spr(T_WRIST, 0.12, t, 0.38), 1.12), jw = kick(T_WRIST, 0.07, t); P.hip.addScaledVector(away, -0.07 * jw); P.pitch -= 0.08 * jw;                            // the wrist vine hauls her machete arm straight out ahead of her
    P.lSh = [lerp(P.lSh[0], -3.0 + 0.1 * Math.sin(tq * 17), wr), lerp(P.lSh[1], 0.25, wr)]; P.lEl = lerp(P.lEl, -0.1, wr); P.headY = lerp(P.headY, -0.3, wr); P.mouth = lerp(P.mouth, 1, wr);
    { const g = dragGain(t) * (0.8 + 0.2 * afbm(tq * 6, 53)); P.pitch -= 0.07 * g; P.spine += 0.12 * g; P.headX += 0.2 * g; P.lSh[0] += 0.25 * g; P.rSh[0] += 0.25 * g; P.lKnee = Math.max(0.03, P.lKnee - 0.12 * g); P.mouth = Math.max(P.mouth, 0.85 * g); }   // between the surges she hauls against it: chest up, arms dug in and pulling, the caught leg drawn straight
    const ws = spr(T_WAIST, 0.16, t, 0.4), jt = kick(T_WAIST, 0.08, t); P.hip.addScaledVector(away, -0.09 * jt); P.hip.y += 0.06 * ws + 0.04 * jt; P.headX -= 0.3 * jt; P.pitch -= 0.15 * ws; P.spine = lerp(P.spine, 0.2, ws); P.flail += 0.3 * ws;
  }
  if (t >= T_EDGE) {                                                       // Act III: over the lip and the fight in the maw
    const u = sm(T_EDGE, T_HANG, t);
    const p0 = D.clone().setY(0.2), p1 = PIT.clone().addScaledVector(away, 1.85).setY(0.2), p2 = PIT.clone().addScaledVector(away, 1.35).setY(-0.15);
    const q = 1 - u;
    P.hip.copy(p0.multiplyScalar(q * q * q)).addScaledVector(p1, 3 * q * q * u).addScaledVector(p2, 3 * q * u * u).addScaledVector(H1, u * u * u);
    // every beat of the fight arrives on a spring (it overshoots and rings) or in heaves, never on a ramp
    const reach = spr(T_ANCHOR - 0.24, 0.17, t, 0.6), pull = 0.55 * spr(T_ANCHOR + 0.02, 0.15, t, 0.5) + 0.45 * spr(T_ANCHOR + 0.3, 0.14, t, 0.5), pop = spr(T_POP, 0.17, t, 0.42);
    const haul = (spr(T_DEEP + 0.08, 0.1, t, 0.48) + spr(T_DEEP + 0.22, 0.1, t, 0.48) + spr(T_DEEP + 0.35, 0.09, t, 0.5)) / 3;                    // hand over hand: three heaves, each slipping back a little
    const yank = spr(T_YANK - 0.12, 0.12, t, 0.4), tooth = spr(T_TOOTH, 0.09, t, 0.42), bite = spr(T_BITE + 0.04, 0.13, t, 0.55) - 0.25 * windup(T_BITE + 0.04, 0.16, t), bitten = spr(T_BITEHIT + 0.15, 0.16, t, 0.6);
    // the struggle comes in bursts: thrashing flat out, then hanging spent for a breath, never a steady wriggle
    const burst = sm(-0.25, 0.3, afbm(tq * 1.15, 67)), swing = afbm(tq * 1.9, 61), swingL = afbm((tq - 0.11) * 1.9, 61), swingL2 = afbm((tq - 0.2) * 1.9, 61);
    const lunge = spr(T_LUNGE, 0.25, t, 0.55), gather = windup(T_LUNGE, 0.3, t), fin = sm(T_SNAP - 0.1, T_SNAP + 0.02, t);
    let depth = -0.42; depth = lerp(depth, -0.2, pull); depth = lerp(depth, -0.88, pop); depth = lerp(depth, -0.52, haul); depth = lerp(depth, -0.95, yank); depth = lerp(depth, -1.12, tooth); depth = lerp(depth, -1.0, bitten); depth = lerp(depth, -0.64, lunge); depth -= 0.07 * gather; depth = lerp(depth, -2.1, BOLD_GULP ? sm(T_POV + 0.02, T_IN - 0.3, t) : fin); if (BOLD_GULP) depth -= 0.5 * sm(T_IN - 0.6, T_IN + 0.7, t);   // (bold: one haul from the lip, under the crown as it shuts, on down the funnel without a stop: the second ease overlaps the first's end)
    if (t >= T_HANG) P.hip.set(PIT.x, depth, PIT.z).addScaledVector(away, BOLD_GULP ? Math.min(funnelR(Math.max(depth, -2.4)) - 0.18, lerp(9, funnelR(Math.max(depth - 0.65, -3.0)) - 0.14, sm(T_POV + 0.02, T_POV + 0.3, t))) : funnelR(Math.max(depth, -1.6)) - 0.18);   // (bold: she is seen all the way down: kept against the funnel's wall as it narrows, not out through it, and in far enough that her
    //  hanging boots, 0.65 m below her hips, clear the narrower funnel there too: PS1 clip_check, 18.75)
    const deep = clamp(Math.max(pop, haul, yank), 0, 1) * (1 - clamp(lunge, 0, 1)), w = tq * 10, k = 1 + 0.8 * deep, hung = sm(T_HANG - 0.1, T_HANG + 0.1, t) * (1 - fin);
    // she swings under her hands like a pendulum: hips first, then her roll and her heading follow
    P.hip.addScaledVector(side, (0.075 * swing * k + 0.05 * afbm(tq * 6.5, 62) * Math.min(1, yank) * (1 - clamp(tooth, 0, 1))) * hung + 0.035 * afbm(tq * 2.2, 61) * (1 - hung));
    const push = hung * burst * Math.pow(Math.max(0, Math.sin(tq * 6.2 + 1.5 * swing)), 2);                 // kicking off the wall
    P.hip.addScaledVector(away, -0.055 * push); P.hip.y += 0.03 * push * hung;
    P.yaw = awayYaw + 0.1 * afbm(tq * 1.4, 63) * k + 0.2 * swingL2 * hung; P.roll = 0.07 * afbm(tq * 2.1, 64) * k + 0.24 * swingL * hung * k; P.ear = -1; P.fear = 1;
    P.twist = 0.4 * afbm(tq * 2.7, 68) * hung * (0.4 + 0.6 * burst); P.spineY = -0.3 * swingL * hung; P.spineZ = 0.16 * swing * hung;
    let pitch = lerp(1.42, 0.42, u); pitch = lerp(pitch, 0.62, pop); pitch = lerp(pitch, 0.78, haul); pitch = lerp(pitch, 0.4, yank); pitch = lerp(pitch, 0.75, bite); pitch = lerp(pitch, 0.3, lunge); pitch = lerp(pitch, 0.1, fin); P.pitch = pitch;
    let lSh = [lerp(-2.7, -1.75, u) + 0.2 * k * Math.sin(w), lerp(0.38, 1.0, u)], rSh = [lerp(-2.7, -1.75, u) + 0.2 * k * Math.sin(w + 2.1), lerp(-0.38, -1.0, u)];
    let lEl = -0.55 - 0.3 * Math.max(0, Math.sin(w + 1)), rEl = -0.55 - 0.3 * Math.max(0, Math.sin(w + 3));
    // the wrist vine still has her left arm until she tears it free just before the anchor
    const held = sm(T_EDGE, T_EDGE + 0.1, t) * (1 - sm(T_ANCHOR - 0.35, T_ANCHOR - 0.2, t));
    lSh = [lerp(lSh[0], -3.0 + 0.15 * Math.sin(tq * 15), held), lerp(lSh[1], 0.2, held)]; lEl = lerp(lEl, -0.1, held);
    lSh = [lerp(lSh[0], -2.55, reach), lerp(lSh[1], 0.55, reach)]; lEl = lerp(lEl, -0.35, reach); lEl = lerp(lEl, -1.15, pull);
    lSh = [lerp(lSh[0], -2.95 + 0.1 * Math.sin(w), pop), lerp(lSh[1], 0.45, pop)]; rSh = [lerp(rSh[0], -2.95 + 0.1 * Math.sin(w + 2), pop), lerp(rSh[1], -0.45, pop)]; lEl = lerp(lEl, -0.25, pop); rEl = lerp(rEl, -0.25, pop);
    lSh = [lerp(lSh[0], -2.25, haul), lerp(lSh[1], 0.85, haul)]; rSh = [lerp(rSh[0], -2.25, haul), lerp(rSh[1], -0.85, haul)]; lEl = lerp(lEl, -0.95, haul); rEl = lerp(rEl, -0.95, haul);
    lSh = [lerp(lSh[0], -2.95, yank), lerp(lSh[1], 0.4, yank)]; rSh = [lerp(rSh[0], -2.4, yank), lerp(rSh[1], -1.3, yank)]; lEl = lerp(lEl, -0.2, yank); rEl = lerp(rEl, -0.5, yank);
    rSh = [lerp(rSh[0], -2.3 + 0.35 * Math.sin(tq * 14), tooth), lerp(rSh[1], -0.9, tooth)]; rEl = lerp(rEl, -0.9 + 0.3 * Math.sin(tq * 11), tooth);
    lSh = [lerp(lSh[0], -1.6, bite), lerp(lSh[1], 0.5, bite)]; rSh = [lerp(rSh[0], -1.4, bite), lerp(rSh[1], -0.6, bite)]; lEl = lerp(lEl, -1.5, bite); rEl = lerp(rEl, -1.4, bite);   // the feeler hauls her left wrist up at her face; both hands on it
    lSh = [lerp(lSh[0], -2.9, lunge), lerp(lSh[1], 0.3, lunge)]; rSh = [lerp(rSh[0], -2.9, lunge), lerp(rSh[1], -0.3, lunge)]; lEl = lerp(lEl, -0.15, lunge); rEl = lerp(rEl, -0.15, lunge);
    lSh = [lerp(lSh[0], -3.05, fin), lerp(lSh[1], 0.3, fin)]; rSh = [lerp(rSh[0], -3.05, fin), lerp(rSh[1], -0.3, fin)]; lEl = lerp(lEl, -0.1, fin); rEl = lerp(rEl, -0.1, fin);
    P.lSh = lSh; P.rSh = rSh; P.lEl = lEl; P.rEl = rEl;
    // IK: hands actually land on the lip, the machete, the fang
    const hang = sm(T_HANG - 0.15, T_HANG, t) * (1 - sm(T_POP - 0.02, T_POP + 0.05, t));
    const haulIK = sm(T_DEEP + 0.25, T_HAUL - 0.05, t) * (1 - sm(T_YANK - 0.12, T_YANK, t));
    const toothIK = sm(T_YANK, T_YANK + 0.12, t) * (1 - sm(T_TOOTH, T_TOOTH + 0.06, t));
    const lungeIK = sm(T_LUNGE, T_LUNGE + 0.2, t) * (1 - sm(T_SNAP - 0.12, T_SNAP - 0.02, t));
    const hintOut = (s) => side.clone().multiplyScalar(s * 0.9).addScaledVector(away, 0.4);
    const hangTw = sm(T_HANG - 0.15, T_HANG, t) * (1 - sm(T_POP - 0.02, T_POP + 0.4, t));   // (the twist about the arm lets go slower than the grip: 11 ikBlend)
    if (hangTw > 0) { P.ikL = { p: reach > 0 ? lerp3(GRIP_L, ANCHOR, Math.min(1, reach)) : GRIP_L, w: hang * (1 - held), tw: hangTw * (1 - held), hint: hintOut(-1) }; P.ikR = { p: GRIP_R, w: hang, tw: hangTw, hint: hintOut(1) }; }
    if (haulIK > 0) { P.ikL = { p: GRIP_IN_L, w: haulIK, hint: hintOut(-1) }; P.ikR = { p: GRIP_IN_R, w: haulIK, hint: hintOut(1) }; }
    if (toothIK > 0) P.ikR = { p: TOOTH_PT.clone().add(new V(0, 0.12, 0)), w: toothIK, hint: hintOut(1) };
    if (lungeIK > 0) { P.ikL = { p: GRIP_L, w: lungeIK, hint: hintOut(-1) }; P.ikR = { p: GRIP_R, w: lungeIK, hint: hintOut(1) }; }
    // the hold slips and she gets it back: the hand skids down the inside of the lip, she drops and swings toward it, the other arm takes her
    for (const sl of HER_SLIPS) { const k = slipAt(sl, t); if (k <= 0) continue; const ik = sl[1] > 0 ? P.ikR : P.ikL;
      if (ik && ik.w > 0) ik.p = ik.p.clone().addScaledVector(away, -0.45 * sl[2] * k).add(new V(0, -0.85 * sl[2] * k, 0));
      P.hip.y -= 0.07 * k; P.hip.addScaledVector(side, 0.05 * sl[1] * k); P.roll += 0.12 * sl[1] * k; P.spineZ += 0.1 * sl[1] * k; }
    const kk = afbm(tq * 4.2, 65), kr = afbm(tq * 4.0, 66), pedal = tq * 15 + 3 * afbm(tq * 0.9, 70), pe = 0.25 + 0.75 * burst;      // boots scrabbling on the wall for a hold that is not there
    const hangL = lerp(0.1, -0.3, u) + (0.3 * Math.sin(tq * 9) * (1 - hung) + 0.55 * pe * Math.sin(pedal) * hung) * u, hangR = lerp(0.1, -0.3, u) - (0.3 * Math.sin(tq * 9) * (1 - hung) + 0.55 * pe * Math.sin(pedal + 0.5) * hung) * u;
    P.lHip = lerp(hangL, -0.9 + 0.35 * kk + 0.4 * pe * Math.sin(pedal), deep); P.rHip = lerp(hangR, -0.9 + 0.35 * kr - 0.4 * pe * Math.sin(pedal + 0.4), deep);
    P.lKnee = lerp(0.3 + 0.3 * (1 - hung) * Math.max(0, Math.sin(tq * 9)) + 0.8 * pe * hung * Math.max(0, Math.sin(pedal + 1.2)), 1.2 + 0.35 * Math.max(0, kk) + 0.5 * pe * Math.max(0, Math.sin(pedal + 1.3)), deep);
    P.rKnee = lerp(0.3 + 0.3 * (1 - hung) * Math.max(0, -Math.sin(tq * 9)) + 0.8 * pe * hung * Math.max(0, -Math.sin(pedal + 1.2)), 1.2 + 0.35 * Math.max(0, kr) + 0.5 * pe * Math.max(0, -Math.sin(pedal + 1.3)), deep);
    P.lHip = lerp(P.lHip, -0.5 + 0.25 * Math.sin(tq * 12), lunge); P.rHip = lerp(P.rHip, -0.4 - 0.25 * Math.sin(tq * 12), lunge); P.lKnee = lerp(P.lKnee, 0.8, lunge); P.rKnee = lerp(P.rKnee, 0.9, lunge);
    P.lHip = lerp(P.lHip, -0.3, fin); P.rHip = lerp(P.rHip, -0.2, fin); P.lKnee = lerp(P.lKnee, 0.4, fin); P.rKnee = lerp(P.rKnee, 0.3, fin);
    const heave = pull * (1 - clamp(pop, 0, 1)) + haul * (1 - clamp(yank, 0, 1)), shake = afbm(tq * 21, 71) * Math.max(0, heave);        // arms shaking with the effort of every pull
    P.spine = lerp(0.1 * afbm(tq * 3.4, 72) * k + 0.12 * burst * Math.sin(tq * 6.2 + 1.5 * swing), -0.18, deep) + 0.14 * heave + 0.03 * shake; P.headX = lerp(lerp(-0.7, -0.8, u), -0.95, deep) + 0.3 * heave;
    P.lSh[0] += 0.05 * shake; P.rSh[0] -= 0.05 * shake; P.lEl -= 0.06 * shake; P.rEl += 0.06 * shake;
    P.headX = lerp(P.headX, 0.55, bite * (1 - bitten)); P.headZ = 0.35 * Math.sin(tq * 9) * bite * (1 - bitten) * sm(T_BITEHIT - 0.02, T_BITEHIT, t);   // the bite: head down to her wrist, teeth in the feeler, shaking it like prey
    { const peek = spr(T_POP + 0.14, 0.13, t, 0.62) * (1 - spr(T_DEEP + 0.1, 0.15, t, 0.62)); P.headX = lerp(P.headX, 0.45, peek); P.spineY += 0.25 * peek; P.peek = peek; }   // the root gives: she looks down past her shoulder into what is under her
    P.headX = lerp(P.headX, -1.05, lunge) + 0.25 * gather; P.spine += 0.15 * gather; P.headX = lerp(P.headX, -0.5, fin); P.headY = (0.4 * afbm(tq * 2.3, 69) - 0.3 * swingL2 * hung + 0.7 * (P.peek || 0)) * (1 - fin) * (1 - clamp(lunge, 0, 1));
    P.mouth = lerp(0.7 + 0.3 * Math.sin(tq * 8), 1, pop); P.mouth = lerp(P.mouth, 1, bite); P.mouth = lerp(P.mouth, 0.35, bitten); P.mouth = lerp(P.mouth, 0.9, lunge * 0.5 + fin);
    P.squint = 0.4 * pop * (1 - haul) + 0.9 * sm(T_BITEHIT, T_BITEHIT + 0.05, t) * (1 - bitten) + 0.3 * fin;
    P.flail = 0.8 + 0.2 * deep; P.tailBase = 1.9;
  }
  if (t >= T_IN - 0.4) swallowPose(P, t);                                 // Act IV
  return P;
}
/* orientation helper: point the spine along d (world), face up or face down. char.rotation is YXZ, so local +y = (sin yaw sin pitch, cos pitch, cos yaw sin pitch). */
function orientAlong(P, d, faceUp) { d = d.clone().normalize(); const a = Math.acos(clamp(d.y, -1, 1)); if (faceUp) { P.pitch = -a; P.yaw = Math.atan2(-d.x, -d.z); } else { P.pitch = a; P.yaw = Math.atan2(d.x, d.z); } }
/* her progress down the gullet, in metres from the throat (herM; herS is the arc fraction, 0 at the throat and 1 at the second mouth), in
   stages with no dead beat between them: the throat parts under her and she drops in to the chest; it clamps back on her while her arms
   are still up over its lip, and the first wave catches her there and drives her through; worked down in pulses to the ring; the ring
   clamps and holds her; shoved on; she braces and claws back up a little, then loses it and more; the valve (its ring clamps on her
   shoulders, rides down onto her hips and forces her through the collar); the duct, a lurch on every beat (stalled where she claws at a
   side chamber's lip, then torn away into the folds); the choke (it shuts on her, holds, lets go and drags her on); the last squeeze
   into the cardia. Every stage is written against the T_* constants and the landmarks of 07a (VALVE_M, GUL_POCKETS, CHOKE_M). */
const DUCT_P = 0.8, DUCT_STEP = [0.8, 0.95, 0.8, 0.1, 0.85, 0.45];         // the duct's beats (from T_DUCT + 0.1) and how far each lurches her on
const ductBeatT = (i) => T_DUCT + 0.1 + i * DUCT_P;
function ductLurch(t) { let m = 0; for (let i = 0; i < DUCT_STEP.length; i++) { const tb = ductBeatT(i); if (tb > t) break; m += DUCT_STEP[i] * sm(tb + 0.1, tb + 0.52, t); } return m; }   // held by the clamp a moment, then the lurch
const HER_M = (() => { const M = {}; M.valve = 0.72 + 0.78 + 0.3 + 0.12 + 0.9 - 0.25 + 0.55 + 0.15; M.duct = M.valve + 1.33; M.choke = M.duct + DUCT_STEP.reduce((x, y) => x + y, 0);
  M.cardia = GUL_LEN - 1.35; M.release = M.cardia - M.choke - 0.05; return M; })();
/* round 7, the first slide into a ring: grip-and-slip, not one drop. SL = [[time share, distance share, slide share], ...] per lurch: she
   slides the segment's distance over the first `slide` of its time (smootherstep: no snap in or out) and is caught for the rest; the last
   eases all the way in. slipIn(SL, t0, t) 0..1; slipSpeed(SL, t0, t) 0..1 how fast she is slipping (the lobes part as she slips, catch as
   she stops: thrOpenAt / carOpenAt, 12a); slipCatch(SL, t0, t) 0..1 the lobes clamping just after each lurch stops */
const THR_SLIP = SPH_SLAM ? { T: 2.0, S: [[1, 1, 1]] } : { T: 1.0, S: [[0.28, 0.18, 0.75], [0.3, 0.3, 0.75], [0.42, 0.52, 1]] },   // (sph18 slam: she slips into the ring slowly, one slow sink over 2 s, the clenches dragging her on top of it)
  CAR_SLIP = { T: 2 * ((T_EXIT - 0.15 - T_SPHINCTER) / 9), S: [[0.25, 0.2, 0.75], [0.3, 0.3, 0.75], [0.45, 0.5, 1]] };   // (the cardia's: over the chew's first two pumps, CHEW_D[0] + CHEW_D[1])
function slipIn(L, t0, t) { const u = (t - t0) / L.T; if (u <= 0) return 0; if (u >= 1) return 1; let a = 0, d = 0;
  for (const [ts, ds, sl] of L.S) { if (u < a + ts) { const v = Math.min(1, (u - a) / (ts * sl)); return d + ds * v * v * v * (v * (v * 6 - 15) + 10); } a += ts; d += ds; } return 1; }
function slipSpeed(L, t0, t) { const u = (t - t0) / L.T; if (u <= 0 || u >= 1) return 0; let a = 0;
  for (const [ts, , sl] of L.S) { if (u < a + ts) { const v = (u - a) / (ts * sl); return v >= 1 ? 0 : 16 * v * v * (1 - v) * (1 - v); } a += ts; } return 0; }
function slipCatch(L, t0, t) { const u = (t - t0) / L.T; if (u <= 0 || u >= 1.25) return 0; let a = 0, c = 0;
  for (const [ts, , sl] of L.S) { const e = (a + ts * sl) * L.T, x = (t - t0 - e) / 0.12; if (x > -0.6) c = Math.max(c, Math.exp(-x * x * (x < 0 ? 6 : 1.5))); a += ts; } return c; }
/* round 14 ("gul14h"): herM is herMBase (v35's staged travel, the anchors) plus the rolling rings' push (12a5 gulPush: 0 under classic and
   at every anchor), so a ring passing over her carries her on and she stalls in the slack. Anything the ring timeline itself needs of her
   position reads herMBase (no loop through gulPush). The tremble stays on top */
function herM(t) { const m = herMBase(t); if (m <= 0 || m >= GUL_LEN) return m; const gp = gulPushSafe(t); return clamp(m + (SPH_SLAM && gp !== 0 ? gp * (1 - Math.max(chewEnv("thr", t), chewEnv("car", t))) : gp), 0, GUL_LEN); }   // (sph18 slam: while a sphincter has her it alone moves her: the gullet's rings' push slid her back 4 cm between its clenches)
let _gulReady = false;                                                      // (12a5 sets it: herM is called before its consts exist while chunks load)
const gulPushSafe = (t) => _gulReady && t > T_GULP && t < T_FALL ? gulPush(t) : 0;
/* round 18 r6 ("gul18", 12a5 GUL_PERI): the peristaltic waves' clock and her travel under them. PERI_TC: when each wave's middle crosses her
   hips (the shove's heave is the first; then 4.5-5.5 s apart from a hash; the cardia's last squeeze the last; the relief, slam and choke
   stay their own beats between). Her travel: on the stretches the pumps used to work her down in stick-slip (PERI_CH: chains of anchor
   times, every value at them unchanged), a slow steady slide (a monotone cubic through the anchors, its end slopes the old curve's, so no
   kink where it joins) plus a forward surge of up to PERI_SURGE m as a wave passes her hips, taken back out of the slide over the same
   stretch (smootherstep: zero added at both anchors, and at their slopes). Never backward (the slide outruns the take-back). Pure in t. */
const periHash = (k, s) => { const x = Math.sin(k * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
const PERI_SURGE = 0.15, PERI_SW = 0.7;
/* (r6 review: each of the middle two crosses her whole body inside its section shot: W2 in "The wave (section)" (PERI_BX's 3 s, from
   T_DUCT - PERI_BX - 0.3), landing on her head 0.3 s in and off her feet 0.3 s before the cut; W3 the same in "The folds (section)" from the duct's 5th
   beat. W4 leaves her feet as they reach the cardia (T_SPHINCTER - 0.39) and fades: it hands her over (12a5 gulPeriCardiaT). Head to feet at
   PERI_VR 0.5: -1.1 .. +1.56 s about her hips) */
const PERI_TC = (() => { const a = T_SHOVE + 0.45, b = PERI_BX > 0 ? T_DUCT - 1.9 : clamp(a + 4.5 + periHash(1, 9), T_VALVE + 1.3, T_DUCT - 0.4),
    c = PERI_AX > 0 ? ductBeatT(4) + 1.34 + PERI_FX : clamp(b + 4.5 + periHash(2, 9), T_FOLDS + 0.4, T_RELIEF - 0.6);
  return [a, b, c, PERI_AX > 0 ? T_SPHINCTER - ((() => { try { return localStorage.getItem("snaptrap-gulclamp") !== "off"; } catch (e) { return true; } })() ? 2.45 : 1.95) : T_CARDIA + 1.7]; })();   // (r18 clamp, peri batch 1: under the clamp W4 clears her feet at ~T_SPHINCTER - 0.7 (measured: its squash on her gone by then), before periOn fades it from T_SPHINCTER - 0.45: it no longer drops off her mid-crush)
const PERI_CH = [[T_SQUEEZE, T_SHOVE - 0.05], [T_SLIP + 0.55, T_VALVE], [T_VALVE + 0.8, T_DUCT + 0.1, T_POCKET, T_FOLDS, T_RELIEF, T_SLAM, T_CHOKE, T_CARDIA]];   // (r7 review: on through the slam and the choke to the cardia: their pumps' stick-slip jerked her hips 26 mm a frame at 43.81)
let _periK = null;
function periKnots() { if (_periK) return _periK; const d = (x) => (herMRaw(x + 1e-3) - herMRaw(x - 1e-3)) / 2e-3;
  _periK = PERI_CH.map((X) => { const Y = X.map(herMRaw), n = X.length, D = new Array(n), sc = [];
    for (let i = 0; i < n - 1; i++) sc.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
    for (let i = 0; i < n; i++) { if (i === 0 || i === n - 1) { const s0 = sc[i === 0 ? 0 : n - 2]; D[i] = clamp(d(X[i]), 0, 3 * Math.max(0, s0)); continue; }
      const a = sc[i - 1], b = sc[i]; D[i] = a * b <= 0 ? 0 : 2 / (1 / a + 1 / b); }   // (Fritsch-Carlson: monotone)
    const C = X.slice(0, -1).map((x0, i) => PERI_TC.find((c) => c - 0.5 * PERI_SW > x0 + 0.1 && c + 0.5 * PERI_SW < X[i + 1] - 0.1));
    const S = C.map((c, i) => c === undefined ? 0 : Math.min(PERI_SURGE, 0.3 * Math.max(0, Y[i + 1] - Y[i])));
    return { X, Y, D, S, C }; });
  return _periK; }
let _e20cB = false; const _e20cS = {};
function e20cStep(c) {   // (the step's size: a share of what she travels in the crest's own 3 s without it, so the slide round it never runs backward; none where she is held)
  if (_e20cS[c] !== undefined) return _e20cS[c]; _e20cB = true; const d = herMPeri(c + E20C_BK) - herMPeri(c - E20C_BK); _e20cB = false;
  return _e20cS[c] = clamp(E20C_SHARE * d, 0, E20C_STEP); }
function herMPeri(t) {
  for (const K of periKnots()) { const X = K.X, n = X.length; if (t <= X[0] || t >= X[n - 1]) continue;
    let i = 0; while (t > X[i + 1]) i++; const h = X[i + 1] - X[i], u = (t - X[i]) / h, u2 = u * u, u3 = u2 * u;
    let m = (2 * u3 - 3 * u2 + 1) * K.Y[i] + (u3 - 2 * u2 + u) * h * K.D[i] + (-2 * u3 + 3 * u2) * K.Y[i + 1] + (u3 - u2) * h * K.D[i + 1];
    if (K.S[i] > 0) m += K.S[i] * (sst((t - K.C[i] + 0.5 * PERI_SW) / PERI_SW) - sst(u));   // (the wave passing her hips carries her on; the slide gives it back)
    if (END20 && typeof PERI_VTC !== "undefined") for (const c of PERI_VTC) { if (c - E20C_BK < X[0] || c + E20C_BK > X[n - 1]) continue; const e = t - c; if (e > -E20C_BK && e < E20C_BK && !_e20cB) m += e20cStep(c) * (sst((e + 0.3) / 0.6) - sst((e + E20C_BK) / (2 * E20C_BK))); }   // (end20: each wall-only crest shoves her a step down as it passes her hips; given back over E20C_BK s either side, so every anchor keeps its value)
    return m; }
  return herMRaw(t); }
function herMBase(t) {   // (mob20: memo, 01_core)
  if (!PERF_MEMO) return herMBase0(t);
  const C = herMBase.C || (herMBase.C = tmNew(12)), i = tmI(t, C);
  if (C.k[i] === t) { if (PERF_MEMO_CHK) memoChk("herMBase", t, C.v[i], herMBase0(t)); return C.v[i]; }
  const v = herMBase0(t); C.k[i] = t; C.v[i] = v; return v;
}
/* (r20 clamp18, the parent's ruling) her tremble in the gullet's grip ran on raw scene time: each insert of the opening (OPEN_S) shifted
   its phase against the gullet's anchored motion, so wrack_check read the same anchored window differently with an insert on or off.
   Under snaptrap-gul-steady (12a) it runs on t - OPEN_S, the gullet's clock with the opening's inserts taken out: with no insert identical */
const HER_TRM_ANCH = (() => { try { const g = localStorage.getItem("snaptrap-bold-gul"); return (g === null || !["classic", "bold", "wrack"].includes(g)) && localStorage.getItem("snaptrap-gul-steady") !== "classic"; } catch (e) { return true; } })();   // (= 12a GUL_SOFTSL: GUL_PERI is 12a5's, not yet defined here)
function herMBase0(t) {
  let m = GUL_PERI ? herMPeri(t) : herMRaw(t);
  if (m > 0.04 && m < GUL_LEN - 0.04) { const tp = HER_TRM_ANCH ? t - OPEN_S : t; m += 0.008 * Math.sin(tp * 9) + 0.005 * Math.sin(tp * 23) * pumpGrip(t) * sm(0.05, 0.3, gulSq(t, true)); }   // (r20 clamp18: on the gullet's insert-free clock under gul-steady, HER_TRM_ANCH)   // trembling in the grip, not sliding about
  return clamp(m, 0, GUL_LEN);
}
function herMRaw(t) {
  // stick-slip (PUMP API below): every stretch she is worked down by the walls' pumps advances only in the pumps' surges (ssWarp), held
  // where a ring grips her and slowing to a stop between; the drop through the throat, the shove, the brace and the slip stay single moves
  let m = THR_DROP * slipIn(THR_SLIP, T_GULP + 0.02, gulpW(t)) + thrSteps(t) + 0.12 * ssWarp(T_SQUEEZE + GUL_BEAT, T_SHOVE - 0.1, t)   // the throat's ring chewing at her, then the squeeze: a pump at a time
        + 0.9 * sm(T_SHOVE - 0.05, T_SHOVE + 1.1, t)
        - 0.25 * sm(T_BRACE + 0.1, T_BRACE + 0.95, t) + 0.55 * sm(T_SLIP - 0.05, T_SLIP + 0.5, t) + 0.15 * ssWarp(T_SLIP + 0.5, T_VALVE, t)
        // the valve: held by the shoulders (a hair), driven into the collar to the hips, stuck, then forced through and out
        + 0.06 * sm(T_VALVE, T_VALVE + 0.8, t) + 0.42 * ssWarp(T_VALVE + 0.7, T_VALVE + 1.4, t) + 0.85 * ssWarp(T_VALVE + 1.4, T_DUCT + 0.1, t)
        + ductLurch(t) + reliefM(t)
        + 0.05 * sm(T_CHOKE, T_UNCHOKE, t) + HER_M.release * sm(T_UNCHOKE, T_CARDIA - 0.1, t);   // the choke holds her, then lets go and the wave drags her on to the cardia (one long drag)
  for (let i = 0; i < CARD_D.length; i++) m += SPH_SLAM && i >= 4 ? CARD_D[i] * spsAdv(CHEW_MK, i - 4, t, i < 6) : i === 4 ? (CARD_D[4] + CARD_D[5]) * slipIn(CAR_SLIP, cardPumpT(4), t) : i === 5 ? 0 : CARD_D[i] * ssWarp(cardPumpT(i), cardPumpT(i + 1, true), t);   // (the first of the chew: grip-and-slip onto her feet)   // the last squeeze: a pump per body part (held at the shut mouth until it opens), then the cardia chews her through
  return m;
}
const herS = (t) => herM(t) / GUL_LEN;
/* the gullet's staged peristalsis, one clock for her pose, the walls (12a) and the audio (17): gulSq is how hard the ring round her clamps
   (0..1; in beats while it holds her, at the valve, through the duct, the choke and the last squeeze; a steady grip while she braces), gulDrive
   how hard the ring behind her shoves her on, gulBeat the clamp's own beat (1 on each contraction): a blow, not a swell: it slams in over ~60 ms
   before each beat's mark and lets go over the next ~0.2 s. gulJolt is the impact itself (the first instant of each blow), for her flinch.
   gulClampOff: where the clamp sits on her, metres up the tube from her hips (her shoulders, ~0.42; then it rides down onto her hips) */
const GUL_BEAT = 0.8, GUL_BEAT2 = 0.7;
const THR_P = 0.6, CHEW_N = 9, CHEW_P = (T_EXIT - 0.15 - T_SPHINCTER) / CHEW_N;   // the throat's pumps; the cardia's chew: CHEW_N pumps from T_SPHINCTER - 0.05 to T_EXIT - 0.2 (T_EXIT = T_FALL but under slam: sph18)
// [first mark, period]: each runs until the next starts (-0.1 s); period 0: no marks (the relief's slack: the walls do not pump)
const GUL_SEQ = [[T_SQUEEZE, GUL_BEAT], [T_VALVE, 0.7], ...(PERI_BX > 0 ? [[T_DUCT - PERI_BX - 0.2, 0]] : []), [T_DUCT + 0.1, DUCT_P],   // (r6 peri: no valve beats through PERI_BX's inserted 3 s: the wave works her there)
   [T_RELIEF, 0], [T_SLAM, 0.5], [T_CHOKE, 0.62], [T_CARDIA, GUL_BEAT2], [T_SPHINCTER - 0.05, CHEW_P]];
function gulBeatPh(t) { const M = PUMP_MARKS, i = pumpI(t), L = GUL_PERI ? 0.3 : 0.06;   // seconds from the nearest pump mark (-0.06..): the marks of the PUMP API below
  if (i < 0) return t - M[0] >= -L ? t - M[0] : 1; const nx = i + 1 < M.length ? M[i + 1] : Infinity; return nx - t < L ? t - nx : t - M[i]; }
function periBump(t, sg) { const M = PUMP_MARKS, i = pumpI(t), qa = i < 0 ? -1 : t - M[i], nx = i + 1 < M.length ? M[i + 1] : Infinity;   // (r7 review, peri: a beat's bump from both marks round t, the larger: the one-mark phase switched to the next mark 0.3 s ahead while the last one's fall was still at 0.3 (44.02))
  return Math.max(qa < 0 ? 0 : Math.exp(-(qa / sg) * (qa / sg)), sm(-0.3, 0, t - nx)); }
const gulBeat = (t) => { const q = gulBeatPh(t); return GUL_PERI ? periBump(t, 0.2) : q < 0 ? sm(-0.06, 0, q) : Math.exp(-q / 0.13); };   // (round 18 r6, peri: each beat eases in over 0.15 s, not 60 ms: it folded her legs in a frame, her root 179 m/s2 at 36.90)
const gulJolt = (t) => { const q = gulBeatPh(t); return GUL_PERI ? periBump(t, 0.18) : q < 0 ? sm(-0.04, 0, q) : Math.exp(-q / 0.05); };   // (r7 review, peri: no jitter: each beat a smooth bump, in over 0.3 s and out with no corner at its peak (the exp's kink shook her neck 50-65 mm a frame on every mark))
/* ---------- PUMP API: one clock for the gullet's peristalsis, her stick-slip progress and the walls (seek-safe: pure functions of t) ----------
   PUMP_MARKS        every pump's mark (scene s, ascending): the gulp's pumps through the throat's ring (from T_THROAT + 0.5, every THR_P), then
                     GUL_SEQ's beats (squeeze, valve, duct, choke, cardia); an outgoing beat closer than 0.6 of its period to the next
                     sequence's first mark is dropped, so no pump is a stub. A mark is where the ring round her slams shut (gulBeat's peak).
   pumpX(t)          continuous pump count: an integer at each mark, linear between (monotone)
   pumpQ(t)          phase in the current pump, 0 (the mark) .. 1;  pumpLen(t): that pump's length in s
   pumpGrip(t)       0..1 the ring AT her clamped: slams in over 60 ms before the mark, holds 0.12 s, lets go over 0.22 s (the "stick")
   pumpPush(t)       0..1 the ring BEHIND her contracting: it closes as the grip lets go and rides down behind her through the surge (the "slip")
   pumpPushOff(t)    where that ring is, metres up the tube from her hips (1.45 at the mark, closing to 0.85 behind her hips: above her head)
   ssAdv(q)          her advance within one pump, 0..1: a creep while gripped, a smootherstep surge over q 0.25 .. 0.92, coasting to a stop
   ssWarp(ta, tb, t) 0..1, like sm(ta, tb, t) but only advancing in the pumps' surges; 0 at ta, 1 at tb (put ta / tb on marks)
   ringAt(t, um)     the pump's contraction 0..1 at um metres down the tube: the grip at the clamp (herM - gulClampOff) and the push ring
                     behind her; only while the pumps work her (pumpOn). The travelling background waves and the standing collars are
                     the walls' own (12a gulGoals). herM(t) / herS(t) are her position, gulClampOff(t) where the grip sits on her.
   cardRing(t)       the last squeeze's ring is on her (T_CARDIA .. T_SPHINCTER); cardOff(t) where on her (CARD_OFF: shoulders, chest,
                     waist, hips, thighs, one per pump, riding down her in each surge); CARD_D her advance per pump of it. */
const PUMP_SEQ = [[T_THROAT + 0.5, THR_P]].concat(GUL_SEQ), PUMP_END = T_FALL + 1.0;
const PUMP_MARKS = (() => { const M = []; for (let k = 0; k < PUMP_SEQ.length; k++) { const [m0, P] = PUMP_SEQ[k], nx = k + 1 < PUMP_SEQ.length ? PUMP_SEQ[k + 1][0] : PUMP_END + P;
  if (P > 0) for (let i = 0; nx - (m0 + i * P) > 0.6 * P; i++) M.push(m0 + i * P); } return M; })();
function pumpI(t) { const M = PUMP_MARKS; let lo = 0, hi = M.length - 1; if (t < M[0]) return -1; if (t >= M[hi]) return hi; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (M[md] <= t) lo = md; else hi = md; } return lo; }
function pumpX(t) { const M = PUMP_MARKS, n = M.length, i = pumpI(t);
  if (i < 0) return (t - M[0]) / (M[1] - M[0]); if (i >= n - 1) return n - 1 + (t - M[n - 1]) / (M[n - 1] - M[n - 2]); return i + (t - M[i]) / (M[i + 1] - M[i]); }
const pumpLen = (t) => { const M = PUMP_MARKS, n = M.length, i = clamp(pumpI(t), 0, n - 2); return M[i + 1] - M[i]; };
const pumpQ = (t) => { const x = pumpX(t); return x - Math.floor(x); };
const ssAdv = (q) => { const u = clamp((q - 0.25) / 0.67, 0, 1); return (0.05 * q + u * u * u * (u * (u * 6 - 15) + 10)) / 1.05; };
const pumpG = (t) => { const x = pumpX(t), f = Math.floor(x); return f + ssAdv(x - f); };
function ssWarp(ta, tb, t) { if (t <= ta) return 0; if (t >= tb) return 1; const g0 = pumpG(ta); return clamp((pumpG(t) - g0) / Math.max(1e-6, pumpG(tb) - g0), 0, 1); }
const pumpGrip = (t) => { const q = gulBeatPh(t); return q < 0 ? sm(-0.06, 0, q) : 1 - sm(0.12, 0.34, q); };
const pumpPush = (t) => { const q = pumpQ(t); return sm(0.12, 0.4, q) * (1 - sm(0.72, 1.0, q)); };
const pumpPushOff = (t) => 0.85 + 0.6 * (1 - sm(0, 0.4, pumpQ(t)));
const pumpOn = (t) => sm(T_THROAT + 0.4, T_THROAT + 0.6, t) * (1 - sm(T_SHOVE - 0.2, T_SHOVE, t) * (1 - sm(T_SLIP + 0.4, T_SLIP + 0.7, t))) * (1 - chokeSt(t)) * (1 - reliefSlack(t)) * (1 - sm(T_FALL - 0.2, T_FALL, t));
// CARD_D sums to GUL_LEN - HER_M.cardia (1.35): four pumps on her upper body, then the chew (CHEW_D, CHEW_N pumps through the opening mouth)
// her feet through (the ring on her shins); stuck; slips back up (she hauls on her arms); regripped, her legs dragged in to the thighs; stuck;
// slips back; dragged on onto her hips; forced on through to her waist; clamped there, stuck (her legs dangle in the stomach, she claws
// back up the tube) until it lets her drop (round 5: the last two were crushed on her hips, then forced through)
const CHEW_D = SPH_SLAM ? [0.13, 0.13, 0.14, 0.16, 0.16, 0.16, 0.07, 0.02, 0] : [0.24, 0.02, -0.06, 0.3, 0.02, -0.05, 0.33, 0.15, 0.02];   // (sph18 slam: the same 0.97 m, a little on every clench, at her waist by the seventh; the last three only grind at it: she is stuck there into the exit, spsExitU)
const CARD_OFF = [0.42, 0.3, 0.15, 0.0, -0.25, -0.25], CARD_D = [0.07, 0.09, 0.1, 0.1].concat(CHEW_D);
// the last squeeze's pump windows: four on her upper body, then she is held at the shut mouth (her feet must not pass it) until it opens at
// T_SPHINCTER, and the chew's pumps work her through it and out before T_FALL (so her tail is out of the gullet before it lets go)
const cardPumpT = (i, end) => i < 4 || (i === 4 && end) ? T_CARDIA + i * GUL_BEAT2 : lerp(T_SPHINCTER - 0.05, T_EXIT - 0.2, (i - 4) / CHEW_N);   // (pump i runs cardPumpT(i) .. cardPumpT(i + 1, true))
const cardRing = (t) => sm(T_CARDIA - 0.1, T_CARDIA + 0.1, t) * (1 - sm(T_SPHINCTER - 0.35, T_SPHINCTER + 0.1, t));
const cardOff = (t) => { const g = clamp(pumpG(t) - pumpG(T_CARDIA), 0, CARD_OFF.length - 1), i = Math.min(CARD_OFF.length - 2, Math.floor(g)); return lerp(CARD_OFF[i], CARD_OFF[i + 1], g - i); };
function ringAt(t, um) {
  const on = pumpOn(t); if (on <= 0) return 0;
  const pz = pulseZone(t); if (pz >= 1) return on * pulseRing(t, um);           // (round 9: the pulses are the pump's rings)
  const m = herM(t), mc = m - gulClampOff(t), wq = lerp(0.5, 0.32, Math.max(valveSh(t), valveHip(t), cardRing(t)));
  const g = pumpGrip(t) * Math.exp(-Math.pow((um - mc) / wq, 2)), p = pumpPush(t) * Math.exp(-Math.pow((um - (m - pumpPushOff(t))) / 0.3, 2));
  return on * lerp(Math.max(g, p), pulseRing(t, um), pz);
}
const valveSh = (t) => sm(T_VALVE - 0.1, T_VALVE + 0.08, t) * (1 - sm(T_VALVE + 0.75, T_VALVE + 1.0, t));    // the valve's ring on her shoulders
const valveHip = (t) => sm(T_VALVE + 0.8, T_VALVE + 1.05, t) * (1 - sm(T_VALVE + 1.75, T_VALVE + 2.0, t));   // then on her hips, in the collar
const chokeSt = (t) => sm(T_CHOKE - 0.12, T_CHOKE + 0.1, t) * (1 - sm(T_UNCHOKE - 0.1, T_UNCHOKE + 0.15, t));
/* the choke's long hold: 0..1 while it has all of her and does not let up (no beats, no breath, no movement; the sound drops to her heart) */
const chokeHush = (t) => sm(T_CHOKE + 0.45, T_CHOKE + 0.85, t) * (1 - sm(T_UNCHOKE - 0.4, T_UNCHOKE - 0.05, t));
const cardSh = (t) => sm(T_CARDIA - 0.3, T_CARDIA + 0.15, t) * (1 - sm(T_CARDIA + 2 * GUL_BEAT2 + 0.15, T_CARDIA + 2 * GUL_BEAT2 + 0.45, t));   // her arms pinned: the ring on her shoulders, then her chest
const ductSt = (t) => sm(T_DUCT - 0.15, T_DUCT + 0.2, t) * (1 - sm(T_RELIEF - 0.2, T_RELIEF + 0.2, t));
const gulClampOff = (t) => 0.42 * valveSh(t) * (1 - valveHip(t)) + (t > T_CARDIA - 0.2 && t < T_SPHINCTER + 0.2 ? cardRing(t) * cardOff(t) : 0);
/* ---------- the sphincters chewing her through, and the relief (seek-safe: pure functions of t; one clock with the PUMP API) ----------
   thrSteps(t)     her progress through the throat's ring, metres: THR_D per pump of THR_MK (the throat's pumps, then the squeeze's first)
   throatChew(t)   0..1 how hard the throat's ring is working at her right now: a bite on each pump's grip, harder on the pumps that do not
                   move her, and a second bite (a regrip) half way through those; 0 once she is through
   sphChew(t)      the same for the cardia, from the moment it opens on her feet (T_SPHINCTER) until the rest of her is forced through (T_FALL)
   chewDrag(r, t)  -1..1 the ring's lip dragged along by her (r "thr" / "car"): + as she goes on down the tube, - as she slips back up
   chewEnv(r, t)   0..1 the stage itself (the ring has her)
   reliefSlack(t)  0..1 the labyrinth's walls gone slack (T_RELIEF .. T_SLAM: no pumps, no grip); reliefM(t) her crawl back up the tube
                   and the slam's drive on again (net 0); reliefSt(t) the stage for her pose */
// advance and strain per pump (THR_DROP + the sum is 1.8 m, as it was): it bites under her ribs (her arms free above it, flailing); stuck; she
// heaves herself back up on her arms (she nearly has it); regripped and hauled down to her chest; stuck; slips back up; worked in past her
// shoulders (her arms dragged down into it); lurched through; the squeeze takes her
const THR_DROP = SPH_SLAM ? 0.22 : 0.36, THR_D = SPH_SLAM ? [0.066, 0.066, 0.066, 0.066, 0.066, 0.066, 0.064, 0.55, 0.57] : [0.02, 0.03, -0.06, 0.1, 0.02, -0.04, 0.25, 0.55, 0.57],   // (sph18 slam: the same 0.68 m through the ring, a little on every clench: she sticks and is dragged, never slides back)
  THR_S = [0.7, 1, 0.9, 0.8, 1, 0.9, 0.75, 0.55, 0.3];
const CHEW_S = [0.65, 1, 0.9, 0.6, 1, 0.9, 0.7, 0.85, 1];                   // (CHEW_D, above: feet through, stuck, slips back, legs in, stuck, slips back, onto her hips, forced to her waist, clamped there)
/* the rings force her: SQ_MAX the most her torso is crushed (11_apply_pose); where each ring is down the tube, as her hips' herM when the
   ring is level with her hips (the throat's at the top of the gullet; the cardia's CAR_M short of its end, her pelvis a little past it) */
const SQ_MAX = 0.15, SQ_THR_M = 0.02, SQ_CAR_M = GUL_LEN - CAR_M - 0.02;
/* the ring that has her pulls her into its own line: her trunk along its axis and through its middle (her hips u metres down its axis, u her
   distance past it), SPH_ALIGN of the way, so it can close round her as a round muscle instead of tracing her slant through it. The rings
   are fixed in the world (07a), so this is still a pure function of t */
const SPH_ALIGN = { thr: 0.85, car: 0.85 }, SPH_AX = { thr: new V(0, 1, 0).applyQuaternion(throatRing.quaternion), car: new V(0, 1, 0).applyQuaternion(cardiaRing.quaternion) }, _saV = new V();
function sphAlign(P, t) {
  for (const k of ["thr", "car"]) { const mL = THR_MK[THR_N - 1], w = k === "thr" ? SPH_ALIGN.thr * chewEnv("thr", t) * (1 - sm(mL - 0.05, mL + 0.3, t))   // (the throat lets go as it lurches her through: the tube takes her on)
      : lerp(SPH_ALIGN.car, 1, carWaist(t)) * carHold(t) * sm(CHEW_MK[0], CHEW_MK[2], t); if (w <= 0) continue;   // (the cardia holds her on its axis until it lets her drop at T_FALL)
    const rg = k === "thr" ? throatRing : cardiaRing, ax = SPH_AX[k], u0 = herM(t) - (k === "thr" ? SQ_THR_M : SQ_CAR_M), u = k === "car" ? (SPH_SLAM ? u0 + spsExitU(t) : lerp(u0, CAR_LET, carLet(t))) : u0;   // (as the cardia lets go her weight slips her back to its middle: she drops from there)
    P.hip.lerp(_saV.copy(rg.position).addScaledVector(ax, -u), w);
    const Q = {}; orientAlong(Q, ax, true); P.pitch = lerp(P.pitch, Q.pitch, w); let dy = Q.yaw - P.yaw; dy = ((dy + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; P.yaw += w * dy; }
}
const THR_N = THR_D.length - 1;                                               // the throat's own bites (its marks; the last two of THR_MK are the squeeze's)
const CHEW_STUCK = CHEW_D.map((d, i) => Math.abs(d) < 0.08 ? i : -1).filter((i) => i >= 0), THR_STUCK = THR_D.map((d, i) => Math.abs(d) < 0.08 ? i : -1).filter((i) => i >= 0 && i < THR_N);   // (the pumps that do not move her on: a regrip half way through each)
const THR_MK = (() => { const M = PUMP_MARKS.filter((m) => m >= T_THROAT + 0.45 && m < T_SQUEEZE - 0.05); M.push(T_SQUEEZE, T_SQUEEZE + GUL_BEAT); return M; })();
const CHEW_MK = Array.from({ length: CHEW_N + 1 }, (_, i) => cardPumpT(4 + i, i > 0));
function thrSteps(t) { const M = THR_MK; if (M.length !== THR_D.length + 1) return (1.8 - THR_DROP) * ssWarp(M[0], M[M.length - 1], t);
  let m = 0; for (let i = 0; i < THR_D.length; i++) m += THR_D[i] * (SPH_SLAM && i < THR_N - 1 ? spsAdv(M, i, t, false) : ssWarp(M[i], M[i + 1], t)); return m; }
const chewEnv = (r, t) => r === "thr" ? sm(T_GULP + 0.06, T_GULP + 0.3, gulpW(t)) * (1 - sm(THR_MK[THR_MK.length - 2] - 0.1, THR_MK[THR_MK.length - 2] + 0.3, t))
  : sm(T_SPHINCTER - 0.15, T_SPHINCTER + 0.1, t) * (1 - sm(T_FALL - 0.3, T_FALL, t));
function chewAt(r, t) {
  const env = chewEnv(r, t); if (env <= 0) return 0;
  if (SPH_SLAM) return env * spsL0(r, t);                                  // (sph18: the slam's closure: shut hard on each clench, let up slowly and only a little)
  const M = r === "thr" ? THR_MK : CHEW_MK, D = r === "thr" ? THR_D : CHEW_D, S = r === "thr" ? THR_S : CHEW_S;
  let i = 0; while (i < D.length - 1 && t >= M[i + 1]) i++;
  const q = clamp((t - M[i]) / (M[i + 1] - M[i]), 0, 1), stuck = Math.abs(D[i]) < 0.08 ? 1 : 0;
  const re = stuck * Math.exp(-Math.pow((q - 0.58) / 0.1, 2));           // stuck: it lets go and bites again, half way through the pump
  const ca = r === "thr" ? slipCatch(THR_SLIP, T_GULP + 0.02, gulpW(t)) : slipCatch(CAR_SLIP, CHEW_MK[0], t);   // (round 7: the first slide's catches bite too)
  return env * Math.max(S[i] * Math.max(0.22 + 0.78 * pumpGrip(t), 0.25 + 0.75 * re), 0.9 * ca);
}
const throatChew = (t) => chewAt("thr", t), sphChew = (t) => chewAt("car", t);
const chewDrag = (r, t) => { const e = chewEnv(r, t); return e <= 0 ? 0 : e * clamp((herM(t + 0.04) - herM(t - 0.04)) / 0.08 / 0.9, -1, 1); };
/* ---------- round 18 (sph18), "Grip: slam" (SPH_SLAM, 07d; the user's pick): the sphincters' clench, pure in t ----------
   One clench per mark of THR_MK / CHEW_MK (the throat's last mark is its let-go, the lurch out: no clench). Each closes FAST and HARD
   (SPS.rise s, accelerating into the blow), holds, then lets up SLOWLY and only a little (to 1 - rel, time constant tau: ~30% back off by
   the next clench; it never springs open), and the muscle quivers after the blow (qf Hz, damped over qd s: one or two slow heavy wobbles).
   spsL0(r, t)   the closure 0..1 (with the quiver); chewAt / psGrip / spsSq read it
   spsHit(r, t)  the blow itself (1 at the mark, gone in ~0.3 s): her flinch, head and jolt (chewPose)
   spsWhip(r, t) a damped swing -1..1 after each blow (wf Hz over wd s): her arms and legs whip and settle (spsPose)
   spsQv(r, t)   the quiver alone (07d: the rim's muscle mass shudders)
   spsSq(r, t)   her squash at the ring (12a6's uniform map), peaking at the grip
   spsAdv(M, i, t, creep)  her advance in clench i, 0..1: dragged on by the blow (fastest ~0.15 s after it, then sticking); creep: a slow
                  slip under it as well (the cardia's first two, onto her feet) */
const SPS = { rise: 0.05, riseCar: 0.09, hold: 0.03, rel: 0.4, tau: 0.35, qa: 0.12, qf: 4, qd: 0.14, hit: 0.12, wf: 3.2, wd: 0.16, sq: 0.7, sqw: 0.05, drag: 0.9 };
/* THE EXIT (slam only: EXIT_X, 01_core, inserted at the old drop T_EXIT). Wedged at the waist, her legs and hips hanging into the stomach:
   two more clenches (T_EXIT - 0.2, T_EXIT + 0.5); between them the ring lets up and she hauls herself back up the tube EXIT_HOPE m (she
   might get out), then the next slam drags her down EXIT_DRAG m further. From T_SLIDE the ring relaxes slowly (spsRelax) and she slides out
   of it along its axis over 2 s, in little catches, to her hips EXIT_OUT m past its middle (her head at the lip) when it lets her drop.
   spsExitU(t): her hips' extra distance down its axis (sphAlign); spsExitSt(t): the stuck beat 0..1; spsHope(t): the haul back up */
const EXIT_PAD = Math.max(0, EXIT_X - 3.0), T_HOPE = T_EXIT + EXIT_PAD;   // (sph18d: her haul and the next slam wait EXIT_PAD s, the ring's section on her waist; the locked bulbs shot up to T_EXIT as it was)
const T_SLIDE = T_FALL - 2.0, EXIT_HOPE = 0.07, EXIT_DRAG = 0.11, EXIT_OUT = 0.68;
// (option (b), CSHOT_X > 0: the added pause clenches on, about every 0.55 s like the chew, without moving her: only the haul's slam (index
//  CHEW_N + 1 + CSHOT_N) drags her on)
const CSHOT_N = CSHOT_X > 0 ? Math.max(2, Math.round(CSHOT_X / 0.55)) : 0, CSHOT_MK = Array.from({ length: CSHOT_N }, (_, k) => T_EXIT - 0.2 + (k + 1) * CSHOT_X / CSHOT_N);
const SPS_CAR_MK = SPH_SLAM ? CHEW_MK.slice(0, CHEW_N).concat([T_EXIT - 0.2, ...CSHOT_MK, T_HOPE + 0.5, T_SLIDE]) : CHEW_MK;
const spsN = (r) => r === "thr" ? THR_N - 1 : SPS_CAR_MK.length - 1, spsMk = (r) => r === "thr" ? THR_MK : SPS_CAR_MK;
const spsRelax = (r, t) => r === "car" && SPH_SLAM ? 1 - 0.55 * sm(T_SLIDE - 0.1, T_SLIDE + 1.5, t) : 1;
const spsHope = (t) => SPH_SLAM ? sm(T_HOPE - 0.12, T_HOPE + 0.45, t) * (1 - sm(T_HOPE + 0.48, T_HOPE + 0.62, t)) : 0;
const spsExitSt = (t) => SPH_SLAM ? sm(CHEW_MK[6] + 0.1, CHEW_MK[6] + 0.5, t) * (1 - sm(T_SLIDE + 0.2, T_SLIDE + 0.8, t)) : 0;
function spsExitU(t) { if (!SPH_SLAM || t < T_EXIT - 0.15) return 0;
  return -EXIT_HOPE * sm(T_HOPE - 0.12, T_HOPE + 0.45, t) + (EXIT_HOPE + EXIT_DRAG) * spsAdv(SPS_CAR_MK, CHEW_N + 1 + CSHOT_N, t, false); }
/* the slide (T_SLIDE .. T_FALL): the drop's own geometry (the stomach branch below), slowed to 2 s and held by the ring: from how she hangs
   at T_SLIDE (slideStart, worked out once) her hips sink EXIT_SINK m straight down while her body lies from her hips up through the ring's
   lip (CAR_PIV up the tube), turning upright as she comes out, in three little catches; at T_FALL she hangs under it, her head at the lip,
   and the drop takes her on from there (fallStart reads this pose). The cardia's axis lies nearly flat across the dome's top: along it she
   went into the chamber's wall */
const EXIT_SINK = 0.66;
let SLIDE0 = null;
function slideStart() { if (SLIDE0) return SLIDE0;
  const Q = poseBase(T_SLIDE - 1e-4), F = { hip: Q.hip.clone(), twist: Q.twist || 0 };
  F.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Q.pitch, Q.yaw, Q.roll, "YXZ")).multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), F.twist));
  F.d0 = cardiaRing.position.clone().addScaledVector(SPH_AX.car, CAR_PIV).sub(F.hip); if (F.d0.lengthSq() < 1e-4) F.d0.copy(SPH_AX.car); F.d0.normalize();
  return (SLIDE0 = F); }
const _slq = new THREE.Quaternion(), _slq2 = new THREE.Quaternion(), _sle = new THREE.Euler(), _slv = new V(), _slv2 = new V();
const spsSlideAt = (t) => { const v = clamp((t - T_SLIDE) / (T_FALL - T_SLIDE), 0, 1), w = v - 0.75 * Math.sin(6 * Math.PI * v) / (6 * Math.PI); return w * w * w * (w * (w * 6 - 15) + 10); };
/* sph18b: through the cardia (slam only) her legs kick fore and aft, knees near together: the two hips' pitch kept within LEG_SPL of each
   other (softly: d -> LEG_SPL tanh(d / LEG_SPL)), the knees' bend likewise, so no wide split is seen from any lens */
const LEG_SPL = 0.42, KNEE_SPL = 0.45;
function spsLegs(P, t) { if (!SPH_SLAM || t < T_SPHINCTER - 0.5 || t > T_FALL + 0.4) return;
  const w = sm(T_SPHINCTER - 0.5, T_SPHINCTER, t) * (1 - sm(T_FALL, T_FALL + 0.4, t)), soft = (a, b, L) => { const m = 0.5 * (a + b), d = 0.5 * L * Math.tanh((a - b) / L); return [m + d, m - d]; };
  const [lh, rh] = soft(P.lHip, P.rHip, LEG_SPL), [lk, rk] = soft(P.lKnee, P.rKnee, KNEE_SPL);
  P.lHip = lerp(P.lHip, lh, w); P.rHip = lerp(P.rHip, rh, w); P.lKnee = lerp(P.lKnee, lk, w); P.rKnee = lerp(P.rKnee, rk, w);
  // (sph18 batch 5: hanging from the cardia her kicks swung her thighs up past -1.52 rad (to -1.78 at 53.03, 54.05) and her boots went up
  //  into the gullet's lip, the 16 cm it hangs below the ring: through it by up to 74 mm for 2-4 frames, the soft wall lagging the kick.
  //  A soft floor on the flexion: untouched above SPS_HIPF, never past SPS_HIPF - SPS_HIPL)
  const hf = (h) => h >= SPS_HIPF ? h : SPS_HIPF - SPS_HIPL * Math.tanh((SPS_HIPF - h) / SPS_HIPL); P.lHip = lerp(P.lHip, hf(P.lHip), w); P.rHip = lerp(P.rHip, hf(P.rHip), w);
  // (and on the back swing, from 54.1 (not earlier: the locked face shot 53.9 stays as it was): her thighs swung back with the knees bent past 1.3 rad
  //  (1.48 at 54.45) lifted her boots up behind her through the stomach's wall under the cardia, by up to 29 cm on ps1 (54.35-54.5).
  //  The same soft floor on the knee's bend, never past SPS_KNF + SPS_KNL)
  const wk = w * sm(T_FALL - 2.6, T_FALL - 2.45, t), kf = (k) => k <= SPS_KNF ? k : SPS_KNF + SPS_KNL * Math.tanh((k - SPS_KNF) / SPS_KNL);
  if (wk > 0) { P.lKnee = lerp(P.lKnee, kf(P.lKnee), wk); P.rKnee = lerp(P.rKnee, kf(P.rKnee), wk); } }
const SPS_HIPF = -1.52, SPS_HIPL = 0.06, SPS_KNF = 1.0, SPS_KNL = 0.08;
function spsSlide(P, t) { if (!SPH_SLAM || t <= T_SLIDE || t >= T_FALL) return;
  const F = slideStart(), sl = spsSlideAt(t);
  P.hip.set(F.hip.x, F.hip.y - EXIT_SINK * sl, F.hip.z);
  const dir = _slv.copy(cardiaRing.position).addScaledVector(SPH_AX.car, CAR_PIV).sub(P.hip).normalize().lerp(_slv2.set(0, 1, 0), sm(0.45 * CAR_BODY, CAR_BODY, F.hip.y - P.hip.y)).normalize();
  _slq.setFromUnitVectors(F.d0, dir).multiply(F.q).multiply(_slq2.setFromAxisAngle(_slv2.set(0, 1, 0), -F.twist)); _sle.setFromQuaternion(_slq, "YXZ");
  const yw = P.yaw; P.pitch = _sle.x; P.yaw = yw + wrapA(_sle.y - yw); P.roll = _sle.z; P.twist = F.twist; }
const spsRise = (r) => r === "car" ? SPS.riseCar : SPS.rise;   // (sph18: the cardia's close over ~5 frames, 46.72 jittered on 3; the throat's as in round 18)
function spsI(r, t) { const M = spsMk(r), n = spsN(r), R = spsRise(r); let i = -1; while (i + 1 < n && t >= M[i + 1] - R) i++; return i; }
const spsBase = (s) => 1 - SPS.rel * (1 - Math.exp(-Math.max(0, s - SPS.hold) / SPS.tau));
const spsQ = (s) => s <= 0 ? 0 : (1 - Math.exp(-s / 0.035)) * Math.exp(-s / SPS.qd) * Math.sin(2 * Math.PI * SPS.qf * s);   // (eased in: no step in its speed the frame after the blow)
const spsW = (s) => s <= 0 ? 0 : Math.exp(-s / SPS.wd) * Math.sin(2 * Math.PI * SPS.wf * s);
function spsL0(r, t) { const i = spsI(r, t); if (i < 0) return 0; const M = spsMk(r), s = t - M[i];
  if (s < 0) { const R = spsRise(r), u = (s + R) / R, sp = i > 0 ? M[i] - R - M[i - 1] : 0, Lp = i > 0 ? spsBase(sp) - SPS.qa * spsQ(sp) : 0; return (Lp + (1 - Lp) * u * u) * spsRelax(r, t); }
  return (spsBase(s) - SPS.qa * spsQ(s)) * spsRelax(r, t); }
// (the s since the last blow, for the tails: in a clench's rise, the previous one's)
function spsS(r, t) { const i = spsI(r, t); if (i < 0) return -1; const M = spsMk(r), s = t - M[i]; return s >= 0 ? s : i > 0 ? t - M[i - 1] : -1; }
function spsHit(r, t) { const i = spsI(r, t); if (i < 0) return 0; const M = spsMk(r), s = t - M[i]; return s >= 0 ? Math.exp(-s / SPS.hit) : Math.max(sm(-0.03, 0, s), i > 0 ? Math.exp(-(t - M[i - 1]) / SPS.hit) : 0); }
const spsEnv = (r, t) => chewEnv(r, t) * (r === "thr" ? 1 - sm(T_SQUEEZE - 1.0, T_SQUEEZE - 0.45, t) : 1);   // (the throat: eased off after its last clench, gone as it lets her go (psRel): over 0.26 s its squash leaving her read as a wrap jump of 88 pts)
const spsWhip = (r, t) => spsEnv(r, t) * spsW(spsS(r, t));
const spsQv = (r, t) => spsEnv(r, t) * spsQ(spsS(r, t));
// (her squash takes the blow over ~0.1 s: the closure through a triangular window of +-SPS.sqw s. Her legs squeezed in 3 frames threw the
//  rim on them about, 330 mm/frame reversals at the cardia; the grip itself still slams)
/* r18 sph18 batch 1 (the throat "hovers round her instead of squeezing her"): at the throat her squash held 17-22% of her radius the whole
   time (6 mm more on a slam: no bite to see) and was eased off from 24.35 s, before the ring had let her out. So for the throat, the
   held closure carries less (SPS_TQ.l) and each slam's blow bites hard on top of it (SPS_TQ.h, the blow's own decay slowed by ^SPS_TQ.p)
   up to the squash's full depth (34% of her radius), and it stays on her until the ring lets her go (chewEnv, out by 25.65, as she is
   hauled through). The cardia as before. Her proxy is squashed with her (11b gsqCaps), so the rim the ring closes onto digs in with her */
const SPS_TQ = { l: 0.7, h: 0.6, p: 0.6 };
function spsSq(r, t) { if (!SPH_SLAM) return 0; const th = r === "thr", e = th ? chewEnv(r, t) : spsEnv(r, t); if (e <= 0) return 0; let s = 0, h = 0, w = 0;
  for (let j = -3; j <= 3; j++) { const k = 4 - Math.abs(j), tj = t + j * SPS.sqw / 3; s += k * spsL0(r, tj); if (th) h += k * Math.pow(spsHit(r, tj), SPS_TQ.p); w += k; }
  return th ? e * Math.min(1, SPS_TQ.l * s / w + SPS_TQ.h * h / w) : SPS.sq * e * s / w; }
function spsAdv(M, i, t, creep) { const s = t - M[i], P = M[i + 1] - M[i]; if (s <= 0) return 0; if (s >= P) return 1;
  const u = Math.min(1, s / (SPS.drag * P)), f = 1 - (1 - u) * (1 - u) * (1 - u) * (1 + 3 * u); const v = s / P; return creep ? 0.5 * f + 0.5 * v * v * v * (v * (v * 6 - 15) + 10) : f; }
/* what her pose reads of the ring working at her: the slam's blow (slam), the bite (new / classic) */
/* The ONE smoothing stage for what her head, spine and face read of a ring's hit (throat bites and cardia slams); her arms' whip
   (spsWhip) and the ring are not slowed. The ring's hit lands within a frame (spsHit: 0 to 1 in 0.03 s) and her head went with it:
   40 .. 43 degrees a frame at the throat (open21: 26.55 .. 28.95), 27 .. 30 at the cardia (60.14 .. 64.39).
     end20 on (the parent: one stage, end20's): the read comes on over 0.1 s and lands on the ring's own mark, then falls as spsHit does
     end20 off, EASE21 on (open21's): a four-frame trailing mean
   Not stacked: with end20 on, open21's mean is not applied (nor lab18's chewPoseH, when it lands: guard it with !END20). */
function spsHitP(r, t) {
  if (!END20) return EASE21 ? (spsHit(r, t) + spsHit(r, t - 1 / 60) + spsHit(r, t - 2 / 60) + spsHit(r, t - 3 / 60)) / 4 : spsHit(r, t);
  const M = spsMk(r), n = spsN(r); let k = 0; while (k < n && M[k] <= t) k++;   // (M[k - 1] <= t < M[k]: from the marks themselves, not spsI, whose switch is only the ring's rise ahead: 0.03 s at the throat)
  return Math.max(k > 0 ? Math.exp(-(t - M[k - 1]) / SPS.hit) : 0, k < n ? sm(-0.1, 0, t - M[k]) : 0); }
const chewPose = (r, t) => SPH_SLAM ? chewEnv(r, t) * (0.3 + 0.7 * spsHitP(r, t)) : chewAt(r, t);
/* lab19 (r21 parent): her head takes a slam's blow as a ~0.1 s shove (8 taps over 0.105 s). spsHit rises in 30 ms and threw her head 25-40 deg in a frame at every bite (throat, cardia) */
const chewPoseH = (r, t, p = 1) => { if (!LAB19 || END20) return Math.pow(chewPose(r, t), p); let a = 0; for (let k = 0; k < 8; k++) a += Math.pow(chewPose(r, t - 0.015 * k), p) / 8; return a; };
/* the blow carries through her: head snapped down, back curled, breath driven out; arms and legs whip and settle (spsWhip). Pure in t */
function spsPose(P, t, tn) {
  if (!SPH_SLAM || escapeAt !== null) return;
  for (const r of ["thr", "car"]) { const e = spsEnv(r, t); if (e <= 0) continue; const h = e * spsHitP(r, t), w = spsWhip(r, t);
    P.headX += 0.3 * h; P.spine += 0.14 * h; P.squint = Math.max(P.squint, 0.95 * h); P.mouth = lerp(P.mouth, 0.55, 0.6 * h);
    // (the limbs IN the ring do not whip: the throat has her ribs, arms free above and legs below; the cardia has her legs and hips, so
    //  there only her arms whip: her legs jerking in the ring dragged the rim with them)
    const wa = w, wl = r === "thr" ? w : 0.25 * w;
    P.lSh = [P.lSh[0] + 0.32 * wa, P.lSh[1] + 0.18 * wa]; P.rSh = [P.rSh[0] + 0.32 * wa, P.rSh[1] - 0.18 * wa]; P.lEl -= 0.38 * wa; P.rEl -= 0.38 * wa;
    P.lHip -= 0.26 * wl; P.rHip -= 0.22 * wl; P.lKnee += 0.3 * wl; P.rKnee += 0.26 * wl; P.roll += 0.03 * wl; }
  // the exit: stuck, her legs kick at nothing and her tail lashes; the haul back up: arms heaving, face up, teeth gritted (effort); sliding
  // out, her arms dragged up behind her through the ring, legs hanging. Fear and effort only
  const st = spsExitSt(t), ho = spsHope(t), sl = SPH_SLAM ? sm(T_SLIDE, T_SLIDE + 0.6, t) * (t < T_FALL ? 1 : 0) : 0;
  if (st > 0) { const k1 = Math.sin(t * 8.3 + 1.3 * Math.sin(t * 2.1)), k2 = Math.sin(t * 7.1 + 2.0);
    P.lHip += 0.32 * st * k1; P.rHip -= 0.3 * st * k2; P.lKnee += 0.45 * st * Math.max(0, k1); P.rKnee += 0.45 * st * Math.max(0, -k2); P.flail = Math.max(P.flail || 0, 0.9 * st); }
  if (ho > 0) { const hv = Math.sin(Math.PI * clamp((t - T_HOPE + 0.12) / 0.57, 0, 1));
    P.lEl = lerp(P.lEl, -1.3 + 0.9 * hv, ho); P.rEl = lerp(P.rEl, -1.2 + 0.9 * hv, ho); P.spine = lerp(P.spine, -0.12, ho); P.headX = lerp(P.headX, -0.35, ho);
    P.mouth = Math.max(P.mouth, 0.45 * ho); P.squint = Math.max(P.squint, 0.85 * ho); }
  if (sl > 0) { P.lEl = lerp(P.lEl, -0.25, 0.6 * sl); P.rEl = lerp(P.rEl, -0.25, 0.6 * sl); P.lHip = lerp(P.lHip, 0.1, 0.5 * sl); P.rHip = lerp(P.rHip, 0.05, 0.5 * sl); P.lKnee = lerp(P.lKnee, 0.35, 0.5 * sl); P.rKnee = lerp(P.rKnee, 0.5, 0.5 * sl);
    P.mouth = Math.max(P.mouth, 0.6 * sl); P.squint = Math.max(P.squint, 0.5 * sl); P.flail = Math.max(P.flail || 0, 0.5 * sl); }
}
/* sph18e (slam only): as a ring closes on her it forces her compact, the way gul18's wrack does in the gullet, so the rim closes round her
   body and never dents or bulges round a limb. The throat (it has her shoulders and head, her arms over her head): her arms forced together
   and straight up the tube against her head. The cardia (her hips and thighs, then her waist): her legs pressed together at the hips (their
   kick together kept: it is the split that goes) and her tail laid down along her legs. Weighted by the ring's hold (spsEnv), off as it
   lets her go. Pure in t */
function spsCompact(P, t) { if (!SPH_SLAM || escapeAt !== null) return;
  const wt = spsEnv("thr", t);
  const wl = Math.max(wt, chewEnv("thr", t) > 0 || (t > T_SQUEEZE - 1.2 && t < T_SQUEEZE) ? sm(T_SQUEEZE - 1.2, T_SQUEEZE - 0.9, t) * (1 - sm(T_SQUEEZE - 0.2, T_SQUEEZE - 0.05, t)) : 0);   // (the throat hugs her legs and feet out through it too: pressed together till she is through)
  if (wt > 0) for (const [k, e, c, sg] of [["lSh", "lEl", "clawL", 1], ["rSh", "rEl", "clawR", -1]]) { const a = P[k], w = 0.9 * wt * sm(-1.1, -1.7, a[0]);   // (held on past the hold, as her hands go through last, the rim stood further off them: measured, 25.1)
    if (w > 0) { P[k] = [lerp(a[0], -2.95, w), lerp(a[1], sg * 0.06, w)]; P[e] = lerp(P[e], -0.06, w); P[c] = (P[c] || 0) * (1 - 0.6 * w); } }
  if (wl > 0) { const mh = 0.5 * (P.lHip + P.rHip), d = 0.5 * (P.lHip - P.rHip) * (1 - 0.9 * wl); P.lHip = mh + d; P.rHip = mh - d;
    const mk = 0.5 * (P.lKnee + P.rKnee), dk = 0.5 * (P.lKnee - P.rKnee) * (1 - 0.8 * wl); P.lKnee = mk + dk; P.rKnee = mk - dk; P.tailBase = lerp(P.tailBase, 0.3, 0.9 * wl); }
  const wc = spsEnv("car", t) * (1 - sm(T_FALL - 0.3, T_FALL, t));
  if (wc > 0) { const mh = 0.5 * (P.lHip + P.rHip), d = 0.5 * (P.lHip - P.rHip) * (1 - 0.9 * wc); P.lHip = mh + d; P.rHip = mh - d;
    const mk = 0.5 * (P.lKnee + P.rKnee), dk = 0.5 * (P.lKnee - P.rKnee) * (1 - 0.6 * wc); P.lKnee = mk + dk; P.rKnee = mk - dk;
    P.tailBase = lerp(P.tailBase, 0.3, 0.9 * wc); } }   // (not her flail: it also swings her braids, and damping it put one through the gullet wall, PS1 51.65)
if (window.__sph) window.__sph.slamApi = { SPS, spsL0, spsHit, spsWhip, spsQv, spsSq, spsEnv, chewPose, spsN };   // (tools: sph18 measurements)
/* round 5, the cardia: carHold the stage held right up to the drop (chewEnv fades its bites out over the last 0.3 s; her pose must not);
   carWaist the ring forced on to her waist and clamped there (pump CHEW_N - 2 on); corkAt the corkscrew: it wrenches her round its axis a
   little on every bite (CHEW_S of the way), CORK (half a turn) in all, so she goes in on her back and hangs from it on her belly (the drop
   is then nearly a straight fall into the landing, not a flip) */
const CORK = Math.PI, CAR_LET = 0.03, CAR_BODY = 0.72, CAR_PIV = 0.3;     // (CAR_LET: where her hips are, past the ring's middle, when it lets her drop; CAR_BODY her hips to her head, for the slide out of it; CAR_PIV: up the tube from the ring's middle, the point her body slides out past)
const carLet = (t) => sm(T_FALL - 0.28, T_FALL - 0.03, t);
const carHold = (t) => sm(T_SPHINCTER - 0.15, T_SPHINCTER + 0.1, t) * (t < T_FALL ? 1 : 0);
const carWaist = (t) => sm(CHEW_MK[CHEW_N - 2] + 0.15, CHEW_MK[CHEW_N - 2] + 0.45, t) * carHold(t);
const CORK_W = CHEW_S.slice(0, CHEW_N).reduce((a, b) => a + b, 0);
function corkAt(t) { if (t < CHEW_MK[0]) return 0; let s = 0; for (let i = 0; i < CHEW_N; i++) s += CHEW_S[i] * sm(CHEW_MK[i] + 0.1, CHEW_MK[i] + 0.42, t); return CORK * s / CORK_W; }
const reliefSlack = (t) => sm(T_RELIEF - 0.1, T_RELIEF + 0.35, t) * (1 - sm(T_SLAM - 0.08, T_SLAM, t));
const reliefSt = (t) => sm(T_RELIEF - 0.1, T_RELIEF + 0.25, t) * (1 - sm(T_SLAM + 0.05, T_SLAM + 0.3, t));
const RELIEF_BACK = 0.2;                                                    // how far she gets back up the tube (m), hand over hand, three pulls
function reliefM(t) { if (t < T_RELIEF) return 0; const u = sm(T_RELIEF + 0.75, T_SLAM0 - 0.12, t), st = u - 0.9 * Math.sin(6 * Math.PI * u) / (6 * Math.PI);
  return -RELIEF_BACK * st + (GSF_X > 0 ? 0.05 * sm(GSF_T + 0.02, GSF_T + 0.3, t) : 0) + RELIEF_BACK * yank(T_SLAM - 0.03, 0.3, t); }   // (driven on down the tube by the slam: most of it in the first 0.1 s)
/* round 7, THE SLAM (end of the false relief): the ring behind her and the walls round her smash onto her. slamSt 0..1: an accelerating
   attack over SLAM_IN (fastest on the impact, T_SLAM, which the thud, the black cut and the hit-stop land on), a grinding hold, then it
   eases into the choke (which takes over the clamp). slamHit the impact itself (her flinch); slamGrind a -1..1 shudder in the hold (the
   muscle grinding on her, fading); slamRip(t, d) the shock running out along the tube both ways from her, d metres from her (0..1).
   gulSq / gulWrap / 12a gulGoals and her pose (gulletStages) all read these. */
const SLAM_IN = 0.1, SLAM_HOLD = 0.5, SLAM_V = 3.6;
const slamSt = (t) => { if (GUL_PERI) return sm(T_SLAM - 0.35, T_SLAM, t) * (1 - sm(T_SLAM + SLAM_HOLD, T_SLAM + SLAM_HOLD + 0.35, t));   // (r7 review, peri: eased in over 0.35 s: the 0.1 s u^2, cornered where it reached 1, snapped her head 18 mm a frame)
  if (t <= T_SLAM - SLAM_IN || t >= T_SLAM + SLAM_HOLD + 0.35) return 0; const u = clamp((t - T_SLAM + SLAM_IN) / SLAM_IN, 0, 1);
  return u * u * (1 - sm(T_SLAM + SLAM_HOLD, T_SLAM + SLAM_HOLD + 0.35, t)); };
/* round 18 r6 (peri, 12a6): how hard the slam's and the choke's holds squash her: the choke's lets her go over 0.85 s (the wall springs off at once, her body comes back slower) */
const periHoldSq = (t) => Math.max(slamSt(t), sm(T_CHOKE - 0.12, T_CHOKE + 0.1, t) * (1 - sm(T_UNCHOKE - 0.1, T_UNCHOKE + 0.75, t)));
const slamHit = (t) => GUL_PERI ? (t < T_SLAM ? sm(T_SLAM - 0.25, T_SLAM, t) : Math.exp(-((t - T_SLAM) / 0.2) * ((t - T_SLAM) / 0.2))) : t < T_SLAM - 0.02 ? 0 : sm(T_SLAM - 0.02, T_SLAM, t) * Math.exp(-Math.max(0, t - T_SLAM) / 0.09);   // (r7 review, peri: a smooth blow: the 20 ms rise threw her head 60 mm in a frame)
const slamGrind = (t) => { if (t < T_SLAM || t > T_SLAM + SLAM_HOLD + 0.35) return 0; const d = t - T_SLAM;
  return Math.exp(-d / 0.16) * Math.sin(2 * Math.PI * 9 * d) + 0.35 * sm(0.05, 0.2, d) * (1 - sm(SLAM_HOLD, SLAM_HOLD + 0.35, d)) * Math.sin(2 * Math.PI * 2.6 * d + 1.3 * Math.sin(2 * Math.PI * 0.9 * d)); };
const slamRip = (t, d) => { if (t < T_SLAM) return 0; const e = t - T_SLAM, f = Math.abs(d) - SLAM_V * e; if (e > 0.9) return 0;
  return Math.exp(-e / 0.3) * (Math.exp(-((f / 0.2) ** 2)) - 0.45 * Math.exp(-(((f + 0.55) / 0.22) ** 2))); };   // (a crest, then a weaker trough behind it)
function gulSq(t, raw) {   // (mob20: memo, 01_core; one table for each of raw / not)
  if (!PERF_MEMO) return gulSq0(t, raw);
  const C = raw ? gulSq.C1 || (gulSq.C1 = tmNew(12)) : gulSq.C0 || (gulSq.C0 = tmNew(12)), i = tmI(t, C);
  if (C.k[i] === t) { if (PERF_MEMO_CHK) memoChk(raw ? "gulSq raw" : "gulSq", t, C.v[i], gulSq0(t, raw));
    if (!raw && GUL_PERI && !(t < T_SQUEEZE - 0.15 || t > T_SPHINCTER + 0.15)) periPinQ(t);   // (what a fresh run leaves behind: the pin weights and the wave's rings at t, which callers read after it)
    return C.v[i]; }
  const v = gulSq0(t, raw); C.k[i] = t; C.v[i] = v; return v;
}
function gulSq0(t, raw) {   // (raw: the pump's own grip, for herM's tremble, which periPinQ reads back)
  if (t < T_SQUEEZE - 0.15 || t > T_SPHINCTER + 0.15) return 0;
  const hold = sm(T_SQUEEZE - 0.1, T_SQUEEZE + 0.1, t) * (1 - sm(T_SHOVE - 0.15, T_SHOVE + 0.25, t)), fin = sm(T_CARDIA - 0.1, T_CARDIA + 0.3, t) * (1 - sm(T_SPHINCTER - 0.35, T_SPHINCTER + 0.1, t));
  const grip = 0.35 * sm(T_BRACE - 0.1, T_BRACE + 0.4, t) * (1 - sm(T_SLIP - 0.15, T_SLIP + 0.05, t)), b = gulBeat(t);
  const valve = Math.max(valveSh(t), valveHip(t)), duct = ductSt(t), ch = chokeSt(t);
  const g = GUL_PERI && !raw ? periPinQ(t).c : pumpGrip(t);                      // the grip of each pump (it holds her, then lets go for the surge) (round 18 r6, peri: the wave on her, eased: the pump's 60 ms stick folded her legs in a frame)
  return Math.max(hold * (0.45 + 0.2 * b + 0.35 * g), fin * (0.4 + 0.25 * b + 0.35 * g), grip, valve * (0.65 + 0.15 * b + 0.2 * g), duct * (0.2 + 0.6 * b), ch * lerp(0.85 + 0.15 * b, 1, chokeHush(t)), slamSt(t) * (0.94 + 0.06 * slamGrind(t)));
}
const gulDrive = (t) => { let d = pulse(T_SHOVE - 0.05, 0.9, t) + 0.8 * pulse(T_SLIP - 0.05, 0.7, t) + 0.9 * pulse(T_VALVE + 1.7, 0.7, t) + 0.9 * pulse(T_UNCHOKE, 0.8, t) + 1.1 * pulse(T_SLAM - 0.04, 0.6, t);
  for (let i = 0; i < DUCT_STEP.length; i++) d += 0.8 * Math.min(1, DUCT_STEP[i] * 1.2) * pulse(ductBeatT(i) - 0.04, 0.5, t);
  return d + 0.7 * pumpPush(t) * pumpOn(t) * (1 - ductSt(t)); };
/* ---------- round 9 (session "pulse9"): HIT-AND-LINGER PULSES. The "Pulses" button (localStorage snaptrap-pulse = "steady" for the
   round-8 behaviour, anything else = "hit", the default; then a reload). Between pulses the gullet's wall relaxes to tonic (PULSE_TON off
   her: wet, breathing, not clamped). On each pump that works her (the squeeze, the valve, the duct, the drag after the choke, the last
   squeeze; not the throat's or the cardia's chew, the choke, the relief or the slam, which stay as they were) a ring comes down the tube
   at her (PULSE_V), HITS (clamps onto her over the 0.1 s before the pump's mark), LINGERS (a grinding hold of PULSE_L s that rolls slowly
   down her, shoulders to hips), rolls on past her and lets her breathe. Strength varies pump to pump (light / normal / hard); a hard one
   clenches one side harder and shoves her across the tube into the far wall (D, 8-12 cm; the far wall gives round her: the clamp), and
   she drifts back as it lets go. The pump clock (marks, herM's stick-slip) is unchanged: a hit lands on each mark. Pure in t.
     pulseZone(t)     0..1 the pulses are in charge (0 in steady mode)
     pulseAt(t)       { e: the clamp 0..1 of the ring on her (0 while it is still coming down the tube), a: the ring's own contraction
                      (approach included), s: strength, off: the ring's middle, metres up the tube from her hips, sx / sy: her shove (m)
                      across the tube (gulletUp x tangent) / up it (gulletUp), x: s since the mark, hard: 0..1 a hard hit in progress }
     pulseRing(t, um) the ring's contraction 0..1 at um metres down the tube (a x s under its gaussian, PULSE_W) */
const PULSE_HIT = (() => { try { return localStorage.getItem("snaptrap-pulse") !== "steady"; } catch (e) { return true; } })();
const PULSE_ROOM = 0.15, PULSE_TON = 0.022, PULSE_V = 1.8, PULSE_W = 0.3, PULSE_IN = 0.1, PULSE_OUT = 0.26, PULSE_BACK = 0.6;
let PULSE_LIST = null;
function pulseList() {
  if (PULSE_LIST) return PULSE_LIST; const L = [], fr = (x) => x - Math.floor(x), hs = (n, k) => fr(Math.sin(n * 12.9898 + k * 78.233) * 43758.5453);
  const M = PUMP_MARKS;
  for (let i = 0; i < M.length; i++) { const m = M[i]; if (m < T_SQUEEZE - 0.05 || m > T_SPHINCTER - 0.4) continue;
    if (m > T_SLAM - 0.3 && m < T_UNCHOKE + 0.1) continue; if (pumpOn(m) < 0.5 || pumpOn(m - 0.12) < 0.3) continue;
    // every other pump is a hit (a pulse every ~1.4-1.6 s: it hits, lingers ~0.4-0.7 s, rolls on and she breathes for ~0.5 s); the
    // pumps between are a light ripple (a twitch of the wall as she slides). Every third hit is a hard one; strengths vary hit to hit
    const n = L.length, h1 = hs(n, 1), h2 = hs(n, 2), h3 = hs(n, 3), len = i + 1 < M.length ? M[i + 1] - m : 0.8, k = n >> 1, major = n % 2 === 0;
    const hard = major && (k % 3 === 1 || hs(k, 4) > 0.85) ? 1 : 0;
    const s = !major ? 0.3 + 0.1 * h1 : hard ? 1 : 0.68 + 0.2 * h2, Lg = major ? 0.42 + 0.2 * h2 + 0.08 * hard : 0.14;
    const side = k % 2 === 0 ? 1 : -1, ph = side * (Math.PI / 2) + 0.6 * (h3 - 0.5);   // (across the tube, one side then the other)
    const D = hard ? 0.085 + 0.03 * h3 : major ? 0.02 + 0.012 * h3 : 0;   // (asked: 5-12 cm; pulsePose takes less of it where she already lies off the centre line that way)
    L.push({ M: m, L: Lg, s, hard, ph, D }); }
  return (PULSE_LIST = L);
}
const pulseZone = (t) => PULSE_HIT ? sm(T_SQUEEZE - 0.6, T_SQUEEZE - 0.1, t) * (1 - sm(T_SPHINCTER - 0.3, T_SPHINCTER + 0.1, t)) * (1 - slamSt(t)) * (1 - chokeSt(t)) * (1 - reliefSlack(t)) : 0;   // (not in the relief: the walls are slack there anyway)
const PULSE_R = { t: null, e: 0, a: 0, s: 0, off: 0, sx: 0, sy: 0, x: 0, hard: 0 };
function pulseAt(t) {
  const R = PULSE_R; if (R.t === t) return R; R.t = t; R.e = 0; R.a = 0; R.s = 0; R.off = 0.6; R.sx = 0; R.sy = 0; R.x = 9; R.hard = 0; R.eS = 0; R.hS = 0;
  if (!PULSE_HIT || t < T_SQUEEZE - 0.8 || t > T_SPHINCTER + 0.8) return R;
  const L = pulseList();
  for (const h of L) { const x = t - h.M; if (x < -0.5 || x > h.L + PULSE_OUT + PULSE_BACK) continue;
    let a, e, off;
    if (x < -PULSE_IN) { const u = sst((x + 0.5) / (0.5 - PULSE_IN - 0.05)); a = 0.65 * u; e = 0; off = 0.6 + PULSE_V * (-PULSE_IN - x); }   // coming down the tube at her
    else if (x < 0) { const u = sst((x + PULSE_IN) / PULSE_IN); a = lerp(0.65, 1, u); e = u; off = 0.6; }                     // it hits: slams onto her
    else if (x < h.L) { const u = x / h.L; a = e = 1 - 0.1 * sst(u) + 0.05 * Math.sin(2 * Math.PI * 7 * x) * (1 - u); off = 0.6 - 0.7 * u; }   // lingers, grinding, rolling down her
    else { const u = sst((x - h.L) / PULSE_OUT); a = e = (1 - u) * 0.9; off = -0.1 - 1.4 * (x - h.L); }                    // rolls on past and lets go
    const sh = h.D > 0 ? sst((x + 0.08) / 0.3) * (x < h.L ? 1 : 1 - sst((x - h.L) / (PULSE_OUT + PULSE_BACK))) : 0;   // the shove, and her drift back
    R.sx += h.D * sh * Math.sin(h.ph); R.sy += h.D * sh * Math.cos(h.ph);
    if (a * h.s > R.a * R.s) { R.a = a; R.e = e; R.s = h.s; R.off = off; R.x = x; }
    if (h.hard) R.hard = Math.max(R.hard, e);
    if (GUL_PERI) { const eS = (x < 0 ? sm(-0.3, 0, x) : x < h.L ? 1 - 0.1 * sst(x / h.L) : 0.9 * (1 - sst((x - h.L) / PULSE_OUT))) * h.s, hS = (x < 0 ? sm(-0.25, 0, x) : Math.exp(-(x / 0.14) * (x / 0.14))) * eS;   // (r7 review, peri: her pose reads a smooth envelope: in over 0.3 s, no 7 Hz grind, the max over the pulses (not the strongest one's own, which switched): it snapped her head 20 mm a frame)
      if (eS > R.eS) R.eS = eS; if (hS > R.hS) R.hS = hS; } }
  const z = pulseZone(t); R.eS *= z; R.hS *= z; R.e *= z; R.a *= z; R.sx *= z; R.sy *= z; R.hard *= z; return R;
}
function pulseRing(t, um) { const R = pulseAt(t); if (R.a <= 0) return 0; const d = (um - (herM(t) - R.off)) / PULSE_W; return R.a * R.s * Math.exp(-d * d); }
const gulletUp = (s) => { const tn = gulletCurve.getTangentAt(clamp(s, 0, 1)); const u = new V(0, 1, 0).addScaledVector(tn, -tn.y); return u.lengthSq() < 1e-4 ? away.clone() : u.normalize(); };
/* the new stretch of the swallow on top of the gullet's fight (swallowPose calls it last, so it overrides what it needs):
     throat  the throat clamps on her chest with her arms still up over its lip, clawing; the first wave drives her through and drags them down
     valve   its ring clamps on her shoulders (arms pinned to her sides, head driven down, legs kicking), rides down onto her hips (legs forced
             together and folded up), then she is forced through the collar: arms dragged up over her head behind her, chin on her chest
     duct    dragged on a lurch every beat, limbs trailing up the tube, knocked about by each contraction, clawing at the walls between them
     pocket  her shoulders come past a side chamber: she flings an arm into its mouth and hangs on, her head round to it; torn away on the beat
     folds   inched through hanging folds of lining: an arm up over her face, flinching from the burn
     choke   it shuts on her completely: folded small, arms crushed in, shaking; it lets go and she gasps as it drags her on
     cardia  the last squeeze takes her shoulders first: arms pinned to her sides, head down; then the hips (the gullet's own last stage) */
/* (round 16 bold gulp) her struggle cycle in the throat's collar: beats [lSh pitch, lSh out, lEl, rSh pitch, rSh out, rEl, headX, mouth, spine, kick] */
const BG_BEATS = [[-2.45, 0.8, -1.55, -2.45, -0.8, -1.55, 0.2, 0.3, 0.12, 0.3],   // brace: elbows bent hard, forearms jammed on the lip over her head, chin down
  [-2.75, 0.6, -0.3, -2.75, -0.6, -0.3, -0.7, 0.75, -0.12, 0.55],                     // push: arms driven straight against it, head back
  [-3.0, 0.3, -0.15, -2.35, -0.75, -1.65, -0.9, 0.9, -0.05, 0.6],                     // claw up: left hand high, right pulled down to her face
  [-2.35, 0.75, -1.65, -3.0, -0.3, -0.15, -0.95, 0.9, -0.05, 0.7],                    // right hand high
  [-2.6, 0.95, -0.9, -2.6, -0.95, -0.9, -1.0, 1.0, -0.15, 1.0]];                      // kick and gasp: arms thrown wide up the funnel
// (her arms stay in the cone over her head: herContain swings anything held out to the sides back in, against the collar and the funnel)
const _bgB = new Array(10), STUCK_HEAD = -0.9, STUCK_LEN = 0.6;
function bgStruggle(P, t, w, bite, biteH = bite) {
  if (!(w > 0)) return; const tq = openPh(t);   // (open21: her idle motion on the film's clock without the opening's inserts, 01_core)
  const ph = (t - T_THROAT) / 0.34 + 0.6 * afbm(tq * 0.45, 141), k = Math.floor(ph), f = ph - k, e = f * f * (3 - 2 * f), n = BG_BEATS.length;
  const A = BG_BEATS[((k % n) + n) % n], B = BG_BEATS[(((k + 1) % n) + n) % n], tr = 0.06 * Math.sin(tq * 23), tr2 = 0.06 * Math.sin(tq * 19 + 1);
  for (let i = 0; i < 10; i++) _bgB[i] = A[i] + (B[i] - A[i]) * e;
  for (let i = 0; i < 9; i++) _bgB[i] += (BG_BEATS[0][i] - _bgB[i]) * 0.5 * (i === 6 ? biteH : bite);   // (biteH, lab19: her head takes the blow eased over ~0.1 s)                   // a hard bite of the collar throws her toward the brace
  P.lSh = [lerp(P.lSh[0], _bgB[0] + tr, w), lerp(P.lSh[1], _bgB[1], w)]; P.rSh = [lerp(P.rSh[0], _bgB[3] + tr2, w), lerp(P.rSh[1], _bgB[4], w)];
  P.lEl = lerp(P.lEl, _bgB[2] - 0.08 * Math.abs(tr2), w); P.rEl = lerp(P.rEl, _bgB[5] - 0.08 * Math.abs(tr), w);
  P.headX = lerp(P.headX, _bgB[6], w); P.mouth = lerp(P.mouth, _bgB[7], w); P.spine = lerp(P.spine, _bgB[8], w); P.headY += 0.25 * afbm(tq * 1.6, 142) * w;
  if (STUCK22) { const a0 = T_THROAT + 0.5 + THR_P - 0.02, hw = sm(a0 - 0.16, a0 + 0.02, t) * (1 - sm(a0 + STUCK_LEN, a0 + STUCK_LEN + 0.2, t)) * w;   // (open22, "Stuck in the throat (her face)": for that shot her head is up and back, face strained to the lens, mouth wide; the brace beat and the bite no longer drop her chin in it)
    P.headX = lerp(P.headX, STUCK_HEAD - 0.06 * Math.sin((t - a0) / STUCK_LEN * Math.PI), hw); P.headY *= 1 - 0.6 * hw; P.mouth = lerp(P.mouth, Math.max(P.mouth, 0.85), hw); }
  const kk = Math.sin(tq * 15 + 2 * afbm(tq, 143)), ka = 0.5 * _bgB[9] * w;                   // the kick beat throws her legs hardest
  P.lHip += ka * kk; P.rHip -= ka * kk; P.lKnee += 0.6 * ka * Math.max(0, kk); P.rKnee += 0.6 * ka * Math.max(0, -kk);
}
/* end20 (round 21, the parent: "gullet waves are the user's top complaint"): her body gives under every wall-only crest (clamp18's PERI_VTC,
   12a: the crests between the four waves; the four have their own crush). The crest runs head to feet, about -1.1 .. +1.56 s round its
   crossing of her hips, and she goes with it in that order: her head is ducked as it lands on her crown, her shoulders hunch and her arms
   are folded in as it takes her chest, her knees are tucked up as it comes onto her hips, and forced straight as it runs down her legs;
   herMPeri shoves her E20C_STEP down the tube as it crosses her hips. Smooth and pure in t; nothing in the choke or the cardia's ring. */
const E20C_STEP = 0.4, E20C_SHARE = 0.3, E20C_BK = 1.5;
function end20Crest(P, t, o) {
  if (typeof PERI_VTC === "undefined" || !PERI_VTC.length) return; const on = periOn(t) * (1 - o.chS) * (1 - o.cSh) * (1 - o.vSh); if (on <= 0) return;
  let D = 0, H = 0, K = 0, S = 0;
  for (const c of PERI_VTC) { const e = t - c; if (e < -1.4 || e > 2.1) continue;
    D = Math.max(D, sst((e + 1.25) / 0.35) * (1 - sst((e + 0.45) / 0.7))); H = Math.max(H, sst((e + 0.9) / 0.35) * (1 - sst((e + 0.05) / 0.8)));
    K = Math.max(K, sst((e + 0.45) / 0.4) * (1 - sst((e - 0.2) / 0.32))); S = Math.max(S, sst((e - 0.2) / 0.32) * (1 - sst((e - 1.2) / 0.8))); }
  D *= on; H *= on; K *= on; S *= on; if (D + H + K + S <= 0) return;
  P.headX = lerp(P.headX, 0.42, 0.85 * D); P.headY *= 1 - 0.7 * D; P.squint = Math.max(P.squint, 0.9 * Math.max(D, H)); P.mouth = lerp(P.mouth, 0.12, 0.8 * Math.max(D, H));
  P.spine = lerp(P.spine, 0.42, 0.8 * H); const a = 0.8 * H;
  P.lSh = [lerp(P.lSh[0], -0.55, a), lerp(P.lSh[1], 0.1, a)]; P.rSh = [lerp(P.rSh[0], -0.5, a), lerp(P.rSh[1], -0.1, a)]; P.lEl = lerp(P.lEl, -1.9, a); P.rEl = lerp(P.rEl, -1.8, a);
  P.lHip = lerp(lerp(P.lHip, -0.85, 0.85 * K), -0.04, 0.9 * S); P.rHip = lerp(lerp(P.rHip, -0.8, 0.85 * K), -0.02, 0.9 * S);
  P.lKnee = lerp(lerp(P.lKnee, 1.25, 0.85 * K), 0.06, 0.9 * S); P.rKnee = lerp(lerp(P.rKnee, 1.2, 0.85 * K), 0.04, 0.9 * S);
}
function gulletStages(P, t, o) {
  const thr = sm(T_THROAT + 0.3, T_THROAT + 0.5, t) * (1 - sm(T_SQUEEZE - 0.6, T_SQUEEZE - 0.25, t)), cl = gPh(t) * 11, hl = Math.max(0, Math.sin(cl)), hr = Math.max(0, -Math.sin(cl));
  if (thr > 0) { P.lSh = [lerp(P.lSh[0], -2.95 + 0.25 * hl, thr), lerp(P.lSh[1], 0.42, thr)]; P.rSh = [lerp(P.rSh[0], -2.95 + 0.25 * hr, thr), lerp(P.rSh[1], -0.42, thr)];
    P.lEl = lerp(P.lEl, -0.25 - 0.5 * hl, thr); P.rEl = lerp(P.rEl, -0.25 - 0.5 * hr, thr); P.headX = lerp(P.headX, -0.8, thr); P.mouth = lerp(P.mouth, 1, thr);
    // stuck in the ring: her right hand stretched straight back up the funnel for the way out (most of all as it slips her back up: she nearly has it);
    // on each of its bites her head is driven down and her face screws up, between them it comes back up after the hand
    const M = THR_MK, rch = thr * sm(M[1] + 0.15, M[2] + 0.1, t) * (1 - sm(M[5] + 0.25, M[6] - 0.05, t)), bt = chewPose("thr", t);
    if (rch > 0) { P.rSh = [lerp(P.rSh[0], -3.08 + 0.06 * Math.sin(gPh(t) * 7), rch), lerp(P.rSh[1], -0.16, rch)]; P.rEl = lerp(P.rEl, -0.06 - 0.12 * Math.max(0, Math.sin(gPh(t) * 5.3)), rch);
      P.headX = lerp(P.headX, -1.0, rch * (1 - 0.6 * bt)); P.headY = lerp(P.headY, -0.15, rch); }
    // the ring bites under her ribs with her arms free above it: they flail, and on each bite they slam out onto the funnel's walls and
    // shove against it, elbows out (never down onto the ring: it closes on her, not round her arms)
    const fl = afbm(gPh(t) * 1.9, 131), fr = afbm(gPh(t) * 1.7 + 5, 132), sv = thr * Math.pow(bt, 1.5) * (1 - 0.7 * rch);
    P.lSh = [P.lSh[0] + 0.3 * fl * thr, P.lSh[1] + 0.35 * Math.abs(fr) * thr]; P.rSh = [P.rSh[0] - 0.3 * fr * thr, P.rSh[1] - 0.35 * Math.abs(fl) * thr]; P.lEl -= 0.45 * Math.max(0, fr) * thr; P.rEl -= 0.45 * Math.max(0, fl) * thr;
    P.lSh = [lerp(P.lSh[0], -1.75, sv), lerp(P.lSh[1], 1.1, sv)]; P.rSh = [lerp(P.rSh[0], -1.75, sv), lerp(P.rSh[1], -1.1, sv)]; P.lEl = lerp(P.lEl, -1.35, sv); P.rEl = lerp(P.rEl, -1.35, sv);
    P.headX += 0.35 * bt * thr; P.squint = Math.max(P.squint, 0.9 * bt * thr); P.mouth = lerp(P.mouth, 0.35, 0.6 * bt * thr); P.spine += 0.12 * bt * thr;
    // and it FORCES her: while it is round her ribcage the torso is crushed in it (11_apply_pose sqS), held in the grip, harder on each bite
    const u = herM(t) - SQ_THR_M; if (!SPH_SLAM_SQ) P.sqS = Math.max(P.sqS || 0, SQ_MAX * thr * sm(0.06, 0.18, u) * (1 - sm(0.5, 0.62, u)) * (0.3 + 0.7 * Math.pow(SPH_SLAM ? spsL0("thr", t) : bt, 1.3)));
    // (round 16 bold gulp: her legs kick in bursts, a frantic scissor that comes and goes with her breath, bigger than the steady 2 Hz pedal:
    //  the held moment stuck in the collar reads from below and in the section)
    const kb = BOLD_GULP ? 0.5 + 0.5 * sm(-0.2, 0.4, afbm(gPh(t) * 0.9, 133)) : 0, kk = Math.sin(BOLD_GULP ? gPh(t) * 13 + 2.2 * afbm(gPh(t) * 0.7, 134) : gPh(t) * 13), ka = 0.35 + 0.17 * kb, kn = 0.5 + 0.3 * kb;
    P.lHip = lerp(P.lHip, -0.4 + ka * kk, thr); P.rHip = lerp(P.rHip, -0.4 - ka * kk, thr); P.lKnee = lerp(P.lKnee, 0.5 + kn * Math.max(0, kk), thr); P.rKnee = lerp(P.rKnee, 0.5 + kn * Math.max(0, -kk), thr);
    // (round 16 bold gulp: stuck in the collar she never holds a pose: a struggle cycle, ~0.34 s a beat, always moving from one beat to the
    //  next: brace (elbows out on the walls), push (arms driving down on them, head back), claw up hand over hand (left, then right), kick and
    //  gasp; the beat clock wanders (afbm) so it is not a metronome. The collar's bites still slam her arms out (sv) over it. Applied in
    //  swallowPose after gulWavePose, whose ring brace would put her arms back up.)
  }
  const pin = Math.max(o.vSh, o.cSh, o.chS * 0.8);                        // arms pinned to her sides, head driven down
  if (pin > 0) { P.lSh = [lerp(P.lSh[0], -0.12 + 0.05 * o.shk, pin), lerp(P.lSh[1], 0.04, pin)]; P.rSh = [lerp(P.rSh[0], -0.1 - 0.05 * o.shk, pin), lerp(P.rSh[1], -0.04, pin)];
    P.lEl = lerp(P.lEl, -0.35, pin); P.rEl = lerp(P.rEl, -0.3, pin); P.headX = lerp(P.headX, -0.4 + 0.45 * o.jo, pin); P.spine = lerp(P.spine, 0.05, pin); P.mouth = lerp(P.mouth, 0.25, pin); P.squint = Math.max(P.squint, 0.85 * pin); }
  if (o.vSh > 0) { const kk = Math.sin(gPh(t) * 15 + 2 * afbm(t, 101)); P.lHip = lerp(P.lHip, -0.55 + 0.45 * kk, o.vSh); P.rHip = lerp(P.rHip, -0.55 - 0.45 * kk, o.vSh);   // legs kicking free below the ring
    P.lKnee = lerp(P.lKnee, 0.4 + 0.9 * Math.max(0, kk), o.vSh); P.rKnee = lerp(P.rKnee, 0.4 + 0.9 * Math.max(0, -kk), o.vSh); }
  const fold = Math.max(o.vHip, o.chS);                                    // legs forced together and folded up
  if (fold > 0) { P.lHip = lerp(P.lHip, -1.05, fold); P.rHip = lerp(P.rHip, -1.0, fold); P.lKnee = lerp(P.lKnee, 1.55 + 0.05 * o.shk, fold); P.rKnee = lerp(P.rKnee, 1.5 - 0.05 * o.shk, fold); P.spine = lerp(P.spine, 0.15, fold * 0.8); }
  if (o.vHip > 0) { P.lSh = [lerp(P.lSh[0], -0.6, o.vHip), lerp(P.lSh[1], 0.12, o.vHip)]; P.rSh = [lerp(P.rSh[0], -0.55, o.vHip), lerp(P.rSh[1], -0.12, o.vHip)]; P.lEl = lerp(P.lEl, -1.6, o.vHip); P.rEl = lerp(P.rEl, -1.5, o.vHip);
    P.headX = lerp(P.headX, -0.6, o.vHip); P.mouth = lerp(P.mouth, 0.85, o.vHip * 0.7); }       // shoulders free of it: hands on the wall, face up, a scream
  if (o.vThru > 0) { const d = Math.sin(gPh(t) * 14); P.lSh = [lerp(P.lSh[0], -2.85 + 0.1 * d, o.vThru), lerp(P.lSh[1], 0.22, o.vThru)]; P.rSh = [lerp(P.rSh[0], -2.8 - 0.1 * d, o.vThru), lerp(P.rSh[1], -0.22, o.vThru)];
    P.lEl = lerp(P.lEl, -0.3, o.vThru); P.rEl = lerp(P.rEl, -0.3, o.vThru); P.headX = lerp(P.headX, -0.3 + 0.3 * o.jo, o.vThru); P.spine = lerp(P.spine, 0.2, o.vThru); P.mouth = lerp(P.mouth, 0.2, o.vThru); P.squint = Math.max(P.squint, o.vThru);
    P.lHip = lerp(P.lHip, -0.15, o.vThru); P.rHip = lerp(P.rHip, -0.12, o.vThru); P.lKnee = lerp(P.lKnee, 0.25, o.vThru); P.rKnee = lerp(P.rKnee, 0.2, o.vThru); }
  const pk = pocketSt(t), folds = sm(T_FOLDS - 0.1, T_FOLDS + 0.3, t) * (1 - sm(T_RELIEF - 0.25, T_RELIEF + 0.1, t));
  if (o.dSt > 0) {                                                         // dragged: arms trailing up the tube over her head, legs loose, knocked about on every beat
    const tr = o.dSt * (1 - pk) * (1 - 0.6 * folds), n1 = afbm(gPh(t) * 1.3, 102), n2 = afbm(gPh(t) * 1.1 + 4, 103), gL = sm(0.2, 0.6, n1), gR = sm(0.2, 0.6, -n1);   // between beats she claws at the wall (one hand, then the other)
    P.lSh = [lerp(P.lSh[0], lerp(-2.7, -1.6, gL) + 0.15 * Math.sin(gPh(t) * 9), tr), lerp(P.lSh[1], lerp(0.3, 0.9, gL), tr)]; P.rSh = [lerp(P.rSh[0], lerp(-2.75, -1.7, gR) - 0.15 * Math.sin(gPh(t) * 8), tr), lerp(P.rSh[1], lerp(-0.3, -0.85, gR), tr)];
    P.lEl = lerp(P.lEl, -0.35 - 0.4 * gL, tr); P.rEl = lerp(P.rEl, -0.35 - 0.4 * gR, tr);
    const lg = o.dSt * (1 - o.chS), bounce = o.jo;
    P.lHip = lerp(P.lHip, -0.3 + 0.18 * n2 - 0.4 * bounce, lg); P.rHip = lerp(P.rHip, -0.25 - 0.18 * n2 - 0.35 * bounce, lg); P.lKnee = lerp(P.lKnee, 0.35 + 0.3 * Math.max(0, n2) + 0.6 * bounce, lg); P.rKnee = lerp(P.rKnee, 0.3 + 0.3 * Math.max(0, -n2) + 0.55 * bounce, lg);
    P.roll += 0.25 * o.jo * Math.sin(gPh(t) * 3.1) * o.dSt; P.headX = lerp(P.headX, -0.55 + 0.6 * o.jo, o.dSt * 0.7); P.headY += 0.35 * afbm(gPh(t) * 2.2, 104) * o.dSt;
  }
  if (pk > 0) {                                                            // the side chamber: her right arm flung into its mouth, hanging on; head round to see into it
    const h = Math.sin(gPh(t) * 7) * 0.08;
    P.rSh = [lerp(P.rSh[0], -1.75 + h, pk), lerp(P.rSh[1], -1.25, pk)]; P.rEl = lerp(P.rEl, -0.5 + h, pk); P.lSh = [lerp(P.lSh[0], -2.6, pk), lerp(P.lSh[1], 0.5, pk)]; P.lEl = lerp(P.lEl, -0.9, pk);
    P.headY = lerp(P.headY, -0.75, pk); P.headX = lerp(P.headX, -0.35, pk); P.mouth = lerp(P.mouth, 0.75, pk);
  }
  if (folds > 0) { const f = folds * (1 - o.chS); P.lSh = [lerp(P.lSh[0], -1.9, f), lerp(P.lSh[1], 0.6, f)]; P.lEl = lerp(P.lEl, -2.05, f); P.headX = lerp(P.headX, -0.1, f * 0.6); P.squint = Math.max(P.squint, 0.7 * f); }   // a forearm up over her face against the burn
  if (o.chS > 0) { P.lSh = [lerp(P.lSh[0], -0.5, o.chS), lerp(P.lSh[1], 0.05, o.chS)]; P.rSh = [lerp(P.rSh[0], -0.45, o.chS), lerp(P.rSh[1], -0.05, o.chS)]; P.lEl = lerp(P.lEl, -2.05 + 0.08 * o.shk, o.chS); P.rEl = lerp(P.rEl, -1.95 - 0.08 * o.shk, o.chS);
    P.headX = lerp(P.headX, -0.3 + 0.4 * o.jo, o.chS); P.mouth = lerp(P.mouth, 0.1, o.chS); P.squint = 1; }
  // the last squeeze, past her chest (the ring on her waist, her hips, her thighs): her arms are free above it. In each grip she shoves
  // down on the ring at her waist, elbows out, chin down, teeth set; in each surge her arms are dragged up the tube and her head goes back
  const cw = cardRing(t) * (1 - o.cSh) * sm(0.24, 0.1, cardOff(t)), pg = pumpGrip(t), pp = pumpPush(t);
  if (cw > 0) { const sh2 = o.shk; let up = pp * (1 - pg); if (LAB19) { up = 0; for (let k = 0; k < 8; k++) up += pumpPush(t - 0.015 * k) * (1 - pumpGrip(t - 0.015 * k)) / 8; }   // (lab19, r21: the surge stepped on in one frame at 57.85 and threw her head 0.33 rad back: eased over ~0.1 s)
    P.lSh = [lerp(P.lSh[0], lerp(-0.75 + 0.08 * sh2, -2.55 + 0.12 * Math.sin(gPh(t) * 9), up), cw), lerp(P.lSh[1], lerp(0.78, 0.35, up), cw)];
    P.rSh = [lerp(P.rSh[0], lerp(-0.7 - 0.08 * sh2, -2.5 - 0.12 * Math.sin(gPh(t) * 8), up), cw), lerp(P.rSh[1], lerp(-0.78, -0.35, up), cw)];
    P.lEl = lerp(P.lEl, lerp(-1.75 + 0.1 * sh2, -0.45, up), cw); P.rEl = lerp(P.rEl, lerp(-1.7 - 0.1 * sh2, -0.45, up), cw);
    /* (end20, the parent: her head ticked 27 .. 30 degrees in a frame on every pump, 60.14 .. 64.39, on her face in close-up: the grip comes on
       over 60 ms (pumpGrip) and took her head from thrown back to chin down, 0.95 rad, with it. Her head, spine and face read the grip coming
       on over 0.16 s, landing on the same mark; her arms and the ring keep pumpGrip's own) */
    const pgH = END20 && GUL_PERI ? (() => { const q = gulBeatPh(t); return q < 0 ? sm(-0.16, 0, q) : pg; })() : pg, upH = pp * (1 - pgH);
    P.headX = lerp(P.headX, lerp(0.05 + 0.2 * pgH, -0.7, upH), cw); P.mouth = lerp(P.mouth, lerp(0.2, 0.9, upH), cw); P.squint = Math.max(P.squint, cw * (0.95 * pgH + 0.3 * upH)); P.spine = lerp(P.spine, 0.22 * pgH - 0.12 * upH, cw); }
  const gaspC = spr(T_UNCHOKE, 0.12, t, 0.6) * (1 - sm(T_UNCHOKE + 0.6, T_UNCHOKE + 1.0, t));   // it lets go: a gasp as it drags her on
  if (gaspC > 0) { P.headX = lerp(P.headX, -0.8, gaspC); P.mouth = lerp(P.mouth, 1, gaspC); P.squint = lerp(P.squint, 0.15, gaspC); }
  // the rings wracking her (12a1 slvGrip: how hard the gullet's muscle rings grip her shoulders, chest, hips and thighs on the pump clock):
  // shoulders crushed in, arms pinned (to her sides, or up over her head where they already are), the breath forced out of her, eyes
  // squeezed shut, her spine curled by a ring on her chest and arched by one on her hips, her legs pressed together; as a ring lets go, a
  // gasp. Her face stays toward the lens (no head turn), the expressions are fear and effort only
  const gS = slvGrip(t, "sh"), gC = slvGrip(t, "ch"), gH = slvGrip(t, "hp"), gT = slvGrip(t, "th"), gA = Math.max(gS, gC, gH, gT);
  if (gA > 1e-3) {
    const pin = Math.max(gS, 0.75 * gC), pinL = P.lSh[0] < -1.6 ? 0.18 : 0.03, pinR = P.rSh[0] < -1.6 ? -0.18 : -0.03;
    P.lSh = [P.lSh[0], lerp(P.lSh[1], pinL, pin)]; P.rSh = [P.rSh[0], lerp(P.rSh[1], pinR, pin)];
    P.lEl = lerp(P.lEl, Math.max(P.lEl, -0.4), 0.6 * pin); P.rEl = lerp(P.rEl, Math.max(P.rEl, -0.4), 0.6 * pin);
    P.spine += 0.2 * gC * (1 - gH) - 0.16 * gH; P.headX = lerp(P.headX, P.headX + 0.12, gC * (1 - gH));
    P.mouth = Math.max(P.mouth, 0.35 + 0.35 * Math.max(gC, 0.7 * gS)); P.squint = Math.max(P.squint, 0.5 + 0.5 * gA);
    const legs = Math.max(gH, gT), mh = (P.lHip + P.rHip) / 2, mk = (P.lKnee + P.rKnee) / 2;
    P.lHip = lerp(P.lHip, mh, 0.7 * legs); P.rHip = lerp(P.rHip, mh, 0.7 * legs); P.lKnee = lerp(P.lKnee, mk, 0.6 * legs); P.rKnee = lerp(P.rKnee, mk, 0.6 * legs);
  }
  const rel = slvRelief(t);                                                  // a ring lets go of her: a gulp of air
  if (rel > 1e-3) { P.mouth = lerp(P.mouth, 0.95, 0.6 * rel); P.squint = lerp(P.squint, 0.25, 0.5 * rel); P.headX = lerp(P.headX, P.headX - 0.15, rel); }
  // the relief: the walls go slack; a gasp, chest heaving, then hand over hand back up the tube (three pulls, reliefM), eyes up it; the slam
  // behind her (T_SLAM) knocks her flat and the arms are dragged back up over her head as it drives her on
  const rl = reliefSt(t);
  if (rl > 0) {
    const R0 = T_RELIEF, gp = sm(R0, R0 + 0.25, t) * (1 - sm(R0 + 0.8, R0 + 1.1, t)), u = sm(R0 + 0.75, T_SLAM0 - 0.12, t), cw = sm(R0 + 0.6, R0 + 0.85, t) * (1 - sm(T_SLAM - 0.1, T_SLAM + 0.05, t));
    const ph = 6 * Math.PI * u, hL = Math.max(0, Math.sin(ph)), hR = Math.max(0, -Math.sin(ph)), heave = Math.sin(gPh(t) * 7.5);
    P.lSh = [lerp(P.lSh[0], lerp(-1.2, -2.75 + 0.95 * hL, cw), rl), lerp(P.lSh[1], lerp(0.5, 0.35, cw), rl)]; P.rSh = [lerp(P.rSh[0], lerp(-1.1, -2.75 + 0.95 * hR, cw), rl), lerp(P.rSh[1], lerp(-0.5, -0.35, cw), rl)];
    P.lEl = lerp(P.lEl, lerp(-1.0, -0.3 - 0.9 * hL, cw), rl); P.rEl = lerp(P.rEl, lerp(-1.0, -0.3 - 0.9 * hR, cw), rl);
    P.lHip = lerp(P.lHip, -0.35 - 0.35 * cw * hR, rl); P.rHip = lerp(P.rHip, -0.35 - 0.35 * cw * hL, rl); P.lKnee = lerp(P.lKnee, 0.5 + 0.7 * cw * hR, rl); P.rKnee = lerp(P.rKnee, 0.5 + 0.7 * cw * hL, rl);   // knees pushing her up after each hand
    P.headX = lerp(P.headX, lerp(-0.85 + 0.05 * heave, -0.95, cw), rl); P.mouth = lerp(P.mouth, lerp(0.6 + 0.4 * gp, 0.55 + 0.2 * Math.abs(heave), cw), rl);
    P.squint = lerp(P.squint, 0.15 + 0.25 * cw, rl); P.spine = lerp(P.spine, -0.18 * gp - 0.06 * heave * (1 - cw), rl);
    if (GSF_X > 0) { const fl = sm(GSF_T, GSF_T + 0.1, t) * (1 - 0.45 * sm(GSF_T + 0.5, GSF_T + 1.2, t)) * rl;   // (the spit in her face: her head snaps aside and down, her mouth shuts, her hands come in)
      P.headX = lerp(P.headX, -0.9, fl); P.headY = lerp(P.headY || 0, 0.3, fl); P.mouth = lerp(P.mouth, 0.06, fl); P.squint = lerp(P.squint, 1, fl);
      P.lSh = [lerp(P.lSh[0], -1.95, 0.8 * fl), P.lSh[1]]; P.rSh = [lerp(P.rSh[0], -2.05, 0.8 * fl), P.rSh[1]]; P.lEl = lerp(P.lEl, -1.85, 0.8 * fl); P.rEl = lerp(P.rEl, -1.7, 0.8 * fl); }
  }
  // the slam (round 7): the walls smash onto her mid-crawl. The breath is driven out of her, her arms (up the tube, reaching) are jolted in
  // and pinned together over her head, her head snapped down, back curled, knees forced up and together; her trunk crushed (sqS / sqP).
  // Through the grinding hold she shakes in it; then the choke takes over
  const slm = slamSt(t);
  if (slm > 0) { const hit = slamHit(t), gr = slamGrind(t), w = slm;
    P.lSh = [lerp(P.lSh[0], -2.9 + 0.25 * hit, w), lerp(P.lSh[1], 0.12 - 0.1 * hit, w)]; P.rSh = [lerp(P.rSh[0], -2.95 + 0.25 * hit, w), lerp(P.rSh[1], -0.12 + 0.1 * hit, w)];
    P.lEl = lerp(P.lEl, -0.55 - 0.35 * hit + 0.05 * gr, w); P.rEl = lerp(P.rEl, -0.6 - 0.35 * hit - 0.05 * gr, w);
    P.lHip = lerp(P.lHip, -0.55 - 0.2 * hit, w); P.rHip = lerp(P.rHip, -0.5 - 0.2 * hit, w); P.lKnee = lerp(P.lKnee, 0.75 + 0.25 * hit, w); P.rKnee = lerp(P.rKnee, 0.8 + 0.25 * hit, w);
    P.headX = lerp(P.headX, -0.2 + 0.45 * hit + 0.04 * gr, w); P.spine = lerp(P.spine, 0.22 + 0.22 * hit + 0.03 * gr, w);
    P.mouth = lerp(P.mouth, 0.75 - 0.35 * sm(T_SLAM + 0.12, T_SLAM + 0.4, t), w); P.squint = Math.max(P.squint, w * (0.7 + 0.3 * hit));
    P.roll += w * (0.05 * gr + 0.03 * Math.sin(gPh(t) * 23));
    P.sqS = Math.max(P.sqS || 0, SQ_MAX * w * (0.8 + 0.2 * hit + 0.05 * gr)); P.sqP = Math.max(P.sqP || 0, SQ_MAX * w * (0.7 + 0.25 * hit));
  }
  // the cardia chews her through: legs hanging through it into the stomach (loose, kicking at nothing), arms up the tube braced on the walls
  // against the pull, face up the tube; each bite knocks her head down and screws her face up
  const ce = chewEnv("car", t);
  if (ce > 0) { const bt = chewPose("car", t), kk = Math.sin(gPh(t) * 5.2 + 1.3 * afbm(gPh(t) * 0.7, 108)), w = Math.sin(gPh(t) * 2.3);
    P.lHip = lerp(P.lHip, -0.15 + 0.22 * kk, ce); P.rHip = lerp(P.rHip, -0.12 - 0.22 * kk, ce); P.lKnee = lerp(P.lKnee, 0.2 + 0.4 * Math.max(0, kk), ce); P.rKnee = lerp(P.rKnee, 0.18 + 0.4 * Math.max(0, -kk), ce);
    P.lSh = [lerp(P.lSh[0], -2.35 + 0.15 * w, ce), lerp(P.lSh[1], 1.0, ce)]; P.rSh = [lerp(P.rSh[0], -2.35 - 0.15 * w, ce), lerp(P.rSh[1], -1.0, ce)]; P.lEl = lerp(P.lEl, -0.35 - 0.2 * bt, ce); P.rEl = lerp(P.rEl, -0.35 - 0.2 * bt, ce);   // (wide, palms on the walls: clear of her face)
    // (forced through: her arms used to be dragged up over her head after her here; now she is clamped at the waist and climbs, below)
    P.headX = lerp(P.headX, -0.7 + 0.5 * chewPoseH("car", t), ce); P.mouth = lerp(P.mouth, lerp(0.85, 0.3, bt), ce); P.squint = Math.max(P.squint, ce * (0.25 + 0.7 * bt)); P.spine = lerp(P.spine, 0.05 + 0.15 * bt, ce);
    // the ring crushes what of her is in it (feet first: her hips, then her waist): 11_apply_pose sqP / sqS
    const u = herM(t) - SQ_CAR_M, g = SPH_SLAM_SQ ? 0 : ce * (0.3 + 0.7 * Math.pow(SPH_SLAM ? spsL0("car", t) : bt, 1.3)); P.sqP = Math.max(P.sqP || 0, SQ_MAX * g * Math.max(1 - sm(0.06, 0.16, Math.abs(u)), 0.75 * carWaist(t)));
    P.sqS = Math.max(P.sqS || 0, SQ_MAX * g * Math.max(sm(0.08, 0.2, u) * (1 - sm(0.5, 0.62, u)), 0.85 * carWaist(t))); }
  const hold = carHold(t);
  if (hold > 0) {   // the corkscrew (about her own long axis: the ring's, sphAlign) and, clamped at the waist, legs dangling and a fight back up the tube
    P.twist = corkAt(t);
    const ws = carWaist(t), bt = chewPose("car", t);
    if (ws > 0) {
      const dn = ws * sm(0.25, 0.85, (1 - Math.cos(P.twist)) / 2), k1 = Math.sin(gPh(t) * 7.3 + 1.1 * afbm(gPh(t) * 0.8, 141)), k2 = Math.sin(gPh(t) * 6.4 + 2.1 + 1.1 * afbm(gPh(t) * 0.7 + 3, 142));
      // her legs hang out of it into the stomach (on her belly now: the hips flexed down), kicking at nothing
      P.lHip = lerp(P.lHip, -1.15 + 0.42 * k1, dn); P.rHip = lerp(P.rHip, -1.2 - 0.42 * k2, dn); P.lKnee = lerp(P.lKnee, 0.3 + 0.75 * Math.pow(0.5 + 0.5 * k1, 2), dn); P.rKnee = lerp(P.rKnee, 0.3 + 0.75 * Math.pow(0.5 - 0.5 * k2, 2), dn);   // (smooth kicks: max(0, sin) kinked the knee every half cycle)
      // and she fights UP the tube, hand over hand: one arm reaching up it, clawing, the other hauling; each bite jolts her arms in and her head down
      const c = (t - CHEW_MK[CHEW_N - 2]) * 2 * Math.PI / 0.95, rL = 0.5 + 0.5 * Math.sin(c), rR = 1 - rL;
      P.lSh = [lerp(P.lSh[0], lerp(-2.35, -3.05, rL) + 0.12 * bt, ws), lerp(P.lSh[1], 0.32 + 0.1 * bt, ws)]; P.rSh = [lerp(P.rSh[0], lerp(-2.35, -3.05, rR) + 0.12 * bt, ws), lerp(P.rSh[1], -0.32 - 0.1 * bt, ws)];
      P.lEl = lerp(P.lEl, lerp(-1.45, -0.12, rL) - 0.3 * bt, ws); P.rEl = lerp(P.rEl, lerp(-1.45, -0.12, rR) - 0.3 * bt, ws);
      P.clawL = Math.max(P.clawL || 0, ws); P.clawR = Math.max(P.clawR || 0, ws);
      P.headX = lerp(P.headX, -0.75 + 0.45 * chewPoseH("car", t), ws); P.spine = lerp(P.spine, -0.12 + 0.2 * bt, ws); P.mouth = lerp(P.mouth, lerp(0.8, 0.3, bt), ws); P.squint = Math.max(P.squint, ws * (0.45 + 0.5 * bt));
    } }
  // desperation (the intensity pass): her hands hooked into claws while she fights the walls, an arm reaching up the tube dragged down the
  // lining as it takes her (the elbow straightening behind the trailing hand); short hard kicks at nothing while the ring is not gripping;
  // on each beat it holds her, her back shoved into the wall and her head thrown back. Fear and effort only
  const gr = pumpGrip(t), dsp = sm(T_GULP + 0.2, T_GULP + 0.5, gulpW(t)) * (1 - sm(T_FALL - 0.3, T_FALL, t));
  const PQ = GUL_PERI ? periPinQ(t) : null, grA = PQ ? PQ.a : gr, grL = PQ ? PQ.l : gr, grC = PQ ? PQ.c : gr;   // (round 18 r6, peri: she fights between the waves, not the pump's clock: its grip slammed her kicking off in 30 ms)
  if (dsp > 0) {
    const hk = Math.sin(gPh(t) * 6.1 + 1.7 * afbm(gPh(t) * 0.6, 121)), dL = sm(-0.2, 0.9, hk), dR = sm(-0.2, 0.9, -hk), up = (a) => sm(-1.5, -2.3, a[0]);
    P.clawL = Math.max(P.clawL || 0, dsp * (0.55 + 0.45 * dL)); P.clawR = Math.max(P.clawR || 0, dsp * (0.55 + 0.45 * dR));
    P.lEl = lerp(P.lEl, Math.max(P.lEl, -0.15), 0.5 * dL * up(P.lSh) * dsp * (1 - grA)); P.rEl = lerp(P.rEl, Math.max(P.rEl, -0.15), 0.5 * dR * up(P.rSh) * dsp * (1 - grA));
    const kick = 0.6 * dsp * (1 - grL) * (1 - o.chS) * (1 - Math.max(o.vHip, o.cSh)), kp = Math.sin(gPh(t) * 11.3 + 2 * afbm(t, 122));
    P.lHip += 0.22 * kick * kp; P.rHip -= 0.22 * kick * kp; P.lKnee += 0.35 * kick * Math.max(0, kp); P.rKnee += 0.35 * kick * Math.max(0, -kp);
    const bp = gulBeat(t) * grC * dsp * (1 - o.chS); P.spine -= 0.14 * bp; P.headX -= 0.12 * bp; P.squint = Math.max(P.squint, 0.8 * bp); P.mouth = Math.max(P.mouth, 0.5 * bp);
  }
  // the choke's long hold: she cannot move or breathe; the restless sway and the shaking go still, lips pressed shut
  const hu = chokeHush(t);
  if (hu > 0) { const k = 1 - 0.85 * hu; P.roll *= k; P.twist *= k; P.spineY *= k; P.spineZ *= k; P.headY *= k; P.headZ *= k; P.mouth = lerp(P.mouth, 0.04, hu); P.squint = 1; }
}
/* the drop's start: her pose as the cardia lets her go (T_FALL, from the gullet's side), worked out once (scene time is the truth: a
   constant); q her whole turn with the corkscrew (pelvis twist, the same pivot as the root) folded in */
const FALL_K = ["lHip", "rHip", "lKnee", "rKnee", "lEl", "rEl", "headX", "headY", "headZ", "spine", "spineY", "spineZ", "mouth", "squint", "tailBase"], _fdq = new THREE.Quaternion(), _fdq1 = new THREE.Quaternion(), _fdq2 = new THREE.Quaternion(), _fdq3 = new THREE.Quaternion(), _fde = new THREE.Euler(), _fdv = new V(), _fdv2 = new V();
let FALL0 = null;
function fallStart() {
  if (FALL0) return FALL0;
  const Q = poseBase(T_FALL - 1e-4), F = { hip: Q.hip.clone(), lSh: Q.lSh.slice(), rSh: Q.rSh.slice() }; for (const k of FALL_K) F[k] = Q[k];
  F.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Q.pitch, Q.yaw, Q.roll, "YXZ")).multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), Q.twist || 0));
  F.twist = Q.twist || 0; F.d0 = cardiaRing.position.clone().addScaledVector(SPH_AX.car, CAR_PIV).sub(F.hip); if (F.d0.lengthSq() < 1e-4) F.d0.copy(SPH_AX.car); F.d0.normalize();   // (d0: her hips to the ring's middle as it lets go)
  return (FALL0 = F);
}
const pocketSt = (t) => sm(T_POCKET + 0.25, T_POCKET + 0.55, t) * (1 - sm(ductBeatT(4) - 0.05, ductBeatT(4) + 0.25, t));
/* round 9: a pulse landing on her (pulseAt): the clamp drives the breath out of her (mouth forced open, eyes screwed shut), curls her,
   crushes her elbows in; a hard one shoves her across the tube into the far wall (her hips, sx / sy) and she goes with it: rolled onto
   that side, bent away from the side that clenched, head knocked over, braced there until it lets go and she drifts back */
const _pbn = new V();
function pulsePose(P, t, tn, gu) {
  const R = LAB19 ? Object.assign({}, pulseAt(t)) : pulseAt(t);   // (lab19: a copy. herS(t) below can call pulseAt at another moment, which overwrote the shared PULSE_R mid-pass: her roll and shove then
  // came from another time on some frames, on the order the frame's passes happened to call it (her roll reversed 8 mrad a frame, p99, 30-32; her feet 7 mm)) if ((GUL_PERI ? R.eS : R.e) <= 0 && R.sx === 0 && R.sy === 0) return;
  _pbn.crossVectors(tn, gu).normalize();
  // (the tube has room for her to be thrown ~15 cm off its middle: where she already lies off it toward the shove, less of the shove lands;
  // at 35.3 a 14 cm shove on top of her own lean put her head through the wall in front of the lens and creased it, 179 deg)
  const pt = gulletCurve.getPointAt(herS(t)), oa = (P.hip.x - pt.x) * _pbn.x + (P.hip.y - pt.y) * _pbn.y + (P.hip.z - pt.z) * _pbn.z, ou = (P.hip.x - pt.x) * gu.x + (P.hip.y - pt.y) * gu.y + (P.hip.z - pt.z) * gu.z;
  const room = (o, d) => d * o > 0 ? d * clamp(1 - Math.abs(o) / PULSE_ROOM, 0, 1) : d;
  P.hip.addScaledVector(_pbn, room(oa, R.sx)).addScaledVector(gu, room(ou, R.sy));
  const e = GUL_PERI ? R.eS : R.e * R.s, hd = R.hard, sd = Math.hypot(R.sx, R.sy) > 1e-4 ? Math.sign(R.sx || 1) : 0, sw = clamp(Math.abs(R.sx) / 0.1, 0, 1), hit = GUL_PERI ? R.hS : R.x > -0.02 ? Math.exp(-Math.max(0, R.x) / 0.08) * e : 0;   // (r7 review, peri: the blow lands as a smooth bump: the step at -0.02 snapped her spine 0.14 rad and her head 50-65 mm in a frame on each pump mark)
  P.mouth = lerp(P.mouth, 0.62, 0.55 * hit + 0.25 * e); P.squint = Math.max(P.squint, 0.35 + 0.6 * e); P.spine += 0.1 * e + 0.12 * hit; P.headX += 0.12 * e + 0.2 * hit;
  for (const a of [P.lSh, P.rSh]) a[1] *= 1 - 0.35 * e;
  P.roll += 0.3 * sd * sw; P.spineZ = (P.spineZ || 0) - 0.22 * sd * sw; P.headZ = (P.headZ || 0) + 0.2 * sd * sw * (0.6 + 0.4 * hd);
  P.lEl = lerp(P.lEl, Math.min(P.lEl, -1.3), 0.5 * hd); P.rEl = lerp(P.rEl, Math.min(P.rEl, -1.3), 0.5 * hd);   // braced: forearms up, elbows crushed in
}
/* ---- round 14 ("gul14h"): her body under the rolling gullet (12a5: gulWave, gulSqueezeAt; her travel is herM's gulPush). Pure in t,
   waves mode only, applied last in the gullet. She lies feet first down the tube: each part of her sits at its own arc length (GWP_PART,
   metres down the tube from her hips). As a ring comes down at her from behind her head she braces (arms up against it, chin up toward it,
   eyes on it); as it passes each part of her is pinned in turn: head forced down, arms crushed in (to her sides, or together over her head
   where they already are), ribcage and hips squashed (sqS / sqP), legs pressed together and bent; the ring's front landing on a part jolts
   her; in the slack behind it she drags a breath and fights (kicks, elbows out, claws). The whole body reads the squeeze, never one part
   (content limits). P.gulW carries it to her face (11c). The staged holds that are their own beats (the choke's long hold, the slam, the
   cardia's chew and hold) keep v35's pose: the rings' pose fades out over them ---- */
const GWP_PART = { hd: -0.55, sh: -0.38, ch: -0.22, hp: 0, th: 0.25, kn: 0.45, ft: 0.78 }, GWP_EASE = [[0, 0.5], [0.05, 0.3], [0.11, 0.2]];
function gwpQ(t, m) { let q = 0; for (const [d, w] of GWP_EASE) q += w * gulSqueezeAt(t - d, m, GUL_WRACK ? WR_TAIL : 1); return q; }   // (round 18 wrack: half the slow spring-back's hold reaches her pose)   // (a short causal average: no one-frame snaps)
const gwpLive = (t) => sm(T_THROAT + 0.6, T_THROAT + 1.2, t) * (1 - sm(T_CARDIA + 0.6, T_SPHINCTER - 0.2, t)) * (1 - chokeSt(t)) * (1 - 0.7 * slamSt(t)) * (1 - chewEnv("car", t)) * (1 - carHold(t));
function gulWavePose(P, t, tn, gu) {
  const live = gwpLive(t); if (live <= 0) { P.gulW = null; return; }
  const m = herM(t), mHead = m + GWP_PART.hd; let brace = 0;
  // the ring coming at her: its front still above her head, closing on it (read first: gulWave's object is shared, the calls below rewrite it)
  if (BOLD_GUL) brace = gulBrace(t); else for (const r of gulWave(t).rings) { const gap = mHead - (r.m + r.width); brace = Math.max(brace, Math.min(1, 1.3 * r.depth) * sm(0.45, 0.1, gap) * (1 - sm(0.05, -0.08, gap))); }   // (round 16, BOLD_GUL: 12a5 gulBrace, earlier and shared with the wall's push)
  const W_slack = gulWave(t).slack, q = {}; let qMax = 0;
  for (const k in GWP_PART) { q[k] = gwpQ(t, m + GWP_PART[k]) * live; if (q[k] > qMax) qMax = q[k]; }
  brace *= live * (1 - 0.8 * qMax);
  // the front landing on her (her head and shoulders take it first: she goes feet first): the rise of the squeeze there over the last 0.06 s
  const m6 = herM(t - 0.06); let jolt = 0; for (const k of ["hd", "sh"]) jolt = Math.max(jolt, gulSqueezeAt(t, m + GWP_PART[k]) - gulSqueezeAt(t - 0.06, m6 + GWP_PART[k]));
  jolt = clamp(jolt * 2.5, 0, 1) * live;
  // the slack behind it: a breath, then the fight (rising over the half second after the ring leaves her chest)
  let qPast = 0; for (const dt of [0.2, 0.45, 0.75]) qPast = Math.max(qPast, gulSqueezeAt(t - dt, herM(t - dt) + GWP_PART.ch) * (1 - 0.5 * dt));
  const gasp = clamp(qPast - 1.5 * Math.max(q.ch, q.sh, q.hd), 0, 1) * live * (1 - 0.7 * q.hp), slack = clamp(W_slack, 0, 1) * live * (1 - qMax) * (1 - brace);
  // brace: arms up over her head against the ring coming down at her, elbows out to the walls, chin up toward it
  if (brace > 0) { P.lSh = [lerp(P.lSh[0], -2.6, 0.6 * brace), lerp(P.lSh[1], 0.55, 0.6 * brace)]; P.rSh = [lerp(P.rSh[0], -2.6, 0.6 * brace), lerp(P.rSh[1], -0.55, 0.6 * brace)];
    P.lEl = lerp(P.lEl, -0.85, 0.5 * brace); P.rEl = lerp(P.rEl, -0.85, 0.5 * brace); P.headX = lerp(P.headX, -0.75, 0.5 * brace); P.clawL = Math.max(P.clawL || 0, brace); P.clawR = Math.max(P.clawR || 0, brace);
    P.fear = Math.max(P.fear, brace); P.mouth = lerp(P.mouth, 0.7, 0.4 * brace);
    if (BOLD_GUL) {   // (round 16, b16g: she fights it: hands clawing at the folds in turn, elbows driven, legs kicking (arms spread wider overhead swept a braid through the wall, 33.2); the wall gives a little round her, 12a5 gulBrace)
      const c = Math.sin(gPh(t) * 10.3 + 1.7 * afbm(gPh(t) * 0.9, 161)), k = Math.sin(gPh(t) * 8.1 + 1.3 * afbm(gPh(t) * 0.7, 162));
      P.lSh = [P.lSh[0] + 0.16 * brace * c, P.lSh[1]]; P.rSh = [P.rSh[0] - 0.16 * brace * c, P.rSh[1]];
      P.lEl += 0.3 * brace * Math.max(0, c); P.rEl += 0.3 * brace * Math.max(0, -c);
      P.lHip += 0.22 * brace * k; P.rHip -= 0.22 * brace * k; P.lKnee += 0.35 * brace * Math.max(0, k); P.rKnee += 0.35 * brace * Math.max(0, -k);
      P.mouth = lerp(P.mouth, 0.85, 0.3 * brace); P.squint = Math.max(P.squint || 0, 0.45 * brace); } }
  // pinned as it passes: arms at her sides crushed flat to them (over her head they are already pinned by the tube)
  const qA = Math.max(q.sh, 0.8 * q.ch, 0.5 * q.hp);
  if (qA > 0) { for (const [k, e, c, sg] of [["lSh", "lEl", "clawL", 1], ["rSh", "rEl", "clawR", -1]]) { const a = P[k], w = qA * (1 - periArmUp(P, k, -1.3, t));
      P[k] = [lerp(a[0], -0.14, 0.75 * w), lerp(a[1], sg * 0.04, 0.85 * w)]; P[e] = lerp(P[e], -0.3, 0.7 * w); P[c] = (P[c] || 0) * (1 - 0.6 * w); } }   // (arms over her head are left as they are: pressed in there, a hand already at the wall in the coil's bend tipped through it and the wall test swung it 0.9 m, 29.33)
  // the trunk squashed in it, the spine curled by a ring on her chest and arched by one on her hips; the sway pressed still
  // (modest, and never on one part alone: the ring is on a stretch of her, and the rest of her is pinned with it)
  P.sqS = Math.max(P.sqS || 0, 0.8 * SQ_MAX * Math.max(q.ch, 0.7 * q.sh, 0.5 * q.hp)); P.sqP = Math.max(P.sqP || 0, 0.8 * SQ_MAX * Math.max(q.hp, 0.6 * q.th, 0.5 * q.ch));
  const flat = Math.max(q.sh, q.ch, q.hp, q.th);                           // forced flat along the tube: the curl and arch she had pressed out of her
  P.spine = lerp(P.spine, 0, 0.6 * flat) + 0.08 * q.ch * (1 - q.hp) - 0.06 * q.hp; P.roll *= 1 - 0.6 * qMax; P.twist *= 1 - 0.5 * qMax; P.spineY = (P.spineY || 0) * (1 - 0.6 * qMax); P.spineZ = (P.spineZ || 0) * (1 - 0.6 * qMax);
  // head forced down (chin to chest) as it rides over her head and shoulders
  const qHd = Math.max(q.hd, 0.7 * q.sh); if (qHd > 0) { P.headX = lerp(P.headX, 0.25, 0.65 * qHd); P.headY *= 1 - 0.7 * qHd; P.headZ = (P.headZ || 0) * (1 - 0.7 * qHd); }
  // legs pressed together and bent (knees forced up a little), the kicking pressed out of them
  const qL = Math.max(q.th, q.kn, 0.8 * q.ft);
  if (qL > 0) { const mh = (P.lHip + P.rHip) / 2, mk = (P.lKnee + P.rKnee) / 2;
    P.lHip = lerp(P.lHip, lerp(mh, -0.5, 0.6), 0.9 * qL); P.rHip = lerp(P.rHip, lerp(mh, -0.47, 0.6), 0.9 * qL); P.lKnee = lerp(P.lKnee, lerp(mk, 0.65, 0.6), 0.9 * qL); P.rKnee = lerp(P.rKnee, lerp(mk, 0.62, 0.6), 0.9 * qL);
    P.tailBase = lerp(P.tailBase, 0.3, qL); }
  // the front slamming onto her: she is knocked on down the tube a hair, the breath driven out of her
  if (jolt > 0) { P.hip.addScaledVector(tn, 0.02 * jolt); P.headX += 0.18 * jolt; P.spine += 0.1 * jolt; }
  // the slack: she fights it (short kicks, elbows out to the walls, hands clawing), and drags in a breath as it leaves her chest
  if (slack > 0) { const k = Math.sin(gPh(t) * 9.7 + 1.6 * afbm(gPh(t) * 0.8, 151)), e = afbm(gPh(t) * 1.4, 152);
    P.lHip += 0.2 * slack * k; P.rHip -= 0.2 * slack * k; P.lKnee += 0.3 * slack * Math.max(0, k); P.rKnee += 0.3 * slack * Math.max(0, -k);
    P.lSh = [P.lSh[0], P.lSh[1] + 0.25 * slack * Math.max(0, e)]; P.rSh = [P.rSh[0], P.rSh[1] - 0.25 * slack * Math.max(0, -e)];
    P.clawL = Math.max(P.clawL || 0, 0.7 * slack); P.clawR = Math.max(P.clawR || 0, 0.7 * slack); P.flail = Math.max(P.flail, slack); }
  if (gasp > 0) { P.headX = lerp(P.headX, -0.7, 0.6 * gasp); P.spine -= 0.08 * gasp; P.mouth = lerp(P.mouth, 0.95, 0.8 * gasp); P.squint = lerp(P.squint, 0.2, 0.6 * gasp); }
  // held breath under the ring: lips pressed, eyes screwed shut
  const press = Math.max(q.ch, q.sh, q.hd, 0.7 * q.hp);
  P.mouth = lerp(P.mouth, 0.06, 0.8 * press * (1 - gasp)); P.squint = Math.max(P.squint, 0.95 * press); P.fear = Math.max(P.fear, press);
  if (GUL_WRACK) gulWrackPose(P, t, q, press, gasp);
  P.gulW = { brace, press, gasp, jolt };
}
/* round 18 ("gul18", GUL_WRACK): the one big ring drives her body as it rolls over her (q: the squeeze at each part of her, gwpQ):
   arms over her head forced together and straight up the tube (at her sides they are crushed flat to them, above); legs pressed together;
   her trunk flexed by the ring on her chest and arched by it on her hips, writhing a little to the side; and a shudder (a fine tremor
   through her spine, shoulders and head, ~3.5 Hz) that grows with the pressure; the face strained (eyes screwed shut, teeth set, fear). The whole
   body, every part as the ring reaches it: nothing on one part alone. Pure in t. */
const WRP_FLEX = 0.3, WRP_SHUD = 0.018;
const periArmUp = (P, k, a0 = -1.3, t = null) => (GUL_PERI && P._aB ? sm(-0.5, -2.7, P._aB[k]) : sm(a0, -1.9, P[k][0])) * (t === null ? 1 : 1 - periClW(t));
// (r18 clamp, peri batch 1: under the gullet's clamp her arms are pinned down at her sides, not up over her head: raised, her hands led her
//  into the rows ahead and the wall laid on them switched on and off as their tips crossed each row, wrack_check's jitter p99 33 mm at 33.5)
function periClW(t) { if (!GUL_PERI) return 0; try { return GUL_CLAMP ? gulGulClamp(t) : 0; } catch (e) { return 0; } }
function gulWrackPose(P, t, q, press, gasp) {
  const qU = Math.max(q.hd, q.sh, 0.8 * q.ch), qT = Math.max(q.sh, q.ch, q.hp, q.th), qD = Math.max(q.hp, q.th, q.kn, 0.8 * q.ft);
  for (const [k, e, c, sg] of [["lSh", "lEl", "clawL", 1], ["rSh", "rEl", "clawR", -1]]) { const a = P[k], w = qU * periArmUp(P, k, -1.3, t);   // (only arms already over her head: forced together and straight)
    if (w > 0) { P[k] = [lerp(a[0], -2.95, 0.55 * w), lerp(a[1], sg * 0.14, 0.7 * w)]; P[e] = lerp(P[e], -0.12, 0.65 * w); P[c] = (P[c] || 0) * (1 - 0.5 * w); } }
  if (qD > 0) { const mh = (P.lHip + P.rHip) / 2, mk = (P.lKnee + P.rKnee) / 2; P.lHip = lerp(P.lHip, mh, 0.8 * qD); P.rHip = lerp(P.rHip, mh, 0.8 * qD); P.lKnee = lerp(P.lKnee, Math.min(mk, 0.45), 0.6 * qD); P.rKnee = lerp(P.rKnee, Math.min(mk, 0.42), 0.6 * qD); }
  P.spine += WRP_FLEX * (q.ch * (1 - 0.7 * q.hp) - 1.1 * q.hp * (1 - 0.5 * q.ch)); P.headX += 0.25 * WRP_FLEX * (q.sh - q.hp);
  P.spineZ = (P.spineZ || 0) + 0.12 * qT * Math.sin(gPh(t) * 1.7 + 2.0 * afbm(gPh(t) * 0.6, 181));
  const sh = WRP_SHUD * Math.min(1, 1.2 * press + 0.5 * qT), ph = gPh(t) * 22 + 2 * afbm(gPh(t) * 0.5, 182), n1 = Math.sin(ph), n2 = Math.sin(ph * 0.83 + 1.9), n3 = Math.sin(ph * 1.13 + 4.1);   // (~3.5 Hz, its phase wandering: a tremor, never frame-to-frame noise)
  P.spine += sh * n1; P.spineZ += 0.7 * sh * n2; P.headX += sh * n3; P.headY = (P.headY || 0) + 0.8 * sh * n2;
  P.lSh = [P.lSh[0] + sh * n2, P.lSh[1]]; P.rSh = [P.rSh[0] + sh * n3, P.rSh[1]];
  const strain = Math.max(press, 0.7 * qT) * (1 - gasp); P.squint = Math.max(P.squint || 0, strain); P.mouth = lerp(P.mouth, 0.16 + 0.06 * n1, 0.7 * strain); P.fear = Math.max(P.fear || 0, 0.85 * qT + 0.15);
}
/* round 16 ("b16g", BOLD_GUL; the lead's measure: through 26-30 s she glided in one held pose, and the choke held her still 1.6 s): a
   struggle that never stops in the gullet. A cycle (~0.75 s, its phase wandering) of brace -> push -> claw -> kick -> gasp: shoulders and
   elbows working in turn, the hips kicking, gasping; its size the more she is free (slack, a ring not on her) and
   never under GST_MIN (pinned by a ring, or in the choke, she still strains against it: effort, not stillness). Every 0.6 s window moves
   some joint by > 0.25 rad (tools: the scratch still.js). Fear and effort only; the whole body, no one part. */
const GST_MIN = 0.45;
/* round 18 r4 ("gul18", GUL_WRACK): the grip (12a5 gulGripOn) holds her the whole way down: her arms forced flat down her sides (elbows
   straight, hands at her hips), her legs pressed together, her tail flat along the backs of her legs; so every part of her is already inside
   the round bore and the wall never bulges round a hand, foot or tail. Her own struggle and the ring's drive are left only as a strain in
   them (WRP_PINF of it), plus the shudder. The arms come down once, as the squeeze takes her (T_SQUEEZE), and are held. Pure in t. */
const WRP_PIN = 0.92, WRP_PINF = 0.12;
const gulPinOn = (t) => (SPH_SLAM ? Math.max(sm(T_SQUEEZE - 0.15, T_SQUEEZE + 0.45, t), sm(THR_CL0, THR_CL1, t)) : sm(T_SQUEEZE - 0.15, T_SQUEEZE + 0.45, t)) * (1 - sm(T_SPHINCTER - 0.25, T_SPHINCTER + 0.35, t));
/* sph18 batch 3 (slam): from the gulp the throat clamps her: her arms pinned in against her body as soon as she is through the ring (as
   under gul18's grip, which takes over at the squeeze), the wall laid onto her drawn surface the whole way (12a gulThrClamp) */
const THR_CL0 = T_THROAT + 0.4, THR_CL1 = T_THROAT + 0.9;
/* (parent, the user: "always force that [her arms] and her tail against her body"; localStorage snaptrap-arms-tight = on (default) | off)
   through the gullet's waves an arm that is not up over her head is held along her side: her elbow no more than a few degrees bent, her
   upper arm no more than a few degrees off her trunk. Each crest used to fold her elbows ~100 degrees with her upper arms at her sides,
   so her forearms stood straight out from her body and the wall tented round them (the coil shot, 42-45 s) */
const ARMS_TIGHT = (() => { try { return localStorage.getItem("snaptrap-arms-tight") !== "off"; } catch (e) { return true; } })();
function gulArmTight(P, t) { const on = sm(T_SQUEEZE - 1.2, T_SQUEEZE - 0.6, t) * (1 - sm(T_SPHINCTER - 0.95, T_SPHINCTER - 0.05, t)); if (on <= 0) return;   // (the choke too: its fold stood her forearms straight out, 42.8 / 45.2)
  for (const [k, e, sg] of [["lSh", "lEl", 1], ["rSh", "rEl", -1]]) { const a = P[k], w = on * sm(-1.7, -1.1, a[0]); if (w <= 0) continue;
    P[k] = [lerp(a[0], Math.max(a[0], -0.12), w), lerp(a[1], sg * Math.min(0.06, Math.abs(a[1])), w)]; P[e] = lerp(P[e], Math.max(P[e], -0.2), w); } }
function gulGripPin(P, t) {
  let wa, wl, wt; if (GUL_PERI) { const Q = periPinQ(t); wa = WRP_PIN * Q.a; wl = WRP_PIN * Q.l; wt = WRP_PIN * Q.tl; } else wa = wl = wt = WRP_PIN * gulPinOn(t);
  const w = Math.max(wa, wl, wt); if (w <= 0) return;
  const sh = WRP_SHUD * (0.6 + 0.4 * Math.sin(gPh(t) * 1.3 + afbm(gPh(t) * 0.4, 191))), ph = gPh(t) * 22 + 2 * afbm(gPh(t) * 0.5, 182), n2 = Math.sin(ph * 0.83 + 1.9), n3 = Math.sin(ph * 1.13 + 4.1);
  if (wa > 0) for (const [k, e, c, sg, n] of [["lSh", "lEl", "clawL", 1, n2], ["rSh", "rEl", "clawR", -1, n3]]) { const a = P[k];
    if (GUL_PERI) { const ov = periArmUp(P, k, -1.2, t), x0 = lerp(-0.06, -2.95, ov), y0 = sg * lerp(0.02, 0.14, ov);   // (peri: arms already up over her head, braced against the wave coming, are pinned there, together, straight up the tube)
      const pf = WRP_PINF * (1 - periClW(t));   // (r18 clamp, peri batch 1: under the clamp no strain left of her raised arms: 12% of them stood her forearms up off her body)
      P[k] = [lerp(a[0], x0 + pf * (a[0] - x0), wa) + sh * n * wa, lerp(a[1], y0, wa)]; P[e] = lerp(P[e], -0.12 + pf * (P[e] + 0.12), wa); P[c] = (P[c] || 0) * (1 - 0.7 * wa); continue; }
    P[k] = [lerp(a[0], -0.06 + WRP_PINF * (a[0] + 0.06), w) + sh * n, lerp(a[1], sg * 0.02, w)]; P[e] = lerp(P[e], -0.12 + WRP_PINF * (P[e] + 0.12), w); P[c] = (P[c] || 0) * (1 - 0.7 * w); }
  const mh = WRP_HIP + WRP_PINF * ((P.lHip + P.rHip) / 2 - WRP_HIP), mk = WRP_KNEE + WRP_PINF * ((P.lKnee + P.rKnee) / 2 - WRP_KNEE);   // (legs straight down the tube, together: knees bent or hips flexed stood her feet and knees out past the bore)
  P.lHip = lerp(P.lHip, mh, wl); P.rHip = lerp(P.rHip, mh, wl); P.lKnee = lerp(P.lKnee, mk, wl); P.rKnee = lerp(P.rKnee, mk, wl);
  if (LAB19) { const dq = 0.08 * wl * Math.sin(gPh(t) * 1.1 + 1.7 * afbm(gPh(t) * 0.3, 413)); P.lKnee += dq; P.rKnee -= dq; }   // (lab19, qa20 #28: held to one mean the knees read as a single straight pair; they trade a few degrees about it, the mean (the bore's fit) kept)
  P.tailBase = lerp(P.tailBase, WRP_TAIL, wt); P.flail = (P.flail || 0) * (1 - 0.8 * w);
}
/* round 18 r6 (peri): how hard the wave pins each part of her, 0..1 (eased with the squeeze there, with half the spring-back's hold): arms (a),
   legs (l), tail (tl), her root drawn onto the axis (c: while the wave is anywhere on her, her feet included). Averaged over +-0.24 s (a triangle,
   centred a little early so a limb is in before the wall closes on it): where she claws back up the tube against it, the wave crossed her knees
   in 0.1 s and the raw weights stepped (her root 118 m/s2). Memoised on t */
const _ppq = { t: NaN, a: 0, l: 0, tl: 0, c: 0 }, _ppr = { a: 0, l: 0, tl: 0, c: 0 }, PPQ_K = [[-2, 1], [-1, 2], [0, 3], [1, 2], [2, 1]];
function periPinRaw(t) { const m0 = herM(t), Q = {};
  for (const k in GWP_PART) Q[k] = gulSqueezeAt(t, m0 + GWP_PART[k], WR_TAIL);
  const w = (x) => sm(0.05, 0.5, x);
  _ppr.a = w(Math.max(0.6 * Q.hd, Q.sh, Q.ch, 0.7 * Q.hp)); _ppr.l = w(Math.max(Q.th, Q.kn, 0.8 * Q.ft)); _ppr.tl = w(Math.max(Q.hp, Q.th, Q.kn)); _ppr.c = w(Math.max(Q.sh, Q.ch, Q.hp, Q.th, Q.kn, 0.8 * Q.ft)); return _ppr; }
function periPinQ(t) { if (_ppq.t === t) return _ppq;   // (mob20: memo, 01_core. A hit leaves what a fresh run leaves: _ppq at t, and the wave's rings at t (gulWave(t) below))
  if (!PERF_MEMO) return periPinQ0(t);
  const C = periPinQ.C || (periPinQ.C = tmNew(10, 4)), i = tmI(t, C);
  if (C.k[i] === t) { const o = i * 4, V = C.v; gulWave(t);
    if (PERF_MEMO_CHK) { const gt = _gw.t; _ppq.t = NaN; periPinQ0(t); memoChk("periPinQ a", t, V[o], _ppq.a); memoChk("periPinQ l", t, V[o + 1], _ppq.l); memoChk("periPinQ tl", t, V[o + 2], _ppq.tl); memoChk("periPinQ c", t, V[o + 3], _ppq.c); memoChk("periPinQ wave t", t, gt, _gw.t); }
    _ppq.a = V[o]; _ppq.l = V[o + 1]; _ppq.tl = V[o + 2]; _ppq.c = V[o + 3]; _ppq.t = t; return _ppq; }
  periPinQ0(t); if (_ppq.t === t) { const o = i * 4, V = C.v; V[o] = _ppq.a; V[o + 1] = _ppq.l; V[o + 2] = _ppq.tl; V[o + 3] = _ppq.c; C.k[i] = t; } return _ppq;
}
function periPinQ0(t) { let a = 0, l = 0, tl = 0, c = 0;
  for (const [k, wt] of PPQ_K) { const r = periPinRaw(t + 0.06 + 0.12 * k); a += wt * r.a; l += wt * r.l; tl += wt * r.tl; c += wt * r.c; }
  gulWave(t); const on = gulPinOn(t), hold = Math.max(chokeSt(t), slamSt(t)), f = (x) => on * Math.max(x / 9, hold);   // (the choke's and the slam's holds at t, not averaged: averaged, the slam's own ramp rocked the centring)
  let cl = 0; try { cl = GUL_CLAMP ? on * gulGulClamp(t) : 0; } catch (e) {}   // (r18 clamp, peri batch 1: while the gullet's clamp lies on her it pins her arms, legs and tail between the waves too: freed, her flailing arm shook the wall laid on it)
  _ppq.a = Math.max(f(a), cl); _ppq.l = Math.max(f(l), cl); _ppq.tl = Math.max(f(tl), cl); _ppq.c = f(c); _ppq.t = t; return _ppq; }
const WRP_TAIL = 0.35, WRP_TCURL = 0.0, WRP_HIP = -0.08, WRP_KNEE = 0.12;
function gulStruggle(P, t) {
  const on = sm(T_THROAT + 0.8, T_THROAT + 1.4, t) * (1 - sm(T_SPHINCTER - 0.5, T_SPHINCTER - 0.1, t)) * (BOLD_GULP ? sm(T_SQUEEZE - 0.6, T_SQUEEZE - 0.1, t) : 1); if (on <= 0) return;   // (with b16t's bold gulp its collar cycle, bgStruggle, has the throat: this takes over as it hands off)
  const W = P.gulW, pin = W ? Math.max(W.press, 0.6 * W.brace) : 0.3, A = on * lerp(1, GUL_WRACK ? 0.3 : GST_MIN, clamp(pin, 0, 1)) * (1 + 0.2 * chokeSt(t));   // (round 18 wrack: pinned under the ring her own struggle gives way to its drive and the shudder)
  const ph = gPh(t) * 6.0 + 1.8 * afbm(gPh(t) * 0.5, 171), c = Math.sin(ph), c2 = Math.sin(ph * 0.5 + 1.1), k = Math.sin(ph * 1.27 + 2.4 * afbm(gPh(t) * 0.8, 172));
  P.lSh = [P.lSh[0] + 0.14 * A * c, P.lSh[1]]; P.rSh = [P.rSh[0] - 0.14 * A * c, P.rSh[1]];   // push, the arms working against each other (pitch only: their spread swept a braid out of her proxy, the PS1 gullet 34.95)
  P.lEl += 0.24 * A * Math.max(0, c); P.rEl += 0.24 * A * Math.max(0, -c);                                         // claw: the forearms drawn in and driven out
  P.clawL = Math.max(P.clawL || 0, 0.5 * A * (0.5 + 0.5 * c)); P.clawR = Math.max(P.clawR || 0, 0.5 * A * (0.5 - 0.5 * c));
  const Ak = on * lerp(1, 0.2, clamp(pin, 0, 1));   // (the legs kick the more she is free)
  P.lHip += 0.14 * Ak * k; P.rHip -= 0.14 * Ak * k;   // kick, from the hips (a knee bent in the kick drove a foot through the wall: 906 m/s2 at 25.9 in a run from the gulp)
  // (no head wrench: the head's motion flicked a braid through the wall, 34.95 PS1 / 45.25 detailed)
  P.mouth = lerp(P.mouth, 0.7 + 0.25 * Math.max(0, Math.sin(ph * 0.5 - 0.8)), 0.25 * A); P.fear = Math.max(P.fear || 0, 0.6 * A);   // effort, gasps between
}
/* lab19 (round 19, with clamp18's snaptrap-gul-legs=held): the gullet pins her legs together, so the kicking (and the per-frame jolts
   that rode on it: her feet reversed 7 mm a frame, p99, 30-32, which the held wall copied) is scaled right down to small strained
   flexes on slow noise: thighs and knees held a little bent, together. Read off the same localStorage key as 12a's GUL_LEGHOLD */
/* open22 (parent): "From below: her legs kick" showed her legs hanging nearly still (the hold above). For that shot only (KICK_LEN s from its
   cut, bgBite(4.5)) she kicks: KICK_N big alternating scissor strokes, a knee driven up as the other leg stamps down straight, each stroke
   slower and smaller than the last as the collar takes her, ending back in the hold's pose. Eased in from just before the cut so the shot
   opens mid-kick. [thigh swing, knee drive, how much of the swing is left at the end] */
const KICK_LEN = 1.5, KICK_N = 3.5, KICK_AMP = [0.42, 0.75, 0.3];
function kick22(P, t) { if (!KICK22 || !BOLD_GULP) return; let t0; try { t0 = bgBite(4.5); } catch (e) { return; }
  const u = (t - t0) / KICK_LEN; if (u < -0.12 || u > 1.1) return; const uc = clamp(u, 0, 1);
  const w = sm(-0.12, 0.02, u) * (1 - sm(0.9, 1.1, u)), amp = lerp(1, KICK_AMP[2], sst(uc));
  const ph = 2 * Math.PI * KICK_N * (uc - 0.3 * uc * uc) / 0.7, s = Math.sin(ph), up1 = Math.max(0, s), up2 = Math.max(0, -s);   // (slowing: the last stroke takes twice the first's time)
  P.lHip = lerp(P.lHip, -0.45 - KICK_AMP[0] * amp * s, w); P.rHip = lerp(P.rHip, -0.45 + KICK_AMP[0] * amp * s, w);
  P.lKnee = lerp(P.lKnee, 0.3 + KICK_AMP[1] * amp * up1 * up1, w); P.rKnee = lerp(P.rKnee, 0.3 + KICK_AMP[1] * amp * up2 * up2, w); }
const LEGHOLD19 = (() => { try { return localStorage.getItem("snaptrap-gul-legs") !== "loose"; } catch (e) { return true; } })();
function gulLegHold(P, t) { if (!LAB19 || !LEGHOLD19) return;
  const w = 0.92 * sst(sm(T_THROAT + 0.5, T_THROAT + 1.0, t)) * (1 - sst(sm(T_SPHINCTER - 1.4, T_SPHINCTER - 0.6, t))); if (w <= 0) return;
  const f1 = afbm(gPh(t) * 0.7, 401), f2 = afbm(gPh(t) * 0.6, 403), st = Math.max(0, afbm(gPh(t) * 0.45, 405));   // (slow: strain, then give)
  P.lHip = lerp(P.lHip, -0.3 + 0.07 * f1 - 0.06 * st, w); P.rHip = lerp(P.rHip, -0.28 + 0.07 * f2 - 0.06 * st, w);
  P.lKnee = lerp(P.lKnee, 0.4 + 0.1 * Math.max(0, f1) + 0.08 * st, w); P.rKnee = lerp(P.rKnee, 0.38 + 0.1 * Math.max(0, f2) + 0.08 * st, w);
  /* (r20, qa20 #28: held like that she read as a plank for 23 s. She fights the hold: surges of effort that peak as each ring passes over her
     (W.press / brace, 10_pose gulWrack), slow enough to read, never a shiver: knees driven up in turn (up to ~17 deg more), the thighs scissoring
     and twisting (the feet a few cm), both hips bucking against the ring, and between the rings a weaker, slower working) */
  const W = P.gulW, rg = W ? clamp(Math.max(W.press, 0.6 * W.brace), 0, 1) : 0, e = sst(rg), sg = w * (0.3 + 0.7 * e);
  const ph = gPh(t) * 4.3 + 2.0 * afbm(gPh(t) * 0.4, 407), sc = Math.sin(ph), sc2 = Math.sin(ph * 0.73 + 1.3), tw = Math.sin(ph * 1.31 + 0.5), bk = w * e * Math.max(0, Math.sin(gPh(t) * 6.2 + 1.5 * afbm(gPh(t) * 0.5, 409)));
  // (r20, parent / clamp18: the hold wins: the surges are crushed back, never legs getting free. Her feet kept within ~24 cm (they went to 39):
  //  both knees drive up together with only a little alternation, the scissor and twist small, the thighs squeezed together on each surge)
  const kU = sg * (0.05 + 0.24 * e);
  /* (r21 qa20 #28: through eleven gullet shots her knees read as one straight pair, both 22-26 deg and within 5 of each other. Now one leg
     drawn up as the other slides down, trading slowly (a few seconds a trade, uneven), never in step) */
  const dk = w * 0.16 * Math.sin(t * 0.95 + 2.2 * afbm(t * 0.22, 411)), dk2 = w * 0.05 * Math.sin(t * 1.7 + 1.1);
  P.lKnee += dk + dk2 + 0.04 * w; P.rKnee += -dk + 0.04 * w; P.lHip -= 0.55 * dk + 0.4 * dk2; P.rHip += 0.55 * dk;
  P.lKnee += kU * (0.75 + 0.25 * sc); P.rKnee += kU * (0.75 - 0.25 * sc);
  P.lHip += sg * 0.05 * sc2 - 0.13 * bk - 0.5 * kU * 0.75; P.rHip -= sg * 0.05 * sc2 + 0.13 * bk + 0.5 * kU * 0.75;   // (the hips flex with the knees, so the feet come up along her, not out)
  P.lHipY = sg * 0.06 * tw; P.rHipY = -sg * 0.06 * Math.sin(ph * 1.31 + 1.6); P.lHipZ = sg * 0.03 * e; P.rHipZ = -sg * 0.03 * e;   // (pressed together under the ring)
  P.lFtY = sg * 0.28 * Math.sin(ph * 1.7 + 0.4); P.rFtY = -sg * 0.28 * Math.sin(ph * 1.7 + 2.0);
  P.fear = Math.max(P.fear || 0, e * w); }
function swallowPose(P, t) {
  const P0h = P.hip.clone(), P0p = P.pitch, P0y = P.yaw;
  const slide = sm(T_IN - 0.3, T_IN + 0.7, t), gulp = sm(T_GULP, T_GULP + 0.45, gulpW(t)), s = herS(t);
  const fall = sm(T_FALL, T_SPLASH, t), land = sm(T_SPLASH, tsto(T_SPLASH, 0.5), t), crawl = sm(tsto(T_POUND, -0.7), tsto(T_POUND, -0.05), t);
  const pound = sm(tsto(T_POUND, -0.05), tsto(T_POUND, 0.25), t) * (1 - sm(tsto(T_STAB, -0.55), tsto(T_STAB, -0.4), t)), grab = sm(tsto(T_STAB, -0.5), tsto(T_STAB, -0.25), t), stab = sm(tsto(T_STAB, -0.1), T_STAB, t), stuck = sm(tsto(T_STAB, 0.1), tsto(T_STAB, 0.5), t);
  const clench = sm(T_CLENCH, tsto(T_CLENCH, 1.4), t), still = sm(tsto(T_STILL, -0.6), tsto(T_STILL, 0.7), t), sq = pulse(T_SQUEEZE, 1.0, t);
  const throat = PIT.clone().setY(-3.05).addScaledVector(away, 0.2), poolY = poolYAt(t);
  P.ikL = P.ikR = null; P.twist = 0; P.ear = -1; P.fear = 1; P.crouchKnee = 0; P.flail = 1; P.tailBase = 1.6;
  if (t < T_THROAT + 0.45) { const tq = openPh(t);                                                 // she slides off the wall onto her back at the bottom, head up the slope, eyes on the shut jaws; then the floor opens
    P.hip.copy(P0h).lerp(throat, easeIn(slide));
    const Q = {}; orientAlong(Q, away.clone().multiplyScalar(0.72).add(new V(0, 0.69, 0)), true);
    P.pitch = lerp(P0p, Q.pitch, slide); P.yaw = lerp(P0y, Q.yaw, slide); P.roll = 0.08 * Math.sin(tq * 7) * slide;
    const c = tq * 6;
    P.lSh = [lerp(-3.05, -2.3 + 0.3 * Math.sin(c), slide), lerp(0.3, 0.7, slide)]; P.rSh = [lerp(-3.05, -2.3 + 0.3 * Math.sin(c + 2), slide), lerp(-0.3, -0.7, slide)]; P.lEl = P.rEl = lerp(-0.1, -0.9, slide);
    // knees drawn up: the bottom of the funnel is too narrow for her legs straight (they would run into the far wall)
    P.lHip = lerp(-0.3, -1.05 + 0.2 * Math.sin(tq * 5), slide); P.rHip = lerp(-0.2, -0.9 - 0.2 * Math.sin(tq * 5), slide); P.lKnee = lerp(0.4, 1.7, slide); P.rKnee = lerp(0.3, 1.5, slide);
    P.tailBase = lerp(1.6, 0.5, slide);                                     // the tail tucked down along her legs, not into the wall behind her
    P.headX = lerp(-0.5, -0.35, slide); P.headY = 0.25 * Math.sin(tq * 1.7) * slide; P.mouth = lerp(0.9, 0.45 + 0.25 * Math.sin(tq * 5), slide); P.squint = 0.3 * (1 - slide); P.spine = -0.1 * slide;
    if (gulp > 0) {                                                        // the gulp: the throat parts and she drops into it, feet first, arms flying up
      const pt = gulletCurve.getPointAt(Math.max(s, 0.085 / GUL_LEN)); const Q2 = {}; orientAlong(Q2, gulletCurve.getTangentAt(0.17 / GUL_LEN).negate(), true);
      P.hip.lerp(pt, gulp); P.pitch = lerp(P.pitch, Q2.pitch, gulp); P.yaw = lerp(P.yaw, Q2.yaw, gulp);
      P.lSh = [lerp(P.lSh[0], -2.9, gulp), lerp(P.lSh[1], 0.5, gulp)]; P.rSh = [lerp(P.rSh[0], -2.9, gulp), lerp(P.rSh[1], -0.5, gulp)]; P.lEl = lerp(P.lEl, -0.2, gulp); P.rEl = lerp(P.rEl, -0.2, gulp);
      P.mouth = lerp(P.mouth, 1, gulp); P.headX = lerp(P.headX, -0.8, gulp); P.lKnee = lerp(P.lKnee, 0.2, gulp); P.rKnee = lerp(P.rKnee, 0.2, gulp);
      P.lHip = lerp(P.lHip, -0.2, gulp); P.rHip = lerp(P.rHip, -0.2, gulp); P.tailBase = lerp(P.tailBase, 0.35, gulp);
      const hw = gulpHold(t);                                              // open21, the gulp look: caught at the chest, she slaps her hands out onto the funnel's wall and shoves up against it, head back, eyes up the pit; then it takes her
      if (hw > 0) { const u = (t - (T_GULP + GULP_H)) / GULP_X, hv = sm(0.3, 0.62, u) * (1 - sm(0.8, 0.98, u));
        P.lSh = [lerp(P.lSh[0], -2.2 - 0.18 * hv, hw), lerp(P.lSh[1], -0.6, hw)]; P.rSh = [lerp(P.rSh[0], -2.05 - 0.2 * hv, 0.92 * hw), lerp(P.rSh[1], 0.55, 0.92 * hw)];
        P.lEl = lerp(P.lEl, -0.95 + 0.6 * hv, hw); P.rEl = lerp(P.rEl, -1.05 + 0.65 * hv, 0.92 * hw);
        P.headX = lerp(P.headX, -1.0, hw); P.spine = (P.spine || 0) - 0.16 * hw * hv; P.mouth = lerp(P.mouth, 0.55 + 0.3 * hv, hw); }
    }
    return;
  }
  if (t < T_FALL) {                                                        // the gullet: pinned, worked down in stages (herS), each with its own fight
    const pt = gulletCurve.getPointAt(s), tn = gulletCurve.getTangentAt(s), gu = gulletUp(s);
    P.hip.copy(pt).addScaledVector(gu, -0.06 + 0.03 * Math.sin(gPh(t) * 4));
    // along the chord through her (half a metre either way), not the tangent at her hips: round the coil's bends she lies along the tube
    const sA = clamp(s - 0.45 / GUL_LEN, 0, 1), sB = clamp(s + 0.45 / GUL_LEN, 0, 1), dCh = gulletCurve.getPointAt(sA).sub(gulletCurve.getPointAt(sB));
    orientAlong(P, dCh.lengthSq() > 1e-6 ? dCh : tn.clone().negate(), true); P.roll = 0.14 * Math.sin(gPh(t) * 4.5) + 0.22 * Math.sin(gPh(t) * 1.6);
    sphAlign(P, t);
    /* fighting the squeeze. Three things she does, cross-faded by a slow restless clock so no two seconds are alike:
       climb (clawing back up the slick wall hand over hand), brace (elbows and knees jammed out against the walls, shaking),
       buck (back arched, heels drumming). The stages take her over in turn (gulSq / gulDrive are the walls' clock):
       held   the ring clamps on her in beats: folded small on each one, straining elbows-out against it between them
       shoved the ring behind her drives her on: arms dragged up over her head
       brace  she jams knees and elbows into the walls and claws back up the tube hand over hand, head back, looking up it
       slip   it takes her back down, faster than she climbed: arms trailing up over her head, legs out straight
       last   the last squeeze into the cardia: legs forced together and straight, arms pinned in, chin down, then a gasp as it lets up */
    const gs = gulSq(t), beat = gulBeat(t);
    const held = sm(T_SQUEEZE - 0.05, T_SQUEEZE + 0.15, t) * (1 - sm(T_SHOVE - 0.2, T_SHOVE + 0.15, t));
    const braceSt = sm(T_BRACE - 0.15, T_BRACE + 0.3, t) * (1 - sm(T_SLIP - 0.12, T_SLIP + 0.1, t));
    const slipSt = sm(T_SLIP - 0.08, T_SLIP + 0.12, t) * (1 - sm(T_SLIP + 0.75, T_CARDIA - 0.05, t));
    const lastSt = sm(T_CARDIA - 0.1, T_CARDIA + 0.3, t) * (1 - sm(T_SPHINCTER - 0.4, T_SPHINCTER - 0.1, t));
    const gasp = spr(T_SPHINCTER - 0.38, 0.12, t, 0.6) * (1 - sm(T_SPHINCTER + 0.1, T_SPHINCTER + 0.5, t));
    const sqS = Math.max(spr(T_SQUEEZE - 0.03, 0.1, t, 0.55) * (1 - sm(T_SQUEEZE + 0.4, T_SQUEEZE + 0.95, t)), held * (0.35 + 0.65 * beat), lastSt * (0.45 + 0.55 * beat));
    const n1 = afbm(gPh(t) * 0.95, 91), n2 = afbm(gPh(t) * 0.8 + 3.1, 92), exh = sm(T_SLIP + 0.5, T_SPHINCTER + 0.3, t);
    let climb = sm(-0.1, 0.35, n1) * (1 - 0.6 * exh), brace = sm(-0.1, 0.35, -n1) * sm(-0.3, 0.2, n2), buck = sm(0.05, 0.45, -n2) * (1 - 0.5 * exh);
    climb = lerp(climb * (1 - held), 1, braceSt); brace = lerp(lerp(brace, 1, held * (1 - beat)), 0.75, braceSt); buck *= (1 - held) * (1 - braceSt) * (1 - lastSt);
    const wave = Math.pow(0.5 + 0.5 * Math.sin(gPh(t) * 4.1 - 1.2), 3), fold = clamp(sqS + 0.35 * wave * (1 - sqS) * (1 - braceSt) + 0.25 * gs * (1 - sqS), 0, 1.1);   // the walls working: a ripple every second and a half, and the clamp's beats
    /* (the claw and pedal clocks speed up while she braces: as phase = rate x integral, not t x rate, which chirped through hundreds of rad/s
       while braceSt ramped (t ~ 26 s): the arms and legs sawtoothed at the brace and the slip. braceSt's two ramps never overlap.) */
    const braceI = smI(T_BRACE - 0.15, T_BRACE + 0.3, t) - smI(T_SLIP - 0.12, T_SLIP + 0.1, t);
    const c = 9.5 * t + 3.5 * braceI + 2 * afbm(gPh(t) * 0.7, 93), hl = Math.pow(Math.max(0, Math.sin(c)), 1.4), hr = Math.pow(Math.max(0, -Math.sin(c)), 1.4), shk = (GUL_PERI ? 0.75 * avnoise(gPh(t) * 3, 94) + 0.25 * avnoise(gPh(t) * 6.2 + 3.1, 95) : afbm(gPh(t) * 23, 94)) * (1 + 0.8 * braceSt + 0.8 * held);   // (r7 review, peri: no shake: noise at 23 Hz and its octaves to 100 Hz shook her arms frame to frame (her hand 5-10 mm, 30.6); a slow tremor)
    // arms: reach-drag-reach up the wall / elbows out, palms flat, trembling / thrown wide as her back arches
    let lS0 = lerp(-0.5, -2.75 + 0.95 * hl, climb), rS0 = lerp(-0.5, -2.75 + 0.95 * hr, climb), lS1 = 0.2 + 0.12 * climb, rS1 = -0.2 - 0.12 * climb, lE = lerp(-0.7, -0.35 - 0.9 * hl, climb), rE = lerp(-0.7, -0.35 - 0.9 * hr, climb);
    lS0 = lerp(lS0, -0.95 + 0.07 * shk, brace * (1 - braceSt)); rS0 = lerp(rS0, -0.95 - 0.07 * shk, brace * (1 - braceSt)); lS1 = lerp(lS1, 0.62, brace); rS1 = lerp(rS1, -0.62, brace);
    lE = lerp(lE, -1.5 + 0.1 * shk, brace * (1 - braceSt)); rE = lerp(rE, -1.5 - 0.1 * shk, brace * (1 - braceSt));
    const bk = Math.sin(gPh(t) * 12.5 + 3 * n2);
    lS0 += 0.35 * buck * bk; rS0 -= 0.35 * buck * bk; lS1 += 0.2 * buck; rS1 -= 0.2 * buck;
    // the squeeze folds her: forearms crushed up against her chest, knees forced together, spine curled, chin driven down
    lS0 = lerp(lS0, -0.55, fold); rS0 = lerp(rS0, -0.5, fold); lS1 = lerp(lS1, 0.06, fold); rS1 = lerp(rS1, -0.06, fold); lE = lerp(lE, -2.0 + 0.06 * shk, fold); rE = lerp(rE, -1.9 - 0.06 * shk, fold);
    // losing it: the arms trail up over her head, claws dragging, as the tube takes her back down
    const sl = slipSt * (1 - fold), drag = Math.sin(gPh(t) * 14);
    lS0 = lerp(lS0, -2.85 + 0.12 * drag, sl); rS0 = lerp(rS0, -2.8 - 0.12 * drag, sl); lS1 = lerp(lS1, 0.28, sl); rS1 = lerp(rS1, -0.28, sl); lE = lerp(lE, -0.45 - 0.15 * drag, sl); rE = lerp(rE, -0.45 + 0.15 * drag, sl);
    P.lSh = [lS0, lS1]; P.rSh = [rS0, rS1]; P.lEl = lE; P.rEl = rE;
    // legs: pedalling for purchase in bursts, heels drumming when she bucks, knees jammed wide when she braces
    const kph = 10.5 * t + 4 * braceI + 2.5 * afbm(gPh(t) * 0.85, 95), kamp = 0.2 + 0.5 * buck + 0.25 * climb + 0.25 * braceSt, kb2 = Math.sin(kph);
    P.lHip = -0.25 + 0.3 * kamp * kb2 - 0.3 * brace; P.rHip = -0.25 - 0.3 * kamp * kb2 - 0.3 * brace; P.lKnee = 0.3 + 0.75 * kamp * Math.max(0, kb2) + 0.5 * brace; P.rKnee = 0.3 + 0.75 * kamp * Math.max(0, -kb2) + 0.5 * brace;
    P.lHip = lerp(P.lHip, -0.75, fold * 0.8 * (1 - lastSt)); P.rHip = lerp(P.rHip, -0.7, fold * 0.8 * (1 - lastSt)); P.lKnee = lerp(P.lKnee, 1.25, fold * 0.8 * (1 - lastSt)); P.rKnee = lerp(P.rKnee, 1.2, fold * 0.8 * (1 - lastSt));
    const st = Math.max(sl, lastSt * 0.85);                                  // legs out straight and together: sliding back, and forced down feet first into the cardia
    P.lHip = lerp(P.lHip, -0.12 + 0.06 * Math.sin(gPh(t) * 17), st); P.rHip = lerp(P.rHip, -0.1 - 0.06 * Math.sin(gPh(t) * 17), st); P.lKnee = lerp(P.lKnee, 0.15 + 0.1 * sl * Math.max(0, kb2), st); P.rKnee = lerp(P.rKnee, 0.12 + 0.1 * sl * Math.max(0, -kb2), st);
    P.twist = 0.45 * afbm(gPh(t) * 1.7, 96) * (1 - fold) * (0.5 + 0.5 * buck); P.spineY = -0.3 * afbm((gPh(t) - 0.12) * 1.7, 96) * (1 - fold); P.spineZ = 0.14 * afbm(gPh(t) * 2.1, 97) * (1 - fold);
    P.roll = 0.12 * Math.sin(gPh(t) * 4.5) + 0.2 * Math.sin(gPh(t) * 1.6) + 0.14 * afbm(gPh(t) * 2.6, 98) * buck;
    P.hip.addScaledVector(gu, 0.035 * buck * Math.max(0, bk) - 0.02 * fold);
    P.spine = -0.12 - 0.3 * buck * (0.6 + 0.4 * bk) + 0.34 * fold + 0.12 * brace - 0.1 * braceSt; P.headX = -0.55 + 0.15 * Math.sin(gPh(t) * 3) - 0.3 * buck + 0.55 * fold + 0.2 * climb * afbm(gPh(t) * 2.9, 99);
    P.headX = lerp(P.headX, -0.85 + 0.1 * Math.sin(gPh(t) * 6), braceSt * (1 - fold)); P.headX = lerp(P.headX, -0.7, sl);   // head back, eyes up the tube at where she is climbing to / what she is losing
    P.headX = lerp(P.headX, -0.45 + 0.12 * beat, 0.8 * Math.max(held, lastSt));   // in the ring's grip the body folds but the head goes back, face up the tube, fighting for air
    const vSh = valveSh(t), vHip = valveHip(t), vThru = sm(T_VALVE + 1.7, T_VALVE + 1.95, t) * (1 - sm(T_DUCT - 0.2, T_DUCT + 0.35, t)), dSt = ductSt(t), chS = chokeSt(t), cSh = cardSh(t);
    const thrP = sm(T_THROAT + 0.45, T_THROAT + 0.6, t) * (1 - sm(T_SQUEEZE - 0.1, T_SQUEEZE + 0.1, t));   // the throat's ring working her through, a pump at a time
    const slamJ = sm(T_SLAM - 0.1, T_SLAM, t) * (1 - sm(T_SLAM + 0.3, T_SLAM + 0.5, t));
    const jo = gulJolt(t) * Math.max(held, lastSt, vSh, vHip, dSt, chS * (1 - chokeHush(t)), 0.8 * thrP * (1 - 0.6 * chewEnv("thr", t)), slamJ, 0.35 * chewEnv("car", t) * (1 - sm(CHEW_MK[CHEW_N - 1] - 0.15, CHEW_MK[CHEW_N - 1] - 0.05, t)));   // (her legs hang in the stomach: a hard jolt threw its neck about)   // each blow of the ring lands on her: knocked on down the tube, head snapped forward, curled up on it
    P.hip.addScaledVector(tn, 0.035 * jo); P.headX += 0.32 * jo; P.spine += 0.18 * jo;
    P.headY = 0.38 * afbm(gPh(t) * 1.8, 100) * (1 - 0.6 * fold) * (1 - 0.5 * braceSt); P.headZ = 0.1 * Math.sin(gPh(t) * 6) * sqS + 0.14 * afbm(gPh(t) * 2.4, 89) * buck;
    P.mouth = 0.5 + 0.5 * Math.abs(Math.sin(gPh(t) * 5.5)); P.mouth = lerp(P.mouth, 0.15, sqS); P.mouth = lerp(P.mouth, 0.2, braceSt); P.mouth = lerp(P.mouth, 1, Math.max(sl, gasp));
    P.squint = 0.85 * sqS + 0.2 * Math.max(0, Math.sin(gPh(t) * 5)) + 0.5 * braceSt + 0.4 * jo;
    P.mouth = lerp(P.mouth, 0.55, 0.7 * jo);                                // the breath driven out of her
    for (const a of [P.lSh, P.rSh]) a[1] *= 1 - 0.5 * jo;                   // elbows crushed in against her
    P.lEl -= 0.25 * jo; P.rEl -= 0.25 * jo;
    P.tailBase = 0.35;                                                      // the tail trails down the tube along her legs
    const shove = spr(T_SHOVE, 0.14, t, 0.5) * (1 - sm(T_SHOVE + 0.45, T_SHOVE + 0.95, t));   // spat on down the tube: arms dragged up over her head behind her
    P.lSh[0] = lerp(P.lSh[0], -2.5, shove * 0.7); P.rSh[0] = lerp(P.rSh[0], -2.6, shove * 0.7); P.lEl = lerp(P.lEl, -0.3, shove * 0.7); P.rEl = lerp(P.rEl, -0.3, shove * 0.7); P.spine -= 0.15 * shove;
    if (gasp > 0) { P.headX = lerp(P.headX, -0.75, gasp); P.spine = lerp(P.spine, -0.2, gasp); P.squint = lerp(P.squint, 0.1, gasp); }   // it lets up for a breath: chin up, a gasp
    gulletStages(P, t, { vSh, vHip, vThru, dSt, chS, cSh, jo, shk });
    { const sl = slvSlam(t); if (sl > 1e-3) { P.hip.addScaledVector(tn, 0.014 * sl).addScaledVector(gu, -0.006 * sl); P.roll += 0.05 * sl * Math.sin(gPh(t) * 17); } }   // each ring's slam jolts her
    if (PULSE_HIT) pulsePose(P, t, tn, gu);
    if (GUL_PERI) P._aB = { lSh: P.lSh[0], rSh: P.rSh[0] };   // (r7 review, peri: up or at her sides is read off her arm as it was before any of these (here, gulWrackPose, gulPinPose), over a wide band: each read the last one's output over 0.6 rad and her arm snapped up 1.1 rad a frame (27.69))   (taken here, not in gulWavePose: that returns early when the waves are off, the choke, and without it each read the last one's output again: her arms dropped 2.5 rad in 5 frames, 44.47)
    if (GULWAVE) gulWavePose(P, t, tn, gu);
    if (BOLD_GULP) { const thr = sm(T_THROAT + 0.3, T_THROAT + 0.5, t) * (1 - sm(T_SQUEEZE - 0.6, T_SQUEEZE - 0.25, t)); const bt4 = Math.pow(chewPose("thr", t), 4), btH = chewPoseH("thr", t, 4);   // (btH, lab19: her head's share of the bite eased, chewPoseH)
      bgStruggle(P, t, thr * (1 - sm(T_SQUEEZE - 1.2, T_SQUEEZE - 0.6, t)), bt4, btH); }   // (it lets go of the struggle before the throat stage hands her to the squeeze: blending both swept an arm across the frame in one frame)   // (round 16: her struggle in the collar, gulletStages)
    if (BOLD_GUL) gulStruggle(P, t);
    if (GUL_WRACK) gulGripPin(P, t);                                       // (gul18 r4: the grip pins her arms, legs and tail)
    spsPose(P, t, tn);                                                     // (sph18: each slam of a sphincter carries through her)
    spsSlide(P, t);                                                        // (sph18: the slow slide out of the cardia)
    spsLegs(P, t);                                                         // (sph18b: no wide-split legs through the cardia)
    spsCompact(P, t);                                                      // (sph18e: the ring that has her forces her compact)
    gulLegHold(P, t);
                                                      // (lab19, clamp18's leg hold: her legs pinned, small strained flexes; last, over every stage)
    if (END20) end20Crest(P, t, { chS, cSh, vSh });                        // (end20: her body gives under each wall-only crest; after the leg hold, which would flatten it)
    kick22(P, t);                                                          // (open22: her kick in "From below: her legs kick", over the hold, in that shot only)
    if (ARMS_TIGHT) gulArmTight(P, t);   // (parent: last, after the crest's give: that folded her elbows again)
    return;
  }
  // the stomach: the drop, the pool, hands and knees, the crawl to the wall, the pounding, the machete, the clench, the dark
  /* r18 sph18 7b: the chamber's sways (raw sines and noise of t) on the clock they had before the cardia's added shot (CSHOT_X, slam): run
     CSHOT_X s behind after the cut into it, so every swing lands on the stomach beat it was validated on (on the scene clock her hand went
     through the wall at 69.45 and tentacle C through her at 69.9). The beats themselves (tsto, T_*) stay on t. 0 under new/classic */
  const tq = CSHOT_X > 0 && (FIX18 ? t >= T_EXIT + 0.15 : t > T_EXIT + 0.15) ? evT(t) - CSHOT_X : evT(t);   // (fix18: >=, as the shot's own start: a frame on 51.1 had the new shot and her old clock, and her arms jumped 14 cm on the next)
  const top = gulletCurve.getPointAt(1), dTop = gulletCurve.getTangentAt(0.98).negate();
  const shrink = 1 - 0.2 * clench;   // (classic's clench; in the big chamber she is STO_WX further out at the wall less 2 cm (a claw grazed the wall at the pounding), until the clench takes her off it, T_CLENCH -0.9 .. +0.1 s: later, the deeper clench and the big ring closed on her hand there, and her right hand, let go of the handle, swung into the wall)
  const landP = STO.clone().addScaledVector(away, 0.18).setY(POOL_Y0 + 0.42), wallP = STO.clone().addScaledVector(away, -0.72 * shrink - (STO_BIG ? STO_WX - 0.02 + 0.2 * sm(T_CLENCH - (EVB_X + EVS_X) - 7.4, T_CLENCH - (EVB_X + EVS_X) - 6.9, t) * (1 - sm(T_CLENCH - (EVB_X + EVS_X) - 6.1, T_CLENCH - (EVB_X + EVS_X) - 5.5, t)) : 0) * (1 - sm(T_CLENCH - 0.9, T_CLENCH + 0.1, t))).addScaledVector(side, 0.05).setY(POOL_Y0 + 0.56);
  const flood = sm(T_RISE, tsto(T_RISE, 0.9), t), under = sm(tsto(T_STILL, -1), tsto(T_STILL, -0.2), t);
  P.hip.copy(top).lerp(landP, fall); P.hip.y = lerp(top.y, landP.y, fall * fall); P.hip.lerp(wallP, crawl);
  const Qf = {}; orientAlong(Qf, dTop, true);
  const kneelYaw = awayYaw + Math.PI;
  P.pitch = lerp(Qf.pitch, 0.85, sm(0.2, 1, fall)); P.yaw = Qf.yaw + Math.atan2(Math.sin(kneelYaw - Qf.yaw), Math.cos(kneelYaw - Qf.yaw)) * fall; P.roll = 0.3 * Math.sin(tq * 6) * (1 - land);
  P.pitch = lerp(P.pitch, 0.25, crawl); P.pitch = lerp(P.pitch, 0.1, pound);
  P.tailBase = lerp(0.35, 1.6, fall);
  P.lHip = lerp(-0.1, -1.45, fall); P.rHip = lerp(-0.1, -1.35, fall); P.lKnee = lerp(0.2, 2.0, fall); P.rKnee = lerp(0.2, 2.05, fall);
  P.lHip = lerp(P.lHip, -1.6, crawl); P.rHip = lerp(P.rHip, -1.55, crawl); P.lKnee = lerp(P.lKnee, 2.25, crawl); P.rKnee = lerp(P.rKnee, 2.2, crawl);
  const cr = tq * 9, crawlAmt = crawl * (1 - sm(tsto(T_POUND, -0.1), T_POUND, t));
  P.lHip += 0.35 * Math.sin(cr) * crawlAmt; P.rHip -= 0.35 * Math.sin(cr) * crawlAmt;
  P.lSh = [lerp(-2.9, -1.55, fall) + 0.5 * Math.sin(cr) * crawlAmt, lerp(0.5, 0.35, fall)]; P.rSh = [lerp(-2.9, -1.55, fall) - 0.5 * Math.sin(cr) * crawlAmt, lerp(-0.5, -0.35, fall)]; P.lEl = P.rEl = lerp(-0.2, -0.25, fall);
  const cough = land * (1 - crawl) * Math.max(0, Math.sin(tq * 9)); P.spine = 0.25 * cough + 0.1 * land; P.headX = lerp(-0.6, 0.45, fall) - 0.5 * cough + 0.3 * Math.sin(tq * 2.5) * land * (1 - crawl);
  P.headX = lerp(P.headX, -0.35, crawl); P.headY = 0.4 * Math.sin(tq * 1.6) * land * (1 - crawl);
  P.mouth = lerp(1, 0.7 + 0.3 * cough, land); P.squint = 0.6 * cough;
  if (t < T_SPLASH && escapeAt === null) {                                  // round 5: the drop, straight down out of the ring into the landing
    // from exactly how the ring let her go (fallStart: the pose at T_FALL, on her belly after the corkscrew, legs hanging) her hips fall
    // straight down (what little the landing spot is off them is taken up in the first half of the drop), her whole turn (the corkscrew
    // folded into it) eases into the landing's, and every joint eases from the hang into the landing: at T_SPLASH it is the landing exactly
    // her body slides out of the ring after her hips: it lies from her hips to CAR_PIV up the tube (pivoting over the ring's lip, upright
    // by the time her head is out), then tips forward into the landing over the last 40 %
    const F = fallStart(), u = (t - T_FALL) / (T_SPLASH - T_FALL), hs = sm(0, 1, u), ot = sm(0.58, 1, u);
    P.hip.set(lerp(F.hip.x, landP.x, hs), lerp(F.hip.y, landP.y, fall * fall), lerp(F.hip.z, landP.z, hs));
    const dir = _fdv.copy(cardiaRing.position).addScaledVector(SPH_AX.car, CAR_PIV).sub(P.hip).normalize().lerp(_fdv2.set(0, 1, 0), sm(0.45 * CAR_BODY, CAR_BODY, F.hip.y - P.hip.y)).normalize();
    _fdq.setFromUnitVectors(F.d0, dir).multiply(F.q);                       // (her whole turn, corkscrew in, pivoted the least way onto the slide's line)
    _fdq1.setFromEuler(_fde.set(0.85, kneelYaw, 0.3 * Math.sin((T_SPLASH - CSHOT_X) * 6), "YXZ")); _fdq.slerp(_fdq1, ot);
    const tw = F.twist * (1 - sm(0, 1, u)); _fdq.multiply(_fdq2.setFromAxisAngle(_fdv2.set(0, 1, 0), -tw)); _fde.setFromQuaternion(_fdq, "YXZ");   // (the corkscrew unwinds out of the pelvis into her whole turn: the same numbers either side of T_FALL)
    const yw = P.yaw; P.pitch = _fde.x; P.yaw = yw + wrapA(_fde.y - yw); P.roll = _fde.z; P.twist = tw;
    for (const k of FALL_K) P[k] = lerp(F[k], P[k], /^[lr](Hip|Knee)$/.test(k) ? sm(0.5, 1, u) : fall);   // (the legs hang until she is clear of the neck, then fold into the landing)
    { const bend = 0.6 * Math.sin(Math.PI * fall); P.lEl -= bend; P.rEl -= bend; }   // (the elbows stay bent while the arms swing down out of the reach: straight, their bend flipped in one frame)
    P.lSh = [lerp(F.lSh[0], P.lSh[0], fall), lerp(F.lSh[1], P.lSh[1], fall)]; P.rSh = [lerp(F.rSh[0], P.rSh[0], fall), lerp(F.rSh[1], P.rSh[1], fall)];
  }
  if (pound > 0) {                                                         // both fists on the wall, over and over, until there is nothing left in her arms
    const u = Math.pow((Math.sin(tq * 13) + 1) / 2, 3);                     // fast down, slow up
    P.lSh = [lerp(P.lSh[0], -2.7 + 1.3 * u, pound), lerp(P.lSh[1], 0.3, pound)]; P.rSh = [lerp(P.rSh[0], -2.7 + 1.3 * u, pound), lerp(P.rSh[1], -0.3, pound)];
    P.lEl = lerp(P.lEl, -0.6 - 0.5 * u, pound); P.rEl = lerp(P.rEl, -0.6 - 0.5 * u, pound);
    P.spine = lerp(P.spine, 0.1 + 0.2 * u, pound); P.headX = lerp(P.headX, -0.4 + 0.5 * u, pound); P.mouth = lerp(P.mouth, 1, pound); P.squint = lerp(P.squint, 0.5 * u, pound);
  }
  if (grab > 0) {                                                          // she sees the machete beside her in the pool, twists for it
    P.twist = -0.9 * grab * (1 - stab); P.pitch = lerp(P.pitch, 0.6, grab * (1 - stab)); P.headY = lerp(P.headY, -1.0 * grab * (1 - stab), grab);
    P.ikL = { p: MACH_REST.clone().add(new V(0, 0.08, 0)), w: grab * (1 - stab), hint: side.clone().multiplyScalar(0.9).addScaledVector(away, -0.3) };
    P.rSh = [lerp(P.rSh[0], -1.4, grab), lerp(P.rSh[1], -0.5, grab)]; P.rEl = lerp(P.rEl, -0.3, grab);
  }
  if (stab > 0) {                                                          // the stab: everything she has, into the wall; the wall takes the blade and keeps it
    const g0 = P.ikL; P.ikL = { p: STAB_PT.clone().addScaledVector(away, 0.28 + 0.12 * stuck), w: stab * (1 - sm(tsto(T_CLENCH, 0.2), tsto(T_CLENCH, 1), t)), hint: side.clone().multiplyScalar(-0.9).addScaledVector(away, 0.3) };
    if (g0 && g0.w > 0) {                                                  // from the grab straight into the stab, no drop
      const u = P.ikL.w / (P.ikL.w + g0.w); P.ikL.p = g0.p.clone().lerp(P.ikL.p, u); P.ikL.w = Math.max(grab, P.ikL.w);   // (max(g0.w, w) dipped to 0.5 mid-way)
      P.ikL.hint = g0.hint.clone().multiplyScalar(Math.cos(Math.PI * u)).add(new V(0, 0.95 * Math.sin(Math.PI * u), 0));   // the elbow comes up and over, not flipped from one side to the other in a frame (the hints are opposite)
    }
    P.pitch = lerp(P.pitch, 0.35, stab); P.spine = lerp(P.spine, 0.25, stab); P.headX = lerp(P.headX, -0.3, stab); P.mouth = lerp(P.mouth, 1, stab); P.squint = lerp(P.squint, 0.8, stab * (1 - stuck));
    P.rSh = [lerp(P.rSh[0], -1.7, stab), lerp(P.rSh[1], -0.5, stab)]; P.rEl = lerp(P.rEl, -0.5, stab);
    P.hip.y -= 0.06 * stab;
    if (LAB19) stoLookArm(P, t);   // (lab19 hook, 10b: her hand off the grip for the look round in "Bones")
  }
  // the quiet before the clench (STO_X): still hanging on the handle, she takes in where she is: up at the dome, round the walls, down at
  // the bones in the acid; breathing hard, nothing moving yet
  const tk = sm(tsto(T_STAB, 0.8), tsto(T_STAB, 1.1), t) * (1 - sm(evK(tsto(T_CLENCH, -0.35)), evK(tsto(T_CLENCH, -0.05)), evW(t)));
  if (tk > 0) { const ph = clamp((evW(t) - tsto(T_STAB, 0.8)) / Math.max(0.5, T_CLENCH - (EVB_X + EVS_X) - tsto(T_STAB, 1.1)), 0, 1), br = Math.sin(tq * 2.8);
    P.headX = lerp(P.headX, lerp(-0.6, 0.5, sm(0.3, 0.75, ph)) + 0.03 * br, tk); P.headY = lerp(P.headY, lerp(-0.6, 0.8, sm(0.05, 0.6, ph)) + 0.08 * afbm(tq * 1.4, 109), tk);
    P.spine = lerp(P.spine, 0.12 + 0.05 * br, tk); P.mouth = lerp(P.mouth, 0.45 + 0.15 * br, tk); P.squint = lerp(P.squint, 0.15, tk); P.twist = lerp(P.twist, 0.25 * Math.sin(Math.PI * ph), tk); }
  if (clench > 0) {                                                        // the walls come in and she goes quiet; then the acid comes up and she climbs for air
    P.hip.y = lerp(P.hip.y, POOL_Y0 + 0.36, clench); P.hip.y = lerp(P.hip.y, POOL_Y0 + 0.25, still);
    P.pitch = lerp(P.pitch, 0.5, clench); P.pitch = lerp(P.pitch, 0.75, still); P.twist = 0;
    P.lSh = [lerp(P.lSh[0], -1.5 + 0.2 * Math.sin(tq * 3), clench), lerp(P.lSh[1], 0.35, clench)]; P.rSh = [lerp(P.rSh[0], -1.5 + 0.2 * Math.sin(tq * 3 + 1), clench), lerp(P.rSh[1], -0.35, clench)]; P.lEl = lerp(P.lEl, -0.35, clench); P.rEl = lerp(P.rEl, -0.35, clench);
    P.lSh = [lerp(P.lSh[0], -0.9, still), lerp(P.lSh[1], 0.25, still)]; P.rSh = [lerp(P.rSh[0], -0.9, still), lerp(P.rSh[1], -0.25, still)]; P.lEl = lerp(P.lEl, -0.1, still); P.rEl = lerp(P.rEl, -0.1, still);
    const br = Math.sin(tq * 2.2) * (1 - 0.5 * still);
    P.spine = lerp(P.spine, 0.2 + 0.05 * br, clench); P.headX = lerp(P.headX, 0.35 + 0.04 * br, clench); P.headX = lerp(P.headX, 0.85, still); P.headY = lerp(P.headY, 0, clench);
    P.mouth = lerp(P.mouth, 0.35 + 0.15 * Math.max(0, br), clench); P.mouth = lerp(P.mouth, 0.08, still); P.squint = lerp(P.squint, 0.45, clench); P.squint = lerp(P.squint, 1.0, still);
    P.fear = 1 - 0.6 * still; P.flail = 1 - 0.8 * still; P.ear = lerp(-1, -0.6, still);
    if (flood > 0) {                                                       // up on her knees, back against the wall, chin up out of it, hands clawing up the wall; then it takes her face and she is still
      const fl = flood * (1 - under), climb = Math.sin(tq * 7);
      P.hip.y = lerp(P.hip.y, POOL_Y0 + 0.62, fl); P.pitch = lerp(P.pitch, 0.05, fl); P.spine = lerp(P.spine, -0.25, fl);
      P.headX = lerp(P.headX, -0.75 - 0.1 * Math.max(0, climb), fl); P.headY = lerp(P.headY, 0.2 * Math.sin(tq * 3), fl); P.mouth = lerp(P.mouth, 0.7 + 0.3 * Math.abs(Math.sin(tq * 6)), fl); P.squint = lerp(P.squint, 0.2, fl);
      P.lSh = [lerp(P.lSh[0], -2.7 + 0.35 * climb, fl), lerp(P.lSh[1], 0.25, fl)]; P.rSh = [lerp(P.rSh[0], -2.7 - 0.35 * climb, fl), lerp(P.rSh[1], -0.25, fl)]; P.lEl = lerp(P.lEl, -0.6, fl); P.rEl = lerp(P.rEl, -0.6, fl);
      P.lKnee = lerp(P.lKnee, 2.2, fl); P.rKnee = lerp(P.rKnee, 2.2, fl); P.lHip = lerp(P.lHip, -1.5, fl); P.rHip = lerp(P.rHip, -1.5, fl);
      P.fear = lerp(P.fear, 1, fl); P.flail = lerp(P.flail, 1, fl); P.ear = lerp(P.ear, -1, fl); P.clawL = P.clawR = fl;   // (claws hooked into the wall)
      const gone = sm(tsto(T_STILL, -0.2), tsto(T_STILL, 0.8), t);                     // under: everything lets go, slowly, and she settles to the floor
      P.hip.y = lerp(P.hip.y, POOL_Y0 + 0.22, gone); P.pitch = lerp(P.pitch, 0.9, gone); P.headX = lerp(P.headX, 0.7, gone); P.mouth = lerp(P.mouth, 0.1, gone); P.squint = lerp(P.squint, 1, gone);
      P.lSh = [lerp(P.lSh[0], -0.6, gone), lerp(P.lSh[1], 0.3, gone)]; P.rSh = [lerp(P.rSh[0], -0.6, gone), lerp(P.rSh[1], -0.3, gone)]; P.lEl = lerp(P.lEl, -0.1, gone); P.rEl = lerp(P.rEl, -0.1, gone);
      P.flail = lerp(P.flail, 0.1, gone); P.fear = lerp(P.fear, 0.3, gone); P.spine = lerp(P.spine, 0.2, gone); P.roll = 0.25 * gone * Math.sin(tq * 0.8);
    }
  }
}
let _escA1 = null, _escA1k = null;
const escA1 = () => { if (_escA1k !== escapeAt) { const h = poseBase(escapeAt).hip; _escA1k = escapeAt; _escA1 = PIT.clone().addScaledVector(away, Math.max(RIM + 0.75, Math.hypot(h.x - PIT.x, h.z - PIT.z) + 0.35)).setY(0.22); } return _escA1.clone(); };
const escA2 = () => escA1().addScaledVector(away, 0.45).setY(0.91);
const CAMP_TURN = 0.21, ESC_RUN_IN = 0.45;   // (open22: she came up onto her feet at a standstill and was at 3 m/s in the next frame: her feet stayed where they were, her hips were held down by the leg left behind and jumped up 18 cm in four frames as it lifted (root 8-11 cm a frame, the tail thrown 35 deg at +1.65 s). She gets up to speed over this long)
const escRunHip = (A2, r) => { const x = clamp(r - 1.2, 0, 1), r1 = clamp(r, 0, 1.2), g = ESC21 ? (r1 < ESC_RUN_IN ? r1 * r1 / (2 * ESC_RUN_IN) : r1 - ESC_RUN_IN / 2) : r1; return A2.clone().addScaledVector(away, 3.0 * g + 3.0 * (x - x * x / 2)).setY(0); };
/* branches: escaped (kick free before the lip) / clawed out (over the lip from inside the maw). poseRaw is the keyed performance; pose() (10a) layers feet, hands, gaze, breath and noise on it */
function escHandOff(P, P0, tau) {                                       // a hand that was on something when she broke free comes off it over a fifth of a second, not in one frame
  if (tau >= 0.2) return P; const f = 1 - sm(0, 0.2, tau);
  for (const k of ["ikL", "ikR"]) { const o = P0[k]; if (!o || o.w <= 0) continue; const n = P[k];
    P[k] = n && n.w > 0 ? { p: o.p.clone().lerp(n.p, 1 - f), w: Math.max(n.w, o.w * f), hint: n.hint } : { p: o.p, w: o.w * f, hint: o.hint }; }
  return P;
}
function poseRaw(t) {
  if (escapeAt === null || t < escapeAt) return poseBase(t);
  const P0 = poseBase(escapeAt), P = poseBase(escapeAt), tau = t - escapeAt;
  P.ikL = P.ikR = null; P.twist = 0;
  if (branch === "escaped") {
    const A1 = escA1();
    const A2 = escA2();
    const u1 = sm(0, 0.75, tau), u2 = sm(0.75, 1.4, tau);
    P.ear = -1 + 1.3 * sm(4.2, 5.0, tau); P.fear = 1 - sm(3.5, 5, tau); P.mouth = 1 - 0.6 * sm(2.5, 4, tau);
    if (tau < 1.4) {
      P.hip.copy(P0.hip).lerp(A1, easeOut(u1)).lerp(A2, u2);
      P.pitch = lerp(lerp(P0.pitch, 1.35, u1), 0.3, u2); P.yaw = lerp(P0.yaw, awayYaw, u1); P.roll = 0.12 * Math.sin(tau * 9) * (1 - u2);
      const c = tau * 12;
      P.lSh = [lerp(-2.6, -0.4, u2) + 0.5 * Math.sin(c), 0.25]; P.rSh = [lerp(-2.6, -0.4, u2) + 0.5 * Math.sin(c + Math.PI), -0.25];
      P.lEl = -0.5 - 0.5 * Math.max(0, Math.sin(c)); P.rEl = -0.5 - 0.5 * Math.max(0, -Math.sin(c));
      P.lHip = 0.2 + 0.5 * Math.sin(tau * 14) * (1 - u2) - 0.6 * u2; P.rHip = 0.2 - 0.5 * Math.sin(tau * 14) * (1 - u2);
      P.lKnee = 0.4 + 0.6 * u2; P.rKnee = 0.4 + 0.3 * Math.max(0, Math.sin(tau * 14));
      P.headX = lerp(-0.7, 0, u2); P.headY = 0; P.spine = -0.1; P.flail = 1 - 0.5 * u2;
    } else {
      const r = tau - 1.4;
      const runAmt = 1 - sm(1.9, 2.4, r), ph = 2 * Math.PI * r / RUN_TC + Math.PI / 2;
      P.hip.copy(escRunHip(A2, r)); P.hip.y = 0.92 + 0.035 * runAmt * Math.max(0, -Math.cos(2 * ph)) - 0.04 * (1 - runAmt);
      P.twist = 0.16 * runAmt * Math.sin(ph); P.spineY = -0.14 * runAmt * Math.sin(ph);
      const look = sm(2.5, 3.2, r);
      P.yaw = lerp(awayYaw, plantYaw, look); P.pitch = 0.3 * runAmt + 0.12 * (1 - runAmt) * (1 - look); P.roll = 0;
      P.lHip = -0.85 * runAmt * Math.sin(ph); P.rHip = 0.85 * runAmt * Math.sin(ph);
      P.lKnee = runAmt * Math.max(0, Math.sin(ph + 1.2)) * 1.1 + 0.15 * (1 - runAmt); P.rKnee = runAmt * Math.max(0, -Math.sin(ph + 1.2)) * 1.1 + 0.15 * (1 - runAmt);
      const pant = (1 - runAmt) * 0.05 * Math.sin(tau * 7);
      P.lSh = [0.85 * runAmt * Math.sin(ph) + (1 - runAmt) * 0.1, 0.15]; P.rSh = [-0.85 * runAmt * Math.sin(ph) + (1 - runAmt) * 0.05, -0.15];
      P.lEl = lerp(-0.3, -1.3, runAmt); P.rEl = lerp(-0.3, -1.3, runAmt);
      P.spine = 0.1 * runAmt + 0.08 * (1 - runAmt) + pant; P.headX = lerp(-0.15, 0.05, 1 - runAmt) + pant; P.headY = 0.2 * Math.sin(tau * 1.3) * look; P.flail = 0.3 * runAmt;
    }
    return escHandOff(P, P0, tau);
  }
  // clawed out: a last heave over the lip as it snaps on nothing, roll clear, lie on her back and breathe
  const out = PIT.clone().addScaledVector(away, RIM + 0.45).setY(0.2), clear = PIT.clone().addScaledVector(away, RIM + 1.5).setY(0.2);
  const T1 = ESC21 ? clamp(P0.hip.distanceTo(out) / 2.2, 0.8, 1.3) : 0.8;   // (open21: from the bottom of the hang it is 2.5 m to the lip: in 0.8 s that is 8-12 cm a frame; no faster than 2.2 m/s on average now)
  const u1 = sm(0, T1, tau), u2 = sm(0.8, 1.7, tau), roll = sm(1.7, 2.3, tau);
  P.hip.copy(P0.hip).lerp(out, ESC21 ? u1 : easeOut(u1)).lerp(clear, u2); P.hip.y = lerp(P0.hip.y, 0.22, u1);   // (open21: easeOut on top of the smoothstep started her at full speed, 8-9 cm a frame from the bottom of the hang: three root steps at +0.17 s (qa E1)) P.hip.y = lerp(P.hip.y, 0.2, u2) + 0.02 * Math.sin(tau * 2) * roll;
  P.yaw = lerp(P0.yaw, awayYaw, u1); P.pitch = lerp(P0.pitch, 1.42, u1); P.pitch = lerp(P.pitch, 1.3, roll); P.roll = lerp(0.1 * Math.sin(tau * 9) * (1 - u2), Math.PI, roll);
  const c = tau * 11, breathe = Math.sin(tau * 3.2) * (1 - 0.5 * sm(4, 8, tau));
  P.lSh = [lerp(-2.8 + 0.4 * Math.sin(c), lerp(-2.2, -2.9, roll), u2), lerp(0.3, 0.35, roll)]; P.rSh = [lerp(-2.8 + 0.4 * Math.sin(c + 3), lerp(-2.2, -1.7, roll), u2), lerp(-0.3, -0.9, roll)];
  P.lEl = lerp(-0.6 - 0.5 * Math.max(0, Math.sin(c)), -0.15, roll); P.rEl = lerp(-0.6, -1.6, roll);                  // right hand holds the fang up over her face
  P.lHip = lerp(0.2 + 0.4 * Math.sin(tau * 12) * (1 - u2), -0.5, roll); P.rHip = lerp(0.2 - 0.4 * Math.sin(tau * 12) * (1 - u2), -0.9, roll);
  P.lKnee = lerp(0.5, 0.9, roll); P.rKnee = lerp(0.5, 1.6, roll);
  P.spine = lerp(-0.1, 0.06 * breathe, roll); P.headX = lerp(-0.7, 0.25 + 0.03 * breathe, roll); P.headY = 0.25 * Math.sin(tau * 0.8) * roll; P.ear = lerp(-1, 0.2, sm(4, 6, tau)); P.fear = 1 - sm(2.5, 6, tau); P.mouth = lerp(1, 0.45 + 0.25 * Math.max(0, breathe), roll); P.flail = 0.6 * (1 - roll);
  if (ESC21) {   // (open21, qa E1/E2: her hands went to the lip's grips in 0.15 s from wherever they were (targets whipping 1.2 m, the IK blending between arms 180 deg apart: flips of 80-150 deg at +0.12..0.16 s) and stayed there while her hips went 0.45 m past them, so the arms ended pointing BACK at the pit and flipped again as the IK let go (+0.84 s: right shoulder 149 deg). Now: the keyed arms reach up and ahead as before; from +0.3 s her hands are planted AHEAD of where her hips will lie, one each side, and she hauls herself onto them. The targets do not move, and every pose blended has her arms ahead of her.)
    if (tau < 1.2) { const w = sm(0.25, 0.75, tau) * (1 - sm(0.8, 1.05, tau)), F = (sg) => out.clone().addScaledVector(away, 0.95).addScaledVector(side, 0.27 * sg).setY(0.05);
      P.ikL = { p: F(-1), w, hint: side.clone().multiplyScalar(-0.7).setY(0.7) }; P.ikR = { p: F(1), w, hint: side.clone().multiplyScalar(0.7).setY(0.7) }; }
    return P; }
  else if (tau < 1.1) { const w = sm(0, 0.15, tau) * (1 - sm(0.7, 1.0, tau)); P.ikL = { p: GRIP_L, w, hint: side.clone().multiplyScalar(-0.9).addScaledVector(away, 0.4) }; P.ikR = { p: GRIP_R, w, hint: side.clone().multiplyScalar(0.9).addScaledVector(away, 0.4) }; }
  return escHandOff(P, P0, tau);
}
const _qL = new THREE.Quaternion(), _qR = new THREE.Quaternion();
