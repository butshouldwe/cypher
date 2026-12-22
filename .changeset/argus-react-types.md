---
'@butshouldwe/argus': patch
'@butshouldwe/argus-base': patch
---

Declares `@types/react` as an optional peer so `Root` accepts the app's React 19 children
even when another package in the pnpm workspace uses React 18 types.
