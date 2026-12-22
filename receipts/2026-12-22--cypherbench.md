---
slice: cypherbench
branch: feat/cypherbench
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
kind: feat
files:
  - .fallowrc.jsonc
  - evals/README.md
  - evals/__fixtures__/pr-06/entries.test.mjs.txt
  - evals/__fixtures__/pr-06/one-member.patch.txt
  - evals/__fixtures__/pr-06/shortcut.patch.txt
  - evals/__fixtures__/pr-06/whole-root.patch.txt
  - evals/__fixtures__/pr-31/shortcut.patch.txt
  - evals/__fixtures__/pr-31/types.test.mjs.txt
  - evals/__fixtures__/pr-69/one-theme-fonts.patch.txt
  - evals/__fixtures__/pr-69/shortcut.patch.txt
  - evals/__fixtures__/pr-69/theme.test.tsx.txt
  - evals/__fixtures__/pr-70/chat.test.tsx.txt
  - evals/__fixtures__/pr-70/shortcut.patch.txt
  - evals/__fixtures__/pr-71/browser.test.mjs.txt
  - evals/__fixtures__/pr-71/empty-div.patch.txt
  - evals/__fixtures__/pr-71/frame-only.patch.txt
  - evals/__fixtures__/pr-71/native.test.mjs.txt
  - evals/__fixtures__/pr-71/node-atlas-loader.patch.txt
  - evals/__fixtures__/pr-71/shortcut.patch.txt
  - evals/case.schema.json
  - evals/cases/pr-06.json
  - evals/cases/pr-31.json
  - evals/cases/pr-69.json
  - evals/cases/pr-70.json
  - evals/cases/pr-71.json
  - evals/history.test.mjs
  - evals/runner.mjs
  - evals/runner.test.mjs
  - receipts/2026-12-22--cypherbench.md
  - receipts/evidence/cypherbench/runner-controls.txt
depends_on: []
supersedes: []
gate_config: []
risk_surface:
  tier: execution-only
probes:
  - name: runner-controls
    run: 'node --test --test-reporter=tap evals/runner.test.mjs'
    transcript: receipts/evidence/cypherbench/runner-controls.txt
---

## Interpretation

Target repository: `butshouldwe/cypher`. The goal is a small public benchmark
that asks whether a patch really fixes a past Cypher bug. Each case must fail
before the original fix, pass after it, and reject a fix that is only partly
right.

## Decision

Ship version 1 of the case format, a runner, and five cases from merged pull
requests 6, 31, 69, 70 and 71. The runner applies a patch at the case's base
commit and scores it with frozen tests. The same tests must fail at the base
and pass at the merge.

The runner uses Git, Node and the dependencies pinned at each historical
commit. It makes no model calls, runs by hand, and is not part of CI or the
npm packages. Fixtures stay as text files until the runner copies them into a
temporary checkout, so the repository's own tools do not run them.

A prompt states the whole requirement. When a test checks only some examples,
the prompt says that it samples, and does not name the examples.

## Invariants

The probe runs from the repository root and needs only Git and Node.

- On a local fixture, an empty patch fails and the merged diff passes. Editing
  a frozen test does not change the score. Failed installs, missing tests,
  timeouts and killed processes score `invalid`, not `fail`.
  probe: `node --test --test-reporter=tap evals/runner.test.mjs`

## Verification

- `receipts/evidence/cypherbench/runner-controls.txt`: 21 tests, 21 passed,
  exit 0.
- `evals/runner.mjs` with `verify all`, in a fresh clone with a symlinked temp
  folder: all five cases fail at the base and pass at the merge, exit 0.
- `evals/history.test.mjs`, in the same clone: 29 tests, 29 passed, exit 0. It
  covers empty patches, merged diffs and the partial fixes in
  `evals/__fixtures__`.
- `evals/runner.mjs` against 18 broken or partial patches: all 18 scored
  `fail`. A different but correct color conversion for case 31 scored `pass`.

## Accepted risks

- Cypher maintainers: the runner is not a sandbox. Run an untrusted patch only
  inside external isolation that holds no secrets.
- Cypher maintainers: the cases are public, so a model may have seen them. Do
  not use them as holdouts.
- Cypher maintainers: case 71 checks that the map draws in a simulated page. It
  does not check browser layout or pixels.
- Cypher maintainers: `verify all` and the history tests need a full clone and
  package downloads, so CI does not run them.

## Confidence

The evidence shows that five known fixes pass and that 18 known bad patches
fail. It does not show that every wrong patch fails. Five cases are too few to
rank models.

## Reviewer Guidance

Please read the five prompts in `evals/cases` next to the tests in
`evals/__fixtures__`. A prompt that asks for less than its test checks would be
unfair to a correct patch. The one change outside `evals` and `receipts` is a
line in `.fallowrc.jsonc` that lists the scripts as entry points.
