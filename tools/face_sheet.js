#!/usr/bin/env node
/* Face close-ups: the camera sits in front of her head (head space), whatever her pose.
   usage: node tools/face_sheet.js --html build.html --out DIR --prefix f [--style ps1] [--dist 0.42] [--yaw 0.35] [--pitch 0.05]
                                   [--fill 0.8] [--esc 15.2] [--size 640x480] [--cols 5] [--strip a,b,n] t1 t2 ...
   --esc AT triggers the escape branch at AT first (times are still absolute scene seconds).
   --fill N adds a small point light at the lens (look-dev only; leave it off to judge the shot's own lighting).
   --strip a,b,n appends n evenly spaced times from a to b. Writes <prefix>_sheet.png (needs python3 + PIL).
   --body ox,oy,oz[,ly] frames her whole body instead: the lens rides at her hips + that world offset (a tracking strip of the animation).
   A time may carry its own lens: 22.5@0,0.3,0.9 (yaw, dist, pitch) for moments where the default one is behind an arm or a wall.
   --dump prints FACE (rounded) for each time.
   --expr a,b,c shoots the named expressions (EXPR in 11c_face.js) held on her face at the first time given; --force '{json}' pins FACE fields. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { body: null, force: null, html: 'snaptrap.html', out: 'shots', prefix: 'face', style: 'ps1', size: '640x480', dist: '0.42', yaw: '0.35', pitch: '0.05', fill: '0', esc: null, cols: '5', strip: null, dump: null, expr: null }, ts = [];
for (let i = 0; i < a.length; i++) { if (a[i] === '--dump') opt.dump = 1; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else ts.push(a[i]); }
const camOf = {}; for (let i = 0; i < ts.length; i++) { const [t, c] = String(ts[i]).split('@'); ts[i] = +t; if (c) camOf[+t] = c.split(',').map(Number); }   // t@yaw,dist,pitch overrides the lens for that time
if (opt.strip) { const [s0, s1, n] = opt.strip.split(',').map(Number); for (let i = 0; i < n; i++) ts.push(+(s0 + (s1 - s0) * i / (n - 1)).toFixed(3)); }
(async () => {
  const [W, H] = opt.size.split('x').map(Number);
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 1500))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_ABORTED/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.addStyleTag({ content: 'body > *:not(canvas):not(#bark):not(#subs) { display: none !important; }' });
  await p.evaluate(`(() => { const s = window.__st; s.start('director'); s.style(${JSON.stringify(opt.style)}); s.S.hud = false; document.querySelectorAll('details.panel').forEach((d) => d.open = false);
    if (${+opt.fill} > 0) { const d = s.dbg, L = new d.THREE.PointLight(0xfff0e0, ${+opt.fill}, 3, 1.5); d.scene.add(L); window.__fill = L; } })()`).catch((e) => errs.push('setup: ' + e));
  if (opt.esc !== null) await p.evaluate((at) => window.__st.escapeNow(at), +opt.esc);
  const files = [], exprs = opt.expr ? opt.expr.split(',') : [null];
  if (opt.force) await p.evaluate((f) => { window.__face.force = JSON.parse(f); }, opt.force);
  for (const ex of exprs) for (const t of (ex ? ts.slice(0, 1) : ts)) {
    const co = camOf[t] || [], YAW = co[0] ?? +opt.yaw, DIST = co[1] ?? +opt.dist, PITCH = co[2] ?? +opt.pitch;
    if (ex) await p.evaluate((n) => { const f = window.__face, e = f.fExpr(n); e.lidL = e.lidL; f.force = Object.assign({ blink: 0, viseme: 'rest', speak: 0 }, e); }, ex);
    await p.evaluate(`(() => { const s = window.__st, d = s.dbg, T = d.THREE; s.setT(${t}); window.__faceCam = () => { d.char.updateMatrixWorld(true); const h = d.R.head, m = h.matrixWorld;
        const c = new T.Vector3(0, 0.1, 0.03).applyMatrix4(m), q = new T.Quaternion().setFromRotationMatrix(m);
        const dir = new T.Vector3(Math.sin(${YAW}) * Math.cos(${PITCH}), Math.sin(${PITCH}), Math.cos(${YAW}) * Math.cos(${PITCH})).applyQuaternion(q);
        const e = c.clone().addScaledVector(dir, ${DIST}); const B = ${JSON.stringify(opt.body ? opt.body.split(',').map(Number) : null)};
        if (B) { const hp = d.char.position; c.set(hp.x, hp.y + (B[3] || 0), hp.z); e.set(hp.x + B[0], Math.max(0.15, hp.y + B[1]), hp.z + B[2]); }
        if (window.__fill) window.__fill.position.copy(e); s.camAt(e.toArray(), c.toArray()); }; })()`).catch((e) => errs.push('setT: ' + e));
    await p.waitForTimeout(350); await p.evaluate(() => window.__faceCam()); await p.waitForTimeout(450);
    if (opt.dump) console.log(t, await p.evaluate(() => { const F = window.__face ? window.__face.FACE : null; if (!F) return 'no FACE'; const o = {}; for (const k in F) o[k] = typeof F[k] === 'number' ? +F[k].toFixed(2) : F[k]; return JSON.stringify(o); }));
    const f = path.join(opt.out, `${opt.prefix}_${ex || t}.png`); await p.screenshot({ path: f, timeout: 120000 }); files.push(f);
  }
  await b.close();
  const sheet = path.join(opt.out, `${opt.prefix}_sheet.png`);
  execFileSync('python3', ['-c', `import sys;from PIL import Image,ImageDraw\nc=int(sys.argv[2]);f=sys.argv[3:];ims=[Image.open(x) for x in f];w,h=ims[0].size;w//=2;h//=2;r=(len(ims)+c-1)//c\ns=Image.new('RGB',(w*c,h*r));d=ImageDraw.Draw(s)\nfor i,m in enumerate(ims):\n s.paste(m.resize((w,h)),((i%c)*w,(i//c)*h)); d.text(((i%c)*w+4,(i//c)*h+3),f[i].rsplit('_',1)[1][:-4],fill=(255,255,0))\ns.save(sys.argv[1])`, sheet, opt.cols, ...files]);
  console.log('sheet: ' + sheet);
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 20).join('\n')); process.exitCode = 2; } else console.log('no page errors');
})();
