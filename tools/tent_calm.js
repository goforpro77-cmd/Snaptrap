#!/usr/bin/env node
/* How much the stomach's tentacles (12c) thrash (lab18, round 18 "tentcalm"): plays the stomach section at a fixed frame rate (__st.tick, speed 1,
   real time) and, every frame, follows each live tentacle's mid-point and tip as DRAWN (the rings, after the wall / body / lens guards and the
   settle filter) and as SIMULATED (its points): speed, acceleration, direction flips (the velocity turning more than 90 deg between frames
   while moving > 5 cm/s) per second; and guard snaps: a drawn ring moving more than 1 cm further in a frame than its simulated point did.
   Also the worst half-seconds (sum of tip accelerations over the tentacles) with the shot playing.
   usage: node tools/tent_calm.js --html snaptrap.html [--models detailed] [--from 57] [--to 85] [--fps 60] [--ls k=v,..] [--json out.json] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', models: 'detailed', from: '57', to: '85', fps: '60', ls: '', json: null, quality: 'high' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } }); p.on('pageerror', (e) => console.log('pageerror ' + String(e).slice(0, 300)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([m, q, kv]) => { try { localStorage.setItem('snaptrap-models', m); localStorage.setItem('snaptrap-quality', q); if (kv) for (const s of kv.split(',')) { const i = s.indexOf('='); localStorage.setItem(s.slice(0, i), s.slice(i + 1)); } } catch (e) {} }, [o.models, o.quality, o.ls]);
  await p.addInitScript(() => { const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__st.dbg.tn, null, { timeout: 240000 });
  const r = await p.evaluate(([T0, T1, F]) => { const s = window.__st, TN = s.dbg.tn.tents; window.__freeze(1e6); s.start('play'); s.S.hand = 0; s.S.speed = 1; s.manual(true); s.dbg.renderer.render = () => {};
    s.stepTo(T0); s.stepTo(T0); s.play(true);
    const st = {}, prev = {}, bins = {}; let snaps = 0, snapMax = 0, frames = 0, nodeFrames = 0;
    const acc = (key) => st[key] || (st[key] = { v: [], a: [], flips: 0, live: 0 });
    let lastT = s.t;
    while (s.t < T1 && frames < 100000) { s.tick(1000 / F); frames++; const t = s.t, dt = t - lastT; lastT = t; if (!(dt > 1e-5)) continue;
      for (const T of TN) { if (!T.on || !T.mesh.visible) { delete prev[T.key]; continue; }
        const RG = T.rings, nr = RG.n; if (nr < 4) continue;
        const pts = { tipD: (nr - 1) * 3, midD: Math.floor(nr / 2) * 3 }, P = T.p, n = T.n, simPts = { tipS: (n - 1) * 3, midS: Math.floor(n / 2) * 3 };
        const cur = {}; for (const [k, i] of Object.entries(pts)) cur[k] = [RG.c[i], RG.c[i + 1], RG.c[i + 2]]; for (const [k, i] of Object.entries(simPts)) cur[k] = [P[i], P[i + 1], P[i + 2]];
        // guard snaps: every whole ring against its simulated point
        const ringsAt = []; for (let j = 0; j < nr; j += 4) ringsAt.push([RG.c[j * 3], RG.c[j * 3 + 1], RG.c[j * 3 + 2], P[Math.min(n - 1, j / 4) * 3], P[Math.min(n - 1, j / 4) * 3 + 1], P[Math.min(n - 1, j / 4) * 3 + 2]]);
        const pv = prev[T.key];
        if (pv && pv.nr === nr) { for (const k of Object.keys(cur)) { const q = cur[k], q0 = pv.cur[k], v = [(q[0] - q0[0]) / dt, (q[1] - q0[1]) / dt, (q[2] - q0[2]) / dt], sp = Math.hypot(...v), S = acc(T.key + ':' + k); S.v.push(sp); S.live += dt;
              const v0 = pv.vel[k]; if (v0) { const ac = Math.hypot(v[0] - v0[0], v[1] - v0[1], v[2] - v0[2]) / dt; S.a.push(ac); if (k === 'tipD') { const bk = Math.floor(t * 2) / 2; bins[bk] = (bins[bk] || 0) + ac * dt; }
                if (sp > 0.05 && Math.hypot(...v0) > 0.05 && v[0] * v0[0] + v[1] * v0[1] + v[2] * v0[2] < 0) S.flips++; }
              pv.vel[k] = v; }
          for (let i = 0; i < ringsAt.length; i++) { const A = ringsAt[i], B = pv.rings[i]; if (!B) continue; nodeFrames++; const ex = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) - Math.hypot(A[3] - B[3], A[4] - B[4], A[5] - B[5]); if (ex > 0.01) { snaps++; if (ex > snapMax) snapMax = ex; } }
          pv.cur = cur; pv.rings = ringsAt; }
        else prev[T.key] = { nr, cur, rings: ringsAt, vel: {} };
      }
      if (!s.playing && t < T1 - 0.1) s.play(true);
    }
    const q = (A, f) => { if (!A.length) return 0; const B = A.slice().sort((x, y) => x - y); return B[Math.min(B.length - 1, Math.floor(f * B.length))]; };
    const out = {}; for (const [k, S] of Object.entries(st)) out[k] = { live: +S.live.toFixed(2), flipsPerS: +(S.flips / Math.max(1e-6, S.live)).toFixed(2), vP95: +q(S.v, 0.95).toFixed(3), aP95: +q(S.a, 0.95).toFixed(2), aMax: +q(S.a, 1).toFixed(1) };
    const worst = Object.entries(bins).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([bt, v]) => { const sh = s.dbg.shotIndex(+bt + 0.25, s.dbg.pose(+bt + 0.25)); return { t: +bt, score: +v.toFixed(2), shot: sh }; });
    return { frames, out, snaps, snapPerS: +(snaps / Math.max(1e-6, T1 - T0)).toFixed(2), snapMax: +snapMax.toFixed(3), nodeFrames, worst };
  }, [+o.from, +o.to, +o.fps]);
  // shot names
  const names = await p.evaluate(() => { try { const s = window.__st; return [...document.querySelectorAll('#shots > *')].map((b) => b.textContent.trim()); } catch (e) { return []; } });
  for (const w of r.worst) w.name = names[w.shot] || '';
  console.log(`fps ${o.fps}  ${r.frames} frames  guard snaps (>1 cm past the sim in a frame): ${r.snaps} (${r.snapPerS}/s of film, max ${(r.snapMax * 100).toFixed(1)} cm) of ${r.nodeFrames} ring-frames`);
  const keys = Object.keys(r.out).sort(); let agg = { D: { f: 0, l: 0, a: [] }, S: { f: 0, l: 0, a: [] } };
  for (const k of keys) { const v = r.out[k]; console.log(`  ${k.padEnd(10)} live ${v.live}s  flips/s ${v.flipsPerS}  speed p95 ${v.vP95} m/s  accel p95 ${v.aP95} m/s2  max ${v.aMax}`); }
  console.log('  worst half-seconds (tip accel summed): ' + r.worst.map((w) => `${w.t}s [${w.name}] ${w.score}`).join('  |  '));
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(r, null, 1));
  await b.close();
})();
