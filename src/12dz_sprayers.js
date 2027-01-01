/* ---------- round 18 (session "acid18"): the sprayers, the stomach from her landing to the dark ----------
   Toggle SPRAY_ON (01_core; localStorage `snaptrap-sprayers` = "on" (default) | "off" = v40.2 exactly: nothing here is built or drawn,
   sprayFrame returns at once, the timeline has no T_SPRAY beat); page button "Sprayers", a reload. Where the rising acid comes from:
   - the tentacles (12c) drool: from the lowest point of each one's free span (or its tip when it is free) slow ropy strands stretch down,
     neck, and break, the lower half falling away; now and then a free tip swells (12c tnRadii: sprTipSwell) and spits an arc of acid that
     lands on the wall or the pool near her and runs down;
   - three mouthed spewers (SPW): thick stalks out of the upper wall, ending in a puckered, ringed, wet lip round a dark throat. Each uncoils
     out of the wall, rears back as a swallow-bulge runs up its stalk, the lips part and it spews a heavy gush of murky olive bile onto her
     head, shoulders, back or arms (never her front: they hang behind and above her, SPR_PART), dribbles, and later sinks back;
   - small puckered nozzles and glistening nodules in the wall (NZ), seeded, clustered and uneven: some dormant, most lazy, two over-eager.
     Each swells and squirts a short arc onto the wall below or dribbles; everything that lands on the wall runs down it as a rivulet that
     rides the wall (stoWallAt each frame) into the pool;
   - her coat (SPRU, read by 08's wear shader): every gush that lands leaves a slick olive sheen on all of her alike (whole-body, uniform),
     fresh runs sliding down after each hit. Wetness only: nothing is damaged.
   Everything drawn is connected (tubes: streams, ropes, runs; a short-lived crown of sheets where a gush lands; a faint steam): no droplet
   clouds, no flashes. Pure in t (and in this frame's walls, her proxy and the tentacles as drawn): a seek draws the same frame.
   The schedule (SPR_*) is in scene time from the stomach's anchors (T_SPRAY, T_CLENCH, T_FLOOD, T_RISE, T_SUB). sprayFrame(t, xr) runs in
   17_game after boldStoFrame. Debug: window.__spr. */
const SPR_PS1 = LOOK.ps1, SPR_Y = new V(0, 1, 0);
const sprAt = (a, s, u) => new V().addScaledVector(away, a).addScaledVector(side, s).add(new V(0, u, 0)).normalize();   // a direction from STO in the stomach's frame
/* ---- the schedule ---- */
// each spewer: its root (direction from STO), stalk length cap, girth, side lean of where it hangs over her (+side), when it is out
// [t0 out .. t1 back in], its gushes [t bulge starts, t lips part, flow s, her part]
// [.., fake]: a fake-out: the lips dilate and a swell starts up the stalk, stalls and sinks back, the mouth closes (no gush). Every time is
// relative to the stomach's anchors (T_SPRAY, T_CLENCH, T_FLOOD, T_RISE): nothing absolute.
const T_EVC = T_CLENCH - 1.77;   // (r18d batch 5: "The everter (close)" starts here: the 1.75 s SPRAY_X gains under SPW_EVC, just before "The walls close in" (T_CLENCH - 0.02))
const SPW = !SPRAY_ON ? [] : [
  { key: "S1", dir: sprAt(0.42, -0.3, 0.9), len: 1.75, r0: SPR_PS1 ? 0.1 : 0.098, lean: -0.16, out: [T_SPRAY - 0.35, T_SUB - 0.3],
    gush: [[T_SPRAY + 1.45, T_SPRAY + 2.0, 0, "head", 1], [T_SPRAY + 2.4, T_SPRAY + 2.85, 0, "head", 1], [T_SPRAY + 3.2, T_SPRAY + 3.95, 1.05, "head"],
      ...(SPW_EVC ? [[T_EVC + 0.1, T_EVC + 0.9, 0.7, "head"]] : []),   // (r18d batch 5: its own close-up, "The everter (close)": lips roll out, the throat pushes, the gush)
      [tsto(T_CLENCH, 1.25), tsto(T_CLENCH, 1.25) + 0.55, 0.7, "shoulderR"], [T_RISE + 0.15, T_RISE + 0.65, 0.75, "head"]] },
  { key: "S2", dir: sprAt(0.55, 0.62, 0.75), len: 1.6, r0: SPR_PS1 ? 0.088 : 0.086, lean: 0.18, out: [T_SPRAY + 2.0, T_SUB - 0.1],
    gush: [[T_SPRAY + 3.25, T_SPRAY + 3.7, 0, "back", 1], [T_SPRAY + 4.7, T_SPRAY + 5.15, 0.75, "back"], [tsto(T_FLOOD, 0.35), tsto(T_FLOOD, 0.35) + 0.5, 0.7, "armL"], [T_RISE + 1.25, T_RISE + 1.7, 0.6, "shoulderL"]] },
  { key: "S3", dir: SPW_EVX ? sprAt(-0.17, 0.98, 0.55) : sprAt(0.95, -0.55, 0.6),   // (round 19 evx: its root round to the right (+100 deg, between S2 and tentacle B): it grew from S1's side and hung under it)
    len: 1.55, r0: SPR_PS1 ? 0.08 : 0.078, lean: -0.08, out: [tsto(T_CLENCH, 0.3), T_SUB + 0.2],
    gush: [[tsto(T_CLENCH, 1.25), tsto(T_CLENCH, 1.25) + 0.42, 0, "back", 1], [tsto(T_CLENCH, 1.9), tsto(T_CLENCH, 1.9) + 0.5, 0.65, "back"], [T_RISE + 0.7, T_RISE + 1.15, 0.7, "armR"]] },
].concat(SPHD ? [   // round 18c (12dy, not classic): the fourth, hung from the roof right over her: it spews straight down onto her head and back
  { key: "S4", over: true, dir: sprAt(-0.45, 0.03, 1.0), len: 0.6, r0: SPR_PS1 ? 0.1 : 0.098, lean: 0, out: [T_SPRAY - 0.7, T_SUB - 0.2],
    gush: [[T_SPRAY + 0.15, T_SPRAY + 1.0, 0, "head", 1], [T_SPRAY + 5.2, T_SPRAY + 5.85, 0.8, "head"], [T_RISE + 0.25, T_RISE + 0.95, 0.62, "back"]] }] : []);   // (its first real one in its own shot, "It hangs over her (side)" T_SPRAY + 5.5)
/* unevenness (round 18b): each real gush its own volume (thickness) and length, and some sputter first (2-3 weak spurts in the last moments
   before it: the first one always, after its fake-outs). Tuple [tb, tg, flow, part, fake, volume, spurts]. Pure: hashed from the schedule. */
SPW.forEach((S, si) => S.gush.forEach((g, k) => { if (g[4]) return; const h1 = hash(si * 11 + k, 41), h2 = hash(si * 11 + k, 42), first = si === 0 && k === 2;
  g[4] = 0; g[2] *= 0.88 + 0.3 * h1; g[5] = 0.8 + 0.45 * h2; g[6] = first ? 3 : hash(si * 11 + k, 43) > 0.45 ? 2 : 0; }));
/* round 19 (acid18, EVS_ON): the everter sequence's own (its beats in s from T_EVS0; the block at the end): A's fake-out as it rears; A (S1)
   and B (S2) onto the wall beside her (it splashes onto her); then S4's deluge. Added after the unevenness, so the others keep theirs */
const EVS = { unroll: 0.4, face: 4.0, come: 5.2, wall: 6.9, slump: 7.1, rear: 8.3, fake: 9.7, bIn: 10.6, brush: 12.2, bOut: 14.2, aSpew: 15.0, bSpew: 16.3, s4: 16.0, deluge: 17.4 };
if (EVS_ON) { const Q = (u) => T_EVS0 + u, add = (key, g) => { const S = SPW.find((s) => s.key === key); if (S) { S.gush.push(g); S.gush.sort((a, b) => a[0] - b[0]); } };
  add("S1", [Q(EVS.fake - 0.7), Q(EVS.fake), 0, "head", 1]); add("S1", [Q(EVS.aSpew - 1.0), Q(EVS.aSpew), 1.15, "armL", 0, 1.4, 2]);   // (A's lands square on her: her left arm and shoulder, her forearms up over her face)
  add("S2", [Q(EVS.bSpew - 0.9), Q(EVS.bSpew), 0.85, "@B", 0, 1.05, 0]); add("S4", [Q(EVS.deluge - 1.0), Q(EVS.deluge), 1.7, "back", 0, 1.9, 0]); }
/* round 18c (12dy): each spewer's head and its cycle. Its events (the gushes and fake-outs) in its own cycle time c (12dy: 0-2 idle, 2-3.9
   wind-up, 3.9-5.1 spew, 5.1-6 recover): a real gush winds up over W s (its own: 0.9-1.6 s, never into the one before) to the moment its
   lips part (tg = c 3.9), spews for its flow, recovers 0.9 s; a fake-out winds up part way (c 2 .. 2.6) and sinks back. Between them it
   idles (c swinging 0.35-1.55, its own period and phase: no two in step). Pure in t. */
const TAU_ = Math.PI * 2, S0_ = 3.9;
if (SPHD) SPW.forEach((S, si) => { S.head = SPW_HEAD === "mix" ? (S.over ? "sphincter" : "everter") : SPW_HEAD;
  const h = (k) => hash(si * 17 + k, 4242); S.idP = 3.2 + 2.4 * h(0); S.idPh = TAU_ * h(1); let prev = -1e9;
  S.ev = S.gush.map((g, k) => { const [tb, tg, fl, , fake] = g, W = fake ? Math.max(0.45, tg - tb + 0.2) : Math.max(tg - tb, 0.9 + 0.7 * h(10 + k)), ws = Math.max(tg - W, prev);
    const e = fake ? { ws, tg, we: tg + 0.6, fake: 1 } : { ws, tg, te: tg + Math.max(0.3, fl), we: tg + Math.max(0.3, fl) + 0.9, fake: 0 }; prev = e.we; return e; }); });
function sphC(S, t) {
  const cid = (tt) => 0.95 + 0.6 * Math.sin(TAU_ * tt / S.idP + S.idPh), E = S.ev;
  let k = 0; while (k < E.length && E[k].we <= t) k++;
  const e = E[k];
  if (e && t >= e.ws) { if (e.fake) return 2 + 0.6 * Math.sin(Math.PI * clamp((t - e.ws) / (e.we - e.ws), 0, 1));
    return t < e.tg ? 2 + 1.9 * (t - e.ws) / Math.max(1e-3, e.tg - e.ws) : t < e.te ? S0_ + 1.2 * (t - e.tg) / (e.te - e.tg) : 5.1 + 0.9 * (t - e.te) / 0.9; }
  const p = k > 0 ? E[k - 1] : null, t0 = p ? p.we : -1e9, t1 = e ? e.ws : 1e9, gap = t1 - t0;
  const v0 = p ? (p.fake ? 2 : 0) : cid(t), bi = Math.min(0.6, gap / 2), bo = Math.min(0.4, gap / 2);
  const wi = p ? sst((t - t0) / bi) : 1, wo = e ? sst((t - (t1 - bo)) / bo) : 0;
  return lerp(lerp(v0, cid(t), wi), 2, wo);
}
const SPR_SPURT = [0.36, 0.22, 0.11];   // (the spurts, s before the gush)
const SPR_HITS = SPW.flatMap((S) => S.gush.filter((g) => !g[4]).map((g) => [g[1] + 0.16, g[2], S.key, g[3]])).sort((a, b) => a[0] - b[0]);   // [t it lands on her, flow, spewer, part]
const SPR_FAKES = SPW.flatMap((S) => S.gush.filter((g) => g[4]).map((g) => [g[0], g[1], S.key])).sort((a, b) => a[0] - b[0]);   // [swell starts, mouth dilates most, spewer]
/* how coated she is (0..1, whole body, uniform) and how fresh the runs are: pure in t */
function sprCoat(t) {
  if (!SPRAY_ON || t < T_FALL) return [0, 0];
  let c = 0.1 * sm(T_SPLASH, T_SPRAY, t) + 0.08 * sm(T_SPRAY, T_RISE, t), run = 0;   // (drool, splashes and the nozzles' spray: a light film from the start)
  for (const [th, fl] of SPR_HITS) { if (t < th) continue; const a = sm(th, th + 0.35 + 0.4 * fl, t); c += (1 - c) * 0.36 * a; run = Math.max(run, sm(th, th + 0.12, t) * Math.exp(-(t - th) / 1.6)); }
  return [clamp(c, 0, 1), run];
}
/* ---- nozzles and nodules in the wall: seeded, clustered, uneven ---- */
const NZ = (() => {
  if (!SPRAY_ON) return [];
  const r = rnd(18018), out = [], N = SPR_PS1 ? 12 : 19, avoid = Object.values(TN_DIR).concat(SPW.map((S) => S.dir), SPW_EVX ? [sprAt(0.95, -0.55, 0.6)] : []);   // (evx: and S3's old root, so the nozzles are where they were)
  const ok = (d) => d.y > -0.32 && d.y < 0.78 && avoid.every((a) => a.dot(d) < 0.93);
  const C = [];                                                               // cluster centres: three clumps and loners, unevenly
  while (C.length < 4) { const d = sprAt(r() * 2 - 1, r() * 2 - 1, -0.15 + 0.8 * r()); if (ok(d) && C.every((c) => c.dot(d) < 0.8)) C.push(d); }
  const per = [7, 4, 3, 2]; let guard = 0;
  for (let ci = 0; ci < C.length && out.length < N; ci++) for (let k = 0; k < per[ci] && guard++ < 2000;) {
    const sp = ci < 3 ? 0.1 + 0.22 * r() : 0.5, d = C[ci].clone().add(new V(r() - 0.5, (r() - 0.5) * 0.7, r() - 0.5).multiplyScalar(2 * sp)).normalize();
    if (!ok(d) || out.some((n) => n.dir.dot(d) > 0.996)) continue;
    out.push({ dir: d, sz: 0.55 + 1.15 * Math.pow(r(), 1.6), pucker: r() < 0.62, seed: r() * 1000 }); k++;
  }
  while (out.length < N && guard++ < 4000) { const d = sprAt(r() * 2 - 1, r() * 2 - 1, -0.2 + 0.9 * r()); if (ok(d) && out.every((n) => n.dir.dot(d) < 0.99)) out.push({ dir: d, sz: 0.55 + 1.1 * r(), pucker: r() < 0.6, seed: r() * 1000 }); }
  // temperaments: dormant (it only pulses), lazy (every 4-9 s), over-eager (every 1.1-1.9 s: two of them); when each wakes
  const eager = [3, 11 % out.length];
  out.forEach((n, i) => { const h = hash(i, 707), h2 = hash(i, 708);
    n.kind = eager.includes(i) ? "eager" : h < 0.26 ? "dormant" : "lazy";
    n.per = n.kind === "eager" ? 1.1 + 0.8 * h2 : 4 + 5 * h2; n.wake = n.kind === "eager" ? T_SPRAY - 1.5 + 3 * h : h2 < 0.35 ? T_SPLASH + 0.8 + 2 * h : h2 < 0.7 ? T_SPRAY + 0.5 * h : tsto(T_CLENCH, 0.3 * h);
    n.fires = []; if (n.kind !== "dormant") { let tk = n.wake + n.per * hash(i, 709);
      for (let k = 0; tk < T_SUB + 1 && k < 60; k++) { const q = hash(i * 31 + k, 710); n.fires.push([tk, n.pucker && q < 0.6 ? "squirt" : "dribble", 0.6 + 0.6 * hash(i * 31 + k, 711)]);
        tk += n.per * (0.55 + 0.9 * hash(i * 31 + k, 712)) * (tk > T_CLENCH ? 0.75 : 1); } } });   // (after the clench they work harder)
  return out;
})();
/* the tentacles' spits: from a free tip, in its wind-up before a reach (it rears back, holds, swells and spits) and after a lash */
const SPR_SPIT = !SPRAY_ON ? [] : (() => { const L = [];
  for (const k in TN_ACT) { const A = TN_ACT[k];
    for (const [, t0, , again] of A.grabs) if (!again && t0 < 1e8) L.push([t0 - TN_REACH * 0.62, k]);
    for (const [t0, dur] of A.lashes) L.push([t0 + dur * TN_SLOW * 0.42, k]); }
  return L.filter((s) => s[0] > T_SPLASH + 0.3 && s[0] < T_SUB).sort((a, b) => a[0] - b[0]); })();
const SPR_SPIT_DUR = 0.42;   // the swell before a spit
/* (12c tnRadii) how much a tentacle's tip is swollen at t (0..1): it swells over SPR_SPIT_DUR and spits */
function sprTipSwell(key, t) { if (!SPRAY_ON) return 0; let v = 0; for (const [ts, k] of SPR_SPIT) if (k === key && t > ts - SPR_SPIT_DUR && t < ts + 0.2) v = Math.max(v, t < ts ? sst((t - ts + SPR_SPIT_DUR) / SPR_SPIT_DUR) : 1 - sst((t - ts) / 0.2)); return v; }
/* ---- the sound: cues for 17_game's CUES list (03: spew, hiss, squirt, gurgle) ---- */
const SPR_CUES = !SPRAY_ON ? [] : [
  ...SPW.flatMap((S) => S.gush.flatMap(([tb, tg, fl, , fake]) => fake ? [[tb + 0.1, "gurgle"], [tg - 0.25, "squelch", 0.6]] : [[tb + 0.1, "gurgle"], ...SPR_SPURT.slice(0, S.gush.find((q) => q[1] === tg)[6]).map((o) => [tg - o, "squirt", 0.4]), [tg - 0.14, "squelch", 1], [tg - 0.02, "spew", fl], [tg + 0.18, "hiss", 0.9], [tg + 0.7, "hiss", 0.5]])),
  ...SPW.map((S) => [S.out[0] + 0.2, "slither", 0.9]),
  ...SPR_SPIT.flatMap(([ts]) => [[ts, "squirt", 0.7], [ts + 0.3, "hiss", 0.45]]),
  ...NZ.flatMap((n, i) => n.fires.filter((f, k) => f[1] === "squirt" && (n.kind !== "eager" || k % 3 === 0)).map((f) => [f[0], "squirt", 0.25 + 0.15 * n.sz])),
].filter((c) => c[0] > T_FALL && c[0] < T_SUB + 0.3);

/* ---- what is drawn ---- */
const SPR_MAT = SPHD ? SPHD.acidTube : SPR_PS1 ? new THREE.MeshLambertMaterial({ color: 0x150d06, emissive: 0x0a0602 })   // (ps1: browner, little green: the gels made the olive lime)
  : new THREE.MeshPhongMaterial({ color: 0x1f170a, emissive: 0x080602, specular: 0xa89070, shininess: 80, transparent: true, opacity: 0.92 });   // (dark: her lamp is right by it, and lit it tan; it reads by its gloss)   // murky olive-brown, glossy: the b16s acid
SPR_MAT.depthWrite = true;
/* its gloss and the nodules': the highlight kept olive-brown whatever colour of light makes it (the VHS style's green gel turned it lime) */
const SPR_GLINT = (sh, sp = "0.95, 0.76, 0.5", df = "1.0, 0.8, 0.52", k = "0.7") => { if (!sh.fragmentShader.includes("#include <aomap_fragment>") || !sh.fragmentShader.includes("directSpecular")) return;
  sh.fragmentShader = sh.fragmentShader.replace("#include <aomap_fragment>", "reflectedLight.directSpecular = vec3(dot(reflectedLight.directSpecular, vec3(0.34))) * vec3(" + sp + ");\n  reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, vec3(dot(reflectedLight.directDiffuse, vec3(0.34))) * vec3(" + df + "), " + k + ");\n#include <aomap_fragment>"); };
const SPR_THROAT = SPR_PS1 ? new THREE.MeshLambertMaterial({ color: 0x1a0406, emissive: 0x050001, side: THREE.DoubleSide }) : new THREE.MeshPhongMaterial({ color: 0x1c0507, emissive: 0x040001, specular: 0x4a3030, shininess: 40, side: THREE.DoubleSide });
const SPR_NZM = SPR_PS1 ? new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c0203 }) : new THREE.MeshPhongMaterial({ vertexColors: true, emissive: 0x080102, specular: 0x6a4a40, shininess: 60 });
const SPR_NDM = SPR_PS1 ? new THREE.MeshLambertMaterial({ color: 0x4a3c16, emissive: 0x100c03 }) : new THREE.MeshPhongMaterial({ color: 0x423412, emissive: 0x0c0902, specular: 0xd8c890, shininess: 110, transparent: true, opacity: 0.88 });
const sprGroup = new THREE.Group(); sprGroup.visible = false; if (SPRAY_ON) scene.add(sprGroup);
/* a tube mesh with room for np rings of ns sides (positions, normals, uvs written per frame; unused rings collapse onto the last) */
function sprTubeMesh(np, ns, mat) {
  const nv = np * (ns + 1), g = new THREE.BufferGeometry(), idx = [];
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
  if (mat.vertexColors) g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(nv * 3).fill(0.3), 3));
  for (let j = 0; j < np - 1; j++) for (let a = 0; a < ns; a++) { const p = j * (ns + 1) + a, q = p + ns + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }   // (outward: (p+1 - p) x (q - p) is the ring's radial)
  g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.userData.np = np; m.userData.ns = ns; sprGroup.add(m); return m;
}
const _sCol = [0, 0, 0], _sp0 = new V(), _sp1 = new V(), _sp2 = new V(), _sp3 = new V(), _spT = new V(), _spN = new V(), _prB = new V(), _prQ = new THREE.Quaternion(), _prM = new THREE.Matrix4(), _spS = new V();
/* write a tube through C (n points, xyz) with radii Rr (and an optional per-ring radial profile fn(j, a) -> scale, and sign -1 for a surface seen from inside) */
function sprWriteTube(mesh, C, Rr, n, vScale, prof, inward, colf) {   // (colf(j, th, nx, ny, nz, out3): a per-vertex colour, for a vertex-coloured mesh)
  const g = mesh.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, np = mesh.userData.np, ns = mesh.userData.ns, CA = colf && g.attributes.color ? g.attributes.color.array : null;
  n = Math.min(n, np); if (n < 2) { mesh.visible = false; return; }
  let px = 0, py = 1, pz = 0, len = 0;
  for (let j = 0; j < np; j++) {
    const jj = Math.min(j, n - 1), o = jj * 3, a = Math.max(0, jj - 1) * 3, b = Math.min(n - 1, jj + 1) * 3;
    let tx = C[b] - C[a], ty = C[b + 1] - C[a + 1], tz = C[b + 2] - C[a + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    if (j === 0) { if (Math.abs(ty) > 0.9) { px = 1; py = 0; pz = 0; } else { px = 0; py = 1; pz = 0; } }
    const d = px * tx + py * ty + pz * tz; px -= d * tx; py -= d * ty; pz -= d * tz; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;   // (transported: no twist)
    const bx = ty * pz - tz * py, by = tz * px - tx * pz, bz = tx * py - ty * px;
    if (j > 0 && j < n) len += Math.hypot(C[o] - C[o - 3], C[o + 1] - C[o - 2], C[o + 2] - C[o - 1]);
    const r = j < n ? Rr[jj] : 0;
    for (let q = 0; q <= ns; q++) { const th = q / ns * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), k = prof ? prof(jj, th) : 1, v = (j * (ns + 1) + q) * 3;
      const nx = px * c + bx * s, ny = py * c + by * s, nz = pz * c + bz * s;
      P[v] = C[o] + nx * r * k; P[v + 1] = C[o + 1] + ny * r * k; P[v + 2] = C[o + 2] + nz * r * k;
      const sg = inward && inward(jj) ? -1 : 1; N[v] = nx * sg; N[v + 1] = ny * sg; N[v + 2] = nz * sg;
      const w = (j * (ns + 1) + q) * 2; U[w] = q / ns; U[w + 1] = len * vScale;
      if (CA) { colf(jj, th, nx, ny, nz, _sCol); CA[v] = _sCol[0]; CA[v + 1] = _sCol[1]; CA[v + 2] = _sCol[2]; } }
  }
  g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.attributes.uv.needsUpdate = true; if (CA) g.attributes.color.needsUpdate = true; mesh.visible = true;
}
// the acid's tubes: streams (gushes, spits, squirts), ropes (drool) and runs (down the wall) share a pool
const SPR_NP = SPR_PS1 ? 12 : 22, SPR_NS = SPR_PS1 ? 4 : 14, SPR_POOLN = SPR_PS1 ? 30 : 52;
const sprPool = Array.from({ length: SPRAY_ON ? SPR_POOLN : 0 }, () => sprTubeMesh(SPR_NP, SPR_NS, SPR_MAT));
let sprUsed = 0;
const SPR_C = new Float32Array(SPR_NP * 3), SPR_R = new Float32Array(SPR_NP);
function sprEmit(n, vS = 4, prof) { if (sprUsed >= sprPool.length || n < 2) return; const m = sprPool[sprUsed++]; sprWriteTube(m, SPR_C, SPR_R, n, vS, prof); }
/* (r18d batch 6, mix) her runs in their own see-through, soft-edged film (12dy acidFilm), so they read as liquid on her, not straps */
const sprFilmPool = Array.from({ length: SPRAY_ON && SPHD ? 12 : 0 }, () => sprTubeMesh(SPR_NP, SPR_NS, SPHD.acidFilm));
let sprFilmUsed = 0;
function sprEmitFilm(n, vS) { if (!sprFilmPool.length) return sprEmit(n, vS); if (sprFilmUsed >= sprFilmPool.length || n < 2) return; sprWriteTube(sprFilmPool[sprFilmUsed++], SPR_C, SPR_R, n, vS); }
// the spewers: the stalk and the lip's crest (their own skin: vertex colours written per frame, bruised maroon and purple, sickly pale where
// it stretches, dark veins that swell with each pulse, the murky acid showing through a swallow-bulge; a wet sheen and a warm rim that pulls
// its silhouette off the dark roof), and the throat inside (dark)
const SPW_NC = SPR_PS1 ? 18 : 52, SPW_NS = SPR_PS1 ? 8 : 36, SPW_LIP = SPR_PS1 ? 4 : 9;   // (detailed: fine enough that its close lens shows no facets)
const SPW_MAT = SPR_PS1 ? new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x070103 })
  : new THREE.MeshPhongMaterial({ vertexColors: true, emissive: 0x050102, specular: 0x8c6e6e, shininess: 64 });   // (slick: a strong wet highlight)
const SPW_RIM = (sh) => { if (!sh.fragmentShader.includes("#include <aomap_fragment>") || !sh.fragmentShader.includes("vViewPosition")) return;
  sh.fragmentShader = sh.fragmentShader.replace("#include <aomap_fragment>", "{ float sfr = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); totalEmissiveRadiance += vec3(0.5, 0.2, 0.13) * pow(sfr, 2.6) * 0.6 * vColor; }\n#include <aomap_fragment>"); };
const spwMeshes = SPW.map(() => ({ stalk: sprTubeMesh(SPW_NC + SPW_LIP, SPW_NS, SPW_MAT), throat: sprTubeMesh(6, SPW_NS, SPR_THROAT) }));
/* round 18c (12dy): the heads, one per spewer: full detail on S1 (its close lens, "It toys with her") and S4 (over her); lighter on S2, S3
   (only wide); ps1 lighter still. Fixed per spewer (no detail popping mid-shot) */
const SPW_LABQ = !!SPHD && SPHD.LAB && !SPR_PS1 && !PHONE.on;   // (fix18 r21, spwlab; not on phone: +1.5 ms there, +3.8 in "The second one (close)": S2 and S3 fill 85-100% of the frame in "The second one (close)" and "Spat back (her face)": full columns, as S1; ps1 keeps its own)
const SPW_H = SPHD ? SPW.map((S, i) => { const sp = SPHD.mk(S.head, 3 + i * 7, (S.key === "S1" || S.over || SPW_LABQ ? 1 : 0.55) * (SPR_PS1 ? 0.42 : 1), SPW_NC); sprGroup.add(sp.g, sp.w); SPHD.hide(sp);
  if (S.over) sp.mat.emissive.setRGB(0.032, 0.006, 0.009);   // (S4 hangs in the dark of the roof: a faint warm glow of its own so its hood reads)
  return sp; }) : null;
