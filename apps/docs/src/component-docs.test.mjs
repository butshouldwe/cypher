import { readFileSync } from 'node:fs';
import { createTools } from 'storybook/internal/tools';
import ts from 'typescript-docgen';
import { describe, expect, it } from 'vitest';

const names = (text) => text.trim().split(/\s+/);
const exceptions = {
  types: `
  AccordionItemProps AccordionProps AccordionVariants ActionsProps AgentTraceProps AgentTraceStep AgentTraceVariants AlertDialogProps
  AlertDialogVariants AlertProps AlertVariants AnimatedCounterProps AppShellProps ApplySavedThemeOptions
  ArchitectureDiagramProps AreaDatum ArtifactPreviewProps ArtifactPreviewVariants
  AspectRatioProps AspectRatioVariants AudioPlayerProps AutocompleteOption
  AutocompleteProps AutocompleteVariants AvatarProps AvatarVariants BadgeProps BadgeSeriesProps
  BadgeVariants BarDatum BatteryMeterProps BleedProps BleedVariants BlockquoteProps
  BlockquoteVariants BloomMenuItem BloomMenuProps BorderBeamProps BorderBeamVariants
  BoutContender BoxProps BoxVariants BrandMarkProps BrandMarkVariant BreadcrumbItem
  BreadcrumbProps BreadcrumbVariants ButtonProps ButtonVariants CalendarEvent
  CalendarProps CalendarVariants CalloutProps CalloutVariants CardContentProps
  CardFooterProps CardHeaderProps CardProps CardVariants CarouselProps CarouselVariants
  CenterProps CenterVariants ChartContainerProps ChartContainerVariants ChartLegendItem
  ChartLegendProps ChartTooltipDatum ChartTooltipProps CheckboxProps CheckboxVariants CheckpointProps
  CitationCardProps CitationCardVariants ClockFaceProps CloudflareImageFit
  CloudflareImageFormat CloudflareImageProps CloudflareImageTransform ClusterProps
  ClusterVariants CodeBlockProps CodeDiffProps CodeDiffVariants ColorPickerProps
  ComboboxOption ComboboxProps ComboboxVariants CommandItem CommandPaletteProps
  CommandPaletteVariants CompareProps CompareVariants ComparisonBoutProps
  ConfettiBurstOptions ConfettiHandle ConfettiParticle ConfettiProps ContainerProps
  ContainerScrollProps ContainerVariants ContextMenuProps ConversationProps
  CpuPressureProps CypherAreaChartProps CypherBarChartProps CypherDonutChartProps
  CypherHeatmapProps CypherLineChartProps CypherMapProps CypherScatterChartProps CypherTimeSeriesChartProps
  DataTableProps DataTableViewProps DatePickerProps DatePickerVariants DateRange DealBadgeProps
  DecryptedTextProps DiagramCanvasProps DiagramEdgeModel DiagramEdgeProps DiagramGrammar
  DiagramGroupModel DiagramLens DiagramModel DiagramNodeModel DiagramNodeProps
  DiagramViewport DialogProps DialogVariants DividedProps DividedVariants DonutSlice
  DrawerCloseProps DrawerProps DrawerVariants DropdownMenuProps ERDiagramProps EREntity ERRelation
  ElevationVariants EmptyStateProps EmptyStateVariants ErrorStateProps
  ErrorStateVariants EventCalendarProps EventHorizonProps FIGCanvasProps FIGNodeProps
  FieldProps FieldState FigureProps FileUploadProps FlexProps FlexVariants
  FlowchartProps FluidCursorProps FootnoteProps FootnotesProps FrameProps FrameVariants
  GalleryItem GalleryProps GalleryVariants GanttChartProps GanttTask
  GaugeMark GaugeProps GradientFieldProps
  GradientFieldVariants GradientTextProps GradientTextVariants GridProps GridVariants
  HeroCanvasProps HoverCardProps HoverCardVariants IconData IconProps IdleStageName IdleStageProps
  IdleTheatreProps InlineEditProps InlineProps InlineVariants InputProps InputVariants
  InteractiveGridProps KanbanBoardProps KanbanCard KanbanColumn KbdProps KbdVariants
  LabelProps LabelVariants LampHeadingProps LegendEntry LensProps LensTreatment
  LightboxItem LightboxProps LightboxV2Item LightboxV2Props LightboxV2Variants
  LightboxVariants LineSeries LinkProps LinkVariants ListProps ListVariants
  LivingMarkChannel LivingMarkProps LoadingStateProps LoadingStateVariants MapMarker
  MarqueeProps MarqueeVariants MasonryProps MediaFrameProps MediaFrameVariants MenuEntry
  MenuRadioOption MenuVariants MenubarMenu MenubarProps MessageAction MessageProps
  MessageVariants MindMapNode MindMapProps Money NavigationMenuItem NavigationMenuProps
  NavigationMenuVariants NetworkBadgeProps NodeOverrides NodeStatus OrbitCloudProps
  OrbitalAtomProps OrgChartProps OrgNode PDFViewerProps PagePresenceProps
  PaginationProps PaginationVariants PaletteFromImageProps ParallaxSectionProps
  PixelateProps PlaygroundControl PlaygroundProps PlaygroundValue PopoverProps
  PopoverVariants PriceAnatomyProps PriceAnatomyVariants ProgressProps ProgressVariants
  PromptAttachment PromptInputProps PromptSuggestion ProseProps ProseVariants QRCodeProps RadioGroupProps
  RadioGroupVariants RadioItemProps RailProps RailVariants RatingProps ReasoningProps
  RefrainItem RefrainProps RefrainVariants RevealProps RevealVariants ReviewScore
  ReviewScorecardProps SankeyDiagramProps SankeyLinkModel SankeyNodeModel ScatterPoint
  ScratchToRevealProps ScrollAreaProps ScrollAreaVariants ScrollProgressProps
  SectionProps SectionVariants SelectGroup SelectOption SelectProps SelectVariants
  SeparatorProps SeparatorVariants SequenceDiagramProps SequenceMessageModel
  ShaderCanvasProps ShakeMotionEvent SidebarGroup SidebarNavItem SidebarVariants
  SignaturePadHandle SignaturePadProps SkeletonProps SkeletonVariants SliderProps
  SliderVariants SlotTextProps SpacerProps SpacerVariants SpotlightCardProps SpringCurve
  SpringOptions SpringPreset StackProps StackVariants StatusTone StayCardProps StepProps
  StreamingTextProps StreamingTextVariants SuggestionsProps SwipeStageProps
  SwipeStageVariants SwitchProps SwitchThemeOptions SwitchVariants TLDRProps TableColumn
  TableOfContentsProps TableProps TableVariants TabsItem TabsProps TabsVariants
  TagInputProps TextHoverEffectProps TextMetrics TextMetricsOptions TextProps
  TextRevealProps TextVariants TextareaProps TextareaVariants ThemeId ThemeShaderEntry
  ThemeShaderProps ThemeSwitcherProps ThemeSwitcherVariants ThinkingIndicatorProps
  ThinkingIndicatorVariants ThreadProps TiltCardProps TiltCardVariants TimeSeries TimelineEvent
  TimelineProps TimelineVariants ToastOptions ToastProviderProps ToastVariants TocItem
  ToggleGroupItem ToggleGroupProps ToggleGroupVariants TokenSegment TokenUsageBarProps
  TokenUsageBarVariants ToolCall ToolCallTimelineProps ToolCallTimelineVariants
  ToolProps ToolStatus ToolbarButtonProps ToolbarGroupProps ToolbarProps ToolbarVariants
  TooltipProps TooltipVariants TopologyMapProps TraceViewerProps TraceViewerVariants
  TracingBeamProps TreeNode TreeViewProps TreeViewVariants TruncationTooltipProps
  UploadedFile UrlPillProps UrlPillVariants UseFieldOptions UseShakeOptions UseShakeResult ValueVerdictProps
  VelocityTextProps VideoPlayerProps WalkthroughProps
`,
  variantRecipes: `
  accordion agentTrace alert alertDialog artifactPreview aspectRatio autocomplete avatar badge
  bleed blockquote borderBeam box breadcrumb button calendar callout card carousel
  center chartContainer checkbox citationCard cluster codeDiff combobox commandPalette
  compare container datePicker dialog divided drawer elevation emptyState errorState
  flex frame gallery gradientField gradientText grid hoverCard inline input kbd label
  lightbox lightboxV2 link list loadingState marquee mediaFrame menu message
  navigationMenu pagination popover priceAnatomy progress prose radioGroup rail refrain
  reveal scrollArea section select separator sidebar skeleton slider spacer stack
  streamingText swipeStage switchControl table tabs text textReveal textarea
  themeSwitcher thinkingIndicator tiltCard timeline toast toggleGroup tokenUsageBar
  toolCallTimeline toolbar tooltip traceViewer treeView urlPill
`,
  hooks: `
  useDiagram useField useFieldContext useIdleTheatre useLiveProps useNodeOverrides usePromptSuggestion
  useShake useTextMetrics useToast
`,
  constants: `
  brandMarks chartSeries costLens idleTheatre idleTheatres ownershipLens piiLens
  riskLens springPresets stableThemeIds themeFonts themeIds themeShaders themes
`,
  helpers: `
  applyNodeOverrides applySavedTheme chartColor cloudflareImageUrl cloudflareSrcSet cn cssColorToVec3
  exportPNG exportSVG fitGrid fitViewport grammarFor layoutBounds layoutLayered
  layoutRing liveThemeOf nodePath normalizeLens parseDrawio parseMermaidFlowchart
  springCurve springStyle stepConfetti switchTheme transparentRatio wobbleLine
`,
};

