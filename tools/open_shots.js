const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const path = require('path');
const [html, models, off, KEY, XX, TT] = process.argv.slice(2);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: '/home/user/Snaptrap/tools/vendor/three-r128.min.js', contentType: 'text/javascript' })); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([m, off, KEY]) => { localStorage.setItem('snaptrap-models', m); if (off === 'off') localStorage.setItem(KEY, 'off'); }, [models, off, KEY]);
  await p.goto('file://' + path.resolve(html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
  const X = off === 'off' ? 0 : +XX, TT0 = +TT;
  const r = await p.evaluate(([X, TT0]) => { const st = window.__st, D = st.dbg; st.start('director'); st.play(false); const o = [];
    for (const t0 of [4, 8, 20, 31.5, 60, 88.48, 120]) { const t = t0 + (t0 > TT0 ? X : 0); st.stepTo(t); const L = D.stagedShots(t, D.pose(t)); o.push('@' + t0 + ' n=' + L.length + ' cur=' + L[D.shotIndex(t, D.pose(t))][0] + '\n' + L.map((s) => (s[1] - (s[1] > TT0 ? X : 0)).toFixed(2) + ' ' + s[0]).join('\n')); }
    return o.join('\n'); }, [X, TT0]);
  console.log(r); await b.close(); })();
