---
slice: checks-probe
pr: 0
repository: butshouldwe/cypher
created: 2026-11-26
files:
  - .github/workflows/checks-probe.yml
  - receipts/2026-11-26--checks-probe.md
  - receipts/evidence/checks-probe/shape.txt
gate_config:
  - .github/workflows/checks-probe.yml
depends_on: []
supersedes: []
probes:
  - name: shape
    run: grep -c checks:.read .github/workflows/checks-probe.yml
    transcript: receipts/evidence/checks-probe/shape.txt
---

## Interpretation

Temporary diagnostic, never merged. The required `Privacy text (thread)` check was
posted with conclusion success on the head of #12 (540d2d2) twice, yet the ruleset
never counted it. The maintainer token cannot read the Checks API (HTTP 403), so
this draft PR runs one job that reads the Checks metadata for that commit with the
job's own read-only token and prints names, apps, suites and linked pull requests.

## Decision

A draft PR from a same-repository branch, `pull_request` trigger, permissions
limited to read, no secrets. Closed and its branch deleted after one run.

## Invariants

- probe: `grep -c checks:.read .github/workflows/checks-probe.yml` prints 1: the job token is read-only for Checks. The file uses no `secrets.` context (Reviewer Guidance).

## Verification

- The probe transcript is in `receipts/evidence/checks-probe/shape.txt`.
- The privacy scan of this commit range reports 0 hits.

## Accepted risks

- The job runs on the shared runner for under a minute.
- The workflow file is not merged; closing the PR removes it.

## Confidence

High that the read is harmless; the answer itself is the unknown.

## Reviewer Guidance

Do not merge. Read the job log, then close the PR and delete `probe/checks-read`.
