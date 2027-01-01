# @butshouldwe/cypher

## 0.4.10

### Patch Changes

- 71fb70f: Use the new `AgentTrace` when a run branches into nested tool calls
  or sub-agents. A closed step shows “Failed inside” if a child failed. Keep
  `TraceViewer` for a flat list of calls.
- 34f8c6c, b2b7d4c: Use the new `UrlPill` in a source list or table cell when
  readers need to see the site before following a link. Long hosts wrap, and
  the ellipsis reveals the full address without opening the link. The focus
  outline stays inside the border even in themes with round controls.
- e3dd7b8: Adds optional inline completions to PromptInput. Pass the result of
  `usePromptSuggestion(message, onAccept)` as `suggestion`. Tab or the Accept
  button inserts the remaining text. Escape dismisses it. Existing callers need
  no changes.
- 7ce6165, 8c1e507: Storybook adds guidance for choosing between 16 components.
  Its MCP catalog gives each entry a usage summary and leaves out test pages
  and prototypes.
- 00e8b53: The repository's speed check now fails when a benchmark exceeds
  its budget or a required measurement is missing.

## 0.4.9

### Patch Changes

- 1b688df: Use the new `CypherTimeSeriesChart` when readings arrive at uneven intervals.
  It spaces points by elapsed time, leaves gaps for `null` readings and supports
  range bands and annotations. Use `CypherLineChart` for evenly spaced categories.
- fbdcfa9: `Flowchart` now keeps the node positions you supply and fills in only
  missing coordinates. Imported diagrams can look different after the upgrade.
  Omit both coordinates for automatic layout. Panning and zooming no longer
  redraw every node and edge in React.
- 1cbe1ba: `InteractiveGrid` stops drawing when idle. `Prose` reuses its resize
  observer and updates keyboard access when content starts or stops overflowing.
- 3579a2d: `AudioPlayer` waits until first play to load the waveform. `Lightbox`
  lets the browser defer offscreen thumbnails. `Masonry` measures all items
  before updating their layout.

## 0.4.8

### Patch Changes

- 09d865b: When `Table` sorts, unsaved edits and focus now follow the row
  you were editing, even without a `rowKey`.
- 0fd2973: Moving or resetting a diagram while another workspace loads now
  changes only the workspace you can see.
- e236a08: Give each menu entry a stable `id` to keep focus, selections and
  open submenus with the right entry when the menu reorders. For a group,
  set the `id` on its label.
- ddd2d9b: The full `ThemeSwitcher` wraps its buttons to fit narrow containers.
- 85d40b6: Cypher now exports `DrawerClose` and the `DrawerCloseProps` type
  from `@butshouldwe/cypher` and `@butshouldwe/cypher/ui`. Cypher now declares
  support for Node.js 22 or newer.
- a3ff7e0: Cypher bundles Argus and no longer installs `@butshouldwe/argus`
  separately. Keep using `LightboxV2` with the same imports and props.
- 7204a5b: Components and variant recipes now share one class merger, `cnfast`.
  This trims component bundles and removes the direct `tailwind-merge` dependency.

## 0.4.7

### Patch Changes

- f553f96: In Calendar and DatePicker, a selected Saturday or Sunday could be
  hard or impossible to read. Selected dates now keep their contrast, even on
  hover. Weekends inside a date range are easier to read too.

  StayCard stacks review scores beside the price chart so numbers no longer
  overlap labels. Retail rate badges have a solid background over photos.
  In Prose, inline code uses the theme's code text color. Linked code is underlined.

## 0.4.6

### Patch Changes

- a6f5820: Import `AppShell` from `@butshouldwe/cypher/app-shell` to load the phone
  menu on demand. Existing imports and props are unchanged. To preload while
  online, use `await import('@butshouldwe/cypher/components/ui/drawer')`.
  For strict offline support, cache the emitted chunk and its dependencies
  in your service worker before going offline.

## 0.4.5

### Patch Changes

- 98f4fa6: Adds `series` to `Badge` for labeled categories that match chart colors 0 to 4.
  Use `tone` for status instead. If JavaScript passes both, `series` wins.
  `BadgeProps` remains extendable. `BadgeSeriesProps` accepts labels that mix
  text and numbers, such as `<Badge series={0}>Team {n}</Badge>`.
