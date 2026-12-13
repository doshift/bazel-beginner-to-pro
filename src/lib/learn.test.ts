import { describe, expect, it } from 'vitest';
import { SPRINT_STEPS } from '#lib/data/sprint';
import { completionMessage, continueTarget, showRolePrompt } from './learn';

describe('completionMessage', () => {
  it('names the next topic', () => {
    expect(completionMessage({ title: 'Caching' })).toBe('Chapter complete — next up: Caching');
  });
  it('celebrates the end of the path', () => {
    expect(completionMessage(undefined)).toBe("Chapter complete — you've finished the course!");
  });
});

describe('continueTarget', () => {
  it('is the first topic with nothing done, with its level', () => {
    const t = continueTarget([]);
    expect(t?.topic.id).toBe(SPRINT_STEPS.filter((s) => s.level === 1)[0].id);
    expect(t?.level.id).toBe(1);
  });
  it('is undefined when everything is done', () => {
    expect(continueTarget(SPRINT_STEPS.map((s) => s.id))).toBeUndefined();
  });
});

describe('showRolePrompt', () => {
  it('requires mount, no role and no dismissal', () => {
    expect(showRolePrompt({ mounted: true, role: null, dismissed: false })).toBe(true);
    expect(showRolePrompt({ mounted: false, role: null, dismissed: false })).toBe(false);
    expect(showRolePrompt({ mounted: true, role: 'lead', dismissed: false })).toBe(false);
    expect(showRolePrompt({ mounted: true, role: null, dismissed: true })).toBe(false);
  });
});
