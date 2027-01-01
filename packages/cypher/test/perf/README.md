# Hot-component budgets

[`manifest.json`](manifest.json) is shared by the jsdom and Chromium commit tests,
Size Limit, and the speed benchmarks. It lives under `test/` so Turbo
invalidates the test cache when ceilings change, without treating the
inventory as a library export or shipping it in the tarball.

## Selection and provenance

The 11 entries cover (1) interactive controls, feedback states and agent
surfaces with at least seven static call sites and (2) a site-wide
command palette and article-wide reading rail, whose shared layouts hide their
reach from a tag count. Text, Stack and Kbd are excluded as typography, layout
and shortcut-label primitives respectively; CitationCard, Input and
ToolCallTimeline fall below the count threshold. This is source frequency,
not traffic or the number of instances mounted at runtime.

To refresh the inventory, run this in each application checkout that depends
on the package. Set `rev` to the revision being measured:

```sh
git grep -nE "['\"]@butshouldwe/cypher(['\"]|/)" "$rev" -- src app apps packages
git grep -nE "from ['\"][^'\"]*/ds['\"]" "$rev" -- app src
# For each imported binding, with alias set to the local JSX name:
git grep -oE "<${alias}([[:space:]/>]|$)" "$rev" -- "$file" | wc -l
```

Read the named import declarations before counting tags; do not count tests,
stories, comments, receipts, styles or type-only imports. Follow local design
system re-exports and wrappers to their JSX sites. Exclude vendored components
and CSS-only use. Keep only aggregate consumer and call-site counts in the
manifest; do not commit checkout names, source paths or revisions.

## What blocks

- `pnpm test` counts React Profiler commits, including mount, for each named
  scenario in `src/perf/hot-components.test.tsx`. Mount and each interaction
  settle separately. A bounded `act` loop drains timers, Vitest-tracked
  dynamic imports and browser callback deliveries before reading the count.
  Resize and intersection observers receive an initial entry per target;
  media query subscribers receive one synthetic change per query object.
  The fake clock and observer/media fixtures are installed before importing
  the components; references cached at module evaluation stay controllable
  across tests. The fixtures supply no layout changes.
  A scenario that never settles fails instead of reporting a partial count.
  The ceiling is the observed baseline with no extra commits allowed. Counts
  cover the measured subtree, not React render attempts that never commit.
- A source check in the same `pnpm test` job rejects named, unmodeled browser
  async APIs in the manifest components and their statically reachable package
  modules. It follows the build tsconfig's paths and the package's own entry
  mappings, traverses literal `require()` and `import()` calls, and checks the
  runtime sibling of local declarations. Unresolved runtime imports must name
  a declared external dependency or the check fails. The modeled sources are
  timers, promises and microtasks, animation
  frames, resize/intersection observers, media-query changes, and literal
  dynamic imports. React synthetic events are exercised by the scenarios.
  A native-event exception needs `// perf-source: allow <API> — <reason>` on
  the line above the reference. The reason must explain how the scenario
  delivers the event before counting or why it cannot cause a late commit.
  This gate covers ordinary source changes, not every possible browser async
  path. It does not trace computed names, aliased or qualified timeout signals,
  handler literals applied with `Object.assign`, or external packages. Font
  readiness, animation completion and navigator promises are not modeled.
  If a scenario needs another callback source, model its delivery or move the
  scenario to browser mode; do not silence the check.
- `pnpm -C packages/cypher size` measures the compressed JavaScript needed for
  a single named import from its built family entry, externalizing React and
  React DOM as in the existing checks. Each ceiling is measured bytes plus
  3%, rounded up to a whole byte. The whole-family and barrel checks also run.
- There is no duration assertion. Both commands already run as blocking steps
  in the pull-request Quality workflow.

Inspect counts with `REPORT_RENDER_COUNTS=1 pnpm -C packages/cypher exec vitest
run src/perf/hot-components.test.tsx --reporter=verbose` (run as one line).
Inspect exact sizes with `pnpm -C packages/cypher size --json` after building.
If an intentional interaction changes a ceiling, explain why and repeat the
scenario ten times; do not raise the ceiling to absorb nondeterminism.

## Chromium layout commits

`pnpm -C apps/docs test:commits` runs in the Chromium project before the
stories in `test:stories`. The separate Vitest invocation installs `bippy`
before React DOM, without instrumenting the story renderer. Each case owns
one root. Its ceiling includes mount and one interaction, not teardown.

- **CypherTimeSeriesChart** narrows to the Fractional Hours story's 335 px.
  Measuring long decimal labels used to feed back into the tick spacing.
- **CypherBarChart** resizes the same 16 bars as the interaction benchmark.
  Here a real observer has to deliver the width before the plot can redraw.
- **Conversation** scrolls up from the bottom of an overflowing log. The
  measured scroll range determines whether Jump to latest appears.

Masonry writes measured spans directly to the DOM, not through React state.
Table sorting exercises data order rather than layout. Neither is counted here.

Each phase must produce a commit and reach its visible result. Allow at least
three frames and 350 ms without another commit with fonts loaded, covering
ParentSize's 300 ms debounce. A phase that cannot settle within two seconds
fails. Later unrelated timers are outside this window.

To refresh `chromiumCeilings`, run ten times from the repository root:

