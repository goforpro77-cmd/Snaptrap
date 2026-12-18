#!/usr/bin/env node
/* Vine check (round 17, t17v): every frame of the opening feelers (13_vines verlet ropes) as playback steps them (60 Hz display,
   scene dt = 1/60 * S.speed * slowAt(t)), measured per vine from window.__anim.vineRope(i) (the sim's own nodes: what is drawn).
     stretch  solver strain of linked segments with a free end: |len / rest - 1| (%), max and p95
     arc      the free span's arc length, its range over the vine's attached life (max / min: a muscle may give ~1.1, rubber is 1.5+)
              and 'grow': the arc's rate of change (m/s, max) - a rope growing / shrinking visibly
     tip      the tip node (last node, or the free end of the parted root side) speed (m/s) and acceleration (m/s2, scene time)
     acc      any node's acceleration (m/s2), max and p95; frames over 400 m/s2 counted ('spk')
     slide    wound nodes (pin >= 0.85) in the frame of the limb segment they grip (shin, forearm, pelvis), frame to frame (mm/frame),
              and their drift from where the coil held at grab + 0.6 s (mm), both from grab + 0.6 s (after the wrap): a coil sliding on the limb
     her      deepest node / segment midpoint into her proxy (bodySD - rr, mm; negative = into her)
     gnd      deepest node into the clearing floor (outside the rim) or through the funnel wall (inside it), mm
     pops     max node acceleration within the strike start [t0, t0+0.12], the contact [t1-0.05, t1+0.35] and the cut [cut, cut+0.35]
   usage: node tools/vine_check.js --html snaptrap.html [--models ps1] [--win 8.8,19] [--json out.json] [--vines bold|classic] [--rows]
*/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, win: '8.8,18.9', json: null, vines: null };
const flags = {}; for (let i = 0; i < a.length; i++) { if (a[i] === '--rows') flags.rows = true; else opt[a[i].replace(/^--/, '')] = a[++i]; }
const PAGE = `(() => {
  const D = window.__st.dbg, A = window.__anim, W = D.world, R = D.R, THREE = D.THREE, sd = D.bodySD;
  const BONE = { ankleL: R.legL.kn, ankleR: R.legR.kn, wristL: R.armL.el, wristR: R.armR.el, waist: R.pelvis };   // (the limb segment the coil sits on: shin, forearm, pelvis)
  const st = { prev: [], grip: [] };
  function rope(i) { return i < W.vines.length ? W.vines[i].rope : W.whipVine.userData.rope; }
  function at(dt) {
    const out = { t: +window.__st.t.toFixed(4), V: [] }; D.updateBodyProxy();
    const nv = W.vines.length + 1;
    for (let i = 0; i < nv; i++) {
      const R3 = rope(i), v = W.vines[i], n = R3.n; if (!R3.on) { st.prev[i] = null; st.grip[i] = null; out.V.push(null); continue; }
      let cutIdx = -1; for (let k = 0; k < n - 1; k++) if (!R3.link[k]) { cutIdx = k; break; }
      const mv = v ? v.mesh.visible : W.whipVine.visible, sv = v ? v.stub.visible : false;
      const kH = R3.kH || 0, shown = (k) => k > kH && ((cutIdx < 0 || k <= cutIdx) ? mv : sv);   // (round 17 bold: nodes at or behind the hole are in the burrow, not drawn)   // (only what is drawn: the root side while it shows, the severed coil while it shows)
      if (!mv && !sv) { st.prev[i] = null; st.grip[i] = null; out.V.push(null); continue; }
      const P = Float32Array.from(R3.p.subarray(0, n * 3)), o = { };
      // stretch
      let smax = 0; const ss = [];
      for (let k = 0; k < n - 1; k++) { if (!R3.link[k] || (R3.pin[k] >= 1 && R3.pin[k + 1] >= 1) || !shown(k)) continue; const q = k * 3, L = Math.hypot(P[q + 3] - P[q], P[q + 4] - P[q + 1], P[q + 5] - P[q + 2]); const e = Math.abs(L / R3.rest[k] - 1); ss.push(e); if (e > smax) { smax = e; o.strK = k; o.strPin = [+R3.pin[k].toFixed(2), +R3.pin[k + 1].toFixed(2)]; } }
      o.str = smax;
      // free span arc
      const nf = Math.min(n, R3.free || n); let arc = 0; for (let k = kH + 1; k < nf; k++) { const q = k * 3; arc += Math.hypot(P[q] - P[q - 3], P[q + 1] - P[q - 2], P[q + 2] - P[q - 1]); } o.arc = arc;
      const tipK = cutIdx >= 0 ? cutIdx : n - 1; o.tipK = tipK;
      // kinematics
      const pr = st.prev[i];
      if (pr) { let am = 0, A2 = []; const tq = tipK * 3;
        o.tipV = Math.hypot(P[tq] - pr.p[tq], P[tq + 1] - pr.p[tq + 1], P[tq + 2] - pr.p[tq + 2]) / dt;
        if (pr.p2) { for (let k = 1; k < n; k++) { if (!shown(k) || !pr.sh[k]) continue; const q = k * 3, ax = (P[q] - 2 * pr.p[q] + pr.p2[q]) / (dt * pr.dt), ay = (P[q + 1] - 2 * pr.p[q + 1] + pr.p2[q + 1]) / (dt * pr.dt), az = (P[q + 2] - 2 * pr.p[q + 2] + pr.p2[q + 2]) / (dt * pr.dt), m = Math.hypot(ax, ay, az); A2.push(m); if (m > am) { am = m; o.accK = k; } if (k === tipK) o.tipA = m; }
          o.acc = am; A2.sort((x, y) => x - y); o.acc95 = A2[Math.floor(A2.length * 0.95)]; }
        o.grow = Math.abs(arc - pr.arc) / dt; }
      // her / ground
      let her = 9, herK = -1, gnd = 9; const PIT = W.PIT, RIM = W.RIM;
      for (let k = 1; k < n; k++) { if (!shown(k)) continue; const q = k * 3, x = P[q], y = P[q + 1], z = P[q + 2], rr = R3.rr[k];
        if (D.char.visible && !R3.skipCap[k]) { let d = sd(x, y, z) - rr; if (k < n - 1 && R3.link[k]) d = Math.min(d, sd((x + P[q + 3]) / 2, (y + P[q + 4]) / 2, (z + P[q + 5]) / 2) - (rr + R3.rr[k + 1]) / 2); if (d < her) { her = d; herK = k; } }
        const r = Math.hypot(x - PIT.x, z - PIT.z);
        if (r > RIM + 0.05) gnd = Math.min(gnd, y - A.groundH(x, z) - rr);
        else if (y < -0.05) { const g = D.funnelR(Math.max(y, -3.6)) - r - rr; if (g < gnd) { gnd = g; o.gndK = k; } } if (r > RIM + 0.05) { const g = y - A.groundH(x, z) - rr; if (g <= gnd) o.gndK = k; } }
      o.her = her; o.herK = herK; o.gnd = gnd;
      // slide in the bone frame
      if (v && BONE[v.tgt]) { const B = BONE[v.tgt], inv = new THREE.Matrix4().copy(B.matrixWorld).invert(), w = new THREE.Vector3(), loc = {};
        for (let k = 0; k < n; k++) if (R3.pin[k] >= 0.85 && k > kH + 1 && (cutIdx < 0)) { w.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]).applyMatrix4(inv); loc[k] = [w.x, w.y, w.z]; }
        const ks = Object.keys(loc);
        if (ks.length >= 3) { const pl = pr && pr.loc; if (pl && out.t >= v.t1 + 0.6) { let m = 0, s = 0, c = 0; for (const k of ks) if (pl[k]) { const d = Math.hypot(loc[k][0] - pl[k][0], loc[k][1] - pl[k][1], loc[k][2] - pl[k][2]); m = Math.max(m, d); s += d; c++; } if (c) o.slide = [s / c, m]; }
          if (!st.grip[i]) { if (out.t >= v.t1 + 0.6) st.grip[i] = { loc, t: out.t }; } else { let m = 0; for (const k of ks) if (st.grip[i].loc[k]) m = Math.max(m, Math.hypot(loc[k][0] - st.grip[i].loc[k][0], loc[k][1] - st.grip[i].loc[k][1], loc[k][2] - st.grip[i].loc[k][2])); o.drift = m; } }
        o.loc = ks.length >= 3 ? loc : null; }
      const shA = []; for (let k = 0; k < n; k++) shA.push(shown(k) && (!pr || pr.sh[k]));
      st.prev[i] = { p: P, p2: pr ? pr.p : null, dt, arc, loc: o.loc, sh: shA }; delete o.loc;
      out.V.push(o);
    }
    return out;
  }
  window.__vc = { at, meta: () => ({ vines: W.vines.map((v) => ({ tgt: v.tgt, t0: v.t0, t1: v.t1, cutAt: v.cutAt ?? null })), T: D.T }) };
})();`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.vines) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-vines', m); } catch (e) {} }, opt.vines);
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 300000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1000);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); s.follow(false); s.cine(); })()`);
  await p.evaluate(PAGE);
  const meta = await p.evaluate(() => window.__vc.meta());
  const [t0, t1] = opt.win.split(',').map(Number);
  let t = t0 - 0.5; const rows = [];
  await p.evaluate((t) => window.__st.stepTo(t), t);
  while (t < t1) {
    const r = await p.evaluate(([t, n]) => { const s = window.__st, D = s.dbg, out = []; for (let i = 0; i < n; i++) { const dt = (1 / 60) * s.S.speed * D.slowAt(t); t += dt; s.stepTo(t); out.push(window.__vc.at(1 / 60)); } return { t, out }; }, [t, 30]);
    t = r.t; rows.push(...r.out.filter((x) => x.t >= t0));
  }
  const names = meta.vines.map((v, i) => `v${i}:${v.tgt}`).concat(['whip']);
  const pct = (xs, q) => { if (!xs.length) return null; const s = xs.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
  const sum = {};
  names.forEach((nm, i) => {
    const R = rows.map((r) => [r.t, r.V[i]]).filter(([, o]) => o);
    if (!R.length) return; const m = meta.vines[i], S = {};
    const arg = (f) => { let best = null; for (const [t, o] of R) { const x = f(o); if (x != null && (best === null || x > best[1])) best = [t, x]; } return best; };
    const argmin = (f) => { let best = null; for (const [t, o] of R) { const x = f(o); if (x != null && (best === null || x < best[1])) best = [t, x]; } return best; };
    S.frames = R.length;
    S.strMax = arg((o) => o.str); S.str95 = pct(R.map(([, o]) => o.str), 0.95);
    const att = m ? R.filter(([t]) => t >= m.t1 && (m.cutAt === null || t < m.cutAt)) : R;
    if (att.length) { const arcs = att.map(([, o]) => o.arc); S.arcRange = [Math.min(...arcs), Math.max(...arcs)]; }
    S.growMax = arg((o) => o.grow); S.tipV = arg((o) => o.tipV); S.tipA = arg((o) => o.tipA); S.tipA95 = pct(R.map(([, o]) => o.tipA).filter((x) => x != null), 0.95);
    S.accMax = arg((o) => o.acc); S.acc95 = pct(R.map(([, o]) => o.acc).filter((x) => x != null), 0.95); S.spk = R.filter(([, o]) => o.acc > 400).length;
    S.spkT = R.filter(([, o]) => o.acc > 400).map(([t]) => t);
    const sl = R.map(([, o]) => o.slide).filter(Boolean); S.slideMean = sl.length ? sl.reduce((s, x) => s + x[0], 0) / sl.length * 1000 : null; S.slideMax = arg((o) => o.slide && o.slide[1] * 1000); S.drift = arg((o) => o.drift != null ? o.drift * 1000 : null);
    S.her = argmin((o) => o.her * 1000); S.herNeg = R.filter(([, o]) => o.her < -0.002).length; S.gnd = argmin((o) => o.gnd * 1000); S.gndNeg = R.filter(([, o]) => o.gnd < -0.005).length;
    if (m) { const w = (a, b) => { let best = null; for (const [t, o] of R) if (t >= a && t <= b && o.acc != null && (best === null || o.acc > best[1])) best = [t, o.acc]; return best; };
      S.popStrike = w(m.t0, m.t0 + 0.12); S.popContact = w(m.t1 - 0.05, m.t1 + 0.35); S.popCut = m.cutAt !== null ? w(m.cutAt, m.cutAt + 0.35) : null; }
    sum[nm] = S;
  });
  const f = (x, d = 0) => x == null ? '-' : (Array.isArray(x) ? `${(+x[1]).toFixed(d)}@${(+x[0]).toFixed(2)}` : (+x).toFixed(d));
  console.log(`vine_check ${opt.html} ${opt.models || 'detailed'} vines=${opt.vines || 'default'} win ${opt.win}  frames ${rows.length}`);
  console.log('vine          strMax%      str95%  arc(min..max)  grow m/s     tipV m/s     tipA m/s2     accMax       acc95 spk  slide mm/f(mean,max)  drift mm     her mm (neg)    gnd mm (neg)   pop strike / contact / cut');
  for (const [nm, S] of Object.entries(sum)) {
    console.log(`${nm.padEnd(12)} ${f(S.strMax && [S.strMax[0], S.strMax[1] * 100], 1).padEnd(12)} ${f(S.str95 * 100, 1).padStart(6)}  ${S.arcRange ? (S.arcRange[0].toFixed(2) + '..' + S.arcRange[1].toFixed(2)).padEnd(13) : '-'.padEnd(13)} ${f(S.growMax, 1).padEnd(11)} ${f(S.tipV, 1).padEnd(12)} ${f(S.tipA).padEnd(13)} ${f(S.accMax).padEnd(12)} ${f(S.acc95).padStart(5)} ${String(S.spk).padStart(3)}  ${f(S.slideMean, 1).padStart(5)} ${f(S.slideMax, 1).padEnd(14)} ${f(S.drift).padEnd(11)} ${(f(S.her, 1) + ' (' + S.herNeg + ')').padEnd(15)} ${(f(S.gnd, 1) + ' (' + S.gndNeg + ')').padEnd(14)} ${f(S.popStrike)} / ${f(S.popContact)} / ${f(S.popCut)}`);
  }
  if (flags.rows) for (const r of rows) console.log(r.t.toFixed(3), r.V.map((o, i) => o ? `${names[i]} s${(o.str * 100).toFixed(0)} a${(o.acc || 0).toFixed(0)} tv${(o.tipV || 0).toFixed(1)} h${(o.her * 1000).toFixed(0)} arc${o.arc.toFixed(2)}${o.slide ? ' sl' + (o.slide[1] * 1000).toFixed(1) : ''}` : '').filter(Boolean).join(' | '));
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify({ meta, names, sum, rows }));
  if (errs.length) console.log('page errors:\n  ' + errs.slice(0, 5).join('\n  '));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
