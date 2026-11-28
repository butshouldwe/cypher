import { readFileSync } from 'node:fs';
import {
  isTokenCloseParen,
  isTokenComma,
  isTokenDimension,
  isTokenEOF,
  isTokenFunction,
  isTokenIdent,
  isTokenNumber,
  isTokenString,
  isTokenWhiteSpaceOrComment,
  tokenize,
  type CSSToken,
} from '@csstools/css-tokenizer';
import type { Resolver, TokenNormalized } from '@terrazzo/parser';
import { TOKEN_MAP } from '../../cypher/scripts/lib/theme-token-map.mjs';

export const EXTENSION = 'com.butshouldwe.cypher';

const schema = new URL('../../cypher/themes/schema.md', import.meta.url);

export const contractTypes = (): Map<string, string> =>
  new Map(
    [...readFileSync(schema, 'utf8').matchAll(/^\| `([^`]+)` \| \w+ \| ([^|]+?) \|/gm)].map(
      ([, path, type]) => [path!, type!],
    ),
  );

export const contractField = (path: string): string => path.replace(/\.\d+(?=\.|$)/g, '[]');

function cssTokens(css: string): CSSToken[] {
  let malformed = false;
  const tokens = tokenize({ css }, { onParseError: () => (malformed = true) });
  if (malformed) throw new Error(`${JSON.stringify(css)} is not valid CSS`);
  return tokens.filter((token) => !isTokenWhiteSpaceOrComment(token) && !isTokenEOF(token));
}

const asciiLower = (name: string): string =>
  name.replace(/[A-Z]/g, (letter) => letter.toLowerCase());

const finite = (value: number): number | undefined =>
  Number.isFinite(value) ? (value === 0 ? 0 : value) : undefined;

interface CssType<T> {
  parse(css: string): T | undefined;
  print(value: T): string;
}

interface Measure {
  value: number;
  unit: string;
}

const measure = (units: string[]): CssType<Measure> => ({
  parse(css) {
    const [token, ...rest] = cssTokens(css);
    if (rest.length > 0 || !isTokenDimension(token)) return undefined;
    const value = finite(token[4].value);
    const unit = asciiLower(token[4].unit);
    return value !== undefined && units.includes(unit) ? { value, unit } : undefined;
  },
  print: ({ value, unit }) => `${value}${unit}`,
});

const plainNumber: CssType<number> = {
  parse(css) {
    const [token, ...rest] = cssTokens(css);
    return rest.length === 0 && isTokenNumber(token) ? finite(token[4].value) : undefined;
  },
  print: String,
};

const cubicBezier: CssType<number[]> = {
  parse(css) {
    const [name, ...args] = cssTokens(css);
    const close = args.pop();
    if (
      !isTokenFunction(name) ||
      asciiLower(name[4].value) !== 'cubic-bezier' ||
      !isTokenCloseParen(close) ||
      args.length !== 7 ||
      !args.every((token, index) => (index % 2 ? isTokenComma(token) : isTokenNumber(token)))
    ) {
      return undefined;
    }
    const points = args.filter(isTokenNumber).map((token) => finite(token[4].value));
    return points.every((point): point is number => point !== undefined) ? points : undefined;
  },
  print: (points) => `cubic-bezier(${points.join(', ')})`,
};

function familyName(part: CSSToken[]): string | undefined {
  const [first] = part;
  if (part.length === 1 && isTokenString(first)) return first[4].value;
  return part.length > 0 && part.every(isTokenIdent)
    ? part.map((token) => token[4].value).join(' ')
    : undefined;
}

const cssString = (text: string): string =>
  `'${text.replace(/['\\\n\r\f]/g, (char) =>
    char === "'" || char === '\\' ? `\\${char}` : `\\${char.charCodeAt(0).toString(16)} `,
  )}'`;

const GENERIC_FAMILIES = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'ui-rounded',
  'math',
  'emoji',
  'fangsong',
]);

const fontFamily: CssType<string[]> = {
  parse(css) {
    const parts: CSSToken[][] = [[]];
    for (const token of cssTokens(css)) {
      if (isTokenComma(token)) parts.push([]);
      else parts.at(-1)!.push(token);
    }
    const names = parts.map(familyName);
    return names.every((name): name is string => name !== undefined) ? names : undefined;
  },
  print: (names) =>
    names.map((name) => (GENERIC_FAMILIES.has(name) ? name : cssString(name))).join(', '),
};

export const CSS_TYPES: Record<string, CssType<unknown>> = {
  dimension: measure(['px', 'rem']),
  duration: measure(['ms', 's']),
  cubicBezier,
  number: plainNumber,
  fontWeight: plainNumber,
  fontFamily,
};

export interface Color {
  colorSpace: 'srgb';
  components: number[];
  alpha?: number;
  hex?: string;
}

export type Tokens = Record<string, TokenNormalized>;

