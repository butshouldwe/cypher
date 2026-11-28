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
  - receipts/evidence/guide-import-check/review-install.txt
  - receipts/evidence/guide-import-check/review-namespace.txt
  - receipts/evidence/guide-import-check/review-jsx.txt
  - receipts/evidence/guide-import-check/review-type-only.txt
  - receipts/evidence/guide-import-check/subpath.txt
  - receipts/evidence/guide-import-check/syntax.txt
  - receipts/evidence/guide-import-check/visual.txt
  - scripts/probe-guide-imports.py
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: base-replay
    run: python3 scripts/probe-guide-imports.py base
    transcript: receipts/evidence/guide-import-check/base.txt
  - name: corrected-guides
    run: node apps/docs/src/check-guide-imports.mjs
    transcript: receipts/evidence/guide-import-check/final-imports.txt
  - name: nonexistent-name
    run: python3 scripts/probe-guide-imports.py name
    transcript: receipts/evidence/guide-import-check/name.txt
  - name: nonexistent-subpath
    run: python3 scripts/probe-guide-imports.py subpath
    transcript: receipts/evidence/guide-import-check/subpath.txt
  - name: syntax-error
    run: python3 scripts/probe-guide-imports.py syntax
    transcript: receipts/evidence/guide-import-check/syntax.txt
  - name: missing-export-map
    run: python3 scripts/probe-guide-imports.py export-map
    transcript: receipts/evidence/guide-import-check/export-map.txt
  - name: quality-test
    run: pnpm test
    transcript: receipts/evidence/guide-import-check/quality-test.txt
  - name: review-install
    run: python3 scripts/probe-guide-imports.py install --before-ref HEAD\^
    transcript: receipts/evidence/guide-import-check/review-install.txt
  - name: review-namespace
    run: python3 scripts/probe-guide-imports.py namespace --before-ref HEAD\^
    transcript: receipts/evidence/guide-import-check/review-namespace.txt
  - name: review-jsx
    run: python3 scripts/probe-guide-imports.py jsx --before-ref HEAD\^
    transcript: receipts/evidence/guide-import-check/review-jsx.txt
  - name: review-type-only
    run: python3 scripts/probe-guide-imports.py type-only --before-ref HEAD\^
    transcript: receipts/evidence/guide-import-check/review-type-only.txt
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
registration) are allowlisted for imports; only packages suitable for standalone
examples are allowed in install commands. No guide code or commands are executed.

For prose and inline code, check static package arguments for pnpm and npm
`i`/`install`, and pnpm, Yarn, and Bun `add`, using the same package allowlist
as imports. Install targets must be package roots; an exported subpath is
not an installable package. Babel's lexical scopes tie namespace uses and JSX
roots to their actual bindings. Statically selected namespace members and
awaited destructuring use the same export lookup as named imports. Reject opaque
uses rather than guessing. A type-only import accepts an exported value for
use in a type query, without allowing types as value imports.

In Getting Started, use `/ui` for `Button`, `Card`, `Text`, and `ThemeSwitcher`; use
`/layout` for `Container` and `Section`, and `/styles.css` for the stylesheet. The
switcher example uses `variant="compact"`, which cycles themes on a single button.
Both guides use `/theme` for `switchTheme`. The untagged file inventory was not code;
a Markdown list preserves its content without exempting unparseable fences.

## Invariants

- The docs test task checks every top-level MDX guide and exits nonzero on unknown
  import or install targets, missing named exports, unbound JSX components in
  examples, or unreadable syntax or export metadata.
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

The review controls flip on identical fixtures when only the checker changes:

| Finding | Before | After |
| --- | --- | --- |
| Prose `pnpm add` and inline `npm i --save-dev` | Exit 0 | Exit 1, names `@cypher/react` on line 1 in both |
| Awaited destructuring and `<ui.ThemeToggle />` | Exit 0 | Exit 1, names `ThemeToggle` on lines 2 and 3 respectively |
| Unbound `<ThemeToggle />` | Exit 0 | Exit 1, names the unbound component on line 2 |
| `import type { Button }` used as `typeof Button` | Exit 1, names `Button` | Exit 0, zero findings |

All four probes started with the unmodified guides green and returned to green
when the fixture was removed. The paired transcripts were captured at the
implementation commit with its parent as the reviewed checker; to replay from
another revision, pass the exact reviewed revision as `--before-ref`.

`.github/workflows/quality.yml` already runs `pnpm test` (line 86). The local replay
showed `pnpm test` → `turbo test` → the docs test task, with a cache miss and the guide
checker output. Twelve Turbo tasks succeeded, and the docs suite passed all 46 tests,
including 44 guide-checker tests. No workflow changed.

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
| `pnpm run visual:check --base <base>` (initial implementation) | 57 eligible, 57 affected, 570 compared; zero pixel differences (exit 0) |

The review round did not change any MDX guide bytes, so it reuses the initial
visual evidence. The scoped visual harness captures eligible stories rather
than the Markdown docs pages. Separate before/after Chromium captures cover both changed guides at 390 and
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

- The gate checks static imports, install commands, and fenced JSX bindings, not
  whole-program type correctness or example behavior. Use named imports in MDX;
  namespace imports there are rejected rather than tracking them across prose and
  embedded expressions. In fenced code, select namespace members directly; opaque
  aliases, computed members without a string literal, and dynamic imports not
  awaited in the block are rejected. New fence languages need a parser before use.
- Install checks recognize static registry commands in Markdown prose and inline
  code, not arbitrary shell programs. Keep complete commands in inline code if
  surrounding prose could be mistaken for arguments. Unknown flags and unsupported
  package specs are not accepted. Arbitrary HTML scripts and CommonJS imports are
  not accepted as examples.
- The Themes comparison table already overflows the 390 px viewport on both
  revisions. This change does not alter that table.
- No remote CI or Chromatic publication was performed; local comparison is not
  Chromatic approval.

## Confidence

The checker catches each original import and the planted review regressions while
accepting the valid type query. The build, test chain, and rendered docs were
exercised locally without publication. The final pre-push run is attached to the
review handoff; it runs without push ref input.

## Reviewer Guidance

Review the module-resolution boundary, package allowlist, and the refusal paths for
install flags, indirect namespace use, and unbound fenced JSX. The `scripts/probe-guide-imports.py` controls need built
Cypher output and the locked dependencies available offline. The usual repo test task
builds dependencies before invoking the checker.