<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { activateOnKey } from '#lib/a11y';
  type SubView = 'languages' | 'repo-layout' | 'output-tree';
  type LayoutMode = 'good' | 'bad';

  let subView = $state<SubView>('languages');
  let selectedLang = $state<string>('java');
  let layoutMode = $state<LayoutMode>('good');
  let selectedPath = $state<string>('ivi/daemons/alert_daemon/');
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
    { path: 'ivi/hmi/popup_overlay/', indent: 0, kind: 'dir', tag: 'HMI Domain Pkg', purpose: 'Cohesive UI component with BUILD.bazel + popup_overlay.h/.cc + test + popup_overlay.service + ivi_pkg_layer.', goodRule: 'Isolate HMI screens from raw hardware CAN HAL via //ivi/ipc:event_bus.', avoid: 'Separating headers into a top-level include/ folder or importing HAL directly.' },
    { path: 'ivi/daemons/alert_daemon/', indent: 0, kind: 'dir', tag: 'Daemon Domain Pkg', purpose: 'Background process polling //ivi/hal:sensor_bridge (26 PSI warnings), unit-tested & exported as :alert_daemon_pkg.', goodRule: 'Keep each daemon & its systemd .service + unit test together in 1 tidy package.', avoid: 'Merging UI screens, background daemons, and HAL into a single root target.' },
    { path: 'ivi/image/', indent: 0, kind: 'dir', tag: 'Application packager', purpose: 'Collects the screen and service layers into ivi_system_bundle.tar; also contains the demo and archive inspector.', goodRule: 'Use bazel build for the archive and bazel run for its inspector. The inspector does not deploy to hardware.', avoid: 'Unsorted archive entries, volatile timestamps or physical deployment inside a build action.' }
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

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex gap-1.5 flex-wrap">
      <Button type="button" onclick={() => (subView = 'languages')} size="sm" variant={subView === 'languages' ? 'default' : 'outline'}>
        1. What Bazel Is Written In
      </Button>
      <Button type="button" onclick={() => (subView = 'repo-layout')} size="sm" variant={subView === 'repo-layout' ? 'default' : 'outline'}>
        2. Project Directory Structure (Good vs Bad)
      </Button>
      <Button type="button" onclick={() => (subView = 'output-tree')} size="sm" variant={subView === 'output-tree' ? 'default' : 'outline'}>
        3. Internal Output & Cache Tree
      </Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">Click any layer or directory to inspect</Badge>
  </div>

  {#if subView === 'languages'}
    <svg viewBox="0 0 860 305" class="block h-auto w-full select-none" role="img" aria-label="What Bazel Is Written In Stack">
      <!-- Row 1: Ecosystem (Go / Python) -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="GO & PYTHON · DEVELOPER & ENTERPRISE ECOSYSTEM" onclick={() => (selectedLang = 'go_py')} onkeydown={activateOnKey(() => (selectedLang = 'go_py'))}>
        <rect x="20" y="16" width="820" height="52" rx="6" fill="rgba(179,146,240,0.12)" stroke={selectedLang === 'go_py' ? '#b392f0' : '#4a3d66'} stroke-width="2" />
        <text x="38" y="38" fill="#b392f0" font-size="11" font-family="monospace" font-weight="700">GO & PYTHON · DEVELOPER & ENTERPRISE ECOSYSTEM</text>
        <text x="38" y="56" fill="#cbd5e1" font-size="11.5">Bazelisk (Go) · Buildifier & Buildozer (Go) · Gazelle (Go) · Parity / BEP / AI Tooling (Python/Go)</text>
      </g>

      <!-- Row 2: Starlark -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="STARLARK (PYTHON DIALECT) · RULESETS, MACROS & ASPECTS" onclick={() => (selectedLang = 'starlark')} onkeydown={activateOnKey(() => (selectedLang = 'starlark'))}>
        <rect x="20" y="80" width="820" height="54" rx="6" fill="rgba(227,179,65,0.12)" stroke={selectedLang === 'starlark' ? '#e3b341' : '#6e5722'} stroke-width="2" />
        <text x="38" y="103" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">STARLARK (PYTHON DIALECT) · RULESETS, MACROS & ASPECTS</text>
        <text x="38" y="121" fill="#cbd5e1" font-size="11.5">BUILD.bazel · MODULE.bazel · Externalized rules_cc / rules_python / rules_go · Zero I/O, Deterministic</text>
      </g>

      <!-- Row 3: Split C++ Client + Java JVM Daemon -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="C++ (~15%): CLI Launcher & Sandboxes" onclick={() => (selectedLang = 'cpp')} onkeydown={activateOnKey(() => (selectedLang = 'cpp'))}>
        <rect x="20" y="148" width="265" height="84" rx="6" fill="rgba(76,154,255,0.14)" stroke={selectedLang === 'cpp' ? '#4c9aff' : '#314f7a'} stroke-width="2.2" />
        <text x="38" y="172" fill="#4c9aff" font-size="11" font-family="monospace" font-weight="700">C++ (~15%)</text>
        <text x="38" y="193" fill="#fff" font-size="13" font-weight="600">CLI Launcher & Sandboxes</text>
        <text x="38" y="213" fill="#cbd5e1" font-size="10.5">blaze.cc · linux-sandbox · JNI</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="JAVA / JVM (~65% OF CORE ENGINE): Persistent Daemon" onclick={() => (selectedLang = 'java')} onkeydown={activateOnKey(() => (selectedLang = 'java'))}>
        <rect x="305" y="148" width="535" height="84" rx="6" fill="rgba(63,185,80,0.14)" stroke={selectedLang === 'java' ? '#3fb950' : '#2c6638'} stroke-width="2.2" />
        <text x="325" y="172" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">JAVA / JVM (~65% OF CORE ENGINE)</text>
        <text x="325" y="193" fill="#fff" font-size="13.5" font-weight="600">Persistent Daemon: Skyframe · Starlark VM · Bzlmod · Scheduler</text>
        <text x="325" y="213" fill="#cbd5e1" font-size="10.5">Holds DAG in RAM · Multithreaded analysis · REAPI v2 client · Query engines</text>
      </g>

      <!-- Row 4: Protobuf / gRPC Wire Foundation -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="PROTOBUF & gRPC · CANONICAL CONTRACTS" onclick={() => (selectedLang = 'proto')} onkeydown={activateOnKey(() => (selectedLang = 'proto'))}>
        <rect x="20" y="244" width="820" height="48" rx="6" fill="#21262f" stroke={selectedLang === 'proto' ? '#4c9aff' : '#454e5f'} stroke-width="2" />
        <text x="38" y="265" fill="#4c9aff" font-size="11" font-family="monospace" font-weight="700">PROTOBUF & gRPC · CANONICAL CONTRACTS</text>
        <text x="38" y="282" fill="#94a3b8" font-size="11">Client↔Server IPC · REAPI v2 (Action / Command / Directory SHA-256) · BEP Telemetry · Workers</text>
      </g>
    </svg>

    <div class="mt-3 rounded border border-l-[3px] border-border border-l-primary bg-card px-3.5 py-3">
      <div class="flex justify-between items-center gap-2 mb-1.5">
        <strong>{activeLang.title}</strong>
        <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">{activeLang.share} · {activeLang.paths}</Badge>
      </div>
      <div class="grid grid-cols-1 gap-3.5 lg:grid-cols-2 mb-0">
        <div>
          <div class="mb-2 font-mono text-[11px] uppercase tracking-wide text-[#3fb950]">Why This Language?</div>
          <ul class="m-0 list-disc pl-[18px] text-[13px] text-muted-foreground [&>li]:mb-[5px]">
            {#each activeLang.why as w}<li><GlossaryText text={w} /></li>{/each}
          </ul>
        </div>
        <div>
          <div class="mb-2 font-mono text-[11px] uppercase tracking-wide text-primary">What It Owns</div>
          <ul class="m-0 list-disc pl-[18px] text-[13px] text-muted-foreground [&>li]:mb-[5px]">
            {#each activeLang.owns as o}<li><GlossaryText text={o} /></li>{/each}
          </ul>
        </div>
      </div>
    </div>

  {:else if subView === 'repo-layout'}
    <div class="flex gap-2 mb-3">
      <Button type="button" onclick={() => (layoutMode = 'good')} size="sm" variant="outline" class={layoutMode === 'good' ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 hover:text-emerald-300 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25' : ''}>
        ✓ Scalable Bazel Layout (Domain-Colocated)
      </Button>
      <Button type="button" onclick={() => (layoutMode = 'bad')} size="sm" variant="outline" class={layoutMode === 'bad' ? 'border-red-500/50 bg-red-500/15 text-red-400 hover:bg-red-500/25 hover:text-red-300 dark:border-red-500/50 dark:bg-red-500/15 dark:hover:bg-red-500/25' : ''}>
        ✕ Legacy Make Layout Anti-Pattern (Why It Hurts)
      </Button>
    </div>

    {#if layoutMode === 'good'}
      <div class="grid grid-cols-1 gap-3.5 lg:grid-cols-2 mb-0">
        <div class="rounded-md border border-border px-3.5 py-3 text-card-foreground mb-0 bg-sidebar">
          <div class="mb-2 font-mono text-[11px] uppercase tracking-wide text-muted-foreground">Clickable Production Monorepo / SDV Tree</div>
          {#each goodTree as entry}
            <button
              type="button"
              class="mb-[3px] flex w-full cursor-pointer flex-row items-center justify-between gap-1 rounded border px-2 py-[5px] text-left hover:bg-card {selectedPath === entry.path ? 'border-input bg-muted' : 'border-transparent bg-transparent'}"
              onclick={() => (selectedPath = entry.path)}
            >
              <span class="font-mono text-[12px] {entry.kind === 'dir' ? 'text-primary' : 'text-foreground'}">
                {entry.kind === 'dir' ? '📁 ' : '📄 '}{entry.path}
              </span>
              <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-border text-muted-foreground">{entry.tag}</Badge>
            </button>
          {/each}
        </div>

        <div class="rounded-md border border-border bg-card px-3.5 py-3 text-card-foreground mb-0 border-l-[3px] border-l-[#3fb950]">
          <div class="flex justify-between items-center mb-2">
            <strong class="font-mono text-[14px]">{activePathEntry.path}</strong>
            <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-emerald-500/45 bg-emerald-500/15 text-emerald-400">{activePathEntry.tag}</Badge>
          </div>
          <p class="mt-0 mb-3 text-muted-foreground text-[13px]"><GlossaryText text={activePathEntry.purpose} /></p>
          <div class="py-[9px] px-2.5 bg-[rgba(63,185,80,0.12)] border border-[#3fb950]/45 rounded-[4px] mb-2.5 text-[12.5px]">
            <strong class="text-[#3fb950]">✓ Good Rule:</strong> <GlossaryText text={activePathEntry.goodRule} />
          </div>
          <div class="py-[9px] px-2.5 bg-[rgba(248,81,73,0.12)] border border-[#f85149]/45 rounded-[4px] text-[12.5px]">
            <strong class="text-[#f85149]">✕ Avoid:</strong> <GlossaryText text={activePathEntry.avoid} />
          </div>
        </div>
      </div>
    {:else}
      <svg viewBox="0 0 860 225" class="block h-auto w-full select-none" role="img" aria-label="Anti-Pattern Split Include Src Directory Layout">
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
        <text x="308" y="174" fill="#3fb950" font-size="12" font-weight="600">Fix: Colocate foo.h + foo.cc + foo_test.cc + BUILD.bazel inside ivi/daemons/foo/!</text>
      </svg>
    {/if}

  {:else}
    <svg viewBox="0 0 860 285" class="block h-auto w-full select-none" role="img" aria-label="Bazel Internal Output Directory Tree">
      <!-- Outer output_user_root -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="output_user_root (~/.cache/bazel/_bazel_&lt;user&gt;/)" onclick={() => (selectedOutNode = 'output_user_root')} onkeydown={activateOnKey(() => (selectedOutNode = 'output_user_root'))}>
        <rect x="16" y="14" width="560" height="256" rx="7" fill="rgba(76,154,255,0.06)" stroke={selectedOutNode === 'output_user_root' ? '#4c9aff' : '#334155'} stroke-width="2" stroke-dasharray="6 3" />
        <text x="30" y="34" fill="#4c9aff" font-size="11" font-family="monospace">output_user_root (~/.cache/bazel/_bazel_&lt;user&gt;/)</text>
      </g>

      <!-- output_base -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="output_base/&lt;md5(workspace_path)&gt;/ (1 per Git checkout)" onclick={() => (selectedOutNode = 'output_base')} onkeydown={activateOnKey(() => (selectedOutNode = 'output_base'))}>
        <rect x="32" y="48" width="528" height="140" rx="6" fill="#1b1f26" stroke={selectedOutNode === 'output_base' ? '#e3b341' : '#454e5f'} stroke-width="2" />
        <text x="46" y="68" fill="#e3b341" font-size="10.5" font-family="monospace">output_base/&lt;md5(workspace_path)&gt;/ (1 per Git checkout)</text>
      </g>

      <!-- Inside output_base -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="execroot/_main/" onclick={() => (selectedOutNode = 'execroot')} onkeydown={activateOnKey(() => (selectedOutNode = 'execroot'))}>
        <rect x="48" y="82" width="245" height="90" rx="5" fill="rgba(63,185,80,0.12)" stroke={selectedOutNode === 'execroot' ? '#3fb950' : '#2f6f3e'} stroke-width="2" />
        <text x="170" y="106" fill="#3fb950" font-size="12" font-weight="600" text-anchor="middle">execroot/_main/</text>
        <text x="170" y="126" fill="#cbd5e1" font-size="10.5" text-anchor="middle">Symlinked declared inputs</text>
        <text x="170" y="146" fill="#3fb950" font-size="10.5" font-family="monospace" text-anchor="middle">+ bazel-out/&lt;cfg&gt;/bin/</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="external/ · server/ · action_cache/" onclick={() => (selectedOutNode = 'external')} onkeydown={activateOnKey(() => (selectedOutNode = 'external'))}>
        <rect x="308" y="82" width="236" height="90" rx="5" fill="#21262f" stroke={selectedOutNode === 'external' ? '#4c9aff' : '#454e5f'} stroke-width="2" />
        <text x="426" y="106" fill="#e8ecf3" font-size="12" font-weight="600" text-anchor="middle">external/ · server/ · action_cache/</text>
        <text x="426" y="126" fill="#94a3b8" font-size="10.5" text-anchor="middle">Bzlmod repos + JVM PID/gRPC</text>
        <text x="426" y="146" fill="#94a3b8" font-size="10.5" text-anchor="middle">+ Local ActionKeyCacher DB</text>
      </g>

      <!-- Shared local caches -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Shared Caches (Survive bazel clean!): --disk_cache (AC+CAS) & --repository_cache" onclick={() => (selectedOutNode = 'shared_caches')} onkeydown={activateOnKey(() => (selectedOutNode = 'shared_caches'))}>
        <rect x="32" y="200" width="528" height="56" rx="6" fill="rgba(179,146,240,0.12)" stroke={selectedOutNode === 'shared_caches' ? '#b392f0' : '#584878'} stroke-width="2" />
        <text x="296" y="224" fill="#b392f0" font-size="12" font-weight="600" text-anchor="middle">Shared Caches (Survive bazel clean!): --disk_cache (AC+CAS) & --repository_cache</text>
        <text x="296" y="244" fill="#cbd5e1" font-size="10.5" text-anchor="middle">Shared across ALL branches and checkouts on your SSD</text>
      </g>

      <!-- Right side: Git Repo Symlinks -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="YOUR GIT WORKSPACE ROOT: bazel-bin, bazel-out, bazel-testlogs" onclick={() => (selectedOutNode = 'symlinks')} onkeydown={activateOnKey(() => (selectedOutNode = 'symlinks'))}>
        <rect x="605" y="48" width="238" height="140" rx="6" fill="#21262f" stroke={selectedOutNode === 'symlinks' ? '#e3b341' : '#454e5f'} stroke-width="2" />
        <text x="724" y="72" fill="#e3b341" font-size="11" font-family="monospace" text-anchor="middle">YOUR GIT WORKSPACE ROOT</text>
        <text x="724" y="100" fill="#e8ecf3" font-size="11.5" font-family="monospace" text-anchor="middle">bazel-bin ───────▶</text>
        <text x="724" y="122" fill="#e8ecf3" font-size="11.5" font-family="monospace" text-anchor="middle">bazel-out ───────▶</text>
        <text x="724" y="144" fill="#e8ecf3" font-size="11.5" font-family="monospace" text-anchor="middle">bazel-testlogs ──▶</text>
        <text x="724" y="170" fill="#f85149" font-size="10" text-anchor="middle">Add bazel-* to .gitignore!</text>
      </g>

      <line x1="605" y1="118" x2="560" y2="118" stroke="#e3b341" stroke-width="2" stroke-dasharray="4 3" />
    </svg>

    <div class="mt-3 rounded border border-l-[3px] border-border border-l-primary bg-card px-3.5 py-3">
      <div class="flex justify-between items-center gap-2 mb-1.5">
        <strong>{activeOut.title}</strong>
        <code class="text-[11.5px] text-primary">{activeOut.path}</code>
      </div>
      <ul class="m-0 list-disc pl-[18px] text-[13px] text-muted-foreground [&>li]:mb-[5px]">
        {#each activeOut.bullets as b}<li><GlossaryText text={b} /></li>{/each}
      </ul>
    </div>
  {/if}
</div>
