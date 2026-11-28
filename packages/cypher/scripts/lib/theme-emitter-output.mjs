import { readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { parseListOfComponentValues } from '@csstools/css-parser-algorithms';
import { TokenType, tokenize } from '@csstools/css-tokenizer';
import { checkThemeTokens } from '../check-theme-tokens.mjs';

const significant = (nodes) =>
  nodes.filter(({ type }) => type !== 'whitespace' && type !== 'comment');
const functionName = (node) => node.name[4].value.toLowerCase();
const colorFunctions = new Set(['rgb', 'rgba', 'hsl', 'hsla', 'color-mix']);
const components = (css) => parseListOfComponentValues(tokenize({ css }));

// Standalone colors are literal hex or legacy numeric rgba(). Composite colors
// may also use color-mix(); validate its syntax without resolving theme aliases.
// Read-only preflight never rewrites composite values, quoted text, or comments.
function checkColors(nodes, checkMix) {
  for (const node of nodes) {
    if (node.type === 'simple-block') checkColors(node.value, checkMix);
    if (node.type !== 'function') continue;
    if (colorFunctions.has(functionName(node))) parseColorFunction(node, checkMix);
    else checkColors(node.value, checkMix);
  }
}

function checkStrings(value, theme, path, checkMix) {
  // These values came from JSON.parse after contract checking. Distinguish
  // strings, arrays and records without coercing non-string leaves to CSS.
  switch (Object.prototype.toString.call(value)) {
    case '[object String]':
      try {
        checkColors(components(value), checkMix);
      } catch (error) {
        throw new Error(`${theme}: ${path}: ${error.message} in ${JSON.stringify(value)}`, {
          cause: error,
        });
      }
      break;
    case '[object Array]':
      value.forEach((item, index) => checkStrings(item, theme, `${path}[${index}]`, checkMix));
      break;
    case '[object Object]':
      for (const [key, item] of Object.entries(value)) {
        checkStrings(item, theme, path ? `${path}.${key}` : key, checkMix);
      }
  }
}

export async function validateEmitterInputs(packageRoot) {
  const root = join(packageRoot, 'themes');
  const { diagnostics } = await checkThemeTokens(root);
  if (diagnostics.length) throw new Error(diagnostics.join('\n'));

  const dirs = (await readdir(root, { withFileTypes: true })).filter((dir) => dir.isDirectory());
  const sources = await Promise.all(
    dirs.map(async ({ name }) => {
      const text = await readFile(join(root, name, 'tokens.json'), 'utf8').catch((error) => {
        if (error.code !== 'ENOENT') throw error;
      });
      return [name, text];
    }),
  );

  // Use the existing CSSOM parser for color-mix syntax after substituting
  // placeholder colors for custom properties validated by the contract.
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM();
  const { style } = window.document.createElement('span');
  const checkMix = (css) => {
    style.color = '';
    style.color = css;
    return style.color !== '';
  };

  try {
    for (const [theme, source] of sources) {
      if (source !== undefined) checkStrings(JSON.parse(source), theme, '', checkMix);
    }
  } finally {
    window.close();
  }
}

export async function writeGenerated(file, text) {
  const invalid = /NaN|undefined|\[object/.exec(text);
  if (invalid) throw new Error(`${basename(file)}: invalid generated output (${invalid[0]})`);
  await writeFile(file, text);
}

const clamp = (n, max) => Math.min(max, Math.max(0, n));
export const rgbToHex = (channels) =>
  `#${channels.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`;
export const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function colorSyntax(node) {
  if (node.type === 'function') {
    const name = functionName(node);
    if (name === 'var') return '#000000';
    return `${name}(${significant(node.value).map(colorSyntax).join(' ')})`;
  }
  if (node.type === 'token' && node.value[0] === TokenType.Ident) {
    const { value } = node.value[4];
    if (/^[a-zA-Z][a-zA-Z0-9-]*$/.test(value)) return value;
  }
  return node.toString();
}

function parseColorFunction(node, checkMix) {
  const name = functionName(node);
  if (node.endToken[0] !== TokenType.CloseParen) throw new Error(`Unclosed ${name}()`);
  if (name !== 'rgba') {
    checkColors(node.value, checkMix);
    if (!checkMix?.(colorSyntax(node))) throw new Error(`Invalid ${name}()`);
    return undefined;
  }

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
  const [r, g, b, a] = parseColorFunction(node);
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
