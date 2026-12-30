import * as THREE from 'three';
import { TAG } from '../util.js';
import { GEO, heightAt } from '../geo/data.js';
import { eachForestTree, eachShrub, TREE_TYPES } from '../geo/trees.js';
import { HOLE } from '../geo/terrain.js';
import { PAL, SEASON } from '../season.js';
import { Soup, Glb, Names, Grow, plain, slug, pieces, FAR } from './mesh.js';
import { Pictures, Looks, png } from './look.js';
import { NEAR, ROUND, PLACES } from './core.js';

// (V137) The whole world as separate, named, textured objects for Blender and Unreal Engine (tools/export-3d.mjs drives
// it, tools/blender/ and unreal/ read it). The game must have been opened with ?export: every thing apart (util.js TAG).
// The files, all in the game's frame (metres, +Y up, right-handed, as glTF 2.0 has it):
//  * scena/*.glb: the objects standing at their real place, a node each, its origin at its foot; Locuri: each landmark
//    a parent with its pieces (a door, a bench, a sheet of the roof), the ground apart
//  * modele/*/*.glb: what stands in many places (poles, street plants, trees, cars), once, at the origin
//  * instante/*.bin: where: float32 px py pz qx qy qz qw sx sy sz; the trees packed (see manifest.json copaci.format)
//  * teren/: the ground in squares, its height map for a Landscape, the relief to the horizon, the water, the wires
//  * texturi/: every picture once, upright; materials.json, manifest.json
const STREET_VIEW = (n) => (n >= 25 && n <= 39) || (n >= 42 && n <= 45) || n >= 61;     // (the camera 2.5 m over the road)
const FILES = { 'Casa 123H': 'casa', Strada: 'strada', 'Garduri si porti': 'garduri_strada', 'Stalpi si cabluri': 'cabluri_strada', Case: 'case', 'Case departe': 'case_departe', Locuri: 'locuri', Drumuri: 'drumuri', 'Cale ferata': 'cale_ferata', 'Garduri pe harta': 'garduri' };
export const TREE_RO = ['Stejar', 'Carpen', 'Molid', 'Pom fructifer', 'Nuc', 'Salcie', 'Fag', 'Stejar de padure', 'Carpen de padure', 'Molid de padure', 'Pin negru', 'Arbust', 'Foios de liziera', 'Plop piramidal', 'Plop', 'Pin tanar', 'Foios de toamna', 'Mesteacan de toamna', 'Fag de toamna', 'Carpen de toamna', 'Salcam', 'Salcam de liziera', 'Molid tanar', 'Stejar de liziera', 'Carpen de liziera'];
const ROUGH = new Set(['Case departe', 'Drumuri', 'Cale ferata', 'Garduri pe harta']);   // (written to 2 mm: mesh.js FAR)
const WALL = /^(Fatada|Perete|Tencuiala|Caramida|Zid)/;
const FOREST = 3000;                                    // (the grown woods: within +-3 km; beyond, their mask: splat_w.png)

export const httpSink = (prefix = '/__3d/') => ({
  async write(path, data) {
    for (let k = 0; ; k++) {
      const r = await fetch(prefix + path, { method: 'PUT', body: data }).catch(e => ({ ok: false, statusText: String(e) }));
      if (r.ok) return;
      if (k === 3) throw new Error('nu s-a putut scrie ' + path + ': ' + r.statusText);
      await new Promise(res => setTimeout(res, 500 * (k + 1)));
    }
  },
});
// a folder picked by the user (File System Access API: Chrome, Edge)
export const dirSink = (root) => {
  const dirs = new Map();
  const dir = (path) => { if (!path) return Promise.resolve(root); if (!dirs.has(path)) dirs.set(path, dir(path.split('/').slice(0, -1).join('/')).then(d => d.getDirectoryHandle(path.split('/').pop(), { create: true }))); return dirs.get(path); };
  return { async write(path, data) { const f = await (await dir(path.split('/').slice(0, -1).join('/'))).getFileHandle(path.split('/').pop(), { create: true }), w = await f.createWritable(); await w.write(data); await w.close(); } };
};

