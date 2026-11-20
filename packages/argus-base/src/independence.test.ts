import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SELF = fileURLToPath(import.meta.url);
const SRC_DIR = dirname(SELF);

function collectFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...collectFiles(full));
    else files.push(full);
  }
  return files;
}

const FORBIDDEN: Array<{ label: string; pattern: RegExp }> = [
  { label: 'import from @butshouldwe/cypher', pattern: /@butshouldwe\/cypher/ },
  // Exact package only — argus-base's own name must not trip this.
  { label: 'import from @butshouldwe/argus', pattern: /@butshouldwe\/argus(?!-base)/ },
  { label: 'import from @base-ui', pattern: /@base-ui/ },
  { label: 'cypher CSS variable (--cy-)', pattern: /--cy-/ },
  // argus-base namespaces its own custom properties --argus-base-*; anything else under
  // --argus- would be reaching into a sibling package's styling contract.
  { label: 'foreign --argus- CSS variable (not --argus-base-)', pattern: /--argus-(?!base)/ },
];

describe('independence', () => {
  const files = collectFiles(SRC_DIR).filter((file) => file !== SELF);

  it('scanned at least one source file', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)('%s has no forbidden dependency string', (file) => {
    const contents = readFileSync(file, 'utf-8');
    for (const { label, pattern } of FORBIDDEN) {
      expect(pattern.test(contents), `${file} contains forbidden pattern: ${label}`).toBe(false);
    }
  });
});
