---
'@butshouldwe/cypher': minor
---

Adds `@butshouldwe/cypher/reading`, a narrow entry for `ScrollProgress` and
`ScrollProgressProps` in client islands. To avoid loading the full UI entry for
this island, change its import from `@butshouldwe/cypher/ui` to
`@butshouldwe/cypher/reading`. The `/ui` and root exports still work unchanged.

Internal `/entries/*` paths are not public. Replace any
`@butshouldwe/cypher/entries/<name>` import with `@butshouldwe/cypher/<name>`.
Other legacy wildcard paths are unaffected.
