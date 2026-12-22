---
'@butshouldwe/cypher': patch
---

Fixes LivingMark rendering without a Node `process` global. The missing
accessible name warning now runs in development only, not in production bundles.
