// Exercise Library player for three.js. Works with plain core glTF: no decoder, no extension, no build step.
//
//   import { ExercisePlayer } from './exercise-player.js';
//   const player = await ExercisePlayer.create('./exercise-library', 'woman');   // or 'man'
//   scene.add(player.object);
//   await player.play('barbell-squat');
//   player.fit(camera);                    // the whole movement fits, in any shape of canvas
//   // in your render loop:  player.update(secondsSinceLastFrame);
//
import { AnimationMixer, Box3, Group, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class ExercisePlayer {
  /** Loads one figure. `base` is the folder that holds `figures/` and `motions/`. */
  static async create(base, figure = 'woman', loader = new GLTFLoader()) {
    const player = new ExercisePlayer();
    player.base = base.replace(/\/$/, '');
    player.figure = figure;
    player.loader = loader;
    const gltf = await loader.loadAsync(`${player.base}/figures/${figure}.glb`);
    player.object = new Group();
    player.object.name = 'Exercise';
    player.object.add(gltf.scene);
    gltf.scene.traverse((o) => { if (o.isSkinnedMesh) player.body = o; });
    player.body.frustumCulled = false; // the body moves outside the box it was modelled in
    player.body.castShadow = true;
    return player;
  }

  /** Loads a motion and starts it. Returns { id, name, muscles, camera, duration }. */
  async play(id) {
    const request = (this.request = Symbol(id));
    const gltf = await this.loader.loadAsync(`${this.base}/motions/${id}/${this.figure}.glb`);
    if (request !== this.request) return null; // a later play() won
    this.stop();
    // The motion file holds an empty copy of the skeleton plus the equipment. Only the equipment is needed:
    // the clip finds the joints of the loaded figure by name.
    this.equipment = gltf.scene.getObjectByName('Equipment');
    this.equipment.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    this.object.add(this.equipment);
    this.mixer = new AnimationMixer(this.object);
    this.clip = gltf.animations[0];
    this.action = this.mixer.clipAction(this.clip);
    this.action.play();
    this.mixer.update(0);
    const { name, muscles, camera } = gltf.scene.userData;
    this.info = { id, name, muscles, camera, duration: this.clip.duration };
    this.highlight(muscles);
    return this.info;
  }

  /** Colours muscles. `list` is [{ name, weight, side? }]; an empty list turns the colour off. */
  highlight(list) {
    const { geometry, userData } = this.body;
    if (!this.masks) {
      const names = geometry.userData.muscles ?? userData.muscles;
      this.masks = new Map(names.map((n, i) => [n, [geometry.getAttribute(`_muscles_${i >> 2}`), i % 4]]));
    }
    const uv = geometry.getAttribute('uv');
    const pos = geometry.getAttribute('position');
    for (let v = 0; v < uv.count; v++) {
      let heat = 0;
      for (const { name, weight, side } of list) {
        const [mask, channel] = this.masks.get(name);
        let h = mask.getComponent(v, channel) * weight;
        if (h && side) h *= smoothstep(-0.004, 0.012, pos.getX(v) * (side === 'left' ? 1 : -1));
        if (h > heat) heat = h;
      }
      uv.setX(v, heat * 0.96 + 0.02); // u: skin or clothing -> highlight colour, v: skin -> clothing
    }
    uv.needsUpdate = true;
  }

  /** Everything the body and the equipment reach during the clip, as a Box3. */
  bounds(samples = 12) {
    if (this.info.box) return this.info.box;
    const { body, object, action } = this, now = action.time, box = new Box3(), part = new Box3(), v = new Vector3();
    const count = body.geometry.getAttribute('position').count;
    for (let k = 0; k < samples; k++) {
      this.seek((this.info.duration * k) / samples);
      object.updateMatrixWorld(true);
      body.skeleton.update();
      for (let i = k; i < count; i += 23) box.expandByPoint(body.getVertexPosition(i, v).applyMatrix4(body.matrixWorld));
      box.union(part.setFromObject(this.equipment));
    }
    this.seek(now);
    return (this.info.box = box);
  }

  /**
   * Moves the camera so that the whole movement fits. Set `camera.aspect` first, and call it again when the size changes.
   * `fill` is the share of the picture to use, [width, height]. Returns the point the camera looks at.
   */
  fit(camera, fill = [0.86, 0.86]) {
    const { min, max } = this.bounds(), { position, target } = this.info.camera, corners = [], p = new Vector3();
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) corners.push(new Vector3(x, y, z));
    const centre = this.bounds().getCenter(new Vector3());
    const direction = new Vector3(...position).sub(p.set(...target)).normalize();
    const place = (distance) => { camera.position.copy(centre).addScaledVector(direction, distance); camera.lookAt(centre); camera.updateMatrixWorld(); };
    camera.updateProjectionMatrix();
    let near = 0.5, far = 40;
    for (let i = 0; i < 24; i++) {
      const distance = (near + far) / 2;
      place(distance);
      if (corners.every((c) => { p.copy(c).project(camera); return Math.abs(p.x) <= fill[0] && Math.abs(p.y) <= fill[1] && p.z < 1; })) far = distance; else near = distance;
    }
    place(far);
    return centre;
  }

  update(seconds) { this.mixer?.update(seconds); }

  /** Jumps to a moment in the clip, in seconds. */
  seek(seconds) { this.mixer?.setTime(seconds); }

  /** Stops and removes the current exercise. The figure stays. */
  stop() {
    this.mixer?.stopAllAction();
    this.mixer = null;
    if (this.equipment) {
      this.equipment.removeFromParent();
      this.equipment.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      this.equipment = null;
    }
  }
}
