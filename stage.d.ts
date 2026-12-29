import type { Mesh, PerspectiveCamera, Scene, WebGLRenderer, WebGLRendererParameters } from 'three';

export function createStage(canvas: HTMLCanvasElement, options?: { background?: string | null } & WebGLRendererParameters): { renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera; floor: Mesh };
