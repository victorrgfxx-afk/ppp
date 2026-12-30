#!/usr/bin/env python3
"""(V137) The ready-to-open Unreal Engine 5 project, made from the game's 3D export (tools/export-3d.mjs).

    python3 tools/unreal/pachet.py <the poiana-3d folder> <the project folder to write>      (needs numpy and Pillow)

Everything that can be worked out beforehand is worked out here, where it can be tested: names Unreal takes as they are, places
and rotations in Unreal's own axes, one mesh for things that look the same, glass split from the rest (Nanite draws only what is
opaque or cut out), pictures with power-of-two sides (Unreal makes no mipmaps for the others), the look of every material as plain
numbers. What is left for the script inside Unreal (unreal/Content/Python/poiana_import.py) is to import files and to place things.

glTF (x, y, z) in m -> Unreal (x, z, y) x 100 in cm: +X = the game's +x (north-west), +Y = the game's +z (north-east, along
Strada Garii), Z up, left-handed. A rotation (x, y, z, w) -> (-x, -z, -y, w). The same rule Unreal's own glTF importer has.
"""
import hashlib, json, math, os, re, shutil, struct, sys, unicodedata
from collections import defaultdict
import numpy as np
from PIL import Image

SRC, OUT = (os.path.abspath(p) for p in sys.argv[1:3])
TEMPLATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'unreal')
NEAR, NEAR_GROUND = 1000.0, 1500.0        # m around the house: the part that is imported first
TREES, TREES_PLACE = 2000.0, 500.0        # trees that come from the start: around the house, around every place with photos
MAX_PIECES, MAX_BYTES = 600, 60e6         # in one .glb: small enough to stop and go on between two of them
LOGS = 'Dealul Crucii - trunchiuri si bolovani'      # 1,780 logs and boulders: joined in heaps, square by square
LOGS_CELL = 25.0
GLOW = 3.0                                # the game's sun is ~3.3, Unreal's 10 lux: what shines by itself grows as much
MAN = json.load(open(os.path.join(SRC, 'manifest.json'), encoding='utf-8'))
Q = json.load(open(os.path.join(SRC, 'materials.json'), encoding='utf-8'))
LOOK = {m['name']: m for m in Q['materiale']}
PICT = {t['file']: t for t in Q['texturi']}
STAT = defaultdict(int)


# ---------------------------------------------------------------------------------------------------- names
def plain(s, most=48):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    s = re.sub(r'(?<![0-9A-Za-z])-(?=\d)', 'm', s)             # a tile's "-4" stays another name than "4"
    return re.sub(r'[^0-9A-Za-z]+', '_', s).strip('_')[:most].rstrip('_')


class Names:
    """names no other asset has, not even by capitals (Windows) or by what stands between letters ("1_12" and "11_2": poiana_import.key)"""
    def __init__(self):
        self.used = set()

    def new(self, prefix, s):
        b = n = prefix + (plain(s) or 'x')
        i = 2
        while self.key(n) in self.used:
            n = '%s_%s' % (b, i if i < 27 else 'x%d' % i)
            i += 1
        self.used.add(self.key(n))
        return n

    @staticmethod
    def key(n):
        return re.sub('[^0-9a-z]+', '', n.lower())


NAMES = Names()


# ---------------------------------------------------------------------------------------------------- axes
def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return (aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz)


def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def rotator(q):
    """a glTF rotation as Unreal's roll, pitch, yaw in degrees (FQuat::Rotator, UnrealMath.cpp)"""
    n = math.sqrt(sum(v * v for v in q)) or 1
    X, Y, Z, W = -q[0] / n, -q[2] / n, -q[1] / n, q[3] / n
    s = Z * X - W * Y
    yaw = math.degrees(math.atan2(2 * (W * Z + X * Y), 1 - 2 * (Y * Y + Z * Z)))
    if abs(s) > 0.4999995:
        pitch = math.copysign(90, s)
        roll = (yaw if s > 0 else -yaw) - 2 * math.degrees(math.atan2(X, W))
        roll = (roll + 180) % 360 - 180
    else:
        pitch = math.degrees(math.asin(max(-1, min(1, 2 * s))))
        roll = math.degrees(math.atan2(-2 * (W * X + Y * Z), 1 - 2 * (X * X + Y * Y)))
    return roll, pitch, yaw


def rotator_matrix(roll, pitch, yaw):
    """FRotationMatrix: its rows are the turned X, Y and Z axes"""
    sr, cr, sp, cp, sy, cy = (f(math.radians(a)) for a in (roll, pitch, yaw) for f in (math.sin, math.cos))
    return np.array([[cp * cy, cp * sy, sp], [sr * sp * cy - cr * sy, sr * sp * sy + cr * cy, -sr * cp], [-(cr * sp * cy + sr * sy), cy * sr - cr * sp * sy, cr * cp]])


SWAP = np.array([[1, 0, 0], [0, 0, 1], [0, 1, 0]], float)


