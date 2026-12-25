// r19 regression probe (fix18): shader errors and settings that still work, across the film.
//   node tools/r19_regress.js --html $PWD/snaptrap.html [--jobs 3] [--only key=val,...] [--times 2,8,...] [--out file.json]
// (r20: default times cover the whole film to the page's T_END, so the inserted beats are drawn too)
// For each variant (default, the other model, every localStorage toggle at its non-default values, the panel prefs, styles, palettes)
// the page is loaded with that setting, seeked to each time, and drawn. Reported per variant: page errors, console errors and warnings
// that name a shader / WebGL / NaN, gl.getError after each draw, and frames that come out blank (all black) or uniform.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const html = path.resolve(arg('html', 'snaptrap.html')), jobs = +arg('jobs', 3), out = arg('out', null);
const TIMES_ARG = arg('times', null);   // (default: 24 times spread over the whole film, from the page's own T_END, so inserted beats are covered)
const timesFor = (tEnd) => TIMES_ARG ? TIMES_ARG.split(',').map(Number) : Array.from({ length: 24 }, (_, i) => +(2 + i * (tEnd - 4) / 23).toFixed(2));
const V = [['default', {}], ['models=detailed', { 'snaptrap-models': 'detailed' }]];
const cls = ['bold-gul', 'bold-gulp', 'bold-her', 'bold-sto', 'face', 'gulwave', 'sph', 'stopace', 'stosize', 'stowave', 'title', 'vines', 'shots'];
const off = ['fix18', 'gulclamp', 'gulspray', 'gulsquash', 'nodots', 'sprayers', 'spwcalm', 'spwlit', 'tentcalm', 'tentstage', 'xray', 'cardialens', 'cardiashot',
  'evbeat', 'evseq', 'evx', 'cam19', 'lab19', 'perf-sqrt', 'sto19', 'sto19-bands', 'tentease', 'tentev', 'tenthoop', 'tentlay', 'wear20'];   // (r20: the round-19/20 toggles; evbeat and evseq are on by default)
cls.forEach((k) => V.push([k + '=classic', { ['snaptrap-' + k]: 'classic' }]));
V.push(['evbeat+evseq=off', { 'snaptrap-evbeat': 'off', 'snaptrap-evseq': 'off' }]);
[['gul-drips', 'drips'], ['gul-legs', 'held'], ['gul-look', 'flat'], ['gul-sacs', 'open'], ['peri-folds', 'classic']].forEach(([k, v]) => V.push([k + '=' + v, { ['snaptrap-' + k]: v }]));
off.forEach((k) => V.push([k + '=off', { ['snaptrap-' + k]: 'off' }]));
[['pulse', 'steady'], ['sleeve', 'on'], ['walls', 'gpu'], ['sph17', 'new'], ['wave', 'classic'], ['wave', 'lobes'], ['quality', 'low'], ['quality', 'high'],
 ['gutcut', 'classic'], ['gutcut', 'longtake'], ['gutcut', 'handheld'], ['gutlook', 'classic'], ['gutlook', 'lamp'], ['gutlook', 'biolum'], ['gutlook', 'gel'],
 ['spewhead', 'everter'], ['spewhead', 'sphincter'], ['spewhead', 'split'], ['spewhead', 'lamprey'], ['spewhead', 'classic'], ['gutsound', 'off']]
  .forEach(([k, v]) => V.push([k + '=' + v, { ['snaptrap-' + k]: v }]));
['obra', 'gameboy', 'color', 'crt', 'ps1', 'comic', 'riso', 'noir', 'thermal', 'blueprint', 'vhs'].forEach((s) => V.push(['style=' + s, { 'snaptrap-style': s }]));
['cyan', 'mac', 'amber', 'green', 'blood'].forEach((p) => V.push(['palette=' + p, { 'snaptrap-palette': p }]));
[{ clutter: 'full' }, { staging: 'classic' }, { sky: 'ash' }, { sky: 'dusk' }, { sky: 'overcast' }, { sky: 'storm' }, { lbx: false }, { impact: false }, { diff: 'hard' }]
  .forEach((p) => V.push(['prefs ' + JSON.stringify(p), { 'snaptrap-prefs': JSON.stringify(p) }]));
const only = arg('only', null); const list = only ? V.filter(([n]) => only.split(',').includes(n)) : V;
const BAD = /shader|webgl|program|nan|uniform|attribute|glsl|error/i;
async function run(b, [name, ls]) {
  const p = await b.newPage({ viewport: { width: 480, height: 300 } }); const errs = [], warns = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 240)));
  p.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' || m.type() === 'warning') && BAD.test(t) && !/GPU stall|Performance/.test(t)) warns.push(m.type() + ': ' + t.slice(0, 240)); });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.resolve(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript((ls) => { try { if (!('snaptrap-models' in ls)) localStorage.setItem('snaptrap-models', 'ps1'); for (const k in ls) localStorage.setItem(k, ls[k]); } catch (e) {} }, ls);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f)); });
  const res = { name, errs, warns, gl: [], blank: [], ms: 0 }; const t0 = Date.now();
  try {
    await p.goto('file://' + html, { waitUntil: 'domcontentloaded', timeout: 240000 });
    await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 });
    await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; });
    const tEnd = await p.evaluate(() => (window.__st.dbg.world && window.__st.dbg.world.T_ALL && window.__st.dbg.world.T_ALL.T_END) || 92); res.tEnd = tEnd;
    for (const T of timesFor(tEnd)) {
      const r = await p.evaluate((T) => { const s = window.__st, d = s.dbg; s.stepTo(T); const gl = d.renderer.getContext(); const e = gl.getError();
        const c = document.querySelector('canvas'), g = document.createElement('canvas').getContext('2d'); g.canvas.width = 64; g.canvas.height = 40; g.drawImage(c, 0, 0, 64, 40);
        const a = g.getImageData(0, 8, 64, 24).data; let m = 0, mn = 255, mx = 0; for (let i = 0; i < a.length; i += 4) { const y = (a[i] + a[i + 1] + a[i + 2]) / 3; m += y; mn = Math.min(mn, y); mx = Math.max(mx, y); }
        return { e, mean: m / (a.length / 4), range: mx - mn }; }, T);
      if (r.e) res.gl.push([T, r.e]); if (r.mean < 1.5 || r.range < 3) res.blank.push([T, +r.mean.toFixed(1), +r.range.toFixed(1)]);
    }
  } catch (e) { errs.push('harness: ' + String(e).slice(0, 200)); }
  res.ms = Date.now() - t0; await p.close(); return res;
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const q = list.slice(), all = [];
  await Promise.all(Array.from({ length: jobs }, async () => { while (q.length) { const v = q.shift(); const r = await run(b, v); all.push(r);
    const bad = r.errs.length || r.warns.length || r.gl.length || r.blank.length; console.log((bad ? 'FAIL ' : 'ok   ') + r.name + (bad ? '  ' + JSON.stringify({ errs: r.errs.slice(0, 3), warns: [...new Set(r.warns)].slice(0, 3), gl: r.gl.slice(0, 3), blank: r.blank.slice(0, 4) }) : '') + '  (' + (r.ms / 1000).toFixed(0) + ' s)'); } }));
  if (out) fs.writeFileSync(out, JSON.stringify(all, null, 1));
  await b.close(); console.log('variants ' + all.length + ', failing ' + all.filter((r) => r.errs.length || r.warns.length || r.gl.length || r.blank.length).length);
})();
