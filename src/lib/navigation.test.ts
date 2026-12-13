import { describe, expect, it } from 'vitest';
import { LABS } from '#lib/data/labs';
import {
  labGroups,
  levelProgress,
  nextIncomplete,
  orderedTopics,
  prevNext,
  sortRecommended,
  topicsForLevel,
  topicsUsingLab,
  topicsUsingPattern,
  topicsUsingVideo,
} from '#lib/navigation';

describe('orderedTopics', () => {
  it('starts and ends at the expected topics', () => {
    const t = orderedTopics();
    expect(t[0].id).toBe('d0-install-setup');
    expect(t[t.length - 1].id).toBe('d2-b4-whiteboard-drills');
  });
  it('topicsForLevel filters by level', () => {
    expect(topicsForLevel(1).map((t) => t.id)).toEqual([
      'd0-install-setup',
      'd0-command-flow-why-bazel',
      'd1-b1-foundations',
      'd3-build-encyclopedia',
    ]);
  });
});

describe('prevNext', () => {
  it('crosses levels', () => {
    expect(prevNext('d3-build-encyclopedia').next?.id).toBe('d2-gateway-ecu-greenfield');
    expect(prevNext('d1-b4-starlark-invariants').next?.id).toBe('d1-b3-caching-bwob');
    expect(prevNext('d4-extending-pro').next?.id).toBe('d2-b2-make-parity-hil');
  });
  it('has no prev on first and no next on last', () => {
    expect(prevNext('d0-install-setup').prev).toBeUndefined();
    expect(prevNext('d2-b4-whiteboard-drills').next).toBeUndefined();
  });
});

describe('nextIncomplete', () => {
  it('returns the first undone topic', () => {
    expect(nextIncomplete(['d0-install-setup'])?.id).toBe('d0-command-flow-why-bazel');
  });
  it('returns undefined when all done', () => {
    expect(nextIncomplete(orderedTopics().map((t) => t.id))).toBeUndefined();
  });
});

describe('levelProgress', () => {
  it('counts only topics in the level', () => {
    expect(levelProgress(1, ['d1-b1-foundations', 'gone'])).toEqual({ done: 1, total: 4 });
  });
});

describe('sortRecommended', () => {
  const items = [
    { n: 1, roles: ['developer'] as const },
    { n: 2, roles: ['architect'] as const },
    { n: 3, roles: ['lead'] as const },
    { n: 4, roles: ['architect'] as const },
  ].map((i) => ({ n: i.n, roles: [...i.roles] }));
  it('puts role matches first, stably', () => {
    expect(sortRecommended(items, 'architect').map((i) => i.n)).toEqual([2, 4, 1, 3]);
  });
  it('is unchanged for null', () => {
    expect(sortRecommended(items, null).map((i) => i.n)).toEqual([1, 2, 3, 4]);
  });
});

describe('topicsUsingLab / topicsUsingPattern / labGroups', () => {
  it('topicsUsingLab returns topics whose labLinks include the lab, in path order', () => {
    const topic = orderedTopics().find((t) => t.labLinks.length > 0)!;
    const id = topic.labLinks[0].labId;
    const r = topicsUsingLab(id);
    expect(r.map((t) => t.id)).toContain(topic.id);
    expect(r.every((t) => t.labLinks.some((l) => l.labId === id))).toBe(true);
    expect(r).toEqual(orderedTopics().filter((t) => r.includes(t)));
  });
  it('topicsUsingLab is empty for unknown', () => {
    expect(topicsUsingLab('nope')).toEqual([]);
  });
  it('topicsUsingPattern', () => {
    const topic = orderedTopics().find((t) => t.patternIds.length > 0)!;
    expect(topicsUsingPattern(topic.patternIds[0]).map((t) => t.id)).toContain(topic.id);
    expect(topicsUsingPattern('nope')).toEqual([]);
  });
  it('labGroups places every lab exactly once under its first-linking level', () => {
    const groups = labGroups();
    const ids = groups.flatMap((g) => g.labs.map((l) => l.id));
    expect(ids.sort()).toEqual(LABS.map((l) => l.id).sort());
    for (const g of groups) {
      for (const lab of g.labs) {
        if (g.level === null) expect(topicsUsingLab(lab.id)).toEqual([]);
        else expect(topicsUsingLab(lab.id)[0].level).toBe(g.level);
      }
    }
    expect(groups.every((g) => g.labs.length > 0)).toBe(true);
  });
});

describe('topicsUsingVideo', () => {
  it('returns topics whose videoId matches, in path order', () => {
    const topic = orderedTopics().find((t) => t.videoId)!;
    const r = topicsUsingVideo(topic.videoId!);
    expect(r.map((t) => t.id)).toContain(topic.id);
    expect(r.every((t) => t.videoId === topic.videoId)).toBe(true);
  });
  it('is empty for an unknown id', () => {
    expect(topicsUsingVideo('nope')).toEqual([]);
  });
});
