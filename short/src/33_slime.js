/* ===== SLIME: strings of clear mucus, one see-through draw call. Each runs from a to b and sags. It spreads where it sticks, thins as it stretches, and beads slide down it.
   A string whose end is free (drop) hangs a heavy round bead there instead ===== */
const SLIME = (() => {
  const N = 28, V = () => Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, 0)), A = V(), B = V(), C = V(); let mesh, used = 0;
  function init(scene) { const nu = 48, nk = 12, P = [], I = []; for (let j = 0; j <= nu; j++) for (let k = 0; k <= nk; k++) P.push(j / nu, k / nk * TAU, 0); for (let j = 0; j < nu; j++) for (let k = 0; k < nk; k++) { const v = j * (nk + 1) + k; I.push(v, v + 1, v + nk + 1, v + 1, v + nk + 2, v + nk + 1); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.setAttribute('aId', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1)); g.instanceCount = N;
    mesh = new THREE.Mesh(g, ENG.material({ transparent: true, uniforms: { uA: { value: A }, uB: { value: B }, uC: { value: C } }, vs: `in float aId; uniform vec4 uA[${N}],uB[${N}],uC[${N}];
vec3 c(int i,float u){ vec3 p=mix(uA[i].xyz,uB[i].xyz,u); float w=4.*u*(1.-u),f=float(i),l=min(1.,distance(uA[i].xyz,uB[i].xyz)*4.); p.y-=uB[i].w*w; p.x+=.006*l*w*sin(uTime*1.9+u*4.+f*2.); p.z+=.006*l*w*cos(uTime*1.6+u*3.+f); return p; }
float rad(int i,float u,float L){ float r=uA[i].w,f=float(i),d0=u*L,d1=(1.-u)*L,th=mix(1.,.58,smoothstep(.04,.45,L)),k=r*2.2;
 float s=r*th*(.62+.38*pow(abs(u-.5)*2.,2.)); float b1=fract(uTime*.13+f*.37),b2=fract(b1+.43); s+=r*.42*exp(-pow((u-b1)*L/(r*3.4),2.))*sin(b1*3.1416)+r*.28*exp(-pow((u-b2)*L/(r*2.8),2.))*sin(b2*3.1416);
 float fl=(.25+1.35*uC[i].z)*(uC[i].x>.5?.3:1.); s+=r*fl*exp(-d0/k);                                             // it spreads where it holds on
 if(uC[i].x>.5){ float R=r*1.5*min(1.,L/(r*6.)+.35),z=d1-R; float bb=sqrt(max(0.,R*R-z*z)); s=d1<R?bb:s+max(0.,R-s)*(1.-smoothstep(0.,R*2.6,z)); } else s+=r*fl*exp(-d1/k);
 return s*sqrt(min(1.,d0/(r*.5)))*(uC[i].x>.5?1.:sqrt(min(1.,d1/(r*.5)))); }
void vert(out vec3 P,out vec3 N){ int i=int(aId+.5); if(uA[i].w<=0.){P=vec3(0.,-99.,0.);N=vec3(0,1,0);return;} float x=position.x,u=mix(x,.5-.5*cos(x*3.14159),.75),a=position.y; vec3 q=c(i,u),T=c(i,min(u+.01,1.))-c(i,max(u-.01,0.))+vec3(1e-6); float L=max(distance(uA[i].xyz,uB[i].xyz)+uB[i].w*.8,1e-3); T=normalize(T);
 vec3 X=normalize(cross(T,abs(T.x)<.8?vec3(1,0,0):vec3(0,0,1))),Y=cross(T,X); float r=rad(i,u,L),e=.004,dr=(rad(i,min(u+e,1.),L)-rad(i,max(u-e,0.),L))/(2.*e*L); vec3 n=X*cos(a)+Y*sin(a); P=q+n*r; N=normalize(n-T*clamp(dr,-3.,3.)); vA=vec4(u*L,a,r,uC[i].y); }`,
      fs: `void surf(inout Mat m){ vec3 V=normalize(cameraPosition-vW); float nv=max(dot(m.N,V),0.),e=1.-nv; float n=vn(vec3(vA.x*70.,cos(vA.y)*1.5,sin(vA.y)*1.5)); m.alb=s2l(vec3(.66,.67,.44))*(.6+.4*e); m.sss=s2l(vec3(.74,.75,.48))*(.5+.8*e*e); m.rough=.07; m.spec=.10; m.wet=1.; m.emi=vec3(0.);
 vec3 R=reflect(-V,m.N); m.emi+=(uSky*1.3+uRim.rgb*.5)*smoothstep(.35,.95,R.y)*.5; m.alpha=clamp(.42+.16*n+.62*pow(e,1.5),0.,.96)*vA.w; }` })); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh); }
  const hide = () => { for (let i = 0; i < used; i++) A[i].w = 0; used = 0; };
  /* add(a, b, thickness, sag, drop, alpha): a and b are vectors; drop 1: b hangs free */
  const add = (a, b, r, sag = 0.03, drop = 0, al = 1) => { if (used >= N || r <= 0.0004 || al <= 0) return; A[used].set(a.x, a.y, a.z, r * 1.15); B[used].set(b.x, b.y, b.z, sag); C[used].set(drop, al, ss(0.006, 0.013, r), 0); used++; };
  return { init, hide, add, commit: () => { mesh.visible = used > 0; } };
})();
