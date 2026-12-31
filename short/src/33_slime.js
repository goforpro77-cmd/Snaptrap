/* ===== SLIME: strings of it, one draw call. Each runs from a to b, sags, is thick at the ends and thin where it stretches, and carries a bead that slides down it ===== */
const SLIME = (() => {
  const N = 14, A = Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, 0)), B = Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, 0)); let mesh, used = 0;
  function init(scene) { const nu = 26, nk = 7, P = [], I = []; for (let j = 0; j <= nu; j++) for (let k = 0; k <= nk; k++) P.push(j / nu, k / nk * TAU, 0); for (let j = 0; j < nu; j++) for (let k = 0; k < nk; k++) { const v = j * (nk + 1) + k; I.push(v, v + 1, v + nk + 1, v + 1, v + nk + 2, v + nk + 1); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.setAttribute('aId', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1)); g.instanceCount = N;
    mesh = new THREE.Mesh(g, ENG.material({ side: THREE.DoubleSide, uniforms: { uA: { value: A }, uB: { value: B } }, vs: `in float aId; uniform vec4 uA[${N}],uB[${N}];
vec3 c(int i,float u){ vec3 p=mix(uA[i].xyz,uB[i].xyz,u); float w=4.*u*(1.-u),f=float(i); p.y-=uB[i].w*w; p.x+=.012*w*sin(uTime*2.3+u*5.+f*2.); p.z+=.012*w*cos(uTime*1.9+u*4.+f); return p; }
void vert(out vec3 P,out vec3 N){ int i=int(aId+.5); if(uA[i].w<=0.){P=vec3(0.,-99.,0.);N=vec3(0,1,0);return;} float u=position.x,a=position.y,f=float(i); vec3 q=c(i,u),T=normalize(c(i,min(u+.02,1.))-c(i,max(u-.02,0.))+vec3(1e-5)); vec3 X=normalize(cross(T,abs(T.x)<.8?vec3(1,0,0):vec3(0,0,1))),Y=cross(T,X);
 float bead=fract(uTime*.32+f*.37),r=uA[i].w*(.30+1.0*pow(abs(u-.5)*2.,3.)+.75*exp(-pow((u-bead)*13.,2.))+.4*exp(-pow((u-fract(bead+.45))*17.,2.))); r*=min(1.,distance(uA[i].xyz,uB[i].xyz)*5.)*smoothstep(0.,.02,u)*smoothstep(1.,.97,u); N=X*cos(a)+Y*sin(a); P=q+N*r; }`,
      fs: 'void surf(inout Mat m){ m.alb=s2l(vec3(.60,.60,.42)); m.sss=s2l(vec3(.68,.69,.45)); m.rough=.10; m.spec=.08; m.wet=1.; m.emi=vec3(.012,.013,.005); }' })); mesh.frustumCulled = false; scene.add(mesh); }
  const hide = () => { for (let i = 0; i < used; i++) A[i].w = 0; used = 0; };
  /* add(a, b, thickness, sag): a and b are vectors */
  const add = (a, b, r, sag = 0.03) => { if (used >= N || r <= 0) return; A[used].set(a.x, a.y, a.z, r); B[used].set(b.x, b.y, b.z, sag); used++; };
  return { init, hide, add, commit: () => { mesh.visible = used > 0; } };
})();
