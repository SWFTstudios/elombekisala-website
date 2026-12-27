# One function per scene. Each builds its set and returns move(t): t = 0 is an ordinary place,
# t = 1 is the moment it stops obeying the rules.
from studio import *

# the page opener: a Paris street that folds up and over itself
def city(o):
    s = Set(sun=(.25, .9, .33), sun_k=3.2, sky='#2b5866', horizon='#8fa09e', glow='#ffa368', low='#3a4344', fog=.0026, fog_h=400, amb=.9, exposure=.35, **o)
    kinds = [s.hide(s.facade(b, f, seed=i)) for i, (b, f) in enumerate(((5, 5), (6, 5), (4, 6), (5, 4)))]; road = s.mat('road', '#23272a', .42, wear=.4, scale=.25, bump=.5); walk = s.mat('walk', '#7d776b', .7, panel=(1.2, 1.2, .02)); line = s.mat('line', '#b9b4a8', .7); iron = s.mat('iron', '#0c0d0f', .5, .6)
    W = 11; items = []; rd = random.Random(3)
    for side in (-1, 1):
        for row in range(3):
            y = -48
            while y < 430:
                k = rd.randrange(4); w = (5, 6, 4, 5)[k] * 3; c = s.copy(kinds[k]); items.append((c, side * (W + 5.7 + row * 24), y + w / 2, -side * pi / 2 if side > 0 else pi / 2, 0)); y += w + (.02 if (y // 90) == ((y + w) // 90) else 12 if y > 60 else .02)
    lamp = s.boxes('lamp', [(0, (0, 0, 2.6), (.13, .13, 5.2)), (0, (0, 0, .3), (.34, .34, .6)), (0, (0, 0, 5.95), (.5, .5, .08)), (1, (0, 0, 5.55), (.3, .3, .62))], [iron, s.light('lampl', '#ffbe7a', 14)]); s.hide(lamp)
    for y in range(-20, 430, 22):
        for q in (-1, 1): items.append((s.copy(lamp), q * 7.6, y, 0, 0))
    cars = [s.boxes('car', [(0, (0, 0, .62), (1.8, 4.4, .62)), (1, (0, -.15, 1.15), (1.55, 2.3, .5)), (0, (0, -.15, 1.42), (1.4, 1.9, .08))] + [(2, (x, y, .34), (.22, .66, .66)) for x in (-.82, .82) for y in (-1.4, 1.4)] + [(3, (x, -2.2, .72), (.36, .05, .14)) for x in (-.6, .6)], [s.mat('car%d' % i, c, .25, .3, wear=.1, coat=1), s.panes('cg', lit=0), iron, s.light('tail', '#ff3a20', 6)], .12) for i, c in enumerate(('#15191c', '#5b5f61', '#7c2f1f'))]
    for c in cars: s.hide(c)
    for i in range(34): q = rd.choice((-1, 1)); items.append((s.copy(rd.choice(cars)), q * 5.4, 34 + i * 11 + rd.uniform(-2, 2), 0 if q > 0 else pi, 0))
    # ground strips that bend with the street
    N = 230; Y = [-40 + i * 2.05 for i in range(N)]
    def strip(m, x0, x1, z, name): return s.mesh(name, [(x, y, z) for y in Y for x in (x0, x1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(N - 1)], m)
    strips = [(strip(road, -7, 7, 0, 'r'), (-7, 7), 0), (strip(line, -.12, .12, .012, 'c'), (-.12, .12), .012)] + [(strip(walk, a, b, .16, 'w'), (a, b), .16) for a, b in ((-85, -7), (7, 85))]
    def path(y, k):
        # flat to y0, then an arc of radius R turning through 180 degrees * k, then straight on
        y0, R, A = 62, 52 + (1 - k) * 280, pi * .985 * k
        if y < y0 or A < 1e-4: return y, 0, 0
        L = R * A; u = min(y - y0, L); a = u / R; py, pz = y0 + sin(a) * R, (1 - cos(a)) * R; e = max(0, y - y0 - L); return py + cos(a) * e, pz + sin(a) * e, a
    s.person((-1.1, 10.5, 0), .05)
    def move(t):
        k = smooth(0, 1, t) * .74
        for c, x, y, r, z in items: py, pz, a = path(y, k); c.matrix_world = Matrix.Translation((x, py, pz)) @ Matrix.Rotation(a, 4, 'X') @ Matrix.Rotation(r, 4, 'Z')
        for o2, xs, z in strips:
            v = o2.data.vertices
            for i, y in enumerate(Y):
                py, pz, a = path(y, k)
                for j, x in enumerate(xs): v[2 * i + j].co = (x, py - sin(a) * z, pz + cos(a) * z)
            o2.data.update()
        s.look((.6 - .6 * t, -3 + 5 * t, 1.25), (-.3, 40, lerp(9, 26, k)), lerp(24, 13.5, k))
    return s, move

def bend(y, y0, R, A):
    if y < y0 or A < 1e-4: return y, 0, 0
    u = min(y - y0, R * A); a = u / R; e = max(0, y - y0 - R * A); return y0 + sin(a) * R + cos(a) * e, (1 - cos(a)) * R + sin(a) * e, a
def stand(c, x, y, z, a, r=0, k=1): c.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'X') @ Matrix.Rotation(r, 4, 'Z') @ Matrix.Scale(k, 4)
def tower(s, w, d, floors, fl=3.6, bay=3, lit=.32, stone=None, name='tpanes'):
    g = s.panes(name, bay, fl, lit, 3.2); st = stone or s.mat('conc', '#6f7472', .75, wear=.4, scale=.2, panel=(3, 3.6, .02)); H = floors * fl; P = [(1, (0, 0, H / 2), (w - .5, d - .5, H))]
    P += [(0, (0, 0, k * fl), (w, d, .42)) for k in range(floors + 1)]
    for i in range(int(w / bay) + 1): P += [(0, (-w / 2 + i * w / int(w / bay), q * (d / 2 - .1), H / 2), (.3, .5, H)) for q in (-1, 1)]
    for i in range(int(d / bay) + 1): P += [(0, (q * (w / 2 - .1), -d / 2 + i * d / int(d / bay), H / 2), (.5, .3, H)) for q in (-1, 1)]
    return s.boxes('tower', P, [st, g])
def sea(s, z=0, **k): return s.mesh('sea', [(-900, -200, z), (900, -200, z), (900, 1800, z), (-900, 1800, z)], [(0, 1, 2, 3)], s.water(**k))

# 1. a blank wall that opens onto another morning
def websites(o):
    s = Set(sun=(-.7, -.5, .5), sun_k=1.1, sun_col='#9fc3cc', sky='#1d434f', horizon='#6b8587', glow='#2a4148', low='#17292d', fog=.0045, amb=1, exposure=.45, **o); wall = s.mat('wall', '#4d5452', .7, wear=.5, scale=.12, streak=.6, panel=(3, 3, .025)); sea(s, bump=.07, scale=.25)
    W, H, X, Z = 74, 40, 36, 22.5; y = 46
    s.boxes('wall', [(0, (-(W + X) / 4, y, H / 2), ((W - X) / 2, 5, H)), (0, ((W + X) / 4, y, H / 2), ((W - X) / 2, 5, H)), (0, (0, y, (H + Z) / 2), (X, 5, H - Z))], [wall])
    # the other morning: a painted sky with a real sun, lit from inside
    m = bpy.data.materials.new('dawn'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); tc = n.new('ShaderNodeTexCoord'); sx = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sx.inputs[0]); r = n.new('ShaderNodeValToRGB'); mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = 26; l.new(sx.outputs[2], mr.inputs[0]); l.new(mr.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].color = hexc('#ffd9a0'); e[1].color = hexc('#5a7f8f')
    for p, c in ((.14, '#ffb070'), (.36, '#f58460'), (.62, '#b07078')): k = e.new(p); k.color = hexc(c)
    cl = n.new('ShaderNodeTexNoise'); cl.inputs['Detail'].default_value = 7; mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.09, 1, .5); l.new(tc.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], cl.inputs['Vector']); cr = n.new('ShaderNodeMapRange'); cr.inputs[1].default_value = .42; cr.inputs[2].default_value = .68; cr.inputs[3].default_value = .75; cr.inputs[4].default_value = 2.2; l.new(cl.outputs[0], cr.inputs[0]); em = n.new('ShaderNodeEmission'); l.new(r.outputs[0], em.inputs[0]); l.new(cr.outputs[0], em.inputs[1]); ou = n.new('ShaderNodeOutputMaterial'); l.new(em.outputs[0], ou.inputs[0])
    s.mesh('dawn', [(-30, 0, 0), (30, 0, 0), (30, 0, 32), (-30, 0, 32)], [(0, 1, 2, 3)], m).location = (0, y + 9, 0); ball = s.mesh('sun', [(cos(i / 90 * 2 * pi) * 5.2, 0, sin(i / 90 * 2 * pi) * 5.2) for i in range(90)], [tuple(range(90))], s.light('sunl', '#ffe2b0', 9, fog=False))
    nx, nz = 12, 6; pw, ph = X / nx, Z / nz; P = [(i, j, s.box(wall, (0, 0, 0.001), (pw - .03, .5, ph - .03), .04)) for i in range(nx) for j in range(nz)]
    s.boxes('jetty', [(0, (0, y / 2 - 8, .12), (2.6, y + 12, .5))], [s.mat('jet', '#2d3231', .5, panel=(2.6, 2, .02))], .04); s.person((0, 25, .37)); a = s.area((0, y + 3, 11), (0, 0, 2), 34, 1, '#ff9d63', 20)
    def move(t):
        for i, j, b in P: d = sqrt((i - 5.5) ** 2 + ((j - 1.5) * 1.4) ** 2) / 7.5; k = smooth(d * .5, d * .5 + .5, t); b.location = ((i + .5) * pw - X / 2, y - 2 + k * 1.2, (j + .5) * ph); b.rotation_euler = (0, 0, k * pi / 2 * (1 if i < 6 else -1))
        a.data.energy = 26000 * smooth(.1, 1, t); ball.location = (0, y + 8.6, 2 + 5.5 * smooth(.1, 1, t)); s.look((0, -7 + 5 * t, 2.7), (0, 46, 10.2), 25)
    return s, move

