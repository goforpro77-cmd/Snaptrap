#!/usr/bin/env node
/* Sphincter check (round 5): how hard the two rings close on her while they chew. Plays scene time one whole frame at a time
   (window.__st.stepTo: pose, rig, gut, collars exactly as drawn) over each ring's chew and measures, per frame, for the ring that has her
   (chewEnv > 0):
     lip    the collar's lip row (07d: profile row COL_NP >> 1, every bearing) against her core (BP clusters torso, head, legs: what the
            round muscle closes on; arms and tail left out) and against all of her: median / p90 gap (mm) and the share of the lip
            within 30 mm ("cov"), over the bearings whose lip is not lying flat in the wall (counted separately as "flat");
     bite   the ring's chew (10_pose chewAt) and her squash (pose sqS / sqP), the corkscrew (pose twist) and her hips.
   Per bite (local maxima of the chew > 0.6) one line; a summary per ring for bites on her trunk (the lip within reach of the torso cluster).
   The fall (T_FALL..T_SPLASH): her hips' horizontal drift against their drop (verticality) and the pitch / twist change.
   usage: node tools/sph_check.js --html snaptrap.html [--models ps1] [--sph lobes|classic] [--ring thr|car|both] [--fps 60] [--json out.json] [--rows] [--thr0 t] [--car0 t]
   (--thr0 / --car0: start a ring's window there instead, e.g. 20.15 for the throat's first slide, round 7) */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, ring: 'both', fps: '60', json: null }, flags = {};
