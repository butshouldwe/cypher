---
'@butshouldwe/cypher': patch
---

Themes can set the font, weight, letter spacing and case of Button, Badge,
ToggleGroup and Label with the new optional `typography.control` tokens. A pressed
ToggleGroup item has its own weight. Existing themes look the same. To opt in, add the
fields you want to the theme's `tokens.json` and regenerate the tokens. A nested theme
does not inherit these settings from the theme around it.
