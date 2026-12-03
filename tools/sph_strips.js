#!/usr/bin/env node
/* Round 7: consecutive-frame strips of the sphincters (60 Hz sim via window.__st.stepTo, every --every-th frame shot: 30 fps), from lenses
   fixed to a ring rather than to her:
     cut    a lens beside the ring (in its frame: --az deg round its axis, --dist m out, --up m up its axis), everything hidden but her, both
            collars and the lights: the ring's own flesh and how it closes and rolls round her
     below  (cardia) a lens in the stomach --down m straight below the ring's middle (and a little off it), looking up into the cardia, walls drawn:
            the opening as she drops through
     up     (throat) a lens in the funnel above the throat looking down into it, walls drawn
     ax     a lens --down m down the ring's own axis looking back up it (the cardia from the stomach side of the tube's mouth)
     dir    the directed lens as the film has it; fol  the follow lens (round 8)
   --nochar 1: her hidden in the shot (to see the ring's own shape)
   --sph lobes|classic: the Sphincters setting (localStorage snaptrap-sph) for the run (round 8)
   usage: node tools/sph_strips.js --html snaptrap.html --out DIR --ring thr|car --win "t0,t1" [--cams cut,below] [--models ps1]
                                   [--size 480x300] [--cols 6] [--every 2] [--prefix s] [--az 90] [--dist 1.3] [--up 0.1] [--down 0.9]
   writes DIR/<prefix>_<ring>_<cam>_<t0>-<t1>.jpg */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'sstrips', ring: 'thr', win: '20.1,21.3', cams: 'cut', size: '480x300', cols: '6', every: '2', prefix: 's', az: '90', dist: '1.8', up: '0.1', down: '0.9', side: '0.4', models: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  const [Wd, Ht] = opt.size.split('x').map(Number), [t0, t1] = opt.win.split(',').map(Number);
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: Wd, height: Ht } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.sph) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sph', m); } catch (e) {} }, opt.sph);
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.wave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-wave', m); } catch (e) {} }, opt.wave);   // (--wave deep|lobes|classic: the gullet's wave, 12a)
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1000);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); document.querySelectorAll('details.panel').forEach((d) => d.open = false); document.body.classList.add('clean'); s.follow(false); s.cine(); document.querySelectorAll('body *').forEach((e) => { e.style.visibility = e.tagName === 'CANVAS' ? 'visible' : 'hidden'; }); })()`);   // (only the canvas: no titles, subtitles or panels)
  await p.evaluate(`(() => { const d = window.__st.dbg, THREE = d.THREE, r0 = d.renderer.render.bind(d.renderer), SPH = window.__sph;
    window.__ss = { mute(on) { d.renderer.render = on ? () => {} : r0; }, shot(k, cam, o) {
      const g = SPH[k].ring, ax = new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion), c = d.cam, ctr = g.position.clone();
      if (cam === 'cut') { const x = new THREE.Vector3(1, 0, 0).applyQuaternion(g.quaternion), z = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion), az = o.az * Math.PI / 180;
        c.position.copy(ctr).addScaledVector(x, Math.cos(az) * o.dist).addScaledVector(z, Math.sin(az) * o.dist).addScaledVector(ax, o.up); c.up.copy(ax); c.lookAt(ctr); }
      else if (cam === 'below') { const x = new THREE.Vector3(1, 0, 0).applyQuaternion(g.quaternion); c.position.copy(ctr).add(new THREE.Vector3(0, -o.down, 0)).addScaledVector(x, o.side); c.up.copy(x); c.lookAt(ctr); }
      else if (cam === 'ax') { const x = new THREE.Vector3(1, 0, 0).applyQuaternion(g.quaternion); c.position.copy(ctr).addScaledVector(ax, -o.down).addScaledVector(x, o.side * 0.25); c.up.copy(x); c.lookAt(ctr); }   // (round 8: down the ring's own axis, looking back up it: the cardia from the stomach side)
      else if (cam === 'dir' || cam === 'fol') { /* the scene's own lens as stepTo placed it (directed or follow) */ }
      else { c.position.copy(ctr).addScaledVector(ax, o.down); c.up.set(0, 0, 1); c.lookAt(ctr); }
      c.updateMatrixWorld(); c.updateProjectionMatrix();
      if (o.hide) SPH[k].collar.mesh.visible = false; const cv = d.char.visible; if (o.nochar) d.char.visible = false; if (o.hideg) d.gullet.visible = false; const r = d.renderer, bg = new THREE.Color(); r.getClearColor(bg); const ca = r.getClearAlpha(), hid = [];
      if (cam === 'cut') { const keep = new Set([d.char, SPH.thr.collar.mesh, SPH.car.collar.mesh, ...['thr', 'car'].filter((q) => SPH[q].collar.bulb).map((q) => SPH[q].collar.bulb.mesh)]); for (const ob of d.scene.children) if (!keep.has(ob) && !ob.isLight && ob.visible) { ob.visible = false; hid.push(ob); } r.setClearColor(0x202830, 1); }
      r.setRenderTarget(null); r0(d.scene, c); r.setClearColor(bg, ca); if (o.hideg) d.gullet.visible = true; hid.forEach((ob) => (ob.visible = true)); d.char.visible = cv; if (cam !== 'dir' && cam !== 'fol') c.up.set(0, 1, 0);
    } }; })()`);
  const sheet = (out, files, labels, cols) => execFileSync('python3', ['-c', `import sys,json\nfrom PIL import Image, ImageDraw\nf=json.loads(sys.argv[2]);L=json.loads(sys.argv[3]);c=int(sys.argv[4]);ims=[Image.open(x).convert('RGB') for x in f];w,h=ims[0].size;r=(len(ims)+c-1)//c\ns=Image.new('RGB',(w*c,h*r))\nfor i,m in enumerate(ims):\n  d=ImageDraw.Draw(m);d.rectangle([0,0,96,12],fill=(0,0,0));d.text((3,1),L[i],fill=(255,255,120));s.paste(m,((i%c)*w,(i//c)*h))\ns.save(sys.argv[1],quality=82)\nimport os\nfor x in f: os.remove(x)`, out, JSON.stringify(files), JSON.stringify(labels), String(cols)]);
  const dt = 1 / 60, every = +opt.every, o = { az: +opt.az, dist: +opt.dist, up: +opt.up, down: +opt.down, side: +opt.side, hide: !!opt.hide, hideg: !!opt.hideg, nochar: !!opt.nochar };
  for (const cam of opt.cams.split(',')) {
    await p.evaluate((f) => window.__st.follow(f), cam === 'fol');
    await p.evaluate(([s, e, dt]) => { window.__ss.mute(true); for (let t = s; t < e - 1e-6; t += dt) window.__st.stepTo(t); }, [t0 - 1, t0, dt]);
    const files = [], labels = [], N = Math.round((t1 - t0) / dt);
    for (let i = 0; i <= N; i++) {
      const t = t0 + i * dt;
      await p.evaluate(([t, k, cam, o, shoot]) => { window.__st.stepTo(t); if (shoot) { window.__ss.mute(false); window.__ss.shot(k, cam, o); window.__ss.mute(true); } }, [t, opt.ring, cam, o, i % every === 0]);
      if (i % every) continue;
      const f = path.join(opt.out, `_${opt.prefix}_${opt.ring}_${cam}_${t0}_f${i}.png`); await p.screenshot({ path: f, timeout: 120000 }); files.push(f); labels.push(`${cam} ${t.toFixed(3)}`);
    }
    const out = path.join(opt.out, `${opt.prefix}_${opt.ring}_${cam}_${t0}-${t1}.jpg`); sheet(out, files, labels, +opt.cols); console.log(out);
  }
  if (errs.length) console.log('page errors:\n  ' + errs.slice(0, 5).join('\n  '));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
