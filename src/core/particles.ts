import * as THREE from 'three';

interface Particle {
  m: THREE.Mesh<THREE.OctahedronGeometry, THREE.MeshBasicMaterial>;
  vx: number;
  vy: number;
  life: number;
}

export class Particles {
  private list: Particle[] = [];
  /** share of each burst actually drawn */
  density = 1;
  private geo = new THREE.OctahedronGeometry(0.07);
  constructor(private scene: THREE.Scene) {}

  burst(x: number, y: number, n: number, colors: number[], up = 4) {
    for (let i = 0; i < Math.ceil(n * this.density); i++) {
      const m = new THREE.Mesh(
        this.geo,
        new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, toneMapped: false }),
      );
      m.position.set(x, y, 1.2);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2,
        s = 1.5 + Math.random() * 2.5;
      this.list.push({ m, vx: Math.cos(a) * s, vy: Math.abs(Math.sin(a)) * s + up, life: 0.9 + Math.random() * 0.5 });
    }
  }

  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      p.vy -= 9 * dt;
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.rotation.x += dt * 8;
      p.m.rotation.y += dt * 6;
      p.m.material.opacity = Math.min(1, p.life * 2);
      if (p.life <= 0) {
        this.scene.remove(p.m);
        p.m.material.dispose();
        this.list.splice(i, 1);
      }
    }
  }

  clear() {
    for (const p of this.list) {
      this.scene.remove(p.m);
      p.m.material.dispose();
    }
    this.list = [];
  }
}
