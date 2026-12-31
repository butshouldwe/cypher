import loadMdx from '@storybook/addon-docs/mdx-loader';
import { createTools } from 'storybook/internal/tools';
import { expect, it } from 'vitest';

const components = `
  Dialog AlertDialog Drawer Popover Tooltip HoverCard DropdownMenu
  Select Combobox RadioGroup ToggleGroup Switch Checkbox Tabs ToastProvider Alert
`
  .trim()
  .split(/\s+/);

// Read rendered Markdown links, not examples inside code spans or fences.
async function linksIn(doc) {
  const links = [];
  const inspect = () => (tree) => {
    let section;
    function visit(node) {
      if (node.type === 'heading') section = node.children[0].value;
      if (node.type === 'link')
        links.push({ name: node.children[0]?.value, url: node.url, section });
      node.children?.forEach(visit);
    }
    visit(tree);
  };
  await new Promise((resolve, reject) =>
    loadMdx.call(
      {
        async: () => (error) => (error ? reject(error) : resolve()),
        resourcePath: doc.path,
        getOptions: () => ({ mdxCompileOptions: { remarkPlugins: [inspect] } }),
      },
      doc.content,
    ),
  );
  return links;
}

function problems(pages) {
  const errors = [];
  for (const [source, { name, links }] of pages) {
    for (const link of links) {
      const target = pages.get(link.url);
      if (!target || target.name !== link.name || link.url === source) {
        errors.push(`${name}: invalid ${link.name} link to ${link.url}`);
      } else if (!target.links.some(({ url }) => url === source)) {
        errors.push(`${target.name}: missing link back to ${name}`);
      }
    }
  }
  return errors;
}

it('R2: docs.show includes guidance and reciprocal alternatives', async () => {
  const tools = await createTools({ mode: 'local' });
  try {
    const list = await tools.call('docs.list');
    expect(list.ok).toBe(true);
    const entries = Object.values(list.data.manifests.componentManifest.components);
    const pages = new Map();
    for (const name of components) {
      const { id } = entries.find((entry) => entry.name === name);
      const result = await tools.call('docs.show', { id });
      expect(result.ok, id).toBe(true);
      const doc = result.data.entry.component.docs?.[`${id}--guidance`];
      expect(doc, name).toBeDefined();
      expect(result.markdown, id).toContain(doc.content.trim());
      const links = await linksIn(doc);
      expect(
        links.map((link) => link.section),
        name,
      ).toContain('When not to use');
      pages.set(`?path=/docs/${doc.id}`, { name, links });
    }
    expect(problems(pages)).toEqual([]);
  } finally {
    await tools.close();
  }
}, 120_000);

it('R2: rejects a broken destination and a missing return link', async () => {
  const select = '?path=/docs/complex-select--guidance';
  const combo = '?path=/docs/complex-combobox--guidance';
  const links = (content) => linksIn({ path: 'example.mdx', content });
  const pages = new Map([
    [select, { name: 'Select', links: await links(`[Combobox](${combo})`) }],
    [combo, { name: 'Combobox', links: await links('[Select](?path=/docs/missing)') }],
  ]);
  expect(problems(pages)).toEqual([
    'Combobox: missing link back to Select',
    'Combobox: invalid Select link to ?path=/docs/missing',
  ]);
});
