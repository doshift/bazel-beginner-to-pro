<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';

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

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex gap-1.5 flex-wrap">
      <Button type="button" onclick={() => (tab = 'matrix')} size="sm" variant={tab === 'matrix' ? 'default' : 'outline'}>
        1. Bazel vs. Yocto sstate vs. ccache vs. sccache
      </Button>
      <Button type="button" onclick={() => (tab = 'ccache-in-bazel')} size="sm" variant="outline" class={tab === 'ccache-in-bazel' ? 'border-amber-500/50 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 hover:text-amber-300 dark:border-amber-500/50 dark:bg-amber-500/15 dark:hover:bg-amber-500/25' : ''}>
        2. Using ccache Inside Bazel (Verdict & Wiring)
      </Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">Embedded & Automotive Build Architecture</Badge>
  </div>

  {#if tab === 'matrix'}
    <div class="overflow-x-auto">
      <table class="w-full border-collapse text-[12px] bg-background border border-border">
        <thead>
          <tr class="bg-card text-muted-foreground uppercase text-[10.5px]">
            <th class="text-left p-2 border-b border-b-border">Cache System</th>
            <th class="text-left p-2 border-b border-b-border">Granularity</th>
            <th class="text-left p-2 border-b border-b-border">Hash Inputs</th>
            <th class="text-left p-2 border-b border-b-border">Early Cutoff / Equiv</th>
            <th class="text-left p-2 border-b border-b-border">Hermeticity</th>
            <th class="text-left p-2 border-b border-b-border">Automotive / SDV Fit</th>
          </tr>
        </thead>
        <tbody>
          {#each matrixRows as row}
            <tr class="border-b border-b-border">
              <td class="p-2 font-semibold text-primary">{row.tool}</td>
              <td class="p-2 text-foreground"><GlossaryText text={row.granularity} /></td>
              <td class="p-2 text-muted-foreground"><GlossaryText text={row.hashKey} /></td>
              <td class="p-2 text-[#3fb950]"><GlossaryText text={row.cutoff} /></td>
              <td class="p-2 text-muted-foreground"><GlossaryText text={row.hermetic} /></td>
              <td class="p-2 text-muted-foreground"><GlossaryText text={row.bestFor} /></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="rounded border border-l-[3px] border-border border-l-primary bg-card px-3.5 py-3 mt-3">
      <strong>How Bazel & Yocto Coexist in Real SDV Programs:</strong>
      <div class="text-[12.5px] text-muted-foreground mt-1">
        <GlossaryText text="Yocto (sstate-cache + HashEquiv) excels at assembling the base Linux BSP, kernel, and rootfs image. Bazel excels at building rapidly changing ADAS/IVI/ECU C++/Python/Go applications and running cached SIL tests—then exporting versioned binaries into a thin Yocto recipe (or OTA container) rather than forcing BitBake to rebuild application code!" />
      </div>
    </div>
  {:else}
    <div class="mb-3.5 rounded-md border border-border bg-card px-3.5 py-3 text-card-foreground border-l-[3px] border-l-[#e3b341]">
      <div class="mb-2 font-mono text-[11px] uppercase tracking-wide text-[#e3b341]">Principal Verdict: Can I Use ccache Inside Bazel?</div>
      <div class="text-[13px] text-foreground">
        <strong>Technically YES — Architecturally ALMOST ALWAYS NO.</strong>
        <GlossaryText text="Bazel's native --disk_cache + --remote_cache already replaces ccache while also caching linking, ARXML/Simulink codegen, Python, and SIL tests inside strict sandboxes." />
      </div>
    </div>

    <div class="mb-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
      <div class="mb-3.5 rounded-md border bg-card px-3.5 py-3 text-card-foreground border-[#f85149]/45">
        <div class="mb-2 font-mono text-[11px] uppercase tracking-wide text-[#f85149]">Why ccache Usually Hurts Inside Bazel</div>
        <ul class="m-0 list-disc pl-[18px] text-[13px] text-muted-foreground [&>li]:mb-[5px]">
          <li><strong>Breaks <GlossaryText text="Hermeticity" />:</strong> <GlossaryText text="Sandboxes block writes to ~/.ccache; mounting --sandbox_writable_path exposes shared mutable state across actions." /></li>
          <li><strong>Double-Hashing Tax:</strong> Bazel already SHA-256 hashes all inputs; <GlossaryText text="ccache" /> runs a second preprocessor/hash pass on every miss.</li>
          <li><strong>Zero Value on Bazel Hits:</strong> On a Bazel hit, the compiler never spawns, so ccache is bypassed completely.</li>
          <li><strong>Breaks <GlossaryText text="RBE" />:</strong> Remote execution workers have no shared local <code>~/.ccache</code>.</li>
        </ul>
      </div>

      <div class="mb-3.5 rounded-md border bg-card px-3.5 py-3 text-card-foreground border-[#3fb950]/45">
        <div class="mb-2 font-mono text-[11px] uppercase tracking-wide text-[#3fb950]">The 1 Valid Edge Case (Temporary Migration Bridge)</div>
        <ul class="m-0 list-disc pl-[18px] text-[13px] text-muted-foreground [&>li]:mb-[5px]">
          <li><GlossaryText text="Opaque rules_foreign_cc sub-builds: When wrapping a giant legacy CMake/Make module as a single Bazel action during Phase 1 migration, 1 file change misses the whole Bazel action — ccache rescues inner .o files locally until you split it into native cc_library targets." /></li>
          <li>Always set <code>CCACHE_NOHASHDIR=1</code> because Bazel <GlossaryText text="sandbox" /> execution directories have randomized paths!</li>
        </ul>
      </div>
    </div>

    <div class="flex gap-1.5 mb-2.5">
      <Button type="button" onclick={() => (wiringMode = 'foreign_cc')} size="sm" variant="outline" class={wiringMode === 'foreign_cc' ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 hover:text-emerald-300 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25' : ''}>
        Wiring Option A: Inside rules_foreign_cc (Pragmatic Migration Bridge)
      </Button>
      <Button type="button" onclick={() => (wiringMode = 'wrapper')} size="sm" variant="outline" class={wiringMode === 'wrapper' ? 'border-amber-500/50 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 hover:text-amber-300 dark:border-amber-500/50 dark:bg-amber-500/15 dark:hover:bg-amber-500/25' : ''}>
        Wiring Option B: Custom CC Wrapper (Prototyping Only)
      </Button>
    </div>

    {#if wiringMode === 'foreign_cc'}
      <CodeBlock variant="good" filename=".bazelrc + BUILD.bazel (rules_foreign_cc + ccache)" code={foreignCcCode} />
    {:else}
      <CodeBlock variant="bad" filename="tools/ccache_wrapper.sh + .bazelrc (NOT for CI/RBE)" code={wrapperCode} />
    {/if}
  {/if}
</div>
