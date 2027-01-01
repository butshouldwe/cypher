// Cypher UI Components
// Barrel exports — explicit, no `export *` (preserves tree-shaking)
export { Icon, type IconData, type IconProps } from './components/ui/icon';
export { Button, type ButtonProps } from './components/ui/button';
export { button, type ButtonVariants } from './components/ui/button.variants';
export {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
  type CardContentProps,
  type CardFooterProps,
  type CardHeaderProps,
  type CardProps,
} from './components/ui/card';
export { card, type CardVariants } from './components/ui/card.variants';
export { Text, type TextProps } from './components/ui/text';
export { text, type TextVariants } from './components/ui/text.variants';

// Theme system
export { applySavedTheme, type ApplySavedThemeOptions } from './theme/saved';
export { switchTheme, type SwitchThemeOptions } from './theme/switch';
export { ThemeSwitcher, type ThemeSwitcherProps } from './components/ui/theme-switcher';
export { themeSwitcher, type ThemeSwitcherVariants } from './components/ui/theme-switcher.variants';
export { themes, themeIds, stableThemeIds, themeFonts, type ThemeId } from './tokens/tokens.gen';

// Text measurement (Pretext, PRD §5.2)
export { useTextMetrics, type TextMetrics, type TextMetricsOptions } from './text/use-text-metrics';
export { Dialog, DialogClose, type DialogProps } from './components/ui/dialog';
export { dialog, type DialogVariants } from './components/ui/dialog.variants';
export {
  Select,
  type SelectProps,
  type SelectOption,
  type SelectGroup,
} from './components/ui/select';
export { select, type SelectVariants } from './components/ui/select.variants';
export {
  ToastProvider,
  useToast,
  type ToastOptions,
  type ToastProviderProps,
} from './components/ui/toast';
export { toast, type ToastVariants } from './components/ui/toast.variants';

// Providers
export { MotionProvider } from './providers/motion';

// Layout primitives (Batch L)
export { Box, type BoxProps } from './components/layout/box';
export { box, type BoxVariants } from './components/layout/box.variants';
export { Stack, type StackProps } from './components/layout/stack';
export { stack, type StackVariants } from './components/layout/stack.variants';
export { Flex, type FlexProps } from './components/layout/flex';
export { flex, type FlexVariants } from './components/layout/flex.variants';
export { Inline, type InlineProps } from './components/layout/inline';
export { inline, type InlineVariants } from './components/layout/inline.variants';
export { Grid, type GridProps } from './components/layout/grid';
export { grid, type GridVariants } from './components/layout/grid.variants';
export { Container, type ContainerProps } from './components/layout/container';
export { container, type ContainerVariants } from './components/layout/container.variants';
export { Section, type SectionProps } from './components/layout/section';
export { section, type SectionVariants } from './components/layout/section.variants';
export { Center, type CenterProps } from './components/layout/center';
export { center, type CenterVariants } from './components/layout/center.variants';
export { Spacer, type SpacerProps } from './components/layout/spacer';
export { spacer, type SpacerVariants } from './components/layout/spacer.variants';
export { Bleed, type BleedProps } from './components/layout/bleed';
export { bleed, type BleedVariants } from './components/layout/bleed.variants';
export { Frame, type FrameProps } from './components/layout/frame';
export { frame, type FrameVariants } from './components/layout/frame.variants';
export { Rail, type RailProps } from './components/layout/rail';
export { rail, type RailVariants } from './components/layout/rail.variants';
export { Divided, type DividedProps } from './components/layout/divided';
export { divided, type DividedVariants } from './components/layout/divided.variants';
export { Cluster, type ClusterProps } from './components/layout/cluster';
export { cluster, type ClusterVariants } from './components/layout/cluster.variants';

