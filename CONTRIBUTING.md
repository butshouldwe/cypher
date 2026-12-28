# Contributing

Thanks for wanting to improve Cypher. Everyone who takes part agrees to the
[code of conduct](.github/CODE_OF_CONDUCT.md). Two rules up front:

1. **The gates are the contract.** `pnpm lint`, `pnpm format:check`,
   `pnpm typecheck`, `pnpm test`, and `pnpm -C packages/cypher size` all run
   in CI, alongside the Chromatic visual gate and a "typecheck is real" check
   (a typecheck that resolves zero files passes silently, and once hid 715
   errors). Keep every gate green; a red gate is not a discussion.
2. **Tokens and themes are generated.** `src/tokens/*.gen.*` files come from
   the token pipeline (`pnpm -C packages/cypher generate:tokens`); edit the
   source, re-generate, and commit the output. Never hand-edit generated
   files.

## Bugs, requests and questions

Open an issue with the matching form: bug report, feature or component
request, or docs gap and question. Report security problems privately, as
[SECURITY.md](SECURITY.md) describes.

## Proposing a change

1. Fork the repository, branch from `main`, and keep each pull request to one
   concern.
2. Describe what changed, why, and how you verified it (commands with observed
   output beat prose).
3. Run the full gate chain locally before pushing. CI re-runs what you
   already proved; it does not gamble.
4. Include the commands and observed results in the pull request.

Commit messages: conventional prefixes (`feat:`, `fix:`, `docs:`, `ci:`,
`chore:`, `refactor:`) with a short imperative subject.

Contributions are accepted under the repository's [MIT license](LICENSE); no
Contributor License Agreement (CLA) or Developer Certificate of Origin (DCO)
sign-off is required.

## AI-assisted contributions

AI-assisted contributions are welcome. You must disclose any AI assistance in
the pull request. You own the change and are responsible for verifying it.
The same review and checks apply as for any other contribution.

## Workspace layout

- `packages/cypher`: the design system (`@butshouldwe/cypher`): tokens,
  themes, components, diagrams, motion.
- `packages/argus`: an internal lightbox. Cypher builds it from the workspace
  and bundles it into `LightboxV2`.
- `packages/argus-base`: a zero-dependency lightbox primitive.
- `apps/*`: demos and Storybook docs. Not published; they prove the library
  in real surfaces.

## Linting changed files

`pnpm lint` uses `LINT_BASE` when set (CI supplies the PR base SHA).
Otherwise it considers the tracked `main` branch of every configured remote.
It ignores missing and unrelated refs and chooses the merge base that descends
from all other candidates. For a fork, fetch the canonical repository's
`main` under any remote name. If there is no single newest base, specify one,
for example `LINT_BASE=upstream/main pnpm lint`. An unusable explicit base
never falls back silently.

A package source edit (including an untracked file), lint or project config
edit, or deletion triggers a comparison of the full Cypher and Argus Base
lint reports at the merge base and in the working tree. The command reports
new errors and warnings even in files that did not change. Existing findings
do not block; new errors do. Other workspaces keep their existing lint checks.

`pnpm lint:all` runs the full checks, including existing debt. The comparison
uses one installed toolchain and each tree's strict lint config. When the base
predates adoption, it uses the current strict config for both trees.

## Adding a component

- Add `name.tsx` with a colocated `name.test.tsx` and `name.stories.tsx`
  (plus `name.variants.ts` when it has variants) under
  `packages/cypher/src/components/ui/`; export it from the package barrel.
- Stories live with the component; the Chromatic gate publishes them.
- Accessibility is a gate: the vitest suite includes a package-wide axe
  audit. Ship accessible semantics, keyboard paths, and focus behavior.

## Release notes

CI stages releases; a maintainer approves them with npm 2FA, verifies the
public tarballs, and tags every released version. See
[Public npm release](docs/NPM-RELEASE.md). Coordinate
version bumps for `@butshouldwe/cypher` with consumers.