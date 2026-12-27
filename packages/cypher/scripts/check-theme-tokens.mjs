import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { matchesComposite } from './lib/theme-composites.mjs';
import {
  cssTypes,
  isDensityLength,
  isRgbTriplet,
  validateCompositeSyntax,
  validateCss,
} from './lib/theme-css-values.mjs';
import { chartSeriesProperty, DENSITY_SCALED, TOKEN_MAP } from './lib/theme-token-map.mjs';

const arrayLengths = new Map([
  ['array of 5', [5]],
  ['array of 1 or 2', [1, 2]],
]);
const types = new Set([
  'object',
  'array',
  ...arrayLengths.keys(),
  'number',
  'string',
  'schema link',
  'theme ID',
  'experimental tier',
  ...cssTypes,
]);
const markdown = unified().use(remarkParse).use(remarkGfm);
const header = ['Key path', 'Presence', 'Type', 'Observed', 'Meaning'];

function cellValue(cell, kind) {
  const [node] = cell.children;
  return cell.children.length === 1 && node.type === kind ? node.value : undefined;
}

function hasMeaning(node) {
  return (
    ((node.type === 'text' || node.type === 'inlineCode') && node.value.trim() !== '') ||
    node.children?.some(hasMeaning)
  );
}

function fieldsSection(file, children) {
  const headings = children.filter(
    (node) => node.type === 'heading' && node.depth === 2 && cellValue(node, 'text') === 'Fields',
  );
  if (headings.length !== 1) throw new Error(`${file}: expected exactly one Fields section`);
  const start = children.indexOf(headings[0]) + 1;
  const end = children.findIndex(
    (node, i) => i >= start && node.type === 'heading' && node.depth <= 2,
  );
  return children.slice(start, end === -1 ? undefined : end);
}

// Use Markdown to locate the only allowed pipe spans: the selected table and
// inline code. Scan the source so pipes without their own AST node are checked too.
function checkOutsideTable(tree, table, text, rowError) {
  const allowed = [];
  function collect(node, insideTable = false) {
    if (node === table || node.type === 'inlineCode') {
      if (!insideTable) allowed.push(node.position);
    } else if (node.type === 'table') {
      // An aligned single-column GFM table need not contain a pipe.
      throw rowError(node.position.start.line, 'table row outside the Fields table');
    } else if (node.type === 'html') {
      throw rowError(node.position.start.line, 'raw HTML is not allowed');
    }
    for (const child of node.children ?? []) collect(child, insideTable || node === table);
  }
  collect(tree);

  // The parser strips one leading BOM before computing its source offsets.
  const bomLength = text.startsWith('\uFEFF') ? 1 : 0;
  let span = 0;
  let line = 1;
  for (const { 0: character, index } of text.matchAll(/\r\n|\r|\n|\|/g)) {
    if (character !== '|') {
      line += 1;
      continue;
    }
    const offset = index - bomLength;
    while (span < allowed.length && allowed[span].end.offset <= offset) span += 1;
    if (span === allowed.length || offset < allowed[span].start.offset) {
      throw rowError(line, '`|` outside the Fields table; write it inside inline code');
    }
  }
}

function contractRows(file, text, rowError) {
  const tree = markdown.parse(text);
  const section = fieldsSection(file, tree.children);
  const tables = section.filter((node) => node.type === 'table');
  if (tables.length !== 1) throw new Error(`${file}: expected exactly one Fields table`);
  const [table] = tables;
  checkOutsideTable(tree, table, text, rowError);
  const [heading, ...rows] = table.children;
  if (
    heading.position.start.column !== 1 ||
    heading.children.length !== header.length ||
    !heading.children.every((cell, i) => cellValue(cell, 'text') === header[i])
  ) {
    throw rowError(heading.position.start.line, 'invalid Fields table header');
  }
  return rows;
}

