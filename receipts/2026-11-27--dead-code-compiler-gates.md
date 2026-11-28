---
slice: dead-code-compiler-gates
pr: 0
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - .fallowrc.jsonc
  - apps/argus-base-demo/package.json
  - apps/argus-base-demo/src/gallery.tsx
  - apps/argus-demo/src/gallery.tsx
  - apps/docs/.storybook/tailwind-built.css
  - apps/docs/.storybook/tailwind-source.css
  - apps/docs/.storybook/tailwind.css
  - apps/docs/package.json
  - eslint.config.mjs
  - package.json
  - packages/cypher/package.json
  - packages/cypher/src/components/expressive/animated-counter.tsx
  - packages/cypher/src/components/expressive/compare.tsx
  - packages/cypher/src/components/expressive/decrypted-text.tsx
  - packages/cypher/src/components/expressive/reveal.tsx
  - packages/cypher/src/components/expressive/scratch-to-reveal.tsx
  - packages/cypher/src/components/expressive/shader-canvas.tsx
  - packages/cypher/src/components/expressive/slot-text.tsx
  - packages/cypher/src/components/expressive/use-shake.ts
  - packages/cypher/src/components/idle/idle-stage.tsx
  - packages/cypher/src/components/idle/theatres/use-theatre-canvas.ts
  - packages/cypher/src/components/layout/box.tsx
  - packages/cypher/src/components/media/carousel.tsx
  - packages/cypher/src/components/media/lightbox-v2.tsx
  - packages/cypher/src/components/ui/data-table.tsx
  - packages/cypher/src/components/ui/text.tsx
  - packages/cypher/src/components/ui/theme-switcher.tsx
  - packages/cypher/src/diagrams/diagram-canvas.tsx
  - packages/cypher/src/diagrams/use-node-overrides.ts
  - packages/cypher/src/lib/live-props.ts
  - pnpm-lock.yaml
  - pnpm-workspace.yaml
  - receipts/2026-11-27--dead-code-compiler-gates.md
  - receipts/evidence/dead-code-compiler-gates/base-compiler-census.txt
  - receipts/evidence/dead-code-compiler-gates/base-compiler-control.txt
  - receipts/evidence/dead-code-compiler-gates/base-deadcode.txt
  - receipts/evidence/dead-code-compiler-gates/base-fallow-census.txt
  - receipts/evidence/dead-code-compiler-gates/base-lint.txt
  - receipts/evidence/dead-code-compiler-gates/compiler-clean.txt
  - receipts/evidence/dead-code-compiler-gates/compiler-planted.txt
  - receipts/evidence/dead-code-compiler-gates/compiler-restored.txt
  - receipts/evidence/dead-code-compiler-gates/deadcode-planted-visual.txt
  - receipts/evidence/dead-code-compiler-gates/deadcode-restored.txt
  - receipts/evidence/dead-code-compiler-gates/deadcode-visual-clean.txt
  - receipts/evidence/dead-code-compiler-gates/health-thresholds.txt
  - receipts/evidence/dead-code-compiler-gates/keyboard-base.txt
  - receipts/evidence/dead-code-compiler-gates/keyboard-pixels.txt
  - receipts/evidence/dead-code-compiler-gates/keyboard.txt
  - receipts/evidence/dead-code-compiler-gates/quality-summary.txt
  - receipts/evidence/dead-code-compiler-gates/quality-wiring.txt
  - receipts/evidence/dead-code-compiler-gates/version.txt
  - receipts/evidence/dead-code-compiler-gates/visual.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: version
    run: "env -u npm_config_globalconfig npm view fallow@latest version license --json"
    transcript: receipts/evidence/dead-code-compiler-gates/version.txt
  - name: base-lint
    run: "pnpm lint"
    transcript: receipts/evidence/dead-code-compiler-gates/base-lint.txt
  - name: base-deadcode
    run: "pnpm deadcode"
    transcript: receipts/evidence/dead-code-compiler-gates/base-deadcode.txt
  - name: base-fallow-census
    run: "\"$FALLOW_BIN\" dead-code --no-cache --format compact --fail-on-issues --fail-on-parse-error"
    transcript: receipts/evidence/dead-code-compiler-gates/base-fallow-census.txt
  - name: base-compiler-control
    run: "pnpm lint"
    transcript: receipts/evidence/dead-code-compiler-gates/base-compiler-control.txt
  - name: base-compiler-census
    run: "set -o pipefail; \"$ESLINT_BIN\" --config \"$ESLINT_CONFIG\" packages/cypher/src --format json | python3 -c 'import collections,json,os,sys; a=json.load(sys.stdin); pairs=[(os.path.relpath(f[\"filePath\"]),m[\"line\"],m[\"ruleId\"]) for f in a for m in f[\"messages\"] if str(m[\"ruleId\"]).startswith(\"react-hooks/\")]; print(\"Files analysed:\",len(a)); print(\"Compiler diagnostics:\",len(pairs)); print(dict(sorted(collections.Counter(r for _,_,r in pairs).items()))); print(*(f\"{p}:{n}: {r}\" for p,n,r in pairs),sep=\"\\n\"); assert len(pairs)==18'"
    transcript: receipts/evidence/dead-code-compiler-gates/base-compiler-census.txt
  - name: deadcode-visual-clean
    run: "set -o pipefail; pnpm deadcode 2>&1 | python3 -c 'import os,sys; print(sys.stdin.read().replace(os.getcwd()+\"/\", \"\"), end=\"\")'"
    transcript: receipts/evidence/dead-code-compiler-gates/deadcode-visual-clean.txt
  - name: deadcode-planted-visual
    run: "set -o pipefail; pnpm deadcode 2>&1 | python3 -c 'import os,sys; print(sys.stdin.read().replace(os.getcwd()+\"/\", \"\"), end=\"\")'"
    transcript: receipts/evidence/dead-code-compiler-gates/deadcode-planted-visual.txt
  - name: deadcode-restored
    run: "set -o pipefail; pnpm deadcode 2>&1 | python3 -c 'import os,sys; print(sys.stdin.read().replace(os.getcwd()+\"/\", \"\"), end=\"\")'"
    transcript: receipts/evidence/dead-code-compiler-gates/deadcode-restored.txt
  - name: compiler-clean
    run: "set -o pipefail; pnpm lint 2>&1 | python3 -c 'import os,sys; print(sys.stdin.read().replace(os.getcwd()+\"/\", \"\"), end=\"\")'"
    transcript: receipts/evidence/dead-code-compiler-gates/compiler-clean.txt
  - name: compiler-planted
    run: "set -o pipefail; pnpm lint 2>&1 | python3 -c 'import os,sys; print(sys.stdin.read().replace(os.getcwd()+\"/\", \"\"), end=\"\")'"
    transcript: receipts/evidence/dead-code-compiler-gates/compiler-planted.txt
  - name: compiler-restored
    run: "set -o pipefail; pnpm lint 2>&1 | python3 -c 'import os,sys; print(sys.stdin.read().replace(os.getcwd()+\"/\", \"\"), end=\"\")'"
    transcript: receipts/evidence/dead-code-compiler-gates/compiler-restored.txt
  - name: quality-wiring
    run: "set -e; git grep -A2 -n -F \"run: pnpm lint\" -- .github/workflows/quality.yml; node -e 'const {scripts}=require(\"./package.json\"); for(const k of [\"lint\",\"lint:compiler\",\"deadcode\"]) console.log(`${k}: ${scripts[k]}`)'"
    transcript: receipts/evidence/dead-code-compiler-gates/quality-wiring.txt
  - name: quality-summary
    run: "python3 \"$SUMMARY_PROBE\""
    transcript: receipts/evidence/dead-code-compiler-gates/quality-summary.txt
  - name: visual
    run: "pnpm run visual:check --base 3264d2f5be2abf75e1d6717223d58c1310fbb20b"
    transcript: receipts/evidence/dead-code-compiler-gates/visual.txt
  - name: keyboard
    run: "node \"$KEYBOARD_PROBE\""
    transcript: receipts/evidence/dead-code-compiler-gates/keyboard.txt
  - name: keyboard-base
    run: "node \"$KEYBOARD_PROBE\""
    transcript: receipts/evidence/dead-code-compiler-gates/keyboard-base.txt
  - name: keyboard-pixels
    run: "set -e; cmp base-theme-switcher-focus-390.png theme-switcher-focus-390.png; cmp base-theme-switcher-focus-1200.png theme-switcher-focus-1200.png; sha256sum base-theme-switcher-focus-390.png theme-switcher-focus-390.png base-theme-switcher-focus-1200.png theme-switcher-focus-1200.png"
    transcript: receipts/evidence/dead-code-compiler-gates/keyboard-pixels.txt
  - name: health-thresholds
    run: "python3 -c 'import json; from pathlib import Path; expected={(\"apps/docs/visual/run.mjs\",\"compareRevisions\"),(\"scripts/lint-changed.mjs\",\"collect\"),(\"scripts/lint-changed.mjs\",\"main\")}; reports=[json.loads(Path(p).read_text())[\"findings\"] for p in (\"fallow-health.json\",\"fallow-health-head.json\")]; old,new=({(i[\"path\"],i[\"name\"]) for i in r} for r in reports); assert old-new==expected and not new-old; print(\"Advisory findings:\", *(len(r) for r in reports)); print(*sorted(expected),sep=\"\\n\")'"
    transcript: receipts/evidence/dead-code-compiler-gates/health-thresholds.txt
