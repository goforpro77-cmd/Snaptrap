#!/usr/bin/env node
/* Lens clearance, numerically: steps the directed camera through a span one whole frame at a time (window.__st.stepTo: the frame IS the
   first frame after any cut) and measures, at the lens the frame was drawn from,
     body  signed distance to her capsule proxy (bodySD)             tent  distance to the nearest drawn tentacle ring (surface)
     wall  distance to the nearest vertex of the gullet / stomach    pool  height above the acid (stomach only; negative = under it)
     face  her face toward the lens (-1 back of the head .. 1 full face)   head  her head inside the frame (NDC, 1 = at the edge)
   X-ray shots (15b): wall vertices inside the shot's cut are not drawn and do not count (the shader's own xrCut, mirrored here).
   usage: node tools/cam_lens.js --html build.html [--models ps1|detailed] [--shots story|classic] [--xray on|off] [--t0 19.3] [--t1 T_BLACK] [--dt 0.05] [--rows] [--follow]
                                 [--body 0.1] [--tent 0.14] [--wall 0.1] [--pool 0.05]     (thresholds a row is flagged under)
   Prints one line per shot (minima, mean face, flagged times) and, with --rows, every step. --follow plays "Follow her" forward in real
   frames instead. Exit code 2 when anything is flagged or the page throws. */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, t0: '19.3', t1: null, dt: '0.05', body: '0.1', tent: '0.14', wall: '0.1', pool: '0.05' }, flags = {};
