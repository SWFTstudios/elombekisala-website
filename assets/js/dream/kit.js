// Modelling kit. Scenes are described in code with a Builder, then baked into one physically
// based mesh per island (plus one light-emitting mesh). Surfaces such as rock, wood and cloth
// are procedural, driven by a small 3D noise texture, so there are no image files to load.
import { FIGURE } from './figure.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };

export const LITE = matchMedia('(pointer: coarse)').matches || innerWidth <= 760; // phones and tablets get lighter meshes
export const rng = seed => { let a = seed * 7919 + 17; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// ---- noise, once as a texture for shaders and once in JS for shaping
export const NOISE = (() => { const n = 64, r = rng(5), d = new Uint8Array(n ** 3); for (let i = 0; i < d.length; i++) d[i] = r() * 256; const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
const hash = (x, y, z, k) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 53.3) * 43758.5453; return n - Math.floor(n); };
export function noise(x, y, z, k = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), m = (a, b, t) => a + (b - a) * t;
  return m(m(m(hash(X, Y, Z, k), hash(X + 1, Y, Z, k), u), m(hash(X, Y + 1, Z, k), hash(X + 1, Y + 1, Z, k), u), v), m(m(hash(X, Y, Z + 1, k), hash(X + 1, Y, Z + 1, k), u), m(hash(X, Y + 1, Z + 1, k), hash(X + 1, Y + 1, Z + 1, k), u), v), w) - 0.5;
}

// ---- surfaces: [roughness, metalness, pattern]
const SURF = { paint: [.55, 0, 0], rock: [.95, 0, 1], ground: [.97, 0, 2], wood: [.72, 0, 3], metal: [.3, 1, 4], cloth: [.88, 0, 5], leaf: [.7, 0, 6], water: [.06, 0, 7], cloud: [1, 0, 8], sand: [.95, 0, 9], gloss: [.2, 0, 0], hair: [1, 0, 11], skin: [.58, 0, 10] };
const BY = {};
for (const [k, l] of Object.entries({
  metal: '#c9ccd0 #8f9296 #c7d0d3 #d6dad8 #e9eef2 #aeb9b8 #d9e0d6 #ffd36e #e8b84c #ffdf9a #c98f3c',
  wood: '#7a5a42 #8a5f3c #a87850 #7a4426 #c08a55 #8a4e2c #6b3a20 #7a4b3a #6b5140 #6b4b34 #5a4236 #d9b98a #7c4a35 #5f3829 #8f5f3a #806039 #54433a',
  water: '#2aa7a0 #38b8ad #3fb0b5 #5fc0c6 #7fdce0', skin: '#6f4429 #8a5a3c #c98f68', rock: '#3d4c5b #4c5d6d #2b3a46 #a9704a #6d7f7a #3c5358 #54757a #6f7f75 #7d8c82',
  cloth: '#c9a45c #26343b #17161a #1b1720 #fff8f0', gloss: '#3fa9d8 #2c86b5 #8fd3ff #f7fbff #e4572e #f2c14e #4f8cff #c8402b #a83322 #ff5a2e #2ec4b6 #e2cb62 #ff7a5e #0b1218'
})) for (const c of l.split(' ')) BY[c] = SURF[k];

