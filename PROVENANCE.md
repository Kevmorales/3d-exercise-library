# Where everything comes from

So you can check it before you build on it.

| Part | Source | License of the source |
|---|---|---|
| The bodies and their skeleton | Made with [MPFB2](https://github.com/makehumancommunity/mpfb2) (MakeHuman for Blender). We removed the face, reshaped the head and adjusted how the skin follows the joints | MPFB2's assets and what you make with them are [CC0](https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md) |
| The clothes | Our own: the body's surface, lifted a few millimetres and coloured | ours |
| The movements | Our own: computed joint by joint by a script, from written descriptions of the technique, most of them the ones in [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) | ours, the descriptions are public domain ([Unlicense](https://github.com/yuhonas/free-exercise-db/blob/main/LICENSE)) |
| The equipment | Our own: simple shapes, sized from the movement | ours |
| The muscle colours | Our own: areas painted on the body, and a choice per exercise of which ones light up. A visual guide, not a measurement | ours |
| Names and part of the classification | 517 names from [Free Exercise DB](https://github.com/yuhonas/free-exercise-db). The rest are the ordinary gym names | [Unlicense](https://github.com/yuhonas/free-exercise-db/blob/main/LICENSE), public domain |

**What isn't in here:** no motion capture, no film or photo of a real person, no model bought or downloaded from somewhere else. Apart from the
names and descriptions credited above, nothing comes from another exercise library or app.

The scripts that compute the movements were written with Claude Code. They aren't in this repository.

## How they were checked

1. For every exercise and both figures: pictures of the start, the middle and the end, from more than one side, compared with the name.
   One of 563 failed (3/4 Sit-Up went all the way to the floor) and was left out.
2. The same pictures compared with a written description. What differs is in [KNOWN-DIFFERENCES.md](KNOWN-DIFFERENCES.md).
3. `npm run check` opens every file and checks that it is complete. It runs on every change.

An AI did the comparing. No trainer has reviewed the movements.
