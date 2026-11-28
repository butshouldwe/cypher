import { execFileSync } from 'node:child_process';
import { posix } from 'node:path';
import build from '../packages/cypher/tsdown.config.ts';

// Resolve JSONC with Fallow itself so the check uses the same config as the gate.
const config = JSON.parse(
  execFileSync('fallow', ['config', '--config', '.fallowrc.jsonc', '--format', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }),
);
const packageRoot = 'packages/cypher';
const buildRoots = new Set(build.entry.map((entry) => posix.join(packageRoot, entry)));
// Standalone editor stylesheets are shipped separately from the tsdown build.
const fallowRoots = new Set(
  config.entry
    .map((entry) => posix.normalize(entry))
    .filter(
      (entry) =>
        entry.startsWith(`${packageRoot}/`) && entry !== `${packageRoot}/themes/webui/*.css`,
    ),
);
const missingFromFallow = [...buildRoots.difference(fallowRoots)].sort();
const missingFromBuild = [...fallowRoots.difference(buildRoots)].sort();

if (missingFromFallow.length || missingFromBuild.length) {
  for (const entry of missingFromFallow) console.error(`Missing from Fallow: ${entry}`);
  for (const entry of missingFromBuild) console.error(`Missing from tsdown: ${entry}`);
  process.exit(1);
}

console.log(`${buildRoots.size} exact Fallow roots match tsdown inputs.`);
