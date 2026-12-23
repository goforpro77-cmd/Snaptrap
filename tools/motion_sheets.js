#!/usr/bin/env node
/* Consecutive-frame contact sheets of her motion: the sim stepped at 60 Hz (window.__st.stepTo, one whole frame each), every 2nd frame
   shot (30 fps), labelled with t. Cameras:
     directed  the film's own shots
     follow    "Follow her" (the follow lens, stepped with the frames)
     side      a fixed lens --dist m off her left side (or --az deg round her), aimed at her hips, rendered BARE: only her (and the lights),
               no walls, no post, so limbs inside the creature can be read; a 10 cm grid on her floor plane for slides
   usage: node tools/motion_sheets.js --html snaptrap.html --out DIR --win "9.3,9.9" [--win ...] [--cams directed,follow,side,xsec] [--models ps1]
                                      [--size 400x250] [--cols 6] [--az 90] [--dist 2.4] [--prefix m] [--every 2] [--shots story|classic] [--xray on|off] [--nobark on] [--bare off] [--aim legL.ankle] [--vines bold|classic] [--walls gpu|cpu] [--live flash|section] [--gulwave waves|classic] [--gutlook wet|classic|lamp|biolum|gel]
   writes DIR/<prefix>_<cam>_<t0>-<t1>.png */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'msheets', cams: 'directed,follow,side', size: '400x250', cols: '6', az: '90', dist: '2.4', prefix: 'm', models: null, every: '2', style: null }, wins = [];
