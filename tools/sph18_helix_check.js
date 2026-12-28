// sph18 r22: the waist helix (snaptrap-tentbind) per frame, 112-137, continuous playback: its top edge in qa19_coil_height's frame (R.spine local y, m; 0 = navel - 2 cm), frames over 0, and the median gap from its drawn rings (thicker than 12 mm) to her body proxy. node tools/page_eval.js --html snaptrap.html [--models ps1|detailed] tools/sph18_helix_check.js
(() => { const s = window.__st, D = s.dbg; s.start('play'); s.S.hand = 0; s.manual(true); s.stepTo(112); s.stepTo(112); s.play(true); const v = new D.THREE.Vector3(); let worst = -9, wt = 0, over = 0, n = 0; const meds = []; let nAll = 0, nThin = 0;
  const sd = window.__clip && window.__clip.sd; 
  while (s.t < 137) { s.tick(1000/60); D.char.updateMatrixWorld(true); const S = window.__tent.samples(); let fm = -9; const g = [];
    if (window.__clip.proxy) window.__clip.proxy();
    for (let i = 0; i < S.length; i += 6) { if (!(S[i + 4] & 2)) continue; const T = window.__tent.tents.find((q) => q.i === S[i + 5]); if (T.key !== 'W') continue; const r = S[i + 3]; nAll++; if (r < 0.012) nThin++; else g.push(window.__clip.sd(S[i], S[i + 1], S[i + 2]) - r); v.set(S[i], S[i + 1], S[i + 2]); D.R.spine.worldToLocal(v); if (Math.hypot(v.x, v.z) > .45 || v.y > .6 || v.y < -.5) continue; if (v.y + r > fm) fm = v.y + r; }
    if (fm > -9) { n++; if (fm > worst) { worst = fm; wt = s.t; } if (fm > 0.0) over++; if (g.length) { g.sort((a, b) => a - b); meds.push(g[g.length >> 1]); } } }
  meds.sort((a, b) => a - b);
  return JSON.stringify({ frames: n, worst_top_y: +worst.toFixed(3), at: +wt.toFixed(2), frames_over_navel_minus_2cm: over, gap_median_mm: Math.round(1000 * meds[meds.length >> 1]), thin_pct: Math.round(100 * nThin / nAll), gap_p75_mm: Math.round(1000 * meds[Math.floor(meds.length * 0.75)]) }); })()
