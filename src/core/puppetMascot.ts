/**
 * Valluvar cut into three pictures (public/mascot/puppet/): body, open-handed arm and head.
 * Each part moves on its own, so he looks at the falling word, waves the arm and nods.
 * Made by scripts/make_mascot.py. Turning is kept small so the cuts never show.
 */
import * as THREE from 'three';
import { MascotBase } from './mascotBase';
import { SPRITE_HEIGHT, spritePose, type PoseInput } from './spriteMascot';

export interface PuppetLayer {
  name: 'body' | 'arm' | 'head';
  file: string;
  /** x, y, width, height of the part inside the whole picture, in pixels */
  box: [number, number, number, number];
  /** the point the part turns around, in pixels of the whole picture */
  pivot: [number, number];
}

export interface PuppetManifest {
  size: [number, number];
  layers: PuppetLayer[];
}

export interface PuppetInput extends PoseInput {
  /** how far left (-) or right (+) of the mascot the watched word is, in world units; 0 if none */
  lookDx: number;
}

export interface PuppetPose {
  /** radians, positive is anticlockwise; for the arm, negative raises the hand */
  head: number;
  arm: number;
}

const HEAD_MAX = 0.1;
const ARM_MAX = 0.25;
const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v));

export function puppetPose({ t, vx, walk, happy, oops, celebrate, lookDx }: PuppetInput): PuppetPose {
  const step = Math.min(1, Math.abs(vx) / 2);
  let head = -clamp(lookDx * 0.03, HEAD_MAX) + Math.sin(t * 1.3) * 0.012;
  let arm = Math.sin(t * 1.6) * 0.04 + Math.sin(walk) * 0.07 * step;
  if (happy > 0) {
    const f = Math.min(1, happy / 0.3);
    head += Math.sin(t * 20) * 0.03 * f;
    arm = arm * (1 - f) + (-0.2 + Math.sin(t * 28) * 0.1) * f;
  }
  if (oops > 0) {
    const f = oops / 0.8;
    head += Math.sin(t * 32) * 0.08 * f;
    arm = arm * (1 - f) + 0.15 * f;
  }
  if (celebrate > 0) {
    const f = Math.min(1, celebrate / 0.4);
    arm = arm * (1 - f) + (-0.23 + Math.sin(t * 24) * 0.02) * f;
    head += Math.sin(t * 14) * 0.04 * f;
  }
  return { head: clamp(head, HEAD_MAX + 0.05), arm: clamp(arm, ARM_MAX) };
}

type Textured = Record<PuppetLayer['name'], THREE.Texture>;

export class PuppetMascot extends MascotBase {
  private rig = new THREE.Group();
  private head = new THREE.Group();
  private arm = new THREE.Group();
  private materials: THREE.MeshBasicMaterial[] = [];
  private textures: THREE.Texture[] = [];
  private walk = 0;

  constructor(scene: THREE.Scene, manifest: PuppetManifest, textures: Textured) {
    super(scene, 1);
    const [W, H] = manifest.size;
    const k = SPRITE_HEIGHT / H;
    this.root.add(this.rig);
    const groups = { body: this.rig, arm: this.arm, head: this.head };
    this.rig.add(this.arm, this.head);
    manifest.layers.forEach((layer, order) => {
      const texture = textures[layer.name];
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      this.textures.push(texture);
      const [bx, by, bw, bh] = layer.box;
      const [px, py] = layer.pivot;
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      this.materials.push(material);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(bw * k, bh * k), material);
      mesh.renderOrder = order;
      const group = groups[layer.name];
      // the group sits on its pivot; the picture is placed relative to that
      group.position.set((px - W / 2) * k, (H - py) * k, 0);
      mesh.position.set((bx + bw / 2 - px) * k, (py - by - bh / 2) * k, 0);
      group.add(mesh);
    });
  }

  static async load(scene: THREE.Scene, base: string): Promise<PuppetMascot> {
    const response = await fetch(`${base}mascot/puppet/puppet.json`);
    if (!response.ok) throw new Error('no puppet');
    const manifest = (await response.json()) as PuppetManifest;
    const loader = new THREE.TextureLoader();
    const textures = {} as Textured;
    await Promise.all(
      manifest.layers.map(async (layer) => {
        textures[layer.name] = await loader.loadAsync(`${base}mascot/puppet/${layer.file}`);
      }),
    );
    return new PuppetMascot(scene, manifest, textures);
  }

  update(dt: number, t: number, look: { x: number } | null) {
    this.move(dt);
    this.walk += dt * Math.abs(this.vx) * 3.4;
    this.happyT = Math.max(0, this.happyT - dt);
    this.oopsT = Math.max(0, this.oopsT - dt);
    this.celT = Math.max(0, this.celT - dt);
    const input = {
      t,
      vx: this.vx,
      walk: this.walk,
      happy: this.happyT,
      oops: this.oopsT,
      celebrate: this.celT,
    };
    const pose = spritePose(input);
    const parts = puppetPose({ ...input, lookDx: look ? look.x - this.x : 0 });
    this.rig.position.set(pose.x, pose.y, 0);
    this.rig.scale.set(pose.sx, pose.sy, 1);
    this.rig.rotation.z = pose.tilt;
    this.head.rotation.z = parts.head;
    this.arm.rotation.z = parts.arm;
    for (const m of this.materials) m.color.setRGB(1, pose.tint, pose.tint);
  }

  dispose() {
    for (const t of this.textures) t.dispose();
    for (const m of this.materials) m.dispose();
    super.dispose();
  }
}