---

## Interpretation

Target: `butshouldwe/cypher`. Adds the two blocking code-health checks in D15.
The source base is `3264d2f5be2abf75e1d6717223d58c1310fbb20b`. This is linting,
not enabling React Compiler transforms or changing any published API.

## Decision

- Pins Fallow 3.50.0 (MIT), the registry's latest stable release at build time,
  and its platform packages. The release-age exceptions are exact versions;
  the lockfile records integrity and the install verifies the native binary.
- Runs `fallow dead-code --fail-on-issues --fail-on-parse-error` through
  `pnpm deadcode`. There is no count allowance or inherited-findings baseline:
  actual dead files, demo type exports and dependencies were removed. Names
  loaded by configuration are declared as support entry points or exact
  dependency exceptions. Published entry-point exports are not treated as dead
  just because there is no in-repo consumer. Drops the broken `knip` script.
- The visual runner, its logic check, the Oxlint configs, manual theme emitters
  and publish checker are not dead. Fallow 3.50.0 already recognizes
  `@effect/tsgo` and `ultracite`; both remain installed. Keeps the established
  Storybook build dependency even though stories import Cypher source by path.
- Complexity and duplication are not dead-code findings. They are not gates in
  this slice. The three named orchestration functions have per-function health
  thresholds at the measured base values (CRAP is inclusive, so its ceilings
  are one higher). Other functions retain the tool defaults. This avoids
  refactoring revision lifecycle or lint comparison logic in a lint-wiring change.