for (let i = 0; i < a.length; i++) { if (a[i] === '--win') wins.push(a[++i].split(',').map(Number)); else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
(async () => {
  const [Wd, Ht] = opt.size.split('x').map(Number);
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: Wd, height: Ht } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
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
  if (opt.boldgul) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gul', m); } catch (e) {} }, opt.boldgul);   // (--boldgul bold|classic: round 16, b16g)
  if (opt.boldgulp) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gulp', m); } catch (e) {} }, opt.boldgulp);   // (--boldgulp bold|classic: round 16, the swallow 17.6-25.5)
  if (opt.gutlook) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutlook', m); } catch (e) {} }, opt.gutlook);   // (--gutlook wet|classic|lamp|biolum|gel: round 15, 12d1)
  if (opt.shots) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-shots', m); } catch (e) {} }, opt.shots);   // (--shots story|classic, 14_camera)
  if (opt.walls) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-walls', m); } catch (e) {} }, opt.walls);   // (--walls gpu|cpu: round 11, 12e)
  if (opt.xray) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-xray', m); } catch (e) {} }, opt.xray);   // (--xray on|off, 15b)
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  if (opt.vines) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-vines', m); } catch (e) {} }, opt.vines);   // (--vines bold|classic: round 17, 13a)
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1000);
  if (opt.bare === 'off') await p.evaluate(() => { window.__msKeep = true; });
  if (opt.aim) await p.evaluate((m) => { window.__msAim = m; }, opt.aim);
  if (opt.nobark === '1' || opt.nobark === 'on') await p.addStyleTag({ content: '#bark { display: none !important; }' });   // (--nobark on: no captions over the frames)
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); ${opt.style ? `s.style(${JSON.stringify(opt.style)});` : ''} s.S.hand = 0; s.play(false); document.querySelectorAll('details.panel').forEach((d) => d.open = false); document.body.classList.add('clean'); })()`);
  await p.evaluate(`(() => { const d = window.__st.dbg, THREE = d.THREE;
    const grid = new THREE.GridHelper(4, 40, 0x44ff44, 0x226622); grid.visible = false; d.scene.add(grid);
    const r0 = d.renderer.render.bind(d.renderer);
    window.__ms = { mute(on) { d.renderer.render = on ? () => {} : r0; }, bare(az, dist) {   // draw only her from a fixed lens at her side
      const c = d.char.position, yaw = d.char.rotation.y + az * Math.PI / 180, cam = d.cam;
      const ctr = window.__msAim ? window.__msAim.split('.').reduce((o, k) => o[k], d.R).getWorldPosition(new THREE.Vector3()) : d.R.pelvis.getWorldPosition(new THREE.Vector3()).add(d.R.neck.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);   // (--aim legL.ankle: round 17, the side lens on one of her bones)
      cam.position.set(ctr.x + Math.sin(yaw) * dist, ctr.y + 0.35, ctr.z + Math.cos(yaw) * dist); cam.lookAt(ctr); cam.updateMatrixWorld();
      const hid = []; if (!window.__msKeep) for (const o of d.scene.children) if (o !== d.char && !o.isLight && o !== grid && o.visible) { o.visible = false; hid.push(o); }   // (--bare off: the whole scene from the side lens: the feelers)
      grid.position.set(c.x, Math.min(...[d.R.legL.ft, d.R.legR.ft].map((f) => f.getWorldPosition(new THREE.Vector3()).y)) - 0.06, c.z); grid.visible = !window.__msKeep;
      const r = d.renderer, bg = new THREE.Color(); r.getClearColor(bg); const ca = r.getClearAlpha(), vis = d.char.visible; d.char.visible = true;
      r.setRenderTarget(null); r.setClearColor(0x202830, 1); r0(d.scene, cam); r.setClearColor(bg, ca);
      hid.forEach((o) => (o.visible = true)); grid.visible = false; d.char.visible = vis;
    }, xsec(h) {   // round 13 (--cams xsec): the stomach from above in the earth, cut level at her hips (X-ray section, normal up): the rings roll across the frame
      const T = THREE, c = d.R.pelvis.getWorldPosition(new T.Vector3()), S = d.STO, cam = d.cam, U = d.XRU;
      cam.position.set(S.x, S.y + 3.4, S.z).addScaledVector(d.away, -0.25); cam.up.set(d.away.x, 0, d.away.z); cam.lookAt(S.x - d.away.x * 0.25, S.y - 0.3, S.z - d.away.z * 0.25); cam.updateMatrixWorld();
      U.uXMode.value = 2; U.uXP.value.set(c.x, c.y + h, c.z); U.uXN.value.set(0, 1, 0); U.uXT.value.copy(d.away); U.uXL.value.set(1.9, 2.4, 1); U.uXW.value = 0.04;
      for (const k of d.xrCaps) { const m = k.userData.src; k.visible = m.visible; k.position.copy(m.position); k.quaternion.copy(m.quaternion); k.scale.copy(m.scale); }
      r0(d.scene, cam); cam.up.set(0, 1, 0);
    }, gsec(t, cl) {   // round 18 r6 (--cams gsec; gsecc: r6 review, the CLOSE one, 1.45 m off, framed on her): the gullet cut lengthwise beside her (X-ray section through the tube's axis), the lens square-on to the cut,
      // riding her travel smoothed over +-1.5 s (so the tube slides past and a wave runs through the frame on its own; her jolts are hers), level, steady
      const T = THREE, D = d, H = D.pump.herM, L = window.__gulw.LEN; let m = 0, w = 0; for (let k = -6; k <= 6; k++) { const c = 7 - Math.abs(k); m += c * H(t + 0.25 * k); w += c; } m /= w;
      const u = Math.min(1, Math.max(0, m / L)), C = D.gulletCurve.getPointAt(u), Tg = D.gulletCurve.getTangentAt(u).normalize(), N = new T.Vector3().crossVectors(Tg, new T.Vector3(0, 1, 0));
      if (N.lengthSq() < 1e-4) N.set(1, 0, 0); N.normalize(); const cam = D.cam, U = D.XRU;
      cam.position.copy(C).addScaledVector(N, cl ? 1.45 : 3.4).add(new T.Vector3(0, cl ? 0.08 : 0.25, 0)); cam.up.set(0, 1, 0); cam.lookAt(C); cam.updateMatrixWorld();
      U.uXMode.value = 2; U.uXP.value.copy(C); U.uXN.value.copy(N); U.uXT.value.copy(Tg); U.uXL.value.set(cl ? 1.7 : 2.8, 0.9, 1); U.uXW.value = 0.04;
      for (const k of D.xrCaps) { const mm = k.userData.src; k.visible = mm.visible; k.position.copy(mm.position); k.quaternion.copy(mm.quaternion); k.scale.copy(mm.scale); }
      r0(D.scene, cam);
    } }; })()`);
  const sheet = (out, files, labels, cols) => execFileSync('python3', ['-c', `import sys,json\nfrom PIL import Image, ImageDraw\nf=json.loads(sys.argv[2]);L=json.loads(sys.argv[3]);c=int(sys.argv[4]);ims=[Image.open(x).convert('RGB') for x in f];w,h=ims[0].size;r=(len(ims)+c-1)//c\ns=Image.new('RGB',(w*c,h*r))\nfor i,m in enumerate(ims):\n  d=ImageDraw.Draw(m);d.rectangle([0,0,96,12],fill=(0,0,0));d.text((3,1),L[i],fill=(255,255,120));s.paste(m,((i%c)*w,(i//c)*h))\ns.save(sys.argv[1])\nimport os\nfor x in f: os.remove(x)`, out, JSON.stringify(files), JSON.stringify(labels), String(cols)]);
  const dt = 1 / 60, every = +opt.every;
  if (opt.live) await p.evaluate((m) => { const D = window.__st.dbg; D.xrSet(m); D.XR.on0 = -1e9; }, opt.live);   // (--live flash|section: round 14, the viewer's own live X-ray on every frame)
  let FRN = 0;
  for (const cam of opt.cams.split(',')) for (const [t0, t1] of wins) {
    if (cam === 'follow') { await p.evaluate(`window.__st.setT(${t0 - 0.6}); window.__st.follow(true);`); }
    else { await p.evaluate(`window.__st.follow(false); window.__st.cine();`); }
    // pre-roll a second of frames so the springs (and the follow lens) are in their played state
    await p.evaluate(([s, e, dt]) => { for (let t = s; t < e - 1e-6; t += dt) window.__st.stepTo(t); }, [t0 - 1, t0, dt]);
    await p.waitForTimeout(700);   // (round 16: let the HUD's CSS fades settle: the page's opening "ACT I" card (shown at t 0) was still fading out (0.6 s) on a window's first frames)
    await p.evaluate((m) => window.__ms.mute(m), cam === 'side' || cam === 'xsec' || cam === 'gsec' || cam === 'gsecc');
    const files = [], labels = []; const N = Math.round((t1 - t0) / dt);
    for (let i = 0; i <= N; i++) {
      const t = t0 + i * dt;
      await p.evaluate(([t, cam, az, dist]) => { if (cam === 'gsec' || cam === 'gsecc') { const G = window.__st.dbg.gut.GUT_REST; G.lens = G.far; } window.__st.stepTo(t); if (cam === 'side') window.__ms.bare(az, dist); else if (cam === 'xsec') window.__ms.xsec(0.12); else if (cam === 'gsec' || cam === 'gsecc') window.__ms.gsec(t, cam === 'gsecc'); }, [t, cam, +opt.az, +opt.dist]);
      if (i % every) continue;
      const f = path.join(opt.out, `_${opt.prefix}_${cam}_f${i}.png`); await p.screenshot({ path: f, timeout: 120000 }); files.push(f); if (opt.frames) { fs.mkdirSync(opt.frames, { recursive: true }); fs.copyFileSync(f, path.join(opt.frames, `${String(FRN++).padStart(5, '0')}.png`)); } labels.push(`${cam[0]} ${t.toFixed(3)}`);   // (--frames DIR: every shot frame kept in order, for a clip: ffmpeg -framerate 30 -i DIR/%05d.png)
    }
    const out = path.join(opt.out, `${opt.prefix}_${cam}_${t0}-${t1}.png`); sheet(out, files, labels, +opt.cols); console.log(out);
  }
  if (errs.length) console.log('page errors:\n  ' + errs.slice(0, 5).join('\n  '));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
