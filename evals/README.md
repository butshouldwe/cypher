# CypherBench

CypherBench cases are **public, MIT-licensed examples** from merged Cypher pull
requests. Never use them as holdouts. “Hidden” means the runner keeps the tests
out of the task prompt and the candidate patch, not that the tests are private.
The benchmark makes no model calls and does not run in CI or ship on npm.

| Case | Component family | Source | Expected base failure |
| --- | --- | --- | --- |
| `pr-06` | Package exports | [#6][6] | Assertion |
| `pr-31` | Design tokens | [#31][31] | Assertion |
| `pr-69` | Theme | [#69][69] | Assertion |
| `pr-70` | Chat | [#70][70] | Assertion |
| `pr-71` | Maps | [#71][71] | Missing import |

[6]: https://github.com/butshouldwe/cypher/pull/6
[31]: https://github.com/butshouldwe/cypher/pull/31
[69]: https://github.com/butshouldwe/cypher/pull/69
[70]: https://github.com/butshouldwe/cypher/pull/70
[71]: https://github.com/butshouldwe/cypher/pull/71

## Run locally

Use a full clone with the historical commits, Git, Node 26+, and the
repository-pinned pnpm (12.30.1). Run from the repository root on a Unix host.
Cases with an install step use the revision's own lockfile; seed the pnpm store
first if you need an offline run. No new dependency is required.

```sh
node evals/runner.mjs verify all
node evals/runner.mjs verify pr-70
node evals/runner.mjs score pr-70 candidate.patch
```

`verify` runs the frozen tests on `baseSha` and `mergeSha`. It passes only if the
base fails for the declared reason and the merge passes. `score` applies a Git
patch (for example, `git diff --binary <base> <candidate>`) to `baseSha` and runs
the same tests. A zero-byte patch leaves the base unchanged. Use a patch relative
to the selected case's base, not the current checkout.

The CLI emits one JSON line per case. `verify` includes the revision, elapsed
seconds and result for each side it ran. Exit status is the highest code among
the rows; a timeout or killed process stops a multi-case run.

| Result | Exit | Scoring meaning |
| --- | --- | --- |
| `pass` | 0 | The expected number of tests ran and passed. |
| `fail` | 1 | An assertion or the case's matching import failed. In `score`, a rejected patch or a candidate-only prepare, collection or test error also fails. |
| `invalid` | 2 | No score: install failed, an oracle file was missing, no tests ran without a reported collection error, collection was incomplete, a process timed out or was killed, the report was unusable, or the base could not run the same step. |

`score` checks the clean base only when it needs to attribute an error.
A patch failure uses checkout as its base check. A prepare or test error checks
the same prepare step or test file. A base assertion or the case's matching
import error still shows that the test step ran. The JSON includes `baseCheck`
when that check runs. `failureKind` distinguishes `patch-failed`,
`prepare-failed`, `test-collection-error` and `test-error` from normal test
failures. `verify` does not reclassify setup or runner errors as failures.

The runner creates a fresh temporary checkout for each side and removes it after
the run. It ignores patch hunks for `evals/` and the exact test destinations,
stages the frozen files after setup, and tests only those files. It checks the
staged test bytes again before returning a score. This protects against direct
patch edits to the tests. **It is not a sandbox.** A patch can change executable
code and build or test configuration. Run only trusted patches here; use an
external sandbox without secrets for untrusted code.

## Add a case

Put `cases/<id>.json` next to the other cases and store each frozen test as
text (`*.txt`) under `__fixtures__/<id>/`. It only becomes a test file in the
historical checkout, where its imports resolve. The repository's
[MIT license](../LICENSE) covers these files. Choose only a public merged PR
cleared for public evaluation. Use the merge commit and its first parent.
Adapt only tests that distinguish the old and fixed behavior. Keep the case
focused on one change.

[case.schema.json](case.schema.json) defines format version 1. All fields in
this table are required unless marked optional.

| Field | Value |
| --- | --- |
| `schemaVersion` | `1` |
| `id` | Lowercase case slug, equal to the JSON filename without `.json` |
| `title` | Short case title |
| `sourcePr` | Full public Cypher PR URL |
| `baseSha`, `mergeSha` | Full 40-character Git SHAs, in that order |
| `componentFamily` | Family of the behavior under test |
| `taskPrompt` | The full problem and wanted behavior, not the solution. Name the paths and public exports a solution must provide. If tests sample a requirement, say that they sample it without naming the items. |
| `hiddenTestFiles` | List of `{source, target, expectedTests}`. `source` is relative to `evals/`; `target` is a new test path relative to the historical checkout. `expectedTests` counts actual tests in that file, including parameterized rows. |
| `commands` | Required `install`, `prepare` and `test` fields, described below |
| `captureDate` | UTC capture date, `YYYY-MM-DD` |
| `baseFailureKind` | `assertion` or `missing-import` |
| `missingImport` | Required for `missing-import`, otherwise optional for Node cases. Exact error `code` and literal `messageIncludes` substring for the expected target import error. |

- `commands.install` is an argument list run from the checkout root, or `null`
  if no install is needed. Use `pnpm install --frozen-lockfile` for installable
  dependencies; do not fetch a new runner version for a case.
- `commands.prepare` is an ordered list of `{cwd, argv}` build steps. Use `[]`
  when no build is needed. Commands are argument lists, not shell strings.
- `commands.test` is `{runner, cwd, timeoutMs}`. Use `node` for `node --test`
  or `vitest` for `pnpm exec vitest run` with the checkout's existing config.
  A `cwd` is repo-relative; `.` means the root. The per-file test timeout is
  in milliseconds (up to 180,000); other steps have a 180-second timeout.

Add the new case to the historical test list. Save a plausible partial fix as
`__fixtures__/<id>/shortcut.patch.txt`. The patch must satisfy an easy part of
the prompt and miss a requirement. Require it to apply and score `fail` for
the expected behavior, not because of a patch or setup error.

Run the manual controls before adding a case. A broken install or an unrelated
import error is not proof that the old code fails the test. An import failure
must match the declared Node error code and message; a fixture that should fail
by assertion does not need an import error declaration.

```sh
node --test evals/runner.test.mjs
node --test evals/history.test.mjs
node --test --test-name-pattern='empty patch' evals/history.test.mjs
```
