import { useCallback, useState, type CSSProperties, type ReactNode } from 'react';
import { useArgusContext } from '../internal/context';
import { useMediaPhysics } from '../internal/use-media-physics';
import { useApertureFrame } from '../internal/use-aperture';
import type { ArgusItem } from '../types';

export interface ArgusMediaProps {
  className?: string;
  style?: CSSProperties;
  renderError?: (item: ArgusItem) => ReactNode;
}

const hiddenStyle = { display: 'none' } as const;
/** touchAction: 'none' is functional, not decorative — the gesture engine owns the touch. */
const stageStyle: CSSProperties = { touchAction: 'none' };

/** Broken media is a designed absence — no browser broken-image icon. */
export const Media = ({ className, style, renderError }: ArgusMediaProps) => {
  const context = useArgusContext('Media');
  const { activeItem, activeIndex, items, activeId, instanceId, phase, pendingFlipRef, setPhase } =
    context;
  const [erroredId, setErroredId] = useState<string | null>(null);
  const physics = useMediaPhysics(context);
  const setApertureFrame = useApertureFrame({
    instanceId,
    activeId,
    phase,
    pendingFlipRef,
    setPhase,
  });

  // Composes physics's own frame tracking with the Aperture's — the frame
  // callback ref is the portal-late-mount hand-off point for both.
  const setFrameRef = useCallback(
    (node: HTMLDivElement | null) => {
      physics.frameRef.current = node;
      setApertureFrame(node);
    },
    [physics.frameRef, setApertureFrame],
  );

  if (!activeItem) return null;

  const kind = activeItem.kind ?? 'image';
  const errored = erroredId === activeItem.id;
  const neighbors = [items[activeIndex - 1], items[activeIndex + 1]].filter(
    (item): item is ArgusItem => Boolean(item),
  );

  return (
    <div
      data-argus-media=""
      data-kind={kind}
      data-error={errored ? '' : undefined}
      className={className}
      style={{ ...stageStyle, ...style }}
      ref={physics.setStageRef}
      onPointerDown={physics.onPointerDown}
      onPointerMove={physics.onPointerMove}
      onPointerUp={physics.onPointerUp}
      onPointerCancel={physics.onPointerCancel}
    >
      <div data-argus-frame="" ref={setFrameRef}>
        {errored ? (
          (renderError?.(activeItem) ?? null)
        ) : activeItem.kind === 'video' ? (
          <video
            controls
            playsInline={activeItem.playsInline ?? true}
            poster={activeItem.poster}
            muted={activeItem.muted}
            src={activeItem.src}
            preload="metadata"
            onError={() => setErroredId(activeItem.id)}
          />
        ) : (
          <img
            src={activeItem.src}
            srcSet={activeItem.srcSet}
            sizes={activeItem.sizes}
            alt={activeItem.alt}
            draggable={false}
            decoding="async"
            style={{ maxWidth: '100%', maxHeight: '100%' }}
            onError={() => setErroredId(activeItem.id)}
          />
        )}
      </div>
      {/* Neighbors preload as decoded-ahead images; video neighbors have no
          equivalent lightweight preload primitive, so they're skipped. */}
      {neighbors
        .filter((neighbor) => (neighbor.kind ?? 'image') === 'image')
        .map((neighbor) => (
          <img
            key={neighbor.id}
            src={neighbor.src}
            alt=""
            aria-hidden="true"
            decoding="async"
            style={hiddenStyle}
          />
        ))}
    </div>
  );
};
