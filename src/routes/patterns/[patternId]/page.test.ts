import { describe, expect, it } from 'vitest';
import { PATTERNS } from '#lib/data/patterns';
import { entries, load } from './+page';

describe('patterns/[patternId] load', () => {
  it('returns the pattern', () => {
    const id = PATTERNS[0].id;
    expect(load({ params: { patternId: id } } as never).pattern.id).toBe(id);
  });
  it('404s for unknown pattern', () => {
    try {
      load({ params: { patternId: 'nope' } } as never);
      expect.unreachable();
    } catch (e) {
      expect((e as { status: number }).status).toBe(404);
    }
  });
  it('entries lists all patterns', () => {
    expect((entries() as unknown[]).length).toBe(PATTERNS.length);
  });
});
