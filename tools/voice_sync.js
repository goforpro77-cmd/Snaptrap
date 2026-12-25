#!/usr/bin/env node
/* Round 20 (snd20): her voice against her face. For every cue of her voice (cry 0 cry / 1 whimper / 2 stifled scream / 3 effort, gasp, g_gasp,
   g_catch, ev_ugh) the face's jaw and its fear at the cue (window.__face.faceAt on the pose: pure in t), and the widest jaw within
   -0.1 .. +0.35 s; and the other way: every moment the jaw swings wide (> --jaw 0.5, a local peak) in the gut with no voice cue within 0.45 s.
   usage: node tools/voice_sync.js [--html snaptrap.html] [--models ps1] [--ls k=v,...] [--from 19] [--to end] [--jaw 0.5] */
const { chromium } = require('playwright'); const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: 'ps1', ls: '', from: '19', to: 'end', jaw: '0.5' }; for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } }); p.on('pageerror', (e) => console.log('pageerror ' + e));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' })); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const ls = { 'snaptrap-models': opt.models }; for (const kv of opt.ls.split(',').filter(Boolean)) { const [k, v] = kv.split('='); ls[k] = v; }
  await p.addInitScript((ls) => { try { for (const k in ls) localStorage.setItem(k, ls[k]); } catch (e) {} }, ls);
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg && window.__face, null, { timeout: 240000 }); await p.waitForTimeout(500);
  const R = await p.evaluate(({ from, to, jawMin }) => { const s = window.__st, I = s.audio.info(), F = window.__face, pose = s.dbg.pose, end = to === 'end' ? I.anchors.find((x) => x[1] === 'BONES')[0] : +to;
    s.start('director'); s.play(false); const fa = (t) => { const o = Object.assign({}, F.FACE); F.faceAt(t, pose(t), o); return o; };
    const V = new Set(['cry', 'gasp', 'g_gasp', 'g_catch', 'ev_ugh']), cues = I.cues.filter((c) => V.has(c[1]) && (c[3] === 'her' || c[1] === 'cry' || c[1] === 'gasp') && c[0] >= +from && c[0] <= end);
    const says = I.cues.filter((c) => c[1] === 'say' || c[1] === 'tail' || c[1] === 'pant').map((c) => c[1] !== 'say' ? [c[0], 'say', { d: 0.4 }] : c); const rows = cues.map((c) => { let mx = 0; for (let u = -0.1; u <= 0.35; u += 0.025) mx = Math.max(mx, fa(c[0] + u).jaw); const f = fa(c[0] + 0.06); return [c[0], c[1], c[2], +f.jaw.toFixed(2), +mx.toFixed(2), +(pose(c[0]).fear || 0).toFixed(2)]; });
    const peaks = []; let pj = 0, ppj = 0; for (let t = +from; t < end; t += 0.05) { const j = fa(t).jaw; if (pj > jawMin && pj >= ppj && pj > j && !cues.some((c) => Math.abs(c[0] - (t - 0.05)) < 0.45) && !says.some((c) => t - 0.05 > c[0] - 0.1 && t - 0.05 < c[0] + c[2].d + 0.15) && !(peaks.length && t - peaks[peaks.length - 1][0] < 0.6)) peaks.push([+(t - 0.05).toFixed(2), +pj.toFixed(2)]); ppj = pj; pj = j; }
    return { rows, peaks, anchors: I.anchors }; }, { from: opt.from, to: opt.to, jawMin: +opt.jaw });
  const an = (t) => { let n = '', a0 = 0; for (const [t0, nm] of R.anchors) if (t0 <= t) { n = nm; a0 = t0; } return n + ' + ' + (t - a0).toFixed(2); };
  console.log('her voice cues: scene s, cue, arg, jaw at +0.06 s, widest jaw -0.1..+0.35 s, fear, section   (! = a voiced cry on a shut mouth: widest jaw < 0.18)');
  let bad = 0; for (const r of R.rows) { const shut = (r[1] === 'cry' || r[1] === 'ev_ugh') && r[4] < 0.18; if (shut) bad++; console.log(`${shut ? '!' : ' '} ${r[0].toFixed(2).padStart(7)}  ${r[1].padEnd(8)} ${String(typeof r[2] === 'number' ? +r[2].toFixed(2) : r[2]).padEnd(5)} ${String(r[3]).padEnd(5)} ${String(r[4]).padEnd(5)} ${String(r[5]).padEnd(5)} ${an(r[0])}`); }
  console.log(`${R.rows.length} voice cues, ${bad} on a shut mouth`); console.log(`\nher jaw wide (> ${opt.jaw}) with no voice within 0.45 s: ${R.peaks.length}`); for (const pk of R.peaks) console.log(`  ${pk[0].toFixed(2).padStart(7)}  jaw ${pk[1]}  ${an(pk[0])}`);
  await b.close(); })().catch((e) => { console.error(e); process.exit(3); });
