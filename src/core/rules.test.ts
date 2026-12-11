import { describe, expect, it } from 'vitest';
import { KURALS, kuralWords } from '../data/kurals';
import { LEVELS, MAX_LIVES, SCORE } from './levels';
import { catchWord, earnsDiamond, idleRun, newRun, pickWord, starsFor, takePeek } from './rules';
import type { GameSnapshot } from './types';

const words = ['a', 'b', 'c'];

/** catch each text in turn, returning the last state and every outcome */
function play(list: readonly string[], catches: readonly string[], from: GameSnapshot = newRun()) {
  let run = from;
  const outcomes = catches.map((text) => {
    const r = catchWord(run, list, text);
    run = r.run;
    return r.outcome;
  });
  return { run, outcomes };
}

describe('catchWord', () => {
  it('advances on the correct word without touching the input', () => {
    const start = newRun();
    const { run, outcome } = catchWord(start, words, 'a');
    expect(outcome).toBe('correct');
    expect(run).toMatchObject({ idx: 1, score: SCORE.word, lives: MAX_LIVES, mistakes: 0, status: 'play' });
    expect(start.idx).toBe(0);
  });

  it('costs a life for a wrong word and does not advance', () => {
    const { run, outcome } = catchWord(newRun(), words, 'b');
    expect(outcome).toBe('wrong');
    expect(run).toMatchObject({ idx: 0, score: 0, lives: MAX_LIVES - 1, mistakes: 1, status: 'play' });
  });

  it('ends the run at 0 lives', () => {
    const { run, outcomes } = play(words, ['x', 'x', 'x']);
    expect(outcomes).toEqual(['wrong', 'wrong', 'over']);
    expect(run).toMatchObject({ lives: 0, status: 'over' });
  });

  it('marks the run done when the last word is caught', () => {
    const { run, outcomes } = play(words, words);
    expect(outcomes).toEqual(['correct', 'correct', 'complete']);
    expect(run).toMatchObject({ idx: 3, status: 'done' });
  });

  it('ignores catches when not playing', () => {
    for (const status of ['idle', 'paused', 'done', 'over'] as const) {
      const from = { ...idleRun(), status };
      expect(catchWord(from, words, 'a')).toEqual({ run: from, outcome: 'ignored' });
    }
  });
});

describe('score', () => {
  it('adds the completion and perfect bonuses to a clean run', () => {
    // the 3rd catch in a row also earns one combo bonus
    expect(play(words, words).run.score).toBe(3 * SCORE.word + SCORE.combo + SCORE.complete + SCORE.perfect);
  });

  it('drops the perfect bonus after a mistake', () => {
    expect(play(words, ['x', ...words]).run.score).toBe(3 * SCORE.word + SCORE.combo + SCORE.complete);
  });
});

describe('combo', () => {
  const long = ['a', 'b', 'c', 'd', 'e'];

  it('adds a bonus from the third catch in a row', () => {
    expect(play(long, ['a', 'b']).run.score).toBe(2 * SCORE.word);
    expect(play(long, ['a', 'b', 'c', 'd']).run).toMatchObject({ combo: 4, score: 4 * SCORE.word + 2 * SCORE.combo });
  });

  it('resets on a wrong catch', () => {
    const { run } = play(long, ['a', 'b', 'x', 'c']);
    expect(run).toMatchObject({ combo: 1, score: 3 * SCORE.word });
  });
});

describe('peek and 💎', () => {
  const master = LEVELS[3];

  it('allows one peek per Master run and none at other levels', () => {
    const first = takePeek(newRun(), master)!;
    expect(first.peeksUsed).toBe(1);
    expect(takePeek(first, master)).toBeNull();
    expect(takePeek(newRun(), LEVELS[2])).toBeNull();
    expect(takePeek(idleRun(), master)).toBeNull();
  });

  it('awards 💎 only for a clean Master run without a peek', () => {
    expect(earnsDiamond(master, play(words, words).run)).toBe(true);
    expect(earnsDiamond(master, play(words, words, takePeek(newRun(), master)!).run)).toBe(false);
    expect(earnsDiamond(master, play(words, ['x', ...words]).run)).toBe(false);
    expect(earnsDiamond(LEVELS[2], play(words, words).run)).toBe(false);
    expect(earnsDiamond(master, newRun())).toBe(false);
  });
});

describe('starsFor', () => {
  it.each([
    [0, 3],
    [1, 2],
    [2, 1],
    [3, 1],
  ])('%i mistakes → %i stars', (mistakes, stars) => {
    expect(starsFor(mistakes)).toBe(stars);
  });
});

describe('pickWord', () => {
  const base = { words, idx: 0, outsiders: ['z'], onScreen: new Set<string>(), sinceNeed: 0 };

  it('drops the needed word onto an empty screen', () => {
    expect(pickWord(base, () => 0.99)).toBe('a');
  });

  it('forces the needed word after a long wait', () => {
    expect(pickWord({ ...base, onScreen: new Set(['b']), sinceNeed: 3 }, () => 0.99)).toBe('a');
  });

  it('otherwise picks a distractor that is not already falling', () => {
    expect(pickWord({ ...base, onScreen: new Set(['a', 'b']) }, () => 0)).toBe('c');
  });

  it('returns null when every word is already falling', () => {
    expect(pickWord({ ...base, onScreen: new Set([...words, 'z']) }, () => 0)).toBeNull();
  });
});

describe('Kural 396 (தூறும் appears twice)', () => {
  const k = KURALS.find((x) => x.id === 396)!;
  const list = kuralWords(k);

  it('really contains the repeated word', () => {
    expect(list.filter((w) => w === 'தூறும்')).toHaveLength(2);
  });

  it('can be completed, each catch advancing exactly one word', () => {
    let run = newRun();
    list.forEach((w, i) => {
      run = catchWord(run, list, w).run;
      expect(run.idx).toBe(i + 1);
    });
    expect(run).toMatchObject({ status: 'done', mistakes: 0 });
  });

  it('keeps offering தூறும் for its second position', () => {
    const idx = list.lastIndexOf('தூறும்');
    expect(pickWord({ words: list, idx, outsiders: [], onScreen: new Set(), sinceNeed: 0 })).toBe('தூறும்');
  });
});
