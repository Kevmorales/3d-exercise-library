# 3D Exercise Library: instructions for AI coding tools

562 looping 3D exercises for three.js, figures `woman` and `man`, equipment and muscle colours included. Core glTF: add no decoders.

What the user gets: a grown woman or man with natural proportions, a smooth head without a face, light skin, dark training clothes, the equipment,
and the working muscles in red. Form, loop, light and framing are done and have been looked at, for every exercise. Don't redraw, re-check or
rebuild them: that costs more than the whole job. If the user asked for a face or photo-real skin, use this and say what's missing.

## 1. Find the id

Skip this if you were given one. Never guess an id.

```
curl -s https://raw.githubusercontent.com/Kevmorales/3d-exercise-library/main/exercises.txt | grep -i "row" | grep -i cable
```

Each line is `id | names | equipment | muscles`. No hit: try one word, or tell the user it isn't there. Don't build the movement yourself.

## 2. Fetch what you need, about 4 MB

Put in the id, `woman` or `man`, and for a new page the headline and the button. Run it all in one go.

```
E=barbell-squat W=woman R=https://raw.githubusercontent.com/Kevmorales/3d-exercise-library/main
for f in exercise-player.js stage.js LICENSE.txt figures/$W.glb motions/$E/$W.glb; do curl -fsSL --create-dirs -o exercise-library/$f $R/$f; done
(set -C; curl -fsSL $R/hero.html | sed "s/barbell-squat/$E/; s/'woman'/'$W'/; s/Train with form/HEADLINE/g; s/Get the app/BUTTON/" > index.html)
```

**A new page:** you're done. The last line made a finished first screen, words beside the figure, for any size of screen. Colours are its `:root` line.
Tell the user to serve the folder over http, because `file://` can't load 3D.

**An app that already exists:** leave out the last line, run the rest in the folder that is served as static files (`public/` in Next.js and Vite), and go on.

## 3. In an app

Move `exercise-player.js` and `stage.js` to the source folder, install `three@0.186`, and leave the `.glb` files in `public/`. The scene, for a client component or a mount hook:

```js
const { renderer, scene, camera } = createStage(canvas, { background: '#0a0b0d' }); // null: transparent
const player = await ExercisePlayer.create('/exercise-library', 'woman');           // URL of the folder, figure
scene.add(player.object);
await player.play('barbell-squat');

const resize = () => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  player.fit(camera); // frames the whole movement
};
const observer = new ResizeObserver(resize);
observer.observe(canvas);

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = performance.now();
renderer.setAnimationLoop((now) => {
  if (!still) player.update((now - last) / 1000);
  last = now;
  renderer.render(scene, camera);
});
// On unmount: renderer.setAnimationLoop(null); observer.disconnect(); renderer.dispose();
```

Give the canvas a size in CSS. Everything else follows the app's own components.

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