const time = { value: 0 }; export const setTime = t => { time.value = t; };
const HEAD = `uniform sampler3D uN; uniform float uT; flat varying vec3 vSurf; varying vec3 vP;
float nz(vec3 p){return texture(uN,p/64.).r-.5;}
float ns(vec3 p){vec3 q=p-.5,f=fract(q);return nz(floor(q)+.5+f*f*f*(f*(f*6.-15.)+10.));}
float fb(vec3 p){return nz(p)+.5*nz(p*2.03+7.)+.25*nz(p*4.1+3.);}
vec3 bumped(vec3 pos,vec3 N,float h){vec3 sx=dFdx(pos),sy=dFdy(pos),a=cross(sy,N),b=cross(N,sx);float d=dot(sx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*N-g+1e-9*N);}
float gH=0.;
`;
const PATTERN = `{int k=int(vSurf.z*16.+.5);vec3 p=vP;float a=1.;
if(k==1){float s=fb(p*1.7),l=nz(vec3(p.x*.7,p.y*5.+s*3.,p.z*.7)),c=fb(p*7.);a=1.05+s*.8+l*.6+c*.4;gH=s*.16+l*.09+c*.035;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.98,.84),smoothstep(-.1,.3,l));}
else if(k==2){float s=fb(p*.9),c=fb(p*9.);a=.86+s*.6+c*.5;gH=c*.05+s*.05;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.25,1.02,.7),smoothstep(0.,.4,s));}
else if(k==3){float s=fb(p*vec3(16.,1.6,16.)),l=nz(p*vec3(3.,.6,3.));a=.88+s*.55+l*.4;gH=s*.012;}
else if(k==4){a=.94+nz(p*vec3(3.,40.,3.))*.16;}
else if(k==5){float c=nz(p*42.),s=fb(p*4.);a=.92+c*.3+s*.2;gH=c*.008;}
else if(k==6){float c=nz(p*13.),s=nz(p*5.),l=nz(p*29.);a=.74+c*.85+s*.7+l*.4;gH=c*.075+s*.06;}
else if(k==7){float w=ns(vec3(p.x*2.+uT*.5,p.z*2.,uT*.7))+.4*ns(vec3(p.x*4.6,p.z*4.6-uT*1.1,uT));gH=w*.032;a=.9+w*.2;}
else if(k==8){float s=fb(p*2.6),e=abs(dot(normalize(vNormal),normalize(vViewPosition)));if(e<.2+fb(p*5.)*.9+nz(p*30.)*.5)discard;a=.98+s*.12;gH=s*.05;}
else if(k==9){float s=fb(p*1.1),r=sin(p.x*9.+p.z*5.+p.y*11.+s*9.);a=.93+s*.4+r*.05;gH=r*.018+s*.06;}
else if(k==10){float c=nz(p*55.),s=fb(p*4.5);a=.97+s*.16+c*.05;gH=c*.0035;}
else if(k==11){float c=nz(p*46.),l=nz(p*90.);a=.8+c*.9+l*.6;gH=c*.016;}
else {float s=fb(p*3.);a=.97+s*.12;}
diffuseColor.rgb*=max(a,.12);}`;
export const LIT = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 1 });
LIT.onBeforeCompile = s => {
  s.uniforms.uN = { value: NOISE }; s.uniforms.uT = time;
  s.vertexShader = 'attribute vec3 surf; flat varying vec3 vSurf; varying vec3 vP;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor=color*color; vSurf=surf; vP=position;');
  s.fragmentShader = HEAD + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + PATTERN)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vSurf.x-gH*.6,.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vSurf.y;')
    .replace('#include <normal_fragment_maps>', 'normal=bumped(-vViewPosition,normal,gH);')
    // light bleeding through skin, leaves and cloud
    .replace('#include <emissivemap_fragment>', 'int kk=int(vSurf.z*16.+.5); float thru=kk==8?.3:kk==6?.05:kk==10?.03:0.; totalEmissiveRadiance+=diffuseColor.rgb*thru;');
};
export const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
GLOW.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor=color*color*2.4;'); };

const M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), V = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3();
const { min, max, sin, cos, PI, round, sqrt } = Math;
const seg = (n, r) => n <= 4 ? n : r > .8 ? (LITE ? 28 : 48) : r > .25 ? (LITE ? 16 : 24) : r > .1 ? 12 : 8;
const det = r => { const d = r > 1.2 ? 9 : r > .55 ? 6 : r > .24 ? 4 : r > .1 ? 2 : 1; return LITE ? Math.ceil(d * .65) : d; };

// smooth normals for shapes whose points were moved: average the faces that share a point
export function weld(p) {
  const n = new Float32Array(p.length), map = new Map(), key = i => round(p[i] * 2e3) + ',' + round(p[i + 1] * 2e3) + ',' + round(p[i + 2] * 2e3), ks = new Array(p.length / 3);
  for (let i = 0; i < p.length; i += 9) { U.set(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]); W.set(p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]); U.cross(W); for (let k = 0; k < 9; k += 3) { const q = ks[(i + k) / 3] = key(i + k), a = map.get(q); if (a) { a[0] += U.x; a[1] += U.y; a[2] += U.z; } else map.set(q, [U.x, U.y, U.z]); } }
  for (let i = 0; i < ks.length; i++) { const a = map.get(ks[i]), l = Math.hypot(...a) || 1; n[i * 3] = a[0] / l; n[i * 3 + 1] = a[1] / l; n[i * 3 + 2] = a[2] / l; }
  return n;
}

