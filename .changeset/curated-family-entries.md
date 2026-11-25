---
'@butshouldwe/cypher': minor
---

Adds curated family entry points: `ui`, `ai`, `brand`, `charts`, `diagrams`,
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
