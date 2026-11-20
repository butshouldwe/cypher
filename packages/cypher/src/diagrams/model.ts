/*
 * The Cypher diagram model — the neutral middle every input format
 * (Mermaid, draw.io, hand-authored) parses into and every theme renders
 * from. Positions are optional: layout fills them.
 */
import type { ReactNode } from 'react';

export type NodeStatus = 'ok' | 'warn' | 'error' | 'idle';

export interface DiagramNodeModel {
  id: string;
  label: string;
  /** Semantic hint; themes may restyle (e.g. decision → diamond). */
  kind?: 'default' | 'decision' | 'terminal' | 'store' | 'external';
  status?: NodeStatus;
  meta?: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  /** Group/zone membership. */
  group?: string;
  /** Arbitrary dimensions lenses read from (risk, pii, cost, owner…). */
  data?: Record<string, unknown>;
}

export interface DiagramEdgeModel {
  id: string;
  from: string;
  to: string;
  label?: string;
  /** Emphasis or de-emphasis; themes map to their edge grammar. */
  kind?: 'default' | 'weak' | 'strong';
}

export interface DiagramGroupModel {
  id: string;
  label: string;
}

export interface DiagramModel {
  direction?: 'TD' | 'LR';
  nodes: DiagramNodeModel[];
  edges: DiagramEdgeModel[];
  groups?: DiagramGroupModel[];
}

export interface LegendEntry {
  swatch: 'node' | 'edge' | 'status';
  label: ReactNode;
  status?: NodeStatus;
}
