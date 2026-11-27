import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chartSeriesProperty, TOKEN_MAP } from './lib/theme-token-map.mjs';

const defaultRoot = fileURLToPath(new URL('../themes', import.meta.url));
const root = process.argv[2] ?? defaultRoot;
const hex = /^#[\da-f]{6}$/i;
const numeric = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)`;
const rgba = new RegExp(`^rgba\\(\\s*${Array(4).fill(numeric).join('\\s*,\\s*')}\\s*\\)$`, 'i');
const colorRef = /^var\(\s*(--cy-[\w-]+)\s*\)$/i;
const tokenRef = /var\(\s*(--cy-[\w-]+)/gi;
const types = new Set([
  'object',
  'array',
  'number',
  'string',
  'schema link',
  'theme ID',
  'experimental tier',
  'color',
  'color or reference',
  'CSS string with embedded references',
  'font family or reference',
]);

function readRows(file, text) {
  const fields = new Map([['', { type: 'object', children: new Map() }]]);
  for (const row of text.split(/\r?\n/).filter((line) => /^\|\s*`/.test(line))) {
    const [, key, presence, type] = row.split('|').map((part) => part.trim());
    const path = key.slice(1, -1);
    if (
      !/^`(?:\$?\w+(?:\[\])?\.)*\$?\w+(?:\[\])?`$/.test(key) ||
      !['Required', 'Optional'].includes(presence) ||
      !types.has(type) ||
      fields.has(path)
    ) {
      throw new Error(`${file}: invalid or repeated contract row: ${row}`);
    }
    fields.set(path, { type, required: presence === 'Required', children: new Map() });
  }
  return fields;
}

function linkField(file, fields, path, rule) {
  if (!path) return;
  if (path.endsWith('[]')) {
    const parent = fields.get(path.slice(0, -2));
    if (parent?.type !== 'array') throw new Error(`${file}: ${path}: expected array parent`);
    parent.item = rule;
    return;
  }
  const dot = path.lastIndexOf('.');
  const parent = fields.get(dot === -1 ? '' : path.slice(0, dot));
  if (parent?.type !== 'object') throw new Error(`${file}: ${path}: expected object parent`);
  parent.children.set(path.slice(dot + 1), rule);
}

// The author-facing table is the contract, not a copy of a separate schema.
async function readContract() {
  const file = join(root, 'schema.md');
  const fields = readRows(file, await readFile(file, 'utf8'));
  for (const [path, rule] of fields) linkField(file, fields, path, rule);
  for (const [path, rule] of fields) {
    if ((rule.type === 'array' && !rule.item) || (rule.type === 'object' && !rule.children.size)) {
      throw new Error(`${file}: ${path || '$'}: container has no field rules`);
    }
  }
  return fields.get('');
}

function referenceTargets(theme) {
  const targets = new Map();
  for (const [path, property] of TOKEN_MAP) {
    const value = path.split('.').reduce((node, key) => node?.[key], theme);
    if (typeof value === 'string') targets.set(property, path);
  }
  if (Array.isArray(theme?.chart?.series)) {
    theme.chart.series.forEach((value, index) => {
      if (typeof value === 'string')
        targets.set(chartSeriesProperty(index), `chart.series[${index}]`);
    });
  }
  return targets;
}

function validateObject(rule, value, path, context) {
  const { fail } = context;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return fail(path, 'expected object');
  }
  const childPath = (key) => (path ? `${path}.${key}` : key);
  for (const key of Object.keys(value)) {
    if (!rule.children.has(key)) fail(childPath(key), 'unknown key');
  }
  for (const [key, child] of rule.children) {
    if (Object.hasOwn(value, key)) validate(child, value[key], childPath(key), context);
    else if (child.required) fail(childPath(key), 'required key is missing');
  }
}

function validateReferences(type, value, path, { targets, fail }) {
  const refs = [...value.matchAll(tokenRef)];
  if (!refs.length) return true;
  const allowed = colorRef.test(value)
    ? type === 'color or reference' || type === 'font family or reference'
    : type === 'CSS string with embedded references';
  if (!allowed) {
    fail(path, 'var(--cy-*) is not allowed here');
    return false;
  }
  for (const [, ref] of refs) {
    if (!targets.has(ref)) fail(path, `unknown token reference ${ref}`);
    else if (targets.get(ref) === path) fail(path, `reference ${ref} must name another token`);
  }
  return true;
}

const isColor = (value) => hex.test(value) || rgba.test(value);
const stringRules = new Map([
  ['schema link', [(value) => value === '../schema.md', 'expected ../schema.md']],
  ['theme ID', [(value, id) => value === id, 'expected ID to match its directory']],
  ['experimental tier', [(value) => value === 'experimental', 'expected experimental']],
  ['color', [isColor, 'expected hex or rgba()']],
  [
    'color or reference',
    [(value) => isColor(value) || colorRef.test(value), 'expected hex, rgba() or var(--cy-*)'],
  ],
]);

function validateString(type, value, path, context) {
  const { id, fail } = context;
  if (typeof value !== 'string') return fail(path, 'expected string');
  if (!validateReferences(type, value, path, context)) return;
  const [accept, message] = stringRules.get(type) ?? [];
  if (accept && !accept(value, id)) fail(path, message);
}

function validate(rule, value, path, context) {
  switch (rule.type) {
    case 'object':
      return validateObject(rule, value, path, context);
    case 'array':
      if (!Array.isArray(value)) return context.fail(path, 'expected array');
      return value.forEach((item, index) =>
        validate(rule.item, item, `${path}[${index}]`, context),
      );
    case 'number':
      if (!Number.isFinite(value)) context.fail(path, 'expected number');
      return;
    default:
      return validateString(rule.type, value, path, context);
  }
}

async function main() {
  const contract = await readContract();
  const dirs = await readdir(root, { withFileTypes: true });
  let count = 0;
  for (const dir of dirs
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name))) {
    const file = join(root, dir.name, 'tokens.json');
    const text = await readFile(file, 'utf8').catch((error) => {
      if (error.code === 'ENOENT') return undefined;
      throw error;
    });
    if (text === undefined) continue;
    count += 1;
    const fail = (path, message) => {
      console.error(`${file}: ${path || '$'}: ${message}`);
      process.exitCode = 1;
    };
    let theme;
    try {
      theme = JSON.parse(text);
    } catch (error) {
      fail('$', `expected valid JSON (${error.message})`);
      continue;
    }
    validate(contract, theme, '', { id: dir.name, targets: referenceTargets(theme), fail });
  }
  if (!count) throw new Error(`${root}: no */tokens.json files found`);
  if (!process.exitCode) console.log(`Checked ${count} theme token files against schema.md`);
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
