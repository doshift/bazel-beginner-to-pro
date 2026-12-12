import type { PatternCategory, PatternEntry } from '#lib/types/bazel';

export type PatternFilter = { category: PatternCategory | 'all'; query: string };

export const PATTERN_CATEGORIES: { id: PatternCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'structure', label: 'Structure' },
  { id: 'caching', label: 'Caching' },
  { id: 'starlark', label: 'Starlark' },
  { id: 'platforms', label: 'Platforms' },
  { id: 'testing-ci', label: 'Testing' },
  { id: 'migration-ai', label: 'Migration/AI' },
];

export function filterPatterns(patterns: PatternEntry[], { category, query }: PatternFilter): PatternEntry[] {
  const q = query.trim().toLowerCase();
  return patterns.filter(
    (p) =>
      (category === 'all' || p.category === category) &&
      (!q || p.title.toLowerCase().includes(q) || p.oneLiner.toLowerCase().includes(q)),
  );
}
