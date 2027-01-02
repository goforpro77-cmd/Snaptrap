/* ---------- camera: a named shot list ----------
   Every entry: [name, start (scene s), () => [lens, look, up?], blend]. blend is how long the lens travels from the shot before (default 0.9 s);
   0.1 or less is a hard cut (a short blend would whip the lens through whatever is between the two: her, a wall, a tentacle).
   Reaction beats are shot from in front of her so the face performance (11c_face.js) reads; tools/cam_lens.js checks every frame's lens
   against her body proxy, the tentacles, the walls and the pool, tools/cam_survey.js scores visibility. */
let _hd = null; const hd = () => _hd || (_hd = poseBase(T_TOOTH + 0.02).hip.clone());
const up = (y) => new V(0, y, 0);
const pitPt = (a, s, y) => PIT.clone().addScaledVector(away, a).addScaledVector(side, s).setY(y);   // the clearing in the pit's frame: toward her camp, across, up
const stoCam = (a, s, y, t) => gutSafe(STO.clone().addScaledVector(away, a).addScaledVector(side, s).add(up(y)), t);   // the stomach's frame; never in a wall or the pool
const STO_CLR = BOLD_STO ? 0.36 : 0;   // (round 16, b16s) a close shot's lens is kept this far off her body proxy: at 0.11-0.14 m her shoulder filled a third to a half of the frame (52.4, 59.0-59.2, 64.85)
const stoCamClr = (a, s, y, t) => { const c = stoCam(a, s, y, t); if (!STO_CLR) return c; bodyPushOut(c, STO_CLR); return gutSafe(c, t); };
const headW = () => wp(R.head).add(up(0.08));
const vbTipW = (i) => { const R3 = vines[i].rope, k = (R3.n - 1) * 3; return new V(R3.p[k], R3.p[k + 1], R3.p[k + 2]); };   // (open20: a feeler's tip, as drawn)
const _camQ = new THREE.Quaternion();
/* a lens out on the ground kept out of the ferns by the path (06): eased out to FERN_CLEAR m from a fern's stem, level (a soft push, so a lens
   that tracks her slides round the fern instead of through its leaves) */
const FERN_CLEAR = 1.1;
function fernClear(p) {
  for (const f of fernGroups) { const dx = p.x - f.position.x, dz = p.z - f.position.z, d = Math.hypot(dx, dz), R = FERN_CLEAR * f.scale.x / 1.15;
    if (d < R && d > 1e-4) { const push = R * (0.72 + 0.28 * d / R) - d; p.x += dx / d * push; p.z += dz / d * push; } }   // (d -> 0.72 R + 0.28 d: continuous, monotone, at least 0.72 R off)
  return p;
}
function shotList(t, P) {
  const her = P.hip.clone(), pool = poolYAt(t) - STO.y;
  const face = (k = 0.7, y = 0.3) => lerp3(her.clone().add(up(y)), headW(), k);   // look at her face, steadied by her hips (the head alone bobs)
  return [
    ["Through the ferns", 0, () => [her.clone().add(new V(1.25, 0.55, 1.7)), her.clone().add(up(0.35))]],
    ["Wide: the clearing", 2.4, () => [W1.clone().addScaledVector(away, 3.4).addScaledVector(side, 2.4).add(up(1.6)), lerp3(W1, PIT, 0.5).add(up(0.2))]],
    // (open20: from past the camp, low, looking back at her over the bones and the dead man's pack: her face as she reads it. It was from behind her,
    //  at knee height: 1.3 s of her back and tail with the camp hidden behind her. A cut, not a 0.5 s blend: the new lens is 4 m from the wide's)
    ["The last camp", T_GEAR + 0.1, () => [GEAR.clone().addScaledVector(side, -1.4).addScaledVector(away, 1.1).add(up(0.55)), GEAR.clone().add(up(0.2)).lerp(her.clone().add(up(0.4)), 0.35)], 0.5],
    ...(CAMP_X > 0 ? [["The last camp (her face)", T_CAMP, () => (CAMPACT ? (() => { const sk = new V(0.95, 0.1, -0.15).applyAxisAngle(new V(0, 1, 0), -herAz + 0.9).add(new V(GEAR.x, 0, GEAR.z)), fc = her.clone().add(up(0.62)), d = sk.clone().sub(fc).setY(0).normalize(), q = new V(d.z, 0, -d.x);   // (open21: the skull she is looking at is the near foreground, low and to the left, soft; her face three-quarter above it)
      if (SKULL22) { const g = sm(T_CAMP + 0.7, T_CAMP + CAMP_X, t), e = d.clone().applyAxisAngle(new V(0, 1, 0), -0.45 * (1 - g)); return [sk.clone().addScaledVector(e, 0.82 - 1.0 * g).addScaledVector(q, CAMP_SKQ * g).setY(0.2 + 0.2 * g), fc.clone().lerp(sk, 0.68 * (1 - g))]; }   // (r22: a second on it, its sockets three-quarter to us, her beyond)
      const g = OPEN22 ? sm(T_CAMP + 0.5, T_CAMP + CAMP_X - 0.02, t) : sm(T_CAMP + 0.1, T_CAMP + CAMP_X - 0.1, t);   // (open22: the lens waits half a second on the skull before it goes over it: the skull was in frame 0.6 s)
        // (her face is 2.4 m from the skull and the film's lens does not zoom: the shot opens on the skull with her beyond it and eases over it toward her, so the skull is what the eye has first and her face is what it ends on)
      return [sk.clone().addScaledVector(d, 0.5 - 0.8 * g).addScaledVector(q, CAMP_SKQ).setY(0.13 + 0.25 * g), fc.clone().lerp(sk, 0.3 * (1 - g))]; })() : [pitPt(3.2 - 0.14 * sm(T_CAMP, T_CAMP + CAMP_X, t), 2.7, 0.5), GEAR.clone().add(up(0.2)).lerp(her.clone().add(up(0.3)), 0.5)]), 0]] : []),   // (open20, added: from past the camp, low, her face over the bones and the pack)
    ["Her face: what's that?", T_SEE - 0.1, () => [her.clone().addScaledVector(away, -1.1).addScaledVector(side, 0.5).add(up(0.45 + 0.5 * sm(T_SEE, T_SEE + 0.5, t))), her.clone().add(up(0.2 + 0.4 * sm(T_SEE, T_SEE + 0.5, t)))], 0],
    ["Creeping to the hole", T_SEE + 0.95, () => [K.clone().addScaledVector(away, 2.8).addScaledVector(side, -1.6).add(up(1.3)), PIT.clone().addScaledVector(away, 1.2).add(up(0.2))], 0],   // holds on her face until the line is out
    // the poke and the twitch from the hole's side, low over the flat petals: her face over the thing she is prodding
    ["The poke (from the hole)", T_KNEEL + 0.35, () => [pitPt(2.3 + 0.12 * sm(T_KNEEL + 0.35, T_POKE, t), -0.5, 0.4), pitPt(3.5, 0, 0.8)], 0],
    ["It twitches (her face)", T_TWITCH + 0.1, () => [pitPt(2.05, -0.55, 0.62), pitPt(3.6, 0, 0.85)], 0.45],   // back a step and up: the petals lift between us (round 12: the poke lens drifts there over 0.45 s; a cut a few cm back on the same line read as a jump cut, 8.23)
    ["ROAR", T_BURST, () => [K.clone().addScaledVector(away, 1.7).addScaledVector(side, 1.5).add(up(1.0 + 0.3 * sm(T_BURST, T_BURST + 0.4, t))), lerp3(K, PIT, 0.45).add(up(0.45))], 0],
    ["ROAR: her face", T_BURST + 0.14, () => [headW().addScaledVector(away, -0.62).addScaledVector(side, 0.3).add(up(0.22)), face(0.9)], 0],   // thrown on her back, staring up past the lens at the thing: framed close on her face, not along her body
    ["Scramble", T_SCRAMBLE + 0.05, () => [her.clone().addScaledVector(side, 2.4).addScaledVector(away, -0.6).add(up(0.6)), her.clone().add(up(0.3))], 0],
    ["The run (toward us)", T_FLEE - 0.02, () => [pitPt(8.0, 0.6, 0.45), her.clone().add(up(0.55))], 0],
    // ("The whip (from behind)", from T_WHIP - 0.08, is gone (round 12): 0.1 s of scene time in the slowed burst, 4 frames on screen between "The run" and
    //  "The log", a flash cut. "The run (toward us)" holds the whip until the log)
    ["The log", T_LOG - 0.25, () => [LOG.clone().addScaledVector(side, -2.3).addScaledVector(away, 1.0).add(up(0.75)), LOG.clone().add(up(0.6))], 0],   // (off the log's axis and up: from 0.4 / 0.5 the log's sawn end, a metre off, stood end-on in the lower left as a big flat grey disc)
    ["Trip", T_TRIP - 0.02, () => [pitPt(8.0, 0.5, 0.3), face(0.6)], 0],   // she falls at the lens, face first
    // ("Dragged (clawing at the ground)", from T_PRONE + 0.3, is gone: it was on screen 0.15 s of scene time (0.2 s at 0.75x, 6 frames) between "Trip"
    //  and "The slash": a flash cut. "Trip" holds on her face until the slash)
    ["The slash", T_SLASH - 0.35, () => [fernClear(her.clone().addScaledVector(side, 1.3).addScaledVector(away, 1.0).setY(0.5)), her.clone().addScaledVector(away, 0.1).setY(0.25)], 0],   // (kept out of the ferns beside the path: one's leaves crossed the lens, 12.6-12.7)
    // (open20, the taunt: three held shots. Past her face to the pit as they rise; her face as it comes in; side-on for the feint and her hack)
    ...(HACK21 ? (() => {   // (open21: the taunt restaged for her new pose. She lies on her right side over the log, her face and chest to her left (-side), so every lens stands on that side;
      // hs: where her head rides, steadied by her hips. The hack's lens is closer: over the feeler's shoulder at 45 degrees, her face, the blade standing over her and the feeler all in frame)
      const hs = her.clone().addScaledVector(away, 0.61).setY(0.68), F = HACK_F, Lq = HACK_L;
      return [
        ["They rise (past her)", T_TAUNT, () => [fernClear(her.clone().addScaledVector(away, 1.4).addScaledVector(side, -0.6).setY(0.42)), lerp3(hs, hs.clone().addScaledVector(away, -1.0).add(up(0.35)), 0.45)], 0],
        ["It comes for her (her face)", T_TAUNT + TAUNT_FACE, () => [fernClear(hs.clone().addScaledVector(away, 0.72 - 0.1 * sm(T_TAUNT + TAUNT_FACE, TAUNT_FEINT, t)).addScaledVector(side, -0.8).setY(0.62)), hs.clone().lerp(vbTipW(2), 0.25)], 0],
        ["The feint (side)", TAUNT_FEINT - 0.42, () => [fernClear(hs.clone().addScaledVector(Lq, 1.55).addScaledVector(F, 0.3).setY(0.8)), hs.clone().addScaledVector(F, 0.3).add(up(0.12))], 0],
        ["The hack (it misses)", TAUNT_FEINT + 0.1, () => [fernClear(hs.clone().addScaledVector(F, 0.95).addScaledVector(Lq, 1.2).setY(0.95)), hs.clone().addScaledVector(F, 0.5).add(up(0.3 - 0.2 * sm(TAUNT_FEINT + 0.62, TAUNT_FEINT + 1.0, tauntW(t)))).lerp(P.ikL ? P.ikL.p.clone().lerp(vbTipW(2), 0.5) : hs, 0.7 * sm(TAUNT_FEINT + 0.36, TAUNT_FEINT + 0.56, tauntW(t)) * (1 - sm(TAUNT_FEINT + 0.85, TAUNT_FEINT + 1.15, tauntW(t))))], 0],   // (it settles with her after the miss)
      ]; })() : OPEN_X > 0 ? [
      ["They rise (past her)", T_TAUNT, () => [fernClear(her.clone().addScaledVector(away, 1.3).addScaledVector(side, 0.6).setY(0.2)), lerp3(headW(), headW().addScaledVector(away, -1.0).add(up(0.3)), 0.45)], 0],   // (low and close: they stand over her)
      ["It comes for her (her face)", T_TAUNT + TAUNT_FACE, () => { const h = headW(); return [fernClear(h.clone().addScaledVector(away, 1.1 - 0.12 * sm(T_TAUNT + TAUNT_FACE, TAUNT_FEINT, t)).addScaledVector(side, 0.9).setY(0.25)), h.clone().lerp(vbTipW(2), 0.25)]; }, 0],
      ["The feint (side)", TAUNT_FEINT - 0.42, () => { const h = headW(); return [fernClear(h.clone().addScaledVector(away, 0.2).addScaledVector(side, 1.5).setY(0.75)), h.clone().lerp(vbTipW(2), 0.4)]; }, 0],
      ["The hack (it misses)", TAUNT_FEINT + 0.1, () => { const h = headW(); return [fernClear(h.clone().addScaledVector(away, 0.95).addScaledVector(side, 0.6).setY(h.y + 0.7)), h.clone().lerp(vbTipW(2), 0.5)]; }, 0],   // (from the feeler's side, over it: her face, the blade's arc across the frame, the feeler swaying back out of reach)
    ] : []),
    ["Wrist vine", T_WRIST - 0.05, () => [her.clone().addScaledVector(side, -0.9).addScaledVector(away, 1.25).setY(0.25 + 0.3 * sm(T_WRIST + 0.15, T_WAIST + 0.15, t)), face(0.6, 0.15)], 0],   // (round 12: it rises as she is dragged past the log; at 0.25 the log came up over two thirds of the frame, 13.2)
    // (open20: side-on to the drag, 2.3 m off her line, easing in with her toward the petals. It stood on her line: she was dragged across the lens,
    //  her pack and a feeler filling the frame, 13.3-13.45)
    OPEN20 ? ["Wide: toward the lip", T_WAIST + 0.2, () => { const g = sm(T_WAIST + 0.2, T_EDGE + 0.46, t); if (EASE21) return [pitPt(WIDE_LIP[0] - 0.3 * g, WIDE_LIP[1], WIDE_LIP[2]), her.clone().add(up(0.25)).lerp(PIT.clone().setY(0.3), 0.1)];   // (open21: from 3.6 m she was a sixth of the frame's width, half of it bare ground, and she went behind a tooth as she reached the lip: nearer and lower, the maw she is going to kept in the frame beyond her)
      return [pitPt(4.3 - 0.4 * g, -2.4, 0.62), her.clone().add(up(0.25))]; }, 0] :
    ["Wide: toward the lip", T_WAIST + 0.2, () => [pitPt(4.9, -0.6, 0.55), her.clone().add(up(0.25))], 0],
    ["Hanging on (her face)", T_EDGE + 0.46, () => { const h = headW(); if (HANG22) return [pitPt(Math.max(1.78, h.clone().sub(PIT).dot(away) + 0.52), 0, 0.28), h];   // (open22, parent: nearer, her face >= 1/3 of the frame, the lip a foreground edge. Not lower: from lower the lip hides her whole face)
      return [pitPt(Math.max(2.3, h.clone().sub(PIT).dot(away) + 0.8), 0, 0.2), h]; }, 0],   // on the ground outside, through the gap she was dragged in by
    ["The anchor (close)", T_ANCHOR + 0.1, () => [ANCHOR.clone().addScaledVector(away, 0.6).addScaledVector(side, -0.55).add(up(0.45)), ANCHOR.clone().add(up(0.05)).lerp(her.clone().add(up(0.5)), 0.4)], 0],
    ["Shadow play: the fight at the lip", T_POP - 0.03, () => shadowTake(t, P.hip.clone()), 0],   // the pop and the haul as one silhouette across the hole
    ["POP: top-down into the maw", T_POP + 0.02, () => [PIT.clone().addScaledVector(away, -0.2).addScaledVector(side, 0.6).add(up(2.75)), her.clone().add(up(0.35))], 0],
    ["Hauling out (inside the throat)", T_HAUL - 0.05, () => [PIT.clone().addScaledVector(away, 0.3).addScaledVector(side, -0.75).add(up(-1.35)), her.clone().add(up(0.4))], 0],
    ["Under the lip (her face)", T_YANK + 0.08, () => { const h = headW(), p = h.clone().addScaledVector(side, 0.72).addScaledVector(away, -0.12).add(up(0.12)), dx = p.x - PIT.x, dz = p.z - PIT.z, r = Math.hypot(dx, dz), rm = funnelR(clamp(p.y, -3.6, 0)) - 0.24;
      if (r > rm) { p.x = PIT.x + dx * rm / r; p.z = PIT.z + dz * rm / r; } return [p, h]; }, 0],   // beside her in the throat, against the wall she is clinging to
    ["The fang (close profile)", T_YANK + 0.25, () => [PIT.clone().addScaledVector(away, 0.5).addScaledVector(side, 0.6).add(up(-0.12)), hd().clone().add(up(0.5))], 0],
    ["The bite", T_BITE + 0.05, () => { if (biteSectOn()) { const b = biteSect(); return [b.L, b.T, up(1)]; } if (!EASE21) return [PIT.clone().addScaledVector(away, 0.35).addScaledVector(side, -0.7).add(up(-0.55)), her.clone().add(up(0.55))];
      // (open21: SHE bites the feeler on her wrist here (jaws wide, head down on it, shaking it like prey) and the lens was above and behind her: the back of her hat for 0.44 s.
      //  It is beside her now, on the side her wrist comes up, a little below her face, against the wall like "Under the lip": her jaws and the feeler in profile.)
      const h = headW(), wr = wp(R.armL.hand), p = h.clone().addScaledVector(side, BITE_CAM[0]).addScaledVector(away, BITE_CAM[1]).add(up(BITE_CAM[2])), dx = p.x - PIT.x, dz = p.z - PIT.z, r = Math.hypot(dx, dz), rm = funnelR(clamp(p.y, -3.6, 0)) - 0.24;
      if (r > rm) { p.x = PIT.x + dx * rm / r; p.z = PIT.z + dz * rm / r; } return [p, h.clone().lerp(wr, 0.35)]; }, 0, undefined, () => (biteSectOn() ? biteSect().cut : null)],
    ["The lunge (over the lip)", T_LUNGE - 0.02, () => [PIT.clone().addScaledVector(away, 0.7).addScaledVector(side, 0.95).add(up(1.25)), GRIP_R.clone().lerp(her.clone().add(up(0.5)), 0.45)], 0],
    ["Please (over the lip)", T_LUNGE - 0.01, () => { const h = headW(); if (OPEN22) return [pitPt(1.85, 0.25, 0.9).lerp(h, 0.4), h];   // (open22: from higher and 40% of the way in, held: she fills the gap between the petals from the first frame; from 0.62 m up and outside, the lip was most of the frame for the first 0.1 s)
      return [pitPt(1.85, 0.25, 0.62).lerp(h, 0.18 * sm(T_LUNGE + 0.02, T_LUNGE + 0.24, t)), h]; }, 0],   // her hand out at us through the gap, then in a little (it came in half the way, down to the lip's edge: the lip and her face swapped frame to frame as she was yanked), so her face is not lost behind the arm   // her hand out at us through the gap
    ["Her eyes: the sky closes", T_POV - 0.25, () => [PIT.clone().addScaledVector(away, 0.95).addScaledVector(side, -0.1).add(up(-0.35)), her.clone().add(up(0.62))], 0],
    ["POV: the sky closes", T_POV, () => { const h = wp(R.head), f = new V(0, 0, 1).applyQuaternion(R.head.getWorldQuaternion(_camQ)), sv = new V().crossVectors(f, up(1)); if (sv.lengthSq() < 0.09) sv.copy(side); sv.normalize();
      return [h.clone().add(up(0.04)).addScaledVector(f, 0.2).addScaledVector(sv, 0.1), h.clone().add(up(6)).addScaledVector(away, -0.9).addScaledVector(side, -0.6)]; }, 0],   // (4 cm up and 10 cm aside, not 12 cm up: a petal whipping shut swept within 3-6 cm of the old lens and filled the frame for a frame, 18.40; here it stays 12 cm off and crosses as a wipe)   // from just in front of her eyes (inside her head the lens looked through her fringe)
    // ("Her eyes: the light goes", a lens down between the closing petals at her face from T_POV + 0.22, is gone: a muddle of petals for half a
    //  second between her POV and the SNAP read as an unmotivated cut. Her POV now holds until the SNAP: the light goes from her eyes)
    ["SNAP", T_SNAP - 0.08, () => [PIT.clone().addScaledVector(away, 3.6).addScaledVector(side, -0.9).add(up(2.3)), PIT.clone().add(up(0.1))], 0],
    // Act IV: inside, every shot keeps her in frame and in clear sight (tools/cam_survey.js scores them); down the gullet the shots live in the
    // tube's own frame (tubeShot), rolled so her face reads upright, and cut between trailing her and meeting her as the walls work her down
    ["Inside: the jaws shut", T_IN - 0.05, () => [gutSafe(her.clone().addScaledVector(away, -0.2).addScaledVector(side, -0.4).add(up(0.95)), t), face(0.5, 0.3)], 0],   // over her face (she is on her back, head up the slope) as she slides down the throat in the dark
    ["The throat opens (from above)", T_GULP - 0.1, () => { const th = PIT.clone().setY(-3.05).addScaledVector(away, 0.2), dive = sm(T_GULP + 0.05, T_GULP + 0.5, gulpW(t));
      return [gutSafe(th.clone().addScaledVector(away, 0.05).addScaledVector(side, 0.12).add(up(1.05)).lerp(PIT.clone().setY(-2.2).addScaledVector(away, 0.05), 0.8 * dive), t), her.clone().addScaledVector(away, 0.3 * (1 - dive)).add(up(0.3 - 0.25 * dive))]; }, 0],   // straight down on her face on the shut ring; when it parts the lens dives after her
    ["Down the gullet (trailing her)", T_THROAT + 0.55, () => tubeShot(t, 1.55, 0.12, 0, 0.45, true), 0],
    ["Stuck in the throat (her face)", T_THROAT + 1.15, () => tubeShot(t, 1.05, typeof FUN_ROUND !== "undefined" && FUN_ROUND ? 0.03 : 0.3, 0.06, 0.82, true), 0],   // (FUN_ROUND: the lens stood out in the wall's own flesh, the cut face over most of the frame: it stands in the open throat)   // up in the funnel over the ring: her face under it, her hand reaching past the lens for the way out
    ["It takes her (trailing her)", T_THROAT + 2.62, () => tubeShot(t, 1.5, 0.14, 0.02, 0.5, true), 0],   // the ring bites down and she is lurched through it
    ["The squeeze (behind her)", T_SQUEEZE - 0.12, () => tubeShot(t, 1.35 - 0.15 * sm(T_SQUEEZE - 0.12, T_SQUEEZE + 0.3, t), 0.06, 0.1, 0.7, true), 0],   // (once the throat's last bite has lurched her through: before it, the lens would sit in the ring over her)   // closer, off the axis, creeping in as the ring clamps
    ["Her face: the ring closes", T_SQUEEZE + 0.3, () => tubeShot(t, 1.0, 0.24, 0.04, 0.74, true), 0],   // held in it, beat after beat
    ["Shoved on", T_SHOVE - 0.05, () => tubeShot(t, 1.12 + 0.1 * sm(T_SHOVE, T_BRACE, t), 0.3, -0.14, 0.62, true), 0],   // up the tube and off to the side, on her face and the wall that shoves her (it was from under her boots, looking up her legs)
    // the staged swallow, all from inside the tube and on her face: she claws up at us, it takes her back down away from us, the last squeeze
    ["Clawing back up (her face)", T_BRACE - 0.05, () => tubeShot(t, 1.38 - 0.1 * sm(T_BRACE, T_SLIP, t), 0.15, -0.05, 0.8, true), 0],   // up the tube over her head: her hands reach for the lens
    ["Losing it (her face)", T_SLIP - 0.06, () => tubeShot(t, 1.3, 0.13, 0.06, 0.78, true, herS(T_SLIP - 0.06)), 0],   // the lens stays where she was; the tube takes her away down it
    // the labyrinth: close on her face from up the tube (the lens is where her hands reach for), turning with the coil; cut on the walls' blows
    ["The valve: her shoulders", T_VALVE - 0.12, () => tubeShot(t, 0.92, 0.28, 0.05, 0.76, true), 0],   // the ring has her shoulders: arms pinned, chin driven down
    ["The valve: her hips", T_VALVE + 0.78, () => tubeShot(t, 1.12 + 0.12 * sm(T_VALVE + 0.8, T_VALVE + 1.7, t), 0.2, -0.06, 0.72, true), 0],   // it rides down her: her face comes up, screaming
    ["Forced through (her face)", T_VALVE + 1.68, () => tubeShot(t, 0.98, 0.16, 0.04, 0.8, true), 0],
    ["The duct (trailing her)", T_DUCT - 0.05, () => tubeShot(t, 1.4 - 0.15 * sm(T_DUCT, T_POCKET, t), 0.16, 0.08, 0.74, true), 0],   // her arms trail up the tube at us; every beat knocks her on
    ["The duct: where it goes", T_DUCT + 0.95, () => tubeShot(t, 1.5, 0.24, 0.06, -0.35, true), 0],   // high over her head, looking on past her down the coil: the duct ahead, lit a little at a time
    ["The side chamber (her face)", T_POCKET + 0.22, () => { const sh = tubeShot(t, 1.3, 0.12, 0.1, 0.74, true); sh[1].lerp(gulPocketPt(1, 0.25), 0.4); return sh; }, 0],   // from across the tube: her face turned to what her lamp has found in there
    ["Torn away", ductBeatT(4) - 0.06, () => tubeShot(t, 1.25, 0.18, 0.04, 0.72, true, herS(ductBeatT(4) - 0.06) + 0.35 / GUL_LEN), 0],   // the lens stays at the chamber; the duct takes her on down
    ["The folds (her face)", T_FOLDS + 0.35, () => tubeShot(t, 1.0, 0.2, 0.06, 0.78, true), 0],
    ["The folds: deeper", T_FOLDS + 1.35, () => tubeShot(t, 1.45, 0.25, -0.05, -0.25, true), 0],   // past her into the mist and the hanging folds
    ["It lets up (her face)", T_RELIEF + 0.3, () => tubeShot(t, 1.05, 0.24, 0.05, 0.8, true), 0],   // the walls go slack: she gasps and crawls back up at us
    ["The slam (behind her)", T_SLAM - 0.3, () => tubeShot(t, 1.55, 0.18, 0.04, 0.62, true, herS(T_SLAM - 0.3)), 0],   // the lens held where she got to: the ring comes down behind her and she is driven away from us
    ["The choke (her face)", T_CHOKE - 0.1, () => tubeShot(t, 0.86, 0.27, 0.03, 0.8, true), 0],   // it shuts on all of her
    ["Dragged on", T_UNCHOKE - 0.02, () => tubeShot(t, 1.35, 0.22, -0.05, 0.25, true), 0],   // her face low in frame, the tube opening on ahead of her
    ["The last squeeze", T_CARDIA - 0.08, () => { const sh = tubeShot(t, 1.15, 0.26, 0.06, 0.5, true); sh[1].lerp(headW(), 0.75); return sh; }, 0],   // the ring on her shoulders drives her chin down: from up the tube onto her bowed head and the ring (aimed at her head: the tube's centre line put her at the frame's edge)
    ["The last squeeze (her face)", T_CARDIA + 2 * GUL_BEAT2 + 0.2, () => { const sh = tubeShot(t, 1.0 + 0.08 * sm(T_CARDIA, T_SPHINCTER, t), 0.32, 0.1, 0.9, true); sh[1].lerp(headW(), 0.6); return sh; }, 0],   // her face comes up as it rides down onto her hips (it framed the crown of her head for two seconds)
    ["Her face: the second mouth", T_SPHINCTER - 0.1, () => tubeShot(t, 1.3, 0.12, 0, 0.62, true), 0],
    ["The second mouth (from the stomach)", T_SPHINCTER + 0.45, () => [STO.clone().addScaledVector(away, 0.1).addScaledVector(side, 0.5).add(up(0.1)), STO_TOP.clone().add(up(0.05)).lerp(her, 0.5)], 0],   // low in the chamber, up through the ring as she is pushed through it (from above she is gone behind the lobes by now) (round 12: 0.55 s, not 0.8: with "From below: the bulbs" it made ~4 s of dark cardia shots; her face up the tube holds the difference)
    ["It pulls her down (her face)", T_SPHINCTER + 1.0, () => { const sh = tubeShot(t, 1.1, 0.28, 0.06, 0.85, true); sh[1].lerp(headW(), 0.5); return sh; }, 0],   // the chew: her face up the tube, braced on the walls against it
    ["Forced through (from the stomach)", T_FALL - 0.55, () => [stoCam(0.25, 0.95, -0.12, t), STO_TOP.clone().add(up(0.05)).lerp(her, 0.2)], 0],   // the mouth bites down once more and spits her out into the chamber
    ["The drop", T_FALL + 0.15, () => [STO.clone().addScaledVector(away, EXIT_X > 0 ? -0.9 : -0.45).addScaledVector(side, EXIT_X > 0 ? -0.5 : 0.75).add(up(EXIT_X > 0 ? 0.5 - 0.1 * sm(T_FALL + 0.1, T_SPLASH, t) : -0.3 + 0.1 * sm(T_FALL, T_SPLASH, t))), (EXIT_X > 0 ? her.clone().lerp(headW(), 0.7) : her.clone().add(up(0.1)))], 0.25],   // (sph18b, slam: aimed at her chest: from above her hips, tilting down with her, not up under her)   // the same lens tilts down with her into the pool
    // ("The pool" is gone: 0.15 s of scene time (6 frames at 0.75x) before the next shot, a flash cut. "The drop" (tilting down with her into the pool) holds until "Wide: where she is")
    ["Wide: where she is", tsto(T_POUND, -0.5), () => [STO.clone().addScaledVector(away, 0.82).addScaledVector(side, 0.42).add(up(0.38)), her.clone().add(up(0.3))], 0],
    /* the stomach fight: low lenses close to the pool, to the side of her and a little ahead, so her face reads in profile against the wall she is
       fighting and comes round to the lens when she looks at what has her. Each sits in a gap between the tentacles' roots (TN_DIRS, 10b):
       A is high on -side, B and C high ahead on +side, W under the pool behind her right hip, L1 / L2 low at the far end. */
    ["Pounding (her face)", T_POUND, () => [stoCamClr(-0.9, 0.48, 0.26 + 0.04 * sm(T_POUND, TNB.grabR, t), t), face(0.95, 0.45)], 0],   // at the height of her head: lower, her own arms are across her face. (round 12: her face in profile against the wall she pounds, from the side away from her swinging arm; between her face and the wall the lens was 0.5 m off her and her forearm crossed it, 52.73-53.20)
    ["The grab: her wrist", TNB.grabR - 0.06, () => [stoCam(-0.28, -0.84, 0.1, t), face(0.75, 0.45)], 0],   // her arm hauled back at us; she looks round at it: full face
    ["The machete", tsto(T_STAB, -0.52), () => [MACH_REST.clone().addScaledVector(side, 0.5).addScaledVector(away, 0.45).add(up(0.38)), MACH_REST.clone().add(up(0.1)).lerp(her.clone().add(up(0.45)), 0.5)], 0],
    ["The stab: it feels that", tsto(T_STAB, -0.05), () => [stoCam(-0.2, -0.84, -0.06, t), face(0.75, 0.45)], 0],
    ["Die, just die (her face)", tsto(T_STAB, 0.22), () => [stoCam(-1.14 + 0.05 * sm(tsto(T_STAB, 0.22), evK(T_CLENCH), evW(t)), -0.42, 0.22, t), face(0.8, 0.45)], 0],
    ...(HZ_ON ? [["In the walls", tsto(T_STAB, 1.4), () => { const k = sm(tsto(T_STAB, 1.4), tsto(T_STAB, 2.1), t), hz = STO.clone().add(new V(-0.84, 0.42, -1.02));   // (round 11) what she sees: the wall lit from behind and the shapes in it (07e); over her shoulder, creeping in
      return [gutSafe(STO.clone().add(new V(0.02 - 0.08 * k, 0.3, 0.32 - 0.1 * k)), t), hz]; }, 0]] : []),
    ["Bones (her face)", tsto(T_STAB, HZ_ON ? 2.1 : 1.4), () => [stoCam(-0.7 + 0.08 * sm(tsto(T_STAB, 1.4), evK(T_CLENCH), evW(t)), -0.9, -0.1, t), face(0.75, 0.4)], 0],   // (round 12: wider, three-quarter from her left and low; it was the "Die, just die" lens again, 3.5 s of one close-up)   // the quiet before the clench: she looks round the chamber (every lens wider than this is behind her: she faces the wall)
    ["The walls close in", tsto(T_CLENCH, 0.1), () => [stoCam(-0.6 + 0.12 * sm(tsto(T_CLENCH, 0.1), TNB.roll0, t), 0.9, Math.max(-0.1, pool + 0.24), t), face(0.6, 0.3)], 0],   // side on to the haul: she looks back over this shoulder at what has her ankles
    ["The acid rises (wide)", tsto(T_FLOOD, -0.3), () => [stoCam(0.38 - 0.08 * sm(tsto(T_FLOOD, -0.3), tsto(T_RISE, 1), t), 0.8, pool + 0.3, t), face(0.7, 0.35)], 0],   // she has rolled over and sat up, facing the far end: three-quarter front, off the line of the ankle tentacles
    // ("Chin up (at the surface)" is gone: 0.15 s of scene time (6 frames at 0.75x) before the next shot, a flash cut. "The acid rises (wide)" holds until "The surface closes (from above)")
    ["The surface closes (from above)", STO_PACE ? T_SUB - 0.27 : tsto(T_STILL, -0.9), () => [stoCamClr(0.1, 0.1, Math.max(pool + 0.3, 0.45), t), wp(R.head).lerp(wp(R.armR.hand), CAM19 ? 0.3 * sst((t - STO_HB[0] + 0.85) / 1.1) * (1 - sst((t - STO_HB[1] - 0.1) / 0.4)) : 0.65 * sst((t - STO_HB[0] + 0.15) / 0.35) * (1 - sst((t - STO_HB[1] - 0.1) / 0.4)))], 0],   // (round 11: it turns to her hand as it breaks the surface)   // (in the clenched chamber the wall stood 5 cm from the old lens, (0.25, -0.2, 0.5), and across its sight line: the first two frames after the cut were wall while it gave way. Here the line to her face is 0.2 m clear before the cut, and it meets her face. Slow pace (round 10): cut later, at T_STILL - 0.6, once the wrestle is over and the dome unclenches; cut at -0.9 the lens sat in the clenched dome and its pocket folded the wall into a 0.5 m crest)
    ["Under", STO_PACE ? T_SUB + 1.45 : tsto(T_STILL, -0.05), () => STO_BIG ? bigUnderLens(t) : [STO.clone().addScaledVector(away, 0.12).addScaledVector(side, -0.04).add(up(0.14)), wp(R.head).add(up(0.02))], 0],   // under the surface, in front of her face, above her knees
    ["Later: the chamber, flooded", T_BONES, () => [STO.clone().addScaledVector(away, 0.95 - 0.45 * sm(T_BONES, T_BONES_END, t)).addScaledVector(side, 0.35 - 0.1 * sm(T_BONES, T_BONES_END, t)).setY(poolYAt(t) + 0.3 - 0.08 * sm(T_BONES, T_BONES_END, t)), bones.position.clone().add(up(0.12))], 0],
    ["Aftermath: the lantern", T_AFTER, () => [lantern.position.clone().addScaledVector(side, 1.3 - 0.25 * sm(T_AFTER, T_AFTER + 2.8, t)).addScaledVector(away, 0.6).add(up(0.3)), lantern.position.clone().add(up(0.05))], 0],
    ["Aftermath: wide, it waits", T_AFTER + 1.6, () => [PIT.clone().addScaledVector(away, 5.6).addScaledVector(side, -2.0 + 0.08 * (t - T_AFTER)).add(up(2.9)), PIT.clone().addScaledVector(away, -1.6).add(up(0.85))], 0],   // the pit low in frame, the ruins behind it
  ];
}
/* a shot in the gullet's own frame: `along` metres up the tube from her (negative: down it, past her feet), u toward the side her face is on,
   b across; it looks at her body `lookUp` metres from the hip toward her head. flip rolls the lens so her face reads upright from behind her head.
   With sAt the lens stays `along` up the tube from where she was at that arc fraction while she moves on. */
