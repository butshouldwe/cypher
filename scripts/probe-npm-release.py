#!/usr/bin/env python3
"""Offline probes for the package license, built maps, and committed export."""

import argparse
import json
from pathlib import Path, PurePosixPath, PureWindowsPath
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent.parent


def pack():
    package = ROOT / "packages/cypher"
    result = subprocess.run(
        ["npm", "pack", "--dry-run", "--json", "--ignore-scripts"],
        cwd=package, check=True, capture_output=True, text=True,
    )
    packed = json.loads(result.stdout)
    info = packed[0] if isinstance(packed, list) else next(iter(packed.values()))
    if "LICENSE" not in {entry["path"] for entry in info["files"]}:
        raise ValueError("cypher npm pack omits LICENSE")
    manifest = json.loads((package / "package.json").read_text())
    if manifest["license"] != "MIT":
        raise ValueError("cypher package license is not MIT")
    license_text = (package / "LICENSE").read_bytes()
    if license_text != (ROOT / "LICENSE").read_bytes():
        raise ValueError("cypher LICENSE differs from the canonical MIT license")
    if b"Copyright (c) 2026 Steve Dalonzo\n" not in license_text:
        raise ValueError("cypher LICENSE has the wrong copyright holder")
    print("cypher npm pack includes the canonical MIT LICENSE")


def maps():
    paths = sorted((ROOT / "packages/cypher/dist").rglob("*.map"))
    if not paths:
        raise ValueError("no cypher maps found; build the package first")
    for path in paths:
        data = json.loads(path.read_text())
        if "sourceRoot" in data:
            raise ValueError(f"sourceRoot in {path.relative_to(ROOT)}")
        for source in data["sources"]:
            if (PurePosixPath(source).is_absolute() or PureWindowsPath(source).anchor
                    or source.lower().startswith("file:")):
                raise ValueError(f"absolute source in {path.relative_to(ROOT)}")
    print(f"{len(paths)} cypher maps checked: no absolute sources or sourceRoot")


def export():
    with tempfile.TemporaryDirectory(prefix="npm-release-export-") as tmp:
        target = str(Path(tmp) / "tree")
        subprocess.run(["bash", "scripts/public-export.sh", target], cwd=ROOT, check=True)
        subprocess.run(["bash", "scripts/public-export-check.sh", target], cwd=ROOT, check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("probe", choices=["pack", "maps", "export"])
    args = parser.parse_args()
    {"pack": pack, "maps": maps, "export": export}[args.probe]()
