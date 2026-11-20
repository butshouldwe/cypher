import type { ArgusBaseImageItem, ArgusBaseVideoItem } from '@butshouldwe/argus-base';

/**
 * The demo's own plate generator — inline SVG data URIs, no network, no `Math.random`. Every
 * value below is derived from `index` alone, so a given index always produces the exact same
 * plate across renders, reloads, and the self-VV screenshot pass.
 */

const ASPECTS: readonly [w: number, h: number][] = [
  [900, 1200], // 3:4
  [900, 900], // 1:1
  [1600, 900], // 16:9
  [800, 1200], // 2:3
];

/** A tiny deterministic hash — index in, [0, 1) out. No PRNG state, no `Math.random`. */
function seeded(index: number, salt: number): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function hue(index: number): number {
  return Math.floor(seeded(index, 1) * 360);
}

function plateSvg(index: number, width: number, height: number): string {
  const h1 = hue(index);
  const h2 = (h1 + 40 + Math.floor(seeded(index, 2) * 60)) % 360;
  const cx = Math.floor(seeded(index, 3) * width);
  const cy = Math.floor(seeded(index, 4) * height);
  const r = Math.floor(Math.min(width, height) * (0.2 + seeded(index, 5) * 0.25));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(${h1} 55% 22%)" />
      <stop offset="100%" stop-color="hsl(${h2} 55% 32%)" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#g)" />
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="hsl(${h2} 60% 60%)" fill-opacity="0.35" />
  <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="ui-monospace, monospace" font-size="${Math.floor(width * 0.09)}" fill="hsl(${h1} 20% 92%)" fill-opacity="0.85">${index + 1}</text>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function thumbSvg(index: number, w: number, h: number): string {
  // Aspect-true, never square: the thumb is the aperture morph's anchor, and
  // a square anchor scaling into a non-square plate shape-pops at landing
  // (feel-session find, 2026-07-24 — the same bug the sibling demo's self-VV
  // caught in its own wall).
  return plateSvg(index, 160, Math.round((160 * h) / w));
}

/** Generates `count` deterministic image items, index-seeded, cycling the four reference aspects. */
export function generatePlates(count: number, idPrefix = 'plate'): ArgusBaseImageItem[] {
  return Array.from({ length: count }, (_, index) => {
    const [w, h] = ASPECTS[index % ASPECTS.length]!;
    return {
      id: `${idPrefix}-${index}`,
      kind: 'image',
      src: plateSvg(index, w, h),
      thumb: thumbSvg(index, w, h),
      alt: `Generated plate ${index + 1}, ${w}×${h}`,
      caption: `Plate ${index + 1} — ${w}×${h} synthetic specimen`,
    };
  });
}

/**
 * A video item stand-in. `src` is an empty (silent, single-frame) data URI — this demo proves
 * the headless contract's video slot, not real video playback, which is a browser/codec/network
 * concern outside this component's job. The poster is a generated SVG so the mosaic and filmstrip
 * still render a real, distinct plate for it.
 */
export function generateVideoPlate(index: number, idPrefix = 'video'): ArgusBaseVideoItem {
  const [w, h] = ASPECTS[index % ASPECTS.length]!;
  return {
    id: `${idPrefix}-${index}`,
    kind: 'video',
    // Deliberately empty — no bytes, no network. A real consumer wires an actual encoded source.
    src: 'data:video/mp4;base64,',
    poster: plateSvg(index, w, h),
    thumb: thumbSvg(index, w, h),
    alt: `Generated video plate ${index + 1}`,
    caption: `Video plate ${index + 1} — poster only, playback is a consumer concern`,
    muted: true,
    playsInline: true,
  };
}
