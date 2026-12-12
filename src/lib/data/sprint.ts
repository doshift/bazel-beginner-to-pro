import type { SprintStep } from '#lib/types/bazel';

export const SKIP_LIST: { topic: string; reason: string }[] = [
  {
    topic: 'Legacy WORKSPACE file syntax',
    reason: 'Replaced by Bzlmod (MODULE.bazel). Only know WHY: MVS eliminates order-dependent macros & diamond chaos.'
  },
  {
    topic: 'Memorizing Starlark API parameters',
    reason: 'Principal panels test invariants (depset O(1), lazy args, cfg="exec", declare_directory), not syntax recall.'
  },
  {
    topic: 'Android / iOS / Java / JS rulesets',
    reason: 'Stay laser-focused on C/C++, Python tooling, embedded cross-compilation, and custom codegen rules.'
  },
  {
    topic: 'Building an RBE server from scratch',
    reason: 'Know the REAPI v2 contract (AC + CAS + Remote Exec), Dynamic Exec, and BwoB — not scheduler internals.'
  }
];

export const SPRINT_STEPS: SprintStep[] = [
  {
    id: 'd1-b1-foundations',
    level: 1,
    roles: ['architect', 'developer'],
    day: 1,
    blockNumber: 1,
    durationLabel: '1.5 hrs',
    title: 'Mental Model: Languages, C4 Architecture & Directory Layout',
    visualGoal: 'Understand what Bazel is written in (C++ client + Java/JVM Skyframe + Starlark + Protobuf), Bzlmod MVS, and how to structure repos.',
    keyTakeaways: [
      'Bazel core = C++ launcher & OS sandboxes (~15%) + long-lived Java/JVM Skyframe daemon (~65%) + Starlark rules + Protobuf/gRPC contracts.',
      'Organize repos by domain-colocated packages (1 BUILD.bazel + .h + .cc + test per directory), NOT legacy split include/ + src/.',
      'Bazel keeps all build outputs outside Git inside output_base/execroot/bazel-out/ and exposes gitignored bazel-* symlinks.'
    ],
    labLinks: [
      { labId: 'c4-blueprint', label: 'Lab 1: C4 Architecture Blueprint' },
      { labId: 'internals-structure', label: 'Lab 2: Languages & Directory Layout' },
      { labId: 'starlark-syntax', label: 'Lab 3: Starlark Language & Syntax' }
    ],
    videoId: 'starlark-syntax-video',
    patternIds: [
      'granular-packages-vs-monolithic-build',
      'split-include-vs-colocated-packages',
      'strict-visibility-vs-public-everywhere'
    ],
    handsOnCmds: [
      { cmd: 'cd hands-on-lab && bazelisk build //app:ecu_sim', note: 'Build the 2-package C++ sample repo' },
      { cmd: 'bazelisk test //...', note: 'Run unit tests inside hermetic sandbox' },
      { cmd: 'bazelisk info output_base', note: 'Inspect where Bazel stores output_base outside Git' }
    ],
    gateQuestion: {
      prompt: 'Why is Bazel split into a C++ client binary and a persistent Java/JVM server daemon?',
      options: [
        'C++ compiles C code while Java compiles Java code',
        'C++ gives instant CLI startup (<5ms) and OS sandbox syscalls, while the persistent JVM keeps the massive Skyframe DAG warm in RAM across builds',
        'Java cannot read local files without C++',
        'To allow Bazel to run inside web browsers'
      ],
      correctIndex: 1,
      explanation: 'The thin C++ launcher starts immediately and handles Linux/macOS sandbox primitives, while the long-lived JVM evaluates and memoizes the Skyframe graph in memory.'
    }
  },
  {
    id: 'd1-b2-skyframe-dags',
    level: 1,
    roles: ['architect', 'developer'],
    day: 1,
    blockNumber: 2,
    durationLabel: '2.0 hrs',
    title: 'Skyframe, 3 Layered DAGs & Query Superpowers',
    visualGoal: 'Watch how a single file edit propagates through Target -> Configured Target -> Action DAGs and stops at Early Cutoff.',
    keyTakeaways: [
      'Target Graph (bazel query) -> Configured Target Graph (bazel cquery) -> Bipartite Action Graph (bazel aquery).',
      'Skyframe compares output SHA-256 digests, not timestamps (mtime). Identical math.o stops downstream relinking!',
      'Skymeld overlaps Analysis and Execution so actions start immediately without waiting for global analysis.'
    ],
    labLinks: [
      { labId: 'skyframe-dags', label: 'Lab 4: 3-Layer DAG & Early-Cutoff Simulator' }
    ],
    videoId: 'skyframe-cutoff-video',
    patternIds: ['granular-packages-vs-monolithic-build'],
    handsOnCmds: [
      { cmd: "bazelisk query 'rdeps(//..., //math:fixed_point.cc)'", note: 'Find every target impacted by editing math' },
      { cmd: "bazelisk cquery 'deps(//app:ecu_sim)'", note: 'Inspect configured graph after select()' },
      { cmd: "bazelisk aquery 'mnemonic(\"CppCompile\", //app:ecu_sim)'", note: 'See exact compiler flags & inputs' }
    ],
    gateQuestion: {
      prompt: 'You add a comment to fixed_point.cc. CppCompile re-runs and emits a byte-identical fixed_point.o. What happens next?',
      options: [
        'CppLink and all downstream tests must re-run because fixed_point.cc has a newer timestamp',
        'Skyframe detects an unchanged output digest and prunes CppLink + tests via Early Cutoff',
        'Bazel crashes with a non-hermetic error',
        'Only remote cache builds can skip CppLink'
      ],
      correctIndex: 1,
      explanation: 'Early-cutoff change pruning halts dirty propagation whenever a re-executed node produces an identical SkyValue/Artifact digest.'
    }
  },
  {
    id: 'd1-b3-caching-bwob',
    level: 2,
    roles: ['lead', 'developer'],
    day: 1,
    blockNumber: 3,
    durationLabel: '2.5 hrs',
    title: 'Tiered Caching (AC/CAS), Combined Cache & SHA-256 Merkle Math',
    visualGoal: 'Master the 4-layer SHA-256 Merkle Tree math, Avalanche bit-flips, AC+CAS verification, Combined Cache, and BwoB.',
    keyTakeaways: [
      'Every REAPI object is a Digest tuple D(m) = (SHA256(m), |m|). Directories are lexicographically sorted before hashing into an Input Root Merkle Tree.',
      'Action Digest = SHA256(Command Digest + Input Root Digest). A single leaked PATH character flips ~50% (128/256) of bits via the Avalanche Effect.',
      'Combined Cache gives devs R/W local --disk_cache + Read-Only --remote_cache + BwoB while CI writes to shared remote cache.'
    ],
    labLinks: [
      { labId: 'cache-bwob', label: 'Lab 5: Combined Cache & BwoB Simulator' },
      { labId: 'hash-math-merkle', label: 'Lab 6: Live SHA-256 Merkle & Hash Math Lab' },
      { labId: 'cache-comparison', label: 'Lab 7: Bazel vs Yocto vs ccache & Wiring' }
    ],
    videoId: 'merkle-avalanche-video',
    patternIds: [
      'hermetic-toolchains-vs-host-path',
      'readonly-dev-remote-cache-vs-shared-write',
      'ccache-inside-bazel-vs-native-cache',
      'reproducible-stamping-vs-volatile-macros'
    ],
    handsOnCmds: [
      { cmd: 'bazelisk build //... --disk_cache=~/.cache/bazel-lab', note: 'Populate local disk cache' },
      { cmd: 'bazelisk clean && bazelisk build //... --disk_cache=~/.cache/bazel-lab', note: 'Verify instant disk cache hits after clean!' },
      { cmd: 'bazelisk build //... --execution_log_compact_file=run1.binpb', note: 'Record action digests to debug misses' }
    ],
    gateQuestion: {
      prompt: 'Why does Bazel hash input files into a sorted Directory Merkle Tree instead of concatenating all 10,000 input files into a single hash?',
      options: [
        'SHA-256 cannot hash more than 100 files',
        'A Merkle Tree gives deterministic cross-OS ordering AND lets unchanged subtrees (like a 500MB toolchain dir) keep identical digests so only 1 edited file + ancestor dir nodes change',
        'Merkle trees disable cryptographic collision checking',
        'It avoids needing a Command protobuf'
      ],
      correctIndex: 1,
      explanation: 'Sorting entries eliminates OS readdir() differences, and Merkle subtrees avoid re-hashing or re-uploading massive unchanged compiler/sysroot directories.'
    }
  },
  {
    id: 'd1-b4-starlark-invariants',
    level: 2,
    roles: ['lead', 'developer'],
    day: 1,
    blockNumber: 4,
    durationLabel: '2.0 hrs',
    title: 'Starlark Performance Invariants: depsets, Rules & Aspects',
    visualGoal: 'Visualize O(N²) list blowups vs O(1) depset DAG pointers and see why Aspects beat editing 500 BUILD files.',
    keyTakeaways: [
      'Never call depset.to_list() inside a rule implementation; pass depsets lazily to ctx.actions.args().add_all().',
      'Avoid multi-line genrule bash scripts; use typed Starlark rules + TreeArtifacts (declare_directory) for dynamic codegen.',
      'Use Bazel 8+ Symbolic Macros for developer APIs and Aspects for cross-cutting lint/SBOM/IDE sync.'
    ],
    labLinks: [],
    patternIds: [
      'depset-vs-list-concat',
      'typed-rules-vs-genrule-bash-spaghetti'
    ],
    gateQuestion: {
      prompt: 'Why does concatenating transitive lists inside a Starlark rule cause Bazel JVM OutOfMemory errors on large repos?',
      options: [
        'Starlark lists have a hard limit of 100 elements',
        'Copying transitive lists at every node in the DAG creates O(N²) memory blowup during Analysis instead of O(1) depset sharing',
        'Lists disable local disk caching',
        'Lists run inside the sandbox instead of the JVM'
      ],
      correctIndex: 1,
      explanation: 'depsets are immutable pointer DAGs merged in O(1) time and flattened once at execution via ctx.actions.args().'
    }
  },
  {
    id: 'd2-b1-embedded-platforms',
    level: 3,
    roles: ['architect'],
    day: 2,
    blockNumber: 1,
    durationLabel: '2.0 hrs',
    title: 'Embedded Cross-Compile, Platforms & License Sandboxing',
    visualGoal: 'See Execution Platform (x86_64 host) vs Target Platform (ARM ECU), cfg="exec" codegen, and scoped FlexLM license pools.',
    keyTakeaways: [
      'Replace --cpu / --define flag soup with declarative platform(), constraint_value, and Transitions.',
      'Code generators (ARXML/Simulink wrappers) MUST use cfg="exec" so they compile for the host machine.',
      'NEVER disable sandboxing globally for FlexLM compilers; use scoped requires-network + dedicated RBE license pools.'
    ],
    labLinks: [
      { labId: 'embedded-toolchains', label: 'Lab 8: Embedded Platforms & License Sandbox' }
    ],
    patternIds: [
      'platforms-transitions-vs-flag-soup',
      'sandbox-license-servers-vs-disabling-sandbox'
    ],
    gateQuestion: {
      prompt: 'A proprietary automotive compiler fails inside Bazel’s sandbox because it cannot reach the FlexLM license server. What is the Principal-level fix?',
      options: [
        'Add build --spawn_strategy=local to .bazelrc for the whole repository',
        'Keep filesystem sandboxing ON globally and scope requires-network / dedicated RBE worker pool with a local license proxy strictly to that compiler action',
        'Run the compiler inside a pre-build bash script outside Bazel',
        'Switch the project back to GNU Make'
      ],
      correctIndex: 1,
      explanation: 'Disabling sandboxing globally destroys hermeticity everywhere. Scoping network/pool requirements preserves strict header isolation across the whole repo.'
    }
  },
  {
    id: 'd2-b2-make-parity-hil',
    level: 3,
    roles: ['architect', 'lead'],
    day: 2,
    blockNumber: 2,
    durationLabel: '2.5 hrs',
    title: 'Make-to-Bazel Migration, ELF Parity, ISO 26262 & SIL/HIL',
    visualGoal: 'Trace the 3-Phase Shadow Parity cutover, normalized ELF section verification, and the SIL-in-Bazel vs Decoupled HIL boundary.',
    keyTakeaways: [
      'Raw sha256sum parity fails on __DATE__, DWARF absolute paths, and ar timestamps — normalize and hash .text/.rodata/.data + symbols + .a2l.',
      'Run deterministic Unit & SIL tests in bazel test; emit signed, provenance-backed HIL bundles for an external rig scheduler.',
      'Enforce hard Makefile retirement within 1 sprint of cutover so teams never drown in eternal dual-build maintenance.'
    ],
    labLinks: [
      { labId: 'make-parity-hil', label: 'Lab 9: Shadow Parity, ELF Diff & SIL/HIL Split' }
    ],
    patternIds: [
      'sil-in-bazel-hil-decoupled',
      'hard-retirement-vs-eternal-dual-build'
    ],
    handsOnCmds: [
      { cmd: 'cd hands-on-lab && make && bazelisk build //app:ecu_sim', note: 'Build both legacy Make & Bazel targets side-by-side' }
    ],
    gateQuestion: {
      prompt: 'Why is running Make and Bazel side-by-side as "optional" for 12+ months the #1 cause of enterprise Bazel migration failure?',
      options: [
        'Bazel cannot run in the same Git repo as a Makefile',
        'Developers keep editing Makefiles, BUILD files rot within weeks, and the platform team burns out maintaining an unused second system',
        'Make overwrites Bazel’s remote cache',
        'ISO 26262 bans having two files in a repo'
      ],
      correctIndex: 1,
      explanation: 'Dual-build must be strictly time-boxed to a shadow-parity validation window, followed by authority cutover and Makefile deletion.'
    }
  },
  {
    id: 'd2-b3-ai-bep-observability',
    level: 4,
    roles: ['architect', 'lead'],
    day: 2,
    blockNumber: 3,
    durationLabel: '1.5 hrs',
    title: 'BEP Telemetry & Deterministically Gated AI Build Agents',
    visualGoal: 'Simulate an AI Make-to-Bazel agent hitting a hallucination and getting caught automatically by Bazel’s deterministic oracle.',
    keyTakeaways: [
      'Stream Build Event Protocol (BEP) to track p95 latency, cache hit rate, flake rates, and critical-path actions.',
      'Ground AI coding agents with deterministic AST / compile_commands.json facts — never raw prompt-only generation.',
      'Gate every AI PR with buildifier + bazel build + bazel test + parity oracle, and measure completion, acceptance & hallucination rates.'
    ],
    labLinks: [
      { labId: 'ai-gated-migration', label: 'Lab 10: Gated AI Migration Pipeline Simulator' }
    ],
    patternIds: ['ai-deterministic-gates-vs-blind-llm-prs'],
    gateQuestion: {
      prompt: 'Which combination of metrics proves to an Engineering VP that an AI Make-to-Bazel workflow delivers real ROI instead of PR noise?',
      options: [
        'Total tokens consumed and lines of Starlark generated',
        'Workflow completion rate, PR acceptance/edit ratio, hallucination rate caught by Bazel gates, and median time saved per repo',
        'Number of prompts written by the platform team',
        'LLM benchmark scores on public Python datasets'
      ],
      correctIndex: 1,
      explanation: 'Executive ROI ties AI quality (hallucination & acceptance rate) directly to verified build parity completion and developer time saved.'
    }
  },
  {
    id: 'd2-b4-whiteboard-drills',
    level: 4,
    roles: ['architect'],
    day: 2,
    blockNumber: 4,
    durationLabel: '2.0 hrs',
    title: 'Cold Whiteboard Rehearsal (5 Timed 5-Min Drills)',
    visualGoal: 'Close the notes, draw all 5 Principal architecture diagrams under a 5-minute timer, and handle tough panel follow-up probes.',
    keyTakeaways: [
      'Start every Principal answer with business constraints, failure boundaries, and metrics before drawing boxes.',
      'Explicitly state trade-offs, migration rollback paths, and how you eliminate an entire class of failures org-wide.',
      'Use the Whiteboard Drill tab to rehearse all 5 timed blueprints until each flows effortlessly in under 5 minutes.'
    ],
    labLinks: [],
    patternIds: [],
    gateQuestion: {
      prompt: 'In a Principal Architect interview, what separates a Principal answer from a Senior Engineer answer when asked to design a Bazel migration?',
      options: [
        'Listing more Bazel CLI flags from memory',
        'Clarifying safety/parity constraints, toolchain licensing, team topology, phased retirement gates, and measurable adoption ROI before detailing Starlark mechanics',
        'Designing a custom build system in Rust instead',
        'Focusing exclusively on single-file compile speed'
      ],
      correctIndex: 1,
      explanation: 'Principal loops calibrate on cross-org trade-offs, operational simplicity, migration risk containment, and measurable business outcomes.'
    }
  }
];
