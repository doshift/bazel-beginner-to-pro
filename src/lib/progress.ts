export const PROGRESS_KEY = 'bazel-48h-sprint-v2';

/** Parse stored progress; tolerates null, bad JSON, wrong shapes, unknown ids and duplicates. */
export function parseProgress(raw: string | null, validIds: readonly string[]): string[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const valid = new Set(validIds);
  const out: string[] = [];
  for (const v of parsed) {
    if (typeof v === 'string' && valid.has(v) && !out.includes(v)) out.push(v);
  }
  return out;
}

export function serializeProgress(ids: string[]): string {
  return JSON.stringify(ids);
}

/** Returns ids with `id` included; idempotent. */
export function withDone(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids : [...ids, id];
}
