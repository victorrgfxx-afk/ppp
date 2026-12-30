"""(V137) Poiana Campina brought into Unreal Engine 5 (5.4 to 5.9), from the folder "Sursa" of this project.

It starts by itself (init_unreal.py) and it is in the menu "Poiana" of the editor. From the Python console, or for an AI at work in the editor:

    import poiana_import
    poiana_import.importa('aproape')     # 1 km around the house, on the whole ground with its horizon
    poiana_import.importa('tot')         # the whole map, 16 x 16 km
    poiana_import.importa('copaci')      # the rest of the trees, over a million in all
    poiana_import.noapte(); poiana_import.zi()
    poiana_import.raport()               # what came in and what is missing: Saved/Poiana/raport.txt

What has to be worked out (places in Unreal's axes, names, materials as numbers) is already worked out in Sursa/poiana.json by
tools/unreal/pachet.py of the game. Here files are imported, materials are built, things are placed. The work is a list of steps;
what is done is written in Saved/Poiana/stare.json, so that after a stop it goes on from there. All that it says is also in
Saved/Poiana/jurnal.txt. An engine version without one of the settings used here only gets a line in the report.
"""
import array
import json
import os
import re
import struct
import time
import traceback

import unreal

PROJECT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SOURCE, WORK = os.path.join(PROJECT, 'Sursa'), os.path.join(PROJECT, 'Saved', 'Poiana')
JOURNAL, STATE, REPORT = (os.path.join(WORK, n) for n in ('jurnal.txt', 'stare.json', 'raport.txt'))
GAME = '/Game/Poiana'
LEVEL = GAME + '/Harta/Poiana_Campina'
PICTURES, MATERIALS, PARENTS, PLANTS = GAME + '/Texturi', GAME + '/Materiale', GAME + '/Materiale/Baza', GAME + '/Vegetatie'
LIGHT_MAPS = ('Entry', 'Untitled', 'OpenWorld', 'Basic', 'Template_Default')     # an empty map that may be left for ours
SUN, MOON, NIGHT = 10.0, 1.5, 2.5                                               # lux: Unreal's own default sun, a film's moon; EV100: the eye opens no wider
WHOLE = 1.0                                                                     # how much of a solid thing's triangles collision sees


class Late:
    """a part of the editor, asked for when it is first used: this file is read while the editor is still starting"""
    def __init__(self, find):
        self._find, self._it = find, None

    def __getattr__(self, name):
        if self._it is None:
            self._it = self._find()
        return getattr(self._it, name)


MEL = unreal.MaterialEditingLibrary
AT = Late(unreal.AssetToolsHelpers.get_asset_tools)
EAS, ACT, LES, UES, SMS = (Late(lambda n=n: unreal.get_editor_subsystem(getattr(unreal, n))) for n in (
    'EditorAssetSubsystem', 'EditorActorSubsystem', 'LevelEditorSubsystem', 'UnrealEditorSubsystem', 'StaticMeshEditorSubsystem'))


class Stopped(Exception):
    """Cancel was pressed"""


# ---------------------------------------------------------------------------------------------------- words and memory
MISSING = {}                                                    # settings this version of the engine does not have


def say(text, bad=0):
    (unreal.log, unreal.log_warning, unreal.log_error)[bad]('Poiana: ' + text)
    try:
        os.makedirs(WORK, exist_ok=True)
        with open(JOURNAL, 'a', encoding='utf-8') as f:
            f.write(time.strftime('%Y-%m-%d %H:%M:%S  ') + ('', 'ATENȚIE  ', 'EROARE  ')[bad] + text + '\n')
    except OSError:
        pass


def put(ob, **props):
    """sets what this version of the engine has; remembers what it does not"""
    for k, v in props.items():
        try:
            if v is None:
                raise AttributeError('valoarea nu există în această versiune')
            if isinstance(v, (bool, int, float, str, unreal.EnumBase)) and ob.get_editor_property(k) == v:
                continue                                         # (every change makes a picture or a shape be built again)
            ob.set_editor_property(k, v)
        except Exception as e:                                   # (unreal raises plain Exception for an unknown property)
            what = '%s.%s' % (type(ob).__name__, k)
            if what not in MISSING:
                MISSING[what] = str(e).split('\n')[0][:160]


def get(ob, name, other=None):
    try:
        return ob.get_editor_property(name)
    except Exception:
        return other


def enum(kind, value):
    return getattr(getattr(unreal, kind, None), value, None)


def key(s):
    """a name with nothing but letters and numbers: whatever an importer does to a name, this stays"""
    return re.sub('[^0-9a-z]+', '', str(s).lower())


DATA = None


def data():
    global DATA
    if DATA is None:
        with open(os.path.join(SOURCE, 'poiana.json'), encoding='utf-8') as f:
            DATA = json.load(f)
    return DATA


def state():
    try:
        with open(STATE, encoding='utf-8') as f:
            s = json.load(f)
        if s.get('amprenta') == data()['amprenta']:
            return s
        say('Folderul „Sursa” e altul decât data trecută: iau totul de la capăt.', 1)
    except (OSError, ValueError):
        pass
    return dict(amprenta=data()['amprenta'], gata=[], copt=[], probleme={})


def wrong(s, text):
    """something to look at, for the report; kept with the step at work, so that doing it again starts with a clean page"""
    s['probleme'].setdefault(s.get('inceput') or '-', []).append(text)


def remember(s):
    os.makedirs(WORK, exist_ok=True)
    with open(STATE + '.nou', 'w', encoding='utf-8') as f:
        json.dump(s, f, ensure_ascii=False, indent=1)
    os.replace(STATE + '.nou', STATE)


class Progress:
    """one window with a bar for one step; Cancel stops between two things, never in the middle of one"""
    def __init__(self, title, n):
        self.task, self.wait, self.last = unreal.ScopedSlowTask(max(1, n), title), 0, 0.0

    def __enter__(self):
        self.task.__enter__()
        self.task.make_dialog(True)
        return self

    def __exit__(self, *a):
        return self.task.__exit__(*a)

    def step(self, text='', n=1):
        self.wait += n
        if time.time() - self.last > 0.15:                       # (redrawing the window for each of 8,000 things would take minutes)
            if self.task.should_cancel():
                raise Stopped()
            self.task.enter_progress_frame(self.wait, text)
            self.wait, self.last = 0, time.time()


def save_folder(path):
    if EAS.does_directory_exist(path):
        EAS.save_directory(path, True, True)
    unreal.SystemLibrary.collect_garbage()


def asset(path):
    return EAS.load_asset(path) if EAS.does_asset_exist(path) else None


def assets_in(folder):
    """every asset under a folder: its bare name -> its path"""
    if not EAS.does_directory_exist(folder):
        return {}
    return {key(p.split('/')[-1].split('.')[0]): p for p in EAS.list_assets(folder, True, False)}


