import type { PatternEntry } from '#lib/types/bazel';

export const PATTERNS: PatternEntry[] = [
  {
    id: 'granular-packages-vs-monolithic-build',
    title: 'Granular Packages vs. Monolithic Mega-BUILD',
    category: 'structure',
    roles: ['developer'],
    severity: 'critical',
    diagramKind: 'monolithic-vs-granular',
    oneLiner: '1 cohesive library per directory unlocks Skyframe pruning, parallel builds, and high remote cache hit rates.',
    antiPattern: {
      title: 'Single Root Mega-Target',
      filename: 'ecu/BUILD.bazel (BAD)',
      code: `cc_library(
    name = "all_ecu",
    srcs = glob(["**/*.cc"]),
    hdrs = glob(["**/*.h"]),
)`,
      redFlags: [
        '1-line edit forces full relink & retest of the entire ECU',
        'Zero encapsulation — every file sees every internal header',
        'Remote cache hit ratio collapses on active branches'
      ]
    },
    goodPattern: {
      title: 'Fine-Grained Cohesive Packages',
      filename: 'ecu/control/BUILD.bazel (GOOD)',
      code: `cc_library(
    name = "pid",
    srcs = ["pid.cc"],
    hdrs = ["pid.h"],
    deps = ["//ecu/math:fixed_point"],
)`,
      wins: [
        'Skyframe rebuilds & retests only the exact impacted subgraph',
        'Maximum parallel compilation across CPU cores / RBE',
        'Clean API contracts enforced via hdrs vs srcs'
      ]
    },
    auditCmd: `bazel query 'attr("srcs", ".*,.*,.*,.*,.*,.*,.*,.*,", //...)'`
  },
  {
    id: 'split-include-vs-colocated-packages',
    title: 'Domain-Colocated Packages vs. Split include/ + src/ Layout',
    category: 'structure',
    roles: ['developer'],
    severity: 'high',
    diagramKind: 'split-include-vs-colocated',
    oneLiner: 'Colocate foo.h, foo.cc, foo_test.cc, and BUILD.bazel inside ecu/foo/ instead of splitting headers into a top-level include/ folder.',
    antiPattern: {
      title: 'Legacy Make Split include/ + src/ + tests/',
      filename: 'repo/ (BAD)',
      code: `repo/
├── BUILD.bazel          # Root mega-file or awkward exports_files
├── include/pid.h        # Separated from implementation
├── src/pid.cc           # Needs includes = ["include"] (-I flags)
└── tests/pid_test.cc`,
      redFlags: [
        'Weakens Bazel strict header layering by adding broad -I include paths',
        'Forces awkward cross-package file exports or monolithic root BUILD files'
      ]
    },
    goodPattern: {
      title: 'Colocated Feature / Domain Packages',
      filename: 'repo/ecu/control/ (GOOD)',
      code: `ecu/control/
├── BUILD.bazel          # 1 cohesive cc_library + cc_test
├── pid.h                # Public API in hdrs = [...]
├── pid.cc               # Private impl in srcs = [...]
└── pid_test.cc          # Unit test right next to code`,
      wins: [
        'Clean #include "ecu/control/pid.h" paths with zero -I flag hacks',
        'Strict hdrs vs srcs encapsulation & effortless CODEOWNERS ownership'
      ]
    },
    auditCmd: `bazel query 'attr(includes, ".+", //...)' # Find targets relying on broad -I include hacks`
  },
  {
    id: 'strict-visibility-vs-public-everywhere',
    title: 'Private-by-Default Visibility vs. //visibility:public',
    category: 'structure',
    roles: ['developer'],
    severity: 'high',
    diagramKind: 'public-vs-visibility',
    oneLiner: 'Use package_group visibility as a compile-time architectural firewall enforcing DDD bounded contexts.',
    antiPattern: {
      title: 'Public Everything',
      filename: 'ecu/hal/BUILD.bazel (BAD)',
      code: `package(default_visibility = ["//visibility:public"])
cc_library(name = "raw_reg_hack", ...)`,
      redFlags: [
        'App teams bypass HAL API and reach straight into registers',
        'Cannot refactor internals without breaking 40 unknown callers'
      ]
    },
    goodPattern: {
      title: 'Private Default + Scoped Package Group',
      filename: 'ecu/hal/BUILD.bazel (GOOD)',
      code: `package(default_visibility = ["//visibility:private"])
package_group(name = "hal_users", packages = ["//ecu/control/..."])
cc_library(name = "hal_api", visibility = [":hal_users"], deps = [":raw_reg_impl"])`,
      wins: [
        'Architectural boundary violations fail fast at PR build time',
        'Lock legacy targets so zero new consumers can depend on them'
      ]
    },
    auditCmd: `bazel query 'attr(visibility, "//visibility:public", //ecu/...)'`
  },
  {
    id: 'hermetic-toolchains-vs-host-path',
    title: 'Pinned Hermetic Toolchains vs. Host /usr/bin Compilers',
    category: 'caching',
    roles: ['lead'],
    severity: 'critical',
    diagramKind: 'host-vs-hermetic',
    oneLiner: 'Pin every compiler & sysroot by SHA-256 in Bzlmod and enable strict action env to kill "works on my machine".',
    antiPattern: {
      title: 'Leaking Host PATH & Local Compilers',
      filename: '.bazelrc (BAD)',
      code: `build --action_env=PATH
build --action_env=CC=/usr/bin/gcc`,
      redFlags: [
        '0% cache sharing between Ubuntu CI and dev laptops',
        'Silent compiler version drift breaks safety audit trail'
      ]
    },
    goodPattern: {
      title: 'Strict Env + SHA-256 Pinned Bzlmod Toolchain',
      filename: '.bazelrc + MODULE.bazel (GOOD)',
      code: `# .bazelrc
common --incompatible_strict_action_env

# MODULE.bazel
arm.download(name = "arm_13_2", sha256 = "7a1d9b4f...")
register_toolchains("@arm_13_2//:all")`,
      wins: [
        'Byte-identical compiler across every laptop and CI worker',
        'Reproduce any historical safety release years later'
      ]
    },
    auditCmd: `bazel aquery '//ecu:firmware' | grep -E '(PATH=|/usr/bin/)'`
  },
  {
    id: 'readonly-dev-remote-cache-vs-shared-write',
    title: 'Combined Cache (Dev Read-Only Remote) vs. Everyone Writing',
    category: 'caching',
    roles: ['lead'],
    severity: 'high',
    diagramKind: 'shared-write-vs-combined',
    oneLiner: 'Give devs R/W local --disk_cache + Read-Only --remote_cache + BwoB; keep CI as the sole trusted remote writer.',
    antiPattern: {
      title: 'All Workstations Uploading to Shared Cache',
      filename: '.bazelrc (BAD)',
      code: `build --remote_cache=grpcs://cache.corp
# Default allows every dev laptop to upload WIP blobs!`,
      redFlags: [
        'Unreviewed WIP builds evict valid main-branch CI cache',
        'VPN uplink stalls + security cache-poisoning exposure'
      ]
    },
    goodPattern: {
      title: 'Tiered Local Disk + Read-Only Remote + BwoB',
      filename: '.bazelrc (GOOD)',
      code: `build --disk_cache=~/.cache/bazel-disk --disk_cache_gc_max_size=20G
build --remote_cache=grpcs://cache.corp --remote_download_toplevel
build --remote_upload_local_results=false
build:ci --remote_upload_local_results=true`,
      wins: [
        'Zero cache poisoning from developer machines',
        'Instant branch switching via SSD disk cache + minimal VPN traffic'
      ]
    },
    auditCmd: `Verify remote cache proxy ACLs grant write tokens strictly to CI OIDC identities.`
  },
  {
    id: 'ccache-inside-bazel-vs-native-cache',
    title: 'Native Bazel Combined Cache vs. Wrapping Compilers with ccache',
    category: 'caching',
    roles: ['lead'],
    severity: 'high',
    diagramKind: 'ccache-vs-bazel-cache',
    oneLiner: 'Use Bazel --disk_cache + --remote_cache instead of ccache; reserve ccache strictly for opaque legacy rules_foreign_cc sub-builds.',
    antiPattern: {
      title: 'Running ccache Inside Regular Bazel cc_library Actions',
      filename: '.bazelrc (BAD)',
      code: `build --sandbox_writable_path=$HOME/.ccache
build --repo_env=CC=tools/ccache_wrapper.sh
# Weakens sandbox, double-hashes on misses, zero help for link/tests!`,
      redFlags: [
        'Punches a writable hole through Bazel sandboxes (~/.ccache)',
        'Double-hashing tax on misses; never invoked on Bazel hits; useless on RBE'
      ]
    },
    goodPattern: {
      title: 'Granular cc_library + Native --disk_cache & --remote_cache',
      filename: '.bazelrc (GOOD)',
      code: `build --disk_cache=~/.cache/bazel-disk --disk_cache_gc_max_size=20G
build --remote_cache=grpcs://bazel-cache.corp --remote_download_toplevel
# Exception: only allow ccache inside legacy rules_foreign_cc migration targets!`,
      wins: [
        'Caches compile, link, ARXML codegen, Python, and SIL tests hermetically',
        '100% sandboxed and works identically across laptops, CI, and RBE'
      ]
    },
    auditCmd: `grep -rn 'ccache' .bazelrc toolchains/ # Allow only in legacy rules_foreign_cc targets`
  },
  {
    id: 'reproducible-stamping-vs-volatile-macros',
    title: 'Isolated linkstamp vs. __DATE__ / Volatile Timestamps',
    category: 'caching',
    roles: ['lead'],
    severity: 'high',
    diagramKind: 'timestamps-vs-linkstamp',
    oneLiner: 'Ban __DATE__/__TIME__ from compiled .o files; isolate git/build metadata strictly into a release-only linkstamp.',
    antiPattern: {
      title: 'Timestamps Baked Into Shared Headers',
      filename: 'common/version.h (BAD)',
      code: `#define BUILD_TIME __DATE__ " " __TIME__  // Busts 100% of cache every second!`,
      redFlags: [
        'Rebuilding the exact same commit 1 minute later misses 100% of cache',
        'Make-vs-Bazel binary parity fails on every run'
      ]
    },
    goodPattern: {
      title: 'Normalized Compile + Isolated linkstamp (--stamp on Release)',
      filename: '.bazelrc + BUILD.bazel (GOOD)',
      code: `# .bazelrc
build --copt=-ffile-prefix-map=.=. --copt=-Werror=date-time
# BUILD.bazel
cc_library(name = "build_info", linkstamp = "stamp.cc")`,
      wins: [
        '95%+ object-file cache reuse across commits & engineers',
        'Release binaries still carry audited commit SHA via --stamp'
      ]
    },
    auditCmd: `bazel build --copt=-Werror=date-time //...`
  },
  {
    id: 'depset-vs-list-concat',
    title: 'O(1) depset DAGs vs. O(N²) List Flattening in Starlark',
    category: 'starlark',
    roles: ['developer', 'lead'],
    severity: 'critical',
    diagramKind: 'list-on2-vs-depset',
    oneLiner: 'Merge transitive headers/flags in O(1) using depset and flatten once lazily inside ctx.actions.args().',
    antiPattern: {
      title: 'Eager .to_list() Inside Rule Impl',
      filename: 'rules/bad.bzl (BAD)',
      code: `for d in ctx.attr.deps:
    files += d[MyInfo].files.to_list()  # O(N^2) RAM explosion!`,
      redFlags: [
        'Bazel JVM server OOMs during Analysis on large repos',
        'Multi-minute Analysis stalls even on 0-compile builds'
      ]
    },
    goodPattern: {
      title: 'Lazy depset + ctx.actions.args()',
      filename: 'rules/good.bzl (GOOD)',
      code: `all_files = depset(direct = ctx.files.srcs, transitive = [d[MyInfo].files for d in ctx.attr.deps])
args = ctx.actions.args()
args.use_param_file("@%s")
args.add_all(all_files)  # Flattened once during execution!`,
      wins: [
        'O(1) memory per target during Analysis',
        'Param files prevent OS ARG_MAX command-line crashes'
      ]
    },
    auditCmd: `bazel build --profile=profile.gz --starlark_cpu_profile=starlark.pprof //...`
  },
  {
    id: 'typed-rules-vs-genrule-bash-spaghetti',
    title: 'Typed Starlark Rules + TreeArtifacts vs. genrule Bash',
    category: 'starlark',
    roles: ['developer', 'lead'],
    severity: 'high',
    diagramKind: 'genrule-vs-starlark',
    oneLiner: 'Wrap ARXML/Simulink codegen in a single hermetic Starlark rule using declare_directory instead of copy-pasted bash genrules.',
    antiPattern: {
      title: 'Host-Dependent Bash genrule',
      filename: 'ecu/BUILD.bazel (BAD)',
      code: `genrule(
    name = "gen_arxml",
    cmd = "python3 /opt/vendor/gen.py $(SRCS) && sed -i 's/A/B/g' $(@D)/out.c",
)`,
      redFlags: [
        'Breaks across macOS/Linux (GNU vs BSD sed) & unpinned host Python',
        'Cannot export typed Providers or handle dynamic output file counts'
      ]
    },
    goodPattern: {
      title: 'Hermetic Rule + Pinned Tool + declare_directory',
      filename: 'rules/arxml.bzl (GOOD)',
      code: `out_dir = ctx.actions.declare_directory(ctx.label.name + "_gen")
ctx.actions.run(
    inputs = ctx.files.srcs,
    outputs = [out_dir],
    executable = ctx.executable._gen,  # cfg = "exec" hermetic tool
)`,
      wins: [
        'Zero bash dependency; portable across Linux/macOS/RBE',
        'TreeArtifact cleanly encapsulates dynamic codegen outputs'
      ]
    },
    auditCmd: `bazel query 'kind("genrule", //...)'`
  },
  {
    id: 'platforms-transitions-vs-flag-soup',
    title: 'Declarative Platforms & Transitions vs. --cpu Flag Soup',
    category: 'platforms',
    roles: ['architect'],
    severity: 'high',
    diagramKind: 'flag-soup-vs-platforms',
    oneLiner: 'Model ECU variants via platform() constraints so Bazel splits host tools (cfg="exec") from target firmware automatically.',
    antiPattern: {
      title: 'Imperative CLI Flag Soup',
      filename: 'ci.sh (BAD)',
      code: `bazel build //ecu:fw --cpu=arm --crosstool_top=//old:arm --define=VAR=V2 --copt=-DCANFD`,
      redFlags: [
        '--copt leaks into host codegen tools and breaks cross-compilation',
        'Cannot build multi-ECU bundles in one invocation without thrashing cache'
      ]
    },
    goodPattern: {
      title: 'Clean Platform Target + Automatic Toolchain Resolution',
      filename: 'platforms/BUILD.bazel (GOOD)',
      code: `# CLI: bazel build //ecu:fw --platforms=//platforms:ecu_adas_r52
platform(
    name = "ecu_adas_r52",
    constraint_values = ["@platforms//os:none", "@platforms//cpu:armv7e-m", ":adas_v2"],
)`,
      wins: [
        'Clean separation of Execution (host) vs Target (ECU) platforms',
        '1:N split transitions build multi-variant release bundles in one graph'
      ]
    },
    auditCmd: `grep -rnE '(--crosstool_top|--define=)' .bazelrc ci/`
  },
  {
    id: 'sandbox-license-servers-vs-disabling-sandbox',
    title: 'Scoped License Pool vs. Globally Disabling Sandboxing',
    category: 'platforms',
    roles: ['architect'],
    severity: 'critical',
    diagramKind: 'no-sandbox-vs-license-pool',
    oneLiner: 'Never trade away monorepo hermeticity for a FlexLM license check; scope network/pool access strictly to the compiler action.',
    antiPattern: {
      title: 'Global Sandbox Surrender',
      filename: '.bazelrc (BAD)',
      code: `build --spawn_strategy=local
build --sandbox_default_allow_network=true`,
      redFlags: [
        'Undeclared headers silently pass locally and break CI',
        'Concurrent actions corrupt shared workspace directories'
      ]
    },
    goodPattern: {
      title: 'Filesystem Sandbox ON + Scoped Licensed RBE Pool',
      filename: 'toolchains/ghs/config.bzl (GOOD)',
      code: `execution_requirements = {
    "requires-network": "1",     # Only this compiler talks to FlexLM proxy
    "pool": "ghs_licensed_rbe",  # Dedicated RBE workers with local license proxy
}`,
      wins: [
        'Strict filesystem sandboxing catches every undeclared header',
        'License proxy prevents FlexLM seat exhaustion during CI spikes'
      ]
    },
    auditCmd: `grep -rn 'spawn_strategy=local' .bazelrc`
  },
  {
    id: 'sil-in-bazel-hil-decoupled',
    title: 'SIL in bazel test + Decoupled Signed HIL Bundles',
    category: 'testing-ci',
    roles: ['lead'],
    severity: 'high',
    diagramKind: 'hil-in-bazel-vs-bundle',
    oneLiner: 'Keep deterministic Unit/SIL tests cached inside Bazel; emit immutable HIL test bundles for your hardware lab scheduler.',
    antiPattern: {
      title: 'Flashing Physical ECU Benches Inside bazel test',
      filename: 'ecu/hil/BUILD.bazel (BAD)',
      code: `py_test(name = "flash_bench_4", tags = ["local", "exclusive", "no-cache"])`,
      redFlags: [
        'CI jobs fight over physical benches; devs cannot run bazel test //...',
        'Blocks RBE workers and produces non-hermetic flakes'
      ]
    },
    goodPattern: {
      title: 'Hermetic SIL + Provenance-Backed HIL Bundle',
      filename: 'ecu/hil/BUILD.bazel (GOOD)',
      code: `cc_test(name = "pid_sil_test", deps = ["//ecu/control:pid"])
hil_test_bundle(name = "ecu_hil_pkg", firmware = "//ecu:fw.hex", calib = "//ecu:fw.a2l")`,
      wins: [
        'bazel test //... stays fast, cached, and runnable anywhere',
        'HIL orchestrator queues scarce hardware & reports results back to BES'
      ]
    },
    auditCmd: `bazel query 'attr(tags, "exclusive|local", kind(".*_test", //...))'`
  },
  {
    id: 'hard-retirement-vs-eternal-dual-build',
    title: 'Time-Boxed Shadow Parity + Retirement vs. Eternal Dual-Build',
    category: 'migration-ai',
    roles: ['lead', 'architect'],
    severity: 'critical',
    diagramKind: 'dual-build-vs-retirement',
    oneLiner: 'Run Make + Bazel side-by-side ONLY for a 2–4 week parity gate, then flip authority and delete legacy Makefiles.',
    antiPattern: {
      title: 'Indefinite Optional Dual-Build',
      filename: 'migration.md (BAD)',
      code: `- Make stays the release authority "for now"
- Bazel is optional; no retirement date set`,
      redFlags: [
        'BUILD files drift out of sync with Makefiles every sprint',
        'Platform team drowns maintaining a second build nobody ships'
      ]
    },
    goodPattern: {
      title: 'Shadow Parity -> Cutover -> Delete Makefiles',
      filename: 'migration.md (GOOD)',
      code: `1. Shadow CI (2-4 wks): Normalized ELF (.text/.rodata) + SIL parity
2. Authority Cutover: Bazel becomes sole release build
3. Hard Delete: Remove Makefiles within 1 sprint (Git keeps history)`,
      wins: [
        'Eliminates dual-maintenance tax permanently',
        'Automated parity evidence wins safety & developer trust'
      ]
    },
    auditCmd: `Track migration state in BES/dashboard; escalate any repo >30 days in dual-build.`
  },
  {
    id: 'ai-deterministic-gates-vs-blind-llm-prs',
    title: 'AST + Bazel Oracle Gated AI vs. Blind LLM PRs',
    category: 'migration-ai',
    roles: ['lead', 'architect'],
    severity: 'high',
    diagramKind: 'blind-llm-vs-oracle',
    oneLiner: 'Treat coding agents as untrusted proposal engines constrained by AST grounding and Bazel’s strict build/parity oracle.',
    antiPattern: {
      title: 'Prompt-Only LLM Opening Unverified PRs',
      filename: 'bad_agent.py (BAD)',
      code: `build_txt = llm.ask("Convert Makefile to Bazel: " + raw_makefile)
open_pr("BUILD.bazel", build_txt)  # Hallucinated labels & flags hit humans!`,
      redFlags: [
        'Senior engineers waste hours fixing hallucinated targets',
        'Zero measurable quality metrics; teams reject AI tooling'
      ]
    },
    goodPattern: {
      title: 'AST Facts -> Agent -> Closed-Loop Bazel Verification Oracle',
      filename: 'gated_agent.py (GOOD)',
      code: `facts = extract_compile_db(repo)          # Deterministic ground truth
proposal = agent.draft(facts, MACRO_SPEC) # Uses golden Symbolic Macros
verify_or_retry(["buildifier --check", "bazel build", "bazel test", "verify_elf_parity.py"])`,
      wins: [
        'Bazel’s strict DAG + sandbox rejects 100% of hallucinated deps automatically',
        'Tracks completion rate, acceptance rate, hallucinations & time saved'
      ]
    },
    auditCmd: `Log first-pass CI pass rate & human edit diff ratio on every AI migration batch.`
  }
];
