---
'@butshouldwe/cypher': patch
---

Adds AgentTrace for nested model steps, tool calls and sub-agents. Closed steps
indicate failures inside them, and callers can control which steps are open.
