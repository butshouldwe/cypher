import { readFileSync } from 'node:fs';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { expect, it } from 'vitest';

const sheet = new CSSStyleSheet();
sheet.replaceSync(readFileSync('dist/tokens/themes.gen.css', 'utf8'));
const rules = Array.from(sheet.cssRules).filter((rule) => rule instanceof CSSStyleRule);

function missingTokens(markdown: string): string[] {
  const tree = unified().use(remarkParse).parse(markdown);
  const names = new Set<string>();
  function visit(node: (typeof tree)['children'][number]): void {
    if ('value' in node) {
      for (const name of node.value.match(/--cy-[\w-]+/g) ?? []) names.add(name);
    }
    if ('children' in node) node.children.forEach(visit);
  }
  tree.children.forEach(visit);
  expect(names.size).toBeGreaterThan(0);
  return [...names].filter((name) => !rules.some((rule) => rule.style.getPropertyValue(name)));
}

it('Page basics names only tokens declared in the built theme CSS', () => {
  expect(missingTokens(readFileSync('../../apps/docs/src/PageBasics.mdx', 'utf8'))).toEqual([]);
});

it('reports an unknown token alongside a valid one', () => {
  expect(missingTokens('Use `--cy-canvas` with `--cy-ink`.')).toEqual(['--cy-canvas']);
});
