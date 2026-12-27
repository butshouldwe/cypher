// Run after building Cypher. Resolve its package exports, not Storybook source aliases.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import * as icons from '@butshouldwe/cypher/icons';
import { build } from 'vite';

const entry = 'icon-consumer.js';
const names = Object.keys(icons);
assert.ok(names.length > 1);
for (const all of [true, false]) {
  const imports = all ? '* as icons' : '{ home }';
  const source = `
    import { createElement } from 'react';
    import { Icon } from '@butshouldwe/cypher';
    import ${imports} from '@butshouldwe/cypher/icons';
    export function app(${all ? 'name' : ''}) {
      return createElement(Icon, { icon: ${all ? 'icons[name]' : 'home'} });
    }
  `;
  const result = await build({
    configFile: false,
    logLevel: 'error',
    plugins: [
      {
        name: 'icon-consumer',
        resolveId: (id) => (id === entry ? id : null),
        load: (id) => (id === entry ? source : null),
      },
    ],
    build: {
      write: false,
      rolldownOptions: {
        input: entry,
        external: /^react(\/|$)/,
        preserveEntrySignatures: 'strict',
      },
    },
  });
  const code = [result]
    .flat()
    .flatMap(({ output }) => output)
    .filter((file) => file.type === 'chunk')
    .map((chunk) => chunk.code)
    .join('');
  const kept = names.filter((name) => code.includes(icons[name].path));
  console.log(
    `${all ? 'Name lookup' : 'Home'}: ${Buffer.byteLength(code)} bytes, ${gzipSync(code).length} gzip, ${kept.length}/${names.length} paths`,
  );
  assert.deepEqual(kept, all ? names : ['home']);
}
