/*
 * DESIGN.md — the agent-consumable contract, generated from the same
 * tokens.json files the CSS ships from (PRD §11 deliverable). Regenerate
 * after token edits: node scripts/emit-design-md.mjs
 */
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateEmitterInputs, writeGenerated } from './lib/theme-emitter-output.mjs';

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const themesDir = join(pkgRoot, 'themes');
await validateEmitterInputs(pkgRoot);

const ids = (await readdir(themesDir, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const themes = {};
for (const id of ids) {
  // skin-pack dirs (dashboard, vscode, webui) carry no tokens.json
  const tokensPath = join(themesDir, id, 'tokens.json');
  const raw = await readFile(tokensPath, 'utf8').catch(() => null);
  if (raw !== null) themes[id] = JSON.parse(raw);
}
const order = ['core', 'cypher', 'architect', 'hermes', 'teaching'].filter((id) => themes[id]);

const row = (label, pick) => `| ${label} | ${order.map((id) => pick(themes[id])).join(' | ')} |`;

const md = `# Cypher — DESIGN.md (agent-consumable)

> GENERATED from \`themes/<id>/tokens.json\` by \`scripts/emit-design-md.mjs\`.
> Edit tokens, not this file. Humans: the narrative canon lives in the repo
> root docs; this file is the machine contract.

## The rules (non-negotiable)

1. **Semantic tokens only.** Components reference \`--cy-*\` custom
   properties or the Tailwind utilities mapped to them in
   \`src/styles.css\`. Raw hex/px in a component is a review failure.
2. **One attribute switches worlds:** \`data-theme="<id>"\` on any subtree.
   Fonts stage via \`switchTheme()\` before the flip.
3. **Flat component API.** No \`.Root/.Trigger\` compounds. Overlays take
   \`trigger\`/\`title\`/\`footer\` props; menus take \`MenuEntry[]\`.
4. **The lockup keeps its serif in every theme** — render the wordmark and
   standalone ? with \`var(--cy-logo-font)\` (decision: Steve, 2026-07-07).
5. **Motion is CSS-first**, gated by \`--cy-motion\`; every animation has a
   reduced-motion path.
6. **Diagrams read the grammar**, not colors: \`grammarFor(theme)\` →
   node silhouette, edge voice, grid. Same model, different world.
7. **Honest states.** Empty/error/loading are designed (EmptyState /
   ErrorState / LoadingState) — never fake data, never a blank apology.

## Themes

${row('**physics**', (theme) => theme.physics)}
${row('canvas', (theme) => `\`${theme.color.surface.canvas}\``)}
${row('ink', (theme) => `\`${theme.color.ink.default}\``)}
${row('accent', (theme) => `\`${theme.color.accent.default}\``)}
${row('display face', (theme) => theme.typography.families.display.split(',')[0].replaceAll("'", ''))}
${row('control radius', (theme) => theme.radius.control)}
${row('texture', (theme) => theme.texture.name)}
${row('motion base', (theme) => theme.motion.durBase)}
${row('density', (theme) => theme.interaction.density.split('—')[0].trim())}
${row('node shape', (theme) => theme.diagram.node?.shape ?? '—')}
${row('edge voice', (theme) => `${theme.diagram.edge?.style ?? '—'}/${theme.diagram.edge?.animation ?? '—'}`)}
${row('grid', (theme) => theme.diagram.grid?.show ?? '—')}

Header row order: | token | ${order.join(' | ')} |

## Token contract (12 groups)

color (surface/ink/line/accent/state/status/code) · typography (families,
8-role scale: display/headline/title/body/compact/label/annotation/meta) · space ·
radius · border · shadow · texture · motion · diagram (node/edge/grid/
label/export) · chart (series 1–5 as CSS vars) · interaction · logo.

CSS names: \`src/tokens/themes.gen.css\` (one \`[data-theme]\` block per
theme). TS registry: \`src/tokens/tokens.gen.ts\` (\`themes\`, \`themeIds\`,
\`themeFonts\`).

## Component surface (${order.length} themes × 140 components)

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

- Import: \`import { … } from '@butshouldwe/cypher'\`; styles:
  \`import '@butshouldwe/cypher/styles.css'\`.
- Set \`data-theme\` on \`<html>\` (or any subtree for comparison).
- Diagrams accept Mermaid: \`<Flowchart mermaid={source}/>\` — write
  Mermaid, get the house grammar.
- Every story in Storybook is a rendered test; follow the split-file
  pattern (.tsx/.variants.ts/.stories.tsx/.test.tsx) for new components.
`;

await writeGenerated(join(pkgRoot, 'DESIGN.md'), md);
console.log('DESIGN.md emitted for', order.join(', '));