function tubeShot(t, along, u, b, lookUp, flip, sAt) {                  // sAt: hold the lens where she was at that point of the tube (she moves on, it does not)
  const s = herS(t);
  if (along > 0) along = Math.max(along, _tubeR + 0.38, tubeReach(s) + 0.2);   // never in among what of her reaches up the tube (her hands, overhead): the shot's own reach (TUBE_REACH), and this frame's as a safety
  const sc = (sAt !== undefined ? Math.min(sAt, s) : s) - along / GC_LEN, f = tubeFrame(sc), pos = gcAt(sc, new V());
  if (sc < 0) pos.addScaledVector(f.tn, sc * GC_LEN); else if (sc > 1) pos.addScaledVector(f.tn, (sc - 1) * GC_LEN);
  pos.addScaledVector(f.gu, u).addScaledVector(f.bn, b);
  const g = tubeFrame(s), look = gcAt(s, new V()).addScaledVector(g.gu, 0.03).addScaledVector(g.tn, -lookUp);
  return [gutSafe(pos, t), look, g.gu.clone().multiplyScalar(flip ? -1 : 1).add(new V(0, flip ? -0.15 : 0.35, 0)).normalize()];
}
/* round 12: the most of her that reaches up the tube over each tube shot (metres from her hips' station; the max of both model sets, measured
   frame by frame with the body proxy, v34.2). The lens keeps that + 0.38 m up the tube for the whole shot. It used to keep this frame's reach
   + 0.38, and her hands swing that 3-20 cm frame to frame: the lens jumped with them (32.27, 39.73, 45.93, 47.5-48.7). tubeReach stays as a
   safety at + 0.2 m, which a pose change would have to beat by 0.18 m to move the lens again */
const TUBE_REACH = new Map([["Down the gullet (trailing her)", 1.28], ["Stuck in the throat (her face)", 1.30], ["It takes her (trailing her)", 1.31], ["Chewed down (trailing her)", 1.22], ["The squeeze (behind her)", 0.95],
  ["Her face: the ring closes", 0.95], ["Shoved on", 1.06], ["Clawing back up (her face)", 0.96], ["Losing it (her face)", 1.16], ["Dragged under (held)", 1.16], ["The valve: her shoulders", 0.98], ["The valve: her hips", 0.96],
  ["Forced through (her face)", 0.85], ["The duct (trailing her)", 1.22], ["The duct: where it goes", 1.23], ["The side chamber (her face)", 0.85], ["Torn away", 0.86], ["The folds (her face)", 1.05],
  ["The folds: deeper", 1.02], ["It lets up (her face)", 1.16], ["The slam (behind her)", 1.14], ["The choke (her face)", 1.08], ["Dragged on", 1.01], ["Dragged away (held)", 1.01],
  ["The last squeeze", 0.95], ["The last squeeze (her face)", 1.22], ["Her face: the second mouth", 1.11], ["It pulls her down (her face)", 1.19]]);
let _tubeR = 0;
/* gul18 r2: under the wrack ring her arms go overhead and reach further up the tube (Forced through: 1.11 m, not 0.85): the lens sat 0.2 m past her
   hands and they filled the frame (cam_lens fill 0.11, 32.2-32.7). Wrack only, this shot only: reach 1.24, so her hands stay > 0.5 m off the lens */
const TUBE_REACH_WR = new Map([["Forced through (her face)", 1.24]]);
const tubeReachOf = (nm) => (GUL_WRACK && TUBE_REACH_WR.has(nm) ? TUBE_REACH_WR.get(nm) : TUBE_REACH.get(nm));
const withReach = (L) => L.map((s) => (TUBE_REACH.has(s[0]) ? [s[0], s[1], ((f, r) => () => { _tubeR = r; try { return f(); } finally { _tubeR = 0; } })(s[2], tubeReachOf(s[0])), ...s.slice(3)] : s));
/* how far up the tube (metres, from her hips' station) any part of her reaches: her proxy's capsules projected on the tube's axis there */
function tubeReach(s) {
  if (BP.t === null || !char.visible) return 0.9;
  const c = gcAt(s, _gq), tn = gulletCurve.getTangentAt(clamp(s, 0, 1)); let r = 0;
  for (let i = 0; i < BP.n; i++) for (const E of [BP.a, BP.b]) { const d = -((E[i * 3] - c.x) * tn.x + (E[i * 3 + 1] - c.y) * tn.y + (E[i * 3 + 2] - c.z) * tn.z) + BP.r[i]; if (d > r) r = d; }
  return r;
}
/* r18 round 7b, option (a) (slam; CLENS_DEF = 45 deg, localStorage "snaptrap-cardialens" = degrees or "off"): the locked "From below: the bulbs" lens swung
   round the cardia's centre, at the same distance, toward the chamber's end of its axis until it sees the ring that far off its axis (74 deg
   as built, so near edge on); the look is kept */
const CLENS_DEF = 45, CLENS_DEG = (() => { try { if (!SPH_SLAM) return 0; const r = localStorage.getItem("snaptrap-cardialens"); if (r === "off") return 0; const d = r === null ? CLENS_DEF : +r; return d > 0 && d < 74 ? d : 0; } catch (e) { return CLENS_DEF; } })();
function clensTilt(p) { const c = cardiaRing.position, v = p.clone().sub(c), d = v.length(), ax = SPH_AX.car.clone(); if (v.dot(ax) < 0) ax.negate();
  const pr = v.clone().addScaledVector(ax, -v.dot(ax)).normalize(), a = CLENS_DEG * Math.PI / 180;
  return c.clone().addScaledVector(ax, d * Math.cos(a)).addScaledVector(pr, d * Math.sin(a)); }
/* option (b) (r18 round 7b, slam, CSHOT_X > 0): "The lip on her waist (from the side)". The exit's own section (the cut through the ring's
   middle, normal `side`, as "The ring on her waist (section)") seen three-quarter from her torso's side: the lens out in the earth on the
   cut's side, |CSHOT.a| deg round from square-on toward her head's end of the ring's axis, CSHOT.u over the ring (her chest's height: she
   lies along the tube), medium (CSHOT.d). The cut draws the sphincters' rims WHOLE (x.whole, 15b uXOff): the ring stands round her waist,
   pleated, clenching, with the walls sectioned round it; her face and arms up the tube, her legs into the chamber. From the chamber's side
   (CSHOT.a > 0) the same lens looks at her hips from behind: not used. Tried and dropped: inside the chamber (no room: the lens ended on her hip); a window cut from
   the chamber's side (it looks at her hips and legs from behind) or from her torso's side (it cuts the tube she is in: flat caps) */
const CSHOT = { d: 1.5, a: -35, u: 0.35, tw: 0.1 };
function cshotLens() { const c = cardiaRing.position, ax = SPH_AX.car.clone(); if (ax.dot(STO.clone().sub(c)) < 0) ax.negate();   // (ax: into the chamber)
  const sd = side.clone().addScaledVector(up(1), -side.y).normalize(), ah = ax.clone().addScaledVector(sd, -ax.dot(sd)).setY(0).normalize(), a = CSHOT.a * Math.PI / 180;
  const n = sd.clone().multiplyScalar(Math.cos(a)).addScaledVector(ah, Math.sin(a)).normalize();
  return [c.clone().addScaledVector(n, CSHOT.d).add(up(CSHOT.u)), c.clone().addScaledVector(ax, -CSHOT.tw).add(up(0.02))]; }
const gutSafe = (p, t) => (inGut(t) ? gutProject(p, t, p) : p);           // a directed lens inside her never ends up in a wall
/* ---------- the creature's insides as space a camera may occupy: analytic and cheap, no raycasts ----------
   gutClear(p, t): signed clearance in metres, > 0 where the lens is safe, < 0 in a wall, under the ground, or outside the creature once she is in it.
   gutProject(p, t, out): the nearest safe point. Margins lean on 12a_gut_anim, which opens any gullet ring within 0.45 m of the lens to the
   lens's distance + 0.16 and pushes stomach wall vertices 0.28 m clear of it, so near the axis / inside the chamber the walls never reach the lens. */
const GC_N = Math.round(96 * GUL_XL), gcPts = Array.from({ length: GC_N + 1 }, (_, i) => gulletCurve.getPointAt(i / GC_N)), GC_LEN = gulletCurve.getLength();
const GUL_FREE = 0.26, FUN_M = 0.15, LID_Y = -0.18;
const _ga = new V(), _gb = new V(), _gq = new V(), _gf = new V();
const gcAt = (s, out) => { const x = clamp(s, 0, 1) * GC_N, i = Math.min(GC_N - 1, Math.floor(x)); return out.copy(gcPts[i]).lerp(gcPts[i + 1], x - i); };
function gulNear(p) {                                                     // nearest station on the gullet: s (arc fraction), d (distance)
  let bi = 0, bd = 1e9; for (let i = 0; i <= GC_N; i++) { const d = gcPts[i].distanceToSquared(p); if (d < bd) { bd = d; bi = i; } }
  let bs = bi / GC_N, best = Math.sqrt(bd);
  for (let j = bi - 1; j <= bi; j++) { if (j < 0 || j >= GC_N) continue; _ga.subVectors(gcPts[j + 1], gcPts[j]); const u = clamp(_gb.subVectors(p, gcPts[j]).dot(_ga) / _ga.lengthSq(), 0, 1); const d = _gq.copy(gcPts[j]).addScaledVector(_ga, u).distanceTo(p); if (d < best) { best = d; bs = (j + u) / GC_N; } }
  return { s: bs, d: best };
}
const gutOpen = (t) => t >= T_GULP - 0.05 && t < T_FALL + 0.9;              // the throat ring has parted: funnel and gullet are one space (until she is well out the bottom of it and a lens that followed her down has come out after her)
const stoShape = (t) => { const c = sm(T_CLENCH, tsto(T_CLENCH, 1.4), t), k = 0.8 * (1 - STO_CX * c); return new V(STO_R.x * k, STO_R.y * (1 - STO_CY * c) * 0.8, STO_R.z * k); };
function clFunnel(p, t) { const r = Math.hypot(p.x - PIT.x, p.z - PIT.z); return Math.min(funnelR(clamp(p.y, -3.62, 0)) - FUN_M - r, p.y - (gutOpen(t) ? -3.8 : -3.35), LID_Y - p.y); }
function clStomach(p, t) { const R3 = stoShape(t), q = Math.hypot((p.x - STO.x) / R3.x, (p.y - STO.y) / R3.y, (p.z - STO.z) / R3.z); return Math.min((1 - q) * R3.y, _fUnder ? poolYAt(t) - 0.1 - p.y : p.y - poolYAt(t) - 0.12); }   // (_fUnder: the follow lens under the acid with her, round 12)
function gutClear(p, t) {
  if (!inGut(t)) return p.y - groundH(p.x, p.z) - 0.15;
  let c = Math.max(clFunnel(p, t), clStomach(p, t));
  if (gutOpen(t)) c = Math.max(c, GUL_FREE - gulNear(p).d);
  return c;
}
function gutProject(p, t, out) {
  out = out || new V(); if (gutClear(p, t) >= 0) return out.copy(p);
  if (!inGut(t)) return out.copy(p).setY(groundH(p.x, p.z) + 0.15);
  const cands = [];
  { const y = clamp(p.y, gutOpen(t) ? -3.78 : -3.33, LID_Y - 0.01), dx = p.x - PIT.x, dz = p.z - PIT.z, r = Math.hypot(dx, dz) || 1e-6, rr = Math.min(r, Math.max(0, funnelR(clamp(y, -3.62, 0)) - FUN_M - 0.01));
    cands.push(new V(PIT.x + dx / r * rr, y, PIT.z + dz / r * rr)); }
  { const R3 = stoShape(t), v = new V((p.x - STO.x) / R3.x, (p.y - STO.y) / R3.y, (p.z - STO.z) / R3.z), q = v.length(), k = q > 0.97 ? 0.97 / q : 1;
    const c = new V(STO.x + v.x * k * R3.x, STO.y + v.y * k * R3.y, STO.z + v.z * k * R3.z); if (_fUnder) c.y = Math.min(c.y, poolYAt(t) - 0.11); else c.y = Math.max(c.y, poolYAt(t) + 0.13); cands.push(c); }
  if (gutOpen(t)) { const n = gulNear(p), c = gcAt(n.s, new V()), d = p.clone().sub(c), l = d.length(); cands.push(l > GUL_FREE - 0.01 ? c.addScaledVector(d, (GUL_FREE - 0.01) / l) : p.clone()); }
  let best = cands[0], bd = 1e9; for (const c of cands) { const d = c.distanceToSquared(p); if (d < bd && gutClear(c, t) > -0.02) { bd = d; best = c; } }
  return out.copy(best);
}
/* the farthest fraction of a→b the lens can travel without leaving free space (tol: how far into the margins it may cut) */
function freeAlong(a, b, t, tol = 0, n = 14) { for (let i = 1; i <= n; i++) { _gf.copy(a).lerp(b, i / n); if (gutClear(_gf, t) < -tol) return (i - 1) / n; } return 1; }
/* staging: "clear" plays the ESSENTIAL shots (the fight at the lip as a few held takes); anything else plays every shot but the CLEAR_ONLY ones */
const ESSENTIAL = new Set(["Through the ferns", "Wide: the clearing", "The last camp", "The last camp (her face)", "Her face: what's that?", "Creeping to the hole", "The poke (from the hole)", "It twitches (her face)", "ROAR", "ROAR: her face",
  "The run (toward us)", "The whip (from behind)", "The log", "Trip", "The slash", "They rise (past her)", "It comes for her (her face)", "The feint (side)", "The hack (it misses)", "Wrist vine", "Wide: toward the lip", "Hanging on (her face)", "Shadow play: the fight at the lip",
  "Under the lip (her face)", "The bite", "Please (over the lip)", "POV: the sky closes", "SNAP",
  "Inside: the jaws shut", "The throat opens (from above)", "Down the gullet (trailing her)", "Stuck in the throat (her face)", "It takes her (trailing her)", "It lets up (her face)", "The slam (behind her)", "It pulls her down (her face)", "Forced through (from the stomach)", "Bones (her face)", "The squeeze (behind her)", "Her face: the ring closes", "Shoved on", "Clawing back up (her face)", "Losing it (her face)",
  "The valve: her shoulders", "The valve: her hips", "Forced through (her face)", "The duct (trailing her)", "The duct: where it goes", "The side chamber (her face)", "Torn away", "The folds (her face)", "The folds: deeper", "The choke (her face)", "Dragged on", "The last squeeze", "The last squeeze (her face)", "Her face: the second mouth", "The second mouth (from the stomach)",
  "The drop", "Wide: where she is", "Pounding (her face)", "The grab: her wrist", "The machete", "The stab: it feels that", "Die, just die (her face)", "In the walls", "The walls close in", "The acid rises (wide)",
  "The surface closes (from above)", "Under", "Later: the chamber, flooded", "Aftermath: the lantern", "Aftermath: wide, it waits"]);