- 813cd64: Dense text sizes now follow the theme’s compact scale in Alert, Autocomplete,
  large Button, Callout, Combobox, CommandPalette, DatePicker, Drawer, Menu,
  Popover, Prose tables, Select, Sidebar, Toast and TreeView. This also applies to
  CitationCard, PromptInput, Reasoning, FileUpload, InlineEdit, KanbanBoard,
  PDFViewer, TagInput, Timeline, Checkpoint, Playground, Walkthrough, Refrain,
  ComparisonBout, PriceAnatomy and ReviewScorecard.

  Custom themes without the compact role keep the old sizes. To opt in, set
  `--cy-type-compact-size` and `--cy-type-compact-leading`. On touch screens,
  editable fields never go below their previous font size.
- f02a207: Adds `<Text variant="compact">` for dense prose in the body font and color.
  Existing variants keep their sizes. Add `compact` to exhaustive Text variant maps.
  Custom themes must define `typography.scale.compact` with `size`, `leading`,
  `tracking` and `weight`. CSS themes need the four `--cy-type-compact-*` properties.
  Keep the size between annotation and body, or match both if they are equal.
- f640202: Add `variant="chip"` to `RadioGroup` for a wrapping row of single-select
  filters. Use `RadioItem` children for chip labels. The default dot still uses a
  separate label. In a React Server Component, importing `components/ui/radio-group`
  by path now needs a client boundary.
- 3cd0ed0: Documents `className` and `children` for `Prose` and `ScrollProgress` in
  Storybook. `Prose` renders its children. `ScrollProgress` ignores them and draws
  its own bar.
- 4f46595: Use one `StatusTone` map for Badge, Text and Alert: `neutral`, `accent`,
  `affirm`, `warning` and `flag`. Alert keeps its default and its deprecated aliases:
  `info` → `accent`, `success` → `affirm`, `error` → `flag`. Neutral Alert announces
  an update politely. Neutral Text uses full ink; `default` keeps the role's color.
  Tailwind now maps `--color-warning` to `--cy-status-proposed`. Keep custom warning
  colors in your app's `@theme` after the Cypher stylesheet import.
- d657e58: Adds `Icon` and `IconData` for decorative inline SVGs. Import `search` from
  `@butshouldwe/cypher/icons` and use `<Icon icon={search} />` without an icon font.

## 0.4.4

### Patch Changes

- cb937d0: Adds an optional `dataTable` to all six charts. Open “View data” below the
  plot to read individual values without hovering. Existing charts need no changes.
- aeeee30: Themes can set the font, weight, letter spacing and case of Button, Badge,
  ToggleGroup and Label with the new optional `typography.control` tokens. A pressed
  ToggleGroup item has its own weight. Existing themes look the same. To opt in, add the
  fields you want to the theme's `tokens.json` and regenerate the tokens. A nested theme
  does not inherit these settings from the theme around it.
- 0ca9f9d: Keeps page controls and decorations behind Dialog, AlertDialog, Drawer,
  CommandPalette and Lightbox. TagInput suggestions still cover the next field,
  including inside a dialog. Content placed inside components such as Reveal,
  SwipeStage and Tabs now stays in that component's layer. Use a portal if it must
  cover the rest of the page.
- 9e7f407: Adds Gauge, a needle or arc meter that distinguishes a missing reading from
  zero and keeps the original value visible beyond the scale.
- b9fe842: Adds `orientation="horizontal"` to `CypherBarChart` for ranked lists with long
  names. Grouped and stacked bars support Up and Down to read values with `tooltip`
  enabled.
- 3a13c32: Adds the experimental `hud` theme. Set `data-theme="hud"` for cyan readings
  on dark panels with monospaced type. The default theme list is unchanged.
  TypeScript objects that must list every `ThemeId` need a `hud` entry.

  Checks page theme names against the offered choices and registries. Names
  such as `constructor` now use the core shader and leave idle theatre off.
  The generated `themeIds` array keeps its order and `ThemeId[]` type.

## 0.4.3

### Patch Changes

- e02af87: Keep the mobile `AppShell` bar behind the open navigation drawer so its
  title and Close button stay visible and usable.
- 36791e0: Fixes missing values in `CypherAreaChart` so they leave gaps instead of
  hiding the series. Other series stack on the remaining values. Zero still
  counts as a value.
