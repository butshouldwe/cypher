/*
 * Compat shim — Masonry graduated to the media suite (§4, overnight
 * 2026-07-12) and upgraded engines: CSS columns → row-flow grid with
 * measured spans, so DOM order now equals reading order. The v1 prop
 * surface (columnWidth, gap) is unchanged; stretch.test.tsx exercises it
 * through this path.
 */
export { Masonry, type MasonryProps } from '../media/masonry';