class Pose:
    """a place: moved, turned, scaled (glTF axes, m)"""
    def __init__(self, t=(0, 0, 0), q=(0, 0, 0, 1), s=(1, 1, 1)):
        self.t, self.q, self.s = np.array(t, float), tuple(q), np.array(s, float)

    @staticmethod
    def of(n):
        return Pose(n.get('translation', (0, 0, 0)), n.get('rotation', (0, 0, 0, 1)), n.get('scale', (1, 1, 1)))

    def __mul__(self, c):
        assert np.ptp(self.s) < 1e-6 or abs(abs(c.q[3]) - 1) < 1e-6, 'a stretched parent of a turned part'
        return Pose(self.at(c.t), qmul(self.q, c.q), self.s * c.s)

    def at(self, p):
        return self.t + (np.asarray(p, float) * self.s) @ qmat(self.q).T

    def ue(self):
        """location, roll pitch yaw, scale, as Unreal wants them"""
        r = rotator(self.q)
        M = SWAP @ qmat(self.q) @ SWAP                          # the same turn seen in Unreal's axes (columns: the turned axes)
        assert np.abs(rotator_matrix(*r).T - M).max() < 2e-4, (self.q, r)
        l = [round(self.t[0] * 100, 2), round(self.t[2] * 100, 2), round(self.t[1] * 100, 2), *(round(v, 4) + 0.0 for v in r)]
        s = [round(float(self.s[i]), 5) for i in (0, 2, 1)]
        return l if s == [1, 1, 1] else l + s

    def json(self, name, mesh=None):
        n = {'name': name}
        if mesh is not None:
            n['mesh'] = mesh
        if np.abs(self.t).max() > 0:
            n['translation'] = [float(v) for v in self.t]
        if abs(self.q[3]) < 1 - 1e-12:
            n['rotation'] = [float(v) for v in self.q]
        if np.abs(self.s - 1).max() > 1e-9:
            n['scale'] = [float(v) for v in self.s]
        return n


def box_ue(lo, hi):
    return [[round(float(b[i]) * 100, 1) for i in (0, 2, 1)] for b in (lo, hi)]


# ---------------------------------------------------------------------------------------------------- .glb files
class Glb:
    DT = {5123: '<u2', 5125: '<u4', 5126: '<f4', 5121: 'u1'}
    W = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

    def __init__(self, path):
        raw = open(os.path.join(SRC, path), 'rb').read()
        n = struct.unpack_from('<I', raw, 12)[0]
        self.j, self.raw, self.base = json.loads(raw[20:20 + n]), raw, 28 + n
        self.nodes = self.j['nodes']
        self.parent = {c: i for i, x in enumerate(self.nodes) for c in x.get('children', ())}
        for m in self.j.get('materials', ()):
            GLTF_MAT.setdefault(m['name'], (m, self.j))

    def acc(self, i):
        a = self.j['accessors'][i]
        v, w = self.j['bufferViews'][a['bufferView']], self.W[a['type']]
        x = np.frombuffer(self.raw, self.DT[a['componentType']], a['count'] * w, self.base + v.get('byteOffset', 0))
        return x.reshape(-1, w) if w > 1 else x

    def shape(self, mi):
        """the parts of a mesh, one for each material: places, normals, picture places (or None), triangles, material"""
        out = []
        for p in self.j['meshes'][mi]['primitives']:
            a = p['attributes']
            out.append((self.acc(a['POSITION']), self.acc(a['NORMAL']), self.acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else None,
                        self.acc(p['indices']).astype('<u4'), self.j['materials'][p['material']]['name']))
        return out

    def pose(self, i):
        p = Pose.of(self.nodes[i])
        while i in self.parent:
            i = self.parent[i]
            p = Pose.of(self.nodes[i]) * p
        return p


GLTF_MAT = {}                                                    # a material's name -> how the export wrote it, and in which file
EXT = {'KHR_materials_clearcoat', 'KHR_materials_ior', 'KHR_materials_emissive_strength'}


