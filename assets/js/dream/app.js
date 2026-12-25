import { THREE, Builder, LITE, rng, halo, dust, grass, setTime, PUFF } from './kit.js';
import { Lens } from './lens.js';
import { PLACES, DREAMS, GARDEN, WEEKS, WEEK0 } from './data.js';
import { MODELS, tend } from './scenes.js';
// The dream world on the homepage: arrival, the fall, roaming, dreams, the guided tour and contact.
const $ = id => document.getElementById(id), { sin, cos, PI, min, max, abs, hypot } = Math, TAU = PI * 2;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)'), lerp = (a, b, k) => a + (b - a) * k, ease = u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
const TOUCH = matchMedia('(pointer: coarse)').matches, ROAM = TOUCH ? 'Drag to look around. Tap a dream to step in.' : 'Drag to look around. Click a dream to step in.';
const root = document.documentElement, store = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch (e) { return null; } };
// Without 3D, the page underneath is shown instead.
const simple = () => { root.classList.add('no3d'); root.classList.remove('dreaming'); dispatchEvent(new Event('resize')); };
const phone = () => innerWidth <= 760, tall = innerHeight > innerWidth * 1.1;

const canvas = $('gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' }); } catch (e) { simple(); throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.5, 900); let lens;
// a key light that casts shadows, a rim light from the sun in the sky, and a little bounce from below
const hemi = new THREE.HemisphereLight('#fff', '#333', 1), sun = new THREE.DirectionalLight('#fff', 2), rim = new THREE.DirectionalLight('#fff', 1), SUN = [-.62, .2, -.78];
sun.castShadow = true; sun.shadow.mapSize.setScalar(LITE ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 5;
world.add(hemi, sun, sun.target, rim, rim.target); world.fog = new THREE.Fog('#fff', 100, 300);
const MOODS = {
  night: { cZen: '#030a16', cHor: '#1f525b', cLit: '#7fb4bd', cShade: '#0b2230', cSun: '#cfe2ff', sunK: 1.3, stars: 1.6, expo: 1.25, h: .35, hs: '#9fd0d8', hg: '#2a4a58', key: '#c9dcff', i: 2.6, rim: 2.6, env: 1.5 },
  dusk: { cZen: '#2b5c94', cHor: '#ffb27c', cLit: '#ffd2b0', cShade: '#8a6488', cSun: '#ffb274', sunK: 2.6, stars: .25, expo: 1.14, h: .7, hs: '#ffd9c4', hg: '#9a6a78', key: '#ffd2a6', i: 4.2, rim: 3.6, env: 1.25 },
  dawn: { cZen: '#3f8fd0', cHor: '#ffdcae', cLit: '#fff3e0', cShade: '#86aad6', cSun: '#fff0d6', sunK: 3, stars: 0, expo: 1.05, h: .3, hs: '#ffffff', hg: '#c9b6a4', key: '#fff1da', i: 4, rim: 2.4, env: 1.1 }
};
let now = 'dusk'; const C1 = new THREE.Color();
function mood(m) { const q = MOODS[now = m]; document.body.dataset.mood = m; const th = m === 'dawn' ? 'light' : 'dark'; if (root.dataset.theme !== th) root.dataset.theme = th; document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mood === m)); if (!lens) return; world.fog.color.set(q.cHor).lerp(new THREE.Color(q.cShade), .25); hemi.color.set(q.hs); hemi.groundColor.set(q.hg); hemi.intensity = q.h; sun.color.set(q.key); sun.intensity = q.i; rim.color.set(q.cSun); rim.intensity = q.rim; world.environmentIntensity = q.env; lens.light({ ...q, sunAt: SUN }); for (const p of PUFF.lit) p.color.set(q.cLit).lerp(C1.set(q.cSun), .2).multiplyScalar(q.puff || 1.25); for (const p of PUFF.shade) p.color.set(q.cShade).lerp(C1.set(q.cLit), .45); }
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { mood(b.dataset.mood); try { localStorage.setItem('ek-theme', root.dataset.theme); } catch (e) {} });
const late = () => { const h = new Date().getHours(); return h >= 21 || h < 5; };
let saved = null; try { saved = localStorage.getItem('ek-theme'); } catch (e) {} mood(saved === 'light' ? 'dawn' : late() ? 'night' : 'dusk');
// the site's own light and dark switch turns day into night
new MutationObserver(() => { const light = root.dataset.theme === 'light'; if (light !== (now === 'dawn')) mood(light ? 'dawn' : late() ? 'night' : 'dusk'); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

// ---- where every island sits. On tall screens the journey runs top to bottom.
const at = {}, put = (k, x, z) => { at[k] = tall ? new THREE.Vector3(z, 0, x) : new THREE.Vector3(x, 0, z); };
put('sleeper', -76, 8); put('fall', -56, -3); put('cortex', 0, 0); put('garden', 19, 0); put('time', 57, -3); put('wake', 77, 8);
const ring = (keys, rx, rz, a0, a1, side) => keys.forEach((k, i) => { const a = lerp(a0, a1, keys.length > 1 ? i / (keys.length - 1) : .5) * PI / 180; put(k, -cos(a) * rx, side * sin(a) * rz); });
ring(['snooze', 'swft', 'lingala', 'spice'], 33, 23, 24, 156, -1);
ring(['bbme', 'roller', 'kiosk', 'blurred', 'fizz', 'finish'], 35, 27, 16, 164, 1);
ring(['bklyn', 'manna', 'tal', 'thyme', 'corehome'], 46, 41, 38, 142, -1);
ring(['alpha', 'winslow', 'alder', 'reports'], 44, 43, 46, 134, 1);

// ---- grow every scene
const VIEW = { sleeper: [4.4, 21, .22, .06], fall: [5, 33, .5, .72], cortex: [5.2, 33, .4, .34], garden: [1.1, 21, .5, .42], time: [7, 36, .3, .16], wake: [2.6, 24, .35, .3] };
const GRASS = { garden: [4.6, '#6fa257', .15, .7], cortex: [7, '#4f9a5c', .3], lingala: [5.2, '#5c9a45', .26], alder: [3.7, '#5b9455', .24], manna: [3.7, '#7a9a4a', .24], winslow: [3.7, '#6f9450', .22], alpha: [3.7, '#7d9e5c', .22], wake: [5.8, '#c79a55', .34, .3], snooze: [5.2, '#4f8f7a', .22] };
const HIGH = { swft: 3.1, bbme: 3.3, finish: 2.9, fizz: 3.2, spice: 2.5, blurred: 3.7, kiosk: 2.8, snooze: 2.6 };
const S = {}, keys = ['cortex', 'garden', ...Object.keys(DREAMS), 'time', 'wake', 'sleeper', 'fall'], stops = keys.slice(0, -2); // stops: what Previous and Next walk through
const labels = $('labels');
function grow(k, i) {
  const info = PLACES[k] || DREAMS[k], root = new THREE.Group(), g = new THREE.Group(), b = new Builder(i + 1), tick = MODELS[k]({ b, g });
  const m = b.mesh(); g.add(m); if (GRASS[k]) grass(g, m, ...GRASS[k]); root.add(g); root.position.copy(at[k]); world.add(root);
  const el = document.createElement('span'); el.textContent = info.name; if (PLACES[k]) el.className = 'j'; if (k === 'fall' || k === 'sleeper') el.className = 'faint'; labels.append(el);
  const [y, d, yaw, pitch] = VIEW[k] || [HIGH[k] || (info.size ? 2.3 : 1.7), info.size ? 24 : 17, .45, .24];
  S[k] = { k, info, root, tick, el, y, d, yaw, pitch, r: k === 'cortex' ? 8.5 : k === 'time' ? 7 : PLACES[k] ? 5.5 : info.size ? 5.4 : 3.9, act: 0, want: 0, up: 1, born: info.from ? monthOf(info.from) : -1 };
}
const monthOf = s => { const [y, m] = s.split('-').map(Number); return (y - 2023) * 12 + m - 8; };

// ---- neurons: one dendrite per dream, one twig per real git branch
const wires = [], pulses = [];
function neurons() {
  const r = rng(77);
  for (const k in DREAMS) {
    const A = at.cortex, B = at[k], d = B.clone().sub(A), L = d.length(), dir = d.clone().normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x), w = (r() - .5) * 7;
    const p = [A.clone().addScaledVector(dir, 6.5).setY(-.6), A.clone().addScaledVector(dir, L * .42).addScaledVector(side, w).setY(-2.6), A.clone().addScaledVector(dir, L * .72).addScaledVector(side, -w * .55).setY(-2.2), B.clone().addScaledVector(dir, -(DREAMS[k].size ? 4.7 : 3.3)).setY(-.7)];
    const curve = new THREE.CatmullRomCurve3(p), b = new Builder(5); b.add(new THREE.TubeGeometry(curve, 60, .17, 8), DREAMS[k].color, 0, 0, 0, { tint: .12, m: 'gloss' });
    const br = DREAMS[k].b; [...br].forEach((c, i) => {
      const u = .1 + (i + .5) / br.length * .8, q = curve.getPointAt(u), t = curve.getTangentAt(u), a = i * 2.4, n = side.clone().multiplyScalar(cos(a)).add(new THREE.Vector3(0, abs(sin(a)) * .9 + .15, 0)), h = .9 + r() * 1.1;
      const e = c === 'm' ? q.clone().addScaledVector(t, 1.1) : q.clone().addScaledVector(t, .5).addScaledVector(n, h * 1.35), m = q.clone().addScaledVector(t, .5).addScaledVector(n, h * .8);
      b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([q, m, e]), 10, .045, 6), DREAMS[k].color, 0, 0, 0, { m: 'gloss' }); if (c === 'o') b.ico('!' + DREAMS[k].color, .14, e.x, e.y, e.z, 0);
    });
    const m = b.mesh(); world.add(m); wires.push({ k, m });
    const s = halo(world, DREAMS[k].color, 2.6, 0, 0, 0, .95); pulses.push({ k, s, curve, o: r(), v: .07 + r() * .05 });
  }
  // stepping path along the journey
  const path = new Builder(9); let lastK = null; for (const k of ['sleeper', 'fall', 'cortex', 'garden', 'time', 'wake']) { if (lastK) { const a = at[lastK], c = at[k], n = Math.round(a.distanceTo(c) / 1.9); for (let i = 1; i < n; i++) { const p = a.clone().lerp(c, i / n); if (p.distanceTo(a) > S[lastK].r + .6 && p.distanceTo(c) > S[k].r + .6) path.cyl('#f7e6c6', .42, .3, .22, p.x + sin(i) * .3, -.5 + sin(i * .8) * .25, p.z + cos(i * 1.3) * .3, 6, { ry: i }); } } lastK = k; } world.add(path.mesh());
}
// shared-tool synapses, drawn for the open dream
const synapse = new THREE.Group(); world.add(synapse);
function linkUp(k) { synapse.clear(); if (!DREAMS[k]) return; for (const o in DREAMS[k].links) { const d = at[o].clone().sub(at[k]).normalize(), a = at[k].clone().addScaledVector(d, S[k].r * .96), c = at[o].clone().addScaledVector(d, -S[o].r * .96), m = a.clone().lerp(c, .5).setY(2 + a.distanceTo(c) * .1), b = new Builder(3); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, c]), 60, .035, 6), '!#ffd9a0'); synapse.add(b.mesh()); } }

