---
'@butshouldwe/cypher': patch
---

Pass the click event and selected item to `SidebarNavItem.onSelect` so
client-side routers can prevent link navigation. Set `AppShell`'s `navLabel`
to name the rail and drawer navigation. Existing no-argument handlers still
work, and the default label remains `Primary`.
