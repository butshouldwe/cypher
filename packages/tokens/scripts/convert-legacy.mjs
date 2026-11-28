import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@humanwhocodes/momoa';
import { printJson } from '../plugins/legacy-json.ts';
import {
  contractField,
  contractTypes,
  cssColor,
  CSS_TYPES,
  EXTENSION,
  parseColor,
  plainLeaf,
  referencePath,
  resolveReferences,
  wholeReference,
} from '../plugins/shared.ts';

const themesDir = fileURLToPath(new URL('../../cypher/themes/', import.meta.url));

const cssTypesFor = (field) =>
  /^typography\.families\.|^logo\.font$|\.fontFamily$/.test(field)
    ? ['fontFamily']
    : /^typography\.scale\.\w+\.weight$/.test(field)
      ? ['fontWeight']
      : ['dimension', 'duration', 'cubicBezier', 'number'];

const layout = (options) => ({ $extensions: { [EXTENSION]: { legacyJson: options } } });

function oneLineObjects(source) {
  const paths = new Set();
  const visit = (node, path) => {
    const child = (key) => (path ? `${path}.${key}` : key);
    if (node.type === 'Object') {
      if (node.members[0]?.loc.start.line === node.loc.start.line) paths.add(path);
      for (const member of node.members) visit(member.value, child(member.name.value));
    } else if (node.type === 'Array') {
      node.elements.forEach((element, index) => visit(element.value, child(String(index))));
    }
  };
  visit(parse(source).body, '');
  return paths;
}

export function convertTheme(id, source, types) {
  const legacy = JSON.parse(source);
  if (legacy.id !== id) throw new Error(`${id}: tokens.json names theme ${legacy.id}`);
  let count = 0;

  const typeOf = (field) => {
    const type = types.get(field);
    if (!type) throw new Error(`${id}: ${field} is not a field in themes/schema.md`);
    return type;
  };
  const aliasOf = (value, type) =>
    type.endsWith('or reference') ? wholeReference(value) : undefined;

  const plainOf = (path) => {
    const field = contractField(path);
    const value = path.split('.').reduce((node, key) => node[key], legacy);
    const reference = aliasOf(value, typeOf(field));
    return reference
      ? plainOf(referencePath(reference))
      : plainLeaf({ id: path, ...token(value, field) });
  };

  const token = (value, field) => {
    const type = typeOf(field);
    if (type === 'number') return { $type: 'number', $value: value };
    const reference = aliasOf(value, type);
    if (reference) return { $value: `{${referencePath(reference)}}` };
    const css = { $extensions: { [EXTENSION]: { css: value } } };
    if (type.startsWith('color')) {
      const color = parseColor(value);
      if (!color) throw new Error(`${id}: ${value} is not a contract color`);
      return { $type: 'color', $value: color, ...(value === cssColor(field, color) ? {} : css) };
    }
    if (type.startsWith('CSS string') || type === 'font family or reference') {
      for (const name of cssTypesFor(field)) {
        const $value = CSS_TYPES[name].parse(value);
        if ($value === undefined) continue;
        return { $type: name, $value, ...(CSS_TYPES[name].print($value) === value ? {} : css) };
      }
      return { $value: resolveReferences(value, plainOf), ...css };
    }
    return { $value: value };
  };

  const oneLine = oneLineObjects(source);
  const convert = (node, field, path) => {
    if (typeof node !== 'object') {
      count++;
      return token(node, field);
    }
    const array = Array.isArray(node);
    const entries = array ? node.map((item, index) => [String(index), item]) : Object.entries(node);
    const group = Object.fromEntries(
      entries.map(([key, item]) => [
        key,
        convert(
          item,
          array ? `${field}[]` : field ? `${field}.${key}` : key,
          path ? `${path}.${key}` : key,
        ),
      ]),
    );
    return !array && oneLine.has(path) ? { ...layout({ inline: true }), ...group } : group;
  };

  const fields = Object.fromEntries(
    Object.entries(legacy).filter(([key]) => key !== '$schema' && key !== 'id'),
  );
  const theme = {
    ...layout({ escapeNonAscii: !/[^\x00-\x7f]/.test(source) }),
    ...convert(fields, '', ''),
  };
  return { theme, count };
}

const resolverFor = (ids) => ({
  name: 'cypher',
  version: '2025.10',
  modifiers: {
    theme: {
      contexts: Object.fromEntries(ids.map((id) => [id, [{ $ref: `themes/${id}.tokens.json` }]])),
      default: 'core',
      $extensions: {
        [EXTENSION]: { modes: Object.fromEntries(ids.map((id) => [id, ['default']])) },
      },
    },
    mode: { contexts: { default: [] }, default: 'default' },
  },
  resolutionOrder: [{ $ref: '#/modifiers/theme' }, { $ref: '#/modifiers/mode' }],
});

export async function convertLegacy(srcDir) {
  const types = contractTypes();
  const ids = (await readdir(themesDir, { withFileTypes: true }))
    .filter(
      (entry) => entry.isDirectory() && existsSync(join(themesDir, entry.name, 'tokens.json')),
    )
    .map((entry) => entry.name)
    .sort();
  await mkdir(join(srcDir, 'themes'), { recursive: true });
  let tokens = 0;
  for (const id of ids) {
    const source = await readFile(join(themesDir, id, 'tokens.json'), 'utf8');
    const { theme, count } = convertTheme(id, source, types);
    tokens += count;
    await writeFile(join(srcDir, 'themes', `${id}.tokens.json`), `${printJson(theme)}\n`);
  }
  await writeFile(join(srcDir, 'cypher.resolver.json'), `${printJson(resolverFor(ids))}\n`);
  return { ids, tokens };
}

if (import.meta.main) {
  const { ids, tokens } = await convertLegacy(fileURLToPath(new URL('../src/', import.meta.url)));
  console.log(`converted ${ids.length} themes, ${tokens} tokens`);
}