export async function exportScene(game, sink, { log = (s) => console.log('[3d] ' + s), only = null } = {}) {
  if (!TAG.on) throw new Error('jocul trebuie deschis cu ?export');
  const t0 = performance.now(), el = () => ((performance.now() - t0) / 1000).toFixed(0) + ' s', want = (k) => !only || only.includes(k);
  let last = performance.now();
  const breathe = async () => { if (performance.now() - last > 200) { await new Promise(r => setTimeout(r, 0)); last = performance.now(); } };
  const S = game.scene, pics = new Pictures(game.TEX, sink), looks = new Looks(game.TEX, pics), names = new Names(), seen = new Set();
  const o0 = GEO.meta?.origin ?? {};
  const manifest = {
    format: 'poiana-3d/1', joc: 'Poiana Campina', unitati: 'm', sus: '+Y', sistem: 'glTF 2.0: metri, +Y in sus, reper drept; +z de-a lungul Strazii Garii spre NE, +x spre NV; y = 0 e strada din fata casei (nr. 123H)',
    origine: o0, miez: { raza: NEAR, locuri: PLACES, raza_loc: ROUND }, scena: [], modele: [], masini: [], teren: {}, camere: [], lumini: [], licente: [
      'OpenStreetMap: (c) contribuitorii OpenStreetMap, ODbL', 'Relief FABDEM v1-2 si culoarea solului Sentinel-2 cloudless (EOX): CC BY-NC-SA 4.0, FARA uz comercial, cu mentionarea surselor'],
  };
  game.bunker?.build?.();
  S.updateMatrixWorld(true); S.traverse(o => { if (o.userData.tag) o.updateWorldMatrix(false, false); });

  const newGlb = (up) => new Glb((r, glb) => looks.json(r, glb), up);
  const save = async (path, glb) => { const b = glb.blob(); await sink.write(path, b); return { fisier: path, triunghiuri: glb.tris, octeti: b.size }; };
  const recFor = (place, pick) => (m) => (!m || m.visible === false || m.colorWrite === false || (m.isShaderMaterial && !m.map) ? null : looks.rec(m, place, pick?.(m)));
  const flat = (soup) => soup.tinted((r, c) => looks.tint(r, c));
  const foot = (soup) => { const b = soup.bounds(); return { x: (b.x0 + b.x1) / 2, y: b.y0, z: (b.z0 + b.z1) / 2, rot: 0 }; };
  const what = (rec) => rec.name.replace(/ #[0-9a-f]{6}/, '').replace(/ \d{3}$/, '').replace(/^.* imagine$/, 'cu imagine');
  const primsOf = (soup, round) => soup.prims(round).map(p => (p.rec.plain ? { ...p, U: null } : p));
  const visible = (o) => { for (let q = o; q && q !== S; q = q.parent) if (!q.visible) return false; return true; };
  // every mesh of a group of the scene, as a soup in the frame of `inv` (world by default)
  const M4 = new THREE.Matrix4(), MI = new THREE.Matrix4();
  const gather = (root, soup, recOf, { inv = null, skip = null, hidden = true } = {}) => {
    root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || seen.has(o) || skip?.(o)) return;
      if (!hidden && !visible(o)) return;
      seen.add(o);
      const put = (M) => soup.add(o.geometry, inv ? MI.multiplyMatrices(inv, M) : M, o.material, recOf);
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M4); put(M4.premultiply(o.matrixWorld).clone()); } else put(o.matrixWorld);
    });
    return soup;
  };
  // ---- a model that stands in many places: its own file, its places in another
  const model = async (kind, name, soup, T, more = {}) => {
    const file = `modele/${kind}/${slug(name).toLowerCase()}.glb`, glb = newGlb('../../'), nm = names.of(plain(name));
    const mesh = glb.mesh(nm, primsOf(flat(soup))); if (mesh < 0) return null;
    glb.node({ name: nm, mesh, extras: { grup: kind } });
    const e = { nume: nm, fel: kind, ...(await save(file, glb)), ...more };
    if (T) {
      const A = new Float32Array(T.length * 10), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      T.forEach((M, i) => { M.decompose(p, q, s); A.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z].map(v => Math.round(v * 4096) / 4096), i * 10); });
      e.instante = { fisier: `instante/${slug(name).toLowerCase()}.bin`, numar: T.length, format: 'float32: px py pz qx qy qz qw sx sy sz' };
      await sink.write(e.instante.fisier, new Blob([A]));
    }
    manifest.modele.push(e);
    return e;
  };

  // ------------------------------------------------------------------ what is tagged: the houses, streets, landmarks...
  const groups = new Map(), models = new Map();
  S.traverse(o => {
    const t = o.userData.tag; if (!t || !o.isMesh) return;
    seen.add(o);
    if (t.model) { if (!models.has(t.model)) models.set(t.model, []); models.get(t.model).push(o); return; }
    if (!groups.has(t.group)) groups.set(t.group, new Map());
    const g = groups.get(t.group), k = t.id + (t.cx === undefined ? '' : `|${t.cx}|${t.cz}`);
    if (!g.has(k)) g.set(k, { t, list: [] });
    g.get(k).list.push(o);
  });
  for (const [group, objs] of groups) {
    const base = FILES[group] ?? slug(group).toLowerCase();
    if (!want(base)) continue;
    const glb = newGlb(), split = group === 'Locuri', round = ROUGH.has(group) ? FAR : undefined; let n = 0;
    for (const { t, list } of objs.values()) {
      const soup = new Soup(), rec = recFor(plain(t.name));
      for (const o of list) soup.add(o.geometry, o.matrixWorld, o.material, rec);
      if (!soup.tris) continue;
      const lab = plain(t.name) + (t.cx === undefined ? '' : ` ${t.cx} ${t.cz}`);
      if (split) {
        // a landmark: its parent at its foot, its pieces under it, each named by what it is mostly made of
        const at = t.at ?? foot(soup), kids = [];
        at.rot ??= 0;
        for (const p of pieces(flat(soup))) {
          const pv = foot(p.soup), nm = names.of(`${lab} - ${what(p.main)}`);
          const mesh = glb.mesh(nm, primsOf(p.soup.local(pv))); if (mesh < 0) continue;
          kids.push(glb.node({ name: nm, mesh, translation: [pv.x - at.x, pv.y - at.y, pv.z - at.z], root: false, extras: { grup: group, loc: t.name, ...(p.ground ? { sol: 1 } : {}) } })); n++;
        }
        glb.node({ name: names.of(lab), at: { x: at.x, y: at.y, z: at.z }, children: kids, extras: { grup: group, eticheta: t.name } });
      } else {
        const s = flat(soup), at = t.at ? { rot: 0, ...t.at } : t.cx !== undefined ? { x: t.cx, y: 0, z: t.cz, rot: 0 } : foot(s), prims = primsOf(s.local(at), round);
        // (a square km of far houses has more colours than the 64 materials a Nanite mesh may hold: its walls, its roofs)
        const parts = group === 'Case departe' ? [['pereti', prims.filter(p => WALL.test(p.rec.name))], ['acoperisuri', prims.filter(p => !WALL.test(p.rec.name))]] : [['', prims]];
        for (const [tail, ps] of parts) {
          const nm = names.of(lab + (tail && ' ' + tail)), mesh = glb.mesh(nm, ps); if (mesh < 0) continue;
          glb.node({ name: nm, mesh, at, extras: { grup: group, eticheta: t.name, ...(t.osm ? { osm: t.osm } : {}) } }); n++;
        }
      }
      await breathe();
    }
    if (n) { manifest.scena.push({ grup: group, ...(await save(`scena/${base}.glb`, glb)), obiecte: n }); log(`${group}: ${n} obiecte, ${(glb.tris / 1e3).toFixed(0)} mii de triunghiuri (${el()})`); }
  }
  if (want('stalpi')) for (const [key, list] of models) {
    const m = TAG.models.get(key), soup = new Soup(); if (!m?.T.length) continue;
    for (const o of list) soup.add(o.geometry, o.matrixWorld, o.material, recFor(plain(m.name)));
    await model('stalpi', m.name, soup, m.T);
  }

  // (season.js) how far a broadleaf standing at (x, z) has turned: 0 green, 1 turning, 2 and 3 its two autumn colours; each
  // is a model of its own, its leaves split among green, half turned and turned as the game's shader does by their place
  const TURN = ['', ' in parguire', ' toamna A', ' toamna B'], MID = [0.2, 0.47, 0.76, 0.76];
  const turnOf = (key, x, z) => {
    if (!PAL[key] || !SEASON.uAutumn.value) return 0;
    const f = (v) => v - Math.floor(v), K = f(Math.sin(Math.floor(x * 2) * 12.9898 + Math.floor(z * 2) * 78.233) * 43758.5453), s = SEASON.uAutumn.value * PAL[key][2] + (K - 0.5) * 0.75;
    return s < 0.3 ? 0 : s < 0.62 ? 1 : f(K * 7.13) < 0.5 ? 2 : 3;
  };
  const leaves = (soup, m, place, v, turn) => {
    if (!turn) return soup;
    const how = turn === 3 ? 'B' : 'A', K = 0.5 + (MID[turn] - SEASON.uAutumn.value * PAL[m.userData.autumn][2]) / 0.75, sm = (a, b, q) => { const t = Math.max(0, Math.min(1, (q - a) / (b - a))); return t * t * (3 - 2 * t); };
    return soup.sorted((a, t) => {
      const o = (t & ~1) * 9, p = a.p.a, c = [0, 1, 2].map(i => (p[o + i] + p[o + 3 + i] + p[o + 6 + i]) / 3);
      const n = 0.5 + 0.25 * (Math.sin(c[0] * 1.7 + c[1] * 0.9 + K * 40) + Math.sin(c[2] * 1.5 - c[1] * 1.2 + K * 17)), s = MID[turn] + (n - 0.5) * 0.45, f = 0.25 * sm(0.25, 0.55, s) + 0.75 * sm(0.55, 0.9, s);
      return f < 0.15 ? a.rec : looks.autumn(m, place, v, how, f > 0.55);
    });
  };
  const merge = (...soups) => { const out = soups[0]; for (const q of soups.slice(1)) for (const a of q.b.values()) { const b = out.bucket(a.rec); for (const g of ['p', 'n', 'u']) { b[g].room(a[g].n); b[g].a.set(a[g].view(), b[g].n); b[g].n += a[g].n; } } return out; };

  // ------------------------------------------------------------------ the street's own plants and grass
  if (want('plante')) {
    const types = game.street?.forest?.types ?? new Map(), up = new THREE.Vector3(0, 1, 0);
    for (const [type, t] of types) {
      const key = (t.ims ?? []).map(im => im.material.userData.autumn).find(Boolean), I = new THREE.Matrix4(), by = [[], [], [], []];
      for (const im of t.ims ?? []) seen.add(im);
      for (const q of t.list) by[turnOf(key, q[0], q[2])].push(q);
      for (const [turn, list] of by.entries()) {
        if (!list.length) continue;
        const soup = new Soup();
        for (const im of t.ims ?? []) { const m = im.material, v = m.alphaTest > 0 ? { key: 'frunza', kind: 'leaf' } : null; merge(soup, leaves(new Soup().add(im.geometry, I, m, recFor(type, () => v)), m, type, v, m.userData.autumn ? turn : 0)); }
        if (soup.tris) await model('plante', (PLANT_RO[type] ?? 'Planta ' + type) + TURN[turn], soup, list.map(([x, y, z, r, s]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, r), new THREE.Vector3(s, s, s))));
      }
    }
    // the drawn grass: its few clumps, and where each stands
    const by = new Map();
    for (const o of S.children) if (o.isInstancedMesh && o.userData.cz !== undefined && !o.userData.ueSkip) { seen.add(o); const k = shapeOf(o.geometry); if (!by.has(k)) by.set(k, { o, T: [] }); for (let i = 0; i < o.count; i++) { const M = new THREE.Matrix4(); o.getMatrixAt(i, M); by.get(k).T.push(M.premultiply(o.matrixWorld)); } }
    let i = 0;
    for (const { o, T } of by.values()) await model('iarba', `Smoc de iarba ${++i}`, new Soup().add(o.geometry, new THREE.Matrix4(), o.material, recFor('Iarba', () => ({ key: 'smoc', name: 'Fire de iarba', kind: 'leaf', color: new THREE.Color(0x6f8a3c) }))), T);
    log(`plante si iarba: ${manifest.modele.filter(m => m.fel === 'plante' || m.fel === 'iarba').length} modele (${el()})`);
  }

  // ------------------------------------------------------------------ the trees: models, then every tree of the map and of its woods
  if (want('copaci') && game.geoWorld?.trees?.exportData) {
    const D = game.geoWorld.trees.exportData, used = new Map(), recs = [], Y0 = -200, SZ = 2 / 255;
    const put = (set, ty, x, y, z, rot, s) => {
      const nv = D.variants[ty]?.length ?? 1, id = ty * 8 + (PAL[D.TYPES[ty].leaf] ? turnOf(D.TYPES[ty].leaf, x, z) : nv > 1 ? D.varOf(ty, x, z) % nv : 0), i = Math.floor(x / 1000), j = Math.floor(z / 1000), k = set + '|' + id + '|' + i + '|' + j;
      let g = used.get(k); if (!g) used.set(k, g = { set, id, i, j, G: new Grow(Uint8Array, 512) });
      const u = (v) => { const q = Math.max(0, Math.min(65535, Math.round(v))); g.G.push(q & 255); g.G.push(q >> 8); };
      g.G.room(8); u((x - i * 1000) / 1000 * 65535); u((y - Y0) / 0.02); u((z - j * 1000) / 1000 * 65535);
      g.G.push(Math.round((((rot % 6.283185307) + 6.283185307) % 6.283185307) / 6.283185307 * 255) & 255); g.G.push(Math.max(1, Math.min(255, Math.round(s / SZ))));
    };
    const n = { harta: D.count, padure: 0, arbusti: 0 };
    for (let k = 0; k < D.count; k++) put('harta', D.TY[k], D.X[k], D.Y[k], D.Z[k], D.R[k], D.S[k]);
    for (let z = -FOREST; z < FOREST; z += 250) {
      eachForestTree(-FOREST, z, FOREST, z + 250, (x, zz, ty, s, rot) => { put('padure', ty, x, heightAt(x, zz) - 0.12, zz, rot, s); n.padure++; });
      eachShrub(-FOREST, z, FOREST, z + 250, (x, zz, ty, s, rot) => { put('arbusti', ty, x, heightAt(x, zz) - 0.05, zz, rot, s); n.arbusti++; });
      await breathe();
    }
    const ids = [...new Set([...used.values()].map(g => g.id))].sort((a, b) => a - b), parts = []; let off = 0;
    for (const id of ids) {
      const ty = id >> 3, t = D.TYPES[ty] ?? TREE_TYPES[ty], turn = PAL[t.leaf] ? id & 7 : 0, nv = D.variants[ty]?.length ?? 1, tint = new THREE.Color(t.tint ?? 0xffffff), soup = new Soup(), I = new THREE.Matrix4();
      for (const [g, m] of (D.variants[ty]?.[(id & 7) % nv] ?? D.models[ty]).parts) {
        if (m.userData.core) continue;
        const v = m.userData.bark ? null : { key: 'frunza' + tint.getHexString(), tint, kind: 'leaf' };
        merge(soup, leaves(new Soup().add(g, I, m, recFor(t.name, () => v)), m, t.name, v, m.userData.autumn ? turn : 0));
      }
      const e = await model('copaci', (TREE_RO[ty] ?? t.name) + TURN[turn], soup, null, { inaltime: t.H });
      if (!e) continue;
      const list = [...used.values()].filter(g => g.id === id);
      e.copaci = list.map(g => { parts.push(g.G.view()); const r = [g.set, g.i, g.j, off, g.G.n / 8]; off += g.G.n / 8; return r; });
      recs.push(e.nume);
    }
    await sink.write('instante/copaci.bin', new Blob(parts));
    manifest.copaci = { fisier: 'instante/copaci.bin', numar: n, modele: recs, format: `8 octeti: uint16 x, y, z, uint8 rot, scara. In patratul (i, j) de 1 km: x = (i + ux/65535)*1000, y = uy*0.02 ${Y0}, z = (j + uz/65535)*1000, rot = r/255*2pi in jurul +Y, scara = s*2/255`, randuri: '[set, i, j, primul, cati]', raza_padure: FOREST };
    log(`copaci: ${ids.length} modele; ${n.harta} de pe harta, ${n.padure} in paduri, ${n.arbusti} arbusti (${el()})`);
  }

  // ------------------------------------------------------------------ the cars: each make once, its wheels and doors' glass apart
  if (want('masini')) {
    const makes = new Map(), users = new Map();
    // (what several makes are painted with: 'Auto', not the first one's name)
    for (const v of game.vehicles ?? []) v.car?.group?.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) { if (!users.has(m)) users.set(m, new Set()); users.get(m).add(v.car.model?.name ?? v.name); } });
    for (const v of game.vehicles ?? []) {
      const c = v.car, g = c?.group; if (!g) continue;
      const wasFar = !!c.far?.visible; c.setFar?.(false); c.setWheels?.(0, 0); g.updateMatrixWorld(true);
      const paint = [].concat(...[c.bodyPivot].flatMap(b => b.children.filter(o => o.isMesh && o !== c.far && o !== c.cap && o !== c.glass).map(o => o.material))).find(m => m.isMeshPhysicalMaterial && m.clearcoat > 0.01);
      const key = c.model?.name ?? v.name; let k = makes.get(key);
      if (!k) {
        k = { nume: names.of(plain(key)), paint }; makes.set(key, k);
        const inv = g.matrixWorld.clone().invert(), glb = newGlb('../../'), kids = [], place = plain(key);
        const own = (m) => (m === paint ? { key: 'caroserie|' + key, name: 'Vopsea auto ' + place, kind: 'paint', apart: key } : null);
        const car = (pl, pick) => { const mine = recFor(pl, pick), all = recFor('Auto', pick); return (m) => ((users.get(m)?.size ?? 0) > 1 ? all : mine)(m); };
        const no = new Set([c.far, c.cap, c.blob]), part = (nm, soup, at) => { if (!soup.tris) return; const pv = at ?? { x: 0, y: 0, z: 0 }, name = names.of(`${k.nume} - ${nm}`), mesh = glb.mesh(name, primsOf(flat(soup).local(pv))); if (mesh >= 0) kids.push(glb.node({ name, mesh, translation: [pv.x, pv.y, pv.z], root: false })); };
        const under = (o, top) => { for (let q = o; q; q = q.parent) if (q === top) return true; return false; };
        const sel = (f, pl = place) => gather(g, new Soup(), car(pl, own), { inv, skip: (o) => no.has(o) || o.material?.isShaderMaterial || !f(o) });
        // the three meshes that hold the four wheels (cars.js fourOf)
        const w4 = c.setWheels ? g.children.filter(o => o.isMesh && o !== c.blob && !Array.isArray(o.material)).slice(0, 3) : [];
        if (c.wheels?.length === 4 && w4.length === 3) for (let i = 0; i < 4; i++) {
          const w = c.wheels[i], soup = new Soup(), pv = w.pivot.position;
          for (const o of w4) { seen.add(o); const q = o.geometry.attributes.position.count / 4; soup.add(o.geometry, new THREE.Matrix4(), o.material, car('Roata', own), i * q, (i + 1) * q); }
          part(`Roata ${w.front ? 'fata' : 'spate'} ${w.side < 0 ? 'stanga' : 'dreapta'}`, soup, { x: pv.x, y: pv.y, z: pv.z });
        }
        const st = c.cabin?.steer, cab = c.cabin?.group;
        if (st) { const p = new THREE.Vector3().setFromMatrixPosition(st.matrixWorld).applyMatrix4(inv); part('Volan', sel(o => under(o, st), 'Interior auto'), { x: p.x, y: p.y, z: p.z }); }
        if (c.glass) part('Geamuri', sel(o => o === c.glass));
        if (cab) part('Interior', sel(o => under(o, cab), 'Interior auto'));
        part('Caroserie', sel(() => true));
        glb.node({ name: k.nume, children: kids, extras: { grup: 'masini' } });
        k.e = { nume: k.nume, ...(await save(`modele/masini/${slug(key).toLowerCase()}.glb`, glb)), vopsea: 'Vopsea auto ' + place, locuri: [] };
        manifest.masini.push(k.e);
      } else g.traverse(o => seen.add(o));
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); g.matrixWorld.decompose(p, q, s);
      k.e.locuri.push({ nume: plain(v.name), p: [p.x, p.y, p.z].map(r3), q: [q.x, q.y, q.z, q.w].map(r5), ...(paint ? { culoare: [paint.color.r, paint.color.g, paint.color.b].map(r5), metal: r3(paint.metalness), rugozitate: r3(paint.roughness) } : {}) });
      if (wasFar) c.setFar(true);
      await breathe();
    }
    log(`masini: ${makes.size} modele, ${manifest.masini.reduce((a, m) => a + m.locuri.length, 0)} parcate (${el()})`);
  }

  // ------------------------------------------------------------------ the bunker, the pumping units, the range and the like: what the game moves or builds later
  if (want('alte')) {
    const glb = newGlb(); let n = 0;
    // at.rot: the parent turned as the thing is, its pieces straight in its own frame. A mesh's userData.part: its name; on a
    // group (a door, a lid): a piece of its own, its origin at the hinge
    const inPieces = (label, roots, opt = {}) => {
      const one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), home = opt.at ? new THREE.Matrix4().compose(new THREE.Vector3(opt.at.x, opt.at.y, opt.at.z), new THREE.Quaternion().setFromAxisAngle(up, opt.at.rot ?? 0), one) : null, inv = home?.clone().invert() ?? null;
      const no = (o) => o.material?.isShaderMaterial || (o.material?.isMeshBasicMaterial && o.material.transparent) || opt.skip?.(o), kids = [], parts = new Set(), hinges = [];
      for (const r of roots) r?.traverse(o => { if (o.isMesh) parts.add(o.userData.part); else if (o.userData.part) hinges.push(o); });
      const put = (nm, p, at, q) => { const mesh = glb.mesh(nm, primsOf(p)); if (mesh < 0) return; kids.push(glb.node({ name: nm, mesh, translation: at.map(r5), ...(q ? { rotation: [q.x, q.y, q.z, q.w].map(r6) } : {}), root: false, extras: { grup: 'Alte lucruri' } })); n++; };
      for (const h of hinges) {
        h.updateWorldMatrix(true, true);
        const soup = gather(h, new Soup(), recFor(label), { inv: h.matrixWorld.clone().invert(), skip: no }), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
        if (!soup.tris) continue;
        (inv ? new THREE.Matrix4().multiplyMatrices(inv, h.matrixWorld) : h.matrixWorld).decompose(p, q, s); put(names.of(`${label} - ${h.userData.part}`), flat(soup), [p.x, p.y, p.z], q);
      }
      for (const part of parts) {
        const soup = new Soup(); for (const r of roots) if (r) gather(r, soup, recFor(label), { inv, skip: (o) => no(o) || o.userData.part !== part });
        if (!soup.tris) continue;
        const at = opt.at ?? (opt.at0 ??= foot(soup)), o = opt.at ? { x: 0, y: 0, z: 0 } : at;
        for (const p of opt.whole ? [{ soup: flat(soup) }] : pieces(flat(soup), opt)) { const pv = foot(p.soup); put(names.of(opt.whole ? label + ' model' : `${label} - ${part ?? what(p.main)}`), p.soup.local(pv), [pv.x - o.x, pv.y - o.y, pv.z - o.z]); }
      }
      const at = opt.at ?? opt.at0; if (kids.length) glb.node({ name: names.of(label), at: { x: at.x, y: at.y, z: at.z, rot: at.rot ?? 0 }, children: kids, extras: { grup: 'Alte lucruri' } });
    };
    // the same hierarchy as in the game, so what turns still has its axis; call(o, its parent's name): a part's name
    const moving = (label, root, call, to = glb, home = false) => {
      root.updateMatrixWorld(true);
      const walk = (o, nm) => {
        const soup = new Soup(), kids = [];
        const meshes = o.children.filter(c => c.isMesh); if (o.isMesh) meshes.unshift(o);
        for (const m of meshes) { if (seen.has(m) || m.isSkinnedMesh) continue; seen.add(m); if (m.material?.isShaderMaterial || m.material?.isMeshBasicMaterial) continue; m.updateMatrix(); soup.add(m.geometry, m === o ? new THREE.Matrix4() : m.matrix, m.material, recFor(label)); }
        for (const c of o.children) if (!c.isMesh && c.children.length) kids.push(walk(c, `${label} - ${call(c, nm.slice(label.length + 3))}`));
        const name = names.of(nm), mesh = soup.tris ? to.mesh(name, primsOf(flat(soup))) : -1; n++;
        const root0 = o === root; let p = o.position, q = o.quaternion, s = o.scale;
        if (root0) { p = new THREE.Vector3(); q = new THREE.Quaternion(); s = new THREE.Vector3(1, 1, 1); if (!home) o.matrixWorld.decompose(p, q, s); }   // (scaled as it stands: the pumps)
        return to.node({ name, ...(mesh >= 0 ? { mesh } : {}), translation: [p.x, p.y, p.z].map(r5), rotation: [q.x, q.y, q.z, q.w].map(r6), ...(s.x !== 1 || s.y !== 1 || s.z !== 1 ? { scale: [s.x, s.y, s.z].map(r5) } : {}), children: kids, root: root0, extras: { grup: 'Alte lucruri' } });
      };
      walk(root, label);
    };
    const alive = async (label, root, call) => {
      const g = newGlb('../../'), k = n; moving(label, root, call, g, true); n = k;
      manifest.modele.push({ nume: label, fel: 'fapturi', ...(await save(`modele/fapturi/${slug(label).toLowerCase()}.glb`, g)) });
    };
    const bk = game.bunker;
    if (bk?.group) {
      inPieces('Buncar', [bk.group], { at: { x: bk.x, y: bk.gy, z: bk.z, rot: bk.rot }, reach: 0.03, span: 7, crumb: 0.5, shell: 2.4 });
      const c = Math.cos(bk.rot), si = Math.sin(bk.rot);
      for (const [i, [x, y, z, power, r, g, b]] of bk.lamps.entries()) manifest.lumini.push({ nume: `Lumina buncar ${i + 1}`, p: [bk.x + x * c + z * si, bk.gy + y, bk.z - x * si + z * c].map(r3), culoare: [r, g, b], tarie: power });
    }
    const L = (game.geoWorld?.landmarks ?? []).filter(l => l?.animate);
    for (const l of L) {
      if (l.units) l.units.forEach((u, i) => moving('Unitate de pompare ' + (i + 1), u.group, (o) => (o.position.y > 4 ? 'balansier' : 'manivela')));
      if (l.type === 'magazie') l.rack?.forEach((g, i) => inPieces('Arma din rastel ' + (i + 1), [g], { whole: true }));
      else inPieces(l.type === 'releu' ? 'Tabloul postului trafo' : 'Balta de la sonde', (l.groups ?? []).filter(g => !l.units?.some(u => u.group === g)), {});
    }
    if (game.megafon?.group) inPieces('Megafon', [game.megafon.group], { whole: true });
    if (game.tuner?.prop) inPieces('Cutia de diagnoza', [game.tuner.prop], { whole: true });
    if (game.range?.group) inPieces('Poligon de tir', [game.range.group]);
    if (game.campfire?.group) inPieces('Foc de tabara', [game.campfire.group], { whole: true });
    if (game.longGuns?.glock?.lying) inPieces('Pistol', [game.longGuns.glock.lying], { whole: true });
    for (const [i, d] of (game.dogs?.dogs ?? []).entries()) { const g = d.group ?? d.grp ?? d.g; if (g?.isObject3D) await alive('Caine ' + (i + 1), g, (o) => (o.position.z > 0 ? 'cap' : 'coada')); }
    // (a walker faces +z: the right hand is at -x)
    const limb = (o, up) => (!up ? 'corp' : /^coapsa/.test(up) ? up.replace('coapsa', 'gamba') : /^brat/.test(up) ? up.replace('brat', 'antebrat') : /^antebrat/.test(up) ? 'plasa' : (o.position.y > 1.2 ? 'brat' : 'coapsa') + (o.position.x < 0 ? ' dreapta' : ' stanga'));
    const w0 = (Array.isArray(game.walkers) ? game.walkers : game.walkers?.list ?? []).find(w => w.root?.isObject3D); if (w0) await alive('Trecator', w0.root, limb);
    if (n) { manifest.scena.push({ grup: 'Alte lucruri', ...(await save('scena/alte.glb', glb)), obiecte: n }); log(`alte lucruri: ${n} (${el()})`); }
  }

  // ------------------------------------------------------------------ the ground, the water, the relief to the horizon
  if (want('teren')) {
    const hv = HOLE.uHole.value, hr = HOLE.uHoleRot.value, hole = hv.z > 0 ? { x: hv.x, z: hv.y, hw: hv.z, hd: hv.w, c: hr.x, s: hr.y } : null, ground = { name: 'Teren', kind: 'teren' };
    for (const [near, file, ortho, splat, ext] of [[true, 'teren/teren_5m.glb', 'ortho.jpg', 'splat.png', GEO.ext], [false, 'teren/teren_10m.glb', 'ortho_w.jpg', 'splat_w.png', GEO.worldExt]]) {
      const glb = new Glb(() => ({ name: ground.name + (near ? ' 5 m' : ' 10 m'), pbrMetallicRoughness: { baseColorTexture: { index: glb.texture('texturi/' + ortho, true) }, metallicFactor: 0, roughnessFactor: 0.97 }, extras: { fel: 'teren' } })), rec = {}; let n = 0;
      for (const lod of S.children) {
        if (!lod.isLOD || lod.userData.ue?.kind !== 'terrainLod') continue;
        const m = lod.levels[0].object, isNear = (m.material.userData.ue?.ext ?? 0) === GEO.ext; if (isNear !== near) continue;
        lod.updateMatrixWorld(true); lod.traverse(o => seen.add(o));
        const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, e = m.matrixWorld.elements, inner = g.userData.inner ?? g.index.count, I0 = g.index.array.subarray(0, inner);
        // its own vertices (the skirts' left out), its origin in the middle of its square
        const b = new THREE.Box3(); const map = new Int32Array(P.count).fill(-1); let k = 0;
        for (let i = 0; i < inner; i++) map[I0[i]] = 0;
        for (let i = 0; i < P.count; i++) if (map[i] === 0) { map[i] = k++; b.expandByPoint(new THREE.Vector3(P.getX(i) + e[12], 0, P.getZ(i) + e[14])); }   // (in the grid's order: it packs best)
        const cx = Math.round((b.min.x + b.max.x) / 2), cz = Math.round((b.min.z + b.max.z) / 2), oP = new Float32Array(k * 3), oN = new Float32Array(k * 3), oU = new Float32Array(k * 2);
        for (let i = 0; i < P.count; i++) {
          const j = map[i]; if (j < 0) continue;
          const x = P.getX(i) + e[12], z = P.getZ(i) + e[14];
          oP[j * 3] = Math.round((x - cx) * 1024) / 1024; oP[j * 3 + 1] = Math.round((P.getY(i) + e[13]) * 256) / 256; oP[j * 3 + 2] = Math.round((z - cz) * 1024) / 1024;
          const nx = Math.round(N.getX(i) * 128), ny = Math.round(N.getY(i) * 128), nz = Math.round(N.getZ(i) * 128), nl = Math.hypot(nx, ny, nz) || 1;
          oN[j * 3] = nx / nl; oN[j * 3 + 1] = ny / nl; oN[j * 3 + 2] = nz / nl;
          oU[j * 2] = Math.round((x + ext) / (2 * ext) * 65536) / 65536; oU[j * 2 + 1] = Math.round((z + ext) / (2 * ext) * 65536) / 65536;
        }
        let prim = { rec, P: oP, N: oN, U: oU, C: null, I: k < 65535 ? Uint16Array.from(I0, i => map[i]) : Uint32Array.from(I0, i => map[i]) };
        if (hole && Math.abs(hole.x - cx) < 700 && Math.abs(hole.z - cz) < 700) prim = cutHole(prim, { ...hole, x: hole.x - cx, z: hole.z - cz });
        const nm = names.of(`Teren ${near ? '5m' : '10m'} ${cx} ${cz}`);
        glb.node({ name: nm, mesh: glb.mesh(nm, [prim]), at: { x: cx, y: 0, z: cz }, extras: { grup: 'Teren' } }); n++;
        await breathe();
      }
      if (n) (manifest.teren.bucati ??= []).push({ ...(await save(file, glb)), obiecte: n, pas: near ? 5 : 10, jumatate: ext, orto: 'texturi/' + ortho, splat: 'texturi/' + splat });
    }
    for (const f of ['ortho.jpg', 'ortho_w.jpg', 'splat.png', 'splat_w.png']) await sink.write('texturi/' + f, await (await fetch('assets/geo/' + f)).blob());
    // what the ground's shader mixes by the land cover (geo/terrain.js): the grass, soil and gravel close by
    const T = game.TEX, det = {}; for (const k of ['grass', 'soil', 'gravel', 'grassN', 'soilN', 'gravelN']) if (T[k]) det[k] = pics.file(T[k], /N$/.test(k) ? 'normal' : 'color').file;
    manifest.teren.amestec = { ...det, repetare_m: 2.6, nota: 'splat: R padure, G arabil, B pietris, restul iarba; aproape: iarba / pamant / pietris la 2,6 m (pamantul x0,8, pietrisul x1,3), departe fotografia din satelit; trecerea 35-420 m' };
    // a height map an Unreal Landscape can take: 1009 x 1009 at 5 m round the house, 16 bits
    {
      const n = 1009, st = 5, h = new Float32Array(n * n), x0 = -(n - 1) / 2 * st; let lo = Infinity, hi = -Infinity;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = heightAt(x0 + i * st, x0 + j * st); h[j * n + i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
      const mid = (lo + hi) / 2, zs = Math.ceil((hi - lo) / 510 * 100), px = new Uint8Array(n * n * 2);
      for (let i = 0; i < n * n; i++) { const v = Math.max(0, Math.min(65535, Math.round(32768 + (h[i] - mid) * 128 * 100 / zs))); px[i * 2] = v >> 8; px[i * 2 + 1] = v & 255; }
      await sink.write('teren/relief_1009.png', await png(px, n, n, 16));
      manifest.teren.landscape = { fisier: 'teren/relief_1009.png', marime: n, scara: [st * 100, st * 100, zs], pozitie: [x0 * 100, x0 * 100, Math.round(mid * 100)], nota: 'Landscape > Import from File; Scale si Location ca aici (cm)' };
    }
    log(`terenul: ${manifest.teren.bucati?.map(b => b.obiecte + ' bucati la ' + b.pas + ' m').join(', ')} (${el()})`);
  }
  if (want('apa')) {
    const glb = newGlb(); let n = 0;
    for (const w of S.children) {
      if (!w.isMesh || w.material?.userData?.ue?.kind !== 'water') continue;
      seen.add(w); w.updateMatrixWorld(true);
      const P = w.geometry.attributes.position, K = w.geometry.attributes.aKeep, tiles = new Map(), rec = looks.rec(new THREE.MeshPhysicalMaterial({ name: 'Apa', color: 0x2a3a34, roughness: 0.05, ior: 1.33, transparent: true, opacity: 0.8 }), 'Apa', { key: 'apa', name: 'Apa', kind: 'water' });
      const wn = pics.file(game.TEX.waterN, 'normal'); if (wn) rec.maps.normal = wn.file; rec.bump = 0.35; rec.plain = false;
      for (let i = 0; i < P.count; i += 3) {
        const poly = clip([0, 1, 2].map(t => [P.getX(i + t), P.getY(i + t), P.getZ(i + t), K ? K.getX(i + t) : 1]), (v) => v[3]);
        if (poly.length < 3) continue;
        const k = Math.floor(poly[0][0] / 1000) + ' ' + Math.floor(poly[0][2] / 1000); if (!tiles.has(k)) tiles.set(k, new Soup());
        const a = tiles.get(k).bucket(rec);
        for (let t = 1; t + 1 < poly.length; t++) for (const v of [poly[0], poly[t], poly[t + 1]]) { a.p.push(v[0]); a.p.push(v[1]); a.p.push(v[2]); a.n.push(0); a.n.push(1); a.n.push(0); a.u.push(v[0] / 9); a.u.push(v[2] / 9); }
      }
      for (const [k, soup] of tiles) { const [i, j] = k.split(' ').map(Number), at = { x: i * 1000 + 500, y: 0, z: j * 1000 + 500, rot: 0 }, nm = names.of(`Apa ${at.x} ${at.z}`), mesh = glb.mesh(nm, soup.local(at).prims()); if (mesh >= 0) { glb.node({ name: nm, mesh, at, extras: { grup: 'Apa' } }); n++; } }
    }
    manifest.apa = { ...(await save('teren/apa.glb', glb)), obiecte: n, normale: pics.file(game.TEX.waterN, 'normal')?.file };
  }
  if (want('zare')) {
    // the relief round the map (to 20, 100 and 300 km), lowered as the Earth curves away from a man at the house
    const glb = newGlb(), far = [], RE = 6371000 * 7 / 6; let i = 0;
    game.farScene?.traverse(o => { if (o.isMesh && o.userData.ue?.kind === 'far') far.push(o); });
    for (const o of far) {
      o.updateMatrixWorld(true);
      const nm = names.of(['Relief 8-20 km', 'Orizont 20-100 km', 'Orizont 100-300 km'][i++] ?? 'Relief'), rec = looks.rec(o.material, nm, { key: 'zare', color: new THREE.Color(1, 1, 1), name: nm, kind: 'far' });
      const p = new Soup().add(o.geometry, o.matrixWorld, o.material, () => rec).prims();
      for (const q of p) for (let k = 0; k < q.P.length; k += 3) { const d = q.P[k] * q.P[k] + q.P[k + 2] * q.P[k + 2]; q.P[k + 1] = Math.round((q.P[k + 1] - Math.max(0, d - 6.4e7) / (2 * RE)) * 8) / 8; q.P[k] = Math.round(q.P[k] * 8) / 8; q.P[k + 2] = Math.round(q.P[k + 2] * 8) / 8; }
      glb.node({ name: nm, mesh: glb.mesh(nm, p), extras: { grup: 'Zare' } });
    }
    if (far.length) manifest.zare = { ...(await save('teren/zare.glb', glb)), obiecte: far.length };
  }

  // ------------------------------------------------------------------ the wires: each span a line, and thin ribbons for Unreal
  if (want('fire')) {
    const lines = [], a = new THREE.Vector3(), b = new THREE.Vector3();
    S.traverse(o => {
      if (!o.isLineSegments || o.userData.ueSkip || !visible(o)) return;
      seen.add(o);
      const P = o.geometry.attributes.position; let cur = null;
      for (let i = 0; i + 1 < P.count; i += 2) {
        a.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(P, i + 1).applyMatrix4(o.matrixWorld);
        if (a.distanceToSquared(b) < 1e-8) continue;
        const l = cur?.[cur.length - 1];
        if (l && Math.abs(l[0] - a.x) + Math.abs(l[1] - a.y) + Math.abs(l[2] - a.z) < 0.004) cur.push([b.x, b.y, b.z]); else lines.push(cur = [[a.x, a.y, a.z], [b.x, b.y, b.z]]);
      }
    });
    const out = lines.map(l => thin(l, 0.05)), n = out.reduce((s, l) => s + l.length, 0), L = new Uint16Array(out.length), P = new Float32Array(n * 3); let k = 0;
    out.forEach((l, i) => { L[i] = l.length; for (const p of l) { P.set(p.map(v => Math.round(v * 1024) / 1024), k); k += 3; } });
    await sink.write('teren/fire_puncte.bin', new Blob([P])); await sink.write('teren/fire_lungimi.bin', new Blob([L]));
    const glb = newGlb(), rec = looks.rec(new THREE.MeshStandardMaterial({ name: 'Cablu aerian', color: 0x1c1c1c, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide }), 'Cablu'), tiles = new Map();
    for (const l of out) {
      const key = Math.floor(l[0][0] / 1000) + ' ' + Math.floor(l[0][2] / 1000); if (!tiles.has(key)) tiles.set(key, new Soup());
      const s = tiles.get(key).bucket(rec);
      for (let i = 0; i + 1 < l.length; i++) {
        const [p, q] = [l[i], l[i + 1]], dx = q[0] - p[0], dz = q[2] - p[2], h = Math.hypot(dx, dz) || 1, w = 0.011;
        for (const [sx, sy, sz] of [[-dz / h * w, 0, dx / h * w], [0, w, 0]]) {
          const c = [[p[0] - sx, p[1] - sy, p[2] - sz], [q[0] - sx, q[1] - sy, q[2] - sz], [q[0] + sx, q[1] + sy, q[2] + sz], [p[0] + sx, p[1] + sy, p[2] + sz]];
          for (const t of [0, 1, 2, 0, 2, 3]) { for (const v of c[t]) s.p.push(v); s.n.push(0); s.n.push(1); s.n.push(0); s.u.push(0); s.u.push(0); }
        }
      }
    }
    for (const [key, soup] of tiles) { const [i, j] = key.split(' ').map(Number), at = { x: i * 1000 + 500, y: 0, z: j * 1000 + 500, rot: 0 }, nm = names.of(`Fire ${at.x} ${at.z}`); glb.node({ name: nm, mesh: glb.mesh(nm, primsOf(soup.local(at), FAR)), at, extras: { grup: 'Fire' } }); }
    manifest.fire = { ...(await save('teren/fire.glb', glb)), linii: out.length, puncte: n, fisiere: ['teren/fire_puncte.bin (float32 x y z)', 'teren/fire_lungimi.bin (uint16, cate puncte are fiecare)'] };
    log(`fire: ${out.length} linii, ${n} puncte (din ${lines.reduce((s, l) => s + l.length, 0)}) (${el()})`);
  }

  // ------------------------------------------------------------------ the photos' viewpoints, where you start, the sun
  const groundAt = (x, z) => (game.world?.groundHeight ? game.world.groundHeight(x, z) : heightAt(x, z)), dirOf = (yaw, p) => [-Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p)].map(r5);
  for (const [k, v] of (game.views ?? []).entries()) {
    const n = +((v.label ?? '').match(/Poza (\d+)/)?.[1] ?? 0), y = groundAt(v.x, v.z) + (v.eye ?? (n && STREET_VIEW(n) ? 2.5 : 1.6));
    manifest.camere.push({ nume: plain(v.label ?? 'Punct ' + (k + 1)), p: [v.x, y, v.z].map(r3), spre: dirOf(v.yaw, v.pitch ?? 0), yaw: r5(v.yaw), pitch: r5(v.pitch ?? 0), fov: v.fov ?? 55 });
  }
  // the street lamps' heads (lamps.js: E = 280 / d^2, spread over the road), for a night of your own
  const LL = game.lampLight?.lamps ?? []; if (LL.length) { await sink.write('instante/lampi.bin', new Blob([Float32Array.from(LL.flatMap(l => [l.x, l.y, l.z].map(v => Math.round(v * 256) / 256)))])); manifest.lampi = { fisier: 'instante/lampi.bin', numar: LL.length, format: 'float32: x y z', culoare: [1, 0.78, 0.5], tarie: 280 }; }
  const v0 = game.views?.[0]; if (v0) manifest.start = { p: [v0.x, groundAt(v0.x, v0.z), v0.z].map(r3), yaw: r5(v0.yaw) };
  if (game.sun) manifest.soare = { spre_soare: game.sun.dir.toArray().map(r5), inaltime_grade: r3(game.sun.el * (Math.abs(game.sun.el) < 1.6 ? 180 / Math.PI : 1)), ora: game.hour, data: '26 septembrie' };

  const list = await pics.done();
  await sink.write('materials.json', new Blob([JSON.stringify({ materiale: looks.list.map(({ T: _t, flipV: _f, vcol: _v, plain: _p, ...r }) => r), texturi: list }, null, 1)]));
  // what is drawn in the game and is in none of the files
  const left = new Map();
  S.traverse(o => { if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && !seen.has(o)) { let q = o; while (q.parent && q.parent !== S) q = q.parent; const m = [].concat(o.material)[0], sk = q.userData.ueSkip ?? o.userData.ueSkip, z = new THREE.Vector3(); if (!sk && o.geometry) { o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); o.geometry.boundingBox.getSize(z); } const k = [q.name || q.type, o.type, m?.type, sk ?? `${m?.name || '#' + m?.color?.getHexString()} ${z.toArray().map(v => v.toFixed(1)).join('x')} la ${o.matrixWorld.elements.slice(12, 15).map(v => v.toFixed(0)).join()}`].join(' '); left.set(k, (left.get(k) ?? 0) + 1); } });
  if (looks.odd.size) manifest.nepotrivite = [...looks.odd];
  manifest.total = { materiale: looks.list.length, texturi: list.length, octeti_texturi: list.reduce((s, t) => s + (t.bytes ?? 0), 0), secunde: Math.round((performance.now() - t0) / 1000) };
  await sink.write('manifest.json', new Blob([JSON.stringify(manifest)]));
  log(`gata: ${looks.list.length} materiale, ${list.length} texturi (${(manifest.total.octeti_texturi / 1e6).toFixed(0)} MB) (${el()})`);
  return { manifest, left: [...left] };
}

