#!/usr/bin/env node
/* Free-camera survey: the film from arbitrary viewpoints, not only the directed shots. At each time it fixes the lens
   (window.__st.camAt) at a ring of viewpoints round and under the pit, inside the gullet and inside the stomach, and writes one
   contact sheet per time (<label>_t<time>.png, a labelled 5 x 3 grid) for looking at by eye: floating or detached things, geometry
   through walls / the ground, holes and seams, black or inside-out faces, things that pop.
   usage: node tools/freecam_survey.js [--html snaptrap.html] [--out DIR] [--label fc] [--models ps1|detailed] [--style color]
                                       [--times 5,12,17,21,26,31,37,45,55] [--only name,name] [--size 480x300]
   Uses tools/vendor/three-r128.min.js in place of the CDN copy. Needs python3 + PIL for the sheets. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'freecam', label: 'fc', models: null, style: 'color', times: '5,12,17,21,26,31,37,45,55', only: '', size: '480x300' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
// viewpoints, evaluated in the page: (D = window.__st.dbg, V = THREE.Vector3, her = her position) -> [pos, look]
const VIEWS = [
  ['pit2_high', `const p = D.PIT.clone().addScaledVector(D.away, 2).setY(1.6); return [p, D.PIT.clone().setY(-0.3)];`],
  ['pit2_low', `const p = D.PIT.clone().addScaledVector(D.side, 2).setY(0.25); return [p, D.PIT.clone().setY(0)];`],
  ['pit6_high', `const p = D.PIT.clone().addScaledVector(D.away, -4.2).addScaledVector(D.side, -4.2).setY(3.2); return [p, D.PIT.clone().setY(0)];`],
  ['pit6_low', `const p = D.PIT.clone().addScaledVector(D.side, -6).setY(0.5); return [p, D.PIT.clone().setY(0.3)];`],
  ['maw_down', `const p = D.PIT.clone().setY(3.4).addScaledVector(D.side, 0.05); return [p, D.PIT.clone().setY(-3.5)];`],
  ['under_side', `const p = D.PIT.clone().addScaledVector(D.side, 4.2).setY(-4.8); return [p, D.PIT.clone().addScaledVector(D.away, -1).setY(-5)];`],
  ['under_up', `const p = D.PIT.clone().addScaledVector(D.away, 1.6).addScaledVector(D.side, 1.6).setY(-6.4); return [p, D.PIT.clone().setY(-3.4)];`],
  ['under_sto', `const p = D.STO.clone().addScaledVector(D.side, 3.6).addScaledVector(D.away, 1.2).setY(D.STO.y + 0.6); return [p, D.STO.clone()];`],
  ['under_far', `const p = D.PIT.clone().addScaledVector(D.away, 4.5).setY(-6.2); return [p, D.STO.clone().lerp(D.PIT.clone().setY(-5), 0.5)];`],
  ['gul_up', `const u = 0.45, c = D.gulletCurve.getPointAt(u); return [c, D.gulletCurve.getPointAt(u - 0.08)];`],
  ['gul_down', `const u = 0.45, c = D.gulletCurve.getPointAt(u); return [c, D.gulletCurve.getPointAt(u + 0.08)];`],
  ['sto_a', `const c = D.STO.clone().setY(D.STO.y + 0.15); return [c, c.clone().addScaledVector(D.away, 1)];`],
  ['sto_b', `const c = D.STO.clone().setY(D.STO.y + 0.15); return [c, c.clone().addScaledVector(D.side, 1)];`],
  ['sto_c', `const c = D.STO.clone().setY(D.STO.y + 0.15); return [c, c.clone().addScaledVector(D.away, -1)];`],
  ['sto_d', `const c = D.STO.clone().setY(D.STO.y + 0.15); return [c, c.clone().addScaledVector(D.side, -1).setY(D.STO.y + 0.7)];`],
  // the two sphincters, inside and out (the throat under the funnel, the cardia on the stomach's dome)
  ['thr_above', `const p = D.PIT.clone().addScaledVector(D.away, 0.12).setY(-2.95); return [p, D.PIT.clone().setY(-3.55)];`],
  ['thr_below', `const c = D.gulletCurve.getPointAt(0.035); return [c, D.gulletCurve.getPointAt(0).add(new D.THREE.Vector3(0, 0.1, 0))];`],
  ['thr_out', `const p = D.PIT.clone().addScaledVector(D.side, 1.3).addScaledVector(D.away, 0.3).setY(-3.35); return [p, D.PIT.clone().setY(-3.6)];`],
  ['car_below', `const p = D.STO.clone().addScaledVector(D.side, 0.25).setY(D.STO.y + 0.25); return [p, D.gut.cardiaRing.position.clone()];`],
  ['car_above', `const c = D.gulletCurve.getPointAt(0.93); return [c, D.gut.cardiaRing.position.clone()];`],
  ['car_out', `const p = D.STO_TOP.clone().addScaledVector(D.side, 1.2).addScaledVector(D.away, 0.4).add(new D.THREE.Vector3(0, 0.35, 0)); return [p, D.gut.cardiaRing.position.clone()];`],
  ['sto_low', `const p = D.STO.clone().addScaledVector(D.away, 0.75).addScaledVector(D.side, 0.35).setY(D.STO.y - 0.1); return [p, D.STO.clone().addScaledVector(D.away, -0.4).setY(D.STO.y - 0.4)];`],
];
(async () => {
  const [W, H] = opt.size.split('x').map(Number), only = opt.only ? opt.only.split(',') : null, views = VIEWS.filter((v) => !only || only.includes(v[0]));
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(1200);
  await p.evaluate(`(() => { const s = window.__st; s.start('director'); s.style(${JSON.stringify(opt.style)}); document.querySelectorAll('details.panel').forEach((d) => d.open = false); document.body.classList.add('clean', 'nohud'); })()`);
  const sheets = [];
  for (const t of opt.times.split(',').map(Number)) {
    const files = [];
    for (const [name, code] of views) {
      await p.evaluate(`(() => { const s = window.__st, D = s.dbg; s.setT(${t}); const f = () => { ${code} }; const [pos, look] = f(); s.camAt(pos.toArray(), look.toArray()); s.stepTo(${t}); })()`).catch((e) => errs.push(`${t} ${name}: ${e}`));
      await p.waitForTimeout(900);   // software GL is slow: let the frame for this lens land
      const f = path.join(opt.out, `${opt.label}_t${t}_${name}.png`); await p.screenshot({ path: f, timeout: 120000 }); files.push([f, name]);
    }
    const sheet = path.join(opt.out, `${opt.label}_t${t}.png`);
    execFileSync('python3', ['-c', `import sys
from PIL import Image, ImageDraw
args=sys.argv[3:]; f=args[0::2]; n=args[1::2]; ims=[Image.open(x) for x in f]; w,h=ims[0].size; c=5; r=(len(ims)+c-1)//c
s=Image.new('RGB',(w*c,h*r)); d=ImageDraw.Draw(s)
for i,m in enumerate(ims):
  x,y=(i%c)*w,(i//c)*h; s.paste(m,(x,y)); d.rectangle([x,y,x+len(n[i])*6+8,y+12],fill=(0,0,0)); d.text((x+4,y+1),n[i],fill=(255,255,0))
d.text((4,h*r-12),'t='+sys.argv[2],fill=(255,255,255)); s.save(sys.argv[1])`, sheet, String(t), ...files.flat()]);
    sheets.push(sheet); console.log('sheet: ' + sheet);
  }
  await b.close();
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 20).join('\n')); process.exitCode = 2; } else console.log('no page errors');
})();
