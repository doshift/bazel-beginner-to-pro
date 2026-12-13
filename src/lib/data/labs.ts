import type { Role, VisualLabId } from '#lib/types/bazel';

/** Ordered chronologically across the zero-backtracking 4-Act IVI ECU story. */
export const LABS: { id: VisualLabId; title: string; subtitle: string; roles: Role[] }[] = [
  // Act 1 · Start, Speak Bazel & Read BUILD Files
  { id: 'install-setup', title: 'Bazel Install, Bootstrapping & Dev/CI Setup', subtitle: 'Bazelisk · mise · macOS/Ubuntu/Windows/SUSE · Docker · Source · Completion · IDEs', roles: ['developer', 'architect', 'lead'] },
  { id: 'command-execution-flow', title: 'Command Execution Flow & Competitor Showdown', subtitle: '7-Stage Live Tracer + Why Bazel Beats Yocto/Buildroot Loops, Make & CMake', roles: ['developer', 'architect', 'lead'] },
  { id: 'c4-blueprint', title: 'C4 Architecture Blueprint', subtitle: 'L1 Context -> L4 Skyframe Engine Inside Bazel', roles: ['architect', 'developer'] },
  { id: 'internals-structure', title: 'Languages & IVI Monorepo Directory Layout', subtitle: 'C++/Java/Starlark + Domain HMI/Daemon Packages & output_base', roles: ['architect', 'developer'] },
  { id: 'build-encyclopedia', title: 'Build Encyclopedia Complete Reference', subtitle: 'Common Defs · Tags · Test Sizes · Functions · Make Vars · General · C/C++ · Packaging', roles: ['developer', 'architect', 'lead'] },

  // Act 2 · Build & Extend Your Greenfield IVI ECU (HMI + Daemons -> 1 Image)
  { id: 'gateway-ecu-walkthrough', title: 'Greenfield IVI ECU: HMI + Daemons + 1-Image Bundle', subtitle: '2 HMI UIs + 2 Daemons + Sensor HAL -> 1 Deterministic Tarball & systemd Image', roles: ['developer', 'architect', 'lead'] },
  { id: 'skyframe-dags', title: '3-Layer Skyframe DAGs & Early-Cutoff', subtitle: 'Edit 1 Daemon Line Without Rebuilding Unchanged HMI UIs', roles: ['architect', 'developer'] },
  { id: 'starlark-syntax', title: 'Starlark Inside-Out (11-Tab Reference)', subtitle: 'Modules vs Rules vs Macros · Code Org · JVM Freeze · depset · Packaging', roles: ['architect', 'developer', 'lead'] },
  { id: 'starlark-debug-lab', title: 'Starlark & BUILD Bug-Fix Lab', subtitle: '5 Interactive Spot & Fix Team-Scale Bugs (OOM, cfg="exec", select)', roles: ['developer', 'lead'] },

  // Act 3 · Scale to 2-Minute CI & Real IVI Silicon
  { id: 'cache-bwob', title: 'Combined Cache & Build without the Bytes', subtitle: '4-Tier Magic Shelf Simulator (Workspace -> Disk -> Remote -> Rebuild)', roles: ['developer', 'lead'] },
  { id: 'hash-math-merkle', title: 'SHA-256 Merkle & Avalanche Hash Math', subtitle: 'Live Hashing + How 1 Leaked PATH Char Busts Cache', roles: ['developer', 'lead'] },
  { id: 'cache-comparison', title: 'Bazel vs Yocto sstate vs ccache', subtitle: 'Why Yocto Owns Base OS BSP While Bazel Owns Fast IVI Components', roles: ['developer', 'lead'] },
  { id: 'embedded-toolchains', title: 'Target IVI Silicon, Platforms & FlexLM Sandboxes', subtitle: 'Host SIL Sensors vs ARM64 SoC + Scoped Licensed RBE Pools', roles: ['architect'] },
  { id: 'extending-pro', title: 'Extending Bazel Pro Deep-Dive', subtitle: 'AEGs · Exec Groups · Finalizers · Runfiles & Coverage · Chained Aspects · label_flag', roles: ['architect', 'lead', 'developer'] },

  // Act 4 · Enterprise Fleet Rollout & Governance
  { id: 'make-parity-hil', title: 'Yocto/Make Coexistence, Parity & SIL/HIL Split', subtitle: 'Normalized ELF Check + Yocto Base BSP / Bazel App Partition Cutover', roles: ['architect', 'lead'] },
  { id: 'release-lifecycle', title: 'Releases, LTS vs. Rolling & Rule Compatibility', subtitle: 'SemVer · Active/Maintenance/EOL · --incompatible_* · Bazelisk --migrate · Matrix', roles: ['lead', 'architect', 'developer'] },
  { id: 'ai-gated-migration', title: 'Gated AI Migration Oracle & ROI', subtitle: 'AST Grounding + Hallucination Catch + Executive Metrics', roles: ['architect', 'lead'] }
];
