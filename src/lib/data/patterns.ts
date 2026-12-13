import type { PatternEntry } from '#lib/types/bazel';

export const LICENSED_WORKER_PLATFORM = `platform(
    name = "licensed_worker",
    constraint_values = [":has_ghs_license"],
    exec_properties = {"pool": "ghs_licensed_rbe"},
)`;

export const PATTERNS: PatternEntry[] = [
  {
    id: 'granular-packages-vs-monolithic-build',
    title: 'Granular IVI Component Packages vs. Monolithic Mega-BUILD',
    category: 'structure',
    roles: ['developer'],
    severity: 'critical',
    diagramKind: 'monolithic-vs-granular',
    oneLiner: 'Changing the alert service should not change an unrelated screen’s compile inputs. Model the libraries as separate targets instead of giving every consumer the same giant dependency.',
    practice: {
      prompt: 'Write the deps assignment linking alert_daemon to the sensor HAL.',
      answer: 'deps = ["//ivi/hal:sensor_bridge"]',
      explanation: 'A direct dependency makes the relationship visible. A single giant library gives consumers unnecessary link inputs; it does not mean every C++ source recompiles on every edit.'
    },
    antiPattern: {
      title: 'Single Root Mega-Target',
      filename: 'ivi/BUILD.bazel (hypothetical single package)',
      code: `cc_library(
    name = "all_ivi",
    srcs = glob(["**/*.cc"]),
    hdrs = glob(["**/*.h"]),
)`,
      redFlags: [
        'A changed object in the shared library can create unnecessary downstream link work',
        'Zero encapsulation — HMI code can accidentally include raw hardware registers',
        'Cannot measure clean dependency graph boundaries or incremental cache hits'
      ]
    },
    goodPattern: {
      title: 'Fine-Grained Cohesive Packages',
      filename: 'ivi/daemons/alert_daemon/BUILD.bazel (excerpt)',
      code: `ivi_component(
    name = "alert_daemon",
    srcs = ["alert_daemon.cc"],
    hdrs = ["alert_daemon.h"],
    deps = ["//ivi/hal:sensor_bridge"],
    # Other attributes omitted here.
)`,
      wins: [
        'An edit confined to the alert implementation does not change the independent screen libraries’ compile inputs',
        'Each HMI & daemon compiles, unit-tests, and exports its own layer independently'
      ]
    },
    auditCmd: `bazel query 'attr("srcs", ".*,.*,.*,.*,.*,.*,.*,.*,", //...)'`
  },
  {
    id: 'split-include-vs-colocated-packages',
    title: 'Domain-Colocated IVI Packages vs. Split include/ + src/ Layout',
    category: 'structure',
    roles: ['developer'],
    severity: 'high',
    diagramKind: 'split-include-vs-colocated',
    oneLiner: 'Keep each IVI component’s BUILD.bazel, .h, .cc, unit test, and systemd .service unit together in one cohesive directory.',
    practice: {
      prompt: 'Write the hdrs assignment for alert_daemon’s public header.',
      answer: 'hdrs = ["alert_daemon.h"]',
      explanation: 'Colocating header, source, test, and BUILD.bazel eliminates broad -I include hacks and gives feature teams clean CODEOWNERS ownership.'
    },
    antiPattern: {
      title: 'Legacy Make Split include/ + src/ + tests/',
      filename: 'repo/ (BAD)',
      code: `repo/
├── BUILD.bazel          # Root mega-file or awkward exports_files
├── include/alert_daemon.h
├── src/alert_daemon.cc
└── tests/alert_daemon_test.cc`,
      redFlags: [
        'Weakens Bazel strict header layering by adding broad -I include paths',
        'Forces awkward cross-package file exports or monolithic root BUILD files'
      ]
    },
    goodPattern: {
      title: 'Colocated Feature / Domain Packages',
      filename: 'ivi/daemons/alert_daemon/BUILD.bazel (excerpt)',
      code: `ivi_component(
    name = "alert_daemon",
    hdrs = ["alert_daemon.h"],
    srcs = ["alert_daemon.cc"],
    test_srcs = ["alert_daemon_test.cc"],
    # Dependencies and visibility omitted here.
)`,
      wins: [
        'Predictable project-relative include paths ("ivi/daemons/alert_daemon/alert_daemon.h")',
        'Strict hdrs vs srcs encapsulation + effortless CODEOWNERS ownership'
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
    oneLiner: 'Background daemons and SIL tests need sensor HAL — HMI screens must never talk to raw CAN hardware directly.',
    practice: {
      prompt: 'Write the quoted package_group entry admitting the SIL integration test package (not subpackages).',
      answer: '"//sim/ivi"',
      explanation: 'Locking //ivi/hal:sensor_bridge behind a package_group rejects unauthorized HMI hardware shortcuts immediately during Analysis.'
    },
    antiPattern: {
      title: 'Public Everything',
      filename: 'ivi/hal/BUILD.bazel (BAD)',
      code: `cc_library(
    name = "sensor_bridge",
    visibility = ["//visibility:public"],
    # Any HMI UI can bypass event_bus & daemons!
)`,
      redFlags: [
        '//ivi/hmi/popup_overlay can reach straight into hardware CAN drivers',
        'Breaks IPC isolation between HMI UIs and background vehicle daemons'
      ]
    },
    goodPattern: {
      title: 'Visibility Firewall via package_group',
      filename: 'ivi/hal/BUILD.bazel (visibility excerpt)',
      code: `package_group(
    name = "hal_consumers",
    packages = [
        "//ivi/daemons/alert_daemon",
        "//ivi/daemons/action_daemon",
        "//ivi/image",
        "//sim/ivi",
    ],
)

cc_library(
    name = "sensor_bridge",
    visibility = [":hal_consumers"],
    # Sources, headers and deps omitted.
)`,
      wins: [
        'Unauthorized HMI -> HAL imports fail fast at PR analysis time',
        'Forces clean IPC events across cluster_ui, popup_overlay, and daemons'
      ]
    },
    auditCmd: `bazel query 'visible(//sim/ivi:ivi_e2e_sil_test, //ivi/hal:sensor_bridge)'`
  },
  {
    id: 'typed-rules-vs-genrule-bash-spaghetti',
    title: 'Typed Starlark Rules + TreeArtifacts vs. genrule Bash',
    category: 'starlark',
    roles: ['developer', 'lead'],
    severity: 'high',
    diagramKind: 'genrule-vs-starlark',
    oneLiner: 'Generating IPC headers or packing IVI tarballs via host bash/tar breaks across macOS and Linux CI. Wrap pinned tools in typed Starlark rules.',
    practice: {
      prompt: 'Write the expression that supplies the declared generator executable.',
      answer: 'ctx.executable._gen',
      explanation: 'The action runs the declared generator configured for cfg="exec" so host/RBE executes it identically across OSes.'
    },
    antiPattern: {
      title: 'Host-Dependent Bash genrule',
      filename: 'ivi/BUILD.bazel (BAD)',
      code: `genrule(
    name = "gen_events",
    cmd = "python3 /opt/vendor/gen.py $(SRCS) && sed -i 's/A/B/g' $(@D)/out.h",
)`,
      redFlags: [
        'Breaks across macOS/Linux (GNU vs BSD sed) & unpinned host Python',
        'Cannot export typed Providers or handle dynamic output file counts'
      ]
    },
    goodPattern: {
      title: 'Hermetic Rule + Pinned Tool + declare_directory',
      filename: 'bzl/ivi_events_codegen.bzl (rule excerpt)',
      code: `out_dir = ctx.actions.declare_directory(ctx.label.name + "_gen")
args = ctx.actions.args()
args.add("--out", out_dir.path)
args.add_all(ctx.files.srcs)
ctx.actions.run(
    inputs = ctx.files.srcs,
    outputs = [out_dir],
    executable = ctx.executable._gen,  # cfg = "exec" hermetic tool
    arguments = [args],
)`,
      wins: [
        'Zero bash dependency; portable across macOS, Linux, and Spot RBE',
        'TreeArtifact cleanly encapsulates dynamic codegen & UI asset trees'
      ]
    },
    auditCmd: `bazel query 'kind("genrule", //...)'`
  },
  {
    id: 'depset-vs-list-concat',
    title: 'O(1) depset DAGs vs. O(N²) List Flattening in Starlark',
    category: 'starlark',
    roles: ['developer', 'lead'],
    severity: 'critical',
    diagramKind: 'list-on2-vs-depset',
    oneLiner: 'When ivi_system_image gathers binaries, systemd units, and configs from 50+ IVI layers, pass depsets instead of copying lists per node.',
    practice: {
      prompt: 'Write the call that adds the depset to the argument builder without calling to_list().',
      answer: 'args.add_all(all_files)',
      explanation: 'add_all preserves O(1) Analysis sharing and emits a paramfile cleanly during Phase 3 Execution.'
    },
    antiPattern: {
      title: 'Eager .to_list() Inside Rule Impl',
      filename: 'rules/bad.bzl (BAD)',
      code: `for d in ctx.attr.deps:
    files += d[IviPackageInfo].files.to_list()  # O(N^2) RAM explosion!`,
      redFlags: [
        'Bazel JVM server OOMs during Analysis as HMI & daemon layers grow',
        'Multi-minute Analysis stalls even when packing cached binaries'
      ]
    },
    goodPattern: {
      title: 'Lazy depset + ctx.actions.args()',
      filename: 'bzl/ivi_image.bzl (GOOD)',
      code: `all_files = depset(direct = ctx.files.srcs, transitive = [d[IviPackageInfo].files for d in ctx.attr.deps])
args = ctx.actions.args()
args.use_param_file("@%s")
args.add_all(all_files)  # Flattened once during execution!`,
      wins: [
        'O(1) memory per IVI layer during Analysis',
        'Param files prevent OS ARG_MAX command-line crashes'
      ]
    },
    auditCmd: `bazel build --profile=profile.gz --starlark_cpu_profile=starlark.pprof //...`
  },
  {
    id: 'hermetic-toolchains-vs-host-path',
    title: 'Pinned Hermetic Toolchains vs. Host /usr/bin Compilers',
    category: 'caching',
    roles: ['lead'],
    severity: 'critical',
    diagramKind: 'host-vs-hermetic',
    oneLiner: 'The same HMI source on two laptops fails remote cache hits unless compilers and strict env vars match deterministically.',
    practice: {
      prompt: 'Write the function name that makes the downloaded ARM64 toolchain available to Bazel.',
      answer: 'register_toolchains',
      explanation: 'Pinning compilers via Bzlmod + strict env lets laptops and Linux CI share identical cache digests.'
    },
    antiPattern: {
      title: 'Leaking Host PATH & Local Compilers',
      filename: '.bazelrc (BAD)',
      code: `build --action_env=PATH
build --action_env=CC=/usr/bin/gcc`,
      redFlags: [
        '0% cache sharing between Ubuntu CI and dev laptops',
        'Silent compiler version drift breaks IVI safety audit trail'
      ]
    },
    goodPattern: {
      title: 'Strict Env + SHA-256 Pinned Bzlmod Toolchain',
      filename: '.bazelrc + MODULE.bazel (illustrative SDK extension)',
      code: `# .bazelrc
common --incompatible_strict_action_env

# MODULE.bazel
arm.download(name = "ivi_arm64_tc", sha256 = "7a1d9b4f...")
register_toolchains("@ivi_arm64_tc//:all")`,
      wins: [
        'Byte-identical compiler across every laptop and CI worker',
        'Reproduce any historical IVI image release years later'
      ]
    },
    auditCmd: `bazel aquery 'mnemonic("CppCompile", //ivi/daemons/alert_daemon)'`
  },
  {
    id: 'readonly-dev-remote-cache-vs-shared-write',
    title: 'Combined Cache (Dev Read-Only Remote) vs. Everyone Writing',
    category: 'caching',
    roles: ['lead'],
    severity: 'high',
    diagramKind: 'shared-write-vs-combined',
    oneLiner: 'Every HMI dev may read cached CI artifacts; only trusted CI nodes should publish new objects into shared GCS/S3 cache.',
    practice: {
      prompt: 'Write the complete option that turns off uploads of local results.',
      answer: '--remote_upload_local_results=false',
      explanation: 'Developers still read remote hits with BwoB while enforcing writer isolation at the cache proxy too.'
    },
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
        'Server-side read-only developer credentials protect the shared writer boundary',
        'Instant branch switching via SSD disk cache + minimal VPN traffic'
      ]
    },
    auditCmd: `# Operator check: verify only CI service accounts hold write IAM roles on GCS/S3 CAS.`
  },
  {
    id: 'ccache-inside-bazel-vs-native-cache',
    title: 'Native Bazel Combined Cache vs. Wrapping Compilers with ccache',
    category: 'caching',
    roles: ['lead'],
    severity: 'high',
    diagramKind: 'ccache-vs-bazel-cache',
    oneLiner: 'IVI builds also run IPC codegen, .tar image packing, and SIL tests — ccache cannot cache any of those, whereas Bazel caches all of them.',
    practice: {
      prompt: 'Write the complete disk cache option, including the directory shown.',
      answer: '--disk_cache=~/.cache/bazel-disk',
      explanation: 'Native Bazel disk + remote cache handles compiles, Python codegen, tarball packing, and test passes cleanly inside sandboxes.'
    },
    antiPattern: {
      title: 'Running ccache Inside Regular Bazel cc_library Actions',
      filename: '.bazelrc (BAD)',
      code: `build --sandbox_writable_path=$HOME/.ccache
build --repo_env=CC=tools/ccache_wrapper.sh
# Weakens sandbox, double-hashes on misses, zero help for packing/tests!`,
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
        'Caches compile, link, IPC codegen, ivi_system_bundle.tar, and SIL tests hermetically',
        'No writable compiler-cache directory needed inside action sandboxes'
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
    oneLiner: 'Put build stamps only on the final IVI image binary via linkstamp so HMI & daemon object files stay cached forever.',
    practice: {
      prompt: 'Write the named attribute that selects the dedicated stamp source file.',
      answer: 'linkstamp = "build_info.cc"',
      explanation: 'Keeping volatile timestamps isolated inside build_info.cc lets compiled libraries stay 100% cacheable.'
    },
    antiPattern: {
      title: 'Timestamps Baked Into Shared Headers',
      filename: 'common/version.h (BAD)',
      code: `#define BUILD_TIME __DATE__ " " __TIME__`,
      redFlags: [
        'Recompiling every minute produces different object hashes from identical commits',
        'Destroys normalized ELF parity across Yocto vs Bazel'
      ]
    },
    goodPattern: {
      title: 'Normalized Compile + Isolated linkstamp (--stamp on Release)',
      filename: 'ivi/image/BUILD.bazel (excerpt)',
      code: `cc_library(
    name = "build_info",
    hdrs = ["build_info.h"],
    linkstamp = "build_info.cc",
)`,
      wins: [
        'Ordinary HMI and daemon code stays deterministic with zero date-time churn',
        'Release metadata stamped cleanly at final link time (--stamp)'
      ]
    },
    auditCmd: `bazel build --copt=-Werror=date-time //...`
  },
  {
    id: 'platforms-transitions-vs-flag-soup',
    title: 'Declarative Platforms & Transitions vs. --cpu Flag Soup',
    category: 'platforms',
    roles: ['architect'],
    severity: 'high',
    diagramKind: 'flag-soup-vs-platforms',
    oneLiner: 'Swap host virtual sensors cleanly for the ARM64 IVI board using one named platform() instead of brittle CLI flag lists.',
    practice: {
      prompt: 'Write the complete --platforms option for the bundled IVI ARM64 simulation.',
      answer: '--platforms=//platforms:ivi_arm64_sim',
      explanation: 'Named platforms select the hardware HAL driver cleanly via select() and isolate execution vs target constraints.'
    },
    antiPattern: {
      title: 'Imperative CLI Flag Soup',
      filename: 'ci.sh (BAD)',
      code: `bazel build //ivi/image:ivi_system_bundle --cpu=arm64 --crosstool_top=//old:arm --define=HAL=SOC`,
      redFlags: [
        'Scripts must repeat fragile combinations across every CI job',
        'Does not separate host codegen execution platform from ARM64 IVI target'
      ]
    },
    goodPattern: {
      title: 'Name the Variant and Select the Sensor HAL',
      filename: 'platforms/BUILD.bazel (GOOD)',
      code: `# CLI: bazel build //ivi/image:ivi_demo --platforms=//platforms:ivi_arm64_sim
platform(
    name = "ivi_arm64_sim",
    parents = ["@platforms//host"],
    constraint_values = [":target_ivi_arm64"],
)`,
      wins: [
        'One clean label switches HAL across the entire IVI stack',
        'cquery immediately proves which driver branch is active'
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
    oneLiner: 'Keep sandboxing ON for all HMI & daemon builds; route only FlexLM-licensed SoC compilers to a dedicated worker pool.',
    practice: {
      prompt: 'Write the quoted name of the example worker pool.',
      answer: '"ghs_licensed_rbe"',
      explanation: 'exec_properties routes strictly that licensed toolchain pool while preserving full sandboxing repo-wide.'
    },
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
      filename: 'platforms/BUILD.bazel (illustrative licensed worker)',
      code: LICENSED_WORKER_PLATFORM,
      wins: [
        'Repo-wide hermeticity stays intact for every HMI and daemon target',
        'License concurrency matches seat limits inside RBE scheduler queues'
      ]
    },
    auditCmd: `grep -rn 'spawn_strategy=local' .bazelrc`
  },
  {
    id: 'sil-in-bazel-hil-decoupled',
    title: 'SIL in bazel test + Decoupled Physical IVI Bench Bundles',
    category: 'testing-ci',
    roles: ['lead'],
    severity: 'high',
    diagramKind: 'hil-in-bazel-vs-bundle',
    oneLiner: 'Verify 26 PSI -> popup -> driver tap hermetically inside bazel test; build 1 sealed bundle for physical cockpit display benches.',
    practice: {
      prompt: 'Write the complete label of the bundle handed to the hardware bench team.',
      answer: '//ivi/image:hil_release_bundle',
      explanation: 'Running multi-component SIL in bazel test stays fast & parallel while physical target flashing lives cleanly outside bazel test.'
    },
    antiPattern: {
      title: 'Flashing Physical IVI Displays Inside bazel test',
      filename: 'ivi/hil/BUILD.bazel (BAD)',
      code: `py_test(name = "flash_display_bench_4", tags = ["local", "exclusive", "no-cache"])`,
      redFlags: [
        'CI jobs fight over physical IVI rigs; devs cannot run bazel test //...',
        'Blocks RBE workers and produces non-hermetic hardware flakes'
      ]
    },
    goodPattern: {
      title: 'Run the Closed-Loop SIL Test; Build the Sealed Image Bundle',
      filename: 'shell · ivi-ecu-project/',
      code: `bazel test //sim/ivi:ivi_e2e_sil_test
bazel build //ivi/image:hil_release_bundle`,
      wins: [
        'Software checks can run on a compatible worker without reserving a physical bench',
        'External bench/OTA orchestrator flashes sealed ivi_system_bundle.tar safely'
      ]
    },
    auditCmd: `bazel query 'attr(tags, "exclusive|local", kind(".*_test", //...))'`
  },
  {
    id: 'hard-retirement-vs-eternal-dual-build',
    title: 'Yocto Base OS + Bazel App Cutover vs. Eternal Dual App Recipes',
    category: 'migration-ai',
    roles: ['lead', 'architect'],
    severity: 'critical',
    diagramKind: 'dual-build-vs-retirement',
    oneLiner: 'Pair slow Yocto Base BSP with Bazel’s fast 1-image IVI app partition — never keep maintaining parallel Yocto + Bazel recipes for the same HMI app forever.',
    practice: {
      prompt: 'Write the Bazel test target pattern covering every package from the repo root down.',
      answer: '//...',
      explanation: 'Verify parity during a time-boxed shadow window, then delete legacy Make/CMake/Yocto app recipes and ship cleanly from Bazel.'
    },
    antiPattern: {
      title: 'Indefinite Optional Dual-Build',
      filename: 'migration.md (BAD)',
      code: `- Yocto .bb app recipes stay release authority "for now"
- Bazel is optional; no cutover date set`,
      redFlags: [
        'BUILD files drift out of sync with Yocto/Make recipes every sprint',
        'Platform team drowns maintaining a second build nobody ships'
      ]
    },
    goodPattern: {
      title: 'Yocto Base OS + Bazel 1-Image Cutover -> Retire Legacy App Builds',
      filename: 'shell · hands-on-lab/ (shadow parity)',
      code: `make
bazel build //app:ecu_sim
bazel test //...
# Verify ELF parity & Yocto base partition handoff, then delete legacy app build.`,
      wins: [
        'Application changes can be tested independently of rebuilding the base operating system',
        'Automated parity + SIL evidence wins developer and release trust'
      ]
    },
    auditCmd: `# Review cutover gate: normalized parity report + HIL sign-off + rollback tag.`
  },
  {
    id: 'ai-deterministic-gates-vs-blind-llm-prs',
    title: 'AST + Bazel Oracle Gated AI vs. Blind LLM PRs',
    category: 'migration-ai',
    roles: ['lead', 'architect'],
    severity: 'high',
    diagramKind: 'blind-llm-vs-oracle',
    oneLiner: 'Let AI draft BUILD.bazel & layer targets for legacy IVI services — only merge after Bazel verifies SIL + 1-image packaging.',
    practice: {
      prompt: 'Write the test command that must pass before reviewing a generated IVI change.',
      answer: 'bazel test //sim/ivi:ivi_e2e_sil_test',
      explanation: 'These gates catch failures in the tested software path and package build. Review the installed files and uncovered cases too; a green check is not a guarantee.'
    },
    antiPattern: {
      title: 'Prompt-Only LLM Opening Unverified PRs',
      filename: 'bad_agent.py (BAD)',
      code: `build_txt = llm.ask("Convert recipe to Bazel: " + raw_recipe)
open_pr("BUILD.bazel", build_txt)  # Hallucinated labels hit engineers!`,
      redFlags: [
        'Senior engineers waste hours fixing hallucinated dependencies',
        'Zero measurable quality metrics; teams reject AI tooling'
      ]
    },
    goodPattern: {
      title: 'AST Facts -> Agent -> Closed-Loop Bazel Verification Oracle',
      filename: 'shell · proposed IVI change',
      code: `# CI gates every proposed IVI PR before human review:
bazel build //ivi/image:ivi_system_bundle && \\
  bazel test //sim/ivi:ivi_e2e_sil_test`,
      wins: [
        'Rejects hallucinated targets and broken image layers automatically',
        'Tracks completion %, PR acceptance rate, hallucinations & hours saved'
      ]
    },
    auditCmd: `bazel test //sim/ivi:ivi_e2e_sil_test --build_event_json_file=ivi-events.json`
  }
];
