#!/usr/bin/env node
// Joins a figure and one or more motions into ordinary self-contained GLB files, for tools that want
// everything in one file (Blender, <model-viewer>, online viewers). Needs Node 18, nothing to install.
//
//   node tools/make-standalone.mjs <output-folder> <woman|man> <exercise-id> [<exercise-id> ...]
//   node tools/make-standalone.mjs ./out woman barbell-squat pullups
//
// Each file is about 3 MB. The muscle colours are baked in.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { join } from '../standalone.js';

const library = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [out, who, ...ids] = process.argv.slice(2);
if (!out || !['woman', 'man'].includes(who) || !ids.length) {
  console.error('Usage: node tools/make-standalone.mjs <output-folder> <woman|man> <exercise-id> [<exercise-id> ...]\nThe exercise ids are in catalog.json.');
  process.exit(1);
}
await mkdir(out, { recursive: true });
const figure = await readFile(path.join(library, 'figures', `${who}.glb`));
for (const id of ids) {
  const file = path.join(out, `${id}-${who}.glb`);
  const glb = join(figure, await readFile(path.join(library, 'motions', id, `${who}.glb`)));
  await writeFile(file, glb);
  console.log(file, `${(glb.length / 1e6).toFixed(1)} MB`);
}