if (SPRAY_ON) for (const n of ["It uncoils over her", "It toys with her", "Her face: it is choosing", "The first gush", "Her face, under it", "The second spewer (wide)", "It hangs over her (side)", "The everter (close)"]) ESSENTIAL.add(n);   // (round 18: the sprayers' beat, sprShots)
const CLEAR_ONLY = new Set(["Shadow play: the fight at the lip", "Under the lip (her face)", "Please (over the lip)"]);
const _stg = { n: -1, t: NaN, P: null, st: "", L: null, on: (() => { try { return localStorage.getItem("snaptrap-perf-shots") !== "off"; } catch (e) { return true; } })() };
function stagedShots(t, P) { if (!_stg.on) return stagedShots0(t, P);
  if (_stg.n === FRAME_N && _stg.t === t && _stg.P === P && _stg.st === S.staging) return _stg.L;
  const L = stagedShots0(t, P); _stg.n = FRAME_N; _stg.t = t; _stg.P = P; _stg.st = S.staging; _stg.L = L; return L; }
/* round 22 (ev19), SEEKFIX: the frame's first shotIndex runs before she is posed, so the list (whose section lenses aim at her head as it is built) was made on LAST frame's
   head and kept for the frame. In play that is one frame; after a jump it is wherever she was before: "Shoved on (cutaway)", "The coil (from its heart)" and "Under (section)"
   opened on bare earth. On a jump the list is dropped once she is posed (17_game, after applyPose) */
let _stgT = null;
function stgPosed(t) { const jump = _stgT === null || t < _stgT || t - _stgT > 0.25; _stgT = t; if (jump && SEEKFIX) _stg.n = -1; }
function stagedShots0(t, P) { const clear = S.staging === "clear"; return c19FaceSects(withReach(SHOTS_MODE === "story" ? storyList(t, P) : shotList(t, P))).filter((s) => (clear ? ESSENTIAL.has(s[0]) || STORY_NEW.has(s[0]) : !CLEAR_ONLY.has(s[0]))); }
/* cam19 (qa20 detailed pass, parent's face rule: a shot named for her face holds her face at 15%+ of the frame's height, lit, for most of it):
   the tube's face shots look down the gullet onto her crown, or at a dot 1.6 m down it (her arms overhead keep the tube lens back). With the
   X-ray on, the same slot (name, start, blend) takes an X-ray face section: a three-quarter lens on her face from beside the tube ([d m out,
   along m up the tube, aim m down her body]), seen through a plane cut of the tube at her head facing the lens (15b mode 2). Eased 0.3 s.
   Without the X-ray they play as before */
const CAM19_FSECT = { "Clawing back up (her face)": [0.78, 0.06, 0.02], "Forced through (her face)": [0.75, 0.06, 0.02], "The last squeeze (her face)": [0.75, 0.06, 0.02, 1.1],
  // (face20's table, qa20 Q42: no face to the lens in these: the same X-ray face section)
  "Stuck in the throat (her face)": [0.75, 0.06, 0.02], "The side chamber (her face)": [0.78, 0.06, 0.02, 0.9], "The choke (her face)": [0.75, 0.06, 0.02], "Her face: the second mouth": [0.75, 0.06, 0.02, 1.1], "It pulls her down (her face)": [0.75, 0.06, 0.02, 1.1],
  "She might get out (her face)": [0.8, 0.06, 0.02, 1.1], "Sliding out (her face)": [0.8, 0.06, 0.02, 1.1] };
if (typeof FUN_ROUND !== "undefined" && FUN_ROUND) delete CAM19_FSECT["Stuck in the throat (her face)"];   // (the throat stands open round her now: its own lens, in the open throat, no cut: the face section's cut face lay over most of this shot)
const CAM19_FSECT_OVR = new Set(["She might get out (her face)", "Sliding out (her face)"]);   // (these had a whole-body section: the top of her head to the lens as she looks down: the face section instead)   // ([3]: the cut's reach round her, m (0.5): at the cardia the stomach's bulk stands beside the tube)
const _fsF = new V();
function c19FsAxes(name, t) { const hd = headW(), ft = wp(R.legL.ft || R.legL.ankle).lerp(wp(R.legR.ft || R.legR.ankle), 0.5), tn = hd.clone().sub(ft).normalize();
  _fsF.set(0, 0, 1).applyQuaternion(R.head.getWorldQuaternion(_rhQ)); c19Ease("c19fsF" + name, _fsF, t, 0.5); const f = _fsF.clone();
  const dir = f.addScaledVector(tn, -0.75 * f.dot(tn)); if (dir.lengthSq() < 0.04) dir.copy(roomySide(herM(t))); dir.addScaledVector(tn, -dir.dot(tn) * 0.25).normalize(); return { hd, tn, dir }; }
function c19FaceSect(s) { const o = CAM19_FSECT[s[0]], nm = s[0];
  const lens = () => { const { hd, tn, dir } = c19FsAxes(nm, t), L = hd.clone().addScaledVector(dir, o[0]).addScaledVector(tn, o[1]), T = hd.clone().addScaledVector(tn, -o[2]);
    c19Ease("c19fsL" + nm, L, t, 0.3); c19Ease("c19fsT" + nm, T, t, 0.3); return [L, T, tn.clone()]; };   // (up along her body to her head: she goes down the tube head first, so the tube shots flip it too)
  const cut = () => { const { hd, tn, dir } = c19FsAxes(nm, t); return { mode: 2, p: hd.clone().addScaledVector(dir, 0.02), n: dir, axis: tn, len: Math.max(0.6, o[3] || 0), rad: o[3] || 0.5, open: 1 }; };
  return [s[0], s[1], lens, s[3], cut]; }
/* cam19 (parent / spew21: the direct hit must read as the acid eating at her): with spew21's fluid on, "It spews by her" is (1) held on the
   firing: its lens pulled back 0.35 m from, and aimed at, a point between A's mouth and her head (A's head sat in the dim top-left corner,
   30 deg off the frame's middle), (2) an ADDED cut-in "It eats at her (close)" 0.5 s after the gout lands, 0.9 s: close on her left shoulder
   and upper arm from behind-left, her face at the frame's edge, (3) the shot itself again, on its own lens, for B's spew. Nothing re-timed */
const C19_SPEW_CLOSE = "It eats at her (close)";
const C19_EAT = (() => { try { return localStorage.getItem("snaptrap-cam19-eat") !== "off"; } catch (e) { return true; } })();
function c19Spew(list) { let on = false; try { on = SPEW21 && EVS_ON; } catch (e) {} if (!on) return list; const i = list.findIndex((s) => s[0] === "It spews by her"); if (i < 0) return list;
  const s = list[i], ta = T_EVS0 + EVS.aSpew, tc0 = ta + 0.75, tc1 = ta + 1.4; if (!(s[1] < tc0) || (list[i + 1] && list[i + 1][1] <= tc1)) return list;
  const fire = () => { const r = s[2](), m = spwMouth(0, t), hd = headW(); if (!m || !r[0]) return r; const M = m.p.clone().lerp(hd, 0.66).add(up(-0.1)), L = r[0].clone(); L.addScaledVector(L.clone().sub(M).normalize(), 0.35).add(up(0.05)); gutSafe(L, t);
    c19Ease("c19fireL", L, t, 0.3); c19Ease("c19fireT", M, t, 0.3); return [L, M]; };
  // (parent, v41.05: behind her LEFT shoulder, 0.9-1.1 m, looking past it up the stream toward A's mouth: her shoulder and upper arm in the
  // foreground lower left, A's head receding upper right; from +0.75 s after contact, when the thrown sheet has fallen; never under or in
  // front of her torso)
  const close = () => { const sh = wp(R.armL.sh), sr = wp(R.armR.sh), hd = headW(), m = spwMouth(0, t); const M = m ? m.p.clone() : hd.clone().add(up(0.6));
    const lf = sh.clone().sub(sr).setY(0); if (lf.lengthSq() < 1e-4) lf.copy(side); lf.normalize(); const toM = M.clone().sub(sh).normalize(), bk = toM.clone().negate().setY(0).normalize();
    const L = sh.clone().addScaledVector(bk, 1.0).addScaledVector(lf, 0.12).add(up(0.22)), T = sh.clone().lerp(M, 0.62);
    bodyPushOut(L, 0.35); gutSafe(L, t); c19Ease("c19eatL", L, t, 0.3); c19Ease("c19eatT", T, t, 0.3); return [L, T]; };
  const out = C19_EAT ? [...list.slice(0, i), [s[0], s[1], fire, s[3]], [C19_SPEW_CLOSE, tc0, close, 0], [s[0], tc1, s[2], 0], ...list.slice(i + 1)] : [...list.slice(0, i), [s[0], s[1], fire, s[3]], ...list.slice(i + 1)];   // (parent: the shoulder cut-in is opt-in: snaptrap-cam19-eat)
  // qa19 #52 "The roof lets go": she ducks to the frame's bottom edge (end20's duck and press) and the deluge lands out of picture: aimed
  // between S4's mouth and her head (3:2 toward her, 0.12 m low), pulled back 0.3 m and dropped 0.08 m, so the bulb's mouth, the falling mass
  // and her under her crossed forearms are all in frame for the whole flow
  const j = out.findIndex((q) => q[0] === "The roof lets go"); if (j >= 0) { const d = out[j];
    out[j] = [d[0], d[1], () => { const r = d[2](), m = spwMouth(3, t), hd = headW(); if (!m || !r[0]) return r; const hp = wp(R.legL.hp).lerp(wp(R.legR.hp), 0.5), top = m.p.clone().add(up(0.12)), M = top.clone().lerp(hp, 0.5);
      const span = top.y - hp.y, fv = cam.fov * Math.PI / 360, dist = Math.max(1.2, (0.5 * span + 0.15) / Math.tan(fv * 0.78)), dir = r[0].clone().sub(M).setY(0); if (dir.lengthSq() < 1e-4) dir.copy(away); dir.normalize();
      const L = M.clone().addScaledVector(dir, dist).add(up(-0.1)); gutSafe(L, t); c19Ease("c19roofL", L, t, 0.3); c19Ease("c19roofT", M, t, 0.3); return [L, M]; }, d[3], ...d.slice(4)]; }   // (acid18 v41.07: S4 rears 0.7-0.8 m over her: framed from what must be in it: its mouth to her hips, centred, at the distance that fits that span (0.78: the bars))
  return out; }
// (face20's table: "The ring hits (her face)" 0.45 s, too short for her face to read: it opens 0.15 s sooner, on her face before the ring
// strikes, out of "The walls close in" (0.74 s, still 0.59 s); "Spat back (wide)" and its spit untouched)
function c19RingHit(list) { const i = list.findIndex((s) => s[0] === "The ring hits (her face)"); if (i < 1) return list; const s = list[i], p = list[i - 1], nx = list[i + 1];
  if (!nx || nx[1] - s[1] >= 0.6 || s[1] - p[1] < 0.7) return list; const out = list.slice(); out[i] = [s[0], s[1] - 0.15, ...s.slice(2)]; return out; }
// (qa20 Q52: "From below: her legs kick" had the collar's own section lens and aim (her chest and head): the same picture as "The collar
// (section)" and her legs below the frame's foot: the same side of the cut, the lens moved down her by as much as the aim, which is her
// knees (her hips to her boots): her legs kicking fill the frame, the collar's ring at the top)
function c19Legs(list) { const i = list.findIndex((s) => s[0] === "From below: her legs kick"); if (i < 0 || !list[i][4]) return list; const s = list[i];
  const lens = () => { const r = s[2](); if (!r[0]) return r; const kn = wp(R.legL.kn).lerp(wp(R.legR.kn), 0.5), ft = wp(R.legL.ft).lerp(wp(R.legR.ft), 0.5), T = kn.clone().lerp(ft, 0.55);
    const L = r[0].clone().add(T.clone().sub(r[1])).add(up(0.05)); bodyPushOut(L, 0.3); c19Ease("c19legL", L, t, 0.3); c19Ease("c19legT", T, t, 0.3); return [L, T, ...r.slice(2)]; };
  const out = list.slice(); out[i] = [s[0], s[1], lens, ...s.slice(3)]; return out; }
// (parent, lab18: "Bones (her face)": her left forearm on the machete grip crosses her chin from the lens' side (low, to her left) and her head
// is turned from it: the lens out along her face's line (her head's +z, chin up ~24 deg), 0.85 m, a touch to her right (away from the gripping
// arm) and a little under her eyes, aimed at her head; her face's line eased (0.6 s), the lens and aim eased (0.3 s))
function c19Bones(list) { const i = list.findIndex((s) => s[0] === "Bones (her face)"); if (i < 0) return list; const s = list[i];
  const lens = () => { const hd = headW(); _fsF.set(0, 0, 1).applyQuaternion(R.head.getWorldQuaternion(_rhQ)); c19Ease("c19boF", _fsF, t, 0.6); _fsF.normalize();
    const rt = new V().crossVectors(up(1), _fsF).setY(0); if (rt.lengthSq() < 1e-4) rt.copy(side); rt.normalize(); if (rt.dot(wp(R.armL.sh).sub(hd)) > 0) rt.negate();
    const L = hd.clone().addScaledVector(_fsF, 0.85).addScaledVector(rt, 0.15).add(up(-0.08)), T = hd.clone().add(up(-0.02)); if (inGut(t)) { stoInside(L, t); bodyPushOut(L, STO_CLR || 0.3); gutSafe(L, t); }
    c19Ease("c19boL", L, t, 0.3); c19Ease("c19boT", T, t, 0.3); return [L, T]; };
  const out = list.slice(); out[i] = [s[0], s[1], lens, ...s.slice(3)]; return out; }
// (parent, face20's table: "It twitches (her face)" was her whole figure at 1.7 m: the shot's own line, in to 0.95 m from her head, aimed at
// her face (her head and shoulders, the petals lifting behind her))
function c19Twitch(list) { const i = list.findIndex((s) => s[0] === "It twitches (her face)"); if (i < 0) return list; const s = list[i];
  const lens = () => { const r = s[2](); if (!r[0]) return r; const T = headW().add(up(-0.04)), d = r[0].clone().sub(T); if (d.lengthSq() < 1e-4) return r; const L = T.clone().addScaledVector(d.normalize(), 0.95); bodyPushOut(L, 0.3);
    c19Ease("c19twL", L, t, 0.25); c19Ease("c19twT", T, t, 0.25); return [L, T]; };
  const out = list.slice(); out[i] = [s[0], s[1], lens, ...s.slice(3)]; return out; }
// (sph18, parent: the throat ring is to stay on her, opening only a local notch where a lens passes its lip: "The squeeze (behind her)" came
// down onto the ring's plane 12 cm off its axis (31.45-31.55) and "Her face: the ring closes" sat in it (31.52-31.62, crossing it three
// times): both kept 0.22 m below the plane (the first had sat in the lip, 2-13 cm over the plane, looking down at her through it): the lens reaches the far side only on the cut from "Dragged under (held)", never through the lip)
const C19_RINGSIDE = { "The squeeze (behind her)": -0.22, "Her face: the ring closes": -0.22 };
function c19RingSide(list) { return list.map((s) => { const k = C19_RINGSIDE[s[0]]; if (k === undefined) return s;
  return [s[0], s[1], () => { const r = s[2](); if (!r[0]) return r; const rp = throatRing.getWorldPosition(new V()), n = up(1).applyQuaternion(throatRing.getWorldQuaternion(new THREE.Quaternion())), h = r[0].clone().sub(rp).dot(n);
    if (k > 0 ? h >= k : h <= k) return r; const L = r[0].clone().addScaledVector(n, k - h); c19Ease("c19rsL" + s[0], L, t, 0.2); return [L, ...r.slice(1)]; }, ...s.slice(3)]; }); }
function c19FaceSects(list) { if (CAM19) list = c19RingSide(c19Twitch(c19Bones(c19Legs(c19RingHit(c19Spew(list)))))); let xr = false; try { xr = XRAY_ON; } catch (e) {} if (!CAM19 || !xr) return list; return list.map((s) => (s[4] && !CAM19_FSECT_OVR.has(s[0]) ? s : CAM19_FSECT[s[0]] ? c19FaceSect(s) : CAM19_FXR.has(s[0]) ? [s[0], s[1], () => sprFaceXr(t), s[3], () => c19FaceXrCut(t)] : s)); }
// ("Her face: it is choosing": she faces the near wall, so every face lens was clamped round behind her (her hand and the machete's handle over
// her face): the X-ray face lens of "Her face, under it" (c19FaceXr, beyond the wall, three-quarter on her face, through a plane cut of it)
const C19_XR_SLOW = { "Die, just die (her face)": [1.2, 0.45] };
const CAM19_FXR = new Set(["Her face: it is choosing", "Die, just die (her face)"]);   // ("Bones (her face)" tried: the cut missed the wall slab over her head and then her face turns from it: left as it was)
/* ---------- the storyboard (round 9, session "story9"; docs/STORYBOARD.md) ----------
   "Shots: storyboard" (the default) is the classic list above with a few shots replaced, split or re-timed; "classic" plays shotList exactly
   (the page's "Shots" button: localStorage snaptrap-shots = "classic", then a reload). Every new shot is keyed to the T_ constants, nothing
   in the film's timing moves. New kinds of lens: locked-off lenses that wait ahead of her or stay behind as she is carried away (they pan,
   never travel), from below, and four X-ray shots (15b_xray.js: a shot's 5th field is its X-ray spec) seen from out in the earth beside the
   tube / the chamber. Without X-ray (the "X-ray" button) the X-ray shots are left out and the classic shots they replaced play instead. */
/* round 15 ("pol15c"): the edit of the swallow and the stomach (19-70 s) behind the page's "Cut" button (localStorage snaptrap-gutcut, then a
   reload): tight (default: the polished edit, cutEdit below), classic (exactly v36's storyboard), longtake (slow dread: fewer, longer, moving
   takes) or handheld (found footage: an operator in there with her). Only the storyboard plays it; the QA-locked shots are left as they are. */
const GUTCUT = (() => { try { const m = localStorage.getItem("snaptrap-gutcut"); return ["classic", "longtake", "handheld"].includes(m) ? m : "tight"; } catch (e) { return "tight"; } })();
/* round 19 (cam19, localStorage "snaptrap-cam19" = "off" for v40.74's lenses exactly): framing glitches in 19 s .. the end. The two-sided
   face lenses (sprFaceLens, sprFaceXr) choose their side at the shot's first frame and keep it (they blended across her when the clamps'
   pull changed: "It hangs over her (side)" swept 1.5 m round her in 0.3 s, "Her face, under it" jumped 0.32 m, "Spat back (her face)" 0.15 m);
   the head-tracking lenses are eased (CAM19_EASE); "Her face, under it" closer, its window wider, the spewer heads over her in the frame;
   "The surface closes" drifts to her hand instead of whipping to it in the shot's last 0.4 s. */
const CAM19 = (() => { try { return localStorage.getItem("snaptrap-cam19") !== "off"; } catch (e) { return true; } })();
const CAM19_EASE = { "It hangs over her (side)": 0.22, "Spat back (her face)": 0.4, "The ring hits (her face)": 0.14, "Under": 0.22, "The surface closes (from above)": 0.2, "Pounding (her face)": 0.2, "At the surface (her face)": 0.2 };
if (EVB_ON) CAM19_EASE["Her face: it is in here with her"] = CAM19_EASE["A breath"] = 0.22;
if (typeof EVS_ON !== "undefined" && EVS_ON && !(typeof FACE20 !== "undefined" && FACE20)) CAM19_EASE["Her face: it unrolls at her"] = 0.25;   // (not over face20's own lens (f20UnrollLens): the ease lagged it into her shoulder at 97.8-98.2)
// the face lens follows her face's line over this many seconds (default 0.5); the everter beats' face shots slower: she looks round fast there and the lens orbited ~120 deg/s (81.6, 97.5)
// shots that must keep her head in frame: the aim turned toward her head just as far as puts it inside (0.55 of the half-height, the bars,
// 0.8 of the half-width); "It rears over her" (acid18's lens) had her as a sliver in the bottom corner, head out of frame all shot
const CAM19_KEEPHEAD = new Set(["It rears over her"]);
function c19KeepHead(r, t) { const L = r[0], T = r[1], hd = headW(), tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect;
  const inside = (T2) => { const F = T2.clone().sub(L).normalize(), Rt = new V().crossVectors(F, up(1)).normalize(), Up = new V().crossVectors(Rt, F), v = hd.clone().sub(L), z = v.dot(F); return z > 0.1 && Math.abs(v.dot(Up) / z) < 0.55 * tv && Math.abs(v.dot(Rt) / z) < 0.8 * th; };
  if (inside(T)) return r; for (let k = 0.1; k <= 1.001; k += 0.1) { const T2 = T.clone().lerp(hd, k); if (inside(T2)) return [L, T2, ...r.slice(2)]; } return [L, T.clone().lerp(hd, 1), ...r.slice(2)]; }
const CAM19_FTAU = { "Her face: it is in here with her": 1.1, "Her face: it unrolls at her": 1.1 };
let _c19Key = null, _c19T0 = -1e9; const _c19W = {};
// qa19 #8: "(her face)" shots that showed the back or top of her head: a three-quarter front on her face (sprFaceLens: yaw deg off her face's
// line, dist m, lift m; the side kept for the shot). The drawn wall gives way round the lens (12a), so it can stand between her and the wall
const CAM19_FACE = { "Pounding (her face)": [40, 0.8, 0.04], "At the surface (her face)": [0, 0.7, 0.35, 0.22] };   // ("Die, just die" and "Bones": she faces the wall ~0.5 m off; every lens tried (18-80 deg, 0.6-1.05 m) is clamped round behind her head: left as they were, for lab18's head turn)
// qa19 #25: the everters' flesh takes the X-ray cut (12dz xrHooks SPHD.MATS): in "Her face, under it" S1's head on the lens side of the section
// was cut to a hollow pink cup. Their materials are drawn whole through the cut in that shot (15b's per-material uXOff, as bulbMat's "whole")
const C19_SPW_WHOLE = { value: 0 }, C19_WHOLE_SHOTS = new Set(["Her face, under it"]);
if (CAM19 && typeof SPHD !== "undefined" && SPHD && SPHD.MATS) for (const m of SPHD.MATS) if (m && m !== SPHD.acidTube && m !== SPHD.acidFilm && !m.userData.xrOff) m.userData.xrOff = C19_SPW_WHOLE;
const c19Now = () => t;   // (the scene's own time (17_game's t): mob20's staging and the clear-staging filter call lenses at other times, before her pose is set for them)
function c19Ease(k, v, tt, tau) { if (tt === c19Now()) spwVEase(k, v, tt, tau); }   // (cam19's eases only on the frame's own time: a look-ahead call at t - 0.075 with her head unposed (forward = (0,0,1)) fed "Spat back (her face)" a false face line after a seek)
function c19Latch(key, t, w, soft) { if (t !== c19Now()) return soft !== undefined ? soft : w; const o = _c19W[key]; if (o && t >= o.t && t - o.t < 0.25) { o.t = t; return o.w; } if (soft !== undefined && t - _c19T0 > 0.1) return soft; _c19W[key] = { t, w }; return w; }   // (soft: a seek into the middle of the shot keeps the soft blend: the latched side is the one chosen as the shot opens, and from mid-shot the hard side can be behind a sprayer ("Spat back (her face)" 125.5 by director stepTo))   // (a side kept for the whole shot; a seek or a new shot chooses afresh)
const SHOTS_MODE = (() => { try { return localStorage.getItem("snaptrap-shots") === "classic" ? "classic" : "story"; } catch (e) { return "story"; } })();
const coilC = (y) => gulPt(GUL_COIL.a0, -GUL_COIL.R, y);                  // the coil's axis (it winds round this vertical line)
const chestAt = (P) => lerp3(P.hip, headW(), 0.6);
const tubePt = (m) => gcAt(m / GUL_LEN, new V());
/* a lens out in the earth beside the tube at station m: off the axis along `dir` (unit, ~perpendicular to the tube) by `d` metres */
function earthLens(m, dir, d, y) { return tubePt(m).addScaledVector(dir, d).add(up(y || 0)); }
/* the horizontal direction off the tube at m (perpendicular to it) with the most room: the side whose line meets the least of the rest of the
   gullet within `reach` (the coil's other runs, the throat's leg) */
const _sideCache = new Map();
function roomySide(m, reach = 1.6) {
  const key = Math.round(m * 100); if (_sideCache.has(key)) return _sideCache.get(key).clone();
  const s = m / GUL_LEN, tn = gulletCurve.getTangentAt(clamp(s, 0, 1)), n = new V(-tn.z, 0, tn.x).normalize(), c = tubePt(m);
  let best = null, bd = -1;
  for (const sg of [1, -1]) { let dmin = 9; const dir = n.clone().multiplyScalar(sg);
    for (let k = 1; k <= 12; k++) { const p = c.clone().addScaledVector(dir, reach * k / 12).add(up(0.15 * k / 12));
      for (let i = 0; i <= GC_N; i++) { if (Math.abs(i / GC_N * GC_LEN - m) < 1.2) continue; dmin = Math.min(dmin, gcPts[i].distanceTo(p)); } }
    if (dmin > bd) { bd = dmin; best = dir; } }
  _sideCache.set(key, best); return best.clone();
}
const CAMP_SKQ = 0.16;
const WIDE_LIP = [3.5, -1.5, 0.38];
const BITE_CAM = [0.8, 0.1, -0.12];
/* open22 (parent): "The bite" as a section. Inside the funnel there is no room for a lens: the feeler on her wrist crossed it and hid her
   (22.42). The lens goes out into the earth on the same side (her jaws and the feeler in profile), BITE_SECT[0] m from her, and the funnel's
   wall on the lens's side of a plane just short of her is cut away (15b mode 2: the cut face is the funnel's own dark cap). X-ray on only;
   with it off, or snaptrap-open-bite off, the shot is as it was. [distance, height over her head, plane's distance short of her, look: head -> wrist] */
