<script lang="ts">
  import CodeBlockView from '#lib/components/CodeBlockView.svelte';

  type Tab = 'matrix' | 'ccache-in-bazel';
  let tab = $state<Tab>('matrix');
  let wiringMode = $state<'foreign_cc' | 'wrapper'>('foreign_cc');

  const matrixRows = [
    {
      tool: 'Bazel AC + CAS (Skyframe)',
      granularity: 'Every build Action (compile, link, codegen, pack, SIL test)',
      hashKey: 'Merkle Input Root + sorted Command proto (argv, strict env, platform)',
      cutoff: 'Yes — Skyframe Early Cutoff stops downstream actions if output SHA-256 is unchanged',
      hermetic: 'Strict OS sandbox (Linux namespaces / sandbox-exec)',
      remote: 'Native gRPC/HTTP + BwoB (--remote_download_toplevel)',
      bestFor: 'Polyglot SDV/ECU codebases, monorepos, deterministic CI & SIL testing'
    },
    {
      tool: 'Yocto sstate-cache + HashEquiv',
      granularity: 'BitBake Recipe Task (do_compile, do_install, do_package, do_rootfs)',
      hashKey: 'Task signature (sigdata: recipe metadata + input checksums) + HashEquiv unihash',
      cutoff: 'Yes — Hash Equivalence server maps identical outhash -> shared unihash to skip downstream recipes',
      hermetic: 'Per-recipe sysroot staging (recipe-sysroot) + pseudo fakeroot',
      remote: 'Shared HTTP/S3/NFS sstate mirror + PR/HashEquiv gRPC/TCP server',
      bestFor: 'Full Embedded Linux OS / BSP / kernel / rootfs image assembly'
    },
    {
      tool: 'ccache',
      granularity: 'Single C/C++/ObjC compiler invocation (.c/.cc -> .o only)',
      hashKey: 'Direct mode (source + included header hashes + flags) or preprocessed -E output',
      cutoff: 'No — cannot skip linking, packaging, codegen, or downstream tests',
      hermetic: 'None — trusts host filesystem & host compiler unless carefully configured',
      remote: 'Secondary Redis / HTTP / NFS storage (optional, weaker provenance)',
      bestFor: 'Legacy Make/CMake/Autotools C/C++ builds before migrating to Bazel'
    },
    {
      tool: 'sccache (Mozilla)',
      granularity: 'Single C/C++/Rust/CUDA compiler invocation (.o / .rlib only)',
      hashKey: 'Compiler binary hash + flags + preprocessed/header inputs',
      cutoff: 'No — compiler wrapper only; does not understand link/test DAG',
      hermetic: 'None (optional distributed icecream-style compilation)',
      remote: 'Native S3, GCS, Azure Blob, Redis, Memcached',
      bestFor: 'Rust/C++ CMake or Cargo repos needing quick remote compiler caching'
    },
    {
      tool: 'Nix / Bazel-like Content Store',
      granularity: 'Package / Derivation level (entire library or OS package)',
      hashKey: 'Input-addressed derivation hash (or content-addressed CA derivations)',
      cutoff: 'Experimental (CA derivations)',
      hermetic: 'Strict OS sandbox + read-only /nix/store',
      remote: 'HTTP/S3 binary cache substituters',
      bestFor: 'Reproducible developer environments & hermetic toolchain packaging'
    }
  ];

  const foreignCcCode = `# 1. .bazelrc — ONLY for the legacy foreign_cc migration phase
build:legacy-ccache --sandbox_writable_path=$HOME/.ccache
build:legacy-ccache --action_env=CCACHE_DIR=$HOME/.ccache
build:legacy-ccache --action_env=CCACHE_NOHASHDIR=1
build:legacy-ccache --action_env=CCACHE_SLOPPINESS=time_macros,file_macro

# 2. third_party/legacy_ecu_lib/BUILD.bazel
load("@rules_foreign_cc//foreign_cc:defs.bzl", "cmake")

cmake(
    name = "legacy_stack",
    lib_source = ":all_srcs",
    cache_entries = {
        "CMAKE_C_COMPILER_LAUNCHER": "ccache",
        "CMAKE_CXX_COMPILER_LAUNCHER": "ccache",
    },
    out_static_libs = ["liblegacy_stack.a"],
)`;

  const wrapperCode = `# 1. tools/ccache_wrapper.sh (chmod +x)
#!/usr/bin/env bash
set -euo pipefail
export CCACHE_NOHASHDIR=1
export CCACHE_BASEDIR="$(pwd)"
export CCACHE_SLOPPINESS="time_macros,file_macro,pch_defines"
exec /usr/bin/ccache /usr/bin/clang++ "$@"

# 2. .bazelrc (Required so Bazel sandbox lets ccache write to ~/.ccache)
build:with-ccache --sandbox_writable_path=$HOME/.ccache
build:with-ccache --action_env=CCACHE_DIR=$HOME/.ccache
build:with-ccache --repo_env=CC=tools/ccache_wrapper.sh

# ⚠️ WARNING: Never enable this on CI or RBE!
# Replace with Bazel --disk_cache + --remote_cache as soon as targets are granular.`;
</script>

