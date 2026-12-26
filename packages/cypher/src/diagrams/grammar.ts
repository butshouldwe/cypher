/*
 * D29 — per-theme diagram grammar, resolved from the token registry.
 * This is where "same data, different world" happens: node silhouette,
 * edge voice, grid system, and animation language all come from
 * tokens.json's diagram group.
 */
import { hasTheme } from '../theme/has-theme';
import { themes } from '../tokens/tokens.gen';

export type NodeShape = 'rounded' | 'sharp-rect' | 'chamfered' | 'hexagon' | 'pill';
export type EdgeStyle = 'solid' | 'dashed' | 'winged-path' | 'solid-warm';
export type EdgeAnimation = 'none' | 'flow' | 'route-trace';
export type GridMode = 'dot' | 'bar' | 'dot-matrix' | 'route-map' | 'notebook-rule';

export interface DiagramGrammar {
  nodeShape: NodeShape;
  nodeBorderWidth: number;
  edgeStyle: EdgeStyle;
  edgeAnimation: EdgeAnimation;
  arrowHead: 'triangle' | 'open' | 'none';
  grid: GridMode;
  gridSize: number;
  labelFont: string;
  nodeFont: string;
  nodeFontSize: number;
}

const FALLBACK: DiagramGrammar = {
  nodeShape: 'rounded',
  nodeBorderWidth: 1.4,
  edgeStyle: 'solid',
  edgeAnimation: 'none',
  arrowHead: 'triangle',
  grid: 'dot',
  gridSize: 24,
  labelFont: 'var(--cy-diagram-label-font, var(--cy-font-mono))',
  nodeFont: 'var(--cy-diagram-node-font, var(--cy-font-body))',
  nodeFontSize: 12,
};

/** Resolve the grammar for a theme id (usually the live data-theme). */
export function grammarFor(theme: string | null | undefined): DiagramGrammar {
  const id = theme ?? 'core';
  const tokens = hasTheme(themes, id) ? themes[id] : undefined;
  const diagram = tokens?.diagram as
    | {
        node?: { shape?: string; borderWidth?: string; fontSize?: string };
        edge?: { style?: string; animation?: string; arrowHead?: string };
        grid?: { show?: string; size?: string };
      }
    | undefined;
  if (!diagram?.node) return FALLBACK;
  return {
    nodeShape: (diagram.node.shape as NodeShape) ?? FALLBACK.nodeShape,
    nodeBorderWidth: parseFloat(diagram.node.borderWidth ?? '1.4'),
    edgeStyle: (diagram.edge?.style as EdgeStyle) ?? FALLBACK.edgeStyle,
    edgeAnimation: (diagram.edge?.animation as EdgeAnimation) ?? 'none',
    arrowHead: (diagram.edge?.arrowHead as DiagramGrammar['arrowHead']) ?? 'triangle',
    grid: (diagram.grid?.show as GridMode) ?? FALLBACK.grid,
    gridSize: parseFloat(diagram.grid?.size ?? '24'),
    labelFont: FALLBACK.labelFont,
    nodeFont: FALLBACK.nodeFont,
    nodeFontSize: parseFloat(diagram.node.fontSize ?? '12'),
  };
}

/** Read the nearest data-theme at render time (client), else 'core'. */
export function liveThemeOf(element: Element | null): string {
  return element?.closest('[data-theme]')?.getAttribute('data-theme') ?? 'core';
}
