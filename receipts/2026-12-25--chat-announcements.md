---
slice: chat-announcements
branch: fix/chat-announcements
pr: 0
repository: butshouldwe/cypher
created: '2026-12-25'
kind: fix
control:
  base: 74a8e4b7355f8ab50caaf1c4d7810b31d6453c33
  head: 5fc0e6883c37e5e010efacff1708fa210e577ca4
  run: 'NO_COLOR=1 pnpm -C apps/docs test:stories ai/chat.stories.tsx'
  base_transcript: receipts/evidence/chat-announcements/base.txt
  head_transcript: receipts/evidence/chat-announcements/head.txt
files:
  - .changeset/chat-announcements.md
  - apps/docs/chat-announcements.mjs
  - apps/docs/story-setup.mjs
  - apps/docs/vitest.config.ts
  - packages/cypher/src/components/ai/chat-announcements.test.tsx
  - packages/cypher/src/components/ai/chat-log.ts
  - packages/cypher/src/components/ai/chat.stories.tsx
  - packages/cypher/src/components/ai/chat/conversation.tsx
  - packages/cypher/src/components/ai/message.tsx
  - packages/cypher/src/components/ai/streaming-text.tsx
  - packages/cypher/src/components/ai/thinking-indicator.tsx
  - packages/cypher/src/index.test.ts
  - receipts/2026-12-25--chat-announcements.md
  - receipts/evidence/chat-announcements/base.txt
  - receipts/evidence/chat-announcements/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: chat-announcements
    run: 'NO_COLOR=1 pnpm -C apps/docs test:stories ai/chat.stories.tsx'
    transcript: receipts/evidence/chat-announcements/head.txt
---

## Interpretation

In butshouldwe/cypher, a reader should hear a finished chat reply once, not
every token. The base is `main` with #97 and #98. Counting live regions alone
misses dropped replies and repeats of nearby text.

## Decision

Keep the outer [log](https://www.w3.org/TR/wai-aria-1.2/#log) and group nested
chats. Give the thinking label its own group: without that boundary, Orca in
Chromium repeated the previous answer as the label changed.

A `StreamingText` that has streamed keeps its own polite region. The draft and
caret are hidden from the accessibility tree. A fresh text node replaces the
draft at finish, even when the last token has already arrived. Replies that
mount complete have no live setting of their own. [Orca 48.1](https://github.com/GNOME/orca/blob/48.1/src/orca/event_manager.py#L320-L333)
can ignore another insertion from the same application within 100 ms, but
exempts a section with its own live attribute. Copy and Retry can arrive in
the same update as the answer. Marking the whole log busy instead would
also depend on replay: [NVDA's IA2 handler](https://github.com/nvaccess/nvda/blob/546abb2e154f94c2fdba4d543a3896417cfe0646/nvdaHelper/remote/ia2LiveRegions.cpp#L171-L187)
returns on a busy container and [handles insertions](https://github.com/nvaccess/nvda/blob/546abb2e154f94c2fdba4d543a3896417cfe0646/nvdaHelper/remote/ia2LiveRegions.cpp#L251-L260)
when ready.

Even a single log announced initial history on client mount. Two animation
frames were not enough. The log starts with `aria-live="off"` for its initial
children, returning to implicit polite after 150 ms. Passing new children
enables it immediately. A streaming reply has its own independent source.

## Invariants

- No draft text or stale busy flags. A finish or retained stop adds one text
  node, including when message actions mount alongside it. History stays put.
  probe: `NO_COLOR=1 pnpm -C apps/docs test:stories ai/chat.stories.tsx`
- Both logs mount quietly. A stream started after mount retains its source.
  Standalone defaults and caller roles, live settings and busy states win.
  probe: `pnpm -C packages/cypher test chat-announcements.test.tsx ai.test.tsx`

## Verification

- `apps/docs/chat-announcements.mjs` ran against the base with only the
  stories and browser test wiring added. Both new stories failed because
  history had its own live region. Both also failed on the first fix because
  the label was loose text of the log. With only the label grouped, both
  failed on missing reply sources. All 21 chat stories passed on the fix.
  The linked control transcripts omit local path prefixes. Reasoned reported
  the same unrelated scrollable-region-focusable finding in both controls.
- `packages/cypher/src/components/ai/chat-announcements.test.tsx` and the
  unchanged `ai.test.tsx` passed all 16 tests. The mount cases failed before
  the quiet period; a timer alone failed the immediate append case.
- `packages/cypher/src/components/ai/chat.stories.tsx`: Orca 48.1 with Chromium
  159.0.8154.6 logged drafts and repeated history on the base. On the fix,
  each story mounted once without announcing history. In six cycles per story,
  the speech log recorded the thinking label once, “First answer” once and
  “Second” once per cycle, including with simultaneous Copy and Retry buttons.
  No partial text or failed retry was spoken. Some cycles included a button
  label. A separate control log confirmed speech output before the tests.
- `packages/cypher/src/components/ai/chat.stories.tsx`: a second, independent
  Orca run on the same code agreed. All 24 finished replies were read once and
  no draft was read. One of 12 page loads still read the old message. When a
  reply started as the page loaded, the old message was read in 10 of 12 tries.
- `apps/docs/vitest.config.ts` reads the actual story frame. Both examples
  also ran with Tab and Enter in Chromium and WebKit with reduced motion.
  All 12 paired Chromium screenshots matched at 375 and 1200 CSS pixels
  during streaming, after the stop and after the error.

## Accepted risks

The mount delay is empirical, not a browser or assistive technology guarantee.
A slower event queue could still present history. A descendant updating itself
inside that window without changing the chat's children can miss a log-only
announcement. A parent rebuilding identical children can end the quiet period
early. Drafts cannot be browsed until finalized. Explicit overrides can change
which announcements a reader receives.

When an app adds a question and a finished reply that never streamed in one
update, Orca can read only one of them. The second run missed the reply in 4 of
12 tries. The base read it in all 12, and twice in six of those. Giving such a
reply its own live region would bring back the double reading. A reply that
mounted with `streaming` is not affected.

`apps/docs/chat-announcements.mjs` and
`packages/cypher/src/components/ai/chat-announcements.test.tsx` replace the
single-region expectation: it passed while Orca lost replies. They still check
the log, hidden drafts, no busy flags and the identities of prior messages,
and now require the specific live sources. No client directives were added.
Direct React Server Component imports of the message, streaming text and
thinking indicator modules now require a client boundary for `createContext`.

## Confidence

The speech log measures the phrases Orca requested, not audible playback.
NVDA, JAWS and VoiceOver were not run. The automated check reads Chromium's
accessibility tree and cannot guarantee speech on other combinations.

## Reviewer Guidance

Open Conversation Replies and Thread Replies. Let each story load, start
replies and add words. Finish the first without changing its text. Stop the
second as Copy and Retry appear. Retry and simulate an error: only the error,
not the failed draft, should enter the transcript. Check history on initial
load as well as when the thinking label appears and disappears.
