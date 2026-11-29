---
slice: guide-url-locations
pr: 34
repository: butshouldwe/cypher
created: 2026-11-29
files:
  - apps/docs/src/check-guide-imports.mjs
  - apps/docs/src/check-guide-imports.test.mjs
  - receipts/2026-11-29--guide-url-locations.md
  - receipts/evidence/guide-url-locations/paired-controls.txt
  - receipts/evidence/guide-url-locations/quality-test.txt
depends_on:
  - receipts/2026-11-28--guide-import-check.md
supersedes: []
gate_config: []
probes:
  - name: quality-test
    run: pnpm test --force
    transcript: receipts/evidence/guide-url-locations/quality-test.txt
---

## Interpretation

The follow-up to [cypher#33](https://github.com/butshouldwe/cypher/pull/33)
fixes the two deferred URL findings. The verified GitHub `main` base is
`c877bfd4db905e7159c61b643180502df6609960`. Guides, allowlist, package exports,
and Quality wiring are unchanged.

## Decision

GFM can synthesize unpositioned links. The AST walk leaves them to the
existing source-based URL scan instead of trying to read their positions.
For positioned Markdown links, images and definitions, the same parser
captures each raw destination span separately from its normalized URL. The
checker decodes the normalized value, reports on the raw span's starting
line, and resumes scanning at the raw end. This avoids both a second
Markdown grammar and an exact-text search for a string the parser rewrote.
Positioned autolinks without an explicit destination token retain their
existing lookup and fallback.

## Invariants

- A valid bare protocol-relative URL passes. A forbidden scoped name and a
  malformed percent escape in such URLs each produce one named diagnostic
  rather than aborting the AST walk.
- For multiline explicit destinations the diagnostic uses the destination
  line, not the label line, even when Markdown normalizes an entity.
  probe: `pnpm test --filter=@cypher/docs`

## Verification

[Paired controls](evidence/guide-url-locations/paired-controls.txt) ran the
real checker with the exact base blob and the candidate against byte-identical
fixtures in a disposable archive. Only the checker blob changed between runs.

| Fixture | Base | Candidate |
| --- | --- | --- |
| `//www.example.com/one%20two.` | Exit 1, AST load error | Exit 0, no findings |
| `//www.npmjs.com/package/%40cypher/react` | Exit 1, load error plus scoped-name diagnostic | Exit 1, only the `@cypher/react` diagnostic |
| `//www.npmjs.com/package/%E0%A4%A` | Exit 1, load error plus malformed-escape diagnostic | Exit 1, only the malformed-escape diagnostic |
| Multiline relative link with `&amp;` | Exit 1, line 1 | Exit 1, line 2 |

The unchanged corpus produced zero findings in six guides on both checkers.
All eight focused cases failed by assertion on the base and passed on the
candidate; the multiline matrix includes LF, CRLF, CR, tab and space indents,
and balanced parentheses. Independent mutations restored the unsafe position
access, ignored the parser span, or advanced by the normalized length. The
focused cases rejected all three mutations, then passed again on clean code.

- `pnpm test --force` (the local replay of Quality's `pnpm test`): 13/13 tasks,
  81 docs tests, and 6 guides with 0 findings. See the
  [Quality test transcript](evidence/guide-url-locations/quality-test.txt).
- `LINT_BASE=c877bfd4db905e7159c61b643180502df6609960 pnpm lint`: exit 0;
  strict delta 0 new errors and 0 new warnings. The strict package comparison
  does not cover `apps/docs`; direct Oxlint on the two changed scripts
  scanned both files and produced no diagnostics. The lint command also ran
  blocking `pnpm deadcode` and found no issues.
- No render path or content changed; browser checks were not rerun.

## Accepted risks

- The scoped-name rule still does not catch unscoped names in prose or shell
  examples, and Tailwind named-container syntax can still resemble a package.
- The location hook depends on the existing Markdown parser's destination
  tokens; the regression suite detects a parser upgrade that loses the spans.

## Confidence

Both deferred URL items are resolved and are no longer known limits for this
candidate. The merged guide-checker receipt and its evidence remain unchanged.
The unchanged corpus and paired failures verify the scope of this follow-up;
there is no claim about remote CI for the unpublished commit.

## Reviewer Guidance

Review only the two URL changes. In particular, verify that the non-string
token hooks do not replace Markdown normalization, and that the unpositioned
node guard leaves source scanning active.