const BITE_SECT = [0.95, 0.05, 0.3, 0.4];
function biteSectOn() { let xr = false; try { xr = XRAY_ON; } catch (e) {} return BITE22 && xr && EASE21; }
function biteSect() { const h = headW(), wr = wp(R.armL.hand), c = h.clone().lerp(wr, BITE_SECT[3]);
  const d = side.clone().multiplyScalar(BITE_CAM[0]).addScaledVector(away, BITE_CAM[1]).setY(0).normalize(); c19Ease("o22biteC", c, t, 0.06);
  return { L: c.clone().addScaledVector(d, BITE_SECT[0]).add(up(BITE_SECT[1])), T: c, cut: { mode: 2, p: c.clone().addScaledVector(d, BITE_SECT[2]), n: d, axis: up(1), len: 1.3, rad: 2.6, open: 1 } }; }
const STORY_LOCKED = new Set(["Dragged down (one take)", "The collar (section)", "From below: her legs kick", "The ring rolls down her (gullet section)", "The ring rolls over her (section)", "From below: the throat ring", "Shoved on (cutaway)", "The coil (from its heart)", "The choke (cross-section)", "From below: the bulbs", "The acid rises (cross-section)", "Drawn down (from below)", "The valve (section)", "The folds (section)", "Chewed through (section)"]);   // locked-off: no handheld drift (16c)
function curShot(t, P) { const L = stagedShots(t, P); let i = 0; while (i < L.length - 1 && t >= L[i + 1][1]) i++; return L[i]; }
const STORY_NEW = new Set(["Her feet come through (from below)", "It spits in her face", "Under (section)", "The ring on her waist (section)", "She might get out (her face)", "The second mouth (section, wide)", "Sliding out (her face)", "It lets her go (wide)", "Dragged down (one take)", "The collar (section)", "From below: her legs kick", "Dragged under (held)", "The ring rolls down her (gullet section)", "The ring rolls over her (section)", "The ring hits (her face)", "Spat back (wide)", "From below: the throat ring", "Shoved on (cutaway)", "The coil (from its heart)", "The choke (cross-section)", "Dragged away (held)", "From below: the bulbs", "The acid rises (cross-section)", "At the surface (her face)", "Spat back (her face)", "Chewed down (trailing her)", "Drawn down (from below)", "The valve (section)", "The folds (section)", "Chewed through (section)"]);
if (EVS_ON) for (const n of ["The everter unrolls (close)", "Her face: it unrolls at her", "It comes at her", "It rears over her", "The second one (close)", "It spews by her", "The roof lets go", ...(CAM19 ? ["It eats at her (close)"] : [])]) STORY_NEW.add(n);   // (round 19, acid18 12dz)
if (typeof BURN_X !== "undefined" && BURN_X > 0) STORY_NEW.add("Her face: it burns");   // (face20: the added shot at the everter sequence's end)
if (EVB_ON) for (const n of ["Something in the pool (close)", "Her face: it is in here with her", "It comes for her", "It comes for her (close)", "She cuts it", "The cut (close)", "It goes under", "A breath", "The stomach turns on her", "It looks at her", "The wall has the blade"]) STORY_NEW.add(n);   // (round 19, 12dx)
function storyList(t, P) {
  const L = shotList(t, P), by = new Map(L.map((s) => [s[0], s])), her = P.hip.clone(), xr = XRAY_ON, out = L.slice();
  const drop = (n) => { const i = out.findIndex((s) => s[0] === n); if (i >= 0) out.splice(i, 1); };
  const NO_HOLD = new Set(["At the surface (her face)", ...(EXIT_X > 0 ? ["The lip on her waist (from the side)", "The ring on her waist (section)", "She might get out (her face)", "The second mouth (section, wide)", "Sliding out (her face)", "It lets her go (wide)", "The drop"] : [])]), face = (k, y) => lerp3(her.clone().add(up(y)), headW(), k);   // (round 12: shots the X-ray hold below must not push back)
  const cone = (a, b, t0, r0 = 0.12, r1 = 0.5) => () => ({ mode: 1, a, b, r0, r1, open: sm(t0, t0 + 0.55, t), w: 0.07 });
  // the throat: from below, in the gullet's first bend, looking straight up the throat: her legs kick down at us, the ring at her ribs
  if (false) { const t0 = T_THROAT + 2.62, m = 2.05, lens = gutSafe(tubePt(m).addScaledVector(tubeFrame(m / GUL_LEN).gu, 0.06), t);   // (off since v33: from the bend she sat at the frame's edge behind the folds of the turn; the classic trailing shot plays)
    drop("It takes her (trailing her)"); out.push(["From below: the throat ring", t0, () => [lens.clone(), tubePt(Math.max(0.05, herM(t) - 0.1)).add(up(0.05)), away.clone()], 0]);
    out.push(["It takes her (trailing her)", T_THROAT + 4.4, by.get("It takes her (trailing her)")[2], 0]); }
  if (xr) {
    // the shove, from out in the earth beside the coil's first turn: a locked-off lens; the ring behind her drives her on round the bend
    { const t0 = T_SHOVE - 0.05, m0 = herM(t0), c = tubePt(m0), o = c.clone().sub(coilC(c.y)).setY(0).normalize(), lens = earthLens(m0 + 0.35, o, 1.2, 0.7), ch = chestAt(P);
      drop("Shoved on"); out.push(["Shoved on (cutaway)", t0, () => [lens.clone(), ch.clone()], 0, CAM19 ? () => c19LongCut(lens, t) : cone(lens, ch, t0)]); }
    // the duct from the coil's heart: a lens on its axis, in the earth, the tube winding round it; she comes round toward us and on past
    { const t0 = T_DUCT + 0.45, lens = coilC(tubePt(herM(t0)).y + 0.7), ch = chestAt(P);
      drop("The duct: where it goes"); out.push(["The coil (from its heart)", t0, () => [lens.clone(), ch.clone()], 0, CAM19 ? () => c19LongCut(lens, t) : cone(lens, ch, t0, 0.1, 0.48)]); }
    // the choke, in section: side-on, the near half of the tube cut away along her; the wall's thickness shut round all of her
    { const t0 = T_CHOKE + 1.1, m0 = herM(t0), n = roomySide(m0), c = tubePt(m0), tn = gulletCurve.getTangentAt(m0 / GUL_LEN), lens = earthLens(m0, n, 1.45, 0.2), ch = chestAt(P);
      out.push(["The choke (cross-section)", t0, () => [lens.clone(), c.clone().lerp(ch, 0.8)], 0,
        () => ({ mode: 2, p: c, n, axis: tn, len: 1.2, rad: 0.75, open: 1 })]); }   // (r12: fully open from the first frame: the shot starts up to 1 s before t0 (v33.1), and open 0 cut the whole tube away round her)
    // (round 16, b16s, bold) tighter: from 2.2 m the cut chamber was a small bag in the black earth (a diagram); the acid and her fill the frame
    const XS_D = BOLD_STO ? 1.7 : 2.2;
    // the acid rising, in section: the whole chamber from out in the earth, its near half cut away; the clenched walls, the pool, her in it
    { const t0 = tsto(T_FLOOD, 0.65), lens = STO.clone().addScaledVector(side, XS_D).addScaledVector(away, BOLD_STO ? 0.3 : 0.45).add(up(BOLD_STO ? 0.12 : 0.25)), look = BOLD_STO ? lerp3(STO.clone().lerp(her, 0.85), headW(), 0.45).add(up(-0.05)) : STO.clone().lerp(her, 0.75).add(up(-0.05)), n = lens.clone().sub(STO).setY(0).normalize();
      out.push(["The acid rises (cross-section)", t0, () => [lens.clone(), look.clone()], 0,
        () => ({ mode: 2, p: STO.clone().addScaledVector(n, Math.max(0, her.clone().sub(STO).dot(n)) + 0.05), n, axis: up(1), len: 1.6 * STO_R.y / 1.05, rad: 2.0 * STO_KH, open: 1 })]);   // (round 12: open from the shot's first frame; the X-ray hold starts it up to 1 s before t0, where the ramp gave open 0)
      // round 12: the section is held 2.6 s, not 4.5 (from t0 + 0.75 a tentacle lay across this lens until t0 + 1.6) (she was a small jumble in it, and her head went under, T_SUB, inside it). Then back in the chamber,
      // three-quarter front on her face at the surface, and "The surface closes (from above)" at its own time, before T_SUB, so the head going under reads
      out.push(["At the surface (her face)", t0 + 1.6, () => [BOLD_STO ? gutSafe(stoCam(0.5, 0.5, 0.4, t).lerp(her, SPHD ? 0.42 : 0.3), t) : stoCam(0.5, 0.5, 0.4, t), face(0.7, 0.35)], 0]); }   // (lead, bold: from the full 0.5/0.5 its first two frames were behind a clenched fold of the wall, 63.95-64.0: a dark red flash)
  }
  // unchoked: the lens stays where she was; it drags her away from us down toward the second mouth
  drop("Dragged on"); out.push(["Dragged away (held)", T_UNCHOKE - 0.02, () => tubeShot(t, 1.2, 0.22, -0.05, 0.35, true, herS(Math.max(T_UNCHOKE - 0.02, t - 0.3))), 0]);   // (round 12: the lens lets her go, then trails her by 0.3 s; held still, she drifted out at the top-left round the bend, 42.4-42.8)
  // the cardia from below: low in the chamber under the second mouth, looking straight up at her legs coming through the bulbs
  { const lens = gutSafe(CLENS_DEG > 0 ? clensTilt(STO_TOP.clone().add(up(-1.02)).addScaledVector(side, 0.42)) : STO_TOP.clone().add(up(-1.02)).addScaledVector(side, 0.42), t);
    drop("Forced through (from the stomach)"); out.push(["From below: the bulbs", T_SPHINCTER + 2.6, () => [lens.clone(), STO_TOP.clone().add(up(-0.02)).lerp(her, 0.15)], 0]); }
  // round 18 (sph18, "Grip: slam"): the exit's inserted time (EXIT_X, 10_pose spsExitU) gets its own shots; every shot before and after is
  // kept. sph18b: all from her SIDE (or a three-quarter on her face), the lens at her chest's height or above, never under her hips looking
  // up; the ring and her whole body in frame. X-ray sections: the lens out in the earth, a plane cut through the ring along the tube's end
  // (mode 2), so the ring is seen gripping her waist with her upper body straining in the tube above it and her legs in the chamber below.
  // "The ring on her waist (section)" takes the second half of "From below: the bulbs" (slam only), which then keeps 49.0-50.0.
  // Without the X-ray: up the tube on her (tubeShot), never from the chamber's floor
  if (EXIT_X > 0) { const O = (sd, u, aw) => STO.clone().addScaledVector(side, sd).addScaledVector(away, aw).add(up(u));
    const cut = () => ({ mode: 2, p: cardiaRing.position.clone().add(up(-0.25)), n: side.clone(), axis: away.clone(), len: 1.5, rad: 1.25, open: 1 });
    const tube = () => { const sh = tubeShot(t, 1.05, 0.26, 0.06, 0.85, true); sh[1].lerp(headW(), 0.65); return sh; };
    const sect = (lens, tgt) => xr ? [() => [lens.clone(), tgt()], 0, cut] : [tube, 0];
    // cam19 (qa19 #5: the release hidden behind the uncut near stomach wall, her head cropped): the wides cut the chamber's near wall too
    // (the section's reach down to the pool) and are framed from what must be in them (her head, hips, feet, the ring, the pool under her)
    const cut19 = () => ({ mode: 2, p: cardiaRing.position.clone().add(up(-0.6)), n: side.clone(), axis: away.clone(), len: 2.0, rad: 2.4, open: 1 });
    const wide19 = (key, dv) => xr ? [() => c19Wide(key, dv, t), 0, cut19] : [tube, 0];
    const hd = headW(), ring = cardiaRing.position;
    const wideA = sect(O(2.05, 1.5, 0.2), () => O(0, 1.02, 0.12)),                                            // the stuck beat: ring, her torso up the tube, legs hanging
      faceA = sect(hd.clone().addScaledVector(side, 0.7).addScaledVector(away, 0.8).add(up(0.02)), () => hd.clone().lerp(ring, 0.25).add(up(-0.05))),   // three-quarter on her face and arms, the ring in the frame's corner
      faceB = sect(hd.clone().addScaledVector(side, 0.8).addScaledVector(away, 0.75).add(up(0.04)), () => hd.clone().lerp(ring, 0.4).add(up(-0.08))),
      wideB = sect(O(2.0, 1.25, 0.05), () => O(0, 0.86, 0.05));
    const wA = CAM19 ? wide19("wA", side.clone().multiplyScalar(2.05).addScaledVector(away, 0.08).add(up(0.48))) : wideA, wB = CAM19 ? wide19("wB", side.clone().multiplyScalar(2.0).add(up(0.39))) : wideB;                                                // the slide: ring above, her whole body hanging from it in profile
    if (CSHOT_X > 0) out.push(["The lip on her waist (from the side)", T_EXIT + 0.15, ...(xr ? [() => cshotLens(), 0, () => Object.assign(cut(), { whole: !CAM19 })] : [tube, 0])]);   // (whole: the ring and its lip drawn uncut round her waist, 15b)   // (option (b): the added CSHOT_X s, before the section)   // (option (b): the added CSHOT_X s, before the section)
    out.push(["The ring on her waist (section)", T_EXIT + 0.15 + CSHOT_X, ...wA], ["She might get out (her face)", T_HOPE + 0.02, ...faceA],   // (sph18d: the ring's section after the bulbs, in EXIT_PAD)
      ["The second mouth (section, wide)", T_HOPE + 0.85, ...wA], ["Sliding out (her face)", T_SLIDE + 0.45, ...faceB], ["It lets her go (wide)", T_SLIDE + 1.15, ...wB]); }
  if (STOWAVE) swShots(t, P, out, xr, face, drop);                        // round 13: the rolling stomach's three shots
  if (SPRAY_ON) sprShots(t, P, out, face);                                 // round 18: the sprayers' beat (12dz), T_SPRAY .. T_CLENCH
  if (GULWAVE && xr) gwShots(t, P, out);                                  // round 14: the rolling gullet in section
  out.sort((a, b) => a[1] - b[1]);
  // the X-ray shots held longer (v33.1): up to 1 s more on either end, taken from the shots round them, which keep 0.6 s at least
  for (let i = 1; i < out.length - 1; i++) { if (!out[i][4]) continue;
    const s0 = SW_NOPRE.has(out[i - 1][0]) ? out[i][1] : Math.max(out[i][1] - 1, out[i - 1][1] + 0.6); if (s0 < out[i][1]) out[i] = [out[i][0], s0, ...out[i].slice(2)];
    if (i + 2 < out.length && !NO_HOLD.has(out[i + 1][0])) { const e1 = Math.min(out[i + 1][1] + 1, out[i + 2][1] - 0.6); if (e1 > out[i + 1][1]) out[i + 1] = [out[i + 1][0], e1, ...out[i + 1].slice(2)]; } }
  const cut = GUTCUT === "classic" ? out : cutEdit(t, P, out, by, face);
  const ed = BOLD_GULP ? boldGulp(t, P, cut, xr) : cut;
  const bg = BOLD_GUL && GUTCUT === "tight" ? boldGulShots(t, P, ed, xr) : ed;
  return feetShot(t, GUL_SPRAY && GUTCUT === "tight" ? gspShots(t, P, bg) : bg);   // (gul18 r3: the nozzle shot, 15d)
}
/* (parent, the user: "I'd love to see her feet first poke through the sphincter (2nd still) short shot, then pan back to the attempt to climb
   back up"; localStorage snaptrap-feet-shot = on (default) | off) 0.75 s from under the second ring as her boots push through it, then back
   to her above it, fighting it. No shot dropped and the film no shorter: the two shots after it start 0.65 / 0.45 s later */
function feetShot(t, list) { if (!FEET_SHOT) return list; const iA = list.findIndex((q) => q[0] === "It pulls her down (her face)"), iB = list.findIndex((q) => q[0] === "Chewed through (section)");
  const fb = list.find((q) => q[0] === "From below: the bulbs");
  if (!fb || iA < 0 || iB !== iA + 1 || list[iB][1] - list[iA][1] < 0.9) return list; const out = list.slice(), tA = out[iA][1] - 0.1;
  out[iA] = [out[iA][0], tA + 0.75, ...out[iA].slice(2)]; out[iB] = [out[iB][0], out[iB][1] + 0.45, ...out[iB].slice(2)];
  out.splice(iA, 0, ["Her feet come through (from below)", tA, () => { const RL = stoF.RL, n = stoWall.colsF - 1, c = new THREE.Vector3(); for (let k = 0; k < n; k++) { c.x += RL[k * 3]; c.y += RL[k * 3 + 1]; c.z += RL[k * 3 + 2]; } c.multiplyScalar(1 / n).add(STO);   // (the ring as it is this frame: the chew swings the tube's end, and a lens aimed at where the ring rests lost it off the top of the frame)
    return [fb[2]()[0], c.add(up(-0.14))]; }, 0]); return out; }   // (the lens of "From below: the bulbs", still and known clear of the wall; it only turns with the ring)
/* gul18 r3 (15d, snaptrap-gulspray): "The nozzle (it spits)": the last 0.93 s before "Forced through (her face)" (taken from the end of the
   valve's beat, nothing replaced or moved): a locked-off lens a little down the tube from nozzle 3, looking back up past it at her legs as she
   is driven down at it; it swells and squirts onto her, then the cut to her face */
function gspShots(t, P, out) {
  const i = out.findIndex((s) => s[0] === "Forced through (her face)" && s[1] > 31.5 + (OPEN_S + GULP_X) && s[1] < 32.6 + (OPEN_S + GULP_X)); if (i < 1) return out;
  const t0 = out[i][1] - 0.93; if (t0 < out[i - 1][1] + 0.6) return out;
  const r = out.slice(); r.splice(i, 0, ["The nozzle (it spits)", t0, () => gspShotLens(t, t0), 0]); return r;
}
STORY_NEW.add("The nozzle (it spits)"); STORY_NEW.add("The wave (section)"); STORY_NEW.add("The wave (trailing her)");   // (kept by the "clear" staging, like the storyboard's other new shots)
if (CSHOT_X > 0) STORY_NEW.add("The lip on her waist (from the side)");   // (option (b), r18 round 7: kept by the "clear" staging)   // (kept by the "clear" staging, like the storyboard's other new shots)

/* ---- round 18 ("acid18", SPRAY_ON, 12dz): the beat SPRAY_X inserts before the clench. Wide and medium lenses on her while the acid comes
   down (never close on her body); the monster close (its mouth, as she sees it); her face for the reaction. Times from T_SPRAY:
     "It uncoils over her"        -0.15: low on her right, looking up across her at the roof (from her left the far wall's fold took the green gel as a yellow blob) where the first spewer comes out
     "It toys with her"           +1.4: her eye-line, up into its mouth as it weaves over her: the first fake-out (lips dilate, swell stalls)
     "Her face: it is choosing"   +2.25: her face, three-quarter front, watching it (the second fake-out: she shrinks back)
     "The first gush"             +3.15: ~1.7 m behind her right, level, medium: her head and shoulders and the mouth over them; the swell, the gush
     "Her face, under it"         +4.5: medium three-quarter front on her face at 1.25 m, at her eye line, through an X-ray cutaway (sprFaceXr: she faces the near wall) as it runs down her
     "The second spewer (wide)"   +5.0: wide from the far end, high: the second gush on her back, to the clench ---- */
function sprShots(t, P, out, face) {
  const her = P.hip.clone();
  out.push(["It uncoils over her", T_SPRAY - 0.15, () => [stoCam(-0.3, 0.72, -0.3, t), headW().lerp(STO.clone().addScaledVector(away, 0.1).add(up(0.62)), 0.55 - 0.15 * sm(T_SPRAY + 0.6, T_SPRAY + 1.3, t))], 0]);   // (her head low in frame, the roof over it)
  out.push(["It toys with her", T_SPRAY + 1.4, () => STO_BIG ? bigToyLens(t) : sprMonsterLens(0, t), 0]);
  out.push(["Her face: it is choosing", T_SPRAY + 2.25, () => sprFaceLens(t, P, 32, 1.05, 0.1), 0]);
  out.push(["The first gush", T_SPRAY + 3.15, () => { const h = headW(), c = gutSafe(h.clone().lerp(stoCam(0.12, 0.62, 0.12, t), 1.7), t); bodyPushOut(c, STO_CLR || 0.3); return [gutSafe(c, t), h.add(up(0.26))]; }, 0]);   // (~1 m off her, from behind her right: her head and shoulders and the mouth over them)
  out.push(["Her face, under it", T_SPRAY + 4.5, () => XRAY_ON ? sprFaceXr(t) : sprFaceLens(t, P, 36, 1.05, 0.08, R.armR), 0, XRAY_ON ? (CAM19 ? () => c19FaceXrCut(t) : () => { const [L, h] = sprFaceXr(t); return { mode: 1, a: L, b: h, r0: 0.12, r1: 0.55, open: 1, w: 0.07 }; }) : undefined]);
  out.push(["The second spewer (wide)", T_SPRAY + 5.0, () => [stoCam(0.55, -0.55, 0.32, t), her.clone().add(up(0.4))], 0]);
  if (SPHD) out.push(["It hangs over her (side)", T_SPRAY + 5.5, () => STO_BIG ? bigOverLens(t) : sprOverLens(t), 0]);
  if (EVB_ON) evbShots(t, out);                                            // (round 19, 12dx: EVB_X s, before it)
  if (EVS_ON) evsShots(t, out);                                            // (round 19, acid18 12dz: the everter sequence, EVS_X s, after it)
  if (SPW_EVC) out.push(["The everter (close)", T_EVC, () => everterLens(t), 0]);   // (r18d batch 5: SPRAY_X 1.75 s longer for it; it ends where "It hangs over her (side)" used to)   // (round 18c: SPRAY_X 1.5 s longer for it)
}
/* round 18c (12dy, not classic): "It hangs over her (side)": medium, from her side (~90 deg off her face's line), level with her head, ~0.9 m
   out (the chamber is tight here: ~1.2 m): her head and shoulders in the lower half, the sphincter hung over her in the upper half as its hood
   peels back, it clenches and spews down onto her head. Locked off but for a slow drift up and in. */
function sprOverLens(t) {
  const k = sm(T_SPRAY + 5.5, T_SPRAY + 6.9, t), hd = headW(), S4 = SPW.find((q) => q.over);
  const aim = S4 ? hd.clone().lerp(sprWall(S4.dir, t, new V()), 0.4) : hd.add(up(0.3));   // (between her head and its root: both in frame)
  return [stoCamClr(-0.25 + 0.06 * k, 1.0, 0.42 + 0.05 * k, t), aim];
}
/* round 18 (lab18, the big chamber only: 01 STO_BIG; classic keeps the lenses above): four stomach lenses re-placed so she reads (her
   face, what she is doing) and nothing hangs between her and the lens; each shot keeps its time, length and intent (camera review,
   docs/r18_cameras.md: #62, #67, #71, #75; #23 is the gullet's "From below" above) */
// "It toys with her": still up into its mouth as it weaves over her (it was the mouth alone, she was out of the frame), now from in front of her: her face turned up at it, the mouth above
function bigToyLens(t) {
  const st = SPW_ST[0], hd = headW(); if (!st || !st.on) return sprMonsterLens(0, t);
  return [sprFaceLens(t, null, 38, 1.1, -0.12)[0], hd.clone().lerp(st.M, 0.45)];   // (three-quarter front, a little under her eyes: her face turned up at it, its mouth over her)
}
// "It hangs over her (side)": side-on medium from her free side (~85 deg off her face's line), 1.2 m out at her head's height, aimed just
// over her head (was 1.0 m off the chamber's middle aimed up between her and its root: she sat in the frame's bottom edge under the stalk); a slow drift in
function bigOverLens(t) {
  const k = sm(T_SPRAY + 5.5, T_SPRAY + 6.9, t), hd = headW(), S4 = SPW.find((q) => q.over);
  const aim = S4 ? hd.clone().lerp(sprWall(S4.dir, t, new V()), 0.14) : hd.add(up(0.15));
  return [sprFaceLens(t, null, 85, 1.25 - 0.1 * k, 0.12 + 0.04 * k)[0], aim];
}
// "Under": its first 1.5 s (then "Under (section)", cutEdit): in front of her face under the surface, turned toward the chamber's middle
// (she faces the near wall), level with her eyes; the clenched chamber holds it to ~0.8 m
function bigUnderLens(t) {
  const hd = headW(); _sfF.set(0, 0, 1).applyQuaternion(R.head.getWorldQuaternion(_rhQ)); _sfF.y = 0; if (_sfF.lengthSq() < 1e-4) _sfF.copy(away); _sfF.normalize();
  const toC = STO.clone().sub(hd).setY(0); if (toC.lengthSq() > 1e-4) _sfF.lerp(toC.normalize(), 0.55).normalize();
  const L = hd.clone().addScaledVector(_sfF, 0.85).add(up(0.06)), R3 = new V(STO_R.x * 0.85, STO_R.y * 0.85, STO_R.z * 0.85), v = new V((L.x - STO.x) / R3.x, (L.y - STO.y) / R3.y, (L.z - STO.z) / R3.z), q = v.length();
  if (q > 1) L.set(STO.x + v.x / q * R3.x, STO.y + v.y / q * R3.y, STO.z + v.z / q * R3.z);
  bodyPushOut(L, STO_CLR || 0.3); return [L, hd.clone().add(up(-0.04))];
}
try { window.__sprCam = { stoCam, stoCamClr, sprOverLens }; } catch (e) {}   // (tools: scratch lens scans)
/* her face, three-quarter front: yaw degrees off her face's own line (the head's +z, as cam_lens scores it), dist m out, lift m up; kept in
   the chamber, off her body (STO_CLR) and out of the walls. Both sides are tried and the lens leans to the one the clamps move least
   (a smooth blend, so it never pops) */
