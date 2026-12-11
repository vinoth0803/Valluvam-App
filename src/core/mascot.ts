import * as THREE from 'three';

/**
 * Chibi Valluvar — procedural stand-in.
 * To swap in a rigged GLB later, keep this class's public API
 * (x, tx, happy(), oops(), celebrate(), update()) and replace the build() body.
 */
const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;

const mat = (c: number, r = 0.65, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
function add<T extends THREE.Object3D>(parent: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T {
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}

interface Eye {
  g: THREE.Group;
  pupilG: THREE.Group;
  pupil: THREE.Mesh;
}
interface Arm {
  pivot: THREE.Group;
}

export class Mascot {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private head = new THREE.Group();
  private armR!: Arm;
  private armL!: Arm;
  private footL!: THREE.Mesh;
  private footR!: THREE.Mesh;
  private eyes: Eye[] = [];
  private browL!: THREE.Mesh;
  private browR!: THREE.Mesh;
  private mouth!: THREE.Mesh;
  private sweat!: THREE.Mesh;
  private shadow: THREE.Mesh;

  x = 0;
  tx = 0;
  private vx = 0;
  private happyT = 0;
  private oopsT = 0;
  private celT = 0;
  private blinkT = 2.5;
  private blinkD = 0;
  private walk = 0;
  private xLimit = 1;
  private baseY = 0;

  /** height of the "catch line" above the feet, in world units */
  static readonly CATCH_HEIGHT = 2.05;

  private detail: number;

  constructor(
    private scene: THREE.Scene,
    { scale = 0.8, detail = 1 }: { scale?: number; detail?: number } = {},
  ) {
    this.detail = detail;
    this.root.scale.setScalar(scale);
    this.root.add(this.body);
    scene.add(this.root);
    this.build();
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 32),
      new THREE.MeshBasicMaterial({ color: 0x5a3a10, transparent: true, opacity: 0.22 }),
    );
    this.shadow.scale.set(1, 0.22, 1);
    scene.add(this.shadow);
  }

  private build() {
    const body = this.body;
    const segments = (n: number, min: number) => Math.max(min, Math.round(n * this.detail));
    const sph = (r: number, m: THREE.Material, ws = 24, hs = 16) =>
      new THREE.Mesh(new THREE.SphereGeometry(r, segments(ws, 8), segments(hs, 6)), m);
    const mSkin = mat(0xc68657, 0.55),
      mRobe = mat(0xf7f2e6, 0.8),
      mGold = mat(0xd9a227, 0.35, 0.6),
      mHair = mat(0x2a1a10, 0.75),
      mWhite = mat(0xffffff, 0.3),
      mPupil = mat(0x24130a, 0.2),
      mWood = mat(0x9a6a35, 0.85),
      mMouth = mat(0x6b1f1f, 0.5),
      mBead = mat(0x5a2d14, 0.4),
      mSweat = new THREE.MeshStandardMaterial({ color: 0x7cc4ff, roughness: 0.1, transparent: true, opacity: 0.9 });

    // robe
    add(body, new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 1.15, 32), mRobe), 0, 0.62, 0);
    add(body, new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.035, 8, 48), mGold), 0, 0.07, 0).rotation.x = Math.PI / 2;
    add(body, sph(0.53, mRobe), 0, 1.15, 0).scale.set(1, 0.8, 0.85);
    add(body, sph(0.21, mSkin), -0.4, 1.24, 0.1);
    add(body, new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.09, 10, 40), mRobe), 0, 0.98, 0).rotation.set(
      Math.PI / 2,
      0,
      -0.62,
    );
    add(body, new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.028, 8, 40), mGold), 0.04, 1.05, 0).rotation.set(
      Math.PI / 2,
      0,
      -0.62,
    );

    // feet
    this.footL = add(body, sph(0.17, mSkin), -0.22, 0.07, 0.18);
    this.footL.scale.set(1, 0.6, 1.4);
    this.footR = add(body, sph(0.17, mSkin), 0.22, 0.07, 0.18);
    this.footR.scale.set(1, 0.6, 1.4);

    // arms
    const makeArm = (side: number): Arm => {
      const pivot = new THREE.Group();
      pivot.position.set(0.5 * side, 1.25, 0);
      body.add(pivot);
      add(pivot, new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 6, 12), mSkin), 0, -0.33, 0);
      add(pivot, sph(0.14, mSkin), 0, -0.66, 0);
      return { pivot };
    };
    this.armR = makeArm(-1);
    this.armL = makeArm(1);
    add(this.armR.pivot, new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 20), mBead), 0, -0.55, 0).rotation.x =
      Math.PI / 2;
    const bundle = add(
      this.armL.pivot,
      new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.3), mWood),
      0.02,
      -0.72,
      0.16,
    );
    bundle.rotation.z = 0.25;
    add(bundle, new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.32), mGold));

    // head
    const head = this.head;
    head.position.set(0, 1.4, 0);
    body.add(head);
    add(head, sph(0.62, mSkin, 32, 24), 0, 0.55, 0);
    add(head, sph(0.6, mHair), 0, 0.55, -0.14).scale.set(1.02, 1, 0.85);
    add(
      head,
      new THREE.Mesh(
        new THREE.SphereGeometry(0.645, segments(32, 8), segments(16, 6), 0, Math.PI * 2, 0, Math.PI * 0.42),
        mHair,
      ),
      0,
      0.55,
      -0.02,
    ).rotation.x = -0.45;
    add(head, sph(0.28, mHair), 0, 1.2, -0.12);
    add(head, new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 24), mGold), 0, 1.02, -0.1).rotation.x =
      Math.PI / 2 - 0.3;
    add(head, sph(0.11, mSkin), -0.61, 0.52, 0);
    add(head, sph(0.11, mSkin), 0.61, 0.52, 0);
    [
      [0.93, 0.47],
      [0.99, 0.44],
      [1.05, 0.4],
    ].forEach(([y, z]) => {
      add(head, new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.03), mWhite), 0, y, z).rotation.x = -0.75;
    });
    const makeEye = (x: number): Eye => {
      const g = new THREE.Group();
      g.position.set(x, 0.63, 0.5);
      head.add(g);
      add(g, sph(0.15, mWhite)).scale.set(1, 1.15, 0.6);
      const pupilG = new THREE.Group();
      pupilG.position.z = 0.06;
      g.add(pupilG);
      const pupil = add(pupilG, sph(0.095, mPupil));
      pupil.scale.z = 0.6;
      add(pupilG, sph(0.032, mWhite), 0.03, 0.045, 0.05);
      return { g, pupilG, pupil };
    };
    this.eyes = [makeEye(-0.21), makeEye(0.21)];
    this.browL = add(head, new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.05), mHair), -0.21, 0.86, 0.52);
    this.browR = add(head, new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.05), mHair), 0.21, 0.86, 0.52);
    add(head, sph(0.075, mSkin), 0, 0.5, 0.62);
    add(head, sph(0.48, mHair), 0, 0.12, 0.25).scale.set(1.05, 1.15, 0.75);
    this.mouth = add(head, sph(0.07, mMouth), 0, 0.33, 0.6);
    this.mouth.scale.set(1.4, 0.5, 0.5);
    add(head, new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 4, 8), mHair), -0.11, 0.41, 0.6).rotation.z = 1.2;
    add(head, new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 4, 8), mHair), 0.11, 0.41, 0.6).rotation.z = -1.2;
    this.sweat = add(head, sph(0.07, mSweat), 0.58, 0.95, 0.3);
    this.sweat.scale.set(1, 1.5, 1);
    this.sweat.visible = false;
  }

  /** remove from the scene and free GPU memory */
  dispose() {
    for (const object of [this.root, this.shadow]) {
      this.scene.remove(object);
      object.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
    }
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
    return this.baseY + Mascot.CATCH_HEIGHT;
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

  update(dt: number, t: number, look: { x: number } | null) {
    const want = clamp((this.tx - this.x) * 12, -10, 10);
    this.vx += (want - this.vx) * Math.min(1, dt * 14);
    this.x = clamp(this.x + this.vx * dt, -this.xLimit, this.xLimit);
    this.root.position.x = this.x;
    this.shadow.position.x = this.x;
    const sp = Math.abs(this.vx);

    let y = Math.sin(t * 3) * 0.025,
      sx = 1,
      sy = 1 + Math.sin(t * 3) * 0.012;
    let lean = -this.vx * 0.035,
      turn = clamp(this.vx * 0.06, -0.5, 0.5);
    let armRz = -0.25,
      armLz = 0.25,
      armLx = -0.55;
    const armRx = 0;
    let eyeSY = 1,
      eyeS = 1,
      pupilS = 1,
      browY = 0.86,
      mouthY = 0.5,
      headShake = 0;

    this.walk += dt * sp * 3.4;
    const step = Math.min(1, sp / 2);
    this.footL.position.y = 0.07 + Math.max(0, Math.sin(this.walk)) * 0.12 * step;
    this.footR.position.y = 0.07 + Math.max(0, -Math.sin(this.walk)) * 0.12 * step;
    y += Math.abs(Math.sin(this.walk)) * 0.05 * step;

    if (this.happyT > 0) {
      this.happyT -= dt;
      const p = 1 - Math.max(0, this.happyT) / 0.6;
      y += Math.sin(Math.PI * Math.min(1, p / 0.85)) * 0.55;
      if (p > 0.85) {
        sy *= 0.9;
        sx *= 1.08;
      }
      armRz = -2.3;
      armLz = 1.4;
      armLx = -1.1;
      eyeSY = 0.3;
      mouthY = 1.5;
      browY = 0.9;
    }
    if (this.oopsT > 0) {
      this.oopsT -= dt;
      const f = Math.max(0, this.oopsT) / 0.8;
      headShake = Math.sin(t * 28) * 0.35 * f;
      lean += Math.sin(t * 20) * 0.08 * f;
      eyeS = 1.2;
      pupilS = 0.65;
      browY = 0.93;
      armRz = -0.6;
      armLz = 0.6;
      this.sweat.visible = true;
      this.sweat.position.y = 0.95 - (1 - f) * 0.3;
    } else this.sweat.visible = false;
    if (this.celT > 0) {
      this.celT -= dt;
      const p = 1 - Math.max(0, this.celT) / 1.5;
      y += Math.abs(Math.sin(p * Math.PI * 2)) * 0.7;
      turn = p < 0.55 ? (p / 0.55) * Math.PI * 2 : 0;
      armRz = -2.5 + Math.sin(t * 18) * 0.3;
      armLz = 2.5 - Math.sin(t * 18) * 0.3;
      armLx = 0;
      eyeSY = 0.3;
      mouthY = 1.6;
    }

    this.blinkT -= dt;
    if (this.blinkT < 0) {
      this.blinkD = 0.13;
      this.blinkT = 2 + Math.random() * 2.5;
    }
    if (this.blinkD > 0) {
      this.blinkD -= dt;
      eyeSY = Math.min(eyeSY, 0.1);
    }

    const body = this.body;
    body.position.y = y;
    body.scale.set(sx, sy, sx);
    body.rotation.z = lerp(body.rotation.z, lean, Math.min(1, dt * 10));
    body.rotation.y = this.celT > 0 ? turn : lerp(body.rotation.y, turn, Math.min(1, dt * 8));
    this.head.rotation.y = headShake;
    this.head.rotation.z = Math.sin(t * 1.5) * 0.05;
    const k = Math.min(1, dt * 14);
    this.armR.pivot.rotation.z = lerp(this.armR.pivot.rotation.z, armRz, k);
    this.armL.pivot.rotation.z = lerp(this.armL.pivot.rotation.z, armLz, k);
    this.armR.pivot.rotation.x = lerp(this.armR.pivot.rotation.x, armRx, k);
    this.armL.pivot.rotation.x = lerp(this.armL.pivot.rotation.x, armLx, k);
    for (const e of this.eyes) {
      e.g.scale.x = lerp(e.g.scale.x, eyeS, k);
      e.g.scale.y = lerp(e.g.scale.y, eyeS * eyeSY, Math.min(1, dt * 30));
      e.pupil.scale.setScalar(lerp(e.pupil.scale.x, pupilS, k));
      e.pupil.scale.z = 0.6;
    }
    this.browL.position.y = this.browR.position.y = lerp(this.browL.position.y, browY, k);
    this.mouth.scale.y = lerp(this.mouth.scale.y, mouthY, k);

    const lx = look ? clamp((look.x - this.x) * 0.025, -0.045, 0.045) : 0;
    const ly = look ? 0.03 : 0;
    for (const e of this.eyes) {
      e.pupilG.position.x = lerp(e.pupilG.position.x, lx, k);
      e.pupilG.position.y = lerp(e.pupilG.position.y, ly, k);
    }
  }
}
