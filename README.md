<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="https://raw.githubusercontent.com/butshouldwe/cypher/main/docs/images/cypher-lockup-dark.svg"
  >
  <img
    src="https://raw.githubusercontent.com/butshouldwe/cypher/main/docs/images/cypher-lockup-light.svg"
    width="474"
    alt="Cypher by butshouldwe"
  >
</picture>

# Cypher

**Change the theme, keep the components.**

Cypher is a React 19 design system from butshouldwe. Every component reads one
set of semantic tokens, and each theme fills that same set. Set `data-theme` on
the page root and every component restyles at runtime. Your markup does not
change.

[![npm][npm-badge]][npm]
[![License: MIT][license-badge]][license]
[![Storybook][storybook-badge]][storybook]

Status: maintained

[npm-badge]: https://img.shields.io/npm/v/@butshouldwe/cypher
[npm]: https://www.npmjs.com/package/@butshouldwe/cypher
[license-badge]: https://img.shields.io/npm/l/@butshouldwe/cypher
[license]: https://github.com/butshouldwe/cypher/blob/main/LICENSE
[storybook-badge]: https://img.shields.io/badge/Storybook-components-ff4785
[storybook]: https://storybook.butshouldwe.com

## Quickstart

Cypher's stylesheet is Tailwind CSS 4 source, so your build compiles it. With
Vite, install the package and the Tailwind plugin:

```bash
pnpm add @butshouldwe/cypher tailwindcss
pnpm add -D @tailwindcss/vite
```

Add the plugin to `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

Then import the stylesheet once and pick a theme:

```tsx
import '@butshouldwe/cypher/styles.css';
import { Button } from '@butshouldwe/cypher';

document.documentElement.dataset.theme = 'riso-proof';

export function App() {
  return <Button>Ship it</Button>;
}
```

Change `riso-proof` to any other theme id and the button restyles. The package
exports the `ThemeId` type with every valid id. Cypher also needs React 19 and
React DOM 19.

## Themes

<p>The same card, with the same markup, in eight of the shipped themes:</p>
<img
  src="https://raw.githubusercontent.com/butshouldwe/cypher/main/docs/images/theme-gallery.png"
  width="840"
  alt="The same small card, with a heading, a line of text, two buttons and a switch,
  rendered in eight Cypher themes: butshouldwe Core, Cypher, Riso Proof, CRT Rain, Pearl
  Protocol, Blood Cathedral, Tension Press, Frequency Cloister.">

**Theme inventory:** 25 complete themes.

Every theme fills the same token contract, which ships in the package as
`themes/schema.md`. A check in CI holds all 25 themes to it.
Set `data-theme="hud"` for cyan instruments on dark glass.

## Components

**Public component inventory:** 62 `components/ui` modules;
barrel families: `ai`, `brand`, `charts`, `diagrams`, `experimental`,
`expressive`, `idle`, `layout`, `media`, `stretch`, `teaching`, `ui`.

Browse every component, with live controls, in
[Storybook](https://storybook.butshouldwe.com).

Each family also has its own entry point. For example, a client island that
only renders scroll progress can import `ScrollProgress` from
`@butshouldwe/cypher/reading` and leave the rest of the library out of that
bundle.

### Inline icons

Import the symbols you use by name. `Icon` draws a decorative inline SVG in
the surrounding text color, without a font or network request. The default
size is 20 CSS pixels. Label the button, not the icon.

```tsx
import { Button, Icon } from '@butshouldwe/cypher';
import { search } from '@butshouldwe/cypher/icons';

export function SearchButton() {
  return (
    <Button aria-label="Search">
      <Icon icon={search} size={16} />
    </Button>
  );
}
```

Use `IconData` from `@butshouldwe/cypher` for a prop that accepts any of the
symbols. Looking up a string in the whole icons module keeps every path in
your bundle.

### AppShell with a client-side router

Pass your router's `navigate` function to the shell below. The links keep
real URLs, so modified clicks still work. Calling `preventDefault()` stops
the browser from loading the page, but the mobile drawer still closes.
`navLabel` names the navigation in both the rail and the drawer. It defaults
to `Primary`.

```tsx
import { AppShell, type SidebarNavItem } from '@butshouldwe/cypher/ui';

