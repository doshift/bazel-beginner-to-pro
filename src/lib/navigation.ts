import { LABS } from '#lib/data/labs';
import { SPRINT_STEPS } from '#lib/data/sprint';
import type { Level, Role, Topic } from '#lib/types/bazel';

/** All topics, level ascending, stable on source order within a level. */
export function orderedTopics(): Topic[] {
  return SPRINT_STEPS.map((t, i) => ({ t, i }))
    .sort((a, b) => a.t.level - b.t.level || a.i - b.i)
    .map(({ t }) => t);
}

export function topicsForLevel(level: Level): Topic[] {
  return orderedTopics().filter((t) => t.level === level);
}

export function prevNext(topicId: string): { prev?: Topic; next?: Topic } {
  const all = orderedTopics();
  const i = all.findIndex((t) => t.id === topicId);
  if (i === -1) return {};
  return { prev: all[i - 1], next: all[i + 1] };
}

export function nextIncomplete(done: readonly string[]): Topic | undefined {
  return orderedTopics().find((t) => !done.includes(t.id));
}

export function levelProgress(level: Level, done: readonly string[]): { done: number; total: number } {
  const topics = topicsForLevel(level);
  return { done: topics.filter((t) => done.includes(t.id)).length, total: topics.length };
}

/** Stable: items matching `role` first; unchanged when role is null. */
export function sortRecommended<T extends { roles: Role[] }>(items: T[], role: Role | null): T[] {
  if (!role) return items;
  return [...items.filter((i) => i.roles.includes(role)), ...items.filter((i) => !i.roles.includes(role))];
}

/** Topics (path order) whose labLinks include the lab. */
export function topicsUsingLab(labId: string): Topic[] {
  return orderedTopics().filter((t) => t.labLinks.some((l) => l.labId === labId));
}

/** Topics (path order) that reference the anti-pattern. */
export function topicsUsingPattern(patternId: string): Topic[] {
  return orderedTopics().filter((t) => t.patternIds.includes(patternId));
}

export type LabGroup = { level: Level | null; labs: (typeof LABS)[number][] };

/** Labs grouped by the level of the first topic linking them; unlinked labs go last (level null). */
export function labGroups(): LabGroup[] {
  const byLevel = new Map<Level | null, (typeof LABS)[number][]>();
  for (const lab of LABS) {
    const level = topicsUsingLab(lab.id)[0]?.level ?? null;
    byLevel.set(level, [...(byLevel.get(level) ?? []), lab]);
  }
  const levels: (Level | null)[] = [1, 2, 3, 4, null];
  return levels.flatMap((level) => (byLevel.has(level) ? [{ level, labs: byLevel.get(level)! }] : []));
}

/** Topics (path order) that embed the video. */
export function topicsUsingVideo(videoId: string): Topic[] {
  return orderedTopics().filter((t) => t.videoId === videoId);
}