// ---- camera
const cam = { t: new THREE.Vector3(), yaw: 0, pitch: .8, d: 95, ox: 0, oy: 0 }, goal = { t: new THREE.Vector3(), yaw: 0, pitch: .8, d: 95, ox: 0, oy: 0 };
let open = null, reel = null, arriving = false, film = -1, filmT = 0, W = 1, H = 1, spin = 0;
function home(all) { goal.t.set(0, 0, all ? 0 : tall ? 10 : 5); goal.yaw = 0; goal.pitch = all ? .95 : .74; goal.d = tall ? (all ? 330 : 118) : (all ? max(150, 318 / camera.aspect) : max(90, 154 / camera.aspect)); goal.ox = goal.oy = 0; }
function resize() { W = innerWidth; H = innerHeight; lens.size(W, H, min(devicePixelRatio || 1, LITE ? 1.5 : 1.75)); camera.aspect = W / H; camera.updateProjectionMatrix(); if (arriving) idle(); else if (open && film < 0) offset(); }
function offset() { goal.ox = phone() ? 0 : 212 / W; goal.oy = phone() ? .27 : 0; }
const fit = () => phone() ? max(1.95, .95 / camera.aspect) : max(1, 1.05 / ((W - 424) / H));
addEventListener('resize', resize);

