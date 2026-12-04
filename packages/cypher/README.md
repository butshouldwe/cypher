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

# @butshouldwe/cypher

**Change the theme, keep the components.**

Cypher is a React 19 design system from butshouldwe. Every component reads one
set of semantic tokens, and each of the 24 themes fills that same set. Set
`data-theme` on the page root and every component restyles at runtime. Your
markup does not change.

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

## For agents

- `@butshouldwe/cypher/surface-facts.json` holds the version, the theme ids, the
  component counts and the canonical links. It is generated from source, and a
  test fails when it drifts.
- `themes/schema.md` is the token contract every theme fills.

## Links

- [Storybook](https://storybook.butshouldwe.com): every component, with live
  controls
- [Source and issues](https://github.com/butshouldwe/cypher)
- [Contributing](https://github.com/butshouldwe/cypher/blob/main/CONTRIBUTING.md)

## License

MIT