// nozzles (a puckered rim round a dark hole, lathed) and nodules (glistening blisters), instanced on the wall
const nzGeo = (() => { const pr = [[0.001, -0.006], [0.004, 0.002], [0.007, 0.009], [0.0105, 0.0125], [0.0145, 0.011], [0.019, 0.006], [0.023, 0.0015], [0.026, -0.004]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pr, SPR_PS1 ? 6 : 12), pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const rr = Math.hypot(pos.getX(i), pos.getZ(i)), dk = 1 - sm(0.003, 0.012, rr); col[i * 3] = lerp(0.42, 0.05, dk); col[i * 3 + 1] = lerp(0.13, 0.015, dk); col[i * 3 + 2] = lerp(0.12, 0.02, dk); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g; })();
const nzMesh = SPRAY_ON ? new THREE.InstancedMesh(nzGeo, SPR_NZM, NZ.length) : null, ndMesh = SPRAY_ON ? new THREE.InstancedMesh(new THREE.SphereGeometry(1, SPR_PS1 ? 6 : 12, SPR_PS1 ? 4 : 8), SPR_NDM, NZ.length) : null;
if (nzMesh) for (const m of [nzMesh, ndMesh]) { m.frustumCulled = false; sprGroup.add(m); }
// the crown where a gush lands: short sheets thrown out round the hit, drooping as they fall; and a faint steam off it
const SPL_N = SPR_PS1 ? 30 : 60, splMesh = SPRAY_ON ? new THREE.InstancedMesh((() => { const g = new THREE.ConeGeometry(1, 1, SPR_PS1 ? 4 : 6, 1, true); g.translate(0, 0.5, 0); return g; })(), SPR_MAT, SPL_N) : null;
if (splMesh) { splMesh.frustumCulled = false; sprGroup.add(splMesh); }
const STM_N = SPR_PS1 ? 12 : 22, stmGeo = new THREE.BufferGeometry(); stmGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(STM_N * 3).fill(PARK_Y), 3)); stmGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(STM_N * 3), 3));
const sprSteam = new THREE.Points(stmGeo, new THREE.PointsMaterial({ map: gfSoftTex, size: SPR_PS1 ? 0.34 : 0.3, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
sprSteam.frustumCulled = false; sprSteam.visible = false; sprSteam.renderOrder = 4; sprSteam.material.userData.noPs1 = true; if (SPRAY_ON) noOutline.add(sprSteam);
/* the acid's body (round 18b): viscous, not watery. Thicker reads darker (its core, facing the lens), the edges lighter where you see
   through it; pale foamy flecks carried along it at the turbulent bits (noise in its own uv, flowing with time). Phong only (ps1: Lambert). */
const SPR_FLUID = (sh) => { if (!sh.fragmentShader.includes("#include <aomap_fragment>") || !sh.fragmentShader.includes("vViewPosition") || !sh.vertexShader.includes("#include <uv_vertex>")) return;
  sh.uniforms.uSprCoat = SPRU.uSprCoat;
  sh.vertexShader = "varying vec2 vSprUv;\n" + sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n  vSprUv = uv;");
  sh.fragmentShader = "varying vec2 vSprUv;\nuniform vec4 uSprCoat;\nfloat sprH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat sprN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sprH(i), sprH(i + vec2(1.0, 0.0)), f.x), mix(sprH(i + vec2(0.0, 1.0)), sprH(i + vec2(1.0, 1.0)), f.x), f.y); }\n" + sh.fragmentShader.replace("#include <aomap_fragment>",
    "float sfz = abs(dot(normalize(normal), normalize(vViewPosition)));\n  float score = mix(1.45, 0.62, sfz * sfz);\n  reflectedLight.directDiffuse *= score; reflectedLight.indirectDiffuse *= score;\n" +
    "  float sfn = sprN(vec2(vSprUv.x * 6.0, vSprUv.y * 11.0 - uSprCoat.z * 5.0)) * 0.65 + sprN(vec2(vSprUv.x * 13.0 + 3.0, vSprUv.y * 23.0 - uSprCoat.z * 9.0)) * 0.35;\n  float sfoam = smoothstep(0.66, 0.8, sfn) * (0.4 + 0.6 * sfz);\n" +
    "  reflectedLight.directDiffuse += vec3(0.5, 0.42, 0.3) * sfoam * 0.35; totalEmissiveRadiance += vec3(0.07, 0.055, 0.035) * sfoam;\n#include <aomap_fragment>"); };
/* ps1 (Lambert, lit per vertex): her lamp right over it blew the dark acid out to ochre; its light soft-clipped and kept murky olive-brown */
const SPR_PS1CLIP = (sh) => { if (!sh.fragmentShader.includes("#include <aomap_fragment>") || sh.fragmentShader.includes("directSpecular")) return;
  sh.fragmentShader = sh.fragmentShader.replace("#include <aomap_fragment>", "{ vec3 sdd = vec3(dot(reflectedLight.directDiffuse, vec3(0.34))) * vec3(0.95, 0.8, 0.5); reflectedLight.directDiffuse = 0.09 * sdd / (0.09 + sdd); }\n#include <aomap_fragment>"); };
if (SPRAY_ON) { if (!SPHD) chainShader(SPR_MAT, "sprfluid", (sh) => { SPR_GLINT(sh); SPR_FLUID(sh); SPR_PS1CLIP(sh); }); chainShader(SPR_NDM, "sprglint", SPR_GLINT); chainShader(SPW_MAT, "sprrim", (sh) => { SPR_GLINT(sh, "0.85, 0.6, 0.55", "1.0, 0.62, 0.66", "0.18"); SPW_RIM(sh); });   /* (its gloss warm and fleshy, never yellow-green) */ [SPR_MAT, SPR_THROAT, SPR_NZM, SPR_NDM, SPW_MAT, ...(SPHD ? SPHD.MATS : [])].forEach((m) => { if (typeof xrHook === "function") xrHook(m); }); }   // (the X-ray's section cuts them with the wall)

/* ---- geometry helpers ---- */
const _prW = new V(), _swn = new V(), _swd = new V();
/* the wall at direction d (unit, from STO) as the flesh is this frame, and its inward normal */
function sprWall(d, t, out, nrm) { stoWallAt(d, t, out); if (nrm) { stoWallNormal(d, t, nrm); if (nrm.dot(_swd.copy(STO).sub(out)) < 0) nrm.negate(); nrm.normalize(); } return out; }
/* her part's point facing p (on the proxy capsule's surface toward p) */
function sprHerPt(part, from, out) {
  if (part[0] === "@") return evsWallPt(part, out);   // (round 19, EVS_ON: the wall beside her)
  const ids = { head: ["head"], shoulderR: ["upperArmR", "chestR"], shoulderL: ["upperArmL", "chestL"], back: ["chestL", "chestR", "neck"], armL: ["upperArmL", "foreArmL"], armR: ["upperArmR", "foreArmR"] }[part] || ["head"];
  let best = 1e9; const q = _sp3;
  for (const nm of ids) { const i = BP.part.indexOf(nm); if (i < 0) continue; const o = i * 3, ax = BP.a[o], ay = BP.a[o + 1], az = BP.a[o + 2], bx = BP.b[o] - ax, by = BP.b[o + 1] - ay, bz = BP.b[o + 2] - az, l2 = bx * bx + by * by + bz * bz || 1;
    const f = part === "shoulderR" || part === "shoulderL" ? (nm.startsWith("upper") ? 0.1 : 0.85) : part.startsWith("arm") ? 0.5 : 0.5;
    q.set(ax + bx * f, ay + by * f, az + bz * f); const d = q.distanceTo(from); if (d < best) { best = d; out.copy(q).addScaledVector(_spS.copy(from).sub(q).normalize(), BP.r[i]); } }
  if (best > 1e8) out.copy(char.position).add(new V(0, 0.6, 0));
  return out;
}
/* her facing (horizontal): from her head to her muzzle */
function sprHerFront(out) { const h = BP.part.indexOf("head"), m = BP.part.indexOf("muzzle"); if (h < 0 || m < 0) return out.copy(side);
  out.set(BP.b[m * 3] - BP.a[h * 3], 0, BP.b[m * 3 + 2] - BP.a[h * 3 + 2]); if (out.lengthSq() < 1e-6) out.copy(side); return out.normalize(); }
/* round 18c (12dy): her torso's facing (horizontal, across her chest; signed by her face), mostly: a flinch of her head on a hit no longer
   flings the spewers round with it */
const _bfA = new V();
function sprBodyFront(out) { sprHerFront(out); const l = BP.part.indexOf("chestL"), r = BP.part.indexOf("chestR"); if (l < 0 || r < 0) return out;
  _bfA.set(BP.a[r * 3] + BP.b[r * 3] - BP.a[l * 3] - BP.b[l * 3], 0, BP.a[r * 3 + 2] + BP.b[r * 3 + 2] - BP.a[l * 3 + 2] - BP.b[l * 3 + 2]); if (_bfA.lengthSq() < 1e-6) return out;
  _bfA.set(-_bfA.z, 0, _bfA.x).normalize(); if (_bfA.dot(out) < 0) _bfA.negate(); return out.lerp(_bfA, 0.8).normalize(); }
/* is p clear inside the chamber (m in from the wall)? keeps it so */
function sprInside(p, t, m) { _sp2.copy(p).sub(STO); const l = _sp2.length() || 1e-6; _sp2.multiplyScalar(1 / l); sprWall(_sp2, t, _prW); const w = _prW.distanceTo(STO) - m; if (l > w) p.copy(STO).addScaledVector(_sp2, Math.max(0.1, w)); return p; }
const sprLensK = (x, y, z) => sm(0.16, 0.38, hyp3(x - cam.position.x, y - cam.position.y, z - cam.position.z));   // (thin to nothing at the lens: no blob over the frame)

/* ---- a run down the wall: from direction d0, started at ts, its head moving down at sp rad/s for dur s of flow; flow env by emission time ---- */
const _rv = new V(), _rvh = new V(), _rvp = new V(), _rvn = new V();
function sprRun(d0, ts, t, flow, rr, seed, py) {
  const age = t - ts; if (age <= 0) return;
  const sp = 0.26 + 0.14 * hash(seed, 1), life = flow + 2.2;   // (rad/s down the wall; it thins and is gone 2.2 s after the flow stops)
  if (age > life + 1.2) return;
  const phi0 = Math.asin(clamp(d0.y, -1, 1)); _rvh.set(d0.x, 0, d0.z); if (_rvh.lengthSq() < 1e-6) _rvh.copy(away); _rvh.normalize();
  const head = Math.min(age * sp * (1 - 0.25 * sm(0, 2.5, age)), phi0 + 1.2), tail = Math.max(0, (age - flow) * sp * 0.8);
  let n = 0;
  for (let j = 0; j < SPR_NP; j++) { const sg = lerp(tail, head, j / (SPR_NP - 1)), phi = phi0 - sg, mw = 0.07 * Math.sin(sg * 6 + seed) * sm(0, 0.3, sg);
    _rv.copy(_rvh).applyAxisAngle(SPR_Y, mw).multiplyScalar(Math.cos(phi)).setY(Math.sin(phi)).normalize();
    sprWall(_rv, t, _rvp, _rvn); if (_rvp.y < py - 0.01) break;
    const te = age - sg / sp, env = te < 0 ? 0 : sm(0, 0.12, te) * (1 - sm(flow, flow + 1.6, te)) * (0.75 + 0.25 * Math.sin(sg * 23 + seed));   // (what came out at that moment: the flow's own swell, then thinning)
    const r = rr * (0.35 + 0.65 * env) * (j === SPR_NP - 1 || sg >= head - 1e-4 ? 0.85 : 1) * (age > flow + 2.2 ? 1 - sm(flow + 2.2, flow + 3.4, age) : 1);
    if (r < 0.0012) { if (n) break; else continue; }
    const o = n * 3; SPR_C[o] = _rvp.x + _rvn.x * r * 0.45; SPR_C[o + 1] = _rvp.y + _rvn.y * r * 0.45; SPR_C[o + 2] = _rvp.z + _rvn.z * r * 0.45; SPR_R[n] = r * sprLensK(SPR_C[o], SPR_C[o + 1], SPR_C[o + 2]); n++; }
  if (n >= 2) { SPR_R[n - 1] *= 0.5; sprEmit(n, 3); }
}
/* ---- a ballistic arc from p0 with velocity v (gravity g), emitted from ts for flow s; it stops where it meets the wall, the pool or her;
   returns the hit [kind 0 none / 1 wall / 2 pool / 3 her, x, y, z, time of flight] (from the path, whatever is drawn) ---- */
const _ba = new V(), _bd = new V(), _bw = new V(), SPR_HIT = [0, 0, 0, 0, 0];
function sprArcHit(p0, v, t, py, maxT, herToo) {
  SPR_HIT[0] = 0; const steps = 18;
  for (let i = 1; i <= steps; i++) { const tau = maxT * i / steps; _ba.set(p0.x + v.x * tau, p0.y + v.y * tau - 4.9 * tau * tau, p0.z + v.z * tau);
    if (_ba.y < py) { SPR_HIT[0] = 2; } else if (herToo && BP.t !== null && bodySD(_ba.x, _ba.y, _ba.z) < 0) { SPR_HIT[0] = 3; }
    else { _bd.copy(_ba).sub(STO); const l = _bd.length() || 1; _bd.multiplyScalar(1 / l); sprWall(_bd, t, _bw); if (l > _bw.distanceTo(STO) - 0.005) SPR_HIT[0] = 1; }
    if (SPR_HIT[0]) { SPR_HIT[1] = _ba.x; SPR_HIT[2] = _ba.y; SPR_HIT[3] = _ba.z; SPR_HIT[4] = tau; return SPR_HIT; } }
  SPR_HIT[4] = maxT; return SPR_HIT;
}
function sprArc(p0, v, ts, t, flow, rr, tf, seed) {
  const age = t - ts; if (age <= 0 || age > flow + tf + 0.05) return;
  let n = 0; const t0 = Math.max(0, age - flow), t1 = Math.min(tf, age);   // flight times on show: emitted between ts and ts + flow
  for (let j = 0; j < SPR_NP; j++) { const tau = lerp(t0, t1, j / (SPR_NP - 1)), te = age - tau, env = sm(0, 0.06, te) * (1 - sm(flow * 0.6, flow, te));
    const x = p0.x + v.x * tau, y = p0.y + v.y * tau - 4.9 * tau * tau, z = p0.z + v.z * tau, r = rr * (0.3 + 0.7 * env) * (0.85 + 0.25 * Math.sin(tau * 40 + seed + age * 9)) * sprLensK(x, y, z);
    const o = n * 3; SPR_C[o] = x; SPR_C[o + 1] = y; SPR_C[o + 2] = z; SPR_R[n] = r; n++; }
  if (n >= 2) { SPR_R[0] *= 0.7; SPR_R[n - 1] *= 0.6; sprEmit(n, 4); }
}
/* ---- a ropy strand hanging from p: it stretches down over a cycle, necks, and breaks; the lower half falls away; pure in its cycle ---- */
function sprDrool(p, t, per, seed, rr, py, len0) {
  const ph = ((t / per + hash(seed, 3)) % 1 + 1) % 1, cyc = Math.floor(t / per + hash(seed, 3)), L = len0 * (0.7 + 0.6 * hash(seed * 7 + cyc, 4));
  const grow = ph < 0.72 ? sst(ph / 0.72) : 1, brk = ph < 0.72 ? 0 : (ph - 0.72) / 0.28, fall = brk * per * 0.28;
  const len = Math.min(L * (0.15 + 0.85 * grow), Math.max(0.01, p.y - py - 0.004));
  const sx = 0.03 * afbm(t * 0.6, seed), sz = 0.03 * afbm(t * 0.55, seed + 9);   // (a slow sway, more at the bottom)
  // the upper part: from p down to the neck (it snaps back up a little when it breaks)
  const up = brk > 0 ? len * (0.55 - 0.25 * sm(0, 0.4, brk)) : len, nU = Math.max(3, Math.round(SPR_NP * 0.6));
  let n = 0;
  for (let j = 0; j < nU; j++) { const f = j / (nU - 1), y = p.y - up * f, s2 = f * f, o = n * 3;
    SPR_C[o] = p.x + sx * s2; SPR_C[o + 1] = y; SPR_C[o + 2] = p.z + sz * s2;
    const neck = brk > 0 ? lerp(1, 0.18, sm(0.6, 1, f)) : 1 - 0.5 * sm(0.45, 0.75, f) * sm(0.4, 0.72, ph) + 0.6 * sm(0.82, 1, f) * (1 - sm(0.4, 0.72, ph) * 0.4);   // (a bead at the end that necks off)
    SPR_R[n] = rr * neck * lerp(1, 0.55, f) * sprLensK(SPR_C[o], y, SPR_C[o + 2]); n++; }
  if (n >= 2) sprEmit(n, 6);
  if (brk > 0 && brk < 1) {                                                   // the broken lower half falling, a stretched bead
    const y0 = p.y - len * 0.6 - 4.9 * fall * fall, seg = len * 0.45 * (1 - 0.5 * brk); if (y0 - seg < py) return;
    n = 0; for (let j = 0; j < 6; j++) { const f = j / 5, o = n * 3; SPR_C[o] = p.x + sx; SPR_C[o + 1] = y0 - seg * f; SPR_C[o + 2] = p.z + sz; SPR_R[n] = rr * (0.35 + 0.9 * sm(0.5, 1, f)) * Math.sin(Math.PI * clamp(f * 0.95 + 0.05, 0, 1)) * sprLensK(SPR_C[o], SPR_C[o + 1], SPR_C[o + 2]); n++; }
    sprEmit(n, 6);
  }
}

/* ---- the spewers ---- */
const _sR = new V(), _sN = new V(), _sH = new V(), _sD = new V(), _sTg = new V(), _sF = new V(), _sW = new V(), _sA = new V(), _sB = new V(), _sC = new V(), _sE = new V();
const SPW_PC = new Float32Array((SPW_NC + SPW_LIP) * 3), SPW_PR = new Float32Array(SPW_NC + SPW_LIP), SPW_TC = new Float32Array(6 * 3), SPW_TR = new Float32Array(6);
const SPW_ST = SPW.map(() => ({ M: new V(), D: new V(), H: new V(), open: 0, tg: new V(), on: false, ri: 0.03 }));   // this frame's mouth (for the gush)
/* where spewer S stands at t: 0 sunk .. 1 out (uncoiled); the gush in progress */
function spwOut(S, t) { return sst((t - S.out[0]) / (SPW_EVX && SPHD ? 2.2 : 1.6)) * (1 - sst((t - S.out[1]) / 1.4)); }   // (round 19 evx: it uncoils over 2.2 s: qa19 #10, its tip crossed 1.4 m in 0.25 s)
/* (round 20, for wear20: where each pouring stream comes down, to ring the pool's surface) -> [{ key, x, z (where its runoff meets the pool,
   world), y (the pool's level), hitY (the height it strikes at), flow (now, 0..~1.9), t0 (its gush time), part }], one per spewer pouring
   at t. Reads her body proxy as it stands this frame (call it after the frame's pose); the schedule itself is pure */
const _sLR = new V(), _sLP = new V();
function spwLandings(t, out = []) { out.length = 0; if (!SPRAY_ON) return out; if (char.visible) updateBodyProxy();
  SPW.forEach((S) => { const ph = spwPhase(S, t), g = ph[4] >= 0 ? S.gush[ph[4]] : null; if (!g || g[4] || !(ph[2] > 0.01) || !(g[2] > 0)) return;
    sprWall(S.dir, t, _sLR); sprHerPt(g[3], _sLR, _sLP); out.push({ key: S.key, x: _sLP.x, z: _sLP.z, y: poolYAt(t), hitY: _sLP.y, flow: ph[2] * g[2], t0: g[1], part: g[3] }); });
  return out; }
/* (round 21, for spew21) each spewer's mouth as drawn this frame: { key, p (world, its lips' centre), d (unit axis, the way it pours),
   r (its inner radius, m), open (0..1), flow (its gush envelope now x the gush's flow, 0 when not pouring), on (visible) }. Valid after
   this frame's sprayFrame; copies, so safe to keep */
function spwMouth(i, t) { const S = SPW[i], st = SPW_ST[i]; if (!S || !st) return null; const ph = spwPhase(S, t), g = ph[4] >= 0 ? S.gush[ph[4]] : null;
  return { key: S.key, p: st.M.clone(), d: st.D.clone(), r: st.ri, open: st.open, flow: g && !g[4] ? ph[2] * g[2] : 0, on: st.on }; }
function spwPhase(S, t) {   // -> [bulge position 0..1 (or -1), pre (rear back), gush envelope, open, which gush, taunt, retreat]
  let bulge = -1, pre = 0, gsh = 0, open = 0, gi = -1, busy = 0, ret = 0;
  S.gush.forEach(([tb, tg, fl, , fake], i) => {
    if (fake) {                                                                // the swell starts up, stalls, sinks back; the lips dilate and close
      if (t > tb && t < tg + 0.6) bulge = t < tg ? 0.5 * sst((t - tb) / (tg - tb)) : 0.5 * (1 - sst((t - tg) / 0.6)) - 0.08 * sst((t - tg) / 0.6);
      pre = Math.max(pre, 0.6 * sst((t - tb + 0.2) / 0.5) * (1 - sst((t - tg - 0.2) / 0.5)));
      open = Math.max(open, 0.55 * sst((t - tg + 0.35) / 0.3) * (1 - sst((t - tg - 0.05) / 0.4)));
      if (t > tb - 0.4 && t < tg + 0.8 && gi < 0) gi = i; busy = Math.max(busy, sst((t - tb + 0.4) / 0.4) * (1 - sst((t - tg - 0.4) / 0.4)) * 0.5);
      return; }
    if (t > tb - 0.4 && t < tg + fl + 2.2) gi = i;
    for (let q = 0; q < (S.gush[i][6] || 0); q++) { const a = t - tg + SPR_SPURT[q]; if (a > -0.06 && a < 0.14) open = Math.max(open, 0.42 * sst((a + 0.06) / 0.05) * (1 - sst((a - 0.03) / 0.1))); }
    if (t > tb && t < tg) bulge = sst((t - tb) / (tg - tb)) * 1.05;
    pre = Math.max(pre, sst((t - tb + 0.2) / 0.5) * (1 - sst((t - tg + 0.05) / 0.12)));
    if (t > tg - 0.1) { const a = t - tg; gsh = Math.max(gsh, sst((a + 0.1) / 0.14) * (1 - sst((a - fl) / 0.5)));
      open = Math.max(open, sst((a + 0.15) / 0.2) * (1 - sst((a - fl - 0.6) / 0.9))); }
    busy = Math.max(busy, sst((t - tb + 0.3) / 0.3) * (1 - sst((t - tg - fl - 0.3) / 0.5)));
    // after it has spewed it lingers close, then slowly pulls back and half coils, until it comes in again for the next
    const nx = S.gush.find((g) => g[0] > tg + fl), tn = nx ? nx[0] : S.out[1];
    ret = Math.max(ret, sst((t - tg - fl - 0.9) / 1.4) * (1 - sst((t - tn + 1.6) / 1.2)));
  });
  return [bulge, pre, gsh, open, gi, 1 - busy, ret];
}
const _sE1 = new V(), _sE2 = new V(), SPW_BASE = new Float32Array(SPW_NC + SPW_LIP), SPW_BG = new Float32Array(SPW_NC + SPW_LIP), SPW_PU = new Float32Array(SPW_NC + SPW_LIP);
const TAU = Math.PI * 2;
/* r18d batch 7 (the user: "too much tentacle spazzing around her"): SPW_CALM (mix; localStorage snaptrap-spwcalm=off for v40.35's
   motion): the idle sway runs on a slower clock (x0.55) and a little smaller, heavier; the lunge and its draw-back keep their own times;
   and spwKeepOff's push eases in and out (spwEase) rather than snapping from frame to frame */
const SPW_CALM = !!SPHD && (() => { try { return localStorage.getItem("snaptrap-spwcalm") !== "off"; } catch (e) { return true; } })();
/* r18d batch 7 (the user: "do the spewers not look a bit worse than your preview?"): SPW_LIT (mix; snaptrap-spwlit=off for v40.35's
   look): the heads get light of their own, as the concept's stomach-lit mode: a warm key on the lens side of the head nearest the lens
   (spwKeyL), a dim warm light on the wall behind it (spwWallL: the wall where they hang reads, not black), and a stronger rim (12dy uRimK) */
const SPW_LIT = !!SPHD && (() => { try { return localStorage.getItem("snaptrap-spwlit") !== "off"; } catch (e) { return true; } })();
const spwKeyL = SPW_LIT ? new THREE.PointLight(0xffe0c8, 0, 1.7, 1.5) : null, spwWallL = SPW_LIT ? new THREE.PointLight(0xd8705a, 0, 1.6, 1.3) : null;
if (spwKeyL) { scene.add(spwKeyL, spwWallL); SPHD.U.uRimK.value = 2.2; }
const _kH = new V(), _kC = new V(), _kW = new V();
/* r18d batch 9 (the parent: "the wall behind the heads: a local lighten, only near the head that's lit, so the bulb reads in silhouette
   like the concept"): a soft warm glow on the stomach wall (07a's stomachMat) round the point behind the lit head, seen past it from the
   lens. Chained onto the material's own hooks (07_maw's chainShader: fleshify, then PS1's snap) with its own program key; SPW_LIT only,
   so classic and spwlit=off build the very same program as before. The glow lifts the wall's own colour (its folds and veins show) */
const SPW_EVK = (t) => sm(T_EVC, T_EVC + 0.1, t) * (1 - sm(T_CLENCH - 0.15, T_CLENCH, t));   // (batch 9: the everter's close-up: its spit thicker and lit amber, SPW_LIT)
/* batch 11: the everter's rope, round: its own stream surface with 28 sides (12dy's has 16, or 11 on a far head), used in its close-up
   on the detailed models (SPW_LIT, not ps1); same material, same parent (hidden with the head) */
const SPW_ROPE = SPW_LIT && SPW_EVC && !SPR_PS1 && SPW_H && SPW_H[0] ? new SPHD.Surf(64, 28, SPHD.acidMat, SPW_H[0].w) : null;
if (SPW_ROPE) SPW_ROPE.hide(true);
const SPW_GLOW = SPW_LIT ? { p: { value: new V(0, PARK_Y, 0) }, c: { value: new THREE.Vector4(1.0, 0.8, 0.6, 0) }, k: { value: 5 }, dk: { value: 0 } } : null;
if (SPW_GLOW) {
  const ob = Object.getOwnPropertyDescriptor(stomachMat, "onBeforeCompile"), ok = Object.getOwnPropertyDescriptor(stomachMat, "customProgramCacheKey");
  const glow = (sh) => { sh.uniforms.uSgP = SPW_GLOW.p; sh.uniforms.uSgC = SPW_GLOW.c; sh.uniforms.uSgK = SPW_GLOW.k;
    sh.fragmentShader = "uniform vec3 uSgP; uniform vec4 uSgC; uniform float uSgK;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n{ vec3 sgD = vFlW - uSgP; totalEmissiveRadiance += diffuseColor.rgb * uSgC.rgb * (uSgC.a * exp(-dot(sgD, sgD) * uSgK)); }");
    if (SPHD && SPHD.LAB) { sh.uniforms.uSgDk = SPW_GLOW.dk; sh.fragmentShader = "uniform float uSgDk;\n" + sh.fragmentShader.replace("#include <aomap_fragment>", "{ vec3 sgE = vFlW - uSgP; float sgK = 1.0 - uSgDk * exp(-dot(sgE, sgE) * uSgK * 0.7); reflectedLight.directDiffuse *= sgK; reflectedLight.indirectDiffuse *= sgK; reflectedLight.directSpecular *= sgK; }\n#include <aomap_fragment>"); } };   // (fix18 r21, spwlab: the reverse: a dark patch behind the lit head, the lab's figure on a dark ground)
  Object.defineProperty(stomachMat, "onBeforeCompile", { configurable: true, get: () => { const f = ob.get.call(stomachMat); return (sh, r) => { f(sh, r); glow(sh); }; }, set: (f) => ob.set.call(stomachMat, f) });
  Object.defineProperty(stomachMat, "customProgramCacheKey", { configurable: true, get: () => { const f = ok.get.call(stomachMat); return () => f() + "|spwglow" + (SPHD && SPHD.LAB ? "dk" : ""); }, set: (f) => ok.set.call(stomachMat, f) });
}
function spwLights(t) {
  if (!spwKeyL) return;
  if (SPW_EVC) SPHD.U.uAcidK.value = SPW_EVK(t) * 1.3; let best = -1, bd = 1e9;
  cam.getWorldDirection(_kC); let dist = 0;   // (the head the lens is on: nearest the middle of the frame, and near)
  for (let i = 0; i < SPW.length; i++) { const st = SPW_ST[i]; if (!st.on) continue; _kH.copy(st.H).sub(cam.position); const d = _kH.length(), ca = _kH.dot(_kC) / Math.max(d, 1e-4); if (ca < 0.5) continue;
    const sc = d * (1 + 4 * (1 - ca)); if (sc < bd) { bd = sc; best = i; dist = d; } }
  const on = best < 0 ? 0 : 1 - sm(1.6, 2.6, dist); spwKeyL.intensity = 2.6 * on; spwWallL.intensity = 2.6 * on; if (SPW_GLOW) { const og = best < 0 ? 0 : 1 - sm(2.4, 3.6, dist), gs = 1 + 0.45 * sm(1.3, 2.6, dist); SPW_GLOW.c.value.w = 14 * og; SPW_GLOW.k.value = 5 / (gs * gs); }   // (batch 10: a far head (67.03, ~2 m) keeps its glow, a little larger)
  if (on <= 0 && !(SPW_GLOW && SPW_GLOW.c.value.w > 0)) return;
  const st = SPW_ST[best]; _kH.copy(st.H).addScaledVector(st.D, 0.08 * (st.k || 1)); _kC.copy(cam.position).sub(_kH).normalize();
  spwKeyL.position.copy(_kH).addScaledVector(_kC, 0.38).add(new V(0, 0.28, 0)).addScaledVector(side, 0.12);
  if (t >= T_SURF - 0.1 && t < T_CLS0) spwKeyL.intensity *= 0.2 + 0.8 * sm(0.35, 0.9, spwKeyL.position.distanceTo(headW()));   // (batch 9: not on her face from a hand's width: at the surface it washed her face out white)
  _kW.copy(_kH).addScaledVector(_kC, -1.0).sub(STO).normalize(); sprWall(_kW, t, _kW);   // (the wall behind the head, seen past it from the lens)
  if (SPW_GLOW) SPW_GLOW.p.value.copy(_kW);
  spwWallL.position.copy(_kW).lerp(STO, 0.5 / Math.max(0.6, _kW.distanceTo(STO))).add(new V(0, 0.1, 0));
}
/* fix18 r21 (12dy SPW_LAB, the lab's look): the lab's lights on the head the lens is on. A warm-white key SPOT (the lab's lamp: 1.6 m off,
   from the stomach's middle and above, a fixed world direction, so a cut never swings it; its cone sized to the head, so her face stays out
   of it). spwKeyL stays as it was (it lights her too: her look unchanged); the lab's red rim is 12dy's shader rim, in the lab's red. The head is the largest on screen (>= 3% of frame
   height, full at 6%), kept for the whole shot; the light eases with that size, never steps. Ps1 and detailed both */
const SPW_LABL = !!spwKeyL && !!SPHD.LAB, spwLabK = SPW_LABL ? new THREE.SpotLight(0xffe8dc, 0, 5, 0.3, 0.7, 1.6) : null;
if (spwLabK) scene.add(spwLabK, spwLabK.target);
const _lb9A = new V(), _lb9B = new V(), SPW_LABS = { shot: null, i: -1, dir: new V(0, 1, 0) };
function spwLabSize(i) { const st = SPW_ST[i]; if (!st.on) return 0; _lb9A.copy(st.H).applyMatrix4(cam.matrixWorldInverse); if (_lb9A.z > -0.05) return 0;
  _lb9B.copy(st.H).project(cam); if (Math.abs(_lb9B.x) > 1.2 || Math.abs(_lb9B.y) > 1.2) return 0;
  return (0.1 * (st.k || 1)) / (-_lb9A.z * Math.tan(cam.fov * Math.PI / 360)); }   // (fraction of frame height: the head's ~0.2 m bulb over the frame's 2 tan(fov/2) d)
function spwLabLights(t) {
  let dk0 = 0; const gw0 = SPW_GLOW ? SPW_GLOW.c.value.w : 0, wl0 = spwWallL.intensity; if (SPW_GLOW) { dk0 = 0.7 * Math.min(1, gw0 / 14); SPW_GLOW.dk.value = 0; }   // (the wall behind the head darkened, not lit: spwLights placed it; no glow, its wall light down)
  let i = SPW_LABS.i; const sz = SPW.map((_, j) => spwLabSize(j));
  if (SPW_SHOT.name !== SPW_LABS.shot || i < 0 || sz[i] < 0.02) { SPW_LABS.shot = SPW_SHOT.name; i = -1; let b = 0.02; sz.forEach((v, j) => { if (v > b) { b = v; i = j; } }); SPW_LABS.i = i;
    if (i >= 0) { const H = SPW_ST[i].H; _lb9A.copy(STO).add(new V(0, 1.2, 0)).sub(H).normalize(); _lb9B.copy(cam.position).sub(H).normalize();   // (the lab's lamp: lens side and above; fixed for the shot, from its first frame)
      SPW_LABS.dir.copy(_lb9A).add(_lb9B).add(new V(0, 0.6, 0)).normalize(); } }
  if (i < 0) { spwLabK.intensity = 0; return; }
  const st = SPW_ST[i], k = st.k || 1, w = sm(0.03, 0.06, sz[i]), hw = headW();
  if (SPW_GLOW && dk0 > 0) { _lb9B.copy(SPW_GLOW.p.value).project(cam); const px = _lb9B.x, py = _lb9B.y; _lb9B.copy(hw).project(cam);   // (head shots only: not where the patch would sit behind her on screen, and only with the head large)
    const dsc = Math.hypot((px - _lb9B.x) * cam.aspect, py - _lb9B.y) * 0.5; const f = /her face/i.test(SPW_SHOT.name || "") ? 0 : sm(0.06, 0.125, sz[i]) * sm(0.3, 0.5, dsc); SPW_GLOW.dk.value = dk0 * f; SPW_GLOW.c.value.w = gw0 * (1 - f); spwWallL.intensity = wl0 * (1 - 0.7 * f); }   // (elsewhere the old glow and wall light, as they were)
  _lb9A.copy(SPW_LABS.dir);
  spwLabK.position.copy(st.H).addScaledVector(_lb9A, 1.6); spwLabK.target.position.copy(st.H); spwLabK.target.updateMatrixWorld();
  spwLabK.angle = Math.atan((0.24 * k) / 1.6) + 0.04;
  _lb9B.copy(hw).sub(spwLabK.position); const dh = _lb9B.length(), ang = Math.acos(Math.min(1, Math.max(-1, _lb9B.dot(_lb9A.clone().negate()) / Math.max(dh, 1e-4))));
  const face = dh < 2.1 ? sm(spwLabK.angle * 0.9, spwLabK.angle * 1.6, ang) : 1;   // (her face out of the cone: the key fades as the cone nears it)
  spwLabK.intensity = (LOOK.ps1 ? 3.0 : 5.5) * w * face;
}
/* fix18 r21 (the lab's motion; snaptrap-spwlabm, default on, off = v41.06): the lab's weave and bob on the head (spwFrame), and its
   speed capped at 1.0 m/s (spwHeadCap: the guard pushes jerked S2 and S4 up to ~3 m/s in a frame). Not in 110-113.8 (B's window);
   state per distinct time, a seek or a cut-sized gap resets it */
const SPW_LABM = !!SPHD && SPHD.LAB && (() => { try { return localStorage.getItem("snaptrap-spwlabm") !== "off"; } catch (e) { return true; } })();
const spwLabWin = (t) => 1 - sm(109.6, 110.0, t) * (1 - sm(113.8, 114.2, t));
const SPW_CAP = [];
const SPW_TCAP = [], _tcD = new V();
function spwTipCap(i, n, t, vmax) {   // (the drawn tip, after every guard: capped too; the correction blended down the stalk (s^2), so it bends, no kink)
  const o = (n - 1) * 3; _tcD.set(SPW_PC[o], SPW_PC[o + 1], SPW_PC[o + 2]); const v = _tcD.clone();
  spwHeadCap(16 + i, t, v, vmax); _tcD.subVectors(v, _tcD); if (_tcD.lengthSq() < 1e-12) return;
  for (let j = 0; j < n; j++) { const s = j / (n - 1), w = s * s; SPW_PC[j * 3] += _tcD.x * w; SPW_PC[j * 3 + 1] += _tcD.y * w; SPW_PC[j * 3 + 2] += _tcD.z * w; }
}
function spwHeadCap(i, t, v = _sH, vmax = 1.0) {
  const C = SPW_CAP[i] || (SPW_CAP[i] = { t: -1e9, p: new V(), t0: -1e9, p0: new V(), ok: false });
  if (t !== C.t) { C.t0 = C.t; C.p0.copy(C.p); C.ok0 = C.ok; C.t = t; }
  const dt = t - C.t0;
  if (C.ok0 && dt > 0 && dt <= 0.1 && spwLabWin(t) > 0.999) { const d = v.distanceTo(C.p0), mx = vmax * dt; if (d > mx) v.sub(C.p0).multiplyScalar(mx / d).add(C.p0); }
  C.p.copy(v); C.ok = true;
}
const SPW_TI = (t) => SPW_CALM ? t * 0.55 + 2.0 : t, SPW_IA = SPW_CALM ? 0.75 : 1;
const SPW_VE = [], SPW_VE0 = [], _veT = [], _veP = [];
function spwVEase(k, v, t, tau) {   // (a point eased over time, per slot; state per distinct time; a seek resets it)
  if (t !== _veT[k]) { SPW_VE0[k] = SPW_VE[k] ? SPW_VE[k].clone() : null; _veP[k] = _veT[k]; _veT[k] = t; }
  const dt = t - (_veP[k] ?? -1e9), p = SPW_VE0[k], o = SPW_VE[k] || (SPW_VE[k] = new V());
  if (!p || !(dt > 0 && dt < 0.2)) o.copy(v); else o.copy(p).lerp(v, 1 - Math.exp(-dt / tau));
  v.copy(o);
}
/* round 19 (evx): the everters' lanes [azimuth in the stomach's frame (away 0, side +90 deg), out from her head, up]: S1 back left, S2 right,
   S3 round further right; S4 (the sphincter head) keeps the roof over her. Each from its own side of the stomach: their stalks never cross */
const SPW_LANE = SPW_EVX ? { 0: [-40 * Math.PI / 180, 0.6, 0.42], 1: [45 * Math.PI / 180, 0.62, 0.34], 2: [100 * Math.PI / 180, 0.6, 0.3] } : {};
const _lnD = new V(), _lnP = new V(), _evE = new V();
/* round 19 (evx): the obstacles for spewer i this frame: the paths (stalk, head and proboscis: spwHeadRec) of those placed before it, and,
   for the everters, the sphincter head's column (from its root to where it hangs over her: it is placed last, so its nominal place) */
const SPW_IO = SPHD ? SPW.findIndex((S) => S.over) : -1, _obR = new V(), _obH = new V(), _obP = new V(), _obQ = new V(), SPW_OB = { n: 0, c: new Float32Array(3 * 2400), r: new Float32Array(2400) };
/* (round 19, evx: qa19 #7, sph18) the tentacles this frame as hard obstacles: their rings (12c runs before this), in groups with boxes */
const SPW_TG = { t: null, g: [] };
function spwTents(t) {
  if (SPW_TG.t === t) return SPW_TG.g; SPW_TG.t = t; const G = SPW_TG.g; G.length = 0;
  if (typeof tents === "undefined" || !tnGroup.visible) return G;
  for (const T of tents) { if (!T.mesh.visible) continue;
    for (const RG of [T.rings, T.mesh2 && T.mesh2.visible ? T.rings2 : null]) { if (!RG || !RG.n) continue; const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; let mr = 0;
      for (let w = 0; w < RG.n; w++) { for (let ax = 0; ax < 3; ax++) { const v = RG.c[w * 3 + ax]; if (v < b[ax]) b[ax] = v; if (v > b[ax + 3]) b[ax + 3] = v; } if (RG.r[w] > mr) mr = RG.r[w]; }
      for (let ax = 0; ax < 3; ax++) { b[ax] -= mr; b[ax + 3] += mr; } G.push({ c: RG.c, r: RG.r, n: RG.n, b }); } }
  return G;
}
function spwObstacles(i, t) {
  const O = SPW_OB; O.n = 0;
  for (let q = 0; q < i; q++) { const Pq = SPW_PATH[q]; if (!Pq || Pq.t !== t) continue; for (let w = 2; w < Pq.n && O.n < 600; w += 2) { O.c.set(Pq.c.subarray(w * 3, w * 3 + 3), O.n * 3); O.r[O.n++] = Pq.r[w]; } }
  if (SPW_IO >= 0 && i < SPW_IO && spwOut(SPW[SPW_IO], t) * evsOut(SPW_IO, t) > 0.01) { sprWall(SPW[SPW_IO].dir, t, _obR); sprBodyFront(_obP); _obH.copy(headW()).add(_obQ.set(0, 0.36, 0)).addScaledVector(_obP, 0.14);
    for (let w = 0; w <= 10 && O.n < 600; w++) { _obQ.copy(_obR).lerp(_obH, w / 10); O.c.set([_obQ.x, _obQ.y, _obQ.z], O.n * 3); O.r[O.n++] = 0.1; } }
  for (const G of spwTents(t)) for (let w = 0; w < G.n && O.n < 2400; w += 2) { O.c.set(G.c.subarray(w * 3, w * 3 + 3), O.n * 3); O.r[O.n++] = G.r[w] + 0.01; }   // (and the tentacles: hard)
  return O;
}
const SPW_CLR = 0.06;   // (the clearance kept between them, m)
function spwHeadPush(S, i, t, u) {   // (moves _sH: its head (the stalk's end and its sheath along _sD) clear of the obstacles; then inside the wall and its reach again)
  const O = spwObstacles(i, t); if (!O.n) return; const k = S.r0 * 0.6 * (0.3 + 0.7 * sst(u * 2.2)) / 0.043, hr = 0.075 * k, hl = 0.19 * k;
  for (let it = 0; it < 4; it++) { _obP.set(0, 0, 0); let hit = 0, mx = 0;
    for (let s = 0; s <= 2; s++) { _obQ.copy(_sH).addScaledVector(_sD, hl * s / 2);
      for (let w = 0; w < O.n; w++) { const dx = _obQ.x - O.c[w * 3], dy = _obQ.y - O.c[w * 3 + 1], dz = _obQ.z - O.c[w * 3 + 2], need = hr + O.r[w] + SPW_CLR, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= need * need) continue; const d = Math.sqrt(d2) || 1e-4, f = (need - d) / d; _obP.x += dx * f; _obP.y += dy * f; _obP.z += dz * f; hit++; if (need - d > mx) mx = need - d; } }
    if (!hit) break; const pl = _obP.length(); if (pl > mx) _obP.multiplyScalar(mx / pl); _sH.add(_obP);   // (summed, but never more than the deepest overlap) sprInside(_sH, t, 0.24);
    const reach = _sH.distanceTo(_sR), sL = S.len * evsLen(i, t); if (reach > sL) { _sC.copy(_sH).sub(_sR).normalize(); _sH.copy(_sR).addScaledVector(_sC, sL); } }
  _sD.copy(_sTg).sub(_sH).normalize();
}
/* (round 19, evx) after its head is drawn: its head (sheath, along its axis) and proboscis (12dy's centreline) join its path record, so those
   placed after it keep off them too */
/* (round 19, evx) the last word on its path: off everything placed before it (stalks, heads, proboscises), its sheath too (run on past the
   path's end along its axis). After the lens's clearance, which moves the stalks on their own */
const SPW_SD2 = new Float32Array((SPW_NC + SPW_LIP) * 3), SPW_SDM = new Float32Array(SPW_NC + SPW_LIP);
function spwSepFinal(i, n, t, headR, k, tentOnly) {
  const C = SPW_PC, D = SPW_SD2, m0 = SPW_CLR - 0.01;
  for (let it = 0; it < 4; it++) { D.fill(0, 0, n * 3); SPW_SDM.fill(0, 0, n); let any = false; const o1 = (n - 1) * 3;
    _obP.set(C[o1] - C[o1 - 6], C[o1 + 1] - C[o1 - 5], C[o1 + 2] - C[o1 - 4]).normalize();
    for (let j = 2; j <= n; j++) { let x, y, z, r;
      if (j < n) { const o = j * 3; x = C[o]; y = C[o + 1]; z = C[o + 2]; r = SPW_PR[j]; if (j >= n - 5) r = Math.max(r, headR * (0.6 + 0.4 * (j - n + 6) / 5)); }
      else { x = C[o1] + _obP.x * 0.12 * k; y = C[o1 + 1] + _obP.y * 0.12 * k; z = C[o1 + 2] + _obP.z * 0.12 * k; r = 0.075 * k; }   // (its sheath)
      for (const G of spwTents(t)) { const Q = G.c, b = G.b, mm = r + m0;   // (the tentacles: hard obstacles, sph18)
        if (x < b[0] - mm || x > b[3] + mm || y < b[1] - mm || y > b[4] + mm || z < b[2] - mm || z > b[5] + mm) continue;
        for (let w = 0; w < G.n; w++) { const dx = x - Q[w * 3], dy = y - Q[w * 3 + 1], dz = z - Q[w * 3 + 2], m = r + G.r[w] + m0; if (dx > m || dx < -m || dy > m || dy < -m || dz > m || dz < -m) continue;
          const dd = Math.hypot(dx, dy, dz); if (dd >= m || dd < 1e-5) continue; const f = (m - dd) / dd; any = true;
          if (j < n) { D[j * 3] += dx * f; D[j * 3 + 1] += dy * f; D[j * 3 + 2] += dz * f; if (m - dd > SPW_SDM[j]) SPW_SDM[j] = m - dd; }
          else for (let jj = Math.max(2, n - 8); jj < n; jj++) { const wgt = (jj - n + 9) / 8; D[jj * 3] += dx * f * wgt; D[jj * 3 + 1] += dy * f * wgt; D[jj * 3 + 2] += dz * f * wgt; if ((m - dd) * wgt > SPW_SDM[jj]) SPW_SDM[jj] = (m - dd) * wgt; } } }
      if (!tentOnly) for (let q = 0; q < i; q++) { const Pq = SPW_PATH[q]; if (!Pq || Pq.t !== t) continue; const Q = Pq.c, b = Pq.b, mm = r + m0;
        if (x < b[0] - mm || x > b[3] + mm || y < b[1] - mm || y > b[4] + mm || z < b[2] - mm || z > b[5] + mm) continue;
        for (let w = 0; w < Pq.n; w++) { const dx = x - Q[w * 3], dy = y - Q[w * 3 + 1], dz = z - Q[w * 3 + 2], m = r + Pq.r[w] + m0; if (dx > m || dx < -m || dy > m || dy < -m || dz > m || dz < -m) continue;
          const dd = Math.hypot(dx, dy, dz); if (dd >= m || dd < 1e-5) continue; const f = (m - dd) / dd; any = true;
          if (j < n) { D[j * 3] += dx * f; D[j * 3 + 1] += dy * f; D[j * 3 + 2] += dz * f; if (m - dd > SPW_SDM[j]) SPW_SDM[j] = m - dd; }
          else for (let jj = Math.max(2, n - 8); jj < n; jj++) { const wgt = (jj - n + 9) / 8; D[jj * 3] += dx * f * wgt; D[jj * 3 + 1] += dy * f * wgt; D[jj * 3 + 2] += dz * f * wgt; if ((m - dd) * wgt > SPW_SDM[jj]) SPW_SDM[jj] = (m - dd) * wgt; } } } }
    if (!any) break;
    for (let j = 2; j < n; j++) { const o = j * 3, l = Math.hypot(D[o], D[o + 1], D[o + 2]), mx = SPW_SDM[j]; if (l > mx && l > 0) { const f = mx / l; D[o] *= f; D[o + 1] *= f; D[o + 2] *= f; } }   // (summed over many points: never more than its deepest overlap)
    for (let j = 2; j < n; j++) { const o = j * 3, a = j > 2 ? 0.25 : 0, bb = j < n - 1 ? 0.25 : 0, c = 1 - a - bb;
      for (let ax = 0; ax < 3; ax++) C[o + ax] += 1.1 * (c * D[o + ax] + a * D[o - 3 + ax] + bb * (j < n - 1 ? D[o + 3 + ax] : 0)); } }
}
function spwHeadRec(i, t, sp, k) {
  const P = SPW_PATH[i]; if (!P || P.t !== t) return; const b = P.b, cap = P.r.length; let n = P.n; const g = sp.g.position;
  const push = (x, y, z, r) => { if (n >= cap) return; P.c[n * 3] = x; P.c[n * 3 + 1] = y; P.c[n * 3 + 2] = z; P.r[n++] = r; if (x - r < b[0]) b[0] = x - r; if (y - r < b[1]) b[1] = y - r; if (z - r < b[2]) b[2] = z - r; if (x + r > b[3]) b[3] = x + r; if (y + r > b[4]) b[4] = y + r; if (z + r > b[5]) b[5] = z + r; };
  for (let s = 0; s <= 4; s++) push(g.x + sp.F.T.x * 0.045 * s * k, g.y + sp.F.T.y * 0.045 * s * k, g.z + sp.F.T.z * 0.045 * s * k, 0.084 * k);
  if (sp.PNB > 1) for (let j = 0; j < sp.PNB; j += 3) { const c = sp.PC[j]; push(g.x + c.x * k, g.y + c.y * k, g.z + c.z * k, 0.046 * k); }
  push(sp.Mw.x, sp.Mw.y, sp.Mw.z, 0.052 * k); P.n = n;
}
function spwFrame(S, i, t, py) {
  const M = spwMeshes[i], st = SPW_ST[i], u = spwOut(S, t) * (1 - evbClear(t)) * evsOut(i, t); st.on = false;   // (evbClear: round 19, 12dx: they draw back into their walls from the thing in the pool)
  if (u < 0.01) { M.stalk.visible = M.throat.visible = false; if (SPHD) SPHD.hide(SPW_H[i]); return; }
  const [bulge, pre, gsh, open, gi, taunt, ret0] = spwPhase(S, t), ret = EVS_ON && i < 2 ? ret0 * (1 - evsHold(t)) : ret0, part = gi >= 0 ? S.gush[gi][3] : "head";
  sprWall(S.dir, t, _sR, _sN);
  // where it hangs: behind and above her part, leaning aside; aimed at it. Toying with her (taunt: no gush coming), its head weaves slowly
  // from side to side and bobs, its aim wandering over her, as if it is choosing where; after a gush it lingers, then pulls back (ret)
  if (SPHD) sprBodyFront(_sF); else sprHerFront(_sF); _sTg.copy(char.position).add(new V(0, 0.55, 0)); sprHerPt(part, _sE.copy(_sTg).addScaledVector(_sF, -0.6).add(new V(0, 0.8, 0)), _sTg);
  _sW.crossVectors(_sF, SPR_Y).normalize();
  const ti = SPW_TI(t), tw = taunt * (1 - 0.6 * ret) * SPW_IA, wv = 0.15 * Math.sin(ti * 0.85 + i * 2.1) + 0.06 * Math.sin(ti * 1.7 + i), bob = 0.05 * Math.sin(ti * 0.6 + i) + 0.03 * Math.sin(ti * 1.3 + 2 * i);
  if (S.over) _sH.copy(_sTg).add(new V(0, 0.36 + 0.4 * (bob - 0.06) * tw, 0)).addScaledVector(_sF, 0.14).addScaledVector(_sW, 0.3 * wv * tw);   // (S4: hung from the roof just over her (the roof is low here), a little in front of her face: its pour arcs down onto her head)
  else if (SPW_EVX && SPW_LANE[i]) { const [az, rh, uh] = SPW_LANE[i];   // (round 19: its own lane round her head: a direction in the stomach's frame, out and up)
    _lnD.copy(away).multiplyScalar(Math.cos(az)).addScaledVector(side, Math.sin(az)).setY(0).normalize(); _lnP.crossVectors(SPR_Y, _lnD);
    _sH.copy(headW()).addScaledVector(_lnD, rh + 0.04 * bob * tw).add(new V(0, uh + (bob - 0.06) * tw, 0)).addScaledVector(_lnP, 0.5 * wv * tw);
    _sH.lerp(_lnP.copy(_sR).addScaledVector(_sN, 0.4), 0.8 * stoCrushEnv(t));   // (in the clench the chamber is too small for lanes round her: each draws back toward its own root, which are far apart, and reaches with its proboscis)
    _sTg.addScaledVector(_lnD, 0.1); }   // (and it aims at her own side of it: the mouths stay apart)
  else { const hs = SPHD ? 1.35 : 1; _sH.copy(_sTg).add(new V(0, 0.5 * hs + (bob - 0.06) * tw, 0)).addScaledVector(_sF, -0.34 * hs).addScaledVector(_sW, S.lean + wv * tw); }   // (12dy: held further off her: the everter's proboscis reaches the rest)
  if (EVS_ON && i < 2 && evsOn(t)) evsPlace(i, t, ti);   // (round 19: the everter sequence places A and B)
  if (SPW_LABM && !S.over) { const c = sphC(S, t), idle = clamp(1 - sm(1.7, 2.2, c) + sm(5.5, 6.0, c), 0, 1), wb = spwLabWin(t) * (1 - 0.7 * tw), sd = i * 2.1 + 0.7;   // (fix18 r21: the lab's weave and bob, in real time, never quite still; before the guards, which still clear it)
    const lw = (0.12 * Math.sin(t * 0.85 + sd) + 0.05 * Math.sin(t * 1.9 + 2 * sd)) * (0.35 + 0.65 * idle) * 0.8 * wb, lb = (0.05 * Math.sin(t * 0.6 + sd) + 0.025 * Math.sin(t * 1.4 + 3 * sd)) * (0.4 + 0.6 * idle) * 0.8 * wb;
    _sH.addScaledVector(_sW, lw); _sH.y += lb; }
  _sTg.addScaledVector(_sW, 0.12 * Math.sin(ti * 1.05 + i + 0.7) * tw);
  sprInside(_sH, t, 0.24);
  if (SPW_CALM) { spwVEase(i * 2, _sTg, t, 0.12); spwVEase(i * 2 + 1, _sH, t, 0.12); }   // (batch 7: her pose snaps 15 cm in a frame at 72.65 (the clench); its aim follows her eased)
  _sD.copy(_sTg).sub(_sH).normalize();
  _sH.addScaledVector(_sD, -0.14 * pre + 0.07 * gsh).add(new V(0, 0.06 * pre, 0));                 // it rears back as it swallows, and lunges as it spews
  _sH.lerp(_sR, 0.38 * ret);
  const reach = _sH.distanceTo(_sR), sL = S.len * evsLen(i, t); if (reach > sL) { _sC.copy(_sH).sub(_sR).normalize(); _sH.copy(_sR).addScaledVector(_sC, sL); }   // (evsLen: the everter sequence lets A and B out further)
  if (SPW_EVX && SPHD && !S.over) spwHeadPush(S, i, t, u);   // (round 19: clear of the heads, stalks and proboscises placed before it, and of the sphincter head's column)
  if (SPW_LABM && !S.over) spwHeadCap(i, t);   // (fix18 r21: no jerks: the head's speed capped, its pushes eased in)
  const L = _sH.distanceTo(_sR), g = sst(u * 2.2), un = (SPW_EVX && SPHD ? clamp((u - 0.15) / 0.85, 0, 1) : sst((u - 0.25) / 0.75)) * (1 - 0.4 * ret);   // it swells out of the wall, then uncoils (and half coils again as it pulls back)
  _sA.copy(_sR).addScaledVector(_sN, 0.38 * L); _sB.copy(_sH).addScaledVector(_sD, -0.32 * L);
  _sW.copy(_sH).sub(_sR); _sW.addScaledVector(_sN, -_sW.dot(_sN)); if (_sW.lengthSq() < 1e-6) _sW.copy(side); _sW.normalize();
  _sE1.copy(_sW); _sE2.crossVectors(_sN, _sW).normalize();
  const n = SPW_NC, wr = (1 - 0.75 * Math.max(pre, gsh)) * 0.03;
  const cork = (0.03 + 0.04 * tw) * (1 - 0.7 * gsh) * SPW_IA, spin = ti * 1.05 + i * 1.7;                    // a slow corkscrew turning along it
  const throb = Math.pow(0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.3), 4);                              // the throb at its base, slow
  for (let j = 0; j < n; j++) { const s = j / (n - 1), a = 1 - s, o = j * 3;
    const bx = a * a * a * _sR.x + 3 * a * a * s * _sA.x + 3 * a * s * s * _sB.x + s * s * s * _sH.x, by = a * a * a * _sR.y + 3 * a * a * s * _sA.y + 3 * a * s * s * _sB.y + s * s * s * _sH.y, bz = a * a * a * _sR.z + 3 * a * a * s * _sA.z + 3 * a * s * s * _sB.z + s * s * s * _sH.z;
    const th = s * 5.2, rho = 0.18 * (1 - 0.55 * s), cx = _sR.x + _sN.x * 0.2, cy = _sR.y + _sN.y * 0.2, cz = _sR.z + _sN.z * 0.2;
    const qx = cx + rho * (-Math.cos(th) * _sN.x + Math.sin(th) * _sW.x), qy = cy + rho * (-Math.cos(th) * _sN.y + Math.sin(th) * _sW.y), qz = cz + rho * (-Math.cos(th) * _sN.z + Math.sin(th) * _sW.z);
    const w = sst(un * 1.35 - s * 0.35);
    let x = lerp(qx, bx, w), y = lerp(qy, by, w), z = lerp(qz, bz, w);
    x = _sR.x + (x - _sR.x) * g; y = _sR.y + (y - _sR.y) * g; z = _sR.z + (z - _sR.z) * g;
    const ca = cork * Math.sin(Math.PI * s) * w * g, ph = s * 7.5 - spin, c1 = Math.cos(ph) * ca, c2 = Math.sin(ph) * ca;
    x += c1 * _sE1.x + c2 * _sE2.x; y += c1 * _sE1.y + c2 * _sE2.y; z += c1 * _sE1.z + c2 * _sE2.z;
    const wv2 = wr * s * (1 - s * 0.5) * g; x += wv2 * afbm(ti * 0.4 + s * 1.3, 900 + i * 7); y += wv2 * afbm(ti * 0.35 + s * 1.1, 910 + i * 7) - 0.05 * Math.sin(Math.PI * s) * g * w; z += wv2 * afbm(ti * 0.42 + s * 1.2, 920 + i * 7);
    SPW_PC[o] = x; SPW_PC[o + 1] = y; SPW_PC[o + 2] = z;
    const rb = S.r0 * (1 - 0.4 * s) * (0.3 + 0.7 * g) * (SPHD ? 1 : 1 + 0.45 * sm(0.8, 0.97, s));   // (12dy: no lip flare; the head sits on it)
    const peri = 0.5 + 0.5 * Math.sin((s * 2.2 - t * 0.32 + i * 0.3) * TAU), pu = peri * (1 - sm(0.72, 0.84, s)) + throb * (1 - sm(0, 0.22, s));   // peristalsis up and down it; the base throbs
    let r = rb * (1 + 0.1 * peri * (1 - sm(0.72, 0.84, s)) + 0.22 * throb * (1 - sm(0, 0.22, s)) + 0.04 * Math.sin(s * L * 38 + i) * (1 - sm(0.75, 0.85, s)));
    if (!SPHD) r *= 1 + 0.07 * Math.max(0, Math.sin((s - 0.86) * 90)) * sm(0.86, 0.9, s);                       // the head's muscle rings before the lip
    let bg = 0; if (bulge >= 0) { bg = Math.exp(-Math.pow((s - bulge) / 0.075, 2)) * (bulge < 0.55 && bulge > 0 ? 0.8 : 1); r += S.r0 * 0.8 * bg; }   // the swallow running up it (or stalling, a fake)
    r *= 1 + 0.18 * pre * sm(0.75, 1, s);
    SPW_PR[j] = r; SPW_BASE[j] = rb; SPW_BG[j] = bg; SPW_PU[j] = pu; }
  j0Bury(SPW_PC, _sR, _sN);
  const gq = S.over ? spwHang(S, i, t, n, pre, gsh, tw, g) : 1;
  if (SPHD) { if (gq < 0.03) { M.stalk.visible = M.throat.visible = false; SPHD.hide(SPW_H[i]); return; } spwFrameH(S, i, t, n, gi, gsh, open, g, part, gq); return; }
  // the lip: a puckered, wrinkled, ringed crest round the opening; it quivers
  const hx = SPW_PC[(n - 1) * 3], hy = SPW_PC[(n - 1) * 3 + 1], hz = SPW_PC[(n - 1) * 3 + 2];
  _sD.set(hx - SPW_PC[(n - 3) * 3], hy - SPW_PC[(n - 3) * 3 + 1], hz - SPW_PC[(n - 3) * 3 + 2]).normalize();
  const rh = SPW_PR[n - 1], op = 0.15 + 0.85 * open, qv = 1 + 0.035 * Math.sin(t * 4.3 + i) * (1 - open), sc = S.r0 / 0.06;
  const lpP = [[0, 1], [0.02, 1.04], [0.045, 1.14 - 0.06 * op], [0.064, 0.92 - 0.04 * op], [0.072, 0.36 + 0.44 * op]], lipA = [];   // (sampled smoothly, Catmull-Rom, into SPW_LIP rings)
  for (let k = 0; k < SPW_LIP; k++) { const u = (k + 1) / SPW_LIP * 4, sg = Math.min(3, Math.floor(u)), f = u - sg, p0 = lpP[Math.max(0, sg - 1)], p1 = lpP[sg], p2 = lpP[sg + 1], p3 = lpP[Math.min(4, sg + 2)];
    const cr = (a, b, c, d) => 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); lipA.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]); }
  for (let k = 0; k < SPW_LIP; k++) { const o = (n + k) * 3; SPW_PC[o] = hx + _sD.x * lipA[k][0] * sc; SPW_PC[o + 1] = hy + _sD.y * lipA[k][0] * sc; SPW_PC[o + 2] = hz + _sD.z * lipA[k][0] * sc; SPW_PR[n + k] = rh * lipA[k][1] * qv; SPW_BASE[n + k] = SPW_PR[n + k]; SPW_BG[n + k] = 0; SPW_PU[n + k] = 0; }
  const puckA = (0.18 * (1 - op) + 0.04) * (1 + 0.25 * Math.sin(t * 3.7 + i * 2));
  const puck = (j, th) => j < n ? 1 + 0.07 * Math.sin(th * 5 + j * 1.9 + i) * Math.sin(j * 1.1 + th * 3 + 2 * i) * sm(0.1, 0.3, j / n) : 1 + /* (lumpy, knotted skin) */ puckA * Math.cos(7 * th + i * 1.3) * (0.4 + 0.6 * sm(0.1, 0.4, (j - n) / (SPW_LIP - 1)) * (1 - sm(0.7, 0.95, (j - n) / (SPW_LIP - 1)))) + 0.045 * Math.cos(15 * th + i) * (0.6 + 0.4 * Math.sin(5 * th + j));
  const colf = (j, th, nx, ny, nz, c) => {
    if (j >= n) { const k = j - n, wk = 0.5 + 0.5 * Math.cos(15 * th + i), fold = 0.6 + 0.4 * wk, inner = 1 - 0.6 * sm(0.5, 1, k / (SPW_LIP - 1));   // wrinkled folds (dark in the creases), darker into the mouth
      const kk = SPR_PS1 ? 0.6 : 1; c[0] = 0.27 * fold * inner * kk; c[1] = 0.045 * fold * inner * kk; c[2] = 0.085 * fold * inner * kk; return; }   // (bruised maroon: pink lips read sweet)
    const s = j / (n - 1), b1 = 0.5 + 0.5 * Math.sin(th * 3 + s * 11 + i * 1.7) * Math.sin(s * 23 - th * 2 + i);
    let r = lerp(0.19, 0.12, b1), gg = lerp(0.022, 0.028, b1), bb = lerp(0.045, 0.13, b1);                // bruised maroon .. purple
    const und = clamp((-ny - 0.15) / 0.5, 0, 1) * (0.75 + 0.25 * Math.sin(s * L * 55)) * 0.6;          // the paler ribbed underside
    r = lerp(r, 0.32, und); gg = lerp(gg, 0.13, und); bb = lerp(bb, 0.15, und);
    const str = clamp((SPW_PR[j] / Math.max(1e-4, SPW_BASE[j]) - 1) * 1.8, 0, 1);                      // sickly pale where it stretches
    r = lerp(r, 0.46, str * 0.7); gg = lerp(gg, 0.32, str * 0.7); bb = lerp(bb, 0.3, str * 0.7);
    const ac = 0.72 * SPW_BG[j] * (0.8 + 0.2 * Math.sin(th * 3 - t * 4 + s * 20));                       // the acid sloshing inside the bulge, through the skin
    r = lerp(r, 0.36, ac); gg = lerp(gg, 0.29, ac); bb = lerp(bb, 0.1, ac);
    const vv = Math.abs(Math.sin(th * 2.5 + 2.2 * Math.sin(s * 6.5 + i) + s * 3)), vein = Math.min(1, (vv < 0.34 ? 1 - vv / 0.34 : 0) * (0.6 + 0.6 * SPW_PU[j]));   // dark veins, swelling with each pulse
    const kk = SPR_PS1 ? 0.55 : 1; c[0] = lerp(r, 0.05, 0.9 * vein) * kk; c[1] = lerp(gg, 0.008, 0.9 * vein) * kk; c[2] = lerp(bb, 0.06, 0.9 * vein) * kk; };   // (ps1: its flat light lit it candy pink)
  sprWriteTube(M.stalk, SPW_PC, SPW_PR, n + SPW_LIP, 1 / 0.3, puck, null, colf);
  // the throat: in from the lip's inner edge, down into the dark, closed at the bottom
  const ri = rh * lipA[SPW_LIP - 1][1] * qv, lo = (n + SPW_LIP - 1) * 3, dep = [0, 0.03, 0.07, 0.12, 0.17, 0.2], rad = [1, 0.85, 0.7, 0.5, 0.25, 0];
  for (let k = 0; k < 6; k++) { const o = k * 3; SPW_TC[o] = SPW_PC[lo] - _sD.x * dep[k] * sc; SPW_TC[o + 1] = SPW_PC[lo + 1] - _sD.y * dep[k] * sc; SPW_TC[o + 2] = SPW_PC[lo + 2] - _sD.z * dep[k] * sc; SPW_TR[k] = ri * rad[k] * 0.98; }
  sprWriteTube(M.throat, SPW_TC, SPW_TR, 6, 2, (j, th) => 1 + 0.12 * (1 - op) * Math.cos(7 * th + i * 1.3) * (j < 2 ? 1 : 0.3));
  M.throat.visible = op > 0.05 && g > 0.5;
  st.M.set(SPW_PC[lo], SPW_PC[lo + 1], SPW_PC[lo + 2]).addScaledVector(_sD, 0.01); st.D.copy(_sD); st.open = open; st.tg.copy(_sTg); st.on = true; st.gsh = gsh; st.gi = gi; st.ri = ri; st.H.set(hx, hy, hz);
}
/* round 18c (12dy): S4's stalk: a short cord hung from the roof just over her (above and a little in front of her head: the roof is low
   here), reaching down toward her head so its mouth hangs ~0.3 m off it; swaying like a pendulum, drawn up as it winds up, dropping as it
   spews. Where the clench brings the roof down onto her, and while S1 toys with her, it draws up into the roof (gq) */
