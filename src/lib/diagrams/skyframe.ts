import type { DiagramSpec, Tone } from './types';

export type SkyNodeState = 'cached' | 'changed' | 'rerun' | 'pruned';
export type DagLayer = 'target' | 'configured' | 'action';

const STATE_TONE: Record<SkyNodeState, Tone> = {
  changed: 'bad',
  rerun: 'warn',
  pruned: 'good',
  cached: 'neutral'
};

const STATE_LABEL: Record<SkyNodeState, string> = {
  changed: 'DIRTY SOURCE',
  rerun: 'RE-EXECUTED',
  pruned: 'PRUNED (SKIPPED)',
  cached: 'CACHED HIT'
};

/**
 * Skyframe early-cutoff simulator (dependency diagram). `st` is the lab's active scenario
 * `states` map (math_cc, ctrl_cc, build_pkg, act_math, act_ctrl, act_link, act_test). Only tones,
 * sublabels, edge colours/dashes and the "SHA SAME: STOP!" label's visibility vary, so the
 * structure is the same for every scenario.
 */
export function earlyCutoffSpec(st: Record<string, SkyNodeState>): DiagramSpec {
  const s = (id: string): SkyNodeState => st[id] ?? 'cached';
  const tone = (id: string): Tone => STATE_TONE[s(id)];
  const source = (id: string, label: string) => ({
    id,
    label,
    sublabel: STATE_LABEL[s(id)],
    tone: tone(id),
    selectable: false,
    width: 170
  });
  const action = (id: string, label: string, emits: string, width: number) => ({
    id,
    label,
    sublabel: `${emits}\n${STATE_LABEL[s(id)]}`,
    tone: tone(id),
    selectable: false,
    width,
    height: 84
  });
  const linkPruned = s('act_link') === 'pruned';
  return {
    id: 'skyframe-early-cutoff',
    title: 'Skyframe Early-Cutoff Simulator',
    direction: 'RIGHT',
    nodes: [
      source('math_cc', 'math.cc'),
      source('build_pkg', '//lib/BUILD'),
      source('ctrl_cc', 'control.cc'),
      action('act_math', 'CppCompile(math)', 'emits math.o', 200),
      action('act_ctrl', 'CppCompile(control)', 'emits control.o', 200),
      action('act_link', 'CppLink', 'ecu_fw.elf', 170),
      action('act_test', 'ecu_test', 'SIL suite', 150)
    ],
    edges: [
      { id: 'math_cc-act_math', source: 'math_cc', target: 'act_math', tone: tone('math_cc') },
      { id: 'build_pkg-act_math', source: 'build_pkg', target: 'act_math', tone: tone('build_pkg'), dashed: true },
      { id: 'build_pkg-act_ctrl', source: 'build_pkg', target: 'act_ctrl', tone: tone('build_pkg'), dashed: true },
      { id: 'ctrl_cc-act_ctrl', source: 'ctrl_cc', target: 'act_ctrl', tone: tone('ctrl_cc') },
      {
        id: 'act_math-act_link',
        source: 'act_math',
        target: 'act_link',
        label: 'SHA SAME: STOP!',
        hideLabel: !linkPruned,
        tone: linkPruned ? 'good' : tone('act_math'),
        dashed: linkPruned
      },
      { id: 'act_ctrl-act_link', source: 'act_ctrl', target: 'act_link', tone: tone('act_ctrl') },
      {
        id: 'act_link-act_test',
        source: 'act_link',
        target: 'act_test',
        tone: tone('act_test'),
        dashed: s('act_test') === 'pruned'
      }
    ]
  };
}

const LAYER_TARGET: DiagramSpec = {
  id: 'dag-target',
  title: 'Three Bazel DAG Layers: Target Graph',
  direction: 'RIGHT',
  nodes: [
    {
      id: 'frame',
      label: 'LAYER 1: TARGET GRAPH (bazel query) — Unconfigured; ALL select() branches visible',
      tone: 'accent',
      selectable: false
    },
    { id: 'app', label: '//app:ecu_fw', tone: 'accent', parent: 'frame', selectable: false },
    { id: 'gen', label: '//gen:arxml_tool', tone: 'neutral', parent: 'frame', selectable: false },
    { id: 'hal', label: '//lib:hal (select())', tone: 'neutral', parent: 'frame', selectable: false },
    { id: 'hal_a', label: '//lib:hal_arm64 (branch A)', tone: 'neutral', parent: 'frame', selectable: false },
    { id: 'hal_b', label: '//lib:hal_x86_sim (branch B)', tone: 'neutral', parent: 'frame', selectable: false }
  ],
  edges: [
    { id: 'app-gen', source: 'app', target: 'gen', tone: 'neutral' },
    { id: 'app-hal', source: 'app', target: 'hal', tone: 'neutral' },
    { id: 'hal-hal_a', source: 'hal', target: 'hal_a', tone: 'neutral', dashed: true },
    { id: 'hal-hal_b', source: 'hal', target: 'hal_b', tone: 'neutral', dashed: true }
  ]
};