# 2. a row of shops that climbs into the sky and comes back overhead
def shops(o):
    s = Set(sun=(.3, .8, .4), sun_k=.5, sky='#12303b', horizon='#3b5a60', glow='#4a5a5a', low='#0a1518', fog=.005, fog_h=900, amb=1, exposure=.5, **o); rd = random.Random(4)
    dark = s.mat('dark', '#1d2322', .45, .2, wear=.3, panel=(1.5, 3, .02)); brass = s.mat('brass', '#b98a48', .28, 1, wear=.2); wood = s.mat('wood', '#4b2c1a', .5, scale=1); goods = [s.mat('g%d' % i, c, .35, wear=.05, coat=.6) for i, c in enumerate(('#d9694b', '#e8dcc6', '#3f8c86', '#c99a4a', '#22282a', '#8a3b34'))]; back = s.light('back', '#ffc083', 1.5); spot = s.light('spot', '#ffe0b5', 12)
    mods = []
    for k in range(4):
        P = [(1, (0, .2, 5.55), (6.5, .5, 1.9)), (1, (-3, .2, 2.6), (.5, .5, 5.2)), (1, (3, .2, 2.6), (.5, .5, 5.2)), (1, (0, .2, .25), (6, .5, .5)), (2, (0, .5, 4.6), (5.5, .06, .07)), (2, (0, .5, .56), (5.5, .1, .07)), (2, (0, .52, 5.5), (2.6, .06, .28)), (0, (0, -2.6, 2.6), (5.6, .05, 4.4)), (9, (0, -1.2, 4.5), (4.6, .3, .06)), (1, (0, -1.4, 6.55), (6.5, 3.6, .3))]
        for z in (1.35, 2.35, 3.35):
            P.append((3, (0, -2.1, z), (5.4, .8, .07))); x = -2.4
            while x < 2.4: w = rd.uniform(.16, .5); h = rd.uniform(.25, .72); P.append((rd.randrange(4, 9), (x + w / 2, -2.0, z + .04 + h / 2), (w, w, h))); x += w + rd.uniform(.08, .35)
        P += [(3, (x, -.9, .9), (1.3, .8, .8)) for x in (-1.5, 1.4)]; mods.append(s.hide(s.boxes('shop', P, [back, dark, brass, wood] + goods[:5] + [spot], 0)))
    road = s.mat('floor', '#23282a', .16, wear=.4, scale=.3, bump=.3, panel=None); N = 150; Y = [-14 + i * 1.6 for i in range(N)]; fl = s.mesh('fl', [(x, 0, 0) for _ in Y for x in (-9.4, 9.4)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(N - 1)], road); edge = s.mesh('eg', [(x, 0, 0) for _ in Y for x in (-7.4, -7.1, 7.1, 7.4)], [f for i in range(N - 1) for f in ((4 * i, 4 * i + 1, 4 * i + 5, 4 * i + 4), (4 * i + 2, 4 * i + 3, 4 * i + 7, 4 * i + 6))], s.light('edge', '#ffb87a', 5)); it = []
    for q in (-1, 1): it += [(s.copy(mods[rd.randrange(4)]), q * 9.2, -10 + i * 9.8, -q * -pi / 2) for i in range(24)]
    for c in it: c[0].scale = (1.5,) * 3
    lamp = s.hide(s.boxes('lp', [(0, (0, 0, 9.2), (18.4, .06, .06)), (1, (0, 0, 8.6), (.6, .6, .8))], [brass, s.light('lpl', '#ffc78d', 10)])); it += [(s.copy(lamp), 0, -6 + i * 9.8, 0) for i in range(22)]
    walkers = [(s.person(rot=r, name='c%d' % i, coat=c), x, y, r) for i, (x, y, r, c) in enumerate(((-.5, 9, 0, '#0b0c0e'), (2.4, 33, pi, '#2b1a14'), (-2.1, 52, 0, '#1a2426'), (1.3, 74, .4, '#0b0c0e'), (-1, 96, 0, '#2b1a14')))]
    def move(t):
        k = smooth(0, 1, t); A, R = pi * 1.25 * k + 1e-6, 34 + 240 * (1 - k) ** 2
        for c, x, y, r in it + walkers: py, pz, a = bend(y, 20, R, A); stand(c, x, py, pz, a, r, 1.5 if abs(x) > 9 else 1)
        for i, y in enumerate(Y): py, pz, a = bend(y, 20, R, A); fl.data.vertices[2 * i].co = (-9.4, py, pz); fl.data.vertices[2 * i + 1].co = (9.4, py, pz); [setattr(edge.data.vertices[4 * i + j], 'co', (x, py - sin(a) * .03, pz + cos(a) * .03)) for j, x in enumerate((-7.4, -7.1, 7.1, 7.4))]
        fl.data.update(); edge.data.update(); s.look((.5, 0, 1.6), (.1, 30, lerp(4.2, 15.5, k)), lerp(27, 16, k))
    return s, move

