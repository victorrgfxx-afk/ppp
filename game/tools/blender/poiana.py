# (V137) The export of the game (src/export/scene3d.js) made into .blend files, by Blender itself:
#   blender -b --factory-startup -P tools/blender/poiana.py -- <export folder> <out.blend> strada|harta
# strada: the user's street and 800 m round it, everything a thing of its own; harta: the whole 16 x 16 km.
# Quads again where the game had them, one vertex per corner, sharp edges marked instead of frozen normals, collections
# and names in Romanian, materials as nodes, the pictures packed inside the file.
import bpy, json, math, os, struct, sys, time
import numpy as np
from mathutils import Matrix, Quaternion, Vector

SRC, OUT, WHAT = sys.argv[sys.argv.index('--') + 1:][:3]
T0 = time.time()
MAN = json.load(open(os.path.join(SRC, 'manifest.json'), encoding='utf8'))
LOOK = {r['name']: r for r in json.load(open(os.path.join(SRC, 'materials.json'), encoding='utf8'))['materiale']}
R, NEAR_PLACES, NEAR_TREES, NEAR_GROUND = 800, 1000, 1200, 1300      # metres round the house: what is in 'strada'; 'harta' holds the rest
REST = WHAT == 'harta'


def say(*a):
    print('[blend %3d s]' % (time.time() - T0), *a, flush=True)


def loc(p):                                              # glTF (+Y up) to Blender (+Z up)
    return Vector((p[0], -p[2], p[1]))


def rot(q):                                              # x y z w to w x y z, the axes turned the same way
    return Quaternion((q[3], q[0], -q[2], q[1]))


# ------------------------------------------------------------------------------------------- collections
def coll(name, parent=None, color='NONE'):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(c)
        c.color_tag = color
    return c


# ------------------------------------------------------------------------------------------- pictures, materials
_img = {}


def image(file, data=False):
    k = (file, data)
    if k not in _img:
        im = bpy.data.images.load(os.path.join(os.path.abspath(SRC), file), check_existing=True)
        if data and im.colorspace_settings.name != 'Non-Color':
            im.colorspace_settings.name = 'Non-Color'
        _img[k] = im
    return _img[k]


