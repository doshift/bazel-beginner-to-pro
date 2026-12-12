import { describe, expect, it } from 'vitest';
import { PROGRESS_KEY, parseProgress, serializeProgress, withDone } from '#lib/progress';

const ids = ['d1-b1-foundations', 'd1-b2-skyframe-dags'];

describe('parseProgress', () => {
  it('returns [] for null, bad JSON and non-arrays', () => {
    expect(parseProgress(null, ids)).toEqual([]);
    expect(parseProgress('not json', ids)).toEqual([]);
    expect(parseProgress('{"a":1}', ids)).toEqual([]);
  });
  it('drops unknown ids and duplicates', () => {
    expect(parseProgress('["d1-b1-foundations","gone-id"]', ids)).toEqual(['d1-b1-foundations']);
    expect(parseProgress('["d1-b1-foundations","d1-b1-foundations"]', ids)).toEqual([
      'd1-b1-foundations',
    ]);
  });
});

describe('serializeProgress / withDone', () => {
  it('uses the v2 key and round-trips', () => {
    expect(PROGRESS_KEY).toBe('bazel-48h-sprint-v2');
    expect(parseProgress(serializeProgress(ids), ids)).toEqual(ids);
  });
  it('withDone is idempotent', () => {
    expect(withDone(['a'], 'a')).toEqual(['a']);
    expect(withDone([], 'a')).toEqual(['a']);
  });
});
