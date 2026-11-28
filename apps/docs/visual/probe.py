"""Run visual-check controls in a disposable clone, never in the checkout."""

import argparse
import json
import os
from pathlib import Path
import re
import shutil
import signal
import socket
import stat
import subprocess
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


def stay_card_control(root, base, expect_diff):
    story = "experimental-relax-booking--snapshot-stay-card"
    fixture = root / "packages/cypher/src/components/experimental/experimental.stories.tsx"
    with fixture.open("a") as source:
        source.write("\n// Render-equivalent scope trigger.\n")
    run(root, "git", "commit", "--quiet", "-am", "test: selects the experimental story family")
    print("Comparison HEAD:", run(root, "git", "rev-parse", "HEAD", capture_output=True).strip())
    print(f"Comparison base: {base}")
    result, report = compare(root, base)
    rows = [row for row in report["rows"] if row["id"] == story]
    status = "diff" if expect_diff else "pass"
    if (result.returncode != int(expect_diff) or report["status"] != status
            or not rows or {row["theme"] for row in rows} != set(report["themes"])
            or not all(row[side] and Path(row[side]).is_file()
                       for row in rows for side in ("base", "head"))
            or len(report["selected"]) >= report["eligible"]):
        raise SystemExit(f"Expected a completed scoped pixel comparison ({status}) for {story}")
    teaching = next(row for row in rows if row["theme"] == "teaching")
    if expect_diff and (not teaching["pixels"] or not teaching["diff"]
                        or not Path(teaching["diff"]).is_file()):
        raise SystemExit("Expected a teaching-theme pixel diff for the corrected score ink")
    print(f"{story}: base and head captured in {len(rows)} themes; "
          f"teaching: {teaching['pixels']} changed pixels.")
    if (images := os.environ.get("VISUAL_PROBE_IMAGES")) and expect_diff:
        folder = Path(images)
        folder.mkdir(parents=True, exist_ok=True)
        for side in ("base", "head", "diff"):
            shutil.copyfile(teaching[side], folder / f"stay-card-teaching-{side}.png")


def expressive_control(root, base):
    story = "visual-regression-expressive-interactions--snapshot"
    fixture = root / "packages/cypher/src/stories/expressive-interactions.stories.tsx"
    with fixture.open("a") as source:
        source.write("\n// Render-equivalent scope trigger.\n")
    run(root, "git", "commit", "--quiet", "-am", "test: selects expressive interactions")
    for label in ("cold", "warm", "one-pixel shift"):
        planted = label == "one-pixel shift"
        if planted:
            edit(fixture, "render: () => <FamilyMatrix specimens={specimens} />,",
                 "render: () => (<div style={{ translate: '1px' }}>"
                 "<FamilyMatrix specimens={specimens} /></div>),")
            run(root, "git", "commit", "--quiet", "-am", "test: shifts expressive interactions")
        print(f"Expressive Interactions: {label}")
        result, report = compare(root, base)
        rows = report["rows"]
        if result.returncode != int(planted) or report["status"] != ("diff" if planted else "pass"):
            raise SystemExit(result.stderr or f"Unexpected Expressive Interactions {label} report")
        themes = report["themes"]
        if report["threshold"] != 0 or report["selected"] != [story] or not themes:
            raise SystemExit("Expected a zero-threshold comparison of Expressive Interactions")
        if report["misses"] != (len(themes) if label == "cold" else 0):
            raise SystemExit(f"Unexpected baseline renders for the {label} control")
        if sorted((row["id"], row["theme"]) for row in rows) != sorted((story, theme) for theme in themes):
            raise SystemExit("Expected one Expressive Interactions comparison per theme")
        sides = ("base", "head", "diff") if planted else ("base", "head")
        for row in rows:
            pixels = row["pixels"]
            if type(pixels) is not int or pixels < 0 or bool(pixels) != planted:
                raise SystemExit(f"Unexpected pixel count for {label} / {row['theme']}: {pixels}")
            if not all(row[side] and Path(row[side]).is_file() for side in sides):
                raise SystemExit(f"Missing captures for {label} / {row['theme']}")
        print(f"{story}: {sum(row['pixels'] for row in rows)} changed pixels across {len(rows)} themes.")
        if planted and (images := os.environ.get("VISUAL_PROBE_IMAGES")):
            folder = Path(images)
            folder.mkdir(parents=True, exist_ok=True)
            core = next(row for row in rows if row["theme"] == "core")
            for side in ("base", "head", "diff"):
                shutil.copyfile(core[side], folder / f"expressive-core-{side}.png")


def output_mtimes(root):
    outputs = [root / "packages" / package / "dist" for package in ("argus", "argus-base")]
    for output in outputs:
        if not output.is_dir() or not any(output.iterdir()):
            raise SystemExit(f"Expected pre-existing build output for {output.parent.name}")
    return {path.relative_to(root): path.stat().st_mtime_ns
            for output in outputs for path in [output, *output.rglob("*")]}


