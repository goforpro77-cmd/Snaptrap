/* ===== EXPLORER: her, one skinned draw call, posed from a plain object. Everything is a pure function of what pose() is given.
   Her own axes: +y up, +z where she faces, +x her LEFT. Bones hang along -y. S scales the lab's 1.95 m figure to 1.75 m with ears. ===== */
const EXPLORER = (() => {
  const D = EXPLORER_DATA, S = 0.9, NB = D.bones.length, HAT = NB, HS = D.headScale, M4 = THREE.Matrix4;
  const v = (n) => Array.from({ length: n }, () => new V3()), X1 = new V3(1, 0, 0), Y1 = new V3(0, 1, 0), Z1 = new V3(0, 0, 1);
  const par = D.bones.map((b) => b[0]), bp = D.bones.map((b) => new V3(b[1], b[2], b[3])), bq = D.bones.map((b) => new Q4(b[4], b[5], b[6], b[7]));
  const Lp = bp.map((p) => p.clone()), Lq = bq.map((q) => q.clone()), Ls = bp.map(() => new V3(1, 1, 1)), W = bq.map(() => new Q4()), MW = Array.from({ length: NB + 1 }, () => new M4());
  const grp = new THREE.Group(), U = { uTex: { value: null }, uMo: { value: null }, uEx: { value: new THREE.Vector4() }, uEw: { value: new THREE.Vector4() }, uWet: { value: 0 }, uGlint: { value: 1 }, uHat: { value: 1 },
    /* what touches her: balls along the limbs near her (w < 0: shade only), and slime left on her, kept in her rest pose so it stays where it was put */
    uCt: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) }, uCn: { value: 0 }, uSl: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uSa: { value: new Float32Array(8) } };

  /* ---- what each kind of surface is like: rough, spec, wet coat, fuzz, own light ---- */
  const LOOK = { fur: [.85, .03, 0, 1, 0], head: [.8, .03, 0, 1, .012], fluff: [.85, .03, 0, 1, .012], tail: [.85, .03, 0, 1, 0], hair: [.42, .10, 0, .6, 0], glove: [.5, .07, .12, 0, 0], dark: [.45, .08, .15, 0, 0], strap: [.5, .06, .12, 0, 0], metal: [.28, .7, .5, 0, 0],
    top: [.9, .02, 0, .3, 0], shirt: [.9, .02, 0, .35, 0], shorts: [.9, .02, 0, .25, 0], sock: [.95, .02, 0, .5, 0], boot: [.45, .08, .2, 0, 0], bootCuff: [.55, .06, .1, 0, 0], mouth: [.4, .08, .5, 0, 0], eye: [.12, .3, 1, 0, .05], glint: [1, 0, 0, 0, 1], iris: [.12, .3, 1, 0, .1], felt: [.95, .02, 0, .5, 0], leather: [.5, .07, .15, 0, 0], lens: [.08, .8, 1, 0, 0], bandana: [.9, .03, 0, .4, 0] };
  const INV = Array.from({ length: NB + 1 }, () => new M4());
  const f4 = (a) => `vec4(${a.map((x) => (+x).toFixed(4)).join()})`;

  async function unpack() {
    const s = atob(D.z), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); D.z = '';
    const raw = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); let o = 0;
    const r16 = (n, k, T) => { const a = new T(n * k); for (let c = 0; c < k; c++) { let p = 0; for (let i = 0; i < n; i++) { const z = raw[o + i] | raw[o + n + i] << 8; p += (z >> 1) ^ -(z & 1); a[i * k + c] = p; } o += 2 * n; } return a; };
    const r8 = (n, k, T) => { const a = new T(n * k); for (let c = 0; c < k; c++) { let p = 0; for (let i = 0; i < n; i++) { p += raw[o + i]; a[i * k + c] = p; } o += n; } return a; };
    const n = D.nv; return { P: r16(n, 3, Int16Array), N: r8(n, 3, Int8Array), U: r16(n, 2, Int16Array), C: r8(n, 3, Uint8Array), si: r8(n, 4, Uint8Array), sw: r8(n, 4, Uint8Array), I: r16(D.ni / 3, 3, Uint16Array), E: D.ex.map(() => r16(D.nh, 3, Int16Array)) }; }

  /* the seven faces as one float texture: xyz the shift, w the change of normal in three bytes (worked out here, over welded corners) */
  function faces(G) { const n = D.nh, w = 1024, h = Math.ceil(n / w), a = new Float32Array(w * h * D.ex.length * 4), id = new Uint32Array(n), map = new Map(); let k = 0; for (let i = 0; i < n; i++) { const s = (G.P[i * 3] + 32768) * 4294967296 + ((G.P[i * 3 + 1] + 32768) * 65536 + G.P[i * 3 + 2] + 32768); let j = map.get(s); if (j === undefined) map.set(s, j = k++); id[i] = j; }
    let hi = 0; while (hi < G.I.length && G.I[hi] < n) hi++;
    const nor = (E) => { const q = new Float32Array(k * 3), g = (i, c) => G.P[i * 3 + c] + (E ? E[i * 3 + c] : 0); for (let t = 0; t < hi; t += 3) { const A = G.I[t], B = G.I[t + 1], C = G.I[t + 2], ax = g(B, 0) - g(A, 0), ay = g(B, 1) - g(A, 1), az = g(B, 2) - g(A, 2), bx = g(C, 0) - g(A, 0), by = g(C, 1) - g(A, 1), bz = g(C, 2) - g(A, 2), x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (const i of [A, B, C]) { const j = id[i] * 3; q[j] += x; q[j + 1] += y; q[j + 2] += z; } }
      for (let j = 0; j < q.length; j += 3) { const l = Math.hypot(q[j], q[j + 1], q[j + 2]) || 1; q[j] /= l; q[j + 1] /= l; q[j + 2] /= l; } return q; };
    const n0 = nor(null), b8 = (x) => Math.round(clamp(x / 4 + 0.5) * 254);
    G.E.forEach((E, e) => { const n1 = nor(E), o = e * w * h * 4; for (let i = 0; i < n; i++) { const j = id[i] * 3; for (let c = 0; c < 3; c++) a[o + i * 4 + c] = E[i * 3 + c] / 20000; a[o + i * 4 + 3] = b8(n1[j] - n0[j]) + 256 * b8(n1[j + 1] - n0[j + 1]) + 65536 * b8(n1[j + 2] - n0[j + 2]); } });
    const t = new THREE.DataTexture(a, w, h * D.ex.length, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return [t, h]; }

  async function textures() { const Z = 512, n = D.tex.length, all = new Uint8Array(Z * Z * 4 * n), c = document.createElement('canvas'); c.width = c.height = Z; const x = c.getContext('2d', { willReadFrequently: true });
    for (let i = 0; i < n; i++) { const im = new Image(); im.src = D.tex[i]; await im.decode(); x.setTransform(1, 0, 0, -1, 0, Z); x.drawImage(im, 0, 0, Z, Z); all.set(x.getImageData(0, 0, Z, Z).data, i * Z * Z * 4); D.tex[i] = ''; }
    const t = new THREE.DataTexture2DArray(all, Z, Z, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

  let mesh, lamp;
  /* points on her skin by name, found once from the mesh: a ray from inside the head. on(name, o) gives where that point is now, nrm its way out; goo(i, name, size, amount) lays slime there */
  const PT = {}, DIR = { nose: [0, -.18, 1], cheekR: [-.80, -.42, .68], cheekL: [.80, -.42, .68], jawR: [-.62, -.72, .62], jawL: [.62, -.72, .62], chin: [0, -.85, .72], brow: [0, .42, 1], browR: [-.4, .40, .9], crown: [0, 1, .15], crownR: [-.45, .9, .25], crownL: [.45, .9, .25], sideR: [-1, .1, .1], sideL: [1, .1, .1], hairF: [0, .75, .75], hairR: [-.5, .55, .7], hairL: [.5, .55, .7] };
  function skinPts(G) { const c = new V3(...bpHead()).add(a0.set(0, .10, .0)), p = new V3(), d = new V3(); let ho = 0; for (const m of D.mats) { if (m.m === 'hair') break; ho += m.n; } const hn = D.mats.find((m) => m.m === 'hair').n;
    for (const k in DIR) { d.set(...DIR[k]).normalize(); let best = -1, bi = 0; const hair = /crown|hair|side/.test(k), [i0, i1] = hair ? [ho, ho + hn] : [0, D.nh]; for (let i = i0; i < i1; i++) { p.set(G.P[i * 3], G.P[i * 3 + 1], G.P[i * 3 + 2]).multiplyScalar(1 / 20000).sub(c); const l = p.length(), q = p.dot(d) / l; const sc = q > .985 ? 1 + l : q; if (sc > best) { best = sc; bi = i; } } PT[k] = [new V3(G.P[bi * 3], G.P[bi * 3 + 1], G.P[bi * 3 + 2]).multiplyScalar(1 / 20000), new V3(G.N[bi * 3], G.N[bi * 3 + 1], G.N[bi * 3 + 2]).normalize()]; } }
  const bpHead = () => { const m = new M4(), q = new Q4(), a = []; let i = 3; while (i >= 0) { a.unshift(i); i = par[i]; } for (const j of a) m.multiply(new M4().compose(bp[j], bq[j], new V3(1, 1, 1))); return [m.elements[12], m.elements[13], m.elements[14]]; };
  const mh = new M4(), on = (k, o, out = 0) => { mh.multiplyMatrices(MW[3], INV[3]); o.copy(PT[k][0]); if (out) o.addScaledVector(PT[k][1], out); return o.applyMatrix4(mh); }, nrm = (k, o) => o.copy(PT[k][1]).transformDirection(mh.multiplyMatrices(MW[3], INV[3]));
  const gooAt = (i, k, r, a) => { const p = PT[k][0]; U.uSl.value[i].set(p.x, p.y, p.z, r); U.uSa.value[i] = a; }, gooOff = () => U.uSa.value.fill(0);
  /* slime on any other bone: a point given in that bone's own space */
  const gv = new V3(), gooBone = (i, b, x, y, z, r, a) => { gv.set(x, y, z).applyMatrix4(ma.copy(INV[b]).invert()); U.uSl.value[i].set(gv.x, gv.y, gv.z, r); U.uSa.value[i] = a; };
  /* the balls nearest her, out of all that the limbs offer */
  const cb = Array.from({ length: 12 }, () => new V3()), BL = [[3, .12, .02, .13], [1, .15, 0, .17], [1, .32, 0, .17], [0, 0, 0, .16], [5, -.05, 0, .06], [5, -.2, 0, .06], [6, -.05, 0, .06], [8, -.05, 0, .06], [8, -.2, 0, .06], [9, -.05, 0, .06], [12, 0, 0, .09], [15, 0, 0, .09]], CD = [];
  function touch(list, n) { BL.forEach((b, i) => cb[i].set(0, b[1], b[2]).applyMatrix4(MW[b[0]])); CD.length = 0; for (let i = 0; i < n; i++) { const q = list[i]; let m = 1; for (let k = 0; k < 12; k++) m = Math.min(m, Math.hypot(q.x - cb[k].x, q.y - cb[k].y, q.z - cb[k].z) - BL[k][3] - Math.abs(q.w)); if (m < .05) { q.gap = m; CD.push(q); } } CD.sort((a, b) => a.gap - b.gap); const c = Math.min(24, CD.length); for (let i = 0; i < c; i++) U.uCt.value[i].copy(CD[i]); U.uCn.value = c; }
  async function init(scene) {
    const G = await unpack(); skinPts(G); const n = D.nv, g = new THREE.BufferGeometry(), kinds = D.mats.map((m) => m), IR = kinds.length; kinds.push({ m: 'iris', l: -1, k: 1, h: 0 });
    const P4 = new Int16Array(n * 4), N4 = new Int8Array(n * 4), C4 = new Uint8Array(n * 4); let o = 0; D.mats.forEach((m, id) => { for (let i = o; i < o + m.n; i++) { let b = 0; for (let q = 1; q < 4; q++) if (G.sw[i * 4 + q] > G.sw[i * 4 + b]) b = q; b = G.si[i * 4 + b]; for (let c = 0; c < 3; c++) { P4[i * 4 + c] = G.P[i * 3 + c]; N4[i * 4 + c] = G.N[i * 3 + c]; C4[i * 4 + c] = G.C[i * 3 + c]; }
      P4[i * 4 + 3] = b === 56 || b === 57 || b === 62 || b === 63 ? IR : id; } o += m.n; });
    g.setAttribute('aP', new THREE.BufferAttribute(P4, 4)); g.setAttribute('aN', new THREE.BufferAttribute(N4, 4, true)); g.setAttribute('aU', new THREE.BufferAttribute(G.U, 2, true)); g.setAttribute('aC', new THREE.BufferAttribute(C4, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(G.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(G.sw, 4, true)); 
    // the inside of the mouth shows only its far wall, so it is a second, tiny draw with the near faces culled
    const mi = D.mats.findIndex((m) => m.m === 'mouth'), v0 = D.mats.slice(0, mi).reduce((a, m) => a + m.n, 0), v1 = v0 + D.mats[mi].n; let i0 = G.I.findIndex((x) => x >= v0 && x < v1), i1 = i0; while (i1 < G.I.length && G.I[i1] >= v0 && G.I[i1] < v1) i1++;
    const gm = new THREE.BufferGeometry(); for (const k in g.attributes) gm.setAttribute(k, g.attributes[k]); gm.setIndex(new THREE.BufferAttribute(G.I.slice(i0, i1), 1)); const rest = new Uint16Array(G.I.length - (i1 - i0)); rest.set(G.I.subarray(0, i0)); rest.set(G.I.subarray(i1), i0); g.setIndex(new THREE.BufferAttribute(rest, 1));
    const [mo, mh] = faces(G); U.uMo.value = mo; U.uTex.value = await textures(); const K = kinds.length;
    const vs = `#include <skinning_pars_vertex>
in vec4 aP,aN,aC; in vec2 aU; uniform highp sampler2D uMo; uniform vec4 uEx,uEw; uniform float uHat; uniform vec4 uCt[24]; uniform int uCn; out vec3 vR;
const vec2 KV[${K}]=vec2[${K}](${kinds.map((m) => `vec2(${m.k.toFixed(5)},${m.h}.)`).join()});
void mo(float e,float w,inout vec3 p,inout vec3 n){ vec4 d=texelFetch(uMo,ivec2(gl_VertexID%1024,gl_VertexID/1024+int(e+.5)*${mh}),0); p+=d.xyz*w; float a=floor(d.w/65536.),b=floor((d.w-a*65536.)/256.); n+=(vec3(d.w-a*65536.-b*256.,b,a)/254.-.5)*4.*w; }
void vert(out vec3 P,out vec3 N){ int id=int(aP.w+.5); vec2 k=KV[id]; vec3 p=aP.xyz/20000.,n=normalize(aN.xyz);
 if(gl_VertexID<${D.nh}){ if(uEw.x>0.)mo(uEx.x,uEw.x,p,n); if(uEw.y>0.)mo(uEx.y,uEw.y,p,n); if(uEw.z>0.)mo(uEx.z,uEw.z,p,n);
  if(uEw.w>0.){ vec3 q=vec3(abs(p.x)-.038,p.y-.759,p.z-.1); float f=1.-smoothstep(.026,.042,length(q*vec3(1.,1.15,.7))); if(f>0.)mo(uEx.w,uEw.w*f,p,n); } }
 mat4 B=getBoneMatrix(skinIndex.x)*skinWeight.x+getBoneMatrix(skinIndex.y)*skinWeight.y+getBoneMatrix(skinIndex.z)*skinWeight.z+getBoneMatrix(skinIndex.w)*skinWeight.w;
 P=(B*vec4(p,1.)).xyz;  N=normalize(mat3(B)*n); vR=p;
 for(int i=0;i<uCn;i++){ vec4 q=uCt[i]; if(q.w<=0.)continue; vec3 d=P-q.xyz; float l=length(d),g=l-q.w; if(g<.03){ d/=max(l,1e-4); float in_=dot(N,d); if(in_>.3)continue; if(g<0.)P+=d*min(-g,.022)*.95; else P+=N*.0035*(1.-g/.03)*step(g,.03); } }   // flesh gives under it, and swells beside it
 if(k.y>.5&&uHat<.5)P=vec3(0.,-99.,0.); vA=vec4(aU*k.x,aP.w,p.y); vB=vec4(aC.rgb,0.); }`;
    const fs = `uniform highp sampler2DArray uTex; uniform float uWet,uGlint; uniform vec4 uCt[24],uSl[8]; uniform float uSa[8]; uniform int uCn; in vec3 vR;
float goo(vec3 p){ float n=vn(p*vec3(46.,20.,46.))*.7+vn(p*vec3(110.,46.,110.)+3.)*.3,g=0.; for(int i=0;i<8;i++){ if(uSa[i]<=0.)continue; vec3 d=p-uSl[i].xyz; d.y*=d.y<0.?.55:1.25; g=max(g,uSa[i]*smoothstep(1.,.35,length(d)/uSl[i].w+(n-.5)*1.1)); } return g; }
const vec4 KA[${K}]=vec4[${K}](${kinds.map((m) => f4([m.l, ...LOOK[m.m].slice(0, 3)])).join()}); const vec2 KB[${K}]=vec2[${K}](${kinds.map((m) => `vec2(${LOOK[m.m][3].toFixed(3)},${LOOK[m.m][4].toFixed(3)})`).join()});
void surf(inout Mat m){ int id=int(vA.z+.5); vec4 a=KA[id]; vec2 b=KB[id]; vec3 c=vB.rgb*vB.rgb,t=texture(uTex,vec3(vA.xy,max(a.x,0.))).rgb; if(a.x>=0.)c*=s2l(t);
 float w=uWet*(1.-step(.9,b.y)),so=smoothstep(.45,.85,a.y); m.alb=c*(1.-.5*w*so); m.rough=mix(a.y,mix(min(a.y,.32),.6,so),w); m.spec=mix(a.z,mix(max(a.z,.06),.035,so),w); m.wet=max(a.w,w*mix(.6,.05,so));   // cloth and fur soak dark; leather shines

 float nv=max(dot(m.N,normalize(cameraPosition-vW)),0.),r=1.-nv,fz=b.x*(1.-.65*w);
 if(b.x>.7&&a.x>=0.){ float h=dot(t,vec3(.33)); m.N=normalize(m.N+.10*fz*(dFdx(h)*normalize(dFdx(vW)+1e-6)+dFdy(h)*normalize(dFdy(vW)+1e-6))); }
 m.sss=c*fz*.7; m.emi=c*b.y+c*fz*r*r*(.9*uSky+.25*uRim.rgb); if(b.y>.9){m.alb=vec3(0.);m.emi=vec3(1.15*uGlint);return;}
 float g=goo(vR); if(g>.01){ vec3 dx=dFdx(vW),dy=dFdy(vW); float gx=dFdx(g),gy=dFdy(g); vec3 gr=(gx*dx/max(dot(dx,dx),1e-9)+gy*dy/max(dot(dy,dy),1e-9))*.006; float gl=length(gr); m.N=normalize(m.N-gr/max(1.,gl)); float e=g*(1.-g)*4.; m.alb=mix(m.alb,m.alb*.62+vec3(.05,.055,.025),g); m.alb*=1.-.25*e; m.rough=mix(m.rough,.10,g); m.spec=mix(m.spec,.07,g); m.wet=max(m.wet,g); m.sss+=vec3(.10,.11,.05)*g; }
 float o=1.; for(int i=0;i<uCn;i++){ vec4 q=uCt[i]; float w=abs(q.w),d=length(vW-q.xyz)-w; o=min(o,mix(1.,smoothstep(-.014,mix(.018,.040,smoothstep(.02,.06,w)),d),.68)); } m.ao*=o; m.alb*=o; m.sss*=o; m.emi*=o; }`;
    const mat = ENG.material({ vs, fs, uniforms: U, skinning: true, side: THREE.DoubleSide }), inv = INV;
    { const a = bp.map(() => new M4()), one = new V3(1, 1, 1); for (let i = 0; i < NB; i++) { a[i].compose(bp[i], bq[i], one); if (par[i] >= 0) a[i].premultiply(a[par[i]]); inv[i].copy(a[i]).invert(); } inv[HAT].copy(inv[3]); }
    mesh = new THREE.SkinnedMesh(g, mat); mesh.frustumCulled = false; mesh.bind(new THREE.Skeleton(MW.map((m) => ({ matrixWorld: m })), inv), new M4()); grp.add(mesh);
    const mm = new THREE.SkinnedMesh(gm, ENG.material({ vs, fs, uniforms: U, skinning: true, side: THREE.BackSide, shadow: false })); mm.frustumCulled = false; mm.userData.noShadow = true; mm.bind(mesh.skeleton, new M4()); grp.add(mm); lamp = makeLantern(); grp.add(lamp.mesh); lamp.mesh.visible = false; scene.add(grp); pose(P0()); }

  /* ================= posing ================= */
  const KEYS = { pos: [0, .87, 0], rot: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], look: [0, 0, 0], handL: [0, 0, 0], handR: [0, 0, 0], elbL: [.6, -.8, -.5], elbR: [-.6, -.8, -.5], armL: [.08, .16, 0, .3], armR: [.08, .16, 0, .3], palmL: [0, 0, 0], palmR: [0, 0, 0], fingL: [0, 0, 0], fingR: [0, 0, 0], wristL: [0, 0, 0], wristR: [0, 0, 0],
    footL: [0, 0, 0], footR: [0, 0, 0], kneeL: [.12, 0, 1], kneeR: [-.12, 0, 1], legL: [0, .03, 0, .03], legR: [0, .03, 0, .03], drag: [0, 0, 0], ears: [0, 0], hatPos: [0, 0, 0], hatRot: [0, 0, 0] };
  const NUM = { lookK: 0, eyeK: 1, hkL: 0, hkR: 0, fkL: 0, fkR: 0, pkL: 0, pkR: 0, toeL: 0, toeR: 0, toeOutL: .12, toeOutR: .12, curlL: .25, curlR: .25, splayL: 0, splayR: 0, jaw: 0, blink: 0, wet: 0, tear: 0, shrug: 0, tail: 1, hat: 1, hatFree: 0 };
  const KA = Object.keys(KEYS), KN = Object.keys(NUM), EX = D.ex;
  /* a fresh full pose; reset() puts one back to the defaults without allocating */
  const P0 = () => { const p = { on: true, t: 0, yaw: 0, pitch: 0, roll: 0, face: {} }; for (const k of KA) p[k] = KEYS[k].slice(); for (const e of EX) p.face[e] = 0; Object.assign(p, NUM); return p; };
  const reset = (p) => { p.on = true; p.t = p.yaw = p.pitch = p.roll = 0; for (const k of KA) { const a = p[k], b = KEYS[k]; for (let i = 0; i < b.length; i++) a[i] = b[i]; } for (const e of EX) p.face[e] = 0; for (const k of KN) p[k] = NUM[k]; return p; };
  const c1 = (a, i) => (a.x === undefined ? a[i] : i === 0 ? a.x : i === 1 ? a.y : a.z), set = (o, a) => o.set(c1(a, 0), c1(a, 1), c1(a, 2)), wrapA = (a) => a - TAU * Math.round(a / TAU);
  const IK = [['handL', 'hkL'], ['handR', 'hkR'], ['footL', 'fkL'], ['footR', 'fkR'], ['look', 'lookK'], ['palmL', 'pkL'], ['palmR', 'pkR'], ['fingL', 'pkL'], ['fingR', 'pkR']];
  /* A -> B by f. A target only one of them uses keeps its place while its hold fades in or out */
  function mix(A, B, f, o) { const wA = mix.w || (mix.w = {}); for (const [k, w] of IK) wA[k] = A[w] <= 0 ? 1 : B[w] <= 0 ? 0 : f;
    for (const k of KA) { const a = A[k], b = B[k], r = o[k], h = wA[k] === undefined ? f : wA[k]; for (let i = 0; i < r.length; i++) r[i] = lerp(a[i], b[i], h); } for (const k of KN) o[k] = lerp(A[k], B[k], f); o.hat = f < .5 ? A.hat : B.hat; for (const e of EX) o.face[e] = lerp(A.face[e] || 0, B.face[e] || 0, f);
    o.yaw = A.yaw + wrapA(B.yaw - A.yaw) * f; o.pitch = lerp(A.pitch, B.pitch, f); o.roll = lerp(A.roll, B.roll, f); o.t = lerp(A.t, B.t, f); o.on = A.on !== false || B.on !== false; return o; }

  const E = new THREE.Euler(), qa = new Q4(), qb = new Q4(), qc = new Q4(), qfk = new Q4(), qfk2 = new Q4(), ma = new M4(), [a0, a1, a2, a3, sP, tP, dV, oV, eP, uD, uF, fD, fF, pV, hO, nP, nQ, dr, bk] = v(19);
  const eul = (q, x, y, z, ord) => { E.set(x, y, z, ord || 'XYZ'); return q.setFromEuler(E); };
  const fk = (i) => { W[i].multiplyQuaternions(W[par[i]], Lq[i]); MW[i].compose(Lp[i], Lq[i], Ls[i]).premultiply(MW[par[i]]); };
  const toW = (i, w) => { Lq[i].copy(W[par[i]]).invert().multiply(w); };                               // world turn -> local
  const aim = (q, d, f) => { a1.copy(d).normalize().negate(); a2.copy(f).addScaledVector(a1, -f.dot(a1)); if (a2.lengthSq() < 1e-8) a2.set(0, 0, 1).addScaledVector(a1, -a1.z); a2.normalize(); a0.crossVectors(a1, a2); ma.makeBasis(a0, a1, a2); return q.setFromRotationMatrix(ma); };
  const softmax = (x, m, a, b) => { const k = a * m, r = (b - a) * m; return x < k ? x : k + r * (1 - Math.exp(-(x - k) / r)); };
  /* two bones a, b from sP toward tP, the joint pushed along pole pV. sg +1: the bone's +z is on the joint's side (a knee), -1: away from it (an elbow) */
  function two(a, b, sg) { dV.subVectors(tP, sP); let L = dV.length() || 1e-5; dV.multiplyScalar(1 / L); L = Math.max(sg > 0 ? softmax(L, a + b, .975, .996) : softmax(L, a + b, .92, .985), .3 * (a + b)); oV.copy(pV).addScaledVector(dV, -pV.dot(dV)); if (oV.lengthSq() < 1e-6) oV.set(0, 1, 0).addScaledVector(dV, -dV.y); oV.normalize();
    const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), y = L - x; uD.copy(dV).multiplyScalar(x).addScaledVector(oV, h); uF.copy(dV).multiplyScalar(-h).addScaledVector(oV, x).multiplyScalar(sg); fD.copy(dV).multiplyScalar(y).addScaledVector(oV, -h); fF.copy(dV).multiplyScalar(h).addScaledVector(oV, y).multiplyScalar(sg); }
  const UA = .2898 * S, FA = .25875 * S, LG = .441 * S, HN = .075 * S;
  const FN = P0();                                                                                      // what a plain, partial object is filled in on
  const full = (P) => { if (P.handL !== undefined && P.hkL !== undefined && P.pkL !== undefined && P.rot) return P; const o = reset(FN); for (const k in P) { const q = P[k]; if (q == null) continue; if (k === 'face') { for (const e in q) o.face[e] = q[e]; } else if (k === 'lookAt') { set(a3, q).toArray(o.look); if (P.lookK == null) o.lookK = 1; } else if (KEYS[k]) { const n = q.x === undefined ? q.length : 3; for (let i = 0; i < n; i++) o[k][i] = c1(q, i); } else o[k] = q; }
    for (const s of 'LR') { if (P['hand' + s] && P['hk' + s] == null) o['hk' + s] = 1; if (P['foot' + s] && P['fk' + s] == null) o['fk' + s] = 1; if (P['palm' + s] && P['pk' + s] == null) o['pk' + s] = 1; if (P['elbow' + s]) for (let i = 0; i < 3; i++) o['elb' + s][i] = c1(P['elbow' + s], i); } return o; };

  function arm(P, sh, sg) { const l = sg > 0, T = l ? P.handL : P.handR, k = l ? P.hkL : P.hkR, A = l ? P.armL : P.armR, pk = l ? P.pkL : P.pkR, pm = l ? P.palmL : P.palmR, fg = l ? P.fingL : P.fingR, wr = l ? P.wristL : P.wristR, po = l ? P.elbL : P.elbR, C = W[1];
    qfk.multiplyQuaternions(C, eul(qa, -A[0], A[2] * sg, A[1] * sg)); qfk2.multiplyQuaternions(qfk, eul(qa, -A[3], 0, 0));
    // the shoulder rides up and in as the arm goes up
    let upy; if (k > 0) { set(tP, T); a3.copy(bp[sh]).applyMatrix4(MW[1]); a3.subVectors(tP, a3).normalize(); upy = lerp(-a0.set(0, 1, 0).applyQuaternion(qfk).dot(a1.set(0, 1, 0).applyQuaternion(C)), a3.dot(a1.set(0, 1, 0).applyQuaternion(C)), k); } else upy = -a0.set(0, 1, 0).applyQuaternion(qfk).dot(a1.set(0, 1, 0).applyQuaternion(C));
    upy = ss(-.3, 1, upy); Lp[sh].copy(bp[sh]); Lp[sh].y += .055 * upy + .05 * P.shrug; Lp[sh].x -= sg * (.028 * upy + .03 * P.shrug);
    if (k > 0) { sP.copy(Lp[sh]).applyMatrix4(MW[1]); pV.set(po[0], po[1], po[2]).applyQuaternion(C);
      if (pk > 0) { a3.set(pm[0], pm[1], pm[2]).normalize().multiplyScalar(-sg); nQ.set(-fg[0], -fg[1], -fg[2]); if (nQ.lengthSq() < 1e-6) nQ.subVectors(sP, tP); nQ.addScaledVector(a3, -nQ.dot(a3)).normalize(); nP.crossVectors(a3, nQ); ma.makeBasis(a3, nQ, nP); qc.setFromRotationMatrix(ma); hO.set(-sg * .02 * S, -HN, 0).applyQuaternion(qc); a3.subVectors(tP, sP).normalize().multiplyScalar(HN); hO.sub(a3).multiplyScalar(pk).add(a3); } else hO.subVectors(tP, sP).normalize().multiplyScalar(HN);
      tP.sub(hO); two(UA, FA, -1); aim(qa, uD, uF); aim(qb, fD, fF); qfk.slerp(qa, k); qfk2.slerp(qb, k); }
    toW(sh, qfk); fk(sh); let q = qa.multiplyQuaternions(qfk2, eul(qb, wr[0], wr[1] * sg, wr[2] * sg));                              // the hand, in the world
    if (pk > 0 && k > 0) q.slerp(qc, pk * k); qb.copy(qfk2).invert().multiply(q); let tw = wrapA(2 * Math.atan2(qb.y, qb.w)); tw = clamp(tw, -2.2, 2.2); qfk2.multiply(qb.setFromAxisAngle(Y1, tw * .55));   // the forearm takes half of the hand's turn
    toW(sh + 1, qfk2); fk(sh + 1); toW(sh + 2, q); fk(sh + 2);
    const cu = (l ? P.curlL : P.curlR) * 1.35, sp = l ? P.splayL : P.splayR, b = l ? 30 : 16; for (let f = 0; f < 4; f++) { const i = b + f * 3, k1 = cu * (1 + .1 * f) - .16 * sp; Lq[i].copy(bq[i]).multiply(eul(qb, (f - 1.5) * .2 * sp, 0, -sg * k1)); Lq[i + 1].setFromAxisAngle(Z1, -sg * Math.max(0, cu * 1.15 + .1 * sp)); Lq[i + 2].setFromAxisAngle(Z1, -sg * (cu * .5 + .3 * sp)); Ls[i + 2].y = .45 + .4 * sp; }
    Lq[b + 12].copy(bq[b + 12]).multiply(eul(qb, -.35 * sp, 0, -sg * cu * .55)); Lq[b + 13].setFromAxisAngle(Z1, -sg * cu * .6); }
  function leg(P, hp, sg, root) { const l = sg > 0, T = l ? P.footL : P.footR, k = l ? P.fkL : P.fkR, A = l ? P.legL : P.legR, po = l ? P.kneeL : P.kneeR, to = l ? P.toeL : P.toeR, out = l ? P.toeOutL : P.toeOutR;
    qfk.multiplyQuaternions(root, eul(qa, -A[0], A[2] * sg, A[1] * sg)); qfk2.multiplyQuaternions(qfk, eul(qa, A[3], 0, 0)); qc.multiplyQuaternions(qfk2, eul(qb, to, 0, 0));
    if (k > 0) { sP.copy(bp[hp]).applyMatrix4(MW[0]); set(tP, T); pV.set(po[0], po[1], po[2]).applyQuaternion(root); two(LG, LG, 1); aim(qa, uD, uF); aim(qb, fD, fF); qfk.slerp(qa, k); qfk2.slerp(qb, k); qc.slerp(eul(qa, to, P.yaw + out * sg, 0, 'YXZ'), k); }
    toW(hp, qfk); fk(hp); toW(hp + 1, qfk2); fk(hp + 1); toW(hp + 2, qc); fk(hp + 2); }
  /* a hanging chain: each link points where it wants to, more and more along the drag toward the tip. It stays behind her back */
  function chain(b0, n, len, rest, stiff, tilt, t, ph, amp) { bk.set(0, 0, 1).applyQuaternion(W[1]); const D1 = dr.length(); nP.copy(bp[b0]).applyMatrix4(MW[par[b0]]); nQ.set(0, 0, 0).applyMatrix4(MW[1]); let pq = W[par[b0]];
    for (let i = 0; i < n; i++) { const f = (i + 1) / n, k = clamp(D1 * (.35 + .9 * f) / (1 + stiff)); rest(i, a3); a3.lerp(a0.copy(dr).multiplyScalar(1 / Math.max(D1, 1e-4)), k * .92); { const u = Math.min(1, D1), am = (amp + .06 * u) * f, fl = .13 * u * f; a3.x += am * Math.sin(t * 2.2 - i * .6 + ph) + fl * Math.sin(t * 8.3 - i * .9 + ph); a3.z += am * .7 * Math.cos(t * 1.7 - i * .55 + ph) + fl * .8 * Math.cos(t * 7.1 - i * .8 + ph); } a3.normalize(); if (!stiff) { a0.set(0, .13, .015).applyMatrix4(MW[3]); a1.copy(nP).addScaledVector(a3, len).sub(a0); const l = a1.length(), R = .135 * S; if (l < R * 1.12) { a1.addScaledVector(a2.set(ph > 2 ? 1 : -1, -.3, 0).applyQuaternion(W[3]), .05 * S).setLength(Math.max(l, R + .12 * R * ss(.6, 1.12, l / R))); a3.copy(a0).add(a1).sub(nP).normalize(); } }      // braids go round her head, not through it
      a0.copy(nP).addScaledVector(a3, len); const z = a0.sub(nQ).dot(bk) + .125 * S, y = a0.dot(a1.set(0, 1, 0).applyQuaternion(W[1])); if (z > 0) a3.addScaledVector(bk, -z / len * ss(.62 * S, .45 * S, y) * ss(-.45 * S, -.2 * S, y)).normalize(); nP.addScaledVector(a3, len);
      const j = b0 + i; aim(qa, a3, bk); if (tilt) qa.multiply(qb.setFromAxisAngle(X1, tilt)); W[j].copy(qa); Lq[j].copy(pq).invert().multiply(qa); pq = W[j]; } }
  let tNow = 0, tailK = 1; const tailRest = (i, o) => { const a = 1.0 + .11 * i * tailK; return o.set(0, -Math.cos(a), -Math.sin(a)).applyQuaternion(W[0]); }, braidRest = (i, o) => o.set(0, 0, -.22 * (1 - i / 8)).applyQuaternion(W[3]).add(a1.set(0, -1, 0));

  function pose(P) {
    grp.visible = P.on !== false; if (!grp.visible) return; if (P.on === 'hat') { for (const m of MW) m.makeScale(0, 0, 0).setPosition(0, -99, 0); hatAt(P); U.uHat.value = 1; return; } P = full(P); const t = tNow = P.t || ENG.U.uTime.value, q0 = W[0];
    eul(q0, P.pitch, P.yaw, P.roll, 'YXZ'); MW[0].compose(set(a0, P.pos), q0, a1.set(S, S, S)); eul(Lq[1], P.spine[0], P.spine[1], P.spine[2]); fk(1);
    // neck and head: what is asked for, then on toward what she looks at, inside what a neck can do; the eyes take up some of the rest
    let nod = P.neck[0], turn = P.neck[1], ex = 0, ey = 0; if (P.lookK > 0 || P.eyeK > 0 && P.look[0] + P.look[1] + P.look[2] !== 0) { a0.set(0, .55, .02).applyMatrix4(MW[1]); a1.copy(set(a2, P.look)).sub(a0).applyQuaternion(qa.copy(W[1]).invert()).normalize(); const ty = Math.atan2(a1.x, a1.z), tp = -Math.asin(clamp(a1.y, -1, 1)), k = P.lookK; const lim = (x, m) => m * Math.tanh(x / m);
      const behind = ss(2.4, 1.6, Math.abs(ty)); turn += (lim(ty, 1.35) * lerp(.8, 1, behind) - turn) * k; nod += (lim(tp * (1 - .25 * ss(1, 2.2, Math.abs(ty))), .85) - nod) * k; ex = lim(ty - turn, .5) * P.eyeK; ey = lim(tp - nod, .5) * P.eyeK; }
    eul(Lq[2], nod * .45, turn * .42, P.neck[2] * .5, 'YXZ'); fk(2); eul(Lq[3], nod * .55, turn * .58, P.neck[2] * .5, 'YXZ'); Ls[3].set(HS, HS, HS); fk(3);
    arm(P, 4, -1); arm(P, 7, 1); leg(P, 10, -1, q0); leg(P, 13, 1, q0);
    // loose things
    set(dr, P.drag); tailK = P.tail; chain(44, 8, .072 * S, tailRest, .5, 0, t, 0, .13); chain(81, 7, .0766 * S * HS, braidRest, 0, -.2925, t, 1, .03); chain(88, 7, .0766 * S * HS, braidRest, 0, -.2925, t, 2.1, .03);
    a0.copy(dr).applyQuaternion(qa.copy(W[3]).invert()); const hx = clamp(-a0.z * .35 - Math.max(0, a0.y) * .3, -.6, .6) + .02 * Math.sin(t * 2.3), hz = clamp(a0.x * .35, -.5, .5) + .02 * Math.sin(t * 1.9 + 1), up = clamp(a0.y, 0, 1);
    eul(Lq[72], hx * .5, 0, hz * .4); eul(Lq[73], hx, 0, hz - .5 * up); eul(Lq[74], hx, 0, hz + .5 * up); eul(Lq[75], -hx * .5 + .5 * up, 0, hz * .6); eul(Lq[53], hx * .3, 0, 0); eul(Lq[54], hx * .3, 0, 0); a0.copy(dr).applyQuaternion(qa.copy(W[1]).invert()); for (const [i, s] of LOOSE) Lq[i].copy(bq[i]).premultiply(eul(qa, clamp(-a0.z * .6 - Math.max(0, a0.y) * 1.6, -1.8, .3) + .04 * Math.sin(t * 2.1 + s), 0, clamp(a0.x * .6, -.6, .6)));
    face(P, ex, ey, t);
    for (let i = 16; i < NB; i++) MW[i].compose(Lp[i], Lq[i], Ls[i]).premultiply(MW[par[i]]);
    if (P.hatFree) hatAt(P); else MW[HAT].copy(MW[3]);
    U.uHat.value = P.hat ? 1 : 0; U.uWet.value = P.wet; }
  function hatAt(P) { eul(qa, P.hatRot[0], P.hatRot[1], P.hatRot[2], 'YXZ'); MW[HAT].compose(set(a0, P.hatPos), qa, a1.set(S * HS, S * HS, S * HS)).multiply(ma.makeTranslation(0, -.17, .01)); }
  const LOOSE = [[77, 0], [78, 1.3]];
  /* the face: up to three of the seven mixed over her resting face, plus a blink that only touches the lids */
  const FB = Object.keys(D.exB[EX[0]]).map(Number).filter((b) => b !== 69 && b !== 71), EB = EX.map((e) => FB.map((b) => D.exB[e][b])), SHUT = EX.indexOf('strain'), LID = [58, 59, 60, 64, 65, 66], pick = [-1, -1, -1];
  function face(P, ex, ey, t) { let tot = 0; const w = U.uEw.value, id = U.uEx.value; for (let s = 0; s < 3; s++) { let b = -1, bw = .004; for (let e = 0; e < EX.length; e++) { const x = P.face[EX[e]] || 0; if (x > bw && e !== pick[0] && (s < 2 || e !== pick[1])) { bw = x; b = e; } } pick[s] = b; tot += b < 0 ? 0 : bw; } const nm = tot > 1 ? 1 / tot : 1;
    const g = (s) => (pick[s] < 0 ? 0 : P.face[EX[pick[s]]] * nm), w0 = g(0), w1 = g(1), w2 = g(2), bl = clamp(P.blink); w.set(w0, w1, w2, bl); id.set(Math.max(0, pick[0]), Math.max(0, pick[1]), Math.max(0, pick[2]), SHUT);
    for (let i = 0; i < FB.length; i++) { const b = FB[i], p = Lp[b].copy(bp[b]), q = Lq[b].copy(bq[b]), s = Ls[b].set(1, 1, 1); for (let k = 0; k < 3; k++) { const f = k ? k > 1 ? w2 : w1 : w0; if (f <= 0) continue; const x = EB[pick[k]][i], z = bq[b], sg = x[3] * z.x + x[4] * z.y + x[5] * z.z + x[6] * z.w < 0 ? -1 : 1; p.x += (x[0] - bp[b].x) * f; p.y += (x[1] - bp[b].y) * f; p.z += (x[2] - bp[b].z) * f; q.x += (x[3] * sg - z.x) * f; q.y += (x[4] * sg - z.y) * f; q.z += (x[5] * sg - z.z) * f; q.w += (x[6] * sg - z.w) * f; s.x += (x[7] - 1) * f; s.y += (x[8] - 1) * f; s.z += (x[9] - 1) * f; }
      if (bl > 0 && LID.includes(b)) { const x = EB[SHUT][i]; p.x += (x[0] - p.x) * bl; p.y += (x[1] - p.y) * bl; p.z += (x[2] - p.z) * bl; s.y += (x[8] - s.y) * bl; q.x += (x[3] - q.x) * bl; q.y += (x[4] - q.y) * bl; q.z += (x[5] - q.z) * bl; q.w += (x[6] - q.w) * bl; } q.normalize(); }
    Ls[58].setScalar(Math.max(.001, P.tear)); Ls[64].copy(Ls[58]); Ls[69].z = Ls[71].z = P.hat && !P.hatFree ? .35 : 1;
    Lq[52].multiply(qa.setFromAxisAngle(X1, P.jaw * .3));
    for (const b of EYE) { a0.set(ex * .016, -ey * .015, .0007 -.35 * (ex * ex + ey * ey) * .02).applyQuaternion(Lq[b]); Lp[b].add(a0); Lq[b].multiply(eul(qa, ey * .3, ex * .3, 0)); Lp[b + 1].z = .0016 + .0009 * Ls[b + 1].x; }
    const tw = Math.max(0, Math.sin(t * 1.3)) ** 24 * Math.sin(t * 31), bck = P.ears[0], sp = P.ears[1]; Lq[68].premultiply(eul(qa, -.55 * bck, 0, .45 * bck + sp * .3 + .12 * tw)); Lq[70].premultiply(eul(qa, -.55 * bck, 0, -.45 * bck - sp * .3)); }
  const EYE = [56, 62];

  /* the hat, knocked off: hatState() right after pose() gives where it is; hatFly(P, s, H, vel) puts it s seconds into its fall (vel in m/s, floor = where it lands) */
  const hatState = () => { a0.set(0, .17, -.01).applyMatrix4(MW[3]); E.setFromQuaternion(W[3], 'YXZ'); return { pos: a0.toArray(), rot: [E.x, E.y, E.z] }; };
  const hatFly = (P, s, H, vel, floor = -1e9) => { P.hat = 1; P.hatFree = 1; s = Math.max(0, s); const v = vel || [0, 1.6, 1], g = 5.5, y0 = H.pos[1], vy = c1(v, 1), end = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (y0 - floor - .03)))) / g, u = Math.min(s, end), k = floor > -1e8 ? ss(end * .55, end, u) : 0; P.hatPos[0] = H.pos[0] + c1(v, 0) * u; P.hatPos[1] = y0 + vy * u - g * u * u / 2; P.hatPos[2] = H.pos[2] + c1(v, 2) * u; P.hatRot[0] = H.rot[0] + (1 - Math.exp(-u * 3)) * .9 * (1 - k) - H.rot[0] * k; P.hatRot[1] = H.rot[1] + u * 5; P.hatRot[2] = (H.rot[2] + .5 * Math.sin(u * 6)) * (1 - k); return P; };
  const at = (o, i, x, y, z) => o.set(x, y, z).applyMatrix4(MW[i]);
  const handPos = (s, o) => (s === 'R' ? at(o, 6, .03, -.078, 0) : at(o, 9, -.03, -.078, 0)), headPos = (o) => at(o, 3, 0, .12, .02), chestPos = (o) => at(o, 1, 0, .28, 0), pelvisPos = (o) => at(o, 0, 0, 0, 0), anklePos = (s, o) => at(o, s === 'R' ? 12 : 15, 0, 0, 0);

  /* ================= poses. Each returns its own reused P. o.at = [x, y, z]: the ground under her for the standing ones, her pelvis for the rest; o.yaw = where she faces ================= */
  const POSES = (() => {
    const HIP = .861, ANK = .046, mk = {}, own = (n) => reset(mk[n] || (mk[n] = P0())), sin = Math.sin, cos = Math.cos, O = {}, at0 = [0, 0, 0];
    let bx = 0, by = 0, bz = 0, cy = 1, sy = 0;
    const base = (P, o, y0) => { const a = o.at || at0; bx = c1(a, 0); by = c1(a, 1); bz = c1(a, 2); if (!o.at && y0) by = y0; P.yaw = o.yaw || 0; cy = cos(P.yaw); sy = sin(P.yaw); };
    const loc = (a, x, y, z) => { a[0] = bx + x * cy + z * sy; a[1] = by + y; a[2] = bz - x * sy + z * cy; };                // her frame: left, up, forward
    const v3 = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; }, dir = (a, x, y, z) => { a[0] = x * cy + z * sy; a[1] = y; a[2] = -x * sy + z * cy; };
    const v4 = (a, x, y, z, w) => { a[0] = x; a[1] = y; a[2] = z; a[3] = w; };
    const blinks = (t, s = 0) => { let b = 0; for (let k = Math.floor(t / 2.3) - 1; k <= Math.floor(t / 2.3) + 1; k++) { const x = t - (k * 2.3 + 1.7 * hash(k + s * 9)); b = Math.max(b, x < 0 || x > .24 ? 0 : x < .08 ? ss(0, .08, x) : 1 - ss(.1, .24, x)); } return b; };
    /* a foot flat at ball b (her frame), heel peeled up by a: gives the ankle and toe pitch */
    const BALL = .115;
    const foot = (P, l, x, y, z, a, out) => { const c = cos(a), s = sin(a), rz = -BALL * c + ANK * s, ry = BALL * s + ANK * c; loc(l ? P.footL : P.footR, x, y + (a > 0 ? ry : ANK), z + (a > 0 ? BALL + rz : 0)); if (l) { P.fkL = 1; P.toeL = a; P.toeOutL = out; } else { P.fkR = 1; P.toeR = a; P.toeOutR = out; } };
    /* lower the hips until both legs reach, softly: gives the natural rise and fall over each step */
    const settle = (P, y) => { let m = y; for (let l = 0; l < 2; l++) { const f = l ? P.footL : P.footR, sg = l ? 1 : -1, hx = P.pos[0] + sg * .079 * cos(P.yaw), hz = P.pos[2] - sg * .079 * sin(P.yaw), d = Math.hypot(f[0] - hx, f[2] - hz), r = .98 * 2 * LG, q = f[1] + Math.sqrt(Math.max(.05, r * r - d * d)) + .036; const h = clamp(.5 + .5 * (m - q) / .13); m = lerp(m, q, h) - .13 * h * (1 - h); } P.pos[1] = m; };
    /* the lantern arm: held out to the side of the way she looks, the bail hanging from closed fingers */
    const holdLamp = (P, x, y, z) => { loc(P.handR, x, y, z); P.hkR = 1; v3(P.elbR, -.75, -.9, -.1); P.pkR = 1; dir(P.palmR, .35, -.8, -.45); dir(P.fingR, .25, -.35, .9); P.curlR = .95; };

    /* ---- a careful walk: feet are planted by distance, so nothing slides ---- */
    function walk(t, o = O) { const P = own('walk'); P.t = t; const A = o.from || at0, B = o.to || (walk.b || (walk.b = [0, 0, 1.7])), ax = c1(A, 0), ay = c1(A, 1), az = c1(A, 2), dx = c1(B, 0) - ax, dz = c1(B, 2) - az, dy = c1(B, 1) - ay, Ln = Math.hypot(dx, dz) || 1e-4, t0 = o.t0 || 0, t1 = o.t1 == null ? 3 : o.t1, st = o.stride || .46;
      P.yaw = o.yaw == null ? Math.atan2(dx, dz) : o.yaw; bx = ax; by = ay; bz = az; cy = dz / Ln; sy = dx / Ln; const n = Math.max(1, Math.round(Ln / st)), L = Ln / n, x = span(t0, t1, t), q = .12, X = x < q ? x * x / (2 * q) : x > 1 - q ? 1 - q - (1 - x) * (1 - x) / (2 * q) : x - q / 2, ph = X / (1 - q) * (n + 1);       // n landings, then the last foot closes
      const land = (k) => clamp(k, 0, n) * L, go = ss(0, 1.2, ph) * ss(n + 1, n - .2, ph), g2 = (z) => by + dy * clamp(z / Ln), W2 = .085;
      const k = Math.min(n, Math.floor(ph)), fr = ph - k; for (let f = 0; f < 2; f++) { const l = f === (o.lead === 'L' ? 0 : 1), sg = l ? 1 : -1; let zF, h = 0, a = 0; const offs = f ? -.05 : .05;                  // foot f swings during step k when k%2==f, from k-1 to k+1
        const swings = k % 2 === f; if (swings && ph < n + 1) { const z0 = land(k - 1), z1 = land(k + 1), s = span(.1, .9, fr), e = s * s * s * (s * (s * 6 - 15) + 10); zF = lerp(z0, z1, lerp(e, s, .25)); const am = clamp((z1 - z0) / L); h = (.035 + .05 * am) * Math.pow(sin(Math.PI * Math.pow(s, .85)), 1.4) * Math.min(1, am * 4); a = am * (.62 * ss(0, .1, fr) * (1 - ss(.1, .6, fr)) * 1 - .2 * ss(.5, .8, fr) * (1 - ss(.86, .99, fr))); a += .3 * am * (1 - ss(0, .12, fr)); }
        else { zF = land(k); a = .3 * ss(.72, 1, fr) * go * clamp((land(k + 2) - land(k)) / L); if (ph >= n + 1) { zF = Ln; a = 0; } }
        const yy = g2(zF); foot(P, l, sg * (W2 + .012), yy - by + h, zF + offs * clamp(ph) * (1 - ss(n, n + 1, ph) * .2), a, .14); }
      const kn = Math.round(ph), u = ph - kn, md = (i) => (land(i - 1) + land(i)) / 2, bzL = md(kn - 1) * .5 * (.5 - u) ** 2 + md(kn) * (.75 - u * u) + md(kn + 1) * .5 * (.5 + u) ** 2;      // the hips run a smooth curve through the middle of each pair of feet
     
      const sd = (k % 2 === (o.lead === 'L' ? 1 : 0) ? 1 : -1) , w = sin(Math.PI * clamp(fr)), sw = sd * w * go, br = sin(t * 1.9) * .5 + .5;                                    // which side carries her
      loc(P.pos, sw * .03, dy * bzL / Ln, bzL - .01); settle(P, by + dy * bzL / Ln + HIP - .02 * go); P.pitch = .05 + .03 * go; P.roll = -sw * .035; const tw = sin(Math.PI * (ph - .5)) * (o.lead === 'L' ? -1 : 1) * go; P.yaw += tw * .07; v3(P.spine, .10 + .02 * br, -tw * .13 - .06, sw * .045);
      bx += bzL * sy; by += dy * bzL / Ln; bz += bzL * cy; const bob = P.pos[1] - by - HIP; holdLamp(P, -.17 + .012 * wob(t * .7) + sw * .012, 1.15 + bob * .6 + .012 * wob(t * .8, 2), .43 + .012 * wob(t * .6, 4));
      v4(P.armL, .12 - tw * .22, .26, .2, .62 + .12 * tw); P.curlL = .38; P.splayL = .15; loc(P.look, .5 * wob(t * .5, 3), .9, 2.6); P.lookK = .85; P.neck[2] = .05 * wob(t * .5, 1); P.face.wary = .85; P.blink = blinks(t); P.ears[0] = .12 + .1 * wob(t * .8, 6); dir(P.drag, 0, 0, -.18 * go); return P; }

    /* ---- at the edge, bent over the lantern, looking down in ---- */
    function peer(t, o = O) { const P = own('peer'); P.t = t; base(P, o); const br = sin(t * 1.9), s = wob(t * .45);
      foot(P, true, .1, 0, .13, 0, .1); foot(P, false, -.105, 0, -.13, .12, .3); loc(P.pos, .012 + .012 * s, 0, -.07); settle(P, by + HIP - .055); P.pitch = .24; P.roll = .02 * s; v3(P.spine, .34 + .018 * br, -.14 + .06 * s, .03 + .03 * s);
      holdLamp(P, -.12 + .07 * wob(t * .55, 2), .93 + .03 * wob(t * .5, 8), .60 + .03 * wob(t * .5, 5)); loc(P.handL, .2, .66, .19); P.hkL = 1; v3(P.elbL, .9, .1, -.55); P.pkL = .85; dir(P.palmL, -.15, -.75, -.6); dir(P.fingL, -.5, -.72, .45); P.curlL = .3; P.splayL = .3;                       // the other hand braced on her thigh
      loc(P.look, .3 * wob(t * .6, 9), -.55, 1.15 + .15 * wob(t * .5, 3)); P.lookK = .92; P.neck[2] = -.07 + .05 * wob(t * .4, 7); P.face.wary = .9; P.blink = blinks(t, 2); P.ears[0] = -.12 + .08 * wob(t, 3); return P; }

    const A2 = (P, y) => P.look[1] - y;
    /* ---- something behind her: the eyes go first, then the head, then the shoulders and the lantern. o.up: a world point to look at ---- */
    function turn(t, f, o = O) { const P0_ = peer(t, o), Q = own('turnTo'); Q.t = t; base(Q, o); const br = sin(t * 2.6), sh = ss(.62, .85, f), Y = Q.yaw;
      foot(Q, true, .1, 0, .13, 0, .16); foot(Q, false, -.105, 0, -.13, .18, .1); loc(Q.pos, .03, 0, -.035); settle(Q, by + HIP - .03 - .03 * sh); Q.yaw = Y + .38; Q.pitch = .02 - .06 * sh; v3(Q.spine, .06 - .12 * sh + .02 * br, .58, .05);
      loc(Q.handR, -.22, 1.02 + .05 * sh, .40); Q.hkR = 1; v3(Q.elbR, -.8, -.8, -.2); Q.pkR = 1; dir(Q.palmR, .35, -.85, -.3); dir(Q.fingR, .25, -.3, .9); Q.curlR = 1; loc(Q.handL, .36, .98 + .22 * sh, .02 + .1 * sh); Q.hkL = 1; v3(Q.elbL, .7, -.8, -.3); Q.curlL = .3 - .2 * sh; Q.splayL = .3 + .7 * sh; Q.wristL[0] = -.3 * sh;
      if (o.up) set(a3, o.up).toArray(Q.look); else loc(Q.look, .75, 2.35, -1.3); Q.lookK = 1; Q.shrug = .15 + .5 * sh; Q.face.wary = .9 * (1 - sh); Q.face.shock = .95 * sh; Q.ears[0] = .35 - .5 * ss(0, .3, f) + .9 * sh; Q.ears[1] = .2 * sh;
      const P = own('turn'), R = mk.turnTo, bodyF = ease.io(span(.22, .8, f)), head = ss(.1, .58, f), eye = ss(0, .14, f), late = ease.io(span(.3, .95, f)); mix(P0_, R, bodyF, P); P.t = t; const ny = by + 1.32; let y0, y1, e0, e1, l0, l1; { const A = P0_.look, B = R.look; y0 = Math.atan2(A[0] - bx, A[2] - bz); y1 = y0 + wrapA(Math.atan2(B[0] - bx, B[2] - bz) - y0); l0 = Math.hypot(A[0] - bx, A[2] - bz); l1 = Math.hypot(B[0] - bx, B[2] - bz); e0 = Math.atan2(A[1] - ny, l0); e1 = Math.atan2(B[1] - ny, l1); }
      const ya = lerp(y0, y1, head), el = lerp(e0, e1, head), ln = lerp(Math.hypot(l0, A2(P0_, ny)), Math.hypot(l1, A2(R, ny)), head); v3(P.look, bx + sin(ya) * cos(el) * ln, ny + sin(el) * ln, bz + cos(ya) * cos(el) * ln);   // the gaze swings round her, not through her
     
      for (let i = 0; i < 3; i++) { P.handR[i] = lerp(P0_.handR[i], R.handR[i], late); P.neck[i] = 0; } P.lookK = 1; P.spine[1] = lerp(P0_.spine[1], R.spine[1], ease.io(span(.18, .78, f))) - .05 * sin(Math.PI * span(0, .3, f)); P.eyeK = 1 + .5 * eye * (1 - head); P.blink = Math.max(sin(Math.PI * span(.14, .4, f)) ** 2, 0); P.face.wary = R.face.wary; P.face.shock = R.face.shock; P.jaw = .25 * sh; dir(P.drag, -.5 * sin(Math.PI * bodyF), 0, 0); return P; }

    /* ---- staggering back from what she sees: right foot, then left, hips low, one arm up across her. o.go = metres back ---- */
    function recoil(t, f, o = O) { const P = own('recoil'); P.t = t; base(P, o); const go = o.go == null ? .5 : o.go, hit = spring(f * .9, 1.6, .42), s1 = span(.06, .42, f), s2 = span(.48, .9, f), e1 = ease.io(s1), e2 = ease.io(s2);
      foot(P, false, -.13 - .03 * e1, .07 * sin(Math.PI * s1), -.1 - (go + .03) * e1, .25 * sin(Math.PI * s1) + .16 * e1, .4); foot(P, true, .11 + .02 * e2, .055 * sin(Math.PI * s2), .12 - go * e2, .22 * sin(Math.PI * span(.4, .8, f)), .08);
      const bk_ = go * ease.io(span(.02, .95, f)), low = .09 * ss(0, .35, f) - .03 * ss(.6, 1, f); loc(P.pos, -.015 * sin(Math.PI * e2), 0, -.02 - bk_); settle(P, by + HIP - low); bz -= bk_ * cy; bx -= bk_ * sy;
      const sh = .012 * sin(t * 17) * ss(.2, .6, f); P.pitch = -.1 * hit; P.roll = .05 * sin(TAU * f * .9); v3(P.spine, -.2 * hit + .1 * ss(.5, 1, f), -.3 * hit, -.08 * hit);
      loc(P.handL, lerp(.3, .13, hit), lerp(1.0, 1.40, hit) + sh, lerp(.2, .36, hit)); P.hkL = 1; v3(P.elbL, .85, -.6, .3); P.pkL = ss(0, .3, f); dir(P.palmL, -.12, .16, 1); dir(P.fingL, -.45, .9, -.1); P.curlL = .12 + .15 * sin(t * 7) * .3; P.splayL = 1;
      const lag = spring(f * .9 - .06, 1.3, .3); loc(P.handR, lerp(-.2, -.5, lag), lerp(1.0, 1.0, lag) + .06 * sin(Math.PI * f), lerp(.36, .16, lag)); P.hkR = 1; v3(P.elbR, -.5, -.9, -.4); P.pkR = 1; dir(P.palmR, .1, -1, -.1); dir(P.fingR, -.6, -.2, .75); P.curlR = 1;
      if (o.look) set(a3, o.look).toArray(P.look); else loc(P.look, 0, 2.2, 1.6); P.lookK = 1; P.neck[2] = -.1 * hit; P.shrug = .8 * hit; P.face.shock = .7; P.face.terror = .3 * ss(.3, .8, f); P.jaw = .2 * hit; P.ears[0] = 1.05 * hit; P.ears[1] = .1; dir(P.drag, 0, .1, .55 * sin(Math.PI * clamp(f * 1.1))); return P; }

    /* ---- hauled off her feet by the waist. o.dir = the way she is pulled; o.from, o.to = her pelvis; f 0..1 ---- */
    function yanked(t, f, o = O) { const P = own('yanked'); P.t = t; const d = o.dir || (yanked.d || (yanked.d = [0, -.35, -1])); a0.set(c1(d, 0), c1(d, 1), c1(d, 2)).normalize(); const dx = a0.x, dy = a0.y, dz = a0.z, flat = Math.hypot(dx, dz); P.yaw = o.yaw == null ? (flat > .05 ? Math.atan2(-dx, -dz) : 0) : o.yaw; cy = cos(P.yaw); sy = sin(P.yaw);
      const snap = 1 - Math.exp(-f * 11), whip = spring(f, 2.1, .34), A = o.from || (yanked.a || (yanked.a = [0, HIP, 0])), B = o.to, g = B ? ease.in2(clamp(f)) : 0; for (let i = 0; i < 3; i++) P.pos[i] = B ? lerp(c1(A, i), c1(B, i), g) : c1(A, i); bx = P.pos[0]; by = P.pos[1]; bz = P.pos[2];
      const down = clamp(-dy); P.pitch = .14 * whip - .75 * down * ss(.1, .9, f); P.roll = .12 * sin(f * 5) * snap; v3(P.spine, .62 * whip - .1 * f, .16 * sin(f * 6.2), .1 * sin(f * 5 + 1));                // folded over what has her
      const X = (k) => -dx * k, Yy = (k) => -dy * k, Zz = (k) => -dz * k, lx = Math.max(0, f - .02) * 17, ln = 1 - Math.exp(-lx) * (1 + lx), k1 = .1 * sin(t * 13), k2 = .1 * sin(t * 13 + 2.2); v3(P.elbL, .7, -.7, .2); v3(P.elbR, -.7, -.7, .2); eul(qa, P.pitch, P.yaw, P.roll, 'YXZ'); eul(qb, P.spine[0], P.spine[1], P.spine[2]); qb.premultiply(qa); a1.set(0, .5 * S, 0).applyQuaternion(qb); a2.set(1, 0, 0).applyQuaternion(qb);
      for (const [H, sg, k, u] of [[P.handL, 1, k1, .1], [P.handR, -1, k2, .22]]) { H[0] = bx + a1.x + X(.47 * ln + .1) + a2.x * sg * (.15 + .08 * (1 - ln)); H[1] = by + a1.y + Yy(.47 * ln) + u * ln + k * .5; H[2] = bz + a1.z + Zz(.47 * ln + .1) + a2.z * sg * (.15 + .08 * (1 - ln)); } P.hkL = P.hkR = ss(0, .12, f); P.curlL = .12 + .1 * sin(t * 11); P.curlR = .12 + .1 * sin(t * 11 + 1.7); P.splayL = P.splayR = 1; P.wristL[0] = P.wristR[0] = -.3; v4(P.armL, .4, .5, 0, .7); v4(P.armR, .4, .5, 0, .7);
      v4(P.legL, 1.45 * ln + .18 * sin(t * 9), .12, 0, .30 + .3 * sin(t * 9 - 1)); v4(P.legR, 1.2 * ln + .18 * sin(t * 9 + 2.6), .16, 0, .42 + .3 * sin(t * 9 + 1.6)); P.toeL = P.toeR = .45;
      loc(P.look, 0, .55, 2); P.lookK = .9; P.neck[2] = .1 * sin(f * 7); P.face.shock = .35 + .3 * (1 - snap); P.face.terror = .5 * snap; P.jaw = .25; P.ears[0] = snap; P.shrug = .5 * whip; const q = 1.5 * ln * (o.speed == null ? 1 : o.speed); v3(P.drag, X(q), Yy(q) + .1, Zz(q)); return P; }

    /* ---- upright in the gullet, slim: forearms braced in front of her, palms to the wall, kicking slowly. o.r = wall radius, o.sq = squeeze 0..1 ---- */
    function gullet(t, o = O) { const P = own('gullet'); P.t = t; base(P, o, 0); const r = o.r || .25, sq = o.sq || 0, sl = wob(t * .55), br = sin(t * 3.1); loc(P.pos, .008 * sl, 0, -.035); P.pitch = .03 + .03 * wob(t * .5, 4); P.roll = .03 * wob(t * .5, 2); v3(P.spine, .02 + .02 * br - .04 * sq, .07 * wob(t * .6, 6), .045 * wob(t * .62, 3)); P.shrug = .75 + .35 * sq;
      for (let l = 0; l < 2; l++) { const sg = l ? 1 : -1, push = wob(t * .75, l * 3 + 1), an = .46 + .05 * push, y = .60 + .055 * push - .03 * sq + (l ? .035 : 0); loc(l ? P.handL : P.handR, sg * sin(an) * r, y, cos(an) * r); dir(l ? P.palmL : P.palmR, sg * sin(an), .05, cos(an)); dir(l ? P.fingL : P.fingR, -sg * .18, 1, -.05); v3(l ? P.elbL : P.elbR, sg * .12, -1, .10); if (l) { P.curlL = .05 + .06 * push; P.splayL = .9; P.pkL = P.hkL = 1; } else { P.curlR = .05 + .06 * push; P.splayR = .9; P.pkR = P.hkR = 1; } }
      const k = t * 2.5, a = .75 - .35 * sq; v4(P.legL, .15 + a * .2 * sin(k), -.015, 0, .3 + a * .3 * sin(k - 1.1)); v4(P.legR, .15 - a * .2 * sin(k), -.015, 0, .3 - a * .3 * sin(k - 1.1)); P.toeL = .55 + .15 * sin(k - 1.8); P.toeR = .55 - .15 * sin(k - 1.8);
      loc(P.look, .25 * wob(t * .5, 8), 2.6, 1.15); P.lookK = .95; P.neck[2] = .1 * wob(t * .5, 5); P.face.gasp = .55 - .3 * sq; P.face.strain = .75 * sq; P.face.terror = .4 * (1 - sq); P.jaw = .06 * br; P.blink = blinks(t, 5); P.ears[0] = .8 + .1 * sl; P.tail = -.3; P.wet = .8; v3(P.drag, 0, -.6, 0); P.hat = 0; return P; }

    /* ---- dropping: everything lags above her ---- */
    function fall(t, o = O) { const P = own('fall'); P.t = t; base(P, o, 0); const k = t * 5.2; loc(P.pos, 0, 0, 0); P.pitch = -.30 + .1 * sin(t * 1.9); P.roll = .1 * sin(t * 1.6 + 1); v3(P.spine, .14 + .08 * sin(t * 2.6), .14 * sin(t * 2.1), .08 * sin(t * 2.4 + 2));
      loc(P.handL, .30 + .07 * sin(k), 1.02 + .06 * cos(k), .10 + .10 * cos(k)); loc(P.handR, -.34 + .07 * sin(k * .9 + 2), .95 + .06 * cos(k * .9 + 2), .02 + .10 * cos(k * .9 + 2)); P.hkL = P.hkR = 1; v3(P.elbL, .9, -.2, -.35); v3(P.elbR, -.9, -.2, -.35); P.curlL = .15; P.curlR = .18; P.splayL = P.splayR = 1; P.shrug = .3; P.wristL[2] = .15; P.wristR[2] = .15; P.wristL[0] = P.wristR[0] = -.25;
      v4(P.legL, .85 + .28 * sin(k * .8), .16, 0, .85 + .3 * sin(k * .8 - 1)); v4(P.legR, .45 - .28 * sin(k * .8), .18, 0, 1.05 - .3 * sin(k * .8 - 1)); P.toeL = P.toeR = .5; loc(P.look, 0, 2.6, .9); P.lookK = .9; P.face.shock = .75; P.face.terror = .25; P.jaw = .2; P.ears[0] = -.25; P.ears[1] = .15; P.tail = 1; v3(P.drag, 0, 1.7, 0); P.hat = 0; P.wet = .8; return P; }

    /* ---- treading in the pool. o.at[1] = the water's level; she rides about chest deep ---- */
    function pool(t, o = O) { const P = own('pool'); P.t = t; base(P, o, 0); const k = t * 2.9, bob = .028 * sin(k * 2 - .8) * .6 + .02 * wob(t * .8), s = sin(k), c = cos(k); loc(P.pos, .02 * wob(t * .5), -.33 + bob, 0); P.pitch = .10 + .03 * sin(k * 2); P.roll = .05 * wob(t * .7, 1); v3(P.spine, -.05 + .03 * sin(k * 2 + 1), .1 * wob(t * .6, 3), .04 * wob(t * .7, 2));
      loc(P.handL, .47 + .07 * s, .02 - .035 * c + bob * .4, .22 + .10 * c); loc(P.handR, -.47 - .07 * s, .02 - .035 * c + bob * .4, .22 + .10 * c); P.hkL = P.hkR = 1; v3(P.elbL, .5, -.9, -.45); v3(P.elbR, -.5, -.9, -.45); P.pkL = P.pkR = .85; dir(P.palmL, .3 * s, -1, .1 * c); dir(P.palmR, -.3 * s, -1, .1 * c); dir(P.fingL, .75, .02, .65); dir(P.fingR, -.75, .02, .65); P.curlL = P.curlR = .1; P.splayL = P.splayR = .7;
      v4(P.legL, .55 + .32 * s, .2, 0, .75 + .4 * sin(k - 1.2)); v4(P.legR, .55 - .32 * s, .2, 0, .75 - .4 * sin(k - 1.2)); P.toeL = P.toeR = .5; loc(P.look, .4 * wob(t * .5, 4), 2.6, 1.5); P.lookK = .95; P.face.gasp = .6; P.face.wary = .3; P.jaw = .1 * sin(t * 3.3); P.blink = blinks(t, 7); P.ears[0] = .6; P.tail = -.2; P.wet = 1; P.hat = 0; v3(P.drag, 0, -.2, -.1); P.shrug = .35; return P; }
    return { walk, peer, turn, recoil, yanked, gullet, fall, pool }; })();

  /* ================= the lantern: origin at the top of its bail, where a hand holds it ================= */
  function makeLantern() { const V = [], NN = [], K = [], I = [], add = (g, k, m) => { if (m) g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, b = V.length / 3, ix = g.index; for (let i = 0; i < p.count; i++) { V.push(p.getX(i), p.getY(i), p.getZ(i)); NN.push(n.getX(i), n.getY(i), n.getZ(i)); K.push(k); } for (let i = 0; i < ix.count; i++) I.push(b + ix.getX(i)); };
    const lathe = (a, k, s = 28) => add(new THREE.LatheGeometry(a.map(([r, y]) => new THREE.Vector2(r, y)), s), k), T = (x, y, z) => new M4().makeTranslation(x, y, z);
    lathe([[.001, -.285], [.05, -.285], [.054, -.28], [.054, -.25], [.05, -.243], [.034, -.236], [.027, -.228], [.027, -.22], [.03, -.216], [.001, -.216]], 0);        // font and burner
    lathe([[.024, -.216], [.037, -.2], [.042, -.18], [.038, -.158], [.028, -.138]], 1);                                                                                      // globe
    lathe([[.001, -.21], [.009, -.203], [.0125, -.19], [.009, -.174], [.0035, -.158], [.001, -.15]], 2, 10);                                                                  // flame
    lathe([[.031, -.14], [.033, -.134], [.024, -.126], [.022, -.112], [.034, -.106], [.034, -.1], [.018, -.09], [.001, -.088]], 0);                                         // chimney cap
    const tube = (pts, r, s = 24) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), s, r, 6), 0);
    for (const s of [-1, 1]) tube([[s * .045, -.262, 0], [s * .062, -.24, 0], [s * .062, -.18, 0], [s * .058, -.125, 0], [s * .026, -.118, 0]], .0042);
    for (const y of [-.195, -.163]) add(new THREE.TorusGeometry(.045 - (y > -.18 ? .003 : 0), .0016, 5, 26), 0, T(0, y, 0).multiply(new M4().makeRotationX(Math.PI / 2)));
    tube([[-.06, -.13, 0], [-.056, -.07, 0], [-.032, -.016, 0], [0, -.002, 0], [.032, -.016, 0], [.056, -.07, 0], [.06, -.13, 0]], .0024, 30);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I);
    const u = { uGlow: { value: 1 } }, m = ENG.material({ uniforms: u, side: THREE.DoubleSide, vs: 'in float aK; void vert(out vec3 P,out vec3 N){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=normalize(mat3(modelMatrix)*normal);vA=vec4(position,aK);}',
      fs: `uniform float uGlow; void surf(inout Mat m){ float k=vA.w,nv=abs(dot(m.N,normalize(cameraPosition-vW))); if(k<.5){ float s=fbm(vA.xyz*60.); m.alb=mix(vec3(.30,.16,.045),vec3(.10,.05,.018),smoothstep(.45,.75,s)); m.rough=.3+.2*s; m.spec=.6; m.wet=.35; float d=length(vA.xyz-vec3(0.,-.18,0.)); m.emi=vec3(1.,.42,.12)*uGlow*.10*smoothstep(.09,.035,d); }
 else { float y=(vA.y+.185)/.03; float c=exp(-y*y*1.1)*pow(nv,1.6); m.alb=vec3(.02); m.rough=.1; m.spec=.2; m.wet=1.; m.emi=uGlow*(vec3(1.,.40,.10)*.55*(.35+.65*nv)+vec3(1.,.72,.34)*3.*c); if(k>1.5)m.emi=uGlow*vec3(6.,4.4,2.4); } }` });
    const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.userData.noShadow = true; return { mesh: me, u }; }
  const lantern = { get mesh() { return lamp && lamp.mesh; }, light: new V3(),
    /* place(hand, swing, glow): swing is a quaternion or [forward, side] angles of the bail; returns where its flame is (put the light there) */
    place(p, sw, glow = 1, yaw = 0) { const m = lamp.mesh; m.visible = !!p; if (!p) return; set(m.position, p); if (sw && sw.isQuaternion) m.quaternion.copy(sw); else eul(m.quaternion, sw ? sw[0] : 0, yaw, sw ? sw[1] : 0, 'XZY'); m.scale.setScalar(1); lamp.u.uGlow.value = glow; return lantern.light.set(0, -.18, 0).applyQuaternion(m.quaternion).add(m.position); } };
  const wrist = (s, o) => at(o, s === 'R' ? 5 : 8, 0, -.13, 0);
  const shoulderPos = (s, o) => (s === 'R' ? at(o, 4, .035, .055, 0) : at(o, 7, -.035, .055, 0));
  return { shoulderPos, wrist, on, nrm, gooAt, gooBone, gooOff, touch, hatState, hatFly, init, pose, mix, reset, make: P0, handPos, headPos, chestPos, pelvisPos, anklePos, lantern, group: grp, U, S, EX, get mesh() { return mesh; }, ...POSES };
})();
