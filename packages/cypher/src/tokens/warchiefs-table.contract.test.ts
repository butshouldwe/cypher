import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { idleTheatres } from '../components/idle/idle-theatres';
import { themeShaders } from '../components/expressive/theme-shaders';
import { themeIds } from './tokens.gen';

const id = 'warchiefs-table';
const root = process.cwd();

describe("Warchief's Table theme contract", () => {
  it('ships as an experimental world with generated runtime coverage', () => {
    expect(themeIds).toContain(id);
    expect((themeShaders as Record<string, unknown>)[id]).toBeDefined();
    expect((idleTheatres as Record<string, unknown>)[id]).toBeDefined();
  });

  it('documents its physics, proof provenance, and all eleven axes', () => {
    const tokens = JSON.parse(
      readFileSync(join(root, 'themes/warchiefs-table/tokens.json'), 'utf8'),
    ) as { id: string; tier: string; physics: string };
    const spec = readFileSync(join(root, 'themes/warchiefs-table/README.md'), 'utf8');
    expect(tokens).toMatchObject({ id, tier: 'experimental' });
    expect(tokens.physics.length).toBeGreaterThan(48);
    expect(spec).toContain('## Plate provenance');
    expect(spec).toContain('## The 11 variation axes');
    expect(spec.match(/^\d+\. \*\*/gm)).toHaveLength(11);
    expect(spec).toContain('10. **Transition physics:**');
    expect(spec).toContain('full theatre');
    expect(spec).toContain('wake:');
    expect(readFileSync(join(root, 'src/styles.css'), 'utf8')).toContain('cy-mark-scrying-arc');
  });

  it('provides live, static snapshot, and forced idle-theatre proofs', () => {
    const story = readFileSync(
      join(root, 'src/components/hexreign-warchiefs-table.stories.tsx'),
      'utf8',
    );
    expect(story).toContain('export const LiveProof');
    expect(story).toContain('export const Snapshot');
    expect(story).toContain('export const IdleTheatreProof');
    expect(story).toContain('theme="warchiefs-table"');
    expect(story).toContain("id: 'foundations-theme-frontier-hexreign-warchiefs-table'");
  });
});
