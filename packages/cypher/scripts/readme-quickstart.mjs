import assert from 'node:assert/strict';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

const parser = unified().use(remarkParse);
const languages = ['bash', 'ts', 'tsx'];

function isSectionHeading(node) {
  return node.type === 'heading' && node.depth <= 2;
}

function quickstartSection(markdown, path) {
  const { children } = parser.parse(markdown);
  const headings = children.filter(
    (node) =>
      isSectionHeading(node) &&
      node.depth === 2 &&
      node.children.length === 1 &&
      node.children[0].type === 'text' &&
      node.children[0].value === 'Quickstart',
  );
  assert.equal(headings.length, 1, `${path}: expected one Quickstart heading`);
  const [heading] = headings;
  const after = children.slice(children.indexOf(heading) + 1);
  const end = after.find(
    (node) =>
      isSectionHeading(node) ||
      (node.type === 'html' && /^<img\s[^>]*\bsrc="[^"]*\/theme-gallery\.png"/.test(node.value)),
  );
  return markdown.slice(heading.position.start.offset, end?.position.start.offset);
}

function* codeBlocks(node) {
  if (node.type === 'code') yield node;
  for (const child of node.children ?? []) yield* codeBlocks(child);
}

export function quickstartSnippets(rootReadme, packageReadme) {
  const rootSection = quickstartSection(rootReadme, 'README.md');
  const packageSection = quickstartSection(packageReadme, 'packages/cypher/README.md');
  assert(
    rootSection === packageSection,
    'packages/cypher/README.md: Quickstart differs from README.md',
  );

  const tree = parser.parse(rootSection);
  const blocks = [...codeBlocks(tree)];
  assert(
    blocks.length === languages.length &&
      blocks.every((block, i) => block.lang === languages[i] && tree.children.includes(block)),
    'README.md: Quickstart must contain exactly three fenced code blocks: bash, ts, tsx in order',
  );
  return Object.fromEntries(blocks.map(({ lang, value }) => [lang, `${value}\n`]));
}
