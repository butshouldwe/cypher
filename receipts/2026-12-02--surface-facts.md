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

Public-surfaces stage S0 for `butshouldwe/cypher` supplies one generated facts
file to later consumers. It does not rewrite the existing public surfaces.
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
- **224 public exports:** distinct PascalCase React component names on public
  JavaScript paths, including the legacy wildcard.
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

## Invariants

- The committed file matches the generator after the package build. Storybook
  indexes local sources with telemetry disabled; no live URL is queried.
  probe: `pnpm -C packages/cypher exec vitest run surface-facts`
- The package has an explicit JSON export. The original wildcard alone resolves
  the subpath to the nonexistent `dist/surface-facts.json.js`.

## Verification

- Base Cypher build, Size Limit and package publish check passed.
- In a clean export of implementation `99521051520f6c40e848895a6290ee14cf93b0cd`,
  `packages/cypher/scripts/generate-surface-facts.mjs` regenerated identical bytes
  after an offline install and build. `cmp` passed; SHA-256 before and after:
  `f1fa5167c50641cb9219f02539312701c3b2abe85e8586a81df53477d8064492`.
- In that copy, `packages/cypher/src/surface-facts.test.ts` passed, then failed
  with `AssertionError: Build Cypher, then run pnpm -C packages/cypher` (excerpt)
  and `Tests  1 failed (1)` after planting `themes.count` 24 to 25. Regeneration
  restored identical bytes and `Tests  1 passed (1)`.
- `packages/cypher/package.json`: `pnpm pack` included `package/surface-facts.json`
  and excluded the source JSON. ESM import with `with { type: 'json' }` from the
  unpacked tarball printed `@butshouldwe/cypher@0.3.9, 24 themes`.
- Root `package.json` gates passed: lint (against the pinned base), format check,
  typecheck, test (13/13 Turbo tasks; 2,412 Cypher tests), and publish check. Size
  Limit passed; the publish report covered the new subpath as JSON.
- `packages/cypher/turbo.json`: dry-run showed the build dependency and the facts,
  generator and Storybook config in the test hash. No workflow change is needed.

## Accepted risks

- The public export count is a named, static inventory, not a unique component
  identity count. The type check includes callable React element returns and
  classes with an element-returning `render`; matches are deduped by export name.
- The Storybook metric counts catalog titles, including demos with stories,
  not variants or a guaranteed one-to-one list of exported components.
- Version bumps require regeneration. The tagline stays `TAGLINE PENDING` until
  approved copy is applied. No release or UI render changed in this slice.

## Confidence

The negative control isolates stale JSON from the generator and test wiring.
The clean archive and installed-tarball probes separately verify regeneration
and consumer resolution, including the real npm package layout.

## Reviewer Guidance

Check the intended distinction between the three component counts and the JSON
subpath resolution. Regenerate after editing the tagline or package version;
`pnpm -C packages/cypher generate:surface-facts` expects a current Cypher build.
