"""Admit a prebuilt Storybook to the trusted Chromatic publisher."""
import hashlib
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlencode
from zipfile import ZIP_DEFLATED, ZIP_STORED, BadZipFile, ZipFile

PROJECTS = {
    ".github/workflows/chromatic-pr.yml": "docs",
    ".github/workflows/chromatic-argus-pr.yml": "argus",
}
MAX_BYTES = 512 * 1024 * 1024
MAX_METADATA_BYTES = 4096
SHA = re.compile(r"[0-9a-f]{40}")
SLUG = re.compile(r"[A-Za-z0-9-]+/[A-Za-z0-9_.-]+")


def positive_int(value):
    return type(value) is int and value > 0


def read_metadata(file):
    with file.open("rb") as stream:
        raw = stream.read(MAX_METADATA_BYTES + 1)
    if len(raw) > MAX_METADATA_BYTES:
        raise ValueError("oversized PR metadata")
    data = json.loads(raw)
    if not isinstance(data, dict) or data.keys() != {"number", "sha", "ref", "repo"}:
        raise ValueError("invalid PR metadata fields")
    if not positive_int(data["number"]):
        raise ValueError("invalid PR number")
    for key, pattern in (("sha", SHA), ("repo", SLUG)):
        if not isinstance(data[key], str) or not pattern.fullmatch(data[key]):
            raise ValueError(f"invalid metadata {key}")
    ref = data["ref"]
    if (not isinstance(ref, str) or not ref or ref != ref.strip() or len(ref) > 1024
            or any(ord(char) < 33 or ord(char) == 127 for char in ref)
            or subprocess.run(["git", "check-ref-format", f"refs/heads/{ref}"],
                              capture_output=True, timeout=5).returncode != 0):
        raise ValueError("invalid metadata branch")
    return data


def validate_pr(metadata, run, pr, repository):
    head = pr["head"]
    head_repo = head.get("repo") or {}
    run_repo = run.get("head_repository") or {}
    linked = run.get("pull_requests") or []
    if (pr["state"] != "open" or pr["draft"] is not False
            or pr["number"] != metadata["number"]
            or (linked and pr["number"] not in {item["number"] for item in linked})
            or pr["base"]["repo"]["id"] != repository["id"]
            or not positive_int(head_repo.get("id"))
            or head_repo["id"] != run_repo.get("id")
            or metadata["repo"] != head_repo.get("full_name")
            or metadata["repo"] != run_repo.get("full_name")
            or metadata["sha"] != head["sha"] or metadata["sha"] != run["head_sha"]
            or metadata["ref"] != head["ref"] or metadata["ref"] != run["head_branch"]):
        raise ValueError("PR is stale, draft, closed, or does not match the run")


def unpack_storybook(archive, target):
    # Validate the full directory before writing any bytes. Only regular files
    # and directories enter a fresh tree, outside the trusted checkout.
    with ZipFile(archive) as bundle:
        members = bundle.infolist()
        if len(members) > 10000 or sum(m.file_size for m in members) > MAX_BYTES:
            raise ValueError("artifact exceeds extraction limits")
        entries = {}
        for member in members:
            name = member.orig_filename
            directory = member.is_dir()
            parts = name.removesuffix("/").split("/")
            mode = stat.S_IFMT(member.external_attr >> 16)
            if (any(part in ("", ".", "..") for part in parts)
                    or any(ord(char) < 32 or ord(char) == 127 for char in name)
                    or "\\" in name or ":" in name or tuple(parts) in entries
                    or mode not in (0, stat.S_IFDIR if directory else stat.S_IFREG)
                    or member.compress_type not in (ZIP_STORED, ZIP_DEFLATED)
                    or member.flag_bits & 1
                    or (parts != ["pr.json"] and parts[0] != "storybook")
                    or (parts == ["pr.json"] and member.file_size > MAX_METADATA_BYTES)):
                raise ValueError("invalid archive member")
            entries[tuple(parts)] = directory
        required = [("pr.json",), ("storybook", "index.json"),
                    ("storybook", "iframe.html")]
        if any(entries.get(path) is not False for path in required):
            raise ValueError("missing artifact metadata or Storybook entry point")
        if any(not entries.get(parts[:i], True)
               for parts in entries for i in range(1, len(parts))):
            raise ValueError("archive member conflicts with a parent file")
        target.mkdir(mode=0o700)
        for member in members:
            path = target / member.filename
            if member.is_dir():
                path.mkdir(parents=True, exist_ok=True)
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                with bundle.open(member) as source, path.open("xb") as out:
                    shutil.copyfileobj(source, out)


