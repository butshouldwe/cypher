---
slice: chromium-commits
branch: test/chromium-commits
pr: 0
repository: butshouldwe/cypher
created: 2027-01-01
files:
  - apps/docs/layout-commits.browser.test.tsx
  - apps/docs/package.json
  - apps/docs/vitest.config.ts
  - packages/cypher/test/perf/README.md
  - packages/cypher/test/perf/manifest.json
  - pnpm-lock.yaml
  - receipts/2027-01-01--chromium-commits.md
  - receipts/evidence/chromium-commits/counts.txt
depends_on: []
supersedes: []
gate_config:
  - apps/docs/vitest.config.ts
probes:
  - name: counts
    run: pnpm -C apps/docs test:commits
    transcript: receipts/evidence/chromium-commits/counts.txt
---

## Interpretation

The jsdom performance gate in `butshouldwe/cypher` does not perform layout.
Count the additional work triggered by real measurements and scrolling, not
elapsed milliseconds or calls to render functions.

## Decision

Run the existing Chromium configuration without the story renderer first,
then run the stories as before. Each isolated root must commit on mount and
again on interaction. Check the plot width or scroll position and button,
then wait for quiet before reading the total. See the
[scenario rationale](../packages/cypher/test/perf/README.md#chromium-layout-commits).

## Invariants

- Each case settles at both widths and stays within its manifest ceiling.
  probe: `pnpm -C apps/docs test:commits`
- In the disposable copy described below, with the old chart files:
  red: `pnpm -C apps/docs test:commits -t TimeSeries` expect: "Maximum update depth exceeded"

## Verification

- `pnpm -C apps/docs test:commits` ran ten times with React 19.3.1 and bippy
  0.7.3. [One more run](evidence/chromium-commits/counts.txt) omits the checkout
  prefix and package manager environment warnings. No sample needed a margin.

| Root | px | Commits in run order |
| --- | --- | --- |
| CypherTimeSeriesChart | 375 | 5, 5, 5, 5, 5, 5, 5, 5, 5, 5 |
| CypherTimeSeriesChart | 1280 | 6, 6, 6, 6, 6, 6, 6, 6, 6, 6 |
| CypherBarChart | 375 | 4, 4, 4, 4, 4, 4, 4, 4, 4, 4 |
| CypherBarChart | 1280 | 4, 4, 4, 4, 4, 4, 4, 4, 4, 4 |
| Conversation | 375 | 3, 3, 3, 3, 3, 3, 3, 3, 3, 3 |
| Conversation | 1280 | 3, 3, 3, 3, 3, 3, 3, 3, 3, 3 |

Local Vitest durations in seconds:
6.14, 6.37, 8.30, 6.17, 6.08, 6.13, 6.11, 6.05, 6.20, 5.99.
The median was 6.135 s. CI reports this invocation separately inside the
Storybook job. It does not use a duration threshold.

For the #144 control, unpack the proposed revision in an empty directory.
From the repository, overlay these two blobs in that copy only:

```sh
old=1b688df31229126c65d50192925c6118d0bec670
charts=packages/cypher/src/components/charts
git archive "$old" "$charts/chart-frame.tsx" "$charts/fit-row-labels.ts" | tar -x -C "$copy"
```

After a frozen install and Argus build in the copy, with Chromium installed:

```text
pnpm -C packages/cypher exec vitest run src/perf/
Tests  14 passed (14)
pnpm -C apps/docs test:commits
Tests  2 failed | 4 passed (6)
```

Both time-series widths failed in `measure` with "Maximum update depth
exceeded". The existing Fractional Hours story also targets this bug; the
new suite checks bounded work even when the plot eventually renders.
Zero ceilings rejected all six cases. Continually updating Conversation
failed to settle after 33 commits; ignoring its root failed with zero commits.

- `pnpm -C packages/cypher pack` after building produced 1,453 regular files.
  Scanning each name and decompressed payload case-insensitively found zero
  occurrences of bippy, including in the package manifest. The dependency
  belongs only to the private docs workspace's devDependencies.

- `pnpm lint` passed with warnings. `pnpm format:check`, `pnpm typecheck`,
  `pnpm test` (4,171 library tests), `pnpm -C packages/cypher size` and
  `pnpm publish:check` passed. The focused story command ran all six checks
  before the 16 time-series and bar stories (zero axe violations).

## Accepted risks

The quiet window covers the current resize debounce, not arbitrary future
timers. React's internal hook can change. Missing commits fail the test
rather than silently establishing a lower baseline.

## Confidence

All ten invocations agreed at both viewports. These are development roots
in Chromium, not production timings or evidence about other browsers.

## Reviewer Guidance

Repeat the two commands above in the disposable copy, then repeat the clean
suite using the loop in the performance guide. Compare counts, not run times.
