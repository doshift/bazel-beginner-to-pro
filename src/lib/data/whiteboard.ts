import type { DiagnosticCase, WhiteboardDrill } from '#lib/types/bazel';

export const WHITEBOARD_DRILLS: WhiteboardDrill[] = [
  {
    id: 'wb-1-skyframe',
    order: 1,
    title: 'Skyframe DAGs & Multi-Component IVI Isolation',
    timeMinutes: 5,
    labId: 'skyframe-dags',
    roles: ['architect'],
    prompt: 'Draw how Bazel turns HMI + daemon BUILD files into one IVI system image and explain what happens internally when an engineer adds a comment to alert_daemon.cc.',
    mustDrawChecklist: [
      '3 distinct DAGs: Target Graph (query) -> Configured Target Graph (cquery) -> Bipartite Action/Artifact Graph (aquery)',
      'Bottom-up dirtying via FileStateValue -> top-down parallel re-evaluation (cluster_ui & popup_overlay untouched!)',
      'Early cutoff: if alert_daemon object bytes match SHA-256, reuse link and alert_daemon_test result',
      'Skymeld overlapping Analysis & Execution + O(1) depsets inside IviPackageInfo'
    ],
    principalProbes: [
      {
        question: 'Why does editing a daemon file in Bazel avoid Yocto-style recipe rebuilds of unrelated HMI UIs?',
        crispAnswer: 'Fine-grained packages isolate alert_daemon from cluster_ui/popup_overlay, and Skyframe hashes exact per-action inputs/outputs rather than coarse recipe stamps.'
      },
      {
        question: 'How do you handle HMI UIs and backend daemons living in separate Git repositories vs one monorepo?',
        crispAnswer: 'Monorepo is ideal for co-evolving IPC/HMI/daemons in atomic PRs. When split across repos, put BUILD.bazel + ivi_pkg_layer in each repo, publish locked modules to a Private BCR, and assemble //ivi/image:ivi_system_bundle in an integration repo via bazel_dep().'
      }
    ]
  },
  {
    id: 'wb-2-caching',
    order: 2,
    title: 'Combined Cache, Cloud GCS/S3 & Build without the Bytes',
    timeMinutes: 5,
    labId: 'cache-bwob',
    roles: ['architect'],
    prompt: 'Architect remote caching & RBE on GCP or AWS for 200 HMI & daemon developers so incremental IVI image builds drop under 60 seconds without cache poisoning.',
    mustDrawChecklist: [
      'Two-store model: Action Cache (action digest -> ActionResult metadata) + CAS (content SHA-256 -> blobs)',
      '4-step lookup chain: Workspace (bazel-out) -> Local --disk_cache (R/W) -> Remote Cache (Read-Only devs, R/W CI) -> Local/RBE Execute',
      'Build without the Bytes (--remote_download_toplevel) fetching only final HMI binaries or ivi_system_bundle.tar over VPN',
      'GCP direct GCS/GKE Spot RBE vs AWS S3 + bazel-remote + $0 S3 VPC Gateway Endpoint + EKS Karpenter Spot workers'
    ],
    principalProbes: [
      {
        question: 'What happens if VPN drops or the remote cache server goes down?',
        crispAnswer: 'Keep --remote_timeout short (5-10s); Bazel logs a warning and gracefully falls back to local execution + SSD --disk_cache, with --config=offline as an instant bypass.'
      },
      {
        question: 'Can we use ccache inside Bazel to cache C++ daemons?',
        crispAnswer: 'No for normal cc_library targets — Bazel’s native Combined Cache caches C++, Python IPC codegen, .tar packaging, and SIL tests inside strict sandboxes without punching writable holes in ~/.ccache.'
      }
    ]
  },
  {
    id: 'wb-3-embedded-toolchains',
    order: 3,
    title: 'Embedded IVI Platforms, Cross-Compile & FlexLM Sandboxes',
    timeMinutes: 5,
    labId: 'embedded-toolchains',
    roles: ['architect'],
    prompt: 'Design Bazel cross-compilation for laptop virtual IVI simulation vs ARM64 IVI SoC hardware with cfg="exec" codegen/packagers and proprietary FlexLM compilers.',
    mustDrawChecklist: [
      'Execution Platform (linux_x86_64 CI/RBE) vs Target Platform (host_sim vs ivi_arm64)',
      'IPC JSON->C++ generator (gen_events) and 1-image packager (pack_ivi_image) built via cfg="exec" transition',
      'HAL swap via package_group(hal_consumers) + platform() + constraint_value + select() (never --cpu / --define flag soup)',
      'Filesystem sandboxing kept ON globally; FlexLM handled via scoped requires-network + dedicated RBE worker pool'
    ],
    principalProbes: [
      {
        question: 'How does Bazel ensure gen_events and pack_ivi_image run on x86_64 CI even when building ARM64 IVI binaries?',
        crispAnswer: 'The generator and packager use executable = True and cfg = "exec", so their configuration follows the execution platform. A real ARM64 cross-build also needs a target toolchain. The supplied embedded profile only selects a host-compatible sensor stub.'
      }
    ]
  },
  {
    id: 'wb-4-migration-parity',
    order: 4,
    title: 'Yocto/Buildroot Coexistence & Single IVI Image Cutover',
    timeMinutes: 5,
    labId: 'make-parity-hil',
    roles: ['architect'],
    prompt: 'Explain how to introduce Bazel into an existing Yocto/Buildroot IVI program with multiple HMI components and background daemons without rewriting the Linux BSP.',
    mustDrawChecklist: [
      'Split Responsibilities: Yocto/Buildroot builds slow-moving Linux kernel + systemd base OS; Bazel builds & SIL-tests fast HMI + daemons into 1 deterministic .tar/.squashfs app partition',
      'Normalized ELF Parity (-ffile-prefix-map, ZERO_AR_DATE) proving identical .text/.rodata/.data when migrating legacy C++ services',
      'Testing Split: Unit + Multi-Component Closed-Loop SIL (ivi_e2e_sil_test) inside bazel test; physical IVI display HIL decoupled via sealed hil_release_bundle',
      'Traceability: tie the module versions, test events, application manifest and board report to the same candidate; generating JSON alone is not certification or signed provenance'
    ],
    principalProbes: [
      {
        question: 'Can I invoke `bazel run` on MODULE.bazel directly as a packaging target?',
        crispAnswer: 'No. A module declares dependencies; run needs an executable target. Build //ivi/image:ivi_system_bundle, then run //ivi/image:flash_ivi_target to inspect its archive. Publishing or flashing a board requires a separate authorized deployment step.'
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
    prompt: 'How would you use AI coding agents to migrate 40 legacy Yocto/CMake IVI services into Bazel BUILD.bazel files—and prove measurable ROI without human review fatigue?',
    mustDrawChecklist: [
      'Deterministic Grounding: Extract real sources/includes/systemd units via AST & compile_commands.json',
      'Coding Agent proposes golden Symbolic Macros (ivi_component() + ivi_pkg_layer())',
      'Closed-Loop Verification Oracle: buildifier -> bazel test //sim/ivi -> bazel build //ivi/image:ivi_system_bundle -> parity check',
      'Measurable ROI Dashboard: Workflow completion %, PR acceptance/edit ratio, hallucination rate caught by Bazel, and median time saved'
    ],
    principalProbes: [
      {
        question: 'Where would you explicitly forbid AI agents in an IVI safety-critical build system?',
        crispAnswer: 'Never let an LLM silently change safety-qualified compiler flags, weaken visibility firewalls, or bypass parity/SIL oracle gates. AI proposes diffs; Bazel deterministic checks and human owners hold merge authority.'
      }
    ]
  }
];

export const DIAGNOSTICS: DiagnosticCase[] = [
  {
    id: 'diag-oom',
    symptom: 'Analysis takes minutes or JVM crashes with OutOfMemoryError when assembling ivi_system_bundle.',
    area: 'Analysis OOM',
    cause: 'Custom packaging rule calling IviPackageInfo depset.to_list() or concatenating lists (O(N²) RAM).',
    cmd: 'bazel build --profile=profile.gz --starlark_cpu_profile=starlark.pprof //ivi/image:ivi_system_bundle',
    fix: 'Use depset(direct=..., transitive=...) and flatten once lazily via ctx.actions.args().use_param_file("@%s").'
  },
  {
    id: 'diag-cache',
    symptom: 'CI hits remote cache on HMI/daemon binaries, but developers always miss locally.',
    area: 'Cache',
    cause: 'Action digest mismatch from host OS/CPU, leaked PATH/USER env vars, or unpinned host compiler.',
    cmd: 'bazel build //ivi/image:ivi_demo --execution_log_compact_file=dev.binpb  # Diff against ci.binpb',
    fix: 'Enable --incompatible_strict_action_env, pin hermetic Bzlmod toolchains, and align target --platforms.'
  },
  {
    id: 'diag-license',
    symptom: 'Proprietary SoC compiler fails FlexLM license check inside Bazel sandbox.',
    area: 'Sandbox / License',
    cause: 'Bazel sandboxes block network access by default, blocking FlexLM TCP calls.',
    cmd: 'bazel build //ivi/daemons/alert_daemon --sandbox_debug --verbose_failures',
    fix: 'Keep filesystem sandbox ON; scope execution_requirements={"requires-network":"1","pool":"licensed_rbe"} with a local FlexLM proxy.'
  },
  {
    id: 'diag-flake',
    symptom: 'IVI IPC/daemon tests pass locally but fail intermittently in parallel CI.',
    area: 'Flaky CI',
    cause: 'Hardcoded IPC sockets, shared /tmp writes, or wall-clock sleep assumptions.',
    cmd: 'bazel test //sim/ivi:ivi_e2e_sil_test --runs_per_test=20 --nocache_test_results',
    fix: 'Use TEST_TMPDIR + in-memory/ephemeral IPC channels; track flake rates via BEP.'
  },
  {
    id: 'diag-parity',
    symptom: 'Bazel IVI daemon ELF binary differs from legacy Yocto/Make binary on sha256sum.',
    area: 'Make Parity',
    cause: 'Volatile metadata: __DATE__/__TIME__, absolute DWARF paths, or ar timestamps.',
    cmd: 'diffoscope yocto_out/alert_daemon bazel-bin/ivi/daemons/alert_daemon/alert_daemon_bin',
    fix: 'Apply -ffile-prefix-map=.=., -Werror=date-time, ZERO_AR_DATE=1, and verify .text/.rodata/.data section hashes + SIL tests.'
  }
];
