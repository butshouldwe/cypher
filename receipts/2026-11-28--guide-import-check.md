---
slice: guide-import-check
pr: 33
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - apps/docs/package.json
  - apps/docs/src/AIWorkflow.mdx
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
  - receipts/evidence/guide-import-check/review-scoped.txt
  - receipts/evidence/guide-import-check/review-url.txt
  - receipts/evidence/guide-import-check/url-quality-test.txt
  - receipts/evidence/guide-import-check/visual-rebase.txt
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
    run: pnpm test --force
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
  - name: review-scoped
    run: python3 scripts/probe-guide-imports.py scoped --before-ref HEAD\^
    transcript: receipts/evidence/guide-import-check/review-scoped.txt
  - name: review-url
    run: python3 scripts/probe-guide-imports.py url --before-ref HEAD\^
    transcript: receipts/evidence/guide-import-check/review-url.txt
  - name: url-quality-test
    run: pnpm test --force
    transcript: receipts/evidence/guide-import-check/url-quality-test.txt
  - name: rebased-story-captures
    run: pnpm run visual:check --base d8c872aa25ca6015c02255378f4ec851c4b143d5
    transcript: receipts/evidence/guide-import-check/visual-rebase.txt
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
JSX-compatible markup. `sh`, `bash`, and `shell` are text-only; other unsupported
or missing fence languages fail closed. Node resolves the real package export map
and the checker verifies that its target exists. The TypeScript checker reads built
declarations for named imports, including aliases, re-exports, and type-only
bindings. No new dependencies are needed. Only `react` (peer dependency) and `Meta`
from `@storybook/addon-docs/blocks` (guide registration) are allowlisted for imports.

The text rule scans scoped package names in every line of the guide source,
including prose, inline code, links, all fences, and MDX ESM. It compares only the
`@scope/name` root against the Cypher package and the roots of the existing external
allowlist. It percent-decodes link, image, and reference destinations, as well as
bare scheme/authority URLs in guide text, once before checking their names. A
malformed escape reports a finding on the source line and the raw URL is still
checked. It does not parse commands or validate shell syntax. An actual import
still must pass the separate entry and export checks. Babel's lexical scopes tie
namespace uses and JSX roots to their actual bindings. Statically selected
namespace members and awaited destructuring use the same lookup as named imports;
opaque uses fail. A type-only import may reference a value in a type query.

In Getting Started, use `/ui` for `Button`, `Card`, `Text`, and `ThemeSwitcher`; use
`/layout` for `Container` and `Section`, and `/styles.css` for the stylesheet. The
switcher example uses `variant="compact"`, which cycles themes on a single button.
Both guides use `/theme` for `switchTheme`. The untagged file inventory was not code;
a Markdown list preserves its content without exempting unparseable fences.

AI Workflow describes the Storybook MCP addon by name in prose rather than giving
its npm identifier. The guide still points to `.storybook/main.ts`, where the addon
is configured. This keeps the external allowlist unchanged.

## Invariants

- The docs test task checks every top-level MDX guide and exits nonzero on unknown
  import targets, disallowed scoped package mentions, missing named exports,
  unbound fenced JSX components, or unreadable syntax or export metadata.
  probe: `pnpm test --filter=@cypher/docs`

## Verification

Rebased onto `d8c872aa25ca6015c02255378f4ec851c4b143d5`. The original guide bytes
are unchanged from the initial base. Replaying them with the final checker exits 1
and reports 13 findings: five wrong import sites, five matching scoped mentions,
`ThemeToggle`, the untagged file inventory, and the package name in AI Workflow.
Corrected corpus: six guides, five fences, zero findings. The name, subpath, syntax,
and export-map controls still reject the planted input and pass on revert.

The historical paired probes show that awaited destructuring and static namespace
JSX reject `ThemeToggle`, unbound JSX rejects the same component, and a valid
`import type { Button }` type query passes. All three were replayed after the
scoped-package change. The earlier install probe is historical; its wrong-package
examples still fail, now under the text rule rather than a command parser.

The scoped-package probe compares byte-identical fixtures with the reviewed and
new checkers:

| Fixture | Reviewed | New |
| --- | --- | --- |
| Split inline code, soft break, quoted prefix value, plain mention | Exit 0 | Exit 1, names the scoped package at its source line |
| Wrong scoped name in `sh` | Exit 1, unsupported fence | Exit 1, names the package on line 2 |
| Wrong scoped name in an unknown fence | Exit 1, unsupported fence | Exit 1, names both the fence and package |
| Valid package followed by a sentence | Exit 1, misreads `Install` | Exit 0 |
| Shell fence with the Cypher package | Exit 1, unsupported fence | Exit 0 |
| Ordinary prose, allowed external subpath, CSS at-rule and email | Exit 0 | Exit 0 |

