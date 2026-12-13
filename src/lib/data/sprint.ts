import type { SprintStep } from '#lib/types/bazel';

export const SKIP_LIST = [
  { topic: 'Legacy WORKSPACE syntax', reason: 'The example uses MODULE.bazel. Learn one way to declare external dependencies before comparing older ones.' },
  { topic: 'Rebuilding the Linux kernel', reason: 'Our deliverable is application software. The operating-system team still owns the kernel and board support.' },
  { topic: 'Memorizing every flag', reason: 'Read one command for one question. Keep shared settings in .bazelrc and look up the rest.' },
  { topic: 'Operating a remote execution service', reason: 'Understand what a cache stores and what a worker runs before provisioning either.' }
];

// IDs are bookmarks and persisted progress keys, not display titles.
export const SPRINT_STEPS: SprintStep[] = [
  {
    id: 'd0-install-setup', lessonId: 'install-setup', level: 1, blockNumber: 1,
    roles: ['developer', 'architect', 'lead'], day: 1, durationLabel: '30 min',
    title: 'What can I build from an empty folder?',
    picture: { kind: 'flow', nodes: [['sensor', '26 PSI'], ['file', 'tire_psi.txt'], ['label', '//:alert_input']],
      arrows: ['save in', 'name it'], takeaway: 'A filegroup gives the tire reading a Bazel name. Nothing gets compiled.' },
    story: 'A tire sensor reports 26 pounds per square inch (PSI). We want the dashboard to warn the driver that the tire is low. Bazel builds the software for that job; it doesn’t read the sensor. We’ll start with just the reading: a file containing the number 26.',
    visualGoal: 'Make a Bazel project, name one input, and build it without a compiler.',
    concepts: [
      ['A build turns inputs into something you can use', 'For a dashboard, the inputs might be program text and pictures. A compiler translates program text into machine instructions; a linker joins compiled pieces into a program. Bazel is neither tool. It decides which tools and files are needed for the thing you asked for.'],
      ['Give the builder a starting place', 'A workspace is the project directory. Put MODULE.bazel at its root to identify the project as a module. The separate .bazelversion file tells Bazelisk, the launcher, which version of Bazel to run. Pinning the launcher’s choice does not pin a C++ compiler.'],
      ['Name one thing before doing any work', 'BUILD.bazel describes targets in a directory called a package. A target is something Bazel can refer to by name. Read filegroup as “group these files”, name as “call the group this”, and srcs as “here are its inputs”. In //:alert_input, // begins at the workspace root and the part after : names the target.']
    ],
    prediction: 'Will building a group that contains only a text file produce a dashboard program?',
    handoff: 'You can name a thing to build. Next, ask Bazel to show its plan for a target that actually creates a new file.',
    labLinks: [{ labId: 'install-setup', label: 'Install Bazelisk for your operating system or configure your editor' }],
    patternIds: [],
    gateQuestion: {
      prompt: 'The query lists //:tire_psi.txt and the build succeeds. What did Bazel do?',
      options: ['Compiled a tire-warning program', 'Found the file named by the target; no compile step was needed', 'Read tire pressure from a real wheel'],
      correctIndex: 1, explanation: 'A filegroup can expose an existing file as its result. Nothing in that recipe asks for a compiler, sensor, or screen.'
    }
  },
  {
    id: 'd0-command-flow-why-bazel', lessonId: 'command-execution-flow', level: 1, blockNumber: 2,
    roles: ['developer', 'architect', 'lead'], day: 1, durationLabel: '40 min',
    title: 'How does a recipe become a file?',
    picture: { kind: 'flow', nodes: [['file', 'ivi_events.json'], ['tool', 'Generator'], ['code', 'ivi_events.h']],
      arrows: ['input to', 'writes'], takeaway: 'aquery shows the plan. build asks for the header.' },
    story: 'The warning service and the screen need to agree on what “tire low” means. The supplied dashboard project keeps those definitions in one JSON file. Instead of copying them by hand, ask Bazel for a C++ header made from that file.',
    visualGoal: 'Distinguish a target from an action and an artifact by inspecting the event-header generator.',
    concepts: [
      ['Loading: read the recipe', 'A rule is a kind of recipe. Calling the rule in BUILD.bazel declares a target with its own name and ingredients. Bazel follows the named dependencies to construct a graph. A dependency arrow means “needs”, not “runs next”. Use query to see those target relationships before selecting a platform.'],
      ['Analysis: plan the work', 'Bazel combines a target with build settings to make a configured target. cquery shows that view, including selected alternatives. The rule then describes actions: one tool invocation, its inputs, and the outputs it promises. aquery can show this plan without running the planned generator.'],
      ['Execution: make or reuse the result', 'build requests the output files, called artifacts. For our header, Bazel makes the generator available, supplies the JSON, and runs it if it cannot reuse a valid result. run builds an executable and launches it; test builds a test and reports its result. Neither inspecting a graph nor generating a header tests a warning light.']
    ],
    prediction: 'Which command tells you what will write ivi_events.h, and which one actually requests the file?',
    handoff: 'Now you know what an arrow means. Find the arrows between the dashboard teams and decide which ones should be allowed.',
    labLinks: [{ labId: 'command-execution-flow', label: 'Step through loading, analysis and execution' }],
    patternIds: [],
    gateQuestion: {
      prompt: 'You want the generator’s planned inputs and outputs, but you do not want to generate the header yet. What should you use?',
      options: ['build the header', 'query the workspace directory', 'aquery the generation action'],
      correctIndex: 2, explanation: 'aquery inspects actions after analysis. query describes targets; build asks for actual artifacts.'
    }
  },
  {
    id: 'd1-b1-foundations', lessonId: 'internals-structure', level: 1, blockNumber: 3,
    roles: ['architect', 'developer'], day: 1, durationLabel: '35 min',
    title: 'Which dashboard parts are allowed to talk?',
    picture: { kind: 'fork', nodes: [['service', 'Alert service'], ['sensor', 'Sensor bridge'], ['service', 'Event bus']],
      arrows: ['needs', 'needs'], takeaway: 'The service can use the sensor. The screen only needs its messages.' },
    story: 'The screen artist wants to draw a warning without learning how a tire sensor works. Give the background alert service access to the sensor and let the screen read messages instead. The build can enforce that agreement.',
    visualGoal: 'Read package labels, direct dependencies and a visibility boundary.',
    concepts: [
      ['Read an address', 'In //ivi/hal:sensor_bridge, ivi/hal is the package path and sensor_bridge is the target name. A leading : refers to a target in the current package. //ivi/daemons/alert_daemon is shorthand for the target of the same name in that package. A nested directory with its own BUILD.bazel starts another package.'],
      ['Read the ingredient lists', 'srcs names the implementation files. hdrs lists the headers a C++ library exposes; deps names libraries it uses. The alert service, also called a daemon because it works in the background, needs the sensor bridge and the event bus. The bus is the shared place where the simulated parts exchange messages.'],
      ['Enforce the boundary at the supplier', 'The hardware abstraction layer (HAL) wraps the sensors behind an interface. The sensor_bridge target restricts visibility to a package_group: the two daemon packages, the demo in ivi/image, and the test in sim/ivi. The popup package is absent. Adding a direct dependency there would fail analysis, even if the C++ would otherwise compile.']
    ],
    prediction: 'Will the alert service list both the sensor bridge and the event bus? Would the popup be allowed to add the same bridge?',
    handoff: 'The teams can build separate pieces. Now give the integration team one target that collects those pieces without knowing how to compile each one.',
    labLinks: [{ labId: 'internals-structure', label: 'Explore the project directory and its package boundaries' }, { labId: 'c4-blueprint', label: 'Zoom from the Bazel client into its build server' }],
    patternIds: ['strict-visibility-vs-public-everywhere', 'split-include-vs-colocated-packages'],
    gateQuestion: {
      prompt: 'Someone adds //ivi/hal:sensor_bridge to the popup library’s deps. Where is the boundary enforced?',
      options: ['In analysis, by the visibility on sensor_bridge', 'At runtime, by the warning banner', 'Only by the name of the popup directory'],
      correctIndex: 0, explanation: 'Visibility controls which packages may declare the dependency. It is not a runtime access control.'
    }
  },
  {
    id: 'd3-build-encyclopedia', lessonId: 'build-encyclopedia', level: 1, blockNumber: 4,
    roles: ['developer', 'architect', 'lead'], day: 1, durationLabel: '50 min',
    title: 'How do four programs fit in one delivery?',
    picture: { kind: 'join', nodes: [['screen', '2 screens'], ['service', '2 services'], ['archive', '1 archive']],
      arrows: ['pack', 'pack'], focus: '"//ivi/hmi/cluster_ui:cluster_ui_pkg"', takeaway: 'Each layer brings a program and its service file. The archive is not a bootable image.' },
    story: 'Two teams make the screens; two make background services. Each team hands over its program and a note telling Linux how to start it. The integrator should be able to pack those deliveries without copying files out of someone’s laptop.',
    visualGoal: 'Trace a binary through a package layer to a tar archive and its manifest.',
    concepts: [
      ['From source to an installable piece', 'A cc_library is code another target can use. A cc_binary links libraries and a main program into an executable. Each dashboard package pairs its executable with a .service file for the Linux service manager. Its layer rule supplies both files and their intended install paths.'],
      ['Follow the edges, not the clock', 'Read layers = [...] as four target labels, not four shell commands. Each layer supplies its files to ivi_system_image. Bazel can prepare independent inputs separately; the packing action needs them all. Declaring the JSON configuration as base_configs makes changes to it visible to the build too.'],
      ['Inspect what was delivered', 'The packer sorts entries, fixes archive metadata, and writes a tar plus a manifest listing paths and file digests. This is an application archive, not a Linux kernel or a bootable disk. A successful build establishes that the files could be assembled, not that the services behave correctly.']
    ],
    prediction: 'Which four executables will be in the archive? Will you find a kernel there?',
    handoff: 'The box contains the right parts. To know whether they work together, we need to run the warning and check the result.',
    labLinks: [{ labId: 'build-encyclopedia', label: 'Look up C++ rule attributes, runtime data and packaging rules' }],
    patternIds: ['reproducible-stamping-vs-volatile-macros'],
    gateQuestion: {
      prompt: 'The bundle contains an executable, but its service file is missing. Where should the team declare it?',
      options: ['In a note for the person running CI', 'As an input of the component’s package layer', 'As a C++ compiler flag'],
      correctIndex: 1, explanation: 'The layer declares the file and where it belongs. The packing rule can then include it and track changes to it.'
    }
  },
  {
    id: 'd2-gateway-ecu-greenfield', lessonId: 'gateway-ecu-walkthrough', level: 2, blockNumber: 5,
    roles: ['developer', 'architect', 'lead'], day: 1, durationLabel: '1 hr',
    title: 'Does the driver actually see the warning?',
    picture: { kind: 'sequence', focus: 'assert(popup.has_visible_popup());',
      takeaway: 'A simulated tire reads 26 PSI. The test checks that the popup actually appears.' },
    story: 'Pretend the pressure falls to 26 PSI. The popup should show 26, and the warning lamp should light. When the driver acknowledges the message and chooses 21°C, the new climate setting should reach the dashboard. A box full of programs cannot tell us whether any of that happened.',
    visualGoal: 'Separate runtime messages, build dependencies and the assertions that establish behavior.',
    concepts: [
      ['Runtime: follow a message', 'The sensor bridge holds a simulated reading. The alert daemon polls it and publishes an alert; the popup reads the alert from the event bus. In response to taps, the action daemon processes queued requests and publishes updated state. The cluster screen reads that state. These are messages inside the running program, not commands issued by Bazel.'],
      ['Build time: follow a dependency', 'The cc_test target lists C++ source in srcs and component libraries in deps. Bazel compiles and links these into one test executable. The test does not boot Linux or start four separate services. Its diagram of “needs” edges says nothing about which runtime message comes first.'],
      ['Make a claim small enough to test', 'Software-in-the-loop (SIL) means using simulated inputs instead of real hardware. The test injects 26, checks the popup, accepts 21°C, rejects 99°C and checks the final lamp. The assertions are the evidence. A passing run says nothing yet about physical display timing.']
    ],
    prediction: 'After a valid request for 21°C and a rejected request for 99°C, which temperature should the cluster show?',
    handoff: 'The test gives you a known result. Next, edit one part and work out which build steps still need to run.',
    labLinks: [{ labId: 'gateway-ecu-walkthrough', label: 'Walk through the actual component files, test and package targets' }],
    patternIds: ['granular-packages-vs-monolithic-build'],
    gateQuestion: {
      prompt: 'Which observation demonstrates that the driver’s valid climate request reached the simulated cluster?',
      options: ['The test target lists the action daemon in deps', 'The tar contains a cluster executable', 'After processing the taps, the running test checks that the cluster reports 21°C'],
      correctIndex: 2, explanation: 'A dependency can make an implementation available and an archive can contain it. Only exercising the path and checking its state establishes this behavior.'
    }
  },
  {
    id: 'd1-b2-skyframe-dags', lessonId: 'skyframe-dags', level: 2, blockNumber: 6,
    roles: ['architect', 'developer'], day: 1, durationLabel: '40 min',
    title: 'What has to rebuild after one edit?',
    picture: { kind: 'fork', nodes: [['code', 'New object'], ['cache', 'Reuse link'], ['tool', 'New link result']],
      arrows: ['same bytes', 'changed bytes'], takeaway: 'If all link inputs stay the same, Bazel can reuse the link result.' },
    story: 'You fix a comment in the alert service. The popup source did not change. Should the whole dashboard be compiled again? Start with who needs whom, then ask whether the edit changed the bytes those consumers receive.',
    visualGoal: 'Use the graph and action inputs to predict incremental work and early cutoff.',
    concepts: [
      ['Narrow the question to a requested target', 'Bazel considers the dependencies of what you asked to build or test. The popup does not compile against the alert daemon. An integration test does depend on both. A reverse-dependency query finds possible consumers, not a promise that every consumer will run.'],
      ['A changed recipe is different from a changed result', 'Skyframe is Bazel’s incremental evaluator. Changing alert_daemon.cc makes the compile action’s previous inputs no longer match. Bazel needs the corresponding result, either from a matching cache entry or by executing the compiler. Editing that file alone does not change the popup compiler’s inputs.'],
      ['Stop when nothing downstream changed', 'If the new object bytes match the old ones, an otherwise unchanged link need not run again. This is early cutoff. A comment can still affect debug line information; identical output is a condition, not a guarantee. Changed output, flags or other declared inputs can require more work.']
    ],
    prediction: 'If the daemon object is byte-for-byte unchanged and the link has no other changed inputs, must Bazel relink?',
    handoff: 'Bazel can reuse work only when it knows its ingredients. Give the event-header generator a proper rule so its inputs are visible too.',
    labLinks: [{ labId: 'skyframe-dags', label: 'Compare an unchanged object with an edit that changes its bytes' }],
    videoId: 'skyframe-cutoff-video', patternIds: ['granular-packages-vs-monolithic-build'],
    gateQuestion: {
      prompt: 'The daemon object changes, but the popup library has no dependency on that daemon. What follows?',
      options: ['Consumers of the changed object may need new results; unrelated popup compilation does not', 'All target results in the repository are invalid', 'No link can change unless a header changes'],
      correctIndex: 0, explanation: 'Follow the input edges. A link consuming the changed object differs; an action with unchanged inputs and configuration can reuse its result.'
    }
  },
  {
    id: 'd1-starlark-syntax-labels', lessonId: 'starlark-syntax', level: 2, blockNumber: 7,
    roles: ['developer', 'architect', 'lead'], day: 1, durationLabel: '50 min',
    title: 'How do we teach Bazel a new recipe?',
    picture: { kind: 'flow', nodes: [['file', 'JSON input'], ['tool', 'Generator'], ['code', 'C++ header']],
      arrows: ['supply', 'write'], takeaway: 'The rule declares the input and tool. The tool writes the header.' },
    story: 'Both the alert service and the popup use the same event numbers. If one team copies the numbers into a header by hand, they can disagree. Make one generator responsible for translating the shared description.',
    visualGoal: 'Read a Starlark rule call and distinguish a module, a macro, a rule and a provider.',
    concepts: [
      ['Import a recipe, then name one instance', 'Starlark is the language used in BUILD and .bzl files. load imports a named definition from a .bzl file. Calling ivi_events_codegen with spec = "ivi_events.json" supplies a named argument to that rule. The target is ivi_events_hdr; ivi_events.h is an output file. They are different names for different things.'],
      ['Declare work now; perform it later', 'During analysis the implementation declares the output, assembles arguments, and registers an action with the generator, input and output. It does not open the JSON and write C++ itself. During execution the tool produces the header. DefaultInfo tells the consuming cc_library which file the target provides.'],
      ['Choose the right kind of reuse', 'A module dependency such as rules_cc brings external definitions into the project. A macro such as ivi_component declares a familiar group of targets (a library and optionally a test). A rule defines how a target is analyzed. A provider carries structured information to consumers; for example the layer provider carries files and install entries to the packer.']
    ],
    prediction: 'If the JSON is a declared input, can the old action result be assumed valid after the JSON contents change?',
    handoff: 'The recipe names its ingredients. Now make sure it runs with the right tool, on the right machine, without hidden local dependencies.',
    labLinks: [{ labId: 'starlark-syntax', label: 'Compare actual module, macro, rule and provider declarations' }],
    videoId: 'starlark-syntax-video', patternIds: ['typed-rules-vs-genrule-bash-spaghetti'],
    gateQuestion: {
      prompt: 'Which part actually writes the generated header?',
      options: ['The load statement', 'The generator executable invoked by the registered action', 'The macro name in BUILD.bazel'],
      correctIndex: 1, explanation: 'Analysis plans the action and returns providers. Executing the tool, or reusing its output, supplies the header.'
    }
  },
  {
    id: 'd1-b4-starlark-invariants', lessonId: 'starlark-debug-lab', level: 2, blockNumber: 8,
    roles: ['lead', 'developer'], day: 1, durationLabel: '40 min',
    title: 'Why does a recipe work on only one laptop?',
    picture: { kind: 'flow', nodes: [['worker', 'Build worker'], ['tool', 'Generator'], ['file', 'Header']],
      arrows: ['runs', 'writes'], takeaway: 'Build the generator for the worker that runs it, not for the car.' },
    story: 'A teammate has the event generator installed locally. The build worker does not. Worse, the worker may not be able to run programs built for the car. Fix the recipe rather than asking everyone to copy the same workstation.',
    visualGoal: 'Declare a build tool, its execution configuration and the files an action can see.',
    concepts: [
      ['List the tool as an ingredient', 'A path found by searching a developer’s PATH is not a versioned target dependency. In the generator rule, _generator is a private label attribute: the rule picks the tool. executable = True requires something runnable. The action uses ctx.executable._generator, not a guessed pathname.'],
      ['Separate “runs here” from “runs there”', 'The execution platform runs the build tool. The target platform is where the result is intended to run. cfg = "exec" configures the generator for the former. It does not run the tool during analysis, nor does it mean the finished dashboard must run on the build worker.'],
      ['Keep the recipe portable as the graph grows', 'A sandbox gives an action a controlled working directory. Undeclared inputs can fail there or make reused results misleading. Pass declared files explicitly. For transitive file collections use a depset, which shares subcollections instead of repeatedly copying every descendant into a new list; pass it to Args when assembling a command.']
    ],
    prediction: 'When the dashboard target configuration changes, should the generator be built for the dashboard or for its build worker?',
    handoff: 'Once a result depends on declared inputs rather than one laptop, another builder can look for the very same result.',
    labLinks: [{ labId: 'starlark-debug-lab', label: 'Repair an undeclared tool or an unnecessarily flattened dependency set' }],
    patternIds: ['hermetic-toolchains-vs-host-path', 'depset-vs-list-concat', 'typed-rules-vs-genrule-bash-spaghetti'],
    gateQuestion: {
      prompt: 'A build-time generator must run on a worker even when building for another CPU. What should its tool attribute use?',
      options: ['cfg = "target"', 'An absolute path copied from a laptop', 'An executable label with cfg = "exec"'],
      correctIndex: 2, explanation: 'The executable is needed during the build. Its execution configuration can differ from the configuration of the final program.'
    }
  },
  {
    id: 'd1-b3-caching-bwob', lessonId: 'cache-bwob', level: 3, blockNumber: 9,
    roles: ['lead', 'developer'], day: 2, durationLabel: '50 min',
    title: 'Can my teammate reuse yesterday’s build?',
    picture: { kind: 'fork', nodes: [['cache', 'Shared cache'], ['archive', 'Reuse result'], ['worker', 'Build locally']],
      arrows: ['hit', 'miss'], focus: '--remote_cache=', takeaway: 'A cache stores results. Without a remote worker, a missing result is built locally.' },
    story: 'A teammate already compiled the alert service. Rather than sending you a mystery binary named “latest”, the team wants to look up the result of the exact recipe you need.',
    visualGoal: 'Trace a Merkle input digest, an action-cache hit, a download and a remote execution miss.',
    concepts: [
      ['Look up the work, not the filename', 'For remote caching, the action digest identifies a serialized description that references the command and input root. The input root is a Merkle tree: a directory digest depends on its named children. Changing one input’s contents, or a compiler option in the command, can change the lookup even when the output filename stays the same.'],
      ['Separate the receipt from the bytes', 'The action cache maps the action digest to a result, including references to outputs. Content-addressable storage (CAS) holds file contents by digest. A hit can reuse an existing result; it need not download every intermediate object. With toplevel download mode, top-level outputs and inputs needed for local actions still have to be available locally.'],
      ['A cache is not a build worker', 'A remote cache alone cannot run a missing compilation: absent another usable result, a local action runs. Remote build execution (RBE) adds workers that can execute eligible actions. Treat write access to shared results as a trust decision: use read-only developer credentials and trusted CI writers. A client flag is a default, not an access-control policy.']
    ],
    prediction: 'If the shared cache has no matching result and no remote executor is configured, who can do the work?',
    handoff: 'Two machines can share results only for matching actions. Next, change the target configuration deliberately and see which driver Bazel chooses.',
    labLinks: [{ labId: 'cache-bwob', label: 'Try a cache hit and a cache miss' }, { labId: 'hash-math-merkle', label: 'Change one byte and trace its digest to the root' }, { labId: 'cache-comparison', label: 'Compare what Bazel, ccache and Yocto can reuse' }],
    videoId: 'merkle-avalanche-video', patternIds: ['readonly-dev-remote-cache-vs-shared-write', 'ccache-inside-bazel-vs-native-cache'],
    gateQuestion: {
      prompt: 'You configured only a remote cache. The action is missing both locally and remotely. What happens for a locally executable compile?',
      options: ['A local compiler can run; remote storage does not execute actions', 'A cloud worker automatically starts', 'Bazel may substitute an object file with the same name'],
      correctIndex: 0, explanation: 'Matching results can be reused. Dispatching a cache miss to a worker needs remote execution, not just remote storage.'
    }
  },
  {
    id: 'd2-b1-embedded-platforms', lessonId: 'embedded-toolchains', level: 3, blockNumber: 10,
    roles: ['architect'], day: 2, durationLabel: '45 min',
    title: 'Which sensor implementation are we building?',
    picture: { kind: 'fork', nodes: [['code', 'select()'], ['worker', 'Virtual sensor'], ['sensor', 'Sensor stub']],
      arrows: ['sim', 'embedded'], takeaway: 'One interface, two source files. Both choices here run on the laptop.' },
    story: 'The popup should not have to change when the sensor connection changes. Keep its interface stable, then switch the implementation behind that interface. First try this on a laptop, without pretending the laptop is a car.',
    visualGoal: 'Resolve a select with cquery and distinguish source selection from cross-compilation.',
    concepts: [
      ['Give settings a name', 'In .bazelrc, --config=embedded expands to a target platform setting. The project’s ivi_arm64_sim platform inherits the host platform and adds a project-specific constraint. A config_setting tests that constraint. It does not install an ARM compiler.'],
      ['Choose one branch at analysis time', 'The sensor_bridge rule has srcs = select({...}). The matching branch supplies hw_can_sensor_stub.cc; otherwise the default supplies virtual_sensors.cc. Both implement the same header. query can see alternatives; cquery under a particular configuration shows which one actually supplies srcs.'],
      ['Know what a production board adds', 'A toolchain supplies compatible build tools and configuration, such as a compiler, linker and target system libraries. A real cross-build needs a matching target platform and registered toolchain that runs on the execution platform. A host-compiled stub, however convincingly named, does not establish firmware compatibility or physical sensor behavior.']
    ],
    prediction: 'Will the platform switch change the sensor source, the screen source, or prove that the binary runs on a board?',
    handoff: 'You can explain which inputs a configured target consumed. Next, collect a record of those dependencies for a reviewer.',
    labLinks: [{ labId: 'embedded-toolchains', label: 'Explore a real toolchain design and a licensed execution pool' }],
    patternIds: ['platforms-transitions-vs-flag-soup', 'sandbox-license-servers-vs-disabling-sandbox'],
    gateQuestion: {
      prompt: 'cquery shows hw_can_sensor_stub.cc under --config=embedded. What have you established?',
      options: ['An ARM binary passed a board test', 'The selected configuration chose the stub source', 'The host and target operating systems are identical'],
      correctIndex: 1, explanation: 'A configured dependency is evidence about selection. Compiler targeting, deploying to a board, and measuring hardware are separate checks.'
    }
  },
  {
    id: 'd4-extending-pro', lessonId: 'extending-pro', level: 3, blockNumber: 11,
    roles: ['architect', 'lead', 'developer'], day: 2, durationLabel: '55 min',
    title: 'Can we print a parts list without changing every team’s recipe?',
    picture: { kind: 'flow', nodes: [['screen', 'Demo target'], ['label', 'Dependencies'], ['report', 'JSON records']],
      arrows: ['follow', 'list'], takeaway: 'The aspect lists linked parts, not everything installed in the car.' },
    story: 'A reviewer asks what went into the dashboard demo. Instead of making each team maintain a spreadsheet, follow the dependency links that Bazel already knows.',
    visualGoal: 'Use an aspect to collect scoped dependency records and recognize the edges it omits.',
    concepts: [
      ['Run a second analysis over existing targets', 'An aspect attaches extra analysis to a target. Its attr_aspects list specifies which dependency attributes to follow. The example visits deps and implementation_deps, so a private implementation dependency can be recorded without becoming part of the library’s public interface.'],
      ['Gather records without changing the product', 'For each visited rule, this aspect writes JSON with its label, rule kind, sources, headers and direct dependency labels. A provider collects manifest files from children in a depset; the sbom output group makes them requestable. The ordinary demo target still describes the same program.'],
      ['State the boundary of the inventory', 'This teaching example is a partial software bill of materials (SBOM). It starts at the demo and follows specific edges; it does not walk the image rule’s layers attribute, discover licenses or sign an attestation. For the archive’s installed files, inspect the packaging manifest instead.']
    ],
    prediction: 'Would a traversal of deps and implementation_deps alone find a file reachable only through layers?',
    handoff: 'The inventory describes software. The next team needs to combine that software with an operating system and test it on a real device.',
    labLinks: [{ labId: 'extending-pro', label: 'Inspect aspects, output groups and specialized execution groups' }],
    patternIds: ['depset-vs-list-concat'],
    gateQuestion: {
      prompt: 'The aspect found a daemon library. Does that establish that its service unit was installed in the archive?',
      options: ['Yes, every graph edge is an install instruction', 'Yes, any SBOM is a signature', 'No; inspect the layer and archive manifest for the installed path'],
      correctIndex: 2, explanation: 'A dependency inventory and an installation manifest answer different questions.'
    }
  },
  {
    id: 'd2-b2-make-parity-hil', lessonId: 'make-parity-hil', level: 4, blockNumber: 12,
    roles: ['architect', 'lead'], day: 2, durationLabel: '50 min',
    title: 'What do we hand to the hardware team?',
    picture: { kind: 'flow', nodes: [['archive', 'App bundle'], ['tool', 'OS integration'], ['board', 'Board test']],
      arrows: ['hand off', 'then test'], takeaway: 'Bazel gathers the files. A separate team must integrate and test them on hardware.' },
    story: 'The software passed on a laptop. The board team also needs a kernel, drivers and a way to boot the device. Our application archive is one ingredient in their delivery, not a replacement for their work.',
    visualGoal: 'Separate the application, OS integration, software parity and physical bench evidence.',
    concepts: [
      ['Agree on the handoff', 'Yocto or Buildroot can own the base operating system and board support package. Bazel can own the fast-changing applications, tests and install layout. Agree on binary architecture, libraries, paths and service startup before asking the OS team to integrate a board-targeted application bundle.'],
      ['Compare old and new deliberately', 'When replacing an older build, keep the same source, target toolchain and settings. Compare install paths and behavior on common inputs. Timestamps or debug paths can change raw binary bytes; explain such differences rather than treating every mismatch as harmless or every matching digest as a behavior test.'],
      ['Separate gathering files from testing a board', 'The hil_release_bundle filegroup gathers the demo, archive outputs and generated header. It schedules no hardware. Hardware-in-the-loop (HIL) means a separate bench runs a compatible integrated candidate on real equipment, records the board and candidate identity, and measures what SIL could not.']
    ],
    prediction: 'After building hil_release_bundle, will you have bench inputs, a physical test result, or both?',
    handoff: 'A handoff is meaningful only if it can be repeated. Next, test a new version of the builder without changing the one the team uses today.',
    labLinks: [{ labId: 'make-parity-hil', label: 'Compare legacy output, the OS handoff and a HIL evidence gate' }],
    patternIds: ['sil-in-bazel-hil-decoupled', 'hard-retirement-vs-eternal-dual-build'],
    gateQuestion: {
      prompt: 'The application tar and bench-input target built. What is still needed before claiming the warning works on a specific board?',
      options: ['A compatible integrated candidate and a recorded physical test of it', 'Another tar listing', 'Renaming the tar to a disk image'],
      correctIndex: 0, explanation: 'Building prepares files. Integration and an identified physical bench run supply evidence about the device.'
    }
  },
  {
    id: 'd2-release-compat', lessonId: 'release-lifecycle', level: 4, blockNumber: 13,
    roles: ['lead', 'architect', 'developer'], day: 2, durationLabel: '35 min',
    title: 'Can we change the builder without changing the story?',
    picture: { kind: 'fork', nodes: [['code', 'Same source'], ['tool', 'Pinned Bazel'], ['tool', 'Trial Bazel']],
      arrows: ['baseline', 'candidate'], takeaway: 'Run the same checks twice. Change only the Bazel version.' },
    story: 'A new Bazel release is available. If everyone changes builders on Monday and the warning test breaks, which change caused it? Try one change in a separate job before moving the team’s pin.',
    visualGoal: 'Compare a pinned baseline with a canary build and keep an explicit rollback point.',
    concepts: [
      ['Put the baseline in writing', 'The .bazelversion file pins Bazel for Bazelisk. MODULE.bazel declares external rulesets, and the module lockfile records resolution information. These are different controls. Keep the source, rulesets, compiler and platform fixed when testing a change to Bazel itself.'],
      ['Change one variable in a canary', 'A canary is a trial job, not the production default. Set USE_BAZEL_VERSION to a specific candidate for that invocation of Bazelisk. Run the same tests and packaging checks as on the pinned version; record both versions and outcomes. A passing software test alone does not establish package compatibility.'],
      ['Decide before advancing the pin', 'If the candidate fails, keep the known version and investigate what changed. If the Bazel and ruleset releases cannot move together safely, find a compatible intermediate version. Promote the tested pin only after comparing evidence, keeping the previous pin and approved artifacts recoverable.']
    ],
    prediction: 'If the candidate test fails, has a command-scoped version override changed anyone else’s pin?',
    handoff: 'You have comparable runs. Capture their results in a form a reviewer can check instead of relying on a screenshot.',
    labLinks: [{ labId: 'release-lifecycle', label: 'Explore the long-term release and ruleset compatibility matrix' }],
    patternIds: [],
    gateQuestion: {
      prompt: 'How do you isolate the effect of a Bazel upgrade?',
      options: ['Change Bazel, the compiler and all rulesets at once', 'Run the same revision and checks with only the Bazel version changed', 'Change the pin first and test only if someone reports a problem'],
      correctIndex: 1, explanation: 'A controlled comparison lets you attribute a difference to the builder before rolling that change out.'
    }
  },
  {
    id: 'd2-b3-ai-bep-observability', lessonId: 'ai-gated-migration', level: 4, blockNumber: 14,
    roles: ['architect', 'lead'], day: 2, durationLabel: '40 min',
    title: 'What evidence should a migration leave behind?',
    picture: { kind: 'fork', nodes: [['code', 'Same revision'], ['report', 'Test receipt'], ['archive', 'Build receipt']],
      arrows: ['test', 'build'], takeaway: 'A passing test and a built archive are different claims. Keep both receipts.' },
    story: 'Someone proposes a replacement recipe for a service. It might be written by a person or by an assistant. Either way, “looks right” is not a record that the warning still works or that the right files were delivered.',
    visualGoal: 'Read a Build Event Protocol test result and separate it from packaging evidence and authentication.',
    concepts: [
      ['Write down the old contract first', 'List the source files, generated inputs, compiler flags, dependencies, tests and installed paths the old build required. Check the proposed target against that list. A formatter can check style, but cannot tell whether a service file is missing.'],
      ['Keep the receipts for separate claims', 'Bazel can write Build Event Protocol (BEP) events as JSON. A testSummary identifies a test and its overall status; it is not a transcript of every C++ assertion. A separate build invocation and its manifest are evidence of packaging. Give the two invocations different output filenames so the second does not replace the first.'],
      ['Review what the record cannot say', 'Plain JSON is not signed provenance. Associate the result with a trusted CI run, source revision, configuration and artifact digest. Review differences and missing cases; a high cache-hit rate, a generated pull request, or a green test of another revision cannot approve this change.']
    ],
    prediction: 'If the test event file contains PASSED, can you conclude that the package was built by that invocation?',
    handoff: 'All the pieces now have evidence attached. Use them to make one final decision: promote this candidate, or hold it?',
    labLinks: [{ labId: 'ai-gated-migration', label: 'Try a proposed migration against build and review gates' }],
    patternIds: ['ai-deterministic-gates-vs-blind-llm-prs'],
    gateQuestion: {
      prompt: 'A reviewer has only a passing testSummary for the candidate. Which claim is justified?',
      options: ['Its archive contains every service unit', 'Its signed firmware is on a board', 'The named test reported a passing result in that invocation'],
      correctIndex: 2, explanation: 'Read the event for the claim it makes. Packaging, authenticity and hardware sign-off each require separate evidence.'
    }
  },
  {
    id: 'd2-b4-whiteboard-drills', lessonId: 'fleet-decision', level: 4, blockNumber: 15,
    roles: ['architect'], day: 2, durationLabel: '50 min',
    title: 'Is this dashboard ready for the fleet?',
    picture: { kind: 'join', nodes: [['check', 'Software passed'], ['board', 'No board result'], ['hold', 'Hold release']],
      arrows: ['known', 'missing'], takeaway: 'Keep the approved version until this candidate has matching board evidence and a rollback plan.' },
    story: 'The warning appeared at 26 PSI in the simulation. The archive contains the promised programs. The release owner now asks a different question: do we have enough evidence to replace the approved version in vehicles?',
    visualGoal: 'Make a go/no-go decision from test results, package identity, board evidence and a rollback plan.',
    concepts: [
      ['Build a chain of evidence', 'Start with the exact source revision and build settings. Link those to the software test result and the digest and contents of the candidate artifact. Keep these records together. A board report for a previous revision is not a report for this delivery.'],
      ['Ask for the missing link', 'SIL established the simulated warning and driver response. The archive inspector established which files are present. Neither established startup or timing on a physical display. The release team needs a compatible OS integration, authorized release checks and board evidence for this candidate before fleet promotion.'],
      ['Make the decision reversible', 'Name the release owner, the evidence still needed, and the last approved image to restore. A hold is a successful decision when there is a known gap. Only retire the old path after the new one meets the agreed criteria and the team has exercised rollback.']
    ],
    prediction: 'If all local commands succeed but the candidate has no board result, what do you tell the release owner?',
    handoff: 'You started with a number in a file. You can now distinguish naming it, building a program, testing its behavior, delivering its files and authorizing its use.',
    labLinks: [], patternIds: ['hard-retirement-vs-eternal-dual-build'],
    gateQuestion: {
      prompt: 'SIL passed and the candidate archive was inspected. The matching board report is still missing. What is your decision?',
      options: ['Hold fleet rollout, request the board evidence for this candidate and retain the approved rollback image', 'Ship because the cached tests are green', 'Run aquery again instead of the board test'],
      correctIndex: 0, explanation: 'The software and package checks are valuable, but they do not answer the remaining hardware question. Keep the known-good release until the missing gate is satisfied.'
    }
  }
];
