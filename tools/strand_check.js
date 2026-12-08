#!/usr/bin/env node
/* Strand check: the mucus ropes (12b: the throat's and the cardia's webs, the labyrinth's, the stomach's ceiling), EVERY frame as play steps it.
   Scene time advances as play does (t += 1/fps * speed * slowAt(t), one whole window.__st.stepTo per frame). Per frame, over every drawn rope:
     vis / broken   ropes drawn, and how many are snapped (two halves)
     snaps / joins  snaps and re-joins in the simulation since the last frame (simulation ticks, 60 Hz)
     pen            the deepest any drawn rope goes into her body proxy (mm; along each segment, 4 samples, less its drawn radius;
                    > 0 = inside her)
     stretch        the longest whole rope's drawn length over its rest length L0, and the thinnest radius drawn (fraction of r0)
     ms             updateStrands' time this frame (the frame a seek lands on includes its re-simulation)
   --seek N: at N frames spread over the window, the frame is also reached by a seek (from 5 s, then stepTo) and the ropes' SIMULATED nodes
   are compared with the played ones (max |difference|, m: 0 = seek-safe), and the drawn ones (they also carry the walls' own seek behaviour).
   --sheets DIR: every 2nd frame at 60 fps (30 fps sheets), from each --views: cine (the directed camera), follow ("Follow her"), up / down
   (a fixed lens on the ring's axis, --dist m up / down the tube from the --ring's centre, looking at it: thr or car), along (a lens --dist
   m ahead of her down the gullet, looking back at her), sto (a lens low in the stomach looking up at the ceiling and the cardia); 6 x N tiles.
   usage: node tools/strand_check.js --html snaptrap.html [--models ps1] [--t0 19.6] [--t1 21.5] [--fps 60] [--speed 0.75] [--seek 6]
          [--sheets DIR --views cine,follow,up,down --ring thr --dist 0.6 --per 30 --w 240 --h 150 --style color|vhs80] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, fps: '60', speed: '0.75', t0: '19.6', t1: '21.5', seek: '0', sheets: null, views: 'cine,follow,up,down', ring: 'thr', dist: '0.6', per: '30', w: '240', h: '150', style: null, pre: '1.0' };
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); opt[k] = a[++i]; }
const PAGE = `(() => {
  const D = window.__st.dbg, X = window.__strands, sd = D.bodySD;
  let lastS = X.RPS.snaps, lastJ = X.RPS.joins;
  window.__sc = { at(t) { const r = { t: +t.toFixed(4), vis: 0, broken: 0, snaps: X.RPS.snaps - lastS, joins: X.RPS.joins - lastJ, pen: -1e9, penAt: '', stretch: 0, thin: 9, ms: +X.RPS.ms.toFixed(2), sim: +X.RPS.simMs.toFixed(2), pin: 0 };
      lastS = X.RPS.snaps; lastJ = X.RPS.joins; const her = D.char.visible;
      for (const s of X.strands) { if (!s.rope || !s.vis) continue; r.vis++; if (s.broken) r.broken++; const P = s.p, n = s.n; let len = 0;
        for (let k = 0; k < n - 1; k++) { if (k === s.kb) continue; const o = k * 3, l = Math.hypot(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]); len += l;
          if (her) for (let q = 0; q <= 3; q++) { const u = q / 3, rad = s.rad[k] + (s.rad[k + 1] - s.rad[k]) * u; if (rad <= 0) continue; const x = P[o] + (P[o + 3] - P[o]) * u, y = P[o + 1] + (P[o + 4] - P[o + 1]) * u, z = P[o + 2] + (P[o + 5] - P[o + 2]) * u;
            const pen = rad - sd(x, y, z); if (pen > r.pen) { r.pen = pen; r.penAt = s.set + '#' + s.i + ':' + k; r.penWhy = 'u ' + u.toFixed(2) + ' sd ' + (sd(x, y, z) * 1000).toFixed(1) + ' r ' + (rad * 1000).toFixed(1) + ' | nodes sd ' + (sd(P[o], P[o + 1], P[o + 2]) * 1000).toFixed(1) + ' / ' + (sd(P[o + 3], P[o + 4], P[o + 5]) * 1000).toFixed(1) + ' r ' + (s.rad[k] * 1000).toFixed(1) + ' / ' + (s.rad[k + 1] * 1000).toFixed(1) + ' mm'; } } }
        for (let k = 1; k < n - 1; k++) if (s.rad[k] > 0) r.thin = Math.min(r.thin, s.rad[k] / s.r0);
        if (!s.broken) r.stretch = Math.max(r.stretch, len / s.L0); if ((s.pin || 0) > r.pin) { r.pin = s.pin; r.pinAt = s.set + '#' + s.i; } }
      r.pen = r.pen < -1e8 ? null : +(r.pen * 1000).toFixed(1); r.stretch = +r.stretch.toFixed(2); r.pin = +(r.pin * 1000).toFixed(0); r.thin = r.thin > 8 ? null : +r.thin.toFixed(2); return r; },
    sim() { return X.RG.map((G) => G.list.flatMap((s) => Array.from(s.sp))); }, drawn() { return X.strands.filter((s) => s.rope).map((s) => s.vis ? Array.from(s.p) : []); },
    dev(A, B) { let m = 0; A.forEach((a, i) => a.forEach((v, j) => { if (B[i] && B[i].length === a.length) m = Math.max(m, Math.abs(v - B[i][j])); })); return m; } };
})()`;
const lensJS = (view, ring, dist) => `(() => { const D = window.__st.dbg, G = D.gut, T = D.THREE, V = T.Vector3, t = window.__st.t;
  if ('${view}' === 'up' || '${view}' === 'down') { const g = '${ring}' === 'thr' ? G.throatRing : G.cardiaRing, ax = new V(0, 1, 0).applyQuaternion(g.quaternion), s = '${view}' === 'up' ? 1 : -1;
    const side = new V(1, 0, 0).applyQuaternion(g.quaternion); const p = g.position.clone().addScaledVector(ax, s * ${dist}).addScaledVector(side, 0.06); window.__st.camAt(p.toArray(), g.position.toArray()); return; }
  if ('${view}' === 'along') { const P = D.pump, u = Math.min(0.995, (P.herM(t) + ${dist}) / P.GUL_LEN), c = D.gulletCurve.getPointAt(u), h = D.gulletCurve.getPointAt(Math.max(0, (P.herM(t) - 0.2) / P.GUL_LEN)); window.__st.camAt(c.toArray(), h.toArray()); return; }
  if ('${view}' === 'sto') { const S = G.cardiaRing.position.clone(), l = S.clone(); l.y -= 1.2; const p = S.clone().lerp(l, 1); p.x += 0.3; window.__st.camAt(p.toArray(), S.toArray()); return; } })()`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const W = +opt.w, H = +opt.h, sheets = !!opt.sheets;
  const p = await b.newPage({ viewport: sheets ? { width: W, height: H } : { width: 320, height: 200 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (process.env.SNAPTRAP_GUTCUT) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutcut', m); } catch (e) {} }, process.env.SNAPTRAP_GUTCUT);   // (env SNAPTRAP_GUTCUT=tight|classic|longtake|handheld: round 15, 14_camera)
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); })()`);
  await p.evaluate(PAGE);
  if (opt.style) await p.evaluate(`window.__st.style('${opt.style}')`);
  if (sheets) await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,.panel,header,footer{display:none!important}' });
  const t0 = +opt.t0, t1 = +opt.t1, speed = +opt.speed, fps = +opt.fps, pre = +opt.pre;
  const views = sheets ? opt.views.split(',') : ['cine'];
  for (const view of views) {
    const fixed = ['up', 'down', 'along', 'sto'].includes(view), setCam = view === 'follow' ? `window.__st.follow(true)` : fixed ? lensJS(view, opt.ring, opt.dist) : `window.__st.cine()`;
    await p.evaluate(`window.__st.setT(${t0 - pre}); ${view === 'follow' ? '' : 'window.__st.follow(false);'} ${setCam}; window.__st.stepTo(${t0 - pre});`);
    let t = t0 - pre;
    const step = async (n, keep) => p.evaluate(([t, n, fps, speed, keep, lj]) => { const s = window.__st, D = s.dbg, out = [];
      for (let i = 0; i < n; i++) { const dt = Math.min(0.05, 1 / fps) * speed * D.slowAt(t); t += dt; if (lj) eval(lj); s.stepTo(t); const r = window.__sc.at(t); if (keep) out.push(r); }
      return { t, out }; }, [t, n, fps, speed, keep, fixed ? lensJS(view, opt.ring, opt.dist) : null]);
    while (t < t0 - 1e-6) { const r = await step(1, false); t = r.t; }
    const rows = []; let k = 0;
    if (!sheets) {
      const nSeek = +opt.seek, seekAt = new Set(); const nF = Math.round((t1 - t0) * fps / speed); for (let i = 0; i < nSeek; i++) seekAt.add(Math.round((i + 0.5) / nSeek * nF));
      let f = 0, devS = 0, devD = 0;
      while (t < t1) { const r = await step(1, true); t = r.t; rows.push(...r.out); f++;
        if (seekAt.has(f)) { const d = await p.evaluate((t) => { const A = window.__sc.sim(), Ad = window.__sc.drawn(); window.__st.stepTo(5); window.__st.stepTo(t); const B = window.__sc.sim(), Bd = window.__sc.drawn();
            return [window.__sc.dev(A, B), window.__sc.dev(Ad, Bd)]; }, t);
          devS = Math.max(devS, d[0]); devD = Math.max(devD, d[1]); console.log(`seek @${t.toFixed(3)}: simulated ${d[0].toExponential(2)} m, drawn ${(d[1] * 1000).toFixed(1)} mm`); } }
      report(rows); if (nSeek) console.log(`seek: simulated max ${devS.toExponential(2)} m (0 = seek-safe), drawn max ${(devD * 1000).toFixed(1)} mm (walls' own seek behaviour included)`);
      continue; }
    const dir = path.join(opt.sheets, view); fs.mkdirSync(dir, { recursive: true });
    while (t < t1) { const r = await step(2, true); t = r.t; rows.push(...r.out);
      const f = path.join(dir, `f${String(k).padStart(5, '0')}_${t.toFixed(3)}.png`); await p.screenshot({ path: f }); k++; }
    const files = fs.readdirSync(dir).filter((f) => /^f\d+_/.test(f)).sort(), per = +opt.per;
    for (let i = 0; i < files.length; i += per) { const chunk = files.slice(i, i + per), a0 = chunk[0].split('_')[1].replace('.png', ''), a1 = chunk[chunk.length - 1].split('_')[1].replace('.png', '');
      const args = []; for (const f of chunk) args.push('-label', f.split('_')[1].replace('.png', ''), path.join(dir, f));
      execFileSync('montage', [...args, '-tile', '6x', '-geometry', `${W}x${H}+2+2`, '-pointsize', '10', '-background', '#222', '-fill', '#ddd', path.join(opt.sheets, `${view}_${a0}-${a1}.jpg`)]); }
    console.log(view, 'sheets:', Math.ceil(files.length / per));
  }
  await b.close();
  if (errs.length) console.log(errs.slice(0, 10).join('\n'));
  function report(rows) {
    const pen = rows.filter((r) => r.pen !== null), bad = pen.filter((r) => r.pen > 0);
    const mx = (k) => Math.max(...rows.map((r) => r[k] || 0));
    console.log(`frames ${rows.length}  t ${rows[0] && rows[0].t}..${rows.length && rows[rows.length - 1].t}`);
    console.log(`ropes drawn max ${mx('vis')}  snapped max ${mx('broken')}  snaps ${rows.reduce((a, r) => a + r.snaps, 0)}  joins ${rows.reduce((a, r) => a + r.joins, 0)}`);
    console.log(`penetration into her: frames > 0: ${bad.length}  > 3 mm: ${bad.filter((r) => r.pen > 3).length}  > 10 mm: ${bad.filter((r) => r.pen > 10).length}  worst ${pen.length ? Math.max(...pen.map((r) => r.pen)).toFixed(1) : '-'} mm ${bad.length ? 'at ' + bad.sort((x, y) => y.pen - x.pen)[0].t + ' ' + bad[0].penAt : ''}`);
    for (const r of bad.slice(0, +(opt.why || 0))) console.log(`  t=${r.t} ${r.pen} mm ${r.penAt}: ${r.penWhy}`);   // (--why N: the N worst frames' worst segment sample)
    console.log(`stretch max ${mx('stretch')}  thinnest ${Math.min(...rows.map((r) => r.thin === null ? 9 : r.thin))}  pin max ${mx('pin')} mm (${(rows.find((r) => r.pin === mx('pin')) || {}).pinAt})  pin p95 ${rows.map((r) => r.pin).sort((x, y) => x - y)[Math.floor(rows.length * 0.95)]} mm  sim ms mean ${(rows.reduce((a, r) => a + r.sim, 0) / Math.max(1, rows.length)).toFixed(2)}  ms max ${mx('ms')}  ms mean ${(rows.reduce((a, r) => a + r.ms, 0) / Math.max(1, rows.length)).toFixed(2)}  ms p95 ${rows.map((r) => r.ms).sort((x, y) => x - y)[Math.floor(rows.length * 0.95)] || 0}`);
    const ev = rows.filter((r) => r.snaps || r.joins).map((r) => `${r.t}:${r.snaps ? 's' + r.snaps : ''}${r.joins ? 'j' + r.joins : ''}`); if (ev.length) console.log('events', ev.slice(0, 60).join(' '));
  }
})();
