---
slice: speed-gate
branch: ci/speed-gate
pr: 0
repository: butshouldwe/cypher
created: 2026-12-31
files:
  - .github/workflows/quality.yml
  - packages/cypher/test/perf/README.md
  - packages/cypher/test/perf/simulation.json
  - receipts/2026-12-31--speed-gate.md
  - receipts/evidence/speed-gate/comparison.txt
  - receipts/evidence/speed-gate/measurements.csv
  - scripts/speed_gate.py
  - scripts/test_speed_gate.py
depends_on:
  - receipts/2026-12-28--interaction-benchmarks.md
supersedes: []
gate_config:
  - .github/workflows/quality.yml
probes:
  - name: speed-comparison
    run: python3 -B -m unittest -v scripts/test_speed_gate.py
    transcript: receipts/evidence/speed-gate/comparison.txt
---

## Interpretation

In `butshouldwe/cypher`, a successful upload did not establish that a change
stayed inside a performance budget. The job could also fail without failing
Quality. The desired check must cover both measurement and comparison.

## Decision

Use the action's upload ID and the public CodSpeed report for the checked-out
commit or PR head. Compare each simulated duration with a reviewed baseline
rather than relying on the app's moving comparison or on local wall time.
[Public forks can upload without a token](https://codspeed.io/docs/integrations/ci/github-actions/configuration#tokenless).

The app selects the [latest measured base commit](https://codspeed.io/docs/features/understanding-the-metrics#baseline-report-selection).
For example, after the cancelled jobs including `fbdcfa93`, the
[analysis of 1b688df3](https://github.com/butshouldwe/cypher/runs/163623917303)
compared against `74e3d0c3`. The budget here does not move with that selection.

Only CommandPalette mount is advisory. In these CodSpeed reports its syscall
time exceeded the simulated value, while the other rows did not:
[74e3d0c3](https://app.codspeed.io/butshouldwe/cypher/runs/6b3352184816c912114d4b89),
[74650b96](https://app.codspeed.io/butshouldwe/cypher/runs/6b32900a80202e0c32a35b4e),
[f553f96a](https://app.codspeed.io/butshouldwe/cypher/runs/6b3271669a45ab3e07e2361b).
Simulation omits this work. The mount must still be present and valid.

## Invariants

- The comparison admits equality and rejects a one-nanosecond excess. A missing
  file, absent upload ID, incomplete data, mismatched commit or wrong instrument
  cannot stand in for a valid observation. The palette update remains gated.
  probe: `python3 -B -m unittest -v scripts/test_speed_gate.py`

## Verification

- `python3 -B -m unittest -v scripts/test_speed_gate.py` passed six tests.
  Equality uses deterministic inputs, not a claim about runner reproducibility.
- `packages/cypher/test/perf/simulation.json` contains the ten samples per row
  in attempt order. The [raw values](evidence/speed-gate/measurements.csv) are
  CodSpeed seconds. Round to nanoseconds before computing the median and range.
  The inclusive limit is maximum plus the larger of range or 3% of median
  (rounded to nearest ns, ties to even). The largest range / median was 2.5504%
  for Badge update, rounded up to 3%. Every observed sample fits, with room for
  another full range. The job still measures all 17 operations.

Quality on `3990b8f7d19799ac6f9f8c038e20047357a3e83d`, Linux hosted runners,
Node 26.15.0 or 26.15.1 as logged per job, pnpm 12.30.1, CodSpeed runner 5.8.0,
Vitest plugin 6.1.1, simulation. Attempts: [2](https://github.com/butshouldwe/cypher/actions/runs/52894913166/job/164050619975) · [3](https://github.com/butshouldwe/cypher/actions/runs/52894913166/job/164052675422) · [4](https://github.com/butshouldwe/cypher/actions/runs/52894913166/job/164055144487) · [5](https://github.com/butshouldwe/cypher/actions/runs/52894913166/job/164056462615) · [6](https://github.com/butshouldwe/cypher/actions/runs/52894913166/job/164058145182) · [7](https://github.com/butshouldwe/cypher/actions/runs/52894913166/job/164059532071) · [8](https://github.com/butshouldwe/cypher/actions/runs/52894913166/job/164061186427) · [9](https://github.com/butshouldwe/cypher/actions/runs/52894913166/job/164062946258) · [10](https://github.com/butshouldwe/cypher/actions/runs/52894913166/job/164064617058) · [11](https://github.com/butshouldwe/cypher/actions/runs/52894913166/job/164065993164).

Each rerun updated the same report. The 170 distinct result IDs and values
were captured after each successful upload, before starting the next job.
Attempt 1 was excluded because its capture did not include result IDs.

| Operation | Min (ns) | Median (ns) | Max (ns) | Range (ns) | Range / median | Limit (ns) |
|---|---:|---:|---:|---:|---:|---:|
| Badge mount | 27389846 | 27437430.0 | 27467059 | 77213 | 0.281% | 28290182 |
| Button mount | 46942741 | 47026079.5 | 47074257 | 131516 | 0.280% | 48485039 |
| CommandPalette mount | 157086386 | 157679760.0 | 158684426 | 1598040 | 1.013% | Advisory |
| ErrorState mount | 36699030 | 36730194.0 | 36768730 | 69700 | 0.190% | 37870636 |
| Field mount | 38214940 | 38248486.0 | 38350106 | 135166 | 0.353% | 39497561 |
| PromptInput mount | 50022099 | 50091554.5 | 50126635 | 104536 | 0.209% | 51629382 |
| ScrollProgress mount | 18329000 | 18367371.0 | 18595932 | 266932 | 1.453% | 19146953 |
| Skeleton mount | 13703632 | 13741067.5 | 13992361 | 288729 | 2.101% | 14404593 |
| StreamingText mount | 23413360 | 23461448.5 | 23655355 | 241995 | 1.031% | 24359198 |
| TableOfContents mount | 21783392 | 21847343.0 | 22084150 | 300758 | 1.377% | 22739570 |
| ThinkingIndicator mount | 30411516 | 30461929.0 | 30563293 | 151777 | 0.498% | 31477151 |
| Badge update | 8906117 | 8927707.5 | 9133810 | 227693 | 2.550% | 9401641 |
| cn update | 36462972 | 36719067.0 | 36999596 | 536624 | 1.461% | 38101168 |
| CommandPalette update | 68266557 | 68464180.0 | 68783198 | 516641 | 0.755% | 70837123 |
| CypherBarChart update | 26882478 | 26920985.5 | 26966728 | 84250 | 0.313% | 27774358 |
| DataTable update | 54881894 | 54949536.0 | 55114216 | 232322 | 0.423% | 56762702 |
| StreamingText update | 7537661 | 7554363.5 | 7584927 | 47266 | 0.626% | 7811558 |

[Main at 71fb70fb](https://github.com/butshouldwe/cypher/actions/runs/53003092252/job/164113967746)
was not part of calibration. Replaying its [simulation](https://app.codspeed.io/butshouldwe/cypher/runs/6b3688ab271fda14c6d30a94)
through the comparator put all 16 blocking rows below the unchanged limits.
CypherBarChart update was closest in relative terms: 26,985,871 of 27,774,358 ns.

## Accepted risks

- `packages/cypher/test/perf/README.md` replaces the statement that upload
  failures do not fail Quality. That deletion is prose, not a removed test.
  The new job fails on errors and the offline tests exercise missing uploads.

- A maintainer must review any replacement baseline. Ten jobs characterize
  observed variation, not every future runner, runtime or toolchain.
- A CodSpeed outage or API schema change fails the check. The provider's
  comparison and acknowledgments cannot substitute for the frozen sample.

## Confidence

The [test draft](https://github.com/butshouldwe/cypher/pull/150) exercised both failure paths on hosted runners.
[Doubling the Badge mount](https://github.com/butshouldwe/cypher/actions/runs/53008068578/job/164130658706)
failed after a successful upload: 52,580,692 ns exceeded 28,290,182 ns.
The same job ran the deterministic equality test. A simulation cannot reliably
hit a chosen nanosecond. [Withholding the file](https://github.com/butshouldwe/cypher/actions/runs/53008068578/job/164130659421)
failed separately with the missing simulation baseline diagnostic.
The delivery PR records the unmodified benchmark result at its own head.
No change to branch rules is part of this work.

## Reviewer Guidance

Recompute the limits from the ten samples per operation. Check the complete
inventory and the upload error path as well as the regression path. After merge,
require `Speed budgets (CodSpeed simulation)` from GitHub Actions (app 15368),
not the separate CodSpeed app check.
