#!/usr/bin/env node
/* Tentacle check: every frame of the stomach's tentacles (12c) and the surface feelers (13_vines), as playback steps them.
   Scene time advances as play does: t += (1 / fps) * speed * slowAt(t) per frame, each frame one whole window.__st.stepTo.
   Per tentacle per frame (drawn rings, window.__tent):
     acc     acceleration of the drawn ring centres off her (w < 0.5): second difference over the DISPLAY frame time (m/s^2), p95 and max
     jerk    the change of that acceleration per display frame (m/s^3), max (snaps between poses show as jerk)
     kap     the sharpest bend of the drawn centre line off her: turning angle between consecutive segments (both >= 4 mm), deg, max
     coil    rings wound on her (w > 0.5): skin gap to her proxy (bodySD(c) - r): mean and max (how loose), min (into her)
     her     the deepest any drawn ring / midpoint goes into her proxy (bodySD - r, negative = through)
     wall    the deepest any ring (not the root's) goes through the stomach wall (window.__tent.wallGap - r)
     other   the nearest two different tentacles' skins come (distance - r1 - r2; negative = through each other)
     lens    the nearest any skin comes to the lens (m)
     strain  (round 16) the rope's segments off her (both ends free): |length / rest - 1| max (the solver's stretch error), and
             'rub': the free span's drawn length over its natural length (rest0: how far it is stretched / shrunk as a whole: rubber)
     slide   (round 16) the wound points' motion in the limb's own bone frame, frame to frame (mm per frame: a coil sliding on her limb)
     wander  (round 16) an idle tentacle's tip path (m/s) while it holds nothing and strikes at nothing
     hover   frames a tentacle that holds nothing and is not striking (idle: D.tipW <= 0.08, no limb) lingers within 0.15 m of her
   The feelers (--win surface): rope points of each vine (window.__anim.ropes): acc / jerk / kap, the deepest point into her proxy, and
   the straightness of the free span (window.__anim.ropesFree: chord / arc, 1 = a straight rod; frames over 0.98 counted).
   usage: node tools/tent_check.js --html snaptrap.html [--models ps1] [--win stomach|surface|t0,t1] [--fps 60] [--speed 1] [--cam cine|follow]
          [--rows] [--json out.json] [--top 12] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, fps: '60', speed: '1', win: 'stomach', cam: 'cine', json: null, top: '12', pre: '1.0' };
const flags = {}; for (let i = 0; i < a.length; i++) { if (a[i] === '--rows') flags.rows = true; else opt[a[i].replace(/^--/, '')] = a[++i]; }
const PAGE = `(() => {
  const D = window.__st.dbg, sd = D.bodySD, R = D.R; let prev = new Map(), prevL = new Map(), prevTip = new Map(); const curL = new Map(), curTip = new Map();
  function at(dtd) {
    const r = { t: +window.__st.t.toFixed(4), T: {}, V: null }, TE = window.__tent, cam = D.cam.position;
    D.updateBodyProxy();
    const cur = new Map();
    if (TE && TE.tents.some((T) => T.on && T.mesh.visible && T.mesh.parent && T.mesh.parent.visible)) {
      const live = [];
      for (const T of TE.tents) { if (!T.on || !T.mesh.visible || !T.mesh.parent.visible) continue; const RG = T.rings, n = RG.n, C = Float32Array.from(RG.c.subarray(0, n * 3)), Rr = Float32Array.from(RG.r.subarray(0, n)), Wt = Float32Array.from(RG.w.subarray(0, n));
        const sub = Math.round((T.rings.c.length / 3 - 1) / (T.n - 1)) || 1, o = { n, limb: T.D.limb || '', W: +(T.D.W || 0).toFixed(2), sc: +T.scale.toFixed(2) };
        // her / coil
        let her = 9, cg = [], free = 9;
        for (let j = 0; j < n; j++) { const q = j * 3, d = sd(C[q], C[q + 1], C[q + 2]) - Rr[j]; her = Math.min(her, d); if (Wt[j] > 0.5) cg.push(d); else free = Math.min(free, d);
          if (j < n - 1) her = Math.min(her, sd((C[q] + C[q + 3]) / 2, (C[q + 1] + C[q + 4]) / 2, (C[q + 2] + C[q + 5]) / 2) - (Rr[j] + Rr[j + 1]) / 2); }
        o.her = her; o.coil = cg.length ? [cg.reduce((s, x) => s + x, 0) / cg.length, Math.max(...cg), Math.min(...cg)] : null;
        // wall (not the root's first 3.5 points)
        let wall = 9; for (let j = Math.ceil(3.5 * sub); j < n; j++) { const q = j * 3, g = TE.wallGap(C[q], C[q + 1], C[q + 2]) - Rr[j]; wall = Math.min(wall, g); } o.wall = wall;
        let lens = 9; for (let j = 0; j < n; j++) { const q = j * 3; lens = Math.min(lens, Math.hypot(C[q] - cam.x, C[q + 1] - cam.y, C[q + 2] - cam.z) - Rr[j]); } o.lens = lens;
        // kinematics of the rings off her
        const pr = prev.get(T.key); let A = [], AF = [], J = 0, kap = 0;
        const Acc = new Float32Array(n * 3);
        if (pr && pr.n === n && pr.p2) for (let j = 1; j < n; j++) { const q = j * 3; for (let c = 0; c < 3; c++) Acc[q + c] = (C[q + c] - 2 * pr.p[q + c] + pr.p2[q + c]) / (dtd * dtd);
          if (Wt[j] > 0.5) continue; const am = Math.hypot(Acc[q], Acc[q + 1], Acc[q + 2]); A.push(am);
          let far = j >= 5; for (let d = -4; d <= 4 && far; d++) if (j + d >= 0 && j + d < n && Wt[j + d] > 0.5) far = false; if (far) AF.push(am);
          if (pr.acc) J = Math.max(J, Math.hypot(Acc[q] - pr.acc[q], Acc[q + 1] - pr.acc[q + 1], Acc[q + 2] - pr.acc[q + 2]) / dtd); }
        for (let j = 1; j < n - 1; j++) { if (Wt[j] > 0.5) continue; const q = j * 3, ax = C[q] - C[q - 3], ay = C[q + 1] - C[q - 2], az = C[q + 2] - C[q - 1], bx = C[q + 3] - C[q], by = C[q + 4] - C[q + 1], bz = C[q + 5] - C[q + 2];
          const la = Math.hypot(ax, ay, az), lb = Math.hypot(bx, by, bz); if (la < 0.004 || lb < 0.004) continue; const c = Math.max(-1, Math.min(1, (ax * bx + ay * by + az * bz) / (la * lb)));
          kap = Math.max(kap, Math.acos(c) * 180 / Math.PI); }
        A.sort((x, y) => x - y); AF.sort((x, y) => x - y); o.accF = AF.length ? AF[AF.length - 1] : null; o.acc = A.length ? [A[Math.floor(A.length * 0.95)], A[A.length - 1]] : null; o.jerk = pr && pr.acc ? J : null; o.kap = kap;
        { // round 16: strain, rubber, slide, wander
          const P = T.p, n0 = T.n; let st = 0, sp = 0, sq = 0, arc = 0, nat = 0; const kc = T.kc;
          for (let k = 3; k < n0 - 1; k++) { if (kc >= 0 && T.D.cut && k >= kc) break; if (T.pin[k] > 0 || T.pin[k + 1] > 0) continue; const q = k * 3, L = Math.hypot(P[q + 3] - P[q], P[q + 4] - P[q + 1], P[q + 5] - P[q + 2]);   // (free segments only: not the one onto a half-wound point)
            const e = Math.abs(L / T.rest[k] - 1); if (e > st) { st = e; o.stK = [k, +(T.n - 1 - (T.D.W || 0) * T.wn).toFixed(2), T.n, +(L / T.rest[k] - 1).toFixed(3)]; } sp = Math.max(sp, L / T.rest[k] - 1); sq = Math.max(sq, 1 - L / T.rest[k]); arc += L; nat += T.rest0[k]; }
          o.strain = st; o.stretch = sp; o.squash = sq; o.rub = nat > 0.05 ? arc / nat : null;
          const LB = { wristR: R.armR.el, wristL: R.armL.el, ankleR: R.legR.kn, ankleL: R.legL.kn, waist: R.spine }[T.D.limb || ''];
          let loc = null, sl = null;
          if (LB && T.D.W > 0.97) { const inv = new D.THREE.Matrix4().copy(LB.matrixWorld).invert(), v = new D.THREE.Vector3(); loc = [];
            for (let k = 0; k < n0; k++) if (T.pin[k] >= 1) { v.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]).applyMatrix4(inv); loc.push(k, v.x, v.y, v.z); }
            const pl = prevL.get(T.key); if (pl && pl.limb === T.D.limb) { let m = 0, c = 0, sum = 0; const M = new Map(); for (let i = 0; i < pl.loc.length; i += 4) M.set(pl.loc[i], i);
              for (let i = 0; i < loc.length; i += 4) { const j = M.get(loc[i]); if (j === undefined) continue; const d = Math.hypot(loc[i + 1] - pl.loc[j + 1], loc[i + 2] - pl.loc[j + 2], loc[i + 3] - pl.loc[j + 3]); m = Math.max(m, d); sum += d; c++; }
              if (c) sl = [sum / c, m]; } }
          curL.set(T.key, loc ? { limb: T.D.limb, loc } : null); o.slide = sl;
          const tip = (T.D.cut ? T.kc : n0 - 1) * 3, pt = prevTip.get(T.key); const idle = !T.D.limb && (T.D.tipW || 0) <= 0.08;
          o.wander = idle && pt ? Math.hypot(P[tip] - pt[0], P[tip + 1] - pt[1], P[tip + 2] - pt[2]) / dtd : null; curTip.set(T.key, [P[tip], P[tip + 1], P[tip + 2]]); }
        o.hov = !T.D.limb && (T.D.tipW || 0) <= 0.08 && free < 0.15 ? free : null;
        cur.set(T.key, { n, p: C, p2: pr && pr.n === n ? pr.p : null, acc: pr && pr.n === n && pr.p2 ? Acc : null });
        live.push([T.key, C, Rr, n]); r.T[T.key] = o; }
      // each other
      for (let x = 0; x < live.length; x++) for (let y = x + 1; y < live.length; y++) { const [ka, Ca, Ra, na] = live[x], [kb, Cb, Rb, nb] = live[y]; let m = 9;
        let wi = -1, wj = -1; for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const d = Math.hypot(Ca[i * 3] - Cb[j * 3], Ca[i * 3 + 1] - Cb[j * 3 + 1], Ca[i * 3 + 2] - Cb[j * 3 + 2]) - Ra[i] - Rb[j]; if (d < m) { m = d; wi = i; wj = j; } }
        if (m < 9) { const k = ka + '-' + kb, Ta = TE.tents.find((q) => q.key === ka), Tb = TE.tents.find((q) => q.key === kb); r.T[ka].other = Math.min(r.T[ka].other ?? 9, m); r.T[kb].other = Math.min(r.T[kb].other ?? 9, m);
          if (m < (r.oth ? r.oth[1] : 9)) r.oth = [k, m, wi + '/' + na + (Ta.rings.w[wi] > 0.5 ? 'W' : '') + ' ' + wj + '/' + nb + (Tb.rings.w[wj] > 0.5 ? 'W' : '')]; } }
    }
    const ropes = window.__anim && window.__anim.ropes ? window.__anim.ropes() : [];
    const ron = window.__anim && window.__anim.ropesOn ? window.__anim.ropesOn() : null;
    const rfree = window.__anim && window.__anim.ropesFree ? window.__anim.ropesFree() : null;   // (how many nodes from the root are the free span)   // (a hidden feeler is not measured: its first frame back read as a 5000-9800 m/s2 jump)
    const vis = (D.vines || []).map((v) => v.visible !== false);
    if (D.char.visible && !(TE && Object.keys(r.T).length)) { r.V = [];
      ropes.forEach((P, vi) => { const n = P.length / 3; if (!P.some((x, i) => i % 3 === 1 && Math.abs(x) < 1e3) || (ron && !ron[vi])) return; const key = 'v' + vi, pr = prev.get(key), C = Float32Array.from(P);
        let A = [], J = 0, kap = 0, her = 9; const Acc = new Float32Array(n * 3);
        if (pr && pr.p2) for (let j = 1; j < n; j++) { const q = j * 3; for (let c = 0; c < 3; c++) Acc[q + c] = (C[q + c] - 2 * pr.p[q + c] + pr.p2[q + c]) / (dtd * dtd); A.push(Math.hypot(Acc[q], Acc[q + 1], Acc[q + 2]));
          if (pr.acc) J = Math.max(J, Math.hypot(Acc[q] - pr.acc[q], Acc[q + 1] - pr.acc[q + 1], Acc[q + 2] - pr.acc[q + 2]) / dtd); }
        for (let j = 1; j < n - 1; j++) { const q = j * 3, ax = C[q] - C[q - 3], ay = C[q + 1] - C[q - 2], az = C[q + 2] - C[q - 1], bx = C[q + 3] - C[q], by = C[q + 4] - C[q + 1], bz = C[q + 5] - C[q + 2];
          const la = Math.hypot(ax, ay, az), lb = Math.hypot(bx, by, bz); if (la < 1e-4 || lb < 1e-4) continue; kap = Math.max(kap, Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by + az * bz) / (la * lb)))) / ((la + lb) / 2)); }
        for (let j = 0; j < n; j++) her = Math.min(her, sd(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]));
        let str = null; { const nf = Math.min(n, rfree && rfree[vi] ? rfree[vi] : n); if (nf >= 4) { let arc = 0; for (let j = 1; j < nf; j++) arc += Math.hypot(C[j * 3] - C[j * 3 - 3], C[j * 3 + 1] - C[j * 3 - 2], C[j * 3 + 2] - C[j * 3 - 1]);
          const q = (nf - 1) * 3; str = arc > 1e-4 ? Math.hypot(C[q] - C[0], C[q + 1] - C[1], C[q + 2] - C[2]) / arc : null; } }   // (round 12: straightness of the free span, chord / arc: 1 = a straight rod)
        A.sort((x, y) => x - y); r.V.push({ k: key, acc: A.length ? [A[Math.floor(A.length * 0.95)], A[A.length - 1]] : null, jerk: pr && pr.acc ? J : null, kap, her, str });
        cur.set(key, { n, p: C, p2: pr ? pr.p : null, acc: pr && pr.p2 ? Acc : null }); }); }
    prev = cur; prevL = new Map(curL); curL.clear(); prevTip = new Map(curTip); curTip.clear(); return r;
  }
  window.__tc = { at, reset() { prev = new Map(); prevL = new Map(); prevTip = new Map(); } };
})();`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (process.env.SNAPTRAP_GUTCUT) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutcut', m); } catch (e) {} }, process.env.SNAPTRAP_GUTCUT);   // (env SNAPTRAP_GUTCUT=tight|classic|longtake|handheld: round 15, 14_camera)
  if (process.env.SNAPTRAP_BOLDSTO) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-sto', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDSTO);   // (env SNAPTRAP_BOLDSTO=bold|classic: round 16)
  if (process.env.SNAPTRAP_SPRAYERS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sprayers', m); } catch (e) {} }, process.env.SNAPTRAP_SPRAYERS);   // (env SNAPTRAP_SPRAYERS=on|off: round 18's stomach sprayers, acid18)
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800))); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 300000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); })()`);
  await p.evaluate(PAGE);
  const T = await p.evaluate(() => window.__st.dbg.T);
  const [t0, t1] = opt.win === 'stomach' ? [T.T_SPLASH, T.T_BLACK] : opt.win === 'surface' ? [8.5, 17.5] : opt.win.split(',').map(Number);
  const fps = +opt.fps, speed = +opt.speed, pre = +opt.pre;
  await p.evaluate(`window.__st.setT(${t0 - pre}); ${opt.cam === 'follow' ? 'window.__st.follow(true)' : 'window.__st.follow(false); window.__st.cine()'}; window.__tc.reset(); window.__st.stepTo(${t0 - pre});`);
  let t = t0 - pre; const rows = [];
  const step = (n, keep) => p.evaluate(([t, n, fps, speed, keep]) => { const s = window.__st, D = s.dbg, out = [];
    for (let i = 0; i < n; i++) { const dt = (1 / fps) * speed * D.slowAt(t); t += dt; s.stepTo(t); const r = window.__tc.at(1 / fps); if (keep) out.push(r); } return { t, out }; }, [t, n, fps, speed, keep]);
  while (t < t0 - 1e-6) { const r = await step(1, false); t = r.t; }
  while (t < t1) { const r = await step(30, true); t = r.t; rows.push(...r.out.filter((x) => x.t <= t1 + 1e-6)); }
  await b.close();
  if (errs.length) console.log(errs.slice(0, 10).join('\n'));
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(rows));
  const pct = (A, q) => { const B = A.filter((x) => x !== null && x !== undefined && isFinite(x)).sort((x, y) => x - y); return B.length ? B[Math.min(B.length - 1, Math.floor(B.length * q))] : NaN; };
  const mm = (x) => isFinite(x) ? (x * 1000).toFixed(0) : '-', f = (x, n = 1) => isFinite(x) ? x.toFixed(n) : '-';
  console.log(`tent_check (${opt.models || 'detailed'}, ${opt.cam}), ${rows.length} frames ${t0.toFixed(2)}..${t1.toFixed(2)} at ${fps} fps x${speed}`);
  if (flags.rows) for (const r of rows) console.log(`t=${r.t.toFixed(3)} ` + Object.entries(r.T).map(([k, o]) => `${k}${o.limb ? ':' + o.limb + o.W : ''} a${o.acc ? f(o.acc[1], 0) : '-'} j${f(o.jerk, 0)} k${f(o.kap, 0)} h${mm(o.her)} w${mm(o.wall)}${o.coil ? ' c' + mm(o.coil[0]) + '/' + mm(o.coil[1]) : ''}${o.hov !== null ? ' HOV' : ''}`).join(' | ') + (r.V ? r.V.map((v) => `${v.k} a${v.acc ? f(v.acc[1], 0) : '-'} k${f(v.kap, 0)} h${mm(v.her)}`).join(' | ') : ''));
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r.T)))];
  if (keys.length) {
    console.log('  tentacle  frames  acc p95/max(of per-frame max) m/s2   jerk p95/max m/s3   bend p95/max deg  her min mm (fr<-2mm)   wall min mm (fr<-2mm)   other min mm (fr<0)   lens min mm   coil mean/max(gap) mm   hover fr');
    const all = { acc: [], jerk: [], kap: [] };
    for (const k of keys) { const R = rows.filter((r) => r.T[k]).map((r) => r.T[k]); const am = R.map((o) => o.acc ? o.acc[1] : null), ap = R.map((o) => o.acc ? o.acc[0] : null), jm = R.map((o) => o.jerk), km = R.map((o) => o.kap);
      all.acc.push(...am); all.jerk.push(...jm); all.kap.push(...km);
      const C = R.filter((o) => o.coil), cm = C.length ? C.reduce((s, o) => s + o.coil[0], 0) / C.length : NaN, cx = C.length ? Math.max(...C.map((o) => o.coil[1])) : NaN;
      const her = Math.min(...R.map((o) => o.her)), wall = Math.min(...R.map((o) => o.wall)), oth = Math.min(...R.map((o) => o.other ?? 9)), lens = Math.min(...R.map((o) => o.lens));
      console.log(`  ${k.padEnd(8)}  ${String(R.length).padStart(6)}  ${f(pct(ap, 0.95)).padStart(6)}/${f(pct(am, 0.95))}/${f(pct(am, 1))}`.padEnd(60) + `${f(pct(jm, 0.95), 0)}/${f(pct(jm, 1), 0)}`.padEnd(20) + `${f(pct(km, 0.95))}/${f(pct(km, 1))}`.padEnd(18) +
        `${mm(her)} (${R.filter((o) => o.her < -0.002).length})`.padEnd(23) + `${mm(wall)} (${R.filter((o) => o.wall < -0.002).length})`.padEnd(24) + `${oth < 9 ? mm(oth) : '-'} (${R.filter((o) => (o.other ?? 9) < 0).length})`.padEnd(22) + `${mm(lens)}`.padEnd(14) + `${mm(cm)}/${mm(cx)}`.padEnd(24) + R.filter((o) => o.hov !== null).length); }
    { console.log('  round 16 metrics  tentacle: strain max %  (p99) | rubber (drawn/natural free length) min..max, p95 |dr|/frame | slide mean/p95/max mm per frame | wander p95/max m/s');
      for (const k of keys) { const R = rows.filter((r) => r.T[k]).map((r) => r.T[k]); const sv = R.map((o) => o.strain), rb = R.map((o) => o.rub).filter((x) => x !== null);
        const drb = []; for (let i = 1; i < R.length; i++) if (R[i].rub !== null && R[i - 1].rub !== null) drb.push(Math.abs(R[i].rub - R[i - 1].rub));
        const sl = R.filter((o) => o.slide).map((o) => o.slide), wd = R.map((o) => o.wander);
        console.log(`    ${k.padEnd(4)} ${f(100 * pct(sv, 1), 1)}% (${f(100 * pct(sv, 0.99), 1)}) | ${rb.length ? f(Math.min(...rb), 2) + '..' + f(Math.max(...rb), 2) : '-'}, ${f(pct(drb, 0.95), 3)} | ${sl.length ? f(1000 * sl.reduce((a, x) => a + x[0], 0) / sl.length, 2) + '/' + f(1000 * pct(sl.map((x) => x[1]), 0.95), 1) + '/' + f(1000 * pct(sl.map((x) => x[1]), 1), 1) : '-'} | ${f(pct(wd, 0.95), 2)}/${f(pct(wd, 1), 2)}`); } }
    { const af = rows.flatMap((r) => Object.values(r.T).map((o) => o.accF)); console.log(`  FREE SPAN (rings >= 4 from any coil ring, off the root): per-frame max acc p50 ${f(pct(af, 0.5))} p95 ${f(pct(af, 0.95))} p99 ${f(pct(af, 0.99))} max ${f(pct(af, 1))} m/s2;  per tentacle p95/max: ` + keys.map((k) => { const a2 = rows.filter((r) => r.T[k]).map((r) => r.T[k].accF); return `${k} ${f(pct(a2, 0.95), 0)}/${f(pct(a2, 1), 0)}`; }).join(', ')); }
    console.log(`  ALL: acc (per-frame max) p50 ${f(pct(all.acc, 0.5))} p95 ${f(pct(all.acc, 0.95))} p99 ${f(pct(all.acc, 0.99))} max ${f(pct(all.acc, 1))} m/s2; jerk p95 ${f(pct(all.jerk, 0.95), 0)} max ${f(pct(all.jerk, 1), 0)}; bend deg p95 ${f(pct(all.kap, 0.95))} max ${f(pct(all.kap, 1))}`);
    { const ot = rows.filter((r) => r.oth && r.oth[1] < 0).sort((x, y) => x.oth[1] - y.oth[1]).slice(0, +opt.top); if (ot.length) console.log('  worst overlaps: ' + ot.map((r) => `${r.t.toFixed(2)} ${r.oth[0]} ${mm(r.oth[1])} (${r.oth[2]})`).join(', ')); }
    const worst = rows.flatMap((r) => Object.entries(r.T).map(([k, o]) => [r.t, k, o.acc ? o.acc[1] : 0, o.limb])).sort((x, y) => y[2] - x[2]).slice(0, +opt.top);
    console.log('  worst acc frames: ' + worst.map(([t, k, a, l]) => `${t.toFixed(2)} ${k}${l ? ':' + l : ''} ${a.toFixed(0)}`).join(', '));
    const seg = [[T.T_SPLASH, T.T_POUND], [T.T_POUND, T.T_STAB], [T.T_STAB, T.T_CLENCH], [T.T_CLENCH, T.T_FLOOD], [T.T_FLOOD, T.T_STILL], [T.T_STILL, T.T_BLACK]];
    console.log('  by stretch (acc p95 / max; kap p95; hover fr; her<-2 / wall<-2 / other<0 frames): ' + seg.map(([x, y]) => { const S = rows.filter((r) => r.t >= x && r.t < y).flatMap((r) => Object.values(r.T)); if (!S.length) return ''; const am = S.map((o) => o.acc ? o.acc[1] : null);
      return `\n    ${x.toFixed(2)}-${y.toFixed(2)}: ${f(pct(am, 0.95))} / ${f(pct(am, 1))}; ${f(pct(S.map((o) => o.kap), 0.95))}; ${S.filter((o) => o.hov !== null).length}; ${S.filter((o) => o.her < -0.002).length} / ${S.filter((o) => o.wall < -0.002).length} / ${S.filter((o) => (o.other ?? 9) < 0).length}`; }).join(''));
  }
  const VR = rows.filter((r) => r.V && r.V.length);
  if (VR.length) { const vk = [...new Set(VR.flatMap((r) => r.V.map((v) => v.k)))];
    console.log('  feeler  frames  acc p95/max(of per-frame max) m/s2   jerk p95/max   kap p95/max 1/m   nearest point to her proxy mm   straightness chord/arc max (frames > 0.98)');
    for (const k of vk) { const R = VR.flatMap((r) => r.V.filter((v) => v.k === k)), am = R.map((o) => o.acc ? o.acc[1] : null), jm = R.map((o) => o.jerk), km = R.map((o) => o.kap);
      console.log(`  ${k.padEnd(6)}  ${String(R.length).padStart(6)}  ${f(pct(am, 0.95))}/${f(pct(am, 1))}`.padEnd(54) + `${f(pct(jm, 0.95), 0)}/${f(pct(jm, 1), 0)}`.padEnd(15) + `${f(pct(km, 0.95))}/${f(pct(km, 1))}`.padEnd(18) + mm(Math.min(...R.map((o) => o.her))).padEnd(32) + (() => { const S = R.map((o) => o.str).filter((x) => x !== null); return S.length ? `${Math.max(...S).toFixed(3)} (${S.filter((x) => x > 0.98).length}/${S.length})` : '-'; })()); }
    const worst = VR.flatMap((r) => r.V.map((v) => [r.t, v.k, v.acc ? v.acc[1] : 0])).sort((x, y) => y[2] - x[2]).slice(0, +opt.top);
    console.log('  worst acc frames: ' + worst.map(([t, k, a]) => `${t.toFixed(2)} ${k} ${a.toFixed(0)}`).join(', '));
  }
})();
