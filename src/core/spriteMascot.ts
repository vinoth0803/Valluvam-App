/**
 * Valluvar from a single picture (public/mascot/valluvar.webp), animated in code:
 * breathing, walking bob, a hop, a shake and a celebration spin.
 */
import * as THREE from 'three';
import { MascotBase } from './mascotBase';

/** world units; the falling words are caught a little below the top of the hair */
export const SPRITE_HEIGHT = 2.5;

export interface Pose {
  x: number;
  y: number;
  sx: number;
  sy: number;
  tilt: number;
  /** 1 = normal colour, lower = flushed red */
  tint: number;
}

export interface PoseInput {
  /** seconds since start */
  t: number;
  vx: number;
  /** walk cycle phase */
  walk: number;
  /** seconds left of each reaction */
  happy: number;
  oops: number;
  celebrate: number;
}

export function spritePose({ t, vx, walk, happy, oops, celebrate }: PoseInput): Pose {
  const step = Math.min(1, Math.abs(vx) / 2);
  const breath = Math.sin(t * 2.4) * 0.012;
  const pose: Pose = {
    x: 0,
    y: Math.abs(Math.sin(walk)) * 0.09 * step,
    sx: 1 - breath / 2,
    sy: 1 + breath,
    tilt: -vx * 0.022 + Math.sin(walk) * 0.05 * step,
    tint: 1,
  };
  if (happy > 0) {
    const p = 1 - happy / 0.6;
    pose.y += Math.sin(Math.PI * Math.min(1, p / 0.85)) * 0.5;
    if (p > 0.85) {
      pose.sy *= 0.92;
      pose.sx *= 1.07;
    }
  }
  if (oops > 0) {
    const f = oops / 0.8;
    pose.x = Math.sin(t * 34) * 0.09 * f;
    pose.tilt += Math.sin(t * 22) * 0.09 * f;
    pose.tint = 1 - 0.4 * f;
  }
  if (celebrate > 0) {
    const p = 1 - celebrate / 1.5;
    pose.y += Math.abs(Math.sin(p * Math.PI * 2)) * 0.6;
    if (p < 0.55) pose.sx *= Math.cos((p / 0.55) * Math.PI * 2);
  }
  return pose;
}

export class SpriteMascot extends MascotBase {
  private body: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private walk = 0;

  constructor(scene: THREE.Scene, texture: THREE.Texture) {
    super(scene, 1);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const image = texture.image as { width: number; height: number };
    const geometry = new THREE.PlaneGeometry((SPRITE_HEIGHT * image.width) / image.height, SPRITE_HEIGHT);
    geometry.translate(0, SPRITE_HEIGHT / 2, 0); // stand on the ground, squash from the feet
    this.body = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide, // visible while spinning
        toneMapped: false,
      }),
    );
    this.root.add(this.body);
  }

  /** rejects if the picture is missing or cannot be decoded */
  static async load(scene: THREE.Scene, url: string): Promise<SpriteMascot> {
    return new SpriteMascot(scene, await new THREE.TextureLoader().loadAsync(url));
  }

  update(dt: number, t: number) {
    this.move(dt);
    this.walk += dt * Math.abs(this.vx) * 3.4;
    this.happyT = Math.max(0, this.happyT - dt);
    this.oopsT = Math.max(0, this.oopsT - dt);
    this.celT = Math.max(0, this.celT - dt);
    const pose = spritePose({
      t,
      vx: this.vx,
      walk: this.walk,
      happy: this.happyT,
      oops: this.oopsT,
      celebrate: this.celT,
    });
    this.body.position.set(pose.x, pose.y, 0);
    this.body.scale.set(pose.sx, pose.sy, 1);
    this.body.rotation.z = pose.tilt;
    this.body.material.color.setRGB(1, pose.tint, pose.tint);
  }

  dispose() {
    this.body.material.map?.dispose();
    super.dispose();
  }
}
