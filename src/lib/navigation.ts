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
