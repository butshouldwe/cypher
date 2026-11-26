# Local visual check

Run this before pushing a commit that can change Cypher’s Storybook output. It is a local pre-push decision, not a CI job or a contributor Git hook.

```sh
pnpm install --frozen-lockfile
pnpm -C apps/docs exec playwright install chromium
pnpm visual:check --base <sha>
```

Use the PR base commit from the clean worktree that you intend to push. The check requires Linux with Fontconfig (`fc-list`) and an installed Playwright Chromium. It starts and stops its own loopback Storybook with `--port 6106 --exact-port`. If the port is busy, stop and resolve the conflict. It never falls through to another server. The contributor MCP at port 6006 is unchanged.

**Scope.** The check uses Storybook’s `stories changed` dependency graph attached to the running instance. The graph follows component imports into family captures; matching changed filenames alone would miss those captures. Shared inputs, removals and incomplete graph results fall back to the full set. Test, declaration and prose-only changes pass with empty scope. The check resolves effective `chromatic.disable` and `chromatic.disableSnapshot` on both revisions, rather than maintaining a second list. At introduction that is **57 eligible stories**, checked at **1200 CSS px** across the **10 toolbar themes**. The report distinguishes the inventory count from the affected subset.

**Comparison.** The Vitest browser project drives the actual Storybook preview in one Chromium. It waits for the story’s initial render/play and web fonts, requests reduced motion, and disables CSS and Web Animations API animations at capture. The threshold is **zero changed pixels**; a dimension change or added/removed capture also blocks. The JSON report names the story, theme, changed pixels and available base/head/diff PNGs. Browser errors also block; a missing report or incomplete run is not a pass.

**Cache and review.** Reports and images live under `${XDG_CACHE_HOME:-$HOME/.cache}/cypher-visual-check`, not in Git. Base renders are keyed by the base commit, Chromium build, installed font files and capture settings revision. Later checks render only missing base captures. The cache can be discarded; it is not an approval record. Review intentional differences with the maintainer. Chromatic remains the sole approved baseline.
