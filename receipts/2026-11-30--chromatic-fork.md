---
slice: chromatic-fork
pr: 0
repository: butshouldwe/cypher
created: 2026-11-30
files:
  - .fallowrc.jsonc
  - .github/workflows/chromatic-argus-pr.yml
  - .github/workflows/chromatic-argus.yml
  - .github/workflows/chromatic-pr-publish.yml
  - .github/workflows/chromatic-pr.yml
  - .github/workflows/chromatic.yml
  - .github/workflows/quality.yml
  - apps/docs/package.json
  - apps/docs/scripts/chromatic-baseline.cjs
  - pnpm-lock.yaml
  - receipts/2026-11-30--chromatic-fork.md
  - receipts/evidence/chromatic-fork/actionlint.txt
  - receipts/evidence/chromatic-fork/boundary.txt
  - scripts/check_chromatic_gates.py
  - scripts/chromatic_pr.py
  - scripts/test_chromatic_gates.py
  - scripts/test_chromatic_pr.py
depends_on: []
supersedes: []
gate_config:
  - .github/workflows/chromatic-argus-pr.yml
  - .github/workflows/chromatic-argus.yml
  - .github/workflows/chromatic-pr-publish.yml
  - .github/workflows/chromatic-pr.yml
  - .github/workflows/chromatic.yml
  - .github/workflows/quality.yml
probes:
  - name: boundary
    run: "python3 -B -m unittest discover -s scripts -p 'test_chromatic*.py'"
    transcript: receipts/evidence/chromatic-fork/boundary.txt
  - name: actionlint
    run: actionlint .github/workflows/chromatic*.yml .github/workflows/quality.yml
    transcript: receipts/evidence/chromatic-fork/actionlint.txt
---

## Interpretation

D10 applies the same two-step Chromatic path to fork and same-repository PRs.
This slice stops at a local commit; hosted fork and draft canaries run after
merge. Main pushes still update each project's accepted baseline as before.

## Decision

Both PR workflows build the actual head, not the synthetic merge commit.
The Argus path filter is unchanged. Draft builds skip the entire job; no
package cache is shared with the publisher. The publisher only runs on a
successful PR build completion and checks out the default-branch commit.
It selects the run-attempt artifact by the workflow path and run ID, checks
the ZIP size and digest, and writes only regular files into runner temp.
The PR API must confirm an open, non-draft PR in this repository with the
same head SHA, branch and repository ID as the run. If the run lacks GitHub's
PR association, the API must resolve the fork's head to one open PR.
After API validation, the publisher fetches only `refs/pull/<number>/head`
from the trusted checkout's origin, with hooks and submodule recursion off.
It compares `FETCH_HEAD` to the verified SHA before moving detached `HEAD`.
No PR tree replaces the trusted worktree, index, or Git configuration.

The static checker parses complete YAML using the existing locked `yaml`
version, now declared directly in the private docs workspace. It compares
the whole publisher job and each step against an allowlist, including full
commands, environment, and action inputs. Parsing runs only in the local
and Quality test paths, not in the privileged publisher.

Chromatic's [GitHub Actions guide][actions] describes the public-token fork
option; this slice does not use it. The [CLI][cli] and [configuration][config]
docs describe the Git overrides. At pinned v18.15.3, the [action manifest][pin]
and [event handler][handler] confirm `projectToken`, `storybookBuildDir`,
`chromaticSha`, `branchName`, `repositorySlug`, `exitZeroOnChanges`, and
`junitReport`. The handler maps the three Git inputs to `CHROMATIC_SHA`,
`CHROMATIC_BRANCH`, and `CHROMATIC_SLUG`, and uses the fork slug for direct
PR events. The publisher passes that same head identity explicitly because
the `workflow_run` handler otherwise uses the base repository slug.
Both publisher actions set `ignoreLastBuildOnBranch: true`. The [action
manifest][pin] declares it at `action.yml:53–55`, and the [event handler][handler]
reads and parses it at `action-src/main.ts:11–25,118,185`. The CLI resolves it
in [`gitInfo.ts:270–275`][git-info] and skips seeding from the latest named-branch
build in [`getParentCommits.ts:264–268`][parents]. That build is looked up by
branch name (line 16), so a fork branch named `main` could otherwise seed a
non-ancestor upstream build. The static checker requires the option for both
PR publishers. The trusted main-push workflows do not set it.

