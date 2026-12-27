# python render.py <scene> <outdir> <frames> [w h samples] [only frame,frame]
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenes import SCENES
name, out, n = sys.argv[1], sys.argv[2], int(sys.argv[3]); w, h, q = (int(x) for x in (sys.argv[4:7] or (960, 600, 40))); only = [int(x) for x in sys.argv[7].split(',')] if len(sys.argv) > 7 else range(n); os.makedirs(out, exist_ok=True)
s, move = SCENES[name](dict(w=w, h=h, samples=q))
# twice as wide as tall: the same picture with more world on the left, so the page's words have somewhere to sit
if w == 2 * h: s.cam.data.sensor_width = 45; s.cam.data.shift_x = -.1
for i in only:
    p = f'{out}/{name}-{i:03d}.png'
    if os.path.exists(p) and len(sys.argv) <= 7: continue
    t = time.time(); move(i / (n - 1)); s.shot(p); print(name, i, round(time.time() - t, 1), flush=True)