// ---- the figure: one sculpted body, posed by five joints a side
let BODY; const body = () => { if (BODY) return BODY; const { n, f, data } = FIGURE, s = atob(data), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); const at = n * 6, ic = at + f * 6; return BODY = { n, v: new Int16Array(u.buffer.slice(0, at)), i: new Uint16Array(u.buffer.slice(at, ic)), c: u.subarray(ic, ic + n * 3), w: u.subarray(ic + n * 3, ic + n * 7), m: u.subarray(ic + n * 7) }; };
function pose(F, o) {
  const out = new Float32Array(F.n * 3), { shoulder: S0, elbow: E0, wrist: R0, hip: H0, knee: K0 } = FIGURE, rest = Math.atan2(E0[0] - S0[0], S0[1] - E0[1]), arm = max(.16, o.arm ?? .16), lift = arm - rest, bend = .28 + (o.reach || 0) * 2.6, wide = (o.wide ?? .0) * 1.4 - .05, sit = o.sit ? PI / 2 : 0, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), J = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const fore = Math.atan2(R0[0] - E0[0], E0[1] - R0[1]) - rest, front = Math.atan2(R0[2] - E0[2], Math.hypot(R0[0] - E0[0], R0[1] - E0[1])); // how far the rest pose is already bent
  for (let i = 0; i < F.n; i++) {
    const x = F.v[i * 3] / 8e3, side = x < 0 ? -1 : 1, w = [0, 1, 2, 3].map(q => F.w[i * 4 + q] / 255); a.set(x * side, F.v[i * 3 + 1] / 8e3, F.v[i * 3 + 2] / 8e3);
    if (w[0] > 0) { // straighten, bend at the elbow, then swing from the shoulder
      J.fromArray(E0); c.copy(a).sub(J).applyAxisAngle(Z, -fore * .8).applyAxisAngle(X, front * .8 - bend).add(J); b.copy(a); J.fromArray(S0); for (const q of [b, c]) q.sub(J).applyAxisAngle(Z, lift).applyAxisAngle(X, -(o.reach || 0) * .9).add(J); a.multiplyScalar(1 - w[0]).addScaledVector(b, w[0] - min(w[0], w[1])).addScaledVector(c, min(w[0], w[1]));
    } else if (w[2] > 0) {
      J.fromArray(K0); c.copy(a).sub(J).applyAxisAngle(X, sit).add(J); b.copy(a); J.fromArray(H0); for (const q of [b, c]) q.sub(J).applyAxisAngle(Z, wide).applyAxisAngle(X, -sit).add(J); a.multiplyScalar(1 - w[2]).addScaledVector(b, w[2] - min(w[2], w[3])).addScaledVector(c, min(w[2], w[3]));
    }
    out[i * 3] = a.x * side; out[i * 3 + 1] = a.y - (sit ? H0[1] - .56 : 0); out[i * 3 + 2] = a.z;
  }
  return out;
}
function weldIndexed(v, I) { const n = new Float32Array(v.length); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; U.set(v[b] - v[a], v[b + 1] - v[a + 1], v[b + 2] - v[a + 2]); W.set(v[c] - v[a], v[c + 1] - v[a + 1], v[c + 2] - v[a + 2]); U.cross(W); for (const j of [a, b, c]) { n[j] += U.x; n[j + 1] += U.y; n[j + 2] += U.z; } } for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; }

