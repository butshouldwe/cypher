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
  - packages/cypher/scripts/check-readme-links.test.mjs
  - packages/cypher/src/tokens/readme-facts.test.ts
  - receipts/2026-12-04--readme-quality.md
  - receipts/evidence/readme-quality/controls.txt
  - receipts/evidence/readme-quality/link-regressions.txt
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
    run: node apps/docs/src/check-readme-quickstart.mjs ../readme-screenshots-final
    transcript: receipts/evidence/readme-quality/quickstart.txt
  - name: readme-links
    run: node packages/cypher/scripts/check-readme-links.mjs
    transcript: receipts/evidence/readme-quality/links.txt
  - name: readme-link-regressions
    run: node --test packages/cypher/scripts/check-readme-links.test.mjs
    transcript: receipts/evidence/readme-quality/link-regressions.txt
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
Remote destinations require HTTP 200 and images require an image MIME type.
For npm package landing pages, the checker requests the matching public registry
record instead: npm's human-facing site blocks automated requests. The record
must return HTTP 200 with a JSON `name` equal to the linked package name. The
badge still points to the human-facing page; no failed request is allowlisted.

## Invariants

- The npm README is in the tarball and the documented button uses theme tokens.
  probe: `node apps/docs/src/check-readme-quickstart.mjs ../readme-screenshots-final`
- The root README's counts and the npm README's theme count match the generated
  facts. The package draft does not make a numeric UI-module claim.
  probe: `pnpm -C packages/cypher exec vitest run src/tokens/readme-facts.test.ts`
- Registry records must identify the exact npm package named by the link.
  probe: `node --test packages/cypher/scripts/check-readme-links.test.mjs`

## Verification

- `pnpm test` passed: 13 tasks, including inventory tests and the axe audit.
- `pnpm lint`, `pnpm format:check`, `pnpm typecheck`,
  `pnpm -C packages/cypher size`, and `pnpm publish:check` passed locally.
- `scripts/public-export-check.sh` passed on the implementation checkout export.
  The exported gallery matched the input bytes. It is 232,355 bytes and was not
  recompressed. The two SVGs keep the original geometry bytes after the comments.
- `apps/docs/src/check-readme-quickstart.mjs` passed at 390px and 1280px. Keyboard
  Tab reached the button in Chromium. The screenshot output is separate from Git.
- `packages/cypher/scripts/check-readme-links.mjs` passed all 13 destinations
  with the literal draft, including the matching npm registry record. The six
  focused tests also passed, including malformed and wrong-name records.
- The controls transcript records four failures: a missing import, a wrong
  count, an ordinary HTTP 404, and an unpublished package name (registry 404).
  Each check passed again on the unchanged copy. The link controls mutated
  one URL at a time in disposable copies, not in the working checkout.

The final warm local samples add up to 7.5 seconds: 6.094s for the packed
quickstart, 0.443s for the link regression tests, and 0.963s for the real link
check. This excludes cold browser setup and artifact upload. Hosted CI wall time
is unmeasured because nothing was pushed.

## Accepted risks

The registry record proves package identity and availability, not that npm's
interactive page will load for every reader or automated client. The three
new raw image URLs will only be verifiable over HTTPS once on main.

## Confidence

The packed quickstart compiles the documented CSS. Both viewport samples show
real computed differences: a `4px` radius and `#1f4fd8` accent in `riso-proof`
versus `999px` and `#2352c8` in `core`. This does not measure a hosted CI run.

## Reviewer Guidance

Confirm that the pull request uses checkout images, that main uses live URLs
after merge, and that the hosted run uploads four quickstart screenshots.
Record the hosted duration when that job runs; the transcript times only local
execution with existing browser binaries and a warm dependency cache.
