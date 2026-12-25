// Every scene model. Each function gets { b: Builder for still parts, g: group for moving parts }
// and may return tick(t, act) where act runs 0 to 1 as the scene's action plays.
import { THREE, Builder, LIT, LITE, rng, noise, weld, halo, dust, part, moving } from './kit.js';
import { WEEKS, DREAMS, GARDEN } from './data.js';
export const tend = { i: -1 }; // the plant a visitor picked, or -1 to go round them all
const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = PI * 2;
const SKIN = '#8a5534', HAIR = '#1b181b', CAMEL = '#cf9a5e', BONE = '#f3eadb';

const mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// a table of [key, ...values] read as smooth curves
const curve = rows => k => { let i = 1; while (i < rows.length - 1 && k > rows[i][0]) i++; const a = rows[i - 1], b = rows[i], z = rows[max(0, i - 2)], c = rows[min(rows.length - 1, i + 1)], w = b[0] - a[0], u = min(1, max(0, (k - a[0]) / w)), u2 = u * u, u3 = u2 * u; return a.slice(1).map((v, q) => { const e = b[q + 1], m0 = i > 1 ? (e - z[q + 1]) / (b[0] - z[0]) * w : e - v, m1 = i < rows.length - 1 ? (c[q + 1] - v) / (c[0] - a[0]) * w : e - v; return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * e + (u3 - u2) * m1; }); };
// height, half width, depth to the face, depth to the back of the skull, from under the chin to the crown
const SKULL = curve([[-1, -.84, 0, 0, 0], [-.9, -.93, .2, .5, .12], [-.8, -.985, .33, .76, .24], [-.7, -.9, .45, .855, .38], [-.58, -.73, .56, .85, .52], [-.46, -.54, .635, .87, .64], [-.34, -.36, .685, .88, .74], [-.18, -.14, .725, .875, .85], [0, .08, .755, .875, .93], [.18, .31, .775, .905, .98], [.38, .57, .765, .87, .98], [.58, .8, .67, .755, .86], [.78, .98, .47, .52, .6], [.92, 1.05, .2, .22, .25], [1, 1.065, 0, 0, 0]]);
const G = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2), G2 = (x, y, cx, cy, sx, sy) => G(abs(x), y, cx, cy, sx, sy);
function relief(x, y) { // everything that makes it a face, as height off the skull
  const t = min(1, max(0, (.17 - y) / .43)), smile = -.548 + x * x * .35;
  let z = (.045 + .2 * t ** 1.4) * Math.exp(-((x / (.07 + .055 * t)) ** 2)) * step(-.37, -.27, y) * step(.34, .1, y);
  z += .05 * G(x, y, 0, -.255, .085, .07) + .1 * G2(x, y, .125, -.292, .062, .055) - .05 * G2(x, y, .064, -.35, .03, .022);
  z += -.105 * G2(x, y, .31, .07, .17, .12) + .1 * G2(x, y, .31, .02, .135, .085) - .016 * G2(x, y, .31, .115, .13, .016) + .04 * G2(x, y, .3, .215, .2, .055) - .012 * G(x, y, 0, .2, .06, .07);
  z += .045 * G2(x, y, .47, -.14, .15, .12) - .035 * G2(x, y, .46, -.5, .13, .16) - .02 * G2(x, y, .24, -.38, .04, .1);
  z += .05 * G(x, y, 0, -.47, .3, .13) + .055 * G(x, y, 0, -.492, .19, .042) + .02 * G2(x, y, .06, -.47, .05, .03) + .075 * G(x, y, 0, -.61, .165, .052) - .07 * G(x, y - smile - .548, 0, -.548, .22, .017) - .016 * G(x, y, 0, -.405, .024, .045) - .03 * G2(x, y, .245, -.555, .03, .035);
  return z - .04 * G(x, y, 0, -.72, .2, .035) + .06 * G(x, y, 0, -.87, .17, .1);
}
function sculpt(d) {
  const [y, X, F, B] = SKULL(Math.asin(max(-1, min(1, d.y))) / (PI / 2)), l = hypot(d.x, d.z) || 1, s = d.x / l, c = d.z / l, e = .9, x = X * Math.sign(s) * abs(s) ** e, f = step(.05, .55, c);
  let z = (c > 0 ? F : B) * Math.sign(c) * abs(c) ** e; if (f) z += relief(x, y) * f * step(-.98, -.85, y);
  return [x, y, z];
}
function faceAt(x, y, out = 0) { let a = -.7, b = .9; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; SKULL(m)[0] < y ? a = m : b = m; } const [, X, F] = SKULL(a), s = min(1, (abs(x) / X)) ** (1 / .9), c = Math.sqrt(max(0, 1 - s * s)); return [x, y, F * c ** .9 + relief(x, y) * step(.05, .55, c) + out]; }

function head(b, g) {
  const geo = new THREE.IcosahedronGeometry(1, LITE ? 29 : 50), a = geo.attributes.position, d = new THREE.Vector3(), p = new Float32Array(a.count * 3), r = rng(9), face = new Builder(4);
  const K = o => new THREE.Color(o), skin = K('#a56c48'), deep = K('#7a4a31'), warm = K('#bd7c53'), lip = K('#9a5a4d'), hairC = K('#0f0d0e'), c = K(0), q = {};
  const paint = (x, y, z) => { // returns the colour in c, and whether this spot is hair
    const n = noise(x * 5, y * 5, z * 5) , fine = noise(x * 38, y * 38, z * 38), phi = abs(Math.atan2(x, z)), front = step(.1, .5, z);
    c.copy(skin).lerp(warm, max(0, n * .9 + .1)); c.lerp(warm, .7 * front * (G(x, y, 0, -.22, .16, .2) + G2(x, y, .42, -.15, .2, .14))); c.lerp(deep, front * min(1, .55 * G2(x, y, .31, .1, .17, .07) + .7 * G2(x, y, .064, -.352, .034, .022) + .5 * G2(x, y, .3, -.05, .16, .035)));
    c.lerp(lip, front * .85 * step(.27, .2, abs(x)) * step(-.685, -.655, y) * step(-.435, -.465, y - abs(abs(x) - .05) * -.12)); c.lerp(deep, front * .8 * G(x, y - x * x * .35, 0, -.548, .23, .014));
    const brow = .225 + .05 * step(.1, .4, abs(x)) - .09 * step(.42, .6, abs(x)), browK = front * step(.1, .15, abs(x)) * step(.6, .5, abs(x)) * step(.046, .014, abs(y - brow) + max(0, abs(x) - .35) * .06); c.lerp(hairC, min(1, browK * (.85 + fine * .7)));
    const beard = z > .3 ? max(step(.27, .15, abs(x)) * step(-.68, -.73, y) * step(-1.02, -.97, y), step(.055, .02, abs(y + .425 - abs(x) * -.1)) * step(.02, .05, abs(x)) * step(.29, .2, abs(x)), step(.05, .02, abs(abs(x) - .262 - (y + .5) * .06)) * step(-.42, -.46, y) * step(-.86, -.76, y) * .6) : 0; c.lerp(hairC, min(.93, max(0, beard * (.8 + fine * .45))));
    const line = phi < .75 ? .615 - .02 * cos(x * 9) : phi < 1.12 ? mix(.6, .42, step(.75, 1.12, phi)) : phi < 1.4 ? mix(.42, -.08, step(1.12, 1.25, phi)) : phi < 1.62 ? mix(-.08, .2, step(1.4, 1.62, phi)) : mix(.2, -.52, step(1.62, 2, phi)), h = step(-.03, .035, y - line + fine * .05); c.lerp(hairC, h); return h;
  };
  for (let i = 0; i < a.count; i++) { d.fromBufferAttribute(a, i); d.z += .42; d.normalize(); const o = sculpt(d); p.set(o, i * 3); }
  const hr = new Float32Array(a.count), col = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], h = hr[i] = paint(x, y, z); col.set([c.r, c.g, c.b], i * 3); const k = 1 + h * (.028 + noise(x * 30, y * 30, z * 30) * .012); p[i * 3] *= k; p[i * 3 + 1] = y > 0 ? y * k : y; p[i * 3 + 2] *= k; }
  const n = weld(p);
  // the crown breaks into plates that each move as one piece
  const seeds = Array.from({ length: 17 }, (_, i) => { const u = 1 - (i + .5) / 17 * .62, w = i * 2.4, e = Math.sqrt(1 - u * u); return { c: [cos(w) * e * .8, u * .98, sin(w) * e * .95], k: .55 + r() * .8, w: r() * 6, b: new Builder(i) }; });
  for (let i = 0; i < a.count; i += 3) {
    const m = [0, 1, 2].map(k => (p[i * 3 + k] + p[i * 3 + 3 + k] + p[i * 3 + 6 + k]) / 3), v = [0, 1, 2].map(k => { const j = (i + k) * 3; return { p: [p[j], p[j + 1], p[j + 2]], n: [n[j], n[j + 1], n[j + 2]], c: { r: col[j], g: col[j + 1], b: col[j + 2] }, m: hr[i] > .5 ? 'hair' : 'skin' }; });
    if (m[1] > .56) { const w = m.map((e, k) => e + noise(m[0] * 6, m[1] * 6, m[2] * 6, k) * .16), s = seeds.reduce((x, e) => hypot(e.c[0] - w[0], e.c[1] - w[1], e.c[2] - w[2]) < hypot(x.c[0] - w[0], x.c[1] - w[1], x.c[2] - w[2]) ? e : x); s.b.raw(v, 'skin'); s.b.raw(v.map(e => ({ p: [e.p[0] * .93, e.p[1] * .95, e.p[2] * .93], n: e.n.map(o => -o), c: { r: .42, g: .13, b: .09 } })), 'gloss'); }
    else { face.raw(v, 'skin'); if (m[1] > .1) face.raw(v.map(e => ({ p: [e.p[0] * .9, e.p[1], e.p[2] * .86 - .02], n: e.n.map(o => -o), c: { r: .42, g: .13, b: .09 } })), 'gloss'); }
  }
  for (const s of [-1, 1]) { // lashes and ears
    face.tube('#0c0909', Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return faceAt(s * (.31 + u * .135), -.052 + u * u * .035, .006); }), .0085, 14, 5, { m: 'hair' });
    for (let i = 0; i < 9; i++) { const u = i / 4 - 1, o = faceAt(s * (.31 + u * .13), -.052 + u * u * .035, .004); face.limb('#0c0909', o, [o[0] + s * u * .022, o[1] - .03, o[2] + .034], .005, .001, 3, { m: 'hair' }); }
    const E = (u, v, o = 0) => [s * (.745 + o * .6 + max(0, -u) * .085), .02 + v * .19, -.09 + u * .115]; face.ico('#8f5a3a', .2, s * .765, .01, -.07, 1, { s: [.26, .98, .56], ry: s * -.42, m: 'skin' });
    face.tube('#a56c48', [E(.75, -.15, .03), E(.9, .5, .03), E(.45, 1.02, .05), E(-.35, 1.08, .07), E(-.9, .6, .08), E(-.9, -.05, .07), E(-.45, -.65, .05), E(.05, -1.05, .035), E(.5, -.9, .02)], .026, 20, 7, { m: 'skin' }); face.ico('#a56c48', .05, s * .795, -.185, -.04, 1, { s: [.6, 1.1, .9], m: 'skin' }); face.tube('#8f5a3a', [E(.3, .55, .045), E(-.35, .62, .06), E(-.55, .1, .06), E(-.2, -.4, .05)], .022, 10, 6, { m: 'skin' });
  }
  // neck, shoulders and a V-neck sweater
  const BUST = curve([[-2.75, 1.6, .7, .66], [-2.2, 1.6, .7, .68], [-1.95, 1.5, .64, .66], [-1.76, 1.28, .56, .62], [-1.6, .95, .47, .56], [-1.46, .64, .4, .5], [-1.3, .47, .37, .47], [-1.05, .43, .38, .47], [-.7, .44, .42, .5]]);
  const cut = u => -1.4 - .05 * abs(sin(u)) - .66 * max(0, 1 - abs(u) / .62) ** 1.05, body = (u, y, o) => { const [X, F, B] = BUST(y), z = cos(u); return [(X + o) * sin(u), y, (z > 0 ? F : B) * Math.sign(z) * abs(z) ** .85 + z * o - .1 - (y > -1.4 ? 0 : 0)]; };
  const sheet = (c, m, top, bot, o, R) => { const U = LITE ? 60 : 110, v = [], P = (i, j) => { const u = i / U * TAU - PI, t = top(u), y = mix(t, bot, j / R); return body(u, y, o + (m === 'cloth' ? noise(u * 4, y * 5, 2) * .05 + sin(u * 3 + y * 7) * .012 : 0)); }; for (let i = 0; i < U; i++) for (let j = 0; j < R; j++) { const A = P(i, j), B = P(i + 1, j), C = P(i, j + 1), D = P(i + 1, j + 1); v.push(...A, ...C, ...B, ...B, ...C, ...D); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); face.add(e, c, 0, 0, 0, { m, tint: 0 }); };
  sheet('#a06845', 'skin', () => -.68, -2.2, 0, 34); sheet(CAMEL, 'cloth', cut, -2.75, .055, 34);
  for (const o of [0, .035]) face.tube('#b8924c', Array.from({ length: 65 }, (_, i) => { const u = i / 64 * TAU - PI; return body(u, cut(u) - o, .06); }), .026, 90, 7, { m: 'cloth' });
  const H = new THREE.Group(); H.add(face.mesh()); g.add(H);
  for (const s of seeds) if (s.b.lit.p.length) { s.g = s.b.mesh(); s.g.matrixAutoUpdate = false; H.add(s.g); moving(s.g); }
  const A = new THREE.Matrix4(), B = new THREE.Matrix4();
  return { H, open(o, t) { for (const h of seeds) if (h.g) { const e = min(1, max(0, o * 1.5 - (1 - h.c[1]) * .5)), m = e * h.k * 1.05; h.g.matrix.makeRotationY(-e * (.35 + h.k * .45)).multiply(A.makeTranslation(h.c[0] * (1 + m * 1.7), h.c[1] + m * 1.35 + sin(t + h.w) * .05 * e, h.c[2] * (1 + m * 1.7))).multiply(B.makeRotationZ(e * sin(t * .6 + h.w) * .25)).multiply(A.makeTranslation(-h.c[0], -h.c[1], -h.c[2])); } } };
}

