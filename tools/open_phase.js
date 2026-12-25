/* open21: does an insert change her motion? Plays the film twice with stepped play (1/40 s): once with the keys in OFFKEYS set "off", once as is, and compares her joints'
   world positions at t (off) against t + X (on). Prints, per 0.1 s, the largest difference and the joint; then the worst overall.
   usage: node tools/open_phase.js html models X t0 t1 OFFKEYS(comma list) [min mm to print, default 5]     (t0, t1 on the OFF film's clock; env SNAPTRAP_LS applies to both) */
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const path = require('path');
const [html, models, X, t0, t1, KEYS, MIN = '5'] = process.argv.slice(2);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const run = async (off, sh) => { const p = await b.newPage({ viewport: { width: 160, height: 100 } });
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.resolve(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' })); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    await p.addInitScript(([m, off, KEYS, ls]) => { localStorage.setItem('snaptrap-models', m); for (const kv of (ls || '').split(',')) { const [k, v] = kv.split('='); if (k) localStorage.setItem(k, v); } if (off) for (const k of KEYS.split(',')) localStorage.setItem(k, 'off');
      const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f)); const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; }, [models, off, KEYS, process.env.SNAPTRAP_LS || '']);
    p.on('pageerror', (e) => console.log('pageerror ' + e));
    await p.goto('file://' + path.resolve(html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; window.__freeze(1e6); });
    return p.evaluate(([t0, t1, sh]) => { const st = window.__st, D = st.dbg, V = D.THREE.Vector3, R = D.R, out = [];
      const J = { pelvis: R.pelvis, head: R.head, handL: R.armL.hand, handR: R.armR.hand, elL: R.armL.el, elR: R.armR.el, knL: R.legL.kn, knR: R.legR.kn, ftL: R.legL.ft, ftR: R.legR.ft };
      const n = Math.round((t1 - t0 + 1) * 40); for (let i = 0; i <= n; i++) { const t = t0 - 1 + i / 40; st.stepTo(t + sh); if (i >= 40) { const o = {}; for (const k in J) o[k] = J[k].getWorldPosition(new V()).toArray(); out.push([t, o]); } }
      return out; }, [+t0, +t1, sh]); };
  const [A, B] = await Promise.all([run(true, 0), run(false, +X)]); await b.close();
  let worst = [0, 0, '']; const per = new Map();
  A.forEach(([t, o], i) => { let m = 0, mj = ''; for (const k in o) { const q = B[i][1][k], d = Math.hypot(o[k][0] - q[0], o[k][1] - q[1], o[k][2] - q[2]); if (d > m) { m = d; mj = k; } }
    if (m > worst[1]) worst = [t, m, mj]; const BIN = +(process.env.BIN || 0.1), key = Math.floor(t / BIN + 1e-6) * BIN; const e = per.get(key); if (!e || m > e[0]) per.set(key, [m, mj]); });
  for (const [t, [m, j]] of per) if (m * 1000 >= +MIN) console.log(`t=${t.toFixed(3)} (on ${(t + +X).toFixed(3)})  ${(m * 1000).toFixed(1)} mm  ${j}`);
  console.log(`compared ${A.length} steps ${t0}-${t1}: worst ${(worst[1] * 1000).toFixed(1)} mm at t=${worst[0].toFixed(3)} (${worst[2]})`);
})();
