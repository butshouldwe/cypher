---
'@butshouldwe/cypher': patch
---

Import `AppShell` from `@butshouldwe/cypher/app-shell` to load the phone
menu on demand. Existing imports and props are unchanged. To preload while
online, use `await import('@butshouldwe/cypher/components/ui/drawer')`.
For strict offline support, cache the emitted chunk and its dependencies
in your service worker before going offline.
