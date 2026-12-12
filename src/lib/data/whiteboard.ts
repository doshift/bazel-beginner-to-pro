import type { DiagnosticCase, WhiteboardDrill } from '#lib/types/bazel';

export const WHITEBOARD_DRILLS: WhiteboardDrill[] = [
  {
    id: 'wb-1-skyframe',
    order: 1,
    title: 'Skyframe & The 3 Layered DAGs',
    timeMinutes: 5,
    labId: 'skyframe-dags',
    roles: ['architect'],
    prompt: 'Draw how Bazel turns BUILD files into compiled binaries and explain what happens internally when a developer adds a comment to one C++ file.',
    mustDrawChecklist: [
      '3 distinct DAGs: Target Graph (query) -> Configured Target Graph (cquery) -> Bipartite Action/Artifact Graph (aquery)',
      'Bottom-up dirtying via FileStateValue -> top-down parallel re-evaluation',
      'Early-Cutoff Change Pruning: identical math.o SHA-256 halts downstream link & test',
      'Skymeld overlapping Analysis & Execution + O(1) depsets preventing O(N²) RAM'
    ],
    principalProbes: [
      {
        question: 'Why not just use one single graph instead of three?',
        crispAnswer: 'Separating Loading from Analysis parses BUILD files once even if a library cross-compiles for 5 ECU variants. Separating Analysis from Execution lets Bazel compute every cache key purely from metadata before spawning a single compiler.'
      },
      {
        question: 'How does Bazel handle circular dependencies inherited from legacy Make?',
        crispAnswer: 'Bazel rejects cycles immediately during Loading/Analysis and prints the exact cycle chain. During migration we extract shared interfaces into a leaf header library or temporarily coalesce tightly coupled legacy C files before refactoring.'
      }
    ]
  },
  {
    id: 'wb-2-caching',
    order: 2,
    title: 'Combined Cache, AC/CAS & Build without the Bytes',
    timeMinutes: 5,
    labId: 'cache-bwob',
    roles: ['architect'],
    prompt: 'Architect a caching strategy for hybrid developers and CI so local misses fall back to remote cache without cache poisoning or VPN bottlenecks.',
    mustDrawChecklist: [
      'Two-store model: Action Cache (action digest -> ActionResult metadata) + CAS (content SHA-256 -> blobs)',
      '4-step lookup chain: Workspace (bazel-out) -> Local --disk_cache (R/W, GC) -> Remote Cache (Read-Only devs, R/W CI) -> Local Rebuild',
      'Build without the Bytes (--remote_download_toplevel) keeping intermediate .o/.a remote',
      'Debugging misses via --execution_log_compact_file diffing & --incompatible_strict_action_env'
    ],
    principalProbes: [
      {
        question: 'What happens if VPN drops or the remote cache server goes down?',
        crispAnswer: 'Keep --remote_timeout short (5-10s); Bazel logs a warning and gracefully falls back to local execution + disk cache. We also ship --config=offline (--remote_cache=) as a zero-friction escape hatch.'
      },
      {
        question: 'Why did our macOS devs get 0% cache hits from Linux CI?',
        crispAnswer: 'Action digests include execution/target platform and toolchain binaries. Without matching platforms (e.g., Linux devcontainers or cross-compiling via identical hermetic toolchains), devs miss CI’s Linux remote cache — though they still benefit from local --disk_cache across branches.'
      }
    ]
  },
  {
    id: 'wb-3-embedded-toolchains',
    order: 3,
    title: 'Embedded Cross-Compilation & Proprietary License Isolation',
    timeMinutes: 5,
    labId: 'embedded-toolchains',
    roles: ['architect'],
    prompt: 'Design Bazel cross-compilation for multi-variant automotive ECUs using proprietary FlexLM-licensed compilers and dynamic ARXML/Simulink code generators.',
    mustDrawChecklist: [
      'Execution Platform (Linux x86_64 CI/RBE) vs Target Platform (ECU ARM R52 / TriCore)',
      'Host codegen tools built via cfg="exec" transition; dynamic outputs modeled with declare_directory (TreeArtifact)',
      'Multi-ECU variants modeled via constraint_value + select() + Split Transitions (not --cpu / --define)',
      'Filesystem sandboxing kept ON globally; FlexLM handled via scoped requires-network + dedicated RBE worker pool with local license proxy'
    ],
    principalProbes: [
      {
        question: 'Why not just set --spawn_strategy=local so FlexLM works everywhere?',
        crispAnswer: 'That disables filesystem sandboxing for the entire monorepo, silently reintroducing undeclared headers and race conditions. Scoping execution_requirements keeps every build hermetic while isolating license traffic.'
      }
    ]
  },
  {
    id: 'wb-4-migration-parity',
    order: 4,
    title: 'Make-to-Bazel Shadow Parity, ISO 26262 & SIL/HIL Split',
    timeMinutes: 5,
    labId: 'make-parity-hil',
    roles: ['architect'],
    prompt: 'Walk through migrating 100+ safety-critical Make repositories to Bazel without halting vehicle programs, proving build parity and compliance.',
    mustDrawChecklist: [
      '3 Phases: (1) Toolchain & Assessment -> (2) High-pain Pilot + Time-Boxed Shadow Parity -> (3) Cutover + Hard Makefile Deletion',
      'Normalized Parity: strip __DATE__/DWARF paths (-ffile-prefix-map, ZERO_AR_DATE) and hash ELF .text/.rodata/.data + symbol tables + .a2l/.hex',
      'Testing Split: Unit & SIL inside bazel test (cached/parallel); HIL decoupled as signed provenance bundles queued by lab scheduler',
      'Safety Compliance (ISO 26262 / ASPICE): Pinned Bzlmod/toolchain digests + BEP streams generate immutable SLSA/SBOM + test evidence'
    ],
    principalProbes: [
      {
        question: 'How do you convince stressed embedded teams to adopt Bazel without a top-down mandate?',
        crispAnswer: 'Lead with a visible painkiller: pick a high-pain ECU module where remote caching drops clean builds from 40 minutes to 3 minutes, hide Starlark behind clean Symbolic Macros, and publish before/after metrics so other teams pull for it.'
      }
    ]
  },
  {
    id: 'wb-5-ai-platform',
    order: 5,
    title: 'Deterministically Gated AI Migration & Executive ROI Dashboard',
    timeMinutes: 5,
    labId: 'ai-gated-migration',
    roles: ['architect'],
    prompt: 'How would you use AI coding agents and code intelligence to accelerate Bazel migration and CI triage—and prove measurable ROI to leadership?',
    mustDrawChecklist: [
      'Deterministic Grounding: Extract real sources/includes/flags via AST & compile_commands.json (never raw Makefile text alone)',
      'Coding Agent proposes golden Symbolic Macros within approved enterprise SDK boundaries',
      'Closed-Loop Verification Oracle: buildifier -> bazel build -> bazel test -> ELF parity check before human review',
      'Measurable ROI Dashboard: Workflow completion rate, PR acceptance/edit ratio, hallucination rate, time saved, plus BEP build p95 & flake rates'
    ],
    principalProbes: [
      {
        question: 'Where would you explicitly forbid AI agents in a safety-critical build system?',
        crispAnswer: 'Never let an LLM silently alter safety-qualified compiler flags, bypass parity verification, or approve toolchain upgrades. AI drafts proposals; deterministic Bazel gates and qualified engineers hold release authority.'
      }
    ]
  }
];

