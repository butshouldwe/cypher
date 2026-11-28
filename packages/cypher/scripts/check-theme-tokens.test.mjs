import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const checker = fileURLToPath(new URL('./check-theme-tokens.mjs', import.meta.url));
const themes = fileURLToPath(new URL('../themes/', import.meta.url));
const relative = join('architect', 'tokens.json');
const original = readFileSync(join(themes, relative), 'utf8');
const count = readdirSync(themes, { withFileTypes: true }).filter(
  (entry) => entry.isDirectory() && existsSync(join(themes, entry.name, 'tokens.json')),
).length;

test('checks every existing theme file', () => {
  console.log(green(themes));
});

const schema = readFileSync(join(themes, 'schema.md'), 'utf8');
const firstField = '| `$schema` | Required | schema link | 24 |';
const requiredRow = '| mandatory | Required | string | 24 | Required field. |';
const optionalRow = '| `extra` | Optional | string | 0 | Optional field. |';

const schemaControls = [
  ['one-pipe final row', '`mandatory` | Required', 'invalid or repeated contract row', 'end'],
  ['surplus Fields table cell', `${optionalRow} Surplus |`, 'invalid or repeated contract row'],
  [
    'piped paragraph in Fields',
    '`mandatory` | Required',
    'table row outside the Fields table',
    'paragraph',
  ],
  ['unquoted key in the Fields table', requiredRow, 'invalid or repeated contract row'],
  ...[' ', '   ', '    ', '\t'].map((indent) => [
    `indented row (${JSON.stringify(indent)}) in the Fields table`,
    `${indent}${optionalRow}`,
    'invalid or repeated contract row',
  ]),
  [
    'optional row outside the Fields table',
    optionalRow,
    'table row outside the Fields table',
    'outside',
  ],
];

