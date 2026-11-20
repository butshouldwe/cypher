/*
 * Diagram lenses — pluggable overlays that re-read a diagram through one
 * dimension (risk, PII, cost, ownership, …). A lens maps each node/edge to
 * a visual treatment and contributes a legend. Lenses are generic: they
 * read arbitrary `node.data`, so a new concept is a new lens, not a new
 * diagram. Built for architects who need to ask "show me the blast radius"
 * or "where does PII flow" without redrawing anything.
 */
import type { DiagramEdgeModel, DiagramNodeModel } from './model';

export interface LensTreatment {
  /** Border / stroke color override. */
  color?: string;
  /** Fill override. */
  fill?: string;
  /** Corner badge text, e.g. "PII", "!". */
  badge?: string;
  /** De-emphasize (this node isn't relevant to the lens). */
  dim?: boolean;
  /** 0–1 heat, for scale-based lenses. */
  intensity?: number;
}

export interface LensLegendEntry {
  swatch: string;
  label: string;
}

export interface DiagramLens {
  id: string;
  label: string;
  /** One-line description shown under the picker. */
  hint?: string;
  node?: (node: DiagramNodeModel) => LensTreatment | null;
  edge?: (edge: DiagramEdgeModel, nodes: Map<string, DiagramNodeModel>) => LensTreatment | null;
  legend?: LensLegendEntry[];
}

/* ——— heat scale: green → amber → red ——— */
function heat(t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.5)
    return `color-mix(in oklab, var(--cy-affirm) ${(1 - clamped * 2) * 100}%, var(--cy-status-proposed))`;
  return `color-mix(in oklab, var(--cy-status-proposed) ${(1 - (clamped - 0.5) * 2) * 100}%, var(--cy-flag))`;
}

/** Risk lens — reads node.data.risk (0–1). Colors by severity, flags high. */
export const riskLens: DiagramLens = {
  id: 'risk',
  label: 'Risk',
  hint: 'Node severity by data.risk (0–1). High-risk nodes flagged.',
  node: (node) => {
    const risk = Number((node.data as Record<string, unknown>)?.['risk']);
    if (Number.isNaN(risk)) return { dim: true };
    return {
      color: heat(risk),
      intensity: risk,
      ...(risk >= 0.75 && { badge: '!' }),
    };
  },
  legend: [
    { swatch: 'var(--cy-affirm)', label: 'low' },
    { swatch: 'var(--cy-status-proposed)', label: 'medium' },
    { swatch: 'var(--cy-flag)', label: 'high' },
  ],
};

/** PII lens — flags nodes handling PII and highlights PII-carrying edges. */
export const piiLens: DiagramLens = {
  id: 'pii',
  label: 'PII',
  hint: 'Nodes that touch personal data; edges that carry it between them.',
  node: (node) => {
    const pii = (node.data as Record<string, unknown>)?.['pii'];
    if (!pii) return { dim: true };
    return {
      color: 'var(--cy-flag)',
      fill: 'color-mix(in oklab, var(--cy-flag) 12%, var(--cy-surface-paper-raised))',
      badge: 'PII',
    };
  },
  edge: (edge, nodes) => {
    const from = (nodes.get(edge.from)?.data as Record<string, unknown>)?.['pii'];
    const to = (nodes.get(edge.to)?.data as Record<string, unknown>)?.['pii'];
    return from && to ? { color: 'var(--cy-flag)' } : { dim: true };
  },
  legend: [{ swatch: 'var(--cy-flag)', label: 'handles / carries PII' }],
};

/** Cost lens — heatmap by node.data.cost against the graph's max. */
export const costLens: DiagramLens = {
  id: 'cost',
  label: 'Cost',
  hint: 'Relative monthly cost by data.cost (heatmap vs the priciest node).',
  node: (node) => {
    const cost = Number((node.data as Record<string, unknown>)?.['cost']);
    if (Number.isNaN(cost)) return { dim: true };
    return { intensity: cost };
  },
  legend: [
    { swatch: 'var(--cy-affirm)', label: 'cheap' },
    { swatch: 'var(--cy-flag)', label: 'expensive' },
  ],
};

/** Ownership lens — colors nodes by team (data.owner), a categorical scale. */
export function ownershipLens(teams: Record<string, string>): DiagramLens {
  return {
    id: 'ownership',
    label: 'Ownership',
    hint: 'Node color by owning team (data.owner).',
    node: (node) => {
      const owner = (node.data as Record<string, unknown>)?.['owner'] as string | undefined;
      if (!owner || !teams[owner]) return { dim: true };
      return {
        color: teams[owner],
        fill: `color-mix(in oklab, ${teams[owner]} 10%, var(--cy-surface-paper-raised))`,
      };
    },
    legend: Object.entries(teams).map(([label, swatch]) => ({ swatch, label })),
  };
}

/**
 * Normalize a lens's cost/heat intensities against the actual data range so
 * a heatmap uses the full scale regardless of absolute values.
 */
export function normalizeLens(
  lens: DiagramLens,
  nodes: DiagramNodeModel[],
  key: string,
): DiagramLens {
  const values = nodes
    .map((n) => Number((n.data as Record<string, unknown>)?.[key]))
    .filter((v) => !Number.isNaN(v));
  if (values.length === 0) return lens;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return {
    ...lens,
    node: (node) => {
      const treatment = lens.node?.(node);
      if (!treatment || treatment.dim) return treatment ?? null;
      const raw = Number((node.data as Record<string, unknown>)?.[key]);
      if (Number.isNaN(raw)) return treatment;
      const t = (raw - min) / span;
      return lens === costLens
        ? { ...treatment, intensity: t, color: heat(t) }
        : { ...treatment, intensity: t };
    },
  };
}
