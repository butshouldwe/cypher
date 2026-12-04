---
slice: readme-quality
pr: 41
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
  - packages/cypher/scripts/readme-quickstart.mjs
  - packages/cypher/scripts/readme-quickstart.test.mjs
  - packages/cypher/src/tokens/readme-facts.test.ts
  - packages/cypher/turbo.json
  - receipts/2026-12-04--readme-quality.md
  - receipts/evidence/readme-quality/approved-gates.txt
  - receipts/evidence/readme-quality/boundary-controls.txt
  - receipts/evidence/readme-quality/controls.txt
  - receipts/evidence/readme-quality/link-regressions.txt
  - receipts/evidence/readme-quality/links.txt
  - receipts/evidence/readme-quality/public-export.txt
  - receipts/evidence/readme-quality/quickstart-structure.txt
  - receipts/evidence/readme-quality/quickstart.txt
  - receipts/evidence/readme-quality/review-controls.txt
  - receipts/evidence/readme-quality/review-gates.txt
  - receipts/evidence/readme-quality/structure-gates.txt
  - receipts/evidence/readme-quality/tests.txt
  - receipts/evidence/readme-quality/verified-link-regressions.txt
  - receipts/evidence/readme-quality/verified-links.txt
  - receipts/evidence/readme-quality/verified-quickstart-regressions.txt
  - receipts/evidence/readme-quality/verified-quickstart.txt
  - receipts/evidence/readme-quality/verified-tests.txt
depends_on: []
supersedes: []
gate_config:
  - .github/workflows/quality.yml
  - .public-export-binaries
probes:
  - name: packed-quickstart
    run: node apps/docs/src/check-readme-quickstart.mjs ../readme-screenshots-verified
    transcript: receipts/evidence/readme-quality/verified-quickstart.txt
  - name: quickstart-structure
    run: node --test packages/cypher/scripts/readme-quickstart.test.mjs
    transcript: receipts/evidence/readme-quality/verified-quickstart-regressions.txt
  - name: readme-links
    run: node packages/cypher/scripts/check-readme-links.mjs
    transcript: receipts/evidence/readme-quality/verified-links.txt
  - name: readme-link-regressions
    run: node --test packages/cypher/scripts/check-readme-links.test.mjs
    transcript: receipts/evidence/readme-quality/verified-link-regressions.txt
  - name: repository-tests
    run: pnpm test
    transcript: receipts/evidence/readme-quality/verified-tests.txt
---

## Interpretation

The repository and npm READMEs are two surfaces for the same package. The
repository gives contributor context; the npm page gives the consumer quickstart.
Both Cypher READMEs preserve the approved copy: the root uses reference badges,
and both wrap the image attributes. The gallery caption starts an HTML block so
CommonMark recognizes the multiline image. The npm README gives the gallery its
own Themes section. The Argus pages change seven punctuation marks, rewrap one
paragraph, and have no relative link destinations to replace.

## Decision

The browser probe compares the complete Quickstart sections before running the
root example. The next level-two Markdown heading ends Quickstart; the image
does not. The parser joins heading text across inline formatting, and rejects
duplicate Quickstart headings and raw HTML other than complete comments. It
requires exactly three fenced blocks in order: bash, ts, tsx. It sees alternate
fences and indented code, so neither can silently add a fourth example. The npm
Themes section allows the image but rejects Markdown code blocks. The Vite
consumer is outside the checkout and uses the packed Cypher tarball instead of
the registry's previous release. No export map or dependency was changed.

Cypher's package-level Turbo test config includes the root README. The existing
default inputs already cover the package README and generated facts. This keeps
README-only edits from replaying stale count assertions.

The link check tests PNG and SVG assets in the checkout before merge rather
than allowing their HTTP 404s. A push to main tests those same URLs over HTTPS.
Remote destinations require HTTP 200 and images require an image MIME type.
For npm package landing pages, the checker requests the matching public registry
record instead: npm's human-facing site blocks automated requests. The record
must return HTTP 200 with a JSON `name` equal to the linked package name and
`dist-tags.latest` pointing to an entry in `versions`. A fully unpublished
package can retain its registry record but does not pass the version check.
The badge still points to the human-facing page; no failed request is allowlisted.

## Invariants

- Both quickstarts match, the npm README is packed, and the button uses theme tokens.
  probe: `node apps/docs/src/check-readme-quickstart.mjs ../readme-screenshots-verified`
- Extra code, raw HTML code, and reordered examples fail even if both READMEs
  contain the same change. Formatted duplicate headings and npm gallery code
  blocks also fail.
  probe: `node --test packages/cypher/scripts/readme-quickstart.test.mjs`
- The root README's counts and the npm README's theme count match the generated
  facts. The package draft does not make a numeric UI-module claim.
  probe: `pnpm -C packages/cypher exec vitest run src/tokens/readme-facts.test.ts`
- Registry records must identify the named npm package and its latest version.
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
  with the formatted copy, including the matching npm registry record. All eight
  focused tests passed, including a tombstone and a dangling `latest` tag.
- The controls transcript records four failures: a missing import, a wrong
  count, an ordinary HTTP 404, and a nonexistent package name (registry 404).
  Each check passed again on the unchanged copy. The link controls mutated
  one URL at a time in disposable copies, not in the working checkout.
- `receipts/evidence/readme-quality/review-controls.txt` records the old gaps:
  the tombstone and dangling tag were accepted, a broken npm README import
  still rendered the root example, and a wrong root count replayed a cache hit.
  The revised checks reject those cases and pass again on the untouched inputs.
  A changed npm theme count also invalidates the cache and fails the assertion.
- `receipts/evidence/readme-quality/quickstart-structure.txt` compares the old
  fence matcher with the structural check. Extra tilde and backtick fences,
  indented code, and reordered blocks fail parity when only the npm README
  changes and fail structural validation when both READMEs contain the same
  mutation. The untouched drafts pass and render from the tarball.

- `receipts/evidence/readme-quality/boundary-controls.txt` shows that the
  previous checker accepted a fence after the npm gallery, matching raw HTML
  code, and a formatted duplicate heading with a broken fence. The new checker
  rejects each mutation and accepts the untouched copy again. The gallery case
  covers both the previous and the approved gallery layouts.

- CommonMark plus GFM produced equal whitespace-normalized HTML for each Cypher
  README before and after reflow, and the Quickstart sections stayed byte-identical.
  The rewrapped Argus Base README also rendered to equal normalized HTML.
- The five recorded probes retain their commands and exit codes. The transcripts
  wrap long output and omit machine-specific paths; the suite log is excerpted.
  The four added README checks took 8.819 seconds locally with Chromium already
  installed. Hosted CI time and artifact upload remain unmeasured.

## Accepted risks

The registry record proves package identity and availability, not that npm's
interactive page will load for every reader or automated client. The three
new raw image URLs will only be verifiable over HTTPS once on main.

## Confidence

The packed quickstart compiles the documented CSS. Both viewport samples show
real computed differences: a `4px` radius and `#1f4fd8` accent in `riso-proof`
versus `999px` and `#2352c8` in `core`. This does not measure a hosted CI run.

## Reviewer Guidance

Review the Quickstart section boundaries, the npm gallery control, and the
equal-but-invalid controls, as well as the Turbo inputs and registry cases.
Confirm that the pull request uses checkout images, that main uses live URLs
after merge, and that the hosted run uploads four quickstart screenshots.
Record the hosted duration when that job runs; the transcript times only local
execution with existing browser binaries and a warm dependency cache.
