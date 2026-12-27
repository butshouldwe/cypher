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
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'tsdown';
import './check-theme-tokens.property.test.mjs';
import { DENSITY_SCALED } from './lib/theme-token-map.mjs';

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

for (const [name, entry] of [
  ['ThemeSwitcher', 'src/components/ui/theme-switcher.tsx'],
  ['switchTheme', 'src/theme/switch.ts'],
  ['applySavedTheme', 'src/theme/saved.ts'],
]) {
  void test(`${name} runtime bundle excludes the full token registry`, () => {
    const cwd = join(import.meta.dirname, '..');
    return build({
      cwd,
      entry: [entry],
      config: false,
      tsconfig: 'tsconfig.lib.json',
      platform: 'browser',
      dts: false,
      clean: false,
      write: false,
    }).then((bundles) => {
      const modules = new Set();
      for (const { chunks } of bundles) {
        for (const chunk of chunks) {
          if (chunk.type !== 'chunk') continue;
          for (const id of chunk.moduleIds) modules.add(id);
        }
      }
      assert.ok(modules.has(join(cwd, entry)), `Missing entry: ${entry}`);
      assert.ok(
        !modules.has(join(cwd, 'src/tokens/tokens.gen.ts')),
        `${name} bundled tokens.gen.ts`,
      );
      assert.ok(modules.has(join(cwd, 'src/tokens/switch-data.gen.ts')));
    });
  });
}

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
    'raw HTML is not allowed',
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
  ...[
    ['after Fields', '<table><tr><td>mandatory</td></tr></table>'],
    ['in a footnote', '[^x]: <TaBlE class="contract"><tr><td>mandatory</td></tr></TaBlE>'],
    ['in a list', '- <table><tr><td>mandatory</td></tr></table>'],
    ['in a blockquote', '> A hidden row: <tr><td>mandatory</td></tr>'],
    [
      'later in an HTML block',
      '<div>\n<table\n  class="contract"><tr><td>mandatory</td></tr></table>\n</div>',
    ],
  ].map(([label, fixture]) => [
    `raw HTML table ${label}`,
    fixture,
    'raw HTML is not allowed',
    'outside',
  ]),
  ...[
    ...['xmp', 'plaintext', 'textarea', 'style', 'title'].map((tag) => [
      `${tag} wrapper`,
      `<${tag}>\n<table></table>\n</${tag}>`,
    ]),
    ['unterminated blockquote opener', '> <table'],
    ['unterminated blockquote closer', '> </th'],
    ['SVG CDATA', '<svg><![CDATA[<table></table>]]></svg>'],
    ['HTML comment', '<!-- <table> is an example -->'],
    ['inline HTML', 'Example with <span title="<table>">markup</span>.'],
  ].map(([label, fixture]) => [
    `closed schema rejects ${label}`,
    fixture,
    'raw HTML is not allowed',
    'outside',
  ]),
  [
    'closed schema rejects HTML inside the Fields table',
    '| `extra` | Optional | string | 0 | Meaning with <br>. |',
    'raw HTML is not allowed',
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

void test('raw HTML table notation is permitted when it is not markup', () => {
  const root = mkdtempSync(join(tmpdir(), 'cypher-theme-check-'));
  try {
    cpSync(themes, root, { recursive: true });
    writeFileSync(
      join(root, 'schema.md'),
      `${schema.trimEnd()}\n\nNotation: \`<table>\` and &lt;table&gt;.\n\n\`\`\`html\n<table></table>\n<!-- <table> is an example -->\n<span title="<table>">Example</span>\n\`\`\`\n`,
    );
    green(root);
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

// R2: compact must preserve a theme's reading floor, even on a flat scale.
for (const [annotation, compact, body, error] of [
  ['0.75rem', undefined, '1rem', 'required key is missing'],
  ['0.75rem', '0.75rem', '1rem', 'expected annotation < compact < body'],
  ['0.75rem', '1rem', '1rem', 'expected annotation < compact < body'],
  ['1rem', '0.9rem', '1rem', 'expected compact to match body'],
  ['0.75rem', '0.875em', '1rem', 'expected a positive size in rem or px'],
  ['1rem', '16px', '1rem'],
  ['0.75rem', '0.875rem', '1rem'],
]) {
  void test(`compact scale: ${annotation}, ${compact}, ${body}`, () => {
    withEmitterFixture(
      (_root, input) => {
        if (!error) {
          green(input);
          return;
        }
        const result = check(input);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        assert.ok(
          result.stderr.includes(`typography.scale.compact${compact ? '.size' : ''}: ${error}`),
          result.stderr,
        );
      },
      ({ typography: { scale } }) => {
        scale.annotation.size = annotation;
        scale.body.size = body;
        if (compact) scale.compact = { ...scale.body, size: compact };
        else delete scale.compact;
      },
    );
  });
}

void test('density-scaled zero needs a length unit even when used in a shadow', () => {
  withEmitterFixture(
    (_root, input) => {
      const result = check(input);
      assert.equal(result.status, 1, result.stderr || result.stdout);
      assert.match(result.stderr, /space\.stack: expected a non-negative length/);
    },
    (theme) => {
      theme.space.stack = '0';
      theme.shadow.focusRing = '0 0 var(--cy-stack) red';
    },
  );
});

for (const path of DENSITY_SCALED.keys()) {
  const allowsClamp = path === 'space.sectionBlock';
  const clamp = 'clamp(1rem, 7vw, 4em)';
  const accepted = ['0px', '1.5rem', '.25em', ...(allowsClamp ? [clamp] : [])];
  const rejected = [
    '0',
    '12',
    '-1px',
    '7vw',
    'calc(1px)',
    ...(allowsClamp
      ? [
          'clamp(0, 7vw, 88px)',
          'clamp(48px, 7, 88px)',
          'clamp(48px, 7vw, 0)',
          'clamp(48px, 7vw)',
          'clamp(48px, 7vw, 88px, 90px)',
          'clamp(-48px, 7vw, 88px)',
          'clamp(48px, -7vw, 88px)',
          'clamp(48px, 7vw, -88px)',
          'clamp(48px, 7px, 88px)',
          'clamp(48px, 7vw, 88px',
          'min(48px, 88px)',
        ]
      : [clamp]),
  ];
  for (const [values, status] of [
    [accepted, 0],
    [rejected, 1],
  ]) {
    for (const value of values) {
      void test(`density-scaled ${path} ${status ? 'rejects' : 'accepts'} ${value}`, () => {
        const segments = path.split('.');
        const key = segments.pop();
        withEmitterFixture(
          (_root, input) => {
            const result = check(input);
            assert.equal(result.status, status, result.stderr || result.stdout);
            if (status)
              assert.ok(
                result.stderr.includes(`: ${path}: expected a non-negative length`),
                result.stderr,
              );
          },
          (theme) => {
            let parent = theme;
            for (const segment of segments) parent = parent[segment];
            parent[key] = value;
          },
        );
      });
    }
  }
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
    [
      'src/tokens/themes.gen.css',
      'src/tokens/tailwind-theme.gen.css',
      'src/tokens/tokens.gen.ts',
      'src/tokens/switch-data.gen.ts',
    ],
  ],
]);
const scripts = fileURLToPath(new URL('./', import.meta.url));
const invalidOutput = /NaN|-?Infinity|undefined|\[object/;
// Reuse the build tool's locked YAML parser without a new dependency.
const { parse: parseYaml } = createRequire(import.meta.resolve('tsdown/package.json'))('yaml');

// Architect is in the auxiliary emitters' five-theme set. The schema link and
// directory-matching ID have no alternate accepted value within this fixture.
const parityCases = /** @type {const} */ ([
  ['all source themes pass emission'],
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
  [
    'optional control typography',
    (t) =>
      (t.typography.control = {
        family: 'var(--cy-font-body)',
        weight: '400',
        weightPressed: '700',
        tracking: '0',
        case: 'none',
      }),
  ],
  ['dashboard label with a mapping delimiter', (t) => (t.name = 'Signal: room')],
]);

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
  cpSync(checker, join(root, 'scripts', 'check-theme-tokens.mjs'));
  symlinkSync(join(scripts, '../node_modules'), join(root, 'node_modules'), 'junction');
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

function runEmitter(root, emitter) {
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
  return result;
}

// Use the printable BMP subset so YAML 1.1 loaders see the same stream.
const forbiddenYaml = /[^\t\n\r\u0020-\u007e\u00a0-\ud7ff\ue000-\ufffd]/u;

function checkEmitter(root, emitter, outputs) {
  const result = runEmitter(root, emitter);
  assert.equal(result.status, 0, `${emitter}: ${result.stderr || result.stdout}`);
  assert.doesNotMatch(result.stdout, invalidOutput, `${emitter}: stdout`);
  assert.doesNotMatch(result.stderr, invalidOutput, `${emitter}: stderr`);
  for (const file of outputs.flatMap((output) => outputFiles(root, output))) {
    const text = readOutput(root, file);
    assert.doesNotMatch(text, invalidOutput, file);
    if (file.endsWith('.yaml')) {
      assert.doesNotMatch(text, forbiddenYaml, file);
      const doc = parseYaml(text);
      if (file.startsWith('themes/dashboard/')) {
        const id = file.split('/').at(-1).slice(0, -5);
        const tokens = JSON.parse(readOutput(root, `themes/${id}/tokens.json`));
        const rgb = tokens.color.surface.canvas
          .slice(1)
          .match(/../g)
          .map((hex) => parseInt(hex, 16));
        const [r, g, b] = rgb;
        const mode = r * 0.299 + g * 0.587 + b * 0.114 < 128 ? 'dark' : 'light';
        assert.equal(doc.name, `cypher-${id}`, file);
        assert.equal(doc.label, `Cypher · ${tokens.name.replace(/^butshouldwe\s*/i, '')}`, file);
        assert.equal(doc.description, `${tokens.physics} — ${mode}.`, file);
      } else {
        const committed = parseYaml(readOutput(join(scripts, '..'), file));
        const { colors, ...metadata } = doc;
        const { colors: expectedColors, ...expected } = committed;
        assert.deepEqual(metadata, expected, file);
        assert.deepEqual(Object.keys(colors), Object.keys(expectedColors), file);
        for (const color of Object.values(colors)) assert.match(color, /^#[0-9a-f]{6}$/, file);
      }
    } else if (file.endsWith('.json')) JSON.parse(text);
  }
}

function readOutput(root, file) {
  const text = readFileSync(join(root, file), 'utf8');
  assert.ok(text.trim(), `${file}: empty generated output`);
  return text;
}

function withEmitterFixture(run, mutate, theme = 'architect') {
  const root = mkdtempSync(join(tmpdir(), 'cypher-theme-parity-'));
  try {
    const input = copyEmitterInputs(root);
    if (mutate) {
      const file = join(input, theme, 'tokens.json');
      const source = readFileSync(file, 'utf8');
      const before = JSON.parse(source);
      const fixture = structuredClone(before);
      mutate(fixture);
      assert.notDeepEqual(fixture, before, 'parity case must change the fixture');
      writeFileSync(file, JSON.stringify(fixture));
    }
    run(root, input);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

for (const [label, color] of [
  ['escaped function', String.raw`R\47 BA(233,231,222,.14)`],
  ['multiline arguments', 'rgba(233,\n231,222,.14)'],
  ['quoted CSS comment', 'rgba(233, /* " */ 231,222,.14)'],
]) {
  void test(`round-one control: canonical border from ${label}`, () => {
    withEmitterFixture(
      (root, input) => {
        green(input);
        checkEmitter(root, 'emit-dashboard-themes.mjs', ['themes/dashboard']);
        const doc = parseYaml(readOutput(root, 'themes/dashboard/architect.yaml'));
        assert.equal(doc.colorOverrides.border, 'rgba(233, 231, 222, 0.14)');
        assert.match(doc.customCSS, /border-color: rgba\(233, 231, 222, 0\.14\) !important/);
        checkEmitter(root, 'emit-editor-themes.mjs', ['themes/vscode', 'themes/webui']);
        assert.match(
          readOutput(root, 'themes/webui/architect.css'),
          /--border: rgba\(233, 231, 222, 0\.14\);/,
        );
        checkEmitter(root, 'emit-tokens.mjs', emitterOutputs.get('emit-tokens.mjs'));
        assert.match(
          readOutput(root, 'src/tokens/themes.gen.css'),
          /--cy-line: rgba\(233, 231, 222, 0\.14\);/,
        );
        assert.match(
          readOutput(root, 'src/tokens/tokens.gen.ts'),
          /"default": "rgba\(233, 231, 222, 0\.14\)"/,
        );
      },
      (t) => (t.color.line.default = color),
    );
  });
}

for (const [label, control] of [
  ['DEL', '\u007f'],
  ['NEL', '\u0085'],
]) {
  void test(`round-one control: dashboard YAML preserves ${label}`, () => {
    const value = `Signal${control}room`;
    withEmitterFixture(
      (root, input) => {
        green(input);
        checkEmitter(root, 'emit-dashboard-themes.mjs', ['themes/dashboard']);
        const text = readOutput(root, 'themes/dashboard/architect.yaml');
        assert.doesNotMatch(text, forbiddenYaml, label);
        const doc = parseYaml(text);
        assert.equal(doc.label, `Cypher · ${value}`);
        assert.equal(doc.description, `${value} — dark.`);
      },
      (t) => {
        t.name = value;
        t.physics = value;
      },
    );
  });
}

void test('YAML string scalar round-trips punctuation and Unicode controls', async () => {
  const { yamlString } = await import('./lib/theme-emitter-output.mjs');
  const samples = [
    '\u007f',
    '\u0080',
    '\u0085',
    '\u009f',
    '\u2028',
    '\u2029',
    '\ufeff',
    '"quote" \\ : #\t\n',
    '\ufffe\uffff😀',
  ];
  for (let code = 0; code <= 0x9f; code++) {
    if (code < 0x20 || code >= 0x7f) samples.push(String.fromCharCode(code));
  }
  for (const sample of samples) {
    const value = `before${sample}after`;
    const yaml = `text: ${yamlString(value)}\n`;
    assert.doesNotMatch(yaml, forbiddenYaml);
    assert.equal(parseYaml(yaml).text, value);
  }
});

void test('dashboard border triplet composites over the theme canvas', () => {
  withEmitterFixture(
    (root) => {
      const result = runEmitter(root, 'emit-dashboard-themes.mjs');
      assert.equal(result.status, 0, result.stderr);
      const doc = parseYaml(readOutput(root, 'themes/dashboard/architect.yaml'));
      assert.match(doc.customCSS, /--border: 0 0% 50% !important;/);
    },
    (t) => {
      t.color.surface.canvas = '#000000';
      t.color.line.default = 'rgba(255, 255, 255, 0.5)';
    },
  );
});

const fractionalGray = 'rgba(252.6, 252.6, 252.6, 0.5)';

for (const [label, theme, emitter, verify] of [
  [
    'dashboard',
    'architect',
    'emit-dashboard-themes.mjs',
    (root) => {
      const doc = parseYaml(readOutput(root, 'themes/dashboard/architect.yaml'));
      assert.equal(doc.customCSS.match(/--border: (.*?) !important;/)?.[1], '0 0% 48%');
    },
  ],
  [
    'Rich',
    'core',
    'emit-hermes-skins.mjs',
    (root) => {
      const { colors } = parseYaml(readOutput(root, 'themes/hermes/butshouldwe.yaml'));
      assert.equal(colors.ui_label, '#7e7e7e');
    },
  ],
  [
    'runtime CSS and TypeScript',
    'architect',
    'emit-tokens.mjs',
    (root) => {
      for (const file of ['themes.gen.css', 'tokens.gen.ts']) {
        assert.ok(readOutput(root, `src/tokens/${file}`).includes(fractionalGray), file);
      }
    },
  ],
]) {
  void test(`round-two control: ${label} preserves fractional channel precision`, () => {
    withEmitterFixture(
      (root, input) => {
        green(input);
        checkEmitter(root, emitter, emitterOutputs.get(emitter));
        verify(root);
      },
      (t) => {
        t.color.surface.canvas = '#000000';
        // The dashboard sample crosses an HSL rounding threshold even if
        // an implementation rounds to RGB bytes after the blend, not before.
        t.color.line.default =
          label === 'dashboard' ? 'rgba(247.3, 247.3, 247.3, 0.5)' : fractionalGray;
        t.color.line.strong = fractionalGray;
      },
      theme,
    );
  });
}

for (const [label, color, expected] of [
  ['near-black', 'rgba(0, 0, 0.000000000000001, 1)', '0 0% 0%'],
  ['near-white', 'rgba(255, 255, 254.99999999999997, 1)', '0 0% 100%'],
]) {
  void test(`finite dashboard border for ${label} near-neutral color`, () => {
    withEmitterFixture(
      (root) => {
        checkEmitter(root, 'emit-dashboard-themes.mjs', ['themes/dashboard']);
        const doc = parseYaml(readOutput(root, 'themes/dashboard/architect.yaml'));
        assert.equal(/--border: ([^;]+) !important;/.exec(doc.customCSS)?.[1], expected);
      },
      (t) => (t.color.line.default = color),
    );
  });
}

const acceptanceCases = /** @type {const} */ ([
  ['a shadow with percentage alpha', (t) => (t.shadow.card = '0 1px 2px rgba(1, 2, 3, 50%)')],
  ['prose mentioning rgba()', (t) => (t.note = 'Use rgba() for translucent borders.')],
]);

const colorError = 'expected valid CSS color positions';
for (const [label, value] of [
  ['math in alpha', '0 1px 2px rgba(1,2,3,clamp(0,charteuse,1))'],
  ['empty math in alpha', '0 1px 2px rgba(1,2,3,clamp())'],
  ['a dimension channel', '0 1px 2px rgba(1px,2,3,.5)'],
  ['zero mix weight', '0 1px 2px color-mix(in srgb,red 0%,blue 0%)'],
  ['a vendor color', '0 1px 2px -webkit-focus-ring-color'],
  ['an escaped unit', String.raw`0 1px 2\70x red`],
  ['an escaped color', String.raw`0 1px 2px r\65 d`],
  ['uppercase', '0 1px 2px RED'],
  ['a comment', '0 1px /* comment */ 2px red'],
  ['leading color', 'red 0 1px 2px'],
  ['implicit color', '0 1px 2px'],
  ['a second length axis as direction', '0 1px 2deg blue'],
  ['negative blur', '0 1px -2px blue'],
  ['non-srgb mixing', '0 1px 2px color-mix(in oklab, red, blue)'],
  ['a mix weight over 100%', '0 1px 2px color-mix(in srgb, red 101%, blue)'],
  ['a negative mix weight', '0 1px 2px color-mix(in srgb, red -1%, blue)'],
]) {
  void test(`closed composite rejects ${label}`, () => {
    withEmitterFixture(
      (_root, input) => {
        const result = check(input);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        assert.match(result.stderr, /shadow\.card:/);
      },
      (theme) => (theme.shadow.card = value),
    );
  });
}

void test('closed composite accepts 70 explicit shadow layers', () => {
  withEmitterFixture(
    (_root, input) => {
      const result = check(input);
      assert.equal(result.status, 0, result.stderr || result.stdout);
    },
    (theme) => (theme.shadow.card = Array(70).fill('0 0 1px red').join(', ')),
  );
});

void test('closed composite accepts nested mixes without a call-stack limit', () => {
  withEmitterFixture(
    (_root, input) => {
      const result = check(input);
      assert.equal(result.status, 0, result.stderr || result.stdout);
    },
    (theme) => {
      const depth = 10_000;
      theme.shadow.card = `0 0 ${'color-mix(in srgb, red 0%, '.repeat(depth)}blue${')'.repeat(depth)}`;
      theme.texture.image = 'none';
    },
  );
});

for (const [label, value] of [
  ['same-axis direction', 'linear-gradient(to top bottom, red, blue)'],
  ['same-axis position', 'radial-gradient(at left right, red, blue)'],
  ['percentage circle radius', 'radial-gradient(circle 30%, red, blue)'],
  ['one ellipse radius', 'radial-gradient(ellipse 20px, red, blue)'],
  ['trailing hint', 'linear-gradient(red, blue, 25%)'],
  ['adjacent hints', 'linear-gradient(red, 25%, 30%, blue)'],
  ['a single stop', 'linear-gradient(red)'],
  ['a third stop length', 'linear-gradient(red 5% 10% 20%, blue)'],
]) {
  void test(`closed composite rejects ${label}`, () => {
    withEmitterFixture(
      (_root, input) => {
        const result = check(input);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        assert.match(result.stderr, /texture\.image: expected valid CSS color positions/);
      },
      (theme) => (theme.texture.image = value),
    );
  });
}

void test('closed composite applies the same spelling rules after reference substitution', () => {
  withEmitterFixture(
    (_root, input) => {
      const result = check(input);
      assert.equal(result.status, 1, result.stderr || result.stdout);
      assert.match(result.stderr, /texture\.image: expected valid CSS color positions/);
    },
    (theme) => {
      theme.space.stack = String.raw`2\70x`;
      theme.texture.image = 'linear-gradient(red var(--cy-stack), blue)';
    },
  );
});

void test('closed composite rejects a cycle in same-theme references', () => {
  withEmitterFixture(
    (_root, input) => {
      const result = check(input);
      assert.equal(result.status, 1, result.stderr || result.stdout);
      for (const path of ['shadow.focusRing', 'texture.image']) {
        assert.ok(result.stderr.includes(`${path}: ${colorError}`), result.stderr);
      }
    },
    (theme) => {
      theme.shadow.focusRing = 'var(--cy-texture-image), 0 0 red';
      theme.texture.image = 'linear-gradient(var(--cy-focus-ring), blue)';
    },
  );
});

for (const [path, value] of [
  ...['card', 'cardHover', 'rest', 'raised', 'overlay', 'popover', 'toast', 'focusRing'].map(
    (key) => [`shadow.${key}`, '0 1px 2px charteuse'],
  ),
  ['texture.image', 'linear-gradient(#123456, charteuse)'],
  ['texture.image', 'linear-gradient(#123456, "red")'],
  ['texture.image', 'radial-gradient(circle at center, rgba(1, 2, 3, nope), red)'],
  ['shadow.focusRing', '0 0 0 1px color-mix(in srgb, var(--cy-ink), charteuse)'],
  ['shadow.card', '0 1px 2px red, inset 0 0 2px "blue"'],
  ['texture.image', 'linear-gradient(red, 30%, charteuse 50% 70%, blue)'],
  ['texture.image', 'linear-gradient(to right, red, color-mix(in srgb, blue, "red"))'],
  ['texture.image', 'linear-gradient(var(--cy-stack), transparent)'],
]) {
  void test(`composite rejects ${path}: ${value}`, () => {
    const [group, key] = path.split('.');
    withEmitterFixture(
      (_root, input) => {
        const result = check(input);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        assert.equal(result.stderr.trim(), `${join(input, relative)}: ${path}: ${colorError}`);
      },
      (theme) => (theme[group][key] = value),
    );
  });
}

void test('composite accepts supported colors, gradient stops and shadow layers without reading prose', () => {
  withEmitterFixture(
    (_root, input) => green(input),
    (theme) => {
      theme.shadow.card = 'inset 0 0 1px rebeccapurple, 0 0 2px currentcolor';
      theme.shadow.raised = '0 0 2px rgba(1, 2, 3, .5), 0 0 3px red';
      theme.shadow.overlay = '0 0 2px rgba(1, 2, 3, 50%)';
      theme.shadow.popover = '0 1px 2px #123456';
      theme.shadow.rest = 'none';
      theme.shadow.toast = '1em -.1rem 2px -1px red';
      theme.texture.image =
        'linear-gradient(to right bottom, #123456, 40%, red 50% 70%, transparent), radial-gradient(circle 5px at center, color-mix(in srgb, var(--cy-ink) 30%, currentcolor), blue), repeating-radial-gradient(ellipse 2em 60% at top left, red 0 2px, blue 3px 5px)';
      theme.note = theme.physics = theme.name = 'charteuse and "red" are prose here';
    },
  );
});

for (const [group, key, fn, value] of [
  ['shadow', 'card', 'rgb', '0 1px 2px rgb(1 2 3 / 0.5)'],
  ['shadow', 'card', 'hsl', '0 1px 2px hsl(10 20% 30%)'],
  ['texture', 'image', 'hsl', 'linear-gradient(#123456, hsl(10 20% 30%))'],
  ['shadow', 'raised', 'rgb', 'rgb(1, 2, 3) 0 0 2px'],
  ['shadow', 'raised', 'hsl', 'hsl(120deg 20% 30% / 50%) 0 0 3px'],
  ['shadow', 'overlay', 'hsla', '0 0 2px hsla(0, 20%, 30%, .5)'],
  ['shadow', 'card', 'rgb', '0 1px 2px rgb(1, 2)'],
  ['shadow', 'card', 'hsl', '0 1px 2px hsl(0, 20, 30)'],
  ['shadow', 'card', 'hsla', '0 1px 2px hsla(0, 20%, 30%, oops)'],
  ['shadow', 'card', 'oklch', '0 1px 2px oklch(0.5 0.1 125)'],
]) {
  void test(`composite keeps ${value} out of the contract`, () => {
    withEmitterFixture(
      (_root, input) => {
        const result = check(input);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        assert.equal(
          result.stderr.trim(),
          `${join(input, relative)}: ${group}.${key}: CSS function ${fn}() is not allowed`,
        );
      },
      (theme) => (theme[group][key] = value),
    );
  });
}

void test('composite accepts references to channel lists, positions and shadow layers', () => {
  withEmitterFixture(
    (_root, input) => green(input),
    (theme) => {
      theme.shadow.focusRing = 'var(--cy-shadow-card), 0 0 1px rgba(var(--cy-shadow-color), .5)';
      theme.shadow.color = '10%, 20%, 30%';
      theme.texture.image = 'linear-gradient(var(--cy-ink) var(--cy-stack), transparent)';
    },
  );
});

void test('composite rejects invalid comma-separated RGB channels in shadow.color', () => {
  withEmitterFixture(
    (_root, input) => {
      const result = check(input);
      assert.equal(result.status, 1, result.stderr || result.stdout);
      assert.match(result.stderr, /shadow\.color: expected comma-separated RGB channels/);
    },
    (theme) => (theme.shadow.color = '28, charteuse, 21'),
  );
});

void test('composite validation stops each existing export before any output changes', () => {
  withEmitterFixture(
    (root) => {
      const snapshot = () =>
        readdirSync(root, { recursive: true, withFileTypes: true })
          .map((entry) => [join(entry.parentPath, entry.name), entry.isFile()])
          .toSorted(([a], [b]) => a.localeCompare(b))
          .map(([file, isFile]) => [file, isFile ? readFileSync(file) : null]);
      const before = snapshot();
      for (const [emitter] of emitterOutputs) {
        const result = runEmitter(root, emitter);
        assert.equal(result.status, 1, `${emitter}: ${result.stderr || result.stdout}`);
        assert.match(result.stderr, /shadow\.card: expected valid CSS color positions/);
        assert.equal(result.stdout, '');
        assert.deepEqual(snapshot(), before, emitter);
      }
    },
    (theme) => (theme.shadow.card = '0 1px 2px charteuse'),
  );
});

for (const [label, mutate] of acceptanceCases) {
  void test(`all six emitters accept ${label}`, () => {
    withEmitterFixture((root, input) => {
      green(input);
      const statuses = Array.from(
        emitterOutputs.keys(),
        (emitter) => runEmitter(root, emitter).status,
      );
      assert.deepEqual(statuses, Array(emitterOutputs.size).fill(0));
    }, mutate);
  });
}

void test('VS Code whitespace preserves alpha as hex', () => {
  withEmitterFixture(
    (root) => {
      checkEmitter(root, 'emit-editor-themes.mjs', ['themes/vscode', 'themes/webui']);
      const file = 'themes/vscode/architect.json';
      const doc = JSON.parse(readOutput(root, file));
      assert.equal(doc.colors['editorWhitespace.foreground'], '#1c1a150b', file);
    },
    (t) => {
      // Exercise standalone color parsing without also making it a gradient stop.
      t.texture.image = 'none';
      t.color.line.grid = 'RGBA(28, /* ink */ 26, 21, 4.5e-2)';
    },
  );
});

void test('dashboard YAML description round-trips quoted physics', () => {
  withEmitterFixture(
    (root) => {
      const result = runEmitter(root, 'emit-dashboard-themes.mjs');
      assert.equal(result.status, 0, result.stderr);
      const doc = parseYaml(readOutput(root, 'themes/dashboard/architect.yaml'));
      assert.equal(doc.description, 'Signal "room" — dark.');
    },
    (t) => (t.physics = 'Signal "room"'),
  );
});

for (const [theme, file, canvas, expected] of [
  ['core', 'butshouldwe', '#ffffff', '#a1a3a5'],
  ['teaching', 'teaching', '#000000', '#080a0c'],
]) {
  void test(`checker/emitter parity: ${theme} Rich colors composite over the theme canvas`, () => {
    withEmitterFixture(
      (root, input) => {
        green(input);
        checkEmitter(root, 'emit-hermes-skins.mjs', ['themes/hermes']);
        const { colors } = parseYaml(readOutput(root, `themes/hermes/${file}.yaml`));
        for (const [role, value] of Object.entries(colors)) {
          assert.match(value, /^#[0-9a-f]{6}$/, role);
        }
        for (const role of ['banner_dim', 'ui_label', 'status_bar_dim', 'session_label']) {
          assert.equal(colors[role], expected, role);
        }
        for (const [emitter, outputs] of emitterOutputs) {
          if (emitter !== 'emit-hermes-skins.mjs') checkEmitter(root, emitter, outputs);
        }
      },
      (t) => {
        t.color.surface.canvas = canvas;
        t.color.line.strong = 'rgba(21, 24, 30, 0.4)';
      },
      theme,
    );
  });
}

for (const [emitter] of emitterOutputs) {
  void test(`${emitter} fails before emission on an unparseable color`, () => {
    withEmitterFixture(
      (root) => {
        const result = runEmitter(root, emitter);
        assert.equal(result.status, 1, result.stdout || result.stderr);
        assert.match(result.stderr, /color\.ink\.default/);
        assert.equal(result.stdout, '');
      },
      (t) => (t.color.ink.default = '#no-color'),
    );
  });
}

for (const marker of ['NaN', 'Infinity', '-Infinity', 'undefined', '[object']) {
  void test(`rejects generated output containing ${marker}`, () => {
    withEmitterFixture(
      (root) => {
        const result = runEmitter(root, 'emit-dashboard-themes.mjs');
        assert.equal(result.status, 1, result.stdout || result.stderr);
        assert.match(result.stderr, /architect\.yaml:.*invalid generated output/);
        assert.equal(existsSync(join(root, 'themes/dashboard/architect.yaml')), false);
      },
      (t) => (t.physics = marker),
    );
  });
}

for (const [label, mutate] of parityCases) {
  void test(`checker/emitter parity: ${label}`, () => {
    withEmitterFixture((root, input) => {
      green(input);
      for (const [emitter, outputs] of emitterOutputs) checkEmitter(root, emitter, outputs);
    }, mutate);
  });
}

void test('emit-tokens sets or resets control typography in every theme scope', () => {
  withEmitterFixture(
    (root, input) => {
      green(input);
      const result = runEmitter(root, 'emit-tokens.mjs');
      assert.equal(result.status, 0, result.stderr || result.stdout);
      const css = readOutput(root, 'src/tokens/themes.gen.css');
      const block = (id) =>
        new RegExp(`^\\[data-theme='${id}'\\] \\{\\n([^}]+)\\n\\}`, 'm').exec(css)?.[1] ?? '';
      assert.match(block('architect'), /--cy-control-font: var\(--cy-font-body\);/);
      assert.match(block('architect'), /--cy-control-case: none;/);
      for (const property of ['weight', 'weight-pressed', 'tracking']) {
        assert.match(block('architect'), new RegExp(`--cy-control-${property}: initial;`));
      }
      for (const property of ['font', 'weight', 'weight-pressed', 'tracking', 'case']) {
        assert.match(block('core'), new RegExp(`--cy-control-${property}: initial;`));
      }
      assert.doesNotMatch(readOutput(root, 'src/tokens/tailwind-theme.gen.css'), /--cy-control-/);
    },
    (t) => (t.typography.control = { family: 'var(--cy-font-body)', case: 'none' }),
  );
});

for (const [key, value, message] of [
  ['case', 'upper', 'expected none, uppercase, lowercase, or capitalize'],
  ['weight', '1001', 'expected a font weight from 1 to 1000, normal, or bold'],
  ['weightPressed', 'heavy', 'expected a font weight from 1 to 1000, normal, or bold'],
  ['tracking', 'wide', 'expected normal, zero, or a length in px, rem, or em'],
  ['tracking', '3 em', 'expected normal, zero, or a length in px, rem, or em'],
  ['family', '42', 'expected a font family list or a font token reference'],
  ['family', 'serif,', 'expected a font family list or a font token reference'],
  ['family', 'var(--cy-surface-canvas)', 'expected a font family list or a font token reference'],
  ['size', '12px', 'unknown key'],
]) {
  void test(`control typography rejects ${key}: ${value}`, () => {
    withEmitterFixture(
      (_root, input) => {
        const result = check(input);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        assert.equal(
          result.stderr,
          `${join(input, relative)}: typography.control.${key}: ${message}\n`,
        );
      },
      (t) => (t.typography.control = { [key]: value }),
    );
  });
}

for (const tracking of ['normal', '-0.05em']) {
  void test(`control typography accepts a font stack with tracking: ${tracking}`, () => {
    withEmitterFixture(
      (_root, input) => green(input),
      (t) =>
        (t.typography.control = { family: 'Red Hat Mono, "Courier New", monospace', tracking }),
    );
  });
}
