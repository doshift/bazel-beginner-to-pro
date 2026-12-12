<script lang="ts">
  import CodeBlockView from '#lib/components/CodeBlockView.svelte';

  type FileTab = 'module' | 'build' | 'rule' | 'macro' | 'aspect' | 'vs-python';
  let tab = $state<FileTab>('build');

  const snippets: Record<Exclude<FileTab, 'vs-python'>, { filename: string; summary: string; code: string; rules: string[] }> = {
    module: {
      filename: 'MODULE.bazel (Bzlmod Root)',
      summary: 'Declares direct rulesets & module extensions resolved deterministically via Minimal Version Selection (MVS).',
      code: `module(
    name = "sdv_ecu_platform",
    version = "1.0.0",
)

bazel_dep(name = "rules_cc", version = "0.1.1")
bazel_dep(name = "platforms", version = "0.0.11")
bazel_dep(name = "googletest", version = "1.15.2", dev_dependency = True)

# Module extension bridging custom/non-Bazel artifacts (e.g., pinned ARM compiler)
arm = use_extension("//toolchains/arm:ext.bzl", "arm")
arm.download(name = "arm_13_2", sha256 = "7a1d9b4f...")
use_repo(arm, "arm_13_2")
register_toolchains("@arm_13_2//:all")`,
      rules: [
        'Always commit MODULE.bazel.lock so CI and laptops resolve identical SHA-256 archives.',
        'Mark test/lint modules dev_dependency = True so downstream consumers never inherit them.'
      ]
    },
    build: {
      filename: 'ecu/control/BUILD.bazel (Package Targets)',
      summary: 'Declarative graph nodes (libraries, binaries, tests) with strict visibility and platform select() branching.',
      code: `load("@rules_cc//cc:defs.bzl", "cc_library", "cc_test")

package(default_visibility = ["//visibility:private"])

config_setting(
    name = "is_arm_r52",
    constraint_values = ["//platforms:adas_r52"],
)

cc_library(
    name = "pid",
    hdrs = ["pid.h"],                         # Public API headers
    srcs = ["pid.cc"] + select({              # Private implementation + variant
        ":is_arm_r52": ["pid_hw_r52.cc"],
        "//conditions:default": ["pid_sim.cc"],
    }),
    deps = ["//ecu/math:fixed_point"],
    visibility = ["//ecu/app:__pkg__"],       # Explicit consumer allowlist
)

cc_test(
    name = "pid_test",
    srcs = ["pid_test.cc"],
    deps = [":pid", "@googletest//:gtest_main"],
)`,
      rules: [
        'Use BUILD.bazel (preferred over BUILD to avoid colliding with case-insensitive build/ folders on macOS).',
        'No function definitions (def) are allowed directly in BUILD files — put reusable logic in .bzl files.'
      ]
    },
    rule: {
      filename: 'bzl/arxml_codegen.bzl (Custom Starlark Rule)',
      summary: 'Registers lazy Actions during Analysis using Providers, O(1) depsets, TreeArtifacts, and cfg="exec" tools.',
      code: `CodegenInfo = provider(fields = {"dirs": "depset of generated directories"})

def _arxml_impl(ctx):
    out_dir = ctx.actions.declare_directory(ctx.label.name + "_out")
    args = ctx.actions.args()
    args.add("--out", out_dir.path)
    args.add_all(ctx.files.srcs)

    ctx.actions.run(
        inputs = ctx.files.srcs,
        outputs = [out_dir],
        executable = ctx.executable._tool,    # Runs your Python / Go / C++ generator!
        arguments = [args],
        mnemonic = "ArxmlCodegen",
    )
    return [
        DefaultInfo(files = depset([out_dir])),
        CodegenInfo(dirs = depset([out_dir])),
    ]

arxml_codegen = rule(
    implementation = _arxml_impl,
    attrs = {
        "srcs": attr.label_list(allow_files = [".arxml"]),
        "_tool": attr.label(default = "//tools:arxml_gen", executable = True, cfg = "exec"),
    },
)`,
      rules: [
        'Starlark rules execute purely on metadata — NEVER read source file contents inside _impl(ctx).',
        'Use cfg = "exec" for any executable tool so it builds for the host CI/dev machine during cross-compiles.'
      ]
    },
    macro: {
      filename: 'bzl/ecu_macro.bzl (Bazel 8+ Symbolic Macro)',
      summary: 'Exposes a clean, typed domain API to feature engineers while hiding internal helper targets from callers.',
      code: `load("@rules_cc//cc:defs.bzl", "cc_library", "cc_test")

def _ecu_swc_impl(name, visibility, srcs, hdrs, test_srcs, deps):
    cc_library(
        name = name,
        srcs = srcs,
        hdrs = hdrs,
        deps = deps,
        visibility = visibility,
    )
    if test_srcs:
        cc_test(
            name = name + "_sil_test",
            srcs = test_srcs,
            deps = [":" + name, "@googletest//:gtest_main"],
            visibility = ["//visibility:private"],
        )

ecu_swc = macro(
    implementation = _ecu_swc_impl,
    attrs = {
        "srcs": attr.label_list(allow_files = [".c", ".cc"]),
        "hdrs": attr.label_list(allow_files = [".h"]),
        "test_srcs": attr.label_list(allow_files = [".cc"], default = []),
        "deps": attr.label_list(default = []),
    },
)`,
      rules: [
        'Symbolic Macros validate attribute types upfront and prevent callers from depending on private internal sub-targets.'
      ]
    },
    aspect: {
      filename: 'bzl/misra_aspect.bzl (Cross-Cutting Aspect)',
      summary: 'Walks any existing dependency graph sideways to attach static analysis, SBOMs, or IDE compile_commands without editing BUILD files.',
      code: `def _misra_impl(target, ctx):
    if CcInfo not in target:
        return []
    reports = []
    for src in getattr(ctx.rule.files, "srcs", []):
        if src.extension in ["c", "cc"]:
            rep = ctx.actions.declare_file(src.basename + ".misra.json")
            ctx.actions.run(
                inputs = [src],
                outputs = [rep],
                executable = ctx.executable._checker,
                arguments = [src.path, "--out", rep.path],
                mnemonic = "MisraCheck",
            )
            reports.append(rep)
    return [OutputGroupInfo(misra = depset(reports))]

misra_aspect = aspect(
    implementation = _misra_impl,
    attr_aspects = ["deps"],
    attrs = {"_checker": attr.label(default = "//tools:misra", executable = True, cfg = "exec")},
)`,
      rules: [
        'Invoke on demand: bazel build //ecu:fw --aspects=//bzl:misra_aspect.bzl%misra_aspect --output_groups=misra'
      ]
    }
  };
