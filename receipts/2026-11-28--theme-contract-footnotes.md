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
  - name: schema-pipe-controls
    run: node --test --test-reporter=tap --test-name-pattern='footnote|schema pipes|piped paragraph|row outside|indented' packages/cypher/scripts/check-theme-tokens.test.mjs
    transcript: receipts/evidence/theme-contract-footnotes/controls.txt
---

## Interpretation

The Fields table in `packages/cypher/themes/schema.md` is the only source of
field rules. Walking footnote definitions caught the original misplaced rows,
but classifying other nodes could still miss pipes in headings and link
reference titles, and could not reliably distinguish prose from inline code.

## Decision

Use GFM source offsets to exempt the selected Fields table and parsed inline
code spans. Check every other literal `|` in source order and report the line of
the first violation. The checker does not infer what is table-like from the
node type. The selected table's header, row rules and token validation stay the
same. The checker does not rewrite the schema.

## Invariants

- Reject raw pipes outside the selected table unless they are in inline code.
  Cover both original footnote cases, ATX and setext headings, a link-reference
  title, fenced code and an inline HTML attribute. Check the reported line and
  confirm that removing each disallowed fixture restores a passing check.
  probe: `node --test packages/cypher/scripts/check-theme-tokens.test.mjs`
- The checked-in contract still accepts all source themes.
  probe: `node packages/cypher/scripts/check-theme-tokens.mjs`

## Verification

- At `3264d2f5be2abf75e1d6717223d58c1310fbb20b`, both footnote fixtures returned 0
  where the tests expected 1. At `a8b4e565d4ea16225668d9c9b4822e341f504fb9`, the
  tests reproduced acceptance of ATX and both setext fixtures, the reference
  title and fenced code; inline-code prose was incorrectly rejected. That head
  already rejected the HTML attribute, but with the old row diagnostic.
  The unchanged schema checked all 24 themes at both baselines.
- The [probe transcript](evidence/theme-contract-footnotes/controls.txt) records
  16 passing controls, including rejection at the offending line and success
  after restoration. The inline-code test checks accepted notation. The offset
  matrix covers LF, CRLF and CR with and without a BOM, with a multiline span
  after a non-BMP character and an escaped pipe outside that span.
- In disposable copies, disabling the raw-pipe rejection, the inline-code
  exemption, or the BOM offset adjustment each failed the corresponding
  selected test by assertion. The unmodified schema passed in each copy.
- No rendered components, token sources or generated theme outputs change.
  Browser screenshots are not applicable to a checker-only fix.

## Accepted risks

- Outside-table pipes in fenced code, escaped text and raw HTML attributes are
  rejected by design. This is a literal source rule, not a general ban on
  Markdown tables that contain no literal pipes.
- `packages/cypher/scripts/check-theme-tokens.test.mjs` retains the same fixtures
  and rejection/restoration assertions for displaced rows. The expected
  diagnostic changes for paragraphs, footnotes and rows parsed as indented
  code; the tests for indented rows parsed within the table still expect
  `invalid or repeated contract row`.

## Confidence

The two original footnote controls and the review repros now go through the
same source rule, without a list of Markdown nodes to reject. The clean schema
and all 24 theme inputs still pass.

## Reviewer Guidance

Confirm that the selected table and actual inline code spans are the only
exempt ranges and that they use half-open source offsets. The heading, footnote,
link-reference and HTML controls exercise the same diagnostic; fenced code
checks that it points to the line containing the pipe, not the opening fence.
