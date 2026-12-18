#!/usr/bin/env node
/* Contact check for the swallow: how close the flesh comes onto her as she passes the throat ring, down the gullet and through the
   cardia. Steps scene time like clip_check (window.__clip.step: the directed camera, so rings held open round the lens count) and, per step:
     gullet rows that cross her (her trunk, head and legs, by arc along the tube): per row the nearest wall vertex to her body proxy
       (bodySD, the capsules' surface), so "row gap" is how far that ring stands off her where it comes nearest; the whole-ring gap is the
       mean over all its vertices (capped at 0.3 m); and per row the share
       of its vertices within 4 cm of her ("wrap": how much of the ring lies on her, not just touches her on one side);
     the two sphincters: per lobe the gap from its mesh to her proxy, for lobes within 0.3 m of her (the ones she is passing through).
   Zones by time (the page's own T_* constants): throat (T_GULP..T_SQUEEZE), gullet (T_SQUEEZE..T_VALVE), valve (T_VALVE..T_DUCT),
   labyrinth (T_DUCT..T_CARDIA: the duct, the side chamber, the folds, the choke), cardia (T_CARDIA..T_FALL); and the stomach: her trunk's
   outside (sample points on its capsules, above the acid) against the drawn wall, stomach (T_FALL+0.45..T_CLENCH), clench (..T_STILL), held (..T_BLACK).
   usage: node tools/contact_check.js --html build.html [--models ps1] [--t0 T_GULP] [--t1 T_BLACK] [--dt 0.1] [--rows]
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
  if (process.env.CT_DUMP) await p.addInitScript(() => { window.__ctDump = 1; });
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.stopace) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stopace', m); } catch (e) {} }, opt.stopace);   // (--stopace slow|classic: round 10)
  if (opt.stowave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stowave', m); } catch (e) {} }, opt.stowave);   // (--stowave waves|classic: round 13)
  if (opt.gulwave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulwave', m); } catch (e) {} }, opt.gulwave);   // (--gulwave waves|classic: round 14, the gullet)
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  if (process.env.SNAPTRAP_BOLDGUL) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gul', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDGUL);   // (env SNAPTRAP_BOLDGUL=bold|classic: round 16, b16g)
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__st.start('director'); window.__st.play(false); });
  await p.evaluate(SRC);
  const T = await p.evaluate(() => window.__st.dbg.T), t0 = opt.t0 !== null ? +opt.t0 : T.T_GULP, t1 = opt.t1 !== null ? +opt.t1 : T.T_BLACK, dt = +opt.dt, rows = [];
  await p.evaluate((x) => { for (let k = 10; k > 0; k--) window.__clip.step(+(x - k * 0.05).toFixed(3)); }, t0);   // warm the springs
  for (let tt = t0; tt <= t1 + 1e-9; tt += dt * 10) {
    const ts = []; for (let k = 0; k < 10; k++) { const x = +(tt + k * dt).toFixed(3); if (x <= t1 + 1e-9) ts.push(x); }
    rows.push(...(await p.evaluate((ts) => ts.map((x) => window.__contact(x)), ts)));
  }
  if (process.env.CT_DUMP) { const [da, db] = process.env.CT_DUMP.split(',').map(Number); for (const r of rows) if (r.t >= da && r.t <= db) console.log(`  dump t=${r.t.toFixed(2)} rows ${r.n} (${r.i0}..${r.i1}) wrap ${(r.wr * 100).toFixed(0)}% gap ${(r.gm * 1000).toFixed(0)} mm peak ${r.pn ? (r.pk * 100).toFixed(0) + '% of ' + r.pn : '-'}` + (r.pd && r.pd.length ? ` off-her mm: ${r.pd.sort((x, y) => x - y).filter((x, k, A) => k % Math.max(1, Math.floor(A.length / 8)) === 0).join(' ')}` : '')); }   // (env CT_DUMP=t0,t1: per step)
  await b.close();
  const Z = T.T_VALVE ? { throat: [T.T_GULP, T.T_SQUEEZE], gullet: [T.T_SQUEEZE, T.T_VALVE], valve: [T.T_VALVE, T.T_DUCT], labyrinth: [T.T_DUCT, T.T_CARDIA], cardia: [T.T_CARDIA, T.T_FALL] } : { throat: [T.T_GULP, T.T_SQUEEZE], gullet: [T.T_SQUEEZE, T.T_CARDIA], cardia: [T.T_CARDIA, T.T_FALL] }, f = (x) => (x * 1000).toFixed(0).padStart(4);
  const SZ = { stomach: [T.T_FALL + 0.45, T.T_CLENCH], clench: [T.T_CLENCH, T.T_STILL], held: [T.T_STILL, T.T_BLACK] };
  if (opt.rows) for (const r of rows) if (r.sg !== undefined) console.log(`t=${r.t.toFixed(2)}  stomach: trunk gap ${f(r.sg)} near-quarter ${f(r.sq)} mm  wrap ${(r.sw * 100).toFixed(0).padStart(3)}%`);
  if (opt.rows) for (const r of rows) console.log(`t=${r.t.toFixed(2)}  rows ${String(r.n).padStart(3)}  gap mean ${f(r.gm)} max ${f(r.gx)} mm  wrap ${(r.wr * 100).toFixed(0).padStart(3)}%  min ${f(r.gmin)}` + (r.lobes.length ? `  lobes ${r.lobes.map(([k, g]) => k + ':' + f(g).trim()).join(' ')}` : ''));
  console.log(`contact (${opt.models || 'detailed'}), ${rows.length} steps ${t0}..${t1} every ${dt} s`);
  for (const [z, [za, zb]] of Object.entries(Z)) {
    const R = rows.filter((r) => r.t >= za && r.t < zb && r.n > 0); if (!R.length) continue;
    const m = (k) => R.reduce((s, r) => s + r[k], 0) / R.length, L = R.flatMap((r) => r.lobes.filter((q) => q[0] === (z === 'cardia' ? 'cardia' : 'throat')).map((q) => q[1]));
    console.log(`  ${z.padEnd(9)} row gap mean ${f(m('gm'))} mm, worst-row mean ${f(m('gx'))} mm, max ${f(Math.max(...R.map((r) => r.gx)))} mm; whole-ring gap mean ${f(m('ga'))} mm; wrap ${(m('wr') * 100).toFixed(0)}%; min ${f(Math.min(...R.map((r) => r.gmin)))} mm` +
      (L.length ? `;  ${z === 'cardia' ? 'cardia' : 'throat'} lobes gap mean ${f(L.reduce((s, x) => s + x, 0) / L.length)} mm (${L.length} lobe-steps)` : ''));
  }
  // round 16: the wrap under a ring's peak (rows whose 12a5 squeeze > 0.6: mean and p90 of the per-step share), and the jumps in the
  // whole-ring wrap between consecutive steps (points per step; "> 8 per 1/30 s" scaled to the step: the pops)
  for (const [z, [za, zb]] of Object.entries(Z)) {
    const R = rows.filter((r) => r.t >= za && r.t < zb && r.n > 0); if (!R.length) continue;
    const P = R.filter((r) => r.pn > 0).map((r) => r.pk * 100).sort((x, y) => x - y), lim = 8 * (+dt) * 30;
    let jm = 0, jn = 0; const ja = []; for (let i = 1; i < R.length; i++) { if (R[i].t - R[i - 1].t > +dt * 1.5) continue; const j = Math.abs(R[i].wr - R[i - 1].wr) * 100; if (j > jm) jm = j; if (j > lim) { jn++; if (ja.length < 8) ja.push(R[i].t.toFixed(2) + ' (' + j.toFixed(0) + ')'); } }
    console.log(`  ${z.padEnd(9)} peak-ring wrap ${P.length ? (P.reduce((s, x) => s + x, 0) / P.length).toFixed(0) + '% mean, p90 ' + P[Math.floor(0.9 * (P.length - 1))].toFixed(0) + '% (' + P.length + ' steps)' : 'n/a'}; wrap jump max ${jm.toFixed(0)} pts/step, steps over ${lim.toFixed(0)}: ${jn}` + (ja.length ? ' at ' + ja.join(', ') : ''));
  }
  for (const [z, [za, zb]] of Object.entries(SZ)) {                         // the stomach: her trunk against the drawn wall
    const R = rows.filter((r) => r.t >= za && r.t < zb && r.sg !== undefined); if (!R.length) continue; const m = (k) => R.reduce((s, r) => s + r[k], 0) / R.length;
    console.log(`  ${z.padEnd(9)} trunk to wall: nearest mean ${f(m('sg'))} mm, max ${f(Math.max(...R.map((r) => r.sg)))} mm; nearest quarter mean ${f(m('sq'))} mm; wrap (within 80 mm) ${(m('sw') * 100).toFixed(0)}%  (${R.length} steps)`);
  }
  // smoothness of the contact (QA "no snapping between hugging her and standing off"): per zone the rate of change of the gap (the gullet's
  // row gap mean; the stomach's nearest-quarter trunk gap) in mm/s and of the wrap share in %/s, p95 / max, and "snaps": steps where the gap
  // moves > 40 mm within 0.2 s
  const smooth = (name, R, gk, wk) => { const rg = [], rw = []; let snaps = 0; const at = [];
    for (let i = 1; i < R.length; i++) { const d = R[i].t - R[i - 1].t; if (d <= 0 || d > 2.5 * dt) continue; rg.push(Math.abs(R[i][gk] - R[i - 1][gk]) / d * 1000); rw.push(Math.abs(R[i][wk] - R[i - 1][wk]) / d * 100); }
    for (let i = 0; i < R.length; i++) { let mx = 0; for (let j = i + 1; j < R.length && R[j].t - R[i].t <= 0.2 + 1e-6; j++) mx = Math.max(mx, Math.abs(R[j][gk] - R[i][gk])); if (mx > 0.04) { snaps++; if (at.length < 8) at.push(R[i].t.toFixed(2)); } }
    if (!rg.length) return; const q = (A, p) => A.slice().sort((x, y) => x - y)[Math.min(A.length - 1, Math.floor(A.length * p))];
    console.log(`  ${name.padEnd(9)} contact rate: gap p95 ${q(rg, 0.95).toFixed(0)} max ${Math.max(...rg).toFixed(0)} mm/s; wrap p95 ${q(rw, 0.95).toFixed(0)} max ${Math.max(...rw).toFixed(0)} %/s; snaps (> 40 mm in 0.2 s) ${snaps}` + (at.length ? ' at ' + at.join(', ') : '')); };
  if (process.env.CT_SPH) for (const r of rows) if (r.sph) console.log(`  sph t=${r.t.toFixed(2)} ` + r.sph.map((q) => `${q.name} near ${(q.near * 1000).toFixed(0)} med ${(q.med * 1000).toFixed(0)} wrap ${(q.wrap * 100).toFixed(0)} bite ${q.bite.toFixed(2)}`).join(' | '));
  // round 17: the sphincters as drawn, while she is in them: sector gaps (median over steps of each step's nearest / median sector), on the
  // bites (chew > 0.6) and overall; the wrap; its largest jump between steps (points per step; the target is 8 per 1/30 s)
  for (const nm of ['throat', 'cardia']) { const R = rows.filter((r) => r.sph && r.sph.some((q) => q.name === nm)).map((r) => ({ t: r.t, ...r.sph.find((q) => q.name === nm) })); if (!R.length) continue;
    const md = (A) => { const s = A.slice().sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; }, B = R.filter((q) => q.bite > 0.6);
    let jm = 0, ja = 0; for (let i = 1; i < R.length; i++) { if (R[i].t - R[i - 1].t > dt * 1.5) continue; const j = Math.abs(R[i].wrap - R[i - 1].wrap) * 100; if (j > jm) { jm = j; ja = R[i].t; } }
    const g = (A, k) => A.length ? (md(A.map((q) => q[k])) * 1000).toFixed(0).padStart(4) : ' n/a';
    console.log(`  ${nm} as drawn (${R.length} steps, ${B.length} on a bite): nearest ${g(R, 'near')} mm, median sector ${g(R, 'med')} mm; on the bites nearest ${g(B, 'near')}, median ${g(B, 'med')} mm; wrap ${(md(R.map((q) => q.wrap)) * 100).toFixed(0)}% (bites ${B.length ? (md(B.map((q) => q.wrap)) * 100).toFixed(0) : '-'}%, min ${(Math.min(...R.map((q) => q.wrap)) * 100).toFixed(0)}%); wrap jump max ${jm.toFixed(0)} pts/step at ${ja.toFixed(2)}; deepest ${(Math.min(...R.map((q) => q.min)) * 1000).toFixed(1)} mm`); }
  for (const [z, [za, zb]] of Object.entries(Z)) smooth(z, rows.filter((r) => r.t >= za && r.t < zb && r.n > 0), 'gm', 'wr');
  for (const [z, [za, zb]] of Object.entries(SZ)) smooth(z, rows.filter((r) => r.t >= za && r.t < zb && r.sg !== undefined), 'sq', 'sw');
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 10).join('\n')); process.exitCode = 2; }
})();

const SRC = `(() => {
  const C = window.__clip, G = C.get(), D = window.__st.dbg, BP = D.BP, THREE = window.THREE, V = THREE.Vector3;
  const Cs = G.gullet.userData.centers, NR = G.GUL_SEG, NC = G.GUL_RAD + 1, keep = new Set(['hipsL', 'hipsR', 'chestL', 'chestR', 'pouch', 'neck', 'head', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']);
  const nearRing = (x, y, z) => { let bi = 0, bd = 1e9; for (let i = 0; i <= NR; i++) { const c = Cs[i], d = (c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
  const lv = new V();
  window.__contact = (tt) => {
    C.step(tt); C.proxy();
    const r = { t: tt, n: 0, ga: 0, gm: 0, gx: 0, wr: 0, gmin: 1e9, lobes: [], pk: 0, pn: 0, pd: window.__ctDump ? [] : null };   // (round 16: pk/pn the wrap of the rows under a ring's peak, 12a5 squeeze > 0.6)
    if (!G.char.visible) return r;
    if (G.gullet.visible) {
      let i0 = 1e9, i1 = -1;
      for (let i = 0; i < BP.n; i++) { if (!keep.has(BP.part[i])) continue; for (const E of [BP.a, BP.b]) { const k = nearRing(E[i * 3], E[i * 3 + 1], E[i * 3 + 2]); i0 = Math.min(i0, k); i1 = Math.max(i1, k); } }
      const A = G.gullet.geometry.attributes.position.array;
      for (let i = Math.max(1, i0); i <= Math.min(NR - 1, i1); i++) {
        let mn = 1e9, near = 0, all = 0; for (let j = 0; j < NC - 1; j++) { const o = (i * NC + j) * 3, d = C.sd(A[o], A[o + 1], A[o + 2]); if (d < mn) mn = d; if (d < 0.04) near++; all += Math.min(d, 0.3); }
        r.n++; r.gm += mn; r.gx = Math.max(r.gx, mn); r.gmin = Math.min(r.gmin, mn); r.wr += near / (NC - 1); r.ga += all / (NC - 1);
        if (window.__gulw && window.__gulw.sq(tt, i / NR * window.__gulw.LEN) > 0.6) { r.pk += near / (NC - 1); r.pn++;
          if (r.pd) for (let j = 0; j < NC - 1; j++) { const o = (i * NC + j) * 3, d = C.sd(A[o], A[o + 1], A[o + 2]); if (d >= 0.04) r.pd.push(Math.round(d * 1000)); } }
      }
      r.i0 = Math.max(1, i0); r.i1 = Math.min(NR - 1, i1);
      if (r.n) { r.gm /= r.n; r.wr /= r.n; r.ga /= r.n; } if (r.pn) r.pk /= r.pn;
    }
    for (const [name, ring] of [['throat', G.throatRing], ['cardia', G.cardiaRing]]) { if (!ring.visible) continue;
      ring.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(ring.matrixWorld).invert(), pa = new V(), pb = new V(); let cross = false;   // only while the ring's plane (its own frame: the cardia's lies across the gullet's mouth) cuts her trunk or legs (she is in it): then every lobe counts
      for (let i = 0; i < BP.n && !cross; i++) { if (!keep.has(BP.part[i]) || BP.part[i] === 'head') continue; const o = i * 3; pa.set(BP.a[o], BP.a[o + 1], BP.a[o + 2]).applyMatrix4(inv); pb.set(BP.b[o], BP.b[o + 1], BP.b[o + 2]).applyMatrix4(inv);
        if (Math.min(pa.y, pb.y) > 0 || Math.max(pa.y, pb.y) < 0) continue; const h = -pa.y / ((pb.y - pa.y) || 1e-6);
        if (Math.hypot(pa.x + (pb.x - pa.x) * h, pa.z + (pb.z - pa.z) * h) < 0.3) cross = true; }
      if (!cross) continue;
      for (const m of ring.children) { m.updateMatrixWorld(true); const pa = m.geometry.attributes.position; let mn = 1e9;
        for (let i = 0; i < pa.count; i += 2) { lv.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); mn = Math.min(mn, C.sd(lv.x, lv.y, lv.z)); }
        r.lobes.push([name, mn]); }
      // round 17 (sph17): the sphincter AS DRAWN (the purse-string, or the bulbs / collar in classic): its vertices within 10 cm of the ring's
      // plane binned by bearing (72 bins); per bin the nearest to her; 12 sectors' nearest ("sector gaps": nearest and median of the 12) and
      // the wrap (bins within 4 cm of her)
      { const SW = window.__sph && window.__sph[name === 'throat' ? 'thr' : 'car'], CL = SW && SW.collar, dm = CL && (CL.ps && CL.ps.mesh.visible ? CL.ps.mesh : CL.bulb && CL.bulb.mesh.visible ? CL.bulb.mesh : CL.mesh);
        if (dm) { dm.updateMatrixWorld(true); const A = dm.geometry.attributes.position.array, bins = new Float64Array(72).fill(1e9);
          for (let i = 0; i < A.length; i += 3) { if (Math.abs(A[i + 1]) > 0.1) continue; lv.set(A[i], A[i + 1], A[i + 2]).applyMatrix4(dm.matrixWorld); const b = Math.floor(((Math.atan2(A[i + 2], A[i]) / (2 * Math.PI)) % 1 + 1) % 1 * 72) % 72, d = C.sd(lv.x, lv.y, lv.z); if (d < bins[b]) bins[b] = d; }
          const sec = []; for (let k = 0; k < 12; k++) { let m = 1e9; for (let b = k * 6; b < k * 6 + 6; b++) m = Math.min(m, bins[b]); sec.push(m); } sec.sort((x, y) => x - y);
          (r.sph || (r.sph = [])).push({ name, near: sec[0], med: 0.5 * (sec[5] + sec[6]), wrap: bins.filter((x) => x < 0.04).length / 72, min: Math.min(...bins), bite: name === 'throat' ? window.__st.dbg.pump.throatChew(tt) : window.__st.dbg.pump.sphChew(tt) }); } } }
    const D = window.__st.dbg, tt0 = tt;                                     // the stomach: sample points on her trunk capsules' outside, against the wall as drawn (the tentacles' wall query)
    if (G.stomach.visible && tt0 > D.T.T_FALL + 0.45 && window.__tent && window.__tent.wallGap) {
      const gaps = [], py = D.poolYAt(tt0), e1 = new V(), e2 = new V(), d = new V();
      for (let i = 0; i < BP.n; i++) { if (!['hipsL', 'hipsR', 'chestL', 'chestR', 'pouch'].includes(BP.part[i])) continue; const o = i * 3, rr = BP.r[i];
        d.set(BP.b[o] - BP.a[o], BP.b[o + 1] - BP.a[o + 1], BP.b[o + 2] - BP.a[o + 2]); const L = d.length() || 1e-6; d.multiplyScalar(1 / L); e1.set(d.y, -d.x, 0); if (e1.lengthSq() < 1e-6) e1.set(0, d.z, -d.y); e1.normalize(); e2.crossVectors(d, e1);
        for (let h = 0; h <= 4; h++) for (let k = 0; k < 10; k++) { const th = k / 10 * Math.PI * 2, ct = Math.cos(th), sn = Math.sin(th);
          const px = BP.a[o] + d.x * L * h / 4 + (e1.x * ct + e2.x * sn) * rr, py2 = BP.a[o + 1] + d.y * L * h / 4 + (e1.y * ct + e2.y * sn) * rr, pz = BP.a[o + 2] + d.z * L * h / 4 + (e1.z * ct + e2.z * sn) * rr;
          if (C.sd(px, py2, pz) < -0.01 || py2 < py - 0.02) continue; gaps.push(window.__tent.wallGap(px, py2, pz)); } }
      if (gaps.length) { gaps.sort((a, b) => a - b); const q = Math.max(1, gaps.length >> 2); r.sg = gaps[0]; r.sq = gaps.slice(0, q).reduce((s, x) => s + x, 0) / q; r.sw = gaps.filter((x) => x < 0.08).length / gaps.length; }
    }
    return r;
  };
})()`;
