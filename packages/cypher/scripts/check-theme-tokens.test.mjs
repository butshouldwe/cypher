import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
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
const outsidePipeRule = '`|` outside the Fields table; write it inside inline code';
const outsideTableRule = 'table row outside the Fields table';

const schemaControls = [
  ['one-pipe final row', '`mandatory` | Required', 'invalid or repeated contract row', 'end'],
  ['surplus Fields table cell', `${optionalRow} Surplus |`, 'invalid or repeated contract row'],
  ['piped paragraph in Fields', '`mandatory` | Required', outsidePipeRule, 'paragraph'],
  ['unquoted key in the Fields table', requiredRow, 'invalid or repeated contract row'],
  ...[' ', '   '].map((indent) => [
    `indented row (${JSON.stringify(indent)}) in the Fields table`,
    `${indent}${optionalRow}`,
    'invalid or repeated contract row',
  ]),
  ...['    ', '\t'].map((indent) => [
    `indented code row (${JSON.stringify(indent)}) outside the Fields table`,
    `${indent}${optionalRow}`,
    outsidePipeRule,
  ]),
  ['optional row outside the Fields table', optionalRow, outsidePipeRule, 'outside'],
  [
    'contract row in a footnote definition',
    '[^x]: | `mandatory` | Required | string | 24 | Required field. |',
    outsidePipeRule,
    'outside',
  ],
  [
    'second table in a referenced footnote',
    `[^x]: | Key path | Presence | Type | Observed | Meaning |
    | --- | --- | --- | --- | --- |
    | \`mandatory\` | Required | string | 24 | Required field. |

See the contract note.[^x]`,
    outsideTableRule,
    'outside',
  ],
  [
    'schema pipes: setext heading in a footnote',
    `[^x]: ${optionalRow}\n    ---`,
    outsidePipeRule,
    'outside',
  ],
  ['schema pipes: ATX heading', `### ${optionalRow}`, outsidePipeRule, 'paragraph'],
  ['schema pipes: top-level setext heading', `${optionalRow}\n---`, outsidePipeRule, 'outside'],
  [
    'schema pipes: link-reference title',
    `[note]: /note "${optionalRow}"`,
    outsidePipeRule,
    'outside',
  ],
  [
    'schema pipes: inline HTML attributes are rejected by design',
    '### <span title="a|b">Notation</span>',
    outsidePipeRule,
    'paragraph',
  ],
  [
    'schema pipes: fenced code is not inline code',
    '```text\na|b\n```',
    outsidePipeRule,
    'outside',
    1,
  ],
  ['single-column table after Fields', 'Key path\n:---:\n`mandatory`', outsideTableRule, 'outside'],
  [
    'single-column table with an inline-code pipe in its header',
    '`a\\|b`\n:---:\n`mandatory`',
    outsideTableRule,
    'outside',
  ],
  [
    'single-column table inside a footnote',
    '[^x]: Key path\n    :---:\n    `mandatory`\n\nSee the contract note.[^x]',
    outsideTableRule,
    'outside',
  ],
  [
    'single-column table inside a list item',
    '- Key path\n  :---:\n  `mandatory`',
    outsideTableRule,
    'outside',
  ],
];

