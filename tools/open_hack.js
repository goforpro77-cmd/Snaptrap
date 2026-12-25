/* open21: the hack in numbers. usage: node tools/open_hack.js html models [hk-json] [t0 t1 dt]
   Per step (stepped play, so the feelers' rope and her springs have their history): the feeler's tip, her blade's tip, her left hand and head in (away, side, y)
   from her pelvis; the gap between the blade (hand..tip) and the feeler's tip now, and to where that tip was 0.08-0.2 s earlier (the miss: small then, larger now). */
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const path = require('path');
const [html, models, hk, t0 = '16.3', t1 = '17.5', dt = '0.04'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.resolve(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([m, ls]) => { localStorage.setItem('snaptrap-models', m); for (const kv of (ls || '').split(',')) { const [k, v] = kv.split('='); if (k) localStorage.setItem(k, v); } }, [models, process.env.SNAPTRAP_LS || '']);
  p.on('pageerror', (e) => console.log('pageerror ' + e));
  await p.goto('file://' + path.resolve(html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
  const rows = await p.evaluate(([hk, t0, t1, dt]) => { const st = window.__st, D = st.dbg, V = D.THREE.Vector3; st.start('director'); st.play(false); if (hk) window.__hk = JSON.parse(hk);
    const out = [], hist = []; const W = D.world, R3 = W.vines[2].rope || W.vines[2].userData.rope;
    for (let t = t0 - 0.5; t <= t1 + 1e-6; t += dt) { st.stepTo(t); if (t < t0 - 1e-6) continue;
      const her = D.R.pelvis.getWorldPosition(new V()), k = (R3.n - 1) * 3, tip = new V(R3.p[k], R3.p[k + 1], R3.p[k + 2]);
      const hand = D.R.armL.hand.getWorldPosition(new V()), bl = new V(0, -0.5, 0).applyMatrix4(W.machete.matrix), head = D.R.head.getWorldPosition(new V()), sh = D.R.armL.sh.getWorldPosition(new V());
      const seg = (q) => { const d = bl.clone().sub(hand), u = Math.max(0, Math.min(1, q.clone().sub(hand).dot(d) / d.lengthSq())); return q.distanceTo(hand.clone().addScaledVector(d, u)); };
      hist.push([t, tip.clone()]); const old = hist.filter((h) => h[0] >= t - 0.2 - 1e-6 && h[0] <= t - 0.08 + 1e-6).map((h) => seg(h[1]));
      const f = (q) => { const r = q.clone().sub(her); return '(' + [r.dot(D.away), r.dot(D.side), q.y].map((x) => x.toFixed(2)).join(',') + ')'; };
      out.push(t.toFixed(2) + ' tip' + f(tip) + ' blade' + f(bl) + ' hand' + f(hand) + ' sh' + f(sh) + ' head' + f(head) + ' gapNow=' + seg(tip).toFixed(2) + ' gapWas=' + (old.length ? Math.min(...old).toFixed(2) : '-') + ' hipY=' + her.y.toFixed(2)); }
    return out; }, [hk || '', +t0, +t1, +dt]);
  console.log(rows.join('\n')); await b.close();
})();
