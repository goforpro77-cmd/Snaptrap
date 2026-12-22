#!/usr/bin/env node
/* Lens clearance, numerically: steps the directed camera through a span one whole frame at a time (window.__st.stepTo: the frame IS the
   first frame after any cut) and measures, at the lens the frame was drawn from,
     body  signed distance to her capsule proxy (bodySD)             tent  distance to the nearest drawn tentacle ring (surface)
     wall  distance to the nearest vertex of the gullet / stomach    pool  height above the acid (stomach only; negative = under it)
     face  her face toward the lens (-1 back of the head .. 1 full face)   head  her head inside the frame (NDC, 1 = at the edge)
   X-ray shots (15b): wall vertices inside the shot's cut are not drawn and do not count (the shader's own xrCut, mirrored here).
   usage: node tools/cam_lens.js --html build.html [--models ps1|detailed] [--shots story|classic] [--xray on|off] [--t0 19.3] [--t1 T_BLACK] [--dt 0.05] [--rows] [--follow]
                                 [--body 0.1] [--tent 0.14] [--wall 0.1] [--pool 0.05] [--fill 0.05] [--filld 0.5]     (thresholds a row is flagged under)
   Prints one line per shot (minima, mean face, flagged times) and, with --rows, every step. --follow plays "Follow her" forward in real
   frames instead. Exit code 2 when anything is flagged or the page throws.
   Round 12 (--follow, or --rays in directed): two ray tests against every drawn mesh but her and the acid (gut walls, rings, lobes, folds,
   tentacles), not just the gullet / stomach vertices, which missed the throat ring, the funnel, the folds and every face between vertices:
     sight  her head -> the lens: the first surface the ray meets before the lens, as a fraction of the way (1 clear; < 1: the lens is
            behind a wall or a tentacle, flagged as 'thru' when that is a wall and 'tentX' when it is a tentacle)
     near   from the lens along the view axis and through the corners of a 0.06 m near box: the nearest surface (flagged under --near, 0.04 m)
   both sides of every face count (a lens inside a wall sees its back faces). */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, t0: '19.3', t1: null, dt: '0.05', body: '0.1', tent: '0.14', wall: '0.1', pool: '0.05', near: '0.04', fill: '0.05', filld: '0.5' }, flags = {};
