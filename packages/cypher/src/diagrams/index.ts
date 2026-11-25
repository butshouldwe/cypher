/*
 * @butshouldwe/cypher diagrams — Batch D. The theme system's strongest proof:
 * one model, five visual grammars.
 *
 * D13 Timeline, D14 OrgChart, D15 GanttChart, D19 KanbanBoard shipped in
 * earlier batches and are the canonical implementations — re-exported
 * here so the diagrams namespace is complete.
 */
export {
  type NodeStatus,
  type DiagramNodeModel,
  type DiagramEdgeModel,
  type DiagramGroupModel,
  type DiagramModel,
  type LegendEntry,
} from './model';
export { grammarFor, liveThemeOf, type DiagramGrammar } from './grammar';
export { nodePath } from './shapes';
export {
  DiagramCanvas,
  useDiagram,
  type DiagramCanvasProps,
  type DiagramViewport,
} from './diagram-canvas';
export { DiagramNode, type DiagramNodeProps } from './diagram-node';
export { DiagramEdge, type DiagramEdgeProps } from './diagram-edge';
export {
  DiagramLabel,
  DiagramGroup,
  DiagramLegend,
  DiagramToolbar,
  DiagramMinimap,
} from './diagram-parts';
export { layoutLayered, layoutRing, layoutBounds, fitViewport } from './layout';
export { useNodeOverrides, applyNodeOverrides, type NodeOverrides } from './use-node-overrides';
export { parseMermaidFlowchart } from './mermaid';
export {
  riskLens,
  piiLens,
  costLens,
  ownershipLens,
  normalizeLens,
  type DiagramLens,
  type LensTreatment,
} from './lens';
export { parseDrawio } from './drawio';
export { exportSVG, exportPNG } from './exporter';
export { Flowchart, type FlowchartProps } from './flowchart';
export { TopologyMap, type TopologyMapProps } from './topology-map';
export {
  SequenceDiagram,
  type SequenceDiagramProps,
  type SequenceMessageModel,
} from './sequence-diagram';
export { ArchitectureDiagram, type ArchitectureDiagramProps } from './architecture-diagram';
export {
  SankeyDiagram,
  type SankeyDiagramProps,
  type SankeyNodeModel,
  type SankeyLinkModel,
} from './sankey-diagram';
export { ERDiagram, type ERDiagramProps, type EREntity, type ERRelation } from './er-diagram';
export { MindMap, type MindMapProps, type MindMapNode } from './mind-map';
export {
  FIGCanvas,
  FIGNode,
  FIGEdge,
  FIGAnnotation,
  FIGKey,
  wobbleLine,
  type FIGCanvasProps,
  type FIGNodeProps,
} from './fig';

// D13/D14/D15/D19 canonical implementations (earlier batches):
export { Timeline, type TimelineProps, type TimelineEvent } from '../components/stretch/timeline';
export { OrgChart, type OrgChartProps, type OrgNode } from '../components/stretch/org-chart';
export { GanttChart, type GanttChartProps, type GanttTask } from '../components/stretch/gantt';
export {
  KanbanBoard,
  type KanbanBoardProps,
  type KanbanColumn,
} from '../components/stretch/kanban';