export const DIAGNOSTICS: DiagnosticCase[] = [
  {
    id: 'diag-cache',
    symptom: 'CI hits remote cache, but developers always miss locally.',
    area: 'Cache',
    cause: 'Action digest mismatch from host OS/CPU, leaked PATH/USER env vars, or unpinned host compiler.',
    cmd: 'bazel build //target --execution_log_compact_file=dev.binpb  # Diff against ci.binpb',
    fix: 'Enable --incompatible_strict_action_env, pin hermetic Bzlmod toolchains, and align target --platforms.'
  },
  {
    id: 'diag-oom',
    symptom: 'Analysis takes minutes or JVM crashes with OutOfMemoryError.',
    area: 'Analysis OOM',
    cause: 'Custom Starlark rules calling depset.to_list() or concatenating transitive lists (O(N²) RAM).',
    cmd: 'bazel build --profile=profile.gz --starlark_cpu_profile=starlark.pprof //target',
    fix: 'Use depset(direct=..., transitive=...) and flatten once lazily via ctx.actions.args().add_all().'
  },
  {
    id: 'diag-license',
    symptom: 'Proprietary compiler (Green Hills / Tasking) fails license check in sandbox.',
    area: 'Sandbox / License',
    cause: 'Bazel sandboxes block network access by default, blocking FlexLM TCP calls.',
    cmd: 'bazel build //ecu:fw --sandbox_debug --verbose_failures',
    fix: 'Keep filesystem sandbox ON; scope execution_requirements={"requires-network":"1","pool":"licensed_rbe"} with a local FlexLM proxy.'
  },
  {
    id: 'diag-parity',
    symptom: 'Bazel ELF binary differs from legacy Make binary on sha256sum.',
    area: 'Make Parity',
    cause: 'Volatile metadata: __DATE__/__TIME__, absolute DWARF paths, or ar timestamps.',
    cmd: 'diffoscope make_out/ecu.elf bazel-bin/ecu/ecu.elf',
    fix: 'Apply -ffile-prefix-map=.=., -Werror=date-time, ZERO_AR_DATE=1, and verify .text/.rodata/.data section hashes + SIL tests.'
  },
  {
    id: 'diag-flake',
    symptom: 'Tests pass locally but fail intermittently in parallel CI.',
    area: 'Flaky CI',
    cause: 'Hardcoded TCP ports, shared /tmp writes, or wall-clock sleep assumptions.',
    cmd: 'bazel test //pkg:target --runs_per_test=20 --nocache_test_results',
    fix: 'Use TEST_TMPDIR + ephemeral port 0; track flake rates via BEP and auto-quarantine chronic flakes.'
  }
];
