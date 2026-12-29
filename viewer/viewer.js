import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ExercisePlayer } from '../exercise-player.js';
import { createStage } from '../stage.js';
import { join } from '../standalone.js';

const REPO = 'https://raw.githubusercontent.com/Kevmorales/3d-exercise-library/main';
const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const first = ['barbell-squat', 'barbell-bench-press-medium-grip', 'barbell-deadlift', 'pullups', 'wide-grip-lat-pulldown', 'pushups', 'barbell-hip-thrust', 'kettlebell-swing', 'rowing-stationary', 'one-arm-dumbbell-row', 'romanian-deadlift', 'dumbbell-bicep-curl', 'leg-press', 'ring-dips', 'clean-and-jerk', 'battling-ropes', 'plank', 'bodyweight-walking-lunge'];
const rank = (e) => (first.indexOf(e.id) + 1 || 99);
const exercises = (await (await fetch('catalog.json')).json()).exercises.sort((a, b) => rank(a) - rank(b)); // the well-known ones first
const byId = new Map(exercises.map((e) => [e.id, e]));
const low = (s) => s[0].toLowerCase() + s.slice(1);
const label = (s) => (s[0].toUpperCase() + s.slice(1)).replace(/^(Lower|Upper)-/, '$1 '); // upper-back

const { renderer, scene, camera } = createStage(canvas, { background: '#0a0b0d' });
const orbit = new OrbitControls(camera, canvas);
Object.assign(orbit, { enablePan: false, enableDamping: true, minDistance: 1, maxDistance: 14, maxPolarAngle: 1.62 });
canvas.style.touchAction = 'pan-y';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const players = {};
let player, item, who = 'woman', playing = !still, muted = new Set(), touched = false;

function setPlaying(on) {
  playing = on;
  $('play').ariaLabel = on ? 'Pause' : 'Play';
  $('play-icon').setAttribute('d', on ? 'M4 3h4v14H4zM12 3h4v14h-4z' : 'M5 2.5v15l12-7.5z');
}

function fit() {
  const { clientWidth: w, clientHeight: h } = canvas;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (player?.info && !touched) orbit.target.copy(player.fit(camera, w < 700 ? [0.94, 0.84] : [0.8, 0.82]));
}
orbit.addEventListener('start', () => { touched = true; });
new ResizeObserver(fit).observe(canvas);

function light() { player.highlight(item.muscles.filter((m) => !muted.has(m.name))); }

let turn = 0;
async function show(id, figure) {
  const mine = ++turn, next = byId.get(id) ?? byId.get('barbell-squat');
  if (figure !== who || !players[figure]) $('wait').hidden = false;
  players[figure] ??= ExercisePlayer.create('.', figure);
  const body = await players[figure], info = mine === turn && await body.play(next.id);
  if (!info || mine !== turn) return;
  const same = item?.id === next.id;
  player?.object.removeFromParent();
  player = body; item = next; who = figure; touched = same && touched;
  if (!same) muted = new Set();
  scene.add(player.object);
  if (still && !playing) player.seek(item.previewTime);
  light(); fit();
  $('wait').hidden = true;
  document.title = `${item.name} in 3D, free GLB file`;
  $('name').textContent = item.name;
  $('gear').textContent = item.equipment.map(label).join(', ');
  $('note').textContent = item.differs ? `Good to know, ours: ${low(item.differs.shows)}. Often described as: ${low(item.differs.described)}.` : '';
  $('muscles').replaceChildren(...item.muscles.map((m) => {
    const b = document.createElement('button');
    b.textContent = m.side ? `${label(m.name)}, ${m.side}` : label(m.name);
    b.style.setProperty('--heat', 0.35 + m.weight * 0.65);
    b.ariaPressed = !muted.has(m.name);
    b.onclick = () => { if (!muted.delete(m.name)) muted.add(m.name); b.ariaPressed = !muted.has(m.name); light(); };
    return b;
  }));
  document.querySelectorAll('[data-who]').forEach((b) => { b.ariaPressed = b.dataset.who === who; });
  mark();
}
const mark = () => document.querySelectorAll('#list a').forEach((a) => (a.dataset.id === item?.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));