- ESLint 10.15.0 and `eslint-plugin-react-hooks` 7.1.1 apply only the upstream
  `recommended-latest` Compiler rules to JS/TS under `packages/cypher/src`, as
  errors. The Babel parser reads JSX and TypeScript syntax without a TypeScript
  compiler API or source transforms. The existing Oxlint policy, including the
  two original Hooks rules, remains in place.
- Compiler census: 18 original diagnostics; fixed five render-time ref writes
  by moving them to layout effects, and fixed the theme switcher's declaration
  order. The other 12 original diagnostics remain suppressed on their exact
  lines. Fixing declaration order exposed one additional diagnostic, the
  existing saved-theme synchronization effect, which also has a line-level
  suppression. Final: 6 fixed, 13 active suppressions (19 seen over both
  passes), and no outstanding diagnostics. Each suppression describes the
  timing, state or library behavior a rewrite would change. Existing
  Oxlint-only directives now use the Oxlint spelling.

## Invariants

- Clean checkout lint exits zero; an unused non-entry export blocks Fallow.
  probe: `pnpm deadcode`
- Compiler checks start from the package source root; no other workspace moves
  to ESLint and a new Compiler diagnostic blocks the root lint command.
  probe: `pnpm lint:compiler`

## Verification

The unchanged Quality job runs `pnpm lint`, with `LINT_BASE` set to the pull
request base or prior push SHA. Root lint invokes the changed-file Oxlint
check, workspace lint tasks, `pnpm lint:compiler`, and `pnpm deadcode`, in that
order. `quality-wiring.txt` shows the job and actual script definitions.

