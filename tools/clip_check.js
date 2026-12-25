#!/usr/bin/env node
/* Clip check for the swallow (Act IV): steps scene time through the gut and measures, per step, how far any vertex of her
   (skinned body, clothes, boots, ears, hair, tail) lies outside the flesh walls around her: the funnel at the bottom of the maw,
   the gullet and the stomach. Signed distance is taken against the nearest wall vertex's inward normal (+ inside, − poking out),
   so a wall that passes through her shows up as her vertices on its far side.
   usage: node tools/clip_check.js --html build.html [--t0 19.3] [--t1 T_BLACK] [--dt 0.05] [--json out.json] [--quiet]
          node tools/clip_check.js --html build.html --at t1,t2 [--pre 19.3]   (dump single steps; --pre walks there from t0 as the full run does)
   It also checks the stomach's tentacles (src/12c_tentacles.js): every drawn ring as a sphere against her body proxy and against the
   stomach wall.
   With the contact sleeve on (--sleeve on), a gullet ring laid tight round her may not go round the tube's centre line: on the rings
   the sleeve lays, the inside reference is the sleeve's axis for the normals' sense and the nearest point on her own bones (her proxy
   capsules' axes) for the parity rays (W.cOut). (A wall wholly through her, bone and skin both outside it, would not show there.)
   Round 11: a point of her (inside her proxy) whose nearest centre line is the coil's OTHER run (> 1.6 m along the tube from herM) takes
   its parity ray from her own nearest bone axis (her bulge reaching into the other run read as outside from that run's centre); a point
   past the gullet's end within its end ring (the cardia's neck passage) is excused from the stomach (its neck rows read it as deep inside-out).
   exit code 1 if anything pokes out deeper than --tol (default 0.001 m). */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', t0: '19.3', t1: null, dt: '0.05', json: null, tol: '0.001', quiet: false };   // t1 defaults to the page's T_BLACK
