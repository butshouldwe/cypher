import { useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useArgusBaseContext } from '../internal/context';
import { GestureContext } from '../internal/gesture-context';

export interface ViewerProps {
  /** Accessible name for the dialog surface. */
  label: string;
  className?: string;
  children?: ReactNode;
  /**
   * No `render` prop here, deliberately — unlike every other part, the `<dialog>` tag itself is
   * load-bearing (top-layer membership, `::backdrop`, platform inertness all come from it being
   * a real `<dialog>`). Swapping the rendered tag would silently break the one thing this
   * component exists to prove, so the styling seam here is `className` only.
   */
}

/**
 * Functional-only inline styles: the native `<dialog>` UA stylesheet (centered box, border,
 * intrinsic max-width/height, padding) is neutralized so the surface is genuinely full-viewport
 * — not because argus-base has an opinion about how it should look, but because "full-bleed
 * overlay" is a functional requirement (safe-area insets, `100dvh`) the platform default fights.
 */
const FUNCTIONAL_STYLE: CSSProperties = {
  position: 'fixed',
  inset: 0,
  width: '100vw',
  height: '100dvh',
  maxWidth: 'none',
  maxHeight: 'none',
  margin: 0,
  padding: 0,
  border: 'none',
  boxSizing: 'border-box',
  background: 'transparent',
  color: 'inherit',
  paddingTop: 'env(safe-area-inset-top)',
  paddingRight: 'env(safe-area-inset-right)',
  paddingBottom: 'env(safe-area-inset-bottom)',
  paddingLeft: 'env(safe-area-inset-left)',
};

function useOrientation(): 'portrait' | 'landscape' {
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function')
      return 'landscape';
    return window.matchMedia('(orientation: portrait)').matches ? 'portrait' : 'landscape';
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(orientation: portrait)');
    const handleChange = () => setOrientation(mql.matches ? 'portrait' : 'landscape');
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  return orientation;
}

export function Viewer({ label, className, children }: ViewerProps) {
  const ctx = useArgusBaseContext('Viewer');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const scrollLockRef = useRef<{ overflow: string; paddingRight: string } | null>(null);
  const orientation = useOrientation();
  const gestureHandleRef = useContext(GestureContext);

  // Drive the native dialog from Root's `open` state via showModal()/close() — the dialog owns
  // top-layer membership, `::backdrop`, and background inertness once open.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (ctx.open && !dialog.open) {
      previouslyFocusedRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    } else if (!ctx.open && dialog.open) {
      dialog.close();
    }
  }, [ctx.open]);

  // `cancel` (Esc, or any UA-driven dismissal) closes — we own state, so prevent the dialog's
  // own default close and let Root's `close()` drive it instead.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleCancel = (event: Event) => {
      event.preventDefault();
      ctx.close();
    };
    dialog.addEventListener('cancel', handleCancel);
    return () => dialog.removeEventListener('cancel', handleCancel);
  }, [ctx]);

  // Explicit focus restore on close — do not trust engines to agree on where focus lands.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      previouslyFocusedRef.current?.focus();
      previouslyFocusedRef.current = null;
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, []);

  // Body scroll-lock while open, restored to the exact prior value, with scrollbar-gutter
  // compensation so the page doesn't shift width when the scrollbar disappears.
  useEffect(() => {
    if (!ctx.open) return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const previous = {
      overflow: document.body.style.overflow,
      paddingRight: document.body.style.paddingRight,
    };
    scrollLockRef.current = previous;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      const currentPaddingRight =
        Number.parseFloat(getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${currentPaddingRight + scrollbarWidth}px`;
    }
    return () => {
      document.body.style.overflow = previous.overflow;
      document.body.style.paddingRight = previous.paddingRight;
      scrollLockRef.current = null;
    };
  }, [ctx.open]);

  // Keyboard nav: ArrowLeft/Right, Home/End, and the non-gesture zoom path (PRD §5 — pinch/wheel
  // can never be the only way to zoom). Loop-awareness lives in Root's previous/next/goTo; zoom
  // reaches Media's gesture engine via GestureContext, not a re-render (see its doc comment).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.key) {
        case 'ArrowLeft':
          ctx.previous();
          break;
        case 'ArrowRight':
          ctx.next();
          break;
        case 'Home':
          ctx.goTo(0);
          break;
        case 'End':
          ctx.goTo(ctx.items.length - 1);
          break;
        case '+':
        case '=':
          gestureHandleRef?.current?.zoomIn();
          break;
        case '-':
          gestureHandleRef?.current?.zoomOut();
          break;
        default:
          return;
      }
      event.preventDefault();
    };
    dialog.addEventListener('keydown', handleKeyDown);
    return () => dialog.removeEventListener('keydown', handleKeyDown);
  }, [ctx, gestureHandleRef]);

  return (
    <dialog
      ref={dialogRef}
      className={className}
      aria-label={label}
      data-argus-base-viewer=""
      data-phase={ctx.phase}
      data-orientation={orientation}
      style={FUNCTIONAL_STYLE}
    >
      {children}
    </dialog>
  );
}
