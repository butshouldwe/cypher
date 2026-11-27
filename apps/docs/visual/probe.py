"""Run visual-check controls in a disposable clone, never in the checkout."""

import json
import os
from pathlib import Path
import re
import shutil
import signal
import socket
import subprocess
import sys
from tempfile import TemporaryDirectory
import time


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
    start = time.monotonic()
    result = subprocess.run(command, cwd=root, capture_output=True, text=True, timeout=900)
    match = re.search(r"^Visual check report: (.*)$", result.stdout, re.M)
    if not match:
        print(result.stdout, result.stderr, sep="\n")
        raise SystemExit("Visual check did not write a report")
    report = json.loads(Path(match[1]).read_text())
    print(f"Visual exit {result.returncode}; report status {report['status']}; "
          f"{len(report['rows'])} comparisons; {report['misses']} base renders; "
          f"{time.monotonic() - start:.1f}s.")
    if report["status"] == "error":
        print(report["error"])
    return result, report


def empty_scope(root, base, label):
    result = run(root, "pnpm", "run", "visual:check", "--base", base, capture_output=True)
    expected = "Visual check passed: empty scope (0 captures; no render inputs changed)."
    if expected not in result or "Visual check report:" in result:
        raise SystemExit(f"{label} did not pass with empty scope")
    print(f"{label}: {expected}")


def pixel_control(root, base):
    run(root, "git", "commit", "--quiet", "--allow-empty", "-m", "test: no-op control")
    empty_scope(root, base, "No-op")
    edit(root / "packages/cypher/src/components/ui/badge.tsx",
         "className={cn(slots.root(), className)} {...props}>",
         "className={cn(slots.root(), className)} style={{ translate: '1px' }} {...props}>")
    run(root, "git", "commit", "--quiet", "-am", "test: plants a one-pixel Badge shift")
    for label in ("Cold", "Warm"):
        print(label)
        result, report = compare(root, base)
        story = "visual-regression-status-indicators--snapshot"
        hit = next((row for row in report["rows"] if row["id"] == story and row["theme"] == "core"), {})
        if (result.returncode != 1 or report["status"] != "diff" or not hit.get("pixels")
                or f"{story} / core:" not in result.stderr
                or not all(hit.get(side) and Path(hit[side]).is_file() for side in ("base", "head", "diff"))
                or not (report["misses"] > 0 if label == "Cold" else report["misses"] == 0)
                or len(report["selected"]) >= report["eligible"]):
            raise SystemExit("Expected a scoped pixel failure naming the Status Indicators family")
        print(f"{story} / core: {hit['pixels']} diff pixels; all three PNGs present.")
        if label == "Cold" and (images := os.environ.get("VISUAL_PROBE_IMAGES")):
            folder = Path(images)
            folder.mkdir(parents=True, exist_ok=True)
            for side in ("base", "head", "diff"):
                shutil.copyfile(hit[side], folder / f"status-indicators-core-{side}.png")
    run(root, "git", "revert", "--quiet", "--no-edit", "HEAD", capture_output=True)
    empty_scope(root, base, "Revert")


def output_mtimes(root):
    outputs = [root / "packages" / package / "dist" for package in ("argus", "argus-base")]
    for output in outputs:
        if not output.is_dir() or not any(output.iterdir()):
            raise SystemExit(f"Expected pre-existing build output for {output.parent.name}")
    return {path.relative_to(root): path.stat().st_mtime_ns
            for output in outputs for path in [output, *output.rglob("*")]}


def listening():
    with socket.socket() as sock:
        sock.settimeout(0.1)
        return sock.connect_ex(("127.0.0.1", 6106)) == 0


def wait_for(predicate, timeout):
    until = time.monotonic() + timeout
    while time.monotonic() < until:
        if predicate():
            return True
        time.sleep(0.05)
    return False