// Batch 1 — display & basic input
export { Badge, type BadgeProps, type BadgeSeriesProps } from './components/ui/badge';
export { badge, type BadgeVariants, type StatusTone } from './components/ui/badge.variants';
export { Avatar, type AvatarProps } from './components/ui/avatar';
export { avatar, type AvatarVariants } from './components/ui/avatar.variants';
export { Separator, type SeparatorProps } from './components/ui/separator';
export { separator, type SeparatorVariants } from './components/ui/separator.variants';
export { Kbd, type KbdProps } from './components/ui/kbd';
export { kbd, type KbdVariants } from './components/ui/kbd.variants';
export { Label, type LabelProps } from './components/ui/label';
export { label, type LabelVariants } from './components/ui/label.variants';
export { Input, type InputProps } from './components/ui/input';
export { input, type InputVariants } from './components/ui/input.variants';
export { Textarea, type TextareaProps } from './components/ui/textarea';
export { textarea, type TextareaVariants } from './components/ui/textarea.variants';
export {
  RadioGroup,
  RadioItem,
  type RadioGroupProps,
  type RadioItemProps,
} from './components/ui/radio-group';
export { radioGroup, type RadioGroupVariants } from './components/ui/radio-group.variants';
export { Checkbox, type CheckboxProps } from './components/ui/checkbox';
export { checkbox, type CheckboxVariants } from './components/ui/checkbox.variants';
export { Switch, type SwitchProps } from './components/ui/switch';
export { switchControl, type SwitchVariants } from './components/ui/switch.variants';
export { Skeleton, type SkeletonProps } from './components/ui/skeleton';
export { skeleton, type SkeletonVariants } from './components/ui/skeleton.variants';
export { Gauge, type GaugeProps, type GaugeMark } from './components/ui/gauge';
export { Progress, type ProgressProps } from './components/ui/progress';
export { progress, type ProgressVariants } from './components/ui/progress.variants';
export { Slider, type SliderProps } from './components/ui/slider';
export { slider, type SliderVariants } from './components/ui/slider.variants';

// Batch 2 — layout & navigation
export { ScrollArea, type ScrollAreaProps } from './components/ui/scroll-area';
export { scrollArea, type ScrollAreaVariants } from './components/ui/scroll-area.variants';
export { AspectRatio, type AspectRatioProps } from './components/ui/aspect-ratio';
export { aspectRatio, type AspectRatioVariants } from './components/ui/aspect-ratio.variants';
export { Breadcrumb, type BreadcrumbProps, type BreadcrumbItem } from './components/ui/breadcrumb';
export { breadcrumb, type BreadcrumbVariants } from './components/ui/breadcrumb.variants';
export { Link, type LinkProps } from './components/ui/link';
export { link, type LinkVariants } from './components/ui/link.variants';
export { UrlPill, type UrlPillProps } from './components/ui/url-pill';
export { urlPill, type UrlPillVariants } from './components/ui/url-pill.variants';
export { Pagination, type PaginationProps } from './components/ui/pagination';
export { pagination, type PaginationVariants } from './components/ui/pagination.variants';
export {
  Accordion,
  AccordionItem,
  type AccordionProps,
  type AccordionItemProps,
} from './components/ui/accordion';
export { accordion, type AccordionVariants } from './components/ui/accordion.variants';
export { Tabs, type TabsProps, type TabsItem } from './components/ui/tabs';
export { tabs, type TabsVariants } from './components/ui/tabs.variants';

// Batch 3 — overlays & feedback
export { AlertDialog, AlertDialogClose, type AlertDialogProps } from './components/ui/alert-dialog';
export { alertDialog, type AlertDialogVariants } from './components/ui/alert-dialog.variants';
export {
  Drawer,
  DrawerClose,
  type DrawerCloseProps,
  type DrawerProps,
} from './components/ui/drawer';
export { drawer, type DrawerVariants } from './components/ui/drawer.variants';
export { Popover, type PopoverProps } from './components/ui/popover';
export { popover, type PopoverVariants } from './components/ui/popover.variants';
export { Tooltip, TooltipProvider, type TooltipProps } from './components/ui/tooltip';
export { tooltip, type TooltipVariants } from './components/ui/tooltip.variants';
export { HoverCard, type HoverCardProps } from './components/ui/hover-card';
export { hoverCard, type HoverCardVariants } from './components/ui/hover-card.variants';
export { DropdownMenu, type DropdownMenuProps } from './components/ui/dropdown-menu';
export { ContextMenu, type ContextMenuProps } from './components/ui/context-menu';
export { type MenuEntry, type MenuRadioOption } from './components/ui/menu-entries';
export { menu, type MenuVariants } from './components/ui/menu.variants';
export { EmptyState, type EmptyStateProps } from './components/ui/empty-state';
export { emptyState, type EmptyStateVariants } from './components/ui/empty-state.variants';
export { ErrorState, type ErrorStateProps } from './components/ui/error-state';
export { errorState, type ErrorStateVariants } from './components/ui/error-state.variants';
export { LoadingState, type LoadingStateProps } from './components/ui/loading-state';
export { loadingState, type LoadingStateVariants } from './components/ui/loading-state.variants';

