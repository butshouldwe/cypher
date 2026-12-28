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
set of semantic tokens, and each of the 25 themes fills that same set. Set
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

## Inline icons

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

## Load the phone menu on demand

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

## Choosing a data table

Use `DataTable` from `@butshouldwe/cypher/ui` for client-side sorting,
filtering and pagination. `initialState` sets the first render, including
on the server. An explicit `pageSize` overrides `initialState.pagination.pageSize`;
the default is 10 if neither is set. Filtering, sorting or replacing the data
returns to the first page, even when the table opens on a later page.

Use `DataTableView` with `table={table}` when your app calls `useReactTable`
from `@tanstack/react-table` to control state, supply custom row models or
search hidden columns. The view reads the instance on every render. Configure
sorting, filtering and pagination on the instance before using those controls.
If your instance starts on a later page, manage page resets yourself: TanStack
resets to its initial page, which may no longer have rows.

Both components take a visible `caption` or an `aria-label`. If you supply
both, the label names the table and the caption stays visible. Use
`density="compact"` for tighter rows. With `stickyHeader`, limit the height
with a class such as `className="max-h-80"` to scroll rows above the pager.

## Naming a chart

Give each chart a distinct `chartTitle` and use `description` to explain the
main comparison or trend. Both props are optional on bar, line, area, scatter,
donut and heatmap charts. Neither adds a heading or a hover tooltip. The HTML
`title` still belongs to the wrapper.

```tsx
import { CypherBarChart } from '@butshouldwe/cypher/charts';

export function Inbox() {
  return (
    <CypherBarChart
      dataTable
      chartTitle="Messages received by month"
      description="Monthly volume rose from 28 in January to 48 in March."
      data={[
        { label: 'Jan', values: [28] },
        { label: 'Feb', values: [36] },
        { label: 'Mar', values: [48] },
      ]}
    />
  );
}
```

Without `chartTitle`, the chart keeps its default name. When you name a
heatmap with more than 4,096 values, its description also explains that each
cell shows a mean.

## Horizontal bars

For ranked lists with long names, set `orientation="horizontal"` on
`CypherBarChart`. The first category appears at the top. In `grouped` mode,
series run from top to bottom. In `stacked` mode, they run from left to right.
The chart reserves up to half its width for names. Set `tooltip` to read the
full label when the axis shortens it with an ellipsis. Omit `orientation` to
keep vertical bars.

## Formatting charts

On `CypherBarChart`, `CypherLineChart` and `CypherAreaChart`, `formatValue`
formats numeric ticks and `formatLabel` formats category labels. On horizontal
bars, values run along the bottom and categories down the left.
For example, `formatValue={n => Math.round(n * 100) + "%"}`
displays ratios as percentages. Both functions receive one raw value. The
formatted strings never set the scale or identify a category.

`CypherLineChart` draws a smooth `monotone` curve by default. Use `curve="linear"`
for straight segments or `curve="step"` for changes halfway between points.
The optional `area` fill follows the same curve.

In `CypherAreaChart`, a missing key or an `undefined` value leaves a gap in
that series, and the series above it move down. A `0` is a value, not a gap.

On `CypherHeatmap`, `formatValue` formats the number in each cell title. Above
4,096 values it formats each bucket's mean, minimum and maximum separately.
Row and column names can repeat. Row names get at least 56px and can grow to
half the chart width. An ellipsis marks a shortened name. By default, its SVG
title and the cell titles retain the full name.

### View data

Set `dataTable` on any of the six charts to add a closed **View data**
disclosure below the plot. `height` sets the plot height, not the combined
height. Allow space below the plot for the disclosure and its contents.
The table uses `chartTitle` as its caption, or the chart's default name.

Tab to **View data** and press Enter or Space. Tab again to reach the table's
scroll area and use the arrow keys to read across wide rows. The table works
with or without `tooltip`. Loading, error and empty states replace both the
plot and the disclosure.

Rows are built only while open. Stacks show individual values, not totals.
Blank cells announce “No value”. Line charts list each point with its series.
Heatmaps list the original matrix even when the plot groups cells, so opening
a large table can take time. Where supported, `formatValue` formats numbers
and `formatLabel` formats categories. Omit `dataTable` to keep the plot alone.

### Reading exact values

Set `tooltip` on a bar, line or area chart or a heatmap to show values on
hover, tap or keyboard focus. Tab to the chart and use Up and Down to move
between horizontal bars, or Left and Right for vertical bars, lines and areas.
Home and End select the first and last category. On a heatmap, Left and Right
move between columns, Home and End go to the ends of a row, and Up and Down
change rows. Escape or a tap elsewhere dismisses the reading.

The default tooltip lists each series separately, even in a stack. It shows
`12,345` rather than the axis abbreviation `12K`. If `formatValue` rounds a
number, the tooltip shows that rounded value too. `formatLabel` also applies to
category headings. Heatmaps show full row and column names instead of native
SVG titles, and ranges with mean, minimum and maximum for summarized cells.

Pass a function instead to replace the contents of `ChartTooltip`, for example
`tooltip={({ label, rows }) => <strong>{label}: {rows[0]?.value}</strong>}`.
Keep that content non-interactive. The visible reading also announces changes.
The function receives a `ChartTooltipDatum` from `@butshouldwe/cypher/charts`:

- `label` and zero-based `index` identify the category. `rows` holds the raw
  `name`, numeric `value` and optional `color` for each series present there.
  Neither formatter changes these inputs.
- On a heatmap, `index` is the displayed column number. `rowIndex` identifies
  the displayed row. `row` and `column` are the full labels or bucket ranges.
  The first value is the cell value or mean. Summaries also include `min` and
  `max`, both as fields and as the next two rows.

## Merging classes

Use `cn` to apply overrides in the same order as Cypher components. The last
conflicting class wins. Modifiers such as `hover:` stay separate.

```ts
import { cn } from '@butshouldwe/cypher';

cn('rounded-control', 'rounded-md'); // 'rounded-md'
```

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

Cypher is MIT licensed. The Material Symbols Rounded paths by Google are
licensed under Apache 2.0. See `THIRD_PARTY_NOTICES.md` in this package.
