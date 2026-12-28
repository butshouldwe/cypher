---
slice: interaction-benchmarks
branch: perf/update-benchmarks
pr: 0
repository: butshouldwe/cypher
created: 2026-12-28
files:
  - packages/cypher/test/perf/README.md
  - packages/cypher/test/perf/interactions.bench.tsx
  - packages/cypher/test/perf/manifest.json
  - packages/cypher/tsconfig.test.json
  - packages/cypher/vitest.config.ts
  - receipts/2026-12-28--interaction-benchmarks.md
  - receipts/evidence/interaction-benchmarks/inventory.txt
depends_on:
  - receipts/2026-11-29--codspeed-benchmarks.md
supersedes: []
gate_config:
  - packages/cypher/vitest.config.ts
  - packages/cypher/tsconfig.test.json
probes:
  - name: benchmark-inventory
    run: 'set -o pipefail; cd packages/cypher && node_modules/.bin/vitest bench --run --no-color | grep -F " - test/perf/"'
    transcript: receipts/evidence/interaction-benchmarks/inventory.txt
---

## Interpretation

The existing butshouldwe/cypher benchmarks cover mounting and unmounting.
They cannot say how much work an already open palette does when someone types,
or how a class override affects existing labels. Add report-only update cases
without changing the published package, workflow or budgets.

## Decision

Measure updates to a streaming reply, palette, table, bar chart and badge row,
plus a batch of direct calls to the exported class merger. Keep their manifest
separate from the list that determines bundle and commit ceilings. Use fresh
fixtures rather than alternating operations that would also time the reset.

Validate work by counting output changes instead of comparing noisy durations.
Each case requires the same no-change diagnostic when it skips the action,
then runs the timed callback on two input sizes and checks the final output.

## Invariants

- The interaction suite rejects a no-op, checks the visible result and requires
  more changed output on the larger fixture before measuring it.
  probe: `pnpm -C packages/cypher exec vitest bench --run interactions`

## Verification

- `packages/cypher/test/perf/manifest.json`: at `5c1bde83d895ea34c28ba00a1d2107aa1fa0b957`,
  `pnpm -C packages/cypher exec vitest bench --run` with JSON reporting
  returned 11 mount cases. The first streaming fixture without an update failed
  collection with `StreamingText: no output changed`.
- `receipts/evidence/interaction-benchmarks/inventory.txt` lists the 17 cases from
  the same benchmark files before the rebase onto `74650b96`. Ten full runs with independent
  JSON reports returned every case each time. Even the smallest range of run
  medians exceeded 15% of its median on the shared host. Local wall time is
  advisory, not a simulation result or a baseline for other environments.
- `pnpm lint` passed with seven delta warnings, four in the new suite.
  `pnpm format:check`, `pnpm typecheck`, `pnpm test`,
  `pnpm -C packages/cypher size` and `pnpm publish:check` passed.
  Cypher reported 4,065 passing tests. The separate test project includes
  paths outside its composite file list; after building dependencies,
  `pnpm -C packages/cypher exec tsc --noEmit -p tsconfig.test.json --composite false --rootDir ../..`
  checked the benchmark files successfully.

## Accepted risks

- The chart includes synthetic observer and timer delivery, not browser layout,
  paint or a real debounce wait. The badge update includes React work.
- Plain Vitest 4 uses Tinybench task hooks. The simulation plugin uses suite
  hooks instead. The latter path was inspected but not measured locally.
  Confirm sample boundaries on runner upgrades and collect independent
  simulation reports before considering any blocking check.

## Confidence

The local runs establish discovery, work scaling and the spread of the chosen
workloads. They do not establish user latency, hosted repeatability or the
speedup of any future implementation.

## Reviewer Guidance

Replace a header click with a no-op in a disposable copy and check for the
DataTable diagnostic. Inspect the per-invocation hooks: mount, baseline
geometry and cleanup must remain outside the timed callback.
