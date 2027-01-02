/* ---------- game state, modes, UI ---------- */
let fixedCam = null, cuesReady = false;
let t = 0, playing = false, lastReal = performance.now(), cardShownAt = null, lastT = -1, deaths = 0, attractTimer = null, chapterShownAt = -1, lastShot = -1, uiHidden = false;
try { deaths = +localStorage.getItem("snaptrap-deaths") || 0; } catch (e) {}
const toast = (msg) => { const el = $("toast"); el.textContent = msg; el.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("show"), 1400); };
function setT(v) {
  if (escapeAt !== null && v < escapeAt) { escapeAt = null; branch = "taken"; }
  if (v < QTE0) meter = 0;
  t = clamp(v, 0, endT()); lastT = t; if (t < cardT()) cardShownAt = null; chapterShownAt = -1; lastShot = -1;
  if (SND20 && cuesReady) cueSync(t, true);   // (snd20: a seek cuts what is sounding and what was scheduled ahead)
}
function restart() { try { PFS.ms.length = 0; PFS.n.length = 0; } catch (e) {} escapeAt = null; branch = "taken"; meter = 0; Object.assign(stats, { mash: 0, peak: 0, cuts: 0, slashHit: null, bites: 0 }); grabTooth.userData.drop = null; setT(0); playing = true; $("play").textContent = "Pause"; $("stats").classList.remove("show"); }
function togglePlay() { if (t >= endT()) { restart(); return; } playing = !playing; $("play").textContent = playing ? "Pause" : "Play"; }
function setMode(m) {
  S.mode = m;
  document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === m));
  $("director").hidden = m !== "director"; $("slate").hidden = m !== "director"; $("photo").hidden = m !== "photo"; $("coin").hidden = m !== "attract";
  document.body.classList.toggle("nohud", m === "photo" || !S.hud);
  if (m === "photo") { playing = false; $("play").textContent = "Play"; setFree(true); }
  if (m === "attract") { if (!playing) restart(); }
  if (m === "play" && !uiHidden) document.body.classList.remove("clean");
}
function startGame(mode) {
  AU.start(); $("title").classList.add("hide"); if (document.activeElement) document.activeElement.blur(); setMode(mode || "play"); if (PHONE.on) resize();   // (mob20: the phone's portrait band, below)
  if (mode === "photo") { setT(T_HANG + 0.1); playing = false; setFree(true); return; }
  restart(); if (mode === "director") { playing = true; }
}
function showTitle() { playing = false; $("play").textContent = "Play"; $("title").classList.remove("hide"); if (PHONE.on && typeof resize === "function" && VIEW.band) resize(); $("card").classList.remove("show"); $("deaths").textContent = deaths ? `TAKEN ${deaths} TIME${deaths === 1 ? "" : "S"}` : "THE PIT HAS NOT EATEN TODAY"; setMode("play"); }
$("start").onclick = () => startGame("play"); $("t-attract").onclick = () => startGame("attract"); $("t-director").onclick = () => startGame("director"); $("t-photo").onclick = () => startGame("photo");
$("play").onclick = togglePlay; $("restart").onclick = restart; $("cont").onclick = () => { AU.fire("ui"); restart(); }; $("cardTitleBtn").onclick = showTitle;
$("speed").oninput = (e) => { S.speed = +e.target.value; $("speedv").textContent = S.speed.toFixed(2).replace(/0$/, "") + "×"; };
$("scrub").addEventListener("input", (e) => { setT((+e.target.value / 1000) * endT()); playing = false; $("play").textContent = "Play"; });
$("c-cine").onclick = () => setFree(false); $("c-free").onclick = () => setFree(true);
document.querySelectorAll("[data-staging]").forEach((b) => b.onclick = () => { S.staging = b.dataset.staging; document.querySelectorAll("[data-staging]").forEach((x) => x.setAttribute("aria-pressed", x === b)); buildShotList(); savePrefs(); });
document.querySelectorAll("[data-clutter]").forEach((b) => b.onclick = () => { S.clutter = b.dataset.clutter; document.querySelectorAll("[data-clutter]").forEach((x) => x.setAttribute("aria-pressed", x === b)); savePrefs(); });
$("impact").onchange = (e) => { S.impact = e.target.checked; savePrefs(); };
document.querySelectorAll("[data-sky]").forEach((b) => b.onclick = () => { S.sky = b.dataset.sky; document.querySelectorAll("[data-sky]").forEach((x) => x.setAttribute("aria-pressed", x === b)); });
document.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => { AU.start(); setMode(b.dataset.mode); if (b.dataset.mode !== "photo" && !playing && t < endT()) { playing = true; $("play").textContent = "Pause"; } });
$("diff").onchange = (e) => { S.diff = e.target.value; };
const bindRange = (id, key, fmt, after) => { const el = $(id), out = $("o-" + id); const upd = () => { S[key] = +el.value; out.textContent = fmt(S[key]); after && after(); }; el.addEventListener("input", upd); upd(); };
bindRange("fog", "fog", (v) => v.toFixed(3), () => { scene.fog.density = S.fog; post.uniforms.edgeFar.value = S.fog > 0.005 ? 2.6 / S.fog : 60; });
bindRange("exp", "exposure", (v) => v.toFixed(2) + "×", () => { post.uniforms.exposure.value = S.exposure; });
bindRange("pix", "pixel", (v) => v + " px", () => { if (rtColor) makeTargets(); });
bindRange("hand", "hand", (v) => v.toFixed(1) + "×");
bindRange("vol", "vol", (v) => Math.round(v * 100) + "%");
$("snd").onchange = (e) => { S.sound = e.target.checked; if (S.sound) AU.start(); };
$("lbx").onchange = (e) => { S.lbx = e.target.checked; };
$("hud").onchange = (e) => { S.hud = e.target.checked; document.body.classList.toggle("nohud", S.mode === "photo" || !S.hud); };
$("style").onchange = (e) => { applyStyle(e.target.value); try { localStorage.setItem("snaptrap-style", e.target.value); } catch (er) {} };
$("dither").onchange = (e) => { post.uniforms.mode.value = +e.target.value; };
$("edges").onchange = (e) => { post.uniforms.edges.value = e.target.checked ? 1 : 0; };
function applyPalette(name) {
  const [d, l] = PALETTES[name];
  post.uniforms.cDark.value.set(d); post.uniforms.cLight.value.set(l);
  document.documentElement.style.setProperty("--ink", d); document.documentElement.style.setProperty("--paper", l);
  try { localStorage.setItem("snaptrap-palette", name); } catch (e) {}
}
const PREF = (() => { try { return JSON.parse(localStorage.getItem("snaptrap-prefs") || "{}"); } catch (e) { return {}; } })();
const savePrefs = () => { try { localStorage.setItem("snaptrap-prefs", JSON.stringify({ staging: S.staging, clutter: S.clutter, impact: S.impact, sky: S.sky, diff: S.diff, sound: S.sound, vol: S.vol, lbx: S.lbx, hud: S.hud, hand: S.hand, dither: +$("dither").value, edges: $("edges").checked, pixel: S.pixel })); } catch (e) {} };
if (PREF.sky && document.querySelector(`[data-sky="${PREF.sky}"]`)) { S.sky = PREF.sky; document.querySelectorAll("[data-sky]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.sky === PREF.sky)); }
if (PREF.staging === "classic" || PREF.staging === "clear") { S.staging = PREF.staging; document.querySelectorAll("[data-staging]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.staging === S.staging)); buildShotList(); }
if (PREF.clutter === "lean" || PREF.clutter === "full") { S.clutter = PREF.clutter; document.querySelectorAll("[data-clutter]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.clutter === S.clutter)); }
if (typeof PREF.impact === "boolean") { S.impact = PREF.impact; $("impact").checked = PREF.impact; }
if (PREF.diff && DIFF[PREF.diff]) { S.diff = PREF.diff; $("diff").value = PREF.diff; }
if (typeof PREF.sound === "boolean") { S.sound = PREF.sound; $("snd").checked = PREF.sound; }
if (typeof PREF.vol === "number") { $("vol").value = PREF.vol; $("vol").dispatchEvent(new Event("input")); }
if (typeof PREF.hand === "number") { $("hand").value = PREF.hand; $("hand").dispatchEvent(new Event("input")); }
if (typeof PREF.pixel === "number") { $("pix").value = PREF.pixel; $("pix").dispatchEvent(new Event("input")); }
if (typeof PREF.lbx === "boolean") { S.lbx = PREF.lbx; $("lbx").checked = PREF.lbx; }
if (typeof PREF.hud === "boolean") { S.hud = PREF.hud; $("hud").checked = PREF.hud; document.body.classList.toggle("nohud", !S.hud); }
if (typeof PREF.dither === "number") { $("dither").value = PREF.dither; post.uniforms.mode.value = PREF.dither; }
if (typeof PREF.edges === "boolean") { $("edges").checked = PREF.edges; post.uniforms.edges.value = PREF.edges ? 1 : 0; }
$("knobs").addEventListener("change", savePrefs); $("knobs").addEventListener("click", (e) => { if (e.target.closest("[data-sky]")) setTimeout(savePrefs, 0); });
let pal = "sepia"; try { pal = localStorage.getItem("snaptrap-palette") || "sepia"; } catch (e) {}
if (!PALETTES[pal]) pal = "sepia";
$("palette").value = pal; applyPalette(pal);
$("palette").onchange = (e) => applyPalette(e.target.value);
CHAPTERS.forEach(([t0, n, name]) => { const b = document.createElement("button"); b.textContent = n; b.title = name; b.onclick = () => { setT(t0); playing = true; $("play").textContent = "Pause"; }; $("chapters").appendChild(b); });
function buildShotList() { $("shots").innerHTML = ""; const list = stagedShots(0, basePose()); list.forEach(([name, t0], i) => { const b = document.createElement("button"); b.innerHTML = `<span>${String(i + 1).padStart(2, "0")}</span> ${name} <span>${t0.toFixed(1)}s</span>`; b.onclick = () => { setT(t0 + 0.01); playing = false; $("play").textContent = "Play"; setFree(false); lastShot = i; }; $("shots").appendChild(b); }); }
buildShotList();
$("ph-snap").onclick = async () => {
  const name = `snaptrap-${S.style}-${t.toFixed(1)}s.png`;
  const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
  const dl = window.claude && window.claude.use ? await window.claude.use("downloads").catch(() => null) : null;
  if (dl) { try { await dl.save({ filename: name, data: blob }); toast("SAVED"); } catch (e) { if (e && e.code !== "declined") toast("SAVE UNAVAILABLE"); } return; }
  const a = document.createElement("a"); a.download = name; a.href = URL.createObjectURL(blob); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast("SAVED");
};
$("ph-ui").onclick = () => { uiHidden = !uiHidden; document.body.classList.toggle("clean", uiHidden); $("ph-ui").textContent = uiHidden ? "SHOW UI" : "HIDE UI"; };
$("ph-exit").onclick = () => { uiHidden = false; document.body.classList.remove("clean"); setMode("play"); setFree(false); };
document.addEventListener("click", (e) => { const b = e.target.closest("button, summary"); if (b && b.id !== "mash" && b.id !== "tqBtn") b.blur(); });
canvas.addEventListener("pointerdown", () => { if (S.mode === "attract") showTitle(); });
addEventListener("keyup", (e) => { keys[e.code] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
addEventListener("keydown", (e) => {
  if (S.mode === "attract" && !$("title").classList.contains("hide")) return;
  if (S.mode === "attract") { showTitle(); return; }
  const tg = e.target.tagName; if (tg === "INPUT" || tg === "SELECT" || tg === "BUTTON" || tg === "SUMMARY") return;
  if (!$("title").classList.contains("hide")) { if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); startGame("play"); } return; }
  if (e.code === "Space") { e.preventDefault(); if (qteActive(t) && playing) mash(); else if (tqActive(t) && playing) slashTry(); else togglePlay(); }
  if (e.code === "KeyP") togglePlay();
  if (e.code === "KeyE") { if (tqActive(t) && playing) slashTry(); else if (qteActive(t) && playing) mash(); }
  if (e.code === "KeyR") restart();
  if (e.code === "Enter" && t < T_BURST - 0.6) skipIntro();
  if (e.code === "KeyK") ctlToggle();
  if (e.code === "KeyH") { uiHidden = !uiHidden; document.body.classList.toggle("clean", uiHidden); }
  if (FLY[e.code] || e.code === "ShiftLeft" || e.code === "ShiftRight") { keys[e.code] = true; if (FLY[e.code]) e.preventDefault(); }
  if (e.code === "KeyC") centreOnHer();
  if (e.code === "KeyX") xrSet(XR_MODES[(XR_MODES.indexOf(XR.mode) + 1) % 3]);
  if (e.code === "Equal" || e.code === "NumpadAdd") { if (S.cam !== "free") setFree(true); setFov(cam.fov / 1.12); }
  if (e.code === "Minus" || e.code === "NumpadSubtract") { if (S.cam !== "free") setFree(true); setFov(cam.fov * 1.12); }
  if (e.code === "Digit0") setFov(FOV0);
  if (e.code === "KeyF") { if (S.cam !== "free") setFree(true); setFollow(!orbit.follow); }
  if (e.code === "BracketRight") { const n = CHAPTERS.find((c) => c[0] > t + 0.01); setT(n ? n[0] : 0); }
  if (e.code === "BracketLeft") { const p = [...CHAPTERS].reverse().find((c) => c[0] < t - 0.5); setT(p ? p[0] : 0); }
});
function skipIntro() { if (t >= T_BURST - 0.6) return; setT(T_BURST - 0.55); playing = true; $("play").textContent = "Pause"; AU.fire("ui"); }
$("skip").onclick = skipIntro;
const ctlToggle = () => { const on = document.body.classList.toggle("noctl"); $("b-hideui").textContent = on ? "SHOW CONTROLS" : "HIDE CONTROLS"; if (document.activeElement) document.activeElement.blur(); };   // (v40.2) the user: hide the controls with a button; prompts and subtitles stay
$("b-hideui").onclick = () => { phCtlUser = true; ctlToggle(); };
function mash() {
  if (!qteActive(t) || !playing) return;
  const d = DIFF[S.diff];
  meter = Math.min(1, meter + d.gain); stats.mash++; stats.peak = Math.max(stats.peak, meter);
  const q = $("qte"); q.classList.remove("hit"); void q.offsetWidth; q.classList.add("hit"); AU.fire("mash", meter);
  if (meter >= 1 && (t < T_HANG || d.deep)) triggerEscape();
}
/* (open21, qa20 E1/E2) the escape's pose starts from the KEYED pose at the escape instant (poseBase), with every layer that had hold of her let go
   at once (the feelers' pulls, the hands on the ground or the lip, the hang): her root jumped 49 cm in the frame of the escape at 21.0 (15 cm at
   19.0), her tail 60 deg. escSnap is her whole rig as the swallowed film has her at that instant (posed once, with the escape set aside, and cached
   on escapeAt: a pure function of it); for ESC_BLEND seconds every bone goes from there to the escape's pose. */
let _escSnap = null, _escSnapK = null, _escOff = null, _escE0 = null, _escCam = null;
function escSlerp(out, a, b, t) { const c = clamp(a.dot(b), -1, 1); if (c > 0.9995) { out.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, a.w + (b.w - a.w) * t).normalize(); return; }
  const th = Math.acos(c), si = Math.sin(th), k0 = Math.sin((1 - t) * th) / si, k1 = Math.sin(t * th) / si; out.set(k0 * a.x + k1 * b.x, k0 * a.y + k1 * b.y, k0 * a.z + k1 * b.z, k0 * a.w + k1 * b.w).normalize(); }
function escSnap() {
  if (_escSnapK === escapeAt && _escSnap) return _escSnap;
  const e = escapeAt, br = branch; escapeAt = null; branch = "taken";
  try { const P = pose(herT(e)); applyPose(P, herT(e)); char.updateMatrixWorld(true); const c = shotBase(e, P); _escCam = [c[0].clone(), c[1].clone()]; } finally { escapeAt = e; branch = br; }   // (open22: and the lens the film had on her at that instant, for shotAt: see 14_camera)
  const S = []; char.traverse((o) => { if (o.isBone || o === char || o.type === "Object3D" || o.type === "Group") S.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); });
  const live = char.position.clone(); { const P = pose(e); applyPose(P, e); }                 // the escape's own first frame: where ITS root starts
  for (const r of S) { const q0 = r[0].quaternion; r.push(q0.clone()); if (r[2].dot(q0) < 0) r[2].set(-r[2].x, -r[2].y, -r[2].z, -r[2].w); }   // (each bone's live rotation written on the side of the escape's first one)
  _escOff = live.sub(char.position); _escE0 = new Map(S.map((r) => [r[0], r[4]])); _escSnap = S; _escSnapK = e; return S;
}
/* her bones turn from the live pose to the escape's over ESC_BLEND; her ROOT is not pulled between a frozen point and a pose that is already
   travelling (2 m in 0.8 s from the bottom of the hang: that blend alone moved her 14 cm a frame): the gap between where she was and where the
   escape starts her (_escOff) is carried along and let go over ESC_ROOT seconds */
const ESC_ROOT = 0.6, _escPrev = new Map(); let _escPrevT = -1, _escPrevK = null;
function escBlend(tt) {
  if (!ESC21 || escapeAt === null) return; const tau = tt - escapeAt; if (tau < 0 || (_escSnapK === escapeAt && tau >= Math.max(ESC_BLEND, ESC_ROOT))) return;   // (open22: the snapshot is taken on the first frame after the escape whatever tau is (a seek past the blend): the lens needs it)
  const cur = new Map(); char.traverse((o) => cur.set(o, [o.position.clone(), o.quaternion.clone(), o.scale.clone()]));
  const S = escSnap(), S_E0 = _escE0, k = clamp(tau / ESC_BLEND, 0, 1), w = k * k * (3 - 2 * k), kr = clamp(tau / ESC_ROOT, 0, 1), wr = kr * kr * (3 - 2 * kr);
  for (const [o, c] of cur) { o.position.copy(c[0]); o.quaternion.copy(c[1]); o.scale.copy(c[2]); }
  if (tau >= Math.max(ESC_BLEND, ESC_ROOT)) { char.updateMatrixWorld(true); return; }
  const seq = _escPrevK === escapeAt && tau > _escPrevT && tau - _escPrevT < 0.1; _escPrevK = escapeAt; _escPrevT = tau;
  for (const [o, p, q, sc] of S) { const c = cur.get(o); if (!c) continue;
    if (o === char) o.position.copy(c[0]).addScaledVector(_escOff, 1 - wr); else o.position.copy(p).lerp(c[0], w);
    /* (open22) this frame's rotation is written on the side of LAST frame's (in play), and only on the side of the escape's first one when there
       is no last frame (the first frame, or a seek into the blend). Against the first one alone, a bone the escape's own motion took more
       than 90 deg from where it began (her arm wheeling, pressed at 16.0) changed sign mid-blend and the slerp went round the other way:
       left shoulder 34 deg in a frame at +0.3 s */
    const e0 = S_E0.get(o), b = c[1], ref = (seq && _escPrev.get(o)) || e0; if (ref && b.dot(ref) < 0) b.set(-b.x, -b.y, -b.z, -b.w); if (ref) { const pq = _escPrev.get(o); if (pq) pq.copy(b); else _escPrev.set(o, b.clone()); }
    escSlerp(o.quaternion, q, b, w); o.scale.copy(sc).lerp(c[2], w); }
  char.updateMatrixWorld(true);
}
function triggerEscape() {
  escapeAt = t; branch = t < T_EDGE ? "escaped" : "clawed"; herAtEscape = char.position.clone().setY(0.1);
  if (SND20) { AU.cue(0, "", 0, "shriek"); if (!CUES.some((c) => c[1] === "rip" && c[0] > t - 0.3 && c[0] <= t + 0.05)) AU.cue(0, "", 0, "rip");   /* (pressed as the film's own rip sounds: not twice) */ AU.cue(0, "", 0, "shut", undefined, 0.6); }   // (snd20: on the voice bus and the audio clock, so a seek cuts them and the probe hears them)
  else { AU.fire("shriek"); AU.fire("rip"); setTimeout(() => AU.fire("shut"), 600); }
}
let tqState = null;
function slashTry() {
  if (!tqActive(t) || tqState) return;
  const u = (t - (T_SLASH - 0.55)) / 0.53;
  if (u > 0.72) { tqState = "good"; stats.slashHit = true; meter = Math.min(1, meter + 0.3); stats.peak = Math.max(stats.peak, meter); toast("CLEAN CUT  +30% GRIP"); AU.fire("ui"); }
  else { tqState = "bad"; stats.slashHit = false; toast("TOO EARLY"); }
  $("tq").classList.add(tqState);
}
$("mash").addEventListener("pointerdown", (e) => { e.preventDefault(); mash(); });
$("tqBtn").addEventListener("pointerdown", (e) => { e.preventDefault(); slashTry(); });
/* (mob20, phone mode: in portrait, while the film runs, the picture is a 16:9 band across the top of the screen with the controls under it
   (body.phband, 00_page). It was the whole tall screen: a narrow crop of every shot, 4.7x the pixels of the landscape picture, with the
   control bar over its lower half. The title keeps the full screen. In landscape the controls start hidden (SHOW CONTROLS brings them
   back); once the button has been used it is left as the user set it.) */
let phCtlUser = false;
if (PHONE.on) { const m = document.createElement("button"); m.id = "b-more"; m.type = "button"; m.textContent = "MORE"; m.title = "Show or hide the speed, chapters and camera controls";   // (qa20 #34: the portrait bar is one row until this is tapped)
  m.onclick = () => { const on = document.body.classList.toggle("phmore"); m.textContent = on ? "LESS" : "MORE"; }; $("bar").appendChild(m); }
if (PHONE.on) {   // (mob20, qa20 #19: on a touch screen the prompts say tap, not keys)
  const cr = document.querySelector("#title .creds"); if (cr) cr.textContent = "Tap fast to break free. Tap the ring when the slash prompt appears. Drag to look around. Sound is procedural; use headphones.";
  $("mash").textContent = "TAP! TAP! TAP!"; $("tqBtn").textContent = "SLASH \u00b7 TAP"; $("skip").textContent = "SKIP INTRO"; $("b-hideui").title = "Hide or show the controls";
}
function phLayout() {
  if (!PHONE.on) return false;
  const B = document.body, port = innerHeight > innerWidth, film = $("title").classList.contains("hide"), band = port && film;
  B.classList.add("phone"); B.classList.toggle("phband", band);
  if (film && !phCtlUser && B.classList.contains("noctl") !== !port) { B.classList.toggle("noctl", !port); $("b-hideui").textContent = !port ? "SHOW CONTROLS" : "HIDE CONTROLS"; }
  if (port && !phCtlUser) $("knobs").open = false;
  if (band && !phLayout.hint) { phLayout.hint = true; setTimeout(() => toast("ROTATE THE PHONE FOR A BIGGER PICTURE"), 6000)   /* (after the act title has gone, qa20 #40) */; }
  return band;
}
function resize() {
  const band = phLayout(); VIEW.band = band; VIEW.w = innerWidth; VIEW.h = band ? Math.max(120, Math.min(Math.round(innerWidth * 9 / 16), Math.round(innerHeight * 0.6))) : innerHeight;
  if (PHONE.on) { document.documentElement.style.setProperty("--pich", VIEW.h + "px"); document.documentElement.style.setProperty("--pict", band ? "calc(env(safe-area-inset-top, 0px) + " + Math.round(clamp((innerHeight - VIEW.h) * 0.2, 0, 160)) + "px)" : "0px"); }   // (--pict: the portrait band sits in the upper-middle, qa20 #40)
  renderer.setSize(VIEW.w, VIEW.h, false); cam.aspect = VIEW.w / VIEW.h; cam.updateProjectionMatrix(); makeTargets(); }
addEventListener("resize", resize);
if (innerWidth < 760) $("knobs").open = false;
let st0 = "vhs80"; try { st0 = localStorage.getItem("snaptrap-style") || (LOOK.auto ? "ps1" : "vhs80"); } catch (e) {}   /* (mob20: the low-poly models a slow phone was given come with their own style, as the Models button gives them) */   // first-time visitors get the VHS '80s look
if (!STYLES[st0]) st0 = "vhs80";
resize();
applyStyle(st0);
showTitle();

/* ---------- sound cues: fired when scene time crosses them while playing ---------- */
const CUES = [
  [0.45, "step"], [0.75, "step"], [1.05, "step"], [T_SWIPE1, "swipe"], [1.65, "step"], [1.95, "step"], [2.25, "step"], [T_SWIPE2, "swipe"], [2.85, "step"], [3.15, "step"], [3.45, "step"], [3.75, "step"],
  [T_GEAR + 0.2, "step", true], [T_SEE + 0.5, "step", true], [T_SEE + 0.85, "step", true], [T_SEE + 1.2, "step", true], [T_POKE, "poke"], [T_TWITCH, "twitch"],
  [T_BURST - 0.02, "roar"], [T_BURST + 0.1, "birds"], [T_BURST + 0.2, "thud", 0.4], [T_SCRAMBLE + 0.1, "drag", 0.3], [T_FLEE + 0.1, "step"], [T_FLEE + 0.3, "step"], [T_FLEE + 0.5, "step"], [T_WHIP, "whip"], [T_WHIP + 0.08, "crack"], [T_FLEE + 0.9, "step"],
  [T_LOG + 0.2, "thud", 0.35], [T_TRIP, "coil"], [T_TRIP + 0.45, "thud", 0.6], [T_PRONE + 0.1, "drag", 0.8], [T_PRONE + 0.9, "drag", 0.7], [T_SLASH, "slash"], [T_SLASH + 0.03, "squelch", 0.5], ...(OPEN_X > 0 ? [[T_TAUNT + 0.2, "coil"], [T_TAUNT + 0.7, "coil"], [TAUNT_FEINT + 0.48, "swipe"]] : []), [T_WRIST - 0.2, "coil"], [T_WRIST, "squelch", 0.3], [T_WAIST - 0.25, "coil"], [T_WAIST + 0.1, "thud", 0.4],
  [T_EDGE + 0.3, "drag", 0.9], [T_HANG, "thud", 0.5], [T_ANCHOR - 0.2, "rip"], [T_ANCHOR, "anchor"], [T_POP, "pop"], [T_POP + 0.5, "squelch", 0.4], [T_HAUL - 0.1, "claws"], [T_YANK, "thud", 0.7], [T_YANK + 0.05, "squelch", 0.5], [T_TOOTH, "snapTooth"],
  [T_BITE - 0.3, "coil"], [T_BITEHIT, "bite"], [T_BITEHIT + 0.2, "squelch", 0.6], [T_LUNGE, "claws"], [T_LUNGE + 0.3, "claws"], [T_SNAP - 0.05, "shut"],
  [T_IN + 0.2, "gurgle"], [T_IN + 0.5, "drag", 0.6], [T_GULP - 0.3, "coil"], [T_GULP, "gulp"], [T_GULP + 0.4, "clamp", 0.5], [T_THROAT + 0.62, "peristalsis", 0.6], [T_THROAT + 1.2, "peristalsis", 0.45],
  // stuck in the throat: every pump of its ring bites on her (and the stuck ones bite twice, a squelch as it regrips); the lurch through
  ...Array.from({ length: THR_N }, (_, i) => [T_THROAT + 0.5 + i * THR_P - 0.04, "clamp", Math.min(0.75, 0.42 + 0.04 * i)]), ...THR_STUCK.map((i) => [T_THROAT + 0.5 + (i + 0.58) * THR_P - 0.03, "squelch", 0.35 + 0.03 * i]),
  [T_THROAT + 1.9, "scrabble", 0.5], [T_THROAT + 2.25, "scrabble", 0.6], [T_THROAT + 2.95, "gulp"], [T_SQUEEZE - 0.1, "peristalsis", 0.7], [T_SQUEEZE + 0.2, "squelch", 0.5],
  // the staged gullet: the ring's beats while it holds her, the shove, her claws on the wall and the slide back, the last squeeze's beats
  ...[0, 1].map((i) => [T_SQUEEZE + (i + 1) * GUL_BEAT - 0.05, "clamp", 0.55 + 0.1 * i]), [T_SHOVE - 0.08, "peristalsis", 0.75], [T_SHOVE, "gulp"], [T_SHOVE + 0.7, "gurgle"],
  [T_BRACE - 0.1, "squelch", 0.4], [T_BRACE + 0.25, "scrabble", 0.5], [T_BRACE + 0.6, "scrabble", 0.6], [T_BRACE + 0.95, "scrabble", 0.55], [T_SLIP - 0.06, "peristalsis", 0.7], [T_SLIP, "scrabble", 0.9], [T_SLIP + 0.1, "drag", 0.6],
  // the valve (its ring on her shoulders, then her hips, then through the collar), the duct's lurches, the side chamber, the folds, the choke
  [T_VALVE - 0.15, "peristalsis", 0.7], ...[0, 1, 2].map((i) => [T_VALVE + i * 0.7 - 0.05, "clamp", 0.6 + 0.1 * i]), [T_VALVE + 1.7, "gulp"], [T_VALVE + 1.9, "squelch", 0.6], [T_DUCT + 0.2, "gurgle"],
  ...DUCT_STEP.map((st, i) => [ductBeatT(i) - 0.04, st > 0.3 ? "peristalsis" : "clamp", 0.45 + 0.3 * Math.min(1, st)]), ...DUCT_STEP.map((_, i) => [ductBeatT(i) + 0.28, "drag", 0.35]),
  [T_POCKET + 0.35, "squelch", 0.4], [T_POCKET + 0.6, "scrabble", 0.6], [T_POCKET + 1.0, "scrabble", 0.5], [T_POCKET + 1.35, "scrabble", 0.55], [ductBeatT(4) + 0.05, "drag", 0.7],
  [T_FOLDS + 0.1, "seep", 0.5], [T_FOLDS + 0.9, "seep", 0.4], [T_FOLDS + 1.5, "squelch", 0.35],
  // the relief: the walls let go (a long wet sigh), she scrabbles back up the tube, the ring slams down behind her
  [T_RELIEF + 0.05, "seep", 0.55], [T_RELIEF + 0.4, "gurgle"], ...[0, 1, 2].map((i) => [T_RELIEF + 0.85 + i * (T_SLAM0 - 0.12 - T_RELIEF - 0.75) / 3, "scrabble", 0.45 + 0.08 * i]), ...(GSF_X > 0 ? [[GSF_T - 0.7, "gurgle", 0.7], [GSF_T - 0.22, "squirt", 0.9], [GSF_T + 0.02, "wetslap", 0.7], [GSF_T + 0.5, "drip", 0.5]] : []),
  [T_SLAM - 0.1, "peristalsis", 0.9], [T_SLAM, "clamp", 0.9], [T_SLAM + 0.08, "squelch", 0.6], [T_SLAM + 0.15, "drag", 0.6],
  [T_CHOKE - 0.1, "peristalsis", 0.8], [T_CHOKE, "clamp", 0.8], [T_CHOKE + 0.62, "clamp", 0.75],
  ...Array.from({ length: Math.max(0, Math.floor((T_UNCHOKE - 0.5 - (T_CHOKE + 1.0)) / 0.45)) }, (_, i) => [T_CHOKE + 1.0 + i * 0.45 + 0.1 * hash(i, 403), "creak", 0.28 + 0.12 * hash(i, 404)]),   // the long hold: only the flesh creaking
  [T_UNCHOKE, "gulp"], [T_UNCHOKE + 0.2, "drag", 0.6],
  ...Array.from({ length: 24 }, (_, i) => [T_SLIP + 0.6 + i * 0.57 + 0.25 * hash(i, 401), "drip", 0.25 + 0.25 * hash(i, 402)]).filter((c) => c[0] < T_CARDIA && !(c[0] > T_CHOKE + 0.3 && c[0] < T_UNCHOKE)),
  [T_CARDIA - 0.2, "peristalsis", 0.55], ...[0, 1, 2, 3, 4].map((i) => [T_CARDIA + i * GUL_BEAT2 - 0.05, "clamp", 0.6 + 0.08 * i]), [T_CARDIA + 2.3, "gurgle"], [T_SPHINCTER - 0.2, "coil"],
  // the cardia chews her through: a bite on each of its pumps, a squelch as it regrips, her legs out into the stomach's air
  ...Array.from({ length: CHEW_N }, (_, i) => [T_SPHINCTER - 0.05 + i * CHEW_P - 0.04, "clamp", Math.min(0.8, 0.45 + 0.04 * i)]), ...CHEW_STUCK.map((i) => [T_SPHINCTER - 0.05 + (i + 0.58) * CHEW_P - 0.03, "squelch", 0.4]), [T_SPHINCTER + 1.1, "scrabble", 0.5], ...CSHOT_MK.map((m) => [m - 0.04, "clamp", 0.7]),   // (option (b): the added pause's clenches) [T_SPHINCTER + 0.3, "squelch", 0.6], [T_FALL, "pop"], [T_SPLASH, "splash"], [tsto(T_SPLASH, 0.6), "gurgle"],
  [tsto(T_POUND, 0.1), "pound"], [tsto(T_POUND, 0.58), "pound"], [tsto(T_POUND, 1.06), "pound"], [tsto(T_POUND, 1.3), "gurgle"], [tsto(T_STAB, -0.4), "splash"], [T_STAB, "stab"], [tsto(T_STAB, 0.15), "roar"], [T_CLENCH, "clench"], [tsto(T_CLENCH, 1.2), "gurgle"], [T_RISE, "fizz"], [tsto(T_RISE, 0.3), "gurgle"], [tsto(T_RISE, 0.4), "splash"], [tsto(T_RISE, 0.8), "fizz"], [tsto(T_RISE, 1), "splash"], [tsto(T_STILL, -0.3), "splash"], [tsto(T_STILL, 0.2), "gurgle"], [tsto(T_STILL, 1), "fizz"],
  // the stomach fight: every hold the tentacles take, the cut, the coils tightening, each crushing wave, the surface closing over her
  [TNB.emerge + 0.1, "slither", 0.9], [TNB.emerge + 0.75, "slither", 0.7], [tsto(T_POUND, -0.1), "slither", 0.6], [TNB.grabR - 0.14, "lash"], [TNB.grabR, "wetslap", 0.6], [TNB.grabR + 0.22, "creak", 0.6], [TNB.grabR + 0.75, "creak", 0.45],
  [TNB.cutLunge, "lash"], [TNB.cutLunge + 0.2, "slither", 0.4], [TNB.cut, "cut"], [TNB.cut + 0.06, "sap"], [tsto(T_STAB, 0.3), "lash"], [tsto(T_STAB, 0.45), "slither", 0.8], [tsto(T_STAB, 0.9), "sap"], [tsto(T_STAB, 1.6), "drip", 0.35], ...(HZ_ON ? [[HZ_REV0 + 0.05, "walls", 1], ...HZ_WAVES.map((w) => [w[0] + 0.25, "walls", 0.45])] : []), [tsto(T_STAB, 2.2), "drip", 0.3],
  [TNB.ankL - 0.12, "lash"], [TNB.ankL, "wetslap", 0.6], [TNB.ankR, "wetslap", 0.55], [TNB.yank1, "creak", 0.8], [TNB.yank1 + 0.05, "thud", 0.5], [TNB.waist - 0.1, "lash"], [TNB.waist, "wetslap", 0.75], [TNB.waist + 0.15, "creak", 0.8],
  [TNB.slip, "drag", 0.4], [TNB.roll0, "splash"], [TNB.sit1, "creak", 0.5], [TNB.pry0 + 0.3, "creak", 0.7], [TNB.wrR - 0.1, "lash"], [TNB.wrR, "wetslap", 0.65], [TNB.ank2R - 0.1, "lash"], [TNB.ank2R, "wetslap", 0.6], [TNB.wrL - 0.1, "lash"], [TNB.wrL, "wetslap", 0.7],
  [TNB.ank2L, "wetslap", 0.6], [TNB.wrL + 0.2, "creak", 0.9], [TNB.strain0 + 0.45, "creak", 0.8], [TNB.strain0 + 0.95, "creak", 0.9], [TNB.strain0 + 1.4, "creak", 1], [TNB.under0, "slither", 0.6], [TNB.under0 + 0.3, "creak", 1],
  // round 10 (slow pace): the wrestle: the waist coil cinching back down after each shove, her wrist torn free and caught again, the ankle kicked loose and coiled again (never, classic: 1e9)
  ...(STO_PACE ? [[TNB.pry0 + 0.6, "creak", 0.9], [TNB.pry0 + 0.62, "thud", 0.45], [TNB.pry0 + 1.45, "creak", 1], [TNB.pry0 + 1.47, "thud", 0.5], [TNB.wrRfree, "drag", 0.55], [TNB.wrRfree + 0.04, "slither", 0.7],
    [TNB.ank2Rfree, "slither", 0.6], [TNB.ank2Rfree + 0.05, "splash"], [TNB.wrR2 - 0.12, "lash"], [TNB.wrR2, "wetslap", 0.7], [TNB.wrR2 + 0.2, "creak", 0.8], [TNB.ank3R - 0.1, "lash"], [TNB.ank3R, "wetslap", 0.6],
    [TNB.pry0 + 0.63, "gasp", 0.9, "her"], [TNB.pry0 + 1.1, "groan", 0.6, "her"], [TNB.pry0 + 1.48, "gasp", 1, "her"], [TNB.wrRfree - 0.35, "groan", 0.8, "her"], [TNB.ank2Rfree - 0.25, "groan", 0.65, "her"]] : []),
  ...(STOWAVE ? [] : Array.from({ length: Math.ceil((tsto(T_STILL, 0.2) - (tsto(T_CLENCH, 0.35))) / STO_CP) }, (_, i) => [tsto(T_CLENCH, 0.35) + i * STO_CP, "crush", 0.5 + 0.12 * i])),
  // round 13 (the rolling stomach, 12a4): each ring groans as it forms and crushes as it reaches her middle; the exit slams shut; the crush
  // against it; the spit-back's roar; the finale's clamp
  ...(STOWAVE ? [...STOW_RINGS.flatMap((R, i) => { const [a, b] = _swT[i].map(evI), mid = SND20 ? evI(lerp(_swT[i][0], _swT[i][1], R[6] > 0 ? 0.55 : 0.5)) : lerp(a, b, R[6] > 0 ? 0.55 : 0.5); return [[a + 0.05, "ringroll", 0.35 + 0.15 * R[4]], [mid, "crush", 0.35 + 0.45 * R[4]]]; }),   // (snd20: the ring's middle on its own clock: the drive ring's crush fired inside the everter sequence)
    [tstoA(T_CLENCH, -0.05), "shut", 0.7], [tsto(T_CLENCH, STOW_CR[1]), "crush", 1], [tsto(T_CLENCH, STOW_CR[1] + 0.12), "creak", 1], [tsto(T_CLENCH, STOW_RE[0] + 0.03), "gush", 0.85], [tsto(T_CLENCH, STOW_RE[1]), "splash"],
    [tsto(T_FLOOD, 0.45), "ringroll", 0.6], [tsto(T_RISE, 0.1), "crush", 0.8], [tsto(T_RISE, 0.25), "creak", 0.9], [tsto(T_STAB, 0.5), "slither", 1.2], [tsto(T_STAB, 1.6), "slither", 1.2], [tstoA(T_CLENCH, -1.1), "slither", 1]] : []),
  // round 11 (slow pace): each heave against the coils: the coils creak taut and snap her back (a thud), her cry; under the acid: her breath
  // going in bursts of bubbles, a muffled cry, the splash where her hand breaks the surface and is dragged back under
  ...STO_HEAVES.flatMap(([h, a], i) => [[h + 0.05, "creak", 0.7 + 0.3 * a], [h + 0.36, "thud", 0.35 * a], [h + 0.02, "cry", i % 4, "her"]]),
  ...STO_UHEAVES.flatMap(([h, a], i) => [[h + 0.1, "bubbles", Math.round(2 + 4 * a)], [h + 0.05, "creak", 0.5 * a], ...(i < 2 ? [[h, "cry", 1, "her"]] : [])]),
  ...(STO_PACE ? [[STO_HB[0] + 0.3, "splash"], [STO_HB[1] - 0.3, "splash"], [STO_HB[1] - 0.28, "wetslap", 0.6]] : []),
  [STO_PACE ? T_SUB + 0.05 : T_STILL, "under"], [tsto(T_STILL, 0.45), "bubbles", 6], [tsto(T_STILL, 1.1), "bubbles", 3], [tsto(T_STILL, 0.3), "creak", 0.5],
  // low stings under the big beats
  [T_BURST, "sting", 55], [T_SNAP, "sting", 41], [T_GULP, "sting", 49], [T_SLIP, "sting", 46], [T_VALVE, "sting", 44], [T_POCKET + 0.3, "sting", 52], [T_CHOKE, "sting", 39], [T_STAB, "sting", 58], [T_CLENCH, "sting", 37], [T_STILL, "sting", 33],
  [T_BONES + 0.4, "fizz"], [T_BONES + 1.8, "gurgle"], [T_BONES + 3.0, "fizz"],
  [T_AFTER + 0.3, "settle"], [T_AFTER + 1.6, "gutter"], [T_CARD + 0.3, "gameover"],
];
/* the intensity pass: her voice (fear and effort only; stifled by the flesh), a ragged gasp each time it lets her breathe, a groan of the
   ring's muscle on every pump that works her (PUMP_MARKS), the slam (a deep thud, her ears shut and ring), all from where they are:
   the 4th field says where ("her", "sto", "pit") and fireCues pans the effect by that point's side of the lens */
const INT_CUES = [
  ...(GUL_PERI ? periCueT().flatMap(([a, c], i) => [[a - 0.06, "groan", 0.55 + 0.2 * hash(i, 501), "her"], [c - 0.06, "groan", 0.45 + 0.15 * hash(i, 502), "her"]])   // (round 18 r6, peri: the muscle groans as each wave lands on her and as it crosses her hips, not on the pump's clock)
    : PUMP_MARKS.filter((m) => m > T_GULP && m < T_FALL - 0.1 && !(m > T_CHOKE + 0.1 && m < T_UNCHOKE - 0.2)).map((m, i) => [m - 0.06, "groan", 0.3 + 0.2 * hash(i, 501) + 0.25 * gulSq(m), "her"])),
  [T_SNAP + 0.35, "cry", 2, "her"], [T_GULP + 0.12, "cry", 2, "her"], [T_THROAT + 1.4, "cry", 3, "her"], [T_THROAT + 2.6, "gasp", 0.6, "her"], [T_SQUEEZE + 0.35, "cry", 0, "her"],
  [T_SHOVE + 0.15, "cry", 3, "her"], [T_BRACE + 0.4, "cry", 3, "her"], [T_SLIP + 0.12, "cry", 2, "her"], [T_VALVE + 0.75, "cry", 3, "her"], [T_VALVE + 1.75, "cry", 0, "her"],
  [T_DUCT + 0.95, "gasp", 0.5, "her"], [T_POCKET + 0.75, "cry", 3, "her"], [ductBeatT(4) + 0.12, "cry", 2, "her"], [T_FOLDS + 0.6, "cry", 1, "her"],
  [T_RELIEF + 0.15, "gasp", 0.9, "her"], [T_RELIEF + 0.62, "gasp", 0.7, "her"], [T_RELIEF + 1.05, "gasp", 0.6, "her"], [T_RELIEF + 1.35, "cry", 1, "her"], ...(GSF_X > 0 ? [[GSF_T - 0.45, "gasp", 0.6, "her"], [GSF_T + 0.8, "cry", 1, "her"]] : []),
  [T_SLAM, "slam", 0, "her"], [T_SLAM + 0.25, "cry", 2, "her"], [T_CHOKE + 0.25, "cry", 3, "her"],
  [T_UNCHOKE + 0.04, "gasp", 1, "her"], [T_UNCHOKE + 0.42, "gasp", 0.8, "her"], [T_CARDIA + 0.15, "cry", 1, "her"], [T_CARDIA + 1.6, "cry", 3, "her"],
  [T_SPHINCTER + 0.5, "cry", 0, "her"], [T_SPHINCTER + 1.9, "cry", 3, "her"], [T_FALL + 0.02, "cry", 2, "her"], [tsto(T_SPLASH, 0.35), "gasp", 1, "her"], [tsto(T_SPLASH, 0.8), "gasp", 0.7, "her"],
  [tsto(T_POUND, 0.3), "cry", 3, "her"], [tsto(T_STAB, 0.12), "cry", 2, "her"], [tsto(T_CLENCH, 0.5), "cry", 1, "her"], [tsto(T_FLOOD, 0.2), "cry", 0, "her"], [tsto(T_RISE, 0.5), "gasp", 0.8, "her"],
];
CUES.push(...INT_CUES);
CUES.push(...SPR_CUES);   // (round 18, 12dz: the sprayers' gurgles, spews, squirts and hisses)
/* round 20 (snd20): the two added beats' own sound (03 ev_*), on their own clocks (EVB / EVS, seconds from T_EVB0 / T_EVS0), over the cues
   12dx / 12dz already give them. The pool creature (ev19): the pool boiling as it rises, its jaws parting, its breath across the water, the
   lunge, its dive, the roof's column into the pool; her effort at the machete and her breath. The everter sequence (acid18): the unroll (a
   ratchet on each of its nine rings: 12dz evs: a lurch, a hold), its breath and drool as it hangs at her face, the second one's near-brush
   (breath at her cheek, lips, drool; her disgust), the two spews beside her, the deluge. Her voice: fear, disgust, effort, pain only */
function evCues20() { const C = [];
  if (EVB_ON) { const Q = (u, ...c) => C.push([T_EVB0 + u, ...c]), E = EVB;
    Q(E.rise + 0.1, "bubbles", 5, "sto"); Q(E.rise + 1.3, "bubbles", 4, "sto"); Q(E.rise + 1.9, "ev_breath", 0.4, "sto"); Q(E.jaws - 0.1, "ev_jaws", 0.9, "sto"); Q(E.jaws + 1.5, "ev_breath", 0.6, "sto"); Q(E.jaws + 0.9, "ev_drool", 0.6, "sto");
    Q(E.seen, "sting", 43); Q(E.seen + 0.05, "g_catch", 1, "her"); Q(E.come + 0.5, "ev_breath", 0.75, "sto"); Q(E.pull + 0.12, "cry", 3, "her"); Q(E.wall + 0.04, "thud", 0.45, "her"); Q(E.wall + 0.4, "ev_lips", 0.6, "sto");
    Q(E.lunge - 0.02, "ev_lunge", 1, "sto"); Q(E.cut + 0.35, "sap", 0, "sto"); Q(E.under, "ev_lunge", 0.7, "sto"); Q(E.under + 0.6, "bubbles", 6, "sto"); Q(E.under + 1.3, "bubbles", 3, "sto"); Q(E.breath + 1.0, "g_gasp", 0.6, "her");
    Q(E.turn - 0.05, "sting", 38); Q(E.turn + 0.1, "ringroll", 0.8, "sto"); Q(E.turn + 0.72, "ev_deluge", 0.75, "sto"); Q(E.turn + 0.75, "cry", 1, "her"); Q(E.slip + 0.45, "splash", 0, "her"); Q(E.stab + 0.75, "g_gasp", 0.8, "her"); Q(E.stab + 1.4, "creak", 0.6, "sto");
    for (const u of [5.77, 7.22, 8.07, 10.77, E.look !== undefined ? E.look + 0.55 : 15.27, E.haul !== undefined ? E.haul + 0.35 : 15.97]) Q(u, "g_gasp", 0.4, "her");
    if (E.hit !== undefined) { Q(E.hit - 0.52, "ev_lunge", 0.45, "sto"); Q(E.hit, "ev_whack", 1, "her"); Q(E.hit + 0.04, "cry", 3, "her"); Q(E.hit + 0.05, "ev_whoosh", [Math.max(0.15, E.land - E.hit - 0.08) * 1.4, 1], "sto"); Q(E.land, "ev_thunk", 1, "sto"); Q(E.cut + 0.1, "drag", 0.4, "sto"); if (E.look !== undefined) Q(E.look + 1.15, "splash", 0.5, "sto"); Q(E.hit + 0.72, "ev_lunge", 0.4, "sto"); } }   // (ev19: the tail knocks the machete from her hand; it sticks in the wall)   // (her mouth opens on a breath with no sound: tools/voice_sync.js lists them)
  if (EVS_ON) { const Q = (u, ...c) => C.push([T_EVS0 + u, ...c]), E = EVS;
    Q(E.unroll + 0.05, "ev_unroll", 3.4, "sto"); for (let k = 0; k < 9; k++) Q(E.unroll + 0.2 + k * 3.1 / 9, "ev_ratchet", k, "sto");
    Q(E.unroll + 3.5, "ev_drool", 0.6, "sto"); Q(E.face - 0.05, "sting", 47); Q(E.face + 0.35, "ev_breath", 0.6, "sto"); Q(E.come + 0.9, "ev_breath", 0.85, "sto"); Q(E.wall + 0.03, "thud", 0.5, "her"); Q(E.wall + 0.08, "cry", 3, "her");
    Q(E.slump + 0.5, "ev_lips", 0.7, "sto"); Q(E.slump + 0.8, "ev_drool", 0.8, "sto"); Q(E.rear + 0.45, "cry", 1, "her"); Q(E.rear + 0.9, "ev_breath", 0.55, "sto"); Q(E.fake + 0.07, "g_catch", 1, "her");
    Q(E.bIn + 0.55, "ev_unroll", 1.1, "her"); Q(E.bIn + 0.9, "ev_breath", 0.75, "her"); Q(E.brush - 0.45, "ev_drool", 0.8, "her"); Q(E.brush - 0.25, "ev_breath", 1, "her"); Q(E.brush + 0.05, "ev_lips", 0.9, "her"); Q(E.brush + 0.12, "ev_ugh", 1, "her");
    Q(E.brush + 0.85, "ev_drool", 0.9, "her"); Q(E.brush + 1.05, "ev_lips", 0.7, "her"); Q(E.brush + 1.0, "ev_ugh", 0.8, "her"); Q(E.brush + 2.05, "ev_ugh", 0.9, "her");   /* (the two retches in her face keys) */ Q(E.brush + 1.5, "ev_breath", 0.8, "her"); Q(E.bOut + 0.5, "g_gasp", 0.7, "her");
    Q(E.aSpew - 0.02, "ev_spew", 1, "sto"); Q(E.aSpew + 0.14, "cry", 0, "her"); Q(E.aSpew + 0.2, "hiss", 0.9, "her"); Q(E.aSpew + 0.5, "fizz", 0.8, "her"); Q(E.aSpew + 1.1, "g_gasp", 0.7, "her");   /* (the direct hit: her cry, the sizzle on cloth) */ Q(E.bSpew - 0.02, "ev_spew", 0.9, "her"); Q(E.bSpew + 0.14, "gasp", 0.8, "her"); Q(E.deluge - 0.6, "sting", 35); Q(E.deluge - 0.02, "ev_deluge", 1, "sto"); Q(E.deluge + 0.06, "thud", 1, "her"); Q(E.deluge + 0.12, "cry", 2, "her");
    Q(E.deluge + 1.35, "g_gasp", 0.8, "her"); Q(E.deluge + 1.9, "gasp", 0.6, "her");
    for (const u of [4.82, 5.52, 6.22, 10.67, E.haul !== undefined ? E.haul : 15.62]) Q(u, "g_gasp", 0.4, "her"); Q(E.wall + 0.68, "cry", 1, "her"); }   // (her panting as it comes; the whimper as she slides down the wall, mouth wide)
  return C; }
if (SND20 && OPEN_X > 0) {   // (open20's taunt: its three placeholder cues give way to the beat's own sound)
  for (let i = CUES.length - 1; i >= 0; i--) if (CUES[i][0] > T_TAUNT && CUES[i][0] < T_TAUNT1 && CUES[i][1] === "coil") CUES.splice(i, 1);
  CUES.push([T_TAUNT - 0.6, "taunt_rise", TAUNT_FEINT - T_TAUNT + 0.45], [T_TAUNT + 0.7, "coil"], [T_TAUNT + 1.25, "g_catch", 1, "her"], [TAUNT_FEINT - 0.03, "taunt_dart"], [((CUES.find((c) => c[1] === "swipe" && c[0] > TAUNT_FEINT && c[0] < T_TAUNT1) || [TAUNT_FEINT + 0.48])[0]) - 0.02, "cry", 3, "her"]); }   // (her effort lands on the hack, wherever open20/21 put its swipe)
if (SND20 && typeof T_CAMP !== "undefined") CUES.push([T_CAMP + 0.6, "ev_swallow", 1, "her"]);   // (open21: she swallows over the bones)
if (SND20 && EVS_ON) CUES.push([T_EVS0 + EVS.aSpew + 0.17, "ev_land", 0.5, "her"]);   // (the direct hit lands with a body's weight)
if (SND20 && EVB_ON && EVB.hit !== undefined) for (let i = CUES.length - 1; i >= 0; i--) { const c = CUES[i]; if ((c[1] === "splash" && c[0] > T_EVB0 + EVB.hit - 0.1 && c[0] < T_EVB0 + EVB.hit + 1e-6) || (c[1] === "cut" && Math.abs(c[0] - T_EVB0 - EVB.land) < 1e-6)) CUES.splice(i, 1); }   // (ev19's two placeholders give way)
const EAT_T0 = SND20 && EVS_ON && sndShot(T_EVS0 + EVS.aSpew + 0.6) === "It eats at her (close)" ? T_EVS0 + EVS.aSpew + 0.5 : -1;   // (cam19's cut-in on her shoulder, 0.9 s, when it is in the shot list)
if (EAT_T0 > 0) CUES.push([EAT_T0 + 0.01, "ev_sizzle", [evW(EAT_T0 + 0.9) - evW(EAT_T0), 3.6], "her"], [EAT_T0 + 0.12, "ev_cutcry", 1, "her"]);   // (the sizzle close, in front; her cry shut off)
if (SND20 && BURN_X) { const b0 = T_EVS1 - BURN_X; let bs = b0; while (bs < T_EVS1 - 0.3 && sndShot(bs + 0.005) !== "Her face: it burns") bs += 0.01;   /* (the sizzle starts on the shot's own first frame; her breath and teeth stay on face20's b) */ CUES.push([bs + 0.01, "ev_sizzle", [evW(T_EVS1) - evW(bs), 1], "her"], [b0 + 0.22, "ev_ah", 1, "her"], [b0 + 0.36, "ev_drag", 0.9, "her"], [b0 + 1.0, "ev_teeth", 1, "her"]); }   // (face20's "Her face: it burns": cue lengths in real seconds)
if (SND20 && GULP_X > 0) CUES.push([T_GULP + 0.27, "ev_hold", [1.5, 1]], [T_GULP + 0.4, "wetslap", 0.4, "her"], [T_GULP + 0.46, "wetslap", 0.34, "her"], [T_GULP + 0.62, "scrabble", 0.5, "her"], [T_THROAT + 0.3, "ev_gulp", 0.7]);   // (open21's hold: her hands slap the wall and shove; the cinch held; the release into the first bite)
if (SND20) CUES.push([T_BLACK - 0.25, "g_floor", 2.2, "sto"]);
if (SND20 && typeof T_MISS !== "undefined" && typeof MISS_X !== "undefined" && MISS_X > 0) CUES.push([T_MISS - 0.03, "thud", 0.5], [T_MISS + 0.1, "g_catch", 1, "her"]);   // (open22's held beat: her chop into the dirt, her breath caught as it rears over her; untested until T_MISS is in dev)
if (SND20) CUES.push([T_CLENCH + 0.02, "ev_wallgroan", 1, "sto"], [T_GULP + 0.02, "ev_gulp", 1], [T_SPLASH + 0.01, "ev_land", 1, "sto"], [T_POP + 0.12, "ev_clatter", 1],
  ...evCues20(), [T_AFTER + 2.2, "ev_settle", 1, "pit"], [T_AFTER + 4.1, "ev_settle", 0.6, "pit"]);   // (and the last wide shot: the maw settling; it was near silence to the card)
CUES.push(...gsCues(CUES.filter((c) => c[3] === "her" || c[1] === "gasp" || c[1] === "cry").map((c) => c[0])));   // (round 15: the gut-sound's ring cues, 03 gsCues; silent under classic)
/* (snd20) her lines get a wordless voice: one "say" cue a subtitle line (BARKS, with face20's), its syllables and stress read off the text:
   a vowel group a syllable, CAPITALS stressed (pitch up, longer), "…" and "—" pauses, "?" a rise at the end; *nnngh* / *mmh* a closed hum,
   *hhk* / *gasp* / *glk* breath alone. The face ignores "say" (the subtitle's own mouth shapes carry the line). */
function saySpec(text, d) { const U = []; let u = 0;
  const word = (w, star) => { const L = w.replace(/[^A-Za-z']/g, ""); if (/^…/.test(w)) u += 0.5; if (!L) { u += 0.3; return; }
    const st = L.length >= 2 && L === L.toUpperCase() && !star ? 1 : 0, vg = L.toLowerCase().match(/[aeiouy]+/g) || ["a"]; let n = vg.length; if (n > 1 && /[^aeiouyl]e$/i.test(L)) n--;
    const kind = star ? (/^[nmr]/i.test(L) ? 1 : /^a/i.test(L) ? 0 : 2) : 0;
    for (let i = 0; i < n; i++) { const len = (st && i === n - 1 ? 1.6 : 1) * (kind ? 1.3 : 1); U.push([u, len, Math.max(0, "aeiou".indexOf(vg[i][0] === "y" ? "i" : vg[i][0])), st && i === n - 1 ? 1 : 0, kind]); u += len; }
    if (/\?$/.test(w) && U.length) U[U.length - 1][3] = U[U.length - 1][3] || 2; u += /—\*?$/.test(w) ? 0.35 : /…$/.test(w) ? 0.6 : /[.,?!]$/.test(w) ? 0.3 : 0.08; };
  for (const tk of text.match(/\*[^*]*\*|\S+/g) || []) { if (tk[0] === "*") for (const w of tk.slice(1, -1).split(/\s+/)) word(w, true); else word(tk, false); }
  const tot = Math.max(u, 0.01); const LT = text.replace(/\*[^*]*\*/g, "").replace(/[^A-Za-z]/g, ""), sh = (LT.length >= 2 && LT.replace(/[^A-Z]/g, "").length >= 0.5 * LT.length) || /!\s*$/.test(text) ? 1 : 0;   // a shouted line: mostly capitals, or ending "!"
  return { d, sh, s: /^…/.test(text) ? 1 : 0, y: U.map(([a, l, v, st, k]) => [+(a / tot).toFixed(3), +(l / tot).toFixed(3), v, st, k]) }; }
/* One throat: while a line plays no other voiced cue of hers starts. A breath (gasp, catch, pant) inside a line moves to just before it
   (first half) or just after; a cry, a retch or a tail inside it is muted (c[5]; it stays in the list: the face and the ring cues read
   it). The line's level follows the mix round it (sayGain: about 7 dB under; the chase and the gut are 12-20 dB over the opening). */
const sayGain = (t) => t < T_BURST ? 1.3 : t < T_CLENCH ? 3.4 : t < T_BLACK ? 4.4 : 1.5;
const ESC_SAY = { escaped: ESC_BARKS.map(([a, b, s]) => { const A = saySpec(s, b - a); A.g = 2.2; return [a, A]; }), clawed: CLAW_BARKS.map(([a, b, s]) => { const A = saySpec(s, b - a); A.g = 2.2; return [a, A]; }) };
/* (snd20) the two endings' own sound, on the branch clock (seconds after the escape), between their lines (GET OFF! 0.15-0.9; RRAAGH 0.1-0.8,
   ha 1.5-2.2, ha ha 3.1-4.3): she runs / she drags herself clear, breathing hard; behind her the maw shuts on nothing and settles. */
/* (snd20) the film's dynamics. Per second the mix was flat (-13 .. -15 dBFS from the gulp to the black); the four moments that should
   be the loudest are the gulp, the stomach landing, the direct hit and the deluge. The whole mix sits at 0.72 (ahead of the limiter); from 0.5 s before each
   of the four it sinks to 0.42 (a held breath), and at the moment it is at 1.2-1.55 for 0.9 s, back to 0.72 by 1.4 s. Pure in t. */
const DYN_TRIM = [[T_BURST - 0.02, T_BURST + 0.5], [T_STAB - 0.08, T_STAB + 0.45]];   // (the chase's first shout and the stab, 1.5 dB down: the hit and the landing get their 4 dB)
const DYN_BASE = 0.72, DYN_GUT = 0.5,   /* (inside her: 3 dB further down, so the four stand 4-5 dB over the rest of the gut) */ DYN_PEAKS = [[T_GULP, 1.2], [T_SPLASH, 1.4]].concat(EVS_ON ? [[T_EVS0 + EVS.aSpew + 0.15, 1.55, EAT_T0 > 0 ? 0.33 : 0.9], [T_EVS0 + EVS.deluge, 1.3]] : []);
function dynAt(t) { const base = lerp(DYN_BASE, DYN_GUT, sm(T_IN, T_IN + 0.4, t) * (1 - sm(T_BONES, T_BONES + 0.5, t))); let g = base; for (const [p, k, h = 0.9] of DYN_PEAKS) { const d = t - p; if (d > -0.62 && d < -0.04) g = Math.min(g, lerp(base, 0.3, sm(-0.62, -0.46, d))); else if (d >= -0.04 && d < h + 0.5) g = Math.max(g, lerp(k, base, sm(h, h + (h < 0.9 ? 0.12 : 0.5), d))); } if (EAT_T0 > 0) g *= 1 - 0.45 * sm(EAT_T0 - 0.05, EAT_T0 + 0.05, t) * (1 - sm(EAT_T0 + 0.82, EAT_T0 + 0.95, t));   /* (cam19's cut-in: a hush, the sizzle and her shut-off cry alone) */ for (const [a, b] of DYN_TRIM) g *= 1 - 0.16 * sm(a - 0.1, a, t) * (1 - sm(b, b + 0.15, t)); return g; }
const ESC_CUES20 = { escaped: [[1.0, "pant", 1.3, "her"], [1.15, "roar"], [1.9, "pant", 1.2, "her"], [2.7, "pant", 1.1, "her"], [2.9, "ev_settle", 0.8], [3.4, "pant", 1, "her"], [5.5, "pant", 0.9, "her"]],
  clawed: [[0.95, "pant", 1.3, "her"], [1.25, "scrabble", 0.6], [1.6, "ev_settle", 0.9], [2.45, "pant", 1.2, "her"], [2.6, "drag", 0.5], [4.6, "pant", 1.1, "her"], [5.1, "pant", 1, "her"], [7.2, "pant", 0.8, "her"]] };
function oneThroat() { const BR = { gasp: 1, g_gasp: 1, g_catch: 1, pant: 1 }, VO = { cry: 1, ev_ugh: 1, tail: 1, groan: 1 }, inLine = (t) => BARKS.find(([a, b]) => t > a - 0.06 && t < b);
  for (const c of CUES) { if (c[1] === "say" || !(c[3] === "her" || c[1] === "cry" || c[1] === "gasp") || !(c[1] in BR || c[1] in VO)) continue; const L = inLine(c[0]); if (!L) continue;
    if (c[1] in BR) { const t2 = c[0] - L[0] < (L[1] - L[0]) / 2 ? L[0] - 0.24 : L[1] + 0.06; if (inLine(t2)) c[5] = 1; else c[0] = t2; } else c[5] = 1; } }
if (SND20) { for (const [a, b, s] of BARKS) { const A = saySpec(s, b - a); A.g = sayGain(a); if (a >= T_SUB && A.y.some((y) => y[4] === 1)) { A.sh = 1; A.g *= 0.7; for (const y of A.y) if (y[4] === 1) y[4] = 3; CUES.push([a + 0.03, "bubbles", 3, "her"]); }   /* (under the surface: a shout held in and struggling, air escaping; not a hum) */ CUES.push([a, "say", A, "her"]); } }
if (SND20) {   // her mouth wide with no voice (tools/voice_sync.js lists them): a scream's tail where it is a scream, a breath where she pants
  CUES.push(...[T_POP + 0.45, T_POP + 1.1, T_POP + 1.9, T_SQUEEZE + 4.8, T_DUCT + 4.25, T_STAB + 1.0, T_CLENCH + 0.4].map((ct) => [ct - 0.05, "tail", 1, "her"]));
  if (EVB_ON) for (const u of [0.82, 1.57, 2.32, 9.77]) CUES.push([T_EVB0 + u - 0.08, "pant", 1, "her"]);
  if (EVS_ON) for (const u of [0.02, 0.62, 1.32, 2.07, 2.87, 3.52, 9.32].concat(BURN_X ? [] : [19.82])) CUES.push([T_EVS0 + u - 0.08, "pant", 1, "her"]); }
if (SND20 && typeof spew21Impacts === "function") for (const m of spew21Impacts()) CUES.push([m.t0, "ev_pour", [m.t1 - m.t0, 0.6 + 0.4 * m.k], m.key === "D" ? "sto" : "her"]);   // (spew21: each gout landing, its pour)
if (SND20) oneThroat();
CUES.sort((a, b) => a[0] - b[0]);
/* (snd20 mix) the cue governor: a gain per cue, from the list alone (pure, the same every play). The finale fired 20-29 cues a real second
   (the sprayers' squirts and hisses over the tentacles', the rings' and the waves'): a wall at -9.5 dBFS RMS with the limiter pinned.
   Detail cues (CUE_DET: name -> the shortest gap between two of it, s) are dropped inside that gap and turned down by the crowd round them
   (all cues within +-0.5 s: over CUE_N0 a second, gain (N0 / n)^0.6); the beats that tell the story (her voice, the stab, the roar, the
   clench, the big crush, the gush, the stings ...) are never touched. The opening's footfalls and swipes come up (the jungle was near silent) */
const CUE_DET = { squirt: 0.15, hiss: 0.4, gurgle: 0.6, squelch: 0.3, drip: 0.3, creak: 0.25, slither: 0.5, lash: 0.12, wetslap: 0.12, spew: 0.35, splash: 0.3, bubbles: 0.4, sap: 0.3, fizz: 0.8, drag: 0.3, scrabble: 0.2, thud: 0.15, groan: 0.25, crush: 0.3, ringroll: 0.5, g_ron: 0.3, g_rpass: 0.3, g_roff: 0.3, peristalsis: 0.2, clamp: 0.15, seep: 0.4, coil: 0.2 }, CUE_N0 = 7;
const FIN_GAP = 3;
function sndShot(v) { try { shotAt(v, pose(v)); return SPW_SHOT.name || ""; } catch (e) { return ""; } }   // (the shot on screen at v: 14 fills SPW_SHOT as it frames it)
const CUE_EV = { ev_ratchet: 1.35, ev_unroll: 1.3, ev_breath: 1.5, ev_drool: 1.6, ev_lips: 1.5, ev_ugh: 1.2, ev_deluge: 1.4, ev_spew: 1.2, ev_land: 1.7, ev_gulp: 1.3, ev_pour: 1.3, ev_swallow: 1, ev_hold: 1.3, ev_sizzle: 1.2, ev_cutcry: 2.4, ev_drag: 1.6, ev_ah: 1.6, ev_teeth: 1.15, ev_wallgroan: 1.2, ev_whack: 1.2, ev_thunk: 1.3 };   // (the beats' own sounds sit over the bed: they are the beat)
if (SND20) { const last = {}; let lo = 0, hi = 0;
  CUES.forEach((c) => { const [ct, fx, arg] = c; while (CUES[lo][0] < ct - 0.5) lo++; while (hi < CUES.length && CUES[hi][0] <= ct + 0.5) hi++;
    if (fx === "say" || fx === "tail" || fx === "pant" || fx === "ev_pour") { c[4] = 1; return; }
    if (c[5]) { c[4] = 0; return; }   // (one throat: muted inside a line)
    if (ct < T_TWITCH) { c[4] = 1.7; return; }
    if (fx in CUE_EV) { c[4] = CUE_EV[fx]; return; }
    if (fx === "roar" && ct < T_IN) { c[4] = 0.85; return; }
    if ((fx === "roar" && ct > T_IN) || (fx === "gulp" && ct > T_GULP + 1)) { c[4] = 0.78; return; }   // (dynamics: under the four big moments)   // (the burst: its roar alone put the limiter's input 1 dB over)
    if (!(fx in CUE_DET) || (fx === "crush" && arg >= 0.8) || ct < T_IN) { c[4] = 1; return; }
    if (last[fx] !== undefined && ct - last[fx] < CUE_DET[fx] * (ct > T_CLENCH && ct < T_STILL ? FIN_GAP : 1)) { c[4] = 0; return; } last[fx] = ct;
    c[4] = Math.min(1, Math.pow(CUE_N0 / (hi - lo), 0.6)); }); }
/* (snd20, the last act) From the clench to the stillness the list held 14-20 cues a real second, each at x0.36-0.5: squirts, spews, hisses,
   creaks, lashes, slaps and thuds on top of one another, nothing readable. There the detail cues keep three times their usual distance
   (FIN_GAP), and the ones that stay are turned down by the crowd that is left, not by the one that was (so they come up: fewer, clearer). */
/* The shape: one idea a second in front. In each real second (0.75 scene s) from the clench to the stillness one detail cue stays in the
   foreground, chosen by the shot on screen (FIN_FG: shot name > the sounds that belong to it, in order); every other detail cue goes to
   the background layer (x0.15 through a 650 Hz low-pass, c[6]). Her voice and the story beats (the clench, the big crush, the gush, the
   stings, "under") are not detail cues and stay as they are. */
const FIN_FG = [[/walls|ring hits/i, ["creak", "groan", "ringroll", "crush"]], [/spat back \(wide\)/i, ["splash", "gurgle", "spew", "squirt"]], [/spat back/i, ["gurgle", "wetslap", "drip"]], [/acid rises/i, ["fizz", "bubbles", "hiss", "gurgle"]], [/surface/i, ["splash", "bubbles", "gurgle"]], [/under/i, ["bubbles", "gurgle", "creak"]]];
function finShape() { const B = 0.75; for (let b0 = T_CLENCH; b0 < T_STILL; b0 += B) { const K = CUES.filter((c) => c[0] >= b0 && c[0] < b0 + B && c[4] > 0 && c[1] in CUE_DET && !(c[1] === "crush" && c[2] >= 0.8)); if (!K.length) continue;
    const nm = sndShot(b0 + B / 2), pref = (FIN_FG.find(([re]) => re.test(nm)) || [0, []])[1]; let fg = null; for (const f of pref) { fg = K.find((c) => c[1] === f); if (fg) break; } if (!fg) fg = K[0];
    for (const c of K) { if (c === fg) c[4] = 0.9; else { c[4] = 0.15; c[6] = 1; } } } }
if (SND20) { try { finShape(); } catch (e) {} }
const _panV = new V();
function panOf(where) {   // -1 .. 1: which side of the lens a cue comes from (her pelvis, the stomach, the pit)
  if (!where) return 0; if (where === "her") R.pelvis.getWorldPosition(_panV); else _panV.copy(where === "sto" ? STO : PIT);
  _panV.applyMatrix4(cam.matrixWorldInverse); return clamp(_panV.x / Math.max(0.6, Math.hypot(_panV.x, _panV.z)), -1, 1) * 0.85;
}
const ESC_CUES = { escaped: [[1.4, "step"], [1.6, "step"], [1.8, "step"], [2.0, "step"], [2.2, "step"], [2.4, "step"], [4.2, "win"]], clawed: [[0.1, "claws"], [0.8, "thud", 0.6], [1.2, "drag", 0.5], [2.0, "thud", 0.4], [4.2, "win"]] };
/* (snd20) cues scheduled ahead on the audio clock: each frame, every cue whose scene time falls within CUE_LA real seconds of now (the film's
   speed, its slow motion and its hit-stops integrated: cueAhead) is handed to AU.cue with that lead, so it sounds at its own moment and not on
   the edge of the frame that crossed it. cueI: the next cue to schedule; cueT: the scene time the schedule has reached (a seek or a pause
   resets them: cueSync, and cuts what is sounding). The escape's own cues, and thunder, stay on the frame's clock */
const CUE_LA = 0.14; let cueI = 0, cueT = -1; cuesReady = true;
function cueSync(v, hard) { cueT = v; let a = 0, b = CUES.length; while (a < b) { const m = (a + b) >> 1; if (CUES[m][0] <= v) a = m + 1; else b = m; } cueI = a; if (hard) AU.cut(); }
function cueAhead(t0, ct) { let r = 0; for (let u = t0; u < ct - 1e-9; ) { const h = Math.min(ct - u, 0.004); r += h / (S.speed * slowAt(u + h * 0.5)); if (r > CUE_LA) return r; u += h; } return r; }
function fireCues20(t0, t1) {
  if (t1 - t0 > 0.5 || t1 < t0) { cueSync(t1, true); return; }
  if (cueT < t0 - 1e-6 || cueT > t1 + CUE_LA * S.speed + 0.05) cueSync(t0, false);   // (the schedule is not where play is: resync, nothing fired twice or lost)
  const lim = escapeAt !== null ? escapeAt : 1e9;
  while (cueI < CUES.length) { const [ct, fx, arg, wh] = CUES[cueI]; if (ct > t1 + CUE_LA * S.speed) break; const w = ct <= t1 ? 0 : cueAhead(t1, ct); if (w > CUE_LA) break;
    cueI++; cueT = ct; if (ct < lim && CUES[cueI - 1][4] > 0) AU.cue(ct, wh, panOf(wh), fx, arg, w, CUES[cueI - 1][6] ? -CUES[cueI - 1][4] : CUES[cueI - 1][4]); }
  if (escapeAt === null) { if (S.sky === "storm") for (const s of STRIKES) if (s > t0 && s <= t1) AU.fire("thunder"); }
  else { for (const [ct0, fx, arg, wh] of ESC_CUES[branch].concat(ESC_CUES20[branch] || [])) { const ct = fx === "win" ? cardT() - escapeAt : ct0, a = ct + escapeAt;   /* (the win sounds ON the card, wherever the card is put) */ if (a > t0 && a <= t1) AU.cue(a - 1000, wh || "", wh ? panOf(wh) : 0, fx, arg); }   // (ct - 1000: outside the gut for the option mix, distinct for the probe)
    for (const [ct, A] of ESC_SAY[branch] || []) { const a = ct + escapeAt; if (a > t0 && a <= t1) AU.cue(a, "her", panOf("her"), "say", A); } }   // (the branch lines get their voice too)
}
function fireCues(t0, t1) {
  if (SND20) return fireCues20(t0, t1);
  if (t1 - t0 > 0.5) return;                                              // a seek, not play: nothing to catch up on
  if (escapeAt === null) { for (const [ct, fx, arg, wh] of CUES) if (ct > t0 && ct <= t1) AU.cue(ct, wh, panOf(wh), fx, arg); if (S.sky === "storm") for (const s of STRIKES) if (s > t0 && s <= t1) AU.fire("thunder"); }
  else { for (const [ct, fx, arg, wh] of CUES) if (ct > t0 && ct <= t1 && ct < escapeAt) AU.cue(ct, wh, panOf(wh), fx, arg); for (const [ct, fx, arg] of ESC_CUES[branch]) { const a = ct + escapeAt; if (a > t0 && a <= t1) AU.fire(fx, arg); } }
}

/* ---------- frame ---------- */
// styles whose post pass reads the normal buffer: 1-bit, comic, handheld 4-tone, thermal, blueprint (blueprint always draws edges)
function styleNeedsNormals() { const id = STYLES[S.style].id; return id === 10 || ([0, 3, 6, 9].includes(id) && post.uniforms.edges.value > 0.5); }
function flyKeysDown() { return typeof keys !== "undefined" && keys && Object.values(keys).some(Boolean); }
function setQuality(pref, level) {
  Q.pref = pref; Q.level = level || (pref === "auto" ? "medium" : pref); Q.since = performance.now(); Q.acc = Q.n = 0;
  const lampSh = Q.level === "high";                              // the lantern's cube shadow is six extra scene draws: High only
  if (lampLight.castShadow !== lampSh) { lampLight.castShadow = lampSh; scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => m.needsUpdate = true); }); }
  const big = Q.level === "high" ? 2048 : 1024;                  // the sun/moon shadow map
  if (moon.shadow.mapSize.x !== big) { moon.shadow.mapSize.set(big, big); if (moon.shadow.map) { moon.shadow.map.dispose(); moon.shadow.map = null; } }
  document.querySelectorAll("[data-models]").forEach((b) => { b.setAttribute("aria-pressed", b.dataset.models === LOOK.models);
  b.onclick = () => { if (b.dataset.models === LOOK.models) return; try { localStorage.setItem("snaptrap-models", b.dataset.models); if (b.dataset.models === "ps1") localStorage.setItem("snaptrap-style", "ps1"); } catch (e) {} location.reload(); }; });
document.querySelectorAll("[data-quality]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.quality === pref));
  $("o-quality").textContent = pref === "auto" ? `Auto (${Q.level})` : pref[0].toUpperCase() + pref.slice(1);
  makeTargets(); renderer.shadowMap.needsUpdate = true;
  if (pref === "auto" && Q.level === "low") toast("QUALITY: LOW (AUTO) · SETTINGS TO CHANGE");
}
document.querySelectorAll("[data-quality]").forEach((b) => b.onclick = () => { setQuality(b.dataset.quality); try { localStorage.setItem("snaptrap-quality", b.dataset.quality); } catch (e) {} });
{ let q = "auto"; try { q = localStorage.getItem("snaptrap-quality") || "auto"; } catch (e) {} if (!["auto", "low", "high"].includes(q)) q = "auto"; setQuality(q); }

/* the lantern's shadow is a six-face cube map: only things near her route (and she herself) are drawn into it */
{
  lampLight.shadow.camera.layers.set(1);
  const route = [W0, W1, GEAR, K, S2, PIT], c = new V(), seg = new THREE.Line3(), q = new V();
  const near = (p) => { let d = Infinity; for (let i = 0; i < route.length - 1; i++) { seg.set(route[i], route[i + 1]); seg.closestPointToPoint(p, true, q); d = Math.min(d, q.distanceTo(p)); } return d; };
  scene.updateMatrixWorld(true);
  char.traverse((o) => { if (o.isMesh) o.layers.enable(1); });
  scene.traverse((o) => {
    if (!o.isMesh || !o.castShadow || (o.layers.mask & 2) || o.isInstancedMesh) return;
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingSphere) return;
    c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
    if (r < 2 && near(c) < 2 + r) o.layers.enable(1);
  });
}
/* where the lens is this frame, before the creature moves: the gut walls and the tentacles keep clear of cam.position, and on a cut they
   must clear the NEW lens in the same frame (they used to read last frame's and could be in front of it for one frame). The follow camera
   is sprung and never cuts: it is placed after the creature pass, as before. */
function placeCam(P) {
  if (S.cam === "fixed" && fixedCam) { cam.position.fromArray(fixedCam[0]); cam.lookAt(new V().fromArray(fixedCam[1])); }
  else if (S.cam === "cine") { const [pos, look, upv] = shotAt(t, P); cam.position.copy(pos); if (upv) cam.up.copy(upv); cam.lookAt(look); cam.up.set(0, 1, 0); }
  else if (!orbit.follow) { const o = orbit; cam.position.set(o.target.x + o.r * Math.sin(o.phi) * Math.sin(o.theta), o.target.y + o.r * Math.cos(o.phi), o.target.z + o.r * Math.sin(o.phi) * Math.cos(o.theta)); cam.lookAt(o.target); }
}
const camBase = { p: new V(), q: new THREE.Quaternion() };
let manualClock = false;   // (tools/audio_render.js: frames are driven by __st.tick, not the display)
let bootEl = $("boot");   // (mob20: the loading cover, 00_page: taken away by the first frame, however it is driven (the display, __st.tick, __st.stepTo))
function frame(now) { if (!manualClock) frameBody(now); requestAnimationFrame(frame); }
/* the scene's step per drawn frame: real time, up to SCENE_DT_MAX (round 18 perf: was 0.05 s, so below 20 fps the film ran in slow motion).
   Every simulation sub-steps its own clock (softbody 12 x 1/60, strands 12 x 1/60, tentacles 24 x 1/120, ropes 30 x 1/120, the lantern
   48 x 1/240, her secondary 30 x 1/120, the walls' flesh ceil(dt*60)): 0.2 s is covered, and stays under the 0.25 s that each reads as a seek. */
const SCENE_DT_MAX = 0.2; let wasPlaying = false;
/* (mob20 batch 16, phone mode) what this phone really played at: frame time gathered per film second while playing; the run report shows
   the mean by part of the film and the slowest second, so a real phone's numbers can be read off its end card (window.__st.fps() too) */
const PFS = { ms: [], n: [] };
const PH_HALF = PHONE.on && (() => { try { return localStorage.getItem("snaptrap-phone-half") === "on"; } catch (e) { return false; } })(), PH_HALF_ST = { t: null, k: "", skipped: 0, car: [], lights: null };
function pfsReport() { const parts = [["open", 0, 24], ["gullet", 24, 62], ["stomach", 62, 122], ["end", 122, 1e9]], out = []; let worst = null;
  for (const [nm, a, b] of parts) { let ms = 0, n = 0; for (let k = a; k < Math.min(b, PFS.ms.length); k++) if (PFS.n[k]) { ms += PFS.ms[k]; n += PFS.n[k]; } if (n >= 5) out.push([nm, Math.round(1000 * n / ms)]); }
  for (let k = 0; k < PFS.ms.length; k++) if (PFS.n[k] >= 2) { const f = 1000 * PFS.n[k] / PFS.ms[k]; if (!worst || f < worst[0]) worst = [f, k]; }
  return { parts: out, worst: worst ? { fps: Math.round(worst[0]), t: worst[1] } : null }; }
/* (mob20 batch 16, "snaptrap-perf-hidden" = "off" for the old path) the scene's matrix pass (twice a frame over ~800 objects) walked the hidden
   half of the scene too: the jungle while she is in the gut, the gut while she is in the jungle. A hidden object met while walking down from
   its parent is passed over with all under it, and caught up (forced) the first time it is met shown. A call made on an object itself
   (char.updateMatrixWorld(true), getWorldPosition's own walk up) is never passed over. */
const PERF_HID = (() => { try { return localStorage.getItem("snaptrap-perf-hidden") !== "off"; } catch (e) { return true; } })();
if (PERF_HID) { const u0 = THREE.Object3D.prototype.updateMatrixWorld; let depth = 0;
  THREE.Object3D.prototype.updateMatrixWorld = function (force) {
    if (depth > 0 && this.visible === false) { this._hidSkip = true; return; }
    if (this._hidSkip) { this._hidSkip = false; force = true; }
    depth++; try { u0.call(this, force); } finally { depth--; } }; }
/* round 22 (ev19), "snaptrap-leadin" (default on, "off": as before): the lead-in. After a jump in time (the scrub bar, a chapter, a test) whatever is carried from frame to frame (the soft
   walls, her braids and tail, the lens's eases, the eased lights) came from wherever the film stood before, so one time gave a different picture after every jump. On a jump the frame
   is first run at 0.6 and at 0.3 s before (after, at the very start), undrawn and unheard: what is carried then comes from that place. Playing never jumps, and is untouched */
const LEADIN = (() => { try { return localStorage.getItem("snaptrap-leadin") !== "off"; } catch (e) { return true; } })(), LEAD = { on: false, t: null, k: "" };
function leadIn(now) {
  const k = String(escapeAt) + branch, jump = LEAD.t === null || t < LEAD.t || t - LEAD.t > 0.25 || k !== LEAD.k && t < (escapeAt === null ? 1e9 : escapeAt); LEAD.t = t; LEAD.k = k; if (!jump) return;
  const s = { t, playing, wasPlaying, lastShot, lastT, lastReal }, lo = escapeAt !== null && t >= escapeAt ? escapeAt : 0, d = t - 0.6 >= lo ? -1 : 1;
  LEAD.on = true; playing = wasPlaying = false; lastReal = now;
  try { for (const h of [0.6, 0.3]) { t = clamp(s.t + d * h, 0, endT()); frameBody(now, true); } }
  finally { LEAD.on = false; ({ t, playing, wasPlaying, lastShot, lastT, lastReal } = s); }
}
function frameBody(now, force) {
  FRAME_N++;
  if (bootEl) { bootEl.remove(); bootEl = null; }
  // frame cap: 30 fps on low quality and while paused (nothing moves but the ambience)
  const capMs = (Q.level === "low" || (!playing && !dragging && !flyKeysDown())) ? 31 : 0;
  if (!force && capMs && now - Q.lastDrawn < capMs) return;
  if (Q.lastDrawn && playing && Q.pref === "auto" && Q.level !== "low" && !document.hidden) {        // auto: sample real frame times while playing
    const ft = now - Q.lastDrawn; if (ft < 1000) { Q.acc += ft; Q.n++; }   // (round 18: decided on 1.5 s of play, not 90 frames: that was 30 s at 3 fps; and a frame up to 1 s counts, a 3 fps machine's did not)
    if (Q.acc >= 1500 && Q.n >= 6) { if (Q.acc / Q.n > 26 && now - Q.since > 1500) setQuality("auto", "low"); Q.acc = 0; Q.n = 0; }
  }
  if (PHONE.on && Q.lastDrawn && playing && !document.hidden) { const ft = now - Q.lastDrawn; if (ft > 0 && ft < 1000) { const k = Math.max(0, Math.floor(t)); PFS.ms[k] = (PFS.ms[k] || 0) + ft; PFS.n[k] = (PFS.n[k] || 0) + 1; } }   // (mob20 batch 16: the run report's playback rows, pfsReport)
  if (Q.lastDrawn && playing && !document.hidden) { const ft = now - Q.lastDrawn; if (ft > 0 && ft < 500) Q.fps = Q.fps > 0 ? Q.fps + (1000 / ft - Q.fps) * 0.05 : 1000 / ft; }   // (the Run setup panel's readout)
  if (PHONE.on && !LOOK.ps1 && !Q.hinted && playing && Q.fps > 0 && Q.fps < 16 && t > 22) { Q.hinted = true;   // (mob20, phone mode: once, when the detailed models hold under 16 fps in the gut. Nothing is switched under the viewer: the film plays on; the next load uses the low-poly models (unless they chose the models themselves), and a line offers the switch now)
    let auto = false; try { auto = !LOOK.chosen && localStorage.getItem("snaptrap-phone-automodels") !== "off"; if (auto) localStorage.setItem("snaptrap-phone-fast", "ps1"); } catch (e) {}
    const b = document.createElement("button"); b.id = "ph-fast"; b.type = "button"; b.textContent = auto ? "RUNNING SLOW \u00b7 TAP FOR THE FASTER PS1 MODELS NOW (RELOADS) \u00b7 NEXT TIME THEY LOAD BY THEMSELVES" : "RUNNING SLOW \u00b7 TAP FOR THE FASTER PS1 MODELS (RELOADS)";
    b.onclick = () => { try { localStorage.setItem("snaptrap-phone-fast", "ps1"); if (!auto) { localStorage.setItem("snaptrap-models", "ps1"); localStorage.setItem("snaptrap-style", "ps1"); } } catch (e) {} location.reload(); };
    document.body.appendChild(b); setTimeout(() => b.remove(), 12000); }
  Q.lastDrawn = now; Q.frameN++;
  const rdt = Math.max(0, (now - lastReal) / 1000), dt = Math.min(0.05, rdt); lastReal = now;   // dt: the camera's and the sound's step (as ever)
  const real = now / 1000;
  if (playing) {
    let sdt = dt * S.speed * slowAt(t);   // (20 fps and up: as ever)
    if (rdt > 0.05) {                     // slower: real time down to 5 fps (a slow machine drops frames, the film keeps its pace; it was held to 0.05 s, slow motion),
      sdt = 0; let r = Math.min(SCENE_DT_MAX, rdt);   // the film's own slow motion and hit-stops integrated at 1/60 s through the frame, so a long frame does not step over them
      while (r > 1e-9 && sdt < SCENE_DT_MAX) { const h = Math.min(r, 1 / 60); sdt += h * S.speed * slowAt(t + sdt); r -= h; }
      sdt = Math.min(SCENE_DT_MAX, sdt);
    }
    if (qteActive(t)) meter = Math.max(0, meter - DIFF[S.diff].drain * sdt);
    const t0 = t; t += sdt; if (t >= endT()) { t = endT(); playing = false; $("play").textContent = "Replay"; if (S.mode === "attract") { attractTimer = attractTimer || setTimeout(() => { attractTimer = null; const keys = Object.keys(STYLES); applyStyle(keys[Math.floor(Math.random() * keys.length)]); restart(); }, 2200); } }
    fireCues(t0, t);
  }
  if (SND20 && playing !== wasPlaying) { wasPlaying = playing; if (!playing) cueSync(t, true); }   // (snd20: pause (or the end): cut the voices, the schedule waits at t)
  if (tqActive(t)) { const u = (t - (T_SLASH - 0.55)) / 0.53; $("tq").hidden = false; $("tq").style.setProperty("--tq", (1 + 0.9 * (1 - u)).toFixed(3)); if (u > 0.72 && !tqState) $("tq").classList.add("good"); }
  else { if (!$("tq").hidden) { $("tq").hidden = true; } if (t < T_SLASH - 0.6 || t > T_SLASH) { $("tq").classList.remove("good", "bad"); tqState = null; } }

  if (LEADIN && !LEAD.on) leadIn(now);
  const P = pose(herT(t));
  if (END20) END20_SI = shotIndex(t, P);   // (the shot on screen this frame, for 11a armCalm: before her bones are set)
  if (END20) { END20_T = t; END20_HT = herT(t); }
  applyPose(P, herT(t)); escBlend(herT(t)); stgPosed(t);
  char.visible = escapeAt !== null || t < T_SNAP + 0.085 || (BOLD_GULP && t < T_SNAP + 0.3) || (t >= T_SNAP + 0.3 && t < T_HER_END);   // (round 16 bold gulp: she is never gone at the snap)
  // (the follow lens is placed after the creature pass, but the walls below part round cam.position: a trial step here, on a copy of its
  //  state, puts the lens where that step will put it, so they part round THIS frame's lens. Placed only after them, it read last frame's,
  //  and in real-time play a wall stood in front of it, 60.42 / 60.45)
  flyCam(dt); if (orbit.follow && S.cam === "free") followTrial(dt); else placeCam(P);
  pitAnim(t); if (END20) armCalm(t, true);
  /* (mob20 batch 17, EXPERIMENT, phone mode, "snaptrap-phone-half" = "on", default off: the whole gut pass (walls, tentacles, ropes) on every
     other rendered frame while playing; on the frames between, last frame's buffers stand: she is drawn against a wall one frame old) */
  if (PH_HALF && playing && (FRAME_N & 1) && PH_HALF_ST.t !== null && t > PH_HALF_ST.t && t - PH_HALF_ST.t < 0.12 && PH_HALF_ST.k === String(escapeAt) + branch) { PH_HALF_ST.skipped++;
    for (const c of PH_HALF_ST.car) { c.L.intensity = c.i; c.L.visible = c.v; c.L.color.setHex(c.c); c.L.position.fromArray(c.p); } }   // (qa20: the lights the gut pass sets over what the pit pass left (the lens light: reset to its base before it every frame) keep what it last gave them: without this the inner wall was 25-45% darker on every skipped frame)
  else if (PH_HALF) { const LS = PH_HALF_ST.lights || (PH_HALF_ST.lights = (() => { const a = []; scene.traverse((o) => { if (o.isLight) a.push(o); }); return a; })()), B = LS.map((L) => [L.intensity, L.visible, L.color.getHex(), L.position.x, L.position.y, L.position.z]);
    gutAnim(t, real); PH_HALF_ST.t = t; PH_HALF_ST.k = String(escapeAt) + branch; PH_HALF_ST.car.length = 0;
    LS.forEach((L, i) => { const b = B[i]; if (L.intensity !== b[0] || L.visible !== b[1] || L.color.getHex() !== b[2] || L.position.x !== b[3] || L.position.y !== b[4] || L.position.z !== b[5]) PH_HALF_ST.car.push({ L, i: L.intensity, v: L.visible, c: L.color.getHex(), p: L.position.toArray() }); }); }
  else gutAnim(t, real);
  dreadLight(t); hzFrame(t); dreadRemainsAt(t);
  const lean = S.clutter === "lean";
  pitGroup.userData.nodules.visible = !lean; spores.visible = !lean || t < T_EDGE; teethRings[3].visible = teethRings[4].visible = !lean;
  // the tooth rows the lens is down among, and those under it, are not drawn while a lens is in the funnel over the throat in Act IV: seen
  // from there their fangs ringed the throat and the frame as a starburst of needles; every row from anywhere else is as before
  for (let i = 0; i < teethRings.length; i++) if (i !== 3 && i !== 4) teethRings[i].visible = true;
  if (escapeAt === null && S.cam !== "free" && t > (BOLD_GULP ? T_POV - 0.1 : T_IN - 0.6) && t < T_THROAT + THROAT_X + 1.6) { const c = cam.position;   // (directed lenses only: a free lens sees them all)
    if (c.y < -0.2 && c.y > -3.6 && Math.hypot(c.x - PIT.x, c.z - PIT.z) < funnelR(c.y)) for (const ring of teethRings) if (ring.userData.y < c.y + 0.5) ring.visible = false; }
  const imp = BOLD_GULP && escapeAt === null && t >= T_SNAP && t < T_SNAP + 0.1 ? 0 : impactAt(t); post.uniforms.invert.value = imp;   // (round 16 bold gulp: no inverted punch at the snap: the jaws shut over her in the dark, heard, not flashed)   // 0..1: a punch, not a full inversion (see 15_post)
  { const fx = $("impact-fx"), o = imp > 0 ? (0.35 * Math.pow(imp, 1.5)).toFixed(3) : "0"; if (fx.style.opacity !== o) fx.style.opacity = o; }   // the starburst lands with the blow and fades with it (it was on at full, then off: a hard pop on and off at every impact)
  scene.updateMatrixWorld(true);
  updateVines(t, vineTargets());
  lanternAt(t); campRimAt(t); macheteAt(t); toothAt(t);
  updateAmbient(t, real);
  applySky(t, real); vhs80Frame(t, real);
  updateDust(t); updateSpores(real); updateBirds(t);
  if (cam.position.y < groundH(cam.position.x, cam.position.z) - 0.06 || (inGut(t) && cam.position.y < 0)) spores.visible = dust.visible = birds.visible = false;   // (the overlay has no depth test: from under the ground, or down in the gut, the pit's spores and dust showed through the earth and the walls)
  else dust.visible = true;
  if (FIX18) spores.visible = fireflies.visible = tnSap.visible = gush.visible = false;   // (fix18: the film has no floating dots: the spores (150 white 1 px motes, 0-13.6 s) and the fireflies (pale lime, 0-9 s and 89.6-92 s) drifted in mid-air); r19 qa19 #17: the severed tentacle's sap squares (12c tnSap, 66.4-67.2, yellow-green when SPW_AMBER is off) and the spit-back's gush droplets (12d, ~80.4) hung in the air as dots in the stab's hit-stop and the spit-back (hidden here, no edit to 12c)

  if (rain.visible) {
    const c = cam.position;
    for (let i = 0; i < RAIN_N; i++) { const s = rainSeed[i]; const y = ((s[1] - real * 13) % 10 + 10) % 10; const x = c.x + s[0], z = c.z + s[2]; rainPos.set([x, y, z, x + 0.06, y + 0.38, z + 0.02], i * 6); }
    rainGeo.attributes.position.needsUpdate = true;
  }
  if (ash.visible) {
    const c = cam.position;
    for (let i = 0; i < ASH_N; i++) { const y = ((hash(i, 90) * 10 - real * (0.35 + 0.4 * hash(i, 91))) % 10 + 10) % 10; ashPos[i * 3] = c.x + hash(i, 92) * 20 - 10 + 0.4 * Math.sin(real * 0.8 + i); ashPos[i * 3 + 1] = y; ashPos[i * 3 + 2] = c.z + hash(i, 93) * 20 - 10 + 0.4 * Math.cos(real * 0.7 + i); }
    ashGeo.attributes.position.needsUpdate = true;
  }

  if (orbit.follow && S.cam === "free") followCam(dt); else placeCam(P);   // again, now that the creature pass has settled her (herContain can shift her a hair)
  // director mode: hold on every cut
  if (S.mode === "director" && S.cam === "cine") {
    const si = shotIndex(t, P), shots = stagedShots(t, P);                 // the same list shotIndex counts in
    if (si !== lastShot) { if (lastShot !== -1 && playing) { playing = false; $("play").textContent = "Play"; } lastShot = si; }
    $("slateNo").textContent = `SHOT ${String(si + 1).padStart(2, "0")} · ${t.toFixed(2)}s`; $("slateName").textContent = shots[si][0];
    [...$("shots").children].forEach((b, i) => b.setAttribute("aria-pressed", i === si));
  }
  camBase.p.copy(cam.position); camBase.q.copy(cam.quaternion);   // (r18 review: the lens before the shake / dread, for 17zr notes)
  if (!reduceMotion) {
    let a = 0;
    const kick = (t0, amp, k) => { if (t > t0 && t < t0 + 0.8) a = Math.max(a, 0.55 * amp * Math.exp(-(t - t0) * k)); };   // 0.55: hits read, without rattling the frame
    kick(snapT(), BOLD_GULP && escapeAt === null ? 0.05 : 0.16, 6); kick(T_BURST, 0.12, 6); kick(T_TRIP + 0.45, 0.06, 8); kick(T_WHIP + 0.08, 0.05, 9); kick(T_LOG + 0.2, 0.03, 9); if (escapeAt !== null) kick(escapeAt, 0.09, 6);
    const pre = (x) => escapeAt === null || escapeAt > x;
    if (pre(T_POP)) { kick(T_GULP, 0.08, 7); kick(T_SHOVE, 0.05, 8); kick(T_SLIP, 0.05, 8); kick(T_VALVE, 0.05, 7); kick(T_VALVE + 1.7, 0.05, 8); for (let i = 0; i < DUCT_STEP.length; i++) kick(ductBeatT(i), 0.012 + 0.03 * Math.min(1, DUCT_STEP[i]), 9); kick(T_CHOKE, 0.04, 6); kick(T_UNCHOKE, 0.04, 8); kick(T_SLAM, 0.05, 8); for (let i = 0; i < 5; i++) kick(T_THROAT + 0.5 + i * THR_P, 0.02, 9); for (let i = 0; i < 6; i++) kick(T_SPHINCTER - 0.05 + i * CHEW_P, 0.02, 9); kick(T_CARDIA, 0.04, 6); kick(T_SPLASH, 0.05, 8); kick(T_STAB, 0.09, 6); kick(T_CLENCH, 0.05, 3); for (let i = 0; i < 3; i++) kick(tsto(T_POUND, 0.1) + i * 0.48, 0.03, 10); }
    if (pre(T_POP)) kick(T_POP, 0.09, 7); if (pre(T_YANK)) kick(T_YANK, 0.07, 8); if (pre(T_TOOTH)) kick(T_TOOTH, 0.06, 9); if (pre(T_BITEHIT)) kick(T_BITEHIT, 0.07, 8); if (pre(T_LUNGE)) kick(T_LUNGE + 0.1, 0.04, 9);
    post.uniforms.shock.value = Math.min(0.6, a * 5);
    const danger = escapeAt === null ? sm(T_TRIP, T_EDGE, t) * (t < T_SNAP ? 1 : 0) : 0;
    const drift = (0.006 + 0.01 * danger) * S.hand, kickA = a * S.hand;   // a slow operator sway (~0.3-0.6 Hz), plus a brief buzz only on hits
    cam.position.add(new V(
      (Math.sin(real * 2.1) + 0.5 * Math.sin(real * 3.7 + 1.3)) * drift + Math.sin(real * 31) * kickA,
      (Math.sin(real * 1.7 + 0.6) + 0.5 * Math.sin(real * 2.9 + 2.1)) * drift * 0.7 + Math.sin(real * 27 + 1) * kickA,
      (Math.sin(real * 1.3 + 2.4) + 0.5 * Math.sin(real * 3.1 + 0.2)) * drift + Math.sin(real * 23 + 2) * kickA));
    if (S.cam === "cine") {
      const dutch = 0.15 * sm(T_POP, T_DEEP, t) * (1 - sm(T_SNAP + 0.05, T_SNAP + 0.3, t)) * (escapeAt === null ? 1 : 1 - sm(escapeAt, escapeAt + 0.6, t));
      cam.rotateZ(dutch * (t < T_HAUL - 0.05 ? 1 : t < T_YANK + 0.25 ? -0.7 : t < T_POV ? 0.5 : 0.9) + (BOLD_GULP ? 0 : 0.6) * sm(T_POV, T_POV + 0.2, t) * (1 - sm(T_SNAP, T_SNAP + 0.1, t)) * (escapeAt === null ? 1 : 0));   // (the roll was her POV's; bold has no POV)
    }
  } else post.uniforms.shock.value = 0;
  dreadCam(t, P);   // (16c: crash-zooms and dutch tilts on the slams and bites, a handheld breathing drift inside; rotations and fov only)

  // fade: flashes on the hits, white-out and black at the snap, a dim fade-up for the aftermath, a still behind the card
  let fade = 1, flash = 0;
  const beatV = Math.pow(Math.max(0, Math.sin(t * 2 * Math.PI * 1.35)), 10) * (escapeAt === null ? sm(T_POP, T_DEEP, t) * (1 - sm(T_SNAP, T_SNAP + 0.2, t)) : 0);
  const gutBeat = escapeAt === null ? Math.pow(Math.max(0, Math.sin(t * 2 * Math.PI * 1.4)), 8) * sm(T_IN, T_IN + 1, t) * (1 - sm(tsto(T_STILL, -0.5), tsto(T_STILL, 0.5), t)) : 0;
  post.uniforms.vigAmt.value = 0.45 + 0.35 * (escapeAt === null ? sm(T_TRIP, T_HANG, t) * (1 - sm(T_AFTER, T_AFTER + 1, t)) : 1 - sm(escapeAt, escapeAt + 2, t)) + 0.14 * beatV + 0.25 * sm(T_POV, T_SNAP, t) * (escapeAt === null ? 1 : 0) + 0.1 * gutBeat + 0.2 * (escapeAt === null ? sm(T_CLENCH, T_STILL, t) * (1 - sm(T_BLACK, T_AFTER, t)) : 0) + 0.15 * (escapeAt === null ? sm(T_BONES, T_BONES + 1, t) * (1 - sm(T_BONES_END, T_AFTER, t)) : 0);
  post.uniforms.pulseU.value = Math.max(beatV, 0.6 * gutBeat);
  if (escapeAt === null && t < T_SNAP) fade = 1 - 0.42 * sm(T_POV + 0.12, T_SNAP - 0.02, t);   // her POV, held to the snap: the light goes as the crown closes over her (the cut to "Her eyes: the light goes" is gone)
  if (escapeAt !== null) {
    if (t >= snapT()) flash = reduceMotion ? 0 : Math.max(0, 1 - (t - snapT()) / 0.1) * 0.35;
    fade = 1 - 0.5 * sm(cardT(), cardT() + 1.2, t);
  } else if (t >= T_SNAP) {
    flash = reduceMotion || BOLD_GULP ? 0 : Math.max(0, 1 - (t - T_SNAP) / 0.12) * 0.5;
    /* end20: the bold gulp's floor of light is for the snap only (to T_IN + 0.6, where the gut's own fade below has come up to the same 0.9).
       It held 0.9 for the rest of the film: the dark at T_BLACK never came ("Under (section)" stayed lit over her held pose until the
       cut), "Later" came in on a hard cut at 0.9 instead of fading up to 0.75 and out again, and the aftermath did not fade up */
    fade = BOLD_GULP ? (END20 && t > T_IN + 0.6 ? 0 : lerp(0.58, 0.9, sm(T_SNAP + 0.05, T_IN + 0.6, t))) : 1 - sm(T_SNAP + 0.1, T_BLACK0, t);   // (round 16 bold gulp: no white-out and no black: the light that was left as the crown closed stays, and the throat's glow takes over)
    fade = Math.max(fade, 0.9 * sm(T_IN - 0.25, T_IN + 0.6, t) * (1 - sm(tsto(T_BLACK, END20 ? -0.7 : -1.1), T_BLACK, t))   /* (end20: the light holds 0.4 s longer, so she is seen to go still) */);
    fade = Math.max(fade, 0.75 * sm(T_BONES, T_BONES + 1.0, t) * (1 - sm(T_BONES_END - 0.7, T_BONES_END, t)));
    fade = Math.max(fade, 0.92 * sm(T_AFTER, T_AFTER + 0.5, t));
    if (END20) fade = Math.max(fade, 0.2 * sm(T_BONES_END - 0.7, T_BONES_END - 0.2, t) * (1 - sm(T_AFTER + 0.2, T_AFTER + 0.6, t)));   // (end20, qa20 Q43: black twice in 5 s made the ending blink. "Later" dims to a fifth and the clearing comes up from there: a dip for the time passing, not a second black)
    fade *= 1 - 0.55 * sm(T_CARD - 0.3, T_CARD + 0.9, t);
  }
  if (!reduceMotion && escapeAt === null) { for (const [t0, len, amt] of [[T_POP, 0.1, 0.1], [T_TOOTH, 0.08, FIX18 ? 0.06 : 0.14], [T_BURST, 0.12, 0.12], [T_BITEHIT, 0.06, 0.1], [T_WHIP + 0.08, 0.05, 0.06], [T_GULP, 0.1, 0.1], [T_STAB, 0.08, 0.14]]) if (t >= t0 && t < t0 + len) flash = Math.max(flash, amt * (1 - (t - t0) / len)); }
  if (escapeAt === null && t >= T_SLAM && t < T_SLAM + SLAM_BLACK) { fade = Math.min(fade, 0.45); flash = 0; }   // the slam: the picture drops to a dim beat under the starburst (the thud and her ears ringing carry it; r12: it was a full black frame that read as a dropped frame)
  if (escapeAt === null && t > T_GULP - 0.2 && t < T_FALL + 0.3) post.uniforms.vigAmt.value += 0.22 * Math.max(0.75 * gulSq(t), chokeSt(t));   // the frame closes in with the rings
  post.uniforms.fade.value = fade; post.uniforms.flash.value = flash;

  { const gap = Q.level === "high" ? 0 : Q.level === "medium" ? 30 : 46; if (force || !(now - (Q.shadowAt || 0) < gap)) { renderer.shadowMap.needsUpdate = true; Q.shadowAt = now; } }   // shadows refresh at 60/30/20 Hz of real time (it was every 2nd / 3rd FRAME: 15 Hz shadow steps, a flicker, on a 30 fps display)
  post.uniforms.time.value = real;
  if (GSQ_ON) gsqFrame(GSQ_T !== null ? GSQ_T : t);   // (round 14b, 12a6: her squash under the gullet's rings; uniforms only)
  const xrMode = xrayFrame(t, P);   // (15b: the storyboard's X-ray shots cut some walls away; uniforms only)
  if (GUL_SPRAY) { gulSprayFrame(t); gsfFrame(t); }   // (gul18 r2, 15d: the gullet's acid nozzles, after the X-ray uniforms (a stream hides with its cut-away nozzle); off: nothing built)
  gutLookFrame(t, xrMode);   // (round 15, 12d1: the gut's look: its lights, the acid, the walls' uniforms, the post grade)
  herBoldFrame(t);   // (round 16, b16h: her rim / fill / mucus coat and the 80s grade; uniforms only)
  boldStoFrame(t, xrMode);   // (round 16, 12d2: the bold stomach: the acid, the chamber, the tentacles' skin)
  sprayFrame(t, xrMode);   // (round 18, 12dz: the sprayers: spewers, drool, spits, nozzles, runs, her acid coat)
  spew21Frame(t);   // (round 21, 12dzs: the fluid of the everter sequence's three spews)
  if (LEAD.on) return;   // (the lead-in: all but drawn)
  worldCullBegin(t);   // (15c: the surface world is not drawn while the lens is sealed in the gut; put back after the scene passes)
  renderer.setClearColor(psClearTint(clearCol, t), 1); renderer.setRenderTarget(rtColor); renderer.render(scene, cam);   // (07d: the throat's opened depths read as flesh, 24.9-25.2)
  if (styleNeedsNormals()) {                                     // the normal pass only feeds the outline styles: skip a whole scene draw otherwise
    scene.overrideMaterial = normalMat; renderer.setClearColor(0x8080ff, 1); noOutline.visible = false;
    const xrVis = [gullet.visible, stomach.visible, xrCaps.map((c) => c.visible)]; if (xrMode) { gullet.visible = stomach.visible = false; for (const c of xrCaps) c.visible = false; }   // (the override material knows nothing of the cut: no outlines of the walls in an X-ray shot)
    const fogSave = scene.fog; scene.fog = null;
    renderer.setRenderTarget(rtNormal); if (!gsqNormalPass(() => renderer.render(scene, cam))) renderer.render(scene, cam);   // (14b3: her squash in the outline)
    scene.fog = fogSave; scene.overrideMaterial = null; noOutline.visible = true;
    if (xrMode) { gullet.visible = xrVis[0]; stomach.visible = xrVis[1]; xrCaps.forEach((c, i) => { c.visible = xrVis[2][i]; }); }
  }
  worldCullEnd();
  renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(rtOver); renderer.render(overlay, cam);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);

  // audio beds. Her panic (the pose's fear and flail, the face's tears and blown pupils) drives her heart and her breath; across the stomach
  // everything ramps: the heart climbs, the churn thickens, each crushing wave swells the bed, the acid hisses louder as it rises, a low tone creeps up
  const hunt = escapeAt === null ? sm(T_TRIP, T_EDGE, t) * (1 - sm(T_SNAP, T_SNAP + 0.3, t)) : sm(T_TRIP, T_EDGE, Math.min(t, escapeAt)) * (1 - sm(escapeAt, escapeAt + 1.5, t));
  const taken = escapeAt === null, inside = taken && inGut(t), ramp = taken ? (SND20 ? sm(evK(T_SPLASH), evK(tsto(T_STILL, -0.4)), evW(t)) : sm(T_SPLASH, tsto(T_STILL, -0.4), t)) : 0,   /* (snd20: the stomach's rise on the insert clock: with the two added beats it was stretched over 36 s more, so the fight before them lost its tension tone, her heart's and the score's climb; it holds through them) */ underW = taken ? (STO_PACE ? sm(T_SUB - 0.05, T_SUB + 0.35, t) : sm(tsto(T_STILL, -0.15), tsto(T_STILL, 0.25), t)) : 0, gone = taken ? sm(tsto(T_STILL, 0.3), tsto(T_BLACK, -0.1), t) : 0;
  const calm = taken ? 0 : sm(escapeAt + 0.5, escapeAt + 4, t);
  const evNear = SND20 && EVS_ON && taken && t > T_EVS0 && t < T_EVS1 ? (() => { const u = t - T_EVS0; return Math.max(0.7 * sm(EVS.face - 0.3, EVS.face + 0.5, u) * (1 - sm(EVS.rear + 1.2, EVS.fake, u)), sm(EVS.bIn + 0.2, EVS.bIn + 1.2, u) * (1 - sm(EVS.bOut, EVS.bOut + 0.6, u))); })() : 0;   // (snd20: a mouth at her face: the bed stands back, its breath and drool are the scene)
  const hush = taken ? chokeHush(t) : 0, hk = (1 - 0.88 * hush) * (1 - 0.5 * evNear) * (EAT_T0 > 0 ? 1 - 0.85 * sm(EAT_T0 - 0.08, EAT_T0 + 0.08, t) * (1 - sm(EAT_T0 + 0.82, EAT_T0 + 1.0, t)) : 1) * (SND20 && BURN_X ? 1 - 0.6 * sm(T_EVS1 - BURN_X - 0.1, T_EVS1 - BURN_X + 0.15, t) * (1 - sm(T_EVS1 - 0.15, T_EVS1 + 0.1, t)) : 1) * (SND20 && inside ? 0.71 * (1 - 0.5 * sm(T_CLENCH - 0.12, T_CLENCH + 0.05, t) * (1 - sm(T_CLENCH + 1.0, T_CLENCH + 1.6, t))) : 1);   // (snd20: the gut's beds 3 dB down, so the four big moments stand over them; and 6 dB more under the clench's groan)           // the choke's long hold: everything drops away but her heart (and the creaks, cues)
  const panic = clamp((0.5 * P.fear + 0.2 * P.flail + 0.18 * (FACE.tear || 0) + 0.12 * (FACE.pupil > 0.6 ? 1 : 0) + 0.15 * ramp) * (1 - 0.7 * calm), 0, 1);
  AU.update(dt, { gt: t, dyn: SND20 && escapeAt === null ? dynAt(t) : 1, esc: SND20 && escapeAt !== null ? t - escapeAt : -1, rdt: SND20 ? Math.min(1, rdt) : 0, paused: SND20 && !playing, gin: taken && (playing || SND20) && t > T_IN - 0.3 && t < T_BONES + 0.5, crickets: (t < T_TWITCH ? 1 : escapeAt !== null ? sm(escapeAt + 3, escapeAt + 6, t) : sm(T_AFTER + 1, T_AFTER + 3, t)) * (S.sky === "storm" ? 0.3 : 1), drone: hk * Math.max(sm(T_TWITCH, T_BURST, t) * (escapeAt === null ? 1 - sm(T_AFTER, T_AFTER + 1.5, t) : 1 - sm(escapeAt, escapeAt + 1, t)), escapeAt === null ? 1.3 * sm(T_IN - 0.3, T_IN + 0.5, t) * (1 - sm(T_STILL, T_BLACK, t)) + 0.6 * sm(T_BONES, T_BONES + 1, t) * (1 - sm(T_BONES_END, T_AFTER, t)) : 0), wind: S.sky === "storm" ? 1 : 0.3,
    heartRate: taken && t > T_IN ? lerp(148 + 34 * ramp, 44, gone) : 68 + 62 * panic + 24 * hunt + 30 * (taken ? sm(T_POP, T_SNAP, t) : 0),
    heartAmt: playing ? Math.max(hunt, 0.95 * hush, 0.5 * sm(T_TWITCH, T_BURST + 0.3, t) * (t < T_TRIP ? 1 : 0), taken ? Math.max(sm(T_HANG, T_SNAP, t) * (1 - sm(T_SNAP, T_SNAP + 0.2, t)), sm(T_IN, T_IN + 1, t) * (0.6 + 0.4 * ramp) * (1 - sm(tsto(T_BLACK, -0.5), T_BLACK, t))) : 0) : 0,
    panic, breathAmt: playing && char.visible && t < endT() - 0.1 ? Math.max(0.25 * sm(T_TWITCH, T_BURST, t), panic) * (1 - 0.45 * (FACE.speak || 0)) * (1 - underW) * (1 - hush) * (taken && t >= T_BLACK ? 0 : 1) * (1 - 0.5 * calm) : 0,
    flesh: inside && playing ? hk * sm(T_IN, T_IN + 0.8, t) * (0.35 + 0.65 * Math.max(gutS.clench, sm(T_SQUEEZE - 0.4, T_SQUEEZE + 0.2, t) * (1 - sm(T_SPHINCTER, T_FALL, t)))) * (1 - 0.6 * sm(T_BLACK, T_BONES, t)) : 0, crush: inside && playing ? hk * Math.max(gutS.crush * (STOWAVE ? 0.5 : 1), 0.6 * gulSq(t), stowAudio(t), 0.75 * gulwAudio(t)) : 0,
    acid: inside && playing ? Math.max(0.12 * sm(T_SPLASH, tsto(T_SPLASH, 0.4), t), sm(tsto(T_RISE, -0.2), T_STILL, t)) * (1 - 0.55 * sm(T_BLACK, T_BONES, t)) : 0, tension: inside ? ramp * (1 - gone) : 0, strain: inside ? stoTremorAt(t)[2] : 0, strainHz: stoTremorAt(t)[3],
    muffle: taken ? underW * (1 - sm(T_BLACK + 0.3, T_BONES + 0.3, t)) : 0,
    // inside the creature it is dull and boomy; its heart is under everything once it has her (faint from under the ground while it hunts), from the stomach's side
    inside: taken && playing ? sm(T_SNAP, T_IN + 0.3, t) * (1 - sm(T_BLACK, T_BONES, t)) : 0, beastPh: beastBeat(t).ph, beastPan: panOf("sto"),
    beast: !playing ? 0 : taken ? Math.max(0.22 * sm(T_TWITCH, T_BURST, t), 0.4 * sm(T_HANG, T_SNAP, t), (0.55 + 0.3 * ramp) * sm(T_SNAP, T_IN, t)) * (1 - 0.35 * hush) * (1 - sm(T_BLACK, T_BONES, t)) : 0.22 * sm(T_TWITCH, T_BURST, t) * (1 - sm(escapeAt, escapeAt + 2, t)),
    // the synth score (VHS '80s only): a quiet bed at the camp, rising through the hunt and the maw, held high in the gut, dropping out at the dark, back softly under the card
    score: S.style !== "vhs80" || !playing ? 0 : hk * clamp(Math.max(0.16 + 0.3 * sm(T_TWITCH, T_BURST, t), 0.75 * hunt, taken ? Math.max(sm(T_HANG, T_SNAP, t) * (1 - sm(T_SNAP, T_SNAP + 0.4, t)), (0.55 + 0.4 * ramp) * sm(T_IN, T_GULP, t) * (1 - sm(tsto(T_STILL, -0.3), T_BLACK, t))) : 0)
      * (taken ? 1 - sm(tsto(T_STILL, -0.3), T_BLACK, t) : 1 - 0.6 * calm) + (taken ? 0.36 * sm(T_CARD - 0.5, T_CARD + 1, t) : 0), 0, 1) });

  // card + stats
  const show = t >= cardT();
  $("card").classList.toggle("show", show);
  $("card").classList.toggle("win", escapeAt !== null);
  if (show) {
    if (cardShownAt === null) { cardShownAt = real; if (escapeAt === null) { deaths++; try { localStorage.setItem("snaptrap-deaths", deaths); } catch (e) {} } }
    if (escapeAt !== null) { $("cardTitle").textContent = branch === "clawed" ? "YOU ESCAPED" : "YOU ESCAPED"; $("cd").textContent = branch === "clawed" ? "BY YOUR FINGERNAILS" : "THE PIT GOES HUNGRY"; $("cont").textContent = "PLAY AGAIN"; }
    else { $("cardTitle").textContent = "GAME OVER"; const left = Math.max(0, 9 - Math.floor(real - cardShownAt)); $("cd").textContent = left > 0 ? `CONTINUE? ${left}` : "PRESS CONTINUE"; $("cont").textContent = "CONTINUE"; }
    if (t >= statsT() && !$("stats").classList.contains("show")) {
      const survived = escapeAt === null ? (T_SNAP - T_BURST) : (escapeAt - T_BURST);
      const rows = [["<span class=head>RUN REPORT</span>", ""], ["Survived", `${survived.toFixed(2)} s`], ["Outcome", escapeAt === null ? "Swallowed whole, digested" : branch === "clawed" ? "Clawed out of the maw" : "Broke free on the run"],
        ["Vines cut", String(1 + (escapeAt === null || escapeAt > T_BITEHIT ? 1 : 0))], ["Slash timing", stats.slashHit === null ? "missed" : stats.slashHit ? "clean" : "early"], ["Mash presses", String(stats.mash)], ["Peak grip", `${Math.round(stats.peak * 100)}%`], ["Difficulty", S.diff], ["Total times taken", String(deaths)]];
      if (PHONE.on) { const pr = pfsReport(); if (pr.parts.length) { rows.push(["Playback fps", pr.parts.map(([nm, f]) => nm + " " + f).join(" \u00b7 ")]); if (pr.worst) rows.push(["Slowest second", pr.worst.fps + " fps at " + Math.floor(pr.worst.t / 60) + ":" + String(pr.worst.t % 60).padStart(2, "0") + " \u00b7 " + (LOOK.ps1 ? "PS1" : "detailed") + " models"]); } }
      $("stats").innerHTML = rows.map(([k, v]) => v === "" ? k : `<span>${k}</span><b>${v}</b>`).join(""); $("stats").classList.add("show");
    }
  } else $("stats").classList.remove("show");
  // HUD: letterbox, chapter, grip, struggle meter, barks
  const lbA = escapeAt === null ? sm(T_TRIP, T_TRIP + 0.4, t) * (1 - sm(T_CARD - 0.6, T_CARD, t)) + 0.6 * sm(T_AFTER, T_AFTER + 0.5, t) * (1 - sm(T_CARD - 0.6, T_CARD, t)) : sm(T_TRIP, T_TRIP + 0.4, t) * (1 - sm(escapeAt + 1.2, escapeAt + 2.0, t));
  const lb = S.lbx ? Math.min(1, lbA) : 0;
  document.documentElement.style.setProperty("--lb", (lb * 9).toFixed(2) + "vh");
  let ch = null; for (const c of CHAPTERS) if (t >= c[0] && t < c[0] + 1.4 && (escapeAt === null || (c[0] < escapeAt && !(ESC21 && t >= escapeAt)))) ch = c;   // (open21, qa E6: "ACT III THE MAW" stayed up while she climbed out)
  if (ch && ch[0] !== chapterShownAt) { $("chNum").textContent = ch[1] ? `ACT ${ch[1]}` : ""; $("chName").textContent = ch[2]; chapterShownAt = ch[0]; }
  $("chapter").classList.toggle("show", !!ch && S.mode !== "attract");
  const gripOn = t >= T_TRIP && t < cardT() && (escapeAt === null ? t < T_SNAP + 0.1 : t < escapeAt + 1.5);
  $("grip").hidden = !gripOn;
  if (gripOn) { const g = escapeAt === null ? clamp(1 - Math.pow(sm(T_TRIP, T_SNAP - 0.1, t), 0.8) + 0.25 * meter, 0, 1) : 1; $("gripFill").style.width = (g * 100).toFixed(0) + "%"; $("gripPct").textContent = Math.round(g * 100); $("grip").classList.toggle("low", g < 0.3); }
  const qa = qteActive(t) && S.mode !== "attract" && S.mode !== "photo";
  $("qte").hidden = !qa;
  if (qa) { $("qfill").style.width = (meter * 100).toFixed(1) + "%"; $("qte").classList.toggle("danger", t > T_EDGE + 0.6); $("qlabel").textContent = t < T_EDGE ? "BREAK FREE" : t < T_LUNGE ? "CLIMB" : "HOLD ON"; }
  let bark = "";
  if (escapeAt === null) { for (const [a, b, s] of BARKS) if (t >= a && t < b) bark = s; }
  else { for (const [a, b, s] of BARKS) if (t >= a && t < b && t < escapeAt) bark = s; for (const [a, b, s] of (branch === "clawed" ? CLAW_BARKS : ESC_BARKS)) if (t - escapeAt >= a && t - escapeAt < b) bark = s; }
  if ($("bark").textContent !== bark) $("bark").textContent = bark;
  $("bark").hidden = !bark || S.mode === "attract"; $("bark").classList.toggle("loud", /[A-Z]{3,}/.test(bark) && !/…/.test(bark));
  if (S.style === "vhs") { const sec = Math.floor(t * 1) + 4417; $("rectime").textContent = `${String(Math.floor(sec / 3600)).padStart(2, "0")}:${String(Math.floor(sec / 60) % 60).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`; }
  $("skip").hidden = !(deaths > 0 && playing && t > 0.5 && t < T_BURST - 0.8 && S.mode === "play");
  // a small jolt in the hand on the big hits, where the device supports it
  if (playing && navigator.vibrate && !reduceMotion) { for (const [t0, ms] of [[T_BURST, 60], [T_TRIP + 0.45, 30], [T_POP, 40], [T_TOOTH, 25], [T_BITEHIT, 30], [snapT(), 90], [T_GULP, 50], [T_STAB, 40]]) if (lastT < t0 && t >= t0) { try { navigator.vibrate(ms); } catch (e) {} } }
  lastT = t;
  $("tread").textContent = `${t.toFixed(1)} / ${endT().toFixed(0)} s`;
  if (document.activeElement !== $("scrub")) $("scrub").value = Math.round((t / endT()) * 1000);
}
/* (snd20, the phone) the tab hidden: the sound is suspended; back: resumed; and any touch, click or key resumes a context iOS has stalled */
if (SND20) { document.addEventListener("visibilitychange", () => { AU.hide(document.hidden); if (!document.hidden) lastReal = performance.now(); });
  for (const ev of ["pointerdown", "touchend", "keydown", "click"]) window.addEventListener(ev, () => AU.resume(), { capture: true, passive: true });
  window.addEventListener("pageshow", () => AU.resume()); window.addEventListener("focus", () => AU.resume()); }
requestAnimationFrame(frame);
window.__st = { setT: (v) => { setT(v); playing = false; }, S, setFree, start: startGame, setMode, escapeNow: (at) => { setT(at); t = at; triggerEscape(); playing = false; }, get meter() { return meter; }, get t() { return t; }, get branch() { return branch; }, play: (on) => { playing = on; }, camAt: (p, l) => { S.cam = "fixed"; fixedCam = [p, l]; }, her: () => char.position.toArray(), style: (s) => applyStyle(s), sky: (s) => { S.sky = s; }, cine: () => { S.cam = "cine"; fixedCam = null; }, hands: () => [wp(R.armL.hand).toArray(), wp(R.armR.hand).toArray()] };
// test hooks: follow mode as the button drives it, and the closure's camera-relevant internals for tools/cam_survey.js
window.__st.follow = (on) => { if (on) { if (S.cam !== "free") setFree(true); if (!orbit.follow) setFollow(true); } else setFree(false); };
window.__st.audio = { shotName: (v) => sndShot(v), info: () => ({ T_END, T_EVB0: T_EVB0 > 1e8 ? null : T_EVB0, T_EVS0: T_EVS0 > 1e8 ? null : T_EVS0, EVB_X, EVS_X, snd20: typeof SND20 !== "undefined" ? SND20 : null, gsCueGain,   // (r20 snd, tools/audio_probe.js)
    anchors: Object.entries({ T_BURST, T_EDGE, T_SNAP, T_IN, T_GULP, T_SQUEEZE, T_VALVE, T_DUCT, T_FOLDS, T_RELIEF, T_CHOKE, T_CARDIA, T_SPHINCTER, T_FALL, T_SPLASH, T_POUND, T_STAB, T_SPRAY, T_EVB0, T_EVS0, T_CLENCH, T_FLOOD, T_RISE, T_SUB, T_STILL, T_BLACK, T_BONES, T_AFTER, T_CARD, T_STATS, T_END }).filter(([, v]) => v < 1e8).map(([k, v]) => [+v.toFixed(2), k.slice(2)]),
    cues: CUES.map((c) => [+c[0].toFixed(3), c[1], c[2] === undefined ? null : c[2], c[3] || "", c[4]]) }), selfTest: () => AU.selfTest(), probe: () => AU.probe(), cues: () => CUES.map((c) => [+c[0].toFixed(2), c[1]]), AU, gsHer, gsHold, gsCues, auRenderOffline, auStats, auWav, GS_MODES, setMode: (m) => AU.setMode(m) };
/* round 15 (tools/audio_render.js): drive frames by hand at a fixed real-time step (ms), playing; the display loop stands aside */
window.__st.tick = (ms) => { manualClock = true; frameBody(lastReal + ms, true); }; window.__st.manual = (on) => { manualClock = on; };
window.__st.stepTo = (v) => { setT(v); playing = false; frameBody(performance.now(), true); };   // one whole frame at scene time v, synchronously (tools/cam_lens.js: what the very first frame after a cut shows)
/* end20: the whole-film arm net rides on applyPose itself (after 13a's vine pull, which wraps it too): her pose is applied again later in the
   frame for the props, and a cap put on once after pitAnim was undone by that (arms 38 .. 67 degrees a frame at 19.7, 21.05, 22.65) */
if (END20) { const _apE = applyPose; applyPose = function (P, t) { _apE(P, t); if (t === END20_HT) armCalm(END20_T, true); }; }
window.__st.fps = pfsReport;
window.__st.dbg = { stoF, stoWall, STO_NK, gulWall, gulF, evc: () => EVC, tailC: () => TAIL_C, swHip: _swHip, gpuWall: { GPW, read: gpwRead, on: () => GPW.on }, ROOTDBG, poolS, pool, fernGroups, logMesh, THREE, scene, cam, renderer, char, R, wp, pose, slowAt, FC, shotAt, shotIndex, shotList, gutAnim, inGut, herS, gulletCurve, pump: { herM, pumpX, pumpQ, pumpLen, pumpGrip, pumpPush, pumpPushOff, pumpOn, ssWarp, ringAt, gulClampOff, cardRing, cardOff, gulSq, PUMP_MARKS, GUL_LEN, throatChew, sphChew, chewEnv, chewDrag, reliefSlack, reliefSt, chokeHush, THR_MK, CHEW_MK, CAR_M, pulseAt, pulseZone, pulseRing, pulseList, PULSE_HIT, stoShove }, gulletUp, poolYAt, funnelR, STO, STO_R, STO_TOP, PIT, away, side, herBodyPts, updateHerBody, orbit, gutClear, groundH, bodySD, BP, updateBodyProxy, stomach, gullet, ESSENTIAL, SHOTS_MODE, GUTCUT, XRAY_ON, XRU, xrCaps, XR, xrSet, stagedShots,
  T: { T_SUB, T_SNAP, T_IN, T_GULP, T_SQUEEZE, T_SHOVE, T_BRACE, T_SLIP, T_VALVE, T_DUCT, T_POCKET, T_FOLDS, T_RELIEF, T_SLAM, T_CHOKE, T_UNCHOKE, T_CARDIA, T_SPHINCTER, T_FALL, T_SPLASH, T_POUND, T_STAB, T_CLENCH, T_FLOOD, T_STILL, T_BLACK, T_BONES, T_BONES_END, T_AFTER } };
window.__st.dbg.hz = { HZ, hzAt, HZ_AT, HZ_WAVES };
window.__st.dbg.look = { GUTLOOK, GLM, GLU, GL_MODES, glDark, gutLookFrame };   // (round 15, 12d1: the gut's look)
window.__st.dbg.stw = { STW, STW_Q, STW_C, STW_RH, stoAxisS, stoWave, stoSqueezeAt, stwClampIn, poolYAt };
window.__st.dbg.cut = { GUTCUT, cutEdit, swTimes, gwShotTime, DREAD_PUNCH, funnelDrawnClamp, CUT_HITS: () => CUT_HITS };   // (round 15: the edit, 14_camera)
window.__st.dbg.stow = { STOWAVE, STO_AX, stoWave, stoSqueezeAt, stoAxisS, stoAxisPt };   // (round 13: the rolling stomach, 12a4)
window.__st.dbg.braids = { SEC, BR_LB, BR_DZ };   // (round 11: the braid chains, for scratch checks)
 window.__st.dbg.gulh = { herMBase, gwShotTime, gulWavePose, gwpLive, GWP_PART, gulWave: (t) => gulWave(t), gulSqueezeAt: (t, m) => gulSqueezeAt(t, m), gulPush: (t) => gulPush(t), GULWAVE };   // (round 14 "her": the rolling gullet as her pose reads it)
window.__st.dbg.cull = { CULL, worldSealed, worldCullBegin, worldCullEnd, rtColor: () => rtColor };   // (round 11: tools/cull_check.js)
window.__st.dbg.gut = { gulWall, gulF, stoWall, stoHold: stoHoldAt, stoSeal: STO_SL, strands, GF, glandMesh, dripMesh, gutStuff, bones, pool, stoWallAt, GUT_REST, mist, throatRing, cardiaRing, mawLid, gutInView, GUL_R, slv: { SLV, SLV_SM, SLV_AX, slvMesh, slvShell, SLV_GH, SLV_SQ, slvSI0: () => SLV_SI0, slvHood, SLV_HOOD, GUL_XL, GK, SLV_SKIP, bodySD } };   // tools/gut_check.js, tools/sleeve_check.js
window.__st.dbg.tn = { tents, get t() { return tnT; } };   // (tools/tent_calm.js: the stomach's tentacles, read only)
window.__st.dbg.world = { logTop, LOG, LOG_R, LOG_HALF, RIM, PIT, vines, whipVine, lantern, machete, grabTooth, pitGroup, petals, teethRings, heaveRing, logMesh, ground, herCapsules, wearAt, T_HATOFF, T_PACKOFF,
  T_ALL: { T_END, T_BLACK, T_AFTER, T_WALK, T_GEAR, T_SEE, T_KNEEL, T_POKE, T_BURST, T_FLEE, T_WHIP, T_LOG, T_TRIP, T_PRONE, T_SLASH, T_WRIST, T_WAIST, T_EDGE, T_HANG, T_ANCHOR, T_POP, T_DEEP, T_HAUL, T_YANK, T_TOOTH, T_BITE, T_BITEHIT, T_LUNGE, T_POV, T_SNAP, T_IN } };   // tools/clip_all.js
$("b-cine").onclick = () => { setFree(false); };
$("b-sleeve").textContent = "Sleeve: " + (SLV_ON ? "on" : "off") + (GULWAVE ? " (classic gullet only)" : "");
$("b-sph").textContent = "Sphincters: " + (SPH_LOBES ? "lobes" : "classic");
$("b-sph").onclick = () => { try { localStorage.setItem("snaptrap-sph", SPH_LOBES ? "classic" : "lobes"); } catch (e) {} location.reload(); };
$("b-sph17").textContent = "Grip: " + SPH_MODE;   // (round 17, sph17: the purse-string sphincters, 07d; round 18, sph18: slam (default) / new (v40.1's purse) / classic)
$("b-sph17").onclick = () => { try { localStorage.setItem("snaptrap-sph17", SPH_MODE === "slam" ? "new" : SPH_MODE === "new" ? "classic" : "slam"); } catch (e) {} location.reload(); };
$("b-wave").textContent = "Wave: " + WAVE_MODE;
$("b-wave").onclick = () => { try { localStorage.setItem("snaptrap-wave", { deep: "lobes", lobes: "classic", classic: "deep" }[WAVE_MODE]); } catch (e) {} location.reload(); };
$("b-pulse").textContent = "Pulses: " + (PULSE_HIT ? "hit" : "steady");
$("b-pulse").onclick = () => { try { localStorage.setItem("snaptrap-pulse", PULSE_HIT ? "steady" : "hit"); } catch (e) {} location.reload(); };
$("b-walls").textContent = "Walls: " + (GPW.on ? "GPU" : GPW.req ? "CPU (no GPU: " + GPW.why + ")" : "CPU");
$("b-walls").onclick = () => { try { localStorage.setItem("snaptrap-walls", GPW.req ? "cpu" : "gpu"); } catch (e) {} location.reload(); };
$("b-stopace").textContent = "Stomach pace: " + (STO_PACE ? "slow" : "classic");
$("b-stopace").onclick = () => { try { localStorage.setItem("snaptrap-stopace", STO_PACE ? "classic" : "slow"); } catch (e) {} location.reload(); };
$("b-gulwave").textContent = "Gullet: " + (GULWAVE ? "waves" : "classic");
{ const GL_NEXT = { wet: "classic", classic: "lamp", lamp: "biolum", biolum: "gel", gel: "wet" };   // (round 15, 12d1: the gut's look)
  $("b-gutlook").textContent = "Gut look: " + GUTLOOK; $("b-gutlook").onclick = () => { try { localStorage.setItem("snaptrap-gutlook", GL_NEXT[GUTLOOK]); } catch (e) {} location.reload(); }; }
$("b-gulwave").onclick = () => { try { localStorage.setItem("snaptrap-gulwave", GULWAVE ? "classic" : "waves"); } catch (e) {} location.reload(); };   // (round 14: the rolling gullet, 12a5)
$("b-boldgul").textContent = "Gullet: " + GUL_MODE;
$("b-boldgul").onclick = () => { try { localStorage.setItem("snaptrap-bold-gul", GUL_MODE === "peri" ? "wrack" : GUL_MODE === "wrack" ? "bold" : GUL_MODE === "bold" ? "classic" : "peri"); } catch (e) {} location.reload(); };   // (round 16, b16g: the bold gullet; round 18, gul18: wrack (default) -> bold (v40.1) -> classic (v38.2) -> wrack)
$("b-gulsquash").textContent = "Squash: " + (GSQ_ON ? "on" : GULWAVE ? "off" : "off (classic)");
$("b-gulsquash").onclick = () => { try { localStorage.setItem("snaptrap-gulsquash", localStorage.getItem("snaptrap-gulsquash") === "off" ? "on" : "off"); } catch (e) {} location.reload(); };   // (round 14b: her squash under the rings, 12a6)
$("b-boldsto").textContent = "Stomach look: " + (BOLD_STO ? "bold" : "classic");
$("b-sprayers").textContent = "Sprayers: " + (SPRAY_ON ? "on" : "off");
$("b-sprayers").onclick = () => { try { localStorage.setItem("snaptrap-sprayers", SPRAY_ON ? "off" : "on"); } catch (e) {} location.reload(); };   // (round 18, 12dz)
{ const HV = ["mix", "everter", "sphincter", "split", "lamprey", "classic"]; $("b-spewhead").textContent = "Spewers: " + SPW_HEAD;   // (round 18c, 12dy / 12dz: cycles the heads)
  $("b-spewhead").onclick = () => { try { localStorage.setItem("snaptrap-spewhead", HV[(HV.indexOf(SPW_HEAD) + 1) % HV.length]); } catch (e) {} location.reload(); }; }
$("b-boldsto").onclick = () => { try { localStorage.setItem("snaptrap-bold-sto", BOLD_STO ? "classic" : "bold"); } catch (e) {} location.reload(); };   // (round 16, 12c / 12d2)
$("b-stowave").textContent = "Stomach: " + (STOWAVE ? "waves" : "classic");
$("b-stowave").onclick = () => { try { localStorage.setItem("snaptrap-stowave", STOWAVE ? "classic" : "waves"); } catch (e) {} location.reload(); };   // (round 13: the rolling stomach, 12a4)
$("b-gutsound").textContent = "Gut sound: " + AU.mode;   // (round 15: the gut's sound options, 03 GUTSND; live, no reload)
$("b-gutsound").onclick = () => { const m = GS_MODES[(GS_MODES.indexOf(AU.mode) + 1) % GS_MODES.length]; AU.setMode(m); GUTSND = m; try { localStorage.setItem("snaptrap-gutsound", m); } catch (e) {} $("b-gutsound").textContent = "Gut sound: " + m; toast("GUT SOUND: " + m.toUpperCase()); };
$("b-sleeve").onclick = () => { try { localStorage.setItem("snaptrap-sleeve", SLV_ON ? "off" : "on"); } catch (e) {} location.reload(); };
if (GULWAVE) $("b-sleeve").style.display = "none";
const TITLE_COLD = (() => { try { return localStorage.getItem("snaptrap-title") !== "classic"; } catch (e) { return true; } })();   // (round 16: the cold-open title, 00_page body.tcold)
document.body.classList.toggle("tcold", TITLE_COLD); $("b-title").textContent = "Title: " + (TITLE_COLD ? "cold" : "classic");
if (TITLE_COLD) { $("start").textContent = "PLAY"; $("t-director").textContent = "director's cut"; }
$("b-title").onclick = () => { try { localStorage.setItem("snaptrap-title", TITLE_COLD ? "classic" : "cold"); } catch (e) {} location.reload(); };   // (round 16: under "Gullet: waves" the sleeve is folded into the one wall, so its button means nothing there)
$("b-shots").textContent = "Shots: " + (SHOTS_MODE === "story" ? "storyboard" : "classic");
$("b-gutcut").textContent = "Cut: " + GUTCUT;   // (round 15: the edit of 19-70 s, 14_camera)
$("b-gutcut").onclick = () => { try { localStorage.setItem("snaptrap-gutcut", { tight: "longtake", longtake: "handheld", handheld: "classic", classic: "tight" }[GUTCUT]); } catch (e) {} location.reload(); };
$("b-bold-gulp").textContent = "Gulp: " + (BOLD_GULP ? "bold" : "classic");   // (round 16 "b16t": the swallow 17.6-25.5 s, 10_pose / 14_camera boldGulp)
$("b-bold-gulp").onclick = () => { try { localStorage.setItem("snaptrap-bold-gulp", BOLD_GULP ? "classic" : "bold"); } catch (e) {} location.reload(); };
$("b-vines").textContent = "Feelers: " + (VINES_BOLD ? "bold" : "classic");   // (round 17 "t17v": the opening feelers 9-18.75 s, 13a_vines_bold)
$("b-vines").onclick = () => { try { localStorage.setItem("snaptrap-vines", VINES_BOLD ? "classic" : "bold"); } catch (e) {} location.reload(); };
$("b-face").textContent = "Face: " + (FACE17 ? "new" : "classic");   // (round 17 "f17": her ears, face and teeth, 08b / 08e / 11c)
$("b-face").onclick = () => { try { localStorage.setItem("snaptrap-face", FACE17 ? "classic" : "new"); } catch (e) {} location.reload(); };
$("b-shots").onclick = () => { try { localStorage.setItem("snaptrap-shots", SHOTS_MODE === "story" ? "classic" : "story"); } catch (e) {} location.reload(); };
$("b-xray").textContent = "X-ray: " + XR.mode;
$("b-xray").onclick = () => xrSet(XR_MODES[(XR_MODES.indexOf(XR.mode) + 1) % 3]);   // live (round 10)
$("b-xrshots").textContent = "Shot X-rays: " + (XRAY_ON ? "on" : "off");
$("b-xrshots").onclick = () => { try { localStorage.setItem("snaptrap-xray", XRAY_ON ? "off" : "on"); } catch (e) {} location.reload(); };
$("b-follow").onclick = () => { if (S.cam !== "free") setFree(true); setFollow(!orbit.follow); if (!playing && t < endT()) togglePlay(); };
/* prewarm: a material is compiled, and a mesh's buffers and textures uploaded, the first time it is drawn, so whatever first came into view
   mid-film (the gut's walls at the snap, the rag, the pool) stalled that frame (tools/frame_profile.js: ~100 ms at T_SNAP + 0.05). Shortly
   after load the whole scene is drawn once into a tiny target, everything shown and unculled for the call and put back (not the lights:
   their count is part of every program), her meshes with and without received shadows */
setTimeout(() => { try {
  const hid = [], cul = []; scene.traverse((o) => { if (!o.visible && !o.isLight) { hid.push(o); o.visible = true; } if (o.frustumCulled) { cul.push(o); o.frustumCulled = false; } });
  const rs = R.meshes.map((m) => m.receiveShadow), rt = new THREE.WebGLRenderTarget(8, 8), prev = renderer.getRenderTarget();
  for (const on of [true, false]) { R.meshes.forEach((m) => { m.receiveShadow = on && m.userData.recv; }); renderer.compile(scene, cam); renderer.setRenderTarget(rt); renderer.render(scene, cam); }
  renderer.setRenderTarget(prev); rt.dispose();
  R.meshes.forEach((m, i) => { m.receiveShadow = rs[i]; }); for (const o of hid) o.visible = false; for (const o of cul) o.frustumCulled = true;
} catch (e) { console.warn("prewarm", e); } }, 600);
