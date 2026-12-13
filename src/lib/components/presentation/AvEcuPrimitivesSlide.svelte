<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { Button } from '#lib/components/ui/button/index.js';

  type AvTab = 'modules' | 'rules' | 'depsets' | 'macros' | 'picker';
  let tab = $state<AvTab>('modules');
  let selectedScenario = $state<string>('yocto-split');

  const MODULE_CATEGORIES = [
    {
      title: '1. Cross-Compiler & Qt/Wayland SDKs',
      items: 'ARM64 IVI GCC/LLVM, Qt/Wayland UI SDKs, NVIDIA/Qualcomm BSP headers',
      why: 'Pinned once by SHA-256 tarball URL inside module_extension() so every laptop & CI worker compiles identical IVI binaries.'
    },
    {
      title: '2. Multi-Repo HMI & Daemon Modules',
      items: 'If cluster_ui, navigation_hmi & alert_daemon live in separate Git repos, put BUILD.bazel in each repo & publish to Private BCR',
      why: 'Your integration repo pulls them cleanly via bazel_dep() & MVS without Yocto SRCREV manual bump scripts.'
    },
    {
      title: '3. Shared Org Packaging Rules (Private BCR)',
      items: 'rules_ivi_image (ivi_pkg_layer + ivi_system_image), rules_dbc, rules_misra, rules_pkg',
      why: 'Platform teams ship clean .bzl rules via Private BCR so feature teams never copy-paste packaging scripts.'
    },
    {
      title: '4. Pinned Host Codegen & Packagers',
      items: 'ivi_events.json -> C++ generator, QML shader compiler, pack_ivi_image, Python wheel locks',
      why: 'Fetched via use_extension() with reproducible = True so MODULE.bazel.lock never churns.'
    }
  ];

  const CODE_MODULE_DEFINE = `# Pattern A: Multi-Repo Component Teams -> Private BCR -> 1 Integration Image
# Repo 1: ivi-popup-hmi/BUILD.bazel (Team adds BUILD.bazel right next to their code!)
load("//bzl:ivi_image.bzl", "ivi_pkg_layer")

ivi_pkg_layer(
    name = "popup_overlay_pkg",
    bin = ":popup_overlay_bin",
    bin_name = "popup_overlay",
    systemd_unit = "popup_overlay.service",
    visibility = ["//visibility:public"],
)

# Repo 2: ivi-system-integration/MODULE.bazel (Pulls independent component repos!)
module(name = "ivi_vehicle_image", version = "1.0.0")
bazel_dep(name = "ivi_popup_hmi", version = "2.4.0")
bazel_dep(name = "ivi_cluster_hmi", version = "1.9.0")
bazel_dep(name = "ivi_alert_daemon", version = "3.1.0")
bazel_dep(name = "ivi_action_daemon", version = "2.0.2")

# Repo 2: ivi-system-integration/BUILD.bazel (1 IVI image from 4 external repos!)
ivi_system_image(
    name = "ivi_system_bundle",
    layers = [
        "@ivi_popup_hmi//:popup_overlay_pkg",
        "@ivi_cluster_hmi//:cluster_ui_pkg",
        "@ivi_alert_daemon//:alert_daemon_pkg",
        "@ivi_action_daemon//:action_daemon_pkg",
    ],
)`;

  const CODE_MODULE_USE = `# Pattern B: Monorepo + Yocto/Buildroot Base BSP Split (Fastest Team Velocity!)
# 1. Keep Yocto/Buildroot owning the slow-changing Linux kernel + base rootfs (monthly/quarterly)
# 2. Keep fast co-evolving HMI UIs + Daemons + IPC in ONE Bazel monorepo -> emit 1 tarball:

# $ bazel build //ivi/image:ivi_system_bundle   # Produces the application tar and manifest
# $ bazel run //ivi/image:flash_ivi_target     # Lists members and reads the manifest; no flashing

# Thin Yocto recipe (recipes-ivi/ivi-apps/ivi-apps_1.0.bb) drops Bazel's sealed bundle in /opt/ivi:
#   SRC_URI = "https://artifactory.corp/ivi/ivi_system_bundle-\${PV}.tar"
#   do_install() { tar -xf \${WORKDIR}/ivi_system_bundle-\${PV}.tar -C \${D}; }

# Can I bazel run a MODULE.bazel directly?
#   X NO — a Module is a dependency boundary (Phase 0), NOT an executable target!
#   ✓ YES — run an executable target exported BY a module or local image package:
#       bazel run @ivi_packager//tools:flash_ota -- --bundle=ivi_system_bundle.tar`;

  const IVI_RULES = [
    { name: 'ivi_events_codegen', desc: 'Compile shared ivi_events.json / DBC schemas into C++ headers via cfg="exec".' },
    { name: 'ivi_pkg_layer', desc: 'Wrap each HMI app or daemon binary + systemd .service unit + config into IviPackageInfo.' },
    { name: 'ivi_system_image', desc: 'Collect all IviPackageInfo depsets lazily and pack 1 deterministic rootfs .tar + SHA-256 manifest.' },
    { name: 'qml_shader_bundle', desc: 'Precompile Qt/Wayland QML UI assets & shaders into cacheable binary resources.' },
    { name: 'squashfs_verity_image', desc: 'Turn the packed IVI rootfs tree into a read-only dm-verity signed SquashFS partition.' },
    { name: 'hsm_sign_ota_bundle', desc: 'Route signed IVI system image through dedicated HSM exec_group for vehicle OTA.' }
  ];

  const CODE_RULE_IMAGE = `# bzl/ivi_image.bzl — Multi-Component Single-Image Packaging Rule
IviPackageInfo = provider(
    doc = "Transitive depset of IVI binaries, systemd units, and configs.",
    fields = {"entries": "depset", "files": "depset"},
)

def _ivi_system_image_impl(ctx):
    tar_out = ctx.actions.declare_file(ctx.label.name + ".tar")
    manifest_out = ctx.actions.declare_file(ctx.label.name + ".manifest.json")

    # Share transitive layer collections instead of flattening each one here.
    all_entries = depset(transitive = [l[IviPackageInfo].entries for l in ctx.attr.layers])
    all_files = depset(transitive = [l[IviPackageInfo].files for l in ctx.attr.layers])

    args = ctx.actions.args()
    args.use_param_file("@%s", use_always = True)
    args.set_param_file_format("multiline")
    args.add("--out-tar", tar_out)
    args.add("--out-manifest", manifest_out)
    args.add("--image-name", ctx.label.name)
    args.add_all(all_entries, format_each = "--entry=%s")

    ctx.actions.run(
        inputs = all_files,
        outputs = [tar_out, manifest_out],
        executable = ctx.executable._packager,   # cfg = "exec" deterministic Python packager
        arguments = [args],
        mnemonic = "IviImagePack",
    )
    return [DefaultInfo(files = depset([tar_out, manifest_out]))]`;

  const DEPSET_ROWS = [
    { what: 'IviPackageInfo Install Entries (/opt/ivi/bin/*, .service)', order: 'default', why: 'Sorted deterministically inside pack_ivi_image so tarball SHA-256 never drifts.', consumer: 'ivi_system_image packager' },
    { what: 'Generated IPC & HMI Headers (ivi_events.h)', order: 'default', why: 'Compiler resolves -isystem paths; O(1) DAG sharing avoids copy churn.', consumer: 'CppCompile sandbox inputs' },
    { what: 'Static Linker Archives (.a)', order: 'topological', why: 'Caller UI/daemon archive MUST precede callee lib on ld CLI!', consumer: 'CppLink linker argv' },
    { what: 'IPC / DBC / Signal JSON Contracts', order: 'postorder', why: 'Leaf sensor definitions appear before top-level alert validators.', consumer: 'ivi_events_codegen rule' },
    { what: 'ASPICE / Security SBOM Records', order: 'default', why: 'Walks all 200+ IVI targets in ivi_sbom_aspect with O(1) RAM.', consumer: 'Release SBOM manifest' },
    { what: 'QML Assets, Fonts & Translations', order: 'default', why: 'Keeps gigabytes of UI media cleanly tracked via Runfiles/Package layers.', consumer: 'ivi_pkg_layer + DefaultInfo' }
  ];

  const CODE_DEPSET_PACK = `# Why ivi_system_image uses depset instead of Python lists:
# Suppose 60 HMI + daemon components each bring configs, units & locales:

# X BAD (Naive list += across layers):
#   entries += layer[IviPackageInfo].entries.to_list()
#   -> Copies arrays at every intermediate layer -> O(N^2) Analysis RAM!

# ✓ GOOD (depset pointer DAG in IviPackageInfo):
all_entries = depset(
    direct = base_entries,
    transitive = [layer[IviPackageInfo].entries for layer in ctx.attr.layers],
)
args = ctx.actions.args()
args.use_param_file("@%s", use_always = True)
args.add_all(all_entries, format_each = "--entry=%s")`;

  const CODE_DEPSET_WHY = `# Bonus Benefit: Content-Addressed Image Rebuilds!
#
# Edit 1 line inside alert_daemon.cc:
#   1. cluster_ui.o   -> CACHED HIT (0s)
#   2. popup_overlay.o -> CACHED HIT (0s)
#   3. action_daemon.o -> CACHED HIT (0s)
#   4. ONLY alert_daemon_bin relinks
#   5. pack_ivi_image runs deterministically (mtime=0, sorted)
# Measure your own build: this example explains which inputs changed, not a time guarantee.`;

  const IVI_MACROS = [
    { name: 'ivi_component()', wraps: 'cc_library + private cc_test', enforces: 'Explicit consumer visibility + colocated unit tests wired automatically.' },
    { name: 'ivi_daemon_service()', wraps: 'ivi_component + cc_binary + .service + ivi_pkg_layer', enforces: 'Standardizes hardened systemd security flags & IPC deps for daemons.' },
    { name: 'ivi_hmi_app()', wraps: 'ivi_component + qml_bundle + cc_binary + ivi_pkg_layer', enforces: 'Blocks HMI apps from importing //ivi/hal hardware drivers directly.' },
    { name: 'ivi_system_release()', wraps: 'ivi_system_image + sbom_aspect + flash_ivi_target', enforces: 'Produces tarball + SHA-256 manifest + SBOM provenance in 1 call.' },
    { name: 'ivi_package_audit()', wraps: 'macro(finalizer = True)', enforces: 'Runs at end of BUILD file: fails if any UI/daemon lacks unit test or .service!' }
  ];

  const CODE_MACRO_DEFINE = `# bzl/ivi_component.bzl — Bazel 8/9 Symbolic Macro (Phase 1 Loading)
load("@rules_cc//cc:defs.bzl", "cc_library", "cc_test")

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
            visibility = ["//visibility:private"],  # Protected by Symbolic Macro!
        )

ivi_component = macro(
    implementation = _ivi_component_impl,
    attrs = {
        "srcs": attr.label_list(allow_files = [".cc", ".h"], default = []),
        "hdrs": attr.label_list(allow_files = [".h"], default = []),
        "deps": attr.label_list(default = [], configurable = True),
        "implementation_deps": attr.label_list(default = [], configurable = True),
        "defines": attr.string_list(default = [], configurable = True),
        "test_srcs": attr.label_list(allow_files = [".cc"], default = [], configurable = False),
        "test_deps": attr.label_list(default = [], configurable = False),
    },
)`;

  const CODE_MACRO_CALL = `# ivi/hmi/popup_overlay/BUILD.bazel
# What HMI engineers ACTUALLY write — plus ivi_pkg_layer for 1-image packing!

load("@rules_cc//cc:defs.bzl", "cc_binary")
load("//bzl:ivi_component.bzl", "ivi_component")
load("//bzl:ivi_image.bzl", "ivi_pkg_layer")

ivi_component(
    name = "popup_overlay",
    hdrs = ["popup_overlay.h"],
    srcs = ["popup_overlay.cc"],
    deps = ["//ivi/ipc:event_bus"],
    test_srcs = ["popup_overlay_test.cc"],
    visibility = ["//ivi/image:__pkg__", "//sim/ivi:__pkg__"],
)

cc_binary(name = "popup_overlay_bin", srcs = ["popup_overlay_main.cc"], deps = [":popup_overlay"])

ivi_pkg_layer(
    name = "popup_overlay_pkg",
    bin = ":popup_overlay_bin",
    bin_name = "popup_overlay",
    systemd_unit = "popup_overlay.service",
    visibility = ["//ivi/image:__pkg__"],
)`;

  const PICKER_SCENARIOS = [
    {
      id: 'yocto-split',
      prompt: 'Replace Yocto/Buildroot slow loops for HMI + daemons -> 1 image',
      primitive: 'Yocto Base OS + Bazel ivi_system_image (.tar / SquashFS)',
      phase: 'Two-Layer Architecture · Fast App Partition + Stable Linux BSP',
      badgeColor: 'border-[#3fb950]/50 bg-[#3fb950]/15 text-[#7ee787]',
      why: 'The OS team supplies the kernel, bootloader and base system. The application team can use Bazel to build the programs, test their behavior and package the files. A production integration must supply compatible board binaries; the local example does not.',
      avoid: 'Do NOT force BitBake to recompile daily HMI C++/Qt code, and do NOT try to rewrite kernel kbuild inside Starlark.',
      snippet: `# 1. Check behavior, then make the archive:\nbazel test //sim/ivi:ivi_e2e_sil_test && bazel build //ivi/image:ivi_system_bundle\n# 2. For production, integrate board-compatible files into the base OS.`
    },
    {
      id: 'multirepo',
      prompt: 'Code lives in separate repos vs integration repo -> 1 IVI image',
      primitive: 'BUILD.bazel per component repo + Private BCR -> Integration Repo',
      phase: 'Phase 0 (Bzlmod MVS) -> Phase 3 (ivi_system_image)',
      badgeColor: 'border-[#b392f0]/50 bg-[#b392f0]/15 text-[#c4b5fd]',
      why: 'Put BUILD.bazel + ivi_pkg_layer right inside each component repository so teams build & test locally. Publish versions to a Private BCR, and have ONE lightweight integration repo pull @ivi_popup_hmi, @ivi_cluster_hmi, @ivi_alert_daemon via bazel_dep() into ivi_system_image(). Keep tightly co-evolving components in a monorepo whenever possible!',
      avoid: 'Do NOT maintain an empty wrapper repo trying to build external raw source without BUILD.bazel via fragile cmake()/genrule() glue.',
      snippet: `bazel_dep(name = "ivi_popup_hmi", version = "2.4.0")\nivi_system_image(name = "ivi_system_bundle", layers = ["@ivi_popup_hmi//:popup_overlay_pkg", ...])`
    },
    {
      id: 'pkg-run',
      prompt: 'Build the application archive and inspect it with bazel run',
      primitive: 'ivi_system_image (bazel build) + :flash_ivi_target (bazel run)',
      phase: 'Phase 3 Sandbox (build) -> Outside Sandbox (run)',
      badgeColor: 'border-[#4c9aff]/50 bg-[#4c9aff]/15 text-[#7cc0ff]',
      why: 'A module is not a runnable target. Build the archive, then run the supplied inspector to list its contents. A production publisher or board flasher would be a different tool.',
      avoid: 'Do NOT run scp/fastboot/curl inside a bazel build rule action (violates sandbox hermeticity & breaks Remote Cache).',
      snippet: `bazel build //ivi/image:ivi_system_bundle   # .tar + manifest\nbazel run //ivi/image:flash_ivi_target      # Dry-run archive inspector only`
    },
    {
      id: 'codegen',
      prompt: 'Share 1 IPC alert/action header across HMI UIs & daemons',
      primitive: 'CUSTOM RULE (ivi_events_codegen + cfg="exec")',
      phase: 'Phase 2 · Analysis -> Phase 3 · Execution',
      badgeColor: 'border-[#4c9aff]/50 bg-[#4c9aff]/15 text-[#7cc0ff]',
      why: 'Generating ivi_events.h from idl/ivi_events.json guarantees alert_daemon, action_daemon, cluster_ui, and popup_overlay always compile against identical event IDs and climate bounds.',
      avoid: 'Do NOT copy-paste magic hex constants across 4 Git repos or commit hand-edited generated headers.',
      snippet: `ivi_events_codegen(name = "ivi_events_hdr", spec = "ivi_events.json", out_header = "ivi_events.h")`
    },
    {
      id: 'depset-pack',
      prompt: 'Collect 60+ HMI/daemon binaries, units & assets without OOM',
      primitive: 'DEPSET (IviPackageInfo + args.use_param_file)',
      phase: 'Phase 2 · O(1) Merge -> Phase 3 Lazy Flatten',
      badgeColor: 'border-[#e3b341]/50 bg-[#e3b341]/15 text-[#f2cc60]',
      why: 'depset merges transitive install layers in O(1) memory during Analysis and flattens them once inside pack_ivi_image using a multiline paramfile.',
      avoid: 'Do NOT call depset.to_list() or concatenate raw Starlark lists inside image rules.',
      snippet: `depset(direct = base_entries, transitive = [l[IviPackageInfo].entries for l in ctx.attr.layers])`
    },
    {
      id: 'crosscut',
      prompt: 'Extract SBOM / license inventory across 100 IVI binaries',
      primitive: 'ASPECT + DEPSET (ivi_sbom_aspect)',
      phase: 'Phase 2 · Sideways DAG Walk',
      badgeColor: 'border-[#b392f0]/50 bg-[#b392f0]/15 text-[#c4b5fd]',
      why: 'Aspects walk deps and implementation_deps sideways from CLI or finalizer rules without forcing HMI teams to modify BUILD.bazel.',
      avoid: 'Do NOT hand-maintain separate CSV spreadsheets of component versions.',
      snippet: `bazel build //ivi/image:ivi_demo --aspects=//bzl:sbom_aspect.bzl%ivi_sbom_aspect --output_groups=sbom`
    }
  ];

  const activeScenario = $derived(
    PICKER_SCENARIOS.find((s) => s.id === selectedScenario) ?? PICKER_SCENARIOS[0]
  );

  function tabIdx(t: AvTab): number {
    return t === 'modules' ? 0 : t === 'rules' ? 1 : t === 'depsets' ? 2 : t === 'macros' ? 3 : 4;
  }