const _hgH = new V(), _hgT = new V();
/* r18d batch 4: in "The surface closes" S4's root sits in the roof just by the lens, inside the cone to her head and shoulders, where the
   keep-off can't move it (roots are fixed). So when its root is in that cone it draws up into the roof, the same way it clears S1's lens
   (away4), and comes down again once it is clear. Smooth in the root's clearance and in time: no snap. Mix only (SPHD). */
/* the sight cone's aim this frame, into _slH; -> its weight (0: none). "The surface closes": her head and shoulders (batch 4). "The everter
   (close)" (batch 5, SPW_EVC): S1's head, for the others (S1 is the subject: it is placed first, so its head is this frame's) */
const SPW_SHOT = { name: null, t0: 0 };   // (batch 11: set by 14_camera each frame: the shot on screen)
function spwConeAim(t, i) {
  if (t >= T_CLS0 - 0.02 && t < T_CLS1) { R.neck.getWorldPosition(_slH); _slH.y += 0.05; return 1 - sm(T_CLS1 - 0.25, T_CLS1, t); }
  if (SPW_EVC && i !== 0 && t >= T_EVC - 0.02 && t < T_CLENCH - 0.02 && SPW_ST[0].on) { _slH.copy(SPW_ST[0].H).lerp(headW(), 0.25); return 1; }
  if (SPW_CALM && t >= T_SURF - 0.02 && t < T_CLS0 - 0.02) { _slH.copy(headW()); _slH.y -= 0.02; return 1; }   // (batch 7: "At the surface (her face)": her face kept clear through the lunge)
  if (SPW_CALM && SPW_LIT && SPW_SHOT.name === "Spat back (her face)") { _slH.copy(headW()); _slH.y -= 0.02; return SPW_EVX ? 1 : sm(SPW_SHOT.t0, SPW_SHOT.t0 + 0.12, t); }   // (round 21, qa19 #54: under evx, whole from the cut: its ramp left a stalk over her face for 2-3 frames at 125.0)   // (batch 11: and in "Spat back (her face)": the stalks crossed the lens in front of her face)
  if (SPW_EVX && SPW_SHOT.name && SPW_SHOT.name.includes("her face")) { _slH.copy(headW()); _slH.y -= 0.02; return 1; }   // (round 19 evx: every shot of her face, from its cut: qa19 #9, a cut landed with an everter lying across her face)
  { const fw = tnFaceCone(t); if (fw > 0) { _slH.copy(headW()); _slH.y -= 0.02; return fw; } }   // (sph18 tentstage: her face kept clear while she faces a tentacle that is about to take her)   // (batch 7: "At the surface (her face)": her face kept clear through the lunge)
  return 0;
}
function spwConeAway(t) {
  if (!SPHD) return 0;
  const ev = SPW_EVC && t >= T_EVC - 0.3 && t < T_CLENCH + 0.3, sf = SPW_CALM && t >= T_SURF - 0.3 && t < T_CLS0, env = ev ? sm(T_EVC - 0.3, T_EVC, t) * (1 - sm(T_CLENCH - 0.25, T_CLENCH + 0.25, t))
    : sf ? sm(T_SURF - 0.3, T_SURF, t) : t < T_CLS0 - 0.3 || t > T_CLS1 + 0.3 ? 0 : sm(T_CLS0 - 0.3, T_CLS0, t) * (1 - sm(T_CLS1 - 0.25, T_CLS1 + 0.25, t)); if (env <= 0) return 0;
  if (!(spwConeAim(ev ? clamp(t, T_EVC, T_CLENCH - 0.05) : sf ? clamp(t, T_SURF, T_CLS0 - 0.05) : clamp(t, T_CLS0, T_CLS1 - 0.01), -1) > 0)) return 0; const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, lx = _slH.x - cx, ly = _slH.y - cy, lz = _slH.z - cz, ll = lx * lx + ly * ly + lz * lz || 1;
  const u = clamp(((_sR.x - cx) * lx + (_sR.y - cy) * ly + (_sR.z - cz) * lz) / ll, 0, 1), d = Math.hypot(_sR.x - cx - lx * u, _sR.y - cy - ly * u, _sR.z - cz - lz * u) - (0.06 + 0.28 * u);
  return env * (1 - sm(0.05, 0.3, d));
}
const _hgF = new V(); let _hgY = -1e9, _hgYt = -1;
function spwHang(S, i, t, n, pre, gsh, tw, g) {
  sprHerPt("head", _sE.copy(char.position).add(new V(0, 2, 0)), _hgT);
  const away4 = sm(T_SPRAY + 1.0, T_SPRAY + 1.35, t) * (1 - sm(T_SPRAY + 4.0, T_SPRAY + 4.5, t));   // (after its fake-out it draws up into the roof, out of S1's close lens, and comes down again for its own gush)
  const D = _sR.distanceTo(_hgT), gq = sm(0.42, 0.58, D) * (1 - Math.max(away4, spwConeAway(t)));
  const f = (clamp((D - 0.56) / Math.max(D, 1e-3), 0.06, 0.6) * (0.35 + 0.65 * g) - 0.05 * pre + 0.04 * gsh) * gq;
  const ti = SPW_TI(t), sw1 = 0.035 * Math.sin(ti * 0.9 + 1.3) * tw, sw2 = 0.03 * Math.sin(ti * 0.67 + 0.4) * tw;
  _hgH.copy(_sR).lerp(_hgT, f).addScaledVector(_sW, sw1).addScaledVector(_sF, sw2);
  if (EVS_ON && SPW_EVX) { const u = evsU(t), wR = sst((u - EVS.deluge + 0.9) / 0.4) * (1 - sst((u - EVS.deluge - 2.0) / 0.4));   // (round 21, the parent: it rears UP before it lets go: its mouth >= 0.6 m over her ducked forearms from deluge - 0.5 to the pour's end, so the pour has height)
    if (wR > 0) { let fy = -1e9; for (const A of [R.armL, R.armR]) for (const q of [A.el, A.hand]) { q.getWorldPosition(_hgF); if (_hgF.y > fy) fy = _hgF.y; }
      _hgY = _hgY < -1e8 || Math.abs(t - _hgYt) > 0.2 ? fy : lerp(_hgY, fy, 1 - Math.exp(-Math.max(0, t - _hgYt) * 5)); _hgYt = t;   // (her forearms' top, eased: its head does not twitch with her flinches)
      const need = _hgY + 0.9; if (_hgH.y < need) _hgH.y = lerp(_hgH.y, Math.min(need, _sR.y - 0.12), wR); } }
  if (SPW_LABM) spwHeadCap(i, t, _hgH, 1.0 + 1.5 * sm(0.1, 0.4, gsh));   // (fix18 r21: S4 too: no spike at a cut (its cone-away and reach follow the lens); its spew lunge kept up to 2.5 m/s)   // (its head point 0.9 m over them: the mouth then sits ~0.7 m over them)
  for (let j = 0; j < n; j++) { const s = j / (n - 1), o = j * 3, sag = Math.sin(Math.PI * s);
    SPW_PC[o] = lerp(_sR.x, _hgH.x, s) - 0.4 * sag * (sw1 * _sW.x + sw2 * _sF.x) + 0.01 * sag * Math.sin(ti * 1.3 + s * 5);
    SPW_PC[o + 1] = lerp(_sR.y, _hgH.y, s) - 0.035 * sag;
    SPW_PC[o + 2] = lerp(_sR.z, _hgH.z, s) - 0.4 * sag * (sw1 * _sW.z + sw2 * _sF.z) + 0.01 * sag * Math.cos(ti * 1.1 + s * 5); }
  j0Bury(SPW_PC, _sR, _sN); for (let j = 0; j < n; j++) SPW_PR[j] *= 0.4 + 0.6 * gq;
  return gq;
}
/* round 18c (12dy): the head on its tip; its reach capped short of her (the everter's proboscis never runs into her) */
const _hT0 = new V(), _hL0 = new V();
/* the lens kept clear (mix only; lab18's flesh audit: in "The surface closes (from above)" a stalk passed 2-6 cm from the lens and filled
   95-97% of the frame, a clip): the stalk's path is pushed out from the camera this frame (set before sprayFrame: pure in t in the
   directed lenses) to a smooth minimum of SPW_LC m plus its girth, so it bends round the lens; the head rides on its tip */