function readRows(file, text) {
  const fields = new Map([['', { type: 'object', children: new Map() }]]);
  const lines = text.split(/\r\n|\n|\r/);
  const rowError = (line, rule) => new Error(`${file}:${line}: ${rule}: ${lines[line - 1]}`);
  for (const row of contractRows(file, text, rowError)) {
    const [keyCell, presenceCell, typeCell, observedCell, meaning] = row.children;
    const path = keyCell && cellValue(keyCell, 'inlineCode');
    const presence = presenceCell && cellValue(presenceCell, 'text');
    const type = typeCell && cellValue(typeCell, 'text');
    const observed = observedCell && cellValue(observedCell, 'text');
    if (
      row.position.start.column !== 1 ||
      row.children.length !== header.length ||
      !path ||
      !/^(?:\$?\w+(?:\[\])?\.)*\$?\w+(?:\[\])?$/.test(path) ||
      !['Required', 'Optional'].includes(presence) ||
      !types.has(type) ||
      !observed ||
      !/^\d+$/.test(observed) ||
      !hasMeaning(meaning) ||
      fields.has(path)
    ) {
      throw rowError(row.position.start.line, 'invalid or repeated contract row');
    }
    const lengths = arrayLengths.get(type);
    fields.set(path, {
      type: lengths ? 'array' : type,
      lengths,
      required: presence === 'Required',
      children: new Map(),
    });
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
async function readContract(root) {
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
    if (typeof value === 'string') targets.set(property, { path, value });
  }
  if (Array.isArray(theme?.chart?.series)) {
    theme.chart.series.forEach((value, index) => {
      if (typeof value === 'string')
        targets.set(chartSeriesProperty(index), { path: `chart.series[${index}]`, value });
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

const stringRules = new Map([
  ['schema link', [(value) => value === '../schema.md', 'expected ../schema.md']],
  ['theme ID', [(value, id) => value === id, 'expected ID to match its directory']],
  ['experimental tier', [(value) => value === 'experimental', 'expected experimental']],
]);
const forbiddenStringParts = ['\\', '/*', '*/'];
const shadowFields = new Set([
  'shadow.card',
  'shadow.cardHover',
  'shadow.rest',
  'shadow.raised',
  'shadow.overlay',
  'shadow.popover',
  'shadow.toast',
  'shadow.focusRing',
]);

const isFontWeight = (value) =>
  value === 'normal' ||
  value === 'bold' ||
  (/^\d+(?:\.\d+)?$/.test(value) && Number(value) >= 1 && Number(value) <= 1000);
const weightRule = [isFontWeight, 'expected a font weight from 1 to 1000, normal, or bold'];
const controlKeywords = new Map([
  ['typography.control.weight', weightRule],
  ['typography.control.weightPressed', weightRule],
  [
    'typography.control.case',
    [
      (value) => ['none', 'uppercase', 'lowercase', 'capitalize'].includes(value),
      'expected none, uppercase, lowercase, or capitalize',
    ],
  ],
]);

function validateString(type, value, path, context) {
  const { id, fail } = context;
  if (typeof value !== 'string') {
    fail(path, 'expected string');
    return;
  }
  // Density multiplication preserves the CSS value type, so even zero needs a unit.
  const densityForm = DENSITY_SCALED.get(path);
  if (DENSITY_SCALED.has(path) && !isDensityLength(value, densityForm)) {
    const length = 'expected a non-negative length in px, rem, or em';
    const clamp = ' or clamp(<length>, <non-negative vw length>, <length>)';
    fail(path, densityForm === 'length-or-clamp' ? length + clamp : length);
    return;
  }
  if (cssTypes.has(type)) {
    const property = shadowFields.has(path)
      ? 'box-shadow'
      : path === 'texture.image'
        ? 'background-image'
        : undefined;
    const valid = property
      ? validateCompositeSyntax(type, value, path, context)
      : validateCss(type, value, path, context);
    if (valid && property) context.composites.push({ property, value, path });
    if (valid && path === 'shadow.color' && !isRgbTriplet(value))
      fail(path, 'expected comma-separated RGB channels');
    // A bad keyword would not fall back: var() makes it invalid at computed time.
    const keyword = controlKeywords.get(path);
    if (valid && keyword && !keyword[0](value)) fail(path, keyword[1]);
    return;
  }
  if (forbiddenStringParts.some((part) => value.includes(part))) {
    fail(path, 'backslashes and CSS comment delimiters (/* and */) are not allowed');
    return;
  }
  const [accept, message] = stringRules.get(type) ?? [];
  if (accept && !accept(value, id)) fail(path, message);
}

function validate(rule, value, path, context) {
  switch (rule.type) {
    case 'object':
      return validateObject(rule, value, path, context);
    case 'array':
      if (!Array.isArray(value)) return context.fail(path, 'expected array');
      if (rule.lengths && !rule.lengths.includes(value.length)) {
        const expected =
          rule.lengths.length === 1 ? `exactly ${rule.lengths[0]}` : rule.lengths.join(' or ');
        return context.fail(path, `expected ${expected} entries`);
      }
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

function validateCompactSize(scale, fail) {
  const sizes = ['annotation', 'compact', 'body'].map((role) => {
    const match = /^(\d*\.?\d+)(rem|px)$/.exec(scale[role].size);
    const px = match && Number(match[1]) * (match[2] === 'rem' ? 16 : 1);
    if (!Number.isFinite(px) || px <= 0) {
      fail(`typography.scale.${role}.size`, 'expected a positive size in rem or px');
      return undefined;
    }
    return px;
  });
  if (sizes.includes(undefined)) return;
  const [annotation, compact, body] = sizes;
  const path = 'typography.scale.compact.size';
  if (annotation === body) {
    if (compact !== body) fail(path, 'expected compact to match body when annotation equals body');
  } else if (!(annotation < compact && compact < body)) {
    fail(path, 'expected annotation < compact < body');
  }
}

export async function checkThemeTokens(root) {
  const contract = await readContract(root);
  const dirs = await readdir(root, { withFileTypes: true });
  const diagnostics = [];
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
      diagnostics.push(`${file}: ${path || '$'}: ${message}`);
    };
    let theme;
    try {
      theme = JSON.parse(text);
    } catch (error) {
      fail('$', `expected valid JSON (${error.message})`);
      continue;
    }
    const targets = referenceTargets(theme);
    const composites = [];
    const before = diagnostics.length;
    validate(contract, theme, '', { id: dir.name, targets, fail, composites });
    // Resolve references only after their source fields pass the contract.
    // Otherwise the same bad token would also be reported at each consumer.
    if (diagnostics.length === before) {
      validateCompactSize(theme.typography.scale, fail);
      for (const { property, value, path } of composites) {
        if (!matchesComposite(property, value, targets))
          fail(path, 'expected valid CSS color positions');
      }
    }
  }
  if (!count) throw new Error(`${root}: no */tokens.json files found`);
  return { count, diagnostics };
}

if (import.meta.main ?? process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const defaultRoot = fileURLToPath(new URL('../themes', import.meta.url));
    const { count, diagnostics } = await checkThemeTokens(process.argv[2] ?? defaultRoot);
    if (diagnostics.length) throw new Error(diagnostics.join('\n'));
    console.log(`Checked ${count} theme token files against schema.md`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
