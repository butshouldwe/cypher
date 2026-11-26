---
slice: privacy-premerge-gates
pr: 9
repository: butshouldwe/cypher
created: 2026-11-25
files:
  - .github/workflows/privacy.yml
  - .github/workflows/privacy-text.yml
  - .github/workflows/privacy-text-publish.yml
  - scripts/privacy_scan.py
  - scripts/test_privacy_scan.py
  - scripts/test_privacy_gates.py
  - scripts/thread_check_run.py
  - receipts/2026-11-25--privacy-premerge-gates.md
  - receipts/evidence/privacy-premerge-gates/scanner-tests.txt
  - receipts/evidence/privacy-premerge-gates/gates-shape.txt
gate_config:
  - .github/workflows/privacy.yml
  - .github/workflows/privacy-text.yml
  - .github/workflows/privacy-text-publish.yml
depends_on: []
supersedes: []
probes:
  - name: scanner-tests
    run: python3 -B -m unittest scripts/test_privacy_scan.py
    transcript: receipts/evidence/privacy-premerge-gates/scanner-tests.txt
  - name: gates-shape
    run: python3 -B -m unittest scripts/test_privacy_gates.py
    transcript: receipts/evidence/privacy-premerge-gates/gates-shape.txt
---

## Interpretation

This change makes the privacy checks true before a merge, not merely present. Steve
asked for this on 2026-11-25 after PR #8 merged with green checks while three text
failures appeared only afterwards: a review comment carried agent names, the merge
commit carried a co-author trailer, and a closed pull request event failed on empty
refs. Two gaps caused that: comment and review text was scanned but never produced a
check that a ruleset can require on the head, and the commit scan mishandled events
with no usable refs. The change closes both and applies the trailer policy Steve
chose (policy b, recorded on the fleet card same day): co-author trailers for agent
addresses are allowlisted in commit messages.

## Decision

Three parts. First, privacy-text.yml keeps a check-run named exactly
Privacy text (thread) true on the pull request head. The first step marks it
in_progress through the API before any trusted code loads (parsing that response
with python3 -I from the runner's temp directory, so a leftover or checked-out
json.py on a reused workspace cannot run with the write token in reach), so an
earlier success never stands while validation works; the scanner then runs inside
the same helper that posts the verdict (scripts/thread_check_run.py), scans every
open pull request sharing the head, because a check-run attaches to the commit and
not to one pull request, lists the open pull requests and filters their head SHAs
so a head that is already on the default branch cannot hide one, scans the very
reads it fingerprints, and posts only when a re-read of the aggregate membership,
every head and every text comes back unchanged. The workflow triggers on
pull_request_target as well as comment, review and issue events, so the trusted
YAML always comes from the default branch and fork pull requests are scanned and
published; a missing private pattern list fails the run before any verdict is
posted. A third workflow, privacy-text-publish.yml, is triggered by the completion
of every Privacy text run and always executes from the default branch: for review
events it re-runs the pending step and the helper itself, so a review whose
triggering run could not publish for a fork head, or could not be trusted to
publish, still receives a default-branch verdict and no earlier success is left
standing. Until scripts/thread_check_run.py reaches the default branch, the post
step warns instead of failing (the same bootstrap rule privacy.yml uses for the
scanner), so this change's own runs stay honest. Second, privacy.yml now triggers
on pull_request_target and checks out the pull request's head ref
(refs/pull/N/head), so the required scan always runs this file from the default
branch, never the change, while a fork head stays reachable; its revision-range
construction also refuses to call a missing input clean: pull request events
without a base or head ref and push events without before or after refs fail
loudly instead of scanning nothing, while the genuine no-op cases (ref
created-and-deleted, ref deleted) still print what happened and exit clean, so the
closed-event git exit 128 cannot recur and a malformed event can no longer pass as
a scan. Third, scripts/privacy_scan.py applies policy b:
a commit message line that is exactly the trailer of one agent identity (display
name equal to the address local part, identity-shaped characters only, nothing after
the address, and only inside a trailer block that ends the message) is exempted from
the private name list only; a trailer-shaped line in the body, a second address, an
embedded field or trailing text are all still scanned, and every built-in detector
still runs on an exempted line, so a credential, key literal or network name carried
as the identity is still a hit. The count is printed, never the text, and
a line keeps its position so reported line numbers stay true. Blob content is never
blanked, with one exception: the exact checker-harness guard line that every evidence
checker under receipts/evidence must carry verbatim is skipped on every line-oriented
scan path (commit messages, added blob lines, thread texts), because the fleet's
checker lint compares its syntax tree to the served entry and the
two gates otherwise contradict each other on that one fixed line (no free-form slot,
the fleet path is a constant, each skip prints a note). The allowance carries its own
tests, including a near-miss control, and every future evidence adapter is covered by it.

Parses: scripts/privacy_scan.py consumes commit messages (git log --format=%B) and
blob lines (git cat-file, git diff), matching line by line with Python re. The input
is arbitrary text, so no grammar parser fits; a line matching no pattern passes
unchanged and is never partially redacted, and an unreadable or invalid private
pattern list is refused whole with exit 2.

## Verification

