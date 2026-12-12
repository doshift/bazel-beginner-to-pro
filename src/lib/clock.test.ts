import { describe, expect, it } from 'vitest';
import { formatClock } from './clock';

describe('formatClock', () => {
  it('formats mm:ss', () => {
    expect(formatClock(300)).toBe('05:00');
    expect(formatClock(59)).toBe('00:59');
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(605)).toBe('10:05');
  });
});