for (const [label, fixture, rule, outside, rowIndex = 0] of schemaControls) {
  void test(label, () => {
    const root = mkdtempSync(join(tmpdir(), 'cypher-theme-check-'));
    try {
      cpSync(themes, root, { recursive: true });
      const file = join(root, 'schema.md');
      assert.ok(schema.includes(firstField));
      const mutant = outside
        ? `${schema.trimEnd()}${outside === 'end' ? '\n' : outside === 'outside' ? '\n\n## After Fields\n\n' : '\n\n'}${fixture}\n`
        : schema.replace(firstField, `${fixture}\n${firstField}`);
      const row = fixture.split('\n')[rowIndex];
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

void test('schema pipes: inline code in prose is accepted', () => {
  const root = mkdtempSync(join(tmpdir(), 'cypher-theme-check-'));
  try {
    cpSync(themes, root, { recursive: true });
    const file = join(root, 'schema.md');
    writeFileSync(file, `${schema.trimEnd()}\n\nNotation: \`a|b\` and \`c|d\`.\n`);
    console.log(`inline code (exit 0): ${green(root)}`);
    writeFileSync(file, schema);
    console.log(`restored (exit 0): ${green(root)}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

void test('schema pipes: source offsets and line numbers survive BOM and line ending variations', () => {
  const root = mkdtempSync(join(tmpdir(), 'cypher-theme-check-'));
  try {
    cpSync(themes, root, { recursive: true });
    const file = join(root, 'schema.md');
    for (const [label, eol] of [
      ['LF', '\n'],
      ['CRLF', '\r\n'],
      ['CR', '\r'],
    ]) {
      for (const bom of ['', '\uFEFF']) {
        const prefix = `${bom}> Notation: \`\`😀${eol}`;
        const continuation = '> a|b``';
        const suffix = `${eol}${eol}${schema.replaceAll('\n', eol)}`;
        writeFileSync(file, `${prefix}${continuation}${suffix}`);
        green(root);
        const illegal = `${continuation} \\|`;
        writeFileSync(file, `${prefix}${illegal}${suffix}`);
        const red = check(root);
        const variant = `${label}, ${bom ? 'with' : 'without'} BOM`;
        assert.equal(red.status, 1, `${variant}: ${red.stderr || red.stdout}`);
        assert.equal(red.stderr.trim(), `${file}:2: ${outsidePipeRule}: ${illegal}`, variant);
        writeFileSync(file, `${prefix}${continuation}${suffix}`);
        console.log(`${variant}: red (exit ${red.status}), restored (exit 0): ${green(root)}`);
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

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
  ['one chart series color', 'chart.series', 'expected exactly 5 entries', ['#123456']],
  [
    'six chart series colors',
    'chart.series',
    'expected exactly 5 entries',
    Array(6).fill('#123456'),
  ],
  [
    'rgba in the canvas color',
    'color.surface.canvas',
    'expected lowercase #rrggbb',
    'rgba(21, 24, 30, 1)',
  ],
  ['three-digit hex', 'color.surface.canvas', 'expected lowercase #rrggbb', '#abc'],
  ['four-digit hex', 'color.surface.canvas', 'expected lowercase #rrggbb', '#abcd'],
  ['eight-digit hex', 'color.surface.canvas', 'expected lowercase #rrggbb', '#12345678'],
  ['uppercase hex', 'color.surface.canvas', 'expected lowercase #rrggbb', '#ABCDEF'],
  ['no web fonts', 'typography.webFonts', 'expected 1 or 2 entries', []],
  [
    'three web fonts',
    'typography.webFonts',
    'expected 1 or 2 entries',
    Array(3).fill({ family: 'Literata', styles: ['normal'] }),
  ],
  ['no web font styles', 'typography.webFonts[0].styles', 'expected 1 or 2 entries', []],
  [
    'three web font styles',
    'typography.webFonts[0].styles',
    'expected 1 or 2 entries',
    ['normal', 'italic', 'normal'],
  ],
  [
    'uppercase hex embedded in a CSS string',
    'shadow.card',
    'expected lowercase #rrggbb',
    '0 1px 2px #ABCDEF',
  ],
  [
    'hex with trailing CSS trivia is not a literal hex value',
    'color.surface.canvas',
    'expected lowercase #rrggbb',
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

const outputDirectories = new Map([
  ['themes/dashboard', 5],
  ['themes/vscode', 5],
  ['themes/webui', 5],
  ['themes/favicons', count],
  ['themes/hermes', 5],
]);
const emitterOutputs = new Map([
  ['emit-dashboard-themes.mjs', ['themes/dashboard']],
  ['emit-design-md.mjs', ['DESIGN.md']],
  ['emit-editor-themes.mjs', ['themes/vscode', 'themes/webui']],
  ['emit-favicons.mjs', ['themes/favicons']],
  ['emit-hermes-skins.mjs', ['themes/hermes']],
  [
    'emit-tokens.mjs',
    ['src/tokens/themes.gen.css', 'src/tokens/tailwind-theme.gen.css', 'src/tokens/tokens.gen.ts'],
  ],
]);
const scripts = fileURLToPath(new URL('./', import.meta.url));
const invalidOutput = /NaN|undefined|\[object/;
// Known main bug (dashboard border NaN): the dashboard renderer passes rgba() borders to a hex-only converter.
const dashboardPin = ['architect', 'cypher', 'hermes'].map(
  (id) => `themes/dashboard/${id}.yaml:98:    --border: 0 NaN% NaN% !important;`,
);

// Architect is in the auxiliary emitters' five-theme set. The schema link and
// directory-matching ID have no alternate accepted value within this fixture.
const parityCases = [
  ['unchanged corpus'],
  ['hex canvas', (t) => (t.color.surface.canvas = '#151921')],
  ['rgba interaction color', (t) => (t.interaction.stateHover = 'rgba(233,231,222,0.06)')],
  ['color alias', (t) => (t.chart.track = 'var(--cy-line-grid)')],
  ['hex in a reference-capable slot', (t) => (t.chart.track = '#123456')],
  ['font family alias', (t) => (t.diagram.node.fontFamily = 'var(--cy-font-body)')],
  ['CSS length', (t) => (t.space.stack = '18px')],
  ['embedded alias', (t) => (t.shadow.focusRing = '0 0 0 2px var(--cy-ink)')],
  ['embedded rgba', (t) => (t.shadow.card = '0 1px 2px rgba(6,10,18,0.5)')],
  ['embedded lowercase hex', (t) => (t.shadow.card = '0 1px 2px #123456')],
  ['numeric spring setting', (t) => (t.motion.springPop.stiffness = 210)],
  [
    'prose with non-CSS hex spellings',
    (t) => (t.note = 'Reference swatches #ABCDEF and #12345678.'),
  ],
  ['five-color chart array', (t) => (t.chart.series[0] = '#86a8fe')],
  [
    'one font object with one style',
    (t) => {
      t.typography.webFonts = [{ family: 'Literata', styles: ['normal'] }];
    },
  ],
  ['two fonts with a one-style entry', (t) => (t.typography.webFonts[0].styles = ['normal'])],
  ['optional tier', (t) => (t.tier = 'experimental')],
];

function copyEmitterInputs(root) {
  mkdirSync(join(root, 'src/tokens'), { recursive: true });
  cpSync(join(scripts, 'lib'), join(root, 'scripts/lib'), { recursive: true });
  for (const [emitter] of emitterOutputs)
    cpSync(join(scripts, emitter), join(root, 'scripts', emitter));
  const input = join(root, 'themes');
  mkdirSync(input);
  for (const dir of readdirSync(themes, { withFileTypes: true })) {
    const source = join(themes, dir.name, 'tokens.json');
    if (!dir.isDirectory() || !existsSync(source)) continue;
    mkdirSync(join(input, dir.name));
    cpSync(source, join(input, dir.name, 'tokens.json'));
  }
  cpSync(join(themes, 'schema.md'), join(input, 'schema.md'));
  return input;
}

function outputFiles(root, output) {
  const expected = outputDirectories.get(output);
  if (expected === undefined) return [output];
  const files = readdirSync(join(root, output)).sort();
  // The Hermes skin output directory also holds the Hermes source theme.
  const generated =
    output === 'themes/hermes' ? files.filter((name) => name !== 'tokens.json') : files;
  assert.equal(generated.length, expected, `${output}: generated file count`);
  return generated.map((file) => `${output}/${file}`);
}

function malformedLines(root, output) {
  const matches = [];
  for (const file of outputFiles(root, output)) {
    const text = readFileSync(join(root, file), 'utf8');
    assert.ok(text.trim(), `${file}: empty generated output`);
    for (const [index, line] of text.split('\n').entries()) {
      if (invalidOutput.test(line)) matches.push(`${file}:${index + 1}:${line}`);
    }
  }
  return matches;
}

function checkEmitter(root, emitter, outputs) {
  const env = { ...process.env };
  delete env.DISPLAY;
  delete env.WAYLAND_DISPLAY;
  const result = spawnSync(process.execPath, [join(root, 'scripts', emitter)], {
    cwd: root,
    encoding: 'utf8',
    env,
    timeout: 10_000,
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `${emitter}: ${result.stderr || result.stdout}`);
  assert.doesNotMatch(result.stdout, invalidOutput, `${emitter}: stdout`);
  assert.doesNotMatch(result.stderr, invalidOutput, `${emitter}: stderr`);
  assert.deepEqual(
    outputs.flatMap((output) => malformedLines(root, output)),
    emitter === 'emit-dashboard-themes.mjs' ? dashboardPin : [],
    `${emitter}: generated output markers differ from the known dashboard-border baseline`,
  );
}

for (const [label, mutate] of parityCases) {
  test(`checker/emitter parity: ${label}`, () => {
    const root = mkdtempSync(join(tmpdir(), 'cypher-theme-parity-'));
    try {
      const input = copyEmitterInputs(root);
      if (mutate) {
        const fixture = JSON.parse(original);
        mutate(fixture);
        assert.notDeepEqual(fixture, JSON.parse(original), 'parity case must change the fixture');
        writeFileSync(join(input, relative), JSON.stringify(fixture));
      }
      green(input);
      for (const [emitter, outputs] of emitterOutputs) checkEmitter(root, emitter, outputs);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
