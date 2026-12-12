import type { DiagramSpec } from './types';

/** Good embedded toolchain architecture (deployment diagram) for LabEmbeddedToolchains. */
export const EMBEDDED_GOOD_SPEC: DiagramSpec = {
  id: 'embedded-good',
  title: 'Good Embedded Toolchain Architecture',
  direction: 'RIGHT',
  nodes: [
    {
      id: 'exec_lane',
      label: 'EXECUTION PLATFORM (linux_x86_64 CI / RBE Worker) — Tools run here via cfg="exec"',
      tone: 'purple',
      selectable: false
    },
    {
      id: 'codegen',
      label: 'ARXML / Simulink Codegen',
      sublabel: 'declare_directory (TreeArtifact)',
      tone: 'purple',
      parent: 'exec_lane',
      selectable: false,
      width: 240
    },
    {
      id: 'compiler',
      label: 'Proprietary Compiler Sandbox',
      sublabel: 'FS Sandbox ON · requires-network=1',
      tone: 'good',
      parent: 'exec_lane',
      selectable: false,
      width: 250
    },
    {
      id: 'flexlm',
      label: 'Local FlexLM Proxy Pool',
      sublabel: 'Scoped RBE worker pool',
      tone: 'warn',
      parent: 'exec_lane',
      selectable: false,
      width: 230
    },
    {
      id: 'target_lane',
      label: 'TARGET PLATFORMS (1:N Split Transition builds multiple ECU variants in 1 graph)',
      tone: 'accent',
      selectable: false
    },
    {
      id: 'ecu_adas',
      label: 'ecu_adas_arm_r52',
      sublabel: 'select() -> can_driver_r52.c',
      tone: 'accent',
      parent: 'target_lane',
      selectable: false,
      width: 230
    },
    {
      id: 'ecu_powertrain',
      label: 'ecu_powertrain_tricore',
      sublabel: 'select() -> can_driver_tc39.c',
      tone: 'accent',
      parent: 'target_lane',
      selectable: false,
      width: 230
    },
    {
      id: 'sil_sim',
      label: 'linux_sil_simulator',
      sublabel: 'Runs fast bazel test SIL on host',
      tone: 'good',
      parent: 'target_lane',
      selectable: false,
      width: 240
    }
  ],
  edges: [
    { id: 'codegen-compiler', source: 'codegen', target: 'compiler', tone: 'purple' },
    { id: 'compiler-flexlm', source: 'compiler', target: 'flexlm', tone: 'warn', dashed: true },
    { id: 'compiler-ecu_adas', source: 'compiler', target: 'ecu_adas', tone: 'good' },
    { id: 'compiler-ecu_powertrain', source: 'compiler', target: 'ecu_powertrain', tone: 'good' },
    { id: 'compiler-sil_sim', source: 'compiler', target: 'sil_sim', tone: 'good' }
  ]
};

/** Anti-pattern broken embedded setup (deployment diagram); no connections in the original. */
export const EMBEDDED_BAD_SPEC: DiagramSpec = {
  id: 'embedded-bad',
  title: 'Anti-Pattern Broken Embedded Setup',
  direction: 'RIGHT',
  nodes: [
    {
      id: 'anti',
      label: 'ANTI-PATTERN: --spawn_strategy=local + --cpu / --copt FLAG SOUP',
      tone: 'bad',
      pack: true,
      selectable: false
    },
    {
      id: 'sandbox_off',
      label: '1. Global Sandbox OFF',
      sublabel: 'Undeclared headers pass\nlocally & fail in CI.\nHermeticity destroyed!',
      tone: 'bad',
      parent: 'anti',
      selectable: false,
      width: 230,
      height: 96
    },
    {
      id: 'copt_leak',
      label: '2. --copt Leaks to Host',
      sublabel: 'ARM flags leak into host\ncodegen tools -> crash!\nNo exec/target split',
      tone: 'bad',
      parent: 'anti',
      selectable: false,
      width: 230,
      height: 96
    },
    {
      id: 'thrash',
      label: '3. Cache Thrashing',
      sublabel: 'Every --define=VAR flag\ninvalidates analysis graph.\nSlow multi-ECU builds',
      tone: 'bad',
      parent: 'anti',
      selectable: false,
      width: 230,
      height: 96
    }
  ],
  edges: []
};
