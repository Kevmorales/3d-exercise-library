import type { Box3, Group, PerspectiveCamera, Vector3 } from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Figure = 'woman' | 'man';
export type Muscle = { name: string; weight: number; side?: 'left' | 'right' };
export type ExerciseInfo = { id: string; name: string; muscles: Muscle[]; camera: { position: [number, number, number]; target: [number, number, number] }; duration: number };

export class ExercisePlayer {
  static create(base: string, figure?: Figure, loader?: GLTFLoader): Promise<ExercisePlayer>;
  readonly object: Group;
  readonly info: ExerciseInfo;
  play(id: string): Promise<ExerciseInfo | null>;
  highlight(list: Muscle[]): void;
  bounds(samples?: number): Box3;
  fit(camera: PerspectiveCamera, fill?: [number, number]): Vector3;
  update(seconds: number): void;
  seek(seconds: number): void;
  stop(): void;
}
