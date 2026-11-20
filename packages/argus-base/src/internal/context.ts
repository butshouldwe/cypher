import { createContext, useContext, type MutableRefObject } from 'react';
import type { ArgusBaseItem } from '../types';
import type { AperturePhase } from './use-aperture';

export interface ArgusBaseContextValue {
  items: readonly ArgusBaseItem[];
  open: boolean;
  /** -1 when `items` is empty. */
  activeIndex: number;
  activeItem: ArgusBaseItem | undefined;
  loop: boolean;
  openItem: (index: number) => void;
  close: () => void;
  goTo: (index: number) => void;
  previous: () => void;
  next: () => void;
  canGoPrevious: boolean;
  canGoNext: boolean;
  /** Instance-scoped anchor lookup for the Aperture morph — Trigger registers its rendered
   * element under itemId on mount, unregisters on unmount. */
  triggerRegistry: Map<string, HTMLElement>;
  /** Media's frame element, shared for the Aperture's FLIP "to" measurement — a stable ref, not
   * reactive state, so neither part re-renders when it attaches or detaches. */
  apertureFrameRef: MutableRefObject<HTMLElement | null>;
  /** Truthful open-morph phase; Viewer stamps data-phase from this. */
  phase: AperturePhase;
}

export const ArgusBaseContext = createContext<ArgusBaseContextValue | null>(null);

export function useArgusBaseContext(partName: string): ArgusBaseContextValue {
  const ctx = useContext(ArgusBaseContext);
  if (!ctx) {
    throw new Error(`argus-base: <${partName} /> must be rendered inside <Root>`);
  }
  return ctx;
}
