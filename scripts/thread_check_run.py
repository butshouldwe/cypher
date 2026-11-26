"""Post the `Privacy text (thread)` check on a pull request's head.

The helper is self-contained: it scans the thread text with the trusted scanner
beside it, scans every open pull request that shares the head, and posts a verdict
only when a re-read of the aggregate membership, every head and every text comes
back unchanged. The workflow marks the head's check `in_progress` before this helper
runs, so no earlier success stands while validation works. A thread that is not a
pull request is scanned and reported with no check, because a check-run needs a
commit.

Usage:
  python3 -B scripts/thread_check_run.py --thread NUMBER

Exit codes: 0 = verdict posted (or a non-pull-request thread scanned clean);
1 = a hit was found (posted for a pull request, reported for an issue);
2 = the result could not be produced or posted.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.request

API = "https://api.github.com"
CHECK_NAME = "Privacy text (thread)"

CLEAN_SUMMARY = "All pull request title, body, comment, review and review-comment text is clean."
SHARED_CLEAN = " {count} pull requests share this head and all are clean."
HIT_SUMMARY = ("A scan hit is present in the pull request thread; see the workflow log. "
               "Edit or remove the text, then the check updates on the next event.")
CANNOT_VERIFY = "The scan could not run; see the workflow log. This check fails closed."
MOVED = ("The head or the thread text changed while scanning; the check stays "
         "in_progress for the next event to settle.")

READ_RETRIES, POST_RETRIES, RETRY_DELAY = 3, 3, 5

HERE = __file__.rsplit("/", 1)[0] if "/" in __file__ else "."
if HERE not in sys.path:
    sys.path.insert(0, HERE)
try:
    import privacy_scan as scan  # the trusted sibling scanner, same sparse checkout
except ImportError:  # pragma: no cover - the workflow checks out both files together
    print("error: privacy_scan.py is not beside this helper", file=sys.stderr)
    raise SystemExit(2)


def api(url: str, token: str, data: bytes | None = None) -> dict:
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {token}",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if data is not None:
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(url, data=data, method="POST" if data else "GET",
                                     headers=headers)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def get(url: str, token: str) -> dict:
    """GET one JSON document, with retries for transient failures."""
    last: Exception | None = None
    for _ in range(READ_RETRIES):
        try:
            return api(url, token)
        except urllib.error.HTTPError as exc:
            if exc.code == 404:
                raise
            last = exc
        except (urllib.error.URLError, OSError, ValueError) as exc:
            last = exc
        time.sleep(RETRY_DELAY)
    raise last if last is not None else RuntimeError("read failed")


def post(repo: str, token: str, head: str, conclusion: str, summary: str) -> bool:
    """POST the completed check-run, with retries. False when it never landed."""
    payload = json.dumps({
        "name": CHECK_NAME,
        "head_sha": head,
        "status": "completed",
        "conclusion": conclusion,
        "output": {"title": f"{CHECK_NAME}: {conclusion}", "summary": summary},
    }).encode()
    for _ in range(POST_RETRIES):
        try:
            api(f"{API}/repos/{repo}/check-runs", token, data=payload)
            return True
        except (urllib.error.HTTPError, urllib.error.URLError, OSError, ValueError) as exc:
            print(f"note: posting the check failed ({type(exc).__name__}); retrying", file=sys.stderr)
            time.sleep(RETRY_DELAY)
    return False


def guarded_post(repo: str, token: str, head: str, conclusion: str, summary: str,
                 guard) -> str:
    """POST the verdict, re-validating the scanned state before every attempt, so a
    retry can never publish a verdict that a newer event has already overtaken. The
    guard returns True to allow the post, False when the state moved (a newer event
    owns the verdict), and None when the state cannot be read. Returns posted, moved
    or failed."""
    payload = json.dumps({
        "name": CHECK_NAME,
        "head_sha": head,
        "status": "completed",
        "conclusion": conclusion,
        "output": {"title": f"{CHECK_NAME}: {conclusion}", "summary": summary},
    }).encode()
    for _ in range(POST_RETRIES):
        state = guard()
        if state is False:
            return "moved"
        if state is None:
            return "failed"
        try:
            api(f"{API}/repos/{repo}/check-runs", token, data=payload)
            return "posted"
        except (urllib.error.HTTPError, urllib.error.URLError, OSError, ValueError) as exc:
            print(f"note: posting the check failed ({type(exc).__name__}); retrying", file=sys.stderr)
            time.sleep(RETRY_DELAY)
    return "failed"


def summarize(hits: list, number_count: int) -> tuple[str, str, int]:
    """The verdict for a finished scan: conclusion, summary and exit code."""
    if hits:
        return "failure", HIT_SUMMARY, 1
    summary = CLEAN_SUMMARY
    if number_count > 1:
        summary += SHARED_CLEAN.format(count=number_count)
    return "success", summary, 0


def fail_unrunnable(repo: str, token: str, head: str, reason: str) -> int:
    print(f"error: {reason}", file=sys.stderr)
    if post(repo, token, head, "failure", CANNOT_VERIFY):
        print(f"posted {CHECK_NAME} conclusion=failure (could not verify) head={head[:9]}")
    return 2


def fingerprints(pieces: list[tuple[str, str]]) -> str:
    digest = hashlib.sha256()
    for place, text in pieces:
        digest.update(place.encode("utf-8", "replace"))
        digest.update(b"\x00")
        digest.update(text.encode("utf-8", "replace"))
        digest.update(b"\x01")
    return digest.hexdigest()


def head_pulls(repo: str, token: str, head: str) -> list[int]:
    """Numbers of the open pull requests in this repository whose head is HEAD. Lists
    the open pull requests and filters their head SHAs, because the commit-association
    endpoint can omit an open pull request whose commit is already on the default
    branch."""
    numbers = []
    for item in scan.github_pages(f"{API}/repos/{repo}/pulls?state=open&per_page=100", token):
        if ((item.get("head") or {}).get("sha") or "") == head:
            numbers.append(int(item.get("number") or 0))
    return sorted(number for number in numbers if number)


def scan_issue(repo: str, token: str, number: int, private: list) -> int:
    pieces = list(scan.thread_texts(repo, number, token))
    hits = [hit for place, text in pieces for hit in scan.text_hits(text, place, private)]
    for hit in hits:
        print(f"HIT {hit.pattern} {hit.place}")
    print(f"thread={number} is not a pull request; no check to post")
    return 1 if hits else 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").splitlines()[0])
    parser.add_argument("--thread", type=int, required=True,
                        help="issue or pull request number to scan")
    args = parser.parse_args(argv)

    repo = os.environ.get("GITHUB_REPOSITORY", "")
    token = os.environ.get("GITHUB_TOKEN", "")
    if not repo or not token:
        print("error: GITHUB_REPOSITORY and GITHUB_TOKEN are required", file=sys.stderr)
        return 2

    try:
        private = scan.load_private_patterns(dict(os.environ))
    except scan.PatternListError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    if not private:
        print("error: no private pattern list; the check fails closed without it",
              file=sys.stderr)
        try:
            pull = get(f"{API}/repos/{repo}/pulls/{args.thread}", token)
        except urllib.error.HTTPError:
            return 2
        except (urllib.error.URLError, OSError, ValueError):
            return 2
        head = ((pull.get("head") or {}).get("sha") or "")
        if head:
            return fail_unrunnable(repo, token, head, "the private pattern list is missing")
        return 2

    try:
        pull = get(f"{API}/repos/{repo}/pulls/{args.thread}", token)
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            try:
                return scan_issue(repo, token, args.thread, private)
            except (urllib.error.URLError, urllib.error.HTTPError, OSError, ValueError) as err:
                print(f"error: GitHub API read failed ({type(err).__name__})", file=sys.stderr)
                return 2
        print(f"error: GitHub API read failed ({exc.code})", file=sys.stderr)
        return 2
    except (urllib.error.URLError, OSError, ValueError) as exc:
        print(f"error: GitHub API read failed ({type(exc).__name__})", file=sys.stderr)
        return 2

    head = ((pull.get("head") or {}).get("sha") or "")
    if not head:
        print("error: the pull request has no head commit", file=sys.stderr)
        return 2

    try:
        numbers = sorted({args.thread} | set(head_pulls(repo, token, head)))
    except (urllib.error.URLError, urllib.error.HTTPError, OSError, ValueError) as exc:
        return fail_unrunnable(repo, token, head,
                               f"could not list the pull requests on this head ({type(exc).__name__})")

    pieces: dict[int, list[tuple[str, str]]] = {}
    for number in numbers:
        try:
            pieces[number] = list(scan.thread_texts(repo, number, token))
        except (urllib.error.URLError, urllib.error.HTTPError, OSError, ValueError) as exc:
            return fail_unrunnable(repo, token, head,
                                   f"read failed for pull request {number} ({type(exc).__name__})")

    hits = [hit for number in numbers for place, text in pieces[number]
            for hit in scan.text_hits(text, place, private)]
    for hit in hits:
        print(f"HIT {hit.pattern} {hit.place}")

    # The verdict binds to the state that was scanned: re-enumerate the aggregate, then
    # re-read each head and each text. This guard runs before the first post and before
    # every retry, so no attempt can publish a verdict a newer event has overtaken.
    def still_holds():
        """True while the scanned state is current; False when it moved; None when it
        cannot be read."""
        try:
            current = sorted({args.thread} | set(head_pulls(repo, token, head)))
            if current != numbers:
                return False
            for number in numbers:
                pull_now = get(f"{API}/repos/{repo}/pulls/{number}", token)
                if ((pull_now.get("head") or {}).get("sha") or "") != head:
                    return False
                if fingerprints(list(scan.thread_texts(repo, number, token))) != fingerprints(pieces[number]):
                    return False
            return True
        except (urllib.error.URLError, urllib.error.HTTPError, OSError, ValueError):
            return None

    conclusion, summary, rc = summarize(hits, len(numbers))
    outcome = guarded_post(repo, token, head, conclusion, summary, still_holds)
    if outcome == "moved":
        print(MOVED)
        return 0
    if outcome == "failed":
        print("error: the check could not be verified and posted; this run fails closed",
              file=sys.stderr)
        return 2
    print(f"posted {CHECK_NAME} conclusion={conclusion} head={head[:9]} "
          f"pull_requests={' '.join(str(number) for number in numbers)}")
    return rc


if __name__ == "__main__":
    sys.exit(main())