- bdec771: Format value and category ticks on bar, line and area charts. Line charts also
  support straight and stepped lines with matching fills. Heatmaps fit long row
  names, accept repeated labels and format values in cell titles.
- 13f9acf: Adds opt-in tooltips to bar, line and area charts and heatmaps. Hover, tap or
  use the arrow keys to read exact values. Pass a function to `tooltip` for custom
  content using the raw labels and values in `ChartTooltipDatum`.
- cc93822: Announces each finished `StreamingText` reply once in a `Conversation` or
  `Thread`, and stays quiet while the text is still arriving. In a React Server
  Component, importing `components/ai/message`, `components/ai/streaming-text` or
  `components/ai/thinking-indicator` by path now needs a client boundary.
- 3338098: Keeps long conversations inside their column without pushing the composer off
  screen. The log follows new replies and size changes until the reader scrolls
  up. Jump to latest respects reduced motion and returns focus to the log.
- 763f60d: DataTable accepts initialState, aria-label, density and stickyHeader. Use
  DataTableView to render a TanStack table with your own state and row models.
  Sticky headers on both Table and DataTable now stay behind an open Dialog.
- 314d5cc: Keeps keyboard focus rings visible in Dialog and AlertDialog bodies and on
  LightboxV2 thumbnails and paging buttons, including in forced colors.
- 2535629: Keeps keyboard focus visible when forced colors suppress the usual focus
  shadow, including on slider thumbs, gallery tiles, tool headers and full-screen
  stages.
- 9df70d7: Show switch positions, radio choices, active tabs and rating scores in forced
  colors. Outline highlighted rows in Combobox, Autocomplete, Select,
  CommandPalette, DropdownMenu, Menubar and ContextMenu. In menus, keep the
  open submenu's parent outlined and mark the selected radio item with a dot.
- 7c90ffe: Show a dot next to the selected radio option in DropdownMenu, ContextMenu and
  Menubar in ordinary colors.
- 8dcd8f4: `CommandPalette` closes on the first Escape while commands are listed, and focus
  returns to the button that opened it. Before, Escape only worked when nothing
  matched or focus had left the search field.
- 95ee9e5: Makes small controls easier to tap on coarse pointers. Remove buttons leave
  names alone, map pins split shared space at the nearest pin, and sort, rating,
  event, range, copy and expansion controls use the theme's target size.
- Updated dependencies [314d5cc]
  - @butshouldwe/argus@0.1.4

## 0.4.2

### Patch Changes

- d970ec4: Pass the click event and selected item to `SidebarNavItem.onSelect` so
  client-side routers can prevent link navigation. Set `AppShell`'s `navLabel`
  to name the rail and drawer navigation. Existing no-argument handlers still
  work, and the default label remains `Primary`.
- 89cd011: Adds optional `chartTitle` and `description` props to bar, line, area,
  scatter, donut and heatmap charts. Screen readers can identify each chart and describe
  its data without changing the visible chart or its hover text.
- ffb3716: Fix `className` overrides for Cypher radii, shadows, easing and `Text` weights.
  Import `cn` from `@butshouldwe/cypher` to use the same rules in your app.
- c5d8611: Declares `@types/react` as an optional peer so Cypher uses the app's React 19
  types in mixed-version pnpm workspaces. This prevents false errors on props such as
  `Button` children without requiring JavaScript apps to install React types.
- 4b62c92: Adds `applySavedTheme` to `@butshouldwe/cypher/theme` for use before first
  paint. `ThemeSwitcher` hydrates without a mismatch and still restores saved choices
  from its list, including custom IDs. Without an early call, it now applies a saved
  first option and fires `onThemeChange` once when the page has a different `data-theme`
  or none.
- ec25248: Fits images and videos inside `LightboxV2` when it opens, even when the caption
  and filmstrip leave less room than the usual height limit.
- Updated dependencies [c5d8611]
  - @butshouldwe/argus@0.1.3

## 0.4.1

### Patch Changes

- 7db2e1e: Lets callers name the Dialog close button (`closeLabel`) and Popover body
  (`bodyLabel`), and choose an AccordionItem heading level (`headingLevel`). Tabs now
  applies `aria-label` and `aria-labelledby` to the tab list instead of the root.
- 9023d08: Command Palette search now shows only commands that match by label or keyword.
  Pressing Enter runs the highlighted match instead of the first unfiltered command.
