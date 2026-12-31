/* ===== GUT: throat, gullet, ring, stomach: ONE static mesh and one draw call (plus the pool). The wall is a radius r(s, angle) worked out in the
   vertex shader: a clean open tube, squeeze waves that pinch it shut, one muscular ring, then the chamber. The near half is simply not built, and the
   cut edge is a real surface with the wall's layers in it, so the section never needs a clip plane, a cap or a stencil.
   House rule (from the review notes): the wall never balloons and never hovers round her. What closes on her is always a BAND of muscle: it touches
   her, folds round the front of her, and moves on. bodyR() is her outline by height, so a band stops at her and shuts where she is not. ===== */
const GUT = (() => {
  const Y0 = -4, S_RING = 7.0, S_TOP = 1.75, S_END = 10.9, NW = 4; let mesh, pool, group;
  const U = { uWv: { value: Array.from({ length: NW }, () => new THREE.Vector4(-9, 0.3, 0, 0)) }, uRing: { value: 0 }, uHerS: { value: new THREE.Vector4(-9, 0, 0, 0) }, uCut: { value: 1 }, uShiv: { value: 0 }, uLevel: { value: 9.40 }, uSpl: { value: new THREE.Vector4(0, 0, -1, 0) }, uDark: { value: 0 }, uClose: { value: 0 }, uFold: { value: 0.95 }, uTop: { value: new THREE.Vector4(1, 0, 0, 0.03) } };
  /* the tube's middle line, the same in JS and GLSL */
  const axX = (s) => 0.42 * Math.sin(s * 0.95 + 0.4) * ss(0.2, 1.8, s) * (1 - ss(5.2, 6.7, s)), axis = (s, o) => o.set(axX(s), Y0 - s, 0), lean = (s) => Math.atan2(axX(s + 0.05) - axX(s - 0.05), 0.1);
  const chamR = (s) => { const q = clamp((s - 7.12) / (S_END - 7.12)); return 1.62 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(q, 0.82))), 0.62); };
  const G = `uniform vec4 uWv[${NW}]; uniform vec4 uHerS; uniform float uRing,uCut,uShiv,uClose,uFold; uniform vec4 uTop;
float axX(float s){return .42*sin(s*.95+.4)*smoothstep(.2,1.8,s)*(1.-smoothstep(5.2,6.7,s));}
float chamR(float s){float q=clamp((s-7.12)/${(S_END - 7.12).toFixed(3)},0.,1.);return 1.62*pow(max(0.,sin(3.14159*pow(q,.82))),.62);}
/* her outline: half-width at s, arms in. uHerS: x her hips' depth, y scale */
float bodyR(float s){ float h=uHerS.x-s; float a=(h-.44)/.29,b=(h+.03)/.25,c=(h+.52)/.46,d=(h-.80)/.19; a*=a;b*=b;c*=c;d*=d; return uHerS.y*max(max(.232*exp(-a*a),.192*exp(-b*b)),max(.128*exp(-c*c),.128*exp(-d*d))); }
/* a ring's grip: the flesh is carried along with her, then lets go. Metres down, by height */
float top_(float s){float d=(s-${S_TOP.toFixed(2)})/.15;return exp(-d*d);}
float drag(float s){float a=(s-${S_TOP.toFixed(2)})/.24,b=(s-7.)/.26;return uTop.y*exp(-a*a)+uTop.z*exp(-b*b);}
/* x inner radius, y how squeezed 0..1 */
vec2 rad(float s,float a){ float c=0.; for(int i=0;i<${NW};i++){float d=(s-uWv[i].x)/uWv[i].y; d*=d>0.?1.05:.8; c=max(c,uWv[i].z*exp(-d*d*d*d*.25-d*d*.75));}
 float R=.262+.34*smoothstep(1.55,.25,s)+.012*sin(s*2.1+1.)+.012*sin(s*7.+uTime*1.1); float fold=cos(a*7.+1.2*sin(s*1.3)+.4*sin(s*3.7)); float r=R+.010*fold+.011*sin(s*31.+.6*fold)*(1.-c);
 float bd=bodyR(s+drag(s)); float shut=max(.035+.02*fold,bd*(1.+.30*smoothstep(1.2,1.5,uFold))+.006*fold); r=mix(r,shut,c);
 float d=(s-${S_RING.toFixed(2)})/.17; float g=exp(-d*d); float open=mix(max(uTop.w,bd*.96),.262,uRing); float rr=open*(1.+.10*(1.-uRing)*fold)+.006*sin(uTime*9.+a*3.)*uShiv; r=mix(r,min(r,rr),smoothstep(.0,.75,g)); float g2=top_(s),op2=mix(max(uTop.w,bd*.96),R*.92,uTop.x)*(1.+.09*(1.-uTop.x)*fold)+.005*sin(uTime*8.+a*3.)*uShiv; r=mix(r,min(r,op2),smoothstep(.0,.75,g2));
 float ch=smoothstep(7.02,7.24,s); float cr=chamR(s); float ru=.055*sin(a*9.+3.*sin(s*2.2)+s*2.)*smoothstep(.2,.9,cr)+.035*sin(s*9.+2.*sin(a*3.)+uTime*.7); cr*=1.-uClose*.42*smoothstep(7.1,8.2,s)*(1.-.5*smoothstep(9.4,10.6,s)); r=mix(r,max(cr+ru*min(1.,cr*2.),.0),ch); return vec2(r,max(max(c,g2*(1.-uTop.x)),g*(1.-uRing)*(1.-ch))); }
`;
  function init(scene) { group = new THREE.Group(); scene.add(group);
    /* grid: along s (denser at the ring), across k: inner arc, then the two cut faces */
    const nA = 72, nC = 7, S = []; for (let s = 0; s < S_END; ) { S.push(s); s += s > 6.5 && s < 7.6 ? 0.016 : s > 7.5 ? 0.034 : 0.026; } S.push(S_END); const P = [], I = [], w = nA + 1;
    for (const s of S) for (let k = 0; k <= nA; k++) P.push(s, k / nA * 2 - 1, 0); const o1 = P.length / 3; for (const sd of [-1, 1]) for (const s of S) for (let k = 0; k <= nC; k++) P.push(s, sd, 1 + k / nC);
    for (let j = 0; j < S.length - 1; j++) { for (let k = 0; k < nA; k++) { const v = j * w + k; I.push(v, v + 1, v + w, v + 1, v + w + 1, v + w); } for (let q = 0; q < 2; q++) for (let k = 0; k < nC; k++) { const v = o1 + q * S.length * (nC + 1) + j * (nC + 1) + k; I.push(v, v + 1, v + nC + 1, v + 1, v + nC + 2, v + nC + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    mesh = new THREE.Mesh(g, ENG.material({ uniforms: U, side: THREE.DoubleSide, vs: G + `
/* how far round her front the squeezed flesh folds: the open edge of the cut swings past the half */
float wrap(float s){ return uCut*min(uFold,1.60)*smoothstep(.15,.95,rad(s,1.57).y)*smoothstep(.05,.10,bodyR(s))*(1.-smoothstep(7.1,7.25,s)); }
vec3 at(float s,float a){ float r=rad(s,a).x; return vec3(axX(s)+sin(a)*r,${Y0.toFixed(1)}-s-drag(s),-cos(a)*r); }
void vert(out vec3 P,out vec3 N){ float s=position.x,wr=wrap(s),a=position.y*(mix(3.14159,1.5708,uCut)+wr); vec2 q=rad(s,a); vA=vec4(s,a,q.x,q.y);
 if(position.z<.5){ P=at(s,a); float e=.012; vec3 ds=at(s+e,a)-at(max(s-e,0.),a),da=at(s,a+e*2.)-at(s,a-e*2.); N=normalize(cross(ds,da)); if(dot(N,vec3(axX(s),P.y,0.)-P)<0.)N=-N; vB=vec4(0.); }
 else { float w=position.z-1.; float ch=smoothstep(6.95,7.5,s); float ringT=max(exp(-pow((s-7.)/.26,2.)),exp(-pow((s-${S_TOP.toFixed(2)})/.24,2.))); float th=mix(.20,.24,ch)+.16*ringT; float Rr=mix(.335+.34*smoothstep(1.55,.25,s),chamR(s),ch); float outR=max(q.x+.09,Rr+th-.38*(Rr-q.x)*(1.-ch)*(1.-ringT)); if(ch>.5)outR=q.x+th;
  if(uCut<.5){P=vec3(0.,99.,0.);N=vec3(0,1,0);return;} float sg=sign(position.y),xi=sin(abs(a))*q.x,zi=-cos(a)*q.x,k=min(1.,wr*1.4); float lx=mix(xi,outR,w),lz=mix(zi,0.,w*w)+.055*k*sin(3.14159*min(1.,w*1.25)); float dx=outR-xi,dz=-2.*w*zi+.055*k*3.93*cos(3.14159*min(1.,w*1.25)); P=vec3(axX(s)+sg*lx,${Y0.toFixed(1)}-s-drag(s)*(1.-.7*w),lz); N=normalize(vec3(sg*((w-.5)*.6*dx-dz),0.,dx)+vec3(1e-5)); vB=vec4(1.,w,outR-q.x,ringT); } }`,
      fs: `uniform float uDark,uLevel;
void surf(inout Mat m){ float s=vA.x,a=vA.y,sq=vA.w;
 if(vB.x>.5){ float w=vB.y,T=vB.z; vec2 uv=vec2(s*.55,w*T*.9); vec4 f=texture(uFlesh,uv),f2=texture(uFlesh,vec2(s*.12+.3,w*T*5.)); vec4 n=texture(uFleshN,uv);
  float d=w*T+(f.r-.5)*.012; vec3 muc=s2l(vec3(.80,.30,.29)),sub=s2l(vec3(.60,.27,.24)),mus=s2l(vec3(.40,.055,.065)),fas=s2l(vec3(.62,.42,.34));
  float bands=.5+.5*sin(s*75.+3.*f.r+w*2.); vec3 c=mix(muc,sub,smoothstep(.010,.020,d)); vec3 mm=mus*(.62+.55*bands)*(.75+.5*f2.r); c=mix(c,mm,smoothstep(.034,.046,d)); float d2=T-w*T; c=mix(c,fas,smoothstep(.020,.012,d2)); c*=1.-.35*f.g*step(.03,d); c=mix(c,c*1.5+vec3(.03,.0,.0),sq*.5);
  m.N=normalize(m.N+vec3(0.,cos(s*75.+3.*f.r)*.10*smoothstep(.034,.05,d),0.)); m.N=bumpN(m.N,uv,(n.xy*2.-1.)*.5); m.alb=c; m.rough=.4; m.wet=.55; m.sss=c*.35; m.ao=mix(.75,1.,smoothstep(0.,.03,d2)); }
 else { float ch=smoothstep(7.05,7.5,s); vec2 uv=vec2(s*mix(.75,.42,ch),a/6.2832*mix(2.,4.,ch)); uv.x*=1.; vec4 f=texture(uFlesh,uv),n=texture(uFleshN,uv); m.N=bumpN(m.N,uv,(n.xy*2.-1.)*mix(.7,.34,ch));
  vec3 c=mix(s2l(vec3(.58,.115,.13)),s2l(vec3(.36,.05,.10)),smoothstep(.2,.8,f.r)); c=mix(c,s2l(vec3(.60,.34,.22)),smoothstep(.65,1.,f.r)*.25); c*=1.-.5*f.g; c=mix(c,s2l(vec3(.30,.07,.19)),f.b*.6); c=mix(c,c*1.35+vec3(.02,.004,.004),sq*(1.-ch));
  float rg=max(exp(-pow((s-7.)/.13,2.)),exp(-pow((s-${S_TOP.toFixed(2)})/.12,2.))); c=mix(c,s2l(vec3(.74,.25,.25)),rg*.6); float wetl=smoothstep(uLevel-.35,uLevel,s)*ch; c=mix(c,c*vec3(.8,.62,.35),wetl*.6);
  m.alb=c*(1.-.75*uDark*smoothstep(1.,6.,s))*mix(1.,.62,ch); m.rough=mix(.36,.5,ch); m.wet=mix(1.,.6,ch); m.sss=c*mix(1.2,.8,ch)+vec3(.02,.001,.001); m.ao=(1.-.45*f.g)*mix(1.,.72,ch*.6)*smoothstep(-.01,.12,vA.z)*smoothstep(-.4,.5,s); } }` })); mesh.frustumCulled = false; group.add(mesh);
    /* the pool: its top, and its cut front like an aquarium. position: x across -1..1, y depth into the picture 0..1 (top) or down 0..1 (front), z which */
    const Q = [], J = [], nx = 80, ny = 26; for (const f of [0, 1]) { const b = Q.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) Q.push(i / nx * 2 - 1, j / ny, f); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = b + j * (nx + 1) + i; J.push(v, v + 1, v + nx + 1, v + 1, v + nx + 2, v + nx + 1); } }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g2.setIndex(J);
    pool = new THREE.Mesh(g2, ENG.material({ uniforms: U, transparent: true, side: THREE.DoubleSide, shadow: false, vs: G + `uniform float uLevel; uniform vec4 uSpl;
float wave(vec2 p){ float d=length(p-uSpl.xy),t=uSpl.z; float w=.010*sin(p.x*5.+uTime*1.7)+.007*sin(p.y*7.-uTime*1.3+p.x*3.); if(t>0.){ float k=exp(-t*1.3); float am=.25+.75*uSpl.w; w+=am*(.13*k*sin(d*9.-t*13.)*exp(-pow((d-t*1.25)*1.6,2.))-.20*exp(-d*d*14.)*exp(-t*5.)+.16*exp(-d*d*20.)*sin(min(t*4.2,3.14159))); } return w; }
void vert(out vec3 P,out vec3 N){ float R0=max(.02,rad(uLevel,position.x*1.5708).x-.0); float x=position.x*.995; if(position.z<.5){ float zz=mix(1.-2.*position.y,-position.y,uCut)*sqrt(max(0.,1.-x*x)); vec2 p=vec2(x,zz)*R0; float w=wave(p),e=.02; P=vec3(p.x,${Y0.toFixed(1)}-uLevel+w,p.y); N=normalize(vec3(-(wave(p+vec2(e,0.))-w)/e,1.,-(wave(p+vec2(0.,e))-w)/e)); vA=vec4(0.,p,w); vB=vec4(length(vec2(x,zz))); }
 else { if(uCut<.5){P=vec3(0.,99.,0.);N=vec3(0,0,1);return;} float s=mix(uLevel,${(S_END - 0.03).toFixed(3)},position.y); float Rr=rad(s,sign(position.x)*1.5708).x; float px=x*Rr; float w=wave(vec2(px,0.))*(1.-position.y); P=vec3(px,${Y0.toFixed(1)}-s+w,.0); N=vec3(0,0,1); vA=vec4(1.,px,s,position.y); vB=vec4(abs(x)); } }`,
      fs: `uniform vec4 uSpl; void surf(inout Mat m){ vec3 amb=s2l(vec3(.60,.40,.09)),deep=s2l(vec3(.17,.10,.02));
 if(vA.x<.5){ vec4 f=texture(uFlesh,vA.yz*.6+vec2(uTime*.012,0.)); vec4 n=texture(uFleshN,vA.yz*.5+uTime*.02); m.N=normalize(m.N+vec3(n.x-.5,0.,n.y-.5)*.35); float foam=smoothstep(.62,.95,f.a+.4*f.r)*.6+smoothstep(.86,1.,vB.x)*.5; float d=length(vA.yz-uSpl.xy); if(uSpl.z>0.)foam+=.9*exp(-uSpl.z*1.1)*smoothstep(.35,.0,abs(d-uSpl.z*1.0)-.08)*f.r*1.6; foam=clamp(foam,0.,1.); m.alb=mix(mix(deep,amb,.35),s2l(vec3(.78,.70,.46)),foam*.6); m.rough=.12; m.wet=1.; m.spec=.05; m.sss=amb*.7; m.emi=amb*.05; m.alpha=.86; }
 else { float d=vA.w; float ca=texture(uFlesh,vec2(vA.y*.5+uTime*.03,vA.z*.5-uTime*.05)).r; vec3 c=mix(amb,deep,smoothstep(0.,.9,d)); float edge=smoothstep(.035,.0,d*1.); c=mix(c,s2l(vec3(.9,.72,.35)),edge*.7); float bub=smoothstep(.80,.92,texture(uFlesh,vec2(vA.y*1.4,vA.z*1.4+uTime*.22)).a)*smoothstep(.0,.2,d); m.alb=c+bub*.12; m.emi=c*(.16+.16*ca)+bub*amb*.12; m.rough=.3; m.wet=.35; m.sss=c; m.alpha=mix(.50,.80,smoothstep(0.,.9,d))+edge*.2; } }` })); pool.frustumCulled = false; pool.renderOrder = 5; group.add(pool);
    drops(); }
  /* splash: ballistic drops, pure in the time since she hit */
  let spl; function drops() { const g = new THREE.InstancedBufferGeometry().copy(new THREE.IcosahedronGeometry(1, 1)), n = 150; g.deleteAttribute('uv'); g.setAttribute('aS', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => hash(i * 1.7 + 3)), 4)); g.instanceCount = n;
    spl = new THREE.Mesh(g, ENG.material({ uniforms: U, vs: `in vec4 aS; uniform vec4 uSpl; uniform float uLevel; void vert(out vec3 P,out vec3 N){ float t=uSpl.z-aS.w*.10; float a=aS.x*3.14159+3.14159; float vk=.45+.55*uSpl.w,vh=mix(.25,1.25,aS.y)*vk,vy=mix(1.6,4.3,aS.z*aS.z)*(1.2-.5*aS.y)*vk; vec3 c=vec3(uSpl.x+cos(a)*(.12+vh*t),${Y0.toFixed(1)}-uLevel+vy*t-4.9*t*t,uSpl.y+sin(a)*(.1+vh*t)*.8); vec3 v=normalize(vec3(cos(a)*vh,vy-9.8*t,sin(a)*vh)); float r=mix(.010,.046,pow(aS.w,3.))*uSpl.w*step(0.,t)*step(${Y0.toFixed(1)}-uLevel-.03,c.y); P=c+position*r+v*dot(position,v)*r*.9; N=normalize(position); }`, fs: 'void surf(inout Mat m){m.alb=s2l(vec3(.5,.34,.08));m.sss=s2l(vec3(.8,.55,.15));m.wet=1.;m.rough=.1;m.emi=s2l(vec3(.4,.27,.06))*.12;}' })); spl.frustumCulled = false; group.add(spl); }
  /* set({ waves:[[s, width, strength]..], ring 0..1, shiver, cut, dark, splash: seconds since (or -1), splashX, close }) */
  function set(o) { for (let i = 0; i < NW; i++) { const w = o.waves && o.waves[i]; if (w) U.uWv.value[i].set(w[0], w[1], w[2], 0); else U.uWv.value[i].z = 0; } U.uRing.value = o.ring || 0; U.uShiv.value = o.shiver || 0; U.uCut.value = o.cut === false ? 0 : 1; U.uDark.value = o.dark || 0; U.uClose.value = o.close || 0; const t = o.splash == null ? -1 : o.splash; U.uSpl.value.set(o.splashX || 0, o.splashZ || 0, t, o.dropK == null ? 1 : o.dropK); U.uHerS.value.set(o.her == null ? -9 : o.her, o.her == null ? 0 : o.herK || 1, 0, 0); U.uFold.value = o.fold || 0.95; U.uTop.value.set(o.top == null ? 1 : o.top, o.dragTop || 0, o.dragRing || 0, o.least || 0.03); pool.visible = o.pool !== false; spl.visible = t > 0 && t < 1.6; }
  return { init, set, U, axis, axX, lean, chamR, Y0, S_RING, S_TOP, S_END, get level() { return U.uLevel.value; }, get group() { return group; } };
})();
