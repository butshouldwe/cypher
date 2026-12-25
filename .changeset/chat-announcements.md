---
'@butshouldwe/cypher': patch
---

Announces each finished `StreamingText` reply once in a `Conversation` or
`Thread`, and stays quiet while the text is still arriving. In a React Server
Component, importing `components/ai/message`, `components/ai/streaming-text` or
`components/ai/thinking-indicator` by path now needs a client boundary.