const SPW_LC = 0.3, SPW_LH = 0.12; let SPR_REC = null;
function spwLensClear(n) {
  const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
  for (let j = 0; j < n; j++) { const o = j * 3, R = SPW_LC + 1.6 * SPW_PR[j];
    let dx = SPW_PC[o] - cx, dy = SPW_PC[o + 1] - cy, dz = SPW_PC[o + 2] - cz; const d = Math.hypot(dx, dy, dz);
    if (d >= R + SPW_LH) continue;
    if (d < 1e-4) { dx = 1; dy = 0; dz = 0; } else { dx /= d; dy /= d; dz /= d; }
    const e = R + SPW_LH - d, d2 = d + (e * e) / (4 * SPW_LH);                        // a smooth max(d, R): no kink where it starts to bend
    SPW_PC[o] = cx + dx * d2; SPW_PC[o + 1] = cy + dy * d2; SPW_PC[o + 2] = cz + dz * d2; }
}
/* off her and off each other (mix; the clipping sweep, round 18c batch 1: in "At the surface" and "The surface closes" the stalks drove
   12-17 cm into her face, head and chest, the heads sat inside her head in "Spat back (her face)", and stalks ran through each other):
   each stalk's path is pushed out of her body proxy to its radius + 12 mm (its last rings to the head's size), and off the stalks already
   placed this frame (lower index: pure in t), the push smoothed along the path so it bends rather than kinks. The root stays in the wall. */
/* "At the surface (her face)" (mix; the user: "lunge, then draw back"): the stalks strike in at the cut (their reach x1.12, spwKeepOff
   still holds them off her), then recoil smoothly to half their reach over 0.38 s, so her face is clear for most of the shot, and come
   back over 0.55 s into "The surface closes". The path is scaled about its root, the tip most: it draws back into the wall it grew from. */
const T_SURF = tsto(T_FLOOD, 0.65) + 1.6;   // (14_camera: that shot's start)
function spwRecoil(n, t) {
  const x = t - T_SURF; if (x < -0.2 || x > 1.6) return;
  const R = sm(0.12, 0.5, x) * (1 - sm(0.95, 1.5, x)), e = lerp(1 + 0.12 * sm(-0.15, 0.12, x) * (1 - sm(0.95, 1.5, x)), 0.5, R);
  if (Math.abs(e - 1) < 1e-4) return;
  const rx = SPW_PC[0], ry = SPW_PC[1], rz = SPW_PC[2];
  for (let j = 1; j < n; j++) { const o = j * 3, f = 1 + (e - 1) * (j / (n - 1)); SPW_PC[o] = rx + (SPW_PC[o] - rx) * f; SPW_PC[o + 1] = ry + (SPW_PC[o + 1] - ry) * f; SPW_PC[o + 2] = rz + (SPW_PC[o + 2] - rz) * f; }
}
/* r18d batch 3: "The surface closes (from above)": a fat stalk crossed the centre of the frame in front of her face for ~0.5 s. Over that
   shot the stalks keep off the lens-to-her-face line (to their radius + 9 cm). Its times are 14_camera's own. */
const T_CLS0 = STO_PACE ? T_SUB - 0.27 : tsto(T_STILL, -0.9), T_CLS1 = STO_PACE ? T_SUB + 1.45 : tsto(T_STILL, -0.05);
const _slH = new V();
const SPW_CN = new Float64Array(8);   // (the sight cone this frame, as spwKeepOff set it: sl, lens xyz, lens-to-her xyz, its length^2)
function spwConeFinal(n) {   // (r18d batch 4: the sight cone has the last word over the stalk's rows, after the lens clearance: a smoothed pass, then a strict one)
  if (SPW_CN[0] <= 0) return; const C = SPW_PC, D = SPW_DSP;
  for (let it = 0; it < 4; it++) { const strict = it === 3; let any = false; D.fill(0, 0, n * 3);
    for (let j = 2; j < n; j++) { const o = j * 3; if (spwConeHit(C[o], C[o + 1], C[o + 2], SPW_PR[j] + 0.01)) { any = true; D[o] = _spwCP.x; D[o + 1] = _spwCP.y; D[o + 2] = _spwCP.z; }
      if (j < n - 1 && spwConeHit((C[o] + C[o + 3]) / 2, (C[o + 1] + C[o + 4]) / 2, (C[o + 2] + C[o + 5]) / 2, SPW_PR[j] + 0.01)) { any = true; for (let ax = 0; ax < 3; ax++) { const v = _spwCP.getComponent(ax); D[o + ax] = Math.abs(v) > Math.abs(D[o + ax]) ? v : D[o + ax]; D[o + 3 + ax] = v; } } }
    if (!any) return;
    for (let j = 2; j < n; j++) { const o = j * 3; if (strict) { C[o] += D[o]; C[o + 1] += D[o + 1]; C[o + 2] += D[o + 2]; continue; }
      const a = j > 2 ? 0.3 : 0, b = j < n - 1 ? 0.3 : 0; for (let ax = 0; ax < 3; ax++) C[o + ax] += 1.2 * (D[o + ax] * (1 - 0.5 * a - 0.5 * b) + 0.5 * a * D[o - 3 + ax] + 0.5 * b * (j < n - 1 ? D[o + 3 + ax] : 0)); } }
}
function spwConeHit(x, y, z, pad) {   // -> the push (into _spwCP) that takes this point out of the sight cone, or false
  const [sl, cx, cy, cz, lx, ly, lz, ll] = SPW_CN; if (sl <= 0) return false;
  const u0 = ((x - cx) * lx + (y - cy) * ly + (z - cz) * lz) / ll, u = clamp(u0, 0.04, 1), px = x - cx - lx * u, py = y - cy - ly * u, pz = z - cz - lz * u, dd = Math.hypot(px, py, pz), m = (pad + 0.06 + 0.28 * u) * sl;
  if (u0 >= 1.05 || dd >= m) return false;
  if (SPW_SD.lengthSq() < 0.5) { if (dd < 1e-5) return false; const f = (m - dd) / dd; _spwCP.set(px * f, py * f, pz * f); return true; }
  const a = px * SPW_SD.x + py * SPW_SD.y + pz * SPW_SD.z, s = -a + Math.sqrt(Math.max(0, a * a - dd * dd + m * m)); _spwCP.copy(SPW_SD).multiplyScalar(s); return true;   // (all to one side: the stalk's own)
}
const SPW_SD = new V();   // (the side the stalk being placed is pushed to, off the cone: its root's side; unset = straight out)
function spwConeSide(n) {   // (sets SPW_SD from the root row's offset from the cone's axis, made square to the axis)
  SPW_SD.set(0, 0, 0); const [sl, cx, cy, cz, lx, ly, lz, ll] = SPW_CN; if (sl <= 0) return;
  const x = SPW_PC[3], y = SPW_PC[4], z = SPW_PC[5], u = ((x - cx) * lx + (y - cy) * ly + (z - cz) * lz) / ll; SPW_SD.set(x - cx - lx * u, y - cy - ly * u, z - cz - lz * u);
  if (SPW_SD.lengthSq() < 1e-6) SPW_SD.set(-lz, 0, lx); SPW_SD.normalize();
}
const _spwCP = new V(), _slA = new V(), _spwO = new V(), _spwRC = new THREE.Raycaster(), SPW_RAYS = [[0, 0], [0.16, -0.06], [-0.16, -0.06], [0, 0.1], [0, -0.12]];   // (offsets at her: head, shoulders, crown, chest)
const SPW_TB = [], SPW_PATH = [], SPW_DSP = new Float32Array((SPW_NC + SPW_LIP) * 3);
function spwKeepOff(i, n, t, headR) {
  const C = SPW_PC, D = SPW_DSP, e = 0.008, nB = i === 1 && SPW_EVX && typeof evsOutW === 'function' ? evsOutW(t) : 0;   // (round 21: B's head held further off her as it hands back from her face: its mouth came into her at the end of "The second one (close)")
  const sl = spwConeAim(t, i);   // (the sight cone: on from the cut, eased off before the next; aimed into _slH)
  let cx = 0, cy = 0, cz = 0, lx = 0, ly = 0, lz = 0, ll = 1; SPW_CN[0] = sl;
  if (sl > 0) {
    cx = cam.position.x; cy = cam.position.y; cz = cam.position.z; lx = _slH.x - cx; ly = _slH.y - cy; lz = _slH.z - cz; ll = lx * lx + ly * ly + lz * lz || 1; }
  if (sl > 0) { SPW_CN.set([sl, cx, cy, cz, lx, ly, lz, ll]); spwConeSide(n); }
  // (batch 7, cost: lab18 measured 2-4 ms here. Boxes round each tentacle's rings and each placed stalk's path (grown by their largest
  //  radius) skip the rows that can't touch them, and the pairs test each axis before the square root: the same pushes, less work)
  let nb = 0; if (tnGroup.visible) for (const T of tents) { if (!T.mesh.visible) continue;
    for (const RG of [T.rings, T.mesh2 && T.mesh2.visible ? T.rings2 : null]) { if (!RG || !RG.n) continue; const Q = RG.c, QR = RG.r, B = SPW_TB[nb] || (SPW_TB[nb] = { rg: null, b: new Float64Array(6) }); B.rg = RG; const b = B.b;
      b[0] = b[1] = b[2] = 1e9; b[3] = b[4] = b[5] = -1e9; let mr = 0;
      for (let w = 0; w < RG.n; w++) { const ow = w * 3; for (let ax = 0; ax < 3; ax++) { const v = Q[ow + ax]; if (v < b[ax]) b[ax] = v; if (v > b[ax + 3]) b[ax + 3] = v; } if (QR[w] > mr) mr = QR[w]; }
      for (let ax = 0; ax < 3; ax++) { b[ax] -= mr + 0.004; b[ax + 3] += mr + 0.004; } nb++; } }
  for (let it = 0; it < 5; it++) { const bo = it >= 3;   // (the last two passes: off her and the other stalks only, so her body and the stalks win where a tentacle or the sight cone pushes back)
    D.fill(0, 0, n * 3);
    for (let j = 2; j < n; j++) { const o = j * 3, x = C[o], y = C[o + 1], z = C[o + 2]; let r = SPW_PR[j] + 0.012; if (j >= n - 5) r = Math.max(r, (headR + 0.2 * nB) * (0.6 + 0.4 * (j - n + 6) / 5));
      const d = bodySD(x, y, z);
      if (d < r) { let gx = bodySD(x + e, y, z) - bodySD(x - e, y, z), gy = bodySD(x, y + e, z) - bodySD(x, y - e, z), gz = bodySD(x, y, z + e) - bodySD(x, y, z - e); const gl = Math.hypot(gx, gy, gz);
        if (gl > 1e-6) { const m = (r - d) / gl; D[o] += gx * m; D[o + 1] += gy * m; D[o + 2] += gz * m; } }
      if (!bo && sl > 0 && spwConeHit(x, y, z, r)) { D[o] += _spwCP.x; D[o + 1] += _spwCP.y; D[o + 2] += _spwCP.z; }
      if (!bo && sl > 0 && j < n - 1 && spwConeHit((x + C[o + 3]) / 2, (y + C[o + 4]) / 2, (z + C[o + 5]) / 2, r)) { D[o] += 0.5 * _spwCP.x; D[o + 1] += 0.5 * _spwCP.y; D[o + 2] += 0.5 * _spwCP.z; D[o + 3] += 0.5 * _spwCP.x; D[o + 4] += 0.5 * _spwCP.y; D[o + 5] += 0.5 * _spwCP.z; }
      if (!bo) for (let q = 0; q < nb; q++) {   // (r18d batch 3: off the tentacles too, as they are this frame: 12c runs in gutAnim, before this)
        { const RG = SPW_TB[q].rg, b = SPW_TB[q].b; if (x < b[0] - r || x > b[3] + r || y < b[1] - r || y > b[4] + r || z < b[2] - r || z > b[5] + r) continue; const Q = RG.c, QR = RG.r;
          for (let w = 0; w < RG.n; w++) { const ow = w * 3, dx = x - Q[ow], dy = y - Q[ow + 1], dz = z - Q[ow + 2], m = r + QR[w] + 0.004; if (dx > m || dx < -m || dy > m || dy < -m || dz > m || dz < -m) continue;
            const dd = Math.hypot(dx, dy, dz); if (dd < m && dd > 1e-5) { const f = (m - dd) / dd; D[o] += dx * f; D[o + 1] += dy * f; D[o + 2] += dz * f; } } } }
      for (let q = 0; q < i; q++) { const Pq = SPW_PATH[q]; if (!Pq || Pq.t !== t) continue; const Q = Pq.c, b = Pq.b;
        if (x < b[0] - r || x > b[3] + r || y < b[1] - r || y > b[4] + r || z < b[2] - r || z > b[5] + r) continue;
        for (let w = 0; w < Pq.n; w++) { const ow = w * 3, dx = x - Q[ow], dy = y - Q[ow + 1], dz = z - Q[ow + 2], m = r + Pq.r[w] + 0.004; if (dx > m || dx < -m || dy > m || dy < -m || dz > m || dz < -m) continue; const dd = Math.hypot(dx, dy, dz);
          if (dd < m && dd > 1e-5) { const f = (m - dd) / dd; D[o] += dx * f; D[o + 1] += dy * f; D[o + 2] += dz * f; } } } }
    if (SPW_CALM) for (let j = 2; j < n; j++) { const o = j * 3, l = Math.hypot(D[o], D[o + 1], D[o + 2]); if (l > 0.05) { const f = 0.05 / l; D[o] *= f; D[o + 1] *= f; D[o + 2] *= f; } }   // (batch 7: at most 5 cm a pass: summed over many rings, the pushes ran to metres)
    for (let j = 2; j < n; j++) { const o = j * 3, a = j > 2 ? 0.25 : 0, b = j < n - 1 ? 0.25 : 0, c = 1 - a - b;   // (smoothed along the path, so a push bends it)
      for (let ax = 0; ax < 3; ax++) C[o + ax] += 1.15 * (c * D[o + ax] + a * D[o - 3 + ax] + b * (j < n - 1 ? D[o + 3 + ax] : 0)); } }
}
/* (batch 7) the keep-off's push, eased: per stalk and row, the push this frame (keep-off minus the raw path) is followed by an eased one,
   fast where it grows (0.07 s), slow where it lets go (0.3 s), so a stalk slides off her and the others instead of jumping; a seek or a
   cut in time resets it. Then a body-only check: where the eased push leaves it in her, the rest of the way at once (her body wins) */
/* (batch 7) the lunge stopped short: the motion probe found the raw path smooth (1-8 cm a frame) but the drawn one jumping 20-200 cm,
   where the lunge drove a stalk into her body proxy and the keep-off pushed it out to one side or the other (a tick's difference flips
   the side: lab18's 8-23%). So first its reach is cut, the path scaled about its root (the tip most, as spwRecoil), to the longest that
   keeps every row clear of her (its radius + 3 cm, the head's size at the end) and of the sight cone; that reach is eased (in over
   0.06 s where it must shorten, out over 0.3 s), and the keep-off after it has little left to do */
const SPW_RF = [], _rfT = [], _rf0 = [], _rfP = [], SPW_RB = new Float32Array((SPW_NC + SPW_LIP) * 3);
function spwReachClear(f, n, headR, cone) {
  const C = SPW_RB, rx = C[0], ry = C[1], rz = C[2];
  for (let j = 2; j < n; j++) { const o = j * 3, g = 1 + (f - 1) * (j / (n - 1)), x = rx + (C[o] - rx) * g, y = ry + (C[o + 1] - ry) * g, z = rz + (C[o + 2] - rz) * g;
    let r = SPW_PR[j] + 0.03; if (j >= n - 5) r = Math.max(r, headR * (0.6 + 0.4 * (j - n + 6) / 5) + 0.02);
    if (bodySD(x, y, z) < r) return false;
    if (cone && spwConeHit(x, y, z, SPW_PR[j] + 0.01)) return false; }
  return true;
}
function spwReach(i, n, t, headR) {
  const sl = spwConeAim(t, i); SPW_CN[0] = sl;
  if (sl > 0) { const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, lx = _slH.x - cx, ly = _slH.y - cy, lz = _slH.z - cz; SPW_CN.set([sl, cx, cy, cz, lx, ly, lz, lx * lx + ly * ly + lz * lz || 1]); SPW_SD.set(0, 0, 0); }
  SPW_RB.set(SPW_PC.subarray(0, n * 3));
  let f = 1; if (!spwReachClear(1, n, headR, sl > 0)) { let lo = 0.3, hi = 1; for (let q = 0; q < 16; q++) { const m = 1 - q / 16 * 0.7; if (spwReachClear(m, n, headR, sl > 0)) { lo = m; break; } hi = m; }
    for (let q = 0; q < 5; q++) { const m = 0.5 * (lo + hi); if (spwReachClear(m, n, headR, sl > 0)) lo = m; else hi = m; } f = lo; }
  if (t !== _rfT[i]) { _rf0[i] = SPW_RF[i]; _rfP[i] = _rfT[i]; _rfT[i] = t; }   // (state per distinct time, as spwEase)
  const dt = t - (_rfP[i] ?? -1e9); let fs = _rf0[i] ?? f;
  if (!(dt > 0 && dt < 0.2)) fs = f; else fs += (f - fs) * (1 - Math.exp(-dt / (f < fs ? 0.06 : 0.3))); SPW_RF[i] = fs;
  if (fs > 0.9999) return; const C = SPW_PC, rx = C[0], ry = C[1], rz = C[2];
  for (let j = 1; j < n; j++) { const o = j * 3, g = 1 + (fs - 1) * (j / (n - 1)); C[o] = rx + (C[o] - rx) * g; C[o + 1] = ry + (C[o + 1] - ry) * g; C[o + 2] = rz + (C[o + 2] - rz) * g; }
}
const SPW_RAW = new Float32Array((SPW_NC + SPW_LIP) * 3), SPW_EZ = [], SPW_EZ0 = [], _ezT = [], _ezT0 = [];
function spwEase(i, n, t, headR) {   // (its state is kept per distinct time: drawn twice at one t (a re-render), the same result)
  const E = SPW_EZ[i] || (SPW_EZ[i] = new Float32Array((SPW_NC + SPW_LIP) * 3)), E0 = SPW_EZ0[i] || (SPW_EZ0[i] = new Float32Array((SPW_NC + SPW_LIP) * 3));
  if (t === _ezT[i]) E.set(E0); else { E0.set(E); _ezT0[i] = _ezT[i]; _ezT[i] = t; }
  const dt = t - (_ezT0[i] ?? -1e9), C = SPW_PC, A = SPW_RAW;
  if (!(dt > 0 && dt < 0.2)) { for (let o = 0; o < n * 3; o++) E[o] = C[o] - A[o]; return; }
  const kin = 1 - Math.exp(-dt / 0.07), kout = 1 - Math.exp(-dt / 0.3);
  for (let j = 0; j < n; j++) { const o = j * 3, tx = C[o] - A[o], ty = C[o + 1] - A[o + 1], tz = C[o + 2] - A[o + 2];
    const k = tx * tx + ty * ty + tz * tz > E[o] * E[o] + E[o + 1] * E[o + 1] + E[o + 2] * E[o + 2] ? kin : kout;
    E[o] += (tx - E[o]) * k; E[o + 1] += (ty - E[o + 1]) * k; E[o + 2] += (tz - E[o + 2]) * k;
    C[o] = A[o] + E[o]; C[o + 1] = A[o + 1] + E[o + 1]; C[o + 2] = A[o + 2] + E[o + 2]; }
  const e = 0.008;
  for (let j = 2; j < n; j++) { const o = j * 3, x = C[o], y = C[o + 1], z = C[o + 2]; let r = SPW_PR[j] + 0.006; if (j >= n - 5) r = Math.max(r, 0.8 * headR * (0.6 + 0.4 * (j - n + 6) / 5));
    const d = bodySD(x, y, z); if (d >= r) continue;
    const gx = bodySD(x + e, y, z) - bodySD(x - e, y, z), gy = bodySD(x, y + e, z) - bodySD(x, y - e, z), gz = bodySD(x, y, z + e) - bodySD(x, y, z - e), gl = Math.hypot(gx, gy, gz);
    if (gl > 1e-6) { const m = (r - d) / gl; C[o] += gx * m; C[o + 1] += gy * m; C[o + 2] += gz * m; E[o] += gx * m; E[o + 1] += gy * m; E[o + 2] += gz * m; } }
}
/* round 19 (evx; qa19 issue 19): after every clearance pass has had its say, nothing on a stalk moves more than SPW_VMAX m per scene
   second (about 6.5 cm a frame at the film's pace), and its eversion no more than SPW_EMAX of its length a second, so a pass that
   changes its mind (a push flipping sides, a roll-out cap snapping shut) eases over instead of jumping. Not across a cut (the shot's
   name changes) or a seek (a step over 0.2 s, or back). State per stalk and distinct time: a re-render at one t gives the same result */
const SPW_VMAX = 2.6, SPW_EMAX = 1.2, SPW_WMAX = 3.5, SPW_RL = [];
function spwRateRows(i, n, t, axisOnly) {
  const R = SPW_RL[i] || (SPW_RL[i] = { t: null, sh: null, c: new Float32Array((SPW_NC + SPW_LIP) * 3), n: 0, pt: null, psh: null, p: new Float32Array((SPW_NC + SPW_LIP) * 3), pn: 0, e: 0, pe: 0 });
  if (R.t !== t) { R.pt = R.t; R.psh = R.sh; R.p.set(R.c); R.pn = R.n; R.pe = R.e; R.ppd = R.pd; R.t = t; }
  const dt = t - (R.pt ?? -1e9), okA = dt > 0 && dt < 0.2 && R.psh === SPW_SHOT.name, ok = okA && R.pn === n, C = SPW_PC, P = R.p, m = SPW_VMAX * dt;
  if (ok && !axisOnly) for (let j = 1; j < n; j++) { const o = j * 3, dx = C[o] - P[o], dy = C[o + 1] - P[o + 1], dz = C[o + 2] - P[o + 2], d = Math.hypot(dx, dy, dz);
    if (d > m) { const f = m / d; C[o] = P[o] + dx * f; C[o + 1] = P[o + 1] + dy * f; C[o + 2] = P[o + 2] + dz * f; } }
  // and its head's axis (the tangent over its last four rows, which a few cm can flip end for end) turns no faster than SPW_WMAX rad/s:
  // the last rows are laid straight along the limited axis from row n-4
  const a = (n - 4) * 3, ex = C[(n - 1) * 3] - C[a], ey = C[(n - 1) * 3 + 1] - C[a + 1], ez = C[(n - 1) * 3 + 2] - C[a + 2], el = Math.hypot(ex, ey, ez) || 1e-6;
  let dx = ex / el, dy = ey / el, dz = ez / el;
  if (okA && R.ppd) { const c = clamp(dx * R.ppd[0] + dy * R.ppd[1] + dz * R.ppd[2], -1, 1), ang = Math.acos(c), mw = SPW_WMAX * dt;   // (round 21, qa19 #66: whatever its row count (it changes as the stalk lengthens, and the axis went unlimited))
    if (ang > mw) { const f = mw / ang, ox = R.ppd[0], oy = R.ppd[1], oz = R.ppd[2];   // (slerp from the last axis toward this one, by f)
      const s0 = Math.sin((1 - f) * ang) / Math.sin(ang), s1 = Math.sin(f * ang) / Math.sin(ang); dx = ox * s0 + dx * s1; dy = oy * s0 + dy * s1; dz = oz * s0 + dz * s1;
      if (!isFinite(dx) || ang > 3.1) { dx = ox; dy = oy; dz = oz; } const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; } }
  for (let q = 1; q <= 3; q++) { const o = (n - 4 + q) * 3; C[o] = C[a] + dx * el * q / 3; C[o + 1] = C[a + 1] + dy * el * q / 3; C[o + 2] = C[a + 2] + dz * el * q / 3; }   // (round 21, qa19 #66: always laid straight along it: the head takes its axis from the last row's tangent, which swung 30 deg in a frame inside a curled tip while the chord was limited)
  R.pd = [dx, dy, dz];
  R.c.set(C.subarray(0, n * 3)); R.n = n; R.sh = SPW_SHOT.name; return ok ? dt : 0;
}
function spwRateE(i, t, E, dt) { const R = SPW_RL[i]; if (!R) return E; if (dt > 0) { const m = SPW_EMAX * 0.42 * dt; E = clamp(E, R.pe - 3 * m, R.pe + m); } R.e = E; return E; }   // (round 21: it draws in three times as fast as it rolls out)
/* (round 21, for sph18 / 12c, which runs before 12dz each frame) the everters' stalks as last drawn: [{ c (Float32Array, xyz per row, world),
   r (radius per row), n (rows), t (the scene time they were drawn for), b (their box: min xyz, max xyz, grown by the largest radius) }]
   per spewer (undefined until drawn). Read only: live arrays, overwritten each frame. Under evx rows past the stalk carry the head */
function spwStalkPaths() { return SPW_PATH; }
/* (round 21, sph18: tentacles through the stalks in the clench, 28 frames of 360, to -77 mm, mostly coils wound on her) the rate limit
   ran after the tentacles' clearance and could draw a stalk back into a coil: the tentacles have the last word, then the limit's memory
   takes the cleared rows (a coil moves a few cm a frame, so this stays within the per-frame limit's spirit) */
function spwTentLast(i, n, t, headR, k) { spwSepFinal(i, n, t, headR, k, true); spwRateRows(i, n, t, true); const R = SPW_RL[i];   // (round 21, qa19 #66: and its head's axis no faster than SPW_WMAX after it: a coil's push flipped B's mouth 40 cm in a frame)
  if (R && R.t === t && R.n === n) R.c.set(SPW_PC.subarray(0, n * 3)); }
