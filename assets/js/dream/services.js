// The twelve service worlds. Each one is a small floating place where Elombe (gold shirt) is at
// work on the same glowing idea. Built with the same modelling kit as the 3D homepage.
// Every entry builds into group g and returns move(t), with t looping from 0 to 1.
import { THREE, Builder, part, grass, GLOW } from './kit.js';
const { sin, cos, PI } = Math, TAU = PI * 2;
const CORAL = '#ff7a5e', CREAM = '#f7efe2', TEAL = '#1f5b5c', DEEP = '#143639', GOLD = '#ffd36e', LEAF = '#3f8f6b', ROCK = '#7d6a5c', SOIL = '#6f8a3c', PINK = '#e9a48c', SKY = '#8fc7c4', PLUM = '#5b3f5e';
const wave = (t, k = 1, p = 0) => sin((t * k + p) * TAU);

const softTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2.4})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
function glow(g, color, size, x = 0, y = 0, z = 0, op = .6) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color, transparent: true, opacity: op, depthWrite: false, toneMapped: false })); s.scale.setScalar(size); s.position.set(x, y, z); g.add(s); return s; }
const IDEA = new THREE.ShaderMaterial({ vertexShader: 'varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);f=max(dot(normalize(normalMatrix*normal),normalize(-p.xyz)),0.);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float f;void main(){gl_FragColor=vec4(mix(vec3(1.,.5,.36),vec3(1.,.95,.84),smoothstep(.15,1.,f)),1.);}' });
// the idea: one warm light that turns up in every world
function idea(g, r, x, y, z, light = 5) { const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), IDEA)); glow(o, '#ff9a6b', r * 7, 0, 0, 0, .6); const l = new THREE.PointLight('#ff9360', light, 6, 1.6); o.add(l); o.position.set(x, y, z); g.add(o); return o; }
function land(g, r, o = {}) {
  const b = new Builder(o.seed || 4); b.island(r, o.top || SOIL, o.rock || ROCK); const m = b.mesh(); m.scale.y = o.deep || .74; const h = new THREE.Group(); h.add(m); h.position.set(o.x || 0, o.y || 0, o.z || 0); g.add(h);
  const gr = grass(h, m, r, o.grass || '#8fae4e', .14, 1.5); gr.material.side = THREE.FrontSide; return h;
}
GLOW.color.setScalar(.46); GLOW.toneMapped = false; // lights keep their colour instead of burning out to white
const build = (g, seed, fn) => { const b = new Builder(seed); fn(b); const m = b.mesh(); g.add(m); return m; };
const me = (b, x, y, z, o = {}) => b.person(x, y, z, { s: .62, ...o });
const hill = (b, c, w, h, x, y, z, d = .16) => b.ico(c, 1, x, y, z, 1, { s: [w, h, d], det: 6, m: 'paint' });

