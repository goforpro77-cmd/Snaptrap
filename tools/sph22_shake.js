// sph18 r22c: the sphincter rims' SHAKE (not speed), per phase, continuous playback. Per rim vertex, its radius from the ring's axis r (axial
// motion left out): reversal = |r(t+1) - 2 r(t) + r(t-1)| (mm), and flips = sign changes of its radial velocity (moves under 0.5 mm/frame
// ignored), per second. Frames at camera cuts (the lens jumping > 0.15 m in a frame) are left out and the history restarts after them.
// Out: per ring and phase, reversal p50/p95/p99 over vertex-frames, and flips/s p50/p95/p99 over vertices.
// node tools/page_eval.js --html snaptrap.html [--models ps1|detailed] tools/sph22_shake.js
(() => { const s = window.__st, D = s.dbg, SP = window.__sph, EPS = 0.0005;
  const PH = { thr: [['entry', 24.6, 26.5], ['hold', 26.5, 30.9], ['exit', 30.9, 31.6]], car: [['pre', 55.0, 56.7], ['entry', 56.7, 58.5], ['hold', 58.5, 67.3], ['exit', 67.3, 69.0]] };
  const out = {};
  for (const k of ['thr', 'car']) { const ph = PH[k], t0 = ph[0][1], t1 = ph[ph.length - 1][2];
    s.start('play'); s.S.hand = 0; s.manual(true); s.stepTo(t0 - 1.5); s.stepTo(t0 - 1.5); s.play(true); while (s.t < t0) s.tick(1000 / 60);
    let r1 = null, r2 = null, v1 = null, sg = null, pc = null, pi = -1, acc = [], fl = null, tin = 0; const res = {};
    const close = () => { if (pi < 0) return; const a = acc.sort((x, y) => x - y), q = (A, p) => A.length ? +(A[Math.min(A.length - 1, Math.floor(A.length * p))] * 1000).toFixed(2) : null;
      const f = fl ? Array.from(fl).map((c) => c / Math.max(tin, 1e-6)).sort((x, y) => x - y) : [], qf = (p) => f.length ? +f[Math.min(f.length - 1, Math.floor(f.length * p))].toFixed(2) : null;
      res[ph[pi][0]] = { rev50: q(a, 0.5), rev95: q(a, 0.95), rev99: q(a, 0.99), flips50: qf(0.5), flips95: qf(0.95), flips99: qf(0.99), secs: +tin.toFixed(2) }; };
    while (s.t < t1) { const tp = s.t; s.tick(1000 / 60); const t = s.t, dt = t - tp; let i = ph.findIndex((p) => t >= p[1] && t < p[2]); if (i < 0) continue;
      if (i !== pi) { close(); pi = i; acc = []; fl = null; tin = 0; }
      const C = D.cam.position.clone(), cut = pc && C.distanceTo(pc) > 0.15; pc = C;
      const P = SP[k].collar && SP[k].collar.ps; if (!P || !P.mesh.visible) { r1 = r2 = v1 = null; continue; }
      const Q = P.mesh.geometry.attributes.position.array, n = Q.length / 3, r = new Float32Array(n); for (let j = 0; j < n; j++) r[j] = Math.hypot(Q[j * 3], Q[j * 3 + 2]);
      if (cut) { r1 = r2 = v1 = null; }
      if (!fl || fl.length !== n) { fl = new Uint16Array(n); sg = new Int8Array(n); }
      if (r1 && r1.length === n) { tin += dt; for (let j = 0; j < n; j++) { const v = r[j] - r1[j]; if (Math.abs(v) > EPS) { const g = v > 0 ? 1 : -1; if (sg[j] && g !== sg[j]) fl[j]++; sg[j] = g; } }
        if (r2 && r2.length === n) for (let j = 0; j < n; j++) acc.push(Math.abs(r[j] - 2 * r1[j] + r2[j])); }
      else sg.fill(0);
      r2 = r1; r1 = r; }
    close(); out[k] = res; }
  return JSON.stringify(out); })()
