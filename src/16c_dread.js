/* ---------- the dread pass (the intensity round): camera language, light and the earlier victims, all pure in scene time (seek-safe) ----------
   dreadCam(t)    after the directed / follow lens is placed and shaken (17_game): a crash-zoom (the lens's fov) and a dutch tilt (roll about the
                  view axis) on each slam and bite (DREAD_PUNCH), a slow push-in through the choke's hold, and inside the creature a handheld
                  breathing drift (a small pitch / yaw, faster and wider with her panic). Rotations and fov only: the lens never moves, so the
                  walls' and tentacles' clearance of cam.position (12a, 12c, cam_lens) is untouched.
   dreadLight(t)  after gutAnim: the veins pulse with the creature's heart (beastBeat, 03_audio), the light dies as the rings close on her
                  (gulSq / chokeSt), her lamp stutters (short dropouts, more of them as it gets worse) and dims on the walls' blows.
   dreadRemains(t) a strap, a boot and a compass from someone before her, lying in the side chambers' sacs (GUL_POCKETS), riding the
                  gullet's simulated wall (each on its own fine vertex of gulWall.WS, found once from the rest shape), slimed and dim. */
const SLAM_BLACK = 0.008;   // the slam: a hard cut to black for this long in scene time (17_game's fade; it falls in the slam's hit-stop: ~0.18 s on screen, a blink: round 7, it was 0.035, ~0.8 s of black that hid the walls hitting her), then the picture comes back torn (16b V80_TEARS) on a crash-zoom
const DREAD_PUNCH = (() => {   // [scene time, zoom (fraction of the fov), roll (rad, signed), decay (1/s)]
  const P = [[T_BITEHIT, 0.14, 0.1, 6], [T_TOOTH, 0.08, -0.06, 8], [T_GULP, 0.18, -0.11, 5], [T_SQUEEZE, 0.08, 0.06, 7], [T_SHOVE, 0.1, 0.07, 7], [T_SLIP, 0.15, -0.1, 6],
    [T_VALVE + 1.7, 0.12, 0.08, 6], [ductBeatT(4), 0.12, -0.09, 6], [T_SLAM + SLAM_BLACK, 0.22, 0.14, 4.5], [T_CHOKE, 0.1, -0.07, 5], [T_UNCHOKE, 0.1, 0.08, 6],
    ...(EXIT_X > 0 ? [] : [[T_FALL, 0.12, -0.12, 5]]), [T_SPLASH, 0.14, 0.1, 6], [T_STAB, 0.2, -0.13, 5], [T_CLENCH, 0.1, 0.07, 4]];
  for (let i = 0; i < THR_N; i++) P.push([T_THROAT + 0.5 + i * THR_P, 0.04, (i % 2 ? 1 : -1) * 0.03, 9]);                 // the throat's bites
  for (let i = 0; i < CHEW_N; i++) P.push([T_SPHINCTER - 0.05 + i * CHEW_P, 0.05, (i % 2 ? -1 : 1) * 0.035, 9]);    // the cardia's
  return P.sort((a, b) => a[0] - b[0]); })();