function spwPathRec(i, n, t) {   // (this stalk's final path this frame, for the ones placed after it: after the lens clearance, as drawn)
  const Pi = SPW_PATH[i] || (SPW_PATH[i] = { c: new Float32Array((SPW_NC + SPW_LIP + (SPW_EVX ? 40 : 0)) * 3), r: new Float32Array(SPW_NC + SPW_LIP + (SPW_EVX ? 40 : 0)), n: 0, t: null });   // (evx: room for its head and proboscis, spwHeadRec)
  Pi.c.set(SPW_PC.subarray(0, n * 3)); Pi.r.set(SPW_PR.subarray(0, n)); Pi.n = n; Pi.t = t;
  const b = Pi.b || (Pi.b = new Float64Array(6)); b[0] = b[1] = b[2] = 1e9; b[3] = b[4] = b[5] = -1e9; let mr = 0;   // (its box, grown by its largest radius: spwKeepOff's quick reject)
  for (let w = 0; w < n; w++) { for (let ax = 0; ax < 3; ax++) { const v = SPW_PC[w * 3 + ax]; if (v < b[ax]) b[ax] = v; if (v > b[ax + 3]) b[ax + 3] = v; } if (SPW_PR[w] > mr) mr = SPW_PR[w]; }
  for (let ax = 0; ax < 3; ax++) { b[ax] -= mr + 0.004; b[ax + 3] += mr + 0.004; }
}
function spwFrameH(S, i, t, n, gi, gsh, open, g, part, gq) {
  const M = spwMeshes[i], st = SPW_ST[i], sp = SPW_H[i]; M.stalk.visible = M.throat.visible = false;
  const k = S.r0 * 0.6 * (0.3 + 0.7 * g) * gq / 0.043, c = sphC(S, t), o = (n - 1) * 3;
  if (!S.over) spwRecoil(n, t);
  if (SPW_CALM) { spwReach(i, n, t, (S.over ? 0.14 : 0.15) * k); SPW_RAW.set(SPW_PC.subarray(0, n * 3)); }
  spwKeepOff(i, n, t, (S.over ? 0.14 : 0.15) * k);
  if (SPW_CALM) spwEase(i, n, t, (S.over ? 0.14 : 0.15) * k);
  spwLensClear(n); spwConeFinal(n); if (SPW_EVX) spwSepFinal(i, n, t, (S.over ? 0.14 : 0.15) * k, k); if (SPW_LABM) spwTipCap(i, n, t, 1.0 + 1.5 * sm(0.1, 0.4, gsh)); const rdt = SPW_EVX ? spwRateRows(i, n, t) : 0; if (SPW_EVX) spwTentLast(i, n, t, (S.over ? 0.14 : 0.15) * k, k); spwPathRec(i, n, t);
  if (SPR_REC) SPR_REC[i] = { c: SPW_PC.slice(0, n * 3), r: SPW_PR.slice(0, n), tg: [_sTg.x, _sTg.y, _sTg.z], raw: SPW_CALM ? Array.from(SPW_RAW.subarray((n - 1) * 3, n * 3)) : null };   // (tools: the clipping sweep reads each stalk's path this frame; batch 7: its aim and raw tip, for the motion probe)
  _hT0.set(SPW_PC[o], SPW_PC[o + 1], SPW_PC[o + 2]); sprHerPt(part, _hT0, _hL0);
  sp.maxExt = clamp((_hT0.distanceTo(_hL0) - 0.3) / k - 0.19, 0.008, 0.22);   // (its mouth stays >= 0.3 m off her: a pour, not a kiss)
  if (sp.evx) { let cap = 0.42; const O = spwObstacles(i, t);   // (round 19: and it stops short of anything placed before it: marched out along its axis, sagging as it will)
    if (O.n) { _obP.set(SPW_PC[o] - SPW_PC[o - 6], SPW_PC[o + 1] - SPW_PC[o - 5], SPW_PC[o + 2] - SPW_PC[o - 4]).normalize(); 
      for (let s = 0; s <= 0.62; s += 0.02) { _obQ.copy(_hT0).addScaledVector(_obP, (0.19 + s) * k); _obQ.y -= 0.45 * s * s * k; let bad = false; const pr = (0.048 + 0.45 * 0.5 * 0.42 * Math.pow(Math.min(1, s / 0.42), 1.5)) * k;   // (its girth and the reach of its writhing)
        for (let w = 0; w < O.n && !bad; w++) { const dx = _obQ.x - O.c[w * 3], dy = _obQ.y - O.c[w * 3 + 1], dz = _obQ.z - O.c[w * 3 + 2], need = pr + O.r[w] + SPW_CLR; bad = dx * dx + dy * dy + dz * dz < need * need; }
        if (bad) { cap = Math.max(0.008, s - 0.03); break; } } }
    _evE.set(Math.min(cap, 0.42 - 0.22 * stoCrushEnv(t), clamp((_hT0.distanceTo(_hL0) - 0.15) / 0.85 / k - 0.19, 0.008, 0.42)), 0, 0); spwVEase("evx" + i, _evE, t, 0.25); sp.maxExt = Math.min(_evE.x, cap + 0.03); sp.capM = cap; }   // (round 21: never eased out past what it can reach by more than 3 cm: a coil swinging at its tip)
  if (sp.evx) sp.maxExt = spwRateE(i, t, sp.maxExt, rdt);   // (round 19, qa19 #19: its roll-out eases, never snaps)
  if (EVS_ON) evsExt(S, i, t, sp, k, c, n);   // (round 19: the everter sequence everts A and B its own way)   // (round 19: rolls out to within 15 cm of her (it sags: 0.85 of its length is reach); eased, so the tip never jitters)
  SPHD.frame(sp, c, t, SPW_PC, SPW_PR, n, SPW_BG, k);
  /* r18d batch 4: the head runs on past the path's end (sheath and everted mouth) along the head's own axis: where that is in the sight
     cone (SPW_CN, "The surface closes"), bend the last rows off it and place the head again (twice at most; only in that shot) */
  for (let it = 0; it < 3 && SPW_CN[0] > 0; it++) {   // (rays from the lens to her head and shoulders, against the head as drawn)
    const [, cx, cy, cz, lx, ly, lz] = SPW_CN; sp.w.updateMatrixWorld(true); sp.w.traverse((m) => { if (m.isMesh) m.geometry.computeBoundingSphere(); }); _spwRC.far = Math.sqrt(SPW_CN[7]); let hit = false;
    for (const [ox, oy] of SPW_RAYS) { _slA.set(lx, ly, lz); _spwCP.set(-lz, 0, lx).normalize(); _slA.addScaledVector(_spwCP, ox).y += oy; _spwRC.set(_spwO.set(cx, cy, cz), _slA.normalize());
      if (_spwRC.intersectObject(sp.w, true).length) { hit = true; break; } }
    if (!hit) break;
    _spwO.copy(sp.Mw).add(_hT0.set(SPW_PC[o], SPW_PC[o + 1], SPW_PC[o + 2])).multiplyScalar(0.5);   // (the head's middle: push it off the axis, to clear its own size)
    const u = clamp(((_spwO.x - cx) * lx + (_spwO.y - cy) * ly + (_spwO.z - cz) * lz) / SPW_CN[7], 0.04, 1); _slA.set(_spwO.x - cx - lx * u, _spwO.y - cy - ly * u, _spwO.z - cz - lz * u);
    const dd = _slA.length() || 1e-3, need = (0.06 + 0.28 * u) + 0.16 * k + 0.03 - dd; if (need <= 0) _slA.multiplyScalar(0.04 / dd); else _slA.multiplyScalar(need / dd);
    for (let j = Math.max(2, n - 12); j < n; j++) { const w = sm(0, 1, (j - n + 13) / 12), oj = j * 3; SPW_PC[oj] += _slA.x * w; SPW_PC[oj + 1] += _slA.y * w; SPW_PC[oj + 2] += _slA.z * w; }
    if (SPW_EVX) { spwSepFinal(i, n, t, (S.over ? 0.14 : 0.15) * k, k); spwRateRows(i, n, t); spwTentLast(i, n, t, (S.over ? 0.14 : 0.15) * k, k); }   // (round 19: and clear of the others again after it; and no faster than the rate limit)
    spwPathRec(i, n, t); if (SPR_REC) SPR_REC[i] = { c: SPW_PC.slice(0, n * 3), r: SPW_PR.slice(0, n) };
    SPHD.frame(sp, c, t, SPW_PC, SPW_PR, n, SPW_BG, k); }
  st.M.copy(sp.Mw); st.D.copy(sp.MD).normalize(); st.open = open; st.tg.copy(_sTg); st.on = true; st.gsh = gsh; st.gi = gi; st.ri = sp.ra * k; st.H.copy(_hT0); st.c = c; st.k = k;
  if (SPW_EVX && sp.evx) spwHeadRec(i, t, sp, k);
}
function j0Bury(C, R0, N) { C[0] = R0.x - N.x * 0.05; C[1] = R0.y - N.y * 0.05; C[2] = R0.z - N.z * 0.05; return true; }   // (the root starts in the flesh: it grows out of it)
/* the gush from spewer i: a heavy stream from its mouth onto her part, its thickness travelling down it from the lips by emission time */
/* the gush (round 18b, "it should look like fluid"): a viscous pour that glugs: fat slugs and thin pinches carried down it (its radius a
   function of when that bit left the lips), a ragged leading blob, a wobbling cross-section that twists as it falls, widening as it falls;
   at its end the tail thins to a string that necks into 2-4 beads (a Plateau break) and they run on down; then a dribble off the lips. Weak
   spurts before some (falling short, off the lips). Drawn in connected segments: where it pinches off, a gap. */
const _gL = new V(), _gA = new V(), _gB = new V(), _gP = new V(), _gT = new V(), _gQ = new V(), _gU = new V(), SPR_PH = new Float32Array(SPR_NP), SPR_WB = new Float32Array(SPR_NP);
const sprGProf = (j, th) => 1 + SPR_WB[j] * (0.5 * Math.sin(2 * th + SPR_PH[j]) + 0.35 * Math.sin(3 * th - 1.7 * SPR_PH[j] + 1) + 0.3 * Math.sin(5 * th + 2.3 * SPR_PH[j] + 2));   // (lobed: never a clean round tube)
function gushCurve(S, i, g) {   // the path from its lips to her (cubic): sets _gL (on her), _gA, _gB; -> its length
  const st = SPW_ST[i], M = st.M; sprHerPt(g[3], M, _gL); const dist = M.distanceTo(_gL);
  _gA.copy(M).addScaledVector(st.D, 0.42 * dist); _gB.copy(_gL).add(_gU.set(0, 0.28 * dist, 0)).addScaledVector(st.D, -0.12 * dist); return dist;
}
function gushBez(M, s, out) { const a = 1 - s, b0 = a * a * a, b1 = 3 * a * a * s, b2 = 3 * a * s * s, b3 = s * s * s;
  return out.set(b0 * M.x + b1 * _gA.x + b2 * _gB.x + b3 * _gL.x, b0 * M.y + b1 * _gA.y + b2 * _gB.y + b3 * _gL.y, b0 * M.z + b1 * _gA.z + b2 * _gB.z + b3 * _gL.z); }
function gushTan(M, s, out) { const a = 1 - s, c0 = -3 * a * a, c1 = 3 * a * a - 6 * a * s, c2 = 6 * a * s - 3 * s * s, c3 = 3 * s * s;
  return out.set(c0 * M.x + c1 * _gA.x + c2 * _gB.x + c3 * _gL.x, c0 * M.y + c1 * _gA.y + c2 * _gB.y + c3 * _gL.y, c0 * M.z + c1 * _gA.z + c2 * _gB.z + c3 * _gL.z); }
const gushEnv = (te, fl) => te < 0 ? 0 : sst(te / 0.1) * (1.15 - 0.45 * sm(0.1, fl, te)) * (1 - sst((te - fl) / 0.45)) + 0.22 * sm(fl, fl + 0.3, te) * (1 - sm(fl + 0.4, fl + 2.0, te));   // (the burst, then it thins; a dribble after)
const gushGlug = (te, sd) => { const m = 0.5 + 0.5 * Math.sin(te * 13 + sd), m2 = 0.5 + 0.5 * Math.sin(te * 5.3 + 2 * sd), pn = Math.pow(Math.max(0, Math.sin(te * 7.1 + 3 * sd)), 8);
  return Math.max(0.25, 0.5 + 0.7 * m * m * m + 0.25 * m2 - 0.3 * pn); };   // (glugs: fat slugs, thin pinches)
const gushSpurt = (te, n) => { let v = 0; for (let q = 0; q < n; q++) { const a = te + SPR_SPURT[q]; if (a > 0 && a < 0.1) v = Math.max(v, (0.34 + 0.08 * q) * sst(a / 0.025) * (1 - sst((a - 0.035) / 0.05))); } return v; };
function spwGush(S, i, t, py) {
  const st = SPW_ST[i]; if (!st.on || st.gi < 0) return;
  const g = S.gush[st.gi], [tb, tg, fl, part, fake, vol, nsp] = g, age = t - tg; if (fake || age < -0.4) return;
  const M = st.M, dist = gushCurve(S, i, g), tr = 0.14 + 0.08 * dist, rg = S.r0 * (SPR_PS1 ? 0.78 : 0.75) * vol, sd = i * 2.3 + st.gi * 1.7;
  let n = 0; const flush = () => { if (n >= 2) { SPR_R[0] *= 0.85; sprEmit(n, 2, SPR_PS1 ? null : sprGProf); } n = 0; };
  for (let j = 0; j < SPR_NP; j++) { const s = j / (SPR_NP - 1), te = age - s * tr;
    const E = gushEnv(te, fl), Sp = gushSpurt(te, nsp), w = Sp / (Sp + E + 1e-4);
    gushBez(M, s, _gP);
    if (w > 0.01) { _gQ.copy(M).addScaledVector(st.D, 0.45 * dist * s); _gQ.y -= 1.1 * dist * s * s; _gP.lerp(_gQ, w); }   // (a spurt falls short, off the lips)
    const dw = sm(fl + 0.25, fl + 0.55, te) * s; if (dw > 0) { _gP.x = lerp(_gP.x, M.x, 0.7 * dw); _gP.z = lerp(_gP.z, M.z, 0.7 * dw); _gP.y = Math.min(_gP.y, M.y - 0.25 * s); }   // (the dribble falls from the lips, not along the arc)
    const brk = sm(fl + 0.05, fl + 0.35, te) * (1 - sm(fl + 0.6, fl + 0.9, te)), bead = 0.5 + 0.5 * Math.cos(te * TAU / 0.075 + sd);
    const front = te >= 0 && te < 0.045 && w < 0.5 ? 1 + 0.7 * (1 - te / 0.045) : 1;
    const rag = 0.8 + 0.2 * Math.sin(s * 19 - t * 9 + sd) + 0.08 * Math.sin(s * 11 + t * 6 + 2 * sd);   // (ragged along it, not a smooth flare)
    let r = rg * (E * gushGlug(te, sd) + Sp * (1 - sm(0.3, 0.75, s))) * (0.72 + 0.4 * s) * rag * lerp(1, 0.1 + 1.5 * bead * bead, brk) * front;
    r *= sprLensK(_gP.x, _gP.y, _gP.z);
    if (r < 0.0016 || _gP.y < py) { flush(); continue; }
    const o = n * 3; SPR_C[o] = _gP.x; SPR_C[o + 1] = _gP.y; SPR_C[o + 2] = _gP.z; SPR_R[n] = r;
    SPR_PH[n] = s * 9 - t * 7 + sd; SPR_WB[n] = front > 1 ? 0.34 : 0.2 + 0.14 * (1 - sm(0, 0.35, s)); n++; }   // (wobbling hardest at the lips, where it glugs out)
  flush();
}
/* ---- round 18c (12dy): the concept page's stream, onto her. A liquid column on a ballistic arc from the mouth that lands on her part
   (its launch solved so it gets there in tf), glugging (swells and pinches carried down it by emission time), thinning as it speeds up,
   necking and breaking into gobbets further down, whipping (each slug keeps the sideways kick it left with), lobed and twisting; its front a
   ragged tongue with drops flung ahead (no fat round blob); weak sputters first that fall short; the tail necks into beads. Droplets peel
   off where it breaks up; a crown of drops is thrown up where it hits her; spatter spreads on the pool under her as it runs off. Amber where
   it is thin, bile in the core, scum flecks (12dy ACID_COLOR). Pure in t. ---- */
const _hV = new V(), _hP = new V(), _hT = new V(), _hN = new V(), _hB = new V(), _hL = new V(), _hK = new V(), _hO = new V(), _hW = new V();
const SPH_RR = new Float32Array(64), SPH_RE = new Float32Array(64), SPH_SP = new Float32Array(64), SPH_VS = new Float32Array(64);
function spwGushH(S, i, t, py) {
  const st = SPW_ST[i], sp = SPW_H[i]; sp.stream.hide(true); if (i === 0 && SPW_ROPE) SPW_ROPE.hide(true);
  const srf = i === 0 && SPW_ROPE && SPW_EVK(t) > 0 ? SPW_ROPE : sp.stream;
  if (!st.on || st.gi < 0) return;
  if (typeof spew21Owns === "function" && spew21Owns(i, st.gi)) return;   // (round 21, spew21 12dzs: the sequence's three spews are drawn there)
  const g = S.gush[st.gi], [tb, tg, fl, part, fake, vol, nsp] = g, age = t - tg; if (fake || age < -0.45 || age > fl + 1.6) return;
  const M = st.M, sd = i * 2.3 + st.gi * 1.7, H = SPHD.hash, N1 = SPHD.n1, k = st.k, key = i * 1000 + st.gi * 100;
  sprHerPt(part, M, _hL); const dist = M.distanceTo(_hL), tf = clamp(0.11 + 0.1 * dist, 0.13, 0.24);
  _hV.copy(_hL).sub(M).multiplyScalar(1 / tf); _hV.y += 4.9 * tf; const v0 = _hV.length();
  const ek = SPW_LIT && SPW_EVC && i === 0 ? SPW_EVK(t) : 0;   // (batch 10: the everter's close-up: one thick rope, lit amber, that lands and splashes)
  const rS = sp.head.streamR * k * (vol || 1) * 1.3 * (1 + 0.6 * ek);
  const spurt = (a) => { let f = 0; for (let q = 0; q < (nsp || 0); q++) { const ts = -SPR_SPURT[q]; f = Math.max(f, (0.5 + 0.1 * q) * sm(ts - 0.012, ts + 0.008, a) * (1 - sm(ts + 0.022, ts + 0.05, a))); } return f; };
  const main = (a) => sm(-0.004, 0.05, a) * (1 - sm(fl - 0.25, fl, a));
  const glug = (e) => 1 + 0.7 * Math.pow(Math.max(0, Math.sin(TAU * e * 2.7 + sd)), 3) - 0.35 * Math.pow(Math.max(0, Math.sin(TAU * e * 2.7 + sd + 2.2)), 4) + 0.22 * N1(e * 9, sd) + 0.25 * Math.pow(Math.max(0, N1(e * 5.5, sd + 9)), 2);
  const at = (tau, vs, out) => out.set(M.x + _hV.x * vs * tau, M.y + _hV.y * vs * tau - 4.9 * tau * tau, M.z + _hV.z * vs * tau);
  const nR = srf.nr, nc = srf.nc, RR = SPH_RR, RE = SPH_RE, SP = SPH_SP, VS = SPH_VS, dtau = tf / (nR - 1); let any = false, hit = false, hitJ = 1e9;
  for (let j = 0; j < nR; j++) { const s = j / (nR - 1), tau = s * tf, e = t - tau, a = e - tg, fm = main(a), fs = spurt(a), f = Math.max(fm, fs);
    VS[j] = lerp(1, 0.42, fs / (fs + fm + 1e-4));                                                       // (a sputter is weak: it falls short)
    const vy = _hV.y * VS[j] - 9.8 * tau, spd = Math.hypot(_hV.x * VS[j], vy, _hV.z * VS[j]); SP[j] = spd;
    let r = 0.8 * rS * f * lerp(glug(e), 1.15, 0.8 * ek) * Math.sqrt(v0 / spd) * lerp(0.7 + 0.3 * Math.sin(TAU * e * 6.3 + sd) * Math.sin(TAU * e * 2.1 + 2 * sd), 0.92, 0.8 * ek) * (1 + 0.32 * (1 - 0.85 * ek) * Math.sin(TAU * e * 13 + 2 * N1(e * 6, sd)) * sm(0, 0.03, tau));
    const tb2 = 0.035 + 0.035 * H(Math.floor(e * 4.5), sd + 5), brk = sm(tb2, tb2 + 0.06, tau);       // it necks and breaks into gobbets further down
    if (brk > 0 && ek < 1) { const ph = TAU * e * 11 + sd + 1.8 * N1(e * 3, sd + 3), pin = sm(-0.15, 0.6, Math.sin(ph)) * (0.75 + 0.5 * H(Math.floor(ph / TAU), sd + 7)), bk = brk * (1 - 0.85 * ek); r *= 1 - bk + bk * pin; }
    if (a > fl - 0.28 && a < fl && ek < 0.5) r *= 0.25 + 0.75 * Math.pow(Math.abs(Math.sin(tau * 55 + sd)), 0.7);   // the tail necks into beads
    if (a >= 0 && a < 0.07) r *= 0.5 + 0.5 * sst(a / 0.07) * (0.8 + 0.4 * N1(e * 90, sd + 9));       // the front: a thin ragged tongue, not a blob
    at(tau, VS[j], _hP); if (_hP.y < py) r = 0;
    if (hit) r = 0; else if (j > 1 && bodySD(_hP.x, _hP.y, _hP.z) < 0.003) { hit = true; hitJ = j; r = 0; }   // (r18d: it stops at her surface, not 10 cm into her)
    r *= sprLensK(_hP.x, _hP.y, _hP.z);
    if (SPW_DFC && t >= T_SURF && t < T_CLS0 && r > 0 && spwFaceLine(_hP, 0.75)) r = 0;   // (batch 9: the face beat: no stream between the lens and her face; where it meets her face it stays)
    RR[j] = r < 0.0012 ? 0 : r; }
  for (let j = 0; j < nR; j++) { let m = RR[j];                                                       // the envelope of spheres: blobs, not discs
    for (let q = Math.max(0, j - 5); q <= Math.min(nR - 1, j + 5); q++) { if (q === j || RR[q] <= 0) continue; const d = Math.abs(q - j) * dtau * 0.5 * (SP[j] + SP[q]); if (d < RR[q]) m = Math.max(m, Math.sqrt(RR[q] * RR[q] - d * d)); }
    RE[j] = m < 0.0012 || j >= hitJ ? 0 : m; if (RE[j] > 0) any = true; }
  let nUse = nR;
  for (let j = 0; j < nR; j++) { const s = j / (nR - 1), tau = s * tf, e = t - tau, a = e - tg; let r = RE[j];
    at(tau, VS[j], _hP); _hT.set(_hV.x * VS[j], _hV.y * VS[j] - 9.8 * tau, _hV.z * VS[j]).normalize();
    _hN.set(0, 1, 0).cross(_hT); if (_hN.lengthSq() < 1e-6) _hN.set(1, 0, 0); _hN.normalize(); _hB.crossVectors(_hT, _hN);
    const aw = rS * (0.25 + 4.5 * tau) * (0.6 + 0.4 * Math.sin(t * 2.3 + sd)) * (1 - 0.6 * sm(0.75, 1, s)) * (1 - 0.7 * ek);   // the column whips (and still lands on her)
    const wx = aw * (Math.sin(TAU * e * 3.1 + sd) + 0.5 * Math.sin(TAU * e * 7.3 + 2 * sd)), wy = aw * 0.8 * (Math.cos(TAU * e * 2.3 + 3 * sd) + 0.4 * Math.sin(TAU * e * 5.9 + sd));
    _hP.addScaledVector(_hN, wx).addScaledVector(_hB, wy);
    if (j > 1 && r > 0 && bodySD(_hP.x, _hP.y, _hP.z) < 0.6 * r) { nUse = j; break; }   // (r18d: where it reaches her, as drawn (whip and all), it ends: no column inside her)
    const wb = ((a >= 0 && a < 0.07 ? 0.42 : 0.16 * (1 - 0.4 * sm(0, 0.4, s))) + 0.05) * (1 - 0.5 * ek), phs = tau * 14 + e * 5 + sd;
    for (let q = 0; q < nc; q++) { const th = q / nc * TAU, pf = 1 + wb * (0.5 * Math.sin(2 * th + phs) + 0.35 * Math.sin(3 * th - 1.7 * phs + 1) + 0.3 * Math.sin(5 * th + 2.3 * phs + 2)), rr = r * pf;
      const cx = Math.cos(th) * rr, cy = Math.sin(th) * rr;
      srf.set(j, q, _hP.x + _hN.x * cx + _hB.x * cy, _hP.y + _hN.y * cx + _hB.y * cy, _hP.z + _hN.z * cx + _hB.z * cy, tau * 2.2, th, 5, 0, e, rr); } }
  srf.finish(nUse); srf.hide(!any || nUse < 2);
  if (!drpMesh) return;
  const RB = SPR_PS1 ? 30 : 55, RC = SPR_PS1 ? 30 : 60;
  // droplets peeling off where it breaks up
  for (let q = Math.ceil((age - 0.6) * RB); q <= Math.floor(Math.min(age, fl) * RB); q++) { const te = q / RB, a0 = te; if (main(a0) < 0.3 || H(key + q, 11) > 0.7) continue;
    const tau0 = tf * (0.2 + 0.6 * H(key + q, 12)), a = age - te - tau0; if (a < 0) continue;
    at(tau0, 1, _hO); _hT.set(_hV.x, _hV.y - 9.8 * tau0, _hV.z); sprRadial(_hK.copy(_hT).normalize(), TAU * H(key + q, 13), _hK);
    _hW.copy(_hT).addScaledVector(_hK, 0.25 + 0.45 * H(key + q, 14)); sprDrop(_hO, _hW.clone(), a, rS * (0.07 + 0.11 * H(key + q, 15)), 0.45, py, t, 0.04); }
  // flung ahead of its front
  for (let q = 0; q < 7; q++) { const a = age - 0.004 * q; if (a < 0) continue; sprRadial(_hK.copy(_hV).normalize(), TAU * H(key + q, 16), _hK);
    _hW.copy(_hV).multiplyScalar(1.04 + 0.12 * H(key + q, 17)).addScaledVector(_hK, 0.3 + 0.4 * H(key + q, 18)); sprDrop(M, _hW.clone(), a, rS * (0.1 + 0.14 * H(key + q, 19)), 0.5, py, t, tf * 0.8); }
  // the crown where it hits her: drops thrown up and out (a burst as it arrives, then as long as it pours)
  _hW.copy(_hV); _hW.y = 0; const hl = _hW.length(); if (hl > 1e-3) _hW.multiplyScalar(1 / hl);
  for (let q = Math.max(0, Math.ceil((age - tf - 0.6) * RC)); q <= Math.floor(Math.min(age - tf, fl) * RC); q++) { const tk = tf + q / RC, a = age - tk, burst = q < 7;
    if (main(q / RC) < 0.25) continue;
    const an = TAU * H(key + q, 21), up = 0.45 + 0.6 * H(key + q, 22), out = (0.55 + 0.8 * H(key + q, 23)) * (burst ? 1.4 : 1);
    _hK.set(Math.cos(an) * out + _hW.x * 0.6, up * (burst ? 1.25 : 1), Math.sin(an) * out + _hW.z * 0.6);
    _hO.copy(_hL).add(_hP.set(0, 0.012, 0));
    sprDrop(_hO, _hK.clone(), a, rS * (0.06 + 0.13 * H(key + q, 24)) * (burst ? 1.3 : 1), 0.35 + 0.15 * H(key + q, 25), py, t, 0.14); }
  // spatter on the pool under her where it runs off: flat gobs, spreading and sinking back in
  if (_hL.y - py < 1.4) for (let q = Math.ceil((age - tf - 1.1) * 26); q <= Math.floor(Math.min(age - tf - 0.2, fl + 0.2) * 26); q++) { const a = age - tf - 0.2 - q / 26; if (a < 0 || a > 0.9 || q < 0 || drpUsed >= DRP_N) continue;
    const an = TAU * H(key + q, 31), rd = 0.12 + 0.22 * H(key + q, 32), sz = rS * (0.6 + 1.1 * H(key + q, 33)) * sst(a / 0.08) * (1 - sm(0.45, 0.9, a)) * (1 + 0.6 * sst(a / 0.3));
    if (sz < 0.001) continue;
    _hO.set(_hL.x + Math.cos(an) * rd, py + 0.002, _hL.z + Math.sin(an) * rd); _prQ.setFromAxisAngle(SPR_Y, an);
    if (SPEW21_LS) { const sb = Math.min(0.012, sz * 0.3) * (1 - sm(0.3, 0.7, a)); if (sb < 0.001) continue; _hO.y = py + sb * 0.3 - 0.05 * a; _prM.compose(_hO, _prQ, _spS.set(sb * 1.15, sb * 0.75, sb)); drpMesh.setMatrixAt(drpUsed++, _prM); continue; }   // (round 21, spew21; wear20's finding, qa19 #43: these lay on the acid as flat plates up to 20 cm across: small beads that sink instead)
    _prM.compose(_hO, _prQ, _spS.set(sz * (1.3 + 0.8 * H(key + q, 34)), sz * 0.16, sz)); drpMesh.setMatrixAt(drpUsed++, _prM); }
  // the tail's last beads off the lips (2-4)
  const nd = 2 + Math.floor(3 * H(key, 36));
  for (let q = 0; q < nd; q++) { const a = age - (fl + 0.3 + 0.14 * q + 0.05 * H(key + q, 37)); _hO.copy(M).addScaledVector(st.D, 0.01);
    _hW.copy(st.D).multiplyScalar(0.3 + 0.3 * H(key + q, 38)); sprDrop(_hO, _hW.clone(), a, rS * (0.22 + 0.1 * H(key + q, 39)), 1.0, py, t, 0.1); }
}
/* ---- the spray (round 18b): short-lived droplets, small elongated blobs stretched along their velocity on ballistic arcs, dying on impact
   (her, the wall, the pool) or within ~0.6 s; they always fall, never hang. Pure in t: each is hashed from its spawn index, and its path is
   a function of its age. Peel off the gush's edges and its leading front; a crown thrown up where it hits her; the tail's last beads off the
   lips; a few off each spurt. And bubbles on the pool under her, rising and popping. ---- */