</script>

<div class="diagram-stage">
  <div class="diagram-toolbar">
    <div style="display:flex; gap:6px; flex-wrap:wrap;">
      <button type="button" class="btn {tab === 'module' ? 'btn-primary' : ''}" onclick={() => (tab = 'module')}>MODULE.bazel</button>
      <button type="button" class="btn {tab === 'build' ? 'btn-primary' : ''}" onclick={() => (tab = 'build')}>BUILD.bazel</button>
      <button type="button" class="btn {tab === 'rule' ? 'btn-primary' : ''}" onclick={() => (tab = 'rule')}>.bzl Rule</button>
      <button type="button" class="btn {tab === 'macro' ? 'btn-primary' : ''}" onclick={() => (tab = 'macro')}>Symbolic Macro</button>
      <button type="button" class="btn {tab === 'aspect' ? 'btn-primary' : ''}" onclick={() => (tab = 'aspect')}>Aspect</button>
      <button type="button" class="btn {tab === 'vs-python' ? 'btn-warn' : ''}" onclick={() => (tab = 'vs-python')}>Starlark vs. Python</button>
    </div>
    <span class="badge badge-accent">100% Starlark for Bazel files</span>
  </div>

  {#if tab === 'vs-python'}
    <div class="two-col" style="margin-bottom:0;">
      <div class="box" style="margin-bottom:0; border-color:var(--good-border);">
        <div class="box-title" style="color:var(--good);">What Languages Can You Use With Bazel?</div>
        <ul class="bullet-list">
          <li><strong>Bazel build files (`MODULE.bazel`, `BUILD.bazel`, `*.bzl`):</strong> Strictly <strong>Starlark</strong> only — no JS, Go, or raw Python syntax.</li>
          <li><strong>Tools invoked by Bazel rules (`cfg = "exec"`):</strong> <strong>Any language</strong> — Python, Go, C++, Rust, Java. Starlark orchestrates them hermetically.</li>
          <li><strong>BUILD file generators:</strong> Write custom Gazelle extensions in <strong>Go</strong> or AST/AI generators in <strong>Python</strong> to emit `BUILD.bazel` automatically.</li>
        </ul>
      </div>

      <div class="box" style="margin-bottom:0; border-color:var(--warn-border);">
        <div class="box-title" style="color:var(--warn);">Starlark vs. Standard Python (Critical Differences)</div>
        <ul class="bullet-list">
          <li><strong>No `while` loops or recursion:</strong> Guarantees Analysis always terminates.</li>
          <li><strong>No `class`, `try/except`, or `yield`:</strong> Use immutable `struct()` and `provider()` instead.</li>
          <li><strong>No I/O, clock, or randomness:</strong> No `open()`, `os.environ`, or `datetime.now()` — guarantees bit-for-bit reproducible Analysis.</li>
          <li><strong>Frozen globals:</strong> Once a `.bzl` file finishes loading, its globals become read-only so Skyframe can evaluate packages in parallel across threads.</li>
        </ul>
      </div>
    </div>
  {:else}
    {@const active = snippets[tab]}
    <p style="margin:0 0 10px; color:var(--text-secondary); font-size:13px;">{active.summary}</p>
    <CodeBlockView variant="good" filename={active.filename} code={active.code} />
    <div class="inspector-bar" style="margin-top:8px;">
      <div class="box-title" style="color:var(--good);">Principal Best Practices</div>
      <ul class="bullet-list">
        {#each active.rules as r}<li>{r}</li>{/each}
      </ul>
    </div>
  {/if}
</div>
