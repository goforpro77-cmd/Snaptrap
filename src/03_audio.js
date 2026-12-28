/* ---------- procedural audio: everything is synthesized, nothing is loaded ---------- */
/* the creature's heart: a slow, wet lub-dub under everything once it has her (pure in scene time, seek-safe: the phase is the integral of the
   rate, tabulated once). Rate: ~46 bpm while it hunts, quickening down the gullet (58 by the slam), 66 in the stomach fight, 74 as it
   clenches, then slowing to 40 once she is still. beastBeat(t) -> { ph (beats since 0), q (0..1 in this beat), pulse (0..1 swell on the
   lub, a smaller one on the dub) }: 17_game drives the beds, the veins' glow and the lamp's dip with it. */
const SND20 = (() => { try { return localStorage.getItem("snaptrap-snd20") !== "off"; } catch (e) { return true; } })();
/* (snd20) tsto(T, d) with d < 0 can land before an inserted beat (the stomach clock barely moves in one): then T + d, scene seconds */
const tstoA = (T, d) => { const x = tsto(T, d); return SND20 && d < 0 && (T - x) - (evK(T) - evK(x)) > 1 ? T + d : x; };
const BEAST_DT = 0.01, BEAST_PH = (() => { const n = Math.ceil((T_END + 20) / BEAST_DT), a = new Float32Array(n + 1); let ph = 0;
  for (let i = 0; i <= n; i++) { a[i] = ph; const t = i * BEAST_DT, bpm = 46 + 12 * sm(T_GULP, T_SLAM, t) + 8 * sm(T_FALL, T_POUND, t) + 8 * sm(tstoA(T_CLENCH, -0.5), tsto(T_CLENCH, 1), t) - 34 * sm(T_STILL, T_BLACK + 1, t); ph += bpm / 60 * BEAST_DT; }
  return a; })();
function beastBeat(t) { const x = clamp(t, 0, T_END + 19.9) / BEAST_DT, i = Math.floor(x), ph = BEAST_PH[i] + (BEAST_PH[i + 1] - BEAST_PH[i]) * (x - i), q = ph - Math.floor(ph);
  const lub = Math.exp(-q * 9) * sm(0, 0.03, q), dub = 0.6 * Math.exp(-Math.max(0, q - 0.3) * 10) * sm(0.28, 0.32, q);
  return { ph, q, pulse: clamp(lub + dub, 0, 1) }; }
/* ---------- round 15 (pol15a): the gut's sound, 19-70 s ----------
   GUTSND: localStorage `snaptrap-gutsound`, page button "Gut sound" (live, no reload): the sound of the swallow and the stomach.
     full     (default) the polished mix: every ring of the rolling gullet / stomach (12a5 gulWave, 12a4 stoWave) is heard as it gathers on
              her (a wet creak and her breath catching), rolls over her middle (the wring: a pressure push, squelches, mucus squeaks) and lets
              go (a sucking unstick and her gasp in the slack); her breath is held while a ring is on her; the creature's heart is deeper and
              rises and dulls as it clamps; a body drone with a blood-rush that pumps with that heart; wet tissue crackle under the rings;
              the acid's fizz is a bed of bubble pops and bloops; the crush, the spit-back and the finale clamp are layered; a muffled
              silence falls from T_STILL and the last heartbeat lands in the dark at T_BLACK. A limiter and a soft clip keep the peaks
              under -1 dBFS.
     dread    the sparse mix: the beds almost silent in the slack and swelling only under the rings; the heart and the drone forward; the
              wet detail and the scrabbles thinned; long held silences. Restraint: the listener fills the dark.
     heavy    the body-horror mix: everything wetter and closer: denser crackle, extra squelch and sinew-creak layers on every ring, a
              constant peristaltic slurp, a bigger gush.
     synth    the 80s score mix: the analog score (03's VHS synth bed) runs through the whole gut whatever the style, with a bass pulse
              locked to the creature's heartbeat (two notes a beat) and a chord stab on every ring's pass; the effects pulled back.
     classic  v36's sound exactly (no new layers, no limiter).
   gsHer(t) / gsHold(t): pure in scene time (tables built once): how hard a ring is on her (0..1) and how held her breath is (0..1). gsCues():
   the ring cues (onset, pass, release, catch, gasp) and the stomach's big beats, from the same pure timelines; 17_game adds them to CUES. */
/* ---------- round 20 (snd20): localStorage `snaptrap-snd20` = "on" (default) | "off" (v40.90's sound path exactly) ----------
   On: (1) cues are scheduled ahead on the audio clock (17_game fireCues: each lands at its own scene time whatever the frame rate; they were
   all fired on the frame that crossed them, so at a phone's 5-15 fps they clumped and flammed); (2) every one-shot plays through a voice
   bus that is cut on a seek and on pause (AU.cut: tails up to 3 s rang on over the new scene); (3) paused, and with the film over, the mix
   drops to a quiet bed (the pit drone jumped x3 on pause); (4) the phone: the context is suspended while the tab is hidden and resumed on
   return and on any touch (iOS leaves it "interrupted"), the audio session is "playback" so the ringer switch does not mute it. */
/* (snd20, the phone's CPU) localStorage `snaptrap-snd-lite` = "auto" (default: light on a touch device) | "on" | "off". Light: the body's tail is
   0.7 s mono (1.6 s stereo: the convolver is the graph's dearest node), the scheduled textures are thinner and a little louder (crackle x0.5,
   pops capped at 14 a second, bloops x0.6), centred one-shots skip their panner, and past 36 voices alive the quiet ones are not started.
   Full (and snd20 at all): pops capped at 32 a second (55), the quiet ones dropped past 80 voices */
const SND_LITE = SND20 && (() => { let v = "auto"; try { v = localStorage.getItem("snaptrap-snd-lite") || "auto"; } catch (e) {} if (v === "on") return true; if (v === "off") return false; if (typeof PHONE !== "undefined" && PHONE.on) return true;   /* (the phone mode of 01_core carries it too) */
  try { return matchMedia("(pointer: coarse)").matches || (navigator.maxTouchPoints || 0) > 1; } catch (e) { return false; } })();
const GS_MODES = ["full", "dread", "heavy", "synth", "classic"];
let GUTSND = (() => { try { const v = localStorage.getItem("snaptrap-gutsound"); return GS_MODES.includes(v) ? v : "full"; } catch (e) { return "full"; } })();
/* the mix of each option: buses and layers (1 = full) */
const GS_MIX = {
  full:  { sfx: 1,    her: 1,    ring: 1,    wet: 1,   drone: 1,    heart: 1,    acid: 1,   synth: 0, thin: 0,    dread: 0, heavy: 0 },
  dread: { sfx: 0.45, her: 0.75, ring: 0.5,  wet: 0.3, drone: 1.35, heart: 1.5,  acid: 0.6, synth: 0, thin: 0.75, dread: 1, heavy: 0 },
  heavy: { sfx: 1.05, her: 1,    ring: 1.35, wet: 2.4, drone: 1,    heart: 1.1,  acid: 1.6, synth: 0, thin: 0,    dread: 0, heavy: 1 },
  synth: { sfx: 0.7,  her: 0.8,  ring: 0.7,  wet: 0.5, drone: 0.45, heart: 0.75, acid: 0.7, synth: 1, thin: 0.25, dread: 0, heavy: 0 },
};
/* the pure tables: q (the squeeze of a ring on her: the rolling gullet's rings at her head, hips and knees; the stomach's rings across her
   body's span on its axis, the crush, the clamp) and h (the squeeze on her chest: her breath held; the choke's hold, the slam), 50 Hz from
   T_IN to T_BONES */
const GSQA = { dt: 0.02, t0: 0, n: 0, q: null, h: null };
function gsTab() {
  if (GSQA.q) return GSQA;
  const t0 = T_IN, t1 = T_BONES + 0.5, n = Math.ceil((t1 - t0) / GSQA.dt) + 1, q = new Float32Array(n), h = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = t0 + i * GSQA.dt; let a = 0, b = 0;
    if (t > T_GULP && t < T_FALL) {
      if (GULWAVE) { const mh = gwM(t); a = Math.max(gulSqueezeAt(t, mh), 0.8 * gulSqueezeAt(t, mh - 0.45), 0.8 * gulSqueezeAt(t, mh + 0.35)); b = gulSqueezeAt(t, mh - 0.22); }
      else b = a = 0.85 * gulSq(t);
      b = Math.max(b, chokeSt(t), slamSt(t)); }
    else if (t >= T_SPLASH && t < T_BLACK && STOWAVE) { const W = stoWave(t); for (const s of [0.4, 0.55, 0.7, 0.85]) a = Math.max(a, stwSqueezeS(W, s)); b = stwSqueezeS(W, 0.78); }
    q[i] = Math.min(1, a); h[i] = Math.min(1, b); }
  GSQA.t0 = t0; GSQA.n = n; GSQA.q = q; GSQA.h = h; return GSQA;
}
const gsLook = (A, t) => { const G = gsTab(), x = (t - G.t0) / G.dt; if (x <= 0 || x >= G.n - 1) return 0; const i = Math.floor(x); return A[i] + (A[i + 1] - A[i]) * (x - i); };
const gsHer = (t) => gsLook(gsTab().q, t), gsHold = (t) => sst((gsLook(gsTab().h, t) - 0.35) / 0.3);
/* the ring cues: [scene time, fx, strength, where]. The gullet's rings (12a5: one on every other pump mark, plus the shove's and the slip's)
   roll from her head to her feet: gathering on her head (onset), on her hips at its pump's surge (pass), leaving her feet (release); a gasp
   in the slack after it unless another ring is already on her or one of her own cues (INT_CUES) is near. The stomach's rings (12a4) cross
   her body's span on the axis (s 0.3 .. 0.97); the drive ring's crush and spit-back, the finale clamp, the stillness and the dark. */
/* round 18 r6 (peri): each wave's [lands on her head, on her hips (PERI_TC), leaves her feet, strength]: from the squeeze itself (12a5 gulSqueezeAt
   at her head and feet, pure), so the sound follows the crush. Memoised */
let _periCue = null;
function periCueT() {
  if (_periCue) return _periCue; _periCue = [];
  for (const tc of PERI_TC) { const at = (t, d) => gulSqueezeAt(t, gwM(t) + d); let tOn = -1, tOff = -1;
    for (let t = tc - 3; t < tc; t += 0.01) if (at(t, GWP_PART.hd) > 0.5) { tOn = t; break; }
    let was = false; for (let t = tc; t < tc + 3.5; t += 0.01) { const q = at(t, GWP_PART.ft); if (q > 0.5) was = true; else if (was && q < 0.3) { tOff = t; break; } }
    if (tOff < 0) for (let t = tc; t < tc + 3; t += 0.01) if (at(t, 0) < 0.3) { tOff = t; break; }   // (the last: still on her hips as she goes into the cardia)
    if (tOn < 0 || tOff < 0 || tOn < T_THROAT + 0.3 || tOff > T_FALL - 0.05) continue; _periCue.push([tOn, tc, tOff, 0.75 + 0.25 * at(tc, 0)]); }
  return _periCue;
}
function gsCues(herCueTimes = []) {
  const C = [], near = (t, d) => herCueTimes.some((c) => Math.abs(c - t) < d);
  const ring = (a, b, c, g) => { if (g < 0.2) return; C.push([a, "g_ron", g, "her"], [b, "g_rpass", g, "her"], [c, "g_roff", g, "her"]); };
  // her breath: it catches as the squeeze takes her chest (gsHold rising through 0.5) and she gasps when it lets go after a hold of 0.4 s
  // or more (falling through 0.35), unless one of her own cues is near; not in the dark, and not under the acid (T_SUB on)
  // (a long hold and a long slack after it: a full gasp; a short slack: a shallow snatched breath)
  { let up = -1; const ups = [], downs = [];
    for (let t = T_GULP; t < Math.min(T_SUB, T_BLACK); t += 0.01) { const h0 = gsHold(t), h1 = gsHold(t + 0.01);
      if (h0 < 0.5 && h1 >= 0.5) { up = t; ups.push(t); }
      if (h0 >= 0.35 && h1 < 0.35 && up >= 0 && t - up > 0.4) { downs.push([t, t - up]); up = -1; } }
    for (const t of ups) if (!near(t, 0.3)) C.push([t, "g_catch", 0.8, "her"]);
    for (const [t, held] of downs) { const nx = ups.find((u) => u > t), slack = nx === undefined ? 9 : nx - t; if (near(t + 0.05, 0.4)) continue;
      C.push([t + 0.05, "g_gasp", clamp(0.25 + 0.22 * held + 0.3 * Math.min(1, slack / 1.2), 0.3, 1), "her"]); } }
  if (GULWAVE && GUL_PERI) for (const [tOn, tc, tOff, g] of periCueT()) ring(tOn, tc, tOff, g);   // (round 18 r6, peri: each wave as it lands on her head, crosses her hips, leaves her feet)
  else if (GULWAVE) {
    const M = PUMP_MARKS, put = (tc, D, str) => { const a = tc - D * GULW_BACK / (GULW_BACK + GULW_FWD), u2t = (u) => a + u * D;   // (12a5 gulwPut: the ring at her - GULW_BACK + u (GULW_BACK + GULW_FWD))
        const on = gulwOn(tc) * (1 - slamSt(tc)), tOn = u2t(0.27), tOff = u2t(0.78);
        if (tOn < T_THROAT + 0.3 || tOff > T_FALL - 0.05) return; ring(tOn, tc, tOff, str * on); };
    for (let i = 0; i < M.length; i += 2) { if (M[i] < T_GULP || M[i] > T_FALL) continue; const P = i + 1 < M.length ? M[i + 1] - M[i] : M[i] - M[i - 1];
      put(M[i] + 0.6 * P, GULW_LIFE * (0.88 + 0.24 * gulwHash(i, 2)), 0.7 + 0.3 * gulwHash(i, 1)); }
    for (const [tc, str] of GULW_XR) put(tc, GULW_LIFE * 0.9, str);
  }
  if (STOWAVE) {
    STOW_RINGS.forEach((R, k) => { const [a, b] = SND20 ? _swT[k] : _swT[k].map(evI), sAt = (t) => { const u = (t - a) / (b - a); return lerp(STOW_S0, STOW_S1, 0.6 * u + 0.4 * u * u * (3 - 2 * u)); };
      // (snd20: a ring that straddles an insert (the drive ring, round the two added beats) is walked on the wave's own clock (evK), each
      //  crossing then put back on the scene's (evI): its onset fired in the middle of the pool-creature beat, 23 s before the ring)
      const cross0 = (s) => { for (let t = a; t < b; t += 0.01) if (sAt(t) >= s) return t; return b; }, cross = SND20 ? (s) => evI(cross0(s)) : cross0;
      if (R[6] > 0) { C.push([Math.min(cross(0.3), tsto(T_CLENCH, STOW_CR[0])), "g_ron", R[4], "her"]); return; }
      ring(cross(0.3), cross(0.62), cross(0.97), R[4]); });
    C.push([tsto(T_CLENCH, STOW_CR[1]) - 0.02, "g_crush", 1, "her"], [tsto(T_CLENCH, STOW_RE[0]), "g_gush", 1, "sto"], [tsto(T_FLOOD, 0.35), "g_clamp", 1, "sto"]);
  }
  C.push([T_STILL, "g_still", 1, "sto"], [T_BLACK + 0.32, "g_black", 1, "sto"]);
  return C;
}
/* the gain of one of v36's cues in the gut (T_IN .. T_BONES) under an option: her voice by `her`, the rings' groans and clamps by `ring`,
   the small wet detail thinned by `thin` (a fixed hash of its time, so the same ones drop every play); other effects by `sfx`.
   Outside the gut, and under classic, every cue is as it was. */
const GS_RINGFX = new Set(["clamp", "peristalsis", "groan", "ringroll", "crush", "creak", "squelch", "clench", "pound"]), GS_THINFX = new Set(["drip", "scrabble", "gurgle", "seep", "drag", "slither", "bubbles"]);
function gsCueGain(mode, ct, name, where) {
  if (mode === "classic" || name.startsWith("g_") || ct < T_IN - 0.3 || ct > T_BONES) return 1;
  const X = GS_MIX[mode]; if (where === "her" || name === "cry" || name === "gasp") return X.her;
  if (GS_RINGFX.has(name)) return X.ring * (GULWAVE && ct < T_FALL && (name === "clamp" || name === "groan") ? 0.6 : 1);   // (the rolling rings carry the gullet's beat now: the per-pump bites sit under them)
  if (GS_THINFX.has(name)) return hash(Math.floor(ct * 97), 151) < X.thin ? 0 : X.sfx;
  return X.sfx;
}
/* round 15 (pol15a): AU is built by makeAU(opt) so the very same graph can run on an OfflineAudioContext (tools/audio_render.js renders a
   recorded play-through to WAV): opt.ctx (a context to use instead of a new AudioContext), opt.mode (the gut-sound option, GUTSND below).
   Noise and the body's tail come from a seeded generator, so two renders of one recording are the same. AU.rec (an array, or null): while
   set, every update() and firePan() is logged with its real-time stamp (tools/audio_render.js records a play-through this way). */
