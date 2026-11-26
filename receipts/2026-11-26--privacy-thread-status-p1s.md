---
slice: privacy-thread-status-p1s
pr: 0
repository: butshouldwe/cypher
created: 2026-11-26
files:
  - .github/workflows/privacy-text-publish.yml
  - .github/workflows/privacy-text.yml
  - receipts/2026-11-26--privacy-thread-status-p1s.md
  - receipts/evidence/privacy-thread-status-p1s/gates-shape.txt
  - receipts/evidence/privacy-thread-status-p1s/scanner-tests.txt
  - receipts/evidence/privacy-thread-status-p1s/thread-status.txt
  - scripts/test_privacy_gates.py
  - scripts/test_thread_status.py
  - scripts/thread_check_run.py
gate_config:
  - .github/workflows/privacy-text-publish.yml
  - .github/workflows/privacy-text.yml
depends_on: [receipts/2026-11-26--privacy-thread-status.md]
supersedes: []
probes:
  - name: thread-status
    run: python3 -B -m unittest scripts/test_thread_status.py
    transcript: receipts/evidence/privacy-thread-status-p1s/thread-status.txt
  - name: gates-shape
    run: python3 -B -m unittest scripts/test_privacy_gates.py
    transcript: receipts/evidence/privacy-thread-status-p1s/gates-shape.txt
  - name: scanner-tests
    run: python3 -B -m unittest scripts/test_privacy_scan.py
    transcript: receipts/evidence/privacy-thread-status-p1s/scanner-tests.txt
---

## Interpretation

PR #15 moved the gate to commit statuses. Its review found that two publishers
could race, setup could fail before replacing success, and review events still
relied on workflow code from the PR merge ref. That third finding stays open.

## Decision

- **P1-1, stale overwrite:** Use one publisher job with one repository-wide
  [Actions concurrency group](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).
  Serialize head resolution, pending, scan, and verdict. Different PRs may
  share a head, so a PR-number lock would not suffice. Do not cancel the
  active writer. Queue jobs rather than replacing the pending job for a
  different PR. Each job reads current text rather than trusting its event
  as a snapshot or depending on dispatch order.
- **P1-2, stale success on setup failure:** Post pending from inline trusted
  workflow code before checkout, pattern-file creation, and helper import.
  Use the event head directly for `pull_request_target`. Conversation comments
  and review signals without a trusted event head must resolve it first.
  The helper cannot publish a verdict on a different head from the one set
  pending. Issues still get a scan, not a commit status.
- **P1-3, review delivery:** Keep the existing review signal as best effort.
  It has no write permissions, pattern list, or checkout. The publisher uses
  neither its artifacts nor its verdict. This does not make delivery trusted.

## Invariants

- Both direct and review-triggered scans use one writer. A review signal
  cannot write a status or consume the pattern list. Pending precedes checkout.
  probe: `python3 -B -m unittest scripts/test_privacy_gates.py`
- A known head stays pending when the first scan read fails. A moved head
  gets no verdict. A same-head edit that the publisher sees can change the
  verdict without exposing matched text.
  probe: `python3 -B -m unittest scripts/test_thread_status.py`

## Verification

- `thread-status.txt` exercises the inline pending step and scanner helper
  against a mocked HTTP boundary. The interleaving test pauses the old scan
  at its success write. In the scheduler model, split writers finish with
  `pending, pending, failure, success`; the shared writer finishes with
  `pending, success, pending, failure`. This is not a live Actions queue test.
- `gates-shape.txt` checks that both triggers enter one queued job and that its
  pending step precedes checkout. In a disposable copy, switching to
  `queue: single` failed the queue test. Changing the pending state to success
  failed the first-read failure test. Both passed with the original workflow.
- `scanner-tests.txt` covers the unchanged scanner. The three transcripts
  are under `receipts/evidence/privacy-thread-status-p1s/`.

## Accepted risks

- Native [review](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request_review)
  and [review-comment](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request_review_comment)
  workflows run from the PR merge ref. `workflow_run` still needs the source
  run. A missing, delayed, or unresolvable signal can leave an older success.
  Keep the requirement off until maintainers choose and prove trusted delivery.
- The active scan can still publish before a later edit's job starts. Actions
  can reject work when the queue fills. If head resolution or pending posting
  fails, the job cannot replace the previous status. None of these outcomes
  counts as a new clean scan.

## Confidence

Local tests establish the workflow shape, status request order and snapshot
binding. They do not establish live queue behavior, review delivery, or rule
enforcement. GitHub Actions integration `15368` identifies the app, not this
workflow. The ruleset must not treat the app pin as workflow attestation.

## Reviewer Guidance

- Prefer a [repository webhook or GitHub App](https://docs.github.com/en/webhooks/webhook-events-and-payloads#pull_request_review)
  that receives review and review-comment events independently of PR workflows.
  Route both event families through one writer. This needs a maintained
  receiver, verified deliveries, retries, and a live test of the selected
  status source. A default-branch scheduled scan can supplement delivery but
  cannot enforce immediate invalidation. Keeping the rule off preserves the
  current advisory scan without claiming a merge gate.
- Drain older publisher runs before a canary. On a fresh PR, verify the
  accepted workflow revision, status source, and Expected then success. Use
  an approved synthetic hit to test same-head blocking on trusted conversation
  and review edits. Remove the hit and prove clean merge without bypass.
  Do not enable the permanent requirement on the strength of the direct
  comment test alone. Remove the temporary rule if the canary fails.
