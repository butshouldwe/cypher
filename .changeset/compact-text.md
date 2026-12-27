---
'@butshouldwe/cypher': patch
---

Adds `<Text variant="compact">` for dense prose in the body font and color.
Existing variants keep their sizes. Add `compact` to exhaustive Text variant maps.
Custom themes must define `typography.scale.compact` with `size`, `leading`,
`tracking` and `weight`. CSS themes need the four `--cy-type-compact-*` properties.
Keep the size between annotation and body, or match both if they are equal.
