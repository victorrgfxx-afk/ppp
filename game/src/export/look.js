import * as THREE from 'three';
import { Names, plain, slug } from './mesh.js';
import { PAL, hue } from '../season.js';

// (V137) The export's materials and pictures: every three.js material as one record (a name one can read, the PBR numbers
// of glTF, its picture files), the same look only once. The game's own shaders come out as what they show: the facades'
// wall mask, the photos that light themselves, the leaves that let light through.

// ---- the pictures: 'texturi/<name>.jpg' (opaque) or .png (with transparency), each image once, upright
const RO_TEX = {
  asphalt: 'asfalt', concrete: 'beton', stone_wall: 'zid_piatra', knee_wall: 'zid_scund', facade_veranda: 'foto_fatada_veranda', facade_porch: 'foto_fatada_prispa', stone_cladding: 'placaj_piatra',
  ivy: 'iedera', roof_panels: 'foto_acoperis', rust_strip: 'rugina', wall_plaster: 'tencuiala_zid', stucco: 'tencuiala', wood: 'lemn', picket: 'sipci', grass: 'iarba', gravel: 'pietris', pavers: 'pavele',
  tiles: 'gresie', plinth: 'soclu', brick: 'caramida', roofMetal: 'tabla_vopsita', roofGalv: 'tabla_zincata', roofRust: 'tabla_ruginita', roofCorr: 'tabla_cutata', roofSeamFaded: 'tabla_faltuita_veche', roofTiles: 'tigla',
  chain: 'plasa_gard', leaves: 'frunze', leavesSmall: 'frunze_mici', leavesDense: 'frunze_dese', leavesAutumn: 'frunze_toamna', leavesPinnate: 'frunze_salcam', twigs: 'crengute', leavesBeech: 'frunze_fag',
  leavesHornbeam: 'frunze_carpen', leavesOak: 'frunze_stejar', fir: 'cetina', spruceAtlas: 'ramuri_molid', pineTuft: 'ace_pin', barkBeech: 'scoarta_fag', barkHornbeam: 'scoarta_carpen', barkOak: 'scoarta_stejar',
  barkRobinia: 'scoarta_salcam', barkBirch: 'scoarta_mesteacan', barkSpruce: 'scoarta_molid', barkPine: 'scoarta_pin', bark: 'scoarta', curtain: 'geam_perdea', blinds: 'geam_jaluzele', paint: 'vopsea', manhole: 'capac_canal',
  soil: 'pamant', forest: 'padure', galv: 'zinc', hammer: 'vopsea_ciocanita', noise: 'zgomot', facadeHouse: 'fatada_casa', facadeHouseB: 'fatada_casa_2', facadeBlock: 'fatada_bloc', facadeWood: 'fatada_lemn',
  facadeShingle: 'fatada_sindrila', facadeStamped: 'fatada_stampilata', facadeShingleP: 'perete_sindrila', facadeWoodP: 'perete_scanduri', facadeInd: 'fatada_hala', wallHouse: 'perete_tencuit', wallBlock: 'perete_bloc',
  wallWood: 'perete_lemn', wallStamped: 'perete_stampilat', track: 'sina_traverse', fencePicket: 'gard_sipci', fenceIron: 'gard_fier', fenceWoodOld: 'gard_lemn_vechi', water: 'apa', flowers: 'flori', doorMat: 'pres', horezu: 'farfurii_horezu',
  lattice: 'grilaj', houseNo10: 'nr_10', houseNo111: 'nr_111', houseNo12: 'nr_12',
};
export class Pictures {
  // TEX: the game's named textures; sink: { write(path, blob) }
  constructor(TEX, sink) {
    this.sink = sink; this.by = new Map(); this.names = new Names(); this.list = []; this.key = new Map(); this.jobs = [];
    for (const [k, t] of Object.entries(TEX)) if (t?.isTexture && t.image && !this.key.has(t.image)) this.key.set(t.image, k);
  }
  // kind: 'color' | 'normal' | 'data'; hint: a name when it has none
  file(t, kind, hint = 'textura') {
    const img = t.image;
    let e = this.by.get(img);
    if (!e) {
      const w = img.width ?? img.videoWidth, h = img.height ?? img.videoHeight;
      if (!w || !h) return null;
      const px = pixels(img, w, h); if (!px) return null;
      let k = this.key.get(img) ?? '', tail = '';
      for (const [end, name] of [['N', '_normal'], ['RM', '_rugozitate'], ['R', '_rugozitate']]) if (!tail && !RO_TEX[k] && k.endsWith(end) && (RO_TEX[k.slice(0, -end.length)] || /[a-z]$/.test(k.slice(0, -end.length)))) { k = k.slice(0, -end.length); tail = name; }
      const base = k ? (RO_TEX[k] ?? slug(k).toLowerCase()) + tail : slug(img.src && !img.src.startsWith('data:') ? img.src.split('/').pop().replace(/\.[a-z]+$/i, '') : hint).toLowerCase() + (kind === 'normal' ? '_normal' : kind === 'data' ? '_rugozitate' : '');
      let alpha = false; for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { alpha = true; break; }
      const name = this.names.of(base).replace(/ /g, '_');
      e = { file: `texturi/${name}.${alpha ? 'png' : 'jpg'}`, w, h, kind, alpha, px };
      this.by.set(img, e); this.list.push(e);
      this.jobs.push(this.write(e));
    }
    return e;
  }
  // a leaf's picture in grey: only its light and shade, the brightest leaf white; the colour is then the material's.
  // peak: how bright that leaf was; green: what colour the leaves were, for their brightness (season.js)
  grey(t, name) {
    const img = t.image, k = 'grey|' + (img.uuid ?? (img.uuid = crypto.randomUUID()));
    let e = this.by.get(k);
    if (!e) {
      const w = img.width, h = img.height, px = pixels(img, w, h), lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, Ls = [], L = new Float32Array(w * h), sum = [0, 0, 0]; let tot = 0;
      for (let i = 0; i < w * h; i++) {
        const r = lin(px[i * 4]), g = lin(px[i * 4 + 1]), b = lin(px[i * 4 + 2]), l = L[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        if (px[i * 4 + 3] > 128 && g > Math.max(r, b) * 1.05) { Ls.push(l); sum[0] += r; sum[1] += g; sum[2] += b; tot += l; }
      }
      Ls.sort((a, b) => a - b); const peak = Ls[Math.floor(Ls.length * 0.97)] || 0.3;
      for (let i = 0; i < w * h; i++) { const v = Math.min(1, L[i] / peak), s = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = s; }
      e = { file: `texturi/${this.names.of(slug(name).toLowerCase() + '_gri').replace(/ /g, '_')}.png`, w, h, kind: 'color', alpha: true, px, peak, green: sum.map(v => v / (tot || 1)) };
      this.by.set(k, e); this.list.push(e); this.jobs.push(this.write(e));
    }
    return e;
  }
  async write(e) {
    const { px, w, h } = e; e.px = null;
    let blob;
    if (e.alpha) { bleed(px, w, h); blob = await png(px, w, h); }
    else {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
      blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', e.kind === 'color' ? 0.92 : 0.95));
    }
    e.bytes = blob.size;
    await this.sink.write(e.file, blob);
  }
  async done() { await Promise.all(this.jobs); return this.list.map(({ file, w, h, kind, alpha, bytes }) => ({ file, w, h, kind, alpha, bytes })); }
}
// a picture's pixels, top row first (as its texture's top is: a DataTexture's first row is at v = 0, and stays there)
function pixels(img, w, h) {
  if (img.data) {
    const d = img.data, n = w * h, ch = d.length / n, f = d instanceof Float32Array ? 255 : d instanceof Uint16Array ? 1 / 257 : 1, o = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) { const r = d[i * ch] * f; o[i * 4] = r; o[i * 4 + 1] = ch > 1 ? d[i * ch + 1] * f : r; o[i * 4 + 2] = ch > 2 ? d[i * ch + 2] * f : r; o[i * 4 + 3] = ch > 3 ? d[i * ch + 3] * f : 255; }
    return o;
  }
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true });
  try { g.drawImage(img, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; } catch { return null; }
}
// the colour of what is cut away: its nearest leaf's, so no dark edge shows where the picture is drawn small
function bleed(px, w, h) {
  let todo = []; const has = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 24) has[i] = 1; else todo.push(i);
  for (let pass = 0; pass < 24 && todo.length; pass++) {
    const next = [], got = [];
    for (const i of todo) {
      const x = i % w, y = (i / w) | 0; let r = 0, g = 0, b = 0, n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = ((y + dy + h) % h) * w + (x + dx + w) % w; if (has[j]) { r += px[j * 4]; g += px[j * 4 + 1]; b += px[j * 4 + 2]; n++; } }
      if (n) { px[i * 4] = r / n; px[i * 4 + 1] = g / n; px[i * 4 + 2] = b / n; got.push(i); } else next.push(i);
    }
    for (const i of got) has[i] = 1;
    todo = next;
  }
  let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < w * h; i++) if (has[i]) { r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2]; n++; }
  if (n) for (const i of todo) { px[i * 4] = r / n; px[i * 4 + 1] = g / n; px[i * 4 + 2] = b / n; }
}
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (...bufs) => { let c = -1; for (const b of bufs) for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
// a PNG written by hand: a canvas would forget the colour under what is transparent. depth 16: one channel (a height map)
export async function png(px, w, h, depth = 8) {
  const bpp = depth === 16 ? 2 : 4, stride = w * bpp, rows = new Uint8Array((stride + 1) * h), src = new Uint8Array(px.buffer, px.byteOffset, px.byteLength);
  for (let y = 0; y < h; y++) {
    const o = y * (stride + 1), s = y * stride; rows[o] = y ? 2 : 1;
    for (let x = 0; x < stride; x++) rows[o + 1 + x] = src[s + x] - (y ? src[s - stride + x] : x >= bpp ? src[s + x - bpp] : 0);
  }
  const z = new Uint8Array(await new Response(new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const be = (v) => new Uint8Array([v >>> 24, v >>> 16, v >>> 8, v]), te = new TextEncoder();
  const chunk = (t, d) => { const n = te.encode(t); return [be(d.length), n, d, be(crc32(n, d))]; };
  const ihdr = new Uint8Array([...be(w), ...be(h), depth, depth === 16 ? 0 : 6, 0, 0, 0]);
  return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), ...chunk('IHDR', ihdr), ...chunk('IDAT', z), ...chunk('IEND', new Uint8Array(0))], { type: 'image/png' });
}

