/*
 * Dragged-node position overrides, optionally persisted to localStorage —
 * the workspace memory behind `draggable` + `persistKey` on the graph
 * compositions. Overrides merge OVER layout output, keyed by node id, so
 * they survive re-layout when the model changes.
 */
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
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
  const [workspace, setWorkspace] = useState(() => ({
    key: persistKey,
    overrides: readOverrides(persistKey),
  }));
  // React retries this render before rendering children, without changing the
  // handlers of the visible diagram if the new workspace suspends.
  if (workspace.key !== persistKey) {
    setWorkspace({ key: persistKey, overrides: readOverrides(persistKey) });
  }

  const latest = useRef(workspace);
  useLayoutEffect(() => {
    latest.current = workspace;
  }, [workspace]);

  // A keyboard move commits in the same event, before React flushes state.
  const update = useCallback((overrides: NodeOverrides) => {
    latest.current = { key: latest.current.key, overrides };
    setWorkspace(latest.current);
  }, []);

  const move = useCallback(
    (id: string, x: number, y: number) => {
      update(Object.assign(emptyOverrides(), latest.current.overrides, { [id]: { x, y } }));
    },
    [update],
  );

  /** Persist the current overrides — call when a move gesture settles. */
  const commit = useCallback(() => {
    const { key, overrides } = latest.current;
    if (!key || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(storageKey(key), JSON.stringify(overrides));
    } catch {
      // Storage full or blocked — the session keeps its in-memory positions.
    }
  }, []);

  const reset = useCallback(() => {
    const { key } = latest.current;
    update(emptyOverrides());
    if (!key || typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(storageKey(key));
    } catch {
      // Ignore — nothing to clear.
    }
  }, [update]);

  return { overrides: workspace.overrides, move, commit, reset };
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
