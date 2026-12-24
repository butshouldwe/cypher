---
slice: chat-scroll
branch: fix/long-chat-scroll
pr: 0
repository: butshouldwe/cypher
created: '2026-12-23'
kind: fix
control:
  base: 9874a8583f77eae106bea5ca9eb5f18db2a06fea
  head: da336de98b1b7a3e5b92d8f2f76157b86c96f950
  run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q da336de98b1b -- packages/cypher/src/components/ai/chat.stories.tsx && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && pnpm -C apps/docs test:stories chat.stories.tsx 2>&1 | awk ''/^   [✓×]|^expected [0-9]|^ Test Files|^      Tests |^[0-9]+ stories;|^axe ai-chat-kit--/'''
  base_transcript: receipts/evidence/chat-scroll/base.txt
  head_transcript: receipts/evidence/chat-scroll/head.txt
files:
  - .changeset/chat-scroll.md
  - packages/cypher/src/components/ai/chat.stories.tsx
  - packages/cypher/src/components/ai/chat.test.tsx
  - packages/cypher/src/components/ai/chat/conversation.tsx
  - receipts/2026-12-23--chat-scroll.md
  - receipts/evidence/chat-scroll/base.txt
  - receipts/evidence/chat-scroll/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: chat-scroll
    run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q da336de98b1b -- packages/cypher/src/components/ai/chat.stories.tsx && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && pnpm -C apps/docs test:stories chat.stories.tsx 2>&1 | awk ''/^   [✓×]|^expected [0-9]|^ Test Files|^      Tests |^[0-9]+ stories;|^axe ai-chat-kit--/'''
    transcript: receipts/evidence/chat-scroll/head.txt
---

## Interpretation

In butshouldwe/cypher, the conversation owns scrolling when its column has a
height or a maximum height. The composer stays in the column. In a page without a height constraint,
the conversation still grows with the messages. A reader looking back should
not have to fight a streaming reply.

## Decision

Use a shrinkable flex column. A percentage height cannot resolve against a
maximum alone. The wrapper still receives className and the log still receives
the ref and remaining props. Only the log scrolls, even when the wrapper allows
overflow. A thin permanent gutter on systems with classic scrollbars keeps
wrapping stable across hide and show.

Observe the viewport and the message stack, not React renders. When a one-line
status disappears or the composer briefly shrinks during measurement, the
browser can pull the log up. Both sizes can return to their previous values
before the scroll event. Inferring intent from those values lost the newest
reply in WebKit.

While following, disable native anchoring and keep the current offset reachable
with an invisible, absolutely positioned element. Its height is the viewport
plus that offset, so a temporary change in either box cannot clamp the offset.
Check for upward navigation before releasing the hold. It can arrive after
scroll events but before resize delivery. Clear the hold before measuring the
real range and renew it at the new end. No composer changes are needed.

An upward movement at a stable viewport size pauses following. While paused,
release the hold and allow native anchoring. Keep the previous decision across
viewport changes, and ignore anchor adjustments that preserve the gap or a
shrink that clamps it to zero. Allow 1.5px for fractional offsets and integer
box sizes. A key or wheel event that moved nothing has no bearing on a later
resize. Resume within 60px on the way down or via Jump to latest.

One React state controls the button and following across Activity restores.
A jump focuses the log before the button disappears so paging keys keep
working. Use instant scrolling for reduced motion. Otherwise let the smooth
jump reach its original target before catching up to a growing reply.

## Invariants

- In a bounded column only the log scrolls. Content and viewport changes follow
  the end unless the reader has moved away. Both jump modes focus the log.
  probe: `pnpm -C apps/docs test:stories chat.stories.tsx`
- The 60px boundary, motion preference, render cost, cleanup and missing observer
  behavior are covered alongside the original smooth jump assertion.
  probe: `pnpm -C packages/cypher exec vitest run src/components/ai/chat.test.tsx`

## Verification