// ---- the materials
const RO_MAT = {
  asphalt: 'Asfalt', pavers: 'Pavele', curb: 'Bordura', concrete: 'Beton', gravel: 'Pietris', grassGround: 'Iarba (sol)', soil: 'Pamant', tiles: 'Gresie', plinthTile: 'Placi soclu', rustStrip: 'Banda ruginita', marking: 'Marcaj rutier',
  manhole: 'Capac de canal', stoneCladding: 'Placaj de piatra', stoneWall: 'Zid de piatra', facadePorch: 'Foto fatada cu prispa', facadeVeranda: 'Foto fatada cu veranda', kneeWall: 'Foto zid scund', stuccoTan: 'Tencuiala bej inchis', stuccoGray: 'Tencuiala gri',
  stuccoGrayLight: 'Tencuiala gri deschis', stuccoWhite: 'Tencuiala alba', stuccoCream: 'Tencuiala crem', stuccoPeach: 'Tencuiala piersica', stuccoYellow: 'Tencuiala galbena', stuccoGreen: 'Tencuiala verde', stuccoPink: 'Tencuiala roz', stuccoBeige: 'Tencuiala bej',
  wallPlaster: 'Zid tencuit', gateBoards: 'Scanduri de poarta', houseNo10: 'Numarul 10', houseNo111: 'Numarul 111', houseNo12: 'Numarul 12', doorMat: 'Pres', horezu: 'Farfurii de Horezu', lattice: 'Grilaj de lemn', rattan: 'Ratan', cushion: 'Perna',
  tablecloth: 'Fata de masa', umbrella: 'Umbrela', coco: 'Fibra de cocos', wicker: 'Rachita', clothesA: 'Rufe A', clothesB: 'Rufe B', clothesC: 'Rufe C', brick: 'Caramida', wood: 'Lemn', woodDark: 'Lemn inchis', woodLight: 'Lemn deschis', picket: 'Sipci',
  bark: 'Scoarta', barkBeech: 'Scoarta de fag', barkHornbeam: 'Scoarta de carpen', barkOak: 'Scoarta de stejar', barkRobinia: 'Scoarta de salcam', barkBirch: 'Scoarta de mesteacan', barkSpruce: 'Scoarta de molid', barkPine: 'Scoarta de pin',
  roofPhoto: 'Foto acoperis', roofMetalGray: 'Tabla gri', roofMetalBrown: 'Tabla maro', roofMetalRed: 'Tabla rosie', roofMetalGreen: 'Tabla verde', roofTiles: 'Tigla', galv: 'Zinc', blackMetal: 'Metal negru', gold: 'Auriu', greenMetal: 'Metal verde',
  tealMetal: 'Metal turcoaz', tealPanel: 'Panou turcoaz', mintPicket: 'Sipci verde menta', poleBlue: 'Stalp albastru', gasPipe: 'Teava de gaz', whitePVC: 'PVC alb', meterBox: 'Cutie de contor', darkPlastic: 'Plastic negru', concretePole: 'Stalp de beton',
  ceramicWhite: 'Ceramica alba', cable: 'Cablu', chain: 'Plasa de gard', shadeCloth: 'Plasa de umbrire', ivy: 'Iedera', terracotta: 'Teracota', pot: 'Ghiveci', lampGlass: 'Sticla de lampa', lampGlassC: 'Sticla de lampa C', red: 'Rosu', interiorDark: 'Interior intunecat',
  windowCurtain: 'Geam cu perdea', windowBlinds: 'Geam cu jaluzele', windowDark: 'Geam', leaves: 'Frunze', leavesSmall: 'Frunze mici', leavesDense: 'Frunze dese', leavesDark: 'Frunze inchise', leavesAutumn: 'Frunze de toamna', leavesPinnate: 'Frunze de salcam',
  leavesBeech: 'Frunze de fag', leavesHornbeam: 'Frunze de carpen', leavesOak: 'Frunze de stejar', fir: 'Cetina', pine: 'Ace de pin', sumac: 'Frunze de otetar', flowers: 'Flori', yucca: 'Iuca', firCore: 'Miez de brad', gutters: 'Jgheaburi', eaves: 'Streasina',
};
const TEXT_MAT = {
  stone_wall: 'Zid de piatra', knee_wall: 'Foto zid scund', facade_veranda: 'Foto fatada cu veranda', facade_porch: 'Foto fatada cu prispa', stone_cladding: 'Placaj de piatra', roof_panels: 'Foto acoperis', rust_strip: 'Banda ruginita', wall_plaster: 'Zid tencuit',
  stucco: 'Tencuiala', grass: 'Iarba (sol)', plinth: 'Soclu', roofCorr: 'Tabla cutata', curtain: 'Geam cu perdea', blinds: 'Geam cu jaluzele', paint: 'Vopsea', forest: 'Sol de padure', hammer: 'Vopsea ciocanita', wallHouse: 'Perete tencuit', wallBlock: 'Perete de bloc',
  wallWood: 'Perete de lemn', wallStamped: 'Perete stampilat', water: 'Apa', facadeHouse: 'Fatada casa', facadeHouseB: 'Fatada casa 2', facadeBlock: 'Fatada bloc', facadeWood: 'Fatada lemn', facadeShingle: 'Fatada sindrila', facadeStamped: 'Fatada stampilata', facadeInd: 'Fatada hala', facadeShingleP: 'Perete de sindrila',
  facadeWoodP: 'Perete de scanduri', roofGalv: 'Tabla zincata', roofMetal: 'Tabla vopsita', roofRust: 'Tabla ruginita', roofTiles: 'Tigla', roofSeamFaded: 'Tabla faltuita veche', track: 'Sine si traverse', fencePicket: 'Gard de sipci', fenceIron: 'Gard de fier', fenceWoodOld: 'Gard vechi de lemn',
};
const SHADE = 10;                                       // (of 255, on each channel)
const hex = (c) => '#' + c.getHexString();
const r4 = (v) => +(+v).toFixed(4);

