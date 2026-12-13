import { describe, expect, it } from 'vitest';
import { buildSearchIndex, filterSearch } from './search';
import { PATTERNS } from '#lib/data/patterns';

const items = buildSearchIndex();
const ofType = (t: string) => items.filter((i) => i.type === t);

describe('buildSearchIndex', () => {
  it('has the expected counts and hrefs per type', () => {
    const topics = ofType('Topic');
    expect(topics).toHaveLength(15);
    topics.forEach((t) => expect(t.href).toMatch(/^\/learn\/.+/));
    expect(ofType('Lab')).toHaveLength(17);
    expect(ofType('Video')).toHaveLength(5);
    expect(ofType('Pattern')).toHaveLength(PATTERNS.length);
    expect(ofType('Drill')).toHaveLength(5);
  });

  it('links triage items to /toolkit#triage', () => {
    const triage = ofType('Triage');
    expect(triage.length).toBeGreaterThan(0);
    triage.forEach((t) => expect(t.href).toBe('/toolkit#triage'));
  });

  it('has Page items for toolkit and hands-on', () => {
    const pages = ofType('Page');
    expect(pages.map((p) => p.href).sort()).toEqual(['/hands-on', '/toolkit']);
  });

  it('has unique hrefs except triage anchors', () => {
    const hrefs = items.filter((i) => i.type !== 'Triage').map((i) => i.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
});

describe('filterSearch', () => {
  it('returns everything for an empty query', () => {
    expect(filterSearch(items, '  ')).toHaveLength(items.length);
  });

  it('finds the merkle lab, topic and video case-insensitively', () => {
    const hits = filterSearch(items, 'MERKLE');
    const hrefs = hits.map((h) => h.href);
    expect(hrefs).toContain('/labs/hash-math-merkle');
    expect(hrefs).toContain('/videos/merkle-avalanche-video');
    expect(hits.some((h) => h.type === 'Topic')).toBe(true);
  });

  it('matches subtitles too', () => {
    expect(filterSearch(items, 'Animated explainer').every((h) => h.type === 'Video')).toBe(true);
  });
});
