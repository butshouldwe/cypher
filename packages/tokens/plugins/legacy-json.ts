import type { Plugin, TokenNormalized } from '@terrazzo/parser';
import {
  contractField,
  contractTypes,
  cssText,
  cssVarByPath,
  EXTENSION,
  themeModes,
  type Tokens,
} from './shared.ts';

type Json = string | number | boolean | Json[] | { [key: string]: Json };

const PRINT_WIDTH = 100;

interface PrintOptions {
  escapeNonAscii?: boolean;
  inline?: Set<string>;
}

export function printJson(
  value: Json,
  { escapeNonAscii = false, inline }: PrintOptions = {},
): string {
  const quote = (text: string): string => {
    const json = JSON.stringify(text);
    return escapeNonAscii
      ? json.replace(
          /[^\x00-\x7f]/g,
          (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
        )
      : json;
  };
  const entriesOf = (node: Json[] | { [key: string]: Json }): [string, Json][] =>
    Array.isArray(node) ? node.map((item, index) => [String(index), item]) : Object.entries(node);
  const child = (path: string, key: string): string => (path ? `${path}.${key}` : key);
  const flat = (node: Json, path: string): string | undefined => {
    if (typeof node === 'string') return quote(node);
    if (typeof node !== 'object') return JSON.stringify(node);
    if (!Array.isArray(node) && !inline?.has(path)) return undefined;
    const parts = entriesOf(node).map(([key, item]) => {
      const text = flat(item, child(path, key));
      return text === undefined || Array.isArray(node) ? text : `${quote(key)}: ${text}`;
    });
    if (parts.some((part) => part === undefined)) return undefined;
    if (Array.isArray(node)) return `[${parts.join(', ')}]`;
    return parts.length === 0 ? '{}' : `{ ${parts.join(', ')} }`;
  };
  const print = (node: Json, path: string, indent: string, column: number): string => {
    if (typeof node !== 'object') return flat(node, path)!;
    const entries = entriesOf(node);
    if (entries.length === 0) return Array.isArray(node) ? '[]' : '{}';
    const breaksItems =
      Array.isArray(node) &&
      node.length > 1 &&
      node.every((item) => typeof item === 'object' && entriesOf(item).length > 1);
    const line = breaksItems ? undefined : flat(node, path);
    if (line !== undefined && column + line.length <= PRINT_WIDTH) return line;
    const inner = `${indent}  `;
    const lines = entries.map(([key, item], index) => {
      const head = Array.isArray(node) ? inner : `${inner}${quote(key)}: `;
      const comma = index < entries.length - 1 ? 1 : 0;
      return head + print(item, child(path, key), inner, head.length + comma);
    });
    const [open, close] = Array.isArray(node) ? ['[', ']'] : ['{', '}'];
    return `${open}\n${lines.join(',\n')}\n${indent}${close}`;
  };
  return print(value, '', '', 0);
}

function legacyValue(token: TokenNormalized, types: Map<string, string>): Json {
  const reference = token.aliasChain?.[0];
  if (reference) {
    const cssVar = cssVarByPath.get(reference);
    if (!cssVar) throw new Error(`${token.id}: ${reference} has no CSS custom property`);
    return `var(${cssVar})`;
  }
  return types.get(contractField(token.id)) === 'number'
    ? (token.$value as number)
    : cssText(token);
}

const asArray = (node: Json): Json => {
  if (typeof node !== 'object') return node;
  const entries = Object.entries(node).map(([key, item]): [string, Json] => [key, asArray(item)]);
  return entries.every(([key], index) => key === String(index))
    ? entries.map(([, item]) => item)
    : Object.fromEntries(entries);
};

interface LegacyLayout {
  escapeNonAscii?: boolean;
  inline?: boolean;
}

function legacyFile(theme: string, tokens: Tokens, types: Map<string, string>): string {
  const file: { [key: string]: Json } = { $schema: '../schema.md', id: theme };
  const inline = new Set<string>();
  let escapeNonAscii = true;
  for (const token of Object.values(tokens)) {
    const keys = token.id.split('.');
    let group = file;
    for (const key of keys.slice(0, -1)) group = (group[key] ??= {}) as { [key: string]: Json };
    group[keys.at(-1)!] = legacyValue(token, types);
    const layout = (
      token.group.$extensions?.[EXTENSION] as { legacyJson?: LegacyLayout } | undefined
    )?.legacyJson;
    if (layout?.inline) inline.add(token.group.id);
    if (token.group.id === '') escapeNonAscii = layout?.escapeNonAscii ?? escapeNonAscii;
  }
  return `${printJson(asArray(file), { escapeNonAscii, inline })}\n`;
}

export default function legacyJson(): Plugin {
  return {
    name: 'cypher-legacy-json',
    build({ resolver, outputFile }) {
      const types = contractTypes();
      for (const [theme, [mode]] of themeModes(resolver)) {
        try {
          const tokens = resolver.apply({ theme, mode: mode! });
          outputFile(`../../cypher/themes/${theme}/tokens.json`, legacyFile(theme, tokens, types));
        } catch (error) {
          throw new Error(`${theme}.${mode}: ${(error as Error).message}`, { cause: error });
        }
      }
    },
  };
}