// Batch N — navigation extended
export {
  ToggleGroup,
  type ToggleGroupProps,
  type ToggleGroupItem,
} from './components/ui/toggle-group';
export { toggleGroup, type ToggleGroupVariants } from './components/ui/toggle-group.variants';
export {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
  type ToolbarProps,
  type ToolbarButtonProps,
  type ToolbarGroupProps,
} from './components/ui/toolbar';
export { toolbar, type ToolbarVariants } from './components/ui/toolbar.variants';
export { Menubar, type MenubarProps, type MenubarMenu } from './components/ui/menubar';
export {
  NavigationMenu,
  type NavigationMenuProps,
  type NavigationMenuItem,
} from './components/ui/navigation-menu';
export {
  navigationMenu,
  type NavigationMenuVariants,
} from './components/ui/navigation-menu.variants';

// Batch C — content primitives
export { Alert, type AlertProps } from './components/ui/alert';
export { alert, type AlertVariants } from './components/ui/alert.variants';
export { Callout, type CalloutProps } from './components/ui/callout';
export { callout, type CalloutVariants } from './components/ui/callout.variants';
export { Prose, type ProseProps } from './components/ui/prose';
export { prose, type ProseVariants } from './components/ui/prose.variants';
export { List, type ListProps } from './components/ui/list';
export { list, type ListVariants } from './components/ui/list.variants';
export { Blockquote, type BlockquoteProps } from './components/ui/blockquote';
export { blockquote, type BlockquoteVariants } from './components/ui/blockquote.variants';

// Batch 4 — complex components
export { Combobox, type ComboboxProps, type ComboboxOption } from './components/ui/combobox';
export {
  Autocomplete,
  type AutocompleteProps,
  type AutocompleteOption,
} from './components/ui/autocomplete';
export { autocomplete, type AutocompleteVariants } from './components/ui/autocomplete.variants';
export {
  Field,
  useField,
  useFieldContext,
  type FieldProps,
  type UseFieldOptions,
  type FieldState,
} from './components/ui/field';
export { combobox, type ComboboxVariants } from './components/ui/combobox.variants';
export {
  CommandPalette,
  type CommandPaletteProps,
  type CommandItem,
} from './components/ui/command-palette';
export {
  commandPalette,
  type CommandPaletteVariants,
} from './components/ui/command-palette.variants';
export { Calendar, type CalendarProps, type DateRange } from './components/ui/calendar';
export { calendar, type CalendarVariants } from './components/ui/calendar.variants';
export { DatePicker, type DatePickerProps } from './components/ui/date-picker';
export { datePicker, type DatePickerVariants } from './components/ui/date-picker.variants';
export { TreeView, type TreeViewProps, type TreeNode } from './components/ui/tree-view';
export { treeView, type TreeViewVariants } from './components/ui/tree-view.variants';
export {
  AppShell,
  type AppShellProps,
  type SidebarNavItem,
  type SidebarGroup,
} from './components/ui/sidebar';
export { sidebar, type SidebarVariants } from './components/ui/sidebar.variants';
export { Table, type TableProps, type TableColumn } from './components/ui/table';
export { table, type TableVariants } from './components/ui/table.variants';
export {
  DataTable,
  DataTableView,
  type DataTableProps,
  type DataTableViewProps,
} from './components/ui/data-table';

