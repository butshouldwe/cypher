import { writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { parseListOfComponentValues } from '@csstools/css-parser-algorithms';
import { TokenType, tokenize } from '@csstools/css-tokenizer';
import { checkThemeTokens } from '../check-theme-tokens.mjs';

const significant = (nodes) =>
  nodes.filter(({ type }) => type !== 'whitespace' && type !== 'comment');
const functionName = (node) => node.name[4].value.toLowerCase();
const components = (css) => parseListOfComponentValues(tokenize({ css }));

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

function parseRgbaFunction(node) {
  if (node.endToken[0] !== TokenType.CloseParen) throw new Error('Unclosed rgba()');

  const args = significant(node.value);
  if (
    args.length !== 7 ||
    !args.every(
      ({ type, value }, i) =>
        type === 'token' &&
        (i % 2 === 0
          ? value[0] === TokenType.Number && Number.isFinite(value[4].value)
          : value[0] === TokenType.Comma),
    )
  )
    throw new Error('Invalid rgba() channels');
  return args.filter((_, i) => i % 2 === 0).map(({ value }) => value[4].value);
}

function rgbaChannels(color) {
  const [node, ...rest] = significant(components(color));
  if (rest.length || node?.type !== 'function' || functionName(node) !== 'rgba') {
    throw new Error('Expected rgba()');
  }
  const [r, g, b, a] = parseRgbaFunction(node);
  return [[r, g, b].map((n) => clamp(n, 255)), clamp(a, 1)];
}

export function alphaHex(color) {
  if (/^#[0-9a-f]{6}$/.test(color)) return color;
  const [rgb, alpha] = rgbaChannels(color);
  return rgbToHex([...rgb, alpha * 255]);
}

export function opaqueRgb(color, canvas) {
  if (/^#[0-9a-f]{6}$/.test(color)) return hexToRgb(color);
  const [rgb, alpha] = rgbaChannels(color);
  const background = hexToRgb(canvas);
  return rgb.map((channel, i) => channel * alpha + background[i] * (1 - alpha));
}

export function opaqueHex(color, canvas) {
  return rgbToHex(opaqueRgb(color, canvas));
}

export function canonicalColor(color) {
  if (/^#[0-9a-f]{6}$/.test(color)) return color;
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
