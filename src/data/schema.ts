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