- receipts/evidence/privacy-premerge-gates/scanner-tests.txt records all 26 scanner tests passing, including the policy-b tightening cases (credential text in the display name or the local part still hits, a trailer shape outside the final block still hits, text after the address still hits, a credential- or network-shaped identity in an exact trailer still hits, an earlier trailer block separated by a blank line still hits) and the two harness-guard cases (the verbatim guard line is skipped, any addition to it still hits).
- receipts/evidence/privacy-premerge-gates/gates-shape.txt records the gate-shape suite passing: the three workflows, the helper and the scanner keep every promised property, and twenty-three single-point drifts are each detected (renamed check, dropped trusted trigger, removed pending step, removed helper step, removed patterns load, an unisolated pending parse, an untrusted commit scan, an unpinned head ref, a removed checkout opt-in, removed no-op guard, removed missing-input guard, removed self-scan, removed shared-head aggregation, removed snapshot binding, removed guarded post, a removed failure path, removed trailer identity, removed trailer tail, removed trailer skip, removed trailer built-ins, removed harness allowance, removed publisher, removed publisher pagination, dropped publisher review events), and the verdict function maps hits to conclusions and exit codes.
- The helper compiles and keeps no re or path operation call sites, asserted in receipts/evidence/privacy-premerge-gates/gates-shape.txt.
- The security review returned VERDICT: BLOCKED three times. Round one's six findings, round two's seven findings (an identity-shaped credential hidden by the trailer exemption, a fingerprint/scan read mismatch, a stale aggregate writer, an incomplete aggregate enumeration, an unisolated pending parse, a revision-trusted review publisher, and late fork reviews), and round three's five findings (a stale retry racing a healing event, a fork that can neuter its own review-event trigger, a single-page thread lookup in the publisher, a trailer exemption that ignored blank-line block boundaries, and the checkout's fork guard) are all addressed at this head except the fork trigger, which no GitHub Actions trigger can close and which is named under accepted risks; every fix carries the tests above.
- Not exercised here: the live check-run posts, the workflow_run repost, and the ruleset change. The first real events after merge are the exercise, and the first pull requests after it are watched.

## Invariants

- probe: `python3 -B -m unittest scripts/test_privacy_scan.py` - both allowlists behave as promised end to end against throwaway repositories, including the negative controls: an other-domain trailer still hits, a credential inside a trailer's display name or local part still hits, a trailer shape outside the final block still hits, and a guard line with any addition still hits.
- probe: `python3 -B -m unittest scripts/test_privacy_gates.py` - the required context name, the pending-first step with its isolated parse, the trusted triggers, the helper wiring, the patterns hard fail, the publisher, the bootstrap guard, the range guards and both allowances stay as promised; single-point drift in any of them is detected.

## Accepted risks

The allowlist is deliberately narrow: exactly one agent identity trailer, equal name
and local part, identity-shaped characters, nothing after the address on the line,
and only inside a trailer block that ends the message. The exemption covers the
private name list only, and every built-in detector still runs on such a line, so a
credential- or network-shaped identity is still a hit. What remains accepted by
policy is a clean agent identity line.

A check-run is not an attestation: any workflow in this repository that holds
checks write can post a check with any name on any commit, so a holder of write
access can counterfeit any required context with a throwaway branch workflow. The
gate's enforceable scope is the untrusted population and accidents: fork heads
cannot write checks at all, issue and head events always run default-branch YAML,
and review events are republished from the default branch by the workflow_run
publisher. Making the context unforgeable needs a publisher outside GitHub Actions,
for example a GitHub App; that is a repository-level decision, named here as the
boundary of this design.

Review events still run the revision's copy of privacy-text.yml for their own
best-effort post, and a same-repo or fork revision that renames or removes that
workflow prevents its own review-event trigger: no GitHub Actions trigger runs
default-branch YAML on a review submission, so that gap cannot be closed inside
Actions and is named here. The publisher covers every review whose triggering run
completes, any next trusted event re-scans all review text, and the first pull
requests after merge are watched.

A scan that finds any part of the aggregate moved mid-run posts no verdict; the
check stays in_progress for the next event to settle, which blocks merges rather
than passing them. Every post attempt, retries included, re-validates the scanned
state first, so a retry cannot publish a verdict a newer event has already
overtaken; the residual window between the last re-read and the post landing is
small, and an edit inside it is itself a new event whose run posts a pending state
within seconds. A failed verdict post after a completed scan leaves the check
pending or failing from the pending step; the red workflow run is the joint signal,
and no path posts success without a completed, state-bound scan.

The aggregate covers open pull requests only; a closed pull request's thread no
longer holds the check open. The close event itself still reports any hit, and a
closed pull request cannot merge, so the gate's purpose (no merge with dirty text)
is unchanged.

The harness allowance applies on the line-oriented scan paths. The UTF-16 and UTF-32
fallback read reports without line numbers and is not covered, so a checker committed
in one of those encodings would flag; that is a false positive under deny-by-default,
never a miss.

The helper's live behavior (the pending post, the aggregate read, the state binding,
the repost) is covered by shape assertions and the scanner suite, not by a live
fixture; the first real events after merge are its exercise.

## Confidence

High for the scanner behavior and its tests, which run offline and include negative
controls. High for the workflow shape, which the harness probe checks with nineteen
drift mutants. Medium for the live posting mechanics, which cannot be exercised
before a real event: the pending post through the API, the checks write permission,
the open-pull-request aggregate read, the moved-state re-read, and the workflow_run
repost. Each fails loudly and none fails open, and the receiving side is a required
check that will be watched on the first events after merge.

## Reviewer Guidance

Please check three things. First, the required-check story: privacy-text.yml is the
only producer of Privacy text (thread); the pending step fires before any trusted
code loads and parses its response in isolation; the helper self-scans, aggregates
every open pull request on the head, binds its verdict to the re-read state; and
privacy-text-publish.yml republishes review events from the default branch so no
earlier success is left standing. The ruleset addition is the one post-merge step.
Second, the allowlist boundary: one agent identity trailer with equal name and local
part, in the trailing block only, messages only, private names only, count printed,
text never printed; decide if that is the right width for policy b. Third, the named
boundary: a check-run is not an attestation and any write holder can counterfeit
one, so the design's enforceable scope is the untrusted population and accidents;
the receipt states that limit plainly instead of papering over it.
