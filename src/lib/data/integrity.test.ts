import { describe, expect, it } from 'vitest';
import diagramSource from '#lib/components/PatternVisualDiff.svelte?raw';
import { LABS } from './labs';
import { LEVELS } from './levels';
import { getDrill, getLab, getPattern, getVideo } from './lookup';
import { PATTERNS } from './patterns';
import { SPRINT_STEPS } from './sprint';
import { VIDEO_ROLES } from './videos';
import { WHITEBOARD_DRILLS } from './whiteboard';

const ROLES = ['architect', 'lead', 'developer'];

describe('data integrity', () => {
  it('every topic patternId resolves', () => {
    for (const t of SPRINT_STEPS) for (const id of t.patternIds) expect(getPattern(id), `${t.id} -> ${id}`).toBeDefined();
  });
  it('every lab link resolves', () => {
    expect(LABS.length).toBe(10);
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
    // 'blind-llm-vs-oracle' is rendered by the component's trailing {:else} fallback.
    const FALLBACK = 'blind-llm-vs-oracle';
    expect(src).toContain('{:else}');
    for (const p of PATTERNS) {
      if (p.diagramKind === FALLBACK) continue;
      expect(src, p.id).toContain(`kind === '${p.diagramKind}'`);
    }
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
