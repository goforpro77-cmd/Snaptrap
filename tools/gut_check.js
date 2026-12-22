#!/usr/bin/env node
/* Gut contents check: is everything that belongs inside the gut actually inside it?
   - remains: every mesh of the stomach's flotsam (gutStuff, less the pool) and her bones (07a `bones`), every vertex in world space, against
     the stomach's simulated wall (stoWallAt) on its own bearing from STO; and whether it rests in the pool (its lowest point under the surface
     + 6 cm) or floats in the air;
   - the pool's rim against the stomach wall;
   - goo: the labyrinth's mucus strands (12b sets gut / gut80: every node), the glands and the drips (12d: every live instance, its extent)
     against the gullet's simulated wall: the nearest ring, the wall's radius on the point's bearing; the stomach's webs (sto / sto80) against
     the stomach wall;
   - teeth: every vertex of the funnel's tooth rings, and every fang of the throat's iris (07c), against the funnel's simulated wall on its
     bearing and height (the gullet's below the funnel): nothing pokes out through the outside of the tube.
   Counts only what is drawn this frame. usage: node tools/gut_check.js [--html snaptrap.html] [--models ps1|detailed] [--times 5,15,27,...] [--tol 0.003] [--under no]
   By default the lens is parked underground, 7 m off the stomach (so the gut is drawn at every time); --under no keeps the directed camera.
   Exit code 2 when anything is outside. */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, times: '5,15,21.5,22.6,27,29.5,31,33,36.5,39.2,42,45.5,47,49,52,54.84,57.41,62.34,66.36,71.5', tol: '0.003' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 480, height: 300 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (process.env.SNAPTRAP_BOLDSTO) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-sto', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDSTO);   // (env SNAPTRAP_BOLDSTO=bold|classic: round 16, 12c / 12d2)
  if (process.env.SNAPTRAP_SPRAYERS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sprayers', m); } catch (e) {} }, process.env.SNAPTRAP_SPRAYERS);   // (env SNAPTRAP_SPRAYERS=on|off: round 18's stomach sprayers, acid18)
  if (process.env.SNAPTRAP_GUTCUT) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutcut', m); } catch (e) {} }, process.env.SNAPTRAP_GUTCUT);   // (env SNAPTRAP_GUTCUT=tight|classic|longtake|handheld: round 15, 14_camera)
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.walls) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-walls', m); } catch (e) {} }, opt.walls);   // (--walls gpu|cpu: round 10, 12e)
  if (opt.stopace) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stopace', m); } catch (e) {} }, opt.stopace);   // (--stopace slow|classic: round 10)
  if (opt.stowave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stowave', m); } catch (e) {} }, opt.stowave);   // (--stowave waves|classic: round 13)
  if (opt.gulwave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulwave', m); } catch (e) {} }, opt.gulwave);   // (--gulwave waves|classic: round 14, the gullet)
  if (opt.gulsquash) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulsquash', m); } catch (e) {} }, opt.gulsquash);   // (--gulsquash on|off: round 14b, her squash under the gullet's rings, 12a6)
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  if (opt.wave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-wave', m); } catch (e) {} }, opt.wave);   // (--wave deep|lobes|classic: the gullet's wave, 12a)
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 400)));
  if (process.env.SNAPTRAP_BOLDGUL) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gul', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDGUL);   // (env SNAPTRAP_BOLDGUL=bold|classic: round 16, b16g)
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => { window.__st.start('director'); });
  let bad = 0;
  console.log('time   remains-out  worst(mm)  floating  pool-rim-out(mm) | strands-out worst(mm)  glands-out worst(mm)  drips-out worst(mm)  sto-webs-out | teeth-out worst(mm)  fangs-out worst(mm)');
  for (const t of opt.times.split(',').map(Number)) {
    const r = await p.evaluate(`(() => { const UNDER = ${opt.under !== 'no'}; const s = window.__st; s.setT(${t}); if (UNDER) { const D0 = s.dbg; s.camAt(D0.STO.clone().addScaledVector(D0.side, 7).setY(D0.STO.y + 1).toArray(), D0.STO.toArray()); } s.stepTo(${t}); const D = s.dbg, G = D.gut, THREE = D.THREE, V = THREE.Vector3, tol = ${+opt.tol};
      const STO = D.STO, w = new V(), q = new V(), d = new V();
      const stoOut = (x, y, z) => { d.set(x - STO.x, y - STO.y, z - STO.z); const l = d.length(); if (l < 1e-6) return -1; G.stoWallAt(d.clone().divideScalar(l), ${t}, w); return l - w.distanceTo(STO); };   // > 0: outside by that much
      const W = G.gulWall, C = G.gulF.C, T = G.gulF.T, WS = W.WS, rows = W.rowsF, cols = W.colsF;
      const gulOut = (x, y, z, ext) => { let bi = 0, bd = 1e9; for (let i = 0; i < rows; i++) { const e = (C[i * 3] - x) ** 2 + (C[i * 3 + 1] - y) ** 2 + (C[i * 3 + 2] - z) ** 2; if (e < bd) { bd = e; bi = i; } }
        const cx = C[bi * 3], cy = C[bi * 3 + 1], cz = C[bi * 3 + 2], qx = x - cx, qy = y - cy, qz = z - cz, al = qx * T[bi * 3] + qy * T[bi * 3 + 1] + qz * T[bi * 3 + 2];
        const rx = qx - al * T[bi * 3], ry = qy - al * T[bi * 3 + 1], rz = qz - al * T[bi * 3 + 2], rho = Math.hypot(rx, ry, rz); if (rho < 1e-5) return -1;
        let wr = 0, best = -2; for (let j = 0; j < cols - 1; j++) { const o = (bi * cols + j) * 3, wx = WS[o] - cx, wy = WS[o + 1] - cy, wz = WS[o + 2] - cz, l = Math.hypot(wx, wy, wz) || 1, dt = (wx * rx + wy * ry + wz * rz) / (l * rho); if (dt > best) { best = dt; wr = l * dt; } }
        return rho + (ext || 0) - wr; };
      const vis = (o) => { let v = o.visible; o.traverseAncestors((a) => { if (!a.visible) v = false; }); return v; };
      const out = { thOut: 0, thWorst: 0, fgOut: 0, fgWorst: 0, remOut: 0, remWorst: 0, floating: 0, rimOut: 0, strOut: 0, strWorst: 0, glOut: 0, glWorst: 0, drOut: 0, drWorst: 0, webOut: 0, names: [] };
      // remains
      const py = D.poolYAt(${t}), list = []; G.gutStuff.traverse((o) => { if (o.isMesh && o !== G.pool && vis(o)) list.push(['flotsam', o]); }); G.bones.traverse((o) => { if (o.isMesh && vis(o)) list.push(['bones', o]); });
      for (const [k, o] of list) { o.updateMatrixWorld(true); const P = o.geometry.attributes.position; let worst = -1, lo = 1e9;
        for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); worst = Math.max(worst, stoOut(q.x, q.y, q.z)); lo = Math.min(lo, q.y); }
        if (worst > tol) { out.remOut++; out.remWorst = Math.max(out.remWorst, worst); out.names.push(k + ':' + o.geometry.type + ' ' + (worst * 1000).toFixed(0) + 'mm'); }
        if (lo > py + 0.06) { out.floating++; out.names.push(k + ':' + o.geometry.type + ' floats ' + ((lo - py) * 100).toFixed(0) + 'cm'); } }
      if (vis(G.pool)) { G.pool.updateMatrixWorld(true); const P = G.pool.geometry.attributes.position; for (let i = 1; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(G.pool.matrixWorld); out.rimOut = Math.max(out.rimOut, stoOut(q.x, q.y, q.z)); } }
      // goo
      for (const st of G.strands) { if (!st.vis) continue;
        if (st.set.startsWith('gut')) { let wv = -1; for (let k = 0; k < st.p.length; k += 3) wv = Math.max(wv, gulOut(st.p[k], st.p[k + 1], st.p[k + 2], st.r0)); if (wv > tol) { out.strOut++; out.strWorst = Math.max(out.strWorst, wv); } }
        else if (st.set.startsWith('sto')) { let wv = -1; for (let k = 0; k < st.p.length; k += 3) wv = Math.max(wv, stoOut(st.p[k], st.p[k + 1], st.p[k + 2]) + st.r0); if (wv > tol) out.webOut++; } }
      const m4 = new THREE.Matrix4(), sc = new V(), qq = new THREE.Quaternion();
      for (const [mesh, key, ext] of [[G.glandMesh, 'gl', 0.55], [G.dripMesh, 'dr', 1.6]]) { if (!vis(mesh)) continue;
        for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m4); m4.decompose(q, qq, sc); if (sc.x < 1e-3) continue; const wv = gulOut(q.x, q.y, q.z, key === 'gl' ? sc.y : Math.max(sc.x, sc.y));   // a gland's dome stands sc.y off the wall (its flattened axis is the wall's normal)
          if (wv > tol) { out[key + 'Out']++; out[key + 'Worst'] = Math.max(out[key + 'Worst'], wv); } } }
      // teeth and fangs: every tooth of the funnel's rings, and every fang of the throat's iris, inside the wall round them (the funnel's simulated
      // wall on the vertex's own bearing and height; below the funnel, the gullet's)
      const SP = window.__sph; if (SP && SP.thr) { const PIT = D.PIT, ty = SP.thr.ring.position.y;
        const funOut = (x, y, z) => { const lx = x - PIT.x, lz = z - PIT.z, a = Math.atan2(lz, lx), [c0, c1, f] = SP.thr.cols(a), wr = SP.thr.colR(c0, y - ty) * (1 - f) + SP.thr.colR(c1, y - ty) * f; return Math.hypot(lx, lz) - wr; };
        for (const ring of SP.teeth) { if (!vis(ring)) continue; for (const m of ring.children) { m.updateMatrixWorld(true); const P = m.geometry.attributes.position;
          for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); if (q.y > -0.25 || q.y < -3.6) continue; const wv = funOut(q.x, q.y, q.z); if (wv > tol) { out.thOut++; out.thWorst = Math.max(out.thWorst, wv); } } } }
        const ir = SP.iris; if (ir && vis(ir)) { const m4b = new THREE.Matrix4(), P = ir.geometry.attributes.position; ir.updateMatrixWorld(true);
          for (let k = 0; k < ir.count; k++) { ir.getMatrixAt(k, m4b); m4b.premultiply(ir.matrixWorld); let wv = -1;
            for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m4b); wv = Math.max(wv, q.y > -3.55 ? funOut(q.x, q.y, q.z) : gulOut(q.x, q.y, q.z, 0)); }
            if (wv > tol) { out.fgOut++; out.fgWorst = Math.max(out.fgWorst, wv); } } } }
      return out; })()`);
    const f = (x) => (x * 1000).toFixed(1).padStart(8);
    const n = r.thOut + r.fgOut + r.remOut + r.floating + (r.rimOut > +opt.tol ? 1 : 0) + r.strOut + r.glOut + r.drOut + r.webOut; if (n) bad++;
    console.log(`${String(t).padEnd(6)} ${String(r.remOut).padStart(8)} ${f(r.remWorst)} ${String(r.floating).padStart(9)} ${f(r.rimOut)}        | ${String(r.strOut).padStart(8)} ${f(r.strWorst)} ${String(r.glOut).padStart(10)} ${f(r.glWorst)} ${String(r.drOut).padStart(10)} ${f(r.drWorst)} ${String(r.webOut).padStart(8)} | ${String(r.thOut).padStart(8)} ${f(r.thWorst)} ${String(r.fgOut).padStart(8)} ${f(r.fgWorst)}${r.names.length ? '   ' + r.names.slice(0, 6).join('; ') : ''}`);
  }
  await b.close();
  if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
  console.log(bad ? `${bad} time(s) with something outside the gut` : 'everything inside');
  process.exitCode = bad ? 2 : 0;
})();
