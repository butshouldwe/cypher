# @butshouldwe/cypher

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
