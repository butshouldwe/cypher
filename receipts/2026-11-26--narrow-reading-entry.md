---
slice: narrow-reading-entry
pr: 17
repository: butshouldwe/cypher
created: 2026-11-26
files:
  - .changeset/narrow-reading-entry.md
  - README.md
  - packages/cypher/package.json
  - packages/cypher/scripts/families.ts
  - packages/cypher/scripts/generate-entries.ts
  - packages/cypher/src/entries/reading.ts
  - packages/cypher/src/index.test.ts
  - packages/cypher/tsdown.config.ts
  - receipts/2026-11-26--narrow-reading-entry.md
  - receipts/evidence/narrow-reading-entry/consumer.jsonl
  - receipts/evidence/narrow-reading-entry/size-budget.txt
  - receipts/evidence/narrow-reading-entry/size.txt
supersedes: []
depends_on: []
gate_config: []
probes:
  - name: reading-size-budget
    run: pnpm -C packages/cypher size
    transcript: receipts/evidence/narrow-reading-entry/size-budget.txt
---

## Interpretation

Provide a narrow entry for the scroll-progress island without changing the
component or the existing family API. This is a package change only, not a
consumer migration. The baseline is the blog U2 merge `78f1826cdca0e07a9f9134163fc2b3bebf2bb1be`.

## Decision

Expose `@butshouldwe/cypher/reading` as a curated, single-segment entry for
`ScrollProgress` and its props. Both entries re-export the same component
module. The generator and tsdown share the entry list, but the complete
family-membership tests still run only over the original families. A general
`/ui/client` barrel could present the same loading issue as `/ui` as it grows.
The `./entries/*` null pattern closes the accidental aliases to internal
entry artifacts, including the new `/entries/reading`. It takes precedence
over `./*` for that namespace only, preserving the existing deprecated
wildcard behavior elsewhere. Explicit public exports, including `/ui` and
the root, remain supported. Existing budgets and dependencies are unchanged.

## Invariants

- `/reading` exports only `ScrollProgress` and its props, resolves to its own
  JS and declarations, and shares object identity with the existing UI export.
  probe: `pnpm --filter @butshouldwe/cypher test src/index.test.ts`
- Node's package resolver rejects `/entries/reading`, `/entries/text`, and
  `/entries/providers` with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Exact exports
  and legacy wildcard resolution outside `/entries/*` remain usable.
- The entire reading entry, with dependencies except React/React DOM,
  stays within the 10 kB minified Brotli budget.
  probe: `pnpm -C packages/cypher size`

The contract and budget probes need the workspace build prerequisites
(`pnpm --filter @butshouldwe/cypher... build`).

## Verification

- Baseline, before code changes: `git archive` at the blog merge above,
  unpacked in scratch; `bun install --frozen-lockfile && bun run build`
  (Bun 1.3.14, Node 26.12.1). `PostLayout.astro` mounts `ScrollProgress`
  from `/ui` with `client:idle`. The server island manifest maps the entry
  to `dist/client/_astro/ui.BhBU9ovA.js`: **438,431 bytes raw**, **134,878
  bytes gzip** (`wc -c` and `gzip -n -c … | wc -c`). Based on that baseline,
  the hydrated island's own chunk target is 20,000 bytes raw and 7,000
  bytes gzip: small relative to the displaced chunk, with room for helper
  changes. This is not a cap on page-total JS or the shared React runtime.
- Controlled comparison: build the same scratch U2 blog fixture twice with
  the same local `pnpm pack` output overlaid on the installed package, changing
  only the `ScrollProgress` import in `PostLayout.astro`. In the production
  build served by local Wrangler, Chromium hydrated that island in both builds.
  Its `component-url` had an actual successful script response. `/ui` fetched
  the same 438,431-byte chunk as the baseline; `/reading` fetched **447 bytes
  raw / 310 bytes gzip**, and no `ui.*.js` was requested. The other observed
  script requests are inventoried in [consumer.jsonl](evidence/narrow-reading-entry/consumer.jsonl).

- The four screenshot pairs (Core and Bubblegum at 1440px and 390px, reduced
  motion) were pixel-identical. The progress element was visible after scroll
  and decorative in both builds; the desktop TOC was visible and its first
  link reachable by Tab and activatable by Enter. The TOC was hidden on phone.
  Full screenshots and the fixture replay harness are retained with the task
  handoff, not in Git history.
- The contract test went red first (missing entry and map), then passed all
  41 cases. Packed imports of `/ui` and `/reading` share `ScrollProgress`
  identity. Regeneration of the entry and map is byte-idempotent.
- Independent review round 1: against the reviewed export map at `ef5543f`, three new
  Node resolver tests failed because the private aliases resolved to JS.
  After adding the namespace guard, `pnpm --filter @butshouldwe/cypher test src/index.test.ts`
  passed all 50 cases, including the six positive resolution controls. No
  entry module or render code changed in this repair; the browser measurements
  above are from the original implementation, not a new capture.
- Frozen install, `pnpm build`, `pnpm test` (Cypher: 2,388 tests across 164
  files), `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, and
  `pnpm publish:check` (publint and attw) all exited 0.
- [Size transcript](evidence/narrow-reading-entry/size.txt): the 10 kB
  minified Brotli ceiling gives the measured 8.71 kB entry headroom. Appending
  `export * from "./ui.js"` to just the built `reading.js` inflated it to
  195.96 kB and made `pnpm -C packages/cypher size` exit 1. The built file
  was restored byte-for-byte and all 20 budgets passed (exit 0).
- `receipts/evidence/narrow-reading-entry/size-budget.txt` records a fresh
  run of the restored budget check for intake.

## Accepted risks

- This verifies an isolated import change on a synthetic article in Chromium,
  not a deployed site, real gated content, or all themes and browsers.
  The fixture used its own local-only route allowance and forced idle dispatch
  for repeatability. Credential-free previews emit the known missing Clerk
  publishable-key error; no auth claim is made.
- The small chunk shares React and class-name helpers with other islands in
  this production build. An isolated consumer can pay helper bytes that this
  page already pays; the package budget includes those helper bytes.
- The blog still imports `/ui` until a separately approved consumer update.
- Consumers relying on accidental `/entries/<name>` specifiers must switch
  to `/<name>`; the changeset names that migration. This does not retire the
  broader deprecated wildcard.
- `packages/cypher/src/index.test.ts`: the exact directory inventory assertion
  replaces the sixteen-family expectation with those same files plus
  `reading.ts`. It still rejects missing family files and undeclared files.
  The per-family barrel checks are unchanged; separate reading checks cover
  its exports, runtime identity with `/ui`, and package export-map targets.

## Confidence

High for the package contract and the measured import effect: the same packed
component is used in both scratch builds, the baseline chunk matches the U2
build, and the budget rejects a deliberate reintroduction of the full family.
The production Node resolver catches the reported alias leak rather than
assuming that explicit keys make the internal entry directory private.

## Reviewer Guidance

Confirm the new entry points straight at the scroll-progress source module
and that `/ui` still exports it. For the round 1 finding, verify the null
pattern takes precedence for internal entry aliases but preserves resolution
elsewhere. Use the network inventory to distinguish the isolated chunk from
runtime and other islands' payloads.
