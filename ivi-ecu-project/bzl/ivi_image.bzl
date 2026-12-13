"""Custom IVI Packaging Rules: ivi_pkg_layer() + ivi_system_image()

Packages independently built HMI UIs, background daemons, systemd .service units,
and JSON configs into ONE deterministic IVI rootfs tarball + SHA-256 manifest.
Replaces Yocto/Buildroot slow do_rootfs/sstate churn for daily IVI components!
"""

IviPackageInfo = provider(
    doc = "Transitive depset of rootfs install entries (dest, file, kind).",
    fields = {
        "entries": "depset of formatted '--entry DEST=PATH:kind' strings",
        "files": "depset of input File objects mounted in packager sandbox",
    },
)

def _format_entry(dest, f, is_exec):
    kind = "exec" if is_exec else "file"
    return dest + "=" + f.path + ":" + kind

def _ivi_pkg_layer_impl(ctx):
    direct_entries = []
    direct_files = []

    if ctx.attr.bin:
        bin_file = ctx.executable.bin
        direct_files.append(bin_file)
        direct_entries.append(_format_entry("/opt/ivi/bin/" + ctx.attr.bin_name, bin_file, True))

    if ctx.file.systemd_unit:
        unit_file = ctx.file.systemd_unit
        direct_files.append(unit_file)
        direct_entries.append(_format_entry("/etc/systemd/system/" + unit_file.basename, unit_file, False))

    for cfg in ctx.files.configs:
        direct_files.append(cfg)
        direct_entries.append(_format_entry("/etc/ivi/" + cfg.basename, cfg, False))

    entries = depset(
        direct = direct_entries,
        transitive = [d[IviPackageInfo].entries for d in ctx.attr.deps],
    )
    files = depset(
        direct = direct_files,
        transitive = [d[IviPackageInfo].files for d in ctx.attr.deps],
    )

    return [
        DefaultInfo(files = files),
        IviPackageInfo(entries = entries, files = files),
    ]

ivi_pkg_layer = rule(
    implementation = _ivi_pkg_layer_impl,
    attrs = {
        "bin": attr.label(executable = True, cfg = "target", doc = "HMI or daemon binary."),
        "bin_name": attr.string(default = "app", doc = "Installed name under /opt/ivi/bin/."),
        "systemd_unit": attr.label(allow_single_file = [".service"], doc = "Systemd unit file."),
        "configs": attr.label_list(allow_files = True, default = [], doc = "Config files under /etc/ivi/."),
        "deps": attr.label_list(providers = [IviPackageInfo], default = []),
    },
)

def _ivi_system_image_impl(ctx):
    tar_out = ctx.actions.declare_file(ctx.label.name + ".tar")
    manifest_out = ctx.actions.declare_file(ctx.label.name + ".manifest.json")

    base_entries = []
    base_files = []
    for cfg in ctx.files.base_configs:
        base_files.append(cfg)
        base_entries.append(_format_entry("/etc/ivi/" + cfg.basename, cfg, False))

    all_entries = depset(
        direct = base_entries,
        transitive = [layer[IviPackageInfo].entries for layer in ctx.attr.layers],
    )
    all_files = depset(
        direct = base_files,
        transitive = [layer[IviPackageInfo].files for layer in ctx.attr.layers],
    )

    # Flatten depset lazily ONCE inside Args (never call .to_list() in Starlark!)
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
        executable = ctx.executable._packager,
        arguments = [args],
        mnemonic = "IviImagePack",
        progress_message = "Packaging 1 deterministic IVI image %{output}",
    )

    return [
        DefaultInfo(files = depset([tar_out, manifest_out])),
        OutputGroupInfo(tar = depset([tar_out]), manifest = depset([manifest_out])),
    ]

ivi_system_image = rule(
    implementation = _ivi_system_image_impl,
    attrs = {
        "layers": attr.label_list(providers = [IviPackageInfo], mandatory = True),
        "base_configs": attr.label_list(allow_files = True, default = []),
        "_packager": attr.label(
            default = Label("//tools/packager:pack_ivi_image"),
            executable = True,
            cfg = "exec",
        ),
    },
)