const _sfF = new V(), _sfS = new V();
function sprFaceLens(t, P, yaw, dist, lift, toArm) {   // (toArm: only that side of her (her left wrist is in a coil, pulled out to the left))
  const hd = headW(); _sfF.set(0, 0, 1).applyQuaternion(R.head.getWorldQuaternion(_rhQ)); _sfF.y = clamp(_sfF.y, -0.3, 0.3); _sfF.normalize();
  if (CAM19 && _c19Key) { c19Ease("c19F" + _c19Key + yaw, _sfF, t, CAM19_FTAU[_c19Key] || 0.5); if (_sfF.lengthSq() < 1e-4) _sfF.copy(away); _sfF.normalize(); }   // (cam19: the lens follows her face's line slowly (0.5 s), not every whip of her head: "Spat back (her face)" swung 0.7 m in 0.15 s at 80.5)
  _sfS.crossVectors(_sfF, up(1)); if (_sfS.lengthSq() < 1e-4) _sfS.copy(side); _sfS.normalize();
  const a = yaw * Math.PI / 180, cand = [1, -1].map((sg) => { const L0 = hd.clone().addScaledVector(_sfF, Math.cos(a) * dist).addScaledVector(_sfS, sg * Math.sin(a) * dist).add(up(lift)), L = L0.clone();
    stoInside(L, t); bodyPushOut(L, STO_CLR || 0.3); gutSafe(L, t); return [L, L.distanceTo(L0)]; });
  let w = toArm ? (_sfS.dot(wp(toArm.sh).sub(hd)) > 0 ? 0 : 1) : sm(-0.08, 0.08, cand[0][1] - cand[1][1]);
  if (CAM19 && _c19Key) w = c19Latch("sf" + _c19Key + yaw, t, w < 0.5 ? 0 : 1, w);   // (cam19: one side for the whole shot)
  return [cand[0][0].lerp(cand[1][0], w), hd.clone().add(up(-0.03))];
}
/* a medium three-quarter front on her face at 1.2 m: she faces the near wall here, so the lens is out beyond it, seen through an X-ray
   cutaway cone (15b, mode 1) to her head; on her free (right) side, ~30 deg off her face's line. Without X-ray: sprFaceLens. */
function sprFaceXr(t) {
  const hd = headW(); _sfF.set(0, 0, 1).applyQuaternion(R.head.getWorldQuaternion(_rhQ)); _sfF.y = 0; if (_sfF.lengthSq() < 1e-4) _sfF.copy(away); _sfF.normalize();
  _sfS.crossVectors(_sfF, up(1)); if (_sfS.lengthSq() < 1e-4) _sfS.copy(side); _sfS.normalize();
  const sg0 = _sfS.dot(wp(R.armR.sh).sub(hd)) > 0 ? 1 : -1, a = 30 * Math.PI / 180;
  if (CAM19 && _c19Key && C19_XR_SLOW[_c19Key]) { const k = C19_XR_SLOW[_c19Key]; c19Ease("c19xF" + _c19Key, _sfF, t, k[0]); _sfF.y = 0; if (_sfF.lengthSq() < 1e-4) _sfF.copy(away); _sfF.normalize(); _sfS.crossVectors(_sfF, up(1)).normalize(); c19Ease("c19xH" + _c19Key, hd, t, k[1]); }   // (her thrashing: the lens follows her face's line and head slowly)
  if (CAM19) return c19FaceXr(t, hd, sg0);
  const sg = sg0;
  return [hd.clone().addScaledVector(_sfF, Math.cos(a) * 1.25).addScaledVector(_sfS, sg * Math.sin(a) * 1.25).add(up(0.14)), hd.clone().add(up(-0.06))];   // (level with her, a hand over her eye line, looking a little down: the top of the
  // frame stays under ~20 deg, well below the ground ~7 m over the chamber (the earth backdrop masks all past 14 m), so only earth shows past the cut)
}
/* cam19 (qa19 #12: the three wave sections read as one still diagram, framed alike): each section follows its wave down her body (PERI_TC:
   the wave's middle on her hips; head to feet over -1.1 .. +1.56 s, 10_pose) and pushes in on the crush, d0 -> d1 m as the wave crosses her;
   each from its own height: "The wave" level with her (y 0.3), "The folds" from well above (1.35), "The ring rolls down her" from the tube's
   own line (-0.08; lower showed the jungle through the earth's top), never under her hips looking up her legs. The cut as boldSect's, at the take's middle */
function c19WaveSect(P, name, t0, tm, d0, d1, y, tc) {
  const mm = herM(tm), c = tubePt(mm), n = roomySide(mm), tn = gulletCurve.getTangentAt(clamp(mm / GUL_LEN, 0, 1));
  const lensF = () => { const u = clamp((t - (tc - 1.1)) / 2.66, 0, 1), k = sm(tc - 1.4, tc - 0.3, t) * (1 - 0.35 * sm(tc + 1.3, tc + 2.2, t)), hd = headW(), ft = wp(R.legL.ft || R.legL.ankle).lerp(wp(R.legR.ft || R.legR.ankle), 0.5);
    const on = hd.clone().lerp(ft, u), m = herM(t), mid = tubePt(m).lerp(chestAt(P), 0.5), aim = mid.lerp(on, 0.2 * k);   // (the aim slides from her middle onto the wave as it crushes, and back a little after)
    const L = earthLens(mm, n, d0 + (d1 - d0) * k, y).lerp(aim.clone().addScaledVector(n, d0 + (d1 - d0) * k).add(up(y)), 0.12);   // (the lens drifts a little with the wave along the tube)
    c19Ease("c19ws" + name + "L", L, t, 0.3); c19Ease("c19ws" + name + "T", aim, t, 0.3); return [L, aim]; };
  return [name, t0, lensF, 0, () => ({ mode: 2, p: c, n, axis: tn, len: 1.5, rad: 0.6, open: 1 })];   // (qa19 #20: 0.6, not 0.75: the next loops are left whole)
}
/* cam19 (qa19 #6: the cutaways' cone opened so wide she floated in empty earth between two rims, and "Shoved on" opened on a second of shut
   tube): the lengthwise section the gullet's other section shots use (mode 2), through the tube's axis at her, facing the lens, open from the
   first frame: the wall's thickness pressed on her from both sides */
function c19LongCut(lens, t) { const hd = headW(), ft = wp(R.legL.ft || R.legL.ankle).lerp(wp(R.legR.ft || R.legR.ankle), 0.5), c = hd.clone().lerp(ft, 0.5), tn = hd.clone().sub(ft), L = tn.length(); tn.normalize();
  const n = lens.clone().sub(c); n.addScaledVector(tn, -n.dot(tn)); if (n.lengthSq() < 1e-6) n.copy(side); n.normalize();
  return { mode: 2, p: c, n, axis: tn, len: 0.5 * L + 0.15, rad: 0.58, open: 1 }; }   // (qa19 #20: along her own body (head to feet), 0.58 m round it: only the stretch of tube she is in; the straight 0.75 m band along the tube's tangent sliced the coil's next loops and left her head behind the rim round the bend)
/* cam19 (qa19 #5): a wide framed from what must be in it: her head, hips and feet, the cardia ring and the pool under her; the lens along dv
   (from the frame's middle) at the distance that fits them inside the film's bars, 1.6-4.4 m; lens and aim eased 0.35 s (locked-off feel) */
function c19Wide(key, dv, t) {
  const d = dv.clone().normalize(), hd = headW(), hip = wp(R.pelvis), pts = [hd.clone().add(up(0.12)), hip, wp(R.legL.ft || R.legL.ankle), wp(R.legR.ft || R.legR.ankle), cardiaRing.position.clone(), hip.clone().setY(poolYAt(t))];
  const lo = pts[0].clone(), hi = pts[0].clone(); for (const p of pts) { lo.min(p); hi.max(p); } const c = lo.add(hi).multiplyScalar(0.5);
  const Rt = new V().crossVectors(d, up(1)).normalize(), Up = new V().crossVectors(Rt, d).normalize(), tv = Math.tan(cam.fov * Math.PI / 360) * 0.7, th = tv / 0.7 * 0.88 * cam.aspect;
  let dist = 1.6; for (const p of pts) { const v = p.clone().sub(c); dist = Math.max(dist, v.dot(d) + Math.abs(v.dot(Up)) / tv, v.dot(d) + Math.abs(v.dot(Rt)) / th); }
  const L = c.clone().addScaledVector(d, Math.min(4.4, dist)); c19Ease("c19wL" + key, L, t, 0.35); c19Ease("c19wT" + key, c, t, 0.35); return [L, c];
}
/* cam19: "Her face, under it" (X-ray): the side kept for the shot; 1.0 m out (was 1.25), level with her brow; aimed up between her head and
   the spewer heads over her (their mouths), so they sit in the frame's upper third, not tiny at its top edge; lens and aim eased (0.2 s);
   the window (c19FaceXrCut) wider, so the frame is the chamber, not a porthole */
const _c19XR = { t: null, r: null };
function c19FaceXr(t, hd, sg0) {
  if (_c19XR.t === t && _c19XR.r) return [_c19XR.r[0].clone(), _c19XR.r[1].clone()];
  const sg = c19Latch("xr" + (_c19Key || ""), t, sg0), a = 34 * Math.PI / 180, L = hd.clone().addScaledVector(_sfF, Math.cos(a) * 1.2).addScaledVector(_sfS, sg * Math.sin(a) * 1.2).add(up(0.1));
  const M = new V(); let n = 0; for (const st of SPW_ST) if (st && st.on && st.M.y > hd.y - 0.1 && st.M.distanceTo(hd) < 1.4) { M.add(st.M); n++; }
  const aim = n ? hd.clone().lerp(M.multiplyScalar(1 / n), 0.32) : hd.clone().add(up(0.12)); aim.y = Math.min(aim.y, hd.y + 0.32);
  const toC = STO.clone().sub(hd).setY(0), cs = toC.dot(_sfS) * sg; if (cs < 0) aim.addScaledVector(_sfS, sg * Math.max(-0.35, cs * 0.3)); else aim.addScaledVector(_sfS, sg * Math.min(0.35, cs * 0.3));   // (toward the chamber's middle across the frame: the wall's far side, not the earth past its edge)
  const kk = _c19Key || ""; c19Ease("c19xrL" + kk, L, t, 0.2); c19Ease("c19xrT" + kk, aim, t, 0.2);   // (per shot: "Bones" glided on from "Die, just die"'s lens)
  _c19XR.t = t; _c19XR.r = [L.clone(), aim.clone()]; return [L, aim];
}
function c19FaceXrCut(t) { const [L] = sprFaceXr(t), h = headW(), n = L.clone().sub(h).setY(0); if (n.lengthSq() < 1e-4) n.copy(side); n.normalize();   // (a flat section, as the chamber's other X-ray shots: the near wall cut away in a plane 0.3 m in front of her face, so the whole chamber reads, not a round porthole)
  let dp = 0.3; for (let d = 0.3; d <= 1.3; d += 0.05) { if (clStomach(h.clone().addScaledVector(n, d), t) < 0.1) { dp = Math.max(0.3, d - 0.08); break; } dp = d; }   // (qa19 #25: the plane just inside the near wall, not 0.3 m off her face: the everters' flesh takes the cut too, and S1's head, inside the chamber on the lens side, was cut to a hollow pink cup)
  return { mode: 2, p: h.clone().addScaledVector(n, dp), n, axis: up(1), len: 1.6 * STO_R.y / 1.05, rad: 2.0 * STO_KH, open: 1 }; }
/* the spewer, as she sees it: its mouth over her, aimed at her */
/* r18d batch 5 ("The everter (close)", SPW_EVC): S1's head big in frame, side-on and a little ahead of its mouth, ~0.36 m off it, so its
   lips rolling out and its throat pushing read against the dark, and its gush runs away from the lens down onto her, small and readable
   beyond it (~1 m). A slow push in. (Its mouth from 12dz's last frame, as sprMonsterLens.) */
/* r18d batch 8 (the parent's review: heads cut by the top of the frame in "The first gush" and "It hangs over her (side)"): the lens's
   aim is tilted up just enough that every spewer head in the frame's width (its stalk end, the far end of its bulb, its mouth) is below
   the top of the picture (the film's bars hide 9% top and bottom: 0.7 of the half-height, a margin in; with 25 cm of its neck, x its size,
   which swells into the head and reads as it, and 7 cm for the bulb's width), as far as her head and chest stay above the bottom; what that can't fit, the lens pulls back for (to 1 m).
   Under SPW_LIT (12dz) only. Pure in t, given the heads' places this frame */
function spwFit(lens, t) {
  const [L, T, ...rest] = lens, F = T.clone().sub(L), dist = F.length() || 1; F.multiplyScalar(1 / dist);
  const basis = () => { const Rt = new V().crossVectors(F, up(1)); if (Rt.lengthSq() < 1e-6) Rt.set(1, 0, 0); Rt.normalize(); return [Rt, new V().crossVectors(Rt, F).normalize()]; };
  const tv = Math.tan(cam.fov * Math.PI / 360) * 0.7, th = tv * cam.aspect, hd = headW(), keep = [hd, hd.clone().add(up(-0.22))], P = [];
  for (let i = 0; i < SPW_ST.length; i++) { const st = SPW_ST[i]; if (!st || !st.on) continue; const kk = st.k || 1, D = st.D.clone().normalize();
    P.push(st.H.clone().addScaledVector(D, -0.25 * kk), st.H.clone().addScaledVector(D, -0.12 * kk), st.H.clone(), st.H.clone().addScaledVector(D, 0.2 * kk), st.M.clone()); }   // (with the swollen end of its stalk, which reads as the head)
  const pad = 0.07;   // (the bulb's half-width, past its axis)
  if (!P.length) return lens;
  let [Rt, Up] = basis(); const inW = (p) => { const v = p.clone().sub(L), z = v.dot(F); return z > 0.15 && Math.abs(v.dot(Rt) / z) < th * 1.15; };
  const Q = P.filter(inW); if (!Q.length) return lens;
  const ang = (p, k = 0) => { const v = p.clone().sub(L); return Math.atan2(v.dot(Up) + k, Math.max(1e-3, v.dot(F))); }, top = Math.atan(tv);
  const needUp = Math.max(...Q.map((p) => ang(p, pad))) - top; if (needUp <= 0) return lens;
  const room = Math.min(...keep.map(ang)) + top, tilt = Math.max(0, Math.min(needUp, room));
  F.multiplyScalar(Math.cos(tilt)).addScaledVector(Up, Math.sin(tilt)).normalize(); [Rt, Up] = basis();
  let back = 0; for (const p of Q) { const v = p.clone().sub(L), y = v.dot(Up) + pad, z = v.dot(F); back = Math.max(back, y / tv - z); }
  back = Math.min(1.0, back); const L2 = L.clone().addScaledVector(F, -back); stoInside(L2, t); gutSafe(L2, t);
  return [L2, L2.clone().addScaledVector(F, dist + back), ...rest];
}
function everterLens(t) {
  const st = SPW_ST[0], hd = headW(); if (!st || !st.on) return [stoCam(-0.3, -0.72, -0.3, t), hd.clone().add(up(0.3))];
  const B = st.H, D = st.D.clone().normalize(), pp = new V().crossVectors(D, up(1)); if (pp.lengthSq() < 1e-4) pp.copy(side); pp.normalize();   // (B: the head's base, the stalk's end: steady while the mouth everts)
  if (pp.dot(new V().subVectors(STO, B)) < 0) pp.negate();   // (the lens on the chamber's open side of it)
  const k = sm(T_EVC, T_EVC + 1.75, t);
  if (SPW_LIT) {   // (r18d batch 7: framed from what must be in it: the whole bulb (the stalk's end to its lip, and its girth) and her head and shoulders)
    const kk = st.k || 1, P = [B.clone().addScaledVector(D, -0.05 * kk), B.clone().addScaledVector(D, 0.2 * kk), st.M, hd, hd.clone().add(up(-0.2))];
    const lo = P[0].clone(), hi = P[0].clone(); for (const p of P) { lo.min(p); hi.max(p); } const c = lo.clone().add(hi).multiplyScalar(0.5);
    let R = 0; for (const p of P) R = Math.max(R, p.distanceTo(c)); R += 0.08 * kk;
    const fv = cam.fov * Math.PI / 360, ang = Math.min(Math.atan(Math.tan(fv) * 0.78), Math.atan(Math.tan(fv) * cam.aspect)),   // (batch 9: 0.78: the film's bars)
      dist = Math.max(0.6, R / Math.sin(ang)) * (1.04 - 0.06 * k);
    // (r18d batch 9: the side the lens stands on, from the stalk's end to her head (not the mouth's line, which swings through the bite and
    // flipped the lens 2 m across her, twice in 0.1 s), kept on the side it was on last frame; the lens and its aim eased (0.18 s))
    const sd = new V().crossVectors(new V().subVectors(hd, B), up(1)); if (sd.lengthSq() > 1e-4) { sd.normalize(); if (sd.dot(pp) < 0) sd.negate(); pp.copy(sd); }
    const pv = SPW_VE.evP; if (pv && _veT.evP !== undefined && Math.abs(t - _veT.evP) < 0.2 && pp.dot(pv) < 0) pp.negate();
    spwVEase("evP", pp, t, 1e-3);
    const L = c.clone().addScaledVector(pp, dist).add(up(0.04)); stoInside(L, t); bodyPushOut(L, STO_CLR || 0.3); gutSafe(L, t);
    spwVEase("evL", L, t, 0.18); spwVEase("evC", c, t, 0.18); return [L, c]; }
  const L = B.clone().addScaledVector(pp, 0.9 - 0.1 * k).addScaledVector(D, 0.12).add(up(-0.08));
  stoInside(L, t); bodyPushOut(L, STO_CLR || 0.3); gutSafe(L, t);
  return [L, B.clone().addScaledVector(D, 0.06).lerp(hd, 0.4)];   // (aimed between its head's middle and hers: it upper left, she lower right)
}
function sprMonsterLens(i, t) {
  const st = SPW_ST[i], hd = headW(); if (!st || !st.on) return [stoCam(-0.3, -0.72, -0.3, t), hd.clone().add(up(0.3))];
  // her eye-line: from just over her head, up the line its mouth aims down, into the lips and the throat (the stalk behind it to the roof)
  const M = st.M, dn = M.clone().sub(hd).normalize(), pp = new V().crossVectors(dn, up(1)); if (pp.lengthSq() < 1e-4) pp.copy(side); pp.normalize();
  if (pp.dot(wp(R.armL.sh).sub(hd)) < 0) pp.negate();
  // ~0.55 m off its mouth, in the line it aims down at her but ~30 deg off it (to her left): into its lips and throat, its head and some
  // of its stalk behind
  const L = M.clone().addScaledVector(dn, -Math.min(0.46, 0.75 * M.distanceTo(hd))).addScaledVector(pp, 0.27).add(up(-0.04));
  stoInside(L, t); bodyPushOut(L, STO_CLR || 0.3); gutSafe(L, t);
  return [L, M.clone().addScaledVector(st.D, -0.05)];
}
/* ---- round 16 ("b16g", the bold pass; BOLD_GUL, 12a5): the gullet 25.5-48.85 s. The repeated down-the-axis tunnel shots give way to
   side cross-section holds on the squeeze (X-ray: locked off from out in the earth on the side with the most room, the near half of the tube
   cut away along her), a from-below shot as the gullet draws her down onto the lens, the steady held lenses the rings roll in past ("The slam",
   "Dragged away"), and her face where a ring hits ("Her face: the ring closes", "Forced through", "The choke", "The last squeeze"). Times are
   the shots' own (so the T_ anchors and the pump clock), nothing before 25.5 (b16t's swallow) or from 48.85 (the QA-locked cardia) moves.
     "Drawn down (from below)"   (was "Losing it"): the lens waits 1.6 m down the tube from where she slipped back to and backs off
                                 slowly to 1.95 m as she is drawn at it, feet first (at 1.45 her boots reached it; at 1.9 the bend hid her)
     "The valve (section)"       (was the valve's two tunnel shots): the collar on her shoulders, then her hips, in section
     "The folds (section)"       (was "Torn away" and the folds' two tunnel shots): a ring rolling down her through the folds, in section
     "Chewed through (section)"  (was "Chewed down"): the cardia working her legs through, in section, up to the locked shot
   Without the X-ray (the "X-ray" button) only the from-below shot is new. ---- */
const BOLD_SECT = new Set(["The wave (section)", "The valve (section)", "The folds (section)", "Chewed through (section)"]);
function boldSect(P, name, t0, tm, d = 1.5, look = 0.6, y = 0.2) {
  const mm = herM(tm), c = tubePt(mm), n = roomySide(mm), tn = gulletCurve.getTangentAt(clamp(mm / GUL_LEN, 0, 1)), lens = earthLens(mm, n, d, y);
  return [name, t0, () => [lens.clone(), c.clone().lerp(chestAt(P), look)], 0, () => ({ mode: 2, p: c, n, axis: tn, len: 1.5, rad: 0.75, open: 1 })];
}
function boldGulShots(t, P, out, xr) {
  const at = (n) => { const s = out.find((x) => x[0] === n); return s && s[1] >= 25.5 + (OPEN_S + GULP_X) && s[1] < 48.85 + PERI_X + (OPEN_S + GULP_X) ? s[1] : null; };
  const drop = (n) => { const i = out.findIndex((x) => x[0] === n); if (i >= 0 && out[i][1] >= 25.5 + (OPEN_S + GULP_X) && out[i][1] < 48.85 + PERI_X + (OPEN_S + GULP_X)) out.splice(i, 1); };
  { const t0 = at("Losing it (her face)"); if (t0 !== null) { drop("Losing it (her face)"); const sA = herS(t0);
    out.push(["Drawn down (from below)", t0, () => tubeShot(t, -(1.6 + 0.35 * sm(t0, t0 + 1.15, t)), 0.1, 0.06, -0.15, false, sA), 0]); } }
  if (!xr && PERI_BX > 0) out.push(["The wave (trailing her)", T_DUCT - PERI_BX - 0.3, () => tubeShot(t, 1.4, 0.16, 0.08, 0.74, true), 0]);   // (round 18 r6, peri, no X-ray: down the tube after her through the wave)
  if (xr) {
    { const t0 = at("The valve: her shoulders"), t1 = at("Forced through (her face)"); if (t0 !== null && t1 !== null) { drop("The valve: her shoulders"); drop("The valve: her hips");
      out.push(boldSect(P, "The valve (section)", t0, 0.5 * (t0 + t1), 1.5, 0.6, 0.6)); } }   // (higher: from 0.2 the maw's teeth, up in the earth, sawed into the top of the frame)
    { const t0 = at("Torn away"), t1 = at("It lets up (her face)"); if (t0 !== null && t1 !== null) { drop("Torn away"); drop("The folds (her face)"); drop("The folds: deeper");
      out.push(CAM19 && GUL_PERI ? c19WaveSect(P, "The folds (section)", t0, 0.5 * (t0 + t1), 1.7, 1.45, 1.35, PERI_TC[2]) : boldSect(P, "The folds (section)", t0, 0.5 * (t0 + t1), 1.6, 0.6, 0.6)); } }
    if (PERI_BX > 0) { const t0 = T_DUCT - PERI_BX - 0.3; out.push(CAM19 && GUL_PERI ? c19WaveSect(P, "The wave (section)", t0, t0 + 0.5 * (PERI_BX + 0.25), 1.6, 1.35, 0.3, PERI_TC[1]) : boldSect(P, "The wave (section)", t0, t0 + 0.5 * (PERI_BX + 0.25), 1.55, 0.5, 0.45)); }   // (round 18 r6, peri: PERI_BX's 3 s: a wave crosses her whole body, side-on)
    { const t0 = at("Chewed down (trailing her)"); if (t0 !== null) { drop("Chewed down (trailing her)");
      out.push(boldSect(P, "Chewed through (section)", t0, Math.min(48.85 + PERI_X + (OPEN_S + GULP_X), t0 + 0.6), 1.45, 0.3)); } }
  }
  out.sort((a, b) => a[1] - b[1]);
  return out;
}
/* ---- round 16 ("b16t"): the swallow as one continuous pull, 17.6-25.5 s (BOLD_GULP, 10_pose: localStorage snaptrap-bold-gulp; classic = v38.2).
   The QA-locked 17.4 shot ("The bite") and "Please (over the lip)" play as before. Then, instead of her POV of the sky, the SNAP wide from outside,
   a white flash, a black and a cut inside:
     "Dragged down (one take)"     ONE take from T_POV to the throat's second bite: a lens in the funnel beside her, level with her. She is
                                    hauled down off the lip in profile under the crown as it shuts over her; the lens sinks with her and rises
                                    over her head as she is dragged on her back down the narrowing funnel onto the shut throat (her face, never
                                    along her legs); when it parts the lens tips over and dives after her, looking down into the collar
   then the throat's hold (nine bites, T_GULP .. T_SQUEEZE) broken into shots of different scale, cut on the bites (THR_P):
     "Stuck in the throat (her face)" (the classic shot, from the second bite) close over her face, her hands clawing up at the lens
     "The collar (section)"         X-ray, side-on, locked off: the collar clamped round her ribs, arms clawing above it, legs kicking below
     "From below: her legs kick"    from the gullet's first bend, looking straight up the throat's leg: her boots kicking at us, the collar over them
     "Dragged under (held)"         the lens stays above the collar where she was; it works her down through it and away from us
   and "The squeeze (behind her)" at its own time. Without shot X-rays the collar's slot keeps the classic "It takes her (trailing her)". ---- */
