#!/usr/bin/env node
/* Neutral turnaround of the explorer (round 11): the scenery hidden, a plain backdrop and a key + fill light, the lens orbiting her
   at hip height from front / 3-4 / side / back / 3-4 back, at one scene time (default 4.3 s: standing in the clearing). Also prints
   her bind-pose proportions (from the skinned meshes' bind geometry, char space): sole, chin, crown (skull midline, ears excluded),
   brim top, height, head height and heads-tall, shoulder width (deltoid to deltoid), and the head's share of her height.
   usage: node tools/turnaround.js --html snaptrap.html --out DIR [--prefix ta] [--models ps1] [--style color] [--t 4.3] [--dist 2.6]
          [--size 640x720] [--measure-only]
   Writes <prefix>_<view>.png and <prefix>_sheet.png (needs python3 + PIL). */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'shots', prefix: 'ta', models: null, style: null, t: '4.3', dist: '2.6', size: '640x720', 'measure-only': null };
for (let i = 0; i < a.length; i++) { if (a[i] === '--measure-only') opt['measure-only'] = 1; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
(async () => {
  const [W, H] = opt.size.split('x').map(Number);
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 1500))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_ABORTED/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__charDbg, null, { timeout: 240000 }); await p.waitForTimeout(1000);
  const style = opt.style || (opt.models === 'ps1' ? 'ps1' : 'color');
  await p.addStyleTag({ content: 'body > *:not(canvas) { display: none !important; }' });
  // measurements (bind pose geometry)
  const M = await p.evaluate(() => {
    const { R } = window.__charDbg, d = window.__st.dbg, T = d.THREE;
    const hb = new Set(); R.head.traverse((o) => { if (o.isBone && o.name !== 'braid') hb.add(o); });
    const bonesIdx = R.skel.bones, hk = R.head.scale.x, H0 = new T.Vector3().setFromMatrixPosition(R.skel.boneInverses[bonesIdx.indexOf(R.head)].clone().invert()); let sole = 1e9, crown = -1e9, chin = 1e9, brim = -1e9, shX = 0, top = -1e9;
    const spineY = R.spine.getWorldPosition(new T.Vector3()).y - R.pelvis.getWorldPosition(new T.Vector3()).y;
    for (const m of R.meshes) { if (!m.isSkinnedMesh) continue; const g = m.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, mat = m.userData.mat;
      for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        let wh = 0, wb = 0; for (let k = 0; k < 4; k++) { const bn = bonesIdx[SI.array[i * 4 + k]]; if (hb.has(bn)) wh += SW.array[i * 4 + k]; if (bn.name === 'braid') wb += SW.array[i * 4 + k]; }
        const f = (wh + wb) * (1 - hk); x -= f * (x - H0.x); y -= f * (y - H0.y); z -= f * (z - H0.z);   // the head's run-time scale (round 11)
        if (/boot|ps1/.test(mat) || true) sole = Math.min(sole, y);
        top = Math.max(top, y);
        if (wh > 0.95 && /^(head|ps1f|ps1)$/.test(mat) && Math.abs(x) < 0.02) { crown = Math.max(crown, y); if (z > 0) chin = Math.min(chin, y); }
        if (wh > 0.95 && /felt|hat/.test(mat)) brim = Math.max(brim, y);
        if (wh < 0.05 && y > spineY + 0.2) shX = Math.max(shX, Math.abs(x)); } }
    const mats = [...new Set(R.meshes.map((m) => m.userData.mat))];
    return { sole, chin, crown, top, brim, shoulderW: 2 * shX, mats };
  });
  if (M.crown > -1e8) { M.height = M.crown - M.sole; M.headH = M.crown - M.chin; M.heads = M.height / M.headH; M.cm168 = 1.70 / M.height; }
  console.log('measure: ' + JSON.stringify(M, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v)));
  if (!opt['measure-only']) {
    await p.evaluate(({ t, style }) => { const s = window.__st; s.start('director'); s.style(style); s.S.hud = false; s.setT(t); s.play(false); }, { t: +opt.t, style });
    await p.waitForTimeout(800);
    await p.evaluate(() => { const d = window.__st.dbg, T = d.THREE, { char, scene } = window.__charDbg;
      window.__hideAll = () => { const keep = new Set(); char.traverse((o) => keep.add(o)); scene.traverse((o) => { if (!keep.has(o) && !o.isLight && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) o.layers.set(7); }); scene.fog.density = 0; scene.background = new T.Color(0x4a5058); };
      const hl = new T.HemisphereLight(0xdfe6f0, 0x40382c, 0.45); hl.userData.ta = 1; scene.add(hl);
      const kl = new T.DirectionalLight(0xfff4e6, 0.55); kl.userData.ta = 1; kl.position.set(2, 4, 3); scene.add(kl); scene.add(kl.target); kl.target.userData.ta = 1; window.__kl = kl; });
    const views = [['front', 0], ['34', 0.785], ['side', 1.571], ['back', 3.1416], ['34back', 2.356], ['backclose', 2.8, 0.42, 0.42], ['faceclose', 0.35, 0.3, 0.62]], files = [];   // [name, yaw, dist x, aim height above the hips]
    for (const [nm, yaw, dk, ay] of views) {
      await p.evaluate(({ yaw, dist, ay }) => { const d = window.__st.dbg, T = d.THREE, { char } = window.__charDbg; window.__hideAll(); char.updateMatrixWorld(true);
        const hp = char.position.clone(), q = new T.Quaternion().setFromEuler(new T.Euler(0, char.rotation.y, 0));
        const c = new T.Vector3(hp.x, hp.y + ay, hp.z), dir = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).applyQuaternion(q), e = c.clone().addScaledVector(dir, dist);
        window.__kl.position.copy(e).add(new T.Vector3(0, 3, 0)).addScaledVector(dir.clone().cross(new T.Vector3(0, 1, 0)), 1.5); window.__kl.target.position.copy(c);
        window.__st.camAt(e.toArray(), c.toArray()); }, { yaw, dist: +opt.dist * (dk || 1), ay: ay || -0.06 });
      await p.waitForTimeout(500); await p.evaluate(() => window.__hideAll()); await p.waitForTimeout(300);
      const f = path.join(opt.out, `${opt.prefix}_${nm}.png`); await p.screenshot({ path: f, timeout: 120000 }); files.push(f);
    }
    const sheet = path.join(opt.out, `${opt.prefix}_sheet.png`);
    execFileSync('python3', ['-c', `import sys;from PIL import Image,ImageDraw\nf=sys.argv[2:];ims=[Image.open(x) for x in f];w,h=ims[0].size;w=w*2//3;h=h*2//3\ns=Image.new('RGB',(w*len(ims),h));d=ImageDraw.Draw(s)\nfor i,m in enumerate(ims):\n s.paste(m.resize((w,h)),(i*w,0)); d.text((i*w+4,3),f[i].rsplit('_',1)[1][:-4],fill=(255,255,0))\ns.save(sys.argv[1])`, sheet, ...files]);
    console.log('sheet: ' + sheet);
  }
  await b.close();
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 20).join('\n')); process.exitCode = 2; } else console.log('no page errors');
})();