const SPR_DRM = SPR_PS1 || SPHD ? SPR_MAT : new THREE.MeshPhongMaterial({ color: 0x1a1308, emissive: 0x060401, specular: 0x5c4c3a, shininess: 60 });   // (the drops: a duller gloss; in a close lens the stream's lit them gold)
if (SPRAY_ON && !SPR_PS1 && !SPHD) { chainShader(SPR_DRM, "sprfluid", (sh) => { SPR_GLINT(sh, "0.8, 0.66, 0.5", "1.0, 0.8, 0.52", "0.7"); SPR_FLUID(sh); }); if (typeof xrHook === "function") xrHook(SPR_DRM); }
const DRP_N = SPHD ? (SPR_PS1 ? 130 : 300) : SPR_PS1 ? 70 : 150, drpMesh = SPRAY_ON ? new THREE.InstancedMesh(new THREE.SphereGeometry(1, SPR_PS1 ? 5 : 7, SPR_PS1 ? 3 : 5), SPR_DRM, DRP_N) : null;
if (drpMesh) { drpMesh.frustumCulled = false; sprGroup.add(drpMesh); }
let drpUsed = 0; const _dP = new V(), _dV = new V(), _dW = new V(), _dR = new V();
const SPW_DFC = SPW_LIT, _fl = new V(), _fh = new V();
function spwFaceLine(p, um = 0.95) {   // (p within 22 cm (a stretched bead is long) of the line from the lens to her face, short of her face)
  _fh.copy(headW()).sub(cam.position); const L2 = _fh.lengthSq(); _fl.copy(p).sub(cam.position); const u = _fl.dot(_fh) / Math.max(L2, 1e-6);
  if (u < 0 || u > um) return false; return _fl.addScaledVector(_fh, -u).lengthSq() < 0.22 * 0.22;
}
function sprDrop(p0, v0, a, r, life, py, t, herAfter) {
  if (SPW_NODOTS) life = Math.min(life, dropLife(t));   // (batch 8: ~0.5 s on screen at most, slow motion or not: no drop hangs)
  if (a < 0 || a > life || drpUsed >= DRP_N) return;
  _dP.set(p0.x + v0.x * a, p0.y + v0.y * a - 4.9 * a * a, p0.z + v0.z * a); if (_dP.y < py) return;
  if (SPW_DFC && t >= T_SURF && t < T_CLS0 && spwFaceLine(_dP)) return;   // (batch 9: none between the lens and her face in the face beat)
  if (a > herAfter && BP.t !== null && (bodySD(_dP.x, _dP.y, _dP.z) < 0 || bodySD(p0.x + v0.x * a * 0.6, p0.y + v0.y * a * 0.6 - 1.764 * a * a, p0.z + v0.z * a * 0.6) < 0)) return;
  _dW.copy(_dP).sub(STO); const l = _dW.length() || 1; sprWall(_dW.multiplyScalar(1 / l), t, _dR); if (l > _dR.distanceTo(STO) - 0.004) return;
  _dV.set(v0.x, v0.y - 9.8 * a, v0.z); const sp = _dV.length() || 1e-6; _dV.multiplyScalar(1 / sp);
  const rr = r * (1 - sm(life - 0.15, life, a)) * sprLensK(_dP.x, _dP.y, _dP.z); if (rr < 0.0008) return;
  _prQ.setFromUnitVectors(SPR_Y, _dV); _prM.compose(_dP, _prQ, _spS.set(rr, SPHD ? rr * (1 + Math.min(1.4, sp * 0.3)) : rr + sp * 0.011, rr * 0.85)); drpMesh.setMatrixAt(drpUsed++, _prM);   // (12dy: stretched in proportion, beads not beans)
}
const _dT = new V(), _dX = new V(), _dZ = new V(), _dO = new V(), _dK = new V();
function sprRadial(T, an, out) { _dX.set(0, 1, 0).cross(T); if (_dX.lengthSq() < 1e-5) _dX.set(1, 0, 0); _dX.normalize(); _dZ.crossVectors(T, _dX); return out.copy(_dX).multiplyScalar(Math.cos(an)).addScaledVector(_dZ, Math.sin(an)); }
function sprSpray(t, py) {
  if (!drpMesh) return;
  const RB = SPR_PS1 ? 26 : 55, RF = SPR_PS1 ? 40 : 90, RC = SPR_PS1 ? 28 : 60;
  for (let i = 0; i < SPW.length; i++) { const S = SPW[i], st = SPW_ST[i]; if (!st.on || st.gi < 0 || SPHD) continue;   // (12dy: spwGushH throws its own)
    const g = S.gush[st.gi], [tb, tg, fl, part, fake, vol, nsp] = g, age = t - tg; if (fake || age < -0.45 || age > fl + 2.2) continue;
    const M = st.M, dist = gushCurve(S, i, g), tr = 0.14 + 0.08 * dist, rg = S.r0 * 0.75 * vol, sd = i * 2.3 + st.gi * 1.7, sp0 = 1 / tr, key = i * 1000 + st.gi * 100;
    // off its edges where it glugs
    for (let k = Math.max(0, Math.ceil((age - 0.6 - tr) * RB)); k <= Math.floor(Math.min(age, fl + 0.1) * RB); k++) { const te = k / RB, s = hash(key + k, 1), a = t - (tg + te + s * tr);
      const E = gushEnv(te, fl) * gushGlug(te, sd); if (E * hash(key + k, 2) < 0.38 || a < 0) continue;
      gushTan(M, s, _dT); const spd = _dT.length() * sp0; _dT.normalize(); sprRadial(_dT, TAU * hash(key + k, 3), _dK);
      _dO.copy(gushBez(M, s, _dO)).addScaledVector(_dK, rg * E * 0.9);
      _dV.copy(_dT).multiplyScalar(spd * 0.45).addScaledVector(_dK, 0.5 + 0.7 * hash(key + k, 4)); _dV.y += 0.25;
      sprDrop(_dO, _dV.clone(), a, rg * (0.05 + 0.07 * hash(key + k, 5)), 0.3 + 0.2 * hash(key + k, 6), py, t, 0.06); }
    // its leading front, ragged
    for (let k = Math.max(0, Math.ceil((age - 0.55) * RF)); k <= Math.floor(Math.min(age, tr) * RF); k++) { const tk = k / RF, s = tk / tr, a = age - tk; if (s > 1) break;
      gushTan(M, s, _dT); const spd = _dT.length() * sp0; _dT.normalize(); sprRadial(_dT, TAU * hash(key + k, 7), _dK);
      gushBez(M, s, _dO).addScaledVector(_dK, rg * 0.8);
      _dV.copy(_dT).multiplyScalar(spd * 0.7).addScaledVector(_dK, 0.7 + 0.9 * hash(key + k, 8)); _dV.y += 0.2;
      sprDrop(_dO, _dV.clone(), a, rg * (0.06 + 0.09 * hash(key + k, 9)), 0.28 + 0.2 * hash(key + k, 10), py, t, 0.05); }
    // the crown where it hits her: thrown up and out in a cone, falling back (a burst as it arrives, then as long as it pours)
    gushTan(M, 1, _dW).normalize(); _dW.y = 0; const hl = _dW.length(); if (hl > 1e-3) _dW.multiplyScalar(1 / hl);
    const tc = tr, tcl = fl + tr;
    for (let k = Math.max(0, Math.ceil((age - tc - 0.6) * RC)); k <= Math.floor(Math.min(age - tc, tcl - tc) * RC); k++) { const tk = tc + k / RC, a = age - tk, burst = k < 6;
      const an = TAU * hash(key + k, 11), up = 0.45 + 0.6 * hash(key + k, 12), out = (0.7 + 0.8 * hash(key + k, 13)) * (burst ? 1.4 : 1);   // (low and out: quick to fall, never hanging at the top of an arc)
      _dV.set(Math.cos(an) * out + _dW.x * 0.6, up * (burst ? 1.25 : 1), Math.sin(an) * out + _dW.z * 0.6);
      _dO.copy(_gL).add(_dK.set(0, 0.012, 0));
      sprDrop(_dO, _dV.clone(), a, rg * (0.05 + 0.08 * hash(key + k, 14)) * (burst ? 1.3 : 1), 0.35 + 0.15 * hash(key + k, 15), py, t, 0.14); }
    // the tail's last beads off the lips (2-4)
    const nd = 2 + Math.floor(3 * hash(key, 16));
    for (let k = 0; k < nd; k++) { const a = age - (fl + 0.42 + 0.14 * k + 0.05 * hash(key + k, 17)); _dO.copy(M).addScaledVector(st.D, 0.03);
      _dV.copy(st.D).multiplyScalar(0.3 + 0.3 * hash(key + k, 18)); sprDrop(_dO, _dV.clone(), a, rg * (0.2 + 0.08 * hash(key + k, 19)), 1.0, py, t, 0.1); }
    // a few off each spurt
    for (let q = 0; q < (nsp || 0); q++) for (let k = 0; k < 4; k++) { const a = age + SPR_SPURT[q] - 0.02 * k; sprRadial(st.D, TAU * hash(key + q * 10 + k, 20), _dK);
      _dV.copy(st.D).multiplyScalar(0.9 + 0.6 * hash(key + q * 10 + k, 21)).addScaledVector(_dK, 0.4);
      sprDrop(_dO.copy(M), _dV.clone(), a, rg * (0.13 + 0.06 * hash(key + q * 10 + k, 22)), 0.55, py, t, 0.05); } }
  // bubbles on the pool under where it hit her: they swell and pop
  for (const [th, fl, key] of SPR_HITS) { const age = t - th; if (age < 0.3 || age > fl + 3) continue; const ii = SPW.findIndex((q) => q.key === key), st = SPW_ST[ii]; if (!st.on) continue;
    sprHerPt(S_PART(ii, th), st.M, _dO); if (_dO.y - py > 1.3) continue;
    for (let b = 0; b < 6 && drpUsed < DRP_N; b++) { const per = 0.55 + 0.4 * hash(th * 10 + b, 23), ph = ((age / per + hash(th * 10 + b, 24)) % 1);
      const rb = (0.006 + 0.012 * hash(th * 10 + b, 25)) * sst(ph / 0.85) * (ph < 0.85 ? 1 : 0) * (1 - sm(fl + 2, fl + 3, age)); if (rb < 0.001) continue;
      _dP.set(_dO.x + 0.22 * (hash(th * 10 + b, 26) - 0.5), py - rb * 0.3, _dO.z + 0.22 * (hash(th * 10 + b, 27) - 0.5)); _prM.compose(_dP, _prQ.identity(), _spS.set(rb, rb * 0.65, rb)); drpMesh.setMatrixAt(drpUsed++, _prM); } }
}
const S_PART = (ii, th) => { const S = SPW[ii], g = S.gush.find((q) => !q[4] && Math.abs(q[1] + 0.16 - th) < 1e-6); return g ? g[3] : "head"; };
function sprSprayEnd() { if (!drpMesh) return; for (let q = drpUsed; q < DRP_N; q++) drpMesh.setMatrixAt(q, _prM.makeScale(0, 0, 0)); drpMesh.instanceMatrix.needsUpdate = true; drpUsed = 0; }
/* the spewer's mucus: ropes off its lip rim that stretch, neck and snap (sprDrool), and strings across its mouth as it opens, thinning in
   the middle and snapping as it opens wider. Connected strands only. */
function spwMucus(S, i, t, py) {
  const st = SPW_ST[i]; if (!st.on || spwOut(S, t) < 0.6) return;
  _sE1.set(0, 1, 0).cross(st.D); if (_sE1.lengthSq() < 1e-4) _sE1.set(1, 0, 0); _sE1.normalize(); _sE2.crossVectors(st.D, _sE1).normalize();
  const ri = st.ri, gs = st.gsh;
  if (gs < 0.3) for (let k = 0; k < 3; k++) { const a = i * 1.7 + k * 2.2 + 0.3 * Math.sin(t * 0.5 + k), rr = 1.05 * ri + 0.006;
    _sC.copy(st.M).addScaledVector(_sE1, Math.cos(a) * rr).addScaledVector(_sE2, Math.sin(a) * rr).addScaledVector(st.D, -0.012);
    sprDrool(_sC, t, 1.9 + 0.6 * k + 0.35 * i, 40 + i * 5 + k, (0.011 - 0.002 * k) * (1 - 2 * gs), py, 0.2 + 0.12 * k); }
  const op = st.open; if (op > 0.04 && op < 0.8) for (let k = 0; k < 2; k++) {
    const life = sm(0.04, 0.18, op) * (1 - sm(0.42 + 0.12 * k, 0.56 + 0.12 * k, op)); if (life < 0.03) continue;
    const a = i * 0.9 + k * 1.4 + 0.4, b = a + Math.PI + 0.35 * (k - 0.5);
    _sA.copy(st.M).addScaledVector(_sE1, Math.cos(a) * ri).addScaledVector(_sE2, Math.sin(a) * ri);
    _sB.copy(st.M).addScaledVector(_sE1, Math.cos(b) * ri).addScaledVector(_sE2, Math.sin(b) * ri);
    for (let j = 0; j < 7; j++) { const f = j / 6, o = j * 3, sg = Math.sin(Math.PI * f);
      SPR_C[o] = lerp(_sA.x, _sB.x, f) + st.D.x * 0.01 * sg; SPR_C[o + 1] = lerp(_sA.y, _sB.y, f) - (0.02 + 0.05 * op) * sg; SPR_C[o + 2] = lerp(_sA.z, _sB.z, f) + st.D.z * 0.01 * sg;
      SPR_R[j] = (0.006 - 0.0015 * k) * life * (1 - 0.55 * sg) * sprLensK(SPR_C[o], SPR_C[o + 1], SPR_C[o + 2]); }
    sprEmit(7, 6); }
}
/* after a gush lands: a sheet spreading down her from where it hit (her head, shoulders, back, arms) along gravity, fingering into uneven
   rivulets: each its own width, speed, length and wander, beaded where it gathers, the fast ones racing ahead; clinging (out of her proxy) */
function sprHerRuns(t, py) {
  const NR = SPHD ? (SPR_PS1 ? 3 : 4) : SPR_PS1 ? 4 : 6, RW = SPHD ? 0.75 : 1;   // (batch 6, mix: fewer runs; thin films that fatten to a drop at the tip; the sheet itself is her coat (08 SPR_COAT): fat tubes read as straps)
  for (const [th, fl, key, part] of SPR_HITS) { const age = t - th; if (age < 0 || age > fl + 2.0) continue;
    if (typeof spew21OwnsHit === "function" && spew21OwnsHit(th, key)) continue;   // (spew21: its own runnels)
    const ii = SPW.findIndex((q) => q.key === key), st = SPW_ST[ii]; if (!st.on) continue;
    sprHerPt(part, st.M, _sA);
    for (let k = 0; k < NR; k++) { const hk = (c) => hash(th * 13 + k, 60 + c), d0 = 0.06 * hk(0);   // (they start a little apart in time)
      const a = age - d0; if (a <= 0) continue;
      const spd = 0.22 + 0.32 * hk(1), lmax = SPHD ? 0.16 + 0.24 * hk(2) : 0.3 + 0.35 * hk(2), len = Math.min(lmax, spd * a * (1 - 0.3 * sm(0, 1.5, a)) + 0.03);
      const env = sm(0, 0.12, a) * (1 - sm(fl + 0.5 + 0.4 * hk(3), fl + 1.6 + 0.4 * hk(3), age)), rr = (0.004 + 0.007 * hk(4) * hk(4)) * (SPR_PS1 ? 1.5 : 1) * RW;   // (a film, not tubes: thin, half sunk in her proxy)
      const ang = TAU * (k / NR + 0.15 * hk(5)), sx = Math.cos(ang), sz = Math.sin(ang), wf = 4 + 5 * hk(6); let n = 0;
      for (let j = 0; j < 11; j++) { const f = j / 10, spread = 0.03 + 0.05 * f;   // (a sheet near the hit, fingers further down)
        _sB.set(_sA.x + sx * spread + 0.025 * Math.sin(f * wf + k + th) * f, _sA.y - len * f, _sA.z + sz * spread + 0.025 * Math.cos(f * (wf - 1.3) + k * 1.3 + th) * f);
        bodyPushOut(_sB, rr * 0.3); if (_sB.y < py) break;
        const bead = SPHD ? (0.5 + 0.5 * f) * (1 + 0.25 * Math.sin(f * 7 + 2 * k + th - a * 1.5)) + 1.6 * sm(0.72, 0.95, f) * (1 - sm(0.97, 1, f))   // (mix: a thin film from the hit, fattening down to a gathering drop at its tip)
          : 1 + 0.35 * Math.max(0, Math.sin(f * 17 + 3 * k + th - a * 3)) + 0.5 * sm(0.75, 1, f) * (1 - sm(0.92, 1, f));   // (beads where it gathers, a fat drop at its head)
        const o = n * 3; SPR_C[o] = _sB.x; SPR_C[o + 1] = _sB.y; SPR_C[o + 2] = _sB.z; SPR_R[n] = rr * (SPHD ? 1 : lerp(1.5, 0.55, f)) * bead * env * sprLensK(_sB.x, _sB.y, _sB.z); n++; }
      SPR_R[n - 1] *= SPHD ? 0.85 : 0.6; sprEmitFilm(n, 5); } }
}
/* ---- per frame ---- */
const SPR_DBG = { n: 0, ms: 0, coat: 0 };
function sprayFrame(t, xr) {
  if (!SPRAY_ON) return;
  const on = escapeAt === null && stomach.visible && t > T_FALL - 0.2 && t < T_BLACK + 0.3;
  sprGroup.visible = on; sprSteam.visible = on && !SPHD;   // (r18d batch 6, mix: no steam sprites: its soft additive puffs read as a floating glow dot by her head)
  const [coat, run] = on || (escapeAt === null && t < T_AFTER) ? sprCoat(t) : [0, 0], dark = typeof glDark === "function" && GUTLOOK_ON ? glDark(t) : 0;
  SPRU.uSprCoat.value.set(coat * (1 - afterOut(t)), run, t, LOOK.ps1 ? 1 : 0); SPRU.uSprC.value.setRGB(...(SPW_AMBER ? [0.34, 0.19, 0.04] : [0.3, 0.27, 0.08])).multiplyScalar(1 - 0.6 * dark);   // (batch 5: bile amber under the heads, not olive)
  SPR_DBG.coat = coat;
  if (SPHD) evbEndLate(t);
  if (!on) { if (spwLabK) spwLabK.intensity = 0; if (spwKeyL) spwKeyL.intensity = spwWallL.intensity = 0; if (SPW_GLOW) SPW_GLOW.c.value.w = 0; if (spwKeyL && SPW_EVC) SPHD.U.uAcidK.value = 0; return; }
  const T0 = performance.now(); if (BP.t !== t) updateBodyProxy();
  const py = poolYAt(t); sprUsed = 0; sprFilmUsed = 0;
  for (let i = 0; i < SPW.length; i++) spwFrame(SPW[i], i, t, py);
  spwLights(t); if (spwLabK) spwLabLights(t);
  if (SPHD) { SPHD.U.uTime.value = t; for (let i = 0; i < SPW.length; i++) spwGushH(SPW[i], i, t, py); evbDraw(t, py); evbEnd(t, py); }
  else for (let i = 0; i < SPW.length; i++) spwGush(SPW[i], i, t, py);
  sprSpray(t, py);
  if (!SPHD) for (let i = 0; i < SPW.length; i++) spwMucus(SPW[i], i, t, py);   // (12dy: the heads string their own mucus)
  sprHerRuns(t, py);
  // the tentacles: drool from the lowest point of each free span; spits from free tips (12c's drawn rings)
  if (typeof tents !== "undefined" && tnGroup.visible) for (const T of tents) { if (!T.drawn || !T.mesh.visible || !T.rings || T.rings.n < 4) continue;
    const RG = T.rings, D = T.D || {}; let lo = -1, ly = 1e9;
    for (let j = Math.floor(RG.n * 0.45); j < RG.n; j++) { if (RG.w[j] > 0.5) break; if (RG.c[j * 3 + 1] < ly) { ly = RG.c[j * 3 + 1]; lo = j; } }
    if (lo < 0) continue;
    _sC.set(RG.c[lo * 3], RG.c[lo * 3 + 1] - RG.r[lo] * 0.85, RG.c[lo * 3 + 2]);
    if (_sC.y > py + 0.03) sprDrool(_sC, t, 2.1 + 0.37 * T.i, 70 + T.i, Math.max(0.008, RG.r[lo] * 0.2), py, 0.28 + 0.06 * (T.i % 3));
    if (!D.limb) for (const [ts, k] of SPR_SPIT) { if (k !== T.key || t < ts || t > ts + 1.4) continue;
      const j = RG.n - 1, tip = _sA.set(RG.c[j * 3], RG.c[j * 3 + 1], RG.c[j * 3 + 2]), dj = Math.max(0, j - 3);
      _sD.set(tip.x - RG.c[dj * 3], tip.y - RG.c[dj * 3 + 1], tip.z - RG.c[dj * 3 + 2]).normalize();
      _sB.copy(char.position).addScaledVector(_sF.set(hash(ts * 10, 5) - 0.5, 0, hash(ts * 10, 6) - 0.5).normalize(), 0.3 + 0.25 * hash(ts * 10, 7)); _sB.y = Math.max(py, char.position.y - 0.2) + 0.25 * hash(ts * 10, 8);   // (near her, not on her)
      const tf = 0.42, v = _sE.copy(_sB).sub(tip).add(new V(0, 4.9 * tf * tf, 0)).multiplyScalar(1 / tf).lerp(_sD.multiplyScalar(2.4), 0.25);
      const h = sprArcHit(tip, v, t, py, 0.9, false), tfl = h[4];
      sprArc(tip, v, ts, t, 0.16, Math.max(0.006, T.r0 * 0.12), tfl, T.i);
      if (h[0] === 1) { _sW.set(h[1], h[2], h[3]).sub(STO).normalize(); sprRun(_sW, ts + tfl, t, 0.25, 0.01, ts * 3 + T.i, py); }
      if (h[0]) sprSplash(h[1], h[2], h[3], ts + tfl, t, 0.6, ts); }
  }
  // the nozzles and nodules: ride the wall; pulse, then squirt or dribble
  if (nzMesh) { let ni = 0;
    for (let q = 0; q < NZ.length; q++) { const z = NZ[q]; sprWall(z.dir, t, _sR, _sN);
      let sw = 0.15 * Math.sin(t * (0.9 + 0.3 * hash(q, 2)) + z.seed) * (z.kind === "dormant" ? 1 : 0.5), ev = null;
      for (const f of z.fires) { const a = t - f[0]; if (a > -0.55 && a < 0.18) sw = Math.max(sw, a < 0 ? sst((a + 0.55) / 0.55) : 1 - sst(a / 0.18)); if (a > -0.1 && a < 6) ev = f; if (f[0] > t) break; }
      const s = z.sz * (1 + 0.28 * sw), bury = 0.004 * s;
      _sp0.copy(_sR).addScaledVector(_sN, -bury); _prQ.setFromUnitVectors(SPR_Y, _sN);
      if (z.pucker) { _prM.compose(_sp0, _prQ, _spS.set(s, s * (1 + 0.3 * sw), s)); nzMesh.setMatrixAt(q, _prM); ndMesh.setMatrixAt(q, _prM.makeScale(0, 0, 0)); }
      else { _prM.compose(_sp0, _prQ, _spS.set(0.016 * s, 0.009 * s * (1 + 0.5 * sw), 0.016 * s)); ndMesh.setMatrixAt(q, _prM); nzMesh.setMatrixAt(q, _prM.makeScale(0, 0, 0)); }
      for (const f of z.fires) { const a = t - f[0]; if (a < 0) break; if (a > 7) continue;
        const mouth = _sp1.copy(_sR).addScaledVector(_sN, 0.012 * s);
        if (f[1] === "squirt") { const v = _sE.copy(_sN).multiplyScalar(0.9 + 0.6 * f[2]).add(new V(0, 0.35, 0)), h = sprArcHit(mouth, v, t, py, 0.7, true);
          sprArc(mouth, v, f[0], t, 0.12 + 0.1 * f[2], 0.0035 * z.sz + 0.002, h[4], q);
          if (h[0] === 1) { _sW.set(h[1], h[2], h[3]).sub(STO).normalize(); sprRun(_sW, f[0] + h[4], t, 0.2 + 0.2 * f[2], 0.008 + 0.003 * z.sz, q * 13 + f[0], py); } }
        else { _sW.copy(_sR).sub(STO).normalize(); sprRun(_sW, f[0], t, 0.5 + 0.8 * f[2], 0.008 + 0.003 * z.sz, q * 17 + f[0], py); } }
      ni++; }
    nzMesh.instanceMatrix.needsUpdate = true; ndMesh.instanceMatrix.needsUpdate = true; }
  if (STO22) { const o = t < T_EVS0 || t >= T_CLENCH; if (SPR_NDM.userData.o !== o) { SPR_NDM.userData.o = o;   // (ev19: the beads of acid on the wall's small mouths: their hard pale glint read as dots hanging in the dark. The wall's own wet red, outside the everter sequence)
    SPR_NDM.color.setHex(o ? 0x2e0c0e : SPR_PS1 ? 0x4a3c16 : 0x423412); SPR_NDM.emissive.setHex(o ? 0x0a0203 : SPR_PS1 ? 0x100c03 : 0x0c0902); if (SPR_NDM.specular) { SPR_NDM.specular.setHex(o ? 0x000000 : 0xd8c890); SPR_NDM.shininess = o ? 24 : 110; } } }
  // where a gush lands on her: the crown of sheets and the steam; runs on her are the coat's (08)
  for (const [th, fl, key] of SPR_HITS) { if (t < th - 0.02 || t > th + fl + 2.5) continue; const S = SPW.find((s) => s.key === key), i = SPW.indexOf(S), st = SPW_ST[i];
    if (typeof spew21OwnsHit === "function" && spew21OwnsHit(th, key)) continue;   // (spew21: its own crown)
    if (!st.on) continue; const p = sprHerPt(S.gush[st.gi >= 0 ? st.gi : 0][3], st.M, _sC); sprSplash(p.x, p.y, p.z, th, t, 1.4 * (SPW_LIT && SPW_EVC && i === 0 ? 1 + SPW_EVK(t) : 1), th + i); }   // (batch 10: the everter's spit splashes twice as big)
  for (let k = sprUsed; k < sprPool.length; k++) sprPool[k].visible = false;
  for (let k = sprFilmUsed; k < sprFilmPool.length; k++) sprFilmPool[k].visible = false;
  sprSplashEnd(t); sprSprayEnd();
  SPR_DBG.n = sprUsed; SPR_DBG.ms = performance.now() - T0;
}
/* the crown: short sheets thrown out and drooping round the hit over ~0.4 s (repeated in small bursts while the flow lasts); steam rises off it */
let splUsed = 0, stmUsed = 0;
const _spl = new V(), _splD = new V();
function sprSplash(x, y, z, th, t, big, seed) {
  if (!splMesh) return;
  for (let b = 0; b < 3; b++) { const tb = th + b * 0.22 * big, a = t - tb; if (a < 0 || a > 0.42) continue;
    const k = 4 + Math.round(2 * big);
    for (let q = 0; q < k && splUsed < SPL_N; q++) { const an = (q / k + hash(seed * 7 + b, q)) * Math.PI * 2, len = (0.035 + 0.05 * hash(seed + b, q + 9)) * big * sst(a / 0.12) * (1 - 0.5 * sm(0.2, 0.42, a)), droop = sm(0.05, 0.42, a);
      _splD.set(Math.cos(an), 0.9 - 1.6 * droop, Math.sin(an)).normalize(); _prQ.setFromUnitVectors(SPR_Y, _splD);
      const w = 0.006 * big * (1 - sm(0.25, 0.42, a)) * sprLensK(x, y, z); _spl.set(x, y, z);
      _prM.compose(_spl, _prQ, _spS.set(w, Math.max(1e-4, len), w * 0.5)); splMesh.setMatrixAt(splUsed++, _prM); } }
  const a = t - th; if (a > 0 && a < 2.4) for (let q = 0; q < 2 && stmUsed < STM_N; q++) { const P = stmGeo.attributes.position.array, C = stmGeo.attributes.color.array, o = stmUsed * 3, ph = ((a / 1.6 + q * 0.5) % 1);
    P[o] = x + 0.05 * (hash(seed, q + 20) - 0.5) + 0.04 * Math.sin(t + q); P[o + 1] = y + 0.04 + ph * 0.26; P[o + 2] = z + 0.05 * (hash(seed, q + 21) - 0.5);
    const al = 0.045 * Math.sin(Math.PI * ph) * (1 - sm(1.6, 2.4, a)) * sm(0.35, 0.8, hyp3(P[o] - cam.position.x, P[o + 1] - cam.position.y, P[o + 2] - cam.position.z)); C[o] = al * 0.85; C[o + 1] = al * 0.9; C[o + 2] = al * 0.7; stmUsed++; }
}
function sprSplashEnd(t) {
  if (!splMesh) return; for (let q = splUsed; q < SPL_N; q++) splMesh.setMatrixAt(q, _prM.makeScale(0, 0, 0)); splMesh.instanceMatrix.needsUpdate = true; splUsed = 0;
  const P = stmGeo.attributes.position.array; for (let q = stmUsed; q < STM_N; q++) P[q * 3 + 1] = PARK_Y; stmGeo.attributes.position.needsUpdate = true; stmGeo.attributes.color.needsUpdate = true; stmUsed = 0;
}
/* ---- her reactions (a pose post-pass on top of 10b's stomachFight; pure in t). Fear and effort only. Per hit (SPR_HITS): she sees the
   throat swell and her free arm comes up over her face (shield), she flinches as it lands (head down and away, shoulders in), gasps after,
   squints, and ~1.2 s on drags her wrist across her eyes. Between hits, before the clench, her free hand claws at the wall over her
   (reach high, drag down, lose it). Before the clench her left wrist is in a coil (10b) and her right hand is free (the machete is in the
   wall); from the clench both are bound, so only the flinch, the gasp and the squint are left. ---- */
const _rxA = new V(), _rxB = new V(), _rxC = new V();
function sprReact(P, t) {
  if (!SPRAY_ON || escapeAt !== null || t < T_SPRAY - 0.6 || t > T_SUB + 0.6) return P;
  let fl = 0, sh = 0, wipe = 0, gasp = 0, turn = 0;
  for (const [th, , , part] of SPR_HITS) { const d = t - th; if (d < -0.7 || d > 3.2) continue;
    const f = sm(-0.04, 0.05, d) * Math.exp(-Math.max(0, d - 0.05) / 0.4); if (f > fl) { fl = f; turn = part === "armL" || part === "shoulderL" ? -1 : 1; }
    sh = Math.max(sh, sm(-0.5, -0.05, d) * (1 - sm(0.25, 0.65, d)));   // (down again as soon as it has hit: her face for the gasp)
    wipe = Math.max(wipe, sm(1.1, 1.35, d) * (1 - sm(2.3, 2.8, d)));
    gasp = Math.max(gasp, sm(0.08, 0.3, d) * (1 - sm(1.3, 2.4, d))); }
  const live = 1 - sm(T_STILL - 0.4, T_STILL + 0.4, t), free = (1 - sm(T_CLENCH - 0.7, T_CLENCH - 0.3, t)) * sm(T_SPRAY - 0.5, T_SPRAY, t);
  // the fake-outs: as the lips dilate she shrinks back from it, arm half up; and while it toys with her she watches it, chin up, breath shaking
  let fk = 0; for (const [tb, tg] of SPR_FAKES) { const d = t - tg; if (d > -0.9 && d < 1.2) fk = Math.max(fk, sm(-0.55, -0.15, d) * (1 - sm(0.25, 0.9, d))); }
  sh = Math.max(sh, 0.55 * fk);
  const watch = sm(T_SPRAY + 0.3, T_SPRAY + 1.0, t) * (1 - sm(T_CLENCH - 0.5, T_CLENCH, t)) * (1 - Math.max(fl, sh, wipe)) * live;
  if (watch > 0) { P.headX += 0.2 * watch; P.mouth = Math.max(P.mouth || 0, (0.3 + 0.1 * Math.sin(t * 6.3)) * watch); P.fear = Math.max(P.fear || 0, 0.8 * watch); }
  if (fk > 0) { P.spine += 0.14 * fk * free; P.headX -= 0.12 * fk; P.fear = Math.max(P.fear || 0, fk); P.mouth = Math.max(P.mouth || 0, 0.5 * fk); }
  fl *= live; gasp *= live;
  // the flinch: head down and turned from the side it hit, shoulders hunched in
  if (fl > 0) { const fb = fl * free; P.headX -= 0.32 * fl; P.headY = (P.headY || 0) - 0.3 * turn * fl; P.spine += 0.12 * fb;   // (bound, only her head flinches: her shoulders
    P.lSh = [P.lSh[0], P.lSh[1] + 0.12 * fb]; P.rSh = [P.rSh[0], P.rSh[1] - 0.12 * fb]; }                                     // dragged B's grip into the shut wall, 66.15)
  if (gasp > 0) { P.mouth = Math.max(P.mouth || 0, 0.75 * gasp); P.headX += 0.12 * gasp * (1 - fl); }
  P.squint = Math.max(P.squint || 0, Math.max(0.95 * fl, 0.75 * sh, 0.85 * wipe, 0.5 * gasp) * live);
  P.fear = Math.max(P.fear || 0, Math.max(sh, fl, gasp) * live);
  // the right hand (free until the clench): shield, wipe, claw
  const wS = sh * free, wW = wipe * free * (1 - sh), cyc = 1.35, ph = ((t - T_SPRAY) / cyc % 1 + 1) % 1, ci = Math.floor((t - T_SPRAY) / cyc);
  let rec = 0; for (const [th] of SPR_HITS) { const d = t - th; if (d > -0.8 && d < 2) rec = Math.max(rec, sm(-0.8, -0.3, d) * (1 - sm(1.1, 1.7, d))); }   // (no clawing just before and after a hit: she cowers, gasps)
  const wC = free * live * sm(T_SPRAY + 0.2, T_SPRAY + 0.7, t) * (1 - Math.max(sh, wipe)) * (1 - 0.6 * fl) * (1 - rec);
  const w = Math.max(wS, wW, wC); if (w < 0.01) return P;
  const tgt = _rxA.set(0, 0, 0); let tw = 0;
  if (wS > 0) { tgt.addScaledVector(tnBodyPt(P, 0.0, 0.86, 0.2, _rxB), wS); tw += wS; }                    // the forearm up over her brow (her face under it)
  if (wW > 0) { tgt.addScaledVector(tnBodyPt(P, 0.06 * Math.sin(t * 8.5), 0.7, 0.17, _rxB), wW); tw += wW; }   // her wrist over her eyes
  if (wC > 0) { const e = 0.35 + 0.25 * hash(ci, 431), lat = 0.18 * (hash(ci, 432) - 0.5);                // the wall over her: reach, drag down, lose it
    const reach = sst(ph / 0.3), drag = sst((ph - 0.3) / 0.5), back = sst((ph - 0.82) / 0.18);
    tnShoulder(P, 1, _rxC); _rxB.copy(_rxC).addScaledVector(away, -0.5).addScaledVector(side, lat).addScaledVector(_Y, e - 0.28 * drag);
    _rxB.lerp(_rxC.addScaledVector(away, -0.15).addScaledVector(_Y, -0.1), 1 - reach + back * 0.85);
    tgt.addScaledVector(_rxB, wC); tw += wC; }
  tgt.multiplyScalar(1 / tw);
  const hint = tnBodyPt(P, 0.7, -0.35, 0.25, _rxC).sub(P.hip).normalize();
  const cur = P.ikR && P.ikR.w > 0 ? P.ikR : null;
  P.ikR = cur ? { p: cur.p.clone().lerp(tgt, w), w: Math.max(cur.w, w), hint: cur.hint.clone().lerp(hint, w).normalize() } : { p: tgt.clone(), w, hint: hint.clone() };
  return P;
}
try { const _pose1 = pose; pose = function (t) { return sprReact(_pose1(t), t); }; } catch (e) {}
try { window.__spr = { cls: () => [T_CLS0, T_CLS1, T_SURF, typeof T_SUB !== "undefined" ? T_SUB : null], m: spwMeshes, P: (t) => { const P = pose(t); return [t, P.ikL ? +P.ikL.w.toFixed(2) : -1, P.ikR ? +P.ikR.w.toFixed(2) : -1, +(P.fear||0).toFixed(2), P.stoW ? +P.stoW.crush.toFixed(2) : -1]; }, SPW, NZ, rec: (on) => { SPR_REC = on ? [] : null; return SPR_REC; }, recGet: () => SPR_REC, wallGap: (x, y, z) => { const a = [x, y, z]; return tnWallGap(a, 0, 0.5); }, wallGrid: () => tnWallGrid(), tents: () => (typeof tents !== "undefined" ? tents : []), SPR_HITS, SPR_SPIT, SPR_CUES, sprCoat, dbg: SPR_DBG, st: SPW_ST, T_SPRAY, H: SPW_H, sphC }; } catch (e) {}
evbInit();   // (round 19, 12dx)
/* ======== round 19 (acid18): the everter sequence (EVS_ON, localStorage snaptrap-evseq; EVS_X s from T_EVS0, before "The everter (close)") ========
   A (S1) unrolls out of its sheath in a held close-up, ring by ring, its lips peeling back off a ring of hooks, pulsing; she sees it. It slithers
   in at her face; she backs to the wall and her legs give (lab18's herPinned). It rears, weaving, its mouthparts working and swelling (a
   fake-out). B (S2) comes out of its own wall on her right and probes in: its mouth hangs 5-8 cm off her face, trembling slowly, drooling, and
   never touches; she turns away. It draws off. A spews onto the wall by her left shoulder, B by her right hip: it splashes onto her. Then the
   roof's sphincter head (S4) lets go a deluge over her, her arms over her face. Pure in t. Frame EVQ: origin on the wall behind her, 0.9 m over
   the acid; x her right, y up, z out into the chamber. The tentacles hold only her wrists, ankles and waist; nothing touches her face. */
