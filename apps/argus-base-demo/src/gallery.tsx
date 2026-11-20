import {
  Root,
  Trigger,
  Viewer,
  Media,
  Caption,
  Previous,
  Next,
  Close,
  Filmstrip,
  type ArgusBaseItem,
  type FilmstripSide,
} from '@butshouldwe/argus-base';

export interface GalleryProps {
  items: readonly ArgusBaseItem[];
  /** Reference palette — stamped on the wall root as `data-palette`, same custom-property scope
   * the Storybook toolbar decorator uses on `document.documentElement`. Lets a story force a
   * palette regardless of the global toolbar setting. */
  palette?: 'planetarium' | 'hermes';
  filmstripSide?: FilmstripSide;
  dir?: 'ltr' | 'rtl';
  defaultOpen?: boolean;
  loop?: boolean;
}

/**
 * The demo's full composition: a mosaic trigger wall (CSS columns, see demo.css) plus the Viewer
 * stack. Every visual is styled purely against `[data-argus-base-*]` selectors and the demo's own
 * classes — nothing here reaches into either twin's source.
 */
export function Gallery({
  items,
  palette,
  filmstripSide = 'bottom',
  dir = 'ltr',
  defaultOpen,
  loop,
}: GalleryProps) {
  return (
    <div className="demo-stage" data-palette={palette} dir={dir}>
      <Root items={items} defaultOpen={defaultOpen} loop={loop}>
        <div className="demo-wall">
          {items.map((item) => (
            <Trigger
              key={item.id}
              itemId={item.id}
              className="demo-wall-trigger"
              render={
                <button type="button" className="demo-wall-trigger" data-kind={item.kind}>
                  <img
                    className="demo-wall-thumb"
                    src={item.thumb ?? (item.kind === 'image' ? item.src : item.poster)}
                    alt=""
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="demo-visually-hidden">{item.alt}</span>
                </button>
              }
            />
          ))}
        </div>
        <Viewer label="Plate viewer" className="demo-viewer">
          <div className="demo-viewer-chrome" data-filmstrip-side={filmstripSide}>
            <Media
              className="demo-media"
              renderError={(item) => (
                <div className="demo-media-error">Could not load {item.alt}.</div>
              )}
            />
            <Previous className="demo-nav demo-nav-previous" />
            <Next className="demo-nav demo-nav-next" />
            <Close className="demo-nav demo-close" />
            <div className="demo-caption-plate">
              <Caption className="demo-caption" />
            </div>
            <Filmstrip
              side={filmstripSide}
              cellSize={72}
              className="demo-filmstrip"
              trackClassName="demo-filmstrip-track"
              thumbClassName="demo-filmstrip-thumb"
              pagingClassName="demo-filmstrip-page"
            />
          </div>
        </Viewer>
      </Root>
    </div>
  );
}
