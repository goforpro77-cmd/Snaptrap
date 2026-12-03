#!/usr/bin/env node
/* Round 8: where a sphincter's drawn mesh (the bulbs, or the collar in classic) comes into her: per frame, the deepest vertex's profile
   row (0 = the top edge on the wall, NR-1 the bottom edge), its depth, and how deep the wall-edge rows / the rest go.
   usage: node tools/sph_probe.js --html snaptrap.html --ring car --win "46.5,46.8" [--sph lobes] [--models ps1] [--warm 1] [--regut 1: run the creature pass again after the frame, with her as she ended it] */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', ring: 'car', win: '46.5,46.8', sph: 'lobes', models: null, warm: '1' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([s, m]) => { try { localStorage.setItem('snaptrap-sph', s); if (m) localStorage.setItem('snaptrap-models', m); } catch (e) {} }, [opt.sph, opt.models]);
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 });
  await p.evaluate(() => window.__st.start('director')); if (opt.regut) await p.evaluate(() => { window.__reGut = true; });
  const [t0, t1] = opt.win.split(',').map(Number), dt = 1 / 60;
  for (let t = t0 - +opt.warm; t < t0; t += dt) await p.evaluate((t) => window.__st.stepTo(t), t);
  for (let t = t0; t <= t1 + 1e-9; t += dt) {
    const r = await p.evaluate(([t, k]) => { window.__st.stepTo(t); if (window.__reGut) window.__st.dbg.gutAnim(t, 0); const D = window.__st.dbg, C = window.__sph[k].collar, Bm = C.bulb && C.bulb.mesh.visible ? C.bulb : null, M = Bm ? Bm.mesh : C.mesh, NA = Bm ? Bm.NB : C.NA;
      const A = M.geometry.attributes.position.array, NP = A.length / 3 / (NA + 1), v = new D.THREE.Vector3(); M.updateMatrixWorld(true);
      let w = { d: 1e9 }, edge = 1e9, mid = 1e9;
      for (let i = 0; i < A.length / 3; i++) { v.set(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]).applyMatrix4(M.matrixWorld); const d = D.bodySD(v.x, v.y, v.z), row = i % NP;
        if (row === 0 || row === NP - 1) edge = Math.min(edge, d); else mid = Math.min(mid, d); if (d < w.d) w = { d, row, col: Math.floor(i / NP) }; }
      return { t, d: w.d * 1000, row: w.row, col: w.col, NP, edge: edge * 1000, mid: mid * 1000 }; }, [+t.toFixed(4), opt.ring]);
    console.log(`${r.t.toFixed(3)}  deepest ${r.d.toFixed(1)} mm row ${r.row}/${r.NP - 1} col ${r.col}   edges ${r.edge.toFixed(1)}  inner rows ${r.mid.toFixed(1)}`);
  }
  await b.close();
})();