export class Looks {
  constructor(TEX, pics) {
    this.pics = pics; this.names = new Names(); this.of = new Map(); this.sig = new Map(); this.list = []; this.odd = new Set(); this.shades = new Map();
    this.key = new Map(); for (const [k, t] of Object.entries(TEX)) if (t?.isTexture && t.image && !this.key.has(t.image)) this.key.set(t.image, k);
  }
  // place: what the material is on, to name what has no name. v: { key, tint (multiplies), color, kind, name, alpha }
  rec(m, place = '', v = null) {
    const id = v ? m.uuid + '|' + v.key : m.uuid;
    if (this.of.has(id)) return this.of.get(id);
    const T0 = m.map ?? m.normalMap ?? m.roughnessMap ?? m.alphaMap ?? m.emissiveMap ?? null;
    const mapOf = (t, kind) => (t && t.image && !t.isVideoTexture && !t.isRenderTargetTexture ? this.pics.file(t, kind, place || m.name || 'textura') : null);
    const basic = !!m.isMeshBasicMaterial, phys = !!m.isMeshPhysicalMaterial, c = (m.color ?? new THREE.Color(1, 1, 1)).clone();
    if (v?.color) c.copy(v.color); if (v?.tint) c.multiply(v.tint);
    const cut = m.alphaTest > 0, see = !cut && m.transparent && (m.opacity < 0.995 || !!m.map || !!m.alphaMap), glass = see && !basic && m.metalness < 0.5 && !m.map || (phys && m.transmission > 0.01);
    const maps = {};
    const put = (k, t, kind) => { const e = mapOf(t, kind); if (e) maps[k] = e.file; return e; };
    const base = put('base', m.map, 'color'); put('normal', m.normalMap, 'normal'); put('orm', m.roughnessMap ?? m.metalnessMap, 'data');
    const em = m.emissive && !basic ? m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1) : new THREE.Color(0, 0, 0);
    if (basic) em.copy(c);
    if (em.r + em.g + em.b > 0.002) { if (basic ? m.map : m.emissiveMap) put('emissive', basic ? m.map : m.emissiveMap, 'color'); }
    // the picture's own transform goes into the UVs (three.js: uv' = matrix * uv); one that differs between a material's
    // pictures cannot
    let T = null;
    if (T0) { T0.updateMatrix(); const e = T0.matrix.elements; T = [e[0], e[3], e[6], e[1], e[4], e[7]].map(q => +q.toFixed(6)); if (T.every((q, i) => q === [1, 0, 0, 0, 1, 0][i])) T = null; }
    for (const t of [m.normalMap, m.roughnessMap, m.emissiveMap]) if (t && T0 && t !== T0 && (Math.abs(t.repeat.x - T0.repeat.x) > 1e-4 || Math.abs(t.repeat.y - T0.repeat.y) > 1e-4 || t.flipY !== T0.flipY)) this.odd.add(m.name || this.key.get(T0.image) || place);
    const key0 = m.customProgramCacheKey ? String(m.customProgramCacheKey()) : '';
    const r = {
      kind: v?.kind ?? (basic ? 'unlit' : glass ? 'glass' : phys && m.clearcoat > 0.01 ? 'paint' : m.userData.car ? 'car' : 'pbr'),
      color: [c.r, c.g, c.b].map(r4), opacity: r4(see ? m.opacity : 1), alpha: v?.alpha ?? (cut ? 'MASK' : see ? 'BLEND' : 'OPAQUE'), cutoff: r4(m.alphaTest || 0.5), two: m.side === THREE.DoubleSide,
      rough: r4(m.roughness ?? 1), metal: r4(m.metalness ?? 0), bump: r4(m.normalScale ? m.normalScale.x : 1), emissive: [em.r, em.g, em.b].map(r4),
      coat: r4(phys ? m.clearcoat : 0), coatRough: r4(phys ? m.clearcoatRoughness : 0), through: r4(phys ? m.transmission : 0), ior: r4(phys ? m.ior : 1.5),
      maps, clamp: !!(T0 && T0.wrapS === THREE.ClampToEdgeWrapping && T0.wrapT === THREE.ClampToEdgeWrapping), T, flipV: T0 ? T0.flipY !== false : true, vcol: !!m.vertexColors && !v?.color, mask: key0.startsWith('facadeMask'),
    };
    if (!Object.keys(maps).length) { r.T = null; r.flipV = true; r.clamp = false; r.plain = true; }
    if (r.alpha === 'MASK' && base && !base.alpha) r.alpha = 'OPAQUE';
    const sig = JSON.stringify(r) + (v?.apart ?? '');
    if (this.sig.has(sig)) { this.of.set(id, this.sig.get(sig)); return this.sig.get(sig); }
    // its name
    let n = v?.name ?? RO_MAT[m.name] ?? (m.name && !/^[a-z][A-Za-z]*\d*$/.test(m.name) ? m.name : '');
    if (!n) {
      const k = m.map ? this.key.get(m.map.image) : null, col = new THREE.Color(r.color[0], r.color[1], r.color[2]);
      if (k) n = TEXT_MAT[k] ?? RO_MAT[k] ?? plain(k);
      else if (m.map) n = (place ? place + ' ' : '') + 'imagine';
      else n = (r.kind === 'glass' ? 'Sticla' : r.kind === 'unlit' || em.r + em.g + em.b > 0.2 ? 'Lumina' : r.metal > 0.5 ? 'Metal' : 'Vopsea') + ' ' + hex(col);
      if (m.name) n = RO_MAT[m.name] ?? n;
      if (k && (c.r < 0.93 || c.g < 0.93 || c.b < 0.93)) n += ' ' + hex(c);
    }
    r.name = this.names.of(plain(n));
    this.sig.set(sig, r); this.of.set(id, r); this.list.push(r);
    return r;
  }
  // a broadleaf's leaves in autumn (season.js): how: 'A' or 'B', the colour it turns to; full: all of it, or on its way
  autumn(m, place, v, how, full) {
    const base = this.rec(m, place, v), key = m.userData.autumn, p = PAL[key]; if (!p || !m.map) return base;
    const id = ['toamna', base.name, how, full].join('|'); if (this.of.has(id)) return this.of.get(id);
    const e = this.pics.grey(m.map, RO_TEX[this.key.get(m.map.image)] ?? 'frunze'), H = hue(p[how === 'A' ? 0 : 1]), lum = 0.2126 * base.color[0] + 0.7152 * base.color[1] + 0.0722 * base.color[2];
    const c = [H.x, H.y, H.z].map((q, i) => r4(Math.min(1, e.peak * lum * (full ? q * H.w : e.green[i] * 0.62 + q * H.w * 0.38))));
    const r = { ...base, color: c, maps: { ...base.maps, base: e.file }, name: this.names.of(base.name.replace(/ \d{3}$/, '') + (full ? ' toamna ' + how : ' in parguire ' + how)) };
    this.of.set(id, r); this.list.push(r);
    return r;
  }
  // a material whose colour was on the vertices, that colour now its own (mesh.js Soup.tinted)
  tint(rec, col) {
    if (!rec.vcol) return rec;
    const c = [0, 1, 2].map(i => r4(rec.color[i] * col[i])), id = 'tint|' + rec.name + '|' + c.join();
    if (this.of.has(id)) return this.of.get(id);
    // a shade nobody tells from one it already has (a stone, a rusty panel, each a touch lighter) is that one
    if (!this.shades.has(rec)) this.shades.set(rec, []);
    const s8 = c.map(v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)), near = this.shades.get(rec).find(q => q.s.every((v, i) => Math.abs(v - s8[i]) <= SHADE));
    if (near) { this.of.set(id, near.r); return near.r; }
    const { name, ...body } = rec, r = { ...body, color: c, vcol: false }, sig = JSON.stringify(r);
    if (this.sig.has(sig)) { const q = this.sig.get(sig); this.of.set(id, q); this.shades.get(rec).push({ s: s8, r: q }); return q; }
    this.shades.get(rec).push({ s: s8, r });
    const white = Math.min(...c) > 0.97;
    r.name = this.names.of(name.replace(/ #[0-9a-f]{6}/, '') + (white ? '' : ' ' + hex(new THREE.Color(c[0], c[1], c[2]))));
    this.sig.set(sig, r); this.of.set(id, r); this.list.push(r);
    return r;
  }
  // as glTF 2.0 writes a material
  json(r, glb) {
    const tex = (f) => ({ index: glb.texture(f, r.clamp) });
    const pbr = { baseColorFactor: [...r.color.map(v => Math.min(1, v)), r.opacity], metallicFactor: r.metal, roughnessFactor: r.rough };
    if (r.maps.base && r.kind !== 'unlit') pbr.baseColorTexture = tex(r.maps.base);
    if (r.maps.orm) pbr.metallicRoughnessTexture = tex(r.maps.orm);
    const o = { name: r.name, pbrMetallicRoughness: pbr }, X = {};
    if (r.maps.normal) o.normalTexture = { ...tex(r.maps.normal), scale: r.bump };
    const e = Math.max(...r.emissive);
    if (e > 0.002) { o.emissiveFactor = r.emissive.map(v => r4(e > 1 ? v / e : v)); if (e > 1) X.KHR_materials_emissive_strength = { emissiveStrength: r4(e) }; if (r.maps.emissive) o.emissiveTexture = tex(r.maps.emissive); }
    if (r.kind === 'unlit') { pbr.baseColorFactor = [0, 0, 0, r.opacity]; pbr.roughnessFactor = 1; }
    if (r.alpha !== 'OPAQUE') { o.alphaMode = r.alpha; if (r.alpha === 'MASK') o.alphaCutoff = r.cutoff; }
    if (r.two) o.doubleSided = true;
    if (r.coat > 0.01) X.KHR_materials_clearcoat = { clearcoatFactor: r.coat, clearcoatRoughnessFactor: r.coatRough };
    if (r.through > 0.01) X.KHR_materials_transmission = { transmissionFactor: r.through };
    if (Math.abs(r.ior - 1.5) > 0.005) X.KHR_materials_ior = { ior: r.ior };
    if (Object.keys(X).length) { o.extensions = X; glb.json.extensionsUsed = [...new Set([...(glb.json.extensionsUsed ?? []), ...Object.keys(X)])]; }
    o.extras = { fel: r.kind, ...(r.mask ? { masca_perete: 'canalul B din textura de rugozitate' } : {}) };
    return o;
  }
}