// Colours are CSS strings; a leading "!" makes the shape give off light. o.m names a surface.
// For box, cyl and cone, y is the underside of the shape; for ico it is the centre.
export class Builder {
  constructor(seed = 1) { this.r = rng(seed); this.lit = { p: [], n: [], c: [], s: [] }; this.glow = { p: [], n: [], c: [], s: [] }; }
  rand(a, b) { return a + this.r() * (b - a); }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, glow = color[0] === '!', out = glow ? this.glow : this.lit, sf = SURF[o.m] || BY[color] || SURF.paint, p = g.attributes.position.array;
    let n = g.attributes.normal?.array;
    if (o.j) { const f = o.f || min(6, max(.5, .6 / o.j)), a = o.j * 1.5; for (let i = 0; i < p.length; i += 3) { const [q, w, e] = [p[i] * f, p[i + 1] * f, p[i + 2] * f]; for (let k = 0; k < 3; k++) p[i + k] += (noise(q, w, e, k) + .45 * noise(q * 2.7, w * 2.7, e * 2.7, k + 3)) * a; if (o.top && w / f > -.02) p[i + 1] = noise(p[i] * 1.3, 3, p[i + 2] * 1.3) * .07 + noise(p[i] * 4, 5, p[i + 2] * 4) * .02; } n = null; }
    if (!n) n = weld(p);
    C.set(glow ? color.slice(1) : color); const t = glow ? 1 : 1 + (this.r() - .5) * 2 * (o.tint ?? .04), c = [sqrt(min(1, C.r * t)), sqrt(min(1, C.g * t)), sqrt(min(1, C.b * t))];
    M.compose(P.set(x, y, z), Q.setFromEuler(EU.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), S.set(...(o.s || [1, 1, 1]))); N3.getNormalMatrix(M);
    for (let i = 0; i < p.length; i += 3) { V.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(M); U.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(N3).normalize(); out.p.push(V.x, V.y, V.z); out.n.push(U.x, U.y, U.z); out.c.push(c[0], c[1], c[2]); out.s.push(sf[0], sf[1], sf[2] / 16); }
    return this;
  }
  // points with their own normals and colours, for sculpted things
  raw(v, m) { const s = SURF[m]; for (const q of v) { this.lit.p.push(...q.p); this.lit.n.push(...q.n); this.lit.c.push(sqrt(q.c.r), sqrt(q.c.g), sqrt(q.c.b)); this.lit.s.push(...(q.m ? [SURF[q.m][0], SURF[q.m][1], SURF[q.m][2] / 16] : [s[0], s[1], s[2] / 16])); } return this; }
  box(c, w, h, d, x, y, z, o) { const a = min(w, h, d), b = max(w, h, d), round = c[0] !== '!' && a >= .09 && b >= .28 && !(LITE && b < .5); return this.add((round ? new RoundedBoxGeometry(w, h, d, LITE || b < .9 ? 1 : 2, min(.07, a * .2)) : new THREE.BoxGeometry(w, h, d)).translate(0, h / 2, 0), c, x, y, z, o); }
  cyl(c, rt, rb, h, x, y, z, n = 8, o) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg(n, max(rt, rb))).translate(0, h / 2, 0), c, x, y, z, o); }
  cone(c, r, h, x, y, z, n = 6, o) { return this.add(new THREE.ConeGeometry(r, h, seg(n, r)).translate(0, h / 2, 0), c, x, y, z, o); }
  ico(c, r, x, y, z, d = 1, o) { return this.add(new THREE.IcosahedronGeometry(r, o?.det ?? det(r)), c, x, y, z, o); }
  ring(c, r, t, x, y, z, n = 12, o) { const big = r > 1; return this.add(new THREE.TorusGeometry(r, t, big ? 10 : 7, big ? (LITE ? 48 : 80) : 24), c, x, y, z, o); }
  tube(c, pts, r, n = 10, sides = 5, o) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n * 2, r, r > .1 ? 10 : 7), c, 0, 0, 0, o); }
  limb(c, a, b, r1, r2, n = 5, o) {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), len = D.length();
    const g = new THREE.CylinderGeometry(r2, r1, len, n <= 3 ? 5 : r1 > .1 ? 12 : 8, 1).translate(0, len / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()));
    return this.add(g, c, a[0], a[1], a[2], o);
  }
  put(b, x = 0, y = 0, z = 0, ry = 0, s = 1) {
    M.compose(P.set(x, y, z), Q.setFromEuler(EU.set(0, ry, 0)), S.set(s, s, s)); const q = Q.clone();
    for (const k of ['lit', 'glow']) { const a = b[k], o = this[k]; for (let i = 0; i < a.p.length; i += 3) { V.fromArray(a.p, i).applyMatrix4(M); U.fromArray(a.n, i).applyQuaternion(q); o.p.push(V.x, V.y, V.z); o.n.push(U.x, U.y, U.z); o.c.push(a.c[i], a.c[i + 1], a.c[i + 2]); o.s.push(a.s[i], a.s[i + 1], a.s[i + 2]); } }
    return this;
  }
  // ---- shared props
  island(r, top, rock, o = {}) {
    const n = LITE ? 40 : 72, dress = o.m || 'ground';
    this.add(new THREE.CylinderGeometry(r, r * .97, .7, n, 3, true).translate(0, -.35, 0), top, 0, 0, 0, { j: r * .085, m: dress, tint: 0, top: 1 }); this.add(new THREE.RingGeometry(0, r, n, LITE ? 12 : 22).rotateX(-PI / 2), top, 0, 0, 0, { j: r * .085, m: dress, tint: 0, top: 1 });
    this.add(new THREE.CylinderGeometry(r * .97, r * .56, r * .46, n, LITE ? 6 : 12).translate(0, -r * .23 - .55, 0), rock, 0, 0, 0, { j: r * .16, m: 'rock' });
    this.add(new THREE.ConeGeometry(r * .6, r * .78, LITE ? 24 : 44, LITE ? 7 : 14).rotateX(PI).translate(0, -r * .78 - .55, 0), rock, 0, 0, 0, { j: r * .17, m: 'rock' });
    for (let i = 0; i < 9; i++) { const a = this.rand(0, 6.28), q = r * this.rand(.25, .7); this.add(new THREE.ConeGeometry(r * this.rand(.05, .1), r * this.rand(.25, .5), 9, 4).rotateX(PI), rock, cos(a) * q, -r * (.95 - q / r * .75), sin(a) * q, { j: r * .05, m: 'rock' }); }
    return this;
  }
  // loose leaves or petals standing off a blob, so its outline is ragged
  leaves(c, r, x, y, z, n, size, sq = [1, 1, 1]) {
    const v = []; if (LITE) n = n * .55 | 0; for (let i = 0; i < n; i++) { const u = this.r() * 2 - 1, a = this.r() * 6.283, q = sqrt(1 - u * u), d = [cos(a) * q, u, sin(a) * q], o = [x + d[0] * r * sq[0] * 1.02, y + d[1] * r * sq[1] * 1.02, z + d[2] * r * sq[2] * 1.02]; for (let k = 0; k < 3; k++) v.push(o[0] + (this.r() - .5) * size * 2, o[1] + (this.r() - .5) * size * 2, o[2] + (this.r() - .5) * size * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return this.add(g, c, 0, 0, 0, { m: 'leaf' });
  }
  tree(x, y, z, h = 1.6, leaf = '#3f8f6b', trunk = '#5a4236') {
    this.tube(trunk, [[x, y - .05, z], [x + h * .04, y + h * .25, z + h * .02], [x - h * .02, y + h * .6, z]], h * .055, 6, 6);
    for (const [a, b, c, r] of [[0, .72, 0, .3], [.2, .62, .1, .2], [-.2, .64, -.06, .21], [.05, .62, -.2, .2], [-.04, .6, .2, .19], [.06, .98, .02, .2]]) { this.ico(leaf, h * r, x + a * h, y + b * h, z + c * h, 1, { j: h * .11, m: 'leaf', tint: .13 }); this.leaves(leaf, h * r, x + a * h, y + b * h, z + c * h, 90, h * .035); }
    return this;
  }
  palm(x, y, z, h = 2.6, lean = .5, leaf = '#2f9a63') {
    this.tube('#6b4b34', [[x, y, z], [x + lean * .3, y + h * .5, z], [x + lean, y + h, z]], h * .035, 8, 6); const v = [], L = h * .62;
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + x, ca = cos(a), sa = sin(a), up = .25 + (i % 3) * .16, at = t => [x + lean + ca * t * L, y + h + L * (up * t - .95 * t * t), z + sa * t * L]; for (let k = 1; k < 16; k++) { const t = k / 16, b = at(t), n = at(t + .05), w = L * .3 * sin(PI * min(1, t * 1.05 + .08)); for (const s of [-1, 1]) v.push(...b, ...n, b[0] - sa * s * w + ca * w * .45, b[1] - w * .4, b[2] + ca * s * w + sa * w * .45); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); this.add(g, leaf, 0, 0, 0, { m: 'leaf' }); for (let i = 0; i < 3; i++) this.ico('#5a4236', h * .045, x + lean + cos(i * 2) * .1, y + h - .08, z + sin(i * 2) * .1); return this;
  }
  cloud(x, y, z, s = 1) { (this.puffs ??= []).push([x, y, z, s]); return this; }
  rock(x, y, z, r = .5, c = '#6d7f7a') { return this.ico(c, r, x, y + r * .3, z, 0, { j: r * .75, ry: x * 3, m: 'rock' }); }
  // Elombe, or somebody in Elombe's shape: arm lifts the arms (0 hangs, 1.57 is level), reach brings the hands forward, sit sits
  person(x, y, z, o = {}) {
    const F = body(), v = pose(F, o), n = weldIndexed(v, F.i), tint = [o.skin && C.set(o.skin).clone(), C.set(o.c || '#b08a45').clone(), C.set(o.leg || '#1c2730').clone(), C.set('#15110f').clone()], M_ = ['skin', 'cloth', 'cloth', 'gloss', 'gloss'], p = new Builder(3), base = .062, V_ = [];
    for (const j of F.i) { const m = F.m[j], q = [F.c[j * 3] / 255, F.c[j * 3 + 1] / 255, F.c[j * 3 + 2] / 255]; let c = { r: q[0] * q[0], g: q[1] * q[1], b: q[2] * q[2] }, sf = M_[m]; if (m === 0 && c.r + c.g + c.b < .055) sf = 'hair'; else if (m === 0 && tint[0]) { const l = (c.r + c.g + c.b) / 3 / base; c = { r: tint[0].r * l, g: tint[0].g * l, b: tint[0].b * l }; } else if (m && m < 4) c = tint[m]; V_.push({ p: [v[j * 3], v[j * 3 + 1], v[j * 3 + 2]], n: [n[j * 3], n[j * 3 + 1], n[j * 3 + 2]], c, m: sf }); }
    p.raw(V_, 'skin'); return this.put(p, x, y, z, o.ry || 0, o.s || 1);
  }
  mesh() {
    const g = new THREE.Group(), u8 = (a, k) => { const q = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) q[i] = min(255, max(0, a[i] * 255 + .5)); return new THREE.BufferAttribute(q, 3, true); };
    for (const [k, mat] of [['lit', LIT], ['glow', GLOW]]) if (this[k].p.length) {
      const a = this[k], q = new THREE.BufferGeometry(), n = new Int8Array(a.n.length); for (let i = 0; i < n.length; i++) n[i] = a.n[i] * 127;
      q.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); q.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); q.setAttribute('color', u8(a.c)); if (k === 'lit') q.setAttribute('surf', u8(a.s));
      const m = new THREE.Mesh(q, mat); if (k === 'lit') m.castShadow = m.receiveShadow = true; g.add(m); this[k] = null;
    }
    if (this.puffs) for (const [x, y, z, s] of this.puffs) for (let i = 0; i < (LITE ? 9 : 14); i++) { const a = this.r() * 6.283, d = sqrt(this.r()) * s * 1.7, h = this.r(), p = new THREE.Sprite(PUFF[h > .45 ? 'lit' : 'shade'][this.r() * 3 | 0]); p.position.set(x + cos(a) * d, y + (h - .55) * s * 1.1, z + sin(a) * d * .8); p.scale.setScalar(s * (1.5 + this.r() * 1.5)); g.add(p); }
    return g;
  }
}

