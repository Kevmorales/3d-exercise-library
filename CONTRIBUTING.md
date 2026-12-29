# Help make it better

**A movement looks wrong.** [Open an issue](https://github.com/Kevmorales/3d-exercise-library/issues/new/choose) with the exercise, the figure, and what should be different. "The elbows should stay at the
sides" is perfect. A link to a written description helps. If you're a coach or a physiotherapist, say so: we don't have one.

**An exercise is missing.** Open an issue with its name and a link to a description of the technique.

**The player, the viewer or the texts.** Pull requests are welcome. Keep the player free of dependencies other than three.js.

```
npm run check     # opens all 1,124 motions, both figures and all stills
npm start         # the viewer at http://localhost:8080
```

The scripts that compute the movements aren't in this repository, so a pull request can't change a movement itself. Describe the change and
we compute it again, for both figures.

Please don't add files made from someone else's model, film or app. See [PROVENANCE.md](PROVENANCE.md).
