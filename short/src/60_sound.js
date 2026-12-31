/* the whole soundtrack, synthesised once into one buffer (SOUND.build) and then only kept in step with the film (SOUND.sync). */
const SOUND = (() => {
  const SR = 44100, LEN = T.end, TAU = Math.PI * 2;
  let seed = 1; const R = (a = 0, b = 1) => a + (b - a) * hash(++seed * 0.731);

  /* two rooms (the clearing, the gut): dry + reverb + a drive that gives the subs harmonics a laptop can play */
  let c, white, OUT, GUT, HER;
  const G = (v = 1, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const F = (type, f, q, to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; };
  const pts = (p, a) => { a.forEach(([t, v, exp], i) => i ? (exp ? p.exponentialRampToValueAtTime(v, t) : p.linearRampToValueAtTime(v, t)) : (p.setValueAtTime(v, 0), p.setValueAtTime(v, t))); return p; };
  function impulse(sec, dark, pre, taps = []) {   // a darkening noise tail + discrete echoes
    const n = Math.ceil(sec * SR), b = c.createBuffer(2, n, SR), w = white.getChannelData(0), p0 = Math.floor(pre * SR);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0, z = 0; for (let i = p0; i < n; i++) { const u = (i - p0) / (n - p0), k = dark * (1 - u * 0.85); y += (w[(i + ch * 60000) % w.length] - y) * k; z += (y - z) * k; d[i] = z * Math.pow(1 - u, 3.2) * Math.min(1, (i - p0) / 300); }
      for (const [at, g, pan, len] of taps) { const i0 = Math.floor(at * SR), m = Math.floor(len * SR), gg = g * (ch ? 1 + pan : 1 - pan); let s = 0; for (let i = 0; i < m && i0 + i < n; i++) { const u = i / m; s += (w[(i0 + i + ch * 777) % w.length] - s) * 0.2; d[i0 + i] += s * gg * Math.sin(Math.PI * Math.sqrt(u)) * (1 - u); } } }
    return b; }
  function room(ir, wet, master) { const gate = G(1, master), tone = F('lowpass', 9000, 0.5, gate), dry = G(1, tone), cv = c.createConvolver(); cv.buffer = ir; const rv = G(wet, tone); cv.connect(rv); const send = G(1, cv);
    const sh = c.createWaveShaper(), k = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; k[i] = Math.tanh(x * 2.6 + 0.25) - Math.tanh(0.25); } sh.curve = k; const dc = F('highpass', 34, 0.7, G(0.44, dry)), lp = F('lowpass', 1900, 0.4, dc); sh.connect(lp); dc.connect(G(0.1, send)); const drive = G(1, sh);
    return { gate, tone, dry, send, drive, rv }; }

  /* one-shots. o: b room, g gain, a attack, h hold, d decay, p pan, r reverb send, dr: through the drive */
  let todo; const later = (t, f) => { todo.push([t, f]); };   // nodes are made just before they sound
  function strip(o, t) { const e = c.createGain(), a = o.a || 0.004, h = o.h || 0, d = o.d || 0.2, g = o.g; e.gain.setValueAtTime(0, 0); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); if (h) e.gain.linearRampToValueAtTime(g * (o.hg || 1), t + a + h); e.gain.exponentialRampToValueAtTime(g * 0.001, t + a + h + d); e.gain.linearRampToValueAtTime(0, t + a + h + d + 0.01);
    const b = o.b || OUT; let n = e; if (o.p) { n = c.createStereoPanner(); n.pan.value = o.p; e.connect(n); } n.connect(o.dr ? b.drive : b.dry); if (o.r) n.connect(G(o.r, b.send)); e.end = t + a + h + d + 0.02; return e; }
  function bend(p, f, t, end) { if (Array.isArray(f)) { p.setValueAtTime(f[0], t); const n = f.length - 1; for (let i = 1; i <= n; i++) p.exponentialRampToValueAtTime(f[i], t + (end - t) * i / n); } else p.setValueAtTime(f, t); }
  const tone = (t, o) => later(t, () => { const e = strip(o, t), s = c.createOscillator(); s.type = o.w || 'sine'; bend(s.frequency, o.f, t, e.end); s.connect(o.lp ? F('lowpass', o.lp, 0.5, e) : e); s.start(t); s.stop(e.end); });
  const noise = (t, o) => later(t, () => { const e = strip(o.w ? o : Object.assign(o, { g: o.g * 2.1 }), t), s = c.createBufferSource(), f = F(o.w || 'bandpass', 1000, o.q || 1, e); s.buffer = white; s.loop = true; bend(f.frequency, o.f, t, e.end); s.connect(f); s.start(t, o.at); s.stop(e.end); }, o.at = R(0, 2.5));

  /* small wet and dry grains, written straight into one buffer per room (no nodes) */
  const lane = () => { const b = c.createBuffer(2, LEN * SR, SR); return { b, L: b.getChannelData(0), R: b.getChannelData(1) }; };
  let gOut, gGut;
  function grain(ln, t, d, f0, f1, g, p = 0, ny = 0) {   // sine gliding f0→f1; ny = share of resonant noise (a wet tick) instead of a pure bubble
    const n = Math.floor(d * SR), i0 = Math.floor(t * SR), w = white.getChannelData(0), o = Math.floor(R(0, 90000)), gl = g * Math.sqrt(1 - p) * (1 - ny), gr = g * Math.sqrt(1 + p) * (1 - ny); let ph = 0, l = 0, b = 0; const nl = g * ny * Math.sqrt(1 - p), nr = g * ny * Math.sqrt(1 + p), att = Math.min(n * 0.2, 130);
    for (let i = 0; i < n && i0 + i < ln.L.length; i++) { const u = i / n, f = f0 + (f1 - f0) * u, e = Math.min(1, i / att) * (1 - u) * (1 - u) * (1 - u); ph += TAU * f / SR; const s = Math.sin(ph) * e; ln.L[i0 + i] += s * gl; ln.R[i0 + i] += s * gr;
      if (ny) { const k = TAU * f / SR; l += k * b; b += k * (w[o + i] - l - 0.28 * b); const v = b * e * 0.9; ln.L[i0 + i] += v * nl; ln.R[i0 + i] += v * nr; } } }
  const bubble = (ln, t, f, g, p) => grain(ln, t, 26 / f + 0.02, f, f * R(1.5, 2.3), g, p);
  function squelch(ln, t, d, n, g, f = 700, up = 1) { for (let i = 0; i < n; i++) { const u = (i + R(0, 0.9)) / n, k = f * Math.pow(up, u) * R(0.65, 1.5), v = g * R(0.4, 1) * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)); grain(ln, t + u * d, R(0.025, 0.08), k, k * R(0.4, 1.7), v, R(-0.5, 0.5), 0.85); if (R() < 0.45) bubble(ln, t + u * d + 0.01, k * 0.7, v * 0.5, R(-0.5, 0.5)); } }
  const drip = (ln, t, g, p) => { bubble(ln, t, 820 * R(0.8, 1.3), g, p); grain(ln, t - 0.012, 0.018, 2600, 1500, g * 0.4, p, 0.9); };
  const step = (t, wet) => { const p = 0.12 * (++seed % 2 ? 1 : -1); grain(gOut, t, 0.13, 125, 62, 0.055, p); for (let i = 0; i < (wet ? 5 : 11); i++) grain(gOut, t + 0.01 + R(0, 0.12) * (i > 4 ? 1.4 : 0.6), R(0.012, 0.035), R(900, 2600), R(600, 1500), 0.075 * R(0.4, 1), p, 1); if (wet) { squelch(gOut, t + 0.02, 0.3, 12, 0.2, 620, 0.7); grain(gOut, t + 0.02, 0.24, 150, 72, 0.08, p); } };

  /* the creature */
  function creak(t, d, r0, r1, fs, o) { later(t, () => {   // stick and slip: a slow saw's edges ringing a few wooden resonances; the rate wanders
    const e = strip(Object.assign({ a: 0.05, h: d - 0.1, d: 0.08 }, o), t), s = c.createOscillator(); s.type = 'sawtooth'; const n = Math.max(3, Math.ceil(d * 9)); s.frequency.setValueAtTime(r0, t); for (let i = 1; i <= n; i++) s.frequency.linearRampToValueAtTime((r0 + (r1 - r0) * i / n) * R(0.72, 1.3), t + d * i / n);
    fs.forEach((f, i) => { const b = F('bandpass', f, 13 - i, G(7 / (1 + i * 0.4), e)); bend(b.frequency, [f, f * (r1 > r0 ? 1.28 : 0.8)], t, t + d); s.connect(b); }); s.start(t); s.stop(e.end); }); }
  function growl(t, d, fs, forms, o, rough = 27) { later(t, () => {
    const e = strip(Object.assign({ a: 0.08, h: d * 0.45, d: d * 0.5 }, o), t), am = G(0.55, null), src = G(0.5); src.connect(am);
    const lfo = c.createOscillator(); lfo.type = 'triangle'; bend(lfo.frequency, [rough, rough * 1.35, rough * 0.7], t, e.end); lfo.connect(G(0.45, am.gain)); lfo.start(t); lfo.stop(e.end);
    for (const k of [1, 1.013, 0.5]) { const s = c.createOscillator(); s.type = 'sawtooth'; bend(s.frequency, fs.map((f) => f * k), t, e.end); s.connect(src); s.start(t); s.stop(e.end); }
    const n = c.createBufferSource(); n.buffer = white; n.loop = true; n.connect(G(o.air || 0.35, am)); n.start(t, R(0, 2)); n.stop(e.end);
    forms.forEach(([f0, f1, g]) => { const b = F('bandpass', f0, 3.2, G(g * 2, e)); bend(b.frequency, [f0, f1, f0 * 0.8], t, e.end); am.connect(b); }); }); }
  const thump = (b, t, f, d, g, r = 0.3) => { tone(t, { b, f, a: 0.006, d, g, dr: 1 }); tone(t, { b, f: f.map((v) => v * 2.02), a: 0.004, d: d * 0.4, g: g * 0.35, r }); };
  function bed(b, w, f, q, env, wob, wd) { const e = G(0, b.dry); pts(e.gain, env); const fl = F(w, f, q, e), s = c.createBufferSource(); s.buffer = white; s.loop = true; if (wob) { const o = c.createOscillator(); o.frequency.value = wob; o.connect(G(wd, fl.frequency)); o.start(env[0][0]); o.stop(env[env.length - 1][0]); } s.connect(fl); s.start(env[0][0], R(0, 2)); s.stop(env[env.length - 1][0]); }

  function score() {
    /* night */
    bed(OUT, 'bandpass', 340, 0.6, [[0, 0], [0.7, 0.08], [2.6, 0.13], [4.2, 0.06], [T.turn, 0.012], [T.dive - 0.1, 0.006], [T.dive + 0.2, 0]], 0.23, 120); bed(OUT, 'bandpass', 340, 0.6, [[T.after, 0], [T.after + 0.8, 0.085], [T.title + 1, 0.06], [LEN - 0.15, 0]], 0.23, 120);
    bed(OUT, 'bandpass', 1500, 0.8, [[0, 0], [0.8, 0.007], [2.4, 0.016], [4.4, 0.006], [T.turn, 0]], 0.31, 500);
    for (let i = 0; i < 9; i++) { const f = 3300 + 1350 * hash(i + 3.3), p = R(-0.9, 0.9), g = 0.012 + 0.03 * hash(i + 8.1), per = 0.42 + 0.5 * hash(i + 5.7), stop = i === 4 ? T.turn - 0.25 : T.low - 0.1 + (i / 9) * 1.9, n = 2 + Math.floor(3 * hash(i + 1.9));
      const sing = (a, b, k) => { for (let t = a; t < b; t += per * R(0.94, 1.07)) for (let j = 0; j < n; j++) grain(gOut, t + j * 0.031, 0.027, f, f * 0.985, 1.1 * g * k * (0.55 + 0.45 * j / n) * Math.min(1, 0.25 + (t - a) * 0.8), p); };
      sing(R(0, 0.5), stop, 1); if (i === 4) sing(11.0, T.dive - 0.12, 0.55); if (i % 2 === 0) sing(T.after + 0.35 + i * 0.16, LEN - 0.55, 0.75); }
    for (const [t, g, p] of [[0.55, 1, -0.7], [1.45, 0.6, 0.75], [2.75, 0.8, -0.65], [22.9, 0.6, 0.7], [24.6, 0.4, -0.7]]) for (let j = 0; j < 7; j++) { grain(gOut, t + j * 0.036, 0.034, 420 + 14 * j, 520, 0.022 * g, p); grain(gOut, t + j * 0.036, 0.03, 1180, 1290, 0.009 * g, p); }
    for (let t = T.stop, i = 0; t > 0; t -= 0.55, i++) step(t, i === 0);
    for (const t of [0.42, 1.52, 2.62]) { tone(t, { f: [1180, 1320, 1240], w: 'triangle', a: 0.05, d: 0.16, g: 0.011, p: 0.2, r: 0.3 }); }
    { const e = G(0, OUT.drive); pts(e.gain, [[T.stop, 0], [T.low + 0.6, 0.02], [T.turn, 0.05], [T.open, 0.045], [T.lunge, 0.06], [T.gone, 0.05], [T.snap - 0.09, 0]]); for (const [f, g, w] of [[41.2, 1, 'sine'], [41.9, 0.5, 'triangle'], [61.9, 0.4, 'sine'], [87.3, 0.18, 'triangle']]) { const o = c.createOscillator(); o.type = w; o.frequency.value = f; pts(o.frequency, [[T.turn, f], [T.lunge, f * 1.06], [T.snap, f * 1.35]]); o.connect(G(g, e)); o.start(0); o.stop(T.snap); } }
    squelch(gOut, 3.62, 0.45, 9, 0.05, 420); creak(3.9, 0.7, 7, 11, [310, 540], { g: 0.022, r: 0.5 });

    /* behind her */
    squelch(gOut, T.turn, 0.85, 26, 0.15, 480, 1.5); noise(T.turn, { f: [260, 620, 340], q: 1.6, a: 0.25, h: 0.25, d: 0.5, g: 0.2, p: -0.25, r: 0.4 });
    for (const [t, g] of [[5.95, 0.13], [6.33, 0.19], [6.55, 0.09]]) drip(gOut, t, g, -0.3);
    creak(T.open, 0.98, 9, 34, [255, 415, 760], { g: 0.15, r: 0.5 }); creak(T.open + 0.12, 0.8, 13, 25, [150, 230], { g: 0.16, p: -0.3, r: 0.3 });
    squelch(gOut, T.open + 0.05, 0.95, 40, 0.17, 560, 2.1);
    noise(T.open + 0.1, { f: [320, 700, 1900], q: 2.6, a: 0.85, d: 0.09, g: 0.42, r: 0.35 }); noise(T.open + 0.1, { f: [700, 1300, 3100], q: 4, a: 0.88, d: 0.07, g: 0.2, p: 0.25 }); tone(T.open + 0.2, { f: [92, 118, 205], w: 'sawtooth', lp: 900, a: 0.76, d: 0.07, g: 0.075, r: 0.4 });
    /* the lunge */
    growl(T.lunge, 0.62, [78, 118, 64], [[330, 720, 1.6], [820, 1500, 1.1], [2100, 2900, 0.5]], { g: 0.66, r: 0.35, air: 0.6 });
    noise(T.lunge, { f: [900, 3600], q: 0.9, a: 0.24, d: 0.12, g: 0.3 }); tone(T.lunge, { f: [58, 96], a: 0.25, d: 0.2, g: 0.35, dr: 1 });
    /* the grab: whip crack, wet slap, the breath knocked out of her */
    noise(T.grab, { f: [5200, 1500], q: 0.6, a: 0.0015, d: 0.07, g: 1.5, r: 0.7 }); noise(T.grab + 0.004, { w: 'lowpass', f: [2400, 260], q: 0.6, a: 0.002, d: 0.24, g: 1.5, r: 0.3 }); thump(OUT, T.grab, [150, 48], 0.36, 1.2); squelch(gOut, T.grab + 0.03, 0.4, 16, 0.24, 520, 0.7);
    { const t = T.grab + 0.09, d = 0.36, e = G(0, HER); pts(e.gain, [[t, 0], [t + 0.03, 0.34], [t + d * 0.6, 0.24], [t + d, 0]]); const s = c.createOscillator(); s.type = 'sawtooth'; pts(s.frequency, [[t, 330], [t + 0.09, 560], [t + d, 410]]); const n = c.createBufferSource(); n.buffer = white; for (const [f, q, g] of [[880, 5, 1], [1450, 7, 0.6], [2850, 8, 0.22]]) { const b = F('bandpass', f, q, G(g, e)); s.connect(b); n.connect(G(0.16, b)); } s.start(t); s.stop(t + d); n.start(t, 1); n.stop(t + d); noise(T.grab + 0.02, { f: [1300, 2100], q: 1.2, a: 0.05, d: 0.05, g: 0.1 }); }
    for (const t of [8.42, 8.58]) squelch(gOut, t, 0.16, 6, 0.12, 380);
    /* the yank: rope-taut, earth dragging, a pull that rises into the shut */
    creak(T.yank, 0.95, 26, 62, [190, 330, 610], { g: 0.24, r: 0.4 }); growl(T.yank, 1.0, [54, 72, 49], [[210, 330, 1.6], [560, 800, 0.8]], { g: 0.55, r: 0.4, air: 0.2 }, 19); thump(OUT, T.yank, [120, 44], 0.3, 0.55);
    noise(T.yank + 0.05, { f: [420, 900, 600], q: 0.7, a: 0.12, h: 0.45, d: 0.3, g: 0.26 }); for (let i = 0; i < 46; i++) grain(gOut, T.yank + 0.05 + 0.85 * R(), R(0.012, 0.04), R(500, 2200), R(400, 1200), 0.1 * R(0.3, 1), R(-0.4, 0.4), 1);
    noise(T.gone, { f: [240, 1500], q: 1.1, a: 0.21, d: 0.012, g: 0.5 }); tone(T.gone - 0.05, { f: [70, 190], w: 'triangle', a: 0.25, d: 0.02, g: 0.3 });   // the rush of the leaves, then 60 ms of nothing

    /* SNAP */
    const S = T.snap; noise(S, { w: 'lowpass', f: [6500, 900], q: 0.5, a: 0.001, d: 0.07, g: 2.3, r: 1.2 }); noise(S + 0.002, { w: 'lowpass', f: [2600, 150], q: 0.7, a: 0.002, h: 0.03, d: 0.42, g: 2.2, r: 1.1 }); noise(S + 0.011, { f: [1500, 900], q: 1, a: 0.001, d: 0.06, g: 1.4, p: 0.4, r: 0.5 });
    for (const [f, d, g] of [[172, 0.42, 1.1], [293, 0.28, 0.85], [471, 0.17, 0.55], [742, 0.1, 0.35]]) tone(S, { f: [f * 1.12, f], w: 'triangle', a: 0.0015, d, g, r: 0.35 });
    thump(OUT, S, [118, 41, 27], 1.0, 1.5, 0.2); tone(S, { f: [118, 41, 27], a: 0.006, d: 1.0, g: 0.75 }); tone(S, { f: [236, 82, 54], a: 0.002, d: 0.6, g: 0.7, dr: 1 });
    squelch(gOut, S + 0.09, 0.28, 9, 0.12, 380, 0.7); creak(S + 0.34, 0.42, 21, 6, [170, 290], { g: 0.05, r: 0.3 });

    /* the dive */
    const D = T.dive, I = GUT; noise(D - 0.06, { f: [180, 1500, 380], q: 0.8, a: 0.34, h: 0.1, d: 1.05, g: 0.62, b: I, r: 0.4 }); tone(D, { b: I, f: [150, 47], a: 0.12, d: 1.4, g: 0.5, dr: 1 }); squelch(gGut, D + 0.02, 0.35, 16, 0.32, 600, 0.6);
    [12.0, 12.35, 12.7].forEach((t, i) => { const p = [-0.3, 0.3, 0][i]; noise(t - 0.13, { b: I, f: [380, 950 - i * 120], q: 3, a: 0.13, d: 0.03, g: 0.3 }); grain(gGut, t, 0.09, 190 - i * 18, 640 - i * 70, 0.3, p); noise(t, { b: I, f: [1700, 420], q: 1.1, a: 0.002, d: 0.09, g: 0.7, p, r: 0.6 }); thump(I, t, [128 - i * 14, 50], 0.26, 0.62); squelch(gGut, t + 0.03, 0.24, 10, 0.26, 620, 0.8); });

    /* the gullet */
    bed(I, 'lowpass', 210, 0.9, [[D, 0], [T.gul, 0.3], [T.ring, 0.42], [T.drop, 0.12], [T.splash, 0.24], [T.close, 0.3], [T.black, 0.62], [T.black + 0.03, 0]], 0.4, 60);
    bed(I, 'bandpass', 620, 1.6, [[D, 0], [T.gul, 0.045], [T.ring, 0.06], [T.drop, 0.015], [T.splash, 0.03], [T.black, 0.09], [T.black + 0.03, 0]], 0.17, 260);
    for (let i = 0, t = 13.1; t < T.black - 0.2; i++) { const q = t > T.close ? 1 + 0.4 * (t - T.close) : 1, off = t > T.drop - 0.15 && t < 19.0; if (!off) { thump(I, t, [66, 39], 0.24, 0.34 * q, 0.25); thump(I, t + 0.21 / q, [54, 34], 0.22, 0.22 * q, 0.2); } t += 1.15 / q; }   // its heart, on the off-beat of the swallows
    for (let t = 13.05; t < T.black - 0.3; t += R(0.07, 0.24)) if (t < T.drop - 0.05 || t > 19) { if (R() < 0.6) bubble(gGut, t, R(170, 620), R(0.03, 0.1), R(-0.8, 0.8)); else grain(gGut, t, R(0.03, 0.07), R(300, 1100), R(250, 900), R(0.05, 0.13), R(-0.8, 0.8), 1); }
    T.beat.forEach((b, i) => { const k = 0.72 + 0.2 * i, z = b + 0.35;
      noise(b - 0.05, { b: I, f: [150, 330, 820], q: 2.8, a: 0.37, d: 0.05, g: 0.85 * k, r: 0.4 }); squelch(gGut, b, 0.36, 20, 0.34 * k, 330, 2.4); creak(b, 0.36, 14, 30, [140, 245], { b: I, g: 0.16 * k, r: 0.3 });
      tone(z, { b: I, f: [168 - 12 * i, 40 - 3 * i], a: 0.008, d: 0.5 + 0.1 * i, g: 0.95 * k, dr: 1 }); grain(gGut, z - 0.01, 0.17, 330 - 40 * i, 118, 0.34 * k); noise(z, { b: I, w: 'lowpass', f: [900, 110], q: 2.2, a: 0.006, d: 0.3, g: 0.8 * k, r: 0.7 }); tone(z + 0.11, { b: I, f: [92, 142, 60], w: 'triangle', a: 0.03, d: 0.2, g: 0.3 * k, r: 0.5 }); squelch(gGut, z + 0.08, 0.42, 14, 0.22 * k, 520, 0.5); });   // and gulps: glottal knock, thud, the wet let-go
    /* the ring: strain, strain, give */
    const Q = T.ring; creak(Q, 0.74, 17, 58, [165, 285, 505], { b: I, g: 0.34, r: 0.4 }); growl(Q, 0.86, [46, 58, 78], [[170, 300, 1.7], [430, 720, 0.8]], { b: I, g: 0.5, a: 0.4, h: 0.3, d: 0.12, r: 0.4, air: 0.15 }, 15); noise(Q, { b: I, f: [240, 1000], q: 2.6, a: 0.76, d: 0.04, g: 0.55 }); squelch(gGut, Q + 0.1, 0.66, 24, 0.25, 380, 2);
    grain(gGut, Q + 0.8, 0.12, 150, 700, 0.4); noise(Q + 0.8, { b: I, f: [1900, 380], q: 0.9, a: 0.002, d: 0.13, g: 0.95, r: 0.8 }); thump(I, Q + 0.8, [135, 44], 0.32, 0.8); squelch(gGut, Q + 0.83, 0.2, 9, 0.24, 560, 0.7);
    /* the fall, and the pool */
    noise(T.drop, { b: I, f: [420, 1150], q: 0.7, a: 0.42, d: 0.05, g: 0.17 });
    const P = T.splash; noise(P, { b: I, w: 'lowpass', f: [4200, 420], q: 0.5, a: 0.005, d: 0.75, g: 0.95, r: 1 }); noise(P + 0.09, { b: I, f: [2300, 900], q: 0.6, a: 0.09, d: 0.8, g: 0.42, p: 0.35, r: 1 }); noise(P + 0.14, { b: I, f: [1700, 700], q: 0.6, a: 0.12, d: 0.85, g: 0.36, p: -0.4, r: 1 }); thump(I, P, [112, 36], 0.6, 1.05, 0.8);
    tone(P + 0.05, { b: I, f: [82, 210, 120], a: 0.05, d: 0.33, g: 0.4, r: 0.7 });
    for (let i = 0; i < 70; i++) { const u = Math.pow(R(), 1.8), t = P + 0.12 + u * 1.7; bubble(gGut, t, R(200, 900) * (1 + 0.4 * u), 0.24 * (1 - u) * R(0.3, 1) + 0.02, R(-0.8, 0.8)); } for (let i = 0; i < 34; i++) grain(gGut, P + 0.2 + 1.0 * Math.pow(R(), 1.4), 0.03, R(1100, 2600), R(800, 1500), R(0.03, 0.12), R(-0.8, 0.8), 0.7);
    for (const [t, p] of [[19.32, 0.6], [19.71, -0.5], [20.18, 0.3], [20.62, -0.7]]) { drip(gGut, t, 0.17, p); }
    for (const [t, d, f] of [[19.12, 0.5, 330], [19.62, 0.55, 450], [20.15, 0.6, 380], [20.75, 0.7, 520]]) { squelch(gGut, t, d, 15, 0.16, f, 1.5); noise(t, { b: I, f: [190, 520, 260], q: 2, a: d * 0.4, d: d * 0.7, g: 0.24, p: R(-0.6, 0.6), r: 0.7 }); }
    { const e = G(0, I.dry), l = F('lowpass', 260, 0.8, e); e.connect(G(0.6, I.send)); pts(e.gain, [[19.0, 0], [T.close, 0.08], [T.black - 0.05, 0.3]]); pts(l.frequency, [[19.0, 220], [T.black, 1250]]); for (const f of [49, 49.4, 73.4, 77.8, 98.6, 146.8, 155.6]) { const o = c.createOscillator(); o.type = 'sawtooth'; pts(o.frequency, [[T.close, f], [T.black, f * 1.035]]); o.connect(G(0.26, l)); o.start(19); o.stop(T.black + 0.05); } }
    growl(T.close, 1.75, [38, 47, 66], [[130, 250, 1.8], [340, 620, 1.1], [900, 1300, 0.35]], { b: I, g: 0.5, a: 1.0, h: 0.6, hg: 1.25, d: 0.3, r: 0.4, air: 0.2 }, 13); creak(20.5, 1.12, 10, 44, [150, 260, 430], { b: I, g: 0.15, a: 0.6, h: 0.45, r: 0.5 }); noise(20.4, { b: I, f: [160, 380, 1300], q: 1.4, a: 1.18, d: 0.1, g: 0.6, r: 0.3 });

    /* after: the night as if nothing had happened, then its name */
    creak(T.after + 0.25, 0.9, 9, 5, [210, 350], { g: 0.028, r: 0.6 }); squelch(gOut, T.after + 0.5, 0.6, 7, 0.045, 420); drip(gOut, 22.95, 0.06, 0.3);
    const N = T.title; tone(N, { f: [58, 55, 55], a: 0.02, d: 2.3, g: 0.2, dr: 1 }); for (const [r, g, d, a] of [[2, 0.2, 2.35, 0.03], [2.008, 0.12, 2.3, 0.2], [3, 0.075, 2.1, 0.25], [4.76, 0.06, 1.5, 0.006], [5.42, 0.035, 1.1, 0.005], [8.1, 0.02, 0.7, 0.004]]) tone(N, { f: 55 * r, a, d: Math.min(d, LEN - N - a - 0.06), g, r: 0.8 });
    noise(N, { f: [420, 200], q: 1, a: 0.003, d: 0.16, g: 0.2, r: 0.6 }); { const e = strip({ g: 0.05, a: 0.5, h: 0.5, d: 1.4, r: 0.6 }, N), l = F('lowpass', 520, 1, e); for (const f of [82.5, 110.4, 165]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(l); o.start(N); o.stop(LEN - 0.02); } }
  }

  function schedule() { todo.sort((a, b) => a[0] - b[0]); let i = 0; const upto = (t) => { while (i < todo.length && todo[i][0] < t) todo[i++][1](); }; if (!c.suspend) return upto(99);
    const cc = c, W = 0.5; upto(W + 0.1); for (let t = W; t < LEN; t += W) if (todo.some((e) => e[0] >= t + 0.1 && e[0] < t + W + 0.1)) c.suspend(t).then(() => { upto(t + W + 0.1); cc.resume(); }); }

  /* look-ahead limiter over the finished buffer: never above -1 dBFS, ends at zero */
  function limit(b) { const L = b.getChannelData(0), Rr = b.getChannelData(1), n = L.length, H = 64, m = Math.ceil(n / H), pk = new Float32Array(m + 8), CE = 0.86, K = 0.55;
    for (let j = 0; j < m; j++) { let p = 0; for (let i = j * H, e = Math.min(n, i + H); i < e; i++) { const a = Math.abs(L[i]), d = Math.abs(Rr[i]); if (a > p) p = a; if (d > p) p = d; } pk[j] = p > K ? (K + (CE - K) * (1 - Math.exp(-(p - K) / (CE - K)))) / p : 1; }
    const w = new Float32Array(m + 1); let r = 1; for (let j = 0; j < m; j++) { let g = 1; for (let k = -1; k < 5; k++) { const v = pk[j + k]; if (v > 0 && v < g) g = v; } r = g < r ? g : r + (g - r) * 0.035; w[j] = r; } w[m] = w[m - 1];
    const fo = Math.floor(0.12 * SR); for (let i = 0; i < n; i++) { const j = (i / H) | 0, u = (i - j * H) / H, g = (w[j] + (w[j + 1] - w[j]) * u) * Math.min(1, i / 400, (n - 1 - i) / fo); L[i] = Math.max(-0.89, Math.min(0.89, L[i] * g)); Rr[i] = Math.max(-0.89, Math.min(0.89, Rr[i] * g)); } }

  let made = null, buf = null, ms = 0;
  function build() { return made || (made = (async () => { const t0 = performance.now(); seed = 1;
    c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, LEN * SR, SR);
    white = c.createBuffer(1, SR * 4, SR); { const d = white.getChannelData(0); let s = Math.floor(hash(26) * 2147483646) + 1; for (let i = 0; i < d.length; i++) { s = (s * 48271) % 2147483647; d[i] = s / 1073741823.5 - 1; } }
    const master = F('highpass', 24, 0.6, F('lowpass', 7500, 0.5, G(0.62, c.destination)));
    OUT = room(impulse(2.1, 0.34, 0.03, [[0.21, 0.5, -0.6, 0.09], [0.37, 0.38, 0.7, 0.12], [0.62, 0.22, -0.3, 0.16], [0.95, 0.12, 0.4, 0.2]]), 1.1, master); GUT = room(impulse(2.4, 0.2, 0.008), 1, master); HER = G(1, OUT.dry); HER.connect(G(0.5, OUT.send));
    pts(HER.gain, [[T.snap - 0.02, 1], [T.snap, 0]]);
    pts(OUT.gate.gain, [[T.snap - 0.085, 1], [T.snap - 0.05, 0.03], [T.snap - 0.012, 0.03], [T.snap - 0.002, 1.25], [T.hush, 1], [T.hush + 0.45, 0.4], [T.dive - 0.1, 0.4], [T.dive + 0.2, 0], [T.after - 0.05, 0], [T.after + 0.1, 1]]);   // the world holds its breath before the hit and after it
    pts(GUT.gate.gain, [[T.dive - 0.08, 0], [T.dive, 1], [T.black - 0.012, 1], [T.black + 0.012, 0]]);
    pts(GUT.tone.frequency, [[T.dive, 6500], [12.8, 3200, 1], [13.3, 1250, 1], [T.ring + 0.7, 1500, 1], [T.drop, 2600, 1], [T.splash - 0.02, 5200, 1], [19.4, 4200, 1], [T.close, 2600, 1], [T.black, 3400, 1]]);
    pts(GUT.rv.gain, [[T.gul, 0.55], [T.drop, 0.6], [T.splash, 1.25], [T.close, 1.3]]);
    todo = []; gOut = lane(); gGut = lane(); score(); schedule(); for (const [l, b, r, t0, t1] of [[gOut, OUT, 0.28, 0, T.dive + 0.2], [gOut, OUT, 0.28, T.after, LEN], [gGut, GUT, 0.3, T.dive - 0.1, T.black + 0.03]]) { const s = c.createBufferSource(); s.buffer = l.b; const g = G(2.6); s.connect(g); g.connect(b.dry); g.connect(G(r, b.send)); s.start(t0, t0, t1 - t0); }
    const t1 = performance.now(), b = await c.startRendering(), t2 = performance.now(); limit(b); ms = performance.now() - t0; api.stats = { ms, setup: t1 - t0, render: t2 - t1, limit: performance.now() - t2 };
    c = white = OUT = GUT = HER = gOut = gGut = null; return buf = b; })().catch((e) => { made = null; throw e; })); }

  /* playback: one source node, kept within 60 ms of the film */
  let ac = null, out = null, node = null, muted = false, at0 = 0, pos0 = 0, rt = 1, last = -9;
  const heard = () => pos0 + (ac.currentTime - at0) * rt, lag = () => Math.min(0.25, ac.outputLatency || ac.baseLatency || 0);
  function halt(f = 0.02) { if (!node) return; const { s, g } = node, t = ac.currentTime; node = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, f / 3); s.stop(t + f * 2); s.onended = () => g.disconnect(); }
  function play(pos, rate) { halt(); const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = buf; s.playbackRate.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02); s.connect(g); g.connect(out); s.start(t, pos); node = { s, g }; at0 = t; pos0 = pos; rt = rate; last = t; }
  function sync(t, playing, rate = 1) { if (!ac || !buf || ac.state !== 'running') return; if (!playing || muted || !(rate > 0.05) || t >= LEN - 0.03) return halt();
    const want = t + lag() * rate; if (!node || rate !== rt) return want < LEN ? play(Math.max(0, want), rate) : undefined;
    const off = Math.abs(heard() - want); if (off > 0.06 && (off > 0.3 || ac.currentTime - last > 0.4)) want < LEN ? play(Math.max(0, want), rate) : halt(); }   // (small slips mended at most every 0.4 s: slow frames must not stutter it)
  function unlock() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); out = ac.createGain(); out.connect(ac.destination); document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); }); } if (ac.state !== 'running') ac.resume(); return build(); }
  function mute(m) { muted = !!m; if (muted && ac) halt(0.04); return muted; }
  const api = { build, sync, mute, unlock, stats: null, get ready() { return !!buf; }, get muted() { return muted; }, get buffer() { return buf; }, get pos() { return node ? heard() - lag() * rt : null; } };
  return api;
})();
