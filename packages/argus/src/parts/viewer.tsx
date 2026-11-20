import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { useArgusContext } from '../internal/context';

export interface ArgusViewerProps {
  label?: string;
  className?: string;
  style?: CSSProperties;
  render?: ComponentProps<typeof BaseDialog.Popup>['render'];
  backdropClassName?: string;
  children?: ReactNode;
  /** Composed with the internal popup ref (fullscreen guard, viewerRef on
   *  context) — never replaces it. */
  ref?: Ref<HTMLElement> | undefined;
}

const backdropStyle: CSSProperties = { position: 'fixed', inset: 0 };

const popupStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  width: '100%',
  height: '100dvh',
  padding:
    'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)',
};

/** The offscreen-but-audible clip pattern (§5) — no host CSS class needed. */
const visuallyHiddenStyle: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

/** SSR-safe; jsdom's matchMedia stub reports `matches: false`, i.e. landscape. */
const usePortraitOrientation = (): boolean => {
  const [portrait, setPortrait] = useState(() =>
    typeof matchMedia === 'undefined' ? false : matchMedia('(orientation: portrait)').matches,
  );
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const mql = matchMedia('(orientation: portrait)');
    const onChange = () => setPortrait(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return portrait;
};

/**
 * The dialog surface. Esc, focus trap, scroll lock, and focus return are
 * Base UI's job — this only owns the phase/orientation data and arrow-key
 * paging, both loop-aware through context.
 */
export const Viewer = ({
  label,
  className,
  style,
  render,
  backdropClassName,
  children,
  ref,
}: ArgusViewerProps) => {
  const {
    label: contextLabel,
    previous,
    next,
    goTo,
    items,
    activeIndex,
    viewerRef,
    physicsRef,
    phase,
  } = useArgusContext('Viewer');
  const portrait = usePortraitOrientation();

  // Live region (§5): announces "Item N of COUNT" + the active caption's
  // plain text (read off Caption's own DOM node, so it stays correct for
  // any caption content, not just strings) on real item-to-item navigation
  // only — the -1→open and open→-1 transitions aren't "navigation".
  const [announcement, setAnnouncement] = useState('');
  const prevIndexRef = useRef(activeIndex);
  useEffect(() => {
    const prevIndex = prevIndexRef.current;
    prevIndexRef.current = activeIndex;
    const navigated = prevIndex >= 0 && activeIndex >= 0 && prevIndex !== activeIndex;
    if (!navigated) return;
    const captionText = viewerRef.current
      ?.querySelector('[data-argus-caption]')
      ?.textContent?.trim();
    setAnnouncement(
      `Item ${activeIndex + 1} of ${items.length}${captionText ? `. ${captionText}` : ''}`,
    );
  }, [activeIndex, items.length, viewerRef]);

  // Fullscreen Esc guard (PRD §11.B item 7, ratified): capture-phase on the
  // popup itself runs before Base UI's own document-level bubble-phase
  // Escape handler (floating-ui-react's useDismiss), so stopPropagation
  // here reliably keeps the dialog open while a consumer-rolled fullscreen
  // exits fullscreen on the first Esc; a second Esc then closes the dialog.
  const onCapturePopupKeyDown = useCallback(
    (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const popup = viewerRef.current;
      if (popup && document.fullscreenElement?.contains(popup)) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    [viewerRef],
  );

  const setViewerRef = useCallback(
    (node: HTMLDivElement | null) => {
      viewerRef.current?.removeEventListener('keydown', onCapturePopupKeyDown, true);
      viewerRef.current = node;
      node?.addEventListener('keydown', onCapturePopupKeyDown, true);
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [viewerRef, onCapturePopupKeyDown, ref],
  );

  // Print (§7): JS-only toggle of the popup's `hidden` attribute — Argus
  // ships zero stylesheets, so `@media print` isn't an option here. Some
  // print-to-PDF/preview paths never fire `beforeprint`; that gap is a
  // documented, out-of-scope limitation, not a bug in this listener.
  useEffect(() => {
    const onBeforePrint = () => {
      if (viewerRef.current) viewerRef.current.hidden = true;
    };
    const onAfterPrint = () => {
      if (viewerRef.current) viewerRef.current.hidden = false;
    };
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, [viewerRef]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Native video controls own their own keyboard behavior (§3.1) — don't
    // hijack arrows/Home/End/zoom keys while focus is inside the video.
    if (event.target instanceof HTMLVideoElement) return;
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const keys: Record<string, () => void> = {
      ArrowLeft: rtl ? next : previous,
      ArrowRight: rtl ? previous : next,
      Home: () => goTo(0),
      End: () => goTo(items.length - 1),
      // Non-gesture zoom path (§5) — pinch/wheel can't be the only way in.
      '+': () => physicsRef.current?.zoomBy(1.5),
      '=': () => physicsRef.current?.zoomBy(1.5),
      '-': () => physicsRef.current?.zoomBy(1 / 1.5),
    };
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  };

  return (
    <>
      <BaseDialog.Backdrop
        data-argus-backdrop=""
        className={backdropClassName}
        style={backdropStyle}
      />
      <BaseDialog.Popup
        ref={setViewerRef}
        data-argus-viewer=""
        data-phase={phase}
        data-orientation={portrait ? 'portrait' : 'landscape'}
        aria-label={label ?? contextLabel}
        className={className}
        style={{ ...popupStyle, ...style }}
        render={render}
        onKeyDown={onKeyDown}
      >
        <div data-argus-live="" aria-live="polite" style={visuallyHiddenStyle}>
          {announcement}
        </div>
        {children}
      </BaseDialog.Popup>
    </>
  );
};