function makeAU(opt = {}) {
  let ctx = null, master = null, bus = {}, amb = null, heart = null, started = false, muf = null, breath = null, panicS = 0, score = null, PAN = 0, stun = null, rev = null, beastLast = -1;
  let mode = opt.mode || GUTSND, CUEG = 1, OUTB = null, recT = 0; let DEST = null, TAP = null, vbus = null, vear = null, hbus = null, vduck = null, bbus = null, stunD = null, stunW = null, pauseS = 0, CUEW = 0; const gs = { q: 0, hold: 0, nWet: 0, nPop: 0, nBlp: 0, bassLast: -1 };
  const now = () => ctx.currentTime;
  let seed = 0x2f6b9d13; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  function noiseBuf(sec = 2) { const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; return b; }
  let NB = null;
  function start() {
    if (started) return; started = true;
    if (SND20 && !opt.ctx) { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {} }   // (iOS 17+: the ringer switch no longer mutes the film)
    try { ctx = opt.ctx || new (window.AudioContext || window.webkitAudioContext)(SND20 ? { latencyHint: "balanced" } : undefined); } catch (e) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e2) { return; } }
    if (SND20 && !opt.ctx) { resume(); }
    NB = noiseBuf(3);
    DEST = ctx.destination;
    if (opt.tap) {   // (r20 snd, tools/audio_probe.js: a 4-channel offline render: 0,1 what is heard; 2,3 the mix as it enters the limiter)
      const d = ctx.destination; d.channelCount = 4; d.channelCountMode = "explicit"; d.channelInterpretation = "discrete"; const mg = ctx.createChannelMerger(4); mg.connect(d);
      const two = (i) => { const g = ctx.createGain(); g.channelCount = 2; g.channelCountMode = "explicit"; const sp = ctx.createChannelSplitter(2); g.connect(sp); sp.connect(mg, 0, i); sp.connect(mg, 1, i + 1); return g; };
      DEST = two(0); TAP = two(2); }
    master = ctx.createGain(); master.gain.value = S.sound ? S.vol : 0; master.connect(DEST);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; gs.comp = comp;
    muf = ctx.createBiquadFilter(); muf.type = "lowpass"; muf.frequency.value = 18000; muf.Q.value = 0.5;   // everything goes dull when she goes under
    stun = ctx.createBiquadFilter(); stun.type = "lowpass"; stun.frequency.value = 20000; stun.Q.value = 0.7; comp.connect(stun); stun.connect(muf); muf.connect(master);
    if (SND20) {   // (snd20: the slam swept this one biquad 20 kHz > 240 Hz in 40 ms under a full mix; now a crossfade to a fixed 240 Hz low-pass: no coefficient sweep)
      comp.disconnect(); stunD = ctx.createGain(); stunW = ctx.createGain(); stunW.gain.value = 0; const sl = ctx.createBiquadFilter(); sl.type = "lowpass"; sl.frequency.value = 240; sl.Q.value = 0.7;
      comp.connect(stunD); stunD.connect(muf); comp.connect(sl); sl.connect(stunW); stunW.connect(muf); }   // the slam: her ears shut for a moment
    bus.sfx = ctx.createGain(); bus.sfx.connect(comp);
    bus.ear = ctx.createGain(); bus.ear.connect(master);   // the ringing in her ears: past the muffle and the stun, it is inside her head
    if (SND20) newVoices();
    // inside the creature: a short, boomy body (a dark generated tail) on the effects and the beds, sent by update()'s `inside`
    { const n = Math.floor(ctx.sampleRate * (SND_LITE ? 0.7 : 1.6)), ir = ctx.createBuffer(SND_LITE ? 1 : 2, n, ctx.sampleRate);
      for (let c = 0; c < ir.numberOfChannels; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const u = i / n; lp += 0.06 * ((rnd() * 2 - 1) - lp); d[i] = lp * 3.2 * Math.pow(1 - u, 2.6) * (i < 90 ? i / 90 : 1); } }
      const cv = ctx.createConvolver(); cv.buffer = ir; const send = ctx.createGain(); send.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700; lp.Q.value = 0.9;
      const ret = ctx.createGain(); ret.gain.value = SND_LITE ? 2.1 : 1.4; if (SND20) { const rh = ctx.createBiquadFilter(); rh.type = "highpass"; rh.frequency.value = 95; rh.Q.value = 0.6; send.connect(rh); rh.connect(cv); } else send.connect(cv);   /* (snd20 mix: the body's tail no longer takes the sub: every heart and groan piled up in it) */
      cv.connect(lp); lp.connect(ret); ret.connect(comp); rev = { send }; }
    bus.sfx.connect(rev.send);
    bus.amb = ctx.createGain(); bus.amb.gain.value = 0.5; bus.amb.connect(comp); bus.amb.connect(rev.send);
    // ambience: wind (brown-ish noise, slow LFO), crickets (resonant chirps), pit drone (sub)
    const wind = ctx.createBufferSource(); wind.buffer = NB; wind.loop = true;
    const wf = ctx.createBiquadFilter(); wf.type = "lowpass"; wf.frequency.value = 320; wf.Q.value = 0.6;
    const wg = ctx.createGain(); wg.gain.value = 0.09; wind.connect(wf); wf.connect(wg); wg.connect(bus.amb); wind.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; const lg = ctx.createGain(); lg.gain.value = 140; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    const cr = ctx.createBufferSource(); cr.buffer = NB; cr.loop = true; cr.playbackRate.value = 1.3;
    const cf = ctx.createBiquadFilter(); cf.type = "bandpass"; cf.frequency.value = 4200; cf.Q.value = 18;
    const cg = ctx.createGain(); cg.gain.value = 0.0; cr.connect(cf); cf.connect(cg); cg.connect(bus.amb); cr.start();
    const clfo = ctx.createOscillator(); clfo.type = "square"; clfo.frequency.value = 23; const clg = ctx.createGain(); clg.gain.value = 0.02; clfo.connect(clg); clg.connect(cg.gain); clfo.start();
    const drone = ctx.createOscillator(); drone.type = "sawtooth"; drone.frequency.value = 38; const df = ctx.createBiquadFilter(); df.type = "lowpass"; df.frequency.value = 90;
    const dg = ctx.createGain(); dg.gain.value = 0; drone.connect(df); df.connect(dg); dg.connect(bus.amb); drone.start();
    const hb = ctx.createGain(); hb.gain.value = 0; hb.connect(bus.amb);
    // the stomach's beds: a wet low churn that swells with each crushing wave, the acid's hiss, a slow rising tension tone
    const loopN = (rate, type, f, q) => { const n = ctx.createBufferSource(); n.buffer = NB; n.loop = true; n.playbackRate.value = rate; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; n.connect(fl); fl.connect(g); g.connect(bus.amb); n.start(); return { fl, g }; };
    const churn = loopN(0.35, "lowpass", 210, 2.5), wet = loopN(0.6, "bandpass", 520, 5), hiss = loopN(1.7, "highpass", 3600, 0.4), fizz = loopN(1.1, "bandpass", 2300, 7);
    const flfo = ctx.createOscillator(); flfo.frequency.value = 11; const flg = ctx.createGain(); flg.gain.value = 900; flfo.connect(flg); flg.connect(fizz.fl.frequency); flfo.start();   // the fizz crackles
    const tn1 = ctx.createOscillator(), tn2 = ctx.createOscillator(), tf = ctx.createBiquadFilter(), tg = ctx.createGain(); tn1.type = tn2.type = "sawtooth"; tn1.frequency.value = 55; tn2.frequency.value = 82.9; tf.type = "lowpass"; tf.frequency.value = 170; tg.gain.value = 0;
    tn1.connect(tf); tn2.connect(tf); tf.connect(tg); tg.connect(bus.amb); tn1.start(); tn2.start();
    // her breath: one noise source through a formant that opens on the in-breath; update() works the bellows
    const br = loopN(1, "bandpass", 1200, 1.4), br2 = ctx.createBiquadFilter(); br2.type = "highpass"; br2.frequency.value = 500; br.g.disconnect(); br.g.connect(br2); br2.connect(bus.amb);
    breath = { fl: br.fl, g: br.g, ph: 0 };
    // round 10: the peak of the clench: the muscle groans and creaks with strain: a low saw growl and a narrow creak, both shuddering at
    // the wall's tremor rate (update's strain 0..1, strainHz)
    const gr = ctx.createOscillator(), grf = ctx.createBiquadFilter(), grg = ctx.createGain(); gr.type = "sawtooth"; gr.frequency.value = 33; grf.type = "lowpass"; grf.frequency.value = 140; grf.Q.value = 3; grg.gain.value = 0;
    gr.connect(grf); grf.connect(grg); grg.connect(bus.amb); gr.start();
    const crk = loopN(0.22, "bandpass", 380, 9), trLfo = ctx.createOscillator(), trG = ctx.createGain(); trLfo.frequency.value = 9; trG.gain.value = 0; trLfo.connect(trG); trG.connect(grg.gain); trLfo.start();
    const trG2 = ctx.createGain(); trG2.gain.value = 0; trLfo.connect(trG2); trG2.connect(crk.g.gain);
    amb = { cg, dg, wg, churn, wet, hiss, fizz, tn1, tn2, tg, gr, grg, crk, trLfo, trG, trG2 }; heart = { g: hb, last: -1, ph: 0 };
    // round 15 (pol15a): the gut-sound layers (silent under classic). The output: muffle -> duck (the silence beat) -> master -> limiter ->
    // soft clip -> out (classic: master -> out, as v36; the duck held at 1). A body drone (three low partials beating slowly) and a blood-rush (dark noise) that swells
    // on each of the creature's heartbeats; her held breath's strain (a trembling throat hum through her muffle); the heavy option's slurp
    gs.duck = ctx.createGain(); muf.disconnect(); muf.connect(gs.duck); gs.duck.connect(master); gs.late = ctx.createGain(); gs.late.connect(master);
    gs.lim = ctx.createDynamicsCompressor(); gs.lim.threshold.value = -6; gs.lim.knee.value = 0; gs.lim.ratio.value = 20; gs.lim.attack.value = 0.001; gs.lim.release.value = 0.12;
    gs.pre = ctx.createGain(); gs.pre.gain.value = 0.9; gs.clip = ctx.createWaveShaper();
    { const c = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.19 * Math.tanh((a - 0.7) / 0.19)); } gs.clip.curve = c; }   // linear to 0.7, then eased to <= 0.89 (-1 dBFS)
    gs.hp = ctx.createBiquadFilter(); gs.hp.type = "highpass"; gs.hp.frequency.value = 32; gs.hp.Q.value = 0.6; gs.pre.connect(gs.hp); gs.sum = gs.hp;
    if (SND20) {   // (snd20 mix) most of the film's energy sat under 100 Hz (the drone, the hearts, the groans): a phone plays none of it, yet it drove the limiter.
      // The rumble is cut at 45 Hz and shelved down 4 dB under 80; a "body" layer makes the lows audible on a small speaker: what is under 150 Hz,
      // rectified (even harmonics: 2f, 4f, 6f ...), kept to 200-900 Hz, mixed under. The limiter takes their sum
      gs.pre.gain.value = SND_LITE ? 0.9 : 1; gs.hp.frequency.value = 45; gs.hp.Q.value = 0.7;   // (the light load a little under: its short mono reverb sums hotter)
      const sh = ctx.createBiquadFilter(); sh.type = "lowshelf"; sh.frequency.value = 80; sh.gain.value = -4; gs.sum = ctx.createGain(); gs.hp.connect(sh); sh.connect(gs.sum);
      const xl = ctx.createBiquadFilter(); xl.type = "lowpass"; xl.frequency.value = 150; xl.Q.value = 0.6; const xd = ctx.createGain(); xd.gain.value = 3; const xs = ctx.createWaveShaper(); { const c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; c[i] = Math.tanh(1.6 * Math.sqrt(x * x + 2e-4)) - 0.0226; } xs.curve = c; }
      const xh = ctx.createBiquadFilter(); xh.type = "highpass"; xh.frequency.value = 200; xh.Q.value = 0.6; const xb = ctx.createBiquadFilter(); xb.type = "lowpass"; xb.frequency.value = 900; xb.Q.value = 0.5; gs.body = ctx.createGain(); gs.body.gain.value = 0.36;
      gs.hp.connect(xl); xl.connect(xd); xd.connect(xs); xs.connect(xh); xh.connect(xb); xb.connect(gs.body); gs.body.connect(gs.sum); }
    gs.sum.connect(gs.lim); gs.lim.connect(gs.clip);   // (rumble under 32 Hz only ate the headroom)
    gs.clip.connect(DEST); if (TAP) gs.sum.connect(TAP);
    gs.route = (on) => { try { master.disconnect(); } catch (e) {} master.connect(on ? gs.pre : DEST); if (TAP && !on) master.connect(TAP); };
    gs.route(mode !== "classic");
    for (const k of opt.mute || []) if (bus[k]) bus[k].gain.value = 0, bus[k].gain.setValueAtTime(0, 0), (bus[k].gain.setTargetAtTime = () => {});   // (tools: --mute sfx|amb, a render of one bus alone)
    gs.dr = ctx.createGain(); gs.dr.gain.value = 0; gs.dr.connect(bus.amb);
    for (const [f, g] of [[29.1, 0.5], [43.6, 0.3], [43.75, 0.3], [58.4, 0.14], [87.1, 0.05]]) { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = g; o.connect(og); og.connect(gs.dr); o.start(); }
    gs.rush = loopN(0.31, "lowpass", 105, 0.9); gs.rush.g.disconnect(); gs.rush.g.connect(bus.amb);
    gs.slurp = loopN(0.45, "bandpass", 320, 3.5); const slfo2 = ctx.createOscillator(); slfo2.frequency.value = 0.6; const slg2 = ctx.createGain(); slg2.gain.value = 180; slfo2.connect(slg2); slg2.connect(gs.slurp.fl.frequency); slfo2.start();
    { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = 158; const vb = ctx.createOscillator(); vb.frequency.value = 6.3; const vg = ctx.createGain(); vg.gain.value = 5; vb.connect(vg); vg.connect(o.frequency); vb.start();
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; const g = ctx.createGain(); g.gain.value = 0; const trm = ctx.createGain(); trm.gain.value = 0;
      const tl = ctx.createOscillator(); tl.frequency.value = 5.1; tl.connect(trm); trm.connect(g.gain); tl.start();
      for (const [ff, q, a] of [[520, 6, 1], [1250, 8, 0.4]]) { const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = ff; b.Q.value = q; const bg = ctx.createGain(); bg.gain.value = a; o.connect(b); b.connect(bg); bg.connect(lp); }
      lp.connect(g); g.connect(bus.amb); o.start(); gs.strain = { g, trm }; }
    // the score (the VHS '80s style only: update() gets score = 0 otherwise): an analog-synth bed mixed under everything. A detuned saw
    // drone on D with a square sub, through a slowly swept resonant low-pass that opens with the danger; over it a 16th-note arpeggio
    // (D minor, B-flat, C) that comes in, brightens and quickens as she gets into trouble, with a tape-ish echo
    const sf = ctx.createBiquadFilter(); sf.type = "lowpass"; sf.frequency.value = 160; sf.Q.value = 5; const sg = ctx.createGain(); sg.gain.value = 0; sf.connect(sg); sg.connect(bus.amb);
    for (const [f, type, g] of [[73.42, "sawtooth", 0.5], [73.42 * 1.0067, "sawtooth", 0.5], [36.71, "square", 0.35], [110.0 * 0.997, "sawtooth", 0.22]]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const og = ctx.createGain(); og.gain.value = g; o.connect(og); og.connect(sf); o.start(); }
    const slfo = ctx.createOscillator(); slfo.frequency.value = 0.07; const slg = ctx.createGain(); slg.gain.value = 60; slfo.connect(slg); slg.connect(sf.frequency); slfo.start();
    const af = ctx.createBiquadFilter(); af.type = "lowpass"; af.frequency.value = 900; af.Q.value = 7; const ag = ctx.createGain(); ag.gain.value = 1; af.connect(ag); ag.connect(bus.amb);
    const dl = ctx.createDelay(1); dl.delayTime.value = 0.36; const fb = ctx.createGain(); fb.gain.value = 0.34; const dlf = ctx.createBiquadFilter(); dlf.type = "lowpass"; dlf.frequency.value = 1400; const wetg = ctx.createGain(); wetg.gain.value = 0.4;
    ag.connect(dl); dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(wetg); wetg.connect(bus.amb);
    score = { sf, sg, af, next: 0, step: 0, lv: 0 };
  }
  /* (snd20, the phone) resume(): from any touch or key and when the tab comes back: iOS leaves the context "suspended" or "interrupted" after a
     tab switch, a lock or a call, and only a gesture may resume it. hide(on): the tab hidden: the context is suspended (the beds droned on behind
     the other tab, and cost battery); shown: resumed, the voices cut (what was mid-flight would finish over a later frame) */
  function resume() { if (!ctx || !ctx.resume || !S.sound || document.hidden) return; if (ctx.state !== "running") { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } }
  function hide(on) { if (!ctx || !ctx.suspend) return; try { if (on) { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } else { cut(); resume(); } } catch (e) {} }
  const ARP = [146.83, 220, 293.66, 220, 174.61, 220, 261.63, 220, 146.83, 220, 293.66, 349.23, 293.66, 220, 174.61, 220,
               116.54, 174.61, 233.08, 174.61, 146.83, 174.61, 233.08, 293.66, 130.81, 196, 261.63, 196, 164.81, 196, 261.63, 329.63];
  function arpNote(t0, f, len, g) {
    if (SND20) {   // (snd20) two standing voices take the notes in turn (pitch stepped, the same envelope) in place of two new oscillators a note, 14 a second
      if (!score.av) score.av = [0, 1].map(() => { const o = ctx.createOscillator(); o.type = "square"; const o2 = ctx.createOscillator(); o2.type = "sawtooth"; const gn = ctx.createGain(); gn.gain.value = 0; o.connect(gn); o2.connect(gn); gn.connect(score.af); o.start(); o2.start(); return { o, o2, gn }; });
      const v = score.av[score.step & 1]; v.o.frequency.setValueAtTime(f, t0); v.o2.frequency.setValueAtTime(f * 1.004, t0); env(v.gn, t0, 0.004, g, len * 1.6); v.gn.gain.setValueAtTime(0, t0 + 0.004 + len * 1.6); return; }
    const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = f; const o2 = ctx.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = f * 1.004;
    const gn = ctx.createGain(); env(gn, t0, 0.004, g, len * 1.6); o.connect(gn); o2.connect(gn); gn.connect(score.af); o.start(t0); o2.start(t0); o.stop(t0 + len * 1.7 + 0.05); o2.stop(t0 + len * 1.7 + 0.05); }
  const env = (g, t0, a, peak, d, end = 0.0001) => { g.gain.cancelScheduledValues(t0); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(end, t0 + a + d); };
  /* a one-shot's last node: to the effects bus, through a stereo panner while fire() has a side for it (PAN, -1 left .. 1 right) */
  function out(gn, dest) { const b = dest || OUTB || vbus || bus.sfx; if (SND_LITE && Math.abs(PAN) < 0.3) { if (CUEG !== 1) { const cg = ctx.createGain(); cg.gain.value = CUEG; gn.connect(cg); gn = cg; } gn.connect(b); return; } if (CUEG !== 1) { const cg = ctx.createGain(); cg.gain.value = CUEG; gn.connect(cg); gn = cg; } if (Math.abs(PAN) > 0.02 && ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = clamp(PAN, -1, 1); gn.connect(pn); pn.connect(b); } else gn.connect(b); }
  /* (snd20) the voice budget: the end times of the one-shot voices alive; past VMAX the quiet ones (their gain x the cue's under 0.14) are not started */
  const VQ = [], VMAX = SND_LITE ? 24 : 40; let vDrop = 0, CUEN = 99, CUEK = 0;   // CUEN: the most sources one cue may start (cue(): fewer in a crowd), CUEK: started so far
  function vAsk(t0, end, g) { if (!SND20) return true; const n0 = now(); let n = 0; for (let i = VQ.length - 1; i >= 0; i--) { if (VQ[i] <= n0) { VQ[i] = VQ[VQ.length - 1]; VQ.pop(); } else n++; } if (CUEK >= CUEN || (n >= VMAX && g * CUEG < 0.14) || (n >= VMAX + 10 && OUTB !== hbus)) { vDrop++; return false; } CUEK++; VQ.push(end); return true; }
  /* (snd20) the scheduled textures as three looped beds: the crackle under the rings, the acid's pops and its bloops were one voice a grain
     (50-60 sources a second in the finale); here each is a few seconds of the same grains written into a buffer once, looped, its gain
     driven by the density the scheduler had (level ~ sqrt(density)). Three sources for the whole film. */
  const GR = {};
  function grainBeds() { const sr = ctx.sampleRate; let sd = 0x51a7c3e9; const r = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };
    const mk = (len, dens, grain) => { const n = Math.floor(len * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let t = 0; while (t < len - 0.12) { grain(d, Math.floor(t * sr), sr); t += -Math.log(1 - r() * 0.999) / dens; }
      const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; const g = ctx.createGain(); g.gain.value = 0; s.connect(g); g.connect(bus.sfx); s.start(); return g; };
    GR.pop = mk(3.7, 30, (d, i0, sr) => { const f = 1300 + 3200 * r(), a = 0.012 + 0.03 * r() * r(), len = 0.0135 + 0.01 * (f < 1500), n = Math.floor((len + 0.02) * sr); let ph = 0;
      for (let i = 0; i < n && i0 + i < d.length; i++) { const u = i / sr, e = u < 0.0015 ? u / 0.0015 : Math.exp(-(u - 0.0015) * 9.2 / len * 0.75); ph += 2 * Math.PI * f * Math.pow(1.7, Math.min(1, u / len)) / sr; d[i0 + i] += a * e * Math.sin(ph); } });
    GR.blp = mk(5.3, 3.5, (d, i0, sr) => { const f = 120 + 260 * r(), a = 0.05 + 0.07 * r(), n = Math.floor(0.11 * sr); let ph = 0;
      for (let i = 0; i < n && i0 + i < d.length; i++) { const u = i / sr, e = u < 0.008 ? u / 0.008 : Math.exp(-(u - 0.008) * 9.2 / 0.07 * 0.75); ph += 2 * Math.PI * f * Math.pow(2.1, Math.min(1, u / 0.07)) / sr; d[i0 + i] += a * e * Math.sin(ph) * (f * 2.1 > 700 ? 0.8 : 1); } });
    GR.wet = mk(4.3, 18, (d, i0, sr) => { const f0 = 700 + 1900 * r(), q = 3.5 + 4 * r(), len = 0.023 + 0.04 * r(), a = (0.12 + 0.18 * r()) * 2.2, n = Math.floor((len + 0.03) * sr); let lo = 0, bp = 0;   // a state-variable band-pass sweeping down, as wtick
      for (let i = 0; i < n && i0 + i < d.length; i++) { const u = i / sr, e = u < 0.003 ? u / 0.003 : Math.exp(-(u - 0.003) * 9.2 / len * 0.75), f = f0 * Math.pow(0.45, Math.min(1, u / len)), k = 2 * Math.sin(Math.PI * f / sr), x = r() * 2 - 1; lo += k * bp; const hi = x - lo - bp / q; bp += k * hi; d[i0 + i] += a * e * bp / q; } }); }
  function noise(t0, { f = 1000, q = 1, type = "bandpass", a = 0.005, d = 0.2, g = 0.5, rate = 1, sweep = null } = {}) {
    if (!vAsk(t0, t0 + a + d, g)) return;
    const s = ctx.createBufferSource(); s.buffer = NB; s.playbackRate.value = rate; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
    if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t0 + a + d);
    const gn = ctx.createGain(); env(gn, t0, a, g, d); s.connect(fl); fl.connect(gn); out(gn); s.start(t0); s.stop(t0 + a + d + 0.05);
  }
  function tone(t0, { f = 200, f1 = null, type = "sine", a = 0.005, d = 0.3, g = 0.4, dist = 0 } = {}) {
    if (!vAsk(t0, t0 + a + d, g)) return;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + a + d);
    const gn = ctx.createGain(); env(gn, t0, a, g, d);
    let node = o;
    if (dist) { const ws = ctx.createWaveShaper(); const c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * dist); } ws.curve = c; o.connect(ws); node = ws; }
    node.connect(gn); out(gn); o.start(t0); o.stop(t0 + a + d + 0.05);
  }
  const FX = {
    swipe: (t) => { noise(t, { f: 1800, q: 1.2, a: 0.02, d: 0.16, g: 0.25, sweep: 600 }); noise(t + 0.03, { f: 900, q: 0.8, type: "highpass", a: 0.01, d: 0.1, g: 0.12 }); },
    step: (t, soft) => noise(t, { f: 260, q: 1.5, a: 0.004, d: soft ? 0.05 : 0.08, g: soft ? 0.08 : 0.16, type: "lowpass" }),
    poke: (t) => { noise(t, { f: 420, q: 3, a: 0.004, d: 0.12, g: 0.3 }); tone(t, { f: 90, f1: 60, a: 0.004, d: 0.18, g: 0.25 }); },
    twitch: (t) => { noise(t, { f: 700, q: 4, a: 0.03, d: 0.25, g: 0.2, sweep: 200 }); tone(t, { f: 55, f1: 40, a: 0.03, d: 0.5, g: 0.3, type: "triangle" }); },
    roar: (t) => { tone(t, { f: 160, f1: 42, type: "sawtooth", a: 0.08, d: 1.4, g: 0.55, dist: 6 }); tone(t + 0.02, { f: 95, f1: 30, type: "square", a: 0.1, d: 1.6, g: 0.3, dist: 3 }); noise(t, { f: 420, q: 0.7, type: "lowpass", a: 0.05, d: 1.3, g: 0.7, sweep: 90 }); noise(t + 0.05, { f: 2400, q: 2, a: 0.04, d: 0.5, g: 0.25, sweep: 500 }); tone(t, { f: 28, a: 0.02, d: 1.2, g: 0.6 }); },
    whip: (t) => { noise(t, { f: 6000, q: 1.5, a: 0.004, d: 0.09, g: 0.5, sweep: 900 }); tone(t + 0.04, { f: 180, f1: 60, a: 0.004, d: 0.12, g: 0.35 }); },
    crack: (t) => { noise(t, { f: 1600, q: 0.8, a: 0.002, d: 0.14, g: 0.6 }); tone(t, { f: 120, f1: 45, a: 0.002, d: 0.22, g: 0.5 }); },
    thud: (t, g = 0.5) => { tone(t, { f: 110, f1: 38, a: 0.004, d: 0.26, g }); noise(t, { f: 300, q: 1, type: "lowpass", a: 0.004, d: 0.12, g: g * 0.6 }); },
    drag: (t, len = 0.5) => noise(t, { f: 380, q: 0.9, type: "lowpass", a: 0.05, d: len, g: 0.22 }),
    slash: (t) => { noise(t, { f: 5000, q: 2, a: 0.004, d: 0.12, g: 0.45, sweep: 1500 }); tone(t + 0.01, { f: 3200, f1: 2200, a: 0.002, d: 0.22, g: 0.18, type: "triangle" }); },
    squelch: (t, g = 0.5) => { noise(t, { f: 650, q: 4, a: 0.01, d: 0.18, g, sweep: 180 }); noise(t + 0.05, { f: 240, q: 6, a: 0.02, d: 0.22, g: g * 0.7, sweep: 90 }); },
    shriek: (t) => { tone(t, { f: 1800, f1: 600, type: "sawtooth", a: 0.03, d: 0.6, g: 0.22, dist: 4 }); noise(t, { f: 2600, q: 3, a: 0.03, d: 0.5, g: 0.2, sweep: 900 }); },
    coil: (t) => noise(t, { f: 900, q: 2.5, a: 0.06, d: 0.3, g: 0.2, sweep: 300 }),
    anchor: (t) => { tone(t, { f: 2600, f1: 2000, type: "triangle", a: 0.002, d: 0.35, g: 0.25 }); noise(t, { f: 500, q: 3, a: 0.004, d: 0.2, g: 0.45, sweep: 150 }); },
    pop: (t) => { noise(t, { f: 300, q: 2, a: 0.004, d: 0.3, g: 0.7, sweep: 80 }); tone(t, { f: 70, f1: 30, a: 0.004, d: 0.5, g: 0.6 }); tone(t + 0.05, { f: 1800, f1: 400, type: "triangle", a: 0.002, d: 0.3, g: 0.15 }); },
    snapTooth: (t) => { noise(t, { f: 3000, q: 1, a: 0.002, d: 0.08, g: 0.6 }); tone(t, { f: 900, f1: 300, a: 0.002, d: 0.14, g: 0.4, type: "square", dist: 2 }); },
    bite: (t) => { noise(t, { f: 1200, q: 2, a: 0.004, d: 0.1, g: 0.5 }); noise(t + 0.06, { f: 500, q: 5, a: 0.02, d: 0.35, g: 0.6, sweep: 120 }); tone(t + 0.06, { f: 80, f1: 40, a: 0.01, d: 0.3, g: 0.3 }); },
    claws: (t) => { for (let i = 0; i < 3; i++) noise(t + i * 0.09, { f: 1400 - i * 300, q: 6, a: 0.01, d: 0.16, g: 0.3, sweep: 400 }); },
    shut: (t) => { noise(t, { f: 2200, q: 0.8, a: 0.002, d: 0.08, g: 0.8 }); tone(t, { f: 90, f1: 24, a: 0.004, d: 1.6, g: 0.9 }); noise(t + 0.02, { f: 160, q: 0.8, type: "lowpass", a: 0.01, d: 1.2, g: 0.8 }); tone(t + 0.1, { f: 50, a: 0.1, d: 2.5, g: 0.4 }); },
    // (snd20) the last wide shot: the maw settling shut over the pit (a long breath out through the leaves, gristle ticking down, one soft swallow)
    ev_settle: (t, k = 1) => { noise(t, { f: 300, q: 0.7, type: "lowpass", a: 0.6, d: 1.7, g: 0.3 * k, sweep: 140 }); tone(t + 0.1, { f: 62, f1: 44, a: 0.3, d: 1.6, g: 0.3 * k });
      for (let i = 0; i < 4; i++) noise(t + 0.5 + i * (0.24 + 0.1 * hash(i, 371)), { f: 520 - 45 * i, q: 5, a: 0.004, d: 0.09, g: 0.13 * k, sweep: 260 }); tone(t + 1.7, { f: 140, f1: 70, a: 0.02, d: 0.26, g: 0.2 * k }); noise(t + 1.72, { f: 420, q: 3, a: 0.02, d: 0.2, g: 0.1 * k, sweep: 200 }); },
    // (snd20) the opening's taunt (open20's beat): the feelers rising over her (a slow creak climbing, len s), the dart and its whoosh at the feint;
    // a heavier, wetter gulp under the first swallow; the machete clattering down the funnel when her grip pops (fading into the pit)
    taunt_rise: (t, len = 1.8) => { noise(t, { f: 240, q: 5, a: len * 0.5, d: len * 0.5, g: 0.16, sweep: 520 }); tone(t, { f: 52, f1: 78, a: len * 0.6, d: len * 0.4, g: 0.22 });
      for (let i = 0; i < 7; i++) { const u = (i + 0.4 * hash(i, 381)) / 7; noise(t + 0.1 + u * len, { f: 330 + 380 * u, q: 7, a: 0.004, d: 0.07 + 0.03 * hash(i, 382), g: 0.1 + 0.08 * u, sweep: 240 + 300 * u }); } },
    taunt_dart: (t) => { noise(t, { f: 420, q: 1.1, a: 0.05, d: 0.17, g: 0.34, sweep: 2600 }); noise(t + 0.13, { f: 1500, q: 0.8, a: 0.01, d: 0.2, g: 0.2, sweep: 380 }); tone(t + 0.12, { f: 170, f1: 62, a: 0.006, d: 0.2, g: 0.3 }); },
    // (snd20, open21's held second in the throat's mouth) the funnel cinched round her and held: a wet creak that does not let go, a strain
    // tone climbing under it (A = [real seconds, gain]); it stops dead at the release (the bite that follows is ev_gulp again, smaller)
    ev_hold: (t, A = [1.5, 1]) => { const [len, k] = A; noise(t, { f: 210, q: 5, a: 0.12, d: len, g: 0.2 * k, sweep: 330 }); noise(t + 0.1, { f: 900, q: 9, a: 0.2, d: len - 0.15, g: 0.05 * k, sweep: 1500 });
      tone(t + 0.1, { f: 62, f1: 98, type: "sawtooth", a: len * 0.8, d: 0.12, g: 0.16 * k, dist: 2 }); tone(t + 0.1, { f: 186, f1: 294, type: "triangle", a: len * 0.8, d: 0.12, g: 0.05 * k });
      for (let u = 0.25; u < len - 0.2; u += 0.22) noise(t + u, { f: 700 + 500 * u, q: 10, a: 0.004, d: 0.04, g: 0.07 * k, sweep: 400 }); },
    ev_gulp: (t, k = 1) => { tone(t, { f: 96, f1: 30, a: 0.04, d: 0.9, g: 0.5 * k }); noise(t + 0.03, { f: 340, q: 2.2, type: "lowpass", a: 0.07, d: 0.6, g: 0.45 * k, sweep: 110 }); noise(t + 0.3, { f: 620, q: 4, a: 0.03, d: 0.22, g: 0.22 * k, sweep: 190 }); bloop(t + 0.5, 0.14 * k, 120); bloop(t + 0.68, 0.1 * k, 95); },
    ev_clatter: (t, k = 1) => { let u = 0; for (let i = 0; i < 9; i++) { const f = 1900 - 150 * i + 300 * hash(i, 391), a = k * 0.22 * Math.pow(0.72, i); noise(t + u, { f, q: 9, a: 0.002, d: 0.05, g: a, sweep: f * 0.8 }); if (i < 4) tone(t + u, { f: 620 + 90 * hash(i, 392), f1: 540, type: "triangle", a: 0.002, d: 0.06, g: a * 0.35 }); u += 0.07 + 0.11 * hash(i, 393) + 0.015 * i; } },
    // (snd20) her lines, wordless: one muffled formant voice a line, shaped to its syllables (17 saySpec: A.d the line's scene seconds, A.y its
    // syllables [start, length (fractions of the line), vowel 0-4, stress 0 / 1 / 2 = a question's rise, kind 0 word / 1 hum / 2 breath], A.s soft).
    // Breathy, frightened (a tremor), under the subtitle like a voice through a wall: not speech. Three sources a line.
    say: (t, A) => { if (!A || !A.y || !A.y.length) return; const sh = !!A.sh, D = A.d / Math.max(0.2, S.speed || 0.75), k = X().her * (sh ? 1 : (A.s ? 0.7 : 1) * (A.g || 1)), end = t + D + 0.35, VF = [[820, 1250], [520, 1700], [340, 2000], [520, 950], [360, 850]];
      // the source: a saw through a low-pass (a glottal pulse: no raw buzz), then two vowel formants. Quiet lines: dull pulse, no tremor (the pitch
      // drifts along each syllable), more breath. A shouted line (A.sh: mostly capitals, or ending "!") IS the cry, articulated: the cry's own
      // pitch range (500 > 430 Hz, stressed syllables up to 600), its shake and its level, the open throat beside the formants.
      const o = ctx.createOscillator(); o.type = "sawtooth"; const glot = ctx.createBiquadFilter(); glot.type = "lowpass"; glot.frequency.value = sh ? 2600 : 950; glot.Q.value = 0.5; o.connect(glot); let tr = null;
      if (sh) { tr = ctx.createOscillator(); tr.frequency.value = 7.5 + 2 * hash(Math.floor(t * 7), 401); const tg = ctx.createGain(); tg.gain.value = 17; tr.connect(tg); tg.connect(o.frequency); }
      const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g2 = ctx.createGain(), lp = ctx.createBiquadFilter(), gv = ctx.createGain(), gn = ctx.createGain(), mix = ctx.createGain(); f1.type = f2.type = "bandpass"; f1.Q.value = sh ? 2.5 : 5; f2.Q.value = sh ? 4 : 7; g2.gain.value = 0.5; lp.type = "lowpass"; lp.frequency.value = 1500; lp.Q.value = 0.6; gv.gain.value = 0; gn.gain.value = 0;
      glot.connect(f1); glot.connect(f2); f1.connect(lp); f2.connect(g2); g2.connect(lp); lp.connect(gv); gv.connect(mix); if (sh) { const dry = ctx.createGain(); dry.gain.value = 0.75; glot.connect(dry); dry.connect(lp); }
      const nz = ctx.createBufferSource(); nz.buffer = NB; nz.loop = true; const nf = ctx.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = sh ? 1700 : 1300; nf.Q.value = 0.8; nz.connect(nf); nf.connect(gn); gn.connect(mix); out(mix);
      A.y.forEach(([u0, ul, v, st, kind], i) => { const ts = t + u0 * D, L = Math.max(0.05, ul * D * 0.85), at = Math.min(sh ? 0.03 : 0.045, L * 0.3), h = hash(i, 402 + Math.floor(A.d * 100));
        let f = (sh ? 500 * (1 - 0.13 * u0) : 232 * (1 - 0.09 * u0) * (A.s ? 0.92 : 1)) * (0.975 + 0.05 * h) * (kind === 1 ? 0.8 : 1), fa = f, fb = f * (kind === 1 || kind === 3 ? 0.74 : sh ? 0.92 : 0.94);   /* (kinds 1 and 3 are no hum: a strained grunt through shut teeth, pitch dropping, rough; 3 = a shout held in under the liquid) */ if (st === 1) { fa = f * (sh ? 1.08 : 1.12); fb = f * (sh ? 1.2 : 1.34); } else if (st === 2) { fa = f; fb = f * 1.24; }
        o.frequency.setValueAtTime(fa, ts); o.frequency.linearRampToValueAtTime(fb, ts + L * 0.7); const F = kind === 1 ? [430, 1150] : kind === 3 ? [520, 1000] : VF[v] || VF[0]; f1.frequency.setValueAtTime(F[0], ts); f2.frequency.setValueAtTime(F[1], ts); lp.frequency.setValueAtTime(kind === 1 ? 900 : kind === 3 ? 700 : 1500, ts);
        const pv = kind === 2 ? 0 : (sh ? 0.24 * (st === 1 ? 1.35 : 1) : 0.11 * (st === 1 ? 1.5 : 1)) * k * (kind === 1 ? 0.85 : 1), pn = (kind === 2 ? 0.1 : sh ? 0.07 : 0.058 + 0.02 * h) * k * (kind === 1 || kind === 3 ? 2.2 : 1);
        gv.gain.setValueAtTime(0, ts); gv.gain.linearRampToValueAtTime(pv, ts + at); gv.gain.setTargetAtTime(0, ts + L * 0.6, L * 0.14); gn.gain.setValueAtTime(0, ts); gn.gain.linearRampToValueAtTime(pn, ts + 0.012); gn.gain.setTargetAtTime(pn * (kind === 2 ? 0 : 0.45), ts + (kind === 2 ? L * 0.5 : 0.04), kind === 2 ? L * 0.2 : 0.03); if (kind !== 2) gn.gain.setTargetAtTime(0, ts + L * 0.6, L * 0.14); });
      if (vduck && (sh || (A.g || 1) > 2)) { vduck.gain.setTargetAtTime(sh ? 0.63 : 0.7, Math.max(now(), t - 0.03), 0.04); vduck.gain.setTargetAtTime(1, t + D, 0.12); }   // (the one-shots stand back under a line; as under a cry for a shout)
      o.start(t); nz.start(t); o.stop(end); nz.stop(end); if (tr) { tr.start(t); tr.stop(end); } },
    pant: (t, g = 1) => { const k = g * X().her; noise(t, { f: 1350, q: 1, a: 0.09, d: 0.15, g: 0.05 * k, sweep: 1900 }); noise(t + 0.3, { f: 1000, q: 0.9, a: 0.07, d: 0.2, g: 0.035 * k, sweep: 620 }); },   // (her mouth open on a breath: in, out)
    // a scream's tail (her mouth still wide after a cry: the voice falling away into breath)
    tail: (t, g = 1) => { const k = g * X().her; voice(t, 330, 215, 0.34, 0.024 * k); noise(t + 0.05, { f: 1500, q: 0.9, a: 0.06, d: 0.34, g: 0.05 * k, sweep: 900 }); },
    // (snd20) spew21's fluid landing: the gout hitting (a heavy wet slap), the rope pouring for len s (a dark hiss of liquid, slaps as it
    // breaks on her and the wall), the run-off reaching the pool (bloops). A = [len, k]
    ev_pour: (t, A) => { const len = (A && A[0]) || 1, k = (A && A[1]) || 1; tone(t, { f: 88, f1: 46, a: 0.008, d: 0.3, g: 0.4 * k }); noise(t, { f: 900, q: 0.9, a: 0.006, d: 0.16, g: 0.4 * k, sweep: 320 });
      noise(t + 0.03, { f: 620, q: 0.6, type: "lowpass", a: 0.08, d: len, g: 0.26 * k, sweep: 380 }); noise(t + 0.05, { f: 1700, q: 0.8, a: 0.1, d: len * 0.8, g: 0.07 * k, sweep: 1100 });
      const n = Math.round(3 + 3 * len); for (let i = 0; i < n; i++) { const u = (i + hash(i, 411)) / n; FX.wetslap(t + 0.12 + u * len, (0.3 - 0.12 * u) * k); if (i % 2) bloop(t + 0.3 + u * len * 1.2, 0.09 * k, 110 + 200 * hash(i, 412)); } },
    // (snd20 dynamics) the stomach landing: her body into the pool (a body thump, the pool thrown up and falling back)
    ev_land: (t, k = 1) => { tone(t, { f: 84, f1: 30, a: 0.006, d: 0.75, g: 0.7 * k }); noise(t, { f: 1300, q: 0.6, type: "lowpass", a: 0.01, d: 0.85, g: 0.5 * k, sweep: 300 }); noise(t + 0.02, { f: 2200, q: 0.8, a: 0.02, d: 0.3, g: 0.16 * k, sweep: 900 });
      for (let i = 0; i < 6; i++) FX.wetslap(t + 0.18 + 0.75 * hash(i, 421) ** 0.8, (0.32 - 0.04 * i) * k); for (let i = 0; i < 5; i++) bloop(t + 0.3 + 0.9 * hash(i, 422), 0.1 * k, 100 + 200 * hash(i, 423)); },
    ev_swallow: (t, k = 1) => { const g = k * X().her; tone(t, { f: 150, f1: 88, a: 0.012, d: 0.1, g: 0.1 * g }); noise(t, { f: 700, q: 4, a: 0.004, d: 0.05, g: 0.05 * g, sweep: 300 }); noise(t + 0.13, { f: 500, q: 3, a: 0.01, d: 0.07, g: 0.04 * g }); },   // (a dry swallow)
    // (snd20) the clench: one deep groan of the walls (the beds stand back for it, 17)
    ev_wallgroan: (t, k = 1) => { tone(t, { f: 58, f1: 36, type: "sawtooth", a: 0.25, d: 1.5, g: 0.34 * k, dist: 2 }); tone(t + 0.05, { f: 87, f1: 52, a: 0.3, d: 1.3, g: 0.22 * k }); noise(t + 0.1, { f: 260, q: 4, a: 0.4, d: 1.1, g: 0.2 * k, sweep: 120 }); },
    // (snd20) ev19's pool beat: the tail's wet crack across her wrist; the machete thunking into the wall and juddering there
    ev_whoosh: (t, A = [0.5, 1]) => { const [len, k] = A; for (let i = 0; i < 3; i++) noise(t + i * len / 3, { f: 700 + 500 * (i % 2), q: 1.4, a: len / 7, d: len / 5, g: 0.05 * k, sweep: 1500 - 500 * (i % 2) }); },   // (the machete turning in the air: three soft passes)
    ev_whack: (t, k = 1) => { noise(t, { f: 2600, q: 1.2, a: 0.003, d: 0.07, g: 0.45 * k, sweep: 600 }); tone(t + 0.005, { f: 210, f1: 80, a: 0.004, d: 0.14, g: 0.4 * k }); noise(t + 0.03, { f: 700, q: 2, a: 0.01, d: 0.16, g: 0.2 * k, sweep: 250 }); },
    ev_thunk: (t, k = 1) => { tone(t, { f: 125, f1: 48, a: 0.004, d: 0.26, g: 0.55 * k }); noise(t, { f: 480, q: 2, a: 0.004, d: 0.12, g: 0.4 * k, sweep: 160 }); tone(t, { f: 610, f1: 590, type: "triangle", a: 0.003, d: 0.5, g: 0.07 * k }); tone(t, { f: 930, f1: 900, type: "triangle", a: 0.003, d: 0.3, g: 0.03 * k });
      let u = 0.08; for (let i = 0; i < 8; i++) { noise(t + u, { f: 950 - 40 * i, q: 8, a: 0.002, d: 0.035, g: 0.13 * k * Math.pow(0.78, i), sweep: 700 }); u += 0.075 + 0.02 * i; } },
    settle: (t) => { for (let i = 0; i < 8; i++) noise(t + i * 0.22 + hash(i, 5) * 0.2, { f: 500 + hash(i, 6) * 600, q: 3, a: 0.01, d: 0.1, g: 0.1 }); },
    gutter: (t) => { noise(t, { f: 2000, q: 1, a: 0.1, d: 0.6, g: 0.1, sweep: 300 }); },
    gameover: (t) => { if (SND20) {   // (snd20) the card in the film's own voice, no arcade notes: one deep tone struck and left to die, a dull thump under it, and the thing below, once, satisfied
        tone(t, { f: 55, a: 0.03, d: 4.5, g: 0.3, type: "triangle" }); tone(t, { f: 82.4, f1: 80, a: 0.05, d: 3.5, g: 0.12 }); tone(t, { f: 110, f1: 104, a: 0.02, d: 1.6, g: 0.07 }); noise(t, { f: 160, q: 0.8, type: "lowpass", a: 0.01, d: 0.4, g: 0.22, sweep: 60 });
        noise(t + 1.7, { f: 170, q: 3, a: 0.3, d: 1.1, g: 0.09, sweep: 90, rate: 0.5 }); bloop(t + 2.3, 0.05, 90); return; }
      [220, 174, 146, 110].forEach((f, i) => tone(t + i * 0.42, { f, f1: f * 0.94, type: "square", a: 0.01, d: 0.4, g: 0.12 })); tone(t + 1.7, { f: 55, a: 0.1, d: 2.2, g: 0.3, type: "triangle" }); },
    win: (t) => { if (SND20) {   // (snd20) the release, on the card: a warm chord struck and held (G: root, octave, third, fifth), the roar far under it, a bird, then her breath breaking into a shaky laugh and slowing
        for (const [f, g] of [[98, 0.13], [196, 0.16], [246.9, 0.09], [293.7, 0.1], [392, 0.05]]) { tone(t, { f, a: 0.05, d: 6, g: g * 1.6 }); tone(t + 0.05, { f: f * 1.004, type: "triangle", a: 0.35, d: 6, g: g * 0.6 }); tone(t + 0.6, { f: f * 0.997, a: 1.2, d: 5, g: g * 0.45 }); }   /* (struck, then held: the envelopes only decay, so the hold is two slower layers) */
        noise(t, { f: 900, q: 0.7, a: 0.02, d: 0.5, g: 0.06, sweep: 300 }); noise(t + 0.25, { f: 150, q: 1.2, type: "lowpass", a: 0.4, d: 1.6, g: 0.07, sweep: 70 });   // (the strike's air; the thing below, far off and falling away)
        for (const [dt, f] of [[1.5, 1650], [1.72, 1480], [3.3, 1560]]) tone(t + dt, { f, f1: f * 0.8, a: 0.03, d: 0.16, g: 0.03 });
        const O = OUTB; OUTB = hbus || O; FX.pant(t + 0.45, 1.2); for (let i = 0; i < 4; i++) noise(t + 1.15 + 0.13 * i, { f: 1500 - 120 * i, q: 1.2, a: 0.012, d: 0.07, g: 0.05 * (1 - 0.17 * i) * X().her, sweep: 900 }); FX.pant(t + 2.1, 0.9); FX.pant(t + 3.5, 0.6); OUTB = O; return; } [330, 440, 554, 659, 880].forEach((f, i) => tone(t + i * 0.11, { f, type: "square", a: 0.005, d: 0.28, g: 0.1 })); },
    ui: (t) => tone(t, { f: 880, type: "square", a: 0.002, d: 0.05, g: 0.08 }),
    mash: (t, m = 0) => tone(t, { f: 300 + m * 500, type: "square", a: 0.002, d: 0.04, g: 0.07 }),
    birds: (t) => { for (let i = 0; i < 14; i++) noise(t + i * 0.05, { f: 2200 + hash(i, 9) * 1800, q: 8, a: 0.01, d: 0.05, g: 0.1 }); },
    thunder: (t) => { tone(t, { f: 60, f1: 25, a: 0.05, d: 2.4, g: 0.5 }); noise(t + 0.1, { f: 200, q: 0.5, type: "lowpass", a: 0.2, d: 2.2, g: 0.6 }); },
    rip: (t) => noise(t, { f: 1500, q: 1.2, a: 0.02, d: 0.3, g: 0.35, sweep: 500 }),
    gulp: (t) => { tone(t, { f: 140, f1: 32, type: "triangle", a: 0.03, d: 0.7, g: 0.6, dist: 2 }); noise(t, { f: 500, q: 3, a: 0.05, d: 0.5, g: 0.6, sweep: 90 }); noise(t + 0.25, { f: 240, q: 5, a: 0.05, d: 0.4, g: 0.4, sweep: 70 }); tone(t + 0.1, { f: 40, a: 0.05, d: 1.2, g: 0.5 }); },
    peristalsis: (t, g = 0.4) => { noise(t, { f: 320, q: 4, a: 0.12, d: 0.45, g, sweep: 120 }); tone(t + 0.05, { f: 70, f1: 45, type: "triangle", a: 0.1, d: 0.5, g: g * 0.6 }); },
    // the gullet's staged swallow: a ring of muscle clamping down on her (a low groan, the flesh wringing tight), her claws on the slick wall
    clamp: (t, g = 0.55) => { tone(t, { f: 58, f1: 36, type: "triangle", a: 0.09, d: 0.55, g: 0.7 * g, dist: 2.5 }); noise(t, { f: 520, q: 5, a: 0.08, d: 0.32, g: 0.5 * g, sweep: 140 });
      noise(t + 0.12, { f: 260, q: 7, a: 0.05, d: 0.3, g: 0.45 * g, sweep: 80 }); for (let i = 0; i < 3; i++) noise(t + 0.28 + i * 0.07 + hash(i, 81) * 0.04, { f: 700 + hash(i, 82) * 600, q: 9, a: 0.006, d: 0.06, g: 0.12 * g, sweep: 260 }); },
    // the labyrinth: a drip off the wall (a wet plink and its echo down the duct), a gland easing open (a slow wet seep)
    drip: (t, g = 0.4) => { tone(t, { f: 1250 + 400 * hash(Math.floor(t * 10), 83), f1: 520, type: "sine", a: 0.003, d: 0.12, g: 0.35 * g }); tone(t + 0.16, { f: 900, f1: 420, type: "sine", a: 0.004, d: 0.14, g: 0.12 * g }); noise(t, { f: 2400, q: 6, a: 0.002, d: 0.04, g: 0.15 * g, sweep: 900 }); },
    seep: (t, g = 0.4) => { noise(t, { f: 380, q: 6, a: 0.25, d: 0.7, g: 0.5 * g, sweep: 60 }); noise(t + 0.3, { f: 760, q: 9, a: 0.05, d: 0.25, g: 0.25 * g, sweep: 120 }); },
    scrabble: (t, g = 0.5) => { for (let i = 0; i < 4; i++) noise(t + i * 0.075 + hash(i, 91) * 0.03, { f: 2100 - i * 260 + hash(i, 92) * 300, q: 7, a: 0.008, d: 0.11, g: 0.22 * g, sweep: 700 });
      noise(t, { f: 420, q: 3, a: 0.02, d: 0.3, g: 0.25 * g, sweep: 160 }); },
    gurgle: (t) => { for (let i = 0; i < 6; i++) noise(t + i * 0.07 + hash(i, 12) * 0.05, { f: 400 + hash(i, 13) * 500, q: 8, a: 0.02, d: 0.12, g: 0.18, sweep: 150 }); },
    splash: (t) => { noise(t, { f: 1400, q: 0.9, a: 0.005, d: 0.35, g: 0.6, sweep: 300 }); noise(t + 0.08, { f: 700, q: 2, a: 0.02, d: 0.4, g: 0.35, sweep: 200 }); tone(t, { f: 90, f1: 50, a: 0.01, d: 0.25, g: 0.3 }); },
    pound: (t) => { tone(t, { f: 95, f1: 40, a: 0.004, d: 0.3, g: 0.55 }); noise(t, { f: 420, q: 3, a: 0.004, d: 0.18, g: 0.4, sweep: 140 }); },
    stab: (t) => { noise(t, { f: 3000, q: 1.2, a: 0.003, d: 0.1, g: 0.5, sweep: 800 }); noise(t + 0.03, { f: 600, q: 4, a: 0.01, d: 0.4, g: 0.6, sweep: 120 }); tone(t + 0.04, { f: 180, f1: 30, type: "sawtooth", a: 0.02, d: 1.2, g: 0.5, dist: 5 }); },
    fizz: (t) => { noise(t, { f: 3200, q: 0.5, type: "highpass", a: 0.4, d: 2.2, g: 0.09 }); for (let i = 0; i < 12; i++) noise(t + 0.2 + i * 0.17 + hash(i, 21) * 0.1, { f: 1500 + hash(i, 22) * 2500, q: 10, a: 0.005, d: 0.04, g: 0.07 }); },
    // --- round 18 (acid18, 12dz): a spewer's gush (a thick wet glut and its pour), the acid hissing where it lands, a nozzle's squirt ---
    spew: (t, g = 1) => { g = Math.min(1.2, g); noise(t, { f: 260, q: 2.5, a: 0.03, d: 0.35, g: 0.55 * g, sweep: 90 }); tone(t, { f: 70, f1: 38, type: "triangle", a: 0.02, d: 0.3, g: 0.4 * g });
      noise(t + 0.08, { f: 900, q: 1.1, a: 0.06, d: 1.1, g: 0.3 * g, sweep: 260 }); for (let i = 0; i < 5; i++) noise(t + 0.12 + i * 0.13 + hash(i, 181) * 0.06, { f: 500 + hash(i, 182) * 600, q: 9, a: 0.01, d: 0.1, g: 0.14 * g, sweep: 140 }); },
    hiss: (t, g = 0.6) => { noise(t, { f: 4200, q: 0.6, type: "highpass", a: 0.08, d: 1.3, g: 0.12 * g }); for (let i = 0; i < 7; i++) noise(t + 0.05 + i * 0.12 + hash(i, 183) * 0.08, { f: 2200 + hash(i, 184) * 2600, q: 12, a: 0.004, d: 0.035, g: 0.06 * g }); },
    squelch: (t, g = 0.7) => { noise(t, { f: 320, q: 4, a: 0.02, d: 0.28, g: 0.4 * g, sweep: SND20 ? 200 : -120 }); noise(t + 0.05, { f: 1100, q: 6, a: 0.01, d: 0.14, g: 0.16 * g, sweep: 400 });
      for (let i = 0; i < 3; i++) noise(t + 0.12 + i * 0.09 + hash(i, 185) * 0.04, { f: 700 + hash(i, 186) * 500, q: 10, a: 0.005, d: 0.06, g: 0.1 * g, sweep: 200 }); },   // a wet mouth parting, strings snapping
    squirt: (t, g = 0.5) => { noise(t, { f: 1700, q: 3, a: 0.004, d: 0.16, g: 0.32 * g, sweep: 900 }); noise(t + 0.05, { f: 600, q: 5, a: 0.01, d: 0.22, g: 0.2 * g, sweep: 200 }); },
    // --- round 20 (snd20): the two added beats' own sounds (17 evCues20; nothing calls them with snaptrap-snd20 off). Wet and heavy: dark
    // noise, low thumps, no bright tones ---
    // the everter unrolling, ring by ring (12dz: a lurch, a hold): a wet ratchet: the sheath's lip slipping over (a squelch falling), two or
    // three cartilage ticks closing up, a low thump as the ring seats; k = the ring (0..8): each a little higher and tighter than the last
    ev_ratchet: (t, k = 0) => { const u = clamp(k / 8, 0, 1), g = 0.75 + 0.25 * u; noise(t, { f: 560 + 160 * u, q: 5, a: 0.012, d: 0.13, g: 0.34 * g, sweep: 170 }); noise(t + 0.03, { f: 230, q: 3, type: "lowpass", a: 0.01, d: 0.16, g: 0.3 * g, rate: 0.6 });
      for (let i = 0; i < 3; i++) noise(t + 0.07 + 0.045 * i * (1 + 0.5 * i) + 0.01 * hash(i, 301 + k), { f: 1250 + 260 * u - 180 * i, q: 9, a: 0.002, d: 0.022, g: (0.2 - 0.04 * i) * g, sweep: 600 });
      tone(t + 0.02, { f: 92 + 22 * u, f1: 52, a: 0.006, d: 0.16, g: 0.3 * g }); },
    // under the ratchet: the tube turning itself inside out: a long slick stretch (dark noise sweeping up slowly), a muscle hum under it
    ev_unroll: (t, len = 3.3) => { noise(t, { f: 260, q: 2.2, a: len * 0.45, d: len * 0.55, g: 0.2, sweep: 620, rate: 0.45 }); noise(t + 0.1, { f: 900, q: 5, a: len * 0.5, d: len * 0.5, g: 0.06, sweep: 1500, rate: 0.5 });
      tone(t, { f: 46, f1: 58, type: "triangle", a: len * 0.5, d: len * 0.5, g: 0.3, dist: 2 }); },
    // its mouth at her face, breathing: a slow wet in-breath (the throat opening: the formant rises) and a longer, lower breath out that
    // flutters (the lips' slack edges), a faint low rumble in the chest of it. g: how close (1 = at her cheek)
    ev_breath: (t, g = 0.7) => { noise(t, { f: 430, q: 2.4, a: 0.5, d: 0.3, g: 0.2 * g, sweep: 760, rate: 0.7 }); noise(t, { f: 1500, q: 1.2, a: 0.45, d: 0.3, g: 0.04 * g, rate: 0.8 });
      noise(t + 0.85, { f: 520, q: 1.8, a: 0.3, d: 1.0, g: 0.24 * g, sweep: 210, rate: 0.55 }); tone(t + 0.85, { f: 58, f1: 44, type: "triangle", a: 0.3, d: 0.9, g: 0.22 * g, dist: 2 });
      for (let i = 0; i < 9; i++) noise(t + 1.0 + i * 0.085 + 0.02 * hash(i, 311), { f: 380 + 260 * hash(i, 312), q: 6, a: 0.008, d: 0.05, g: (0.1 - 0.007 * i) * g, sweep: 190 }); },
    // drool: a thick string letting go: a stretch (a faint mucus squeak), then two to four heavy drops, each a low plop and its little slap
    ev_drool: (t, g = 0.7) => { tone(t, { f: 760, f1: 520, a: 0.03, d: 0.09, g: 0.022 * g }); const n = 2 + Math.round(2 * hash(Math.floor(t * 3), 321));
      for (let i = 0; i < n; i++) { const tt = t + 0.16 + i * (0.19 + 0.12 * hash(i, 322 + Math.floor(t))), f = 330 + 160 * hash(i, 323); bloop(tt, 0.13 * g, f * 0.55); noise(tt + 0.012, { f: 900 + 500 * hash(i, 324), q: 3, a: 0.003, d: 0.045, g: 0.11 * g, sweep: 300 }); } },
    // its lips working at her: slack wet smacks, a suck between them
    ev_lips: (t, g = 0.7) => { for (let i = 0; i < 3; i++) { const tt = t + i * 0.21 + 0.05 * hash(i, 331 + Math.floor(t * 2)); noise(tt, { f: 1050, q: 2.5, a: 0.003, d: 0.035, g: 0.2 * g, sweep: 420 }); noise(tt + 0.012, { f: 360, q: 5, a: 0.006, d: 0.1, g: 0.22 * g, sweep: 140 }); }
      noise(t + 0.3, { f: 300, q: 4, a: 0.1, d: 0.16, g: 0.12 * g, sweep: 880 }); },
    // a spew from an everter, close: the retch (a deep clenched growl up the tube), the glut bursting out, a heavy pour, the spatter where it lands
    ev_spew: (t, g = 1) => { tone(t - 0.28, { f: 62, f1: 96, type: "sawtooth", a: 0.2, d: 0.2, g: 0.2 * g, dist: 3 }); noise(t - 0.25, { f: 240, q: 5, a: 0.18, d: 0.14, g: 0.22 * g, sweep: 520, rate: 0.6 });
      tone(t, { f: 84, f1: 36, a: 0.012, d: 0.45, g: 0.5 * g }); noise(t, { f: 420, q: 1.2, a: 0.02, d: 0.5, g: 0.5 * g, sweep: 130 }); noise(t + 0.06, { f: 760, q: 0.8, type: "lowpass", a: 0.08, d: 1.5, g: 0.3 * g, sweep: 240, rate: 0.7 });
      for (let i = 0; i < 7; i++) { const tt = t + 0.3 + i * 0.15 + 0.07 * hash(i, 341 + Math.floor(t)); noise(tt, { f: 1100 + 500 * hash(i, 342), q: 1.2, a: 0.003, d: 0.05, g: (0.26 - 0.025 * i) * g, sweep: 320 }); noise(tt + 0.01, { f: 420, q: 4, a: 0.004, d: 0.12, g: (0.22 - 0.02 * i) * g, sweep: 120 }); } },
    // the deluge: the roof lets go: a sub thump, a long roar of liquid falling (dark, wide), its body hitting the pool and the wall, slaps and
    // bloops for two seconds after, the acid's fizz coming up behind (soft)
    ev_deluge: (t, g = 1) => { const P = PAN; tone(t, { f: 70, f1: 27, a: 0.02, d: 1.1, g: 0.6 * g }); noise(t, { f: 1500, q: 0.6, type: "lowpass", a: 0.12, d: 2.3, g: 0.42 * g, sweep: 380, rate: 0.8 });
      for (const sd of [-0.6, 0.6]) { PAN = sd; noise(t + 0.05 + 0.06 * (sd > 0), { f: 520, q: 0.9, a: 0.15, d: 2.0, g: 0.26 * g, sweep: 170, rate: 0.6 + 0.1 * sd }); } PAN = P;
      for (let i = 0; i < 12; i++) FX.wetslap(t + 0.25 + 2.1 * hash(i, 351) ** 0.8, (0.34 - 0.015 * i) * g); for (let i = 0; i < 16; i++) bloop(t + 0.4 + 2.2 * hash(i, 352), 0.085 * g, 110 + 240 * hash(i, 353));
      noise(t + 0.7, { f: 2800, q: 0.5, type: "highpass", a: 0.5, d: 2.2, g: 0.035 * g * X().acid }); },
    // the thing in the pool: its jaws coming apart (a slow stick-slip of gristle, falling in pitch, strings of mucus snapping), and its lunge
    // (the pool heaved aside: a low rush and a slap of water)
    ev_jaws: (t, g = 0.8) => { tone(t, { f: 48, f1: 36, type: "sawtooth", a: 0.5, d: 1.1, g: 0.2 * g, dist: 3 }); const n = 11; for (let i = 0; i < n; i++) { const u = i / (n - 1), tt = t + 0.1 + 1.3 * Math.pow(u, 1.5) + 0.02 * hash(i, 361);
        tone(tt, { f: 150 - 60 * u + 16 * hash(i, 362), f1: 120 - 50 * u, type: "sawtooth", a: 0.003, d: 0.035 + 0.03 * u, g: 0.13 * g, dist: 3 }); noise(tt, { f: 700 - 250 * u, q: 7, a: 0.003, d: 0.04, g: 0.07 * g }); }
      for (let i = 0; i < 4; i++) noise(t + 0.5 + 0.28 * i + 0.1 * hash(i, 363), { f: 900 + 500 * hash(i, 364), q: 10, a: 0.004, d: 0.05, g: 0.1 * g, sweep: 260 }); },
    ev_lunge: (t, g = 1) => { noise(t - 0.12, { f: 190, q: 1, type: "lowpass", a: 0.12, d: 0.5, g: 0.5 * g, sweep: 520, rate: 0.6 }); tone(t, { f: 64, f1: 34, a: 0.01, d: 0.5, g: 0.5 * g }); noise(t + 0.02, { f: 1300, q: 0.8, a: 0.006, d: 0.3, g: 0.4 * g, sweep: 320 });
      for (let i = 0; i < 5; i++) FX.wetslap(t + 0.15 + 0.11 * i + 0.05 * hash(i, 371), (0.3 - 0.04 * i) * g); },
    // her disgust as it brushes her: a short shuddering retch behind closed teeth (voiced, low, bitten off), the breath after it. Fear and disgust only
    // (snd20, face20's "Her face: it burns") one dragged, shaking breath in; the acid hissing on her skin; a small broken sound behind shut lips
    ev_drag: (t, g = 1) => { const k = g * X().her; for (let i = 0; i < 5; i++) noise(t + 0.1 * i, { f: 1100 + 260 * i, q: 1.1, a: 0.035, d: 0.085, g: (0.03 + 0.012 * i) * k * (i % 2 ? 0.7 : 1), sweep: 1500 + 300 * i }); },
    ev_sizzle: (t, A = [1.4, 1]) => { const [len, k] = A; noise(t, { f: 5200, q: 0.8, a: 0.08, d: len, g: 0.05 * k, sweep: 3600 }); for (let u = 0.05; u < len - 0.1; u += 0.07 + 0.09 * Math.random()) noise(t + u, { f: 3000 + 3500 * Math.random(), q: 6, a: 0.002, d: 0.02, g: 0.035 * k * (1 - 0.5 * u / len), sweep: 2000 }); },
    ev_cutcry: (t, g = 1) => { const k = g * X().her; voice(t, 540, 500, 0.13, 0.03 * k); noise(t + 0.12, { f: 900, q: 3, a: 0.003, d: 0.035, g: 0.06 * k, sweep: 300 }); },   // (a cry that starts and is shut off: her mouth seals against the acid)
    // ("it burns", after the parent's ruling: no closed-mouth hum) a short voiced "ah-" of pain breaking off as her mouth opens; a sharp hiss in through clenched teeth
    ev_ah: (t, g = 1) => { const k = g * X().her; voice(t, 470, 380, 0.16, 0.028 * k); noise(t, { f: 1500, q: 1.5, a: 0.01, d: 0.12, g: 0.05 * k, sweep: 900 }); noise(t + 0.15, { f: 800, q: 3, a: 0.003, d: 0.03, g: 0.05 * k, sweep: 300 }); },
    ev_teeth: (t, g = 1) => { const k = g * X().her; noise(t, { f: 4200, q: 1.6, a: 0.03, d: 0.3, g: 0.07 * k, sweep: 6500 }); noise(t + 0.02, { f: 2400, q: 2.5, a: 0.04, d: 0.24, g: 0.04 * k, sweep: 3400 }); },
    ev_ugh: (t, g = 0.8) => { const k = g * X().her; voice(t, 215, 168, 0.26, 0.03 * k); noise(t, { f: 1250, q: 2, a: 0.02, d: 0.16, g: 0.07 * k, sweep: 700 }); noise(t + 0.3, { f: 1700, q: 1.8, a: 0.03, d: 0.16, g: 0.1 * k, sweep: 2500 }); },
    // --- the stomach fight ---
    crush: (t, g = 0.5) => { tone(t, { f: 74, f1: 30, type: "triangle", a: 0.07, d: 0.6, g: 0.75 * g, dist: 2 }); noise(t, { f: 900, q: 3, a: 0.06, d: 0.3, g: 0.5 * g, sweep: 160 });     // a squeeze from the top down: the pitch falls with it
      noise(t + 0.09, { f: 420, q: 6, a: 0.05, d: 0.34, g: 0.55 * g, sweep: 90 }); noise(t + 0.2, { f: 230, q: 7, a: 0.05, d: 0.4, g: 0.45 * g, sweep: 70 }); noise(t + 0.02, { f: 150, q: 0.8, type: "lowpass", a: 0.1, d: 0.7, g: 0.5 * g });
      for (let i = 0; i < 4; i++) noise(t + 0.3 + i * 0.08 + hash(i, 31) * 0.05, { f: 500 + hash(i, 32) * 700, q: 9, a: 0.008, d: 0.07, g: 0.14 * g, sweep: 200 }); },   // and the wet pops as it lets go
    // round 13 (the rolling stomach): a muscle ring forming and rolling (a long low wringing groan that drops as it tightens), the exit
    // slamming shut, the spit-back (a pressure burst, the acid's roar through the ring, its slap and slosh after)
    ringroll: (t, g = 0.5) => { tone(t, { f: 52, f1: 31, type: "triangle", a: 0.35, d: 1.1, g: 0.8 * g, dist: 2.5 }); noise(t, { f: 260, q: 4, a: 0.4, d: 0.9, g: 0.45 * g, sweep: 90 });
      noise(t + 0.2, { f: 640, q: 6, a: 0.3, d: 0.7, g: 0.2 * g, sweep: 180 }); for (let i = 0; i < 4; i++) noise(t + 0.5 + i * 0.16 + hash(i, 101) * 0.06, { f: 450 + hash(i, 102) * 500, q: 9, a: 0.01, d: 0.08, g: 0.12 * g, sweep: 220 }); },
    shut: (t, g = 0.6) => { tone(t, { f: 66, f1: 28, a: 0.01, d: 0.45, g: 0.9 * g, dist: 3 }); noise(t, { f: 180, q: 1, type: "lowpass", a: 0.008, d: 0.3, g: 0.7 * g }); noise(t + 0.02, { f: 900, q: 3, a: 0.01, d: 0.2, g: 0.35 * g, sweep: 260 }); },
    gush: (t, g = 0.7) => { tone(t, { f: 44, f1: 24, a: 0.02, d: 0.9, g: 0.9 * g, dist: 2 }); noise(t, { f: 1800, q: 0.6, a: 0.03, d: 0.9, g: 0.75 * g, sweep: 420 }); noise(t + 0.04, { f: 520, q: 1.2, a: 0.05, d: 1.1, g: 0.6 * g, sweep: 160 });
      for (let i = 0; i < 9; i++) noise(t + 0.35 + i * 0.09 + hash(i, 103) * 0.06, { f: 380 + hash(i, 104) * 700, q: 8, a: 0.01, d: 0.1, g: 0.16 * g, sweep: 180 }); noise(t + 0.6, { f: 3000, q: 0.5, type: "highpass", a: 0.2, d: 1.2, g: 0.08 * g }); },
    slither: (t, len = 0.7) => { noise(t, { f: 950, q: 2.2, a: len * 0.4, d: len * 0.6, g: 0.1, sweep: 520, rate: 0.7 }); noise(t + 0.05, { f: 320, q: 4, a: len * 0.3, d: len * 0.6, g: 0.12, sweep: 180, rate: 0.5 }); },
    lash: (t) => { noise(t, { f: 3400, q: 1.6, a: 0.05, d: 0.1, g: 0.28, sweep: 600 }); noise(t + 0.02, { f: 700, q: 2, a: 0.04, d: 0.12, g: 0.16, sweep: 220 }); },
    wetslap: (t, g = 0.5) => { noise(t, { f: 1500, q: 0.9, a: 0.002, d: 0.07, g: 0.9 * g, sweep: 380 }); noise(t + 0.012, { f: 520, q: 4, a: 0.004, d: 0.16, g: 0.7 * g, sweep: 130 }); tone(t, { f: 150, f1: 58, a: 0.003, d: 0.13, g: 0.5 * g }); },
    creak: (t, g = 0.5) => { const n = 7; for (let i = 0; i < n; i++) { const u = i / (n - 1), tt = t + 0.34 * Math.pow(u, 0.7) + hash(i, 41) * 0.012;                                // stick and slip, the pitch climbing as the coil takes up
        tone(tt, { f: 105 + 80 * u + 20 * hash(i, 42), f1: 90 + 70 * u, type: "sawtooth", a: 0.003, d: 0.035 + 0.02 * u, g: 0.16 * g, dist: 3 }); noise(tt, { f: 800 + 500 * u, q: 7, a: 0.003, d: 0.03, g: 0.08 * g }); } },
    cut: (t) => { noise(t, { f: 5200, q: 2, a: 0.003, d: 0.1, g: 0.5, sweep: 1700 }); tone(t + 0.008, { f: 3000, f1: 2100, type: "triangle", a: 0.002, d: 0.2, g: 0.16 }); noise(t + 0.03, { f: 700, q: 4, a: 0.006, d: 0.22, g: 0.6, sweep: 150 }); tone(t + 0.03, { f: 120, f1: 50, a: 0.004, d: 0.18, g: 0.4 }); },
    sap: (t) => { noise(t, { f: 2400, q: 0.7, type: "highpass", a: 0.01, d: 0.22, g: 0.2 }); noise(t, { f: 900, q: 3, a: 0.02, d: 0.35, g: 0.3, sweep: 300 }); for (let i = 0; i < 9; i++) noise(t + 0.12 + i * 0.07 + hash(i, 51) * 0.05, { f: 600 + hash(i, 52) * 900, q: 10, a: 0.004, d: 0.05, g: 0.13 - 0.01 * i, sweep: 250 }); },
    under: (t) => { tone(t, { f: 70, f1: 34, a: 0.03, d: 0.9, g: 0.5 }); noise(t, { f: 380, q: 1, type: "lowpass", a: 0.04, d: 0.8, g: 0.5, sweep: 110 }); for (let i = 0; i < 7; i++) tone(t + 0.15 + i * 0.11 + hash(i, 61) * 0.06, { f: 240 + hash(i, 62) * 260, f1: 520 + hash(i, 62) * 300, a: 0.01, d: 0.06, g: 0.1 }); },
    bubbles: (t, n = 5) => { for (let i = 0; i < n; i++) tone(t + i * 0.16 + hash(i, 71) * 0.1, { f: 200 + hash(i, 72) * 240, f1: 430 + hash(i, 72) * 300, a: 0.012, d: 0.07, g: 0.1 }); },
    // a short low sting under the big beats: two detuned saws and a sub, in under the compressor (felt, not a flash of noise)
    sting: (t, f = 50, len = 2) => { tone(t, { f, f1: f * 0.94, type: "sawtooth", a: 0.06, d: len, g: 0.2, dist: 1.5 }); tone(t, { f: f * 1.498, f1: f * 1.42, type: "sawtooth", a: 0.09, d: len * 0.8, g: 0.1, dist: 1.5 }); tone(t, { f: f * 0.5, a: 0.04, d: len * 1.1, g: 0.3 }); },
    // --- the intensity pass: the creature's heart, her voice (fear and effort only, muffled by the flesh), the rings' groans, the slam ---
    beast: (t, g = 0.5) => { tone(t, { f: 47, f1: 29, a: 0.012, d: 0.34, g: 0.95 * g }); noise(t, { f: 140, q: 1.2, type: "lowpass", a: 0.01, d: 0.22, g: 0.55 * g });     // lub: a deep wet boom
      noise(t + 0.03, { f: 420, q: 5, a: 0.03, d: 0.18, g: 0.16 * g, sweep: 120 });                                                                                         // the slosh of it
      tone(t + 0.36, { f: 41, f1: 27, a: 0.012, d: 0.28, g: 0.6 * g }); noise(t + 0.36, { f: 110, q: 1.2, type: "lowpass", a: 0.01, d: 0.2, g: 0.35 * g }); },               // dub
    cry: (t, kind = 0) => { const k = Math.floor(kind), sp = [[460, 380, 0.55, 0.32], [560, 430, 0.32, 0.22], [600, 470, 0.95, 0.42], [380, 300, 0.4, 0.22]][k] || [460, 380, 0.55, 0.32];   // 0 cry, 1 whimper, 2 scream (stifled), 3 sob/effort
      const [f0, f1, len, g] = sp, lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500; lp.Q.value = 0.6;   // through the flesh: no clear voice, a throat sound
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0 * 0.92, t); o.frequency.linearRampToValueAtTime(f0 * 1.06, t + len * 0.18); o.frequency.exponentialRampToValueAtTime(f1, t + len);
      const vb = ctx.createOscillator(); vb.frequency.value = 7.5 + 2 * k; const vg = ctx.createGain(); vg.gain.value = f0 * 0.035; vb.connect(vg); vg.connect(o.frequency);   // a shaking voice
      const gn = ctx.createGain(); env(gn, t, 0.04, g, len);
      for (const [ff, q, a] of [[720, 6, 1], [1180, 8, 0.55], [2500, 9, 0.18]]) { const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = ff * (k === 2 ? 1.08 : 1); b.Q.value = q; const bg = ctx.createGain(); bg.gain.value = a; o.connect(b); b.connect(bg); bg.connect(lp); }
      lp.connect(gn); out(gn); o.start(t); vb.start(t); o.stop(t + len + 0.1); vb.stop(t + len + 0.1);
      noise(t, { f: 1600, q: 1.5, a: 0.02, d: len * 0.8, g: 0.05 + 0.04 * (k === 2), rate: 0.9 }); },                                                                        // breath under the voice
    gasp: (t, g = 0.5) => { noise(t, { f: 1700, q: 1.8, a: 0.04, d: 0.24, g: 0.32 * g, sweep: 2600 }); noise(t + 0.02, { f: 900, q: 3, a: 0.05, d: 0.2, g: 0.18 * g, sweep: 1500 }); },   // a ragged in-breath
    groan: (t, g = 0.5) => { tone(t, { f: 39, f1: 52, type: "sawtooth", a: 0.18, d: 0.75, g: 0.42 * g, dist: 3 }); noise(t, { f: 190, q: 5, a: 0.15, d: 0.7, g: 0.4 * g, sweep: 260, rate: 0.5 });   // the ring's muscle taking up
      for (let i = 0; i < 4; i++) noise(t + 0.25 + i * 0.11 + hash(Math.floor(t * 7) + i, 95) * 0.05, { f: 600 + hash(i, 96 + Math.floor(t)) * 500, q: 10, a: 0.004, d: 0.05, g: 0.1 * g, sweep: 240 }); },   // and creaking
    slam: (t) => { const k = SND20 ? 0.6 : 1;   // (snd20: 2.4 x full scale into the bus compressor; a little under)
      tone(t, { f: 58, f1: 21, a: 0.003, d: 1.3, g: 1.0 * k, dist: 1.6 }); noise(t, { f: 95, q: 0.9, type: "lowpass", a: 0.003, d: 0.9, g: 0.9 * k }); noise(t, { f: 900, q: 0.8, a: 0.002, d: 0.08, g: 0.5 * k });
      if (stunD) { const d = stunD.gain, w = stunW.gain; for (const [p, a, b] of [[d, 1, 0], [w, 0, 1]]) { p.cancelScheduledValues(t); p.setValueAtTime(a, t); p.linearRampToValueAtTime(b, t + 0.05); p.setValueAtTime(b, t + 0.5); p.linearRampToValueAtTime(a, t + 2.4); } }
      else if (stun) { const f = stun.frequency; f.cancelScheduledValues(t); f.setValueAtTime(20000, t); f.exponentialRampToValueAtTime(240, t + 0.04); f.setValueAtTime(240, t + 0.5); f.exponentialRampToValueAtTime(20000, t + 2.6); }   // her ears shut ...
      const o = ctx.createOscillator(); o.frequency.value = SND20 ? 2850 : 3720; const o2 = ctx.createOscillator(); o2.frequency.value = SND20 ? 2868 : 3745; const gn = ctx.createGain(); env(gn, t + 0.05, SND20 ? 0.25 : 0.12, SND20 ? 0.016 : 0.045, SND20 ? 2.2 : 2.9);   // ... and ring (snd20: lower, softer, slower in: it was the film's one piercing tone, 3.7 kHz for 1.8 s)
      o.connect(gn); o2.connect(gn); gn.connect(vear || bus.ear); const ts = SND20 ? t + 0.05 : t; o.start(ts); o2.start(ts); o.stop(t + 3.2); o2.stop(t + 3.2); },   // (snd20: THE crunch at the slam: the ring's gain node sat at its default 1 until its envelope began 50 ms after the oscillators: two full-scale 3.7 kHz tones straight to the master for 50 ms, +5.9 dBFS, 422 samples flat-topped. They start with the envelope now)
    // round 11 (07e): the shapes in the wall. A muffled chorus of throats (formant-filtered saws a semitone or less apart) swelling up
    // under the flesh as the wall lights from behind, a low sub under it; `g` < 1 is the faint hint (one or two voices, short)
    walls: (t, g = 1) => { const n = g < 0.7 ? 2 : 5, len = g < 0.7 ? 1.4 : 3.2, lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.Q.value = 0.5;
      const gn = ctx.createGain(); env(gn, t, len * 0.35, 0.16 * g, len); lp.connect(gn); out(gn);
      for (let i = 0; i < n; i++) { const f0 = [196, 207.6, 233, 185, 277][i], o = ctx.createOscillator(); o.type = "sawtooth";
        o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (1.02 + 0.02 * hash(i, 121)), t + len * 0.4); o.frequency.exponentialRampToValueAtTime(f0 * 0.82, t + len);   // a moan that sags
        const vb = ctx.createOscillator(); vb.frequency.value = 4.5 + 1.7 * hash(i, 122); const vg = ctx.createGain(); vg.gain.value = f0 * 0.02; vb.connect(vg); vg.connect(o.frequency);
        for (const [ff, q, a] of [[600, 5, 1], [1000, 7, 0.45]]) { const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = ff * (0.9 + 0.2 * hash(i, 123)); b.Q.value = q; const bg = ctx.createGain(); bg.gain.value = a / n; o.connect(b); b.connect(bg); bg.connect(lp); }
        const st = t + 0.12 * i * hash(i, 124); o.start(st); vb.start(st); o.stop(t + len + 0.2); vb.stop(t + len + 0.2); }
      tone(t, { f: 36, f1: 31, a: len * 0.4, d: len * 0.7, g: 0.35 * g }); noise(t, { f: 300, q: 1.5, type: "lowpass", a: len * 0.4, d: len * 0.6, g: 0.12 * g, rate: 0.4 }); },
    clench: (t) => { tone(t, { f: 60, f1: 28, type: "triangle", a: 0.3, d: 2.6, g: 0.5, dist: 2 }); noise(t, { f: 260, q: 2, type: "lowpass", a: 0.4, d: 2.4, g: 0.5 }); },
    // --- round 15 (pol15a): the gut-sound one-shots (GUTSND; nothing calls them under classic). `X` is the option's mix (GS_MIX) ---
    // a ring gathering on her: the muscle taking up (a low groan rising into it), a stick-slip creak of the wall, a wet squelch as it seals
    g_ron: (t, g = 0.7) => { const k = g * X().ring; tone(t, { f: 41, f1: 49, type: "triangle", a: 0.3, d: 0.75, g: 0.24 * k, dist: 2.2 }); noise(t, { f: 210, q: 4, a: 0.25, d: 0.6, g: 0.26 * k, sweep: 120, rate: 0.5 });
      const n = 6 + Math.round(4 * X().heavy); for (let i = 0; i < n; i++) { const u = i / (n - 1), tt = t + 0.12 + 0.45 * Math.pow(u, 0.75) + hash(i, 161 + Math.floor(t * 3)) * 0.015;
        tone(tt, { f: 82 + 70 * u + 14 * hash(i, 162), f1: 70 + 60 * u, type: "sawtooth", a: 0.003, d: 0.03 + 0.02 * u, g: 0.09 * k, dist: 3 }); }
      noise(t + 0.4, { f: 760, q: 4, a: 0.02, d: 0.24, g: 0.34 * k * X().wet ** 0.5, sweep: 190 }); },
    // the ring rolling over her middle: the wring. A deep pressure push, the flesh mass moving, a run of squelches falling in pitch, a mucus
    // squeak or two; heavy: a second run and a sinew creak; synth: a chord stab
    g_rpass: (t, g = 0.7) => { const k = g * X().ring, w = X().wet ** 0.5; tone(t - 0.1, { f: 37, f1: 26, a: 0.18, d: 0.95, g: 0.36 * k }); noise(t - 0.05, { f: 170, q: 0.9, type: "lowpass", a: 0.15, d: 0.7, g: 0.38 * k, rate: 0.6 });
      const n = 4 + 3 * X().heavy; for (let i = 0; i < n; i++) { const tt = t + 0.03 + i * 0.075 + hash(i, 171 + Math.floor(t * 5)) * 0.05; noise(tt, { f: 950 - 90 * i + 200 * hash(i, 172), q: 4 + 3 * hash(i, 173), a: 0.006, d: 0.1 + 0.05 * hash(i, 174), g: (0.32 - 0.025 * i) * k * w, sweep: 170 }); }
      for (let i = 0; i < 1 + X().heavy; i++) tone(t + 0.18 + 0.21 * i, { f: 980 + 260 * hash(i, 175 + Math.floor(t)), f1: 620, a: 0.01, d: 0.07, g: 0.028 * k * w });
      if (X().heavy) { FX.creak(t + 0.1, 0.55 * k); noise(t + 0.3, { f: 300, q: 7, a: 0.03, d: 0.35, g: 0.25 * k, sweep: 90 }); }
      if (X().synth) synthStab(t, 0.5 * g); },
    // the ring letting go off her feet: the wall unsticking (a sucking slurp rising, wet pops), air drawn in
    g_roff: (t, g = 0.7) => { const k = g * X().ring, w = X().wet ** 0.5; noise(t, { f: 240, q: 3, a: 0.07, d: 0.3, g: 0.3 * k * w, sweep: 1150 });
      const n = 4 + Math.round(3 * X().heavy); for (let i = 0; i < n; i++) { const tt = t + 0.05 + 0.4 * hash(i, 181 + Math.floor(t * 7)), f = 280 + 380 * hash(i, 182); tone(tt, { f, f1: f * 1.9, a: 0.002, d: 0.018, g: 0.1 * k * w }); }
      noise(t + 0.06, { f: 2600, q: 0.6, type: "highpass", a: 0.05, d: 0.35, g: 0.035 * k }); },
    // her breath catching as it closes on her: a short sharp in-breath bitten off (a tiny glottal stop); fear and effort, no voice
    g_catch: (t, g = 0.7) => { const k = (0.6 + 0.4 * g) * X().her; noise(t, { f: 1900, q: 2, a: 0.012, d: 0.075, g: 0.12 * k, sweep: 2400 }); noise(t + 0.08, { f: 300, q: 1, type: "lowpass", a: 0.002, d: 0.025, g: 0.07 * k }); },
    // her gasp in the slack: a ragged in-breath (three catches rising), the breath out after it, a little voicing (effort)
    g_gasp: (t, g = 0.7) => { const k = (0.35 + 0.65 * g) * X().her, n = g < 0.5 ? 1 : 3; for (let i = 0; i < n; i++) noise(t + i * 0.09, { f: 1100 + 450 * i, q: 1.8, a: 0.03, d: 0.11 + 0.05 * i, g: (0.16 + 0.04 * i) * k, sweep: 1900 + 400 * i });
      if (g >= 0.5) { voice(t + 0.02, 205, 250, 0.4, 0.018 * k); noise(t + 0.52, { f: 820, q: 1.4, a: 0.06, d: 0.42, g: 0.09 * k, sweep: 560 }); } },
    // the crush against the shut exit: a long sub swell, the muscle's compressed groan, a dense stick-slip creak climbing, squelches
    // forced out round her, her strained effort under it (muffled, trembling)
    g_crush: (t, g = 1) => { const k = g * X().ring; tone(t, { f: 31, f1: 25, a: 0.35, d: 1.4, g: 0.6 * k }); tone(t, { f: 44, f1: 34, type: "sawtooth", a: 0.25, d: 1.1, g: 0.22 * k, dist: 4 });
      noise(t, { f: 140, q: 0.8, type: "lowpass", a: 0.3, d: 1.2, g: 0.4 * k, rate: 0.5 });
      for (let i = 0; i < 12; i++) { const u = i / 11, tt = t + 0.1 + 0.85 * Math.pow(u, 0.8) + hash(i, 191) * 0.02; tone(tt, { f: 70 + 80 * u, f1: 62 + 70 * u, type: "sawtooth", a: 0.003, d: 0.04, g: 0.1 * k, dist: 3 }); }
      for (let i = 0; i < 6; i++) noise(t + 0.25 + i * 0.12 + hash(i, 192) * 0.06, { f: 520 + 500 * hash(i, 193), q: 8, a: 0.008, d: 0.12, g: 0.15 * k * X().wet ** 0.5, sweep: 150 });
      voice(t + 0.15, 172, 160, 0.9, 0.022 * X().her); },
    // the spit-back: the pressure lets go: a sub kick, a burst that opens and closes, the body of the gush, the slosh after (slaps and
    // bloops), a flare of the acid's fizz; heavy: a second surge
    g_gush: (t, g = 1) => { const k = g * X().sfx; tone(t, { f: 62, f1: 23, a: 0.004, d: 0.6, g: 0.75 * k }); noise(t, { f: 380, q: 0.7, type: "lowpass", a: 0.02, d: 0.28, g: 0.55 * k, sweep: 3200 });
      noise(t + 0.08, { f: 1100, q: 0.7, a: 0.05, d: 1.3, g: 0.42 * k, sweep: 260 }); noise(t + 0.1, { f: 420, q: 1.5, a: 0.08, d: 1.4, g: 0.35 * k, sweep: 110 });
      for (let i = 0; i < 8; i++) FX.wetslap(t + 0.45 + i * 0.16 + hash(i, 201) * 0.08, (0.42 - 0.04 * i) * k);
      for (let i = 0; i < 14; i++) bloop(t + 0.3 + 1.4 * hash(i, 202), 0.08 * k, 140 + 260 * hash(i, 203));
      noise(t + 0.4, { f: 3400, q: 0.5, type: "highpass", a: 0.3, d: 2.0, g: 0.06 * k * X().acid });
      if (X().heavy) { noise(t + 0.55, { f: 800, q: 0.8, a: 0.06, d: 0.9, g: 0.3 * k, sweep: 200 }); tone(t + 0.55, { f: 48, f1: 26, a: 0.01, d: 0.5, g: 0.45 * k }); } },
    // the whole chamber closing in: a long groan from all round (left and right), creaks on both sides, a slow low swell
    g_clamp: (t, g = 1) => { const k = g * X().ring, P = PAN;
      for (const sd of [-0.7, 0.7]) { PAN = sd; tone(t + (sd > 0 ? 0.13 : 0), { f: sd > 0 ? 45 : 43, f1: 35, type: "sawtooth", a: 0.7, d: 2.3, g: 0.17 * k, dist: 3 });
        for (let i = 0; i < 7; i++) { const u = i / 6, tt = t + 0.5 + 1.6 * u + hash(i, 211 + (sd > 0)) * 0.1; tone(tt, { f: 95 + 50 * u, f1: 85 + 40 * u, type: "sawtooth", a: 0.003, d: 0.035, g: 0.07 * k, dist: 3 }); } }
      PAN = P; noise(t, { f: 120, q: 0.8, type: "lowpass", a: 0.9, d: 2.2, g: 0.4 * k, rate: 0.4 }); tone(t, { f: 30, f1: 27, a: 1, d: 2, g: 0.4 * k }); },
    // her stillness: the chamber settling in on her, a long low breath out of the flesh
    g_still: (t) => { noise(t, { f: 260, q: 0.7, type: "lowpass", a: 0.5, d: 2.2, g: 0.26, sweep: 70, rate: 0.4 }); tone(t, { f: 38, f1: 29, a: 0.4, d: 2.4, g: 0.32 }); },
    // the dark: one last heartbeat of the creature, felt more than heard, alone in the silence
    // (snd20) the black is near silence, not no sound: the creature's gut, slow and far off, under the silence beat (past the duck, as g_black; A = real seconds)
    g_floor: (t, len = 1.9) => { OUTB = gs.late; for (let u = 0; u < len; u += 0.6) noise(t + u, { f: 240, q: 0.7, type: "lowpass", a: 0.3, d: 1.2, g: 0.085, rate: 0.5 }); tone(t + 0.1, { f: 62, f1: 55, a: 0.5, d: len, g: 0.02 }); },   // (content up to ~240 Hz: a phone speaker has nothing below 150)
    g_black: (t) => { OUTB = gs.late; tone(t, { f: 44, f1: 27, a: 0.012, d: 0.45, g: 0.5 * X().heart }); noise(t, { f: 90, q: 0.9, type: "lowpass", a: 0.01, d: 0.3, g: 0.3 * X().heart });
      tone(t + 0.42, { f: 39, f1: 26, a: 0.012, d: 0.4, g: 0.26 * X().heart }); OUTB = null; },   // (past the muffle and the silence's duck)
  };
  // round 15 (pol15a) helpers: the option's mix; a muffled voiced effort (her throat through the flesh: a saw through two formants, a
  // shake); the acid's bubbles (a pop: a tiny rising chirp; a bloop: a low rising sine, dulled); the wet crackle under a ring (a short
  // narrow squelch); the synth option's chord stab and bass note; the creature's heart (deeper; dulled and louder by q, the squeeze)
  const X = () => GS_MIX[mode] || GS_MIX.full;
  function voice(t0, f0, f1, len, g) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + len);
    const vb = ctx.createOscillator(); vb.frequency.value = 7.2; const vg = ctx.createGain(); vg.gain.value = f0 * 0.03; vb.connect(vg); vg.connect(o.frequency);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1300; const gn = ctx.createGain(); env(gn, t0, len * 0.3, g, len * 0.7);
    for (const [ff, q, a] of [[650, 6, 1], [1150, 8, 0.5]]) { const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = ff; b.Q.value = q; const bg = ctx.createGain(); bg.gain.value = a; o.connect(b); b.connect(bg); bg.connect(lp); }
    lp.connect(gn); out(gn); o.start(t0); vb.start(t0); o.stop(t0 + len + 0.1); vb.stop(t0 + len + 0.1); }
  const pop = (t0, g, f) => tone(t0, { f, f1: f * 1.7, a: 0.0015, d: 0.012 + 0.01 * (f < 1500), g });
  function bloop(t0, g, f) { if (!vAsk(t0, t0 + 0.1, g)) return; const o = ctx.createOscillator(); o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 2.1, t0 + 0.07); const gn = ctx.createGain(); env(gn, t0, 0.008, g, 0.07);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700; o.connect(lp); lp.connect(gn); out(gn); o.start(t0); o.stop(t0 + 0.12); }
  const wtick = (t0, g, f) => noise(t0, { f, q: 3.5 + 4 * rnd(), a: 0.003, d: 0.02 + 0.04 * rnd(), g, sweep: f * 0.45 });
  function synthStab(t0, g) { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 6; lp.frequency.setValueAtTime(2600, t0); lp.frequency.exponentialRampToValueAtTime(320, t0 + 0.7);
    const gn = ctx.createGain(); env(gn, t0, 0.006, g * 0.08, 0.8); lp.connect(gn); gn.connect(score.af);
    for (const f of [146.83, 174.61, 220, 261.63]) for (const dt of [1, 1.006]) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f * dt; o.connect(lp); o.start(t0); o.stop(t0 + 0.9); } }
  function bass(t0, f, len, g) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; const o2 = ctx.createOscillator(); o2.type = "square"; o2.frequency.value = f * 0.5;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 4; lp.frequency.setValueAtTime(900, t0); lp.frequency.exponentialRampToValueAtTime(150, t0 + len);
    const gn = ctx.createGain(); env(gn, t0, 0.005, g, len); o.connect(lp); o2.connect(lp); lp.connect(gn); gn.connect(score.sg); o.start(t0); o2.start(t0); o.stop(t0 + len + 0.05); o2.stop(t0 + len + 0.05); }
  function gBeast(t0, g, q) { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700 - 480 * q; lp.Q.value = 0.7; const gn = ctx.createGain(); gn.gain.value = 1; lp.connect(gn); out(gn);
    const hit = (tt, f, f1, a, dd) => { const o = ctx.createOscillator(); o.frequency.setValueAtTime(f, tt); o.frequency.exponentialRampToValueAtTime(f1, tt + dd); const og = ctx.createGain(); env(og, tt, 0.012, a, dd); o.connect(og); og.connect(lp); o.start(tt); o.stop(tt + dd + 0.05);
      const s = ctx.createBufferSource(); s.buffer = NB; s.playbackRate.value = 0.5; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 130; const sg = ctx.createGain(); env(sg, tt, 0.01, a * 0.6, dd * 0.6);
      s.connect(fl); fl.connect(sg); sg.connect(lp); s.start(tt); s.stop(tt + dd); };
    const k = g * (1 + 0.9 * q) * X().heart; hit(t0, 52, 29, 0.62 * k, 0.4); hit(t0 + 0.34, 45, 27, 0.4 * k, 0.32);
    noise(t0 + 0.03, { f: 380, q: 5, a: 0.03, d: 0.2, g: 0.12 * k * (1 - 0.6 * q), sweep: 110 }); }
  /* round 15 (pol15a): the gut-sound beds, once a frame after v36's (not under classic). gt: scene time; gin: she is taken, inside, playing.
     q: the squeeze on her now (gsHer), hold: her breath held (gsHold); sil: the silence that falls from T_STILL, then the dark (T_BLACK ..
     T_BONES: nothing but the last heartbeat); the drone and the blood-rush; the strain of her held breath; the crackle under the rings and
     the acid's bubbles (scheduled a little ahead on the audio clock, a seeded random stream); synth: the score held up through the gut and
     its bass pulse on the creature's heart (two notes a beat); dread: the beds breathe with the rings (near silence in the slack). */
  function gsUpdate(dt, p) {
    const gt = p.gt || 0, gin = !!p.gin, Xm = X(), q = gin ? gsHer(gt) : 0, hold = gin ? gsHold(gt) : 0;
    gs.q = q; gs.hold = hold;
    const sil = gin ? 1 - 0.75 * sm(tsto(T_STILL, 0.15), T_BLACK - 0.1, gt) : 1, dark = gin ? sm(T_BLACK - 0.12, T_BLACK - 0.02, gt) * (1 - sm(T_BONES - 0.15, T_BONES + 0.35, gt)) : 0;
    glide(gs.duck.gain, sil * (1 - 0.985 * dark), dark > 0.01 ? 0.015 : 0.08);
    const ins = clamp(p.inside || 0, 0, 1);
    glide(gs.dr.gain, 0.16 * Xm.drone * ins * (0.8 + 0.4 * (p.tension || 0)) * (1 - 0.6 * (1 - sil)), 0.3);
    const pb = beastBeat(gt).pulse; glide(gs.rush.g.gain, 0.11 * Xm.drone * ins * (0.35 + 0.9 * pb) * (0.6 + 0.6 * q), 0.03); glide(gs.rush.fl.frequency, 95 + 60 * pb, 0.03);
    glide(gs.slurp.g.gain, 0.09 * Xm.heavy * ins * (0.4 + q), 0.2);
    const pan = clamp(p.panic || 0, 0, 1); glide(gs.strain.g.gain, (SND20 ? 0 : 0.012) * Xm.her * hold * (0.4 + 0.6 * pan) * (p.breathAmt > 0.01 || hold > 0 ? 1 : 0) * sil, 0.06); glide(gs.strain.trm.gain, 0.008 * hold, 0.1);
    glide(bus.sfx.gain, Xm.dread && gin ? 0.45 + 0.55 * Math.max(q, 1 - sil) : 1, 0.15);   // (dread: the effects too fall away in the slack)
    if (Xm.dread) glide(bus.amb.gain, 0.42 * (gin ? 0.25 + 0.75 * Math.max(q, 1 - sil) : 1), 0.12); else glide(bus.amb.gain, gin ? 0.42 : 0.5, 0.2);
    // the scheduled texture: crackle (density by the squeeze), pops and bloops (by the acid)
    const T1 = now() + 0.12, live = gin && !p.paused, wetD = live && gt < T_BLACK ? Xm.wet * (q > 0.05 ? 2 + 26 * q : 0.6) : 0, acid = live ? clamp(p.acid || 0, 0, 1) : 0, popD0 = Xm.acid * acid * 55, popD = SND20 ? Math.min(popD0, SND_LITE ? 14 : 32) : popD0, popG = SND20 && popD0 > 0.01 ? Math.pow(popD0 / popD, 0.5) : 1, blpD = Xm.acid * (0.4 + 3.5 * acid) * (acid > 0.03 ? 1 : 0) * (SND_LITE ? 0.6 : 1), txL = SND_LITE ? 0.5 : 1;
    const step = (key, d, fn) => { if (d <= 0.01) { gs[key] = 0; return; } if (gs[key] < now()) gs[key] = now() + 0.02 + rnd() * 0.05; while (gs[key] < T1) { fn(gs[key]); gs[key] += -Math.log(1 - rnd() * 0.999) / d; } };
    if (SND20 && !GR.pop) grainBeds();
    if (SND20 && GR.pop) { const st = (g, v) => g.gain.setTargetAtTime(v, now(), 0.06);
      st(GR.wet, wetD > 0.01 ? Math.sqrt(Math.min(wetD, 28) / 18) * (0.5 + 0.5 * q) * sil * (1 + 1.4 * Xm.heavy) : 0); st(GR.pop, popD0 > 0.01 ? Math.sqrt(Math.min(popD0, 55) / 30) * sil : 0); st(GR.blp, blpD > 0.01 ? Math.sqrt(blpD / 3.5) * sil : 0); }
    else {
    step("nWet", wetD * txL, (tt) => wtick(tt, (0.12 + 0.18 * rnd()) * (0.5 + 0.5 * q) * sil * (1 + 1.4 * Xm.heavy) * (SND_LITE ? 1.35 : 1), 700 + 1900 * rnd()));
    step("nPop", popD, (tt) => pop(tt, (0.012 + 0.03 * rnd() * rnd()) * sil * popG, 1300 + 3200 * rnd()));
    step("nBlp", blpD, (tt) => bloop(tt, (0.05 + 0.07 * rnd()) * sil, 120 + 260 * rnd()));
    }
    if (Xm.synth && live) { const ph2 = Math.floor(beastBeat(gt).ph * 2); if (gs.bassLast >= 0 && ph2 === gs.bassLast + 1 && gt < T_STILL) { const strong = ph2 % 2 === 0; bass(now() + 0.01, strong ? 36.71 : 73.42, 0.22, (0.5 + 0.4 * q) * (strong ? 1 : 0.6)); } gs.bassLast = ph2; }
    else gs.bassLast = -1;
  }
  /* (snd20) the one-shots' bus: every voice of this "epoch" goes through vbus (and the ear-ring through vear); cut() fades the epoch out in
     ~40 ms and opens a new one, so nothing rings on over a seek or a pause, and what was scheduled ahead is silenced with it */
  function newVoices() { if (!vduck) { vduck = ctx.createGain(); vduck.connect(bus.sfx); } vbus = ctx.createGain(); vbus.connect(vduck); hbus = ctx.createGain(); hbus.connect(bus.sfx); bbus = ctx.createBiquadFilter(); bbus.type = "lowpass"; bbus.frequency.value = 650; bbus.Q.value = 0.5; bbus.connect(vbus);   /* (the background layer: the last act's crowd, dull and far) */ vear = ctx.createGain(); vear.connect(bus.ear); }
  function cut() { if (api.rec) api.rec.push({ k: "x", rt: recT }); if (!ctx || !vbus) return; const t0 = now();
    for (const g of [vbus, vear, hbus]) { g.gain.setValueAtTime(1, t0); g.gain.linearRampToValueAtTime(0, t0 + 0.04); }
    newVoices(); if (stunD) { for (const [p, v] of [[stunD.gain, 1], [stunW.gain, 0]]) { p.cancelScheduledValues(t0); p.setTargetAtTime(v, t0, 0.03); } } gs.nWet = gs.nPop = gs.nBlp = 0; score.next = 0; beastLast = -1; }
  function fire(name, ...args) { if (!ctx || !S.sound) return; try { FX[name](now() + 0.01 + CUEW, ...args); } catch (e) { if (window.__sndErr) window.__sndErr(name, e); } }
  function firePan(pan, name, ...args) { PAN = pan || 0; fire(name, ...args); PAN = 0; }
  /* a scene cue (17_game fireCues): ct its scene time, where (her/sto/pit) for the option's mix (gsCueGain); the g_ ones are round 15's */
  function cue(ct, where, pan, name, arg, when = 0, mix = 1) { if (api.rec) api.rec.push({ k: "c", rt: recT, ct, where, pan, name, arg, w: when, m: mix });   // (snd20: when = real seconds ahead of now; mix = the cue's gain in the mix pass, 17 cueMix)
    const bgc = mix < 0; mix = Math.abs(mix); if (name.startsWith("g_") && mode === "classic") return; const g = gsCueGain(mode, ct, name, where) * mix; if (g <= 0) return; CUEG = g; CUEW = Math.max(0, when); CUEK = 0; CUEN = !SND20 || mix >= 1 ? 99 : SND_LITE ? (mix < 0.5 ? 1 : 2) : mix < 0.8 ? 2 : 3;
    // (snd20 mix) her voice (cries, gasps) on its own bus, the other one-shots dipped 4 dB under it for its length: she is never buried
    const hv = SND20 && hbus && where === "her" && (name === "cry" || name === "gasp" || name === "g_gasp" || name === "ev_ugh"); const sv = SND20 && hbus && (name === "say" || name === "tail" || name === "pant" || name === "ev_swallow" || name === "ev_drag" || name === "ev_ah" || name === "ev_teeth" || name === "ev_cutcry");   // (her lines and scream tails: her bus, no dip of the rest)
    if (hv && ctx) { OUTB = hbus; CUEG = g * 1.15; const t0 = now() + 0.01 + CUEW; vduck.gain.setTargetAtTime(0.63, Math.max(now(), t0 - 0.03), 0.03); vduck.gain.setTargetAtTime(1, t0 + (name === "cry" ? 0.5 : 0.3), 0.14); }
    if (sv) OUTB = hbus; else if (bgc && !hv && bbus) OUTB = bbus; firePan(pan, name, arg); OUTB = null; CUEG = 1; CUEW = 0; CUEN = 99; CUEK = 0; }
  function setMode(m) { if (!GS_MIX[m] && m !== "classic") return; mode = m; if (ctx) { gs.route(m !== "classic"); if (m === "classic") gsQuiet(); } }
  function gsQuiet() { glide(gs.duck.gain, 1); glide(bus.sfx.gain, 1); for (const n of [gs.dr, gs.rush.g, gs.slurp.g, gs.strain.g]) glide(n.gain, 0); glide(bus.amb.gain, 0.5); gs.nWet = gs.nPop = gs.nBlp = 0; gs.bassLast = -1; gs.q = gs.hold = 0; }
  const glide = (param, v, tc = 0.05) => param.setTargetAtTime(v, ctx.currentTime, tc);
  /* beds, once a frame. panic 0..1 (her face and body: 17_game) drives the heart and the breath; flesh 0..1 the stomach's churn, crush 0..1 the
     wave squeezing down it right now, acid 0..1 the pool's hiss, tension 0..1 the rising tone, muffle 0..1 the ear going under. */
  function update(dt, prm) { if (api.rec) api.rec.push({ k: "u", rt: recT, dt, p: Object.assign({}, prm) }); recT += prm.rdt || dt; updateBeds(dt, prm); }   // (rdt: the frame's real length where it is over the beds' 0.05 s step: the recording's stamps stay real time at low frame rates)
  function updateBeds(dt, { gt = 0, gin = false, esc = -1, dyn = 1, crickets, drone, wind, heartRate, heartAmt, panic = 0, breathAmt = 0, flesh = 0, crush = 0, acid = 0, tension = 0, strain = 0, strainHz = 9, muffle = 0, score: scoreAmt = 0, inside = 0, beast = 0, beastPh = 0, beastPan = 0, paused = false }) {
    if (!ctx) return;
    if (SND20) { pauseS += ((paused ? 1 : 0) - pauseS) * Math.min(1, dt * (paused ? 5 : 9)); }
    if (SND20 && gs.pre) gs.pre.gain.setTargetAtTime((SND_LITE ? 0.9 : 1) * dyn, now(), 0.025);   // (the film's dynamics, 17 dynAt: a hush before each of the four big moments, the moment itself over the rest)   // (snd20: paused, or the film over: the mix sinks to a quiet bed, back up in a breath)
    master.gain.value += ((S.sound ? S.vol : 0) * (1 - 0.8 * pauseS) - master.gain.value) * Math.min(1, dt * 6);
    const nc = mode !== "classic" && gin, bk = nc ? (mode === "dread" ? 0.35 : 0.6) : 1;   // (round 15: in the gut the options carry their own body drone; v36's beds sit lower under it)
    // (and in the gut the options loosen the bus compressor: v36's -14 dB at 6:1 with its makeup gain held every bed up against the hits;
    //  -9 dB at 3:1 with a softer knee leaves the dynamics to the mix and the peaks to the limiter)
    { const c = gs.comp; glide(c.threshold, nc ? -9 : -14, 0.4); glide(c.ratio, nc ? 3 : 6, 0.4); glide(c.knee, nc ? 10 : 30, 0.4); }
    amb.cg.gain.value = crickets * 0.06; amb.dg.gain.value = drone * 0.35 * (nc ? 0.3 : 1); amb.wg.gain.value = 0.05 + wind * 0.12;
    if (SND20) { amb.cg.gain.value *= 1.7; amb.wg.gain.value *= 2.2; if (!gin && gt >= T_BONES) amb.dg.gain.value *= 0.4; if (esc > 0) { const k = 1 + 1.2 * sm(0.8, 3, esc); amb.cg.gain.value *= k; amb.wg.gain.value *= k; }   /* (an ending outside: the night comes up as the maw falls quiet) */ if (!gin && gt >= T_AFTER) { const k = 1 + 0.8 * sm(T_AFTER, T_AFTER + 1.5, gt); amb.cg.gain.value *= k; amb.wg.gain.value *= k; } }   // (snd20 mix: the jungle was 32 dB under the finale; "Later" was a flat saw drone as loud as the hunt)
    let mf = Math.min(260 + 17700 * Math.pow(1 - clamp(muffle, 0, 1), 3), 18000 - 15000 * clamp(inside, 0, 1));
    if (mode !== "classic" && gin) mf = Math.min(mf, 240 + 2800 * Math.pow(1 - sm(tsto(T_STILL, 0.1), T_BLACK, gt), 2));   // (round 15: the silence closing in, T_STILL .. T_BLACK)
    if (SND20 && gin && mode !== "classic" && gt > T_FLOOD && gt < T_BLACK) mf = Math.min(mf, 3000 * Math.pow(500 / 3000, sm(T_FLOOD, T_SUB, gt)));   // (the flood: everything sinks under with her, 3 kHz > 500 Hz as she goes under at T_SUB)
    glide(muf.frequency, mf, 0.08);   // inside: dull, boomy (the body's tail below)
    glide(rev.send.gain, 0.5 * clamp(inside, 0, 1), 0.2);
    // the creature's heart: a lub-dub each time its phase (beastBeat, scene time) crosses a beat; nothing on a seek
    const bi = Math.floor(beastPh); if (beast > 0.01 && bi !== beastLast && beastLast >= 0 && bi - beastLast === 1) { PAN = beastPan; try { if (mode !== "classic" && gin) gBeast(now() + 0.01, beast, gs.q); else FX.beast(now() + 0.01, beast); } catch (e) {} PAN = 0; } beastLast = bi;
    glide(amb.churn.g.gain, (0.1 * flesh + 0.3 * crush) * bk); glide(amb.churn.fl.frequency, 170 + 260 * crush); glide(amb.wet.g.gain, (0.02 * flesh + 0.14 * crush) * (nc ? 0.5 + 0.5 * X().wet ** 0.5 : 1)); glide(amb.wet.fl.frequency, 620 - 360 * crush);
    glide(amb.hiss.g.gain, 0.05 * acid, 0.15); glide(amb.fizz.g.gain, 0.05 * acid * acid, 0.15);
    glide(amb.tg.gain, 0.085 * tension * (nc ? 0.7 : 1), 0.2); glide(amb.tn1.frequency, 55 * (1 + 0.16 * tension), 0.2); glide(amb.tn2.frequency, 82.9 * (1 + 0.19 * tension), 0.2);   // the fifth creeps sharp as it climbs
    glide(amb.grg.gain, 0.16 * strain, 0.25); glide(amb.trG.gain, 0.12 * strain, 0.25); glide(amb.crk.g.gain, 0.09 * strain, 0.25); glide(amb.trG2.gain, 0.08 * strain, 0.25);
    glide(amb.trLfo.frequency, strainHz, 0.1); glide(amb.gr.frequency, 33 + 6 * strain, 0.3); glide(amb.crk.fl.frequency, 330 + 140 * strain, 0.3);
    // heart: phase-accumulated so the rate can change under it; a harder second thump as she panics
    panicS += (panic - panicS) * Math.min(1, dt * 3);
    if (heartAmt > 0.01) { heart.ph += dt * heartRate / 60; if (heart.ph >= 1) { heart.ph %= 1; const t0 = now(), g = heartAmt * (0.42 + 0.2 * panicS) * (nc ? (mode === "dread" ? 0.25 : 0.35) : 1);   // (round 15: her own racing heart sits under the creature's in the gut)
       
        tone(t0, { f: 64, f1: 40, a: 0.01, d: 0.16, g }); tone(t0 + Math.max(0.1, 0.28 * 60 / heartRate), { f: 54, f1: 36, a: 0.01, d: 0.14, g: g * 0.7 }); } } else heart.ph = 0.9;
    // breath: in (bright, short) and out (lower, longer); faster and shallower with panic, held when she is under
    const amt = clamp(breathAmt, 0, 1), rate = 0.42 + 2.1 * panicS;
    breath.ph = (breath.ph + dt * rate) % 1;
    const inn = breath.ph < 0.42, u = inn ? breath.ph / 0.42 : (breath.ph - 0.42) / 0.58, e = Math.pow(Math.sin(Math.PI * u), 1.5);
    glide(breath.g.gain, amt * e * (inn ? 0.085 : 0.06) * (0.6 + 0.6 * panicS) * (mode !== "classic" ? (1 - gs.hold) * X().her : 1), 0.02); glide(breath.fl.frequency, inn ? 1500 + 700 * u : 1100 - 350 * u, 0.03);
    // the score: the drone swells and opens with the danger; the arpeggio is scheduled a little ahead on the audio clock
    const sv = clamp(mode === "synth" && gin ? Math.max(scoreAmt, (0.62 + 0.3 * tension) * (1 - sm(tsto(T_STILL, -0.3), T_BLACK, gt))) : scoreAmt, 0, 1); score.lv = sv;
    glide(score.sg.gain, 0.07 * Math.min(1, sv * 1.8) * (mode === "synth" && gin ? 1.8 : mode === "dread" && gin ? 0.3 : nc ? 0.6 : 1), 0.5); glide(score.sf.frequency, 150 + 1100 * sv * sv, 0.4); glide(score.af.frequency, 700 + 1800 * sv, 0.3);
    if (sv > 0.3 && S.sound) {
      const len = 60 / (92 + 46 * sv) / 4, g = (0.018 + 0.03 * sv) * (mode === "dread" && gin ? 0.4 : mode === "synth" && gin ? 1.4 : 1);
      if (score.next < now()) score.next = now() + 0.03;
      while (score.next < now() + 0.12) { arpNote(score.next, ARP[score.step % ARP.length], len, g * (score.step % 4 === 0 ? 1.25 : 1)); score.next += len; score.step++; }
    } else score.next = 0;
    if (mode !== "classic") gsUpdate(dt, { gt, gin, inside, tension, panic, breathAmt, acid, paused }); else if (gs.q || gs.hold) gsQuiet();
  }
  /* for tests: run every effect once without fire()'s catch and report what threw; state of the context and the beds */
  function selfTest() { const errs = []; if (!ctx) return ["no AudioContext"]; for (const k in FX) { try { FX[k](now() + 0.01); } catch (e) { errs.push(k + ": " + e.message); } } return errs; }
  const probe = () => (ctx ? { lite: SND_LITE, vDrop, voices: VQ.length, state: ctx.state, muffle: muf.frequency.value, churn: amb.churn.g.gain.value, hiss: amb.hiss.g.gain.value, tension: amb.tg.gain.value, breath: breath.g.gain.value, panic: panicS, score: score.lv, scoreGain: score.sg.gain.value } : null);
  const api = { start, fire, firePan, cue, cut, resume, hide, update, setMode, selfTest, probe, rec: null, get mode() { return mode; }, get ready() { return !!ctx; }, get ctx() { return ctx; } };
  return api;
}
const AU = makeAU();
/* round 15: render a recorded play-through (AU.rec, tools/audio_render.js) offline under an option: a fresh makeAU on an OfflineAudioContext,
   suspended at every recorded frame to fire that frame's cues and run its update, exactly as the live loop did. from/to: the recording's
   real-time stamps (s). Resolves to the AudioBuffer. */
