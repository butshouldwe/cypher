---
slice: storybook-story-ci
branch: ci/storybook-story-tests
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
kind: ci
files:
  - .changeset/living-mark-warning.md
  - .fallowrc.jsonc
  - .github/workflows/quality.yml
  - apps/docs/package.json
  - apps/docs/src/AIWorkflow.mdx
  - apps/docs/src/check-living-mark.mjs
  - apps/docs/src/living-mark-consumer.mjs
  - apps/docs/story-failures.mjs
  - apps/docs/story-reporter.mjs
  - apps/docs/story-setup.mjs
  - apps/docs/vitest.config.ts
  - packages/cypher/src/components/brand/living-mark.tsx
  - packages/cypher/src/components/expressive/event-horizon.stories.tsx
  - packages/cypher/src/components/media/lightbox-v2.stories.tsx
  - packages/cypher/src/components/media/lightbox.stories.tsx
  - packages/cypher/src/components/ui/alert-dialog.stories.tsx
  - packages/cypher/src/components/ui/calendar.stories.tsx
  - packages/cypher/src/components/ui/command-palette.stories.tsx
  - packages/cypher/src/components/ui/context-menu.stories.tsx
  - packages/cypher/src/components/ui/dropdown-menu.stories.tsx
  - packages/cypher/src/components/ui/form-lockup.stories.tsx
  - packages/cypher/src/components/ui/toast.stories.tsx
  - receipts/2026-12-22--storybook-story-ci.md
  - receipts/evidence/storybook-story-ci/living-mark.txt
  - receipts/evidence/storybook-story-ci/stories.txt
depends_on: []
supersedes: []
gate_config:
  - .github/workflows/quality.yml
risk_surface:
  tier: full
  full_paths:
    - .github/workflows/quality.yml
probes:
  - name: living-mark
    run: 'node apps/docs/src/check-living-mark.mjs development && node apps/docs/src/check-living-mark.mjs production'
    transcript: receipts/evidence/storybook-story-ci/living-mark.txt
  - name: stories
    run: 'set -o pipefail; CI=true pnpm -C apps/docs test:stories 2>&1 | awk ''/Test Files|  Tests |^axe |^Expected failure|stories; expected/{print}'''
    transcript: receipts/evidence/storybook-story-ci/stories.txt
---

## Interpretation

Target repository: `butshouldwe/cypher`. Every pull request should run each
Storybook story in Chromium, and a broken story should turn the check red.
Before this change, 37 of 632 stories failed in Chromium and no job ran them.

## Decision

A separate job in `.github/workflows/quality.yml` runs the stories. It has
read-only permissions, the same pinned actions as the other jobs and a limit of
15 minutes. The unit tests stay free of a browser.

`LivingMark` read a Node global that browsers do not have. It now reads the
development flag of the application that uses it. Defining the global in the
test setup was rejected, because that hides the fault from the tests and leaves
the warning in production builds.

One story fails because of a real component bug: Command Palette search does
not filter grouped commands. `apps/docs/story-failures.mjs` names that story.
The job fails if the story breaks in another way, passes or is removed, and it
does not accept a second entry. Skipping the story was rejected, because a skip
hides both a new fault and the repair.

## Invariants

Both probes run from the repository root after `pnpm install`, a build of
`packages/cypher` and a Chromium install.

- `LivingMark` renders without a `process` global, and warns about a missing
  name in development only.
  probe: `node apps/docs/src/check-living-mark.mjs development && node apps/docs/src/check-living-mark.mjs production`
- Every story renders in Chromium and its play function passes, except the one
  named failure.
  probe: `CI=true pnpm -C apps/docs test:stories`

## Verification

- `receipts/evidence/storybook-story-ci/living-mark.txt`: one warning in
  development, none in production, exit 0.
- `receipts/evidence/storybook-story-ci/stories.txt`: 632 stories in 168 files,
  one expected failure, exit 0.
- Five controls each exit 1: a wrong assertion, a render error in the listed
  story, no stories collected, a missing listed story and an unexpected pass.
- With the earlier `LivingMark` put back, the production check fails and all 8
  of its stories fail.

## Accepted risks

- Cypher maintainers: browser axe findings are reported and do not fail the
  job. There are 28 today, 20 of them color contrast.
- Cypher maintainers: Command Palette search stays broken until a separate
  change repairs it.
- Cypher maintainers: the expected failure depends on the order of Vitest 4
  failure hooks and on its message text. A changed message turns the job red.
- Cypher maintainers: an application whose bundler does not supply
  `import.meta.env.DEV` no longer sees the `LivingMark` warning.

## Confidence

The evidence covers local runs of the same commands as the job. It does not
show the run time or the result on a GitHub runner. The first pull request run
shows both.

## Reviewer Guidance

Please check the new job in `.github/workflows/quality.yml`,
`apps/docs/story-setup.mjs` and `apps/docs/story-reporter.mjs`. Together they
decide what can turn the check red.
