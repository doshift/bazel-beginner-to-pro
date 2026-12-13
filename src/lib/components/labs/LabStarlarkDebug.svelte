<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';

  interface BugCase {
    id: string;
    title: string;
    tag: string;
    symptom: string;
    brokenFile: string;
    brokenCode: string;
    fixedFile: string;
    fixedCode: string;
    whyItFailed: string;
    invariant: string;
    metricBefore: string;
    metricAfter: string;
  }

  const BUG_CASES: BugCase[] = [
    {
      id: 'depset-oom',
      title: '1. O(N²) depset.to_list() OOM',
      tag: 'Analysis Memory',
      symptom: 'JVM crashes with OutOfMemoryError during Analysis on 5,000-target ECU monorepo.',
      brokenFile: 'bzl/bad_codegen.bzl (BUG)',
      brokenCode: `def _impl(ctx):
    all_hdrs = list(ctx.files.hdrs)
    for d in ctx.attr.deps:
        # BUG: flattens & copies transitive depset at EVERY DAG node!
        all_hdrs += d[RoutingInfo].headers.to_list()
    ctx.actions.run(inputs = all_hdrs, ...)`,
      fixedFile: 'bzl/routing_codegen.bzl (FIXED)',
      fixedCode: `def _impl(ctx):
    # O(1) pointer merge — zero copying during Analysis!
    all_hdrs = depset(
        direct = ctx.files.hdrs,
        transitive = [d[RoutingInfo].headers for d in ctx.attr.deps],
    )
    args = ctx.actions.args()
    args.add_all(all_hdrs)  # Flattened ONCE lazily during Execution!
    ctx.actions.run(inputs = all_hdrs, arguments = [args], ...)`,
      whyItFailed: 'Calling .to_list() inside a rule copies every ancestor header list at every depth -> quadratic O(N²) RAM explosion.',
      invariant: 'Always merge with depset(direct=..., transitive=...) and hand the depset directly to inputs= and ctx.actions.args().add_all().',
      metricBefore: 'RAM: 14.2 GB (JVM OOM!)',
      metricAfter: 'RAM: 380 MB (O(1) per node)'
    },
    {
      id: 'missing-exec',
      title: '2. Missing cfg="exec" on Codegen Tool',
      tag: 'Cross-Compile',
      symptom: 'Exec format error when running //tools/codegen:gen_events while building ARM64 IVI firmware!',
      brokenFile: 'bzl/bad_codegen.bzl (BUG)',
      brokenCode: `ivi_events_codegen = rule(
    implementation = _impl,
    attrs = {
        "spec": attr.label(allow_single_file = [".json"]),
        # BUG: defaults to target platform (ARM64 IVI) instead of x86 host!
        "_generator": attr.label(
            default = Label("//tools/codegen:gen_events"),
            executable = True,
            cfg = "target",
        ),
    },
)`,
      fixedFile: 'bzl/ivi_events_codegen.bzl (FIXED)',
      fixedCode: `ivi_events_codegen = rule(
    implementation = _impl,
    attrs = {
        "spec": attr.label(allow_single_file = [".json"]),
        # FIXED: cfg = "exec" compiles & runs tool for the HOST machine!
        "_generator": attr.label(
            default = Label("//tools/codegen:gen_events"),
            executable = True,
            cfg = "exec",
        ),
    },
)`,
      whyItFailed: 'With cfg="target", Bazel compiled the code generator for the ARM64 IVI board and tried to execute an ARM binary on your x86_64 CI host.',
      invariant: 'Every build-time executable tool (codegen, pack_ivi_image, linter) MUST declare cfg = "exec".',
      metricBefore: 'FAIL: Exec format error (ARM64 on x86)',
      metricAfter: 'PASS: Host exec tool + ARM64 target'
    },
    {
      id: 'select-default',
      title: '3. Broken select() Missing Default',
      tag: 'BUILD Syntax',
      symptom: 'Configurable attribute "srcs" in //ivi/hal:sensor_bridge doesn\'t match this configuration.',
      brokenFile: 'ivi/hal/BUILD.bazel (BUG)',
      brokenCode: `cc_library(
    name = "sensor_bridge",
    hdrs = ["sensor_bridge.h"],
    srcs = select({
        "//platforms:is_ivi_arm64": ["hw_can_sensor_stub.cc"],
        # BUG: no fallback when building on default host_sim!
    }),
)`,
      fixedFile: 'ivi/hal/BUILD.bazel (FIXED)',
      fixedCode: `cc_library(
    name = "sensor_bridge",
    hdrs = ["sensor_bridge.h"],
    srcs = select({
        "//platforms:is_ivi_arm64": ["hw_can_sensor_stub.cc"],
        "//conditions:default": ["virtual_sensors.cc"],
    }),
)`,
      whyItFailed: 'Without //conditions:default (or an explicit no_match_error), any laptop running plain bazel test //... fails Analysis.',
      invariant: 'Always include //conditions:default in select() (or an explicit no_match_error when strict platform selection is required).',
      metricBefore: 'FAIL: Analysis aborted on laptop',
      metricAfter: 'PASS: Host SIL + ARM64 IVI both work'
    },
    {
      id: 'visibility-leak',
      title: '4. Header Leak & Visibility Violation',
      tag: 'Encapsulation',
      symptom: 'HMI popup app accidentally #includes raw CAN HAL register header & bypasses background daemons!',
      brokenFile: 'ivi/hal/BUILD.bazel (BUG)',
      brokenCode: `package(default_visibility = ["//visibility:public"])

cc_library(
    name = "sensor_bridge",
    # BUG: private driver header exposed in hdrs + public visibility!
    hdrs = ["sensor_bridge.h", "raw_can_regs_internal.h"],
    srcs = ["hw_can_sensor_stub.cc"],
)`,
      fixedFile: 'ivi/hal/BUILD.bazel (FIXED)',
      fixedCode: `package(default_visibility = ["//visibility:private"])
package_group(name = "hal_consumers", packages = ["//ivi/daemons/alert_daemon", "//ivi/daemons/action_daemon"])

cc_library(
    name = "sensor_bridge",
    hdrs = ["sensor_bridge.h"],                    # ONLY public API!
    srcs = ["hw_can_sensor_stub.cc", "raw_can_regs_internal.h"],  # Private!
    visibility = [":hal_consumers"],               # Firewall!
)`,
      whyItFailed: 'Putting internal headers in hdrs + //visibility:public lets HMI components reach past IPC daemons straight into raw CAN registers.',
      invariant: 'Default to //visibility:private, put private headers in srcs, and use package_group() as a compile-time architecture firewall.',
      metricBefore: 'Coupling: HMI talks to raw HAL',
      metricAfter: 'Firewall: Enforced at Analysis'
    },
    {
      id: 'genrule-host',
      title: '5. Host-Dependent genrule Bash',
      tag: 'Hermeticity',
      symptom: 'IPC codegen passes on Linux CI but crashes on macOS laptops (missing /usr/bin/python3.11 & BSD sed error).',
      brokenFile: 'idl/BUILD.bazel (BUG)',
      brokenCode: `genrule(
    name = "ivi_events_hdr",
    srcs = ["ivi_events.json"],
    outs = ["ivi_events.h"],
    # BUG: unpinned host python + GNU-only sed -i!
    cmd = "/usr/bin/python3 tools/codegen/gen_events.py $< $@ && sed -i 's/foo/bar/' $@",
)`,
      fixedFile: 'idl/BUILD.bazel (FIXED)',
      fixedCode: `load("//bzl:ivi_events_codegen.bzl", "ivi_events_codegen")

# Hermetic typed Starlark rule: zero bash, pinned Bzlmod Python, works on macOS/Linux/RBE!
ivi_events_codegen(
    name = "ivi_events_hdr",
    spec = "ivi_events.json",
    out_header = "ivi_events.h",
)`,
      whyItFailed: 'genrule executes host shell commands whose binaries (/usr/bin/python3, sed) differ across developer OSes and poison remote cache.',
      invariant: 'Replace shell genrules with typed Starlark rules invoking hermetic cfg="exec" tools.',
      metricBefore: 'FAIL: macOS BSD sed crash',
      metricAfter: 'PASS: 100% OS-independent cache'
    }
  ];

  let selectedId = $state<string>(BUG_CASES[0].id);
  let showFix = $state<boolean>(false);

  const active = $derived(BUG_CASES.find((b) => b.id === selectedId) ?? BUG_CASES[0]);

  function pick(id: string): void {
    selectedId = id;
    showFix = false;
  }
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      {#each BUG_CASES as b (b.id)}
        <Button type="button" size="sm" variant={selectedId === b.id ? 'default' : 'outline'} onclick={() => pick(b.id)}>
          {b.title}
        </Button>
      {/each}
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-amber-500/50 bg-amber-500/15 text-amber-400">
      Spot & Fix · {active.tag}
    </Badge>
  </div>

  <!-- Symptom & Action Toggle -->
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-card px-3 py-2.5">
    <div class="min-w-0">
      <div class="font-mono text-[11px] uppercase text-[#f85149]">Build / Runtime Symptom</div>
      <p class="m-0 text-[13px] font-medium text-foreground"><GlossaryText text={active.symptom} /></p>
    </div>
    <div class="flex items-center gap-2 shrink-0">
      <Badge
        variant="outline"
        class={showFix
          ? 'font-mono text-[11px] border-emerald-500/50 bg-emerald-500/15 text-emerald-400'
          : 'font-mono text-[11px] border-red-500/50 bg-red-500/15 text-red-400'}
      >
        {showFix ? active.metricAfter : active.metricBefore}
      </Badge>
      <Button
        type="button"
        size="sm"
        variant={showFix ? 'secondary' : 'default'}
        onclick={() => (showFix = !showFix)}
      >
        {showFix ? 'Show Broken Code' : 'Apply Principal Fix ✓'}
      </Button>
    </div>
  </div>

  <!-- Code Diff / Toggle View -->
  <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
    <div class={showFix ? 'opacity-60 transition' : ''}>
      <CodeBlock variant="bad" filename={active.brokenFile} code={active.brokenCode} />
    </div>
    <div class={showFix ? '' : 'opacity-40 blur-[1.5px] transition select-none'}>
      <CodeBlock variant="good" filename={active.fixedFile} code={active.fixedCode} />
    </div>
  </div>

  <!-- Visual Takeaway Footer -->
  <div class="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
    <div class="rounded border border-l-[3px] border-border border-l-[#f85149] bg-card px-3 py-2.5 text-[12.5px]">
      <div class="mb-1 font-mono text-[10.5px] uppercase text-[#f85149]">Why It Broke</div>
      <p class="m-0 text-muted-foreground"><GlossaryText text={active.whyItFailed} /></p>
    </div>
    <div class="rounded border border-l-[3px] border-border border-l-[#3fb950] bg-card px-3 py-2.5 text-[12.5px]">
      <div class="mb-1 font-mono text-[10.5px] uppercase text-[#3fb950]">Bazel Invariant</div>
      <p class="m-0 text-muted-foreground"><GlossaryText text={active.invariant} /></p>
    </div>
  </div>
</div>
