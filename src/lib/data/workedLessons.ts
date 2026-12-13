import type { AnimationVideoId, LessonId, SyntaxTask, VisualLabId } from '#lib/types/bazel';
import version from '/ivi-ecu-project/.bazelversion?raw';
import imagePkg from '/ivi-ecu-project/ivi/image/BUILD.bazel?raw';
import ipcBuild from '/ivi-ecu-project/ivi/ipc/BUILD.bazel?raw';
import clusterBuild from '/ivi-ecu-project/ivi/hmi/cluster_ui/BUILD.bazel?raw';
import alertDaemonBuild from '/ivi-ecu-project/ivi/daemons/alert_daemon/BUILD.bazel?raw';
import halBuild from '/ivi-ecu-project/ivi/hal/BUILD.bazel?raw';
import idlBuild from '/ivi-ecu-project/idl/BUILD.bazel?raw';
import simBuild from '/ivi-ecu-project/sim/ivi/BUILD.bazel?raw';
import silTest from '/ivi-ecu-project/sim/ivi/ivi_e2e_sil_test.cc?raw';
import eventsCodegenBzl from '/ivi-ecu-project/bzl/ivi_events_codegen.bzl?raw';
import sbomAspectBzl from '/ivi-ecu-project/bzl/sbom_aspect.bzl?raw';

type Stop = [label: string, detail: string];
type Lane = 0 | 1 | 2;
export type LessonDrawing =
  | { kind: 'process'; steps: Stop[] }
  | { kind: 'dependencies'; root: string; edges: Stop[] }
  | { kind: 'deployment'; machines: [machine: string, artifact: string, role: string][] }
  | { kind: 'sequence'; actors: [string, string, string]; messages: [Lane, Lane, string][] };

interface IllustratedCode {
  diagram: LessonDrawing;
  filename: string;
  code: string;
}

export interface WorkedLesson extends IllustratedCode {
  title: string;
  story: string;
  setup?: { instruction: string; commands: string };
  readFirst?: IllustratedCode & { heading: string };
  task: SyntaxTask;
  command: string;
  observe: string;
}

// Keep displayed project excerpts attached to the bundled source. Fail the
// prerender if a lesson's named start/end disappears instead of showing stale code.
function excerpt(source: string, first: string, last: string): string {
  const lines = source.split('\n');
  const start = lines.findIndex((line) => line.trimStart().startsWith(first));
  const end = lines.findIndex((line, i) => i >= start && line.trimStart().startsWith(last));
  if (start < 0 || end < start) throw new Error(`Missing lesson excerpt: ${first} ... ${last}`);
  const selected = lines.slice(start, end + 1);
  const indent = Math.min(...selected.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length));
  return selected.map((line) => line.slice(indent)).join('\n');
}

const demoTarget = '//ivi/image:ivi_demo';
const imageBundleTarget = '//ivi/image:ivi_system_bundle';
const alertDaemonTarget = '//ivi/daemons/alert_daemon';
const silTarget = '//sim/ivi:ivi_e2e_sil_test';
const testIvi = `bazelisk test ${silTarget}`;

export const VIDEO_LESSON: Record<AnimationVideoId, VisualLabId> = {
  'starlark-syntax-video': 'starlark-syntax',
  'skyframe-cutoff-video': 'skyframe-dags',
  'merkle-avalanche-video': 'hash-math-merkle',
  'cache-showdown-video': 'cache-comparison',
  'ccache-in-bazel-video': 'cache-comparison'
};

