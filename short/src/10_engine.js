/* ===== ENG: the whole renderer. One lit shader, one shadow map, baked flesh maps, HDR + bloom.
   Nothing in the film rewrites a mesh: every surface is a static buffer bent in its vertex shader. ===== */
const TAU = Math.PI * 2, V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), lerp = (a, b, f) => a + (b - a) * f;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };              // smoothstep
const ease = { in2: (x) => x * x, in3: (x) => x * x * x, out3: (x) => 1 - (1 - x) ** 3, out5: (x) => 1 - (1 - x) ** 5,
  io: (x) => x * x * x * (x * (x * 6 - 15) + 10), back: (x) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2 };
const span = (a, b, x) => clamp((x - a) / (b - a));                                                    // 0..1 across [a, b]
const spring = (t, f = 3, z = 0.3) => (t <= 0 ? 0 : 1 - Math.exp(-z * f * TAU * t) * Math.cos(f * TAU * Math.sqrt(1 - z * z) * t));   // 0 -> 1 with overshoot, pure in t
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const wob = (t, s = 0) => Math.sin(t * 1.7 + s * 5.1) * 0.5 + Math.sin(t * 2.9 + s * 1.7) * 0.3 + Math.sin(t * 5.3 + s * 9.2) * 0.2;   // smooth wander, -1..1
const srgb = (h) => new THREE.Color(h).convertSRGBToLinear();
/* keyframes: keys [[t, v, easeName?], ...]; the ease is the one INTO that key */
const key = (ks, t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const a = ks[i - 1], b = ks[i], f = (ease[b[2]] || ease.io)(span(a[0], b[0], t));
  return typeof b[1] === 'number' ? lerp(a[1], b[1], f) : b[1].map((v, j) => lerp(a[1][j], v, f)); } return ks[ks.length - 1][1]; };

/* the same keys as one unbroken motion: a monotone cubic through them. It never stops dead at a key and never overshoots one */
const flow = (ks, t) => { const n = ks.length; if (t <= ks[0][0]) return ks[0][1]; if (t >= ks[n - 1][0]) return ks[n - 1][1]; let i = 1; while (t > ks[i][0]) i++; const V = (q, j) => (typeof ks[q][1] === 'number' ? ks[q][1] : ks[q][1][j]), D = (q, j) => (V(q + 1, j) - V(q, j)) / (ks[q + 1][0] - ks[q][0]);
  const M = (q, j) => { if (q === 0) return D(0, j); if (q === n - 1) return D(n - 2, j); const a = D(q - 1, j), b = D(q, j); if (a * b <= 0) return 0; const h0 = ks[q][0] - ks[q - 1][0], h1 = ks[q + 1][0] - ks[q][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); };
  const h = ks[i][0] - ks[i - 1][0], x = (t - ks[i - 1][0]) / h, x2 = x * x, x3 = x2 * x, f = (j) => (2 * x3 - 3 * x2 + 1) * V(i - 1, j) + (x3 - 2 * x2 + x) * h * M(i - 1, j) + (3 * x2 - 2 * x3) * V(i, j) + (x3 - x2) * h * M(i, j); return typeof ks[0][1] === 'number' ? f(0) : ks[0][1].map((_, j) => f(j)); };

const ENG = (() => {
  const NL = 4, U = {                                                        // shared by every lit material
    uTime: { value: 0 }, uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4()) },          // xyz position (w 1) or direction to it (w 0)
    uLC: { value: Array.from({ length: NL }, () => new THREE.Vector4()) },                                // rgb linear, w = range in metres
    uLS: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -1, 0, -2)) },                    // spot axis, w = cos of outer angle (-2 = no cone)
    uSky: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uFog: { value: new THREE.Vector4(0, 0, 0, 0) },   // fog rgb, density per metre
    uRim: { value: new THREE.Vector4(0, 0, 0, 0) },                                                       // cool/warm edge light rgb, w = tightness power
    uShM: { value: new THREE.Matrix4() }, uShT: { value: null }, uShOn: { value: 0 }, uFlesh: { value: null }, uFleshN: { value: null } };

  const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s/.9375;}`;
  const VCOM = `precision highp float; precision highp int; precision highp sampler2D;
