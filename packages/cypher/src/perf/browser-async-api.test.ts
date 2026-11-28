import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ts from 'typescript-ast';
import { expect, test } from 'vitest';
import { classifyReference, normalizeReference } from '../../test/perf/browser-async-api';

function gather<Output>(file: ts.SourceFile, select: (node: ts.Node) => Output | undefined) {
  const results: Output[] = [];
  function visit(node: ts.Node) {
    const value = select(node);
    if (value !== undefined) results.push(value);
    ts.forEachChild(node, visit);
  }
  visit(file);
  return results;
}

test('R2 normalizes static member and binding references without guessing computed keys', () => {
  const rows: [string, string[]][] = [
    ['window.addEventListener("scroll", cb)', ['member:addEventListener']],
    ['document.body["ononline"] = cb', ['member:ononline', 'member:body']],
    ['const { fetch: request } = window', ['binding:fetch']],
    ['window[eventName] = cb', []],
    ['type Job = Window["requestIdleCallback"]', []],
  ];
  for (const [code, expected] of rows) {
    const file = ts.createSourceFile('fixture.ts', code, ts.ScriptTarget.ESNext, true);
    const actual = gather(file, (node) => {
      const ref = normalizeReference(node);
      if (!ref || ref.kind === 'identifier') return undefined;
      return `${ref.kind}:${ref.name}`;
    });
    expect({ code, references: actual }).toEqual({ code, references: expected });
  }
});

test('R2 classifies native callbacks separately from modeled media changes and local names', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cypher-perf-'));
  try {
    const rows = [
      {
        code: 'window.addEventListener("scroll", () => {})',
        api: "window.addEventListener('scroll')",
      },
      { code: 'document.body["ononline"] = null', api: 'document.body.ononline' },
      { code: 'AbortSignal.timeout(42)', api: 'AbortSignal.timeout' },
      {
        code: 'matchMedia("print").addEventListener("scroll", () => {})',
        api: `matchMedia("print").addEventListener('scroll')`,
      },
      { code: 'matchMedia("print").addEventListener("change", () => {})' },
      { code: '{ const fetch = () => {}; fetch(); }' },
      { code: 'fetch("/")', api: 'fetch' },
    ];
    const path = join(dir, 'fixture.ts');
    writeFileSync(path, rows.map(({ code }) => `${code};`).join('\n'));
    const program = ts.createProgram([path], { target: ts.ScriptTarget.ESNext, types: [] });
    const file = program.getSourceFile(path);
    if (!file) throw new Error('Cannot read classification fixture');
    const checker = program.getTypeChecker();
    const actual = gather(file, (node) => {
      const ref = normalizeReference(node);
      return ref ? classifyReference(ref, checker) : undefined;
    });
    expect(actual).toEqual(rows.flatMap(({ api }) => (api ? [api] : [])));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
