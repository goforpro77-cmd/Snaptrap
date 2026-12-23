/* Dump the film's flesh paintings and Phong settings for the flesh lab's "Now" swatches. usage: node tools/flesh_lab/dump_film_tex.js /abs/path/to/a/copy/of/snaptrap.html OUT.json
   The copy must export the materials: add  window.__fl = { petalMat, petalInMat, lureInMat, lipMat, pitGroup, gutMat, stomachMat, tnMat, SPW_MAT, SPR_NZM, SPHW };  at the end of its main script. */
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: require('path').join(__dirname, '../vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.goto('file://' + process.argv[2] + '', { waitUntil: 'domcontentloaded', timeout: 300000 });
  await p.waitForFunction(() => window.__fl && window.__st, null, { timeout: 300000 }); await p.waitForTimeout(1000);
  const r = await p.evaluate(() => { const F = window.__fl, out = {};
    const ps = F.SPHW.thr.collar && F.SPHW.thr.collar.ps ? F.SPHW.thr.collar.ps.mesh.material : null;
    const mats = { petal: F.petalMat, petalIn: F.petalInMat, lure: F.lureInMat, lip: F.lipMat, throat: F.pitGroup.userData.funnel.material, bulb: ps, gut: F.gutMat, stomach: F.stomachMat, tent: F.tnMat, spw: F.SPW_MAT, nzm: F.SPR_NZM };
    const enc = (t, mx) => { if (!t || !t.image) return null; const im = t.image, w = im.width, h = im.height, s = Math.min(1, mx / Math.max(w, h)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return { w, h, rep: [t.repeat.x, t.repeat.y], url: c.toDataURL('image/jpeg', 0.82) }; };
    for (const k in mats) { const m = mats[k]; if (!m) { out[k] = null; continue; } out[k] = { type: m.type, color: m.color.getHex(), spec: m.specular ? m.specular.getHex() : null, shin: m.shininess, bumpScale: m.bumpScale, vc: m.vertexColors, side: m.side, emissive: m.emissive ? m.emissive.getHex() : null, map: enc(m.map, 512), bump: enc(m.bumpMap, 256), spm: enc(m.specularMap, 256) }; }
    return out; });
  fs.writeFileSync(process.argv[3], JSON.stringify(r)); for (const k in r) console.log(k, r[k] && JSON.stringify({ ...r[k], map: r[k].map && [r[k].map.w, r[k].map.h, r[k].map.rep, r[k].map.url.length], bump: r[k].bump && r[k].bump.url.length, spm: r[k].spm && r[k].spm.url.length })); await b.close(); })();
