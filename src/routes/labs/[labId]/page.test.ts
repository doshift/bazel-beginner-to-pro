import { describe, expect, it } from 'vitest';
import { LABS } from '#lib/data/labs';
import { entries, load } from './+page';

describe('labs/[labId] load', () => {
  it('returns the lab', () => {
    const id = LABS[0].id;
    expect(load({ params: { labId: id } } as never).lab.id).toBe(id);
  });
  it('404s for unknown lab', () => {
    try {
      load({ params: { labId: 'nope' } } as never);
      expect.unreachable();
    } catch (e) {
      expect((e as { status: number }).status).toBe(404);
    }
  });
  it('entries lists all 10 labs', () => {
    expect((entries() as unknown[]).length).toBe(10);
    expect((entries() as unknown[]).length).toBe(LABS.length);
  });
});