const r3 = (v) => Math.round(v * 1e3) / 1e3, r5 = (v) => Math.round(v * 1e5) / 1e5, r6 = (v) => Math.round(v * 1e6) / 1e6;
const PLANT_RO = { bush: 'Tufa', lambEar: 'Urechea mielului', potPlant: 'Planta in ghiveci', flowers: 'Flori', heroBush: 'Tufa mare din curte', fruitTree: 'Pom din curte', spruce: 'Molidul din curte', sumac: 'Otetar', yucca: 'Iuca', broad: 'Copac de pe strada', walnut: 'Nucul din curte' };
// two geometries with the same corners are the same clump
const shapeOf = (g) => { const p = g.attributes.position.array; let h = 2166136261; for (let i = 0; i < p.length; i += 7) h = Math.imul(h ^ Math.round(p[i] * 1000), 16777619); return p.length + '|' + h; };
// a convex polygon's part where f(v) >= 0 (v: [x, y, z, ...], what it carries mixed along)
function clip(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push(a.map((v, k) => v + (b[k] - v) * t)); }
  }
  return out;
}
// the ground without the bunker's shaft: { x, z, hw, hd, c, s } the opening's middle, half sizes and turn (bunker.js)
function cutHole(p, h) {
  const P = [], N = [], U = [], I = [], used = new Map();
  const vert = (v) => { const k = v.map(q => Math.round(q * 8192)).join(); if (!used.has(k)) { used.set(k, P.length / 3); const l = Math.hypot(v[3], v[4], v[5]) || 1; P.push(v[0], v[1], v[2]); N.push(v[3] / l, v[4] / l, v[5] / l); U.push(v[6], v[7]); } return used.get(k); };
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (v) => { const dx = v[0] - h.x, dz = v[2] - h.z, lx = dx * h.c - dz * h.s, lz = dx * h.s + dz * h.c; return a ? a * lx - h.hw : b * lz - h.hd; });
  for (let t = 0; t < p.I.length; t += 3) {
    let rest = [0, 1, 2].map(k => { const i = p.I[t + k]; return [p.P[i * 3], p.P[i * 3 + 1], p.P[i * 3 + 2], p.N[i * 3], p.N[i * 3 + 1], p.N[i * 3 + 2], p.U[i * 2], p.U[i * 2 + 1]]; });
    const emit = (poly) => { if (poly.length < 3) return; const id = poly.map(vert); for (let k = 1; k + 1 < id.length; k++) if (id[0] !== id[k] && id[k] !== id[k + 1] && id[0] !== id[k + 1]) I.push(id[0], id[k], id[k + 1]); };
    if (rest.every(v => Math.hypot(v[0] - h.x, v[2] - h.z) > 20)) { emit(rest); continue; }
    for (const f of sides) { if (rest.length < 3) break; emit(clip(rest, f)); rest = clip(rest, (v) => -f(v)); }
  }
  return { ...p, P: Float32Array.from(P), N: Float32Array.from(N), U: Float32Array.from(U), I: P.length / 3 < 65535 ? Uint16Array.from(I) : Uint32Array.from(I) };
}
// a line without the points it passes within e metres of anyway (Douglas-Peucker)
function thin(l, e) {
  const keep = new Uint8Array(l.length); keep[0] = keep[l.length - 1] = 1;
  const go = (i, j) => {
    if (j - i < 2) return; const [a, b] = [l[i], l[j]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1; let m = 0, k = -1;
    for (let q = i + 1; q < j; q++) { const v = [l[q][0] - a[0], l[q][1] - a[1], l[q][2] - a[2]], s = (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / (L * L), r = Math.hypot(v[0] - s * d[0], v[1] - s * d[1], v[2] - s * d[2]); if (r > m) { m = r; k = q; } }
    if (m > e) { keep[k] = 1; go(i, k); go(k, j); }
  };
  go(0, l.length - 1);
  return l.filter((_, i) => keep[i]);
}