const BG_NAMES = ["Dragged down (one take)", "The collar (section)", "From below: her legs kick", "Dragged under (held)"];
const BG_DROP = ["Her eyes: the sky closes", "POV: the sky closes", "SNAP", "Inside: the jaws shut", "The throat opens (from above)", "Down the gullet (trailing her)", "From below: the throat ring"];
const bgBite = (i) => T_THROAT + 0.5 + i * THR_P - 0.02;                    // the throat's bites (as cutEdit keys them)
function bgTakeLens(t, P) {
  const her = P.hip, hd = headW(), low = sm(T_SNAP - 0.1, T_IN + 0.3, t), dive = sm(T_GULP + 0.08, T_GULP + 0.7, gulpW(t));
  // beside her under the crown (a figure against the wall and the shutting petals), then up over her head as she is dragged on down the slope
  // on her back, head up it: down onto her face, never along her legs (she slides feet first; from her feet the frame was her legs), and
  // over and down the throat after her when it parts. Within 0.36 m of the axis below y -1.9 (the drawn funnel chews in to 0.52 m, 18.95 / 20.3)
  const L = PIT.clone().addScaledVector(away, -0.1).addScaledVector(side, -0.72).setY(-0.8)   // (level with her: from lower down the frame's middle was her hips)
    .lerp(PIT.clone().addScaledVector(away, 0.04).addScaledVector(side, -0.36).setY(-1.6), low)   // (her head passes 0.5 m off this)
    .lerp(PIT.clone().addScaledVector(away, 0.06).addScaledVector(side, 0.08).setY(SPH_SLAM ? -2.14 : -2.34), dive);   // (sph18 "Grip: slam": she sinks into the throat slowly, ~0.2 m higher at 21 s: the lens dives 0.2 m less, or it came within 8 cm of her)
  if (GULP_X > 0) { const pu = 0.2 * sm(T_GULP + GULP_H, T_GULP + GULP_H + 0.85 * GULP_X, t) * (1 - sm(T_THROAT + GULP_H, T_THROAT + 0.6, t)); if (pu > 0) L.lerp(hd, pu); }   // (open21, the gulp look: through the held second the lens eases in on her face; the dive takes it up again)
  const look = lerp3(her.clone().add(up(0.15)), hd, (0.9 - 0.15 * low) * (1 - dive));   // her face and shoulders; then down onto her in the collar
  const uv = up(1).lerp(away, 0.85 * Math.max(low, dive)).normalize();   // (looking down the slope the world's up is along the view: her head at the top of the frame)
  return [gutSafe(L, t), look, uv];
}
function boldGulp(t, P, out, xr) {
  const drop = (n) => { const i = out.findIndex((s) => s[0] === n); if (i >= 0) out.splice(i, 1); };
  const move = (n, t1) => { const i = out.findIndex((s) => s[0] === n); if (i >= 0) out[i] = [out[i][0], t1, ...out[i].slice(2)]; };
  for (const n of BG_DROP) drop(n);
  out.push(["Dragged down (one take)", T_POV, () => bgTakeLens(t, P), 0]);
  move("Stuck in the throat (her face)", bgBite(1));
  if (xr) { drop("It takes her (trailing her)");
    const m0 = 0.3, c = tubePt(m0), n = roomySide(m0), tn = gulletCurve.getTangentAt(m0 / GUL_LEN), lens = earthLens(m0, n, 1.15, 0.38);   // (round 2: in close, the cut tube filling the frame, not her small against the earth and the pit's sky)
    out.push(["The collar (section)", bgBite(2), () => [lens.clone(), lerp3(chestAt(P), headW(), 0.45)], 0, () => ({ mode: 2, p: c, n, axis: tn, len: 1.5, rad: 0.75, open: 1 })]); }
  else move("It takes her (trailing her)", bgBite(2));
  if (xr && STO_BIG) { const t0 = bgBite(4.5), m0 = herM(t0 + 0.75), c = tubePt(m0), n = roomySide(m0), tn = gulletCurve.getTangentAt(clamp(m0 / GUL_LEN, 0, 1)), lens = earthLens(m0, n, 1.15, 0.38);   // (round 18, lab18: the section lens of "The collar", on her at the shot's middle: her kicking legs and her face both read; it was a cutaway cone up the shut tube at her boots)
    out.push(["From below: her legs kick", t0, () => [lens.clone(), lerp3(chestAt(P), headW(), 0.5)], 0, () => ({ mode: 2, p: c, n, axis: tn, len: 1.5, rad: 0.75, open: 1 })]); }
  else if (xr) { const lens = tubePt(1.95).addScaledVector(away, 0.1), ch = chestAt(P), t0 = bgBite(4.5);   // (the tube is shut round her legs below the collar: a cutaway cone up it to her, or the wall wrapped on her boots is all there is)
    out.push(["From below: her legs kick", t0, () => [lens.clone(), lerp3(ch, headW(), 0.5)], 0, () => ({ mode: 1, a: lens, b: ch, r0: 0.1, r1: 0.42, open: 1, w: 0.07 })]); }
  out.push(["Dragged under (held)", bgBite(7), () => tubeShot(t, 1.3, 0.13, 0.06, 0.78, true, herS(bgBite(7))), 0]);
  out.sort((a, b) => a[1] - b[1]);
  return out;
}
/* ---- round 13 ("sto13h"): the rolling stomach's shots (waves mode, storyboard). Their times are found once from the wave itself (12a4
   stoWave / stoSqueezeAt, pure), so they follow whatever timeline the wall plays:
     "The ring rolls over her (section)"  X-ray: the chamber cut in section along the wave's axis from out in the earth, locked off, as a
                                          ring of the pounding rolls over her (from just before it reaches her)
     "The ring hits (her face)"           close on her face as the big ring hits and drives her into the shut end (fear and effort)
     "Spat back (wide)"                   wide from the cardia end down the axis: balled against the shut end, then blasted back toward us
   A shot of the old list that would start inside one of these (less than 0.6 s in) starts after it, or is dropped. ---- */
/* ---- round 14 ("gul14h"): the rolling gullet in section (waves mode, storyboard, X-ray on). "The ring rolls down her (gullet section)":
   side-on from out in the earth (the side with the most room), locked off, the near half of the tube cut away along her (the section's axis
   the tube's own at the middle of the take), from just before a strong ring reaches her head until it has rolled on past her hips. The take
   is found once from the ring timeline itself (12a5 gulSqueezeAt, pure), first in the drag to the cardia and the last squeeze (from 1.5 s after the choke lets go: "Dragged away" keeps
   its beat), else the duct, so it follows whatever timeline the wall plays. Of the old shots that would start inside it the last
   starts after it and the others are dropped. ---- */
let _gwShotT; const GW_TAKE = 2.5;
function gwShotTime() {
  if (_gwShotT !== undefined) return _gwShotT; _gwShotT = null;
  if (GUL_PERI) { _gwShotT = T_CARDIA + 0.15; return _gwShotT; }   // (round 18 r6, peri: the section on the cardia's wave, from just before it reaches her head: as wrack's, 43.05)
  if (GUL_WRACK) for (let t = T_UNCHOKE + 1.5; t <= T_SPHINCTER - 1.6; t += 1 / 30) if (gulSqueezeAt(t, herM(t) - 0.55) > 0.5) { _gwShotT = t - 0.6; return _gwShotT; }   // (round 18, gul18: the wrack ring is wide and slides on slowly, so its arrival is a rise, not a jump; the take stays after the choke, where bold has it)
  for (const [a, b] of [[T_UNCHOKE + 1.5, T_SPHINCTER - 1.6], [T_DUCT + 0.3, T_RELIEF - 1.6]]) {
    for (let t = a; t <= b; t += 1 / 30) { const m = herM(t); if (gulSqueezeAt(t, m - 0.55) > 0.5 && gulSqueezeAt(t - 0.5, m - 0.55) < 0.2) { _gwShotT = t - 0.6; return _gwShotT; } } }
  return _gwShotT;
}
function gwShots(t, P, out) {
  const t0 = gwShotTime(); if (t0 === null) return;
  const inside = out.filter((s) => s[1] >= t0 - 0.8 && s[1] < t0 + GW_TAKE && !s[4] && s[0] !== "Dragged away (held)"), last = inside.reduce((a, s) => (!a || s[1] > a[1] ? s : a), null);   // (the last shot starting inside it, or in the 0.8 s before it that its X-ray pre-hold eats, plays after it; the others are dropped; "Dragged away" keeps its 0.6 s)
  for (const s of inside) out.splice(out.indexOf(s), 1);
  if (last) out.push([last[0], t0 + GW_TAKE, ...last.slice(2)]);
  if (CAM19 && GUL_PERI) { out.push(c19WaveSect(P, "The ring rolls down her (gullet section)", t0, t0 + 0.5 * GW_TAKE, 1.55, 1.3, -0.08, PERI_TC[3])); return; }
  const mm = herM(t0 + 0.5 * GW_TAKE), c = tubePt(mm), n = roomySide(mm), tn = gulletCurve.getTangentAt(clamp(mm / GUL_LEN, 0, 1)), lens = earthLens(mm, n, 1.5, 0.2);
  out.push(["The ring rolls down her (gullet section)", t0, () => [lens.clone(), c.clone().lerp(chestAt(P), 0.6)], 0,
    () => ({ mode: 2, p: c, n, axis: tn, len: 1.5, rad: 0.75, open: 1 })]);
}
let _swShotT = null; const SW_NOPRE = new Set(["Spat back (wide)", "From below: the bulbs", ...(EXIT_X > 0 ? ["The lip on her waist (from the side)", "The ring on her waist (section)", "She might get out (her face)", "The second mouth (section, wide)", "Sliding out (her face)", "It lets her go (wide)", "The drop"] : [])]);   // (sph18b: the exit's shots keep their own times: no X-ray pre-roll or hold among them)   // (an X-ray shot after it does not start early into it: the spit-back plays whole)
function swTimes() {
  if (_swShotT) return _swShotT; const T = { sec: null, hit: null, retro: null };
  for (let t = tsto(T_POUND, 0.3); t < tsto(T_STAB, -0.5); t += 1 / 30) { if (stoSqueezeAt(t, pose(t).hip) > 0.3) { T.sec = t - 0.55; break; } }
  for (let t = T_CLENCH; t < T_RISE; t += 1 / 60) { const W = stoWave(t); if (T.hit === null && W.crush > 0.25) T.hit = t - 0.3; if (W.retro > 0.05) { T.retro = t - 0.08; break; } }
  return (_swShotT = T);
}
const _swAx = new V();
/* (mob20) where her hips are when the section shot starts: a whole pose at one fixed time (70.49 s), which the shot list asked for on every
   build of the list, four times a frame, all film long: four of a frame's five poses. Kept, per time and escape ("snaptrap-perf-shots" =
   "off": asked every time, as before) */
const _swHip = { t: NaN, k: "", v: new V(), chk: false, bad: 0, n: 0 };
function swHip0(t0) { if (!_stg.on) return pose(t0).hip;
  const k = String(escapeAt) + branch; if (_swHip.t !== t0 || _swHip.k !== k) { _swHip.v.copy(pose(t0).hip); _swHip.t = t0; _swHip.k = k; }
  else if (_swHip.chk) { _swHip.n++; if (pose(t0).hip.distanceTo(_swHip.v) > 0) _swHip.bad++; }
  return _swHip.v; }
function swShots(t, P, out, xr, face, drop) {
  const T = swTimes(), her = P.hip.clone();
  const fix = (t0, hold) => { for (let i = 0; i < out.length; i++) { const s = out[i]; if (s[1] >= t0 && s[1] < t0 + hold) out[i] = [s[0], t0 + hold, ...s.slice(2)]; } };
  if (xr && T.sec !== null) {                                               // the section along the axis: the plane holds the axis and the vertical
    const g = out.find((x) => x[0] === "The grab: her wrist");             // (the wrist grab keeps its shot: the section follows it, in place of "The machete")
    let t0 = T.sec; if (g && t0 > g[1] - 1.5 && t0 < g[1] + 1.2) { t0 = Math.max(t0, g[1] + 0.6); drop("The machete"); }
    const h0 = swHip0(t0), ax = swGrad(STO, _swAx).clone(); if (ax.lengthSq() < 0.5) ax.copy(away).negate();
    let n = new V().crossVectors(ax, up(1)).normalize(); if (n.dot(side) < 0) n.negate();
    const mid = STO.clone().addScaledVector(ax, 0.5 * h0.clone().sub(STO).dot(ax)), lens = mid.clone().addScaledVector(n, 2.3).add(up(0.3)), look = mid.clone().lerp(h0, 0.5).add(up(-0.05));
    fix(t0, 0.6);
    out.push(["The ring rolls over her (section)", t0, () => [lens.clone(), look.clone()], 0,
      () => ({ mode: 2, p: STO.clone().addScaledVector(n, Math.max(0, her.clone().sub(STO).dot(n)) + 0.05), n, axis: ax, len: 1.8 * STO_KH, rad: 2.0 * STO_KH, open: 1 })]); }
  if (T.hit !== null) { fix(T.hit, 0.7);
    out.push(["The ring hits (her face)", T.hit, () => { const hd = headW(), d = R.head.getWorldDirection(new V()); d.y *= 0.4; if (d.lengthSq() < 1e-4) d.copy(side); d.normalize();   // (in front of her face, as it faces)
      const L = gutSafe(hd.clone().addScaledVector(d, 0.75).add(up(0.24)), t); bodyPushOut(L, 0.32); return [L, hd.clone().add(up(-0.03))];   // (her face alone: high and in front, looking down onto it) }, 0]); }
    }, 0]); }
  if (T.retro !== null) { const tw = T.hit !== null ? Math.min(T.retro, T.hit + 0.6) : T.retro;
    { const w = out.find((x) => x[0] === "The acid rises (wide)"); if (w && w[1] >= tw - 0.3 && w[1] < T.retro + 1.2) drop("The acid rises (wide)"); }   // (it holds on to the cross-section: pushed past the spit-back, its first frame met a strand at the surface)
    fix(tw, 0.9);   // (the wide takes the crush at its tightest too: balled against the shut end there is no room for a close lens)
    out.push(["Spat back (wide)", tw, () => { const ax = swGrad(STO, _swAx).clone(); if (ax.lengthSq() < 0.5) ax.copy(away).negate();
      return [gutSafe(STO.clone().addScaledVector(ax, -1.05).addScaledVector(side, 0.25).add(up(0.32)), t), face(0.5, 0.2)]; }, 0]); }
}
/* shadow play: one held take across the whole fight at the lip. Camera inside the petal crown, across the hole from her, a hair above the rim,
   drifting down as she is dragged deeper, so she is always a dark cutout against the lit throat and every pull reads as a change of silhouette. */
function shadowTake(t, her) {
  const deep = escapeAt === null ? sm(T_POP, T_DEEP, t) * (1 - sm(T_LUNGE, T_LUNGE + 0.25, t)) : 0;
  const push = sm(T_HANG, T_SNAP, t);
  const pos = PIT.clone().addScaledVector(away, -1.3 + 0.25 * deep + 0.15 * push).addScaledVector(side, 0.3).add(up(0.6 - 0.6 * deep));
  const look = her.clone().add(up(0.4 - 0.2 * deep));
  return [pos, look];
}
/* a brief push-in when something takes hold of her: the lens lunges a few percent toward her and eases back */
const GRAB_PUSH = [T_WRIST, T_WAIST, TNB.grabR, TNB.ankL, TNB.waist, TNB.wrR, TNB.ank2R, TNB.wrL];
function grabPush(t, a) {
  let k = 0; for (const g of GRAB_PUSH) if (t > g - 0.03 && t < g + 0.75) k += 0.075 * sm(g - 0.03, g + 0.09, t) * (1 - sm(g + 0.09, g + 0.75, t));
  if (k > 0 && !reduceMotion) { const a0 = a[0]; a[0] = a0.clone().lerp(a[1], Math.min(0.12, k));
    if (inGut(t) && t < tsto(T_STILL, -0.1)) {
      // (round 16, b16s, bold) a stomach lens that its shot keeps outside gutSafe's clenched ellipsoid (the ring hit's: the drawn wall gives way
      // round it) keeps to the chamber (stoInside) and its clearance off her: gutSafe threw it 0.2 m in, onto her shoulder (half the frame, 59.0-59.2)
      if (STO_CLR && t > T_FALL && gutSafe(a0.clone(), t).distanceTo(a0) > 0.02) { const sd0 = bodySD(a0.x, a0.y, a0.z); stoInside(a[0], t); bodyPushOut(a[0], Math.min(STO_CLR, sd0)); stoInside(a[0], t); }
      else gutSafe(a[0], t); } }
  return a;
}
/* (round 16 b16s, bold) close stomach face shots: her own near shoulder or arm, 0.2-0.35 m off the lens, filled a fifth to a half of the
   frame as a brown out-of-focus mass (52.25-53.2, 54.95-56.4, 59.0-59.4; cam_lens "fill": her non-head pixels nearer the lens than
   min(0.5 m, her head - 8 cm), from the rendered frame). The lens is moved, per shot, by a fixed offset round her head, chosen offline from
   rendered frames (112 offsets: yaw -60..60 deg, lifted 0..45 deg, at the shot's own distance or 0.65/0.8/0.95 m; scored on the near fill,
   how much of her head her body hides, how much less of her face it sees, the wall's push): drawing back along the shot's own line to 0.95 m
   cleared Pounding (fill 0.20 -> 0.00) and Die (0.23 -> 0.06); the ring hit also swings 40 deg (0.47 -> 0.09). [yaw deg, lift deg, distance m] */
const FACE_OFF = { "Pounding (her face)": [0, 0, 0.95], "Die, just die (her face)": [0, 0, 0.95], "The ring hits (her face)": [-40, 0, 0.95],
  "At the surface (her face)": [-20, 0, 0.8] };   // (at the surface 0.28 -> 0.04. Spat back (0.22 at its last frames) and the surface closes (0.19 for
  // 0.4 s) cleared too but drawn back a tentacle crossed her head and a wall fold filled a third of the frame: left as they were)
const _fcO = new V(), _fcA = new V(), _fcQ = new THREE.Quaternion();
function faceClear(a, t, o) {
  const hc = headW(), off = a[0].clone().sub(hc), rad = off.length(); if (rad < 1e-4) return a; off.normalize();
  _fcA.crossVectors(off, up(1)); if (_fcA.lengthSq() < 1e-4) _fcA.copy(side); _fcA.normalize();
  _fcO.copy(off).applyQuaternion(_fcQ.setFromAxisAngle(_fcA, -o[1] * Math.PI / 180)).applyQuaternion(_fcQ.setFromAxisAngle(up(1), o[0] * Math.PI / 180));
  return [stoInside(gutSafe(hc.clone().addScaledVector(_fcO, Math.max(rad, o[2])), t), t), a[1], a[2]];
}
const SPW_FIT = new Set(["It uncoils over her", "The first gush", "The second spewer (wide)", "It hangs over her (side)"]);   // (r18d batch 8: these keep the whole spewer head in frame, see spwFit; after faceClear, which moves the lens)
const CAM19_LIFT = {};   // (qa19 #14's lift for "At the surface (her face)" (0.25 m) is out: qa19 #23: from the cut's first frame the lifted lens sat inside the drawn wall (closer in than gutSafe's clenched bound) for 2-3 frames until the wall's give-way caught up: blank wall and sky, a flash. Even kept inside gutSafe's bound it flashed)
// cam19 (qa20 #11): "Under" opened with the lens in the pool's surface (0.7 cm under it at 122.70, crossing it by 122.73 as the acid rises): the
// surface mesh edge-on through the lens for 3 steps. Kept 10 cm under the surface from its first frame (after the ease, so it never lags up into it)
const CAM19_SUB = new Set(["Under"]);
function c19Sub(name, r, t) { if (!CAM19_SUB.has(name) || !r[0] || !inGut(t)) return r; const lim = poolYAt(t) - 0.15, k = 0.04, x = (lim - r[0].y) / k; if (x > 8) return r; const L = r[0].clone(); L.y = lim - k * Math.log1p(Math.exp(x)); return [L, ...r.slice(1)]; }   // (a soft min: no kink when the rising acid lets it go)
// (fc[3]: a ramp, s: the shot opens on its own lens and rises onto the face lens over it (qa19 #41: "At the surface (her face)" looked up at
// her chin and shirt as she tips her head back for the last breath; the face lens straight away opened behind a slab of the wall, as #23's lift)
function c19FaceRamp(s, t, fc) { const f = sprFaceLens(t, null, fc[0], fc[1], fc[2]); if (!fc[3]) return f; const k = sm(s[1], s[1] + fc[3], t); if (k >= 1) return f; const o = fcShot0(s, t); return [o[0].clone().lerp(f[0], k), f[1]]; }   // (aimed at her head from the first frame: only the lens rises, so it never centres on her chest)
// cam19 (face20, qa19): "The second one (close)" sat behind her shoulder, her face turned off: the lens orbits deg round her head (about the
// vertical) toward her face's side, the side kept for the whole shot, then kept in the chamber and off her (as sprFaceLens)
const CAM19_ORBIT = { "Under the lip (her face)": 30, "The second one (close)": 25 };
function c19Orbit(name, r, t) { const deg = CAM19_ORBIT[name]; const g = inGut(t); if (!deg || !r[0] || (!g && name !== "Under the lip (her face)")) return r; const hd = headW(), v = r[0].clone().sub(hd), f = new V(0, 0, 1).applyQuaternion(R.head.getWorldQuaternion(_rhQ)); f.y = 0;
  if (f.lengthSq() < 1e-4) return r; const a = deg * Math.PI / 180, rot = (sg) => v.clone().applyAxisAngle(up(1), sg * a), sg0 = rot(1).dot(f) >= rot(-1).dot(f) ? 1 : 0, sg = c19Latch("orb" + name, t, sg0) ? 1 : -1;
  const L = hd.clone().add(rot(sg)); if (g) { stoInside(L, t); bodyPushOut(L, STO_CLR || 0.3); gutSafe(L, t); } else { bodyPushOut(L, 0.3); c19Ease("c19orbL" + name, L, t, 0.25); } return [L, ...r.slice(1)]; }   // ("Under the lip (her face)", in the maw (face20's table: a profile): 30 deg round toward her face)