// Batch 5 — charts (visx)
export { chartSeries, chartColor } from './components/charts/chart-color-scale';
export { ChartContainer, type ChartContainerProps } from './components/charts/chart-container';
export {
  chartContainer,
  type ChartContainerVariants,
} from './components/charts/chart-container.variants';
export { ChartAxisBottom, ChartAxisLeft } from './components/charts/chart-axis';
export {
  ChartTooltip,
  type ChartTooltipDatum,
  type ChartTooltipProps,
} from './components/charts/chart-tooltip';
export {
  ChartLegend,
  type ChartLegendProps,
  type ChartLegendItem,
} from './components/charts/chart-legend';
export {
  CypherBarChart,
  type CypherBarChartProps,
  type BarDatum,
} from './components/charts/cypher-bar-chart';
export {
  CypherLineChart,
  type CypherLineChartProps,
  type LineSeries,
} from './components/charts/cypher-line-chart';
export {
  CypherTimeSeriesChart,
  type CypherTimeSeriesChartProps,
  type TimeSeries,
} from './components/charts/cypher-time-series-chart';
export {
  CypherAreaChart,
  type CypherAreaChartProps,
  type AreaDatum,
} from './components/charts/cypher-area-chart';
export {
  CypherScatterChart,
  type CypherScatterChartProps,
  type ScatterPoint,
} from './components/charts/cypher-scatter-chart';
export {
  CypherDonutChart,
  type CypherDonutChartProps,
  type DonutSlice,
} from './components/charts/cypher-donut-chart';
export { CypherHeatmap, type CypherHeatmapProps } from './components/charts/cypher-heatmap';

// Batch 6 — AI-native
export { ThinkingIndicator, type ThinkingIndicatorProps } from './components/ai/thinking-indicator';
export {
  thinkingIndicator,
  type ThinkingIndicatorVariants,
} from './components/ai/thinking-indicator.variants';
export {
  TokenUsageBar,
  type TokenUsageBarProps,
  type TokenSegment,
} from './components/ai/token-usage-bar';
export {
  tokenUsageBar,
  type TokenUsageBarVariants,
} from './components/ai/token-usage-bar.variants';
export { StreamingText, type StreamingTextProps } from './components/ai/streaming-text';
export { streamingText, type StreamingTextVariants } from './components/ai/streaming-text.variants';
export { Message, Thread, type MessageProps, type ThreadProps } from './components/ai/message';
export { message, type MessageVariants } from './components/ai/message.variants';
export {
  ToolCallTimeline,
  type ToolCallTimelineProps,
  type ToolCall,
} from './components/ai/tool-call-timeline';
export {
  toolCallTimeline,
  type ToolCallTimelineVariants,
} from './components/ai/tool-call-timeline.variants';
export { AgentTrace, type AgentTraceProps, type AgentTraceStep } from './components/ai/agent-trace';
export { agentTrace, type AgentTraceVariants } from './components/ai/agent-trace.variants';
export { TraceViewer, type TraceViewerProps } from './components/ai/trace-viewer';
export { traceViewer, type TraceViewerVariants } from './components/ai/trace-viewer.variants';
export { CitationCard, type CitationCardProps } from './components/ai/citation-card';
export { citationCard, type CitationCardVariants } from './components/ai/citation-card.variants';
export { ArtifactPreview, type ArtifactPreviewProps } from './components/ai/artifact-preview';
export {
  artifactPreview,
  type ArtifactPreviewVariants,
} from './components/ai/artifact-preview.variants';
export { CodeDiff, type CodeDiffProps } from './components/ai/code-diff';
// AI chat kit (Vercel AI-Elements patterns, Cypher-voiced)
export {
  PromptInput,
  usePromptSuggestion,
  type PromptSuggestion,
  type PromptInputProps,
  type PromptAttachment,
  Conversation,
  type ConversationProps,
  Reasoning,
  type ReasoningProps,
  Tool,
  type ToolProps,
  type ToolStatus,
  Suggestions,
  type SuggestionsProps,
  Actions,
  type ActionsProps,
  type MessageAction,
} from './components/ai/chat';
export { codeDiff, type CodeDiffVariants } from './components/ai/code-diff.variants';

