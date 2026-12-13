<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { activateOnKey } from '#lib/a11y';

  type TopView = 'flow' | 'competitors';
  type CmdId = 'build-cold' | 'build-warm' | 'test' | 'run' | 'query' | 'cquery' | 'aquery' | 'clean';
  type StageStatus = 'run' | 'cached' | 'skip';

  interface StageDetail {
    id: number;
    short: string;
    label: string;
    engine: string;
    status: StageStatus;
    badge: string;
    happens: string[];
    artifact: string;
    trace: string;
  }

  interface CommandProfile {
    id: CmdId;
    label: string;
    cmd: string;
    stopsAt: string;
    oneLiner: string;
    stages: StageDetail[];
  }

  let topView = $state<TopView>('flow');
  let selectedCmd = $state<CmdId>('build-cold');
  let activeStage = $state<number>(4);

  const COMMANDS: Record<CmdId, CommandProfile> = {
    'build-cold': {
      id: 'build-cold',
      label: 'bazel build (Cold)',
      cmd: 'bazel build //ivi/image:ivi_system_bundle',
      stopsAt: 'All 7 stages run',
      oneLiner: 'Full cold build: compiles both HMI UIs & both daemons, generates ivi_events.h, and packs 1 deterministic .tar image.',
      stages: [
        {
          id: 0,
          short: '1. Launcher',
          label: 'Bazelisk & .bazelversion',
          engine: 'Go binary',
          status: 'run',
          badge: '<5 ms',
          happens: ['Reads .bazelversion (e.g. 9.3.3) at repo root.', 'Downloads & caches the exact Bazel binary so every laptop & CI node match.'],
          artifact: '.bazelversion -> ~/.cache/bazelisk/',
          trace: `$ bazelisk build //ivi/image:ivi_system_bundle\n[bazelisk] pinned version 9.3.3 -> exec /cache/bazel-9.3.3`
        },
        {
          id: 1,
          short: '2. C++ Client',
          label: 'blaze.cc & output_base',
          engine: 'C++ (~15%)',
          status: 'run',
          badge: 'gRPC IPC',
          happens: ['Walks upward to find MODULE.bazel (workspace root).', 'Hashes workspace path to locate isolated output_base/ and connects to JVM daemon over local gRPC.'],
          artifact: '~/.cache/bazel/_bazel_<user>/<md5_ws>/',
          trace: `[client] workspace = /repo/ivi-ecu-project\n[client] output_base = ~/.cache/bazel/.../8f3a1c\n[client] Starting local Bazel JVM server...`
        },
        {
          id: 2,
          short: '3. Config',
          label: '.bazelrc & JVM Daemon',
          engine: 'Java JVM',
          status: 'run',
          badge: 'Flags merged',
          happens: ['Merges .bazelrc hierarchy: common -> build -> --config=...', 'Activates --incompatible_strict_action_env (strips host PATH/USER).'],
          artifact: 'tools/bazelrc/common.bazelrc',
          trace: `[server] Applying common: --incompatible_strict_action_env\n[server] Applying build: --cxxopt=-std=c++17 --copt=-ffile-prefix-map=.=.`
        },
        {
          id: 3,
          short: '4. Loading',
          label: 'Phase 1: Target Graph',
          engine: 'Skyframe + Starlark',
          status: 'run',
          badge: 'Target DAG',
          happens: ['Bzlmod MVS resolves MODULE.bazel deps (rules_cc, platforms, bazel_skylib, rules_python).', 'Starlark evaluates BUILD.bazel & expands Symbolic Macros (ivi_component) into raw targets.'],
          artifact: 'Skyframe Target Graph (in RAM)',
          trace: `Loading: 11 packages loaded\n  //idl:ivi_events_hdr  //ivi/hal:sensor_bridge\n  //ivi/daemons/{alert,action}_daemon  //ivi/hmi/{cluster_ui,popup_overlay}\n  //ivi/image:ivi_system_bundle`
        },
        {
          id: 4,
          short: '5. Analysis',
          label: 'Phase 2: Action Graph',
          engine: 'Skyframe + Rules',
          status: 'run',
          badge: 'Zero Compilers Yet!',
          happens: ['Resolves platforms, toolchains, select() branches, and cfg="exec" host tools.', 'Runs ivi_events_codegen & ivi_system_image _impl(ctx) on metadata -> emits Action Graph + O(1) depsets.'],
          artifact: 'Bipartite Action/Artifact DAG',
          trace: `Analyzing: target //ivi/image:ivi_system_bundle (24 targets configured)\n  select(//platforms:is_ivi_arm64) -> virtual_sensors.cc\n  Action[IviEventsCodegen] -> ivi_events.h\n  Action[IviImagePack] -> ivi_system_bundle.tar`
        },
        {
          id: 5,
          short: '6. Execution',
          label: 'Phase 3: Hash -> Cache -> Sandbox',
          engine: 'AC/CAS + OS Sandbox',
          status: 'run',
          badge: 'Parallel Sandboxes',
          happens: ['Computes SHA-256 Action Digest = Hash(Command + Sorted Merkle Input Root).', 'Compiles HMI + daemons in parallel sandboxes and runs pack_ivi_image to emit 1 deterministic tarball.'],
          artifact: 'bazel-out/<cfg>/bin/ivi/image/ivi_system_bundle.tar',
          trace: `[1/15] IviEventsCodegen idl/ivi_events.h  (exec python)\n[6/15] CppCompile ivi/daemons/alert_daemon/alert_daemon.o (sandbox)\n[14/15] CppLink popup_overlay_bin, cluster_ui_bin, alert_daemon_bin, action_daemon_bin\n[15/15] IviImagePack ivi/image/ivi_system_bundle.tar`
        },
        {
          id: 6,
          short: '7. Output & BEP',
          label: 'Symlinks & Telemetry',
          engine: 'BEP gRPC',
          status: 'run',
          badge: 'Done',
          happens: ['Updates gitignored bazel-bin/ symlink to ivi_system_bundle.tar + manifest.json.', 'Streams Build Event Protocol (BEP) metrics (latency, cache hits, critical path).'],
          artifact: 'bazel-bin/ivi/image/ivi_system_bundle.tar',
          trace: `Target //ivi/image:ivi_system_bundle up-to-date:\n  bazel-bin/ivi/image/ivi_system_bundle.tar\n  bazel-bin/ivi/image/ivi_system_bundle.manifest.json`
        }
      ]
    },
    'build-warm': {
      id: 'build-warm',
      label: 'bazel build (1-Line Comment Edit)',
      cmd: 'bazel build //ivi/image:ivi_demo  # after comment edit',
      stopsAt: 'Early-Cutoff prunes link!',
      oneLiner: 'Warm JVM keeps Skyframe in RAM: only alert_daemon.cc dirties; HMI UIs stay cached & Early Cutoff SKIPS linking!',
      stages: [
        { id: 0, short: '1. Launcher', label: 'Bazelisk', engine: 'Go binary', status: 'cached', badge: 'Cached', happens: ['Reuses locally cached Bazel 9.3.3 binary immediately.'], artifact: '~/.cache/bazelisk/', trace: `[bazelisk] cached binary 9.3.3` },
        { id: 1, short: '2. C++ Client', label: 'blaze.cc -> Warm JVM', engine: 'C++ (~15%)', status: 'cached', badge: '<3 ms', happens: ['Connects straight to the already-running JVM daemon over local gRPC.'], artifact: 'Warm JVM PID', trace: `[client] connected to existing JVM server (0ms startup)` },
        { id: 2, short: '3. Config', label: '.bazelrc Unchanged', engine: 'Java JVM', status: 'cached', badge: 'Same Config', happens: ['Build configuration hash is identical — Skyframe cache stays 100% hot!'], artifact: 'Same BuildConfigurationKey', trace: `[server] config unchanged -> reusing warm Skyframe graph` },
        { id: 3, short: '4. Loading', label: 'lstat() Only Edited File', engine: 'Skyframe', status: 'cached', badge: '0 BUILD Parsed', happens: ['Skyframe checks file mtimes/hashes: ONLY alert_daemon.cc changed.', 'Zero BUILD.bazel files re-parsed; cluster_ui & popup_overlay untouched!'], artifact: 'FileStateValue(alert_daemon.cc) dirty', trace: `Loading: 0 packages loaded (all cached in JVM RAM)` },
        { id: 4, short: '5. Analysis', label: 'Analysis Skipped', engine: 'Skyframe', status: 'cached', badge: '0 Targets Analyzed', happens: ['No BUILD or flag changed, so every ConfiguredTarget & Action node is reused intact.'], artifact: 'Existing Action Graph', trace: `Analyzing: 0 targets configured (100% Skyframe cache hit)` },
        { id: 5, short: '6. Execution', label: 'Recompile 1 .o -> Early Cutoff!', engine: 'SHA-256 Cutoff', status: 'run', badge: 'Link PRUNED!', happens: ['CppCompile re-runs ONLY for alert_daemon.o.', 'SHA-256 of new alert_daemon.o == old SHA-256 -> Early-Cutoff SKIPS CppLink & tests!'], artifact: '1 action ran, 14 pruned', trace: `[1/1] CppCompile ivi/daemons/alert_daemon/alert_daemon.o\n[skyframe] output digest IDENTICAL -> PRUNING CppLink!` },
        { id: 6, short: '7. Output & BEP', label: 'Up-to-Date in 0.2s', engine: 'BEP gRPC', status: 'cached', badge: '0.2 s', happens: ['Existing IVI binary & image stay valid without re-linking.'], artifact: 'bazel-bin/ivi/image/ivi_demo', trace: `INFO: Build completed successfully, 1 action executed (Early Cutoff!)` }
      ]
    },
    test: {
      id: 'test',
      label: 'bazel test',
      cmd: 'bazel test //...',
      stopsAt: 'Cached Sandboxed Tests',
      oneLiner: 'Builds targets AND executes all 4 component unit tests + closed-loop IVI SIL test in hermetic sandboxes.',
      stages: [
        { id: 0, short: '1. Launcher', label: 'Bazelisk', engine: 'Go binary', status: 'run', badge: 'Pinned', happens: ['Executes pinned Bazel binary from .bazelversion.'], artifact: '.bazelversion', trace: `$ bazelisk test //...` },
        { id: 1, short: '2. C++ Client', label: 'blaze.cc', engine: 'C++', status: 'run', badge: 'gRPC IPC', happens: ['Connects to workspace JVM daemon.'], artifact: 'output_base', trace: `[client] sending 'test //...' to JVM server` },
        { id: 2, short: '3. Config', label: 'common + build + test rc', engine: 'Java JVM', status: 'run', badge: 'test flags', happens: ['Loads common:, build:, AND test: sections of .bazelrc (--test_output=errors).'], artifact: 'test: --test_output=errors', trace: `[server] test flags: --test_output=errors` },
        { id: 3, short: '4. Loading', label: 'Expand //... Wildcard', engine: 'Skyframe', status: 'run', badge: 'All Packages', happens: ['Walks workspace recursively to discover every *_test target (cluster, popup, alert, action, sil).'], artifact: '5 cc_test targets found', trace: `Loading: 5 test targets matched //...` },
        { id: 4, short: '5. Analysis', label: 'Test + Runfiles Graph', engine: 'Skyframe', status: 'run', badge: 'Runfiles Tree', happens: ['Generates TestRunner actions + strict Runfiles symlink tree.'], artifact: 'TestRunnerAction nodes', trace: `Analyzing: 5 test targets configured (size=small, timeout=60s)` },
        { id: 5, short: '6. Execution', label: 'Compile + Parallel Test Sandboxes', engine: 'Test Sandbox', status: 'run', badge: 'Cached Results', happens: ['Compiles binaries, then checks Action Cache for previous PASS with same input SHA-256.', 'Runs closed-loop 26 PSI -> popup -> 21C tap SIL test in parallel sandbox.'], artifact: 'bazel-testlogs/**/test.log', trace: `//ivi/hmi/cluster_ui:cluster_ui_test     (cached) PASSED in 0.0s\n//sim/ivi:ivi_e2e_sil_test              PASSED in 0.2s` },
        { id: 6, short: '7. Output & BEP', label: 'JUnit XML + Summary', engine: 'BEP', status: 'run', badge: '5/5 PASS', happens: ['Writes test.log + test.xml per target and reports pass/cache status.'], artifact: 'bazel-testlogs/', trace: `Executed 1 out of 5 tests: 5 tests pass (4 cached).` }
      ]
    },
    run: {
      id: 'run',
      label: 'bazel run',
      cmd: 'bazel run //ivi/image:ivi_demo',
      stopsAt: 'Executes binary interactively',
      oneLiner: 'Runs the full build pipeline, then hands terminal control to the built IVI simulator OUTSIDE the sandbox.',
      stages: [
        { id: 0, short: '1. Launcher', label: 'Bazelisk', engine: 'Go binary', status: 'run', badge: 'Pinned', happens: ['Launches pinned Bazel binary.'], artifact: '.bazelversion', trace: `$ bazelisk run //ivi/image:ivi_demo` },
        { id: 1, short: '2. C++ Client', label: 'blaze.cc', engine: 'C++', status: 'run', badge: 'Interactive TTY', happens: ['Forwards stdin/stdout and receives final execve command from JVM after build finishes.'], artifact: 'Interactive process', trace: `[client] build phase started` },
        { id: 2, short: '3. Config', label: 'common + build + run rc', engine: 'Java JVM', status: 'run', badge: 'run flags', happens: ['Loads common:, build:, and run: flags.'], artifact: '.bazelrc', trace: `[server] resolving run target` },
        { id: 3, short: '4. Loading', label: 'Load Target Package', engine: 'Skyframe', status: 'run', badge: '1 package', happens: ['Loads //ivi/image/BUILD.bazel and verifies target is executable (cc_binary/py_binary).'], artifact: 'cc_binary target', trace: `Loading: //ivi/image:ivi_demo` },
        { id: 4, short: '5. Analysis', label: 'Build Action + Runfiles', engine: 'Skyframe', status: 'run', badge: 'Executable', happens: ['Builds DefaultInfo(executable=...) + runfiles manifest.'], artifact: 'ivi_demo.runfiles/', trace: `Analyzing: //ivi/image:ivi_demo` },
        { id: 5, short: '6. Execution', label: 'Compile & Link Binary', engine: 'Sandbox', status: 'cached', badge: 'Fast if cached', happens: ['Ensures binary & runtime data files are materialized locally (even under BwoB!).'], artifact: 'bazel-bin/ivi/image/ivi_demo', trace: `INFO: Build completed successfully` },
        { id: 6, short: '7. Output & BEP', label: 'Executes Outside Sandbox', engine: 'Client exec()', status: 'run', badge: 'Live stdout', happens: ['C++ client execs the binary directly in your terminal with BUILD_WORKSPACE_DIRECTORY set.'], artifact: 'Interactive stdout', trace: `=== ivi_ecu (stamped release image) ===\n[Popup Overlay] [WARNING] Tire Pressure Low (<30 PSI) (measured=26)\n[After Tap]     Popup=No active alerts | Tire=26 PSI | Climate=21C` }
      ]
    },
    query: {
      id: 'query',
      label: 'bazel query',
      cmd: "bazel query 'rdeps(//..., //idl:ivi_events)'",
      stopsAt: 'STOPS at Phase 1 (Loading)',
      oneLiner: 'Inspects the raw unconfigured Target Graph (every HMI UI & daemon using the IPC header). Never runs Analysis or compilers!',
      stages: [
        { id: 0, short: '1. Launcher', label: 'Bazelisk', engine: 'Go', status: 'run', badge: 'Pinned', happens: ['Starts pinned Bazel.'], artifact: '.bazelversion', trace: `$ bazelisk query 'rdeps(//..., //idl:ivi_events)'` },
        { id: 1, short: '2. C++ Client', label: 'blaze.cc', engine: 'C++', status: 'run', badge: 'gRPC', happens: ['Connects to JVM daemon.'], artifact: 'output_base', trace: `[client] dispatching query` },
        { id: 2, short: '3. Config', label: 'Minimal Startup Only', engine: 'Java JVM', status: 'run', badge: 'No Build Flags', happens: ['Target query is configuration-independent (ignores --platforms / --copt).'], artifact: 'query options', trace: `[server] configuration-independent query mode` },
        { id: 3, short: '4. Loading', label: 'Phase 1: Target Graph ONLY', engine: 'Skyframe Query', status: 'run', badge: 'STOPS HERE!', happens: ['Parses BUILD files into the Target Graph and runs graph algebra (deps, rdeps, somepath, kind).'], artifact: 'Target labels printed to stdout', trace: `//ivi/ipc:event_bus\n//ivi/daemons/alert_daemon\n//ivi/hmi/popup_overlay` },
        { id: 4, short: '5. Analysis', label: 'SKIPPED', engine: 'Not run', status: 'skip', badge: 'SKIPPED', happens: ['No select() resolution, no platforms, no rule _impl() runs.'], artifact: 'None', trace: `[skipped] bazel query stops before Analysis` },
        { id: 5, short: '6. Execution', label: 'SKIPPED', engine: 'Not run', status: 'skip', badge: 'SKIPPED', happens: ['Zero compilers, zero sandboxes, zero disk writes!'], artifact: 'None', trace: `[skipped] zero actions executed` },
        { id: 6, short: '7. Output & BEP', label: 'Graph Text / DOT', engine: 'stdout', status: 'run', badge: '--output=graph', happens: ['Prints matching labels, BUILD definitions, or Graphviz DOT graph.'], artifact: 'stdout', trace: `Tip: add --output=graph | dot -Tsvg > deps.svg` }
      ]
    },
    cquery: {
      id: 'cquery',
      label: 'bazel cquery',
      cmd: "bazel cquery 'deps(//ivi/hal:sensor_bridge)' --config=embedded",
      stopsAt: 'STOPS in Phase 2 (Configured)',
      oneLiner: 'Runs Loading + Analysis to resolve select(), platforms, and transitions — STILL zero compilers executed!',
      stages: [
        { id: 0, short: '1. Launcher', label: 'Bazelisk', engine: 'Go', status: 'run', badge: 'Pinned', happens: ['Starts pinned Bazel.'], artifact: '.bazelversion', trace: `$ bazelisk cquery 'deps(//ivi/hal:sensor_bridge)' --config=embedded` },
        { id: 1, short: '2. C++ Client', label: 'blaze.cc', engine: 'C++', status: 'run', badge: 'gRPC', happens: ['Connects to JVM daemon.'], artifact: 'output_base', trace: `[client] dispatching cquery` },
        { id: 2, short: '3. Config', label: 'Applies --config=embedded', engine: 'Java JVM', status: 'run', badge: 'Platform Set', happens: ['Activates --platforms=//platforms:ivi_arm64_sim so select() knows which driver branch wins.'], artifact: 'Target Platform Config', trace: `[server] platform = //platforms:ivi_arm64_sim` },
        { id: 3, short: '4. Loading', label: 'Phase 1: Load Packages', engine: 'Skyframe', status: 'run', badge: 'Target Graph', happens: ['Loads //ivi/hal and //platforms packages.'], artifact: 'Target Graph', trace: `Loading: 3 packages loaded` },
        { id: 4, short: '5. Analysis', label: 'Phase 2: Resolve select() & Platforms', engine: 'Skyframe cquery', status: 'run', badge: 'STOPS HERE!', happens: ['Evaluates select() -> picks hw_can_sensor_stub.cc instead of virtual_sensors.cc!', 'Shows exact configuration hash on every node.'], artifact: 'ConfiguredTarget Graph', trace: `//ivi/hal:sensor_bridge (a4b2c1)\n//ivi/hal:hw_can_sensor_stub.cc (null)  <-- virtual_sensors.cc GONE!` },
        { id: 5, short: '6. Execution', label: 'SKIPPED', engine: 'Not run', status: 'skip', badge: 'SKIPPED', happens: ['Zero compilers or generators are spawned.'], artifact: 'None', trace: `[skipped] cquery inspects configured targets without compiling` },
        { id: 6, short: '7. Output & BEP', label: 'Configured Labels / Starlark', engine: 'stdout', status: 'run', badge: '--output=starlark', happens: ['Can even format custom Provider fields via --output=starlark!'], artifact: 'stdout', trace: `Tip: cquery --transitions=full reveals cfg="exec" vs target splits` }
      ]
    },
    aquery: {
      id: 'aquery',
      label: 'bazel aquery',
      cmd: 'bazel aquery \'mnemonic("IviImagePack", //ivi/image:ivi_system_bundle)\'',
      stopsAt: 'STOPS at Action Graph',
      oneLiner: 'Inspects the exact packager flags, inputs & outputs Bazel WILL run — without packing or compiling anything!',
      stages: [
        { id: 0, short: '1. Launcher', label: 'Bazelisk', engine: 'Go', status: 'run', badge: 'Pinned', happens: ['Starts pinned Bazel.'], artifact: '.bazelversion', trace: `$ bazelisk aquery 'mnemonic("IviImagePack", //ivi/image:ivi_system_bundle)'` },
        { id: 1, short: '2. C++ Client', label: 'blaze.cc', engine: 'C++', status: 'run', badge: 'gRPC', happens: ['Connects to JVM daemon.'], artifact: 'output_base', trace: `[client] dispatching aquery` },
        { id: 2, short: '3. Config', label: 'Applies Build Flags', engine: 'Java JVM', status: 'run', badge: 'Exact Env', happens: ['Computes exact action environment and packager inputs.'], artifact: 'Build config', trace: `[server] strict_action_env=true` },
        { id: 3, short: '4. Loading', label: 'Phase 1: Load', engine: 'Skyframe', status: 'run', badge: 'Loaded', happens: ['Loads //ivi/image and //bzl:ivi_image.bzl.'], artifact: 'Target Graph', trace: `Loading: 6 packages loaded` },
        { id: 4, short: '5. Analysis', label: 'Phase 2: Full Action Graph', engine: 'Skyframe aquery', status: 'run', badge: 'STOPS HERE!', happens: ['Runs ivi_system_image _impl(ctx) to emit exact Action objects (argv, inputs, outputs).'], artifact: 'Action Graph Metadata', trace: `action 'Packaging 1 deterministic IVI image ivi/image/ivi_system_bundle.tar'\n  Mnemonic: IviImagePack\n  Inputs: [cluster_ui_bin, popup_overlay_bin, alert_daemon_bin, action_daemon_bin, *.service, ivi_events.json]\n  Outputs: [bazel-out/.../bin/ivi/image/ivi_system_bundle.tar]` },
        { id: 5, short: '6. Execution', label: 'SKIPPED', engine: 'Not run', status: 'skip', badge: 'SKIPPED', happens: ['Never runs pack_ivi_image or clang++ — instant dry-run introspection!'], artifact: 'None', trace: `[skipped] aquery prints exact Action Graph without executing` },
        { id: 6, short: '7. Output & BEP', label: 'Exact Command Lines', engine: 'stdout', status: 'run', badge: 'Cache Audit', happens: ['Best tool for auditing leaked PATH, wrong -I flags, or unexpected image inputs.'], artifact: 'stdout', trace: `Tip: pipe to grep PATH= to catch non-hermetic env leaks!` }
      ]
    },
    clean: {
      id: 'clean',
      label: 'bazel clean',
      cmd: 'bazel clean   # vs bazel clean --expunge',
      stopsAt: 'Wipes execroot ONLY',
      oneLiner: 'Deletes workspace build outputs (bazel-out/) while PRESERVING --disk_cache and external/ downloads (unless --expunge).',
      stages: [
        { id: 0, short: '1. Launcher', label: 'Bazelisk', engine: 'Go', status: 'run', badge: 'Pinned', happens: ['Starts pinned Bazel.'], artifact: '.bazelversion', trace: `$ bazelisk clean` },
        { id: 1, short: '2. C++ Client', label: 'blaze.cc', engine: 'C++', status: 'run', badge: 'gRPC', happens: ['Sends clean request to workspace JVM server.'], artifact: 'output_base', trace: `[client] clean requested` },
        { id: 2, short: '3. Config', label: 'Clean Mode', engine: 'Java JVM', status: 'run', badge: 'Keep Cache', happens: ['Standard clean keeps JVM warm, keeps external/, and keeps --disk_cache!', '--expunge wipes ALL of output_base AND shuts down JVM (still keeps --disk_cache!).'], artifact: 'output_base/execroot', trace: `INFO: Starting clean (this may take a while).` },
        { id: 3, short: '4. Loading', label: 'SKIPPED', engine: 'Not run', status: 'skip', badge: 'SKIPPED', happens: ['No BUILD files parsed.'], artifact: 'None', trace: `[skipped]` },
        { id: 4, short: '5. Analysis', label: 'SKIPPED', engine: 'Not run', status: 'skip', badge: 'SKIPPED', happens: ['No Analysis performed.'], artifact: 'None', trace: `[skipped]` },
        { id: 5, short: '6. Execution', label: 'Delete execroot/ & symlinks', engine: 'Filesystem', status: 'run', badge: 'Wipes bazel-out', happens: ['Removes execroot/_main/bazel-out/ and workspace bazel-* symlinks.', '~/.cache/bazel-disk/ is UNTOUCHED — next build gets instant SSD cache hits!'], artifact: 'Disk cache survives!', trace: `[clean] removed execroot/_main/bazel-out\n[safe] ~/.cache/bazel-ivi-ecu preserved!` },
        { id: 6, short: '7. Output & BEP', label: 'Clean Workspace', engine: 'Done', status: 'run', badge: 'Ready', happens: ['Source tree untouched; next bazel build replays cached outputs in seconds.'], artifact: 'Clean state', trace: `INFO: Clean complete.` }
      ]
    }
  };

  interface ScenarioCompare {
    id: string;
    title: string;
    bazelTime: string;
    competitorTime: string;
    bazelPct: number;
    competitorPct: number;
    bazelWhy: string;
    makeFail: string;
    cmakeFail: string;
    yoctoFail: string;
  }

  const SCENARIOS: ScenarioCompare[] = [
    {
      id: 'comment',
      title: '1-Line Comment Edit in Shared C++ File',
      bazelTime: '0.3s (Early-Cutoff skips link & tests)',
      competitorTime: '45s–4m (mtime triggers full relink + test)',
      bazelPct: 8,
      competitorPct: 92,
      bazelWhy: 'Skyframe compares SHA-256 of compiled .o output. Identical bytes stop downstream relinking & testing automatically.',
      makeFail: 'Timestamp (mtime) based: newer .cc ALWAYS forces relink + re-test of everything downstream.',
      cmakeFail: 'Ninja is fast, but still mtime-driven and lacks built-in content-hashed Early Cutoff across link + test.',
      yoctoFail: 'Recipe-level sstate granularity is too coarse for inner-loop C++ edits (rebuilds whole recipe).'
    },
    {
      id: 'cross',
      title: 'Host Python Codegen + ARM ECU Cross-Compile',
      bazelTime: '1 Command (cfg="exec" + platform())',
      competitorTime: '2 Separate Builds + Fragile Glue Scripts',
      bazelPct: 18,
      competitorPct: 88,
      bazelWhy: 'Execution Platform (x86_64 host) and Target Platform (ARM R52) coexist in ONE DAG. cfg="exec" auto-builds host tools for host.',
      makeFail: 'Global CC/CFLAGS leak into host tools unless you manually maintain two separate Make invocations.',
      cmakeFail: 'Requires two separate CMake build directories (ExternalProject / host-tools export) to cross-compile codegen + firmware.',
      yoctoFail: 'Splits into -native vs target recipes cleanly, but slow for developer inner loops & IDE workflows.'
    },
    {
      id: 'clean-ci',
      title: 'New Engineer Laptop / Clean CI Build',
      bazelTime: '2–3 min (Remote Cache + BwoB)',
      competitorTime: '35–50 min (Compile from scratch locally)',
      bazelPct: 12,
      competitorPct: 95,
      bazelWhy: 'Hermetic SHA-256 Action Digests let laptops reuse CI remote cache hits for compiles, codegen, links, AND passing tests without even downloading intermediate .o files (BwoB).',
      makeFail: 'Zero built-in cross-machine caching; depends on whatever compiler/headers happen to be on the host.',
      cmakeFail: 'No native distributed Action Cache; ccache only helps single .o compiles (not link, codegen, or tests).',
      yoctoFail: 'sstate-cache shares whole Linux OS packages well, not individual fine-grained C++ libraries & unit tests.'
    },
    {
      id: 'visibility',
      title: 'Enforcing Architecture Boundaries (HAL Firewall)',
      bazelTime: 'Instant Build Error at PR Time',
      competitorTime: 'Silent Coupling Until Refactor Breaks',
      bazelPct: 10,
      competitorPct: 90,
      bazelWhy: 'package(default_visibility = ["//visibility:private"]) + package_group() physically prevents app code from bypassing HAL or security layers.',
      makeFail: 'Any .cc file can #include "../../hal/raw_regs.h" silently via global -I flags.',
      cmakeFail: 'PRIVATE/PUBLIC target properties help within a build, but no strict sandbox catches undeclared header includes.',
      yoctoFail: 'Sysroot exposes entire recipe headers; no fine-grained intra-ECU package visibility enforcement.'
    },
    {
      id: 'branch',
      title: 'Switching Git Branches Back & Forth',
      bazelTime: '1–2s (--disk_cache hits)',
      competitorTime: 'Full Rebuild or Stale Object Bugs',
      bazelPct: 10,
      competitorPct: 85,
      bazelWhy: 'Content-addressed --disk_cache survives git checkout and bazel clean. Switching back to main replays exact previous .o/.a/test outputs instantly.',
      makeFail: 'Timestamps flip on checkout -> either rebuilds everything or leaves stale .o files requiring make clean.',
      cmakeFail: 'Switching branches with flag/CMakeLists changes re-runs configure and invalidates local build dir.',
      yoctoFail: 'Shared sstate helps, but workspace devtool branch switches remain heavy.'
    },
    {
      id: 'polyglot',
      title: 'Multi-Language Monorepo (C++ + Python + Proto + Go)',
      bazelTime: '1 Unified DAG & 1 Command (bazel test //...)',
      competitorTime: '4 Disconnected Build Tools + Bash Glue',
      bazelPct: 15,
      competitorPct: 90,
      bazelWhy: 'One Skyframe graph connects Python codegen -> C++ firmware -> Go CLI tools -> SIL tests with shared caching and rdeps() selective CI.',
      makeFail: 'Recursive Make + shell scripts: brittle ordering, no dependency tracking across languages.',
      cmakeFail: 'C/C++-centric; bolting on Python/Go/Rust/ARXML codegen turns into fragile custom commands.',
      yoctoFail: 'Built for assembling embedded Linux OS images (rootfs/kernel), not unified polyglot app development.'
    }
  ];

  const TOOL_MATRIX = [
    { tool: 'Bazel', highlight: true, hermetic: 'Strict Sandbox', cache: 'Action + Test + Remote + BwoB', cutoff: 'SHA-256 Early Cutoff', cross: 'Native Platforms + cfg="exec"', polyglot: 'C++, Py, Go, Rust, Java', bestFor: 'Large monorepos, SDV/ECU firmware + SIL, CI speed' },
    { tool: 'GNU Make', highlight: false, hermetic: 'None (Host PATH)', cache: 'Local mtime only', cutoff: 'None (mtime)', cross: 'Manual CC/CFLAGS', polyglot: 'Shell glue only', bestFor: 'Tiny single-package legacy C utilities' },
    { tool: 'CMake + Ninja', highlight: false, hermetic: 'None (Host sys)', cache: 'Local mtime (+ccache)', cutoff: 'None (mtime)', cross: '2-pass Toolchain files', polyglot: 'C/C++ focused', bestFor: 'Open-source C++ libs distributed to varied hosts' },
    { tool: 'Yocto / BitBake', highlight: false, hermetic: 'Per-Recipe Sysroot', cache: 'Recipe sstate-cache', cutoff: 'Hash Equivalence', cross: 'Native vs Target recipes', polyglot: 'OS Packaging', bestFor: 'Embedded Linux distro/rootfs/kernel images (pair WITH Bazel!)' },
    { tool: 'Gradle / Maven', highlight: false, hermetic: 'Partial', cache: 'Task Build Cache', cutoff: 'Task inputs', cross: 'JVM focused', polyglot: 'JVM / Android', bestFor: 'Pure Java/Kotlin/Android ecosystems' },
    { tool: 'Buck2', highlight: false, hermetic: 'Strict Sandbox', cache: 'REAPI v2 + Remote', cutoff: 'Content Hash', cross: 'Native Platforms', polyglot: 'Multi-language', bestFor: 'Bazel-like Rust rewrite (smaller public ecosystem)' }
  ];

  let selectedScenario = $state<string>('comment');

  const currentCmd = $derived(COMMANDS[selectedCmd]);
  const currentStage = $derived(currentCmd.stages[activeStage] ?? currentCmd.stages[0]);
  const currentScenario = $derived(SCENARIOS.find((s) => s.id === selectedScenario) ?? SCENARIOS[0]);

  function pickCmd(id: CmdId): void {
    selectedCmd = id;
    const firstInteresting = COMMANDS[id].stages.findIndex((s) => s.badge.includes('STOPS') || s.badge.includes('PRUNED'));
    activeStage = firstInteresting >= 0 ? firstInteresting : 4;
  }

  function stepStage(delta: number): void {
    activeStage = Math.max(0, Math.min(6, activeStage + delta));
  }

  function stageStroke(status: StageStatus, isSelected: boolean): string {
    if (isSelected) return '#4c9aff';
    if (status === 'cached') return '#3fb950';
    if (status === 'skip') return '#475569';
    return '#e3b341';
  }

  function stageFill(status: StageStatus, isSelected: boolean): string {
    if (isSelected) return 'rgba(76,154,255,0.22)';
    if (status === 'cached') return 'rgba(63,185,80,0.14)';
    if (status === 'skip') return 'rgba(30,41,59,0.5)';
    return 'rgba(227,179,65,0.12)';
  }
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <p class="mb-3 text-sm text-muted-foreground">This is an illustrated command trace, not a live Bazel invocation. Timings and cache states are examples; use the chapter’s local commands to inspect your own build.</p>
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" onclick={() => (topView = 'flow')} variant={topView === 'flow' ? 'default' : 'outline'}>
        1. Inside Every Bazel Command (Live Tracer)
      </Button>
      <Button type="button" size="sm" onclick={() => (topView = 'competitors')} variant={topView === 'competitors' ? 'default' : 'outline'}>
        2. Why Bazel Beats Make / CMake / Yocto
      </Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">
      Visual Internals · Zero Walls of Text
    </Badge>
  </div>

  {#if topView === 'flow'}
    <!-- Command selector pills -->
    <div class="mb-2.5 flex flex-wrap gap-1.5">
      {#each Object.values(COMMANDS) as c (c.id)}
        <Button
          type="button"
          size="sm"
          variant={selectedCmd === c.id ? 'default' : 'outline'}
          class="font-mono text-[11.5px]"
          onclick={() => pickCmd(c.id)}
        >
          {c.label}
        </Button>
      {/each}
    </div>

    <!-- Command Banner -->
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-card px-3 py-2">
      <div class="min-w-0">
        <code class="font-mono text-[12.5px] text-primary">$ {currentCmd.cmd}</code>
        <p class="mt-0.5 text-[12.5px] text-muted-foreground"><GlossaryText text={currentCmd.oneLiner} /></p>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <Badge variant="outline" class="font-mono text-[10.5px] border-emerald-500/50 bg-emerald-500/15 text-emerald-400">
          {currentCmd.stopsAt}
        </Badge>
        <Button type="button" size="sm" variant="outline" onclick={() => stepStage(-1)} disabled={activeStage === 0}>← Prev</Button>
        <Button type="button" size="sm" variant="outline" onclick={() => stepStage(1)} disabled={activeStage === 6}>Next →</Button>
      </div>
    </div>

    <!-- 7-Stage Interactive SVG Pipeline -->
    <svg viewBox="0 0 920 148" class="block h-auto w-full select-none" role="img" aria-label="Bazel 7-stage command execution pipeline">
      {#each currentCmd.stages as st, i (st.id)}
        {@const x = 10 + i * 130}
        {@const isSel = activeStage === i}
        {#if i < 6}
          <line
            x1={x + 116}
            y1="68"
            x2={x + 130}
            y2="68"
            stroke={st.status === 'skip' || currentCmd.stages[i + 1].status === 'skip' ? '#334155' : '#4c9aff'}
            stroke-width="2"
            stroke-dasharray={currentCmd.stages[i + 1].status === 'skip' ? '4 3' : undefined}
          />
          <polygon
            points="{x + 129},68 {x + 123},64 {x + 123},72"
            fill={st.status === 'skip' || currentCmd.stages[i + 1].status === 'skip' ? '#334155' : '#4c9aff'}
          />
        {/if}
        <g
          class="svg-clickable svg-focus"
          role="button"
          tabindex="0"
          aria-label="Stage {st.short}: {st.label}"
          onclick={() => (activeStage = i)}
          onkeydown={activateOnKey(() => (activeStage = i))}
        >
          <rect
            {x}
            y="14"
            width="116"
            height="108"
            rx="7"
            fill={stageFill(st.status, isSel)}
            stroke={stageStroke(st.status, isSel)}
            stroke-width={isSel ? '2.6' : '1.5'}
            stroke-dasharray={st.status === 'skip' ? '5 4' : undefined}
          />
          <text x={x + 58} y="34" text-anchor="middle" fill={st.status === 'skip' ? '#64748b' : '#cbd5e1'} font-size="10.5" font-family="monospace" font-weight="700">
            {st.short}
          </text>
          <text x={x + 58} y="55" text-anchor="middle" fill={st.status === 'skip' ? '#64748b' : '#ffffff'} font-size="10.5" font-weight="600">
            {st.engine}
          </text>
          <rect
            x={x + 8}
            y="72"
            width="100"
            height="20"
            rx="4"
            fill={st.status === 'skip' ? 'rgba(71,85,105,0.3)' : st.status === 'cached' ? 'rgba(63,185,80,0.22)' : 'rgba(76,154,255,0.22)'}
          />
          <text
            x={x + 58}
            y="86"
            text-anchor="middle"
            fill={st.status === 'skip' ? '#94a3b8' : st.status === 'cached' ? '#3fb950' : '#7cc0ff'}
            font-size="9.5"
            font-family="monospace"
            font-weight="700"
          >
            {st.badge}
          </text>
          <text x={x + 58} y="112" text-anchor="middle" fill="#94a3b8" font-size="9">
            {isSel ? '▲ INSPECTING' : 'Click stage'}
          </text>
        </g>
      {/each}
    </svg>

    <!-- Legend -->
    <div class="mt-1 mb-3 flex flex-wrap gap-3 text-[11px] font-mono text-muted-foreground">
      <span><span class="inline-block size-2 rounded-full bg-[#e3b341] mr-1"></span>Active Phase</span>
      <span><span class="inline-block size-2 rounded-full bg-[#3fb950] mr-1"></span>Warm / Cache Hit</span>
      <span><span class="inline-block size-2 rounded-full bg-[#475569] mr-1"></span>Skipped (Never Runs!)</span>
      <span><span class="inline-block size-2 rounded-full bg-[#4c9aff] mr-1"></span>Selected Stage</span>
    </div>

    <!-- Stage Detail Panel -->
    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <div class="rounded border border-l-[3px] border-border border-l-primary bg-card p-3">
        <div class="mb-2 flex items-center justify-between gap-2">
          <strong class="text-[13.5px]">{currentStage.short}: {currentStage.label}</strong>
          <Badge variant="outline" class="font-mono text-[10px]">{currentStage.engine}</Badge>
        </div>
        <ul class="m-0 list-disc pl-[18px] text-[13px] text-muted-foreground [&>li]:mb-1.5">
          {#each currentStage.happens as item (item)}
            <li><GlossaryText text={item} /></li>
          {/each}
        </ul>
        <div class="mt-2.5 rounded bg-muted/50 px-2.5 py-1.5 font-mono text-[11.5px] text-foreground">
          <span class="text-muted-foreground">Touched / Output: </span>{currentStage.artifact}
        </div>
      </div>

      <div>
        <CodeBlock filename="Internal Trace · {currentStage.short}" code={currentStage.trace} variant={currentStage.status === 'skip' ? 'neutral' : 'good'} />
      </div>
    </div>
  {:else}
    <!-- COMPETITOR SHOWDOWN VIEW -->
    <div class="mb-3 flex flex-wrap gap-1.5">
      {#each SCENARIOS as sc (sc.id)}
        <Button
          type="button"
          size="sm"
          variant={selectedScenario === sc.id ? 'default' : 'outline'}
          onclick={() => (selectedScenario = sc.id)}
        >
          {sc.title}
        </Button>
      {/each}
    </div>

    <!-- Visual Impact Comparison Card -->
    <div class="mb-4 rounded-md border border-border bg-card p-3.5">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <strong class="text-[14px]">{currentScenario.title}</strong>
        <Badge variant="outline" class="font-mono text-[10.5px] border-emerald-500/50 bg-emerald-500/15 text-emerald-400">
          Why Bazel Wins
        </Badge>
      </div>

      <!-- Visual Speed / Effort Bars -->
      <div class="mb-3 space-y-2">
        <div>
          <div class="mb-1 flex justify-between text-[12px] font-mono">
            <span class="text-[#3fb950] font-semibold">Bazel</span>
            <span class="text-[#3fb950]">{currentScenario.bazelTime}</span>
          </div>
          <div class="h-3 w-full overflow-hidden rounded bg-muted">
            <div class="h-full rounded bg-[#3fb950]" style="width: {currentScenario.bazelPct}%"></div>
          </div>
        </div>
        <div>
          <div class="mb-1 flex justify-between text-[12px] font-mono">
            <span class="text-[#f85149] font-semibold">Traditional Tools (Make / CMake)</span>
            <span class="text-[#f85149]">{currentScenario.competitorTime}</span>
          </div>
          <div class="h-3 w-full overflow-hidden rounded bg-muted">
            <div class="h-full rounded bg-[#f85149]" style="width: {currentScenario.competitorPct}%"></div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-4 text-[12.5px]">
        <div class="rounded border border-[#3fb950]/45 bg-[#3fb950]/10 p-2.5">
          <div class="mb-1 font-mono text-[11px] font-bold uppercase text-[#3fb950]">✓ Bazel</div>
          <p class="m-0 text-muted-foreground"><GlossaryText text={currentScenario.bazelWhy} /></p>
        </div>
        <div class="rounded border border-border bg-background p-2.5">
          <div class="mb-1 font-mono text-[11px] font-bold uppercase text-[#f85149]">✕ GNU Make</div>
          <p class="m-0 text-muted-foreground"><GlossaryText text={currentScenario.makeFail} /></p>
        </div>
        <div class="rounded border border-border bg-background p-2.5">
          <div class="mb-1 font-mono text-[11px] font-bold uppercase text-[#e3b341]">△ CMake + Ninja</div>
          <p class="m-0 text-muted-foreground"><GlossaryText text={currentScenario.cmakeFail} /></p>
        </div>
        <div class="rounded border border-border bg-background p-2.5">
          <div class="mb-1 font-mono text-[11px] font-bold uppercase text-[#b392f0]">◈ Yocto / BitBake</div>
          <p class="m-0 text-muted-foreground"><GlossaryText text={currentScenario.yoctoFail} /></p>
        </div>
      </div>
    </div>

    <!-- At-a-glance Competitor Matrix -->
    <div class="overflow-x-auto rounded-md border border-border">
      <table class="w-full border-collapse text-left text-[12px]">
        <thead class="bg-card font-mono text-[11px] uppercase text-muted-foreground">
          <tr>
            <th class="border-b border-border px-2.5 py-2">Tool</th>
            <th class="border-b border-border px-2.5 py-2">Hermeticity</th>
            <th class="border-b border-border px-2.5 py-2">Caching</th>
            <th class="border-b border-border px-2.5 py-2">Change Pruning</th>
            <th class="border-b border-border px-2.5 py-2">Cross-Compile</th>
            <th class="border-b border-border px-2.5 py-2">Sweet Spot</th>
          </tr>
        </thead>
        <tbody>
          {#each TOOL_MATRIX as row (row.tool)}
            <tr class={row.highlight ? 'bg-primary/10 font-medium' : 'border-t border-border'}>
              <td class="px-2.5 py-2 font-mono {row.highlight ? 'text-primary font-bold' : ''}">{row.tool}</td>
              <td class="px-2.5 py-2 text-muted-foreground"><GlossaryText text={row.hermetic} /></td>
              <td class="px-2.5 py-2 text-muted-foreground"><GlossaryText text={row.cache} /></td>
              <td class="px-2.5 py-2 text-muted-foreground"><GlossaryText text={row.cutoff} /></td>
              <td class="px-2.5 py-2 text-muted-foreground"><GlossaryText text={row.cross} /></td>
              <td class="px-2.5 py-2 text-muted-foreground"><GlossaryText text={row.bestFor} /></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
