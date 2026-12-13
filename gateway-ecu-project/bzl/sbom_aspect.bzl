"""Cross-Cutting Starlark Aspect: gateway_sbom_aspect

Walks the existing dependency graph sideways (deps + implementation_deps) and emits
a JSON provenance / SBOM record for every target — WITHOUT editing a single BUILD.bazel!

Run from CLI:
  bazel build //gateway/app:gateway_ecu \
    --aspects=//bzl:sbom_aspect.bzl%gateway_sbom_aspect \
    --output_groups=sbom
"""

SbomInfo = provider(
    doc = "Transitive depset of per-target SBOM manifest files.",
    fields = {"manifests": "depset of JSON File objects"},
)

def _sbom_aspect_impl(target, ctx):
    direct_srcs = [f.short_path for f in getattr(ctx.rule.files, "srcs", [])]
    direct_hdrs = [f.short_path for f in getattr(ctx.rule.files, "hdrs", [])]
    dep_labels = [
        str(d.label)
        for attr_name in ("deps", "implementation_deps")
        for d in getattr(ctx.rule.attr, attr_name, [])
    ]

    manifest = ctx.actions.declare_file(target.label.name + ".sbom.json")
    payload = struct(
        target = str(target.label),
        kind = ctx.rule.kind,
        srcs = direct_srcs,
        hdrs = direct_hdrs,
        deps = dep_labels,
    )
    # ctx.actions.write runs entirely in Bazel with zero subprocess overhead
    ctx.actions.write(
        output = manifest,
        content = json.encode_indent(payload, indent = "  ") + "\n",
    )

    transitive = [
        d[SbomInfo].manifests
        for attr_name in ("deps", "implementation_deps")
        for d in getattr(ctx.rule.attr, attr_name, [])
        if SbomInfo in d
    ]
    all_manifests = depset(direct = [manifest], transitive = transitive)

    return [
        SbomInfo(manifests = all_manifests),
        OutputGroupInfo(sbom = all_manifests),
    ]

gateway_sbom_aspect = aspect(
    implementation = _sbom_aspect_impl,
    attr_aspects = ["deps", "implementation_deps"],
)
