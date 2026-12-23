#!/usr/bin/env node
/* Camera review (round 18): the directed shot list over the whole film, one representative still per shot, each shot's lens, a few framing
   measurements, and inside the stomach the chamber's room around her.
   usage: NODE_PATH=... node tools/cam_review.js [--html snaptrap.html] [--out DIR] [--size 640x400] [--t0 0] [--t1 95] [--dt 0.1]
                                                [--lens "t:px,py,pz:lx,ly,lz:fov;t|frame|yaw|dist|height|lookK|fov;..."]   (mock stills from proposed
                                                lenses, mock_<t>.png; see the mock branch below for the second, her-relative form)
   Writes DIR/shots.json and DIR/shot_NN.png (at each shot's middle; through the film's own post, default style).
   Per shot, at its middle:  lens position, look target (the point on the view ray nearest her hip), fov; her hip / head / feet in NDC;
     inFrame  how many of her 7 landmarks (head, chest, hip, hands, feet) are inside the frame;  span  her landmarks' NDC extent (0..2);
     below    the lens below her pelvis looking up (lens y < hip y - 0.05 and the view ray climbing > 15 degrees);
     rear     the frame centred on her rear: hip within 0.35 NDC of centre, her pelvis's back toward the lens, head not in frame or far off;
     stomach  (in the chamber) the free room from her head: up to the wall, to each side and fore / aft, down to the acid; the chamber's
              floor (acid) to roof at her; her height (bone extent). */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'cams', size: '640x400', t0: '0', t1: '95', dt: '0.1', lens: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