def checkout_snapshot(root):
    status = run(root, "git", "status", "--ignored", "--porcelain", "-z", capture_output=True)
    mtimes = {}

    def visit(path):
        info = path.lstat()
        mtimes[path.relative_to(root)] = info.st_mtime_ns
        # Do not follow pnpm links. Directory mtimes reveal temporary files
        # that are created and removed between snapshots.
        if stat.S_ISDIR(info.st_mode):
            for child in path.iterdir():
                visit(child)

    entries = status.rstrip("\0").split("\0")
    if not status or any(not entry.startswith("!! ") for entry in entries):
        raise SystemExit("Expected a clean fixture with ignored dependencies and outputs")
    for entry in entries:
        visit(root / entry[3:])
    for dependency in ("apps/docs/visual/node_modules", "apps/docs/node_modules"):
        if not any(Path(dependency) in path.parents for path in mtimes):
            raise SystemExit(f"Snapshot did not cover {dependency}")
    return status, mtimes


def assert_checkout_unchanged(root, before, outputs):
    after_outputs = output_mtimes(root)
    status, mtimes = checkout_snapshot(root)
    old_status, old_mtimes = before
    changed = sorted(path for path in old_mtimes.keys() | mtimes.keys()
                     if old_mtimes.get(path) != mtimes.get(path))
    changed_outputs = sum(outputs.get(path) != after_outputs.get(path)
                          for path in outputs.keys() | after_outputs.keys())
    if old_status != status or changed or changed_outputs:
        print(f"Visual check wrote to the checkout; ignored status changed: {old_status != status}; "
              f"{len(changed)} ignored paths changed; {changed_outputs} output mtimes changed.")
        for path in changed[:8]:
            print(f"  {path}")
        raise SystemExit(1)
    print(f"Checkout clean; ignored status unchanged; zero added, removed or changed paths "
          f"({len(mtimes)} ignored paths and {len(outputs)} build output mtimes checked).")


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
            if check.returncode != 128 + signum:
                raise SystemExit(f"Expected a supervised {signum.name} exit {128 + signum}; "
                                 f"runner exited {check.returncode}")
            print(f"{signum.name}: port 6106 free and runner exited {check.returncode} "
                  f"after {time.monotonic() - start:.2f}s (bound 5s).")
        finally:
            for group in groups:
                try:
                    os.killpg(group, signal.SIGKILL)
                except ProcessLookupError:
                    pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["removed", "isolation", "SIGINT", "SIGTERM", "pixels", "stay",
                                         "expressive"])
    parser.add_argument("--revision", help="Exact source commit for a historical control")
    parser.add_argument("--against", help="Historical comparison base for the Stay Card pixel diff")
    args = parser.parse_args()
    mode = args.mode
    if args.against and mode != "stay":
        parser.error("--against requires stay mode")
    if any(ref and not re.fullmatch(r"[0-9a-f]{40}", ref) for ref in (args.revision, args.against)):
        parser.error("Expected full commit SHAs")
    with TemporaryDirectory(prefix="cypher-visual-probe-") as temp:
        root = Path(temp) / "checkout"
        run(Path.cwd(), "git", "clone", "--quiet", "--shared", "--no-tags", ".", str(root))
        if args.revision:
            run(root, "git", "switch", "--quiet", "--detach", args.revision)
        base = run(root, "git", "rev-parse", "HEAD", capture_output=True).strip()
        print(f"Source HEAD: {base}")
        for install in [("install",), ("--dir", "apps/docs/visual", "--ignore-workspace", "install")]:
            run(root, "pnpm", *install, "--frozen-lockfile", "--offline", capture_output=True)
        os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", str(Path.home() / ".cache/ms-playwright"))
        os.environ["XDG_CACHE_HOME"] = str(Path(temp) / "cache")
        if mode == "pixels":
            pixel_control(root, base)
            return
        if mode == "stay":
            stay_card_control(root, args.against or base, expect_diff=bool(args.against))
            return
        if mode == "expressive":
            expressive_control(root, base)
            return
        removed(root)
        run(root, "git", "commit", "--quiet", "-am", "test: plants the visual control")
        print("Comparison HEAD:", run(root, "git", "rev-parse", "HEAD", capture_output=True).strip())
        if mode.startswith("SIG"):
            interrupt(root, base, signal.Signals[mode], Path(temp) / "interrupt.log")
            return
        snapshot = None
        if mode == "isolation":
            run(root, "pnpm", "--filter", "@butshouldwe/argus", "--filter", "@butshouldwe/argus-base",
                "build", capture_output=True)
            snapshot = (checkout_snapshot(root), output_mtimes(root))
        result, report = compare(root, base)
        story = "visual-regression-choice-controls--snapshot-selection"
        hit = [row for row in report["rows"] if row["id"] == story]
        if (result.returncode != 1 or report["status"] != "diff" or not hit
                or not all(row["base"] and not row["head"] for row in hit)
                or f"{story} / core: removed" not in result.stderr):
            raise SystemExit(f"Expected the check to fail and name removed capture {story}")
        print(f"{story} / core: removed ({len(hit)} theme rows)")
        if snapshot is not None:
            assert_checkout_unchanged(root, *snapshot)


if __name__ == "__main__":
    main()
