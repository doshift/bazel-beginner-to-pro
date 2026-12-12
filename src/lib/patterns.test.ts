import { describe, expect, it } from 'vitest';
import { PATTERNS } from '#lib/data/patterns';
import { filterPatterns } from './patterns';

describe('filterPatterns', () => {
  it('returns everything for all + empty query', () => {
    expect(filterPatterns(PATTERNS, { category: 'all', query: '' })).toHaveLength(PATTERNS.length);
  });
  it('filters by category', () => {
    const r = filterPatterns(PATTERNS, { category: 'caching', query: '' });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((p) => p.category === 'caching')).toBe(true);
  });
  it('matches title case-insensitively and trims', () => {
    const p = PATTERNS[0];
    const r = filterPatterns(PATTERNS, { category: 'all', query: `  ${p.title.toUpperCase()} ` });
    expect(r.map((x) => x.id)).toContain(p.id);
  });
  it('matches oneLiner', () => {
    const p = PATTERNS[1];
    const r = filterPatterns(PATTERNS, { category: 'all', query: p.oneLiner.slice(0, 12).toLowerCase() });
    expect(r.map((x) => x.id)).toContain(p.id);
  });
  it('combines category and query', () => {
    const p = PATTERNS[0];
    const other = PATTERNS.find((x) => x.category !== p.category)!;
    const r = filterPatterns(PATTERNS, { category: other.category, query: p.title });
    expect(r.map((x) => x.id)).not.toContain(p.id);
  });
  it('no match yields empty', () => {
    expect(filterPatterns(PATTERNS, { category: 'all', query: 'zzzzqqq' })).toEqual([]);
  });
});
