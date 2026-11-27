import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chartSeriesProperty, TOKEN_MAP } from './lib/theme-token-map.mjs';

const defaultRoot = fileURLToPath(new URL('../themes', import.meta.url));
const root = process.argv[2] ?? defaultRoot;
const hex = /^#[\da-f]{6}$/i;
const numeric = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)`;
const rgba = new RegExp(`^rgba\\(\\s*${Array(4).fill(numeric).join('\\s*,\\s*')}\\s*\\)$`, 'i');
const referenceCall = String.raw`var\(\s*(--cy-[\w-]+)\s*\)`;
const wholeReference = new RegExp(`^${referenceCall}$`, 'i');
// A bare opening is a malformed call, not a string without references.
const referenceCalls = new RegExp(`${referenceCall}|var\\(`, 'gi');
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

// One unindented five-column pipe table defines the contract. Detect candidate
// rows broadly enough that malformed rows cannot disappear into the prose.
const looksLikeRow = (line) => line.trimStart().startsWith('|') || /\|.*\|/.test(line);
const tableHeader = '| Key path | Presence | Type | Observed | Meaning |';
const tableDivider = '| --- | --- | --- | --- | --- |';

function contractRows(file, text) {
  const lines = text.split(/\r?\n/);
  const section = lines.indexOf('## Fields');
  if (section === -1) throw new Error(`${file}: missing Fields section`);
  const start = lines.findIndex(
    (line, i) => i > section && (looksLikeRow(line) || /^#/.test(line)),
  );
  if (start === -1 || !looksLikeRow(lines[start])) {
    throw new Error(`${file}: missing Fields table`);
  }
  const rowError = (i, rule) => new Error(`${file}:${i + 1}: ${rule}: ${lines[i] ?? ''}`);
  if (lines[start].trimEnd() !== tableHeader) throw rowError(start, 'invalid Fields table header');
  if (lines[start + 1]?.trimEnd() !== tableDivider) {
    throw rowError(start + 1, 'invalid Fields table divider');
  }
  const firstBodyRow = start + 2;
  let end = firstBodyRow;
  while (end < lines.length && looksLikeRow(lines[end])) end += 1;
  const outside = lines.findIndex((line, i) => (i < start || i >= end) && looksLikeRow(line));
  if (outside !== -1) throw rowError(outside, 'table row outside the Fields table');
  return lines.slice(firstBodyRow, end).map((row, i) => [row, firstBodyRow + i + 1]);
}

function readRows(file, text) {
  const fields = new Map([['', { type: 'object', children: new Map() }]]);
  for (const [row, line] of contractRows(file, text)) {
    const cells = row
      .trimEnd()
      .split('|')
      .map((part) => part.trim());
    const [open, key, presence, type, observed, meaning, close] = cells;
    const path = key?.slice(1, -1);
    if (
      !row.startsWith('|') ||
      cells.length !== 7 ||
      open !== '' ||
      close !== '' ||
      !/^`(?:\$?\w+(?:\[\])?\.)*\$?\w+(?:\[\])?`$/.test(key) ||
      !['Required', 'Optional'].includes(presence) ||
      !types.has(type) ||
      !/^\d+$/.test(observed) ||
      !meaning ||
      fields.has(path)
    ) {
      throw new Error(`${file}:${line}: invalid or repeated contract row: ${row}`);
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
  const refs = [...value.matchAll(referenceCalls)];
  if (!refs.length) return true;
  if (refs.some(([, ref]) => ref === undefined)) {
    fail(path, 'expected var(--cy-*) without a fallback');
    return false;
  }
  const allowed = wholeReference.test(value.trim())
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
    [
      (value) => isColor(value) || wholeReference.test(value),
      'expected hex, rgba() or var(--cy-*)',
    ],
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

// Reject these sequences in decoded JSON strings before interpreting references.
const forbiddenStringParts = ['\\', '/*', '*/'];

function checkStringSyntax(value, path, fail) {
  if (typeof value === 'string') {
    if (forbiddenStringParts.some((part) => value.includes(part))) {
      fail(path, 'backslashes and CSS comment delimiters (/* and */) are not allowed');
    }
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => checkStringSyntax(item, `${path}[${index}]`, fail));
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      checkStringSyntax(child, path ? `${path}.${key}` : key, fail);
    }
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
    let invalidString = false;
    checkStringSyntax(theme, '', (path, message) => {
      invalidString = true;
      fail(path, message);
    });
    if (invalidString) continue;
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
