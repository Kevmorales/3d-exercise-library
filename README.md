# 562 exercises in 3D

![Eight of the exercises, done by a woman and a man](hero.gif)

A woman and a man do every exercise, with the equipment in their hands and the working muscles in colour. Plain GLB files, free
to use in your app, site or game.

**[Try them in your browser](https://kevmorales.github.io/3d-exercise-library/)**: search, turn, slow down, download.

## Let your AI put one on your page

Paste this to Claude Code, Cursor or Codex, and change the exercise:

> Show “Barbell Squat” in 3D (id barbell-squat, woman) with Grue's exercise library. Follow https://raw.githubusercontent.com/Kevmorales/3d-exercise-library/main/AGENTS.md

It fetches only what it needs, about 4 MB, not the whole library. The viewer has the same line for every exercise.

## Do it yourself

```js
import { ExercisePlayer } from './exercise-library/exercise-player.js';
import { createStage } from './exercise-library/stage.js';

const { renderer, scene, camera } = createStage(canvas, { background: '#0a0b0d' });
const player = await ExercisePlayer.create('./exercise-library', 'woman'); // or 'man'
scene.add(player.object);

await player.play('barbell-squat');
player.fit(camera); // the whole movement fits, in any shape of canvas

// in your render loop
player.update(seconds);
renderer.render(scene, camera);
```

[examples/minimal.html](examples/minimal.html) is a complete page. Run `npx http-server` in this folder to open it, because
browsers don't load 3D files straight from disk.

## One file for Blender and others

In the viewer, press **Download GLB**. You get body, equipment and movement in one ordinary file of about 3 MB. Or make several at once
(Node, nothing to install):

```
node tools/make-standalone.mjs ./out woman barbell-squat pullups
```

## How the files work

A file in `motions/` holds a movement and its equipment, but **no body**. The body is in `figures/`, one file each for the woman and the man,
and every exercise shares it. That's why an exercise is only about 106 kB. The player puts them together.

| | |
|---|---|
| `exercises.txt` | one line per exercise: id, name, equipment, muscles. Easy to search |
| `catalog.json` | the same and more, for code |
| `exercise-player.js` | loads a figure, plays an exercise, colours the muscles (three.js) |
| `stage.js` | light, floor and camera, if you want ours |
| `Exercise.tsx` | the same for React and Next.js, one component, with types |
| `hero.html` | a finished first screen with a headline, a button and one exercise |
| `standalone.js` | joins figure and motion into one GLB, in Node and in the browser |
| `figures/` | `woman.glb` and `man.glb`, 3.6 MB each, 85 joints |
| `motions/<id>/` | `woman.glb` and `man.glb` |
| `previews/<id>/` | stills with a transparent background, 512 × 512 |
| `AGENTS.md` | instructions for your AI |

Core glTF 2.0: no decoder, no extension. 40 kinds of equipment, 16 muscles.

## Know this first

- **No coach has reviewed the movements.** They were computed from written technique. They show what an exercise looks like. They aren't
  medical or coaching advice.
- Every exercise was compared in pictures with its name and a written description. 92 differ in some detail that
  we know of, and they are all listed: [KNOWN-DIFFERENCES.md](KNOWN-DIFFERENCES.md).
- Tested in Chrome and Safari on a Mac with three.js 0.186, and in Blender. Not yet tested on a phone, in Unity or in Godot.
- The figures have no face, on purpose. The clothes are part of the body.
- Each body has about 107,000 triangles. Show stills in a list and load 3D for the one you open.

Where bodies, names and movements come from: [PROVENANCE.md](PROVENANCE.md).

## Something looks wrong?

[Tell us](https://github.com/Kevmorales/3d-exercise-library/issues/new/choose): which exercise, and what should be different. A link to a description or a photo of
the right position helps most. Missing exercises go there too. More in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Use it in anything you build, free or paid, without credit. Don't sell the files or offer them as a download of their own.
[The full text](LICENSE.txt) is just as short.

Made by [Grue](https://grue.sh), free parts for people who build with AI.
