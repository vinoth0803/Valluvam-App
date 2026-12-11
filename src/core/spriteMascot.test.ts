import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SPRITE_HEIGHT, SpriteMascot, spritePose } from './spriteMascot';

const calm = { t: 0, vx: 0, walk: 0, happy: 0, oops: 0, celebrate: 0 };

describe('spritePose', () => {
  it('stands still when nothing is happening', () => {
    expect(spritePose(calm)).toMatchObject({ x: 0, y: 0, sx: 1, sy: 1, tint: 1 });
  });

  it('hops when happy, flushes on a mistake and spins when celebrating', () => {
    expect(spritePose({ ...calm, happy: 0.3 }).y).toBeGreaterThan(0.3);
    expect(spritePose({ ...calm, oops: 0.8 }).tint).toBeLessThan(1);
    expect(spritePose({ ...calm, celebrate: 1.5 - 0.55 * 1.5 * 0.5 }).sx).toBeCloseTo(-1);
  });
});

describe('SpriteMascot', () => {
  it('keeps the picture’s shape, walks to the target and cleans up', () => {
    const scene = new THREE.Scene();
    const mascot = new SpriteMascot(scene, new THREE.Texture({ width: 409, height: 768 } as HTMLImageElement));
    mascot.setGround(-5, 3);
    mascot.aim(2);
    for (let i = 0; i < 100; i++) mascot.update(0.02, i * 0.02);
    expect(mascot.x).toBeCloseTo(2, 1);
    const size = new THREE.Box3().setFromObject(mascot.root).getSize(new THREE.Vector3());
    expect(size.x / size.y).toBeCloseTo(409 / 768, 1);
    expect(size.y).toBeCloseTo(SPRITE_HEIGHT, 1);
    mascot.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
