import { describe, expect, it } from 'vitest';
import { roundedPath } from './path';

describe('roundedPath', () => {
  it('draws a straight segment', () => {
    expect(roundedPath([{ x: 0, y: 0 }, { x: 10, y: 0 }])).toBe('M 0 0 L 10 0');
  });
  it('rounds a bend with a quadratic curve', () => {
    expect(roundedPath([{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }], 5)).toBe(
      'M 0 0 L 15 0 Q 20 0 20 5 L 20 20'
    );
  });
  it('is empty for no points', () => {
    expect(roundedPath([])).toBe('');
  });
});
