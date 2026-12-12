<script lang="ts">
  type SubView = 'languages' | 'repo-layout' | 'output-tree';
  type LayoutMode = 'good' | 'bad';

  let subView = $state<SubView>('languages');
  let selectedLang = $state<string>('java');
  let layoutMode = $state<LayoutMode>('good');
  let selectedPath = $state<string>('ecu/control/');
  let selectedOutNode = $state<string>('execroot');

  const langDetails: Record<string, { title: string; share: string; paths: string; why: string[]; owns: string[] }> = {
    cpp: {
      title: 'C++ — Native Launcher, OS Sandboxes & JNI Bridges',
      share: '~15% of core',
      paths: 'src/main/cpp/ · src/main/tools/',
      why: [
        'Instant CLI startup (<5ms) without paying JVM boot cost on every invocation.',
        'Direct kernel syscalls (Linux unshare/clone namespaces, cgroups, seccomp, macOS sandbox-exec).'
      ],
      owns: [
        'blaze.cc client binary (finds MODULE.bazel, parses startup flags, spawns/connects to JVM over local gRPC)',
        'linux-sandbox & process-wrapper (mounts symlink forest, blocks network, enforces timeouts)',
        'Embedded binary extraction & Windows/macOS filesystem JNI hooks'
      ]
    },
    java: {
      title: 'Java (JVM) — Persistent Stateful Daemon & Skyframe Engine',
      share: '~65% of core',
      paths: 'src/main/java/com/google/devtools/build/',
      why: [
        'High-throughput concurrent graph evaluation across dozens of cores without manual memory hazards.',
        'Long-lived JVM heap keeps millions of Skyframe nodes warm across incremental builds.'
      ],
      owns: [
        'Skyframe incremental DAG evaluator, Skymeld & ActionKeyCacher',
        'Starlark interpreter (net.starlark.java) & Bzlmod MVS dependency resolver',
        'Execution scheduler, Combined Cache, REAPI v2 gRPC client, BEP publisher & Query engine'
      ]
    },
    starlark: {
      title: 'Starlark — Deterministic, Side-Effect-Free Build Language',
      share: '100% of BUILD / .bzl / rulesets',
      paths: 'External Bzlmod modules (rules_cc, rules_python, rules_go) + repo bzl/',
      why: [
        'Python-like syntax stripped of nondeterminism: no file I/O, no network, frozen globals, deterministic dicts.',
        'Following full Starlarkification (Bazel 8/9), language rules live outside the Bazel binary and upgrade independently.'
      ],
      owns: [
        'BUILD.bazel package declarations & MODULE.bazel files',
        'Custom build rules, Providers, O(1) depsets, Symbolic Macros & cross-cutting Aspects'
      ]
    },
    proto: {
      title: 'Protocol Buffers & gRPC — Canonical Wire & Hashing Contracts',
      share: 'All boundaries',
      paths: 'src/main/protobuf/ · remote-apis',
      why: [
        'Strongly typed, binary-serializable schemas shared across C++, Java, Go, Python, and remote clusters.',
        'Canonical protobuf serialization underpins REAPI v2 Action/Command/Directory SHA-256 digests.'
      ],
      owns: [
        'Client <-> JVM Server gRPC IPC & Persistent Worker stdin/stdout WorkRequest/WorkResponse',
        'REAPI v2 (Action Cache, CAS, Remote Execution) & Build Event Protocol (BEP) telemetry'
      ]
    },
    go_py: {
      title: 'Go & Python — Official Ecosystem & Enterprise Migration Tooling',
      share: 'Surround tooling',
      paths: 'bazelisk (Go) · buildifier/buildozer (Go) · gazelle (Go) · parity/AI scripts (Python/Go)',
      why: [
        'Go produces single static binaries with zero runtime deps for developer CLIs (Bazelisk, Buildifier, Gazelle).',
        'Python & Go power CI orchestration, ELF parity checks, BEP analytics, and AST/AI migration agents.'
      ],
      owns: [
        'Bazelisk (auto-downloads exact Bazel version from .bazelversion)',
        'Buildifier (formats/lints BUILD/.bzl) & Gazelle (auto-generates BUILD files from source imports)'
      ]
    }
  };

  interface TreeEntry {
    path: string;
    indent: number;
    kind: 'file' | 'dir';
    tag: string;
    purpose: string;
    goodRule: string;
    avoid: string;
  }

  const goodTree: TreeEntry[] = [
    { path: '.bazelversion', indent: 0, kind: 'file', tag: 'Version Pin', purpose: 'Single line (e.g. 8.2.1) read by Bazelisk so every developer and CI node runs the identical Bazel binary.', goodRule: 'Always require developers to invoke Bazel via bazelisk.', avoid: 'Relying on apt/brew system-installed Bazel versions.' },
    { path: '.bazelrc', indent: 0, kind: 'file', tag: 'Root Config', purpose: 'Entrypoint importing modular rc files from tools/bazelrc/ plus gitignored try-import %workspace%/user.bazelrc.', goodRule: 'Keep defaults strict (hermetic env, read-only remote cache) and use --config=ci / --config=offline.', avoid: 'Dumping 200 unstructured flags or committing personal workstation paths.' },
    { path: 'MODULE.bazel & MODULE.bazel.lock', indent: 0, kind: 'file', tag: 'Bzlmod + MVS', purpose: 'Declares direct rulesets, third-party modules, and custom toolchain extensions pinned by SHA-256 in the lockfile.', goodRule: 'Mark test/lint deps dev_dependency = True; commit MODULE.bazel.lock.', avoid: 'Maintaining legacy WORKSPACE files or unpinned HTTP tarballs without sha256.' },
    { path: 'platforms/', indent: 0, kind: 'dir', tag: 'Hardware Model', purpose: 'Defines constraint_setting, constraint_value, and platform() targets (e.g., ecu_adas_arm_r52, rbe_linux_x86_64).', goodRule: 'Centralize hardware & variant definitions so feature teams select() cleanly.', avoid: 'Scattering --cpu and --define=VARIANT flag soup across CI shell scripts.' },
    { path: 'toolchains/', indent: 0, kind: 'dir', tag: 'Hermetic Compilers', purpose: 'Wraps pinned C/C++/embedded compilers (LLVM, Armclang, Green Hills), sysroots, and FlexLM RBE pool configs.', goodRule: 'Fetch versioned compiler tarballs via Bzlmod extension with SHA-256 verification.', avoid: 'Pointing rules at /usr/bin/gcc or developer-installed local toolchains.' },
    { path: 'bzl/', indent: 0, kind: 'dir', tag: 'Macros & Aspects', purpose: 'Platform-team Starlark APIs: Symbolic Macros (ecu_component, autosar_swc), codegen rules, and lint/SBOM Aspects.', goodRule: 'Hide Starlark complexity behind typed Symbolic Macros so feature teams write 10-line BUILD files.', avoid: 'Copy-pasting multi-line bash genrules across dozens of feature packages.' },
    { path: 'third_party/', indent: 0, kind: 'dir', tag: 'External Wrappers', purpose: 'Thin BUILD overlays, license metadata, and visibility gates controlling which teams can consume external libraries.', goodRule: 'Wrap third-party deps with explicit visibility and license declarations.', avoid: 'Vendoring raw unversioned blobs inside application folders.' },
    { path: 'ecu/control/', indent: 0, kind: 'dir', tag: 'Domain Package', purpose: 'Cohesive module containing BUILD.bazel + pid.h + pid.cc + pid_test.cc colocated together.', goodRule: '1 cohesive library per directory, default_visibility = ["//visibility:private"], tests right next to code.', avoid: 'Separating headers into a top-level include/ folder far from src/ and BUILD.' },
    { path: 'ecu/math/', indent: 0, kind: 'dir', tag: 'Leaf Library', purpose: 'Zero-dependency reusable library exposing public hdrs while keeping internal helpers private.', goodRule: 'Keep leaf packages tiny so Skyframe early-cutoff pruning maximizes cache hits.', avoid: 'Merging math, HAL, and app code into a single monolithic root cc_library.' },
    { path: 'tools/', indent: 0, kind: 'dir', tag: 'DevEx & CI CLIs', purpose: 'Modular bazelrc/, ELF parity verifiers, Gazelle/buildifier scripts, and gated AI migration tooling.', goodRule: 'Treat internal build scripts as tested Bazel targets (py_binary / go_binary).', avoid: 'Untested ad-hoc shell scripts mutating files inside the workspace.' }
  ];

  const outputNodes: Record<string, { title: string; path: string; bullets: string[] }> = {
    output_user_root: {
      title: 'output_user_root (Per-User Cache Root)',
      path: '~/.cache/bazel/_bazel_<user>/',
      bullets: ['Lives OUTSIDE your Git repository so source trees stay clean.', 'Holds all workspace output_bases plus shared --repository_cache and --disk_cache.']
    },
    output_base: {
      title: 'output_base (1 Per Git Checkout)',
      path: '<output_user_root>/<md5_of_workspace_path>/',
      bullets: ['Isolates each branch/worktree checkout with its own JVM server & artifacts.', 'Query exact path anytime with: bazel info output_base.']
    },
    execroot: {
      title: 'execroot/<repo>/ & bazel-out/',
      path: '<output_base>/execroot/_main/bazel-out/<config>/bin/',
      bullets: ['Symlink forest staging ONLY declared inputs for sandboxed actions.', 'Outputs separate cleanly by config hash (e.g. k8-fastbuild vs arm64-opt) so configs never clobber each other!']
    },
    external: {
      title: 'external/ (Materialized Bzlmod Repos)',
      path: '<output_base>/external/',
      bullets: ['Contains unpacked rulesets (@rules_cc), third-party libs, and downloaded hermetic compiler sysroots.', 'Wiped only by bazel clean --expunge (not regular bazel clean).']
    },
    shared_caches: {
      title: 'Shared Local Caches (Survive bazel clean!)',
      path: '~/.cache/bazel-disk/  &  <output_user_root>/cache/repos/v1/',
      bullets: ['--disk_cache stores AC + CAS blobs across ALL checkouts & branches on your SSD.', '--repository_cache deduplicates downloaded external tarballs by SHA-256 across every workspace.']
    },
    symlinks: {
      title: 'Workspace Convenience Symlinks (Gitignore!)',
      path: 'bazel-bin · bazel-out · bazel-testlogs · bazel-<repo>',
      bullets: ['Read-only pointers into output_base created at repo root for human inspection.', 'Always add bazel-* to .gitignore and NEVER hardcode bazel-bin/ paths inside BUILD rules.']
    }
  };

  const activeLang = $derived(langDetails[selectedLang] ?? langDetails.java);
  const activePathEntry = $derived(goodTree.find((t) => t.path === selectedPath) ?? goodTree[7]);
  const activeOut = $derived(outputNodes[selectedOutNode] ?? outputNodes.execroot);