export const cssVarByPath = new Map(TOKEN_MAP.map(([path, cssVar]) => [path, cssVar]));
const pathByCssVar = new Map(TOKEN_MAP.map(([path, cssVar]) => [cssVar, path]));

const channel = (unit: number): number => Math.round(unit * 255);
const byte = (unit: number): string => channel(unit).toString(16).padStart(2, '0');

export function colorHex(id: string, color: Color): string {
  const hex = `#${color.components.map(byte).join('')}`;
  if (color.hex !== undefined && color.hex !== hex) {
    throw new Error(`${id}: hex ${color.hex} does not match its components ${hex}`);
  }
  return hex;
}

export function cssColor(id: string, color: Color): string {
  const hex = colorHex(id, color);
  const alpha = color.alpha ?? 1;
  return alpha === 1 ? hex : `rgba(${color.components.map(channel).join(', ')}, ${alpha})`;
}

function plainColor(id: string, color: Color): string {
  const hex = colorHex(id, color);
  return color.alpha === undefined || color.alpha === 1 ? hex : `${hex}${byte(color.alpha)}`;
}

const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/;
const RGBA = /^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/;

export function parseColor(css: string): Color | undefined {
  const hex = HEX.exec(css);
  const rgba = RGBA.exec(css);
  const channels = hex?.slice(1).map((pair) => parseInt(pair, 16)) ?? rgba?.slice(1, 4).map(Number);
  if (!channels) return undefined;
  const alpha = rgba ? Number(rgba[4]) : 1;
  return {
    colorSpace: 'srgb',
    components: channels.map((channel) => Math.round((channel / 255) * 1e4) / 1e4),
    ...(alpha === 1 ? {} : { alpha }),
    hex: `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`,
  };
}

export function referencePath(cssVar: string): string {
  const path = pathByCssVar.get(cssVar);
  if (!path) throw new Error(`${cssVar} names no token in the theme token map`);
  return path;
}

function referenceAt(tokens: CSSToken[], index: number): string | undefined {
  const [name, cssVar, close] = tokens.slice(index, index + 3);
  return isTokenFunction(name) &&
    asciiLower(name[4].value) === 'var' &&
    isTokenIdent(cssVar) &&
    isTokenCloseParen(close)
    ? cssVar[4].value
    : undefined;
}

export function wholeReference(css: string): string | undefined {
  const tokens = cssTokens(css);
  return tokens.length === 3 ? referenceAt(tokens, 0) : undefined;
}

export function resolveReferences(css: string, plainOf: (path: string) => string | number): string {
  const tokens = cssTokens(css);
  let text = '';
  let from = 0;
  tokens.forEach((token, index) => {
    const cssVar = referenceAt(tokens, index);
    if (cssVar === undefined) return;
    text += `${css.slice(from, token[2])}${plainOf(referencePath(cssVar))}`;
    from = tokens[index + 2]![3] + 1;
  });
  return text + css.slice(from);
}

interface Leaf {
  id: string;
  $type?: string;
  $value: unknown;
  $extensions?: Record<string, unknown>;
}

export function keptCss(token: Leaf): string | undefined {
  return (token.$extensions?.[EXTENSION] as { css?: string } | undefined)?.css;
}

export function cssText(token: Leaf): string {
  const kept = keptCss(token);
  if (kept !== undefined) return kept;
  if (token.$type === 'color') return cssColor(token.id, token.$value as Color);
  const type = token.$type && CSS_TYPES[token.$type];
  return type ? type.print(token.$value) : (token.$value as string);
}

export function plainLeaf(token: Leaf): string | number {
  if (token.$type === 'color') return plainColor(token.id, token.$value as Color);
  const value = token.$value;
  return typeof value === 'string' || typeof value === 'number' ? value : cssText(token);
}

export const plainValue = (tokens: Tokens, token: TokenNormalized): string | number =>
  plainLeaf(token.aliasOf ? tokens[token.aliasOf]! : token);

export function themeModes(resolver: Resolver): [theme: string, modes: string[]][] {
  const { theme, mode } = resolver.source.modifiers ?? {};
  if (!theme || !mode) throw new Error('the resolver needs a theme modifier and a mode modifier');
  const listed =
    (theme.$extensions?.[EXTENSION] as { modes?: Record<string, string[]> } | undefined)?.modes ??
    {};
  for (const id of Object.keys(listed)) {
    if (!(id in theme.contexts)) throw new Error(`${id}: modes are listed for an unknown theme`);
  }
  return Object.keys(theme.contexts).map((id) => {
    const modes = listed[id] ?? [];
    if (modes.length === 0) throw new Error(`${id}: the resolver lists no modes for this theme`);
    for (const name of modes) {
      if (!(name in mode.contexts)) throw new Error(`${id}: mode ${name} has no context`);
    }
    return [id, modes];
  });
}