const [W, H] = opt.size.split('x').map(Number);
(async () => {
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } }); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 300000 });
  await p.waitForTimeout(1000);
  await p.evaluate(() => { const s = window.__st; s.start('director'); document.querySelectorAll('details.panel').forEach((d) => d.open = false); document.body.classList.add('clean'); s.cine(); });
  await p.addStyleTag({ content: 'details.panel, #hud, .panel, #ui, #bar { display: none !important; }' }).catch(() => {});
  await p.evaluate(`(() => {
    const d = window.__st.dbg, THREE = d.THREE, V = THREE.Vector3;
    const bones = []; d.char.traverse((o) => { if (o.isBone) bones.push(o); });
    const ray = new THREE.Raycaster();
    window.__cr = {
      name(t) { const P = d.pose(t), L = d.stagedShots(t, P), i = d.shotIndex(t, P); return [L[i][0], L[i][1]]; },
      measure(t) {
        const cam = d.cam; cam.updateMatrixWorld(); const pos = cam.position.clone(), dir = new V(); cam.getWorldDirection(dir);
        d.char.updateMatrixWorld(true);
        const hip = d.wp(d.R.pelvis).clone(), head = d.wp(d.R.head).clone(), lm = { head, hip, chest: hip.clone().lerp(head, 0.6) };
        for (const k of ['armL', 'armR']) if (d.R[k] && d.R[k].hand) lm[k] = d.wp(d.R[k].hand).clone();
        for (const k of ['legL', 'legR']) if (d.R[k]) { const f = d.R[k].ft || d.R[k].ankle; if (f) lm[k] = d.wp(f).clone(); }
        const ndc = {}; let inF = 0, n = 0, mn = [9, 9], mx = [-9, -9];
        for (const k in lm) { const q = lm[k].clone().project(cam); const ok = q.z < 1 && Math.abs(q.x) <= 1 && Math.abs(q.y) <= 1; ndc[k] = [+q.x.toFixed(2), +q.y.toFixed(2), ok ? 1 : 0]; n++; if (ok) { inF++; mn = [Math.min(mn[0], q.x), Math.min(mn[1], q.y)]; mx = [Math.max(mx[0], q.x), Math.max(mx[1], q.y)]; } }
        const tgtD = Math.max(0.05, hip.clone().sub(pos).dot(dir)), tgt = pos.clone().addScaledVector(dir, tgtD);
        // her pelvis's facing: the hip bone's local +z in the world (the rig faces +z), projected flat
        const q = new THREE.Quaternion(); d.R.pelvis.getWorldQuaternion(q); const fwd = new V(0, 0, 1).applyQuaternion(q);
        const toCam = pos.clone().sub(hip).normalize(), back = fwd.dot(toCam);
        const below = pos.y < hip.y - 0.05 && dir.y > Math.sin(15 * Math.PI / 180) && ndc.hip[2] === 1;
        const rear = ndc.hip[2] === 1 && Math.hypot(ndc.hip[0], ndc.hip[1]) < 0.35 && back < -0.5 && (!ndc.head[2] || Math.hypot(ndc.head[0], ndc.head[1]) > 0.75);
        const out = { pos: pos.toArray().map((x) => +x.toFixed(2)), tgt: tgt.toArray().map((x) => +x.toFixed(2)), fov: +cam.fov.toFixed(1), dist: +pos.distanceTo(hip).toFixed(2),
          inFrame: inF + '/' + n, span: inF > 1 ? +Math.max(mx[0] - mn[0], mx[1] - mn[1]).toFixed(2) : 0, ndc, below, rear, back: +back.toFixed(2), xray: d.XRU ? d.XRU.uXMode.value : 0 };
        // in the chamber: the room round her
        if (d.stomach.visible && t >= d.T.T_FALL - 0.3 && t < d.T.T_AFTER) {
          const ys = bones.map((o) => o.getWorldPosition(new V()).y); const hgt = Math.max(...ys) - Math.min(...ys);
          const pool = d.poolYAt ? d.poolYAt(t) : null, top = head.clone().add(new V(0, 0.08, 0));
          const hit = (o, v) => { ray.set(o, v.clone().normalize()); ray.far = 6; const h = ray.intersectObject(d.stomach, false); return h.length ? +h[0].distance.toFixed(2) : null; };
          const S = d.side.clone(), A = d.away.clone();
          const st = { height: +hgt.toFixed(2), up: hit(top, new V(0, 1, 0)), left: hit(head, S.clone().negate()), right: hit(head, S), fore: hit(head, A), aft: hit(head, A.clone().negate()),
            headToAcid: pool != null ? +(head.y - pool).toFixed(2) : null };
          const roof = hit(new V(hip.x, (pool != null ? pool : hip.y) + 0.02, hip.z), new V(0, 1, 0)); st.floorToRoof = roof; st.lensToWall = hit(pos, dir);
          out.stomach = st;
        }
        return out; } };
  })()`);
  const shots = [], t0 = +opt.t0, t1 = +opt.t1, dt = +opt.dt;
  if (!opt.lens) {
    let cur = null;
    for (let t = t0; t <= t1 + 1e-6; t += dt) {
      const r = await p.evaluate((t) => { try { return window.__cr.name(t); } catch (e) { return null; } }, t);
      if (!r) continue; const key = r[0] + '@' + r[1].toFixed(2);
      if (!cur || cur.key !== key) { if (cur) cur.t1 = +t.toFixed(2); cur = { key, name: r[0], t0: +Math.max(t0, r[1]).toFixed(2), t1: null }; shots.push(cur); }
    }
    if (cur) cur.t1 = t1;
    let k = 0;
    for (const s of shots) {
      const tm = +(s.t0 + 0.5 * (s.t1 - s.t0)).toFixed(2); s.tm = tm;
      await p.evaluate((t) => { window.__st.cine(); window.__st.stepTo(t); }, tm); await p.waitForTimeout(250);
      s.m = await p.evaluate((t) => window.__cr.measure(t), tm);
      s.file = `shot_${String(k).padStart(2, '0')}.png`; await p.screenshot({ path: path.join(opt.out, s.file), timeout: 120000 });
      process.stdout.write(`${k}\t${s.t0}-${s.t1}\t${s.name}\t${JSON.stringify({ pos: s.m.pos, fov: s.m.fov, inF: s.m.inFrame, span: s.m.span, below: s.m.below, rear: s.m.rear, st: s.m.stomach })}\n`); k++;
    }
    fs.writeFileSync(path.join(opt.out, 'shots.json'), JSON.stringify(shots, null, 1));
  } else {
    for (const e of opt.lens.split(';')) {
      // "t:px,py,pz:lx,ly,lz[:fov]" a fixed lens, or "t|frame|yaw|dist|height|lookK|fov": a lens placed from her at time t, frame = face (her
      // facing, turned by yaw degrees) | away | -away | side | -side (the film's axes), dist m off her head flat, height m above her head,
      // looking at her chest (lookK 0) .. head (1)
      let spec;
      if (e.includes('|')) { const [t, fr, yaw, dist, hgt, lk, fv, sc] = e.split('|'); spec = { t: +t, auto: { fr, yaw: +yaw, dist: +dist, hgt: +hgt, lk: +lk }, fv: +fv, sc: sc ? +sc : 1 }; }
      else { const [t, ps, ls, fv] = e.split(':'); spec = { t: +t, P: ps.split(',').map(Number), L: ls.split(',').map(Number), fv: fv ? +fv : 0 }; }
      const lens = await p.evaluate((sp) => { const s = window.__st, d = s.dbg, V = d.THREE.Vector3; s.cine(); s.stepTo(sp.t);
        let P = sp.P, L = sp.L, L2 = null;
        if (sp.auto) { const A = sp.auto; d.char.updateMatrixWorld(true); const hip = d.wp(d.R.pelvis).clone(), head = d.wp(d.R.head).clone(), q = new d.THREE.Quaternion();
          d.R.head.getWorldQuaternion(q); let f = new V(0, 0, 1).applyQuaternion(q).setY(0).normalize();
          if (sp.sc !== 1) { d.stomach.scale.multiplyScalar(sp.sc); d.pool.scale.set(sp.sc, 1, sp.sc); d.stomach.updateMatrixWorld(true); }
          if (A.fr === 'room' || A.fr === 'tube') {          // room: of 24 bearings, the one most toward her face that has dist + 0.25 m clear of the walls (raycast); tube: on the gullet's line, dist m ahead of her head (negative: behind)
            const face = f.clone(), ray = new d.THREE.Raycaster(), walls = [d.stomach, d.gullet].filter((o) => o && o.visible);
            if (A.fr === 'tube') { const g = d.gulletCurve, n = 400; let bi = 0, bd = 1e9; for (let i = 0; i <= n; i++) { const dd = g.getPointAt(i / n).distanceTo(head); if (dd < bd) { bd = dd; bi = i; } }
              const L = g.getLength(), u = Math.min(1, Math.max(0, bi / n + A.dist / L)); P = g.getPointAt(u).add(new V(0, A.hgt, 0)).toArray(); L2 = head.toArray(); }
            else { let best = null, bs = -9; for (let k = 0; k < 24; k++) { const g = face.clone().applyAxisAngle(new V(0, 1, 0), k / 24 * Math.PI * 2 + A.yaw * Math.PI / 180); const o = head.clone().add(new V(0, A.hgt, 0));
                ray.set(o, g); ray.far = 8; const h = ray.intersectObjects(walls, false), room = h.length ? h[0].distance : 8; const sc = (room >= A.dist + 0.25 ? 1 : -1 + room / (A.dist + 0.25)) + 0.6 * g.dot(face); if (sc > bs) { bs = sc; best = g; } }
              f = best; }
          }
          else if (A.fr === 'away') f = d.away.clone(); else if (A.fr === '-away') f = d.away.clone().negate(); else if (A.fr === 'side') f = d.side.clone(); else if (A.fr === '-side') f = d.side.clone().negate();
          if (A.fr !== 'room' && A.fr !== 'tube') f.applyAxisAngle(new V(0, 1, 0), A.yaw * Math.PI / 180);
          if (A.fr === 'tube') { P = P; L = (L2 || head.toArray()); } else {
          const pos = head.clone().addScaledVector(f, A.dist).add(new V(0, A.hgt, 0)), chest = hip.clone().lerp(head, 0.6), look = chest.lerp(head, A.lk);
          P = pos.toArray(); L = look.toArray(); } }
        s.camAt(P, L); s.stepTo(sp.t); if (sp.sc !== 1) { d.stomach.scale.copy(d.STO_R).multiplyScalar(sp.sc); d.pool.scale.set(sp.sc, 1, sp.sc); } if (sp.fv) { d.cam.fov = sp.fv; d.cam.updateProjectionMatrix(); } return [P.map((x) => +x.toFixed(2)), L.map((x) => +x.toFixed(2))]; }, spec);
      const t = spec.t, ps = lens[0], ls = lens[1];
      await p.waitForTimeout(250); const m = await p.evaluate((t) => window.__cr.measure(t), +t);
      await p.screenshot({ path: path.join(opt.out, `mock_${t}${spec.sc && spec.sc !== 1 ? '_x' + spec.sc : ''}.png`), timeout: 120000 });
      await p.evaluate(() => { const d = window.__st.dbg; d.stomach.scale.copy(d.STO_R); d.pool.scale.set(1, 1, 1); }); process.stdout.write(`mock ${t}\t${JSON.stringify({ lens: ps, look: ls, m })}\n`); }
  }
  if (errs.length) console.log('page errors: ' + errs.slice(0, 5).join(' | '));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
