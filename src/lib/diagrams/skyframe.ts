import type { DiagramSpec, Tone } from './types';

export type SkyNodeState = 'cached' | 'changed' | 'rerun' | 'pruned';
export type DagLayer = 'target' | 'configured' | 'action';
export type Scenario = 'clean' | 'logic_edit' | 'comment_edit' | 'sibling_build';
type CutoffNode = 'daemon_cc' | 'test_cc' | 'build_pkg' | 'compile_daemon' | 'compile_test' | 'act_link' | 'act_test';
type CutoffStates = Record<CutoffNode, SkyNodeState>;

const warm: CutoffStates = {
  daemon_cc: 'cached', test_cc: 'cached', build_pkg: 'cached', compile_daemon: 'cached',
  compile_test: 'cached', act_link: 'cached', act_test: 'cached'
};

export const cutoffScenarios: Record<Scenario, { title: string; summary: string; states: CutoffStates }> = {
  clean: {
    title: 'Build again without changing an input',
    summary: 'The alert daemon, HMI components, and tests still have valid results. In this warm build no action needs to run.',
    states: warm
  },
  logic_edit: {
    title: 'Change the tire threshold check logic',
    summary: 'alert_daemon.cc and its compiled bytes change. Bazel relinks the test binary and runs the test, while cluster_ui, popup_overlay, and test sources stay cached.',
    states: { ...warm, daemon_cc: 'changed', compile_daemon: 'rerun', act_link: 'rerun', act_test: 'rerun' }
  },
  comment_edit: {
    title: 'Change a comment in alert_daemon.cc',
    summary: 'In this example the compiler emits identical object bytes. With the other inputs unchanged, Bazel prunes downstream relinks and tests automatically via Early Cutoff.',
    states: { ...warm, daemon_cc: 'changed', compile_daemon: 'rerun', act_link: 'pruned', act_test: 'pruned' }
  },
  sibling_build: {
    title: 'Change which source the unit test compiles',
    summary: 'Edit test_srcs in the alert_daemon package. Bazel reevaluates the package; alert_daemon itself stays cached, while the new test source compiles and runs.',
    states: { ...warm, build_pkg: 'changed', compile_daemon: 'pruned', compile_test: 'rerun', act_link: 'rerun', act_test: 'rerun' }
  }
};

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
 * Skyframe early-cutoff simulator (dependency diagram). Only tones,
 * sublabels, edge colours/dashes and the "SHA SAME: STOP!" label's visibility vary, so the
 * structure is the same for every scenario.
 */