- `packages/cypher/src/components/ai/chat.stories.tsx`: the control command puts
  this file on a clean copy of the pinned base, installs frozen dependencies,
  builds Cypher and runs the chat stories. The transcripts show selected
  output and keep the runner's exit status. `control.head` is the commit with
  the code change. The only later commit adds this receipt and its evidence.
  Git blob IDs: `24393ec2d6ac389a81f5fec17bb18774b80ad875` for stories and
  `91186eb7b279e7f13fec67f47f9f0dfac41c131e` for Conversation.
  The separate stress, gesture and screenshot runs used the same component
  except that the spacer reset included a pixel unit on zero. The raw token
  gate caught this. With the actual one-pixel spacer width, Chromium and
  WebKit serialized both values as `0px` and clamped the same 437px offset
  to zero. The story controls and WebKit pair ran with the unitless reset.
- `packages/cypher/src/components/ai/chat.stories.tsx`: run Thinking To Reply
  and Streaming With Draft in a separate copy with the Vitest browser set to
  WebKit. Updating inside the animation callback did not reproduce the issue.
  Delivering in the next task left gaps of 51px and 561px before the hold.
  The quality workflow runs the same stories in Chromium, which did not
  reproduce the two WebKit failures on the previous implementation.
  Both passed in WebKit with the hold. All 15 chat unit tests passed.
- `packages/cypher/src/components/ai/chat/conversation.tsx`: local Playwright,
  14 messages, fixed height, 36rem maximum and 70vh dock. Remove a 26px line
  and add the reply in a separate React commit in the same task or after 0, 5
  or 10ms. The previous WebKit implementation lost the end in 14, 15 and 15
  of 24 trials respectively. With a five-line draft and 20 streaming updates,
  it lost the end in 0, 24 and 24 of 24. With the hold, both cases finished at
  the end without a button in all 24 trials per layout in each engine.
- `packages/cypher/src/components/ai/chat/conversation.tsx`: at 50ms per line,
  a 20px wheel step, ArrowUp or an instant app reveal stopped following in
  six trials each per layout and engine. With the reader 100px up, a draft
  and 20 updates below moved the reference text 0px in all 24 trials.
- `packages/cypher/src/components/ai/chat/conversation.tsx`: ten seeded changes
  followed by ten frames. Vary message and draft updates, history, box sizes,
  panel dimensions and visibility. Repeat with more frequent resizing and
  hiding. No lost end or stale button in 100 sequences per mix, layout and
  engine (1,200 total). No blank space or error over 1px in 28,002 frame
  samples with matching observed dimensions. Excluded 485 unsettled samples.
  This is a local stress check, not a continuous recording or a CI job.
- `packages/cypher/src/components/ai/chat/conversation.tsx`: in 300 more sequences
  starting 80, 150 or 300px up, omit width changes and history insertion.
  The button stayed in every trial. The same visible message held within 1px
  in 299 trials. In WebKit with the 36rem cap, seed 91930686 moved it 150px
  upward during a mix of changes above the reader and draft updates. This is
  a remaining limitation.
- `packages/cypher/src/components/ai/chat/conversation.tsx`: a second pass,
  written separately, ran on the final component in both engines and all three
  layouts. All 140 named checks ended where they should. No lost end in 1,620
  random following sequences, including screen scales from 1.25 to 3. With a
  paused reader, 4 of 504 sequences moved the text more than 1px, by up to
  414px. All four were in WebKit with blocks opening and closing above the
  view (4 of 90). With that mix in the fixed layout, the previous version
  moved the text in 3 of 30 sequences in each engine.
- `packages/cypher/src/components/ai/chat/conversation.tsx`: real wheel, key and
  jump input while a reply streams. A jump must end at the newest line with
  the button gone. A move up must leave the button showing and hold the text
  within 1px. On the same 160 sequences in the fixed layout, the previous
  version missed 85: 25 of 46 jumps and 60 of 114 moves up. This version
  missed 6: one jump and five moves up. Across all three layouts it missed 23
  of 660. In WebKit it missed 11 of 112 jumps and 8 of 188 moves up. In
  Chromium it missed no jumps and 4 of 234 moves up.
- `packages/cypher/src/components/ai/chat.stories.tsx`: Chromium control, 14
  of 19 failed on the base and 19 passed on the candidate. Reasoned reported
  the same scrollable-region-focusable finding on both. With 30 extra turns
  in Full Thread, 390px and 900px logs went from 4,084px and 3,256px to
  339px and 381px. Both builds used the same phone width cap. The base
  wrapper was constrained for interaction only after measuring overflow.
  Typing 20 characters went from 20 height reads and 20 scroll writes to
  zero of each. At 900px, reduced-motion scrolling went from 43 positions
  to one and keyboard focus moved from the document body to the log.
  Screenshots of the unchanged Full Thread matched byte for byte at both
  widths without the extra messages or the cap.
