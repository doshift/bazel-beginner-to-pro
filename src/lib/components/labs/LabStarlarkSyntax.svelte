<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';

  type SyntaxTab =
    | 'runtime'
    | 'grammar'
    | 'labels'
    | 'depsets'
    | 'module-ext'
    | 'org-blueprint'
    | 'build-cc'
    | 'rules-actions'
    | 'macros-aspects'
    | 'transitions'
    | 'query-test';

  type DepsetOrder = 'default' | 'postorder' | 'preorder' | 'topological';
  type OrgKind = 'module' | 'rule' | 'macro';

  let tab = $state<SyntaxTab>('org-blueprint');
  let selectedToken = $state<string>('repo');
  let selectedDialect = $state<'module' | 'build' | 'bzl' | 'repo'>('bzl');
  let depsetOrder = $state<DepsetOrder>('postorder');
  let selectedOrg = $state<OrgKind>('rule');

  const ROW1_TABS: { id: SyntaxTab; label: string }[] = [
    { id: 'runtime', label: '1. JVM Internals & 4 Dialects' },
    { id: 'org-blueprint', label: '2. Modules vs Rules vs Macros (Code Org)' },
    { id: 'grammar', label: '3. Language Spec & Gotchas' },
    { id: 'labels', label: '4. Labels & Visibility' },
    { id: 'depsets', label: '5. depset & Memory Orders' }
  ];

  const ROW2_TABS: { id: SyntaxTab; label: string }[] = [
    { id: 'module-ext', label: '6. MODULE & Extensions' },
    { id: 'build-cc', label: '7. BUILD.bazel & rules_cc' },
    { id: 'rules-actions', label: '8. rule(), ctx.actions & Providers' },
    { id: 'macros-aspects', label: '9. Macros, Aspects & Toolchains' },
    { id: 'transitions', label: '10. Flags & Transitions' },
    { id: 'query-test', label: '11. Query, Unit Tests & Profiling' }
  ];

  const DIALECTS = {
    module: {
      title: 'MODULE.bazel (Bzlmod Manifest Dialect)',
      phase: 'Phase 0 · External Resolution',
      allowed: ['module()', 'bazel_dep()', 'use_extension()', 'use_repo()', 'register_toolchains()', '*_override()'],
      banned: ['load()', 'def', 'for / if', 'rule() / cc_library()', 'File I/O'],
      why: 'Strictly declarative so Minimal Version Selection (MVS) can resolve the entire external dependency graph statically and emit a deterministic MODULE.bazel.lock.'
    },
    build: {
      title: 'BUILD.bazel (Package Declaration Dialect)',
      phase: 'Phase 1 · Loading',
      allowed: ['load()', 'package()', 'package_group()', 'glob()', 'select()', 'Rules & Macros', 'Comprehensions & top-level for'],
      banned: ['def (functions)', 'top-level if/elif/else', 'ctx / Actions', 'Reading file contents'],
      why: 'Forces BUILD files to stay clean, readable target declarations. Reusable logic belongs in .bzl files so Buildozer & IDEs can parse and edit BUILD files reliably.'
    },
    bzl: {
      title: '*.bzl (Full Starlark Extension Dialect)',
      phase: 'Phase 1 (Macros) & Phase 2 (Analysis)',
      allowed: ['def / lambda', 'if / elif / else / for', 'rule() / subrule() / macro()', 'aspect() / provider() / transition()', 'ctx.actions.* / depset() / json'],
      banned: ['while / recursion', 'class / try-except / yield', 'open() / network / clock', 'Mutating frozen globals'],
      why: 'Turing-incomplete by design: guarantees Analysis terminates, runs purely on metadata, and freezes globals after load so Skyframe evaluates packages lock-free across all CPU cores.'
    },
    repo: {
      title: 'repository_rule() & module_extension() (Controlled I/O Boundary)',
      phase: 'Phase 0 · Repo Fetching (Before Analysis)',
      allowed: ['repository_ctx.download_and_extract(sha256=...)', 'repository_ctx.file() / template()', 'repository_ctx.execute() (host probe)', 'module_ctx.modules & tag_class()'],
      banned: ['Unpinned downloads without sha256 (warns/breaks lockfile)', 'Running during Analysis/Execution phases'],
      why: 'Isolates all external network/filesystem fetching into Phase 0 behind SHA-256 checksums so Phases 1–3 remain 100% air-gapped and hermetic.'
    }
  };

  const LABEL_TOKENS = [
    {
      id: 'repo',
      token: '@rules_cc',
      color: '#b392f0',
      title: 'Apparent (@repo) vs Canonical (@@repo) Repository',
      meaning: 'Apparent @rules_cc resolves via YOUR MODULE.bazel repo mapping. Canonical @@rules_cc+ (seen in cquery/aquery) is globally unique across the entire Bzlmod graph so diamond deps never collide.',
      examples: ['@rules_cc//cc:defs.bzl', '@@platforms+//cpu:arm', '//ivi/daemons/alert_daemon (omit @ for main repo)']
    },
    {
      id: 'pkg',
      token: '//ivi/daemons/alert_daemon',
      color: '#4c9aff',
      title: 'Package Path (Directory Owning a BUILD.bazel)',
      meaning: 'Every directory containing BUILD.bazel defines an isolated Package boundary. Files in sub-directories with their own BUILD.bazel CANNOT be referenced directly across package boundaries.',
      examples: ['//ivi/hal', '//idl', '// (root package)']
    },
    {
      id: 'target',
      token: ':alert_daemon',
      color: '#3fb950',
      title: 'Target Name (Rule or Source File)',
      meaning: 'Unique name="..." inside the package. Shorthand: //pkg/foo == //pkg/foo:foo. Same-package shorthand: :target. Source files must be exported via exports_files() to be referenced externally.',
      examples: [':sensor_bridge (same package)', '//idl:ivi_events', '//bzl:ivi_component.bzl']
    },
    {
      id: 'wildcards',
      token: '//ivi/...',
      color: '#e3b341',
      title: 'Target Pattern Wildcards (CLI & Query)',
      meaning: 'Matches sets of targets cleanly. Combine with minus (-) to exclude targets (e.g. //... -//legacy/...).',
      examples: ['//...  → Every target in repo', '//ivi/...  → All HMI + daemons + image', '//ivi/hal:all  → Rules only', '//ivi/hal:*  → Rules + files']
    },
    {
      id: 'visibility',
      token: '//ivi/image:__pkg__',
      color: '#f85149',
      title: 'Target & .bzl Load Visibility Firewall',
      meaning: 'Enforced during Analysis (targets) and Loading (.bzl visibility()). Turns architecture diagrams into hard compile-time boundaries.',
      examples: ['//visibility:private (best default)', '//ivi/image:__pkg__ (1 package)', '//ivi/daemons:__subpackages__ (subtree)', 'visibility(["//bzl/..."]) inside .bzl']
    }
  ];

  const DEPSET_ORDERS: Record<DepsetOrder, { title: string; output: string; useCase: string; warning: string }> = {
    postorder: {
      title: 'postorder (Children BEFORE Parent — L → R → Root)',
      output: '[hal.a, codecs.a, secoc.a, router.a, app.o]',
      useCase: 'C/C++ static linker flags (-l) and bottom-up initialization: dependencies appear before or in exact reverse of dependents.',
      warning: 'Incompatible with preorder or topological — mixing two non-default orders throws a Starlark error!'
    },
    preorder: {
      title: 'preorder (Parent BEFORE Children — Root → L → R)',
      output: '[app_override, router, hal, codecs, secoc]',
      useCase: 'Python PYTHONPATH / Java classpath / include override precedence where top-level targets override transitive defaults.',
      warning: 'Incompatible with postorder or topological.'
    },
    topological: {
      title: 'topological (Guaranteed Parent Before ALL Transitive Deps)',
      output: '[app, router, codecs, secoc, hal]',
      useCase: 'True DAG topological sort (e.g. linker library order where a shared leaf like hal must come LAST after both codecs and secoc!).',
      warning: 'Slightly heavier flatten cost than postorder, but solves diamond linker ordering bugs completely!'
    },
    default: {
      title: 'default (Unspecified Order — Compatible With Everything)',
      output: 'Any deterministic order (fastest)',
      useCase: 'Unordered input file sets (e.g. source files passed to an SBOM scanner or tarball bundler).',
      warning: 'Can be freely merged into postorder, preorder, or topological depsets without conflict.'
    }
  };

  const TYPE_CARDS = [
    { name: 'None · bool · int · float', badge: 'Scalars', code: 'x = None\nok = True\nbig = 100000000000000000000  # arbitrary precision!\npi = 3.14159' },
    { name: 'string (NO f-strings!)', badge: 'UTF-8 Immutable', code: 's = "ecu_%s_%d" % ("gw", 1)\ns2 = "{name}:{tag}".format(name="gw", tag="v1")\ns.removeprefix("ecu_")  # rich str methods' },
    { name: 'list · tuple · dict · set', badge: 'Ordered Collections', code: 'xs = [1, 2]           # mutable until frozen\nt = (1, 2)            # immutable\nd = {"a": 1, "b": 2}  # insertion-ordered!\nu = set(["x", "y"])   # Bazel 8+ finite set' },
    { name: 'depset & struct', badge: 'Bazel Immutable', code: 'ds = depset(direct=[f], transitive=[d.files])\nst = struct(id="GW", count=4)\n# Always immutable — safe across threads' },
    { name: 'Functions & Closures', badge: 'First-Class', code: 'def fmt(f, prefix="--in="):\n    return prefix + f.path\n# *args, **kwargs, keyword-only args, lambda\n# NO recursion! NO mutable frozen defaults!' },
    { name: 'Built-ins & Modules', badge: 'Zero-I/O Stdlib', code: 'len · range · enumerate · zip · sorted · reversed\nmin · max · any · all · hash · type · dir · getattr\nfail("msg") · print("debug")\njson.encode_indent(obj) · json.decode(s)' }
  ];

  const GOTCHAS = [
    { bad: 'while cond:', why: 'BANNED — prevents non-terminating Analysis. Use bounded for x in range(N) or list comprehensions.' },
    { bad: 'def f(n): return f(n-1)', why: 'BANNED — recursion (direct or mutual) throws a runtime error to guarantee termination.' },
    { bad: 'class MyRule: ...', why: 'BANNED — no OOP/inheritance. Use immutable struct() or typed provider() + pure functions.' },
    { bad: 'try: ... except:', why: 'BANNED — fail fast via fail("clear error"). No hidden exception swallowing.' },
    { bad: 'f"hello {name}" · 2 ** 8 · a is None', why: 'SYNTAX ERRORS — Starlark has NO f-strings (use % or .format), NO ** power op, NO is/is not (use == None).' },
    { bad: 'GLOBAL_LIST.append(x)', why: 'FROZEN ERROR — once a .bzl finishes loading, all module globals are deeply frozen read-only.' }
  ];

  const DECISION_MATRIX = [
    { kind: 'rule()', runsAt: 'Phase 2 (Analysis)', outputs: 'Actions + Providers', when: 'Compiling, codegen, linking, packaging, or talking to toolchains.', avoid: 'Just wrapping 2 existing rules with defaults (use macro()).' },
    { kind: 'macro() (Symbolic)', runsAt: 'Phase 1 (Loading)', outputs: '1+ Rule targets', when: 'Exposing a clean domain API (ivi_component) with strict visibility & typed attrs.', avoid: 'Inspecting transitive Providers from deps (must use rule() or aspect()).' },
    { kind: 'Legacy def macro', runsAt: 'Phase 1 (Loading)', outputs: 'Unscoped targets', when: 'Older Bazel <8 repos only.', avoid: 'New greenfield APIs — lacks type validation & internal target hiding.' },
    { kind: 'aspect()', runsAt: 'Phase 2 (Sideways)', outputs: 'Extra Actions/Outputs', when: 'Cross-cutting SBOM, MISRA lint, clangd compile_commands without editing BUILD files.', avoid: 'Replacing core build logic that belongs in a rule.' },
    { kind: 'subrule()', runsAt: 'Phase 2 (Helper)', outputs: 'Actions inside a rule', when: 'Sharing reusable action+toolchain fragments cleanly across multiple custom rules.', avoid: 'Direct invocation from BUILD.bazel (only callable inside rules/aspects).' }
  ];

  const CODE_MODULE_EXT = `# 1. MODULE.bazel — calls our custom Module Extension
arm = use_extension("//toolchains/arm:ext.bzl", "arm_toolchain")
arm.download(version = "13.2.rel1", sha256 = "7a1d9b4f8c...")
use_repo(arm, "arm_r52_13_2")
register_toolchains("@arm_r52_13_2//:all")

# 2. toolchains/arm/ext.bzl — Controlled I/O Boundary (Phase 0 ONLY!)
def _arm_repo_impl(rctx):
    # ONLY repository_ctx can touch network/disk — ALWAYS pin sha256!
    rctx.download_and_extract(
        url = "https://mirror.corp/arm-gnu-" + rctx.attr.version + ".tar.xz",
        sha256 = rctx.attr.sha256,
    )
    rctx.file("BUILD.bazel", content = rctx.read(rctx.attr._build_tpl))

_arm_repo = repository_rule(
    implementation = _arm_repo_impl,
    attrs = {
        "version": attr.string(mandatory = True),
        "sha256": attr.string(mandatory = True),
        "_build_tpl": attr.label(default = "//toolchains/arm:BUILD.tpl"),
    },
)

def _ext_impl(mctx):
    for mod in mctx.modules:
        for tag in mod.tags.download:
            _arm_repo(name = "arm_r52_" + tag.version.replace(".", "_"),
                      version = tag.version, sha256 = tag.sha256)
    return mctx.extension_metadata(reproducible = True)  # Clean MODULE.bazel.lock!

arm_toolchain = module_extension(
    implementation = _ext_impl,
    tag_classes = {"download": tag_class(attrs = {
        "version": attr.string(mandatory = True),
        "sha256": attr.string(mandatory = True),
    })},
)`;

  const CODE_BUILD_CC = `load("@rules_cc//cc:defs.bzl", "cc_binary", "cc_import", "cc_library", "cc_test")

# Enforce private-by-default across the entire package
package(default_visibility = ["//visibility:private"])
exports_files(["public_schema.json"])  # Allow other packages to read raw file

package_group(name = "hal_consumers", packages = ["//ivi/daemons/alert_daemon", "//ivi/image"])

cc_library(
    name = "sensor_bridge",
    hdrs = ["sensor_bridge.h"],            # Public API headers
    textual_hdrs = ["register_defs.inc"],  # Non-self-contained .inc headers
    srcs = select({                        # Platform-switched implementation
        "//platforms:is_ivi_arm64": ["hw_can_sensor_stub.cc"],
        "//conditions:default": ["virtual_sensors.cc"],
    }, no_match_error = "Unsupported IVI target"),
    deps = ["//idl:ivi_events"],           # Transitive (included by sensor_bridge.h)
    implementation_deps = ["//util:crc"],  # Private (included ONLY by .cc files!)
    local_defines = ["HAL_VER=2"],         # Private macro (NEVER leaks to callers!)
    copts = ["-Werror=conversion"],        # Private compiler flags
    # strip_include_prefix = "include",    # Clean #include remap for third_party
    # alwayslink = True,                   # Keep static-init self-registering objs
    visibility = [":hal_consumers"],
)

cc_import(                                 # Wrap prebuilt vendor .a / .so SDKs
    name = "vendor_can_sdk",
    hdrs = ["vendor_can.h"],
    static_library = "libvendor_can.a",
)

filegroup(name = "release_files", srcs = [":sensor_bridge", "ivi_events.json"])
alias(name = "default_hal", actual = ":sensor_bridge")`;

  const CODE_RULE_ACTIONS = `# 1. Typed Provider with custom init validation
def _init_events(headers, alert_count):
    if alert_count <= 0:
        fail("IVI schema must define at least 1 alert")
    return {"headers": headers, "alert_count": alert_count}

EventsInfo, _new_events = provider(
    doc = "Generated IVI ECU IPC metadata.",
    fields = {"headers": "depset[File]", "alert_count": "int"},
    init = _init_events,
)

# 2. Rule _impl(ctx): Pure Metadata -> Registers Lazy Actions
def _codegen_impl(ctx):
    out_hdr = ctx.actions.declare_file(ctx.attr.out_header)         # Single output
    out_dir = ctx.actions.declare_directory(ctx.label.name + "_d")  # TreeArtifact (dynamic # of files!)

    # In-JVM zero-subprocess actions:
    meta = ctx.actions.declare_file(ctx.label.name + ".meta.txt")
    ctx.actions.write(output = meta, content = "target=%s\\n" % ctx.label)
    # Also available: ctx.actions.expand_template(...) & ctx.actions.symlink(...)

    # Lazy Args + Param File (prevents OS ARG_MAX crashes & O(N^2) RAM!)
    args = ctx.actions.args()
    args.use_param_file("@%s", use_always = False)
    args.set_param_file_format("multiline")
    args.add("--input", ctx.file.spec)
    args.add("--output", out_hdr)
    args.add_all(ctx.files.extra_specs, before_each = "--extra")

    ctx.actions.run(
        inputs = depset([ctx.file.spec] + ctx.files.extra_specs),
        outputs = [out_hdr, out_dir],
        executable = ctx.executable._generator,  # Built for HOST via cfg="exec"
        arguments = [args],
        mnemonic = "IviEventsCodegen",
        progress_message = "Generating %{output}",
        execution_requirements = {"no-remote-cache": "0"},  # Optional tags
    )

    # Merge transitive Runfiles cleanly for executables/tests
    runfiles = ctx.runfiles(files = [meta]).merge_all([
        d[DefaultInfo].default_runfiles for d in ctx.attr.data
    ])
    return [
        DefaultInfo(files = depset([out_hdr]), runfiles = runfiles),
        OutputGroupInfo(extra_dir = depset([out_dir]), meta = depset([meta])),
        EventsInfo(headers = depset([out_hdr]), alert_count = 3),
    ]`;

  const CODE_MACRO_ASPECT_TC = `# 1. Bazel 8/9 Symbolic Macro (bzl/ivi_component.bzl) — typed attrs + visibility isolation
def _ivi_component_impl(name, visibility, srcs, hdrs, deps, test_srcs):
    cc_library(name = name, srcs = srcs, hdrs = hdrs, deps = deps, visibility = visibility)
    if test_srcs:
        cc_test(name = name + "_test", srcs = test_srcs, deps = [":" + name],
                visibility = ["//visibility:private"])  # Hidden from external callers!

ivi_component = macro(
    implementation = _ivi_component_impl,
    attrs = {
        "srcs": attr.label_list(allow_files = [".cc", ".h"], default = []),
        "hdrs": attr.label_list(allow_files = [".h"], default = []),
        "deps": attr.label_list(default = [], configurable = True),
        "test_srcs": attr.label_list(allow_files = [".cc"], default = [], configurable = False),
    },
)

# 2. Cross-Cutting Aspect (bzl/sbom_aspect.bzl) — walks deps sideways!
ivi_sbom_aspect = aspect(
    implementation = _sbom_aspect_impl,
    attr_aspects = ["deps", "implementation_deps"],
    # required_providers = [CcInfo],  # Optional filter: run only on C++ targets
)

# 3. Declarative Toolchain Resolution (toolchains/BUILD.bazel + rule)
# toolchain_type(name = "ivi_cc_type")
# toolchain(
#     name = "arm64_ivi_toolchain",
#     toolchain_type = ":ivi_cc_type",
#     exec_compatible_with = ["@platforms//os:linux", "@platforms//cpu:x86_64"],
#     target_compatible_with = ["@platforms//os:linux", "//platforms:target_ivi_arm64"],
#     toolchain = ":arm64_ivi_impl",   # Returns platform_common.ToolchainInfo(cc=...)
# )
# Inside a custom rule:
#   my_rule = rule(implementation = _impl, toolchains = ["//toolchains:ivi_cc_type"])
#   tc = ctx.toolchains["//toolchains:ivi_cc_type"]`;

  const CODE_TRANSITIONS = `# 1. User-Defined Build Setting (how @bazel_skylib bool_flag works under the hood!)
PopupFilterInfo = provider(fields = {"enabled": "bool"})

def _bool_flag_impl(ctx):
    return PopupFilterInfo(enabled = ctx.build_setting_value)

popup_filter_flag = rule(
    implementation = _bool_flag_impl,
    build_setting = config.bool(flag = True),  # Exposed on CLI as --//platforms:enable_popup_filter=false
)

# 2. 1:N Split Transition — compile Host SIL + ARM64 IVI binaries in ONE Bazel command!
def _multi_variant_impl(settings, attr):
    return {
        "host_sil":  {"//command_line_option:platforms": "//platforms:host_sim"},
        "ivi_arm64": {"//command_line_option:platforms": "//platforms:ivi_arm64_sim"},
    }

multi_variant_transition = transition(
    implementation = _multi_variant_impl,
    inputs = [],
    outputs = ["//command_line_option:platforms"],
)

# Attach split transition to an image packaging rule attribute:
multi_ivi_bundle = rule(
    implementation = _bundle_impl,  # ctx.split_attr.image["host_sil"] & ["ivi_arm64"]!
    attrs = {
        "image": attr.label(cfg = multi_variant_transition),
    },
)
# Principal Warning: Every distinct transition config multiplies Skyframe Analysis RAM!
# Keep transitions small & canonical (2–4 variants), NEVER per-target ad-hoc flag sets.`;

  const CODE_TEST_PROFILE = `# 1. Unit-Testing Your Starlark Rules (@bazel_skylib / @rules_testing)
load("@bazel_skylib//lib:unittest.bzl", "analysistest", "asserts")
load("//bzl:ivi_events_codegen.bzl", "IviEventsInfo", "ivi_events_codegen")

def _codegen_test_impl(ctx):
    env = analysistest.begin(ctx)
    target = analysistest.target_under_test(env)
    actions = analysistest.target_actions(env)
    asserts.equals(env, 1, len(actions))
    asserts.equals(env, "IviEventsCodegen", actions[0].mnemonic)
    asserts.true(env, IviEventsInfo in target)
    return analysistest.end(env)

ivi_events_codegen_test = analysistest.make(_codegen_test_impl)

# 2. Profiling Slow Starlark & Linting (CLI)
# Format & lint all BUILD / .bzl files (run in CI pre-merge gate!):
$ buildifier --mode=check --lint=warn -r .

# Capture Starlark CPU flamegraph when Analysis takes >5s:
$ bazel build //ivi/... --starlark_cpu_profile=starlark.pprof --profile=trace.gz
$ go tool pprof -http=:8080 starlark.pprof   # Pinpoints exact .bzl line burning CPU!

# Inspect all 3 Skyframe Graphs:
$ bazel query  'rdeps(//..., //idl:ivi_events)'                        # Phase 1: Target Graph
$ bazel cquery 'deps(//ivi/hal:sensor_bridge)' --config=embedded      # Phase 2: Configured Graph
$ bazel aquery 'mnemonic("IviEventsCodegen", //idl:ivi_events_hdr)'   # Action Graph`;

  const ORG_BLUEPRINT: Record<
    OrgKind,
    {
      title: string;
      phase: string;
      color: string;
      definedIn: string;
      creates: string;
      ruleOfThumb: string;
      useCases: string[];
      defFilename: string;
      defCode: string;
      callFilename: string;
      callCode: string;
    }
  > = {
    module: {
      title: '1. Module (MODULE.bazel + module_extension)',
      phase: 'Phase 0 · External Fetch',
      color: '#b392f0',
      definedIn: 'MODULE.bazel (repo root) + toolchains/*/ext.bzl',
      creates: 'External repos (@rules_cc, @arm_r52_13_2) pinned in MODULE.bazel.lock',
      ruleOfThumb: 'Need to fetch external rulesets, third-party libraries, or SHA-256 pinned compilers? Define a Module / Module Extension.',
      useCases: [
        'Pulling BCR rulesets (@rules_cc, @platforms, @bazel_skylib, @rules_python)',
        'Fetching & SHA-256 pinning proprietary ARM / Green Hills compilers or vendor CAN SDKs',
        'Bridging non-Bazel package managers (pip/Maven) or local sibling repo overrides'
      ],
      defFilename: 'toolchains/arm/ext.bzl (Module Extension + repository_rule)',
      defCode: `def _arm_repo_impl(rctx):
    # Phase 0 ONLY: controlled network/disk I/O gated by sha256
    rctx.download_and_extract(
        url = "https://mirror.corp/arm-gnu-%s.tar.xz" % rctx.attr.version,
        sha256 = rctx.attr.sha256,
    )
    rctx.file("BUILD.bazel", content = rctx.read(rctx.attr._build_tpl))

_arm_repo = repository_rule(
    implementation = _arm_repo_impl,
    attrs = {
        "version": attr.string(mandatory = True),
        "sha256": attr.string(mandatory = True),
        "_build_tpl": attr.label(default = "//toolchains/arm:BUILD.tpl"),
    },
)

def _ext_impl(mctx):
    for mod in mctx.modules:
        for tag in mod.tags.download:
            _arm_repo(name = "arm_r52_13_2", version = tag.version, sha256 = tag.sha256)
    return mctx.extension_metadata(reproducible = True)

arm_toolchain = module_extension(
    implementation = _ext_impl,
    tag_classes = {"download": tag_class(attrs = {"version": attr.string(), "sha256": attr.string()})},
)`,
      callFilename: 'MODULE.bazel (Repo Root)',
      callCode: `module(
    name = "ivi_ecu",
    version = "1.0.0",
)

# 1. Direct BCR dependencies (resolved deterministically via MVS)
bazel_dep(name = "rules_cc", version = "0.2.17")
bazel_dep(name = "platforms", version = "1.0.0")
bazel_dep(name = "bazel_skylib", version = "1.8.2")
bazel_dep(name = "rules_python", version = "1.7.0")
bazel_dep(name = "googletest", version = "1.15.2", dev_dependency = True)

# 2. Optional Private BCR / SDK extension:
# sdk = use_extension("//toolchains/arm64:ext.bzl", "ivi_sdk")
# use_repo(sdk, "arm64_ivi_tc")`
    },
    rule: {
      title: '2. Custom Rule (bzl/*.bzl -> rule())',
      phase: 'Phase 2 · Analysis',
      color: '#4c9aff',
      definedIn: 'bzl/ivi_events_codegen.bzl + bzl/ivi_image.bzl',
      creates: 'Lazy sandboxed Actions (ctx.actions.run) + typed Providers',
      ruleOfThumb: 'Need to generate IPC headers from JSON or pack HMI/daemon binaries into 1 IVI tarball? Define a Custom Rule.',
      useCases: [
        'Code generation: compiling ivi_events.json / DBC into C++ headers via cfg="exec"',
        'Single-image packaging: ivi_system_image packing HMI + daemons + systemd units into 1 .tar',
        'Converting UI QML/shaders or signing OTA images hermetically'
      ],
      defFilename: 'ivi-ecu-project/bzl/ivi_events_codegen.bzl (Rule Definition)',
      defCode: `IviEventsInfo = provider(
    fields = {"headers": "depset of generated C++ header File objects"},
)

def _ivi_events_codegen_impl(ctx):
    out_hdr = ctx.actions.declare_file(ctx.attr.out_header)
    args = ctx.actions.args()
    args.add("--input", ctx.file.spec)
    args.add("--output", out_hdr)

    ctx.actions.run(
        inputs = [ctx.file.spec],
        outputs = [out_hdr],
        executable = ctx.executable._generator,  # Host Python tool!
        arguments = [args],
        mnemonic = "IviEventsCodegen",
    )
    hdrs = depset([out_hdr])
    return [DefaultInfo(files = hdrs), IviEventsInfo(headers = hdrs)]

ivi_events_codegen = rule(
    implementation = _ivi_events_codegen_impl,
    attrs = {
        "spec": attr.label(allow_single_file = [".json"], mandatory = True),
        "out_header": attr.string(mandatory = True),
        "_generator": attr.label(
            default = Label("//tools/codegen:gen_events"),
            executable = True,
            cfg = "exec",  # Runs on HOST even during ARM64 IVI cross-compile!
        ),
    },
)`,
      callFilename: 'ivi-ecu-project/idl/BUILD.bazel (Caller)',
      callCode: `load("@rules_cc//cc:defs.bzl", "cc_library")
load("//bzl:ivi_events_codegen.bzl", "ivi_events_codegen")

package(default_visibility = ["//visibility:private"])

# Step 1: Run our custom Starlark Rule (Python host generator -> ivi_events.h)
ivi_events_codegen(
    name = "ivi_events_hdr",
    spec = "ivi_events.json",
    out_header = "ivi_events.h",
    visibility = ["//ivi/image:__pkg__"],
)

# Step 2: Expose generated IPC contract to HMI UIs & background daemons
cc_library(
    name = "ivi_events",
    hdrs = [":ivi_events_hdr"],
    visibility = ["//ivi:__subpackages__", "//sim:__subpackages__"],
)`
    },
    macro: {
      title: '3. Symbolic Macro (bzl/*.bzl -> macro())',
      phase: 'Phase 1 · Loading',
      color: '#3fb950',
      definedIn: 'bzl/ivi_component.bzl (Platform team API layer)',
      creates: '1 or more Rule targets (e.g. cc_library + private colocated cc_test)',
      ruleOfThumb: 'Want HMI & daemon teams to write 10-line BUILD files that auto-wire unit tests & visibility firewalls? Define a Symbolic Macro.',
      useCases: [
        'Exposing a clean domain API (ivi_component) that auto-creates cc_library + private cc_test',
        'Enforcing org-wide compiler flags, visibility isolation, and systemd unit packaging',
        'Replacing legacy untyped def macros with Bazel 8/9 typed attr validation'
      ],
      defFilename: 'ivi-ecu-project/bzl/ivi_component.bzl (Symbolic Macro Definition)',
      defCode: `load("@rules_cc//cc:defs.bzl", "cc_library", "cc_test")

def _ivi_component_impl(name, visibility, srcs, hdrs, deps, implementation_deps, defines, test_srcs, test_deps):
    cc_library(
        name = name,
        srcs = srcs,
        hdrs = hdrs,
        deps = deps,
        implementation_deps = implementation_deps,
        local_defines = defines,
        visibility = visibility,
    )
    if test_srcs:
        cc_test(
            name = name + "_test",
            srcs = test_srcs,
            deps = [":" + name] + test_deps,
            size = "small",
            visibility = ["//visibility:private"],  # Hidden from external callers!
        )

ivi_component = macro(
    implementation = _ivi_component_impl,
    attrs = {
        "srcs": attr.label_list(allow_files = [".cc", ".c", ".h"], default = []),
        "hdrs": attr.label_list(allow_files = [".h"], default = []),
        "deps": attr.label_list(default = [], configurable = True),
        "implementation_deps": attr.label_list(default = [], configurable = True),
        "defines": attr.string_list(default = [], configurable = True),
        "test_srcs": attr.label_list(allow_files = [".cc"], default = [], configurable = False),
        "test_deps": attr.label_list(default = [], configurable = False),
    },
)`,
      callFilename: 'ivi-ecu-project/ivi/daemons/alert_daemon/BUILD.bazel (Caller)',
      callCode: `load("//bzl:ivi_component.bzl", "ivi_component")

package(default_visibility = ["//visibility:private"])

# Feature engineers write clean lines — expands into :alert_daemon + private :alert_daemon_test!
ivi_component(
    name = "alert_daemon",
    hdrs = ["alert_daemon.h"],
    srcs = ["alert_daemon.cc"],
    deps = ["//ivi/hal:sensor_bridge", "//ivi/ipc:event_bus"],
    implementation_deps = ["//idl:ivi_events"],
    test_srcs = ["alert_daemon_test.cc"],
    visibility = ["//ivi/image:__pkg__", "//sim/ivi:__pkg__"],
)`
    }
  };

  const ORG_TREE: { path: string; kind: OrgKind; role: string }[] = [
    { path: 'MODULE.bazel & MODULE.bazel.lock', kind: 'module', role: 'Root Bzlmod manifest (external deps + lockfile)' },
    { path: 'toolchains/arm64/ext.bzl', kind: 'module', role: 'module_extension() + repository_rule() (Phase 0 I/O)' },
    { path: 'bzl/ivi_events_codegen.bzl', kind: 'rule', role: 'Custom rule() + provider() + cfg="exec"' },
    { path: 'bzl/ivi_image.bzl', kind: 'rule', role: 'Packs HMI + daemon layers into 1 .tar image' },
    { path: 'idl/BUILD.bazel', kind: 'rule', role: 'Calls ivi_events_codegen() -> ivi_events.h' },
    { path: 'bzl/ivi_component.bzl', kind: 'macro', role: 'Bazel 8/9 Symbolic macro() (Team API)' },
    { path: 'ivi/daemons/alert_daemon/BUILD.bazel', kind: 'macro', role: 'Calls ivi_component() -> cc_library + cc_test' }
  ];

  const activeToken = $derived(LABEL_TOKENS.find((t) => t.id === selectedToken) ?? LABEL_TOKENS[0]);
  const activeDialect = $derived(DIALECTS[selectedDialect]);
  const activeOrder = $derived(DEPSET_ORDERS[depsetOrder]);
  const activeOrg = $derived(ORG_BLUEPRINT[selectedOrg]);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <!-- Two clean visual tab rows: Core Language vs Advanced Bazel API -->
  <div class="mb-3 space-y-2 border-b border-border pb-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap gap-1.5">
        {#each ROW1_TABS as t (t.id)}
          <Button type="button" onclick={() => (tab = t.id)} size="sm" variant={tab === t.id ? 'default' : 'outline'}>
            {t.label}
          </Button>
        {/each}
      </div>
      <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">
        Principal Starlark Reference · 100% Complete
      </Badge>
    </div>
    <div class="flex flex-wrap gap-1.5">
      {#each ROW2_TABS as t (t.id)}
        <Button type="button" onclick={() => (tab = t.id)} size="sm" variant={tab === t.id ? 'default' : 'outline'}>
          {t.label}
        </Button>
      {/each}
    </div>
  </div>

  {#if tab === 'runtime'}
    <div class="space-y-3">
      <!-- Visual Diagram: How Starlark Runs Inside the Bazel JVM -->
      <svg viewBox="0 0 920 156" class="block h-auto w-full select-none" role="img" aria-label="Starlark 4-phase lifecycle and deep freezing model">
        <!-- Box 1: Phase 0 -->
        <rect x="10" y="14" width="196" height="126" rx="7" fill={selectedDialect === 'repo' ? 'rgba(179,146,240,0.22)' : 'rgba(179,146,240,0.1)'} stroke="#b392f0" stroke-width={selectedDialect === 'repo' ? '2.4' : '1.4'} />
        <text x="22" y="34" fill="#b392f0" font-size="10.5" font-family="monospace" font-weight="700">PHASE 0 · REPO FETCH</text>
        <text x="22" y="54" fill="#fff" font-size="11.5" font-weight="600">MODULE.bazel + Extensions</text>
        <text x="22" y="74" fill="#cbd5e1" font-size="10">repository_ctx / module_ctx</text>
        <text x="22" y="92" fill="#e3b341" font-size="10">ONLY place with I/O (SHA-256)</text>
        <text x="22" y="124" fill="#94a3b8" font-size="9.5">→ MODULE.bazel.lock</text>

        <line x1="206" y1="77" x2="232" y2="77" stroke="#4c9aff" stroke-width="2" />
        <polygon points="232,77 225,73 225,81" fill="#4c9aff" />

        <!-- Box 2: BzlLoad + Freezing -->
        <rect x="234" y="14" width="214" height="126" rx="7" fill={selectedDialect === 'bzl' ? 'rgba(227,179,65,0.22)' : 'rgba(227,179,65,0.1)'} stroke="#e3b341" stroke-width={selectedDialect === 'bzl' ? '2.4' : '1.4'} />
        <text x="246" y="34" fill="#e3b341" font-size="10.5" font-family="monospace" font-weight="700">BZL LOAD → DEEP FREEZE</text>
        <text x="246" y="54" fill="#fff" font-size="11.5" font-weight="600">*.bzl Evaluated Once</text>
        <text x="246" y="74" fill="#cbd5e1" font-size="10">All globals frozen read-only</text>
        <text x="246" y="92" fill="#3fb950" font-size="10">Zero locks across 64 cores!</text>
        <text x="246" y="124" fill="#94a3b8" font-size="9.5">→ Cached BzlLoadValue in JVM</text>

        <line x1="448" y1="77" x2="474" y2="77" stroke="#4c9aff" stroke-width="2" />
        <polygon points="474,77 467,73 467,81" fill="#4c9aff" />

        <!-- Box 3: Phase 1 Loading -->
        <rect x="476" y="14" width="204" height="126" rx="7" fill={selectedDialect === 'build' ? 'rgba(76,154,255,0.22)' : 'rgba(76,154,255,0.1)'} stroke="#4c9aff" stroke-width={selectedDialect === 'build' ? '2.4' : '1.4'} />
        <text x="488" y="34" fill="#4c9aff" font-size="10.5" font-family="monospace" font-weight="700">PHASE 1 · LOADING</text>
        <text x="488" y="54" fill="#fff" font-size="11.5" font-weight="600">BUILD.bazel + Macros</text>
        <text x="488" y="74" fill="#cbd5e1" font-size="10">Parallel per-package eval</text>
        <text x="488" y="92" fill="#cbd5e1" font-size="10">glob() &amp; macro() expand here</text>
        <text x="488" y="124" fill="#94a3b8" font-size="9.5">→ Immutable Target Graph</text>

        <line x1="680" y1="77" x2="706" y2="77" stroke="#4c9aff" stroke-width="2" />
        <polygon points="706,77 699,73 699,81" fill="#4c9aff" />

        <!-- Box 4: Phase 2 Analysis -->
        <rect x="708" y="14" width="202" height="126" rx="7" fill="rgba(63,185,80,0.14)" stroke="#3fb950" stroke-width="1.6" />
        <text x="720" y="34" fill="#3fb950" font-size="10.5" font-family="monospace" font-weight="700">PHASE 2 · ANALYSIS</text>
        <text x="720" y="54" fill="#fff" font-size="11.5" font-weight="600">rule() &amp; aspect() _impl</text>
        <text x="720" y="74" fill="#cbd5e1" font-size="10">Pure metadata (zero file reads!)</text>
        <text x="720" y="92" fill="#3fb950" font-size="10">Emits lazy Actions + Providers</text>
        <text x="720" y="124" fill="#94a3b8" font-size="9.5">→ Starlark DONE before Phase 3</text>
      </svg>

      <!-- Interactive 4-Dialect Selector -->
      <div class="flex flex-wrap gap-1.5">
        <Button type="button" size="sm" variant={selectedDialect === 'module' ? 'default' : 'outline'} onclick={() => (selectedDialect = 'module')}>MODULE.bazel Dialect</Button>
        <Button type="button" size="sm" variant={selectedDialect === 'build' ? 'default' : 'outline'} onclick={() => (selectedDialect = 'build')}>BUILD.bazel Dialect</Button>
        <Button type="button" size="sm" variant={selectedDialect === 'bzl' ? 'default' : 'outline'} onclick={() => (selectedDialect = 'bzl')}>*.bzl Dialect</Button>
        <Button type="button" size="sm" variant={selectedDialect === 'repo' ? 'default' : 'outline'} onclick={() => (selectedDialect = 'repo')}>Repo / Extension Dialect</Button>
      </div>

      <div class="rounded border border-l-[3px] border-border border-l-primary bg-card p-3.5">
        <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <strong class="text-[14px]">{activeDialect.title}</strong>
          <Badge variant="outline" class="font-mono text-[10.5px]">{activeDialect.phase}</Badge>
        </div>
        <p class="mt-0 mb-2.5 text-[12.5px] text-muted-foreground"><GlossaryText text={activeDialect.why} /></p>
        <div class="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          <div class="rounded border border-[#3fb950]/40 bg-background p-2.5">
            <div class="mb-1 font-mono text-[10.5px] uppercase text-[#3fb950]">✓ Allowed</div>
            <div class="flex flex-wrap gap-1">
              {#each activeDialect.allowed as a (a)}
                <Badge variant="secondary" class="font-mono text-[10.5px]">{a}</Badge>
              {/each}
            </div>
          </div>
          <div class="rounded border border-[#f85149]/40 bg-background p-2.5">
            <div class="mb-1 font-mono text-[10.5px] uppercase text-[#f85149]">✕ Banned</div>
            <div class="flex flex-wrap gap-1">
              {#each activeDialect.banned as b (b)}
                <Badge variant="outline" class="font-mono text-[10.5px] text-red-400 border-red-500/40">{b}</Badge>
              {/each}
            </div>
          </div>
        </div>
      </div>

      <div class="rounded border border-border bg-card px-3 py-2 text-[12.5px] text-muted-foreground">
        <strong class="text-foreground">Bazel 8/9 Starlarkification:</strong> All native Java language rules (<code>cc_*</code>, <code>py_*</code>, <code>java_*</code>) moved OUT of the Bazel binary into external Starlark Bzlmod repos (<code>@rules_cc</code>, <code>@rules_python</code>). Your compiler rules upgrade independently of Bazel itself!
      </div>
    </div>

  {:else if tab === 'grammar'}
    <div class="space-y-3">
      <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {#each TYPE_CARDS as t (t.name)}
          <div class="rounded-md border border-border bg-card p-3">
            <div class="mb-1.5 flex items-center justify-between gap-1">
              <strong class="text-[12.5px]">{t.name}</strong>
              <Badge variant="outline" class="font-mono text-[10px]">{t.badge}</Badge>
            </div>
            <pre class="m-0 overflow-x-auto rounded bg-background p-2 font-mono text-[11px] leading-relaxed text-muted-foreground">{t.code}</pre>
          </div>
        {/each}
      </div>

      <div class="rounded-md border border-[#f85149]/40 bg-card p-3">
        <div class="mb-2 font-mono text-[11px] font-bold uppercase text-[#f85149]">6 Critical Starlark vs. Python Gotchas (Instant Errors!)</div>
        <div class="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
          {#each GOTCHAS as g (g.bad)}
            <div class="rounded border border-border bg-background p-2">
              <code class="block font-mono text-[11.5px] text-[#f85149]">{g.bad}</code>
              <span class="mt-1 block text-[11.5px] text-muted-foreground"><GlossaryText text={g.why} /></span>
            </div>
          {/each}
        </div>
      </div>

      <div class="rounded border border-border bg-card px-3 py-2 text-[12.5px] text-muted-foreground">
        <strong class="text-foreground">Module Encapsulation:</strong> Put <code>load()</code> at top of file. Symbols starting with <code>_</code> (e.g. <code>def _impl</code>) are strictly private. Use <code>visibility(["//bzl/..."])</code> at top of a <code>.bzl</code> file to lock who can <code>load()</code> it!
      </div>
    </div>

  {:else if tab === 'labels'}
    <div class="space-y-3">
      <p class="m-0 text-[13px] text-muted-foreground">Click any colored segment to inspect exact Bazel label, wildcard, and visibility rules:</p>
      <div class="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card p-3 font-mono text-[14px]">
        <button type="button" onclick={() => (selectedToken = 'repo')} class="cursor-pointer rounded border px-2.5 py-1.5 {selectedToken === 'repo' ? 'border-[#b392f0] bg-[#b392f0]/20 text-[#b392f0]' : 'border-border text-[#b392f0]/80 hover:bg-muted'}">@rules_cc</button>
        <button type="button" onclick={() => (selectedToken = 'pkg')} class="cursor-pointer rounded border px-2.5 py-1.5 {selectedToken === 'pkg' ? 'border-[#4c9aff] bg-[#4c9aff]/20 text-[#4c9aff]' : 'border-border text-[#4c9aff]/80 hover:bg-muted'}">//ivi/daemons/alert_daemon</button>
        <button type="button" onclick={() => (selectedToken = 'target')} class="cursor-pointer rounded border px-2.5 py-1.5 {selectedToken === 'target' ? 'border-[#3fb950] bg-[#3fb950]/20 text-[#3fb950]' : 'border-border text-[#3fb950]/80 hover:bg-muted'}">:alert_daemon</button>
        <span class="mx-2 text-muted-foreground">|</span>
        <button type="button" onclick={() => (selectedToken = 'wildcards')} class="cursor-pointer rounded border px-2.5 py-1.5 {selectedToken === 'wildcards' ? 'border-[#e3b341] bg-[#e3b341]/20 text-[#e3b341]' : 'border-border text-[#e3b341]/80 hover:bg-muted'}">//ivi/...</button>
        <button type="button" onclick={() => (selectedToken = 'visibility')} class="cursor-pointer rounded border px-2.5 py-1.5 {selectedToken === 'visibility' ? 'border-[#f85149] bg-[#f85149]/20 text-[#f85149]' : 'border-border text-[#f85149]/80 hover:bg-muted'}">//ivi/image:__pkg__</button>
      </div>

      <div class="rounded border border-l-[3px] border-border bg-card p-3.5" style="border-left-color: {activeToken.color}">
        <div class="mb-1.5 flex items-center justify-between gap-2">
          <strong class="text-[14px]" style="color: {activeToken.color}">{activeToken.title}</strong>
          <code class="rounded bg-muted px-2 py-0.5 font-mono text-[12px]">{activeToken.token}</code>
        </div>
        <p class="mt-0 mb-2.5 text-[13px] text-muted-foreground"><GlossaryText text={activeToken.meaning} /></p>
        <div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {#each activeToken.examples as ex (ex)}
            <div class="rounded border border-border bg-background px-2.5 py-1.5 font-mono text-[11.5px] text-foreground">{ex}</div>
          {/each}
        </div>
      </div>
    </div>

  {:else if tab === 'depsets'}
    <div class="space-y-3">
      <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div class="rounded border border-[#3fb950]/45 bg-card p-3">
          <div class="mb-1.5 font-mono text-[11px] font-bold uppercase text-[#3fb950]">✓ O(1) depset Pointer DAG (Zero Copies)</div>
          <svg viewBox="0 0 420 130" class="block h-auto w-full select-none" role="img" aria-label="depset O(1) shared pointer DAG">
            <rect x="150" y="8" width="120" height="28" rx="5" fill="rgba(63,185,80,0.2)" stroke="#3fb950" />
            <text x="210" y="26" text-anchor="middle" fill="#fff" font-size="11" font-family="monospace">app (app.o)</text>
            <line x1="185" y1="36" x2="105" y2="56" stroke="#3fb950" stroke-width="1.5" />
            <line x1="235" y1="36" x2="315" y2="56" stroke="#3fb950" stroke-width="1.5" />
            <rect x="35" y="56" width="140" height="26" rx="5" fill="rgba(76,154,255,0.18)" stroke="#4c9aff" />
            <text x="105" y="73" text-anchor="middle" fill="#fff" font-size="10.5" font-family="monospace">router (codecs, secoc)</text>
            <rect x="245" y="56" width="140" height="26" rx="5" fill="rgba(76,154,255,0.18)" stroke="#4c9aff" />
            <text x="315" y="73" text-anchor="middle" fill="#fff" font-size="10.5" font-family="monospace">sil_test (ecu_nodes)</text>
            <line x1="105" y1="82" x2="195" y2="98" stroke="#4c9aff" stroke-width="1.5" />
            <line x1="315" y1="82" x2="225" y2="98" stroke="#4c9aff" stroke-width="1.5" />
            <rect x="140" y="98" width="140" height="24" rx="5" fill="rgba(227,179,65,0.2)" stroke="#e3b341" />
            <text x="210" y="114" text-anchor="middle" fill="#e3b341" font-size="10.5" font-family="monospace">hal (1 shared pointer!)</text>
          </svg>
        </div>

        <div class="rounded border border-border bg-card p-3 space-y-2">
          <div class="font-mono text-[11px] font-bold uppercase text-primary">Inspect All 4 Traversal Orders</div>
          <div class="flex flex-wrap gap-1.5">
            {#each (['postorder', 'preorder', 'topological', 'default'] as DepsetOrder[]) as ord (ord)}
              <Button type="button" size="sm" variant={depsetOrder === ord ? 'default' : 'outline'} class="font-mono text-[11px]" onclick={() => (depsetOrder = ord)}>
                order="{ord}"
              </Button>
            {/each}
          </div>
          <div class="rounded bg-background p-2.5 space-y-1">
            <strong class="block text-[12.5px]">{activeOrder.title}</strong>
            <code class="block font-mono text-[11.5px] text-[#3fb950]">{activeOrder.output}</code>
            <p class="m-0 text-[12px] text-muted-foreground"><GlossaryText text={activeOrder.useCase} /></p>
            <p class="m-0 text-[11.5px] text-amber-400">⚠ <GlossaryText text={activeOrder.warning} /></p>
          </div>
        </div>
      </div>

      <CodeBlock
        variant="good"
        filename="Lazy depset Flattening via map_each (Zero O(N²) RAM!)"
        code={`# Build O(1) pointer graph during Analysis:
all_libs = depset(
    direct = [ctx.file.lib],
    transitive = [d[CcInfo].libs for d in ctx.attr.deps],
    order = "topological",
)

# Flatten ONCE lazily during Execution via pure map_each callback:
def _to_flag(f):
    return "-l:" + f.path

args = ctx.actions.args()
args.use_param_file("@%s")
args.add_all(all_libs, map_each = _to_flag, uniquify = True)`}
      />
    </div>

  {:else if tab === 'org-blueprint'}
    <div class="space-y-3.5">
      <!-- Top Selector Pills: Module vs Rule vs Symbolic Macro -->
      <div class="grid grid-cols-1 gap-2 md:grid-cols-3">
        {#each (['module', 'rule', 'macro'] as OrgKind[]) as k (k)}
          {@const item = ORG_BLUEPRINT[k]}
          <button
            type="button"
            onclick={() => (selectedOrg = k)}
            class="cursor-pointer rounded-md border p-3 text-left transition {selectedOrg === k ? 'bg-card shadow-sm' : 'border-border bg-background hover:bg-card/60'}"
            style={selectedOrg === k ? `border-color: ${item.color}; border-left-width: 4px;` : ''}
          >
            <div class="flex items-center justify-between gap-1">
              <strong class="text-[13px]" style="color: {item.color}">{item.title}</strong>
            </div>
            <div class="mt-1 font-mono text-[10.5px] text-muted-foreground">{item.phase}</div>
            <p class="mt-1 mb-0 text-[11.5px] text-muted-foreground"><GlossaryText text={item.creates} /></p>
          </button>
        {/each}
      </div>

      <!-- Production Repo Organization Map + Wiring Diagram -->
      <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div class="rounded-md border border-border bg-card p-3">
          <div class="mb-2 font-mono text-[11px] font-bold uppercase text-muted-foreground">
            Production Repo Organization (Click Any File)
          </div>
          <div class="space-y-1">
            {#each ORG_TREE as entry (entry.path)}
              {@const color = ORG_BLUEPRINT[entry.kind].color}
              {@const isMatch = selectedOrg === entry.kind}
              <button
                type="button"
                onclick={() => (selectedOrg = entry.kind)}
                class="flex w-full cursor-pointer items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-left transition {isMatch ? 'bg-muted/80' : 'border-transparent hover:bg-background'}"
                style={isMatch ? `border-color: ${color}` : ''}
              >
                <span class="font-mono text-[11.5px] text-foreground">{entry.path}</span>
                <span class="shrink-0 font-mono text-[10px]" style="color: {color}">{entry.kind.toUpperCase()}</span>
              </button>
            {/each}
          </div>
        </div>

        <!-- How All 3 Wire Together Visual Card + Use Cases -->
        <div class="rounded-md border border-l-[3px] border-border bg-card p-3 space-y-2.5" style="border-left-color: {activeOrg.color}">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <strong class="text-[13.5px]" style="color: {activeOrg.color}">{activeOrg.title}</strong>
            <Badge variant="outline" class="font-mono text-[10px]">{activeOrg.definedIn}</Badge>
          </div>
          <div class="rounded bg-background px-2.5 py-2 text-[12px] text-foreground">
            <strong>Rule of Thumb:</strong> <GlossaryText text={activeOrg.ruleOfThumb} />
          </div>
          <div>
            <div class="mb-1 font-mono text-[10.5px] uppercase text-[#3fb950]">Real-World Use Cases</div>
            <ul class="m-0 list-disc pl-[18px] text-[12.5px] text-muted-foreground [&>li]:mb-1">
              {#each activeOrg.useCases as uc (uc)}
                <li><GlossaryText text={uc} /></li>
              {/each}
            </ul>
          </div>
          <div class="rounded border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
            <span class="text-[#b392f0]">MODULE.bazel (Phase 0)</span> → <span class="text-[#4c9aff]">bzl/ Rule (Phase 2)</span> → <span class="text-[#3fb950]">bzl/ Macro (Phase 1)</span> → <span class="text-foreground">BUILD.bazel</span>
          </div>
        </div>
      </div>

      <!-- Side-by-Side: How to Define It vs How to Call It -->
      <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <CodeBlock variant="good" filename="DEFINE · {activeOrg.defFilename}" code={activeOrg.defCode} />
        <CodeBlock variant="neutral" filename="USE · {activeOrg.callFilename}" code={activeOrg.callCode} />
      </div>
    </div>

  {:else if tab === 'module-ext'}
    <CodeBlock variant="good" filename="MODULE.bazel + module_extension() + repository_rule()" code={CODE_MODULE_EXT} />

  {:else if tab === 'build-cc'}
    <CodeBlock variant="good" filename="ivi/hal/BUILD.bazel — Complete BUILD & rules_cc Surface" code={CODE_BUILD_CC} />

  {:else if tab === 'rules-actions'}
    <CodeBlock variant="good" filename="bzl/ivi_events_codegen.bzl — Provider init, ctx.actions, TreeArtifact, Param File & Runfiles" code={CODE_RULE_ACTIONS} />

  {:else if tab === 'macros-aspects'}
    <div class="space-y-3">
      <div class="overflow-x-auto rounded-md border border-border">
        <table class="w-full border-collapse text-left text-[12px]">
          <thead class="bg-card font-mono text-[10.5px] uppercase text-muted-foreground">
            <tr>
              <th class="border-b border-border px-2.5 py-2">Primitive</th>
              <th class="border-b border-border px-2.5 py-2">Runs At</th>
              <th class="border-b border-border px-2.5 py-2">Produces</th>
              <th class="border-b border-border px-2.5 py-2">Use When</th>
              <th class="border-b border-border px-2.5 py-2">Avoid When</th>
            </tr>
          </thead>
          <tbody>
            {#each DECISION_MATRIX as row (row.kind)}
              <tr class="border-t border-border">
                <td class="px-2.5 py-2 font-mono font-bold text-primary">{row.kind}</td>
                <td class="px-2.5 py-2 font-mono text-[11px]">{row.runsAt}</td>
                <td class="px-2.5 py-2 text-muted-foreground"><GlossaryText text={row.outputs} /></td>
                <td class="px-2.5 py-2 text-muted-foreground"><GlossaryText text={row.when} /></td>
                <td class="px-2.5 py-2 text-muted-foreground"><GlossaryText text={row.avoid} /></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <CodeBlock variant="good" filename="Symbolic Macro + Cross-Cutting Aspect + Declarative Toolchain" code={CODE_MACRO_ASPECT_TC} />
    </div>

  {:else if tab === 'transitions'}
    <CodeBlock variant="good" filename="Custom build_setting + 1:N Split transition() (Multi-ECU Release in 1 Build)" code={CODE_TRANSITIONS} />

  {:else if tab === 'query-test'}
    <CodeBlock variant="good" filename="Unit-Testing Starlark Rules + Profiling + Buildifier + 3 Query Engines" code={CODE_TEST_PROFILE} />
  {/if}
</div>
