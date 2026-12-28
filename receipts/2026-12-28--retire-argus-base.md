---
slice: retire-argus-base
branch: chore/retire-argus-base
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
files:
  - .fallowrc.jsonc
  - .github/ISSUE_TEMPLATE/bug.yml
  - .github/workflows/quality.yml
  - .public-export-exclude
  - AGENTS.md
  - CONTRIBUTING.md
  - README.md
  - apps/argus-base-demo/.storybook/main.ts
  - apps/argus-base-demo/.storybook/preview.ts
  - apps/argus-base-demo/package.json
  - apps/argus-base-demo/src/demo.css
  - apps/argus-base-demo/src/gallery.stories.tsx
  - apps/argus-base-demo/src/gallery.tsx
  - apps/argus-base-demo/src/plates.ts
  - apps/argus-base-demo/tsconfig.json
  - apps/docs/visual/probe.py
  - apps/docs/visual/run.mjs
  - docs/CHROMATIC.md
  - docs/NPM-RELEASE.md
  - docs/VISUAL-CHECK.md
  - packages/argus-base/CHANGELOG.md
  - packages/argus-base/LICENSE
  - packages/argus-base/README.md
  - packages/argus-base/oxlint.config.ts
  - packages/argus-base/package.json
  - packages/argus-base/src/composition.test.tsx
  - packages/argus-base/src/independence.test.ts
  - packages/argus-base/src/index.ts
  - packages/argus-base/src/internal/context.ts
  - packages/argus-base/src/internal/deep-link.test.ts
  - packages/argus-base/src/internal/deep-link.ts
  - packages/argus-base/src/internal/filmstrip-constants.ts
  - packages/argus-base/src/internal/filmstrip-engine.test.ts
  - packages/argus-base/src/internal/filmstrip-engine.ts
  - packages/argus-base/src/internal/filmstrip-math.test.ts
  - packages/argus-base/src/internal/filmstrip-math.ts
  - packages/argus-base/src/internal/gesture-constants.ts
  - packages/argus-base/src/internal/gesture-context.ts
  - packages/argus-base/src/internal/gesture-engine.test.ts
  - packages/argus-base/src/internal/gesture-engine.ts
  - packages/argus-base/src/internal/gesture-integration.test.tsx
  - packages/argus-base/src/internal/gesture-math.test.ts
  - packages/argus-base/src/internal/gesture-math.ts
  - packages/argus-base/src/internal/render-slot.tsx
  - packages/argus-base/src/internal/use-aperture.test.tsx
  - packages/argus-base/src/internal/use-aperture.ts
  - packages/argus-base/src/internal/use-filmstrip.test.tsx
  - packages/argus-base/src/internal/use-filmstrip.ts
  - packages/argus-base/src/internal/use-gesture-engine.ts
  - packages/argus-base/src/parts/Caption.test.tsx
  - packages/argus-base/src/parts/Caption.tsx
  - packages/argus-base/src/parts/Close.tsx
  - packages/argus-base/src/parts/Filmstrip.test.tsx
  - packages/argus-base/src/parts/Filmstrip.tsx
  - packages/argus-base/src/parts/Media.test.tsx
  - packages/argus-base/src/parts/Media.tsx
  - packages/argus-base/src/parts/Next.tsx
  - packages/argus-base/src/parts/Previous.test.tsx
  - packages/argus-base/src/parts/Previous.tsx
  - packages/argus-base/src/parts/Root.test.tsx
  - packages/argus-base/src/parts/Root.tsx
  - packages/argus-base/src/parts/Trigger.test.tsx
  - packages/argus-base/src/parts/Trigger.tsx
  - packages/argus-base/src/parts/Viewer.test.tsx
  - packages/argus-base/src/parts/Viewer.tsx
  - packages/argus-base/src/types.test.ts
  - packages/argus-base/src/types.ts
  - packages/argus-base/tsconfig.app.json
  - packages/argus-base/tsconfig.json
  - packages/argus-base/tsconfig.lib.json
  - packages/argus-base/tsconfig.test.json
  - packages/argus-base/tsdown.config.ts
  - packages/argus-base/vitest.config.ts
  - packages/argus-base/vitest.setup.ts
  - packages/argus/src/parts/filmstrip.tsx
  - packages/cypher/scripts/check-readme-links.mjs
  - pnpm-lock.yaml
  - pnpm-workspace.yaml
  - receipts/2026-12-28--retire-argus-base.md
  - receipts/evidence/retire-argus-base/lint.txt
  - scripts/lint-changed.mjs
  - scripts/lint-changed.test.mjs
