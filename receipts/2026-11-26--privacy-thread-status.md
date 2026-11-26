---
slice: privacy-thread-status
pr: 15
repository: butshouldwe/cypher
created: 2026-11-26
files:
  - .github/workflows/privacy-text-publish.yml
  - .github/workflows/privacy-text.yml
  - .github/workflows/privacy.yml
  - receipts/2026-11-26--privacy-thread-status.md
  - receipts/evidence/privacy-thread-status/gates-shape.txt
  - receipts/evidence/privacy-thread-status/scanner-tests.txt
  - receipts/evidence/privacy-thread-status/thread-status.txt
  - scripts/test_privacy_gates.py
  - scripts/test_thread_status.py
  - scripts/thread_check_run.py
gate_config:
  - .github/workflows/privacy-text-publish.yml
  - .github/workflows/privacy-text.yml
  - .github/workflows/privacy.yml
depends_on: [receipts/2026-11-25--privacy-premerge-gates.md]
supersedes: []
probes:
  - name: thread-status
    run: python3 -B -m unittest scripts/test_thread_status.py
    transcript: receipts/evidence/privacy-thread-status/thread-status.txt
  - name: gates-shape
    run: python3 -B -m unittest scripts/test_privacy_gates.py
    transcript: receipts/evidence/privacy-thread-status/gates-shape.txt
  - name: scanner-tests
    run: python3 -B -m unittest scripts/test_privacy_scan.py
    transcript: receipts/evidence/privacy-thread-status/scanner-tests.txt
---

## Interpretation

On PR #12 at `540d2d2`, GitHub showed `Privacy text (thread)` as Expected
although the publisher reported success. The Checks API capture showed all six
custom runs for that context under the GitHub Actions app in cancelled suite
`123933906280` ([run 45807563384](https://github.com/butshouldwe/cypher/actions/runs/45807563384)).
The workflow that posted those runs had its own suite, `123933935847`
([run 45807574281](https://github.com/butshouldwe/cypher/actions/runs/45807574281)),
with only the workflow's job check. Empty pull request associations also
appeared on working checks, so that field does not explain the failure.

The cancelled-suite placement is observed. That GitHub's merge evaluator
ignores runs in a superseded suite is an inference, not a verified rule.

## Decision

Use the Commit Statuses API for `Privacy text (thread)` on the PR head so the
verdict is not a member of a check suite. Post pending before reading the text,
then publish a verdict only for a snapshot that still matches. Keep the scan
and shared-head aggregation. A native job check would tie the verdict to a
workflow run instead of letting separate thread events update one head context.

Only trusted event jobs and the default-branch review publisher run the helper
with write permissions and the private pattern list. Review events only signal
that publisher; it does not consume the triggering run's files or verdict.
The commit privacy workflow adds both regression suites to its scanner tests.

## Invariants

- A clean thread can pass; an edit on the same head can fail it and a later
  clean edit can restore success. A failed pending write or changed scan
  snapshot cannot produce success. The logs and status omit the matched text.
  probe: `python3 -B -m unittest scripts/test_thread_status.py`
- Trusted jobs check out default-branch code. The review signal does not check
  out code or receive write permissions or the pattern list.
  probe: `python3 -B -m unittest scripts/test_privacy_gates.py`

## Verification

- `thread-status.txt`: 6 tests pass against mocked HTTP, including missing or
  invalid pattern lists and a hit in another pull request on the same head.
- `gates-shape.txt`: 4 tests pass, including single-change drift cases for
  pending publication, review isolation, and trusted checkout refs.
- `scanner-tests.txt`: 26 scanner tests pass. All three transcripts are under
  `receipts/evidence/privacy-thread-status/`.

## Accepted risks

- Repository maintainers still need to prove how GitHub matches the status to
  the required source. Keep the requirement off outside the controlled test
  until both the clean and blocking outcomes are verified.
- A revision that disables its own review signal can prevent an immediate
  rescan on that event. The next trusted event scans the thread again. A status
  is not an attestation against other repository workflows with status write
  permission.
- If the pending write fails, the helper stops and reports failure but cannot
  replace an earlier status. A change after the last snapshot read can race the
  final write; the next trusted event must rescan.

## Confidence

The local tests establish status request order, verdicts, and workflow wiring.
They do not establish the live status source, event delivery, or whether the
ruleset accepts a successful status and blocks on failure.

## Reviewer Guidance

Check the pending write, snapshot recheck, and review publisher trust boundary.
After the fix reaches the default branch, a maintainer should temporarily
require the source-pinned context on `main` and use a fresh PR. Record Expected
then success; edit a comment with a harmless test match and confirm the same
head blocks. Remove the match, confirm success, and merge without bypass.
Remove the test requirement if either outcome fails. Do not switch to Any
source to make the test pass.