async function auRenderOffline(rec, { mode = "full", sr = 44100, from = null, to = Infinity, tail = 2, mute = [], tap = false } = {}) {
  if (from === null) from = rec.find((e) => e.k === "u").rt;
  const us = rec.filter((e) => e.k === "u" && e.rt >= from && e.rt < to), cs = rec.filter((e) => (e.k === "c" || e.k === "x") && e.rt >= from && e.rt < to);
  const dur = us[us.length - 1].rt - from + tail, oc = new OfflineAudioContext(tap ? 4 : 2, Math.ceil(dur * sr), sr), A = makeAU({ ctx: oc, mode, mute, tap }); A.start();
  const qn = 128 / sr; let ci = 0, last = -1;
  const run = (u) => { while (ci < cs.length && cs[ci].rt <= u.rt + 1e-9) { const c = cs[ci++]; if (c.k === "x") A.cut(); else A.cue(c.ct, c.where, c.pan, c.name, c.arg, c.w || 0, c.m === undefined ? 1 : c.m); } A.update(u.dt, u.p); };
  for (const u of us) { const ts = Math.round((u.rt - from) / qn) * qn; if (ts <= last + 1e-9) { if (ts === 0 && last < 0) { run(u); last = 0; } continue; }
    if (last < 0 && ts <= 0) { run(u); last = 0; continue; } last = ts; oc.suspend(ts).then(() => { run(u); oc.resume(); }); }
  return oc.startRendering();
}
/* peak and RMS (dBFS) of a buffer, whole and per window (s), and its WAV (16-bit) as base64 */
function auStats(buf, win = 1) { const L = buf.getChannelData(0), Rc = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, sr = buf.sampleRate, W = Math.round(win * sr), db = (x) => 20 * Math.log10(Math.max(1e-9, x));
  let pk = 0, ss = 0, clip = 0; const rows = [];
  for (let i0 = 0; i0 < L.length; i0 += W) { let p = 0, s2 = 0; const i1 = Math.min(L.length, i0 + W); for (let i = i0; i < i1; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(Rc[i])); if (a > p) p = a; if (a >= 0.999) clip++; s2 += (L[i] * L[i] + Rc[i] * Rc[i]) / 2; } ss += s2; if (p > pk) pk = p; rows.push([+(i0 / sr).toFixed(2), +db(p).toFixed(1), +db(Math.sqrt(s2 / (i1 - i0))).toFixed(1)]); }
  return { peak: +db(pk).toFixed(2), rms: +db(Math.sqrt(ss / L.length)).toFixed(2), clipped: clip, rows }; }
function auWav(buf) { const n = buf.length, ch = buf.numberOfChannels, sr = buf.sampleRate, b = new ArrayBuffer(44 + n * ch * 2), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + n * ch * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * ch * 2, true);
  const C = []; for (let c = 0; c < ch; c++) C.push(buf.getChannelData(c)); let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { v.setInt16(o, Math.max(-1, Math.min(1, C[c][i])) * 32767, true); o += 2; }
  const u8 = new Uint8Array(b); let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }

