import { existsSync } from 'node:fs';
import { readdir, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { checkThemeTokens } from '../check-theme-tokens.mjs';
import { lowercaseHex, numericRgba, parseComponents } from './theme-css-values.mjs';

export async function readThemeIds(themesDir) {
  return (
    (await readdir(themesDir, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      // Generated skin-output directories do not have a token source.
      .filter((id) => existsSync(join(themesDir, id, 'tokens.json')))
      .toSorted((a, b) => (a < b ? -1 : Number(a > b)))
  );
}

export async function validateEmitterInputs(packageRoot) {
  const { diagnostics } = await checkThemeTokens(join(packageRoot, 'themes'));
  if (diagnostics.length) throw new Error(diagnostics.join('\n'));
}

export async function writeGenerated(file, text) {
  const invalid = /NaN|-?Infinity|undefined|\[object/.exec(text);
  if (invalid) throw new Error(`${basename(file)}: invalid generated output (${invalid[0]})`);
  await writeFile(file, text);
}

const clamp = (n, max) => Math.min(max, Math.max(0, n));
export const rgbToHex = (channels) =>
  `#${channels.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`;
export const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function rgbaChannels(color) {
  const channels = numericRgba(parseComponents(color));
  if (!channels) throw new Error('Expected numeric rgba()');
  const [r, g, b, a] = channels;
  return [[r, g, b].map((n) => clamp(n, 255)), clamp(a, 1)];
}

export function alphaHex(color) {
  if (lowercaseHex.test(color)) return color;
  const [rgb, alpha] = rgbaChannels(color);
  return rgbToHex([...rgb, alpha * 255]);
}

export function opaqueRgb(color, canvas) {
  if (lowercaseHex.test(color)) return hexToRgb(color);
  const [rgb, alpha] = rgbaChannels(color);
  const background = hexToRgb(canvas);
  return rgb.map((channel, i) => channel * alpha + background[i] * (1 - alpha));
}

export function opaqueHex(color, canvas) {
  return rgbToHex(opaqueRgb(color, canvas));
}

export function canonicalColor(color) {
  if (lowercaseHex.test(color)) return color;
  const [channels, alpha] = rgbaChannels(color);
  return `rgba(${[...channels, alpha].join(', ')})`;
}

// Escape bytes outside the portable YAML 1.1 printable subset. Use a single
// YAML code-point escape for astral characters to preserve them across loaders.
export function yamlString(value) {
  return JSON.stringify(value).replace(
    /[\u007f-\u009f\u2028\u2029\ufeff\ufffe\uffff\u{10000}-\u{10ffff}]/gu,
    (char) => {
      const code = char.codePointAt(0);
      const hex = code.toString(16);
      return code > 0xffff ? `\\U${hex.padStart(8, '0')}` : `\\u${hex.padStart(4, '0')}`;
    },
  );
}
