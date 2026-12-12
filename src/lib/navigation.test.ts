import { describe, expect, it } from 'vitest';
import {
  levelProgress,
  nextIncomplete,
  orderedTopics,
  prevNext,
  sortRecommended,
  topicsForLevel,
} from '#lib/navigation';

describe('orderedTopics', () => {
  it('starts and ends at the expected topics', () => {
    const t = orderedTopics();
    expect(t[0].id).toBe('d1-b1-foundations');
    expect(t[t.length - 1].id).toBe('d2-b4-whiteboard-drills');
  });
  it('topicsForLevel filters by level', () => {
    expect(topicsForLevel(1).map((t) => t.id)).toEqual(['d1-b1-foundations', 'd1-b2-skyframe-dags']);
  });
});

describe('prevNext', () => {
  it('crosses levels', () => {
    expect(prevNext('d1-b2-skyframe-dags').next?.id).toBe('d1-b3-caching-bwob');
  });
  it('has no prev on first and no next on last', () => {
    expect(prevNext('d1-b1-foundations').prev).toBeUndefined();
    expect(prevNext('d2-b4-whiteboard-drills').next).toBeUndefined();
  });
});

describe('nextIncomplete', () => {
  it('returns the first undone topic', () => {
    expect(nextIncomplete(['d1-b1-foundations'])?.id).toBe('d1-b2-skyframe-dags');
  });
  it('returns undefined when all done', () => {
    expect(nextIncomplete(orderedTopics().map((t) => t.id))).toBeUndefined();
  });
});

describe('levelProgress', () => {
  it('counts only topics in the level', () => {
    expect(levelProgress(1, ['d1-b1-foundations', 'gone'])).toEqual({ done: 1, total: 2 });
  });
});

describe('sortRecommended', () => {
  const items = [
    { n: 1, roles: ['developer'] as const },
    { n: 2, roles: ['architect'] as const },
    { n: 3, roles: ['lead'] as const },
    { n: 4, roles: ['architect'] as const },
  ].map((i) => ({ n: i.n, roles: [...i.roles] }));
  it('puts role matches first, stably', () => {
    expect(sortRecommended(items, 'architect').map((i) => i.n)).toEqual([2, 4, 1, 3]);
  });
  it('is unchanged for null', () => {
    expect(sortRecommended(items, null).map((i) => i.n)).toEqual([1, 2, 3, 4]);
  });
});
