/* t = LCC.D : L lens 0..5, CC close in %, D dust in tenths of s (optional) */
ENG.init(document.getElementById("cv"));
{ const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 90); ENG.size(innerWidth, innerHeight, 1); CLEARING.init(sc);
const her = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.7, 12), ENG.material({ vs: 'void vert(out vec3 P,out vec3 N){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=normal;}', fs: 'void surf(inout Mat m){m.alb=vec3(.35,.22,.10);}' })); her.position.set(0, 0.9, 2.2); sc.add(her);
const L = [[[4.6, 1.5, 6.2], [0, 0.9, 0.8]], [[-1, 0.35, -1.6], [0, 1.3, 2.2]], [[3.2, 4.6, 4.6], [0, 0, 0]], [[5.2, 1, 1.6], [0, 0.9, 0]], [[0, 1.7, 9], [0, 1, 0]], [[0.6, 1.9, 1.5], [0, -1, 0]], [[1.7, 0.7, 4.1], [0, 0.35, 1.6]], [[0.15, -1.0, 0.25], [0, -2.4, 0]]];
window.SNAP = { ready: 1, seek(q) { const l = Math.floor(q / 1000), c = (q % 1000) / 100, d = Math.round((q % 1) * 100) / 10; const cl = Math.floor(q % 1000) / 100; cam.position.set(...L[l][0]); cam.lookAt(...L[l][1]); her.visible = cl < 0.5 && l !== 5 && l !== 7;
  CLEARING.update(3 + cl, { close: l === 5 || l === 7 ? 0 : cl, throat: l === 5 || l === 7 ? cl : 0.25, moon: 1, dust: d > 0 ? d : -1, breathe: 1 }); const sh = CLEARING.mood();
  ENG.light(1, her.visible ? { pos: [0.35, 0.95, 2.4], color: 0xffa040, k: 5, range: 6 } : null); ENG.render(sc, cam, sh); document.title = JSON.stringify(ENG.stats); console.log('THREE stats ' + document.title); } }; }