for (let i = 0; i < a.length; i++) { if (['--rows', '--follow', '--rays'].includes(a[i])) flags[a[i].slice(2)] = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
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
  // round 12: ray tests against what is drawn (see the header). Her (d.char) and the acid (d.pool) are left out; X-ray shots are skipped
  const rc = new THREE.Raycaster(), tentSet = new Set();
  function drawn() {
    const L = []; d.scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; for (let q = o; q; q = q.parent) { if (!q.visible || q === d.char || q === d.pool) return; }
      const m = o.material; if (!m || Array.isArray(m) || (m.transparent && m.opacity < 0.5) || m.colorWrite === false || m.depthWrite === false) return; L.push(o); });
    return L;
  }
  function kind(o) { if (o === d.gullet) return 'gul'; if (o === d.stomach) return 'sto'; for (let q = o; q; q = q.parent) { if (q === d.gut.throatRing) return 'throat'; if (q === d.gut.cardiaRing) return 'cardia'; if (q.userData && q.userData.NR !== undefined) return 'tent'; }
    return (o.name || o.geometry.type.replace('BufferGeometry', '') || 'mesh').slice(0, 10); }
  function rays(c, hc) {
    const L = drawn(), sides = new Map(); for (const o of L) { sides.set(o, o.material.side); o.material.side = THREE.DoubleSide; if (o.geometry.attributes.position.needsUpdate !== undefined) o.geometry.boundingSphere = null; o.geometry.computeBoundingSphere(); }
    const out = { sight: 1, sk: '', near: 9, nk: '' };
    try {
      const dir = c.clone().sub(hc), L0 = dir.length(); dir.normalize(); rc.set(hc, dir); rc.near = 0.06; rc.far = L0;
      const h = rc.intersectObjects(L, false)[0]; if (h) { out.sight = +(h.distance / L0).toFixed(2); out.sk = kind(h.object); }
      d.cam.updateMatrixWorld(); const e = d.cam.matrixWorld.elements, fw = new V(-e[8], -e[9], -e[10]), rt = new V(e[0], e[1], e[2]), upv = new V(e[4], e[5], e[6]);
      const ty = Math.tan(d.cam.fov * Math.PI / 360), tx = ty * d.cam.aspect;
      for (const [x, y] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const r = fw.clone().addScaledVector(rt, x * tx).addScaledVector(upv, y * ty), l = r.length(); r.normalize(); rc.set(c, r); rc.near = 0; rc.far = 0.3 * l;
        const g = rc.intersectObjects(L, false)[0]; if (g && g.distance / l < out.near) { out.near = +(g.distance / l).toFixed(3); out.nk = kind(g.object); } }   // (as depth along the view axis)
    } finally { for (const [o, sd] of sides) o.material.side = sd; }
    return out;
  }
  // round 16 (b16s): how much of the frame her own drawn mesh fills within FILLD of the lens, from the rendered frame: her meshes only (layer 30),
  // flat white, the lens's far plane at FILLD, into a 96x60 target; the share of lit pixels. (Round 3 cast a 9x5 grid of rays instead, but three
  // r128 raycasts a skinned mesh in its bind pose, so her posed arm in front of the lens read 0.)
  const FW = 96, FH = 60, FRT = new THREE.WebGLRenderTarget(FW, FH), FPX = new Uint8Array(FW * FH * 4), FMAT = new THREE.MeshBasicMaterial({ color: 0xffffff, skinning: true, side: THREE.DoubleSide }), FHU = { value: new V() };
  FMAT.onBeforeCompile = (sh) => { sh.uniforms.uFHead = FHU;   // (her head itself is not a blob: pixels within 0.17 m of its centre are left out)
    sh.vertexShader = 'varying vec3 vFW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vFW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform vec3 uFHead; varying vec3 vFW;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (distance(vFW, uFHead) < 0.17) discard;'); };
  function fill(hc, fd) {
    const r = d.renderer, cam = d.cam, sc = d.scene, H = []; d.char.traverse((o) => { if (o.isMesh) { H.push([o, o.layers.mask]); o.layers.enable(30); } });
    const cm = cam.layers.mask, far = cam.far, prt = r.getRenderTarget(), ov = sc.overrideMaterial, bg = sc.background, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), su = r.shadowMap.autoUpdate, sn = r.shadowMap.needsUpdate;
    let k = 0;
    try {
      FHU.value.copy(hc); cam.layers.set(30); cam.far = Math.max(0.02, Math.min(fd, cam.position.distanceTo(hc) - 0.08)); cam.updateProjectionMatrix(); sc.overrideMaterial = FMAT; sc.background = null; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false;
      r.setRenderTarget(FRT); r.setClearColor(0x000000, 1); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(FRT, 0, 0, FW, FH, FPX);
      for (let i = 0; i < FW * FH; i++) if (FPX[i * 4] > 128) k++;
    } finally {
      for (const [o, m] of H) o.layers.mask = m; cam.layers.mask = cm; cam.far = far; cam.updateProjectionMatrix(); sc.overrideMaterial = ov; sc.background = bg;
      r.shadowMap.autoUpdate = su; r.shadowMap.needsUpdate = sn; r.setRenderTarget(prt); r.setClearColor(cc, ca);
    }
    return k / (FW * FH);
  }
  function at(withRays) {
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
    o.fill = o.vis && o.xr < 0.5 ? +fill(hc, __FILLD).toFixed(2) : 0; o.fill35 = o.vis && o.xr < 0.5 ? +fill(hc, 0.35).toFixed(2) : 0;
    if (withRays && gut && o.xr < 0.5) Object.assign(o, rays(c, hc)); else Object.assign(o, { sight: 1, sk: '', near: 9, nk: '' });
    return o;
  }
  return { at, names() { return [...document.querySelectorAll('#shots button')].map((b) => b.textContent.replace(/^\s*\d+\s*/, '').replace(/\s*[\d.]+s\s*$/, '')); } };
})();`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (process.env.SNAPTRAP_BOLDSTO) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-sto', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDSTO);   // (env SNAPTRAP_BOLDSTO=bold|classic: round 16, 12c / 12d2)
  if (process.env.SNAPTRAP_SPRAYERS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sprayers', m); } catch (e) {} }, process.env.SNAPTRAP_SPRAYERS);   // (env SNAPTRAP_SPRAYERS=on|off: round 18's stomach sprayers, acid18)
  if (process.env.SNAPTRAP_GUTCUT) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutcut', m); } catch (e) {} }, process.env.SNAPTRAP_GUTCUT);   // (env SNAPTRAP_GUTCUT=tight|classic|longtake|handheld: round 15, 14_camera)
  if (process.env.SNAPTRAP_LS) await p.addInitScript((kv) => { try { for (const s of kv.split(',')) { const i = s.indexOf('='); localStorage.setItem(s.slice(0, i), s.slice(i + 1)); } } catch (e) {} }, process.env.SNAPTRAP_LS);   // (env SNAPTRAP_LS=key=value,...: any toggles, e.g. snaptrap-sph17=new)
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.stopace) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stopace', m); } catch (e) {} }, opt.stopace);   // (--stopace slow|classic: round 10)
  if (opt.stowave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stowave', m); } catch (e) {} }, opt.stowave);   // (--stowave waves|classic: round 13)
  if (opt.gulwave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulwave', m); } catch (e) {} }, opt.gulwave);   // (--gulwave waves|classic: round 14, the gullet)
  if (opt.gulsquash) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulsquash', m); } catch (e) {} }, opt.gulsquash);   // (--gulsquash on|off: round 14b, her squash under the gullet's rings, 12a6)
  if (opt.shots) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-shots', m); } catch (e) {} }, opt.shots);   // (--shots story|classic, 14_camera)
  if (opt.xray) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-xray', m); } catch (e) {} }, opt.xray);   // (--xray on|off, 15b)
  if (opt.walls) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-walls', m); } catch (e) {} }, opt.walls);   // (--walls gpu|cpu: round 10, 12e)
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  if (process.env.SNAPTRAP_BOLDGUL) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gul', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDGUL);   // (env SNAPTRAP_BOLDGUL=bold|classic: round 16, b16g)
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.style('ps1'); s.S.hand = 0; s.play(false); })()`);
  await p.evaluate(PAGE.replace('__FILLD', String(+opt.filld)));
  const t0 = +opt.t0, t1 = opt.t1 !== null ? +opt.t1 : await p.evaluate(() => window.__st.dbg.T.T_BLACK), dt = +opt.dt, rows = [];   // t1 defaults to the page's T_BLACK
  if (flags.follow) {
    await p.evaluate(`window.__st.setT(${t0}); window.__st.follow(true);`); await p.waitForTimeout(300);
    await p.evaluate(`window.__st.S.speed = 0.5; window.__st.play(true)`);
    for (;;) { const r = await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__lens.at(true))))); rows.push(r); if (r.t >= t1 || rows.length > 4000) break; }
    await p.evaluate(`window.__st.play(false)`);
  } else {
    await p.evaluate(`window.__st.cine(); window.__st.stepTo(${t0 - 0.3})`);
    const N = Math.round((t1 - t0) / dt);
    for (let i0 = 0; i0 <= N; i0 += 40) {
      const part = await p.evaluate(([t0, dt, i0, i1, rays]) => { const out = []; for (let i = i0; i < i1; i++) { window.__st.stepTo(t0 + i * dt); out.push(window.__lens.at(rays)); } return out; }, [t0, dt, i0, Math.min(N + 1, i0 + 40), !!flags.rays]);
      rows.push(...part);
    }
  }
  const names = await p.evaluate(`window.__lens.names()`);
  await b.close();
  const th = { body: +opt.body, tent: +opt.tent, wall: +opt.wall, pool: +opt.pool, near: +opt.near, fill: +opt.fill };
  const bad = (r) => { if (!r.vis) return ''; const f = []; if (r.body < th.body) f.push('body'); if (r.tent < th.tent) f.push('tent' + r.who); if (r.wall < th.wall) f.push('wall'); if (r.pool !== 9 && Math.abs(r.pool) < th.pool) f.push('pool');
    if (r.sight < 0.97) f.push(r.sk === 'tent' ? 'blockTent' : 'thru:' + r.sk); if (r.near < th.near) f.push('near:' + r.nk); if (r.fill > th.fill) f.push('fill' + r.fill); return f.join('+'); };
  if (flags.rows) for (const r of rows) console.log(`t=${r.t.toFixed(2)} #${r.shot} body ${r.body} tent ${r.tent}(${r.who}) wall ${r.wall} pool ${r.pool} clear ${r.clear} face ${r.face} head ${r.head} dist ${r.dist} sight ${r.sight}${r.sk ? '(' + r.sk + ')' : ''} near ${r.near}${r.nk ? '(' + r.nk + ')' : ''} fill ${r.fill} f35 ${r.fill35} ${bad(r)}`);
  const per = new Map(); for (const r of rows) { const k = r.shot < 0 ? 'FOLLOW' : (names[r.shot] || '#' + r.shot); if (!per.has(k)) per.set(k, []); per.get(k).push(r); }
  let nBad = 0;
  console.log(`models ${opt.models || 'detailed'}  ${rows.length} frames  thresholds body ${th.body} tent ${th.tent} wall ${th.wall} pool ${th.pool}`);
  console.log('shot'.padEnd(40) + 't0     n   body   tent   wall   pool   face  head>1 sight  near  fill  flagged');
  for (const [k, v] of per) { const mn = (f) => Math.min(...v.map((r) => r[f])).toFixed(2).padStart(6), fl = v.filter((r) => bad(r)); nBad += fl.length;
    const pools = v.filter((r) => r.pool !== 9), pmin = pools.length ? pools.reduce((m, r) => (Math.abs(r.pool) < Math.abs(m) ? r.pool : m), 9).toFixed(2).padStart(6) : '     -';
    console.log(k.slice(0, 39).padEnd(40) + v[0].t.toFixed(2).padStart(5) + String(v.length).padStart(4) + ' ' + mn('body') + ' ' + mn('tent') + ' ' + mn('wall') + ' ' + pmin + ' ' + (v.reduce((s, r) => s + r.face, 0) / v.length).toFixed(2).padStart(6) + String(v.filter((r) => r.head > 1).length).padStart(6) + ' ' + mn('sight') + mn('near') + Math.max(...v.map((r) => r.fill)).toFixed(2).padStart(6) + '   ' +
      (fl.length ? fl.length + ': ' + fl.slice(0, 6).map((r) => r.t.toFixed(2) + ' ' + bad(r)).join(', ') : '')); }
  console.log(nBad ? `${nBad} flagged frames` : 'lens clear on every frame');
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 10).join('\n')); process.exitCode = 2; } else if (nBad) process.exitCode = 2;
})();
