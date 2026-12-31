---
slice: component-guidance
branch: docs/component-guidance
pr: 0
repository: butshouldwe/cypher
created: '2026-12-31'
files:
  - apps/docs/src/component-guidance.test.mjs
  - apps/docs/src/guidance/Alert.mdx
  - apps/docs/src/guidance/AlertDialog.mdx
  - apps/docs/src/guidance/Checkbox.mdx
  - apps/docs/src/guidance/Combobox.mdx
  - apps/docs/src/guidance/Dialog.mdx
  - apps/docs/src/guidance/Drawer.mdx
  - apps/docs/src/guidance/DropdownMenu.mdx
  - apps/docs/src/guidance/Guidance.jsx
  - apps/docs/src/guidance/HoverCard.mdx
  - apps/docs/src/guidance/Popover.mdx
  - apps/docs/src/guidance/RadioGroup.mdx
  - apps/docs/src/guidance/Select.mdx
  - apps/docs/src/guidance/Switch.mdx
  - apps/docs/src/guidance/Tabs.mdx
  - apps/docs/src/guidance/ToastProvider.mdx
  - apps/docs/src/guidance/ToggleGroup.mdx
  - apps/docs/src/guidance/Tooltip.mdx
  - apps/docs/src/guidance/guidance.css
  - receipts/2026-12-31--component-guidance.md
  - receipts/evidence/component-guidance/guidance.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: guidance
    run: "set -o pipefail; cd apps/docs && node_modules/.bin/vitest run src/component-guidance.test.mjs --reporter=verbose 2>&1 | awk '/R2:|Tests  /'"
    transcript: receipts/evidence/component-guidance/guidance.txt
---

## Interpretation

The component descriptions in `butshouldwe/cypher` explain individual APIs.
A reader choosing between similar controls also needs to know when to switch
and which alternative to open. The selection is by task, not a usage ranking.

## Decision

- Dialog, AlertDialog and Drawer separate an editing task, a consequential
  decision and a panel anchored to an edge. Popover, Tooltip, HoverCard and
  DropdownMenu separate details, hints, previews and commands.
- Select, Combobox and RadioGroup differ in how people find and compare
  options. ToggleGroup, Tabs, Switch and Checkbox distinguish pressed buttons,
  panel navigation, binary settings and independent or mixed selections.
- ToastProvider with useToast and inline Alert contrast temporary feedback
  with a notice that stays beside its subject. The public exports are
  DropdownMenu and ToastProvider, not Menu and Toast.

Attach each MDX page to its story module with `Meta of={Stories}`. This keeps
Guidance next to Docs and puts the same text in the component’s own MCP result.
Plain MDX stayed white when switching themes because it has no story canvas.
The guidance wrapper reads the toolbar selection and applies it to Cypher Prose.
It scopes the overrides for Storybook’s default colors to those pages.

## Invariants

- Component documentation includes the attached guidance, with a linked
  alternative and a return path for each named Markdown link.
  probe: `cd apps/docs && node_modules/.bin/vitest run src/component-guidance.test.mjs`
  red: `git cat-file -e 3990b8f7d19799ac6f9f8c038e20047357a3e83d:apps/docs/src/guidance/Dialog.mdx`
  expect: "exists on disk, but not in"

## Verification

- `apps/docs/src/component-guidance.test.mjs` runs offline with installed
  dependencies. Before adding the pages, the first assertion failed on
  overlays-dialog: expected the result to contain “## When to use”. The base
  command above checks the missing file only. The negative fixture reported
  both a missing link back to Select and an invalid Select destination after
  the validator replaced the empty result. Both tests passed:
  `receipts/evidence/component-guidance/guidance.txt`.
- `packages/cypher/src/index.ts` supplied the names. The adjacent UI source
  and stories supplied the rules, including the label map in select.tsx,
  chip labels in radio-group.tsx, Escape in alert-dialog.test.tsx and the
  default timeout in toast.tsx.
- `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`,
  `pnpm typecheck`, `pnpm test`, `pnpm -C packages/cypher size` and
  `pnpm publish:check` passed. The full test run included 89 docs tests.
  Running the docs package tests alone before building the library failed
  on its missing built root. The root command builds dependencies first.
- `apps/docs/src/guidance/Select.mdx` was the keyboard sample. Switching to
  Core, tabbing to Combobox and pressing Enter opened its guidance. Following
  Select returned to the original page. Chromium rendered all 16 pages at
  375 and 1280 pixels in Core and Cypher with reduced motion. The 64 views
  had no horizontal overflow, page errors or axe violations in the guidance.
  Select also passed at both widths in WebKit and in the eight other toolbar
  themes in Chromium. The pull request records the separate visual gate.

Local MCP example: `docs-list` then `docs-show` with `id: complex-select`.
At `3990b8f7d19799ac6f9f8c038e20047357a3e83d`, none of the 16 results had a
“When to use” section. The Select description went straight to props:

```text
Data-driven dropdown select (flat API). Groups and disabled options.

## Props
```

Afterward all 16 results included their full guidance. Select now also returns
this excerpt under Docs → Guidance:

```md
## When to use

Let someone pick a value from a list that can stay collapsed between choices. For example, group shipping methods by carrier and disable unavailable options.

## When not to use

Use [Combobox](?path=/docs/complex-combobox--guidance) if people need to type to narrow the list. Use [RadioGroup](?path=/docs/primitives-radio-group--guidance) if they should compare all the choices at once.
```

## Accepted risks

The test checks inline Markdown links in these pages, not arbitrary JSX or
reference links. It checks the destination and visible component name, not
whether a future wording change still describes the component accurately.

## Confidence

The 44 rendered links formed 22 pairs. Each target appeared in the Storybook
index and the guidance ranged from 87 to 117 words including headings.
This verifies delivery, not improved component selection by a model.

## Reviewer Guidance

Compare Select with Combobox and RadioGroup, then compare Alert with the
ToastProvider page under Toast. Check the same component IDs through MCP.
No component behavior, exports, theme values or visual baselines change.
