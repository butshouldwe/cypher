"""Run visual-check controls in a disposable clone, never in the checkout."""

import json
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory


def run(root, *args, **kwargs):
    return subprocess.run(args, cwd=root, text=True, check=True, **kwargs).stdout


def edit(path, old, new):
    source = path.read_text()
    if source.count(old) != 1:
        raise SystemExit(f"Expected one control insertion point in {path.name}")
    path.write_text(source.replace(old, new))


def removed(root):
    path = root / "packages/cypher/src/stories/choice-controls.stories.tsx"
    edit(path, "export const SnapshotSelection:", "const SnapshotSelection:")


def compare(root, base):
    command = ["pnpm", "run", "visual:check", "--base", base]
    result = subprocess.run(command, cwd=root, capture_output=True, text=True, timeout=900)
    match = re.search(r"^Visual check report: (.*)$", result.stdout, re.M)
    if not match:
        print(result.stdout, result.stderr, sep="\n")
        raise SystemExit("Visual check did not write a report")
    report = json.loads(Path(match[1]).read_text())
    print(f"Visual exit {result.returncode}; report status {report['status']}; "
          f"{len(report['rows'])} comparisons; {report['misses']} base renders.")
    if report["status"] == "error":
        print(report["error"])
    return result, report


def main():
    mode = sys.argv[1]
    if mode != "removed":
        raise SystemExit("Expected the removed control")
    with TemporaryDirectory(prefix="cypher-visual-probe-") as temp:
        root = Path(temp) / "checkout"
        run(Path.cwd(), "git", "clone", "--quiet", "--shared", "--no-tags", ".", str(root))
        base = run(root, "git", "rev-parse", "HEAD", capture_output=True).strip()
        for args in [("install",), ("--dir", "apps/docs/visual", "--ignore-workspace", "install")]:
            run(root, "pnpm", *args, "--frozen-lockfile", "--offline", capture_output=True)
        os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", str(Path.home() / ".cache/ms-playwright"))
        os.environ["XDG_CACHE_HOME"] = str(Path(temp) / "cache")
        removed(root)
        run(root, "git", "commit", "--quiet", "-am", "test: plants the visual control")
        result, report = compare(root, base)
        story = "visual-regression-choice-controls--snapshot-selection"
        hit = [row for row in report["rows"] if row["id"] == story]
        if (result.returncode != 1 or report["status"] != "diff" or not hit
                or not all(row["base"] and not row["head"] for row in hit)
                or f"{story} / core: removed" not in result.stderr):
            raise SystemExit(f"Expected the check to fail and name removed capture {story}")
        print(f"{story} / core: removed ({len(hit)} theme rows)")


if __name__ == "__main__":
    main()