def child_groups(pid):
    rows = subprocess.check_output(["ps", "-eo", "pid=,ppid=,pgid="], text=True)
    owned = {pid}
    groups = {pid}
    children = [tuple(map(int, line.split())) for line in rows.splitlines()]
    while True:
        new = [(child, group) for child, parent, group in children
               if parent in owned and child not in owned]
        if not new:
            return groups
        owned.update(child for child, _ in new)
        groups.update(group for _, group in new)


def interrupt(root, base, signum, log):
    if listening():
        raise SystemExit("Port 6106 is already occupied; no process was signalled")
    with log.open("w+") as output, subprocess.Popen(
        ["node", "apps/docs/visual/cli.mjs", "--base", base], cwd=root,
        start_new_session=True, stdout=output, stderr=output,
    ) as check:
        groups = {check.pid}
        try:
            if not wait_for(lambda: listening() or check.poll() is not None, 90) or not listening():
                output.seek(0)
                print(output.read())
                raise SystemExit("Visual check did not open its Storybook port")
            groups = child_groups(check.pid)
            if len(groups) < 2:
                raise SystemExit("Could not establish visual-check process ownership")
            start = time.monotonic()
            os.killpg(check.pid, signum)
            if not wait_for(lambda: not listening() and check.poll() is not None, 5):
                raise SystemExit(f"Port 6106 or runner still active 5s after {signum.name}")
            if check.returncode not in {128 + signum, -signum}:
                raise SystemExit(f"Unexpected {signum.name} exit {check.returncode}")
            print(f"{signum.name}: port 6106 free and runner exited {check.returncode} "
                  f"after {time.monotonic() - start:.2f}s (bound 5s).")
        finally:
            for group in groups:
                try:
                    os.killpg(group, signal.SIGKILL)
                except ProcessLookupError:
                    pass


def main():
    mode = sys.argv[1]
    if mode not in {"removed", "isolation", "SIGINT", "SIGTERM", "pixels"}:
        raise SystemExit("Expected removed, isolation, SIGINT, SIGTERM or pixels")
    with TemporaryDirectory(prefix="cypher-visual-probe-") as temp:
        root = Path(temp) / "checkout"
        run(Path.cwd(), "git", "clone", "--quiet", "--shared", "--no-tags", ".", str(root))
        base = run(root, "git", "rev-parse", "HEAD", capture_output=True).strip()
        for args in [("install",), ("--dir", "apps/docs/visual", "--ignore-workspace", "install")]:
            run(root, "pnpm", *args, "--frozen-lockfile", "--offline", capture_output=True)
        os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", str(Path.home() / ".cache/ms-playwright"))
        os.environ["XDG_CACHE_HOME"] = str(Path(temp) / "cache")
        if mode == "pixels":
            pixel_control(root, base)
            return
        removed(root)
        run(root, "git", "commit", "--quiet", "-am", "test: plants the visual control")
        if mode.startswith("SIG"):
            interrupt(root, base, signal.Signals[mode], Path(temp) / "interrupt.log")
            return
        before = {}
        if mode == "isolation":
            run(root, "pnpm", "--filter", "@butshouldwe/argus", "--filter", "@butshouldwe/argus-base",
                "build", capture_output=True)
            before = output_mtimes(root)
        result, report = compare(root, base)
        story = "visual-regression-choice-controls--snapshot-selection"
        hit = [row for row in report["rows"] if row["id"] == story]
        if (result.returncode != 1 or report["status"] != "diff" or not hit
                or not all(row["base"] and not row["head"] for row in hit)
                or f"{story} / core: removed" not in result.stderr):
            raise SystemExit(f"Expected the check to fail and name removed capture {story}")
        print(f"{story} / core: removed ({len(hit)} theme rows)")
        if mode == "isolation":
            after = output_mtimes(root)
            if run(root, "git", "status", "--porcelain", capture_output=True) or before != after:
                changed = sorted(path for path in before.keys() | after.keys()
                                 if before.get(path) != after.get(path))
                raise SystemExit(f"Visual check wrote to the checkout; {len(changed)} output mtimes changed")
            print(f"Checkout status empty; {len(before)} existing output mtimes unchanged.")


if __name__ == "__main__":
    main()
