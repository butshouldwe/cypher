---
slice: prompt-inline-completion
branch: feat/prompt-inline-completion
pr: 0
repository: butshouldwe/cypher
created: '2027-01-01'
kind: feature
files:
  - .changeset/prompt-inline-completion.md
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/src/components/ai/chat.stories.tsx
  - packages/cypher/src/components/ai/chat.test.tsx
  - packages/cypher/src/components/ai/chat/index.ts
  - packages/cypher/src/components/ai/chat/prompt-input.tsx
  - packages/cypher/src/entries/ai.ts
  - packages/cypher/src/index.ts
  - receipts/2027-01-01--prompt-inline-completion.md
  - receipts/evidence/prompt-inline-completion/base.txt
  - receipts/evidence/prompt-inline-completion/head.txt
  - receipts/evidence/prompt-inline-completion/sheet.png
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: prompt-inline-completion
    run: "set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run src/components/ai/chat.test.tsx 2>&1 | awk '/Tests  |TypeError: usePromptSuggestion/'"
    transcript: receipts/evidence/prompt-inline-completion/head.txt
---

## Interpretation

A writer should be able to try one continuation without making it part of the
draft. In butshouldwe/cypher, PromptInput stays controlled. Suggestions chips
and the caller's choice of how to obtain the proposed message stay separate.

## Decision

The optional hook takes the full message so that a late answer cannot complete
a different prefix. It adds a separate, non-selectable preview in the same grid
cell as the textarea. Matching font, wrapping and scroll offset put the muted,
dotted text after the draft. A break opportunity keeps a long continuation
from pulling the last word of the draft onto another line.

The existing submit logic still sees only the controlled value. A persistent
status gives instructions rather than reading a different ending on each key.
A button offers the same action without changing the keyboard focus order.
No network, token, dependency or budget changes. Existing callers need no migration.

## Invariants

- Plain Tab accepts once, Enter submits the draft, and selection, composition,
  a divergent draft or dismissal leave Tab alone. The fallback restores a draft.
  probe: `set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run src/components/ai/chat.test.tsx 2>&1 | awk '/Tests  |TypeError: usePromptSuggestion/'`
  In a disposable copy, replace only the implementation with the base blob.
  red: `git show b2b7d4c9321513a633e536c5898c4ba98329e1e6:packages/cypher/src/components/ai/chat/prompt-input.tsx` then repeat the probe, expect: "usePromptSuggestion is not a function"

## Verification

- `receipts/evidence/prompt-inline-completion/base.txt` and
  `receipts/evidence/prompt-inline-completion/head.txt` show the focused test
  results with the base implementation and this change.
- `receipts/evidence/prompt-inline-completion/sheet.png` contains 24 Storybook
  captures at 2×: inline, wrapped, accepted and dismissed in Cypher, Bubblegum
  and CRT Rain at 375 and 1280 CSS px. Unused desktop space is cropped.
- `pnpm -C packages/cypher size --json` measured 9,578 / 9,607 bytes for PromptInput
  through the AI subpath and 19,791 / 21,000 for the whole entry. The same
  checks on the base measured 9,538 and 19,007 bytes respectively.

Chromium and WebKit accepted via Tab and emulated touch. After typing “ bl”
then accepting, one undo restored “Pack the bl”. Before separating the typing
group, WebKit restored only “Pack the”. The status did not change while typing
that prefix. Both engines allowed Tab to leave after Escape and while editing
inside the draft. Chromium's clipboard and accessibility tree contained only
the draft. Setting an IME composition with the Chromium protocol hid Accept.

At 375px, the wrapped form passed axe in 25 Chromium themes. Computed font
family, size, line height, letter spacing and client width matched between
the textarea and the overlay. The lowest muted ink contrast against raised
paper in the theme tokens was 4.68:1 or better. The touch button was at least
60 by 32 CSS pixels in the Bubblegum checks.

## Accepted risks

The native insertText editing command is deprecated. A one-step Ctrl/Cmd+Z
fallback works without it, but cannot add to the platform undo menu. The
caller must apply onValueChange synchronously, without rewriting the message.
Use short continuations. A long preview can extend the composer below the
180px editing area, so the whole proposed text remains visible.

## Confidence

These checks exercise two browser engines and emulated touch, not physical
phones or spoken output. A synthetic composition and a Chromium IME session
are not a substitute for every operating system input method.

## Reviewer Guidance

Open AI → Chat Kit → Inline Suggestion. Type a space and “bl”, then press Tab
and undo once. The draft should still end in “bl”. Try Escape, then Tab to
Send. In Scrolled Suggestion, scroll away from the last line and back.
