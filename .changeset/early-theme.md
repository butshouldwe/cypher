---
'@butshouldwe/cypher': patch
---

Adds `applySavedTheme` to `@butshouldwe/cypher/theme` for use before first paint.
`ThemeSwitcher` hydrates without a mismatch and still restores saved choices
from its list, including custom IDs. Without an early call, it now applies a
saved first option and fires `onThemeChange` once when the page has a different
`data-theme` or none.