// A shared export must be importable from its own family page, not just
// mentioned incidentally by an unrelated example. New exports need a page.
const shared = {
  'primitives-card': `CardContent CardFooter CardHeader`,
  'primitives-radio-group': `RadioItem`,
  'navigation-accordion': `AccordionItem`,
  'navigation-toolbar': `ToolbarButton ToolbarGroup ToolbarSeparator`,
  'overlays-alert-dialog': `AlertDialogClose`,
  'overlays-dialog': `DialogClose`,
  'overlays-drawer': `DrawerClose`,
  'overlays-tooltip': `TooltipProvider`,
  'foundations-idle-theatre': `IdleTheatre`,
  'content-teaching': `
    Checkpoint CodeBlock Figure Footnote Footnotes Playground Step TLDR TableOfContents
    Walkthrough
  `,
  'ai-surfaces': `
    ArtifactPreview CitationCard CodeDiff Message StreamingText ThinkingIndicator Thread
    TokenUsageBar ToolCallTimeline TraceViewer
  `,
  'ai-chat-kit': `Actions Conversation PromptInput Reasoning Suggestions Tool`,
  'diagrams-batch-d': `
    ArchitectureDiagram DiagramCanvas DiagramEdge DiagramGroup DiagramLabel DiagramLegend
    DiagramMinimap DiagramNode DiagramToolbar ERDiagram FIGAnnotation FIGCanvas FIGEdge
    FIGKey FIGNode Flowchart MindMap SankeyDiagram SequenceDiagram TopologyMap
  `,
  'expressive-ambient-gradients': `GradientText`,
  'expressive-motion-reveal': `TextReveal`,
  'expressive-motion-scroll-story': `TracingBeam`,
  'expressive-showcase-felt-ui': `
    AnimatedCounter BloomMenu BorderBeam HeroCanvas InteractiveGrid Marquee
    ParallaxSection SlotText SpotlightCard
  `,
  'expressive-showcase-lamp-wordmark': `LampHeading`,
  'stretch-media-maps': `AudioPlayer CypherMap OrgChart PDFViewer VideoPlayer`,
  'stretch-data-input': `
    ColorPicker EventCalendar FileUpload GanttChart InlineEdit KanbanBoard QRCode Rating
    SignaturePad TagInput Timeline
  `,
  'experimental-relax-booking': `
    ComparisonBout DealBadge PriceAnatomy ReviewScorecard StayCard ValueVerdict
  `,
  'expressive-motion-spring': `MotionProvider`,
};

