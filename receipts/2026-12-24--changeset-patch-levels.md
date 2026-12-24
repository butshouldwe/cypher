---
slice: changeset-patch-levels
branch: chore/patch-changesets
pr: 0
repository: butshouldwe/cypher
created: '2026-12-24'
files:
  - .changeset/chart-formats.md
  - .changeset/chart-tooltips.md
  - .changeset/data-table-view.md
  - receipts/2026-12-24--changeset-patch-levels.md
  - receipts/evidence/changeset-patch-levels/plan.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: release-plan
    run: 'set -o pipefail; pnpm exec changeset status --output=plan.json >/dev/null 2>&1 && jq -r ''.releases[] | select(.type != "none") | "\(.name) \(.type) \(.oldVersion) to \(.newVersion)"'' plan.json | grep -Fx ''@butshouldwe/cypher patch 0.4.2 to 0.4.3''; r=$?; rm -f plan.json; exit $r'
    transcript: receipts/evidence/changeset-patch-levels/plan.txt
---

## Interpretation

Keep the next `@butshouldwe/cypher` release within `^0.4.2`. That range includes
0.4.3 but excludes 0.5.0. This change plans a release without bumping a version.

## Decision

Mark chart formats, chart tooltips and DataTableView as patches. Leaving even
one minor would select 0.5.0. The features are optional, and the other two
pending notes already request patches. Keep every release note as written.

## Invariants

- Pending changesets request neither a minor nor a major release.
  probe: `git grep -n "': minor\|': major" -- .changeset; test $? -eq 1`

## Verification

- `pnpm exec changeset status` reported minor at `36791e02` and patch after the edit.
  The `--output` reports show 0.5.0 before and 0.4.3 after for the same five
  notes. The package remains at 0.4.2.
- All six local checks exited 0: `pnpm lint`, `pnpm format:check`,
  `pnpm typecheck`, `pnpm test`, `pnpm -C packages/cypher size` and
  `pnpm publish:check`. They ran again with the Turbo cache off.
- `pnpm exec turbo build --filter=@butshouldwe/cypher` built the 0.4.2 tag and
  `36791e02`. Comparing their TypeScript declarations found no removed named
  exports in the explicit typed entries. The root gained `ChartTooltipDatum`,
  `DataTableView` and `DataTableViewProps`. Strict assignment checks passed for
  the bar, area and line charts, heatmap, chart tooltip and DataTable.

## Accepted risks

The following annotation compiles on 0.4.2. On `36791e02` it raises TS2322
because the inferred style object also requires `wrapper`:

```ts
import { table } from '@butshouldwe/cypher';

const sticky: typeof table.variants.stickyHeader.true = { th: 'sticky top-0 z-20' };
export const header = table({ stickyHeader: true }).th({ class: sticky.th });
```

The supported API is the `table` call and its slot overrides, not the inferred
shape of the internal class map. The annotation has no runtime effect. Treating
that shape as a contract would make the first class added to any variant slot
a breaking change. Callers can pass the class directly to `th` instead.

## Confidence

The release plan directly verifies the selected version. The type checks cover
specific callers, not every possible use of inferred TypeScript types.

## Reviewer Guidance

Check that only the three release levels changed outside this receipt. Compare
the planned version with the consumer range and review the type example above.