- 7db2e1e: Adds “(opens in a new tab)” to the accessible name of external Links that open
  a new tab. Set `externalLabel` to localize the suffix.
- 7db2e1e: Keeps the Field hint visible during validation errors so both parts of the
  accessible description resolve.
- 347aa27: LivingMark's missing accessible name warning no longer appears in production.
  It now runs only when the bundler sets `import.meta.env.DEV`, as Vite does in
  development.
- Fixes importing `@butshouldwe/cypher` and `@butshouldwe/cypher/stretch` in Node without
  a bundler. In 0.4.0 both failed with `ERR_IMPORT_ATTRIBUTE_MISSING`.
- PromptInput no longer sends the message when Enter confirms text in an input method
  editor (IME), such as Japanese or Chinese input.
- 7db2e1e: Brings solid warning Badges to at least 4.5:1 contrast in every theme. The fill
  color shifts slightly in all themes. Shared status colors do not change.
- `ThemeSwitcher` and `switchTheme` no longer pull in the full token registry. Existing
  exports do not change.

## 0.4.0

### Minor Changes

- 4ca9d37: Adds curated family entry points: `ui`, `ai`, `brand`, `charts`, `diagrams`,
  `experimental`, `expressive`, `idle`, `layout`, `media`, `stretch`, `teaching`,
  `theme`, `tokens`, `text` and `providers`.

  Migration: new imports can use `@butshouldwe/cypher/<family>` instead of deep
  implementation paths. Entries follow the root barrel's source-module groups;
  for example, import `Button` and `ThemeSwitcher` from `@butshouldwe/cypher/ui`,
  `switchTheme` from `@butshouldwe/cypher/theme`, and `themes` or `ThemeId` from
  `@butshouldwe/cypher/tokens`. Utility exports such as `springCurve` and
  `useLiveProps` remain available from the root barrel.

  The root barrel, CSS and asset paths, wildcard paths and legacy stretch shims
  remain supported unchanged. No component behavior or rendered output changes.
- 7a27c19: Updates Base UI to 1.9.0, including fixes for keyboard focus, popup dismissal,
  and accessible labels in form controls and menus.

  **Breaking for consumers:** Where a popup supports manual unmount, `actionsRef`
  no longer opts into it on its own. For a custom exit, call
  `details.preventUnmountOnClose()` in the closing `onOpenChange` callback (in
  `NavigationMenu`, use `onValueChange` when the value is `null`), then call
  `actionsRef.current.unmount()` when the exit finishes. For controlled popups
  with `open`, request the close with `actionsRef.current.close()` so the callback
  runs, rather than setting `open={false}` directly. Infer the actions-ref type
  from the component props, or add `close()` to your custom type.

  Create drawer handles with `Drawer.createHandle()` from `@base-ui/react/drawer`,
  not with `Dialog.createHandle()`. Remove `handle`, `triggerId`, and
  `defaultTriggerId` from `ContextMenu`, and use its built-in right-click trigger.
- 4b102fa: Adds `@butshouldwe/cypher/reading`, a narrow entry for `ScrollProgress` and
  `ScrollProgressProps` in client islands. To avoid loading the full UI entry for
  this island, change its import from `@butshouldwe/cypher/ui` to
  `@butshouldwe/cypher/reading`. The `/ui` and root exports still work unchanged.

  Internal `/entries/*` paths are not public. Replace any
  `@butshouldwe/cypher/entries/<name>` import with `@butshouldwe/cypher/<name>`.
  Other legacy wildcard paths are unaffected.
- a77ef5e: Adds `@butshouldwe/cypher/surface-facts.json` for package metadata, inventory
  counts and canonical links. Node ESM consumers can use a `with { type: 'json' }`
  import attribute. Existing imports do not need to change.

### Patch Changes

- 113680f: Fixes the reading rail and walkthrough in Chromium by using explicit
  units in their IntersectionObserver margins.
- 9bc2e26: Updates Tailwind Merge to 3.7 without changing Cypher's exports or peer
  dependency ranges.
- e6e8b31: Improves warning soft Badge text contrast on light theme surfaces by
  mixing more of the existing ink token into its amber foreground. Adds all-theme
  warning stories and an AA contrast regression test. No props, exports, tokens,
  or theme names change; consumers need no code migration.
- Updated dependencies [7a27c19]
  - @butshouldwe/argus@0.1.2