function inventory() {
  const source = readFileSync('../../packages/cypher/src/index.ts', 'utf8');
  const file = ts.createSourceFile('index.ts', source, ts.ScriptTarget.Latest);
  const values = new Set();
  const types = new Set();
  for (const statement of file.statements) {
    if (!ts.isExportDeclaration(statement) || !ts.isNamedExports(statement.exportClause)) {
      throw new Error(`Expected an explicit barrel export: ${statement.getText(file)}`);
    }
    for (const spec of statement.exportClause.elements) {
      const target = statement.isTypeOnly || spec.isTypeOnly ? types : values;
      target.add(spec.name.text);
    }
  }
  const { types: typeNames, ...groups } = exceptions;
  expect(types).toEqual(new Set(names(typeNames)));
  const exempt = new Set(Object.values(groups).flatMap(names));
  for (const name of exempt) expect(values.has(name), `Stale exception: ${name}`).toBe(true);
  return { values, components: values.difference(exempt) };
}

function checkDocs({ values, components }, entries) {
  const absent = new Set(components);
  const problems = [];
  for (const { component, markdown } of entries) {
    const { name, id, summary } = component;
    if (!summary?.trim() || /[\r\n]/.test(summary)) problems.push(`${name}: missing @summary`);
    const examples = component.jsDocTags?.example ?? [];
    // Only count imports the reader can see in docs.show. A family can also
    // document lower-level parts in an @example rather than a rendered story.
    const source = ts.createSourceFile(
      'imports.tsx',
      [component.import, ...examples].filter((code) => code && markdown.includes(code)).join('\n'),
      ts.ScriptTarget.Latest,
    );
    const imported = new Set();
    const moduleName =
      id === 'complex-on-demand-app-shell'
        ? '@butshouldwe/cypher/app-shell'
        : '@butshouldwe/cypher';
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || statement.moduleSpecifier.text !== moduleName)
        continue;
      const bindings = statement.importClause?.namedBindings;
      if (!bindings || !ts.isNamedImports(bindings) || statement.importClause.name) {
        problems.push(`${name}: expected named imports`);
        continue;
      }
      for (const spec of bindings.elements) {
        const symbol = (spec.propertyName ?? spec.name).text;
        if (statement.importClause.isTypeOnly || spec.isTypeOnly) continue;
        if (!values.has(symbol)) problems.push(`${name}: unknown import ${symbol}`);
        if (symbol === 'Gallery' && id !== 'media-gallery')
          problems.push(`${name}: unrelated Gallery`);
        imported.add(symbol);
      }
    }
    for (const symbol of names(shared[id] ?? '')) {
      if (imported.has(symbol)) absent.delete(symbol);
    }
    if (!components.has(name)) continue;
    if (moduleName === '@butshouldwe/cypher') absent.delete(name);
    if (!imported.has(name) || !markdown.includes(component.import))
      problems.push(`${name}: missing import`);
    // Storybook folds inherited DOM props into an extends clause with a count.
    const table = markdown.split('\n## Props\n')[1]?.split('```')[1];
    if (!table || !/(?:\b\w+\??: |\([1-9]\d* props?\))/.test(table))
      problems.push(`${name}: empty props`);
    if (name === 'Badge') {
      for (const prop of ['series', 'tone']) {
        const documented = new RegExp(`/\\*\\*\\s+[^*\\s][^*]*\\*/\\s+${prop}\\?: `);
        if (!documented.test(table ?? '')) problems.push(`${name}: undocumented ${prop}`);
      }
    }
    if (name === 'Icon') {
      for (const prop of ['icon', 'size', 'className']) {
        if (!new RegExp(`\\b${prop}\\??:`).test(table ?? ''))
          problems.push(`Icon: undocumented ${prop}`);
      }
    }
    if (name === 'Prose' || name === 'ScrollProgress') {
      // An inherited count alone hides how these wrappers handle their content.
      for (const [prop, type] of [
        ['className', 'string'],
        ['children', 'ReactNode'],
      ]) {
        const documented = new RegExp(`/\\*\\*\\s+[^*\\s][^*]*\\*/\\s+${prop}\\?: ${type};`);
        if (!documented.test(table ?? '')) problems.push(`${name}: undocumented ${prop}`);
      }
    }
  }
  return [...problems, ...[...absent].map((name) => `${name}: missing entry`)].sort();
}

