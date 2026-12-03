#!/usr/bin/env node
/* Slam / peristalsis check (round 7): plays scene time exactly as play does (t += 1/fps x speed x slowAt(t), every frame one whole
   window.__st.stepTo) and, per frame, measures the drawn gullet against her DRAWN mesh (skinned on the CPU as the GPU does):
     gap    wall vertices lying over her trunk / legs (bodySD < 0.08 m from those capsules): distance to her nearest drawn vertex (mm),
            median and p25 / p75, and n (how many wall vertices are over her)
     rT/rL  the drawn wall's mean radius from the tube's centre line over her trunk (herM - 0.45 .. herM + 0.05 m) and legs (herM .. + 0.5);
     rB     its least ring radius behind her (up the tube past her head: herM - 1.2 .. herM - 0.6); v* their speed (m/s, per scene s / per
            display frame both shown as dR per frame in mm)
     her    herM, gulSq, gulDrive, sqS (her ribcage crush), hip shove (her hips' step down the tube per frame, mm)
   usage: node tools/slam_check.js --html snaptrap.html [--models ps1] [--t0 39.0] [--t1 40.0] [--fps 60] [--speed 0.75] [--cam cine|follow] [--json f] [--walls gpu|cpu] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, t0: '39.0', t1: '40.0', fps: '60', speed: '0.75', cam: 'cine', json: null, pre: '0.8' };
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); opt[k] = a[++i]; }
const PAGE = `(() => {
  const D = window.__st.dbg, THREE = D.THREE, V = THREE.Vector3, G = D.gut, W = G.gulWall, PU = D.pump, L = PU.GUL_LEN, BP = D.BP;
  const meshes = []; D.char.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const vis = (o) => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q === D.char) return true; } return true; };
  const tmp = new V(), v0 = new V(), acc = new V(), M4 = THREE.Matrix4;
  const RR = D.R, TB = new Set([RR.pelvis, RR.spine, RR.pouch, RR.coatF, RR.coatB]); for (const L of [RR.legL, RR.legR]) for (const k of ['hp', 'kn', 'ft', 'ankle']) if (L && L[k]) TB.add(L[k]);
  let TLV = [];   // her trunk / leg vertices (dominant bone), filled by herVerts
  function herVerts() { const P = []; TLV = [];
    for (const m of meshes) { if (!vis(m)) continue; const pos = m.geometry.attributes.position;
      if (m.isSkinnedMesh) { const sk = m.skeleton, si = m.geometry.attributes.skinIndex.array, sw = m.geometry.attributes.skinWeight.array;
        const M = sk.bones.map((bn, i) => new M4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(bn.matrixWorld).multiply(sk.boneInverses[i]).multiply(m.bindMatrix));
        for (let i = 0; i < pos.count; i++) { v0.fromBufferAttribute(pos, i); acc.set(0, 0, 0); let bw = -1, bb = 0; for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (w > bw) { bw = w; bb = si[i * 4 + k]; } if (w > 0) acc.addScaledVector(tmp.copy(v0).applyMatrix4(M[si[i * 4 + k]]), w); } P.push(acc.x, acc.y, acc.z); if (TB.has(sk.bones[bb])) TLV.push(acc.x, acc.y, acc.z); } }
      else for (let i = 0; i < pos.count; i++) { tmp.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); P.push(tmp.x, tmp.y, tmp.z); } }
    return P; }
  const CELL = 0.05, key = (x, y, z) => (x + 4096) * 67108864 + (y + 4096) * 8192 + (z + 4096);
  const TL = new Set(['hipsL', 'hipsR', 'chestL', 'chestR', 'pouch', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']);
  function capSD(i, x, y, z) { const a = BP.a, b = BP.b, ax = a[i * 3], ay = a[i * 3 + 1], az = a[i * 3 + 2], dx = b[i * 3] - ax, dy = b[i * 3 + 1] - ay, dz = b[i * 3 + 2] - az, l2 = dx * dx + dy * dy + dz * dz || 1e-9;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / l2)); return Math.hypot(x - ax - dx * u, y - ay - dy * u, z - az - dz * u) - BP.r[i]; }
  let prev = null;
  window.__sl = { at(dtDisp) {
    const t = window.__st.t, m = PU.herM(t), r = { t: +t.toFixed(4), m: +m.toFixed(4), sq: +PU.gulSq(t).toFixed(3) };
    D.updateBodyProxy(); const H = herVerts(), grid = new Map();
    for (let i = 0; i < H.length; i += 3) { const k = key(Math.floor(H[i] / CELL), Math.floor(H[i + 1] / CELL), Math.floor(H[i + 2] / CELL)); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
    const near = (x, y, z) => { const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL); let b = 1e9;
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) { const l = grid.get(key(cx + dx, cy + dy, cz + dz)); if (!l) continue;
        for (const i of l) { const d = (H[i] - x) ** 2 + (H[i + 1] - y) ** 2 + (H[i + 2] - z) ** 2; if (d < b) b = d; } } return Math.sqrt(b); };
    // round 10: with "Walls: GPU" live, the drawn gullet is the GPU wall read back (its own rows, spokes and row centres)
    const GW = D.gpuWall && D.gpuWall.GPW, GR = GW && GW.live ? D.gpuWall.read() : null;
    if (GR && !GW.GC3) { GW.GC3 = new Float32Array(GW.RG * 3); for (let I = 0; I < GW.RG; I++) for (let k = 0; k < 3; k++) GW.GC3[I * 3 + k] = GW.cen[I * 4 + k]; }
    const P = GR ? GR.geometry.attributes.position.array : D.gullet.geometry.attributes.position.array, rows = GR ? GW.RG : W.rows, cols = GR ? GW.CG : W.cols, sub = GR ? 1 : W.sub, rowsF = GR ? GW.RG : W.rowsF, GC = GR ? GW.GC3 : G.gulF.C;
    const gaps = [], pgs = []; let sT = 0, nT = 0, sL = 0, nL = 0, rB = 9, rows_ = [], bandG = 9, bandU = 0;
    for (let rr = 0; rr < rows; rr++) { const q = Math.min(rowsF - 1, rr * sub), um = q / (rowsF - 1) * L, cx = GC[q * 3], cy = GC[q * 3 + 1], cz = GC[q * 3 + 2];
      const inT = um > m - 0.45 && um < m + 0.05, inL = um >= m && um < m + 0.5, inB = um > m - 1.2 && um < m - 0.6; if (!inT && !inL && !inB && Math.abs(um - m) > 0.9) continue;
      let ra = 0, rmin = 9; const rowG = [];
      for (let c = 0; c < cols - 1; c++) { const o = (rr * cols + c) * 3, x = P[o], y = P[o + 1], z = P[o + 2], rad = Math.hypot(x - cx, y - cy, z - cz); ra += rad; if (rad < rmin) rmin = rad;
        if (Math.abs(um - m) < 0.9) { let bi = -1, bd = 0.08; for (let i = 0; i < BP.n; i++) { const d = capSD(i, x, y, z); if (d < bd) { bd = d; bi = i; } }
          if (bi >= 0 && TL.has(BP.part[bi])) { gaps.push(near(x, y, z)); pgs.push(bd); rowG.push(bd); } } }
      if (rowG.length >= 6) { rowG.sort((a, b) => a - b); const md = rowG[rowG.length >> 1]; if (md < bandG) { bandG = md; bandU = um - m; } }   // (round 9: the tightest ring on her: its median gap to her proxy)
      ra /= cols - 1; if (inT) { sT += ra; nT++; } if (inL) { sL += ra; nL++; } if (inB && rmin < rB) rB = rmin; }
    // the radial gap at her outline: per ring and spoke cell over her trunk / legs, the wall's radius on that spoke less her outermost
    // trunk / leg vertex in the cell (projected onto the spoke)
    { const OR = new Map(), per = cols - 1, GT = GR ? GW.tan : G.gulF.T, r0 = Math.max(0, Math.floor((m - 0.8) / L * (rowsF - 1))), r1 = Math.min(rowsF - 1, Math.ceil((m + 1.0) / L * (rowsF - 1)));
      for (let q = 0; q < TLV.length; q += 3) { const px = TLV[q], py = TLV[q + 1], pz = TLV[q + 2]; let i = -1;
        for (let rr = r0; rr <= r1; rr++) { const d = (px - GC[rr * 3]) * GT[rr * 3] + (py - GC[rr * 3 + 1]) * GT[rr * 3 + 1] + (pz - GC[rr * 3 + 2]) * GT[rr * 3 + 2]; if (d < 0) { i = rr - 1; break; } }
        if (i < r0) continue;
        for (let rr = i; rr <= i + 1; rr++) { const cx = GC[rr * 3], cy = GC[rr * 3 + 1], cz = GC[rr * 3 + 2], tx = GT[rr * 3], ty = GT[rr * 3 + 1], tz = GT[rr * 3 + 2];
          let vx = px - cx, vy = py - cy, vz = pz - cz; const dd = vx * tx + vy * ty + vz * tz; vx -= dd * tx; vy -= dd * ty; vz -= dd * tz;
          let bj = -1, bc = 0.966; for (let j = 0; j < per; j++) { const o = (rr * cols + j) * 3, wx = P[o] - cx, wy = P[o + 1] - cy, wz = P[o + 2] - cz, wl = Math.hypot(wx, wy, wz) || 1, vl = Math.hypot(vx, vy, vz) || 1, c = (wx * vx + wy * vy + wz * vz) / wl / vl; if (c > bc) { bc = c; bj = j; } }
          if (bj < 0) continue; const o = (rr * cols + bj) * 3, wl = Math.hypot(P[o] - cx, P[o + 1] - cy, P[o + 2] - cz), pr = ((P[o] - cx) * vx + (P[o + 1] - cy) * vy + (P[o + 2] - cz) * vz) / wl, key = rr * 256 + bj;
          const e = OR.get(key); if (!e || pr > e[0]) OR.set(key, [pr, wl]); } }
      const og = [...OR.values()].map(([pr, wl]) => wl - pr).sort((a, b) => a - b), oc = (f) => og.length ? +(1000 * og[Math.min(og.length - 1, Math.floor(f * og.length))]).toFixed(1) : null;
      r.on = og.length; r.o25 = oc(0.25); r.o50 = oc(0.5); r.o75 = oc(0.75); r.f5 = og.length ? +(og.filter((g) => g <= 0.005).length / og.length).toFixed(2) : null; r.f15 = og.length ? +(og.filter((g) => g <= 0.015).length / og.length).toFixed(2) : null; }
    gaps.sort((a, b) => a - b); const pc = (f) => gaps.length ? +(1000 * gaps[Math.min(gaps.length - 1, Math.floor(f * gaps.length))]).toFixed(1) : null;
    r.bg = bandG < 9 ? +(1000 * bandG).toFixed(1) : null; r.bu = +bandU.toFixed(2);
    pgs.sort((a, b) => a - b); r.p50 = pgs.length ? +(1000 * pgs[pgs.length >> 1]).toFixed(1) : null; r.n = gaps.length; r.g25 = pc(0.25); r.g50 = pc(0.5); r.g75 = pc(0.75); r.rT = nT ? +(sT / nT).toFixed(4) : null; r.rL = nL ? +(sL / nL).toFixed(4) : null; r.rB = +rB.toFixed(4);
    const Pz = D.pose(t); r.sqS = +(Pz.sqS || 0).toFixed(3); r.sqP = +(Pz.sqP || 0).toFixed(3);
    const hp = new V(); D.R.pelvis.getWorldPosition(hp);
    { const sS = Math.max(0, Math.min(1, m / L)), c = D.gulletCurve.getPointAt(sS), tn = D.gulletCurve.getTangentAt(sS), gu = D.gulletUp(sS), bn = new V().crossVectors(tn, gu).normalize(), d = hp.clone().sub(c);
      r.lx = +(1000 * d.dot(bn)).toFixed(1); r.ly = +(1000 * d.dot(gu)).toFixed(1);   // her hips off the tube's centre line (mm): across / up
      if (PU.pulseAt) { const q = PU.pulseAt(t); r.pe = +(q.e * q.s).toFixed(2); r.pz = +PU.pulseZone(t).toFixed(2); r.psx = +(1000 * q.sx).toFixed(1); } }
    if (prev) { r.dT = r.rT !== null && prev.rT !== null ? +(1000 * (r.rT - prev.rT)).toFixed(1) : null; r.dL = r.rL !== null && prev.rL !== null ? +(1000 * (r.rL - prev.rL)).toFixed(1) : null; r.dB = +(1000 * (r.rB - prev.rB)).toFixed(1); r.hip = +(1000 * hp.distanceTo(prev.hp)).toFixed(1); }
    prev = { rT: r.rT, rL: r.rL, rB: r.rB, hp }; return r; } };
})();`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.walls) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-walls', m); } catch (e) {} }, opt.walls);   // (--walls gpu|cpu: round 10, 12e)
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.pulse) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-pulse', m); } catch (e) {} }, opt.pulse);   // (--pulse hit|steady: round 9)
  if (opt.wave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-wave', m); } catch (e) {} }, opt.wave);   // (--wave deep|lobes|classic: the gullet's wave, 12a)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); window.__st.dbg.renderer.render = () => {}; });
  await p.evaluate(PAGE);
  const t0 = +opt.t0, t1 = +opt.t1, fps = +opt.fps, speed = +opt.speed;
  await p.evaluate((c) => { if (c === 'follow') window.__st.follow(true); else window.__st.cine(); }, opt.cam);
  const rows = await p.evaluate(([t0, t1, fps, speed, pre]) => { const s = window.__st, D = s.dbg, out = []; let t = t0 - pre;
    while (t < t0) { s.stepTo(t); t += 1 / fps * speed * D.slowAt(t); }
    s.stepTo(t); window.__sl.at(); let f = 0;
    while (t < t1) { const dt = 1 / fps * speed * D.slowAt(t); t += dt; s.stepTo(t); const r = window.__sl.at(); r.f = ++f; out.push(r); }
    return out; }, [t0, t1, fps, speed, +opt.pre]);
  const cols = ['f', 't', 'm', 'sq', 'sqS', 'pe', 'on', 'o25', 'o50', 'o75', 'f5', 'f15', 'g50', 'p50', 'bg', 'bu', 'rT', 'dT', 'rL', 'dL', 'rB', 'dB', 'hip', 'lx', 'ly'];
  console.log(cols.join('\t'));
  let last = null; for (const r of rows) { const key = r.t.toFixed(3); if (last !== null && rows.length > 200 && Math.abs(r.t - last) < 0.004) continue; last = r.t; console.log(cols.map((c) => r[c] === undefined || r[c] === null ? '-' : r[c]).join('\t')); }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(rows));
  if (errs.length) console.log(errs.join('\n'));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