- `packages/cypher/src/components/ai/chat.stories.tsx`: four updates per frame
  in Chromium and WebKit at both widths produced 24 scroll writes in 24
  frames, at most one each. Ten frames while reading produced no writes.
  Streaming during a smooth jump ended at the bottom. Keyboard focus was
  visible on the log; mouse and emulated touch left no ring.
- `packages/cypher/src/components/ai/chat.stories.tsx`: 30 small wheel steps,
  one ArrowUp and a slow emulated touch drag each paused a Chromium stream
  without reversing or drifting after the gesture. The checks ran at 50ms
  and 100ms per line with hidden and visible scrollbars. Arrow During Reply
  compares with the position at keydown, not before requesting the key. A
  340ms delivery delay reproduced a test failure: 499px before the request,
  577px at keydown and 537px after three more lines, with the button visible.
  That is a 40px upward step, not a reversal. Ctrl+F, Tab to an
  older link, dragging the scrollbar and calling scrollIntoView kept the
  reading position on append. WebKit also held after window.find.
- `packages/cypher/src/components/ai/chat/conversation.tsx`: in Chromium and
  WebKit, wheel past the end before sending a five-line draft with a 10ms
  delay, narrow after End or an idle wheel, or rotate after a wheel tick.
  No lost end. An image above a paused reader after a sideways wheel or Tab
  left the text in place. With visible Chromium scrollbars, four hide/show
  cycles moved text 0px across 18 sequences (display and Activity, three
  layouts, 40, 100 and 300px up). The short panel had a 10px gutter.
- `packages/cypher/src/components/ai/chat/conversation.tsx`: both engines kept
  the end across 320 five-line sends in fixed and dock layouts (same task,
  0, 10 or 25ms delay) and 36 rotations across the three layouts. Activity
  kept the 700px offset through the next message. In a separate WebKit check,
  a delayed image at phone width left the reference text in place at 40px
  and 59px from the end. The delayed phone check ran in WebKit only.

## Accepted risks

- Do not rely on native anchoring to preserve a sentence when paginating older
  messages above the viewport. Prepending cloned nodes in Reading History is
  a narrower case than inserting application data and re-rendering the thread.
- Apps styling the direct children of the log should account for the message
  stack and hidden spacer. A synchronous measurement during reflow can include
  the held range until resize delivery. A simultaneous app reveal and viewport
  resize can look like layout. Reveal after layout settles.
- `packages/cypher/src/components/ai/chat.test.tsx` gives the log a real range
  before the first layout effect. The old setup changed its height from zero
  at the same time as the simulated scroll, which is now a resize. Both jump
  assertions remain. Thread Layout waits for resize delivery before checking
  the unconstrained height. Trackpad During Reply still checks a 1px step.
- In WebKit, a smooth jump can stop early when the chat changes height while
  it runs. The button stays. A move up that lands together with a size change
  can be lost, and following continues.
- On classic scrollbar systems, short threads can show an inactive bar.
  Without ResizeObserver the log initializes and jumps but cannot follow later
  resizes. Changes to live announcements are out of scope.
- Existing limits at one line per 50ms: End from history can stop short and
  Chromium can cancel a smooth scrollIntoView. The explicit jump path is
  separate. No props, exports or size limits change.

## Confidence

The browser checks exercise real layout, scrolling and keyboard focus.
The touch checks use emulation. Neither a physical iPhone nor Firefox was
tested. Browser timing varies, so the sequence counts describe these runs,
not a guarantee about every ordering of resize and scroll events.

## Reviewer Guidance

Open AI / Chat Kit / Long Thread at phone and desktop widths. Try one upward
step during a reply, then scroll back or jump with and without reduced motion.
Check that a draft can grow and a one-line status can disappear between two
updates without leaving the latest message off screen. Compare a sentence's
position relative to the log while paused, not just its numeric scroll offset.
