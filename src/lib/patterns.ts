import type { PatternCategory, PatternEntry } from '#lib/types/bazel';

export type PatternFilter = { category: PatternCategory | 'all'; query: string };

export const PATTERN_CATEGORIES: { id: PatternCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'structure', label: '1. Structure' },
  { id: 'starlark', label: '2. Starlark' },
  { id: 'caching', label: '3. Caching' },
  { id: 'platforms', label: '4. Platforms' },
  { id: 'testing-ci', label: '5. SIL / HIL' },
  { id: 'migration-ai', label: '6. Rollout & AI' },
];

export function filterPatterns(patterns: PatternEntry[], { category, query }: PatternFilter): PatternEntry[] {
  const q = query.trim().toLowerCase();
  return patterns.filter(
    (p) =>
      (category === 'all' || p.category === category) &&
      (!q || p.title.toLowerCase().includes(q) || p.oneLiner.toLowerCase().includes(q)),
  );
}
