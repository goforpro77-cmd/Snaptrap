#!/usr/bin/env node
/* Camera survey: for scene times across Act IV (or any span), score the directed shot and a ring of candidate cameras around her.
   usage: node tools/cam_survey.js [--html build.html] [--out DIR] [--label before] [--t0 17.5] [--t1 44] [--step 0.25]
                                   [--size 160x100] [--style ps1] [--times "20,21.5"] [--shots-only] [--sheets] [--top 3] [--follow] [--models ps1|detailed]
   Per candidate, in the page (window.__st.dbg):
     - the gut walls are re-deformed for that lens (12a_gut_anim opens round the camera), then three small renders:
       colour (exposure: mean / clipped / dark, and her own mean luminance), a mask (her white, everything else black, DoubleSide),
       and her alone (so vis = her pixels left after occlusion / her pixels unoccluded);
     - fill: the fraction of the frame she covers once occluded; cut: the fraction of her pixels on the frame border;
     - head: 5 points round her head projected and tested against both masks; face: her face toward the lens (-1..1);
     - clear: analytic free-space clearance (gutClear: inside the funnel / gullet / chamber, above the pool; outside: above the ground);
       body: the lens's distance to her body spheres.
   Writes DIR/<label>_survey.json, DIR/<label>_shots.csv (per directed shot: mean / min score), and with --sheets contact sheets
   DIR/<label>_beat_NN.png (the directed shot and the top candidates per beat, at sheet size, through the real post pipeline).
   --follow scores the follow camera instead of the directed shot (plays forward through the span in real frames). */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'survey', label: 'survey', t0: '17.5', t1: '44', step: '0.25', size: '160x100', style: 'ps1', times: null, top: '3', sheetsize: '480x300' }, flags = {};