const EVS_AZ = Math.PI,   // (the wall right behind where she stands: she backs about a metre)
  EVS_D = new V().addScaledVector(away, Math.cos(EVS_AZ)).addScaledVector(side, Math.sin(EVS_AZ)).setY(0).normalize();
const EVQ = { t: null, o: new V(), x: new V(), z: new V() };
function evsQ(t) { if (EVQ.t === t) return EVQ; EVQ.t = t;   // (the analytic chamber, as the clench closes it: pure in t)
  const c = stoClenchAt(t), ax = STO_R.x * (1 - STO_CX * c), ay = STO_R.y * (1 - STO_CY * c), az = STO_R.z * (1 - STO_CX * c), dy = poolYAt(t) + 0.9 - STO.y;
  const rho = Math.sqrt(Math.max(0.05, 1 - (dy / ay) * (dy / ay))) / Math.hypot(EVS_D.x / ax, EVS_D.z / az);
  EVQ.o.copy(STO).addScaledVector(EVS_D, rho - 0.02); EVQ.o.y = STO.y + dy; EVQ.z.copy(EVS_D).negate(); EVQ.x.copy(rightOf(Math.atan2(EVQ.z.x, EVQ.z.z))); return EVQ; }
const evsPt = (t, x, y, z, out) => { const Q = evsQ(t); return (out || new V()).copy(Q.o).addScaledVector(Q.x, x).addScaledVector(Q.z, z).add(_evsU.set(0, y, 0)); }, _evsU = new V();
const evsOn = (t) => EVS_ON && escapeAt === null && t > T_EVS0 && t < T_EVS1, evsU = (t) => t - T_EVS0;
/* (12c, sph18; tools) 0..1 while the beat drives her: from her first sight of A to the hand-back */
const EVS_E = EVS_X - BURN_X;   // (face20: the sequence's own end; "Her face: it burns" is added after it, so everything here ends where it did)
function evSeqW(t) { if (!evsOn(t)) return 0; const u = evsU(t); return sst((u - EVS.face) / 0.8) * (1 - sst((u - EVS_E + 1.2) / 1.2)); }
const evsSlump = (u) => sst((u - EVS.slump) / 0.8) * (1 - 0.6 * sst((u - EVS_E + 1.5) / 1.4));
/* her face, roughly, where the beat puts her (for what she reacts to; the heads use her real head) */
const evsFace = (t, u, out) => evsPt(t, 0.02, 0.6 - 0.5 * evsSlump(u), 0.2 + 0.1 * evsSlump(u), out);
/* ---- the heads: their head point (h*, the stalk's end) and aim (a*) in the frame, its eversion e (of its full length), its lips (l) ---- */
const EVA0 = { hx: -0.35, hy: 0.85, hz: 1.35, ax: -0.1, ay: 0.6, az: 0.6, e: 0.0, l: 0 };   // (A's root is high in front of her and to her left, about (-0.45, 1.05, 2.4))
const EVA = [
  [EVS.come, 1.6, 0.95, { hx: -0.2, hy: 0.42, hz: 0.75, ax: 0, ay: 0.15, az: 0.3 }],                   // it slithers in at her face
  [EVS.wall + 0.3, 1.0, 0.9, { hy: 0.26, hz: 0.62, ay: -0.02, az: 0.12 }],                                         // and follows her down
  [EVS.rear, 0.9, 0.85, { hx: -0.42, hy: 0.72, hz: 0.95, ax: -0.05, ay: 0.0, az: 0.15 }],              // it rears back over her
  [EVS.bIn - 0.3, 1.2, 0.9, { hx: -0.62, hy: 0.68, hz: 1.02 }],                                        // and gives B room
  [EVS.aSpew - 1.2, 0.8, 0.85, { hx: -0.58, hy: 0.52, hz: 0.78, ax: -0.16, ay: -0.12, az: 0.18 }],     // it turns on her left shoulder
  ...(SPEW21_LS && SPHD ? [[EVS.aSpew - 0.62, 0.5, 0.9, { hx: -0.74, hy: 0.7, hz: 0.98 }], [EVS.aSpew + 0.02, 0.3, 0.8, { hx: -0.8, hy: 0.74, hz: 1.05 }]] : []),   // (round 21, spew21: it rears back to fire: its head draws off up and to her left, and recoils a little with the surge; the gout crosses the gap in view)
  [EVS.aSpew + 1.6, 1.4, 0.95, { hx: -0.72, hy: 0.78, hz: 1.12 }],
];
const EVB0_ = { hx: 0.85, hy: 0.78, hz: 1.65, ax: 0.3, ay: 0.3, az: 0.5, e: 0.0, l: 0 };   // (B's root: in front of her to her right, about (1, 0.9, 2.6))
const EVBK = [
  [EVS.bIn + 0.4, 1.3, 0.95, { hx: 0.56, hy: 0.3, hz: 0.66 }],   // (far enough back that its proboscis is half out, hooks first)                                        // B comes in from her right
  [EVS.bOut, 0.9, 0.9, { hx: 0.8, hy: 0.48, hz: 0.88 }],                                               // and draws off
  [EVS.bSpew - 1.0, 0.7, 0.85, { hx: 0.72, hy: 0.28, hz: 0.76, ax: 0.42, ay: -0.3, az: 0.05 }],        // aims at the wall by her hip
  [EVS.bSpew + 1.5, 1.4, 0.95, { hx: 0.9, hy: 0.58, hz: 1.05 }],
];
/* (spwFrame) the beat lets A and B reach further from their roots, and holds them out (no drawing back between their gushes) */
const evsLen = (i, t) => !EVS_ON || i > 1 || !(t > T_EVS0 - 1 && t < T_EVS1 + 1.5) ? 1 : 1 + (i ? 0.55 : 0.3) * sst((t - T_EVS0 + 0.5) / 1.0) * (1 - sst((t - T_EVS1 + 0.3) / 1.5));
const evsHold = (t) => !(t > T_EVS0 - 1 && t < T_EVS1 + 1) ? 0 : sst((t - T_EVS0 + 0.6) / 0.8) * (1 - sst((t - T_EVS1 + 1.2) / 1.2));
const _evsA = {}, _evsB = {};
const evsTrackA = (u) => evbTrack(EVA, u, Object.assign(_evsA, EVA0)), evsTrackB = (u) => evbTrack(EVBK, u, Object.assign(_evsB, EVB0_));
/* (12dy) how far A or B is everted now (m of its 0.42), its lips peeled back (0..1) and its pulse (0..1); null when the beat does not drive it */
function spwEvertAt(i, t) {
  if (!evsOn(t) || i > 1) return null; const u = evsU(t), pulse = Math.pow(0.5 + 0.5 * Math.sin(u * 4.4 + i), 3);
  if (i === 0) { const s = clamp((u - EVS.unroll - 0.2) / 3.1, 0, 1) * 9, f = s - Math.floor(s), ring = (Math.floor(s) + sst(Math.min(1, f * 1.7))) / 9;   // (ring by ring: a lurch, a hold)
    const e = 0.08 + 0.78 * ring - 0.12 * sst((u - EVS.rear) / 0.6) * (1 - sst((u - EVS.rear - 2.6) / 0.6)) + 0.06 * Math.sin(u * 0.8);
    const l = sst((u - EVS.unroll - 1.9) / 1.2) * (0.75 + 0.25 * sst((u - EVS.fake + 0.8) / 0.5) * (1 - sst((u - EVS.fake - 0.5) / 0.6))) * (1 - sst((u - EVS_E + 1) / 0.8));
    const rb = SPEW21_LS ? sst((u - EVS.aSpew + 0.62) / 0.45) * (1 - sst((u - EVS.aSpew - 1.5) / 0.7)) : 0;   // (spew21: its proboscis draws most of the way in as it rears back to fire)
    return { ext: 0.42 * clamp(e * (1 - 0.65 * rb), 0.02, 0.92), lips: l, pulse }; }
  const e = sst((u - EVS.bIn - 0.5) / 1.1) * (1 - sst((u - EVS.bOut) / 0.8)) * 0.78 + 0.2 * sst((u - EVS.bOut - 0.3) / 0.6);
  return { ext: 0.42 * clamp(e, 0.02, 0.9), lips: sst((u - EVS.bIn - 0.9) / 0.9) * (1 - sst((u - EVS_E + 1) / 0.8)), pulse, near: sst((u - EVS.bIn - 0.3) / 1.0) * (1 - sst((u - EVS.bOut - 0.1) / 0.4)) };
}
/* (spwFrame) out of its wall: B sinks into its own and comes out again for its turn; S4 is drawn up into the roof till the deluge */
function evsOut(i, t) {
  if (!EVS_ON || !(t > T_EVS0 - 1 && t < T_EVS1 + 1)) return 1; const u = evsU(t);
  if (i === 1) return 1 - sst(u / 1.2) * (1 - sst((u - EVS.bIn + 0.6) / 1.4));
  if (SPW[i] && SPW[i].over) return 1 - sst(u / 1.0) * (1 - sst((u - EVS.s4) / 1.0));
  return 1;
}
/* (spwFrame) A's and B's head point and aim, in place of their lanes; eased in from the lanes and back out to them */
const _evsH = new V(), _evsT = new V();
const _evsF = new V();
const _evsLk = new V(), _evsLk2 = new V(); let _evsLkT = -1;
/* round 21 (the parent, end20): her head as B and the close lens follow it: eased (0.3 s lag, at most 0.8 m/s) and without end20's acted turn
   (evsActYaw), so she can turn her face away and B pursues, its gap kept on her live skin by evsExt */
const EVS_HR = { t: -1, p: new V(), f: new V() }, _hrF = new V(), _hrY = new V(0, 1, 0);
function evsHeadRef(t) {
  const hw = headW(), f = sprHerFront(_hrF); if (typeof evsActYaw === 'function') { const a = evsActYaw(t); if (a) f.applyAxisAngle(_hrY, -a); }
  const dt = t - EVS_HR.t; if (EVS_HR.t < 0 || dt < 0 || dt > 0.2) { EVS_HR.p.copy(hw); EVS_HR.f.copy(f); }
  else if (dt > 0) { const a = 1 - Math.exp(-dt / 0.3); _skV.subVectors(hw, EVS_HR.p).multiplyScalar(a); const l = _skV.length(), mx = 0.8 * dt; if (l > mx) _skV.multiplyScalar(mx / l); EVS_HR.p.add(_skV); EVS_HR.f.lerp(f, a).normalize(); }
  EVS_HR.t = t; return EVS_HR; }
function evsLook2(t) {   // (round 21, qa19 #28: the close lens on her LIVE head and B's mouth both, eased; was a fixed point that left its mouth at the top edge on PS1)
  const st = SPW_ST[1]; _evsLk2.copy(evsHeadRef(t).p); if (st && st.on) _evsLk2.lerp(st.M, 0.4);
  if (_evsLkT < 0 || t < _evsLkT || t - _evsLkT > 0.2) _evsLk.copy(_evsLk2); else _evsLk.lerp(_evsLk2, 1 - Math.exp(-(t - _evsLkT) * 6)); _evsLkT = t; return _evsLk; }
const EVS_AA = { t: -1, ok: false, w: 0, p: new V(), v: new V(), c: new V(), T: new V() };   // (A's landing point last frame, for its lead)
function evsOutW(t) { if (!EVS_ON) return 0; const u = evsU(t); return sst((u - EVS.bOut + 0.4) / 0.3) * (1 - sst((u - EVS.bOut - 0.6) / 0.3)); }
function evsPlace(i, t, ti) {
  const u = evsU(t), w = sst((u + 0.6) / 0.8) * (1 - sst((u - EVS_E + 1.2) / 1.2)); if (w <= 0) return;
  if (i === 0) { const a = evsTrackA(u), wv = sst((u - EVS.rear) / 0.6) * (1 - sst((u - EVS.bIn - 0.4) / 0.8));   // (it weaves as it rears: slow, wide)
    evsPt(t, a.hx + 0.13 * wv * Math.sin(u * 2.6) + 0.02 * Math.sin(u * 0.9), a.hy + 0.06 * wv * Math.sin(u * 1.7 + 1) + 0.015 * Math.sin(u * 1.3), a.hz + 0.04 * wv * Math.sin(u * 2.1 + 2), _evsH);
    evsPt(t, a.ax + 0.1 * wv * Math.sin(u * 2.6 - 0.5), a.ay, a.az, _evsT);
    if (SPEW21_LS && SPW_EVX && typeof spew21Aim === 'function') { const P = spew21Aim("A"), wT = sst((u - EVS.aSpew + 0.8) / 0.3) * (1 - sst((u - EVS.aSpew - 1.9) / 0.5)), st = SPW_ST[0];   // (round 21, spew21: while A fires its mouth follows where its stream lands (spew21Aim("A"), its walk off her included), led by 0.25 s of its walk; corrected by how far its drawn mouth pointed off that line last frame (the proboscis bends on its own))
      const dt = t - EVS_AA.t; if (dt === 0) { if (EVS_AA.ok) _evsT.lerp(EVS_AA.T, EVS_AA.w); } else { const ok = P && wT > 0 && isFinite(P.x) && P.distanceTo(_evsH) < 2.5 && st && st.M.lengthSq() > 0 && st.D.lengthSq() > 0 && dt > 0 && dt < 0.2;
      if (ok) { if (EVS_AA.ok) { EVS_AA.v.subVectors(P, EVS_AA.p).divideScalar(dt); if (EVS_AA.v.length() > 2) EVS_AA.v.setLength(2); } else { EVS_AA.v.set(0, 0, 0); EVS_AA.c.set(0, 0, 0); EVS_AA.w = 0; }
        EVS_AA.w = Math.min(wT, EVS_AA.w + dt / 0.3); _skV.copy(P).addScaledVector(EVS_AA.v, 0.25).sub(st.M).normalize();
        _evsF.copy(st.D).normalize(); EVS_AA.c.addScaledVector(_evsF.sub(_skV).negate(), Math.min(1, dt / 0.25)).clampLength(0, 0.9);
        const L = Math.max(0.3, _evsT.distanceTo(_evsH)); _skV.add(EVS_AA.c).setLength(L).add(_evsH); EVS_AA.T.copy(_skV); _evsT.lerp(_skV, EVS_AA.w); }
      else if (!(dt > 0 && dt < 0.2)) EVS_AA.w = 0;
      EVS_AA.ok = !!ok; if (P && ok) EVS_AA.p.copy(P); EVS_AA.t = t; } } }
  else { const b = evsTrackB(u), nr = sst((u - EVS.brush + 0.6) / 0.6) * (1 - sst((u - EVS.bOut) / 0.9));   // (round 21, qa19 #66: it withdraws over 0.9 s, not 0.4) (its hold at her face: trembling, slow; no jitter)
    evsPt(t, b.hx + 0.006 * nr * Math.sin(u * 13.2) + 0.012 * Math.sin(u * 0.75), b.hy + 0.005 * nr * Math.sin(u * 11.1 + 1) + 0.01 * Math.sin(u * 0.6 + 2), b.hz, _evsH);
    if (nr > 0) { const Q = evsQ(t), HR = evsHeadRef(t), hw = HR.p, f = HR.f;   // (round 21, qa19 #28: square in front of her face, not over her head: its sheath out along her facing, a touch up and to its own side, so its proboscis comes straight at her face; it keeps there as she turns from it)
      _evsH.lerp(_evsT.copy(hw).addScaledVector(f, 0.78).addScaledVector(Q.x, (0.48) + 0.006 * Math.sin(u * 13.2)).add(_evsU.set(0, 0.06 + 0.005 * Math.sin(u * 11.1 + 1), 0)), nr); }   // (round 21, qa19 #28: its sheath ~1.2 m off her LIVE head, out along her facing, so its proboscis reaches the last of the way and works at 5-8 cm from her face)   // (from her side-front at her face's height: in front of her face, not between it and the lens)
    const nx = sst((u - EVS.brush + 0.6) / 0.6) * (1 - sst((u - EVS.bOut - 0.5) / 0.6));   // (and on past the hold, while face20 lets her head come forward again)
    if (nx > 0) { const hw = headW(); _evsU.subVectors(_evsH, hw); const dl = _evsU.length(), R = 0.8 * Math.min(1, nx * 3); if (dl < R && dl > 1e-4) _evsH.copy(hw).addScaledVector(_evsU, R / dl); }   // (round 21: into and out of the hold it swings round her head, never across it)
    { const nr2 = sst((u - EVS.brush + 0.6) / 0.6) * (1 - sst((u - EVS.bOut) / 0.9)), wT = sst((u - EVS.bIn + 0.9) / 0.6) * (1 - sst((u - EVS.bSpew + 1.7) / 0.6));   // (round 21, qa19 #66: its aim eased between its track and her head over 0.6 s, not switched in a frame)
      evsPt(t, b.ax, b.ay, b.az, _evsT); if (wT > 0) { _evsLk2.copy(headW()); if (nr2 > 0) { const HR = evsHeadRef(t); _evsLk2.lerp(HR.p, nr2).addScaledVector(HR.f, 0.08 * nr2); _evsLk2.y -= 0.2 * nr2; } _evsT.lerp(_evsLk2, wT); } } }   // (round 21: at her muzzle while it holds at her face)
  _sH.lerp(_evsH, w); _sTg.lerp(_evsT, w);
}
/* (spwFrameH) A and B everted as the beat says; B's mouth held 5-8 cm off her face, measured on the head as drawn */
const EVS_CLR = { t: null, min: 9 }, _evsM = new V();
/* round 21 (qa19, update 18; the parent: gate on the drawn geometry): her head's SKIN as drawn, for B's near-brush gap. bodySD's head
   shapes sit 6-10 cm outside her drawn skin round her muzzle, so the hold read 6 cm while the drawn mouth was 13-17 cm off. The skin is the
   skinned mesh with the most vertices on her head's bones (qa19's mesh: 12 detailed, 0 PS1); up to ~900 of them, posed as drawn, each frame */
let EVS_SK = null; const EVS_SKP = { t: null, n: 0, p: new Float32Array(1000 * 3), c: new V() }, _skV = new V();
function evsSkinInit() {
  let best = null, bc = 0; const hb = R.head;
  char.traverse((m) => { if (!(m.isSkinnedMesh && m.visible) || !m.skeleton) return; const S = new Set(); m.skeleton.bones.forEach((b, i) => { let q = b; while (q) { if (q === hb) { S.add(i); break; } q = q.parent; } });
    if (!S.size) return; const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight; if (!si || !sw) return; const L = [];
    for (let i = 0; i < g.attributes.position.count; i++) { let w = 0; if (S.has(si.getX(i))) w += sw.getX(i); if (S.has(si.getY(i))) w += sw.getY(i); if (S.has(si.getZ(i))) w += sw.getZ(i); if (S.has(si.getW(i))) w += sw.getW(i); if (w > 0.5) L.push(i); }
    if (L.length > bc) { bc = L.length; best = { m, L }; } });
  if (!best) return (EVS_SK = false); const st = Math.max(1, Math.ceil(best.L.length / 1000)), idx = []; for (let q = 0; q < best.L.length; q += st) idx.push(best.L[q]);
  EVS_SK = { m: best.m, idx: Int32Array.from(idx) }; }
function evsSkinPts(t) {
  if (EVS_SK === null) evsSkinInit(); if (!EVS_SK) return false; if (EVS_SKP.t === t) return true;
  const m = EVS_SK.m, P = m.geometry.attributes.position, I = EVS_SK.idx, O = EVS_SKP.p; char.updateMatrixWorld(true); let cx = 0, cy = 0, cz = 0;
  for (let q = 0; q < I.length; q++) { _skV.fromBufferAttribute(P, I[q]); m.boneTransform(I[q], _skV); _skV.applyMatrix4(m.matrixWorld); O[q * 3] = _skV.x; O[q * 3 + 1] = _skV.y; O[q * 3 + 2] = _skV.z; cx += _skV.x; cy += _skV.y; cz += _skV.z; }
  EVS_SKP.n = I.length; EVS_SKP.c.set(cx / I.length, cy / I.length, cz / I.length); EVS_SKP.t = t; return true; }