// Batch 7 — expressive ("felt UI because it's a Tuesday")
export { BorderBeam, type BorderBeamProps } from './components/expressive/border-beam';
export { FluidCursor, type FluidCursorProps } from './components/expressive/fluid-cursor';
export { OrbitalAtom, type OrbitalAtomProps } from './components/expressive/orbital-atom';
export { DecryptedText, type DecryptedTextProps } from './components/expressive/decrypted-text';
export {
  InteractiveGrid,
  type InteractiveGridProps,
} from './components/expressive/interactive-grid';
export { borderBeam, type BorderBeamVariants } from './components/expressive/border-beam.variants';
export {
  AnimatedCounter,
  type AnimatedCounterProps,
} from './components/expressive/animated-counter';
export { Marquee, type MarqueeProps } from './components/expressive/marquee';
export { marquee, type MarqueeVariants } from './components/expressive/marquee.variants';
export { Refrain, type RefrainProps, type RefrainItem } from './components/expressive/refrain';
export { refrain, type RefrainVariants } from './components/expressive/refrain.variants';
export {
  ShaderCanvas,
  cssColorToVec3,
  type ShaderCanvasProps,
} from './components/expressive/shader-canvas';
export { EventHorizon, type EventHorizonProps } from './components/expressive/event-horizon';
export { ThemeShader, type ThemeShaderProps } from './components/expressive/theme-shader';
export { themeShaders, type ThemeShaderEntry } from './components/expressive/theme-shaders';
export {
  BrandMark,
  brandMarks,
  type BrandMarkProps,
  type BrandMarkVariant,
} from './components/brand/brand-marks';
export { SpotlightCard, type SpotlightCardProps } from './components/expressive/spotlight-card';
export { SlotText, type SlotTextProps } from './components/expressive/slot-text';
export {
  ParallaxSection,
  type ParallaxSectionProps,
} from './components/expressive/parallax-section';
export { HeroCanvas, type HeroCanvasProps } from './components/expressive/hero-canvas';
export {
  BloomMenu,
  type BloomMenuProps,
  type BloomMenuItem,
} from './components/expressive/bloom-menu';

// Batch 8 — stretch tier (Carousel now lives in the media suite; path kept via shim)
export { Carousel, type CarouselProps } from './components/media/carousel';
export { carousel, type CarouselVariants } from './components/media/carousel.variants';
export { Timeline, type TimelineProps, type TimelineEvent } from './components/stretch/timeline';
export { timeline, type TimelineVariants } from './components/stretch/timeline.variants';
export { Masonry, type MasonryProps } from './components/media/masonry';
export { InlineEdit, type InlineEditProps } from './components/stretch/inline-edit';
export { Rating, type RatingProps } from './components/stretch/rating';
export { TagInput, type TagInputProps } from './components/stretch/tag-input';
export {
  FileUpload,
  type FileUploadProps,
  type UploadedFile,
} from './components/stretch/file-upload';
export {
  SignaturePad,
  type SignaturePadProps,
  type SignaturePadHandle,
} from './components/stretch/signature-pad';
export { ColorPicker, type ColorPickerProps } from './components/stretch/color-picker';
export { QRCode, type QRCodeProps } from './components/stretch/qr-code';
export { VideoPlayer, type VideoPlayerProps } from './components/stretch/video-player';
export { AudioPlayer, type AudioPlayerProps } from './components/stretch/audio-player';
export { PDFViewer, type PDFViewerProps } from './components/stretch/pdf-viewer';
export { CypherMap, type CypherMapProps, type MapMarker } from './components/stretch/cypher-map';
export { OrgChart, type OrgChartProps, type OrgNode } from './components/stretch/org-chart';
export {
  EventCalendar,
  type EventCalendarProps,
  type CalendarEvent,
} from './components/stretch/event-calendar';
export {
  KanbanBoard,
  type KanbanBoardProps,
  type KanbanColumn,
  type KanbanCard,
} from './components/stretch/kanban';
export { GanttChart, type GanttChartProps, type GanttTask } from './components/stretch/gantt';