# ---------------------------------------------------------------------------------------------------- pictures
def import_pictures(s):
    T, A, G = unreal.TextureCompressionSettings, unreal.TextureAddress, unreal.TextureGroup
    rows, done, fresh = data()['texturi'], s.setdefault('imagini', []), []
    with Progress('Poiana: imaginile (%d)' % len(rows), 2 * len(rows)) as bar:
        for k in range(0, len(rows), 20):
            part, tasks = rows[k:k + 20], []
            for t in part:
                if t['n'] not in done or not EAS.does_asset_exist('%s/%s' % (PICTURES, t['n'])):
                    q = unreal.AssetImportTask()
                    put(q, filename=os.path.join(SOURCE, 'texturi', t['f']), destination_path=PICTURES, destination_name=t['n'], automated=True, replace_existing=True, save=False)
                    tasks.append(q)
            bar.step(part[0]['n'], len(part))
            if tasks:
                AT.import_asset_tasks(tasks)
            for t in part:
                bar.step(t['n'])
                a = asset('%s/%s' % (PICTURES, t['n']))
                if a is None:
                    wrong(s, 'imagine neimportată: ' + t['f'])
                    say('Imaginea %s nu a intrat.' % t['f'], 1)
                    continue
                kind = t['fel']
                put(a, srgb=kind == 'culoare', compression_settings={'culoare': T.TC_DEFAULT, 'relief': T.TC_NORMALMAP, 'date': T.TC_MASKS}[kind],
                    address_x=A.TA_CLAMP if t['margine'] else A.TA_WRAP, address_y=A.TA_CLAMP if t['margine'] else A.TA_WRAP, virtual_texture_streaming=False)
                if kind == 'relief':
                    # glTF's green points up, Unreal's down
                    put(a, flip_green_channel=True, lod_group=G.TEXTUREGROUP_WORLD_NORMAL_MAP)
                elif t['alfa']:
                    # (leaves would thin out in the distance: the small mipmaps keep as much leaf as the big ones)
                    put(a, do_scale_mips_for_alpha_coverage=True, alpha_coverage_thresholds=unreal.Vector4(0, 0, 0, 0.5))
            fresh += [t['n'] for t in part if t['n'] not in done]
            if len(fresh) >= 100 or k + 20 >= len(rows):
                save_folder(PICTURES)
                done += fresh                                      # (only what is saved counts as done)
                fresh = []
                remember(s)


# ---------------------------------------------------------------------------------------------------- materials
class Graph:
    """a material built node by node"""
    def __init__(self, name, **props):
        self.name = name
        if EAS.does_asset_exist('%s/%s' % (PARENTS, name)):       # (left half built by a stop)
            EAS.delete_asset('%s/%s' % (PARENTS, name))
        self.m = AT.create_asset(name, PARENTS, unreal.Material, unreal.MaterialFactoryNew())
        put(self.m, used_with_instanced_static_meshes=True, used_with_nanite=True, **props)
        self.rows = {}

    def node(self, kind, col=-4, **props):
        y = self.rows.get(col, 0)
        self.rows[col] = y + (280 if 'Texture' in kind else 170)
        e = MEL.create_material_expression(self.m, getattr(unreal, 'MaterialExpression' + kind), col * 260, y - 500)
        for k, v in props.items():
            e.set_editor_property(k, v)
        return e

    def link(self, a, b, pin=''):
        """a: a node, or (a node, the name of one of its outputs)"""
        a, out = a if isinstance(a, tuple) else (a, '')
        if not MEL.connect_material_expressions(a, out, b, pin):
            raise RuntimeError('%s: nu se leagă %s.%s de %s.%s' % (self.name, type(a).__name__, out, type(b).__name__, pin))
        return b

    def number(self, name, v, col=-6):
        return self.node('ScalarParameter', col, parameter_name=name, default_value=v)

    def colour(self, name, v, col=-6):
        return self.node('VectorParameter', col, parameter_name=name, default_value=unreal.LinearColor(v[0], v[1], v[2], 1.0))

    def const(self, v, col=-4):
        if isinstance(v, tuple):
            return self.node('Constant3Vector', col, constant=unreal.LinearColor(v[0], v[1], v[2], 0.0))
        return self.node('Constant', col, r=v)

    def picture(self, name, kind, uv=None, col=-6):
        first, sampler = {'culoare': ('T_Alb', 'SAMPLERTYPE_COLOR'), 'relief': ('T_Fara_relief', 'SAMPLERTYPE_NORMAL'), 'date': ('T_Alb_date', 'SAMPLERTYPE_MASKS')}[kind]
        e = self.node('TextureSampleParameter2D', col, parameter_name=name, texture=asset('%s/%s' % (PICTURES, first)), sampler_type=enum('MaterialSamplerType', sampler))
        if uv is not None:
            self.link(uv, e, 'UVs')
        return e

    def two(self, kind, a, b, col=-3):
        e = self.node(kind, col)
        self.link(a, e, 'A')
        return self.link(b, e, 'B')

    def mix(self, a, b, f, col=-3):
        return self.link(f, self.two('LinearInterpolate', a, b, col), 'Alpha')

    def out(self, a, prop):
        """to one of the material's own pins; False where this version does not let Python reach it"""
        p = enum('MaterialProperty', prop)
        if p is None:
            MISSING['MaterialProperty.' + prop] = 'pinul nu se poate lega din Python în această versiune'
            return False
        a, o = a if isinstance(a, tuple) else (a, '')
        if not MEL.connect_material_property(a, o, p):
            raise RuntimeError('%s: nu se leagă %s' % (self.name, prop))
        return True

    def done(self):
        try:
            MEL.layout_material_expressions(self.m)
        except Exception:
            pass
        MEL.recompile_material(self.m)
        return self.m


def surface(name, kind, two=False):
    """the parent of nearly everything: picture x colour, relief, roughness and metal, light of its own"""
    props = dict(two_sided=two)
    if kind in ('decupat', 'frunze'):
        props['blend_mode'] = unreal.BlendMode.BLEND_MASKED
    if kind in ('transparent', 'sticla'):
        props['blend_mode'] = unreal.BlendMode.BLEND_TRANSLUCENT
        props['translucency_lighting_mode'] = enum('TranslucencyLightingMode', 'TLM_SURFACE_PER_PIXEL_LIGHTING')
    if kind == 'vopsea':
        props['shading_model'] = unreal.MaterialShadingModel.MSM_CLEAR_COAT
    if kind == 'frunze':
        props['shading_model'] = unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE
    g = Graph(name, **props)
    base, orm = g.picture('Imagine', 'culoare'), g.picture('ORM', 'date')
    one = g.const(1.0)
    # the colour; on a facade only on its walls (the blue channel of ORM says where they are)
    where = g.mix(one, (orm, 'B'), g.number('DoarPeretii', 0.0), -4)
    col = g.two('Multiply', (base, 'RGB'), g.mix(g.const((1.0, 1.0, 1.0)), g.colour('Culoare', (1, 1, 1)), where, -3), -2)
    if kind == 'frunze':
        # no two trees quite the same; a leaf lets some of the light through
        col = g.two('Multiply', col, g.mix(g.const(0.86), g.const(1.12), g.node('PerInstanceRandom', -5), -3), -2)
        g.out(g.two('Multiply', col, g.const((0.55, 0.6, 0.3)), -1), 'MP_SUBSURFACE_COLOR')
        g.out(g.const(0.25), 'MP_SPECULAR')
    g.out(col, 'MP_BASE_COLOR')
    g.out(g.two('Multiply', (orm, 'G'), g.number('Rugozitate', 0.8), -2), 'MP_ROUGHNESS')
    g.out(g.two('Multiply', (orm, 'B'), g.number('Metal', 0.0), -2), 'MP_METALLIC')
    if kind != 'sticla':
        g.out(g.mix(g.const((0.0, 0.0, 1.0)), (g.picture('Relief', 'relief'), 'RGB'), g.number('PutereRelief', 1.0), -2), 'MP_NORMAL')
    g.out(g.two('Multiply', g.colour('Lumina', (0, 0, 0)), (g.picture('ImagineLumina', 'culoare'), 'RGB'), -2), 'MP_EMISSIVE_COLOR')
    if kind in ('decupat', 'frunze'):
        # each picture is cut at its own height (Prag); Unreal cuts all at 0.3333
        g.out(g.two('Add', g.two('Subtract', (base, 'A'), g.number('Prag', 0.45), -3), g.const(0.3333), -2), 'MP_OPACITY_MASK')
    if kind == 'transparent':
        g.out(g.two('Multiply', (base, 'A'), g.number('Opacitate', 1.0), -2), 'MP_OPACITY')
    if kind == 'sticla':
        # clear by its opacity, but it mirrors more and more along the pane
        g.out(g.link(g.two('Add', g.number('Opacitate', 0.4), g.two('Multiply', g.node('Fresnel', -4), g.const(0.6), -3), -2), g.node('Saturate', -1)), 'MP_OPACITY')
    if kind == 'vopsea':
        # (the pins of the lacquer can be reached from Python only since 5.9; before that they keep Unreal's own values: 1 and 0.1)
        if enum('MaterialProperty', 'MP_CUSTOM_DATA0') is not None:
            g.out(g.number('Lac', 1.0), 'MP_CUSTOM_DATA0')
            g.out(g.number('LacRugozitate', 0.05), 'MP_CUSTOM_DATA1')
        else:
            MISSING['MaterialProperty.MP_CUSTOM_DATA0'] = 'lacul mașinilor rămâne la valorile implicite ale Unreal'
    return g.done()


