// usage: node rootjump.js html t0 t1 [fps]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const [html, t0, t1, fps] = [process.argv[2], +process.argv[3], +process.argv[4], +(process.argv[5] || 30)];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage();
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' })); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(() => { try { localStorage.setItem('snaptrap-models', 'ps1'); } catch (e) {} });
  await p.goto('file://' + path.resolve(html), { timeout: 300000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__st.start('director'); window.__st.play(false); });
  const rows = await p.evaluate(([t0, t1, fps]) => { const C = window.__clip, ch = window.__st.dbg.char, out = []; for (let t = t0 - 1; t < t0; t += 1 / fps) C.step(+t.toFixed(4));
    for (let t = t0; t <= t1; t += 1 / fps) { C.step(+t.toFixed(4)); out.push([+t.toFixed(3), ch.position.x, ch.position.y, ch.position.z, ...(window.__st.dbg.ROOTDBG.hc || [0, 0, 0])]); } return out; }, [t0, t1, fps]);
  let big = 0, mx = 0; for (let i = 1; i < rows.length; i++) { const d = Math.hypot(rows[i][1] - rows[i - 1][1], rows[i][2] - rows[i - 1][2], rows[i][3] - rows[i - 1][3]); if (d > mx) mx = d; if (d > 0.08) { big++; console.log('jump', rows[i][0], (d * 100).toFixed(1) + ' cm', 'y', rows[i - 1][2].toFixed(3), '->', rows[i][2].toFixed(3)); } }
  console.log('root steps > 8 cm:', big, ' max', (mx * 100).toFixed(1), 'cm'); await b.close();
})();