// ---- pointer: drag roams the canvas, or orbits the open scene
const touch = new Map(); let moved = 0, pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 1) moved = 0; pinch = 0; });
canvas.addEventListener('pointermove', e => {
  const p = touch.get(e.pointerId); if (!p) { hover(e); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; touch.set(e.pointerId, [e.clientX, e.clientY]); if (film >= 0 || arriving) return;
  if (touch.size === 2) { const [a, b] = [...touch.values()], q = hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / q); pinch = q; moved = 99; return; }
  moved += abs(dx) + abs(dy);
  if (open) { goal.yaw -= dx * .006; goal.pitch = min(1.45, max(-.12, goal.pitch + dy * .005)); spin = 0; }
  else { const k = 2 * goal.d * Math.tan(camera.fov * PI / 360) / H; goal.t.x = min(80, max(-80, goal.t.x - dx * k)); goal.t.z = min(80, max(-80, goal.t.z - dy * k / sin(goal.pitch))); }
});
const lift = e => { const was = touch.has(e.pointerId); touch.delete(e.pointerId); pinch = 0; if (e.type === 'pointerup' && was && moved < 7 && film < 0 && !open && !arriving) { const k = pick(e); if (k) enter(k); } };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
const zoom = f => { goal.d = open ? min(S[open].d * 2.6, max(S[open].d * .3, goal.d * f)) : min(330, max(26, goal.d * f)); };
canvas.addEventListener('wheel', e => { e.preventDefault(); if (arriving) { if (e.deltaY > 12) wakeUp(); return; } if (film < 0) zoom(Math.exp(max(-60, min(60, e.deltaY)) * .0022)); }, { passive: false });
const ray = new THREE.Raycaster(), ball = new THREE.Sphere(), hit = new THREE.Vector3();
function pick(e) { ray.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }, camera); let best = null, bd = 1e9; for (const k of keys) { if (S[k].up < .5) continue; ball.center.copy(at[k]).setY(S[k].y); ball.radius = S[k].r; if (ray.ray.intersectSphere(ball, hit)) { const d = hit.distanceTo(camera.position); if (d < bd) { bd = d; best = k; } } } return best; }
let hot = null; function hover(e) { if (open || film >= 0 || arriving) return; hot = pick(e); canvas.style.cursor = hot ? 'pointer' : ''; }

