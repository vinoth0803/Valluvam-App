import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KURALS, PAALS } from '../data/kurals';
import {
  chapterProgress,
  currentChapter,
  currentKural,
  isKuralUnlocked,
  isLevelUnlocked,
  progress,
  starsOf,
  totalStars,
  type Progress,
} from './progress';

const fresh = (): Progress => ({ ...progress.get(), stars: {}, best: {}, diamonds: {} });

describe('unlock rules', () => {
  it('opens the first Kural of every chapter, and only Level 1', () => {
    const p = fresh();
    expect(isKuralUnlocked(p, 0)).toBe(true);
    expect(isKuralUnlocked(p, 1)).toBe(false);
    expect(isKuralUnlocked(p, 10)).toBe(true); // Kural 11
    expect(isKuralUnlocked(p, 1320)).toBe(true); // Kural 1321
    expect(isLevelUnlocked(p, KURALS[0].id, 1)).toBe(true);
    expect(isLevelUnlocked(p, KURALS[0].id, 2)).toBe(false);
  });

  it('clearing Level 1 opens the next Kural and Level 2', () => {
    const p = { ...fresh(), stars: { 1: { 1: 1 } } };
    expect(isKuralUnlocked(p, 1)).toBe(true);
    expect(isKuralUnlocked(p, 2)).toBe(false);
    expect(isLevelUnlocked(p, 1, 2)).toBe(true);
    expect(isLevelUnlocked(p, 1, 3)).toBe(false);
  });

  it('keeps a Kural open that was already played in an earlier version', () => {
    const p = { ...fresh(), stars: { 66: { 1: 3 } } };
    expect(isKuralUnlocked(p, 65)).toBe(true);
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

describe('the journey', () => {
  const cleared = (...ids: number[]) => ({ ...fresh(), stars: Object.fromEntries(ids.map((id) => [id, { 1: 2 }])) });

  it('counts cleared Kurals and stars in a chapter', () => {
    expect(chapterProgress(cleared(1, 2, 11), 1)).toEqual({ cleared: 2, stars: 4 });
  });

  it('puts the player on the first Kural not yet cleared', () => {
    expect(currentKural(fresh(), 3)).toBe(21);
    expect(currentKural(cleared(21, 22), 3)).toBe(23);
    expect(currentKural(cleared(...Array.from({ length: 10 }, (_, i) => 21 + i)), 3)).toBe(30);
  });

  it('puts the player on a chapter under way, else the first not started', () => {
    const [virtue, wealth] = PAALS;
    expect(currentChapter(fresh(), virtue)).toBe(1);
    expect(currentChapter(cleared(41), virtue)).toBe(5);
    expect(currentChapter(fresh(), wealth)).toBe(39);
  });
});