</script>

<div class="mb-4 space-y-3.5 rounded-md border border-border bg-background p-3.5">
  <p class="text-sm text-muted-foreground">Design reference: the supplied project implements the generator, component macro, package layers and archive inspector. Separate component repositories, signing services and board deployment are examples of how a larger team could extend it.</p>
  <!-- Top Tab Strip -->
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" variant={tab === 'modules' ? 'default' : 'outline'} onclick={() => (tab = 'modules')}>
        1. Multi-Repo, Yocto Split & Modules
      </Button>
      <Button type="button" size="sm" variant={tab === 'rules' ? 'default' : 'outline'} onclick={() => (tab = 'rules')}>
        2. Packaging & Codegen Rules
      </Button>
      <Button type="button" size="sm" variant={tab === 'depsets' ? 'default' : 'outline'} onclick={() => (tab = 'depsets')}>
        3. Depsets (O(1) Image Layers)
      </Button>
      <Button type="button" size="sm" variant={tab === 'macros' ? 'default' : 'outline'} onclick={() => (tab = 'macros')}>
        4. Symbolic Macros (Team APIs)
      </Button>
      <Button type="button" size="sm" variant={tab === 'picker' ? 'default' : 'outline'} onclick={() => (tab = 'picker')}>
        5. IVI Decision Picker
      </Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-emerald-500/50 bg-emerald-500/15 text-emerald-300">
      IVI Multi-Component 1-Image Blueprint
    </Badge>
  </div>

  <!-- Always-Visible 4-Primitive IVI Pipeline Strip -->
  <svg viewBox="0 0 920 96" class="block h-auto w-full select-none" role="img" aria-label="4-layer IVI ECU Bazel primitive pipeline">
    {#each [
      { idx: 0, title: '1. MODULE (Phase 0)', sub: 'Component Repos, SDKs & BCR', col: '#b392f0', t: 'modules' as AvTab },
      { idx: 1, title: '2. RULE (Phase 2)', sub: 'IPC Header + 1-Image .tar', col: '#4c9aff', t: 'rules' as AvTab },
      { idx: 2, title: '3. DEPSET (Providers)', sub: 'Bins, Units & Configs O(1)', col: '#e3b341', t: 'depsets' as AvTab },
      { idx: 3, title: '4. MACRO (Phase 1)', sub: 'ivi_component() Team API', col: '#3fb950', t: 'macros' as AvTab }
    ] as box (box.idx)}
      {@const x = 10 + box.idx * 228}
      {@const active = tabIdx(tab) === box.idx || tab === 'picker'}
      {#if box.idx < 3}
        <line x1={x + 210} y1="48" x2={x + 228} y2="48" stroke="#64748b" stroke-width="2" />
        <polygon points="{x + 228},48 {x + 220},44 {x + 220},52" fill="#64748b" />
      {/if}
      <g
        role="button"
        tabindex="0"
        class="svg-clickable svg-focus"
        aria-label={box.title}
        onclick={() => (tab = box.t)}
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            tab = box.t;
          }
        }}
      >
        <rect
          {x}
          y="10"
          width="210"
          height="76"
          rx="7"
          fill={active ? 'rgba(30,41,59,0.9)' : 'rgba(15,23,42,0.55)'}
          stroke={box.col}
          stroke-width={tabIdx(tab) === box.idx ? '2.5' : '1.3'}
        />
        <text x={x + 105} y="38" text-anchor="middle" fill={box.col} font-size="11.5" font-family="monospace" font-weight="700">{box.title}</text>
        <text x={x + 105} y="62" text-anchor="middle" fill="#e2e8f0" font-size="10.5">{box.sub}</text>
      </g>
    {/each}
  </svg>

  {#if tab === 'modules'}
    <div class="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-4">
      {#each MODULE_CATEGORIES as mc (mc.title)}
        <div class="rounded border border-border bg-card p-3">
          <div class="mb-1 font-mono text-[11px] font-bold text-[#c4b5fd]">{mc.title}</div>
          <div class="mb-1 text-[12px] font-medium text-foreground"><GlossaryText text={mc.items} /></div>
          <p class="m-0 text-[11.5px] text-muted-foreground"><GlossaryText text={mc.why} /></p>
        </div>
      {/each}
    </div>

    <div class="rounded border border-l-[3px] border-border border-l-[#3fb950] bg-card px-3.5 py-2 text-[12.5px] text-muted-foreground">
      <strong class="text-[#7ee787]">Multi-Repo vs. Monorepo Answer:</strong> <GlossaryText text="Put BUILD.bazel inside EVERY component repo (so HMI UI teams and daemon teams test independently). If repos must stay separate, publish them to a Private BCR and pull them via bazel_dep() into 1 integration repo building ivi_system_bundle. Or better yet for tightly coupled HMI + Daemons: place them in one monorepo!" />
    </div>

    <div class="rounded border border-l-[3px] border-border border-l-[#4c9aff] bg-card px-3.5 py-2.5 text-[12.5px] text-muted-foreground">
      <strong class="text-[#7cc0ff]">Can I <code>bazel run</code> a Module as a packaging target?</strong>
      <GlossaryText text="No. MODULE.bazel describes dependencies, not an executable. Build //ivi/image:ivi_system_bundle to produce the archive. Run //ivi/image:flash_ivi_target to inspect it. This project has no flashing step." />
    </div>

    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <CodeBlock variant="good" filename="MULTI-REPO · Private BCR -> 1 Integration Image" code={CODE_MODULE_DEFINE} />
      <CodeBlock variant="good" filename="YOCTO BASE BSP + BAZEL IVI STACK · 1-Image Pattern" code={CODE_MODULE_USE} />
    </div>

  {:else if tab === 'rules'}
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {#each IVI_RULES as r (r.name)}
        <div class="rounded border border-border bg-card p-2.5">
          <code class="block font-mono text-[11.5px] font-bold text-[#7cc0ff]">{r.name}</code>
          <p class="mt-1 mb-0 text-[12px] text-muted-foreground"><GlossaryText text={r.desc} /></p>
        </div>
      {/each}
    </div>

    <div class="grid grid-cols-1 gap-2.5 md:grid-cols-2">
      <div class="rounded border border-l-[3px] border-border border-l-[#3fb950] bg-card p-3">
        <div class="mb-1 font-mono text-[10.5px] font-bold uppercase text-[#3fb950]">✓ Packaging & Rule Best Practices</div>
        <ul class="m-0 list-disc pl-[18px] text-[12px] text-muted-foreground [&>li]:mb-1">
          <li><GlossaryText text='Zero out mtime=0, uid=0, gid=0 and sort tar paths alphabetically so two machines emit byte-identical ivi_system_bundle.tar!' /></li>
          <li><GlossaryText text='Pass host generators & tar packagers via cfg="exec" so Linux/macOS CI builds ARM64 IVI images seamlessly.' /></li>
          <li><GlossaryText text="Pass collected binary/unit paths lazily via use_param_file so scaling to 100 services never overflows CLI ARG_MAX." /></li>
        </ul>
      </div>
      <div class="rounded border border-l-[3px] border-border border-l-[#f85149] bg-card p-3">
        <div class="mb-1 font-mono text-[10.5px] font-bold uppercase text-[#f85149]">✕ Packaging Anti-Patterns to Ban</div>
        <ul class="m-0 list-disc pl-[18px] text-[12px] text-muted-foreground [&>li]:mb-1">
          <li><GlossaryText text="Never call depset.to_list() inside ivi_system_image(), and never invoke raw host tar without sorting or clamping timestamps." /></li>
          <li><GlossaryText text="Never upload or flash target hardware inside bazel build actions — keep deploy/flash strictly in bazel run targets." /></li>
          <li><GlossaryText text="Never write a custom rule() just to bundle a C++ library + unit test — use a Symbolic Macro instead." /></li>
        </ul>
      </div>
    </div>

    <CodeBlock variant="good" filename="ivi-ecu-project/bzl/ivi_image.bzl (Single-Image Packager Rule)" code={CODE_RULE_IMAGE} />

  {:else if tab === 'depsets'}
    <div class="overflow-x-auto rounded-md border border-border">
      <table class="w-full border-collapse text-left text-[12px]">
        <thead class="bg-card font-mono text-[10.5px] uppercase text-muted-foreground">
          <tr>
            <th class="border-b border-border px-2.5 py-2">IVI Artifact Carried</th>
            <th class="border-b border-border px-2.5 py-2">depset order=</th>
            <th class="border-b border-border px-2.5 py-2">Why This Exact Order Matters</th>
            <th class="border-b border-border px-2.5 py-2">Flattened Once By</th>
          </tr>
        </thead>
        <tbody>
          {#each DEPSET_ROWS as row (row.what)}
            <tr class="border-t border-border">
              <td class="px-2.5 py-2 font-medium text-foreground"><GlossaryText text={row.what} /></td>
              <td class="px-2.5 py-2 font-mono font-bold text-[#e3b341]">"{row.order}"</td>
              <td class="px-2.5 py-2 text-muted-foreground"><GlossaryText text={row.why} /></td>
              <td class="px-2.5 py-2 font-mono text-[11px] text-[#7cc0ff]"><GlossaryText text={row.consumer} /></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <CodeBlock variant="good" filename="bzl/ivi_image.bzl (O(1) Layer Collection)" code={CODE_DEPSET_PACK} />
      <CodeBlock variant="neutral" filename="Why Incremental Builds Beat Yocto Loops" code={CODE_DEPSET_WHY} />
    </div>

  {:else if tab === 'macros'}
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {#each IVI_MACROS as m (m.name)}
        <div class="rounded border border-border bg-card p-2.5">
          <code class="block font-mono text-[12px] font-bold text-[#3fb950]">{m.name}</code>
          <div class="mt-0.5 font-mono text-[10.5px] text-muted-foreground">{m.wraps}</div>
          <p class="mt-1 mb-0 text-[12px] text-muted-foreground"><GlossaryText text={m.enforces} /></p>
        </div>
      {/each}
    </div>

    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <CodeBlock variant="good" filename="DEFINE · ivi-ecu-project/bzl/ivi_component.bzl" code={CODE_MACRO_DEFINE} />
      <CodeBlock variant="good" filename="USE · ivi/hmi/popup_overlay/BUILD.bazel" code={CODE_MACRO_CALL} />
    </div>

  {:else}
    <div class="flex flex-wrap gap-1.5">
      {#each PICKER_SCENARIOS as s (s.id)}
        <Button
          type="button"
          size="xs"
          variant={selectedScenario === s.id ? 'default' : 'outline'}
          onclick={() => (selectedScenario = s.id)}
        >
          {s.prompt}
        </Button>
      {/each}
    </div>

    <div class="space-y-3 rounded-md border border-border bg-card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <Badge variant="outline" class="font-mono text-[11.5px] {activeScenario.badgeColor}">
            ✓ USE: {activeScenario.primitive}
          </Badge>
          <Badge variant="outline" class="font-mono text-[10.5px]">{activeScenario.phase}</Badge>
        </div>
      </div>

      <p class="m-0 text-[13px] leading-relaxed text-foreground">
        <GlossaryText text={activeScenario.why} />
      </p>

      <div class="rounded border border-l-[3px] border-border border-l-[#f85149] bg-background px-3 py-2 text-[12px] text-muted-foreground">
        <strong class="text-[#f85149]">✕ Do NOT use:</strong> <GlossaryText text={activeScenario.avoid} />
      </div>

      <CodeBlock variant="good" filename="IVI ECU Pattern Signature" code={activeScenario.snippet} />
    </div>
  {/if}
</div>
