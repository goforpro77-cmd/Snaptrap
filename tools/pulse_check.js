#!/usr/bin/env node
/* Round 9 (session "pulse9"): the hit-and-linger pulses, per play frame (t += 1/fps x speed x slowAt(t), one whole stepTo each).
   Stomach (--sto, default the clench 57.9..62.5 (round 10 slow pace; classic 56.4..58.6)): the drawn stomach's vertices over her trunk and thighs (within 0.1 m of those capsules):
     g25 / g50 their distance to her proxy (mm: the wall's air gap off her), n how many; wave stoPulse at her middle (0..1), hips' place
     across the chamber (along `side`, mm, relative to the first frame) and the pulse's shove (sv, mm)
   Gullet: see slam_check.js (bg / bu: the tightest ring on her; pe: the pulse's clamp; lx / ly: her hips off the centre line).
   usage: node tools/pulse_check.js --html snaptrap.html [--models ps1] [--pulse hit|steady] [--t0 57.9] [--t1 62.5] [--fps 60] [--speed 0.75] [--json f] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, pulse: null, t0: '57.9', t1: '62.5', fps: '60', speed: '0.75', json: null, pre: '0.8' };
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); opt[k] = a[++i]; }
const PAGE = `(() => {
  const D = window.__st.dbg, THREE = D.THREE, V = THREE.Vector3, BP = D.BP, G = D.gut;
  const TL = new Set(['hipsL', 'hipsR', 'chestL', 'chestR', 'pouch', 'thighL', 'thighR']);
  function capSD(i, x, y, z) { const a = BP.a, b = BP.b, ax = a[i * 3], ay = a[i * 3 + 1], az = a[i * 3 + 2], dx = b[i * 3] - ax, dy = b[i * 3 + 1] - ay, dz = b[i * 3 + 2] - az, l2 = dx * dx + dy * dy + dz * dz || 1e-9;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / l2)); return Math.hypot(x - ax - dx * u, y - ay - dy * u, z - az - dz * u) - BP.r[i]; }
  let s0 = null;
  window.__pc = { at() {
    const t = window.__st.t, r = { t: +t.toFixed(4) }; D.updateBodyProxy();
    const m = D.stomach, P = m.geometry.attributes.position.array, v = new V(), gs = [], box = BP.box; m.updateMatrixWorld(true);
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m.matrixWorld);
      if (v.x < box[0] - 0.12 || v.y < box[1] - 0.12 || v.z < box[2] - 0.12 || v.x > box[3] + 0.12 || v.y > box[4] + 0.12 || v.z > box[5] + 0.12) continue;
      let bd = 0.1, bi = -1; for (let q = 0; q < BP.n; q++) { const d = capSD(q, v.x, v.y, v.z); if (d < bd) { bd = d; bi = q; } }
      if (bi >= 0 && TL.has(BP.part[bi])) gs.push(bd); }
    gs.sort((a, b) => a - b); const pc = (f) => gs.length ? +(1000 * gs[Math.min(gs.length - 1, Math.floor(f * gs.length))]).toFixed(1) : null;
    r.n = gs.length; r.g10 = pc(0.1); r.g25 = pc(0.25); r.g50 = pc(0.5);
    r.wave = +(G.stoHold(t)).toFixed(2);
    const hp = new V(); D.R.pelvis.getWorldPosition(hp); const sd = hp.x * D.side.x + hp.z * D.side.z; if (s0 === null) s0 = sd; r.side = +(1000 * (sd - s0)).toFixed(1);
    if (D.pump.stoShove) r.sv = +(1000 * D.pump.stoShove(t)).toFixed(1);
    return r; } };
})();`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.pulse) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-pulse', m); } catch (e) {} }, opt.pulse);
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); window.__st.dbg.renderer.render = () => {}; window.__st.cine(); });
  await p.evaluate(PAGE);
  const rows = await p.evaluate(([t0, t1, fps, speed, pre]) => { const s = window.__st, D = s.dbg, out = []; let t = t0 - pre;
    while (t < t0) { s.stepTo(t); t += 1 / fps * speed * D.slowAt(t); }
    s.stepTo(t); window.__pc.at(); let f = 0;
    while (t < t1) { t += 1 / fps * speed * D.slowAt(t); s.stepTo(t); const r = window.__pc.at(); r.f = ++f; out.push(r); }
    return out; }, [+opt.t0, +opt.t1, +opt.fps, +opt.speed, +opt.pre]);
  const cols = ['f', 't', 'wave', 'n', 'g10', 'g25', 'g50', 'side', 'sv'];
  console.log(cols.join('\t')); for (const r of rows) console.log(cols.map((c) => r[c] === undefined || r[c] === null ? '-' : r[c]).join('\t'));
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(rows));
  if (errs.length) console.log(errs.join('\n'));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
