import { isDeepStrictEqual } from 'node:util';
import type { Plugin, TokenNormalized } from '@terrazzo/parser';
import {
  colorHex,
  CSS_TYPES,
  keptCss,
  parseColor,
  plainValue,
  resolveReferences,
  themeModes,
  type Color,
  type Tokens,
} from './shared.ts';

function checkCss(tokens: Tokens, token: TokenNormalized): void {
  const css = keptCss(token);
  if (css === undefined) return;
  if (token.$type === 'color') {
    const color = token.$value as Color;
    const parsed = parseColor(css);
    if (
      !parsed ||
      colorHex(token.id, parsed) !== colorHex(token.id, color) ||
      (parsed.alpha ?? 1) !== (color.alpha ?? 1)
    ) {
      throw new Error(`${token.id}: css ${css} is not the color in $value`);
    }
    return;
  }
  const type = token.$type && CSS_TYPES[token.$type];
  if (type) {
    if (!isDeepStrictEqual(type.parse(css), token.$value)) {
      throw new Error(`${token.id}: css ${css} is not the ${token.$type} in $value`);
    }
    return;
  }
  const plain = resolveReferences(css, (path) => String(plainValue(tokens, tokens[path]!)));
  if (token.$value !== plain) {
    throw new Error(
      `${token.id}: $value should be ${JSON.stringify(plain)}, the plain form of its css`,
    );
  }
}

function resolvedFile(tokens: Tokens): string {
  const values: Record<string, string | number> = {};
  for (const token of Object.values(tokens)) {
    checkCss(tokens, token);
    values[token.id] = plainValue(tokens, token);
  }
  return `${JSON.stringify(values, null, 2)}\n`;
}

export default function resolvedJson(): Plugin {
  return {
    name: 'cypher-resolved-json',
    build({ resolver, outputFile }) {
      for (const [theme, modes] of themeModes(resolver)) {
        for (const mode of modes) {
          try {
            outputFile(
              `resolved/${theme}.${mode}.json`,
              resolvedFile(resolver.apply({ theme, mode })),
            );
          } catch (error) {
            throw new Error(`${theme}.${mode}: ${(error as Error).message}`, { cause: error });
          }
        }
      }
    },
  };
}
