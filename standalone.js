// Joins a figure and a motion into one ordinary self-contained GLB, muscle colours baked in. Runs in Node and in the browser,
// with nothing to install. The command line version is tools/make-standalone.mjs.
//
//   import { join } from './standalone.js';
//   const get = async (url) => (await fetch(url)).arrayBuffer();
//   const glb = join(await get('figures/woman.glb'), await get('motions/barbell-squat/woman.glb')); // Uint8Array
//
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const viewOf = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);

function concat(parts) {
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return all;
}

function readGlb(file) {
  const b = file instanceof ArrayBuffer ? new Uint8Array(file) : file, v = viewOf(b);
  if (v.getUint32(0, true) !== 0x46546c67) throw new Error('Not a GLB file');
  const n = v.getUint32(12, true);
  return { json: JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n))), bin: b.subarray(28 + n, 28 + n + v.getUint32(20 + n, true)) };
}

function writeGlb(json, bin) {
  let text = new TextEncoder().encode(JSON.stringify(json));
  text = concat([text, new Uint8Array((4 - (text.length % 4)) % 4).fill(0x20)]);
  const head = new Uint8Array(20), mid = new Uint8Array(8), h = viewOf(head), m = viewOf(mid);
  [0x46546c67, 2, 28 + text.length + bin.length, text.length, 0x4e4f534a].forEach((x, i) => h.setUint32(i * 4, x, true));
  m.setUint32(0, bin.length, true); m.setUint32(4, 0x004e4942, true);
  return concat([head, text, mid, bin]);
}

// Reads one vertex attribute into plain numbers (normalized integers become 0..1).
function attribute({ json, bin }, index) {
  const a = json.accessors[index], v = json.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [size, get, max] = { 5121: [1, 'getUint8', 255], 5123: [2, 'getUint16', 65535], 5126: [4, 'getFloat32', 1] }[a.componentType];
  const data = viewOf(bin);
  const start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = v.byteStride ?? n * size;
  return { count: a.count, stride, size, start, at: (i, c) => data[get](start + i * stride + c * size, true) / (a.normalized ? max : 1), max: a.normalized ? max : 1, float: a.componentType === 5126 };
}

/** Joins a figure and a motion, both as ArrayBuffer or Uint8Array, into one ordinary GLB (Uint8Array). */
export function join(figureFile, motionFile) {
  const figure = readGlb(figureFile), motion = readGlb(motionFile);
  const json = structuredClone(motion.json), f = figure.json, chunks = [motion.bin];
  let length = motion.bin.length;
  const scene = json.scenes[json.scene ?? 0], mesh = structuredClone(f.meshes[0]), prim = mesh.primitives[0];

  // 1. Bake the muscle colours: u in the texture coordinates runs from skin or clothing (0.02) to highlight (0.98).
  const uv = attribute(figure, prim.attributes.TEXCOORD_0), pos = attribute(figure, prim.attributes.POSITION);
  const names = mesh.extras.muscles, bin = figure.bin.slice(), out = viewOf(bin);
  const masks = scene.extras.muscles.map(({ name, weight, side }) => { const i = names.indexOf(name); return { a: attribute(figure, prim.attributes[`_MUSCLES_${i >> 2}`]), c: i % 4, weight, side }; });
  for (let v = 0; v < uv.count; v++) {
    let heat = 0;
    for (const m of masks) { let h = m.a.at(v, m.c) * m.weight; if (h && m.side) h *= smoothstep(-0.004, 0.012, pos.at(v, 0) * (m.side === 'left' ? 1 : -1)); if (h > heat) heat = h; }
    const u = heat * 0.96 + 0.02, o = uv.start + v * uv.stride;
    if (uv.float) out.setFloat32(o, u, true); else if (uv.size === 2) out.setUint16(o, Math.round(u * uv.max), true); else out.setUint8(o, Math.round(u * uv.max));
  }

  // 2. Append the figure's data. The masks have done their job, so they stay behind.
  for (const key of Object.keys(prim.attributes)) if (key.startsWith('_MUSCLES')) delete prim.attributes[key];
  delete mesh.extras;
  const views = new Map(), accessors = new Map();
  const view = (i) => {
    if (!views.has(i)) {
      const v = f.bufferViews[i], pad = (4 - (length % 4)) % 4, start = v.byteOffset ?? 0;
      chunks.push(new Uint8Array(pad), bin.subarray(start, start + v.byteLength)); length += pad;
      views.set(i, json.bufferViews.push({ ...v, buffer: 0, byteOffset: length }) - 1); length += v.byteLength;
    }
    return views.get(i);
  };
  const accessor = (i) => { if (!accessors.has(i)) accessors.set(i, json.accessors.push({ ...f.accessors[i], bufferView: view(f.accessors[i].bufferView) }) - 1); return accessors.get(i); };
  for (const key of Object.keys(prim.attributes)) prim.attributes[key] = accessor(prim.attributes[key]);
  prim.indices = accessor(prim.indices);
  json.samplers = f.samplers; json.textures = f.textures;
  json.images = f.images.map((i) => ({ ...i, bufferView: view(i.bufferView) }));
  json.materials ??= []; json.meshes ??= [];
  prim.material = json.materials.push(f.materials[prim.material]) - 1;

  // 3. Hang the body on the joints of the motion file. Both files use the same joint names.
  const node = new Map(json.nodes.map((n, i) => [n.name, i]));
  const skin = structuredClone(f.skins[0]);
  skin.joints = skin.joints.map((j) => node.get(f.nodes[j].name));
  if (skin.skeleton !== undefined) skin.skeleton = node.get(f.nodes[skin.skeleton].name);
  skin.inverseBindMatrices = accessor(skin.inverseBindMatrices);
  json.skins = [skin];
  scene.nodes.push(json.nodes.push({ name: 'Figure', mesh: json.meshes.push(mesh) - 1, skin: 0 }) - 1);
  chunks.push(new Uint8Array((4 - (length % 4)) % 4)); length += (4 - (length % 4)) % 4;
  json.buffers = [{ byteLength: length }];
  return writeGlb(json, concat(chunks));
}
