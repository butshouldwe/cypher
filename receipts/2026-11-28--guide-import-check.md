---
slice: guide-import-check
pr: 0
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - apps/docs/package.json
  - apps/docs/src/GettingStarted.mdx
  - apps/docs/src/Themes.mdx
  - apps/docs/src/check-guide-imports.mjs
  - apps/docs/src/check-guide-imports.test.mjs
  - receipts/2026-11-28--guide-import-check.md
  - receipts/evidence/guide-import-check/base.txt
  - receipts/evidence/guide-import-check/export-map.txt
  - receipts/evidence/guide-import-check/final-imports.txt
  - receipts/evidence/guide-import-check/name.txt
  - receipts/evidence/guide-import-check/quality-test.txt
  - receipts/evidence/guide-import-check/replay.py
  - receipts/evidence/guide-import-check/subpath.txt
  - receipts/evidence/guide-import-check/syntax.txt
  - receipts/evidence/guide-import-check/visual.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: base-replay
    run: python3 receipts/evidence/guide-import-check/replay.py base
    transcript: receipts/evidence/guide-import-check/base.txt
  - name: corrected-guides
    run: node apps/docs/src/check-guide-imports.mjs
    transcript: receipts/evidence/guide-import-check/final-imports.txt
  - name: nonexistent-name
    run: python3 receipts/evidence/guide-import-check/replay.py name
    transcript: receipts/evidence/guide-import-check/name.txt
  - name: nonexistent-subpath
    run: python3 receipts/evidence/guide-import-check/replay.py subpath
    transcript: receipts/evidence/guide-import-check/subpath.txt
  - name: syntax-error
    run: python3 receipts/evidence/guide-import-check/replay.py syntax
    transcript: receipts/evidence/guide-import-check/syntax.txt
  - name: missing-export-map
    run: python3 receipts/evidence/guide-import-check/replay.py export-map
    transcript: receipts/evidence/guide-import-check/export-map.txt
  - name: quality-test
    run: pnpm test
    transcript: receipts/evidence/guide-import-check/quality-test.txt
  - name: story-captures
    run: pnpm run visual:check --base 2718c4f6b2c8868cd693f5a177c523b778d512f9
    transcript: receipts/evidence/guide-import-check/visual.txt
---

## Interpretation

Check the top-level Storybook guides against the published Cypher import contract. Fix
copyable examples without changing package exports, required checks, or workflows.
The package README, homepage, and other documentation are outside this change.

## Decision

The gate uses Storybook's MDX parser for source locations, inline ESM, and fences;
Babel parses fenced JavaScript and TypeScript. HTML examples must be static,
JSX-compatible markup. Unsupported or missing fence languages fail instead of opting
out. Node resolves the real package export map and the checker verifies that its
target exists. The TypeScript checker reads built declarations for named imports,
including aliases, re-exports, and type-only bindings. No new dependencies are needed.
Only `react` (peer dependency) and `Meta` from `@storybook/addon-docs/blocks` (guide
registration) are allowlisted. No guide code is executed.

In Getting Started, use `/ui` for `Button`, `Card`, `Text`, and `ThemeSwitcher`; use
`/layout` for `Container` and `Section`, and `/styles.css` for the stylesheet. The
switcher example uses `variant="compact"`, which cycles themes on a single button.
Both guides use `/theme` for `switchTheme`. The untagged file inventory was not code;
a Markdown list preserves its content without exempting unparseable fences.

## Invariants

- The docs test task checks every top-level MDX guide and exits nonzero on unknown
  import specifiers, missing named exports, or unreadable syntax or export metadata.
  probe: `pnpm test --filter=@cypher/docs`

## Verification

Base: `2718c4f6b2c8868cd693f5a177c523b778d512f9`. The checker on the original
guide bytes exited 1 with seven findings: all five old import sites, the nonexistent
`ThemeToggle` on the same line as the first one, and the untagged file inventory.
The corrected guides exit 0: six guides, five fences, zero findings. Each disposable
control starts green, exits 1 with the named diagnostic, and goes green on revert:
`NoSuchGuideExport`, `/no-such-guide-entry`, malformed TSX (`BrokenGuideSnippet`),
and missing `exports`. The checker runs through the docs package test in the
nonexistent-name control.

`.github/workflows/quality.yml` already runs `pnpm test` (line 86). The local replay
showed `pnpm test` → `turbo test` → the docs test task, with a cache miss and the guide
checker output. Twelve Turbo tasks succeeded, and the docs suite passed all 14 tests,
including 12 import-check tests. No workflow changed.

| Gate | Result |
| --- | --- |
| `pnpm lint` with the base pinned | 0 new errors, 0 new warnings; 3,131 inherited findings |
| `pnpm deadcode` | 18 exact roots match tsdown; no dead-code issues |
| `pnpm format:check` | exit 0 |
| `pnpm typecheck` | 10/10 tasks successful |
| `pnpm test` | 12/12 tasks successful; includes the story accessibility suite |
| `pnpm -C packages/cypher size` | exit 0, existing budgets pass |
| `pnpm publish:check` | 11/11 tasks successful; local packaging checks only |
| `pnpm -C apps/docs build` | Storybook build succeeded |
| `pnpm run visual:check --base <base>` | 57 eligible, 57 affected, 570 compared; zero pixel differences (exit 0) |

The scoped visual harness captures eligible stories rather than the Markdown docs
pages. Separate before/after Chromium captures cover both changed guides at 390 and
1200 CSS px, with `core` and `cypher` toolbar settings and reduced motion. The
Storybook index stayed at 145 docs entries. Themes changes only the source string in
its snippet (990 desktop / 307 phone pixels; no size change). Getting Started changes
import text, adds one import line, renders the file inventory as a list, and shows the
compact switcher example. Those changes reflow content below the snippets (115,825
desktop / 79,051 phone pixels). No component rendering changed. Evidence is in the
before/after screenshot bundle under `base/` and `head/`. In all eight head views,
Tab reached the focus-visible Copy button and Enter put the corrected import on the
clipboard. axe found no serious or critical violations; the unchanged Themes table
has one minor empty-header finding.

## Accepted risks

- The gate checks module paths and explicit imported bindings, not whole-program type
  correctness, runtime property access, or the behavior of examples. Literal dynamic
  imports check the module specifier only. New fence languages need a parser before
  use. Arbitrary HTML scripts and CommonJS imports are not accepted as examples.
- The Themes comparison table already overflows the 390 px viewport on both
  revisions. This change does not alter that table.
- No remote CI or Chromatic publication was performed; local comparison is not
  Chromatic approval.

## Confidence

The same checker catches each original import site and the disposable regressions.
The build, test chain, and rendered docs were exercised without publication.

## Reviewer Guidance

Review the module-resolution boundary, the external allowlist, and the failure modes
for fences and declarations. The `replay.py` controls need built Cypher output and the
locked dependencies available offline. The usual repo test task builds dependencies
before invoking the checker.