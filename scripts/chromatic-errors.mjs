#!/usr/bin/env node
/**
 * Fetch failing stories from a Chromatic JUnit report — no UI needed.
 *
 * Chromatic runs every story's play function (interaction test) in a real
 * browser and, with `--junit-report`, writes a machine-readable report of the
 * results. This parses it and prints exactly which stories broke and why.
 *
 *   Local:  pnpm --filter @cypher/docs chromatic   # writes chromatic-report.xml
 *           pnpm --filter @cypher/docs chromatic:errors
 *   CI:     download the `chromatic-junit-report` artifact, then
 *           node scripts/chromatic-errors.mjs chromatic-build-<n>.xml
 *
 * Exit code: 0 if clean, 1 if any story failed, 2 if the report is missing.
 */
import { readFileSync } from 'node:fs';

const path = process.argv[2] ?? 'apps/docs/chromatic-report.xml';

let xml;
try {
  xml = readFileSync(path, 'utf8');
} catch {
  console.error(`No Chromatic report at ${path}. Run chromatic with --junit-report first.`);
  process.exit(2);
}

const unescape = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();

const fails = [];
// Only testcases with a closing tag can contain a <failure>/<error>; passing
// ones are self-closing and are skipped.
for (const m of xml.matchAll(/<testcase\b([^>]*)>([\s\S]*?)<\/testcase>/g)) {
  const [, attrs, inner] = m;
  const fault = inner.match(/<(failure|error)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/);
  if (!fault) continue;
  const name = (attrs.match(/\bname="([^"]*)"/) || [])[1] || '';
  const cls = (attrs.match(/\bclassname="([^"]*)"/) || [])[1] || '';
  const message = (fault[2].match(/\bmessage="([^"]*)"/) || [])[1] || fault[3] || '';
  fails.push({ cls, name, message: unescape(message) });
}

if (fails.length === 0) {
  console.log('✓ No failing stories.');
  process.exit(0);
}

console.log(`✖ ${fails.length} failing stor${fails.length === 1 ? 'y' : 'ies'}:\n`);
for (const f of fails) {
  console.log(`  ${f.cls} :: ${f.name}`);
  console.log(`    ${f.message.slice(0, 500)}\n`);
}
process.exit(1);
