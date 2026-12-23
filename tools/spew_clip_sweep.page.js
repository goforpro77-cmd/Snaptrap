/* Clipping sweep of the stomach (round 18c batch 1, acid18): page script for tools/page_eval.js. Steps the film (window.__st.stepTo) from __PRE to __T1 every 0.05 s and lists interpenetrations seen by the film lens: spewer stalks through her body proxy, through each other, through the tentacles (12c samples) and too near the lens; heads and acid streams inside her; tentacles through her. Each event: [type, who, other, t, depth mm, depth in px on a 600 px tall frame, ndc x, ndc y, distance m]. "stalk-wall" uses 12c tnWallGap and over-reports: check those by eye. Usage: echo "window.__PRE=56; window.__T0=61; window.__T1=90;" > w.js; node tools/page_eval.js --html snaptrap.html [--models ps1] w.js tools/spew_clip_sweep.page.js > out.txt; python3 tools/spew_clip_rank.py out.txt 40 (NOWALL=1 to drop stalk-wall) */
(() => { const s = window.__st, sp = window.__spr, D = s.dbg, TH = D.THREE, cam = D.cam, sd = window.__clip.sd;
  const v = new TH.Vector3(), cp = new TH.Vector3(), T0 = window.__T0 || 61, T1 = window.__T1 || 90, DT = 0.05, ev = [];
  const fpx = () => (cam.getFilmHeight ? 300 : 300) / Math.tan(cam.fov * Math.PI / 360);   // (px per unit at distance 1, for a 600 px tall frame)
  const scr = (x, y, z) => { v.set(x, y, z).project(cam); return Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 && v.z < 1 && v.z > -1 ? [+v.x.toFixed(2), +v.y.toFixed(2)] : null; };
  const add = (type, a, b, t, x, y, z, pen) => { const p = scr(x, y, z); if (!p) return; cam.getWorldPosition(cp); const d = Math.max(0.05, Math.hypot(x - cp.x, y - cp.y, z - cp.z)); const px = pen / d * fpx();
    ev.push([type, a, b, +t.toFixed(2), +(pen * 1000).toFixed(1), +px.toFixed(1), p[0], p[1], +d.toFixed(2)]); };
  sp.rec(true);
  for (let t = (window.__PRE || 56); t <= T1 + 1e-6; t += DT) { s.stepTo(+t.toFixed(3)); if (t < T0 - 1e-6) continue; sp.wallGrid(); cam.updateMatrixWorld(); cam.getWorldPosition(cp);
    const R = sp.recGet() || [], H = sp.H || [], TS = window.__tent && window.__tent.samples ? window.__tent.samples() : [], TK = window.__tent ? window.__tent.tents.map((q) => q.key) : []; window.__clip.proxy();
    // stalk paths: through her, the wall, tentacles, each other, the lens
    for (let i = 0; i < R.length; i++) { const Ri = R[i]; if (!Ri || !H[i] || !H[i].w.visible) continue; const n = Ri.r.length; let worst = {}; 
      for (let k = 0; k < n; k++) { const o = k * 3, x = Ri.c[o], y = Ri.c[o + 1], z = Ri.c[o + 2], r = Ri.r[k];
        const ph = r - sd(x, y, z); if (ph > 0.006 && (!worst.h || ph > worst.h[3])) worst.h = [x, y, z, ph];
        if (k > 8) { const pw = r - sp.wallGap(x, y, z); if (pw > 0.02 && (!worst.w || pw > worst.w[3])) worst.w = [x, y, z, pw]; }
        const dl = Math.hypot(x - cp.x, y - cp.y, z - cp.z) - r; if (dl < 0.12 && (!worst.l || -dl > worst.l[3])) worst.l = [x, y, z, 0.12 - dl];
        for (let q = 0; q < TS.length; q += 6) { const pq = r + TS[q + 3] - Math.hypot(x - TS[q], y - TS[q + 1], z - TS[q + 2]), kk = 't' + TK[TS[q + 5]]; if (pq > 0.006 && (!worst[kk] || pq > worst[kk][3])) worst[kk] = [x, y, z, pq]; }
        for (let j = i + 1; j < R.length; j++) { const Rj = R[j]; if (!Rj || !H[j] || !H[j].w.visible) continue; if (k >= 3) for (let q = 3; q < Rj.r.length; q++) { const oq = q * 3, pq = r + Rj.r[q] - Math.hypot(x - Rj.c[oq], y - Rj.c[oq + 1], z - Rj.c[oq + 2]); if (pq > 0.006 && (!worst['s' + j] || pq > worst['s' + j][3])) worst['s' + j] = [x, y, z, pq]; } } }
      for (const kk in worst) { const w = worst[kk]; const type = kk === 'h' ? 'stalk-her' : kk === 'w' ? 'stalk-wall' : kk === 'l' ? 'stalk-lens' : kk[0] === 't' ? 'stalk-tentacle' : 'stalk-stalk'; add(type, 'S' + (i + 1), kk.length > 1 ? kk : '', t, w[0], w[1], w[2], w[3]); } }
    // heads and streams: vertices inside her
    for (let i = 0; i < H.length; i++) { const h = H[i]; if (!h || !h.w.visible) continue;
      for (const [nm, M, nr] of [['stream-her', h.stream && h.stream.mesh, h.stream && h.stream.used], ['head-her', null, 0]]) {
        let best = null; const scan = (mesh, cnt) => { if (!mesh || !mesh.visible) return; mesh.updateMatrixWorld(); const P = mesh.geometry.attributes.position; const N = cnt || P.count, st = Math.max(1, N / 600 | 0);
          for (let q = 0; q < N; q += st) { v.fromBufferAttribute(P, q).applyMatrix4(mesh.matrixWorld); const d = -sd(v.x, v.y, v.z); if (d > 0.01 && (!best || d > best[3])) best = [v.x, v.y, v.z, d]; } };
        if (M) scan(M, h.stream.used * h.stream.nv); else h.g.traverseVisible((o) => { if (o.isMesh && !o.isInstancedMesh) scan(o); });
        if (best) add(nm, 'S' + (i + 1), '', t, best[0], best[1], best[2], best[3]); } }
    // tentacles through her (the wall: clip_check's own triangle test)
    { const bh = {}; for (let q = 0; q < TS.length; q += 6) { const ph = TS[q + 3] - sd(TS[q], TS[q + 1], TS[q + 2]), kk = TK[TS[q + 5]]; if (ph > 0.006 && (!bh[kk] || ph > bh[kk][3])) bh[kk] = [TS[q], TS[q + 1], TS[q + 2], ph]; }
      for (const kk in bh) add('tentacle-her', kk, '', t, ...bh[kk]); } }
  sp.rec(false);
  return ev; })()