class Nodes:
    """a node tree written left to right"""

    def __init__(self, tree):
        self.t = tree
        self.x = {}

    def add(self, kind, col=0, label=None, **props):
        n = self.t.nodes.new(kind)
        y = self.x.get(col, 0)
        n.location = (col * 230, -y)
        self.x[col] = y + (320 if kind in ('ShaderNodeTexImage', 'ShaderNodeBsdfPrincipled') else 190)
        if label:
            n.label = label
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def link(self, a, b):
        self.t.links.new(a, b)
        return b

    def tex(self, file, data=False, col=-4, clamp=False, uv=None):
        n = self.add('ShaderNodeTexImage', col, os.path.basename(file))
        n.image = image(file, data)
        n.extension = 'EXTEND' if clamp else 'REPEAT'
        if uv is not None:
            self.link(uv, n.inputs['Vector'])
        return n

    def math(self, op, a, b, col=-2, clamp=False):
        n = self.add('ShaderNodeMath', col, operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                self.link(v, n.inputs[i])
        return n.outputs[0]

    def mix(self, a, b, f, col=-2, blend='MIX'):
        n = self.add('ShaderNodeMix', col, data_type='RGBA', blend_type=blend, clamp_factor=True)
        fi, ai, bi = n.inputs[0], n.inputs[6], n.inputs[7]
        for v, s in ((f, fi), (a, ai), (b, bi)):
            if isinstance(v, (int, float)):
                s.default_value = v
            elif isinstance(v, (tuple, list)):
                s.default_value = (*v[:3], 1)
            else:
                self.link(v, s)
        return n.outputs[2]


_mat = {}


def material(name):
    if name in _mat:
        return _mat[name]
    r = LOOK.get(name)
    m = bpy.data.materials.new(name)
    _mat[name] = m
    if r is None:
        return m
    t = m.node_tree
    t.nodes.clear()
    N = Nodes(t)
    c = [min(1, max(0, v)) for v in r['color']]
    m.diffuse_color = (*c, r['opacity'])
    m.roughness = r['rough']
    m.metallic = r['metal']
    out = N.add('ShaderNodeOutputMaterial', 2)
    if r['kind'] == 'teren':
        return m
    p = N.add('ShaderNodeBsdfPrincipled', 0)
    N.link(p.outputs[0], out.inputs[0])
    p.inputs['Roughness'].default_value = r['rough']
    p.inputs['Metallic'].default_value = r['metal']
    p.inputs['IOR'].default_value = r['ior']
    p.inputs['Base Color'].default_value = (*c, 1)
    maps, white = r['maps'], min(c) > 0.995
    base = orm = None
    if maps.get('base'):
        base = N.tex(maps['base'], clamp=r['clamp'])
    if maps.get('orm'):
        orm = N.tex(maps['orm'], True, clamp=r['clamp'])
        sep = N.add('ShaderNodeSeparateColor', -3)
        N.link(orm.outputs[0], sep.inputs[0])
        N.link(N.math('MULTIPLY', sep.outputs[1], r['rough'], -1), p.inputs['Roughness'])
        if r['metal'] > 0.01:
            N.link(N.math('MULTIPLY', sep.outputs[2], r['metal'], -1), p.inputs['Metallic'])
    if base is not None:
        col = base.outputs[0]
        if not white:
            # (a facade's colour is only its walls': the blue channel says where they are)
            col = N.mix(col, c, sep.outputs[2] if r['mask'] and orm is not None else 1.0, -2, 'MULTIPLY')
        N.link(col, p.inputs['Base Color'])
    if name.startswith('Vopsea auto'):
        # each car its own paint: the colour in Object Properties > Viewport Display
        oi = N.add('ShaderNodeObjectInfo', -2)
        N.link(oi.outputs['Color'], p.inputs['Base Color'])
    if maps.get('normal'):
        nt, nm = N.tex(maps['normal'], True, clamp=r['clamp']), N.add('ShaderNodeNormalMap', -1)
        nm.inputs['Strength'].default_value = r['bump']
        N.link(nt.outputs[0], nm.inputs['Color'])
        N.link(nm.outputs[0], p.inputs['Normal'])
    if r['coat'] > 0.01:
        p.inputs['Coat Weight'].default_value = min(1, r['coat'])
        p.inputs['Coat Roughness'].default_value = r['coatRough']
    e = max(r['emissive'])
    if e > 0.002:
        p.inputs['Emission Color'].default_value = (*[v / e for v in r['emissive']], 1)
        p.inputs['Emission Strength'].default_value = e
        if maps.get('emissive'):
            N.link(N.tex(maps['emissive'], clamp=r['clamp']).outputs[0], p.inputs['Emission Color'])
        if maps['emissive'] == maps.get('base') and max(c) > 0.02 if maps.get('emissive') else e < 0.3:
            # the daylight the game adds in the deep shade under the porch, in a car's lenses: none of it at night
            # (a black thing with a picture of light is a screen, and stays lit)
            N.link(N.math('MULTIPLY', day(N), e, -1), p.inputs['Emission Strength'])
    if name == 'Sticla de lampa':
        p.inputs['Emission Color'].default_value = (*MAN['lampi']['culoare'], 1)
        N.link(N.math('MULTIPLY', N.math('SUBTRACT', 1, day(N), -2), 30, -1), p.inputs['Emission Strength'])
    alpha = None
    if r['alpha'] == 'MASK' and base is not None:
        alpha = N.math('GREATER_THAN', base.outputs[1], r['cutoff'], -1)
    elif r['alpha'] == 'BLEND' and r['kind'] != 'glass':
        alpha = N.math('MULTIPLY', base.outputs[1], r['opacity'], -1) if base is not None else r['opacity']
    if alpha is not None:
        if isinstance(alpha, float) or isinstance(alpha, int):
            p.inputs['Alpha'].default_value = alpha
        else:
            N.link(alpha, p.inputs['Alpha'])
    if r['kind'] == 'glass':
        # a pane: clear by its opacity, but it mirrors whole
        tr, mx = N.add('ShaderNodeBsdfTransparent', 0), N.add('ShaderNodeMixShader', 1)
        fr, su = N.add('ShaderNodeFresnel', -1), N.math('ADD', r['opacity'], 0, -1, True)
        fr.inputs['IOR'].default_value = 1.45
        N.link(fr.outputs[0], su.node.inputs[1])
        N.link(su, mx.inputs[0])
        N.link(tr.outputs[0], mx.inputs[1])
        N.link(p.outputs[0], mx.inputs[2])
        N.link(mx.outputs[0], out.inputs[0])
        m.surface_render_method = 'BLENDED'
    if r['kind'] == 'leaf' and base is not None and r['alpha'] == 'MASK':
        # a leaf lets some of the light through
        tl, mx = N.add('ShaderNodeBsdfTranslucent', 0), N.add('ShaderNodeMixShader', 1)
        N.link(p.inputs['Base Color'].links[0].from_socket, tl.inputs[0])
        cut, m2 = N.add('ShaderNodeBsdfTransparent', 0), N.add('ShaderNodeMixShader', 1)
        mx.inputs[0].default_value = 0.35
        N.link(p.outputs[0], mx.inputs[1])
        N.link(tl.outputs[0], mx.inputs[2])
        N.link(alpha, m2.inputs[0])
        N.link(cut.outputs[0], m2.inputs[1])
        N.link(mx.outputs[0], m2.inputs[2])
        N.link(m2.outputs[0], out.inputs[0])
        t.links.remove(p.inputs['Alpha'].links[0])
        p.inputs['Specular IOR Level'].default_value = 0.25
    if r['kind'] == 'water':
        p.inputs['Base Color'].default_value = (0.035, 0.05, 0.04, 1)
        p.inputs['Roughness'].default_value = 0.06
    if r['kind'] == 'far' and base is not None:
        haze(N, p, out)
    return m


def day(N):
    """1 in the scene by day, 0 in the one at night: the scene's own property 'zi' (Scene Properties > Custom Properties)"""
    return N.add('ShaderNodeAttribute', -3, 'zi: 1 ziua, 0 noaptea', attribute_type='VIEW_LAYER', attribute_name='zi').outputs['Fac']


def haze(N, shader, out):
    """the air between: what is far away fades into the sky's colour (Camera Data > View Distance)"""
    cam, em, mx = N.add('ShaderNodeCameraData', -2), N.add('ShaderNodeEmission', 0, 'Ceata departarii'), N.add('ShaderNodeMixShader', 1)
    f = N.math('SUBTRACT', 1, N.math('POWER', 0.5, N.math('DIVIDE', cam.outputs['View Distance'], 14000, -2), -1), 0, True)
    em.inputs[0].default_value = (0.52, 0.63, 0.78, 1)
    em.inputs[1].default_value = 0.75
    N.link(f, mx.inputs[0])
    N.link(shader.outputs[0], mx.inputs[1])
    N.link(em.outputs[0], mx.inputs[2])
    N.link(mx.outputs[0], out.inputs[0])


def ground_material(name, ortho, splat, half):
    """the ground as the game draws it (geo/terrain.js): grass, soil, gravel close by, the satellite's colour far away"""
    m = bpy.data.materials.new(name)
    t = m.node_tree
    t.nodes.clear()
    N = Nodes(t)
    out, p = N.add('ShaderNodeOutputMaterial', 6), N.add('ShaderNodeBsdfPrincipled', 4)
    A = MAN['teren']['amestec']
    p.inputs['Roughness'].default_value = 0.97
    p.inputs['Specular IOR Level'].default_value = 0.2
    pos = N.add('ShaderNodeNewGeometry', -8)
    # (the whole picture lies over the square from -half to half: by place, so the ground can be sculpted freely)
    over = N.add('ShaderNodeMapping', -7); over.inputs['Scale'].default_value = (0.5 / half, 0.5 / half, 1); over.inputs['Location'].default_value = (0.5, 0.5, 0)
    N.link(pos.outputs['Position'], over.inputs['Vector'])
    uvs = {}

    def uv(k, off=0.0):
        if (k, off) not in uvs:
            q = N.add('ShaderNodeMapping', -7)
            q.inputs['Scale'].default_value = (k, k, k)
            q.inputs['Location'].default_value = (off, off, 0)
            N.link(pos.outputs['Position'], q.inputs['Vector'])
            uvs[(k, off)] = q.outputs[0]
        return uvs[(k, off)]
    k = 1 / A['repetare_m']
    sp = N.tex(splat, True, -6, True, over.outputs[0])
    s = N.add('ShaderNodeSeparateColor', -5)
    N.link(sp.outputs[0], s.inputs[0])
    wf, wa, wg = s.outputs
    g, so, gr = N.tex(A['grass'], uv=uv(k), col=-5), N.tex(A['soil'], uv=uv(k * 0.8), col=-5), N.tex(A['gravel'], uv=uv(k * 1.3), col=-5)
    sat = N.tex(ortho, col=-6, clamp=True, uv=over.outputs[0])
    leaf = N.mix(N.mix(so.outputs[0], (0.74, 0.56, 0.40), 1.0, -4, 'MULTIPLY'), N.mix(g.outputs[0], (0.55, 0.65, 0.45), 1.0, -4, 'MULTIPLY'), 0.1, -3)
    near = N.mix(N.mix(N.mix(g.outputs[0], so.outputs[0], wa, -3), N.mix(gr.outputs[0], (0.74, 0.73, 0.70), 1.0, -4, 'MULTIPLY'), wg, -2), leaf, wf, -1)
    # the satellite's hue over the detail
    hue = N.mix(near, N.mix(near, N.mix(sat.outputs[0], (2.2, 2.2, 2.2), 1.0, -1, 'MULTIPLY'), 1.0, 0, 'MULTIPLY'), N.math('MULTIPLY', N.math('SUBTRACT', 1, wf, 0, True), 0.45, 1), 2)
    cam = N.add('ShaderNodeCameraData', 0)
    d = N.add('ShaderNodeMapRange', 1, interpolation_type='SMOOTHSTEP')
    d.inputs[1].default_value, d.inputs[2].default_value = 35, 420
    N.link(cam.outputs['View Distance'], d.inputs[0])
    far = N.math('MULTIPLY', d.outputs[0], N.math('SUBTRACT', 1, N.math('MULTIPLY', wf, 0.9, 1), 2), 2)
    N.link(N.mix(hue, sat.outputs[0], far, 3), p.inputs['Base Color'])
    gn, nm = N.tex(A['grassN'], True, 2, uv=uv(k)), N.add('ShaderNodeNormalMap', 3)
    nm.inputs['Strength'].default_value = 0.6
    N.link(gn.outputs[0], nm.inputs['Color'])
    N.link(nm.outputs[0], p.inputs['Normal'])
    haze(N, p, out)
    m.diffuse_color = (0.12, 0.17, 0.06, 1)
    return m


# ------------------------------------------------------------------------------------------- the .glb files
class Glb:
    DT = {5123: '<u2', 5125: '<u4', 5126: '<f4', 5121: 'u1'}
    W = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

    def __init__(self, path):
        raw = open(os.path.join(SRC, path), 'rb').read()
        n = struct.unpack_from('<I', raw, 12)[0]
        self.j, self.raw, self.base = json.loads(raw[20:20 + n]), raw, 28 + n
        self.nodes = self.j['nodes']
        self.mats = [m['name'] for m in self.j.get('materials', [])]

    def acc(self, i):
        a = self.j['accessors'][i]
        v, w = self.j['bufferViews'][a['bufferView']], self.W[a['type']]
        x = np.frombuffer(self.raw, self.DT[a['componentType']], a['count'] * w, self.base + v.get('byteOffset', 0))
        return x.reshape(-1, w) if w > 1 else x

    def prims(self, mi):
        for p in self.j['meshes'][mi]['primitives']:
            a = p['attributes']
            yield (self.acc(a['POSITION']), self.acc(a['NORMAL']), self.acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else None, self.acc(p['indices']).astype(np.int64), self.mats[p['material']])


def up(a):
    return np.stack((a[:, 0], -a[:, 2], a[:, 1]), 1)


STAT = dict(tri=0, quad=0, mesh=0, fixed=0)


def mesh(name, prims, join=True, bend=0.9995):
    """triangles to a mesh one can work on (bend: how flat two triangles must lie, as a cosine, to be one quad)"""
    P, N, U, I, M, mats, off = [], [], [], [], [], [], 0
    pict = False
    for p, n, u, i, mat in prims:
        pict |= u is not None
        P.append(p); N.append(n); U.append(u if u is not None else np.zeros((len(p), 2), 'f4')); I.append(i + off); M.append(np.full(len(i) // 3, len(mats), 'i4'))
        mats.append(mat); off += len(p)
    P, N, U, I, M = up(np.concatenate(P)).astype('f8'), up(np.concatenate(N)).astype('f8'), np.concatenate(U), np.concatenate(I).reshape(-1, 3), np.concatenate(M)
    # one vertex per place
    q = np.rint(P * 4096).astype(np.int64)
    h = (q[:, 0] * 0x1F123BB5159A55E5 + q[:, 1] * 0x5851F42D4C957F2D + q[:, 2] * 0x14057B7EF767814F)
    _, first, inv = np.unique(h, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    order = np.argsort(first, kind='stable'); rank = np.empty_like(order); rank[order] = np.arange(len(order))
    V, vid = P[first[order]], rank[inv]
    a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
    fn = np.cross(b - a, c - a)
    ln = np.linalg.norm(fn, axis=1)
    fn /= np.maximum(ln, 1e-20)[:, None]
    nt = len(I)
    # two triangles the game drew as one quad, one after the other: joined along their common edge, which stays the
    # diagonal Blender cuts a quad by (corners 0 and 2), so the shape does not change
    pair = np.zeros(nt, bool)
    quads = np.zeros((nt, 4), np.int64)
    if join and nt > 1:
        A, B = I[:-1], I[1:]
        ok = (M[:-1] == M[1:]) & (np.einsum('ij,ij->i', fn[:-1], fn[1:]) > bend) & (ln[:-1] > 0) & (ln[1:] > 0)
        best = np.zeros(nt - 1, bool)
        for s in range(3):
            pa, qa, ra = A[:, s], A[:, (s + 1) % 3], A[:, (s + 2) % 3]
            for t in range(3):
                qb, pb, tb = B[:, t], B[:, (t + 1) % 3], B[:, (t + 2) % 3]
                g = ok & ~best & (pa == pb) & (qa == qb)
                if not g.any():
                    continue
                k = np.nonzero(g)[0]
                cr = np.stack((pa[k], tb[k], qa[k], ra[k]), 1)
                X = P[cr]
                e = np.roll(X, -1, 1) - X
                e /= np.maximum(np.linalg.norm(e, axis=2), 1e-20)[:, :, None]
                turn = np.einsum('ijk,ik->ij', np.cross(np.roll(e, 1, 1), e), fn[k])
                k2 = (turn > 0.02).all(1) & (vid[cr[:, 1]] != vid[cr[:, 3]])
                best[k[k2]] = True
                quads[k[k2]] = cr[k2]
        # in a run of such pairs, every other one
        idx = np.nonzero(best)[0]
        if len(idx):
            start = np.concatenate(([True], np.diff(idx) != 1))
            s0 = np.maximum.accumulate(np.where(start, np.arange(len(idx)), 0))
            pair[idx[(np.arange(len(idx)) - s0) % 2 == 0]] = True
    second = np.zeros(nt, bool); second[1:] = pair[:-1]
    keep = ~second
    nq = int(pair.sum()); npoly = int(keep.sum())
    size = np.where(pair[keep], 4, 3)
    ls = np.concatenate(([0], np.cumsum(size)))
    loops = np.zeros(ls[-1], np.int64)
    kq, kt = pair[keep], ~pair[keep]
    loops[(ls[:-1][kq][:, None] + np.arange(4)).reshape(-1)] = quads[keep & pair].reshape(-1)
    loops[(ls[:-1][kt][:, None] + np.arange(3)).reshape(-1)] = I[keep & ~pair].reshape(-1)
    pm, pn = M[keep], fn[keep]
    lv = vid[loops]
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype('f4').reshape(-1))
    me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', lv.astype('i4'))
    me.polygons.add(npoly); me.polygons.foreach_set('loop_start', ls[:-1].astype('i4')); me.polygons.foreach_set('material_index', pm)
    if pict:
        uv = U[loops].copy(); uv[:, 1] = 1 - uv[:, 1]
        me.uv_layers.new(name='UVMap').uv.foreach_set('vector', uv.astype('f4').reshape(-1))
    for m in mats:
        me.materials.append(material(m) if isinstance(m, str) else m)
    me.update(calc_edges=True)
    # flat faces, and the sharp edges between smooth ones
    pol = np.repeat(np.arange(npoly), size)
    n = N[loops]; n /= np.maximum(np.linalg.norm(n, axis=1), 1e-20)[:, None]
    dev = np.einsum('ij,ij->i', n, pn[pol])
    flat = np.ones(npoly, bool); np.logical_and.at(flat, pol, dev > 0.9994)
    if flat.any():
        me.attributes.new('sharp_face', 'BOOLEAN', 'FACE').data.foreach_set('value', flat)
    if not flat.all():
        ne = len(me.edges); ei = np.empty(len(loops), 'i4'); me.loops.foreach_get('edge_index', ei)
        nxt = np.arange(len(loops)) + 1; nxt[ls[1:] - 1] = ls[:-1]
        lo = lv < lv[nxt]
        n0, n1 = np.where(lo[:, None], n, n[nxt]), np.where(lo[:, None], n[nxt], n)
        o = np.argsort(ei, kind='stable'); e = ei[o]
        cnt = np.bincount(ei, minlength=ne); st = np.concatenate(([0], np.cumsum(cnt)))[:-1]
        two = np.nonzero(cnt == 2)[0]
        la, lb = o[st[two]], o[st[two] + 1]
        same = (np.einsum('ij,ij->i', n0[la], n0[lb]) > 0.998) & (np.einsum('ij,ij->i', n1[la], n1[lb]) > 0.998)
        sharp = cnt > 2
        sharp[two[~same & ~flat[pol[la]] & ~flat[pol[lb]]]] = True
        if sharp.any():
            me.attributes.new('sharp_edge', 'BOOLEAN', 'EDGE').data.foreach_set('value', sharp)
    STAT['tri'] += npoly - nq; STAT['quad'] += nq; STAT['mesh'] += 1
    return me


def put(name, data, col, at=None, q=None, parent=None, props=None):
    o = bpy.data.objects.new(name, data)
    if at is not None:
        o.location = at
    if q is not None:
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q
        o.rotation_mode = 'XYZ'
    if parent is not None:
        o.parent = parent
    for k, v in (props or {}).items():
        if isinstance(v, (str, int, float)) and k not in ('grup', 'sol'):
            o[k] = v
    col.objects.link(o)
    return o


def close(g, i, r):
    """is any corner of the node's box within r of the house?"""
    n = g.nodes[i]; t = n.get('translation', (0, 0, 0))
    if 'mesh' not in n:
        return True
    lo, hi = np.full(3, 1e18), np.full(3, -1e18)
    for p in g.j['meshes'][n['mesh']]['primitives']:
        a = g.j['accessors'][p['attributes']['POSITION']]
        lo, hi = np.minimum(lo, a['min']), np.maximum(hi, a['max'])
    if 'rotation' in n:
        k = max(np.hypot(lo[0], lo[2]), np.hypot(hi[0], hi[2])); return math.hypot(t[0], t[2]) - k < r
    x, z = np.clip(0, t[0] + lo[0], t[0] + hi[0]), np.clip(0, t[2] + lo[2], t[2] + hi[2])
    return math.hypot(x, z) < r


def tree(g, i, c, at, q=None):
    """a node with its children: the parent an empty (its arrows are the axes a part turns about)"""
    nd = g.nodes[i]; n = 0
    e = put(nd['name'], None, c, at, q); e.empty_display_size = 1.5; e.empty_display_type = 'ARROWS'

    def walk(k, parent):
        nonlocal n
        m = g.nodes[k]
        o = put(m['name'], mesh(m['name'], list(g.prims(m['mesh']))) if 'mesh' in m else None, c, loc(m.get('translation', (0, 0, 0))), rot(m['rotation']) if 'rotation' in m else None, parent, m.get('extras')); n += 1
        if 'scale' in m:
            s = m['scale']; o.scale = (s[0], s[2], s[1])
        for z in m.get('children', []):
            walk(z, o)
    if 'mesh' in nd:
        e.name = nd['name'] + ' ax'; put(nd['name'], mesh(nd['name'], list(g.prims(nd['mesh']))), c, None, None, e)
    for k in nd['children']:
        walk(k, e)
    return e, n


def scene_file(path, col, r=R):
    """a file of things standing where they stand: those within r of the house, or (harta) the others"""
    g = Glb(path); n = 0
    for i in g.j['scenes'][0]['nodes']:
        nd = g.nodes[i]; kids = nd.get('children', [])
        t = loc(nd.get('translation', (0, 0, 0))); q = rot(nd['rotation']) if 'rotation' in nd else None
        if (not kids and 'mesh' not in nd) or (math.hypot(t.x, t.y) <= r if kids else close(g, i, r)) == REST:
            continue
        if not kids:
            put(nd['name'], mesh(nd['name'], list(g.prims(nd['mesh']))), col, t, q, props=nd.get('extras')); n += 1
            continue
        n += tree(g, i, coll(nd['name'], col), t, q)[1]
    say(path, n)
    return n


# ------------------------------------------------------------------------------------------- what stands in many places
def model_mesh(e):
    g = Glb(e['fisier']); nd = g.nodes[g.j['scenes'][0]['nodes'][0]]
    return mesh(e['nume'], list(g.prims(nd['mesh'])))


def scatter_group(upright=False):
    """Geometry Nodes: a model on every point, by the points' own turn and size; thinned in the viewport, and only so
    far from the camera (0: everywhere). upright: turned about the vertical only, one size (trees)"""
    title = 'Imprastie copaci' if upright else 'Imprastie modelul'
    g = bpy.data.node_groups.get(title)
    if g:
        return g
    g = bpy.data.node_groups.new(title, 'GeometryNodeTree')
    it = g.interface
    it.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    it.new_socket('Model', in_out='INPUT', socket_type='NodeSocketObject')
    d = it.new_socket('Cati se vad in viewport', in_out='INPUT', socket_type='NodeSocketFloat'); d.default_value, d.min_value, d.max_value, d.subtype = 1, 0, 1, 'FACTOR'
    d = it.new_socket('Pana la cati metri de camera (0 = toti)', in_out='INPUT', socket_type='NodeSocketFloat'); d.default_value, d.min_value = 0, 0
    it.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N = Nodes(g)
    gi, go = N.add('NodeGroupInput', -5), N.add('NodeGroupOutput', 2)
    oi, ip = N.add('GeometryNodeObjectInfo', -1), N.add('GeometryNodeInstanceOnPoints', 1)
    oi.inputs['As Instance'].default_value = True
    N.link(gi.outputs[1], oi.inputs['Object'])
    r = N.add('GeometryNodeInputNamedAttribute', -2, data_type='FLOAT' if upright else 'QUATERNION'); r.inputs[0].default_value = 'unghi' if upright else 'rotatie'
    s = N.add('GeometryNodeInputNamedAttribute', -1, data_type='FLOAT' if upright else 'FLOAT_VECTOR'); s.inputs[0].default_value = 'scara'
    turn = r.outputs[0]
    if upright:
        ax = N.add('FunctionNodeAxisAngleToRotation', -1); ax.inputs[0].default_value = (0, 0, 1); N.link(turn, ax.inputs[1]); turn = ax.outputs[0]
    # in the viewport a share of them
    rv, vp, sw = N.add('FunctionNodeRandomValue', -2, data_type='BOOLEAN'), N.add('GeometryNodeIsViewport', -2), N.add('GeometryNodeSwitch', -1, input_type='BOOLEAN')
    N.link(gi.outputs[2], rv.inputs['Probability'])
    N.link(vp.outputs[0], sw.inputs[0]); sw.inputs[1].default_value = True
    N.link(next(o for o in rv.outputs if o.type == 'BOOLEAN'), sw.inputs[2])
    # and those within the radius
    cam, co, po = N.add('GeometryNodeInputActiveCamera', -5), N.add('GeometryNodeObjectInfo', -4, transform_space='RELATIVE'), N.add('GeometryNodeInputPosition', -4)
    N.link(cam.outputs[0], co.inputs['Object'])
    di = N.add('ShaderNodeVectorMath', -3, operation='DISTANCE'); N.link(po.outputs[0], di.inputs[0]); N.link(co.outputs['Location'], di.inputs[1])
    near, every = N.add('FunctionNodeCompare', -2, data_type='FLOAT', operation='LESS_THAN'), N.add('FunctionNodeCompare', -2, data_type='FLOAT', operation='LESS_EQUAL')
    N.link(di.outputs['Value'], near.inputs[0]); N.link(gi.outputs[3], near.inputs[1]); N.link(gi.outputs[3], every.inputs[0]); every.inputs[1].default_value = 0
    either, both = N.add('FunctionNodeBooleanMath', -1, operation='OR'), N.add('FunctionNodeBooleanMath', 0, operation='AND')
    N.link(near.outputs[0], either.inputs[0]); N.link(every.outputs[0], either.inputs[1]); N.link(either.outputs[0], both.inputs[0]); N.link(sw.outputs[0], both.inputs[1])
    N.link(gi.outputs[0], ip.inputs['Points']); N.link(both.outputs[0], ip.inputs['Selection'])
    N.link(oi.outputs['Geometry'], ip.inputs['Instance']); N.link(turn, ip.inputs['Rotation']); N.link(s.outputs[0], ip.inputs['Scale'])
    N.link(ip.outputs[0], go.inputs[0])
    return g


def scatter(name, model, P, turn, size, col, seen=1.0, far=0.0):
    """P (n, 3), Blender's axes; turn (n, 4: w x y z) and size (n, 3), or for what stands upright an angle and a number each"""
    upright = turn.ndim == 1
    me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', (np.rint(P * 64) / 64).astype('f4').reshape(-1))
    if upright:
        me.attributes.new('unghi', 'FLOAT', 'POINT').data.foreach_set('value', turn.astype('f4'))
        me.attributes.new('scara', 'FLOAT', 'POINT').data.foreach_set('value', size.astype('f4'))
    else:
        me.attributes.new('rotatie', 'QUATERNION', 'POINT').data.foreach_set('value', turn.astype('f4').reshape(-1))
        me.attributes.new('scara', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', size.astype('f4').reshape(-1))
    o = put(name, me, col)
    m = o.modifiers.new('Imprastie', 'NODES'); g = m.node_group = scatter_group(upright)
    ids = [s.identifier for s in g.interface.items_tree if s.in_out == 'INPUT']
    for k, v in zip(ids[1:], (model, seen, float(far))):
        if hasattr(m, 'properties'):                     # (Blender 5.2: the inputs are properties of their own)
            getattr(m.properties.inputs, k).value = v
        else:
            m[k] = v
    return o


def places(e):
    a = np.fromfile(os.path.join(SRC, e['instante']['fisier']), '<f4').reshape(-1, 10).astype('f8')
    return up(a[:, :3]), np.stack((a[:, 6], a[:, 3], -a[:, 5], a[:, 4]), 1), np.stack((a[:, 7], a[:, 9], a[:, 8]), 1), a


def trees(col, r=NEAR_TREES, solid=0.0, seen=1.0, far=0.0):
    """solid: within it, each tree an object of its own; beyond, points that carry the model"""
    raw = np.fromfile(os.path.join(SRC, MAN['copaci']['fisier']), 'u1').reshape(-1, 8); tot = [0, 0]
    for e in MAN['modele']:
        if 'copaci' not in e:
            continue
        got = []
        for s, i, j, a, n in e['copaci']:
            if not REST and math.hypot(max(0, abs(i * 1000 + 500) - 500), max(0, abs(j * 1000 + 500) - 500)) > r:
                continue
            b = raw[a:a + n]; w = b[:, :6].copy().view('<u2').astype('f8')
            x, y, z = (i + w[:, 0] / 65535) * 1000, w[:, 1] * 0.02 - 200, (j + w[:, 2] / 65535) * 1000
            k = (np.hypot(x, z) < r) != REST
            got.append(np.stack((x[k], -z[k], y[k], b[k, 6] / 255 * 2 * np.pi, b[k, 7] * 2 / 255), 1))
        got = np.concatenate(got) if got else np.zeros((0, 5))
        if not len(got):
            continue
        o = show(e, 'Copaci', 11); me = o.data; near = np.hypot(got[:, 0], got[:, 1]) < solid
        for t in got[near]:
            q = put(e['nume'] + ' .', me, coll('Copaci aproape', col)); q.location = t[:3]; q.rotation_euler = (0, 0, t[3]); q.scale = (t[4],) * 3
        f = got[~near]
        if len(f):
            scatter('Imprastiati - ' + e['nume'], o, f[:, :3], f[:, 3], f[:, 4], coll('Copaci departe (puncte)', col), seen, far)
        tot[0] += int(near.sum()); tot[1] += len(f)
    say('copaci', tot)


def props(kinds, col, r=R, solid=400):
    """poles, street plants, grass"""
    for e in MAN['modele']:
        if e['fel'] not in kinds or 'instante' not in e:
            continue
        P, Q, S, _ = places(e); d = np.hypot(P[:, 0], P[:, 1]); k = (d < r) != REST
        if not k.any():
            continue
        o = show(e, {'stalpi': 'Stalpi', 'plante': 'Plante', 'iarba': 'Iarba'}[e['fel']], {'stalpi': 9, 'plante': 6, 'iarba': 2}[e['fel']]); me = o.data; c = coll({'stalpi': 'Stalpi', 'plante': 'Plante', 'iarba': 'Iarba'}[e['fel']], col)
        near = k & (d < solid) if e['fel'] != 'iarba' else np.zeros(len(P), bool)
        for i in np.nonzero(near)[0]:
            q = put(e['nume'] + ' .', me, c); q.matrix_world = Matrix.LocRotScale(Vector(P[i]), Quaternion(Q[i]), Vector(S[i]))
        f = k & ~near
        if f.any():
            scatter('Imprastiati - ' + e['nume'], o, P[f], Q[f], S[f], c)


def cars(col, r=R):
    n = 0; inside = coll('Interioare (se vad la randare)', col); inside.hide_viewport = True
    for e in MAN['masini']:
        pl = [p for p in e['locuri'] if (math.hypot(p['p'][0], p['p'][2]) < r) != REST]
        if not pl:
            continue
        g = Glb(e['fisier']); root = g.nodes[g.j['scenes'][0]['nodes'][0]]
        parts = [(g.nodes[k], mesh(g.nodes[k]['name'], list(g.prims(g.nodes[k]['mesh'])))) for k in root['children']]

        def build(name, c, c_in, p):
            E = put(name, None, c); E.empty_display_type = 'PLAIN_AXES'; E.empty_display_size = 0.6
            for nd, me in parts:
                part = nd['name'].split(' - ')[-1].split(' 0')[0]
                o = put(name + ' - ' + part, me, c_in if part in ('Interior', 'Volan') else c, loc(nd.get('translation', (0, 0, 0))), None, E)
                if 'culoare' in p:
                    o.color = (*p['culoare'], 1)
            return E
        sh = hall('Masini'); c = bpy.data.collections.new('Model ' + e['nume']); sh.children.link(c); c.asset_mark()
        E = build('Model ' + e['nume'], c, c, pl[0]); stand(E, 'Masini', 4.2, e['nume'])
        for p in pl:
            n += 1; d = math.hypot(p['p'][0], p['p'][2])
            E = build(p['nume'] + ' parcata', col, col if d < 60 else inside, p); E.location = loc(p['p']); E.rotation_euler = rot(p['q']).to_euler()
    say('masini', n)


def wires(col, r):
    """each span a line one can bend, as thick as a cable"""
    P = np.fromfile(os.path.join(SRC, 'teren/fire_puncte.bin'), '<f4').reshape(-1, 3); L = np.fromfile(os.path.join(SRC, 'teren/fire_lungimi.bin'), '<u2').astype(int)
    st = np.concatenate(([0], np.cumsum(L)))
    P = up(P); d = np.hypot(P[:, 0], P[:, 1]); keep = [i for i in range(len(L)) if d[st[i]] < r]
    cu = bpy.data.curves.new('Fire electrice', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.009; cu.bevel_resolution = 1; cu.use_fill_caps = False
    for i in keep:
        s = cu.splines.new('POLY'); s.points.add(L[i] - 1)
        s.points.foreach_set('co', np.concatenate((P[st[i]:st[i + 1]], np.ones((L[i], 1))), 1).astype('f4').reshape(-1))
    cu.materials.append(material('Cablu aerian') if 'Cablu aerian' in LOOK else material('Cablu'))
    put('Fire electrice', cu, col); say('fire', len(keep))


def terrain(col, k, r=NEAR_GROUND):
    b = MAN['teren']['bucati'][k]; g = Glb(b['fisier']); m = None; n = 0
    for i in g.j['scenes'][0]['nodes']:
        nd = g.nodes[i]
        if close(g, i, r) == REST:
            continue
        m = m or ground_material('Teren %d m' % b['pas'], b['orto'], b['splat'], b['jumatate'])
        put(nd['name'], mesh(nd['name'], [(p[0], p[1], None, p[3], m) for p in g.prims(nd['mesh'])], bend=0.3), col, loc(nd['translation'])); n += 1
    say('teren', b['pas'], 'm', n)


def backdrop(col, r=NEAR_GROUND, step=50, half=8000):
    """the hills beyond the street's own ground, coarse: only to be seen from there (the whole map has them in full)"""
    n = 2 * half // step + 1; H = np.full((n, n), np.nan); have = np.zeros((n - 1, n - 1), bool)
    for k in (0, 1):
        g = Glb(MAN['teren']['bucati'][k]['fisier'])
        for i in g.j['scenes'][0]['nodes']:
            nd = g.nodes[i]; t = nd['translation']
            for p, *_ in g.prims(nd['mesh']):
                x, z = np.rint(p[:, 0] + t[0]).astype(int), np.rint(p[:, 2] + t[2]).astype(int); q = (x % step == 0) & (z % step == 0)
                H[(z[q] + half) // step, (x[q] + half) // step] = p[q, 1]
                if k == 0 and close(g, i, r):
                    a = (np.array([z.min(), z.max(), x.min(), x.max()]) + half) // step; have[a[0]:a[1], a[2]:a[3]] = True
    j, i = np.nonzero(~have & np.isfinite(H[:-1, :-1] + H[1:, :-1] + H[:-1, 1:] + H[1:, 1:])); used = np.zeros((n, n), bool)
    for a, b in ((0, 0), (0, 1), (1, 0), (1, 1)):
        used[j + a, i + b] = True
    idx = np.cumsum(used.reshape(-1)).reshape(n, n) - 1; zz, xx = np.nonzero(used); P = np.stack((xx * step - half, H[zz, xx] - 0.5, zz * step - half), 1).astype('f4')
    gz, gx = np.gradient(np.where(np.isfinite(H), H, 0), step); N = np.stack((-gx[zz, xx], np.ones(len(xx)), -gz[zz, xx]), 1); N /= np.linalg.norm(N, axis=1)[:, None]
    a, b, c, d = idx[j, i], idx[j + 1, i], idx[j + 1, i + 1], idx[j, i + 1]; I = np.stack((a, b, c, a, c, d), 1).reshape(-1)
    t = MAN['teren']['bucati'][1]; m = ground_material('Teren departe', t['orto'], t['splat'], t['jumatate'])
    put('Dealurile din jur (fundal)', mesh('Dealurile din jur (fundal)', [(P, N, None, I, m)], bend=0.3), col); say('fundal', len(j))


# ------------------------------------------------------------------------------------------- the show room: a scene with one of each model
_hall = {}


def hall(kind=None):
    sc = bpy.data.scenes.get('Modele')
    if sc is None:
        sc = bpy.data.scenes.new('Modele')
    if kind is None:
        return sc
    c = bpy.data.collections.get('Modele: ' + kind)
    if c is None:
        c = bpy.data.collections.new('Modele: ' + kind); sc.collection.children.link(c)
    return c


ROWS = {'Fapturi': 8, 'Masini': 0, 'Plante': -9, 'Stalpi': -18, 'Iarba': -24, 'Copaci': 16}


def stand(o, kind, gap, label):
    """the next place in its kind's row (rows of 20), its name on the ground before it"""
    k = _hall.get(kind, 0); _hall[kind] = k + 1
    row, i = divmod(k, 20); d = {'Copaci': 14, 'Masini': 8}.get(kind, 5)
    o.location = (i * gap, ROWS[kind] + (row * d if kind == 'Copaci' else -row * d), 0)
    f = bpy.data.curves.new(label, 'FONT'); f.body = label; f.size = 0.42; f.align_x = 'CENTER'
    t = put('Nume ' + label, f, hall('Etichete')); t.location = (o.location.x, o.location.y - (3 if kind in ('Copaci', 'Masini') else 1.4), 0.02)


def show(e, kind, gap):
    o = put(e['nume'], model_mesh(e), hall(kind)); o.asset_mark(); stand(o, kind, gap, e['nume'])
    return o


def beings():
    """the people and the dogs: in the game they walk about, so here they wait by the models"""
    for e in MAN['modele']:
        if e['fel'] == 'fapturi':
            g = Glb(e['fisier']); i = g.j['scenes'][0]['nodes'][0]
            c = bpy.data.collections.new('Model ' + e['nume']); hall('Fapturi').children.link(c); c.asset_mark()
            stand(tree(g, i, c, Vector((0, 0, 0)))[0], 'Fapturi', 3, e['nume'])


README = """POIANA CAMPINA IN BLENDER

%s

UNDE SUNT LUCRURILE
- Sus, langa numele scenei: scena "%s" (locul adevarat) si scena "Modele" (cate unul din fiecare: masini, copaci, plante, stalpi; de acolo se copiaza).
- In Outliner, colectiile poarta numele locurilor. Clic pe patratelul unei colectii: o ascunzi.
- Numerele stau pe metri adevarati: 1 unitate = 1 m. Originea e strada din fata casei (nr. 123H); +X spre NV, -Y spre NE, de-a lungul Strazii Garii (spre Prahova).

CUM LUCREZI
- Tab pe un obiect: ii modelezi varfurile. Fetele sunt patrulatere acolo unde se putea.
- Obiectele cu acelasi mesh (stalpi, copaci, masini) se schimba toate odata. Vrei doar unul altfel: Object > Relations > Make Single User > Object & Data.
- Culoarea unei masini: Object Properties > Viewport Display > Color.
- Copacii de departe sunt puncte cu un modifier Geometry Nodes ("Imprastie copaci"). "Cati se vad in viewport" arata doar o parte cat lucrezi; la randare apar toti. In harta intreaga apar doar cei pana la 1500 m de camera (0 = toti; cere o placa video buna).
- Interiorul masinilor de departe e intr-o colectie ascunsa in viewport; la randare se vede.

VEDERI SI RANDARE
- Camerele "Poza 1..." stau unde s-au facut pozele. Alege una si apasa Ctrl + Numpad 0.
- Z > Rendered (EEVEE) sau Render Properties > Cycles pentru lumina adevarata.
- Soarele e cel din joc: 26 septembrie, ora %s.
- Noapte: %s

SPRE UNREAL
- File > Export > glTF 2.0 (.glb), cu "Selected Objects"; in Unreal: trage fisierul in Content Browser.

DREPTURI
- Relieful (FABDEM) si culoarea solului (Sentinel-2 cloudless) sunt CC BY-NC-SA: fara uz comercial, cu mentionarea surselor. Harta: (c) contribuitorii OpenStreetMap.
"""


def readme():
    h = MAN['soare']['ora']; what = ('Harta intreaga, 16 x 16 km. Strada vine legata din Poiana-Strada.blend: tine cele doua fisiere in acelasi folder; strada se modifica in fisierul ei.'
                                     if REST else 'Strada Garii, casa nr. 123H si tot ce e pana la ~800 m in jur. Restul hartii: Poiana-Harta.blend.')
    t = bpy.data.texts.new('CITESTE-MA'); t.write(README % (what, bpy.context.scene.name, '%d:%02d' % (int(h), round(h % 1 * 60)), 'in Poiana-Strada.blend, scena "Strada Garii noaptea": aceleasi obiecte, cu felinarele aprinse si luna.')); t.cursor_set(0)


def hall_done():
    sc = hall(); sc.world = bpy.context.scene.world; sc['zi'] = 1.0; c = hall('Etichete'); o = bpy.data.objects.get('Soare')
    if o:
        c.objects.link(o)
    n = max(_hall.values() or [0]); me = bpy.data.meshes.new('Podea'); me.from_pydata([(-30, -60, -0.01), (250, -60, -0.01), (250, 90, -0.01), (-30, 90, -0.01)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new('Podea'); m.diffuse_color = (0.35, 0.35, 0.36, 1); m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.35, 0.35, 0.36, 1); me.materials.append(m); put('Podea', me, c)
    cam = bpy.data.cameras.new('Camera modele'); cam.lens = 28; cam.clip_end = 2000; k = put('Camera modele', cam, c); k.location = (30, -42, 16); k.rotation_euler = (Vector((60, 10, 3)) - k.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = k
    for a in ('view_transform', 'look', 'exposure'):
        setattr(sc.view_settings, a, getattr(bpy.context.scene.view_settings, a))
    sc.render.engine = 'BLENDER_EEVEE'
    say('expozitia', dict(_hall))


def lamps(col, r=R):
    """the bunker's lamps"""
    for l in MAN.get('lumini', []):
        if (math.hypot(l['p'][0], l['p'][2]) < r) == REST:
            continue
        d = bpy.data.lights.new(l['nume'], 'POINT'); d.energy = 4 * math.pi * l['tarie'] * INDOORS; d.color = l['culoare']; d.shadow_soft_size = 0.12
        put(l['nume'], d, coll('Luminile buncarului', col), loc(l['p']))


def night():
    """the same street at night, as a scene of its own (they share every object): the street lamps lit, the moon, a longer exposure"""
    one = bpy.context.scene; sc = bpy.data.scenes.new('Strada Garii noaptea'); sc['zi'] = 0.0; sc.camera = one.camera
    for c in one.collection.children:
        if c.name != 'Lumina':
            sc.collection.children.link(c)
    c = bpy.data.collections.new('Felinare si luna'); c.color_tag = 'COLOR_07'; sc.collection.children.link(c)
    e = MAN['lampi']; P = up(np.fromfile(os.path.join(SRC, e['fisier']), '<f4').reshape(-1, 3)); P = P[np.hypot(P[:, 0], P[:, 1]) < R]
    d = bpy.data.lights.new('Felinar', 'SPOT'); d.energy = LAMP; d.color = e['culoare']; d.spot_size = math.radians(150); d.spot_blend = 0.5; d.shadow_soft_size = 0.12
    for q in P:
        put('Felinar .', d, c, Vector(q) - Vector((0, 0, 0.08)))
    l = bpy.data.lights.new('Luna', 'SUN'); l.energy = MOON; l.angle = math.radians(0.53); l.color = (0.62, 0.75, 1)
    put('Luna', l, c, Vector((0, 0, 60))).rotation_euler = Vector((-0.35, 0.55, -0.6)).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('Noapte'); sc.world = w; t = w.node_tree; t.nodes.clear(); N = Nodes(t)
    out, bg = N.add('ShaderNodeOutputWorld', 2), N.add('ShaderNodeBackground', 1); bg.inputs[0].default_value = (0.23, 0.4, 1, 1); bg.inputs[1].default_value = NIGHT_SKY
    N.link(bg.outputs[0], out.inputs[0])
    settings(sc, NIGHT); say('noaptea', len(P), 'felinare')


def cameras(col):
    sc = bpy.context.scene
    for k, v in enumerate(MAN['camere']):
        c = bpy.data.cameras.new(v['nume']); c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.lens = 12 / math.tan(math.radians(v['fov']) / 2); c.clip_start, c.clip_end = 0.05, 120000
        o = put(v['nume'], c, col, loc(v['p'])); o.rotation_euler = loc(v['spre']).to_track_quat('-Z', 'Y').to_euler(); o.scale = (0.5,) * 3
        if k == 0:
            sc.camera = o


def sky(col):
    s = MAN['soare']; d = loc(s['spre_soare']).normalized(); w = bpy.data.worlds.new('Cer'); bpy.context.scene.world = w
    t = w.node_tree; t.nodes.clear(); N = Nodes(t)
    out, bg, sk = N.add('ShaderNodeOutputWorld', 2), N.add('ShaderNodeBackground', 1), N.add('ShaderNodeTexSky', 0)
    sk.sky_type = 'MULTIPLE_SCATTERING'; sk.sun_disc = False; sk.sun_elevation = math.asin(d.z); sk.sun_rotation = math.atan2(d.x, d.y); sk.altitude = 420; sk.air_density = 1; sk.aerosol_density = 1.2
    bg.inputs[1].default_value = SKY
    N.link(sk.outputs[0], bg.inputs[0]); N.link(bg.outputs[0], out.inputs[0])
    l = bpy.data.lights.new('Soare', 'SUN'); l.energy = SUN; l.angle = math.radians(0.53); l.color = (1, 0.945, 0.87)
    o = put('Soare', l, col, Vector((0, 0, 60))); o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()


SKY, SUN, EXPOSURE = 0.15, 6.0, 0.65
NIGHT_SKY, MOON, LAMP, NIGHT = 0.0012, 0.004, 140, 4.0         # (the sky, the moon, a lamp's watts, the exposure of the night's scene)
INDOORS = 1.6                                                # (the bunker's lamps against that exposure)


def squeeze(path, level=19, size=8 << 20):
    """the same .blend packed harder (zstd in the seekable frames Blender itself writes): about a quarter smaller"""
    try:
        import zstandard as z
    except ImportError:
        return say('fara zstandard: ramane compresia Blender')
    from concurrent.futures import ThreadPoolExecutor
    raw = z.ZstdDecompressor().stream_reader(open(path, 'rb').read(), read_across_frames=True).read()
    parts = [raw[i:i + size] for i in range(0, len(raw), size)]
    with ThreadPoolExecutor(os.cpu_count()) as ex:
        done = list(ex.map(lambda b: z.ZstdCompressor(level=level).compress(b), parts))
    table = b''.join(struct.pack('<II', len(a), len(b)) for a, b in zip(done, parts))
    with open(path, 'wb') as f:
        f.writelines(done)
        f.write(struct.pack('<II', 0x184D2A5E, len(table) + 9) + table + struct.pack('<IBI', len(parts), 0, 0x8F92EAB1))


def settings(sc, exposure):
    sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = exposure
    sc.unit_settings.system = 'METRIC'
    try:
        sc.render.engine = 'BLENDER_EEVEE'
        sc.eevee.use_raytracing = True; sc.eevee.taa_render_samples = 64; sc.eevee.taa_samples = 8
    except Exception as e:
        say('eevee', e)
    c = getattr(sc, 'cycles', None)
    if c:
        c.samples = 128; c.use_denoising = True; c.preview_samples = 32
        # what is out of the picture and over 150 m away is not loaded: the whole map then fits an ordinary PC
        sc.render.use_simplify = True; c.use_camera_cull = c.use_distance_cull = True; c.camera_cull_margin, c.distance_cull_margin = 0.1, 150


def finish():
    sc = bpy.context.scene; sc['zi'] = 1.0; settings(sc, EXPOSURE)
    if hasattr(sc, 'cycles'):
        for o in bpy.data.objects:
            if o.type in ('MESH', 'CURVE') and not o.library:
                o.cycles.use_camera_cull = o.cycles.use_distance_cull = True
    if not REST:
        night()
    # what opens first: the street seen from the first photo, in Material Preview
    for scr in bpy.data.screens:
        for ar in scr.areas:
            for sp in ar.spaces:
                if sp.type == 'VIEW_3D':
                    sp.clip_start, sp.clip_end = 0.1, 60000; sp.shading.type = 'SOLID'; sp.shading.color_type = 'TEXTURE'; sp.shading.show_cavity = True; sp.lens = 28
                    if sp.region_3d:
                        sp.region_3d.view_perspective = 'CAMERA'
                        v = MAN['camere'][0]; sp.region_3d.view_location = loc(v['p']) + loc(v['spre']) * 6; sp.region_3d.view_distance = 6; sp.region_3d.view_rotation = loc(v['spre']).to_track_quat('-Z', 'Y')
    beings(); hall_done(); readme()
    bad = 0
    for me in bpy.data.meshes:
        bad += me.validate(verbose=False)
    STAT['fixed'] = int(bad)
    for im in bpy.data.images:
        if im.source == 'FILE' and im.users:
            im.pack()
            im.filepath = '//texturi/' + os.path.basename(im.filepath); im.filepath_raw = im.filepath
    bpy.data.orphans_purge(do_recursive=True)
    say(STAT, 'obiecte', len(bpy.data.objects), 'materiale', len(bpy.data.materials), 'texturi', len(bpy.data.images))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT), compress=True, relative_remap=False)
    squeeze(OUT)
    say('scris', OUT, round(os.path.getsize(OUT) / 1e6, 1), 'MB')


def strada():
    """the street and what is round it"""
    scene_file('scena/casa.glb', coll('Casa 123H', color='COLOR_01'))
    scene_file('scena/strada.glb', coll('Strada Garii', color='COLOR_02'))
    scene_file('scena/garduri_strada.glb', coll('Garduri si porti', color='COLOR_02'))
    el = coll('Stalpi si cabluri', color='COLOR_03'); scene_file('scena/cabluri_strada.glb', el); props(('stalpi',), el); wires(el, R)
    scene_file('scena/case.glb', coll('Case vecine', color='COLOR_01'))
    scene_file('scena/locuri.glb', coll('Locuri', color='COLOR_05'), NEAR_PLACES)
    scene_file('scena/alte.glb', coll('Alte lucruri', color='COLOR_05'), NEAR_PLACES)
    scene_file('scena/drumuri.glb', coll('Drumuri', color='COLOR_02'))
    scene_file('scena/cale_ferata.glb', coll('Cale ferata', color='COLOR_02'))
    scene_file('scena/garduri.glb', coll('Garduri pe harta', color='COLOR_02'))
    cars(coll('Masini', color='COLOR_06'))
    v = coll('Copaci si plante', color='COLOR_04'); props(('plante', 'iarba'), v); trees(v, solid=160, seen=0.08)
    terrain(coll('Teren', color='COLOR_04'), 0); scene_file('teren/apa.glb', coll('Apa', color='COLOR_05'), NEAR_GROUND)
    f = coll('Fundal (dealuri, orizont)', color='COLOR_08'); backdrop(f); scene_file('teren/zare.glb', f, 1e9)


def harta(near):
    """the rest of the 16 x 16 km; the street comes linked from its own file, beside this one"""
    scene_file('scena/case_departe.glb', coll('Case departe', color='COLOR_01'), -1)
    scene_file('scena/case.glb', coll('Case (langa locurile pozelor)', color='COLOR_01'))
    scene_file('scena/locuri.glb', coll('Locuri de pe harta', color='COLOR_05'), NEAR_PLACES)
    scene_file('scena/alte.glb', coll('Alte lucruri de pe harta', color='COLOR_05'), NEAR_PLACES)
    scene_file('scena/drumuri.glb', coll('Drumurile hartii', color='COLOR_02'))
    scene_file('scena/cale_ferata.glb', coll('Calea ferata pe harta', color='COLOR_02'))
    scene_file('scena/garduri.glb', coll('Gardurile hartii', color='COLOR_02'))
    el = coll('Stalpi si fire pe harta', color='COLOR_03'); props(('stalpi',), el, solid=0); scene_file('teren/fire.glb', el)
    cars(coll('Masini pe harta', color='COLOR_06'))
    trees(coll('Paduri si copaci pe harta', color='COLOR_04'), seen=0.03, far=1500)
    g = coll('Terenul hartii', color='COLOR_04'); terrain(g, 0); terrain(g, 1); scene_file('teren/apa.glb', coll('Apele hartii', color='COLOR_05'), NEAR_GROUND)
    path = os.path.abspath(near)
    with bpy.data.libraries.load(path, link=True, relative=False) as (src, dst):
        dst.collections = [c for c in src.collections if c in STREET]
    top = coll('STRADA (din Poiana-Strada.blend)', color='COLOR_07')
    for c in dst.collections:
        top.children.link(c)
    with bpy.data.libraries.load(path, link=True, relative=False) as (src, dst):
        dst.objects = [o for o in src.objects if o.startswith(('Relief', 'Orizont'))]
    z = coll('Zare', color='COLOR_08')
    for o in dst.objects:
        z.objects.link(o)
    for l in bpy.data.libraries:
        l.filepath = '//' + os.path.basename(path)


STREET = ('Casa 123H', 'Strada Garii', 'Garduri si porti', 'Stalpi si cabluri', 'Case vecine', 'Locuri', 'Alte lucruri', 'Drumuri', 'Cale ferata', 'Garduri pe harta', 'Masini', 'Copaci si plante', 'Teren', 'Apa')

if __name__ == '__main__':
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    bpy.context.scene.name = 'Strada Garii' if not REST else 'Poiana Campina'
    if REST:
        harta(sys.argv[-1])
    else:
        strada()
    cameras(coll('Camere (locurile pozelor)', color='COLOR_07')); sky(coll('Lumina', color='COLOR_07')); lamps(coll('Lumini', color='COLOR_07'))
    finish()