// a brain grown as a bonsai canopy, returned as a Builder so it can be reused at any size
function brainTree(tips) {
  const b = new Builder(21), wood = '#7a4b3a';
  b.tube(wood, [[0, 0, 0], [0.35, 1.2, 0.1], [-0.25, 2.5, 0], [0, 3.8, 0]], 0.62, 8, 7);
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.tube(wood, [[0, 0.5, 0], [cos(a) * 1.1, 0.15, sin(a) * 1.1], [cos(a) * 2.6, -0.12, sin(a) * 2.6]], 0.2, 5, 5); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = -1.4 + i * 0.7; b.tube(wood, [[0, 3, 0], [s * 1, 3.9 + i % 2 * 0.3, sin(a) * 1.3], [s * 2.1, 4.8, sin(a) * 2.6]], 0.17, 5, 5); }
  const shades = ['#ef8f7d', '#e67b72', '#f4a48c', '#d9666a'], r = rng(12), lo = new THREE.Color('#8f2f3a'), hi = new THREE.Color('#f39a86');
  for (const s of [-1, 1]) { // two folded hemispheres with a groove between them, thick with blossom
    const e = new THREE.IcosahedronGeometry(1, tips && !LITE ? 38 : 22).attributes.position, p = new Float32Array(e.count * 3), f = new Float32Array(e.count);
    for (let i = 0; i < e.count; i++) { let x = e.getX(i), y = e.getY(i), z = e.getZ(i); const w = noise(x * 1.7 + s * 9, y * 1.7, z * 1.7, 1) * 5, v = noise(x * 1.7, y * 1.7 + 4, z * 1.7 + s * 5, 2) * 5, k = f[i] = abs(sin(x * 5.2 + z * 6.5 * s + w * 1.7 + v)) ** .55, o = 1 + (k - .7) * .2 + noise(x * 9, y * 9, z * 9) * .05, side = x * s; p[i * 3] = s * (side < 0 ? .1 + side * .1 + .22 : .32 + side * 2.45 * o); p[i * 3 + 1] = 5.85 + (y > 0 ? y * 2.15 : y * 1.45) * o - z * z * .35; p[i * 3 + 2] = z * 3.5 * o; }
    const n = weld(p), v = []; for (let i = 0; i < e.count; i++) { const c = lo.clone().lerp(hi, min(1, f[i] * 1.05)); v.push({ p: [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], n: [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]], c }); } b.raw(v, 'leaf');
    for (let i = 0; i < 4; i++) { const m = []; for (let k = 0; k < (LITE ? 420 : 1000) * (tips ? 1 : .3); k++) { const j = r() * e.count | 0; if (f[j] < .55) continue; for (let u = 0; u < 3; u++) for (let q = 0; q < 3; q++) m.push(p[j * 3 + q] + n[j * 3 + q] * r() * .22 + (r() - .5) * .24); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(m, 3)); o.computeVertexNormals(); b.add(o, shades[i], 0, 0, 0, { m: 'leaf' }); }
  }
  b.ico('#d9666a', 1.1, 0, 4.7, -2.7, 1, { s: [1.3, 0.8, 0.9], j: 0.1 });
  if (tips) for (let i = 0; i < tips.length; i++) { const a = i / tips.length * TAU, up = 0.25 + (i % 3) * 0.55; b.ico('!' + tips[i], 0.2, cos(a) * 3.2, 5.4 + up, sin(a) * 3.85, 0); }
  return b;
}

