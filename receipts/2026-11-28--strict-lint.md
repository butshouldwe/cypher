---
slice: strict-lint
pr: 0
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - .github/workflows/quality.yml
  - CONTRIBUTING.md
  - package.json
  - packages/argus-base/.oxlintrc.json
  - packages/argus-base/oxlint.config.ts
  - packages/argus-base/package.json
  - packages/cypher/.oxlintrc.json
  - packages/cypher/oxlint.config.ts
  - packages/cypher/package.json
  - pnpm-lock.yaml
  - receipts/2026-11-28--strict-lint.md
  - receipts/evidence/strict-lint/fork-install.txt
  - receipts/evidence/strict-lint/gate-tests.txt
  - receipts/evidence/strict-lint/lint-all.txt
  - receipts/evidence/strict-lint/planted-finding.txt
  - receipts/evidence/strict-lint/replay.txt
  - scripts/lint-changed.mjs
  - scripts/lint-changed.test.mjs
  - scripts/oxlint-library.mts
depends_on: []
supersedes: []
gate_config:
  - .github/workflows/quality.yml
probes:
  - name: fork-install
    run: "set -euo pipefail; temp=$(mktemp -d); trap 'rm -rf \"$temp\"' EXIT; git clone --quiet --shared --no-tags . \"$temp/clone\"; mkdir \"$temp/home\"; cd \"$temp/clone\"; env -i PATH=\"$PATH\" HOME=\"$temp/home\" TERM=dumb CI=true TURBO_TELEMETRY_DISABLED=1 npm_config_userconfig=/dev/null npm_config_globalconfig=/dev/null npm_config_registry=https://registry.npmjs.org/ LINT_BASE=de5a51a0b1f31e53d4ff4744b323e32914c389ee bash -ec 'pnpm config get registry; pnpm install --frozen-lockfile; git diff --exit-code -- pnpm-lock.yaml; node --test scripts/lint-changed.test.mjs; pnpm lint; pnpm format:check' 2>&1 | sed \"s|$temp|<temporary-directory>|g\""
    transcript: receipts/evidence/strict-lint/fork-install.txt
  - name: gate-tests
    run: "node --test --test-reporter=tap scripts/lint-changed.test.mjs"
    transcript: receipts/evidence/strict-lint/gate-tests.txt
  - name: lint-all
    run: "set -eu; temp=$(mktemp -d); trap 'rm -rf \"$temp\"' EXIT; git clone --quiet --shared --no-tags . \"$temp/clone\"; cd \"$temp/clone\"; export TERM=dumb NO_COLOR=1 CI=true TURBO_TELEMETRY_DISABLED=1 npm_config_userconfig=/dev/null npm_config_globalconfig=/dev/null npm_config_registry=https://registry.npmjs.org/; pnpm install --frozen-lockfile >\"$temp/install.log\" 2>&1 || { cat \"$temp/install.log\"; exit 2; }; rc=0; pnpm lint:all >\"$temp/lint.log\" 2>&1 || rc=$?; awk '/^packages\\/(cypher|argus-base) lint:all:.*:[0-9]+:[0-9]+: (warning|error) / { count[$1, ($0 ~ /: error / ? \"error\" : \"warning\")]++ } /lint:all: Failed|recursive run.*failed in/ { print } END { for (i = 1; i <= 2; i++) { pkg = i == 1 ? \"packages/cypher\" : \"packages/argus-base\"; if (!count[pkg, \"error\"]) exit 2; printf \"%s: %d errors, %d warnings\\n\", pkg, count[pkg, \"error\"], count[pkg, \"warning\"] } }' \"$temp/lint.log\" || { cat \"$temp/lint.log\"; exit 2; }; exit \"$rc\""
    transcript: receipts/evidence/strict-lint/lint-all.txt
  - name: planted-finding
    run: "set -eu; unset LINT_BASE; export npm_config_userconfig=/dev/null npm_config_globalconfig=/dev/null TURBO_FORCE=true TURBO_TELEMETRY_DISABLED=1 TERM=dumb NO_COLOR=1; file=packages/cypher/src/lint-probe.ts; test ! -e \"$file\"; trap 'rm -f \"$file\"' EXIT; printf \"export const isText = (input: unknown) => typeof input === 'string';\\n\" > \"$file\"; rc=0; pnpm lint || rc=$?; printf \"Planted file exit: %s\\n\" \"$rc\"; test \"$rc\" -eq 1; rm \"$file\"; pnpm lint"
    transcript: receipts/evidence/strict-lint/planted-finding.txt
  - name: replay
    run: "set -eu; root=$PWD; base=de5a51a0b1f31e53d4ff4744b323e32914c389ee; temp=$(mktemp -d); tree=$temp/tree; trap 'if [ -d \"$tree\" ]; then git worktree remove --force \"$tree\"; fi; rm -rf \"$temp\"' EXIT; for sha in $(git rev-list --first-parent -n 10 \"$base\"); do git worktree add --quiet --detach \"$tree\" \"$sha\"; ln -s \"$root/node_modules\" \"$tree/node_modules\"; for pkg in cypher argus argus-base tokens; do ln -s \"$root/packages/$pkg/node_modules\" \"$tree/packages/$pkg/node_modules\"; done; cp packages/cypher/oxlint.config.ts \"$tree/packages/cypher/\"; cp packages/argus-base/oxlint.config.ts \"$tree/packages/argus-base/\"; cp scripts/oxlint-library.mts \"$tree/scripts/\"; printf '%s\\n' '*' > \"$temp/excludes\"; export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.excludesFile GIT_CONFIG_VALUE_0=\"$temp/excludes\"; git -C \"$tree\" diff --exit-code HEAD --; test -z \"$(git -C \"$tree\" ls-files --others --exclude-standard)\"; git show -s --format=\"%h %s\" \"$sha\"; rc=0; (cd \"$tree\" && LINT_BASE=\"$sha^\" node \"$root/scripts/lint-changed.mjs\") >\"$temp/run.log\" 2>&1 || rc=$?; if [ \"$rc\" -gt 1 ]; then cat \"$temp/run.log\"; exit \"$rc\"; fi; awk '/^Lint delta:/ { print; seen++ } /: error / { split($0, fields, \":\"); errors[fields[1]]++ } END { for (path in errors) print errors[path], path; if (seen != 1) exit 2 }' \"$temp/run.log\"; printf \"Gate exit: %s\\n\" \"$rc\"; git worktree remove --force \"$tree\"; done"
    transcript: receipts/evidence/strict-lint/replay.txt
