import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PuppetMascot, puppetPose, type PuppetManifest } from './puppetMascot';
import { SPRITE_HEIGHT } from './spriteMascot';

const calm = { t: 0, vx: 0, walk: 0, happy: 0, oops: 0, celebrate: 0, lookDx: 0 };

describe('puppetPose', () => {
  it('rests when nothing happens', () => {
    const p = puppetPose(calm);
    expect(Math.abs(p.head)).toBeLessThan(0.02);
    expect(Math.abs(p.arm)).toBeLessThan(0.02);
  });

  it('turns the head toward the word and never too far', () => {
    expect(puppetPose({ ...calm, lookDx: 3 }).head).toBeLessThan(0);
    expect(puppetPose({ ...calm, lookDx: -3 }).head).toBeGreaterThan(0);
    expect(Math.abs(puppetPose({ ...calm, lookDx: 100 }).head)).toBeLessThanOrEqual(0.15);
  });

  it('raises the arm when happy, lowers it on a mistake, within its limit', () => {
    expect(puppetPose({ ...calm, t: 0.01, happy: 0.5 }).arm).toBeLessThan(-0.05);
    expect(puppetPose({ ...calm, oops: 0.8 }).arm).toBeGreaterThan(0.05);
    for (let t = 0; t < 3; t += 0.05) {
      expect(Math.abs(puppetPose({ ...calm, t, happy: 0.5, celebrate: 1 }).arm)).toBeLessThanOrEqual(0.25);
    }
  });
});

const manifest: PuppetManifest = {
  size: [409, 768],
  layers: [
    { name: 'body', file: 'body.webp', box: [104, 218, 305, 550], pivot: [204.5, 768] },
    { name: 'arm', file: 'arm.webp', box: [0, 239, 157, 155], pivot: [130, 275] },
    { name: 'head', file: 'head.webp', box: [91, 0, 209, 287], pivot: [220, 241] },
  ],
};
const texture = () => new THREE.Texture({ width: 10, height: 10 } as HTMLImageElement);

describe('PuppetMascot', () => {
  it('stands as tall as the single picture, follows the target and cleans up', () => {
    const scene = new THREE.Scene();
    const mascot = new PuppetMascot(scene, manifest, { body: texture(), arm: texture(), head: texture() });
    mascot.setGround(-5, 3);
    mascot.aim(2);
    for (let i = 0; i < 100; i++) mascot.update(0.02, i * 0.02, { x: 3 });
    expect(mascot.x).toBeCloseTo(2, 1);
    const size = new THREE.Box3().setFromObject(mascot.root).getSize(new THREE.Vector3());
    expect(size.y).toBeCloseTo(SPRITE_HEIGHT, 0);
    mascot.dispose();
    expect(scene.children).not.toContain(mascot.root);
  });
});