GROUND = """// Poiana Campina, the ground as the game draws it (src/geo/terrain.js): grass, soil and gravel close by, the satellite's colour far away
// pWhat: how much forest (r), farmland (g), gravel (b). pDepth: how far it is from the eye, cm. pHere: the place, cm. pAutumn: 0 summer, 0.5 mid October
const float3 avgGrass = float3(@iarba), avgSoil = float3(@pamant), avgStone = float3(@pietris);
float wf = pWhat.r, wa = pWhat.g, wr = pWhat.b, wg = max(0.0, 1.0 - wf - wa - wr), ws = wg + wf + wa + wr + 1e-4;
float3 stones = pStone * float3(0.74, 0.73, 0.7) * (0.8 + 0.45 * (pPatch - 0.5));
float3 leaves = lerp(pSoil * float3(1.08, 0.8, 0.54), pSoil * float3(0.74, 0.56, 0.4), smoothstep(0.35, 0.65, pLeaf));
leaves = lerp(leaves, pGrass * float3(0.55, 0.65, 0.45), 0.1);
float3 close = (pGrass * wg + leaves * wf + pSoil * wa + stones * wr) / ws;
float3 usual = (avgGrass * wg + (avgSoil * float3(0.8, 0.72, 0.6) * 0.65 + avgGrass * 0.25) * wf + avgSoil * wa + avgStone * wr) / ws;
float3 hue = clamp(pSpace / max(usual, float3(0.01, 0.01, 0.01)), 0.35, 2.4);
close *= lerp(float3(1.0, 1.0, 1.0), hue, 0.6 * (1.0 - wf / ws - 0.7 * wr / ws));
float3 away = lerp(pSpace * 1.08, avgStone * float3(0.7, 0.69, 0.66), 0.6 * wr / ws);
float3 c = lerp(close, away, smoothstep(3500.0, 42000.0, pDepth) * (1.0 - 0.9 * wf / ws));
// autumn: the grass dries in patches some tens of metres across, to olive and straw
float2 q = pHere * 0.01;
float k = 0.5 + 0.25 * (sin(dot(q, float2(0.031, 0.017)) + 1.8 * sin(dot(q, float2(-0.012, 0.027)))) + sin(dot(q, float2(0.019, -0.041)) + 1.3 * sin(dot(q, float2(0.044, 0.008)))));
float green = smoothstep(0.02, 0.2, (c.g - max(c.r, c.b)) / max(c.g, 1e-4));
float3 dry = dot(c, float3(0.2126, 0.7152, 0.0722)) * float3(1.32, 1.0, 0.55);
return lerp(c, dry, green * (wg / ws) * pAutumn * (0.25 + 0.75 * smoothstep(0.3, 0.75, k)) * 0.9);"""


def ground(name):
    g = Graph(name)
    xy = g.link(g.node('WorldPosition', -11), g.node('ComponentMask', -10, r=True, g=True, b=False, a=False))
    whole = g.two('Add', g.two('Divide', xy, g.two('Multiply', g.number('Jumatate', 300000.0, -11), g.const(2.0, -11), -10), -9), g.const(0.5, -10), -8)
    near = g.two('Divide', xy, g.number('Repetare', 260.0, -11), -9)

    def small(name, k, off=0.0, kind='culoare'):
        uv = near if k == 1 else g.two('Multiply', near, g.const(k, -9), -8)
        return g.picture(name, kind, uv if not off else g.two('Add', uv, g.const(off, -8), -7), -6)
    ins = dict(pGrass=(small('Iarba', 1), 'RGB'), pSoil=(small('Pamant', 0.8), 'RGB'), pStone=(small('Pietris', 1.3), 'RGB'), pLeaf=(small('Pamant', 0.37, 0.31), 'R'),
               pPatch=(small('Pamant', 0.113043, 0.17), 'R'), pSpace=(g.picture('Satelit', 'culoare', whole, -6), 'RGB'), pWhat=(g.picture('Amestec', 'date', whole, -6), 'RGB'),
               pDepth=g.node('PixelDepth', -6), pHere=g.link(xy, g.node('TruncateLWC', -6)), pAutumn=g.number('Toamna', data()['pamant_toamna'], -6))
    # (depth and place come in as plain numbers: a world position by itself is not one, since 5.0)
    code = GROUND
    for k, v in data()['pamant_medii'].items():
        code = code.replace('@' + k, ', '.join('%.5f' % c for c in v))
    mix = g.node('Custom', -2, code=code, output_type=unreal.CustomMaterialOutputType.CMOT_FLOAT3)
    pins = []
    for n in ins:
        p = unreal.CustomInput()
        p.set_editor_property('input_name', n)
        pins.append(p)
    mix.set_editor_property('inputs', pins)
    for n, e in ins.items():
        g.link(e, mix, n)
    g.out(mix, 'MP_BASE_COLOR')
    g.out(g.const(0.97, -2), 'MP_ROUGHNESS')
    g.out(g.const(0.2, -2), 'MP_SPECULAR')
    g.out(g.mix(g.const((0.0, 0.0, 1.0), -3), (small('IarbaRelief', 1, kind='relief'), 'RGB'), g.const(0.6, -3), -2), 'MP_NORMAL')
    return g.done()


def water(name):
    """dark, smooth, with two layers of ripples that drift; opaque, so that it mirrors well and costs little"""
    g = Graph(name)
    xy = g.link(g.node('WorldPosition', -9), g.node('ComponentMask', -8, r=True, g=True, b=False, a=False))
    a = g.link(g.two('Divide', xy, g.const(900.0, -8), -7), g.node('Panner', -6, speed_x=0.018, speed_y=0.05), 'Coordinate')
    b = g.link(g.two('Divide', xy, g.const(2300.0, -8), -7), g.node('Panner', -6, speed_x=-0.011, speed_y=0.027), 'Coordinate')
    both = g.two('Add', (g.picture('Relief', 'relief', a, -5), 'RGB'), (g.picture('Relief', 'relief', b, -5), 'RGB'), -4)
    flat = g.link(both, g.node('Normalize', -3))
    g.out(g.mix(g.const((0.0, 0.0, 1.0), -3), flat, g.number('PutereRelief', 0.35, -4), -2), 'MP_NORMAL')
    g.out(g.colour('Culoare', (0.035, 0.05, 0.04), -3), 'MP_BASE_COLOR')
    g.out(g.number('Rugozitate', 0.06, -3), 'MP_ROUGHNESS')
    g.out(g.const(0.255, -3), 'MP_SPECULAR')
    return g.done()


