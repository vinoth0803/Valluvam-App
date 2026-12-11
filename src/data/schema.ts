import type { Kural } from '../core/types';

const TEXT_FIELDS = ['chapter', 'chapterEn', 'ta', 'en', 'life'] as const;
const LINE_LENGTHS = [4, 3];

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

/**
 * Checks the shape of the Kural content and returns it typed.
 * Throws one error listing every problem, so a content editor can fix them in one pass.
 */
export function parseKurals(data: unknown): Kural[] {
  if (!Array.isArray(data) || data.length === 0) throw new Error('kurals.json: expected a non-empty array');
  const problems: string[] = [];
  const seen = new Set<number>();

  data.forEach((entry: unknown, i) => {
    const k = (entry ?? {}) as Record<string, unknown>;
    const at = `entry ${i + 1} (Kural ${String(k.id)})`;
    const id = k.id;
    if (typeof id !== 'number' || !Number.isInteger(id) || id < 1 || id > 1330) {
      problems.push(`${at}: id must be a whole number from 1 to 1330`);
    } else if (seen.has(id)) problems.push(`${at}: duplicate id`);
    else seen.add(id);

    for (const field of TEXT_FIELDS) if (!isText(k[field])) problems.push(`${at}: "${field}" must not be empty`);
    if (typeof k.verified !== 'boolean') problems.push(`${at}: "verified" must be true or false`);

    const lines = k.lines;
    const shapeOk =
      Array.isArray(lines) &&
      lines.length === LINE_LENGTHS.length &&
      LINE_LENGTHS.every((n, li) => {
        const line: unknown = lines[li];
        return Array.isArray(line) && line.length === n && line.every(isText);
      });
    if (!shapeOk) problems.push(`${at}: "lines" must be 4 words then 3 words`);
  });

  if (problems.length) throw new Error(`kurals.json is invalid:\n- ${problems.join('\n- ')}`);
  return data as Kural[];
}

/** corpus.json: all 1330 Kurals as [line 1, line 2], words separated by single spaces */
export function parseCorpus(data: unknown): Kural['lines'][] {
  if (!Array.isArray(data) || data.length !== 1330) throw new Error('corpus.json: expected 1330 Kurals');
  return data.map((entry: unknown, i) => {
    const lines = Array.isArray(entry) ? entry.map((line) => String(line).split(' ')) : [];
    const ok = lines.length === 2 && LINE_LENGTHS.every((n, li) => lines[li].length === n && lines[li].every(isText));
    if (!ok) throw new Error(`corpus.json: Kural ${i + 1} must be 4 words then 3 words`);
    return lines as Kural['lines'];
  });
}
