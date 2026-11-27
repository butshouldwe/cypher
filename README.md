# Cypher

The butshouldwe design system: theme worlds over one token spine, React 19
components, a diagram grammar, and CSS-first motion.

Cypher ships as `@butshouldwe/cypher` — components built on semantic CSS
custom properties (`--cy-*`) mapped through Tailwind CSS v4. Swap
`data-theme` on `:root` and every surface re-resolves at runtime.

## What's here

- `packages/cypher` — the design system: tokens, themes, components,
  diagrams, motion. The published package.
- `packages/argus`, `packages/argus-base` — the data-viz and primitive
  layers the components build on.
- `packages/tokens` — token pipeline internals.
- `apps/*`: demos and docs. These apps are not published to npm.

The public tree is a subset of the source repository. See
[the public export guide](docs/PUBLIC-EXPORT.md) for what it includes.

## Using the package

```bash
pnpm add @butshouldwe/cypher
```

```tsx
import { Button } from '@butshouldwe/cypher';
import '@butshouldwe/cypher/styles.css';
```

Peer dependencies: React 19, React DOM 19, Tailwind CSS v4.
`@butshouldwe/cypher/themes.css` carries the generated theme worlds; set
`data-theme` to a `ThemeId` (exported from the package).

For a client island that only renders scroll progress, import `ScrollProgress`
from `@butshouldwe/cypher/reading` instead of `/ui`. This keeps the rest of the UI
family out of that island's entry. The `/ui` and root imports remain supported.

## Development

Requirements: Node.js 26 (matching CI), pnpm 12.6.0 (pinned via
`packageManager`), and Python 3.12+ for the public-export tooling.

```bash
pnpm install
pnpm build          # turbo: packages before apps
pnpm test           # vitest, includes the package-wide axe audit
pnpm lint           # oxlint
pnpm typecheck
pnpm format:check   # formatting is a gate, not a suggestion
pnpm -C packages/cypher size     # size budgets
pnpm publish:check  # publint + attw across the publishable packages
```

`pnpm dev` starts Vite for `apps/demo` and Storybook for `apps/docs`
(port 6006) and the Argus demos.
The visual gate is Chromatic — stories are published from the component
library and the demo apps.

Token and theme CSS is generated: edit the token sources and re-run
`pnpm -C packages/cypher generate:tokens`; never hand-edit `*.gen.*` files.

**Theme inventory:** 24 complete themes.

**Public component inventory:** 59 `components/ui` modules;
barrel families: `ai`, `brand`, `charts`, `diagrams`, `experimental`,
`expressive`, `idle`, `layout`, `media`, `stretch`, `teaching`, `ui`.

These claims are checked against generated tokens and `src/index.ts` by the
package test suite. The UI count excludes variants and type-only helpers.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). One concern per pull request, all
gates green, and verification evidence in the pull request.

The public source snapshot is built from committed files without private
planning records or host configuration. See [docs/PUBLIC-EXPORT.md](docs/PUBLIC-EXPORT.md)
for the export contract, public npm setup, and maintainer release notes.

## Security

See [SECURITY.md](SECURITY.md).

## License

MIT — see [LICENSE](LICENSE).
