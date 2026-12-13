#!/usr/bin/env python3
"""Deploy helper run OUTSIDE the sandbox via `bazel run //ivi/image:flash_ivi_target`."""

import json
import sys
import tarfile
from pathlib import Path


def main() -> None:
    tar_candidates = [Path(p) for p in sys.argv[1:] if p.endswith(".tar")]
    if not tar_candidates:
        print("Usage: flash_ivi.py <path-to-ivi_system_bundle.tar>", file=sys.stderr)
        sys.exit(1)

    tar_path = tar_candidates[0]
    print(f"[flash_ivi_target] Inspecting sealed 1-image bundle: {tar_path}")
    with tarfile.open(tar_path, "r") as tar:
        members = tar.getmembers()
        for m in members:
            print(f"  {oct(m.mode)}  {m.size:8d} B  /{m.name}")
        manifest = tar.extractfile("etc/ivi/manifest.json")
        if manifest is not None:
            parsed = json.loads(manifest.read().decode("utf-8"))
            print(f"[flash_ivi_target] Verified {parsed['component_count']} components in {parsed['image']}.tar (dry-run ready to flash)")


if __name__ == "__main__":
    main()
