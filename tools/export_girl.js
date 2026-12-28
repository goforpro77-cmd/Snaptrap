/* Takes the explorer out of the film (snaptrap.html): bind-pose meshes, skeleton, textures and seven baked expressions, quantised into
   tools/tentacle_concepts/girl.json. Run again if her model changes, then tools/build_tentacle_concepts.py.   usage: node tools/export_girl.js */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..') + '/';
const grab = async () => { const { char, R } = __charDbg, bones = R.skel.bones, out = {}; const wait = (ms) => new Promise(r => setTimeout(r, ms)), hm = R.meshes.filter(m => m.userData.mat === 'head')[0];
 const base = { browL: 0.25, browR: 0.25, browKnit: 0.1, browSad: 0, lidL: 0.28, lidR: 0.28, squint: 0, eyeX: 0, eyeY: 0, pupil: 0.3, jaw: 0, mouthWide: 0, mouthSmile: 0, snarl: 0, teeth: 0, cheek: 0, nose: 0, earsBack: 0, earsUp: 0.2, tear: 0, pucker: 0, pout: 0, asym: 0, blink: 0, viseme: 'rest', speak: 0, loud: 0, earL: 0, earR: 0, disgust: 0 };
 const M4 = THREE.Matrix4, inv = (m) => new M4().copy(m).invert();
 // bones: bind (from the inverses), relative to the parent's bind
 const bind = bones.map((b, i) => inv(R.skel.boneInverses[i])); const par = bones.map(b => bones.indexOf(b.parent));
 const TRS = (m) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); return [...p.toArray(), ...q.toArray(), ...s.toArray()].map(x => +x.toFixed(5)); };
 out.bones = bones.map((b, i) => ({ n: b.name, p: par[i], b: TRS(par[i] < 0 ? bind[i] : inv(bind[par[i]]).multiply(bind[i])), rest: b.userData && b.userData.rest ? b.userData.rest.toArray().map(x => +x.toFixed(5)) : undefined }));
 out.headScale = R.head.scale.x; out.charAt = char.position.toArray();
 out.expr = {}; const pos = {}; window.__st.setT(4.5);
 for (const e of ['wary', 'shock', 'terror', 'strain', 'pain', 'defiant', 'gasp']) { __face.force = () => ({ ...base, ...__face.EXPR[e] }); await wait(2600); pos[e] = Array.from(hm.geometry.attributes.position.array); const o = out.expr[e] = {}; bones.forEach((b, i) => { let q = i; while (q >= 0 && q !== 3) q = par[q]; if (q === 3 && i !== 3 && !/braid|lock|bangs|nape/.test(b.name)) o[i] = [...b.position.toArray(), ...b.quaternion.toArray(), ...b.scale.toArray()].map(x => +x.toFixed(4)); }); }
 out.headPos = pos; out.dbgDiff = Math.max(...pos.wary.map((x, i) => Math.abs(x - pos.terror[i])));
 // meshes; rigid ones become skinned to the bone that carries them
 char.updateMatrixWorld(true); out.meshes = []; const tex = {};
 for (const m of R.meshes) { const g = m.geometry, n = g.attributes.position.count, o = { mat: m.userData.mat, skin: !!m.isSkinnedMesh, idx: Array.from(g.index.array), uv: Array.from(g.attributes.uv.array), col: m.material.vertexColors ? Array.from(g.attributes.color.array) : null, color: m.material.color.getHex(), side: m.material.side, type: m.material.type, shin: m.material.shininess, spec: m.material.specular && m.material.specular.getHex(), em: m.material.emissive && m.material.emissive.getHex() };
  let P = Array.from(g.attributes.position.array), N = Array.from(g.attributes.normal.array);
  if (m.isSkinnedMesh) { o.si = Array.from(g.attributes.skinIndex.array); o.sw = Array.from(g.attributes.skinWeight.array); }
  else { let b = m.parent; while (b && !b.isBone) b = b.parent; const k = bones.indexOf(b), M = new M4().copy(bind[k]).multiply(inv(b.matrixWorld)).multiply(m.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3(); o.bone = k; o.grp = m.parent === R.hat || m.parent.parent === R.hat ? 'hat' : '';
   for (let i = 0; i < n; i++) { v.fromArray(P, i * 3).applyMatrix4(M).toArray(P, i * 3); v.fromArray(N, i * 3).applyMatrix3(nm).normalize().toArray(N, i * 3); } o.si = []; o.sw = []; for (let i = 0; i < n; i++) { o.si.push(k, 0, 0, 0); o.sw.push(1, 0, 0, 0); } }
  o.pos = P; o.nrm = N; const im = m.material.map && m.material.map.image; if (im) { const key = o.mat; if (!tex[key]) { const c = document.createElement('canvas'), f = Math.min(1, 512 / Math.max(im.width, im.height)); c.width = im.width * f; c.height = im.height * f; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); tex[key] = c.toDataURL('image/webp', 0.86); } o.tex = key; } out.meshes.push(o); }
 out.tex = tex; return JSON.stringify(out); };
const b = (T, x) => Buffer.from(T.from(x).buffer).toString('base64'), q = (v, s, m) => v.map((x) => Math.max(-m, Math.min(m, Math.round(x * s))));
(async () => { const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage({ viewport: { width: 500, height: 300 } });
  await p.route('**cdnjs**', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(R + 'tools/vendor/three-r128.min.js') })); await p.goto('file://' + R + 'snaptrap.html', { waitUntil: 'commit' });
  await p.waitForFunction(() => window.__charDbg && window.__st, null, { timeout: 80000 }); const o = JSON.parse(await p.evaluate(grab)); await br.close();
  const meshes = o.meshes.map((m) => { const sw = []; for (let i = 0; i < m.sw.length; i += 4) { const w = m.sw.slice(i, i + 4).map((x) => Math.round(x * 255)); w[0] += 255 - w.reduce((a, c) => a + c); sw.push(...w); } const uvk = Math.max(1, ...[0].concat(m.uv.reduce((a, x) => Math.max(a, Math.abs(x)), 0)));
    return { mat: m.mat, color: m.color, side: m.side, type: m.type, tex: m.tex, uvk, P: b(Int16Array, q(m.pos, 20000, 32767)), N: b(Int8Array, q(m.nrm, 127, 127)), U: b(Int16Array, q(m.uv, 32767 / uvk, 32767)), I: b(Uint16Array, m.idx), si: b(Uint8Array, m.si), sw: b(Uint8Array, sw), ...(m.col ? { C: b(Uint8Array, m.col.map((x) => Math.max(0, Math.min(255, Math.round(x * 255))))) } : {}), ...(m.mat === 'head' ? { head: 1 } : {}) }; });
  const expr = {}; for (const e in o.headPos) expr[e] = { P: b(Int16Array, q(o.headPos[e], 20000, 32767)), B: o.expr[e] };
  const f = R + 'tools/tentacle_concepts/girl.json'; fs.writeFileSync(f, JSON.stringify({ bones: o.bones, headScale: o.headScale, meshes, tex: o.tex, expr })); console.log('wrote', f, fs.statSync(f).size >> 10, 'KB'); })();