Paired recordings use the implementation commit's parent as `--before-ref`; after
further commits or squash, pass the exact reviewed revision instead. The durable
test suite checks the same behavior without depending on branch history.

The URL probe compares identical disposable fixtures on both checkers. The old
checker accepted all eight. The new checker reports one named `@cypher/react`
finding for each encoded npm link, image, bare URL, and relative link, and one
malformed-escape finding for `%E0%A4%A`. The encoded Cypher URL and a URL with an
unrelated `%20` still pass. The corrected six-guide corpus passes before planting
and after reverting the fixture. No guide changed in this round, so the visual
evidence below was retained without rerunning the browser.

`.github/workflows/quality.yml` runs `pnpm test` (line 88). The uncached local replay
via `pnpm test --force` ran `turbo test --force`, invoked the docs checker and
Vitest, and passed 13/13 tasks. The docs suite passed 73 tests, including 71 checker
tests. Of the 10 new cases, eight failed by assertion on the old checker; the two
positive controls passed before and after. No workflow changed.

| Gate | Result |
| --- | --- |
| `pnpm lint` with the rebased base pinned | 0 new errors, 0 new warnings; 3,170 inherited findings |
| `pnpm deadcode` | 18 exact roots match tsdown; no dead-code issues |
| `pnpm format:check` | exit 0 |
| `pnpm typecheck` | 11/11 tasks successful |
| `pnpm test --force` | 13/13 tasks successful; includes the story accessibility suite |
| `pnpm -C packages/cypher size` | existing budgets pass |
| `pnpm publish:check` | 11/11 tasks successful; local packaging checks only |
| `pnpm -C apps/docs build` | Storybook build succeeded |
| `pnpm run visual:check --base <base>` | 57 eligible, 57 affected, 570 fresh base renders and comparisons; zero pixel changes (exit 0) |

The original guide screenshots show the intentional import-text and list changes:
Themes changes only its snippet text. Getting Started changes the imports, adds
one import line, renders the file inventory as a list, and shows the compact
switcher example. The earlier browser audit found no serious or critical axe
issues; Tab reached Copy and Enter copied the corrected import in all eight
views. The unmodified Themes table has a minor empty-header finding.

Standalone AI Workflow renders were compared at 390 and 1200 CSS px under the
`core` and `cypher` toolbar settings, with reduced motion. In each setting, the
updated MCP sentence and removed inline-code styling change 4,153 phone pixels
(rows 322–342) and 8,728 desktop pixels (rows 250–270); the rest of each image and
its dimensions are unchanged. Axe reported no violations and Tab reached the
focus-visible MCP heading anchor in each head view. Before/after screenshots are
kept with the review handoff, not in the source tree.

## Accepted risks

- The text rule does not catch an unscoped wrong name such as `cypher-react` in
  prose or shell text. JavaScript and TypeScript imports still use the separate
  allowlist and export rules. Shell fences are not executed or syntax-checked.
- Tailwind named-container classes such as `@container/card` and `@sm/card:flex`
  look like scoped packages. The checker fails loudly and names the matching
  tokens; reword the example rather than adding an exemption.
- The gate is not a whole-program type or behavior check. Use named imports in
  MDX. In fenced code, select namespace members directly; opaque aliases, dynamic
  computed members, and imports not awaited in the block are rejected. Arbitrary
  HTML scripts and CommonJS imports are not accepted as examples.
- The Themes comparison table already overflows the 390 px viewport on both
  revisions. This change does not alter that table.
- No remote CI or Chromatic publication was performed; local comparison is not
  Chromatic approval.

## Confidence

The corrected corpus, paired controls, and real package export checks passed.
Strict lint, blocking dead-code, typecheck, and formatting were rerun after the
URL change. Earlier size, packaging, and rendering results are retained against
the same base; no rendering source changed in this round.
The final pre-push transcript is attached to the review handoff; the hook runs
locally without push ref input.

## Reviewer Guidance

Review the text rule separately from module resolution: a text mention does
not need to name a public subpath, while an actual import does. The
`scripts/probe-guide-imports.py` controls need built Cypher output and locked
dependencies available offline. The usual test task builds the dependencies first.
