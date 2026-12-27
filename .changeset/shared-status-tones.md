---
'@butshouldwe/cypher': patch
---

Use one `StatusTone` map for Badge, Text and Alert: `neutral`, `accent`, `affirm`,
`warning` and `flag`. Alert keeps its default and its deprecated aliases:
`info` → `accent`, `success` → `affirm`, `error` → `flag`. Neutral Alert announces
an update politely. Neutral Text uses full ink; `default` keeps the role's color.
Tailwind now maps `--color-warning` to `--cy-status-proposed`. Keep custom warning
colors in your app's `@theme` after the Cypher stylesheet import.
