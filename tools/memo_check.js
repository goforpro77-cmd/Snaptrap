#!/usr/bin/env node
/* The memos of 01_core (mob20, PERF_MEMO: herMBase, gulSq, gulWave, periPinQ) against the functions themselves: in a copy of the build with
   PERF_MEMO_CHK set, every memo hit also runs the function afresh and compares the two with Object.is. The whole film is played through
   (frames of --dt ms), then seeks back and forth and both escape branches. Prints hits and differences (must be 0).
   usage: node tools/memo_check.js --html snaptrap.html [--models ps1,detailed] [--dt 50] [--from 0] [--to end] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', models: 'ps1,detailed', dt: '50', from: '0', to: 'end' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const src = fs.readFileSync(o.html, 'utf8'), flag = 'PERF_MEMO_CHK = false'; if (!src.includes(flag)) throw new Error('no ' + flag + ' in the build');
  const tmp = path.join(os.tmpdir(), `memo_check_${process.pid}.html`); fs.writeFileSync(tmp, src.replace(flag, 'PERF_MEMO_CHK = true'));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  for (const model of o.models.split(',')) {
    const p = await b.newPage({ viewport: { width: 320, height: 200 } }); p.on('pageerror', (e) => console.log('pageerror ' + String(e).slice(0, 300)));
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' })); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, model);
    await p.goto('file://' + tmp, { timeout: 900000 }); await p.waitForFunction(() => window.__st && window.__st.dbg && window.__memo, null, { timeout: 900000 });
    const end = await p.evaluate(() => { const s = window.__st; s.start('play'); s.manual(true); s.S.speed = 1; s.setT(1e9); const e = s.t; s.setT(0); return e; }), T1 = o.to === 'end' ? end : +o.to;
    await p.evaluate((T0) => { const s = window.__st; s.setT(T0); s.tick(16); s.play(true); }, +o.from);
    for (let T = +o.from; T < T1; T += 5) await p.evaluate(([Tn, dt]) => { const s = window.__st; let n = 0; while (s.t < Tn - 1e-6 && n++ < 2000) { const t0 = s.t; s.tick(dt); if (s.t <= t0 && n > 3) break; } }, [Math.min(T1, T + 5), +o.dt]);
    const play = await p.evaluate(() => ({ hit: window.__memo.hit, bad: window.__memo.bad }));
    await p.evaluate(() => { const s = window.__st; for (const t of [30, 22.5, 47, 26, 55.2, 41, 19.6, 58, 33.3, 30, 30, 62, 24]) { s.stepTo(t); s.stepTo(t + 0.033); } s.escapeNow(16.6); for (let i = 0; i < 20; i++) s.stepTo(16.6 + i * 0.1); s.setT(0); s.stepTo(30); s.stepTo(30.05); s.escapeNow(17.6); for (let i = 0; i < 20; i++) s.stepTo(17.6 + i * 0.1); s.setT(0); s.stepTo(44); s.stepTo(44.05); });
    const r = await p.evaluate(() => window.__memo); bad += r.bad;
    console.log(`${model}: play ${o.from}-${T1.toFixed(1)} s: ${play.hit} hits compared, ${play.bad} differ; with seeks and escapes: ${r.hit} hits, ${r.bad} differ${r.bad ? '  ' + JSON.stringify(r.log.slice(0, 8)) : ''}`);
    await p.close();
  }
  fs.unlinkSync(tmp); await b.close(); process.exit(bad ? 1 : 0);
})();
