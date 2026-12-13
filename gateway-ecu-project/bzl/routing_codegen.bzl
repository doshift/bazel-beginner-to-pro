"""Custom Starlark Rule: compiles idl/routing_matrix.json -> routing_table.h.

Demonstrates:
- Custom Provider (RoutingCodegenInfo)
- Lazy Action registration (ctx.actions.run + ctx.actions.args)
- Host execution transition (cfg = "exec") so the Python generator always runs on the build host
- O(1) depset output propagation
"""

RoutingCodegenInfo = provider(
    doc = "Carries generated routing headers across the Gateway ECU dependency graph.",
    fields = {
        "headers": "depset of generated C++ header File objects",
    },
)

def _routing_codegen_impl(ctx):
    # 1. Declare the output File (pure metadata — nothing is written on disk during Analysis!)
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
        mnemonic = "GatewayRoutingCodegen",
        progress_message = "Generating Gateway ECU routing header %{output}",
    )

    # 4. Return typed Providers (DefaultInfo lets cc_library consume out_hdr directly in hdrs = [...])
    hdr_depset = depset([out_hdr])
    return [
        DefaultInfo(files = hdr_depset),
        RoutingCodegenInfo(headers = hdr_depset),
    ]

routing_codegen = rule(
    implementation = _routing_codegen_impl,
    attrs = {
        "spec": attr.label(
            allow_single_file = [".json"],
            mandatory = True,
            doc = "Gateway routing matrix JSON specification.",
        ),
        "out_header": attr.string(
            mandatory = True,
            doc = "Filename of the generated C++ header (e.g. routing_table.h).",
        ),
        "_generator": attr.label(
            default = Label("//tools/codegen:gen_routing"),
            executable = True,
            cfg = "exec",  # CRITICAL: run generator on host even when cross-compiling for ARM!
        ),
    },
)
