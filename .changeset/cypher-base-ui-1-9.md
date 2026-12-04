---
'@butshouldwe/cypher': minor
---

Updates Base UI to 1.9.0, including fixes for keyboard focus, popup dismissal,
and accessible labels in form controls and menus.

**Breaking for consumers:** Where a popup supports manual unmount, `actionsRef`
no longer opts into it on its own. For a custom exit, call
`details.preventUnmountOnClose()` in the closing `onOpenChange` callback (in
`NavigationMenu`, use `onValueChange` when the value is `null`), then call
`actionsRef.current.unmount()` when the exit finishes. For controlled popups
with `open`, request the close with `actionsRef.current.close()` so the callback
runs, rather than setting `open={false}` directly. Infer the actions-ref type
from the component props, or add `close()` to your custom type.

Create drawer handles with `Drawer.createHandle()` from `@base-ui/react/drawer`,
not with `Dialog.createHandle()`. Remove `handle`, `triggerId`, and
`defaultTriggerId` from `ContextMenu`, and use its built-in right-click trigger.
