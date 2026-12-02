#!/usr/bin/env node
/* Her motion, per frame: an anatomy check of the whole performance.
   Steps every frame at 60 Hz (window.__st.stepTo: pose, rig post-pass, creature pass, secondary springs exactly as drawn; the GPU draw is
   stubbed out, so it runs at CPU speed) through --t0..--t1 and the escape branches (escapeNow(13) "escaped", escapeNow(16.6) "clawed"),
   and measures, per frame, in each bone's parent frame:
     elbow / knee   flexion (deg, + = the natural way), sideways bend off the hinge (lat), twist about the forearm / shin
     shoulder       how far the upper arm points behind the body plane (back), twist about the arm
     hip            flexion (+ forward), abduction (+ out), twist about the thigh
     wrist / ankle  flexion and deviation of the hand; the foot's pitch (+ toes down), turn and roll against the shin
     spine / head   flexion, twist and side bend (spine against the pelvis, head against the neck), the pelvis twist
     tail / ears / hair   each bone's angle off its rest
     flips          the knee's and the elbow's bend direction (where the joint points) turning by more than 35 deg in one frame
     spikes         per bone, angular speed (rad/s) and angular acceleration (rad/s^2, the 2nd difference of the local rotation);
                    hands, feet, head and the root: linear speed and acceleration (teleports, snaps)
     jerk / profile per second of scene time, p95 jerk (m/s^3) of her hips, hands, head and of the directed lens (cuts left out)
     slide          a foot whose sole is on the clearing floor moving sideways (m/s) while the other measures say it is planted
   Frames where she is hidden are skipped. Prints, per window (the acts and sections, from the page's T_*), the limit breaks and the worst
   frames per measure; --json writes every row; --csv a flat per-frame table.
   usage: node tools/motion_check.js --html snaptrap.html [--models ps1] [--t0 0] [--t1 T_END] [--fps 60] [--esc 13,16.6|none]
                                     [--json out.json] [--top 8] [--quiet]
   exit code 1 when a hard limit is broken (see LIM) or the page throws. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, t0: '0', t1: null, fps: '60', esc: '13,16.6', json: null, top: '8', csv: null }, flags = {};
for (let i = 0; i < a.length; i++) { if (['--quiet'].includes(a[i])) flags[a[i].slice(2)] = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }

/* hard limits (deg unless noted): a frame past one of these is a "break" */
const LIM = {
  elFlex: [-6, 150], elLat: 18, knFlex: [-6, 150], knLat: 14, knTw: 40,
  wrFlex: 80, wrDev: 40, shBack: [-100, 60], shTw: 110,
  hpFlex: [-35, 135], hpAbd: [-35, 70], hpTw: 55,
  anPitch: [-45, 60], anTurn: 35, anRoll: 35,
  spFlex: [-40, 75], spTw: 50, spSide: 40, pvTw: 50,
  hdPitch: [-65, 70], hdYaw: 85, hdRoll: 45, yawTot: 110,
  tail: 55, ear: 60, hair: 75,
  flip: 35,
  angAcc: 1500,    // rad/s^2 on a body joint (not tail / hair / ears)
  linAcc: 120,     // m/s^2 on a hand / foot / head
  slide: 0.25,     // m/s
};

