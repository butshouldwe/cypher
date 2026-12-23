/*
 * Dev-only SVG plates for the media-suite stories: deterministic, offline,
 * zero binary assets. Like ./snapshot.tsx, deliberately NOT re-exported from
 * src/index.ts — stories-only scaffolding.
 */

/** A gradient survey plate as a data URI — loads instantly, never networks. */
export const plate = (from: string, to: string, label: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/>` +
      `</linearGradient></defs>` +
      `<rect width="1200" height="800" fill="url(#g)"/>` +
      `<circle cx="920" cy="230" r="150" fill="rgba(255,255,255,0.22)"/>` +
      `<path d="M0 620 L300 480 L560 590 L840 430 L1200 560 V800 H0 Z" fill="rgba(0,0,0,0.25)"/>` +
      `<text x="60" y="732" font-family="monospace" font-size="44" fill="rgba(255,255,255,0.85)">${label}</text>` +
      `</svg>`,
  )}`;

export const PLATES = [
  {
    src: plate('#31435a', '#0e1621', 'PLATE I'),
    caption: 'Harbour at dusk',
    credit: 'Cypher survey',
  },
  {
    src: plate('#7a5230', '#2b1c10', 'PLATE II'),
    caption: 'Kiln interior',
    credit: 'Field notebook 12',
  },
  {
    src: plate('#3d6b4f', '#12241a', 'PLATE III'),
    caption: 'Canopy transect',
    credit: 'Expedition archive',
  },
  { src: plate('#6b4a7a', '#1d1226', 'PLATE IV'), caption: 'Aurora watch', credit: 'Night desk' },
  {
    src: plate('#8a3b3b', '#260f0f', 'PLATE V'),
    caption: 'Signal fire',
    credit: 'Relay station 4',
  },
] as const;

/** The inset border makes clipping visible on every edge. */
export const PORTRAIT_PLATE: string = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="2400" viewBox="0 0 800 2400">
      <rect width="800" height="2400" fill="#31435a"/>
      <circle cx="520" cy="280" r="140" fill="#f0efe8"/>
      <path d="M0 1960L320 1420L800 2050V2400H0Z" fill="#0e1621"/>
      <rect x="40" y="40" width="720" height="2320" fill="none" stroke="#f0efe8" stroke-width="8"/>
    </svg>`,
)}`;
