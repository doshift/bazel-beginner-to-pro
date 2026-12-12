import { describe, expect, it } from 'vitest';
import { ANIMATION_VIDEOS } from '#lib/utils/animationEngine';
import { entries, load } from './+page';

describe('videos/[videoId] load', () => {
  it('returns the video', () => {
    const id = ANIMATION_VIDEOS[0].id;
    expect(load({ params: { videoId: id } } as never).video.id).toBe(id);
  });
  it('404s for unknown video', () => {
    try {
      load({ params: { videoId: 'nope' } } as never);
      expect.unreachable();
    } catch (e) {
      expect((e as { status: number }).status).toBe(404);
    }
  });
  it('entries lists all 5 videos', () => {
    expect((entries() as unknown[]).length).toBe(5);
    expect((entries() as unknown[]).length).toBe(ANIMATION_VIDEOS.length);
  });
});
