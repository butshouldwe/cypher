---
'@butshouldwe/cypher': patch
---

Adds optional inline completions to PromptInput. Pass the result of
`usePromptSuggestion(message, onAccept)` as `suggestion`. Tab or the Accept
button inserts the remaining text. Escape dismisses it. Existing callers need no changes.
