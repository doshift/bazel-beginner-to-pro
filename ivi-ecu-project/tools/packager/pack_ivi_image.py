#!/usr/bin/env python3
"""Deterministic 1-Image Packager: bundles HMI apps, daemons, systemd units & configs."""

import argparse
import hashlib
import io
import json
import tarfile
from pathlib import Path


def add_deterministic_file(tar: tarfile.TarFile, dest_path: str, data: bytes, executable: bool) -> dict:
    clean_dest = dest_path.lstrip("/")
    info = tarfile.TarInfo(name=clean_dest)
    info.size = len(data)
    info.mtime = 0
    info.uid = 0
    info.gid = 0
    info.uname = "root"
    info.gname = "root"
    info.mode = 0o755 if executable else 0o644
    tar.addfile(info, io.BytesIO(data))
    return {
        "path": "/" + clean_dest,
        "sha256": hashlib.sha256(data).hexdigest(),
        "bytes": len(data),
        "mode": oct(info.mode),
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Package all IVI components into 1 deterministic image tarball.",
        fromfile_prefix_chars="@",
    )
    parser.add_argument("--out-tar", required=True, help="Output .tar image archive")
    parser.add_argument("--out-manifest", required=True, help="Output .manifest.json path")
    parser.add_argument("--image-name", required=True, help="Logical IVI image name")
    parser.add_argument(
        "--entry",
        action="append",
        default=[],
        help="Mapping DEST=SRC[:exec|file] inside the IVI rootfs",
    )
    args = parser.parse_args()

    # Deterministic entry ordering eliminates filesystem readdir() variance
    parsed_entries = []
    for raw in args.entry:
        dest, rest = raw.split("=", 1)
        src_path, kind = rest.rsplit(":", 1)
        parsed_entries.append((dest.lstrip("/"), Path(src_path), kind == "exec"))
    parsed_entries.sort(key=lambda item: item[0])

    manifest_items = []
    tar_path = Path(args.out_tar)
    tar_path.parent.mkdir(parents=True, exist_ok=True)

    with tarfile.open(tar_path, mode="w", format=tarfile.USTAR_FORMAT) as tar:
        for dest, src, is_exec in parsed_entries:
            data = src.read_bytes()
            manifest_items.append(add_deterministic_file(tar, dest, data, is_exec))

        manifest_payload = {
            "image": args.image_name,
            "format": "deterministic-ustar",
            "component_count": len(manifest_items),
            "files": manifest_items,
        }
        manifest_bytes = (json.dumps(manifest_payload, indent=2, sort_keys=True) + "\n").encode("utf-8")
        add_deterministic_file(tar, "etc/ivi/manifest.json", manifest_bytes, executable=False)

    out_manifest = Path(args.out_manifest)
    out_manifest.parent.mkdir(parents=True, exist_ok=True)
    out_manifest.write_bytes(manifest_bytes)


if __name__ == "__main__":
    main()
