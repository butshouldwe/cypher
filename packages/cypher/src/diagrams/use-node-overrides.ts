/*
 * Dragged-node position overrides, optionally persisted to localStorage —
 * the workspace memory behind `draggable` + `persistKey` on the graph
 * compositions. Overrides merge OVER layout output, keyed by node id, so
 * they survive re-layout when the model changes.
 */
import { useCallback, useRef, useState } from 'react';
import type { DiagramModel } from './model';

export type NodeOverrides = Record<string, { x: number; y: number }>;

const storageKey = (persistKey: string) => `cy-diagram:${persistKey}`;
const emptyOverrides = (): NodeOverrides => Object.create(null) as NodeOverrides;

function readOverrides(persistKey?: string): NodeOverrides {
  if (!persistKey || typeof window === 'undefined') return emptyOverrides();
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey(persistKey)) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? Object.assign(emptyOverrides(), parsed)
      : emptyOverrides();
  } catch {
    return emptyOverrides();
  }
}

export function useNodeOverrides(persistKey?: string) {
  const [overrides, setOverrides] = useState<NodeOverrides>(() => readOverrides(persistKey));
  // Mirror kept in sync inside the callbacks (not render) so a move + commit
  // within one event handler sees the fresh positions despite state batching.
  const latest = useRef(overrides);
  const activeKey = useRef(persistKey);
  // eslint-disable-next-line react-hooks/refs -- Detect a key change before children render the old workspace positions.
  if (activeKey.current !== persistKey) {
    // eslint-disable-next-line react-hooks/refs -- Switch persistence keys atomically with the override reset.
    activeKey.current = persistKey;
    // eslint-disable-next-line react-hooks/refs -- Keep immediate move-and-commit handlers on the new workspace.
    latest.current = readOverrides(persistKey);
    // eslint-disable-next-line react-hooks/refs -- Render the same snapshot that immediate move-and-commit handlers read.
    setOverrides(latest.current);
  }

  const move = useCallback((id: string, x: number, y: number) => {
    latest.current = Object.assign(emptyOverrides(), latest.current, { [id]: { x, y } });
    setOverrides(latest.current);
  }, []);

  /** Persist the current overrides — call when a move gesture settles. */
  const commit = useCallback(() => {
    const key = activeKey.current;
    if (!key || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(storageKey(key), JSON.stringify(latest.current));
    } catch {
      // Storage full or blocked — the session keeps its in-memory positions.
    }
  }, []);

  const reset = useCallback(() => {
    latest.current = emptyOverrides();
    setOverrides(latest.current);
    const key = activeKey.current;
    if (!key || typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(storageKey(key));
    } catch {
      // Ignore — nothing to clear.
    }
  }, []);

  return { overrides, move, commit, reset };
}

export function applyNodeOverrides(model: DiagramModel, overrides: NodeOverrides): DiagramModel {
  if (Object.keys(overrides).length === 0) return model;
  return {
    ...model,
    nodes: model.nodes.map((node) => {
      const override = Object.hasOwn(overrides, node.id) ? overrides[node.id] : undefined;
      return override ? { ...node, x: override.x, y: override.y } : node;
    }),
  };
}