<div class="diagram-stage">
  <div class="diagram-toolbar">
    <div style="display:flex; gap:6px; flex-wrap:wrap;">
      <button type="button" class="btn {tab === 'matrix' ? 'btn-primary' : ''}" onclick={() => (tab = 'matrix')}>
        1. Bazel vs. Yocto sstate vs. ccache vs. sccache
      </button>
      <button type="button" class="btn {tab === 'ccache-in-bazel' ? 'btn-warn' : ''}" onclick={() => (tab = 'ccache-in-bazel')}>
        2. Using ccache Inside Bazel (Verdict & Wiring)
      </button>
    </div>
    <span class="badge badge-accent">Embedded & Automotive Build Architecture</span>
  </div>

  {#if tab === 'matrix'}
    <div style="overflow-x:auto;">
      <table style="width:100%; border-collapse:collapse; font-size:12px; background:var(--bg-code); border:1px solid var(--border);">
        <thead>
          <tr style="background:var(--bg-surface); color:var(--text-muted); text-transform:uppercase; font-size:10.5px;">
            <th style="text-align:left; padding:8px; border-bottom:1px solid var(--border);">Cache System</th>
            <th style="text-align:left; padding:8px; border-bottom:1px solid var(--border);">Granularity</th>
            <th style="text-align:left; padding:8px; border-bottom:1px solid var(--border);">Hash Inputs</th>
            <th style="text-align:left; padding:8px; border-bottom:1px solid var(--border);">Early Cutoff / Equiv</th>
            <th style="text-align:left; padding:8px; border-bottom:1px solid var(--border);">Hermeticity</th>
            <th style="text-align:left; padding:8px; border-bottom:1px solid var(--border);">Automotive / SDV Fit</th>
          </tr>
        </thead>
        <tbody>
          {#each matrixRows as row}
            <tr style="border-bottom:1px solid var(--border);">
              <td style="padding:8px; font-weight:600; color:var(--accent);">{row.tool}</td>
              <td style="padding:8px; color:var(--text-primary);">{row.granularity}</td>
              <td style="padding:8px; color:var(--text-secondary);">{row.hashKey}</td>
              <td style="padding:8px; color:var(--good);">{row.cutoff}</td>
              <td style="padding:8px; color:var(--text-secondary);">{row.hermetic}</td>
              <td style="padding:8px; color:var(--text-secondary);">{row.bestFor}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="inspector-bar" style="margin-top:12px;">
      <strong>How Bazel & Yocto Coexist in Real SDV Programs:</strong>
      <div style="font-size:12.5px; color:var(--text-secondary); margin-top:4px;">
        Yocto (<code>sstate-cache</code> + HashEquiv) excels at assembling the base Linux BSP, kernel, and rootfs image.
        <strong>Bazel</strong> excels at building rapidly changing ADAS/IVI/ECU C++/Python/Go applications and running cached SIL tests—then exporting versioned binaries into a thin Yocto recipe (or OTA container) rather than forcing BitBake to rebuild application code!
      </div>
    </div>
  {:else}
    <div class="box" style="border-left:3px solid var(--warn);">
      <div class="box-title" style="color:var(--warn);">Principal Verdict: Can I Use ccache Inside Bazel?</div>
      <div style="font-size:13px; color:var(--text-primary);">
        <strong>Technically YES — Architecturally ALMOST ALWAYS NO.</strong>
        Bazel's native <code>--disk_cache</code> + <code>--remote_cache</code> already replaces <code>ccache</code> while also caching linking, ARXML/Simulink codegen, Python, and SIL tests inside strict sandboxes.
      </div>
    </div>

    <div class="two-col">
      <div class="box" style="border-color:var(--bad-border);">
        <div class="box-title" style="color:var(--bad);">Why ccache Usually Hurts Inside Bazel</div>
        <ul class="bullet-list">
          <li><strong>Breaks Hermeticity:</strong> Sandboxes block writes to <code>~/.ccache</code>; mounting <code>--sandbox_writable_path</code> exposes shared mutable state across actions.</li>
          <li><strong>Double-Hashing Tax:</strong> Bazel already SHA-256 hashes all inputs; <code>ccache</code> runs a second preprocessor/hash pass on every miss.</li>
          <li><strong>Zero Value on Bazel Hits:</strong> On a Bazel hit, the compiler never spawns, so <code>ccache</code> is bypassed completely.</li>
          <li><strong>Breaks RBE:</strong> Remote execution workers have no shared local <code>~/.ccache</code>.</li>
        </ul>
      </div>

      <div class="box" style="border-color:var(--good-border);">
        <div class="box-title" style="color:var(--good);">The 1 Valid Edge Case (Temporary Migration Bridge)</div>
        <ul class="bullet-list">
          <li><strong>Opaque <code>rules_foreign_cc</code> sub-builds:</strong> When wrapping a giant legacy CMake/Make module as a single Bazel action during Phase 1 migration, 1 file change misses the whole Bazel action — <code>ccache</code> rescues inner `.o` files locally until you split it into native `cc_library` targets.</li>
          <li>Always set <code>CCACHE_NOHASHDIR=1</code> because Bazel sandbox execution directories have randomized paths!</li>
        </ul>
      </div>
    </div>

    <div style="display:flex; gap:6px; margin-bottom:10px;">
      <button type="button" class="btn {wiringMode === 'foreign_cc' ? 'btn-good' : ''}" onclick={() => (wiringMode = 'foreign_cc')}>
        Wiring Option A: Inside rules_foreign_cc (Pragmatic Migration Bridge)
      </button>
      <button type="button" class="btn {wiringMode === 'wrapper' ? 'btn-warn' : ''}" onclick={() => (wiringMode = 'wrapper')}>
        Wiring Option B: Custom CC Wrapper (Prototyping Only)
      </button>
    </div>

    {#if wiringMode === 'foreign_cc'}
      <CodeBlockView variant="good" filename=".bazelrc + BUILD.bazel (rules_foreign_cc + ccache)" code={foreignCcCode} />
    {:else}
      <CodeBlockView variant="bad" filename="tools/ccache_wrapper.sh + .bazelrc (NOT for CI/RBE)" code={wrapperCode} />
    {/if}
  {/if}
</div>
