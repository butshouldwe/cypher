"""Scan new commits and pull request text for material that must not be published.

Usage:
  python scripts/privacy_scan.py --rev BASE..HEAD   scan each commit in the range
  python scripts/privacy_scan.py --thread NUMBER    scan an issue or pull request's text

Commit mode reads each commit's message, file names and added lines. A merge commit is read
against each of its parents. Blobs are read directly, so Git attributes hide nothing. Binary
blobs (a NUL byte in the first 8000 bytes, Git's own test) are skipped and listed.

Thread mode reads the title and body of issue or pull request NUMBER, its comments, its
reviews and its review comments, through the GitHub API. It needs GITHUB_REPOSITORY and
GITHUB_TOKEN.

On a hit it prints the pattern name and the place, never the matched text, and exits 1.
Exit 2 means the scan could not run.

Set PRIVACY_PATTERNS_FILE to a file of extra regular expressions, one per line, matched
without regard to case. Their hits print as "private-pattern"; nothing from the file is
printed.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from collections.abc import Iterator
from dataclasses import dataclass
from pathlib import Path

PATTERNS_ENV = "PRIVACY_PATTERNS_FILE"
PRIVATE = "private-pattern"
BINARY_PROBE = 8000

PATTERNS: dict[str, re.Pattern[str]] = {
    "secret-manager-reference": re.compile(r"\b(?:op|bws|vault|sm)://[\w.-]+/[\w./-]+"),
    "credential-assignment": re.compile(
        r"(?i)(?:api[_-]?key|secret|token|passw(?:or)?d)\w*['\"]?\s*[:=]\s*['\"][^'\"\s]{8,}['\"]"
        r"|(?-i:\b[A-Z0-9_]*(?:API_KEY|SECRET|TOKEN|PASSWORD)[A-Z0-9_]*=[^\s$'\"]{8,})"
    ),
    "api-key-literal": re.compile(
        r"\b(?:sk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}"
        r"|github_pat_[A-Za-z0-9_]{30,}|xox[abprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})\b"
    ),
    "private-network-hostname": re.compile(
        r"(?i)\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:internal|lan|corp|intranet|localdomain"
        r"|home\.arpa|ts\.net)(?![\w.-])"
    ),
    "private-network-address": re.compile(
        r"\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))"
        r"\.\d{1,3}\.\d{1,3}\b"
    ),
    "absolute-home-path": re.compile(
        r"(?<![\w.~-])(?:/home|/Users|/root)/[\w.-]+|\b[A-Za-z]:\\Users\\"
    ),
    "absolute-service-path": re.compile(r"(?<![\w.~-])/(?:srv|opt|mnt|var/lib|var/www)/[\w.-]+"),
    "private-key-header": re.compile(r"-{5}BEGIN [A-Z\d ]*PRIVATE KEY(?: BLOCK)?-{5}"),
}

_HUNK = re.compile(rb"^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@")
_PRINTABLE_PATH = re.compile(r"[ -~]+")
_GITLINK = b"160000"


class PatternListError(Exception):
    """The private pattern list cannot be used. The message never quotes the list."""


@dataclass(frozen=True)
class Hit:
    pattern: str
    place: str


def load_private_patterns(environ: dict[str, str]) -> list[re.Pattern[str]]:
    path = environ.get(PATTERNS_ENV, "")
    if not path:
        return []
    try:
        text = Path(path).read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError) as exc:
        raise PatternListError("the private pattern list cannot be read") from exc
    patterns = []
    for number, line in enumerate(text.split("\n"), start=1):
        if not line.strip():
            continue
        try:
            patterns.append(re.compile(line.strip(), re.IGNORECASE))
        except re.error as exc:
            raise PatternListError(
                f"line {number} of the private pattern list is not a valid regular expression"
            ) from exc
    return patterns


def matching_patterns(text: str, private: list[re.Pattern[str]] | None = None) -> list[str]:
    names = [name for name, pattern in PATTERNS.items() if pattern.search(text)]
    if any(pattern.search(text) for pattern in private or ()):
        names.append(PRIVATE)
    return names


def text_hits(text: str, place: str, private: list[re.Pattern[str]]) -> list[Hit]:
    return [
        Hit(name, f"{place} line={number}")
        for number, line in enumerate(text.split("\n"), start=1)
        for name in matching_patterns(line, private)
    ]


# Commit mode


def git(repo: str, *args: str) -> bytes:
    return subprocess.run(["git", "-C", repo, *args], check=True, capture_output=True).stdout


def commits_with_parents(repo: str, rev: str) -> list[tuple[str, list[str]]]:
    lines = git(repo, "rev-list", "--parents", rev).decode("ascii").split("\n")
    return [(fields[0], fields[1:]) for fields in (line.split() for line in lines) if fields]


def commit_message(repo: str, commit: str) -> str:
    return git(repo, "log", "-1", "--format=%B", "--no-color", commit).decode("utf-8", "replace")


def changed_blobs(repo: str, commit: str, parent: str | None) -> Iterator[tuple[bytes, str, str]]:
    """Yield (path, old blob, new blob) for each file the commit adds or changes."""
    base = [parent, commit] if parent else ["--root", commit]
    out = git(repo, "diff-tree", "-r", "-z", "--raw", "--no-abbrev", "--no-renames",
              "--no-commit-id", *base)
    fields = out.split(b"\x00")
    for meta, path in zip(fields[0::2], fields[1::2], strict=False):
        _, new_mode, old, new, status = meta[1:].split(b" ")
        if status != b"D" and new_mode != _GITLINK:
            yield path, old.decode("ascii"), new.decode("ascii")


def is_binary(repo: str, blob: str) -> bool:
    return b"\x00" in git(repo, "cat-file", "blob", blob)[:BINARY_PROBE]


def added_lines(repo: str, old: str, new: str) -> Iterator[tuple[int, str]]:
    """Yield (line number, text) for each line the new blob adds over the old one."""
    if set(old) == {"0"}:
        content = git(repo, "cat-file", "blob", new)
        lines = content.split(b"\n")
        if content.endswith(b"\n"):
            lines.pop()
        for number, raw in enumerate(lines, start=1):
            yield number, raw.decode("utf-8", "replace")
        return
    patch = git(repo, "diff", "--no-color", "--no-ext-diff", "--no-textconv", "--text",
                "--unified=0", old, new)
    line_no, in_hunk = 0, False
    for raw in patch.split(b"\n"):
        if raw.startswith(b"@@") and (m := _HUNK.match(raw)):
            line_no, in_hunk = int(m.group(1)), True
        elif in_hunk and raw.startswith(b"+"):
            yield line_no, raw[1:].decode("utf-8", "replace")
            line_no += 1


def scan_commit(repo: str, commit: str, parents: list[str],
                private: list[re.Pattern[str]], skipped: list[str]) -> list[Hit]:
    hits = text_hits(commit_message(repo, commit), f"commit={commit} message", private)
    changes = [change for parent in parents or [None]
               for change in changed_blobs(repo, commit, parent)]
    paths = sorted({path for path, _, _ in changes})
    for path, old, new in changes:
        shown = path.decode("utf-8", "replace")
        in_name = matching_patterns(shown, private)
        place = f"commit={commit} path={shown}"
        if in_name or not _PRINTABLE_PATH.fullmatch(shown):
            place = f"commit={commit} file-index={paths.index(path)}"
        hits += [Hit(name, f"{place} name") for name in in_name]
        if is_binary(repo, new):
            skipped.append(place)
            continue
        hits += [
            Hit(name, f"{place} line={number}")
            for number, text in added_lines(repo, old, new)
            for name in matching_patterns(text, private)
        ]
    return list(dict.fromkeys(hits))


def scan_commits(repo: str, rev: str, private: list[re.Pattern[str]]) -> tuple[int, list[Hit]]:
    commits = commits_with_parents(repo, rev)
    skipped: list[str] = []
    hits = [hit for commit, parents in commits
            for hit in scan_commit(repo, commit, parents, private, skipped)]
    for commit, _ in commits:
        print(f"scanned commit={commit}")
    for place in skipped:
        print(f"skipped binary {place}")
    return len(commits), hits


# Thread mode


def github_pages(url: str, token: str) -> Iterator[dict]:
    while url:
        request = urllib.request.Request(url, headers={
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {token}",
            "X-GitHub-Api-Version": "2022-11-28",
        })
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.load(response)
            links = response.headers.get("Link", "")
        yield from data if isinstance(data, list) else [data]
        url = next((part.split(";")[0].strip(" <>") for part in links.split(",")
                    if 'rel="next"' in part), "")


def thread_texts(repo: str, number: int, token: str) -> Iterator[tuple[str, str]]:
    """Yield (place, text) for every piece of text on issue or pull request NUMBER."""
    api = f"https://api.github.com/repos/{repo}"
    issue = next(github_pages(f"{api}/issues/{number}", token))
    yield f"thread={number} title", issue.get("title") or ""
    yield f"thread={number} body", issue.get("body") or ""
    for comment in github_pages(f"{api}/issues/{number}/comments?per_page=100", token):
        yield f"thread={number} comment={comment['id']}", comment.get("body") or ""
    if "pull_request" not in issue:
        return
    for review in github_pages(f"{api}/pulls/{number}/reviews?per_page=100", token):
        yield f"thread={number} review={review['id']}", review.get("body") or ""
    for comment in github_pages(f"{api}/pulls/{number}/comments?per_page=100", token):
        yield f"thread={number} review-comment={comment['id']}", comment.get("body") or ""


def scan_thread(number: int, private: list[re.Pattern[str]],
                environ: dict[str, str]) -> tuple[int, list[Hit]]:
    repo, token = environ.get("GITHUB_REPOSITORY", ""), environ.get("GITHUB_TOKEN", "")
    if not repo or not token:
        raise PatternListError("thread mode needs GITHUB_REPOSITORY and GITHUB_TOKEN")
    pieces = list(thread_texts(repo, number, token))
    for place, _ in pieces:
        print(f"scanned {place}")
    return len(pieces), [hit for place, text in pieces for hit in text_hits(text, place, private)]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").splitlines()[0])
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--rev", help="scan every commit in REV, for example BASE..HEAD")
    mode.add_argument("--thread", type=int, help="scan the text of issue or pull request N")
    parser.add_argument("--repo", default=".", help="repository for --rev (default: .)")
    args = parser.parse_args(argv)
    environ = dict(os.environ)
    try:
        private = load_private_patterns(environ)
        if args.rev:
            count, hits = scan_commits(args.repo, args.rev, private)
            unit = "commit(s)"
        else:
            count, hits = scan_thread(args.thread, private, environ)
            unit = "text piece(s)"
    except PatternListError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    except subprocess.CalledProcessError as exc:
        print(f"error: git failed with exit {exc.returncode}", file=sys.stderr)
        return 2
    except (urllib.error.URLError, OSError, ValueError) as exc:
        print(f"error: GitHub API read failed ({type(exc).__name__})", file=sys.stderr)
        return 2
    if not private:
        print("note: no private pattern list; private names were not checked")
    for hit in hits:
        print(f"HIT {hit.pattern} {hit.place}")
    if hits:
        print(f"FAIL: {len(hits)} hit(s) across {count} {unit} scanned")
        return 1
    print(f"clean: {count} {unit} scanned, 0 hits")
    return 0


if __name__ == "__main__":
    sys.exit(main())
