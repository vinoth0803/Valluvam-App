import { describe, expect, it } from 'vitest';
import corpus from './corpus.json';
import data from './kurals.json';
import { chapterOf, CHAPTERS, CURATED, kuralIds, KURALS, PAALS, paalChapters, paalOfChapter } from './kurals';
import { parseCorpus, parseKurals } from './schema';

const good = () => structuredClone(data[0]) as Record<string, unknown>;

describe('the Thirukkural', () => {
  it('has 1330 Kurals numbered in order, each 4 + 3 words', () => {
    expect(KURALS).toHaveLength(1330);
    expect(KURALS.every((k, i) => k.id === i + 1)).toBe(true);
    expect(KURALS.every((k) => k.lines[0].length === 4 && k.lines[1].length === 3)).toBe(true);
  });

  it('has 133 chapters in 3 Paals', () => {
    expect(CHAPTERS).toHaveLength(133);
    expect(PAALS.map((p) => paalChapters(p).length)).toEqual([38, 70, 25]);
    expect(PAALS.flatMap(paalChapters).map((c) => c.number)).toEqual(CHAPTERS.map((c) => c.number));
    expect(PAALS.reduce((n, p) => n + p.iyals.length, 0)).toBe(9);
  });

  it('places Kurals in chapters of ten', () => {
    expect(kuralIds(40)).toEqual([391, 392, 393, 394, 395, 396, 397, 398, 399, 400]);
    expect([chapterOf(1), chapterOf(10), chapterOf(11), chapterOf(1330)]).toEqual([1, 1, 2, 133]);
    expect(paalOfChapter(39).number).toBe(2);
  });

  it('keeps the eight hand-written entries exactly as written', () => {
    expect(CURATED.map((k) => k.id)).toEqual([1, 2, 3, 4, 66, 100, 391, 396]);
    for (const k of CURATED) expect(KURALS[k.id - 1]).toEqual(data.find((d) => d.id === k.id));
    expect(CHAPTERS[6].name).toBe(KURALS[65].chapter);
  });
});

describe('parseKurals', () => {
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

describe('parseCorpus', () => {
  it('rejects a missing Kural or a bad split, naming it', () => {
    expect(() => parseCorpus(corpus.slice(1))).toThrow(/1330/);
    const broken = structuredClone(corpus);
    broken[41] = ['a b c', 'd e f'];
    expect(() => parseCorpus(broken)).toThrow(/Kural 42/);
  });
});
