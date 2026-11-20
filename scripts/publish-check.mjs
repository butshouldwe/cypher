#!/usr/bin/env node
// publint + attw for one package, run from that package's directory.
//
// attw is a TypeScript resolution checker. A CSS subpath export has no types, so
// attw reports it as "Resolution failed" — a false positive on a legitimate
// export. The exclusions are DERIVED from package.json rather than hardcoded:
// an earlier version listed styles.css and themes.css by hand and then broke the
// moment 0.3.2 added fonts.css, blocking a publish for no real defect.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const cssEntrypoints = Object.keys(pkg.exports ?? {})
  .filter((k) => /\.(css|scss|less)$/.test(k))
  .map((k) => k.replace(/^\.\//, ''));

const run = (cmd, args) => {
  process.stdout.write(`\n$ ${cmd} ${args.join(' ')}\n`);
  execFileSync(cmd, args, { stdio: 'inherit' });
};

run('publint', ['--strict']);

// --profile esm-only: these packages expose only an `import` condition by
// design, so attw's CJS-resolves-to-ESM warning describes intent, not a defect.
const attw = ['--pack', '.', '--profile', 'esm-only'];
if (cssEntrypoints.length > 0) {
  attw.push('--exclude-entrypoints', ...cssEntrypoints);
  process.stdout.write(`excluding non-JS entrypoints from attw: ${cssEntrypoints.join(' ')}\n`);
}
run('attw', attw);
