import { createContext, useContext, type RefObject } from 'react';
import type { ArgusItem } from '../types';

/** The physics hook's imperative surface — the non-gesture zoom path (§5). */
export interface ArgusPhysicsApi {
  zoomBy(factor: number): void;
  reset(): void;
}

/**
 * The Aperture arc, truthfully: 'aperture' while the open morph (VT or
 * FLIP) is running, 'gaze' once it settles. `Viewer` only mounts while
 * open, so the closed 'shadow' phase from `ArgusPhase` (types.ts) has no
 * state to track here.
 */
export type AperturePhase = 'aperture' | 'gaze';

/**
 * A FLIP fallback queued by the open orchestration for `Media`'s frame
 * callback ref to consume once the (possibly portal-delayed) frame mounts.
 */
export interface PendingFlip {
  id: string;
  fromRect: { left: number; top: number; width: number; height: number };
}

export interface ArgusContextValue {
  items: ArgusItem[];
  activeId: string | null;
  /** -1 when closed. */
  activeIndex: number;
  activeItem: ArgusItem | null;
  open: boolean;
  loop: boolean;
  label: string;
  setActive(id: string | null): void;
  openItem(id: string): void;
  close(): void;
  next(): void;
  previous(): void;
  goTo(index: number): void;
  /** The Viewer's popup element — Media's physics dims it during dismiss-drag. */
  viewerRef: RefObject<HTMLElement | null>;
  /** Set by Media's physics hook; Viewer's keyboard zoom calls through it. */
  physicsRef: RefObject<ArgusPhysicsApi | null>;
  /**
   * Instance-scoped trigger lookup — Root owns the Map, Trigger registers
   * on mount/unregisters on unmount. The Aperture's FLIP/VT anchor source;
   * two Roots with identical item ids stay independent by construction.
   */
  triggerRegistry: Map<string, HTMLElement>;
  /** `useId`-derived; scopes `view-transition-name` so multiple Roots never collide. */
  instanceId: string;
  /** Truthful open-morph phase; Viewer stamps data-phase from this. */
  phase: AperturePhase;
  setPhase(phase: AperturePhase): void;
  /** Set by the open orchestration; consumed once by Media's frame ref. */
  pendingFlipRef: RefObject<PendingFlip | null>;
}

export const ArgusContext = createContext<ArgusContextValue | null>(null);

/** Every part reads through here so the "used outside Root" error names itself. */
export const useArgusContext = (partName: string): ArgusContextValue => {
  const value = useContext(ArgusContext);
  if (!value) {
    throw new Error(`Argus.${partName} must be rendered inside <Argus.Root>.`);
  }
  return value;
};
