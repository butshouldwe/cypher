/*
 * D28 — layout engines. Layered DAG (longest-path) for flowcharts and
 * architecture; ring layout for topology. Crossing-minimizing ordering is
 * dagre-grade (BFS seed, weighted-median sweeps, transpose, keep-best) but
 * dependency-free.
 */
import type { DiagramModel } from './model';

const NODE_W = 148;
const NODE_H = 46;
const GAP_MAIN = 84;
const GAP_CROSS = 40;
const MAX_LAYOUT_NODES = 256;
const MAX_LAYOUT_EDGES = 1024;

export function layoutLayered(model: DiagramModel): DiagramModel {
  if (model.nodes.length > MAX_LAYOUT_NODES) {
    throw new RangeError(`Diagram layout is limited to ${MAX_LAYOUT_NODES} nodes`);
  }
  if (model.edges.length > MAX_LAYOUT_EDGES) {
    throw new RangeError(`Diagram layout is limited to ${MAX_LAYOUT_EDGES} edges`);
  }
  const direction = model.direction ?? 'TD';
  // Rank on the acyclic graph: drop the back-edges of every cycle (every
  // real "revise plan" loop), then longest-path over what remains. Each
  // node sits one row below its deepest forward parent, so a cycle lays out
  // compactly and its back-edge simply draws upward — no depth inflation,
  // no unbounded relaxation.
  const back = feedbackEdges(model);
  const forward = model.edges.filter((edge) => !back.has(edge.id));
  const depth = new Map<string, number>();
  const queue = model.nodes
    .filter((node) => !forward.some((edge) => edge.to === node.id))
    .map((node) => node.id);
  for (const id of queue) depth.set(id, 0);
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const edge of forward.filter((e) => e.from === id)) {
      const next = Math.max(depth.get(edge.to) ?? 0, (depth.get(id) ?? 0) + 1);
      if (next !== (depth.get(edge.to) ?? -1)) {
        depth.set(edge.to, next);
        queue.push(edge.to);
      }
    }
  }
  const layers: string[][] = [];
  for (const node of model.nodes) {
    const d = depth.get(node.id) ?? 0;
    (layers[d] ??= []).push(node.id);
  }
  orderLayers(layers, model);
  const byId = new Map(model.nodes.map((node) => [node.id, node]));
  const crossGap = direction === 'TD' ? GAP_CROSS : GAP_CROSS + 14;
  const cross = new Map<string, number>();
  for (const row of layers) {
    const sizes = row.map((id) => {
      const node = byId.get(id)!;
      return direction === 'TD' ? (node.w ?? NODE_W) : (node.h ?? NODE_H);
    });
    let cursor = -(sizes.reduce((sum, size) => sum + size, 0) + crossGap * (row.length - 1)) / 2;
    row.forEach((id, index) => {
      cross.set(id, cursor + sizes[index]! / 2);
      cursor += sizes[index]! + crossGap;
    });
  }
  const mainSizes = layers.map((row) =>
    Math.max(
      ...row.map((id) => {
        const node = byId.get(id)!;
        return direction === 'TD' ? (node.h ?? NODE_H) : (node.w ?? NODE_W);
      }),
    ),
  );
  const main: number[] = [];
  for (let index = 0; index < mainSizes.length; index++) {
    main[index] =
      index === 0
        ? 0
        : main[index - 1]! + mainSizes[index - 1]! / 2 + GAP_MAIN + mainSizes[index]! / 2;
  }
  const nodes = model.nodes.map((node) => {
    const d = depth.get(node.id) ?? 0;
    return {
      ...node,
      x: direction === 'TD' ? cross.get(node.id)! : main[d]!,
      y: direction === 'TD' ? main[d]! : cross.get(node.id)!,
    };
  });
  // Shift into positive space with padding.
  const minX = nodes.length
    ? Math.min(...nodes.map((node) => node.x! - (node.w ?? NODE_W) / 2))
    : 0;
  const minY = nodes.length
    ? Math.min(...nodes.map((node) => node.y! - (node.h ?? NODE_H) / 2))
    : 0;
  return {
    ...model,
    direction,
    nodes: nodes.map((node) => ({ ...node, x: node.x! - minX + 24, y: node.y! - minY + 28 })),
  };
}

/*
 * The back-edges of the graph — those that close a cycle — found by a DFS
 * that flags any edge pointing at a node still on the recursion stack.
 * Removing them yields the DAG we rank; the edges themselves still draw,
 * upward, since their target sits in a shallower row.
 */
function feedbackEdges(model: DiagramModel): Set<string> {
  const out = new Map<string, { to: string; id: string }[]>();
  for (const edge of model.edges) {
    out.set(edge.from, [...(out.get(edge.from) ?? []), { to: edge.to, id: edge.id }]);
  }
  const visited = new Set<string>();
  const stack = new Set<string>();
  const back = new Set<string>();
  const visit = (id: string) => {
    visited.add(id);
    stack.add(id);
    for (const edge of out.get(id) ?? []) {
      if (stack.has(edge.to)) back.add(edge.id);
      else if (!visited.has(edge.to)) visit(edge.to);
    }
    stack.delete(id);
  };
  for (const node of model.nodes) if (!visited.has(node.id)) visit(node.id);
  return back;
}