function dreadPunch(t) {
  let z = 0, r = 0; for (const [t0, zz, rr, k] of DREAD_PUNCH) { const u = t - t0; if (u <= 0 || u > 1.2) continue; const e = sm(0, 0.05, u) * Math.exp(-u * k); if (e * zz > z) z = e * zz; r += e * rr; }
  z = Math.max(z, 0.1 * sm(T_CHOKE + 0.3, T_UNCHOKE, t) * (1 - sm(T_UNCHOKE, T_UNCHOKE + 0.15, t)));   // the hold: the frame creeps in on her
  return [z, clamp(r, -0.18, 0.18)];
}
function dreadCam(t, P) {
  if (reduceMotion || escapeAt !== null) return;
  const cine = S.cam === "cine", inside = inGut(t) && t > T_IN;
  if (cine) { const [z, r] = dreadPunch(t); if (z > 1e-4) { cam.fov = FOV0 * (1 - z); cam.updateProjectionMatrix(); } else if (cam.fov !== FOV0) { cam.fov = FOV0; cam.updateProjectionMatrix(); } if (Math.abs(r) > 1e-4) cam.rotateZ(r * S.hand); }
  if (cine && SHOTS_MODE === "story" && t > T_BURST && t < T_SNAP - 0.1) {   // storyboard: the chase is handheld too (the operator runs with her), easing out as she is pulled under the lip
    const pn = clamp(0.5 * (P.fear || 0) + 0.5 * (P.flail || 0), 0.3, 1), a = 0.006 * pn * S.hand * sm(T_BURST, T_BURST + 0.3, t) * (1 - sm(T_LUNGE, T_POV, t));
    cam.rotateX(a * (Math.sin(t * 2.3) + 0.5 * Math.sin(t * 5.1 + 0.7) + 0.3 * Math.sin(t * 11.9 + 1.9)));
    cam.rotateY(a * 0.9 * (Math.sin(t * 1.7 + 1.1) + 0.5 * Math.sin(t * 4.4 + 2.2) + 0.3 * Math.sin(t * 13.1 + 0.5)));
  }
  const ff = cine && inside && SHOTS_MODE === "story" && GUTCUT === "handheld" && t < T_BLACK, ffSh = ff ? curShot(t, P) : null;   // (round 15, "Cut: handheld": found footage)
  if (ff && !cutLocked(ffSh) && !ffSh[4]) {                                 // the operator is in there with her: every lens handheld, wider, rougher, and jolted by each blow
    const pn = clamp(0.4 * (P.fear || 0) + 0.3 * (P.flail || 0) + 0.3 * gulSq(t), 0.25, 1), a = (0.012 + 0.016 * pn) * S.hand;
    let jo = 0; for (const [t0] of DREAD_PUNCH) { const u = t - t0; if (u > 0 && u < 0.6) jo += Math.exp(-u * 9) * Math.sin(u * 38); }
    cam.rotateX(a * (Math.sin(t * 2.1) + 0.6 * Math.sin(t * 5.3 + 1.1) + 0.35 * Math.sin(t * 12.7 + 0.4)) + 0.05 * jo * S.hand);
    cam.rotateY(a * 0.9 * (Math.sin(t * 1.5 + 2.0) + 0.55 * Math.sin(t * 4.1 + 0.3) + 0.3 * Math.sin(t * 13.9 + 1.7)) + 0.03 * jo * S.hand);
    cam.rotateZ(a * 0.6 * (Math.sin(t * 0.9 + 0.5) + 0.4 * Math.sin(t * 3.3 + 2.4)));
  } else if (inside && (orbit.follow || (cine && !(SHOTS_MODE === "story" && STORY_LOCKED.has(curShot(t, P)[0]))))) {   // handheld, breathing (not on the storyboard's locked-off lenses): the operator is in there with her
    const pn = clamp(0.4 * (P.fear || 0) + 0.3 * (P.flail || 0) + 0.3 * gulSq(t), 0, 1), a = (0.004 + 0.007 * pn) * S.hand * (1 - 0.7 * chokeHush(t));
    cam.rotateX(a * (Math.sin(t * 1.9) + 0.45 * Math.sin(t * 4.3 + 1.1) + 0.25 * Math.sin(t * 9.7 + 0.4) * pn));
    cam.rotateY(a * 0.8 * (Math.sin(t * 1.3 + 2.0) + 0.5 * Math.sin(t * 3.7 + 0.3) + 0.25 * Math.sin(t * 11.3 + 1.7) * pn));
  }
}
/* her lamp's stutter: now and then the lamp sputters -- a quick dip (~40 ms down) that eases back up over ~0.2 s, never a hard on/off
   flip (0.09 s on/off slots strobed at 30 fps). In 0.3 s slots, each sputters with a chance that climbs with how bad it is; a dip goes
   to 0.25..0.5 of full (a third as deep under reduced motion). Pure in scene time. */
