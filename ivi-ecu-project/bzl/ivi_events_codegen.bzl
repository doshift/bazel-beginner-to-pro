"""Custom Starlark Rule: compiles idl/ivi_events.json -> ivi_events.h.

Demonstrates:
- Custom Provider (IviEventsInfo)
- Lazy Action registration (ctx.actions.run + ctx.actions.args)
- Host execution transition (cfg = "exec") so Python codegen runs on host even on ARM64 builds
- O(1) depset output propagation
"""

IviEventsInfo = provider(
    doc = "Carries generated IPC event headers across IVI HMI & daemon targets.",
    fields = {
        "headers": "depset of generated C++ header File objects",
    },
)

def _ivi_events_codegen_impl(ctx):
    # 1. Declare output File (pure metadata during Analysis)
    out_hdr = ctx.actions.declare_file(ctx.attr.out_header)

    # 2. Build arguments lazily via ctx.actions.args()
    args = ctx.actions.args()
    args.add("--input", ctx.file.spec)
    args.add("--output", out_hdr)

    # 3. Register an immutable Action in the Action Graph
    ctx.actions.run(
        inputs = [ctx.file.spec],
        outputs = [out_hdr],
        executable = ctx.executable._generator,  # Built for host via cfg = "exec"
        arguments = [args],
        mnemonic = "IviEventsCodegen",
        progress_message = "Generating IVI ECU IPC header %{output}",
    )

    # 4. Return typed Providers (DefaultInfo lets cc_library consume out_hdr directly in hdrs = [...])
    hdr_depset = depset([out_hdr])
    return [
        DefaultInfo(files = hdr_depset),
        IviEventsInfo(headers = hdr_depset),
    ]

ivi_events_codegen = rule(
    implementation = _ivi_events_codegen_impl,
    attrs = {
        "spec": attr.label(
            allow_single_file = [".json"],
            mandatory = True,
            doc = "IVI IPC alerts and user actions JSON specification.",
        ),
        "out_header": attr.string(
            mandatory = True,
            doc = "Filename of the generated C++ header (e.g. ivi_events.h).",
        ),
        "_generator": attr.label(
            default = Label("//tools/codegen:gen_events"),
            executable = True,
            cfg = "exec",  # CRITICAL: run generator on host even when cross-compiling for ARM64!
        ),
    },
)