export const MODELS = {
  sleeper({ b, g }) {
    for (const [x, y, z, s] of [[0, -0.6, 0.7, 1.9], [-2.9, -0.4, 0.2, 1.4], [3, -0.5, 0.3, 1.35], [0.3, -0.8, -2, 1.9], [-1.6, -1.1, 2.1, 1.05], [1.9, -1.1, 2, 1.1]]) b.cloud(x, y, z, s, ['#f6e9dc', '#eadfd6', '#ffd9c2'][abs(x * 7 | 0) % 3]);
    const h = head(b, g); h.H.scale.setScalar(2.1);
    const tree = new THREE.Group(); tree.add(brainTree().mesh()); tree.scale.setScalar(0.17); g.add(tree);
    const light = halo(g, '#ffb27a', 5, 0, 6.6, 0, 0.5), moon = part(g, q => { q.ico('!#fff1d6', 0.55, 0, 0, 0, 1); }, 3.6, 7, -2);
    halo(moon, '#ffe2b0', 3, 0, 0, 0, 0.5); const motes = dust(g, 60, '#ffe6c4', 0.18, r => [(r() - 0.5) * 9, 1 + r() * 8, (r() - 0.5) * 6]);
    return (t, a) => { const y = 4.3 + sin(t * 0.8) * 0.12; h.H.position.y = y; h.H.rotation.set(0.1, sin(t * 0.3) * 0.12, 0.05); h.open(a, t); tree.position.set(0, y + 0.45 + a * 0.45, 0); tree.scale.setScalar(0.11 + a * 0.25); tree.rotation.y = t * 0.3; light.position.y = y + 2.1; light.material.opacity = 0.25 + a * 0.65 + sin(t * 1.6) * 0.06; light.scale.setScalar(4 + a * 4); moon.position.x = 3.7 + cos(t * 0.15) * 0.7; moon.position.y = 7.2 + sin(t * 0.2) * 0.4; motes.rotation.y = t * 0.04; };
  },
  fall({ b, g }) {
    const cols = ['#23595a', '#2f7670', '#4f9b86', '#c9705f', '#ff8162', '#ffa06b', '#ffc27a', '#ffdf9e'], rings = [];
    for (let i = 0; i < 11; i++) { const R = 4.3 - i * 0.12; rings.push(part(g, q => { q.ring(cols[min(7, i * 0.75 | 0)], R, 0.2, 0, 0, 0, 7, { rx: PI / 2 }); for (let k = 0; k < 7; k++) if ((k + i) % 3 === 0) q.ico('!' + cols[min(7, 3 + (i / 3 | 0))], 0.16, cos(k / 7 * TAU) * R, 0, sin(k / 7 * TAU) * R, 0); }, 0, 13 - i * 1.55, 0, i + 1)); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, p = []; for (let k = 0; k < 7; k++) p.push([cos(a + sin(k * 1.7 + i) * 0.22) * (4.7 - k * 0.2), 13.6 - k * 2.8, sin(a + sin(k * 1.7 + i) * 0.22) * (4.7 - k * 0.2)]); b.tube('#1f4c4e', p, 0.09, 22, 4); }
    b.island(3.1, '#ffcf8a', '#c9705f'); const base = new THREE.Group(); base.position.y = -4.6;
    const me = part(g, q => q.person(0, -0.6, 0, { s: 1.25, arm: 2.1, wide: 0.35 }));
    const props = [
      q => { q.box('#e9573f', 1.5, 0.08, 0.42, 0, 0, 0); for (const x of [-0.5, 0.5]) for (const z of [-0.18, 0.18]) q.cyl('#f7f0df', 0.09, 0.09, 0.08, x, -0.12, z, 7, { rx: PI / 2 }); },
      q => { for (const z of [-0.14, 0.14]) { q.box('#4fb0d6', 2, 0.05, 0.17, 0, 0, z); q.box('#4fb0d6', 0.3, 0.05, 0.17, 1.08, 0.02, z, { rz: 0.6 }); q.box('#20323a', 0.36, 0.14, 0.15, -0.1, 0.05, z); } },
      q => { q.box('#22343a', 0.95, 0.6, 0.42, 0, 0, 0); q.cyl('#0f1a1d', 0.24, 0.26, 0.34, 0, 0.3, 0.2, 9, { rx: PI / 2 }); q.cyl('!#ffcf8a', 0.15, 0.15, 0.04, 0, 0.3, 0.52, 9, { rx: PI / 2 }); q.box('#e9573f', 0.2, 0.1, 0.2, 0.3, 0.6, 0); },
      q => { q.ring('#17211f', 0.62, 0.09, 0, 0, 0, 14); for (let k = 0; k < 7; k++) q.box('#d9e0d6', 0.025, 1.16, 0.025, sin(k / 7 * PI) * 0.58, -cos(k / 7 * PI) * 0.58, 0, { rz: k / 7 * PI }); },
      q => { q.box('#17211f', 0.55, 1.05, 0.08, 0, 0, 0); q.box('!#7fe3c0', 0.47, 0.9, 0.02, 0, 0.07, 0.045); }
    ].map((f, i) => part(g, f, 0, 0, 0, 30 + i));
    const lightG = halo(g, '#ffd08a', 9, 0, -2.2, 0, 0.75);
    let yoff = 0;
    return (t, a, dt) => { yoff = (yoff + dt * (0.5 + a * 5)) % 1.55; rings.forEach((r, i) => { r.position.y = 13 - i * 1.55 + yoff; r.rotation.y = t * (i % 2 ? 0.16 : -0.13) + i * 0.4; const s = i === 0 ? 1 - yoff / 1.55 : 1; r.scale.setScalar(max(0.01, s)); });
      me.position.set(sin(t * 0.7) * 0.4, 6.4 + sin(t) * 0.4, 0); me.rotation.set(t * 0.33, t * 0.4, sin(t * 0.5) * 0.7);
      props.forEach((p, i) => { const an = i / 5 * TAU + t * 0.14; p.position.set(cos(an) * 2.35, 11.4 - ((i * 2.35 + 14 - (t * (0.35 + a) % 11)) % 11.5) + 0.6, sin(an) * 2.35); p.rotation.set(t * 0.4 + i, t * 0.3 + i, 0.4); }); lightG.material.opacity = 0.6 + sin(t * 2) * 0.1; };
  },
  cortex({ b, g }) {
    b.island(7.2, '#3f8a6c', '#2f5452', { n: 17 }); b.put(brainTree(Object.values(DREAMS).map(d => d.color)), 0, 0.1, 0, 0, 1.25);
    for (let i = 0; i < 16; i++) { const a = b.rand(0, TAU), r = b.rand(4.2, 6.5); i % 3 ? b.cone(['#5fb488', '#4ea27c'][i % 2], 0.18, b.rand(0.4, 0.8), cos(a) * r, 0, sin(a) * r, 4) : b.rock(cos(a) * r, 0, sin(a) * r, b.rand(0.3, 0.6)); }
    b.person(2.5, 0.05, 4.9, { s: 0.95, ry: 2.7 });
    const motes = dust(g, 90, '#ffd0b0', 0.3, r => { const a = r() * TAU, q = 2 + r() * 5; return [cos(a) * q, 3 + r() * 8, sin(a) * q]; }), h = halo(g, '#ff9f86', 17, 0, 7.4, 0, 0.3);
    return (t, a) => { motes.rotation.y = t * 0.06; h.material.opacity = 0.24 + sin(t * 1.3) * 0.05 + a * 0.5; h.scale.setScalar(17 + a * 9); };
  },
  time({ b, g }) {
    b.island(5.4, '#b48a4c', '#5d4a3f'); b.cyl('#806039', 1.6, 2.2, 0.8, 0, 0, 0, 8); for (const s of [-1, 1]) b.limb('#806039', [s * 1.7, 0.5, 0], [s * 3.4, 2.6, 0], 0.4, 0.28, 6);
    b.person(0.9, 0.8, 1.6, { s: 1, ry: PI + 0.4, arm: 1.2 });
    const n = WEEKS.own.length, R = 7, wheel = part(g, q => {
      q.ring('#54433a', R + 0.18, 0.2, 0, 0, -0.9, 48); q.ring('#54433a', R + 0.18, 0.2, 0, 0, 0.9, 48);
      [['client', '#ff7a5e', -0.62], ['own', '#f2c14e', 0], ['corehome', '#4db8a4', 0.62]].forEach(([k, c, z]) => WEEKS[k].forEach((v, i) => { const a = i / n * TAU, h = 0.14 + Math.sqrt(v) * 0.29; // pointing inwards
        const w = TAU * R / n * 0.78, s = sin(a), d = cos(a); q.box(v ? c : '#3d514c', w, h, 0.5, s * R, d * R, z, { rz: PI - a, tint: 0.1 }); if (v > 25) q.box('!#fff0c0', w * 0.3, h * 0.55, 0.52, s * (R - h * 0.2), d * (R - h * 0.2), z, { rz: PI - a }); }));
    }, 0, 8.6, 0, 8);
    const inner = [0, 1, 2].map(i => part(g, q => { q.ring(['#e8b84c', '#ffdf9a', '#c98f3c'][i], 2.7 - i * 0.65, 0.07, 0, 0, 0, 24 - i * 5); for (let k = 0; k < 8 - i * 2; k++) { const a = k / (8 - i * 2) * TAU; q.cone('!#ffe3a0', 0.1, 0.34, cos(a) * (2.7 - i * 0.65), sin(a) * (2.7 - i * 0.65), 0, 4, { rz: a - PI / 2 }); } }, 0, 8.6, 0, i + 3));
    const hand = part(g, q => { q.box('!#fff3cf', 0.09, 5.1, 0.09, 0, 0, 0); q.cone('!#fff3cf', 0.26, 0.6, 0, 5, 0, 4); }, 0, 8.6, 1.2); halo(g, '#ffd36e', 6.5, 0, 8.6, 0, 0.4);
    const f = (t, a) => { const w = f.week ?? n - 1, target = w / n * TAU; f.rot = (f.rot ?? target) + (target - (f.rot ?? target)) * 0.09; wheel.rotation.z = f.rot + a * TAU; inner.forEach((m, i) => { m.rotation.set(t * 0.25 * (i + 1) * 0.5, t * 0.3 * (i % 2 ? -1 : 1) + a * 6, 0); }); hand.rotation.z = sin(t * 2) * 0.008; };
    return f;
  },
  wake({ b, g }) {
    b.island(6, '#d9ab72', '#8a5d4c', { m: 'sand' }); b.ico('#d79f64', 3.4, -1.6, -1.9, -2.4, 1, { s: [1.3, 0.75, 1], j: 0.2 });
    b.cyl('#7c4a35', 0.95, 0.95, 0.12, 1.2, 0.95, 1.7, 9); b.cyl('#5f3829', 0.12, 0.3, 0.95, 1.2, 0, 1.7, 6);
    const chair = (x, z, ry) => { const q = new Builder(2); q.box('#2f6f6a', 0.7, 0.1, 0.7, 0, 0.5, 0); q.box('#2f6f6a', 0.7, 0.8, 0.1, 0, 0.6, -0.32); for (const i of [-1, 1]) for (const k of [-1, 1]) q.box('#24524f', 0.08, 0.5, 0.08, i * 0.28, 0, k * 0.28); b.put(q, x, 0, z, ry); };
    chair(-0.4, 1.7, PI / 2); chair(2.95, 1.9, -PI / 2 - 0.35); b.person(-0.35, 0.18, 1.7, { sit: 1, ry: PI / 2, arm: 0.6, reach: 0.35, s: 1 });
    for (const x of [0.9, 1.5]) { b.cyl('#f7efe0', 0.12, 0.09, 0.18, x, 1.07, 1.7, 7); } b.cone('#ff8162', 0.12, 0.3, 1.2, 1.2, 1.35, 5); b.cyl('#4a8c74', 0.02, 0.02, 0.2, 1.2, 1.06, 1.35, 4);
    const cs = Object.values(DREAMS).map(d => d.color); for (let i = 0; i < 11; i++) { const u = i / 10; b.cyl(cs[i], 0.4, 0.44, 0.12, 4.4 - u * 6.2, 0.02 + max(0, u - 0.55) * 1.1, 4.4 - u * 6 + sin(u * 5) * 0.5, 7, { ry: i }); }
    for (let i = 0; i < 26; i++) { const a = b.rand(0, TAU), r = b.rand(3.6, 5.5); b.cone(['#c9854c', '#f0cf92', '#b8763f'][i % 3], 0.1, b.rand(0.35, 0.8), cos(a) * r, 0, sin(a) * r, 3); }
    const dx = -1.9, dy = 0.55, dz = -2; for (const s of [-1, 1]) b.box('#f5e7cf', 0.2, 3.1, 0.3, dx + s * 0.95, dy, dz); b.box('#f5e7cf', 2.3, 0.24, 0.4, dx, dy + 3.05, dz); b.box('!#fff2cc', 1.7, 3.05, 0.04, dx, dy, dz - 0.05);
    const door = part(g, q => { q.box('#d9573f', 1.66, 2.98, 0.12, 0.83, 0, 0); q.box('#b84431', 1.1, 1, 0.14, 0.83, 0.35, 0); q.box('#b84431', 1.1, 1, 0.14, 0.83, 1.65, 0); q.ico('#ffd36e', 0.09, 1.48, 1.5, 0.12, 0); }, dx - 0.83, dy + 0.03, dz + 0.1);
    const sun = part(g, q => { q.ico('!#ffcf73', 2.5, 0, 0, 0, 2); }, 2.4, 3.2, -6.5), sh = halo(g, '#ffb865', 15, 2.4, 3.2, -6.6, 0.55), dh = halo(g, '#fff0c0', 6, dx, dy + 1.6, dz + 0.4, 0.2);
    const birds = [0, 1, 2, 3].map(i => part(g, q => { for (const s of [-1, 1]) q.add(new THREE.ConeGeometry(0.12, 0.6, 3).rotateZ(PI / 2), '#fff6e4', s * 0.27, 0, 0, { rz: s * 0.35 }); }, 0, 0, 0));
    return (t, a) => { door.rotation.y = -0.35 - a * 1.7; dh.material.opacity = 0.2 + a * 0.7; sun.position.y = sh.position.y = 2.2 + a * 3 + sin(t * 0.4) * 0.15; birds.forEach((m, i) => { const q = t * 0.3 + i * 0.35; m.position.set(cos(q) * (5 + i * 0.3), 6 + i * 0.35 + sin(t + i) * 0.3, sin(q) * 4); m.rotation.y = -q; m.scale.y = 1 + sin(t * 7 + i) * 1.2; }); };
  },

  // ---- signature dreams
  kiosk({ b, g }) {
    for (const [x, z, s] of [[0, 0.6, 2.2], [-3.3, 0.4, 1.4], [3.3, 0.2, 1.5], [-1, -2.6, 1.7], [2, 2.8, 1.1], [-2.3, 2.7, 1]]) b.cloud(x, -1.3, z, s, x > 0 ? '#dfe8fb' : '#f1f3fb');
    b.cyl('#1c2740', 2.6, 2.7, 0.4, 0, 0, 0, 8); b.box('#24345c', 3.5, 2.3, 2, 0, 0.4, -0.3); b.box('#121a2e', 2.9, 1.3, 0.2, 0, 1.2, 0.72); b.box('!#ffe9b5', 2.7, 1.1, 0.06, 0, 1.3, 0.8);
    b.box('#7aa7ff', 3.9, 0.22, 0.95, 0, 1.02, 1.05); for (let i = 0; i < 8; i++) b.box(i % 2 ? '#f5f1e6' : '#4f7fe8', 0.5, 0.08, 1.4, -1.75 + i * 0.5, 2.72, 1.15, { rx: 0.42 });
    const cov = ['#ff5a4d', '#ffd24a', '#7aa7ff', '#f5f1e6', '#50c8a0', '#ff9a3d']; for (let i = 0; i < 6; i++) { b.box(cov[i], 0.36, 0.5, 0.05, -1.25 + i * 0.5, 1.26, 1.2, { rx: -0.25 }); b.box(cov[5 - i], 0.34, 0.5, 0.05, -1.05 + i * 0.42, 1.75, 0.86); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(cov[(i + s + 3) % 6], 0.06, 0.52, 0.4, s * 1.8, 0.7 + i * 0.62, -0.3, { ry: 0 });
    b.cyl('#7aa7ff', 0.12, 0.16, 0.7, 0, 2.95, -0.4, 6); b.person(-0.9, 0.4, 2, { s: 0.92, c: '#1d1d22', ry: PI - 0.2 }); b.person(1.9, 0.4, 1.5, { s: 0.9, c: '#ff5a4d', leg: '#3c4a66', ry: -2.3 });
    const globe = part(g, q => { q.ico('#16264e', 1.25, 0, 0, 0, 2); const r = rng(4); for (let i = 0; i < 130; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); if (sin(a * 2 + u * 3) + sin(a * 3 - u * 5) > 0.1) q.box('!#a9c6ff', 0.09, 0.09, 0.09, cos(a) * s * 1.26, u * 1.26, sin(a) * s * 1.26); } q.ico('!#ff5a4d', 0.12, 0.7, 0.75, 0.8, 0); }, 0, 4.9, -0.4);
    const ring = part(g, q => q.ring('#f5f1e6', 1.75, 0.045, 0, 0, 0, 30, { rx: PI / 2 }), 0, 4.9, -0.4), waves = [0, 1, 2].map(() => part(g, q => q.ring('!#7aa7ff', 1, 0.03, 0, 0, 0, 24, { rx: PI / 2 }), 0, 6.2, -0.4)); halo(g, '#7aa7ff', 6, 0, 4.9, -0.4, 0.35);
    return t => { globe.rotation.y = t * 0.4; ring.rotation.set(0.35, 0, sin(t * 0.5) * 0.15); waves.forEach((w, i) => { const u = (t * 0.3 + i / 3) % 1; w.position.y = 6.2 + u * 1.7; w.scale.set(0.3 + u, 1, 0.3 + u); w.visible = u < 0.9; }); };
  },
  snooze({ b, g }) {
    b.island(5.4, '#28343f', '#1a2630', { n: 15 }); const arch = '#3d4c5b';
    for (let i = 0; i < 11; i++) { const a = i / 10 * PI; b.box(i % 2 ? arch : '#4c5d6d', 1.05, 0.7, 2.4, cos(a) * 2.5, sin(a) * 2.6, -3, { rz: a - PI / 2 }); } b.box('#0b1218', 4.4, 2.7, 0.3, 0, 0, -4); b.ico('#0b1218', 2.2, 0, 1.6, -4, 1, { s: [1, 0.8, 0.12] });
    b.ico('#2b3a46', 3.6, 0, 0.3, -4.4, 1, { s: [1.25, 0.95, 0.35], j: 0.3 });
    for (const s of [-1, 1]) b.box('#c7d0d3', 0.1, 0.1, 9, s * 0.62, 0.08, 0.2); for (let i = 0; i < 12; i++) b.box('#6b5140', 1.9, 0.07, 0.28, 0, 0.02, -4 + i * 0.75);
    b.box('#56666f', 1.9, 0.55, 6, 2.9, 0, 0.6); b.box('!#ffd24a', 0.14, 0.03, 6, 2.02, 0.55, 0.6); b.box('#8a5f3c', 0.6, 0.12, 1.7, 3.2, 0.95, 0.9); for (const z of [0.3, 1.5]) b.box('#42515a', 0.5, 0.42, 0.1, 3.2, 0.55, z);
    b.cyl('#c7d0d3', 0.06, 0.06, 2.4, 2.6, 0.55, 3, 5); b.box('#ff7a1a', 1.2, 0.4, 0.1, 2.6, 2.8, 3); b.box('!#fff3d8', 0.8, 0.1, 0.12, 2.6, 2.95, 3); b.person(3.2, 0.62, 0.9, { sit: 1, ry: -PI / 2, s: 0.95 });
    for (const [x, z, h] of [[-3.8, -1, 1.5], [-4, 1.2, 1.1], [-3, 3, 1.3]]) b.tree(x, 0, z, h, '#35615d');
    const train = part(g, q => { for (let c = 0; c < 3; c++) { const z = -c * 2.35; q.box(c ? '#dfe5e2' : '#eef1ec', 1.5, 1.35, 2.2, 0, 0.3, z); q.box('#ff7a1a', 1.54, 0.16, 2.22, 0, 0.62, z); q.box('#aeb9b8', 1.2, 0.14, 2, 0, 1.65, z); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) q.box('!#ffe2a1', 0.04, 0.42, 0.42, s * 0.76, 0.98, z - 0.62 + k * 0.62); for (const y of [-0.6, 0.6]) q.box('#27333b', 1.2, 0.3, 0.5, 0, 0.05, z + y); } q.box('#17232c', 1.2, 0.5, 0.06, 0, 0.98, 1.11); for (const s of [-1, 1]) q.ico('!#fff6dc', 0.13, s * 0.48, 0.52, 1.12, 0); }, 0, 0.1, 0);
    halo(train, '#ffe2a1', 2.6, 0, 0.6, 1.4, 0.6);
    const moon = part(g, q => { q.ico('!#ffe6b8', 1.25, 0, 0, 0, 2); for (const s of [-1, 1]) { q.ico('#ff9a3d', 0.42, s * 0.85, 1.05, 0, 1, { s: [1, 0.7, 1], rz: -s * 0.7 }); } q.cyl('#ff9a3d', 0.08, 0.08, 0.4, 0, 1.2, 0, 5); q.box('#7a3d16', 0.09, 0.75, 0.06, 0, 0, 1.22, { rz: 0 }); q.box('#7a3d16', 0.09, 0.55, 0.06, 0, 0, 1.22, { rz: -1.9 }); }, -2.1, 6, -1.2); halo(moon, '#ffcf80', 5, 0, 0, 0, 0.45);
    const z3 = [0, 1, 2].map(i => part(g, q => { q.box('!#ffdca0', 0.42, 0.08, 0.08, 0, 0.36, 0); q.box('!#ffdca0', 0.42, 0.08, 0.08, 0, 0, 0); q.box('!#ffdca0', 0.5, 0.08, 0.08, 0, 0.18, 0, { rz: 0.75 }); }));
    return t => { const u = (t * 0.09) % 1, e = u < 0.4 ? 1 - (1 - u / 0.4) ** 3 : u < 0.7 ? 1 : 1 + ((u - 0.7) / 0.3) ** 2; train.position.z = -5 + e * 6.6; train.scale.setScalar(u > 0.94 ? max(0.01, (1 - u) / 0.06) : min(1, u * 14 + 0.01)); const ringing = u > 0.36 && u < 0.62; moon.rotation.z = ringing ? sin(t * 26) * 0.09 : sin(t * 0.6) * 0.05; z3.forEach((m, i) => { const v = (t * 0.28 + i / 3) % 1; m.position.set(3.2 + sin(v * 5) * 0.25, 2.2 + v * 2.3, 0.9); m.scale.setScalar(ringing ? 0.01 : 0.4 + v * 0.9); }); };
  },
  lingala({ b, g }) {
    b.island(5.5, '#3d8b4e', '#6d3f2b', { n: 15 });
    const river = []; for (let i = 0; i < 12; i++) { const u = i / 11, z = -5 + u * 10; river.push([sin(u * 6) * 1.35, z]); }
    river.slice(1).forEach(([x, z], i) => { const [x0, z0] = river[i], a = Math.atan2(x - x0, z - z0); b.box(i % 2 ? '#2aa7a0' : '#38b8ad', 2.1, 0.12, hypot(x - x0, z - z0) + 0.35, (x + x0) / 2, 0.02, (z + z0) / 2, { ry: a }); });
    for (const [x, z, h, l] of [[-3.6, -2, 3, 0.7], [-4.1, 0.4, 2.4, -0.4], [3.7, -1.4, 3.2, -0.7], [3.4, 2.5, 2.3, 0.5], [-2.7, 3.1, 2.1, -0.4], [2.7, -3.6, 2.6, 0.3]]) b.palm(x, 0, z, h, l, x > 0 ? '#3aa65a' : '#2c8f58');
    const hut = (x, z, s) => { const q = new Builder(6); q.cyl('#c9744a', 0.8, 0.85, 0.9, 0, 0, 0, 9); q.cone('#e2b65c', 1.25, 1, 0, 0.85, 0, 9, { j: 0.06 }); q.box('#3a2018', 0.34, 0.6, 0.1, 0, 0, 0.82); b.put(q, x, 0, z, -x * 0.3, s); }; hut(-3, 0.9, 0.95); hut(3.2, 0.7, 1.1); hut(-2.4, -3.3, 0.8);
    // stones you cross the river on, one for each of the five levels
    for (let i = 0; i < 5; i++) b.cyl(['#c8ff3d', '#e6f06b', '#ffd24a', '#ff9a3d', '#ff6a3d'][i], 0.36, 0.42, 0.25, -1.7 + i * 0.85, 0.1, 1.45 - i * 0.12, 7, { ry: i });
    b.person(-2.1, 0.05, 2.1, { ry: 1.4, arm: 1 }); b.person(2.5, 0.05, 1.7, { ry: -1.4, c: '#ff6a3d', leg: '#1f5f8a', arm: 0.8 });
    const boat = part(g, q => { q.box('#7a4426', 0.5, 0.22, 1.5, 0, 0, 0); q.cone('#7a4426', 0.35, 0.6, 0, 0.11, 0.7, 4, { rx: PI / 2, ry: 0, s: [1, 1, 0.45] }); q.cone('#7a4426', 0.35, 0.6, 0, 0.11, -0.7, 4, { rx: -PI / 2, s: [1, 1, 0.45] }); q.person(0, 0.15, -0.1, { sit: 1, s: 0.72, c: '#ffd24a' }); });
    const talk = (c, x, y, z, flip) => part(g, q => { q.box(c, 1.7, 0.95, 0.22, 0, 0, 0); q.cone(c, 0.24, 0.5, flip * 0.45, 0.06, 0, 4, { rx: PI }); for (let i = 0; i < 3; i++) q.box('#17322b', [1.15, 0.8, 1][i], 0.11, 0.26, -0.1 + i * 0.04, 0.22 + i * 0.22, 0); }, x, y, z); const t1 = talk('#c8ff3d', -1.8, 2.6, 2, -1), t2 = talk('#fff6e2', 2.1, 2.9, 1.7, 1); halo(g, '#c8ff3d', 4.5, -1.8, 3, 1.9, 0.18);
    return t => { const u = (t * 0.055) % 1, z = -4.6 + u * 9.2, x = sin((z + 5) / 10 * 6) * 1.35; boat.position.set(x, 0.18 + sin(t * 2) * 0.03, z); boat.rotation.y = Math.atan2(cos((z + 5) / 10 * 6) * 0.81, 1); boat.scale.setScalar(min(1, u * 15 + 0.01, (1 - u) * 15 + 0.01)); const a = max(0, sin(t * 0.9)), c = max(0, -sin(t * 0.9)); t1.scale.setScalar(0.62 + a * 0.45); t2.scale.setScalar(0.62 + c * 0.45); t1.position.y = 2.5 + a * 0.2; t2.position.y = 2.8 + c * 0.2; };
  },
  swft({ b, g }) {
    b.island(5.3, '#48666a', '#2c3d43', { n: 14 }); for (let i = 0; i < 9; i++) { const a = b.rand(0, TAU); b.rock(cos(a) * 4.4, 0, sin(a) * 4.2, b.rand(0.5, 1), '#3c5358'); }
    b.ico('#54757a', 2.3, -0.4, -0.7, -0.7, 1, { s: [1.3, 0.7, 1.2], j: 0.25 });
    for (let i = 0; i < 6; i++) b.cyl(i % 2 ? '#ff5a1f' : '#f8efe2', 1.12 - i * 0.12 - 0.11, 1.12 - i * 0.12, 0.85, -0.4, 0.6 + i * 0.85, -0.7, 9); b.cyl('#22323a', 0.85, 0.75, 0.2, -0.4, 5.7, -0.7, 9); b.cyl('!#fff0c8', 0.45, 0.45, 0.8, -0.4, 5.9, -0.7, 7); b.cone('#ff5a1f', 0.8, 0.75, -0.4, 6.7, -0.7, 9); b.box('#22323a', 0.4, 0.75, 0.2, -0.4, 0.75, 0.42);
    // the studio below it
    b.box('#f8efe2', 2.4, 1.3, 1.6, 2.1, 0, 0.9); b.box('#ff5a1f', 2.7, 0.18, 1.9, 2.1, 1.3, 0.9); b.box('!#ffe2a8', 1, 0.7, 0.05, 1.7, 0.35, 1.72); b.box('#22323a', 0.42, 0.85, 0.06, 2.8, 0, 1.72);
    b.person(0.3, 0, 2.7, { ry: 0.8 }); const cam = new Builder(3); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; cam.limb('#1b272d', [0, 1, 0], [cos(a) * 0.42, 0, sin(a) * 0.42], 0.04, 0.03, 4); } cam.box('#1b272d', 0.36, 0.32, 0.6, 0, 1, 0); cam.cyl('#ff5a1f', 0.12, 0.14, 0.24, 0, 1.16, 0.3, 7, { rx: PI / 2 }); b.put(cam, 1, 0, 3.4, 0.8);
    b.box('#7a5a42', 0.9, 0.12, 2.6, -2.8, -0.02, 3.6, { ry: 0.5 });
    const beam = new THREE.Group(); beam.position.set(-0.4, 6.3, -0.7); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 9, 12, 1, true).rotateZ(PI / 2).translate(4.6, 0, 0), new THREE.MeshBasicMaterial({ color: '#ffdc9c', transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); beam.add(cone); g.add(beam); halo(g, '#ffd08a', 4.5, -0.4, 6.3, -0.7, 0.7);
    const boats = [0, 1, 2].map(i => part(g, q => { q.box('#7a4426', 0.45, 0.2, 1, 0, 0, 0); q.cyl('#e9ddc8', 0.03, 0.03, 1, 0, 0.2, 0, 4); q.add(new THREE.ConeGeometry(0.5, 0.9, 3), ['#ffd24a', '#7fd6c0', '#ff8f6b'][i], 0, 0.8, 0.05, { s: [0.15, 1, 0.8] }); q.ico('!#ffe2a8', 0.08, 0, 0.35, 0.45, 0); }));
    return t => { beam.rotation.y = -t * 0.55; boats.forEach((m, i) => { const a = i / 3 * TAU + t * 0.12; m.position.set(cos(a) * 6.3, -0.6 + sin(t + i) * 0.12, sin(a) * 6.1); m.rotation.y = -a; }); };
  },
  bbme({ b, g }) {
    b.island(5.3, '#4a3b3b', '#2d2629', { n: 13 }); const plate = (r, h, c, x, y, z) => { b.cyl(c, r, r * 1.02, h, x, y, z, 12); b.cyl('#201b1e', r * 0.72, r * 0.72, h + 0.03, x, y, z, 12); b.cyl('#8f9296', r * 0.2, r * 0.2, h + 0.07, x, y, z, 8); };
    let y = 0; [[3.4, 0.7, '#5c5257'], [2.85, 0.65, '#ff5b50'], [2.35, 0.65, '#4a4247'], [1.9, 0.6, '#ffd24a'], [1.5, 0.6, '#5c5257'], [1.1, 0.55, '#ff5b50']].forEach(([r, h, c]) => { plate(r, h, c, -0.5, y, -0.7); y += h; });
    b.person(-0.5, y + 0.05, -0.7, { s: 1.1, arm: 2.75, c: '#ff5b50', leg: '#17161a', wide: 0.12 });
    // six steps up the plates: one for each package
    for (let i = 0; i < 6; i++) { const a = 0.15 + i * 0.33, r = 3.9 - i * 0.44; b.box('#f3eadb', 0.7, 0.16, 0.5, -0.5 + sin(a) * r, 0.3 + i * 0.58, -0.7 + cos(a) * r, { ry: a }); }
    const bell = new Builder(4); bell.ico('#2b262a', 0.62, 0, 0.55, 0, 1); bell.ring('#8f9296', 0.36, 0.09, 0, 1.2, 0, 10); bell.box('#ff5b50', 0.4, 0.4, 0.05, 0, 0.36, 0.58); b.put(bell, 3.4, 0, 2.2, 0.3); b.put(bell, -3.7, 0, 2.6, -0.4, 0.75);
    b.person(2, 0, 3.6, { ry: PI + 0.3, c: '#e9e2d4' }); b.box('#8a5f3c', 1.7, 0.16, 0.6, -2.1, 0.5, 3.7, { ry: 0.3 }); for (const s of [-1, 1]) b.box('#201b1e', 0.12, 0.5, 0.5, -2.1 + s * 0.65, 0, 3.7 - s * 0.2, { ry: 0.3 });
    const bar = part(g, q => { q.cyl('#c9ccd0', 0.06, 0.06, 4.2, 0, -2.1, 0, 6); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.cyl(['#ff5b50', '#ffd24a', '#3f373c'][i], 0.72 - i * 0.14, 0.72 - i * 0.14, 0.16, 0, s * (1.45 + i * 0.2) - 0.08, 0, 12); }); bar.rotation.z = PI / 2; halo(g, '#ff7a66', 6, -0.5, y + 2, -1.2, 0.3);
    return t => { const u = max(0, sin(t * 1.3)); bar.position.set(-0.5, y + 1.68 + u * 0.12, -0.7); bar.rotation.x = t * 0.2; };
  },
  roller({ b, g }) {
    b.island(5.4, '#1f2733', '#181d27', { n: 16 });
    const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; pts.push(new THREE.Vector3(sin(a) * 4.1, 1 + sin(a * 2 + 0.6) * 0.75, sin(a * 2) * 2.3 + cos(a) * 0.9)); }
    const curve = new THREE.CatmullRomCurve3(pts.slice(0, -1), true), T = new THREE.Vector3(), Pt = new THREE.Vector3();
    for (let i = 0; i < 84; i++) { const u = i / 84; curve.getPointAt(u, Pt); curve.getTangentAt(u, T); const ry = Math.atan2(T.x, T.z), rx = -Math.asin(T.y); b.box('#39414f', 1.25, 0.12, 0.42, Pt.x, Pt.y, Pt.z, { ry, rx }); if (i % 3 === 0) b.box('!#ffb02e', 0.08, 0.03, 0.26, Pt.x, Pt.y + 0.12, Pt.z, { ry, rx }); for (const s of [-1, 1]) b.box(i % 2 ? '#ff5a2e' : '#f3eadb', 0.1, 0.14, 0.42, Pt.x + cos(ry) * s * 0.64, Pt.y + 0.05, Pt.z - sin(ry) * s * 0.64, { ry, rx }); if (i % 7 === 0) b.cyl('#2c3341', 0.12, 0.2, max(0.1, Pt.y), Pt.x, 0, Pt.z, 5); }
    for (let i = 0; i < 9; i++) { const x = -3.9 + i * 0.95, h = 1.6 + abs(sin(i * 2.3)) * 2.6; b.box(['#2a3547', '#33405a', '#242d3d'][i % 3], 0.8, h, 0.7, x, 0, -3.7 - (i % 2) * 0.5); for (let k = 0; k < h * 2 - 1; k++) if ((k + i) % 3) b.box('!#ffcf73', 0.12, 0.14, 0.02, x + (k % 2 ? 0.18 : -0.18), 0.4 + k * 0.45, -3.34 - (i % 2) * 0.5); }
    b.person(0, 0, 4.1, { ry: 2.5, c: '#ff8a00' }); b.box('#11151c', 0.3, 0.22, 0.4, 0.28, 1.05, 3.8, { ry: 2.5 });
    const bike = part(g, q => { for (const z of [-0.42, 0.45]) { q.ring('#0d1015', 0.25, 0.085, 0, 0.32, z, 12, { ry: PI / 2 }); } q.box('#ff5a2e', 0.2, 0.26, 0.6, 0, 0.42, 0.02); q.box('#1a1f29', 0.18, 0.1, 0.44, 0, 0.66, -0.26); q.box('#ff5a2e', 0.22, 0.24, 0.24, 0, 0.6, 0.32, { rx: -0.4 }); q.ico('!#fff2cf', 0.09, 0, 0.62, 0.53, 0); q.ico('!#ff3b2e', 0.06, 0, 0.66, -0.52, 0); q.limb('#17161a', [0, 0.72, -0.22], [0, 1.12, 0.02], 0.15, 0.15, 6); q.ico('#f3eadb', 0.16, 0, 1.28, 0.1, 1); for (const s of [-1, 1]) q.limb('#17161a', [s * 0.14, 1.05, 0], [s * 0.18, 0.78, 0.34], 0.05, 0.045); }); bike.scale.setScalar(1.15); halo(bike, '#ffe2a8', 2.2, 0, 0.6, 0.9, 0.6);
    const car = part(g, q => { q.box('#2ec4b6', 0.72, 0.24, 1.35, 0, 0.16, 0); q.box('#17313a', 0.6, 0.22, 0.66, 0, 0.4, -0.08); for (const s of [-1, 1]) { for (const z of [-0.42, 0.42]) q.cyl('#0d1015', 0.17, 0.17, 0.12, s * 0.36, 0.17, z, 8, { rz: PI / 2, }); q.ico('!#fff2cf', 0.07, s * 0.24, 0.28, 0.68, 0); q.box('!#ff3b2e', 0.16, 0.06, 0.02, s * 0.24, 0.27, -0.69); } });
    const go = (m, u) => { curve.getPointAt(u % 1, Pt); curve.getTangentAt(u % 1, T); m.position.copy(Pt); m.position.y += 0.12; m.rotation.set(-Math.asin(T.y), Math.atan2(T.x, T.z), 0, 'YXZ'); };
    return t => { go(bike, t * 0.075); go(car, t * 0.075 + 0.93); };
  },
  blurred({ b, g }) {
    b.island(5.2, '#3b2440', '#281a30', { n: 16 }); const floor = ['#ff4f86', '#ffd9c0', '#8f3a78', '#f7a0b8'];
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (hypot(x, z) < 3.6) { const lit = (x * 3 + z * 5 + 40) % 7 === 0; b.box((lit ? '!' : '') + floor[(x * 2 + z + 20) % 4], 0.92, 0.14, 0.92, x * 0.96, 0, z * 0.96); }
    // flower arch
    for (let i = 0; i <= 16; i++) { const a = i / 16 * PI, x = cos(a) * 1.9, y = 0.9 + sin(a) * 2.4; b.ico(['#ffd9e2', '#ff7fa5', '#fff4ea', '#5fae86'][i % 4], 0.36, x, i === 0 || i === 16 ? 0.5 : y, -3.5, 0, { ry: i, j: 0.1 }); } for (const s of [-1, 1]) b.cyl('#fff4ea', 0.1, 0.1, 1.2, s * 1.9, 0, -3.5, 6);
    b.box('#201526', 1.8, 0.9, 0.7, 3.1, 0.1, -2.2, { ry: -0.7 }); b.box('!#ff4f86', 1.5, 0.08, 0.05, 2.87, 0.5, -1.9, { ry: -0.7 }); b.person(3.35, 0.1, -2.6, { ry: -0.7, c: '#17161a', arm: 1 }); for (const [x, z] of [[4.3, -1], [1.9, -3.6]]) { b.box('#17121c', 0.7, 1.8, 0.6, x, 0, z, { ry: -0.7 }); }
    for (const [x, z] of [[-3.9, 1.7], [-3.5, -1.8], [3.8, 2]]) { b.cyl('#fff4ea', 0.6, 0.72, 0.75, x, 0, z, 9); b.ico('#ff7fa5', 0.2, x, 0.95, z, 0); b.ico('!#ffd9a0', 0.07, x + 0.25, 0.9, z, 0); }
    const pair = part(g, q => { q.person(-0.24, 0, 0, { ry: PI / 2, c: '#1b1720', leg: '#1b1720', arm: 1.1 }); q.cone('#fff8f0', 0.48, 1, 0.28, 0, 0, 9); q.person(0.28, 0, 0, { ry: -PI / 2, c: '#fff8f0', leg: '#fff8f0', arm: 1.1, skin: '#8a5a3c' }); }, 0, 0.14, 0);
    const guests = [0, 1, 2, 3, 4].map(i => { const a = 0.5 + i * 0.62; return part(g, q => q.person(0, 0, 0, { c: ['#ffd24a', '#5bc0be', '#ff7a5e', '#b7e07a', '#7aa7ff'][i], ry: 0, arm: 2.2, s: 0.92 }), cos(a) * 2.6, 0.14, sin(a) * 2.6); });
    const ball = part(g, q => { q.ico('#e9eef2', 0.95, 0, 0, 0, 2, { tint: 0.3 }); q.ico('!#ffffff', 0.12, 0.6, 0.55, 0.55, 0); q.ico('!#ffd0e0', 0.1, -0.7, 0.2, 0.6, 0); }, 0, 5.2, 0);
    part(g, q => { const c = new THREE.Shape(); c.absarc(0, 0, 1.9, 0.879, TAU - 0.879, false); c.absarc(0.7, 0, 1.55, TAU - 1.234, 1.234, true); q.add(new THREE.ExtrudeGeometry(c, { depth: 0.4, bevelEnabled: false, curveSegments: 9 }), '!#ffe9cf', 0, 0, 0, { rz: PI / 2 }); q.box('#c9b8c8', 0.04, 1.2, 0.04, 0, -3, 0.2); }, 0, 8.9, -0.2); halo(g, '#ff9fc0', 9, 0, 7, 0, 0.3);
    const beams = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.75, 5, 9, 1, true).translate(0, -2.5, 0), new THREE.MeshBasicMaterial({ color: ['#ff4f86', '#ffd24a', '#5bc0be', '#ff9f7a'][i], transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); m.position.set(0, 5.2, 0); g.add(m); return m; });
    return t => { ball.rotation.y = t * 0.6; pair.rotation.y = t * 0.45; guests.forEach((m, i) => { m.position.y = 0.14 + abs(sin(t * 3 + i)) * 0.22; m.rotation.y = -PI / 2 - (0.5 + i * 0.62) + sin(t * 1.5 + i) * 0.4 + PI; }); beams.forEach((m, i) => { m.rotation.set(sin(t * 0.7 + i * 1.6) * 0.55, 0, cos(t * 0.6 + i * 1.6) * 0.55); }); };
  },
  fizz({ b, g }) {
    b.island(5.2, '#e8d6a8', '#2f6f86', { n: 14 }); for (const [x, z, h, c] of [[-3.3, 1.4, 1.5, '#ff7a6a'], [-3.8, -0.8, 1.1, '#ffb14a'], [3.4, 1.7, 1.3, '#ff7a6a'], [3.7, -1.3, 1.7, '#e85d8a'], [-1.9, 3.5, 0.9, '#ffb14a']]) for (let i = 0; i < 5; i++) b.limb(c, [x, 0, z], [x + cos(i * 1.4) * h * 0.45, h * (0.7 + i % 2 * 0.35), z + sin(i * 1.4) * h * 0.4], 0.14, 0.07);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; b.cone('#3fae8d', 0.12, 0.9 + i % 3 * 0.5, cos(a) * 4.4, 0, sin(a) * 4.2, 4, { rz: sin(i) * 0.25 }); }
    // the bottle
    b.cyl('#3fa9d8', 1.45, 1.45, 3.9, 0, 0.1, 0, 14); b.cyl('#2c86b5', 1.5, 1.5, 0.5, 0, 0.05, 0, 14); b.cyl('#8fd3ff', 0.85, 1.45, 0.9, 0, 4, 0, 14); b.cyl('#f7fbff', 0.9, 0.9, 0.95, 0, 4.9, 0, 14); b.cyl('#ff7a6a', 0.55, 0.6, 0.35, 0, 5.85, 0, 10); b.ring('#f7fbff', 1.49, 0.06, 0, 3.55, 0, 20, { rx: PI / 2 }); b.box('!#e9fbff', 0.62, 2.1, 0.06, 0, 1.2, 1.42); for (let i = 0; i < 5; i++) b.ico('#3fa9d8', 0.07 + i % 2 * 0.04, sin(i * 2) * 0.16, 1.45 + i * 0.38, 1.46, 0);
    b.person(2.1, 0, 2.6, { ry: -2.4, c: '#ffb14a' });
    const N = 34, bub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, LITE ? 3 : 5), new THREE.MeshStandardMaterial({ roughness: .05, metalness: .1, color: '#dff6ff', emissive: '#4f9fc4', transparent: true, opacity: 0.72, flatShading: true }), N), mt = new THREE.Matrix4(), r = rng(6), bs = Array.from({ length: N }, (_, i) => ({ a: r() * TAU, d: i % 3 ? 1.7 + r() * 2.4 : r() * 0.5, s: 0.1 + r() * 0.26, o: r(), v: 0.07 + r() * 0.07, top: i % 3 ? 0 : 5.9 })); bub.frustumCulled = false; g.add(bub);
    const fish = [0, 1, 2, 3, 4].map(i => part(g, q => { q.ico(['#ff7a6a', '#ffd24a'][i % 2], 0.24, 0, 0, 0, 0, { s: [0.45, 0.8, 1.3] }); q.cone(['#ff7a6a', '#ffd24a'][i % 2], 0.2, 0.3, 0, 0, -0.55, 3, { rx: PI / 2, s: [0.4, 1, 1] }); })); halo(g, '#8fd3ff', 9, 0, 3.4, -1, 0.28);
    return t => { bs.forEach((q, i) => { const u = (t * q.v + q.o) % 1, s = q.s * sin(min(1, u * 5) * PI / 2) * (u > 0.93 ? 0.01 : 1); mt.makeScale(s, s, s).setPosition(cos(q.a + u * 2) * (q.d + (q.top ? u * 1.6 : 0)), q.top + u * (q.top ? 3.6 : 7.5), sin(q.a + u * 2) * (q.d + (q.top ? u * 1.6 : 0))); bub.setMatrixAt(i, mt); }); bub.instanceMatrix.needsUpdate = true; fish.forEach((m, i) => { const a = t * 0.35 + i * 0.4; m.position.set(cos(a) * 3.1, 2.2 + i * 0.25 + sin(t + i) * 0.2, sin(a) * 3.1); m.rotation.y = -a; }); };
  },
  finish({ b, g }) {
    b.island(5.2, '#d9d3c7', '#4a5872', { n: 15 }); b.cyl('#c4beb4', 1.5, 1.6, 0.3, 0, 0, 0, 12);
    const cols = ['#e4572e', '#f2c14e', '#4f8cff', '#76b39d', '#f3eadb', '#2f3e58', '#d98c6a', '#9fb7d9', '#b8485a', '#c9ccd0'], vessel = k => { const q = new Builder(k + 1), c = cols[k % 10]; if (k % 4 === 0) { q.cyl(c, 0.17, 0.2, 0.5, 0, 0, 0, 8); q.cyl('#e9e4da', 0.1, 0.17, 0.14, 0, 0.5, 0, 8); } else if (k % 4 === 1) { q.cyl(c, 0.24, 0.17, 0.36, 0, 0, 0, 8); q.ring(c, 0.13, 0.035, 0.26, 0.19, 0, 8); } else if (k % 4 === 2) { q.cyl(c, 0.3, 0.16, 0.26, 0, 0, 0, 9); } else { q.ico(c, 0.24, 0, 0.22, 0, 1); q.cyl(c, 0.09, 0.12, 0.22, 0, 0.4, 0, 7); } return q; };
    // two curved walls of shelves, open at the front
    for (let i = 0; i < 13; i++) { const a = PI * 0.86 + i / 12 * PI * 1.28, x = cos(a) * 4, z = sin(a) * 4, ry = -a - PI / 2 + PI; b.box('#34466a', 0.96, 5.4, 0.12, x * 1.08, 0, z * 1.08, { ry }); for (let f = 0; f < 5; f++) { b.box('#5b75a8', 1, 0.1, 0.62, x, 0.45 + f * 1.02, z, { ry }); for (const o of [-0.24, 0.24]) { const p = -sin(a) * o, d = cos(a) * o; if ((i * 3 + f * 5 + (o > 0)) % 9) b.put(vessel(i * 7 + f * 3 + (o > 0 ? 1 : 0)), x * 0.98 + p, 0.55 + f * 1.02, z * 0.98 + d, ry); } } }
    b.person(1.2, 0, 2.7, { ry: PI + 0.5, c: '#4f8cff' }); b.box('#7a5a42', 0.5, 3.3, 0.08, -2.5, 0, -1.6, { rx: -0.2, ry: 0.9 });
    const wheel = part(g, q => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; q.box(cols[i % 10], 0.5, 0.07, 0.72, cos(a) * 1.75, 0, sin(a) * 1.75, { ry: -a + PI / 2 }); } }, 0, 1.1, 0), hero = part(g, q => { q.cyl('#f3eadb', 0.55, 0.62, 1.5, 0, 0, 0, 12); q.cyl('#4f8cff', 0.63, 0.63, 0.5, 0, 0.3, 0, 12); q.cyl('#c9ccd0', 0.32, 0.55, 0.35, 0, 1.5, 0, 12); q.cyl('#2f3e58', 0.35, 0.35, 0.32, 0, 1.85, 0, 10); }, 0, 1.5, 0); halo(g, '#a9c6ff', 5.5, 0, 2.5, 0, 0.35);
    const fly = Array.from({ length: 8 }, (_, i) => { const m = vessel(i * 3 + 1).mesh(); g.add(m); return m; });
    return t => { wheel.rotation.y = t * 0.3; hero.rotation.y = -t * 0.5; hero.position.y = 1.5 + sin(t) * 0.1; fly.forEach((m, i) => { const a = i / 8 * TAU + t * 0.18; m.position.set(cos(a) * 2.6, 5.2 + sin(t * 0.8 + i * 1.3) * 0.7, sin(a) * 2.6); m.rotation.set(t * 0.3 + i, t * 0.4, 0); }); };
  },
  spice({ b, g }) {
    b.island(5.4, '#d98f35', '#7c3a22', { m: 'sand' }); for (const [x, z, r, c, h] of [[-2.7, -2.1, 2.2, '#c8402b', 0.95], [2.5, -2.6, 2.3, '#e8a92f', 1.05], [0.2, -3.4, 2.1, '#8d3b22', 1.3], [-3.6, 1.2, 1.4, '#e8a92f', 0.7], [3.7, 0.9, 1.3, '#f3eadb', 0.8]]) b.add(new THREE.ConeGeometry(r, r * h * 1.25, 44, 12).translate(0, r * h * 0.6, 0), c, x, -0.1, z, { j: 0.22, tint: 0.07, m: 'sand' });
    const jar = (c, x, z, s, ry) => { const q = new Builder(5); q.cyl(c, 0.5, 0.5, 0.95, 0, 0.08, 0, 10); q.cyl('#f3eadb', 0.53, 0.53, 0.4, 0, 0.3, 0, 10); q.cyl('#2b1d18', 0.46, 0.46, 0.3, 0, 1.05, 0, 10); q.box(c, 0.3, 0.2, 0.03, 0, 0.4, 0.53); b.put(q, x, 0, z, ry, s); }; jar('#c8402b', -1.7, 1.9, 1.3, 0.3); jar('#e8a92f', 1.9, 2.2, 1.1, -0.3); jar('#6d8f3a', 2.9, 3, 0.8, -0.5); jar('#8d3b22', -2.8, 2.9, 0.85, 0.5);
    // a small caravan crossing the dunes
    const camel = q => { const f = '#b9824c'; q.ico(f, 0.42, 0, 0.95, 0, 1, { s: [0.72, 0.75, 1.25] }); q.ico(f, 0.24, 0, 1.3, -0.05, 0); for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) q.limb(f, [s * 0.16, 0.8, z], [s * 0.16, 0, z], 0.07, 0.05); q.limb(f, [0, 1, 0.42], [0, 1.45, 0.72], 0.12, 0.09); q.ico(f, 0.15, 0, 1.52, 0.82, 0, { s: [0.8, 0.8, 1.4] }); q.box('#c8402b', 0.62, 0.3, 0.42, 0, 0.95, -0.05); };
    const cars = [0, 1, 2].map(i => part(g, camel, 0, 0, 0, i + 1));
    const globe = part(g, q => { const r = rng(8), c = ['#c8402b', '#e8a92f', '#f3eadb', '#8d3b22', '#6d8f3a']; for (let i = 0; i < 330; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u), land = sin(a * 2 + u * 2) + cos(a * 3 - u * 4) > 0; q.ico(land ? c[i % 5] : '#f3eadb', land ? 0.13 : 0.06, cos(a) * s * 1.7, u * 1.7, sin(a) * s * 1.7, 0); } }, 0, 5.1, -0.6), hg = halo(g, '#ffbe5c', 7, 0, 5.1, -0.8, 0.4);
    const grains = dust(g, 110, '#ffcf80', 0.2, r => { const h = r(); const a = h * 14 + r() * 0.8; return [cos(a) * (0.3 + h * 1.2), 0.5 + h * 3.4, -0.6 + sin(a) * (0.3 + h * 1.2)]; });
    return t => { globe.rotation.y = t * 0.35; grains.rotation.y = 0; grains.position.y = sin(t * 0.8) * 0.12; hg.material.opacity = 0.35 + sin(t) * 0.06; cars.forEach((m, i) => { const a = t * 0.1 + i * 0.42; m.position.set(cos(a) * 4.3, 0.02 + abs(sin(t * 3 + i)) * 0.05, 0.4 + sin(a) * 3.7); m.rotation.y = -a; }); };
  },

  // ---- smaller vignettes
  bklyn({ b, g }) {
    b.island(3.8, '#5b4334', '#33292a'); b.box('#2b1d18', 5.5, 0.08, 1.5, 0, 0.02, 1.7); for (const x of [-1.9, 1.9]) { for (const s of [-1, 1]) b.box('#a9704a', 0.36, 3.7, 0.5, x + s * 0.42, 0, 0); b.box('#a9704a', 1.3, 0.4, 0.55, x, 3.4, 0); b.box('#a9704a', 1.2, 0.3, 0.5, x, 1.7, 0); }
    b.box('#d9b98a', 7, 0.18, 1, 0, 1.25, 0); for (const z of [-0.4, 0.4]) for (let i = 0; i < 24; i++) { const f = x => abs(x) > 1.9 ? 3.6 - (abs(x) - 1.9) * 1.45 : 1.7 + (x / 1.9) ** 2 * 1.9, x0 = -3.4 + i * 6.8 / 24, x1 = x0 + 6.8 / 24; b.limb('#c9ccd0', [x0, f(x0), z], [x1, f(x1), z], 0.05, 0.05, 4); if (i % 2) b.limb('#c9ccd0', [x0, f(x0), z], [x0, 1.4, z], 0.025, 0.025, 3); }
    b.box('#c9ccd0', 1.3, 1.1, 0.9, 0, 1.43, 0); b.box('#2b2b2f', 1.36, 0.18, 0.95, 0, 2.5, 0); b.cyl('#2b2b2f', 0.16, 0.16, 0.2, 0, 1.62, 0.55, 8); b.box('!#ffcf80', 0.2, 0.1, 0.02, 0.4, 2.2, 0.46);
    const drip = part(g, q => q.cyl('#4a2a1a', 0.07, 0.1, 1.5, 0, 0, 0, 6), 0, 0.12, 0.72), st = [0, 1, 2].map(i => part(g, q => q.ico('#f3eadb', 0.16, 0, 0, 0, 0)));
    return t => { drip.scale.x = drip.scale.z = 1 + sin(t * 8) * 0.15; st.forEach((m, i) => { const u = (t * 0.3 + i / 3) % 1; m.position.set(sin(u * 6 + i) * 0.2, 2.8 + u * 1.5, 0); m.scale.setScalar((1 - u) * 1.4 + 0.01); }); };
  },
  manna({ b, g }) {
    b.island(3.8, '#86ad82', '#5d6b5e'); b.ico('#6f7f75', 1.5, -0.6, 0.4, -1.4, 1, { s: [1.3, 1.1, 0.9], j: 0.3 }); b.cyl('#3fb0b5', 1.5, 1.5, 0.12, 0.5, 0, 1.2, 11); b.ring('#7d8c82', 1.55, 0.16, 0.5, 0.06, 1.2, 11, { rx: PI / 2 });
    for (const [x, z, h] of [[-2.7, 0.6, 1.8], [2.6, -1.2, 2], [2.9, 0.9, 1.3], [-2.2, -2, 1.7]]) b.tree(x, 0, z, h, '#5c9465'); b.person(-1.5, 0, 1.9, { ry: 1.6, c: '#f3eadb' });
    const bot = part(g, q => { q.cyl('#e9e4d8', 0.42, 0.46, 1.7, 0, -0.85, 0, 10); q.cyl('#7c9b78', 0.47, 0.47, 0.5, 0, -0.7, 0, 10); q.cyl('#7c9b78', 0.26, 0.4, 0.25, 0, 0.85, 0, 10); q.cyl('#33423a', 0.28, 0.28, 0.25, 0, 1.1, 0, 8); }, -0.35, 3.4, 0.3), w = part(g, q => { for (let i = 0; i < 8; i++) { const u = i / 7; q.cyl('#7fdce0', 0.13, 0.11, 0.5, u * 0.55 - 0.1, -u * 2.4 - 0.4, u * 0.3, 5); } }, 0.35, 2.9, 0.6); halo(g, '#c9f3ee', 3.5, 0.5, 0.6, 1.2, 0.3);
    return t => { bot.rotation.z = -2.05 + sin(t * 0.8) * 0.06; w.scale.x = w.scale.z = 1 + sin(t * 9) * 0.08; };
  },
  tal({ b, g }) {
    b.island(3.8, '#3d8d95', '#285d67'); const c = ['#e2cb62', '#ff7a5e', '#f3eadb', '#7aa7ff', '#5fb488', '#e2cb62'];
    const T = c.map((k, i) => part(g, q => { const s = 0.42 + i * 0.16; q.cyl(k, s * 0.62, s * 0.5, s * 2.1, 0, 0, 0, 10); q.cyl('#243a40', s * 0.64, s * 0.64, s * 0.24, 0, s * 2.1, 0, 10); q.cyl('#f3eadb', 0.05, 0.05, s * 0.9, s * 0.2, s * 2.3, 0, 5); }, cos(0.4 + i * 0.86) * 2.35, 0.05, sin(0.4 + i * 0.86) * 2.1, i + 1));
    b.cyl('#5fc0c6', 1.1, 1.1, 0.06, 0, 0, 0, 10); b.person(-0.25, 0.05, 0.1, {}); b.person(0.35, 0.05, 0.25, { s: 0.62, c: '#ff7a5e' });
    return t => T.forEach((m, i) => { const u = max(0, sin(t * 1.6 - i * 0.7)); m.position.y = 0.05 + u * 0.5; m.rotation.z = u * 0.08; });
  },
  thyme({ b, g }) {
    b.island(3.8, '#5a3a2e', '#33241f'); b.box('#8a4e2c', 5.4, 0.22, 2.7, 0, 1.6, 0); for (const x of [-2.3, 2.3]) for (const z of [-1, 1]) b.box('#6b3a20', 0.26, 1.6, 0.26, x, 0, z); b.box('#e08a4a', 1, 0.04, 2.76, 0, 1.82, 0);
    b.cyl('#c8402b', 0.8, 0.72, 0.6, 0, 1.86, -0.1, 11); b.cyl('#a83322', 0.84, 0.84, 0.1, 0, 2.46, -0.1, 11); b.ico('#ffd24a', 0.12, 0, 2.66, -0.1, 0); for (const s of [-1, 1]) { b.cyl('#f3eadb', 0.55, 0.42, 0.08, s * 1.75, 1.82, 0.5, 11); b.ico(s > 0 ? '#ff7a5e' : '#5fb488', 0.22, s * 1.75, 2, 0.5, 0); b.cyl('#f3eadb', 0.09, 0.09, 0.55, s * 1.25, 1.82, -0.8, 6); b.ico('!#ffcf73', 0.1, s * 1.25, 2.46, -0.8, 0, { s: [0.8, 1.6, 0.8] }); }
    b.person(-0.7, 0, 2.3, { ry: PI, s: 0.62 }); b.person(0.3, 0, 2.4, { ry: PI, s: 0.62, c: '#ff7a5e' }); const ld = b; ld.box('#d9b98a', 0.08, 1.8, 0.08, 2.35, 0, 1.75, { rx: -0.25 }); ld.box('#d9b98a', 0.08, 1.8, 0.08, 2.75, 0, 1.75, { rx: -0.25 }); for (let i = 0; i < 5; i++) ld.box('#d9b98a', 0.4, 0.06, 0.06, 2.55, 0.25 + i * 0.32, 1.7 - i * 0.08);
    const st = [0, 1, 2, 3].map(i => part(g, q => q.ico('#fff1dd', 0.2, 0, 0, 0, 0))), sprig = [0, 1, 2].map(i => part(g, q => { q.limb('#4f7d4d', [0, 0, 0], [0, 0.9, 0], 0.04, 0.02); for (let k = 0; k < 6; k++) q.ico('#74b06c', 0.12, k % 2 ? 0.13 : -0.13, 0.15 + k * 0.13, 0, 0); })); halo(g, '#ffb36b', 5, 0, 2.6, 0, 0.3);
    return t => { st.forEach((m, i) => { const u = (t * 0.22 + i / 4) % 1; m.position.set(sin(u * 7 + i) * 0.3, 2.7 + u * 2, -0.1); m.scale.setScalar(sin(u * PI) + 0.01); }); sprig.forEach((m, i) => { const a = t * 0.4 + i * 2.1; m.position.set(cos(a) * 2, 3.9 + sin(t + i) * 0.3, sin(a) * 1.3); m.rotation.set(0.4, a, 0.8); }); };
  },
  // works in progress: four beds, and Elombe going round with the watering can
  garden({ b, g }) {
    b.island(4.9, '#6f9a55', '#6a4f3c', { n: 15 });
    for (const { at: [x, z], color } of GARDEN) {
      for (const s of [-1, 1]) { b.box('#9a6a44', 1.9, .34, .12, x, 0, z + s * .72); b.box('#9a6a44', .12, .34, 1.44, x + s * .9, 0, z); }
      b.box('#3d281d', 1.72, .26, 1.36, x, 0, z, { j: .03 }); for (let i = 0; i < 9; i++) b.ico('#4a3022', b.rand(.05, .1), x + b.rand(-.75, .75), .27, z + b.rand(-.55, .55), 0);
      const o = Math.sign(x), f = Math.sign(z); b.limb('#c79a68', [x + o * .74, .2, z + f * .5], [x + o * .74, .78, z + f * .5], .03, .03, 4); b.box(color, .42, .26, .05, x + o * .74, .66, z + f * .5, { ry: o * f * .5 });
    }
    // fence with a gate at the front, a rain barrel, pots and a lantern
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; if (abs(a - PI / 2) < .3) continue; b.box('#efe3cc', .13, .62, .07, cos(a) * 4.45, -.02, sin(a) * 4.45, { ry: -a + PI / 2 }); }
    for (const y of [.18, .42]) { const pts = []; for (let i = 0; i <= 30; i++) { const a = PI / 2 + .3 + i / 30 * (TAU - .6); pts.push([cos(a) * 4.42, y, sin(a) * 4.42]); } b.tube('#efe3cc', pts, .035, 40, 5); }
    b.cyl('#7d5a3c', .4, .36, .85, 0, 0, -3.3, 12); for (const y of [.18, .6]) b.ring('#3c4448', .405, .025, 0, y, -3.3, 12, { rx: PI / 2 }); b.cyl('#6fc3dc', .35, .35, .02, 0, .84, -3.3, 12, { m: 'gloss' });
    for (const [x, z, r] of [[-.8, -3.4, .2], [.85, -3.2, .24], [.95, -3.65, .16]]) { b.cyl('#c8704a', r, r * .72, r * 1.7, x, 0, z, 10); b.ico('#7fb35a', r * .8, x, r * 1.9, z, 1, { j: .06, m: 'leaf' }); }
    for (const [x, z, r] of [[-3.6, .1, .3], [3.7, -.2, .26], [3.4, .5, .18]]) b.rock(x, 0, z, r);
    for (let i = 0; i < 26; i++) { const a = b.rand(0, TAU), r = b.rand(3.5, 4.2), x = cos(a) * r, z = sin(a) * r; if (z > 3.4 && abs(x) < 1.3) continue; b.limb('#5c8f49', [x, 0, z], [x, .3, z], .014, .012, 4); b.ico(['#ffd24a', '#ff8f7a', '#f6efff'][i % 3], .07, x, .33, z, 1, { s: [1, .6, 1] }); }
    for (let i = 0; i < 4; i++) b.cyl('#d9cba8', .34, .36, .07, sin(i * 2) * .12, 0, 4.2 - i * .62, 9);
    b.limb('#5a4236', [1.3, 0, 4.1], [1.3, 1.2, 4.1], .05, .04, 6); b.box('!#ffd98a', .2, .26, .2, 1.3, 1.2, 4.1); halo(g, '#ffd08a', 2.2, 1.3, 1.33, 4.1, .5);
    const grow = [
      q => { // a young pine under fresh snow
        q.limb('#5a4236', [0, 0, 0], [0, .7, 0], .08, .06, 7); for (let i = 0; i < 4; i++) { const r = .72 - i * .155, y = .38 + i * .4; q.cone('#2f6e52', r, .68, 0, y, 0, 16, { j: .05, m: 'leaf' }); q.cone('#f7fbff', r * .72, .4, 0, y + .29, 0, 16, { j: .04 }); }
        q.ico('#c6ff2e', .1, 0, 2.3, 0, 1); q.cyl('#f7fbff', .62, .7, .08, 0, 0, 0, 16, { j: .04 }); for (const s of [-1, 1]) q.box('#ff5a3c', .07, .95, .03, .56 + s * .07, 0, .3, { rz: s * .09, rx: -.12 }); },
      q => { // a climber whose leaves are speech bubbles
        for (const s of [-1, 1]) q.limb('#c79a68', [s * .34, 0, 0], [0, 1.75, 0], .035, .03, 5); const v = []; for (let i = 0; i <= 22; i++) { const u = i / 22; v.push([cos(u * 15) * .3 * (1 - u * .8), u * 1.75, sin(u * 15) * .3 * (1 - u * .8)]); } q.tube('#5c9a52', v, .035, 40, 5);
        for (let i = 0; i < 9; i++) { const u = .12 + i / 9 * .85, a = u * 15, r = .44 * (1 - u * .55), x = cos(a) * r, z = sin(a) * r, c = ['#7a78ff', '#ffd24a', '#fff6e2'][i % 3]; q.box(c, .32, .21, .07, x, u * 1.75, z, { ry: -a + PI / 2 }); q.cone(c, .055, .12, x, u * 1.75 - .09, z, 4, { rx: PI }); } },
      q => { // three stems, one for each colour of street
        for (const [c, x, h, a] of [['#3fae5c', 0, 1.15, .1], ['#f2c12e', -.36, .85, -.35], ['#e2503f', .36, .72, .4]]) { q.tube('#6a9a4c', [[x * .4, 0, 0], [x * .8, h * .55, .03], [x, h, 0]], .035, 8, 5); for (let i = 0; i < 6; i++) { const w = i / 6 * TAU + a; q.ico(c, .17, x + cos(w) * .16, h + (i % 2) * .1, sin(w) * .16, 1, { s: [1, .4, 1], m: 'leaf' }); } q.ico(c, .13, x, h + .12, 0, 1, { m: 'leaf' }); } },
      q => { // a seedling: two leaves on a bent stem
        q.tube('#7fb35a', [[0, 0, 0], [.05, .22, 0], [0, .44, 0]], .032, 8, 5); for (const s of [-1, 1]) q.ico('#9bd06a', .19, s * .17, .5, 0, 1, { s: [1.1, .3, .65], rz: s * .5, m: 'leaf' }); q.ico('#ff8162', .07, 0, .54, 0, 1); }
    ];
    const plants = GARDEN.map(({ at: [x, z] }, i) => part(g, grow[i], x, .26, z, i + 3));
    // the seedling sits under glass
    const glass = new THREE.Mesh(new THREE.SphereGeometry(.52, 24, 12, 0, TAU, 0, PI / 2), new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: .2, roughness: .05, depthWrite: false })); glass.scale.y = 1.7; glass.position.set(GARDEN[3].at[0], .27, GARDEN[3].at[1]); g.add(glass); b.ico('#c79a68', .07, GARDEN[3].at[0], 1.18, GARDEN[3].at[1], 1);
    const me = part(g, q => { q.person(0, 0, 0, { arm: .55, reach: .42, s: 1.1 }); }), can = part(g, q => { q.cyl('#e8623f', .15, .17, .27, 0, -.14, 0, 12); q.limb('#e8623f', [0, -.05, .13], [0, .16, .46], .035, .028, 6); q.cyl('#f7e6c6', .08, .04, .05, 0, .15, .46, 10, { rx: .9 }); q.ring('#e8623f', .13, .02, 0, .14, -.04, 12, { ry: PI / 2 }); });
    const drop = (n, seed) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(.028, 6, 5), new THREE.MeshBasicMaterial({ color: '#bfeaff', fog: false }), n); m.frustumCulled = false; g.add(m); return m; }, N = LITE ? 14 : 26, R = LITE ? 60 : 130, pour = drop(N), rain = drop(R), mt = new THREE.Matrix4(), r = rng(8), seeds = [...Array(R)].map(() => [r(), r(), r()]);
    const cloud = part(g, q => { for (const [x, y, z, s] of [[0, 0, 0, 1], [-1.1, -.1, .2, .75], [1.1, -.05, -.1, .8], [.4, .25, .7, .7], [-.5, .2, -.7, .7], [1.9, -.2, .3, .5], [-1.9, -.2, -.1, .5]]) q.ico('#f3f1f4', s, x, y, z, 1, { j: .12, s: [1.15, .72, 1] }); }, 0, 5, 0);
    const flies = [0, 1, 2].map(i => part(g, q => { for (const s of [-1, 1]) q.ico(['#ffd24a', '#ff9fb2', '#a9c8ff'][i], .09, s * .08, 0, 0, 1, { s: [1, .12, 1.2], rz: s * .4 }); }));
    let from = 0, to = 0, w = 1, stay = 0; const wet = [1, 0, 0, 0], spot = i => { const [x, z] = GARDEN[i].at; return [x * .36, z * .36, Math.atan2(x, z)]; };
    return (t, act, dt) => {
      if (w >= 1) { stay += dt; const next = tend.i >= 0 ? tend.i : stay > 5 ? (to + 1) % GARDEN.length : to; if (next !== to) { from = to; to = next; w = 0; stay = 0; } } else w = min(1, w + dt / 1.5);
      const A = spot(from), B = spot(to), u = step(0, 1, w), d = Math.atan2(sin(B[2] - A[2]), cos(B[2] - A[2])), a = A[2] + d * u, x = mix(A[0], B[0], u), z = mix(A[1], B[1], u), hop = w < 1 ? abs(sin(w * PI * 4)) * .07 : 0, tip = w < 1 ? 0 : step(.1, .9, stay) * (tend.i >= 0 ? 1 : 1 - step(4.3, 5, stay));
      me.position.set(x, hop, z); me.rotation.y = a; can.position.set(x + sin(a) * .56, .62 + hop, z + cos(a) * .56); can.rotation.order = 'YXZ'; can.rotation.set(tip * .85, a, 0);
      const [px, pz] = GARDEN[to].at, sx = x + sin(a) * 1.02, sz = z + cos(a) * 1.02;
      for (let i = 0; i < N; i++) { const k = (t * 1.5 + i / N) % 1, s = tip > .6 ? 1 : 0; mt.makeScale(s, s * 1.6, s).setPosition(sx + (px - sx) * k * .75 + sin(i * 7) * .07, .4 + k * .14 - k * k * .26, sz + (pz - sz) * k * .75 + cos(i * 5) * .07); pour.setMatrixAt(i, mt); } pour.instanceMatrix.needsUpdate = true;
      const fall = step(.35, .8, act); cloud.visible = act > .02; cloud.scale.setScalar(max(.01, step(0, .5, act))); cloud.position.y = 5 + sin(t * .7) * .1; rain.visible = fall > .02;
      if (rain.visible) { for (let i = 0; i < R; i++) { const [p, q, v] = seeds[i], k = (t * (1.1 + v * .4) + v * 9) % 1; mt.makeScale(fall, fall * 3.4, fall).setPosition((p - .5) * 5.6, 4.6 - k * 4.4, (q - .5) * 4.6); rain.setMatrixAt(i, mt); } rain.instanceMatrix.needsUpdate = true; }
      plants.forEach((m, i) => { wet[i] += ((i === to && tip > .6 ? 1 : 0) - wet[i]) * min(1, dt * 1.6); m.scale.setScalar(1 + wet[i] * .1 + fall * .16 + sin(t * 1.4 + i) * .012); m.rotation.z = sin(t * 1.1 + i * 1.7) * .035; });
      flies.forEach((m, i) => { const q = t * (.5 + i * .13) + i * 2.1; m.position.set(cos(q) * (2.2 + i * .5), 1.5 + sin(q * 2.3) * .35 + i * .25, sin(q * 1.3) * 2.3); m.rotation.y = -q; m.scale.x = .55 + abs(sin(t * 11 + i)) * .6; });
    };
  },
  winslow({ b, g }) {
    b.island(3.8, '#9bb58a', '#6b6f62'); const stall = (x, z, ry, c) => { const q = new Builder(3); q.box('#a87850', 1.7, 0.75, 0.8, 0, 0, 0); for (const s of [-1, 1]) q.box('#f3eadb', 0.08, 2, 0.08, s * 0.8, 0, 0.35); for (let i = 0; i < 6; i++) q.box(i % 2 ? '#fbf6ea' : c, 0.32, 0.08, 1.3, -0.8 + i * 0.32, 2, 0.12, { rx: 0.3 }); const f = ['#e4572e', '#ffc23d', '#7fae4a']; for (let i = 0; i < 12; i++) q.ico(f[(i / 4) | 0], 0.13, -0.62 + (i % 4) * 0.13 + (i / 4 | 0) * 0.45, 0.85 + (i % 2) * 0.09, i % 3 * 0.15 - 0.1, 0); b.put(q, x, 0, z, ry); };
    stall(-2, -0.4, 0.6, '#5f93bd'); stall(0.1, -1.7, 0, '#e4744e'); stall(2.1, -0.4, -0.6, '#5fa07a'); b.person(-1, 0, 1.2, { ry: 2.5 }); b.person(0.7, 0, 1.3, { ry: 3.4, c: '#5f93bd', skin: '#c98f68' }); b.person(0, 0, 2.6, { ry: PI, c: '#e4744e', s: 0.65 }); b.tree(-3, 0, -2, 1.7); b.tree(3, 0, -2.1, 1.9);
    const f = [['#5f93bd', -1.6], ['#e4744e', 0], ['#5fa07a', 1.6]].map(([c, x], i) => part(g, q => { q.box(c, 1.15, 0.75, 0.16, 0, 0, 0); q.cone(c, 0.18, 0.4, 0, 0.05, 0, 4, { rx: PI }); for (let k = 0; k <= i; k++) q.box('#fbf6ea', 0.72, 0.09, 0.2, 0, 0.16 + k * 0.18, 0); }, x, 3, 0.2)); return t => f.forEach((m, i) => { m.position.y = 3 + sin(t * 1.2 + i * 1.1) * 0.2; m.rotation.y = sin(t * 0.5 + i) * 0.2; });
  },
  alder({ b, g }) {
    b.island(3.8, '#8fae66', '#6b5a48'); for (let i = 0; i < 46; i++) { const a = b.rand(0, TAU), r = Math.sqrt(b.r()) * 3.4; b.cone(['#a9c47a', '#76995a', '#c5d68f'][i % 3], 0.1, b.rand(0.25, 0.6), cos(a) * r, 0, sin(a) * r, 3); } b.tree(-2.5, 0, -1.6, 2.8, '#6f9a55'); b.tree(2.6, 0, -2, 2.1, '#83ab62');
    b.person(1.7, 0, 1.9, { ry: -2.3 }); const tools = [q => { q.cyl('#c08a55', 0.05, 0.07, 1.5, 0, 0, 0, 6); q.ico('#c08a55', 0.27, 0, 1.7, 0, 1, { s: [0.8, 1.15, 0.4] }); }, q => { q.cyl('#c08a55', 0.07, 0.07, 0.9, 0, 0, 0, 6); for (let k = 0; k < 4; k++) q.ring('#d6dad8', 0.24, 0.022, 0, 1.25, 0, 10, { ry: k * PI / 4 }); }, q => { q.cyl('#c08a55', 0.06, 0.06, 1, 0, 0, 0, 6); q.box('#4f6b4a', 0.5, 0.6, 0.06, 0, 1, 0); for (const s of [-0.12, 0, 0.12]) q.box('#c5d68f', 0.05, 0.42, 0.08, s, 1.08, 0); }, q => { q.cyl('#8f5f3a', 0.16, 0.16, 1.5, 0, 0.35, 0, 8); q.cyl('#c08a55', 0.07, 0.07, 0.35, 0, 0, 0, 6); q.cyl('#c08a55', 0.07, 0.07, 0.3, 0, 1.85, 0, 6); }];
    const m = [[-1.2, 0.9], [0, -0.2], [0.5, 1.6], [-0.4, 2.2], [1.6, -0.3], [-1.9, 2], [-1, -1.2]].map(([x, z], i) => part(g, tools[i % 4], x, 0, z, i + 1)); return t => m.forEach((q, i) => { q.rotation.z = sin(t * 0.9 + i) * 0.09; q.scale.setScalar(0.95 + sin(t * 0.5 + i * 1.7) * 0.07); });
  },
  corehome({ b, g }) {
    b.island(3.8, '#b9a37a', '#6b5a48'); const c = ['#e2c27c', '#d98c6a', '#76b39d', '#7aa7d9', '#f3eadb', '#c96f5a'], house = i => { const q = new Builder(i + 1); q.box(c[i % 6], 0.8, 0.6, 0.8, 0, 0, 0); q.add(new THREE.ConeGeometry(0.68, 0.42, 4).rotateY(PI / 4).translate(0, 0.21, 0), i % 2 ? '#7c4a35' : '#46586b', 0, 0.6, 0); q.box('!#ffe2a1', 0.18, 0.22, 0.02, -0.16, 0.2, 0.41); q.box('#4a3428', 0.18, 0.34, 0.02, 0.18, 0, 0.41); return q; };
    // 27 houses stacked into the shape of one: 26 fixed, one always landing
    let n = 0; const slot = []; for (let y = 0; y < 5; y++) { const w = [3, 3, 3, 2, 1][y], d = [3, 3, 2, 1, 1][y]; for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) if (n < 26) { slot.push(1); b.put(house(n), (x - (w - 1) / 2) * 0.9, y * 0.78, (z - (d - 1) / 2) * 0.9 - 0.3); n++; } }
    for (; n < 26; n++) b.put(house(n), -2.6 + (n - 24) * 5.2, 0, 1); b.person(1.2, 0, 2.4, { ry: 2.9 }); b.tree(-2.8, 0, -1.4, 1.7); const f = house(26).mesh(); g.add(f); halo(g, '#ffe2a1', 5, 0, 3, 0, 0.25); return t => { const u = (t * 0.16) % 1; f.position.set(0, 3.92 + (1 - min(1, u * 1.7)) ** 2 * 2.6, -0.3); f.rotation.y = (1 - min(1, u * 1.7)) * 2; };
  },
  reports({ b, g }) {
    b.island(3.8, '#1f3b33', '#16282a'); b.cyl('#dfe6df', 1.5, 1.65, 1.5, 0, 0, -0.4, 11); b.add(new THREE.SphereGeometry(1.5, 40, 16, 0, TAU, 0, PI / 2), '#a9bdb3', 0, 1.5, -0.4); b.box('#0f1f1c', 0.55, 0.95, 0.1, 0, 0, 1.2); b.person(1.9, 0, 1.8, { ry: -2.2 });
    const h = [0.5, 1.1, 0.8, 1.7, 1.3, 2.2]; h.forEach((v, i) => { const a = 0.55 + i * 0.36; b.box('!#4dff7c', 0.3, v, 0.3, cos(a) * 3, 0, sin(a) * 2.7, { ry: -a }); }); for (const [x, z] of [[-3, -1.5], [2.9, -1.4]]) { b.box('#17312b', 1.1, 1.5, 0.14, x, 0.3, z, { ry: -x * 0.2 }); for (let i = 0; i < 4; i++) b.box('!#4dff7c', 0.75 - i * 0.12, 0.07, 0.02, x + (x < 0 ? 0.06 : -0.06), 0.6 + i * 0.28, z + 0.1, { ry: -x * 0.2 }); }
    const sc = part(g, q => { q.cyl('#1d3a33', 0.3, 0.4, 2.3, 0, 0.3, 0, 9, { rx: 0.85 }); q.cyl('!#4dff7c', 0.27, 0.27, 0.05, 0, 0.3 + cos(0.85) * 2.3, sin(0.85) * 2.3, 9, { rx: 0.85 }); }, 0, 2, -0.4), stars = dust(g, 27, '#b9ffce', 0.35, r => { const a = r() * TAU; return [cos(a) * (1.5 + r() * 2), 4 + r() * 2.4, sin(a) * (1.5 + r() * 2)]; }); return t => { sc.rotation.y = sin(t * 0.25) * 1.1; stars.rotation.y = t * 0.08; };
  },
  alpha({ b, g }) {
    b.island(3.8, '#7d9a6c', '#5d5548'); b.box('#f5ecd9', 2, 1.8, 3, 0, 0, -0.5); b.add(new THREE.CylinderGeometry(1.42, 1.42, 3.2, 3).rotateX(-PI / 2).translate(0, 0, 0), '#8a4b38', 0, 2.35, -0.5, { s: [1.05, 0.85, 1] }); b.box('#f5ecd9', 0.95, 3.2, 0.95, 0, 0, 1.1); b.cone('#8a4b38', 0.8, 1.7, 0, 3.2, 1.1, 4, { ry: PI / 4 }); b.box('!#ffe9a8', 0.08, 0.6, 0.08, 0, 4.85, 1.1); b.box('!#ffe9a8', 0.36, 0.08, 0.08, 0, 5.15, 1.1); b.box('!#ffcf73', 0.45, 0.85, 0.04, 0, 0, 1.59);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box('!' + ['#ff9a5e', '#7fd6ff', '#ffe27a'][i], 0.04, 0.9, 0.36, s * 1.02, 0.5, -1.5 + i * 0.8); b.cyl('!#ffe27a', 0.24, 0.24, 0.04, 0, 2.4, 1.58, 8, { rx: PI / 2 }); for (let i = 0; i < 5; i++) b.cyl('#d9cba8', 0.28, 0.3, 0.07, sin(i) * 0.15, 0.01, 1.95 + i * 0.38, 7); b.person(-0.9, 0, 2.5, { ry: 2.9 }); b.person(1, 0, 2.7, { ry: 3.4, c: '#7aa7d9' }); b.tree(-2.6, 0, -0.8, 2.1); b.tree(2.6, 0, -1.2, 1.8); halo(g, '#ffdf94', 5, 0, 1.6, 2, 0.35);
    const doves = [0, 1, 2].map(() => part(g, q => { for (const s of [-1, 1]) q.add(new THREE.ConeGeometry(0.13, 0.6, 3).rotateZ(PI / 2), '#ffffff', s * 0.26, 0, 0, { rz: s * 0.3 }); })); return t => doves.forEach((m, i) => { const a = t * 0.45 + i * 0.5; m.position.set(cos(a) * 2, 4.4 + i * 0.35, 0.8 + sin(a) * 2); m.rotation.y = -a; m.scale.y = 1 + sin(t * 8 + i) * 1.1; });
  }
};
