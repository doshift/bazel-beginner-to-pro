import { describe, expect, it } from 'vitest';
import diagramSource from '#lib/components/PatternVisualDiff.svelte?raw';
import { syntaxGap } from '#lib/syntaxPractice';
import { topicsUsingLab, topicsUsingPattern, topicsUsingVideo } from '#lib/navigation';
import { LABS } from './labs';
import { LEVELS } from './levels';
import { getDrill, getLab, getPattern, getVideo } from './lookup';
import { PATTERNS } from './patterns';
import { SPRINT_STEPS } from './sprint';
import { VIDEO_ROLES } from './videos';
import { WHITEBOARD_DRILLS } from './whiteboard';
import { VIDEO_LESSON, WORKED_LESSONS } from './workedLessons';

const ROLES = ['architect', 'lead', 'developer'];

describe('data integrity', () => {
  it('gives every standalone practice page a route back into the curriculum', () => {
    for (const lab of LABS) expect(topicsUsingLab(lab.id), lab.id).not.toHaveLength(0);
    for (const pattern of PATTERNS) expect(topicsUsingPattern(pattern.id), pattern.id).not.toHaveLength(0);
    for (const [id, lab] of Object.entries(VIDEO_LESSON)) {
      expect([...topicsUsingVideo(id), ...topicsUsingLab(lab)], id).not.toHaveLength(0);
    }
  });
  it('connects each chapter, lab and animation to a worked lesson', () => {
    for (const t of SPRINT_STEPS) expect(WORKED_LESSONS[t.lessonId], t.id).toBeDefined();
    for (const lab of LABS) expect(WORKED_LESSONS[lab.id], lab.id).toBeDefined();
    for (const video of Object.values(VIDEO_LESSON)) expect(getLab(video), video).toBeDefined();
    expect(Object.keys(VIDEO_LESSON).sort()).toEqual(Object.keys(VIDEO_ROLES).sort());
  });
  it('anchors every lesson and good-pattern blank to a unique fragment of its own code', () => {
    const exercises = [
      ...Object.entries(WORKED_LESSONS).map(([id, l]) => ({ id, code: l.code, answer: l.task.answer })),
      ...PATTERNS.map(p => ({ id: p.id, code: p.goodPattern.code, answer: p.practice.answer }))
    ];
    for (const { id, code, answer } of exercises) {
      const { masked, line } = syntaxGap(code, answer);
      expect(masked.split('\n')[line - 1], id).toContain('____');
      expect(masked.replace('____', answer), id).toBe(code);
    }
  });
  it('every topic patternId resolves', () => {
    for (const t of SPRINT_STEPS) for (const id of t.patternIds) expect(getPattern(id), `${t.id} -> ${id}`).toBeDefined();
  });
  it('every lab link resolves', () => {
    expect(LABS.length).toBe(17);
    for (const t of SPRINT_STEPS) for (const l of t.labLinks) expect(getLab(l.labId), `${t.id} -> ${l.labId}`).toBeDefined();
  });
  it('every videoId resolves', () => {
    for (const t of SPRINT_STEPS) if (t.videoId) expect(getVideo(t.videoId), t.id).toBeDefined();
  });
  it('every drill labId resolves', () => {
    for (const d of WHITEBOARD_DRILLS) expect(getLab(d.labId), d.id).toBeDefined();
    expect(getDrill(WHITEBOARD_DRILLS[0].id)).toBeDefined();
  });
  it('every pattern diagramKind has a diagram branch', () => {
    const src = diagramSource;
    for (const p of PATTERNS) expect(src, p.id).toContain(`kind === '${p.diagramKind}'`);
  });
  it('levels', () => {
    for (const t of SPRINT_STEPS) expect([1, 2, 3, 4]).toContain(t.level);
    for (const l of LEVELS) expect(SPRINT_STEPS.some((t) => t.level === l.id), `level ${l.id}`).toBe(true);
    const ids = SPRINT_STEPS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('roles are valid', () => {
    const all = [
      ...SPRINT_STEPS.map((x) => x.roles),
      ...PATTERNS.map((x) => x.roles),
      ...WHITEBOARD_DRILLS.map((x) => x.roles),
      ...LABS.map((x) => x.roles),
      ...Object.values(VIDEO_ROLES)
    ];
    for (const r of all) {
      expect(r.length).toBeGreaterThan(0);
      for (const x of r) expect(ROLES).toContain(x);
    }
  });
});
