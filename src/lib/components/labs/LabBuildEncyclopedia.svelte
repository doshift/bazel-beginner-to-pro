<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';

  type BeTab = 'common' | 'functions' | 'make-vars' | 'general' | 'c-cpp' | 'platforms-langs';
  type GenRuleId = 'alias' | 'config_setting' | 'filegroup' | 'genquery' | 'genrule' | 'starlark_doc_extract' | 'test_suite';

  let tab = $state<BeTab>('common');
  let genRule = $state<GenRuleId>('config_setting');

  const TAGS_CHEATSHEET = [
    { tag: '"manual"', effect: 'Excluded from //... and :all wildcards — builds only when named explicitly.' },
    { tag: '"local"', effect: 'Runs on local host (no RBE, no sandbox). Use sparingly!' },
    { tag: '"no-cache"', effect: 'Never reads or writes Action Cache / Remote Cache.' },
    { tag: '"no-remote"', effect: 'Runs locally (still sandboxed & locally cached), never on RBE.' },
    { tag: '"no-sandbox"', effect: 'Disables filesystem sandbox for this single action only.' },
    { tag: '"requires-network"', effect: 'Allows network inside sandbox (e.g. FlexLM license check).' },
    { tag: '"exclusive"', effect: 'Runs one test at a time with zero concurrency (hardware lock).' },
    { tag: '"external"', effect: 'Always re-runs; treated as stale on every build.' }
  ];

  const TEST_SIZES = [
    { size: 'small', timeout: 'short (60s)', ram: '20 MB', use: 'Fast unit tests (alert_daemon_test)' },
    { size: 'medium', timeout: 'moderate (300s)', ram: '100 MB', use: 'Closed-loop IVI SIL tests (ivi_e2e_sil_test)' },
    { size: 'large', timeout: 'long (900s)', ram: '750 MB', use: 'Heavy trace replay / fuzzing' },
    { size: 'enormous', timeout: 'eternal (3600s)', ram: 'Unlimited', use: 'Prefer shard_count = 4 over enormous!' }
  ];

  const MAKE_VAR_COMPARE = [
    {
      varName: '$(execpath :t) / $(execpaths :t)',
      color: '#4c9aff',
      where: 'genrule cmd · build action args',
      expandsTo: 'bazel-out/k8-fastbuild/bin/idl/ivi_events.h',
      rule: 'Execroot-relative path. ALWAYS use inside build-time actions!'
    },
    {
      varName: '$(rootpath :t) / $(rootpaths :t)',
      color: '#3fb950',
      where: '*_binary / *_test args & env',
      expandsTo: 'idl/ivi_events.json',
      rule: 'Runfiles-relative path. ALWAYS use for runtime binary/test args!'
    },
    {
      varName: '$(location :t) / $(locations :t)',
      color: '#e3b341',
      where: 'Context-dependent synonym',
      expandsTo: 'execpath in genrule, rootpath in args',
      rule: 'Prefer explicit $(execpath) or $(rootpath) so intent is clear.'
    }
  ];

  const GENERAL_RULES: Record<
    GenRuleId,
    { input: string; output: string; useWhen: string; avoidWhen: string; code: string }
  > = {
    alias: {
      input: 'select() / target label',
      output: 'Clean shortcut target :active_hal',
      useWhen: 'Creating a readable facade over select() branches or renaming a target without breaking callers.',
      avoidWhen: 'Trying to hide visibility (alias enforces its own visibility, not the underlying target’s).',
      code: `alias(name = "active_hal", actual = select({
    "//platforms:is_ivi_arm64": ":arm64_sensor_hal",
    "//conditions:default": ":virtual_sensor_hal",
}))`
    },
    config_setting: {
      input: 'flags · constraints · bool_flags',
      output: 'Boolean matcher for select()',
      useWhen: 'Matching --compilation_mode, CPU/OS constraints, or Skylib bool_flag values cleanly.',
      avoidWhen: 'Matching raw --define strings when a typed platform() or bool_flag is cleaner.',
      code: `config_setting(
    name = "arm64_opt_dedup",
    values = {"compilation_mode": "opt"},
    constraint_values = ["//platforms:target_ivi_arm64"],
    flag_values = {"//platforms:enable_popup_filter": "true"},
)`
    },
    filegroup: {
      input: 'Multiple files / targets',
      output: '1 logical file bundle (or OutputGroup)',
      useWhen: 'Packaging immutable release artifacts (HIL bundle) or forwarding a specific OutputGroupInfo.',
      avoidWhen: 'Wrapping C++ sources/headers — always prefer cc_library for proper compilation deps.',
      code: `filegroup(
    name = "hil_release_bundle",
    srcs = [":ivi_demo", ":ivi_system_bundle", "//idl:ivi_events_hdr"],
)`
    },
    genquery: {
      input: 'Bazel query expr + scope',
      output: 'Checked-in/reproducible dep text file',
      useWhen: 'Materializing dependency lists during build so golden diff tests catch rogue dependencies in CI.',
      avoidWhen: 'Interactive exploration (just run bazel query from the CLI).',
      code: `genquery(
    name = "ivi_dep_manifest",
    expression = "deps(//ivi/image:ivi_demo)",
    scope = ["//ivi/image:ivi_demo"],
)`
    },
    genrule: {
      input: 'srcs + shell cmd',
      output: 'Declared outs files',
      useWhen: 'Quick one-off shell glue in prototypes (always use $(execpath) and $@).',
      avoidWhen: 'Production codegen or cross-OS teams — replace with typed Starlark rule() + cfg="exec"!',
      code: `genrule(
    name = "ivi_image_checksum",
    srcs = [":ivi_system_bundle"],
    outs = ["ivi_image.sha256"],
    cmd = "sha256sum $(execpath :ivi_system_bundle) > $@",
)`
    },
    starlark_doc_extract: {
      input: '.bzl file (rules/macros/aspects)',
      output: 'Structured Stardoc protobuf',
      useWhen: 'Auto-generating Markdown API docs directly from your platform team’s bzl/ directory.',
      avoidWhen: 'Plain BUILD files (targets do not expose Starlark docstrings).',
      code: `starlark_doc_extract(
    name = "ivi_component_docs",
    src = "//bzl:ivi_component.bzl",
)`
    },
    test_suite: {
      input: 'tests list or tags filter',
      output: 'Logical test bundle target',
      useWhen: 'Grouping curated regression suites for a specific subsystem.',
      avoidWhen: 'Filtering CI runs — prefer bazel test //... --test_tag_filters=sil directly!',
      code: `test_suite(
    name = "sil_suite",
    tags = ["sil"],
)`
    }
  };

  const OTHER_BE_RULES = [
    { section: 'Platforms & Toolchains (/platforms-and-toolchains)', rules: 'constraint_setting · constraint_value · platform · toolchain_type · toolchain', status: 'Core Built-In' },
    { section: 'Python (/python → @rules_python)', rules: 'py_library · py_binary · py_test · py_runtime · py_runtime_pair', status: 'Starlarkified (Bazel 8/9)' },
    { section: 'Shell (/shell → @rules_shell)', rules: 'sh_library · sh_binary · sh_test', status: 'Starlarkified (Bazel 8/9)' },
    { section: 'Protocol Buffers (/protocol-buffer → @protobuf)', rules: 'proto_library · cc_proto_library · java_proto_library · proto_lang_toolchain', status: 'Starlarkified (Bazel 8/9)' },
    { section: 'Java & Objective-C (/java · /objective-c)', rules: 'java_library/binary/test/import/plugin · objc_library/import', status: 'Starlarkified (@rules_java / @rules_apple)' },
    { section: 'Extra Actions (/extra-actions)', rules: 'action_listener · extra_action (legacy interceptor — SUPERSEDED by Starlark Aspects!)', status: 'Legacy (Use Aspects!)' }
  ];

  const CODE_COMMON = `cc_test(
    name = "ivi_e2e_sil_test",
    srcs = ["ivi_e2e_sil_test.cc"],
    data = ["//idl:ivi_events.json"],                        # Runtime runfiles
    args = ["--schema=$(rootpath //idl:ivi_events.json)"],    # Runfiles path!
    env = {"IVI_MODE": "SIL"}, env_inherit = ["TZ"],
    size = "medium", timeout = "short", shard_count = 4,      # 4 parallel CI shards!
    tags = ["sil"], exec_properties = {"mem": "8g"},
)  # Implicit outputs example: cc_binary :fw also exposes :fw.stripped & :fw.dwp`;

  const CODE_FUNCTIONS = `package(default_visibility = ["//visibility:private"], features = ["layering_check"])
package_group(name = "hal_consumers", packages = ["//ivi/daemons/alert_daemon", "//ivi/image/..."])
exports_files(["ivi_events.json"], visibility = ["//ivi/image:__pkg__"])

cc_library(
    name = "event_bus",
    hdrs = glob(["*.h"]),
    srcs = glob(["*.cc"], exclude = ["*_test.cc"], allow_empty = False),
)
# Also available: select(), package_name(), repo_name(), subpackages(), package_relative_label()`;

  const CODE_MAKE_VARS = `# Built-in Build & C++ Vars (require toolchains = [...] in genrule):
#   $(BINDIR) · $(GENDIR) · $(COMPILATION_MODE) · $(TARGET_CPU) · $(CC) · $(CXX) · $(OBJCOPY) · $(STRIP)
# Custom Vars via TemplateVariableInfo:
def _ivi_vars_impl(ctx):
    return [platform_common.TemplateVariableInfo({"IVI_ROOTFS_PREFIX": "/opt/ivi"})]`;

  const CODE_CC = `cc_library(
    name = "alert_daemon",
    hdrs = ["alert_daemon.h"],                # Public API (visible to callers)
    textual_hdrs = ["alert_codes.inc"],       # Non-standalone .inc fragments
    srcs = ["alert_daemon.cc"],               # Private implementation
    deps = ["//ivi/hal:sensor_bridge"],       # Needed by public hdrs
    implementation_deps = ["//idl:ivi_events"],  # Private .cc-only dep!
    local_defines = ["IVI_POPUP_FILTER=1"],   # Private macro (never leaks!)
    linkstamp = "build_info.cc",              # Isolated --stamp object
)
# Full @rules_cc family: cc_binary · cc_test · cc_import (prebuilt .a/.so)
#   cc_shared_library (.so exports_filter) · cc_static_library (merged .a) · cc_toolchain · fdo_profile`;

  const activeGen = $derived(GENERAL_RULES[genRule]);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5 space-y-3">
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" variant={tab === 'common' ? 'default' : 'outline'} onclick={() => (tab = 'common')}>1. Target Anatomy &amp; Tags</Button>
      <Button type="button" size="sm" variant={tab === 'functions' ? 'default' : 'outline'} onclick={() => (tab = 'functions')}>2. BUILD Functions</Button>
      <Button type="button" size="sm" variant={tab === 'make-vars' ? 'default' : 'outline'} onclick={() => (tab = 'make-vars')}>3. Make &amp; Path Variables</Button>
      <Button type="button" size="sm" variant={tab === 'general' ? 'default' : 'outline'} onclick={() => (tab = 'general')}>4. All 7 General Rules</Button>
      <Button type="button" size="sm" variant={tab === 'c-cpp' ? 'default' : 'outline'} onclick={() => (tab = 'c-cpp')}>5. C/C++ Encapsulation</Button>
      <Button type="button" size="sm" variant={tab === 'platforms-langs' ? 'default' : 'outline'} onclick={() => (tab = 'platforms-langs')}>6. All Other BE Rulesets</Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">
      100% of bazel.build/reference/be/*
    </Badge>
  </div>

  {#if tab === 'common'}
    <!-- Target Anatomy SVG -->
    <svg viewBox="0 0 920 162" class="block h-auto w-full select-none" role="img" aria-label="Anatomy of a Bazel target and its common attributes">
      <rect x="330" y="54" width="260" height="58" rx="7" fill="rgba(76,154,255,0.2)" stroke="#4c9aff" stroke-width="2" />
      <text x="460" y="79" text-anchor="middle" fill="#fff" font-size="13" font-family="monospace" font-weight="700">cc_test(name = "...")</text>
      <text x="460" y="99" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Common + Binary + Test Attrs</text>

      <!-- Left: Compile Inputs -->
      <rect x="12" y="54" width="248" height="58" rx="6" fill="rgba(63,185,80,0.16)" stroke="#3fb950" stroke-width="1.5" />
      <text x="136" y="77" text-anchor="middle" fill="#3fb950" font-size="11.5" font-family="monospace" font-weight="700">COMPILE INPUTS</text>
      <text x="136" y="97" text-anchor="middle" fill="#e2e8f0" font-size="11">srcs · hdrs · deps · copts</text>
      <line x1="260" y1="83" x2="328" y2="83" stroke="#3fb950" stroke-width="2" />
      <polygon points="328,83 320,79 320,87" fill="#3fb950" />

      <!-- Right: Firewall -->
      <rect x="660" y="54" width="248" height="58" rx="6" fill="rgba(248,81,73,0.16)" stroke="#f85149" stroke-width="1.5" />
      <text x="784" y="77" text-anchor="middle" fill="#f85149" font-size="11.5" font-family="monospace" font-weight="700">VISIBILITY &amp; PLATFORM</text>
      <text x="784" y="97" text-anchor="middle" fill="#e2e8f0" font-size="11">visibility · target_compatible_with</text>
      <line x1="590" y1="83" x2="658" y2="83" stroke="#f85149" stroke-width="2" />
      <polygon points="658,83 650,79 650,87" fill="#f85149" />

      <!-- Top: Scheduler / RBE -->
      <rect x="260" y="6" width="400" height="34" rx="5" fill="rgba(227,179,65,0.16)" stroke="#e3b341" stroke-width="1.5" />
      <text x="460" y="27" text-anchor="middle" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">SCHEDULER: size · timeout · shard_count · tags · exec_properties</text>
      <line x1="460" y1="40" x2="460" y2="52" stroke="#e3b341" stroke-width="1.8" />

      <!-- Bottom: Runtime -->
      <rect x="260" y="124" width="400" height="32" rx="5" fill="rgba(179,146,240,0.16)" stroke="#b392f0" stroke-width="1.5" />
      <text x="460" y="144" text-anchor="middle" fill="#c4b5fd" font-size="11" font-family="monospace" font-weight="700">RUNTIME: data · args ($(rootpath)) · env · env_inherit</text>
      <line x1="460" y1="112" x2="460" y2="124" stroke="#b392f0" stroke-width="1.8" />
    </svg>

    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <div class="overflow-x-auto rounded-md border border-border">
        <table class="w-full border-collapse text-left text-[11.5px]">
          <thead class="bg-card font-mono text-[10.5px] uppercase text-muted-foreground">
            <tr>
              <th class="border-b border-border px-2.5 py-1.5">Test size</th>
              <th class="border-b border-border px-2.5 py-1.5">Default timeout</th>
              <th class="border-b border-border px-2.5 py-1.5">RAM</th>
              <th class="border-b border-border px-2.5 py-1.5">Best For</th>
            </tr>
          </thead>
          <tbody>
            {#each TEST_SIZES as ts (ts.size)}
              <tr class="border-t border-border">
                <td class="px-2.5 py-1.5 font-mono font-bold text-primary">{ts.size}</td>
                <td class="px-2.5 py-1.5 font-mono">{ts.timeout}</td>
                <td class="px-2.5 py-1.5 font-mono text-muted-foreground">{ts.ram}</td>
                <td class="px-2.5 py-1.5 text-muted-foreground"><GlossaryText text={ts.use} /></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <div class="rounded-md border border-border bg-card p-2.5">
        <div class="mb-1.5 font-mono text-[10.5px] font-bold uppercase text-[#e3b341]">Special Execution tags = [...]</div>
        <div class="grid grid-cols-1 gap-1 sm:grid-cols-2 text-[11.5px]">
          {#each TAGS_CHEATSHEET as t (t.tag)}
            <div class="rounded border border-border bg-background px-2 py-1">
              <code class="font-mono text-[#4c9aff]">{t.tag}</code>
              <span class="block text-[11px] text-muted-foreground"><GlossaryText text={t.effect} /></span>
            </div>
          {/each}
        </div>
      </div>
    </div>

    <CodeBlock variant="good" filename="/reference/be/common-definitions" code={CODE_COMMON} />

  {:else if tab === 'functions'}
    <!-- Package Boundary Visual Map SVG -->
    <svg viewBox="0 0 920 172" class="block h-auto w-full select-none" role="img" aria-label="Bazel package boundaries, glob, exports_files and package_group">
      <rect x="12" y="14" width="440" height="144" rx="8" fill="rgba(76,154,255,0.1)" stroke="#4c9aff" stroke-width="1.8" />
      <text x="26" y="36" fill="#7cc0ff" font-size="11.5" font-family="monospace" font-weight="700">PACKAGE: //ivi/ipc (1 BUILD.bazel)</text>
      <rect x="28" y="48" width="210" height="44" rx="5" fill="rgba(63,185,80,0.16)" stroke="#3fb950" />
      <text x="133" y="67" text-anchor="middle" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">glob(["*.cc"])</text>
      <text x="133" y="83" text-anchor="middle" fill="#e2e8f0" font-size="10">Reads ONLY this package!</text>

      <rect x="254" y="48" width="182" height="44" rx="5" fill="rgba(227,179,65,0.16)" stroke="#e3b341" />
      <text x="345" y="67" text-anchor="middle" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">exports_files()</text>
      <text x="345" y="83" text-anchor="middle" fill="#e2e8f0" font-size="10">Exposes ivi_events.json</text>

      <rect x="28" y="102" width="408" height="42" rx="5" fill="rgba(248,81,73,0.16)" stroke="#f85149" />
      <text x="232" y="121" text-anchor="middle" fill="#f85149" font-size="11" font-family="monospace" font-weight="700">package(default_visibility = ["//visibility:private"])</text>
      <text x="232" y="137" text-anchor="middle" fill="#e2e8f0" font-size="10">STOP WALL: glob() NEVER crosses into nested subpackages!</text>

      <!-- Arrow to External Callers -->
      <line x1="452" y1="86" x2="520" y2="86" stroke="#3fb950" stroke-width="2" />
      <polygon points="520,86 512,82 512,90" fill="#3fb950" />

      <rect x="522" y="28" width="386" height="116" rx="8" fill="rgba(63,185,80,0.1)" stroke="#3fb950" stroke-width="1.6" />
      <text x="715" y="54" text-anchor="middle" fill="#3fb950" font-size="12" font-family="monospace" font-weight="700">package_group(name = "hal_consumers")</text>
      <text x="715" y="80" text-anchor="middle" fill="#e2e8f0" font-size="11.5">✓ //ivi/daemons/alert_daemon (ALLOWED)</text>
      <text x="715" y="102" text-anchor="middle" fill="#e2e8f0" font-size="11.5">✓ //ivi/image/... (ALLOWED)</text>
      <text x="715" y="126" text-anchor="middle" fill="#f85149" font-size="11.5">✕ //ivi/hmi/popup_overlay (BLOCKED at Analysis!)</text>
    </svg>

    <CodeBlock variant="good" filename="Every Built-In BUILD Function (/reference/be/functions)" code={CODE_FUNCTIONS} />

  {:else if tab === 'make-vars'}
    <!-- Two-Tree Path Resolution SVG -->
    <svg viewBox="0 0 920 140" class="block h-auto w-full select-none" role="img" aria-label="Build-time execpath vs runtime rootpath resolution">
      <rect x="12" y="14" width="436" height="112" rx="7" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" stroke-width="1.8" />
      <text x="230" y="38" text-anchor="middle" fill="#7cc0ff" font-size="12" font-family="monospace" font-weight="700">BUILD TIME (genrule · action) → $(execpath :t)</text>
      <text x="230" y="64" text-anchor="middle" fill="#fff" font-size="12">Working Dir = execroot/_main/</text>
      <text x="230" y="88" text-anchor="middle" fill="#cbd5e1" font-size="11" font-family="monospace">Expands → bazel-out/k8-fastbuild/bin/idl/out.h</text>
      <text x="230" y="110" text-anchor="middle" fill="#94a3b8" font-size="10.5">Also has $(BINDIR), $(GENDIR), $(CC), $(@D)</text>

      <rect x="472" y="14" width="436" height="112" rx="7" fill="rgba(63,185,80,0.16)" stroke="#3fb950" stroke-width="1.8" />
      <text x="690" y="38" text-anchor="middle" fill="#3fb950" font-size="12" font-family="monospace" font-weight="700">RUNTIME (*_binary · *_test args) → $(rootpath :t)</text>
      <text x="690" y="64" text-anchor="middle" fill="#fff" font-size="12">Working Dir = ivi_e2e_sil_test.runfiles/_main/</text>
      <text x="690" y="88" text-anchor="middle" fill="#cbd5e1" font-size="11" font-family="monospace">Expands → idl/ivi_events.json</text>
      <text x="690" y="110" text-anchor="middle" fill="#94a3b8" font-size="10.5">Works identically locally &amp; on remote RBE!</text>
    </svg>

    <div class="grid grid-cols-1 gap-2.5 md:grid-cols-3">
      {#each MAKE_VAR_COMPARE as mv (mv.varName)}
        <div class="rounded-md border border-border bg-card p-3" style="border-top: 3px solid {mv.color}">
          <code class="block font-mono text-[12px] font-bold" style="color: {mv.color}">{mv.varName}</code>
          <div class="mt-1 font-mono text-[10.5px] text-muted-foreground">{mv.where}</div>
          <div class="mt-1.5 rounded bg-background px-2 py-1 font-mono text-[11px] text-foreground break-all">{mv.expandsTo}</div>
          <p class="mt-1.5 mb-0 text-[12px] text-muted-foreground"><GlossaryText text={mv.rule} /></p>
        </div>
      {/each}
    </div>
    <CodeBlock variant="good" filename="Predefined & Custom TemplateVariableInfo Variables" code={CODE_MAKE_VARS} />

  {:else if tab === 'general'}
    <!-- Interactive 7-Rule Visual Explorer -->
    <div class="flex flex-wrap gap-1.5">
      {#each (Object.keys(GENERAL_RULES) as GenRuleId[]) as id (id)}
        <Button type="button" size="xs" variant={genRule === id ? 'default' : 'outline'} class="font-mono" onclick={() => (genRule = id)}>
          {id}
        </Button>
      {/each}
    </div>

    <!-- Input -> Rule -> Output Visual Strip -->
    <svg viewBox="0 0 920 92" class="block h-auto w-full select-none" role="img" aria-label="General rule input to output flow">
      <rect x="12" y="14" width="268" height="62" rx="6" fill="rgba(76,154,255,0.14)" stroke="#4c9aff" />
      <text x="146" y="38" text-anchor="middle" fill="#7cc0ff" font-size="10.5" font-family="monospace" font-weight="700">INPUT</text>
      <text x="146" y="59" text-anchor="middle" fill="#fff" font-size="12">{activeGen.input}</text>

      <line x1="280" y1="45" x2="324" y2="45" stroke="#94a3b8" stroke-width="2" />
      <polygon points="324,45 316,41 316,49" fill="#94a3b8" />

      <rect x="326" y="14" width="268" height="62" rx="6" fill="rgba(227,179,65,0.18)" stroke="#e3b341" stroke-width="1.8" />
      <text x="460" y="38" text-anchor="middle" fill="#e3b341" font-size="10.5" font-family="monospace" font-weight="700">GENERAL RULE</text>
      <text x="460" y="60" text-anchor="middle" fill="#fff" font-size="13.5" font-family="monospace" font-weight="700">{genRule}()</text>

      <line x1="594" y1="45" x2="638" y2="45" stroke="#3fb950" stroke-width="2" />
      <polygon points="638,45 630,41 630,49" fill="#3fb950" />

      <rect x="640" y="14" width="268" height="62" rx="6" fill="rgba(63,185,80,0.16)" stroke="#3fb950" />
      <text x="774" y="38" text-anchor="middle" fill="#3fb950" font-size="10.5" font-family="monospace" font-weight="700">OUTPUT</text>
      <text x="774" y="59" text-anchor="middle" fill="#fff" font-size="12">{activeGen.output}</text>
    </svg>

    <div class="grid grid-cols-1 gap-2.5 md:grid-cols-2">
      <div class="rounded border border-l-[3px] border-border border-l-[#3fb950] bg-card p-3">
        <div class="mb-1 font-mono text-[10.5px] uppercase text-[#3fb950]">✓ Use When</div>
        <p class="m-0 text-[12.5px] text-muted-foreground"><GlossaryText text={activeGen.useWhen} /></p>
      </div>
      <div class="rounded border border-l-[3px] border-border border-l-[#f85149] bg-card p-3">
        <div class="mb-1 font-mono text-[10.5px] uppercase text-[#f85149]">✕ Avoid When</div>
        <p class="m-0 text-[12.5px] text-muted-foreground"><GlossaryText text={activeGen.avoidWhen} /></p>
      </div>
    </div>

    <CodeBlock variant="good" filename="/reference/be/general · {genRule}" code={activeGen.code} />

  {:else if tab === 'c-cpp'}
    <!-- C/C++ Encapsulation & Output Pipeline SVG -->
    <svg viewBox="0 0 920 164" class="block h-auto w-full select-none" role="img" aria-label="C and C++ hdrs vs implementation_deps encapsulation pipeline">
      <rect x="12" y="14" width="320" height="62" rx="6" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" stroke-width="1.6" />
      <text x="172" y="38" text-anchor="middle" fill="#7cc0ff" font-size="11.5" font-family="monospace" font-weight="700">PUBLIC API (Exposed to Callers)</text>
      <text x="172" y="58" text-anchor="middle" fill="#e2e8f0" font-size="11.5">hdrs + textual_hdrs + deps</text>

      <rect x="12" y="88" width="320" height="62" rx="6" fill="rgba(63,185,80,0.16)" stroke="#3fb950" stroke-width="1.6" />
      <text x="172" y="112" text-anchor="middle" fill="#3fb950" font-size="11.5" font-family="monospace" font-weight="700">PRIVATE FIREWALL (Zero Blast Radius!)</text>
      <text x="172" y="132" text-anchor="middle" fill="#e2e8f0" font-size="11.5">srcs + implementation_deps + local_defines</text>

      <line x1="332" y1="45" x2="394" y2="75" stroke="#4c9aff" stroke-width="2" />
      <line x1="332" y1="119" x2="394" y2="89" stroke="#3fb950" stroke-width="2" />

      <rect x="396" y="44" width="210" height="76" rx="7" fill="rgba(227,179,65,0.18)" stroke="#e3b341" stroke-width="1.8" />
      <text x="501" y="74" text-anchor="middle" fill="#e3b341" font-size="12.5" font-family="monospace" font-weight="700">cc_library</text>
      <text x="501" y="96" text-anchor="middle" fill="#cbd5e1" font-size="11">+ cc_import (.a / .so)</text>

      <line x1="606" y1="64" x2="660" y2="38" stroke="#b392f0" stroke-width="2" />
      <line x1="606" y1="82" x2="660" y2="82" stroke="#3fb950" stroke-width="2" />
      <line x1="606" y1="100" x2="660" y2="126" stroke="#4c9aff" stroke-width="2" />

      <rect x="662" y="14" width="246" height="38" rx="5" fill="rgba(179,146,240,0.16)" stroke="#b392f0" />
      <text x="785" y="38" text-anchor="middle" fill="#c4b5fd" font-size="11.5" font-family="monospace" font-weight="700">cc_binary (ELF + linkstamp)</text>

      <rect x="662" y="63" width="246" height="38" rx="5" fill="rgba(63,185,80,0.16)" stroke="#3fb950" />
      <text x="785" y="87" text-anchor="middle" fill="#3fb950" font-size="11.5" font-family="monospace" font-weight="700">cc_test (Hermetic SIL)</text>

      <rect x="662" y="112" width="246" height="38" rx="5" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" />
      <text x="785" y="136" text-anchor="middle" fill="#7cc0ff" font-size="11.5" font-family="monospace" font-weight="700">cc_shared / cc_static_library</text>
    </svg>

    <CodeBlock variant="good" filename="Complete C/C++ Build Encyclopedia (@rules_cc)" code={CODE_CC} />

  {:else}
    <!-- Bazel 6 Monolith -> Bazel 8/9 Starlarkification SVG -->
    <svg viewBox="0 0 920 120" class="block h-auto w-full select-none" role="img" aria-label="Bazel 8 and 9 rule starlarkification">
      <rect x="12" y="18" width="260" height="82" rx="7" fill="rgba(248,81,73,0.12)" stroke="#f85149" stroke-dasharray="5 3" />
      <text x="142" y="45" text-anchor="middle" fill="#f85149" font-size="12" font-family="monospace" font-weight="700">Bazel ≤ 6 Monolith</text>
      <text x="142" y="68" text-anchor="middle" fill="#cbd5e1" font-size="11">Java/Python/C++/Shell rules</text>
      <text x="142" y="86" text-anchor="middle" fill="#94a3b8" font-size="10">hardcoded inside Bazel binary</text>

      <line x1="272" y1="59" x2="328" y2="59" stroke="#3fb950" stroke-width="2" />
      <polygon points="328,59 320,55 320,63" fill="#3fb950" />

      <rect x="330" y="18" width="578" height="82" rx="7" fill="rgba(63,185,80,0.14)" stroke="#3fb950" stroke-width="1.8" />
      <text x="619" y="42" text-anchor="middle" fill="#3fb950" font-size="12" font-family="monospace" font-weight="700">Bazel 8/9 Starlarkified Bzlmod Modules (Independent Upgrades!)</text>
      <text x="619" y="67" text-anchor="middle" fill="#fff" font-size="11.5" font-family="monospace">@rules_cc · @rules_python · @rules_shell · @protobuf · @rules_java · @rules_apple</text>
      <text x="619" y="87" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Legacy extra_action / action_listener replaced cleanly by Starlark aspect()</text>
    </svg>

    <div class="grid grid-cols-1 gap-2.5 md:grid-cols-2">
      {#each OTHER_BE_RULES as row (row.section)}
        <div class="rounded-md border border-border bg-card p-3">
          <div class="mb-1 flex flex-wrap items-center justify-between gap-2">
            <strong class="text-[13px]">{row.section}</strong>
            <Badge variant="outline" class="font-mono text-[10px]">{row.status}</Badge>
          </div>
          <code class="block font-mono text-[11.5px] text-primary">{row.rules}</code>
        </div>
      {/each}
    </div>
  {/if}
</div>
