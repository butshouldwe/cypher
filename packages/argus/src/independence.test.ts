import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The package's independence is a contract, not a hope (PRD §9): zero
 * imports from the host design system, zero host CSS-variable coupling.
 * Extraction bugs of this class arrive silently — this test makes them loud.
 */
const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    // This file carries the forbidden patterns in its own regexes — skip it.
    if (entry.name === 'independence.test.ts') return [];
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });

describe('independence', () => {
  const files = sourceFiles(join(import.meta.dirname));

  it('never imports the host design system', () => {
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/@butshouldwe\/cypher/);
    }
  });

  it('never references host CSS variables (--cy-*)', () => {
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/--cy-/);
    }
  });
});
