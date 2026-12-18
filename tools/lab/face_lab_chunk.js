/* ---------- the face lab (tools/lab only, never in the film): her head and shoulders on a turntable in a neutral studio ----------
   The film's frame loop is parked (manualClock); she is posed once from a calm moment of the film (LAB_T, straightened up and facing the
   lens), moved into a studio scene of her own, and her face is driven by window.__face.force: one of the expressions below, blended over
   0.3 s, with blinks and small glances on top. The option buttons reload the page with new URL parameters (the head is built at load). */
if (window.__LAB) (() => {
  const L = window.__LAB, LAB_T = 0.4;
  manualClock = true; playing = false; setT(LAB_T);
  if (LOOK.ps1) applyStyle("ps1");                                          // (the PS1 set is drawn with the PS1 style's vertex snap and shading, as in the film)
  const css = document.createElement("style");
  css.textContent = `body > *:not(canvas):not(#lab) { display: none !important; } body { background: #2b2d33; margin: 0; overflow: hidden; }
    #lab { position: fixed; left: 0; top: 0; bottom: 0; width: 290px; padding: 12px 14px; box-sizing: border-box; overflow-y: auto; font: 13px/1.35 system-ui, sans-serif;
      color: #e8e6e1; background: rgba(20,21,25,.86); z-index: 9; }
    #lab h1 { font-size: 15px; margin: 0 0 4px; } #lab h2 { font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #b9b4a8; margin: 14px 0 6px; }
    #lab .row { display: flex; flex-wrap: wrap; gap: 5px; } #lab button { font: inherit; padding: 5px 8px; border-radius: 6px; border: 1px solid #555a64; background: #33363e; color: #eee; cursor: pointer; }
    #lab button[aria-pressed=true] { background: #d98a2b; border-color: #f0a84c; color: #1a1408; font-weight: 600; } #lab p { margin: 6px 0; color: #cfcac0; font-size: 12px; }
    #lab .pitch { min-height: 5.5em; } #labBusy { position: fixed; inset: 0; display: none; place-items: center; font: 600 18px system-ui; color: #fff; background: rgba(0,0,0,.5); z-index: 10; }
    @media (max-width: 600px) { #lab { width: 100%; top: auto; height: 44%; } }`;
  document.head.appendChild(css);
  const EAR = { A: ["A  Serval", "Faithful serval: very tall, broad-based ears set high and close, oval tips, black backs with the white bar, thin rims that glow when backlit, a white tuft inside."],
    B: ["B  Big round", "Stylised: wide, rounded, a little shorter and splayed: the cutest read, still a serval by the black backs and white bars."],
    C: ["C  Tall tufted", "Tall and rounded, with long pale fur tufts spilling from the inside and a wisp at each tip: wild, alert."],
    D: ["D  Current", "The ears in the film now (v39.3): tall, tapering to a point."] };
  const FACEO = { 1: ["1  Current", "Her face in the film now (v39.3)."],
    2: ["2  Scream queen", "Bigger eyes with a clear amber iris, a ring and two catchlights, lashes and a liner wing, high arched brows; serval tear marks under the eyes. Reads fear from across the frame."],
    3: ["3  Plucky explorer", "Thick, level, determined brows, freckle-like spots over the nose, tear marks, and a lopsided half-grin at rest: the one who goes into the ruins anyway."],
    4: ["4  Feline muzzle", "A rounder, fuller whisker-pad muzzle with spotted rows, a bigger pink-brown nose, a split upper lip, tear marks from the inner eye and white whiskers: more cat."] };
  const TEETH = { 0: ["T0  Current", "The teeth in the film now: a picket row of separate pegs with a gap at each fang."],
    1: ["T1  Band", "One solid upper and lower band of enamel along the lips, faint divisions, two small feline canines."],
    2: ["T2  Hidden", "Small neat teeth set back behind the lips: you see dark mouth and lip, the canines just show in the scream."],
    3: ["T3  Tidy row", "The current row cleaned up: no gaps, shorter, set further back, smaller fangs."] };
  const HAIR = { 0: ["H0  Current", "The hair in the film now: card-like strands with needle tips, a helmet fringe, pale spikes at the sides."],
    1: ["H1  Refined", "The current cut refined: a layered fringe with gaps, rounded lock ends, a rounder crown, short soft cheek tufts."],
    2: ["H2  Shag", "A wilder adventurer's shag: a fringe swept to one side, choppy layered locks to the jaw, a fuller crown; the braids kept."],
    3: ["H3  Tied back", "A short fringe swept off the brow and the sides drawn back into the twin braids: her face and ears read clearly in the dark."] };
  const XP = { neutral: ["Neutral", null], curious: ["Curious", { browL: 0.55, browR: 0.3, browKnit: 0.05, lidL: 0.2, lidR: 0.26, pupil: 0.55, earsUp: 1, earsBack: 0, earL: 0.3, earR: -0.1, eyeX: 0.25, eyeY: 0.15, jaw: 0.04, mouthSmile: 0.2, asym: 0.6, cheek: 0.15 }],
    fear: ["Fear", "terror"], effort: ["Effort", { ...window.__face.fExpr("strain"), earsBack: 0.5, earsUp: 0 }], scream: ["Scream", "scream"], panic: ["Panic", "panic"], pain: ["Pain", "pain"] };
  /* the option's resting face (applied under every expression, fading as it gets stronger) */
  const REST = { 1: {}, 2: { browL: 0.34, browR: 0.34, lidL: 0.2, lidR: 0.2, pupil: 0.42 }, 3: { browL: 0.16, browR: 0.34, browKnit: 0.3, mouthSmile: 0.7, asym: 1, cheek: 0.3, lidL: 0.32, lidR: 0.26 }, 4: { browL: 0.3, browR: 0.3 } };
  const base = () => Object.assign({ blink: 0, viseme: "rest", speak: 0, loud: 0, earL: 0, earR: 0 }, window.__face.fExpr("calm" in window.__face.EXPR ? "calm" : "pensive"));
  const exprVals = (k) => { const e = XP[k] ? XP[k][1] : null, F = window.__face, o = Object.assign({}, F.fExpr("pensive"), { browKnit: 0.1, browSad: 0, eyeY: 0, mouthSmile: 0, pout: 0, earsUp: 0.45, earsBack: 0, pupil: 0.32, lidL: 0.26, lidR: 0.26 });
    if (k !== "neutral") Object.assign(o, typeof e === "string" ? F.fExpr(e) : e);
    const r = REST[L.face] || {}, w = k === "neutral" || k === "curious" ? 1 : 0.15; for (const n in r) o[n] = lerp(o[n], r[n] + (k === "curious" ? (o[n] - (F.fExpr("pensive")[n] || 0)) * 0 : 0), w);
    return o; };
  void base;

  /* ---- the studio ---- */
  const LS = new THREE.Scene(); LS.background = new THREE.Color(0x2b2d33); LS.fog = new THREE.FogExp2(0x2b2d33, 0.0001);
  LS.add(new THREE.HemisphereLight(0xdfe6ff, 0x4a3a2c, 0.75));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.05); key.position.set(1.2, 1.6, 2.0); LS.add(key); LS.add(key.target);
  const rim = new THREE.DirectionalLight(0xb8d0ff, 0.9); rim.position.set(-1.5, 1.2, -2.2); LS.add(rim); LS.add(rim.target);
  const fill = new THREE.DirectionalLight(0xffe0c0, 0.25); fill.position.set(-1.8, 0.2, 1.4); LS.add(fill); LS.add(fill.target);
  const LC = new THREE.PerspectiveCamera(26, innerWidth / innerHeight, 0.02, 20);
  const P0 = pose(LAB_T);
  for (const k of ["yaw", "pitch", "roll", "spine", "headX", "headY", "headZ", "twist", "flail", "fear"]) if (typeof P0[k] === "number") P0[k] = 0;
  const pose0 = () => { applyPoseCore(P0, LAB_T); char.position.set(0, char.position.y, 0); char.rotation.set(0, 0, 0); if (R.hat) R.hat.visible = L.hat === "1"; if (R.pack) R.pack.visible = false; (R.packStraps || []).forEach((m) => { m.visible = false; }); char.updateMatrixWorld(true); };
  LS.add(char); pose0();
  const head0 = wp(R.head).clone();
  let yaw = L.yaw, spin = L.spin === "1", drag = null, cur = exprVals(L.expr), goal = cur, from = cur, blendT = 1, exprName = L.expr, nextBlink = 1.2, lastNow = performance.now(), clock = 0, zoom = 1;
  const setExpr = (k) => { if (!XP[k]) return; from = Object.assign({}, cur); goal = exprVals(k); blendT = 0; exprName = k; mark(); };
  /* ---- the panel ---- */
  const ui = document.createElement("div"); ui.id = "lab"; document.body.appendChild(ui);
  const busy = document.createElement("div"); busy.id = "labBusy"; busy.textContent = "building her head…"; document.body.appendChild(busy);
  const go = (k, v) => { const q = new URLSearchParams(location.search); q.set(k, v); q.set("expr", exprName); q.set("yaw", yaw.toFixed(2)); q.set("spin", spin ? "1" : "0"); busy.style.display = "grid"; setTimeout(() => { location.search = q.toString(); }, 30); };
  const btn = (label, on, fn, title) => `<button type="button" aria-pressed="${on}" data-f="${fn}" title="${title || ""}">${label}</button>`;
  function mark() { ui.querySelectorAll("[data-f^='x:']").forEach((b) => b.setAttribute("aria-pressed", b.dataset.f === "x:" + exprName)); ui.querySelector("[data-f='spin']").setAttribute("aria-pressed", spin); }
  ui.innerHTML = `<h1>Snaptrap · face lab</h1><p>Her real head builder (08b detailed / 08e PS1) with the round-17 design options. Drag to turn her; buttons rebuild the head.</p>
    <h2>Model set</h2><div class=row>${btn("Detailed", L.models === "detailed", "m:detailed")}${btn("PS1", L.models === "ps1", "m:ps1")}${btn("Hat", L.hat === "1", "h:" + (L.hat === "1" ? "0" : "1"))}</div>
    <h2>Ears</h2><div class=row>${Object.keys(EAR).map((k) => btn(EAR[k][0], L.ear === k, "e:" + k)).join("")}</div><p class=pitch>${EAR[L.ear][1]}</p>
    <h2>Face</h2><div class=row>${Object.keys(FACEO).map((k) => btn(FACEO[k][0], L.face === k, "f:" + k)).join("")}</div><p class=pitch>${FACEO[L.face][1]}</p>
    <h2>Teeth</h2><div class=row>${Object.keys(TEETH).map((k) => btn(TEETH[k][0], L.teeth === k, "t:" + k)).join("")}</div><p class=pitch>${TEETH[L.teeth][1]}</p>
    <h2>Hair</h2><div class=row>${Object.keys(HAIR).map((k) => btn(HAIR[k][0], L.hair === k, "r:" + k)).join("")}</div><p class=pitch>${HAIR[L.hair][1]}</p>
    <h2>Expression</h2><div class=row>${Object.keys(XP).map((k) => btn(XP[k][0], k === exprName, "x:" + k)).join("")}</div>
    <h2>View</h2><div class=row>${btn("Spin", spin, "spin")}${btn("Front", false, "y:0")}${btn("¾", false, "y:0.6")}${btn("Side", false, "y:1.5708")}${btn("Back ¾", false, "y:2.5")}${btn("Back", false, "y:3.1416")}${btn("Zoom", false, "z")}</div>
    <p>Fear, effort and scream are the film's own expressions (11c EXPR terror / strain / scream); ears pin back with them. Content limits as in the film: an adult woman, expressive, never childlike or sexualised.</p>`;
  ui.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (!b) return; const [k, v] = b.dataset.f.split(":");
    if (k === "m") go("models", v); else if (k === "h") go("hat", v); else if (k === "e") go("ear", v); else if (k === "f") go("face", v); else if (k === "t") go("teeth", v); else if (k === "r") go("hair", v); else if (k === "x") setExpr(v);
    else if (k === "spin") { spin = !spin; mark(); } else if (k === "y") { yaw = +v; spin = false; mark(); } else if (k === "z") { zoom = zoom === 1 ? 0.62 : 1; } });
  const cv = renderer.domElement;
  cv.addEventListener("pointerdown", (e) => { drag = [e.clientX, yaw]; spin = false; mark(); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => { if (drag) yaw = drag[1] - (e.clientX - drag[0]) * 0.01; });
  cv.addEventListener("pointerup", () => { drag = null; });
  /* ---- the loop ---- */
  function draw() {
    const W = innerWidth, H = innerHeight, side = W > 600 ? 290 : 0;
    renderer.setRenderTarget(null); renderer.setViewport(0, 0, W, H); renderer.setScissorTest(false);
    LC.aspect = (W - side) / Math.max(1, H * (W > 600 ? 1 : 0.56)); LC.updateProjectionMatrix();
    const c = head0.clone().add(new V(0, zoom < 0.45 ? 0.045 : 0.06 + (zoom < 1 ? 0.04 : 0), 0)), d = 1.2 * zoom;
    LC.position.set(c.x + Math.sin(yaw) * d, c.y + 0.06, c.z + Math.cos(yaw) * d); LC.lookAt(c);
    const kd = new V(Math.sin(yaw + 0.7), 0.9, Math.cos(yaw + 0.7)).normalize(); key.position.copy(c).addScaledVector(kd, 3); key.target.position.copy(c);
    rim.position.copy(c).addScaledVector(new V(-Math.sin(yaw), 0.5, -Math.cos(yaw)).normalize(), 3); rim.target.position.copy(c); fill.target.position.copy(c);
    if (W > 600) { renderer.setViewport(side, 0, W - side, H); renderer.setScissor(side, 0, W - side, H); renderer.setScissorTest(true); }
    else { renderer.setViewport(0, H * 0.44, W, H * 0.56); renderer.setScissor(0, H * 0.44, W, H * 0.56); renderer.setScissorTest(true); }
    renderer.setClearColor(0x2b2d33, 1); renderer.clear(); renderer.render(LS, LC); renderer.setScissorTest(false);
  }
  function step(dt) {
    clock += dt; if (spin && !drag) yaw += dt * 0.45;
    blendT = Math.min(1, blendT + dt / 0.3); const u = sm(0, 1, blendT), F = {};
    for (const k in goal) F[k] = typeof goal[k] === "number" && typeof from[k] === "number" ? lerp(from[k], goal[k], u) : goal[k]; cur = F;
    let blink = 0; if (clock > nextBlink) { const b = (clock - nextBlink) / 0.16; blink = b < 1 ? Math.sin(Math.PI * b) : 0; if (b >= 1) nextBlink = clock + 2.2 + 2.5 * hash(Math.floor(clock), 7); }
    const scared = exprName === "fear" || exprName === "panic", tr = scared ? 0.004 : 0;
    window.__face.force = Object.assign({}, F, { blink: Math.max(blink, F.blink || 0) * (exprName === "scream" ? 0 : 1), viseme: "rest", speak: 0,
      eyeX: (F.eyeX || 0) + (scared ? 0.5 * Math.sin(clock * 2.7) * Math.sin(clock * 0.9) : 0.12 * Math.sin(clock * 0.6)), eyeY: (F.eyeY || 0) + tr * Math.sin(clock * 40),
      earL: (F.earL || 0) + (scared ? 0 : 0.18 * Math.max(0, Math.sin(clock * 0.8 + 1))), earR: (F.earR || 0) + (scared ? 0 : 0.18 * Math.max(0, Math.sin(clock * 0.65 + 3))) });
    pose0();
  }
  function loop(now) { const dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now; if (!window.__labHold) step(dt); draw(); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  /* hooks for tools/lab/face_sheet_lab.js: hold an expression fully blended at a yaw, then draw once */
  window.__lab = { L, setExpr: (k) => { setExpr(k); blendT = 1; step(0); }, setYaw: (y) => { yaw = y; spin = false; }, zoom: (z) => { zoom = z; }, step, draw, ready: true };
  addEventListener("resize", () => draw());
})();