for (let i = 0; i < a.length; i++) { if (['--sheets', '--shots-only', '--follow'].includes(a[i])) flags[a[i].slice(2)] = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
const [W, H] = opt.size.split('x').map(Number);

/* ---- in-page probe (runs in the page; `d` is window.__st.dbg) ---- */
const PAGE = String.raw`
window.__probe = (() => {
  const d = window.__st.dbg, THREE = d.THREE, V = THREE.Vector3;
  const mats = { white: new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), whiteS: new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, skinning: true }),
    black: new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), blackS: new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, skinning: true }),
    // r128 keeps one program per material: instanced meshes with and without instance colours each need their own
    blackI: new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), blackIC: new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }) };
  let rt = null, buf = null, W0 = 0, H0 = 0;
  const underHer = (o) => { for (let q = o; q; q = q.parent) if (q === d.char) return true; return false; };
  const ghost = (m) => m && (m.blending === THREE.AdditiveBlending || (m.transparent && m.opacity < 0.6));
  function swap(mode) {                                     // mode: 'mask' | 'alone'; returns a restore function
    const saved = [];
    d.scene.traverse((o) => {
      if (!o.visible) return;
      const her = underHer(o);
      if (o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) {
        if (her) { saved.push([o, o.material, o.visible]); o.material = o.isSkinnedMesh ? mats.whiteS : mats.white; }
        else if (mode === 'alone' || ghost(Array.isArray(o.material) ? o.material[0] : o.material)) { saved.push([o, o.material, o.visible]); o.visible = false; }
        else { saved.push([o, o.material, o.visible]); o.material = o.isSkinnedMesh ? mats.blackS : o.isInstancedMesh ? (o.instanceColor ? mats.blackIC : mats.blackI) : mats.black; }
      } else if (o.isPoints || o.isLine || o.isSprite) { saved.push([o, o.material, o.visible]); o.visible = false; }
    });
    return () => { for (const [o, m, v] of saved) { o.material = m; o.visible = v; } };
  }
  function grab(W, H) { d.renderer.setRenderTarget(rt); d.renderer.setClearColor(0x000000, 1); d.renderer.clear(); d.renderer.render(d.scene, d.cam); d.renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf); d.renderer.setRenderTarget(null); return buf.slice(); }
  function candidates(t, mode) {
    const T = d.T, P = d.pose(t), her = d.char.position.clone(), head = d.wp(d.R.head), chest = her.clone().lerp(head, 0.45), list = [];
    const sh = d.shotAt(t, P); list.push({ name: 'SHOT', p: sh[0].clone(), l: sh[1].clone(), u: sh[2] ? sh[2].clone() : null });
    if (mode === 'shots') return { list, her, head, chest };
    const inTube = t >= T.T_GULP + 0.35 && t < T.T_FALL;
    if (inTube) {
      const s = d.herS(t), L = d.gulletCurve.getLength();
      for (const al of [-1.2, -0.8, -0.5, -0.3, 0.3, 0.5, 0.8, 1.2]) for (const [ou, ob, on] of [[0, 0, 'axis'], [0.15, 0, 'up'], [-0.15, 0, 'down'], [0, 0.15, 'L'], [0, -0.15, 'R']]) {
        const sc = Math.min(1.08, Math.max(-0.08, s + al / L)), scc = Math.min(1, Math.max(0, sc)), tn = d.gulletCurve.getTangentAt(scc), gu = d.gulletUp(scc), bn = new V().crossVectors(tn, gu).normalize();
        const p = d.gulletCurve.getPointAt(scc).addScaledVector(tn, (sc - scc) * L).addScaledVector(gu, ou).addScaledVector(bn, ob);
        const l = al < 0 ? chest.clone().lerp(head, 0.5) : chest.clone();
        list.push({ name: (al < 0 ? 'behind' : 'ahead') + ' ' + Math.abs(al) + 'm ' + on, p, l });
      }
    } else {
      const fwd = new V(0, 0, 1).applyQuaternion(d.char.getWorldQuaternion(new THREE.Quaternion())).setY(0); if (fwd.lengthSq() < 1e-4) fwd.copy(d.away); fwd.normalize();
      const yaw0 = Math.atan2(fwd.x, fwd.z), rs = d.inGut(t) ? [0.7, 1.1, 1.6] : [1.3, 2.3, 3.6];
      const names = ['front', 'front-L', 'L', 'back-L', 'back', 'back-R', 'R', 'front-R'];
      for (const r of rs) for (let k = 0; k < 8; k++) for (const el of [0.2, 0.75]) {
        const az = yaw0 + k * Math.PI / 4, dir = new V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
        list.push({ name: names[k] + ' r' + r + (el > 0.5 ? ' high' : ' low'), p: chest.clone().addScaledVector(dir, r), l: chest.clone() });
      }
    }
    return { list, her, head, chest };
  }
  function measure(t, c, W, H, extra) {
    const cam = d.cam, real = performance.now() / 1000;
    cam.position.copy(c.p); if (c.u) cam.up.copy(c.u); else cam.up.set(0, 1, 0); cam.lookAt(c.l); cam.up.set(0, 1, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    if (d.inGut(t)) d.gutAnim(t, real);                     // the walls open round this lens as they would in play
    d.scene.updateMatrixWorld(true);
    const col = grab(W, H);
    let r = swap('mask'); const mask = grab(W, H); r();
    r = swap('alone'); const alone = grab(W, H); r();
    let herPix = 0, visPix = 0, border = 0, sl = 0, clip = 0, dark = 0, herL = 0, cx = 0, cy = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, L = (0.2126 * col[i] + 0.7152 * col[i + 1] + 0.0722 * col[i + 2]) / 255;
      sl += L; if (L > 0.97) clip++; if (L < 0.03) dark++;
      if (alone[i] > 128) { herPix++; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) border++; }
      if (mask[i] > 128) { visPix++; herL += L; cx += x; cy += y; } }
    const N = W * H, vis = herPix ? visPix / herPix : 0;
    // head points
    const head = d.wp(d.R.head), q = d.R.head.getWorldQuaternion(new THREE.Quaternion()), hc = head.clone().add(new V(0, 0.1, 0.02).applyQuaternion(q));
    const right = new V(1, 0, 0).applyQuaternion(cam.quaternion), upv = new V(0, 1, 0).applyQuaternion(cam.quaternion);
    let hv = 0; for (const [u, v] of [[0, 0], [0.06, 0], [-0.06, 0], [0, 0.06], [0, -0.06]]) { const pp = hc.clone().addScaledVector(right, u).addScaledVector(upv, v).project(cam);
      if (pp.z < 1 && Math.abs(pp.x) < 1 && Math.abs(pp.y) < 1) { const x = Math.floor((pp.x * 0.5 + 0.5) * W), y = Math.floor((pp.y * 0.5 + 0.5) * H), i = (y * W + x) * 4; if (mask[i] > 128) hv++; } }
    const faceFwd = new V(0, 0, 1).applyQuaternion(q), toCam = cam.position.clone().sub(hc).normalize(), face = faceFwd.dot(toCam);
    let body = 1e9; for (const b of d.herBodyPts) body = Math.min(body, cam.position.distanceTo(b.p) - b.r);
    if (!d.inGut(t) || t > d.T.T_STILL + 0.6) body = Math.min(body, cam.position.distanceTo(head) - 0.13);
    const m = { name: c.name, p: c.p.toArray().map((v) => +v.toFixed(3)), l: c.l.toArray().map((v) => +v.toFixed(3)), vis: +vis.toFixed(3), fill: +(visPix / N).toFixed(4), cut: herPix ? +(border / herPix).toFixed(3) : 0,
      lum: +(sl / N).toFixed(3), clip: +(clip / N).toFixed(3), dark: +(dark / N).toFixed(3), herLum: visPix ? +(herL / visPix).toFixed(3) : 0, cx: visPix ? +(cx / visPix / W).toFixed(3) : -1, cy: visPix ? +(cy / visPix / H).toFixed(3) : -1,
      head: hv / 5, face: +face.toFixed(2), clear: +d.gutClear(cam.position, t).toFixed(3), body: +body.toFixed(3), ...(extra || {}) };
    return m;
  }
  return {
    run(t, W, H, mode) {
      if (!rt || W !== W0 || H !== H0) { rt = new THREE.WebGLRenderTarget(W, H); buf = new Uint8Array(W * H * 4); W0 = W; H0 = H; }
      const savePos = d.cam.position.clone(), saveQ = d.cam.quaternion.clone();
      const { list } = candidates(t, mode);
      const out = [];
      for (const c of list) { const clr = d.gutClear(c.p, t); if (c.name !== 'SHOT' && clr < -0.08) continue; out.push(measure(t, c, W, H)); }
      d.cam.position.copy(savePos); d.cam.quaternion.copy(saveQ);
      const si = d.shotIndex(t, d.pose(t)); let shots = d.shotList(t, d.pose(t));
      return { t, shotIdx: si, cands: out };
    },
    follow(t, W, H) {                                         // score what the follow cam is showing right now
      if (!rt || W !== W0 || H !== H0) { rt = new THREE.WebGLRenderTarget(W, H); buf = new Uint8Array(W * H * 4); W0 = W; H0 = H; }
      const p = d.cam.position.clone(), l = d.orbit.target.clone(), q = d.cam.quaternion.clone();
      const m = measure(t, { name: 'FOLLOW', p, l }, W, H); d.cam.position.copy(p); d.cam.quaternion.copy(q); return m;
    },
    cuts(t0, t1) { const out = []; let last = -1; for (let t = t0; t <= t1 + 1e-6; t += 0.01) { const i = d.shotIndex(t, d.pose(t)); if (i !== last) { out.push([+t.toFixed(2), i]); last = i; } } return out; },
  };
})();`;

function score(m, t, T) {
  const fillS = m.fill < 0.05 ? m.fill / 0.05 : m.fill > 0.45 ? Math.max(0, 1 - (m.fill - 0.45) / 0.35) : 1;
  const expS = (m.herLum < 0.1 ? m.herLum / 0.1 : 1) * (1 - Math.min(1, m.clip * 3)) * (m.lum < 0.04 ? 0.5 + 12 * m.lum : 1);
  const cutS = 1 - Math.min(1, m.cut * 4), faceS = 0.5 + 0.5 * m.face;
  let s = 0.3 * m.vis + 0.2 * fillS + 0.15 * m.head + 0.15 * expS + 0.1 * cutS + 0.1 * faceS;
  const pen = [];
  if (m.clear < 0) { s -= 0.5 * Math.min(1, -m.clear / 0.15); pen.push('outside'); }
  if (m.body < 0.03) { s -= 0.4; pen.push('in-her'); }
  if (m.vis < 0.5 && m.fill > 0) pen.push('occluded');
  if (m.fill < 0.02) pen.push('tiny');
  if (m.fill > 0.55) pen.push('fur-wall');
  return { score: +s.toFixed(3), fillS: +fillS.toFixed(2), expS: +expS.toFixed(2), pen: pen.join(',') };
}

(async () => {
  fs.mkdirSync(opt.out, { recursive: true });
  const [SW, SH] = opt.sheetsize.split('x').map(Number);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: SW, height: SH } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('director'); s.style(${JSON.stringify(opt.style)}); document.querySelectorAll('details.panel').forEach((d) => d.open = false); document.body.classList.add('clean'); })()`);
  await p.evaluate(PAGE);
  const frames = (n) => p.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const t0 = +opt.t0, t1 = +opt.t1, step = +opt.step;
  const cuts = await p.evaluate(`__probe.cuts(${t0}, ${t1})`);
  let times = [];
  if (opt.times) times = opt.times.split(',').map(Number);
  else { for (let t = t0; t <= t1 + 1e-6; t += step) times.push(+t.toFixed(2)); for (const [tc] of cuts) times.push(+(tc - 0.06).toFixed(2), +(tc + 0.06).toFixed(2)); }
  times = [...new Set(times)].filter((t) => t >= t0 - 0.1 && t <= t1 + 0.1).sort((x, y) => x - y);
  const names = await p.evaluate(`(() => { const d = window.__st.dbg; const P = d.pose(0); return null; })()`);
  void names;
  const res = [], started = Date.now();
  if (flags.follow) {
    // play through in real frames with the follow cam on, and score what it shows every step
    await p.evaluate(`window.__st.setT(${t0}); window.__st.follow(true);`); await frames(3);
    for (const t of times) {
      await p.evaluate(`window.__st.setT(${t})`); await frames(1);
      await p.evaluate(`window.__st.S.speed = 1; window.__st.play(true)`); await frames(4); await p.evaluate(`window.__st.play(false)`); await frames(1);
      const tt = await p.evaluate('window.__st.t');
      const m = await p.evaluate(`__probe.follow(${tt}, ${W}, ${H})`); Object.assign(m, score(m, tt)); res.push({ t: tt, cands: [m] });
      process.stdout.write(`t=${tt.toFixed(2)} follow ${m.score} vis=${m.vis} fill=${m.fill} clear=${m.clear} ${m.pen}\n`);
    }
  } else {
    for (const t of times) {
      await p.evaluate(`window.__st.cine(); window.__st.setT(${t})`); await frames(2);
      const r = await p.evaluate(`__probe.run(${t}, ${W}, ${H}, ${JSON.stringify(flags['shots-only'] ? 'shots' : 'all')})`);
      for (const m of r.cands) Object.assign(m, score(m, t));
      const shot = r.cands[0], best = r.cands.slice(1).sort((x, y) => y.score - x.score)[0];
      res.push(r);
      process.stdout.write(`t=${t.toFixed(2)} shot#${r.shotIdx} ${shot.score} (vis ${shot.vis} fill ${shot.fill} head ${shot.head} lum ${shot.herLum} clr ${shot.clear} ${shot.pen})` + (best ? `  best ${best.score} ${best.name}` : '') + `  [${((Date.now() - started) / 1000).toFixed(0)}s]\n`);
    }
  }
  // shot names in order (director list) for the per-shot table
  const shotNames = await p.evaluate(`(() => { const d = window.__st.dbg; return [...document.querySelectorAll('#shots button')].map((b) => b.textContent.replace(/^\\s*\\d+\\s*/, '').replace(/\\s*[\\d.]+s\\s*$/, '')); })()`);
  fs.writeFileSync(path.join(opt.out, `${opt.label}_survey.json`), JSON.stringify({ times, cuts, shotNames, res }, null, 0));
  // per-shot table
  const per = new Map();
  for (const r of res) { const s = r.cands[0]; const key = flags.follow ? 'FOLLOW' : (shotNames[r.shotIdx] || ('#' + r.shotIdx)); if (!per.has(key)) per.set(key, []); per.get(key).push(s); }
  const lines = ['shot,n,mean,min,vis,fill,head,herLum,clear_min,penalties'];
  for (const [k, v] of per) { const mean = (f) => (v.reduce((a, m) => a + m[f], 0) / v.length).toFixed(3);
    lines.push(`"${k}",${v.length},${mean('score')},${Math.min(...v.map((m) => m.score)).toFixed(3)},${mean('vis')},${mean('fill')},${mean('head')},${mean('herLum')},${Math.min(...v.map((m) => m.clear)).toFixed(3)},"${[...new Set(v.map((m) => m.pen).filter(Boolean))].join(' ')}"`); }
  fs.writeFileSync(path.join(opt.out, `${opt.label}_shots.csv`), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  // contact sheets: per directed shot (beat), the shot itself and the top candidates, at the beat's middle sample
  if (flags.sheets && !flags.follow) {
    const top = +opt.top; let n = 0;
    for (const [k] of per) {
      const rs = res.filter((r) => (shotNames[r.shotIdx] || ('#' + r.shotIdx)) === k); const r = rs[Math.floor(rs.length / 2)];
      const picks = [r.cands[0], ...r.cands.slice(1).sort((x, y) => y.score - x.score).slice(0, top)];
      const files = [], labels = [];
      for (const [j, c] of picks.entries()) {
        if (j === 0) await p.evaluate(`window.__st.cine(); window.__st.setT(${r.t})`);
        else await p.evaluate(`window.__st.setT(${r.t}); window.__st.camAt(${JSON.stringify(c.p)}, ${JSON.stringify(c.l)})`);
        await frames(3); await p.waitForTimeout(150);
        const f = path.join(opt.out, `${opt.label}_beat${String(n).padStart(2, '0')}_${j}.png`); await p.screenshot({ path: f, timeout: 120000 }); files.push(f);
        labels.push(`${j === 0 ? 'SHOT: ' + k : c.name}  t=${r.t}  score ${c.score}  vis ${c.vis} fill ${c.fill} head ${c.head} lum ${c.herLum} ${c.pen}`);
      }
      const sheet = path.join(opt.out, `${opt.label}_beat_${String(n).padStart(2, '0')}.png`);
      execFileSync('python3', ['-c', `import sys,json\nfrom PIL import Image, ImageDraw\nf=json.loads(sys.argv[2]);L=json.loads(sys.argv[3]);ims=[Image.open(x).convert('RGB') for x in f];w,h=ims[0].size;c=2;r=(len(ims)+1)//2\ns=Image.new('RGB',(w*c,h*r))\nfor i,m in enumerate(ims):\n  d=ImageDraw.Draw(m);d.rectangle([0,0,w,14],fill=(0,0,0));d.text((3,1),L[i][:90],fill=(255,255,120) if i==0 else (200,255,200));s.paste(m,((i%c)*w,(i//c)*h))\ns.save(sys.argv[1])\nimport os\nfor x in f: os.remove(x)`, sheet, JSON.stringify(files), JSON.stringify(labels)]);
      console.log('sheet: ' + sheet); n++;
    }
  }
  await b.close();
  console.log(`done in ${((Date.now() - started) / 1000).toFixed(0)}s`);
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 10).join('\n')); process.exitCode = 2; }
})();
