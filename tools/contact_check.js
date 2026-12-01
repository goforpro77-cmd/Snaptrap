#!/usr/bin/env node
/* Contact check for the swallow: how close the flesh comes onto her as she passes the throat ring, down the gullet and through the
   cardia. Steps scene time like clip_check (window.__clip.step: the directed camera, so rings held open round the lens count) and, per step:
     gullet rows that cross her (her trunk, head and legs, by arc along the tube): per row the nearest wall vertex to her body proxy
       (bodySD, the capsules' surface), so "row gap" is how far that ring stands off her where it comes nearest; the whole-ring gap is the
       mean over all its vertices (capped at 0.3 m); and per row the share
       of its vertices within 4 cm of her ("wrap": how much of the ring lies on her, not just touches her on one side);
     the two sphincters: per lobe the gap from its mesh to her proxy, for lobes within 0.3 m of her (the ones she is passing through).
   Zones by time (the page's own T_* constants): throat (T_GULP..T_SQUEEZE), gullet (T_SQUEEZE..T_VALVE), valve (T_VALVE..T_DUCT),
   labyrinth (T_DUCT..T_CARDIA: the duct, the side chamber, the folds, the choke), cardia (T_CARDIA..T_FALL).
   usage: node tools/contact_check.js --html build.html [--models ps1] [--t0 T_GULP] [--t1 T_FALL] [--dt 0.1] [--rows]
   Gaps are in mm; a gap under 0 would be the wall inside her proxy (clip_check is the penetration gate). */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', t0: null, t1: null, dt: '0.1', rows: false };
for (let i = 0; i < a.length; i++) { if (a[i] === '--rows') opt.rows = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__st.start('director'); window.__st.play(false); });
  await p.evaluate(SRC);
  const T = await p.evaluate(() => window.__st.dbg.T), t0 = opt.t0 !== null ? +opt.t0 : T.T_GULP, t1 = opt.t1 !== null ? +opt.t1 : T.T_FALL, dt = +opt.dt, rows = [];
  await p.evaluate((x) => { for (let k = 10; k > 0; k--) window.__clip.step(+(x - k * 0.05).toFixed(3)); }, t0);   // warm the springs
  for (let tt = t0; tt <= t1 + 1e-9; tt += dt * 10) {
    const ts = []; for (let k = 0; k < 10; k++) { const x = +(tt + k * dt).toFixed(3); if (x <= t1 + 1e-9) ts.push(x); }
    rows.push(...(await p.evaluate((ts) => ts.map((x) => window.__contact(x)), ts)));
  }
  await b.close();
  const Z = T.T_VALVE ? { throat: [T.T_GULP, T.T_SQUEEZE], gullet: [T.T_SQUEEZE, T.T_VALVE], valve: [T.T_VALVE, T.T_DUCT], labyrinth: [T.T_DUCT, T.T_CARDIA], cardia: [T.T_CARDIA, T.T_FALL] } : { throat: [T.T_GULP, T.T_SQUEEZE], gullet: [T.T_SQUEEZE, T.T_CARDIA], cardia: [T.T_CARDIA, T.T_FALL] }, f = (x) => (x * 1000).toFixed(0).padStart(4);
  if (opt.rows) for (const r of rows) console.log(`t=${r.t.toFixed(2)}  rows ${String(r.n).padStart(3)}  gap mean ${f(r.gm)} max ${f(r.gx)} mm  wrap ${(r.wr * 100).toFixed(0).padStart(3)}%  min ${f(r.gmin)}` + (r.lobes.length ? `  lobes ${r.lobes.map(([k, g]) => k + ':' + f(g).trim()).join(' ')}` : ''));
  console.log(`contact (${opt.models || 'detailed'}), ${rows.length} steps ${t0}..${t1} every ${dt} s`);
  for (const [z, [za, zb]] of Object.entries(Z)) {
    const R = rows.filter((r) => r.t >= za && r.t < zb && r.n > 0); if (!R.length) continue;
    const m = (k) => R.reduce((s, r) => s + r[k], 0) / R.length, L = R.flatMap((r) => r.lobes.filter((q) => q[0] === (z === 'cardia' ? 'cardia' : 'throat')).map((q) => q[1]));
    console.log(`  ${z.padEnd(9)} row gap mean ${f(m('gm'))} mm, worst-row mean ${f(m('gx'))} mm, max ${f(Math.max(...R.map((r) => r.gx)))} mm; whole-ring gap mean ${f(m('ga'))} mm; wrap ${(m('wr') * 100).toFixed(0)}%; min ${f(Math.min(...R.map((r) => r.gmin)))} mm` +
      (L.length ? `;  ${z === 'cardia' ? 'cardia' : 'throat'} lobes gap mean ${f(L.reduce((s, x) => s + x, 0) / L.length)} mm (${L.length} lobe-steps)` : ''));
  }
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 10).join('\n')); process.exitCode = 2; }
})();