// shots whose lens is another helper's own, which cam19's face-lens latch and slow face line must not reach: face20's "it unrolls at her"
// (sprFaceLens under f20UnrollLens: the side latched at the cut was clamped into her shoulder at 97.9-98.3)
// cam19 (qa19 #54): "Spat back (her face)" opened with a sprayer's head across the lens for five frames (125.00-125.07, both models) before
// it drew back: the shot opens with the lens at 60% of its distance from her, inside the sprayer's reach, and dollies out to its own
// framing by 0.35 s ([scale, hold, end])
const CAM19_OPEN = { "Spat back (her face)": [0.6, 0.1, 0.35] };
function c19Open(o, t0, r, t) { const u = t - t0, f = u <= o[1] ? o[0] : o[0] + (1 - o[0]) * sm(o[1], o[2], u); if (f >= 1) return r; const L = r[1].clone().lerp(r[0], f); gutSafe(L, t); return [L, ...r.slice(1)]; }
const CAM19_RAW = new Set(typeof FACE20 !== "undefined" && FACE20 ? ["Her face: it unrolls at her"] : []);
const fcShot = (s, t) => { if (CAM19) { _c19Key = CAM19_RAW.has(s[0]) ? null : s[0]; _c19T0 = s[1]; let fc = CAM19_FACE[s[0]], r0 = fc && inGut(t) ? c19FaceRamp(s, t, fc) : fcShot0(s, t), lf = CAM19_LIFT[s[0]], r = lf && r0[0] && inGut(t) ? [stoInside(gutSafe(r0[0].clone().add(up(lf)), t), t), r0[1], ...r0.slice(2)] : r0; _c19Key = null; if (CAM19_ORBIT[s[0]]) r = c19Orbit(s[0], r, t); if (CAM19_OPEN[s[0]] && r[0] && r[1]) r = c19Open(CAM19_OPEN[s[0]], s[1], r, t); if (CAM19_KEEPHEAD.has(s[0]) && r[0]) { const k = c19KeepHead(r, t); r[1] = k[1]; } const e = CAM19_EASE[s[0]] || (CAM19_KEEPHEAD.has(s[0]) ? 0.3 : 0); if (e && r[0]) { const L = r[0].clone(), T = r[1].clone(); c19Ease("c19L" + s[0], L, t, e); c19Ease("c19T" + s[0], T, t, e); return c19Sub(s[0], [L, T, ...r.slice(2)], t); } return c19Sub(s[0], r, t); } return fcShot0(s, t); };
const fcShot0 = (s, t) => { const r = s[2](), o = BOLD_STO && FACE_OFF[s[0]], f = o && inGut(t) && r[0] && !s[4] ? faceClear(r, t, o) : r; if (!(SPW_LIT && f[0] && SPW_FIT.has(s[0]))) return f; const g = spwFit(f, t), k = 'fit' + s[0]; spwVEase(k + 'L', g[0], t, 0.3); spwVEase(k + 'T', g[1], t, 0.3); return g; };   // (batch 11: eased, 0.3 s: the lens under it (sprOverLens) jumps twice in 'It hangs over her (side)', 69.575 and 69.775, and the fit's pull-back stepped as heads crossed the frame's edge)
// cam19 (qa20 #20): cuts where the lens barely moves read as jump cuts: down the gullet "It lets up" > "The slam" (6 cm, 10 deg), "The last
// squeeze" > "Her face: the second mouth" (17 cm), > "It pulls her down" (15 cm), and "The slam" > "The choke" (the same axis, 24 cm in).
// These become short glides into the next framing (the cut times and every shot's length unchanged). "Her face: it is choosing" (71.8)
// reframes her and reads as a cut: left
// (parent: the glide from the slam's lens, held up the tube, to the choke's, on her face further down it, ran straight through the tube's wall and out
// into the void for its last frames. localStorage snaptrap-glide-safe = on (default): that one is a cut; "off": the glide, as it was)
const GLIDE_SAFE = (() => { try { return localStorage.getItem("snaptrap-glide-safe") !== "off"; } catch (e) { return true; } })();
const CAM19_GLIDE = { "The slam (behind her)": 0.4, "The choke (her face)": 0.45, "Her face: the second mouth": 0.4, "It pulls her down (her face)": 0.4 };
function shotBase(t, P) {
  const shots = stagedShots(t, P);
  let i = 0; while (i < shots.length - 1 && t >= shots[i + 1][1]) i++;
  const a = fcShot(shots[i], t); if (CAM19) C19_SPW_WHOLE.value = C19_WHOLE_SHOTS.has(shots[i][0]) ? 1 : 0; SPW_SHOT.name = shots[i][0]; SPW_SHOT.t0 = shots[i][1]; SPW_SHOT.n1 = i + 1 < shots.length ? shots[i + 1][0] : null; SPW_SHOT.t1 = i + 1 < shots.length ? shots[i + 1][1] : Infinity;   /* (end20: the next shot and its cut, for 10b lk19Shot) */ SPW_SHOT.nx = null; SPW_SHOT.u = 0;   // (fix18 r20: the shot blended into and how far, for herBoldFrame's face fill)   // (r18d batch 11: the shot on screen, for 12dz)
  if (i === shots.length - 1) return a;
  const tb = shots[i + 1][1], blendLen = shots[i][0] === "Her feet come through (from below)" || shots[i][0] === "It spits in her face" || (GLIDE_SAFE && shots[i][0] === "The slam (behind her)" && shots[i + 1][0] === "The choke (her face)") ? 0 : (CAM19 && !shots[i][4] && CAM19_GLIDE[shots[i + 1][0]]) || (shots[i + 1][3] !== undefined ? shots[i + 1][3] : 0.9);
  if (shots[i][4] || shots[i][5]) return a;                                 // (an X-ray shot's lens is out in the earth: no grab push, which would pull it into the gut)
  if (blendLen <= 0.1) return grabPush(t, a);                               // a hard cut
  const u = sm(tb - blendLen, tb, t);
  SPW_SHOT.nx = shots[i + 1][0]; SPW_SHOT.u = u;
  if (u <= 0) return grabPush(t, a);
  const b = fcShot(shots[i + 1], t);
  if (!a[2] && !b[2]) return [lerp3(a[0], b[0], u), lerp3(a[1], b[1], u)];
  const ua = a[2] || new V(0, 1, 0), ub = b[2] || new V(0, 1, 0), uu = lerp3(ua, ub, u);   // a rolled lens (tubeShot) blends its up too
  return [lerp3(a[0], b[0], u), lerp3(a[1], b[1], u), uu.lengthSq() > 0.01 ? uu.normalize() : ub.clone()];
}
function shotIndex(t, P) { const shots = stagedShots(t, P); let i = 0; while (i < shots.length - 1 && t >= shots[i + 1][1]) i++; return i; }
function shotAt(t, P) {
  if (escapeAt === null || t < escapeAt) { const r = shotBase(t, P); if (t > T_GULP && t < T_FALL) { r[0] = r[0].clone(); r[1] = r[1].clone(); slvShake(t, r[0], r[1]); } return r; }   // (the rings' slams: 12a1)
  /* (open22, the "orange wash" after an escape) the escape's lens started from the shot recomputed on her BARE keyed pose (poseBase), not the pose
     the film had her in (the hang, the feelers' pulls: 0.5 m apart at 21.0): the first frames after the press were another lens, inside the lip
     at 21.0 (a flat orange frame), and the hit-stop held it for half a second. With the escape toggle on it starts from the lens the film had
     at that instant (17_game escSnap: the swallowed film's own pose and shot at escapeAt, a pure function of it). */
  const a = ESC21 && _escCam && _escSnapK === escapeAt ? _escCam : shotBase(escapeAt, poseBase(escapeAt)), her = P.hip.clone();
  if (branch === "clawed") {
    const u = sm(escapeAt, escapeAt + 0.8, t), u2 = sm(escapeAt + 2.0, escapeAt + 3.0, t);
    const pos1 = PIT.clone().addScaledVector(away, RIM + 1.4).addScaledVector(side, 1.6).add(up(0.6)), look1 = PIT.clone().addScaledVector(away, RIM + 0.2).add(up(0.3));
    const pos2 = her.clone().addScaledVector(side, 1.1).addScaledVector(away, 0.7).add(up(0.28)), look2 = her.clone().add(up(0.35));
    const pos3 = her.clone().addScaledVector(away, -0.3).add(up(2.6 + 0.3 * sm(escapeAt + 3, escapeAt + 8, t))), look3 = her.clone().add(up(0.2));
    const u3 = sm(escapeAt + 5.0, escapeAt + 6.0, t);
    if (CAM19 && t >= escapeAt + 0.1) {   // (cam19, qa20 E3: a late press (21.0): for 2.3 s the lens left the throat for the pit's rim, not her: a petal, a vine, then only her tail: a cut, 0.1 s after the escape, to her from the side, a little above her, held as she claws out (eased 0.25 s), then the ending's rise as before)
      const P2 = her.clone().addScaledVector(side, 1.6).addScaledVector(away, 1.2).add(up(1.3)), K2 = her.clone().add(up(0.3)); c19Ease("c19escL", P2, t, 0.25); c19Ease("c19escT", K2, t, 0.25);
      return [P2.lerp(pos3, u3), K2.lerp(look3, u3)]; }
    return [outOfPit(a[0], pos1, u).lerp(pos2, u2).lerp(pos3, u3), a[1].clone().lerp(look1, u).lerp(look2, u2).lerp(look3, u3)];
  }
  const lookPit = sm(escapeAt + 0.4, escapeAt + 0.9, t) * (1 - sm(escapeAt + 1.3, escapeAt + 2.0, t));
  const pos = her.clone().setY(0).addScaledVector(away, 2.4).addScaledVector(side, 1.5).add(new V(0, 1.6, 0));
  const look = her.clone().add(new V(0, 0.3, 0)).lerp(PIT.clone().add(new V(0, 0.4, 0)), 0.35 + 0.35 * lookPit);
  const u = sm(escapeAt, escapeAt + 0.7, t);
  if (CAM19) {   // (cam19, qa20 E5: the escaped ending's last picture before the card was a leaf across the lower half, her small behind it: a cut at +2.0 s to her from behind, 2 m back along her run and 1.3 m up, aimed ahead of her: she runs clear into the trees, the ferns at the frame's edges)
    const w = t >= escapeAt + 2.0 ? 1 : 0; if (w > 0) { const rv = her.clone().sub(poseBase(t - 0.3).hip).setY(0); if (rv.lengthSq() < 1e-4) rv.copy(away).negate(); rv.normalize(); c19Ease("c19e5V", rv, t, 0.5); rv.normalize(); const P5 = her.clone().addScaledVector(rv, -2.0).add(up(1.3)), K5 = her.clone().addScaledVector(rv, 0.8).add(up(0.3)); c19Ease("c19e5L", P5, t, 0.3); c19Ease("c19e5T", K5, t, 0.3);
      return [outOfPit(a[0], pos, u).lerp(P5, w), a[1].clone().lerp(look, u).lerp(K5, w)]; } }
  return [outOfPit(a[0], pos, u), a[1].clone().lerp(look, u)];
}
/* the lens leaving the pit for an escape shot: from a lens down in the throat a straight line would cross the funnel wall and the petals,
   so it rises up the open middle first (a quadratic curve through a point over the throat, inside the rim) and then goes out */
function outOfPit(a, b, u) {
  if (a.y > 0.15 || Math.hypot(a.x - PIT.x, a.z - PIT.z) > RIM + 0.1) return a.clone().lerp(b, u);
  const c = PIT.clone().lerp(a, 0.35).setY(Math.max(1.5, b.y + 0.6)), w = 1 - u;
  return a.clone().multiplyScalar(w * w).addScaledVector(c, 2 * u * w).addScaledVector(b, u * u);
}
/* ---------- follow her: an orbit round her that knows the creature's insides ----------
   Outside: the orbit as before, held above the ground. Inside, the orbit centre is her chest. Down the gullet the orbit angles live in the
   tube's own frame (phi 0 = up the tube behind her head, pi = down it past her feet, theta = round the tube), so the lens bends with the gullet
   and following her down reads as a trailing shot. The wanted spot is projected into free space (sliding along the wall), pulled in toward her
   until she is in clear sight, and the lens rides a critically damped spring; a final projection keeps the spring from cutting a corner. */
const FOLLOW_OFS = new V(0, 0.45, 0);
const FC = { p: new V(), v: new V(), look: new V(), up: new V(0, 1, 0), frame: "", lastT: -1, gut: false, snap: true, dragAt: -1e9 };
const _fsa = new V();
function spring3(p, v, goal, w, dt) { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { _fsa.subVectors(goal, p).multiplyScalar(w * w).addScaledVector(v, -2 * w); v.addScaledVector(_fsa, h); p.addScaledVector(v, h); } }
const tubeFrame = (s) => { const tn = gulletCurve.getTangentAt(clamp(s, 0, 1)), gu = gulletUp(s), bn = new V().crossVectors(tn, gu).normalize(); return { tn, gu, bn }; };
const followInGut = (t) => escapeAt === null && inGut(t);
const followFrame = (t) => (!followInGut(t) ? "world" : t < T_THROAT + 0.35 ? "funnel" : t < T_FALL + 0.12 ? "tube" : "stomach");
function followTarget(t) {
  if (!followInGut(t)) return char.position.clone().add(orbit.offset);
  const c = char.position.clone().lerp(wp(R.head), 0.45).add(orbit.offset).sub(FOLLOW_OFS);
  if (t >= T_THROAT + 0.35 && t < T_FALL) c.addScaledVector(gulletUp(herS(t)), 0.06);
  return gutProject(c, t, c);
}
function setFollowAngles(fr, d, t) {                                    // d: unit direction from her to the lens
  if (fr === "tube") { const f = tubeFrame(herS(t)); orbit.phi = clamp(Math.acos(clamp(-d.dot(f.tn), -1, 1)), 0.05, 3.09); orbit.theta = Math.atan2(d.dot(f.bn), d.dot(f.gu)); }
  else { orbit.phi = clamp(Math.acos(clamp(d.y, -1, 1)), 0.05, 3.09); orbit.theta = Math.atan2(d.x, d.z); }
}
function followDefaultDir(t, T) {                                       // where a good follow sits when she is inside (the survey's winners per beat)
  if (t < T_THROAT + 0.35) return away.clone().multiplyScalar(0.55).add(new V(0, 0.83, 0)).normalize();          // above her face in the funnel, looking down the slope at her
  const h = STO.clone().sub(T).setY(0).addScaledVector(away, 0.5).addScaledVector(side, 0.45);                    // out toward the middle of the chamber, three-quarters behind her
  return h.normalize().multiplyScalar(0.92).add(new V(0, 0.38, 0)).normalize();                                   // a little above her, under the dome
}
function pushOutOfHer(c, gap) {                 // keep the lens off her: the calibrated capsule proxy (11b), rebuilt if stale (~0.02 ms)
  if (BP.t !== t) updateBodyProxy();
  bodyPushOut(c, gap);
}
/* the sight line from her (T) to a lens (c) is blocked by the crown (flapBlock) or, while she is down in the pit, by its lip and the ground */
function sightBlock(T, c) {
  let b = flapBlock(T, c); const rT = Math.hypot(T.x - PIT.x, T.z - PIT.z), rc = Math.hypot(c.x - PIT.x, c.z - PIT.z);
  if (T.y < 0.25 && rT < RIM && rc > RIM) for (let k = 1; k < 16; k++) { const u = k / 16, x = lerp(T.x, c.x, u), z = lerp(T.z, c.z, u); if (Math.hypot(x - PIT.x, z - PIT.z) > RIM - 0.1 && lerp(T.y, c.y, u) < 0.22) { b = Math.min(b, u); break; } }
  return b;
}
/* how far along the sight line from her (T) to a lens (c) the first of the crown's flaps gets in the way (1: clear). Each flap is a few spheres
   along its bones (its half-width there), read off this frame's skeleton */
const _flb = { a: new V(), b: new V(), m: new V(), d: new V() };
function flapBlock(T, c) {
  let best = 1; const d = _flb.d.subVectors(c, T), L2 = d.lengthSq(); if (L2 < 1e-6) return 1;
  for (const h of petals) {
    const f = h.userData.f, bones = h.userData.bones; if (!h.parent.visible) continue;
    for (let k = 0; k < 4; k++) {
      bones[k].getWorldPosition(_flb.a); if (k < 3) bones[k + 1].getWorldPosition(_flb.b); else _flb.b.set(0, 0, f.len * (1 - PB_F[3])).applyMatrix4(bones[3].matrixWorld);
      const v = (PB_F[k] + (k < 3 ? PB_F[k + 1] : 1)) / 2, rad = flapHW(f, v) * 0.8;
      for (const w of [0.25, 0.75]) {
        const m = _flb.m.lerpVectors(_flb.a, _flb.b, w).sub(T), tc = clamp(m.dot(d) / L2, 0, 1), q = m.clone().addScaledVector(d, -tc);
        if (q.lengthSq() < rad * rad && m.lengthSq() > rad * rad) { const back = Math.sqrt(rad * rad - q.lengthSq() + 1e-9) / Math.sqrt(L2); best = Math.min(best, Math.max(0, tc - back)); }
      }
    }
  }
  return best;
}
function followGoal(t, T) {
  const r = orbit.r, gut = followInGut(t);
  if (FC.frame === "tube") {
    const s = herS(t); let best = null, reach = 0;
    {                                                                     // how far up the tube any of her reaches (her hands, clawing up it at the brace)
      if (BP.t !== t) updateBodyProxy(); const g0 = tubeFrame(s), c0 = gcAt(s, new V()), tx = g0.tn.x, ty = g0.tn.y, tz = g0.tn.z;
      for (const E of [BP.a, BP.b]) for (let i = 0; i < BP.n; i++) { const u = BP.r[i] - ((E[i * 3] - c0.x) * tx + (E[i * 3 + 1] - c0.y) * ty + (E[i * 3 + 2] - c0.z) * tz); if (u > reach) reach = u; }
    }
    for (const k of [1, 0.8, 0.62, 0.46, 0.32]) {                        // the trailing distance shrinks until she is in clear sight round the bend
      // ahead of her (cos phi < 0) the distance counts from her feet, not her hip, so meeting her is not a lens full of boots; behind her it
      // never comes in past what of her reaches up the tube (+ a margin), so her clawing hands do not hit the lens
      const cph = Math.cos(orbit.phi), al0 = r * k * cph + 0.6 * Math.min(0, cph), along = cph > 0.3 ? Math.max(al0, Math.min(reach + 0.18, al0 + 0.6)) : al0;
      const sc = s - along / GC_LEN, rad = Math.min(r * k * Math.sin(orbit.phi), GUL_FREE - 0.04);
      const g = tubeFrame(sc), c = gcAt(sc, new V());
      if (sc < 0) c.addScaledVector(g.tn, sc * GC_LEN); else if (sc > 1) c.addScaledVector(g.tn, (sc - 1) * GC_LEN);
      c.addScaledVector(g.gu, rad * Math.cos(orbit.theta)).addScaledVector(g.bn, rad * Math.sin(orbit.theta));
      pushOutOfHer(c, 0.12); gutProject(c, t, c);
      best = c; if (freeAlong(T, c, t, 0.08) >= 1) break;
    }
    return best;
  }
  const dir = new V(Math.sin(orbit.phi) * Math.sin(orbit.theta), Math.cos(orbit.phi), Math.sin(orbit.phi) * Math.cos(orbit.theta));
  const c = T.clone().addScaledVector(dir, r);
  if (!gut) {                                                            // outside: as before, but never under the ground, and never with the crown's flaps or
    const g = groundH(c.x, c.z) + 0.15; if (c.y < g) c.y = g;            // the lip between us: rise over them, then swing round her, then look straight down
    if (sightBlock(T, c) >= 1) return c;
    for (const ph of [0.95, 0.7, 0.45, 0.25]) for (const dth of [0, 0.6, -0.6, 1.2, -1.2]) {
      if (ph >= orbit.phi) continue; const th = orbit.theta + dth, c2 = T.clone().add(_fsa.set(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)).multiplyScalar(r));
      if (sightBlock(T, c2) >= 1) return c2;
    }
    return T.clone().add(_fsa.set(Math.sin(0.25) * Math.sin(orbit.theta), Math.cos(0.25), Math.sin(0.25) * Math.cos(orbit.theta)).multiplyScalar(r));
  }
  gutProject(c, t, c);                                                   // slide along the wall
  const u = freeAlong(T, c, t, 0.04, 16); if (u < 1) c.copy(T).lerp(c, Math.max(0, u - 0.05));   // pull in until nothing is between us
  pushOutOfHer(c, 0.15);
  return c;
}
/* round 12: the follow lens against what is DRAWN. gutClear is analytic (a funnel of revolution, a tube of fixed radius, an ellipsoid chamber); the
   drawn funnel breathes and chews, the throat / cardia lobes, the clenched chamber's folds and the tentacles are not in it, and the follow
   lens went through them (19.67, 20.7, 25.07, 51.1-51.7, 67.7) or sat behind a tentacle (52-55). followWallU(H, C): the first fraction of the
   line from her head H to the lens C that a drawn wall / lobe / tentacle vertex comes within FW_EPS of (1: clear). A plain vertex loop
   (~20k vertices, ~0.2 ms), run on the follow lens only. */
const FW_EPS = 0.07, _fwM = [];
function fwMeshes() {
  _fwM.length = 0; const f = pitGroup.userData.funnel; if (f) _fwM.push(f); _fwM.push(gullet, stomach);
  for (const g of [throatRing, cardiaRing, tnGroup]) for (const m of g.children) if (m.isMesh) _fwM.push(m);
  return _fwM;
}
function followWallU(H, C) {
  const dx = C.x - H.x, dy = C.y - H.y, dz = C.z - H.z, L2 = dx * dx + dy * dy + dz * dz; if (L2 < 1e-4) return 1;
  const L = Math.sqrt(L2), u0 = Math.min(0.5, 0.12 / L), e2 = FW_EPS * FW_EPS; let best = 1;
  for (const m of fwMeshes()) {
    let vis = true; for (let o = m; o; o = o.parent) if (!o.visible) { vis = false; break; } if (!vis) continue;
    const e = m.matrixWorld.elements, A = m.geometry.attributes.position.array, n = A.length;
    for (let i = 0; i < n; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2];
      const px = e[0] * x + e[4] * y + e[8] * z + e[12] - H.x, py = e[1] * x + e[5] * y + e[9] * z + e[13] - H.y, pz = e[2] * x + e[6] * y + e[10] * z + e[14] - H.z;
      const u = (px * dx + py * dy + pz * dz) / L2; if (u < u0 || u >= best + FW_EPS / L) continue;
      const qx = px - u * dx, qy = py - u * dy, qz = pz - u * dz; if (qx * qx + qy * qy + qz * qz < e2) best = Math.min(best, u); } }
  return best;
}
/* a follow lens C with something drawn between it and her head H: pulled in along the line to stand clear of it, never nearer her head than
   0.45 m (nearer, the lens was in her body); true if it moved */
function followWallPull(H, C) {
  const u = followWallU(H, C); if (u >= 1) return false;
  const L = H.distanceTo(C); if (L <= 0.46) return false; const c = H.clone().lerp(C, Math.max(0.45 / L, u - 0.12 / L));
  if (BP.t !== t) updateBodyProxy(); if (bodySD(c.x, c.y, c.z) < 0.2) return false;   // (not into her: a lens in her body is no better than one behind a wall)
  C.copy(c); return true;
}
/* the follow GOAL with something drawn between it and her: swing round her at the same distance (round the tube's axis in the gullet, round
   the vertical elsewhere; then a little over her) to the nearest clear angle off her body; only if none is clear, pull in (followWallPull) */
const _fgAx = new V(), _fgD = new V();
function followClearGoal(H, T, goal, t, fr) {
  if (followWallU(H, goal) >= 1) return;
  const ax = fr === "tube" ? _fgAx.copy(tubeFrame(herS(t)).tn) : _fgAx.set(0, 1, 0), d0 = _fgD.copy(goal).sub(T);
  for (const a of [0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2.0, -2.0]) {
    const c = T.clone().add(d0.clone().applyAxisAngle(ax, a)); gutProject(c, t, c); pushOutOfHer(c, 0.15);
    if (c.distanceTo(H) > 0.45 && bodySD(c.x, c.y, c.z) > 0.2 && followWallU(H, c) >= 1) { goal.copy(c); return; } }
  followWallPull(H, goal);
}
/* round 15: the funnel as drawn round the lens. At the gulp the throat's last chews draw the funnel's bottom in further than clFunnel's
   margin (FUN_M), and the follow lens sat 4 cm behind it for 7 frames (20.23-20.34: a screen of flesh); followWallU's vertex test missed
   it between the decimated rows. The drawn radius on the lens's bearing and height (the funnel's vertices within 7 cm of its height and
   0.2 rad of its bearing: the smallest), and the lens pulled in toward the axis to stand `m` inside it. True if it moved */
