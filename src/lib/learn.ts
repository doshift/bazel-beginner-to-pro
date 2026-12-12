import { LEVELS } from '#lib/data/levels';
import { nextIncomplete } from '#lib/navigation';
import type { Role } from '#lib/types/bazel';

export const ROLE_DISMISSED_KEY = 'bazel-mastery-role-dismissed';

export function completionMessage(next: { title: string } | undefined): string {
  return next ? `Topic complete — next up: ${next.title}` : "Topic complete — you've finished the path!";
}

/** The topic the "Continue" button targets, with the level it belongs to. */
export function continueTarget(done: readonly string[]) {
  const topic = nextIncomplete(done);
  if (!topic) return undefined;
  return { topic, level: LEVELS.find((l) => l.id === topic.level)! };
}

export function showRolePrompt(s: { mounted: boolean; role: Role | null; dismissed: boolean }): boolean {
  return s.mounted && s.role === null && !s.dismissed;
}
