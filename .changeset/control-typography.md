---
'@butshouldwe/cypher': patch
---

Adds optional `typography.control` theme tokens for Button, Badge, Toggle Group, and Label. No migration is needed for existing themes. To opt in, set only the desired fields in the theme's `tokens.json` and regenerate tokens. Nested themes reset omitted fields to the component defaults rather than inheriting the surrounding theme's control typography.
