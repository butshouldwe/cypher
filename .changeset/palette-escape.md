---
'@butshouldwe/cypher': patch
---

`CommandPalette` closes on the first Escape while commands are listed, and focus
returns to the button that opened it. Before, Escape only worked when nothing
matched or focus had left the search field.
