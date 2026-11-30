const assert = require('node:assert/strict');
const { readFileSync: read } = require('node:fs');
const { createRequire, wrap } = require('node:module');
const { dirname, resolve } = require('node:path');
const { runInThisContext } = require('node:vm');
const pkg = '../../../node_modules/.pnpm/chromatic@18.15.3/node_modules/chromatic';
const cli = resolve(__dirname, pkg, 'dist/node-src-42EtdXGz.cjs');
const load = runInThisContext(wrap(`${read(cli, 'utf8')}\nexports.select = zf;`));
const mod = { exports: {} };
load(mod.exports, createRequire(cli), mod, cli, dirname(cli));
const { parse } = require('yaml');
const [checkout, a, b, workflow] = process.argv.slice(2);
const path = resolve(__dirname, '../../../.github/workflows/chromatic-pr-publish.yml');
const { steps } = parse(read(workflow || path, 'utf8')).jobs.publish;
process.chdir(checkout);
const client = {
  async runQuery(query, args) {
    if (query.includes('FirstCommittedAtQuery') && args.branch === 'main') {
      return { app: { firstBuild: {}, lastBuild: { commit: b, committedAt: 1 } } };
    }
    if (query.includes('MergeCommitsQuery')) return { app: { mergedPullRequests: [] } };
    assert.match(query, /HasBuildsWithCommitsQuery/);
    return { app: { hasBuildsWithCommits: args.commits.filter((sha) => sha === a) } };
  },
};
const ctx = { client, options: {}, log: { debug() {} } };
const git = { branch: 'main', committedAt: 2 };
const select = (flag) => mod.exports.select(ctx, { git, ignoreLastBuildOnBranch: flag });
const flag = (id) => steps.find((s) => s.id === id).with.ignoreLastBuildOnBranch === true;
Promise.all([false, flag('docs'), flag('argus')].map(select)).then((results) => {
  const names = { [a]: 'A', [b]: 'B' };
  const labels = results.map((r) => r.ancestorCommits.map((sha) => names[sha] ?? sha));
  assert.deepEqual(labels, [['B'], ['A'], ['A']], 'default/docs/argus baselines');
  console.log('baseline selection: default=B, docs=A, argus=A');
});
