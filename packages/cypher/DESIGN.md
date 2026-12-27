# Cypher — DESIGN.md (agent-consumable)

> GENERATED from `themes/<id>/tokens.json` by `scripts/emit-design-md.mjs`.
> Edit tokens, not this file. Humans: the narrative canon lives in the repo
> root docs; this file is the machine contract.

## The rules (non-negotiable)

1. **Semantic tokens only.** Components reference `--cy-*` custom
   properties or the Tailwind utilities mapped to them in
   `src/styles.css`. Raw hex/px in a component is a review failure.
2. **One attribute switches worlds:** `data-theme="<id>"` on any subtree.
   Fonts stage via `switchTheme()` before the flip.
3. **Flat component API.** No `.Root/.Trigger` compounds. Overlays take
   `trigger`/`title`/`footer` props; menus take `MenuEntry[]`.
4. **The lockup keeps its serif in every theme** — render the wordmark and
   standalone ? with `var(--cy-logo-font)` (decision: Steve, 2026-07-07).
5. **Motion is CSS-first**, gated by `--cy-motion`; every animation has a
   reduced-motion path.
6. **Diagrams read the grammar**, not colors: `grammarFor(theme)` →
   node silhouette, edge voice, grid. Same model, different world.
7. **Honest states.** Empty/error/loading are designed (EmptyState /
   ErrorState / LoadingState) — never fake data, never a blank apology.

## Themes

| **physics** | documents on a workshop table | a scored bout under stage light | live traces on the operations room's glass | dispatches crossing the night sky between worlds | morning light on a well-kept classroom table |
| canvas | `#f1eee4` | `#101013` | `#15181e` | `#141520` | `#f7f5ee` |
| ink | `#1c1a15` | `#f0efe8` | `#e9e7de` | `#efeadd` | `#20211c` |
| accent | `#2352c8` | `#4dd6c6` | `#86a8ff` | `#d9a94e` | `#2d7a58` |
| display face | Literata | Red Hat Mono | Red Hat Mono | Literata | Literata |
| control radius | 999px | 4px | 6px | 999px | 999px |
| texture | ruled graph paper | ledger rules | plotting-dot matrix | route map | notebook rule |
| motion base | 300ms | 190ms | 220ms | 200ms | 340ms |
| density | generous | dense | dense | swift | generous |
| node shape | rounded | sharp-rect | chamfered | hexagon | pill |
| edge voice | solid/none | solid/flow | dashed/none | winged-path/route-trace | solid-warm/none |
| grid | dot | bar | dot-matrix | route-map | notebook-rule |

Header row order: | token | core | cypher | architect | hermes | teaching |

## Token contract (12 groups)

color (surface/ink/line/accent/state/status/code) · typography (families,
8-role scale: display/headline/title/body/compact/label/annotation/meta) · space ·
radius · border · shadow · texture · motion · diagram (node/edge/grid/
label/export) · chart (series 1–5 as CSS vars) · interaction · logo.

CSS names: `src/tokens/themes.gen.css` (one `[data-theme]` block per
theme). TS registry: `src/tokens/tokens.gen.ts` (`themes`, `themeIds`,
`themeFonts`).

## Component surface (5 themes × 140 components)

Layout (Batch L): Box Flex Stack Inline Grid Container Section Center
Spacer Bleed Frame Rail Divided Cluster ·
Primitives: Button Card Text Badge Avatar Separator Kbd Label Input
Textarea RadioGroup Checkbox Switch Skeleton Progress Slider ·
Navigation: ScrollArea AspectRatio Breadcrumb Link Pagination Accordion
Tabs ToggleGroup Toolbar Menubar NavigationMenu ·
Overlays: Dialog AlertDialog Drawer Popover Tooltip HoverCard DropdownMenu
ContextMenu Toast(+useToast) ·
Feedback/Content: EmptyState ErrorState LoadingState Alert Callout Prose
List Blockquote ·
Complex: Select Combobox CommandPalette Calendar DatePicker TreeView
AppShell Table DataTable ·
Charts: ChartContainer ChartAxis ChartTooltip ChartLegend chartColor
CypherBar/Line/AreaChart ·
AI: Thread Message StreamingText ThinkingIndicator ToolCallTimeline
TraceViewer TokenUsageBar CitationCard ArtifactPreview CodeDiff ·
Expressive: BorderBeam SpotlightCard AnimatedCounter SlotText Marquee
ParallaxSection HeroCanvas BloomMenu ·
Stretch: Carousel Timeline Masonry InlineEdit Rating TagInput FileUpload
SignaturePad ColorPicker QRCode VideoPlayer AudioPlayer PDFViewer
CypherMap OrgChart EventCalendar KanbanBoard GanttChart ·
Diagrams (Batch D): DiagramCanvas/Node/Edge/Group/Label/Legend/Minimap/
Toolbar · Flowchart TopologyMap SequenceDiagram ArchitectureDiagram
SankeyDiagram ERDiagram MindMap · FIGCanvas/Node/Edge/Annotation/Key ·
parseMermaidFlowchart parseDrawio exportSVG exportPNG layouts grammarFor.

## For agents building surfaces

- Import: `import { … } from '@butshouldwe/cypher'`; styles:
  `import '@butshouldwe/cypher/styles.css'`.
- Set `data-theme` on `<html>` (or any subtree for comparison).
- Diagrams accept Mermaid: `<Flowchart mermaid={source}/>` — write
  Mermaid, get the house grammar.
- Every story in Storybook is a rendered test; follow the split-file
  pattern (.tsx/.variants.ts/.stories.tsx/.test.tsx) for new components.
