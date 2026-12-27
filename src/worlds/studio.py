# The film set: materials, light, air, buildings and people shared by every service scene.
# Runs in Blender's Python (pip install bpy) and renders with Cycles.
import bpy, math, random, sys, os, time
from math import sin, cos, pi, sqrt, exp, radians
from mathutils import Vector, Matrix, Euler
from mathutils import noise as mnoise

def smooth(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * x * (x * (6 * x - 15) + 10)
def lerp(a, b, t): return a + (b - a) * t
def hexc(h): h = h.lstrip('#'); return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)

class Set:
    def __init__(s, w=960, h=600, samples=40, sun=(-.6, .5, .35), sun_col='#ffb27a', sun_k=4, sun_size=.03, sky='#16323a', horizon='#8d8f8c', glow='#ff9a66', low='#0b1a1d', fog=.006, fog_h=60, amb=1, exposure=0):
        bpy.ops.wm.read_factory_settings(use_empty=True); S = s.S = bpy.context.scene; s.col = S.collection; s.mats = {}; random.seed(7); s.fog = fog; s.fog_h = fog_h
        S.render.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.samples = samples; C.use_adaptive_sampling = True; C.adaptive_threshold = .03; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
        C.max_bounces = 4; C.diffuse_bounces = 2; C.glossy_bounces = 2; C.transmission_bounces = 2; C.transparent_max_bounces = 6; C.caustics_reflective = C.caustics_refractive = False; C.sample_clamp_indirect = 4; C.blur_glossy = .5
        S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = w, h, 100; S.render.use_persistent_data = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_depth = '16'
        S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = exposure
        s.sunv = Vector(sun).normalized(); s.air = s._air(sky, horizon, glow, low)
        W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; n, l = W.node_tree.nodes, W.node_tree.links; n.clear(); g = n.new('ShaderNodeGroup'); g.node_tree = s.air; tc = n.new('ShaderNodeTexCoord'); b = n.new('ShaderNodeBackground'); o = n.new('ShaderNodeOutputWorld'); b.inputs[1].default_value = amb
        l.new(tc.outputs['Generated'], g.inputs[0]); l.new(g.outputs[0], b.inputs[0]); l.new(b.outputs[0], o.inputs[0])
        if sun_k: L = bpy.data.lights.new('sun', 'SUN'); L.energy = sun_k; L.angle = sun_size; L.color = hexc(sun_col)[:3]; s.sun = s.obj('sun', L); s.sun.rotation_euler = s.sunv.to_track_quat('Z', 'Y').to_euler()
        cam = bpy.data.cameras.new('c'); s.cam = s.obj('cam', cam); S.camera = s.cam; cam.clip_end = 6000; cam.sensor_width = 36
        # moving parts are photographed with a 180 degree shutter
        S.render.use_motion_blur = False
    def obj(s, name, data): o = bpy.data.objects.new(name, data); s.col.objects.link(o); return o
    def look(s, pos, at, lens=35, roll=0, focus=None, fstop=2.8):
        p, a = Vector(pos), Vector(at); q = (p - a).to_track_quat('Z', 'Y') @ Euler((0, 0, roll)).to_quaternion(); s.cam.location = p; s.cam.rotation_mode = 'QUATERNION'; s.cam.rotation_quaternion = q; s.cam.data.lens = lens
        if focus: d = s.cam.data.dof; d.use_dof = True; d.focus_distance = focus; d.aperture_fstop = fstop
    # the colour of the air in every direction; the sky and the haze share it
    def _air(s, sky, horizon, glow, low):
        g = bpy.data.node_groups.new('air', 'ShaderNodeTree'); g.interface.new_socket('Dir', in_out='INPUT', socket_type='NodeSocketVector'); g.interface.new_socket('Color', in_out='OUTPUT', socket_type='NodeSocketColor'); n, l = g.nodes, g.links
        i, o = n.new('NodeGroupInput'), n.new('NodeGroupOutput'); nm = n.new('ShaderNodeVectorMath'); nm.operation = 'NORMALIZE'; l.new(i.outputs[0], nm.inputs[0]); sx = n.new('ShaderNodeSeparateXYZ'); l.new(nm.outputs[0], sx.inputs[0])
        r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .42; e[0].color = hexc(low); e[1].position = .5; e[1].color = hexc(horizon); k = e.new(.56); k.color = tuple(lerp(a, b, .55) for a, b in zip(hexc(horizon), hexc(sky))); k = e.new(.78); k.color = hexc(sky)
        m = n.new('ShaderNodeMapRange'); m.inputs[1].default_value = -1; m.inputs[2].default_value = 1; l.new(sx.outputs[2], m.inputs[0]); l.new(m.outputs[0], r.inputs[0])
        d = n.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; l.new(nm.outputs[0], d.inputs[0]); d.inputs[1].default_value = s.sunv; mx = n.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; l.new(d.outputs['Value'], mx.inputs[0]); mx.inputs[1].default_value = 0
        acc = r.outputs[0]
        for pw, k in ((5, .28), (60, .9), (900, 3)):
            p = n.new('ShaderNodeMath'); p.operation = 'POWER'; l.new(mx.outputs[0], p.inputs[0]); p.inputs[1].default_value = pw; a = n.new('ShaderNodeMix'); a.data_type = 'RGBA'; a.blend_type = 'ADD'; f = n.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; l.new(p.outputs[0], f.inputs[0]); f.inputs[1].default_value = k; a.inputs[0].default_value = 1
            sc = n.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs[0].default_value = hexc(glow)[:3]; l.new(f.outputs[0], sc.inputs['Scale']); l.new(acc, a.inputs['A']); l.new(sc.outputs[0], a.inputs['B']); acc = a.outputs['Result']
        l.new(acc, o.inputs[0]); return g
    def _finish(s, m, shader, fog=True):
        n, l = m.node_tree.nodes, m.node_tree.links; o = n.new('ShaderNodeOutputMaterial')
        if not fog or not s.fog: l.new(shader, o.inputs[0]); return m
        lp, geo = n.new('ShaderNodeLightPath'), n.new('ShaderNodeNewGeometry'); g = n.new('ShaderNodeGroup'); g.node_tree = s.air; neg = n.new('ShaderNodeVectorMath'); neg.operation = 'SCALE'; neg.inputs['Scale'].default_value = -1; l.new(geo.outputs['Incoming'], neg.inputs[0]); l.new(neg.outputs[0], g.inputs[0])
        def math(op, a, b=None):
            x = n.new('ShaderNodeMath'); x.operation = op
            for k, v in enumerate((a, b)):
                if v is None: continue
                if isinstance(v, (int, float)): x.inputs[k].default_value = v
                else: l.new(v, x.inputs[k])
            return x.outputs[0]
        z = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'], z.inputs[0]); hh = math('EXPONENT', math('MULTIPLY', math('MAXIMUM', z.outputs[2], 0), -1 / s.fog_h)); f = math('SUBTRACT', 1, math('EXPONENT', math('MULTIPLY', math('MULTIPLY', lp.outputs['Ray Length'], hh), -s.fog)))
        f = math('MULTIPLY', f, math('MAXIMUM', lp.outputs['Is Camera Ray'], lp.outputs['Is Glossy Ray'])); em = n.new('ShaderNodeEmission'); l.new(g.outputs[0], em.inputs[0]); mix = n.new('ShaderNodeMixShader'); l.new(f, mix.inputs[0]); l.new(shader, mix.inputs[1]); l.new(em.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], o.inputs[0]); return m
    # stone, concrete, metal and so on: a colour worked over with two scales of wear
    def mat(s, name, color, rough=.7, metal=0, wear=.35, scale=.35, bump=.25, streak=.4, emit=None, k=0, coat=0, panel=None, fog=True):
        if name in s.mats: return s.mats[name]
        m = s.mats[name] = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); p = n.new('ShaderNodeBsdfPrincipled'); p.inputs['Metallic'].default_value = metal; p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .08
        tc = n.new('ShaderNodeTexCoord'); v = tc.outputs['Object']; a = n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = scale; a.inputs['Detail'].default_value = 8; a.inputs['Roughness'].default_value = .62; l.new(v, a.inputs['Vector'])
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.4, 1.4, .09); l.new(v, mp.inputs[0]); b = n.new('ShaderNodeTexNoise'); b.inputs['Scale'].default_value = scale * 3; b.inputs['Detail'].default_value = 5; l.new(mp.outputs[0], b.inputs['Vector'])
        mx = n.new('ShaderNodeMix'); mx.inputs[0].default_value = streak; l.new(a.outputs[0], mx.inputs[2]); l.new(b.outputs[0], mx.inputs[3]); rp = n.new('ShaderNodeMapRange'); rp.inputs[1].default_value = .3; rp.inputs[2].default_value = .7; rp.inputs[3].default_value = 1 - wear; rp.inputs[4].default_value = 1 + wear * .4; l.new(mx.outputs[0], rp.inputs[0])
        cv = n.new('ShaderNodeVectorMath'); cv.operation = 'SCALE'; cv.inputs[0].default_value = hexc(color)[:3]; l.new(rp.outputs[0], cv.inputs['Scale']); base = cv.outputs[0]
        height = a.outputs[0]
        if panel:
            bt = n.new('ShaderNodeTexBrick'); bt.offset = panel[3] if len(panel) > 3 else 0; bt.inputs['Scale'].default_value = 1; bt.inputs['Brick Width'].default_value = panel[0]; bt.inputs['Row Height'].default_value = panel[1]; bt.inputs['Mortar Size'].default_value = panel[2]; bt.inputs['Mortar Smooth'].default_value = .2; bt.inputs['Color1'].default_value = (1, 1, 1, 1); bt.inputs['Color2'].default_value = (.8, .8, .8, 1); bt.inputs['Mortar'].default_value = (.25, .25, .25, 1)
            sx = n.new('ShaderNodeSeparateXYZ'); l.new(v, sx.inputs[0]); ad = n.new('ShaderNodeMath'); l.new(sx.outputs[0], ad.inputs[0]); l.new(sx.outputs[1], ad.inputs[1]); cb = n.new('ShaderNodeCombineXYZ'); l.new(ad.outputs[0], cb.inputs[0]); l.new(sx.outputs[2], cb.inputs[1]); l.new(cb.outputs[0], bt.inputs['Vector'])
            mu = n.new('ShaderNodeVectorMath'); mu.operation = 'MULTIPLY'; l.new(base, mu.inputs[0]); l.new(bt.outputs[0], mu.inputs[1]); base = mu.outputs[0]
        l.new(base, p.inputs['Base Color']); rr = n.new('ShaderNodeMapRange'); rr.inputs[3].default_value = max(.03, rough - .18); rr.inputs[4].default_value = min(1, rough + .15); l.new(a.outputs[0], rr.inputs[0]); l.new(rr.outputs[0], p.inputs['Roughness'])
        fn = n.new('ShaderNodeTexNoise'); fn.inputs['Scale'].default_value = scale * 28; fn.inputs['Detail'].default_value = 4; l.new(v, fn.inputs['Vector']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .04; l.new(fn.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], p.inputs['Normal'])
        if emit: p.inputs['Emission Color'].default_value = hexc(emit); p.inputs['Emission Strength'].default_value = k
        return s._finish(m, p.outputs[0], fog)
    def light(s, name, color, k, fog=True):
        if name in s.mats: return s.mats[name]
        m = s.mats[name] = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes.clear(); e = m.node_tree.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = hexc(color); e.inputs[1].default_value = k; return s._finish(m, e.outputs[0], fog)
    # window glass: some rooms lit, most dark, no two buildings alike
    def panes(s, name='panes', bay=3, floor=3.4, lit=.3, k=4, tint='#ffb469'):
        if name in s.mats: return s.mats[name]
        m = s.mats[name] = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); p = n.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = (.012, .02, .024, 1); p.inputs['Roughness'].default_value = .07; p.inputs['Specular IOR Level'].default_value = .8
        tc, oi = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeObjectInfo'); mp = n.new('ShaderNodeVectorMath'); mp.operation = 'DIVIDE'; mp.inputs[1].default_value = (bay, bay, floor); l.new(tc.outputs['Object'], mp.inputs[0]); fl = n.new('ShaderNodeVectorMath'); fl.operation = 'FLOOR'; l.new(mp.outputs[0], fl.inputs[0]); wn = n.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '4D'; l.new(fl.outputs[0], wn.inputs['Vector']); mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = 91; l.new(oi.outputs['Random'], mm.inputs[0]); l.new(mm.outputs[0], wn.inputs['W'])
        g = n.new('ShaderNodeMath'); g.operation = 'LESS_THAN'; l.new(wn.outputs['Value'], g.inputs[0]); g.inputs[1].default_value = lit; sp = n.new('ShaderNodeSeparateColor'); l.new(wn.outputs['Color'], sp.inputs[0]); pw = n.new('ShaderNodeMath'); pw.operation = 'POWER'; l.new(sp.outputs[1], pw.inputs[0]); pw.inputs[1].default_value = 1.6; q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; l.new(g.outputs[0], q.inputs[0]); l.new(pw.outputs[0], q.inputs[1]); kk = n.new('ShaderNodeMath'); kk.operation = 'MULTIPLY'; kk.inputs[1].default_value = k; l.new(q.outputs[0], kk.inputs[0]); p.inputs['Emission Color'].default_value = hexc(tint); l.new(kk.outputs[0], p.inputs['Emission Strength'])
        return s._finish(m, p.outputs[0])
    def water(s, name='water', color='#04090b', rough=.03, scale=.35, bump=.12):
        if name in s.mats: return s.mats[name]
        m = s.mats[name] = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); p = n.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = hexc(color); p.inputs['Roughness'].default_value = rough; p.inputs['IOR'].default_value = 1.6; p.inputs['Specular IOR Level'].default_value = 1
        tc = n.new('ShaderNodeTexCoord'); s.wave = mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .45, 1); l.new(tc.outputs['Object'], mp.inputs[0]); a = n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = scale; a.inputs['Detail'].default_value = 5; l.new(mp.outputs[0], a.inputs['Vector']); b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .5; l.new(a.outputs[0], b.inputs['Height']); l.new(b.outputs[0], p.inputs['Normal']); return s._finish(m, p.outputs[0])
    # ---- shapes. parts = [(material index, centre, size)] or ready faces
    def boxes(s, name, parts, mats, bevel=0):
        V, F, I = [], [], []
        for mi, c, d in parts:
            b = len(V); x, y, z = (q / 2 for q in d); V += [(c[0] + i * x, c[1] + j * y, c[2] + k * z) for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)]; F += [tuple(b + q for q in f) for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5))]; I += [mi] * 6
        me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.polygons.foreach_set('material_index', I)
        for m in mats: me.materials.append(m)
        me.update(); o = s.obj(name, me)
        if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
        return o
    def box(s, m, c, d, bevel=.03): return s.boxes('b', [(0, (0, 0, 0), d)], [m], bevel) if not c else s._at(s.boxes('b', [(0, (0, 0, 0), d)], [m], bevel), c)
    def _at(s, o, c): o.location = c; return o
    def mesh(s, name, V, F, m, sm=False):
        me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.materials.append(m); me.update(); o = s.obj(name, me)
        if sm: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        return o
    def copy(s, o, loc=(0, 0, 0), rot=(0, 0, 0), sc=1): c = o.copy(); s.col.objects.link(c); c.location = loc; c.rotation_euler = rot; c.scale = (sc,) * 3 if isinstance(sc, (int, float)) else sc; c.hide_render = False; return c
    def ring(s, m, R, r, depth, seg=160, gap=0, start=0, bevel=.04):
        V, F = [], []; span = 2 * pi - gap; n = seg if gap == 0 else seg + 1
        for i in range(n): a = start + gap / 2 + span * i / seg; V += [(cos(a) * q, y, sin(a) * q) for q, y in ((r, -depth / 2), (R, -depth / 2), (R, depth / 2), (r, depth / 2))]
        for i in range(seg): j = (i + 1) % n; F += [(i * 4 + k, i * 4 + (k + 1) % 4, j * 4 + (k + 1) % 4, j * 4 + k) for k in range(4)]
        if gap: F += [(0, 3, 2, 1), tuple((n - 1) * 4 + k for k in range(4))]
        o = s.mesh('ring', V, F, m); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = .8; return o
    def lathe(s, m, rings, n=28, sm=True):
        V, F = [], []
        for z, rx, ry, ox, oy in rings: V += [(ox + cos(i / n * 2 * pi) * rx, oy + sin(i / n * 2 * pi) * ry, z) for i in range(n)]
        for k in range(len(rings) - 1): F += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
        F += [tuple(range(n))[::-1], tuple((len(rings) - 1) * n + i for i in range(n))]; return s.mesh('l', V, F, m, sm)
    # a person in a long coat, 1.8 m tall, facing +y (seen from behind when the camera looks along +y)
    def person(s, loc=(0, 0, 0), rot=0, coat='#0b0c0e', skin='#4a2c1b', step=.16, sc=1, name='coat', arms=None):
        root = s.obj('p', None); c = s.mat(name, coat, .85, wear=.3, scale=6, bump=.5); d = s.mat('trouser', '#08090a', .9, scale=8); k = s.mat('skin' + skin, skin, .5, wear=.1, scale=9); h = s.mat('hair', '#050404', .95, scale=60, bump=1)
        P = [s.lathe(c, [(.42, .235, .185, 0, -.02), (.6, .225, .175, 0, -.012), (.85, .2, .155, 0, 0), (1.02, .18, .135, 0, .01), (1.2, .2, .14, 0, .005), (1.36, .225, .135, 0, 0), (1.45, .2, .115, 0, 0), (1.51, .11, .085, 0, .005), (1.55, .072, .072, 0, .01)]),
             s.lathe(k, [(1.5, .055, .058, 0, .012), (1.57, .055, .06, 0, .018), (1.6, .062, .078, 0, .03), (1.66, .075, .096, 0, .022), (1.73, .078, .1, 0, .012), (1.79, .062, .08, 0, .004), (1.822, .025, .034, 0, 0)]), s.lathe(h, [(1.63, .06, .06, 0, -.03), (1.68, .08, .092, 0, -.006), (1.74, .085, .104, 0, .002), (1.8, .069, .087, 0, 0), (1.838, .026, .035, 0, -.002)])]
        for q in (-1, 1):
            y = q * step; P.append(s.lathe(d, [(.06, .055, .06, q * .085, y), (.3, .06, .065, q * .085, y * .62), (.5, .08, .085, q * .085, y * .3)], 14)); P.append(s._at(s.boxes('shoe', [(0, (0, .045, 0), (.09, .27, .08))], [d], .03), (q * .085, y, .045)))
            a = s.lathe(c, [(0, .04, .044, 0, 0), (-.28, .05, .054, 0, 0), (-.56, .06, .062, 0, 0)][::-1], 14); a.location = (q * .235, 0, .87); a.scale = (1, 1, -1); a.location.z = .86; a.rotation_euler = (-q * step * 1.1, q * -.07, 0); P.append(a); a.scale = (1, 1, 1); a.location = (q * .215, 0, 1.4)
        for o in P: o.parent = root
        root.location = loc; root.rotation_euler = (0, 0, rot); root.scale = (sc,) * 3; return root
    # ---- a Paris block: stone bays, iron balconies, cornice, zinc roof
    def facade(s, bays=5, floors=5, bay=3, fl=3.4, depth=11, seed=1, roof=True, stone=None, shop=True, sides=True):
        rd = random.Random(seed); st = stone or s.mat('stone', '#b9ab95', .82, wear=.38, scale=.4, panel=(1.5, .5, .012, .5)); gl = s.panes(); ir = s.mat('iron', '#0c0d0f', .5, .6, wear=.2); zn = s.mat('zinc', '#46525a', .45, .55, wear=.35, panel=(.6, 9, .02)); wf = s.mat('frame', '#d6d0c4', .6, wear=.1)
        W = bays * bay; P = []; H = 4.4; a = P.append; D = .55
        def windows(face, z, hh, first):
            for i in range(bays):
                x = -W / 2 + (i + .5) * bay; w = 1.35 if not first else 2.1; hw = hh * (.72 if not first else .78); zb = z + (hh * .1 if not first else 0); y = face * depth / 2; sg = face; pier = (bay - w) / 2
                for q in (-1, 1): a((0, (x + q * (w / 2 + pier / 2), y - sg * D / 2, z + hh / 2), (pier, D, hh)))
                if zb > z: a((0, (x, y - sg * D / 2, (z + zb) / 2), (w, D, zb - z)))
                top = zb + hw; a((0, (x, y - sg * D / 2, (top + z + hh) / 2), (w, D, z + hh - top))); a((1, (x, y - sg * (D - .08), zb + hw / 2), (w, .05, hw)))
                a((3, (x, y - sg * (D - .13), zb + hw / 2), (.07, .06, hw))); a((3, (x, y - sg * (D - .13), zb + hw * .68), (w, .06, .06)))
                for q in (-1, 1): a((3, (x + q * (w / 2 - .035), y - sg * (D - .13), zb + hw / 2), (.07, .06, hw)))
                if not first:
                    for q in (-1, 1): a((0, (x + q * (w / 2 + .12), y + sg * .04, zb + hw / 2), (.2, .1, hw + .1)))
                    a((0, (x, y + sg * .09, top + .16), (w + .6, .24, .16))); a((0, (x, y + sg * .08, zb - .07), (w + .3, .22, .12)))
        z = 0; faces = (1, -1) if sides else (1,)
        for f in faces: windows(f, 0, H, shop)
        for f in faces: a((0, (0, f * (depth / 2 + .12), H), (W, .34, .3)))
        for k in range(floors):
            z = H + k * fl
            for f in faces:
                windows(f, z, fl, False)
                if k in (1, floors - 1):
                    y = f * (depth / 2 + .42); a((0, (0, f * (depth / 2 + .3), z + .02), (W, .75, .14))); a((2, (0, y + f * .18, z + 1.05), (W, .05, .06))); a((2, (0, y + f * .18, z + .2), (W, .04, .04))); [a((2, (-W / 2 + (j + .5) * .2, y + f * .18, z + .6), (.022, .022, .86))) for j in range(int(W / .2))]
                else: [a((2, (-W / 2 + (i + .5) * bay, f * (depth / 2 + .1), z + fl * .1 + .85), (1.35, .04, .05))) or [a((2, (-W / 2 + (i + .5) * bay + (j - 4) * .15, f * (depth / 2 + .1), z + fl * .1 + .45), (.02, .02, .8))) for j in range(9)] for i in range(bays)]
        T = H + floors * fl
        for f in faces: a((0, (0, f * (depth / 2 + .28), T + .1), (W + .3, .75, .3))); a((0, (0, f * (depth / 2 + .15), T - .2), (W + .1, .45, .3)))
        for q in (-1, 1): a((0, (q * (W / 2 - .2), 0, T / 2), (.4, depth - .1, T)))
        a((0, (0, 0, T + .05), (W, depth, .1)))
        o = s.boxes('facade', P, [st, gl, ir, wf, zn])
        if roof:
            d = depth / 2 - .1; q = d - 1.5; h = 3.6; V = [(x, y, zz) for x in (-W / 2, W / 2) for y, zz in ((-d, T + .2), (-q, T + h), (0, T + h + .9), (q, T + h), (d, T + .2))]; r = s.mesh('roof', V, [(k, k + 1, k + 6, k + 5) for k in range(4)] + [(0, 1, 2, 3, 4)[::-1], (5, 6, 7, 8, 9)], zn); R = []
            for f in faces:
                for i in range(bays): x = -W / 2 + (i + .5) * bay; R += [(3, (x, f * (d - .55), T + 1.55), (1.3, 1.1, 2.1)), (1, (x, f * (d + .02), T + 1.55), (.95, .06, 1.6)), (4, (x, f * (d - .5), T + 2.7), (1.6, 1.4, .16))]
            for i in range(3): R.append((0, ((i - 1) * W * .36 + rd.uniform(-1, 1), rd.uniform(-1, 1), T + h + 1.6), (1.6, .8, 2.6)))
            r2 = s.boxes('dorm', R, [st, gl, ir, wf, zn]); s.join(o, [r, r2])
        return o
    def join(s, o, more):
        with bpy.context.temp_override(active_object=o, selected_editable_objects=[o] + more, selected_objects=[o] + more): bpy.ops.object.join()
        return o
    def hide(s, o): o.location = (0, 0, -9999); o.hide_render = True; return o
    def area(s, loc, at, size, k, color='#ffb27a', sy=None):
        L = bpy.data.lights.new('a', 'AREA'); L.energy = k; L.color = hexc(color)[:3]; L.size = size
        if sy: L.shape = 'RECTANGLE'; L.size_y = sy
        o = s.obj('a', L); o.location = loc; o.rotation_euler = (Vector(loc) - Vector(at)).to_track_quat('Z', 'Y').to_euler(); o.visible_camera = False; return o
    def shot(s, path): s.S.render.filepath = path; bpy.ops.render.render(write_still=True)
