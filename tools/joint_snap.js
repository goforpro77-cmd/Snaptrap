#!/usr/bin/env node
/* Per-frame joint deltas (round 18, lab18): plays the film at 60 fps (manual clock, speed 1, no shake) from --pre to --t1 and prints, for each
   frame in [--t0, --t1], the largest move of any of her joints (dbg.R and its limbs' joints, R.armL.hand etc., world position) from the frame before, and which joint. Also the same
   with the pelvis's own move taken out (a snap of her limbs or spine against her body, as opposed to her whole body travelling).
   usage: node tools/joint_snap.js [--html snaptrap.html] [--pre 70] [--t0 72] [--t1 73.5] [--top 12] [--ls k=v,..] [--json out.json] [--skip regex: joints left out, e.g. 'claws|tail|hat|strap'] [--min mm: list only steps over this]
   Each frame also carries the film's shot index (dbg.shotIndex): a step on a frame where the shot changes is marked (cut), unseen as a snap. */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', pre: '70', t0: '72', t1: '73.5', top: '12', ls: null, json: null, skip: null, min: '0' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } }); p.on('pageerror', (e) => console.log('pageerror ' + String(e).slice(0, 300)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' })); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (o.ls) await p.addInitScript((kv) => { for (const e of kv.split(',')) { const i = e.indexOf('='); localStorage.setItem(e.slice(0, i), e.slice(i + 1)); } }, o.ls);
  await p.addInitScript(() => { const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__st.tick, null, { timeout: 240000 }); await p.waitForTimeout(1500);
  const rows = await p.evaluate(([pre, t0, t1, skip]) => { const s = window.__st, d = s.dbg, R = d.R, v = new d.THREE.Vector3(); window.__freeze(1e6);
    s.start('play'); s.S.hand = 0; s.S.speed = 1; s.manual(true); s.stepTo(pre); s.stepTo(pre); s.play(true);
    const objs = {}; for (const k of Object.keys(R)) { const j = R[k]; if (!j) continue; if (j.isObject3D) objs[k] = j; else if (typeof j === 'object') for (const q of Object.keys(j)) if (j[q] && j[q].isObject3D) objs[k + '.' + q] = j[q]; }
    const keys = Object.keys(objs).filter((k) => !skip || !new RegExp(skip).test(k));
    const J = () => { d.char.updateMatrixWorld(true); return keys.map((k) => objs[k].getWorldPosition(v).toArray()); };
    let prev = J(), out = [], n = 0, shPrev = d.shotIndex(s.t, d.pose(s.t));
    while (s.t < t1 && n < 20000) { s.tick(1000 / 60); n++; const cur = J(); if (s.t >= t0) { const pi = keys.indexOf('pelvis'), pd = pi >= 0 ? cur[pi].map((x, i) => x - prev[pi][i]) : [0, 0, 0];
        let m = 0, mk = '', mr = 0, mrk = ''; keys.forEach((k, i) => { const dx = cur[i][0] - prev[i][0], dy = cur[i][1] - prev[i][1], dz = cur[i][2] - prev[i][2], dd = Math.hypot(dx, dy, dz), dr = Math.hypot(dx - pd[0], dy - pd[1], dz - pd[2]);
          if (dd > m) { m = dd; mk = k; } if (dr > mr) { mr = dr; mrk = k; } });
        out.push({ t: +s.t.toFixed(4), mm: +(1000 * m).toFixed(1), joint: mk, relMm: +(1000 * mr).toFixed(1), relJoint: mrk, pelvisMm: +(1000 * Math.hypot(...pd)).toFixed(1) }); }
      { const sh = d.shotIndex(s.t, d.pose(s.t)); if (out.length && out[out.length - 1].t === +s.t.toFixed(4)) { out[out.length - 1].cut = sh !== shPrev; out[out.length - 1].shot = sh; } shPrev = sh; }
      prev = cur; }
    return out; }, [+o.pre, +o.t0, +o.t1, o.skip]);
  const med = (xs) => { const q = xs.slice().sort((x, y) => x - y); return q[q.length >> 1]; };
  console.log(`${rows.length} frames ${o.t0}-${o.t1} s: max joint step ${Math.max(...rows.map((r) => r.mm))} mm (median ${med(rows.map((r) => r.mm))}), max relative to the pelvis ${Math.max(...rows.map((r) => r.relMm))} mm (median ${med(rows.map((r) => r.relMm))})`);
  const nc = rows.filter((r) => !r.cut && r.mm > +o.min); console.log(`frames on a cut: ${rows.filter((r) => r.cut).length}; steps over ${o.min} mm outside cuts: ${nc.length}`);
  nc.slice().sort((x, y) => y.mm - x.mm).slice(0, +o.top).sort((x, y) => x.t - y.t).forEach((r) => console.log(`  t=${r.t.toFixed(4)}  ${String(r.mm).padStart(6)} mm ${r.joint.padEnd(10)}  rel ${String(r.relMm).padStart(6)} mm ${r.relJoint.padEnd(10)}  pelvis ${r.pelvisMm} mm  shot ${r.shot}`));
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(rows));
  await b.close(); })();