function lampStutter(t) {
  const bad = clamp(0.03 + 0.12 * gulSq(t) + 0.25 * sm(T_SLAM - 0.1, T_SLAM + 0.3, t) * (1 - sm(T_SLAM + 0.9, T_SLAM + 1.5, t)) + 0.2 * chokeSt(t) + 0.15 * sm(T_SPHINCTER, T_FALL, t), 0, 0.5);
  const SL = 0.3, s0 = Math.floor(t / SL); let k = 1;
  for (let sl = s0 - 1; sl <= s0; sl++) { if (hash(sl, 733) >= 1.3 * bad) continue;
    const t0 = sl * SL + 0.1 * hash(sl, 735), len = 0.2 + 0.1 * hash(sl, 736), u = (t - t0) / len; if (u <= 0 || u >= 1) continue;
    const e = u < 0.2 ? sst(u / 0.2) : 1 - sst((u - 0.2) / 0.8), depth = (0.5 + 0.25 * hash(sl, 734)) * (reduceMotion ? 0.35 : 1);
    k = Math.min(k, 1 - depth * e); }
  return k;
}
function dreadLight(t) {
  if (!inGut(t)) return;
  const b = beastBeat(t).pulse, tube = t > T_GULP - 0.2 && t < T_FALL + 0.3, close = tube ? Math.max(0.75 * gulSq(t), chokeSt(t)) : 0;
  fleshU.uBeat.value = Math.max(fleshU.uBeat.value, 0.85 * b);                                               // the veins throb with its heart
  fleshU.uHunger.value = Math.max(fleshU.uHunger.value, 0.4 + 0.3 * b);
  const lamp = tube ? lampStutter(t) : 1;
  gutLight.intensity *= (1 + 0.16 * b) * (1 - 0.55 * close) * lamp;                                          // the light dies as the ring closes
  gutLight2.intensity *= 1 + 0.2 * b;
  if (herLamp.visible) herLamp.userData.lens.material.color.multiplyScalar(0.35 + 0.65 * lamp);   // (the lens dims with it)
}
/* the earlier victims: [pocket, depth into its sac (0 mouth .. 1 bottom), spin, what] */
const DREAD_REM = [[0, 0.8, 0.6, "strap"], [1, 0.85, 2.1, "compass"], [3, 0.75, 4.0, "boot"]];
const dreadRemains = (() => {
  const g = new THREE.Group(), lo = MAW_LO, wet = (c, sh = 60) => new THREE.MeshPhongMaterial({ color: c, specular: 0x6a5a48, shininess: sh });
  const leather = wet(0x24180f, 30), brass = wet(0x4a3a1c, 70), glass = wet(0x7a8a70, 120), slime = new THREE.MeshPhongMaterial({ color: 0x6a5a30, specular: 0x907860, shininess: 90, transparent: true, opacity: 0.55 });
  const items = DREAD_REM.map(([pk, f, spin, what]) => {
    const o = new THREE.Group();
    if (what === "compass") {   // a brass field compass, lid torn off, the glass cracked under a film of slime
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.014, lo ? 8 : 18), brass); c.position.y = 0.007; o.add(c);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(0.025, lo ? 8 : 18), glass); gl.rotation.x = -Math.PI / 2; gl.position.y = 0.0145; o.add(gl);
      const nd = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.002, 0.036), wet(0x7a2018)); nd.position.y = 0.016; nd.rotation.y = 0.7; o.add(nd);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0022, 4, lo ? 6 : 10), brass); ring.position.set(0, 0.007, 0.036); o.add(ring);
      const film = new THREE.Mesh(new THREE.CircleGeometry(0.045, lo ? 6 : 12), slime); film.rotation.x = -Math.PI / 2; film.position.y = 0.0165; film.scale.set(1, 0.7, 1); o.add(film);
    } else if (what === "boot") {   // an old laced boot on its side, half sunk in the lining
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.13, lo ? 7 : 14), leather); sh.rotation.z = Math.PI / 2; sh.position.set(0.0, 0.035, 0); o.add(sh);
      const ft = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.17), leather); ft.position.set(-0.075, 0.03, 0.05); o.add(ft);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.038, lo ? 6 : 10, lo ? 4 : 8), leather); toe.scale.set(1, 0.8, 1); toe.position.set(-0.075, 0.03, 0.13); o.add(toe);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.07, 0.2), wet(0x1e1610, 20)); sole.position.set(-0.115, 0.03, 0.06); o.add(sole);
      o.position.y = -0.012;
    } else {                        // a torn pack strap with its buckle, frayed at the end
      const n = lo ? 5 : 9; for (let i = 0; i < n; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.004, 0.034), leather); s.position.set(0.012 * Math.sin(i * 1.3), 0.003, i * 0.032 - 0.13); s.rotation.y = 0.18 * Math.sin(i * 0.9); o.add(s); }
      const bk = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.003, 4, lo ? 4 : 8), brass); bk.rotation.x = Math.PI / 2; bk.scale.set(1, 1.3, 1); bk.position.set(0, 0.005, -0.15); o.add(bk);
      for (let i = 0; i < 4; i++) { const fr = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, 0.025 + 0.012 * hash(i, 741)), leather); fr.position.set(-0.012 + 0.008 * i, 0.003, 0.15 + 0.01 * hash(i, 742)); fr.rotation.y = 0.3 * (hash(i, 743) - 0.5); o.add(fr); }
    }
    o.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = !lo; } });
    o.userData = { pk, f, spin, vi: -1, rest: gulPocketPt(pk, f) }; g.add(o); return o; });
  g.visible = false; scene.add(g); return { g, items };
})();
const _drN = new V(), _drQ = new THREE.Quaternion(), _drQ2 = new THREE.Quaternion(), _drY = new V(0, 1, 0);
function dreadRemainsAt(t) {
  const on = gullet.visible && escapeAt === null && t > T_SNAP; dreadRemains.g.visible = on; if (!on) return;
  const WS = gulWall.WS, n = gulWall.nF;
  for (const o of dreadRemains.items) { const u = o.userData;
    // (fix18: the wall vertex from the rest wall, not from the wall as it was on the first frame shown: the same spot however the film is played or sought)
    if (u.vi < 0) { let bd = 1e9; const B = FIX18 ? gulWall.base : WS; for (let i = 0; i < n; i++) { const d = (B[i * 3] - u.rest.x) ** 2 + (B[i * 3 + 1] - u.rest.y) ** 2 + (B[i * 3 + 2] - u.rest.z) ** 2; if (d < bd) { bd = d; u.vi = i; } } if (bd > 0.25) { u.vi = -1; o.visible = false; continue; } }
    const i = u.vi; o.visible = true; o.position.set(WS[i * 3], WS[i * 3 + 1], WS[i * 3 + 2]);
    const c = gulletCurve.getPointAt(clamp(GUL_POCKETS[u.pk][0] / GUL_LEN, 0, 1)); _drN.copy(c).sub(o.position); const l = _drN.length(); if (l < 1e-4) continue; _drN.divideScalar(l);   // lying on the wall: its up toward the tube's axis
    o.position.addScaledVector(_drN, 0.004);
    _drQ.setFromUnitVectors(_drY, _drN); _drQ2.setFromAxisAngle(_drY, u.spin); o.quaternion.copy(_drQ).multiply(_drQ2);
  }
}