const SRC = `(() => {
  const C = window.__clip, G = C.get(), D = window.__st.dbg, BP = D.BP, THREE = window.THREE, V = THREE.Vector3;
  const Cs = G.gullet.userData.centers, NR = G.GUL_SEG, NC = G.GUL_RAD + 1, keep = new Set(['hipsL', 'hipsR', 'chestL', 'chestR', 'pouch', 'neck', 'head', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']);
  const nearRing = (x, y, z) => { let bi = 0, bd = 1e9; for (let i = 0; i <= NR; i++) { const c = Cs[i], d = (c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
  const lv = new V();
  window.__contact = (tt) => {
    C.step(tt); C.proxy();
    const r = { t: tt, n: 0, ga: 0, gm: 0, gx: 0, wr: 0, gmin: 1e9, lobes: [] };
    if (!G.char.visible) return r;
    if (G.gullet.visible) {
      let i0 = 1e9, i1 = -1;
      for (let i = 0; i < BP.n; i++) { if (!keep.has(BP.part[i])) continue; for (const E of [BP.a, BP.b]) { const k = nearRing(E[i * 3], E[i * 3 + 1], E[i * 3 + 2]); i0 = Math.min(i0, k); i1 = Math.max(i1, k); } }
      const A = G.gullet.geometry.attributes.position.array;
      for (let i = Math.max(1, i0); i <= Math.min(NR - 1, i1); i++) {
        let mn = 1e9, near = 0, all = 0; for (let j = 0; j < NC - 1; j++) { const o = (i * NC + j) * 3, d = C.sd(A[o], A[o + 1], A[o + 2]); if (d < mn) mn = d; if (d < 0.04) near++; all += Math.min(d, 0.3); }
        r.n++; r.gm += mn; r.gx = Math.max(r.gx, mn); r.gmin = Math.min(r.gmin, mn); r.wr += near / (NC - 1); r.ga += all / (NC - 1);
      }
      if (r.n) { r.gm /= r.n; r.wr /= r.n; r.ga /= r.n; }
    }
    for (const [name, ring] of [['throat', G.throatRing], ['cardia', G.cardiaRing]]) { if (!ring.visible) continue;
      const gp = ring.position; let cross = false;                          // only while the ring's plane cuts her trunk or legs (she is in it): then every lobe counts
      for (let i = 0; i < BP.n && !cross; i++) { if (!keep.has(BP.part[i]) || BP.part[i] === 'head') continue; const o = i * 3, ya = BP.a[o + 1], yb = BP.b[o + 1];
        if (Math.min(ya, yb) > gp.y || Math.max(ya, yb) < gp.y) continue; const h = (gp.y - ya) / ((yb - ya) || 1e-6);
        if (Math.hypot(BP.a[o] + (BP.b[o] - BP.a[o]) * h - gp.x, BP.a[o + 2] + (BP.b[o + 2] - BP.a[o + 2]) * h - gp.z) < 0.3) cross = true; }
      if (!cross) continue;
      for (const m of ring.children) { m.updateMatrixWorld(true); const pa = m.geometry.attributes.position; let mn = 1e9;
        for (let i = 0; i < pa.count; i += 2) { lv.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); mn = Math.min(mn, C.sd(lv.x, lv.y, lv.z)); }
        r.lobes.push([name, mn]); } }
    return r;
  };
})()`;
