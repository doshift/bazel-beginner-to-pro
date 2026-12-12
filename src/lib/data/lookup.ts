import type { PatternEntry, Topic, WhiteboardDrill } from '#lib/types/bazel';
import { ANIMATION_VIDEOS } from '#lib/utils/animationEngine';
import { LABS } from './labs';
import { PATTERNS } from './patterns';
import { SPRINT_STEPS } from './sprint';
import { videoMeta } from './videos';
import { WHITEBOARD_DRILLS } from './whiteboard';

export const getTopic = (id: string): Topic | undefined => SPRINT_STEPS.find((t) => t.id === id);
export const getLab = (id: string) => LABS.find((l) => l.id === id);
export const getPattern = (id: string): PatternEntry | undefined => PATTERNS.find((p) => p.id === id);
export const getDrill = (id: string): WhiteboardDrill | undefined => WHITEBOARD_DRILLS.find((d) => d.id === id);
export const getVideo = (id: string) => {
  const v = ANIMATION_VIDEOS.find((x) => x.id === id);
  return v ? videoMeta(v.id) : undefined;
};