describe('R2: Storybook component documentation', () => {
  it('reports the public API through docs.show without a running server', async () => {
    const api = inventory();
    const tools = await createTools({ mode: 'local' });
    try {
      const list = await tools.call('docs.list');
      expect(list.ok).toBe(true);
      const entries = await Promise.all(
        Object.keys(list.data.manifests.componentManifest.components).map(async (id) => {
          const result = await tools.call('docs.show', { id });
          if (!result.ok) throw new Error(`${id}: ${result.markdown}`);
          return { component: result.data.entry.component, markdown: result.markdown };
        }),
      );
      expect(checkDocs(api, entries)).toEqual([]);
    } finally {
      await tools.close();
    }
  }, 120_000);

  const api = { values: new Set(['Button', 'Gallery']), components: new Set(['Button']) };
  function example(extra = '', props = 'loading?: boolean;', summary = 'Triggers an action.') {
    const statement = `import { Button${extra} } from '@butshouldwe/cypher';`;
    return [
      {
        component: { name: 'Button', id: 'primitives-button', import: statement, summary },
        markdown: `
## Props\n\n\`\`\`\nexport interface Props {\n  ${props}\n}\n\`\`\`\n${statement}`,
      },
    ];
  }
  it('rejects a listed group without a summary', () => {
    const group = { component: { id: 'examples', name: 'Examples' }, markdown: '' };
    expect(checkDocs(api, [...example(), group])).toEqual(['Examples: missing @summary']);
  });

  it('rejects a missing public component even if another entry imports it', () => {
    const [entry] = example();
    const group = { ...entry, component: { ...entry.component, name: 'Examples', id: 'examples' } };
    expect(checkDocs(api, [group])).toEqual(['Button: missing entry']);
  });

  it('rejects a shared public component missing from its family page', () => {
    const family = { values: new Set(['Thread']), components: new Set(['Thread']) };
    const statement = "import { Thread } from '@butshouldwe/cypher';";
    const component = { name: 'Surfaces', id: 'ai-surfaces', summary: 'Displays chat messages.' };
    expect(
      checkDocs(family, [{ component: { ...component, import: statement }, markdown: statement }]),
    ).toEqual([]);
    expect(
      checkDocs(family, [{ component: { ...component, import: statement }, markdown: 'Thread' }]),
    ).toEqual(['Thread: missing entry']);
  });

  it.each([
    ['missing entry', []],
    ['empty props', example('', ' ')],
    ['missing @summary', example('', undefined, ' ')],
    ['unknown import Specimen', example(', Specimen')],
    ['unrelated Gallery', example(', Gallery')],
  ])('names the component with %s', (problem, entries) => {
    expect(checkDocs(api, example())).toEqual([]);
    expect(checkDocs(api, entries)).toEqual([`Button: ${problem}`]);
  });
});