for (const [label, row, rule, outside] of schemaControls) {
  test(label, () => {
    const root = mkdtempSync(join(tmpdir(), 'cypher-theme-check-'));
    try {
      cpSync(themes, root, { recursive: true });
      const file = join(root, 'schema.md');
      assert.ok(schema.includes(firstField));
      const mutant = outside
        ? `${schema.trimEnd()}${outside === 'end' ? '\n' : outside === 'outside' ? '\n\n## After Fields\n\n' : '\n\n'}${row}\n`
        : schema.replace(firstField, `${row}\n${firstField}`);
      const rowLine = mutant.split('\n').indexOf(row) + 1;
      assert.ok(rowLine > 0);
      writeFileSync(file, mutant);
      const red = check(root);
      assert.equal(red.status, 1, red.stderr || red.stdout);
      assert.equal(red.stderr.trim(), `${file}:${rowLine}: ${rule}: ${row}`);
      console.log(`red (exit ${red.status}): schema.md:${rowLine}: ${rule}: ${row}`);
      writeFileSync(file, schema);
      console.log(`restored (exit 0): ${green(root)}`);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}

function check(root) {
  const result = spawnSync(process.execPath, [checker, root], {
    encoding: 'utf8',
    timeout: 10_000,
  });
  if (result.error) throw result.error;
  return result;
}

function green(root) {
  const result = check(root);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(count > 0);
  assert.equal(result.stdout.trim(), `Checked ${count} theme token files against schema.md`);
  return result.stdout.trim();
}

const stringSyntaxRule = 'backslashes and CSS comment delimiters (/* and */) are not allowed';

test('accepts escaped function names, CSS trivia, and case folding in a whole color alias', () => {
  const root = mkdtempSync(join(tmpdir(), 'cypher-theme-check-'));
  try {
    cpSync(themes, root, { recursive: true });
    const fixture = JSON.parse(original);
    fixture.chart.track = String.raw`/* track */ V\41 R( /* ink */ --cy-ink )`;
    fixture.note = 'Use var() here as prose.';
    writeFileSync(join(root, relative), JSON.stringify(fixture));
    console.log(green(root));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

const controls = [
  [
    'hex with trailing CSS trivia is not a literal hex value',
    'color.surface.canvas',
    'expected hex or rgba()',
    '#123456 /* not part of the hex literal */',
  ],
  [
    'important declaration suffix',
    'shadow.focusRing',
    'CSS token delim-token is not allowed',
    'var(--cy-shadow-card) !important',
  ],
  [
    'semicolon declaration suffix',
    'shadow.focusRing',
    'CSS token semicolon-token is not allowed',
    'var(--cy-shadow-card);',
  ],
  [
    'NBSP inside a color reference',
    'chart.track',
    'expected var(--cy-*) without a fallback',
    'var(--cy-ink\u00a0)',
  ],
  [
    'color reference with a fallback',
    'chart.track',
    'expected var(--cy-*) without a fallback',
    'var(--cy-ink, none)',
  ],
  [
    'uppercase non-Cypher reference in a composite',
    'shadow.focusRing',
    'expected var(--cy-*) without a fallback',
    '0 0 0 1px VAR(--x)',
  ],
  [
    'empty var in a CSS string slot',
    'motion.ease',
    'expected var(--cy-*) without a fallback',
    'var()',
  ],
  ['env in a color slot', 'color.surface.canvas', 'CSS function env() is not allowed', 'env(x)'],
  ['attr in a color slot', 'color.surface.canvas', 'CSS function attr() is not allowed', 'attr(x)'],
  [
    'unquoted URL token in a composite slot',
    'texture.image',
    'CSS token url-token is not allowed',
    'url(example)',
  ],
  [
    'non-Cypher reference nested in an allowed function',
    'texture.image',
    'expected var(--cy-*) without a fallback',
    'linear-gradient(red, var(--outside))',
  ],
  ['simple block in a CSS string slot', 'shadow.card', 'CSS blocks are not allowed', '(none)'],
  [
    'OKLCH color',
    'color.surface.canvas',
    'CSS function oklch() is not allowed',
    'oklch(0.5 0.1 125)',
  ],
  ['missing required key', 'physics', 'required key is missing', undefined],
  ['unknown top-level key', 'unexpected', 'unknown key', true],
  [
    'reference outside allowed slots',
    'color.surface.canvas',
    'var(--cy-*) is not allowed here',
    'var(--cy-ink)',
  ],
  [
    'dangling color reference',
    'chart.track',
    'unknown token reference --cy-no-such-token',
    'var(--cy-no-such-token)',
  ],
  ['wrong type', 'name', 'expected string', 42],
  [
    'dangling embedded reference',
    'shadow.focusRing',
    'unknown token reference --cy-no-such-token',
    '0 0 0 2px var(--cy-no-such-token)',
  ],
  ['wrong nested array item type', 'typography.webFonts[0].styles[0]', 'expected string', 42],
  [
    'non-Cypher font reference',
    'diagram.node.fontFamily',
    'expected var(--cy-*) without a fallback',
    'var(--no-such-font)',
  ],
  [
    'non-Cypher reference in a plain string',
    'motion.ease',
    'expected var(--cy-*) without a fallback',
    'VAR(--other)',
  ],
  [
    'whole reference with a fallback',
    'shadow.focusRing',
    'expected var(--cy-*) without a fallback',
    'var(--cy-shadow-card, none)',
  ],
  [
    'embedded reference with a fallback after a valid reference',
    'shadow.focusRing',
    'expected var(--cy-*) without a fallback',
    '0 0 0 1px var(--cy-ink), 0 0 0 2px var(--cy-shadow-card, var(--cy-ink))',
  ],
  [
    'unterminated reference',
    'shadow.focusRing',
    'expected a non-empty CSS value without parse errors',
    '0 0 0 1px var(--cy-ink',
  ],
  [
    'whole reference with surrounding whitespace in an embedded-only slot',
    'shadow.focusRing',
    'var(--cy-*) is not allowed here',
    '  var( --cy-shadow-card )  ',
  ],
  [
    'comment after a whole reference',
    'shadow.focusRing',
    'var(--cy-*) is not allowed here',
    'var(--cy-shadow-card) /* reuse */',
  ],
  [
    'comment before a whole reference',
    'shadow.focusRing',
    'var(--cy-*) is not allowed here',
    '/* reuse */ var(--cy-shadow-card)',
  ],
  [
    'escaped function name in a font slot',
    'diagram.node.fontFamily',
    'expected var(--cy-*) without a fallback',
    String.raw`v\61r(--no-such-font)`,
  ],
  [
    'escaped reference with a fallback',
    'shadow.focusRing',
    'expected var(--cy-*) without a fallback',
    String.raw`v\61r(--cy-shadow-card, none)`,
  ],
  [
    'escaped self-reference',
    'diagram.node.fontFamily',
    'reference --cy-diagram-node-font must name another token',
    String.raw`v\61r(--cy-diagram-node-font)`,
  ],
  ['backslash in prose', 'note', stringSyntaxRule, String.raw`one\two`],
  ['standalone opening comment delimiter in prose', 'note', stringSyntaxRule, 'one /* two'],
  ['standalone closing comment delimiter in prose', 'note', stringSyntaxRule, 'one */ two'],
  [
    'comment delimiter in a nested array item',
    'typography.webFonts[0].styles[0]',
    stringSyntaxRule,
    'normal*/',
  ],
];

for (const [label, path, rule, value] of controls) {
  test(label, () => {
    const root = mkdtempSync(join(tmpdir(), 'cypher-theme-check-'));
    try {
      cpSync(themes, root, { recursive: true });
      const file = join(root, relative);
      const fixture = JSON.parse(original);
      const parts = path.replaceAll(/\[(\d+)\]/g, '.$1').split('.');
      const key = parts.pop();
      const parent = parts.reduce((node, part) => node[part], fixture);
      assert.notEqual(parent[key], value, `control did not change ${path}`);
      if (value === undefined) delete parent[key];
      else parent[key] = value;
      writeFileSync(file, JSON.stringify(fixture));
      const red = check(root);
      assert.equal(red.status, 1, red.stderr || red.stdout);
      const diagnostic = `${file}: ${path}: ${rule}`;
      assert.equal(red.stderr.trim(), diagnostic);
      console.log(`red (exit ${red.status}): ${relative}: ${path}: ${rule}`);
      writeFileSync(file, original);
      console.log(`restored (exit 0): ${green(root)}`);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
