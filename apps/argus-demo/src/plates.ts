import type { ArgusItem } from '@butshouldwe/argus';

/**
 * Deterministic demo imagery: every src/thumb is an inline SVG data URI,
 * generated purely from `index` — no network fetch, no Math.random. Same
 * index always produces the same plate, so stories stay reproducible and
 * Chromatic-safe.
 */

const ASPECTS: ReadonlyArray<{ w: number; h: number; label: string }> = [
  { w: 3, h: 4, label: 'portrait 3:4' },
  { w: 1, h: 1, label: 'square 1:1' },
  { w: 16, h: 9, label: 'wide 16:9' },
  { w: 2, h: 3, label: 'tall 2:3' },
];

const SHAPES = ['orbit', 'hexad', 'lattice', 'arc', 'beacon'] as const;

/** Two palettes' accents, copied literally (never imported) from tokens.json —
 *  the plate fill alternates between them, seeded by index. */
const PALETTE_FILLS: ReadonlyArray<{ deep: string; canvas: string; ink: string }> = [
  { deep: '#e8cf8e', canvas: '#0d1119', ink: '#d8dbe2' }, // audit-planetarium
  { deep: '#e8c07a', canvas: '#1b1c2b', ink: '#efeadd' }, // hermes
];

const shapeMarkup = (
  shape: (typeof SHAPES)[number],
  w: number,
  h: number,
  fill: string,
): string => {
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.32;
  const builders: Record<(typeof SHAPES)[number], () => string> = {
    orbit: () =>
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${fill}" stroke-width="${r * 0.08}" /><circle cx="${cx + r}" cy="${cy}" r="${r * 0.1}" fill="${fill}" />`,
    hexad: () => {
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
      }).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="${fill}" stroke-width="${r * 0.08}" />`;
    },
    lattice: () =>
      `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" fill="none" stroke="${fill}" stroke-width="${r * 0.08}" /><line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="${fill}" stroke-width="${r * 0.06}" /><line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}" stroke="${fill}" stroke-width="${r * 0.06}" />`,
    arc: () =>
      `<path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="${fill}" stroke-width="${r * 0.1}" />`,
    beacon: () =>
      `<polygon points="${cx},${cy - r} ${cx + r},${cy + r} ${cx - r},${cy + r}" fill="none" stroke="${fill}" stroke-width="${r * 0.08}" />`,
  };
  return builders[shape]();
};

const svgDataUri = (index: number, w: number, h: number): string => {
  const palette = PALETTE_FILLS[index % PALETTE_FILLS.length]!;
  const shape = SHAPES[index % SHAPES.length]!;
  const numeral = String(index + 1);
  // width/height (not just viewBox) are required — without them an <img>
  // has no intrinsic size to resolve percentage max-width/max-height
  // against, and the whole aspect-locked frame collapses to 0×0.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <rect width="${w}" height="${h}" fill="${palette.canvas}" />
    ${shapeMarkup(shape, w, h, palette.deep)}
    <text x="${w / 2}" y="${h * 0.86}" text-anchor="middle" font-family="Georgia, serif" font-size="${Math.min(w, h) * 0.28}" fill="${palette.ink}" opacity="0.9">${numeral}</text>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

/** Generates `count` deterministic image items. */
export const makePlates = (count: number): ArgusItem[] =>
  Array.from({ length: count }, (_, index) => {
    const aspect = ASPECTS[index % ASPECTS.length]!;
    const w = 600;
    const h = Math.round((w * aspect.h) / aspect.w);
    const thumbW = 200;
    const thumbH = Math.round((thumbW * aspect.h) / aspect.w);
    const shape = SHAPES[index % SHAPES.length]!;
    return {
      id: `plate-${index}`,
      kind: 'image' as const,
      src: svgDataUri(index, w, h),
      // Same aspect ratio as `src`, scaled down — the mosaic's masonry
      // columns key off this, not a forced square crop.
      thumb: svgDataUri(index, thumbW, thumbH),
      alt: `Plate ${index + 1} — a ${shape} on ${aspect.label} ground`,
      caption: `Plate ${index + 1} · ${shape} · ${aspect.label}`,
    };
  });

/**
 * A single video item for the VideoMix story. Real playback of a
 * synthesized data-URI video isn't feasible without a binary asset — src
 * is an intentionally empty data URI so the <video> element mounts and
 * shows its poster without erroring on decode; see the demo's deviations
 * note. The poster is a real inline SVG, same as the image plates.
 */
export const makeVideoPlate = (index: number): ArgusItem => {
  const w = 600;
  const h = 338; // 16:9
  return {
    id: `video-${index}`,
    kind: 'video' as const,
    src: 'data:video/mp4;base64,',
    poster: svgDataUri(index, w, h),
    thumb: svgDataUri(index, 200, 113), // same 16:9 as the poster
    muted: true,
    alt: `Plate ${index + 1} — a beacon on wide 16:9 ground (video)`,
    caption: `Plate ${index + 1} · beacon · wide 16:9 · video`,
  };
};