def api(path):
    return json.loads(subprocess.check_output(["gh", "api", "--method", "GET", path],
                                              timeout=120))


def use_pr_ancestry(number, sha):
    # Chromatic walks HEAD despite the explicit chromaticSha input. Fetch
    # objects only: neither the worktree nor its trusted index is replaced.
    def git(*args):
        return subprocess.run(["git", "-c", "core.hooksPath=/dev/null", *args],
                              check=True, capture_output=True, text=True,
                              timeout=120).stdout.strip()

    git("fetch", "--no-tags", "--no-recurse-submodules", "--refmap=", "origin",
        f"refs/pull/{number}/head")
    if git("rev-parse", "--verify", "FETCH_HEAD^{commit}") != sha:
        raise ValueError("PR ref moved after API validation")
    git("update-ref", "--no-deref", "HEAD", sha)


def prepare():
    event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
    run, repository = event["workflow_run"], event["repository"]
    if (os.environ["GITHUB_EVENT_NAME"] != "workflow_run"
            or event["action"] != "completed" or run["event"] != "pull_request"
            or run["conclusion"] != "success" or run["path"] not in PROJECTS
            or run["repository"]["id"] != repository["id"]
            or not all(positive_int(run[field]) for field in ("id", "run_attempt"))):
        raise ValueError("unexpected triggering workflow run")
    project = PROJECTS[run["path"]]
    base = f"repos/{os.environ['GITHUB_REPOSITORY']}"
    name = f"chromatic-{project}-{run['run_attempt']}"
    listing = api(f"{base}/actions/runs/{run['id']}/artifacts?name={name}")
    if listing == {"total_count": 0, "artifacts": []}:
        print("No artifact for this attempt; nothing to publish.")
        return
    if listing["total_count"] != 1 or len(listing["artifacts"]) != 1:
        raise ValueError("expected a single run-scoped Chromatic artifact")
    artifact = listing["artifacts"][0]
    if (artifact["name"] != name or artifact["expired"] is not False
            or not positive_int(artifact["id"])
            or not 0 < artifact["size_in_bytes"] <= MAX_BYTES):
        raise ValueError("invalid run artifact")
    root = Path(tempfile.mkdtemp(prefix="chromatic-pr-", dir=os.environ["RUNNER_TEMP"]))
    archive = root / "artifact.zip"
    with archive.open("xb") as out:
        subprocess.run(["gh", "api", "--method", "GET",
                        f"{base}/actions/artifacts/{artifact['id']}/zip"],
                       check=True, timeout=120, stdout=out)
    with archive.open("rb") as source:
        digest = hashlib.file_digest(source, "sha256").hexdigest()
        if (archive.stat().st_size != artifact["size_in_bytes"]
                or artifact["digest"] != f"sha256:{digest}"):
            raise ValueError("artifact size or digest mismatch")
    unpack_storybook(archive, root / "artifact")
    archive.unlink()
    metadata = read_metadata(root / "artifact/pr.json")
    pr = api(f"{base}/pulls/{metadata['number']}")
    validate_pr(metadata, run, pr, repository)
    # GitHub's empty fork association does not disambiguate two open PRs
    # from the same head. In that case decline to publish to either one.
    if not run.get("pull_requests"):
        owner = metadata["repo"].split("/")[0]
        query = urlencode({"state": "open", "head": f"{owner}:{metadata['ref']}"})
        matches = api(f"{base}/pulls?{query}")
        if len(matches) != 1 or matches[0]["number"] != metadata["number"]:
            raise ValueError("unlinked run does not resolve to exactly one open PR")
    use_pr_ancestry(metadata["number"], metadata["sha"])
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        output.write(f"project={project}\npath={root / 'artifact/storybook'}\n")
        for key in ("sha", "ref", "repo"):
            output.write(f"{key}={metadata[key]}\n")


def summarize():
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as output:
        output.write("### Chromatic\n")
        for label, key in (("Build", "BUILD_URL"), ("Storybook", "PREVIEW"),
                           ("Visual changes", "CHANGES"), ("Errors", "ERRORS")):
            output.write(f"- {label}: {os.environ.get(key, '')}\n")


if __name__ == "__main__":
    try:
        if sys.argv[1:] == ["summary"]:
            summarize()
        else:
            prepare()
    except (ValueError, OSError, KeyError, TypeError,
            subprocess.SubprocessError, BadZipFile):
        # Do not render untrusted ZIP member names or PR strings in Actions logs.
        raise SystemExit("Chromatic artifact or PR validation failed.") from None
