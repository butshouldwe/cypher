---
'@butshouldwe/cypher': patch
---

Dense text sizes now follow the theme’s compact scale in Alert, Autocomplete,
large Button, Callout, Combobox, CommandPalette, DatePicker, Drawer, Menu,
Popover, Prose tables, Select, Sidebar, Toast and TreeView. This also applies to
CitationCard, PromptInput, Reasoning, FileUpload, InlineEdit, KanbanBoard,
PDFViewer, TagInput, Timeline, Checkpoint, Playground, Walkthrough, Refrain,
ComparisonBout, PriceAnatomy and ReviewScorecard.

Custom themes without the compact role keep the old sizes. To opt in, set
`--cy-type-compact-size` and `--cy-type-compact-leading`. On touch screens,
editable fields never go below their previous font size.
