# 3D Exercise Library: instructions for AI coding tools

562 looping 3D exercises for three.js, figures `woman` and `man`, equipment and muscle colours included. Core glTF: add no decoders.

## 1. Find the id

Skip this if you were given one. Never guess an id.

```
curl -s https://raw.githubusercontent.com/Kevmorales/3d-exercise-library/main/exercises.txt | grep -i "row" | grep -i cable
```

Each line is `id | names | equipment | muscles`. No hit: try one word, or tell the user it isn't there. Don't build the movement yourself.

## 2. Fetch only what you need

Run this in the folder the site serves as static files (`public/` in Next.js and Vite). About 4 MB. Add a `motions/<id>/<figure>.glb` per extra exercise.

```
R=https://raw.githubusercontent.com/Kevmorales/3d-exercise-library/main
for f in exercise-player.js stage.js LICENSE.txt figures/woman.glb motions/barbell-squat/woman.glb; do curl -fsSL --create-dirs -o exercise-library/$f $R/$f; done
```

With a bundler, move `exercise-player.js` and `stage.js` to your source folder. The `.glb` files stay where they are. They must be served over http, `file://` doesn't work.

## 3. Show it

```html
<canvas id="exercise" style="display:block;width:100%;height:100vh"></canvas>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.186.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.186.0/examples/jsm/"}}</script>
<script type="module">
import { ExercisePlayer } from './exercise-library/exercise-player.js';
import { createStage } from './exercise-library/stage.js';

const canvas = document.getElementById('exercise');
const { renderer, scene, camera } = createStage(canvas, { background: '#0a0b0d' }); // null: transparent
const player = await ExercisePlayer.create('./exercise-library', 'woman');          // URL of the folder, figure
scene.add(player.object);
await player.play('barbell-squat');

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  player.fit(camera); // frames the whole movement
}
new ResizeObserver(resize).observe(canvas);
resize();

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = performance.now();
renderer.setAnimationLoop((now) => {
  if (!still) player.update((now - last) / 1000);
  last = now;
  renderer.render(scene, camera);
});
</script>
```

With npm, install `three@0.186` and drop the import map. In React, do this in an effect in a client component. When it unmounts: `renderer.setAnimationLoop(null)`, disconnect the observer, `renderer.dispose()`.

That's all it takes. No need to read the player's code or to test the 3D files.

## Player

| Call | What it does |
|---|---|
| `await ExercisePlayer.create(base, figure)` | Loads the body, once. |
| `await player.play(id)` | Swaps exercise. Returns `{ id, name, muscles, camera, duration }`, or `null` if a later `play()` won. |
| `player.fit(camera, [w, h])` | Moves the camera so the whole movement fills at most that share of the picture (0.86 each). Set `camera.aspect` first. Returns the point it looks at, for OrbitControls. |
| `player.update(seconds)` | Every frame, with the time since the last one. Multiply to change speed. |
| `player.seek(seconds)` | Jumps to a moment, for stills and scrubbing. |
| `player.highlight(list)` | Colours muscles: `[{ name: 'glutes', weight: 1 }]`. `[]` turns the colour off. |
| `player.stop()` | Removes the exercise. The body stays. |

## Good to know

- A motion file has equipment but no body. That's expected: the player joins them. The woman's motions only fit the woman's figure.
- Metres, y up, floor at 0, the figure faces +Z.
- A body has 107,000 triangles. In a list, show `previews/<id>/<figure>.webp` (512 × 512, transparent) and load 3D for the one the user opens. One player per figure.
- `catalog.json` (317 kB, for code, don't read it into the conversation) has muscles with weights, duration, files, and `differs` where our variant differs from the usual description.
- One ordinary GLB for Blender or `<model-viewer>`: `node tools/make-standalone.mjs ./out woman barbell-squat`, with the repository cloned.

## Tell people the truth

- The movements were computed from written technique. No trainer has reviewed them. Don't present them as medical or coaching advice.
- License: use in anything, no credit needed. Don't sell the files or offer them as a download of their own. Keeping them in the project's own repository is fine.
