# the fall into the mind: a shaft built out of a whole city, wired with neurons, that opens onto the dreamscape
from studio import *
import json
L, N, R = 430, 10, 14.2
def tunnel(o, root='.'):
    s = Set(sun=(.03, 1, .05), sun_col='#dfeaf0', sun_k=6, sun_size=.12, sky='#1c4552', horizon='#5b8088', glow='#ffd9a8', low='#17363f', fog=.0075, fog_h=1e9, amb=.55, exposure=.1, **o); rd = random.Random(11); s.S.render.use_motion_blur = True; s.S.render.motion_blur_shutter = .5
    kinds = [s.hide(s.facade(3, 5, depth=3, seed=i, roof=False, sides=False, shop=i != 1)) for i in range(3)]; zinc = s.mats['zinc']; iron = s.mats['iron']; T = 4.4 + 5 * 3.4; rings = []
    for k in range(int(L / (T + 1.6))):
        root_ = s.obj('ring', None); y = 6 + k * (T + 1.6); root_.location = (0, y, 0); last = max(0, k - 13) / 4; n = N; tw = k * .31
        for i in range(n):
            if k > 3 and rd.random() < .1: continue
            a = i / n * 2 * pi; r = R + last * last * 16 + (rd.uniform(0, 1.6) if k > 2 else 0); out = Vector((cos(a), 0, sin(a))); up = Vector((0, 1 if (i + k) % 2 else -1, 0)); inn = -out; tan = inn.cross(up); M = Matrix((tan, inn, up)).transposed().to_4x4()
            c = s.copy(rd.choice(kinds)); tilt = Matrix.Rotation(-(last * .5) * (1 if up.y > 0 else -1), 4, 'X') if last else Matrix(); c.matrix_world = Matrix.Translation(out * (r + 1.5) + Vector((0, -T / 2 * up.y, 0))) @ M @ tilt; c.parent = root_
        hoop = s.ring(zinc, R + 3 + last * last * 16, R - .5 + last * last * 16, .8); hoop.location = (0, T / 2 + .8, 0); hoop.parent = root_; rings.append((root_, tw, (1 if k % 2 else -1) * (.12 + .04 * (k % 3)))) 
    # neurons run the length of the shaft and branch toward the middle
    fib, hot = s.light('fibre', '#ff8a4c', 4), s.light('spark', '#fff0d0', 26)
    def tube(pts, r, m, name='n'):
        c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 2; c.resolution_u = 5; p = c.splines.new('NURBS'); p.points.add(len(pts) - 1); p.use_endpoint_u = True
        for q, v in zip(p.points, pts): q.co = (*v, 1); q.radius = v.z * 0 + 1
        c.materials.append(m); return s.obj(name, c)
    sparks = []
    for j in range(11):
        a, r, pts = j / 11 * 2 * pi, rd.uniform(8.5, 12), []; dr = rd.choice((-1, 1)) * rd.uniform(.006, .012)
        for i in range(int(L / 7)): y = i * 7; a += dr * 7 + rd.uniform(-.09, .09); r = min(12.6, max(6.5, r + rd.uniform(-1.1, 1.1))); pts.append(Vector((cos(a) * r, y, sin(a) * r)))
        tube(pts, .035 if j % 3 else .075, fib)
        for i in range(3, len(pts) - 2, 2):
            b = pts[i]; q = [b]; d = Vector((-b.x, 0, -b.z)).normalized()
            for h in range(4): q.append(q[-1] + Vector((rd.uniform(-1, 1), rd.uniform(.6, 2.6), rd.uniform(-1, 1))) + d * rd.uniform(-.2, .8))
            tube(q, .018, fib); sparks.append(q[-1]); sparks.append(b)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.13); sp = bpy.context.object; sp.data.materials.append(hot); s.hide(sp)
    for v in sparks: s.copy(sp, v, sc=rd.uniform(.4, 1.3))
    # the work drifts past: real covers on lit screens, and doors standing open
    covers = [f'{root}/assets/work/{d}/cover-sm.webp' for d in sorted(os.listdir(f'{root}/assets/work')) if os.path.exists(f'{root}/assets/work/{d}/cover-sm.webp')]; rd.shuffle(covers); drift = []
    for i, f in enumerate(covers[:16]):
        m = bpy.data.materials.new('cover'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f); e = n.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.5; l.new(t.outputs[0], e.inputs[0]); s._finish(m, e.outputs[0])
        w = 4.6; h = w * .625; me = bpy.data.meshes.new('scr'); me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(m); g = s.obj('scr', me); b = s.boxes('bez', [(0, (0, .1, 0), (w + .22, .16, h + .22))], [iron], .03); b.parent = g
        a = i * 2.4 + .5; r = 6.4 + (i % 3) * .9; y = 34 + i * 22; g.location = (cos(a) * r, y, sin(a) * r); to = Vector((0, y - 17, 0)) - g.location; g.rotation_mode = 'QUATERNION'; g.rotation_quaternion = to.to_track_quat('-Y', 'Z') @ Euler((0, rd.uniform(-.25, .25), 0)).to_quaternion(); drift.append((g, a, r, y, g.rotation_quaternion.copy()))
    wood, glow = s.mat('door', '#6d2b1f', .45, wear=.3, scale=1.2, coat=.3), s.light('doorl', '#ffd9a0', 7)
    for i in range(9):
        a = i * 2.4 + 1.7; r = 5.6 + (i % 2) * 1.6; y = 46 + i * 41; d = s.boxes('door', [(0, (-1.05, 0, 0), (.16, .3, 4.4)), (0, (1.05, 0, 0), (.16, .3, 4.4)), (0, (0, 0, 2.2), (2.26, .3, .16)), (1, (0, .1, 0), (1.95, .04, 4.3))], [wood, glow], .02); lf = s.boxes('leaf', [(0, (.95, 0, 0), (1.9, .1, 4.2))], [wood], .03); lf.parent = d; lf.location = (-.95, -.1, 0); lf.rotation_euler = (0, 0, -1.15); d.rotation_euler = (rd.uniform(-1, 1), rd.uniform(0, 6), rd.uniform(-.7, .7)); d.location = (cos(a) * r, y, sin(a) * r); drift.append((d, a, r, y, None))
    end = 6 + len(rings) * (T + 1.6) - 4; c = s.cam.data; c.clip_start = .05
    def path(t): return -8 + (end + 26) * (.16 * t + .84 * t ** 2.35)
    def pose(f, t):
        y = path(t); roll = 1.9 * t ** 1.6; wob = (1 - smooth(.6, .95, t)); s.look((sin(t * 9) * 1.1 * wob * smooth(0, .2, t), y, cos(t * 7) * .9 * wob * smooth(0, .2, t)), (0, y + 40, 0), lerp(24, 15, smooth(.25, .85, t)), roll); s.cam.keyframe_insert('location', frame=f); s.cam.keyframe_insert('rotation_quaternion', frame=f); c.keyframe_insert('lens', frame=f)
        for o, tw, sp in rings: o.rotation_euler = (0, tw + sp * t * 5, 0); o.keyframe_insert('rotation_euler', frame=f)
        for o, a, r, y0, q in drift: aa = a + t * .7; o.location = (cos(aa) * r, y0, sin(aa) * r); o.keyframe_insert('location', frame=f)
    def hole(t): return c.lens / 20.25 * (R + 9) / max(.5, end - path(t))      # radius of the opening, as a share of the frame height
    return s, pose, hole
if __name__ == '__main__':
    out, n, w, h, q = sys.argv[1], *map(int, sys.argv[2:6]); only = [int(x) for x in sys.argv[6].split(',')] if len(sys.argv) > 6 else range(n); os.makedirs(out, exist_ok=True); s, pose, hole = tunnel(dict(w=w, h=h, samples=q), os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..') if not os.environ.get('SITE') else os.environ['SITE'])
    H = []
    for f in range(-1, n + 1): pose(f + 10, max(0, min(1.02, f / (n - 1))))
    for f in range(n): H.append(round(hole(f / (n - 1)), 4))
    json.dump(H, open(out + '/hole.json', 'w'))
    for f in only:
        p = f'{out}/t-{f:03d}.png'
        if os.path.exists(p) and len(sys.argv) <= 6: continue
        t = time.time(); s.S.frame_set(f + 10); s.shot(p); print('tunnel', f, round(time.time() - t, 1), flush=True)