const PAGE = String.raw`
window.__mc = (() => {
  const d = window.__st.dbg, THREE = d.THREE, V = THREE.Vector3, Q = THREE.Quaternion, R = d.R, char = d.char;
  const D = 180 / Math.PI, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), DN = new V(0, -1, 0);
  const tw = (q, ax) => { const p = q.x * ax.x + q.y * ax.y + q.z * ax.z; let w = q.w, pp = p; if (w < 0) { w = -w; pp = -p; } return 2 * Math.atan2(pp, w) * D; };   // signed twist about ax
  const ang = (q) => 2 * Math.acos(Math.min(1, Math.abs(q.w))) * D;
  const BON = { pelvis: R.pelvis, spine: R.spine, neck: R.neck, head: R.head, shL: R.armL.sh, elL: R.armL.el, hdL: R.armL.hand, shR: R.armR.sh, elR: R.armR.el, hdR: R.armR.hand,
    hpL: R.legL.hp, knL: R.legL.kn, ftL: R.legL.ft, hpR: R.legR.hp, knR: R.legR.kn, ftR: R.legR.ft };
  R.tail.forEach((b, i) => { BON['tail' + i] = b; }); R.ears.forEach((b, i) => { BON['ear' + i] = b; }); R.hair.forEach((b, i) => { BON['hair' + i] = b; });
  const NAMES = Object.keys(BON);
  const rest = {}; for (const n of NAMES) { const b = BON[n]; rest[n] = (b.userData.rest0 || b.userData.rest || null); }
  const PTS = { cam: () => d.cam.getWorldPosition(new V()), hips: () => R.pelvis.getWorldPosition(new V()), root: () => char.getWorldPosition(new V()), handL: () => R.armL.hand.getWorldPosition(new V()), handR: () => R.armR.hand.getWorldPosition(new V()),
    footL: () => R.legL.ft.localToWorld(new V(0, -0.059, 0.05)), footR: () => R.legR.ft.localToWorld(new V(0, -0.059, 0.05)), head: () => R.head.localToWorld(new V(0, 0.1, 0.02)) };
  let H = null;   // history: previous frames' local quats and points
  function reset() { H = null; }
  const dirIn = (q, v) => v.clone().applyQuaternion(q);
  const unw = (x) => (x < -90 ? x + 360 : x);   // a hinge folded past 180 reads as > 180, not as a hyperextension
  const swA = (f, r) => Math.acos(Math.max(-1, Math.min(1, f.dot(r)))) * D;
  function measure(t, dt) {
    const o = { t: +t.toFixed(4), vis: char.visible ? 1 : 0 };
    const lq = {}; for (const n of NAMES) lq[n] = BON[n].quaternion.clone();
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? -1 : 1, A = s === 'L' ? R.armL : R.armR, L = s === 'L' ? R.legL : R.legR;
      // elbow: forearm direction in the upper arm's frame (rest: straight down -Y, the hinge about X, flexing toward +Z)
      let f = dirIn(A.el.quaternion, DN); o['elFlex' + s] = unw(Math.atan2(f.z, -f.y) * D); o['elLat' + s] = Math.asin(Math.max(-1, Math.min(1, f.x))) * D;
      // wrist
      f = dirIn(A.hand.quaternion, DN); o['wrFlex' + s] = Math.atan2(f.z, -f.y) * D; o['wrDev' + s] = Math.asin(Math.max(-1, Math.min(1, f.x))) * D;
      // shoulder: the upper arm in the spine's frame; twist about the arm relative to the shortest swing from hanging
      const qs = A.sh.quaternion; f = dirIn(qs, DN); o['shBack' + s] = Math.asin(Math.max(-1, Math.min(1, -f.z))) * D; o['shUp' + s] = Math.acos(Math.max(-1, Math.min(1, -f.y))) * D;
      { const sw = new Q().setFromUnitVectors(DN, f), tq = sw.clone().invert().multiply(qs); o['shTw' + s] = o['shUp' + s] < 150 ? tw(tq, Y) : 0; }
      // knee: shin direction in the thigh's frame (flexing toward -Z)
      f = dirIn(L.kn.quaternion, DN); o['knFlex' + s] = unw(Math.atan2(-f.z, -f.y) * D); o['knLat' + s] = Math.asin(Math.max(-1, Math.min(1, f.x))) * D;
      { const sw = new Q().setFromUnitVectors(DN, f), tq = sw.clone().invert().multiply(L.kn.quaternion); o['knTw' + s] = tw(tq, Y); }
      // hip: the thigh in the pelvis's frame
      const qh = L.hp.quaternion; f = dirIn(qh, DN); o['hpFlex' + s] = Math.atan2(f.z, -f.y) * D; o['hpAbd' + s] = Math.asin(Math.max(-1, Math.min(1, sg * f.x))) * D;
      { const sw = new Q().setFromUnitVectors(DN, f), tq = sw.clone().invert().multiply(qh); o['hpTw' + s] = swA(f, DN) < 140 ? sg * tw(tq, Y) : 0; }   // + = toes out
      // ankle: the toe line (+Z) and the sole's normal in the shin's frame
      const qf = L.ft.quaternion, toe = dirIn(qf, Z), up = dirIn(qf, Y);
      o['anPitch' + s] = Math.atan2(-toe.y, toe.z) * D; o['anTurn' + s] = sg * Math.atan2(toe.x, toe.z) * D;
      { const sw = new Q().setFromUnitVectors(Z, toe), tq = sw.clone().invert().multiply(qf); o['anRoll' + s] = swA(toe, Z) < 140 ? sg * tw(tq, Z) : 0; }
      // where the knee / elbow points, in the pelvis / spine frame (for flips)
      const pq = R.pelvis.getWorldQuaternion(new Q()).invert(), sq = R.spine.getWorldQuaternion(new Q()).invert();
      const kn = new V(0, 0, 1).applyQuaternion(L.hp.getWorldQuaternion(new Q())).applyQuaternion(pq);
      const eb = new V(0, 0, -1).applyQuaternion(A.sh.getWorldQuaternion(new Q())).applyQuaternion(sq);
      o['kDir' + s] = kn.toArray().map((x) => +x.toFixed(4)); o['eDir' + s] = eb.toArray().map((x) => +x.toFixed(4));
      o['kFwd' + s] = Math.atan2(sg * kn.x, kn.z) * D;   // + = the knee turned out
    }
    // spine, pelvis, head
    { const e = new THREE.Euler().setFromQuaternion(R.spine.quaternion, 'XYZ'); o.spFlex = e.x * D; o.spTw = e.y * D; o.spSide = e.z * D; }
    { o.pvTw = tw(R.pelvis.quaternion, Y); }
    { const qh = R.neck.quaternion.clone().multiply(R.head.quaternion), e = new THREE.Euler().setFromQuaternion(qh, 'YXZ'); o.hdPitch = e.x * D; o.hdYaw = e.y * D; o.hdRoll = e.z * D; o.yawTot = o.hdYaw + o.spTw + o.pvTw; }
    // tail / ears / hair: angle off rest (rest = identity for the tail and hair, the bind rotation for the ears)
    let tm = 0, ti = -1; R.tail.forEach((b, i) => { if (!i) return; const a = ang(b.quaternion); if (a > tm) { tm = a; ti = i; } }); o.tail = tm; o.tailI = ti;
    o.ear = 0; R.ears.forEach((b) => { const r0 = b.userData.rest0 || b.userData.rest; const q = r0 ? r0.clone().invert().multiply(b.quaternion) : b.quaternion; o.ear = Math.max(o.ear, ang(q)); });
    o.hair = 0; R.hair.forEach((b) => { o.hair = Math.max(o.hair, ang(b.quaternion)); });
    // spikes
    const pts = {}; for (const k in PTS) pts[k] = PTS[k]();
    o.w = {}; o.al = {}; o.v = {}; o.ac = {}; o.jk = {}; const acc = {};
    if (H && H.dt > 0) {
      for (const n of NAMES) {
        const q0 = H.q[n], q1 = lq[n]; const d1 = q1.clone().multiply(q0.clone().invert()), w1 = ang(d1) / D / dt; o.w[n] = +w1.toFixed(2);
        if (H.qq) { const d0 = q0.clone().multiply(H.qq[n].clone().invert()); const dd = d1.clone().multiply(d0.clone().invert()); o.al[n] = +(ang(dd) / D / (dt * H.dt)).toFixed(1); }
      }
      for (const k in pts) { const v1 = pts[k].clone().sub(H.p[k]).divideScalar(dt); o.v[k] = +v1.length().toFixed(3); if (H.v) { const a1 = v1.clone().sub(H.v[k]).divideScalar(dt); acc[k] = a1; o.ac[k] = +a1.length().toFixed(2); if (H.a && H.a[k]) o.jk[k] = +a1.clone().sub(H.a[k]).divideScalar(dt).length().toFixed(0); } pts[k].vel = v1; }
    }
    // feet on the floor: both sole points within 12 mm of the clearing floor and outside the pit
    o.slide = {}; const T = d.T;
    if (t < T.T_IN - 0.4) for (const s of ['L', 'R']) { const L = s === 'L' ? R.legL : R.legR, a = L.ft.localToWorld(new V(0, -0.059, 0.16)), b = L.ft.localToWorld(new V(0, -0.059, -0.07));
      const g = (p) => p.y - d.groundH(p.x, p.z); if (g(a) < 0.012 && g(b) < 0.012 && Math.hypot(a.x - d.PIT.x, a.z - d.PIT.z) > d.world.RIM + 0.15 && H && H.sole && H.sole[s]) {
        const m = a.clone().add(b).multiplyScalar(0.5), m0 = H.sole[s]; o.slide[s] = +(Math.hypot(m.x - m0.x, m.z - m0.z) / dt).toFixed(3); }
    }
    const sole = {}; for (const s of ['L', 'R']) { const L = s === 'L' ? R.legL : R.legR; sole[s] = L.ft.localToWorld(new V(0, -0.059, 0.16)).add(L.ft.localToWorld(new V(0, -0.059, -0.07))).multiplyScalar(0.5); }
    const vels = {}; for (const k in pts) vels[k] = pts[k].vel || null;
    H = { q: lq, qq: H ? H.q : null, p: pts, v: H && Object.values(vels).every(Boolean) ? vels : (H ? vels : null), dt, sole };
    if (H.v && !Object.values(H.v).every(Boolean)) H.v = null;
    H.a = Object.keys(acc).length ? acc : null;
    for (const k of Object.keys(o)) if (typeof o[k] === 'number') o[k] = +o[k].toFixed(2);
    return o;
  }
  function run(t0, n, dt) { const out = []; for (let i = 0; i < n; i++) { const t = t0 + i * dt; window.__st.stepTo(t); out.push(measure(t, dt)); } return out; }
  return { run, reset, measure, names: NAMES };
})();
`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 480, height: 270 } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1000);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); s.cine(); })()`);
  await p.evaluate(PAGE);
  await p.evaluate(() => { const r = window.__st.dbg.renderer; r.render = () => {}; });   // CPU only: the frame runs, nothing is drawn
  const TT = await p.evaluate(() => Object.assign({}, window.__st.dbg.T));
  const allT = await p.evaluate(() => { const o = {}; try { Object.assign(o, window.__st.dbg.world.T_ALL || {}); } catch (e) {} return o; });
  Object.assign(TT, allT);
  const T_END = TT.T_END || 72.45;
  const fps = +opt.fps, dt = 1 / fps, t0 = +opt.t0, t1 = opt.t1 !== null ? (TT[opt.t1] ?? +opt.t1) : T_END;
  async function sweep(a0, a1, pre) {
    await p.evaluate(() => window.__mc.reset());
    if (pre !== undefined) await p.evaluate(pre);
    const N = Math.floor((a1 - a0) / dt + 1e-6) + 1, rows = [];
    for (let i0 = 0; i0 < N; i0 += 120) { const n = Math.min(120, N - i0); const part = await p.evaluate(([s, n, dt]) => window.__mc.run(s, n, dt), [a0 + i0 * dt, n, dt]); rows.push(...part); if (!flags.quiet) process.stderr.write(`\r  ${(a0 + (i0 + n) * dt).toFixed(2)} s`); }
    if (!flags.quiet) process.stderr.write('\n');
    return rows;
  }
  const runs = [];
  runs.push({ name: 'main', rows: await sweep(t0, t1) });
  if (opt.esc !== 'none') for (const e of opt.esc.split(',').map(Number)) {
    // escape: play the canonical film up to the escape a second ahead (springs settled), then trigger it and play 6 s
    await p.evaluate(() => window.__mc.reset());
    await p.evaluate(([e, dt]) => { for (let t = e - 1; t < e - 1e-6; t += dt) window.__st.stepTo(t); window.__st.escapeNow(e); }, [e, dt]);
    const rows = await p.evaluate(([e, dt]) => window.__mc.run(e, Math.round(6 / dt), dt), [e, dt]);
    runs.push({ name: 'esc' + e + ':' + await p.evaluate(() => window.__st.branch), rows });
    await p.evaluate(() => { window.__st.setT(0); });
  }
  await b.close();

  /* ---- windows ---- */
  const W = [['walk', 0, TT.T_BURST || 9.0], ['hunt', TT.T_BURST || 9.0, TT.T_HANG || 14.5], ['maw', TT.T_HANG || 14.5, TT.T_IN], ['throat*', TT.T_IN, TT.T_SQUEEZE],
    ['gullet', TT.T_SQUEEZE, TT.T_VALVE], ['labyrinth', TT.T_VALVE, TT.T_CARDIA], ['cardia*', TT.T_CARDIA, TT.T_FALL], ['stomach', TT.T_FALL, TT.T_BLACK], ['end', TT.T_BLACK, 999]];
  const winOf = (t) => (W.find((w) => t >= w[1] && t < w[2]) || ['?'])[0];
  const BODY = /^(pelvis|spine|neck|head|sh|el|hd|hp|kn|ft)/;
  const checks = [];
  const rng = (k, lim) => (o) => { const v = o[k]; if (v === undefined) return null; if (Array.isArray(lim)) return v < lim[0] ? lim[0] - v : v > lim[1] ? v - lim[1] : 0; return Math.abs(v) > lim ? Math.abs(v) - lim : 0; };
  for (const s of ['L', 'R']) for (const k of ['elFlex', 'elLat', 'knFlex', 'knLat', 'knTw', 'wrFlex', 'wrDev', 'shBack', 'shTw', 'hpFlex', 'hpAbd', 'hpTw', 'anPitch', 'anTurn', 'anRoll']) checks.push([k + s, rng(k + s, LIM[k]), 'deg']);
  for (const k of ['spFlex', 'spTw', 'spSide', 'hdPitch', 'hdYaw', 'hdRoll', 'tail']) checks.push([k, rng(k, LIM[k]), 'deg']);
  const report = { limits: LIM, runs: [] };
  for (const run of runs) {
    const rows = run.rows.filter((o) => o.vis);
    // flips
    for (let i = 1; i < rows.length; i++) { const A = rows[i - 1], B = rows[i];
      for (const s of ['L', 'R']) {
        for (const [dk, fk, sgn] of [['kDir', 'knFlex', 1], ['eDir', 'elFlex', 1]]) { const a0 = A[dk + s], b0 = B[dk + s]; if (!a0 || !b0) continue;
          const bend = Math.min(A[fk + s], B[fk + s]); const c = a0[0] * b0[0] + a0[1] * b0[1] + a0[2] * b0[2]; B[(dk === 'kDir' ? 'kFlip' : 'eFlip') + s] = bend > 20 ? Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI : 0; } } }
    for (const s of ['L', 'R']) { checks.push(['kFlip' + s, (o) => (o['kFlip' + s] || 0) > LIM.flip ? o['kFlip' + s] - LIM.flip : 0, 'deg/frame']); checks.push(['eFlip' + s, (o) => (o['eFlip' + s] || 0) > LIM.flip ? o['eFlip' + s] - LIM.flip : 0, 'deg/frame']); }
    const res = { name: run.name, n: rows.length, windows: {} };
    for (const w of W) {
      const wr = rows.filter((o) => winOf(o.t) === w[0]); if (!wr.length) continue;
      const R = { frames: wr.length, breaks: {}, worst: {}, peaks: {} };
      for (const [k, fn] of checks) { let n = 0, wv = 0, wt = null, raw = null; for (const o of wr) { const x = fn(o); if (x > 0) { n++; if (x > wv) { wv = x; wt = o.t; raw = o[k]; } } } if (n) R.breaks[k] = { n, over: +wv.toFixed(1), t: wt, v: raw }; }
      // peaks: worst angular acceleration per body joint, linear acceleration per point, foot slide
      const top = +opt.top;
      const aj = []; for (const o of wr) for (const n in o.al) aj.push([o.al[n], n, o.t]);
      aj.sort((x, y) => y[0] - x[0]);
      R.peaks.angAccBody = aj.filter((x) => BODY.test(x[1])).slice(0, top); R.peaks.angAccSec = aj.filter((x) => !BODY.test(x[1])).slice(0, top);
      R.nAngAcc = aj.filter((x) => BODY.test(x[1]) && x[0] > LIM.angAcc).length;
      const la = []; for (const o of wr) for (const n in o.ac) if (n !== 'cam' && n !== 'hips') la.push([o.ac[n], n, o.t]); la.sort((x, y) => y[0] - x[0]); R.peaks.linAcc = la.slice(0, top); R.nLinAcc = la.filter((x) => !['root', 'cam', 'hips'].includes(x[1]) && x[0] > LIM.linAcc).length;
      const sl = []; for (const o of wr) for (const s in o.slide) sl.push([o.slide[s], s, o.t]); sl.sort((x, y) => y[0] - x[0]); R.peaks.slide = sl.slice(0, top); R.nSlide = sl.filter((x) => x[0] > LIM.slide).length;
      res.windows[w[0]] = R;
    }
    report.runs.push(res);
  }
  let hard = 0;
  for (const r of report.runs) {
    console.log(`\n=== ${r.name} (${r.n} visible frames @ ${fps} Hz) ===`);
    for (const [wn, R] of Object.entries(r.windows)) {
      const br = Object.entries(R.breaks).sort((x, y) => y[1].n * y[1].over - x[1].n * x[1].over);
      const nb = br.reduce((s, x) => s + x[1].n, 0); hard += nb + R.nAngAcc + R.nLinAcc + R.nSlide;
      console.log(`-- ${wn} (${R.frames} f): limit breaks ${nb} frame-joints, angAcc>${LIM.angAcc} ${R.nAngAcc}, linAcc>${LIM.linAcc} ${R.nLinAcc}, slide>${LIM.slide} ${R.nSlide}`);
      for (const [k, v] of br.slice(0, 14)) console.log(`   ${k.padEnd(9)} ${String(v.n).padStart(4)} f, worst ${v.v} (over by ${v.over}) at ${v.t}`);
      const f = (L) => L.map((x) => `${x[1]} ${x[0]}@${x[2]}`).join(', ');
      console.log(`   angAcc body: ${f(R.peaks.angAccBody.slice(0, 5))}`);
      console.log(`   angAcc sec : ${f(R.peaks.angAccSec.slice(0, 4))}`);
      console.log(`   linAcc     : ${f(R.peaks.linAcc.slice(0, 5))}`);
      if (R.peaks.slide.length) console.log(`   slide      : ${f(R.peaks.slide.slice(0, 4))}`);
    }
  }
  /* the per-second smoothness profile: p95 of the jerk (m/s^3, third difference of position at 60 Hz) of her hips, hands, head and the lens,
     per second of scene time (directed camera; a frame where the lens moves > 15 m/s is a cut and left out) */
  for (const run of runs) {
    console.log(`\n--- smoothness profile ${run.name}: p95 jerk per second (m/s^3)  [hips hands head cam]  (* = > 3x the film's median for that column)`);
    const rows = run.rows.filter((o) => o.vis && o.jk && Object.keys(o.jk).length), sec = new Map();
    for (const o of rows) { const k = Math.floor(o.t); if (!sec.has(k)) sec.set(k, { hips: [], hands: [], head: [], cam: [] }); const S = sec.get(k);
      if (o.jk.hips !== undefined) S.hips.push(o.jk.hips); S.hands.push(Math.max(o.jk.handL || 0, o.jk.handR || 0)); if (o.jk.head !== undefined) S.head.push(o.jk.head);
      if (o.jk.cam !== undefined && (o.v.cam || 0) < 15) S.cam.push(o.jk.cam); }
    const p95 = (a) => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(0.95 * b.length))]; };
    const P = [...sec.entries()].sort((a, b) => a[0] - b[0]).map(([k, S]) => [k, p95(S.hips), p95(S.hands), p95(S.head), p95(S.cam)]);
    const med = [1, 2, 3, 4].map((j) => { const a = P.map((r) => r[j]).sort((x, y) => x - y); return a[Math.floor(a.length / 2)] || 1; });
    for (const r of P) console.log(`   ${String(r[0]).padStart(3)} s ` + [1, 2, 3, 4].map((j) => (String(Math.round(r[j])) + (r[j] > 3 * med[j - 1] ? '*' : ' ')).padStart(8)).join(''));
    report.profile = report.profile || {}; report.profile[run.name] = P;
  }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify({ report, runs }, null, 0));
  if (errs.length) { console.log('\npage errors:'); errs.slice(0, 10).forEach((e) => console.log('  ' + e)); }
  console.log(`\nTOTAL flagged: ${hard}`);
  process.exit(errs.length || hard ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(3); });
