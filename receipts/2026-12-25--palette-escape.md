---
slice: palette-escape
branch: fix/command-palette-escape
pr: 0
repository: butshouldwe/cypher
created: '2026-12-25'
kind: fix
control:
  base: cc93822bff9512bde0bb6ddc15cf1e74372caa6f
  head: 1df569f1052214ab3fa67f4e1970c9eb2dc6927d
  run: 'NO_COLOR=1 pnpm -C packages/cypher test src/components/ui/command-palette.test.tsx; NO_COLOR=1 pnpm -C apps/docs test:stories ui/command-palette.stories'
  base_transcript: receipts/evidence/palette-escape/base.txt
  head_transcript: receipts/evidence/palette-escape/head.txt
files:
  - .changeset/palette-escape.md
  - packages/cypher/src/components/ui/command-palette.stories.tsx
  - packages/cypher/src/components/ui/command-palette.test.tsx
  - packages/cypher/src/components/ui/command-palette.tsx
  - receipts/2026-12-25--palette-escape.md
  - receipts/evidence/palette-escape/base.txt
  - receipts/evidence/palette-escape/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: palette-escape
    run: 'NO_COLOR=1 pnpm -C packages/cypher test src/components/ui/command-palette.test.tsx; NO_COLOR=1 pnpm -C apps/docs test:stories ui/command-palette.stories'
    transcript: receipts/evidence/palette-escape/head.txt
---

## Interpretation

In butshouldwe/cypher, Escape did not close the Command Palette right after an
arrow key. The arrow key was not the trigger: with focus in the search field,
Escape was ignored whenever at least one command was listed, including
straight after opening. It worked only when nothing matched, which is the one
case the existing story covered, or when focus had left the field. The base is
`main` with #99.

## Decision

The cause is how Cypher set up the combobox, not a Base UI defect. The palette
draws its list inside its own dialog and keeps the combobox `open`, but did
not pass `inline`. Base UI therefore treated the list as an open popup, took
Escape to close it and stopped the key. The controlled `open` value kept the
list on screen, so nothing happened and the dialog never saw the key.

`inline` with `open` is Base UI's documented setting for a list without its own
popup (`combobox/root/AriaCombobox.d.ts`, lines 183 to 195, in
`@base-ui/react` 1.9.0). It turns off the combobox's dismissal, and the dialog
handles Escape and returns focus. The same text covers a combobox that wraps a
dialog, which has to reset its own query. Here the dialog wraps the combobox
and removes it on close, so the palette still reopens with an empty query. An
Escape handler in the palette was rejected: it would compete with the dialog's
own handling of nested dialogs and text composition.

The comment above `EmptyResults` described a workaround for the same problem.
It is no longer true, so it now gives only the reason that still holds.

## Invariants

- The first Escape closes the palette after opening, ArrowDown, ArrowUp,
  typing, and typing then ArrowDown. In a browser, focus returns to the
  button that opened it.
  probe: `NO_COLOR=1 pnpm -C apps/docs test:stories ui/command-palette.stories`
  red: `git show cc93822bff9512bde0bb6ddc15cf1e74372caa6f:packages/cypher/src/components/ui/command-palette.tsx > packages/cypher/src/components/ui/command-palette.tsx; NO_COLOR=1 pnpm -C apps/docs test:stories ui/command-palette.stories` expect: "Escape after ArrowDown"

## Verification

- `packages/cypher/src/components/ui/command-palette.test.tsx`: the five new
  cases fail without the fix and all 17 tests pass with it.
- `packages/cypher/src/components/ui/command-palette.stories.tsx`: Escape
  Dismisses fails at its first step, ArrowDown, without the fix. All six
  stories pass with it in Chromium. Ten more runs passed, and so did five on a
  single CPU core.
- `packages/cypher/src/components/ui/command-palette.tsx`: with real key
  presses in Chromium and WebKit, Escape closed the palette and returned
  focus in 1 of 11 cases before and 11 of 11 after. The eleven were: nothing
  pressed, ArrowDown, ArrowUp, typing, typing then ArrowDown, no match, a
  cleared query, Home and End, a hovered row, opened with Enter, and opened
  with Ctrl+K. Over another open dialog, the first Escape closed only the
  palette and the second closed the dialog. Clicking a row, typing then
  Enter, reopening with an empty query and clicking the backdrop behaved as
  before. With text composition simulated in Chromium, Escape did not close
  the palette during composition.
- `packages/cypher/src/components/ui/command-palette.variants.ts` is not
  changed. Screenshots of the open palette with a highlighted row, at 1000
  and 390 pixels in both browsers, are byte-identical before and after.
- `package.json` scripts `lint`, `format:check`, `typecheck`, `test` and
  `publish:check` pass, as does the size check.
- `docs/VISUAL-CHECK.md`: the local check, run against the base commit,
  compared 30 pictures with no changed pixels.
- `receipts/evidence/palette-escape/base.txt` is this change's tests with the
  base component, and `head.txt` is the change itself. Local folder prefixes
  are removed from both; nothing else is edited.

## Accepted risks

- Two other differences follow from `inline`. A visually hidden "Dismiss"
  button before the search field, which only screen readers could reach, is
  gone. Pressing it did nothing before. If a parent keeps the palette open
  after a command is picked, the search field keeps the query instead of
  filling with the command's name.
- WebKit is not part of the repository's story run, so CI guards this in
  Chromium and jsdom only.

## Confidence

High. The same key presses fail before and pass after in two browser engines,
and the change is one documented prop. No screen reader was run, and no real
input method editor was used.

## Reviewer Guidance

Open the Escape Dismisses story, open the palette, press ArrowDown, then
Escape. It should close on that press with focus on the button. Removing
`inline` from `command-palette.tsx` brings the failure back.