// Batch D — diagramming package (the theme system's strongest proof)
// Intentionally long: this suite has a genuinely large public surface, and
// spelling it out keeps the root barrel's no-wildcard contract reviewable.
export {
  grammarFor,
  liveThemeOf,
  nodePath,
  DiagramCanvas,
  useDiagram,
  DiagramNode,
  DiagramEdge,
  DiagramLabel,
  DiagramGroup,
  DiagramLegend,
  DiagramToolbar,
  DiagramMinimap,
  layoutLayered,
  layoutRing,
  layoutBounds,
  fitViewport,
  useNodeOverrides,
  applyNodeOverrides,
  parseMermaidFlowchart,
  riskLens,
  piiLens,
  costLens,
  ownershipLens,
  normalizeLens,
  parseDrawio,
  exportSVG,
  exportPNG,
  Flowchart,
  TopologyMap,
  SequenceDiagram,
  ArchitectureDiagram,
  SankeyDiagram,
  ERDiagram,
  MindMap,
  FIGCanvas,
  FIGNode,
  FIGEdge,
  FIGAnnotation,
  FIGKey,
  wobbleLine,
  type NodeStatus,
  type DiagramNodeModel,
  type DiagramEdgeModel,
  type DiagramGroupModel,
  type DiagramModel,
  type LegendEntry,
  type DiagramGrammar,
  type DiagramCanvasProps,
  type DiagramViewport,
  type DiagramNodeProps,
  type DiagramEdgeProps,
  type NodeOverrides,
  type DiagramLens,
  type LensTreatment,
  type FlowchartProps,
  type TopologyMapProps,
  type SequenceDiagramProps,
  type SequenceMessageModel,
  type ArchitectureDiagramProps,
  type SankeyDiagramProps,
  type SankeyNodeModel,
  type SankeyLinkModel,
  type ERDiagramProps,
  type EREntity,
  type ERRelation,
  type MindMapProps,
  type MindMapNode,
  type FIGCanvasProps,
  type FIGNodeProps,
} from './diagrams';

// Experimental — Relax booking primitives (Priceline × Cypher benchmark)
export {
  PriceAnatomy,
  priceAnatomy,
  ReviewScorecard,
  DealBadge,
  ValueVerdict,
  StayCard,
  ComparisonBout,
  type PriceAnatomyProps,
  type Money,
  type PriceAnatomyVariants,
  type ReviewScorecardProps,
  type ReviewScore,
  type DealBadgeProps,
  type ValueVerdictProps,
  type StayCardProps,
  type ComparisonBoutProps,
  type BoutContender,
} from './components/experimental';

// Overnight 2026-07-11 — DNA primitives
export { elevation, type ElevationVariants } from './components/layout/elevation.variants';
export {
  springCurve,
  springStyle,
  springPresets,
  type SpringOptions,
  type SpringCurve,
  type SpringPreset,
} from './lib/spring';
export { cn } from './lib/cn';
export { GradientField, type GradientFieldProps } from './components/expressive/gradient-field';
export {
  gradientField,
  type GradientFieldVariants,
} from './components/expressive/gradient-field.variants';
export {
  Confetti,
  stepConfetti,
  type ConfettiProps,
  type ConfettiHandle,
  type ConfettiBurstOptions,
  type ConfettiParticle,
} from './components/expressive/confetti';
export {
  useShake,
  type UseShakeOptions,
  type UseShakeResult,
  type ShakeMotionEvent,
} from './components/expressive/use-shake';
export { Pixelate, fitGrid, type PixelateProps } from './components/expressive/pixelate';
export { TracingBeam, type TracingBeamProps } from './components/expressive/tracing-beam';
export {
  ContainerScroll,
  type ContainerScrollProps,
} from './components/expressive/container-scroll';
export {
  Reveal,
  TextReveal,
  type RevealProps,
  type TextRevealProps,
} from './components/expressive/reveal';
export { reveal, textReveal, type RevealVariants } from './components/expressive/reveal.variants';
export { Compare, type CompareProps } from './components/expressive/compare';
export { compare, type CompareVariants } from './components/expressive/compare.variants';
export { Lens, type LensProps } from './components/expressive/lens';
export { LampHeading, type LampHeadingProps } from './components/expressive/lamp-heading';
export {
  TextHoverEffect,
  type TextHoverEffectProps,
} from './components/expressive/text-hover-effect';
export {
  ScratchToReveal,
  transparentRatio,
  type ScratchToRevealProps,
} from './components/expressive/scratch-to-reveal';
export { OrbitCloud, type OrbitCloudProps } from './components/expressive/orbit-cloud';
// prop-for-that promotions (runtime state → first-class components)
export { useLiveProps } from './lib/live-props';
export { TiltCard, type TiltCardProps } from './components/expressive/tilt-card';
export { tiltCard, type TiltCardVariants } from './components/expressive/tilt-card.variants';
export { ScrollProgress, type ScrollProgressProps } from './components/ui/scroll-progress';
export { VelocityText, type VelocityTextProps } from './components/expressive/velocity-text';
export { NetworkBadge, type NetworkBadgeProps } from './components/ui/network-badge';
export { TruncationTooltip, type TruncationTooltipProps } from './components/ui/truncation-tooltip';
export {
  PaletteFromImage,
  type PaletteFromImageProps,
} from './components/expressive/palette-from-image';
export { BatteryMeter, type BatteryMeterProps } from './components/expressive/battery-meter';
export { CpuPressure, type CpuPressureProps } from './components/expressive/cpu-pressure';
export { ClockFace, type ClockFaceProps } from './components/expressive/clock-face';
export { PagePresence, type PagePresenceProps } from './components/expressive/page-presence';
export { GradientText, type GradientTextProps } from './components/expressive/gradient-text';
export {
  gradientText,
  type GradientTextVariants,
} from './components/expressive/gradient-text.variants';
export { SwipeStage, type SwipeStageProps } from './components/stretch/swipe-stage';
export { swipeStage, type SwipeStageVariants } from './components/stretch/swipe-stage.variants';

