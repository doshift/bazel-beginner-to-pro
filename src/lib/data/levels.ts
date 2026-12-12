import type { Level } from '#lib/types/bazel';

export const LEVELS: {
  id: Level;
  name: 'Beginner' | 'Intermediate' | 'Advanced' | 'Principal';
  summary: string;
}[] = [
  { id: 1, name: 'Beginner', summary: 'The mental model: architecture, languages, directory layout and Skyframe DAGs.' },
  { id: 2, name: 'Intermediate', summary: 'Caching, hash math and the Starlark invariants that keep builds correct.' },
  { id: 3, name: 'Advanced', summary: 'Embedded platforms, license sandboxes and Make-to-Bazel parity with HIL.' },
  { id: 4, name: 'Principal', summary: 'AI-gated migration, BEP observability and whiteboard drills.' }
];
