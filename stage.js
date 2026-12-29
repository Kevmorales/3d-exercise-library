// Light, floor and camera, ready to use. The same setup as in the viewer and in the preview images.
//
//   const { renderer, scene, camera } = createStage(canvas, { background: '#0a0b0d' });
//
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** `background` is a CSS colour, or null for a transparent picture. */
export function createStage(canvas, { background = null, ...options } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !background, ...options });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.84;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  if (background) { scene.background = new THREE.Color(background); scene.fog = new THREE.Fog(background, 9, 20); }

  // Soft studio reflections, so skin and steel don't look flat.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight('#ffffff', '#2a2422', 0.9));

  const key = new THREE.DirectionalLight('#fff6ee', 2.4);
  key.position.set(1.1, 4.4, 2.1);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.8, bottom: -2.6, near: 0.5, far: 10 });
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  scene.add(key);

  // Two lights from behind separate the figure from a dark background.
  const cool = new THREE.DirectionalLight('#ffffff', 1.8);
  cool.position.set(-3, 2.4, -2.5);
  const warm = new THREE.DirectionalLight('#ffe2cf', 1.4);
  warm.position.set(3, 1.8, -2.5);
  scene.add(cool, warm);

  // A floor that fades out. Without a background it only holds the shadow.
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(2.9, 64),
    background
      ? new THREE.MeshStandardMaterial({ color: '#2c2b2d', roughness: 0.9, transparent: true, alphaMap: pool(), depthWrite: false })
      : new THREE.ShadowMaterial({ opacity: 0.42, depthWrite: false })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  return { renderer, scene, camera, floor };
}

function pool() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d'), gradient = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  gradient.addColorStop(0, '#fff'); gradient.addColorStop(0.3, '#999'); gradient.addColorStop(0.65, '#2a2a2a'); gradient.addColorStop(1, '#000');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}