def shining(name):
    g = Graph(name, shading_model=unreal.MaterialShadingModel.MSM_UNLIT)
    g.out(g.two('Multiply', (g.picture('Imagine', 'culoare'), 'RGB'), g.colour('Culoare', (1, 1, 1)), -2), 'MP_EMISSIVE_COLOR')
    return g.done()


PARENT = dict(
    M_Poiana=lambda n: surface(n, 'opac'), M_Poiana_2F=lambda n: surface(n, 'opac', True),
    M_Poiana_Decupat=lambda n: surface(n, 'decupat'), M_Poiana_Decupat_2F=lambda n: surface(n, 'decupat', True),
    M_Poiana_Transparent=lambda n: surface(n, 'transparent', True), M_Poiana_Frunze=lambda n: surface(n, 'frunze', True),
    M_Poiana_Vopsea=lambda n: surface(n, 'vopsea'), M_Poiana_Vopsea_2F=lambda n: surface(n, 'vopsea', True),
    M_Poiana_Sticla=lambda n: surface(n, 'sticla'), M_Poiana_Sticla_2F=lambda n: surface(n, 'sticla', True),
    M_Poiana_Teren=ground, M_Poiana_Apa=water, M_Poiana_Lumina=shining)


def import_materials(s):
    rows = data()['materiale']
    need, lacquer = sorted({r['p'] for r in rows}), enum('MaterialProperty', 'MP_CUSTOM_DATA0') is not None
    with Progress('Poiana: materialele (%d)' % len(rows), len(need) * 10 + len(rows)) as bar:
        parent = {}
        for n in need:
            bar.step(n, 10)
            parent[n] = asset('%s/%s' % (PARENTS, n)) if n in s.setdefault('baza', []) else None
            if parent[n] is None:
                parent[n] = PARENT[n](n)
                s['baza'].append(n)
        pic = {}
        for r in rows:
            bar.step(r['n'])
            path = '%s/%s' % (MATERIALS, r['n'])
            m = asset(path) or AT.create_asset(r['n'], MATERIALS, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
            MEL.clear_all_material_instance_parameters(m)
            MEL.set_material_instance_parent(m, parent[r['p']])
            for k, v in r['v'].items():
                MEL.set_material_instance_vector_parameter_value(m, k, unreal.LinearColor(v[0], v[1], v[2], 1.0))
            for k, v in r['s'].items():
                if lacquer or not k.startswith('Lac'):
                    MEL.set_material_instance_scalar_parameter_value(m, k, v)
            for k, v in r['t'].items():
                if v not in pic:
                    pic[v] = asset('%s/%s' % (PICTURES, v))
                if pic[v] is not None:
                    MEL.set_material_instance_texture_parameter_value(m, k, pic[v])
            MEL.update_material_instance(m)
    save_folder(MATERIALS)


# ---------------------------------------------------------------------------------------------------- shapes
def pipeline():
    """Interchange told what to do with a .glb: each shape its own static mesh, at its own pivot, nothing else"""
    p = unreal.InterchangeGenericAssetsPipeline()
    put(p, use_source_name_for_asset=False)
    for k in ('asset_type_sub_folders', 'scene_name_sub_folder'):         # (newer versions only)
        if get(p, k) is not None:
            put(p, **{k: False})
    put(p.get_editor_property('common_meshes_properties'), force_all_mesh_as_type=enum('InterchangeForceMeshType', 'IFMT_STATIC_MESH'), bake_meshes=False, bake_pivot_meshes=False,
        import_lods=False, recompute_normals=False, use_full_precision_u_vs=True)
    m = p.get_editor_property('mesh_pipeline')
    put(m, import_static_meshes=True, import_skeletal_meshes=False, combine_static_meshes=False, build_nanite=False, generate_lightmap_u_vs=False)
    put(m, distance_field_resolution_scale=0.0)                           # (made once, when the shape has got all its settings: finish)
    if get(m, 'combine_static_meshes_behavior') is not None:              # (since 5.8 this one is looked at, not the one above)
        put(m, combine_static_meshes_behavior=enum('InterchangeCombineStaticMeshesBehavior', 'DO_NOT_COMBINE'))
    for k in ('collision', 'import_collision'):
        if get(m, k) is not None:
            put(m, **{k: False})
    q = p.get_editor_property('material_pipeline')
    put(q, import_materials=False)
    put(q.get_editor_property('texture_pipeline'), import_textures=False)
    put(p.get_editor_property('animation_pipeline'), import_animations=False)
    return p


def bring(path, folder, names):
    """one .glb into a folder; gives back the names that did not come"""
    p = pipeline()
    missing = lambda: [n for n in names if key(n) not in assets_in(folder)]
    try:
        q = unreal.ImportAssetParameters()
        put(q, is_automated=True, replace_existing=True, override_pipelines=[unreal.SoftObjectPath(p.get_path_name())])
        m = unreal.InterchangeManager.get_interchange_manager_scripted()
        m.import_asset(folder, m.create_source_data(path), q)              # (what it returns is not the same from one version to another)
    except Exception as e:
        say('InterchangeManager: %s' % e, 1)
    left = missing()
    if left:
        # the other road to the same importer
        say('%s: lipsesc %d din %d piese, încerc prin AssetImportTask.' % (os.path.basename(path), len(left), len(names)), 1)
        t = unreal.AssetImportTask()
        o = unreal.InterchangePipelineStackOverride()
        o.add_pipeline(p)
        put(t, filename=path, destination_path=folder, automated=True, replace_existing=True, save=False, options=o)
        AT.import_asset_tasks([t])
        left = missing()
    return left


def slot_material(names, own, whole, i):
    """which material belongs in a slot: by the slot's name, else by a number at its end (the material's place in the file), else by its turn"""
    for n in names:
        for m in own:
            if key(m) == key(n):
                return m
    for n in names:
        k = re.match(r'(?!MI_)\D*(\d+)$', n)
        if k and int(k.group(1)) < len(whole) and whole[int(k.group(1))] in own:
            return whole[int(k.group(1))]
    return own[i] if i < len(own) else None


def near(a, b):
    """two boxes the same, within 1% or 3 cm"""
    size = max(abs(a[1][k] - a[0][k]) for k in range(3))
    return all(abs(a[j][k] - b[j][k]) < max(3.0, 0.01 * size) for j in range(2) for k in range(3))


def turned(box, l):
    """the box, in the map, of a thing with this box and this place"""
    q = unreal.Transform(unreal.Vector(*l[:3]), unreal.Rotator(l[3], l[4], l[5]), unreal.Vector(*(l[6:9] or (1, 1, 1))))
    p = [q.transform_location(unreal.Vector(box[i & 1][0], box[i >> 1 & 1][1], box[i >> 2 & 1][2])) for i in range(8)]
    return [[f(v.x for v in p), f(v.y for v in p), f(v.z for v in p)] for f in (min, max)]


def finish(m, r, f, s, material):
    """a static mesh just imported: checked against the file, dressed in its materials, made Nanite, made solid"""
    b = m.get_bounding_box()
    box = [[v.x, v.y, v.z] for v in (get(b, 'min'), get(b, 'max'))]
    if not near(r['c'], box):
        if 'b' in r and near(turned(r['c'], r['b']), box):
            s['copt'].append(r['n'])                               # its place is already in its points: it will stand at the origin
        else:
            wrong(s, '%s: altă mărime decât în fișier: %s în loc de %s' % (r['n'], [[round(v, 1) for v in p] for p in box], r['c']))
    slots, bad = [q.copy() for q in m.get_editor_property('static_materials')], []
    for i, q in enumerate(slots):
        names = [str(get(q, k, '')) for k in ('imported_material_slot_name', 'material_slot_name')]
        n = slot_material(names, r['m'], f['mat'], i)
        if n is None or material(n) is None:
            bad.append(names[0])
        else:
            q.set_editor_property('material_interface', material(n))
    if bad or len(slots) < len(set(r['m'])):
        wrong(s, '%s: %d sloturi pentru %d materiale%s' % (r['n'], len(slots), len(set(r['m'])), ', fără material: ' + ', '.join(bad) if bad else ''))
    body = get(m, 'body_setup')
    if f['solid'] and body is not None:
        put(body, collision_trace_flag=unreal.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
    m.set_editor_property('static_materials', slots)
    if f['nanite'] and not r.get('sticla'):
        n = SMS.get_nanite_settings(m)
        put(n, enabled=True)
        if f['solid']:
            # one walks on, and bumps into, the simpler copy that Nanite keeps: near the house all of it, further away within 0.05%
            how = unreal.NaniteFallbackTarget
            put(n, **(dict(fallback_target=how.PERCENT_TRIANGLES, fallback_percent_triangles=WHOLE) if f['inel'] == 0 else dict(fallback_target=how.RELATIVE_ERROR, fallback_relative_error=0.05)))
            if get(n, 'generate_fallback') is not None:                    # (since 5.6 a platform may ask for no such copy: then there would be nothing to bump into)
                put(n, generate_fallback=enum('NaniteGenerateFallback', 'ENABLED'))
        if f['frunze']:                                                    # (thinned out from afar, a tree keeps the same mass of leaves)
            put(n, **({'preserve_area': True} if get(n, 'preserve_area') is not None else {'shape_preservation': enum('NaniteShapePreservation', 'PRESERVE_AREA')}))
        SMS.set_nanite_settings(m, n, not r['d'])
    if r['d']:
        # the distance field Lumen bounces light with: some 96 cells along the longest side, for a car as for a square of land
        n = SMS.get_lod_build_settings(m, 0)
        put(n, distance_field_resolution_scale=r['d'])
        SMS.set_lod_build_settings(m, 0, n)                                # (builds the shape, with all that was asked above)


def import_file(f, s):
    folder, path = GAME + '/' + f['dosar'], os.path.join(SOURCE, *f['f'].split('/'))
    names = [r['n'] for r in f['piese']]
    cache = {}

    def material(n):
        if n not in cache:
            cache[n] = asset('%s/%s' % (MATERIALS, n))
        return cache[n]
    with Progress('Poiana: %s (%d piese)' % (os.path.basename(path), len(names)), len(names) * 2) as bar:
        bar.step('import', 1)
        left = bring(path, folder, names)
        for n in left:
            wrong(s, 'piesă neimportată: %s din %s' % (n, f['f']))
        if len(left) == len(names):
            raise RuntimeError('nimic din %s nu a intrat în %s' % (f['f'], folder))
        bar.step('piesele', len(names) - 1)
        have = assets_in(folder)
        for r in f['piese']:
            bar.step(r['n'])
            if key(r['n']) in have:
                try:
                    finish(EAS.load_asset(have[key(r['n'])]), r, f, s, material)
                except Exception as e:
                    wrong(s, '%s: %s' % (r['n'], e))
                    say('%s: %s' % (r['n'], traceback.format_exc()), 1)
    save_folder(folder)


# ---------------------------------------------------------------------------------------------------- the level
def world():
    return UES.get_editor_world()


def open_level(make=False):
    here = world()
    if here is not None and here.get_path_name().split('.')[0] == LEVEL:
        return True
    there = EAS.does_asset_exist(LEVEL)
    if there or make:
        # (another map would be closed without saving it: Unreal's own window asks first)
        if not quiet() and unreal.EditorLoadingAndSavingUtils.get_dirty_map_packages():
            unreal.EditorLoadingAndSavingUtils.save_dirty_packages_with_dialog(True, False)
        return LES.load_level(LEVEL) if there else LES.new_level(LEVEL)
    return False


def clear(tag):
    """what a step has placed before (it may have been stopped half way)"""
    old = [a for a in ACT.get_all_level_actors() if tag in [str(t) for t in a.get_editor_property('tags')]]
    for k in range(0, len(old), 500):
        ACT.destroy_actors(old[k:k + 500])


def stand(kind, label, folder, tag, l, r=(0, 0, 0)):
    a = ACT.spawn_actor_from_class(kind, unreal.Vector(l[0], l[1], l[2]), unreal.Rotator(r[0], r[1], r[2]))
    a.set_actor_label(label)
    a.set_folder_path(folder)
    a.set_editor_property('tags', ['Poiana', tag])
    return a


def where_is():
    """every shape already imported: its name -> its path (as written in Sursa/poiana.json)"""
    folders = {}
    for f in data()['fisiere']:
        folders.setdefault(f['dosar'], []).extend(r['n'] for r in f['piese'])
    out = {}
    for d, names in folders.items():
        have = assets_in(GAME + '/' + d)
        out.update((n, have[key(n)]) for n in names if key(n) in have)
    return out


def place(g, s, have):
    """one group of things at their true places"""
    tag, flat, made = 'Poiana_%s_%d' % (g['grup'], g['inel']), g['grup'] in ('apa', 'zare', 'fire', 'cabluri_strada'), []
    keep, mesh, baked, skin = unreal.AttachmentRule.KEEP_WORLD, {}, set(s['copt']), {}
    open_level(True)
    clear(tag)
    with Progress('Poiana: pun la loc %s (%d)' % (g['grup'].replace('_', ' '), len(g['lista'])), len(g['lista'])) as bar:
        for x in g['lista']:
            bar.step(x['e'])
            if x['a'] not in mesh:
                mesh[x['a']] = EAS.load_asset(have[x['a']]) if x['a'] in have else None
            if mesh[x['a']] is None:
                wrong(s, 'nepus la loc (lipsește piesa): ' + x['e'])
                made.append(None)
                continue
            l = [0, 0, 0, 0, 0, 0] if x['a'] in baked else x['l']
            a = stand(unreal.StaticMeshActor, x['e'], x['d'], tag, l[:3], l[3:6])
            c = a.get_editor_property('static_mesh_component')
            c.set_static_mesh(mesh[x['a']])
            if len(l) > 6:
                a.set_actor_scale3d(unreal.Vector(l[6], l[7], l[8]))
            for old, new in x.get('m', {}).items():
                if new not in skin:
                    skin[new] = asset('%s/%s' % (MATERIALS, new))
                for i in range(c.get_num_materials()):
                    now = c.get_material(i)
                    if now is not None and now.get_name() == old:
                        c.set_material(i, skin[new])
            if flat:
                c.set_collision_profile_name('NoCollision')
            if g['grup'] in ('apa', 'zare'):
                c.set_cast_shadow(False)
            up = made[x['p']] if 'p' in x else None
            if up is not None:
                a.attach_to_actor(up, '', keep, keep, keep, False)
            made.append(a)
    LES.save_current_level()


def places_of(x, ring):
    """where the many of the same stand, as Unreal transforms"""
    a = sum(x['inele'][:ring])
    n, V, R, T = x['inele'][ring], unreal.Vector, unreal.Rotator, unreal.Transform
    with open(os.path.join(SOURCE, *x['f'].split('/')), 'rb') as f:
        if x.get('mic'):
            f.seek(a * 16)
            return [T(V(p, q, r), R(0, 0, yaw * 360 / 65536), V(k / 1000, k / 1000, k / 1000)) for p, q, r, yaw, k in struct.iter_unpack('<iiiHH', f.read(n * 16))]
        f.seek(a * 36)
        v = array.array('f')
        v.frombytes(f.read(n * 36))
    return [T(V(*v[i:i + 3]), R(*v[i + 3:i + 6]), V(*v[i + 6:i + 9])) for i in range(0, len(v), 9)]


def plant(ring, s, have):
    """trees, bushes, tufts of grass, poles: Unreal's own foliage, so that Foliage Mode can select, erase and paint them"""
    open_level(True)
    if ring == 0:
        # a clean start: also the kinds that only grow further away, or that an older export had
        for p in assets_in(PLANTS).values():
            unreal.InstancedFoliageActor.remove_all_instances(world(), EAS.load_asset(p))
    todo = [x for x in data()['instante'] if x['inele'][ring] and x['a'] in have]
    with Progress('Poiana: copaci, iarbă, stâlpi (%d)' % sum(x['inele'][ring] for x in todo), len(todo)) as bar:
        for x in todo:
            bar.step(x['e'])
            path = '%s/%s' % (PLANTS, x['n'])
            f = asset(path)
            if f is None:
                f = AT.create_asset(x['n'], PLANTS, unreal.FoliageType_InstancedStaticMesh, unreal.FoliageType_InstancedStaticMeshFactory())
                put(f, mesh=EAS.load_asset(have[x['a']]), align_to_normal=False, random_yaw=False)
                if x['fel'] == 'iarba':
                    put(f, cull_distance=unreal.Int32Interval(7000, 10000), cast_shadow=False)
                if x['fel'] == 'stalpi':
                    b = get(f, 'body_instance')
                    put(b, collision_profile_name='BlockAll')
                    put(f, body_instance=b)
            rings = [ring]
            if ring and s.get('reluat'):
                # (stopped half way: all of this kind goes out, and what the steps before had planted comes back too)
                unreal.InstancedFoliageActor.remove_all_instances(world(), f)
                rings = range(ring + 1)
            for r in rings:
                if x['inele'][r]:
                    unreal.InstancedFoliageActor.add_instances(world(), f, places_of(x, r))
    save_folder(PLANTS)
    LES.save_current_level()


# ---------------------------------------------------------------------------------------------------- light
def make_light(s):
    D, tag = data(), 'Poiana_lumina'
    open_level(True)
    clear(tag)
    MOVABLE = unreal.ComponentMobility.MOVABLE
    a = stand(unreal.DirectionalLight, 'Soarele', 'Cerul', tag, (0, 0, 30000), D['soare']['r'])
    c = a.get_editor_property('light_component')
    put(c, mobility=MOVABLE, intensity=SUN, atmosphere_sun_light=True, cast_cloud_shadows=True)
    stand(unreal.SkyAtmosphere, 'Atmosfera', 'Cerul', tag, (0, 0, 0))
    a = stand(unreal.SkyLight, 'Lumina cerului', 'Cerul', tag, (0, 0, 30000))
    put(a.get_editor_property('light_component'), mobility=MOVABLE, real_time_capture=True, source_type=enum('SkyLightSourceType', 'SLS_CAPTURED_SCENE'))
    a = stand(unreal.ExponentialHeightFog, 'Pâcla depărtării', 'Cerul', tag, (0, 0, 0))
    # half of what is 14 km away is lost in the haze, as in the game; it thins out by half every 1,000 m up
    put(a.get_editor_property('component'), fog_density=0.0007, fog_height_falloff=0.01)
    stand(unreal.VolumetricCloud, 'Norii', 'Cerul', tag, (0, 0, 0))
    a = stand(unreal.PostProcessVolume, 'Imaginea', 'Cerul', tag, (0, 0, 0))
    put(a, unbound=True)
    W = unreal.LightUnits.CANDELAS
    for x in D['lumini']:
        a = stand(unreal.PointLight, x['e'], 'Buncar/Lumini', tag, x['l'])
        put(a.get_editor_property('light_component'), mobility=MOVABLE, intensity_units=W, intensity=x['candele'], attenuation_radius=1200.0, light_color=colour(x['culoare']))
    lamp = D['felinar']
    for x in D['felinare']:
        # (off by day: poiana_import.noapte() lights them)
        a = stand(unreal.SpotLight, x['e'], 'Lumini/Felinare', 'Poiana_felinar', x['l'], (0, -90, 0))
        a.set_editor_property('tags', ['Poiana', tag, 'Poiana_felinar'])
        c = a.get_editor_property('light_component')
        put(c, mobility=MOVABLE, intensity_units=W, intensity=lamp['candele'], attenuation_radius=2800.0, outer_cone_angle=72.0, inner_cone_angle=40.0, light_color=colour(lamp['culoare']))
        c.set_visibility(False)
    LES.save_current_level()


def colour(c):
    """a light's colour, from the game's linear numbers"""
    b = [int(round(255 * (12.92 * v if v < 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055))) for v in c]
    return unreal.Color(r=b[0], g=b[1], b=b[2], a=255)


def make_cameras(s):
    D, tag = data(), 'Poiana_camere'
    open_level(True)
    clear(tag)
    with Progress('Poiana: camerele din locurile pozelor', len(D['camere'])) as bar:
        for x in D['camere']:
            bar.step(x['e'])
            a = stand(unreal.CineCameraActor, x['e'], 'Camere', tag, x['l'], x['r'])
            c = a.get_cine_camera_component()
            f = c.get_editor_property('filmback')
            put(f, sensor_width=36.0, sensor_height=20.25)
            put(c, filmback=f, current_focal_length=x['focal'])
            q = c.get_editor_property('focus_settings')
            put(q, focus_method=enum('CameraFocusMethod', 'DISABLE'))      # (all sharp, as in the photos)
            put(c, focus_settings=q)
    stand(unreal.PlayerStart, 'De aici pleci (Play)', 'Camere', tag, D['start']['l'], D['start']['r'])
    look()
    LES.save_current_level()


def look():
    """the editor's own eye in the place of the first photo: on the street, before the house"""
    x = data()['camere'][0]
    UES.set_level_viewport_camera_info(unreal.Vector(*x['l']), unreal.Rotator(*x['r']))


def _night(on):
    if not open_level():
        return not_yet()
    D = data()
    for a in ACT.get_all_level_actors():
        tags = [str(t) for t in a.get_editor_property('tags')]
        if 'Poiana_felinar' in tags:
            a.get_editor_property('light_component').set_visibility(on)
        elif a.get_actor_label() == 'Soarele' and 'Poiana' in tags:
            a.set_actor_rotation(unreal.Rotator(0, -42, 200) if on else unreal.Rotator(*D['soare']['r']), False)
            put(a.get_editor_property('light_component'), intensity=MOON if on else SUN, light_color=colour((0.55, 0.7, 1.0) if on else (1, 1, 1)))
        elif a.get_actor_label() == 'Imaginea' and 'Poiana' in tags:
            # (left to itself the camera would open until the moonlit land looks like day)
            q = a.get_editor_property('settings')
            put(q, override_auto_exposure_min_brightness=on, auto_exposure_min_brightness=NIGHT if on else -10.0)
            a.set_editor_property('settings', q)
    m = asset('%s/%s' % (MATERIALS, D['becuri'])) if D.get('becuri') else None
    if m is not None:
        c = [v * 30 if on else 0 for v in D['felinar']['culoare']]
        MEL.set_material_instance_vector_parameter_value(m, 'Lumina', unreal.LinearColor(c[0], c[1], c[2], 1.0))
        MEL.update_material_instance(m)
    say('Noapte: luna și felinarele.' if on else 'Zi: soarele din joc (%s, ora %s).' % (D['soare']['data'], D['soare']['ora']))


def noapte():
    _night(True)


def zi():
    _night(False)


# ---------------------------------------------------------------------------------------------------- the steps, one after another
def steps(what):
    """(a name for the state file, a title, the work)"""
    D, have, out = data(), {}, []

    def shapes():
        if not have:
            have.update(where_is())
        return have

    def bring_file(f):
        def go(s):
            have.clear()
            import_file(f, s)
        out.append(('fisier:' + f['f'], f['f'], go))

    def trees(ring, title):
        out.append(('plante:%d' % ring, title, lambda s: plant(ring, s, shapes())))

    def part(ring, want):
        """the files of a ring and, after the last file of each kind, its things at their places"""
        kind = lambda f: re.sub(r'(_rest)?_\d+\.glb$', '', f['f'].split('/')[-1])
        files = [f for f in D['fisiere'] if f['inel'] == ring and want(kind(f))]
        placed = {g['grup']: g for g in D['actori'] if g['inel'] == ring and want(g['grup'])}
        for name in dict.fromkeys([kind(f) for f in files] + list(placed)):
            for f in files:
                if kind(f) == name:
                    bring_file(f)
            if name in placed:
                out.append(('loc:%s:%d' % (name, ring), 'pun la loc: ' + name, lambda s, g=placed[name]: place(g, s, shapes())))
            if ring == 0 and name == 'teren_5m':
                trees(0, 'copacii, iarba și stâlpii din jurul casei')
    out += [('imagini', 'imaginile', import_pictures), ('materiale', 'materialele', import_materials), ('lumina', 'lumina și cerul', make_light), ('camere', 'camerele', make_cameras)]
    part(0, lambda name: True)
    part(1, lambda name: name in D['pamant'])
    if what != 'aproape':
        trees(1, 'copacii și stâlpii mai departe')
        part(1, lambda name: name not in D['pamant'])
    if what == 'copaci':
        trees(2, 'restul copacilor')
    return out


class Work:
    """does the steps one by one, between two frames of the editor, so that it stays alive"""
    now = None

    def __init__(self, what):
        self.what, self.s, self.all = what, state(), steps(what)
        self.todo = [p for p in self.all if p[0] not in self.s['gata']]
        self.busy, self.rest, self.t0 = False, 0, time.time()
        self.s.update(ce=what, terminat=False)
        self.handle = unreal.register_slate_post_tick_callback(self.tick)

    def stop(self):
        unreal.unregister_slate_post_tick_callback(self.handle)
        Work.now = None

    def tick(self, dt):
        # (a progress window makes the editor draw frames of its own: those must not start the next step)
        if self.busy:
            return
        self.rest += 1
        if self.rest < 5:                                                      # some air between steps
            return
        self.busy, self.rest = True, 0
        try:
            self.one()
        except Stopped:
            self.stop()
            remember(self.s)
            say('Oprit la cerere. Se continuă din meniul „Poiana”.', 1)
            tell('Oprit', 'M-am oprit. Ce a intrat e salvat.\n\nContinui oricând din meniul „Poiana”, de unde ai rămas.')
        except Exception:
            self.stop()
            remember(self.s)
            say(traceback.format_exc(), 2)
            tell('Nu a mers până la capăt', 'Un pas s-a oprit cu o eroare. Ce a intrat până aici e salvat.\n\nÎncearcă din nou din meniul „Poiana”: continuă de unde a rămas. '
                 'Dacă se oprește în același loc, arată-i lui Claude fișierul:\n' + JOURNAL)
        finally:
            self.busy = False

    def one(self):
        if not self.todo:
            self.stop()
            self.s['terminat'] = True
            remember(self.s)
            n = sum(map(len, self.s['probleme'].values()))
            say('Gata în %d minute, %d probleme.' % ((time.time() - self.t0) / 60, n))
            write_report(self.s)
            look()
            tell('Gata', 'Harta a intrat%s.\n\nTe afli pe Strada Gării, în locul pozei 1. Clic dreapta ținut + W A S D = zbori; Alt + P = Play.\n\nPentru mers pe jos: meniul „Poiana” > „Mers pe jos”.%s'
                 % (' (1 km în jurul casei; restul: meniul „Poiana”)' if self.what == 'aproape' else '', '\n\nAu fost %d mici probleme, scrise în:\n%s' % (n, REPORT) if n else ''))
            return
        name, title, go = self.todo.pop(0)
        say('Pasul %d din %d: %s' % (len(self.all) - len(self.todo), len(self.all), title))
        t = time.time()
        self.s['reluat'] = self.s.get('inceput') == name                       # it was stopped half way the last time
        self.s['inceput'] = name
        self.s['probleme'].pop(name, None)
        remember(self.s)
        go(self.s)
        self.s['gata'].append(name)
        self.s['inceput'] = ''
        remember(self.s)
        say('   %.0f s' % (time.time() - t))


def tell(title, text):
    if not quiet() and hasattr(unreal, 'EditorDialog'):
        unreal.EditorDialog.show_message(title, text, unreal.AppMsgType.OK)


def not_yet():
    say('Harta nu e încă adusă.', 1)
    tell('Poiana Câmpina', 'Harta nu e încă în proiect.\n\nAdu-o din meniul „Poiana” > „Adu toată harta” sau „Adu doar 1 km în jurul casei”.')


def quiet():
    c = unreal.SystemLibrary.get_command_line().lower()
    return '-unattended' in c or '-run=' in c


def importa(ce='tot'):
    """'aproape': 1 km around the house, on the whole ground; 'tot': the whole map; 'copaci': the whole map and all its trees"""
    if ce not in ('aproape', 'tot', 'copaci'):
        raise ValueError("importa('aproape'), importa('tot') sau importa('copaci')")
    if Work.now:
        return say('Importul e deja pornit.', 1)
    if not os.path.exists(os.path.join(SOURCE, 'poiana.json')):
        return say('Nu găsesc folderul „Sursa” lângă proiect: %s' % SOURCE, 2)
    say('--- Import: %s. Unreal %s' % (ce, unreal.SystemLibrary.get_engine_version()))
    Work.now = Work(ce)
    say('%d pași de făcut din %d.' % (len(Work.now.todo), len(Work.now.all)))


# ---------------------------------------------------------------------------------------------------- what came in
def write_report(s):
    D, out = data(), []
    out.append('Poiana Câmpina în Unreal %s, %s' % (unreal.SystemLibrary.get_engine_version(), time.strftime('%Y-%m-%d %H:%M')))
    out.append('Pași făcuți: %d. Întrerupt: %s' % (len(s['gata']), s.get('inceput') or 'niciunul'))
    count = lambda names, folder: '%d din %d' % (sum(key(n) in folder for n in names), len(names))
    out.append('Imagini: ' + count([t['n'] for t in D['texturi']], assets_in(PICTURES)))
    m = assets_in(MATERIALS)
    out.append('Materiale: ' + count([r['n'] for r in D['materiale']], m))
    out.append('Piese: %d din %d' % (len(where_is()), sum(len(f['piese']) for f in D['fisiere'])))
    if open_level():
        tags = {}
        for a in ACT.get_all_level_actors():
            for t in a.get_editor_property('tags'):
                tags[str(t)] = tags.get(str(t), 0) + 1
        for g in D['actori']:
            t = 'Poiana_%s_%d' % (g['grup'], g['inel'])
            out.append('  %-28s %5d din %5d puse la loc' % ('%s, %s' % (g['grup'], ('aproape', 'restul')[g['inel']]), tags.get(t, 0), len(g['lista'])))
        n = 0
        for a in ACT.get_all_level_actors():
            if isinstance(a, unreal.InstancedFoliageActor):
                n += sum(c.get_instance_count() for c in a.get_components_by_class(unreal.InstancedStaticMeshComponent))
        out.append('Copaci, iarbă, stâlpi: %d din %s (aproape, restul, toți copacii)' % (n, ' + '.join(str(sum(x['inele'][r] for x in D['instante'])) for r in range(3))))
    for n in sorted({r['p'] for r in D['materiale']}):
        p = asset('%s/%s' % (PARENTS, n))
        try:
            q = MEL.get_statistics(p)
            out.append('Material de bază %-22s %4d instrucțiuni, %d imagini' % (n, q.get_editor_property('num_pixel_shader_instructions'), q.get_editor_property('num_pixel_texture_samples')))
        except Exception as e:
            out.append('Material de bază %-22s %s' % (n, 'lipsește' if p is None else e))
    out.append('Setări pe care această versiune de Unreal nu le are (nu strică nimic): ' + ('; '.join('%s (%s)' % q for q in sorted(MISSING.items())) or 'niciuna'))
    out.append('Probleme: %d' % sum(map(len, s['probleme'].values())))
    out += ['  [%s] %s' % (k, p) for k, l in s['probleme'].items() for p in l]
    os.makedirs(WORK, exist_ok=True)
    with open(REPORT, 'w', encoding='utf-8') as f:
        f.write('\n'.join(out) + '\n')
    return out


def raport():
    out = write_report(state())
    for l in out:
        say(l)
    tell('Raport', 'Raportul e în:\n%s\n\n%s' % (REPORT, '\n'.join(out[:6])))
    return '\n'.join(out)


# ---------------------------------------------------------------------------------------------------- on foot
def mers_pe_jos():
    """Play on foot: with the character of Unreal's own First Person template, once it is in the project"""
    if not open_level():
        return not_yet()
    modes = [p for p in EAS.list_assets('/Game', True, False) if key(p.split('.')[-1]).endswith('firstpersongamemode')]
    if modes:
        world().get_world_settings().set_editor_property('default_game_mode', EAS.load_blueprint_class(modes[0].split('.')[0]))
        LES.save_current_level()
        say('Play pornește acum pe jos: ' + modes[0])
        return tell('Mers pe jos', 'Gata: apasă Play (Alt + P). W A S D = mergi, mouse = privești, Space = sari, Esc = ieși.')
    say('Mers pe jos: șablonul First Person nu e încă în proiect.', 1)
    tell('Mers pe jos', 'Mai întâi adaugă personajul din șablonul Unreal, o singură dată:\n\n1. Content Browser > Add > Add Feature or Content Pack.\n2. Blueprint > First Person > Add to Project.\n'
         '3. Din nou meniul „Poiana” > „Mers pe jos”.\n\nFără el, Play pornește cu o cameră care zboară.')


# ---------------------------------------------------------------------------------------------------- at the start
def menu():
    m = unreal.ToolMenus.get()
    bar = m.extend_menu('LevelEditor.MainMenu')
    top = bar.add_sub_menu('Poiana', '', 'PoianaMenu', 'Poiana', 'Harta jocului Poiana Câmpina')
    for i, (label, tip, code) in enumerate((
            ('Adu toată harta', '16 x 16 km: case, drumuri, locuri, păduri', "importa('tot')"),
            ('Adu doar 1 km în jurul casei', 'Mai rapid și mai ușor pentru placa video', "importa('aproape')"),
            ('Adu harta și toți copacii', 'Peste un milion de copaci: doar pe un PC puternic', "importa('copaci')"),
            ('Deschide harta', 'Poiana_Campina', 'deschide()'),
            ('Zi', 'Soarele din joc', 'zi()'),
            ('Noapte', 'Luna și felinarele', 'noapte()'),
            ('Mers pe jos (First Person)', 'Play cu personajul din șablonul Unreal', 'mers_pe_jos()'),
            ('Raport: ce a intrat, ce lipsește', 'Saved/Poiana/raport.txt', 'raport()'))):
        e = unreal.ToolMenuEntry(name='Poiana_%d' % i, type=unreal.MultiBlockType.MENU_ENTRY)
        e.set_label(label)
        e.set_tool_tip(tip)
        e.set_string_command(unreal.ToolMenuStringCommandType.PYTHON, '', 'import poiana_import; poiana_import.' + code)
        top.add_menu_entry('Poiana', e)
    m.refresh_all_widgets()


def deschide():
    if open_level():
        look()
    else:
        not_yet()


def first():
    """once the editor knows its files: the map, if it is there; else the question"""
    D, s = data(), state()
    if s.get('ce') and not s.get('terminat') and hasattr(unreal, 'EditorDialog'):
        whole = steps(s['ce'])
        if unreal.EditorDialog.show_message('Poiana Câmpina', 'Data trecută importul hărții s-a oprit înainte de final: mai sunt %d pași din %d.\n\nÎl continui acum?'
                                            % (sum(p[0] not in s['gata'] for p in whole), len(whole)), unreal.AppMsgType.YES_NO, unreal.AppReturnType.NO) == unreal.AppReturnType.YES:
            return importa(s['ce'])
    if s['gata']:
        w = world()
        if EAS.does_asset_exist(LEVEL) and (w is None or w.get_name() in LIGHT_MAPS):
            deschide()
        return
    n = [sum(len(g['lista']) for g in D['actori'] if (g['inel'] == 1 and g['grup'] not in D['pamant']) == far) for far in (False, True)]
    t = [sum(x['inele'][r] for x in D['instante'] if x['fel'] == 'copaci') for r in (0, 1)]
    if not hasattr(unreal, 'EditorDialog'):                               # (its plugin, Editor Scripting Utilities, is off)
        return say('Harta se aduce din meniul „Poiana” > „Adu toată harta”.', 1)
    thousands = lambda v: '{:,}'.format(int(round(v, -2))).replace(',', '.')
    a = unreal.EditorDialog.show_message('Poiana Câmpina', 'Proiectul e gol deocamdată. Aduc acum harta jocului?\n\n'
        'DA = toată harta, 16 × 16 km: %s obiecte și %s copaci. Durează; recomandat 32 GB RAM.\n'
        'NU = 1 km în jurul casei, cu tot relieful și orizontul: %s obiecte și %s copaci. Restul se adaugă oricând.\n'
        'ANULARE = mai târziu, din meniul „Poiana” de sus.\n\n'
        'Poți opri importul cu Cancel: continuă de unde a rămas.' % (thousands(sum(n)), thousands(sum(t)), thousands(n[0]), thousands(t[0])),
        unreal.AppMsgType.YES_NO_CANCEL, unreal.AppReturnType.CANCEL)
    if a == unreal.AppReturnType.YES:
        importa('tot')
    elif a == unreal.AppReturnType.NO:
        importa('aproape')


def la_pornire():
    """called by init_unreal.py: the menu now, the rest when the editor has finished looking through its files"""
    if quiet():
        return
    menu()
    registry = unreal.AssetRegistryHelpers.get_asset_registry()
    wait = dict(frames=0)

    def tick(dt):
        # (opening a big map before this moment can hang 5.8 for good: that is why it is not the project's start map either)
        wait['frames'] += 1
        if wait['frames'] < 60 or registry.is_loading_assets():
            return
        unreal.unregister_slate_post_tick_callback(wait['handle'])
        try:
            first()
        except Exception:
            say(traceback.format_exc(), 2)
    wait['handle'] = unreal.register_slate_post_tick_callback(tick)
