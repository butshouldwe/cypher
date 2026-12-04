import assert from 'node:assert/strict';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

const parser = unified().use(remarkParse);
const languages = ['bash', 'ts', 'tsx'];

function isSectionHeading(node) {
  return node.type === 'heading' && node.depth === 2;
}

function headingText(node) {
  if (node.type === 'text' || node.type === 'inlineCode') return node.value;
  return (node.children ?? []).map(headingText).join('');
}

function sectionEnd(children, start) {
  const next = children.findIndex((node, i) => i > start && isSectionHeading(node));
  return next === -1 ? children.length : next;
}

function quickstartSection(markdown, children, path) {
  const headings = children.filter(
    (node) => isSectionHeading(node) && headingText(node).trim() === 'Quickstart',
  );
  assert.equal(headings.length, 1, `${path}: expected one Quickstart heading`);
  const [heading] = headings;
  const start = children.indexOf(heading);
  const end = sectionEnd(children, start);
  return {
    source: markdown.slice(heading.position.start.offset, children[end]?.position.start.offset),
    nodes: children.slice(start, end),
  };
}

function* walk(nodes) {
  for (const node of nodes) {
    yield node;
    yield* walk(node.children ?? []);
  }
}

export function quickstartSnippets(rootReadme, packageReadme) {
  const root = parser.parse(rootReadme).children;
  const pkg = parser.parse(packageReadme).children;
  const rootSection = quickstartSection(rootReadme, root, 'README.md');
  const packageSection = quickstartSection(packageReadme, pkg, 'packages/cypher/README.md');
  assert(
    rootSection.source === packageSection.source,
    'packages/cypher/README.md: Quickstart differs from README.md',
  );

  // The npm gallery is illustrative; runnable examples belong in Quickstart.
  for (const [i, node] of pkg.entries()) {
    if (!isSectionHeading(node) || headingText(node).trim() !== 'Themes') continue;
    for (const child of walk(pkg.slice(i + 1, sectionEnd(pkg, i)))) {
      assert(
        child.type !== 'code',
        'packages/cypher/README.md: Themes must not contain code blocks',
      );
    }
  }

  const blocks = [];
  const comments = /^(?:<!--(?:(?!-->)[\s\S])*-->\s*)+$/;
  for (const node of walk(rootSection.nodes)) {
    assert(
      node.type !== 'html' || comments.test(node.value.trim()),
      'README.md: Quickstart cannot contain raw HTML other than comments',
    );
    if (node.type === 'code') blocks.push(node);
  }
  assert(
    blocks.length === languages.length &&
      blocks.every((block, i) => block.lang === languages[i] && rootSection.nodes.includes(block)),
    'README.md: Quickstart must contain exactly three fenced code blocks: bash, ts, tsx in order',
  );
  return Object.fromEntries(blocks.map(({ lang, value }) => [lang, `${value}\n`]));
}
