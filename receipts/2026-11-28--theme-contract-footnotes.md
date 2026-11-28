---
slice: theme-contract-footnotes
pr: 27
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - packages/cypher/scripts/check-theme-tokens.mjs
  - packages/cypher/scripts/check-theme-tokens.test.mjs
  - receipts/2026-11-28--theme-contract-footnotes.md
  - receipts/evidence/theme-contract-footnotes/controls.txt
depends_on:
  - receipts/2026-11-27--theme-token-contract.md
supersedes: []
gate_config: []
probes:
  - name: footnote-controls
    run: node --test --test-reporter=tap --test-name-pattern=footnote packages/cypher/scripts/check-theme-tokens.test.mjs
    transcript: receipts/evidence/theme-contract-footnotes/controls.txt
---

## Interpretation

The Fields table in `packages/cypher/themes/schema.md` remains the only source
of field rules. The checker previously ignored descendants of footnote
definitions when looking for rows outside the selected table.

## Decision

Visit the children of every Markdown node other than the selected Fields table.
Reusing the existing checks avoids a footnote-specific rule or a container
allowlist that can omit other parent nodes. Section boundaries, diagnostic
wording and token validation rules stay unchanged.

## Invariants

- Reject a pipe-delimited row in a footnote definition and a complete second
  table in a referenced footnote with the existing outside-table diagnostic.
  Removing either fixture restores a passing check over all theme files.
  probe: `node --test packages/cypher/scripts/check-theme-tokens.test.mjs`
- The checked-in contract still accepts all source themes.
  probe: `node packages/cypher/scripts/check-theme-tokens.mjs`

## Verification

- At baseline `3264d2f5be2abf75e1d6717223d58c1310fbb20b`, the checker accepted
  all 24 themes and all 74 existing focused tests passed. With the two new
  tests and the same baseline checker, both tests failed by assertion: the
  checker returned 0 instead of 1 for each malformed fixture.
- With the fix, both malformed fixtures returned 1 and identified the affected
  `schema.md` line. Restoring the schema in each test's separate temporary copy
  returned 0 and printed `Checked 24 theme token files against schema.md`.
  [Control output excerpt](evidence/theme-contract-footnotes/controls.txt).
- No rendered components or theme output change. Browser screenshots are not
  applicable to this checker-only fix.

## Accepted risks

- The checker still uses its existing GFM and pipe-text rules; this change
  widens traversal, not the definition of a contract row.

## Confidence

Both controls fail against the original traversal for the expected reason and
pass with the updated traversal. The selected table continues to be parsed
separately for its header and field rules.

## Reviewer Guidance

Check that the selected table remains the only subtree excluded by the walk
and that the child nodes in both footnote fixtures reach the existing
outside-table diagnostic. The schema, token inputs and emitters are unchanged.
