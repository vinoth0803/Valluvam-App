import { describe, expect, it } from 'vitest';
import { FpsProbe, renderProfile, type Tier } from './quality';

function run(fps: number, seconds = 5) {
  const probe = new FpsProbe();
  const verdicts: Tier[] = [];
  for (let i = 0; i < fps * seconds; i++) {
    const v = probe.sample(1 / fps);
    if (v) verdicts.push(v);
  }
  return verdicts;
}

describe('FpsProbe', () => {
  it('says low below 45 fps and high at or above it, only once', () => {
    expect(run(30)).toEqual(['low']);
    expect(run(60)).toEqual(['high']);
    expect(run(50)).toEqual(['high']);
  });

  it('waits for about three seconds of frames', () => {
    expect(run(30, 3)).toEqual([]);
  });

  it('ignores time spent in the background', () => {
    const probe = new FpsProbe();
    for (let i = 0; i < 20; i++) expect(probe.sample(10)).toBeNull();
  });
});

describe('renderProfile', () => {
  it('drops pixel ratio, antialiasing and mascot detail on low', () => {
    expect(renderProfile('low', 3)).toEqual({ pixelRatio: 1, antialias: false, detail: 0.5 });
  });

  it('caps the pixel ratio at 2 on high', () => {
    expect(renderProfile('high', 3).pixelRatio).toBe(2);
    expect(renderProfile('high', 1.5).pixelRatio).toBe(1.5);
  });
});
