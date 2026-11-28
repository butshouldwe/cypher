---
slice: public-tree-cleanup
pr: 0
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - .public-export-exclude
  - docs/PUBLIC-EXPORT.md
  - packages/cypher/src/a11y-audit-options.ts
  - packages/cypher/src/red-state.a11y.test.tsx
  - packages/cypher/src/styles.css
  - packages/cypher/src/tokens/a11y-gates.test.ts
  - packages/cypher/src/tokens/blur-gate.ts
  - receipts/2026-11-28--public-tree-cleanup.md
  - receipts/evidence/public-tree-cleanup/checksums.txt
  - receipts/evidence/public-tree-cleanup/quality.txt
  - receipts/evidence/public-tree-cleanup/tree-export-visual.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: Export source checksums
    run: sha256sum --strict -c .public-export-source
    transcript: receipts/evidence/public-tree-cleanup/checksums.txt
---

## Interpretation

Remove private review attribution from the current Cypher tree without
changing behavior or rewriting published history. The base is GitHub main
at `9d60f56784c95dace6d027ef52e8b049f3bc7d4f`.

## Decision

Keep the rationale in the code comments, drop private tracker references,
and describe the exporter copies without naming their source repository.
Remove an unused exclusion: no tracked path matched it, and the exporter
reads the committed HEAD archive, not untracked local directories. Keep
`.public-export-source` byte-identical to main: the shared copy gate expects
the canonical provenance header, and that header is already public.

## Invariants

- The bundled exporter copies still match the pinned digests.
  probe: `sha256sum --strict -c .public-export-source`

## Verification

[Tree, export and visual evidence](evidence/public-tree-cleanup/tree-export-visual.txt):

- Content matches fell from 15 (13 and 2) to one (0 and 1). The remaining
  match is the canonical provenance header. Both revisions had zero matching
  tracked paths. Seven cleanup files changed; the four other paths are this
  receipt and evidence.
- The filtered export kept all 1,100 entries with identical paths, types and
  modes. Only the seven cleanup files differed in content. The filtered
  public-export check passed on both revisions (1,010 files, pinned Gitleaks
  8.21.2); the receipt directory is excluded from that export.
- The Storybook comparison against main rendered 57 stories across ten
  themes, with 570 byte-identical base/head capture pairs and zero changed
  pixels. The compared candidate predates only the restored manifest and
  the receipt/evidence. The inspected Lightbox capture is in the review
  handoff, not the source tree.

[Quality evidence](evidence/public-tree-cleanup/quality.txt): the local
workflow commands passed, including 33 release tests, 74 theme tests,
2,814 Vitest tests, size budgets and publish checks. The first run executed
all tasks; the rerun reused matching task results. The typecheck reachability
probe resolved 1,591 files. Hosted CI did not run on the local candidate.

[Checksum probe](evidence/public-tree-cleanup/checksums.txt): GNU strict
mode ignored the provenance comment and verified all three entries.
Changing one byte sequence in a disposable exporter copy failed with exit 1.
Removing the comment prefix in the earlier control failed as a malformed
checksum line. No exporter code or digest changed.

## Accepted risks

- `packages/cypher/src/tokens/a11y-gates.test.ts`: the removed line counted by the gate was a comment, not an assertion; no coverage changed.
- One documented provenance match remains. History is out of scope and
  still needs separate verification before publication.

## Confidence

The restored manifest satisfies both the canonical copy check and the strict
checksum check. The filtered export has the same membership, and the rendered
inputs are unchanged since the zero-pixel comparison.

## Reviewer Guidance

Run the extended privacy scan on the exact handoff commit and confirm the
lone provenance match is the expected exception. No push was made.
