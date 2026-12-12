import type { AnimationVideoId, Role } from '#lib/types/bazel';
import { ANIMATION_VIDEOS } from '#lib/utils/animationEngine';

export const VIDEO_ROLES: Record<AnimationVideoId, Role[]> = {
  'starlark-syntax-video': ['developer', 'architect', 'lead'],
  'skyframe-cutoff-video': ['developer', 'architect'],
  'merkle-avalanche-video': ['developer', 'lead'],
  'cache-showdown-video': ['developer', 'lead'],
  'ccache-in-bazel-video': ['developer', 'lead']
};

export function videoMeta(id: AnimationVideoId): {
  id: AnimationVideoId;
  title: string;
  durationSec: number;
  roles: Role[];
} {
  const v = ANIMATION_VIDEOS.find((x) => x.id === id);
  if (!v) throw new Error(`Unknown video: ${id}`);
  return { id, title: v.title, durationSec: v.durationSec, roles: VIDEO_ROLES[id] };
}
