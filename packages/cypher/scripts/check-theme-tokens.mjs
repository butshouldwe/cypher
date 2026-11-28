import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ident, lexer, parse, walk } from 'css-tree';
import { Parser } from 'parse5';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { cssTypes, isRgbTriplet, validateCss } from './lib/theme-css-values.mjs';
import { chartSeriesProperty, TOKEN_MAP } from './lib/theme-token-map.mjs';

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

const htmlTableTags = new Set([
  'table',
  'caption',
  'colgroup',
  'col',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
]);

// Observe actual HTML tags before tree construction can discard an orphan row
// or cell. Comments, attribute strings and raw-text contents are not tags.
class HtmlTableScanner extends Parser {
  onStartTag(token) {
    this.checkTableTag(token);
    super.onStartTag(token);
  }

  onEndTag(token) {
    this.checkTableTag(token);
    super.onEndTag(token);
  }

  checkTableTag(token) {
    if (htmlTableTags.has(token.tagName)) this.tableLine ??= token.location.startLine;
  }
}

// Use Markdown to locate the only allowed pipe spans: the selected table and
// inline code. Scan the source so pipes without their own AST node are checked too.
function checkOutsideTable(tree, table, text, rowError) {
  const allowed = [];
  function collect(node) {
    if (node === table || node.type === 'inlineCode') {
      allowed.push(node.position);
      return;
    }
    // An aligned single-column GFM table need not contain a pipe.
    if (node.type === 'table')
      throw rowError(node.position.start.line, 'table row outside the Fields table');
    if (node.type === 'html') {
      const scanner = HtmlTableScanner.getFragmentParser(null, { sourceCodeLocationInfo: true });
      scanner.tokenizer.write(node.value, true);
      if (scanner.tableLine !== undefined) {
        throw rowError(
          node.position.start.line + scanner.tableLine - 1,
          'raw HTML table markup outside the Fields table',
        );
      }
    }
    for (const child of node.children ?? []) collect(child);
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

// CSS substitution inserts tokens, not text: a reference can stand for a
// color, a stop length, RGB channels, or a whole shadow layer. Expand only in
// the grammar check; the authored value is never rewritten.
function matchesComposite(property, value, targets) {
  const pending = new Set();
  function expand(css) {
    const ast = parse(css, { context: 'value' });
    walk(ast, (node, item, list) => {
      if (node.type !== 'Function' && node.type !== 'Identifier') return;
      const name = ident.decode(node.name);
      if (/^[a-z0-9_-]+$/i.test(name)) node.name = name;
      if (node.type !== 'Function' || node.name.toLowerCase() !== 'var') return;
      const arg = node.children.first;
      const ref = arg?.type === 'Identifier' && ident.decode(arg.name);
      const target = node.children.size === 1 && targets.get(ref);
      if (!target || pending.has(ref)) throw new Error('Unresolved theme reference');
      pending.add(ref);
      const replacement = expand(target.value);
      pending.delete(ref);
      list.insertList(replacement.children, item);
      list.remove(item);
    });
    return ast;
  }
  try {
    return Boolean(lexer.matchProperty(property, expand(value)).matched);
  } catch (error) {
    // A failed parse is not a match; keep the caller's field-specific diagnostic.
    if (error instanceof Error) return false;
    throw error;
  }
}

function validateString(type, value, path, context) {
  const { id, fail } = context;
  if (typeof value !== 'string') {
    fail(path, 'expected string');
    return;
  }
  if (cssTypes.has(type)) {
    const property = shadowFields.has(path)
      ? 'box-shadow'
      : path === 'texture.image'
        ? 'background-image'
        : undefined;
    const valid = validateCss(type, value, path, context, Boolean(property));
    if (valid && property) context.composites.push({ property, value, path });
    if (valid && path === 'shadow.color' && !isRgbTriplet(value))
      fail(path, 'expected comma-separated RGB channels');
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