for (let i = 0; i < a.length; i++) { if (a[i] === '--rows') flags.rows = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
const PAGE = `(() => {
  const D = window.__st.dbg, BP = D.BP, SPH = window.__sph;
  const capD = (i, x, y, z) => { const A = BP.a, B = BP.b, o = i * 3, ax = A[o], ay = A[o + 1], az = A[o + 2], bx = B[o] - ax, by = B[o + 1] - ay, bz = B[o + 2] - az;
    const px = x - ax, py = y - ay, pz = z - az, bb = bx * bx + by * by + bz * bz; let h = bb > 1e-12 ? (px * bx + py * by + pz * bz) / bb : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
    return Math.hypot(x - ax - bx * h, y - ay - by * h, z - az - bz * h) - BP.r[i]; };
  const sdK = (x, y, z, ks) => { let m = 1e9; BP.clusters.forEach((C, k) => { if (!ks.includes(k)) return; for (let i = C.i0; i < C.i1; i++) m = Math.min(m, capD(i, x, y, z)); }); return m; };
  const v = new D.THREE.Vector3();
  window.__sphStep = (k, t) => {
    window.__st.stepTo(t); const P = D.pose(t), pm = D.pump, env = pm.chewEnv(k, t), bite = k === 'thr' ? pm.throatChew(t) : pm.sphChew(t);
    const C = SPH[k].collar, Bm = C.bulb && C.bulb.mesh.visible ? C.bulb : null, M = Bm ? Bm.mesh : C.mesh, NA = Bm ? Bm.NB : C.NA, NP = M.geometry.attributes.position.count / (NA + 1), row = NP >> 1, A = M.geometry.attributes.position.array; M.updateMatrixWorld(true);
    const gC = [], gA = [], gT = []; let flat = 0, into = 1e9;   // (round 8: the drawn mesh, the bulbs where they are drawn; into = the nearest any drawn vertex comes to her, < 0 inside)
    for (let i = 0, n = A.length / 3; i < n; i++) { v.set(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]).applyMatrix4(M.matrixWorld); into = Math.min(into, D.bodySD(v.x, v.y, v.z)); }
    for (let i = 0; i < NA; i++) { const o = (i * NP + row) * 3; v.set(A[o], A[o + 1], A[o + 2]).applyMatrix4(M.matrixWorld);
      const ic = Math.round(i * C.NA / NA); if (C.inR[ic] >= C.rP[ic] - 0.012) { flat++; continue; }
      gC.push(sdK(v.x, v.y, v.z, [0, 1, 4, 5])); gA.push(D.bodySD(v.x, v.y, v.z)); gT.push(sdK(v.x, v.y, v.z, [0])); }
    const hip = D.char.position;
    return { t, env, bite, sqS: P.sqS || 0, sqP: P.sqP || 0, tw: P.twist || 0, roll: P.roll, pitch: P.pitch, hip: [hip.x, hip.y, hip.z], gC, gA, gT, flat, NA, into };
  };
})()`;
const q = (arr, f) => { if (!arr.length) return NaN; const s = [...arr].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.sph) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sph', m); } catch (e) {} }, opt.sph);
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__st.start('director'); });
  await p.evaluate(PAGE);
  const T = await p.evaluate(() => window.__st.dbg.T), dt = 1 / +opt.fps, out = { rings: {}, fall: null };
  const rings = opt.ring === 'both' ? ['thr', 'car'] : [opt.ring];
  for (const k of rings) {
    const t0 = k === 'thr' ? (opt.thr0 ? +opt.thr0 : T.T_GULP + 0.3) : (opt.car0 ? +opt.car0 : T.T_SPHINCTER - 0.2), t1 = k === 'thr' ? T.T_SQUEEZE + 0.3 : T.T_FALL, R = [];
    for (let i = 0, t = t0 - 0.5; t < t0; t += dt) await p.evaluate(([k, t]) => window.__sphStep(k, t), [k, t]);   // warm the springs on play's own steps
    for (let t = t0; t <= t1 + 1e-9; t += dt) R.push(await p.evaluate(([k, t]) => window.__sphStep(k, +t.toFixed(4)), [k, t]));
    const rows = R.map((r) => ({ t: r.t, env: r.env, bite: r.bite, sqS: r.sqS, sqP: r.sqP, tw: r.tw, hip: r.hip, flat: r.flat, n: r.gC.length,
      medC: q(r.gC, 0.5) * 1000, p90C: q(r.gC, 0.9) * 1000, covC: r.gC.filter((g) => g < 0.03).length / Math.max(1, r.gC.length + r.flat),
      medT: q(r.gT, 0.5) * 1000, covT: r.gT.filter((g) => g < 0.03).length / Math.max(1, r.gT.length + r.flat), minA: Math.min(...r.gA) * 1000, into: r.into * 1000, trunk: Math.min(...r.gT) < 0.06 }));
    const bites = rows.filter((r, i) => r.env > 0.5 && r.bite > 0.6 && i > 0 && i < rows.length - 1 && r.bite >= rows[i - 1].bite && r.bite >= rows[i + 1].bite);
    console.log(`\n== ${k} (${t0.toFixed(2)}..${t1.toFixed(2)}, ${rows.length} frames)   per bite: t  chew  sqS sqP  twist(deg)  lip->core med/p90 mm  cov30  lip->torso med cov30  flat  minAll`);
    for (const r of bites) console.log(`  ${r.t.toFixed(3)}  ${r.bite.toFixed(2)}  ${r.sqS.toFixed(3)} ${r.sqP.toFixed(3)}  ${(r.tw * 57.3).toFixed(0).padStart(4)}   ${r.medC.toFixed(0).padStart(4)} / ${r.p90C.toFixed(0).padStart(4)}   ${(r.covC * 100).toFixed(0).padStart(3)}%   ${r.medT.toFixed(0).padStart(4)} ${(r.covT * 100).toFixed(0).padStart(3)}%   ${r.flat}  ${r.minA.toFixed(0)}${r.trunk ? '' : '  (not on her trunk)'}`);
    const tb = bites.filter((r) => r.trunk), all = rows.filter((r) => r.env > 0.5 && r.trunk && r.n > 0), mid = (xs) => q(xs, 0.5);
    const sum = { bitesOnTrunk: tb.length, biteMedC: mid(tb.map((r) => r.medC)), biteCovC: mid(tb.map((r) => r.covC)), allMedC: mid(all.map((r) => r.medC)), allCovC: mid(all.map((r) => r.covC)), maxSq: Math.max(...rows.map((r) => Math.max(r.sqS, r.sqP))), twist: [Math.min(...rows.map((r) => r.tw)) * 57.3, Math.max(...rows.map((r) => r.tw)) * 57.3], minAll: Math.min(...rows.map((r) => r.minA)) };
    console.log(`  summary: bites on her trunk ${sum.bitesOnTrunk}: median lip->core gap ${sum.biteMedC.toFixed(1)} mm, cov30 ${(sum.biteCovC * 100).toFixed(0)}%;  every frame on her trunk: ${sum.allMedC.toFixed(1)} mm, ${(sum.allCovC * 100).toFixed(0)}%;  max squash ${(sum.maxSq * 100).toFixed(1)}%;  twist ${sum.twist[0].toFixed(0)}..${sum.twist[1].toFixed(0)} deg;  min lip->her ${sum.minAll.toFixed(1)} mm`);
    { const env = rows.filter((r) => r.env > 0), mi = env.reduce((m, r) => (r.into < m.into ? r : m), { into: 1e9, t: null });   // (round 8)
      console.log(`  drawn mesh into her: frames < 0 mm ${env.filter((r) => r.into < 0).length} / ${env.length}, < 4 mm ${env.filter((r) => r.into < 4).length}, nearest ${mi.into.toFixed(1)} mm at ${mi.t}`); }
    if (flags.rows) for (const r of rows) console.log(`   ${r.t.toFixed(3)} env ${r.env.toFixed(2)} chew ${r.bite.toFixed(2)} sq ${r.sqS.toFixed(3)}/${r.sqP.toFixed(3)} tw ${(r.tw * 57.3).toFixed(0)} med ${r.medC.toFixed(0)} cov ${(r.covC * 100).toFixed(0)} flat ${r.flat} trunk ${r.trunk ? 1 : 0} into ${r.into.toFixed(1)}`);
    out.rings[k] = { sum, rows };
  }
  if (opt.ring !== 'thr') {   // the fall
    const F = []; for (let t = T.T_FALL - 0.1; t <= T.T_SPLASH + 0.15 + 1e-9; t += dt) F.push(await p.evaluate((t) => { window.__st.stepTo(t); const P = window.__st.dbg.pose(t), h = window.__st.dbg.char.position; return { t, hip: [h.x, h.y, h.z], pitch: P.pitch, tw: P.twist || 0, roll: P.roll }; }, +t.toFixed(4)));
    const f0 = F.find((r) => r.t >= T.T_FALL - 1e-6), fs1 = F.filter((r) => r.t <= T.T_SPLASH + 1e-6), f1 = fs1[fs1.length - 1];
    let maxH = 0; for (const r of fs1) if (r.t >= T.T_FALL) maxH = Math.max(maxH, Math.hypot(r.hip[0] - f0.hip[0], r.hip[2] - f0.hip[2]));
    const drop = f0.hip[1] - f1.hip[1], drift = Math.hypot(f1.hip[0] - f0.hip[0], f1.hip[2] - f0.hip[2]);
    console.log(`\n== the fall ${T.T_FALL}..${T.T_SPLASH}: hips drop ${(drop * 1000).toFixed(0)} mm, horizontal drift ${(drift * 1000).toFixed(0)} mm (max ${(maxH * 1000).toFixed(0)}), off vertical ${(Math.atan2(drift, drop) * 57.3).toFixed(1)} deg; pitch ${f0.pitch.toFixed(2)} -> ${f1.pitch.toFixed(2)}, twist ${(f0.tw * 57.3).toFixed(0)} -> ${(f1.tw * 57.3).toFixed(0)} deg`);
    if (flags.rows) for (const r of F) console.log(`   ${r.t.toFixed(3)} hip ${r.hip.map((x) => x.toFixed(3)).join(' ')} pitch ${r.pitch.toFixed(2)} tw ${(r.tw * 57.3).toFixed(0)}`);
    out.fall = F;
  }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(out));
  if (errs.length) { console.log(errs.join('\n')); process.exitCode = 1; }
  await b.close();
})();