// One address per exercise: #barbell-squat/man
const go = (id, figure = who) => { location.hash = `${id}/${figure}`; };
const read = () => { const [id, figure] = location.hash.slice(1).split('/'); return show(id, figure === 'man' ? 'man' : 'woman'); };
addEventListener('hashchange', read);

let hits = exercises;
function list() {
  const words = $('search').value.toLowerCase().split(/\s+/).filter(Boolean), muscle = $('muscle').value, gear = $('equipment').value;
  hits = exercises.filter((e) => (!muscle || e.muscles.some((m) => m.name === muscle)) && (!gear || e.equipment.includes(gear)) && words.every((w) => [e.name, ...e.aliases, ...e.equipment, ...e.muscles.map((m) => m.name)].join(' ').toLowerCase().replace(/-/g, ' ').includes(w)));
  $('count').textContent = hits.length === 1 ? '1 exercise' : `${hits.length} exercises`;
  $('none').hidden = hits.length > 0;
  $('list').replaceChildren(...hits.map((e) => {
    const li = document.createElement('li'), a = document.createElement('a'), img = new Image(220, 220);
    img.loading = 'lazy'; img.alt = ''; img.src = e.previews[who];
    a.href = `#${e.id}/${who}`; a.dataset.id = e.id; a.append(img, e.name); li.append(a);
    return li;
  }));
  mark();
}
const names = (get) => [...new Set(exercises.flatMap(get))].sort().map((v) => new Option(label(v), v));
$('muscle').append(...names((e) => e.muscles.map((m) => m.name)));
$('equipment').append(...names((e) => e.equipment));
for (const id of ['search', 'muscle', 'equipment']) $(id).addEventListener('input', list);
$('clear').onclick = () => { for (const id of ['search', 'muscle', 'equipment']) $(id).value = ''; list(); $('search').focus(); };

document.querySelectorAll('[data-who]').forEach((b) => { b.onclick = () => { go(item.id, b.dataset.who); document.querySelectorAll('#list a').forEach((a) => { a.hash = `${a.dataset.id}/${b.dataset.who}`; a.firstChild.src = byId.get(a.dataset.id).previews[b.dataset.who]; }); }; });
$('play').onclick = () => setPlaying(!playing);
$('time').oninput = (e) => { setPlaying(false); player.seek(e.target.value * player.info.duration); };

const say = (button, text) => { button.dataset.was ??= button.textContent; button.textContent = text; clearTimeout(button.timer); button.timer = setTimeout(() => { button.textContent = button.dataset.was; }, 1800); };
$('copy').onclick = async (e) => {
  const line = `Show “${item.name}” in 3D (id ${item.id}, ${who}) with Grue's exercise library. Follow ${REPO}/AGENTS.md`;
  try { await navigator.clipboard.writeText(line); say(e.target, 'Copied, now paste it'); } catch { prompt('Copy this line:', line); }
};
$('save').onclick = async (e) => {
  const button = e.target, { id } = item, figure = who, get = async (u) => (await fetch(u)).arrayBuffer();
  say(button, 'Putting it together');
  const glb = join(await get(`figures/${figure}.glb`), await get(`motions/${id}/${figure}.glb`));
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' })), download: `${id}-${figure}.glb` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  say(button, `Saved, ${(glb.length / 1e6).toFixed(1)} MB`);
};

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || !item) return;
  if (e.key === '/' && !/INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); $('search').focus(); return; }
  if (/INPUT|SELECT|BUTTON|A/.test(e.target.tagName)) return;
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], jump = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (e.key === ' ') setPlaying(!playing);
  else if (step) { const d = player.info.duration; setPlaying(false); player.seek((player.action.time + step / 30 + d) % d); }
  else if (jump && hits.length) go(hits[(hits.findIndex((h) => h.id === item.id) + jump + hits.length) % hits.length].id);
  else return;
  e.preventDefault();
});

setPlaying(playing);
who = location.hash.endsWith('/man') ? 'man' : 'woman';
list();
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (player && playing) player.update(dt * $('speed').value);
  if (player && document.activeElement !== $('time')) $('time').value = player.action.time / player.info.duration;
  else if (player && playing) $('time').value = player.action.time / player.info.duration;
  orbit.update();
  renderer.render(scene, camera);
});
await read();
