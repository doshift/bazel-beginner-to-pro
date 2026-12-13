<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';

  type ProTab = 'exec-groups' | 'macros-finalizers' | 'rules-advanced' | 'aspects-pro' | 'config-label-flags' | 'toolchains-res';

  let tab = $state<ProTab>('exec-groups');
  let egMode = $state<'aeg' | 'manual' | 'legacy'>('aeg');

  const CODE_EXEC_GROUPS = `# 1. Automatic Execution Groups (AEGs — /extending/auto-exec-groups)
ctx.actions.run(executable = ctx.toolchains["//tools:codegen_type"].tool,
                toolchain = "//tools:codegen_type", ...)    # Routes to Linux RBE!
ctx.actions.run(executable = ctx.toolchains["//tools:signer_type"].tool,
                toolchain = "//tools:signer_type", ...)     # Routes to HSM Signer!
ctx.actions.run(executable = ctx.executable._helper, toolchain = None, ...)

# 2. Custom exec_groups (/extending/exec-groups): 2+ toolchains on 1 action OR custom RAM/pool
ecu_firmware = rule(
    implementation = _fw_impl,
    exec_groups = {
        "cpp_link": exec_group(toolchains = ["@bazel_tools//tools/cpp:toolchain_type"]),
        "hil_sign": exec_group(exec_compatible_with = ["//platforms:hsm"], toolchains = ["//tools:signer"]),
    },
)  # BUILD override: exec_properties = {"cpp_link.mem": "32g", "hil_sign.pool": "hsm_signed"}`;

  const CODE_FINALIZERS = `# Symbolic Macro w/ inherit_attrs + Rule Finalizer (/extending/macros)
ivi_component = macro(
    implementation = _impl,
    inherit_attrs = cc_library,   # Inherits cc_library attrs cleanly
    attrs = {"test_srcs": attr.label_list(allow_files = [".cc"], configurable = False)},
)

def _pkg_audit_finalizer_impl(name, visibility):
    tests = [":" + n for n, r in native.existing_rules().items() if r["kind"] == "cc_test"]
    native.test_suite(name = name, tests = tests, visibility = visibility)

ivi_package_suite = macro(implementation = _pkg_audit_finalizer_impl, finalizer = True, attrs = {})`;

  const CODE_RULES_ADVANCED = `# Executable/Test Rules, Runfiles, Config Fragments & Code Coverage (/extending/rules)
def _sil_runner_impl(ctx):
    copts = ctx.fragments.cpp.copts  # Requires fragments = ["cpp"] on rule()
    runner = ctx.actions.declare_file(ctx.label.name + "_runner.sh")
    ctx.actions.write(output = runner, content = "#!/bin/bash\\nexec ...\\n", is_executable = True)

    runfiles = ctx.runfiles(
        files = ctx.files.data,
        symlinks = {"config/ivi_events.json": ctx.file.schema},   # Inside _main/
        root_symlinks = {"ext_tool/bin": ctx.file.tool},          # Top of runfiles tree!
    ).merge_all([d[DefaultInfo].default_runfiles for d in ctx.attr.deps])

    cov = coverage_common.instrumented_files_info(
        ctx, source_attributes = ["srcs"], dependency_attributes = ["deps"], extensions = ["c", "cc", "h"],
    )
    return [DefaultInfo(executable = runner, runfiles = runfiles), cov]`;

  const CODE_ASPECTS_PRO = `# Rule-Attached & Chained Aspect-on-Aspect (/extending/aspects)
compile_info_aspect = aspect(
    implementation = _compile_info_impl,
    attr_aspects = ["deps", "implementation_deps"],
    required_providers = [CcInfo],
)
misra_aspect = aspect(
    implementation = _misra_impl,
    attr_aspects = ["deps"],
    required_aspect_providers = [CompileMetaInfo],  # Consumes base aspect!
    requires = [compile_info_aspect],               # Runs base aspect first!
)
# Attach inside a rule so callers NEVER need CLI --aspects flags:
ivi_compliance_report = rule(implementation = _rep, attrs = {"targets": attr.label_list(aspects = [misra_aspect])})`;

  const CODE_CONFIG_FLAGS = `# label_flag, .bazelrc --flag_alias & 1:2+ Split Transitions (/extending/config)
label_flag(name = "active_sensor_hal", build_setting_default = "//ivi/hal:sensor_bridge")
# .bazelrc: common --flag_alias=popup_filter=//platforms:enable_popup_filter  ->  bazel test //... --popup_filter=false

def _split_ecu_impl(settings, attr):
    return {
        "sim":   {"//command_line_option:platforms": "//platforms:host_sim"},
        "arm64": {"//command_line_option:platforms": "//platforms:ivi_arm64_sim"},
    }
split_ecu = transition(implementation = _split_ecu_impl, inputs = [], outputs = ["//command_line_option:platforms"])
# Rule accesses both variants via ctx.split_attr.image["sim"] & ctx.split_attr.image["arm64"]!`;

  const CODE_TOOLCHAINS_RES = `# Mandatory vs Optional Toolchains & Debugging (/extending/toolchains)
my_ivi_rule = rule(
    implementation = _impl,
    toolchains = [
        "@bazel_tools//tools/cpp:toolchain_type",
        config_common.toolchain_type("//tools:misra_scanner_type", mandatory = False),  # Optional!
    ],
)
# Debug ANY "No matching toolchains found" error in 1 command:
$ bazel build //ivi/image:ivi_demo --platforms=//platforms:ivi_arm64_sim --toolchain_resolution_debug='.*'`;
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5 space-y-3">
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" variant={tab === 'exec-groups' ? 'default' : 'outline'} onclick={() => (tab = 'exec-groups')}>1. Exec Groups &amp; AEGs</Button>
      <Button type="button" size="sm" variant={tab === 'macros-finalizers' ? 'default' : 'outline'} onclick={() => (tab = 'macros-finalizers')}>2. Finalizers &amp; Macros</Button>
      <Button type="button" size="sm" variant={tab === 'rules-advanced' ? 'default' : 'outline'} onclick={() => (tab = 'rules-advanced')}>3. Runfiles &amp; Coverage</Button>
      <Button type="button" size="sm" variant={tab === 'aspects-pro' ? 'default' : 'outline'} onclick={() => (tab = 'aspects-pro')}>4. Chained Aspects</Button>
      <Button type="button" size="sm" variant={tab === 'config-label-flags' ? 'default' : 'outline'} onclick={() => (tab = 'config-label-flags')}>5. label_flag &amp; Transitions</Button>
      <Button type="button" size="sm" variant={tab === 'toolchains-res' ? 'default' : 'outline'} onclick={() => (tab = 'toolchains-res')}>6. Toolchain Resolution</Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">
      100% of bazel.build/extending/*
    </Badge>
  </div>

  {#if tab === 'exec-groups'}
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" variant="outline" class={egMode === 'aeg' ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400' : ''} onclick={() => (egMode = 'aeg')}>
        ✓ Automatic Exec Groups (AEGs · Default)
      </Button>
      <Button type="button" size="sm" variant="outline" class={egMode === 'manual' ? 'border-primary/50 bg-primary/15 text-primary' : ''} onclick={() => (egMode = 'manual')}>
        ⚙ Custom exec_groups (2+ Toolchains / Custom RAM)
      </Button>
      <Button type="button" size="sm" variant="outline" class={egMode === 'legacy' ? 'border-red-500/50 bg-red-500/15 text-red-400' : ''} onclick={() => (egMode = 'legacy')}>
        ✕ Pre-AEG Rule-Level Single Platform (Why It Failed)
      </Button>
    </div>

    <svg viewBox="0 0 920 138" class="block h-auto w-full select-none" role="img" aria-label="Execution Groups vs Automatic Execution Groups diagram">
      <rect x="10" y="18" width="222" height="100" rx="7" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" stroke-width="1.6" />
      <text x="24" y="42" fill="#7cc0ff" font-size="11.5" font-family="monospace" font-weight="700">1 RULE TARGET</text>
      <text x="24" y="65" fill="#fff" font-size="12.5" font-weight="700">//ivi/image:ota_signed</text>
      <text x="24" y="87" fill="#e2e8f0" font-size="11">Action A: C++ Link (Linux)</text>
      <text x="24" y="105" fill="#e2e8f0" font-size="11">Action B: HSM Sign (Signer)</text>

      {#if egMode === 'legacy'}
        <line x1="232" y1="68" x2="342" y2="68" stroke="#f85149" stroke-width="2" stroke-dasharray="5 3" />
        <rect x="344" y="20" width="564" height="96" rx="7" fill="rgba(248,81,73,0.16)" stroke="#f85149" stroke-width="1.8" />
        <text x="364" y="48" fill="#f85149" font-size="12.5" font-family="monospace" font-weight="700">✕ RESOLUTION FAILURE (PRE-AEG)</text>
        <text x="364" y="72" fill="#fff" font-size="12">Rule forced ONE execution platform to satisfy BOTH C++ AND HSM Signer!</text>
        <text x="364" y="95" fill="#cbd5e1" font-size="11">No single worker has both toolchains → build aborts unless you split targets.</text>
      {:else}
        <line x1="232" y1="50" x2="342" y2="40" stroke="#3fb950" stroke-width="2" />
        <line x1="232" y1="86" x2="342" y2="98" stroke="#b392f0" stroke-width="2" />
        <rect x="344" y="12" width="564" height="52" rx="6" fill="rgba(63,185,80,0.16)" stroke="#3fb950" stroke-width="1.6" />
        <text x="362" y="34" fill="#3fb950" font-size="11.5" font-family="monospace" font-weight="700">
          {egMode === 'aeg' ? 'AEG #1 · toolchain = "//tools:cpp_type"' : 'exec_group("cpp_link") · exec_properties = {"cpp_link.mem": "32g"}'}
        </text>
        <text x="362" y="53" fill="#e2e8f0" font-size="11">Routes Action A → High-RAM Linux x86_64 RBE Worker Pool</text>

        <rect x="344" y="76" width="564" height="52" rx="6" fill="rgba(179,146,240,0.16)" stroke="#b392f0" stroke-width="1.6" />
        <text x="362" y="98" fill="#c4b5fd" font-size="11.5" font-family="monospace" font-weight="700">
          {egMode === 'aeg' ? 'AEG #2 · toolchain = "//tools:signer_type"' : 'exec_group("hil_sign") · exec_properties = {"hil_sign.pool": "hsm"}'}
        </text>
        <text x="362" y="117" fill="#e2e8f0" font-size="11">Routes Action B → Dedicated HSM Signing Pool (Zero Manual Target Split!)</text>
      {/if}
    </svg>
    <CodeBlock variant="good" filename="Automatic & Custom Execution Groups" code={CODE_EXEC_GROUPS} />

  {:else if tab === 'macros-finalizers'}
    <!-- Package Loading Timeline SVG -->
    <svg viewBox="0 0 920 116" class="block h-auto w-full select-none" role="img" aria-label="Symbolic macro and rule finalizer evaluation timeline">
      {#each [
        { t: '1. Normal Rules & Symbolic Macros', sub: 'ivi_component() expands cc_library + private cc_test', c: '#4c9aff' },
        { t: '2. BUILD.bazel File Finishes', sub: 'All targets registered (lazy evaluation preserved)', c: '#e3b341' },
        { t: '3. Finalizer Runs (finalizer=True)', sub: 'Safely reads native.existing_rules() in pkg', c: '#b392f0' },
        { t: '4. Emits Audit / test_suite', sub: 'Auto-wires :pkg_suite across all cc_tests!', c: '#3fb950' }
      ] as step, i (step.t)}
        {@const x = 10 + i * 228}
        {#if i < 3}
          <line x1={x + 210} y1="58" x2={x + 228} y2="58" stroke="#94a3b8" stroke-width="2" />
          <polygon points="{x + 228},58 {x + 220},54 {x + 220},62" fill="#94a3b8" />
        {/if}
        <rect {x} y="16" width="210" height="84" rx="7" fill="rgba(30,41,59,0.65)" stroke={step.c} stroke-width="1.6" />
        <text x={x + 105} y="44" text-anchor="middle" fill={step.c} font-size="11" font-family="monospace" font-weight="700">{step.t}</text>
        <text x={x + 105} y="70" text-anchor="middle" fill="#e2e8f0" font-size="10.5">{step.sub.slice(0, 32)}</text>
        <text x={x + 105} y="86" text-anchor="middle" fill="#94a3b8" font-size="10">{step.sub.slice(32)}</text>
      {/each}
    </svg>
    <CodeBlock variant="good" filename="Symbolic Macros, inherit_attrs & Rule Finalizers" code={CODE_FINALIZERS} />

  {:else if tab === 'rules-advanced'}
    <!-- Runfiles Tree & Coverage SVG -->
    <svg viewBox="0 0 920 144" class="block h-auto w-full select-none" role="img" aria-label="Runfiles symlinks vs root_symlinks and code coverage instrumentation">
      <rect x="12" y="14" width="580" height="116" rx="7" fill="rgba(76,154,255,0.12)" stroke="#4c9aff" stroke-width="1.6" />
      <text x="26" y="36" fill="#7cc0ff" font-size="11.5" font-family="monospace" font-weight="700">EXECUTION RUNFILES TREE (ivi_e2e_sil_test.runfiles/)</text>
      <rect x="28" y="48" width="260" height="68" rx="5" fill="rgba(63,185,80,0.16)" stroke="#3fb950" />
      <text x="158" y="70" text-anchor="middle" fill="#3fb950" font-size="11.5" font-family="monospace" font-weight="700">symlinks = {'{...}'}</text>
      <text x="158" y="90" text-anchor="middle" fill="#e2e8f0" font-size="10.5">Mounted under _main/config/ivi_events.json</text>
      <text x="158" y="106" text-anchor="middle" fill="#94a3b8" font-size="10">Main repo relative paths</text>

      <rect x="308" y="48" width="268" height="68" rx="5" fill="rgba(179,146,240,0.16)" stroke="#b392f0" />
      <text x="442" y="70" text-anchor="middle" fill="#c4b5fd" font-size="11.5" font-family="monospace" font-weight="700">root_symlinks = {'{...}'}</text>
      <text x="442" y="90" text-anchor="middle" fill="#e2e8f0" font-size="10.5">Mounted at runfiles root ext_tool/bin</text>
      <text x="442" y="106" text-anchor="middle" fill="#94a3b8" font-size="10">Cross-repo shared paths</text>

      <line x1="592" y1="72" x2="636" y2="72" stroke="#e3b341" stroke-width="2" />
      <polygon points="636,72 628,68 628,76" fill="#e3b341" />

      <rect x="638" y="14" width="270" height="116" rx="7" fill="rgba(227,179,65,0.14)" stroke="#e3b341" stroke-width="1.6" />
      <text x="773" y="42" text-anchor="middle" fill="#e3b341" font-size="11.5" font-family="monospace" font-weight="700">COVERAGE &amp; FRAGMENTS</text>
      <text x="773" y="68" text-anchor="middle" fill="#fff" font-size="12">coverage_common</text>
      <text x="773" y="88" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Feeds bazel coverage //...</text>
      <text x="773" y="110" text-anchor="middle" fill="#94a3b8" font-size="10">+ ctx.fragments.cpp</text>
    </svg>
    <CodeBlock variant="good" filename="Runfiles, Fragments & Code Coverage (/extending/rules)" code={CODE_RULES_ADVANCED} />

  {:else if tab === 'aspects-pro'}
    <!-- Sideways Graph Walk SVG -->
    <svg viewBox="0 0 920 132" class="block h-auto w-full select-none" role="img" aria-label="Rule-attached aspect and aspect-on-aspect sideways traversal">
      <rect x="12" y="14" width="208" height="102" rx="7" fill="rgba(179,146,240,0.16)" stroke="#b392f0" stroke-width="1.8" />
      <text x="116" y="40" text-anchor="middle" fill="#c4b5fd" font-size="11" font-family="monospace" font-weight="700">RULE-ATTACHED ASPECT</text>
      <text x="116" y="64" text-anchor="middle" fill="#fff" font-size="12" font-weight="600">ivi_compliance_report</text>
      <text x="116" y="85" text-anchor="middle" fill="#e3b341" font-size="10.5">requires: compile_info</text>
      <text x="116" y="103" text-anchor="middle" fill="#cbd5e1" font-size="10">0 CLI --aspects needed!</text>

      <line x1="220" y1="65" x2="262" y2="65" stroke="#b392f0" stroke-width="2" />
      <polygon points="262,65 254,61 254,69" fill="#b392f0" />

      {#each ['ivi_demo', 'popup_overlay', 'alert_daemon', 'sensor_bridge'] as node, i (node)}
        {@const x = 264 + i * 164}
        {#if i < 3}
          <line x1={x + 144} y1="65" x2={x + 164} y2="65" stroke="#3fb950" stroke-width="2" stroke-dasharray="4 3" />
          <polygon points="{x + 164},65 {x + 157},61 {x + 157},69" fill="#3fb950" />
        {/if}
        <rect {x} y="24" width="144" height="82" rx="6" fill="rgba(63,185,80,0.14)" stroke="#3fb950" stroke-width="1.5" />
        <text x={x + 72} y="54" text-anchor="middle" fill="#fff" font-size="11.5" font-family="monospace" font-weight="700">{node}</text>
        <text x={x + 72} y="76" text-anchor="middle" fill="#3fb950" font-size="10">✓ compile_info</text>
        <text x={x + 72} y="92" text-anchor="middle" fill="#c4b5fd" font-size="10">✓ misra_report</text>
      {/each}
    </svg>
    <CodeBlock variant="good" filename="Rule-Attached & Chained Aspects (/extending/aspects)" code={CODE_ASPECTS_PRO} />

  {:else if tab === 'config-label-flags'}
    <!-- 1:2 Split Transition + label_flag SVG -->
    <svg viewBox="0 0 920 132" class="block h-auto w-full select-none" role="img" aria-label="1:2 split transition and label_flag backend swap">
      <rect x="12" y="28" width="220" height="76" rx="7" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" stroke-width="1.8" />
      <text x="122" y="54" text-anchor="middle" fill="#7cc0ff" font-size="11.5" font-family="monospace" font-weight="700">1:2 SPLIT TRANSITION</text>
      <text x="122" y="76" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="700">multi_ecu_bundle</text>
      <text x="122" y="94" text-anchor="middle" fill="#cbd5e1" font-size="10">1 command → 2 variants!</text>

      <line x1="232" y1="54" x2="292" y2="36" stroke="#3fb950" stroke-width="2" />
      <line x1="232" y1="80" x2="292" y2="96" stroke="#e3b341" stroke-width="2" />

      <rect x="294" y="12" width="276" height="46" rx="6" fill="rgba(63,185,80,0.16)" stroke="#3fb950" />
      <text x="432" y="39" text-anchor="middle" fill="#3fb950" font-size="11.5" font-family="monospace" font-weight="700">ctx.split_attr["sim"] → host_sim</text>

      <rect x="294" y="72" width="276" height="46" rx="6" fill="rgba(227,179,65,0.16)" stroke="#e3b341" />
      <text x="432" y="99" text-anchor="middle" fill="#e3b341" font-size="11.5" font-family="monospace" font-weight="700">ctx.split_attr["arm64"] → ivi_arm64</text>

      <rect x="606" y="16" width="302" height="100" rx="7" fill="rgba(179,146,240,0.16)" stroke="#b392f0" stroke-width="1.6" />
      <text x="757" y="42" text-anchor="middle" fill="#c4b5fd" font-size="11.5" font-family="monospace" font-weight="700">label_flag + --flag_alias</text>
      <text x="757" y="67" text-anchor="middle" fill="#fff" font-size="12">Swap Entire Library Dep via CLI!</text>
      <text x="757" y="88" text-anchor="middle" fill="#cbd5e1" font-size="10.5">virtual_hal ⇄ arm64_hal</text>
      <text x="757" y="105" text-anchor="middle" fill="#3fb950" font-size="10" font-family="monospace">--popup_filter=false (zero flag soup)</text>
    </svg>
    <CodeBlock variant="good" filename="label_flag, flag_alias & 1:2+ Split Transitions (/extending/config)" code={CODE_CONFIG_FLAGS} />

  {:else}
    <!-- 3-Filter Toolchain Resolution Funnel SVG -->
    <svg viewBox="0 0 920 116" class="block h-auto w-full select-none" role="img" aria-label="Bazel 3-filter toolchain resolution priority funnel">
      {#each [
        { t: 'Priority Order', sub: '1. --extra_toolchains  2. Root MODULE  3. Deps', c: '#b392f0' },
        { t: 'Filter 1: Target', sub: 'target_compatible_with ⊆ target_platform', c: '#4c9aff' },
        { t: 'Filter 2: Exec', sub: 'exec_compatible_with ⊆ exec_platform', c: '#e3b341' },
        { t: 'Filter 3: Settings', sub: 'target_settings match → First Match Wins!', c: '#3fb950' }
      ] as f, i (f.t)}
        {@const x = 10 + i * 228}
        {#if i < 3}
          <line x1={x + 210} y1="58" x2={x + 228} y2="58" stroke="#94a3b8" stroke-width="2" />
          <polygon points="{x + 228},58 {x + 220},54 {x + 220},62" fill="#94a3b8" />
        {/if}
        <rect {x} y="16" width="210" height="84" rx="7" fill="rgba(30,41,59,0.65)" stroke={f.c} stroke-width="1.6" />
        <text x={x + 105} y="44" text-anchor="middle" fill={f.c} font-size="12" font-family="monospace" font-weight="700">{f.t}</text>
        <text x={x + 105} y="70" text-anchor="middle" fill="#e2e8f0" font-size="10.5">{f.sub}</text>
      {/each}
    </svg>
    <CodeBlock variant="good" filename="Optional Toolchains & Resolution Debugging (/extending/toolchains)" code={CODE_TOOLCHAINS_RES} />
  {/if}
</div>
