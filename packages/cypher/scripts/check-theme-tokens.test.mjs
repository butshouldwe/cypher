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

test('checks every existing theme file', () => {
  console.log(green(themes));
});

const controls = [
  ['OKLCH color', 'color.surface.canvas', 'expected hex or rgba()', 'oklch(0.5 0.1 125)'],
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
      assert.equal(red.status, 1, red.stderr);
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
