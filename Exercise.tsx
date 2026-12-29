'use client';
import { useEffect, useRef } from 'react';
import { ExercisePlayer, type Figure } from './exercise-player.js';
import { createStage } from './stage.js';

type Props = {
  /** An id from exercises.txt. Its file has to be in the folder. */ id: string;
  figure?: Figure;
  /** A CSS colour, or null to see the page through it. */ background?: string | null;
  /** Colour the working muscles. */ muscles?: boolean;
  /** The URL of the folder with figures/ and motions/. */ base?: string;
  className?: string;
};

/** One looping exercise. It fills its parent, which needs a height, and rests while it is off the screen. */
export default function Exercise({ id, figure = 'woman', background = null, muscles = true, base = '/exercise-library', className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, { renderer, scene, camera } = createStage(canvas, { background });
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let gone = false, player: ExercisePlayer | undefined, last = 0;
    const draw = (now: number) => {
      if (!still) player?.update(Math.min(0.1, (now - last) / 1000));
      last = now;
      renderer.render(scene, camera);
    };
    const size = new ResizeObserver(() => {
      if (!player || !canvas.clientWidth || !canvas.clientHeight) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      camera.aspect = canvas.clientWidth / canvas.clientHeight;
      player.fit(camera);
      renderer.render(scene, camera);
    });
    const seen = new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? draw : null));
    (async () => {
      const p = await ExercisePlayer.create(base, figure);
      if (gone || !(await p.play(id)) || gone) return;
      if (!muscles) p.highlight([]);
      if (still) p.seek(p.info.duration * 0.4);
      scene.add(p.object);
      player = p;
      size.observe(canvas);
      seen.observe(canvas);
    })();
    return () => { gone = true; size.disconnect(); seen.disconnect(); renderer.setAnimationLoop(null); player?.stop(); renderer.dispose(); };
  }, [id, figure, background, muscles, base]);
  return <canvas ref={ref} className={className} aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%' }} />;
}