export const WORLDS = {
  // a web page as a window you can walk out of
  'marketing-sites'(g) {
    land(g, 1.75, { top: '#6f8a3c' });
    build(g, 2, b => {
      const W = 2.7, H = 2, y = .12, z = -.35;
      b.box(CREAM, W, .3, .3, 0, y + H - .3, z, { m: 'gloss' }); b.box(CREAM, .13, H - .25, .3, -W / 2 + .065, y, z, { m: 'gloss' }); b.box(CREAM, .13, H - .25, .3, W / 2 - .065, y, z, { m: 'gloss' }); b.box(CREAM, W, .12, .3, 0, y, z, { m: 'gloss' });
      [CORAL, GOLD, '#4fae8d'].forEach((c, i) => b.ico(c, .052, -W / 2 + .2 + i * .16, y + H - .15, z + .16, 1, { m: 'gloss' })); b.box('#cfdcd5', 1.35, .12, .04, .32, y + H - .21, z + .15);
      b.box('!#f0a178', W - .2, H - .4, .03, 0, y + .1, z - .12); b.box('!#f6c795', W - .2, .55, .03, 0, y + .1, z - .1);
      hill(b, PLUM, 1.0, .62, -.62, y + .12, z - .03, .06); hill(b, '#7b5470', .8, .5, .72, y + .1, z - .01, .06);
      hill(b, TEAL, 1.0, .42, .45, y + .08, z + .08, .1); hill(b, LEAF, .85, .3, -.55, y + .08, z + .18, .16);
      for (let i = 0; i < 9; i++) { const t = i / 8; b.box('#f1d9b4', .34 + t * .34, .05, .17, .12 + sin(t * 4) * .28, .015, z + .3 + t * 1.45, { ry: sin(t * 5) * .3, m: 'rock' }); }
      b.tree(-1.32, 0, .42, .85, '#e58a68'); b.tree(1.3, 0, .35, .7, LEAF); b.rock(1.05, 0, 1.0, .16); b.rock(-1.0, 0, 1.05, .12);
      me(b, .62, .02, .75, { ry: PI + .45, arm: 2.5 });
    });
    const o = idea(g, .2, .2, 1.18, -.26, 4), birds = [0, 1, 2].map(i => part(g, b => { b.box(CREAM, .15, .02, .05, -.07, 0, 0, { rz: .4 }); b.box(CREAM, .15, .02, .05, .07, 0, 0, { rz: -.4 }); }, 0, 0, 0));
    return t => { o.position.y = 1.18 + wave(t) * .07; birds.forEach((m, i) => m.position.set(-.75 + i * .24 + wave(t) * .08, 1.42 + (i % 2) * .13 + wave(t, 2, i * .3) * .03, -.02)); };
  },
  // a night market stall
  shopify(g) {
    land(g, 1.7, { seed: 7, top: '#9c6a58', grass: '#e08a68' });
    build(g, 3, b => {
      for (const x of [-1.05, 1.05]) for (const z of [-.55, .4]) b.cyl('#7a5a42', .045, .055, 1.75, x, 0, z);
      b.box('#8a5f3c', 2.25, .62, .42, 0, 0, .4); b.box('#d9b98a', 2.4, .08, .56, 0, .62, .42, { m: 'wood' }); for (let i = 0; i < 6; i++) b.box('#a87850', .3, .5, .04, -.9 + i * .36, .06, .63);
      b.box(DEEP, 2.1, 1.5, .06, 0, .1, -.56); for (const y of [.95, 1.35]) b.box('#c08a55', 2.0, .05, .26, 0, y, -.42);
      const goods = [CORAL, GOLD, '#2ec4b6', CREAM, '#c8402b', '#4f8cff', PINK];
      for (let i = 0; i < 7; i++) { const x = -.84 + i * .28; b.cyl(goods[i], .075, .075, .19 + (i % 3) * .05, x, 1.0, -.4, 12, { m: 'gloss' }); if (i % 2) b.ico(goods[(i + 3) % 7], .09, x, 1.47, -.4, 1, { m: 'gloss' }); else b.box(goods[(i + 2) % 7], .16, .18, .14, x, 1.38, -.4); }
      for (let i = 0; i < 10; i++) { const x = -1.215 + i * .27, c = i % 2 ? CREAM : CORAL; b.box(c, .27, .045, 1.42, x, 1.88, -.02, { rx: .24, m: 'cloth' }); b.add(new THREE.CylinderGeometry(.135, .135, .04, 20, 1, false, -PI / 2, PI).rotateX(PI / 2), c, x, 1.735, .69, { m: 'cloth' }); }
      b.cyl('#f2c14e', .08, .1, .17, -.75, .7, .45, 12, { m: 'gloss' }); b.box('#4fae8d', .22, .16, .2, .85, .7, .45); b.box(CREAM, .24, .04, .05, .8, .86, .45); b.cyl(CREAM, .1, .07, .12, .58, .7, .5, 14, { m: 'gloss' });
      me(b, -.36, .16, -.08, { arm: 1.1, reach: .3 }); b.rock(1.35, 0, .85, .14); b.tree(-1.42, 0, -.35, .7, '#e58a68');
      b.box('#a87850', .3, .22, .3, 1.1, 0, .95, { ry: .4 }); b.box('#c08a55', .24, .18, .24, -1.15, 0, .95, { ry: -.3 });
    });
    const o = idea(g, .13, .36, .92, .5, 5), lamps = [-1.05, -.35, .35, 1.05].map((x, i) => { const h = part(g, b => { b.cyl('#3b2a22', .008, .008, .2, 0, -.2, 0); b.ico('!#ffcf7a', .062, 0, -.25, 0, 1); }, x, 1.66, .72); glow(h, '#ffc46b', .42, 0, -.25, 0, .4); return h; });
    return t => { o.position.y = .95 + wave(t) * .05; lamps.forEach((m, i) => { m.rotation.z = wave(t, 1, i * .2) * .2; }); };
  },
  // the layers of an app: data below, code between, the screen people see on top
  'web-apps'(g) {
    const slab = (y, c, fn, seed) => { const h = new THREE.Group(); build(h, seed, b => { b.box(c, 2.5, .13, 1.75, 0, -.13, 0, { m: 'gloss' }); fn(b); }); h.position.y = y; g.add(h); return h; };
    const base = slab(0, DEEP, b => { for (const [x, z] of [[-.75, -.3], [0, .25], [.75, -.3]]) for (let i = 0; i < 3; i++) { b.cyl(['#2aa79a', '#4fc0b0', '#2aa79a'][i], .29, .29, .13, x, .02 + i * .17, z, 24, { m: 'gloss' }); b.ring('!#ffd9a0', .292, .009, x, .09 + i * .17, z, 24, { rx: PI / 2 }); } }, 2);
    const code = slab(1.0, PLUM, b => { const L = [[0, .7, '#ffb58f'], [.18, .95, '#8fe0d0'], [.18, .5, '#fff1d6'], [.36, .8, '#ffb58f'], [.18, .4, '#8fe0d0'], [0, .3, '#fff1d6']]; L.forEach(([i, w, c], k) => { b.box('!' + c, w, .05, .09, -1.0 + i + w / 2, .02, -.62 + k * .25); if (k % 2) b.box('!' + '#ffd36e', .28, .05, .09, -.8 + i + w + .1, .02, -.62 + k * .25); }); for (const s of [-1, 1]) b.tube(GOLD, [[.75 + s * .12, .1, -.4], [.75 + s * .26, .1, -.36], [.75 + s * .26, .1, -.1], [.75 + s * .38, .1, 0], [.75 + s * .26, .1, .1], [.75 + s * .26, .1, .36], [.75 + s * .12, .1, .4]], .04, 20, 6, { m: 'metal' }); }, 3);
    const top = slab(2.0, CREAM, b => {
      b.box('#f1d9b4', 1.5, .02, 1.55, -.42, 0, 0); hill(b, SOIL, .62, .2, -.75, 0, -.35, .4); hill(b, LEAF, .45, .28, -.2, 0, -.5, .3); b.tree(-.85, .12, -.3, .7, '#e58a68'); b.tree(-.25, .2, -.5, .55, LEAF);
      b.box(TEAL, .72, .05, .3, .76, 0, -.55, { m: 'gloss' }); b.box(CORAL, .72, .09, .24, .76, 0, .55, { m: 'gloss' }); b.box('#cfdcd5', .72, .04, .1, .76, 0, -.18); b.box('#cfdcd5', .52, .04, .1, .66, 0, .02); b.box('#cfdcd5', .62, .04, .1, .71, 0, .22); me(b, -.35, 0, .38, { arm: 2.3, ry: .5 });
    }, 5);
    build(g, 6, b => { for (const [x, z] of [[-1.1, .7], [1.1, .7], [1.1, -.7], [-1.1, -.7]]) b.cyl('#ffdf9a', .022, .022, 2, x, -.05, z); });
    const o = idea(g, .14, 0, 1, .55, 6); build(g, 7, b => b.cyl('!#ff9a6b', .012, .012, 2, 0, 0, .95)); o.position.x = 0; o.position.z = .95;
    return t => { o.position.y = 1.03 - cos(t * TAU) * .95; code.position.x = wave(t) * .06; top.position.y = 2 + wave(t, 1, .1) * .03; base.position.x = -wave(t) * .04; };
  },
  // a phone standing in the landscape, its map running out into the grass
  'ios-apps'(g) {
    land(g, 1.6, { seed: 9, top: '#3f7a62', grass: '#5fa884' });
    const tilt = new THREE.Group(); tilt.position.set(0, .02, -.25); tilt.rotation.x = -.1; g.add(tilt);
    build(tilt, 4, b => {
      b.add(rounded(1.36, 2.6, .17, .2), '#26343b', 0, 1.3, 0, { m: 'metal' }); b.add(rounded(1.24, 2.48, .02, .15), '#cfe3cf', 0, 1.3, .1, { m: 'paint' }); b.box('#0b1218', .4, .09, .03, 0, 2.36, .1);
      const S = [[-.3, .1], [.12, .1], [.42, .08]]; for (const [x, w] of S) b.box(CREAM, w, 2.3, .015, x, .15, .115); for (const y of [.55, 1.05, 1.6, 2.05]) b.box(CREAM, 1.2, .08, .015, 0, y, .116);
      for (const [x, y, w, h, c] of [[-.12, .68, .2, .22, '#5fb08a'], [-.12, 1.2, .24, .3, '#e9b48c'], [.28, 1.72, .16, .22, '#5fb08a'], [-.47, 1.2, .16, .28, PINK], [.28, .7, .14, .24, GOLD], [-.47, .68, .16, .26, '#8fc7c4'], [-.12, 1.74, .22, .2, '#8fc7c4'], [-.47, 1.74, .16, .2, '#e9b48c']]) b.box(c, w, h, .14, x, y, .15);
      b.tube('!#ff8a5e', [[-.3, .1, .16], [-.3, .6, .16], [-.28, 1.08, .16], [.1, 1.1, .16], [.12, 1.6, .16], [.12, 1.72, .16]], .028, 30, 6);
    });
    build(g, 5, b => { b.tube('!#ff8a5e', [[-.3, .14, -.1], [-.3, .05, .1], [-.2, .05, .5], [.35, .05, .75], [.55, .05, 1.1]], .028, 24, 6); me(b, .55, .02, 1.02, { ry: PI - .7, arm: .5, reach: .3 }); b.tree(-1.1, 0, .2, 1.0, LEAF); b.tree(-1.0, 0, .75, .55, '#e58a68'); b.tree(1.12, 0, -.15, .75, LEAF); b.rock(1.1, 0, .6, .17); });
    const o = idea(tilt, .13, .12, 1.84, .3, 4), rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .018, 8, 64), new THREE.MeshBasicMaterial({ color: '#ff8a5e', transparent: true, toneMapped: false })); m.position.set(.12, 1.84, .26); tilt.add(m); return m; });
    return t => { rings.forEach((m, i) => { const k = (t * 2 + i / 3) % 1; m.scale.set(.12 + k * .46, .12 + k * .46, 1); m.material.opacity = (1 - k) * .95; }); o.position.z = .3 + wave(t, 2) * .03; };
  },
  // a house cut open: the client's bright room above, the workshop that runs it below
  'portals-and-tools'(g) {
    land(g, 1.75, { seed: 12, top: '#6b5b80', grass: '#a583b5' });
    build(g, 6, b => {
      const W = 2.2, D = 1.2, F = 1.02; b.box('#c9b79c', W + .2, .1, D + .2, 0, 0, -.1, { m: 'rock' });
      const room = (y, wall, floor) => { b.box(wall, W, F, .07, 0, y, -.68); b.box(wall, .07, F, D, -W / 2, y, -.1); b.box(floor, W + .07, .08, D + .06, 0, y - .02, -.1, { m: 'wood' }); };
      room(.1, DEEP, '#7a5a42'); room(1.16, PINK, '#d9b98a'); b.box(CREAM, W + .3, .1, D + .24, 0, 2.2, -.1); b.box(CORAL, W + .1, .09, .5, 0, 2.3, -.42, { m: 'cloth' });
      b.box('#c08a55', .85, .06, .4, -.45, .52, -.3); for (const x of [-.8, -.1]) b.box('#8a5f3c', .06, .36, .3, x, .16, -.3); b.box('#0b1218', .52, .34, .04, -.45, .62, -.44); b.box('!#7fe0cc', .46, .28, .02, -.45, .65, -.41);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.box(['#ffb58f', GOLD, '#8fe0d0'][(i + j) % 3], .15, .15, .02, .18 + i * .2, .68 + j * .2, -.63);
      [.22, .36, .3, .5, .64].forEach((h, i) => b.box(i === 4 ? '!#ff9a6b' : TEAL, .11, h, .05, -.75 + i * .17, 1.34, -.6)); b.box(CREAM, 1.0, .03, .05, -.42, 1.31, -.6);
      b.box('#2ec4b6', .62, .2, .32, .3, 1.22, -.36, { m: 'cloth' }); b.box('#2ec4b6', .62, .3, .1, .3, 1.32, -.52, { m: 'cloth' }); b.cyl('#c9b79c', .09, .07, .14, -.95, 1.22, -.4); b.ico(LEAF, .17, -.95, 1.5, -.4, 1, { j: .06, m: 'leaf' });
      for (const x of [.74, .98]) b.box('#e8b84c', .035, 2.02, .035, x, .14, .32, { m: 'metal' }); for (let i = 0; i < 11; i++) b.box('#e8b84c', .25, .025, .025, .86, .28 + i * .17, .32, { m: 'metal' });
      me(b, -.38, .16, .06, { ry: PI - .5, s: .55, arm: 1.2, reach: .3 }); b.person(.3, 1.17, -.22, { sit: 1, c: '#4fae8d', leg: '#3a2f45', skin: '#c98f68', s: .55, arm: .5, reach: .25 });
      b.tree(-1.4, 0, .35, .85, LEAF); b.tree(1.42, 0, -.1, .7, '#e58a68'); b.rock(1.1, 0, .95, .15); for (let i = 0; i < 4; i++) b.box('#f1d9b4', .4, .04, .16, -.1 + i * .03, .01, .72 + i * .24, { m: 'rock' });
    });
    const gear = part(g, b => { b.ring('#e8b84c', .17, .045, 0, 0, 0, 20, { m: 'metal' }); for (let i = 0; i < 8; i++) b.box('#e8b84c', .07, .07, .07, cos(i * PI / 4) * .23, sin(i * PI / 4) * .23 - .035, 0, { m: 'metal' }); b.cyl('#e8b84c', .05, .05, .06, 0, 0, -.03, 10, { rx: PI / 2 }); }, .82, .42, -.56);
    const o = idea(g, .11, .86, .5, .16, 5); return t => { o.position.y = 1.1 - cos(t * TAU) * .72; gear.rotation.z = t * PI; };
  },
  // a book with a tree of words growing from its spine
  'learning-platforms'(g) {
    build(g, 8, b => {
      for (const s of [-1, 1]) {
        const page = (lift, w, d, c, m) => { const p = [], n = 18; const h = u => .3 * sin(Math.min(1, u * 1.15) * PI * .62) * (1 - u * .35) + lift; for (let i = 0; i < n; i++) { const a = i / n, e = (i + 1) / n, q = [[a * w * s, h(a), -d], [e * w * s, h(e), -d], [e * w * s, h(e), d], [a * w * s, h(a), d]]; for (const k of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) p.push(...q[k]); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.computeVertexNormals(); b.add(f, c, 0, 0, 0, { m, tint: 0 }); };
        for (let k = 0; k < 9; k++) page(-.2 + k * .025, 1.62 + k * .006, 1.12, k % 2 ? '#e8d9bd' : CREAM, 'paint'); page(-.25, 1.75, 1.2, CORAL, 'cloth'); page(-.27, 1.75, 1.2, '#c8402b', 'cloth');
        for (let i = 0; i < 7; i++) { const w = [1, .85, .95, .6, .9, .75, .4][i]; for (let k = 0; k < 6; k++) { const u = .22 + k * .11 * w + .02, y = .3 * sin(Math.min(1, u * 1.15) * PI * .62) * (1 - u * .35) + .012; if (Math.abs(i - 3) < 3.5) b.box('#9a8f7c', .15 * w, .008, .035, u * 1.66 * s, y, -.8 + i * .27, { rz: -s * .02 }); } }
      }
      b.tube('#5a4236', [[0, -.05, -.25], [.06, .5, -.22], [-.05, 1.0, -.27], [.02, 1.5, -.25]], .12, 14, 8); for (const [x, y, z] of [[.6, 1.75, -.1], [-.62, 1.7, -.35], [.25, 2.05, -.5], [-.2, 2.1, 0]]) b.tube('#5a4236', [[-.01, 1.05, -.26], [x * .5, y - .35, z], [x, y, z]], .05, 8, 6);
      for (const [x, y, z, r, c] of [[.62, 1.85, -.1, .38, LEAF], [-.64, 1.8, -.35, .4, '#4fae8d'], [.22, 2.2, -.5, .42, '#e58a68'], [-.18, 2.25, .02, .4, LEAF], [0, 1.85, -.3, .42, '#4fae8d']]) { b.ico(c, r, x, y, z, 1, { j: .12, m: 'leaf', tint: .1 }); b.leaves(c, r, x, y, z, 160, .07); }
      b.box(CORAL, .44, .1, .36, .42, .27, .2, { ry: .2, m: 'cloth' }); b.box(TEAL, .4, .1, .33, .42, .37, .2, { ry: -.1, m: 'cloth' }); b.box(GOLD, .4, .09, .32, .42, .47, .2, { ry: .3, m: 'cloth' }); b.person(.42, .28, .22, { sit: 1, s: .62, arm: .6, reach: .3, ry: .25 }); b.box(CREAM, .24, .02, .17, .5, .7, .48, { rx: -.5, ry: .25 });
    });
    const cards = [[CORAL, -1.15, 1.05, .55], [GOLD, 1.3, 1.25, .3], ['#4fc0b0', -1.25, 1.95, .2]].map(([c, x, y, z], i) => part(g, b => { b.add(rounded(.5, .36, .035, .05), CREAM, 0, 0, 0, { m: 'paint' }); b.box(c, .3, .07, .012, 0, .04, .02); b.box('#9a8f7c', .36, .03, .012, 0, -.06, .02); b.box(c, .3, .07, .012, 0, .04, -.03); }, x, y, z));
    const o = idea(g, .15, 0, 1.55, .3, 5), fruit = [[.75, 1.55, .15], [-.6, 1.45, -.02], [.35, 2.0, .0]].map(p => { const h = part(g, b => b.ico('!#ffcf7a', .055, 0, 0, 0, 1), ...p); glow(h, '#ffc46b', .34, 0, 0, 0, .45); return h; });
    return t => { cards.forEach((m, i) => { m.rotation.y = (i ? 1 : -1) * .35 + (i === 0 ? -cos(t * PI * 2) * PI / 2 + PI / 2 : wave(t, 1, i * .3) * .3); m.position.y = [1.05, 1.25, 1.95][i] + wave(t, 1, i * .33) * .06; }); o.position.y = 1.5 + wave(t) * .06; fruit.forEach((h, i) => { h.position.x = [.75, -.6, .35][i] + wave(t, 1, i * .3) * .02; }); };
  },
  // a standing calendar with one day lit, and coins for steps
  'payments-and-booking'(g) {
    land(g, 1.65, { seed: 15, top: '#3f7a62', grass: '#5fa884' });
    const COLS = 5, ROWS = 4, at = (i, j) => [-.88 + i * .44, 1.62 - j * .4];
    build(g, 9, b => {
      b.add(rounded(2.5, 2.25, .24, .14), CREAM, 0, 1.18, -.4, { m: 'paint' }); b.box(CORAL, 2.5, .34, .27, 0, 1.94, -.4, { m: 'gloss' }); for (const x of [-.7, 0, .7]) b.ring('#e8b84c', .13, .032, x, 2.32, -.4, 20, { ry: PI / 2, m: 'metal' });
      for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { if (i === 4 && j === 1) continue; const [x, y] = at(i, j); b.box((i * 3 + j * 5) % 7 < 2 ? '#e9b48c' : '#d5dfd4', .34, .3, .06, x, y - .15, -.27); }
      const stack = (x, z, n, r = .27) => { for (let i = 0; i < n; i++) { b.cyl('#ffc24a', r, r, .075, x + sin(i * 2.1) * .015, .01 + i * .082, z + cos(i * 3) * .015, 28, { m: 'gloss' }); b.ring('#e8b84c', r * .72, .012, x + sin(i * 2.1) * .015, .088 + i * .082, z + cos(i * 3) * .015, 24, { rx: PI / 2, m: 'metal' }); } };
      stack(-.75, .3, 2); stack(-.2, .3, 5); stack(.36, .3, 8); stack(1.05, .75, 1, .24); me(b, .36, .67, .32, { ry: PI - .3, arm: 2.45 }); b.tree(-1.38, 0, .15, .8, '#e58a68'); b.tree(1.35, 0, .1, .6, LEAF); b.rock(-.95, 0, .95, .14);
    });
    const [ox, oy] = at(4, 1); part(g, b => b.box('!#ffb084', .36, .32, .05, 0, -.16, 0), ox, oy, -.28); const o = idea(g, .11, ox, oy, -.05, 5);
    const coins = [0, 1, 2].map(() => part(g, b => { b.cyl('#ffc24a', .14, .14, .045, 0, 0, -.022, 24, { m: 'gloss', rx: PI / 2 }); b.ring('#e8b84c', .1, .012, 0, 0, .03, 20, { m: 'metal' }); }));
    return t => { o.position.z = -.05 + wave(t) * .04; coins.forEach((m, i) => { const a = (t + i / 3) * TAU; m.position.set(cos(a) * 1.62, 1.3 + sin(a) * .3 + sin(a * 2 + i) * .06, sin(a) * .95 - .1); m.rotation.y = a * 2; }); };
  },
  // three islands joined by one current; the work moves on its own while he rests
  automation(g) {
    const A = [-1.55, .1, .35], B = [0, .75, -.55], D = [1.55, .15, .4]; land(g, .68, { x: A[0], y: A[1], z: A[2], seed: 3, top: '#9c6a58', grass: '#e08a68' }); land(g, .82, { x: B[0], y: B[1], z: B[2], seed: 5, top: '#6b5b80', grass: '#a583b5' }); land(g, .72, { x: D[0], y: D[1], z: D[2], seed: 8, top: '#3f7a62', grass: '#5fa884' });
    const pts = [[-1.5, .75, .5], [-1.05, 1.5, .3], [-.5, 1.45, -.2], [0, 1.5, -.25], [.55, 1.75, -.1], [1.05, 1.5, .3], [1.5, .95, .52], [1.25, .1, 1.0], [.4, -.25, 1.15], [-.6, -.2, 1.15], [-1.3, .1, 1.0]], curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), true);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 200, .022, 8, true), new THREE.MeshBasicMaterial({ color: '#ffb48c', toneMapped: false })));
    build(g, 4, b => {
      b.cyl('#7a5a42', .04, .05, .5, A[0], A[1], A[2]); b.box(CORAL, .32, .2, .46, A[0], A[1] + .48, A[2], { m: 'gloss' }); b.add(new THREE.CylinderGeometry(.16, .16, .46, 20, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2).rotateX(-PI / 2), CORAL, A[0], A[1] + .68, A[2], { m: 'gloss' }); b.box(GOLD, .02, .22, .06, A[0] + .18, A[1] + .6, A[2] - .1); b.tree(A[0] - .35, A[1], A[2] - .2, .5, '#e58a68');
      b.box('#c9b79c', .75, .1, .5, B[0], B[1], B[2]); b.box(TEAL, .62, .62, .4, B[0], B[1] + .1, B[2]); b.box(CREAM, .7, .07, .48, B[0], B[1] + .72, B[2]); b.cyl('#8f9296', .05, .05, .35, B[0] + .2, B[1] + .78, B[2] - .1);
      b.box('#d9b98a', .5, .4, .4, D[0] + .08, D[1], D[2] - .22); b.cone(CORAL, .45, .36, D[0] + .08, D[1] + .4, D[2] - .22, 4, { ry: PI / 4 }); b.box('!#ffd58a', .13, .16, .02, D[0] + .08, D[1] + .14, D[2] - .01); b.tree(D[0] + .5, D[1], D[2] + .1, .45, LEAF);
      b.person(D[0] - .32, D[1] - .2, D[2] + .28, { sit: 1, s: .52, arm: .3, ry: -.2 });
    });
    const gear = (r, x, y, z, c) => part(g, b => { b.ring(c, r, r * .24, 0, 0, 0, 20, { m: 'metal' }); for (let i = 0; i < 8; i++) b.box(c, r * .38, r * .38, r * .36, cos(i * PI / 4) * r * 1.3, sin(i * PI / 4) * r * 1.3 - r * .19, 0, { m: 'metal' }); for (let i = 0; i < 2; i++) b.box(c, r * 1.9, r * .16, r * .16, 0, -r * .08, 0, { rz: i * PI / 2, m: 'metal' }); }, x, y, z);
    const g1 = gear(.19, -.1, 1.2, -.3, '#ffd36e'), g2 = gear(.12, .22, 1.02, -.3, '#c98f3c'), o = idea(g, .13, 0, 0, 0, 5), tail = [.05, .32, .36, .66, .7].map(d => { const m = part(g, b => b.ico('!#ffd9a0', .05, 0, 0, 0, 1)); m.userData.d = d; return m; });
    return t => { curve.getPointAt(t % 1, o.position); tail.forEach(m => curve.getPointAt((t + 1 - m.userData.d) % 1, m.position)); g1.rotation.z = -t * PI / 2; g2.rotation.z = t * PI / 2 + .39; };
  },
  // a page made of building blocks, one more on its way in
  'payload-cms'(g) {
    land(g, 1.7, { seed: 18, top: '#9c6a58', grass: '#e08a68' });
    build(g, 10, b => {
      const z = -.3, d = .42, k = (c, w, h, x, y, m = 'gloss') => { b.box(c, w - .035, h - .035, d, x, y, z, { m }); const n = Math.max(1, Math.round(w / .36)); for (let i = 0; i < n; i++) b.cyl(c, .085, .085, .06, x - w / 2 + (i + .5) * w / n, y + h - .036, z, 18, { m }); };
      k(TEAL, 2.4, .38, 0, .02); k(CREAM, .8, .62, -.8, .4); k(GOLD, .8, .62, 0, .4); k(PINK, .8, .62, .8, .4); k(CORAL, 1.6, .74, -.4, 1.02);
      for (const [c, w, h, x, f] of [[PLUM, .42, .36, -.62, .2], [TEAL, .46, .24, -.2, .215]]) b.add(new THREE.CylinderGeometry(1, 1, 1, 48, 1, false, -PI / 2, PI).rotateX(-PI / 2), c, x, 1.09, z + f, { s: [w, h, .03], m: 'paint' }); b.ico('!#ffcf8a', .08, -.12, 1.52, z + .21, 1);
      for (const x of [-.8, 0, .8]) for (let i = 0; i < 3; i++) b.box(DEEP, [.5, .56, .34][i], .045, .02, x - [.03, 0, .11][i], .82 - i * .13, z + .215); for (let i = 0; i < 4; i++) b.box(CREAM, .34, .06, .02, -.84 + i * .56, .17, z + .215);
      me(b, .9, .02, .68, { ry: PI + .15, arm: 2.7 }); b.box('#4fae8d', .4, .3, .34, -1.05, 0, .72, { ry: .5, m: 'gloss' }); b.box(GOLD, .3, .24, .3, -.55, 0, .98, { ry: -.3, m: 'gloss' }); b.tree(-1.4, 0, .1, .7, LEAF); b.tree(1.42, 0, .1, .65, '#e58a68');
    });
    const h = new THREE.Group(); g.add(h); part(h, b => { b.box('#2ec4b6', .765, .7, .42, 0, 0, 0, { m: 'gloss' }); for (const x of [-.19, .19]) b.cyl('#2ec4b6', .085, .085, .06, x, .7, 0, 18, { m: 'gloss' }); for (let i = 0; i < 3; i++) b.box(CREAM, [.5, .56, .34][i], .045, .02, -[.03, 0, .11][i], .5 - i * .13, .215); }); const o = idea(h, .12, 0, 1.02, 0, 5); build(h, 3, b => b.cyl('#ffdf9a', .01, .01, .25, 0, .72, 0));
    return t => { const k = .5 - .5 * cos(t * TAU); h.position.set(.8, 1.1 + k * .5, -.3); h.rotation.z = wave(t) * .07 * k; h.rotation.y = k * .25; };
  },
  // a whole house on the move, lights still on
  migrations(g) {
    land(g, .82, { x: -1.42, y: -.5, z: .1, seed: 21, top: '#6b5b80', grass: '#a583b5' }); land(g, .9, { x: 1.42, y: -.35, z: .1, seed: 24 });
    for (const [x, y, seed, fn] of [[-1.42, -.5, 11, b => { b.box('#c9b79c', .62, .05, .5, 0, 0, -.05, { m: 'rock' }); for (const [X, z] of [[-.25, -.2], [.25, .12], [.25, -.2]]) b.box('#8a5f3c', .05, .14, .05, X, .02, z); b.tree(-.48, 0, -.1, .55, '#e58a68'); b.rock(.45, 0, .4, .1); }], [1.42, -.35, 12, b => { b.box('#d9b98a', .66, .06, .54, -.05, 0, -.1, { m: 'rock' }); b.tree(.55, 0, -.1, .8, LEAF); b.tree(-.4, 0, -.5, .5, '#e58a68'); me(b, .05, .02, .45, { s: .56, ry: -.75, arm: 2.5 }); }]]) { const q = new THREE.Group(); q.position.set(x, y, .1); build(q, seed, fn); g.add(q); }
    const h = new THREE.Group(); g.add(h); land(h, .56, { seed: 22, deep: .6 });
    build(h, 12, b => {
       b.box(CREAM, .72, .55, .56, 0, .02, 0); for (const s of [-1, 1]) b.box(CORAL, .52, .06, .7, s * .2, .7, 0, { rz: -s * .72 }); b.add(new THREE.CylinderGeometry(.001, .36, .3, 3).translate(0, .15, 0), CREAM, 0, .56, 0, { s: [1.15, 1, .1] }); b.box(TEAL, .15, .3, .03, .17, .02, .285); b.box('!#ffd58a', .17, .16, .02, -.15, .2, .285); b.box('#8a4e2c', .1, .28, .1, -.22, .72, -.1);
      const B = [[0, 2.15, 0, .31, CORAL], [-.38, 1.95, .1, .27, GOLD], [.4, 1.98, .05, .28, '#2ec4b6'], [-.18, 1.72, .24, .23, CREAM], [.2, 1.7, .22, .24, PINK], [-.05, 2.42, -.2, .25, '#4f8cff'], [.3, 2.32, -.2, .24, GOLD], [-.36, 2.3, -.16, .24, '#4fae8d']];
      for (const [x, y, z, r, c] of B) { b.ico(c, r, x, y, z, 1, { s: [1, 1.15, 1], m: 'gloss', det: 6 }); b.cone(c, .04, .06, x, y - r * 1.2, z); b.tube('#f7efe2', [[x, y - r * 1.15, z], [x * .4, 1.3, z * .4], [0, .92, 0]], .006, 8, 4); }
    });
    const o = idea(h, .09, .42, .38, .34, 4); return t => { h.scale.setScalar(1.12); h.position.set(wave(t) * .16, .5 + wave(t, 1, .25) * .1, .2); h.rotation.z = -wave(t, 1, .25) * .06; };
  },
  // lift-off through the rings
  'speed-and-seo'(g) {
    land(g, 1.45, { seed: 27, top: '#6b5b80', grass: '#a583b5' });
    build(g, 13, b => { b.cyl('#8f9296', .52, .6, .1, 0, 0, 0, 28, { m: 'metal' }); for (const [x, z, s] of [[-1.05, .1, .75], [1.0, -.35, .85]]) b.tree(x, 0, z, s, x < 0 ? '#e58a68' : LEAF); me(b, .95, .02, .62, { ry: PI + .9, arm: 2.6 }); b.rock(-.85, 0, .75, .16); for (let i = 0; i < 5; i++) b.box('!#ffcf7a', .05, .05, .05, cos(i * 1.256 + .4) * .56, .1, sin(i * 1.256 + .4) * .56); });
    const smoke = []; for (let i = 0; i < 16; i++) smoke.push(part(g, b => { b.ico(i % 3 ? '#fff6ea' : '#ffd9c2', .24, 0, 0, 0, 1, { det: 8, j: .012, f: 9, m: 'cloud', tint: 0 }); }, 0, 0, 0, i + 1));
    const r = new THREE.Group(); g.add(r); part(r, b => {
      const prof = [[.001, 1.42], [.07, 1.3], [.17, 1.06], [.235, .75], [.24, .4], [.2, .1], [.15, 0]].map(p => new THREE.Vector2(...p)); b.add(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(40), 40), CREAM, 0, 0, 0, { m: 'gloss' }); b.cone(CORAL, .17, .42, 0, 1.08, 0, 32, { m: 'gloss' }); b.cyl(CORAL, .252, .252, .08, 0, .4, 0, 32, { m: 'gloss' }); b.ring('#e8b84c', .105, .025, 0, .8, .225, 20, { m: 'metal' }); b.ico('#5fc0c6', .1, 0, .8, .205, 1, { s: [1, 1, .4], m: 'gloss' });
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; b.box(CORAL, .28, .4, .05, cos(a) * .3, -.05, sin(a) * .3, { ry: -a, m: 'gloss' }); } b.cyl('#8f9296', .1, .15, .1, 0, -.1, 0, 20, { m: 'metal' }); b.cone('!#ffb070', .11, .45, 0, -.1, 0, 16, { rx: PI }); b.cone('!#fff1d0', .06, .26, 0, -.1, 0, 12, { rx: PI });
    }); const o = idea(r, .12, 0, -.2, 0, 7);
    const ring = [1.25, 1.95, 2.65].map((y, i) => part(g, b => b.ring(['#e8b84c', '#ffdf9a', '#ffd36e'][i], .74 - i * .11, .028, 0, 0, 0, 48, { rx: PI / 2, m: 'metal' }), 0, y, 0));
    return t => { r.position.y = 1.1 + wave(t) * .12; r.rotation.y = wave(t) * .25; ring.forEach((m, i) => { m.rotation.set(wave(t, 1, i * .2) * .16, 0, wave(t, 1, .25 + i * .2) * .16); }); smoke.forEach((m, i) => { const k = (t * 2 + i / 16) % 1, a = i * 2.4; m.position.set(cos(a) * (.05 + k * .85), .9 * (1 - k) ** 2.2 + .12 + k * .04, sin(a) * (.05 + k * .75)); m.scale.setScalar(Math.max(.001, (.35 + k * 1.25) * Math.min(1, (1 - k) * 3.5))); }); };
  },
  // two people, two halves, one bridge
  'team-partner'(g) {
    land(g, 1.0, { x: -1.35, seed: 30, top: '#9c6a58', grass: '#e08a68' }); land(g, 1.0, { x: 1.35, seed: 33, grass: '#5fa884', top: '#3f7a62' });
    const N = 11, y = u => .1 + sin(u * PI) * .42; build(g, 14, b => {
      for (let i = 0; i < N; i++) { if (i === 5) continue; const u = (i + .5) / N; b.box(i % 2 ? '#c08a55' : '#a87850', .185, .07, .72, -1.0 + u * 2, y(u) - .07, .2, { rz: cos(u * PI) * .55 }); }
      for (const z of [-.18, .58]) { b.tube(GOLD, [...Array(9)].map((_, i) => [-1.05 + i / 8 * 2.1, y(i / 8) + .36, z]), .022, 24, 6, { m: 'metal' }); for (const u of [0, .22, .78, 1]) b.box('#7a5a42', .05, .42, .05, -1.02 + u * 2.04, y(u) - .02, z); }
      me(b, -.52, .38, .2, { ry: PI / 2, arm: .5, reach: .5, s: .66 }); b.person(.52, .38, .2, { ry: -PI / 2, arm: .5, reach: .5, s: .66, c: '#2ec4b6', leg: '#3a2f45', skin: '#c98f68' });
      b.box(CREAM, .5, .42, .42, -1.65, 0, -.25); b.cone(CORAL, .46, .34, -1.65, .42, -.25, 4, { ry: PI / 4 }); b.box('!#ffd58a', .12, .15, .02, -1.65, .14, -.03); b.tree(-1.95, 0, .35, .7, '#e58a68');
      [.75, 1.1, .55].forEach((h, i) => { b.box([TEAL, DEEP, TEAL][i], .3, h, .3, 1.35 + i * .33, 0, -.4 + (i % 2) * .1); for (let k = 0; k < h / .2 - 1; k++) for (const s of [-.07, .07]) b.box((k + i) % 3 ? '!#ffd58a' : '#2b4d50', .06, .08, .02, 1.35 + i * .33 + s, .1 + k * .2, -.24 + (i % 2) * .1); }); b.tree(1.95, 0, .4, .6, LEAF); b.rock(1.35, 0, .72, .13);
    });
    const plank = part(g, b => b.box('!#ffb98a', .185, .07, .72, 0, -.035, 0), 0, .5, .2), o = idea(g, .15, 0, 1, .2, 6);
    return t => { const k = .5 + .5 * cos(t * TAU); plank.position.y = .5 + k * .26; o.position.y = .95 + k * .26; };
  }
};

function rounded(w, h, d, r) { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5); const e = Math.min(.03, d * .3); return new THREE.ExtrudeGeometry(s, { depth: d - e * 2, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -d / 2 + e); }
