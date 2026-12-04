import { readFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { JSDOM } from 'jsdom';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

const repo = new URL('../../../', import.meta.url);
const github = 'https://github.com/butshouldwe/cypher/blob/main/';
const raw = 'https://raw.githubusercontent.com/butshouldwe/cypher/main/';
const readmes = [
  'README.md',
  ...['cypher', 'argus', 'argus-base'].map((pkg) => `packages/${pkg}/README.md`),
];
const live = process.argv.includes('--live');
const parser = unified().use(remarkParse).use(remarkGfm);

function* walk(node) {
  yield node;
  for (const child of node.children ?? []) yield* walk(child);
}

function destinations(markdown) {
  const nodes = [...walk(parser.parse(markdown))];
  const definitions = new Map();
  for (const { type, identifier, url } of nodes) {
    if (type === 'definition' && !definitions.has(identifier)) {
      definitions.set(identifier, url);
    }
  }
  const links = nodes.flatMap(({ type, url, identifier }) => {
    if (type === 'link' || type === 'image') return [{ url, image: type === 'image' }];
    if (type === 'linkReference' || type === 'imageReference') {
      return [{ url: definitions.get(identifier), image: type === 'imageReference' }];
    }
    return [];
  });
  const html = nodes.flatMap(({ type, value }) => (type === 'html' ? [value] : []));
  const fragment = JSDOM.fragment(html.join('\n'));
  for (const element of fragment.querySelectorAll('a[href], img[src]')) {
    const image = element.localName === 'img';
    links.push({ url: element.getAttribute(image ? 'src' : 'href'), image });
  }
  for (const element of fragment.querySelectorAll('source[srcset], img[srcset]')) {
    for (const candidate of element.getAttribute('srcset').split(',')) {
      links.push({ url: candidate.trim().split(/\s+/)[0], image: true });
    }
  }
  return links;
}

async function get(url, metadata = false, delays = [0, 500, 1_500]) {
  const [delay, ...remaining] = delays;
  if (delay) await setTimeout(delay);
  let response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(10_000),
      ...(metadata && {
        redirect: 'manual',
        headers: { accept: 'application/vnd.npm.install-v1+json' },
      }),
    });
  } catch (error) {
    if (remaining.length === 0) throw error;
    return get(url, metadata, remaining);
  }
  const { status, headers } = response;
  if (metadata && status === 200) {
    try {
      return { status, record: await response.json() };
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error('registry response is not JSON', { cause: error });
      }
      if (remaining.length === 0) throw error;
      return get(url, metadata, remaining);
    }
  }
  await response.body?.cancel();
  if (remaining.length && (status === 408 || status === 429 || status >= 500)) {
    return get(url, metadata, remaining);
  }
  return { status, type: headers.get('content-type') };
}

async function check(url, image) {
  // PR assets aren't on main yet. Check checkout bytes, not a tolerated 404.
  const asset = url.href.startsWith(raw) ? url.href.slice(raw.length) : '';
  if (!live && image && /^docs\/images\/[\w.-]+\.(?:svg|png)$/.test(asset)) {
    const bytes = await readFile(new URL(asset, repo));
    const valid = url.pathname.endsWith('.png')
      ? bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
      : /^\s*<svg[\s>]/.test(bytes.toString('utf8'));
    if (!valid) throw new Error('checkout file does not match the image format');
    return 'checkout image';
  }
  return checkRemote(url, image);
}

export async function checkRemote(url, image) {
  // npm package pages can block robots. Verify the named package through the
  // public registry instead; keep the human-facing link in the README.
  const npmPackage =
    !image &&
    url.origin === 'https://www.npmjs.com' &&
    url.href === `${url.origin}${url.pathname}` &&
    /^\/package\/((?:@[a-z0-9._-]+\/)?[a-z0-9._-]+)$/.exec(url.pathname);
  if (npmPackage) {
    const [, expected] = npmPackage;
    const { status, record } = await get(`https://registry.npmjs.org/${expected}`, true);
    if (status !== 200) throw new Error(`registry HTTP ${status}`);
    if (record?.name !== expected) {
      throw new Error(`registry name does not match ${expected}`);
    }
    // A fully unpublished package can still have a registry record.
    const latest = record['dist-tags']?.latest;
    const { versions } = record;
    if (
      !latest ||
      !versions ||
      Object.getPrototypeOf(versions) !== Object.prototype ||
      !Object.keys(versions).includes(latest)
    ) {
      throw new Error(`registry has no published latest version of ${expected}`);
    }
    return 'registry HTTP 200 (name and latest verified)';
  }

  const { status, type } = await get(url);
  if (status !== 200) throw new Error(`HTTP ${status}`);
  if (image && !type?.toLowerCase().startsWith('image/')) {
    throw new Error(`expected image/*; got ${type}`);
  }
  return 'HTTP 200';
}

if (import.meta.main) {
  const checks = new Map();
  const sources = await Promise.all(
    readmes.map(async (path) => [path, await readFile(new URL(path, repo), 'utf8')]),
  );
  for (const [path, text] of sources) {
    for (const { url, image } of destinations(text)) {
      if (!url) throw new Error(`${path}: missing URL`);
      if (path !== 'README.md' && !URL.canParse(url)) {
        throw new Error(`${path}: package README URL must be absolute: ${url}`);
      }
      const destination = new URL(url, image ? raw : github);
      const { protocol, username, password } = destination;
      if (protocol !== 'https:' || username || password) {
        throw new Error(`${path}: expected a public HTTPS URL: ${url}`);
      }
      destination.hash = '';
      const key = `${image}:${destination.href}`;
      const entry = checks.get(key) ?? { destination, image, paths: new Set() };
      entry.paths.add(path);
      checks.set(key, entry);
    }
  }
  if (checks.size === 0) throw new Error('No README links found');
  const results = await Promise.allSettled(
    [...checks.values()].map(async (entry) => {
      const { destination, image, paths } = entry;
      try {
        console.log(`${await check(destination, image)} ${destination.href}`);
      } catch (error) {
        const source = `${[...paths].join(', ')}: ${destination.href}`;
        throw new Error(`${source}: ${error.message}`, { cause: error });
      }
    }),
  );
  const failures = results.filter(({ status }) => status === 'rejected');
  for (const { reason } of failures) console.error(reason.message);
  const passed = checks.size - failures.length;
  console.log(`${passed}/${checks.size} README destinations passed`);
  if (failures.length > 0) process.exitCode = 1;
}
