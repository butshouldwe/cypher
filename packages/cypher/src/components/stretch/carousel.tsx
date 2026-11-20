/*
 * Compat shim — Carousel graduated to the media suite (§4, overnight
 * 2026-07-12). This path stays alive so `stretch/carousel` imports keep
 * working; carousel.test.tsx beside it runs the original stretch contract
 * against the re-export as the no-consumer-breaks proof.
 */
export { Carousel, type CarouselProps } from '../media/carousel';