---

## Interpretation

Cypher and Argus Base adopt `@butshouldwe/oxlint-config@0.3.0` from npm.
Both previously ran the same Oxlint policy. The existing required Quality job
keeps its name and runs the changed-file gate with the PR base SHA (or the
previous push SHA). Other workspace lint tasks and library source are unchanged.

Base: `de5a51a0b1f31e53d4ff4744b323e32914c389ee`.

## Decision

Use a merge-base comparison, not whole-file blocking or a static allowlist. The
pre-edit census identified 281 Cypher files with errors. Seven of the 19 merged
PRs in the 30-day window touched 25 distinct error-bearing files; only three
were touched repeatedly. Cleaning just those hotspots would still leave other
PRs paying for inherited debt.

Changes to package sources, lint and project configuration, or any deletion
select both strict-lint packages. The comparison counts findings across each
full package, including unchanged callers and importers. It matches by path
(following Git-detected renames), severity, rule, message and the bytes Oxlint
labels. Moving a finding down a file does not make it new; a second occurrence
increases the count. Warnings remain advisory.

An explicit `LINT_BASE` takes precedence and fails closed if unusable. Without
it, the gate ignores missing or unrelated `main` refs for configured remotes
and chooses the merge base that descends from all others. If there is no
qualifying base, the command asks for `LINT_BASE` and exits 2.

## Invariants

