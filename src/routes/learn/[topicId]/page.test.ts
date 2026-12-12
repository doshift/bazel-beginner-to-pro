import { describe, expect, it } from 'vitest';
import { SPRINT_STEPS } from '#lib/data/sprint';
import { entries, load } from './+page';

describe('learn/[topicId] load', () => {
  it('returns the topic', () => {
    const r = load({ params: { topicId: 'd1-b1-foundations' } } as never);
    expect(r.topic.id).toBe('d1-b1-foundations');
  });
  it('404s for unknown topic', () => {
    try {
      load({ params: { topicId: 'nope' } } as never);
      expect.unreachable();
    } catch (e) {
      expect((e as { status: number }).status).toBe(404);
    }
  });
  it('entries lists all topics', () => {
    expect((entries() as unknown[]).length).toBe(SPRINT_STEPS.length);
  });
});
