/* ---------- camera: a named shot list ---------- */
let _hd = null; const hd = () => _hd || (_hd = poseBase(T_TOOTH + 0.02).hip.clone());
const up = (y) => new V(0, y, 0);
function shotList(t, P) {
  const her = P.hip.clone();
  return [
    ["Through the ferns", 0, () => [her.clone().add(new V(1.25, 0.55, 1.7)), her.clone().add(up(0.35))]],
    ["Wide: the clearing", 2.4, () => [W1.clone().addScaledVector(away, 3.4).addScaledVector(side, 2.4).add(up(1.6)), lerp3(W1, PIT, 0.5).add(up(0.2))]],
    ["The last camp", T_GEAR + 0.1, () => [GEAR.clone().addScaledVector(side, -1.4).addScaledVector(away, 1.1).add(up(0.55)), GEAR.clone().add(up(0.2)).lerp(her.clone().add(up(0.4)), 0.35)], 0.5],
    ["Her face: what's that?", T_SEE - 0.1, () => [her.clone().addScaledVector(away, -1.1).addScaledVector(side, 0.5).add(up(0.45 + 0.5 * sm(T_SEE, T_SEE + 0.5, t))), her.clone().add(up(0.2 + 0.4 * sm(T_SEE, T_SEE + 0.5, t)))], 0.08],
    ["Creeping to the hole", T_SEE + 0.9, () => [K.clone().addScaledVector(away, 2.8).addScaledVector(side, -1.6).add(up(1.3)), PIT.clone().addScaledVector(away, 1.2).add(up(0.2))], 0.6],
    ["The poke (over her shoulder)", T_KNEEL + 0.35, () => [her.clone().addScaledVector(away, 0.8).addScaledVector(side, 0.6).add(up(0.95)), K.clone().addScaledVector(away, -0.9).add(up(0.1))], 0.4],
    ["It twitches (from the hole)", T_TWITCH + 0.1, () => [PIT.clone().addScaledVector(away, 0.2).addScaledVector(side, -0.7).add(up(0.55)), her.clone().add(up(0.45))], 0.08],
    ["ROAR", T_BURST, () => [K.clone().addScaledVector(away, 1.7).addScaledVector(side, 1.5).add(up(1.0 + 0.3 * sm(T_BURST, T_BURST + 0.4, t))), lerp3(K, PIT, 0.45).add(up(0.45))], 0.08],
    ["Scramble", T_SCRAMBLE + 0.05, () => [her.clone().addScaledVector(side, 2.4).addScaledVector(away, -0.6).add(up(0.6)), her.clone().add(up(0.3))], 0.08],
    ["The run (tracking)", T_FLEE + 0.25, () => [her.clone().addScaledVector(side, 2.6).addScaledVector(away, 0.5).add(up(0.9)), her.clone().add(up(0.4))], 0.5],
    ["The whip (from behind)", T_WHIP - 0.08, () => [her.clone().addScaledVector(away, -2.2).addScaledVector(side, -0.4).add(up(1.1)), her.clone().add(up(0.6)).addScaledVector(away, 0.8)], 0.08],
    ["The log", T_LOG - 0.25, () => [LOG.clone().addScaledVector(side, -2.3).addScaledVector(away, 0.4).add(up(0.5)), LOG.clone().add(up(0.6))], 0.08],
    ["Trip", T_TRIP + 0.05, () => [her.clone().addScaledVector(side, 2.9).addScaledVector(away, 1.0).setY(1.5), lerp3(her, PIT, 0.3).setY(0.3)], 0.35],
    ["Dragged (ground level)", T_PRONE + 0.3, () => [her.clone().addScaledVector(side, 1.55).addScaledVector(away, 0.35).setY(0.45), her.clone().addScaledVector(away, -0.35).setY(0.2)], 0.5],
    ["The slash", T_SLASH - 0.35, () => [her.clone().addScaledVector(side, 1.2).addScaledVector(away, -0.9).setY(0.7), her.clone().addScaledVector(away, -0.5).setY(0.25)], 0.08],
    ["Wrist vine", T_WRIST - 0.05, () => [her.clone().addScaledVector(side, 1.1).addScaledVector(away, -1.1).setY(0.6), her.clone().addScaledVector(away, -0.55).setY(0.2)], 0.08],
    ["Wide: toward the lip", T_WAIST + 0.2, () => [PIT.clone().addScaledVector(away, 4.8).addScaledVector(side, -0.9).add(up(1.1)), PIT.clone().addScaledVector(away, 1.6).add(up(0.15))], 0.9],
    ["Over the lip (from above)", T_EDGE + 0.45, () => [PIT.clone().addScaledVector(away, 1.0).addScaledVector(side, 1.5).add(up(2.2)), her.clone().add(up(0.2))], 0.08],
    ["Hanging on", T_HANG - 0.1, () => [her.clone().setY(0).addScaledVector(away, 1.35).addScaledVector(side, -0.12).add(up(0.5)), her.clone().add(up(0.6))], 0.08],
    ["The anchor (close)", T_ANCHOR + 0.1, () => [ANCHOR.clone().addScaledVector(away, 0.6).addScaledVector(side, -0.55).add(up(0.45)), ANCHOR.clone().add(up(0.05)).lerp(her.clone().add(up(0.5)), 0.4)], 0.08],
    ["POP: top-down into the maw", T_POP + 0.02, () => [PIT.clone().addScaledVector(away, -0.2).addScaledVector(side, 0.6).add(up(2.75)), her.clone().add(up(0.35))], 0.08],
    ["Hauling out (inside the throat)", T_HAUL - 0.05, () => [PIT.clone().addScaledVector(away, 0.3).addScaledVector(side, -0.75).add(up(-1.35)), her.clone().add(up(0.4))], 0.08],
    ["The fang (close profile)", T_YANK + 0.25, () => [PIT.clone().addScaledVector(away, 0.5).addScaledVector(side, 0.6).add(up(-0.12)), hd().clone().add(up(0.5))], 0.08],
    ["The bite", T_BITE + 0.05, () => [PIT.clone().addScaledVector(away, 0.35).addScaledVector(side, -0.7).add(up(-0.55)), her.clone().add(up(0.55))], 0.08],
    ["The lunge (over the lip)", T_LUNGE - 0.02, () => [PIT.clone().addScaledVector(away, 0.7).addScaledVector(side, 0.95).add(up(1.25)), GRIP_R.clone().lerp(her.clone().add(up(0.5)), 0.45)], 0.08],
    ["Her eyes: the sky closes", T_POV - 0.25, () => [PIT.clone().addScaledVector(away, 0.95).addScaledVector(side, -0.1).add(up(-0.35)), her.clone().add(up(0.62))], 0.08],
    ["POV: the sky closes", T_POV, () => [wp(R.head).add(up(0.08)).addScaledVector(away, -0.1), wp(R.head).add(up(6)).addScaledVector(away, -0.9).addScaledVector(side, -0.6)], 0.08],
    ["SNAP", T_SNAP - 0.08, () => [PIT.clone().addScaledVector(away, 3.6).addScaledVector(side, -0.9).add(up(2.3)), PIT.clone().add(up(0.1))], 0.08],
    // Act IV
    ["Inside: the jaws shut", T_IN - 0.05, () => [PIT.clone().addScaledVector(away, -0.5).addScaledVector(side, 0.4).add(up(-1.45)), her.clone().add(up(0.25))], 0.08],
    ["The throat opens (from above)", T_GULP - 0.55, () => [PIT.clone().addScaledVector(away, 0.3).addScaledVector(side, -0.25).add(up(-2.0 - 0.3 * sm(T_GULP, T_GULP + 0.5, t))), PIT.clone().add(up(-3.5))], 0.08],
    ["Down the gullet (ahead of her)", T_GULP + 0.55, () => gulletCam(t, 0.2, her), 0.08],
    ["The squeeze (behind her)", T_SQUEEZE - 0.5, () => gulletCam(t, -0.17, her), 0.08],
    ["Her face: the ring closes", T_SQUEEZE + 0.3, () => [wp(R.head).addScaledVector(gulletUp(herS(t)), 0.3).addScaledVector(gulletCurve.getTangentAt(herS(t)), -0.42).addScaledVector(side, 0.1), wp(R.head).add(up(0.02))], 0.08],
    ["Shoved on", T_SQUEEZE + 1.25, () => gulletCam(t, 0.22, her), 0.08],
    ["The second mouth (from the stomach)", T_SPHINCTER - 0.35, () => [STO.clone().addScaledVector(away, 0.5).addScaledVector(side, -0.35).add(up(-0.2)), STO_TOP.clone()], 0.08],
    ["The drop", T_FALL + 0.06, () => [STO.clone().addScaledVector(side, 1.0).addScaledVector(away, 0.35).add(up(0.05)), her.clone().add(up(0.2))], 0.08],
    ["The pool", T_SPLASH + 0.3, () => [her.clone().addScaledVector(side, 0.8).addScaledVector(away, 0.4).setY(poolYAt(t) + 0.32), her.clone().add(up(0.3))], 0.08],
    ["Wide: where she is", T_POUND - 0.5, () => [STO.clone().addScaledVector(away, 0.95).addScaledVector(side, 0.5).add(up(0.4)), her.clone().add(up(0.3))], 0.08],
    ["Pounding (over her shoulder)", T_POUND + 0.35, () => [her.clone().addScaledVector(away, 0.75).addScaledVector(side, -0.45).add(up(0.7)), her.clone().addScaledVector(away, -0.55).add(up(0.55))], 0.08],
    ["The machete", T_STAB - 0.6, () => [MACH_REST.clone().addScaledVector(side, 0.5).addScaledVector(away, 0.45).add(up(0.3)), MACH_REST.clone().add(up(0.1)).lerp(her.clone().add(up(0.4)), 0.35)], 0.08],
    ["The stab: it feels that", T_STAB - 0.05, () => [her.clone().addScaledVector(side, 0.85).addScaledVector(away, 0.25).add(up(0.45)), her.clone().addScaledVector(away, -0.4).add(up(0.5))], 0.08],
    ["The walls close in", T_CLENCH + 0.1, () => [STO.clone().addScaledVector(away, 0.8 - 0.25 * sm(T_CLENCH, T_FLOOD, t)).addScaledVector(side, 0.3).add(up(0.25)), her.clone().add(up(0.3))], 0.08],
    ["The acid rises (wide)", T_FLOOD - 0.3, () => [STO.clone().addScaledVector(away, 0.85 - 0.2 * sm(T_FLOOD, T_STILL, t)).addScaledVector(side, -0.35).setY(poolYAt(t) + 0.32), her.clone().setY(Math.max(her.y + 0.35, poolYAt(t) + 0.1))], 0.08],
    ["Chin up (at the surface)", T_FLOOD + 1.3, () => [her.clone().addScaledVector(away, 0.5).addScaledVector(side, 0.3).setY(poolYAt(t) + 0.12), wp(R.head).add(up(0.02))], 0.08],
    ["The surface closes (from above)", T_STILL - 0.9, () => [STO.clone().addScaledVector(away, 0.25).addScaledVector(side, -0.2).setY(Math.max(poolYAt(t) + 0.3, STO.y + 0.5)), wp(R.head)], 0.08],
    ["Under", T_STILL - 0.05, () => [her.clone().addScaledVector(away, -0.35).addScaledVector(side, 0.45).add(up(0.3)), wp(R.head).add(up(0.02))], 0.08],
    ["Later: the chamber, flooded", T_BONES, () => [STO.clone().addScaledVector(away, 0.95 - 0.45 * sm(T_BONES, T_BONES_END, t)).addScaledVector(side, 0.35 - 0.1 * sm(T_BONES, T_BONES_END, t)).setY(poolYAt(t) + 0.3 - 0.08 * sm(T_BONES, T_BONES_END, t)), bones.position.clone().add(up(0.12))], 0.08],
    ["Aftermath: the lantern", T_AFTER, () => [lantern.position.clone().addScaledVector(side, 1.3 - 0.25 * sm(T_AFTER, T_AFTER + 2.8, t)).addScaledVector(away, 0.6).add(up(0.3)), lantern.position.clone().add(up(0.05))], 0.08],
    ["Aftermath: wide, it waits", T_AFTER + 1.6, () => [PIT.clone().addScaledVector(away, 5.6).addScaledVector(side, -2.0 + 0.08 * (t - T_AFTER)).add(up(2.9)), PIT.clone().addScaledVector(away, -1.6).add(up(0.85))], 0.08],   // the pit low in frame, the ruins behind it
  ];
}
function gulletCam(t, ds, her) {
  const s = herS(t), sc = clamp(s + ds, 0.02, 0.98), pos = gulletCurve.getPointAt(sc).addScaledVector(gulletUp(sc), 0.12);
  const tn = gulletCurve.getTangentAt(s);
  const look = ds > 0 ? her.clone().addScaledVector(tn, -0.25) : wp(R.head).addScaledVector(tn, 0.05);
  return [pos, look];
}
const ESSENTIAL = new Set(["The acid rises (wide)", "Chin up (at the surface)", "The surface closes (from above)", "Under", "Later: the chamber, flooded", "Inside: the jaws shut", "The throat opens (from above)", "Down the gullet (ahead of her)", "The squeeze (behind her)", "Her face: the ring closes", "Shoved on", "The second mouth (from the stomach)", "The drop", "The pool", "Wide: where she is", "Pounding (over her shoulder)", "The machete", "The stab: it feels that", "The walls close in", "Her eyes: the light goes", "Through the ferns", "Wide: the clearing", "The last camp", "Her face: what's that?", "Creeping to the hole", "The poke (over her shoulder)", "It twitches (from the hole)", "ROAR", "The run (tracking)", "The whip (from behind)", "The log", "Trip", "Dragged (ground level)", "The slash", "Wide: toward the lip", "Over the lip (from above)", "The bite", "POV: the sky closes", "SNAP", "Aftermath: the lantern", "Aftermath: wide, it waits"]);
/* shadow play: one held take across the whole fight at the lip. Camera inside the petal crown, across the hole from her, a hair above the rim,
   drifting down as she is dragged deeper, so she is always a dark cutout against the lit throat and every pull reads as a change of silhouette. */
