import { describe, expect, it } from 'vitest';
import { isFullWidth } from './layout';

describe('isFullWidth', () => {
  it('is true for lab, video and pattern detail pages', () => {
    expect(isFullWidth('/labs/some-lab')).toBe(true);
    expect(isFullWidth('/videos/some-video')).toBe(true);
    expect(isFullWidth('/patterns/some-pattern')).toBe(true);
    expect(isFullWidth('/labs/some-lab/')).toBe(true);
  });
  it('is false for everything else', () => {
    for (const p of ['/', '/labs', '/videos', '/patterns', '/drills', '/learn/x', '/toolkit', '/hands-on'])
      expect(isFullWidth(p)).toBe(false);
  });
});