[actions]: https://www.chromatic.com/docs/github-actions/
[cli]: https://www.chromatic.com/docs/cli/#chromatic-git-options
[config]: https://www.chromatic.com/docs/configure/
[pin]: https://github.com/chromaui/action/blob/v18.15.3/action.yml
[handler]: https://github.com/chromaui/chromatic-cli/blob/v18.15.3/action-src/main.ts
[git-info]:
  https://github.com/chromaui/chromatic-cli/blob/v18.15.3/node-src/tasks/gitInfo.ts
[parents]:
  https://github.com/chromaui/chromatic-cli/blob/v18.15.3/node-src/git/getParentCommits.ts

## Invariants

- PR workflow token references and publisher trust-boundary drift are rejected.
  probe: `python3 -B scripts/check_chromatic_gates.py`
- The publisher rejects invalid archive paths, stale or draft PR identity,
  a changed fetched ref and digest mismatches before emitting action inputs.
  The CLI's HEAD walk uses verified PR ancestry without changing files or index.
  probe: `python3 -B -m unittest discover -s scripts -p 'test_chromatic*.py'`

## Verification

Base `3cfa3b6f1ef4cd301cd695a85321bf716beab4ab`: the new check identified both
one-step PR workflows as referencing Chromatic secrets. Parsed YAML matches
both baseline workflows exactly after removing their `pull_request` event.

- The ten focused tests and all 59 Python tests passed. The reviewed
  `f922592c0c062d4564bd9221857aa06327c5ebae` publisher's Git walk returned the
  main-only commit in the divergent-history fixture and did not reject a
  moved PR ref. With the fix, it sees the PR head and the shared ancestor;
  `git diff` verifies the trusted index and worktree are unchanged.
- The previous checker accepted both a YAML command continuation and an
  unexpected `NODE_OPTIONS` assignment. The parsed checker rejects both,
  plus workflow defaults, a command directory, unknown action inputs,
  PR checkout refs, Node/npm/pnpm commands, and misplaced secrets.
- The offline v18.15.3 selector probe uses real Git history (main `A→B`,
  fork `A→F`) with simulated API results. With the workflow from
  `b389dc3b6f81a7bc90e84a0969ce078e1cb727f5`, both steps selected B (exit 1).
  With the amended workflow, both select shared ancestor A (exit 0). Removing
  the option from either step separately is rejected by the checker.
  The test loads the selector from the pinned CLI bundle; strict rejection
  handling makes a failed assertion exit nonzero despite the CLI's handler.
- Actionlint 1.7.7 (the repository's prior pin) passed the six changed workflows
  with ShellCheck enabled. The release archive matched its published checksum.
- `pnpm install --frozen-lockfile` and both existing Storybook build commands
  passed. The workflow staging commands packaged the actual static outputs;
  the publisher unpacked 747 docs files and 92 Argus files from local ZIPs.
- Local lint, format, typecheck, tests, size and publish checks passed, along
  with the release/lint regressions, generated outputs, theme contract and 49
  privacy tests. The app typecheck resolved 1,599 files.

## Accepted risks

- No hosted run or Chromatic upload was made. The canary must prove the app
  reports to the fork PR head, not to the base workflow commit. Include a
  branch whose name matches the base branch and check both projects.
- The v18.15.3 CLI's ancestry probe uses `git rev-list HEAD`. Its config
  lookup reads `chromatic.config.json` (or its JSONC/JSON5 variants) in the
  trusted current directory; package resolution also uses the filesystem.
  The CLI can hash the index/worktree delta against HEAD as uncommitted
  changes. The fixture proves both remain trusted, not that the hash is
  empty. TurboSnap stays off. The hosted canary must still verify the selected
  baseline and CI result on divergent histories.
- This is a guard for the committed workflow shape, not a general YAML security
  scanner or a restriction on users who can edit trusted workflow definitions.

## Confidence

Local execution covered admission, staging, extraction and static boundaries.
GitHub event contents for a real fork and Chromatic status delivery are pending
hosted verification.

## Reviewer Guidance

Review the checkout ref, fetched objects, artifact location, and action inputs
as separate paths. Only detached HEAD moves after validation.
The canary should verify a draft produces no artifact, a ready PR publishes the
expected project at its exact head, and the publish logs never build Storybook.
