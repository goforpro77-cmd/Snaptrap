/* Live X-ray (round 10): screenshots off / flash / section from three lenses. usage (from tools/): node xray_live_check.js OUTDIR [ps1|detailed] [html] */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.argv[2], MODELS = process.argv[3] && process.argv[3] !== 'detailed' ? process.argv[3] : null, HTML = process.argv[4] || path.resolve(__dirname, '../snaptrap.html');   // ([html]: round 11)
const VIEWS = [
  ['gul_side', 33, `const h=D.pose(33).hip.clone(); return [h.clone().addScaledVector(D.side,1.6).add(new D.THREE.Vector3(0,0.3,0)), h];`],
  ['gul_above', 33, `const h=D.pose(33).hip.clone(); return [new D.THREE.Vector3(h.x+1.5,1.6,h.z+1.5), h];`],
  ['sto_side', 60, `const h=D.pose(60).hip.clone(); return [D.STO.clone().addScaledVector(D.side,3.2).add(new D.THREE.Vector3(0,0.6,0)), h];`],
];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 480, height: 300 } }); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (process.env.SNAPTRAP_BOLDSTO) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-sto', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDSTO);   // (env SNAPTRAP_BOLDSTO=bold|classic: round 16, 12c / 12d2)
  if (process.env.SNAPTRAP_SPRAYERS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sprayers', m); } catch (e) {} }, process.env.SNAPTRAP_SPRAYERS);   // (env SNAPTRAP_SPRAYERS=on|off: round 18's stomach sprayers, acid18)
  if (process.env.SNAPTRAP_GUTLOOK) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutlook', m); } catch (e) {} }, process.env.SNAPTRAP_GUTLOOK);   // (env SNAPTRAP_GUTLOOK wet|classic|lamp|biolum|gel: round 15, 12d1)
  if (process.env.SNAPTRAP_GUTCUT) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutcut', m); } catch (e) {} }, process.env.SNAPTRAP_GUTCUT);   // (env SNAPTRAP_GUTCUT=tight|classic|longtake|handheld: round 15, 14_camera)
  if (MODELS) await p.addInitScript((m) => { localStorage.setItem('snaptrap-models', m); }, MODELS);
  if (process.env.SNAPTRAP_BOLDGUL) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gul', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDGUL);   // (env SNAPTRAP_BOLDGUL=bold|classic: round 16, b16g)
  await p.goto('file://' + path.resolve(HTML), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(`(() => { const s = window.__st; s.start('director'); document.querySelectorAll('details.panel').forEach((d) => d.open = false); document.body.classList.add('clean', 'nohud'); })()`);
  for (const [name, t, code] of VIEWS) for (const m of ['off', 'flash', 'section']) {
    await p.evaluate(`(() => { const s = window.__st, D = s.dbg; s.setT(${t}); const [pos, look] = (() => { ${code} })(); s.camAt(pos.toArray(), look.toArray()); D.xrSet('${m}'); D.XR.on0 = -1e9; D.XR.mx = 0; D.XR.my = 0; s.stepTo(${t}); })()`).catch((e) => errs.push(name + ' ' + e));
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${OUT}/${name}_${m}.png` });
  }
  console.log('errors:', errs.length ? errs.join('\n') : 'none'); await b.close();
})();
