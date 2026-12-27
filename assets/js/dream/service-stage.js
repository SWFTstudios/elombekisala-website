// Lights, camera and drawing for the service worlds. Used live on the services pages and by
// src/icons/render.mjs, which draws the still pictures from the same models.
import { THREE, setTime } from './kit.js';
import { WORLDS } from './services.js';
import { FRAMES } from './service-frames.js';
const LOOK = {
  dusk: { key: '#ffc79a', k: 3.1, fill: '#4fa3a5', f: 1.1, rim: '#ff8f70', r: 2.4, top: '#29474f', mid: '#c98a78', low: '#3b2f3c', env: .75, exp: 1.08, point: 1 },
  dawn: { key: '#fff0d8', k: 3.5, fill: '#bfe0e6', f: 1.0, rim: '#ffd9b8', r: 1.4, top: '#cfe6ea', mid: '#fff0dc', low: '#d8b797', env: .85, exp: .98, point: .45 }
};
const TILT = .26, YAW = -.42, { sin, cos, tan, PI, max, min } = Math;
export class Stage {
  constructor({ shadows = 2048, keep = false } = {}) {
    const R = this.R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: keep }); R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
    this.canvas = R.domElement; this.scene = new THREE.Scene(); this.worlds = {}; this.env = {}; this.cam = new THREE.PerspectiveCamera(22, 4 / 3, .1, 60); this.turn = 0; this.nod = 0;
    const sun = this.sun = new THREE.DirectionalLight(); sun.position.set(-5, 7, 6); sun.castShadow = true; sun.shadow.mapSize.set(shadows, shadows); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); sun.shadow.normalBias = .025; sun.shadow.radius = 5;
    this.fill = new THREE.DirectionalLight(); this.fill.position.set(6, 2, 4); this.rim = new THREE.DirectionalLight(); this.rim.position.set(3, 4, -7); this.scene.add(sun, this.fill, this.rim);
  }
  sky(L) {
    const s = new THREE.Scene(), u = c => ({ value: new THREE.Color(c) });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: u(L.top), b: u(L.mid), c: u(L.low) }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b,c;varying vec3 d;void main(){vec3 k=d.y>0.?mix(b,a,pow(d.y,.55)):mix(b,c,pow(-d.y,.4));k+=vec3(1.,.72,.45)*14.*pow(max(dot(normalize(d),normalize(vec3(-.6,.55,.6))),0.),60.);gl_FragColor=vec4(k,1.);}' })));
    const p = new THREE.PMREMGenerator(this.R), t = p.fromScene(s, .03).texture; p.dispose(); return t;
  }
  mood(m) {
    const L = this.look = LOOK[m]; this.R.toneMappingExposure = L.exp; this.sun.color.set(L.key); this.sun.intensity = L.k; this.fill.color.set(L.fill); this.fill.intensity = L.f; this.rim.color.set(L.rim); this.rim.intensity = L.r;
    this.scene.environment = this.env[m] ??= this.sky(L); this.scene.environmentIntensity = L.env; this.dim();
  }
  dim() { this.now?.pivot.traverse(o => { if (o.isPointLight) o.intensity = (o.userData.full ??= o.intensity) * this.look.point; }); }
  open(slug, frame = FRAMES[slug]) {
    if (this.now) this.scene.remove(this.now.pivot);
    const w = this.now = this.worlds[slug] ??= (() => { const pivot = new THREE.Group(); return { pivot, move: WORLDS[slug](pivot) }; })();
    this.scene.add(w.pivot); this.dim(); this.turn = this.nod = 0; w.frame = frame || w.frame || this.fit(w); this.aim();
  }
  aim() { const [x, y, d] = this.now.frame, a = TILT + this.nod; this.cam.position.set(x, y + sin(a) * d, cos(a) * d); this.cam.lookAt(x, y, 0); this.cam.updateMatrixWorld(); }
  pose(t) { const w = this.now; setTime(1.3); w.move(t % 1); w.pivot.rotation.y = YAW + sin(t * PI * 2) * .2 + this.turn; }
  // place the camera so the whole model stays in the picture as it sways
  fit(w) {
    const v = new THREE.Vector3(), f = w.frame = [0, .6, 12];
    for (let n = 0; n < 5; n++) {
      const a = [9, 9, -9, -9]; this.aim();
      for (const t of [0, .25, .5, .75]) { this.pose(t); w.pivot.updateMatrixWorld(true); w.pivot.traverse(o => { const p = !o.isInstancedMesh && o.isMesh && o.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i += 7) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(this.cam); a[0] = min(a[0], v.x); a[1] = min(a[1], v.y); a[2] = max(a[2], v.x); a[3] = max(a[3], v.y); } }); }
      const H = tan(this.cam.fov * PI / 360) * f[2]; f[0] += (a[0] + a[2]) / 2 * H * this.cam.aspect; f[1] += (a[1] + a[3]) / 2 * H / cos(TILT); f[2] *= max(a[2] - a[0], a[3] - a[1]) / 2 / .93;
    }
    return f.map(n => +n.toFixed(3));
  }
  draw(t) { this.pose(t); this.aim(); this.R.render(this.scene, this.cam); }
}
