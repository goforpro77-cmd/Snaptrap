// sph18 r22: each sphincter's lip vs her drawn section as she passes, per frame, continuous playback. Windows: throat 19-31.6, cardia 54.4-69. Per frame: t, lip radius mean/min/max (m, from the ring's axis), rim change p99 over bearings (mm/frame), and her drawn points in ring-local space (ymin/ymax along the axis, +y upstream; points within 2 cm of the plane binned on 24 bearings; per-bearing gap lip - her), and the rim mesh's vertex displacement p99 (ring-local, mm/frame), and its radial / axial / round-the-ring parts' p99s. node tools/page_eval.js --html snaptrap.html [--models ps1|detailed] tools/sph22_passage.js
(() => { const s = window.__st, D = s.dbg, SP = window.__sph, TH = D.THREE; const NBIN = 24;
  const win = { thr: [19.0, 31.6], car: [54.4, 69.0] }, out = {};
  for (const k of ['thr', 'car']) {
    s.start('play'); s.S.hand = 0; s.manual(true); s.stepTo(win[k][0] - 1.5); s.stepTo(win[k][0] - 1.5); s.play(true);
    const rows = []; let prevLip = null, prevQ = null;
    const inv = new TH.Matrix4(), v = new TH.Vector3();
    while (s.t < win[k][0]) s.tick(1000 / 60);
    while (s.t < win[k][1]) { s.tick(1000 / 60); const S = SP[k], C = S.collar, P = C && C.ps; if (!P || !P.mesh.visible) { rows.push([+s.t.toFixed(3), null]); continue; }
      const NB = P.lip.length - 1, L = P.lip; let lm = 0, lmin = 9, lmax = 0; for (let a = 0; a < NB; a++) { lm += L[a]; lmin = Math.min(lmin, L[a]); lmax = Math.max(lmax, L[a]); } lm /= NB;
      const Qa = P.mesh.geometry.attributes.position.array; let vp = 0, vq = [0, 0, 0]; if (prevQ && prevQ.length === Qa.length) { const d = []; for (let i = 0; i < Qa.length; i += 3) d.push(Math.hypot(Qa[i] - prevQ[i], Qa[i + 1] - prevQ[i + 1], Qa[i + 2] - prevQ[i + 2])); d.sort((x, y) => x - y); vp = d[Math.floor(d.length * 0.99)]; const dr = [], dy = [], dta = []; for (let i = 0; i < Qa.length; i += 3) { const r1 = Math.hypot(Qa[i], Qa[i + 2]), r0 = Math.hypot(prevQ[i], prevQ[i + 2]); dr.push(Math.abs(r1 - r0)); dy.push(Math.abs(Qa[i + 1] - prevQ[i + 1])); dta.push(Math.abs(Math.atan2(Qa[i + 2], Qa[i]) - Math.atan2(prevQ[i + 2], prevQ[i])) % (2 * Math.PI) * Math.min(r0, r1)); } for (const A of [dr, dy, dta]) A.sort((x, y) => x - y); vq = [dr, dy, dta].map((A) => +(A[Math.floor(A.length * 0.99)] * 1000).toFixed(1)); } prevQ = Float32Array.from(Qa);
      let sp = 0; if (prevLip) { const d = []; for (let a = 0; a < NB; a++) d.push(Math.abs(L[a] - prevLip[a])); d.sort((x, y) => x - y); sp = d[Math.floor(d.length * 0.99)]; } prevLip = Float32Array.from(L);
      // her drawn points in ring-local (P.lv is set while near)
      let her = null; if (P.lv && P.has !== undefined) { const lv = P.lv, R = new Float32Array(NBIN); let ymin = 9, ymax = -9, nIn = 0;
        for (let i = 0; i < lv.length; i += 3) { if (lv[i] === 0 && lv[i+1] === 0 && lv[i+2] === 0) continue; const x = lv[i], y = lv[i + 1], z = lv[i + 2]; const r = Math.hypot(x, z); if (r > 0.6) continue; ymin = Math.min(ymin, y); ymax = Math.max(ymax, y);
          if (Math.abs(y) < 0.02) { nIn++; const b = Math.floor(((Math.atan2(z, x) / (2 * Math.PI)) % 1 + 1) % 1 * NBIN); if (r > R[b]) R[b] = r; } }
        const gaps = []; for (let b = 0; b < NBIN; b++) { if (R[b] <= 0) continue; const a = Math.round((b + 0.5) / NBIN * NB); gaps.push(L[a] - R[b]); } gaps.sort((x, y) => x - y);
        let hr = 0, nb = 0; for (let b = 0; b < NBIN; b++) if (R[b] > 0) { hr += R[b]; nb++; }
        her = { ymin: +ymin.toFixed(3), ymax: +ymax.toFixed(3), nIn, hr: nb ? +(hr / nb).toFixed(3) : 0, nb, gmed: gaps.length ? +gaps[gaps.length >> 1].toFixed(3) : null, gmin: gaps.length ? +gaps[0].toFixed(3) : null, gmax: gaps.length ? +gaps[gaps.length - 1].toFixed(3) : null }; }
      rows.push([+s.t.toFixed(3), +lm.toFixed(3), +lmin.toFixed(3), +lmax.toFixed(3), +(sp * 1000).toFixed(1), her, +(vp * 1000).toFixed(1), vq]); }
    out[k] = rows; }
  return JSON.stringify(out); })()
