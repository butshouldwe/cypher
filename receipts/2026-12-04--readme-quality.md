---
slice: readme-quality
pr: 0
repository: butshouldwe/cypher
created: 2026-12-04
files:
  - .github/workflows/quality.yml
  - .public-export-binaries
  - README.md
  - apps/docs/src/check-readme-quickstart.mjs
  - docs/images/cypher-lockup-dark.svg
  - docs/images/cypher-lockup-light.svg
  - docs/images/theme-gallery.png
  - packages/argus-base/README.md
  - packages/argus/README.md
  - packages/cypher/README.md
  - packages/cypher/scripts/check-readme-links.mjs
  - packages/cypher/src/tokens/readme-facts.test.ts
  - receipts/2026-12-04--readme-quality.md
  - receipts/evidence/readme-quality/controls.txt
  - receipts/evidence/readme-quality/links.txt
  - receipts/evidence/readme-quality/public-export.txt
  - receipts/evidence/readme-quality/quickstart.txt
  - receipts/evidence/readme-quality/tests.txt
depends_on: []
supersedes: []
gate_config:
  - .github/workflows/quality.yml
  - .public-export-binaries
probes:
  - name: packed-quickstart
    run: node apps/docs/src/check-readme-quickstart.mjs ../readme-screenshots
    transcript: receipts/evidence/readme-quality/quickstart.txt
  - name: readme-links
    run: node packages/cypher/scripts/check-readme-links.mjs
    transcript: receipts/evidence/readme-quality/links.txt
  - name: repository-tests
    run: pnpm test
    transcript: receipts/evidence/readme-quality/tests.txt
---

## Interpretation

The repository and npm READMEs are two surfaces for the same package. The
repository gives contributor context; the npm page gives the consumer quickstart.
Both drafts are byte-for-byte unchanged. The Argus pages change seven punctuation
marks and have no relative link destinations to replace.

## Decision

The browser probe reads the three root quickstart fences and uses the packed
Cypher tarball instead of the registry's previous release. The Vite consumer is
outside the checkout. No export map or workspace dependency was changed.

The link check tests PNG and SVG assets in the checkout before merge rather
than allowing their HTTP 404s. A push to main tests those same URLs over HTTPS.
All checkable destinations require HTTP 200 and images require an image MIME type.

## Invariants

- The npm README is in the tarball and the documented button uses theme tokens.
  probe: `node apps/docs/src/check-readme-quickstart.mjs ../readme-screenshots`
- The root README's counts and the npm README's theme count match the generated
  facts. The package draft does not make a numeric UI-module claim.
  probe: `pnpm -C packages/cypher exec vitest run src/tokens/readme-facts.test.ts`

## Verification

- `pnpm test` passed: 13 tasks, including inventory tests and the axe audit.
- `pnpm lint`, `pnpm format:check`, `pnpm typecheck`,
  `pnpm -C packages/cypher size`, and `pnpm publish:check` passed locally.
- `scripts/public-export-check.sh` passed on the implementation checkout export.
  The exported gallery matched the input bytes. It is 232,355 bytes and was not
  recompressed. The two SVGs keep the original geometry bytes after the comments.
- `apps/docs/src/check-readme-quickstart.mjs` passed at 390px and 1280px. Keyboard
  Tab reached the button in Chromium. The screenshot output is separate from Git.
- `packages/cypher/scripts/check-readme-links.mjs` passed 12 of 13 destinations
  with the literal draft. The npm badge destination returned HTTP 403.
- The controls transcript records a missing import, a wrong count, and an HTTP
  404, each rejected. For the link control only, a disposable draft used the
  public registry URL instead of the HTTP 403 destination. The fixture passed
  all 13 checks after restoring its one broken link; the real copy is unchanged.

Local incremental timings are in the controls transcript. The production
quickstart took under five seconds and the all-green link fixture about a second
on a warm local machine. Actual CI wall time, browser setup, and upload time are
unmeasured because nothing was pushed.

## Accepted risks

The link check is not green with the literal draft on the verification host.
The npm badge URL must return HTTP 200 on the CI runner or the copy needs an
approved replacement. The check does not special-case the HTTP 403.

## Confidence

The packed quickstart compiles the documented CSS. Both viewport samples show
real computed differences: a `4px` radius and `#1f4fd8` accent in `riso-proof`
versus `999px` and `#2352c8` in `core`. This does not measure a hosted CI run.

## Reviewer Guidance

Check the badge URL before publication. Confirm that the pull request uses
checkout images, that main uses live URLs after merge, and that the hosted run
uploads four quickstart screenshots. Read the controls transcript alongside the
link transcript: the fixture pass is not a pass for the literal draft.
