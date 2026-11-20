import { createContext, type MutableRefObject } from 'react';

/**
 * The imperative surface Viewer's keyboard handler needs from Media's gesture engine — nothing
 * more. Kept separate from `ArgusBaseContext` (the public gallery state) on purpose: this is a
 * private wiring detail between two parts, not gallery state any part or consumer should read.
 */
export interface GestureHandle {
  zoomIn: () => void;
  zoomOut: () => void;
}

/**
 * The context VALUE is a ref object, not the handle itself. Root creates one stable
 * `useRef<GestureHandle | null>(null)` and provides it; Media's gesture-engine hook mutates
 * `.current` directly when it attaches/detaches its engine, and Viewer reads `.current` inside its
 * keydown handler. Because the ref object's identity never changes, no part ever re-renders when
 * the engine attaches, detaches, or is called — the whole keyboard-zoom path costs zero React
 * re-renders, matching the same hot-path discipline as the pointer path.
 */
export const GestureContext = createContext<MutableRefObject<GestureHandle | null> | null>(null);
