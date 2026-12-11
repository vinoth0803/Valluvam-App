import type { LevelConfig, LevelId } from './types';

export const LEVELS: Record<LevelId, LevelConfig> = {
  1: { id: 1, name: 'Read', ta: 'படி', speed: 1.25, interval: 1.75, maxActive: 2, outsiders: 1, hide: 0 },
  2: { id: 2, name: 'Recall', ta: 'நினை', speed: 1.6, interval: 1.45, maxActive: 3, outsiders: 2, hide: 0.45 },
  3: { id: 3, name: 'Master', ta: 'வெல்', speed: 2.0, interval: 1.2, maxActive: 3, outsiders: 3, hide: 1 },
};

export const LEVEL_IDS: LevelId[] = [1, 2, 3];
export const MAX_LIVES = 3;

/** Distractor words that are not part of any Kural line on screen */
export const OUTSIDERS = ['நிலம்', 'அறிவு', 'கல்வி', 'அன்பு', 'உயிர்', 'மழை', 'நட்பு', 'வானம்'];

export const SCORE = { word: 100, complete: 250, perfect: 100 };

export function starsFor(mistakes: number): 1 | 2 | 3 {
  return mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
}