The planted controls use isolated copies. The unused export
`unusedGateSentinel` was appended to `apps/docs/visual/core.mjs`, a reached
non-entry module. The
Compiler plant changed the Compare slider's `aria-valuenow` from `value` to
`valueRef.current` inside render. Both fail by their own diagnostic and pass
again after restoring the file, rather than relying on a build or parse error.
The base lint path did not block the Compiler plant: Oxlint warned and exited
zero. Its dead-code alias could not start without an installed binary.
Using the new binary against the untouched base reports 31 raw dead-code
findings; after resolving real dead code and declaring tool entry points,
the unplanted candidate reports zero. The visual harness test and runner
are explicitly reachable under the blocking check.

- `pnpm lint`: zero new Oxlint errors or warnings on the clean candidate;
  both added commands exit zero. The planted export and ref read each exit
  one with the expected diagnostic, and both restored copies exit zero.
- Frozen install, format, typecheck (1,600 resolved Cypher files), tests
  (2,411 Cypher tests), package size budgets, publish check, and both affected
  Storybook builds pass. The release, changed-file lint and theme-contract
  regression suites pass 113 tests. The visual harness logic checks pass.
  `quality-summary.txt` excerpts the recorded commands and their results.
- `pnpm run visual:check --base 3264d2f5be2abf75e1d6717223d58c1310fbb20b`
  compared 57 stories in 10 themes from implementation commit
  `7f1ae94a879523ecd8d16c4e8ddec74b3c18b99f`: 570 comparisons, zero changed
  pixels. No visual changes to review. The install and build used the
  revision-specific lockfiles in disposable checkouts.
- At 390 and 1200 CSS px, Chromium Tab reaches the compact Theme Switcher,
  the focus ring is visible, and Enter selects Daydream. Head and base
  screenshots are byte-identical at each width. The full picker overflows
  in the 390 px story on both revisions; it is not changed here.
- The configured hook is invoked directly, without sending refs to a remote:
  `git hook run --to-stdin=/dev/null pre-push -- github "$PWD"`. Its final-head
  transcript is kept separately so the receipt does not need to contain its
  own commit hash. The visual and keyboard implementation captures predate
  this evidence-only commit. Paths in public transcripts are relative or
  redacted; raw logs and screenshots are retained with the handoff.

## Accepted risks

- The line-level suppressions preserve behavior on code paths that would need a
  redesign to compile. This does not claim the library compiles with React
  Compiler enabled. Stale suppressions are errors in the lint command.
- Fallow emits a non-blocking malformed entry-glob warning from its extraction
  of the existing workflow's JSON header. No repository entry uses that glob.
- The dead-code graph cannot see external consumers or dynamic tool loading;
  keep the named support roots and dependency exceptions specific to actual
  consumers. No repository-wide dead-code baseline is maintained.

## Confidence

The local real-tool controls show both gates are blocking and name their
findings. The committed Quality wiring executes the same lint command. Hosted
CI and visual publication were not run as part of this local verification.

## Reviewer Guidance

Review the support entries and exact tool dependencies for reachability, and
check that layout-effect updates preserve committed callbacks and diagram
bounds without exposing writes from renders that React discards. Compiler
suppressions should not mask changes to unrelated lines or rules.
