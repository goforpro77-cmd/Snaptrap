#!/usr/bin/env node
/* Round 20 (snd20): hear the film by seeing it. Plays the film headless (frames driven by hand at 60 Hz real time, drawing off), records every
   AU.update and every cue (AU.rec), renders that recording through the very same audio graph on an OfflineAudioContext, and prints a timeline:
     per real second: scene time, shot anchor, peak / RMS (dBFS) of what is heard, the peak of the mix as it enters the limiter, samples over 0.7 and
     over 1.0 there (how hard the limiter and the soft clip behind it are driven), voices sounding (one-shot sources alive), cues fired;
     every cue: scene time, name, argument, where, the option's gain; doubles (the same cue twice within 60 ms); silence gaps; clipping totals.
   Then tools/audio_probe_sheet.py draws the level curve + spectrogram PNG and adds per-second band levels and narrow-tone (piercing) flags.
   usage: node tools/audio_probe.js [--fps 60 (the frame rate played at: 8 = a slow phone)] [--html snaptrap.html] [--models ps1] [--ls k=v,k=v] [--from 0] [--to end] [--speed 0.75] [--mode <gut sound>]
          [--out docs/audio/r20] [--tag on_] [--sr 32000] [--style vhs80] [--seek "40>120,120>60"] [--pause "50:3"] [--nosheet 1]
   --ls: localStorage keys set before load (snaptrap-evbeat=off,snaptrap-evseq=off for the reference film).
   --seek a>b: while playing, at scene time a jump to b (as the scrub bar: setT, then play goes on); --pause t:s: at scene t hold s real seconds. --escape t: she breaks free at scene t (the branch ending plays on).
   Writes <out>/<tag>probe.json, <tag>film.wav, <tag>timeline.txt, <tag>sheet*.png */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), cp = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, ls: '', from: '0', to: 'end', speed: null, mode: null, out: 'docs/audio/r20', tag: '', sr: '32000', style: null, seek: '', pause: '', nosheet: '', fps: '60', escape: '' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  const errs = []; p.on('pageerror', (e) => { errs.push(String(e)); console.log('pageerror ' + e); });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const ls = {}; if (opt.models) ls['snaptrap-models'] = opt.models; if (opt.style) ls['snaptrap-style'] = opt.style; if (opt.mode) ls['snaptrap-gutsound'] = opt.mode;
  for (const kv of opt.ls.split(',').filter(Boolean)) { const [k, v] = kv.split('='); ls[k] = v; }
  await p.addInitScript((ls) => { try { for (const k in ls) localStorage.setItem(k, ls[k]); } catch (e) {}
    // voices: every source node's start/stop on any context, logged while window.__vox is an array
    for (const nm of ['createOscillator', 'createBufferSource']) { const f = BaseAudioContext.prototype[nm]; BaseAudioContext.prototype[nm] = function () { const n = f.apply(this, arguments), c = this, st = n.start, sp = n.stop; let e = null;
      n.start = function (t) { if (window.__vox) { e = [Math.max(t || 0, c.currentTime), Infinity, nm === 'createOscillator' ? 'o' : 'b']; window.__vox.push(e); } return st.apply(n, arguments); };
      n.stop = function (t) { if (e) e[1] = Math.max(t || 0, c.currentTime); return sp.apply(n, arguments); }; return n; }; } }, ls);
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__st.tick, null, { timeout: 240000 }); await p.waitForTimeout(500);
  const info = await p.evaluate(() => { const I = window.__st.audio.info(); delete I.gsCueGain; return I; });
  const from = +opt.from, to = opt.to === 'end' ? info.T_END : +opt.to;
  const seeks = opt.seek.split(',').filter(Boolean).map((s) => { const v = s.split('>').map(Number); return { a: v[0], b: v[1], done: 0 }; }), pauses = opt.pause.split(',').filter(Boolean).map((s) => { const v = s.split(':').map(Number); return { a: v[0], b: v[1], done: 0 }; });
  const ms = 1000 / +opt.fps;
  await p.evaluate(({ from, speed }) => { const s = window.__st; s.start('play'); s.S.hand = 0; s.S.sound = true; if (speed) s.S.speed = speed; s.dbg.renderer.render = () => {}; s.setT(from); s.manual(true); s.audio.AU.rec = []; s.play(true); }, { from, speed: opt.speed ? +opt.speed : 0 });
  const t0 = Date.now(); let lastLog = 0;
  for (;;) { const r = await p.evaluate(({ to, seeks, pauses, ms, escAt }) => { const s = window.__st; window.__ev = window.__ev || []; const esc = escAt === null ? null : (window.__esc = window.__esc || { a: escAt, done: 0 });
      for (let i = 0; i < 120 && (s.t < to - 1e-6 || seeks.some((k) => !k.done)); i++) {
        if (esc && !esc.done && s.t >= esc.a) { esc.done = 1; window.__ev.push(['escape', s.audio.AU.rec.length, s.t, s.t]); s.escapeNow(s.t); s.play(true); } const sk = seeks.find((k) => !k.done && s.t >= k.a && s.t < k.a + 0.5); if (sk) { sk.done = 1; window.__ev.push(['seek', s.audio.AU.rec.length, sk.a, sk.b]); s.setT(sk.b); s.play(true); }
        const pz = pauses.find((k) => !k.done && s.t >= k.a && s.t < k.a + 0.5 && seeks.every((q) => q.done)); if (pz) { pz.done = 1; window.__ev.push(['pause', s.audio.AU.rec.length, pz.a, pz.b]); s.play(false); for (let j = 0; j < pz.b * 1000 / ms; j++) s.tick(ms); s.play(true); }
        s.tick(ms); }
      return { t: s.t, seeks, pauses }; }, { to, seeks, pauses, ms , escAt: opt.escape ? +opt.escape : null });
    seeks.forEach((k, i) => k.done = r.seeks[i].done); pauses.forEach((k, i) => k.done = r.pauses[i].done);
    if (Date.now() - lastLog > 30000) { lastLog = Date.now(); process.stderr.write(`  capture: scene ${r.t.toFixed(1)} / ${to.toFixed(1)} s (${((Date.now() - t0) / 1000).toFixed(0)} s)\n`); }
    if (r.t >= to - 1e-6 && seeks.every((k) => k.done)) break; if (Date.now() - t0 > 3.6e6) throw new Error('capture too slow'); }
  // a second of tail with the film stopped (what rings on after the end, or after --to)
  await p.evaluate(() => { const s = window.__st; s.play(false); for (let i = 0; i < 90; i++) s.tick(1000 / 60); const R = s.audio.AU.rec; s.audio.AU.rec = null; window.__rec = R; });
  console.log(`recorded ${from}..${to.toFixed(2)} s scene in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const t1 = Date.now(), sr = +opt.sr;
  const R = await p.evaluate(async ({ sr, mode }) => { const s = window.__st.audio, rec = window.__rec; window.__vox = [];
    const buf = await s.auRenderOffline(rec, { mode: mode || s.AU.mode, sr, tap: true, tail: 3 }); const vox = window.__vox; window.__vox = null;
    const us = rec.filter((e) => e.k === 'u'), r0 = us[0].rt, L = buf.getChannelData(0), Rr = buf.getChannelData(1), PL = buf.getChannelData(2), PR = buf.getChannelData(3), n = L.length, db = (x) => +(20 * Math.log10(Math.max(1e-7, x))).toFixed(1);
    const rows = []; let j = 0, tot = { pk: 0, ppk: 0, over07: 0, over1: 0, full: 0 };
    for (let i0 = 0, k = 0; i0 < n; i0 += sr, k++) { const i1 = Math.min(n, i0 + sr); let pk = 0, s2 = 0, ppk = 0, o7 = 0, o1 = 0, fs = 0;
      for (let i = i0; i < i1; i++) { const x = Math.max(Math.abs(L[i]), Math.abs(Rr[i])), y = Math.max(Math.abs(PL[i]), Math.abs(PR[i])); if (x > pk) pk = x; if (y > ppk) ppk = y; if (y > 0.7) o7++; if (y > 1) o1++; if (x >= 0.999) fs++; s2 += (L[i] * L[i] + Rr[i] * Rr[i]) / 2; }
      while (j + 1 < us.length && us[j + 1].rt - r0 <= k) j++;
      let vo = 0, vb = 0; for (const v of vox) if (v[1] < Infinity && v[0] < k + 1 && v[1] > k) vo++; else if (v[1] === Infinity && v[0] < k + 1) vb++;
      const q = us[j].p, f2 = (x) => +(+x || 0).toFixed(2);
      rows.push({ r: k, t: +(q.gt || 0).toFixed(2), p: { gin: q.gin ? 1 : 0, paused: q.paused ? 1 : 0, drone: f2(q.drone), heartAmt: f2(q.heartAmt), heartRate: Math.round(q.heartRate || 0), panic: f2(q.panic), breath: f2(q.breathAmt), flesh: f2(q.flesh), crush: f2(q.crush), acid: f2(q.acid), tension: f2(q.tension), strain: f2(q.strain), muffle: f2(q.muffle), inside: f2(q.inside), beast: f2(q.beast), score: f2(q.score) }, pk: db(pk), rms: db(Math.sqrt(s2 / (i1 - i0))), pre: db(ppk), o7, o1, vox: vo, beds: vb });
      tot.pk = Math.max(tot.pk, pk); tot.ppk = Math.max(tot.ppk, ppk); tot.over07 += o7; tot.over1 += o1; tot.full += fs; }
    // the most one-shot voices alive at once (sweep), and where
    const ev = []; for (const v of vox) if (v[1] < Infinity) { ev.push([v[0], 1], [v[1], -1]); } ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let c = 0, mx = 0, mxAt = 0; for (const e of ev) { c += e[1]; if (c > mx) { mx = c; mxAt = e[0]; } }
    const cues = rec.filter((e) => e.k === 'c').map((e) => [+(e.rt - r0).toFixed(3), +e.ct.toFixed(3), e.name, e.arg === undefined ? null : e.arg, e.where || '', +(e.pan || 0).toFixed(2), +(s.info().gsCueGain(mode || s.AU.mode, e.ct, e.name, e.where) * (e.m === undefined ? 1 : e.m)).toFixed(2)]);
    const PK = ['gin', 'paused', 'drone', 'heartAmt', 'heartRate', 'panic', 'breathAmt', 'flesh', 'crush', 'acid', 'tension', 'strain', 'muffle', 'inside', 'beast', 'score', 'crickets'];
    const ptrace = { keys: PK, rows: us.filter((_, i) => i % 6 === 0).map((e) => [+(e.p.gt || 0).toFixed(3), ...PK.map((k) => +(+e.p[k] || 0).toFixed(3))]) };
    // cue timing: when each cue sounds (its frame's stamp + its lead) against the real moment the scene clock passed its time (between frames, linear)
    const late = []; { let i = 1; for (const e of rec) { if (e.k !== 'c') continue; while (i < us.length - 1 && (us[i].p.gt || 0) < e.ct) i++; const a = us[i - 1], b = us[i], ga = a.p.gt || 0, gb = b.p.gt || 0; if (!(gb > ga) || e.ct < ga || e.ct > gb) continue;
      late.push((e.rt + (e.w || 0) - (a.rt + (b.rt - a.rt) * (e.ct - ga) / (gb - ga))) * 1000); } }
    late.sort((x, y) => x - y); const lateS = late.length ? { n: late.length, mean: +(late.reduce((s, x) => s + Math.abs(x), 0) / late.length).toFixed(1), p95: +late[Math.floor(late.length * 0.95)].toFixed(1), max: +late[late.length - 1].toFixed(1), min: +late[0].toFixed(1) } : null;
    const map = us.filter((_, i) => i % 6 === 0).map((e) => [+(e.rt - r0).toFixed(3), +(e.p.gt || 0).toFixed(3)]);
    return { rows, tot: { peak: db(tot.pk), prePeak: db(tot.ppk), over07: tot.over07, over1: tot.over1, fullScale: tot.full, maxVoices: mx, maxVoicesAt: +mxAt.toFixed(2), sources: vox.length, beds: vox.filter((v) => v[1] === Infinity).length }, cues, map, ptrace, lateS, dur: buf.duration, ev: window.__ev || [], wav: s.auWav((() => { const o = new OfflineAudioContext(2, n, sr).createBuffer(2, n, sr); o.copyToChannel(L, 0); o.copyToChannel(Rr, 1); return o; })()) };
  }, { sr, mode: opt.mode });
  fs.mkdirSync(opt.out, { recursive: true }); const P = (f) => path.join(opt.out, opt.tag + f);
  fs.writeFileSync(P('film.wav'), Buffer.from(R.wav, 'base64')); delete R.wav;
  // doubles: the same cue name twice within 60 ms of scene time; silence: runs of seconds under -50 dBFS RMS while the film plays
  const dbl = []; for (let i = 1; i < R.cues.length; i++) for (let k = i - 1; k >= 0 && R.cues[i][0] - R.cues[k][0] < 0.5; k--) if (Math.abs(R.cues[i][1] - R.cues[k][1]) < 0.06 && R.cues[i][0] - R.cues[k][0] < 0.12 && R.cues[k][2] === R.cues[i][2] && R.cues[k][4] === R.cues[i][4]) dbl.push([R.cues[i][1], R.cues[i][2], +(R.cues[i][1] - R.cues[k][1]).toFixed(3)]);
  const gaps = []; { let g0 = -1; R.rows.forEach((r, i) => { const q = r.rms < -50; if (q && g0 < 0) g0 = i; if ((!q || i === R.rows.length - 1) && g0 >= 0) { if (i - g0 >= 2) gaps.push([R.rows[g0].t, R.rows[i].t, i - g0]); g0 = -1; } }); }
  const rep = { html: opt.html, opt, info, from, to, sr, total: R.tot, cueTiming: R.lateS, doubles: dbl, silences: gaps, events: R.ev, rows: R.rows, cues: R.cues, map: R.map, ptrace: R.ptrace, errors: errs };
  fs.writeFileSync(P('probe.json'), JSON.stringify(rep).replace(/\},\{/g, '},\n{').replace(/\],\[/g, '],\n['));
  const anchorAt = (t0, t1) => info.anchors.filter(([t]) => t >= t0 && t < t1).map((x) => x[1]).join(','), L = [];
  L.push(`# audio probe: ${opt.html} ${JSON.stringify(ls)} scene ${from}..${to.toFixed(2)} s, speed ${opt.speed || 'film'}, ${R.dur.toFixed(1)} s real, inserts evbeat ${info.EVB_X} s @${info.T_EVB0}, evseq ${info.EVS_X} s @${info.T_EVS0}`);
  L.push(`# total: peak ${R.tot.peak} dBFS, limiter-input peak ${R.tot.prePeak} dBFS, limiter-input samples over 0.7 ${R.tot.over07}, over 1.0 ${R.tot.over1}, output samples at full scale ${R.tot.fullScale}; sources started ${R.tot.sources} (${R.tot.beds} beds), most one-shot voices at once ${R.tot.maxVoices} (real ${R.tot.maxVoicesAt} s)`);
  L.push(`# cue timing at ${opt.fps} fps (ms late against the scene clock): ${R.lateS ? `mean |${R.lateS.mean}|, p95 ${R.lateS.p95}, min ${R.lateS.min}, max ${R.lateS.max} (${R.lateS.n} cues)` : 'n/a'}`);
  L.push(`# doubles (same cue within 60 ms): ${dbl.length}${dbl.slice(0, 40).map((d) => ` ${d[1]}@${d[0]}`).join('')}`);
  L.push(`# silences (>= 2 s under -50 dBFS rms): ${gaps.map((g) => `${g[0]}..${g[1]} (${g[2]} s)`).join('; ') || 'none'}`);
  L.push('real  scene    peak   rms    pre    >0.7  >1.0  vox  cues  anchors | cues');
  for (let i = 0; i < R.rows.length; i++) { const r = R.rows[i], nx = R.rows[i + 1], cs = R.cues.filter((c) => c[0] >= r.r && c[0] < r.r + 1);
    L.push(`${String(r.r).padStart(4)}  ${r.t.toFixed(2).padStart(6)}  ${String(r.pk).padStart(6)} ${String(r.rms).padStart(6)} ${String(r.pre).padStart(6)}  ${String(r.o7).padStart(5)} ${String(r.o1).padStart(5)}  ${String(r.vox).padStart(3)}  ${String(cs.length).padStart(3)}  ${anchorAt(r.t, nx ? Math.max(nx.t, r.t) : 1e9)} | ${cs.map((c) => c[2] + (c[6] !== 1 ? '*' + c[6] : '')).join(' ')}`); }
  fs.writeFileSync(P('timeline.txt'), L.join('\n') + '\n');
  console.log(L.slice(0, 5).join('\n')); console.log(`rendered ${R.dur.toFixed(1)} s of sound in ${((Date.now() - t1) / 1000).toFixed(1)} s (DSP load ${(100 * (Date.now() - t1) / 1000 / R.dur).toFixed(1)}% of real time on this machine, with the tap and the page's own work) -> ${P('timeline.txt')}`);
  if (errs.length) console.log('PAGE ERRORS: ' + errs.length);
  await b.close();
  if (!opt.nosheet) { const r = cp.spawnSync('python3', [path.join(__dirname, 'audio_probe_sheet.py'), opt.out, '--tag', opt.tag], { stdio: 'inherit' }); if (r.status) process.exit(r.status); }
})().catch((e) => { console.error(e); process.exit(3); });