uniform float uTime; uniform mat4 uShM; centroid out vec3 vW; centroid out vec3 vN; centroid out vec4 vA; centroid out vec4 vB; centroid out vec4 vSh;
mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);} mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);} mat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
mat3 rotAx(vec3 k,float a){float c=cos(a),s=sin(a),t=1.-c;return mat3(t*k.x*k.x+c,t*k.x*k.y+s*k.z,t*k.x*k.z-s*k.y,t*k.x*k.y-s*k.z,t*k.y*k.y+c,t*k.y*k.z+s*k.x,t*k.x*k.z+s*k.y,t*k.y*k.z-s*k.x,t*k.z*k.z+c);}
`;
  /* vs must define: void vert(out vec3 P, out vec3 N) in WORLD space, and may write vA, vB */
  const VMAIN = `void main(){ vA=vec4(0.);vB=vec4(0.); vec3 P,N; vert(P,N); vW=P; vN=N; vSh=uShM*vec4(P,1.);
#ifdef DEPTH_PASS
 gl_Position=vSh;
#else
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
#endif
}`;
  /* fs must define: void surf(inout Mat m). m.N is the world normal, already facing the lens */
  const FCOM = `precision highp float; precision highp int; precision highp sampler2D;
centroid in vec3 vW; centroid in vec3 vN; centroid in vec4 vA; centroid in vec4 vB; centroid in vec4 vSh; layout(location=0) out vec4 outC;
uniform float uTime; uniform vec4 uLP[${NL}],uLC[${NL}],uLS[${NL}]; uniform vec3 uSky,uGnd; uniform vec4 uFog,uRim; uniform sampler2D uShT,uFlesh,uFleshN; uniform float uShOn;
struct Mat{vec3 alb;vec3 N;float rough;float spec;float wet;vec3 sss;vec3 emi;float ao;float alpha;};
${NOISE}
vec3 s2l(vec3 c){return pow(c,vec3(2.2));}
/* a normal map with no tangents stored: frame from screen derivatives of the uv */
vec3 bumpN(vec3 N,vec2 uv,vec2 nxy){vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 d1=dFdx(uv),d2=dFdy(uv);vec3 a=cross(dp2,N),b=cross(N,dp1);vec3 T=a*d1.x+b*d2.x,B=a*d1.y+b*d2.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));return normalize(N+(T*nxy.x+B*nxy.y)*k);}
float shadow(vec3 N,vec3 L){ if(uShOn<.5)return 1.; vec3 p=vSh.xyz/vSh.w*.5+.5; if(any(lessThan(p.xy,vec2(.002)))||any(greaterThan(p.xy,vec2(.998)))||p.z>1.)return 1.;
 float bias=.0012+.004*(1.-clamp(dot(N,L),0.,1.)); vec2 tx=1./vec2(textureSize(uShT,0)); float a=6.283*h31(vec3(gl_FragCoord.xy,1.)),s=0.; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
 const vec2 K[6]=vec2[6](vec2(-.94,-.4),vec2(.94,-.77),vec2(-.09,.93),vec2(.34,.29),vec2(-.81,.45),vec2(.1,-.6)); for(int i=0;i<6;i++)s+=step(p.z-bias,texture(uShT,p.xy+r*K[i]*tx*1.7).r); return s/6.; }
float ggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d+1e-6);}
/* a painted studio: soft boxes for wet things to mirror. No cube map, no extra pass */
vec3 envc(vec3 d,float r){float k=1./(.04+r);vec3 c=mix(uGnd,uSky,smoothstep(-.6-r,.6+r,d.y));
 float b1=smoothstep(.10,.0,(abs(d.x*.8+d.z*.6-.25)-.09-.2*r)*.5)*smoothstep(.15-r,.45,d.y);
 return c+uRim.rgb*b1*.9+uSky*3.*smoothstep(.80-.3*r,.93,d.y);}