class Writer:
    """a .glb with meshes named as the assets and nodes at their true places (so that File > Import Into Level works too)"""
    def __init__(self, path):
        self.path, self.bin, self.n = path, [], 0
        self.j = dict(asset=dict(version='2.0', generator='Poiana Campina: tools/unreal/pachet.py', copyright=RIGHTS), scene=0, scenes=[{'nodes': []}],
                      nodes=[], meshes=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=w, wrapT=w) for w in (10497, 33071)], accessors=[], bufferViews=[])
        self.mats, self.pics, self.seen, self.ext = {}, {}, {}, set()

    def view(self, a, kind, target, **more):
        b = a.tobytes()
        self.j['bufferViews'].append(dict(buffer=0, byteOffset=self.n, byteLength=len(b), target=target))
        self.bin.append(b + b'\0' * (-len(b) % 4))
        self.n += len(self.bin[-1])
        self.j['accessors'].append(dict(bufferView=len(self.j['bufferViews']) - 1, componentType={'<f4': 5126, '<u2': 5123, '<u4': 5125}[a.dtype.str], count=len(a), type=kind, **more))
        return len(self.j['accessors']) - 1

    def picture(self, ref, src, kind):
        t = src['textures'][ref['index']]
        name, clamp = PICTURES['texturi/' + os.path.basename(src['images'][t['source']]['uri']), kind]['n'], src['samplers'][t['sampler']]['wrapS'] == 33071
        if (name, clamp) not in self.pics:
            uri = '../texturi/' + PICTURE_FILE[name]
            k = next((i for i, im in enumerate(self.j['images']) if im['uri'] == uri), None)
            if k is None:
                k = len(self.j['images'])
                self.j['images'].append(dict(name=name, uri=uri))
            self.pics[(name, clamp)] = len(self.j['textures'])
            self.j['textures'].append(dict(sampler=int(clamp), source=k))
        return {**ref, 'index': self.pics[(name, clamp)]}

    def material(self, old):
        if old not in self.mats:
            src, j = GLTF_MAT[old]
            m = json.loads(json.dumps(src))
            m.pop('extras', None)
            m['name'] = material(old)
            for d in (m, m.get('pbrMetallicRoughness', {})):
                for k in [k for k in d if k.endswith('Texture')]:
                    d[k] = self.picture(d[k], j, {'normalTexture': 'normal', 'metallicRoughnessTexture': 'data'}.get(k, 'color'))
            self.ext |= set(m.get('extensions', ()))
            assert set(m.get('extensions', ())) <= EXT, m
            self.mats[old] = len(self.j['materials'])
            self.j['materials'].append(m)
        return self.mats[old]

    def mesh(self, name, shape):
        if name in self.seen:
            return self.seen[name]
        prims = []
        for p, n, u, i, mat in shape:
            a = dict(POSITION=self.view(p.astype('<f4'), 'VEC3', 34962, min=[float(v) for v in p.min(0)], max=[float(v) for v in p.max(0)]), NORMAL=self.view(n.astype('<f4'), 'VEC3', 34962))
            if u is not None:
                a['TEXCOORD_0'] = self.view(u.astype('<f4'), 'VEC2', 34962)
            prims.append(dict(attributes=a, indices=self.view(i.astype('<u2' if len(p) < 65535 else '<u4'), 'SCALAR', 34963), material=self.material(mat)))
        self.seen[name] = len(self.j['meshes'])
        self.j['meshes'].append(dict(name=name, primitives=prims))
        return self.seen[name]

    def node(self, name, pose, mesh):
        self.j['scenes'][0]['nodes'].append(len(self.j['nodes']))
        self.j['nodes'].append(pose.json(name, mesh))

    def save(self):
        j = {k: v for k, v in self.j.items() if v not in ([], {})}
        if not j.get('textures'):
            j.pop('samplers', None)
        if self.ext:
            j['extensionsUsed'] = sorted(self.ext)
        j['buffers'] = [dict(byteLength=self.n)]
        t = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode()
        t += b' ' * (-len(t) % 4)
        os.makedirs(os.path.dirname(os.path.join(OUT, self.path)), exist_ok=True)
        with open(os.path.join(OUT, self.path), 'wb') as f:
            f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(t) + 8 + self.n) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', self.n, b'BIN\0'))
            for b in self.bin:
                f.write(b)


RIGHTS = 'Harta: (c) OpenStreetMap contributors (ODbL). Relief: FABDEM; culoarea solului: Sentinel-2 cloudless, EOX (CC BY-NC-SA 4.0): fara uz comercial'

# ---------------------------------------------------------------------------------------------------- pictures
PICTURES, PICTURE_FILE = {}, {}                                  # (a picture of the export, what it is used as) -> its asset; an asset -> its file
USED_AS = dict(base='color', normal='normal', orm='data', emissive='color')


def two(n):
    """the power of two nearest to a side, rather up than down"""
    return 2 ** max(2, math.ceil(math.log2(n) - 0.2))


def usual(k):
    """the average colour of one of the ground's pictures, worked out as the game does it (src/geo/geotex.js, avgColor)"""
    a = np.asarray(Image.open(os.path.join(SRC, MAN['teren']['amestec'][k])).convert('RGB').resize((32, 32), Image.Resampling.BOX), 'f8')
    return [round(float(v), 5) for v in (a.reshape(-1, 3).mean(0) / 255) ** 2.2]


