import { describe, expect, it } from 'vitest';
import { themeIds, themes } from '../../tokens/tokens.gen';
import { badge } from './badge.variants';

type RGB = [number, number, number];
const rgb = (hex: string): RGB => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Unsupported color: ${hex}`);
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16)) as RGB;
};
const mix = (a: RGB, b: RGB, weight: number): RGB =>
  a.map((channel, i) => channel * weight + b[i]! * (1 - weight)) as RGB;
const luminance = (color: RGB): number => {
  const [r, g, b] = color.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: RGB, b: RGB): number => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (high + 0.05) / (low + 0.05);
};

// Read the shipped variant, not a second hardcoded copy of its mix percentage.
const classes = badge({ tone: 'warning', variant: 'soft' }).root();
const foreground = classes.match(
  /text-\[color-mix\(in_srgb,var\(--cy-status-proposed\)_(\d+)%,var\(--cy-ink\)\)\]/,
);
const background = classes.match(/bg-status-proposed\/(\d+)/);
if (!foreground?.[1] || !background?.[1])
  throw new Error('Update the gate for the Badge color syntax');

for (const id of themeIds) {
  describe(`warning soft Badge / ${id}`, () => {
    const color = themes[id].color;
    const hue = rgb(color.status.proposed);
    const text = mix(hue, rgb(color.ink.default), Number(foreground[1]) / 100);
    for (const surface of ['canvas', 'paper', 'paperRaised'] as const) {
      it(`clears AA normal-text contrast on ${surface}`, () => {
        const fill = mix(hue, rgb(color.surface[surface]), Number(background[1]) / 100);
        expect(contrast(text, fill)).toBeGreaterThanOrEqual(4.5);
      });
    }
  });
}
