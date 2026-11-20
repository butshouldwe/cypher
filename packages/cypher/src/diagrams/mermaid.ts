/*
 * D25 — Mermaid → DiagramModel. Same subset the blog pipeline proved
 * (flowchart TD/LR: shapes, labels, dashed edges); sequence/gantt render
 * through their own compositions.
 */
import type { DiagramModel, DiagramNodeModel } from './model';

const MAX_SOURCE_LENGTH = 200_000;
const MAX_LABEL_LENGTH = 10_000;
const MAX_NODES = 1_000;
const SHAPES: [RegExp, Exclude<DiagramNodeModel['kind'], undefined>][] = [
  [/^\{(.*)\}$/, 'decision'],
  [/^\(\((.*)\)\)$/, 'terminal'],
  [/^\((.*)\)$/, 'default'],
  [/^\[\((.*)\)\]$/, 'store'],
  [/^\[(.*)\]$/, 'default'],
];

const boundedLabel = (label: string) => {
  if (label.length > MAX_LABEL_LENGTH) throw new RangeError('Mermaid label is too long');
  return label;
};

function edgeParts(line: string): [string, string, string | undefined, string] | null {
  let at = line.length;
  let operator = '';
  for (const candidate of ['-.->', '--->', '-->']) {
    const index = line.indexOf(candidate);
    if (index >= 0 && index < at) {
      at = index;
      operator = candidate;
    }
  }
  if (!operator) return null;
  let target = line.slice(at + operator.length).trimStart();
  let label: string | undefined;
  if (target.startsWith('|')) {
    const end = target.indexOf('|', 1);
    if (end < 0) return null;
    label = boundedLabel(target.slice(1, end).trim());
    target = target.slice(end + 1).trimStart();
  }
  return [line.slice(0, at).trimEnd(), operator, label, target];
}

function ref(token: string, nodes: Map<string, DiagramNodeModel>): string {
  const match = token.trim().match(/^([A-Za-z0-9_-]+)(.*)$/s);
  if (!match) return token.trim();
  const [, id, rest] = match;
  // The regex's id and rest groups aren't optional, so a successful match
  // always captures both (rest may be an empty string, never undefined).
  if (id === undefined || rest === undefined) return token.trim();
  if (rest.trim()) {
    for (const [pattern, kind] of SHAPES) {
      const inner = rest.trim().match(pattern);
      if (inner && inner[1] !== undefined) {
        if (nodes.size >= MAX_NODES) throw new RangeError('Mermaid diagram has too many nodes');
        nodes.set(id, { id, label: boundedLabel(inner[1].replace(/^"|"$/g, '')), kind });
        return id;
      }
    }
  }
  if (!nodes.has(id)) {
    if (nodes.size >= MAX_NODES) throw new RangeError('Mermaid diagram has too many nodes');
    nodes.set(id, { id, label: boundedLabel(id) });
  }
  return id;
}

export function parseMermaidFlowchart(source: string): DiagramModel {
  if (source.length > MAX_SOURCE_LENGTH) throw new RangeError('Mermaid source is too long');
  const lines = source
    .trim()
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const head = lines.shift() ?? '';
  const direction = /LR/.test(head) ? 'LR' : 'TD';
  const nodes = new Map<string, DiagramNodeModel>();
  const edges: DiagramModel['edges'] = [];
  for (const line of lines) {
    if (line.startsWith('%%')) continue;
    const parts = edgeParts(line);
    if (parts) {
      const [fromToken, operator, label, toToken] = parts;
      const from = ref(fromToken, nodes);
      const to = ref(toToken, nodes);
      edges.push({
        id: `${from}->${to}-${edges.length}`,
        from,
        to,
        ...(label !== undefined && { label }),
        kind: operator === '-.->' ? 'weak' : 'default',
      });
    } else {
      ref(line, nodes);
    }
  }
  return { direction, nodes: [...nodes.values()], edges };
}