// ---- opening a scene
const blink = fn => { if (calm.matches) return fn(); $('lids').classList.add('shut'); setTimeout(() => { fn(); $('lids').classList.remove('shut'); }, 430); };
const snap = () => { cam.t.copy(goal.t); for (const q of ['yaw', 'pitch', 'd', 'ox', 'oy']) cam[q] = goal[q]; lens.fresh = true; };
function look(k, o = {}) { const s = S[k]; goal.t.copy(at[k]).setY(s.y + (o.y || 0)); goal.yaw = o.yaw ?? s.yaw; goal.pitch = o.pitch ?? s.pitch; goal.d = s.d * (o.d || 1) * fit(); offset(); }
function enter(k, keep) {
  if (!S[k]) return; if (k === 'sleeper' || k === 'fall') { leave(); return arrive(); }
  arriving = false; tend.i = -1; document.body.classList.remove('intro'); store('ek-dreamed', 1); const was = open; open = k; hot = null; spin = 1; for (const q in S) if (q !== k) S[q].want = 0;
  if (time.valueAsNumber < S[k].born) { time.value = 40; wind(); }
  document.body.classList.add('in'); document.body.classList.toggle('talk', k === 'wake'); document.body.classList.toggle('t', k === 'time'); $('panel').hidden = false; look(k); if (calm.matches) snap(); linkUp(k); draw(k);
  if (!keep) history.replaceState(null, '', '#' + (k === 'wake' ? 'talk' : k)); if (!was) $('close').focus({ preventScroll: true });
}
function leave() { if (!open) return; tend.i = -1; const k = open; open = null; for (const q in S) S[q].want = 0; document.body.classList.remove('in', 't', 'talk'); $('panel').hidden = true; linkUp(''); goal.t.copy(at[k]).multiplyScalar(.6); goal.yaw = 0; goal.pitch = .74; goal.d = tall ? 100 : 78; goal.ox = goal.oy = 0; if (calm.matches) snap(); history.replaceState(null, '', location.pathname); }
$('close').onclick = leave; addEventListener('keydown', e => { if (e.key === 'Escape') film >= 0 ? skip() : leave(); });
const step = d => enter(stops[(stops.indexOf(open) + d + stops.length) % stops.length]); $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);

