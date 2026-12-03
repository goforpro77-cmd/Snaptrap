#!/usr/bin/env node
/* Round 8: the sharpest crease of a sphincter's drawn mesh (bulbs or collar) at some times: the largest angle between the normals of two
   grid quads sharing an edge (quads under 0.2 cm^2 left out, as wave_check does), where it is (row of NR, column) and the share of edges over 60 / 100 deg.
   usage: node tools/sph_fold.js --html snaptrap.html --ring thr --times 19.6,20.9,21.2 [--models ps1] [--sph lobes] */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', ring: 'thr', times: '20.9', sph: 'lobes', models: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([s, m]) => { try { localStorage.setItem('snaptrap-sph', s); if (m) localStorage.setItem('snaptrap-models', m); } catch (e) {} }, [opt.sph, opt.models]);
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 });
  await p.evaluate(() => window.__st.start('director'));
  for (const t of opt.times.split(',').map(Number)) {
    for (let s = t - 0.3; s < t; s += 1 / 60) await p.evaluate((s) => window.__st.stepTo(s), s);
    const r = await p.evaluate(([t, k]) => { window.__st.stepTo(t); const C = window.__sph[k].collar, Bm = C.bulb && C.bulb.mesh.visible ? C.bulb : null, M = Bm ? Bm.mesh : C.mesh, NA = Bm ? Bm.NB : C.NA;
      const A = M.geometry.attributes.position.array, NP = A.length / 3 / (NA + 1), P = (c, r) => { const o = (c * NP + r) * 3; return [A[o], A[o + 1], A[o + 2]]; };
      const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const qn = (c, r) => { const n = cr(sub(P(c + 1, r + 1), P(c, r)), sub(P(c, r + 1), P(c + 1, r))), l = Math.hypot(...n); return l / 2 < 2e-5 ? null : [n[0] / l, n[1] / l, n[2] / l]; };
      let w = { d: 0 }, n60 = 0, n100 = 0, n = 0; const ang = (u, v) => Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))) * 57.3;
      for (let c = 0; c < NA; c++) for (let r = 0; r < NP - 1; r++) { const q = qn(c, r); if (!q) continue;
        for (const [c2, r2] of [[(c + 1) % NA, r], [c, r + 1]]) { if (r2 >= NP - 1) continue; const q2 = qn(c2, r2); if (!q2) continue; const d = ang(q, q2); n++; if (d > 60) n60++; if (d > 100) n100++; if (d > w.d) w = { d, c, r, r2, c2 }; } }
      return { t, w, n60: n60 / n, n100: n100 / n, NP, NA }; }, [t, opt.ring]);
    console.log(`${opt.ring} ${r.t}: max ${r.w.d.toFixed(1)} deg at col ${r.w.c}->${r.w.c2} row ${r.w.r}->${r.w.r2} of ${r.NP} rows x ${r.NA} cols; edges > 60 deg ${(r.n60 * 100).toFixed(1)} %, > 100 deg ${(r.n100 * 100).toFixed(1)} %`);
  }
  await b.close();
})();