function funnelDrawnClamp(p, m) {
  const f = pitGroup.userData.funnel; if (!f || p.y > -1.6) return false;
  const e = f.matrixWorld.elements, A = f.geometry.attributes.position.array, cx = PIT.x, cz = PIT.z, dx = p.x - cx, dz = p.z - cz, r = Math.hypot(dx, dz), az = Math.atan2(dz, dx);
  let rd = 9; for (let i = 0; i < A.length; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2], wy = e[1] * x + e[5] * y + e[9] * z + e[13]; if (Math.abs(wy - p.y) > 0.07) continue;
    const wx = e[0] * x + e[4] * y + e[8] * z + e[12] - cx, wz = e[2] * x + e[6] * y + e[10] * z + e[14] - cz, da = Math.atan2(wz, wx) - az; if (Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) > 0.2) continue;
    const rr = Math.hypot(wx, wz); if (rr < rd) rd = rr; }
  if (rd > 8 || r <= rd - m || r < 1e-4) return false; const k = Math.max(0, rd - m) / r; p.x = cx + dx * k; p.z = cz + dz * k; return true;
}
let _fUnder = false;   // (round 12) she is under the acid: the follow lens goes under with her (clStomach)
function followCam(dt) {
  const gut = followInGut(t), seek = FC.lastT < 0 || Math.abs(t - FC.lastT) > 0.25 || t < FC.lastT - 1e-4;
  _fUnder = gut && STO_PACE && t > T_SUB + 0.3 && t < T_BLACK && wp(R.head).y < poolYAt(t) - 0.05;
  if (gut && !FC.gut) orbit.r = Math.min(orbit.r, 1.15);                // swallowed: come in close
  FC.gut = gut;
  const T = followTarget(t), fr = followFrame(t);
  orbit.target.copy(T);
  if (fr !== FC.frame) {                                                 // a new frame: re-express where the lens is now so nothing jumps; fresh starts take the default
    if (fr !== "stomach" && FC.frame !== "" && !FC.snap && !seek && FC.p.distanceTo(T) > 1e-3) setFollowAngles(fr, FC.p.clone().sub(T).normalize(), t);
    else if (fr === "tube") { orbit.phi = 0.6; orbit.theta = 0; orbit.r = 1.15; }   // trailing her, up the tube over her face, looking down it past her
    else if (gut) { setFollowAngles(fr, followDefaultDir(t, T), t); if (fr === "stomach") orbit.r = Math.min(Math.max(orbit.r, 1.0), 1.3); }   // she drops into the chamber: the lens swings out into it (sprung, so it glides)
    FC.frame = fr;
  }
  const goal = followGoal(t, T), _hw = gut ? wp(R.head) : null;
  if (gut) followClearGoal(_hw, T, goal, t, fr);                       // (round 12) the spring aims at a lens with nothing drawn between it and her
  // gentle auto-frame: inside the creature, if the walls have pulled the lens right in on her and nobody is steering, ease toward a clear angle
  // and in the gullet a lens left beside her (dragged side-on, where the tube leaves no room) drifts back to trailing her or meeting her
  if (fr === "tube" && performance.now() - FC.dragAt > 1500 && Math.abs(Math.cos(orbit.phi)) < 0.8) { const c = Math.cos(orbit.phi); orbit.phi += ((c >= 0 ? 0.6 : Math.PI - 0.6) - orbit.phi) * (1 - Math.exp(-1.5 * dt)); }
  if (fr === "stomach" && performance.now() - FC.dragAt > 2500 && goal.distanceTo(T) < 0.5 * orbit.r) {
    const d = followDefaultDir(t, T), th = Math.atan2(d.x, d.z), ph = Math.acos(d.y), k = 1 - Math.exp(-1.2 * dt);
    orbit.theta += Math.atan2(Math.sin(th - orbit.theta), Math.cos(th - orbit.theta)) * k; orbit.phi += (ph - orbit.phi) * k;
  }
  if (FC.snap || seek) { FC.p.copy(goal); FC.v.set(0, 0, 0); FC.look.copy(T); FC.snap = false; }
  else { spring3(FC.p, FC.v, goal, gut ? 9 : 24, dt); FC.look.lerp(T, 1 - Math.exp(-(gut ? 12 : 30) * dt)); }
  if (gut) {                                                             // never in a wall: off her, then back into free space (a deep miss also bleeds the spring)
    pushOutOfHer(FC.p, 0.08); const c = gutClear(FC.p, t);
    if (c < 0.004) { gutProject(FC.p, t, FC.p); if (c < -0.05) FC.v.multiplyScalar(0.5); }
    for (let k = 0, c1 = gutClear(FC.p, t); k < 4 && c1 < 0.02; k++) {   // and a hair in from the margin, up the clearance's own slope: the operator's sway (17_game) adds up to ~1 cm
      const e = 0.01, g = new V(gutClear(_gf.copy(FC.p).setX(FC.p.x + e), t) - c1, gutClear(_gf.copy(FC.p).setY(FC.p.y + e), t) - c1, gutClear(_gf.copy(FC.p).setZ(FC.p.z + e), t) - c1);
      if (g.lengthSq() < 1e-10) break; FC.p.addScaledVector(g.normalize(), 0.02 - c1 + 0.002); c1 = gutClear(FC.p, t);
    }
  }
  if (gut && followWallPull(_hw, FC.p)) { FC.v.multiplyScalar(0.5); pushOutOfHer(FC.p, 0.12); }   // (round 12) and the lens itself, after the analytic clamps
  if (gut && t > T_GULP - 0.4 && t < T_THROAT + 0.8 && funnelDrawnClamp(FC.p, 0.12)) FC.v.multiplyScalar(0.5);   // (round 15) and inside the funnel as DRAWN: its chew
  _fUnder = false;
  // the drop: a lens still in the bottom of the gullet would look past the cardia's lip into the wall; draw it in to the tube's axis so it
  // looks straight down through the opening after her (and leaves the tube from its middle when it swings out into the chamber)
  const drop = gut ? sm(T_FALL - 0.3, T_FALL - 0.05, t) * (1 - sm(T_FALL + 0.55, T_FALL + 0.9, t)) : 0;
  if (drop > 0) { const n = gulNear(FC.p); if (n.d < 0.5 && n.s > 0.6) { FC.p.lerp(gcAt(n.s, _gq), Math.min(1, 12 * dt) * drop); } }
  // outside only: held above the ground. Inside, groundH is the funnel near the pit but the open ground (y 0) past its rim, so applying it
  // to a lens down the lower gullet / over the chamber threw it up through the flesh to the surface (the follow broke from the cardia on)
  if (!gut) { const g = groundH(FC.p.x, FC.p.z) + 0.12; if (FC.p.y < g) FC.p.y = g; }
  const behind = Math.cos(orbit.phi) > 0, upW = fr === "tube" ? tubeFrame(herS(t)).gu.multiplyScalar(behind ? -1 : 1).add(new V(0, behind ? -0.15 : 0.35, 0)).normalize() : new V(0, 1, 0);   // straight down the throat has no world up; from behind her head the lens rolls so her face reads upright, as tubeShot does
  {                                                                       // roll toward the wanted up about the view axis (a straight lerp can pass through zero on a half-turn)
    const vd = FC.look.clone().sub(FC.p).normalize(), a0 = FC.up.clone().addScaledVector(vd, -FC.up.dot(vd)), a1 = upW.clone().addScaledVector(vd, -upW.dot(vd));
    if (seek || a0.lengthSq() < 1e-4 || a1.lengthSq() < 1e-4) FC.up.copy(upW);
    else { a0.normalize(); a1.normalize(); FC.up.copy(a0).applyAxisAngle(vd, Math.atan2(new V().crossVectors(a0, a1).dot(vd), a0.dot(a1)) * (1 - Math.exp(-5 * dt))); }
  }
  cam.position.copy(FC.p); cam.up.copy(FC.up); _fsh.copy(FC.look);
  if (FC.yaw || FC.pitch) { const d = _fsh.clone().sub(FC.p).applyAxisAngle(FC.up, FC.yaw || 0), rt = new V().crossVectors(d, FC.up).normalize(); _fsh.copy(FC.p).add(d.applyAxisAngle(rt, FC.pitch || 0)); }   // (the viewer's own look-around)
  if (gut && t > T_GULP && t < T_FALL) slvShake(t, cam.position, _fsh); cam.lookAt(_fsh); cam.up.set(0, 1, 0);   // (the rings' slams: 12a1)
  FC.lastT = t;
}
const _fsh = new V();
/* the follow step tried on a copy of its state: leaves cam.position (and its aim) where followCam(dt) is about to put it, and FC / orbit
   as they were (17_game: before the creature pass, so the walls clear the lens of this frame) */
const _ftS = { p: new V(), v: new V(), look: new V(), up: new V(), tg: new V() };
function followTrial(dt) {
  const o = FC, k = _ftS; k.p.copy(o.p); k.v.copy(o.v); k.look.copy(o.look); k.up.copy(o.up); k.tg.copy(orbit.target);
  const fr = o.frame, lt = o.lastT, g = o.gut, sn = o.snap, th = orbit.theta, ph = orbit.phi, r = orbit.r;
  followCam(dt);
  o.p.copy(k.p); o.v.copy(k.v); o.look.copy(k.look); o.up.copy(k.up); orbit.target.copy(k.tg); o.frame = fr; o.lastT = lt; o.gut = g; o.snap = sn; orbit.theta = th; orbit.phi = ph; orbit.r = r;
}
const orbit = { target: PIT.clone().addScaledVector(away, 1.6).setY(0.5), theta: 0, phi: 1.2, r: 7, follow: false, offset: new V(0, 0.3, 0) };
/* fly: WASD moves the orbit target along the view (W dives wherever you're looking), Q/E down/up, Shift is fast, F follows her. No collision: go through anything. */
const keys = {};
const FLY = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, KeyQ: 1, KeyE: 1 };
function flyCam(dt) {
  const any = Object.keys(FLY).some((k) => keys[k]);
  if (any && S.cam !== "free" && !(keys.KeyE && !keys.KeyW && !keys.KeyA && !keys.KeyS && !keys.KeyD && !keys.KeyQ && (tqActive(t) || qteActive(t)))) setFree(true);
  if (S.cam !== "free") { if (cam.fov !== FOV0) setFov(FOV0); return; }
  if (orbit.follow) orbit.target.copy(char.position).add(orbit.offset);
  if (!any) return;
  const fwd = orbit.target.clone().sub(cam.position).normalize(), right = new V().crossVectors(fwd, new V(0, 1, 0)).normalize();
  const v = new V();
  if (keys.KeyW) v.add(fwd); if (keys.KeyS) v.sub(fwd); if (keys.KeyD) v.add(right); if (keys.KeyA) v.sub(right);
  if (keys.KeyE && !(tqActive(t) || qteActive(t))) v.y += 1; if (keys.KeyQ) v.y -= 1;
  if (v.lengthSq() === 0) return;
  v.normalize().multiplyScalar(dt * (keys.ShiftLeft || keys.ShiftRight ? 7 : 2.4) * (0.5 + 0.5 * Math.min(orbit.r, 4) / 4));
  (orbit.follow ? orbit.offset : orbit.target).add(v);
}
function setFollow(on) { orbit.follow = on; FC.yaw = FC.pitch = 0; if (on) { orbit.offset.copy(FOLLOW_OFS); orbit.r = 3.4; orbit.phi = 1.22; orbit.theta = char.rotation.y + Math.PI * 0.78; FC.snap = true; FC.frame = ""; FC.gut = false; }   // a three-quarter view from behind her shoulder; drag to orbit from there
  else { const d = cam.position.clone().sub(orbit.target), l = d.length() || 1; orbit.r = clamp(l, 0.25, 18); orbit.theta = Math.atan2(d.x, d.z); orbit.phi = Math.acos(clamp(d.y / l, -1, 1)); }   // let go where the follow cam was
  const bf = document.getElementById("b-follow"); if (bf) bf.setAttribute("aria-pressed", on); toast(on ? "FOLLOWING HER · F TO RELEASE" : "FREE CAMERA"); }
function setFree(on) {
  if (on && S.cam !== "free") { const look = shotAt(t, pose(t))[1]; orbit.target.copy(look); }
  S.cam = on ? "free" : "cine"; if (!on && orbit.follow) setFollow(false);
  const bc = document.getElementById("b-cine"); if (bc) bc.setAttribute("aria-pressed", !on);
  $("c-cine").setAttribute("aria-pressed", !on); $("c-free").setAttribute("aria-pressed", on);
  if (on) { const d = cam.position.clone().sub(orbit.target); orbit.r = clamp(d.length(), 0.25, 18); orbit.theta = Math.atan2(d.x, d.z); orbit.phi = Math.acos(clamp(d.y / orbit.r, -1, 1)); }
}
/* free camera input. Dragging only turns the view (the lens stays where it is, in free and in follow); moving through space is only WASD
   (Q/E down/up, Shift faster). The wheel (and a two-finger pinch) zooms the lens. Touch: one finger or two fingers drag to look. C re-centres. */
const FOV0 = 55, ptrs = new Map();
let dragging = null, pinch = null;
const camAxes = () => { cam.updateMatrixWorld(); const e = cam.matrixWorld.elements; return [new V(e[0], e[1], e[2]), new V(e[4], e[5], e[6])]; };
function panBy(dx, dy) {
  const [rt, upv] = camAxes(), k = orbit.r * Math.tan(cam.fov * Math.PI / 360) * 2 / Math.max(1, canvas.clientHeight);
  const d = rt.multiplyScalar(-dx * k).addScaledVector(upv, dy * k); (orbit.follow ? orbit.offset : orbit.target).add(d);
}
function lookBy(dx, dy) {                                                // turn the view round the lens itself: the target swings, the lens stays put
  if (orbit.follow) { FC.yaw = (FC.yaw || 0) - dx * 0.004; FC.pitch = clamp((FC.pitch || 0) - dy * 0.004, -1.3, 1.3); return; }   // following: turn the view about the lens (followCam adds it), the lens keeps its place
  const P = cam.position.clone();
  orbit.theta -= dx * 0.004; orbit.phi = clamp(orbit.phi - dy * 0.004, 0.05, 3.09);
  const r = orbit.r; orbit.target.set(P.x - r * Math.sin(orbit.phi) * Math.sin(orbit.theta), P.y - r * Math.cos(orbit.phi), P.z - r * Math.sin(orbit.phi) * Math.cos(orbit.theta));
}
function setFov(f) { cam.fov = clamp(f, 14, 100); cam.updateProjectionMatrix(); }
function centreOnHer() { if (S.cam !== "free") setFree(true); FC.yaw = FC.pitch = 0; if (orbit.follow) { orbit.offset.copy(FOLLOW_OFS); return; } orbit.target.copy(char.position).lerp(wp(R.head), 0.5); FC.dragAt = performance.now(); }
let hinted = false;
function freeHint() { if (hinted) return; hinted = true; toast("DRAG LOOK · WASD MOVE · Q/E DOWN/UP · SHIFT FAST · WHEEL ZOOM · C CENTRE"); }
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; if (dragging) dragging.moved = 99; return; }
  const mode = "look";
  dragging = { x: e.clientX, y: e.clientY, moved: 0, mode };
});
canvas.addEventListener("pointermove", (e) => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (S.cam !== "free") setFree(true);
    if (d > 10 && pinch.d > 10) setFov(cam.fov * pinch.d / d);                  // pinch zooms the lens; the two fingers' drag looks
    lookBy(mx - pinch.mx, my - pinch.my); pinch = { d, mx, my }; FC.dragAt = performance.now(); return;
  }
  if (!dragging) return;
  const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y; dragging.moved += Math.abs(dx) + Math.abs(dy);
  if (dragging.moved > 6 && S.cam !== "free") { setFree(true); freeHint(); }
  if (S.cam === "free") {
    lookBy(dx, dy);
    FC.dragAt = performance.now();
  }
  dragging.x = e.clientX; dragging.y = e.clientY;
});
const endDrag = (e) => {
  ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
  if (dragging && dragging.moved <= 6 && qteActive(t) && playing) mash();
  if (ptrs.size === 0) dragging = null;
};
canvas.addEventListener("pointerup", endDrag); canvas.addEventListener("pointercancel", (e) => { ptrs.delete(e.pointerId); pinch = null; if (ptrs.size === 0) dragging = null; });
canvas.addEventListener("wheel", (e) => {
  e.preventDefault(); if (S.cam !== "free") { setFree(true); freeHint(); } FC.dragAt = performance.now();
  setFov(cam.fov * Math.exp(e.deltaY * 0.001));                           // the wheel zooms the lens; it never moves it
}, { passive: false });

/* ---------- round 15 ("pol15c"): cutEdit, the edit of 19-70 s for GUTCUT tight / longtake / handheld (classic plays storyList as v36) ----------
   Every time is keyed to the T_ anchors, the pump / chew clocks (DREAD_PUNCH: the blows) and the stomach wave's own times (swTimes), so it
   follows whatever timeline plays. The QA-locked shots (CUT_LOCK, and anything starting inside 48.9-51.0 / at 51.2 / 53.9) are never moved,
   reframed or dropped, and no other shot is moved into them.
   tight     cut ON the blows (a shot that started a few frames after a bite or a slam now starts a frame before it, so the blow lands on the
             new shot's first frames), held only on the dread: the throat's bites, the duct, the unchoke (the choke's section gives way on
             it), the cardia's chew (and a cut on its third), the clench; "The ring hits (her face)" reframed to her head and shoulders,
             three-quarter front; "Spat back (wide)" from the crush through the gush to just before the clenched wall wipes across that lens (61.3), then
             her face; "Under" before tentacle B's fold crosses the surface lens (66.4); the dark cardia shot from the stomach dropped.
   longtake  slow dread: the gullet's and the stomach's intercuts dropped, every kept take creeping in on her (a dolly toward what it looks at,
             up to 18%); the ring hit, the 61.3 wipe and the 66.4 fold fixed as in tight (the acid's section takes over from the wide at 61.2)
   handheld  found footage: the tight edit without the X-ray views (an operator in there with her: the classic shots they replaced), and the
             handheld shake (16c) wider, on every lens but the QA-locked ones ---------- */
const FEET_SHOT = (() => { try { return localStorage.getItem("snaptrap-feet-shot") !== "off"; } catch (e) { return true; } })(), FEET_T0 = 0;
const CUT_LOCK = new Set(["From below: the bulbs", "The drop", "The ring rolls over her (section)"]);
const cutLocked = (s) => { const x = s[1] > T_EXIT + 0.05 ? s[1] - EXIT_X : s[1];   // (sph18: the locks are on v40's times; after the slam's exit, its time back out)
  return CUT_LOCK.has(s[0]) || (x >= 48.85 + PERI_X + (OPEN_S + GULP_X) && x < 51.05 + PERI_X + (OPEN_S + GULP_X)) || Math.abs(x - 51.2 - PERI_X - (OPEN_S + GULP_X)) < 0.15 || Math.abs(x - 53.9 - PERI_X - (OPEN_S + GULP_X)) < 0.1; };   // (+ PERI_X: round 18 r6, the peri gullet's inserted time)
function cutHits() { if (CUT_HITS) return CUT_HITS; CUT_HITS = DREAD_PUNCH.map((p) => p[0]).filter((x) => x > T_IN && x < T_BLACK); return CUT_HITS; }
function cutEdit(t, P, out, by, face) {
  const find = (n) => out.find((s) => s[0] === n), drop = (n) => { const i = out.findIndex((s) => s[0] === n); if (i >= 0 && !cutLocked(out[i])) out.splice(i, 1); };
  const move = (n, t1) => { const i = out.findIndex((s) => s[0] === n); if (i >= 0 && !cutLocked(out[i])) out[i] = [out[i][0], t1, ...out[i].slice(2)]; };
  const add = (s) => out.push(s);
  const T = swTimes(), hand = GUTCUT === "handheld";
  if (GUTCUT === "tight" || hand) {
    // on the blows: the throat's bites at 20.65 / 21.25, the unchoke, the cardia's first chew, the clench
    move("Down the gullet (trailing her)", T_THROAT + 0.5 - 0.02); move("Stuck in the throat (her face)", T_THROAT + 0.5 + THR_P - 0.02);
    // the throat's grip: held through two bites, then "It takes her" on the fourth, held (the dread: the ring working her down) to the squeeze
    // (a close cut on its seventh bite looked the same down the tube, and the ring then closed across the nearer lens, 25.1-25.2)
    move("It takes her (trailing her)", T_THROAT + 0.5 + 3 * THR_P - 0.02);
    move("Dragged away (held)", T_UNCHOKE - 0.02);
    drop("The second mouth (from the stomach)"); move("It pulls her down (her face)", T_SPHINCTER - 0.05 + CHEW_P - 0.02);
    add(["Chewed down (trailing her)", T_SPHINCTER - 0.05 + 3 * CHEW_P - 0.02, () => tubeShot(t, 1.45, 0.08, 0.17, 0.55, true), 0]);   // the third chew: from up the tube and across it (on her line it read as a jump cut, a step back), the mouth working her down away from us
    move("The walls close in", T_CLENCH - 0.02);
    if (T.hit !== null && T.retro !== null) {
      const ret = T.retro + 0.08 - 0.02;                                     // the gush itself
      // the ring hits: in front of her face, head and shoulders, from the hit until she turns her face from it (hit + 0.45)
      const i = out.findIndex((s) => s[0] === "The ring hits (her face)"); if (i >= 0) out[i] = ["The ring hits (her face)", T.hit, () => ringHitLens(t), 0];
      // the hit lands close (her head and shoulders); once the crush rolls her shoulder over that lens (59.5) the wide takes the crush and the gush
      move("Spat back (wide)", Math.min(ret, T.hit + 0.45));   // (she turns her face from the lens at 59.42)
      // the wide plays until just before the clenched wall closes across its lens (61.3); then her face, gasping, until the section
      add(["Spat back (her face)", Math.min(ret + 1.1, tsto(T_FLOOD, 0.65) - 0.7), () => STO_BIG ? sprFaceLens(t, null, 22, 1.1, 0.1) : spatFaceLens(t), 0]);
    }
    // "Under" before tentacle B's fold crosses the surface lens (66.4): the head goes under at T_SUB, held 1.1 s, then the dark
    if (STO_PACE) move("Under", T_SUB + 1.08);
  }
  if (hand) {                                                                // no X-ray views: the classic shots they replaced
    const sw = (a, b) => { const s = find(a), c = by.get(b); if (s && c && !cutLocked(s)) { out.splice(out.indexOf(s), 1); out.push([b, s[1], c[2], 0]); } };
    sw("Shoved on (cutaway)", "Shoved on"); sw("The coil (from its heart)", "The duct: where it goes"); sw("The ring rolls down her (gullet section)", "Dragged on");
    sw("The acid rises (cross-section)", "The acid rises (wide)"); drop("The choke (cross-section)");
  }
  if (GUTCUT === "longtake") {
    // the fixes without the tight edit's cuts: the ring hit reframed, the section takes over from the wide before the wall wipes across it
    // (61.3) and holds on the rising acid, "Under" before tentacle B's fold (66.4)
    { const i = out.findIndex((s) => s[0] === "The ring hits (her face)"); if (i >= 0 && T.hit !== null) out[i] = ["The ring hits (her face)", T.hit, () => ringHitLens(t), 0]; }
    if (T.retro !== null) move("The acid rises (cross-section)", T.retro + 1.16);
    if (STO_PACE) move("Under", T_SUB + 1.08);
    for (const n of ["Stuck in the throat (her face)", "The squeeze (behind her)", "Clawing back up (her face)", "The valve: her hips", "Forced through (her face)", "The duct (trailing her)",
      "Torn away", "The folds: deeper", "The slam (behind her)", "The last squeeze (her face)", "The second mouth (from the stomach)", "The walls close in", "At the surface (her face)"]) drop(n);   // ("The stab" stays: without it the next lens arrived cold beside a tentacle, 12 cm, 54.95)
    out.sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < out.length; i++) { const s = out[i]; if (s[1] < T_IN || s[1] > T_BLACK || cutLocked(s) || s[4]) continue;
      const t0 = s[1], t1 = i + 1 < out.length ? out[i + 1][1] : t0 + 4, f = s[2];
      out[i] = [s[0], t0, () => { const a = f(); const k = 0.18 * sm(t0, t1 + 0.3, t); if (k > 1e-3) { const sd0 = bodySD(a[0].x, a[0].y, a[0].z); a[0] = a[0].clone().lerp(a[1], k); if (inGut(t)) { gutSafe(a[0], t); bodyPushOut(a[0], clamp(sd0, 0.1, 0.3)); } } return a; }, ...s.slice(3)]; }   // (no nearer her than the take's own lens was: a 0.3 m push moved one 0.17 m off her into a tentacle, 54.95)
  }
  // round 18 (lab18, big chamber): "Under" held 4 s on her at 0.8 m (the clenched, flooded chamber leaves no more room in front of her):
  // 1.5 s on her face going under, then the chamber in section (the lens and cut of "The acid rises (cross-section)") for the rest of it
  if (STO_BIG && XRAY_ON) { const u = find("Under"), xs = by.get("The acid rises (cross-section)") || find("The acid rises (cross-section)");
    if (u && xs && xs[4] && !find("Under (section)")) add(["Under (section)", u[1] + 1.5, xs[2], 0, xs[4]]); }
  // (parent, 15d GSF: a nozzle spits in her face) its closeup, in the beat GSF_X adds to the relief: across the jet, the nozzle on one side of frame, her face on the other
  if (typeof GSF_ON !== "undefined" && GSF_ON && escapeAt === null && !find("It spits in her face")) { const t0 = GSF_T - 0.8, t1 = T_SLAM - 0.55, srt = out.slice().sort((a, b) => a[1] - b[1]); let cur = null, nx = null;
    for (const q of srt) { if (q[1] <= t0) cur = q; else if (!nx) nx = q; }
    if (cur && (!nx || nx[1] > t0 + 1.2)) { out.push(["It spits in her face", t0, () => gsfGeom(t) ? [gutSafe(GSF.lens.clone(), t), GSF.look.clone(), GSF.up.clone()] : cur[2](), 0]);
      if (!nx || nx[1] > t1 + 0.4) out.push([cur[0], t1, ...cur.slice(2)]); else if (nx[1] > t1) out[out.indexOf(nx)] = [nx[0], t1, ...nx.slice(2)]; } }   // (back to the take it cut into; or the next shot a little early: the slam's ring is over this lens by then)
  out.sort((a, b) => a[1] - b[1]);
  return out;
}
/* the ring hits (tight): head and shoulders, her face toward the lens as the ring lands. She is balled face-down over the acid against the
   shut end (v36's lens projected out behind her crown). See RH_A below */
const _rhQ = new THREE.Quaternion();
function ringHitLens(t) {
  const hd = headW(), f = new V(0, 0, 1).applyQuaternion(R.head.getWorldQuaternion(_rhQ)), s2 = new V().crossVectors(f, up(1)); if (s2.lengthSq() < 1e-4) s2.copy(side); s2.normalize();
  const dir = f.clone().multiplyScalar(Math.cos(RH_A)).addScaledVector(s2, Math.sin(RH_A)).normalize();
  const L = hd.clone().addScaledVector(dir, RH_D).add(up(RH_Y)); stoInside(L, t); bodyPushOut(L, STO_CLR || 0.25); if (STO_CLR) stoInside(L, t);
  return [L, hd.clone().add(up(-0.07))];
}
/* (round 15, after the midpoint) her face must read as the ring lands: the lens is 12 degrees off her face's own line toward -cross(face, up)
   (at 45 degrees the other way her near shoulder and the side of her head filled the frame; at 20 this side it was a close-up 7 cm off her),
   0.62 m out, aimed 7 cm under the head. In front of her face is outside clStomach's clenched ellipsoid (gutSafe threw the lens behind her), but the drawn
   wall gives way round the lens (12a: 0.28 m), so it is only kept inside the chamber at rest and over the acid (stoInside) */
const RH_A = -12 * Math.PI / 180, RH_D = 0.62, RH_Y = 0.02;
function stoInside(p, t) {
  const R3 = new V(STO_R.x * 0.9, STO_R.y * 0.9, STO_R.z * 0.9), v = new V((p.x - STO.x) / R3.x, (p.y - STO.y) / R3.y, (p.z - STO.z) / R3.z), q = v.length();
  if (q > 1) { p.set(STO.x + v.x / q * R3.x, STO.y + v.y / q * R3.y, STO.z + v.z / q * R3.z); }
  p.y = Math.max(p.y, poolYAt(t) + 0.12); return p;
}
/* spat back (tight), after the wide: down the wave's axis from the cardia end like the wide, but in at 0.55 m on her head and shoulders */
function spatFaceLens(t) {
  const ax = swGrad(STO, _swAx).clone(); if (ax.lengthSq() < 0.5) ax.copy(away).negate(); ax.y = 0; ax.normalize();
  const hd = headW(), L = gutSafe(hd.clone().addScaledVector(ax, -0.55).addScaledVector(side, 0.1).add(up(0.08)), t); bodyPushOut(L, 0.3);
  return [L, hd.clone().add(up(-0.06))];   // (after the midpoint: 0.55 m, head and shoulders; 0.78 m aimed 12 cm low was half her torso)
}
let CUT_HITS = null;
