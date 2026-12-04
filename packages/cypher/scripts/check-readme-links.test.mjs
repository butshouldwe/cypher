import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRemote } from './check-readme-links.mjs';

const name = '@example/library';
const page = `https://www.npmjs.com/package/${name}`;
const metadata = `https://registry.npmjs.org/${name}`;

function respond(t, status, body, headers) {
  return t.mock.method(globalThis, 'fetch', async () => {
    return new Response(body, { status, headers });
  });
}

await test('checks a package page against the matching registry record', async (t) => {
  const fetch = respond(
    t,
    200,
    JSON.stringify({ name, versions: { '1.0.0': {} }, 'dist-tags': { latest: '1.0.0' } }),
  );
  await checkRemote(new URL(page), false);
  assert.deepEqual(
    fetch.mock.calls.map(({ arguments: [url] }) => String(url)),
    [metadata],
  );
});

await test('rejects a fully unpublished package with a registry tombstone', async (t) => {
  respond(
    t,
    200,
    JSON.stringify({ name, versions: {}, time: { unpublished: { versions: ['1.0.0'] } } }),
  );
  await assert.rejects(checkRemote(new URL(page), false), /no published latest version/);
});

await test('rejects a latest tag that points to a missing version', async (t) => {
  respond(
    t,
    200,
    JSON.stringify({ name, versions: { '1.0.0': {} }, 'dist-tags': { latest: '2.0.0' } }),
  );
  await assert.rejects(checkRemote(new URL(page), false), /no published latest version/);
});

await test('rejects a missing registry record', async (t) => {
  respond(t, 404, JSON.stringify({ error: 'Not found' }));
  await assert.rejects(checkRemote(new URL(page), false), /registry HTTP 404/);
});

await test('rejects a registry record for a different package', async (t) => {
  respond(t, 200, JSON.stringify({ name: '@example/other' }));
  await assert.rejects(checkRemote(new URL(page), false), /registry name does not match/);
});

await test('rejects a registry response that is not JSON', async (t) => {
  respond(t, 200, '<html>Unexpected response</html>');
  await assert.rejects(checkRemote(new URL(page), false), /registry response is not JSON/);
});

await test('still checks a package subpage directly', async (t) => {
  const fetch = respond(t, 403, 'Forbidden');
  const subpage = `${page}/versions`;
  await assert.rejects(checkRemote(new URL(subpage), false), /HTTP 403/);
  assert.deepEqual(
    fetch.mock.calls.map(({ arguments: [url] }) => String(url)),
    [subpage],
  );
});

await test('does not substitute registry metadata for an image', async (t) => {
  const fetch = respond(t, 200, '<html></html>', { 'content-type': 'text/html' });
  await assert.rejects(checkRemote(new URL(page), true), /expected image/);
  assert.deepEqual(
    fetch.mock.calls.map(({ arguments: [url] }) => String(url)),
    [page],
  );
});