def pictures():
    os.makedirs(os.path.join(OUT, 'Sursa', 'texturi'), exist_ok=True)
    clamp = {}
    for m in LOOK.values():
        for k, f in m['maps'].items():
            if f:
                clamp[f, USED_AS[k]] = clamp.get((f, USED_AS[k]), True) and bool(m['clamp'])
    mix = MAN['teren']['amestec']
    for k, kind in (('grass', 'color'), ('soil', 'color'), ('gravel', 'color'), ('grassN', 'normal')):
        clamp[mix[k], kind] = False
    for t in MAN['teren']['bucati']:
        clamp[t['orto'], 'color'] = clamp[t['splat'], 'data'] = True
    # (a picture used as a colour here and as numbers there is two assets: Unreal keeps the two kinds in different ways)
    for f, k in sorted(clamp, key=lambda q: (q[0], q[1] != PICT.get(q[0], {}).get('kind'))):
        e = os.path.splitext(f)[1].lower()
        name = NAMES.new('T_', os.path.splitext(os.path.basename(f))[0] + ('' if PICT.get(f, {}).get('kind', k) == k else '_date'))
        PICTURES[f, k] = dict(n=name, f=name + e, fel={'color': 'culoare', 'normal': 'relief', 'data': 'date'}[k], margine=clamp[f, k])
        PICTURE_FILE[name] = name + e
        im = Image.open(os.path.join(SRC, f))
        w, h = im.size
        size, to = (two(w), two(h)), os.path.join(OUT, 'Sursa', 'texturi', name + e)
        if size == (w, h) and im.mode in ('RGB', 'RGBA'):
            shutil.copyfile(os.path.join(SRC, f), to)
        else:
            im = im.convert('RGBA' if 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
            im = im.resize(size, Image.Resampling.LANCZOS if im.mode == 'RGB' else Image.Resampling.BICUBIC)
            im.save(to, **(dict(quality=93, subsampling=0) if e == '.jpg' else dict(optimize=True)))
            STAT['pictures with new sides'] += 1
        PICTURES[f, k]['alfa'] = 'A' in im.getbands()
    # what a material shows when it has no picture of its own
    for name, colour, k in (('T_Alb', (255, 255, 255), 'culoare'), ('T_Fara_relief', (128, 128, 255), 'relief'), ('T_Alb_date', (255, 255, 255), 'date')):
        Image.new('RGB', (16, 16), colour).save(os.path.join(OUT, 'Sursa', 'texturi', name + '.png'))
        PICTURES[name] = dict(n=name, f=name + '.png', fel=k, margine=False, alfa=False)
        NAMES.used.add(NAMES.key(name))


# ---------------------------------------------------------------------------------------------------- materials
MATERIALS, MATERIAL = [], {}


def look(r, colour=None, metal=None, rough=None):
    """a material as numbers for one of the parents poiana_import.py builds (def parinti)"""
    maps = {k: v for k, v in r['maps'].items() if v}
    c = [round(min(1, max(0, v)), 4) for v in (colour or r['color'])]
    v, s, t = {'Culoare': c}, {}, {}
    pic = lambda k: PICTURES[maps[k], USED_AS[k]]['n']
    if maps.get('base'):
        t['Imagine'] = pic('base')
    if r['kind'] == 'unlit':
        return dict(p='M_Poiana_Lumina', v={'Culoare': [round(x * GLOW, 3) for x in c]}, s=s, t=t)
    if maps.get('normal'):
        t['Relief'] = pic('normal')
        if abs(r['bump'] - 1) > 0.01:
            s['PutereRelief'] = round(r['bump'], 3)
    if maps.get('orm'):
        t['ORM'] = pic('orm')
        if r['mask']:
            s['DoarPeretii'] = 1.0                             # a facade's colour is only its walls': the blue channel says where
    s['Rugozitate'] = round(r['rough'] if rough is None else rough, 3)
    m = r['metal'] if metal is None else metal
    if m > 0.01:
        s['Metal'] = round(m, 3)
    e = max(r['emissive'])
    if e > 0.002:
        # (the light the game adds in the deep shade under the porch or in a car's lenses is not needed: Lumen has it)
        fill = maps['emissive'] == maps.get('base') and max(c) > 0.02 if maps.get('emissive') else e < 0.3
        if not fill:
            v['Lumina'] = [round(x * GLOW, 3) for x in r['emissive']]
            if maps.get('emissive'):
                t['ImagineLumina'] = pic('emissive')
    side = '_2F' if r['two'] else ''
    if r['kind'] == 'water':
        return dict(p='M_Poiana_Apa', v={'Culoare': [0.035, 0.05, 0.04]}, s={'Rugozitate': 0.06, 'PutereRelief': 0.35}, t=t)
    if r['kind'] == 'glass':
        s['Opacitate'] = round(r['opacity'], 3)
        return dict(p='M_Poiana_Sticla' + side, v=v, s=s, t=t)
    if r['alpha'] == 'BLEND':
        s['Opacitate'] = round(r['opacity'], 3)
        return dict(p='M_Poiana_Transparent', v=v, s=s, t=t)
    if r['alpha'] == 'MASK':
        s['Prag'] = r['cutoff']
        return dict(p='M_Poiana_Frunze' if r['kind'] == 'leaf' else 'M_Poiana_Decupat' + side, v=v, s=s, t=t)
    if r['coat'] > 0.01:
        s['Lac'], s['LacRugozitate'] = round(min(1, r['coat']), 3), round(max(0.02, r['coatRough']), 3)
        return dict(p='M_Poiana_Vopsea' + side, v=v, s=s, t=t)
    return dict(p='M_Poiana' + side, v=v, s=s, t=t)


def material(old):
    """the asset a material of the export becomes"""
    if old not in MATERIAL:
        r = LOOK.get(old)
        MATERIAL[old] = NAMES.new('MI_', old)
        if r is not None:
            MATERIALS.append(dict(n=MATERIAL[old], e=old, **look(r)))
    return MATERIAL[old]


def see_through(old):
    r = LOOK.get(old)
    return r is not None and r['alpha'] == 'BLEND' and r['kind'] != 'water'


# ---------------------------------------------------------------------------------------------------- pieces and where they stand
FILES, ACTORS = [], defaultdict(list)
SHAPES = {}                                                     # the same shape and the same materials: one asset


def bounds(shape):
    return np.min([p[0].min(0) for p in shape], 0), np.max([p[0].max(0) for p in shape], 0)


def far_pivot(shape):
    """where the pivot should be, when it lies away from the thing itself: the middle of its foot"""
    lo, hi = bounds(shape)
    d = np.linalg.norm(np.maximum(np.maximum(lo, -hi), 0))
    return np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) if d > max(0.5, 0.5 * np.linalg.norm(hi - lo)) else None


