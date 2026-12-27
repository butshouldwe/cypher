---
'@butshouldwe/cypher': patch
---

Add `variant="chip"` to `RadioGroup` for a wrapping row of single-select filters.
Use `RadioItem` children for chip labels. The default dot still uses a separate label.
In a React Server Component, importing `components/ui/radio-group` by path now needs
a client boundary.
