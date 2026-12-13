<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { activateOnKey } from '#lib/a11y';

  import moduleBazel from '/ivi-ecu-project/MODULE.bazel?raw';
  import bazelrcRoot from '/ivi-ecu-project/.bazelrc?raw';
  import commonBazelrc from '/ivi-ecu-project/tools/bazelrc/common.bazelrc?raw';
  import platformsBuild from '/ivi-ecu-project/platforms/BUILD.bazel?raw';
  import eventsJson from '/ivi-ecu-project/idl/ivi_events.json?raw';
  import idlBuild from '/ivi-ecu-project/idl/BUILD.bazel?raw';
  import genEventsPy from '/ivi-ecu-project/tools/codegen/gen_events.py?raw';
  import eventsCodegenBzl from '/ivi-ecu-project/bzl/ivi_events_codegen.bzl?raw';
  import iviComponentBzl from '/ivi-ecu-project/bzl/ivi_component.bzl?raw';
  import iviImageBzl from '/ivi-ecu-project/bzl/ivi_image.bzl?raw';
  import packIviPy from '/ivi-ecu-project/tools/packager/pack_ivi_image.py?raw';
  import sbomAspectBzl from '/ivi-ecu-project/bzl/sbom_aspect.bzl?raw';
  import halBuild from '/ivi-ecu-project/ivi/hal/BUILD.bazel?raw';
  import halHdr from '/ivi-ecu-project/ivi/hal/sensor_bridge.h?raw';
  import ipcBuild from '/ivi-ecu-project/ivi/ipc/BUILD.bazel?raw';
  import ipcHdr from '/ivi-ecu-project/ivi/ipc/event_bus.h?raw';
  import alertBuild from '/ivi-ecu-project/ivi/daemons/alert_daemon/BUILD.bazel?raw';
  import alertCc from '/ivi-ecu-project/ivi/daemons/alert_daemon/alert_daemon.cc?raw';
  import alertService from '/ivi-ecu-project/ivi/daemons/alert_daemon/alert_daemon.service?raw';
  import actionBuild from '/ivi-ecu-project/ivi/daemons/action_daemon/BUILD.bazel?raw';
  import actionCc from '/ivi-ecu-project/ivi/daemons/action_daemon/action_daemon.cc?raw';
  import clusterBuild from '/ivi-ecu-project/ivi/hmi/cluster_ui/BUILD.bazel?raw';
  import clusterCc from '/ivi-ecu-project/ivi/hmi/cluster_ui/cluster_ui.cc?raw';
  import popupBuild from '/ivi-ecu-project/ivi/hmi/popup_overlay/BUILD.bazel?raw';
  import popupCc from '/ivi-ecu-project/ivi/hmi/popup_overlay/popup_overlay.cc?raw';
  import imageBuild from '/ivi-ecu-project/ivi/image/BUILD.bazel?raw';
  import imageMain from '/ivi-ecu-project/ivi/image/main.cc?raw';
  import flashIviPy from '/ivi-ecu-project/ivi/image/flash_ivi.py?raw';
  import simBuild from '/ivi-ecu-project/sim/ivi/BUILD.bazel?raw';
  import silTest from '/ivi-ecu-project/sim/ivi/ivi_e2e_sil_test.cc?raw';

  type SubView = 'architecture' | 'stepper';
  type NodeId =
    | 'bootstrap'
    | 'platforms'
    | 'idl-codegen'
    | 'bzl-macros'
    | 'hal'
    | 'ipc'
    | 'alert-daemon'
    | 'action-daemon'
    | 'cluster-ui'
    | 'popup-overlay'
    | 'image'
    | 'sil';

  interface ModuleNode {
    id: NodeId;
    label: string;
    pkg: string;
    badge: string;
    role: string;
    bazelConcepts: string[];
    runCmd: string;
    files: { name: string; code: string }[];
  }

  const NODES: Record<NodeId, ModuleNode> = {
    bootstrap: {
      id: 'bootstrap',
      label: 'Workspace Root',
      pkg: 'MODULE.bazel + .bazelrc',
      badge: 'Bzlmod MVS',
      role: 'Pins rules_cc, platforms, bazel_skylib, and rules_python via Bzlmod MVS and wires modular --config=sim / embedded / no_popup_filter flags.',
      bazelConcepts: ['MODULE.bazel + .bazelversion', 'Modular .bazelrc with try-import', '--incompatible_strict_action_env'],
      runCmd: 'cd ivi-ecu-project && bazel mod graph',
      files: [
        { name: 'MODULE.bazel', code: moduleBazel },
        { name: '.bazelrc', code: bazelrcRoot },
        { name: 'tools/bazelrc/common.bazelrc', code: commonBazelrc }
      ]
    },
    platforms: {
      id: 'platforms',
      label: 'Platforms & Flags',
      pkg: '//platforms',
      badge: 'select() + bool_flag',
      role: 'Models host_sim vs ivi_arm64_sim targets plus a typed Starlark bool_flag (enable_popup_filter) so variant switching never relies on CLI flag soup.',
      bazelConcepts: ['constraint_setting & constraint_value', 'platform() & config_setting()', 'Skylib bool_flag'],
      runCmd: 'bazel run //ivi/image:ivi_demo --config=embedded',
      files: [{ name: 'platforms/BUILD.bazel', code: platformsBuild }]
    },
    'idl-codegen': {
      id: 'idl-codegen',
      label: 'Shared IPC Schema & Codegen Rule',
      pkg: '//idl + //bzl:ivi_events_codegen.bzl',
      badge: 'Custom Rule + cfg="exec"',
      role: 'Compiles idl/ivi_events.json (Tire 26 PSI alert, Coolant Overheat, ACK & Climate limits) once into deterministic ivi_events.h so HMI UIs and daemons never drift.',
      bazelConcepts: ['Custom Starlark rule() + IviEventsInfo', 'cfg = "exec" host Python generator', 'ctx.actions.run + declare_file()'],
      runCmd: 'bazel aquery \'mnemonic("IviEventsCodegen", //idl:ivi_events_hdr)\'',
      files: [
        { name: 'bzl/ivi_events_codegen.bzl', code: eventsCodegenBzl },
        { name: 'idl/BUILD.bazel', code: idlBuild },
        { name: 'idl/ivi_events.json', code: eventsJson },
        { name: 'tools/codegen/gen_events.py', code: genEventsPy }
      ]
    },
    'bzl-macros': {
      id: 'bzl-macros',
      label: 'Macros, 1-Image Packager & Aspect',
      pkg: '//bzl + //tools/packager',
      badge: 'macro() + IviPackageInfo + aspect()',
      role: 'Defines ivi_component() Symbolic Macro for teams, ivi_pkg_layer/ivi_system_image (O(1) depsets packing .tar + manifest), and non-invasive ivi_sbom_aspect.',
      bazelConcepts: ['Bazel 8/9 Symbolic macro()', 'O(1) depset inside IviPackageInfo', 'Cross-cutting SBOM aspect()'],
      runCmd: 'bazel build //ivi/image:ivi_demo --aspects=//bzl:sbom_aspect.bzl%ivi_sbom_aspect --output_groups=sbom',
      files: [
        { name: 'bzl/ivi_image.bzl', code: iviImageBzl },
        { name: 'bzl/ivi_component.bzl', code: iviComponentBzl },
        { name: 'tools/packager/pack_ivi_image.py', code: packIviPy },
        { name: 'bzl/sbom_aspect.bzl', code: sbomAspectBzl }
      ]
    },
    hal: {
      id: 'hal',
      label: 'Vehicle Sensor HAL Firewall',
      pkg: '//ivi/hal:sensor_bridge',
      badge: 'package_group + select()',
      role: 'Models tire pressure and coolant temperature. select() chooses either virtual sensors or a host-compatible CAN stub. A package_group keeps the screen libraries from depending directly on this bridge.',
      bazelConcepts: ['package(default_visibility = private)', 'package_group() firewall', 'select() with //conditions:default'],
      runCmd: "bazel cquery 'labels(srcs, //ivi/hal:sensor_bridge)' --config=embedded",
      files: [
        { name: 'ivi/hal/BUILD.bazel', code: halBuild },
        { name: 'ivi/hal/sensor_bridge.h', code: halHdr }
      ]
    },
    ipc: {
      id: 'ipc',
      label: 'Typed IPC Event Bus',
      pkg: '//ivi/ipc:event_bus',
      badge: 'Daemons ↔ HMI',
      role: 'Carries SensorAlertMsg (daemons -> HMI), UserActionMsg (driver HMI taps -> daemons), and HmiStateSyncMsg against the shared generated ivi_events.h contract.',
      bazelConcepts: ['Header + static lib separation', 'Transitive generated header dep', 'Clean HMI/Daemon boundary'],
      runCmd: "bazel query 'rdeps(//ivi/..., //ivi/ipc:event_bus)'",
      files: [
        { name: 'ivi/ipc/BUILD.bazel', code: ipcBuild },
        { name: 'ivi/ipc/event_bus.h', code: ipcHdr }
      ]
    },
    'alert-daemon': {
      id: 'alert-daemon',
      label: 'Background Daemon #1: Alert Daemon',
      pkg: '//ivi/daemons/alert_daemon',
      badge: 'ivi_component + .service',
      role: 'Polls SensorBridge for external faults (e.g. Tire Pressure 26 PSI < 30 PSI), deduplicates repeated warnings via bool_flag, pushes popups to HMI, and exports :alert_daemon_pkg.',
      bazelConcepts: ['ivi_component() Symbolic Macro', 'select() on typed bool_flag', 'ivi_pkg_layer(bin + systemd_unit)'],
      runCmd: 'bazel test //ivi/daemons/alert_daemon:alert_daemon_test --config=no_popup_filter',
      files: [
        { name: 'ivi/daemons/alert_daemon/BUILD.bazel', code: alertBuild },
        { name: 'ivi/daemons/alert_daemon/alert_daemon.cc', code: alertCc },
        { name: 'ivi/daemons/alert_daemon/alert_daemon.service', code: alertService }
      ]
    },
    'action-daemon': {
      id: 'action-daemon',
      label: 'Background Daemon #2: Action Daemon',
      pkg: '//ivi/daemons/action_daemon',
      badge: 'Backend Command Handler',
      role: 'Receives driver UI taps from popup_overlay (Acknowledge, Set Climate 21C, Eco toggle), validates safe bounds (16..30C), updates HAL, and exports :action_daemon_pkg.',
      bazelConcepts: ['implementation_deps isolation', 'Separate standalone cc_binary daemon', 'systemd unit co-located'],
      runCmd: 'bazel test //ivi/daemons/action_daemon:action_daemon_test',
      files: [
        { name: 'ivi/daemons/action_daemon/BUILD.bazel', code: actionBuild },
        { name: 'ivi/daemons/action_daemon/action_daemon.cc', code: actionCc }
      ]
    },
    'cluster-ui': {
      id: 'cluster-ui',
      label: 'HMI Component #1: Cluster UI',
      pkg: '//ivi/hmi/cluster_ui',
      badge: 'Dashboard Gauges',
      role: 'Renders live tire PSI, TPMS warning lamp, climate target °C, and Eco indicator from HmiStateSyncMsg. Zero access to hardware HAL — depends only on //ivi/ipc:event_bus.',
      bazelConcepts: ['Isolated HMI build graph', 'Remains 100% cached on daemon edits', 'Exports :cluster_ui_pkg'],
      runCmd: 'bazel test //ivi/hmi/cluster_ui:cluster_ui_test',
      files: [
        { name: 'ivi/hmi/cluster_ui/BUILD.bazel', code: clusterBuild },
        { name: 'ivi/hmi/cluster_ui/cluster_ui.cc', code: clusterCc }
      ]
    },
    'popup-overlay': {
      id: 'popup-overlay',
      label: 'HMI Component #2: Popup Overlay',
      pkg: '//ivi/hmi/popup_overlay',
      badge: 'Alerts & Driver Input',
      role: 'Displays real-time error banners pushed by alert_daemon ("Tire Pressure Low: 26 PSI") and forwards driver tap actions (Acknowledge / Climate) to action_daemon.',
      bazelConcepts: ['Independent HMI binary + unit test', 'systemd unit & layer target', 'Zero hardware HAL dependency'],
      runCmd: 'bazel test //ivi/hmi/popup_overlay:popup_overlay_test',
      files: [
        { name: 'ivi/hmi/popup_overlay/BUILD.bazel', code: popupBuild },
        { name: 'ivi/hmi/popup_overlay/popup_overlay.cc', code: popupCc }
      ]
    },
    image: {
      id: 'image',
      label: '1-Image Packager & Closed-Loop Runner',
      pkg: '//ivi/image:ivi_system_bundle',
      badge: '1 Deterministic Tarball',
      role: 'Collects all 4 component layers (:cluster_ui_pkg, :popup_overlay_pkg, :alert_daemon_pkg, :action_daemon_pkg) + systemd units + ivi_events.json into ONE deterministic .tar + SHA-256 manifest, plus :flash_ivi_target.',
      bazelConcepts: ['ivi_system_image() single bundle', 'bazel build (archive) vs bazel run (inspect)', 'Isolated linkstamp (--stamp)'],
      runCmd: 'bazel build //ivi/image:ivi_system_bundle && bazel run //ivi/image:flash_ivi_target',
      files: [
        { name: 'ivi/image/BUILD.bazel', code: imageBuild },
        { name: 'ivi/image/main.cc', code: imageMain },
        { name: 'ivi/image/flash_ivi.py', code: flashIviPy }
      ]
    },
    sil: {
      id: 'sil',
      label: 'Closed-Loop IVI SIL Suite',
      pkg: '//sim/ivi:ivi_e2e_sil_test',
      badge: 'End-to-End SIL',
      role: 'Checks the simulated loop: a 26 PSI reading reaches the popup, the driver requests 21°C, and the action service updates the state read by the cluster.',
      bazelConcepts: ['Hermetic multi-component bazel test //...', 'tags = ["sil"] & size = "small"', 'Cached pass results'],
      runCmd: 'bazel test //sim/ivi:ivi_e2e_sil_test --test_output=all',
      files: [
        { name: 'sim/ivi/BUILD.bazel', code: simBuild },
        { name: 'sim/ivi/ivi_e2e_sil_test.cc', code: silTest }
      ]
    }
  };

  interface BuildStep {
    step: number;
    title: string;
    goal: string;
    nodeId: NodeId;
    filename?: string;
    cmd: string;
    output: string;
  }

  const STEPS: BuildStep[] = [
    {
      step: 1,
      title: 'Bootstrap Workspace (.bazelversion + MODULE.bazel + .bazelrc)',
      goal: 'Pin Bazel 9.3.3, declare rules_cc / platforms / bazel_skylib / rules_python via Bzlmod MVS, and enforce --incompatible_strict_action_env.',
      nodeId: 'bootstrap',
      cmd: 'cd ivi-ecu-project && bazel mod graph',
      output: `ivi_ecu@1.0.0\n├───rules_cc@0.2.17\n├───platforms@1.0.0\n├───bazel_skylib@1.8.2\n└───rules_python@1.7.0`
    },
    {
      step: 2,
      title: 'Model IVI Platforms & Alert Filter Flag (//platforms)',
      goal: 'Declare ivi_target constraints (host_sim vs ivi_arm64_sim) and bool_flag(enable_popup_filter) so variants never use --define flag soup.',
      nodeId: 'platforms',
      cmd: "bazel query '//platforms:all'",
      output: `//platforms:ivi_target\n//platforms:target_host_sim\n//platforms:target_ivi_arm64\n//platforms:host_sim\n//platforms:ivi_arm64_sim\n//platforms:enable_popup_filter`
    },
    {
      step: 3,
      title: 'Generate Shared IPC Header for HMI & Daemons (//bzl + //idl)',
      goal: 'Run ivi_events_codegen() with cfg="exec" so Python generates ivi_events.h on the host CI machine even when cross-compiling IVI binaries.',
      nodeId: 'idl-codegen',
      cmd: 'bazel aquery \'mnemonic("IviEventsCodegen", //idl:ivi_events_hdr)\'',
      output: `action 'Generating IVI ECU IPC header idl/ivi_events.h'\n  Mnemonic: IviEventsCodegen\n  Inputs: [idl/ivi_events.json, bazel-out/...-exec/bin/tools/codegen/gen_events]\n  Outputs: [bazel-out/...-fastbuild/bin/idl/ivi_events.h]`
    },
    {
      step: 4,
      title: 'Lock Sensor HAL Firewall & select() (//ivi/hal)',
      goal: 'Guard //ivi/hal:sensor_bridge via package_group(hal_consumers) so HMI packages cannot read raw hardware, and swap virtual_sensors.cc vs hw_can_sensor_stub.cc cleanly.',
      nodeId: 'hal',
      cmd: "bazel cquery 'labels(srcs, //ivi/hal:sensor_bridge)' --config=embedded",
      output: `//ivi/hal:hw_can_sensor_stub.cc (null)`
    },
    {
      step: 5,
      title: 'Build Independent HMI UIs & Background Daemons With Symbolic Macros',
      goal: 'cluster_ui, popup_overlay, alert_daemon & action_daemon each declare an ivi_component() + colocated test + systemd .service + ivi_pkg_layer().',
      nodeId: 'alert-daemon',
      cmd: 'bazel test //ivi/...',
      output: `//ivi/daemons/action_daemon:action_daemon_test   PASSED in 0.2s\n//ivi/daemons/alert_daemon:alert_daemon_test     PASSED in 0.2s\n//ivi/hmi/cluster_ui:cluster_ui_test             PASSED in 0.2s\n//ivi/hmi/popup_overlay:popup_overlay_test       PASSED in 0.2s`
    },
    {
      step: 6,
      title: 'Run Closed-Loop IVI SIL & Pack ALL Components into 1 Image',
      goal: 'Check the 26 PSI warning and driver response in software, then pack the four programs and service units into ivi_system_bundle.tar. The inspector does not boot or flash a device.',
      nodeId: 'image',
      filename: 'ivi/image/BUILD.bazel',
      cmd: 'bazel test //sim/ivi:ivi_e2e_sil_test --test_output=all && bazel build //ivi/image:ivi_system_bundle && bazel run //ivi/image:flash_ivi_target',
      output: `[PASS] ivi_e2e_sil_test (Sensor 26 PSI -> AlertDaemon -> PopupOverlay -> ActionDaemon -> ClusterUi)\n[flash_ivi_target] Verified 9 components in ivi_system_bundle.tar:\n  /opt/ivi/bin/{action_daemon, alert_daemon, cluster_ui, popup_overlay}\n  /etc/systemd/system/*.service + /etc/ivi/ivi_events.json + /etc/ivi/manifest.json`
    },
    {
      step: 7,
      title: 'Collect dependency records from the demo target',
      goal: 'Attach ivi_sbom_aspect to the demo and follow deps and implementation_deps without editing BUILD.bazel. This inventory does not traverse the archive’s layers.',
      nodeId: 'bzl-macros',
      filename: 'bzl/sbom_aspect.bzl',
      cmd: 'bazel build //ivi/image:ivi_demo --aspects=//bzl:sbom_aspect.bzl%ivi_sbom_aspect --output_groups=sbom',
      output: `Aspect //bzl:sbom_aspect.bzl%ivi_sbom_aspect of //ivi/image:ivi_demo:\n  bazel-bin/ivi/hmi/cluster_ui/cluster_ui.sbom.json\n  bazel-bin/ivi/hmi/popup_overlay/popup_overlay.sbom.json\n  bazel-bin/ivi/daemons/alert_daemon/alert_daemon.sbom.json\n  bazel-bin/ivi/daemons/action_daemon/action_daemon.sbom.json\n  bazel-bin/ivi/hal/sensor_bridge.sbom.json`
    }
  ];

  let view = $state<SubView>('architecture');
  let selectedNode = $state<NodeId>('image');
  let fileIdx = $state<number>(0);
  let stepIdx = $state<number>(0);

  const activeNode = $derived(NODES[selectedNode]);
  const activeFile = $derived(activeNode.files[fileIdx] ?? activeNode.files[0]);
  const activeStep = $derived(STEPS[stepIdx] ?? STEPS[0]);
  const stepFile = $derived.by(() => {
    const files = NODES[activeStep.nodeId].files;
    if (!activeStep.filename) return files[0];
    const file = files.find((f) => f.name === activeStep.filename);
    if (!file) throw new Error(`Unknown source for IVI step ${activeStep.step}: ${activeStep.filename}`);
    return file;
  });

  function selectNode(id: NodeId): void {
    selectedNode = id;
    fileIdx = 0;
  }

  function strokeFor(id: NodeId, base: string): string {
    return selectedNode === id ? '#ffffff' : base;
  }
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" variant={view === 'architecture' ? 'default' : 'outline'} onclick={() => (view = 'architecture')}>
        1. Interactive IVI Component & 1-Image Architecture
      </Button>
      <Button type="button" size="sm" variant={view === 'stepper' ? 'default' : 'outline'} onclick={() => (view = 'stepper')}>
        2. 7-Step Build From Scratch (Zero → 1 IVI Image)
      </Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-emerald-500/50 bg-emerald-500/15 text-emerald-400">
      Verified on Bazel 9.3.3 · ivi-ecu-project/
    </Badge>
  </div>

  {#if view === 'architecture'}
    <!-- Interactive Multi-Component IVI ECU + 1-Image Bazel Package Diagram -->
    <svg viewBox="0 0 920 358" class="block h-auto w-full select-none" role="img" aria-label="Greenfield Automotive IVI ECU Bazel multi-component and 1-image architecture diagram">
      <text x="16" y="18" fill="#94a3b8" font-size="10.5" font-family="monospace" font-weight="700">BAZEL INFRASTRUCTURE LAYER (CLICK ANY PACKAGE TO INSPECT REAL CODE)</text>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Workspace Root MODULE.bazel and .bazelrc" onclick={() => selectNode('bootstrap')} onkeydown={activateOnKey(() => selectNode('bootstrap'))}>
        <rect x="16" y="26" width="208" height="46" rx="6" fill="rgba(179,146,240,0.14)" stroke={strokeFor('bootstrap', '#b392f0')} stroke-width={selectedNode === 'bootstrap' ? '2.4' : '1.5'} />
        <text x="28" y="45" fill="#b392f0" font-size="11" font-family="monospace" font-weight="700">MODULE.bazel + .bazelrc</text>
        <text x="28" y="61" fill="#cbd5e1" font-size="10">Bzlmod MVS · --config=sim/embedded</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Platforms and typed bool_flag" onclick={() => selectNode('platforms')} onkeydown={activateOnKey(() => selectNode('platforms'))}>
        <rect x="240" y="26" width="208" height="46" rx="6" fill="rgba(227,179,65,0.14)" stroke={strokeFor('platforms', '#e3b341')} stroke-width={selectedNode === 'platforms' ? '2.4' : '1.5'} />
        <text x="252" y="45" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">//platforms</text>
        <text x="252" y="61" fill="#cbd5e1" font-size="10">host_sim · ivi_arm64 · bool_flag</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="IDL and custom Starlark codegen rule" onclick={() => selectNode('idl-codegen')} onkeydown={activateOnKey(() => selectNode('idl-codegen'))}>
        <rect x="464" y="26" width="212" height="46" rx="6" fill="rgba(76,154,255,0.16)" stroke={strokeFor('idl-codegen', '#4c9aff')} stroke-width={selectedNode === 'idl-codegen' ? '2.4' : '1.5'} />
        <text x="476" y="45" fill="#4c9aff" font-size="11" font-family="monospace" font-weight="700">//idl + ivi_events_codegen</text>
        <text x="476" y="61" fill="#cbd5e1" font-size="10">Python cfg="exec" → ivi_events.h</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Macros, Packager and SBOM Aspect" onclick={() => selectNode('bzl-macros')} onkeydown={activateOnKey(() => selectNode('bzl-macros'))}>
        <rect x="692" y="26" width="212" height="46" rx="6" fill="rgba(63,185,80,0.14)" stroke={strokeFor('bzl-macros', '#3fb950')} stroke-width={selectedNode === 'bzl-macros' ? '2.4' : '1.5'} />
        <text x="704" y="45" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">//bzl: Macros & Packager</text>
        <text x="704" y="61" fill="#cbd5e1" font-size="10">ivi_component · ivi_system_image</text>
      </g>

      <!-- Left External Sensors + HAL -->
      <rect x="16" y="102" width="144" height="68" rx="6" fill="#18202c" stroke="#3b82f6" stroke-width="1.5" stroke-dasharray="4 3" />
      <text x="88" y="123" text-anchor="middle" fill="#60a5fa" font-size="11" font-family="monospace" font-weight="700">External Sensors</text>
      <text x="88" y="140" text-anchor="middle" fill="#cbd5e1" font-size="10">Tire: 26 PSI (Low)</text>
      <text x="88" y="156" text-anchor="middle" fill="#94a3b8" font-size="9.5">Engine: 112 C · Door</text>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Sensor HAL bridge" onclick={() => selectNode('hal')} onkeydown={activateOnKey(() => selectNode('hal'))}>
        <rect x="16" y="186" width="144" height="82" rx="6" fill="rgba(248,81,73,0.14)" stroke={strokeFor('hal', '#f85149')} stroke-width={selectedNode === 'hal' ? '2.4' : '1.6'} />
        <text x="26" y="205" fill="#f85149" font-size="10.5" font-family="monospace" font-weight="700">//ivi/hal</text>
        <text x="26" y="222" fill="#fff" font-size="11.5" font-weight="600">:sensor_bridge</text>
        <text x="26" y="239" fill="#cbd5e1" font-size="9.5">select() + firewall</text>
        <text x="26" y="254" fill="#94a3b8" font-size="9">No HMI access!</text>
      </g>

      <line x1="88" y1="170" x2="88" y2="186" stroke="#60a5fa" stroke-width="2" />
      <line x1="160" y1="215" x2="194" y2="146" stroke="#f85149" stroke-width="1.8" />
      <line x1="160" y1="230" x2="466" y2="146" stroke="#f85149" stroke-width="1.4" stroke-dasharray="3 3" />

      <!-- Central IVI ECU Multi-Component Container -->
      <rect x="190" y="88" width="542" height="258" rx="10" fill="rgba(15,23,42,0.75)" stroke="#334155" stroke-width="1.8" />
      <text x="206" y="106" fill="#e2e8f0" font-size="11" font-family="monospace" font-weight="700">INDEPENDENT IVI COMPONENTS (//ivi/...) → PACKAGED INTO 1 IMAGE</text>

      <!-- Daemons Row -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Background Alert Daemon" onclick={() => selectNode('alert-daemon')} onkeydown={activateOnKey(() => selectNode('alert-daemon'))}>
        <rect x="206" y="116" width="242" height="58" rx="6" fill="rgba(227,179,65,0.14)" stroke={strokeFor('alert-daemon', '#e3b341')} stroke-width={selectedNode === 'alert-daemon' ? '2.4' : '1.6'} />
        <text x="218" y="135" fill="#e3b341" font-size="10.5" font-family="monospace" font-weight="700">//ivi/daemons/alert_daemon</text>
        <text x="218" y="151" fill="#fff" font-size="11" font-weight="600">Daemon #1: Sensor → Popup Push</text>
        <text x="218" y="166" fill="#94a3b8" font-size="9.5">bool_flag dedup · + .service · + _pkg</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Background Action Daemon" onclick={() => selectNode('action-daemon')} onkeydown={activateOnKey(() => selectNode('action-daemon'))}>
        <rect x="468" y="116" width="248" height="58" rx="6" fill="rgba(227,179,65,0.14)" stroke={strokeFor('action-daemon', '#e3b341')} stroke-width={selectedNode === 'action-daemon' ? '2.4' : '1.6'} />
        <text x="480" y="135" fill="#e3b341" font-size="10.5" font-family="monospace" font-weight="700">//ivi/daemons/action_daemon</text>
        <text x="480" y="151" fill="#fff" font-size="11" font-weight="600">Daemon #2: Driver Tap Handler</text>
        <text x="480" y="166" fill="#94a3b8" font-size="9.5">ACK / Climate 21C · + .service · + _pkg</text>
      </g>

      <!-- Shared IPC Event Bus -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Shared IPC Event Bus" onclick={() => selectNode('ipc')} onkeydown={activateOnKey(() => selectNode('ipc'))}>
        <rect x="206" y="186" width="510" height="32" rx="5" fill="rgba(76,154,255,0.16)" stroke={strokeFor('ipc', '#4c9aff')} stroke-width={selectedNode === 'ipc' ? '2.2' : '1.4'} />
        <text x="461" y="206" text-anchor="middle" fill="#7cc0ff" font-size="10.5" font-family="monospace" font-weight="700">//ivi/ipc:event_bus (Typed Alerts & Driver Actions via generated idl/ivi_events.h)</text>
      </g>

      <!-- HMI Components Row -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="HMI Cluster UI" onclick={() => selectNode('cluster-ui')} onkeydown={activateOnKey(() => selectNode('cluster-ui'))}>
        <rect x="206" y="230" width="242" height="58" rx="6" fill="rgba(63,185,80,0.16)" stroke={strokeFor('cluster-ui', '#3fb950')} stroke-width={selectedNode === 'cluster-ui' ? '2.4' : '1.6'} />
        <text x="218" y="249" fill="#3fb950" font-size="10.5" font-family="monospace" font-weight="700">//ivi/hmi/cluster_ui</text>
        <text x="218" y="265" fill="#fff" font-size="11" font-weight="600">HMI #1: Gauges & TPMS Lamp</text>
        <text x="218" y="280" fill="#94a3b8" font-size="9.5">26 PSI · Climate 21C · + .service · + _pkg</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="HMI Popup Overlay" onclick={() => selectNode('popup-overlay')} onkeydown={activateOnKey(() => selectNode('popup-overlay'))}>
        <rect x="468" y="230" width="248" height="58" rx="6" fill="rgba(63,185,80,0.16)" stroke={strokeFor('popup-overlay', '#3fb950')} stroke-width={selectedNode === 'popup-overlay' ? '2.4' : '1.6'} />
        <text x="480" y="249" fill="#3fb950" font-size="10.5" font-family="monospace" font-weight="700">//ivi/hmi/popup_overlay</text>
        <text x="480" y="265" fill="#fff" font-size="11" font-weight="600">HMI #2: Alert Banner + Touch Tap</text>
        <text x="480" y="280" fill="#94a3b8" font-size="9.5">Shows error · Sends tap · + _pkg</text>
      </g>

      <!-- Single Image Packager Bar -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="1 Deterministic IVI System Image Bundle" onclick={() => selectNode('image')} onkeydown={activateOnKey(() => selectNode('image'))}>
        <rect x="206" y="298" width="510" height="40" rx="6" fill="rgba(179,146,240,0.2)" stroke={strokeFor('image', '#b392f0')} stroke-width={selectedNode === 'image' ? '2.6' : '1.8'} />
        <text x="220" y="317" fill="#d2a8ff" font-size="11" font-family="monospace" font-weight="700">1 IMAGE → //ivi/image:ivi_system_bundle (.tar + manifest)</text>
        <text x="220" y="331" fill="#cbd5e1" font-size="9.5">Packs /opt/ivi/bin/{'{cluster_ui,popup_overlay,alert_daemon,action_daemon}'} + 4 .service units + :flash_ivi_target</text>
      </g>

      <!-- IPC vertical links -->
      <line x1="327" y1="174" x2="327" y2="186" stroke="#e3b341" stroke-width="1.6" />
      <line x1="592" y1="174" x2="592" y2="186" stroke="#e3b341" stroke-width="1.6" />
      <line x1="327" y1="218" x2="327" y2="230" stroke="#3fb950" stroke-width="1.6" />
      <line x1="592" y1="218" x2="592" y2="230" stroke="#3fb950" stroke-width="1.6" />

      <!-- Right SIL Test Harness -->
      <line x1="732" y1="205" x2="754" y2="205" stroke="#3fb950" stroke-width="2" />
      <rect x="754" y="102" width="150" height="72" rx="6" fill="#18202c" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3" />
      <text x="829" y="123" text-anchor="middle" fill="#38bdf8" font-size="11" font-family="monospace" font-weight="700">Driver Touch</text>
      <text x="829" y="140" text-anchor="middle" fill="#cbd5e1" font-size="10">1. Tap Acknowledge</text>
      <text x="829" y="156" text-anchor="middle" fill="#cbd5e1" font-size="10">2. Set Climate 21C</text>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Closed-Loop IVI SIL Test Suite" onclick={() => selectNode('sil')} onkeydown={activateOnKey(() => selectNode('sil'))}>
        <rect x="754" y="190" width="150" height="148" rx="6" fill="rgba(63,185,80,0.14)" stroke={strokeFor('sil', '#3fb950')} stroke-width={selectedNode === 'sil' ? '2.4' : '1.6'} />
        <text x="829" y="213" text-anchor="middle" fill="#3fb950" font-size="10.5" font-family="monospace" font-weight="700">//sim/ivi</text>
        <text x="829" y="232" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">:ivi_e2e_sil_test</text>
        <text x="829" y="254" text-anchor="middle" fill="#cbd5e1" font-size="9.5">26 PSI Fault →</text>
        <text x="829" y="270" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Popup Banner →</text>
        <text x="829" y="286" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Driver Tap 21C →</text>
        <text x="829" y="302" text-anchor="middle" fill="#3fb950" font-size="9.5">Cluster Updated!</text>
        <text x="829" y="322" text-anchor="middle" fill="#e3b341" font-size="9">+ Rejects 99C Bad Input</text>
      </g>
    </svg>

    <!-- Selected Package Inspector -->
    <div class="mt-3 space-y-3">
      <div class="rounded border border-l-[3px] border-border border-l-primary bg-card p-3">
        <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong class="text-[14px]">{activeNode.label}</strong>
            <code class="ml-2 font-mono text-[12px] text-primary">{activeNode.pkg}</code>
          </div>
          <Badge variant="outline" class="font-mono text-[10.5px]">{activeNode.badge}</Badge>
        </div>
        <p class="mt-0 mb-2 text-[13px] text-muted-foreground"><GlossaryText text={activeNode.role} /></p>
        <div class="mb-2 flex flex-wrap items-center gap-1.5">
          {#each activeNode.bazelConcepts as concept (concept)}
            <Badge variant="secondary" class="font-mono text-[10.5px]">{concept}</Badge>
          {/each}
        </div>
        <div class="rounded bg-background px-2.5 py-1.5 font-mono text-[11.5px] text-emerald-400">
          $ {activeNode.runCmd}
        </div>
      </div>

      <div>
        <div class="mb-2 flex flex-wrap gap-1.5">
          {#each activeNode.files as f, i (f.name)}
            <Button type="button" size="sm" variant={fileIdx === i ? 'default' : 'outline'} class="font-mono text-[11.5px]" onclick={() => (fileIdx = i)}>
              {f.name}
            </Button>
          {/each}
        </div>
        <CodeBlock filename="ivi-ecu-project/{activeFile.name}" code={activeFile.code} variant="good" />
      </div>
    </div>
  {:else}
    <!-- 7-STEP ZERO-TO-PRO BUILD WALKTHROUGH -->
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap gap-1">
        {#each STEPS as s, i (s.step)}
          <Button type="button" size="sm" variant={stepIdx === i ? 'default' : 'outline'} class="font-mono text-[11.5px]" onclick={() => (stepIdx = i)}>
            Step {s.step}
          </Button>
        {/each}
      </div>
      <div class="flex gap-1.5">
        <Button type="button" size="sm" variant="outline" onclick={() => (stepIdx = Math.max(0, stepIdx - 1))} disabled={stepIdx === 0}>← Prev</Button>
        <Button type="button" size="sm" variant="outline" onclick={() => (stepIdx = Math.min(STEPS.length - 1, stepIdx + 1))} disabled={stepIdx === STEPS.length - 1}>Next →</Button>
      </div>
    </div>

    <div class="mb-3 rounded border border-l-[3px] border-border border-l-[#3fb950] bg-card p-3.5">
      <div class="mb-1 font-mono text-[11px] uppercase text-[#3fb950]">Step {activeStep.step} of {STEPS.length}</div>
      <strong class="block text-[15px]">{activeStep.title}</strong>
      <p class="mt-1 mb-0 text-[13px] text-muted-foreground"><GlossaryText text={activeStep.goal} /></p>
    </div>

    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <CodeBlock filename="ivi-ecu-project/{stepFile.name}" code={stepFile.code} variant="good" />
      <div class="space-y-3">
        <CodeBlock filename="Run Command" code={activeStep.cmd} variant="neutral" />
        <CodeBlock filename="Example output (abridged)" code={activeStep.output} variant="good" />
      </div>
    </div>
  {/if}
</div>
