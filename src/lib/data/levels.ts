import type { Level } from '#lib/types/bazel';

export const LEVELS: {
  id: Level;
  name: 'Foundations' | 'Greenfield Build' | 'Scale & Hardware' | 'Enterprise Rollout';
  docTrack: string;
  storyBeat: string;
  summary: string;
}[] = [
  {
    id: 1,
    name: 'Foundations',
    docTrack: 'Begin · /install + /reference/be',
    storyBeat: 'Name the pieces and read a build',
    summary: 'Start with one sensor reading in a text file. Learn how Bazel finds a project, identifies a target and turns its dependencies into a build plan.'
  },
  {
    id: 2,
    name: 'Greenfield Build',
    docTrack: 'Greenfield · Multi-Component IVI ECU & Starlark',
    storyBeat: 'Make the warning work',
    summary: 'Test the dashboard warning, predict what a source edit rebuilds, and write reusable recipes for the tools that generate and package the code.'
  },
  {
    id: 3,
    name: 'Scale & Hardware',
    docTrack: 'Pro · Cache, Cloud, Silicon & /extending',
    storyBeat: 'Build for another team and another device',
    summary: 'Work out which results teammates can reuse, which machine runs each tool, and how to collect a parts list without modifying each component.'
  },
  {
    id: 4,
    name: 'Enterprise Rollout',
    docTrack: 'Enterprise · Yocto Coexistence, /release & AI Ops',
    storyBeat: 'Decide what is ready to ship',
    summary: 'Hand the application to the operating-system team, compare an upgrade, and decide whether the evidence is enough to switch a vehicle program.'
  }
];