export function earlyCutoffSpec(st: CutoffStates): DiagramSpec {
  const tone = (id: CutoffNode): Tone => STATE_TONE[st[id]];
  const source = (id: CutoffNode, label: string) => ({
    id,
    label,
    sublabel: STATE_LABEL[st[id]],
    tone: tone(id),
    selectable: false,
    width: 215
  });
  const action = (id: CutoffNode, label: string, emits: string, width: number) => ({
    id,
    label,
    sublabel: `${emits}\n${STATE_LABEL[st[id]]}`,
    tone: tone(id),
    selectable: false,
    width,
    height: 84
  });
  const linkPruned = st.act_link === 'pruned';
  return {
    id: 'skyframe-early-cutoff',
    title: 'Skyframe Early-Cutoff Simulator',
    direction: 'RIGHT',
    nodes: [
      source('daemon_cc', 'alert_daemon.cc'),
      source('build_pkg', 'ivi/daemons/alert_daemon/BUILD.bazel'),
      source('test_cc', 'unit test source'),
      action('compile_daemon', 'CppCompile(daemon)', 'daemon object bytes', 200),
      action('compile_test', 'CppCompile(test)', 'unit test object bytes', 200),
      action('act_link', 'CppLink', 'alert_daemon_test', 180),
      action('act_test', 'TestRunner', 'run daemon unit test', 170)
    ],
    edges: [
      { id: 'src-daemon', source: 'daemon_cc', target: 'compile_daemon', tone: tone('daemon_cc') },
      { id: 'pkg-daemon', source: 'build_pkg', target: 'compile_daemon', tone: tone('build_pkg'), dashed: true },
      { id: 'pkg-test', source: 'build_pkg', target: 'compile_test', tone: tone('build_pkg'), dashed: true },
      { id: 'src-test', source: 'test_cc', target: 'compile_test', tone: tone('test_cc') },
      {
        id: 'daemon-link',
        source: 'compile_daemon',
        target: 'act_link',
        label: 'SHA SAME: STOP!',
        hideLabel: !linkPruned,
        tone: linkPruned ? 'good' : tone('compile_daemon'),
        dashed: linkPruned
      },
      { id: 'test-link', source: 'compile_test', target: 'act_link', tone: tone('compile_test') },
      {
        id: 'act_link-act_test',
        source: 'act_link',
        target: 'act_test',
        tone: tone('act_test'),
        dashed: st.act_test === 'pruned'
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
    { id: 'app', label: '//ivi/image:ivi_demo', tone: 'accent', parent: 'frame', selectable: false },
    { id: 'daemon', label: '//ivi/daemons/alert_daemon', tone: 'neutral', parent: 'frame', selectable: false },
    { id: 'hal', label: '//ivi/hal:sensor_bridge', tone: 'neutral', parent: 'frame', selectable: false },
    { id: 'embedded', label: 'hw_can_sensor_stub.cc', tone: 'neutral', parent: 'frame', selectable: false },
    { id: 'sim', label: 'virtual_sensors.cc', tone: 'neutral', parent: 'frame', selectable: false }
  ],
  edges: [
    { id: 'app-daemon', source: 'app', target: 'daemon', tone: 'neutral' },
    { id: 'app-hal', source: 'app', target: 'hal', tone: 'neutral' },
    { id: 'daemon-hal', source: 'daemon', target: 'hal', tone: 'neutral' },
    { id: 'hal-embedded', source: 'hal', target: 'embedded', tone: 'neutral', dashed: true },
    { id: 'hal-sim', source: 'hal', target: 'sim', tone: 'neutral', dashed: true }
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
    { id: 'hal', label: '//ivi/hal:sensor_bridge', sublabel: '--config=embedded', tone: 'accent', parent: 'frame', selectable: false },
    { id: 'driver', label: 'hw_can_sensor_stub.cc', sublabel: 'selected instead of virtual_sensors.cc', tone: 'good', parent: 'frame', selectable: false },
    { id: 'table', label: '//idl:ivi_events', tone: 'neutral', parent: 'frame', selectable: false },
    { id: 'hdr', label: '//idl:ivi_events_hdr', tone: 'neutral', parent: 'frame', selectable: false },
    { id: 'tool', label: '//tools/codegen:gen_events', sublabel: 'built for the execution platform', tone: 'purple', parent: 'frame', selectable: false }
  ],
  edges: [
    { id: 'hal-driver', source: 'hal', target: 'driver', label: 'srcs', tone: 'good' },
    { id: 'hal-table', source: 'hal', target: 'table', label: 'deps', tone: 'neutral' },
    { id: 'table-hdr', source: 'table', target: 'hdr', label: 'hdrs', tone: 'neutral' },
    { id: 'hdr-tool', source: 'hdr', target: 'tool', label: 'cfg=exec', tone: 'purple' }
  ]
};

const LAYER_ACTION: DiagramSpec = {
  id: 'dag-action',
  title: 'Three Bazel DAG Layers: Action-Artifact Graph',
  direction: 'RIGHT',
  nodes: [
    {
      id: 'frame',
      label: 'LAYER 3: ACTION-ARTIFACT GRAPH (bazel aquery) — One path through alert_daemon_test',
      tone: 'good',
      selectable: false
    },
    { id: 'src', label: 'alert_daemon_test.cc', tone: 'neutral', parent: 'frame', selectable: false },
    { id: 'compile', label: 'CppCompile', tone: 'warn', parent: 'frame', selectable: false },
    { id: 'obj', label: 'test object file', tone: 'good', parent: 'frame', selectable: false },
    { id: 'link', label: 'CppLink', tone: 'warn', parent: 'frame', selectable: false },
    { id: 'elf', label: 'alert_daemon_test', tone: 'good', parent: 'frame', selectable: false },
    {
      id: 'legend',
      label: 'Files are inputs or outputs. Actions transform them. Other linker inputs are omitted.',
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
