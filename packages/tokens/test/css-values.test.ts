import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { contractTypes } from '../plugins/shared.ts';
import { buildTokens } from '../scripts/check-generated.mjs';
import { convertTheme } from '../scripts/convert-legacy.mjs';

const srcDir = new URL('../src/', import.meta.url);
const outDir = new URL('../dist/', import.meta.url);
let scratch: URL;

beforeAll(async () => {
  scratch = pathToFileURL(`${await mkdtemp(join(tmpdir(), 'cypher-css-values-'))}/`);
  await mkdir(new URL('themes/', scratch));
});
afterAll(() => rm(scratch, { recursive: true, force: true }));

type Node = Record<string, any>;

const coreSource = async (): Promise<Node> =>
  JSON.parse(await readFile(new URL('themes/core.tokens.json', srcDir), 'utf8'));

async function build(core: Node): Promise<{ legacy: Node; resolved: Node }> {
  await writeFile(new URL('themes/core.tokens.json', scratch), JSON.stringify(core));
  const resolver = JSON.parse(await readFile(new URL('cypher.resolver.json', srcDir), 'utf8'));
  const theme = resolver.modifiers.theme;
  theme.contexts = { core: theme.contexts.core };
  theme.$extensions['com.butshouldwe.cypher'].modes = { core: ['default'] };
  const files = await buildTokens(
    { filename: new URL('cypher.resolver.json', scratch), src: resolver },
    outDir,
  );
  const output = (name: string): Node =>
    JSON.parse(String(files.find(({ url }) => url.href.endsWith(name))!.contents));
  return { legacy: output('/themes/core/tokens.json'), resolved: output('/core.default.json') };
}

const pathsOfType = (node: Node, types: string[], path = ''): string[] =>
  '$value' in node
    ? types.includes(node.$type)
      ? [path]
      : []
    : Object.entries(node)
        .filter(([key]) => !key.startsWith('$'))
        .flatMap(([key, child]) => pathsOfType(child, types, path ? `${path}.${key}` : key));

test('every number and fontWeight token is a JSON number in the resolved file', async () => {
  const core = await coreSource();
  const paths = pathsOfType(core, ['number', 'fontWeight']);
  const { resolved } = await build(core);
  expect(paths.length).toBeGreaterThan(0);
  expect(paths.filter((path) => typeof resolved[path] !== 'number')).toEqual([]);
}, 30_000);

test('a translucent color with no CSS text is written as rgba() in the theme file', async () => {
  const core = await coreSource();
  core.interaction.stateHover = {
    $type: 'color',
    $value: { colorSpace: 'srgb', components: [1, 0, 0.2], alpha: 0.5 },
  };
  const { legacy, resolved } = await build(core);
  expect(legacy.interaction.stateHover).toBe('rgba(255, 0, 51, 0.5)');
  expect(resolved['interaction.stateHover']).toBe('#ff003380');
}, 30_000);

const at = (node: Node, path: string): any =>
  path.split('.').reduce((child, key) => child[key], node);
const kept = (css: string) => ({ $extensions: { 'com.butshouldwe.cypher': { css } } });

async function roundTrip(path: string, text: string) {
  const legacy = JSON.parse(
    await readFile(new URL('../../cypher/themes/core/tokens.json', import.meta.url), 'utf8'),
  );
  const split = path.lastIndexOf('.');
  at(legacy, path.slice(0, split))[path.slice(split + 1)] = text;
  const source = convertTheme('core', JSON.stringify(legacy), contractTypes()).theme;
  const built = await build(source);
  return {
    token: at(source, path),
    written: at(built.legacy, path),
    resolved: built.resolved[path],
  };
}

const ink = '#1c1a15';
const quotedName = String.raw`'D\'Angelo Sans', serif`;

test.each([
  [
    'diagram.node.borderColor',
    'var( --cy-ink )',
    { $value: '{color.ink.default}' },
    'var(--cy-ink)',
    ink,
  ],
  [
    'shadow.focusRing',
    '0 0 0 2px VAR(--cy-ink)',
    { $value: `0 0 0 2px ${ink}`, ...kept('0 0 0 2px VAR(--cy-ink)') },
    undefined,
    `0 0 0 2px ${ink}`,
  ],
  [
    'shadow.focusRing',
    '0 0 0 2px var(/* c */--cy-ink)',
    { $value: `0 0 0 2px ${ink}`, ...kept('0 0 0 2px var(/* c */--cy-ink)') },
    undefined,
    `0 0 0 2px ${ink}`,
  ],
  [
    'shadow.focusRing',
    '0 0 0 2px "var(--cy-ink)"',
    { $value: '0 0 0 2px "var(--cy-ink)"', ...kept('0 0 0 2px "var(--cy-ink)"') },
    undefined,
    '0 0 0 2px "var(--cy-ink)"',
  ],
  [
    'typography.families.display',
    "'Acme, Inc.', serif",
    { $type: 'fontFamily', $value: ['Acme, Inc.', 'serif'] },
    undefined,
    "'Acme, Inc.', serif",
  ],
  [
    'typography.families.display',
    quotedName,
    { $type: 'fontFamily', $value: ["D'Angelo Sans", 'serif'] },
    undefined,
    quotedName,
  ],
  [
    'typography.scale.body.leading',
    '1e2',
    { $type: 'number', $value: 100, ...kept('1e2') },
    undefined,
    100,
  ],
  [
    'typography.scale.body.leading',
    '+1',
    { $type: 'number', $value: 1, ...kept('+1') },
    undefined,
    1,
  ],
  [
    'typography.scale.body.leading',
    '-0',
    { $type: 'number', $value: 0, ...kept('-0') },
    undefined,
    0,
  ],
  [
    'space.stack',
    '1e2px',
    { $type: 'dimension', $value: { value: 100, unit: 'px' }, ...kept('1e2px') },
    undefined,
    '1e2px',
  ],
  [
    'space.stack',
    '-0px',
    { $type: 'dimension', $value: { value: 0, unit: 'px' }, ...kept('-0px') },
    undefined,
    '-0px',
  ],
  [
    'motion.durFast',
    '1e2ms',
    { $type: 'duration', $value: { value: 100, unit: 'ms' }, ...kept('1e2ms') },
    undefined,
    '1e2ms',
  ],
  [
    'motion.ease',
    'cubic-bezier(1e-1, 0, 1, 1)',
    { $type: 'cubicBezier', $value: [0.1, 0, 1, 1], ...kept('cubic-bezier(1e-1, 0, 1, 1)') },
    undefined,
    'cubic-bezier(1e-1, 0, 1, 1)',
  ],
])(
  '%s %s converts, builds and is written back',
  async (path, text, token, written, resolved) => {
    const result = await roundTrip(path, text);
    expect(result.token).toEqual(token);
    expect(result.written).toBe(written ?? text);
    expect(result.resolved).toBe(resolved);
  },
  30_000,
);

test.each([
  [["D'Angelo Sans", 'serif'], undefined, quotedName],
  [['Acme, Inc.', 'serif'], "'Acme, Inc.', serif", "'Acme, Inc.', serif"],
])(
  'the font list %j with CSS text %s is written as %s',
  async (names, css, written) => {
    const core = await coreSource();
    core.typography.families.display = {
      $type: 'fontFamily',
      $value: names,
      ...(css === undefined ? {} : kept(css)),
    };
    const { legacy } = await build(core);
    expect(legacy.typography.families.display).toBe(written);
  },
  30_000,
);
