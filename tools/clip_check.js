#!/usr/bin/env node
/* Clip check for the swallow (Act IV): steps scene time through the gut and measures, per step, how far any vertex of her
   (skinned body, clothes, boots, ears, hair, tail) lies outside the flesh walls around her: the funnel at the bottom of the maw,
   the gullet and the stomach. Signed distance is taken against the nearest wall vertex's inward normal (+ inside, − poking out),
   so a wall that passes through her shows up as her vertices on its far side.
   usage: node tools/clip_check.js --html build.html [--t0 19.3] [--t1 34] [--dt 0.05] [--json out.json] [--quiet]
   exit code 1 if anything pokes out deeper than --tol (default 0.001 m). */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', t0: '19.3', t1: '34', dt: '0.05', json: null, tol: '0.001', quiet: false };
for (let i = 0; i < a.length; i++) { if (a[i] === '--quiet') opt.quiet = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__st.start('director'); window.__st.play(false); });
  await p.evaluate(MEASURE_SRC);
  if (opt.at) {                                                             // --at "t1,t2": dump those steps in full (pre-rolls 0.5 s so the springs are warm)
    for (const x of opt.at.split(',').map(Number)) { await p.evaluate((x) => { for (let k = 10; k > 0; k--) window.__clip.step(+(x - k * 0.05).toFixed(3)); }, x); console.log(JSON.stringify(await p.evaluate((x) => window.__measure(x), x))); }
    await b.close(); return;
  }
  const t0 = +opt.t0, t1 = +opt.t1, dt = +opt.dt, rows = [];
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
  console.log(`\nsteps ${rows.length}, steps with penetration > ${tol * 1000} mm: ${nBad}`);
  console.log(`worst: ${(worst.d * 1000).toFixed(1)} mm at t=${worst.t} (${worst.wall}, ${worst.part})`);
  for (const [w, q] of Object.entries(per)) console.log(`  ${w.padEnd(8)} worst ${(q.min * 1000).toFixed(1)} mm at t=${q.t} (${q.part}), bad steps ${q.steps}`);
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
    return { P, N };
  }
  // wall: world positions + inward normals in a hash grid
  const CELL = 0.1, key = (x, y, z) => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 512) * 1024 + (Math.floor(z / CELL) + 512);
  function wallGrid(name) {
    const W = { name, x: [], n: [], ring: [], grid: new Map() };
    const add = (x, y, z, nx, ny, nz, ring) => { const i = W.x.length / 3; W.x.push(x, y, z); W.n.push(nx, ny, nz); W.ring.push(ring); const k = key(x, y, z); let l = W.grid.get(k); if (!l) W.grid.set(k, l = []); l.push(i); };
    if (name === 'gullet') {
      const g = G.gullet, a = g.geometry.attributes.position.array, n = g.geometry.attributes.normal.array, Cs = g.userData.centers;
      for (let i = 0; i <= G.GUL_SEG; i++) for (let j = 0; j <= G.GUL_RAD; j++) { const vi = i * (G.GUL_RAD + 1) + j, o = vi * 3, c = Cs[i];
        let nx = n[o], ny = n[o + 1], nz = n[o + 2]; if ((c.x - a[o]) * nx + (c.y - a[o + 1]) * ny + (c.z - a[o + 2]) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        add(a[o], a[o + 1], a[o + 2], nx, ny, nz, i); }
    } else if (name === 'stomach') {
      const s = G.stomach, a = s.geometry.attributes.position.array, n = s.geometry.attributes.normal.array, sc = s.scale, c = s.position;
      for (let i = 0; i < a.length / 3; i++) { const o = i * 3, x = c.x + a[o] * sc.x, y = c.y + a[o + 1] * sc.y, z = c.z + a[o + 2] * sc.z;
        let nx = n[o] / sc.x, ny = n[o + 1] / sc.y, nz = n[o + 2] / sc.z; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        if ((c.x - x) * nx + (c.y - y) * ny + (c.z - z) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        add(x, y, z, nx, ny, nz, 0); }
    } else if (name === 'funnel') {
      const f = G.funnel, a = f.geometry.attributes.position.array, n = f.geometry.attributes.normal.array, gp = G.pitGroup.position;
      for (let i = 0; i < a.length / 3; i++) { const o = i * 3, x = gp.x + a[o], y = gp.y + a[o + 1], z = gp.z + a[o + 2];
        let nx = n[o], ny = n[o + 1], nz = n[o + 2]; if (-a[o] * nx - a[o + 2] * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        add(x, y, z, nx, ny, nz, 0); }
    }
    return W;
  }
  function nearest(W, x, y, z) {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL); let best = -1, bd = 1e9;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) {
      const l = W.grid.get((cx + dx + 512) * 1048576 + (cy + dy + 512) * 1024 + (cz + dz + 512)); if (!l) continue;
      for (const i of l) { const ex = W.x[i * 3] - x, ey = W.x[i * 3 + 1] - y, ez = W.x[i * 3 + 2] - z, d2 = ex * ex + ey * ey + ez * ez; if (d2 < bd) { bd = d2; best = i; } } }
    return best;
  }
  const curve = G.gullet.userData.centers;
  window.__measure = (tt) => {
    C.step(tt);
    const r = { t: tt, min: 1e9, wall: null, part: null, nOut: 0, walls: {}, lobe: 1e9 };
    if (!G.char.visible) return r;
    const walls = [];
    if (G.funnel.visible && G.pitGroup.visible && tt < 22.0) walls.push(wallGrid('funnel'));
    if (G.gullet.visible) walls.push(wallGrid('gullet'));
    if (G.stomach.visible) walls.push(wallGrid('stomach'));
    const { P, N } = bodyVerts();
    for (const W of walls) r.walls[W.name] = { min: 1e9, part: null };
    for (let i = 0; i < P.length / 3; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let out = false;
      for (const W of walls) {
        const k = nearest(W, x, y, z); if (k < 0) continue;
        const vx = W.x[k * 3], vy = W.x[k * 3 + 1], vz = W.x[k * 3 + 2], nx = W.n[k * 3], ny = W.n[k * 3 + 1], nz = W.n[k * 3 + 2];
        if (W.name === 'gullet') {                                   // past either open end of the tube: not this wall's business
          const ring = W.ring[k];
          if (ring <= 1 || ring >= G.GUL_SEG - 1) { const e = ring <= 1 ? 0 : curve.length - 1, e2 = ring <= 1 ? 1 : curve.length - 2, c = curve[e], c2 = curve[e2];
            const tx = c.x - c2.x, ty = c.y - c2.y, tz = c.z - c2.z; if ((x - c.x) * tx + (y - c.y) * ty + (z - c.z) * tz > -0.01) continue; }
        }
        if (W.name === 'funnel' && y < -3.6) continue;
        const d = (x - vx) * nx + (y - vy) * ny + (z - vz) * nz;
        const q = r.walls[W.name]; if (d < q.min) { q.min = d; q.part = N[i]; }
        if (d < r.min) { r.min = d; r.wall = W.name; r.part = N[i]; r.dbg = [x, y, z, vx, vy, vz, nx, ny, nz]; }
        if (d < 0) out = true;
      }
      if (out) r.nOut++;
    }
    return r;
  };
})()`;
