import { GLOSSARY_TERMS, type GlossaryAlias } from '#lib/data/glossary';

export type GlossarySegment =
  | { kind: 'text'; text: string }
  | { kind: 'term'; text: string; termId: string };

interface CompiledAlias {
  raw: string;
  lower: string;
  termId: string;
  caseSensitive: boolean;
}

function normalizeAlias(alias: GlossaryAlias): { text: string; caseSensitive: boolean } {
  if (typeof alias === 'string') return { text: alias, caseSensitive: false };
  return { text: alias.text, caseSensitive: Boolean(alias.caseSensitive) };
}

const COMPILED_ALIASES: CompiledAlias[] = (() => {
  const list: CompiledAlias[] = [];
  for (const entry of GLOSSARY_TERMS) {
    for (const a of entry.aliases) {
      const { text, caseSensitive } = normalizeAlias(a);
      list.push({
        raw: text,
        lower: text.toLowerCase(),
        termId: entry.id,
        caseSensitive
      });
    }
  }
  // Longest first so multi-word phrases & specific symbols beat short words
  return list.sort((a, b) => b.raw.length - a.raw.length);
})();

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const COMBINED_RE = new RegExp(
  COMPILED_ALIASES.map((a) => escapeRegex(a.raw)).join('|'),
  'gi'
);

const ALIAS_BY_LOWER = new Map<string, CompiledAlias>();
for (const a of COMPILED_ALIASES) {
  if (!ALIAS_BY_LOWER.has(a.lower)) ALIAS_BY_LOWER.set(a.lower, a);
}

function isLeftBoundaryBlocked(text: string, start: number): boolean {
  if (start <= 0) return false;
  const ch = text[start - 1];
  return /[A-Za-z0-9_./]/.test(ch);
}

function isRightBoundaryBlocked(text: string, end: number): boolean {
  if (end >= text.length) return false;
  const ch = text[end];
  if (/[A-Za-z0-9_/]/.test(ch)) return true;
  // Block trailing dot only when followed by an identifier/extension (e.g., "bazel.build"), never sentence-ending periods.
  if (ch === '.' && end + 1 < text.length && /[A-Za-z0-9_.]/.test(text[end + 1])) {
    return true;
  }
  return false;
}

function hasValidBoundaries(text: string, start: number, end: number, aliasText: string): boolean {
  const firstChar = aliasText[0];
  const lastChar = aliasText[aliasText.length - 1];

  if (/[A-Za-z0-9_]/.test(firstChar) && isLeftBoundaryBlocked(text, start)) {
    return false;
  }
  if (/[A-Za-z0-9_]/.test(lastChar) && isRightBoundaryBlocked(text, end)) {
    return false;
  }
  return true;
}

export function tokenizeGlossary(
  text: string,
  options?: { maxPerTerm?: number }
): GlossarySegment[] {
  if (!text) return [];
  const maxPerTerm = options?.maxPerTerm ?? 1;
  const seen = new Map<string, number>();
  const segments: GlossarySegment[] = [];

  COMBINED_RE.lastIndex = 0;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = COMBINED_RE.exec(text)) !== null) {
    const matched = match[0];
    const start = match.index;
    const end = start + matched.length;
    const spec = ALIAS_BY_LOWER.get(matched.toLowerCase());
    if (!spec) continue;

    if (spec.caseSensitive && matched !== spec.raw) continue;
    if (!hasValidBoundaries(text, start, end, spec.raw)) continue;

    const count = seen.get(spec.termId) ?? 0;
    if (count >= maxPerTerm) continue;

    if (start > lastIdx) {
      segments.push({ kind: 'text', text: text.slice(lastIdx, start) });
    }
    segments.push({ kind: 'term', text: matched, termId: spec.termId });
    seen.set(spec.termId, count + 1);
    lastIdx = end;
  }

  if (lastIdx < text.length) {
    segments.push({ kind: 'text', text: text.slice(lastIdx) });
  }

  return segments.length > 0 ? segments : [{ kind: 'text', text }];
}