function shadowTake(t, her) {
  const deep = escapeAt === null ? sm(T_POP, T_DEEP, t) * (1 - sm(T_LUNGE, T_LUNGE + 0.25, t)) : 0;
  const push = sm(T_HANG, T_SNAP, t);
  const pos = PIT.clone().addScaledVector(away, -1.3 + 0.25 * deep + 0.15 * push).addScaledVector(side, 0.3).add(up(0.6 - 0.6 * deep));
  const look = her.clone().add(up(0.4 - 0.2 * deep));
  return [pos, look];
}
function shotBase(t, P) {
  let shots = shotList(t, P);
  if (S.staging === "clear") {
    shots = shots.filter((s) => ESSENTIAL.has(s[0]));
    const i = shots.findIndex((s) => s[0] === "The bite");
    shots.splice(i, 0, ["Shadow play: the fight at the lip", T_HANG - 0.15, () => shadowTake(t, P.hip.clone()), 0.08]);
  }
  let i = 0; while (i < shots.length - 1 && t >= shots[i + 1][1]) i++;
  const a = shots[i][2]();
  if (i === shots.length - 1) return a;
  const tb = shots[i + 1][1], blendLen = shots[i + 1][3] !== undefined ? shots[i + 1][3] : 0.9;
  const u = sm(tb - blendLen, tb, t);
  if (u <= 0) return a;
  const b = shots[i + 1][2]();
  return [lerp3(a[0], b[0], u), lerp3(a[1], b[1], u)];
}
function shotIndex(t, P) { let shots = shotList(t, P); if (S.staging === "clear") { shots = shots.filter((s) => ESSENTIAL.has(s[0])); const i = shots.findIndex((s) => s[0] === "The bite"); shots.splice(i, 0, ["Shadow play: the fight at the lip", T_HANG - 0.15, null, 0.08]); } let i = 0; while (i < shots.length - 1 && t >= shots[i + 1][1]) i++; return i; }
function shotAt(t, P) {
  if (escapeAt === null || t < escapeAt) return shotBase(t, P);
  const a = shotBase(escapeAt, poseBase(escapeAt)), her = P.hip.clone();
  if (branch === "clawed") {
    const u = sm(escapeAt, escapeAt + 0.8, t), u2 = sm(escapeAt + 2.0, escapeAt + 3.0, t);
    const pos1 = PIT.clone().addScaledVector(away, RIM + 1.4).addScaledVector(side, 1.6).add(up(0.6)), look1 = PIT.clone().addScaledVector(away, RIM + 0.2).add(up(0.3));
    const pos2 = her.clone().addScaledVector(side, 1.1).addScaledVector(away, 0.7).add(up(0.28)), look2 = her.clone().add(up(0.35));
    const pos3 = her.clone().addScaledVector(away, -0.3).add(up(2.6 + 0.3 * sm(escapeAt + 3, escapeAt + 8, t))), look3 = her.clone().add(up(0.2));
    const u3 = sm(escapeAt + 5.0, escapeAt + 6.0, t);
    return [a[0].clone().lerp(pos1, u).lerp(pos2, u2).lerp(pos3, u3), a[1].clone().lerp(look1, u).lerp(look2, u2).lerp(look3, u3)];
  }
  const lookPit = sm(escapeAt + 0.4, escapeAt + 0.9, t) * (1 - sm(escapeAt + 1.3, escapeAt + 2.0, t));
  const pos = her.clone().setY(0).addScaledVector(away, 2.4).addScaledVector(side, 1.5).add(new V(0, 1.6, 0));
  const look = her.clone().add(new V(0, 0.3, 0)).lerp(PIT.clone().add(new V(0, 0.4, 0)), 0.35 + 0.35 * lookPit);
  const u = sm(escapeAt, escapeAt + 0.7, t);
  return [a[0].clone().lerp(pos, u), a[1].clone().lerp(look, u)];
}
const orbit = { target: PIT.clone().addScaledVector(away, 1.6).setY(0.5), theta: 0, phi: 1.2, r: 7, follow: false, offset: new V(0, 0.3, 0) };
/* fly: WASD moves the orbit target along the view (W dives wherever you're looking), Q/E down/up, Shift is fast, F follows her. No collision: go through anything. */
const keys = {};
const FLY = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, KeyQ: 1, KeyE: 1 };
function flyCam(dt) {
  const any = Object.keys(FLY).some((k) => keys[k]);
  if (any && S.cam !== "free" && !(keys.KeyE && !keys.KeyW && !keys.KeyA && !keys.KeyS && !keys.KeyD && !keys.KeyQ && (tqActive(t) || qteActive(t)))) setFree(true);
  if (S.cam !== "free") return;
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
function setFollow(on) { orbit.follow = on; if (on) { orbit.offset.set(0, 0.45, 0); orbit.r = 3.4; orbit.phi = 1.22; orbit.theta = char.rotation.y + Math.PI * 0.78; }   // a three-quarter view from behind her shoulder; drag to orbit from there
  const bf = document.getElementById("b-follow"); if (bf) bf.setAttribute("aria-pressed", on); toast(on ? "FOLLOWING HER · F TO RELEASE" : "FREE CAMERA"); }
function setFree(on) {
  if (on && S.cam !== "free") { const look = shotAt(t, pose(t))[1]; orbit.target.copy(look); }
  S.cam = on ? "free" : "cine"; if (!on && orbit.follow) setFollow(false);
  const bc = document.getElementById("b-cine"); if (bc) bc.setAttribute("aria-pressed", !on);
  $("c-cine").setAttribute("aria-pressed", !on); $("c-free").setAttribute("aria-pressed", on);
  if (on) { const d = cam.position.clone().sub(orbit.target); orbit.r = clamp(d.length(), 0.25, 18); orbit.theta = Math.atan2(d.x, d.z); orbit.phi = Math.acos(clamp(d.y / orbit.r, -1, 1)); }
}
let dragging = null;
canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); dragging = { x: e.clientX, y: e.clientY, moved: 0 }; });
canvas.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y; dragging.moved += Math.abs(dx) + Math.abs(dy);
  if (dragging.moved > 6 && S.cam !== "free") setFree(true);
  if (S.cam === "free") { orbit.theta -= dx * 0.006; orbit.phi = clamp(orbit.phi - dy * 0.006, 0.05, 3.09); }
  dragging.x = e.clientX; dragging.y = e.clientY;
});
const endDrag = (e) => { if (dragging && dragging.moved <= 6 && qteActive(t) && playing) mash(); dragging = null; };
canvas.addEventListener("pointerup", endDrag); canvas.addEventListener("pointercancel", () => { dragging = null; });
canvas.addEventListener("wheel", (e) => { e.preventDefault(); if (S.cam !== "free") setFree(true); orbit.r = clamp(orbit.r * Math.exp(e.deltaY * 0.001), 0.25, 18); }, { passive: false });

