---
'@butshouldwe/cypher': patch
---

Declares `@types/react` as an optional peer so Cypher uses the app's React 19 types in
mixed-version pnpm workspaces. This prevents false errors on props such as `Button`
children without requiring JavaScript apps to install React types.