</script>

<div class="diagram-stage">
  <div class="diagram-toolbar">
    <div style="display:flex; gap:6px; flex-wrap:wrap;">
      <button type="button" class="btn {subView === 'languages' ? 'btn-primary' : ''}" onclick={() => (subView = 'languages')}>
        1. What Bazel Is Written In
      </button>
      <button type="button" class="btn {subView === 'repo-layout' ? 'btn-primary' : ''}" onclick={() => (subView = 'repo-layout')}>
        2. Project Directory Structure (Good vs Bad)
      </button>
      <button type="button" class="btn {subView === 'output-tree' ? 'btn-primary' : ''}" onclick={() => (subView = 'output-tree')}>
        3. Internal Output & Cache Tree
      </button>
    </div>
    <span class="badge badge-accent">Click any layer or directory to inspect</span>
  </div>

  {#if subView === 'languages'}
    <svg viewBox="0 0 860 305" class="diagram-svg" role="img" aria-label="What Bazel Is Written In Stack">
      <!-- Row 1: Ecosystem (Go / Python) -->
      <g class="svg-clickable" onclick={() => (selectedLang = 'go_py')}>
        <rect x="20" y="16" width="820" height="52" rx="6" fill="rgba(179,146,240,0.12)" stroke={selectedLang === 'go_py' ? '#b392f0' : '#4a3d66'} stroke-width="2" />
        <text x="38" y="38" fill="#b392f0" font-size="11" font-family="monospace" font-weight="700">GO & PYTHON · DEVELOPER & ENTERPRISE ECOSYSTEM</text>
        <text x="38" y="56" fill="#cbd5e1" font-size="11.5">Bazelisk (Go) · Buildifier & Buildozer (Go) · Gazelle (Go) · Parity / BEP / AI Tooling (Python/Go)</text>
      </g>

      <!-- Row 2: Starlark -->
      <g class="svg-clickable" onclick={() => (selectedLang = 'starlark')}>
        <rect x="20" y="80" width="820" height="54" rx="6" fill="rgba(227,179,65,0.12)" stroke={selectedLang === 'starlark' ? '#e3b341' : '#6e5722'} stroke-width="2" />
        <text x="38" y="103" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">STARLARK (PYTHON DIALECT) · RULESETS, MACROS & ASPECTS</text>
        <text x="38" y="121" fill="#cbd5e1" font-size="11.5">BUILD.bazel · MODULE.bazel · Externalized rules_cc / rules_python / rules_go · Zero I/O, Deterministic</text>
      </g>

      <!-- Row 3: Split C++ Client + Java JVM Daemon -->
      <g class="svg-clickable" onclick={() => (selectedLang = 'cpp')}>
        <rect x="20" y="148" width="265" height="84" rx="6" fill="rgba(76,154,255,0.14)" stroke={selectedLang === 'cpp' ? '#4c9aff' : '#314f7a'} stroke-width="2.2" />
        <text x="38" y="172" fill="#4c9aff" font-size="11" font-family="monospace" font-weight="700">C++ (~15%)</text>
        <text x="38" y="193" fill="#fff" font-size="13" font-weight="600">CLI Launcher & Sandboxes</text>
        <text x="38" y="213" fill="#cbd5e1" font-size="10.5">blaze.cc · linux-sandbox · JNI</text>
      </g>

      <g class="svg-clickable" onclick={() => (selectedLang = 'java')}>
        <rect x="305" y="148" width="535" height="84" rx="6" fill="rgba(63,185,80,0.14)" stroke={selectedLang === 'java' ? '#3fb950' : '#2c6638'} stroke-width="2.2" />
        <text x="325" y="172" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">JAVA / JVM (~65% OF CORE ENGINE)</text>
        <text x="325" y="193" fill="#fff" font-size="13.5" font-weight="600">Persistent Daemon: Skyframe · Starlark VM · Bzlmod · Scheduler</text>
        <text x="325" y="213" fill="#cbd5e1" font-size="10.5">Holds DAG in RAM · Multithreaded analysis · REAPI v2 client · Query engines</text>
      </g>

      <!-- Row 4: Protobuf / gRPC Wire Foundation -->
      <g class="svg-clickable" onclick={() => (selectedLang = 'proto')}>
        <rect x="20" y="244" width="820" height="48" rx="6" fill="#21262f" stroke={selectedLang === 'proto' ? '#4c9aff' : '#454e5f'} stroke-width="2" />
        <text x="38" y="265" fill="#4c9aff" font-size="11" font-family="monospace" font-weight="700">PROTOBUF & gRPC · CANONICAL CONTRACTS</text>
        <text x="38" y="282" fill="#94a3b8" font-size="11">Client↔Server IPC · REAPI v2 (Action / Command / Directory SHA-256) · BEP Telemetry · Workers</text>
      </g>
    </svg>

    <div class="inspector-bar">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
        <strong>{activeLang.title}</strong>
        <span class="badge badge-accent">{activeLang.share} · {activeLang.paths}</span>
      </div>
      <div class="two-col" style="margin-bottom:0;">
        <div>
          <div class="box-title" style="color:var(--good);">Why This Language?</div>
          <ul class="bullet-list">
            {#each activeLang.why as w}<li>{w}</li>{/each}
          </ul>
        </div>
        <div>
          <div class="box-title" style="color:var(--accent);">What It Owns</div>
          <ul class="bullet-list">
            {#each activeLang.owns as o}<li>{o}</li>{/each}
          </ul>
        </div>
      </div>
    </div>

  {:else if subView === 'repo-layout'}
    <div style="display:flex; gap:8px; margin-bottom:12px;">
      <button type="button" class="btn {layoutMode === 'good' ? 'btn-good' : ''}" onclick={() => (layoutMode = 'good')}>
        ✓ Scalable Bazel Layout (Domain-Colocated)
      </button>
      <button type="button" class="btn {layoutMode === 'bad' ? 'btn-bad' : ''}" onclick={() => (layoutMode = 'bad')}>
        ✕ Legacy Make Layout Anti-Pattern (Why It Hurts)
      </button>
    </div>

    {#if layoutMode === 'good'}
      <div class="two-col" style="margin-bottom:0;">
        <div class="box" style="margin-bottom:0; background:var(--bg-sidebar);">
          <div class="box-title">Clickable Production Monorepo / SDV Tree</div>
          {#each goodTree as entry}
            <button
              type="button"
              class="list-item {selectedPath === entry.path ? 'active' : ''}"
              style="padding:5px 8px; flex-direction:row; justify-content:space-between; align-items:center;"
              onclick={() => (selectedPath = entry.path)}
            >
              <span style="font-family:var(--font-mono); font-size:12px; color:{entry.kind === 'dir' ? 'var(--accent)' : 'var(--text-primary)'};">
                {entry.kind === 'dir' ? '📁 ' : '📄 '}{entry.path}
              </span>
              <span class="badge">{entry.tag}</span>
            </button>
          {/each}
        </div>

        <div class="box" style="margin-bottom:0; border-left:3px solid var(--good);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="font-family:var(--font-mono); font-size:14px;">{activePathEntry.path}</strong>
            <span class="badge badge-good">{activePathEntry.tag}</span>
          </div>
          <p style="margin:0 0 12px; color:var(--text-secondary); font-size:13px;">{activePathEntry.purpose}</p>
          <div style="padding:9px 10px; background:var(--good-bg); border:1px solid var(--good-border); border-radius:4px; margin-bottom:10px; font-size:12.5px;">
            <strong style="color:var(--good);">✓ Good Rule:</strong> {activePathEntry.goodRule}
          </div>
          <div style="padding:9px 10px; background:var(--bad-bg); border:1px solid var(--bad-border); border-radius:4px; font-size:12.5px;">
            <strong style="color:var(--bad);">✕ Avoid:</strong> {activePathEntry.avoid}
          </div>
        </div>
      </div>
    {:else}
      <svg viewBox="0 0 860 225" class="diagram-svg" role="img" aria-label="Anti-Pattern Split Include Src Directory Layout">
        <rect x="16" y="14" width="828" height="196" rx="7" fill="rgba(248,81,73,0.08)" stroke="#f85149" stroke-width="2" />
        <text x="34" y="38" fill="#f85149" font-size="12" font-family="monospace" font-weight="700">✕ LEGACY MAKE LAYOUT ANTI-PATTERN: SPLIT include/ + src/ + tests/ + ROOT BUILD</text>

        <rect x="34" y="56" width="230" height="132" rx="5" fill="#181c23" stroke="#f85149" />
        <text x="48" y="80" fill="#f85149" font-size="11.5" font-family="monospace">repo/</text>
        <text x="48" y="100" fill="#cbd5e1" font-size="11" font-family="monospace">├── BUILD.bazel (mega!)</text>
        <text x="48" y="118" fill="#cbd5e1" font-size="11" font-family="monospace">├── include/ (400 .h)</text>
        <text x="48" y="136" fill="#cbd5e1" font-size="11" font-family="monospace">├── src/ (400 .cc)</text>
        <text x="48" y="154" fill="#cbd5e1" font-size="11" font-family="monospace">└── tests/ (far away)</text>

        <rect x="290" y="56" width="535" height="132" rx="5" fill="#21262f" stroke="#454e5f" />
        <text x="308" y="82" fill="#f85149" font-size="12.5" font-weight="600">Why Split include/ + src/ Fights Bazel:</text>
        <text x="308" y="106" fill="#cbd5e1" font-size="12">1. Bazel packages map to directories — separating .h from .cc breaks 1-package encapsulation.</text>
        <text x="308" y="128" fill="#cbd5e1" font-size="12">2. Forces root-level mega-targets or ugly cross-package file exports (exports_files).</text>
        <text x="308" y="150" fill="#cbd5e1" font-size="12">3. Requires includes = ["include"] (-I flags) that weaken Bazel strict-header layering checks.</text>
        <text x="308" y="174" fill="#3fb950" font-size="12" font-weight="600">Fix: Colocate foo.h + foo.cc + foo_test.cc + BUILD.bazel inside ecu/foo/!</text>
      </svg>
    {/if}

  {:else}
    <svg viewBox="0 0 860 285" class="diagram-svg" role="img" aria-label="Bazel Internal Output Directory Tree">
      <!-- Outer output_user_root -->
      <g class="svg-clickable" onclick={() => (selectedOutNode = 'output_user_root')}>
        <rect x="16" y="14" width="560" height="256" rx="7" fill="rgba(76,154,255,0.06)" stroke={selectedOutNode === 'output_user_root' ? '#4c9aff' : '#334155'} stroke-width="2" stroke-dasharray="6 3" />
        <text x="30" y="34" fill="#4c9aff" font-size="11" font-family="monospace">output_user_root (~/.cache/bazel/_bazel_&lt;user&gt;/)</text>
      </g>

      <!-- output_base -->
      <g class="svg-clickable" onclick={() => (selectedOutNode = 'output_base')}>
        <rect x="32" y="48" width="528" height="140" rx="6" fill="#1b1f26" stroke={selectedOutNode === 'output_base' ? '#e3b341' : '#454e5f'} stroke-width="2" />
        <text x="46" y="68" fill="#e3b341" font-size="10.5" font-family="monospace">output_base/&lt;md5(workspace_path)&gt;/ (1 per Git checkout)</text>
      </g>

      <!-- Inside output_base -->
      <g class="svg-clickable" onclick={() => (selectedOutNode = 'execroot')}>
        <rect x="48" y="82" width="245" height="90" rx="5" fill="rgba(63,185,80,0.12)" stroke={selectedOutNode === 'execroot' ? '#3fb950' : '#2f6f3e'} stroke-width="2" />
        <text x="170" y="106" fill="#3fb950" font-size="12" font-weight="600" text-anchor="middle">execroot/_main/</text>
        <text x="170" y="126" fill="#cbd5e1" font-size="10.5" text-anchor="middle">Symlinked declared inputs</text>
        <text x="170" y="146" fill="#3fb950" font-size="10.5" font-family="monospace" text-anchor="middle">+ bazel-out/&lt;cfg&gt;/bin/</text>
      </g>

      <g class="svg-clickable" onclick={() => (selectedOutNode = 'external')}>
        <rect x="308" y="82" width="236" height="90" rx="5" fill="#21262f" stroke={selectedOutNode === 'external' ? '#4c9aff' : '#454e5f'} stroke-width="2" />
        <text x="426" y="106" fill="#e8ecf3" font-size="12" font-weight="600" text-anchor="middle">external/ · server/ · action_cache/</text>
        <text x="426" y="126" fill="#94a3b8" font-size="10.5" text-anchor="middle">Bzlmod repos + JVM PID/gRPC</text>
        <text x="426" y="146" fill="#94a3b8" font-size="10.5" text-anchor="middle">+ Local ActionKeyCacher DB</text>
      </g>

      <!-- Shared local caches -->
      <g class="svg-clickable" onclick={() => (selectedOutNode = 'shared_caches')}>
        <rect x="32" y="200" width="528" height="56" rx="6" fill="rgba(179,146,240,0.12)" stroke={selectedOutNode === 'shared_caches' ? '#b392f0' : '#584878'} stroke-width="2" />
        <text x="296" y="224" fill="#b392f0" font-size="12" font-weight="600" text-anchor="middle">Shared Caches (Survive bazel clean!): --disk_cache (AC+CAS) & --repository_cache</text>
        <text x="296" y="244" fill="#cbd5e1" font-size="10.5" text-anchor="middle">Shared across ALL branches and checkouts on your SSD</text>
      </g>

      <!-- Right side: Git Repo Symlinks -->
      <g class="svg-clickable" onclick={() => (selectedOutNode = 'symlinks')}>
        <rect x="605" y="48" width="238" height="140" rx="6" fill="#21262f" stroke={selectedOutNode === 'symlinks' ? '#e3b341' : '#454e5f'} stroke-width="2" />
        <text x="724" y="72" fill="#e3b341" font-size="11" font-family="monospace" text-anchor="middle">YOUR GIT WORKSPACE ROOT</text>
        <text x="724" y="100" fill="#e8ecf3" font-size="11.5" font-family="monospace" text-anchor="middle">bazel-bin ───────▶</text>
        <text x="724" y="122" fill="#e8ecf3" font-size="11.5" font-family="monospace" text-anchor="middle">bazel-out ───────▶</text>
        <text x="724" y="144" fill="#e8ecf3" font-size="11.5" font-family="monospace" text-anchor="middle">bazel-testlogs ──▶</text>
        <text x="724" y="170" fill="#f85149" font-size="10" text-anchor="middle">Add bazel-* to .gitignore!</text>
      </g>

      <line x1="605" y1="118" x2="560" y2="118" stroke="#e3b341" stroke-width="2" stroke-dasharray="4 3" />
    </svg>

    <div class="inspector-bar">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
        <strong>{activeOut.title}</strong>
        <code style="font-size:11.5px; color:var(--accent);">{activeOut.path}</code>
      </div>
      <ul class="bullet-list">
        {#each activeOut.bullets as b}<li>{b}</li>{/each}
      </ul>
    </div>
  {/if}
</div>
