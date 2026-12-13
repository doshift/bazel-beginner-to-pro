import { SPRINT_STEPS } from '#lib/data/sprint';
import { LABS } from '#lib/data/labs';
import { LEVELS } from '#lib/data/levels';
import { PATTERNS } from '#lib/data/patterns';
import { WHITEBOARD_DRILLS, DIAGNOSTICS } from '#lib/data/whiteboard';
import { ANIMATION_VIDEOS } from '#lib/utils/animationEngine';

export type SearchItemType = 'Topic' | 'Video' | 'Lab' | 'Pattern' | 'Drill' | 'Triage' | 'Page';

export type SearchItem = {
  type: SearchItemType;
  title: string;
  subtitle: string;
  href: string;
};

export function buildSearchIndex(): SearchItem[] {
  return [
    ...SPRINT_STEPS.map((s) => ({
      type: 'Topic' as const,
      title: s.title,
      subtitle: `${LEVELS.find((l) => l.id === s.level)?.name ?? ''} · ${s.visualGoal}`,
      href: `/learn/${s.id}`
    })),
    ...LABS.map((l) => ({ type: 'Lab' as const, title: l.title, subtitle: l.subtitle, href: `/labs/${l.id}` })),
    ...ANIMATION_VIDEOS.map((v) => ({
      type: 'Video' as const,
      title: v.title,
      subtitle: 'Animated explainer',
      href: `/videos/${v.id}`
    })),
    ...PATTERNS.map((p) => ({ type: 'Pattern' as const, title: p.title, subtitle: p.oneLiner, href: `/patterns/${p.id}` })),
    ...WHITEBOARD_DRILLS.map((d) => ({ type: 'Drill' as const, title: d.title, subtitle: d.prompt, href: `/drills/${d.id}` })),
    ...DIAGNOSTICS.map((d) => ({
      type: 'Triage' as const,
      title: d.symptom,
      subtitle: `${d.area} · ${d.cause}`,
      href: '/toolkit#triage'
    })),
    { type: 'Page', title: 'Toolkit', subtitle: '.bazelrc builder & triage playbooks', href: '/toolkit' },
    { type: 'Page', title: 'Hands-on projects', subtitle: 'Greenfield IVI ECU: HMI + Daemons -> 1 Image (Bazel 9) + Make sandbox', href: '/hands-on' }
  ];
}

/** Case-insensitive match over title + subtitle; empty query returns all items. */
export function filterSearch(items: SearchItem[], query: string): SearchItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((i) => `${i.title} ${i.subtitle}`.toLowerCase().includes(q));
}
