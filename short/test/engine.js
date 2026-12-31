ENG.init(document.getElementById('cv'));
{ const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 60); ENG.size(innerWidth, innerHeight, 1);
const VS = 'void vert(out vec3 P,out vec3 N){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=normalize(mat3(modelMatrix)*normal);vA=vec4(uv,0,0);}';
const m = ENG.material({ vs: VS, fs: 'void surf(inout Mat m){vec2 u=vA.xy*vec2(3.,1.);vec4 f=texture(uFlesh,u);m.N=bumpN(m.N,u,texture(uFleshN,u).xy*2.-1.);m.alb=mix(vec3(.16,.012,.02),vec3(.09,.015,.06),f.r)*(1.-.4*f.g);m.wet=1.;m.rough=.4;m.sss=vec3(.4,.05,.03);}' });
const g = ENG.material({ vs: VS, fs: 'void surf(inout Mat m){m.alb=vec3(.12);}' });
const a = new THREE.Mesh(new THREE.TorusKnotGeometry(0.8, 0.3, 200, 40), m); a.position.y = 1.4; const b = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), g); b.rotation.x = -Math.PI / 2; sc.add(a, b);
window.SNAP = { ready: 1, seek(t) { ENG.U.uTime.value = t; a.rotation.y = t; cam.position.set(0, 2, 5); cam.lookAt(0, 1.2, 0); ENG.mood({ sky: 0x506090, gnd: 0x201010, ks: .3, kg: .2, fog: 0x080a14, fogD: .06, rim: 0x90b0ff, rimK: .8, rimP: 3 }); ENG.light(0, { pos: [2, 4, 2], dir: 1, color: 0xfff0dd, k: 3 }); ENG.light(1, { pos: [-2, 1, 1], color: 0xff4020, k: 4, range: 6 }); ENG.render(sc, cam, { at: new V3(0, 1, 0), from: new V3(2, 4, 2), r: 3 }); } }; }
