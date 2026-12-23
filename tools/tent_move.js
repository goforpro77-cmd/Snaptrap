#!/usr/bin/env node
/* How far the stomach's tentacles' DRAWN rings move per frame (sph18, round 18 "tentstage"): plays the stomach section at a fixed frame
   rate in real time (__st.tick, speed 1, as tools/tent_calm.js) and, every frame, measures each drawn ring's move since the last frame (cm).
   Rings are classed: "wound" (drawn exactly on her: the coil), "strike" (the tentacle is reaching / striking / lashing, or the take while the
   coil closes, or C's cut: moves there are deliberate), "free" (everything else). Reports p95 / p99 / max and the share over 3 cm per class,
   and the worst half-seconds by the free and wound rings' max, with the stomach's squeeze there (stoSqueezeAt at her, the crush).
   usage: node tools/tent_move.js --html snaptrap.html [--models detailed] [--from 57] [--to 85] [--fps 60] [--ls k=v,..] [--json out.json] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', models: 'detailed', from: '57', to: '85', fps: '60', ls: '', json: null, quality: 'high', trace: '' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } }); p.on('pageerror', (e) => console.log('pageerror ' + String(e).slice(0, 300)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([m, q, kv]) => { try { localStorage.setItem('snaptrap-models', m); localStorage.setItem('snaptrap-quality', q); if (kv) for (const s of kv.split(',')) { const i = s.indexOf('='); localStorage.setItem(s.slice(0, i), s.slice(i + 1)); } } catch (e) {} }, [o.models, o.quality, o.ls]);
  await p.addInitScript(() => { const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__tent, null, { timeout: 240000 });
  const r = await p.evaluate(([T0, T1, F, TR]) => { const tr = TR ? TR.split(',').map(Number) : null, trace = []; const s = window.__st, TN = window.__tent.tents; window.__freeze(1e6); s.start('play'); s.S.hand = 0; s.S.speed = 1; s.manual(true); s.dbg.renderer.render = () => {};
    s.stepTo(T0); s.stepTo(T0); s.play(true);
    const cls = { free: [], wound: [], strike: [] }, prev = {}, bins = {}; let frames = 0;
    while (s.t < T1 && frames < 100000) { s.tick(1000 / F); frames++; const t = s.t;
      const sq = window.__tent.squeeze ? window.__tent.squeeze() : [0, 0, 0], bk = (Math.floor(t * 2) / 2).toFixed(1), B = bins[bk] || (bins[bk] = { free: 0, wound: 0, sq: 0, who: '' }); B.sq = Math.max(B.sq, sq[0]);
      for (const T of TN) { const D = T.D;
        for (const [RG, tag] of [[T.rings, ''], [T.rings2, '2']]) { const key = T.key + tag;
          if (!RG || !T.on || !T.mesh.visible || (tag && !(T.mesh2 && T.mesh2.visible)) || RG.n < 2) { delete prev[key]; continue; }
          const n = RG.n, pv = prev[key];
          const strike = (!D.limb && D.tipW > 0.2) || (D.limb && D.W < 0.99) || (D.cut && t < window.__tent.beats.cut + 0.6) || tag === '2';
          if (pv && pv.n === n) for (let j = 0; j < n; j++) { const q = j * 3, d = Math.hypot(RG.c[q] - pv.c[q], RG.c[q + 1] - pv.c[q + 1], RG.c[q + 2] - pv.c[q + 2]) * 100;
            const c = strike ? 'strike' : RG.w[j] > 0.5 ? 'wound' : 'free'; cls[c].push(d);
            if (c !== 'strike' && d > B[c]) { B[c] = d; if (c === 'free' && d >= B.free) B.who = key + ':' + j + '/' + n; } }
          if (tr && t >= tr[0] && t <= tr[1] && pv && pv.n === n) { let bj = -1, bd = 0; for (let j = 0; j < n; j++) { const q = j * 3, d = Math.hypot(RG.c[q] - pv.c[q], RG.c[q + 1] - pv.c[q + 1], RG.c[q + 2] - pv.c[q + 2]) * 100; if (d > bd) { bd = d; bj = j; } }
            if (bd > 3) { const q = bj * 3, k = Math.min(T.n - 1, Math.round(bj / ((n - 1) / (T.n - 1)))), P = T.p, pp = pv.p; trace.push(`${t.toFixed(3)} ${key} ring ${bj}/${n} moved ${bd.toFixed(1)} cm  w ${RG.w[bj].toFixed(2)} r ${(RG.r[bj]*100).toFixed(1)}  sim pt ${k} moved ${pp ? (100 * Math.hypot(P[k*3]-pp[k*3], P[k*3+1]-pp[k*3+1], P[k*3+2]-pp[k*3+2])).toFixed(1) : '-'}  limb ${D.limb} W ${(+D.W).toFixed(2)} tipW ${D.tipW.toFixed(2)} strike ${strike}  ring at ${[RG.c[q],RG.c[q+1],RG.c[q+2]].map(x=>x.toFixed(2))} sim at ${[P[k*3],P[k*3+1],P[k*3+2]].map(x=>x.toFixed(2))} wallGap ${window.__tent.wallGap(RG.c[q],RG.c[q+1],RG.c[q+2]).toFixed(3)} camD ${(()=>{const c=s.dbg.cam.position;return Math.hypot(RG.c[q]-c.x,RG.c[q+1]-c.y,RG.c[q+2]-c.z).toFixed(2)+"/"+Math.hypot(P[k*3]-c.x,P[k*3+1]-c.y,P[k*3+2]-c.z).toFixed(2)})()} simWallGap ${window.__tent.wallGap(P[k*3],P[k*3+1],P[k*3+2]).toFixed(3)}`); } }
          prev[key] = { n, c: RG.c.slice(0, n * 3), p: T.p.slice() }; } }
      if (!s.playing && t < T1 - 0.1) s.play(true); }
    const q = (A, f) => { if (!A.length) return 0; const S = A.slice().sort((x, y) => x - y); return S[Math.min(S.length - 1, Math.floor(f * S.length))]; };
    const out = {}; for (const [k, A] of Object.entries(cls)) out[k] = { n: A.length, p95: +q(A, 0.95).toFixed(2), p99: +q(A, 0.99).toFixed(2), max: +q(A, 1).toFixed(1), over3: +(100 * A.filter((x) => x > 3).length / Math.max(1, A.length)).toFixed(3) };
    const all = cls.free.concat(cls.wound); out.freeWound = { n: all.length, p95: +q(all, 0.95).toFixed(2), p99: +q(all, 0.99).toFixed(2), max: +q(all, 1).toFixed(1), over3: +(100 * all.filter((x) => x > 3).length / Math.max(1, all.length)).toFixed(3) };
    const worst = Object.entries(bins).map(([t, B]) => ({ t: +t, m: Math.max(B.free, B.wound), free: +B.free.toFixed(1), wound: +B.wound.toFixed(1), sq: +B.sq.toFixed(2), who: B.who, shot: s.dbg.shotIndex(+t + 0.25, s.dbg.pose(+t + 0.25)) })).sort((x, y) => y.m - x.m).slice(0, 10);
    return { trace, frames, out, worst, bins: Object.fromEntries(Object.entries(bins).map(([t, B]) => [t, [+B.free.toFixed(1), +B.wound.toFixed(1), +B.sq.toFixed(2)]])) };
  }, [+o.from, +o.to, +o.fps, o.trace]);
  if (r.trace) for (const l of r.trace) console.log(l);
  const names = await p.evaluate(() => { try { return [...document.querySelectorAll('#shots > *')].map((b) => b.textContent.trim()); } catch (e) { return []; } });
  console.log(`fps ${o.fps}  ${r.frames} frames  drawn ring move per frame (cm):`);
  for (const [k, v] of Object.entries(r.out)) console.log(`  ${k.padEnd(9)} n ${v.n}  p95 ${v.p95}  p99 ${v.p99}  max ${v.max}  >3cm ${v.over3}%`);
  console.log('  worst half-seconds (free/wound max cm, squeeze at her):'); for (const w of r.worst) console.log(`    ${w.t}s  free ${w.free} (${w.who})  wound ${w.wound}  squeeze ${w.sq}  [${names[w.shot] || w.shot}]`);
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(r, null, 1));
  await b.close();
})();
