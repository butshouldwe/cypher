# Hot-component budgets

[`manifest.json`](manifest.json) is shared by the jsdom render tests,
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

## What reports

Run `pnpm -C packages/cypher exec vitest bench --run` to measure React
mount and unmount work in jsdom. Each sample mounts 16 component instances,
except CommandPalette and TableOfContents, which mount one surface with 16
rows or links. The suite checks that actual DOM output scales from one to
16 before timing the batch. It does not measure CSS layout, paint, scroll
animation, or browser interaction latency. Local timings are not CI budgets.

The separate CodSpeed job in Quality runs the same benchmarks in simulation
mode. Benchmark or upload failures do not fail the required Quality job.
