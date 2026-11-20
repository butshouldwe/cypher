# Contributing

Thanks for wanting to improve Cypher. Two rules up front:

1. **The gates are the contract.** `pnpm lint`, `pnpm format:check`,
   `pnpm typecheck`, `pnpm test`, and `pnpm -C packages/cypher size` all run
   in CI, alongside the Chromatic visual gate and a "typecheck is real" check
   (a typecheck resolving zero files is a silent no-op — it has hidden 715
   errors once). Keep every gate green; a red gate is not a discussion.
2. **Tokens and themes are generated.** `src/tokens/*.gen.*` files come from
   the token pipeline (`pnpm -C packages/cypher generate:tokens`); edit the
   source, re-generate, and commit the output. Never hand-edit generated
   files.

## Proposing a change

1. Branch from `main` and keep the PR focused — one concern per pull request.
2. Describe what changed, why, and how you verified it (commands with observed
   output beat prose).
3. Run the full gate chain locally before pushing — CI re-runs what you
   already proved, it does not gamble.
4. Include the commands and observed results in the pull request. Maintainers
   also retain internal reasoning receipts on the canonical forge; those
   records are not required from public contributors.

Commit messages: conventional prefixes (`feat:`, `fix:`, `docs:`, `ci:`,
`chore:`, `refactor:`) with a short imperative subject.

## Workspace layout

- `packages/cypher` — the design system (`@butshouldwe/cypher`): tokens,
  themes, components, diagrams, motion.
- `packages/argus`, `packages/argus-base` — data-viz and primitives packages
  Cypher builds on.
- `apps/*` — demos and Storybook docs. Not published; they prove the library
  in real surfaces. The canonical forge also retains the internal landing app,
  which is omitted from the public export.

## Adding a component

- Place it under `packages/cypher/src/components/<name>/` with a colocated
  test; export it from the package barrel.
- Stories live with the component; the Chromatic gate publishes them.
- Accessibility is a gate: the vitest suite includes a package-wide axe
  audit — ship accessible semantics, keyboard paths, and focus behavior.

## Release notes

Publishing is maintainer-run (see `.github/workflows/publish.yml`); version
bumps for `@butshouldwe/cypher` are coordinated with the consumers.
