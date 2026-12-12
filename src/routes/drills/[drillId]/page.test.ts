import { describe, expect, it } from 'vitest';
import { WHITEBOARD_DRILLS } from '#lib/data/whiteboard';
import { entries, load } from './+page';

describe('drills/[drillId] load', () => {
  it('returns the drill', () => {
    const id = WHITEBOARD_DRILLS[0].id;
    expect(load({ params: { drillId: id } } as never).drill.id).toBe(id);
  });
  it('404s for unknown drill', () => {
    try {
      load({ params: { drillId: 'nope' } } as never);
      expect.unreachable();
    } catch (e) {
      expect((e as { status: number }).status).toBe(404);
    }
  });
  it('entries lists all 5 drills', () => {
    expect((entries() as unknown[]).length).toBe(5);
    expect((entries() as unknown[]).length).toBe(WHITEBOARD_DRILLS.length);
  });
});