// ---- grass: planted wherever the ground is open, bending in the wind
const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-.022, 0, 0, .022, 0, 0, -.014, .55, .05, .022, 0, 0, .014, .55, .05, -.014, .55, .05, -.014, .55, .05, .014, .55, .05, 0, 1, .16], 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(Array(9).fill([0, .9, .43]).flat(), 3));
const GRASS = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 });
GRASS.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT; varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position; vH=position.y; vec2 wp=instanceMatrix[3].xz; float wnd=sin(uT*1.7+wp.x*1.1+wp.y*.8)*.09+sin(uT*3.1+wp.x*3.)*.035; transformed.x+=wnd*vH*vH*2.; transformed.z+=wnd*vH*vH;'); s.fragmentShader = 'varying float vH;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.38+.85*vH;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.05*vH;'); };
export function grass(parent, mesh, r, color, tall = .26, dense = 1) {
  const G = 72, busy = new Uint8Array(G * G), cell = v => min(G - 1, max(0, (v / r + 1) / 2 * G | 0));
  for (const m of mesh.children) { const p = m.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 9) { const y0 = min(p[i + 1], p[i + 4], p[i + 7]), y1 = max(p[i + 1], p[i + 4], p[i + 7]); if (y1 < .07 && !(m.material === LIT && m.geometry.attributes.surf.array[i + 2] === 112) || y0 > .75) continue; const a = cell(min(p[i], p[i + 3], p[i + 6])), b = cell(max(p[i], p[i + 3], p[i + 6])), c = cell(min(p[i + 2], p[i + 5], p[i + 8])), d = cell(max(p[i + 2], p[i + 5], p[i + 8])); if (b - a > 20 && d - c > 20) continue; for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) busy[x * G + z] = 1; } }
  const n = (LITE ? 60 : 130) * r * r * dense | 0, q = rng(r * 31), g = new THREE.InstancedMesh(blade, GRASS, n), m = new THREE.Matrix4(), e = new THREE.Euler(), c = new THREE.Color(), base = new THREE.Color(color); let k = 0;
  for (let i = 0; i < n * 1.6 && k < n; i++) { const a = q() * 6.283, d = sqrt(q()) * r * .93, x = cos(a) * d, z = sin(a) * d; if (busy[cell(x) * G + cell(z)]) continue; const h = tall * (.5 + q() * .8) * (1 + noise(x * .8, 1, z * .8) * .9); m.compose(P.set(x, -.04, z), Q.setFromEuler(e.set((q() - .5) * .4, q() * 6.283, (q() - .5) * .4)), S.set(1 + h, h, h * 1.4)); g.setMatrixAt(k, m); g.setColorAt(k++, c.copy(base).offsetHSL((q() - .5) * .05, (q() - .5) * .12, (q() - .5) * .09)); }
  g.count = k; g.receiveShadow = true; g.frustumCulled = false; parent.add(g); return g;
}