// Teaching — long-form walkthrough components
export { TLDR, type TLDRProps } from './components/teaching/tldr';
export { CodeBlock, type CodeBlockProps } from './components/teaching/code-block';
export { Checkpoint, type CheckpointProps } from './components/teaching/checkpoint';
export {
  TableOfContents,
  type TableOfContentsProps,
  type TocItem,
} from './components/teaching/table-of-contents';
export {
  Footnotes,
  Footnote,
  type FootnotesProps,
  type FootnoteProps,
} from './components/teaching/footnotes';
export { Figure, type FigureProps } from './components/teaching/figure';
export {
  Playground,
  type PlaygroundProps,
  type PlaygroundControl,
  type PlaygroundValue,
} from './components/teaching/playground';
export {
  Walkthrough,
  Step,
  type WalkthroughProps,
  type StepProps,
} from './components/teaching/walkthrough';

// Idle Theatre — theme contract axis 11 (what a world does when the human leaves)
export {
  useIdleTheatre,
  idleTheatre,
  type IdleStageName,
} from './components/idle/use-idle-theatre';
export { IdleStage, type IdleStageProps } from './components/idle/idle-stage';

// Brand — the Living Mark (§Q: the ? is a living interface element, never a static logo)
export {
  LivingMark,
  type LivingMarkProps,
  type LivingMarkChannel,
} from './components/brand/living-mark';
export { IdleTheatre, idleTheatres, type IdleTheatreProps } from './components/idle/idle-theatres';

// Media suite (§4) — media as evidence: MediaFrame is the shared primitive
export { MediaFrame, type MediaFrameProps } from './components/media/media-frame';
export { mediaFrame, type MediaFrameVariants } from './components/media/media-frame.variants';
export { Lightbox, type LightboxProps, type LightboxItem } from './components/media/lightbox';
export { lightbox, type LightboxVariants } from './components/media/lightbox.variants';
export { Gallery, type GalleryProps, type GalleryItem } from './components/media/gallery';
export { gallery, type GalleryVariants } from './components/media/gallery.variants';
// Lightbox v2 (ARGUS-PRD §3.3) — the styled skin over @butshouldwe/argus.
// Ships alongside the existing Lightbox above, not as a replacement.
export {
  LightboxV2,
  type LightboxV2Props,
  type LightboxV2Item,
} from './components/media/lightbox-v2';
export { lightboxV2, type LightboxV2Variants } from './components/media/lightbox-v2.variants';
export {
  CloudflareImage,
  cloudflareImageUrl,
  cloudflareSrcSet,
  type CloudflareImageProps,
  type CloudflareImageTransform,
  type CloudflareImageFit,
  type CloudflareImageFormat,
} from './components/media/cloudflare-image';
