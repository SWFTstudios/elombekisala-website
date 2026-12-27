// Brings one service world to life at a time: the card under the pointer, the card in the middle
// of the screen on touch, or the picture at the top of a service's page. The still picture is
// always there underneath, so nothing is lost if 3D is missing, slow or not wanted.
import { Stage } from './service-stage.js';
const $$ = s => [...document.querySelectorAll(s)], root = document.documentElement, touch = matchMedia('(pointer: coarse)').matches;
const els = $$('[data-world]'), LOOP = 9; let stage, on, t0, last, slow, raf, want = null, tx = 0, ty = 0, dead = false;
const mood = () => root.dataset.theme === 'light' ? 'dawn' : 'dusk';
function sleep(el) {
  if (!on || on !== el) return; cancelAnimationFrame(raf);
  // leave the last picture behind and let it melt back into the still
  const g = document.createElement('canvas'); g.className = 'world-ghost'; g.width = stage.canvas.width; g.height = stage.canvas.height; stage.draw((last - t0) / 1000 / LOOP); g.getContext('2d').drawImage(stage.canvas, 0, 0);
  stage.canvas.replaceWith(g); el.classList.remove('is-live'); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease' }).onfinish = () => g.remove(); on = null;
}
function wake(el) {
  if (dead || on === el) return; if (on) sleep(on);
  try { stage ??= new Stage({ shadows: touch ? 1024 : 2048 }); } catch { dead = true; return; }
  const r = el.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2); if (!r.width) return;
  stage.R.setPixelRatio(1); stage.R.setSize(Math.round(r.width * q), Math.round(r.width * .75 * q), false); stage.mood(mood()); stage.open(el.dataset.world); stage.draw(0);
  el.append(stage.canvas); el.classList.add('is-live'); on = el; tx = ty = 0; t0 = last = performance.now(); slow = 0; raf = requestAnimationFrame(tick);
}
function tick(now) {
  const dt = Math.min(100, now - last), n = now - t0; last = now;
  if (n > 800) { slow = slow * .95 + (now - (tick.p || now)) * .05; if (slow > 45) { const el = on; sleep(el); dead = true; return; } } tick.p = now; // too slow here: keep the stills
  const k = 1 - Math.exp(-dt / 180); stage.turn += (tx * .55 - stage.turn) * k; stage.nod += (ty * .16 - stage.nod) * k; stage.draw(n / 1000 / LOOP); raf = requestAnimationFrame(tick);
}
const steer = (el, e) => { const r = el.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)); ty = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1)); };
const seen = new Map(), io = new IntersectionObserver(es => { for (const e of es) seen.set(e.target, e.isIntersecting); choose(); }, { threshold: .55 });
// what should be awake when nobody is pointing at anything
function choose() {
  if (want) return; let best = null, d = 1e9;
  for (const el of els) if (seen.get(el) && (touch || el.dataset.lead !== undefined)) { const r = el.getBoundingClientRect(), k = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (k < d) { d = k; best = el; } }
  if (best) wake(best); else if (on) sleep(on);
}
for (const el of els) {
  io.observe(el); const zone = el.closest('a, figure') || el; let hold;
  if (!touch) {
    zone.addEventListener('pointerenter', () => { hold = setTimeout(() => { want = el; wake(el); }, 60); });
    zone.addEventListener('pointermove', e => on === el && steer(zone, e));
    zone.addEventListener('pointerleave', () => { clearTimeout(hold); if (want === el) want = null; tx = ty = 0; if (el.dataset.lead === undefined) sleep(el); choose(); });
  }
  zone.addEventListener('focusin', () => { if (zone.matches(':focus-visible')) { want = el; wake(el); } }); zone.addEventListener('focusout', () => { if (want === el) { want = null; if (el.dataset.lead === undefined) sleep(el); choose(); } });
}
if (touch) { let w; addEventListener('scroll', () => { clearTimeout(w); w = setTimeout(choose, 140); }, { passive: true }); }
new MutationObserver(() => { if (on) stage.mood(mood()); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else if (on) { t0 += performance.now() - last; last = tick.p = performance.now(); raf = requestAnimationFrame(tick); } });
addEventListener('resize', () => { if (on) { const el = on; sleep(el); wake(el); } });