const talk = $('talk'), stash = talk.parentNode; // the real contact form, moved into the panel when needed
function draw(k) {
  const q = S[k].info, box = $('body'); stash.append(talk); box.scrollTop = 0;
  const go = ([href, t]) => `<a class="b" href="${href}">${esc(t)}</a>`;
  if (k === 'garden') {
    box.innerHTML = `<p class="kind">${esc(q.kind)}</p><h2>${esc(q.name)}</h2><p class="dream-line">${esc(q.line)}</p><div class="go"><button id="act" class="main">${esc(q.act)}</button></div><div class="plants">${GARDEN.map((p, i) => `<button data-i="${i}" aria-pressed="false" style="--c:${p.color}">${p.shot ? `<img src="${p.shot}" alt="" loading="lazy" width="960" height="600">` : ''}<b>${esc(p.name)}</b><span>${esc(p.kind)}</span><em>${esc(p.text)}</em><small><i></i>${esc(p.stage)}. Last watered ${esc(p.watered)}.</small></button>`).join('')}</div>`;
    $('act').onclick = () => act(k); box.querySelectorAll('.plants button').forEach(b => b.onclick = () => plant(+b.dataset.i)); return;
  }
  if (PLACES[k]) {
    box.innerHTML = `<p class="kind">${esc(q.kind)}</p><h2>${esc(q.name)}</h2><p class="dream-line">${esc(q.line)}</p>${q.html || ''}<div class="go">${q.act ? `<button id="act" class="main">${esc(q.act)}</button>` : ''}${q.links.map(go).join('')}</div>`;
    if (k === 'wake') { box.append(talk); S.wake.want = 1; } else $('act').onclick = () => act(k); return;
  }
  const n = q.b.length, m = [...q.b].filter(c => c === 'm').length;
  box.innerHTML = `<p class="kind">${esc(q.kind)}. ${esc(q.own)}. Began ${esc(q.when)}.</p><h2>${esc(q.name)}</h2><p class="dream-line">${esc(q.dream)}</p><div class="tabs" role="group" aria-label="Case study"><button data-t="spark">The spark</button><button data-t="work">The work</button><button data-t="out">The outcome</button></div><div id="tab"></div><div class="go"><a class="b main" href="/work/${q.slug}/">Read the full case study</a>${q.live ? `<a class="b" href="${esc(q.live)}" target="_blank" rel="noopener">Visit the site</a>` : ''}</div><h3>Connected dreams</h3><div class="links">${Object.entries(q.links).map(([o, why]) => `<button data-k="${o}">${esc(DREAMS[o].name)} (${esc(why)})</button>`).join('')}</div>`;
  const nums = q.nums.length ? `<div class="nums">${q.nums.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>` : '';
  const T = { spark: `<p>${esc(q.spark)}</p>`, work: `<p>${esc(q.work)}</p>${n ? `<p class="small">Its branch of the cortex carries ${n} real git branch${n > 1 ? 'es' : ''}: ${m} merged${n - m ? `, ${n - m} still open` : ''}.</p>` : ''}`, out: `<p>${esc(q.out)}</p><img src="${q.shot}" alt="${esc(q.name)}, the finished work" loading="lazy" width="960" height="600">${nums}${q.quote ? `<blockquote>${esc(q.quote)}</blockquote>` : ''}` };
  const cams = { spark: { yaw: .45, pitch: .36 }, work: { yaw: 1.05, pitch: .72, d: .85 }, out: { yaw: -.3, pitch: .16, d: .78 } };
  const tab = t => { box.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); $('tab').innerHTML = T[t]; };
  box.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab(b.dataset.t); look(k, cams[b.dataset.t]); if (calm.matches) snap(); });
  box.querySelectorAll('.links button').forEach(b => b.onclick = () => enter(b.dataset.k)); tab('spark');
}
// walk up to one plant in the garden, or step back when it is picked again
function plant(i) {
  tend.i = tend.i === i ? -1 : i; document.querySelectorAll('.plants button').forEach((b, n) => b.setAttribute('aria-pressed', n === tend.i)); spin = tend.i < 0 ? 1 : 0;
  if (tend.i < 0) look('garden'); else { document.querySelectorAll('.plants button')[i].scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); const [x, z] = GARDEN[i].at; look('garden', { d: .5, pitch: .3, yaw: Math.atan2(x, z) + (z < 0 ? PI * .62 : .5) }); goal.t.x += x * .8; goal.t.z += z * .8; } if (calm.matches) snap();
}
let ride = null, rained = 0;
function act(k) {
  const s = S[k];
  if (k === 'cortex') { const all = Object.keys(DREAMS), o = all[Math.random() * all.length | 0]; if (calm.matches) return enter(o); s.want = 1; ride = { o, t: 0, p: pulses.find(p => p.k === o) }; return; }
  if (k === 'garden') { if (tend.i >= 0) plant(tend.i); s.want = 1; clearTimeout(rained); rained = setTimeout(() => { s.want = 0; }, 7000); return; }
  if (k === 'time') { if (time._run) return; const a = 40; let i = a; time._run = setInterval(() => { i--; const v = i >= 0 ? i : -i - 1; time.value = v; wind(); if (i <= -41) { clearInterval(time._run); time._run = 0; } }, 55); return; }
}

// ---- time
const time = $('time'), MN = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
function wind() { const v = time.valueAsNumber, m = v + 7, y = 2023 + (m / 12 | 0); $('when').textContent = MN[m % 12] + ' ' + y; const days = (Date.UTC(y, m % 12 + 1, 0) - Date.parse(WEEK0)) / 864e5; if (S.time) S.time.tick.week = min(WEEKS.own.length - 1, max(0, days / 7)); let n = 0; for (const k in DREAMS) if (S[k] && S[k].born <= v) n++; if (!open && film < 0) $('hint').textContent = v < 40 ? `${n} of ${Object.keys(DREAMS).length} dreams had begun.` : ROAM; }
time.oninput = wind;

