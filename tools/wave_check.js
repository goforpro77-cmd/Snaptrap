#!/usr/bin/env node
/* Wave check: how sharp the drawn gut wall is, EVERY frame, as playback steps it.
   Scene time advances exactly as play does: t += (1 / fps) * speed * slowAt(t) per frame (hit-stops and slow-motion included), each
   frame one whole window.__st.stepTo (so every soft body steps as in play, with play's dt). Per frame, over every drawn wall (the gullet,
   both sphincter collars, the stomach, the contact sleeve when it shows), welded across seams:
     dih    the largest angle between the normals of two faces sharing an edge (deg; 0 = flat), with where it is
     lapN   the largest normal component of the discrete Laplacian |(mean of its neighbours - v) . n| (mm): a crest / crease's height
     kap    that over the squared mean edge length round the vertex (1/m): the discrete curvature
     acc    the largest vertex acceleration as seen (second difference of its drawn position over the DISPLAY frame time 1/fps, m/s^2;
            a hit-stop's tiny scene dt does not inflate it)
   Faces with no area to show a crease (< 0.2 cm^2, or slivers: 2 area / longest edge^2 < 0.03, e.g. the stomach's pole, the neck's
   rows sewn onto one ring) are left out of the dihedral.
   'thrA' / 'carA' (round 17b, pleat-aware): the purse-string rims redrawn each frame with their pleats at 0 and measured again: the
   ACCIDENTAL crease (what is not the deliberate pleats); 'edge p99' is the 99th-percentile edge angle within a frame.
   'stoB' is the stomach without its neck (the rows drawn up onto the gullet's mouth, lat > 0.85).
   Each with its place: the mesh, and on the gullet the metres down the tube (s), where that is from her hips (rel = s - herM: + ahead of
   her, - behind), the ring row and bearing (deg); on the stomach the row (latitude) and column; and how far from her (bodySD, m).
   Prints the per-frame series' summary (max, p99, p95 of each per-frame max), the worst N frames and, per window, the frames over a
   threshold; --json writes the whole series.
   Optional contact sheets (--sheets DIR): every 2nd frame at 60 fps (30 fps sheets) is shot from each --views (cine: the directed camera;
   follow: "Follow her"; out: a fixed lens outside the tube / chamber tracking her along it) and tiled 6 x N (--per frames per sheet).
   usage: node tools/wave_check.js --html snaptrap.html [--models ps1] [--fps 60] [--speed 1] [--t0 20.15] [--t1 49.4] [--cam cine|follow]
          [--top 25] [--thr 100] [--json out.json] [--near 0.06] [--walls gpu|cpu]
          node tools/wave_check.js --html snaptrap.html --sheets DIR [--views cine,follow,out] [--t0 ..] [--t1 ..] [--per 30] [--w 240] [--h 150] [--style color] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, fps: '60', speed: '1', t0: '20.15', t1: '49.4', cam: 'cine', top: '25', thr: '100', json: null, near: '0.06', sheets: null, views: 'cine,follow,out', per: '30', w: '240', h: '150', pre: '1.0' };
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); opt[k] = a[++i]; }
const PAGE = `(() => {
  const D = window.__st.dbg, T = D.T, P = D.pump, GUL_LEN = P.GUL_LEN, sd = D.bodySD;
  // round 10: with "Walls: GPU" live, the gullet is the GPU wall read back (dbg.gpuWall.read(): its solved grid as a mesh-like object)
  const GPUW = { visible: true, parent: true, geometry: null, matrixWorld: new D.THREE.Matrix4(), updateMatrixWorld() {} };
  const gulM = () => { const G = D.gpuWall; if (G && G.GPW.live) { const r = G.read(); if (r) { GPUW.geometry = r.geometry; return GPUW; } } return D.gullet; };
  const list = () => { const L = [['gul', gulM()], ['sto', D.stomach]]; const S = window.__sph; if (S && S.thr.collar) L.push(...['thr', 'car'].map((k) => [k, S[k].collar.ps ? S[k].collar.ps.mesh : S[k].collar.bulb ? S[k].collar.bulb.mesh : S[k].collar.mesh]));   // (round 17: the purse-string where it is drawn)   // (round 8: the bulbs where they are drawn)
    const sl = D.gut.slv && D.gut.slv.slvMesh; if (sl && sl.isMesh) L.push(['slv', sl]); const sh = D.gut.slv && D.gut.slv.slvShell; if (sh && sh.isMesh) L.push(['shl', sh]); return L; };   // (shl: the sleeve's outer side; the gullet's quads under it are degenerate, so no area: left out)
  const topo = new Map(), hist = new Map();
  function world(mesh, out) { mesh.updateMatrixWorld(true); const A = mesh.geometry.attributes.position.array, M = mesh.matrixWorld.elements; if (!out || out.length !== A.length) out = new Float32Array(A.length);
    for (let i = 0; i < A.length; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2]; out[i] = M[0] * x + M[4] * y + M[8] * z + M[12]; out[i + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; out[i + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]; } return out; }
  // welded topology (seams and poles are separate vertices at one place): built once per mesh from where its vertices are the first time
  function tp(mesh, W) { let r = topo.get(mesh); if (r) return r;
    const n = W.length / 3, wid = new Int32Array(n), key = new Map(); let nw = 0;
    for (let v = 0; v < n; v++) { const k = Math.round(W[v * 3] * 1e5) + ',' + Math.round(W[v * 3 + 1] * 1e5) + ',' + Math.round(W[v * 3 + 2] * 1e5); let q = key.get(k); if (q === undefined) { q = nw++; key.set(k, q); } wid[v] = q; }
    const rep = new Int32Array(nw).fill(-1); for (let v = 0; v < n; v++) if (rep[wid[v]] < 0) rep[wid[v]] = v;
    const SLq = D.gut.slv, GH = mesh === D.gullet && SLq && SLq.SLV_GH, SI = SLq && SLq.slvSI0 && (mesh === SLq.slvMesh || mesh === SLq.slvShell) && SLq.slvSI0(), I = GH && GH.I0 || SI || mesh.geometry.index.array, E = new Map(), N = Array.from({ length: nw }, () => new Set());   // (the gullet: its whole index; 12a1 makes the quads the sleeve covers degenerate)
    for (let f = 0; f < I.length; f += 3) { const w = [wid[I[f]], wid[I[f + 1]], wid[I[f + 2]]]; if (w[0] === w[1] || w[1] === w[2] || w[0] === w[2]) continue;
      for (let e = 0; e < 3; e++) { const p = w[e], q = w[(e + 1) % 3]; N[p].add(q); N[q].add(p); const k = p < q ? p * 1e7 + q : q * 1e7 + p; let x = E.get(k); if (!x) E.set(k, x = [p, q]); x.push(f / 3); } }
    const EF = []; for (const x of E.values()) if (x.length === 4) EF.push(x);
    const NB = N.map((s) => Int32Array.from(s));
    r = { wid, rep, nw, EF: Int32Array.from(EF.flat()), NB, FN: new Float32Array(I.length), FA: new Float32Array(I.length / 3), FQ: new Float32Array(I.length / 3), VN: new Float32Array(nw * 3) }; topo.set(mesh, r); return r; }
  // where a vertex is: [s down the tube, rel to her, row, bearing deg] on the gullet; [row, col] elsewhere
  function where(name, mesh, v, W, t) {
    const o = v * 3, d = sd(W[o], W[o + 1], W[o + 2]), cam = D.cam.position, dc = Math.hypot(W[o] - cam.x, W[o + 1] - cam.y, W[o + 2] - cam.z);
    if (name === 'gul') { const gp = mesh === GPUW, cols = gp ? D.gpuWall.GPW.CG : D.gut.gulWall.cols, r = Math.floor(v / cols), c = v - r * cols, s = r / ((gp ? D.gpuWall.GPW.RG : D.gut.gulWall.rows) - 1) * GUL_LEN; return { s: +s.toFixed(2), rel: +(s - P.herM(t)).toFixed(2), row: r, deg: Math.round(c / (cols - 1) * 360), her: +d.toFixed(3), lens: +dc.toFixed(2) }; }
    if (name === 'sto') { const cols = D.gut.stoWall.cols, r = Math.floor(v / cols), c = v - r * cols; return { row: r, col: c, her: +d.toFixed(3), lens: +dc.toFixed(2), y: +(W[o + 1] - D.STO.y).toFixed(2) }; }
    return { v, her: +d.toFixed(3), lens: +dc.toFixed(2) };
  }
  window.__wc = { reset() { hist.clear(); }, at(dt, near, rdt) {
    const t = window.__st.t, out = { t: +t.toFixed(4), dt: +dt.toFixed(5), m: +P.herM(t).toFixed(3), w: {} };
    for (const [name, mesh] of list()) {
      if (!mesh.visible || (name !== 'slv' && !mesh.parent)) { hist.delete(name); continue; }
      if (name === 'gul' && !(t > T.T_GULP - 0.7 && t < T.T_FALL + 0.6)) { hist.delete(name); continue; }   // (not simulated: its rest shape)
      const h = hist.get(name) || {}, W = world(mesh, h.spare), R = tp(mesh, W), I = mesh.geometry.index.array, FN = R.FN, FA = R.FA, FQ = R.FQ, VN = R.VN, wid = R.wid, rep = R.rep;
      VN.fill(0);
      for (let f = 0, q = 0; f < I.length; f += 3, q++) { const i0 = I[f] * 3, i1 = I[f + 1] * 3, i2 = I[f + 2] * 3, ux = W[i1] - W[i0], uy = W[i1 + 1] - W[i0 + 1], uz = W[i1 + 2] - W[i0 + 2], vx = W[i2] - W[i0], vy = W[i2 + 1] - W[i0 + 1], vz = W[i2 + 2] - W[i0 + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); FA[q] = l * 0.5; FQ[q] = l / Math.max(1e-12, ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (vx - ux) ** 2 + (vy - uy) ** 2 + (vz - uz) ** 2); const il = l > 1e-12 ? 1 / l : 0; FN[f] = nx * il; FN[f + 1] = ny * il; FN[f + 2] = nz * il;
        for (const vv of [I[f], I[f + 1], I[f + 2]]) { const w3 = wid[vv] * 3; VN[w3] += nx; VN[w3 + 1] += ny; VN[w3 + 2] += nz; } }
      // dihedral
      let dm = -1, de = -1, dmF = -1, deF = -1, dmB = -1, deB = -1; const EF = R.EF, dl = [], sCols = D.gut.stoWall.cols, NR = name === 'sto' ? Math.ceil(0.15 * (D.gut.stoWall.rows - 1)) : 0;   // (the stomach without its neck: the rows drawn up onto the gullet's mouth)
      for (let e = 0; e < EF.length; e += 4) { const f1 = EF[e + 2], f2 = EF[e + 3]; if (FA[f1] < 2e-5 || FA[f2] < 2e-5 || FQ[f1] < 0.03 || FQ[f2] < 0.03) continue;   // (slivers: no area to see a crease on)
        const c = FN[f1 * 3] * FN[f2 * 3] + FN[f1 * 3 + 1] * FN[f2 * 3 + 1] + FN[f1 * 3 + 2] * FN[f2 * 3 + 2], ang = Math.acos(Math.max(-1, Math.min(1, c))) * 57.29578;
        if (ang > dm) { dm = ang; de = e; }
        const v0 = rep[EF[e]] * 3; if (ang > dmF && sd(W[v0], W[v0 + 1], W[v0 + 2]) > near) { dmF = ang; deF = e; } dl.push(ang);
        if (NR && ang > dmB && Math.floor(rep[EF[e]] / sCols) > NR && Math.floor(rep[EF[e + 1]] / sCols) > NR) { dmB = ang; deB = e; } }
      // normal Laplacian / curvature
      let lm = -1, lv = -1, km = -1, kv = -1; const NB = R.NB;
      for (let q = 0; q < R.nw; q++) { const nb = NB[q]; if (nb.length < 3) continue; const v = rep[q] * 3; let mx = 0, my = 0, mz = 0, el = 0;
        for (let k = 0; k < nb.length; k++) { const p = rep[nb[k]] * 3; mx += W[p]; my += W[p + 1]; mz += W[p + 2]; el += Math.hypot(W[p] - W[v], W[p + 1] - W[v + 1], W[p + 2] - W[v + 2]); }
        const ni = 1 / nb.length; mx = mx * ni - W[v]; my = my * ni - W[v + 1]; mz = mz * ni - W[v + 2]; el *= ni;
        const nl = Math.hypot(VN[q * 3], VN[q * 3 + 1], VN[q * 3 + 2]) || 1, L = Math.abs(mx * VN[q * 3] + my * VN[q * 3 + 1] + mz * VN[q * 3 + 2]) / nl, K = el > 1e-5 ? 2 * L / (el * el) : 0;
        if (L > lm) { lm = L; lv = rep[q]; } if (K > km) { km = K; kv = rep[q]; } }
      // acceleration
      let am = -1, av = -1;
      if (h.p1 && h.p2 && h.p1.length === W.length && h.dt1 > 0) { const d1 = rdt, d0 = rdt, A = W, B = h.p1, C = h.p2;
        for (let i = 0; i < A.length; i += 3) { const ax = 2 * ((A[i] - B[i]) / d1 - (B[i] - C[i]) / d0) / (d0 + d1), ay = 2 * ((A[i + 1] - B[i + 1]) / d1 - (B[i + 1] - C[i + 1]) / d0) / (d0 + d1), az = 2 * ((A[i + 2] - B[i + 2]) / d1 - (B[i + 2] - C[i + 2]) / d0) / (d0 + d1), q = ax * ax + ay * ay + az * az;
          if (q > am) { am = q; av = i / 3; } } am = Math.sqrt(am); }
      dl.sort((x, y) => x - y);
      const r = { dih: +dm.toFixed(1), dihF: +dmF.toFixed(1), d99: +(dl[Math.floor(dl.length * 0.99)] || 0).toFixed(1), lapN: +(lm * 1000).toFixed(1), kap: +km.toFixed(1), acc: am >= 0 ? +am.toFixed(1) : null };
      if (de >= 0) r.dAt = where(name, mesh, rep[EF[de]], W, t); if (deF >= 0) r.dFAt = where(name, mesh, rep[EF[deF]], W, t); if (lv >= 0) r.lAt = where(name, mesh, lv, W, t); if (kv >= 0) r.kAt = where(name, mesh, kv, W, t); if (av >= 0) r.aAt = where(name, mesh, av, W, t);
      out.w[name] = r;
      if (deB >= 0) out.w.stoB = { dih: +dmB.toFixed(1), dihF: +dmB.toFixed(1), d99: 0, lapN: 0, kap: 0, acc: null, dAt: where(name, mesh, rep[EF[deB]], W, t) };
      const spare = h.p2; hist.set(name, { p2: h.p1, p1: W, dt1: dt, spare: spare && spare.length === W.length ? spare : null });
      // round 17b, pleat-aware: the purse-string redrawn with its pleats at 0 (window.__sph.psRedo) and measured again: what crease is left
      // is ACCIDENTAL (her outline, the guard, the release, the lens iris); the as-drawn 'thr'/'car' less this is the deliberate pleats
      const SP = window.__sph; if ((name === 'thr' || name === 'car') && SP && SP.psRedo && SP.psRedo(name, 0)) {
        const W2 = world(mesh, null); let m2 = -1, e2 = -1, mF = -1, eF = -1; const l2 = [];
        for (let f = 0, q = 0; f < I.length; f += 3, q++) { const i0 = I[f] * 3, i1 = I[f + 1] * 3, i2 = I[f + 2] * 3, ux = W2[i1] - W2[i0], uy = W2[i1 + 1] - W2[i0 + 1], uz = W2[i1 + 2] - W2[i0 + 2], vx = W2[i2] - W2[i0], vy = W2[i2 + 1] - W2[i0 + 1], vz = W2[i2 + 2] - W2[i0 + 2];
          const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); FA[q] = l * 0.5; FQ[q] = l / Math.max(1e-12, ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (vx - ux) ** 2 + (vy - uy) ** 2 + (vz - uz) ** 2); const il = l > 1e-12 ? 1 / l : 0; FN[f] = nx * il; FN[f + 1] = ny * il; FN[f + 2] = nz * il; }
        for (let e = 0; e < EF.length; e += 4) { const f1 = EF[e + 2], f2 = EF[e + 3]; if (FA[f1] < 2e-5 || FA[f2] < 2e-5 || FQ[f1] < 0.03 || FQ[f2] < 0.03) continue;
          const c = FN[f1 * 3] * FN[f2 * 3] + FN[f1 * 3 + 1] * FN[f2 * 3 + 1] + FN[f1 * 3 + 2] * FN[f2 * 3 + 2], ang = Math.acos(Math.max(-1, Math.min(1, c))) * 57.29578; l2.push(ang);
          if (ang > m2) { m2 = ang; e2 = e; } const v0 = rep[EF[e]] * 3; if (ang > mF && sd(W2[v0], W2[v0 + 1], W2[v0 + 2]) > near) { mF = ang; eF = e; } }
        l2.sort((x, y) => x - y); SP.psRedo(name, 1);
        out.w[name + 'A'] = { dih: +m2.toFixed(1), dihF: +mF.toFixed(1), d99: +(l2[Math.floor(l2.length * 0.99)] || 0).toFixed(1), lapN: 0, kap: 0, acc: null, dAt: e2 >= 0 ? where(name, mesh, rep[EF[e2]], W2, t) : null, dFAt: eF >= 0 ? where(name, mesh, rep[EF[eF]], W2, t) : null };
        out.w[name].dPl = +(m2 >= 0 ? out.w[name].dih - m2 : 0).toFixed(1); }
    }
    return out; } };
})();`;
const outCam = `(() => {   // a lens outside the tube / chamber, beside her, looking across at the wall round her
  const D = window.__st.dbg, T = D.T, t = window.__st.t, V = D.THREE.Vector3;
  if (t < T.T_FALL) { const u = Math.min(0.999, Math.max(0.001, D.pump.herM(t) / D.pump.GUL_LEN)), c = D.gulletCurve.getPointAt(u), tn = D.gulletCurve.getTangentAt(u), up = D.gulletUp(u), ac = new V().crossVectors(tn, up).normalize();
    const p = c.clone().addScaledVector(ac, 1.6).addScaledVector(up, 0.5); window.__st.camAt(p.toArray(), c.toArray()); }
  else { const c = D.STO, p = c.clone().addScaledVector(D.side, 3.4).add(new V(0, 1.1, 0)).addScaledVector(D.away, -0.8); window.__st.camAt(p.toArray(), c.toArray()); }
})()`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const sheets = !!opt.sheets, W = +opt.w, H = +opt.h;
  const p = await b.newPage({ viewport: sheets ? { width: W, height: H } : { width: 160, height: 100 }, deviceScaleFactor: 1 });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.stopace) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stopace', m); } catch (e) {} }, opt.stopace);   // (--stopace slow|classic: round 10)
  if (opt.stowave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stowave', m); } catch (e) {} }, opt.stowave);   // (--stowave waves|classic: round 13)
  if (opt.gulwave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulwave', m); } catch (e) {} }, opt.gulwave);   // (--gulwave waves|classic: round 14, the gullet)
  if (opt.pulse) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-pulse', m); } catch (e) {} }, opt.pulse);   // (--pulse hit|steady: round 9)
  if (opt.wave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-wave', m); } catch (e) {} }, opt.wave);   // (--wave deep|lobes|classic: the gullet's wave, 12a)
  if (opt.walls) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-walls', m); } catch (e) {} }, opt.walls);   // (--walls gpu|cpu: round 10, 12e)
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800))); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  if (process.env.SNAPTRAP_BOLDGUL) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gul', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDGUL);   // (env SNAPTRAP_BOLDGUL=bold|classic: round 16, b16g)
  await p.goto('file://' + path.resolve(opt.html), { timeout: 1200000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); })()`);
  await p.evaluate(PAGE);
  if (sheets) await p.evaluate(`window.__st.style('${opt.style || 'color'}')`);   // (a clean look for judging the wall's shape; --style to change)
  if (sheets) await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,.panel,header,footer{display:none!important}' });
  const t0 = +opt.t0, t1 = +opt.t1, speed = +opt.speed, fps = sheets ? 60 : +opt.fps, near = +opt.near, pre = +opt.pre;
  const views = sheets ? opt.views.split(',') : [opt.cam];
  const fmt = (x) => x.toFixed(5);
  const all = {};
  for (const view of views) {
    const setCam = view === 'follow' ? `window.__st.follow(true)` : view === 'out' ? outCam : `window.__st.cine()`;
    await p.evaluate(`window.__st.setT(${t0 - pre}); ${view === 'follow' ? '' : 'window.__st.follow(false);'} ${setCam}; window.__wc.reset(); window.__st.stepTo(${t0 - pre});`);
    // walk in as play does
    let t = t0 - pre; const step = async (n, keep, shoot) => { return p.evaluate(([t, n, fps, speed, near, view, keep, oc]) => { const s = window.__st, D = s.dbg, out = [];
      for (let i = 0; i < n; i++) { const dt = Math.min(0.05, 1 / fps) * speed * D.slowAt(t); t += dt; if (view === 'out') eval(oc); s.stepTo(t); const r = window.__wc.at(dt, near, 1 / fps); if (keep) out.push(r); }
      return { t, out }; }, [t, n, fps, speed, near, view, keep, outCam]); };
    while (t < t0 - 1e-6) { const r = await step(1, false); t = r.t; }
    const rows = []; let k = 0;
    if (!sheets) { while (t < t1) { const r = await step(30, true); t = r.t; rows.push(...r.out.filter((x) => x.t <= t1 + 1e-6)); } all[view] = rows; continue; }
    const dir = path.join(opt.sheets, view); fs.mkdirSync(dir, { recursive: true });
    while (t < t1) { const r = await step(2, true); t = r.t; rows.push(...r.out);
      const f = path.join(dir, `f${String(k).padStart(5, '0')}_${t.toFixed(3)}.png`); await p.screenshot({ path: f }); k++; }
    all[view] = rows;
    // tile: --per frames a sheet, 6 across, labelled with t
    const files = fs.readdirSync(dir).filter((f) => /^f\d+_/.test(f)).sort(), per = +opt.per;
    for (let i = 0; i < files.length; i += per) { const chunk = files.slice(i, i + per), a0 = chunk[0].split('_')[1].replace('.png', ''), a1 = chunk[chunk.length - 1].split('_')[1].replace('.png', '');
      const args = []; for (const f of chunk) args.push('-label', f.split('_')[1].replace('.png', ''), path.join(dir, f));
      execFileSync('montage', [...args, '-tile', '6x', '-geometry', `${W}x${H}+2+2`, '-pointsize', '10', '-background', '#222', '-fill', '#ddd', path.join(opt.sheets, `${view}_${a0}-${a1}.jpg`)]); }
  }
  await b.close();
  if (errs.length) console.log(errs.slice(0, 10).join('\n'));
  for (const view of Object.keys(all)) report(view, all[view]);
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(all));
})();
function report(view, rows) {
  const thr = +opt.thr, top = +opt.top, names = ['gul', 'thr', 'thrA', 'car', 'carA', 'sto', 'stoB', 'slv'];
  const pct = (A, q) => { const B = A.slice().sort((x, y) => x - y); return B.length ? B[Math.min(B.length - 1, Math.floor(B.length * q))] : NaN; };
  console.log(`wave_check (${opt.models || 'detailed'}, ${view}, ${opt.fps} Hz, speed ${opt.speed}) ${opt.t0}..${opt.t1}: ${rows.length} frames`);
  for (const nm of names) { const R = rows.filter((r) => r.w[nm]); if (!R.length) continue;
    const S = (k) => { const A = R.map((r) => r.w[nm][k]).filter((x) => x !== null && x !== undefined); return `max ${Math.max(...A).toFixed(1)} p99 ${pct(A, 0.99).toFixed(1)} p95 ${pct(A, 0.95).toFixed(1)} med ${pct(A, 0.5).toFixed(1)}`; };
    console.log(`  ${nm} (${R.length} frames)  dihedral ${S('dih')} deg | edge p99 ${S('d99')} | off her ${S('dihF')} | lapN ${S('lapN')} mm | kappa ${S('kap')} 1/m | acc ${S('acc')} m/s2`);
    const over = R.filter((r) => r.w[nm].dih > thr); console.log(`     frames with dihedral > ${thr}: ${over.length}${over.length ? ' (' + over.slice(0, 40).map((r) => r.t.toFixed(3)).join(' ') + (over.length > 40 ? ' ...' : '') + ')' : ''}`);
    const worst = R.slice().sort((x, y) => y.w[nm].dih - x.w[nm].dih).slice(0, top);
    for (const r of worst) { const w = r.w[nm]; console.log(`     t ${r.t.toFixed(3)} her ${r.m.toFixed(2)} m  dih ${w.dih} @ ${JSON.stringify(w.dAt)}  offher ${w.dihF} @ ${JSON.stringify(w.dFAt)}  lapN ${w.lapN} kap ${w.kap}  acc ${w.acc} @ ${JSON.stringify(w.aAt)}`); }
    const wa = R.filter((r) => r.w[nm].acc !== null).sort((x, y) => y.w[nm].acc - x.w[nm].acc).slice(0, 5);
    for (const r of wa) console.log(`     acc  t ${r.t.toFixed(3)} ${r.w[nm].acc} m/s2 @ ${JSON.stringify(r.w[nm].aAt)} (dt ${r.dt})`);
  }
}
