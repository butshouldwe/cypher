---
slice: surface-facts
pr: 0
repository: butshouldwe/cypher
created: 2026-12-02
files:
  - .changeset/surface-facts-json.md
  - packages/cypher/package.json
  - packages/cypher/scripts/emit-tokens.mjs
  - packages/cypher/scripts/generate-surface-facts.mjs
  - packages/cypher/scripts/lib/theme-emitter-output.mjs
  - packages/cypher/src/surface-facts.test.ts
  - packages/cypher/surface-facts.json
  - packages/cypher/surface-facts.source.json
  - packages/cypher/turbo.json
  - receipts/2026-12-02--surface-facts.md
  - receipts/evidence/surface-facts/fresh.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: regenerated-bytes
    run: cd packages/cypher&&node --run generate:surface-facts -- --stdout|cmp *facts.json
    transcript: receipts/evidence/surface-facts/fresh.txt
---

## Interpretation

The generated facts file gives `butshouldwe/cypher` consumers one source for
package metadata and counts. It does not rewrite the existing public surfaces.
Base: `933b8f672d20db8977723a358dcc84a440459dd3`.

## Decision

The generator takes package identity from the manifest, theme IDs from the
same token-directory enumeration as the CSS emitter, and links and tagline
from the editable source JSON. It sorts object keys and theme IDs; the CSS
emitter retains its original `core`-first order. The docs URL is planned.
The only Storybook MCP endpoint documented in the base repository is local:
`.mcp.json:5`, `AGENTS.md:69`, and `apps/docs/src/AIWorkflow.mdx:14`. The facts
record `http://localhost:6006/mcp` as local, not as a hosted MCP endpoint.

- **59 UI modules:** distinct value re-export paths in `src/index.ts` under
  `components/ui`, excluding variants.
- **225 public exports:** distinct PascalCase React component names on public
  Cypher JavaScript paths, including shared runtime bindings behind the wildcard.
- **157 Storybook titles:** distinct titles with a story in the local index,
  excluding docs-only entries.
- **24 themes:** theme directories with `tokens.json`, as selected by the CSS
  emitter.
- **8 fonts:** WOFF, WOFF2, TTF or OTF paths under `fonts/`; not licenses or font
  families.

The 59 matches the inventory test in `src/tokens/a11y-gates.test.ts` and the
README and AGENTS claims. `scripts/emit-design-md.mjs:81` interpolates the theme
count but literally writes `140 components`. `apps/docs/src/Welcome.mdx:125`
carries the literal `~170 components` estimate from the initial public tree.
Neither 140 nor ~170 is reproduced by the current inventories.

The JavaScript entries map to source files in the same layout as the unbundled
build. The wildcard inventory follows shared imports and re-exports from those
entries and applies the manifest's exclusions. Compared with the build-output
scan, this adds `IdleStage` (a nullable portal) and `MenuEntries` (a shared
runtime export missing from the emitted declaration). It no longer counts
`ArgusContext`, a bundled dependency context rather than a Cypher component.

## Invariants

- The committed file matches generation from source with or without build
  outputs. Storybook indexes local sources with telemetry disabled.
  probe: `pnpm -C packages/cypher exec vitest run surface-facts`
- The package has an explicit JSON export. The original wildcard alone resolves
  the subpath to the nonexistent `dist/surface-facts.json.js`.

## Verification

- Base Cypher build, Size Limit and package publish check passed.
- In a clean export of implementation `eb2c5c274b63733ba38217dae2dba5c9da571bd1`,
  `packages/cypher/scripts/generate-surface-facts.mjs` regenerated identical bytes
  with installed dependencies and no build outputs. SHA-256 before and after:
  `5f04987dca518a2095811c685578a6f2f64a8418b688d192a0766d969a3e4632`.
- In that copy, `packages/cypher/src/surface-facts.test.ts` passed, then failed
  with `AssertionError: Run pnpm -C packages/cypher generate:surface-facts`
  after planting `themes.count` 24 to 25. Regeneration restored identical bytes
  and the focused test passed again (exit codes 0, 1, 0).
- `packages/cypher/src/surface-facts.test.ts`: four tests passed. The source
  alias incremented the count without a rebuild, and adding an orphan under
  `dist` did not change any bytes. Reinstating the one-way element check in
  the archive made the portal fixture fail (`224 !== 226`); the fixed test
  passed. The pre-repair generator required dist, ignored an added source
  alias against an old build, and counted an orphan in that build.
- `packages/cypher/package.json`: `pnpm pack` included `package/surface-facts.json`
  and excluded the source JSON. ESM import with `with { type: 'json' }` from the
  unpacked tarball printed `@butshouldwe/cypher@0.3.9, 24 themes, 225 exports`.
- Root `package.json` gates passed: lint (against the pinned base), format check,
  typecheck, test (13/13 Turbo tasks; 2,415 Cypher tests), and publish check. Size
  Limit passed; the publish report covered the new subpath as JSON.
- `packages/cypher/turbo.json`: dry-run showed the generator, JSON, Cypher sources
  and compiler config, dependency sources, and Storybook config in the test hash.
  It did not include files from `dist`; no workflow change is needed.

## Accepted risks

- The public export count is a static inventory, not a unique component identity
  count or a tree-shaker simulation. It uses element, portal and element-list
  return types, including class `render`, and dedupes names. The wildcard
  considers shared source bindings, not incidental bundled dependency exports.
- The Storybook metric counts catalog titles, including demos with stories,
  not variants or a guaranteed one-to-one list of exported components.
- Version bumps require regeneration. The tagline stays `TAGLINE PENDING` until
  approved copy is applied. No release or UI render changed in this slice.

## Confidence

The stale-JSON control tests the byte comparison separately from the inventory.
The source checkout and packed-tarball probes verify independent boundaries:
generation without a build and consumer resolution in the npm package layout.

## Reviewer Guidance

Check the three count definitions independently. Inspect `IdleStage` and the
wildcard shared bindings separately from exact entry barrels. Regenerate after
editing the tagline or version with `pnpm -C packages/cypher generate:surface-facts`.
