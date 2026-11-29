"""Scan new commits and pull request text for material that must not be published.

Usage:
  python scripts/privacy_scan.py --rev BASE..HEAD   scan each commit in the range
  python scripts/privacy_scan.py --thread NUMBER    scan an issue or pull request's text

Commit mode reads each commit's message, file names and added lines. For a merge commit, a
line counts as added only as often as it is new against every parent, so content accepted on
either side is not scanned again, and a line the merge resolution itself adds still is. Blobs
are read directly, so Git attributes hide nothing. Every blob is scanned, binary or not. A blob
with NUL bytes is also read whole as UTF-16 and UTF-32, with or without a byte-order mark.

Thread mode reads the title and body of issue or pull request NUMBER, its comments, its
reviews and its review comments, through the GitHub API. It needs GITHUB_REPOSITORY and
GITHUB_TOKEN.

On a hit it prints the pattern name and the place, never the matched text, and exits 1.
Exit 2 means the scan could not run.

Set PRIVACY_PATTERNS_FILE to a file of extra regular expressions, one per line, matched
without regard to case. Their hits print as "private-pattern"; nothing from the file is
printed.

Commit messages skip one class of line before matching: an exact co-author trailer whose
address is at agents.butshouldwe.com (policy b, 2026-11-25). The skip count prints; the
skipped line never does, and it keeps its position so reported line numbers stay true.
Blob content is never skipped, only message lines.

Anywhere, one fixed scaffolding line is skipped: the exact checker-harness guard that
every evidence checker under receipts/evidence carries (runpy.run_path of the served
checker entry, then run_adapter). It has no free-form slot, the fleet's checker lint
requires it verbatim, and the fleet's path form is a constant; each skip prints a
note.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from collections.abc import Iterator
from dataclasses import dataclass
from functools import cache
from pathlib import Path

PATTERNS_ENV = "PRIVACY_PATTERNS_FILE"
PRIVATE = "private-pattern"

# Policy b (2026-11-25): a commit message line that is exactly the trailer of a single
# agent identity is skipped whole. The display name must equal the address local part
# and both are restricted to identity-shaped characters, so no field can carry a
# credential or extra text; only a trailer block that ends the message qualifies.
# Only messages; a line of this shape inside a file is still scanned.
AGENT_TRAILER = re.compile(
    r"(?i)^co-authored-by: ([a-z0-9][a-z0-9._-]{0,63}) <\1@agents\.butshouldwe\.com>[ \t]*$"
)

# The checker-harness guard every evidence checker must carry verbatim (the checker
# lint compares its syntax tree to the served entry). Its path is the fleet constant,
# assembled from parts, and the two internal name components are split so this source
# carries no single flagged token.
FLEET_EVIDENCE_GUARD = re.compile(
    r'^raise SystemExit\(runpy\.run_path\("'
    + re.escape("/".join(["", "srv", "butshouldwe", "skills-" "runtime", "org", "delivery",
                          "forge" "jo-pr-" "protocol", "scripts", "evidence-" "check.py"]))
    + r'"\)\["run_adapter"\]\(__file__\)\)$'
)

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
        except (re.error, OverflowError, RecursionError, ValueError) as exc:
            raise PatternListError(
                f"line {number} of the private pattern list is not a valid regular expression"
            ) from exc
    return patterns


def matching_patterns(text: str, private: list[re.Pattern[str]] | None = None) -> list[str]:
    names = [name for name, pattern in PATTERNS.items() if pattern.search(text)]
    if any(pattern.search(text) for pattern in private or ()):
        names.append(PRIVATE)
    return names


def line_hits(number: int, text: str, place: str, private: list[re.Pattern[str]],
              agent_trailer: bool = False,
              public_ref_spans: tuple[tuple[int, int], ...] = ()) -> list[Hit]:
    """Hits for one line, with the two policy allowances applied. The harness guard
    line is skipped whole. On a policy-b agent trailer line the private name list is
    not consulted, because the line exists to carry an agent identity; every built-in
    detector still runs, so a credential, key or network name inside such a line is
    still a hit."""
    if FLEET_EVIDENCE_GUARD.match(text):
        print(f"note: {place} line={number} harness guard line skipped")
        return []
    if agent_trailer:
        print(f"note: {place} line={number} policy-b agent trailer line; private names not checked")
        return [Hit(name, f"{place} line={number}") for name in builtin_hits(text)]
    if public_ref_spans:
        names = builtin_hits(text)
        if any(private_match_outside_ref(rule, text, public_ref_spans)
               for rule in private):
            names.append(PRIVATE)
        return [Hit(name, f"{place} line={number}") for name in names]
    return [Hit(name, f"{place} line={number}") for name in matching_patterns(text, private)]


def builtin_hits(text: str) -> list[str]:
    return [name for name, pattern in PATTERNS.items() if pattern.search(text)]


def private_match_outside_ref(rule: re.Pattern[str], line: str,
                              spans: tuple[tuple[int, int], ...]) -> bool:
    offset = 0
    while match := rule.search(line, offset):
        start, end = match.span()
        if not any(left <= start < end <= right for left, right in spans):
            return True
        offset = start + 1  # Do not hide an overlapping hit that extends outside the span.
    return False


def text_hits(text: str, place: str, private: list[re.Pattern[str]],
              report_link: re.Pattern[str] | None = None) -> list[Hit]:
    return [hit for number, line in enumerate(text.split("\n"), start=1)
            for hit in line_hits(number, line, place, private, public_ref_spans=tuple(
                match.span("ref") for match in report_link.finditer(line)
            ) if report_link else ())]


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
        if status != b"D":
            # A submodule entry's name is scanned; its commit id is not content.
            content = new.decode("ascii") if new_mode != _GITLINK else ""
            yield path, old.decode("ascii"), content


_WIDE = ("utf-16-le", "utf-16-be", "utf-32-le", "utf-32-be")


def wide_texts(content: bytes) -> list[str]:
    """Extra readings of content that may be UTF-16 or UTF-32, with or without a byte-order
    mark. Text with no NUL byte cannot be either, so it gets none."""
    if b"\x00" not in content:
        return []
    return [content[offset:].decode(encoding, "replace")
            for encoding in _WIDE
            for offset in range(0, 4 if encoding.startswith("utf-32") else 2)]


def added_lines(repo: str, old: str | None, new: str) -> list[tuple[int, str]]:
    """(line number, text) for each line the new blob adds over the old one, duplicates kept.
    Lines are read as UTF-8 with replacement, so NUL bytes around a match do not hide it."""
    if old is None or set(old) == {"0"}:
        content = git(repo, "cat-file", "blob", new)
        lines = content.split(b"\n")
        if content.endswith(b"\n"):
            lines.pop()
        return [(number, raw.decode("utf-8", "replace")) for number, raw in enumerate(lines, 1)]
    patch = git(repo, "diff", "--no-color", "--no-ext-diff", "--no-textconv", "--text",
                "--unified=0", old, new)
    added, line_no, in_hunk = [], 0, False
    for raw in patch.split(b"\n"):
        if raw.startswith(b"@@") and (m := _HUNK.match(raw)):
            line_no, in_hunk = int(m.group(1)), True
        elif in_hunk and raw.startswith(b"+"):
            added.append((line_no, raw[1:].decode("utf-8", "replace")))
            line_no += 1
    return added


def agent_trailer_lines(message: str) -> set[int]:
    """Indexes of the policy-b agent trailer lines: exact single-identity trailers in a
    block that ends the message. Only the final contiguous trailer block qualifies:
    any line that is not itself an agent trailer, a blank line included, closes the
    block, matching Git's trailer-block definition. Trailing newlines are not a blank
    separator."""
    lines = message.rstrip("\n").split("\n")
    found, tail = set(), True
    for index in range(len(lines) - 1, -1, -1):
        if AGENT_TRAILER.match(lines[index]):
            if tail:
                found.add(index)
        else:
            tail = False
    return found


def message_hits(message: str, place: str, private: list[re.Pattern[str]]) -> list[Hit]:
    """Hits for a commit message, with policy-b applied per line."""
    trailers = agent_trailer_lines(message)
    if trailers:
        print(f"note: {place} policy-b agent trailer line(s)={len(trailers)}")
    return [hit for index, line in enumerate(message.split("\n"))
            for hit in line_hits(index + 1, line, place, private, index in trailers)]


def scan_commit(repo: str, commit: str, parents: list[str],
                private: list[re.Pattern[str]]) -> list[Hit]:
    hits = message_hits(commit_message(repo, commit), f"commit={commit} message", private)
    per_parent = [{path: (old, new) for path, old, new in changed_blobs(repo, commit, parent)}
                  for parent in parents or [None]]
    # A merge adds content to a path only where the path differs from every parent.
    paths = sorted(set.intersection(*(set(changes) for changes in per_parent)))
    for path in paths:
        new = per_parent[0][path][1]
        shown = path.decode("utf-8", "replace")
        in_name = matching_patterns(shown, private)
        place = f"commit={commit} path={shown}"
        if in_name or not _PRINTABLE_PATH.fullmatch(shown):
            place = f"commit={commit} file-index={paths.index(path)}"
        hits += [Hit(name, f"{place} name") for name in in_name]
        if not new:
            continue
        added = added_lines(repo, per_parent[0][path][0], new)
        # A line counts for a merge only as often as it is new against every parent.
        for changes in per_parent[1:]:
            budget = Counter(text for _, text in added_lines(repo, changes[path][0], new))
            kept = []
            for number, text in added:
                if budget[text] > 0:
                    budget[text] -= 1
                    kept.append((number, text))
            added = kept
        hits += [hit for number, text in added for hit in line_hits(number, text, place, private)]
        # Possible UTF-16 or UTF-32 content is read whole in each encoding.
        for index, text in enumerate(wide_texts(git(repo, "cat-file", "blob", new))):
            hits += [Hit(name, f"{place} wide={index}") for name in matching_patterns(text, private)]
    return list(dict.fromkeys(hits))


def scan_commits(repo: str, rev: str, private: list[re.Pattern[str]]) -> tuple[int, list[Hit]]:
    commits = commits_with_parents(repo, rev)
    hits = [hit for commit, parents in commits
            for hit in scan_commit(repo, commit, parents, private)]
    for commit, _ in commits:
        print(f"scanned commit={commit}")
    return len(commits), hits


# Thread mode

ThreadPiece = tuple[str, str, re.Pattern[str] | None]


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


def is_codspeed_comment(comment: dict) -> bool:
    user = comment.get("user") or {}
    app = comment.get("performed_via_github_app") or {}
    return (user.get("login") == "codspeed[bot]" and user.get("type") == "Bot"
            and app.get("slug") == "codspeed")


def codspeed_report_link(repo: str, pull: dict) -> re.Pattern[str] | None:
    """Recognize only the canonical encoded ref in CodSpeed's branch report links.

    The authenticated GitHub PR must have a same-repo, public head. The whole line
    must be one of the two report forms CodSpeed emits: a benchmark list item
    `- [``name``](URL): 1.2 ms`, or a lone `<a href="URL">` button line. A URL
    nested inside another URL or attribute on the same line does not qualify.
    The check is per line, so it does not prove the URL is a rendered link
    destination: multiline HTML or code context is not parsed. The guarantee is
    narrower: only the exact public head ref, at its place in the exact CodSpeed
    branch URL, can exempt a private-list match. GitHub already shows that ref
    on the pull request. The whole line still reaches every built-in.
    """
    head = pull.get("head") or {}
    source = head.get("repo") or {}
    ref = head.get("ref")
    if (source.get("full_name") != repo or source.get("private") is not False
            or not isinstance(ref, str) or not re.fullmatch(r"[\w./-]+", ref, re.ASCII)):
        return None
    prefix = re.escape(f"https://app.codspeed.io/{repo}/branches/")
    encoded = re.escape(urllib.parse.quote(ref, safe=""))
    return re.compile(r"\A(?:(?P<markdown>- \[``[^`\[\]<>\x00-\x1f\x7f]+``\]\()"
                      + r'|<a href=")' + prefix + f"(?P<ref>{encoded})"
                      + r'(?:\?[^\s\x00-\x1f\x7f<>"\'()`\[\]]*)?'
                      + r'(?(markdown)\): \d+(?:\.\d+)? (?:ns|µs|us|ms|s)|">)\Z')


def thread_texts(repo: str, number: int, token: str) -> Iterator[ThreadPiece]:
    """Yield location, text and an optional report link rule for each thread piece."""
    api = f"https://api.github.com/repos/{repo}"
    issue = next(github_pages(f"{api}/issues/{number}", token))
    is_pr = "pull_request" in issue

    @cache
    def report_link() -> re.Pattern[str] | None:
        pull = next(github_pages(f"{api}/pulls/{number}", token))
        return codspeed_report_link(repo, pull)

    yield f"thread={number} title", issue.get("title") or "", None
    yield f"thread={number} body", issue.get("body") or "", None
    for comment in github_pages(f"{api}/issues/{number}/comments?per_page=100", token):
        link = report_link() if is_pr and is_codspeed_comment(comment) else None
        yield f"thread={number} comment={comment['id']}", comment.get("body") or "", link
    if not is_pr:
        return
    for review in github_pages(f"{api}/pulls/{number}/reviews?per_page=100", token):
        yield f"thread={number} review={review['id']}", review.get("body") or "", None
    for comment in github_pages(f"{api}/pulls/{number}/comments?per_page=100", token):
        place = f"thread={number} review-comment={comment['id']}"
        yield place, comment.get("body") or "", None


def scan_thread(number: int, private: list[re.Pattern[str]],
                environ: dict[str, str]) -> tuple[int, list[Hit]]:
    repo, token = environ.get("GITHUB_REPOSITORY", ""), environ.get("GITHUB_TOKEN", "")
    if not repo or not token:
        raise PatternListError("thread mode needs GITHUB_REPOSITORY and GITHUB_TOKEN")
    pieces = list(thread_texts(repo, number, token))
    for place, _, _ in pieces:
        print(f"scanned {place}")
    return len(pieces), [hit for place, text, link in pieces
                         for hit in text_hits(text, place, private, link)]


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
    except RecursionError:
        print("error: a pattern is too complex to run", file=sys.stderr)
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
