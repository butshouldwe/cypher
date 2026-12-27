---
'@butshouldwe/cypher': patch
---

Adds `series` to `Badge` for labeled categories that match chart colors 0–4.
Use `tone` for status instead. If JavaScript passes both, `series` wins.
`BadgeProps` remains extendable. `BadgeSeriesProps` accepts labels that mix
text and numbers, such as `<Badge series={0}>Team {n}</Badge>`.
