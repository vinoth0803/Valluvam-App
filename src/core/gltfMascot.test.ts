import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { clipFor, GltfMascot, type ClipName } from './gltfMascot';

const clip = (name: string) => new THREE.AnimationClip(name, 1, []);

function mascot(names: ClipName[] = ['idle', 'walk', 'happy', 'oops', 'celebrate']) {
  const scene = new THREE.Scene();
  const m = new GltfMascot(scene, { scene: new THREE.Group(), animations: names.map(clip) });
  m.setGround(-5, 3);
  return { scene, m };
}

const step = (m: GltfMascot, seconds: number) => {
  for (let t = 0; t < seconds; t += 0.02) m.update(0.02);
};

describe('clipFor', () => {
  const calm = { celebrating: false, oops: false, happy: false, speed: 0 };

  it('ranks celebrate > oops > happy > walk > idle', () => {
    expect(clipFor(calm)).toBe('idle');
    expect(clipFor({ ...calm, speed: 2 })).toBe('walk');
    expect(clipFor({ ...calm, speed: 2, happy: true })).toBe('happy');
    expect(clipFor({ ...calm, happy: true, oops: true })).toBe('oops');
    expect(clipFor({ ...calm, oops: true, celebrating: true })).toBe('celebrate');
  });
});

describe('GltfMascot', () => {
  it('walks to the target, then idles', () => {
    const { m } = mascot();
    m.aim(2);
    step(m, 0.05);
    expect(m.clip).toBe('walk');
    step(m, 2);
    expect(m.x).toBeCloseTo(2, 1);
    expect(m.clip).toBe('idle');
  });

  it('plays a reaction and returns to idle', () => {
    const { m } = mascot();
    m.oops();
    step(m, 0.1);
    expect(m.clip).toBe('oops');
    step(m, 1);
    expect(m.clip).toBe('idle');
  });

  it('keeps the same limits and catch line as the procedural mascot', () => {
    const { m } = mascot();
    m.aim(99);
    expect(m.tx).toBe(m.limit);
    expect(m.catchY).toBeCloseTo(-5 + 2.05);
  });

  it('copes with a model that has only some clips, and cleans up', () => {
    const { scene, m } = mascot(['idle']);
    m.happy();
    expect(() => step(m, 1)).not.toThrow();
    m.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
