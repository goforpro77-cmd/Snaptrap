#!/usr/bin/env node
/* sph18 round 19: the clearance between the stomach's tentacles and the everters / the sphincter head, every frame, in continuous playback
   (__st.tick at a fixed frame rate, as tools/tent_move.js). Per frame: the least (centre distance - both radii) between any drawn tentacle ring
   (rings and rings2) and any row of a stalk's drawn path (12dz SPW_PATH, this frame's only), and each visible head's bounding sphere (12dy
   head mesh, its geometry's bounding sphere in the world). Reports the worst, the frames under 0 (through) and under 2 cm, per pair, and the
   worst half-seconds.
   usage: node tools/tent_ev.js --html snaptrap.html [--models detailed] [--from 46] [--to 92] [--fps 60] [--ls k=v,..] [--json out.json] [--heads on] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', models: 'detailed', from: '46', to: '92', fps: '60', ls: '', json: null, quality: 'high', heads: 'on' };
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
  const r = await p.evaluate(([T0, T1, F, HD]) => { const s = window.__st, TN = window.__tent.tents, THREE = window.THREE; window.__freeze(1e6); s.start('play'); s.S.hand = 0; s.S.speed = 1; s.manual(true);
    s.stepTo(T0); s.stepTo(T0); s.play(true);
    const E = window.__tent.ev(); if (!E) return { none: true };
    const pairs = {}, bins = {}, all = [], prevAll = []; let frames = 0, worst = { d: 1e9 }; const sph = new THREE.Sphere();
    while (s.t < T1 && frames < 100000) { s.tick(1000 / F); frames++; const t = s.t; let fm = 1e9, fw = null, pm = 1e9;
      const caps = [];   // [x, y, z, r, label]
      E.P.forEach((P, i) => { if (!P || P.t !== t || !P.n) return; const lab = E.S[i].key + (E.S[i].over ? '(sphincter)' : ''); for (let w = 0; w < P.n; w++) caps.push([P.c[w * 3], P.c[w * 3 + 1], P.c[w * 3 + 2], P.r[w], lab]); });
      if (HD && E.H) E.H.forEach((h, i) => { if (!h || !h.g || !h.g.visible) return; let g = null; h.g.traverse((m) => { if (!g && m.isMesh && m.visible && m.geometry) g = m; }); if (!g) return;
        if (!g.geometry.boundingSphere) g.geometry.computeBoundingSphere(); g.updateWorldMatrix(true, false); sph.copy(g.geometry.boundingSphere).applyMatrix4(g.matrixWorld);
        caps.push([sph.center.x, sph.center.y, sph.center.z, sph.radius * 0.8, E.S[i].key + (E.S[i].over ? '(sphincter)' : '') + ' head']); });
      if (caps.length) for (const T of TN) { if (!T.on || !T.mesh.visible) continue;
        for (const [RG, tag] of [[T.rings, ''], [T.rings2, '2']]) { if (!RG || RG.n < 2 || (tag && !(T.mesh2 && T.mesh2.visible))) continue;
          for (let j = 0; j < RG.n; j++) { const x = RG.c[j * 3], y = RG.c[j * 3 + 1], z = RG.c[j * 3 + 2], rr = RG.r[j];
            for (const c of caps) { const d = Math.hypot(x - c[0], y - c[1], z - c[2]) - rr - c[3]; if (d < fm) { fm = d; fw = T.key + tag + ' / ' + c[4] + ((RG.fb ? RG.fb[j] : 0) > 0.5 ? ' [held ring]' : ''); } }
            if (E.C) for (let q = 0; q < E.C.n; q++) { const d = Math.hypot(x - E.C.c[q * 4], y - E.C.c[q * 4 + 1], z - E.C.c[q * 4 + 2]) - rr - E.C.c[q * 4 + 3]; if (d < pm) pm = d; } } } }
      if (E.C && E.C.n) { prevAll.push(pm); }
      if (fw) { all.push(fm); const P = pairs[fw] || (pairs[fw] = { min: 1e9, through: 0, near: 0, at: 0 }); if (fm < P.min) { P.min = fm; P.at = t; } if (fm < 0) P.through++; if (fm < 0.02) P.near++;
        const bk = (Math.floor(t * 2) / 2).toFixed(1); if (!bins[bk] || fm < bins[bk].d) bins[bk] = { d: fm, who: fw }; if (fm < worst.d) worst = { d: fm, t, who: fw }; }
      if (!s.playing && t < T1 - 0.1) s.play(true); }
    const through = all.filter((d) => d < 0).length, near = all.filter((d) => d < 0.02).length;
    return { frames, measured: all.length, worst, through, near, prev: { n: prevAll.length, min: Math.min(...prevAll, 1e9), through: prevAll.filter((d) => d < 0).length }, pairs, bins: Object.entries(bins).map(([t, B]) => ({ t: +t, d: B.d, who: B.who })).sort((x, y) => x.d - y.d).slice(0, 12) };
  }, [+o.from, +o.to, +o.fps, o.heads === 'on']);
  if (r.none) { console.log('no everters in this build'); await b.close(); return; }
  const mm = (d) => (d * 1000).toFixed(0) + ' mm';
  console.log(`fps ${o.fps}  ${r.frames} frames ${o.from}-${o.to} s, ${r.measured} with a tentacle and a stalk both drawn`);
  console.log(`  tentacle vs everter / sphincter head: worst ${mm(r.worst.d)} at t=${r.worst.t && r.worst.t.toFixed(2)} (${r.worst.who}); frames through (< 0): ${r.through}; under 2 cm: ${r.near}`);
  if (r.prev.n) console.log(`  vs the stalks as 12c saw them (a frame old): worst ${mm(r.prev.min)}, frames through ${r.prev.through} of ${r.prev.n}`);
  console.log('  pairs (min, frames through, under 2 cm):'); for (const [k, v] of Object.entries(r.pairs).sort((x, y) => x[1].min - y[1].min)) console.log(`    ${k.padEnd(28)} ${mm(v.min).padStart(8)} at ${v.at.toFixed(2)}  through ${v.through}  near ${v.near}`);
  console.log('  worst half-seconds:'); for (const w of r.bins) console.log(`    ${w.t.toFixed(1)}s  ${mm(w.d)}  ${w.who}`);
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(r, null, 1));
  await b.close();
})();