- The real gate distinguishes new from inherited findings, handles renames,
  deletions, non-source files and empty diffs, and catches type-aware regressions
  in unchanged files. It rejects invalid explicit bases and finds a valid base
  with an unrelated `origin` and a canonical remote named `github`.
  probe: `node --test scripts/lint-changed.test.mjs`

## Verification

The five transcripts under `receipts/evidence/strict-lint/` show the real
fixtures, planted error and recovery, historical replay, npm-only install,
and full lint census. The planted `typeof` file produces two new errors and
exit 1; removing it restores exit 0. No runtime UI changed.

The previous script missed the new `no-floating-promises` error when only a
callee became async. The repaired gate exits 1 and names the unchanged caller.
Deleting an imported module reports `TS2307` in the unchanged importer, and a
`tsconfig`-only change that redirects a call to an async export reports
`no-floating-promises`. A separate lint-config-only fixture confirms that
changing a rule from off to error can introduce a finding in unchanged code.

For PR #24's changed-file set, the old and new gate both exited 0. Median
wall time over three alternating runs on one checkout was **9.03 s before,
10.04 s after** (gate only; installed tree, no install or build in either
timing). The new gate lints both packages on both sides to see indirect effects.

The replay applies the current lint policy to each squash-merge tree against
its first parent. The policy files overlaid for replay are excluded from the
changed-file sets. There were **0 inherited-debt blocks**, 9 passes, and 1
block for 23 new errors in three new files. The source paths with errors are
listed in the replay transcript.

| PR | New errors | New warnings | Inherited findings |
| --- | ---: | ---: | ---: |
| #24 | 0 | 0 | 3129 |
| #23 | 0 | 63 | 3066 |
| #21 | 23 | 54 | 2990 |
| #22 | 0 | 0 | 0 |
| #20 | 0 | 0 | 2992 |
| #18 | 0 | 0 | 2992 |
| #17 | 0 | 5 | 2987 |
| #16 | 0 | 0 | 0 |
| #15 | 0 | 0 | 0 |
| #13 | 0 | 0 | 2987 |

`oxlint --print-config src/index.ts` from each package showed that the 87
active React (including Compiler and Hooks), import, Vitest, and JSX a11y
rule severities were identical before and after, with no new active rules in
those families. For example, `import/no-cycle` remains `deny` and
`jsx_a11y/alt-text` remains `warn` in both packages.

A clean clone with an empty home, stripped environment and only the npm
registry runs frozen installation and the Quality lint commands with no
credentials. The lockfile is unchanged. No live fork workflow was exercised:
forking is disabled while the repository is private.

## Accepted risks

- This is a regression check for ordinary changes, not an adversarial boundary.
  Identical findings in one file can trade places; a rewritten labeled span
  may count as new. Both trees use the same installed toolchain and workspace
  dependencies, not historical installs. Each uses its own strict lint policy
  where available. When the base predates adoption, both use the head policy.
- Full lint deliberately returns exit 1 for existing errors. Run the census
  before builds: generated declarations can change type-aware findings.

## Confidence

The negative controls show that the gate blocks on new findings, not just on
paths being touched. The replay supports the migration choice; it does not
establish that every future changed-file set will have no false positive.

## Reviewer Guidance

Check the merge-base selection, rename mapping and diagnostic count semantics.
The offline fixture suite also covers explicit base failure and remote fallback.
Review the first real fork run once forking is enabled.

## Burn-down plan

The clean-install census found 1,156 errors in Cypher and 196 in Argus Base.
The fixes are separate follow-up bites, in this order; warnings stay advisory.

| Follow-up | Cypher | Argus Base | Total |
| --- | ---: | ---: | ---: |
| Source, then non-test tooling and config | 411 + 30 | 50 | 491 |
| Stories | 68 | 0 | 68 |
| Tests and test setup | 647 | 146 | 793 |

The Cypher test slice includes four `vi.mock` calls and no `vi.doMock` calls.
Replace those with real interfaces or faithful test implementations; do not
add a lint exception. Re-measure each slice at its base.