for (let i = 0; i < a.length; i++) { if (['--rows', '--follow'].includes(a[i])) flags[a[i].slice(2)] = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
const PAGE = String.raw`
window.__lens = (() => {
  const d = window.__st.dbg, THREE = d.THREE, V = THREE.Vector3, v = new V(), q = new THREE.Quaternion();
  // an X-ray shot (15b) does not draw the wall inside its cut: those vertices are not in front of the lens (the same test as the shader's xrCut)
  function xrCut(x, y, z) {
    const U = d.XRU; if (!U || U.uXMode.value < 0.5) return -1; const p = new V(x, y, z);
    if (U.uXMode.value < 1.5) { const A = U.uXA.value, B = U.uXB.value, R = U.uXR.value, w = B.clone().sub(A), u = p.clone().sub(A).dot(w) / Math.max(w.lengthSq(), 1e-6), uc = Math.min(1, Math.max(0, u));
      const r = (R.x + (R.y - R.x) * uc) * R.z, dd = p.clone().sub(A).addScaledVector(w, -uc).length(); return Math.min(r - dd, u * 4, (1 - u) * 0.6); }
    const q = p.sub(U.uXP.value), a = q.dot(U.uXT.value), off = q.clone().addScaledVector(U.uXT.value, -a).length(), L = U.uXL.value;
    return Math.min(q.dot(U.uXN.value) + 0.5 * (1 - L.z), L.x - Math.abs(a), L.y - off);
  }
  function wallDist(c) {
    let best = 9; const xr = d.XRU && d.XRU.uXMode.value > 0.5;
    for (const m of [d.gullet, d.stomach]) { if (!m || !m.visible) continue; let vis = true; for (let o = m; o; o = o.parent) if (!o.visible) vis = false; if (!vis) continue;
      const P = m.geometry.attributes.position, e = m.matrixWorld.elements, A = P.array;
      for (let i = 0; i < P.count; i++) { const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2];
        const wx = e[0] * x + e[4] * y + e[8] * z + e[12] - c.x, wy = e[1] * x + e[5] * y + e[9] * z + e[13] - c.y, wz = e[2] * x + e[6] * y + e[10] * z + e[14] - c.z, dd = wx * wx + wy * wy + wz * wz; if (dd < best && !(xr && xrCut(wx + c.x, wy + c.y, wz + c.z) > 0)) best = dd; } }
    return Math.sqrt(best);
  }
  function at() {
    const t = window.__st.t, c = d.cam.position, T = d.T, o = { t: +t.toFixed(3) };
    d.cam.updateMatrixWorld(); d.char.updateMatrixWorld(true); d.updateBodyProxy();
    o.shot = window.__st.S.cam === 'cine' ? d.shotIndex(t, d.pose(t)) : -1;
    o.body = +d.bodySD(c.x, c.y, c.z).toFixed(3);
    let tent = 9, who = -1; const S = window.__tent ? window.__tent.samples() : [];
    for (let i = 0; i < S.length; i += 6) { const dd = Math.hypot(S[i] - c.x, S[i + 1] - c.y, S[i + 2] - c.z) - S[i + 3]; if (dd < tent) { tent = dd; who = S[i + 5]; } }
    o.tent = +tent.toFixed(3); o.who = who;
    const gut = d.inGut(t); o.wall = gut ? +wallDist(c).toFixed(3) : 9;
    const inSto = gut && t > T.T_FALL && Math.hypot((c.x - d.STO.x) / d.STO_R.x, (c.y - d.STO.y) / d.STO_R.y, (c.z - d.STO.z) / d.STO_R.z) < 1.3;
    o.pool = inSto ? +(c.y - d.poolYAt(t)).toFixed(3) : 9;
    o.clear = +d.gutClear(c, t).toFixed(3);
    const hq = d.R.head.getWorldQuaternion(q), hc = d.wp(d.R.head).add(v.set(0, 0.1, 0.02).applyQuaternion(hq));
    o.face = +new V(0, 0, 1).applyQuaternion(hq).dot(c.clone().sub(hc).normalize()).toFixed(2);
    const n = hc.clone().project(d.cam); o.head = n.z > 1 ? 9 : +Math.max(Math.abs(n.x), Math.abs(n.y)).toFixed(2);
    o.dist = +c.distanceTo(hc).toFixed(2); o.vis = d.char.visible; o.xr = d.XRU ? d.XRU.uXMode.value : 0;
    return o;
  }
  return { at, names() { return [...document.querySelectorAll('#shots button')].map((b) => b.textContent.replace(/^\s*\d+\s*/, '').replace(/\s*[\d.]+s\s*$/, '')); } };
})();`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.stopace) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stopace', m); } catch (e) {} }, opt.stopace);   // (--stopace slow|classic: round 10)
  if (opt.shots) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-shots', m); } catch (e) {} }, opt.shots);   // (--shots story|classic, 14_camera)
  if (opt.xray) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-xray', m); } catch (e) {} }, opt.xray);   // (--xray on|off, 15b)
  if (opt.walls) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-walls', m); } catch (e) {} }, opt.walls);   // (--walls gpu|cpu: round 10, 12e)
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.style('ps1'); s.S.hand = 0; s.play(false); })()`);
  await p.evaluate(PAGE);
  const t0 = +opt.t0, t1 = opt.t1 !== null ? +opt.t1 : await p.evaluate(() => window.__st.dbg.T.T_BLACK), dt = +opt.dt, rows = [];   // t1 defaults to the page's T_BLACK
  if (flags.follow) {
    await p.evaluate(`window.__st.setT(${t0}); window.__st.follow(true);`); await p.waitForTimeout(300);
    await p.evaluate(`window.__st.S.speed = 0.5; window.__st.play(true)`);
    for (;;) { const r = await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__lens.at())))); rows.push(r); if (r.t >= t1 || rows.length > 4000) break; }
    await p.evaluate(`window.__st.play(false)`);
  } else {
    await p.evaluate(`window.__st.cine(); window.__st.stepTo(${t0 - 0.3})`);
    const N = Math.round((t1 - t0) / dt);
    for (let i0 = 0; i0 <= N; i0 += 40) {
      const part = await p.evaluate(([t0, dt, i0, i1]) => { const out = []; for (let i = i0; i < i1; i++) { window.__st.stepTo(t0 + i * dt); out.push(window.__lens.at()); } return out; }, [t0, dt, i0, Math.min(N + 1, i0 + 40)]);
      rows.push(...part);
    }
  }
  const names = await p.evaluate(`window.__lens.names()`);
  await b.close();
  const th = { body: +opt.body, tent: +opt.tent, wall: +opt.wall, pool: +opt.pool };
  const bad = (r) => { if (!r.vis) return ''; const f = []; if (r.body < th.body) f.push('body'); if (r.tent < th.tent) f.push('tent' + r.who); if (r.wall < th.wall) f.push('wall'); if (r.pool !== 9 && Math.abs(r.pool) < th.pool) f.push('pool'); return f.join('+'); };
  if (flags.rows) for (const r of rows) console.log(`t=${r.t.toFixed(2)} #${r.shot} body ${r.body} tent ${r.tent}(${r.who}) wall ${r.wall} pool ${r.pool} clear ${r.clear} face ${r.face} head ${r.head} dist ${r.dist} ${bad(r)}`);
  const per = new Map(); for (const r of rows) { const k = r.shot < 0 ? 'FOLLOW' : (names[r.shot] || '#' + r.shot); if (!per.has(k)) per.set(k, []); per.get(k).push(r); }
  let nBad = 0;
  console.log(`models ${opt.models || 'detailed'}  ${rows.length} frames  thresholds body ${th.body} tent ${th.tent} wall ${th.wall} pool ${th.pool}`);
  console.log('shot'.padEnd(40) + 't0     n   body   tent   wall   pool   face  head>1  flagged');
  for (const [k, v] of per) { const mn = (f) => Math.min(...v.map((r) => r[f])).toFixed(2).padStart(6), fl = v.filter((r) => bad(r)); nBad += fl.length;
    const pools = v.filter((r) => r.pool !== 9), pmin = pools.length ? pools.reduce((m, r) => (Math.abs(r.pool) < Math.abs(m) ? r.pool : m), 9).toFixed(2).padStart(6) : '     -';
    console.log(k.slice(0, 39).padEnd(40) + v[0].t.toFixed(2).padStart(5) + String(v.length).padStart(4) + ' ' + mn('body') + ' ' + mn('tent') + ' ' + mn('wall') + ' ' + pmin + ' ' + (v.reduce((s, r) => s + r.face, 0) / v.length).toFixed(2).padStart(6) + String(v.filter((r) => r.head > 1).length).padStart(6) + '   ' +
      (fl.length ? fl.length + ': ' + fl.slice(0, 6).map((r) => r.t.toFixed(2) + ' ' + bad(r)).join(', ') : '')); }
  console.log(nBad ? `${nBad} flagged frames` : 'lens clear on every frame');
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 10).join('\n')); process.exitCode = 2; } else if (nBad) process.exitCode = 2;
})();
