import { useSyncExternalStore } from 'react';
import type { Quality } from '../core/quality';
import type { LevelId } from '../core/types';
import { KURALS } from '../data/kurals';

/**
 * Local progress + settings, saved on the device (localStorage).
 * Works the same in the browser, the installed PWA and the Android WebView.
 */
export type Lang = 'en' | 'ta';
export interface Settings {
  sound: boolean;
  haptics: boolean;
  /** language of buttons and labels (Kural text and meanings are always shown) */
  lang: Lang;
  quality: Quality;
}
export interface Progress {
  /** stars[kuralId][level] = 1..3 (best) */
  stars: Record<number, Partial<Record<LevelId, number>>>;
  best: Record<number, number>;
  /** Kurals with the 💎 badge */
  diamonds: Record<number, boolean>;
  settings: Settings;
}

const KEY = 'valluvam:v1';
const empty: Progress = {
  stars: {},
  best: {},
  diamonds: {},
  settings: { sound: true, haptics: true, lang: 'en', quality: 'auto' },
};

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Progress>;
      return { ...empty, ...p, settings: { ...empty.settings, ...p.settings } };
    }
  } catch {
    /* storage unavailable */
  }
  return empty;
}

let state = load();
const subs = new Set<() => void>();
function set(next: Progress) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  subs.forEach((s) => s());
}

export const progress = {
  get: () => state,
  subscribe(cb: () => void) {
    subs.add(cb);
    return () => {
      subs.delete(cb);
    };
  },

  record(kuralId: number, level: LevelId, stars: number, score: number, diamond = false) {
    const k = { ...(state.stars[kuralId] || {}) };
    k[level] = Math.max(k[level] || 0, stars);
    set({
      ...state,
      stars: { ...state.stars, [kuralId]: k },
      best: { ...state.best, [kuralId]: Math.max(state.best[kuralId] || 0, score) },
      diamonds: diamond ? { ...state.diamonds, [kuralId]: true } : state.diamonds,
    });
  },
  setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
    set({ ...state, settings: { ...state.settings, [key]: value } });
  },
  reset() {
    set({ ...empty, settings: state.settings });
  },
};

export function useProgress() {
  return useSyncExternalStore(progress.subscribe, progress.get, progress.get);
}

/* ---- derived helpers ---- */

export const starsOf = (p: Progress, kuralId: number, level: LevelId) => p.stars[kuralId]?.[level] || 0;

export const totalStars = (p: Progress) =>
  Object.values(p.stars).reduce((sum, lv) => sum + Object.values(lv).reduce((a, b) => a + (b || 0), 0), 0);

/** A Kural unlocks when the previous one has Level 1 cleared */
export function isKuralUnlocked(p: Progress, index: number) {
  if (index === 0) return true;
  return starsOf(p, KURALS[index - 1].id, 1) > 0;
}

/** Level n unlocks when level n-1 of the same Kural is cleared */
export function isLevelUnlocked(p: Progress, kuralId: number, level: LevelId) {
  return level === 1 || starsOf(p, kuralId, (level - 1) as LevelId) > 0;
}
