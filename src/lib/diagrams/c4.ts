import type { DiagramSpec } from './types';

/*
 * C4 model of Bazel, levels 1-4, as used by the C4 Blueprint lab. Node ids match the lab's
 * `selectedId` / inspector keys. Every text string and connection from the original hand-drawn
 * SVGs is kept; a box's extra text lines are its `sublabel` (one line per `\n`).
 */

/** L1 System Context. */
export const C4_L1: DiagramSpec = {
  id: 'c4-l1',
  title: 'C4 Level 1 System Context',
  direction: 'RIGHT',
  nodes: [
    { id: 'dev', label: 'Devs & CI/CD', sublabel: 'build / test / query', tone: 'neutral' },
    {
      id: 'bazel',
      label: 'Bazel Build System',
      sublabel: '[SOFTWARE SYSTEM]\nGraph + Sandbox + Cache',
      tone: 'accent',
      height: 84
    },
    { id: 'bcr', label: 'BCR & Corp Mirrors', sublabel: 'Modules & Pinned Toolchains', tone: 'neutral' },
    { id: 'rbe', label: 'Remote Cache & RBE', sublabel: 'Shared AC + CAS + Workers', tone: 'good' },
    { id: 'bes', label: 'BES & Observability', sublabel: 'Telemetry, Flakes, SLSA', tone: 'purple' }
  ],
  edges: [
    { id: 'dev-bazel', source: 'dev', target: 'bazel', label: 'CLI / CI', tone: 'accent' },
    { id: 'bazel-bcr', source: 'bazel', target: 'bcr', label: 'Bzlmod HTTPS', tone: 'neutral' },
    { id: 'bazel-rbe', source: 'bazel', target: 'rbe', label: 'gRPC REAPI v2', tone: 'good' },
    { id: 'bazel-bes', source: 'bazel', target: 'bes', label: 'BEP Protobuf', tone: 'purple' }
  ]
};

/** L2 Containers. */
export const C4_L2: DiagramSpec = {
  id: 'c4-l2',
  title: 'C4 Level 2 Containers',
  direction: 'RIGHT',
  nodes: [
    { id: 'l2_machine', label: 'DEVELOPER WORKSTATION / CI RUNNER', tone: 'neutral', selectable: false },
    { id: 'cli', label: 'C++ CLI Client', sublabel: 'Short-lived launcher', tone: 'neutral', parent: 'l2_machine' },
    {
      id: 'jvm',
      label: 'Bazel JVM Server',
      sublabel: 'DAEMON IN RAM\nSkyframe + Starlark\n1 per output_base',
      tone: 'accent',
      parent: 'l2_machine',
      height: 100
    },
    { id: 'sandbox', label: 'Sandboxes', sublabel: '& Persistent Workers', tone: 'warn', parent: 'l2_machine' },
    { id: 'disk', label: 'Local SSD', sublabel: 'bazel-out & --disk_cache', tone: 'good', parent: 'l2_machine' },
    { id: 'rbe', label: 'Remote AC / CAS / RBE', sublabel: 'Shared Team Cluster', tone: 'good' },
    { id: 'bes', label: 'Build Event Service', sublabel: 'BEP Metrics & Logs', tone: 'purple' }
  ],
  edges: [
    { id: 'cli-jvm', source: 'cli', target: 'jvm', label: 'gRPC', tone: 'accent' },
    { id: 'jvm-sandbox', source: 'jvm', target: 'sandbox', tone: 'warn' },
    { id: 'jvm-disk', source: 'jvm', target: 'disk', tone: 'good' },
    { id: 'jvm-rbe', source: 'jvm', target: 'rbe', tone: 'good', dashed: true },
    { id: 'jvm-bes', source: 'jvm', target: 'bes', tone: 'purple', dashed: true }
  ]
};

/** L3 Components inside the JVM server. */
export const C4_L3: DiagramSpec = {
  id: 'c4-l3',
  title: 'C4 Level 3 JVM Components',
  direction: 'RIGHT',
  nodes: [
    { id: 'l3_jvm', label: 'INSIDE BAZEL JVM SERVER', tone: 'neutral', selectable: false },
    {
      id: 'skyframe',
      label: 'Skyframe Engine + Skymeld',
      sublabel: 'INCREMENTAL DAG CORE\nDirtying · Early Cutoff · Memoization',
      tone: 'accent',
      parent: 'l3_jvm',
      height: 84
    },
    { id: 'bzlmod', label: 'Bzlmod & Repo Resolver', sublabel: 'MVS · Lockfile · Extensions', tone: 'neutral', parent: 'l3_jvm' },
    {
      id: 'starlark',
      label: 'Starlark Rule Engine',
      sublabel: 'Providers · depsets · Macros · Aspects',
      tone: 'warn',
      parent: 'l3_jvm'
    },
    {
      id: 'platforms',
      label: 'Platforms & Toolchains',
      sublabel: 'Constraints · Transitions · select()',
      tone: 'purple',
      parent: 'l3_jvm'
    },
    {
      id: 'scheduler',
      label: 'Execution & Spawn Router',
      sublabel: 'Combined Cache · BwoB · RBE',
      tone: 'good',
      parent: 'l3_jvm'
    },
    { id: 'query', label: 'Query Engine (query/cquery/aquery)', tone: 'neutral', parent: 'l3_jvm' }
  ],
  edges: [
    { id: 'bzlmod-skyframe', source: 'bzlmod', target: 'skyframe' },
    { id: 'starlark-skyframe', source: 'starlark', target: 'skyframe' },
    { id: 'platforms-skyframe', source: 'platforms', target: 'skyframe' },
    { id: 'scheduler-skyframe', source: 'scheduler', target: 'skyframe' },
    { id: 'query-skyframe', source: 'query', target: 'skyframe' }
  ]
};

/** L4 Skyframe phases (code level). Each phase box is a selectable group. */
export const C4_L4: DiagramSpec = {
  id: 'c4-l4',
  title: 'C4 Level 4 Skyframe Phases',
  direction: 'RIGHT',
  nodes: [
    { id: 'l4_load', label: '1. LOADING PHASE', sublabel: 'Emits: Target Graph', tone: 'accent' },
    { id: 'l4_load_file', label: 'FileStateValue (lstat/hash)', parent: 'l4_load', selectable: false },
    { id: 'l4_load_pkg', label: 'PackageValue (BUILD AST)', parent: 'l4_load', selectable: false },

    { id: 'l4_an', label: '2. ANALYSIS PHASE', sublabel: 'Pure metadata -> Lazy Actions', tone: 'warn' },
    { id: 'l4_an_config', label: 'BuildConfigurationValue', parent: 'l4_an', selectable: false },
    { id: 'l4_an_target', label: 'ConfiguredTargetValue', parent: 'l4_an', selectable: false },

    { id: 'l4_ex', label: '3. EXECUTION PHASE', sublabel: 'Cache Hit / Spawn / Early Cutoff', tone: 'good' },
    { id: 'l4_ex_action', label: 'ActionExecutionValue', parent: 'l4_ex', selectable: false },
    { id: 'l4_ex_artifact', label: 'ArtifactValue (SHA-256)', parent: 'l4_ex', selectable: false },

    {
      id: 'l4_skymeld',
      label: 'SKYMELD: Overlaps Analysis & Execution subgraphs concurrently',
      tone: 'purple',
      selectable: false
    }
  ],
  edges: [
    { id: 'load-an', source: 'l4_load', target: 'l4_an', tone: 'accent' },
    { id: 'an-ex', source: 'l4_an', target: 'l4_ex', tone: 'accent' }
  ]
};