for (let i = 0; i < a.length; i++) { if (a[i] === '--quiet') opt.quiet = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (process.env.SNAPTRAP_BOLDSTO) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-sto', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDSTO);   // (env SNAPTRAP_BOLDSTO=bold|classic: round 16, 12c / 12d2)
  if (process.env.SNAPTRAP_SPRAYERS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sprayers', m); } catch (e) {} }, process.env.SNAPTRAP_SPRAYERS);   // (env SNAPTRAP_SPRAYERS=on|off: round 18's stomach sprayers, acid18)
  if (process.env.SNAPTRAP_GUTCUT) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutcut', m); } catch (e) {} }, process.env.SNAPTRAP_GUTCUT);   // (env SNAPTRAP_GUTCUT=tight|classic|longtake|handheld: round 15, 14_camera)
  if (process.env.SNAPTRAP_LS) await p.addInitScript((kv) => { try { for (const s of kv.split(',')) { const i = s.indexOf('='); localStorage.setItem(s.slice(0, i), s.slice(i + 1)); } } catch (e) {} }, process.env.SNAPTRAP_LS);   // (env SNAPTRAP_LS=key=value,...: any toggles)
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.stopace) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stopace', m); } catch (e) {} }, opt.stopace);   // (--stopace slow|classic: round 10)
  if (opt.stowave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stowave', m); } catch (e) {} }, opt.stowave);   // (--stowave waves|classic: round 13)
  if (opt.gulwave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulwave', m); } catch (e) {} }, opt.gulwave);   // (--gulwave waves|classic: round 14, the gullet)
  if (opt.gulsquash) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulsquash', m); } catch (e) {} }, opt.gulsquash);   // (--gulsquash on|off: round 14b, her squash under the gullet's rings, 12a6)
  if (opt.shots) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-shots', m); } catch (e) {} }, opt.shots);   // (--shots story|classic, 14_camera)
  if (opt.xray) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-xray', m); } catch (e) {} }, opt.xray);   // (--xray on|off, 15b)
  if (opt.pulse) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-pulse', m); } catch (e) {} }, opt.pulse);   // (--pulse hit|steady: round 9)
  if (opt.wave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-wave', m); } catch (e) {} }, opt.wave);   // (--wave classic|lobes: the gullet's wave, 12a)
  if (opt.walls) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-walls', m); } catch (e) {} }, opt.walls);   // (--walls gpu|cpu: round 10, 12e)
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  if (process.env.SNAPTRAP_LS) await p.addInitScript((m) => { try { for (const kv of m.split(',')) { const [k, v] = kv.split('='); localStorage.setItem(k, v); } } catch (e) {} }, process.env.SNAPTRAP_LS);   // (env SNAPTRAP_LS=k=v,k=v: any localStorage toggles)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  if (process.env.SNAPTRAP_BOLDGUL) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gul', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDGUL);   // (env SNAPTRAP_BOLDGUL=bold|classic: round 16, b16g)
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__st.start('director'); window.__st.play(false); });
  await p.evaluate(MEASURE_SRC);
  if (opt.at) {                                                             // --at "t1,t2": dump those steps in full (pre-rolls 0.5 s so the springs are warm)
    for (const x of opt.at.split(',').map(Number)) { await p.evaluate(([x, pre]) => { const n = pre ? Math.round((x - pre) / 0.05) : 10; for (let k = n; k > 0; k--) window.__clip.step(+(x - k * 0.05).toFixed(3)); }, [x, opt.pre ? +opt.pre : 0]); console.log(JSON.stringify(await p.evaluate((x) => window.__measure(x), x))); }   // (--pre t0: walk from t0 in 0.05 s steps, as the full run does)
    await b.close(); return;
  }
  const t0 = +opt.t0, t1 = opt.t1 !== null ? +opt.t1 : await p.evaluate(() => window.__st.dbg.T.T_BLACK), dt = +opt.dt, rows = [];
  for (let tt = t0; tt <= t1 + 1e-9; tt += dt * 20) {                     // batches of 20 steps per evaluate
    const ts = []; for (let k = 0; k < 20; k++) { const x = +(tt + k * dt).toFixed(3); if (x <= t1 + 1e-9) ts.push(x); }
    rows.push(...(await p.evaluate((ts) => ts.map((x) => window.__measure(x)), ts)));
  }
  await b.close();
  const tol = +opt.tol; let worst = { d: 1e9 }, nBad = 0; const per = {};
  for (const r of rows) {
    const bad = r.min < -tol; if (bad) nBad++;
    if (r.min < worst.d) worst = { d: r.min, t: r.t, wall: r.wall, part: r.part };
    for (const [w, v] of Object.entries(r.walls)) { const q = per[w] || (per[w] = { min: 1e9, t: null, part: null, steps: 0 }); if (v.min < -tol) q.steps++; if (v.min < q.min) Object.assign(q, { min: v.min, t: r.t, part: v.part }); }
    if (!opt.quiet && (bad || Math.round(r.t * 100) % 50 === 0)) console.log(`t=${r.t.toFixed(2)}  min ${(r.min * 1000).toFixed(1)} mm  ${r.wall || ''} ${r.part || ''}  out ${r.nOut}  ` + Object.entries(r.walls).map(([w, v]) => `${w}:${(v.min * 1000).toFixed(1)}`).join(' ') + (r.lobe < 0 ? `  lobe ${(r.lobe * 1000).toFixed(1)}` : ''));
  }
  const lobeBad = rows.filter((r) => r.lobe < -tol), lw = rows.reduce((m, r) => (r.lobe < m.lobe ? r : m), { lobe: 1e9 });
  const ms = rows.map((r) => r.ms).sort((a, b) => a - b), avg = ms.reduce((a, b) => a + b, 0) / ms.length;
  console.log(`\nsteps ${rows.length}, steps with penetration > ${tol * 1000} mm: ${nBad}`);
  console.log(`sphincter lobes: steps with her inside a lobe ${lobeBad.length}, worst ${lw.lobe < 1e9 ? (lw.lobe * 1000).toFixed(1) + ' mm at t=' + lw.t + ' (' + lw.lobePart + ')' : 'none'}`);
  console.log(`step cost (pose + creature pass, headless): avg ${avg.toFixed(2)} ms, p90 ${ms[Math.floor(ms.length * 0.9)].toFixed(2)} ms`);
  const cp = rows.filter((r) => r.cpu); if (cp.length) { const av = (k) => (cp.reduce((a, r) => a + r.cpu[k], 0) / cp.length).toFixed(2), mx = (k) => Math.max(...cp.map((r) => r.cpu[k])).toFixed(2);
    console.log(`  pitAnim (incl. containment) avg ${av('pit')} ms (max ${mx('pit')}), gutAnim avg ${av('gut')} ms (max ${mx('gut')})`);
    const med = (k) => { const v = cp.map((r) => r.cpu[k]).sort((x, y) => x - y); return v[v.length >> 1].toFixed(2); }, tot = cp.map((r) => r.cpu.pit + r.cpu.gut).sort((x, y) => x - y);
    console.log(`  median: pitAnim ${med('pit')} ms, gutAnim ${med('gut')} ms; creature pass (pit + gut) avg ${(tot.reduce((a, b) => a + b, 0) / tot.length).toFixed(2)} ms, median ${tot[tot.length >> 1].toFixed(2)} ms, p90 ${tot[Math.floor(tot.length * 0.9)].toFixed(2)} ms`); }
  console.log(`worst: ${(worst.d * 1000).toFixed(1)} mm at t=${worst.t} (${worst.wall}, ${worst.part})`);
  for (const [w, q] of Object.entries(per)) console.log(`  ${w.padEnd(8)} worst ${(q.min * 1000).toFixed(1)} mm at t=${q.t} (${q.part}), bad steps ${q.steps}`);
  const tr = rows.filter((r) => r.tent && r.tent.n);
  if (tr.length) {                                                          // the tentacles: against her and against the stomach wall
    const wb = tr.reduce((m, r) => (r.tent.body < m.tent.body ? r : m)), ww = tr.reduce((m, r) => (r.tent.wall < m.tent.wall ? r : m));
    const badB = tr.filter((r) => r.tent.body < -tol).length, badW = tr.filter((r) => r.tent.wall < -tol).length, nan = tr.reduce((a, r) => a + r.tent.nan, 0);
    const tms = tr.map((r) => r.tent.ms).sort((a, b) => a - b);
    console.log(`tentacles: ${tr.length} steps, up to ${Math.max(...tr.map((r) => r.tent.n))} spheres per step`);
    console.log(`  vs her body proxy: worst ${(wb.tent.body * 1000).toFixed(1)} mm at t=${wb.t} (${wb.tent.bodyBy}), steps through her > ${tol * 1000} mm: ${badB}`);
    console.log(`  vs the stomach wall: worst ${ww.tent.wall > 1e8 ? 'never near' : (ww.tent.wall * 1000).toFixed(1) + ' mm at t=' + ww.t + ' (' + ww.tent.wallBy + ')'}, steps through the wall > ${tol * 1000} mm: ${badW}` + (nan ? `, NaN spheres ${nan}` : ''));
    console.log(`  tentacle pass per step (headless, ${opt.dt} s steps): avg ${(tms.reduce((a, b) => a + b, 0) / tms.length).toFixed(2)} ms, p90 ${tms[Math.floor(tms.length * 0.9)].toFixed(2)} ms`);
    nBad += badB + badW + nan;
  }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(rows));
  if (errs.length) console.log('ERRORS:\n' + errs.slice(0, 10).join('\n'));
  process.exitCode = nBad || errs.length ? 1 : 0;
})();

