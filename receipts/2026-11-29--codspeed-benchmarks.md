---
slice: codspeed-benchmarks
pr: 0
repository: butshouldwe/cypher
created: 2026-11-29
files:
  - .github/workflows/chromatic-argus.yml
  - .github/workflows/chromatic.yml
  - .github/workflows/privacy-text-publish.yml
  - .github/workflows/privacy-text.yml
  - .github/workflows/privacy.yml
  - .github/workflows/quality.yml
  - .github/workflows/refresh-lockfile.yml
  - packages/cypher/package.json
  - packages/cypher/test/perf/README.md
  - packages/cypher/test/perf/hot-components.bench.tsx
  - packages/cypher/tsconfig.test.json
  - packages/cypher/vitest.config.ts
  - pnpm-lock.yaml
  - receipts/2026-11-29--codspeed-benchmarks.md
  - receipts/evidence/codspeed-benchmarks/plain-vitest.txt
depends_on:
  - receipts/2026-11-27--perf-counts-budgets.md
supersedes: []
gate_config:
  - .github/workflows/chromatic-argus.yml
  - .github/workflows/chromatic.yml
  - .github/workflows/privacy-text-publish.yml
  - .github/workflows/privacy-text.yml
  - .github/workflows/privacy.yml
  - .github/workflows/quality.yml
  - .github/workflows/refresh-lockfile.yml
probes:
  - name: plain-vitest-benchmark-inventory
    run: set -o pipefail; cd packages/cypher && node_modules/.bin/vitest bench --run --no-color | grep -F " - test/perf/hot-components.bench.tsx > "
    transcript: receipts/evidence/codspeed-benchmarks/plain-vitest.txt
---

## Interpretation

Target: `butshouldwe/cypher`, previously private CI on the public repository.
Speed is report-only (D15); the render-count and byte budgets are still gates.
Use a single repository runner override with `ubuntu-latest` as fallback (D16).

## Decision

The runner-only commit replaces nine expressions across seven workflows and
removes the obsolete private-runner comments. Privacy has two expressions, as
does refresh-lockfile. The second commit adds only the CodSpeed job to the
workflow diff. It uses Quality's runner expression and an independent job so a
CodSpeed action setup, measurement or upload failure cannot fail the required
`Lint, types, tests, size` job. The job uses pull-request and main-push events,
job-scoped OIDC, no static token and `mode: simulation`.

The closed benchmark suite measures React mount/unmount work in jsdom, with
16 component instances or (for CommandPalette and TableOfContents) 16 rows or
links in one surface. It is outside the package source/exports census. Local
Vitest 4 does not run suite hooks in bench mode; the suite checks actual output
at collection using the exact benchmark callback, without timing its assertion.

## Invariants

- The Vitest suite validates the closed manifest and single-to-batch DOM scaling
  without requiring a CodSpeed runner or credentials.
  probe: `pnpm -C packages/cypher exec vitest bench --run`
- No change to the required Quality job's steps, the hot-component manifest or
  `publish.yml`. No ruleset, runner-variable or service setting is changed here.

## Verification

Base `c877bfd4db905e7159c61b643180502df6609960`: `pnpm test` passed all 13 Turbo
tasks; `pnpm -C packages/cypher exec vitest bench --run` exited 1 (`No benchmark
files found`). On implementation `2ffa8558ee435122efbdbf01b2b23b846ddc932f`:

- `pnpm -C packages/cypher exec vitest bench --run --outputJson <file>` exited 0.
  Read the JSON report, required one sampled benchmark per group, and compared
  the sorted group names against the unchanged manifest. The 11 on both sides:
  Badge, Button, CommandPalette, ErrorState, Field, PromptInput, ScrollProgress,
  Skeleton, StreamingText, TableOfContents, ThinkingIndicator.
- A repeat with the installed Vitest binary passed all 11 groups; see
  [the summary excerpt](evidence/codspeed-benchmarks/plain-vitest.txt).
- In a disposable copy, replaced only `const large = fixture(batchSize)` with
  `const large = fixture(1)`. Vitest exited 1: `Benchmark output did not scale`.
  All 11 names above reported `expected 16, rendered 1`. The unmodified suite
  ran with no CodSpeed credentials; no timing baselines or thresholds are stored.
- `pnpm install --frozen-lockfile` passed. Exact plugin `6.1.1` was published
  2026-11-06, outside pnpm's 1-day default minimum release age. No policy
  exception was added; Vitest was already locked to `4.1.10`.
- Local Quality commands passed: release/lint regression suites, lint,
  formatting, theme contract and regression suite, generated token and output
  parity, typecheck and its file-count floor, `pnpm test`, Size Limit, package
  publish checks and the public export scan. Used the installed pinned
  Gitleaks 8.21.2 instead of its GitHub Actions download step. Also passed
  explicit `tsc --noEmit -p tsconfig.test.json` in `packages/cypher` and 46
  privacy tests (`python3 -B -m unittest scripts/test_privacy_scan.py
  scripts/test_privacy_gates.py scripts/test_thread_status.py`).
- `git grep` for the retired Jog fallback had no matches (exit 1). Parsed YAML
  and compared the workflows against the runner-only transformation and the
  separate CodSpeed job.
  GitHub's active required contexts were `Lint, types, tests, size`, `Privacy
  scan`, and `Privacy text (thread)`; none was added or changed.
- `pnpm --filter '@cypher/docs...' build` passed on base and implementation.
  Loaded each static build's story index and resolved effective `chromatic`
  parameters in Chromium via Storybook's prepared story store. Both builds had
  exactly 57 snapshot-enabled stories out of 621 (identical enabled IDs and
  identical full story ID sets). This counts capture candidates before modes,
  browsers, viewports or TurboSnap selection. No Chromatic upload was made.

## Accepted risks

- The repository is reported to set `CI_RUNNER` to `ubuntu-latest` and
  allow `CodSpeedHQ/action@*`. The workflow still pins `v5.8.0` by full SHA.
  Service enablement and hosted OIDC/upload behavior remain unverified.
- The benchmarks do not measure browser layout, paint, CSS scroll timelines,
  or interaction latency. They report a small, fixed mount/unmount workload.

## Confidence

The local suite proves discovery, manifest parity and the scaling check.
Workflow isolation was verified structurally, not with a live upload failure.

## Reviewer Guidance

Check that CodSpeed stays a sibling job, with no dependency in either
direction, and that its OIDC grant remains job-scoped. Do not require the new
status check. Verify the first hosted main and pull-request reports once
CodSpeed is enabled.
