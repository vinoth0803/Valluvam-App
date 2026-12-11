/**
 * Pure game rules: no Three.js, no DOM, no timers.
 * The engine owns the scene and calls these to decide what happens.
 */
import { COMBO_MIN, MAX_LIVES, SCORE } from './levels';
import type { GameSnapshot, LevelConfig } from './types';

export type CatchOutcome = 'correct' | 'complete' | 'wrong' | 'over' | 'ignored';

export const idleRun = (): GameSnapshot => ({
  status: 'idle',
  idx: 0,
  lives: MAX_LIVES,
  score: 0,
  mistakes: 0,
  combo: 0,
  peeksUsed: 0,
});
export const newRun = (): GameSnapshot => ({ ...idleRun(), status: 'play' });

/** The player caught `text`. Returns the next state; the input is not modified. */
export function catchWord(
  run: GameSnapshot,
  words: readonly string[],
  text: string,
): { run: GameSnapshot; outcome: CatchOutcome } {
  if (run.status !== 'play') return { run, outcome: 'ignored' };

  if (text !== words[run.idx]) {
    const lives = run.lives - 1;
    const over = lives <= 0;
    return {
      run: { ...run, lives, mistakes: run.mistakes + 1, combo: 0, status: over ? 'over' : 'play' },
      outcome: over ? 'over' : 'wrong',
    };
  }

  const idx = run.idx + 1;
  const combo = run.combo + 1;
  let score = run.score + SCORE.word + (combo >= COMBO_MIN ? SCORE.combo : 0);
  if (idx < words.length) return { run: { ...run, idx, score, combo }, outcome: 'correct' };

  score += SCORE.complete + (run.mistakes === 0 ? SCORE.perfect : 0);
  return { run: { ...run, idx, score, combo, status: 'done' }, outcome: 'complete' };
}

/** Spend a peek, if the level still allows one. */
export function takePeek(run: GameSnapshot, level: LevelConfig): GameSnapshot | null {
  if (run.status !== 'play' || run.peeksUsed >= level.peeks) return null;
  return { ...run, peeksUsed: run.peeksUsed + 1 };
}

/** 💎: a finished Master run with no mistakes and no peek */
export function earnsDiamond(level: LevelConfig, run: GameSnapshot): boolean {
  return level.id === 3 && run.status === 'done' && run.mistakes === 0 && run.peeksUsed === 0;
}

export function starsFor(mistakes: number): 1 | 2 | 3 {
  return mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
}

export interface PickWordInput {
  words: readonly string[];
  idx: number;
  /** distractors allowed at this level */
  outsiders: readonly string[];
  /** words currently falling */
  onScreen: ReadonlySet<string>;
  /** seconds since the needed word was last spawned */
  sinceNeed: number;
}

/** Which word should fall next, or null if there is nothing new to show. */
export function pickWord(
  { words, idx, outsiders, onScreen, sinceNeed }: PickWordInput,
  random: () => number = Math.random,
): string | null {
  const need = words[idx];
  if (!onScreen.has(need) && (onScreen.size === 0 || random() < 0.55 || sinceNeed > 2.2)) return need;
  const pool = words
    .filter((w) => w !== need)
    .concat(outsiders)
    .filter((w) => !onScreen.has(w));
  return pool.length ? pool[Math.floor(random() * pool.length)] : null;
}