// ---- camera moves: the way in, and the guided tour
const IN = [
  { k: 'sleeper', s: 4.4, h: 0, act: 1, a: {}, b: { yaw: 0, pitch: 1.15, d: .3, y: 2.6 } },
  { k: 'fall', s: 4.2, h: 0, act: .5, a: { yaw: .2, pitch: 1.44, d: .28, y: 5.6 }, b: { yaw: 1.5, pitch: 1.4, d: .2, y: -4.5 } },
  { k: 'cortex', s: 4, h: 0, a: { yaw: -.7, pitch: .1, d: .7 }, b: { yaw: 0, pitch: .5, d: 1.7 } }
];
const TOUR = [
  { k: 'cortex', s: 6, a: { yaw: -.9, pitch: .12, d: .75 }, b: { yaw: .35, pitch: .62, d: 2.3 }, cap: 'Every branch leads to something I designed and built.' },
  { k: 'kiosk', s: 6.5, a: { yaw: .9, pitch: .5, d: 1.7 }, b: { yaw: .15, pitch: .16, d: .72 }, cap: 'Only at the Kiosk: a magazine, radio, shop and member accounts, shipped in 14 days.' },
  { k: 'fizz', s: 6, a: { yaw: -.9, pitch: .1, d: .8 }, b: { yaw: .4, pitch: .42, d: .85 }, cap: 'FIZZ: a slow prototype became 16 motion modules and a store theme to match.' },
  { k: 'bbme', s: 6, a: { yaw: .9, pitch: .02, d: .7 }, b: { yaw: .1, pitch: .2, d: .8, y: 1 }, cap: 'Built By Me EZ: a trainer who sold by text now sells six packages online.' },
  { k: 'snooze', s: 6, a: { yaw: -.5, pitch: .12, d: .75 }, b: { yaw: .55, pitch: .3, d: .9 }, cap: 'Snooze Lane: an iPhone alarm that wakes you before your stop, even underground.' },
  { k: 'garden', s: 6.5, a: { yaw: -.7, pitch: .2, d: .85 }, b: { yaw: .5, pitch: .4, d: .8 }, cap: 'The garden: what I’m still watering, before it’s ready to show.' },
  { k: 'time', s: 7, turn: 1, a: { yaw: .7, pitch: .3, d: 1.2 }, b: { yaw: 0, pitch: .04, d: .72, y: 1.4 }, cap: 'Every tower is a week of work.' },
  { k: 'wake', s: 6, act: 1, a: { yaw: -.35, pitch: .5, d: 1.35 }, b: { yaw: .3, pitch: .17, d: .8 }, cap: 'What have you been dreaming of building?' }
];
function beat(i) {
  if (i < 0) return; if (i >= reel.length) return reel === IN ? land() : stop('wake');
  const go = () => { film = i; filmT = 0; const f = reel[i]; for (const q in S) S[q].want = 0; if (f.act) { S[f.k].want = f.act; if (f.k !== 'sleeper') S[f.k].act = 0; } $('cap').textContent = f.cap || ''; shot(calm.matches ? 1 : 0); snap(); };
  const same = film >= 0 && reel[film].k === reel[i].k && i === film + 1; same ? go() : blink(go);
}
function shot(u) { const f = reel[film], s = S[f.k], e = ease(u), m = q => lerp(f.a[q] ?? (q === 'd' ? 1 : 0), f.b[q] ?? (q === 'd' ? 1 : 0), e); goal.t.copy(at[f.k]).setY(s.y + m('y')); goal.yaw = m('yaw'); goal.pitch = m('pitch'); goal.d = s.d * m('d') * (f.k === 'fall' ? 1 : max(1, 1 / camera.aspect)); goal.ox = lerp(f.a.ox || 0, 0, e); goal.oy = lerp(f.a.oy ?? (f.k === 'fall' ? 0 : .06), f.k === 'fall' || reel === IN ? 0 : .06, e); if (f.turn) { time.value = Math.round(40 - 40 * sin(u * PI)); wind(); } }
function stop(k) { blink(() => { film = -1; for (const q in S) S[q].want = 0; time.value = 40; document.body.classList.remove('film'); $('film').hidden = true; wind(); if (k) enter(k); else home(); snap(); if (!k) $('play').focus(); }); }
const roll = r => { reel = r; $('film').hidden = false; document.body.classList.toggle('tour', r === TOUR); document.body.classList.add('film'); };
$('play').onclick = () => { roll(TOUR); beat(0); $('fnext').focus(); };
$('fnext').onclick = () => beat(film + 1); $('fprev').onclick = () => beat(max(0, film - 1));
const skip = () => reel === IN ? blink(() => { land(); snap(); }) : stop(); $('fstop').onclick = skip;

