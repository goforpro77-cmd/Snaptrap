/* ---------- review mode (round 18, lab18): go through the film, in the film's camera or a free one, and take notes on any frame ----------
   The user: "go through the film in free camera and otherwise, basically take notes on any one scene/frame, whatever. annotate basically".
   A REVIEW button (by HIDE CONTROLS, hidden with the controls) opens a bar: play/pause, a scrubber over the whole film (time to 0.01 s and
   the shot), steps of 1/30 s and 1 s, speed 0.25 / 0.5 / 1x, and Film / Free camera. Free is the existing free camera (14_camera: WASD
   flies along the view, Q/E down/up, Shift fast, drag turns the view, wheel or pinch zooms); it keeps its pose while you scrub.
   ADD NOTE (N) pauses and asks for the text; a click on the frame marks a point (a ring). A note keeps the time, the shot, the camera (film
   or free, position, target, fov), the model and every Run setup value off its default, and a small JPEG of the frame. Notes live in
   localStorage (snaptrap-review-notes). NOTES lists them: click one to go to its exact time and camera; edit, mark done, delete; COPY ALL
   gives plain text, one line per note, that reproduces it (window.__st.setT + camAt); IMPORT reads such text back (status and text by #n).
   Closed, nothing of it runs: no frame hook, no timers; the button is the only thing on the page (hidden in clean mode).
   window.__st.review = { notes(), goto(i), open(), close(), text() }. */
{
  const RV_KEY = "snaptrap-review-notes";
  const RV = { open: false, notes: [], raf: 0, drag: false, pick: null, editing: -1, marker: null };
  try { RV.notes = JSON.parse(localStorage.getItem(RV_KEY) || "[]") || []; } catch (e) { RV.notes = []; }
  const save = () => { try { localStorage.setItem(RV_KEY, JSON.stringify(RV.notes)); } catch (e) { toast("NOTES NOT SAVED: STORAGE FULL"); } };
  const st = document.createElement("style"); st.textContent = `
#b-review { position: fixed; z-index: 7; right: calc(var(--gap) + env(safe-area-inset-right, 0px)); top: calc(var(--lb) + 82px + env(safe-area-inset-top, 0px)); font: 400 10px var(--font-display); letter-spacing: .12em; padding: 6px 10px; opacity: .55; }
#b-review:hover, #b-review:focus-visible, #b-review[aria-pressed=true] { opacity: 1; }
body.noctl #b-review, body.clean #b-review, body.noctl #review, body.noctl #rv-list, body.clean #review, body.clean #rv-list { display: none !important; }
body.reviewing #bar { display: none !important; }
#review { left: 50%; transform: translateX(-50%); bottom: calc(var(--gap) + env(safe-area-inset-bottom, 0px)); width: min(880px, calc(100% - 16px)); padding: 6px 8px; display: grid; gap: 6px; z-index: 8; pointer-events: auto; font-size: 12px; }
#review .row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
#review .row button { padding: 4px 8px; font-size: 11px; }
#review input[type=range] { flex: 1 1 200px; min-width: 120px; }
#review .tm { font-variant-numeric: tabular-nums; min-width: 7.5em; }
#review .shot { opacity: .8; flex: 1 1 140px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#review .seg { display: inline-flex; } #review .seg button + button { border-left: 0; }
#review .hint { font-size: 10px; opacity: .6; }
#rv-note { position: fixed; z-index: 10; right: calc(var(--gap) + env(safe-area-inset-right, 0px)); top: calc(var(--lb) + 112px + env(safe-area-inset-top, 0px)); width: min(330px, calc(100% - 24px)); padding: 10px 12px; display: grid; gap: 8px; }
#rv-note textarea, #rv-list textarea { width: 100%; box-sizing: border-box; min-height: 80px; font: 12px/1.4 ui-monospace, monospace; color: var(--ink); background: var(--paper); border: 1px solid var(--paper); }
#rv-note .acts, #rv-list .acts { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
#rv-note .meta { font-size: 11px; opacity: .8; }
#rv-list { position: fixed; z-index: 9; right: calc(var(--gap) + env(safe-area-inset-right, 0px)); top: calc(var(--lb) + 112px + env(safe-area-inset-top, 0px)); width: min(360px, calc(100% - 24px)); max-height: calc(100% - 260px); overflow: auto; padding: 8px; display: grid; gap: 8px; font-size: 11px; pointer-events: auto; }
#rv-list .it { display: grid; grid-template-columns: 96px 1fr; gap: 6px; border-top: 1px dashed var(--paper); padding-top: 6px; }
#rv-list .it.done { opacity: .5; filter: grayscale(1); } #rv-list .it.done .tx { text-decoration: line-through; }
#rv-list .it img { width: 96px; height: auto; display: block; cursor: pointer; border: 1px solid var(--paper); }
#rv-list .it .hd { font-variant-numeric: tabular-nums; opacity: .85; cursor: pointer; }
#rv-list .it .tx { white-space: pre-wrap; word-break: break-word; margin: 2px 0 4px; }
#rv-list .it button { padding: 2px 6px; font-size: 10px; }
#rv-list h3 { margin: 0; font: 400 13px var(--font-display); letter-spacing: .14em; }
#rv-draw { position: fixed; z-index: 7; pointer-events: none; touch-action: none; }
#rv-draw.on { pointer-events: auto; cursor: crosshair; }
#rv-note .pens { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; }
#rv-note .pens button { padding: 3px 7px; font-size: 11px; }
#rv-note .pens .sw { width: 22px; height: 18px; padding: 0; border: 2px solid var(--paper); }
#rv-note .pens .sw[aria-pressed=true] { outline: 2px solid var(--ink); outline-offset: 1px; }
#rv-mark { position: fixed; z-index: 8; width: 34px; height: 34px; margin: -17px 0 0 -17px; border: 3px solid #ffb04a; border-radius: 50%; box-shadow: 0 0 0 2px #2c2117; pointer-events: none; }`;
  document.head.appendChild(st);
  const el = (tag, props, kids) => { const e = document.createElement(tag); Object.assign(e, props || {}); (kids || []).forEach((k) => e.appendChild(typeof k === "string" ? document.createTextNode(k) : k)); return e; };
  const btn = (txt, fn, title) => { const b = el("button", { type: "button", textContent: txt, title: title || "" }); b.onclick = (e) => { e.stopPropagation(); fn(e); if (document.activeElement === b) b.blur(); }; return b; };   // (focus back to the page: the keys (N, WASD, Space) work at once)
  const guard = (box) => { box.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { if (box.id === "rv-note") noteClose(); else box.hidden = true; } });
    box.addEventListener("pointerdown", (e) => e.stopPropagation()); box.addEventListener("wheel", (e) => e.stopPropagation()); };

  // ---- what is on screen now
  const shotName = (tt) => { try { const P = pose(tt), si = shotIndex(tt, P), sh = stagedShots(tt, P); return (sh[si] && sh[si][0]) || ""; } catch (e) { return ""; } };
  const camNow = () => { const p = camBase.p.clone(), d = new V(0, 0, -1).applyQuaternion(camBase.q);   // (the lens before the shake: goto puts it back exactly)
    let dist = S.cam === "free" && !orbit.follow ? p.distanceTo(orbit.target) : 2; if (!(dist > 0.05)) dist = 2;
    return { cam: S.cam === "free" ? "free" : "film", pos: p.toArray().map((v) => +v.toFixed(4)), look: p.addScaledVector(d, dist).toArray().map((v) => +v.toFixed(4)), fov: +cam.fov.toFixed(2) }; };
  const setupDiff = () => { const out = {}; try { for (const [k, , opts] of SETUP_LIST) if (SETUP_NOW[k] !== opts[0][0]) out[k.replace(/^snaptrap-/, "")] = SETUP_NOW[k]; } catch (e) {} return out; };
  const model = () => { try { return SETUP_NOW["snaptrap-models"]; } catch (e) { return LOOK.ps1 ? "ps1" : "detailed"; } };
  const grab = (pt, D) => { try { const W = 320, H = Math.round(W * canvas.height / Math.max(1, canvas.width)), c = el("canvas", { width: W, height: H }), g = c.getContext("2d");
      renderer.render(scene, cam);   // (draw now, so the grab is this frame even if the buffer was cleared: the post pass, if any, has drawn it on the next frame anyway)
      g.drawImage(canvas, 0, 0, W, H);
      paint(g, W, H, D, pt);
      return c.toDataURL("image/jpeg", 0.7); } catch (e) { return ""; } };

  // ---- drawing on the frame (round 18: "draw on the screen and leave notes that you can read"): pen strokes in 0..1 of the frame
  const PEN = { r: "#ff3b30", y: "#ffd60a", c: "#32d6ff" };
  const DRAW = { c: "r", arrow: false, cur: null, raw: [] };   // (raw: this edit's strokes at full detail; the note keeps them simplified)
  const rdp = (pts, eps) => { const n = pts.length / 2; if (n <= 2) return pts.slice(); const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]];
    while (st.length) { const [a, b] = st.pop(), ax = pts[2 * a], ay = pts[2 * a + 1], dx = pts[2 * b] - ax, dy = pts[2 * b + 1] - ay, L = Math.hypot(dx, dy); let m = -1, md = eps;
      for (let i = a + 1; i < b; i++) { const d = L < 1e-6 ? Math.hypot(pts[2 * i] - ax, pts[2 * i + 1] - ay) : Math.abs((pts[2 * i] - ax) * dy - (pts[2 * i + 1] - ay) * dx) / L; if (d > md) { md = d; m = i; } }
      if (m >= 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
    const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[2 * i], pts[2 * i + 1]); return out; };
  /* (rdp: a closed loop's ends meet, so there the distance is from the point) */
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const drawStr = (D) => !D || !D.length ? "" : "[" + D.map((s) => "[" + (s.a ? s.c.toUpperCase() : s.c) + "," + s.p.map((v) => +v.toFixed(3)).join(",") + "]").join(",") + "]";
  const simplify = (raw) => { let eps = 0.002, out = [];
    for (let k = 0; k < 12; k++) { out = raw.map((s) => { let e = eps, p = rdp(s.p, e); while (p.length > 80) { e *= 1.5; p = rdp(s.p, e); } return { c: s.c, a: s.a, p: p.map(r3) }; });
      if (drawStr(out).length <= 1500) break; eps *= 1.6; }
    return out; };
  const paint = (g, W, H, D, pt) => { const lw = Math.max(2, 3 * W / 640); g.lineCap = g.lineJoin = "round";
    for (const s of D || []) { const p = s.p; if (p.length < 2) continue; g.strokeStyle = g.fillStyle = PEN[s.c] || PEN.r;
      g.lineWidth = lw + 2; g.globalAlpha = 0.5; g.strokeStyle = "#140c08"; g.beginPath(); g.moveTo(p[0] * W, p[1] * H); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] * W, p[i + 1] * H); g.stroke();
      g.globalAlpha = 1; g.strokeStyle = PEN[s.c] || PEN.r; g.lineWidth = lw; g.stroke();
      if (s.a && p.length >= 4) { const n = p.length, ex = p[n - 2] * W, ey = p[n - 1] * H; let j = n - 4; while (j > 0 && Math.hypot(p[j] * W - ex, p[j + 1] * H - ey) < 4 * lw) j -= 2;
        const an = Math.atan2(ey - p[j + 1] * H, ex - p[j] * W), hl = 5 * lw; g.beginPath(); g.moveTo(ex, ey);
        g.lineTo(ex - hl * Math.cos(an - 0.45), ey - hl * Math.sin(an - 0.45)); g.lineTo(ex - hl * Math.cos(an + 0.45), ey - hl * Math.sin(an + 0.45)); g.closePath(); g.fill(); } }
    if (pt) { g.strokeStyle = "#ffb04a"; g.lineWidth = lw; g.beginPath(); g.arc(pt[0] * W, pt[1] * H, Math.max(9, 14 * W / 640), 0, Math.PI * 2); g.stroke(); } };
  const ov = el("canvas", { id: "rv-draw", hidden: true }); document.body.appendChild(ov);
  let ovShow = null;   // ({ draw, pt } drawn on the frame: the editor's, or a note's after Go)
  const ovFit = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); Object.assign(ov.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr)); if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; } };
  const ovDraw = () => { if (!ovShow) { ov.hidden = true; return; } ov.hidden = false; ovFit(); const g = ov.getContext("2d"); g.clearRect(0, 0, ov.width, ov.height);
    const D = ovShow === RV.pick ? DRAW.raw.concat(DRAW.cur ? [DRAW.cur] : []) : ovShow.draw; paint(g, ov.width, ov.height, D, ovShow.pt); };
  addEventListener("resize", () => { if (ovShow) ovDraw(); });
  const ovPt = (e) => { const r = ov.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)]; };
  ov.addEventListener("pointerdown", (e) => { if (!RV.pick) return; e.preventDefault(); e.stopPropagation(); try { ov.setPointerCapture(e.pointerId); } catch (er) {}
    const [x, y] = ovPt(e); DRAW.cur = { c: DRAW.c, a: DRAW.arrow, p: [x, y], x0: e.clientX, y0: e.clientY, far: 0 }; ovDraw(); });
  ov.addEventListener("pointermove", (e) => { const s = DRAW.cur; if (!s) return; e.preventDefault(); const [x, y] = ovPt(e), n = s.p.length;
    s.far = Math.max(s.far, Math.hypot(e.clientX - s.x0, e.clientY - s.y0)); if (Math.hypot(x - s.p[n - 2], y - s.p[n - 1]) > 0.0015) { s.p.push(x, y); ovDraw(); } });
  const penUp = (e) => { const s = DRAW.cur; if (!s) return; DRAW.cur = null;
    if (s.far < 6) RV.pick.pt = [+s.p[0].toFixed(4), +s.p[1].toFixed(4)];   // (a tap marks the point, as before)
    else DRAW.raw.push({ c: s.c, a: s.a, p: s.p });
    ovDraw(); noteMeta(); };
  ov.addEventListener("pointerup", penUp); ov.addEventListener("pointercancel", penUp);

  // ---- the bar
  const bar = el("div", { id: "review", className: "panel", hidden: true }); bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Review");
  const bPlay = btn("Play", () => { if (t >= endT() - 1e-3) setT(0); playing = !playing; $("play").textContent = playing ? "Pause" : "Play"; markerOff(); }, "Play / pause (Space)");
  const scrub = el("input", { type: "range", min: "0", max: String(endT()), step: "0.01", value: "0" }); scrub.setAttribute("aria-label", "Film time");
  scrub.addEventListener("input", () => { RV.drag = true; playing = false; setT(+scrub.value); markerOff(); });
  scrub.addEventListener("change", () => { RV.drag = false; scrub.blur(); });
  const tm = el("span", { className: "tm" }), shot = el("span", { className: "shot" });
  const step = (d) => { playing = false; setT(Math.round((t + d) * 1e4) / 1e4); markerOff(); };
  const spd = el("span", { className: "seg" }), sp = [0.25, 0.5, 1].map((v) => { const b = btn(v + "\u00d7", () => setSpeed(v), "Playback speed"); b.dataset.v = v; spd.appendChild(b); return b; });
  const setSpeed = (v) => { S.speed = v; const r = $("speed"); if (r) { r.value = v; const o = $("speedv"); if (o) o.textContent = v.toFixed(2).replace(/0$/, "") + "\u00d7"; } };
  const camSeg = el("span", { className: "seg" }), bFilm = btn("Film cam", () => { setFree(false); markerOff(); }), bFree = btn("Free cam", () => { setFree(true); markerOff(); }, "Free camera: WASD fly, Q/E down/up, Shift fast, drag to look, wheel or pinch to zoom");
  camSeg.append(bFilm, bFree);
  const bNote = btn("+ Note (N)", () => noteOpen(-1), "Pause and write a note on this frame");
  const bList = btn("Notes", () => { list.hidden = !list.hidden; if (!list.hidden) listDraw(); });
  bar.append(el("div", { className: "row" }, [bPlay, btn("\u22121 s", () => step(-1), "Back 1 s (Shift+,)"), btn("\u22121 f", () => step(-1 / 30), "Back 1/30 s (,)"), scrub, btn("+1 f", () => step(1 / 30), "On 1/30 s (.)"), btn("+1 s", () => step(1), "On 1 s (Shift+.)"), tm]),
    el("div", { className: "row" }, [shot, spd, camSeg, bNote, bList, btn("Close", () => close(), "Close review")]),
    el("div", { className: "hint", textContent: "Free cam: WASD fly \u00b7 Q/E down/up \u00b7 Shift fast \u00b7 drag to look \u00b7 wheel/pinch zoom \u00b7 N note \u00b7 , . frame \u00b7 Space play" }));
  bar.addEventListener("pointerdown", (e) => e.stopPropagation()); bar.addEventListener("wheel", (e) => e.stopPropagation()); document.body.appendChild(bar);   // (keys pass: the bar has no text fields)
  const loop = () => { if (!RV.open) return; RV.raf = requestAnimationFrame(loop);
    if (!RV.drag) scrub.value = t.toFixed(2); scrub.max = String(endT()); tm.textContent = t.toFixed(2) + " s";
    const n = shotName(t); if (shot.textContent !== n) shot.textContent = n;
    bPlay.textContent = playing ? "Pause" : "Play"; sp.forEach((b) => b.setAttribute("aria-pressed", Math.abs(+b.dataset.v - S.speed) < 1e-6));
    bFilm.setAttribute("aria-pressed", S.cam !== "free"); bFree.setAttribute("aria-pressed", S.cam === "free"); };

  // ---- the point marker on the frame
  const mark = el("div", { id: "rv-mark", hidden: true }); document.body.appendChild(mark);
  const markerAt = (pt) => { if (!pt) { mark.hidden = true; return; } const r = canvas.getBoundingClientRect(); mark.style.left = r.left + pt[0] * r.width + "px"; mark.style.top = r.top + pt[1] * r.height + "px"; mark.hidden = false; };
  const markerOff = () => { if (!RV.pick) { mark.hidden = true; if (ovShow) { ovShow = null; ovDraw(); } } };

  // ---- a note
  const dlg = el("div", { id: "rv-note", className: "panel", hidden: true }); dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-label", "Note");
  const meta = el("div", { className: "meta" }), ta = el("textarea", { placeholder: "What's wrong here? Draw on the frame to show it (tap = a ring)." });
  const pens = el("div", { className: "pens" }), sws = Object.keys(PEN).map((c) => { const b = btn("", () => { DRAW.c = c; pensSync(); }, { r: "Red", y: "Yellow", c: "Cyan" }[c] + " pen"); b.className = "sw"; b.style.background = PEN[c]; b.dataset.c = c; return b; });
  const bArrow = btn("Arrow", () => { DRAW.arrow = !DRAW.arrow; pensSync(); }, "Strokes end in an arrowhead");
  const pensSync = () => { sws.forEach((b) => b.setAttribute("aria-pressed", b.dataset.c === DRAW.c)); bArrow.setAttribute("aria-pressed", DRAW.arrow); };
  pens.append(el("span", { textContent: "Pen" }), ...sws, bArrow, btn("Undo", () => { if (DRAW.raw.length) DRAW.raw.pop(); else if (RV.pick) RV.pick.pt = null; ovDraw(); noteMeta(); }, "Undo the last stroke (Ctrl+Z)"),
    btn("Clear", () => { DRAW.raw = []; if (RV.pick) RV.pick.pt = null; ovDraw(); noteMeta(); }, "Clear the strokes and the ring")); pensSync();
  dlg.append(el("b", { textContent: "NOTE" }), meta, pens, ta, el("div", { className: "acts" }, [btn("Cancel", () => noteClose()), btn("Save (Ctrl+Enter)", () => noteSave())]));
  guard(dlg); ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) noteSave(); });
  addEventListener("keydown", (e) => { if (!dlg.hidden && (e.ctrlKey || e.metaKey) && e.code === "KeyZ" && e.target !== ta) { e.preventDefault(); if (DRAW.raw.length) DRAW.raw.pop(); ovDraw(); } }); document.body.appendChild(dlg);
  const noteMeta = () => { const p = RV.pick; if (!p) return; const ns = DRAW.raw.length; meta.textContent = `${p.t.toFixed(2)} s \u00b7 ${p.shot || "\u2014"} \u00b7 ${p.cam}${ns ? ` \u00b7 ${ns} stroke${ns > 1 ? "s" : ""}` : " \u00b7 draw on the frame"}${p.pt ? " \u00b7 ring" : ""}`; };
  function noteOpen(i) {
    if (!RV.open) open(); playing = false;
    if (i >= 0) { const n = RV.notes[i]; goto(i); RV.editing = i; RV.pick = { ...n }; DRAW.raw = (n.draw || []).map((s) => ({ c: s.c, a: s.a, p: s.p.slice() })); ta.value = n.text; }
    else { RV.editing = -1; RV.pick = { t: +t.toFixed(4), shot: shotName(t), ...camNow(), model: model(), settings: setupDiff(), pt: null, text: "" }; DRAW.raw = []; ta.value = ""; }
    DRAW.cur = null; mark.hidden = true; ovShow = RV.pick; ov.classList.add("on"); ovDraw(); noteMeta(); dlg.hidden = false; setTimeout(() => ta.focus(), 0);
  }
  function noteClose() { dlg.hidden = true; RV.pick = null; DRAW.cur = null; mark.hidden = true; ov.classList.remove("on"); ovShow = null; ovDraw(); }
  function noteSave() { const p = RV.pick; if (!p) return; const text = ta.value.trim(), D = simplify(DRAW.raw);
    if (RV.editing >= 0) { const n = RV.notes[RV.editing]; n.text = text; n.pt = p.pt; n.draw = D; n.thumb = grab(n.pt, D); }
    else { p.text = text; p.done = false; p.id = Date.now().toString(36); p.draw = D; p.thumb = grab(p.pt, D); RV.notes.push(p); }
    save(); noteClose(); listDraw(); toast(RV.editing >= 0 ? "NOTE UPDATED" : `NOTE ${RV.notes.length} SAVED`); }

  // ---- the list
  const list = el("div", { id: "rv-list", className: "panel", hidden: true }); list.setAttribute("aria-label", "Review notes"); guard(list); document.body.appendChild(list);
  const fmt = (v) => "[" + v.map((x) => (+x).toFixed(3)).join(",") + "]";
  const line = (n, i) => { const set = Object.entries({ models: n.model, ...(n.settings || {}) }).map(([k, v]) => k + ":" + v).join(",");
    return `#${i + 1} t=${n.t.toFixed(2)} shot="${(n.shot || "").replace(/"/g, "'")}" cam=${n.cam} pos=${fmt(n.pos)} look=${fmt(n.look)} fov=${n.fov}${n.pt ? " pt=" + fmt(n.pt) : ""}${n.draw && n.draw.length ? " draw=" + drawStr(n.draw) : ""} settings=${set} status=${n.done ? "done" : "open"} : ${(n.text || "").replace(/\r?\n/g, " \\n ")}`; };
  const allText = () => RV.notes.map(line).join("\n");
  const outBox = el("textarea", { readOnly: true, hidden: true }); outBox.style.minHeight = "120px";
  const inBox = el("textarea", { hidden: true, placeholder: "Paste notes text here (lines starting #n t=...), then Import." });
  const bDoImport = btn("Import", () => importText(inBox.value)); bDoImport.hidden = true;
  function listDraw() { if (list.hidden) return; list.replaceChildren();
    list.append(el("div", { className: "acts" }, [el("h3", { textContent: `NOTES (${RV.notes.length})` }), btn("Copy all", copyAll), btn("Import\u2026", () => { inBox.hidden = !inBox.hidden; bDoImport.hidden = inBox.hidden; if (!inBox.hidden) inBox.focus(); }), btn("Close", () => { list.hidden = true; })]), outBox, inBox, bDoImport);
    RV.notes.map((n, i) => [n, i]).sort((x, y) => (x[0].done ? 1 : 0) - (y[0].done ? 1 : 0) || x[1] - y[1]).forEach(([n, i]) => { const it = el("div", { className: "it" + (n.done ? " done" : "") }), img = el("img", { src: n.thumb || "", alt: `note ${i + 1}` }); img.onclick = () => goto(i);
      const hd = el("div", { className: "hd", textContent: `#${i + 1} \u00b7 ${n.t.toFixed(2)} s \u00b7 ${n.cam} \u00b7 ${n.shot || ""}` }); hd.onclick = () => goto(i);
      it.append(n.thumb ? img : el("div"), el("div", {}, [hd, el("div", { className: "tx", textContent: n.text || "(no text)" }),
        el("div", { className: "acts" }, [btn("Go", () => goto(i)), btn("Edit", () => noteOpen(i)), btn(n.done ? "Reopen" : "Done", () => { n.done = !n.done; save(); listDraw(); }), btn("Delete", () => { if (confirmDel(i)) { RV.notes.splice(i, 1); save(); listDraw(); } })])]));
      list.appendChild(it); }); }
  let delArm = -1, delAt = 0;
  const confirmDel = (i) => { const now = performance.now(); if (delArm === i && now - delAt < 3000) { delArm = -1; return true; } delArm = i; delAt = now; toast("PRESS DELETE AGAIN TO REMOVE NOTE " + (i + 1)); return false; };   // (no confirm(): it is blocked in the artifact's frame)
  function copyAll() { const txt = allText(); outBox.value = txt; outBox.hidden = false;
    const fallback = () => { outBox.focus(); outBox.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} toast(ok ? "NOTES COPIED" : "SELECT THE TEXT AND COPY IT"); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast("NOTES COPIED"), fallback); else fallback(); } catch (e) { fallback(); } }
  const num3 = (s) => s ? s.replace(/[\[\]]/g, "").split(",").map(Number) : null;
  function parseLine(s) { const m = s.match(/^#(\d+)\s+t=([\d.]+)\s+shot="([^"]*)"\s+cam=(film|free)\s+pos=(\[[^\]]*\])\s+look=(\[[^\]]*\])\s+fov=([\d.]+)(?:\s+pt=(\[[^\]]*\]))?(?:\s+draw=(\[\[\S*\]\]))?\s+settings=(\S*)(?:\s+status=(open|done))?\s+:\s?(.*)$/);
    if (!m) return null; const set = {}; let mdl = "detailed"; (m[10] || "").split(",").filter(Boolean).forEach((kv) => { const [k, v] = kv.split(":"); if (k === "models") mdl = v; else set[k] = v; });
    return { n: +m[1], t: +m[2], shot: m[3], cam: m[4], pos: num3(m[5]), look: num3(m[6]), fov: +m[7], pt: num3(m[8]), draw: parseDraw(m[9]), model: mdl, settings: set, done: m[11] === "done", text: m[12].replace(/ \\n /g, "\n") }; }
  function parseDraw(s) { if (!s) return []; return (s.slice(2, -2).split("],[")).map((q) => { const a = q.split(","), c = a[0]; return { c: c.toLowerCase(), a: c !== c.toLowerCase(), p: a.slice(1).map(Number) }; }).filter((x) => PEN[x.c] && x.p.length >= 2); }
  function importText(txt) { let upd = 0, add = 0;
    for (const s of String(txt || "").split(/\r?\n/)) { const p = parseLine(s.trim()); if (!p) continue; const ex = RV.notes[p.n - 1];
      if (ex && Math.abs(ex.t - p.t) < 0.006) { ex.done = p.done; ex.text = p.text; if (p.draw.length) ex.draw = p.draw; upd++; }
      else { const { n, ...rest } = p; RV.notes.push({ ...rest, id: Date.now().toString(36) + add, thumb: "" }); add++; } }
    save(); inBox.value = ""; inBox.hidden = true; bDoImport.hidden = true; listDraw(); toast(`IMPORTED: ${upd} UPDATED, ${add} ADDED`); }

  // ---- go to a note: its time, its camera (placeNote: also tools/review_render.js)
  function placeNote(n) {
    playing = false; setT(n.t);
    if (n.cam === "free") { setFree(true); if (orbit.follow) setFollow(false); const P = new V().fromArray(n.pos), L = new V().fromArray(n.look), d = P.clone().sub(L), r = d.length() || 1;
      orbit.target.copy(L); orbit.r = r; orbit.theta = Math.atan2(d.x, d.z); orbit.phi = Math.acos(clamp(d.y / r, -1, 1)); setFov(n.fov); }
    else { setFree(false); setFov(n.fov); }
  }
  function goto(i) { const n = RV.notes[i]; if (!n) return false; if (!RV.open) open(); if (RV.pick) noteClose();
    placeNote(n);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (!RV.pick) { ovShow = { draw: n.draw || [], pt: n.pt }; ovDraw(); } })); return true; }

  // ---- open / close
  function open() { if (RV.open) return; if (!$("title").classList.contains("hide")) { startGame("play"); playing = false; $("play").textContent = "Play"; setT(0); }
    RV.open = true; document.body.classList.add("reviewing"); bar.hidden = false; rb.setAttribute("aria-pressed", "true"); loop(); }
  function close() { RV.open = false; cancelAnimationFrame(RV.raf); document.body.classList.remove("reviewing"); bar.hidden = true; list.hidden = true; noteClose(); mark.hidden = true; ovShow = null; ovDraw(); rb.setAttribute("aria-pressed", "false"); }
  addEventListener("keydown", (e) => { if (!RV.open || !dlg.hidden) return; const tg = e.target.tagName; if (tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT") return;
    if (e.code === "KeyN") { e.preventDefault(); noteOpen(-1); }
    else if (e.code === "Comma") { e.preventDefault(); step(e.shiftKey ? -1 : -1 / 30); } else if (e.code === "Period") { e.preventDefault(); step(e.shiftKey ? 1 : 1 / 30); }
    else if (e.code === "Escape") close(); });
  const rb = el("button", { id: "b-review", type: "button", textContent: "REVIEW", title: "Review the film and take notes" }); rb.setAttribute("aria-pressed", "false");
  rb.onclick = (e) => { e.stopPropagation(); RV.open ? close() : open(); if (document.activeElement) document.activeElement.blur(); };
  $("b-hideui").after(rb);
  { const tr = document.querySelector("#title .row"); if (tr) { const tb = el("button", { id: "t-review", type: "button", textContent: "Review" }); tb.onclick = (e) => { e.stopPropagation(); open(); }; tr.appendChild(tb); } }   // (the title screen covers the corner button)
  window.__st && (window.__st.review = { notes: () => RV.notes.map((n, i) => ({ i, line: line(n, i), ...n, thumb: n.thumb ? n.thumb.length : 0 })), goto, open, close, text: allText, isOpen: () => RV.open, parse: parseLine, paint, place: placeNote });
}
