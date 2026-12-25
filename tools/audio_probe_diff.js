#!/usr/bin/env node
/* Round 20 (snd20): compare two audio_probe runs on scene time, B's times shifted by the film's inserts (the reference film with both beats
   off, moved 36.5 s later after 76.48 s). Prints: cues only in A / only in B / moved (outside the inserts), and per scene second the RMS and
   bed-parameter differences over a threshold.
   usage: node tools/audio_probe_diff.js <A probe.json (inserts on)> <B probe.json (off)> [--db 3] [--from 0] [--to 999] */
const fs = require('fs'); const [fa, fb, ...r] = process.argv.slice(2); const o = { db: '3', from: '0', to: '999' }; for (let i = 0; i < r.length; i += 2) o[r[i].slice(2)] = r[i + 1];
const A = JSON.parse(fs.readFileSync(fa)), B = JSON.parse(fs.readFileSync(fb));
const ins = [[A.info.T_EVB0, A.info.EVB_X - (B.info.EVB_X || 0)], [A.info.T_EVS0, A.info.EVS_X - (B.info.EVS_X || 0)]].filter((x) => x[0] !== null && x[1] > 0);
const b2a = (t) => { let u = t; for (const [at, len] of ins) if (u > at) u += len; return u; }, inIns = (t) => ins.some(([at, len]) => t > at - 0.01 && t <= at + len + 0.01);
console.log(`inserts in A not in B: ${ins.map((x) => `${x[1]} s @ ${x[0].toFixed(2)}`).join(', ') || 'none'}`);
const key = (c) => c[2] + '|' + (c[4] || ''), ca = A.cues.filter((c) => !inIns(c[1])), cb = B.cues.map((c) => [c[0], b2a(c[1]), ...c.slice(2)]), used = new Set(), onlyB = [], moved = [];
for (const c of cb) { let best = -1, bd = 0.35; ca.forEach((d, i) => { if (used.has(i) || key(d) !== key(c)) return; const dd = Math.abs(d[1] - c[1]); if (dd < bd) { bd = dd; best = i; } }); if (best < 0) onlyB.push(c); else { used.add(best); if (bd > 0.03) moved.push([c[1], ca[best][1], c[2]]); } }
const onlyA = ca.filter((_, i) => !used.has(i));
const f = (c) => `${c[2]}@${c[1].toFixed(2)}`;
console.log(`cues: A ${A.cues.length} (${A.cues.length - ca.length} inside the inserts), B ${B.cues.length}`);
console.log(`only in A, outside the inserts (${onlyA.length}): ${onlyA.map(f).join(' ')}`); console.log(`only in B (${onlyB.length}): ${onlyB.map(f).join(' ')}`); console.log(`moved > 30 ms (${moved.length}): ${moved.map((m) => `${m[2]} ${m[0].toFixed(2)}->${m[1].toFixed(2)}`).join(', ')}`);
// per scene second: mean of the rows whose scene time falls in it
const bin = (P, map) => { const M = new Map(); for (const r of P.rows) { if (r.p && r.p.paused) continue; const k = Math.floor(map(r.t)); if (!M.has(k)) M.set(k, []); M.get(k).push(r); } return M; };
const MA = bin(A, (t) => t), MB = bin(B, b2a), avg = (L, g) => L.reduce((s, x) => s + g(x), 0) / L.length, th = +o.db; let n = 0;
console.log(`\nscene s (A)   rmsA   rmsB   d     bed parameters that differ by > 0.15 (A / B)`);
for (const k of [...MA.keys()].sort((x, y) => x - y)) { if (k < +o.from || k > +o.to || !MB.has(k) || inIns(k) || inIns(k + 1)) continue; const a = MA.get(k), b = MB.get(k), ra = avg(a, (x) => x.rms), rb = avg(b, (x) => x.rms), dp = [];
  if (a[0].p && b[0].p) for (const q in a[0].p) { if (q === 'heartRate' || q === 'paused') continue; const va = avg(a, (x) => x.p[q]), vb = avg(b, (x) => x.p[q]); if (Math.abs(va - vb) > 0.15) dp.push(`${q} ${va.toFixed(2)}/${vb.toFixed(2)}`); }
  if (Math.abs(ra - rb) > th || dp.length) { n++; console.log(`${String(k).padStart(6)}      ${ra.toFixed(1).padStart(6)} ${rb.toFixed(1).padStart(6)} ${(ra - rb).toFixed(1).padStart(5)}   ${dp.join(', ')}`); } }
console.log(`${n} scene seconds differ`);
// the bed parameters at 10 Hz on A's scene time (B's shifted), outside the inserts: runs where one differs by more than --pd (0.12)
if (A.ptrace && B.ptrace) { const pd = +(o.pd || 0.12), K = A.ptrace.keys, at = (P, map) => { const R = P.rows.map((r) => [map(r[0]), ...r.slice(1)]).filter((r, i, a) => i === 0 || r[0] > a[i - 1][0] + 1e-6); return (t, j) => { let lo = 0, hi = R.length - 1; if (t <= R[0][0]) return R[0][j]; if (t >= R[hi][0]) return R[hi][j]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R[m][0] <= t) lo = m; else hi = m; } const u = (t - R[lo][0]) / (R[hi][0] - R[lo][0]); return R[lo][j] + (R[hi][j] - R[lo][j]) * u; }; };
  const fa2 = at(A.ptrace, (t) => t), fb2 = at(B.ptrace, b2a), t1 = Math.min(A.to, +o.to); console.log(`\nbed parameters, A vs B shifted (10 Hz, |d| > ${pd}; heartRate > 12):`);
  K.forEach((k, j) => { if (k === 'paused') return; let run = null; const runs = [], lim = k === 'heartRate' ? 12 : pd;
    for (let t = Math.max(+o.from, A.from); t <= t1; t += 0.1) { const skip = inIns(t) || inIns(t + 0.3) || inIns(t - 0.3), a = fa2(t, j + 1), b = fb2(t, j + 1), d = Math.abs(a - b) > lim && !skip;
      if (d) { if (!run) run = [t, t, a, b, 0]; run[1] = t; if (Math.abs(a - b) > run[4]) { run[4] = Math.abs(a - b); run[2] = a; run[3] = b; } } else if (run) { if (run[1] - run[0] >= 0.2) runs.push(run); run = null; } }
    if (run) runs.push(run); if (runs.length) console.log(`  ${k.padEnd(10)} ${runs.map((r) => `${r[0].toFixed(1)}-${r[1].toFixed(1)} (${r[2].toFixed(2)} / ${r[3].toFixed(2)})`).join('  ')}`); }); }
