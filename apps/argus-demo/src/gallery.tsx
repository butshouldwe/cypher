import * as Argus from '@butshouldwe/argus';
import type { ArgusItem, FilmstripSide } from '@butshouldwe/argus';

export interface ArgusDemoGalleryProps {
  items: ArgusItem[];
  /** Sets data-palette on the gallery's own wrapper — overrides the
   *  Storybook toolbar global for stories that need a fixed palette. */
  palette?: 'planetarium' | 'hermes';
  filmstripSide?: FilmstripSide;
  dir?: 'ltr' | 'rtl';
  defaultOpen?: string;
  label?: string;
}

const CloseGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path
      d="M4 4 L14 14 M14 4 L4 14"
      stroke="currentColor"
      strokeWidth="1.6"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
);

const ChevronLeft = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path
      d="M11 3 L6 9 L11 15"
      stroke="currentColor"
      strokeWidth="1.6"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ChevronRight = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path
      d="M7 3 L12 9 L7 15"
      stroke="currentColor"
      strokeWidth="1.6"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * The composed demo gallery: a masonry mosaic of Argus.Trigger plates plus
 * the full viewer composition. Everything visual comes from demo.css
 * reading Argus's data-* contract — this component wires the primitive's
 * parts together and nothing more.
 */
export const ArgusDemoGallery = ({
  items,
  palette = 'planetarium',
  filmstripSide = 'bottom',
  dir = 'ltr',
  defaultOpen,
  label = 'Argus demo gallery',
}: ArgusDemoGalleryProps) => (
  <div className="argus-demo-root" data-palette={palette} dir={dir}>
    <p className="argus-demo-heading">argus — from glance to gaze</p>
    <Argus.Root items={items} defaultOpen={defaultOpen ?? null} label={label}>
      <div className="argus-demo-mosaic">
        {items.map((item) => (
          <Argus.Trigger
            key={item.id}
            itemId={item.id}
            className="argus-demo-plate"
            data-kind={item.kind ?? 'image'}
          >
            <img src={item.thumb ?? item.src} alt={item.alt} loading="lazy" />
          </Argus.Trigger>
        ))}
      </div>
      <Argus.Portal>
        {/* The Portal teleports the Viewer outside this wrapper's DOM
            subtree, so `dir` on the wrapper above never reaches it — Argus
            itself reads the popup's own computed CSS `direction` for arrow
            paging and filmstrip scroll axis (see viewer.tsx/filmstrip.tsx),
            so the `dir` attribute has to land directly on the popup. */}
        <Argus.Viewer label={label} render={<div dir={dir} />}>
          <div className="argus-demo-main">
            <div className="argus-demo-stage">
              <Argus.Media />
            </div>
            <Argus.Caption />
          </div>
          <Argus.Previous className="argus-demo-chrome-btn">
            <ChevronLeft />
          </Argus.Previous>
          <Argus.Next className="argus-demo-chrome-btn">
            <ChevronRight />
          </Argus.Next>
          <Argus.Close className="argus-demo-chrome-btn">
            <CloseGlyph />
          </Argus.Close>
          <Argus.Filmstrip side={filmstripSide} />
        </Argus.Viewer>
      </Argus.Portal>
    </Argus.Root>
  </div>
);