export function Workspace({ navigate }: { navigate: (href: string) => void }) {
  const reports: SidebarNavItem = {
    id: 'reports',
    label: 'Reports',
    href: '/reports',
    onSelect(event, item) {
      const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
      if (!item.href || event.button !== 0 || modified) return;
      event.preventDefault();
      navigate(item.href);
    },
  };
  return (
    <AppShell navLabel="Workspace" nav={[{ items: [reports] }]}>
      <main>Reports</main>
    </AppShell>
  );
}
```

### Load the phone menu on demand

For a desktop-heavy app, switch only the import. The props stay the same.
The root and `/ui` still include the drawer up front.

```tsx
import { AppShell } from '@butshouldwe/cypher/app-shell';
```

On narrow screens the menu preloads when idle after hydration. Hovering,
focusing or pressing the button also starts the download. The first press
may have to wait. If it fails, press again to retry.

In a Vite 8 production build with React external, the shell alone went from
46,056 bytes via `/ui` to 23,810 bytes of initial JavaScript (gzip). Loading
`Drawer` or other overlays up front can reduce or erase the saving. Measure
first with esbuild splitting: even a `Badge` from `/ui` pulled the drawer
into a shared initial chunk in our test.

For offline use, preload while online with
`await import('@butshouldwe/cypher/components/ui/drawer')`. For offline
reloads, also precache the emitted drawer chunk and its dependencies in
your service worker, or keep the eager import.

## For agents

- `@butshouldwe/cypher/surface-facts.json` ships in the package. It holds the
  version, the theme ids, the component counts and the canonical links. It is
  generated from source, and a test fails when it drifts.
- `themes/schema.md` in the package is the token contract every theme fills.
- From a checkout, `pnpm dev` serves Storybook with its MCP server at
  `http://localhost:6006/mcp`. Point your agent there to read component docs
  and stories.

## Repository

- `packages/cypher`: the design system and the published package.
- `packages/argus`: the internal lightbox that Cypher bundles into `LightboxV2`.
- `packages/tokens`: token pipeline internals.
- `apps/*`: demos and the Storybook docs. These are not published to npm.

Argus Base was an experiment with the native `<dialog>` element. It is retired
but remains installable from [npm](https://www.npmjs.com/package/@butshouldwe/argus-base).
[Commit `e30cc07a`][src] is the last revision with its source.

[src]: https://github.com/butshouldwe/cypher/tree/e30cc07a227b53b9ad32c2e6e5f26d9310eeb1f6

The public tree is a subset of the source repository.
[docs/PUBLIC-EXPORT.md](docs/PUBLIC-EXPORT.md) describes what it includes.

## Development

Requirements: Node.js 26 (matching CI), pnpm 12.30.1 (pinned through
`packageManager`), and Python 3.12 or later for the public-export tooling.

```bash
pnpm install
pnpm build          # turbo: packages before apps
pnpm test           # vitest, includes the package-wide axe audit
pnpm lint           # oxlint
pnpm typecheck
pnpm format:check   # formatting is a gate
pnpm -C packages/cypher size     # size budgets
pnpm publish:check  # publint + attw across the publishable packages
```

`pnpm dev` starts Vite for `apps/demo`, Storybook for `apps/docs` on port 6006,
and the Argus demo. Chromatic is the visual gate.

Token and theme CSS is generated. Edit the token sources and run
`pnpm -C packages/cypher generate:tokens`. Do not edit `*.gen.*` files by hand.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Keep one concern per pull request, keep
every gate green, and put the verification evidence in the pull request.

## Security

Read [SECURITY.md](SECURITY.md).

## License

Cypher is [MIT licensed](LICENSE). The Material Symbols Rounded paths by
Google are Apache 2.0 licensed. See `packages/cypher/THIRD_PARTY_NOTICES.md`.