export const WORKED_LESSONS: Record<LessonId, WorkedLesson> = {
  'install-setup': {
    title: 'Give the number 26 a build address',
    story: 'No screens, cloud accounts or C++ tools yet. The whole recipe has one input file and one target. You can read it here or make the tiny project yourself.',
    setup: {
      instruction: 'In a macOS, Linux or WSL shell, make a fresh folder and its three starting files:',
      commands: `workshop="$(mktemp -d)" && cd "$workshop" &&\n  printf '%s\\n' '${version.trim()}' > .bazelversion &&\n  printf '%s\\n' 'module(name = "first_ivi")' > MODULE.bazel &&\n  printf '%s\\n' '26' > tire_psi.txt\npwd`
    },
    diagram: { kind: 'process', steps: [
      ['Input: tire_psi.txt', 'A plain text file containing 26.'],
      ['Recipe: filegroup', 'srcs lists the file; name gives the group an address.'],
      ['Target: //:alert_input', 'Ask Bazel for that address to get the existing file. No compiler is needed.']
    ] },
    filename: 'BUILD.bazel',
    code: 'filegroup(\n    name = "alert_input",\n    srcs = ["tire_psi.txt"],\n)',
    task: { answer: 'srcs', prompt: 'Write the attribute that lists the files in the group.', explanation: 'A rule call uses parentheses; name = supplies a named argument. Square brackets hold a list, here with just one file. The comma separates arguments.' },
    command: "bazelisk query 'labels(srcs, //:alert_input)'\nbazelisk build //:alert_input",
    observe: 'The query prints //:tire_psi.txt. The build succeeds, but there is no new program: this target groups a file that already exists. From the next chapter on, use the supplied ivi-ecu-project directory instead of this scratch folder.'
  },
  'command-execution-flow': {
    title: 'Follow the shared event description into a generated header',
    story: 'Switch to the supplied ivi-ecu-project. IVI means in-vehicle infotainment; an ECU is an electronic control unit, or computer in the car. This project’s MODULE.bazel brings in the C++ and Python rules. Its header target produces a new file rather than grouping an existing one.',
    diagram: { kind: 'process', steps: [
      ['Load the target', 'query reads the spec attribute of //idl:ivi_events_hdr.'],
      ['Inspect its action', 'aquery shows the generator, its JSON input and its promised header.'],
      ['Request the artifact', 'build makes bazel-bin/idl/ivi_events.h available.']
    ] },
    filename: 'shell',
    code: `bazelisk query 'labels(spec, //idl:ivi_events_hdr)'\nbazelisk aquery 'mnemonic("IviEventsCodegen", //idl:ivi_events_hdr)'\nbazelisk build //idl:ivi_events_hdr`,
    task: { answer: 'aquery', prompt: 'Which subcommand prints the planned generation action without running the generator?', explanation: 'mnemonic filters by the action’s name, IviEventsCodegen. The label selects the target whose actions to inspect.' },
    command: `bazelisk aquery 'mnemonic("IviEventsCodegen", //idl:ivi_events_hdr)'\nbazelisk build //idl:ivi_events_hdr\nhead bazel-bin/idl/ivi_events.h`,
    observe: 'In aquery, look for IviEventsCodegen and an output path ending in idl/ivi_events.h. After build, head can read the generated C++ in that file. An action listing alone is not evidence that the generator ran.'
  },
  'c4-blueprint': {
    title: 'Ask the build server where the results live',
    story: 'A short-lived command-line client talks to a longer-lived build server. Ask it for the project root and the configured output directory instead of guessing either path.',
    diagram: { kind: 'sequence', actors: ['IVI Dev', 'Bazel client', 'JVM daemon'], messages: [
      [0, 1, 'info bazel-bin'], [1, 2, 'lookup output path'], [2, 1, 'cached path'], [1, 0, 'print path']
    ] },
    filename: 'shell', code: 'bazel info workspace\nbazel info bazel-bin',
    task: { answer: 'bazel-bin', prompt: 'Write the info key for the configured binary & IVI image output directory.', explanation: 'bazel info asks the warm JVM daemon for workspace metadata. Built executables and ivi_system_bundle.tar land inside bazel-bin, never polluting Git.' },
    command: 'bazel info workspace\nbazel info bazel-bin',
    observe: 'The first line names the workspace and the second an output directory. Neither command builds the application.'
  },
  'internals-structure': {
    title: 'Read the alert service’s ingredient list',
    story: 'Start at the target at the top of the diagram. Find each named input in the rule call. The event bus is how the screen and service share messages in the simulation.',
    readFirst: {
      heading: 'First read the supplier: a C++ library',
      diagram: { kind: 'dependencies', root: '//ivi/ipc:event_bus', edges: [
        ['event_bus.cc', 'srcs: implementation to compile'],
        ['event_bus.h', 'hdrs: interface for the code using the bus'],
        ['//idl:ivi_events', 'deps: library exposing the header from the previous chapter']
      ] },
      filename: 'ivi/ipc/BUILD.bazel', code: ipcBuild.trim()
    },
    diagram: { kind: 'dependencies', root: alertDaemonTarget, edges: [
      ['alert_daemon.cc', 'srcs: polls sensors & deduplicates popups'],
      ['//ivi/ipc:event_bus', 'deps: typed IPC channel to HMI popups'],
      ['//ivi/hal:sensor_bridge', 'deps: approved sensor HAL interface']
    ] },
    filename: 'ivi/daemons/alert_daemon/BUILD.bazel',
    code: `${excerpt(alertDaemonBuild, 'ivi_component(', 'implementation_deps')}\n    # Remaining attributes omitted.\n)`,
    task: { answer: '"//ivi/hal:sensor_bridge"', prompt: 'Write the quoted label linking the alert service to the sensor bridge.', explanation: 'The text before the colon names the supplier’s package; the text after it names the target. The supplier’s visibility permits this consumer.' },
    command: `bazelisk query 'labels(deps, ${alertDaemonTarget})'\nbazelisk query --output=build //ivi/hal:hal_consumers`,
    observe: 'The daemon’s deps include sensor_bridge and event_bus. The package group lists the two daemons, ivi/image and sim/ivi, but not the screen packages.'
  },
  'build-encyclopedia': {
    title: 'Read the application bundle recipe',
    story: 'Read the four “needs” links next to the four labels under layers. The two screen programs make up the human-machine interface (HMI); the two daemons are background services.',
    readFirst: {
      heading: 'First follow one screen from a library to an installable program',
      diagram: { kind: 'process', steps: [
        [':cluster_ui', 'A library contains the screen logic. It has no entry point to launch.'],
        [':cluster_ui_bin', 'cc_binary joins the main program in srcs with the library in deps.'],
        [':cluster_ui_pkg', 'The layer pairs that binary with cluster_ui.service and gives it the install name cluster_ui.']
      ] },
      filename: 'ivi/hmi/cluster_ui/BUILD.bazel',
      code: `${excerpt(clusterBuild, 'cc_binary(', ')')}\n\n${excerpt(clusterBuild, 'ivi_pkg_layer(', ')')}`
    },
    diagram: { kind: 'dependencies', root: imageBundleTarget, edges: [
      ['//ivi/hmi/cluster_ui:cluster_ui_pkg', 'HMI component #1 + systemd unit'],
      ['//ivi/hmi/popup_overlay:popup_overlay_pkg', 'HMI component #2 + systemd unit'],
      ['//ivi/daemons/alert_daemon:alert_daemon_pkg', 'Background daemon #1 + unit'],
      ['//ivi/daemons/action_daemon:action_daemon_pkg', 'Background daemon #2 + unit']
    ] },
    filename: 'ivi/image/BUILD.bazel',
    code: `${excerpt(imagePkg, 'load("//bzl:ivi_image', 'load("//bzl:ivi_image')}\n\n${excerpt(imagePkg, 'ivi_system_image(', ')')}`,
    task: { answer: 'name = "ivi_system_bundle"', prompt: 'Write the name assignment that gives the integration target its address.', explanation: 'The target name is not a filename. This rule uses that name for two outputs: .tar and .manifest.json.' },
    command: `bazelisk build ${imageBundleTarget}\nbazelisk run //ivi/image:flash_ivi_target`,
    observe: 'Look under /opt/ivi/bin for cluster_ui, popup_overlay, alert_daemon and action_daemon. The archive also contains four service units, the event JSON and a manifest. Despite its name, flash_ivi_target only lists the archive and reads its manifest. It does not flash, sign or boot anything.'
  },
  'gateway-ecu-walkthrough': {
    title: 'Read one simulation two ways',
    story: 'First follow the messages over time. “Services” groups the alert and action daemons; “Screens” groups the popup and cluster. Then read the separate build diagram to see what the test must link. The programs exchange messages, not the BUILD file.',
    readFirst: {
      heading: 'At runtime: who sends the next message?',
      diagram: { kind: 'sequence', actors: ['Services', 'Event bus', 'Screens'], messages: [
        [0, 1, 'publish alert: 26 PSI'], [1, 2, 'popup reads alert'], [2, 1, 'ack + request 21°C'], [1, 0, 'process requests'], [0, 1, 'publish state: 21°C'], [1, 2, 'cluster reads state']
      ] },
      filename: 'sim/ivi/ivi_e2e_sil_test.cc',
      code: excerpt(silTest, 'hal.inject_tire_pressure(26);', 'assert(cluster.tpms_lamp_on());')
    },
    diagram: { kind: 'dependencies', root: silTarget, edges: [
      ['//ivi/daemons/alert_daemon', 'daemon pushing sensor alerts to HMI'],
      ['//ivi/hmi/popup_overlay', 'HMI popup displaying warning & capturing taps'],
      ['//ivi/daemons/action_daemon', 'daemon executing valid driver actions']
    ] },
    filename: 'sim/ivi/BUILD.bazel', code: excerpt(simBuild, 'cc_test(', ')'),
    task: { answer: '"//ivi/daemons/action_daemon"', prompt: 'Write the quoted label for the library that processes the driver’s requests.', explanation: 'Putting the label in deps makes this implementation available to the test. The C++ assertions above, not the deps list, check the result.' },
    command: `bazelisk run ${demoTarget}\n${testIvi} --test_output=all`,
    observe: 'The demo prints dashboard state. The test reports PASS after checking the popup, rejecting 99°C and finding the climate at 21°C with the warning lamp on. It uses simulated components in one process, not a physical display.'
  },
  'skyframe-dags': {
    title: 'Find the compile step before predicting a rebuild',
    story: 'The diagram models one edit with otherwise unchanged inputs. The local commands let you inspect the planned compilation and compare two test requests without editing any project files.',
    diagram: { kind: 'process', steps: [
      ['Change alert_daemon.cc', 'The previous compile result no longer matches these inputs.'],
      ['Obtain the object', 'Run the compiler or reuse a matching result. The popup source is independent.'],
      ['Compare downstream inputs', 'Same object bytes and link inputs: reuse is possible. Different bytes: look up or perform the changed link.']
    ] },
    filename: 'shell', code: `bazelisk aquery 'mnemonic("CppCompile", ${alertDaemonTarget})'\nbazelisk test //ivi/daemons/alert_daemon:alert_daemon_test`,
    task: { answer: 'CppCompile', prompt: 'Write the action mnemonic for turning alert_daemon.cc into an object file.', explanation: 'Filtering the action graph shows the compile action. It does not cause a recompilation.' },
    command: 'bazelisk test //ivi/daemons/alert_daemon:alert_daemon_test --subcommands\nbazelisk test //ivi/daemons/alert_daemon:alert_daemon_test --subcommands',
    observe: 'On an unchanged repeat with caching enabled, look for a cached test rather than a new compilation. This repeat shows reuse, not the result of a comment edit. A link can reuse its result after an edit only while all of its inputs still match.'
  },
  'starlark-syntax': {
    title: 'Connect the rule call to the action it registers',
    story: 'Instead of copying a table of event numbers into every component, give the generator one input and name its output. Match each of those arguments to a step in the diagram.',
    readFirst: {
      heading: 'What the caller writes in BUILD.bazel',
      diagram: { kind: 'process', steps: [
        ['Import the rule', 'load names its .bzl file and the definition to use.'],
        ['Declare the header target', 'name identifies the target, spec selects the JSON input, and out_header names the generated file.']
      ] },
      filename: 'idl/BUILD.bazel',
      code: `${excerpt(idlBuild, 'load("//bzl:ivi_events_codegen', 'load("//bzl:ivi_events_codegen')}\n\n${excerpt(idlBuild, 'ivi_events_codegen(', ')')}`
    },
    diagram: { kind: 'process', steps: [
      ['Supply inputs', 'ctx.file.spec is the JSON file from the rule call.'],
      ['Register the tool invocation', 'ctx.actions.run names the executable and its arguments. It plans the work rather than running Python now.'],
      ['Produce the output', 'The generator writes out_hdr, the declared header, during execution.']
    ] },
    filename: 'bzl/ivi_events_codegen.bzl',
    code: excerpt(eventsCodegenBzl, 'ctx.actions.run(', ')'),
    task: { answer: 'inputs = [ctx.file.spec]', prompt: 'Write the assignment that declares the JSON as an input of this action.', explanation: 'spec in the BUILD file supplies ctx.file.spec here. Including it in inputs lets Bazel track changes to the file when deciding whether the action result can be reused.' },
    command: 'bazelisk aquery \'mnemonic("IviEventsCodegen", //idl:ivi_events_hdr)\'',
    observe: 'Find idl/ivi_events.json among the inputs and ivi_events.h among the outputs. A different JSON input cannot simply reuse the old action result; consumers need new work only if their own inputs differ.'
  },
  'starlark-debug-lab': {
    title: 'Build the generator for the machine that runs it',
    story: 'Imagine a production build worker and a car with different CPUs. The worker must be able to launch the generator. Inspect how the project expresses that requirement even though its embedded configuration is only a simulation.',
    diagram: { kind: 'deployment', machines: [
      ['Execution platform', '//tools/codegen:gen_events', 'Runs the generator; it is a build tool, not a file to install on the dashboard.'],
      ['Target configuration', 'ivi_events.h', 'The dashboard libraries compile against this output. The demo still uses a host-compatible target.']
    ] },
    filename: 'bzl/ivi_events_codegen.bzl', code: excerpt(eventsCodegenBzl, '"_generator": attr.label(', '),'),
    task: { answer: 'cfg = "exec"', prompt: 'Write the assignment configuring the codegen executable for the host execution platform.', explanation: 'cfg = "exec" separates build tools (host CI workers) from target artifacts (IVI ARM64 binaries).' },
    command: 'bazelisk aquery \'mnemonic("IviEventsCodegen", //idl:ivi_events_hdr)\' --config=embedded',
    observe: 'Look for an execution-configured path containing -exec for gen_events and a distinct output path for the header. This is a plan for the build worker, not a board test.'
  },
  'cache-bwob': {
    title: 'Read a shared-cache policy',
    story: 'This example configuration is for a team that already has a remote cache. The address is a placeholder, not a service for this course. The local exercise needs no cloud account.',
    diagram: { kind: 'process', steps: [
      ['Look up the action', 'Ask the shared cache for a result matching this command and its inputs.'],
      ['On a hit', 'Reuse the result and download requested outputs and anything needed by local actions.'],
      ['On a miss', 'With no remote executor, build locally. This developer profile does not upload the local result.']
    ] },
    filename: '.bazelrc (remote cache + BwoB)',
    code: 'build:shared --remote_cache=grpcs://cache.example.invalid\nbuild:shared --remote_upload_local_results=false\nbuild:shared --remote_download_outputs=toplevel',
    task: { answer: '--remote_upload_local_results=false', prompt: 'Write the flag telling Bazel not to upload locally built results to the remote cache.', explanation: 'The left side, build:shared, defines a named configuration; --config=shared would select it. Server-side credentials, not this flag, must enforce who can write.' },
    command: `bazelisk build ${imageBundleTarget} --subcommands\nbazelisk build ${imageBundleTarget} --subcommands`,
    observe: 'Without a configured remote service, the first request can build locally or reuse your previous work. An unchanged repeat can report up-to-date without running the packer. This shows local reuse; it does not demonstrate a remote hit, remote execution or a particular speedup.'
  },
  'hash-math-merkle': {
    title: 'Same IVI C++ source, different optimization flag -> different cache key',
    story: 'One build compiles alert_daemon with -O2 for SIL testing; another compiles with -O3 for production IVI bench telemetry. Bazel hashes BOTH the Merkle Input Tree AND the Command flags.',
    diagram: { kind: 'process', steps: [
      ['Merkle Input Root', 'Sorted SHA-256 tree of source files & headers.'],
      ['Command description', 'Includes compiler arguments and environment.'],
      ['Action digest', 'Hashes the serialized action, which references the command and input-root digests.']
    ] },
    filename: 'shell', code: `bazel aquery 'mnemonic("CppCompile", ${alertDaemonTarget})' --copt=-O2\nbazel aquery 'mnemonic("CppCompile", ${alertDaemonTarget})' --copt=-O3`,
    task: { answer: '--copt=-O3', prompt: 'Write the Bazel option passing -O3 to C++ compilation.', explanation: 'Changing a compiler flag flips bits in CommandDigest, triggering a safe cache lookup under a distinct key.' },
    command: `bazel aquery 'mnemonic("CppCompile", ${alertDaemonTarget})' --copt=-O3`,
    observe: 'Inspect Command Line in aquery output to verify -O3 appears deterministically.'
  },
  'cache-comparison': {
    title: 'Which work can the cache remember?',
    story: 'A compiler cache can help compile C++. Bazel also knows about declared generation and packaging actions. Yocto’s shared state stores outputs of eligible tasks; it is a different unit of reuse.',
    diagram: { kind: 'process', steps: [
      ['Generate a header', 'An action runs the schema generator.'],
      ['Build the programs', 'Compile and link the code consuming that header.'],
      ['Pack the application', 'The packer is also a Bazel action; it is not a compiler invocation.']
    ] },
    filename: 'shell', code: `bazel build --disk_cache="$HOME/.cache/bazel-ivi-ecu" ${imageBundleTarget}`,
    task: { answer: '--disk_cache', prompt: 'Write the Bazel flag that stores non-compiler and compiler results on your local SSD.', explanation: 'Native Bazel caching covers C++ compiles, Python codegen, .tar packaging, and test passes without ccache sandbox holes.' },
    command: `bazel aquery 'mnemonic("IviImagePack", ${imageBundleTarget})'`,
    observe: 'The listing names IviImagePack and its outputs. It shows an action eligible for reuse, not that any particular cache served it.'
  },
  'embedded-toolchains': {
    title: 'Select a different source without editing the screen',
    story: 'Both choices implement sensor_bridge.h. Compare their configured sources. The “embedded” choice in this project is deliberately a host-compatible stub, not a cross-compiled board driver.',
    diagram: { kind: 'deployment', machines: [
      ['Host laptop SIL', 'virtual_sensors.cc', 'Default branch supplies deterministic simulated CAN & climate sensors.'],
      ['Host laptop, embedded profile', 'hw_can_sensor_stub.cc', 'The custom platform constraint matches //platforms:is_ivi_arm64. No physical sensor is attached.']
    ] },
    filename: 'ivi/hal/BUILD.bazel', code: excerpt(halBuild, 'srcs = select(', '}),'),
    task: { answer: '"//platforms:is_ivi_arm64"', prompt: 'Write the quoted condition label that selects the stub.', explanation: 'A select maps condition labels to attribute values. The default supplies the virtual source when the embedded condition does not match.' },
    command: `bazelisk cquery 'labels(srcs, //ivi/hal:sensor_bridge)' --config=sim\nbazelisk cquery 'labels(srcs, //ivi/hal:sensor_bridge)' --config=embedded`,
    observe: 'The first query names virtual_sensors.cc; the second names hw_can_sensor_stub.cc. This changes the bridge’s source, not the screen code. Neither query compiles or runs firmware.'
  },
  'extending-pro': {
    title: 'Follow two kinds of dependency into a parts record',
    story: 'Start at the demo program. Read exactly which attributes the aspect follows, then inspect one generated record. The example is not an inventory of everything in an operating system.',
    diagram: { kind: 'dependencies', root: 'ivi_sbom_aspect', edges: [
      ['deps', 'walks public library dependencies across HMI & daemons'],
      ['implementation_deps', 'also inspects private deps like //idl:ivi_events']
    ] },
    filename: 'bzl/sbom_aspect.bzl', code: excerpt(sbomAspectBzl, 'ivi_sbom_aspect = aspect(', ')'),
    task: { answer: '["deps", "implementation_deps"]', prompt: 'Write the list of two attribute names this aspect walks.', explanation: 'Listing implementation_deps lets it follow private implementation libraries as well as deps. Other attributes, including layers, are outside this traversal.' },
    command: `bazelisk build ${demoTarget} \\\n  --aspects=//bzl:sbom_aspect.bzl%ivi_sbom_aspect \\\n  --output_groups=sbom\ncat bazel-bin/ivi/image/ivi_demo.sbom.json`,
    observe: 'The demo record lists its target, rule kind, source files and dependency labels. It does not list the installed service units: those belong to the separate packaging graph.'
  },
  'make-parity-hil': {
    title: 'Hand over files, not a pretend bench result',
    story: 'The sample has a target named hil_release_bundle. Read its rule kind before assuming what that name means. A filegroup promises a collection of files, just like your first target.',
    diagram: { kind: 'process', steps: [
      ['Collect application artifacts', 'The filegroup selects the demo, archive outputs and generated header.'],
      ['Integrate for the device', 'Outside this example, the OS team combines compatible application binaries with its base system.'],
      ['Exercise a physical board', 'A bench owner records results for that integrated candidate. No filegroup performs this step.']
    ] },
    filename: 'ivi/image/BUILD.bazel', code: excerpt(imagePkg, 'filegroup(', ')'),
    task: { answer: '":ivi_system_bundle"', prompt: 'Write the quoted same-package label that brings the archive and manifest into the handoff.', explanation: 'The leading colon means “in this package”. The filegroup includes the files exposed by that target; it does not deploy them.' },
    command: 'bazelisk build //ivi/image:hil_release_bundle\nbazelisk cquery --output=files //ivi/image:hil_release_bundle',
    observe: 'Look for ivi_demo, ivi_system_bundle.tar, ivi_system_bundle.manifest.json and ivi_events.h. These are inputs to a possible handoff, not a board image or a HIL result.'
  },
  'release-lifecycle': {
    title: 'Change the builder for just one invocation',
    story: 'The first command is the baseline. For a real canary, choose a specific candidate Bazel release and set CANDIDATE to that version in the trial job. Do not edit the checked-in pin to conduct the experiment.',
    diagram: { kind: 'process', steps: [
      ['Pinned baseline', `.bazelversion asks Bazelisk for ${version.trim()}.`],
      ['Canary CI', 'Run USE_BAZEL_VERSION="$CANDIDATE" bazelisk test //... separately.'],
      ['Upgrade cleanly', 'Advance .bazelversion only after all IVI SIL tests & packaging checks pass.']
    ] },
    filename: 'shell', code: `bazelisk test ${silTarget}\nUSE_BAZEL_VERSION="\${CANDIDATE:?set a candidate version first}" bazelisk test ${silTarget}`,
    task: { answer: 'USE_BAZEL_VERSION', prompt: 'Write the environment variable that overrides Bazelisk’s selected version.', explanation: 'Placing the assignment before the command gives that process the override. It does not rewrite .bazelversion.' },
    command: `cat .bazelversion\nbazelisk --version\nbazelisk test ${silTarget}`,
    observe: 'With no environment override, the requested pin and reported Bazel version should agree. This checks only the baseline. A failed canary does not change the pin; compare the candidate test and packaging results separately.'
  },
  'ai-gated-migration': {
    title: 'Save a test receipt separately from a build receipt',
    story: 'A migration reviewer needs to know which checks the proposed recipe passed. Capture two invocations. The event file from one command cannot stand in for the other.',
    diagram: { kind: 'process', steps: [
      ['Test the behavior', 'Ask for the software test and save its events.'],
      ['Build the delivery', 'Request the bundle in a separate invocation with its own event file.'],
      ['Read each receipt', 'Look for the test status in the first, the bundle completion in the second. Neither is signed by this flag.']
    ] },
    filename: 'shell', code: `${testIvi} --build_event_json_file=test-events.json`,
    task: { answer: '--build_event_json_file', prompt: 'Write the flag that exports Build Event Protocol events as JSON.', explanation: 'This file records what this invocation reported. A testSummary can have a passing status even when Bazel reused a cached test result.' },
    command: `receipts="$(mktemp -d)"\n${testIvi} --build_event_json_file="$receipts/test.json"\nbazelisk build ${imageBundleTarget} --build_event_json_file="$receipts/bundle.json"\ngrep '"testSummary"' "$receipts/test.json"\ngrep '"buildFinished"' "$receipts/bundle.json"`,
    observe: 'Look for overallStatus PASSED for the named test. In the other file, check the buildFinished event and exit code. The C++ assertions explain what the test covers; BEP does not attest that a car was tested or that the archive was signed.'
  },
  'fleet-decision': {
    title: 'Present the evidence, then name the missing gate',
    story: 'Read the three commands as three claims: request the software test, build the delivery, inspect its contents. None of the commands produces a report from a vehicle.',
    diagram: { kind: 'process', steps: [
      ['Software evidence', 'The test checks the particular simulated low-tire and driver-action cases.'],
      ['Package evidence', 'The tar contains four programs, four service units, config and a file manifest.'],
      ['Decision', 'Hold promotion until the integrated candidate has the required board evidence and a rollback path.']
    ] },
    filename: 'shell', code: `${testIvi}\nbazelisk build ${imageBundleTarget}\nbazelisk run //ivi/image:flash_ivi_target`,
    task: { answer: '//ivi/image:ivi_system_bundle', prompt: 'Write the full label that produces the application archive.', explanation: 'test checks behavior, build produces files, and run launches the archive inspector. The inspector does not deploy anything.' },
    command: `${testIvi} --test_output=all\nbazelisk build ${imageBundleTarget}\nbazelisk run //ivi/image:flash_ivi_target`,
    observe: 'You can point to the passing test and the installed paths. You cannot point to a physical board result from these commands. Hold the fleet cutover, ask the bench owner for that candidate’s result, and retain the last approved image.'
  }
};
