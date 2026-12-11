import { describe, expect, it } from 'vitest';
import { groupByChapter, KURALS } from './kurals';
import data from './kurals.json';
import { parseKurals } from './schema';

const good = () => structuredClone(data[0]) as Record<string, unknown>;

describe('parseKurals', () => {
  it('accepts the shipped content', () => {
    expect(parseKurals(data)).toHaveLength(8);
    expect(KURALS.map((k) => k.id)).toEqual([1, 2, 3, 4, 66, 100, 391, 396]);
  });

  it.each([
    [
      'a short line',
      {
        lines: [
          ['a', 'b', 'c'],
          ['d', 'e', 'f'],
        ],
      },
      /4 words then 3 words/,
    ],
    [
      'a blank word',
      {
        lines: [
          ['a', 'b', 'c', ' '],
          ['d', 'e', 'f'],
        ],
      },
      /4 words then 3 words/,
    ],
    ['an empty meaning', { ta: '' }, /"ta" must not be empty/],
    ['a bad number', { id: 1331 }, /1 to 1330/],
    ['a missing flag', { verified: undefined }, /"verified"/],
  ])('rejects %s', (_, change, message) => {
    expect(() => parseKurals([{ ...good(), ...change }])).toThrow(message);
  });

  it('rejects duplicate ids and an empty file', () => {
    expect(() => parseKurals([good(), good()])).toThrow(/duplicate/);
    expect(() => parseKurals([])).toThrow(/non-empty/);
  });
});

describe('groupByChapter', () => {
  it('keeps unlock order and loses nothing', () => {
    const chapters = groupByChapter(KURALS);
    expect(chapters.map((c) => c.items.length)).toEqual([4, 1, 1, 2]);
    expect(chapters.flatMap((c) => c.items.map((i) => i.index))).toEqual(KURALS.map((_, i) => i));
  });
});
