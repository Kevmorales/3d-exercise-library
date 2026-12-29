#!/usr/bin/env node
// Opens every file in the library and checks that it is complete. Run it with: npm run check
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url), read = (f) => readFileSync(new URL(f, root)), wrong = [];
const glb = (f) => {
  const b = read(f), v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint32(12, true);
  if (v.getUint32(0, true) !== 0x46546c67 || v.getUint32(8, true) !== b.length) throw new Error('damaged');
  return { json: JSON.parse(b.subarray(20, 20 + n)), bin: b.subarray(28 + n) };
};
const catalog = JSON.parse(read('catalog.json')), ids = catalog.exercises.map((e) => e.id), joints = {}, muscles = {};
const test = (name, ok) => { if (!ok) wrong.push(name); };

for (const who of ['woman', 'man']) {
  const { json } = glb(`figures/${who}.glb`);
  joints[who] = json.skins[0].joints.map((j) => json.nodes[j].name);
  muscles[who] = new Set(json.meshes[0].extras.muscles);
  test(`${who}: 85 joints`, joints[who].length === 85);
}
for (const e of catalog.exercises) for (const who of ['woman', 'man']) {
  const at = `${e.id}/${who}`;
  try {
    const { json, bin } = glb(e.files[who]), scene = json.scenes[json.scene ?? 0], names = new Set(json.nodes.map((n) => n.name)), clip = json.animations?.[0];
    test(`${at}: no extensions`, !json.extensionsRequired?.length);
    test(`${at}: one clip`, json.animations?.length === 1);
    test(`${at}: equipment`, names.has('Equipment'));
    test(`${at}: all joints`, joints[who].every((j) => names.has(j)));
    test(`${at}: muscles exist`, e.muscles.length > 0 && scene.extras.muscles.every((m) => muscles[who].has(m.name)));
    test(`${at}: same muscles as the catalog`, JSON.stringify(scene.extras.muscles.map((m) => m.name)) === JSON.stringify(e.muscles.map((m) => m.name)));
    test(`${at}: camera`, scene.extras.camera?.position?.length === 3);
    test(`${at}: length`, Math.abs(Math.max(...clip.samplers.map((s) => json.accessors[s.input].max[0])) - e.duration) < 0.05);
    for (const s of clip.samplers) { // every number in the movement is a real number
      const a = json.accessors[s.output], v = json.bufferViews[a.bufferView];
      if (a.componentType !== 5126) continue;
      const data = new DataView(bin.buffer, bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), v.byteLength - (a.byteOffset ?? 0));
      for (let i = 0; i + 4 <= data.byteLength; i += 4) if (!Number.isFinite(data.getFloat32(i, true))) { test(`${at}: numbers`, false); break; }
    }
    test(`${at}: still`, read(e.previews[who]).subarray(8, 12).toString() === 'WEBP');
  } catch (error) { wrong.push(`${at}: ${error.message}`); }
}
test('ids are unique', new Set(ids).size === ids.length);
test('count', catalog.count === ids.length);
test('exercises.txt matches', String(read('exercises.txt')).trim().split('\n').slice(1).map((l) => l.split(' | ')[0]).join() === ids.join());
test('no stray motions', readdirSync(new URL('motions', root)).filter((f) => !f.startsWith('.')).sort().join() === [...ids].sort().join());
test('license', existsSync(fileURLToPath(new URL('LICENSE.txt', root))));

console.log(wrong.length ? `${wrong.length} problems:\n${wrong.slice(0, 50).join('\n')}` : `${ids.length} exercises, ${ids.length * 2} motions, all complete.`);
process.exit(wrong.length ? 1 : 0);