# 3. a tower whose floors let go of each other
def apps(o):
    s = Set(sun=(-.75, .25, .42), sun_k=2.6, sun_col='#ffb98a', sky='#1d3f4a', horizon='#7f9291', glow='#d98f6c', low='#1b2c2f', fog=.0045, fog_h=90, amb=.8, exposure=.35, **o); sea(s, scale=.2, bump=.1)
    st = s.mat('pale', '#a69e90', .7, wear=.35, scale=.2, panel=(3, .9, .02)); g = s.panes('ap', 3, 5, .75, 2.6, '#ffc183'); core = s.light('core', '#ffb27a', 9); W = 20; fl = []
    for k in range(9):
        P = [(0, (0, 0, .35), (W + 1.6, W + 1.6, .7)), (0, (0, 0, 4.6), (W + .4, W + .4, .4)), (1, (0, 0, 2.6), (W - 1.4, W - 1.4, 3.6))]
        for i in range(8): x = -W / 2 + .3 + i * (W - .6) / 7; P += [(0, (x, q * (W / 2 - .2), 2.6), (.34, .6, 3.7)) for q in (-1, 1)] + [(0, (q * (W / 2 - .2), x, 2.6), (.6, .34, 3.7)) for q in (-1, 1)]
        fl.append(s.boxes('floor', P, [st, g]))
    c = s.boxes('core', [(0, (x, y, 45), (.35, .35, 90)) for x in (-3, 3) for y in (-3, 3)], [core]); s.boxes('plinth', [(0, (0, 0, .3), (34, 34, 1.4)), (0, (0, -34, .2), (4, 40, .8))], [st], .05); s.person((-.3, -44, .6)); under = [s.area((0, 0, 0), (0, 0, -1), 14, 1, '#ff9d63') for _ in fl]
    far = [s.copy(s.hide(tower(s, 18, 18, 14 + i * 5, name='far')), ((-120, 70, 110, -70, 165)[i], (150, 210, 130, 260, 220)[i], -2)) for i in range(5)]
    def move(t):
        z = 1
        for k, f in enumerate(fl): q = smooth(.05 + (8 - k) * .045, .6 + (8 - k) * .045, t); gap = q * (1.6 + k * .55); z += gap; f.location = (sin(k * 2.1) * 2.6 * q, cos(k * 1.7) * 2 * q, z); f.rotation_euler = (0, 0, .42 + q * (k * .16)); under[k].location = (0, 0, z - .1); under[k].data.energy = 1500 * q; z += 5
        s.look((-21 + 3 * t, -70, 3), (0, 0, lerp(25, 34, smooth(0, 1, t))), lerp(24, 19.5, smooth(0, 1, t)))
    return s, move

