import assert from 'node:assert/strict';
import test from 'node:test';
import { quickstartSnippets } from './readme-quickstart.mjs';

const bash = '```bash\npnpm add @butshouldwe/cypher\n```\n\n';
const ts = '```ts\nexport default {};\n```\n\n';
const tsx = '```tsx\nexport const App = () => <button />;\n```\n\n';
const section = `## Quickstart\n\n${bash}${ts}${tsx}Run the example.\n\n`;
const root = (body) => `# Cypher\n\n${body}## Themes\n\nOther examples.\n`;
const gallery = '<img src="/docs/theme-gallery.png" alt="Themes">\n\n';
const npm = (body, afterGallery = '') =>
  `# npm\n\n${body}## Themes\n\n${gallery}${afterGallery}## For agents\n`;
const brokenFence = '~~~tsx\nimport "@butshouldwe/cypher/DOES_NOT_EXIST";\n~~~\n\n';

function rejectsChanges(body) {
  assert.throws(() => quickstartSnippets(root(section), npm(body)), /Quickstart.*differs/);
  assert.throws(() => quickstartSnippets(root(body), npm(body)), /bash, ts, tsx in order/);
}

await test('extracts three snippets up to the next level-two heading', () => {
  assert.deepEqual(quickstartSnippets(root(section), npm(section)), {
    bash: 'pnpm add @butshouldwe/cypher\n',
    ts: 'export default {};\n',
    tsx: 'export const App = () => <button />;\n',
  });
});

await test('rejects an extra tilde fence', () => {
  const extra = '~~~tsx\nimport "@butshouldwe/cypher/DOES_NOT_EXIST";\n~~~\n\n';
  rejectsChanges(section + extra);
});

await test('rejects an extra backtick fence with trailing opener whitespace', () => {
  const extra = '```tsx  \nimport "@butshouldwe/cypher/DOES_NOT_EXIST";\n```\n\n';
  rejectsChanges(section + extra);
});

await test('rejects a whitespace-only change to the npm README opener', () => {
  const changed = section.replace('```tsx\n', '```tsx \n');
  assert.throws(() => quickstartSnippets(root(section), npm(changed)), /Quickstart.*differs/);
  assert.deepEqual(
    quickstartSnippets(root(changed), npm(changed)),
    quickstartSnippets(root(section), npm(section)),
  );
});

await test('rejects an indented code block', () => {
  rejectsChanges(section + '    import "@butshouldwe/cypher/DOES_NOT_EXIST";\n\n');
});

await test('rejects reordered snippets', () => {
  rejectsChanges(section.replace(bash + ts, ts + bash));
});

await test('compares prose as well as code', () => {
  const changed = section.replace('Run the example.', 'Skip the example.');
  assert.throws(() => quickstartSnippets(root(section), npm(changed)), /Quickstart.*differs/);
});

await test('rejects a fence after the gallery if no heading ended the Quickstart', () => {
  const oldLayout = `# npm\n\n${section}${gallery}${brokenFence}## For agents\n`;
  assert.throws(() => quickstartSnippets(root(section), oldLayout), /Quickstart.*differs/);
});

await test('rejects a fence after the gallery in the npm Themes section', () => {
  assert.throws(() => quickstartSnippets(root(section), npm(section, brokenFence)), /Themes.*code/);
});

await test('rejects raw HTML code even when both Quickstarts match', () => {
  const changed =
    section + '<pre><code>import "@butshouldwe/cypher/DOES_NOT_EXIST";</code></pre>\n\n';
  assert.throws(() => quickstartSnippets(root(changed), npm(changed)), /Quickstart.*raw HTML/);
});

await test('rejects inline HTML and a block comment followed by a tag', () => {
  for (const html of ['Text <code>skip</code>.', '<!-- note -->\n<pre>skip</pre>']) {
    const changed = `${section}${html}\n\n`;
    assert.throws(() => quickstartSnippets(root(changed), npm(changed)), /Quickstart.*raw HTML/);
  }
});

await test('allows complete block and inline HTML comments', () => {
  const changed = section + '<!-- block -->\n\nText <!-- inline --> here.\n\n';
  assert.deepEqual(
    quickstartSnippets(root(changed), npm(changed)),
    quickstartSnippets(root(section), npm(section)),
  );
});

await test('rejects duplicate headings by their rendered inline text', () => {
  for (const heading of ['**Quickstart**', '*Quick*`start`', '[Quickstart](#start)']) {
    const duplicate = `## ${heading}\n\n${brokenFence}`;
    assert.throws(
      () => quickstartSnippets(root(section), npm(section) + '\n' + duplicate),
      /expected one Quickstart heading/,
    );
  }
});
