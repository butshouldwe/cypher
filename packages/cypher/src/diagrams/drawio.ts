/*
 * D26 — .drawio XML → DiagramModel. Reads mxGraphModel cells: vertices
 * become nodes (with geometry preserved), edges become edges. Styles are
 * deliberately dropped — the point is rendering drawio CONTENT in the
 * active Cypher theme, not reproducing drawio's look.
 */
import type { DiagramModel } from './model';

const MAX_SOURCE_LENGTH = 200_000;
const MAX_LABEL_LENGTH = 10_000;
const MAX_CELLS = 2_000;

function labelText(value: string): string {
  if (value.length > MAX_LABEL_LENGTH) throw new RangeError('draw.io label is too long');
  const text: string[] = [];
  let cursor = 0;
  while (true) {
    const open = value.indexOf('<', cursor);
    if (open < 0) {
      text.push(value.slice(cursor));
      break;
    }
    const close = value.indexOf('>', open + 1);
    if (close < 0) {
      text.push(value.slice(cursor));
      break;
    }
    text.push(value.slice(cursor, open), ' ');
    cursor = close + 1;
  }
  return text.join('').trim();
}

export function parseDrawio(xml: string): DiagramModel {
  if (xml.length > MAX_SOURCE_LENGTH) throw new RangeError('draw.io source is too long');
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const cells = [...doc.querySelectorAll('mxCell')];
  if (cells.length > MAX_CELLS) throw new RangeError('draw.io diagram has too many cells');
  const nodes: DiagramModel['nodes'] = [];
  const edges: DiagramModel['edges'] = [];
  for (const cell of cells) {
    const id = cell.getAttribute('id') ?? '';
    const value = labelText(cell.getAttribute('value') ?? '');
    if (cell.getAttribute('vertex') === '1') {
      const geometry = cell.querySelector('mxGeometry');
      const style = cell.getAttribute('style') ?? '';
      nodes.push({
        id,
        label: value || id,
        kind: style.includes('rhombus')
          ? 'decision'
          : style.includes('cylinder')
            ? 'store'
            : 'default',
        x:
          Number(geometry?.getAttribute('x') ?? 0) +
          Number(geometry?.getAttribute('width') ?? 120) / 2,
        y:
          Number(geometry?.getAttribute('y') ?? 0) +
          Number(geometry?.getAttribute('height') ?? 40) / 2,
        w: Number(geometry?.getAttribute('width') ?? 120),
        h: Number(geometry?.getAttribute('height') ?? 40),
      });
    } else if (cell.getAttribute('edge') === '1') {
      edges.push({
        id,
        from: cell.getAttribute('source') ?? '',
        to: cell.getAttribute('target') ?? '',
        ...(value && { label: value }),
      });
    }
  }
  return { direction: 'TD', nodes, edges };
}