// ---- arrival: asleep above the clouds, until you ask to come in
function idle() { const s = S.sleeper, up = innerHeight > innerWidth; goal.t.copy(at.sleeper).setY(s.y + (up ? .3 : 0)); goal.yaw = .24; goal.pitch = .05; goal.d = s.d * (up ? 1.25 : 1.02); goal.ox = up ? 0 : -.17; goal.oy = up ? .2 : .02; }
function arrive() { arriving = true; document.body.classList.add('intro'); for (const q in S) S[q].want = 0; idle(); snap(); }
function wakeUp() {
  if (!arriving || film >= 0 || !ready) return; if (calm.matches) { land(); return snap(); }
  arriving = false; const s = S.sleeper; IN[0].a = { yaw: cam.yaw, pitch: cam.pitch, d: cam.d / (s.d * max(1, 1 / camera.aspect)), y: cam.t.y - s.y, ox: cam.ox, oy: cam.oy };
  document.body.classList.remove('intro'); roll(IN); film = 0; filmT = 0; S.sleeper.want = 1; $('fstop').focus({ preventScroll: true });
}
function land() { arriving = false; film = -1; reel = null; store('ek-dreamed', 1); for (const q in S) S[q].want = 0; document.body.classList.remove('film', 'tour', 'intro'); $('film').hidden = true; time.value = 40; home(); wind(); $('play').focus({ preventScroll: true }); }
$('enter').onclick = wakeUp; $('straight').onclick = () => { if (ready) blink(() => { land(); snap(); }); };
let ready = false, swipe = null;
$('intro').addEventListener('touchstart', e => { swipe = e.touches[0].clientY; }, { passive: true }); $('intro').addEventListener('touchmove', e => { if (swipe !== null && swipe - e.touches[0].clientY > 60) { swipe = null; wakeUp(); } }, { passive: true });
$('intro').addEventListener('wheel', e => { if (e.deltaY > 12) wakeUp(); }, { passive: true });
$('hire').onclick = () => enter('wake');
$('plain').onclick = () => { try { localStorage.setItem('ek-view', 'simple'); } catch (e) {} location.reload(); };
// "Start a project" opens the last scene, where the contact form is
document.querySelector('[data-header]').addEventListener('click', e => { const a = e.target.closest('a'); if (!a || !root.classList.contains('dreaming') || !ready || e.metaKey || e.ctrlKey) return; if (a.classList.contains('header-cta')) { e.preventDefault(); if (film >= 0) { film = -1; document.body.classList.remove('film', 'tour'); $('film').hidden = true; } enter('wake'); } else if (a.classList.contains('brand')) { e.preventDefault(); if (film >= 0) skip(); else if (open) leave(); else if (!arriving) home(); } });
// "Garden" in the site's own menus opens the garden here, without leaving the dream
document.addEventListener('click', e => { const a = e.target.closest?.('a[href="/#garden"]'); if (!a || !root.classList.contains('dreaming') || !ready || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (root.classList.contains('menu-open')) document.querySelector('[data-menu-btn]').click(); if (film >= 0) { film = -1; document.body.classList.remove('film', 'tour'); $('film').hidden = true; } enter('garden'); });
$('fit').onclick = () => { home(goal.d < (tall ? 250 : 170 / min(1.4, camera.aspect) * 1.2)); if (calm.matches) snap(); };
// if frames come slowly, trade resolution first, then contact shading and depth of field
const slowly = { n: 0, sum: 0 }; let soft = 1;
function pace(ms) { if (self.__scene?.lock || document.hidden || ms > .4) return; slowly.sum += ms; if (++slowly.n < 40) return; const a = slowly.sum / 40; slowly.n = slowly.sum = 0; if (a < (film >= 0 ? .052 : .027)) return; if (lens.scale > .62) { lens.scale *= .84; resize(); } else if (lens.rich) lens.rich = false; else soft = 0; }

// ---- frame loop
const P = new THREE.Vector3(), clock = new THREE.Clock(); let T = 0, wait = 0, beatN = 0; renderer.shadowMap.autoUpdate = false;
function frame() {
  // the journey runs at a true 24 frames a second, like film; roaming runs as fast as the screen
  const slow = calm.matches, movie = film >= 0 && !slow; wait += clock.getDelta(); if (movie && wait < 1 / 24 - .003) return; pace(wait);
  const dt = movie ? min(3, max(1, Math.round(wait * 24))) / 24 : min(.05, wait); wait = 0; T += slow ? 0 : dt; setTime(T);
  if (film >= 0) { filmT += dt; const f = reel[film]; if (!slow) shot(min(1, filmT / f.s)); if (!slow && filmT > f.s + (f.h ?? 1.4)) { const n = film + 1; filmT = -1e6; beat(n); } }
  if (ride) { ride.t += dt / 2.1; ride.p.curve.getPointAt(min(1, ease(min(1, ride.t))), P); goal.t.copy(P).setY(1); goal.d = lerp(goal.d, 26, .06); goal.pitch = .5; ride.p.s.scale.setScalar(6); if (ride.t >= 1) { const o = ride.o; ride.p.s.scale.setScalar(2.6); ride = null; S.cortex.want = 0; enter(o); } else if (open !== 'cortex') ride = null; }
  if (open && spin && !ride && !slow && !touch.size) goal.yaw += dt * .05;
  const k = film >= 0 ? 1 : 1 - Math.exp(-dt * 4.2); cam.t.lerp(goal.t, k); for (const q of ['yaw', 'pitch', 'd', 'ox', 'oy']) cam[q] = lerp(cam[q], goal[q], k);
  const hand = slow || !(open || arriving || film >= 0) ? 0 : film >= 0 ? .007 : .0035, yaw = cam.yaw + hand * (sin(T * 1.3) + .5 * sin(T * 2.9 + 1)), pitch = cam.pitch + hand * (sin(T * 1.1 + 2) + .5 * sin(T * 3.3));
  camera.position.set(cam.t.x + cam.d * sin(yaw) * cos(pitch), cam.t.y + cam.d * sin(pitch), cam.t.z + cam.d * cos(yaw) * cos(pitch)); camera.lookAt(cam.t);
  camera.setViewOffset(W, H, cam.ox * W, cam.oy * H, W, H);
  world.fog.near = cam.d * 1.15 + 14; world.fog.far = cam.d * 2.4 + 130;
  const sh = min(60, cam.d * .62), sc = sun.shadow.camera; if (abs(sc.right - sh) > .5) { sc.left = sc.bottom = -sh; sc.right = sc.top = sh; sc.near = 1; sc.far = 260; sc.updateProjectionMatrix(); }
  sun.shadow.normalBias = .02 + sh * .005; sun.target.position.copy(cam.t); sun.position.copy(cam.t).add(P.set(-62, 66, 44)); rim.target.position.copy(cam.t); rim.position.copy(cam.t).add(P.set(...SUN).multiplyScalar(100));
  const date = time.valueAsNumber, focus = arriving ? 'sleeper' : film >= 0 ? reel[film].k : open;
  camera.updateMatrixWorld();
  for (const q of keys) {
    const s = S[q]; if (!s) continue; s.act = lerp(s.act, s.want, 1 - Math.exp(-dt * 1.7)); if (s.act < .002 && !s.want) s.act = 0; s.up = lerp(s.up, date >= s.born ? 1 : 0, 1 - Math.exp(-dt * 5));
    const near = !focus || focus === q || cam.t.distanceTo(at[q]) < 45; if (near && s.up > .03) s.tick(T + s.r, s.act, slow ? 0 : dt);
    const block = focus && focus !== q && at[q].distanceTo(camera.position) < cam.d * 1.02 + 2; s.gone = lerp(s.gone || 0, block ? 1 : 0, 1 - Math.exp(-dt * 7)); s.root.visible = s.up > .03 && s.gone < .97; s.root.scale.setScalar(max(.01, s.up * (1 - s.gone))); s.root.position.y = (s.up - 1) * 12 + (slow ? 0 : sin(T * .5 + at[q].x) * .22);
    // labels
    if (!open && !arriving && film < 0) { P.copy(at[q]); P.y = q === 'time' ? -2 : -1.2; P.z += tall && !PLACES[q] ? s.r * .9 : s.r; P.project(camera); const on = P.z < 1 && s.up > .6 && (PLACES[q] || hot === q || cam.d < (s.info.size ? (tall ? 160 : 118) : (tall ? 145 : 100))); s.el.style.opacity = on && (1 - P.y) / 2 * H > (W <= 1260 ? 172 : 84) ? 1 : 0; s.el.style.transform = `translate(${((P.x + 1) / 2 * W).toFixed(1)}px,${((1 - P.y) / 2 * H).toFixed(1)}px) translate(-50%,0)`; }
  }
  for (const w of wires) w.m.visible = S[w.k].up > .5 && !(S[w.k].gone > .5);
  for (const p of pulses) { const u = (T * p.v + p.o) % 1; if (!(ride && ride.p === p)) p.curve.getPointAt(u, p.s.position); else p.s.position.copy(goal.t).setY(-.8); p.s.visible = S[p.k].up > .5; }
  if (!LITE || ++beatN % 2) renderer.shadowMap.needsUpdate = true;
  lens.focus = cam.d; lens.aperture = soft * (open || arriving || film >= 0 ? 1.5 : .22); lens.render(dt, T);
}
function sky() {
  const r = rng(31); dust(world, 420, '#fff0d8', .7, () => [(r() - .5) * 260, -30 + r() * 60, (r() - .5) * 220], 3);
}

$('index').innerHTML = stops.map(k => `<button data-k="${k}" style="--c:${(PLACES[k] || DREAMS[k]).color}"><i></i>${esc((PLACES[k] || DREAMS[k]).name)}</button>`).join('');
$('index').onclick = e => { const b = e.target.closest('button'); if (b) enter(b.dataset.k); };
const live = JSON.parse($('dream-data').textContent); for (const k in DREAMS) Object.assign(DREAMS[k], live[DREAMS[k].slug]); // live links and screenshots, from the case study data
const rest = () => new Promise(r => setTimeout(r)), bar = $('enter'); // lets the page paint while islands are built
canvas.addEventListener('webglcontextrestored', () => mood(now));
if (root.classList.contains('dreaming')) {
  document.body.classList.add('intro');
  for (let i = 0; i < keys.length; i++) { grow(keys[i], i); bar.style.setProperty('--p', (i + 1) / keys.length); if (i % 2) await rest(); }
  neurons(); sky(); lens = new Lens(renderer, world, camera); if (calm.matches) lens.blur = false; mood(now); resize();
  const hash = () => { const h = location.hash.slice(1), k = h === 'talk' ? 'wake' : h; if (S[k] && k !== open) { enter(k, true); snap(); return true; } };
  wind(); ready = true; document.body.classList.add('ready'); bar.textContent = 'Enter my mind';
  if (!hash()) { if (store('ek-dreamed')) { land(); snap(); } else arrive(); }
  addEventListener('hashchange', hash); renderer.setAnimationLoop(frame);
  if (/[?&]studio/.test(location.search)) self.__scene = { S, cam, goal, renderer, enter, leave, snap, lens, camera, world, mood, home, land, arrive }; // for tests and for rendering the stills
}