function evsSkinSD(x, y, z) { const O = EVS_SKP.p; let m = 1e9; for (let q = 0; q < EVS_SKP.n; q++) { const dx = O[q * 3] - x, dy = O[q * 3 + 1] - y, dz = O[q * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return Math.sqrt(m); }
function evsMeshGap(sp) {   // (round 21: B's mouth and proboscis AS DRAWN (every vertex of its head's meshes, less the drool string; as qa19_brush_gap) to her skin samples)
  sp.g.updateMatrixWorld(true); const C = EVS_SKP.c; let m = 9, md = 9;
  sp.g.traverse((ms) => { if (!ms.isMesh || !ms.visible || !ms.geometry) return; const G = ms.geometry, P = G.attributes.position, ix = G.index, nt = (ix ? ix.count : P.count) / 3, dr = Math.round(nt) === 182;
    const lim = isFinite(G.drawRange.count) ? Math.min(G.drawRange.count, ix ? ix.count : P.count) : (ix ? ix.count : P.count), E = ms.matrixWorld.elements;
    const one = (j) => { const x = P.getX(j), y = P.getY(j), z = P.getZ(j), wx = E[0] * x + E[4] * y + E[8] * z + E[12], wy = E[1] * x + E[5] * y + E[9] * z + E[13], wz = E[2] * x + E[6] * y + E[10] * z + E[14];
      const dx = wx - C.x, dy = wy - C.y, dz = wz - C.z; if (dx * dx + dy * dy + dz * dz > 0.2) return; const d = evsSkinSD(wx, wy, wz); if (dr) { if (d < md) md = d; } else if (d < m) m = d; };
    if (ix) { for (let i = 0; i < lim; i++) one(ix.getX(i)); } else for (let j = 0; j < lim; j++) one(j); });
  return Math.min(m - 0.004, md + 0.015); }   // (the drool string counted too, kept 3 cm and more off her: qa19 #66)
function evsMouthClear(sp, k) {   // her body's nearest approach to B's proboscis and mouth, as drawn (m, surface to surface)
  const g = sp.g.position; if (sp.skinT === true && EVS_SKP.n) {   // (round 21: against her drawn head skin, the mouth's radius calibrated on qa19's drawn-mesh gap)
    return evsMeshGap(sp); }
  let m = bodySD(sp.Mw.x, sp.Mw.y, sp.Mw.z) - 0.05 * k;
  if (sp.PNB > 1) for (let j = Math.max(0, sp.PNB - 24); j < sp.PNB; j += 2) { const c = sp.PC[j]; m = Math.min(m, bodySD(g.x + c.x * k, g.y + c.y * k, g.z + c.z * k) - 0.03 * k); }
  return m; }
const EVS_EXMAX = SPR_PS1 ? 0.7 : 0.5;   // (round 21: the longest B's proboscis reaches after her face (in its head's units: PS1's heads are drawn smaller, so further))
function evsExt(S, i, t, sp, k, c, n) {
  const ev = sp.evx ? spwEvertAt(i, t) : null; sp.evF = -1; sp.evL = 0; sp.evP = 0; if (!ev) return;
  const u = evsU(t), w = sst((u + 0.4) / 0.6) * (1 - sst((u - EVS_E + 0.9) / 0.8)); sprHerPt("head", _hT0, _evsM);
  const reach = (m) => clamp((_hT0.distanceTo(_evsM) - m) / 0.85 / k - 0.19, 0.008, 0.42);   // (the length that brings its mouth to m off her face, sagging as it does)
  let E = Math.min(ev.ext, reach(0.13)); if (i === 1 && ev.near > 0) E = lerp(E, reach(0.07), ev.near);
  E = lerp(sp.maxExt, Math.min(E, sp.capM ?? 0.42), w); sp.evL = ev.lips * w; sp.evP = ev.pulse; sp.evF = Math.max(0.008, E);
  if (i === 1 && sp.evRt && sp.evRt.t < t && t - sp.evRt.t < 0.1) sp.evF = ev.near > 0.5 && evsU(t) < EVS.bOut ? Math.min(sp.evRt.e, (sp.capM ?? 0.42) < 0.42 ? sp.capM : EVS_EXMAX) : clamp(sp.evF, sp.evRt.e - 0.025, sp.evRt.e + 0.025);   // (and at her face it keeps last frame's length, changed below only as her face moves: from reach() each frame it see-sawed 3.5 cm a frame)   // (round 21, qa19 #66: B's length no faster than 3.5 cm a frame on every path (it dropped 40 cm in a frame as its hold ended); it still draws in at once where it must, below)
  sp.maxExt = sp.evF;
  if (i !== 1) return;
  SPHD.frame(sp, c, t, SPW_PC, SPW_PR, n, SPW_BG, k);   // (B: drawn, measured; drawn shorter where it would come inside 5 cm of her)
  sp.skinT = ev.near > 0.05 && evsSkinPts(t);
  let m = evsMouthClear(sp, k); EVS_CLR.t = t; EVS_CLR.min = m; if (m >= 0.06 && m <= 0.065) sp.evPv = { t, e: sp.evF };
  let lo = 0.008, hi = sp.evF;
  if (m >= 0.06) { if (!(ev.near > 0.5 && evsU(t) < EVS.bOut && m > 0.065)) { sp.evRt = { t, e: sp.evF }; return; }   // (round 21, qa19 #28: at her face it also reaches out after her as she draws her head away: never more than 7 cm off)
    lo = sp.evF; hi = Math.min((sp.capM ?? 0.42) < 0.42 ? sp.capM : EVS_EXMAX, EVS_EXMAX, Math.max(lo, sp.evPv && sp.evPv.t < t && t - sp.evPv.t < 0.1 ? sp.evPv.e : 0) + 0.06); if (hi <= lo + 0.004) { sp.evRt = { t, e: sp.evF }; return; } sp.maxExt = Math.max(sp.maxExt, hi); }   // (12dy draws min(maxExt, evF): the probes must be drawn as long as they ask)   // (the longest it can be and keep 5.2 cm off her: bisected, so it never overshoots back)
  for (let it = 0; it < 6; it++) { sp.evF = 0.5 * (lo + hi); SPHD.frame(sp, c, t, SPW_PC, SPW_PR, n, SPW_BG, k); m = evsMouthClear(sp, k); if (m >= 0.06) lo = sp.evF; else hi = sp.evF; }   // (round 21: 6.2 cm, mid of the 5-8 cm near-brush)
  if (sp.evRt && sp.evRt.t < t && t - sp.evRt.t < 0.1) { const pe = sp.evRt.e, cl = clamp(lo, pe - 0.035, pe + (ev.near > 0.5 && evsU(t) < EVS.bOut ? 0.05 : 0.035));   // (round 21, qa19 #66: its length no faster than 3.5 cm a frame, unless it must draw in to keep off her)
    if (cl !== lo) { const keep = sp.evF; sp.evF = cl; sp.maxExt = Math.max(sp.maxExt, cl); SPHD.frame(sp, c, t, SPW_PC, SPW_PR, n, SPW_BG, k); if (evsMouthClear(sp, k) >= 0.056 || cl < lo) lo = cl;
      else { let a0 = lo, a1 = cl; for (let q = 0; q < 5; q++) { sp.evF = 0.5 * (a0 + a1); SPHD.frame(sp, c, t, SPW_PC, SPW_PR, n, SPW_BG, k); if (evsMouthClear(sp, k) >= 0.056) a0 = sp.evF; else a1 = sp.evF; } lo = a0; }   // (it draws in only as far as it must to keep 5.4 cm off her (qa19's 5 cm, less its 0.4 cm spread): it fell back 11 cm in a frame to the 6.2 cm length)
      sp.evF = keep; } }
  sp.evRt = { t, e: lo };
  sp.evF = lo; sp.evPv = { t, e: lo }; sp.maxExt = Math.max(sp.maxExt, lo); SPHD.frame(sp, c, t, SPW_PC, SPW_PR, n, SPW_BG, k); EVS_CLR.min = evsMouthClear(sp, k);
}
/* (sprHerPt) the wall beside her, where A and B spew: it splashes onto her shoulders, arms and legs, never full onto her face */
function evsWallPt(part, out) { const t = EVQ.t ?? 0, u = evsU(t), s = evsSlump(u); return part === "@A" ? evsPt(t, -0.4, 0.42 - 0.62 * s, 0.05, out) : evsPt(t, 0.42, -0.1 - 0.4 * s, 0.06, out); }
/* ---- her: lab18's herPinned ---- */
const _evsP = { w: 0, wall: new V(), face: new V(), back: 0, slump: 0, disgust: 0, hit: 0, flinch: 0, wr: 0, seed: 19.7 };
function evsHitEnv(u) { let h = 0; for (const [a, hold] of [[EVS.aSpew + 0.1, 1.3], [EVS.bSpew + 0.12, 0.75], [EVS.deluge + 0.1, 1.9]]) h = Math.max(h, (END20 ? sst((u - a + 0.05) / 0.24) : sst((u - a) / 0.1)) * (1 - sst((u - a - hold) / 0.3)));
  if (END20) h = Math.max(h, 0.62 * sst((u - EVS.aSpew + 1.5) / 0.7) * (1 - sst((u - EVS.deluge - 2.0) / 0.3)));   /* (end20, qa19 #40: between the spews the curl let go (upright for a sample at 110.30) and before the first she stood casual, then whipped into it: she cowers from the first threat (1.5 s before A spews: 0.75 s left her casual for the first 0.3 s of \"It spews by her\", qa19) through the deluge, and each hit curls her harder on top of that) */
  return h; }   // (end20: her curl under each spew comes in over 0.24 s, from 0.05 s before it lands, not in two frames)
/* end20 (round 21, with spew21's impacts): she takes the three spews. herPinned's `hit` only curls her; the critic: "she hardly moves".
   A, the direct hit (a pressurised rope on the top and back of her left shoulder, from her left, above and in front, 1.3 s, hardest in its
   first 0.3 s, then three gobbets): that shoulder is driven down and back, she is shoved to her right and turned away to her right, and
   held there under it. B (on the wall by her head on her right; its splash reaches her 0.4 s on, 0.5 s, strength 0.4): a duck away to her
   left. The deluge (a column from straight above onto her upper back, 1.9 s, then four slugs): weight: pressed down and forward, her legs
   folding, sagging lower all through it. Envelopes only (attack 0.14 .. 0.16 s, no pulses: no tremble); pure in t */
const EVS_ROLL = 1, _eiO = new V(), _eiR = new V(), _eiF = new V(), _eiD = new V();
function evsImpact(P, t, w) {
  const u = t - T_EVS0, win = (a, at, hold, rel) => sst((u - a) / at) * (1 - sst((u - a - hold) / rel)), kk = (a, s) => s * sst((u - a) / 0.14) * (1 - sst((u - a - 0.16) / 0.34));   // (a shove and back, eased: kick()'s spring start whipped her arms 60 degrees in a frame)
  const a0 = EVS.aSpew + 0.13, d0 = EVS.deluge + 0.14;
  const A = w * (win(a0, 0.24, 1.3, 0.5) * (1 + 0.3 * (1 - sst((u - a0 - 0.1) / 0.3))) + kk(EVS.aSpew + 1.42, 0.3) + kk(EVS.aSpew + 1.61, 0.25) + kk(EVS.aSpew + 1.92, 0.2));
  const B = w * 0.4 * win(EVS.bSpew + 0.4, 0.22, 0.5, 0.4), sag = sst((u - d0) / 1.9);
  const D = w * (win(d0, 0.26, 1.9, 0.8) * (0.7 + 0.3 * sag) + kk(EVS.deluge + 2.12, 0.35) + kk(EVS.deluge + 2.5, 0.3) + kk(EVS.deluge + 2.95, 0.25) + kk(EVS.deluge + 3.5, 0.2));
  /* (qa20 Q50, content: the deluge must never pour onto her upturned face. She sees the roof's bulb open (one glance up, under 0.25 s, over
     0.2 s before any fluid), then ducks hard: chin to her chest, both forearms crossed over the crown of her head, shoulders hunched, curled:
     down and hidden before first contact (deluge + 0.14), down through the whole flow and its slugs' start, lifting only after it stops) */
  const G = 0, K = 0;   // (the glance and the duck: evsGuard, below, on its own clock)
  /* (qa19 40, "It spews by her": at herPinned's hit of 0.62 she knelt upright, elbows out and her hands at her chest: it read as hands on
     her hips until A fired. Over the 0.35 s before that shot's cut (so the close-up before it keeps her face) and on to the roof's glance she cowers: curled, her head down and turned from it, sunk a little,
     both forearms up in front of her face with her elbows in and down) */
  const C = w * sst((u - EVS.aSpew + 0.95) / 0.35) * (1 - sst((u - EVS.deluge + 0.75) / 0.3));
  if (C > 0) { P.spine += 0.22 * C; P.pitch += 0.08 * C; P.headX = Math.min(0.75, P.headX + 0.22 * C); P.hip.y -= 0.04 * C;
    for (const sg of [-1, 1]) { const k = sg > 0 ? "ikR" : "ikL", o0 = P[k]; if (!o0 || !o0.p) continue; const tg = tnBodyPt(P, 0.07 * sg, 0.6 - 0.02 * sg, 0.3);
      P[k] = { p: o0.p.clone().lerp(tg, 0.75 * C), w: lerp(o0.w, 1, C), hint: (o0.hint ? o0.hint.clone().normalize() : new V(0, -1, 0)).lerp(new V(0, -1, 0).add(tnBodyPt(P, -0.15 * sg, 0, 0.1, _eiD).sub(P.hip)).normalize(), C) }; } }
  if (!(A > 0 || B > 0 || D > 0 || G > 0 || K > 0 || C > 0)) return P;
  const o = tnBodyPt(P, 0, 0, 0, _eiO), r = tnBodyPt(P, 1, 0, 0, _eiR).sub(o).setY(0), f = tnBodyPt(P, 0, 0, 1, _eiF).sub(o).setY(0); if (r.lengthSq() < 1e-6 || f.lengthSq() < 1e-6) return P; r.normalize(); f.normalize();
  const dp = _eiD.set(0, 0, 0).addScaledVector(r, 0.1 * A - 0.05 * B).addScaledVector(f, 0.03 * D); dp.y = -(0.07 * A + 0.02 * B + (0.04 + 0.05 * sag) * D);
  const y0 = P.hip.y; P.hip.add(dp); P.hip.y = Math.max(P.hip.y, Math.min(y0, poolYAt(t) + 0.2)); dp.y = P.hip.y - y0;
  const ta = 0.45 * A - 0.2 * B, ca = Math.cos(ta), sa = Math.sin(ta); P.yaw += wrapA(Math.atan2(f.x * ca + r.x * sa, f.z * ca + r.z * sa) - Math.atan2(f.x, f.z));   // (turned away to her right under A; to her left from B's splash)
  P.roll += EVS_ROLL * (0.26 * A - 0.12 * B); P.spineZ = (P.spineZ || 0) + EVS_ROLL * (0.16 * A - 0.08 * B);   // (her left shoulder driven down)
  P.spine += 0.16 * A + 0.1 * B + 0.3 * D; P.pitch += 0.08 * A + 0.2 * D; P.headX = Math.min(0.8, P.headX + 0.12 * A + 0.22 * D); P.headZ = (P.headZ || 0) + EVS_ROLL * (0.2 * A - 0.15 * B);
  P.lKnee += 0.3 * D + 0.12 * A; P.rKnee += 0.3 * D + 0.06 * A; P.lHip -= 0.22 * D; P.rHip -= 0.22 * D;
  for (const k of ["ikL", "ikR"]) if (P[k] && P[k].p) P[k] = Object.assign({}, P[k], { p: P[k].p.clone().add(dp) });   // (her shielding arms go with her)
  P.squint = Math.max(P.squint || 0, Math.min(1, A + D)); return P;
}
/* (the parent's ruling on the after-slugs: her guard stays up, head low, until the last slug (deluge + 3.5), flinching at each, and she lifts
   only after. On its own clock, not the pin's weight: the pin lets go from deluge + 1.3 and the beat ends at + 2.6) */
/* (face20's "Her face: it burns", EVS_E .. EVS_X, lens fixed 0.8 m off her left-arm side: the stock pose there beat at the wall and her fist
   swung across her face. She is hunched, both arms drawn in and low (under her collarbone line), her left forearm held in front of her where
   she can look at it; her head lifts out of the duck over the first 0.3 s, dips to the forearm from 0.95 s, one shudder at 1.1 s (a single
   eased heave, no tremble). Hands back over the 0.5 s round the sequence's end */
function evsBurn(P, u) {
  const v = u - EVS_E, W = sst((v + 0.35) / 0.34) * (END20 ? (t < T_EVS1 ? 1 : 0) : 1 - sst((u - EVS_X + 0.1) / 0.5)), tn = sst(v / 0.2);   /* (she is up and still, facing straight, ON the cut: mid-lift there, the lens took whichever way her head pointed on the frame it first ran, and at 30 fps that was behind her; she turns to her hand after it: tn) */   // (from 0.3 s before the cut: face20's lens is set from the way her face points on the shot's first frame, and tucked past straight down that was behind her)
  if (!(W > 0)) return P;
  /* (the parent, from wear20's clip: with both arms down the eaten cuff and the holed fur never entered the frame. Her LEFT forearm comes up
     beside her jaw, the back of the hand out; she stares at it for half a second as it smokes, then her face flinches away from it (beside
     her face, never over it). Her right arm stays down at her side) */
  const stare = 1 - sst((v - 0.5) / 0.22), fl = 1 - stare, sh = sst((v - 0.5) / 0.12) * (1 - sst((v - 0.66) / 0.3));
  P.headX = lerp(P.headX, 0.1 * stare - 0.14 * fl + 0.06 * sh, W); P.pitch = lerp(P.pitch, 0.16, W);   // (her trunk comes up too: left at the duck's lean (45 degrees down) the lens saw the back of her head)
  P.headY = lerp(P.headY, EVS_BURN_HY * (0.2 * stare * tn - 0.16 * fl), W); P.headZ = lerp(P.headZ || 0, -0.12 * EVS_BURN_HY * fl, W);
  P.spine = lerp(P.spine, 0.2 + 0.08 * sh, W); P.spineZ = lerp(P.spineZ || 0, 0, W); P.hip.y -= 0.02 * sh * W;
  for (const sg of [-1, 1]) { const k = sg > 0 ? "ikR" : "ikL", o0 = P[k], tg = sg < 0 ? tnBodyPt(P, -0.27 - 0.03 * fl, 0.66 - 0.04 * fl + 0.01 * sh, 0.01 + 0.02 * fl)   /* (the parent: 19 cm back, beside her ear and behind her face's plane: it filled a fifth of the frame as a dark block close to the lens) */   /* (wear20 / the parent: 7 cm further to her left and 4 cm higher: off her bandana, the dark wall behind the forearm from the burn's lens) */ : tnBodyPt(P, 0.2, 0.14 - 0.015 * sh, 0.1);
    /* (armIK's hint is the hinge's axis, the elbow goes to hint x d: her left elbow down and a little out, so the forearm stands up beside her face) */
    const d = tg.clone().sub(tnShoulder(P, sg, _eiD)).normalize(), el = tnBodyPt(P, 0.25 * sg, -1, -0.1, new V()).sub(P.hip).normalize(), hn = d.cross(el);
    P[k] = { p: o0 && o0.p ? o0.p.clone().lerp(tg, W) : tg, w: o0 ? lerp(o0.w, 1, W) : W, hint: o0 && o0.hint ? o0.hint.clone().normalize().lerp(hn.normalize(), W) : hn, open: sg < 0 ? W : 0 }; }   // (open: her burnt hand's fingers splayed and hooked, not a fist; 11_apply_pose)
  return P;
}
const EVS_BURN_HY = -1;   // (the sign of headY that turns her face to her left hand)
function evsGuard(P, t) {
  const u = t - T_EVS0; if (u < EVS.deluge - 0.8 || u > EVS.deluge + 4.5) return P; if (BURN_X > 0 && u > EVS_E - 0.4) evsBurn(P, u);
  const G = 0.8 * sst((u - EVS.deluge + 0.8) / 0.24) * (1 - sst((u - EVS.deluge + 0.56) / 0.3))   /* (batch 27, played frames: the glance up was 63 degrees up in 0.1 s, held 0.02 s, and down in 0.12 s: a twitch, and the way down fell on the cut to the wide, her head turning 10 .. 12 degrees a frame through that shot's first five frames. Now up over 0.24 s and down over 0.3 s into the duck, a fifth less far) */, K = sst((u - EVS.deluge + 0.47) / 0.3) *   /* (qa20: her head went down 0.1 .. 0.2 s after the column landed: the glance and the duck 0.25 s earlier, down before contact) */ (1 - (BURN_X > 0 ? sst((u - EVS_E + 0.35) / 0.34) : sst((u - EVS.deluge - 3.7) / 0.7)));   // (with face20's "Her face: it burns" (from EVS_E): the guard comes down as that shot opens)
  const kk = (a, s) => s * sst((u - a) / 0.14) * (1 - sst((u - a - 0.16) / 0.34)), F = K * (kk(EVS.deluge + 2.12, 1) + kk(EVS.deluge + 2.5, 0.9) + kk(EVS.deluge + 2.95, 0.8) + kk(EVS.deluge + 3.5, 0.7));
  P.spine += 0.14 * F; P.pitch += 0.05 * F; P.hip.y -= 0.035 * F;   // (a flinch under each slug)
  if (G > 0 || K > 0) { P.headX = lerp(P.headX - 1.1 * G, 0.85, K); P.headY = lerp(P.headY, 0, Math.max(G, K)); P.headZ = lerp(P.headZ || 0, 0, K); P.spine += 0.22 * K; P.pitch += 0.1 * K;
    for (const sg of [-1, 1]) { const k = sg > 0 ? "ikR" : "ikL", o0 = P[k], cr = tnBodyPt(P, -0.07 * sg, 0.59 + 0.025 * sg, 0.3);   // (each wrist over the crown, past the middle: crossed, the right one on top)
      P[k] = { p: o0 && o0.p ? o0.p.clone().lerp(cr, K) : cr, w: o0 ? lerp(o0.w, 1, K) : K, hint: o0 && o0.hint ? o0.hint : new V(0, -0.9, 0) }; } }
  return P;
}
/* end20 (the parent's by-eye pass, 98 .. 150): between her reactions she was a statue: her joints turned 4 .. 15 degrees a second on average
   for 2.4 s under the rearing everter (107.0 .. 109.4), 2.5 s in the close-up while B's head goes by (110.0 .. 112.4), in the cower's hold
   (113.5, 114.5), crouched under the deluge (117.0 .. 117.9) and through the burn's stare (119.0 .. 119.9). She breathes: a sharp breath in
   and a slower one out, 1.4 a second (the taunt's is 1.3), her chest heaving forward from the wall and her head riding it, with a slow
   shift of her weight under it. A heave, not a tremble; pure in t; from EVS.face + 1.0 to the sequence's end, eased in and out. */
function evsBreathe(P, t) {
  const u = t - T_EVS0, a = sst((t - T_FALL - 3.5) / 1.0) * (1 - sst((u - EVS_X + 0.35) / 0.35)); if (!(a > 0)) return P;   /* (batch 26, the parent: the same measure over the stomach before the everters found her as still: 9 .. 10 degrees a second at 74.5 .. 75.4 (stood hunched, arms folded), 5 .. 9 through the face close-up 87.1 .. 88.3, 10 .. 17 over 93 .. 95, 15 at 97 and 100: she breathes from 3.5 s after the fall, not only from EVS.face + 1) */
  const ph = 2 * Math.PI * 1.4 * u, br = 0.5 + 0.5 * Math.sin(ph + 0.6 * Math.sin(ph)), sw = Math.sin(2 * Math.PI * 0.37 * u + 1), sw2 = Math.sin(2 * Math.PI * 0.29 * u + 2.2);
  /* (the parent: x 1.5, and at her shoulders and head more than her chest: fear's panting. The rig has no collar bones: her trunk rocks
     back a little on each breath, which lifts her shoulders, her arms ride up with them and her head lifts) */
  P.spine += 0.075 * a * br; P.pitch -= 0.03 * a * br; P.headX -= 0.075 * a * br; P.spineZ = (P.spineZ || 0) + 0.03 * a * sw; P.headZ = (P.headZ || 0) + 0.035 * a * sw2; P.headY += 0.03 * a * sw;
  for (const k of ["ikL", "ikR"]) if (P[k] && P[k].p) { const q = P[k].p.clone(); q.y += 0.016 * a * br; P[k] = Object.assign({}, P[k], { p: q }); }
  return P;
}
/* end20 (the parent, batch 24): breathing alone is not acting. Small acted beats in each still stretch, each eased, pure in t:
   R, under the rearing everter (EVS.rear .. bIn): she presses back and down by degrees and her right hand creeps up the wall for purchase;
   N, the near-brush (bIn .. bOut): she turns her face away from B's mouth by degrees, chin tucked, leaning from it, the far hand coming up
      between them (in front of her near shoulder, short of it); F, a hard flinch as it weaves closest (EVS.brush);
   T, the cower: her arms tighten over her head on each wind-up (A's, then B's);
   W, under the deluge: beaten down a little further by its weight, then one shudder;
   Cr, after the burn (the sequence's end .. the clench): the arm she held out comes in and cradles the burnt forearm. */
const EVS_AWAY = -1, _eaO = new V(), _eaR = new V(), _eaD = new V();
function evsHandTo(P, k, tg, wt) { const o0 = P[k]; P[k] = { p: o0 && o0.p ? o0.p.clone().lerp(tg, wt) : tg.clone(), w: o0 ? lerp(o0.w, 1, wt) : wt, hint: o0 && o0.hint ? o0.hint : new V(0, -0.9, 0) , open: o0 && o0.open ? o0.open * (1 - wt) : 0 }; }
const EVS_ACT_NEAR = 1;   // (1 once B's track and the close lens no longer swing with her head's turn: acid18 / face20)
const evsActN = (u) => sst((u - EVS.bIn - 0.2) / 1.4) * (1 - sst((u - EVS.bOut + 0.1) / 0.5));
function evsActYaw(t) { if (!END20 || !EVS_ON) return 0; const u = t - T_EVS0; return EVS_ACT_NEAR * EVS_AWAY * (0.24 * evsActN(u) + 0.16 * sst((u - EVS.brush) / 0.07) * (1 - sst((u - EVS.brush - 0.08) / 0.3))); }   // (times the side B is on, +-1)
function evsAct(P, t, pin) {
  const u = t - T_EVS0; if (u < EVS.rear - 0.1 || t > T_CLENCH + 0.1) return P;
  const R1 = sst((u - EVS.rear) / 1.6) * (1 - sst((u - EVS.bIn + 0.2) / 0.5)), creep = sst((u - EVS.rear - 0.3) / 1.8);
  if (R1 > 0) { P.hip.y -= 0.035 * R1; P.pitch -= 0.05 * R1; P.lKnee += 0.1 * R1; P.rKnee += 0.1 * R1; evsHandTo(P, "ikR", tnBodyPt(P, 0.3, 0.4 + 0.16 * creep, -0.1), 0.85 * R1); }
  const N = evsActN(u), F = sst((u - EVS.brush) / 0.07) * (1 - sst((u - EVS.brush - 0.08) / 0.3));
  if ((N > 0 || F > 0) && pin && pin.face) { const o = tnBodyPt(P, 0, 0.5, 0, _eaO), r = tnBodyPt(P, 1, 0.5, 0, _eaR).sub(o), s = Math.tanh(_eaD.copy(pin.face).sub(o).dot(r) / 0.12);   // (s: which side of her B's mouth is on)
    P.headX += 0.14 * F; P.spine += 0.1 * F; P.hip.y -= 0.02 * F; P.squint = Math.max(P.squint || 0, 0.8 * F);
    /* (the near-brush: her chin tucks and her far hand comes up between them, in front of her near shoulder. The turn of her face a further
       14 degrees from B is built too. ALL THREE are held at EVS_ACT_NEAR = 0 (only the flinch plays): with the tuck and the hand alone her head
       sat lower and to the right in the close-up and B was out of frame 111.5 .. 111.8; with the turn as well B's mouth came down onto her head. That close-up's lens is set round to her face side and B's mouth is aimed
       from her head to her muzzle, so both swung with the turn (B's mouth came down onto her head, then left the frame). For the trackers:
       evsActYaw(t) is the turn she adds, radians about her head's up axis, 0 outside the beat; take it off her live head's facing) */
    P.headX += EVS_ACT_NEAR * 0.12 * N; P.headY += EVS_ACT_NEAR * EVS_AWAY * s * (0.24 * N + 0.16 * F); P.spineZ = (P.spineZ || 0) + EVS_ACT_NEAR * EVS_AWAY * 0.07 * s * N;
    evsHandTo(P, s > 0 ? "ikL" : "ikR", tnBodyPt(P, 0.1 * s, 0.5, 0.32), EVS_ACT_NEAR * 0.8 * N * Math.abs(s)); }
  /* (batch 29, the parent: the cower before each spew did not read even doubled: both hands were already over her head, so it was a few
     centimetres of the same shape. A change of silhouette: she turns her shoulders and face away from the nozzle about to fire, throws the
     arm on its side up and out between it and her head, and pulls the other in to her chest. Never her face toward the stream) */
  for (const [u0, pre, post, tr, hx, hy, hz] of [[EVS.aSpew, 0.45, 0.3, evsTrackA, 0.24, 0.7, 0.08], [EVS.bSpew, 0.5, 0.2, evsTrackB, 0.15, 0.66, -0.04]])   /* (B's: the hand closer in and behind her head's plane: B's close lens sits by that arm and the forearm was 15 .. 18 % of the frame's width) */ { const T = sst((u - u0 + pre) / 0.3) * (1 - sst((u - u0 - post) / 0.4)); if (!(T > 0)) continue;
    const a = tr(u), o = tnBodyPt(P, 0, 0.5, 0, _eaO), r = tnBodyPt(P, 1, 0.5, 0, _eaR).sub(o), sd = Math.tanh(evsPt(t, a.hx, a.hy, a.hz, _eaD).sub(o).dot(r) / 0.12), k = sd > 0 ? "ikR" : "ikL", k2 = sd > 0 ? "ikL" : "ikR", m = Math.abs(sd);
    P.spine += 0.13 * T; P.headX = Math.min(0.85, P.headX + 0.08 * T); P.hip.y -= 0.02 * T;
    P.spineY = (P.spineY || 0) + EVS_AWAY * sd * 0.4 * T; P.headY += EVS_AWAY * sd * 0.3 * T; P.spineZ = (P.spineZ || 0) + EVS_AWAY * sd * 0.1 * T;
    evsHandTo(P, k, tnBodyPt(P, hx * Math.sign(sd), hy, hz), 0.9 * T * m); evsHandTo(P, k2, tnBodyPt(P, 0.05 * Math.sign(sd), 0.43, 0.24), 0.9 * T * m); }
  const W = sst((u - EVS.deluge - 0.6) / 0.8) * (1 - sst((u - EVS_E + 0.5) / 0.4)), Sh = sst((u - EVS.deluge - 1.25) / 0.12) * (1 - sst((u - EVS.deluge - 1.4) / 0.36));
  if (W > 0 || Sh > 0) { P.spine += 0.16 * W + 0.15 * Sh; P.pitch += 0.06 * W + 0.04 * Sh; P.hip.y -= 0.04 * W + 0.02 * Sh; P.headX = Math.min(0.9, P.headX + 0.08 * Sh); P.lKnee += 0.12 * W; P.rKnee += 0.12 * W;   /* (x 2: at the first strength neither read under the flying acid) */ }
  const Cr = (t < T_EVS1 ? 0 : 1) * (1 - sst((t - T_CLENCH + 0.3) / 0.3));   /* (batch 27, played frames: the burn's pose faded out and this one in ACROSS the cut at T_EVS1, 0.5 s each; her left hand went from beside her ear to her chest straight past her own shoulder and the arm windmilled at the rate cap for 16+ frames (8.6 degrees a frame, over 138 degrees) at the head of the wide. Both now change ON the cut: the burn's pose whole to its last frame, the cradle whole from the wide's first) */   // (let go before the clench throws her arms out)
  if (Cr > 0) { evsHandTo(P, "ikL", tnBodyPt(P, -0.07, 0.4, 0.25), Cr); evsHandTo(P, "ikR", tnBodyPt(P, -0.02, 0.37, 0.29), Cr); P.spine += 0.1 * Cr; P.headX += 0.12 * Cr; }
  return P;
}
function evsPin(t) {
  if (!evsOn(t)) return null; const u = evsU(t), P = _evsP, kk = (a) => kick(T_EVS0 + a, 0.2, t);   // (round 20: 0.2 s springs: a start, not a snap)
  P.w = sst((u - EVS.face + 0.1) / 0.7) * (1 - sst((u - EVS_E + 1.3) / 1.3)); evsPt(t, 0, 0, 0, P.wall);   // (round 20, lab18: w from EVS.face - 0.1, so her arms are down from the shot's first frame)
  P.back = sst((u - EVS.come - 0.1) / (EVS.wall - EVS.come - 0.1)); P.slump = evsSlump(u);
  P.disgust = sst((u - EVS.brush + 0.5) / 0.5) * (1 - sst((u - EVS.bOut - 0.1) / 0.5));
  P.hit = evsHitEnv(u); P.flinch = Math.min(1, 0.8 * kk(EVS.wall) + 0.9 * kk(EVS.brush + 0.05) + 1.3 * kk(EVS.aSpew + 0.1) + 0.8 * kk(EVS.aSpew + 0.55) + kk(EVS.bSpew + 0.12) + kk(EVS.deluge + 0.1) + 0.6 * kk(EVS.fake + 0.05));
  const b = u > EVS.bIn + 0.2 && u < EVS.bOut + 0.4 ? sst((u - EVS.bIn - 0.2) / 0.5) * (1 - sst((u - EVS.bOut) / 0.4)) : 0, A = evsTrackA(u), B = evsTrackB(u);   // (what she reacts to: A's mouth, then B's)
  evsPt(t, lerp(A.hx * 0.55, B.hx * 0.4, b), lerp(A.hy * 0.8, B.hy * 0.9 + 0.2, b), lerp(A.hz * 0.6, B.hz * 0.5, b), P.face); return P;
}
/* (11d updateWear) A's direct hit eats into her left sleeve (the sleeves' wear: pits and holes at the cuff and seams) and her clothes
   smoke more (WEAR.acid: 12d's smoke). Only the sleeves: never the shirt's front or her shorts. Pure in t */
function evsWear(tt, W) { if (!EVS_ON || tt < T_EVS0 + EVS.aSpew) return; const a = sm(T_EVS0 + EVS.aSpew + 0.1, T_EVS0 + EVS.aSpew + 1.1, tt);
  W.sleeves = Math.min(1, W.sleeves + 0.22 * a); W.acid = Math.min(1, W.acid + 0.12 * a * (1 - 0.5 * sm(T_EVS1, T_EVS1 + 3, tt))); }
function evsInit() {
  if (!EVS_ON) return; { const _p = pose; pose = function (t) { const P = _p(t), pin = evsPin(t); if (!END20) return pin && pin.w > 0 ? herPinned(P, t, pin) : P; return evsBreathe(evsAct(evsGuard(pin && pin.w > 0 ? evsImpact(herPinned(P, t, pin), t, pin.w) : P, t), t, pin), t); }; }
  { const _h = herPinAt; herPinAt = (t) => evsOn(t) ? evsPin(t) : _h ? _h(t) : null; }
  const K = (u, n, d, z, o) => ({ t: T_EVS0 + u, d, z, e: fExpr(n, o) });
  F_MAIN.push(K(EVS.face + 0.05, "alarm", 0.12, 0.5), K(EVS.face + 0.45, "terror", 0.3, 0.6), K(EVS.wall, "gasp", 0.12, 0.5), K(EVS.slump + 0.5, "dread", 0.4, 0.7), K(EVS.rear + 0.3, "terror", 0.3, 0.6),
    K(EVS.bOut + 0.4, "gasping", 0.35, 0.7), K(EVS.aSpew + 0.12, "pain", 0.1, 0.45), K(EVS.aSpew + 0.9, "burning", 0.3, 0.6), K(EVS.bSpew + 0.15, "strain", 0.12, 0.5), K(EVS.deluge + 0.1, "strain", 0.12, 0.5), K(EVS_X - 1.2, "gasping", 0.4, 0.7));
  F_MAIN.sort((a, b) => a.t - b.t); const Q = (u, ...c) => SPR_CUES.push([T_EVS0 + u, ...c]);
  Q(EVS.unroll + 0.2, "squelch", 0.7); Q(EVS.unroll + 1.4, "squelch", 0.6); Q(EVS.unroll + 2.6, "squelch", 0.8); Q(EVS.face + 0.1, "gasp", 1, "her"); Q(EVS.come, "slither", 1); Q(EVS.wall, "creak", 0.5);
  Q(EVS.rear, "hiss", 0.7); Q(EVS.bIn - 0.3, "slither", 0.9); Q(EVS.brush - 0.2, "hiss", 0.35); Q(EVS.brush + 0.4, "gasp", 0.6, "her"); Q(EVS.s4 + 0.2, "groan", 0.8); Q(EVS.deluge + 0.15, "splash", 1); Q(EVS.deluge + 0.9, "splash", 0.8);
  SPR_CUES.sort((a, b) => a[0] - b[0]);
}
/* ---- its shots ---- */
function evsShots(t, out) {
  const u = evsU(t), L = (x, y, z) => gutSafe(evsPt(t, x, y, z), t), dr = (a, b, u0, u1) => lerp(a, b, sm(u0, u1, u)), add = (nm, u0, f) => out.push([nm, T_EVS0 + u0, f, 0]);
  const A = evsTrackA(u), aH = () => evsPt(t, A.hx, A.hy, A.hz), aT = () => evsPt(t, A.ax, A.ay, A.az);
  add("The everter unrolls (close)", 0, () => { const h = aH(), d = aT().sub(h).normalize(), ev = spwEvertAt(0, t), E = ev ? ev.ext : 0.05, k = 1.37;   // (framed on its sheath's tip and where its mouth will be: the whole proboscis in, as it unrolls)
    const tip = h.clone().addScaledVector(d, 0.26), mo = h.clone().addScaledVector(d, 0.26 + 0.85 * E * k).add(up(-0.45 * E * E * k)), q = tip.lerp(mo, 0.5), s = new V(-d.z, 0, d.x).normalize();
    return [gutSafe(q.clone().addScaledVector(s, 0.5 + 0.35 * E).add(up(0.1)).addScaledVector(d, -0.08), t), q]; });
  if (FACE20 && XRAY_ON) out.push(["Her face: it unrolls at her", T_EVS0 + EVS.face, () => f20UnrollLens(t), 0, undefined, () => f20UnrollCut(t)]);   // (face20, 11c: she faces the wall here, her back to it: her face through an X-ray section of the wall, the everter over her shoulder)
  else add("Her face: it unrolls at her", EVS.face, () => sprFaceLens(t, pose(t), 24, 0.95, 0.05));
  add("It comes at her", EVS.come + 0.2, () => [L(dr(1.25, 1.05, 5.4, 8.2), dr(0.55, 0.4, 5.4, 8.2), dr(1.55, 1.4, 5.4, 8.2)), evsPt(t, -0.12, dr(0.5, 0.25, 6.5, 8.2), 0.35)]);
  add("It rears over her", EVS.rear + 0.1, () => [L(0.45, dr(-0.15, -0.1, 8.4, 10.6), 1.15), evsPt(t, -0.25, dr(0.45, 0.5, 8.4, 10.6), 0.6)]);
  add("The second one (close)", EVS.bIn + 0.5, () => [L(dr(-0.03, -0.08, 11, 14), dr(0.05, 0.02, 11, 14), dr(0.95, 0.81, 11, 14)), evsLook2(t)]);   // (round 21, face20: 25 deg further round to her face side, which her disgust turns away from B: her face and its mouth both in frame)
  add("It spews by her", EVS.aSpew - 0.6, () => [L(dr(0.12, 0.08, 14.4, 17), dr(0.38, 0.32, 14.4, 17), 1.85), evsPt(t, 0.0, -0.05, 0.25)]);   // (between A's stalk on her left and B's on her right)
  if (BURN_X > 0) out.push(["Her face: it burns", T_EVS1 - BURN_X, () => f20BurnLens(t), 0, undefined, () => f20BurnCut(t)]);   // (face20, 11c: added time, after the deluge's last slug)
  add("The roof lets go", EVS.deluge - 0.55, () => [L(dr(-0.75, -0.65, 16.8, 20), -0.05, 1.45), evsPt(t, 0.05, 0.25, 0.25)]);
}
if (EVS_ON) window.__evs = { t0: T_EVS0, t1: T_EVS1, K: EVS, clr: EVS_CLR, shot: () => SPW_SHOT.name, aimA: () => { const st = SPW_ST[0], P = typeof spew21Aim === 'function' ? spew21Aim("A") : null; return st && st.on && P ? { M: st.M.toArray(), D: st.D.toArray(), P: P.toArray() } : null; },
  mouth: (i, t) => { const m = spwMouth(i, t); return m && Object.assign(m, { p: m.p.toArray().map((v) => +v.toFixed(3)), d: m.d.toArray().map((v) => +v.toFixed(3)) }); },
  dlg: () => { const st = SPW_ST[SPW_IO]; if (!st || SPW_IO < 0) return null; let fy = -1e9; const RR = window.__st.dbg.R; for (const A of [RR.armL, RR.armR]) for (const k of ['el', 'hand']) { const p = A[k].getWorldPosition(new V()); if (p.y > fy) fy = p.y; }
    sprWall(SPW[SPW_IO].dir, window.__st.t, _sR, _sN); return { on: st.on, my: +(st.M.y - fy).toFixed(3), ry: +(_sR.y - fy).toFixed(3), hy: +(headW().y - fy).toFixed(3), shot: SPW_SHOT.name }; },
  gapB: () => { const sp = window.__spr && window.__spr.H[1]; if (!sp || !sp.g.visible) return null; const g = sp.g.position; return { mouth: +EVS_CLR.min.toFixed(3), clrT: EVS_CLR.t, head: +(bodySD(g.x, g.y, g.z) - 0.1 * 1.2).toFixed(3), E: +(sp.E || 0).toFixed(3), cap: sp.capM, mx: sp.maxExt, evF: sp.evF, clrT: EVS_CLR.t, tt: window.__st.t, dy: +(sp.Mw.y - headW().y).toFixed(3), hp: headW().toArray().map((v) => +v.toFixed(3)), gp: g.toArray().map((v) => +v.toFixed(3)), mw: sp.Mw.toArray().map((v) => +v.toFixed(3)), u: +evsU(window.__st.t).toFixed(2), ft: sp.F ? sp.F.T.toArray().map((v) => +v.toFixed(2)) : null, ok: (window.__spr.H[1].g.visible ? 1 : 0), ev: sp.evx ? spwEvertAt(1, window.__st.t) : null }; },
  land: (t) => spwLandings(t).map((o) => Object.assign({}, o, { x: +o.x.toFixed(3), z: +o.z.toFixed(3), y: +o.y.toFixed(3), hitY: +o.hitY.toFixed(3), flow: +o.flow.toFixed(3) })),
  pin: (t) => { const P = evsPin(t); return P ? { u: +evsU(t).toFixed(3), w: +P.w.toFixed(3), hit: +P.hit.toFixed(3), flinch: +P.flinch.toFixed(3), slump: +P.slump.toFixed(3), back: +P.back.toFixed(3) } : null; },
  ikd: (t) => { const P = pose(t); return [-1, 1].map((sg) => { const k = sg > 0 ? 'ikR' : 'ikL'; return P[k] ? +P[k].p.distanceTo(tnShoulder(P, sg)).toFixed(3) : null; }).concat([+P.pitch.toFixed(2), +(P.spine || 0).toFixed(2), +(P.headX || 0).toFixed(2)]); },
  bp: (t) => { updateBodyProxy(); const o = {}; BP.part.forEach((nm, i) => { let m = 9; for (const E of [BP.a, BP.b]) m = Math.min(m, gutDepth(E[i * 3], E[i * 3 + 1], E[i * 3 + 2], t) - BP.r[i]); o[nm] = +m.toFixed(3); }); return o; },
  sto: (t) => { const g = (p) => { const q = p.clone().sub(STO); return [q.dot(away), q.dot(side), q.y].map((v) => +v.toFixed(2)); }; return { her: g(char.position), head: g(headW()), roots: SPW.map((S) => g(sprWall(S.dir, t, new V()))), rootsF: SPW.map((S) => window.__evs.f([...sprWall(S.dir, t, new V()).toArray(), t])), herF: window.__evs.f([...headW().toArray(), t]), o: g(evsQ(t).o), R: [STO_R.x, STO_R.y, STO_R.z], pool: +(poolYAt(t) - STO.y).toFixed(2) }; }, f: (p) => { const Q = evsQ(+p[3]); const q = new V(p[0], p[1], p[2]).sub(Q.o); return [q.dot(Q.x), q.y, q.dot(Q.z)].map((v) => +v.toFixed(3)); } };
evsInit();
if (FACE20) f20Lines();   // (face20, 11c: her lines for the pool beat and the everter sequence, on their clocks)
