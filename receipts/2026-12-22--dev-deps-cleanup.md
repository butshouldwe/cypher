---
slice: dev-deps-cleanup
branch: chore/dev-deps-cleanup
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
files:
  - .public-export-emails
  - package.json
  - pnpm-lock.yaml
  - receipts/2026-12-22--dev-deps-cleanup.md
  - receipts/evidence/dev-deps-cleanup/glob-lock.txt
depends_on: []
supersedes: []
gate_config: []
risk_surface:
  tier: execution-only
probes:
  - name: glob-lock
    run: '! grep -nE "(^|[^a-z0-9_-])glob@[0-9]" pnpm-lock.yaml && ! grep -n "izs.me" .public-export-emails && echo "no glob, no izs.me exception"'
    transcript: receipts/evidence/dev-deps-cleanup/glob-lock.txt
---

# Cypher development dependency cleanup

## Interpretation

Clear the critical and high findings in the development workspace without
changing the published dependency manifests or Storybook source. Remove the
unused `glob` dependency and the export exception for its deprecation notice.

## Decision

Refresh the affected packages within their parent ranges. pnpm drops the unused
optional Storybook peer on resolution, so no override or Storybook bump is needed.
`oxfmt` 0.61.0 pins `tinypool` 2.1.0. `oxfmt` 0.71.0 is the first release that
both meets the existing Ultracite peer range and pins a patched `tinypool`.
No build allowlist or release-age exception changes.

## Invariants

- The workspace lockfile has no `glob` and the export allowlist does not exempt `izs.me`.
  probe: `! grep -nE "(^|[^a-z0-9_-])glob@[0-9]" pnpm-lock.yaml && ! grep -n "izs.me" .public-export-emails && echo "no glob, no izs.me exception"`

## Verification

- `receipts/evidence/dev-deps-cleanup/glob-lock.txt`: neither entry remains. The same probe exits 1 on `main`.
- `pnpm audit --json` from the root `package.json`: 3 critical and 9 high at the base; 0 of each in the candidate. The candidate still exits 1 for five moderate and one low advisory.
- `pnpm audit --prod --json` from the root `package.json`: zero findings at both revisions.
- `pnpm format:check` from the root `package.json`: exit 0, 968 matched files on the dependency candidate.

## Accepted risks

- Moderate and low development findings not fixed by the targeted resolution remain in scope for later maintenance.
- Cypher maintainers: `apps/docs/visual` has its own lockfile, which this change
  does not touch. It still has one critical and one high Vite advisory. Its
  server listens only on 127.0.0.1.
- The local visual check does not change or approve the hosted visual baseline.

## Confidence

The candidate audit and offline dependency probe passed against the resolved lockfile.
The formatter did not report source rewrites. See the review evidence for full
build, props comparison, visual, and export results.

## Reviewer Guidance

Compare `package.json` and the parsed `pnpm-lock.yaml` first. Confirm that the
removed optional peer does not remove props metadata from the built docs.
Recheck the production audit independently from the full workspace audit.
