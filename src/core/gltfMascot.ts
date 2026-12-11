/**
 * Rigged Valluvar loaded from a GLB. See README "Mascot model" for the clip names and scale.
 * Loaded on demand; the procedural Mascot stays if the file is missing or broken.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MascotBase } from './mascotBase';

export type ClipName = 'idle' | 'walk' | 'happy' | 'oops' | 'celebrate';

/** reactions play once and are time-stretched to these lengths, to match the game's timing */
const ONCE: Partial<Record<ClipName, number>> = { happy: 0.6, oops: 0.8, celebrate: 1.5 };
const FADE = 0.12;
const WALK_SPEED = 0.4;

export function clipFor(s: { celebrating: boolean; oops: boolean; happy: boolean; speed: number }): ClipName {
  if (s.celebrating) return 'celebrate';
  if (s.oops) return 'oops';
  if (s.happy) return 'happy';
  return s.speed > WALK_SPEED ? 'walk' : 'idle';
}

export class GltfMascot extends MascotBase {
  private mixer: THREE.AnimationMixer;
  private actions = new Map<string, THREE.AnimationAction>();
  private current: ClipName | null = null;
  private restart = false;

  constructor(scene: THREE.Scene, gltf: Pick<GLTF, 'scene' | 'animations'>, scale = 0.8) {
    super(scene, scale);
    this.root.add(gltf.scene);
    this.mixer = new THREE.AnimationMixer(gltf.scene);
    for (const clip of gltf.animations) this.actions.set(clip.name.toLowerCase(), this.mixer.clipAction(clip));
    this.play('idle');
  }

  /** rejects if the file is missing or is not a valid GLB */
  static async load(scene: THREE.Scene, url: string): Promise<GltfMascot> {
    return new GltfMascot(scene, await new GLTFLoader().loadAsync(url));
  }

  /** the clip now showing */
  get clip() {
    return this.current;
  }

  // a repeated reaction starts its clip again from the beginning
  happy() {
    super.happy();
    this.restart = true;
  }
  oops() {
    super.oops();
    this.restart = true;
  }
  celebrate() {
    super.celebrate();
    this.restart = true;
  }

  /** a clip the model does not have falls back to idle */
  private action(name: ClipName) {
    return this.actions.get(name) ?? this.actions.get('idle');
  }

  private play(name: ClipName) {
    const previous = this.current && this.action(this.current);
    const next = this.action(name);
    this.current = name;
    if (!next) return;
    if (next === previous && !this.restart) return;
    const once = this.actions.has(name) ? ONCE[name] : undefined;
    next.reset();
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    next.clampWhenFinished = !!once;
    next.setEffectiveTimeScale(once ? next.getClip().duration / once : 1);
    next.play();
    if (previous && previous !== next) next.crossFadeFrom(previous, FADE, false);
  }

  update(dt: number) {
    this.move(dt);
    this.happyT = Math.max(0, this.happyT - dt);
    this.oopsT = Math.max(0, this.oopsT - dt);
    this.celT = Math.max(0, this.celT - dt);
    const name = clipFor({
      celebrating: this.celT > 0,
      oops: this.oopsT > 0,
      happy: this.happyT > 0,
      speed: Math.abs(this.vx),
    });
    if (name !== this.current || this.restart) this.play(name);
    this.restart = false;
    this.root.rotation.y = THREE.MathUtils.clamp(this.vx * 0.06, -0.5, 0.5);
    this.mixer.update(dt);
  }

  dispose() {
    this.mixer.stopAllAction();
    super.dispose();
  }
}