# 4. a map of the city that stands up
def phone(o):
    s = Set(sun=(-.6, -.55, .4), sun_k=4.6, sun_col='#ffb88a', sky='#244c59', horizon='#8c9d9c', glow='#c98d70', low='#233538', fog=.0036, fog_h=140, amb=1, exposure=.5, **o); sea(s, scale=.22, bump=.1); rd = random.Random(11)
    rim = s.mat('rim', '#15191b', .22, .9, wear=.15); base = s.mat('streets', '#3b4243', .6, scale=.3); cols = [s.mat('bl%d' % i, c, .75, scale=.3) for i, c in enumerate(('#b7ab98', '#8d9490', '#c4b8a5', '#6d7774'))]; g = s.panes('mp', 1.1, 1.2, .4, 3); route = s.light('route', '#ff7d4f', 14); W, L = 40, 84; R = s.obj('slab', None)
    def rr(w, h, r, z): return [(cx * (w / 2 - r) + cos(a) * r, cy * (h / 2 - r) + sin(a) * r + h / 2, z) for cx, cy, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [(a0 + i / 9) * pi / 2 for i in range(10)]]
    def plate(m, w, h, r, z0, z1): a, b = rr(w, h, r, z0), rr(w, h, r, z1); n = len(a); x = s.mesh('pl', a + b, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m); x.parent = R; return x
    plate(rim, W, L, 6, -3, 0); inner = plate(base, W - 2.4, L - 2.4, 5, 0, .12); inner.location.y = 1.2; streets_x = (-9.5, 1.5, 11); streets_y = (12, 25, 37, 50, 63, 74); P = []
    X = (-18,) + streets_x + (18,); Yy = (2.4,) + streets_y + (81.6,)
    for i in range(4):
        for j in range(7):
            x0, x1, y0, y1 = X[i] + .9, X[i + 1] - .9, Yy[j] + .9, Yy[j + 1] - .9
            if (i in (0, 3) and j in (0, 6)): x0, x1 = (x0 + 1.5, x1) if i == 0 else (x0, x1 - 1.5); y0, y1 = (y0 + 1.5, y1) if j == 0 else (y0, y1 - 1.5)
            nx, ny = max(1, round((x1 - x0) / 3.4)), max(1, round((y1 - y0) / 3.4)); dx, dy = (x1 - x0) / nx, (y1 - y0) / ny
            if (i, j) == (1, 3): continue
            for a in range(nx):
                for b in range(ny):
                    h = rd.uniform(2, 5) * (1.7 if rd.random() < .15 else 1); c = rd.randrange(4); cx, cy = x0 + (a + .5) * dx, y0 + (b + .5) * dy; P += [(c, (cx, cy, h / 2), (dx - .12, dy - .12, h)), (c, (cx, cy, h + .1), (dx - .5, dy - .5, .3))]
                    for q in range(int(h / 1.2)):
                        for w in (-1, 1): P += [(4, (cx + w * dx * .22, cy + e * (dy / 2 - .02), .8 + q * 1.2), (.42, .1, .62)) for e in (-1, 1)] + [(4, (cx + e * (dx / 2 - .02), cy + w * dy * .22, .8 + q * 1.2), (.1, .42, .62)) for e in (-1, 1)]
    B = s.boxes('blocks', P, cols + [g]); B.parent = R; park = s.box(s.mat('park', '#33503c', .95, scale=2, bump=1), (-4, 43.5, .2), (9, 11, .3)); park.parent = R
    path = [(1.5, 1.2), (1.5, 25), (-9.5, 25), (-9.5, 50), (1.5, 50), (1.5, 63), (11, 63), (11, 70)]; rp = [(0, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .3), (abs(a[0] - b[0]) + .55, abs(a[1] - b[1]) + .55, .3)) for a, b in zip(path, path[1:])]; r = s.boxes('route', rp, [route]); r.parent = R
    pin = s.boxes('pin', [(0, (11, 70, 6), (.35, .35, 12)), (0, (11, 70, 12.5), (1.6, 1.6, 1.6))], [route]); pin.parent = R; s.boxes('quay', [(0, (0, -36, .1), (5, 62, 1))], [s.mat('quay', '#4b504d', .6, panel=(2.5, 2.5, .02))], .05); s.person((.4, -38, .6))
    def move(t): k = smooth(.02, .98, t); R.rotation_euler = (radians(86) * k, 0, 0); R.location = (0, 0, 2.2 - 1.6 * k); s.look((lerp(-10, -7.5, k), -66, lerp(17, 3, k)), (0, lerp(18, 0, k), lerp(4, 33, k)), lerp(26, 20, k))
    return s, move

# 5. a hotel corridor that turns until the far end is upside down
def corridor(o):
    s = Set(sun_k=0, sky='#0a0f10', horizon='#241a14', glow='#241a14', low='#0a0808', fog=.006, fog_h=900, amb=.25, exposure=.7, **o); wall = s.mat('pap', '#6d5a45', .7, wear=.12, scale=.8, panel=(.9, 9, .012)); wood = s.mat('wd', '#3a2013', .32, wear=.25, scale=1.2, coat=.5); carpet = s.mat('carpet', '#5e1f17', .97, wear=.25, scale=5, bump=1); trim = s.mat('trim', '#c1b096', .5, wear=.1); brass = s.mat('br', '#c2924e', .25, 1); bulb = s.light('bulb', '#ffbf80', 24); shade = s.light('shade', '#ffa45e', 3)
    n, L, W, H = 26, 3.2, 3.5, 3.1; seg = []
    for i in range(n):
        z = -H / 2; P = [(0, (q * (W / 2 + .1), 0, 0), (.2, L, H)) for q in (-1, 1)] + [(3, (0, 0, H / 2 + .1), (W, L, .2)), (2, (0, 0, z - .1), (W, L, .2))]
        P += [(1, (q * (W / 2 - .03), 0, z + .5), (.07, L, 1.0)) for q in (-1, 1)] + [(3, (q * (W / 2 - .05), 0, z + 1.03), (.11, L, .06)) for q in (-1, 1)] + [(3, (q * (W / 2 - .07), 0, H / 2 - .09), (.16, L, .18)) for q in (-1, 1)] + [(1, (0, L / 2, H / 2 - .12), (W, .16, .24)), (1, (W / 2 - .06, L / 2, 0), (.12, .22, H)), (1, (-W / 2 + .06, L / 2, 0), (.12, .22, H))]
        for q in (-1, 1):
            if (i + (q > 0)) % 2: P += [(1, (q * (W / 2 - .05), 0, z + 1.1), (.09, 1.06, 2.2)), (3, (q * (W / 2 - .06), .58, z + 1.12), (.14, .1, 2.3)), (3, (q * (W / 2 - .06), -.58, z + 1.12), (.14, .1, 2.3)), (3, (q * (W / 2 - .06), 0, z + 2.28), (.14, 1.26, .1)), (4, (q * (W / 2 - .14), .38, z + 1.02), (.1, .05, .05))]
            else: P += [(4, (q * (W / 2 - .06), 0, z + 1.95), (.1, .12, .3)), (6, (q * (W / 2 - .2), 0, z + 2.05), (.17, .22, .28)), (4, (q * (W / 2 - .2), 0, z + 1.9), (.2, .25, .03))]
        seg.append(s.boxes('seg', P, [wall, wood, carpet, trim, brass, bulb, shade], 0))
    lamps = []
    for i in range(n):
        for q in (-1, 1):
            if not (i + (q > 0)) % 2: l = bpy.data.lights.new('sc', 'POINT'); l.energy = 26; l.color = hexc('#ffa869')[:3]; l.shadow_soft_size = .12; o3 = s.obj('sc', l); o3.parent = seg[i]; o3.location = (q * (W / 2 - .42), 0, -H / 2 + 2.1); lamps.append(o3)
    end = s.boxes('end', [(0, (0, 0, 0), (W, .1, H)), (1, (0, -.08, -.1), (1.3, .06, 2.3))], [wood, s.light('win', '#cfe3ea', 3)]); A, B = s.person(), s.person(name='c2', coat='#30231a', rot=pi); rail = [s.obj('r', None) for _ in range(2)]
    A.parent = B.parent = None
    def at(y, k): return pi * k * smooth(4, n * L * .62, y)
    def move(t):
        k = smooth(0, 1, t)
        for i, o2 in enumerate(seg): y = i * L; o2.matrix_world = Matrix.Translation((0, y, 0)) @ Matrix.Rotation(at(y, k), 4, 'Y')
        end.matrix_world = Matrix.Translation((0, n * L - L / 2, 0)) @ Matrix.Rotation(at(n * L, k), 4, 'Y')
        for q, y, x, r in ((A, 8.5, -.45, 0), (B, 24, .3, pi)): q.matrix_world = Matrix.Translation((0, y, 0)) @ Matrix.Rotation(at(y, k) if q is B else 0, 4, 'Y') @ Matrix.Translation((x, 0, -H / 2)) @ Matrix.Rotation(r, 4, 'Z')
        s.look((.35, 1.2 + 1.5 * t, -.25), (-.05, 30, -.1), 23)
    return s, move

