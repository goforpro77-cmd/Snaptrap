/* ===== CLEARING: the moonlit glade and the plant in its middle. Static buffers, everything moves in vertex shaders. =====
   CLEARING.init(scene); CLEARING.update(t, { close, throat, moon, dust, breathe }); const shadow = CLEARING.mood(); ENG.render(scene, cam, shadow) */
const CLEARING = (() => {
  const group = new THREE.Group(), MD = new V3(-0.612, 0.150, -0.775).normalize(), LD = new V3(-0.74, 0.72, -0.12).normalize();
  const U = { uClose: { value: 0 }, uThroat: { value: 0 }, uMoon: { value: 1 }, uDust: { value: -1 }, uBr: { value: 1 }, uSil: { value: null } };
  const v3 = (v) => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`, st = { moon: 1 };
  /* the ground: dead flat under the petals and down her path, rolling mounds outside, a shallow bowl far out */
  const height = (x, z) => { const r = Math.hypot(x, z), path = z > 0 ? 1 - ss(1.1, 2.6, Math.abs(x)) * 1 : 0, m = ss(3.3, 6.5, r) * (1 - path * (1 - ss(10, 14, r)));
    return -0.03 + m * (0.13 + 0.13 * Math.sin(x * 0.9 + 1.3) * Math.cos(z * 0.8 - 0.4) + 0.05 * Math.sin(x * 2.3 + z * 1.7)) + 1.1 * ss(9, 22, r) * m; };

  const SKYF = `uniform float uMoon; const vec3 MD=${v3(MD)};
vec3 skyc(vec3 d){float g=max(dot(d,MD),0.); vec3 c=mix(vec3(.030,.092,.128),vec3(.008,.018,.062),pow(clamp((d.y+.04)/.62,0.,1.),.62)); return (c+vec3(.05,.13,.15)*pow(g,7.)+vec3(.13,.24,.24)*pow(g,70.))*uMoon;}
`;
  const add = (geo, mat, order, shadow) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order || 0; if (!shadow) m.userData.noShadow = true; m.matrixAutoUpdate = false; group.add(m); return m; };
  const F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), IF = (a, n) => new THREE.InstancedBufferAttribute(new Float32Array(a), n);
  /* a (cols x rows) sheet of vertices; f(u, v) -> attribute tuple */
  function sheet(nu, nv, f) { const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } return { p, ix }; }
  const inst = (attrs, ix, iattrs, n) => { const g = new THREE.InstancedBufferGeometry(); for (const k in attrs) g.setAttribute(k, attrs[k]); g.setIndex(ix); for (const k in iattrs) g.setAttribute(k, iattrs[k]); g.instanceCount = n; return g; };

  /* ---------- sky ---------- */
  function sky() { add(new THREE.SphereGeometry(48, 32, 20), ENG.material({ side: THREE.BackSide, shadow: false, uniforms: U, defines: { UNLIT: 1, NOFOG: 1 }, extra: { depthWrite: false },
    vs: 'void vert(out vec3 P,out vec3 N){P=position+cameraPosition;N=-normal;vA=vec4(position/48.,0.);}',
    fs: SKYF + `void surf(inout Mat m){vec3 d=normalize(vA.xyz); vec3 c=skyc(d); float g=dot(d,MD);
 vec2 q=d.xz/(d.y+.28); float a=texture(uFlesh,q*.11+vec2(uTime*.0012,0.)).r,b=texture(uFlesh,q*vec2(.31,.2)+vec2(uTime*.002,.3)).r; float cl=smoothstep(.55,1.25,a*.8+b*.55)*smoothstep(.02,.2,d.y);
 /* the moon: a disc with soft maria, a bright limb, a halo */
 vec3 X=normalize(cross(vec3(0,1,0),MD)),Y=cross(MD,X); vec2 w=vec2(dot(d,X),dot(d,Y))/.078; float r=length(w),disc=smoothstep(1.,.965,r)*step(0.,g);
 float mar=texture(uFlesh,w*.11+vec2(.37,.12),1.).r; vec3 mc=vec3(1.02,1.16,1.08)*(.50+.5*smoothstep(.25,.7,mar))*(.80+.2*sqrt(max(1.-r*r,0.)));
 vec2 s=vec2(atan(d.x,d.z)*34.,d.y*46.),si=floor(s); vec3 h=vec3(h31(vec3(si,1.)),h31(vec3(si,2.)),h31(vec3(si,3.))); float star=step(.86,h.x)*smoothstep(.12,.0,length(fract(s)-.2-.6*h.yz))*(.5+.5*sin(uTime*(1.+h.y*2.)+h.z*40.)*.4)*smoothstep(.1,.4,d.y);
 c+=star*(1.-cl)*vec3(.6,.8,.9)*h.y*uMoon; c=mix(c,(vec3(.030,.066,.092)+vec3(.24,.36,.36)*pow(max(g,0.),14.))*uMoon,cl*.62); m.emi=mix(c,mc*uMoon,disc*(1.-cl*.35)); }` }), -10); }

  /* ---------- painted parallax tree lines: one tiling silhouette texture on three cylinders ---------- */
  function silhouettes() {
    const W = 2048, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); let k = 1; const R = (a = 0, b = 1) => a + (b - a) * hash(k++);
    c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round';
    const wrap = (x, f) => { for (const o of [-W, 0, W]) { c.save(); c.translate(x + o, 0); f(); c.restore(); } };
    const leaf = (x, y, a, l, w) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.45, -w, l, w * 0.35); c.quadraticCurveTo(l * 0.45, w * 0.55, 0, 0); c.fill(); c.restore(); };
    const crown = (x, y, s, n) => { const q = []; for (let i = 0; i < n; i++) q.push([Math.PI * (1.12 - 1.24 * (i + R(0.1, 0.9)) / n), s * R(0.75, 1.15)]); for (const [a, l] of q) { c.lineWidth = 3; const ex = x + Math.cos(a) * l, ey = y - Math.sin(a) * l * 0.55; const N = 13; for (let j = 1; j <= N; j++) { const f = j / N, px = lerp(x, ex, f), py = lerp(y, ey, f) + f * f * l * 0.42, d = Math.cos(a) > 0 ? 1 : -1; leaf(px, py, d > 0 ? 1.15 - f * 0.5 : Math.PI - 1.15 + f * 0.5, l * 0.34 * Math.sin(Math.PI * (0.15 + 0.8 * f)), l * 0.035); leaf(px, py, d > 0 ? -0.35 + f * 0.7 : Math.PI + 0.35 - f * 0.7, l * 0.2 * Math.sin(Math.PI * (0.15 + 0.8 * f)), l * 0.03); }
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(lerp(x, ex, 0.5), lerp(y, ey, 0.5) + l * 0.04, ex, ey + l * 0.42); c.stroke(); } };
    const blob = (x, y, s) => { for (let i = 0; i < 26; i++) { const a = R(0, TAU), d = Math.sqrt(R()) * s; c.beginPath(); c.ellipse(x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d * 0.55, s * R(0.16, 0.34), s * R(0.1, 0.2), R(-0.5, 0.5), 0, TAU); c.fill(); } for (let i = 0; i < 26; i++) { const a = R(0, TAU); leaf(x + Math.cos(a) * s * 1.4, y + Math.sin(a) * s * 0.55, a + R(-0.5, 0.9), s * R(0.25, 0.5), s * 0.07); } };
    for (let i = 0; i < 15; i++) { const x = (i + R(0.1, 0.9)) * W / 15, h = R(0.42, 0.93) * H, palm = i % 3 !== 1, lean = R(-34, 34), kk = k; wrap(x, () => { k = kk; c.lineWidth = palm ? 8 : 17; c.beginPath(); c.moveTo(0, H); c.quadraticCurveTo(lean * 0.1, H - h * 0.5, lean, H - h * 0.97); c.stroke(); if (palm) crown(lean, H - h + 12, R(74, 118), 11); else { blob(lean, H - h + 34, R(56, 88)); blob(lean + R(-60, 60), H - h + 78, R(40, 60)); } }); }
    for (let i = 0; i < 70; i++) { const x = R(0, W), kk = k; wrap(x, () => { k = kk; const s = R(50, 130); for (let j = 0; j < 9; j++) leaf(0, H - R(0, 26), -Math.PI * R(0.08, 0.92), s * R(0.6, 1), s * 0.12); }); }
    c.fillRect(0, H - 34, W, 34); const tx = new THREE.CanvasTexture(cv); tx.wrapS = THREE.RepeatWrapping; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.anisotropy = 4; U.uSil.value = tx;
    const p = [], ix = []; [[30, 15, 3, 0], [23.5, 10.5, 3, 1], [17.5, 7.4, 2, 2]].forEach(([r, h, rep, l]) => { const b = p.length / 4, n = 48; for (let i = 0; i <= n; i++) for (const y of [0, 1]) p.push(i / n, y, l, r); for (let i = 0; i < n; i++) { const a = b + i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', F(p.filter((_, i) => i % 4 < 3), 3)); g.setAttribute('aR', F(p.filter((_, i) => i % 4 === 3), 1)); g.setIndex(ix);
    add(g, ENG.material({ side: THREE.DoubleSide, transparent: true, uniforms: U, defines: { UNLIT: 1, NOFOG: 1 },
      vs: `in float aR; const vec3 MD=${v3(MD)}; void vert(out vec3 P,out vec3 N){float l=position.z,h=l<.5?17.:l<1.5?11.5:7.6,a=position.x*6.28318; h*=1.-.60*smoothstep(.80,.985,dot(vec2(sin(a),cos(a)),normalize(MD.xz))); P=vec3(sin(a)*aR,position.y*h-.6+(2.-l)*.35,cos(a)*aR); N=vec3(0,1,0); vA=vec4(position.x*(l<1.5?3.:2.)+l*.37,position.y,l,0.);}`,
      fs: SKYF + `uniform sampler2D uSil; void surf(inout Mat m){vec2 u=vA.xy; u.x+=sin(uTime*.5+u.x*31.)*.0008*u.y; float a=texture(uSil,u).r*step(u.y,.995); vec3 d=normalize(vW-cameraPosition); float l=vA.z; vec3 fogc=skyc(normalize(vec3(d.x,.03,d.z)));
 float k=l<.5?.66:l<1.5?.43:.20; k=mix(1.,k,smoothstep(-.02,.42-.08*l,u.y)*.88+.12); m.emi=mix(vec3(.002,.010,.018)*uMoon,fogc,k); m.alpha=a; }` }), -5); }

  /* ---------- ground ---------- */
  function ground() { const rs = [1.19, 1.24, 1.32, 1.5, 1.8, 2.2, 2.6, 3, 3.4, 3.8, 4.3, 4.8, 5.4, 6, 6.7, 7.4, 8.2, 9, 10, 11.2, 12.6, 14.5, 17, 20, 25, 34], n = 96, p = [], ix = [];
    rs.forEach((r, j) => { for (let i = 0; i <= n; i++) { const a = i / n * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r; p.push(x, height(x, z) - (r < 1.4 ? (1.4 - r) * 0.45 : 0), z); if (j && i < n) { const b = j * (n + 1) + i, c = b - n - 1; ix.push(c, b, c + 1, c + 1, b, b + 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', F(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    add(g, ENG.material({ uniforms: U, vs: 'void vert(out vec3 P,out vec3 N){P=position;N=normal;}',
      fs: SKYF + `void surf(inout Mat m){vec2 p=vW.xz; float r=length(p); vec4 a=texture(uFlesh,p*.085),b=texture(uFlesh,p*.43+a.rg*.03); float path=(1.-smoothstep(.5,1.7,abs(p.x+a.r*.5-.25)))*smoothstep(2.,4.,p.y);
 float moss=smoothstep(.25,.75,a.r*.65+b.r*.45-path*.6-.5*smoothstep(2.6,1.3,r)); vec3 earth=mix(vec3(.050,.040,.034),vec3(.085,.070,.055),b.r); vec3 ms=mix(vec3(.026,.056,.034),vec3(.060,.105,.052),b.a*.7+.3*b.r);
 m.alb=mix(earth,ms,moss); float wet=smoothstep(3.2,1.25,r); m.alb*=mix(1.,.42,wet); m.alb=mix(m.alb,vec3(.05,.012,.014),smoothstep(1.7,1.2,r)*.8); m.wet=wet*.8; m.rough=.75-.3*wet;
 m.N=bumpN(m.N,p*.43,(texture(uFleshN,p*.43).xy*2.-1.)*(.7-.2*wet)); 
 /* the pool of moonlight: bright glade, dapple towards the trees */
 float pool=1.-smoothstep(4.2,9.5,length(p-vec2(-.3,.6))+a.r*2.2-1.); float dap=smoothstep(.45,.8,a.r)*.35; m.alb*=mix(.28+dap,1.35,pool); m.ao=mix(.6,1.,pool)*(1.-.35*b.g); m.sss=ms*moss*.22; }` }), 0); }

  /* ---------- the throat: a wet funnel in one lathe, iris folds that `throat` opens, two rows of teeth ---------- */
  function throat() { const s = sheet(80, 64, (u, v) => [u * TAU, v, 0]), t = [...s.p.keys()].filter((i) => i % 3 === 0).map(() => [0, 0, 0, 0]).flat();
    for (let row = 0; row < 2; row++) { const N = row ? 17 : 22; for (let i = 0; i < N; i++) { const a = (i + row * 0.5) / N * TAU, b = s.p.length / 3, sz = (row ? 0.17 : 0.24) * (0.75 + 0.5 * hash(i * 3 + row)); for (let j = 0; j <= 6; j++) for (let q = 0; q <= 6; q++) { s.p.push(a, row ? 0.40 : 0.165, 1); t.push(j / 6, q / 6 * TAU, sz, row); if (j && q) { const c = b + j * 7 + q; s.ix.push(c - 8, c - 7, c - 1, c - 1, c - 7, c); } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', F(s.p, 3)); g.setAttribute('aT', F(t, 4)); g.setIndex(s.ix);
    add(g, ENG.material({ side: THREE.DoubleSide, shadow: false, uniforms: U,
      vs: `in vec4 aT; uniform float uThroat,uBr; vec3 prof(float a,float d){ float r,y; float br=sin(uTime*1.3)*uBr; if(d<.13){float t=d/.13*3.14159;float k=1.+.10*sin(a*11.)+.05*sin(a*17.+1.);r=1.205+.115*cos(t);y=-.03+.105*k*sin(t)-.12*max(cos(t),0.);} else { float e=(d-.13)/.87; float rr=mix(.055,.62,uThroat); float q=smoothstep(0.,.72,e);
   r=mix(1.09,rr,pow(q,.72)); y=-.03-2.7*pow(e,.88); float env=smoothstep(.04,.16,e)*(1.-smoothstep(.62,.78,e)); float ph=e*30.+.9*sin(a*2.+e*5.)+uTime*.55; r-=(.055*pow(.5+.5*sin(ph),2.)+.02*sin(a*5.+e*9.))*env*(1.+.5*br); 
   float iris=smoothstep(.34,.66,e)*(1.-smoothstep(.78,.92,e)); float f=.5+.5*cos(a*9.+e*17.-uThroat*2.); r+=iris*(1.-uThroat*.75)*(f*f-.3)*.17*smoothstep(0.,.25,r); r=max(r,.02); r=mix(r,.75,smoothstep(.80,.93,e)); r*=1.-smoothstep(.96,1.,e); }
   return vec3(sin(a)*r,y,cos(a)*r);}
void vert(out vec3 P,out vec3 N){ float a=position.x,d=position.y; P=prof(a,d); vec3 da=prof(a+.02,d)-prof(a-.02,d),dd=prof(a,min(d+.004,1.))-prof(a,max(d-.004,0.)); N=normalize(cross(da,dd)+1e-7); vA=vec4(a/6.28318,d,0.,0.);
 if(position.z>.5){ vec3 I=-vec3(sin(a),0.,cos(a)),Tn=vec3(I.z,0.,-I.x); float h=aT.x,rd=.030*pow(1.-h,.75)*(1.+aT.z); float c=1.25*h+(aT.w>.5?-.35:.35); vec3 dir=I*cos(c)-vec3(0,1,0)*sin(c); vec3 nr=I*sin(c)+vec3(0,1,0)*cos(c); vec3 o=I*(sin(1.25*h)/1.25)-vec3(0,1,0)*(aT.w>.5?-.10:.25)*h; o=(I*h*.82-vec3(0,1,0)*h*h*.55+vec3(0,1,0)*h*.25)*aT.z; N=normalize(Tn*cos(aT.y)+nr*sin(aT.y)); P=P-I*.02+o*1.5+N*rd; vA.z=1.;vA.w=h; } }`,
      fs: `uniform float uMoon; void surf(inout Mat m){ float d=vA.y; if(vA.z>.5){ m.alb=mix(vec3(.26,.05,.04),vec3(.52,.47,.34),smoothstep(.0,.45,vA.w)); m.rough=.35; m.wet=.7; m.sss=vec3(.10,.07,.04); m.emi=vec3(.012,.002,.002); return; }
 vec2 u=vec2(vA.x*7.,d*4.2); vec4 f=texture(uFlesh,u); m.N=bumpN(m.N,u,(texture(uFleshN,u).xy*2.-1.)*.8); float deep=smoothstep(.12,.75,d); m.alb=mix(vec3(.20,.016,.022),vec3(.10,.006,.016),deep)*(.72+.5*f.r)*(1.-.45*f.g); m.alb=mix(m.alb,vec3(.10,.010,.05),f.b*.5);
 float lip=1.-smoothstep(.08,.17,d); m.alb=mix(m.alb,mix(vec3(.17,.030,.028),vec3(.075,.085,.035),smoothstep(.075,.01,d)),lip); m.wet=1.; m.rough=.38; m.sss=vec3(.24,.012,.012)*(1.-.5*deep); m.ao=mix(1.,.45,deep)*(1.-.3*f.g);
 float pitk=1.-smoothstep(.70,.86,d); m.alb*=pitk; m.sss*=pitk; m.wet*=pitk; m.ao*=mix(.1,1.,pitk); m.emi=vec3(.085,.006,.010)*smoothstep(.10,.55,d)*(1.-smoothstep(.70,.86,d))*(.55+.6*f.r); }` }), 0); }

  /* ---------- the petals: one instanced draw. A closed shell per petal plus its marginal spikes ---------- */
  const NP = 10;
  function petals() { const s = sheet(20, 28, (u, v) => [v, u * TAU, 0, 0]), NS = 9, m = 6, k = 4;
    for (const side of [-1, 1]) for (let i = 0; i < NS; i++) { const b = s.p.length / 4, si = 0.17 + 0.81 * (i + (side > 0 ? 0.5 : 0)) / NS; for (let j = 0; j <= m; j++) for (let q = 0; q <= k; q++) { s.p.push(si, q / k * TAU, side, j / m); if (j && q) { const c = b + j * (k + 1) + q; s.ix.push(c - k - 2, c - k - 1, c - 1, c - 1, c - k - 1, c); } } }
    const ip = []; for (let i = 0; i < NP; i++) ip.push(i / NP * TAU, i % 2, hash(i * 7 + 3), 0); const g = inst({ position: F(s.p.filter((_, i) => i % 4 < 3), 3), aH: F(s.p.filter((_, i) => i % 4 === 3), 1) }, s.ix, { iP: IF(ip, 4) }, NP);
    add(g, ENG.material({ side: THREE.DoubleSide, uniforms: U,
      vs: `in vec4 iP; in float aH; uniform float uClose,uBr; const float LEN=1.90;
float loc(float s){float d=(1.-iP.y)*.07+iP.z*.03,x=clamp(uClose*(1.62+d)-.62*s-d,0.,1.); x=mix(x,x*x*(3.-2.*x),.65); return x+max(uClose-1.,0.)*(.4+1.3*s*s);}
float th(float s){float c=loc(s); float o=.028*cos(s*3.14159)+.012*sin(iP.z*20.+s*4.)+.05*smoothstep(.8,1.,s); float q=mix(mix(.85,2.55,smoothstep(0.,.53,s)),2.12,smoothstep(.66,1.,s)); return mix(o,q,c)+sin(uTime*1.3-s*1.8+iP.z)*.014*uBr*(.3+c);}
float wd(float s){return mix(.40,.545,smoothstep(0.,.5,s))*sqrt(max(1.-pow(max((s-.5)/.5,0.),2.3),0.));}
vec3 shape(vec2 c,float t,float b,float x,float n){ float rho=max(c.x,.16)/max(b,.002),ph=x/rho,cs=cos(ph),sn=sin(ph); vec3 q=vec3(c.x-rho*(1.-cs),c.y,rho*sn); if(b<.004)q=vec3(c.x,c.y,x); return q+n*vec3(-sin(t)*cs,cos(t),-sin(t)*sn);}
void vert(out vec3 P,out vec3 N){ float s=position.x,len=LEN*(1.+.42*clamp(uClose,0.,1.2)); vec2 c=vec2(1.19,mix(-.002,-.045,clamp(uClose*1.5-.5,0.,1.))); float ds=s/12.; for(int i=0;i<12;i++){float t=th((float(i)+.5)*ds);c+=vec2(cos(t),sin(t))*ds*len;}
 float b=clamp(loc(s),0.,1.1),t=th(s),w=wd(s)*(1.+.24*b); float lim=max(c.x,.12)*.45; w=mix(w,min(w,lim),smoothstep(.3,.9,b)); float lay=(iP.y>.5?-.055:.045)*b*mix(1.,.45,s);
 if(position.z==0.){ 
  #define PT(aa) shape(c,t,b,cos(aa)*w,lay+sin(aa)*.040*(1.-.55*s)+(.045*(1.-b)+.02)*pow(abs(cos(aa)),3.)*smoothstep(0.,.3,s)-.085*b*(1.-cos(aa)*cos(aa))*sin(3.14159*min(s*.9+.08,1.)))
  float a=position.y; P=PT(a); vec3 da=PT(a+.05)-PT(a-.05); float e=.012,s2=min(s+e,1.),t2=th(s2); vec2 c2=c+vec2(cos(t),sin(t))*(s2-s)*len; float b2=clamp(loc(s2),0.,1.1),w2=wd(s2)*(1.+.24*b2); w2=mix(w2,min(w2,max(c2.x,.12)*.45),smoothstep(.3,.9,b2)); 
  vec3 Q=shape(c2,t2,b2,cos(a)*w2,lay+sin(a)*.040*(1.-.55*s2)+(.045*(1.-b2)+.02)*pow(abs(cos(a)),3.)*smoothstep(0.,.3,s2)-.085*b2*(1.-cos(a)*cos(a))*sin(3.14159*min(s2*.9+.08,1.))); vec3 dd=Q-P; N=cross(dd,da); 
  vec3 T=vec3(cos(t),sin(t),0.),Ni=vec3(-sin(t),cos(t),0.); if(dot(N,N)<1e-12)N=s>.5?T:Ni*sin(a); N=normalize(N); vA=vec4(s,cos(a),sin(a),0.);
 } else { float h=aH,sd=position.z,q=smoothstep(.62,1.,s),sz=(.42+.12*sin(s*3.14159)+.05*hash1(s*91.+sd+iP.z*9.))*mix(1.,.72,s); float out_=iP.y>.5?-1.:.4; 
  float lat=sz*(1.-.80*q*b)*(h-.18*h*h*b),along=sz*h*(.22+.95*q)*mix(.6,1.,b); vec2 c2=c+vec2(cos(t),sin(t))*along; float lift=mix(.03*h+.15*h*h,out_*(.045+.075*sin(h*2.6)),b); lift=mix(lift,mix(lift,-.10*h+.16*h*h,.8),q*b);
  vec3 A=shape(c2,t,b,sd*(w*.97+lat),lay+lift+.02*(1.-b)); float ph=sd*(w+lat)*b/max(c.x,.16); vec3 T=vec3(cos(t)*cos(ph),sin(t),cos(t)*sin(ph)),Ni=vec3(-sin(t)*cos(ph),cos(t),-sin(t)*sin(ph)); N=normalize(T*cos(position.y)+Ni*sin(position.y)); P=A+N*.042*pow(1.-h,.65)*mix(1.,.75,s); vA=vec4(s,sd,0.,1.+h); }
 float an=iP.x+.62*b*s*s,sa=sin(an),ca=cos(an); P=vec3(P.x*sa+P.z*ca,P.y,P.x*ca-P.z*sa); N=vec3(N.x*sa+N.z*ca,N.y,N.x*ca-N.z*sa); vB=vec4(iP.z,b,iP.y,w);
 #ifdef DEPTH_PASS
 if(position.z!=0.&&b<.25)P=vec3(0.,-60.,0.);   // open, the spines cast no shadow: it read as stripes across the ground
 #endif
 }`.replace('float loc(', 'float hash1(float n){return fract(sin(n)*43758.5);}\nfloat loc('),
      fs: `uniform float uMoon; void surf(inout Mat m){ float s=vA.x,v=vA.y,b=clamp(vB.y,0.,1.); 
 if(vA.w>.5){ float h=vA.w-1.; vec3 iv=mix(vec3(.46,.17,.10),vec3(.70,.66,.47),smoothstep(.0,.4,h)); m.alb=mix(iv*vec3(.30,.34,.26),iv,smoothstep(0.,.35,b)); m.rough=.32; m.wet=.5*b; m.sss=vec3(.16,.15,.08)*b; m.spec=.05; return; }
 float inner=smoothstep(-.12,.12,vA.z); vec2 u=vec2(v*vB.w*1.6+vB.x*3.,s*2.1); vec4 f=texture(uFlesh,u); vec3 nn=texture(uFleshN,u).xyz*2.-1.; float av=abs(v);
 /* ribs fan from the midrib */
 float rib=pow(.5+.5*cos((s*17.-av*4.2)*2.),6.)*smoothstep(1.,.5,av)*smoothstep(.02,.12,av),mid=exp(-v*v*90.);
 vec3 red=mix(vec3(.40,.030,.045),vec3(.20,.010,.035),smoothstep(.0,.9,s)*.6+.4*f.r); red=mix(red,vec3(.52,.10,.09),mid*.6+rib*.35); red=mix(red,vec3(.12,.008,.045),f.b*.55); red=mix(red,vec3(.36,.24,.10),smoothstep(.86,1.,av)*.7);
 vec3 dull=mix(vec3(.050,.045,.028),vec3(.060,.110,.040),smoothstep(.3,.7,f.r+.25*av)); dull=mix(dull,vec3(.17,.030,.034),.12+.40*rib+.4*mid); dull*=1.-.35*f.g;
 vec3 ic=mix(dull,red,smoothstep(.02,.40,b));
 vec3 gr=mix(vec3(.24,.34,.13),vec3(.56,.66,.30),smoothstep(.05,.75,s)*.65+.35*f.r); gr=mix(gr,vec3(.72,.78,.42),mid*.5+rib*.35); gr=mix(gr,vec3(.30,.060,.055),smoothstep(.55,1.,av)*.85*smoothstep(.05,.4,s)); gr=mix(gr,vec3(.22,.05,.06),smoothstep(.55,.9,f.a)*.35+.4*smoothstep(.16,.0,s)); gr*=1.-.35*f.g; gr=mix(gr,vec3(.10,.035,.04),smoothstep(.45,.95,f.b)*.45); gr*=mix(1.,.45+.55*smoothstep(.02,.42,s),b);
 m.alb=mix(gr,ic,inner); m.wet=mix(.28,smoothstep(.08,.45,b),inner); m.rough=mix(.5,mix(.85,.4,smoothstep(.05,.4,b)),inner); m.sss=mix(vec3(.085,.15,.04),vec3(.40,.05,.035)*smoothstep(.0,.5,b),inner); 
 m.N=bumpN(m.N,u,nn.xy*mix(.45,.75,inner)); m.ao=(1.-.3*f.g)*mix(1.,mix(1.,.45,b),inner)*mix(1.,.45,smoothstep(.22,.0,s)*b)*mix(1.,.55+.45*smoothstep(1.06,.75,av),(1.-vB.z)*b*0.+.35); 
 /* the inner layer sits in the outer petals' shade */
 m.ao*=mix(1.,.42+.58*smoothstep(.55,.12,av),(1.-vB.z)*b*(1.-inner)); m.alb*=mix(1.,.62+.38*smoothstep(.62,.15,av),(1.-vB.z)*b*(1.-inner)); }` }), 0, true); }

  /* ---------- foliage: broad leaves and fern fronds share one material ---------- */
  const LENS = [[4.6, 6.2, 0, 0.8], [-1, -1.6, 0, 2.2], [3.2, 4.6, 0, 0], [5.2, 1.6, 0, 0]];
  const clearOf = (x, z, d, y) => { if (Math.hypot(x, z) < 3.7 || (Math.abs(x) < 1.0 + d * 0.5 && z > 0 && z < 9.6)) return false; for (const [a, b, c, e] of LENS) { const dx = c - a, dz = e - b, l = Math.hypot(dx, dz), q = clamp(((x - a) * dx + (z - b) * dz) / (l * l)), r = Math.hypot(x - a - dx * q, z - b - dz * q); if (r < d + 0.25 + 1.5 * q * (1 - q) * 1.6) return false; } return true; };
  function foliage() {
    const mat = ENG.material({ defines: { SHEET: 1 }, side: THREE.DoubleSide, uniforms: U,
      vs: `in vec4 iP,iR; void vert(out vec3 P,out vec3 N){ float t=position.y,sw=sin(uTime*(.8+iR.w*.5)+iR.w*40.+iP.x*.5),p=iR.y+.025*sw,k=iR.z+.05*sw+1e-3; float e=p-k*t; vec2 c=vec2(sin(p)-sin(e),cos(e)-cos(p))/k; float yaw=iR.x+.03*sin(uTime*.6+iR.w*30.); 
 vec3 f=vec3(sin(yaw),0.,cos(yaw)),r=vec3(f.z,0.,-f.x),T=f*cos(e)+vec3(0,1,0)*sin(e),U_=-f*sin(e)+vec3(0,1,0)*cos(e); float x=position.x,z=position.z; P=iP.xyz+(f*c.x+vec3(0,1,0)*c.y+r*x+U_*z)*iP.w; N=normalize(U_+r*sign(x)*-.45*step(.002,abs(x))); vA=vec4(x,t,uv.x,uv.y); vB=vec4(iR.w,iP.y,0.,0.); }`,
      fs: SKYF + `void surf(inout Mat m){ float t=vA.y,fern=vA.w; float st=fern>.5?.5:pow(.5+.5*sin((t*5.-abs(vA.x)*9.)*11.),3.); float rib=exp(-pow(vA.z*9.,2.)); float r=length(vW.xz); float near=1.-smoothstep(5.,9.,r); 
 vec3 a=mix(vec3(.020,.075,.050),vec3(.060,.150,.062),vB.x*.7+.3*t); a=mix(a,vec3(.11,.21,.11),rib*.5*(1.-fern)); a*=1.-.28*st*(1.-fern); a*=mix(.55,1.,near); m.alb=a; m.rough=.42; m.spec=.05; m.sss=vec3(.05,.15,.06)*mix(.35,1.,near); m.ao=mix(.30,1.,smoothstep(0.,.55,t)); m.wet=.12; }` });
    /* blade: stalk then a wide keeled leaf */
    const B = []; let ix = []; const n = 10; for (let j = 0; j <= n; j++) { const t = j / n, w = t < 0.16 ? 0.012 : 0.19 * Math.pow(Math.sin(Math.PI * Math.pow((t - 0.16) / 0.84, 0.72)), 0.75) + 0.004; for (const q of [-1, -0.5, 0, 0.5, 1]) B.push([q * w, t, Math.abs(q) * w * (0.45 - 0.35 * Math.abs(q)) + (Math.abs(q) === 1 ? 0.012 * Math.sin(t * 26 + q) : 0), q, 0]); }
    for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const a = j * 5 + i; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
    const Fr = [], fx = []; const M = 17; for (let i = 0; i < M; i++) { const t = 0.12 + 0.87 * i / M, l = 0.30 * Math.pow(Math.sin(Math.PI * Math.pow((t + 0.06) / 1.08, 0.7)), 0.9), w = 0.030; for (const s of [-1, 1]) { const b = Fr.length; Fr.push([0, t - w * 0.5, 0, 0, 1], [s * l * 0.45, t + l * 0.13 - w * 0.95, 0.012, s * 0.5, 1], [s * l, t + l * 0.42, -l * 0.22, s, 1], [s * l * 0.42, t + l * 0.20 + w * 0.9, 0.012, s * 0.5, 1]); fx.push(b, b + 1, b + 3, b + 1, b + 2, b + 3); } }
    { const b = Fr.length; Fr.push([-0.009, 0, 0, 0, 1], [0.009, 0, 0, 0, 1], [-0.007, 0.5, 0, 0, 1], [0.007, 0.5, 0, 0, 1], [0, 1, 0, 0, 1]); fx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4); }
    const pack = (V, ix, P, R) => add(inst({ position: F(V.flatMap((v) => v.slice(0, 3)), 3), uv: F(V.flatMap((v) => v.slice(3)), 2) }, ix, { iP: IF(P, 4), iR: IF(R, 4) }, P.length / 4), mat, 0);
    const bp = [], br = [], fp = [], fr = []; let k = 500; const R = (a = 0, b = 1) => a + (b - a) * hash(k++);
    const broad = (x, y, z, s, nl) => { const y0 = R(0, TAU); for (let i = 0; i < nl; i++) { bp.push(x + R(-0.08, 0.08), y, z + R(-0.08, 0.08), s * R(0.7, 1.12)); br.push(y0 + i * 2.4 + R(-0.3, 0.3), R(0.85, 1.42), R(0.9, 1.9), R()); } };
    const fern = (x, y, z, s, nl) => { const y0 = R(0, TAU); for (let i = 0; i < nl; i++) { fp.push(x, y, z, s * R(0.75, 1.1)); fr.push(y0 + i / nl * TAU + R(-0.25, 0.25), R(0.75, 1.3), R(1.2, 2.1), R()); } };
    let c = 0; for (let i = 0; i < 400 && c < 46; i++) { const a = R(0, TAU), r = 4.6 + 6.6 * Math.pow(R(), 0.8), x = Math.sin(a) * r, z = Math.cos(a) * r, s = R(0.9, 1.5) * (r > 7 ? 1.45 : 0.85); if (!clearOf(x, z, s * 0.85)) continue; broad(x, height(x, z) - 0.05, z, s, 7); c++; }
    c = 0; for (let i = 0; i < 400 && c < 48; i++) { const a = R(0, TAU), r = 3.9 + 5 * R(), x = Math.sin(a) * r, z = Math.cos(a) * r, s = R(0.45, 0.8) * (r > 6 ? 1.5 : 1); if (!clearOf(x, z, s * 0.8)) continue; fern(x, height(x, z) - 0.03, z, s, 9); c++; }
    broad(4.3, 0, 3.7, 0.95, 7); fern(3.75, 0, 4.0, 0.8, 9); broad(1.95, 0, 5.75, 0.8, 6); fern(2.5, 0, 5.2, 0.6, 9);
    /* canopy: great drooping leaves round the top of the glade, frames every lens */
    for (let i = 0; i < 26; i++) { const a = (i + R(0.1, 0.9)) / 26 * TAU, r = R(8.2, 11.5), x = Math.sin(a) * r, z = Math.cos(a) * r, y = R(5.4, 8.2); if (a > 2.9 && a < 4.2) continue; for (let j = 0; j < 6; j++) { bp.push(x, y, z, R(2.2, 3.6)); br.push(a + Math.PI + R(-1.5, 1.5), R(0.0, 0.7), R(1.0, 1.9), R()); } }
    pack(B, ix, bp, br); pack(Fr, fx, fp, fr); }

  /* ---------- trunks with buttress roots, hanging vines ---------- */
  const TREES = [[-9.6, -2.6, 0.62], [-11.6, -7.6, 0.9], [2.6, -11.4, 0.62], [5.6, -14, 0.6], [6.8, -8.2, 0.85], [9.8, -2.5, 0.7], [10.6, 3.6, 0.9], [7.4, 9.6, 0.75], [2.9, 12.8, 0.6], [-3.4, 11.6, 0.8], [-7.6, 7.6, 0.68], [-10.4, 3.2, 0.85], [-14, -2.2, 0.8], [12.6, -9, 0.9]];
  function trees() { const s = sheet(25, 16, (u, v) => [u * TAU, Math.pow(v, 1.9), 0]), ip = TREES.flatMap(([x, z, r], i) => [x, z, r, hash(i * 3 + 11)]);
    add(inst({ position: F(s.p, 3) }, s.ix, { iP: IF(ip, 4) }, TREES.length), ENG.material({ uniforms: U, 
      vs: `in vec4 iP; vec3 tr(float a,float v){float y=v*26.; float sd=iP.w*20.; float fl=exp(-y*1.15); float n=4.+floor(iP.w*2.99); float rb=pow(.5+.5*cos(a*n+sd),2.5); float r=iP.z*(.62-.018*y+.55*fl*.55+rb*fl*2.1+.05*sin(a*7.+y*1.1+sd)+.35*smoothstep(8.,15.,y)); vec2 ln=vec2(sin(sd),cos(sd*1.7))*(.0065*min(y,14.)*y+.25*sin(y*.45+sd)*.6); return vec3(iP.x+sin(a)*r+ln.x,y-.35+.3*0.,iP.y+cos(a)*r+ln.y);}
void vert(out vec3 P,out vec3 N){float a=position.x,v=position.y;P=tr(a,v);N=normalize(cross(tr(a+.05,v)-tr(a-.05,v),tr(a,v+.01)-tr(a,v-.01)));vA=vec4(a/6.28318,v*15.,iP.w,0.);}`,
      fs: SKYF + `void surf(inout Mat m){ vec2 u=vec2(vA.x*3.,vA.y*.16+vA.z*3.); vec4 f=texture(uFlesh,u); m.N=bumpN(m.N,u,(texture(uFleshN,u).xy*2.-1.)*1.3); float ms=smoothstep(.35,.8,f.r+.35*m.N.y-.02*vA.y)*smoothstep(7.,.5,vA.y); m.alb=mix(vec3(.060,.062,.060),vec3(.032,.034,.040),f.r)*(1.-.5*f.g); m.alb=mix(m.alb,vec3(.045,.105,.045),ms); m.rough=.7; m.ao=.75; vec3 V=normalize(cameraPosition-vW); m.emi=vec3(.05,.12,.13)*uMoon*pow(1.-abs(dot(m.N,V)),3.)*.35; }` }), 0);
    const q = sheet(5, 18, (u, v) => [u * TAU, v, 0]), ia = [], ib = [], iv = []; let k = 900; const R = (a = 0, b = 1) => a + (b - a) * hash(k++), V = (A, B, sag, r) => { ia.push(...A); ib.push(...B); iv.push(sag, r, R(), 0); };
    for (let i = 0; i < 12; i++) { const a = TREES[i], b = TREES[(i + 1) % 12]; if (i === 8 || i === 1 || i === 3) continue; V([a[0], R(5, 7.5), a[1]], [b[0], R(5, 7.5), b[1]], R(1.0, 2.3), R(0.025, 0.05)); }
    for (let i = 0; i < 9; i++) { const a = R(0, TAU), r = R(7.5, 10), x = Math.sin(a) * r, z = Math.cos(a) * r, y = R(1.6, 4.2); if (!clearOf(x, z, 0.9) || (z < 0 && Math.abs(x) < 5.6)) continue; V([x, 24, z], [x + R(-0.3, 0.3), y, z + R(-0.3, 0.3)], 0, R(0.018, 0.04)); }
    add(inst({ position: F(q.p, 3) }, q.ix, { iA: IF(ia, 3), iB: IF(ib, 3), iV: IF(iv, 4) }, iv.length / 4), ENG.material({ side: THREE.DoubleSide, vs: `in vec3 iA,iB; in vec4 iV; vec3 cn(float t){vec3 p=mix(iA,iB,t);p.y-=iV.x*4.*t*(1.-t); float w=iV.x>0.?t*(1.-t)*4.:t*t; p.xz+=vec2(sin(uTime*.7+iV.z*30.),cos(uTime*.53+iV.z*17.))*.09*w+.07*vec2(sin(t*9.+iV.z*20.),cos(t*7.+iV.z*9.)); return p;}
void vert(out vec3 P,out vec3 N){float t=position.y;vec3 c=cn(t),T=normalize(cn(t+.02)-cn(t-.02)),A=normalize(cross(T,vec3(.31,.2,.93))),B=cross(T,A);N=A*cos(position.x)+B*sin(position.x);P=c+N*iV.y*(1.+.35*sin(t*40.+iV.z*9.));}`, fs: 'void surf(inout Mat m){m.alb=vec3(.035,.055,.032);m.rough=.6;}' }), 0); }

  /* ---------- the ruin: a carved face whose mouth is the gate, stepped tiers behind it ---------- */
  function ruin() { const P = [], ix = [], UVq = []; const M = new THREE.Matrix4().makeRotationY(0.30).setPosition(-2.4, -0.1, -15.2), v = new V3(); let k = 40; const R = (a, b) => a + (b - a) * hash(k++);
    const box = (x, y, z, w, h, d, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz)).setPosition(x, y + h / 2, z)); const b = P.length / 3, p = g.attributes.position.array; for (let i = 0; i < p.length; i++) P.push(p[i]); for (let i = 0; i < p.length / 3; i++) UVq.push(0); for (const i of g.index.array) ix.push(b + i); };
    const W2 = 3.7, HH = 7.4, n = 74, b0 = 0, el = (u, v, cx, cy, a, b) => Math.hypot((u - cx) / a, (v - cy) / b), sm = (a, b, x) => ss(a, b, x);
    const rel = (u, v) => { const au = Math.abs(u); let z = 0.55 * (1 - Math.pow(au, 3)); const mw = 0.40, mh = 0.33, md = el(u, v, 0, 0.02, mw, mh), e = el(au, v, 0.44, 0.625, 0.235, 0.085);
      z += 0.42 * sm(1.42, 1.18, md) - 0.42 * sm(1.18, 1.0, md) * 0; if (md < 1.06) z = lerp(z, -2.4, sm(1.06, 0.98, md));                                    // lips, then the gate
      const tth = Math.abs(((u * 6.2 + 100) % 1) - 0.5) * 2, tl = 0.085 * (1 - 0.55 * au / mw); if (md < 1.0 && v > Math.sqrt(Math.max(0, 1 - (u / mw) ** 2)) * mh + 0.02 - tl * (1 - tth) * 1.9) z = 0.42;                         // stone teeth
      z += 0.62 * sm(0.20, 0.05, au) * sm(0.40, 0.45, v) * sm(0.72, 0.5, v) + 0.24 * sm(0.24, 0.12, Math.hypot(au - 0.14, (v - 0.455) * 1.6) * 1.4); // nose
      z -= 0.62 * sm(1.0, 0.8, e); z += 0.42 * sm(0.62, 0.32, el(au, v, 0.42, 0.622, 0.13, 0.075) * 0.62);                                                    // sockets, stone eyes
      const br = 0.735 + 0.10 * (au - 0.3); z += 0.55 * sm(0.055, 0.03, Math.abs(v - br)) * sm(0.86, 0.78, au); z += 0.25 * sm(0.3, 0.1, Math.hypot(au - 0.66, v - 0.42));   // brow, cheek
      if (v > 0.83) z += 0.30 + 0.16 * (Math.abs(((u * 4.5 + 100) % 1) - 0.5) < 0.33 ? 1 : 0) * (v < 0.95 ? 1 : 0); return z; };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, q = j / n, z = rel(u, q); P.push(u * W2, q * HH, z + 0.4); UVq.push(z); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = b0 + j * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const nf = P.length / 3; box(0, 7.4, -0.6, 6.0, 0.7, 2.6); box(-0.5, 8.1, -0.8, 4.2, 0.9, 2.2); box(-0.9, 9.0, -0.9, 2.2, 1.0, 1.7, 0, 0.03); for (const s of [-1, 1]) { box(s * 4.15, 0, 0.1, 0.95, s < 0 ? 6.4 : 5.0, 1.6); box(s * 4.15, s < 0 ? 6.4 : 5.0, 0.1, 1.35, 0.45, 2.0, 0, s * 0.02); box(s * 5.6, 0, -0.9, 2.1, s < 0 ? 4.6 : 3.3, 2.4); box(s * 7.6, 0, -1.2, 2.2, s < 0 ? 2.8 : 1.9, 2.4); box(s * 3.75, 0, 2.5, 0.8, s < 0 ? 2.6 : 1.3, 0.8, 0.2, s * 0.04); }
    box(0, 0, 2.2, 5.2, 0.28, 2.8); box(0, 0, 3.6, 4.2, 0.14, 1.6); for (let i = 0; i < 7; i++) box(R(-6, 7), -0.15, R(3, 6), R(0.6, 1.3), R(0.4, 0.8), R(0.6, 1.1), R(0, 3), R(-0.2, 0.2));
    const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', F(P, 3)); g0.setIndex(ix); const loc = F(P, 3); g0.setAttribute('aL', loc); g0.setAttribute('aD', F(UVq, 1)); g0.computeVertexNormals(); g0.applyMatrix4(M);
    add(g0, ENG.material({ uniforms: U, vs: 'in vec3 aL; in float aD; void vert(out vec3 P,out vec3 N){P=position;N=normal;vA=vec4(aL,aD);}',
      fs: SKYF + `void surf(inout Mat m){ vec3 p=vA.xyz; vec4 f=texture(uFlesh,vec2(p.x+p.z*.7,p.y)*.13); float row=floor(p.y/.62); vec2 b=vec2(fract((p.x+p.z)/1.25+.5*mod(row,2.)),fract(p.y/.62)); float jt=min(smoothstep(0.,.028,min(b.x,1.-b.x)),smoothstep(0.,.055,min(b.y,1.-b.y))); float hh=h31(vec3(floor((p.x+p.z)/1.25+.5*mod(row,2.)),row,3.));
 vec3 a=mix(vec3(.13,.15,.15),vec3(.22,.24,.22),f.r*.7+.3*hh)*(1.-.3*f.g); float ms=smoothstep(.35,.85,f.r*.8+m.N.y*.55+.12*f.b); a=mix(a,vec3(.05,.12,.06),ms*.75); a*=mix(.55,1.,jt); m.alb=a; m.rough=.85; float dp=smoothstep(-.9,.2,vA.w); m.ao=mix(.12,1.,dp)*mix(.7,1.,jt);
 /* a painted side light so the carving reads through the mist with the moon behind it */
 float k=max(dot(m.N,normalize(vec3(-.75,.62,.42))),0.);k=k*k*1.7+.09; m.emi=a*vec3(.34,.60,.66)*k*m.ao*uMoon; }` }), 0); }

  /* ---------- mist sheets and moon shafts: one draw ---------- */
  function veil() { const s = sheet(2, 8, (u, v) => [u * 2 - 1, v, 0]), ip = [], iq = []; const M = (x, y, z, w, h, k) => { ip.push(x, y, z, 0); iq.push(w, h, k, hash(ip.length)); }, S = (x, z, w, k) => { ip.push(x, 0, z, 1); iq.push(w, 11, k, hash(ip.length)); };
    M(-6.5, -0.4, -9.5, 11, 3.6, 0.42); M(3, -0.4, -9, 10, 3.0, 0.36); M(-7.5, -0.3, -2.5, 7, 2.1, 0.26); M(-4.5, -0.3, 10.5, 9, 4.0, 0.75); M(4.5, -0.3, 12, 10, 4.6, 0.8); M(0, -0.3, 14, 9, 3.6, 0.7); M(-1.5, -0.25, -5.2, 7, 1.5, 0.24); M(9, -0.3, 0, 8, 2.2, 0.26);
    S(-0.2, 0.3, 1.15, 0.34); S(-2.6, -1.6, 0.7, 0.26); S(1.9, -2.6, 0.55, 0.24); S(-4.3, 2.4, 0.8, 0.22); S(-3.6, -5.5, 1.1, 0.24); S(3.6, 4.4, 0.6, 0.12);
    add(inst({ position: F(s.p, 3) }, s.ix, { iP: IF(ip, 4), iQ: IF(iq, 4) }, ip.length / 4), ENG.material({ side: THREE.DoubleSide, transparent: true, additive: true, uniforms: U, defines: { UNLIT: 1, NOFOG: 1 },
      vs: `in vec4 iP,iQ; void vert(out vec3 P,out vec3 N){ vec3 a=iP.xyz; float x=position.x,y=position.y; if(iP.w<.5){vec3 f=cameraPosition-a;f.y=0.;f=normalize(f);vec3 r=vec3(f.z,0.,-f.x);P=a+r*x*iQ.x+vec3(0,y*iQ.y,0.);} else {vec3 ax=normalize(${v3(LD)}*vec3(1.,1.15,1.)),V=normalize(cameraPosition-(a+ax*3.)),r=normalize(cross(ax,V));P=a+ax*(y*iQ.y-.3)+r*x*iQ.x*(.55+.75*(1.-y));} N=vec3(0,1,0);vA=vec4(x,y,iP.w,iQ.w);vB=vec4(iQ.z,a);}`,
      fs: SKYF + `void surf(inout Mat m){ float x=vA.x,y=vA.y,e=1.-x*x; e*=e; float d=length(cameraPosition-vW); vec3 c; float a; if(vA.z<.5){ float n=texture(uFlesh,vec2(x*.32+vA.w*3.+uTime*.006,y*.22+vA.w)).r*.6+texture(uFlesh,vec2(x*.7-uTime*.009,y*.5+vA.w*2.)).r*.4; a=e*smoothstep(0.,.18,y)*pow(1.-y,1.4)*(.25+1.1*n)*1.7; c=skyc(normalize(vec3(vW.x-cameraPosition.x,.4,vW.z-cameraPosition.z)))*1.0; }
 else { float n=texture(uFlesh,vec2(x*.22+vA.w*5.+uTime*.004,vA.w*3.+y*.03)).r; a=e*(.35+.8*n)*smoothstep(0.,.12,y)*smoothstep(1.,.45,y)*(.85+.15*sin(uTime*.4+vA.w*40.)); c=vec3(.10,.19,.20)*uMoon; }
 m.emi=c*a*vB.x*(vA.z<.5?smoothstep(4.5,8.5,d):smoothstep(2.6,6.,d)); m.alpha=1.; }` }), 2); }

  /* ---------- fireflies and spores ---------- */
  function flies() { const N = 110, a = [], b = []; for (let i = 0; i < N; i++) { const r = 1.2 + 9 * Math.sqrt(hash(i + 0.3)), t = hash(i + 7.7) * TAU; a.push(Math.sin(t) * r, 0.25 + 3.2 * Math.pow(hash(i + 3.1), 1.6), Math.cos(t) * r, hash(i + 9.9)); b.push(i < 34 ? 1 : 0, hash(i + 5.5), 0, 0); }
    add(inst({ position: F([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3) }, [0, 1, 2, 0, 2, 3], { iP: IF(a, 4), iQ: IF(b, 4) }, N), ENG.material({ side: THREE.DoubleSide, transparent: true, additive: true, uniforms: U, defines: { UNLIT: 1, NOFOG: 1 },
      vs: `in vec4 iP,iQ; void vert(out vec3 P,out vec3 N){ float s=iP.w*60.,t=uTime; vec3 c=iP.xyz+vec3(sin(t*.31+s)*.6+sin(t*.73+s*2.)*.2,sin(t*.43+s*1.7)*.22+.1*sin(t*.9+s),cos(t*.27+s*.6)*.6); float d=length(cameraPosition-c); vec3 f=normalize(cameraPosition-c),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r); float z=iQ.x>.5?.06:.014+.012*iQ.y; z=max(z,d*.0016); P=c+(r*position.x+u*position.y)*z; N=f; float bl=pow(.5+.5*sin(t*(.9+iQ.y)+s*3.),3.); vA=vec4(position.xy,iQ.x,iQ.x>.5?.12+bl:.35); vB.x=smoothstep(.5,1.6,d);}`,
      fs: `uniform float uMoon; void surf(inout Mat m){ float r=length(vA.xy); float g=vA.z>.5?exp(-r*r*7.)*.35+smoothstep(.26,.08,r)*2.2:exp(-r*r*4.); g*=smoothstep(1.,.7,r); m.emi=(vA.z>.5?vec3(.55,1.05,.42):vec3(.20,.32,.33))*g*vA.w*vB.x; m.alpha=1.; }` }), 4); }

  /* ---------- fallen leaves: lie on petals and ground, are thrown by the closing petals ---------- */
  function litter() { const N = 300, a = [], b = []; for (let i = 0; i < N; i++) { const on = i < 130, r = on ? 1.45 + 1.5 * hash(i + 0.17) : 3.1 + 5.5 * Math.pow(hash(i + 0.17), 1.5), t = hash(i + 4.4) * TAU, x = Math.sin(t) * r, z = Math.cos(t) * r; a.push(x, on ? 0.06 + 0.02 * hash(i + 2.2)   : height(x, z) + 0.02, z, on ? 1 : 0); b.push(hash(i + 8.1), hash(i + 1.9), hash(i + 6.6), 0.055 + 0.075 * hash(i + 3.3)); }
    const V = [], ix = []; for (let j = 0; j <= 4; j++) { const t = j / 4, w = [0.02, 0.36, 0.42, 0.26, 0][j]; for (const s of [-1, 0, 1]) V.push(s * w, t * 2 - 1, Math.abs(s) * 0.16 + 0.35 * (t - 0.5) ** 2); if (j) for (let i = 0; i < 2; i++) { const c = j * 3 + i; ix.push(c - 3, c - 2, c, c, c - 2, c + 1); } }
    add(inst({ position: F(V, 3) }, ix, { iP: IF(a, 4), iQ: IF(b, 4) }, N), ENG.material({ defines: { SHEET: 1 }, side: THREE.DoubleSide, uniforms: U,
      vs: `in vec4 iP,iQ; uniform float uClose,uDust; void vert(out vec3 P,out vec3 N){ vec3 c=iP.xyz; float r=length(c.xz),y0=c.y; vec2 d=c.xz/r; float spin=0.,cl=clamp(uClose,0.,1.); 
 if(iP.w>.5){ float R1=1.75+.6*iQ.x,Y1=.7+1.7*iQ.y; float k=smoothstep(.04+.1*iQ.z,.9,cl); vec3 up=vec3(d*mix(r,R1,k),mix(y0,Y1,k*k)); if(uDust>=0.){ float t=uDust,vy=.8+2.2*iQ.z,g=3.2+2.*iQ.x; float tl=(vy+sqrt(vy*vy+2.*g*(Y1-.02)))/g; t=min(t,tl); float R2=3.3+2.8*iQ.y*iQ.z+.9*iQ.x; float q=1.-pow(1.-t/tl,2.2); up=vec3(d*mix(R1,R2,q),max(Y1+vy*t-.5*g*t*t,.02)); k=1.-q; spin=sign(iQ.z-.5)*6.2832*q; up.z+=.2*q*smoothstep(3.3,6.5,R2); up.xy+=vec2(d.y,-d.x)*.25*sin(t*4.+iQ.x*20.)*(1.-t/tl)*t; } c=up.xzy; spin+=k*(2.+5.*(iQ.z-.5)); }
 else if(uDust>=0.){ float t=uDust-(r-1.6)/9.,k=t>0.?exp(-t*2.6)*(1.-exp(-t*14.)):0.; c.y+=k*(.5+.5*iQ.x)*2.2/(.4*r); c.xz+=d*(1.-exp(-max(t,0.)*3.))*.8/(.35*r); spin=(1.-exp(-max(t,0.)*2.))*4.*iQ.y; }
 mat3 M=rotY(iQ.x*6.283)*rotX(1.45+.35*(iQ.y-.5)+spin)*rotZ(spin*.6); vec3 l=position*iQ.w; P=c+M*l; N=M*normalize(vec3(-sign(position.x)*.4,0.,1.)); vA=vec4(iQ.xyz,position.x); }`,
      fs: 'void surf(inout Mat m){ m.alb=mix(mix(vec3(.10,.070,.035),vec3(.055,.085,.035),step(.5,vA.x)),vec3(.16,.13,.06),vA.y*vA.y*.8); m.rough=.6; m.sss=m.alb*.4; }' }), 0); }

  /* ---------- the slam: a rolling ring of dust ---------- */
  let dustM; function dust() { const N = 72, a = []; for (let i = 0; i < N; i++) a.push((i + hash(i) * 0.8) / N * TAU, hash(i + 2.5), hash(i + 5.1), i % 3);
    dustM = add(inst({ position: F([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3) }, [0, 1, 2, 0, 2, 3], { iP: IF(a, 4) }, N), ENG.material({ side: THREE.DoubleSide, transparent: true, uniforms: U, defines: { UNLIT: 1, NOFOG: 1 },
      vs: `in vec4 iP; uniform float uDust; void vert(out vec3 P,out vec3 N){ float t=max(uDust,0.),L=iP.w; float e=1.-exp(-t*(2.6-.5*L)); float r=1.5+e*(4.6-1.35*L+.9*iP.y),z=(.16+.75*e*(.6+.6*iP.z)); vec3 c=vec3(sin(iP.x)*r,z*.42+.35*e*L*iP.y+.1*t,cos(iP.x)*r); vec3 f=normalize(cameraPosition-c),R=normalize(cross(vec3(0,1,0),f)),u_=cross(f,R); float ro=iP.y*6.28+t*.5*(iP.z-.5),cr=cos(ro),sr=sin(ro); vec2 q=mat2(cr,sr,-sr,cr)*position.xy; P=c+R*q.x*z*1.25+u_*q.y*z*.8; N=f; 
 vA=vec4(position.xy,iP.y,iP.z); vB=vec4((1.-smoothstep(.35,2.7+.2*iP.z,t))*smoothstep(0.,.06,t),dot(normalize(c),${v3(LD)}),q.y,length(cameraPosition-c)); }`,
      fs: `uniform float uMoon; void surf(inout Mat m){ float r=dot(vA.xy,vA.xy); float n=texture(uFlesh,vA.xy*.16+vA.zw*3.).r; float a=smoothstep(1.,.05,r+(n-.4)*.7*sqrt(r)); m.alpha=a*vB.x*.46*smoothstep(1.2,3.6,vB.w); m.emi=mix(vec3(.030,.055,.065),vec3(.21,.30,.29),clamp(.35+.45*vB.z+.25*vB.y+.35*n,0.,1.))*uMoon; }` }), 3); dustM.visible = false; }

  function init(scene) { sky(); silhouettes(); ground(); throat(); petals(); foliage(); trees(); ruin(); veil(); flies(); litter(); dust(); scene.add(group); }
  function update(t, o) { ENG.U.uTime.value = t; U.uClose.value = o.close || 0; U.uThroat.value = clamp(o.throat || 0, 0, 1.2); st.moon = U.uMoon.value = o.moon == null ? 1 : o.moon; U.uDust.value = o.dust == null ? -1 : o.dust; U.uBr.value = o.breathe == null ? 1 : o.breathe; dustM.visible = U.uDust.value >= 0 && U.uDust.value < 3; }
  const Mo = { sky: 0x7fb4cc, gnd: 0x2a4a48, ks: 0, kg: 0, fog: new THREE.Color(), fogD: 0.030, rim: 0xa8dce8, rimK: 0, rimP: 3.2, exposure: 1.25, bloom: 0.5 }, FOG = new THREE.Color(0x224658), Lm = { pos: LD, dir: 1, color: 0xc4e6f4, k: 0 }, SH = { at: new V3(0, 0.7, 0.4), from: LD, r: 4.6 };
  function mood() { const k = st.moon; Mo.ks = 0.235 * k; Mo.kg = 0.20 * k; Mo.rimK = 0.62 * k; Mo.fog.copy(FOG).multiplyScalar(Math.pow(k, 1 / 2.2)); Lm.k = 4.2 * k; ENG.mood(Mo); ENG.light(0, Lm); return SH; }
  return { group, init, update, mood, height, moonDir: MD, lightDir: LD };
})();
