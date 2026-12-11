/*
 * CONTENT — add more Kurals to kurals.json; the game, map and progress pick them up automatically.
 * Each Kural: line 1 = 4 words, line 2 = 3 words (the traditional seer split). Keep the Kurals of one
 * Adhikaram next to each other: the order of the file is the unlock order.
 *
 * ⚠️  verified: false → text and meanings are a draft. Have a Tamil teacher check each one
 *     before a public release, then flip `verified` to true.
 */
import type { Kural } from '../core/types';
import data from './kurals.json';
import { parseKurals } from './schema';

export const KURALS: Kural[] = parseKurals(data);

export const kuralWords = (k: Kural) => [...k.lines[0], ...k.lines[1]];

export interface Chapter {
  name: string;
  nameEn: string;
  /** Kurals of this Adhikaram with their position in KURALS (the unlock order) */
  items: { kural: Kural; index: number }[];
}

/** Group by Adhikaram, keeping the order in which each chapter first appears */
export function groupByChapter(kurals: readonly Kural[]): Chapter[] {
  const chapters = new Map<string, Chapter>();
  kurals.forEach((kural, index) => {
    let ch = chapters.get(kural.chapter);
    if (!ch) chapters.set(kural.chapter, (ch = { name: kural.chapter, nameEn: kural.chapterEn, items: [] }));
    ch.items.push({ kural, index });
  });
  return [...chapters.values()];
}