# 6. a library whose books slide out to become the stairs
def library(o):
    s = Set(sun_k=0, sky='#4a4a42', horizon='#1b1410', glow='#1b1410', low='#0c0907', fog=.004, fog_h=9000, amb=.6, exposure=.8, **o); rd = random.Random(8); wood = s.mat('shelf', '#3b2314', .4, wear=.3, scale=.8, coat=.3); B = [s.mat('bk%d' % i, c, .6, wear=.3, scale=3) for i, c in enumerate(('#5b1f1a', '#1f3b3a', '#8a6a3c', '#23262b', '#7a3a24', '#c9b48c', '#2c4630'))]; page = s.mat('page', '#d9cbb0', .8); lamp = s.light('ll', '#ffbd7c', 40); S, F, H = 13, 3.0, 20
    mods = []
    for k in range(3):
        P = [(0, (x, .3, F / 2), (.16, .75, F)) for x in (-S / 2, -S / 6, S / 6, S / 2)] + [(0, (0, .62, F / 2), (S, .08, F))]
        for j in range(4):
            z = j * .75; P.append((0, (0, .3, z), (S, .72, .07))); x = -S / 2 + .15
            while x < S / 2 - .2:
                w, h = rd.uniform(.05, .15), rd.uniform(.42, .62)
                if rd.random() < .07: x += rd.uniform(.1, .5); continue
                P.append((rd.randrange(1, 8), (x + w / 2, .3 + rd.uniform(-.05, .03), z + .04 + h / 2), (w - .008, .42, h))); x += w
        P += [(8, (x, -.2, F - .3), (.12, .12, .2)) for x in (-S / 3, S / 3)]; mods.append(s.hide(s.boxes('m', P, [wood] + B + [lamp])))
    for f in range(H):
        for w in range(4): a = w * pi / 2; s.copy(mods[(f * 3 + w) % 3], (-sin(a) * S / 2, cos(a) * S / 2, f * F), (0, 0, a))
    top = s.mesh('sky', [(-S, -S, 0), (S, -S, 0), (S, S, 0), (-S, S, 0)], [(3, 2, 1, 0)], s.light('skyl', '#dff0f2', 7)); top.location.z = H * F; s.area((0, 0, H * F - 3), (0, 0, 0), 11, 5000, '#d6ecf0'); steps = []; n = 72; per = 4 * S
    for f in range(0, 10, 2):
        l = bpy.data.lights.new('w', 'POINT'); l.energy = 420; l.color = hexc('#ffae6c')[:3]; l.shadow_soft_size = .5; s.obj('w', l).location = (0, 0, 3 + f * 3)
    for i in range(n):
        d = 3 + i * 1.02; w = int(d // S) % 4; u = d % S - S / 2; b = s.boxes('step', [(0, (0, 0, 0), (.98, 2.5, .05)), (0, (0, 0, .3), (.98, 2.5, .05)), (1, (0, -.02, .15), (.9, 2.4, .26)), (0, (0, -1.24, .15), (.98, .05, .33))], [B[i % 7], page], .012); steps.append((b, w * pi / 2, u, 1.1 + i * .42))
    s.box(s.mat('fl', '#2a1a10', .22, coat=.6, panel=(1, 1, .01)), (0, 0, -.1), (S + 2, S + 2, .2)); me = s.person(name='cm')
    def move(t):
        for i, (b, a, u, z) in enumerate(steps):
            k = smooth(i / n * .72, i / n * .72 + .28, t); r = S / 2 + 1.35 - 2.5 * k; b.location = (-sin(a) * r + cos(a) * u, cos(a) * r + sin(a) * u, z); b.rotation_euler = (0, 0, a)
        b, a, u, z = steps[15]; r = S / 2 - 1.1; me.location = (-sin(a) * r + cos(a) * u, cos(a) * r + sin(a) * u, z + .33 - (1 - smooth(.1, .5, t)) * 6.6) if t > .3 else (1.4, 1.2, 0); me.rotation_euler = (0, 0, a - pi / 2 if t > .3 else 0)
        s.look((2.6, -5.2, 1.3), (-.9, 2.6, 11.5), 14, roll=lerp(0, -.16, smooth(0, 1, t)))
    return s, move

# 7. great brass rings that swing into line, like the day finally agreeing
def rings(o):
    s = Set(sun=(0, 1, .2), sun_k=0, sky='#081317', horizon='#1a2b30', glow='#33423f', low='#060c0e', fog=.005, amb=1.3, exposure=.6, **o); br = s.mat('brs', '#c08a45', .24, 1, wear=.25, scale=.5, panel=(1.2, 50, .03)); st = s.mat('stl', '#565d5c', .3, 1, wear=.3); fl = s.mat('mirror', '#0a0e0f', .06, wear=.3, scale=.15, coat=1); s.mesh('f', [(-300, -60, 0), (300, -60, 0), (300, 500, 0), (-300, 500, 0)], [(0, 1, 2, 3)], fl); C = Vector((0, 30, 19)); R = []; L = s.light('rl', '#ffb679', 12)
    for i in range(7):
        r = 4.2 + i * 2.1; q = s.obj('q', None); q.location = C; a = s.ring(br if i % 2 == 0 else st, r + 1.3, r, 1.5 - i * .08, seg=200, gap=.16); a.parent = q; m = []
        for k in range(12 if i % 2 else 31): g = 2 * pi * (k + .5) / (12 if i % 2 else 31); m.append((0, (cos(g) * (r + .65), -.8 + i * .04, sin(g) * (r + .65)), (.16, .1, .16) if i % 2 == 0 else (.3, .1, .3)))
        d = s.boxes('mk', m, [L]); d.parent = q; R.append((q, i))
    ball = s.lathe(L, [(sin(a) * 1.5, cos(a) * 1.5 + .01, cos(a) * 1.5 + .01, 0, 0) for a in [(-.5 + j / 16) * pi for j in range(17)]], 40); ball.location = C; k0 = bpy.data.lights.new('p', 'POINT'); k0.energy = 26000; k0.color = hexc('#ff9f62')[:3]; k0.shadow_soft_size = 1.6; p = s.obj('p', k0); p.location = C - Vector((0, 2.4, 0)); s.area((-34, 6, 34), C, 20, 16000, '#7fb3bf'); s.area((40, 60, 30), C, 24, 26000, '#ff9a66')
    beam = s.mesh('beam', [(-.35, 0, 0), (.35, 0, 0), (1.5, 0, 60), (-1.5, 0, 60)], [(0, 1, 2, 3)], s.light('bm', '#ffb679', 5)); beam.location = C + Vector((0, .2, 1.4)); s.person((0, 7, 0))
    def move(t):
        for q, i in R: k = 1 - smooth(i * .03, .72 + i * .04, t); q.rotation_euler = Euler((k * (1.1 + i * .7), k * (2.2 - i * 1.1) - pi / 2, k * (1.7 - i * .9)))
        b = smooth(.86, 1, t); beam.scale = (max(b, .001), 1, max(b, .001)); p.data.energy = 26000 + 20000 * b; s.look((-4 + 2.5 * t, -9, 1.5), (0, 30, 16.2), 23)
    return s, move

# 8. one push that never stops travelling
def dominoes(o):
    s = Set(sun=(-.7, .1, .5), sun_k=3.2, sun_col='#ffbd90', sky='#26505c', horizon='#94a19d', glow='#c9977c', low='#223538', fog=.0038, fog_h=160, amb=.8, exposure=.3, **o); sea(s, scale=.2, bump=.09); c = s.mat('trk', '#8e9089', .75, wear=.4, scale=.18, panel=(4, 4, .02)); d = s.mat('dom', '#1b2224', .22, .1, wear=.2, coat=.6); hot = s.light('hot', '#ff7d4f', 6); R = 34; s.ring(c, R + 2.2, R, 9, seg=220).location = (0, 0, R - 5); n = 66; Dm = []
    for i in range(n): Dm.append((s.boxes('d', [(0, (0, 0, 3.1), (5.4, .75, 6.2)), (1, (0, 0, 6.22), (4.6, .3, .05)), (1, (2.72, 0, 3.1), (.05, .16, 5)), (1, (-2.72, 0, 3.1), (.05, .16, 5))], [d, hot], .05), i / n * 2 * pi)); 
    s.boxes('q', [(0, (0, -46, .2), (4, 60, 1))], [c], .05); s.person((.3, -52, .7)); st = s.box(c, (0, 0, .2), (26, 14, 1.6))
    def move(t):
        head = lerp(-.05, .66, smooth(0, 1, t) * .5 + t * .5) * n
        for j, (b, a) in enumerate(Dm): f = smooth(0, 5, head - j) * radians(68); g = a - pi / 2 + .5; ang = a + .5; b.matrix_world = Matrix.Translation((cos(g) * R, 0, R - 5 + sin(g) * R)) @ Matrix.Rotation(-ang, 4, 'Y') @ Matrix.Rotation(-pi / 2, 4, 'Z') @ Matrix.Translation((0, .37, 0)) @ Matrix.Rotation(-f, 4, 'X') @ Matrix.Translation((0, -.37, 0))
        s.look((-31 + 6 * t, -66, 3.4), (-1, 0, 27), 24)
    return s, move

# 9. a building whose rooms can be pulled out and put back in any order
def blocks(o):
    s = Set(sun=(-.65, -.45, .5), sun_k=3.3, sun_col='#ffc096', sky='#2b5561', horizon='#9aa5a0', glow='#c99a80', low='#2a3b3d', fog=.0035, fog_h=140, amb=.8, exposure=.25, **o); sea(s, scale=.2, bump=.08); c = s.mat('bc', '#a59c8d', .75, wear=.4, scale=.22, panel=(3, 1.5, .02)); dk = s.mat('bd', '#1f2729', .4, .3); g = s.panes('bg', 6, 5, .5, 2.4); hot = s.light('bh', '#ff8a58', 4.5); B = []; rd = random.Random(5); w, h, dp = 7, 5, 9
    for i in range(6):
        for j in range(8):
            one = (i, j) == (3, 4); m = (hot if one else g); P = [(0, (0, 0, .25), (w - .1, dp, .5)), (0, (0, 0, h - .3), (w - .1, dp, .45)), (0, (-w / 2 + .3, 0, h / 2), (.5, dp, h - .1)), (0, (w / 2 - .3, 0, h / 2), (.5, dp, h - .1)), (0, (0, dp / 2 - .3, h / 2), (w - .2, .5, h - .2)), (1, (0, dp / 2 - .7, h / 2), (w - 1, .1, h - .8)), (1, (0, 0, h - .56), (w - 3, 3, .06)), (2, (0, -dp / 2 + 1, h / 2), (.12, .16, h - .8)), (2, (0, -dp / 2 + .3, 1.35), (w - 1, .06, .07)), (2, (0, -dp / 2 + .3, .9), (w - 1, .04, .03))]
            B.append((s.boxes('blk', P, [c, m, dk], .04), i, j, one, rd.uniform(-1, 1), rd.uniform(-1, 1), rd.uniform(0, 1)))
    s.boxes('pl', [(0, (0, 0, .1), (52, 20, 1.6)), (0, (-6, -40, .1), (4, 62, 1))], [c], .05); s.person((-6, -46, .6)); lt = s.area((0, 0, 0), (0, -50, 0), 7, 1, '#ff8a58')
    def move(t):
        for b, i, j, one, a, e, u in B:
            k = smooth(.04 + u * .25, .6 + u * .35, t); x, z = (i - 2.5) * w, .9 + j * h; r = 1 + k * .34; dy = -k * (3 + 17 * max(0, e)) + k * 8 * max(0, -e); b.location = (x * r + a * k * 1.2, dy, z * (1 + .16 * k) + k * (2 + a * 1.6)); b.rotation_euler = (k * a * .1, k * e * .12, k * a * .35)
            if one: b.location = (x + k * 1, -25 * k, z + 1.5 * k); b.rotation_euler = (0, 0, -.25 * k); lt.location = b.location + Vector((0, -4.2, 2.5)); lt.data.energy = 2500 * k
        s.look((-15 + 4 * t, -76, 3), (0, 0, lerp(21, 24, t)), 24)
    return s, move

# 10. one house lifts out of the row with every light still on
def moving(o):
    s = Set(sun=(.55, .5, .3), sun_k=2.6, sky='#1f4450', horizon='#8a9a98', glow='#ff9f6c', low='#26383a', fog=.0055, fog_h=110, amb=.8, exposure=.4, **o); road = s.mat('rd', '#23282a', .2, wear=.45, scale=.25, bump=.4); walk = s.mat('wk', '#6f6a60', .7, panel=(1.2, 1.2, .02)); rock = s.mat('rock', '#3b332b', .95, scale=.6, bump=1)
    s.mesh('g', [(-200, -60, 0), (200, -60, 0), (200, 9, 0), (-200, 9, 0)], [(0, 1, 2, 3)], road); X = [-37.5, -21, -7.5 - 4.5, 0, 12, 25.5, 40.5, 57]; kinds = [s.hide(s.facade(b, f, seed=i + 3, depth=12)) for i, (b, f) in enumerate(((5, 4), (3, 5), (4, 4)))]; H = s.facade(5, 4, seed=9, depth=12, stone=s.mat('hs', '#c9bda6', .8, wear=.3, scale=.4, panel=(1.5, .5, .012, .5))); y = 20
    s.boxes('w', [(0, (-107.6, 11.5, .08), (200, 5, .16)), (0, (107.6, 11.5, .08), (200, 5, .16)), (0, (0, 10.6, .08), (16, 3.2, .16))], [walk]); s.boxes('pit', [(0, (0, y + 6, -6), (15.4, .4, 12)), (0, (-7.6, y, -6), (.4, 12.4, 12)), (0, (7.6, y, -6), (.4, 12.4, 12)), (1, (0, y, -8), (15, 12, .2))], [rock, s.light('pitl', '#ff9b62', 5)])
    for q in (-1, 1):
        x = q * 7.55
        for i in range(6): k = (i * 2 + (q > 0)) % 3; w = (15, 9, 12)[k]; s.copy(kinds[k], (x + q * w / 2, y, 0), (0, 0, pi)); x += q * (w + .04)
    V, F = [], []; n = 26
    for k in range(7): r = 1 - (k / 6) ** 1.7 * .8; V += [(max(-7.4, min(7.4, cos(a) * 10 * r)) + mnoise.noise((k * 3, i, 1)) * (.9 if k else 0), max(-5.9, min(5.9, sin(a) * 8.4 * r)) + mnoise.noise((i, k * 3, 5)) * (.9 if k else 0), -k * 1.15 + mnoise.noise((i * .7, k, 9)) * (1.1 if k else 0)) for i, a in enumerate([j / n * 2 * pi for j in range(n)])]
    for k in range(6): F += [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for i in range(n)]
    root = s.mesh('root', V, F + [tuple(6 * n + i for i in range(n)), tuple(range(n))], rock); root.modifiers.new('s', 'SUBSURF').render_levels = 2; root.parent = H; root.rotation_euler = (0, 0, pi); H.rotation_euler = (0, 0, pi)
    warm = s.area((0, y, -3), (0, y, 20), 11, 1, '#ff9b62'); lamp = s.boxes('lmp', [(0, (x, 9.6, 2.6), (.13, .13, 5.2)) for x in (-26, -12, 14, 28)] + [(1, (x, 9.6, 5.5), (.32, .32, .62)) for x in (-26, -12, 14, 28)], [s.mat('iron', '#0c0d0f', .5, .6), s.light('lampl', '#ffbe7a', 14)]); s.person((-2.2, -6, 0), -.1); bits = [(s.mesh('bit', [tuple(c * random.uniform(.6, 1.3) for c in p) for p in ((1, 0, -.6), (-.6, .9, -.5), (-.5, -.9, -.5), (.1, 0, .9))], [(0, 1, 2), (0, 3, 1), (1, 3, 2), (2, 3, 0)], rock), random.uniform(-6, 6), random.uniform(-4, 4), random.uniform(.15, .55), random.random()) for _ in range(46)]
    def move(t):
        k = smooth(.05, 1, t); H.location = (0, y, 15.5 * k); H.rotation_euler = (.03 * k, -.045 * k, pi + .1 * k); warm.data.energy = 15000 * k
        for b, x, yy, sc, u in bits: b.location = (x * (1 - .2 * u), y + yy, -8 + smooth(0, 1, k) * (6 + u * 9)); b.scale = (sc,) * 3; b.rotation_euler = (u * 9 + t * 2, u * 5, t * 3 * u)
        s.look((-7.5 + 2 * t, -25, 1.5), (0, 20, lerp(10, 17, k)), lerp(22, 18, k))
    return s, move

# 11. a maze of walls that lines up into one straight run at the light
def aligned(o):
    s = Set(sun=(0, 1, .05), sun_k=0, sky='#132a31', horizon='#ffcf9e', glow='#ffb070', low='#ffcf9e', fog=.0034, fog_h=900, amb=.8, exposure=.35, **o); c = s.mat('w', '#8b8983', .72, wear=.45, scale=.15, streak=.6, panel=(3, 3, .02)); rd = random.Random(2); fl = s.mat('fw', '#14191a', .07, wear=.4, scale=.15, coat=.8); s.mesh('f', [(-200, -30, 0), (200, -30, 0), (200, 400, 0), (-200, 400, 0)], [(0, 1, 2, 3)], fl); W = []; w, h = 5, 12
    for i in range(15): z = 17; hw = 11; W.append((s.boxes('wl', [(0, (-(hw + w) / 2, 0, z / 2), (hw, 1.9, z)), (0, ((hw + w) / 2, 0, z / 2), (hw, 1.9, z)), (0, (0, 0, (z + h) / 2), (w, 1.9, z - h))], [c]), 14 + i * 7.5, (-1) ** i * rd.uniform(5, 12), i))
    e = s.mesh('end', [(-90, 128, -5), (90, 128, -5), (90, 128, 80), (-90, 128, 80)], [(0, 1, 2, 3)], s.light('endl', '#ffd0a0', 7, fog=False)); ls = [s.area((0, y + 3.6, 20), (0, y + 3.6, 0), 1.2, 700, '#ffb585', 1.2) for y in ()]; s.area((-14, 0, 14), (0, 10, 6), 12, 2600, '#86b4bf'); s.person((0, 9, 0))
    for i in range(14): a = s.area((-19, 12.7 + i * 7.5, 15), (0, 12.7 + i * 7.5, 5), 3.5, 900, '#ffb07c' if i % 2 else '#8fb9c2', 5)
    def move(t):
        for b, y, x, i in W: b.location = (x * (1 - smooth(.02 + (14 - i) * .035, .5 + (14 - i) * .035, t)) , y, 0)
        s.look((0, -13 + 5 * t, 1.6), (0, 40, 9.8), 22)
    return s, move

# 12. two cities, one above the other, until the rooftops meet
def meeting(o):
    s = Set(sun=(-.55, .75, .12), sun_k=2.6, sky='#5d6f70', horizon='#b3a28f', glow='#ff9b66', low='#5d6f70', fog=.0046, fog_h=9000, amb=.85, exposure=.3, **o); rd = random.Random(21); T = [s.hide(tower(s, a, b, f, lit=.3)) for a, b, f in ((21, 21, 30), (24, 18, 26), (18, 18, 34), (27, 21, 22), (15, 18, 38))]; HH = [f * 3.6 for f in (30, 26, 34, 22, 38)]; up = s.obj('up', None); c = s.mat('conc', '#6f7472'); gl = s.light('br', '#ffb27a', 7); top = 0
    for sgn in (1, -1):
        for gx in range(-6, 7):
            for gy in range(-1, 12):
                if gx in (0,) and gy < 2: continue
                k = rd.randrange(5); d = rd.uniform(6, 46) + (12 if abs(gx) < 2 and gy < 5 else 0); x, y = gx * 38 + rd.uniform(-5, 5) + (19 if sgn < 0 else 0), 20 + gy * 40 + rd.uniform(-5, 5); q = s.copy(T[k], (x, y, -d - HH[k]) if sgn > 0 else (x, y, d + HH[k]), (0 if sgn > 0 else pi, 0, rd.choice((0, pi / 2))));
                if sgn < 0: q.parent = up
    roof = s.mat('rf', '#7d7b74', .55, wear=.45, panel=(2, 2, .02)); par = [(0, (0, 0, -.5), (5.4, 15, .8)), (0, (-2.6, 0, .02), (.2, 15, .3)), (0, (2.6, 0, .02), (.2, 15, .3)), (0, (0, 7.4, .02), (5.4, .2, .3))]; A = s.boxes('ra', par, [roof], .03); A.location = (0, 10, 0); nt = s.hide(tower(s, 5, 14.6, 30)); s.copy(nt, (0, 10, -109.2), (0, 0, 0)); B = s.boxes('rb', par, [roof], .03); B.parent = up; B.location = (0, 10, 5.1); B.rotation_euler = (pi, 0, 0); q = s.copy(nt, (0, 10, 114.3), (pi, 0, 0)); q.parent = up
    s.person((-1.1, 10.4, 0), -pi / 2 + .25); P = s.person(name='c9', coat='#3a2015', skin='#8a5a3e'); P.parent = up; P.location = (1.0, 10.4, 5.1); P.rotation_euler = (pi, 0, pi / 2 + .25); orb = s.lathe(gl, [(sin(a) * .22, cos(a) * .22 + .002, cos(a) * .22 + .002, 0, 0) for a in [(-.5 + j / 12) * pi for j in range(13)]], 24); L = bpy.data.lights.new('o', 'POINT'); L.color = hexc('#ff9f62')[:3]; L.shadow_soft_size = .25; l = s.obj('o', L)
    def move(t): k = smooth(0, 1, t); up.location = (0, 0, 95 * (1 - k) ** 1.0); orb.location = l.location = (0, 10.4, lerp(1.6, 2.55, k)); L.energy = 500 * smooth(.5, 1, t); s.look((.25, 3.4 + .8 * t, 1.65), (-.2, 40, lerp(3, 9.5, k)), 18)
    return s, move

SCENES = {'city': city, 'marketing-sites': websites, 'shopify': shops, 'web-apps': apps, 'ios-apps': phone, 'portals-and-tools': corridor, 'learning-platforms': library, 'payments-and-booking': rings, 'automation': dominoes, 'payload-cms': blocks, 'migrations': moving, 'speed-and-seo': aligned, 'team-partner': meeting}
