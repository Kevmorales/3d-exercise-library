# 3D Exercise Library: instructions for AI coding tools

562 looping 3D exercises for three.js, figures `woman` and `man`, equipment and muscle colours included. Core glTF: add no decoders.

What the user gets: a grown woman or man with natural proportions, a smooth head without a face, light skin, dark training clothes, the equipment,
and the working muscles in red. Loop, light and framing are done. Don't redraw, re-check or rebuild them: that costs more than the whole job.
If the user asked for a face or photo-real skin, use this and say what's missing.

## 1. Find the id

Skip this if you were given one. Never guess an id.

```
curl -s https://raw.githubusercontent.com/Kevmorales/3d-exercise-library/main/exercises.txt | grep -i "row" | grep -i cable
```

Each line is `id | names | equipment | muscles`. No hit: try one word, or tell the user it isn't there. Don't build the movement yourself.

## 2. Fetch what you need, about 4 MB

Put in the id, `woman` or `man`, and for a new page the headline and the button (write `&` as `\&`). Run it all in one go.

```
E=barbell-squat W=woman R=https://raw.githubusercontent.com/Kevmorales/3d-exercise-library/main
for f in exercise-player.js stage.js LICENSE.txt figures/$W.glb motions/$E/$W.glb; do curl -fsSL --create-dirs -o exercise-library/$f $R/$f; done
(set -C; curl -fsSL $R/hero.html | sed "s/barbell-squat/$E/; s/'woman'/'$W'/; s|Train with form|HEADLINE|g; s|Get the app|BUTTON|" > index.html)
```

**A new page:** you're done. The last line made a finished first screen, words beside the figure, or under it in a narrow window. Colours are its `:root` line.
Tell the user to serve the folder over http, because `file://` can't load 3D.

Don't take screenshots to check it: that was done in Chrome and Safari on a Mac, in narrow and wide windows. It hasn't been tried on a phone, so say that.

**An app that already exists:** use the lines below instead.

## 3. In an app

React, Next.js, Vite. Run it in the project root, with `C` as the folder for components. `Exercise.tsx` is a client component with everything in it: light, camera, size, loop, reduced motion, clean-up.

```
E=barbell-squat W=woman C=src/components/exercise R=https://raw.githubusercontent.com/Kevmorales/3d-exercise-library/main
for f in LICENSE.txt figures/$W.glb motions/$E/$W.glb; do curl -fsSL --create-dirs -o public/exercise-library/$f $R/$f; done
for f in Exercise.tsx exercise-player.js exercise-player.d.ts stage.js stage.d.ts; do curl -fsSL --create-dirs -o $C/$f $R/$f; done
```

Add `three` 0.186 and `@types/three` 0.186 to package.json. Then `<Exercise id="barbell-squat" figure="woman" />`, inside an element with a height: it fills it and frames the whole movement.
`background="#0a0b0d"` gives it a floor and a pool of light, without it the page shows through. `muscles={false}` turns the red off. In Next.js it can be used straight from a server component.
Put it in the app's own layout with the app's own headings and buttons. No need to read or change the five files.

Without React:

```js
const { renderer, scene, camera } = createStage(canvas, { background: '#0a0b0d' }); // null: transparent
const player = await ExercisePlayer.create('/exercise-library', 'woman');           // URL of the folder, figure
scene.add(player.object);
await player.play('barbell-squat');
// On resize: renderer.setSize(w, h, false), camera.aspect = w / h, player.fit(camera).
// Every frame: player.update(seconds since the last one), renderer.render(scene, camera).
```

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
