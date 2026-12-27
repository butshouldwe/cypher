---
slice: radio-chips
branch: feat/radio-chips
pr: 0
repository: butshouldwe/cypher
created: '2026-12-27'
kind: feature
files:
  - .changeset/radio-chips.md
  - packages/cypher/src/components/ui/radio-group.stories.tsx
  - packages/cypher/src/components/ui/radio-group.test.tsx
  - packages/cypher/src/components/ui/radio-group.tsx
  - packages/cypher/src/components/ui/radio-group.variants.ts
  - packages/cypher/src/components/ui/toggle-group.variants.ts
  - receipts/2026-12-27--radio-chips.md
  - receipts/evidence/radio-chips/labels.txt
  - receipts/evidence/radio-chips/selection.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: selection
    run: 'pnpm -C packages/cypher exec vitest run src/components/ui/radio-group.test.tsx src/components/ui/toggle-group.test.tsx'
    transcript: receipts/evidence/radio-chips/selection.txt
---

## Interpretation

A filter such as All, Apps or Components needs one radio value, not a list
of pressed buttons. Issue #56 in `butshouldwe/cypher` asks for that choice
in the same space as a ToggleGroup. Existing dots keep their external labels.

## Decision

A context carries only the presentation variant. Base UI still owns the tab
stop, checked state and hidden radio inputs. A chip renders its children in
place of the dot indicator. The track, typography, focus ring and in-flow
coarse target are shared with ToggleGroup. The radio span uses `data-checked`
and `data-disabled` rather than button selectors. In forced colors a thick
underline marks selection independently of the global focus outline.

## Invariants

- Choosing a chip twice keeps its value in the form. Disabled items cannot
  select themselves and a controlled group waits for its parent. Explicit
  and default dots ignore children. Toggle buttons retain pressed semantics.
  probe: `pnpm -C packages/cypher exec vitest run src/components/ui/radio-group.test.tsx src/components/ui/toggle-group.test.tsx`

## Verification

- `receipts/evidence/radio-chips/labels.txt` shows the first new test against
  the implementation at `1c5540e25c1b7a3fd85108af10b9b0132a2ac825`: the checked
  radio had no name. The original two suites passed 22 tests before that
  addition. The layout test then caught the vertical dot classes on chips.
  `receipts/evidence/radio-chips/selection.txt` shows all 27 passing. Both
  transcripts select test output only, omitting machine paths and warnings.
- `pnpm -C apps/docs test:stories ui/radio-group.stories` passed six stories
  and reported zero axe violations in six audits. Separate axe checks on
  Chips, Disabled Chips and Chip Themes passed in Chromium and WebKit.
- `packages/cypher/src/components/ui/radio-group.stories.tsx`: Tab entered on
  Apps. Right selected Components, Left returned to Apps, Up selected All,
  Left wrapped past disabled Archive to Tools and Down returned to All.
  Space and clicking All kept it checked. Both engines wrapped the row at
  320 and 375 CSS pixels without page overflow. Taps one pixel inside the
  facing edges selected All and Apps respectively. The eleven theme rows
  met their 44 or 48 pixel coarse minimum on both axes.
- `packages/cypher/src/components/ui/toggle-group.variants.ts`: the Single
  toggle and Vertical and Horizontal radio stories retained byte-identical
  Chromium canvas markup and screenshots at 375 and 1200 pixels. In Chip
  Themes the computed colors, type, size, opacity and focus shadow matched
  the adjacent toggles at rest, hover, selection, focus and disabled states.
  The review images are themes.png, hover.png, focus.png, phone-320.png,
  phone-375.png and the light and dark focus and selected captures.
- `pnpm lint` initially rejected a form cast and then the mock signature.
  Using the query's element type and the component's own callback type
  cleared both errors. The rerun passed with warnings.

## Accepted risks

- The chip needs visible, noninteractive label content. An initial choice
  still requires a value or defaultValue. ToggleGroup can still clear its
  selection and has no equivalent forced-colors underline.
- The variant context calls `createContext`, which React's server build does
  not export. A React Server Component that imports `components/ui/radio-group`
  by path now needs a client boundary, even for dots. The changeset says so.
  This comes from reading the built module and React's server build, not from
  running a server component app.

## Confidence

The keyboard, layout and pointer checks used Chromium and WebKit. Forced
colors used Chromium emulation, not a physical Windows display or a screen
reader. The comparison covers the ten gallery themes plus HUD.

## Reviewer Guidance

In Chip Themes the radios are first and the toolbar second. Select Week
again on each side. Only the toolbar should clear. In forced colors, tab
away and check that the underline stays but the outline leaves.
