// sph18 r20: the waist coil's top edge per frame, 112-137, in qa19_coil_height's frame (R.spine local y, m); continuous playback. node tools/page_eval.js --html snaptrap.html [--models ps1] tools/sph18_wcap_check.js
(() => { const s = window.__st, D = s.dbg; s.start('play'); s.S.hand = 0; s.manual(true); s.stepTo(112); s.stepTo(112); s.play(true); const v = new D.THREE.Vector3(); let worst = -9, wt = 0, over = 0, n = 0; const per = {};
  while (s.t < 137) { s.tick(1000/60); D.char.updateMatrixWorld(true); const S = window.__tent.samples(); let fm = -9, fk = '';
    for (let i = 0; i < S.length; i += 6) { if (!(S[i + 4] & 2)) continue; const T = window.__tent.tents.find((q) => q.i === S[i + 5]); v.set(S[i], S[i + 1], S[i + 2]); const r = S[i + 3]; D.R.spine.worldToLocal(v); if (Math.hypot(v.x, v.z) > .45 || v.y > .6 || v.y < -.5) continue; const top = v.y + r; if (T.key === 'W' && top > fm) { fm = top; } }
    if (fm > -9) { n++; if (fm > worst) { worst = fm; wt = s.t; } if (fm > 0.22) over++; } }
  return JSON.stringify({ frames_with_W_wound: n, worst_top_y: +worst.toFixed(3), at: +wt.toFixed(2), frames_over_0_22: over }); })()
