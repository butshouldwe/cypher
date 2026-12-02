import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { it } from 'vitest';

it('commits the exact generated surface facts', () => {
  const generated = execFileSync(
    process.execPath,
    ['scripts/generate-surface-facts.mjs', '--stdout'],
    { timeout: 40_000 },
  );
  const committed = readFileSync('surface-facts.json');

  const refresh = 'Run pnpm -C packages/cypher generate:surface-facts after building Cypher';
  assert.deepEqual(committed, generated, refresh);
}, 45_000);
