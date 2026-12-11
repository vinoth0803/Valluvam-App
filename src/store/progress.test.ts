import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KURALS } from '../data/kurals';
import { isKuralUnlocked, isLevelUnlocked, progress, starsOf, totalStars, type Progress } from './progress';

const fresh = (): Progress => ({ ...progress.get(), stars: {}, best: {}, diamonds: {} });

describe('unlock rules', () => {
  it('opens only the first Kural and Level 1 at the start', () => {
    const p = fresh();
    expect(isKuralUnlocked(p, 0)).toBe(true);
    expect(isKuralUnlocked(p, 1)).toBe(false);
    expect(isLevelUnlocked(p, KURALS[0].id, 1)).toBe(true);
    expect(isLevelUnlocked(p, KURALS[0].id, 2)).toBe(false);
  });

  it('clearing Level 1 opens the next Kural and Level 2', () => {
    const p = { ...fresh(), stars: { [KURALS[0].id]: { 1: 1 } } };
    expect(isKuralUnlocked(p, 1)).toBe(true);
    expect(isKuralUnlocked(p, 2)).toBe(false);
    expect(isLevelUnlocked(p, KURALS[0].id, 2)).toBe(true);
    expect(isLevelUnlocked(p, KURALS[0].id, 3)).toBe(false);
  });

  it('opens Level 3 only after Level 2', () => {
    const p = { ...fresh(), stars: { [KURALS[0].id]: { 1: 3, 2: 2 } } };
    expect(isLevelUnlocked(p, KURALS[0].id, 3)).toBe(true);
  });
});

describe('record', () => {
  beforeEach(() => progress.reset());

  it('keeps the best stars and score', () => {
    progress.record(1, 1, 3, 900);
    progress.record(1, 1, 1, 400);
    expect(starsOf(progress.get(), 1, 1)).toBe(3);
    expect(progress.get().best[1]).toBe(900);
    expect(totalStars(progress.get())).toBe(3);
  });

  it('keeps a 💎 once earned', () => {
    progress.record(1, 3, 3, 900, true);
    progress.record(1, 3, 1, 400, false);
    expect(progress.get().diamonds[1]).toBe(true);
  });
});

describe('saved data from the first release', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads with defaults for the new fields', async () => {
    const old = { stars: { 1: { 1: 3 } }, best: { 1: 900 }, settings: { sound: false, haptics: true } };
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(old), setItem: () => {} });
    vi.resetModules();
    const { progress: loaded } = await import('./progress');
    expect(loaded.get()).toMatchObject({
      ...old,
      diamonds: {},
      settings: { ...old.settings, lang: 'en', quality: 'auto' },
    });
  });
});
