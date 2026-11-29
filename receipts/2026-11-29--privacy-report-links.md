---
slice: privacy-report-links
pr: 36
repository: butshouldwe/cypher
created: 2026-11-29
files:
  - receipts/2026-11-29--privacy-report-links.md
  - receipts/evidence/privacy-report-links/privacy-tests.txt
  - scripts/privacy_scan.py
  - scripts/test_privacy_scan.py
  - scripts/test_thread_status.py
  - scripts/thread_check_run.py
depends_on: [receipts/2026-11-26--privacy-thread-status-p1s.md]
supersedes: []
gate_config: []
probes:
  - name: privacy-tests
    run: 'python3 -B -m unittest discover -s scripts -p test_\*.py'
    transcript: receipts/evidence/privacy-report-links/privacy-tests.txt
---

## Interpretation

This separate PR addresses the thread scan failure on cypher #35 without
removing the CodSpeed report or turning off PR comments.

## Decision

Exempt a private-list match only inside the exact encoded public PR head ref
in a recognized CodSpeed report link. The whole line must be a report form
CodSpeed emits: a benchmark list item or a lone button link. Its URL must
start at the real link destination. Require GitHub's app attribution and
bot identity and a public same-repository head. Scan the original text with
all built-in detectors. Do not exempt other parts of the URL or report.
The status publisher binds its verdict to the text and the effective exemption.

Disabling report comments would avoid this instance but hide useful reports.
Exempting whole comments would suppress unrelated findings. This change does
neither and makes no allowance for another provider.

## Invariants

- Only an attributed CodSpeed report may exempt the exact eligible ref span.
  Unrelated text, other URL content, and ordinary comments still get scanned.
  A changed exemption invalidates the pending verdict.
  probe: `python3 -B -m unittest scripts/test_privacy_scan.py scripts/test_thread_status.py`

## Verification

- The committed transcript records 49 passing local Python tests. The tests
  exercise the scanner and the status publisher with mocked GitHub responses.
- Review round 1 found that a CodSpeed URL nested inside another URL or
  attribute received the exemption. Whole-line report forms close that path.
  Four new regression cases fail against the round-1 scanner and pass now.
- A read-only replay used the actual #35 thread data and a local pattern list.
  The scanner from base `2a0e0e32d7090bd56553afb0da889b77cbbc5a8d` found 12 hits.
  The candidate found none on the same three text pieces. No thread was edited.

## Accepted risks

- Only the observed report link forms are recognized. Other providers, forks,
  and changed report link formats keep the existing scan behavior.
- Review round 2 showed that the per-line check does not parse multiline HTML
  or code context. An attributed CodSpeed comment can place a recognized line
  inside another attribute or a code block and still get the exemption. This
  is accepted: the exempt bytes are only the public head ref, which GitHub
  already shows on the PR, and every other byte gets the same checks as on
  `main`, including its existing harness guard line allowance. The claim
  is about those bytes, not about whether the line renders as a link.
- The thread check uses the default branch. A fresh hosted scan after merge
  must establish whether #35 clears under the live rules.

## Confidence

Local coverage proves the observed false positive is removed and tests that
findings elsewhere still block. It does not prove hosted adoption.

## Reviewer Guidance

Check the link boundaries and GitHub attribution, the private-list match span,
and the publisher's snapshot recheck. No workflow or ruleset changes are needed.