class Group:
    """the pieces of one kind, written in one or more .glb files: first those near the house"""
    def __init__(self, key, content, collide=True):
        self.key, self.content, self.pieces = key, content, {}
        thin = key in ('cabluri_strada', 'fire', 'iarba', 'plante', 'copaci', 'zare')
        self.thin, self.flags = thin, dict(solid=int(collide), nanite=int(key != 'zare'), frunze=int(key in ('iarba', 'plante', 'copaci')))

    def add(self, label, shape, pose, folder, near=NEAR, parent=None, swap=None, pivot=True, dist=None, show=None):
        """one object; gives back its number in ACTORS, for its children. label: what its mesh is named after; show: its name in the Outliner"""
        lo, hi = bounds(shape)
        corners = np.array([pose.at([(lo, hi)[i >> k & 1][k] for k in range(3)]) for i in range(8)])
        a, b = corners.min(0), corners.max(0)
        ring = 0 if (math.hypot(max(a[0], -b[0], 0), max(a[2], -b[2], 0)) if dist is None else dist) < near else 1
        key = hashlib.md5()
        for p, n, u, i, mat in shape:
            key.update(np.rint(p * 250).astype('<i4').tobytes() + i.tobytes() + (b'' if u is None else np.rint(u * 500).astype('<i4').tobytes()) + mat.encode())
        key = (self.key, key.digest())
        if key not in SHAPES:
            c = far_pivot(shape) if pivot else None
            if c is not None:
                shape = [(p.astype('f8') - c, n, u, i, m) for p, n, u, i, m in shape]
                STAT['pivots brought to the foot'] += 1
            clear = [p for p in shape if see_through(p[4])]
            parts = [('', [p for p in shape if not see_through(p[4])], True), ('_sticla', clear, False)] if clear else [('', shape, True)]
            names = []
            base = label
            for suffix, sh, solid in parts:
                if sh:
                    n = NAMES.new('SM_', base + suffix)
                    names.append(n)
                    self.pieces[n] = dict(shape=sh, solid=solid, ring=9, places=[])
            SHAPES[key] = (names, np.zeros(3) if c is None else c)
        else:
            STAT['shapes used again'] += 1
        names, c = SHAPES[key]
        pose = Pose(pose.at(c), pose.q, pose.s)
        first = None
        for n in names:
            p = self.pieces[n]
            p['ring'] = min(p['ring'], ring)
            p['places'].append(pose)
            x = dict(a=n, e=(show or label) + (' (sticlă)' if n.endswith('_sticla') and first is not None else ''), d=folder, l=pose.ue())
            if (parent if first is None else first) is not None:
                x['p'] = parent if first is None else first
            if swap:
                on = {material(q[4]) for q in p['shape']}
                x['m'] = {k: v for k, v in swap.items() if k in on} or None
                if x['m'] is None:
                    del x['m']
            ACTORS[(self.key, ring)].append(x)
            if first is None:
                first = x['i'] = len(ACTORS[(self.key, ring)]) - 1
        return first

    def write(self, folder):
        for ring in (0, 1):
            left = [(n, p) for n, p in self.pieces.items() if p['ring'] == ring]
            k = 0
            while left:
                k += 1
                w, size, rows = Writer('Sursa/%s/%s%s_%d.glb' % (folder, self.key, '' if ring == 0 else '_rest', k)), 0, []
                while left and len(rows) < MAX_PIECES and size < MAX_BYTES:
                    n, p = left.pop(0)
                    mi = w.mesh(n, p['shape'])
                    for i, pose in enumerate(p['places']):
                        w.node(n if i == 0 else '%s_%d' % (n, i + 1), pose, mi)
                    size = w.n
                    lo, hi = bounds(p['shape'])
                    tri = sum(len(q[3]) // 3 for q in p['shape'])
                    # d: how fine a distance field Unreal makes of it, for Lumen (r.DistanceFields.DefaultVoxelDensity is 0.2 cells per cm)
                    field = 0 if self.thin or not p['solid'] else round(min(1.0, 96 / (0.2 * 100 * float((hi - lo).max()))), 4)
                    rows.append(dict(n=n, m=[material(q[4]) for q in p['shape']], c=box_ue(lo, hi), t=tri, d=field, **({} if p['solid'] else {'sticla': 1})))
                    if len(p['places']) == 1:
                        rows[-1]['b'] = p['places'][0].ue()         # (should an importer bake the place in, it is told by the box)
                    STAT['pieces'] += 1
                    STAT['triangles'] += tri
                w.save()
                FILES.append(dict(f=w.path[6:], dosar=self.content, inel=ring, **self.flags, octeti=os.path.getsize(os.path.join(OUT, w.path)), mat=[MATERIAL[m] for m in w.mats], piese=rows))


def folder_of(grup, n):
    """the folder in Unreal's Outliner"""
    x = n.get('extras', {})
    tag, name = x.get('eticheta', n['name']), n['name']
    ascii_ = lambda s: re.sub(r'[/\\]', ' ', unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()).strip()
    if grup == 'Locuri':
        return 'Locuri/' + ascii_(x.get('loc') or name)
    if grup == 'Case':
        m = re.match(r'^(?:Casa|Magazie|Garaj|Hala|Magazin)\s+((?:Strada|Aleea|Calea|Drumul|Intrarea|Bulevardul)\b.*?)(?:\s+\d+\w*)?$', ascii_(tag))
        return 'Case/' + (m.group(1) if m else 'Altele')
    if grup == 'Drumuri':
        return 'Drumuri' + ('/Taluzuri' if tag.startswith('Taluz') else '/Fara nume' if tag.startswith('Drumuri fara') else '')
    if grup == 'Cale ferata':
        return 'Cale ferata' + ('/Vagoane' if tag.startswith('Vagon') else '')
    if grup == 'Alte lucruri':
        return re.split(r' - |(?: model)?(?: \d+)?(?: model)?$', ascii_(name))[0] or name
    return ascii_(grup)


def scenes():
    for s in MAN['scena']:
        key = os.path.splitext(os.path.basename(s['fisier']))[0]
        g, G = Glb(s['fisier']), Group(key, 'Piese/' + plain(s['grup']), collide='abluri' not in s['grup'])
        heaps, number = defaultdict(list), {}
        order = sorted((i for i, n in enumerate(g.nodes) if 'mesh' in n), key=lambda i: (i in g.parent and 'mesh' in g.nodes[g.parent[i]]))
        for i in order:
            n = g.nodes[i]
            pose, shape = g.pose(i), g.shape(n['mesh'])
            if n.get('extras', {}).get('loc') == LOGS:
                c = pose.at(np.mean(bounds(shape), 0))
                heaps[(math.floor(c[0] / LOGS_CELL), math.floor(c[2] / LOGS_CELL))].append((pose, shape))
                continue
            up = g.parent.get(i)
            r = G.add(n['name'], shape, pose, folder_of(s['grup'], n), parent=number.get(up), show=n.get('extras', {}).get('eticheta'))
            number[i] = r
        for k, (cell, list_) in enumerate(sorted(heaps.items())):
            by = defaultdict(list)
            for pose, shape in list_:
                R = qmat(pose.q)
                for p, nn, u, i, m in shape:
                    by[m].append((pose.at(p.astype('f8')), nn @ R.T, np.zeros((len(p), 2), '<f4') if u is None else u, i))
            joined = []
            for m, l in by.items():
                off = np.cumsum([0] + [len(x[0]) for x in l])
                joined.append((np.concatenate([x[0] for x in l]), np.concatenate([x[1] for x in l]).astype('<f4'), np.concatenate([x[2] for x in l]), np.concatenate([x[3] + o for x, o in zip(l, off)]).astype('<u4'), m))
            STAT['logs and boulders joined'] += len(list_)
            G.add('Dealul Crucii - trunchiuri si bolovani %d' % (k + 1), joined, Pose(), 'Locuri/' + LOGS)
        G.write('scena')


def ground():
    for t in MAN['teren']['bucati']:
        key = os.path.splitext(os.path.basename(t['fisier']))[0]
        g, G = Glb(t['fisier']), Group(key, 'Teren', collide=True)
        old = {m['name'] for m in g.j['materials']}
        assert len(old) == 1 and not old & set(LOOK), old
        name = material(old.pop())
        mix = MAN['teren']['amestec']
        pic = lambda f, kind='color': PICTURES[f, kind]['n']
        MATERIALS.append(dict(n=name, e='Pamantul, pas %d m' % t['pas'], p='M_Poiana_Teren', v={}, s=dict(Jumatate=t['jumatate'] * 100.0, Repetare=mix['repetare_m'] * 100.0),
                              t=dict(Satelit=pic(t['orto']), Amestec=pic(t['splat'], 'data'), Iarba=pic(mix['grass']), Pamant=pic(mix['soil']), Pietris=pic(mix['gravel']), IarbaRelief=pic(mix['grassN'], 'normal'))))
        for i, n in enumerate(g.nodes):
            if 'mesh' in n:
                G.add(n['name'], g.shape(n['mesh']), g.pose(i), 'Teren', near=NEAR_GROUND)
        G.write('teren')
    for k, folder in (('apa', 'Apa'), ('zare', 'Zarea'), ('fire', 'Cabluri')):
        g, G = Glb(MAN[k]['fisier']), Group(k, 'Teren', collide=False)
        for i, n in enumerate(g.nodes):
            if 'mesh' in n:
                G.add(n['name'], g.shape(n['mesh']), g.pose(i), folder, near=NEAR if k != 'zare' else 0)
        G.write('teren')


# ---------------------------------------------------------------------------------------------------- models: many of the same
INST = []
BEINGS = [(3.05, -6.6, -0.5), (3.3, -7.7, 0.5), (3.1, -9.4, 0.1)]                    # x, z, turn: the pavement goes from 2.7 to 3.7


def models():
    groups = {}
    for e in MAN['modele']:
        k = e['fel']
        G = groups.setdefault(k, Group(k, 'Modele/' + k.capitalize(), collide=k in ('stalpi', 'fapturi')))
        g = Glb(e['fisier'])
        if k == 'fapturi':
            # two dogs and a passer-by, on the pavement before the house; legs, arms, heads and tails tied to their body
            x, z, turn = BEINGS[len([a for a in ACTORS[(k, 0)] if 'p' not in a])]
            root, done = Pose((x, 0.16, z), (0, math.sin(turn / 2), 0, math.cos(turn / 2))), {}

            def above(i):
                while i in g.parent:
                    i = g.parent[i]
                    yield i
            for i in sorted((i for i, n in enumerate(g.nodes) if 'mesh' in n), key=lambda i: len(list(above(i)))):
                done[i] = G.add(g.nodes[i]['name'], g.shape(g.nodes[i]['mesh']), root * g.pose(i), 'Oameni si caini/' + e['nume'], parent=next((done[j] for j in above(i) if j in done), None),
                                pivot=False, dist=0)
            continue
        have = [i for i, n in enumerate(g.nodes) if 'mesh' in n]
        assert len(have) == 1, e
        shape, p = g.shape(g.nodes[have[0]]['mesh']), g.pose(have[0])
        assert np.abs(p.t).max() < 1e-6 and abs(abs(p.q[3]) - 1) < 1e-6 and np.abs(p.s - 1).max() < 1e-6, e['nume']
        assert not any(see_through(q[4]) for q in shape), e['nume']
        name = NAMES.new('SM_', e['nume'])
        G.pieces[name] = dict(shape=shape, solid=True, ring=0, places=[Pose()])
        x = dict(a=name, n='FT_' + name[3:], e=e['nume'], fel=k, f='instante/%s.bin' % name[3:])
        if 'copaci' in e:
            raw, d = np.fromfile(os.path.join(SRC, MAN['copaci']['fisier']), 'u1').reshape(-1, 8), []
            for _, i, j, a, n in e['copaci']:
                b = raw[a:a + n]
                w = b[:, :6].copy().view('<u2').astype('f8')
                d.append(np.stack(((i + w[:, 0] / 65535) * 1000, w[:, 1] * 0.02 - 200, (j + w[:, 2] / 65535) * 1000, b[:, 6] / 255 * 360, b[:, 7] * 2 / 255), 1))
            d = np.concatenate(d)
            r = np.hypot(d[:, 0], d[:, 2])
            at = np.min([np.hypot(d[:, 0] - a, d[:, 2] - b) for a, b in MAN['miez']['locuri']], 0)
            ring = np.where(r < NEAR, 0, np.where((r < TREES) | (at < TREES_PLACE), 1, 2))
            o = np.argsort(ring, kind='stable')
            d, ring = d[o], ring[o]
            # location in cm; a turn about +y seen from above goes the other way round in Unreal's left-handed axes
            out = np.zeros(len(d), np.dtype([('p', '<i4', 3), ('yaw', '<u2'), ('s', '<u2')]))
            out['p'] = np.rint(d[:, [0, 2, 1]] * 100)
            out['yaw'] = np.rint(((-d[:, 3]) % 360) / 360 * 65536).astype('i8') % 65536
            out['s'] = np.rint(d[:, 4] * 1000)
            x['mic'] = 1
        else:
            a = np.fromfile(os.path.join(SRC, e['instante']['fisier']), '<f4').reshape(-1, 10).astype('f8')
            r = np.hypot(a[:, 0], a[:, 2])
            ring = np.where(r < NEAR_GROUND, 0, 1)
            o = np.argsort(ring, kind='stable')
            a, ring = a[o], ring[o]
            out = np.array([[v[0] * 100, v[2] * 100, v[1] * 100, *rotator(v[3:7]), v[7], v[9], v[8]] for v in a], '<f4')
        x['inele'] = [int((ring == k).sum()) for k in range(3)]
        os.makedirs(os.path.join(OUT, 'Sursa', 'instante'), exist_ok=True)
        out.tofile(os.path.join(OUT, 'Sursa', x['f']))
        INST.append(x)
        STAT['instances'] += len(out)
    for k, G in groups.items():
        G.write('modele')
    # cars: the body, with its wheels, steering wheel and inside tied to it; every one with its own paint
    G, paints = Group('masini', 'Modele/Masini'), {}
    for e in MAN['masini']:
        g = Glb(e['fisier'])
        own = [i for i, n in enumerate(g.nodes) if 'mesh' in n]
        own.sort(key=lambda i: 'Caroserie' not in g.nodes[i]['name'])
        for k, p in enumerate(e['locuri']):
            swap, base = {}, LOOK.get(e['vopsea'])
            if base:
                key = (e['vopsea'], tuple(round(c, 3) for c in p['culoare']), round(p['metal'], 2), round(p['rugozitate'], 2))
                if key not in paints:
                    paints[key] = NAMES.new('MI_', 'Vopsea %s %d' % (e['nume'], 1 + sum(q[0] == e['vopsea'] for q in paints)))
                    MATERIALS.append(dict(n=paints[key], e='Vopseaua masinii ' + p['nume'], **look(base, p['culoare'], p['metal'], p['rugozitate'])))
                swap = {material(e['vopsea']): paints[key]}
            car = '%s %d' % (p['nume'], k + 1) if len(e['locuri']) > 1 else p['nume']
            root, body, d = Pose(p['p'], p['q']), None, math.hypot(p['p'][0], p['p'][2])
            for i in own:
                part = g.nodes[i]['name'].split(' - ')[-1]
                label = e['nume'] + ' - ' + part if k == 0 else g.nodes[i]['name']
                r = G.add(label, g.shape(g.nodes[i]['mesh']), root * g.pose(i), 'Masini/' + car, parent=body, swap=swap, pivot=False, dist=d)
                body = r if body is None else body
            for ring in (0, 1):
                for a in ACTORS[('masini', ring)]:
                    if a['d'] == 'Masini/' + car and not a['e'].startswith(car):
                        a['e'] = car + ' - ' + a['e'].split(' - ')[-1]
    G.write('modele')
    for ring in (0, 1):
        for a in ACTORS[('masini', ring)]:
            a.pop('i', None)


# ---------------------------------------------------------------------------------------------------- light, cameras
def ue_point(p, up=0):
    return [round(p[0] * 100, 1), round(p[2] * 100, 1), round((p[1] + up) * 100, 1)]


def looks_at(d):
    """roll, pitch, yaw of something that looks (or shines) along d"""
    n = math.sqrt(sum(v * v for v in d))
    return [0, round(math.degrees(math.asin(d[1] / n)), 3), round(math.degrees(math.atan2(d[2], d[0])), 3)]


def rest():
    L = np.fromfile(os.path.join(SRC, MAN['lampi']['fisier']), '<f4').reshape(-1, 3)
    L = L[np.argsort(np.hypot(L[:, 0], L[:, 2]))]
    L = L[np.hypot(L[:, 0], L[:, 2]) < NEAR]
    s = MAN['start']
    return dict(
        camere=[dict(e=c['nume'], l=ue_point(c['p']), r=looks_at(c['spre']), focal=round(10.125 / math.tan(math.radians(c['fov']) / 2), 2)) for c in MAN['camere']],
        lumini=[dict(e=l['nume'], l=ue_point(l['p']), culoare=l['culoare'], candele=round(l['tarie'] * GLOW, 2)) for l in MAN['lumini']],
        felinare=[dict(e='Felinar %d' % (i + 1), l=ue_point([float(v) for v in p], -0.08)) for i, p in enumerate(L)],
        felinar=dict(culoare=MAN['lampi']['culoare'], candele=round(MAN['lampi']['tarie'] * GLOW)),
        becuri=MATERIAL.get('Sticla de lampa'),
        soare=dict(r=looks_at([-v for v in MAN['soare']['spre_soare']]), ora=MAN['soare']['ora'], data=MAN['soare']['data']),
        start=dict(l=ue_point(s['p'], 1.0), r=looks_at([-math.sin(s['yaw']), 0, -math.cos(s['yaw'])])),
        landscape=MAN['teren']['landscape'])


# ---------------------------------------------------------------------------------------------------- the project
def main():
    if os.path.isdir(OUT) and os.listdir(OUT) and not os.path.exists(os.path.join(OUT, 'Sursa')):
        sys.exit('%s is not empty and is not a project made here' % OUT)
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(TEMPLATE, OUT, ignore=shutil.ignore_patterns('__pycache__', '*.pyc'))
    for system in ('Mac', 'Linux'):
        shutil.copytree(os.path.join(OUT, 'Saved', 'Config', 'WindowsEditor'), os.path.join(OUT, 'Saved', 'Config', system + 'Editor'))
    pictures()
    scenes()
    ground()
    models()
    used = {m for f in FILES for p in f['piese'] for m in p['m']} | {m for l in ACTORS.values() for a in l for m in a.get('m', {}).values()}
    unused = [m['n'] for m in MATERIALS if m['n'] not in used]
    data = dict(format='poiana-unreal/1', nota='cm, grade, axele Unreal: +X spre NV, +Y spre NE de-a lungul Strazii Garii, +Z sus. Facut de tools/unreal/pachet.py',
                sistem=MAN['sistem'], origine=MAN['origine'], licente=MAN['licente'], raza_aproape_m=NEAR, pamant=['teren_5m', 'teren_10m', 'zare'],
                pamant_medii={'iarba': usual('grass'), 'pamant': usual('soil'), 'pietris': usual('gravel')}, pamant_toamna=0.5,
                texturi=sorted(({k: v for k, v in p.items()} for p in PICTURES.values()), key=lambda p: p['n']),
                materiale=[m for m in MATERIALS if m['n'] in used],
                fisiere=FILES, instante=INST, **rest())
    order = [g for g in ('casa', 'strada', 'garduri_strada', 'cabluri_strada', 'teren_5m', 'masini', 'fapturi', 'garduri', 'case', 'drumuri', 'locuri', 'alte', 'apa', 'cale_ferata', 'fire', 'case_departe', 'teren_10m', 'zare')]
    assert {k for k, _ in ACTORS} <= set(order), {k for k, _ in ACTORS} - set(order)
    data['actori'] = [dict(grup=g, inel=r, lista=ACTORS[(g, r)]) for r in (0, 1) for g in order if ACTORS.get((g, r))]
    for l in ACTORS.values():
        for i, a in enumerate(l):
            assert a.pop('i', i) == i and a.get('p', -1) < i
    order = ['stalpi', 'copaci', 'plante', 'iarba'] + order
    FILES.sort(key=lambda f: (f['inel'], order.index(re.sub(r'(_rest)?_\d+\.glb$', '', os.path.basename(f['f'])))))
    data['amprenta'] = hashlib.md5(json.dumps(data, sort_keys=True).encode()).hexdigest()[:12]
    with open(os.path.join(OUT, 'Sursa', 'poiana.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    land = os.path.join(SRC, data['landscape']['fisier'])
    shutil.copyfile(land, os.path.join(OUT, 'Sursa', 'teren', os.path.basename(land)))
    n = {r: sum(len(a['lista']) for a in data['actori'] if a['inel'] == r) for r in (0, 1)}
    print('materials %d (%d not used left out), pictures %d, files %d, actors %d near + %d, trees %s' % (len(data['materiale']), len(unused), len(data['texturi']), len(FILES), n[0], n[1],
          [sum(i['inele'][k] for i in INST if i['fel'] == 'copaci') for k in range(3)]))
    print(dict(STAT))
    print('cameras %d, street lamps %d' % (len(data['camere']), len(data['felinare'])))


main()
