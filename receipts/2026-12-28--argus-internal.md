---
slice: argus-internal
branch: fix/argus-lightbox-internal
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
kind: fix
control:
  base: 74650b96815c86b644200e9744910490702d461d
  head: 7f313ada5ff2a7deb04566173fc619b8be87c651
  run: "set -o pipefail; node --test --test-name-pattern='other than Cypher|more than one release|only one Cypher|private package' scripts/release-npm.test.mjs | awk '!NF{done=1} !done'"
  base_transcript: receipts/evidence/argus-internal/base.txt
  head_transcript: receipts/evidence/argus-internal/head.txt
files:
  - .changeset/argus-internal.md
  - .github/ISSUE_TEMPLATE/bug.yml
  - .github/workflows/publish.yml
  - CONTRIBUTING.md
  - README.md
  - SECURITY.md
  - apps/docs/src/check-readme-quickstart.mjs
  - docs/NPM-RELEASE.md
  - docs/PUBLIC-EXPORT.md
  - packages/argus-base/package.json
  - packages/argus/README.md
  - packages/argus/package.json
  - packages/cypher/package.json
  - packages/cypher/tsdown.config.ts
  - pnpm-lock.yaml
  - pnpm-workspace.yaml
  - receipts/2026-12-28--argus-internal.md
  - receipts/evidence/argus-internal/base.txt
  - receipts/evidence/argus-internal/head.txt
  - scripts/probe-release-guards.py
  - scripts/release-npm.mjs
  - scripts/release-npm.test.mjs
depends_on: []
supersedes: []
gate_config:
  - .github/workflows/publish.yml
risk_surface:
  tier: full
  full_paths: []
probes:
  - name: release-boundary
    run: "set -o pipefail; node --test --test-name-pattern='other than Cypher|more than one release|only one Cypher|private package' scripts/release-npm.test.mjs | awk '!NF{done=1} !done'"
    transcript: receipts/evidence/argus-internal/head.txt
---

## Interpretation

In `butshouldwe/cypher`, installing Cypher should not install a second copy
of its lightbox. Release only Cypher. Keep the two private workspaces, their
tests and their demos. Leave existing npm versions available to older apps.

## Decision

Keep the existing bundle rule. Move Argus to a workspace development
dependency so the build uses local sources and the installed package has
no runtime edge to Argus. Replace the quickstart's local tarball override
with an assertion on the three dependency fields that could install it.

Limit pack and stage to one Cypher entry. Keep the manifest array and
checksums so the artifact format stays the same. Check privacy on the
workflow's actual targets. Quality still checks all three builds for
undeclared imports, even though Publish checks only Cypher.

## Invariants

- Pack and stage reject extra targets. A private package cannot enter the
  release list. Staging tests substitute a local npm fixture.
  probe: `node --test scripts/release-npm.test.mjs`
  red: `node --test --test-name-pattern='other than Cypher|more than one release|only one Cypher|private package' scripts/release-npm.test.mjs`
  expect: "pack refuses a public package other than Cypher"

## Verification

- `node --test scripts/release-npm.test.mjs`: 41 passed. With the new tests
  against the base release script, three focused assertions failed and the
  existing private-package check passed. All four passed with the change.
  The transcripts omit stack traces and preserve the test exit status.
- `python3 scripts/probe-release-guards.py`: all 31 mutations triggered their
  named assertions. In a disposable copy, replacing Cypher with Argus in
  the workflow failed the policy test with “packages/argus is private”.
- `node scripts/release-npm.mjs pack` with repository butshouldwe/cypher and
  packages/cypher produced 1,430 files at both revisions. Comparing extracted
  bytes found only package.json changed. All 360 JavaScript files and 345
  declarations matched; the only Argus package name in those files was in
  a comment. The exports map matched too.
- `node apps/docs/src/check-readme-quickstart.mjs` with the new assertion
  caught Argus 0.1.4 on the base manifest. A separate npm install of the
  candidate tarball outside the workspace contained no Argus in the lock
  or installed tree. Strict TypeScript and Vite passed. Chromium and WebKit
  opened LightboxV2 at 375 and 1280 pixels. Escape returned focus to the
  opener, and the Close button dismissed the reopened dialog.
- `node scripts/check-undeclared-imports.mjs` from the installed package
  found every bare JavaScript import declared. Local release inspection
  reported staged=0, skipped=0 and dry_run=true.

## Accepted risks

- Maintainers: `scripts/release-npm.test.mjs` replaces multi-package order
  and partial-success assertions with single-package checks and explicit
  rejection of multiple entries. Integrity, stage IDs, error handling and
  skip behavior remain covered. The release list is intentionally narrower.
- Maintainers: `apps/docs/src/check-readme-quickstart.mjs` no longer checks
  for a sibling tarball. It rejects an installed dependency instead.
- Old Cypher releases still require their published Argus versions. This
  patch does not change the registry or remove either workspace.

## Confidence

The package comparison covers all shipped files, and the external app tests
real resolution and interaction. The local checks do not prove hosted CI,
Chromatic approval or registry permissions.

## Reviewer Guidance

Check the packed runtime fields separately from devDependencies. Verify the
release manifest has only Cypher, then exercise the packed lightbox without
workspace links. No version bump or publication is part of this change.