depends_on: []
supersedes: []
gate_config:
  - .github/workflows/quality.yml
risk_surface:
  tier: full
  full_paths: []
probes:
  - name: lint
    run: node --test scripts/lint-changed.test.mjs
    transcript: receipts/evidence/retire-argus-base/lint.txt
---

## Interpretation

The maintainers of `butshouldwe/cypher` retired the native dialog experiment.
Remove its workspace and demo without changing what applications install
from Cypher. Leave earlier npm versions available and in advisory scope.

## Decision

Keep the internal Argus lightbox and its demo. Build only Argus for the visual
check. Keep runtime import checks for both remaining library builds. Drop the
removed README from the link checker, not the checks on the other documents.
The lockfile loses only the two workspace importers. No release is needed.

Cypher remains a required strict lint target. Discover other strict packages
by their config rather than naming a retired library. Argus keeps its regular
lint script. The new test fixture uses the same shared config as Cypher.

The release guide distinguishes staging from npm approval with 2FA.
The Chromatic guide links to the current Storybook.

The README points to the final source and npm. The security policy still
covers published versions. The frozen `evals/__fixtures__/pr-06/entries.test.mjs.txt`
records an earlier source tree. Prior receipts and transcripts describe past runs.

## Invariants

- A floating promise in a second strict package fails lint. An unreadable
  policy must not count as a successful check.
  probe: `node --test scripts/lint-changed.test.mjs`

## Verification

- `node --test scripts/lint-changed.test.mjs` passed all six tests. With the
  fixture and old package list, the first test got exit 0 instead of 1.
- `pnpm install --lockfile-only --offline` regenerated the workspace lock.
  Both YAML documents match the base after removing only the two importers.
- `node scripts/release-npm.mjs pack` packed Cypher from the base and the
  working tree after building each. The archives matched byte for byte.
  Base: `e30cc07a227b53b9ad32c2e6e5f26d9310eeb1f6`.
  SHA-256: `a11fc2be91471eff2a76ed560d45d6688df8a2a114309c5c664decf833ddaefe`.
- `node packages/cypher/scripts/check-readme-links.mjs` passed 15/15 destinations.
- `node --test scripts/release-npm.test.mjs` passed all 41 tests.
- `scripts/check-undeclared-imports.mjs` passed in Argus and Cypher.
- `git diff --name-only` against the base shows only a comment change in
  Argus and a README checker edit in Cypher. No changeset or release.

## Accepted risks

Maintainers: `scripts/lint-changed.test.mjs` replaces the retired package
with a fixture. Both the diagnostic and invalid config checks remain.
The tests below cover only the retired implementation. They leave with its
source, not with any product behavior still in Cypher:

- `packages/argus-base/src/composition.test.tsx`
- `packages/argus-base/src/independence.test.ts`
- `packages/argus-base/src/internal/deep-link.test.ts`
- `packages/argus-base/src/internal/filmstrip-engine.test.ts`
- `packages/argus-base/src/internal/filmstrip-math.test.ts`
- `packages/argus-base/src/internal/gesture-engine.test.ts`
- `packages/argus-base/src/internal/gesture-integration.test.tsx`
- `packages/argus-base/src/internal/gesture-math.test.ts`
- `packages/argus-base/src/internal/use-aperture.test.tsx`
- `packages/argus-base/src/internal/use-filmstrip.test.tsx`
- `packages/argus-base/src/parts/Caption.test.tsx`
- `packages/argus-base/src/parts/Filmstrip.test.tsx`
- `packages/argus-base/src/parts/Media.test.tsx`
- `packages/argus-base/src/parts/Previous.test.tsx`
- `packages/argus-base/src/parts/Root.test.tsx`
- `packages/argus-base/src/parts/Trigger.test.tsx`
- `packages/argus-base/src/parts/Viewer.test.tsx`
- `packages/argus-base/src/types.test.ts`
- `packages/argus-base/tsconfig.test.json`

## Confidence

The package comparison covers the archive itself, including maps and types.
It does not establish visual parity, hosted CI results or publication.

## Reviewer Guidance

Compare the packed files independently. Check the strict package selection
and the two workspace deletions against the lockfile. Compare Storybook
against the base with `pnpm visual:check --base e30cc07a`. The lockfile
change should select every eligible capture. No visual changes are intended.
