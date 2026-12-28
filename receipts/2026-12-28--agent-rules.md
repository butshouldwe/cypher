---
slice: agent-rules
branch: docs/agent-rules
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
kind: docs
files:
  - AGENTS.md
  - receipts/2026-12-28--agent-rules.md
  - receipts/evidence/agent-rules/rules.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: rules
    run: 'grep -cE "^[0-9]+\. \*\*(Prove that a check can fail|Use a real parser|Recheck what used to pass|Interrupt gestures|Check contrast everywhere|Keep internal names out)\.\*\*" AGENTS.md | grep -x 6'
    transcript: receipts/evidence/agent-rules/rules.txt
---

## Interpretation

The Conduct section of `AGENTS.md` in `butshouldwe/cypher` tells a coding agent
how to scope and prove a change. It does not cover six mistakes that earlier
reviews of this repository found more than once.

## Decision

Add the six lessons to Conduct as items 5 to 10, after "Define done, then prove
it". Item 4 asks for a check that can fail. Item 5 adds the step it leaves out:
run the check against a broken version and keep that case. The other items cover
parsers, stricter checks, interrupted gestures, contrast and internal names.

The rules stay in the file that agents already read. A separate guide would
need its own link and could drift. No lint rule or CI check enforces them.

## Invariants

- The six rule headings are numbered items in `AGENTS.md`.
  probe: `grep -cE "^[0-9]+\. \*\*(Prove that a check can fail|Use a real parser|Recheck what used to pass|Interrupt gestures|Check contrast everywhere|Keep internal names out)\.\*\*" AGENTS.md | grep -x 6`
  red: `git show 5c1bde83d895ea34c28ba00a1d2107aa1fa0b957:AGENTS.md | grep -cE "^[0-9]+\. \*\*(Prove that a check can fail|Use a real parser|Recheck what used to pass|Interrupt gestures|Check contrast everywhere|Keep internal names out)\.\*\*"`
  expect: "0"

## Verification

Base: `5c1bde83d895ea34c28ba00a1d2107aa1fa0b957`. The receipt link in the pull
request pins the head.

- `receipts/evidence/agent-rules/rules.txt` finds all six headings. The same
  search of the base file finds none.
- `AGENTS.md` gains 14 lines and loses none. Items 1 to 4 are unchanged.
- `packages/cypher/scripts/check-readme-links.mjs` passes, as do lint, format,
  typecheck, test, size and the publish check.

## Accepted risks

- The probe checks the headings, not the wording under them.
- Nothing measures whether agents make fewer of these mistakes with the rules
  in place, so this change does not claim it.

## Confidence

High that the text is present and does not conflict with the rest of the file.
Unknown how much the rules change what an agent does.

## Reviewer Guidance

Read items 5 to 10 beside item 4 and the Pull requests section. Check that each
rule is clear without knowing the review that led to it.