/*
 * Crossing-minimizing ordering, dagre-style. Seed each layer by first-visit
 * time in a BFS from the roots (so connected nodes start adjacent), then
 * alternate down/up sweeps that place every node at the weighted median of
 * its fixed-layer neighbors, follow each sweep with a transpose pass
 * (adjacent swaps that lower the crossing count), and keep the fewest-
 * crossing arrangement seen. Edges that skip a layer aren't split into
 * dummy nodes, so their crossings aren't counted — everything else is.
 */
function orderLayers(layers: string[][], model: DiagramModel): void {
  const inbound = new Map<string, string[]>();
  const outbound = new Map<string, string[]>();
  for (const edge of model.edges) {
    inbound.set(edge.to, [...(inbound.get(edge.to) ?? []), edge.from]);
    outbound.set(edge.from, [...(outbound.get(edge.from) ?? []), edge.to]);
  }

  seedByBreadthFirst(layers, outbound);

  let best = snapshot(layers);
  let bestCount = totalCrossings(layers, model);

  for (let sweep = 0; sweep < 8 && bestCount > 0; sweep++) {
    const down = sweep % 2 === 0;
    const neighbors = down ? inbound : outbound;
    const from = down ? 1 : layers.length - 2;
    for (let i = from; down ? i < layers.length : i >= 0; i += down ? 1 : -1) {
      const layer = layers[i];
      if (!layer || layer.length < 2) continue;
      const order = positionsOf(layers);
      const weight = new Map<string, number | undefined>();
      for (const id of layer) {
        const at = (neighbors.get(id) ?? [])
          .map((n) => order.get(n))
          .filter((p): p is number => p !== undefined);
        weight.set(id, weightedMedian(at));
      }
      sortFixedKeepingGaps(layer, weight);
    }
    transpose(layers, model);
    const count = totalCrossings(layers, model);
    if (count < bestCount) {
      bestCount = count;
      best = snapshot(layers);
    }
  }

  layers.forEach((layer, i) => {
    if (layer && best[i]) layer.splice(0, layer.length, ...best[i]);
  });
}

const snapshot = (layers: string[][]): string[][] =>
  layers.map((layer) => (layer ? [...layer] : layer));

function positionsOf(layers: string[][]): Map<string, number> {
  const order = new Map<string, number>();
  for (const layer of layers) layer?.forEach((id, i) => order.set(id, i));
  return order;
}

/*
 * Reorder only the nodes that have a median weight, slotting them back into
 * the positions those nodes held — a node with no fixed neighbor stays
 * exactly where it is (dagre's fixed-gap trick).
 */
function sortFixedKeepingGaps(layer: string[], weight: Map<string, number | undefined>): void {
  const movable = layer
    .filter((id) => weight.get(id) !== undefined)
    .sort((a, b) => weight.get(a)! - weight.get(b)!);
  let m = 0;
  for (let i = 0; i < layer.length; i++) {
    // movable holds exactly one entry per layer[i] with a defined weight, in
    // the order they're visited here, so movable[m] is always in range.
    if (weight.get(layer[i]!) !== undefined) layer[i] = movable[m++]!;
  }
}

/* dagre's weighted median of the neighbor positions (undefined if none). */
function weightedMedian(positions: number[]): number | undefined {
  if (positions.length === 0) return undefined;
  const sorted = [...positions].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  // All indices below are within [0, sorted.length) given the length checks
  // above (length >= 1, and >= 3 once the length-2 case returns).
  if (sorted.length % 2 === 1) return sorted[mid]!;
  if (sorted.length === 2) return (sorted[0]! + sorted[1]!) / 2;
  const left = sorted[mid - 1]! - sorted[0]!;
  const right = sorted[sorted.length - 1]! - sorted[mid]!;
  return left + right === 0
    ? (sorted[mid - 1]! + sorted[mid]!) / 2
    : (sorted[mid - 1]! * right + sorted[mid]! * left) / (left + right);
}

/* Greedy adjacent-swap pass: swap same-layer neighbors while it lowers crossings. */
function transpose(layers: string[][], model: DiagramModel): void {
  let improved = true;
  let guard = 0;
  while (improved && guard++ < 4) {
    improved = false;
    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      if (!layer || layer.length < 2) continue;
      for (let j = 0; j < layer.length - 1; j++) {
        const before = crossingsAround(i, layers, model);
        // j and j + 1 are both < layer.length by the loop bound above.
        [layer[j], layer[j + 1]] = [layer[j + 1]!, layer[j]!];
        if (crossingsAround(i, layers, model) < before) improved = true;
        else [layer[j], layer[j + 1]] = [layer[j + 1]!, layer[j]!];
      }
    }
  }
}

const crossingsAround = (i: number, layers: string[][], model: DiagramModel): number =>
  crossingsBetween(layers[i - 1], layers[i], model) +
  crossingsBetween(layers[i], layers[i + 1], model);