// soft puffs for clouds close to the camera, tinted by the sky
const puff = seed => { const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n * 2 - 1, v = j / n * 2 - 1, f = noise(u * 2.2, v * 2.2, seed) + .55 * noise(u * 5, v * 5, seed, 1) + .3 * noise(u * 11, v * 11, seed, 2) + .16 * noise(u * 23, v * 23, seed, 3), a = min(1, max(0, (.8 - Math.hypot(u, v) + f * .75) * 1.9)) * min(1, max(0, (1 - Math.hypot(u, v)) * 5)), l = 225 - v * 22 + f * 40, k = (j * n + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = l; d.data[k + 3] = a * a * 215; } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const maps = [1, 2, 3].map(puff); export const PUFF = {}; for (const k of ['lit', 'shade']) PUFF[k] = maps.map((map, i) => new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, rotation: i * 1.3 * (k === 'lit' ? 0 : 1), fog: false }));
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.2, 'rgba(255,255,255,.4)'); g.addColorStop(.5, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
export function halo(parent, color, size, x, y, z, op = .6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color, transparent: true, opacity: op * .7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(size); s.position.set(x, y, z); parent.add(s); return s;
}
export function dust(parent, n, color, size, place, seed = 5) {
  const r = rng(seed), p = []; for (let i = 0; i < n; i++) p.push(...place(r, i));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); parent.add(m); return m;
}
// a moving part: modelled around its own origin, then placed. Movers get their own motion blur.
export const movers = [];
export const moving = m => m.traverse(o => { if (o.isMesh) { o.layers.enable(1); o.userData.prev = new THREE.Matrix4(); movers.push(o); } });
export function part(parent, fn, x = 0, y = 0, z = 0, seed = 2) { const b = new Builder(seed); fn(b); const m = b.mesh(); m.position.set(x, y, z); parent.add(m); moving(m); return m; }