void light(in Mat m,out vec3 col){ vec3 V=normalize(cameraPosition-vW),N=m.N; float nv=max(dot(N,V),1e-3); col=m.emi+m.alb*mix(uGnd,uSky,N.y*.5+.5)*m.ao;
 vec3 Ng=normalize(mix(N,normalize(vN)*(dot(vN,N)<0.?-1.:1.),.35)); float sh=1.;
 for(int i=0;i<${NL};i++){ if(uLC[i].x+uLC[i].y+uLC[i].z<=0.)continue; vec3 L=uLP[i].xyz-vW*uLP[i].w; float d=length(L); L/=max(d,1e-4); float at=1.;
  if(uLP[i].w>.5){float q=clamp(1.-pow(d/uLC[i].w,4.),0.,1.);at=q*q/(d*d+.06);} if(uLS[i].w>-1.5)at*=smoothstep(uLS[i].w,mix(uLS[i].w,1.,.45),dot(-L,uLS[i].xyz));
  if(at<=1e-4)continue; if(i==0){sh=shadow(N,L);} float s=i==0?sh:1.; vec3 lc=uLC[i].rgb*at; float nl=dot(N,L); vec3 H=normalize(L+V); float nh=max(dot(N,H),0.);
  col+=lc*s*m.alb*max(nl,0.)*.3183*mix(1.,m.ao,.5);
  col+=lc*m.sss*(max((nl+.6)/1.6,0.)*.16*mix(.35,1.,s)+pow(clamp(dot(V,-normalize(L+N*.35)),0.,1.),3.)*.35);           // light through thin skin
  float vis=.25/mix(nv,1.,.4); col+=lc*s*max(nl,0.)*m.spec*min(ggx(nh,m.rough),40.)*vis;
  if(m.wet>0.){float f=.04+.96*pow(1.-max(dot(H,V),0.),5.);col+=lc*s*max(dot(Ng,L),0.)*m.wet*f*min(ggx(max(dot(Ng,H),0.),.16),30.);} }
 nv=max(nv,.10); float fr=pow(1.-nv,4.); vec3 R=reflect(-V,Ng); if(m.wet>0.)col+=envc(R,.12)*m.wet*(.05+.75*fr)*m.ao; col+=uRim.rgb*pow(1.-nv,uRim.w+.01)*smoothstep(-.5,.7,N.y+.3)*m.ao*(m.alb*.7+.06);
}`;
  const FMAIN = `void main(){
#ifdef DEPTH_PASS
#ifdef CUT
 Mat m;m.alpha=1.;m.N=vec3(0,1,0);surf(m);if(m.alpha<.5)discard;
#endif
 outC=vec4(gl_FragCoord.z,0.,0.,1.);
#else
 vec3 V=normalize(cameraPosition-vW),N=normalize(vN);
 /* a smoothed normal tips a little past the edge at an outline: lay it back on the edge. Flipping it there lit a row of glowing dots. Only a true back face is flipped */
 float gv=dot(N,V);
#ifdef SHEET
 if(gv<0.){N=-N;gv=-gv;}   // a leaf: one surface, two faces
#endif
 if(gv<-.55)N=-N;else if(gv<.05)N=normalize(N+V*(.05-gv));
 Mat m;m.alb=vec3(.5);m.N=N;m.rough=.6;m.spec=.04;m.wet=0.;m.sss=vec3(0.);m.emi=vec3(0.);m.ao=1.;m.alpha=1.; surf(m); vec3 c;
#ifdef UNLIT
 c=m.emi;
#else
 light(m,c);
#endif
 float d=length(cameraPosition-vW),f=1.-exp(-d*uFog.w);
#ifndef NOFOG
 c=mix(c,uFog.rgb,f);
#endif
 if(!(dot(c,c)<1e8))c=vec3(0.); outC=vec4(c,m.alpha);
#endif
}`;
  const mats = [];
  /* ENG.material({ vs, fs, uniforms, defines, side, transparent, additive, cut, shadow (default true), extra: ShaderMaterial params }) */
  function material(o) {
    const uniforms = Object.assign({}, U, o.uniforms || {}), defines = Object.assign({}, o.defines || {}); if (o.cut) defines.CUT = 1;
    const mk = (dep) => new THREE.ShaderMaterial(Object.assign({ glslVersion: THREE.GLSL3, uniforms, defines: dep ? Object.assign({ DEPTH_PASS: 1 }, defines) : defines, vertexShader: VCOM + o.vs + VMAIN, fragmentShader: FCOM + o.fs + FMAIN,
      side: o.side == null ? THREE.FrontSide : o.side, transparent: !dep && !!o.transparent, depthWrite: dep || !o.transparent, blending: !dep && o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, skinning: !!o.skinning }, o.extra || {}));
    const m = mk(false); m.userData.depth = o.shadow === false || o.transparent ? null : mk(true); if (m.userData.depth) m.userData.depth.side = THREE.DoubleSide; mats.push(m); return m; }

  /* baked, tiling flesh: rgb-free masks so every creature tints its own. R mottle, G creases, B veins, A papillae; the normal map from its height */
  function bakeFlesh(r, size) {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); sc.add(quad); quad.frustumCulled = false;
    const vs = 'out vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', head = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D tH; ${NOISE.replace(/float h31[^\n]*/, `float h31(vec3 p){p=mod(p,PER);p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}`)}
      float F(vec2 p,float n,float s){float a=.5,t=0.;for(int i=0;i<5;i++){PER=n;t+=a*vn(vec3(mod(p,1.)*n,s+float(i)*7.));n*=2.;a*=.5;}return t/.97;}`.replace('uniform sampler2D tH;', 'uniform sampler2D tH; float PER=8.;');
    const rt = (f) => new THREE.WebGLRenderTarget(size, size, { type: f, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: 8 });
    const run = (fs, target, u) => { quad.material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: head + fs, uniforms: u || {}, depthTest: false }); r.setRenderTarget(target); r.render(sc, cam); r.setRenderTarget(null); quad.material.dispose(); };
    const a = rt(THREE.UnsignedByteType), b = rt(THREE.UnsignedByteType);
    run(`void main(){ vec2 w=v+.035*vec2(F(v,4.,3.)-.5,F(v,4.,9.)-.5); float m=smoothstep(.28,.72,F(v,3.,1.)); float r1=abs(2.*F(w,7.,21.)-1.),r2=abs(2.*F(w,15.,33.)-1.),pat=smoothstep(.35,.65,F(v,4.,50.));
      float cr=clamp((1.-smoothstep(0.,.14,r1))*(.4+.6*pat)+.5*(1.-smoothstep(0.,.18,r2))*pat,0.,1.); float v1=abs(F(w,3.,70.)-.5),v2=abs(F(w,6.,81.)-.5); float ve=max(1.-smoothstep(0.,.022,v1),.55*(1.-smoothstep(0.,.016,v2)));
      PER=64.; float pa=smoothstep(.45,.85,vn(vec3(mod(v,1.)*64.,2.)))*(.5+.5*pat); o=vec4(m,cr,ve,pa); }`, a);
    run(`float H(vec2 p){vec4 t=texture(tH,p);return -.55*t.g+.35*t.b+.42*t.a+.25*t.r;} void main(){ float e=1./${size}.; vec2 d=vec2(H(v-vec2(e,0))-H(v+vec2(e,0)),H(v-vec2(0,e))-H(v+vec2(0,e)))*3.2; vec3 n=normalize(vec3(d,1.)); o=vec4(n*.5+.5,H(v)*.5+.5); }`, b, { tH: { value: a.texture } });
    U.uFlesh.value = a.texture; U.uFleshN.value = b.texture; }

  let R, rtScene, rtB = [], quad, qs, qc, W = 0, H = 0, PR = 1, shRT, post = {}; const shCam = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 30);
  const POST = { exposure: { value: 1 }, bloom: { value: 0.55 }, fade: { value: 1 }, flash: { value: 0 }, vig: { value: 0.9 }, grain: { value: 0.035 }, tint: { value: new THREE.Color(1, 1, 1) }, ca: { value: 0.0012 } };
  function init(canvas) {
    R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.SNAP_CAPTURE }); R.outputEncoding = THREE.LinearEncoding; R.autoClear = false; R.info.autoReset = false;
    bakeFlesh(R, 1024); shRT = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    if (!R.extensions.get('EXT_color_buffer_float')) shRT = null; U.uShT.value = shRT && shRT.texture;
    qs = new THREE.Scene(); qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
    const vs = 'out vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (fs, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: 'precision highp float; precision highp sampler2D; in vec2 v; out vec4 o; uniform sampler2D t;' + fs, uniforms: u, depthTest: false, depthWrite: false });
    post.down = mk('uniform vec2 px; uniform float th; void main(){vec3 c=(texture(t,v+px*vec2(-1,-1)).rgb+texture(t,v+px*vec2(1,-1)).rgb+texture(t,v+px*vec2(-1,1)).rgb+texture(t,v+px).rgb)*.25; float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th+.9,l)*step(.0001,th)+step(th,.0001); o=vec4(min(c,vec3(12.)),1.);}', { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
    post.blur = mk('uniform vec2 d; void main(){vec3 c=texture(t,v).rgb*.227;c+=(texture(t,v+d*1.385).rgb+texture(t,v-d*1.385).rgb)*.316;c+=(texture(t,v+d*3.23).rgb+texture(t,v-d*3.23).rgb)*.0703;o=vec4(c,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
    post.fin = mk(`uniform sampler2D b1,b2; uniform float exposure,bloom,fade,flash,vig,grain,ca,time; uniform vec3 tint; vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 c=v-.5;vec2 q=c*dot(c,c)*ca*8.;vec3 s=vec3(texture(t,v+q).r,texture(t,v).g,texture(t,v-q).b);s+=(texture(b1,v).rgb*.6+texture(b2,v).rgb*.7)*bloom;s*=exposure*tint*(1.-vig*smoothstep(.15,.95,dot(c,c)*2.2));s=aces(s+flash);s=pow(s,vec3(1./2.2));
      float n=fract(sin(dot(gl_FragCoord.xy+fract(time)*91.,vec2(12.9898,78.233)))*43758.5453)-.5;s+=n*grain*(1.-s*.6);o=vec4(s*fade,1.);}`, Object.assign({ t: { value: null }, b1: { value: null }, b2: { value: null }, time: U.uTime }, POST)); }
  function size(w, h, pr) { W = Math.max(2, Math.round(w * pr)); H = Math.max(2, Math.round(h * pr)); PR = pr; R.setPixelRatio(1); R.setSize(W, H, false); [rtScene, ...rtB].forEach((r) => r && r.dispose());
    const T = THREE.WebGLMultisampleRenderTarget; rtScene = new T(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, stencilBuffer: false }); rtScene.samples = window.SNAP_SAMPLES || 4;
    rtB = [4, 4, 12, 12].map((d) => new THREE.WebGLRenderTarget(Math.max(1, W / d | 0), Math.max(1, H / d | 0), { type: THREE.HalfFloatType, depthBuffer: false })); }
  const pass = (m, target) => { quad.material = m; R.setRenderTarget(target); R.render(qs, qc); };
  /* light i: pos (or direction when dir:true), color hex or [r,g,b] linear, k strength, range, spot {to, angle} */
  const tmpC = new THREE.Color();
  function light(i, o) { const P = U.uLP.value[i], C = U.uLC.value[i], S = U.uLS.value[i]; if (!o || !(o.k > 0)) { C.set(0, 0, 0, 1); return; } const p = o.pos; P.set(p.x == null ? p[0] : p.x, p.y == null ? p[1] : p.y, p.z == null ? p[2] : p.z, o.dir ? 0 : 1); if (o.dir) { const l = Math.hypot(P.x, P.y, P.z); P.x /= l; P.y /= l; P.z /= l; }
    if (Array.isArray(o.color)) tmpC.setRGB(...o.color); else tmpC.set(o.color).convertSRGBToLinear(); C.set(tmpC.r * o.k, tmpC.g * o.k, tmpC.b * o.k, o.range || 10); if (o.spot) { const q = o.spot.to, x = (q.x == null ? q[0] : q.x) - P.x, y = (q.y == null ? q[1] : q.y) - P.y, z = (q.z == null ? q[2] : q.z) - P.z, l = Math.hypot(x, y, z) || 1; S.set(x / l, y / l, z / l, Math.cos(o.spot.angle)); } else S.set(0, -1, 0, -2); }
  /* mood({ sky, gnd, ks, kg, fog, fogD, rim, rimK, rimP, exposure, bloom }) */
  function mood(o) { U.uSky.value.set(o.sky).convertSRGBToLinear().multiplyScalar(o.ks == null ? 1 : o.ks); U.uGnd.value.set(o.gnd).convertSRGBToLinear().multiplyScalar(o.kg == null ? 1 : o.kg); tmpC.set(o.fog || 0).convertSRGBToLinear(); U.uFog.value.set(tmpC.r, tmpC.g, tmpC.b, o.fogD || 0);
    tmpC.set(o.rim || 0).convertSRGBToLinear(); const k = o.rimK || 0; U.uRim.value.set(tmpC.r * k, tmpC.g * k, tmpC.b * k, o.rimP || 3); POST.exposure.value = o.exposure || 1; POST.bloom.value = o.bloom == null ? 0.55 : o.bloom; }
  let clearC = new THREE.Color(0);
  /* shadow: null, or { at: V3 centre, from: V3 direction to the light, r: half-width in metres } for light 0 */
  function render(scene, cam, shadow) {
    R.info.reset(); scene.updateMatrixWorld();
    if (shadow && shRT) { shCam.left = shCam.bottom = -shadow.r; shCam.right = shCam.top = shadow.r; shCam.near = 0.1; shCam.far = 24; shCam.position.copy(shadow.from).normalize().multiplyScalar(12).add(shadow.at); shCam.up.set(0, 1, 0.001); shCam.lookAt(shadow.at); shCam.updateProjectionMatrix(); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse); U.uShOn.value = 0;
      const sw = []; scene.traverseVisible((o) => { if (o.isMesh) { const d = o.material.userData.depth; sw.push([o, o.material, o.visible]); if (d && o.userData.noShadow !== true) o.material = d; else o.visible = false; } });
      U.uShT.value = null; R.setRenderTarget(shRT); R.setClearColor(0xffffff, 1); R.clear(); R.render(scene, shCam); for (const [o, m, v] of sw) { o.material = m; o.visible = v; } U.uShT.value = shRT.texture; U.uShOn.value = 1; } else U.uShOn.value = 0;
    clearC.setRGB(U.uFog.value.x, U.uFog.value.y, U.uFog.value.z); R.setRenderTarget(rtScene); R.setClearColor(clearC, 1); R.clear(); R.render(scene, cam); ENG.stats = { calls: R.info.render.calls, tris: R.info.render.triangles };
    const [a, a2, b, b2] = rtB, D = post.down.uniforms, B = post.blur.uniforms; D.t.value = rtScene.texture; D.px.value.set(1 / W, 1 / H); D.th.value = 0.75; pass(post.down, a);
    const bl = (x, y) => { B.t.value = x.texture; B.d.value.set(1 / x.width, 0); pass(post.blur, y); B.t.value = y.texture; B.d.value.set(0, 1 / x.height); pass(post.blur, x); }; bl(a, a2); D.t.value = a.texture; D.px.value.set(1.5 / a.width, 1.5 / a.height); D.th.value = 0; pass(post.down, b); bl(b, b2); bl(b, b2);
    const F = post.fin.uniforms; F.t.value = rtScene.texture; F.b1.value = a.texture; F.b2.value = b.texture; pass(post.fin, null); R.setRenderTarget(null); }
  return { U, POST, material, init, size, light, mood, render, NOISE, get R() { return R; }, get W() { return W; }, get H() { return H; }, stats: {} };
})();