```sh
for i in {1..10}; do pnpm -C apps/docs test:commits || exit 1; done
```

Compare the printed counts by viewport, not durations. Keep only scenarios
that repeat exactly. Explain any variation instead of adding headroom.

## What reports

Run `pnpm -C packages/cypher exec vitest bench --run` to measure React
mount and unmount work in jsdom. Each sample mounts 16 component instances,
except CommandPalette and TableOfContents, which mount one surface with 16
rows or links. The suite checks that actual DOM output scales from one to
16 before timing the batch. It does not measure CSS layout, paint, scroll
animation, or browser interaction latency. Local timings are not CI budgets.

## What blocks a pull request

The **Speed budgets (CodSpeed simulation)** job runs the same benchmarks on
GitHub's Linux runners. It reads the completed upload by the ID returned by
CodSpeed, not the most recent green check. Setup, measurement, upload and
report errors fail the job, as do a missing [baseline](simulation.json), a
missing or extra benchmark, or an invalid sample. Public forks can use
[tokenless uploads][forks]
without secrets or OIDC. No privileged checkout is needed.

The job compares simulated CPU time, not wall time or CodSpeed's aggregate
impact. Each row contains ten measurements from one revision, rounded to
nanoseconds. The inclusive ceiling is the largest sample plus the larger of
one observed range (maximum minus minimum) and 3% of the median, rounded to
the nearest nanosecond. The widest range was 2.5504% of its median (Badge
update), rounded up to 3% for the shared margin. Each limit covers all ten
observations and leaves room for another full range above the maximum. Ten runs
cannot bound future variation. A result exactly at the ceiling passes.

CommandPalette **mount** still has to run, but its duration is advisory:
[system calls](https://codspeed.io/docs/instruments/cpu#system-calls) dominated
several reports and simulation excludes them. Typing in the open palette is a
separate, gated update.

The separate **CodSpeed Performance Analysis** app compares a PR with the
[latest measured base-branch commit][selection],
which can predate a cancelled run. That comparison cannot replace this job's
frozen sample. Acknowledging an app warning does not change the budget.

For an intended slowdown, show the affected operation, the cost and the
benefit in the PR. Ask a maintainer to approve that specific trade-off.
Collect ten fresh successful simulations at one revision, preserve the old
sample in Git, and submit the replacement measurements and job links for
review. Explain any change to another ceiling. Never raise a limit to make a
single run pass. Rerun the job against the reviewed sample before merging.

[forks]: https://codspeed.io/docs/integrations/ci/github-actions/configuration#tokenless
[selection]: https://codspeed.io/docs/features/understanding-the-metrics

## Interaction benchmarks

`pnpm -C packages/cypher exec vitest bench --run interactions` runs the six
updates below. Omit `interactions` for the full suite. The `interactions`
list in the manifest is separate from mount, size and commit budgets. It
records design intent and source locations, not measured traffic.

| Surface | Timed work per sample | Small → large control |
| --- | --- | --- |
| StreamingText | Append 8 tokens to one busy reply, committing each prefix | 1 → 8 text mutations and the full reply |
| CommandPalette | Input `s`, then `sa`, over 32 open commands | 4 → 32 commands, all but Save removed |
| DataTable | Click Rank on one page of 64 descending rows | 4 → 64 changed positions, all ranks ascending |
| CypherBarChart | Deliver 400 → 800 px to an existing 16-bar plot | 2 → 16 wider bars and an 800 px SVG |
| cn | Merge 1,024 distinct spacing overrides and a custom radius | 1 → 1,024 resolved strings without losing `flex` |
| Badge | Update 16 existing warning badges with `className="px-6"` | 1 → 16 updated roots without `px-2.5` |

The direct case calls the `cn` function exported by the package, not the
underlying merge library. Badge includes React reconciliation, variant slot
resolution and the final `cn` call. Compare each with itself across revisions;
subtracting the two would not isolate the cost of `tv`.

At collection, each case rejects a skipped action, runs the registered
callback on both sizes, checks the result and requires more changed output
on the larger fixture. This is a work check, not a timing assertion. Plain
Vitest 4 skips suite hooks in bench mode, so `setup` installs per-iteration
hooks on the Tinybench task. CodSpeed simulation calls the suite hooks
instead. Both create a fresh sample before timing and clean it up afterwards.
Recheck these boundaries when upgrading either runner.

The React samples include synchronous test-driver and commit work. For the
chart, an observer double sends a content rectangle to the real visx
`ParentSize`. Advancing the fake frame and debounce timers is timed, but the
wait is not. The clock used for benchmark durations stays real. This measures
SVG updates in jsdom, not browser layout, paint or input latency.

### Repeatability

On a clean, fixed revision, run the full command ten times in fresh processes.
Add `--outputJson <file>` with a different file outside the checkout each time.
Group by suite and operation. Use the median sample duration in milliseconds
from each run (`median`), then report the minimum, median, maximum and
`100 × (maximum − minimum) / median` across runs. Keep the raw reports,
revision, host class and versions together. Do not commit a local baseline.

A plugin setup message does not prove simulation ran. Collect ten separate
successful simulation runs on the same revision in the Quality job, with the
runner and tool versions, all benchmark identifiers, metric units, raw values
and upload status. Check completeness even when the workflow is green. Report
that spread separately; local durations cannot set simulation thresholds.
