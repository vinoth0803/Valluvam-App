import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp;

/**
 * What the engine expects of any Valluvar: where he is, where he is heading,
 * the catch line, and the three reactions. Shared by the procedural and the GLB mascot.
 */
export abstract class MascotBase {
  /** height of the "catch line" above the feet, in world units */
  static readonly CATCH_HEIGHT = 2.05;

  readonly root = new THREE.Group();
  protected shadow: THREE.Mesh;

  x = 0;
  tx = 0;
  protected vx = 0;
  protected happyT = 0;
  protected oopsT = 0;
  protected celT = 0;
  private xLimit = 1;
  private baseY = 0;

  constructor(
    protected scene: THREE.Scene,
    scale: number,
  ) {
    this.root.scale.setScalar(scale);
    scene.add(this.root);
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 32),
      new THREE.MeshBasicMaterial({ color: 0x5a3a10, transparent: true, opacity: 0.22 }),
    );
    this.shadow.scale.set(1, 0.22, 1);
    scene.add(this.shadow);
  }

  setGround(baseY: number, xLimit: number) {
    this.baseY = baseY;
    this.xLimit = xLimit;
    this.root.position.y = baseY;
    this.shadow.position.set(this.x, baseY + 0.02, -0.3);
    this.x = clamp(this.x, -xLimit, xLimit);
    this.tx = clamp(this.tx, -xLimit, xLimit);
  }

  get limit() {
    return this.xLimit;
  }
  get catchY() {
    return this.baseY + MascotBase.CATCH_HEIGHT;
  }

  aim(worldX: number) {
    this.tx = clamp(worldX, -this.xLimit, this.xLimit);
  }
  happy() {
    this.happyT = 0.6;
  }
  oops() {
    this.oopsT = 0.8;
  }
  celebrate() {
    this.celT = 1.5;
  }
  reset() {
    this.happyT = this.oopsT = this.celT = 0;
  }

  /** ease towards the target */
  protected move(dt: number) {
    const want = clamp((this.tx - this.x) * 12, -10, 10);
    this.vx += (want - this.vx) * Math.min(1, dt * 14);
    this.x = clamp(this.x + this.vx * dt, -this.xLimit, this.xLimit);
    this.root.position.x = this.x;
    this.shadow.position.x = this.x;
  }

  /** advance one frame; `look` is the word card to watch, if any */
  abstract update(dt: number, t: number, look: { x: number } | null): void;

  /** remove from the scene and free GPU memory */
  dispose() {
    for (const object of [this.root, this.shadow]) {
      this.scene.remove(object);
      object.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const material of [o.material].flat()) material.dispose();
      });
    }
  }
}
