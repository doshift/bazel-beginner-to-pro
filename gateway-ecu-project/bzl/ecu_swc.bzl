"""Bazel 8/9 Symbolic Macro: gateway_swc()

Hides boilerplate from feature engineers while enforcing:
- Strict default visibility (passed explicitly from the caller)
- Colocated unit tests wired automatically when test_srcs is provided
- Private test targets so downstream packages can never depend on tests
"""

load("@rules_cc//cc:defs.bzl", "cc_library", "cc_test")

def _gateway_swc_impl(name, visibility, srcs, hdrs, deps, implementation_deps, defines, test_srcs, test_deps):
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
            visibility = ["//visibility:private"],
        )

gateway_swc = macro(
    doc = "Declares a Gateway ECU software component (cc_library + optional colocated cc_test).",
    implementation = _gateway_swc_impl,
    attrs = {
        "srcs": attr.label_list(allow_files = [".cc", ".c", ".h"], default = []),
        "hdrs": attr.label_list(allow_files = [".h"], default = []),
        "deps": attr.label_list(default = [], configurable = True),
        "implementation_deps": attr.label_list(default = [], configurable = True),
        "defines": attr.string_list(default = [], configurable = True),
        "test_srcs": attr.label_list(allow_files = [".cc"], default = [], configurable = False),
        "test_deps": attr.label_list(default = [], configurable = False),
    },
)
