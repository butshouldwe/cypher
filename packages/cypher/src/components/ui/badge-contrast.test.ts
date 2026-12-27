import { describe, expect, it } from 'vitest';
import { themeIds, themes } from '../../tokens/tokens.gen';
import { seriesBadge, badge } from './badge.variants';
import { text as textRecipe } from './text.variants';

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

// R2: a solid fill must keep its semantic hue and clear AA with its actual label.
for (const id of themeIds) {
  const { accent, ink, state, status, surface } = themes[id].color;
  const fills = {
    neutral: ['bg-ink', ink.default],
    accent: ['bg-accent', accent.default],
    affirm: ['bg-affirm', state.affirm],
    warning: ['bg-status-proposed', status.proposed],
    flag: ['bg-flag', state.flag],
  } as const;
  for (const tone of ['neutral', 'accent', 'affirm', 'warning', 'flag'] as const) {
    const solid = badge({ tone, variant: 'solid' }).root();
    const [token, hue] = fills[tone];
    const weight =
      /bg-\[color-mix\(in_srgb,var\(--cy-status-proposed\)_(\d+)%,var\(--cy-ink\)\)\]/.exec(
        solid,
      )?.[1];
    const mixed = tone === 'warning' && weight !== undefined;
    const fill = mixed ? mix(rgb(hue), rgb(ink.default), Number(weight) / 100) : rgb(hue);
    const neutral = tone === 'neutral';
    const ratio = contrast(rgb(neutral ? surface.canvas : accent.on), fill);
    it(`solid ${tone} / ${id} clears AA (${ratio.toFixed(4)}:1)`, () => {
      const tokens = solid.split(' ');
      expect(tokens).toContain(neutral ? 'text-canvas' : 'text-on-accent');
      expect(mixed ? Number(weight) > 50 : tokens.includes(token)).toBe(true);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  }
}

// R2: measure the actual utility weights; a chart color alone need not pass AA.
for (const variant of ['soft', 'solid', 'outline'] as const) {
  for (const series of [0, 1, 2, 3, 4] as const) {
    const utilities = seriesBadge({ series, variant }).root();
    const inkMix =
      /(bg|text)-\[color-mix\(in_srgb,var\(--badge-series\)_(\d+)%,var\(--cy-ink\)\)\]/.exec(
        utilities,
      );
    const wash = /bg-\[color-mix\(in_srgb,var\(--badge-series\)_(\d+)%,transparent\)\]/.exec(
      utilities,
    );
    const solid = variant === 'solid';
    if (
      inkMix?.[1] !== (solid ? 'bg' : 'text') ||
      (variant === 'soft' && !wash) ||
      (solid && !utilities.includes('text-canvas')) ||
      (variant === 'outline' && !utilities.includes('bg-transparent'))
    )
      throw new Error(`Update the gate for the ${variant} Badge color syntax`);

    for (const id of themeIds) {
      const { chart, color } = themes[id];
      const hue = rgb(chart.series[series]);
      const deep = mix(hue, rgb(color.ink.default), Number(inkMix[2]) / 100);
      const surfaces = solid
        ? (['canvas'] as const)
        : (['canvas', 'paper', 'paperRaised'] as const);
      for (const surface of surfaces) {
        const backdrop = rgb(color.surface[surface]);
        const ratio = solid
          ? contrast(backdrop, deep)
          : contrast(deep, mix(hue, backdrop, Number(wash?.[1] ?? 0) / 100));
        it(`${variant} series ${series} / ${id} on ${surface} clears AA (${ratio.toFixed(4)}:1)`, () => {
          expect(ratio).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
  }
}

for (const tone of ['affirm', 'warning'] as const) {
  const token = tone === 'affirm' ? '--cy-affirm' : '--cy-status-proposed';
  const colorMix = /text-\[color-mix\(in_srgb,var\((--cy-[\w-]+)\)_(\d+)%,var\(--cy-ink\)\)\]/.exec(
    textRecipe({ tone }),
  );
  for (const id of themeIds) {
    const { state, status, ink, surface } = themes[id].color;
    const hue = tone === 'affirm' ? state.affirm : status.proposed;
    const label = mix(rgb(hue), rgb(ink.default), Number(colorMix?.[2]) / 100);
    for (const backdrop of ['canvas', 'paper'] as const) {
      const ratio = contrast(label, rgb(surface[backdrop]));
      it(`Text ${tone} / ${id} on ${backdrop} clears AA (${ratio.toFixed(4)}:1)`, () => {
        expect(colorMix?.[1]).toBe(token);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
}