function totalCrossings(layers: string[][], model: DiagramModel): number {
  let total = 0;
  for (let i = 0; i < layers.length - 1; i++) {
    total += crossingsBetween(layers[i], layers[i + 1], model);
  }
  return total;
}

/* Count edge crossings between two adjacent layers. */
function crossingsBetween(
  upper: string[] | undefined,
  lower: string[] | undefined,
  model: DiagramModel,
): number {
  if (!upper || !lower) return 0;
  const u = new Map(upper.map((id, i) => [id, i]));
  const l = new Map(lower.map((id, i) => [id, i]));
  const pairs: [number, number][] = [];
  for (const edge of model.edges) {
    const a = u.get(edge.from);
    const b = l.get(edge.to);
    if (a !== undefined && b !== undefined) pairs.push([a, b]);
  }
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const tree = new Uint32Array(lower.length + 1);
  const prefix = (position: number) => {
    let count = 0;
    for (let i = position + 1; i > 0; i -= i & -i) count += tree[i]!;
    return count;
  };
  const add = (position: number) => {
    for (let i = position + 1; i < tree.length; i += i & -i) tree[i]!++;
  };
  let crossings = 0;
  let seen = 0;
  for (let start = 0; start < pairs.length;) {
    let end = start + 1;
    while (end < pairs.length && pairs[end]![0] === pairs[start]![0]) end++;
    for (let i = start; i < end; i++) crossings += seen - prefix(pairs[i]![1]);
    for (let i = start; i < end; i++) add(pairs[i]![1]);
    seen += end - start;
    start = end;
  }
  return crossings;
}

/* Seed each layer's order by first-visit time in a BFS down from the top. */
function seedByBreadthFirst(layers: string[][], outbound: Map<string, string[]>): void {
  const visit = new Map<string, number>();
  let counter = 0;
  const queue: string[] = [...(layers[0] ?? [])];
  for (const id of queue) visit.set(id, counter++);
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const next of outbound.get(id) ?? []) {
      if (!visit.has(next)) {
        visit.set(next, counter++);
        queue.push(next);
      }
    }
  }
  const rank = (id: string) => visit.get(id) ?? Number.POSITIVE_INFINITY;
  for (const layer of layers) if (layer) layer.sort((a, b) => rank(a) - rank(b));
}

/** Frame content (0,0 → content) inside a host box: centered, capped upscale. */
export function fitViewport(
  content: { width: number; height: number },
  host: { width: number; height: number },
  pad = 16,
  maxZoom = 1.5,
): { x: number; y: number; zoom: number } {
  const cw = Math.max(content.width, 1);
  const ch = Math.max(content.height, 1);
  const zoom = Math.min(
    maxZoom,
    Math.max(0.2, Math.min((host.width - pad * 2) / cw, (host.height - pad * 2) / ch)),
  );
  return { x: (host.width - cw * zoom) / 2, y: (host.height - ch * zoom) / 2, zoom };
}

export function layoutBounds(
  model: DiagramModel,
  extents: readonly { x: number; y: number; width: number; height: number }[] = [],
): { x: number; y: number; width: number; height: number } {
  const left = model.nodes.map((node) => (node.x ?? 0) - (node.w ?? NODE_W) / 2);
  const top = model.nodes.map((node) => (node.y ?? 0) - (node.h ?? NODE_H) / 2);
  const right = model.nodes.map((node) => (node.x ?? 0) + (node.w ?? NODE_W) / 2);
  const bottom = model.nodes.map((node) => (node.y ?? 0) + (node.h ?? NODE_H) / 2);
  const x = Math.min(0, ...left.map((value) => value - 24), ...extents.map((rect) => rect.x));
  const y = Math.min(0, ...top.map((value) => value - 28), ...extents.map((rect) => rect.y));
  const maxX = Math.max(
    344,
    ...right.map((value) => value + 24),
    ...extents.map((rect) => rect.x + rect.width),
  );
  const maxY = Math.max(
    240,
    ...bottom.map((value) => value + 40),
    ...extents.map((rect) => rect.y + rect.height),
  );
  return { x, y, width: maxX - x, height: maxY - y };
}

/** Hub-and-ring placement for topology maps. */
export function layoutRing(model: DiagramModel, centerId?: string): DiagramModel {
  const hub = centerId ?? model.nodes[0]?.id;
  const others = model.nodes.filter((node) => node.id !== hub);
  // Floor keeps a visible edge shaft between two 148-wide nodes even on the
  // squashed horizontal spokes (2 x half-width + trims + ~50px of line).
  const radius = Math.max(230, others.length * 40);
  const nodes = model.nodes.map((node) => {
    if (node.id === hub) return { ...node, x: radius + 100, y: radius * 0.72 + 60 };
    const index = others.findIndex((o) => o.id === node.id);
    const angle = (index / others.length) * Math.PI * 2 - Math.PI / 2;
    return {
      ...node,
      x: radius + 100 + Math.cos(angle) * radius,
      y: radius * 0.72 + 60 + Math.sin(angle) * radius * 0.72,
    };
  });
  return { ...model, nodes };
}