const LAYER_CONFIGURED: DiagramSpec = {
  id: 'dag-configured',
  title: 'Three Bazel DAG Layers: Configured Target Graph',
  direction: 'RIGHT',
  nodes: [
    {
      id: 'frame',
      label: 'LAYER 2: CONFIGURED TARGET GRAPH (bazel cquery) — Platforms, Transitions & select() resolved!',
      tone: 'warn',
      selectable: false
    },
    { id: 'app', label: '//app:ecu_fw', sublabel: '[target: arm64-opt]', tone: 'accent', parent: 'frame', selectable: false },
    { id: 'gen', label: '//gen:arxml_tool', sublabel: '[exec: linux-x86_64]', tone: 'purple', parent: 'frame', selectable: false },
    {
      id: 'hal',
      label: '//lib:hal_arm64',
      sublabel: 'x86 branch dropped by select()',
      tone: 'good',
      parent: 'frame',
      selectable: false,
      width: 230
    },
    {
      id: 'math_exec',
      label: '//lib:math [exec: x86_64]',
      sublabel: 'Same target, 2 configs!',
      tone: 'purple',
      parent: 'frame',
      selectable: false
    },
    {
      id: 'math_target',
      label: '//lib:math [target: arm64]',
      sublabel: 'Zero collision in Skyframe',
      tone: 'accent',
      parent: 'frame',
      selectable: false
    }
  ],
  edges: [
    { id: 'app-gen', source: 'app', target: 'gen', label: 'cfg=exec', tone: 'purple' },
    { id: 'app-hal', source: 'app', target: 'hal', tone: 'good' },
    { id: 'gen-math_exec', source: 'gen', target: 'math_exec', tone: 'purple' },
    { id: 'hal-math_target', source: 'hal', target: 'math_target', tone: 'accent' }
  ]
};

const LAYER_ACTION: DiagramSpec = {
  id: 'dag-action',
  title: 'Three Bazel DAG Layers: Action-Artifact Graph',
  direction: 'RIGHT',
  nodes: [
    {
      id: 'frame',
      label: 'LAYER 3: BIPARTITE ACTION-ARTIFACT GRAPH (bazel aquery) — Exact commands & SHA-256 blobs',
      tone: 'good',
      selectable: false
    },
    { id: 'src', label: 'math.cc', tone: 'neutral', parent: 'frame', selectable: false, width: 130 },
    { id: 'compile', label: 'CppCompile', sublabel: 'arm-gcc -O2 ...', tone: 'warn', parent: 'frame', selectable: false },
    { id: 'obj', label: 'math.o', tone: 'good', parent: 'frame', selectable: false, width: 130 },
    { id: 'link', label: 'CppLink', sublabel: 'arm-ld ...', tone: 'warn', parent: 'frame', selectable: false },
    { id: 'elf', label: 'ecu_fw.elf', tone: 'good', parent: 'frame', selectable: false, width: 140 },
    {
      id: 'legend',
      label: 'Pills = Artifacts (Files/Digests) · Rectangles = Actions (Cacheable Commands)',
      tone: 'neutral',
      parent: 'frame',
      selectable: false,
      width: 560
    }
  ],
  edges: [
    { id: 'src-compile', source: 'src', target: 'compile', tone: 'neutral' },
    { id: 'compile-obj', source: 'compile', target: 'obj', tone: 'warn' },
    { id: 'obj-link', source: 'obj', target: 'link', tone: 'good' },
    { id: 'link-elf', source: 'link', target: 'elf', tone: 'good' }
  ]
};

/** The three Bazel DAG layers (dependency diagrams); each layer is its own drawing. */
export function dagLayersSpec(layer: DagLayer): DiagramSpec {
  if (layer === 'target') return LAYER_TARGET;
  if (layer === 'configured') return LAYER_CONFIGURED;
  return LAYER_ACTION;
}