/* runs in the page: window.__measure(t) -> { t, min, wall, part, nOut, walls: { name: { min, part } } } */
const MEASURE_SRC = `(() => {
  const C = window.__clip, G = C.get(), THREE = window.THREE, V = THREE.Vector3;
  const meshes = []; G.char.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const visibleChain = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const bm = new THREE.Matrix4(), tmp = new V();
  function bodyVerts() {                                   // world positions of every visible vertex of her, with the bone it hangs on
    const P = [], N = [];
    for (const m of meshes) {
      if (!visibleChain(m) || m.parent === null) continue;
      if (!G.char.children.length) continue;
      let attached = false; for (let q = m; q; q = q.parent) if (q === G.char) attached = true; if (!attached) continue;
      const pos = m.geometry.attributes.position;
      if (m.isSkinnedMesh) {
        const sk = m.skeleton, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
        const mats = sk.bones.map((bn, i) => new THREE.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(bn.matrixWorld).multiply(sk.boneInverses[i]).multiply(m.bindMatrix));
        const v0 = new V(), acc = new V();
        for (let i = 0; i < pos.count; i++) {
          v0.fromBufferAttribute(pos, i); acc.set(0, 0, 0); let best = 0, bw = -1;
          for (let k = 0; k < 4; k++) { const w = sw.array[i * 4 + k]; if (w <= 0) continue; const bi = si.array[i * 4 + k]; acc.addScaledVector(tmp.copy(v0).applyMatrix4(mats[bi]), w); if (w > bw) { bw = w; best = bi; } }
          P.push(acc.x, acc.y, acc.z); N.push(sk.bones[best].name);
        }
      } else {
        let nm = m.name || ''; for (let q = m.parent; q && !nm; q = q.parent) if (q.isBone) nm = q.name;
        for (let i = 0; i < pos.count; i++) { tmp.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); P.push(tmp.x, tmp.y, tmp.z); N.push(nm || 'static'); }
      }
    }
    const P0 = C.squash ? P.slice() : null; if (C.squash) C.squash(P);   // (round 14b: 12a6's gullet squash, as the shader draws her; P0 the unsquashed positions, for the dump)
    return { P, N, P0 };
  }
  // wall: world positions + inward normals in a hash grid
  const CELL = 0.1, key = (x, y, z) => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 512) * 1024 + (Math.floor(z / CELL) + 512);
  function wallGrid(name) {
    const W = { name, x: [], n: [], ring: [], grid: new Map() };
    const SL = window.__st.dbg.gut.slv;
    W.tris = vertTris(name, name === 'gullet' ? GUL.geometry : name === 'stomach' ? G.stomach.geometry : name === 'sleeve' ? SL.slvMesh.geometry : G.funnel.geometry);
    // the gullet's quads the contact sleeve covers are not drawn (12a1 SLV_GH.q): their triangles are skipped, and a vertex with no drawn
    // quad round it is not a candidate (W.hq per quad, W.hv per vertex)
    const GH = name === 'gullet' && SL.slvMesh.visible && SL.SLV_GH ? SL.SLV_GH.q : null; W.hq = GH;
    if (GH) { const cols = GUL.RAD + 1, per = GUL.RAD, nv = (GUL.SEG + 1) * cols; W.hv = new Uint8Array(nv).fill(1);
      for (let i = 0; i < GUL.SEG; i++) for (let j = 0; j < per; j++) if (!GH[i * per + j]) { const v = i * cols + j; W.hv[v] = W.hv[v + 1] = W.hv[v + cols] = W.hv[v + cols + 1] = 0; }
      for (let i = 0; i <= GUL.SEG; i++) { const v = i * cols; if (!W.hv[v] || !W.hv[v + per]) W.hv[v] = W.hv[v + per] = 0; } }
    if (name === 'sleeve' && SL.SLV_SQ) { const SQ = SL.SLV_SQ, NR = SL.SLV.W.length, NC = SL.SLV.R.length / NR, per = NC - 1; W.hq = SQ; W.hv = new Uint8Array(NR * NC).fill(1);   // (the sleeve's quads on the wall are not drawn either: 12a1 slvShow)
      for (let i = 0; i < NR - 1; i++) for (let j = 0; j < per; j++) if (!SQ[i * per + j]) { const v = i * NC + j; W.hv[v] = W.hv[v + 1] = W.hv[v + NC] = W.hv[v + NC + 1] = 0; } }
    const add = (x, y, z, nx, ny, nz, ring) => { const i = W.x.length / 3; W.x.push(x, y, z); W.n.push(nx, ny, nz); W.ring.push(ring); if (W.hv && W.hv[i]) return; const k = key(x, y, z); let l = W.grid.get(k); if (!l) W.grid.set(k, l = []); l.push(i); };
    if (name === 'gullet') {
      const g = GUL, a = g.geometry.attributes.position.array, n = g.geometry.attributes.normal.array, Cs = g.userData.centers;
      // where the contact sleeve (12a1) lays the tube's skin round her, a ring can lie wholly to one side of the tube's centre line (she is
      // off-centre and the skin is tight round her), and a ray from the centre line to her crosses the next, tighter ring: there the inside
      // reference is the sleeve's axis (it runs through her, inside the skin) - for the normals' sense and for the parity rays. W.cOut[i]:
      // ring i was laid by the sleeve
      W.cOut = new Uint8Array(GUL.SEG + 1); const SLon = SL.slvMesh.visible, F = SL.SLV.F;
      const nearF = (x, y, z) => { let bd = 1e9, bf = 0; for (let f = 0; f < F.length; f += 12) { const d = (F[f] - x) ** 2 + (F[f + 1] - y) ** 2 + (F[f + 2] - z) ** 2; if (d < bd) { bd = d; bf = f; } } return { x: F[bf], y: F[bf + 1], z: F[bf + 2] }; };
      if (SLon && SL.GK) { const GK = SL.GK; for (let i = 0; i <= GUL.SEG; i++) W.cOut[i] = GK.ok[i] && i >= GK.a && i <= GK.b ? 1 : 0; }   // (every ring whose skin the sleeve laid: a ray from the centre line ran through the next, tighter ring)
      W.nearF = nearF;
      for (let i = 0; i <= GUL.SEG; i++) for (let j = 0; j <= GUL.RAD; j++) { const vi = i * (GUL.RAD + 1) + j, o = vi * 3, c = W.cOut[i] ? nearF(a[o], a[o + 1], a[o + 2]) : Cs[i];
        let nx = n[o], ny = n[o + 1], nz = n[o + 2]; if ((c.x - a[o]) * nx + (c.y - a[o + 1]) * ny + (c.z - a[o + 2]) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        add(a[o], a[o + 1], a[o + 2], nx, ny, nz, i); }
    } else if (name === 'stomach') {
      const s = G.stomach, a = s.geometry.attributes.position.array, n = s.geometry.attributes.normal.array, sc = s.scale, c = s.position;
      for (let i = 0; i < a.length / 3; i++) { const o = i * 3, x = c.x + a[o] * sc.x, y = c.y + a[o + 1] * sc.y, z = c.z + a[o + 2] * sc.z;
        let nx = n[o] / sc.x, ny = n[o + 1] / sc.y, nz = n[o + 2] / sc.z; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        if ((c.x - x) * nx + (c.y - y) * ny + (c.z - z) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        add(x, y, z, nx, ny, nz, 0); }
    } else if (name === 'sleeve') {                                    // the contact sleeve (12a1): world space, normals in toward its axis
      const a = SL.slvMesh.geometry.attributes.position.array, n = SL.slvMesh.geometry.attributes.normal.array, F = SL.SLV.F, NC = SL.SLV.R.length / SL.SLV.W.length;
      for (let i = 0; i < a.length / 3; i++) { const o = i * 3, r = Math.floor(i / NC), f = r * 12; let nx = n[o], ny = n[o + 1], nz = n[o + 2];
        if ((F[f] - a[o]) * nx + (F[f + 1] - a[o + 1]) * ny + (F[f + 2] - a[o + 2]) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; } add(a[o], a[o + 1], a[o + 2], nx, ny, nz, r); }
    } else if (name === 'funnel') {
      const f = G.funnel, a = f.geometry.attributes.position.array, n = f.geometry.attributes.normal.array, gp = G.pitGroup.position;
      for (let i = 0; i < a.length / 3; i++) { const o = i * 3, x = gp.x + a[o], y = gp.y + a[o + 1], z = gp.z + a[o + 2];
        let nx = n[o], ny = n[o + 1], nz = n[o + 2]; if (-a[o] * nx - a[o + 2] * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        add(x, y, z, nx, ny, nz, 0); }
    }
    const gp = G.pitGroup.position, Cs = GUL.userData.centers;
    W.flip = W.name === 'gullet' ? (VT.gulletFlip ??= windingFlip(W, (a) => { const c = Cs[W.ring[a]]; return [c.x, c.y, c.z]; }))
      : W.name === 'stomach' ? (VT.stomachFlip ??= windingFlip(W, () => [G.stomach.position.x, G.stomach.position.y, G.stomach.position.z]))
      : W.name === 'sleeve' ? windingFlip(W, (a) => { const F = SL.SLV.F, f = W.ring[a] * 12; return [F[f], F[f + 1], F[f + 2]]; })
      : (VT.funnelFlip ??= windingFlip(W, (a) => [gp.x, W.x[a * 3 + 1], gp.z]));
    return W;
  }
  // triangles round each vertex (index buffers are static: built once per wall)
  const VT = {};
  function vertTris(name, geo) {
    if (VT[name]) return VT[name];
    const P = geo.attributes.position.array, n = geo.attributes.position.count, canon = new Uint32Array(n), seen = new Map();
    for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 1e5) + ',' + Math.round(P[i * 3 + 1] * 1e5) + ',' + Math.round(P[i * 3 + 2] * 1e5); if (!seen.has(k)) seen.set(k, i); canon[i] = seen.get(k); }   // seam twins and poles welded
    const SLq = window.__st.dbg.gut.slv, I0 = name === 'gullet' && SLq.SLV_GH && SLq.SLV_GH.I0 || name === 'sleeve' && SLq.slvSI0 && SLq.slvSI0() || geo.index.array;   // (the gullet: its whole index - 12a1 makes the quads the sleeve covers degenerate)
    const idx = Uint32Array.from(I0, (v) => canon[v]), cnt = new Uint32Array(n + 1);
    for (let i = 0; i < idx.length; i++) cnt[idx[i] + 1]++;
    for (let i = 0; i < n; i++) cnt[i + 1] += cnt[i];
    const fill = cnt.slice(), list = new Uint32Array(idx.length);
    for (let i = 0; i < idx.length; i++) list[fill[idx[i]]++] = (i / 3) | 0;
    return (VT[name] = { idx, start: cnt, list, canon });
  }
  const _q = [0, 0, 0];
  let _feat = 0;   // which feature of the triangle the closest point is on: 0 face, 1/2/3 vertex a/b/c, 4 edge ab, 5 edge ac, 6 edge bc
  function closestOnTri(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) {     // Ericson, Real-Time Collision Detection 5.1.5
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) { _q[0] = ax; _q[1] = ay; _q[2] = az; _feat = 1; return; }
    const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) { _q[0] = bx; _q[1] = by; _q[2] = bz; _feat = 2; return; }
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); _q[0] = ax + abx * v; _q[1] = ay + aby * v; _q[2] = az + abz * v; _feat = 4; return; }
    const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) { _q[0] = cx; _q[1] = cy; _q[2] = cz; _feat = 3; return; }
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); _q[0] = ax + acx * w; _q[1] = ay + acy * w; _q[2] = az + acz * w; _feat = 5; return; }
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); _q[0] = bx + (cx - bx) * w; _q[1] = by + (cy - by) * w; _q[2] = bz + (cz - bz) * w; _feat = 6; return; }
    const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; _q[0] = ax + abx * v + acx * w; _q[1] = ay + aby * v + acy * w; _q[2] = az + abz * v + acz * w; _feat = 0;
  }
  const faceN = (W, f, out) => { const X = W.x, I = W.tris.idx, a = I[f * 3], b = I[f * 3 + 1], c = I[f * 3 + 2];
    const e1x = X[b * 3] - X[a * 3], e1y = X[b * 3 + 1] - X[a * 3 + 1], e1z = X[b * 3 + 2] - X[a * 3 + 2], e2x = X[c * 3] - X[a * 3], e2y = X[c * 3 + 1] - X[a * 3 + 1], e2z = X[c * 3 + 2] - X[a * 3 + 2];
    out[0] = e1y * e2z - e1z * e2y; out[1] = e1z * e2x - e1x * e2z; out[2] = e1x * e2y - e1y * e2x; const l = Math.hypot(out[0], out[1], out[2]); if (l < 1e-12) return 0; out[0] /= l; out[1] /= l; out[2] /= l; return l; };
  const _fn = [0, 0, 0], _pn = [0, 0, 0];
  /* the mesh winding is consistent; which way it faces (into the cavity or out) is settled once per wall by a vote */
  function windingFlip(W, centre) {
    let vote = 0; const I = W.tris.idx, X = W.x;
    for (let f = 0; f < I.length / 3; f += 7) { if (!faceN(W, f, _fn)) continue; const a = I[f * 3], c = centre(a); vote += Math.sign((c[0] - X[a * 3]) * _fn[0] + (c[1] - X[a * 3 + 1]) * _fn[1] + (c[2] - X[a * 3 + 2]) * _fn[2]); }
    return vote >= 0 ? 1 : -1;
  }
  /* signed distance from p to the wall (+ inside, toward the cavity): the closest point on the triangles round the given vertices,
     signed with the angle-weighted pseudo-normal of the feature it lies on (face, edge or vertex), so concave creases and steps sign right */
  function triSD(W, ks, x, y, z) {
    const T = W.tris, X = W.x, I = T.idx; let bd = 1e9, bf = -1, bfeat = 0, qx = 0, qy = 0, qz = 0;
    for (const k0 of ks) { const k = T.canon[k0]; for (let q = T.start[k]; q < T.start[k + 1]; q++) {
      const f = T.list[q], a = I[f * 3], b = I[f * 3 + 1], c = I[f * 3 + 2]; if (W.hq && W.hq[f >> 1]) continue;
      closestOnTri(x, y, z, X[a * 3], X[a * 3 + 1], X[a * 3 + 2], X[b * 3], X[b * 3 + 1], X[b * 3 + 2], X[c * 3], X[c * 3 + 1], X[c * 3 + 2]);
      const d = Math.hypot(x - _q[0], y - _q[1], z - _q[2]); if (d < bd) { bd = d; bf = f; bfeat = _feat; qx = _q[0]; qy = _q[1]; qz = _q[2]; }
    } }
    if (bf < 0) return 1e9;
    _pn[0] = _pn[1] = _pn[2] = 0;
    const fa = I[bf * 3], fb = I[bf * 3 + 1], fc = I[bf * 3 + 2];
    if (bfeat === 0) { faceN(W, bf, _pn); }
    else if (bfeat >= 4) {                                                   // edge: the faces on both sides of it
      const u = bfeat === 4 ? fa : bfeat === 5 ? fa : fb, v = bfeat === 4 ? fb : fc;
      for (let q = T.start[u]; q < T.start[u + 1]; q++) { const f = T.list[q]; if (W.hq && W.hq[f >> 1]) continue; if (I[f * 3] !== v && I[f * 3 + 1] !== v && I[f * 3 + 2] !== v) continue; if (faceN(W, f, _fn)) { _pn[0] += _fn[0]; _pn[1] += _fn[1]; _pn[2] += _fn[2]; } }
    } else {                                                                 // vertex: every face round it, weighted by its angle there
      const u = bfeat === 1 ? fa : bfeat === 2 ? fb : fc;
      for (let q = T.start[u]; q < T.start[u + 1]; q++) { const f = T.list[q]; if (W.hq && W.hq[f >> 1]) continue; if (!faceN(W, f, _fn)) continue;
        const o = [I[f * 3], I[f * 3 + 1], I[f * 3 + 2]].filter((w) => w !== u); if (o.length !== 2) continue;
        const ax = X[o[0] * 3] - X[u * 3], ay = X[o[0] * 3 + 1] - X[u * 3 + 1], az = X[o[0] * 3 + 2] - X[u * 3 + 2], bx = X[o[1] * 3] - X[u * 3], by = X[o[1] * 3 + 1] - X[u * 3 + 1], bz = X[o[1] * 3 + 2] - X[u * 3 + 2];
        const ang = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by + az * bz) / ((Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz)) || 1))));
        _pn[0] += ang * _fn[0]; _pn[1] += ang * _fn[1]; _pn[2] += ang * _fn[2]; }
    }
    const side = ((x - qx) * _pn[0] + (y - qy) * _pn[1] + (z - qz) * _pn[2]) * W.flip;
    return side >= 0 ? bd : -bd;
  }
  function nearestK(W, x, y, z, K) {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL), best = [], bd = [];
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) {
      const l = W.grid.get((cx + dx + 512) * 1048576 + (cy + dy + 512) * 1024 + (cz + dz + 512)); if (!l) continue;
      for (const i of l) { const ex = W.x[i * 3] - x, ey = W.x[i * 3 + 1] - y, ez = W.x[i * 3 + 2] - z, d2 = ex * ex + ey * ey + ez * ez;
        if (best.length < K || d2 < bd[best.length - 1]) { let j = Math.min(best.length, K - 1); while (j > 0 && bd[j - 1] > d2) { bd[j] = bd[j - 1]; best[j] = best[j - 1]; j--; } bd[j] = d2; best[j] = i; if (best.length > K) { best.length = K; bd.length = K; } } } }
    return best;
  }
  function nearest(W, x, y, z) {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL); let best = -1, bd = 1e9;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) {
      const l = W.grid.get((cx + dx + 512) * 1048576 + (cy + dy + 512) * 1024 + (cz + dz + 512)); if (!l) continue;
      for (const i of l) { const ex = W.x[i * 3] - x, ey = W.x[i * 3 + 1] - y, ez = W.x[i * 3 + 2] - z, d2 = ex * ex + ey * ey + ez * ez; if (d2 < bd) { bd = d2; best = i; } } }
    return best;
  }
  // round 10: with "Walls: GPU" live the gullet is the GPU wall read back each step (dbg.gpuWall.read(): its solved grid, a mesh to cast at)
  const GPUW = window.__st.dbg.gpuWall, gulSrc = () => { if (GPUW && GPUW.GPW.live) { const r = GPUW.read(); if (r) return { mesh: r.mesh, geometry: r.geometry, userData: r.userData, visible: true, SEG: GPUW.GPW.RG - 1, RAD: GPUW.GPW.CG - 1 }; }
    return { mesh: G.gullet, geometry: G.gullet.geometry, userData: G.gullet.userData, visible: G.gullet.visible, SEG: G.GUL_SEG, RAD: G.GUL_RAD }; };
  let GUL = gulSrc();
  let curve = GUL.userData.centers; const rc = new THREE.Raycaster(), _o = new V(), _p = new V(), JIT = [new V(0, 0, 0), new V(0.013, 0.007, -0.004), new V(-0.006, 0.011, 0.009)];
  /* parity: from a point surely inside the cavity (the gullet's centre line, the chamber's centre, the funnel's axis), an odd number of
     wall crossings on the way to p puts p outside */
  function insideOther(W, x, y, z) {                                     // inside W's own stretch of the passage
    if (W.name === 'sleeve') return false;                              // (the sleeve excuses nothing: it lies inside the others)
    if (W.name === 'funnel') { if (y < -3.5 || y > 0) return false; }
    else if (W.name === 'gullet') { let bi = 0, bd = 1e9; curve.forEach((c, i) => { const d = (c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2; if (d < bd) { bd = d; bi = i; } }); if (bi === 0) return false;
      if (bi === curve.length - 1) {   // round 11: past the gullet's end, in the cardia's neck passage (within 0.4 m along its end tangent and the end ring's radius + 2 cm): inside
        const c = curve[bi], c2 = curve[bi - 1], tl = c.distanceTo(c2) || 1, tx = (c.x - c2.x) / tl, ty = (c.y - c2.y) / tl, tz = (c.z - c2.z) / tl, al = (x - c.x) * tx + (y - c.y) * ty + (z - c.z) * tz;
        if (!(al >= -0.01 && al < 0.4)) return false;
        let Re = 0; for (let k = 0; k < W.ring.length; k++) if (W.ring[k] === bi) Re = Math.max(Re, Math.hypot(W.x[k * 3] - c.x, W.x[k * 3 + 1] - c.y, W.x[k * 3 + 2] - c.z));
        return Math.hypot(x - c.x - al * tx, y - c.y - al * ty, z - c.z - al * tz) < Re + 0.02; } }
    else if (!(y < G.STO.y + 0.95 || Math.hypot(x - G.STO.x, z - G.STO.z) < 0.42)) return false;
    return !outside(W, x, y, z);
  }
  function outside(W, x, y, z) {
    _p.set(x, y, z); outside.depth = 1e9;
    if (W.name === 'stomach') _o.copy(G.STO);
    else if (W.name === 'funnel') _o.set(G.pitGroup.position.x, y, G.pitGroup.position.z);
    else if (W.name === 'sleeve') { const F = window.__st.dbg.gut.slv.SLV.F; let bd = 1e9; for (let f = 0; f < F.length; f += 12) { const d = (F[f] - x) ** 2 + (F[f + 1] - y) ** 2 + (F[f + 2] - z) ** 2; if (d < bd) { bd = d; _o.set(F[f], F[f + 1], F[f + 2]); } } }
    else { let bd = 1e9, bi = 0; curve.forEach((c, i) => { const d = c.distanceToSquared(_p); if (d < bd) { bd = d; bi = i; _o.copy(c); } });
      // round 11: where the coil's other run passes her (its centre line nearer than her own run's, >1.6 m along the tube from herM), a
      // point of her reaching out lies in BOTH runs' cavities: parity from the other run's centre crosses her own run's bulge round it.
      // From the nearest point on her own bones instead (her proxy capsules' axes, as for a sleeve ring)
      const PU = window.__st.dbg.pump, otherRun = W.name === 'gullet' && Math.abs(bi / (curve.length - 1) * PU.GUL_LEN - PU.herM(window.__st.t)) > 1.6;
      if (otherRun && C.sd && C.sd(x, y, z) < 0) { const BP = C.get().BP; let bb = 1e9;
        for (let i = 0; i < BP.r.length; i++) { const o = i * 3, ax = BP.a[o], ay = BP.a[o + 1], az = BP.a[o + 2], ex = BP.b[o] - ax, ey = BP.b[o + 1] - ay, ez = BP.b[o + 2] - az, l2 = ex * ex + ey * ey + ez * ez || 1e-9;
          const h = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / l2)), qx = ax + ex * h, qy = ay + ey * h, qz = az + ez * h, d = Math.hypot(x - qx, y - qy, z - qz) - BP.r[i];
          if (d < bb) { bb = d; _o.set(qx, qy, qz); } } }
      else if (W.cOut && W.cOut[bi]) { const BP = C.get().BP; let bb = 1e9;   // (a ring the sleeve laid: from the nearest point on her own bones - her proxy capsules' axes, inside her: the tube's centre line can lie
        for (let i = 0; i < BP.r.length; i++) { const o = i * 3, ax = BP.a[o], ay = BP.a[o + 1], az = BP.a[o + 2], ex = BP.b[o] - ax, ey = BP.b[o + 1] - ay, ez = BP.b[o + 2] - az, l2 = ex * ex + ey * ey + ez * ez || 1e-9;   //  outside the tight skin, and the sleeve's axis outside her folded legs)
          const h = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / l2)), qx = ax + ex * h, qy = ay + ey * h, qz = az + ez * h, d = Math.hypot(x - qx, y - qy, z - qz) - BP.r[i];
          if (d < bb) { bb = d; _o.set(qx, qy, qz); } } } }
    const side = W.mesh.material.side; W.mesh.material.side = THREE.DoubleSide; let votes = 0;
    for (const j of JIT) {                                                 // three slightly different origins, majority: a ray through an edge counts twice
      const o = _o.clone().add(j), L = _p.distanceTo(o); if (L < 1e-6) continue;
      rc.set(o, _p.clone().sub(o).normalize()); rc.far = L; const hits = rc.intersectObject(W.mesh, false);
      if (hits.length % 2 === 1) { votes++; outside.depth = Math.min(outside.depth, L - hits[hits.length - 1].distance); }   // how far past the last crossing
    }
    W.mesh.material.side = side;
    return votes >= 2;
  }
  const _inv = new THREE.Matrix4(), _l = new V();
  window.__measure = (tt) => {
    const t0 = performance.now(); C.step(tt); const ms = performance.now() - t0;
    const r = { t: tt, min: 1e9, wall: null, part: null, nOut: 0, walls: {}, lobe: 1e9, lobePart: null, ms, cpu: C.cpu ? C.cpu() : null };
    if (!G.char.visible) return r;
    const walls = [];
    if (G.funnel.visible && G.pitGroup.visible && tt < ((window.__st.dbg.T && window.__st.dbg.T.T_GULP) ? window.__st.dbg.T.T_GULP + 1.85 : 22.0)) walls.push(wallGrid('funnel'));
    GUL = gulSrc(); curve = GUL.userData.centers;
    if (GUL.visible) walls.push(wallGrid('gullet'));
    if (G.stomach.visible) walls.push(wallGrid('stomach'));
    const SLm = window.__st.dbg.gut.slv.slvMesh; if (SLm.visible) walls.push(wallGrid('sleeve'));
    const BV = bodyVerts(), { P, N } = BV;
    for (const W of walls) { r.walls[W.name] = { min: 1e9, part: null }; const m = W.name === 'gullet' ? GUL.mesh : W.name === 'stomach' ? G.stomach : W.name === 'sleeve' ? window.__st.dbg.gut.slv.slvMesh : G.funnel; m.geometry.computeBoundingSphere(); W.mesh = m; }
    const cand = walls.map(() => []);
    for (let i = 0; i < P.length / 3; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      walls.forEach((W, wi) => {
        const k = nearest(W, x, y, z); if (k < 0) return;
        const vx = W.x[k * 3], vy = W.x[k * 3 + 1], vz = W.x[k * 3 + 2];
        if (W.name === 'gullet') {                                   // past either open end of the tube: not this wall's business
          const ring = W.ring[k];
          if (ring <= 1 || ring >= GUL.SEG - 1) { const e = ring <= 1 ? 0 : curve.length - 1, e2 = ring <= 1 ? 1 : curve.length - 2, c = curve[e], c2 = curve[e2];
            const tx = c.x - c2.x, ty = c.y - c2.y, tz = c.z - c2.z; if ((x - c.x) * tx + (y - c.y) * ty + (z - c.z) * tz > -0.01) return; }
          // (round 18, sph18: deep in the stomach (within 0.6 m of its centre) she is not in the tube: under slam she hangs under the cardia's
          //  mouth before T_FALL, below its end plane (the tube arrives nearly level), and her knees read as 0.1-0.17 m "outside" the gullet)
          const SC = window.__st.dbg.STO; if (Math.hypot(x - SC.x, y - SC.y, z - SC.z) < 0.6) return;
        }
        if (W.name === 'funnel' && y < -3.5) return;                 // its open bottom rim: the gullet's business
        if (W.name === 'funnel' && y > -0.02 && Math.hypot(x - G.pitGroup.position.x, z - G.pitGroup.position.z) > 1.55) return;   // on the lip / the ground past the rim (her hands gripping it): clip_all's pitEdge, not the wall below (they read as 0.1-0.3 m "outside")
        let d = (x - vx) * W.n[k * 3] + (y - vy) * W.n[k * 3 + 1] + (z - vz) * W.n[k * 3 + 2];
        if (d < 0.06) d = triSD(W, nearestK(W, x, y, z, 12), x, y, z);  // near or past the wall: measure against its triangles
        const q = r.walls[W.name]; if (d >= 0 && d < q.min) { q.min = d; q.part = N[i]; }
        if (d < 0) cand[wi].push([d, i]);
      });
    }
    // candidates that look outside: worst first, confirmed by ray parity from inside the cavity (the sign of a closest point can lie in a
    // fold) and excused when inside the next stretch of the passage (the throat, the cardia). Up to 150 checked per wall per step.
    const outSet = new Set();
    walls.forEach((W, wi) => {
      const L = cand[wi].sort((u, v) => u[0] - v[0]); let checked = 0, conf = 0;
      for (let [d, i] of L) {
        if (checked++ >= 150) break;
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
        if (!outside(W, x, y, z)) continue;
        const dd = Math.max(d, -outside.depth);                         // no deeper than the distance back to where its ray crossed the wall
        if (W.name !== 'sleeve' && walls.some((W2) => W2 !== W && insideOther(W2, x, y, z))) continue;
        if (dd >= -1e-4) continue;
        d = dd; conf++; outSet.add(i);
        const q = r.walls[W.name]; if (d < q.min) { q.min = d; q.part = N[i]; }
        if (d < r.min) { r.min = d; r.wall = W.name; r.part = N[i]; r.dbg = { p: [x, y, z], bodySD: C.sd ? C.sd(x, y, z) : null }; if (BV.P0) { r.dbg.p0 = BV.P0.slice(i * 3, i * 3 + 3); r.dbg.sdP0 = C.sd(BV.P0[i * 3], BV.P0[i * 3 + 1], BV.P0[i * 3 + 2]); }
          if (W.name === 'sleeve') { const S = window.__st.dbg.gut.slv, k = nearest(W, x, y, z), NC = S.SLV.R.length / S.SLV.W.length, rr = Math.floor(k / NC), jj = k % NC, F = S.SLV.F, f = rr * 12;   // (where on the sleeve: its row, presence, the row's place along her)
            r.dbg.slv = { row: rr, col: jj, rows: S.SLV.W.length, W: +S.SLV.W[rr].toFixed(3), s: +(S.SLV.s0 + rr * S.SLV.ds).toFixed(3), smin: +S.SLV_SM.smin.toFixed(3), smax: +S.SLV_SM.smax.toFixed(3), RA: +S.SLV.RA[k].toFixed(4), R: +S.SLV.R[k].toFixed(4), H2: +S.SLV.H2[rr * (NC - 1) + (jj % (NC - 1))].toFixed(4), HR: +S.SLV.HR[rr * (NC - 1) + (jj % (NC - 1))].toFixed(4), rad: +Math.hypot(x - F[f], y - F[f + 1], z - F[f + 2]).toFixed(4), dist: +Math.hypot(W.x[k * 3] - x, W.x[k * 3 + 1] - y, W.x[k * 3 + 2] - z).toFixed(4) }; }
          if (W.name === 'gullet' && window.__st.dbg.gut.slv.GK && !(GPUW && GPUW.GPW.live)) { const S = window.__st.dbg.gut.slv, k = nearest(W, x, y, z), cols = GUL.RAD + 1, ri = Math.floor(k / cols), cj = k % cols, GK = S.GK;   // (where the gullet wall is: the sleeve's skin bookkeeping round it)
            const wsd = (v) => +S.bodySD(W.x[v * 3], W.x[v * 3 + 1], W.x[v * 3 + 2]).toFixed(4);
            r.dbg.gul = { ring: ri, col: cj, skip: S.SLV_SKIP[ri], ok: GK.ok[ri], full: GK.full[ri], pw: GK.pw[k], sv: +GK.sv[k].toFixed(3), sd: wsd(k), nb: [k - cols, k + cols, k - 1, k + 1].filter((v) => v >= 0 && v < W.x.length / 3).map((v) => [Math.floor(v / cols), v % cols, GK.pw[v], +GK.sv[v].toFixed(3), wsd(v)]), dist: +Math.hypot(W.x[k * 3] - x, W.x[k * 3 + 1] - y, W.x[k * 3 + 2] - z).toFixed(4), cOut: W.cOut ? [...W.cOut].map((v, i) => v ? i : -1).filter((i) => i >= 0) : null, depth: outside.depth }; } }
      }
      r.walls[W.name].cand = L.length; r.walls[W.name].conf = conf;
    });
    r.nOut = outSet.size;
    for (const W of walls) if (r.walls[W.name].min < r.min) { r.min = r.walls[W.name].min; r.wall = W.name; r.part = r.walls[W.name].part; }
    // the two sphincters: her vertices inside a lobe (a scaled sphere): depth ~ (1 - |local|) * smallest semi-axis
    for (const ring of [G.throatRing, G.cardiaRing]) { if (!ring.visible) continue;
      for (const m of ring.children) { m.updateMatrixWorld(true); _inv.copy(m.matrixWorld).invert(); const smin = Math.min(m.scale.x, m.scale.y, m.scale.z) * 0.9;
        const c = new V().setFromMatrixPosition(m.matrixWorld), R0 = Math.max(m.scale.x, m.scale.y, m.scale.z) * 1.15;
        for (let i = 0; i < P.length / 3; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(x - c.x) > R0 || Math.abs(y - c.y) > R0 || Math.abs(z - c.z) > R0) continue;
          _l.set(x, y, z).applyMatrix4(_inv); const L = _l.length(); if (L < 0.9) { const d = -(0.9 - L) * smin; if (d < r.lobe) { r.lobe = d; r.lobePart = N[i]; } } } } }
    // the stomach's tentacles (12c): every ring that is drawn, and the point midway to the next, as a sphere of the tube's radius there:
    // against her body proxy (signed distance to the capsules) and against the stomach wall's triangles (the first rings at the root
    // come out of the wall and are let off that). + clear, - through.
    if (window.__tent && C.sd) {
      const S = window.__tent.samples(), W = walls.find((w) => w.name === 'stomach'), keys = window.__tent.tents.map((q) => q.key);
      const T = r.tent = { n: S.length / 6, body: 1e9, bodyBy: null, wall: 1e9, wallBy: null, nan: 0, ms: window.__tent.stats.ms };
      C.proxy();
      for (let i = 0; i < S.length; i += 6) {
        const x = S[i], y = S[i + 1], z = S[i + 2], rad = S[i + 3], fl = S[i + 4];
        if (!isFinite(x + y + z + rad)) { T.nan++; continue; }
        const db = C.sd(x, y, z) - rad; if (db < T.body) { T.body = db; T.bodyBy = keys[S[i + 5]] + (fl & 2 ? ' (coil)' : ''); }
        if (!W || (fl & 1)) continue;
        const ks = nearestK(W, x, y, z, 12); if (!ks.length) continue;         // nothing of the wall within 0.2 m
        let dw = triSD(W, ks, x, y, z); if (dw > 0.2) continue;
        if (dw < rad) { const out = outside(W, x, y, z); dw = out ? -Math.abs(dw) : Math.abs(dw); }   // near or past it: the sign from ray parity (a closest point's sign can lie in a fold)
        dw -= rad; if (dw < T.wall) { T.wall = dw; T.wallBy = keys[S[i + 5]]; T.wallAt = { i: i / 6, p: [x, y, z].map((v) => +v.toFixed(3)), rad: +rad.toFixed(3), fl }; }
      }
    }
    return r;
  };
})()`;
