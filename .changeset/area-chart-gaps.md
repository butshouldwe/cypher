---
'@butshouldwe/cypher': patch
---

Fixes missing values in `CypherAreaChart` so they leave gaps instead of
hiding the series. Other series stack on the remaining values. Zero still
counts as a value.
