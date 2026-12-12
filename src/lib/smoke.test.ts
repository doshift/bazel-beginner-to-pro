import { describe, expect, it } from 'vitest';
import { digestOf } from '#lib/utils/sha256';

describe('smoke', () => {
  it('computes the SHA-256 of "abc"', () => {
    expect(digestOf('abc').hash).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});
